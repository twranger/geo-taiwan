import { solveTwoHandBatGripIK } from './bb3d-ik.js';
// bb3d-mocap.js — CMU Motion Capture (mocap.glb) 即時重定向、手腕角度限制、雙手握棒 IK 與支撐腳釘地 IK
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

const WRIST_PITCH_MAX = THREE.MathUtils.degToRad(70);
const WRIST_YAW_MAX = THREE.MathUtils.degToRad(30);
const WRIST_ROLL_MAX = THREE.MathUtils.degToRad(75);

let mocapClips = null;
let loadPromise = null;

function resolveMocapUrl() {
  if (typeof window !== 'undefined' && window.__BB_MODEL_URLS__ && window.__BB_MODEL_URLS__['mocap.glb']) {
    return window.__BB_MODEL_URLS__['mocap.glb'];
  }
  return new URL('./models/mocap.glb', import.meta.url).href;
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
const _qRootW = new THREE.Quaternion();
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _qW = new THREE.Quaternion();
const _qParentW = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _qBindInv = new THREE.Quaternion();
const _qRel = new THREE.Quaternion();
const _eWrist = new THREE.Euler(0, 0, 0, 'YXZ');
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vSpine = new THREE.Vector3();
const _vOut = new THREE.Vector3();
const _vH = new THREE.Vector3();
const _vK = new THREE.Vector3();
const _vF = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _qDelta = new THREE.Quaternion();
const _mBat = new THREE.Matrix4();
const _upY = new THREE.Vector3(0, 1, 0);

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
    out.set(out.x, -out.y, -out.z, out.w).normalize();
  }
  return out;
}

// 手腕角度安全限制（俯仰 pitch <= 70°、偏擺 yaw <= 30°），杜絕手腕翻轉或折斷
function clampWristQuat(handBone, bindLocalQ) {
  if (!handBone || !bindLocalQ) return;
  _qBindInv.copy(bindLocalQ).invert();
  _qRel.copy(_qBindInv).multiply(handBone.quaternion).normalize();
  _eWrist.setFromQuaternion(_qRel, 'YXZ');
  _eWrist.x = THREE.MathUtils.clamp(_eWrist.x, -WRIST_PITCH_MAX, WRIST_PITCH_MAX);
  _eWrist.z = THREE.MathUtils.clamp(_eWrist.z, -WRIST_YAW_MAX, WRIST_YAW_MAX);
  _eWrist.y = THREE.MathUtils.clamp(_eWrist.y, -WRIST_ROLL_MAX, WRIST_ROLL_MAX);
  _qRel.setFromEuler(_eWrist);
  handBone.quaternion.copy(bindLocalQ).multiply(_qRel).normalize();
  handBone.updateMatrixWorld(false);
}

// 兩骨解析臂／腿 IK：把末端關節拉向 targetWorld
function solveTwoBoneIK(upper, lower, end, targetWorld, maxAng = 0.35) {
  if (!upper || !lower || !end) return;
  upper.updateWorldMatrix(true, false);
  lower.updateWorldMatrix(true, false);
  end.updateWorldMatrix(true, false);
  upper.getWorldPosition(_vH);
  lower.getWorldPosition(_vK);
  end.getWorldPosition(_vF);

  const errDist = _vF.distanceTo(targetWorld);
  if (errDist < 0.004 || errDist > 0.55) return;

  _vA.subVectors(_vF, _vH).normalize();
  _vB.subVectors(targetWorld, _vH).normalize();
  const dot = Math.max(-1, Math.min(1, _vA.dot(_vB)));
  if (dot < 0.99995) {
    _vAxis.crossVectors(_vA, _vB);
    if (_vAxis.lengthSq() > 1e-8) {
      _vAxis.normalize();
      const ang = Math.min(maxAng, Math.acos(dot));
      _qDelta.setFromAxisAngle(_vAxis, ang);
      upper.parent.getWorldQuaternion(_qParentW);
      _qParentInv.copy(_qParentW).invert();
      upper.getWorldQuaternion(_qW);
      _qW.premultiply(_qDelta);
      upper.quaternion.copy(_qParentInv).multiply(_qW).normalize();
    }
  }
  upper.updateWorldMatrix(true, false);
  lower.updateWorldMatrix(true, false);
  end.updateWorldMatrix(true, false);
  upper.getWorldPosition(_vH);
  lower.getWorldPosition(_vK);
  end.getWorldPosition(_vF);
  const L1 = _vH.distanceTo(_vK);
  const L2 = _vK.distanceTo(_vF);
  const curD = Math.max(0.05, Math.min(L1 + L2 - 0.01, _vH.distanceTo(_vF)));
  const tgtD = Math.max(0.12, Math.min(L1 + L2 - 0.008, _vH.distanceTo(targetWorld)));
  const cosCur = Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - curD * curD) / (2 * L1 * L2)));
  const cosTgt = Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - tgtD * tgtD) / (2 * L1 * L2)));
  const dKnee = Math.acos(cosTgt) - Math.acos(cosCur);
  if (Math.abs(dKnee) > 0.004 && Math.abs(dKnee) < 0.55) {
    _vA.subVectors(_vK, _vH).normalize();
    _vB.subVectors(_vF, _vK).normalize();
    _vAxis.crossVectors(_vA, _vB);
    if (_vAxis.lengthSq() > 1e-6) {
      _vAxis.normalize();
      _qDelta.setFromAxisAngle(_vAxis, -dKnee * 0.85);
      lower.parent.getWorldQuaternion(_qParentW);
      _qParentInv.copy(_qParentW).invert();
      lower.getWorldQuaternion(_qW);
      _qW.premultiply(_qDelta);
      lower.quaternion.copy(_qParentInv).multiply(_qW).normalize();
    }
  }
}

// 雙手握棒 IK 與防穿模：確保整個揮棒／短打過程雙手緊握握把，收棒繞到背後仍完整可見
function alignBatTwoHands(rig, mirror, progress) {
  const bat = rig.batMesh;
  if (!bat || !bat.visible) return;
  const bones = rig.bones;
  const botHand = mirror ? bones.hand_r : bones.hand_l;
  const topHand = mirror ? bones.hand_l : bones.hand_r;
  const topUpper = mirror ? bones.upperarm_l : bones.upperarm_r;
  const topLower = mirror ? bones.lowerarm_l : bones.lowerarm_r;
  if (!botHand || !topHand) return;

  rig.root.updateMatrixWorld(true);
  botHand.getWorldPosition(_vA);
  topHand.getWorldPosition(_vB);
  const handGap = _vA.distanceTo(_vB);

  // 若雙手距離超過握把寬度（> 0.14m），以兩骨 IK 把上手拉近至下手上方 0.10m
  if (handGap > 0.14 && topUpper && topLower) {
    _vC.subVectors(_vB, _vA);
    if (_vC.lengthSq() < 1e-5) _vC.set(0, 1, 0);
    _vC.normalize();
    _vOut.copy(_vA).addScaledVector(_vC, 0.105);
    solveTwoBoneIK(topUpper, topLower, topHand, _vOut, 0.65);
    rig.root.updateMatrixWorld(true);
    botHand.getWorldPosition(_vA);
    topHand.getWorldPosition(_vB);
  }

  const rootInv = _mBat.copy(rig.root.matrixWorld).invert();
  _vA.applyMatrix4(rootInv);
  _vB.applyMatrix4(rootInv);
  _vC.subVectors(_vB, _vA);
  if (_vC.lengthSq() < 0.0004) _vC.set(mirror ? -0.3 : 0.3, 0.85, 0.2);
  _vC.normalize();

  // 收棒（progress > 0.60）避免球棒穿入軀幹：確保棒頭向量往軀幹外側展開
  if (progress > 0.60 && bones.spine_02) {
    bones.spine_02.getWorldPosition(_vSpine);
    _vSpine.applyMatrix4(rootInv);
    _vOut.subVectors(_vA, _vSpine);
    if (_vOut.lengthSq() > 0.001) {
      _vOut.normalize();
      const inward = _vC.dot(_vOut);
      if (inward < 0.15) {
        _vC.addScaledVector(_vOut, 0.15 - inward).normalize();
      }
    }
  }

  if (bat.parent !== rig.root) rig.root.add(bat);
  bat.scale.setScalar(1);
  const knobRoot = _vA.clone().addScaledVector(_vC, -0.058);
  bat.position.copy(knobRoot);
  bat.quaternion.setFromUnitVectors(_upY, _vC);
  const elL = bones.lowerarm_l ? bones.lowerarm_l.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInv) : new THREE.Vector3(0.28, 1.1, 0.15);
  const elR = bones.lowerarm_r ? bones.lowerarm_r.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInv) : new THREE.Vector3(-0.28, 1.1, 0.15);
  solveTwoHandBatGripIK(rig, knobRoot, _vC.clone(), { l: elL, r: elR }, { mirror });
}

export function applyMocapPose(rig, clipName, progress, mirror = false, opts = {}) {
  if (!rig || !rig.isCC0 || !mocapClips) return false;
  const clip = mocapClips[clipName];
  if (!clip) return false;

  if (rig.activeAction) {
    rig.activeAction.stop();
    rig.activeAction = null;
    rig.activeClipName = '';
  }

  const { bones, bindWorldQuats, bindQuats, bindPelvisPos } = rig;
  if (!bones || !bindWorldQuats) return false;

  const { i0, i1, alpha } = sampleFrameIndex(clip.times, progress);

  if (bones.pelvis && clip.pelvisPos) {
    const p0 = i0 * 3, p1 = i1 * 3;
    const dx = THREE.MathUtils.lerp(clip.pelvisPos[p0], clip.pelvisPos[p1], alpha) * (mirror ? -1 : 1);
    const dy = THREE.MathUtils.lerp(clip.pelvisPos[p0 + 1], clip.pelvisPos[p1 + 1], alpha);
    const dz = THREE.MathUtils.lerp(clip.pelvisPos[p0 + 2], clip.pelvisPos[p1 + 2], alpha);
    const base = bindPelvisPos || new THREE.Vector3(0, 0.94, 0);
    bones.pelvis.position.set(base.x + dx, dy, base.z + dz);
  }

  rig.root.updateMatrixWorld(true);
  const rootWorldQ = rig.root.getWorldQuaternion(_qRootW);
  for (const ueName of BONE_ORDER) {
    const bone = bones[ueName];
    if (!bone) continue;
    const srcName = mirror ? (MIRROR_MAP[ueName] || ueName) : ueName;
    const qTrack = clip.bones[srcName];
    const bindWQ = bindWorldQuats[ueName];
    if (!qTrack || !bindWQ) continue;

    sampleQuat(qTrack, i0, i1, alpha, _qW, mirror);
    _qW.premultiply(rootWorldQ).multiply(bindWQ).normalize();
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(_qParentW);
    _qParentInv.copy(_qParentW).invert();
    bone.quaternion.copy(_qParentInv).multiply(_qW).normalize();
    if ((ueName === 'hand_l' || ueName === 'hand_r') && bindQuats && bindQuats[ueName]) {
      clampWristQuat(bone, bindQuats[ueName]);
    } else {
      bone.updateMatrixWorld(false);
    }
  }

  rig.root.updateMatrixWorld(true);
  const fl = bones.foot_l, fr = bones.foot_r;
  if (fl && fr && bones.pelvis) {
    const rootY = rig.root.position.y;
    if (rig.model) rig.model.position.set(0, 0, 0);
    rig.root.updateMatrixWorld(true);
    fl.getWorldPosition(_vA);
    fr.getWorldPosition(_vB);
    const minY = Math.min(_vA.y, _vB.y) - rootY;
    if (rig.model && clipName !== 'dive') {
      rig.model.position.y = 0.055 - minY;
      rig.root.updateMatrixWorld(true);
      fl.getWorldPosition(_vA);
      fr.getWorldPosition(_vB);
    }
    const pin = rig._footPin || (rig._footPin = { clip: '', lastP: -1, l: null, r: null });
    if (pin.clip !== clipName || progress < pin.lastP - 0.15) {
      pin.clip = clipName; pin.l = null; pin.r = null;
    }
    pin.lastP = progress;
    const lGrounded = (_vA.y - rootY) <= 0.12;
    const rGrounded = (_vB.y - rootY) <= 0.12;
    const pivotKey = mirror ? 'l' : 'r';
    const anchorSide = (pivotKey === 'l' ? lGrounded : rGrounded) ? pivotKey : null;
    if (anchorSide && rig.model && clipName !== 'dive' && clipName !== 'run') {
      const curFoot = anchorSide === 'l' ? _vA : _vB;
      if (!pin[anchorSide]) pin[anchorSide] = curFoot.clone();
      const dxW = pin[anchorSide].x - curFoot.x;
      const dzW = pin[anchorSide].z - curFoot.z;
      const ry = rig.root.rotation.y || 0;
      const c = Math.cos(ry), s = Math.sin(ry);
      rig.model.position.x = dxW * c - dzW * s;
      rig.model.position.z = dxW * s + dzW * c;
      rig.root.updateMatrixWorld(true);
      fl.getWorldPosition(_vA);
      fr.getWorldPosition(_vB);
    }
    if (lGrounded && anchorSide !== 'l') {
      if (!pin.l) pin.l = _vA.clone();
      pin.l.y = rootY + 0.055;
      solveTwoBoneIK(bones.thigh_l, bones.calf_l, fl, pin.l, 0.32);
    } else if (!lGrounded) {
      pin.l = null;
    }
    if (rGrounded && anchorSide !== 'r') {
      if (!pin.r) pin.r = _vB.clone();
      pin.r.y = rootY + 0.055;
      solveTwoBoneIK(bones.thigh_r, bones.calf_r, fr, pin.r, 0.32);
    } else if (!rGrounded) {
      pin.r = null;
    }
  }

  if (opts.withBat || clipName === 'swing' || clipName === 'bunt') {
    alignBatTwoHands(rig, mirror, progress);
  }
  return true;
}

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
