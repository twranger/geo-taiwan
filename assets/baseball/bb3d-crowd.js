/* bb3d-crowd.js — InstancedMesh Q 版公仔觀眾席（圓潤大頭＋多變髮型服色＋應援加油棒＋全壘打起立歡呼＋效能自動減量） */
import * as THREE from 'three';

function makeAmisFlagTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#132f57';
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#d63b30';
  g.fillRect(0, 12, 256, 18);
  g.fillRect(0, 130, 256, 18);
  for (let i = 0; i < 4; i++) {
    const cx = 36 + i * 62;
    const cy = 80;
    g.fillStyle = '#ffd84d';
    g.beginPath();
    g.moveTo(cx, cy - 28); g.lineTo(cx + 22, cy);
    g.lineTo(cx, cy + 28); g.lineTo(cx - 22, cy);
    g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(cx, cy - 13); g.lineTo(cx + 10, cy);
    g.lineTo(cx, cy + 13); g.lineTo(cx - 10, cy);
    g.closePath(); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStadiumCrowd(scene) {
  const group = new THREE.Group();
  group.name = 'StadiumCrowd';

  // 依裝置核心數自動調整觀眾密度（一般教室筆電維持流暢 60 fps）
  const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 6;
  const densityStep = cores <= 4 ? 2 : 1;

  const seats = [];
  const palette = [
    '#1d4ed8', '#2563eb', '#facc15', '#fbbf24', '#f8fafc',
    '#ef4444', '#dc2626', '#0ea5e9', '#1e3a8a', '#f97316',
    '#e2e8f0', '#38bdf8', '#b91c1c', '#10b981'
  ];
  const hairPalette = ['#181512', '#2b1e16', '#3f2a1d', '#111827', '#4a3525', '#27272a'];
  const stickPalette = ['#facc15', '#ef4444', '#38bdf8', '#f97316'];

  // 外野弧形看台 5 層 Q 版觀眾
  for (let tier = 0; tier < 5; tier++) {
    const r = 127.4 + tier * 2.6;
    const y = 5.3 + tier * 1.45;
    const count = 132;
    for (let i = 0; i < count; i += densityStep) {
      const t = i / (count - 1);
      const ang = -Math.PI * 0.26 + t * (Math.PI * 0.52);
      const x = Math.sin(ang) * r;
      const z = -Math.cos(ang) * r;
      const standing = ((i * 11 + tier * 7) % 5) === 0;
      const hasStick = ((i * 5 + tier * 3) % 3) === 0;
      seats.push({
        x, y: y + (standing ? 0.16 : 0), z,
        rotY: -ang,
        scale: 0.94 + ((i + tier) % 4) * 0.06,
        standing,
        hasStick,
        phase: (i * 0.73 + tier * 1.9) % (Math.PI * 2),
        color: palette[(i * 7 + tier * 13) % palette.length],
        hairColor: hairPalette[(i * 3 + tier * 5) % hairPalette.length],
        stickColor: stickPalette[(i + tier) % stickPalette.length]
      });
    }
  }

  // 一三壘看台 Q 版觀眾
  [-1, 1].forEach((side) => {
    const S = Math.SQRT1_2, along0 = 34 * Math.SQRT2;
    for (let row = 0; row < 4; row++) {
      const off = 13.6 + row * 2.25, top = 1.6 + row * 1.0;
      for (let i = 0; i < 20; i += densityStep) {
        const a = along0 - 26 + i * 2.72 + (row % 2) * 0.6;
        const x = side * (a + off) * S;
        const z = (-a + off) * S;
        const standing = ((i + row) % 6) === 0;
        const hasStick = ((i * 3 + row) % 3) === 0;
        seats.push({
          x, y: top + 0.32 + (standing ? 0.14 : 0), z,
          rotY: side > 0 ? -Math.PI * 0.75 : Math.PI * 0.75,
          scale: 0.88 + ((i + row) % 3) * 0.06,
          standing,
          hasStick,
          phase: (i * 0.9 + row * 1.3) % (Math.PI * 2),
          color: palette[(i * 5 + row * 3 + (side > 0 ? 2 : 0)) % palette.length],
          hairColor: hairPalette[(i * 2 + row) % hairPalette.length],
          stickColor: stickPalette[(i + row) % stickPalette.length]
        });
      }
    }
  });

  // 本壘後方內野階梯 Q 版觀眾席
  for (let tier = 0; tier < 5; tier++) {
    for (let i = 0; i < 34; i += densityStep) {
      const x = -20.5 + i * 1.22 + (tier % 2) * 0.35;
      const z = 14.6 + tier * 2.05;
      const standing = ((i * 7 + tier) % 7) === 0;
      const hasStick = ((i + tier * 2) % 3) === 0;
      seats.push({
        x, y: 2.15 + tier * 0.76 + (standing ? 0.12 : 0), z,
        rotY: Math.PI,
        scale: 0.86 + ((i + tier) % 3) * 0.05,
        standing,
        hasStick,
        phase: (i * 0.85 + tier * 1.4) % (Math.PI * 2),
        color: palette[(i * 3 + tier * 7) % palette.length],
        hairColor: hairPalette[(i + tier * 3) % hairPalette.length],
        stickColor: stickPalette[(i + tier) % stickPalette.length]
      });
    }
  }

  const n = seats.length;
  // Q 版公仔比例：圓潤水滴上身 + 大頭球體 + 髮帽 + 圓臂 + 應援加油棒（全數 InstancedMesh 僅 5 個 draw call）
  const torsoGeo = new THREE.CylinderGeometry(0.17, 0.24, 0.44, 8);
  const torsoMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const torsoInst = new THREE.InstancedMesh(torsoGeo, torsoMat, n);

  const headGeo = new THREE.SphereGeometry(0.245, 10, 8);
  const headMat = new THREE.MeshLambertMaterial({ color: '#f4cba8' });
  const headInst = new THREE.InstancedMesh(headGeo, headMat, n);

  const hairGeo = new THREE.SphereGeometry(0.258, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const hairMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const hairInst = new THREE.InstancedMesh(hairGeo, hairMat, n);

  const armGeo = new THREE.CapsuleGeometry(0.068, 0.22, 4, 6);
  const armMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const armInst = new THREE.InstancedMesh(armGeo, armMat, n * 2);

  // 應援加油棒（僅有持棒觀眾顯示，零額外獨立 mesh）
  const stickSeats = seats.map((s, idx) => (s.hasStick ? idx : -1)).filter((idx) => idx >= 0);
  const stickGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.42, 6);
  const stickMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const stickInst = new THREE.InstancedMesh(stickGeo, stickMat, Math.max(1, stickSeats.length));
  const stickIndexMap = new Int32Array(n).fill(-1);
  stickSeats.forEach((seatIdx, si) => { stickIndexMap[seatIdx] = si; });

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const skinTones = ['#f2cba9', '#e8be98', '#dca981', '#cf9870'];

  function placeSpectator(i, hop, cheerRaise) {
    const s = seats[i];
    const sc = s.scale || 1;
    const cos = Math.cos(s.rotY);
    const sin = Math.sin(s.rotY);
    const standBoost = cheerRaise > 0.05 && !s.standing ? 0.16 * sc : 0;
    const baseY = s.y + hop + standBoost;

    // Q 版圓潤軀幹
    dummy.position.set(s.x, baseY, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    torsoInst.setMatrixAt(i, dummy.matrix);

    // Q 版大頭＋髮帽
    dummy.position.set(s.x, baseY + (0.42 * sc), s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sc * 1.05, sc * 0.96, sc);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, baseY + (0.44 * sc), s.z);
    dummy.scale.set(sc * 1.06, sc * 0.98, sc * 1.02);
    dummy.updateMatrix();
    hairInst.setMatrixAt(i, dummy.matrix);

    // 雙臂與加油棒
    const armOff = 0.25 * sc;
    const isWaving = cheerRaise > 0.05 || (s.hasStick && s.standing);
    for (let side = 0; side < 2; side++) {
      const sign = side === 0 ? -1 : 1;
      const ax = s.x + cos * (sign * armOff);
      const az = s.z - sin * (sign * armOff);
      const ay = baseY + (isWaving ? 0.18 * sc : -0.02 * sc);
      const rotZ = isWaving ? sign * (2.55 + cheerRaise * 0.32) : sign * 0.14;
      dummy.position.set(ax, ay, az);
      dummy.rotation.set(0, s.rotY, rotZ);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      armInst.setMatrixAt(i * 2 + side, dummy.matrix);

      // 右手持應援加油棒高舉揮舞
      if (side === 1 && stickIndexMap[i] >= 0) {
        const si = stickIndexMap[i];
        dummy.position.set(ax, ay + (isWaving ? 0.28 * sc : 0.14 * sc), az);
        dummy.rotation.set(0, s.rotY, isWaving ? (0.28 + cheerRaise * 0.35) : 0.18);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        stickInst.setMatrixAt(si, dummy.matrix);
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const s = seats[i];
    placeSpectator(i, 0, 0);
    col.set(s.color);
    torsoInst.setColorAt(i, col);
    armInst.setColorAt(i * 2, col);
    armInst.setColorAt(i * 2 + 1, col);
    col.set(skinTones[i % skinTones.length]);
    headInst.setColorAt(i, col);
    col.set(s.hairColor);
    hairInst.setColorAt(i, col);
    if (stickIndexMap[i] >= 0) {
      col.set(s.stickColor);
      stickInst.setColorAt(stickIndexMap[i], col);
    }
  }
  [torsoInst, headInst, hairInst, armInst, stickInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.frustumCulled = false;
  });

  group.add(torsoInst, headInst, hairInst, armInst, stickInst);

  // 阿美族菱形紋應援旗
  const flagTex = makeAmisFlagTexture();
  const flagMat = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 });
  const flags = [];
  for (let i = 0; i < 12; i++) {
    const ang = -Math.PI * 0.22 + (i / 11) * (Math.PI * 0.44);
    const r = 132.5;
    const fg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.2, 6), poleMat);
    pole.position.y = 2.6;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.1), flagMat);
    cloth.position.set(1.7, 4.1, 0);
    fg.add(pole, cloth);
    fg.position.set(Math.sin(ang) * r, 9.2, -Math.cos(ang) * r);
    fg.rotation.y = -ang;
    fg.visible = false;
    group.add(fg);
    flags.push({ group: fg, cloth, baseY: 9.2, phase: i * 0.8 });
  }

  scene.add(group);

  let excitement = 0;
  let amisFlagTimer = 0;
  let animAccum = 0;
  let wasExcited = false;

  return {
    group,
    triggerExcitement(seconds, showAmisFlags) {
      excitement = Math.max(excitement, seconds || 3.5);
      if (showAmisFlags) amisFlagTimer = Math.max(amisFlagTimer, (seconds || 4.0) + 1.5);
    },
    update(dt, nowSec, reducedMotion) {
      if (excitement > 0) excitement = Math.max(0, excitement - dt);
      if (amisFlagTimer > 0) amisFlagTimer = Math.max(0, amisFlagTimer - dt);

      const showFlags = amisFlagTimer > 0;
      for (let i = 0; i < flags.length; i++) {
        const f = flags[i];
        f.group.visible = showFlags;
        if (showFlags) {
          const wave = reducedMotion ? 0 : Math.sin(nowSec * 7 + f.phase) * 0.28;
          f.group.rotation.z = wave;
          f.group.position.y = f.baseY + (reducedMotion ? 0.6 : 0.6 + Math.sin(nowSec * 5 + f.phase) * 0.25);
        }
      }

      if (reducedMotion) return;
      if (excitement <= 0) {
        if (wasExcited) {
          wasExcited = false;
          for (let i = 0; i < n; i++) placeSpectator(i, 0, 0);
          torsoInst.instanceMatrix.needsUpdate = true;
          headInst.instanceMatrix.needsUpdate = true;
          hairInst.instanceMatrix.needsUpdate = true;
          armInst.instanceMatrix.needsUpdate = true;
          stickInst.instanceMatrix.needsUpdate = true;
        }
        return;
      }

      // 節流至 20 fps 更新觀眾跳躍矩陣，避免每幀重算千人矩陣造成掉幀
      animAccum += dt;
      if (animAccum < 0.05) return;
      animAccum = 0;
      wasExcited = true;

      const amp = Math.min(1, excitement / 1.5) * 0.42;
      for (let i = 0; i < n; i++) {
        const s = seats[i];
        const hop = Math.abs(Math.sin(nowSec * 7.5 + s.phase)) * amp + 0.16 * amp;
        const cheer = Math.sin(nowSec * 9.0 + s.phase) * 0.5 + 0.6;
        placeSpectator(i, hop, cheer);
      }
      torsoInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      hairInst.instanceMatrix.needsUpdate = true;
      armInst.instanceMatrix.needsUpdate = true;
      stickInst.instanceMatrix.needsUpdate = true;
    }
  };
}
