// bb3d-model.js — Quaternius CC0 寫實比例 3D 球員模型、UV 烘焙貼身球衣外殼與寫實裝備掛載
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadMocapPack } from './bb3d-mocap.js';
import { loadObmPack } from './bb3d-obm.js';
import { naturalizeBody, loosenUniform } from './bb3d-body.js';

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
  (out.anims.animations || []).forEach((c) => { clips[c.name] = c; });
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

// 貼合頭型的棒球帽：尺寸照頭骨量出來的（頭骨局部座標 x ±0.08、頂 0.188、後 -0.083、額頭約 0.09）
function buildBaseballCap(colorHex, accentHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7, metalness: 0.02 });
  const accMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5 });
  // 帽冠：半個橢球，下緣在眉毛上方、後面略低
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
  crown.scale.set(0.089, 0.110, 0.118);
  crown.position.set(0, 0.112, 0.004);
  crown.rotation.x = -0.18; // 前高後低
  crown.castShadow = true;
  g.add(crown);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 6), mat);
  btn.position.set(0, 0.220, -0.018);
  g.add(btn);
  // 帽簷：往前伸約 7 公分、微微下彎
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.078, 0);
  brimShape.quadraticCurveTo(0, 0.026, 0.078, 0);
  brimShape.quadraticCurveTo(0.070, 0.060, 0, 0.078);
  brimShape.quadraticCurveTo(-0.070, 0.060, -0.078, 0);
  const brim = new THREE.Mesh(new THREE.ExtrudeGeometry(brimShape, { depth: 0.006, bevelEnabled: false, curveSegments: 12 }), mat);
  brim.rotation.x = Math.PI / 2 + 0.12;
  brim.position.set(0, 0.126, 0.068);
  brim.castShadow = true;
  g.add(brim);
  const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), accMat);
  emblem.position.set(0, 0.165, 0.117);
  emblem.rotation.x = -0.45;
  g.add(emblem);
  return g;
}

// 貼合頭型的打擊頭盔（右打護左耳 +X、左打護右耳 -X，護耳面向投手）
function buildBattingHelmet(colorHex, accentHex, batsLeft) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.15, metalness: 0.14 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
  shell.scale.set(0.097, 0.120, 0.122);
  shell.position.set(0, 0.104, 0.004);
  shell.rotation.x = -0.12;
  shell.castShadow = true;
  g.add(shell);
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.070, 0); brimShape.quadraticCurveTo(0, 0.02, 0.070, 0);
  brimShape.quadraticCurveTo(0.06, 0.04, 0, 0.05); brimShape.quadraticCurveTo(-0.06, 0.04, -0.070, 0);
  const brim = new THREE.Mesh(new THREE.ExtrudeGeometry(brimShape, { depth: 0.007, bevelEnabled: false, curveSegments: 10 }), mat);
  brim.rotation.x = Math.PI / 2 + 0.18;
  brim.position.set(0, 0.118, 0.090);
  g.add(brim);
  const side = batsLeft ? -1 : 1;
  const flap = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
  flap.scale.set(0.014, 0.046, 0.042);
  flap.position.set(side * 0.086, 0.050, 0.024);
  g.add(flap);
  const earHole = new THREE.Mesh(new THREE.CircleGeometry(0.011, 12), padMat);
  earHole.rotation.y = side * Math.PI / 2;
  earHole.position.set(side * 0.101, 0.050, 0.024);
  g.add(earHole);
  const ring = new THREE.Mesh(new THREE.CircleGeometry(0.022, 18), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }));
  ring.position.set(0, 0.184, 0.099);
  ring.rotation.x = -0.5;
  g.add(ring);
  const stripe = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.22, metalness: 0.15 }));
  stripe.position.set(0, 0.185, 0.101);
  stripe.rotation.x = -0.5;
  g.add(stripe);
  return g;
}


// 棒球釘鞋（包覆全腳掌）
function buildCleat(primaryHex, accentHex) {
  const g = new THREE.Group();
  const upperMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7 });
  const studMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.35 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5 });

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.135, 6, 12), upperMat);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(0.94, 1.0, 0.76);
  upper.position.set(0, 0.044, 0.042);
  upper.castShadow = true;
  g.add(upper);

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.022, 0.24), soleMat);
  sole.position.set(0, 0.015, 0.045);
  g.add(sole);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.016, 0.11), stripeMat);
  stripe.position.set(0, 0.044, 0.032);
  g.add(stripe);

  for (const [sx, sz] of [[-0.028, -0.028], [0.028, -0.028], [-0.028, 0.085], [0.028, 0.085], [0, 0.132]]) {
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, 0.013, 6), studMat);
    stud.position.set(sx, 0.0, sz);
    g.add(stud);
  }
  return g;
}

// 寫實皮革棒球手套（約手掌 1.6 倍：彎曲掌面＋四指套＋拇指＋網擋，絕非圓球）
function buildGlove(throwsLeft) {
  const g = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ color: '#8b4513', roughness: 0.70 });
  const pocket = new THREE.MeshStandardMaterial({ color: '#5c2d0c', roughness: 0.84 });
  const lace = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.8 });

  // 掌心背殼（微彎扁形）
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.115, 0.032), leather);
  back.position.set(0, 0.04, -0.008);
  back.castShadow = true;
  g.add(back);

  // 凹陷接球袋
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.016, 12), pocket);
  cup.rotation.x = Math.PI / 2;
  cup.position.set(0, 0.055, 0.012);
  g.add(cup);

  // 四根指套（自然略彎曲）
  const fingerX = [-0.036, -0.012, 0.013, 0.037];
  const fingerLen = [0.068, 0.078, 0.074, 0.062];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, fingerLen[i], 4, 8), leather);
    f.position.set(fingerX[i], 0.112 + (i === 1 ? 0.005 : 0), 0.006);
    f.rotation.x = 0.24;
    f.castShadow = true;
    g.add(f);
  }

  // 拇指＋網擋（依左右手鏡像）
  const s = throwsLeft ? -1 : 1;
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.065, 4, 8), leather);
  thumb.position.set(s * 0.060, 0.078, 0.018);
  thumb.rotation.z = -s * 0.42;
  thumb.rotation.x = 0.28;
  g.add(thumb);

  const web = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.052, 0.010), lace);
  web.position.set(s * 0.042, 0.098, 0.016);
  web.rotation.z = -s * 0.22;
  g.add(web);

  return g;
}

function buildBat() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#d2a266', roughness: 0.45 });
  const grip = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.015, 0.86, 12), wood);
  barrel.position.set(0, 0.43, 0);
  barrel.castShadow = true;
  g.add(barrel);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.24, 10), grip);
  handle.position.set(0, 0.11, 0);
  g.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), grip);
  knob.position.set(0, -0.01, 0);
  g.add(knob);
  return g;
}

function buildCatcherChest(colorHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.68, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.78 });
  // 貼合胸口曲面的輕薄護胸（對齊 spine_03 局部軸向，不再斜插出大塊方板）
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.28, 0.032), mat);
  pad.position.set(0, -0.02, 0.095);
  pad.rotation.x = 0.12;
  pad.castShadow = true;
  g.add(pad);
  for (let i = -1; i <= 1; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.016, 0.036), trimMat);
    rib.position.set(0, -0.02 + i * 0.072, 0.096);
    rib.rotation.x = 0.12;
    g.add(rib);
  }
  return g;
}

function buildCatcherMask() {
  const g = new THREE.Group();
  const barMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.38, metalness: 0.55 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  // 外框護墊環，緊貼臉部前緣（避免裸露橫條浮在半空）
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.010, 8, 20), padMat);
  frame.scale.set(0.92, 1.12, 0.7);
  frame.position.set(0, 0.035, 0.095);
  g.add(frame);
  for (let i = -2; i <= 2; i++) {
    const w = 0.135 - Math.abs(i) * 0.016;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, w, 6), barMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.035 + i * 0.024, 0.102);
    g.add(bar);
  }
  for (const sx of [-0.032, 0.032]) {
    const vbar = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.15, 6), barMat);
    vbar.position.set(sx, 0.035, 0.102);
    g.add(vbar);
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

  const leatherWhite = new THREE.MeshStandardMaterial({ color: '#f4f6f9', roughness: 0.52, metalness: 0.05 });
  const teamMat = new THREE.MeshStandardMaterial({ color: jerseyColor || '#132f57', roughness: 0.46, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor || '#d63b30', roughness: 0.40, metalness: 0.12 });
  const gripPadMat = new THREE.MeshStandardMaterial({ color: '#1e2530', roughness: 0.80, metalness: 0.04 });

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
      if (obj.name === 'Eyebrows' && obj.material) {
        obj.material = obj.material.clone();
        obj.material.color = new THREE.Color(isUmpire ? '#3f352f' : hairHex);
        obj.material.roughness = 0.9;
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

  // 手掌縮小一點（Superhero 比例的手偏大）
  if (bones.hand_l) bones.hand_l.scale.setScalar(0.86);
  if (bones.hand_r) bones.hand_r.scale.setScalar(0.86);

  // 1. 底層身體材質：覆蓋區塗成深色內搭衣褲（彎曲處絕不露皮膚）
  let battingGloveShellRef = null;
  if (bodyMesh) {
    const skinMat = bodyMesh.material.clone();
    skinMat.color = new THREE.Color(skinHex);
    // 拿掉法線貼圖與粗糙度貼圖：原模型把肌肉線條畫在法線貼圖上，看起來像健美選手
    skinMat.normalMap = null;
    skinMat.roughnessMap = null;
    skinMat.roughness = 0.58;
    skinMat.metalness = 0.02;
    const underColor = new THREE.Color(jerseyColor);
    const sockUnder = new THREE.Color(isUmpire ? '#1e293b' : jerseyColor);
    const pantsUnder = new THREE.Color(pantsColor).multiplyScalar(0.92);
    const cacheKey = 'bb_skin_v9';
    skinMat.customProgramCacheKey = () => cacheKey;
    const linearSkinTarget = new THREE.Color().setRGB(skinTarget[0], skinTarget[1], skinTarget[2], THREE.SRGBColorSpace);
    skinMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSkinLift = { value: skinLift };
      shader.uniforms.uSkinTarget = { value: linearSkinTarget };
      shader.uniforms.uUnderJersey = { value: underColor };
      shader.uniforms.uUnderPants = { value: pantsUnder };
      shader.uniforms.uUnderSock = { value: sockUnder };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalPos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;\nuniform float uSkinLift;\nuniform vec3 uSkinTarget;\nuniform vec3 uUnderJersey;\nuniform vec3 uUnderPants;\nuniform vec3 uUnderSock;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          if (vLocalPos.y > 0.93 && vLocalPos.y < 1.54 && abs(vLocalPos.x) < 0.43) {
            diffuseColor.rgb = uUnderJersey;
          } else if (vLocalPos.y >= 0.375 && vLocalPos.y <= 0.93) {
            diffuseColor.rgb = uUnderPants;
          } else if (vLocalPos.y >= 0.118 && vLocalPos.y < 0.375) {
            diffuseColor.rgb = uUnderSock;
          } else if (vLocalPos.y < 0.118) {
            // 釘鞋：黑色鞋面、白色鞋底、側面一條白線（遠看也看得到腳）
            diffuseColor.rgb = vec3(0.045, 0.05, 0.06);
            if (vLocalPos.y < 0.026) diffuseColor.rgb = vec3(0.92, 0.92, 0.9);
            else if (vLocalPos.y > 0.048 && vLocalPos.y < 0.062 && vLocalPos.z > -0.08) diffuseColor.rgb = vec3(0.92, 0.92, 0.9);
          } else {
            diffuseColor.rgb = mix(diffuseColor.rgb, uSkinTarget, uSkinLift);
          }`);
    };
    bodyMesh.material = skinMat;

    // 2. 掛載貼身球衣／球褲／長襪 SkinnedMesh（背號、姓名、隊徽、菱紋全部烘焙在球衣 UV 貼圖上）
    const shells = buildClothingShellGeometries(bodyMesh.geometry, bodyMesh.skeleton);
    const clothNormal = getClothNormalMap();
    const teamTag = isUmpire ? 'UMP' : (opts.teamTag || (isAmis ? 'AMIS' : 'PRO'));
    const jerseyTex = makeJerseyTexture(name, number, teamTag, jerseyColor, accentColor, isAmis, isUmpire);
    const pantsTex = makePantsTexture(pantsColor, accentColor, isAmis, isUmpire);

    const jerseyMat = new THREE.MeshStandardMaterial({
      map: jerseyTex,
      normalMap: clothNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.78,
      metalness: 0.03,
      side: THREE.DoubleSide
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      map: pantsTex,
      normalMap: clothNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.80,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const socksMat = new THREE.MeshStandardMaterial({
      color: isUmpire ? '#1e293b' : jerseyColor,
      roughness: 0.82,
      side: THREE.DoubleSide
    });

    const addShell = (geo, mat, label) => {
      const sm = new THREE.SkinnedMesh(geo, mat);
      sm.name = label;
      sm.castShadow = true;
      sm.receiveShadow = true;
      sm.frustumCulled = false;
      sm.bind(bodyMesh.skeleton, bodyMesh.bindMatrix);
      bodyMesh.parent.add(sm);
      return sm;
    };
    clipShell(jerseyMat, 'bb_jersey_clip', 'vBindPos.y < 0.925 || abs(vBindPos.x) > 0.415 || vBindPos.y > 1.49 - 0.03 * step(0.0, vBindPos.z)');
    clipShell(socksMat, 'bb_socks_clip', 'vBindPos.y > 0.372 || vBindPos.y < 0.112');
    clipShell(pantsMat, 'bb_pants_clip', 'vBindPos.y < 0.375 || vBindPos.y > 0.94');
    addShell(shells.jerseyGeo, jerseyMat, 'JerseyShell');
    addShell(shells.pantsGeo, pantsMat, 'PantsShell');
    addShell(shells.socksGeo, socksMat, 'SocksShell');
    if (shells.glovesGeo && shells.glovesGeo.attributes.position.count > 0 && !isUmpire) {
      const gloveMat = new THREE.MeshStandardMaterial({
        map: makeBattingGloveTexture(jerseyColor, accentColor),
        roughness: 0.54,
        metalness: 0.04,
        side: THREE.DoubleSide,
      });
      clipShell(gloveMat, 'bb_glove_clip', 'abs(vBindPos.x) < 0.652');
      battingGloveShellRef = addShell(shells.glovesGeo, gloveMat, 'GlovesShell');
      battingGloveShellRef.visible = (role === 'batter');
    }
  }

  // 3. 體型差異＋頭部微放大 12%
  const heightScale = isUmpire ? 0.98 : (0.94 + (h % 13) * 0.011);
  const widthScale = isUmpire ? 1.04 : (0.93 + ((h >> 4) % 11) * 0.012);
  model.scale.set(widthScale, heightScale, widthScale);
  if (bones.Head) bones.Head.scale.setScalar(1.12);

  // 4. 頭髮／鬍子與貼合頭型的帽子／打擊頭盔
  if (bones.Head) {
    const hairSrc = pack.hairBuzzed; // 戴帽子、頭盔，只用短髮（長髮會穿出帽頂）
    const hairClone = hairSrc.clone(true);
    hairClone.traverse((m) => {
      if (m.isMesh) {
        m.material = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });
        m.castShadow = true;
      }
    });
    hairClone.position.set(0, -1.61, 0);
    bones.Head.add(hairClone);

    // 移除 hair_beard.glb 掛載：原偏移 (0, -1.61, 0) 在近景鏡頭下巴易穿模成鋸齒黑塊

    const cap = buildBaseballCap(jerseyColor, accentColor);
    const helmet = buildBattingHelmet(jerseyColor, accentColor, batsLeft);
    bones.Head.add(cap);
    bones.Head.add(helmet);
    const useHelmet = role === 'batter' || role === 'runner';
    cap.visible = !useHelmet;
    helmet.visible = useHelmet;
    root.userData.cap = cap;
    root.userData.helmet = helmet;

    if (role === 'catcher') {
      const mask = buildCatcherMask();
      mask.position.set(0, 0.015, 0);
      bones.Head.add(mask);
    }
  }

  // 5. 細皮帶環掛到 pelvis，捕手護胸掛到 spine_03（不再有任何浮動背板／胸板）
  // （皮帶拿掉：掛在骨盆骨頭上會跑到褲襠位置；球衣下緣已經是平滑直線）
  if (bones.spine_03 && role === 'catcher') {
    bones.spine_03.add(buildCatcherChest(jerseyColor));
  }

  // 6. 釘鞋直接畫在腳上（見皮膚材質），不另外掛模型

  // 7. 寫實手套與木棒
  const gloveBone = throwsLeft ? bones.hand_r : bones.hand_l;
  const batBone = batsLeft ? bones.hand_l : bones.hand_r;
  let gloveMesh = null;
  let batMesh = null;

  if (gloveBone && role !== 'batter' && role !== 'runner' && role !== 'umpire') {
    gloveMesh = buildGlove(throwsLeft);
    gloveMesh.position.set(0, 0.05, 0.015);
    gloveBone.add(gloveMesh);
  }
  let battingGloves = null;
  if (batBone && (role === 'batter' || role === 'runner')) {
    batMesh = buildBat();
    batMesh.position.set(0, 0.04, 0.02);
    batMesh.rotation.set(Math.PI * 0.48, 0, batsLeft ? 0.25 : -0.25);
    batMesh.visible = role === 'batter';
    batBone.add(batMesh);

    // 已改用貼身蒙皮五指打擊手套 battingGloveShellRef
  }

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
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.userData.baseTransparent === undefined) m.userData.baseTransparent = m.transparent;
          m.transparent = a < 1 || m.userData.baseTransparent;
          m.opacity = a;
          m.depthWrite = a >= 1;
          m.needsUpdate = true;
        });
      });
    },
    setExpr() {},
    setExpression() {}
  };
}
