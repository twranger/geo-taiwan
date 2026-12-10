/* bb3d-player.js — 原創 1:4 比例精緻 3D 棒球員模型（完整四肢骨架、表情貼圖、布料法線、卡通描邊） */
import * as THREE from 'three';

let sharedToonGrad = null;
let sharedClothNormal = null;
const faceCache = new Map();

function getToonGradient() {
  if (sharedToonGrad) return sharedToonGrad;
  const data = new Uint8Array([88, 172, 245]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonGrad = tex;
  return tex;
}

function getClothNormalMap() {
  if (sharedClothNormal) return sharedClothNormal;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)';
  g.fillRect(0, 0, 128, 128);
  // 程式產生細微球衣布料皺褶法線紋理
  for (let y = 0; y < 128; y += 6) {
    const shade = 118 + Math.round(Math.sin(y * 0.25) * 14);
    g.fillStyle = `rgb(${shade}, 136, 250)`;
    g.fillRect(0, y, 128, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  sharedClothNormal = tex;
  return tex;
}

function makeFaceTexture(skinHex, expr, hairHex) {
  const key = `${skinHex}_${expr}_${hairHex}`;
  if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  // 膚色底
  g.fillStyle = skinHex;
  g.fillRect(0, 0, 256, 256);

  // 兩側鬢角與後髮（由帽緣下方露出）
  g.fillStyle = hairHex;
  g.fillRect(0, 0, 256, 56);
  g.fillRect(0, 52, 42, 74);
  g.fillRect(214, 52, 42, 74);

  // 臉頰微紅氣色
  g.fillStyle = 'rgba(220, 102, 92, 0.18)';
  g.beginPath();
  g.ellipse(84, 152, 18, 10, 0, 0, Math.PI * 2);
  g.ellipse(172, 152, 18, 10, 0, 0, Math.PI * 2);
  g.fill();

  // 眉毛（依表情變化）
  g.strokeStyle = hairHex;
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  if (expr === 'focused') {
    g.moveTo(74, 104); g.lineTo(110, 112);
    g.moveTo(182, 104); g.lineTo(146, 112);
  } else if (expr === 'frustrated') {
    g.moveTo(76, 114); g.lineTo(110, 104);
    g.moveTo(180, 114); g.lineTo(146, 104);
  } else if (expr === 'happy') {
    g.moveTo(76, 102); g.quadraticCurveTo(94, 94, 110, 102);
    g.moveTo(146, 102); g.quadraticCurveTo(162, 94, 180, 102);
  } else {
    g.moveTo(76, 106); g.lineTo(110, 105);
    g.moveTo(146, 105); g.lineTo(180, 106);
  }
  g.stroke();

  // 眼睛（眼白＋虹膜＋瞳孔反光，有清晰立體神情）
  const drawEye = (cx) => {
    if (expr === 'happy') {
      g.strokeStyle = '#1b1c22';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cx, 134, 13, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      return;
    }
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(cx, 130, 14, expr === 'focused' ? 10 : 12, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1b202b';
    g.beginPath();
    g.arc(cx, 130, 7.5, 0, Math.PI * 2);
    g.fill();
    // 瞳孔反光亮點
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx + 2.8, 127, 2.8, 0, Math.PI * 2);
    g.fill();
  };
  drawEye(94);
  drawEye(162);

  // 鼻子（精緻立體鼻影）
  g.strokeStyle = 'rgba(110, 62, 38, 0.55)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(128, 134);
  g.lineTo(125, 152);
  g.lineTo(133, 153);
  g.stroke();

  // 嘴巴（四種明確表情）
  g.strokeStyle = '#7c2d2d';
  g.lineWidth = 5;
  g.beginPath();
  if (expr === 'happy') {
    g.fillStyle = '#b83c3c';
    g.moveTo(106, 170);
    g.quadraticCurveTo(128, 198, 150, 170);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(114, 171, 28, 6);
  } else if (expr === 'frustrated') {
    g.moveTo(110, 182);
    g.quadraticCurveTo(128, 168, 146, 182);
    g.stroke();
  } else if (expr === 'focused') {
    g.moveTo(114, 176);
    g.lineTo(142, 176);
    g.stroke();
  } else {
    g.moveTo(112, 173);
    g.quadraticCurveTo(128, 184, 144, 173);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceCache.set(key, tex);
  return tex;
}

function makeJerseyTexture(opts) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const primary = opts.primary || '#132f57';
  const accent = opts.accent || '#d63b30';
  const isAmis = Boolean(opts.isAmis);

  // 球衣底色
  g.fillStyle = primary;
  g.fillRect(0, 0, 512, 256);

  // 胸口鈕扣線與條紋裝飾（正面在 u=0.5 附近，背面在 u=0 / 1 兩端）
  g.fillStyle = accent;
  g.fillRect(253, 0, 6, 256);

  // 阿美族隊：下擺與肩側原創簡化幾何菱形飾帶
  if (isAmis) {
    g.fillStyle = '#d63b30';
    g.fillRect(0, 214, 512, 42);
    for (let x = 14; x < 512; x += 28) {
      g.fillStyle = '#ffd84d';
      g.beginPath();
      g.moveTo(x, 220); g.lineTo(x + 11, 235); g.lineTo(x, 250); g.lineTo(x - 11, 235);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(x, 227); g.lineTo(x + 5, 235); g.lineTo(x, 243); g.lineTo(x - 5, 235);
      g.closePath();
      g.fill();
    }
  } else {
    g.fillStyle = accent;
    g.fillRect(0, 226, 512, 18);
  }

  // 胸前縮寫與背號（正面中心 x=256）
  g.fillStyle = '#ffffff';
  g.font = '900 32px "Noto Sans TC", sans-serif';
  g.textAlign = 'center';
  g.fillText(opts.teamTag || 'AMIS', 256, 86);
  g.fillStyle = '#ffd84d';
  g.font = '900 44px "Noto Sans TC", sans-serif';
  g.fillText(String(opts.number || 1), 256, 144);

  // 背面中文姓名與大背號（圓柱接縫對應背面 x=0 與 x=512，同時畫在兩側中心 64/448 → 其實圓柱背面在 x=0/512，正面在 x=256；為求完全置中，將球衣旋轉讓 x=256 當正面、x=0 當背面）
  const drawBack = (cx) => {
    g.fillStyle = '#ffffff';
    g.font = '900 30px "Noto Sans TC", sans-serif';
    g.textAlign = 'center';
    g.fillText((opts.name || '').slice(0, 4), cx, 78);
    g.fillStyle = isAmis ? '#ffd84d' : '#ffffff';
    g.font = '900 84px "Noto Sans TC", sans-serif';
    g.fillText(String(opts.number || 1), cx, 168);
  };
  drawBack(0);
  drawBack(512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function addOutline(mesh, scale) {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: '#111827',
    side: THREE.BackSide
  });
  const out = new THREE.Mesh(mesh.geometry, outlineMat);
  out.scale.setScalar(scale || 1.07);
  mesh.add(out);
  return out;
}

function toonMat(color, opts) {
  return new THREE.MeshToonMaterial(Object.assign({
    color,
    gradientMap: getToonGradient()
  }, opts || {}));
}

export function createPlayerRig(spec) {
  const s = spec || {};
  const isAmis = Boolean(s.isAmis);
  const primary = s.primary || (isAmis ? '#132f57' : '#eab308');
  const accent = s.accent || (isAmis ? '#d63b30' : '#1e3a8a');
  const pantsColor = s.pantsColor || '#f1f5f9';
  const role = s.role || 'fielder'; // 'batter', 'pitcher', 'catcher', 'fielder', 'umpire'
  const pos = s.pos || 'CF';
  const power = s.power || 70;
  const seed = ((s.name || 'P').charCodeAt(0) * 31 + (s.number || 7) * 17) % 100;

  // 膚色與髮色變化
  const skinList = ['#f3c7a2', '#e6b189', '#d69970', '#c9885e'];
  const hairList = ['#1b1c22', '#26211e', '#171923', '#2e241d'];
  const skinHex = skinList[seed % skinList.length];
  const hairHex = hairList[(seed >> 1) % hairList.length];

  // 身形比例變化（捕手較壯、游擊較瘦、長打 A 以上肩膀較寬）
  let torsoW = 1.0;
  let heightScale = 0.96 + (seed % 9) * 0.012;
  if (pos === 'C' || role === 'catcher') { torsoW = 1.14; heightScale *= 0.97; }
  else if (pos === 'SS' || pos === '2B') { torsoW = 0.92; }
  if (power >= 80) torsoW *= 1.08;

  const root = new THREE.Group();
  root.scale.setScalar(heightScale);

  // 骨架階層：root -> hips -> torso -> neck -> head / shoulders -> upperArm -> forearm -> hand
  const hips = new THREE.Group();
  hips.position.y = 0.72;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.24 * torsoW, 12, 10),
    toonMat(pantsColor)
  );
  pelvisMesh.scale.set(1.05, 0.72, 0.85);
  pelvisMesh.castShadow = true;
  addOutline(pelvisMesh, 1.06);
  hips.add(pelvisMesh);

  // 腰帶
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245 * torsoW, 0.245 * torsoW, 0.065, 14),
    toonMat(accent)
  );
  belt.position.y = 0.09;
  hips.add(belt);

  // 上半身球衣
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  const jerseyTex = makeJerseyTexture({
    primary: role === 'umpire' ? '#1e293b' : primary,
    accent: role === 'umpire' ? '#64748b' : accent,
    isAmis: role === 'umpire' ? false : isAmis,
    name: role === 'umpire' ? 'UMP' : (s.name || ''),
    number: role === 'umpire' ? '' : (s.number || 1),
    teamTag: role === 'umpire' ? 'UMP' : (isAmis ? 'AMIS' : (s.teamTag || 'PRO'))
  });
  const torsoMat = toonMat('#ffffff', {
    map: jerseyTex,
    normalMap: getClothNormalMap(),
    normalScale: new THREE.Vector2(0.28, 0.28)
  });
  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.255 * torsoW, 0.22 * torsoW, 0.48, 16),
    torsoMat
  );
  torsoMesh.position.y = 0.24;
  torsoMesh.rotation.y = Math.PI; // 讓貼圖正面朝 +Z，背面姓名背號朝 -Z
  torsoMesh.castShadow = true;
  addOutline(torsoMesh, 1.05);
  torso.add(torsoMesh);

  // 脖子與頭部（1:4 動畫電影小人比例）
  const neck = new THREE.Group();
  neck.position.y = 0.50;
  torso.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.1, 10), toonMat(skinHex));
  neckMesh.position.y = 0.03;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.y = 0.29;
  neck.add(head);

  const faceMat = toonMat('#ffffff', { map: makeFaceTexture(skinHex, 'normal', hairHex) });
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 14), faceMat);
  headMesh.rotation.y = -Math.PI / 2; // 讓貼圖五官朝 +Z
  headMesh.castShadow = true;
  addOutline(headMesh, 1.055);
  head.add(headMesh);

  // 耳朵
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), toonMat(skinHex));
    ear.position.set(side * 0.24, -0.02, 0);
    head.add(ear);
  });

  // 球帽或打擊頭盔（有護耳）
  const capGroup = new THREE.Group();
  head.add(capGroup);
  const capColor = role === 'umpire' ? '#0f172a' : primary;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.272, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    toonMat(capColor)
  );
  dome.position.y = 0.02;
  addOutline(dome, 1.05);
  capGroup.add(dome);

  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.25, 0.03, 14, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    toonMat(role === 'umpire' ? '#1e293b' : accent)
  );
  brim.position.set(0, 0.055, 0.14);
  brim.rotation.x = 0.1;
  capGroup.add(brim);

  // 打者護耳（右打保護左耳，左打保護右耳）
  if (role === 'batter') {
    const flapSide = s.bats === 'L' ? 1 : -1;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.16), toonMat(capColor));
    flap.position.set(flapSide * 0.255, -0.04, 0.02);
    capGroup.add(flap);
  }

  // 捕手／主審面罩與護胸
  if (role === 'catcher' || role === 'umpire') {
    const maskMat = toonMat('#334155');
    const maskRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 6, 14), maskMat);
    maskRing.position.set(0, -0.02, 0.24);
    head.add(maskRing);
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.018), maskMat);
      bar.position.set(0, -0.02 + i * 0.075, 0.25);
      head.add(bar);
    }
    const chestProt = new THREE.Mesh(
      new THREE.BoxGeometry(0.46 * torsoW, 0.44, 0.12),
      toonMat(role === 'umpire' ? '#0f172a' : accent)
    );
    chestProt.position.set(0, 0.23, 0.21);
    torso.add(chestProt);
  }

  // 四肢建構器（上臂→前臂→手，大腿→小腿→釘鞋）
  const skinMat = toonMat(skinHex);
  const sleeveMat = toonMat(role === 'umpire' ? '#1e293b' : primary);
  const trimMat = toonMat(isAmis ? '#ffd84d' : accent);
  const pantsMat = toonMat(role === 'umpire' ? '#334155' : pantsColor);
  const cleatMat = toonMat('#111827');

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (0.28 * torsoW), 0.41, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.16, 4, 8), sleeveMat);
    upper.position.y = -0.12;
    upper.castShadow = true;
    addOutline(upper, 1.07);
    shoulder.add(upper);

    // 袖口飾帶（阿美族隊金色飾環）
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 10), trimMat);
    cuff.position.y = -0.20;
    shoulder.add(cuff);

    const elbow = new THREE.Group();
    elbow.position.y = -0.24;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.16, 4, 8), skinMat);
    fore.position.y = -0.11;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Group();
    hand.position.y = -0.23;
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    hand.add(palm);

    return { shoulder, elbow, hand };
  }

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * (0.125 * torsoW), -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 4, 8), pantsMat);
    thigh.position.y = -0.16;
    thigh.castShadow = true;
    addOutline(thigh, 1.06);
    hip.add(thigh);

    // 褲側飾帶
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.04), trimMat);
    stripe.position.set(side * 0.095, -0.16, 0);
    hip.add(stripe);

    const knee = new THREE.Group();
    knee.position.y = -0.32;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 4, 8), pantsMat);
    shin.position.y = -0.15;
    shin.castShadow = true;
    knee.add(shin);

    // 捕手護膝
    if (role === 'catcher') {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.08), toonMat(accent));
      guard.position.set(0, -0.14, 0.08);
      knee.add(guard);
    }

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.23), cleatMat);
    foot.position.set(0, -0.31, 0.045);
    foot.castShadow = true;
    knee.add(foot);

    return { hip, knee, foot };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // 裝備：手套（右投戴左手、左投戴右手）與球棒
  let gloveMesh = null;
  let batMesh = null;
  if (role === 'pitcher' || role === 'fielder' || role === 'catcher') {
    const gloveSide = s.throws === 'L' ? armR : armL;
    gloveMesh = new THREE.Mesh(
      new THREE.SphereGeometry(role === 'catcher' ? 0.145 : 0.115, 10, 10),
      toonMat('#8b4513')
    );
    gloveMesh.scale.set(1.0, 1.15, 0.72);
    gloveMesh.position.set(0, -0.02, 0.05);
    addOutline(gloveMesh, 1.08);
    gloveSide.hand.add(gloveMesh);
  }
  if (role === 'batter') {
    const batGroup = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.046, 0.96, 10),
      toonMat('#d8a05d')
    );
    handle.position.y = 0.44;
    handle.castShadow = true;
    addOutline(handle, 1.08);
    batGroup.add(handle);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 8), toonMat('#1f2937'));
    grip.position.y = 0.06;
    batGroup.add(grip);
    const batHand = s.bats === 'L' ? armL : armR;
    batHand.hand.add(batGroup);
    batMesh = batGroup;
  }

  function setExpression(expr) {
    faceMat.map = makeFaceTexture(skinHex, expr || 'normal', hairHex);
    faceMat.needsUpdate = true;
  }

  return {
    root,
    joints: { hips, torso, neck, head, armL, armR, legL, legR },
    equip: { glove: gloveMesh, bat: batMesh },
    meta: {
      role,
      bats: s.bats || 'R',
      throws: s.throws || 'R',
      seed,
      pitchStyle: seed % 3 === 0 ? 'sidearm' : 'overhand'
    },
    setExpression
  };
}
