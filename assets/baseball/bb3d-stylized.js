// bb3d-stylized.js — 原創圓潤 2.4 頭身立體棒球公仔外殼模組
// 掛載於既有標準骨架關節上，完全相容所有投打跑守動畫、表情切換與半透明淡化。
import * as THREE from 'three';

const FACE_TEX_CACHE = new Map();
const LOGO_TEX_CACHE = new Map();

function makeStylizedFaceTexture(eyeStyle, expr, skinHex) {
  const key = `${eyeStyle}|${expr}|${skinHex}`;
  if (FACE_TEX_CACHE.has(key)) return FACE_TEX_CACHE.get(key);

  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  // 柔和陶瓷感暖膚底色
  ctx.fillStyle = skinHex || '#f2cba9';
  ctx.fillRect(0, 0, 1024, 512);

  // 極淡雙頰紅暈漸層（自然元氣、不生硬）
  for (const cxCheek of [416, 608]) {
    const g = ctx.createRadialGradient(cxCheek, 322, 10, cxCheek, 322, 74);
    g.addColorStop(0, 'rgba(235, 130, 112, 0.22)');
    g.addColorStop(1, 'rgba(235, 130, 112, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cxCheek - 80, 240, 160, 160);
  }

  const cx = 512;
  const eyeY = 266;
  const eyeGap = 62;
  const mode = String(expr || 'normal').toLowerCase();
  const isHappy = mode === 'happy' || mode === 'cheer' || mode === 'hr';
  const isIntense = mode === 'intense' || mode === 'angry';
  const isFrustrated = mode === 'frustrated' || mode === 'sad' || mode === 'oops' || mode === 'out';

  for (const s of [-1, 1]) {
    const ex = cx + s * eyeGap;
    ctx.save();
    ctx.translate(ex, eyeY);

    if (eyeStyle === 0) {
      // 款式 0：銳利漸層琥珀棕明星眼
      ctx.beginPath();
      ctx.moveTo(-s * 34, -18);
      ctx.quadraticCurveTo(0, -28, s * 36, -12);
      ctx.quadraticCurveTo(s * 34, 24, 0, 26);
      ctx.quadraticCurveTo(-s * 32, 24, -s * 34, -18);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.save();
      ctx.clip();
      const irisGrad = ctx.createLinearGradient(0, -20, 0, 26);
      irisGrad.addColorStop(0, '#231410');
      irisGrad.addColorStop(0.55, '#592920');
      irisGrad.addColorStop(1, '#9c4e3a');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(-s * 3, 2, 22, 23, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#140c0a';
      ctx.beginPath();
      ctx.ellipse(-s * 3, 2, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-s * 10, -8, 6.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s * 8, 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(-s * 37, -14);
      ctx.quadraticCurveTo(0, -32, s * 39, -10);
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1b1412';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-s * 24, 24);
      ctx.quadraticCurveTo(0, 28, s * 24, 22);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#47302a';
      ctx.stroke();

      const browTilt = isHappy ? -6 : (isIntense ? 12 : 6);
      ctx.beginPath();
      ctx.moveTo(-s * 34, -44 + browTilt);
      ctx.quadraticCurveTo(0, -56, s * 38, -46 - browTilt * 0.4);
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1c1715';
      ctx.stroke();
    } else if (eyeStyle === 1) {
      // 款式 1：自信微斜亮藍光電眼
      ctx.beginPath();
      ctx.moveTo(-s * 34, -10);
      ctx.quadraticCurveTo(0, -22, s * 36, -18);
      ctx.quadraticCurveTo(s * 32, 20, 0, 22);
      ctx.quadraticCurveTo(-s * 30, 20, -s * 34, -10);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#1e1b24';
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 11, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-s * 7, -6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(-s * 36, -8);
      ctx.quadraticCurveTo(0, -25, s * 38, -16);
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#111827';
      ctx.stroke();

      const bt = isHappy ? -6 : (isIntense ? 13 : 9);
      ctx.beginPath();
      ctx.moveTo(-s * 32, -38 + bt);
      ctx.lineTo(s * 36, -46 - bt * 0.3);
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#18181b';
      ctx.stroke();
    } else {
      // 款式 2：俐落漸層豎圓公仔眼
      const pillGrad = ctx.createLinearGradient(0, -24, 0, 26);
      pillGrad.addColorStop(0, '#0f172a');
      pillGrad.addColorStop(0.72, '#1e293b');
      pillGrad.addColorStop(1, '#3b82f6');
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(-15, -26, 30, 52, 14);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-10, -21, 20, 42, 9);
      ctx.fill();

      ctx.fillStyle = pillGrad;
      ctx.beginPath();
      ctx.roundRect(-7, -16, 14, 34, 6);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-2, -10, 4.2, 0, Math.PI * 2);
      ctx.fill();

      const bt = isHappy ? -5 : (isIntense ? 8 : 0);
      ctx.beginPath();
      ctx.moveTo(-24, -42 + bt);
      ctx.lineTo(24, -44 - bt * 0.4);
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1c1715';
      ctx.stroke();
    }
    ctx.restore();
  }

  // 慶祝／開轟時加上元氣微笑弧線（一般專注保持極簡光滑臉頰）
  if (isHappy) {
    ctx.beginPath();
    ctx.arc(cx, 332, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#7c3f2c';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (FACE_TEX_CACHE.size > 96) FACE_TEX_CACHE.clear();
  FACE_TEX_CACHE.set(key, tex);
  return tex;
}

function makeEmblemTexture(letter, colorHex) {
  const key = `${letter}|${colorHex}`;
  if (LOGO_TEX_CACHE.has(key)) return LOGO_TEX_CACHE.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.font = '900 172px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#091124';
  ctx.lineWidth = 14;
  ctx.strokeText(letter, 128, 134);
  ctx.fillStyle = colorHex || '#ffd84d';
  ctx.fillText(letter, 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  LOGO_TEX_CACHE.set(key, tex);
  return tex;
}

function makeTorsoJerseyTexture(name, number, teamTag, jerseyColor, accentColor, isAmis, isUmpire) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  if (isUmpire) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillRect(0, 444, 512, 68);
  } else {
    const base = new THREE.Color(jerseyColor);
    const darker = base.clone().multiplyScalar(0.76);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#' + base.getHexString());
    g.addColorStop(1, '#' + darker.getHexString());
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // 細緻球衣直條紋質感
    ctx.fillStyle = 'rgba(255,255,255,0.065)';
    for (let x = 0; x < 512; x += 22) ctx.fillRect(x, 0, 3, 512);

    // 領口與肩帶飾條
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 512, 22);
    if (isAmis) {
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(0, 22, 512, 9);
    }
    // 腰帶與金屬扣（正面對齊 x=128）
    ctx.fillStyle = '#0b1326';
    ctx.fillRect(0, 444, 512, 68);
    ctx.fillStyle = accentColor;
    ctx.fillRect(114, 452, 28, 48);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 正面隊名與胸號（LatheGeometry u=0.25 -> x=128 朝向 +Z）
  const tag = String(teamTag || (isUmpire ? 'UMP' : (isAmis ? 'AMIS' : 'PRO'))).slice(0, 5);
  ctx.font = '900 44px sans-serif';
  ctx.strokeStyle = '#09142b';
  ctx.lineWidth = 8;
  ctx.strokeText(tag, 128, 178);
  ctx.fillStyle = isUmpire ? '#cbd5e1' : accentColor;
  ctx.fillText(tag, 128, 178);

  const numStr = String(number ?? '').trim();
  if (numStr && !isUmpire) {
    ctx.font = '900 40px sans-serif';
    ctx.strokeText(numStr, 174, 262);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(numStr, 174, 262);
  }

  // 背面姓名與大背號（u=0.75 -> x=384 朝向 -Z）
  const cleanName = String(name || '').trim().slice(0, 6);
  if (cleanName && !isUmpire) {
    ctx.font = '800 32px "Noto Sans TC", sans-serif';
    ctx.strokeStyle = '#09142b';
    ctx.lineWidth = 7;
    ctx.strokeText(cleanName, 384, 142);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cleanName, 384, 142);
  }
  if (numStr && !isUmpire) {
    ctx.font = '900 122px sans-serif';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 9;
    ctx.strokeText(numStr, 384, 276);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(numStr, 384, 276);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStylizedHeadgear(mode, jerseyColor, accentColor, batsLeft, logoLetter, isCatcher) {
  const g = new THREE.Group();
  const isHelmet = mode === 'helmet' || isCatcher;
  const mainMat = isHelmet
    ? new THREE.MeshPhysicalMaterial({
        color: jerseyColor,
        roughness: 0.18,
        metalness: 0.08,
        clearcoat: 0.96,
        clearcoatRoughness: 0.12
      })
    : new THREE.MeshStandardMaterial({
        color: jerseyColor,
        roughness: 0.68,
        metalness: 0.02
      });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mainMat
  );
  dome.scale.set(1.07, 1.04, 1.08);
  dome.position.set(0, 0.024, -0.004);
  dome.castShadow = true;
  g.add(dome);

  // 圓潤彎曲帽簷
  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.296, 0.026, 26, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
    mainMat
  );
  brim.scale.set(1.05, 1.0, 1.36);
  brim.position.set(0, 0.052, 0.064);
  brim.rotation.x = 0.08;
  brim.castShadow = true;
  g.add(brim);

  if (!isHelmet) {
    const topBtn = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 10, 8),
      new THREE.MeshStandardMaterial({ color: accentColor || '#ffd84d', roughness: 0.45 })
    );
    topBtn.scale.set(1, 0.55, 1);
    topBtn.position.set(0, 0.32, -0.004);
    g.add(topBtn);
  }

  // 正面立體隊徽
  const emblem = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 0.15),
    new THREE.MeshBasicMaterial({ map: makeEmblemTexture(logoLetter, accentColor), transparent: true })
  );
  emblem.position.set(0, 0.175, 0.292);
  emblem.rotation.x = -0.24;
  g.add(emblem);

  if (mode === 'helmet' && !isCatcher) {
    const side = batsLeft ? 1 : -1;
    const flap = new THREE.Mesh(new THREE.SphereGeometry(0.108, 16, 12), mainMat);
    flap.scale.set(0.36, 1.15, 0.95);
    flap.position.set(side * 0.284, -0.032, 0.04);
    g.add(flap);
  }

  return g;
}

function buildStylizedCatcherMask(jerseyColor) {
  const maskGrp = new THREE.Group();
  maskGrp.position.set(0, -0.015, 0.272);
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: jerseyColor,
    roughness: 0.24,
    metalness: 0.15,
    clearcoat: 0.85
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.020, 10, 26), frameMat);
  outer.scale.set(1.12, 0.96, 0.7);
  maskGrp.add(outer);

  for (const y of [-0.088, -0.024, 0.04, 0.104]) {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.335, 5, 8), frameMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, y, 0.016);
    maskGrp.add(bar);
  }
  for (const x of [-0.096, 0.096]) {
    const vbar = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.285, 5, 8), frameMat);
    vbar.position.set(x, 0, 0.016);
    maskGrp.add(vbar);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.14, 0.03), whiteMat);
  stripe.position.set(0, 0.192, 0.016);
  stripe.rotation.x = -0.28;
  maskGrp.add(stripe);
  return maskGrp;
}

function buildStylizedBat() {
  const batGrp = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.65 });
  const barrelMat = new THREE.MeshPhysicalMaterial({
    color: '#c9975b',
    roughness: 0.24,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14
  });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), handleMat);
  batGrp.add(knob);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.34, 14), handleMat);
  handle.position.y = 0.17;
  batGrp.add(handle);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.020, 0.54, 18), barrelMat);
  barrel.position.y = 0.58;
  barrel.castShadow = true;
  batGrp.add(barrel);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), barrelMat);
  tip.position.y = 0.85;
  batGrp.add(tip);
  return batGrp;
}

function buildStylizedGlove(isCatcher) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: isCatcher ? '#3b2416' : '#a15223',
    roughness: 0.56
  });
  const palm = new THREE.Mesh(new THREE.SphereGeometry(isCatcher ? 0.135 : 0.115, 18, 14), mat);
  palm.scale.set(1.05, 1.15, 0.68);
  palm.castShadow = true;
  g.add(palm);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.075, 6, 10), mat);
  thumb.position.set(0.075, 0.02, 0.03);
  thumb.rotation.z = -0.45;
  g.add(thumb);
  return g;
}

function buildStylizedCleat(jerseyColor, accentColor) {
  const g = new THREE.Group();
  const upperMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.36, metalness: 0.12 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor || '#ffd84d', roughness: 0.45 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.115, 8, 14), upperMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, -0.025, 0.045);
  body.castShadow = true;
  g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.022, 0.11), accentMat);
  stripe.position.set(0, -0.02, 0.035);
  g.add(stripe);

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.026, 0.23), soleMat);
  sole.position.set(0, -0.078, 0.045);
  g.add(sole);

  return g;
}

/**
 * 將原創 2.4 頭身圓潤立體公仔外殼掛載到既有的標準骨架上。
 */
export function mountStylizedCharacter(ctx) {
  const {
    root, model, bones, bindWorldQuatInvs,
    role, name, number, isAmis, isUmpire, batsLeft, throwsLeft,
    jerseyColor, accentColor, pantsColor, skinHex, hairHex, teamTag, seed
  } = ctx;

  // 1. 三種原創 Q 版身形（高瘦型 / 壯碩重砲型 / 矮小靈活型），同時維持 Head 1:1 完美圓潤不變形
  const bodyPresets = [
    { w: 1.00, h: 0.70 }, // 高瘦型（投手／外野手常見）
    { w: 1.15, h: 0.66 }, // 壯碩型（重砲／捕手常見）
    { w: 1.04, h: 0.61 }  // 精巧靈活型（快腿／內野手常見）
  ];
  const preset = isUmpire ? { w: 1.14, h: 0.68 } : bodyPresets[(role === 'catcher' ? 1 : (seed % 3))];
  const widthScale = preset.w + ((seed >> 4) % 3) * 0.01;
  const heightScale = preset.h + ((seed >> 2) % 3) * 0.008;
  model.scale.set(widthScale, heightScale, widthScale);

  // 柔和球場邊緣光（Rim Light），讓 Q 版人物從草皮與看台背景俐落跳出、不靠厚重黑框增加 draw call
  const addSoftRim = (mat, rimCol = '#e0f2fe', strength = 0.24) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRimCol = { value: new THREE.Color(rimCol) };
      shader.uniforms.uRimStr = { value: strength };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uRimCol;\nuniform float uRimStr;')
        .replace('#include <dithering_fragment>', `
          float rimF = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 2.8);
          gl_FragColor.rgb += uRimCol * rimF * uRimStr;
          #include <dithering_fragment>`);
    };
    return mat;
  };

  const skinMat = addSoftRim(new THREE.MeshStandardMaterial({ color: skinHex || '#f2cba9', roughness: 0.62, metalness: 0.02 }), '#fff7ed', 0.18);
  const sleeveMat = new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.68 });
  const underMat = new THREE.MeshStandardMaterial({ color: isUmpire ? '#1e293b' : '#111827', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor || '#f4f6fa', roughness: 0.72 });
  const sockMat = new THREE.MeshStandardMaterial({ color: isUmpire ? '#1e293b' : jerseyColor, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: isUmpire ? '#3f352f' : (hairHex || '#1a1615'), roughness: 0.72 });
  const gloveHandMat = new THREE.MeshStandardMaterial({ color: accentColor || '#ffd84d', roughness: 0.55 });

  // 2. 光滑圓潤臉龐＋高解析眼睛貼圖＋亮面烤漆頭盔／球帽
  let faceCtrl = null;
  let cap = null;
  let helmet = null;
  if (bones.Head) {
    // 反向補償 model.scale，讓頭部與頭盔保持 1:1 完美圓潤無壓扁
    bones.Head.scale.set(1 / widthScale, 1 / heightScale, 1 / widthScale);

    const headWrap = new THREE.Group();
    if (bindWorldQuatInvs.Head) headWrap.quaternion.copy(bindWorldQuatInvs.Head);
    bones.Head.add(headWrap);

    const headGeo = new THREE.SphereGeometry(0.255, 36, 28);
    const hp = headGeo.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const vx = hp.getX(i), vy = hp.getY(i), vz = hp.getZ(i);
      const yn = vy / 0.255;
      const cheek = yn < 0.05 && yn > -0.7 ? 1.0 + 0.09 * Math.cos((yn + 0.28) * 3.0) : 1.0;
      hp.setXYZ(i, vx * 1.07 * cheek, vy * 0.94, vz * 1.02 * cheek);
    }
    headGeo.computeVertexNormals();

    const eyeStyle = role === 'catcher' ? 2 : (seed % 3);
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeStylizedFaceTexture(eyeStyle, 'normal', skinHex || '#f2cba9'),
      roughness: 0.62,
      metalness: 0.01
    });
    const headMesh = new THREE.Mesh(headGeo, faceMat);
    headMesh.position.y = 0.205;
    headMesh.rotation.y = -Math.PI / 2;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headWrap.add(headMesh);

    // 圓潤雙耳與貼合鬢角／後腦髮層
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), skinMat);
      ear.scale.set(0.6, 1.0, 0.75);
      ear.position.set(s * 0.272, 0.185, -0.016);
      headWrap.add(ear);

      const sb = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 10), hairMat);
      sb.position.set(s * 0.24, 0.185, 0.056);
      sb.rotation.set(Math.PI - 0.15, 0, s * 0.25);
      headWrap.add(sb);
    }
    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.258, 22, 16, 0, Math.PI * 2, 0.55, 0.95),
      hairMat
    );
    backHair.scale.set(1.06, 0.94, 1.02);
    backHair.position.set(0, 0.20, -0.016);
    headWrap.add(backHair);

    const logoLetter = isUmpire ? 'U' : (isAmis ? 'A' : (String(teamTag || 'T')[0] || 'T').toUpperCase());
    cap = buildStylizedHeadgear('cap', jerseyColor, accentColor, batsLeft, logoLetter, role === 'catcher');
    cap.position.y = 0.205;
    helmet = buildStylizedHeadgear('helmet', jerseyColor, accentColor, batsLeft, logoLetter, role === 'catcher');
    helmet.position.y = 0.205;
    headWrap.add(cap, helmet);

    const useHelmet = role === 'batter' || role === 'runner';
    cap.visible = !useHelmet;
    helmet.visible = useHelmet;
    root.userData.cap = cap;
    root.userData.helmet = helmet;

    if (role === 'catcher') {
      const mask = buildStylizedCatcherMask(jerseyColor);
      mask.position.y += 0.205;
      headWrap.add(mask);
    }

    let currentExpr = 'normal';
    faceCtrl = {
      group: headWrap,
      setExpr(mode) {
        const m = String(mode || 'normal').toLowerCase();
        if (m === currentExpr) return;
        currentExpr = m;
        faceMat.map = makeStylizedFaceTexture(eyeStyle, m, skinHex || '#f2cba9');
        faceMat.needsUpdate = true;
      }
    };
  }

  // 3. 光滑圓潤球衣軀幹（掛載於 spine_01，隨腰部扭轉與揮棒自然轉動）
  if (bones.spine_01) {
    const torsoWrap = new THREE.Group();
    if (bindWorldQuatInvs.spine_01) torsoWrap.quaternion.copy(bindWorldQuatInvs.spine_01);
    bones.spine_01.add(torsoWrap);

    const torsoGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.01, -0.08),
      new THREE.Vector2(0.18, -0.05),
      new THREE.Vector2(0.24, 0.06),
      new THREE.Vector2(0.25, 0.24),
      new THREE.Vector2(0.22, 0.42),
      new THREE.Vector2(0.14, 0.52),
      new THREE.Vector2(0.08, 0.56),
    ], 28);
    const torsoTex = makeTorsoJerseyTexture(name, number, teamTag, jerseyColor, accentColor, isAmis, isUmpire);
    const torsoMat = new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.68 });
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    torsoWrap.add(torsoMesh);

    if (role === 'catcher') {
      const chestMat = new THREE.MeshPhysicalMaterial({
        color: jerseyColor,
        roughness: 0.35,
        clearcoat: 0.55
      });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.14), chestMat);
      chest.position.set(0, 0.26, 0.17);
      chest.castShadow = true;
      torsoWrap.add(chest);
    }
  }

  // 4. 圓潤流線手臂＋招牌球形手掌
  const handMeshes = [];
  for (const sd of ['l', 'r']) {
    const ua = bones[`upperarm_${sd}`];
    if (ua) {
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 8, 14), sleeveMat);
      sleeve.position.y = 0.125;
      sleeve.castShadow = true;
      ua.add(sleeve);
    }
    const la = bones[`lowerarm_${sd}`];
    if (la) {
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.16, 8, 14), underMat);
      fore.position.y = 0.12;
      fore.castShadow = true;
      la.add(fore);
    }
    const hd = bones[`hand_${sd}`];
    if (hd) {
      hd.scale.set(1, 1, 1);
      const ballHand = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 18, 14),
        (role === 'batter' && !isUmpire) ? gloveHandMat : skinMat
      );
      ballHand.position.y = 0.04;
      ballHand.castShadow = true;
      hd.add(ballHand);
      handMeshes.push(ballHand);
    }
  }

  // 5. 俐落球褲大腿＋條紋長襪＋立體圓潤球鞋
  for (const sd of ['l', 'r']) {
    const th = bones[`thigh_${sd}`];
    if (th) {
      const thighMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.30, 8, 14), pantsMat);
      thighMesh.position.y = 0.21;
      thighMesh.castShadow = true;
      th.add(thighMesh);
    }
    const cf = bones[`calf_${sd}`];
    if (cf) {
      const sockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.42, 16), sockMat);
      sockMesh.position.y = 0.22;
      sockMesh.castShadow = true;
      cf.add(sockMesh);
    }
    const ft = bones[`foot_${sd}`];
    const bName = `foot_${sd}`;
    if (ft) {
      ft.scale.set(1.12, 1.12, 1.12);
      const cleat = buildStylizedCleat(isUmpire ? '#1e293b' : jerseyColor, accentColor);
      if (bindWorldQuatInvs[bName]) cleat.quaternion.copy(bindWorldQuatInvs[bName]);
      const offset = new THREE.Vector3(0, -0.02, 0.02);
      if (bindWorldQuatInvs[bName]) offset.applyQuaternion(bindWorldQuatInvs[bName]);
      cleat.position.copy(offset);
      ft.add(cleat);
    }
  }

  // 6. 亮面球棒與立體皮革手套
  const gloveBone = throwsLeft ? bones.hand_r : bones.hand_l;
  const batBone = batsLeft ? bones.hand_l : bones.hand_r;
  let gloveMesh = null;
  let batMesh = null;

  if (gloveBone && role !== 'batter' && role !== 'runner' && role !== 'umpire') {
    gloveMesh = buildStylizedGlove(role === 'catcher');
    gloveMesh.position.set(0, 0.06, 0.03);
    gloveBone.add(gloveMesh);
  }
  if (batBone && (role === 'batter' || role === 'runner')) {
    batMesh = buildStylizedBat();
    batMesh.position.set(0, 0.05, 0.02);
    batMesh.rotation.set(Math.PI * 0.48, 0, batsLeft ? 0.25 : -0.25);
    batMesh.visible = role === 'batter';
    batBone.add(batMesh);
  }

  return {
    faceCtrl,
    cap,
    helmet,
    gloveBone,
    batMesh,
    gloveMesh,
    setBattingHands(on) {
      if (isUmpire) return;
      const mat = on ? gloveHandMat : skinMat;
      handMeshes.forEach((m) => { m.material = mat; });
    }
  };
}
