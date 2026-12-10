// bb3d-body.js — 把 Quaternius「Superhero」健美體型修成一般棒球員體型
// 1. 依蒙皮權重找出每個頂點屬於哪根骨頭，把頂點往骨頭中心線收（手臂、胸背、大腿變細）
// 2. 對軀幹與四肢做 Taubin 平滑（不縮水的平滑），抹掉腹肌、胸肌、手臂肌肉的起伏
// 3. 重新計算平滑法線（同位置的頂點一起算，接縫不會出現線）
// 只在模型載入後做一次，所有球員共用同一份幾何體。
import * as THREE from 'three';

// 每根骨頭附近的肉要收多少（1 = 不變）
const SLIM = {
  upperarm_l: 0.78, upperarm_r: 0.78, lowerarm_l: 0.80, lowerarm_r: 0.80,
  clavicle_l: 0.80, clavicle_r: 0.80, spine_03: 0.86, spine_02: 0.90, spine_01: 0.94,
  neck_01: 0.84, thigh_l: 0.90, thigh_r: 0.90, calf_l: 0.92, calf_r: 0.92, pelvis: 0.97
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
    return { a: bonePos[i], b: j >= 0 ? bonePos[j] : bonePos[i], f: SLIM[b.name] ?? 1, name: b.name };
  });
  geo.userData.bbSeg = seg; // 給寬鬆球衣用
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
  // 腳：把腳趾抹平成鞋子的形狀（之後再沿法線撐大當鞋子）
  const foot = new Uint8Array(G);
  for (let i = 0; i < G; i++) foot[i] = P[i * 3 + 1] < 0.11 ? 1 : 0;
  const saveMov = movable.slice();
  movable.set(foot);
  for (let it = 0; it < 14; it++) step(0.6);
  movable.set(saveMov);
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
  // 腳沿法線外推 1 公分當鞋子
  for (let i = 0; i < G; i++) {
    if (!foot[i]) continue;
    groups[i].forEach((v) => pos.setXYZ(v, P[i * 3] + nrm.getX(v) * 0.010, Math.max(-0.004, P[i * 3 + 1] + nrm.getY(v) * 0.005), P[i * 3 + 2] + nrm.getZ(v) * 0.010));
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

// 寬鬆球衣褲：真的棒球制服不是緊身衣，不會貼出胸肌、腹肌、二頭肌。
// pts：球衣殼的頂點（綁定空間，會直接改寫）；bodyGeo 要先跑過 naturalizeBody。
export function loosenUniform(pts, bodyGeo) {
  const seg = bodyGeo.userData.bbSeg;
  if (!seg) return;
  const si = bodyGeo.attributes.skinIndex, sw = bodyGeo.attributes.skinWeight;
  const n = pts.length / 3;
  const TORSO = new Set(['pelvis', 'spine_01', 'spine_02', 'spine_03']);
  const wOf = (v, test) => { let w = 0; for (let k = 0; k < 4; k++) if (test(seg[si.getComponent(v, k)].name)) w += sw.getComponent(v, k); return w; };

  // 1. 軀幹：每一層量出身體的寬、厚，再把腰填到接近胸寬（不要倒三角），投影到圓滑的橢圓上
  const SL = 0.02, Y0 = 0.86, NS = 36;
  const ax = new Float32Array(NS), zf = new Float32Array(NS).fill(-9), zb = new Float32Array(NS).fill(9);
  for (let v = 0; v < n; v++) {
    if (wOf(v, (nm) => TORSO.has(nm)) < 0.6) continue;
    const y = pts[v * 3 + 1], i = Math.floor((y - Y0) / SL);
    if (i < 0 || i >= NS) continue;
    ax[i] = Math.max(ax[i], Math.abs(pts[v * 3])); zf[i] = Math.max(zf[i], pts[v * 3 + 2]); zb[i] = Math.min(zb[i], pts[v * 3 + 2]);
  }
  // 往上找胸寬：腰的寬度至少是胸寬的 0.93
  const A = new Float32Array(NS), F = new Float32Array(NS), B = new Float32Array(NS);
  let chestA = 0; for (let i = 0; i < NS; i++) if (ax[i] > 0 && Y0 + i * SL < 1.40) chestA = Math.max(chestA, ax[i]);
  for (let i = 0; i < NS; i++) {
    const y = Y0 + i * SL;
    const near = (arr, def) => { for (let d = 0; d < NS; d++) { for (const j of [i - d, i + d]) if (j >= 0 && j < NS && arr[j] !== def && arr[j] !== 0) return arr[j]; } return def; };
    A[i] = Math.max(near(ax, 0), y < 1.42 ? chestA * 0.93 : 0) + 0.012;
    F[i] = near(zf, -9) + 0.014; B[i] = near(zb, 9) - 0.014;
  }
  // 沿高度平滑（不要一層一層的稜線）
  for (let it = 0; it < 4; it++) for (const arr of [A, F, B]) { const c = arr.slice(); for (let i = 1; i < NS - 1; i++) arr[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; }
  const sample = (arr, y) => { const f = Math.max(0, Math.min(NS - 1.001, (y - Y0) / SL - 0.5)); const i = Math.floor(f), t = f - i; return arr[i] * (1 - t) + arr[i + 1] * t; };
  for (let v = 0; v < n; v++) {
    const y = pts[v * 3 + 1];
    if (y < Y0 || y > Y0 + NS * SL) continue;
    const wt = wOf(v, (nm) => TORSO.has(nm));
    if (wt <= 0.05) continue;
    const a = sample(A, y), zc = (sample(F, y) + sample(B, y)) / 2, b = (sample(F, y) - sample(B, y)) / 2;
    const x = pts[v * 3], z = pts[v * 3 + 2] - zc;
    const th = Math.atan2(z / b, x / a);
    // 超橢圓（n=2.6）比較像布料撐開的筒狀
    const e = 2.6, c = Math.cos(th), s = Math.sin(th);
    const r = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e);
    const tx = a * r * c, tz = b * r * s + zc;
    // 只往外推（填凹處），不往內縮；肩膀附近依權重混合
    const cur = Math.hypot(x / a, z / b), tgt = Math.hypot(tx / a, (tz - zc) / b);
    if (cur >= tgt) continue;
    const k = Math.min(1, wt) * 0.92;
    pts[v * 3] = x + (tx - x) * k;
    pts[v * 3 + 2] = (z + zc) + (tz - (z + zc)) * k;
  }

  // 2. 袖子、褲管：離骨頭中心線至少一個半徑（蓋掉二頭肌、大腿肌）
  const LIMB = { upperarm_l: 0.068, upperarm_r: 0.068, thigh_l: 0.092, thigh_r: 0.092, calf_l: 0.066, calf_r: 0.066 };
  const ab = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    let best = null, bw = 0;
    for (let k = 0; k < 4; k++) { const sg = seg[si.getComponent(v, k)], w = sw.getComponent(v, k); if (LIMB[sg.name] && w > bw) { bw = w; best = sg; } }
    if (!best || bw < 0.35) continue;
    p.set(pts[v * 3], pts[v * 3 + 1], pts[v * 3 + 2]);
    ab.subVectors(best.b, best.a); const L = ab.lengthSq();
    const t = Math.max(0, Math.min(1, p.clone().sub(best.a).dot(ab) / L));
    c.copy(best.a).addScaledVector(ab, t);
    const d = p.clone().sub(c), r = d.length();
    let R = LIMB[best.name];
    if (best.name.startsWith('thigh')) R *= 1.0 - 0.18 * t; // 褲管往膝蓋收一點
    if (r < 1e-4 || r >= R) continue;
    const k = Math.min(1, (bw - 0.35) / 0.4);
    p.addScaledVector(d.normalize(), (R - r) * k);
    pts[v * 3] = p.x; pts[v * 3 + 1] = p.y; pts[v * 3 + 2] = p.z;
  }

  // 3. 布料平滑（焊接同位置的頂點一起動，接縫不會裂開）
  const pos = bodyGeo.attributes.position;
  const key = (i) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  const gid = new Int32Array(n), groups = [], map = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); let g = map.get(k); if (g === undefined) { g = groups.length; map.set(k, g); groups.push([]); } groups[g].push(i); gid[i] = g; }
  const G = groups.length, nb = Array.from({ length: G }, () => new Set());
  const idx = bodyGeo.index, tri = idx ? idx.count / 3 : n / 3, at = (q) => (idx ? idx.getX(q) : q);
  for (let t = 0; t < tri; t++) { const a = gid[at(t * 3)], b = gid[at(t * 3 + 1)], d = gid[at(t * 3 + 2)]; nb[a].add(b); nb[a].add(d); nb[b].add(a); nb[b].add(d); nb[d].add(a); nb[d].add(b); }
  const P = new Float32Array(G * 3), mov = new Uint8Array(G);
  groups.forEach((g, i) => { const v = g[0]; P[i * 3] = pts[v * 3]; P[i * 3 + 1] = pts[v * 3 + 1]; P[i * 3 + 2] = pts[v * 3 + 2]; const y = pos.getY(v); mov[i] = (y > 0.30 && y < 1.50 && Math.abs(pos.getX(v)) < 0.50) ? 1 : 0; });
  const step = (lam) => { const Q = P.slice(); for (let i = 0; i < G; i++) { if (!mov[i] || !nb[i].size) continue; let sx = 0, sy = 0, sz = 0; for (const j of nb[i]) { sx += P[j * 3]; sy += P[j * 3 + 1]; sz += P[j * 3 + 2]; } const m = nb[i].size; Q[i * 3] += lam * (sx / m - P[i * 3]); Q[i * 3 + 1] += lam * (sy / m - P[i * 3 + 1]); Q[i * 3 + 2] += lam * (sz / m - P[i * 3 + 2]); } P.set(Q); };
  for (let it = 0; it < 10; it++) { step(0.5); step(-0.53); }
  groups.forEach((g, i) => g.forEach((v) => { pts[v * 3] = P[i * 3]; pts[v * 3 + 1] = P[i * 3 + 1]; pts[v * 3 + 2] = P[i * 3 + 2]; }));
}
