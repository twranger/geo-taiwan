import { solveTwoHandBatGripIK } from './bb3d-ik.js';
// bb3d-pose.js — 以「目標位置＋反向運動學（IK）」驅動 CC0 骨架的棒球動作（投球、揮棒、短打）
// 座標：角色空間，面向 +Z、頭頂 +Y、角色的左手邊 +X；單位公尺；地面 y = 0。
// 每個關鍵姿勢只描述：骨盆位置與朝向、胸口朝向、頭朝向、雙手位置、雙腳位置；手肘與膝蓋由 IK 算出。
import * as THREE from 'three';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const D = Math.PI / 180;

const _m = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _qp = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _t = new THREE.Vector3();
const _u = new THREE.Vector3();
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// ---------- 骨架資料（每副骨架算一次，同一個模型共用） ----------
let hingeCache = null;

function rootSpaceQuat(rig, bone, out) {
  // 骨頭在角色根節點空間的朝向
  bone.getWorldQuaternion(out);
  rig.root.getWorldQuaternion(_qp).invert();
  return out.premultiply(_qp);
}

function computeHinges(rig) {
  // 從 CC0 的衝刺／蹲姿動畫取出手肘與膝蓋的「彎曲軸」，存成骨頭本身的區域座標
  const res = {};
  const sample = (clipName, time, pairs) => {
    const clip = rig.clips && rig.clips[clipName];
    if (!clip || !rig.mixer) return;
    rig.mixer.stopAllAction();
    const act = rig.mixer.clipAction(clip);
    act.reset(); act.play(); act.time = time; act.paused = true;
    rig.mixer.update(0);
    rig.root.updateMatrixWorld(true);
    for (const [up, lo, end] of pairs) {
      const A = rig.bones[up].getWorldPosition(new THREE.Vector3());
      const B = rig.bones[lo].getWorldPosition(new THREE.Vector3());
      const C = rig.bones[end].getWorldPosition(new THREE.Vector3());
      const n = new THREE.Vector3().subVectors(B, A).normalize().cross(new THREE.Vector3().subVectors(C, B).normalize());
      if (n.lengthSq() < 1e-6) continue;
      n.normalize();
      const qu = rig.bones[up].getWorldQuaternion(new THREE.Quaternion()).invert();
      const ql = rig.bones[lo].getWorldQuaternion(new THREE.Quaternion()).invert();
      res[up] = n.clone().applyQuaternion(qu);
      res[lo] = n.clone().applyQuaternion(ql);
    }
    act.stop();
  };
  sample('Sprint_Loop', 0.15, [['upperarm_l', 'lowerarm_l', 'hand_l'], ['upperarm_r', 'lowerarm_r', 'hand_r']]);
  sample('Crouch_Idle_Loop', 0.2, [['thigh_l', 'calf_l', 'foot_l'], ['thigh_r', 'calf_r', 'foot_r']]);
  rig.mixer.stopAllAction();
  return res;
}

function prepRig(rig) {
  if (rig._pose) return rig._pose;
  if (!hingeCache) hingeCache = computeHinges(rig);
  // 回到 T-pose，量骨長
  for (const [n, b] of Object.entries(rig.bones)) if (rig.bindQuats[n]) b.quaternion.copy(rig.bindQuats[n]);
  if (rig.bones.pelvis) rig.bones.pelvis.position.copy(rig.bindPelvisPos);
  rig.root.updateMatrixWorld(true);
  const len = (a, b) => rig.bones[a].getWorldPosition(_a).distanceTo(rig.bones[b].getWorldPosition(_b));
  const p = {
    hinge: hingeCache,
    len: {
      upperarm: len('upperarm_l', 'lowerarm_l'), lowerarm: len('lowerarm_l', 'hand_l'),
      thigh: len('thigh_l', 'calf_l'), calf: len('calf_l', 'foot_l')
    },
    fingers: { l: [], r: [] },
    lateral: {}
  };
  const Z = new THREE.Vector3(0, 0, 1);
  const Y = new THREE.Vector3(0, 1, 0);
  const X = new THREE.Vector3(1, 0, 0);
  for (const [n, b] of Object.entries(rig.bones)) {
    const m = /^(index|middle|ring|pinky|thumb)_0([123])_(l|r)$/.exec(n);
    if (!m || !rig.bindWorldQuatInvs[n]) continue;
    const invQ = rig.bindWorldQuatInvs[n];
    p.fingers[m[3]].push({
      bone: b, name: n, finger: m[1], thumb: m[1] === 'thumb', seg: Number(m[2]),
      axis: Z.clone().applyQuaternion(invQ).normalize(),
      oppAxis: Y.clone().applyQuaternion(invQ).normalize(),
      curlXAxis: X.clone().applyQuaternion(invQ).normalize()
    });
  }
  for (const s of ['l', 'r']) p.lateral[s] = Z.clone().applyQuaternion(rig.bindWorldQuatInvs['hand_' + s]).normalize();
  rig._pose = p;
  rig.activeAction = null;
  rig.activeClipName = '';
  return p;
}

// 設定骨頭在根節點空間的朝向
function setRootQuat(rig, bone, qRoot) {
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_q2);
  rig.root.getWorldQuaternion(_qp);
  // local = inv(parentWorld) * rootWorld * qRoot
  bone.quaternion.copy(_q2.invert().multiply(_qp).multiply(qRoot));
  bone.updateMatrixWorld(true);
}

function eulerQ(rx, ry, rz, out) {
  _e.set(rx * D, ry * D, rz * D, 'YXZ');
  return out.setFromEuler(_e);
}

// 讓骨頭的「長軸 +Y」指向 dir、「彎曲軸」對齊 hingeDir（都是根節點空間）
function aimBone(rig, boneName, dir, hingeDir) {
  const bone = rig.bones[boneName];
  const hl = rig._pose.hinge[boneName];
  _y.copy(dir).normalize();
  _x.copy(hingeDir).addScaledVector(_y, -hingeDir.dot(_y));
  if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0).addScaledVector(_y, -_y.x);
  _x.normalize();
  _z.crossVectors(_x, _y);
  _m.makeBasis(_x, _y, _z); // 目標基底
  // 骨頭區域基底：長軸 (0,1,0)、彎曲軸 hl
  const ly = UP;
  const lx = _u.copy(hl).addScaledVector(ly, -hl.dot(ly)).normalize();
  const lz = _v.crossVectors(lx, ly);
  _m2.makeBasis(lx, ly, lz).invert();
  _m.multiply(_m2);
  _q.setFromRotationMatrix(_m);
  setRootQuat(rig, bone, _q);
}

// 兩節骨頭 IK：upper → lower → end，end 到 target，pole 決定手肘／膝蓋往哪裡彎
function solveLimb(rig, upper, lower, end, target, pole, lenA, lenB) {
  const toRoot = _m.copy(rig.root.matrixWorld).invert();
  rig.bones[upper].updateWorldMatrix(true, false);
  const A = rig.bones[upper].getWorldPosition(_a).applyMatrix4(toRoot);
  const T = _t.copy(target);
  const AT = _c.subVectors(T, A);
  let dist = AT.length();
  const maxR = (lenA + lenB) * 0.995;
  const minR = Math.abs(lenA - lenB) + 0.02;
  dist = clamp(dist, minR, maxR);
  const dir = AT.normalize();
  // 手肘位置
  const cosA = clamp((lenA * lenA + dist * dist - lenB * lenB) / (2 * lenA * dist), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);
  const pv = _w.subVectors(pole, A);
  pv.addScaledVector(dir, -pv.dot(dir));
  if (pv.lengthSq() < 1e-8) pv.set(0, -1, 0).addScaledVector(dir, dir.y);
  pv.normalize();
  const E = new THREE.Vector3().copy(A).addScaledVector(dir, lenA * cosA).addScaledVector(pv, lenA * sinA);
  const Tc = new THREE.Vector3().copy(A).addScaledVector(dir, dist);
  const d1 = new THREE.Vector3().subVectors(E, A).normalize();
  const d2 = new THREE.Vector3().subVectors(Tc, E).normalize();
  const n = new THREE.Vector3().crossVectors(d1, d2);
  if (n.lengthSq() < 1e-6) n.crossVectors(dir, pv); // 打直時用 pole 決定的平面
  n.normalize();
  aimBone(rig, upper, d1, n);
  aimBone(rig, lower, d2, n);
}

// 握拳：手指往掌心彎（左手繞 +Z 負方向、右手正方向，以 T-pose 為準）
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
function curlFingers(rig, side, amount, mode) {
  const pp = rig._pose;
  const sign = side === 'l' ? -1 : 1;
  const isBat = mode === 'bat' || amount >= 0.95;
  for (const f of pp.fingers[side]) {
    if (f.thumb) {
      // 數值最佳化校準的對稱握棒拇指（左右手對稱將拇指尖精準壓在食指／中指外側 2cm 內，零外翹、零反折）
      if (isBat) {
        const o = f.seg === 1 ? 0.38 : (f.seg === 2 ? 0.10 : 0.0);
        const r = f.seg === 1 ? 0.72 : 0.0;
        const fl = f.seg === 1 ? -0.60 : (f.seg === 2 ? -0.04 : 0.78);
        _qa.setFromAxisAngle(f.oppAxis, -sign * o);
        _qb.setFromAxisAngle(f.curlXAxis, r); // YZ 平面內扣：左右手同號即為完美鏡像
        _q.setFromAxisAngle(f.axis, sign * fl);
        f.bone.quaternion.copy(rig.bindQuats[f.name]).multiply(_qa).multiply(_qb).multiply(_q);
      } else {
        _qa.setFromAxisAngle(f.oppAxis, -sign * amount * 0.25);
        _qb.setFromAxisAngle(f.curlXAxis, amount * 0.35);
        _q.setFromAxisAngle(f.axis, sign * amount * 0.20);
        f.bone.quaternion.copy(rig.bindQuats[f.name]).multiply(_qa).multiply(_qb).multiply(_q);
      }
    } else {
      const grad = f.finger === 'pinky' ? 1.05 : (f.finger === 'ring' ? 1.02 : (f.finger === 'index' ? 0.98 : 1.0));
      const base = isBat ? (f.seg === 1 ? 1.35 : f.seg === 2 ? 1.58 : 1.15) : (f.seg === 1 ? 1.32 : f.seg === 2 ? 1.55 : 1.08);
      const ang = amount * base * grad;
      _qa.setFromAxisAngle(f.axis, sign * ang);
      f.bone.quaternion.copy(rig.bindQuats[f.name]).multiply(_qa);
    }
  }
}
// 手掌朝向：手指（骨頭 +Y）指向 fingerDir、拇指那一側（T-pose 的 +Z）指向 thumbDir；rollRad 可微調掌心包覆角度
function orientHand(rig, side, fingerDir, thumbDir, rollRad = 0) {
  const bone = rig.bones['hand_' + side];
  const lat = rig._pose.lateral[side];
  _y.copy(fingerDir).normalize();
  _x.copy(thumbDir).addScaledVector(_y, -thumbDir.dot(_y));
  if (_x.lengthSq() < 1e-8) return;
  _x.normalize();
  _z.crossVectors(_x, _y);
  _m.makeBasis(_x, _y, _z);
  const ly = UP;
  const lx = _u.copy(lat).addScaledVector(ly, -lat.dot(ly)).normalize();
  const lz = _v.crossVectors(lx, ly);
  _m2.makeBasis(lx, ly, lz).invert();
  _m.multiply(_m2);
  _q.setFromRotationMatrix(_m);
  if (rollRad) {
    _qa.setFromAxisAngle(_x, rollRad);
    _q.premultiply(_qa);
  }
  setRootQuat(rig, bone, _q);
}

// ---------- 姿勢求解 ----------
function v3(arr, mirror) { return new THREE.Vector3(mirror ? -arr[0] : arr[0], arr[1], arr[2]); }
function rot(arr, mirror) { return mirror ? [arr[0], -arr[1], -arr[2]] : arr; }

function applyPose(rig, P, mirror) {
  const pp = prepRig(rig);
  const B = rig.bones;
  // 1. 全部回 T-pose 局部朝向（手指等未控制的骨頭保持原樣）
  for (const n of ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r',
    'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
    'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r']) {
    if (B[n] && rig.bindQuats[n]) B[n].quaternion.copy(rig.bindQuats[n]);
  }
  rig.root.updateMatrixWorld(true);

  // 2. 骨盆位置（根節點空間 → 骨盆父節點空間）
  const pel = B.pelvis;
  const pelPos = v3(P.pelvis, mirror);
  pel.parent.updateWorldMatrix(true, false);
  const toParent = _m2.copy(pel.parent.matrixWorld).invert().multiply(rig.root.matrixWorld);
  pel.position.copy(pelPos).applyMatrix4(toParent);

  // 3. 骨盆、脊椎、頭的朝向（角度：俯仰 rx、左右轉 ry、側傾 rz；度）
  const qP = eulerQ(...rot(P.hip, mirror), new THREE.Quaternion());
  const qC = eulerQ(...rot(P.chest, mirror), new THREE.Quaternion());
  const qH = eulerQ(...rot(P.head || [0, 0, 0], mirror), new THREE.Quaternion());
  const bw = rig.bindWorldQuats;
  const setSeg = (name, q) => { if (B[name]) setRootQuat(rig, B[name], _q.copy(q).multiply(bw[name])); };
  setSeg('pelvis', qP);
  setSeg('spine_01', new THREE.Quaternion().copy(qP).slerp(qC, 0.35));
  setSeg('spine_02', new THREE.Quaternion().copy(qP).slerp(qC, 0.7));
  setSeg('spine_03', qC);
  setSeg('neck_01', new THREE.Quaternion().copy(qC).slerp(qH, 0.5));
  setSeg('Head', qH);
  // 鎖骨跟著胸口（局部 = T-pose）
  rig.root.updateMatrixWorld(true);

  // 4. 雙腳（腳踝目標＋膝蓋方向）
  const L = pp.len;
  const legs = mirror ? [['l', 'r'], ['r', 'l']] : [['l', 'l'], ['r', 'r']];
  for (const [side, src] of legs) {
    const f = P.feet[src];
    const target = v3(f.at, mirror);
    const knee = f.knee ? v3(f.knee, mirror) : new THREE.Vector3(target.x, 0.6, target.z + 1);
    solveLimb(rig, 'thigh_' + side, 'calf_' + side, 'foot_' + side, target, knee, L.thigh, L.calf);
    // 腳掌朝向（ry 腳尖方向、rx 腳尖往下）
    const fr = rot(f.rot || [0, 0, 0], mirror);
    setSeg('foot_' + side, eulerQ(fr[0], fr[1], fr[2], new THREE.Quaternion()));
  }

  // 5. 雙手
  const arms = mirror ? [['l', 'r'], ['r', 'l']] : [['l', 'l'], ['r', 'r']];
  const toRootM = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
  const batDir = P.bat ? v3(P.bat.dir, mirror).normalize() : null;
  for (const [side, src] of arms) {
    const h = P.hands[src];
    if (!h) continue;
    const target = v3(h.at, mirror);
    const elbow = v3(h.elbow, mirror);
    let fingerDir = null;
    if (batDir) {
      // 拳頭中心在握把上：手腕要往回退半個手掌（手指方向 = 肩膀到握把、去掉沿球棒的分量）
      const sh = rig.bones['upperarm_' + side].getWorldPosition(new THREE.Vector3()).applyMatrix4(toRootM);
      fingerDir = target.clone().sub(sh);
      fingerDir.addScaledVector(batDir, -fingerDir.dot(batDir)).normalize();
      target.addScaledVector(fingerDir, -0.07);
    }
    solveLimb(rig, 'upperarm_' + side, 'lowerarm_' + side, 'hand_' + side, target, elbow, L.upperarm, L.lowerarm);
    if (batDir) {
      rig.root.updateMatrixWorld(true);
      orientHand(rig, side, fingerDir, batDir);
      curlFingers(rig, side, 1.0);
    } else if (h.rot) {
      const hr = rot(h.rot, mirror);
      setSeg('hand_' + side, eulerQ(hr[0], hr[1], hr[2], new THREE.Quaternion()));
      curlFingers(rig, side, P.fist ?? 0.55);
    } else {
      curlFingers(rig, side, P.fist ?? 0.55);
    }
  }
  rig.root.updateMatrixWorld(true);
}

// 關鍵姿勢內插：位置線性、角度線性（角度小於 180 度的範圍內足夠平滑）
function lerpArr(a, b, t) { return a.map((x, i) => lerp(x, b[i], t)); }
function lerpPose(A, Bp, t) {
  const out = { pelvis: lerpArr(A.pelvis, Bp.pelvis, t), hip: lerpArr(A.hip, Bp.hip, t), chest: lerpArr(A.chest, Bp.chest, t),
    head: lerpArr(A.head || [0, 0, 0], Bp.head || [0, 0, 0], t), feet: {}, hands: {} };
  for (const s of ['l', 'r']) {
    const fa = A.feet[s], fb = Bp.feet[s];
    out.feet[s] = { at: lerpArr(fa.at, fb.at, t), knee: lerpArr(fa.knee, fb.knee, t), rot: lerpArr(fa.rot || [0, 0, 0], fb.rot || [0, 0, 0], t) };
    const ha = A.hands[s], hb = Bp.hands[s];
    if (ha && hb) out.hands[s] = { at: lerpArr(ha.at, hb.at, t), elbow: lerpArr(ha.elbow, hb.elbow, t), rot: ha.rot && hb.rot ? lerpArr(ha.rot, hb.rot, t) : undefined };
  }
  if (A.bat && Bp.bat) {
    const d = new THREE.Vector3(...A.bat.dir).normalize().lerp(new THREE.Vector3(...Bp.bat.dir).normalize(), t).normalize();
    out.bat = { grip: lerpArr(A.bat.grip, Bp.bat.grip, t), dir: d.toArray() };
  }
  return out;
}
function sampleSeq(seq, p) {
  p = clamp(p, 0, 1);
  let i = 0;
  while (i < seq.length - 2 && p > seq[i + 1].t) i++;
  const a = seq[i], b = seq[i + 1];
  const k = smooth(clamp((p - a.t) / Math.max(1e-4, b.t - a.t), 0, 1));
  return lerpPose(a, b, k);
}

export function restoreBatToHand(rig) {
  const bat = rig.batMesh;
  if (!bat || !rig._pose || bat.parent === rig._pose.batHandBone) return;
  const hb = rig._pose.batHandBone;
  if (!hb) return;
  hb.add(bat);
  bat.position.copy(rig._pose.batLocalPos);
  bat.quaternion.copy(rig._pose.batLocalQuat);
}

function rememberBatHand(rig) {
  const pp = rig._pose;
  if (pp.batHandBone !== undefined || !rig.batMesh) return;
  pp.batHandBone = rig.batMesh.parent;
  pp.batLocalPos = rig.batMesh.position.clone();
  pp.batLocalQuat = rig.batMesh.quaternion.clone();
}

// ---------- 投球（右投；左投自動鏡像）----------
// 投手站在投手板上、面向本壘（+Z）。右投的固定式：左肩朝本壘、胸口朝 -X。
export const PITCH_SEQ = [
  { t: 0.0, // 1. 準備：側身站、兩手在胸前合球
    pelvis: [0.0, 0.94, 0.0], hip: [0, -80, 0], chest: [4, -80, 0], head: [0, -10, 0],
    feet: { l: { at: [0.02, 0.09, 0.28], knee: [-0.6, 0.5, 0.3], rot: [0, -70, 0] }, r: { at: [-0.02, 0.09, -0.18], knee: [-0.6, 0.5, -0.2], rot: [0, -90, 0] } },
    hands: { l: { at: [-0.26, 1.22, 0.06], elbow: [0.1, 0.9, 0.5] }, r: { at: [-0.26, 1.20, -0.02], elbow: [-0.1, 0.9, -0.5] } } },
  { t: 0.26, // 2. 抬腿：左膝抬到腰、身體再往後轉
    pelvis: [0.0, 0.96, -0.04], hip: [0, -100, 0], chest: [2, -105, 0], head: [0, -12, 0],
    feet: { l: { at: [-0.20, 0.55, 0.02], knee: [-0.6, 1.0, 0.2], rot: [35, -80, 0] }, r: { at: [-0.02, 0.09, -0.18], knee: [-0.6, 0.5, -0.2], rot: [0, -90, 0] } },
    hands: { l: { at: [-0.22, 1.30, -0.02], elbow: [0.1, 0.9, 0.5] }, r: { at: [-0.22, 1.28, -0.10], elbow: [-0.1, 0.9, -0.5] } } },
  { t: 0.48, // 3. 跨步：左腳往本壘跨、右手往後拉開、手套手指向本壘
    pelvis: [0.0, 0.84, 0.40], hip: [5, -70, 0], chest: [0, -88, -8], head: [0, -8, 0],
    feet: { l: { at: [0.05, 0.12, 1.05], knee: [0.1, 0.6, 1.6], rot: [10, -25, 0] }, r: { at: [-0.02, 0.09, -0.18], knee: [-0.6, 0.5, -0.2], rot: [0, -90, 0] } },
    hands: { l: { at: [0.02, 1.42, 0.95], elbow: [0.4, 1.3, 0.6] }, r: { at: [-0.10, 1.38, -0.55], elbow: [-0.4, 0.9, -0.3] } } },
  { t: 0.62, // 4a. 前腳著地、轉髖，右手舉到頭後方（手肘與肩同高）
    pelvis: [0.0, 0.80, 0.55], hip: [8, -20, 0], chest: [6, -55, -12], head: [0, -5, 0],
    feet: { l: { at: [0.05, 0.09, 1.10], knee: [0.1, 0.6, 1.6], rot: [0, -20, 0] }, r: { at: [-0.02, 0.10, -0.12], knee: [-0.5, 0.4, -0.1], rot: [0, -80, 0] } },
    hands: { l: { at: [0.18, 1.30, 0.95], elbow: [0.6, 1.2, 0.6] }, r: { at: [-0.32, 1.72, 0.30], elbow: [-0.9, 1.4, 0.5] } } },
  { t: 0.72, // 4b. 出手：胸口轉正面向本壘、右手在頭的斜上方往前揮出
    pelvis: [0.0, 0.78, 0.68], hip: [12, 10, 0], chest: [28, 10, -10], head: [-10, 0, 0],
    feet: { l: { at: [0.05, 0.09, 1.10], knee: [0.1, 0.6, 1.8], rot: [0, -15, 0] }, r: { at: [-0.05, 0.18, 0.0], knee: [-0.3, 0.4, 0.4], rot: [30, -40, 0] } },
    hands: { l: { at: [0.28, 1.15, 0.85], elbow: [0.7, 1.0, 0.5] }, r: { at: [-0.38, 1.66, 1.18], elbow: [-1.0, 1.3, 0.7] } } },
  { t: 0.86, // 5. 跟隨：右手揮到左膝外側、上身前傾、右腳離地
    pelvis: [0.02, 0.74, 0.80], hip: [20, 30, 0], chest: [48, 35, 0], head: [-25, -10, 0],
    feet: { l: { at: [0.05, 0.09, 1.10], knee: [0.1, 0.6, 1.8], rot: [0, -10, 0] }, r: { at: [-0.10, 0.42, 0.20], knee: [-0.3, 0.6, 0.7], rot: [40, 10, 0] } },
    hands: { l: { at: [0.30, 1.05, 0.70], elbow: [0.8, 1.0, 0.3] }, r: { at: [0.35, 0.68, 1.15], elbow: [-0.2, 1.2, 1.4] } } },
  { t: 1.0, // 6. 回到守備姿勢
    pelvis: [0.0, 0.80, 1.00], hip: [12, 0, 0], chest: [22, 0, 0], head: [-10, 0, 0],
    feet: { l: { at: [0.22, 0.09, 1.15], knee: [0.4, 0.6, 2.0], rot: [0, 10, 0] }, r: { at: [-0.25, 0.09, 0.95], knee: [-0.4, 0.6, 2.0], rot: [0, -10, 0] } },
    hands: { l: { at: [0.14, 0.98, 1.35], elbow: [0.6, 0.9, 1.0] }, r: { at: [-0.14, 0.98, 1.35], elbow: [-0.6, 0.9, 1.0] } } }
];

// ---------- 揮棒（右打；左打自動鏡像）----------
// 打者面向本壘板（+Z）、投手在 +X 方向（角色的左手邊）、捕手在 -X。
const STANCE = {
  t: 0.0, pelvis: [-0.02, 0.86, -0.02], hip: [12, -8, 0], chest: [14, -22, 0], head: [0, 72, 0],
  feet: { l: { at: [0.36, 0.09, 0.02], knee: [0.6, 0.6, 0.8], rot: [0, 30, 0] }, r: { at: [-0.36, 0.09, 0.0], knee: [-0.6, 0.6, 0.8], rot: [0, 0, 0] } },
  hands: { l: { at: [0, 0, 0], elbow: [0.0, 1.0, 0.5] }, r: { at: [0, 0, 0], elbow: [-0.6, 1.0, -0.2] } },
  bat: { grip: [-0.26, 1.36, 0.12], dir: [-0.45, 0.85, -0.25] }
};
export const SWING_SEQ = [
  STANCE,
  { t: 0.22, // 蓄力：前腳微抬、手往後拉
    pelvis: [-0.06, 0.88, -0.02], hip: [12, -18, 0], chest: [14, -32, 0], head: [0, 74, 0],
    feet: { l: { at: [0.30, 0.16, 0.04], knee: [0.6, 0.7, 0.8], rot: [10, 30, 0] }, r: { at: [-0.36, 0.09, 0.0], knee: [-0.6, 0.6, 0.8], rot: [0, 0, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.0, 1.0, 0.5] }, r: { at: [0, 0, 0], elbow: [-0.6, 1.0, -0.3] } },
    bat: { grip: [-0.32, 1.38, 0.06], dir: [-0.55, 0.78, -0.3] } },
  { t: 0.36, // 跨步著地、轉髖，棒子跟在手後面
    pelvis: [0.02, 0.84, 0.0], hip: [14, 25, 0], chest: [16, -5, 0], head: [0, 70, 0],
    feet: { l: { at: [0.48, 0.09, 0.04], knee: [0.8, 0.6, 0.8], rot: [0, 40, 0] }, r: { at: [-0.36, 0.10, 0.0], knee: [-0.5, 0.6, 0.9], rot: [0, 15, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.2, 0.9, 0.6] }, r: { at: [0, 0, 0], elbow: [-0.5, 0.6, 0.1] } },
    bat: { grip: [-0.08, 1.18, 0.34], dir: [-0.75, 0.40, -0.52] } },
  { t: 0.45, // 擊球：手在本壘板前、球棒平伸過本壘板
    pelvis: [0.06, 0.82, 0.0], hip: [14, 55, 0], chest: [18, 40, 0], head: [10, 70, 0],
    feet: { l: { at: [0.48, 0.09, 0.04], knee: [0.9, 0.6, 0.6], rot: [0, 45, 0] }, r: { at: [-0.34, 0.12, 0.02], knee: [-0.3, 0.6, 0.9], rot: [10, 45, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.6, 0.9, 0.3] }, r: { at: [0, 0, 0], elbow: [-0.3, 0.6, 0.3] } },
    bat: { grip: [0.10, 1.02, 0.50], dir: [0.15, -0.05, 1.0] } },
  { t: 0.60, // 延伸：球棒指向投手方向
    pelvis: [0.08, 0.83, 0.0], hip: [12, 75, 0], chest: [14, 85, 0], head: [8, 65, 0],
    feet: { l: { at: [0.48, 0.09, 0.04], knee: [0.9, 0.6, 0.5], rot: [0, 50, 0] }, r: { at: [-0.30, 0.16, 0.04], knee: [-0.1, 0.6, 0.9], rot: [25, 70, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.8, 0.9, -0.2] }, r: { at: [0, 0, 0], elbow: [0.0, 0.7, 0.6] } },
    bat: { grip: [0.34, 1.10, 0.40], dir: [0.9, 0.15, 0.35] } },
  { t: 0.82, // 收棒：雙手收到左肩上方、球棒繞到背後
    pelvis: [0.08, 0.85, 0.0], hip: [10, 85, 0], chest: [10, 110, 0], head: [5, 60, 0],
    feet: { l: { at: [0.48, 0.09, 0.04], knee: [0.9, 0.6, 0.5], rot: [0, 55, 0] }, r: { at: [-0.26, 0.18, 0.06], knee: [0.0, 0.6, 0.9], rot: [30, 80, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.6, 1.0, -0.6] }, r: { at: [0, 0, 0], elbow: [0.3, 1.2, 0.6] } },
    bat: { grip: [0.20, 1.45, -0.02], dir: [-0.35, 0.35, -0.85] } },
  { t: 1.0,
    pelvis: [0.08, 0.86, 0.0], hip: [10, 80, 0], chest: [10, 100, 0], head: [5, 60, 0],
    feet: { l: { at: [0.48, 0.09, 0.04], knee: [0.9, 0.6, 0.5], rot: [0, 55, 0] }, r: { at: [-0.26, 0.16, 0.06], knee: [0.0, 0.6, 0.9], rot: [25, 80, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.6, 1.0, -0.6] }, r: { at: [0, 0, 0], elbow: [0.3, 1.2, 0.6] } },
    bat: { grip: [0.16, 1.42, 0.0], dir: [-0.40, 0.45, -0.8] } }
];
export const BUNT_SEQ = [
  STANCE,
  { t: 0.45, // 短打：轉身面向投手、蹲低、球棒水平橫舉於胸前好球帶上緣（棒頭略高於棒尾，不插地）
    pelvis: [0.0, 0.78, 0.02], hip: [16, 60, 0], chest: [20, 70, 0], head: [5, 75, 0],
    feet: { l: { at: [0.30, 0.09, 0.22], knee: [0.8, 0.6, 0.7], rot: [0, 60, 0] }, r: { at: [-0.20, 0.09, -0.06], knee: [0.2, 0.6, 0.9], rot: [0, 50, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.46, 0.96, 0.05] }, r: { at: [0, 0, 0], elbow: [0.16, 0.98, 0.48] } },
    bat: { grip: [0.32, 1.14, 0.14], dir: [-0.15, 0.08, 0.98] } },
  { t: 1.0,
    pelvis: [0.0, 0.78, 0.02], hip: [16, 60, 0], chest: [20, 70, 0], head: [5, 75, 0],
    feet: { l: { at: [0.30, 0.09, 0.22], knee: [0.8, 0.6, 0.7], rot: [0, 60, 0] }, r: { at: [-0.20, 0.09, -0.06], knee: [0.2, 0.6, 0.9], rot: [0, 50, 0] } },
    hands: { l: { at: [0, 0, 0], elbow: [0.46, 0.96, 0.05] }, r: { at: [0, 0, 0], elbow: [0.16, 0.98, 0.48] } },
    bat: { grip: [0.32, 1.14, 0.14], dir: [-0.15, 0.08, 0.98] } }
];

function runSeq(rig, seq, p, mirror, breath = 0, isBunt = false) {
  prepRig(rig);
  if (rig.mixer && rig.activeAction) { rig.mixer.stopAllAction(); rig.activeAction = null; rig.activeClipName = ''; }
  const P = sampleSeq(seq, p);
  if (breath) { P.pelvis[1] += Math.sin(breath * 2.2) * 0.006; P.chest[0] += Math.sin(breath * 2.2) * 1.2; }
  if (P.bat) {
    rememberBatHand(rig);
    const g = new THREE.Vector3(...P.bat.grip);
    const d = new THREE.Vector3(...P.bat.dir).normalize();
    P.hands.l.at = g.toArray();
    P.hands.r.at = g.clone().addScaledVector(d, isBunt ? 0.28 : 0.07).toArray();
  }
  applyPose(rig, P, mirror);
  if (P.bat && rig.batMesh) {
    const bat = rig.batMesh;
    if (bat.parent !== rig.root) rig.root.add(bat);
    const grip = v3(P.bat.grip, mirror);
    const dir = v3(P.bat.dir, mirror).normalize();
    const knobRoot = grip.clone().addScaledVector(dir, -0.058);
    bat.position.copy(knobRoot);
    bat.quaternion.setFromUnitVectors(UP, dir);
    const elbowHints = {
      l: v3(P.hands.l.elbow, mirror),
      r: v3(P.hands.r.elbow, mirror),
    };
    solveTwoHandBatGripIK(rig, knobRoot, dir, elbowHints, { mirror, bunt: isBunt });
  }
}

export function posePitchIK(rig, progress, mirror) { runSeq(rig, PITCH_SEQ, progress, mirror, 0, false); }
export function poseSwingIK(rig, progress, mirror, bunt) { runSeq(rig, bunt ? BUNT_SEQ : SWING_SEQ, progress, mirror, 0, Boolean(bunt)); }
export function poseStanceIK(rig, mirror, timeSec) { runSeq(rig, SWING_SEQ, 0, mirror, timeSec || 0, false); }
export function posePitcherSetIK(rig, mirror, timeSec) { runSeq(rig, PITCH_SEQ, 0, mirror, timeSec || 0); }
export function releaseIK(rig) {
  // 交還給 AnimationMixer（跑壘、慶祝等）：骨盆位置回原位、球棒回到手上
  if (!rig._pose) return;
  if (rig.bones.pelvis) rig.bones.pelvis.position.copy(rig.bindPelvisPos);
  restoreBatToHand(rig);
}
export { prepRig, aimBone, setRootQuat, solveLimb, orientHand, curlFingers, rememberBatHand };
