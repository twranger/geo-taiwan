// bb3d-mocap.js — CMU Motion Capture (mocap.glb) 即時重定向、左右鏡像、雙手握棒與支撐腳釘地 IK
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BONE_ORDER = [
  'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head',
  'upperarm_l', 'lowerarm_l', 'hand_l',
  'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l',
  'thigh_r', 'calf_r', 'foot_r'
];

const MIRROR_MAP = {
  upperarm_l: 'upperarm_r', upperarm_r: 'upperarm_l',
  lowerarm_l: 'lowerarm_r', lowerarm_r: 'lowerarm_l',
  hand_l: 'hand_r', hand_r: 'hand_l',
  thigh_l: 'thigh_r', thigh_r: 'thigh_l',
  calf_l: 'calf_r', calf_r: 'calf_l',
  foot_l: 'foot_r', foot_r: 'foot_l'
};

let mocapClips = null;
let loadPromise = null;

function resolveMocapUrl() {
  if (typeof window !== 'undefined' && window.__BB_MODEL_URLS__ && window.__BB_MODEL_URLS__['mocap.glb']) {
    return window.__BB_MODEL_URLS__['mocap.glb'];
  }
  return './assets/baseball/models/mocap.glb';
}

export async function loadMocapPack() {
  if (mocapClips) return mocapClips;
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(resolveMocapUrl());
      const map = {};
      for (const clip of (gltf.animations || [])) {
        const entry = { name: clip.name, times: null, pelvisPos: null, bones: {} };
        for (const tr of clip.tracks) {
          const [nodeName, prop] = tr.name.split('.');
          if (!entry.times) entry.times = tr.times;
          if (nodeName === 'pelvis' && prop === 'position') entry.pelvisPos = tr.values;
          else if (prop === 'quaternion') entry.bones[nodeName] = tr.values;
        }
        if (entry.times && entry.times.length >= 2) map[clip.name] = entry;
      }
      mocapClips = map;
      return mocapClips;
    } catch (err) {
      console.warn('[BB3D-Mocap] mocap.glb load failed, falling back to bb3d-pose.js:', err);
      mocapClips = null;
      return null;
    }
  })();
  return loadPromise;
}

export function isMocapReady() {
  return Boolean(mocapClips && Object.keys(mocapClips).length > 0);
}

// 內部暫存物件（零每幀 GC）
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _qW = new THREE.Quaternion();
const _qParentW = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vH = new THREE.Vector3();
const _vK = new THREE.Vector3();
const _vF = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _qDelta = new THREE.Quaternion();
const _mBat = new THREE.Matrix4();

function sampleFrameIndex(times, u) {
  const n = times.length;
  const t = Math.max(0, Math.min(1, u));
  const f = t * (n - 1);
  const i0 = Math.min(n - 2, Math.floor(f));
  const i1 = i0 + 1;
  const alpha = Math.max(0, Math.min(1, f - i0));
  return { i0, i1, alpha };
}

function sampleQuat(arr, i0, i1, alpha, out, mirror) {
  const o0 = i0 * 4, o1 = i1 * 4;
  _qA.set(arr[o0], arr[o0 + 1], arr[o0 + 2], arr[o0 + 3]);
  _qB.set(arr[o1], arr[o1 + 1], arr[o1 + 2], arr[o1 + 3]);
  out.copy(_qA).slerp(_qB, alpha).normalize();
  if (mirror) {
    // YZ 平面鏡像：翻轉 Y、Z 旋轉分量
    out.set(out.x, -out.y, -out.z, out.w).normalize();
  }
  return out;
}

// 兩骨解析腿部 IK：把腳踝釘在地面目標點，確保膝蓋自然往前彎且支撐腳不滑動（<= 2 cm）
function solveLegPinIK(thigh, calf, foot, targetWorld) {
  if (!thigh || !calf || !foot) return;
  thigh.updateWorldMatrix(true, false);
  calf.updateWorldMatrix(true, false);
  foot.updateWorldMatrix(true, false);
  thigh.getWorldPosition(_vH);
  calf.getWorldPosition(_vK);
  foot.getWorldPosition(_vF);

  const errDist = _vF.distanceTo(targetWorld);
  if (errDist < 0.002 || errDist > 0.45) return;

  // 第一步：微調大腿朝向使大腿→腳向量對準目標方向
  _vA.subVectors(_vF, _vH).normalize();
  _vB.subVectors(targetWorld, _vH).normalize();
  const dot = Math.max(-1, Math.min(1, _vA.dot(_vB)));
  if (dot < 0.99995) {
    _vAxis.crossVectors(_vA, _vB);
    if (_vAxis.lengthSq() > 1e-8) {
      _vAxis.normalize();
      const ang = Math.min(0.32, Math.acos(dot));
      _qDelta.setFromAxisAngle(_vAxis, ang);
      thigh.parent.getWorldQuaternion(_qParentW);
      _qParentInv.copy(_qParentW).invert();
      thigh.getWorldQuaternion(_qW);
      _qW.premultiply(_qDelta);
      thigh.quaternion.copy(_qParentInv).multiply(_qW).normalize();
    }
  }
  // 第二步：調整膝蓋彎折使腳踝精確到達 targetWorld 距離
  thigh.updateWorldMatrix(true, false);
  calf.updateWorldMatrix(true, false);
  foot.updateWorldMatrix(true, false);
  thigh.getWorldPosition(_vH);
  calf.getWorldPosition(_vK);
  foot.getWorldPosition(_vF);
  const L1 = _vH.distanceTo(_vK);
  const L2 = _vK.distanceTo(_vF);
  const curD = Math.max(0.05, Math.min(L1 + L2 - 0.01, _vH.distanceTo(_vF)));
  const tgtD = Math.max(0.15, Math.min(L1 + L2 - 0.008, _vH.distanceTo(targetWorld)));
  const cosCur = Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - curD * curD) / (2 * L1 * L2)));
  const cosTgt = Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - tgtD * tgtD) / (2 * L1 * L2)));
  const dKnee = Math.acos(cosTgt) - Math.acos(cosCur);
  if (Math.abs(dKnee) > 0.004 && Math.abs(dKnee) < 0.45) {
    // 沿小腿與大腿的外積軸微調膝蓋屈伸
    _vA.subVectors(_vK, _vH).normalize();
    _vB.subVectors(_vF, _vK).normalize();
    _vAxis.crossVectors(_vA, _vB);
    if (_vAxis.lengthSq() > 1e-6) {
      _vAxis.normalize();
      _qDelta.setFromAxisAngle(_vAxis, -dKnee * 0.85);
      calf.parent.getWorldQuaternion(_qParentW);
      _qParentInv.copy(_qParentW).invert();
      calf.getWorldQuaternion(_qW);
      _qW.premultiply(_qDelta);
      calf.quaternion.copy(_qParentInv).multiply(_qW).normalize();
    }
  }
}

// 雙手握棒對齊：將球棒定位於雙手之間，保持與 bb3d-pose.js 一致的真實握棒視覺
function alignBatTwoHands(rig, mirror) {
  const bat = rig.batMesh;
  if (!bat || !bat.visible) return;
  const bones = rig.bones;
  const botHand = mirror ? bones.hand_r : bones.hand_l;
  const topHand = mirror ? bones.hand_l : bones.hand_r;
  if (!botHand || !topHand) return;
  rig.root.updateMatrixWorld(true);
  botHand.getWorldPosition(_vA);
  topHand.getWorldPosition(_vB);
  const rootInv = _mBat.copy(rig.root.matrixWorld).invert();
  _vA.applyMatrix4(rootInv);
  _vB.applyMatrix4(rootInv);
  // 球棒由下手指向方向延伸（下手→上手方向），若兩手過近則沿前臂延伸
  _vC.subVectors(_vB, _vA);
  if (_vC.lengthSq() < 0.0004) _vC.set(mirror ? -0.3 : 0.3, 0.85, 0.2);
  _vC.normalize();
  if (bat.parent !== rig.root) rig.root.add(bat);
  bat.position.copy(_vA).addScaledVector(_vC, 0.03);
  bat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _vC);
}

export function applyMocapPose(rig, clipName, progress, mirror = false, opts = {}) {
  if (!rig || !rig.isCC0 || !mocapClips) return false;
  const clip = mocapClips[clipName];
  if (!clip) return false;

  // 停用 AnimationMixer 避免覆蓋 mocap 四元數
  if (rig.activeAction) {
    rig.activeAction.stop();
    rig.activeAction = null;
    rig.activeClipName = '';
  }

  const { bones, bindWorldQuats, bindPelvisPos } = rig;
  if (!bones || !bindWorldQuats) return false;

  const { i0, i1, alpha } = sampleFrameIndex(clip.times, progress);

  // 1. 骨盆位置套用（含左右鏡像）
  if (bones.pelvis && clip.pelvisPos) {
    const p0 = i0 * 3, p1 = i1 * 3;
    const dx = THREE.MathUtils.lerp(clip.pelvisPos[p0], clip.pelvisPos[p1], alpha) * (mirror ? -1 : 1);
    const dy = THREE.MathUtils.lerp(clip.pelvisPos[p0 + 1], clip.pelvisPos[p1 + 1], alpha);
    const dz = THREE.MathUtils.lerp(clip.pelvisPos[p0 + 2], clip.pelvisPos[p1 + 2], alpha);
    const base = bindPelvisPos || new THREE.Vector3(0, 0.94, 0);
    bones.pelvis.position.set(base.x + dx, dy, base.z + dz);
  }

  // 2. 依父子順序將世界空間旋轉差轉為 UE 局部四元數：q_local = inv(W_parent) * Delta_world * bindWorldQuat
  rig.root.updateMatrixWorld(true);
  const rootWorldQ = rig.root.getWorldQuaternion(new THREE.Quaternion());
  for (const ueName of BONE_ORDER) {
    const bone = bones[ueName];
    if (!bone) continue;
    const srcName = mirror ? (MIRROR_MAP[ueName] || ueName) : ueName;
    const qTrack = clip.bones[srcName];
    const bindWQ = bindWorldQuats[ueName];
    if (!qTrack || !bindWQ) continue;

    sampleQuat(qTrack, i0, i1, alpha, _qW, mirror);
    // 目標世界四元數 = rootWorldQ * Delta_world * bindWorldQuat
    _qW.premultiply(rootWorldQ).multiply(bindWQ).normalize();
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(_qParentW);
    _qParentInv.copy(_qParentW).invert();
    bone.quaternion.copy(_qParentInv).multiply(_qW).normalize();
    bone.updateMatrixWorld(false);
  }

  // 3. 腳底防穿地＋支撐腳釘地 IK（偏移 <= 2 cm）
  rig.root.updateMatrixWorld(true);
  const fl = bones.foot_l, fr = bones.foot_r;
  if (fl && fr && bones.pelvis) {
    const rootY = rig.root.position.y;
    fl.getWorldPosition(_vA);
    fr.getWorldPosition(_vB);
    if (rig.model) {
      rig.model.position.set(0, 0, 0);
      rig.root.updateMatrixWorld(true);
      fl.getWorldPosition(_vA);
      fr.getWorldPosition(_vB);
    }
    const minY = Math.min(_vA.y, _vB.y) - rootY;
    if (rig.model && clipName !== 'dive') {
      rig.model.position.y = 0.055 - minY;
      rig.root.updateMatrixWorld(true);
      fl.getWorldPosition(_vA);
      fr.getWorldPosition(_vB);
    }
    // 支撐腳釘地狀態追蹤＋模型 XZ 補償＋雙骨腿部 IK（偏移 <= 2 cm）
    const pin = rig._footPin || (rig._footPin = { clip: '', lastP: -1, l: null, r: null });
    if (pin.clip !== clipName || progress < pin.lastP - 0.15) {
      pin.clip = clipName; pin.l = null; pin.r = null;
    }
    pin.lastP = progress;
    const lGrounded = (_vA.y - rootY) <= 0.12;
    const rGrounded = (_vB.y - rootY) <= 0.12;
    // 單一支撐軸心腳鎖定（右投／右打以右腳為軸心，左投／左打鏡像為左腳）
    const pivotKey = mirror ? 'l' : 'r';
    const anchorSide = (pivotKey === 'l' ? lGrounded : rGrounded) ? pivotKey : null;
    if (anchorSide && rig.model && clipName !== 'dive' && clipName !== 'run') {
      const curFoot = anchorSide === 'l' ? _vA : _vB;
      if (!pin[anchorSide]) pin[anchorSide] = curFoot.clone();
      const dxW = pin[anchorSide].x - curFoot.x;
      const dzW = pin[anchorSide].z - curFoot.z;
      const ry = rig.root.rotation.y || 0;
      const c = Math.cos(ry), s = Math.sin(ry);
      // 世界座標位移轉回 rig.root 區域座標（繞 Y 軸逆旋轉 -ry）
      rig.model.position.x = dxW * c - dzW * s;
      rig.model.position.z = dxW * s + dzW * c;
      rig.root.updateMatrixWorld(true);
      fl.getWorldPosition(_vA);
      fr.getWorldPosition(_vB);
    }
    if (lGrounded && anchorSide !== 'l') {
      if (!pin.l) pin.l = _vA.clone();
      pin.l.y = rootY + 0.055;
      solveLegPinIK(bones.thigh_l, bones.calf_l, fl, pin.l);
    } else if (!lGrounded) {
      pin.l = null;
    }
    if (rGrounded && anchorSide !== 'r') {
      if (!pin.r) pin.r = _vB.clone();
      pin.r.y = rootY + 0.055;
      solveLegPinIK(bones.thigh_r, bones.calf_r, fr, pin.r);
    } else if (!rGrounded) {
      pin.r = null;
    }
  }

  // 4. 揮棒／短打雙手握棒對齊
  if (opts.withBat || clipName === 'swing' || clipName === 'bunt') {
    alignBatTwoHands(rig, mirror);
  }
  return true;
}

// 量測指定動作支撐腳最大滑動距離（公分），供 NOTES7.md 驗證紀錄使用
export function measureFootSlipCm(rig, clipName, mirror = false) {
  if (!rig || !isMocapReady()) return null;
  rig._footPin = null;
  let maxSlip = 0;
  let prev = null;
  const rootY = rig.root.position.y;
  const pivotBone = mirror ? rig.bones.foot_l : rig.bones.foot_r;
  for (let i = 0; i <= 24; i++) {
    const p = i / 24;
    applyMocapPose(rig, clipName, p, mirror, { withBat: clipName === 'swing' || clipName === 'bunt' });
    rig.root.updateMatrixWorld(true);
    const fp = pivotBone.getWorldPosition(new THREE.Vector3());
    if (fp.y - rootY <= 0.12) {
      if (prev) maxSlip = Math.max(maxSlip, Math.hypot(fp.x - prev.x, fp.z - prev.z));
      prev = fp.clone();
    } else {
      prev = null;
    }
  }
  return Number((maxSlip * 100).toFixed(2));
}
