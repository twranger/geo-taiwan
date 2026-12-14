/* bb3d-crowd.js — InstancedMesh 寫實人形觀眾席（頭＋軀幹＋雙臂，隊服與深色系配色）與阿美族應援旗 */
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

  const seats = [];
  // 熱血職棒主客場應援配色（榮耀金、熱血紅、皇家藍、晴空青、球衣白、暖橘）呈現飽滿活力看台
  const palette = [
    '#1d4ed8', '#2563eb', '#facc15', '#fbbf24', '#f8fafc',
    '#ef4444', '#dc2626', '#0ea5e9', '#1e3a8a', '#f97316',
    '#e2e8f0', '#38bdf8', '#b91c1c'
  ];

  // 外野弧形看台 5 層觀眾（約 700 人）
  for (let tier = 0; tier < 5; tier++) {
    const r = 127.4 + tier * 2.6;
    const y = 5.3 + tier * 1.45;
    const count = 135;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const ang = -Math.PI * 0.26 + t * (Math.PI * 0.52);
      const x = Math.sin(ang) * r;
      const z = -Math.cos(ang) * r;
      seats.push({
        x, y, z,
        rotY: -ang,
        scale: 1.05,
        phase: (i * 0.73 + tier * 1.9) % (Math.PI * 2),
        color: palette[(i * 7 + tier * 13) % palette.length]
      });
    }
  }

  // 一三壘看台觀眾（約 160 人）：坐在 bb3d-scene.js 的四階看台上，面向球場
  // 看台和界外線平行；沿界外線往外 34√2 公尺為中心、長 62 公尺；第 row 階離界外線 13.6 + 2.25×row 公尺、高 1.6 + row 公尺
  [-1, 1].forEach((side) => {
    const S = Math.SQRT1_2, along0 = 34 * Math.SQRT2;
    for (let row = 0; row < 4; row++) {
      const off = 13.6 + row * 2.25, top = 1.6 + row * 1.0;
      for (let i = 0; i < 20; i++) {
        const a = along0 - 26 + i * 2.72 + (row % 2) * 0.6;
        const x = side * (a + off) * S;
        const z = (-a + off) * S;
        seats.push({
          x, y: top + 0.35, z,
          rotY: side > 0 ? -Math.PI * 0.75 : Math.PI * 0.75,
          scale: 0.95,
          phase: (i * 0.9 + row * 1.3) % (Math.PI * 2),
          color: palette[(i * 5 + row * 3 + (side > 0 ? 2 : 0)) % palette.length]
        });
      }
    }
  });

  // 本壘後方內野階梯觀眾席（約 170 人，自然比例坐姿小人，不搶畫面）
  for (let tier = 0; tier < 5; tier++) {
    for (let i = 0; i < 34; i++) {
      const x = -20.5 + i * 1.22 + (tier % 2) * 0.35;
      const z = 14.6 + tier * 2.05;
      seats.push({
        x, y: 2.15 + tier * 0.76, z,
        rotY: Math.PI,
        scale: 0.92,
        phase: (i * 0.85 + tier * 1.4) % (Math.PI * 2),
        color: palette[(i * 3 + tier * 7) % palette.length]
      });
    }
  }

  const n = seats.length;
  // 具頭、肩軀幹、雙臂之低多邊形人形 InstancedMesh
  const torsoGeo = new THREE.BoxGeometry(0.46, 0.56, 0.24);
  const torsoMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const torsoInst = new THREE.InstancedMesh(torsoGeo, torsoMat, n);

  const headGeo = new THREE.SphereGeometry(0.155, 8, 6);
  const headMat = new THREE.MeshLambertMaterial({ color: '#f1c29b' });
  const headInst = new THREE.InstancedMesh(headGeo, headMat, n);

  const hairGeo = new THREE.SphereGeometry(0.162, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const hairMat = new THREE.MeshLambertMaterial({ color: '#1b1714' });
  const hairInst = new THREE.InstancedMesh(hairGeo, hairMat, n);

  const armGeo = new THREE.BoxGeometry(0.13, 0.44, 0.14);
  const armMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const armInst = new THREE.InstancedMesh(armGeo, armMat, n * 2);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const skinTones = ['#dfb592', '#cfa07a', '#be8a64', '#ad7955'];

  function placeSpectator(i, hop, cheerRaise) {
    const s = seats[i];
    const sc = s.scale || 1;
    const cos = Math.cos(s.rotY);
    const sin = Math.sin(s.rotY);

    // 軀幹
    dummy.position.set(s.x, s.y + hop, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    torsoInst.setMatrixAt(i, dummy.matrix);

    // 頭＋頭髮
    dummy.position.set(s.x, s.y + (0.43 * sc) + hop, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(s.x, s.y + (0.45 * sc) + hop, s.z);
    dummy.updateMatrix();
    hairInst.setMatrixAt(i, dummy.matrix);

    // 左／右雙臂（加油歡呼時舉高揮舞）
    const armOff = 0.30 * sc;
    for (let side = 0; side < 2; side++) {
      const sign = side === 0 ? -1 : 1;
      const ax = s.x + cos * (sign * armOff);
      const az = s.z - sin * (sign * armOff);
      const ay = s.y + (cheerRaise > 0 ? 0.18 * sc : -0.02 * sc) + hop;
      dummy.position.set(ax, ay, az);
      dummy.rotation.set(0, s.rotY, cheerRaise > 0 ? sign * (2.6 + cheerRaise * 0.25) : sign * 0.08);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      armInst.setMatrixAt(i * 2 + side, dummy.matrix);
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
  }
  [torsoInst, headInst, hairInst, armInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  });

  group.add(torsoInst, headInst, hairInst, armInst);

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

      if (excitement <= 0 || reducedMotion) return;
      const amp = Math.min(1, excitement / 1.5) * 0.42;
      for (let i = 0; i < n; i++) {
        const s = seats[i];
        const hop = Math.abs(Math.sin(nowSec * 7.5 + s.phase)) * amp + 0.18 * amp;
        const cheer = Math.sin(nowSec * 9.0 + s.phase);
        placeSpectator(i, hop, cheer);
      }
      torsoInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      hairInst.instanceMatrix.needsUpdate = true;
      armInst.instanceMatrix.needsUpdate = true;
    }
  };
}
