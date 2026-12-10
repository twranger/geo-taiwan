// bb3d-body.js — 把 Quaternius「Superhero」健美體型修成一般棒球員體型
// 1. 依蒙皮權重找出每個頂點屬於哪根骨頭，把頂點往骨頭中心線收（手臂、胸背、大腿變細）
// 2. 對軀幹與四肢做 Taubin 平滑（不縮水的平滑），抹掉腹肌、胸肌、手臂肌肉的起伏
// 3. 重新計算平滑法線（同位置的頂點一起算，接縫不會出現線）
// 只在模型載入後做一次，所有球員共用同一份幾何體。
import * as THREE from 'three';

// 每根骨頭附近的肉要收多少（1 = 不變）
const SLIM = {
  upperarm_l: 0.80, upperarm_r: 0.80, lowerarm_l: 0.88, lowerarm_r: 0.88,
  clavicle_l: 0.86, clavicle_r: 0.86, spine_03: 0.88, spine_02: 0.90, spine_01: 0.94,
  neck_01: 0.90, thigh_l: 0.90, thigh_r: 0.90, calf_l: 0.92, calf_r: 0.92, pelvis: 0.97
};

export function naturalizeBody(bodyMesh) {
  const geo = bodyMesh.geometry;
  if (geo.userData.bbNaturalized) return;
  geo.userData.bbNaturalized = true;
  const pos = geo.attributes.position;
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const sk = bodyMesh.skeleton;
  const bindInv = bodyMesh.bindMatrixInverse;
  const n = pos.count;

  // 骨頭在網格綁定空間的位置，與骨頭往子骨頭的線段
  const bonePos = sk.bones.map((b, i) => new THREE.Vector3().setFromMatrixPosition(
    new THREE.Matrix4().copy(bindInv).multiply(new THREE.Matrix4().copy(sk.boneInverses[i]).invert())));
  const seg = sk.bones.map((b, i) => {
    const child = b.children.find((c) => c.isBone);
    const j = child ? sk.bones.indexOf(child) : -1;
    return { a: bonePos[i], b: j >= 0 ? bonePos[j] : bonePos[i], f: SLIM[b.name] ?? 1 };
  });
  const closest = (s, p, out) => {
    const ab = new THREE.Vector3().subVectors(s.b, s.a);
    const L = ab.lengthSq();
    const t = L > 1e-10 ? Math.max(0, Math.min(1, new THREE.Vector3().subVectors(p, s.a).dot(ab) / L)) : 0;
    return out.copy(s.a).addScaledVector(ab, t);
  };

  // 1. 往骨頭中心線收
  const p = new THREE.Vector3(), c = new THREE.Vector3(), acc = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    p.fromBufferAttribute(pos, v);
    acc.set(0, 0, 0);
    let wsum = 0;
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(v, k);
      if (w <= 0) continue;
      const s = seg[si.getComponent(v, k)];
      closest(s, p, c);
      // 新位置 = 中心點 + 半徑 × 收縮比例
      acc.addScaledVector(c.clone().addScaledVector(p.clone().sub(c), s.f), w);
      wsum += w;
    }
    if (wsum > 0) { acc.multiplyScalar(1 / wsum); pos.setXYZ(v, acc.x, acc.y, acc.z); }
  }

  // 2. 焊接同位置頂點，建立鄰接
  const key = (i) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  const gid = new Int32Array(n); const groups = []; const map = new Map();
  for (let i = 0; i < n; i++) {
    const k = key(i);
    let g = map.get(k);
    if (g === undefined) { g = groups.length; map.set(k, g); groups.push([]); }
    groups[g].push(i); gid[i] = g;
  }
  const G = groups.length;
  const nb = Array.from({ length: G }, () => new Set());
  const idx = geo.index;
  const tri = idx ? idx.count / 3 : n / 3;
  const at = (k) => (idx ? idx.getX(k) : k);
  for (let t = 0; t < tri; t++) {
    const a = gid[at(t * 3)], b = gid[at(t * 3 + 1)], d = gid[at(t * 3 + 2)];
    nb[a].add(b); nb[a].add(d); nb[b].add(a); nb[b].add(d); nb[d].add(a); nb[d].add(b);
  }
  const P = new Float32Array(G * 3);
  groups.forEach((g, i) => { P[i * 3] = pos.getX(g[0]); P[i * 3 + 1] = pos.getY(g[0]); P[i * 3 + 2] = pos.getZ(g[0]); });
  // 只平滑身體（頭、手掌、腳掌保留細節）
  const movable = new Uint8Array(G);
  for (let i = 0; i < G; i++) {
    const y = P[i * 3 + 1], x = Math.abs(P[i * 3]);
    movable[i] = (y > 0.12 && y < 1.52 && x < 0.62) ? 1 : 0;
  }
  const step = (lambda) => {
    const Q = P.slice();
    for (let i = 0; i < G; i++) {
      if (!movable[i] || nb[i].size === 0) continue;
      let sx = 0, sy = 0, sz = 0;
      for (const j of nb[i]) { sx += P[j * 3]; sy += P[j * 3 + 1]; sz += P[j * 3 + 2]; }
      const m = nb[i].size;
      Q[i * 3] = P[i * 3] + lambda * (sx / m - P[i * 3]);
      Q[i * 3 + 1] = P[i * 3 + 1] + lambda * (sy / m - P[i * 3 + 1]);
      Q[i * 3 + 2] = P[i * 3 + 2] + lambda * (sz / m - P[i * 3 + 2]);
    }
    P.set(Q);
  };
  for (let it = 0; it < 8; it++) { step(0.55); step(-0.58); } // Taubin：平滑但不縮水
  groups.forEach((g, i) => g.forEach((v) => pos.setXYZ(v, P[i * 3], P[i * 3 + 1], P[i * 3 + 2])));
  pos.needsUpdate = true;

  // 3. 平滑法線（以焊接後的群組計算）
  const N = new Float32Array(G * 3);
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  for (let t = 0; t < tri; t++) {
    const a = gid[at(t * 3)], b = gid[at(t * 3 + 1)], d = gid[at(t * 3 + 2)];
    va.fromArray(P, a * 3); vb.fromArray(P, b * 3); vc.fromArray(P, d * 3);
    const fnm = vb.clone().sub(va).cross(vc.clone().sub(va)); // 面積加權
    for (const g of [a, b, d]) { N[g * 3] += fnm.x; N[g * 3 + 1] += fnm.y; N[g * 3 + 2] += fnm.z; }
  }
  const nrm = geo.attributes.normal;
  groups.forEach((g, i) => {
    const v = new THREE.Vector3(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize();
    g.forEach((k) => nrm.setXYZ(k, v.x, v.y, v.z));
  });
  nrm.needsUpdate = true;
  geo.computeBoundingSphere();
}
