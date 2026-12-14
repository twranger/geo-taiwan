// bb3d-model.js — Q 版頭身比例 3D 球員模型、Toon 賽璐璐光影、外輪廓線、卡通五官與立體裝備系統
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadMocapPack } from './bb3d-mocap.js';
import { loadObmPack } from './bb3d-obm.js';
import { naturalizeBody, loosenUniform } from './bb3d-body.js';
import { mountStylizedCharacter } from './bb3d-stylized.js';

// 淺色乘數（因 player.glb 原始皮膚貼圖偏深 #a67350，乘以淺色並搭配著色器提亮，使實機臉頰落於 #e8c3a0～#c99670）
const SKIN_TONES = ['#fff8f2', '#fff2e6', '#fce9d8', '#f6dfc9', '#fffaf5', '#f3dac4'];
// 外籍球員膚色對照表（資料來源：CPBL 中華職棒 2024 年中信兄弟官方登錄名單）
// 德保拉（José De Paula，多明尼加籍）、克迪（Kirk McCarty，美國籍）
const FOREIGN_SKIN_MAP = {
  '德保拉': { hex: '#b88a68', lift: 0.08, target: [0.58, 0.40, 0.29] },
  '克迪':   { hex: '#fffaf5', lift: 0.56, target: [0.95, 0.82, 0.72] }
};
const HAIR_TONES = ['#151210', '#1f1814', '#2b221b', '#101012'];

let cachedPack = null;
let sharedShellGeos = null;
let sharedClothNormalMap = null;
const jerseyTexCache = new Map();
const pantsTexCache = new Map();
let sharedToonGradient = null;
const outlineMatCache = new Map();

// 4 階賽璐璐漸層貼圖（NearestFilter 呈現俐落動漫明暗分界）
function getToonGradientMap() {
  if (sharedToonGradient) return sharedToonGradient;
  const data = new Uint8Array([94, 154, 218, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonGradient = tex;
  return tex;
}

function makeToonMaterial(params = {}) {
  return new THREE.MeshToonMaterial({
    gradientMap: getToonGradientMap(),
    ...params
  });
}

// 背面膨脹外輪廓線材質（通用於剛體裝備與蒙皮角色）
function getOutlineMaterial(thickness = 0.0075, colorHex = '#111827') {
  const key = `ol|${thickness.toFixed(4)}|${colorHex}`;
  if (outlineMatCache.has(key)) return outlineMatCache.get(key);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    side: THREE.BackSide
  });
  mat.userData.isToonOutline = true;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineThick = { value: thickness };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uOutlineThick;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uOutlineThick;');
  };
  outlineMatCache.set(key, mat);
  return mat;
}

function addToonOutline(mesh, thickness = 0.006, colorHex = '#111827') {
  if (!mesh || !mesh.geometry) return null;
  const ol = new THREE.Mesh(mesh.geometry, getOutlineMaterial(thickness, colorHex));
  ol.name = (mesh.name || 'mesh') + '_outline';
  ol.castShadow = false;
  ol.receiveShadow = false;
  ol.userData.isToonOutline = true;
  mesh.add(ol);
  return ol;
}

function hashStr(s) {
  let h = 2166136261;
  const str = String(s || 'p');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function resolveModelUrl(filename) {
  if (typeof window !== 'undefined' && window.__BB_MODEL_URLS__ && window.__BB_MODEL_URLS__[filename]) {
    return window.__BB_MODEL_URLS__[filename];
  }
  return `./assets/baseball/models/${filename}`;
}

export async function loadCC0ModelPack(onProgress) {
  if (cachedPack) return cachedPack;
  const loader = new GLTFLoader();
  const files = [
    ['player', 'player.glb', '載入球員模型'],
    ['anims', 'anims.glb', '載入動作骨架'],
    ['buzzed', 'hair_buzzed.glb', '載入平頭造型'],
    ['parted', 'hair_parted.glb', '載入旁分造型'],
    ['beard', 'hair_beard.glb', '載入鬍鬚造型']
  ];
  const out = {};
  for (let i = 0; i < files.length; i++) {
    const [key, fname, label] = files[i];
    if (onProgress) onProgress(i + 1, files.length, `${label} ${i + 1}/${files.length}`);
    out[key] = await loader.loadAsync(resolveModelUrl(fname));
  }
  const clips = {};
  (out.anims.animations || []).forEach((c) => {
    c.tracks = c.tracks.filter((t) => !t.name.endsWith('.scale'));
    clips[c.name] = c;
  });
  await Promise.all([loadMocapPack(), loadObmPack()]);
  cachedPack = {
    playerScene: out.player.scene,
    hairBuzzed: out.buzzed.scene,
    hairParted: out.parted.scene,
    hairBeard: out.beard.scene,
    clips
  };
  return cachedPack;
}

// 柔和布料皺褶法線貼圖（以貼圖表現自然垂墜與織紋，不靠網格膨脹）
function getClothNormalMap() {
  if (sharedClothNormalMap) return sharedClothNormalMap;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const weaveX = Math.sin(x * 0.65) * 4 + Math.sin((x + y * 0.35) * 0.12) * 8;
      const weaveY = Math.cos(y * 0.65) * 4 + Math.sin(y * 0.18 + Math.sin(x * 0.08) * 2) * 7;
      img.data[i] = Math.max(0, Math.min(255, Math.round(128 + weaveX)));
      img.data[i + 1] = Math.max(0, Math.min(255, Math.round(128 + weaveY)));
      img.data[i + 2] = 248;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  sharedClothNormalMap = tex;
  return tex;
}

// 依原始身體 SkinnedMesh 建構貼身球衣／球褲／長襪外殼（僅外推 0.6–0.9cm，無鼓脹背包感，並重建乾淨 UV）
function buildClothingShellGeometries(bodyGeo, skeleton) {
  if (sharedShellGeos) return sharedShellGeos;
  const posAttr = bodyGeo.attributes.position;
  const normAttr = bodyGeo.attributes.normal;
  const idxAttr = bodyGeo.index;
  const vCount = posAttr.count;

  const adj = Array.from({ length: vCount }, () => new Set());
  const triCount = idxAttr ? idxAttr.count / 3 : vCount / 3;
  const getIdx = (k) => (idxAttr ? idxAttr.getX(k) : k);
  for (let t = 0; t < triCount; t++) {
    const a = getIdx(t * 3), b = getIdx(t * 3 + 1), c = getIdx(t * 3 + 2);
    adj[a].add(b); adj[a].add(c);
    adj[b].add(a); adj[b].add(c);
    adj[c].add(a); adj[c].add(b);
  }

  // 貼身外推 0.65–0.90 cm（僅微調 1 次平滑，避免肩膀鼓起或關節破洞）
  let pts = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
    const nx = normAttr.getX(i), ny = normAttr.getY(i), nz = normAttr.getZ(i);
    const push = (y > 0.90 && y < 1.56) ? 0.0088 : (y >= 0.34 ? 0.0078 : 0.0065);
    pts[i * 3] = x + nx * push;
    pts[i * 3 + 1] = y + ny * push * 0.35;
    pts[i * 3 + 2] = z + nz * push;
  }
  loosenUniform(pts, bodyGeo); // 寬鬆制服：不貼出肌肉
  for (let pass = 0; pass < 0; pass++) {
    const next = new Float32Array(pts);
    for (let i = 0; i < vCount; i++) {
      const y = posAttr.getY(i);
      if (y > 1.54 || y < 0.06) continue;
      const nb = adj[i];
      if (!nb.size) continue;
      let sx = 0, sy = 0, sz = 0;
      nb.forEach((j) => { sx += pts[j * 3]; sy += pts[j * 3 + 1]; sz += pts[j * 3 + 2]; });
      const inv = 1 / nb.size;
      next[i * 3] = pts[i * 3] * 0.72 + sx * inv * 0.28;
      next[i * 3 + 1] = pts[i * 3 + 1] * 0.78 + sy * inv * 0.22;
      next[i * 3 + 2] = pts[i * 3 + 2] * 0.72 + sz * inv * 0.28;
    }
    pts = next;
  }

  // 抽出指定區塊並建立獨立頂點緩衝以寫入無縫 UV（避免正面與背面共用邊界頂點時 UV 拉伸）
  function extractCleanUVGeo(predicate, uvFn) {
    const tris = [];
    for (let t = 0; t < triCount; t++) {
      const a = getIdx(t * 3), b = getIdx(t * 3 + 1), c = getIdx(t * 3 + 2);
      const cy = (posAttr.getY(a) + posAttr.getY(b) + posAttr.getY(c)) / 3;
      const cx = (posAttr.getX(a) + posAttr.getX(b) + posAttr.getX(c)) / 3;
      const cz = (posAttr.getZ(a) + posAttr.getZ(b) + posAttr.getZ(c)) / 3;
      if (predicate(cx, cy, cz)) tris.push([a, b, c, cx, cy, cz]);
    }
    const nV = tris.length * 3;
    const outPos = new Float32Array(nV * 3);
    const outUv = new Float32Array(nV * 2);
    const skinIdxAttr = bodyGeo.attributes.skinIndex;
    const skinWAttr = bodyGeo.attributes.skinWeight;
    const outSI = new Uint16Array(nV * 4);
    const outSW = new Float32Array(nV * 4);
    const outN = new Float32Array(nV * 3);

    let k = 0;
    for (const [a, b, c, cx, cy, cz] of tris) {
      for (const vi of [a, b, c]) {
        const px = pts[vi * 3], py = pts[vi * 3 + 1], pz = pts[vi * 3 + 2];
        outPos[k * 3] = px; outPos[k * 3 + 1] = py; outPos[k * 3 + 2] = pz;
        // 沿用身體的平滑法線（每個三角形各自一份頂點時，computeVertexNormals 會變成一面一面的）
        outN[k * 3] = normAttr.getX(vi); outN[k * 3 + 1] = normAttr.getY(vi); outN[k * 3 + 2] = normAttr.getZ(vi);
        const [u, v] = uvFn(px, py, pz, cx, cy, cz);
        outUv[k * 2] = u; outUv[k * 2 + 1] = v;
        for (let j = 0; j < 4; j++) {
          outSI[k * 4 + j] = skinIdxAttr.getComponent(vi, j);
          outSW[k * 4 + j] = skinWAttr.getComponent(vi, j);
        }
        k++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(outSI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(outSW, 4));
    g.setAttribute('normal', new THREE.BufferAttribute(outN, 3));
    return g;
  }

  // 球衣 UV 配置（1024×1024）：
  // - v ∈ [0.24, 0.98], u ∈ [0.02, 0.48]：前胸（隊名＋門襟＋紋飾）
  // - v ∈ [0.24, 0.98], u ∈ [0.52, 0.98]：後背（中文姓名＋大背號＋阿美族菱紋）
  // - v ∈ [0.02, 0.20]：短袖與袖口菱紋飾邊
  const jerseyGeo = extractCleanUVGeo(
    (x, y) => y >= 0.86 && y <= 1.55 && Math.abs(x) <= 0.47,
    (x, y, z, cx, cy, cz) => {
      const isSleeve = Math.abs(cx) > 0.22;
      if (isSleeve) {
        const dist = Math.min(1, Math.max(0, (Math.abs(x) - 0.21) / 0.23));
        return [0.06 + dist * 0.88, 0.04 + ((y - 1.25) / 0.30) * 0.14];
      }
      const v = 0.24 + Math.min(1, Math.max(0, (y - 0.92) / 0.62)) * 0.74;
      const nx = Math.max(-1, Math.min(1, x / 0.23));
      // 面向 +Z：正面看角色時，螢幕左邊是 +X、右邊是 -X -> u 由 0.04 到 0.46
      // 背面看角色時，螢幕左邊是 -X、右邊是 +X -> u 由 0.54 到 0.96
      if (cz >= -0.01) {
        return [0.25 + nx * 0.21, v];
      }
      return [0.75 - nx * 0.21, v];
    }
  );

  // 球褲（腰部至膝蓋下，側邊保留細條紋 UV）
  const pantsGeo = extractCleanUVGeo(
    (x, y) => y >= 0.30 && y <= 0.96 && Math.abs(x) <= 0.30,
    (x, y, z) => {
      const side = Math.min(1, Math.max(0, (Math.abs(x) - 0.04) / 0.22));
      return [side, Math.min(1, Math.max(0, (y - 0.36) / 0.60))];
    }
  );

  // 長襪（膝蓋下至腳踝，包覆小腿與褲腳銜接）
  const socksGeo = extractCleanUVGeo(
    (x, y) => y >= 0.07 && y <= 0.39 && Math.abs(x) <= 0.24,
    (x, y) => [0.5, Math.min(1, Math.max(0, (y - 0.07) / 0.32))]
  );

  // 貼身五指打擊手套外殼（直接從 player.glb 原生手部與五指蒙皮網格沿法線外推 2.2mm 抽出，零圓環、零方塊，100% 跟隨 20 根手骨自然彎曲）
  const handBoneSet = new Set();
  if (skeleton && skeleton.bones) {
    skeleton.bones.forEach((b, idx) => {
      if (/^(hand|index|middle|ring|pinky|thumb)_/.test(b.name)) handBoneSet.add(idx);
    });
  }
  const skinIdxAttrG = bodyGeo.attributes.skinIndex;
  const skinWAttrG = bodyGeo.attributes.skinWeight;
  const isHandVert = (vi) => {
    if (handBoneSet.size > 0) {
      let w = 0;
      for (let j = 0; j < 4; j++) {
        if (handBoneSet.has(skinIdxAttrG.getComponent(vi, j))) w += skinWAttrG.getComponent(vi, j);
      }
      return w >= 0.08 || Math.abs(posAttr.getX(vi)) >= 0.62;
    }
    return Math.abs(posAttr.getX(vi)) >= 0.62;
  };
  const gTris = [];
  for (let t = 0; t < triCount; t++) {
    const a = getIdx(t * 3), b = getIdx(t * 3 + 1), c = getIdx(t * 3 + 2);
    const cnt = (isHandVert(a) ? 1 : 0) + (isHandVert(b) ? 1 : 0) + (isHandVert(c) ? 1 : 0);
    if (cnt >= 2) gTris.push([a, b, c]);
  }
  const gNV = gTris.length * 3;
  const gPos = new Float32Array(gNV * 3);
  const gUv = new Float32Array(gNV * 2);
  const gSI = new Uint16Array(gNV * 4);
  const gSW = new Float32Array(gNV * 4);
  const gN = new Float32Array(gNV * 3);
  let gk = 0;
  for (const [a, b, c] of gTris) {
    for (const vi of [a, b, c]) {
      const ox = posAttr.getX(vi), oy = posAttr.getY(vi), oz = posAttr.getZ(vi);
      const nx = normAttr.getX(vi), ny = normAttr.getY(vi), nz = normAttr.getZ(vi);
      const push = 0.0022;
      gPos[gk * 3] = ox + nx * push;
      gPos[gk * 3 + 1] = oy + ny * push;
      gPos[gk * 3 + 2] = oz + nz * push;
      gN[gk * 3] = nx; gN[gk * 3 + 1] = ny; gN[gk * 3 + 2] = nz;
      const u = Math.min(1, Math.max(0, (Math.abs(ox) - 0.652) / 0.21));
      const v = Math.min(0.98, Math.max(0.02, 0.5 + ny * 0.48));
      gUv[gk * 2] = u;
      gUv[gk * 2 + 1] = v;
      for (let j = 0; j < 4; j++) {
        gSI[gk * 4 + j] = skinIdxAttrG.getComponent(vi, j);
        gSW[gk * 4 + j] = skinWAttrG.getComponent(vi, j);
      }
      gk++;
    }
  }
  const glovesGeo = new THREE.BufferGeometry();
  glovesGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  glovesGeo.setAttribute('uv', new THREE.BufferAttribute(gUv, 2));
  glovesGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(gSI, 4));
  glovesGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(gSW, 4));
  glovesGeo.setAttribute('normal', new THREE.BufferAttribute(gN, 3));

  sharedShellGeos = { jerseyGeo, pantsGeo, socksGeo, glovesGeo };
  return sharedShellGeos;
}

// 繪製菱形織紋帶（阿美族隊專屬）
function drawAmisTrim(ctx, x0, y0, w, h) {
  ctx.fillStyle = '#c82b24';
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(x0, y0, w, Math.max(3, h * 0.14));
  ctx.fillRect(x0, y0 + h - Math.max(3, h * 0.14), w, Math.max(3, h * 0.14));
  const step = Math.max(18, h * 0.95);
  ctx.fillStyle = '#fff8e7';
  for (let x = x0 + step * 0.5; x < x0 + w - step * 0.3; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, y0 + h * 0.22);
    ctx.lineTo(x + step * 0.28, y0 + h * 0.5);
    ctx.lineTo(x, y0 + h * 0.78);
    ctx.lineTo(x - step * 0.28, y0 + h * 0.5);
    ctx.closePath();
    ctx.fill();
  }
}

// 整件球衣 UV 貼圖（直接畫在貼身球衣外殼上，無浮動方板、隨骨架自然彎曲）
function makeJerseyTexture(name, number, teamTag, jerseyHex, accentHex, isAmis, isUmpire) {
  const key = `j2|${name}|${number}|${teamTag}|${jerseyHex}|${accentHex}|${isAmis ? 1 : 0}|${isUmpire ? 1 : 0}`;
  if (jerseyTexCache.has(key)) return jerseyTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');

  // 底布漸層：肩胸自然受光、腰側微暗增加立體皺褶感
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 800);
  bgGrad.addColorStop(0, jerseyHex);
  bgGrad.addColorStop(0.55, jerseyHex);
  bgGrad.addColorStop(1, '#09111f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = jerseyHex;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.globalAlpha = 1;

  // 細緻球衣透氣網眼＋職棒直條紋（非主審）
  if (!isUmpire) {
    ctx.strokeStyle = isAmis ? 'rgba(255, 216, 77, 0.08)' : 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 2;
    for (let x = 24; x < 1024; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 790); ctx.stroke();
    }
  }
  // 側腰柔和陰影（讓身形立體不扁平）
  for (const sx of [20, 488, 534, 1002]) {
    const sg = ctx.createRadialGradient(sx, 420, 10, sx, 420, 110);
    sg.addColorStop(0, 'rgba(0,0,0,0.28)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 110, 100, 220, 680);
  }

  // 領口滾邊（頂部 v≈1）
  ctx.fillStyle = isUmpire ? '#334155' : (isAmis ? '#c82b24' : accentHex);
  ctx.fillRect(0, 0, 1024, 24);
  ctx.fillStyle = isUmpire ? '#64748b' : '#ffffff';
  ctx.fillRect(0, 24, 1024, 6);

  // === 1. 前胸區（x: 20..490, y: 20..778）===
  const fx = 256;
  // 雙線滾邊門襟（職棒經典扣子門襟）
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(fx - 16, 30, 32, 740);
  ctx.strokeStyle = isUmpire ? 'rgba(255,255,255,0.15)' : (isAmis ? '#ffd84d' : 'rgba(255,255,255,0.65)');
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fx - 16, 30); ctx.lineTo(fx - 16, 768);
  ctx.moveTo(fx + 16, 30); ctx.lineTo(fx + 16, 768);
  ctx.stroke();
  for (let by = 165; by <= 665; by += 96) {
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.beginPath(); ctx.arc(fx, by, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(fx - 1, by - 1, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (isUmpire) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '900 44px "Noto Sans TC", sans-serif';
    ctx.fillText('UMP', fx, 272);
  } else {
    // 胸前立體描邊隊名（職棒刺繡質感）
    const title = isAmis ? 'AMIS' : String(teamTag || 'CT').slice(0, 5);
    ctx.save();
    ctx.font = 'italic 900 58px "Noto Sans TC", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.52)';
    ctx.strokeText(title, fx, 258);
    ctx.lineWidth = 4;
    ctx.strokeStyle = isAmis ? '#c82b24' : accentHex;
    ctx.strokeText(title, fx, 258);
    ctx.fillStyle = isAmis ? '#ffd84d' : '#ffffff';
    ctx.fillText(title, fx, 258);
    ctx.restore();

    if (isAmis) {
      drawAmisTrim(ctx, 114, 314, 284, 34);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(130, 310, 252, 4);
      ctx.fillStyle = accentHex;
      ctx.fillRect(130, 316, 252, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(130, 330, 252, 4);
    }
    // 胸前雙層刺繡小背號
    ctx.font = '900 48px "Noto Sans TC", sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.strokeText(String(number ?? ''), fx + 74, 412);
    ctx.fillStyle = isAmis ? '#ffd84d' : '#ffffff';
    ctx.fillText(String(number ?? ''), fx + 74, 412);
  }

  // === 2. 後背區（x: 534..1004, y: 20..778）===
  const bx = 768;
  if (isUmpire) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '900 60px "Noto Sans TC", sans-serif';
    ctx.fillText('UMP', bx, 280);
  } else {
    // 背後中文姓名（外描邊提高清晰度）
    ctx.font = '900 66px "Noto Sans TC", sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.50)';
    ctx.strokeText(String(name || '').slice(0, 4), bx, 212);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(name || '').slice(0, 4), bx, 212);

    // 背後雙層電繡大背號
    ctx.font = '900 192px "Noto Sans TC", sans-serif';
    ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(0,0,0,0.48)';
    ctx.strokeText(String(number ?? ''), bx, 392);
    ctx.lineWidth = 8;
    ctx.strokeStyle = isAmis ? '#c82b24' : accentHex;
    ctx.strokeText(String(number ?? ''), bx, 392);
    ctx.fillStyle = isAmis ? '#ffd84d' : '#ffffff';
    ctx.fillText(String(number ?? ''), bx, 392);

    if (isAmis) {
      drawAmisTrim(ctx, 548, 524, 440, 40);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(606, 522, 324, 4);
      ctx.fillStyle = accentHex;
      ctx.fillRect(606, 528, 324, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(606, 544, 324, 4);
    }
  }

  // === 3. 短袖區（y: 820..1024，含袖口雙線飾邊與圓形隊徽臂章）===
  if (!isUmpire) {
    if (isAmis) {
      ctx.fillStyle = '#c82b24';
      ctx.fillRect(820, 820, 120, 204);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(812, 820, 10, 204);
      ctx.fillRect(936, 820, 10, 204);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(806, 820, 4, 204);
    } else {
      ctx.fillStyle = accentHex;
      ctx.fillRect(852, 820, 62, 204);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(844, 820, 6, 204);
      ctx.fillRect(916, 820, 6, 204);
    }
    // 圓形臂章
    ctx.fillStyle = isAmis ? '#ffd84d' : '#ffffff';
    ctx.beginPath(); ctx.arc(520, 920, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isAmis ? '#c82b24' : accentHex;
    ctx.beginPath(); ctx.arc(520, 920, 34, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  jerseyTexCache.set(key, tex);
  return tex;
}

// 球褲貼圖（白褲＋褲側細飾條／阿美族紋）
function makePantsTexture(pantsHex, stripeHex, isAmis, isUmpire) {
  const key = `p2|${pantsHex}|${stripeHex}|${isAmis ? 1 : 0}|${isUmpire ? 1 : 0}`;
  if (pantsTexCache.has(key)) return pantsTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const pg = ctx.createLinearGradient(0, 0, 0, 512);
  pg.addColorStop(0, pantsHex);
  pg.addColorStop(0.75, pantsHex);
  pg.addColorStop(1, isUmpire ? '#1f2937' : '#dce3ee');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, 512, 512);

  // 腰帶與皮帶環（頂部 y: 0..34）
  ctx.fillStyle = isUmpire ? '#0f172a' : (isAmis ? '#10254a' : '#0f172a');
  ctx.fillRect(0, 0, 512, 28);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(240, 4, 32, 20); // 銀色皮帶扣
  ctx.fillStyle = pantsHex;
  for (let lx = 44; lx < 500; lx += 84) ctx.fillRect(lx, 0, 10, 30);

  if (!isUmpire) {
    // 職棒褲側雙滾邊飾條
    ctx.fillStyle = isAmis ? '#c82b24' : stripeHex;
    ctx.fillRect(432, 28, 22, 484);
    ctx.fillStyle = isAmis ? '#ffd84d' : '#0f172a';
    ctx.fillRect(424, 28, 6, 484);
    ctx.fillRect(456, 28, 6, 484);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  pantsTexCache.set(key, tex);
  return tex;
}

// 貼合頭型的 Q 版棒球帽（Toons 賽璐璐＋外輪廓線）
function buildBaseballCap(colorHex, accentHex) {
  const g = new THREE.Group();
  const mat = makeToonMaterial({ color: colorHex });
  const accMat = makeToonMaterial({ color: accentHex });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
  crown.scale.set(0.093, 0.116, 0.122);
  crown.position.set(0, 0.110, 0.004);
  crown.rotation.x = -0.18;
  crown.castShadow = true;
  addToonOutline(crown, 0.045);
  g.add(crown);

  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 6), accMat);
  btn.position.set(0, 0.224, -0.018);
  g.add(btn);

  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.082, 0);
  brimShape.quadraticCurveTo(0, 0.028, 0.082, 0);
  brimShape.quadraticCurveTo(0.074, 0.066, 0, 0.084);
  brimShape.quadraticCurveTo(-0.074, 0.066, -0.082, 0);
  const brim = new THREE.Mesh(new THREE.ExtrudeGeometry(brimShape, { depth: 0.007, bevelEnabled: false, curveSegments: 12 }), mat);
  brim.rotation.x = Math.PI / 2 + 0.12;
  brim.position.set(0, 0.126, 0.068);
  brim.castShadow = true;
  addToonOutline(brim, 0.0045);
  g.add(brim);

  const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.020, 16), accMat);
  emblem.position.set(0, 0.166, 0.121);
  emblem.rotation.x = -0.45;
  g.add(emblem);
  return g;
}

// 貼合頭型的 Q 版打擊頭盔（賽璐璐＋高光帶＋外輪廓線）
function buildBattingHelmet(colorHex, accentHex, batsLeft) {
  const g = new THREE.Group();
  // 高光清漆烤漆質感頭盔（呈現主機級立體光澤反射）
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10
  });
  const padMat = makeToonMaterial({ color: '#1e293b' });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
  shell.scale.set(0.100, 0.124, 0.125);
  shell.position.set(0, 0.103, 0.004);
  shell.rotation.x = -0.12;
  shell.castShadow = true;
  addToonOutline(shell, 0.045);
  g.add(shell);

  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.074, 0); brimShape.quadraticCurveTo(0, 0.022, 0.074, 0);
  brimShape.quadraticCurveTo(0.064, 0.044, 0, 0.056); brimShape.quadraticCurveTo(-0.064, 0.044, -0.074, 0);
  const brim = new THREE.Mesh(new THREE.ExtrudeGeometry(brimShape, { depth: 0.008, bevelEnabled: false, curveSegments: 10 }), mat);
  brim.rotation.x = Math.PI / 2 + 0.18;
  brim.position.set(0, 0.118, 0.091);
  addToonOutline(brim, 0.0045);
  g.add(brim);

  const side = batsLeft ? -1 : 1;
  const flap = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
  flap.scale.set(0.015, 0.048, 0.044);
  flap.position.set(side * 0.088, 0.050, 0.024);
  addToonOutline(flap, 0.07);
  g.add(flap);

  const earHole = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), padMat);
  earHole.rotation.y = side * Math.PI / 2;
  earHole.position.set(side * 0.104, 0.050, 0.024);
  g.add(earHole);

  const ring = new THREE.Mesh(new THREE.CircleGeometry(0.024, 18), makeToonMaterial({ color: '#ffffff' }));
  ring.position.set(0, 0.186, 0.101);
  ring.rotation.x = -0.5;
  g.add(ring);
  const stripe = new THREE.Mesh(new THREE.CircleGeometry(0.017, 16), makeToonMaterial({ color: accentHex }));
  stripe.position.set(0, 0.187, 0.103);
  stripe.rotation.x = -0.5;
  g.add(stripe);
  return g;
}

// Q 版立體大釘鞋（飽滿鞋頭＋厚實白底＋隊色鞋面＋明顯鞋釘＋外輪廓線）
function buildCleat(primaryHex, accentHex) {
  const g = new THREE.Group();
  const upperMat = makeToonMaterial({ color: primaryHex });
  const soleMat = makeToonMaterial({ color: '#f8fafc' });
  const studMat = makeToonMaterial({ color: '#0f172a' });
  const stripeMat = makeToonMaterial({ color: accentHex });

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.135, 6, 12), upperMat);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(1.04, 1.05, 0.84);
  upper.position.set(0, 0.050, 0.046);
  upper.castShadow = true;
  addToonOutline(upper, 0.0055);
  g.add(upper);

  // 圓潤卡通大鞋頭護片
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), upperMat);
  toeCap.scale.set(1.04, 0.72, 1.12);
  toeCap.position.set(0, 0.044, 0.128);
  addToonOutline(toeCap, 0.005);
  g.add(toeCap);

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.028, 0.265), soleMat);
  sole.position.set(0, 0.018, 0.052);
  addToonOutline(sole, 0.0045);
  g.add(sole);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.020, 0.115), stripeMat);
  stripe.position.set(0, 0.052, 0.036);
  g.add(stripe);

  for (const [sx, sz] of [[-0.034, -0.035], [0.034, -0.035], [-0.034, 0.095], [0.034, 0.095], [0, 0.148]]) {
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.006, 0.018, 6), studMat);
    stud.position.set(sx, 0.002, sz);
    g.add(stud);
  }
  return g;
}

// Q 版立體棒球手套（加厚造型＋賽璐璐＋外輪廓線）
function buildGlove(throwsLeft) {
  const g = new THREE.Group();
  const leather = makeToonMaterial({ color: '#9a4f1b' });
  const pocket = makeToonMaterial({ color: '#5c2d0c' });
  const lace = makeToonMaterial({ color: '#eab676' });

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.120, 0.128, 0.040), leather);
  back.position.set(0, 0.04, -0.008);
  back.castShadow = true;
  addToonOutline(back, 0.005);
  g.add(back);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.020, 12), pocket);
  cup.rotation.x = Math.PI / 2;
  cup.position.set(0, 0.056, 0.014);
  g.add(cup);

  const fingerX = [-0.041, -0.014, 0.015, 0.042];
  const fingerLen = [0.072, 0.084, 0.080, 0.066];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, fingerLen[i], 4, 8), leather);
    f.position.set(fingerX[i], 0.118 + (i === 1 ? 0.006 : 0), 0.008);
    f.rotation.x = 0.24;
    f.castShadow = true;
    addToonOutline(f, 0.004);
    g.add(f);
  }

  const s = throwsLeft ? -1 : 1;
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.070, 4, 8), leather);
  thumb.position.set(s * 0.068, 0.082, 0.020);
  thumb.rotation.z = -s * 0.42;
  thumb.rotation.x = 0.28;
  addToonOutline(thumb, 0.004);
  g.add(thumb);

  const web = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.056, 0.014), lace);
  web.position.set(s * 0.046, 0.102, 0.018);
  web.rotation.z = -s * 0.22;
  g.add(web);

  return g;
}

function buildBat() {
  const g = new THREE.Group();
  const wood = makeToonMaterial({ color: '#dba96b' });
  const grip = makeToonMaterial({ color: '#1e293b' });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.017, 0.86, 12), wood);
  barrel.position.set(0, 0.43, 0);
  barrel.castShadow = true;
  addToonOutline(barrel, 0.0045);
  g.add(barrel);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.24, 10), grip);
  handle.position.set(0, 0.11, 0);
  g.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), grip);
  knob.position.set(0, -0.01, 0);
  g.add(knob);
  return g;
}

function buildCatcherChest(colorHex) {
  const g = new THREE.Group();
  const mat = makeToonMaterial({ color: colorHex });
  const trimMat = makeToonMaterial({ color: '#1e293b' });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.30, 0.040), mat);
  pad.position.set(0, -0.02, 0.098);
  pad.rotation.x = 0.12;
  pad.castShadow = true;
  addToonOutline(pad, 0.005);
  g.add(pad);
  for (let i = -1; i <= 1; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.020, 0.044), trimMat);
    rib.position.set(0, -0.02 + i * 0.074, 0.099);
    rib.rotation.x = 0.12;
    g.add(rib);
  }
  return g;
}

function buildCatcherMask() {
  const g = new THREE.Group();
  const barMat = makeToonMaterial({ color: '#0f172a' });
  const padMat = makeToonMaterial({ color: '#1e293b' });
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.013, 8, 20), padMat);
  frame.scale.set(0.94, 1.12, 0.72);
  frame.position.set(0, 0.035, 0.098);
  addToonOutline(frame, 0.0035);
  g.add(frame);
  for (let i = -2; i <= 2; i++) {
    const w = 0.142 - Math.abs(i) * 0.016;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, w, 6), barMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.035 + i * 0.024, 0.106);
    g.add(bar);
  }
  for (const sx of [-0.034, 0.034]) {
    const vbar = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.155, 6), barMat);
    vbar.position.set(sx, 0.035, 0.106);
    g.add(vbar);
  }
  return g;
}

// 立體腰帶與銀色皮帶扣（掛在 spine_01 底部腰線，不卡褲襠）
function buildWaistBelt(beltHex) {
  const g = new THREE.Group();
  const beltMat = makeToonMaterial({ color: beltHex || '#0f172a' });
  const buckleMat = makeToonMaterial({ color: '#e2e8f0' });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.154, 0.036, 18), beltMat);
  band.scale.set(1.06, 1.0, 0.80);
  band.position.set(0, -0.055, 0);
  addToonOutline(band, 0.0035);
  g.add(band);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.042, 0.022), buckleMat);
  buckle.position.set(0, -0.055, 0.120);
  addToonOutline(buckle, 0.0025);
  g.add(buckle);
  return g;
}

// Q 版卡通五官（大眼＋白色高光＋粗眉＋立體小鼻＋元氣表情嘴型，支援動態表情切換）
function buildCartoonFace(hairHex, skinTarget, seed) {
  const g = new THREE.Group();
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#1b1715' });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lashMat = new THREE.MeshBasicMaterial({ color: '#111827' });
  const browMat = makeToonMaterial({ color: hairHex || '#151210' });
  const noseColor = new THREE.Color().setRGB(skinTarget[0], skinTarget[1], skinTarget[2], THREE.SRGBColorSpace).multiplyScalar(0.95);
  const noseMat = makeToonMaterial({ color: noseColor });
  const mouthMat = new THREE.MeshBasicMaterial({ color: '#3b1d17' });
  const blushMat = new THREE.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.28 });

  const brows = [];
  for (const side of [-1, 1]) {
    // 眼白（飽滿微斜橢圓）
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), eyeWhiteMat);
    sclera.scale.set(1.05, 1.25, 0.42);
    sclera.position.set(side * 0.031, 0.084, 0.091);
    sclera.rotation.y = side * 0.20;
    g.add(sclera);

    // 上眼瞼弧線（強化動漫眼框對比）
    const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.0028, 0.022, 4, 6), lashMat);
    lash.rotation.z = Math.PI / 2 - side * 0.10;
    lash.position.set(side * 0.031, 0.100, 0.096);
    g.add(lash);

    // 雙層動漫瞳孔（深栗棕虹膜＋下緣暖光反光＋雙高光眼神光）
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0122, 12, 10), irisMat);
    iris.scale.set(0.98, 1.22, 0.48);
    iris.position.set(side * 0.030, 0.083, 0.097);
    g.add(iris);

    const irisGlow = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 8), new THREE.MeshBasicMaterial({ color: '#6b3e26' }));
    irisGlow.scale.set(1.05, 0.65, 0.35);
    irisGlow.position.set(side * 0.030, 0.078, 0.101);
    g.add(irisGlow);

    // 主眼神高光＋輔助小高光
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), catchlightMat);
    glint.position.set(side * 0.030 + 0.0042, 0.090, 0.103);
    g.add(glint);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.0020, 6, 6), catchlightMat);
    glint2.position.set(side * 0.030 - 0.0035, 0.079, 0.103);
    g.add(glint2);

    // 濃眉
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.028, 4, 6), browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.14;
    brow.position.set(side * 0.032, 0.112, 0.097);
    g.add(brow);
    brows.push({ mesh: brow, side });

    // 淡紅腮紅（偶數號球員帶元氣紅潤感）
    if (seed % 2 === 0) {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.013, 10), blushMat);
      blush.scale.set(1.25, 0.72, 1);
      blush.position.set(side * 0.048, 0.056, 0.083);
      blush.rotation.y = side * 0.48;
      g.add(blush);
    }
  }

  // 立體卡通小鼻
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 8), noseMat);
  nose.scale.set(1.05, 0.90, 1.15);
  nose.position.set(0, 0.049, 0.119);
  g.add(nose);

  // 元氣嘴巴（支援 normal / happy / intense / focus）
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.020, 0.105);
  const smileArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.017, 0.0028, 6, 12, Math.PI * 0.78),
    mouthMat
  );
  smileArc.rotation.z = Math.PI * 1.11;
  smileArc.position.set(0, 0.008, 0);
  mouthGroup.add(smileArc);

  const openSmile = new THREE.Mesh(new THREE.CircleGeometry(0.015, 12, 0, Math.PI), mouthMat);
  openSmile.rotation.z = Math.PI;
  openSmile.position.set(0, 0.004, 0.001);
  openSmile.visible = (seed % 3 === 1);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.002), eyeWhiteMat);
  teeth.position.set(0, 0.001, 0.002);
  teeth.visible = openSmile.visible;
  mouthGroup.add(openSmile, teeth);
  g.add(mouthGroup);

  function setExpr(mode) {
    const m = String(mode || 'normal').toLowerCase();
    if (m === 'happy' || m === 'cheer' || m === 'hr') {
      openSmile.visible = true;
      teeth.visible = true;
      brows.forEach(({ mesh, side }) => { mesh.rotation.z = Math.PI / 2 + side * 0.06; });
    } else if (m === 'intense' || m === 'angry' || m === 'pitch') {
      openSmile.visible = false;
      teeth.visible = false;
      brows.forEach(({ mesh, side }) => { mesh.rotation.z = Math.PI / 2 - side * 0.24; });
    } else {
      openSmile.visible = (seed % 3 === 1);
      teeth.visible = openSmile.visible;
      brows.forEach(({ mesh, side }) => { mesh.rotation.z = Math.PI / 2 - side * 0.14; });
    }
  }

  return { group: g, setExpr };
}

// 多款立體卡通髮型（從帽簷與頭盔邊緣自然露出的瀏海、鬢角與後髮束）
function buildCartoonHair(styleIdx, hairHex) {
  const g = new THREE.Group();
  const mat = makeToonMaterial({ color: hairHex || '#151210' });
  const s = styleIdx % 6;

  // 貼合頭顱下緣與後腦的基本髮層（確保帽子或頭盔下方不露光頭）
  const baseCap = new THREE.Mesh(new THREE.SphereGeometry(0.091, 18, 12, 0, Math.PI * 2, 0.35, Math.PI * 0.42), mat);
  baseCap.scale.set(1.0, 1.04, 1.14);
  baseCap.position.set(0, 0.095, -0.008);
  g.add(baseCap);

  // 兩側立體鬢角（全款式皆有微調變化）
  for (const side of [-1, 1]) {
    const sb = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.056, 7), mat);
    sb.position.set(side * 0.088, 0.072, 0.025);
    sb.rotation.z = side * 0.18;
    sb.rotation.x = Math.PI - 0.15;
    addToonOutline(sb, 0.0028);
    g.add(sb);
  }

  // 後腦勺立體髮尾（從帽後孔洞下方露出）
  const napeCount = s === 2 ? 2 : 4;
  for (let i = 0; i < napeCount; i++) {
    const t = (i - (napeCount - 1) / 2) * 0.028;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.050, 7), mat);
    tuft.position.set(t, 0.056, -0.098);
    tuft.rotation.x = Math.PI + 0.35;
    tuft.rotation.z = -t * 1.4;
    addToonOutline(tuft, 0.0028);
    g.add(tuft);
  }

  if (s === 0) {
    // 0: 熱血刺蝟短髮（帽簷下露出多束尖刺瀏海）
    for (const [bx, by, bz, rz, rx, len] of [
      [-0.044, 0.122, 0.088, 0.36, 0.72, 0.052],
      [-0.016, 0.125, 0.094, 0.12, 0.78, 0.058],
      [0.016, 0.125, 0.094, -0.14, 0.78, 0.056],
      [0.046, 0.121, 0.086, -0.38, 0.70, 0.050],
    ]) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.017, len, 7), mat);
      sp.position.set(bx, by, bz);
      sp.rotation.set(rx, 0, rz);
      addToonOutline(sp, 0.0028);
      g.add(sp);
    }
  } else if (s === 1) {
    // 1: 帥氣旁分斜瀏海
    const swoop = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.072, 5, 8), mat);
    swoop.position.set(0.014, 0.123, 0.088);
    swoop.rotation.set(0.25, 0.18, 1.18);
    addToonOutline(swoop, 0.003);
    g.add(swoop);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.046, 7), mat);
    tip.position.set(-0.042, 0.106, 0.085);
    tip.rotation.set(0.55, 0, 0.62);
    addToonOutline(tip, 0.0028);
    g.add(tip);
  } else if (s === 2) {
    // 2: 俐落陽光平頭（簡潔額前髮線）
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.018, 0.024), mat);
    fringe.position.set(0, 0.128, 0.082);
    addToonOutline(fringe, 0.0025);
    g.add(fringe);
  } else if (s === 3) {
    // 3: 蓬鬆微捲短髮（兩側與額前圓潤捲束）
    for (const [cx, cy, cz, r] of [
      [-0.046, 0.116, 0.080, 0.022],
      [-0.018, 0.124, 0.088, 0.023],
      [0.018, 0.124, 0.088, 0.023],
      [0.048, 0.114, 0.078, 0.022],
      [-0.082, 0.092, 0.036, 0.020],
      [0.082, 0.092, 0.036, 0.020],
    ]) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
      curl.position.set(cx, cy, cz);
      addToonOutline(curl, 0.0028);
      g.add(curl);
    }
  } else if (s === 4) {
    // 4: 上抓立體飛機頭（額前微翹弧形髮束）
    const quiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.045, 6, 8), mat);
    quiff.position.set(0, 0.128, 0.094);
    quiff.rotation.set(-0.55, 0, Math.PI / 2);
    addToonOutline(quiff, 0.003);
    g.add(quiff);
  } else {
    // 5: 經典運動短髮（整齊微斜前瀏海）
    for (const [bx, by, bz, rz] of [
      [-0.036, 0.122, 0.088, 0.18],
      [0, 0.124, 0.092, 0.05],
      [0.036, 0.122, 0.088, -0.18],
    ]) {
      const lock = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.044, 7), mat);
      lock.position.set(bx, by, bz);
      lock.rotation.set(0.85, 0, rz);
      addToonOutline(lock, 0.0026);
      g.add(lock);
    }
  }
  return g;
}

// 衣服邊緣：用「綁定姿勢的高度」在像素上裁切，衣襬、袖口、褲管是平滑的直線，不會一格一格鋸齒
function clipShell(mat, key, cond) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBindPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBindPos;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (${cond}) discard;`);
  };
  return mat;
}

// 建立一位完整的 CC0 3D 寫實比例棒球員實例


const gloveTexCache = new Map();
function makeBattingGloveTexture(jerseyHex, accentHex) {
  const key = `bg2|${jerseyHex}|${accentHex}`;
  if (gloveTexCache.has(key)) return gloveTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // 基底：乾淨純白職棒羊皮打擊手套（掌心與五指一體成形，無碎斑）
  ctx.fillStyle = '#f3f5f8';
  ctx.fillRect(0, 0, 512, 512);
  // 掌背球隊主色護片（僅在 v > 0.72 -> canvas y < 145 的平順掌背區，避免跨過側邊產生斑駁）
  const backGrad = ctx.createLinearGradient(0, 0, 0, 165);
  backGrad.addColorStop(0.0, jerseyHex || '#132f57');
  backGrad.addColorStop(0.82, jerseyHex || '#132f57');
  backGrad.addColorStop(1.0, '#f3f5f8');
  ctx.fillStyle = backGrad;
  ctx.fillRect(72, 0, 195, 165);
  // 掌背亮色細飾條
  ctx.fillStyle = accentHex || '#f5d042';
  ctx.fillRect(148, 0, 22, 130);
  // 掌心淡灰止滑區（平順圓角，不生硬）
  ctx.fillStyle = '#dfe4ec';
  ctx.fillRect(88, 360, 175, 152);
  // 護腕帶（u ∈ [0, 0.16] -> x ∈ [0, 82]）：乾淨俐落的球隊主色＋亮色束帶
  ctx.fillStyle = jerseyHex || '#132f57';
  ctx.fillRect(0, 0, 82, 512);
  ctx.fillStyle = accentHex || '#f5d042';
  ctx.fillRect(16, 0, 20, 512);
  // 指節細微壓紋線
  ctx.fillStyle = 'rgba(20, 28, 42, 0.10)';
  ctx.fillRect(344, 0, 5, 512);
  ctx.fillRect(422, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  gloveTexCache.set(key, tex);
  return tex;
}

// 3D 職棒打擊手套（360° 全包覆動態鎖棒握拳模型：四指與拇指每幀精準鎖定球棒軸線，0mm 縫隙）
function buildBattingGlove(side, jerseyColor, accentColor) {
  const g = new THREE.Group();
  const palmSign = side === 'l' ? 1 : -1; // hand_l +X 為掌心側，hand_r -X 為掌心側

  const leatherWhite = makeToonMaterial({ color: '#f4f6f9' });
  const teamMat = makeToonMaterial({ color: jerseyColor || '#132f57' });
  const accentMat = makeToonMaterial({ color: accentColor || '#d63b30' });
  const gripPadMat = makeToonMaterial({ color: '#1e2530' });

  // 1. 護腕帶與魔鬼氈束帶（完全覆蓋手腕關節，消除蒙皮凹折與膚色外露）
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.058, 18), teamMat);
  cuff.position.set(0, 0.008, 0);
  cuff.scale.set(0.86, 1, 1.12);
  g.add(cuff);

  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.017, 18), accentMat);
  strap.position.set(0, 0.004, 0);
  strap.scale.set(0.88, 1, 1.14);
  g.add(strap);

  // 2. 動態掌部橋接組件（在 solveTwoHandBatGripIK 中由手腕直線銜接至握棒指根，100% 完整包覆原生手掌絕不漏膚色）
  const palmBridge = new THREE.Group();
  palmBridge.position.set(0, 0.014, 0);

  // 飽滿圓潤皮革手掌外殼（完整覆蓋低模手掌與指根交界）
  const palmCore = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.044, 1.06, 18), leatherWhite);
  palmCore.position.set(0, 0.51, 0);
  palmCore.scale.set(0.84, 1.0, 1.18);
  palmBridge.add(palmCore);

  // 掌背球隊配色圓弧護墊（位於 -palmSign*X 側）
  const backPad = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.045, 0.78, 16, 1, false, palmSign > 0 ? Math.PI * 1.12 : Math.PI * 0.12, Math.PI * 0.76), teamMat);
  backPad.position.set(0, 0.48, 0);
  backPad.scale.set(0.86, 1.0, 1.20);
  palmBridge.add(backPad);

  const backStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0455, 0.0455, 0.16, 16, 1, false, palmSign > 0 ? Math.PI * 1.18 : Math.PI * 0.18, Math.PI * 0.64), accentMat);
  backStripe.position.set(0, 0.52, 0);
  backStripe.scale.set(0.87, 1.0, 1.21);
  palmBridge.add(backStripe);

  // 掌心黑色防滑墊（位於 +palmSign*X 側）
  const palmPad = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.80, 16, 1, false, palmSign > 0 ? Math.PI * 0.15 : Math.PI * 1.15, Math.PI * 0.70), gripPadMat);
  palmPad.position.set(0, 0.52, 0);
  palmPad.scale.set(0.86, 1.0, 1.18);
  palmBridge.add(palmPad);

  g.add(palmBridge);

  // 3. 360° 全包覆四指＋內扣拇指握拳組件（局部原點 = 球棒中心、+Z = 球棒朝棒頭、-Y = 指向手腕、+X = 掌心側）
  const fingerWrap = new THREE.Group();
  fingerWrap.position.set(palmSign * 0.024, 0.094, 0);

  const fz = [0.0245, 0.0082, -0.0082, -0.0245]; // 四指總寬 6.7cm，雙手無縫靠攏
  const fRad = [0.0094, 0.0098, 0.0095, 0.0087];
  const wrapR = 0.0222; // 內徑 = 0.0222 - 0.0096 = 0.0126m，緊箍半徑 0.0155m 的球棒握把（零縫隙）

  for (let i = 0; i < 4; i++) {
    // 完整 360° 實心圓環，確保從正面、側面、背面、斜角都緊緊握住球棒
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(wrapR, fRad[i], 12, 24, Math.PI * 2),
      leatherWhite
    );
    ring.position.set(0, 0, fz[i]);
    fingerWrap.add(ring);

    // 掌背指關節防滑護塊（凸顯四指立體分節）
    const kn = new THREE.Mesh(new THREE.SphereGeometry(fRad[i] * 0.92, 10, 8), teamMat);
    kn.position.set(-palmSign * 0.018, -0.014, fz[i]);
    fingerWrap.add(kn);

    // 指尖握墊微深色縫線（位於內側掌心端）
    const tipPad = new THREE.Mesh(new THREE.SphereGeometry(fRad[i] * 0.78, 8, 8), gripPadMat);
    tipPad.position.set(palmSign * 0.021, -0.010, fz[i]);
    fingerWrap.add(tipPad);
  }

  // 內側掌根防滑圓柱墊（緊貼球棒靠近手腕那側，銜接手掌與四指無縫隙）
  const innerCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.066, 12), gripPadMat);
  innerCushion.rotation.x = Math.PI / 2;
  innerCushion.position.set(palmSign * 0.008, -0.021, 0);
  fingerWrap.add(innerCushion);

  // 4. 圓弧包覆式內扣拇指（白色皮革圓弧緊密扣壓在食指與中指上，絕不外翹）
  const thumbArc = new THREE.Mesh(
    new THREE.TorusGeometry(wrapR + 0.0055, 0.0086, 10, 16, Math.PI * 0.72),
    leatherWhite
  );
  thumbArc.position.set(0, 0, 0.020);
  thumbArc.rotation.z = palmSign > 0 ? -Math.PI * 0.38 : Math.PI * 0.66;
  thumbArc.rotation.x = 0.22;
  fingerWrap.add(thumbArc);

  const thumbPad = new THREE.Mesh(new THREE.SphereGeometry(0.0092, 10, 8), gripPadMat);
  thumbPad.position.set(palmSign * 0.024, 0.012, 0.014);
  fingerWrap.add(thumbPad);

  g.add(fingerWrap);

  g.userData.palmBridge = palmBridge;
  g.userData.fingerWrap = fingerWrap;
  g.userData.palmSign = palmSign;

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function createCC0PlayerRig(pack, opts = {}) {
  const role = opts.role || 'fielder';
  const name = opts.name || '';
  const number = opts.number ?? '';
  const isAmis = Boolean(opts.isAmis);
  const isUmpire = role === 'umpire';
  const batsLeft = Boolean(opts.batsLeft);
  const throwsLeft = Boolean(opts.throwsLeft);

  const jerseyColor = isUmpire ? '#1a2333' : (opts.jerseyBg || (isAmis ? '#10254a' : '#1d4ed8'));
  const accentColor = isUmpire ? '#94a3b8' : (opts.jerseyAccent || (isAmis ? '#ffd84d' : '#e11d48'));
  const pantsColor = isUmpire ? '#2b3342' : '#f4f6fa';
  const h = hashStr(`${name}_${number}_${role}`);
  const fSkin = FOREIGN_SKIN_MAP[String(name || '').trim()];
  const skinHex = fSkin ? fSkin.hex : SKIN_TONES[h % SKIN_TONES.length];
  const skinLift = fSkin ? fSkin.lift : (0.74 + (h % 3) * 0.03);
  const skinTarget = fSkin ? fSkin.target : [0.98 - (h % 3) * 0.025, 0.77 - (h % 3) * 0.025, 0.61 - (h % 3) * 0.025];
  const hairHex = HAIR_TONES[(h >> 3) % HAIR_TONES.length];

  const root = new THREE.Group();
  root.userData.isCC0 = true;
  root.userData.role = role;
  root.userData.throwsLeft = throwsLeft;
  root.userData.batsLeft = batsLeft;

  const model = SkeletonUtils.clone(pack.playerScene);
  root.add(model);

  const bones = {};
  let bodyMesh = null;
  model.traverse((obj) => {
    if (obj.isBone) bones[obj.name] = obj;
    if (obj.isSkinnedMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      if (obj.name === 'Eyebrows' || obj.name === 'Eyes') {
        obj.visible = false;
      }
      if (obj.material && /Superhero/i.test(obj.material.name || '')) {
        bodyMesh = obj;
      }
    }
  });

  // 健美體型 → 一般棒球員體型（只做一次，所有球員共用幾何）
  if (bodyMesh) naturalizeBody(bodyMesh);

  // 記錄 T-pose 原始局部與世界四元數（供世界座標軸無關之關鍵幀動畫轉換使用）
  root.updateMatrixWorld(true);
  const bindQuats = {};
  const bindWorldQuats = {};
  const bindWorldQuatInvs = {};
  const bindPelvisPos = bones.pelvis ? bones.pelvis.position.clone() : new THREE.Vector3();
  for (const [bName, b] of Object.entries(bones)) {
    bindQuats[bName] = b.quaternion.clone();
    const wq = b.getWorldQuaternion(new THREE.Quaternion());
    bindWorldQuats[bName] = wq;
    bindWorldQuatInvs[bName] = wq.clone().invert();
  }

  // 隱藏原始寫實底模，改掛載原創 2.4 頭身圓潤立體棒球公仔外殼（完整沿用標準骨架動畫）
  if (bodyMesh) bodyMesh.visible = false;

  const teamTag = isUmpire ? 'UMP' : (opts.teamTag || (isAmis ? 'AMIS' : 'PRO'));
  const stylizedSkinHex = fSkin
    ? '#' + new THREE.Color().setRGB(fSkin.target[0], fSkin.target[1], fSkin.target[2], THREE.SRGBColorSpace).getHexString()
    : ['#f2cba9', '#eec4a0', '#e8ba93'][h % 3];

  const stylized = mountStylizedCharacter({
    root,
    model,
    bones,
    bindWorldQuatInvs,
    role,
    name,
    number,
    isAmis,
    isUmpire,
    batsLeft,
    throwsLeft,
    jerseyColor,
    accentColor,
    pantsColor,
    skinHex: stylizedSkinHex,
    hairHex,
    teamTag,
    seed: h
  });

  const faceCtrl = stylized.faceCtrl;
  const gloveBone = stylized.gloveBone;
  const batMesh = stylized.batMesh;
  const gloveMesh = stylized.gloveMesh;
  const battingGloves = null;
  const battingGloveShellRef = null;

  const mixer = new THREE.AnimationMixer(model);

  return {
    root,
    model,
    bones,
    bindQuats,
    bindWorldQuats,
    bindWorldQuatInvs,
    bindPelvisPos,
    mixer,
    clips: pack.clips,
    activeAction: null,
    activeClipName: '',
    isCC0: true,
    gloveBone,
    batMesh,
    gloveMesh,
    battingGloves,
    battingGloveShell: battingGloveShellRef,
    setBatVisible(v) {
      const on = Boolean(v);
      if (batMesh) batMesh.visible = on;
      if (stylized && stylized.setBattingHands) stylized.setBattingHands(on);
      if (battingGloveShellRef) {
        battingGloveShellRef.visible = on;
      }
      // 切換非握棒狀態時還原裸手手指縮放
      if (!on) {
        for (const fn of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
          for (const sd of ['l', 'r']) {
            const b = bones[`${fn}_01_${sd}`];
            if (b) b.scale.set(1, 1, 1);
          }
        }
      }
    },
    setHeadgear(mode) {
      if (root.userData.cap) root.userData.cap.visible = mode !== 'helmet';
      if (root.userData.helmet) root.userData.helmet.visible = mode === 'helmet';
    },
    setOpacityFade(alpha) {
      // 半透明（例如 1P 打擊時的捕手，不擋住好球帶）；只在數值改變時才改材質
      root.visible = alpha >= 0.15;
      const a = Math.round(Math.min(1, Math.max(0, alpha)) * 20) / 20;
      if (root.userData.fadeAlpha === a) return;
      root.userData.fadeAlpha = a;
      root.traverse((o) => {
        if (o.userData && o.userData.isToonOutline) {
          o.visible = a >= 0.95;
          return;
        }
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.userData && m.userData.isToonOutline) return;
          if (m.userData.baseTransparent === undefined) m.userData.baseTransparent = m.transparent;
          m.transparent = a < 1 || m.userData.baseTransparent;
          m.opacity = a;
          m.depthWrite = a >= 1;
          m.needsUpdate = true;
        });
      });
    },
    setExpr(mode) { if (faceCtrl) faceCtrl.setExpr(mode); },
    setExpression(mode) { if (faceCtrl) faceCtrl.setExpr(mode); }
  };
}
