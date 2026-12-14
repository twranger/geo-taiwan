// bb3d-model-anim.js — 角色空間四元數關鍵幀動畫系統（零翻跟斗、左右手精準鏡像）＋ CC0 AnimationMixer ＋ 雙骨手套 IK
import * as THREE from 'three';
import { prepRig, aimBone, curlFingers, posePitchIK, poseSwingIK, poseStanceIK, posePitcherSetIK, releaseIK } from './bb3d-pose.js';
import { applyMocapPose, isMocapReady } from './bb3d-mocap.js';
import { applyObmPitch, applyObmSwing, applyObmStance } from './bb3d-obm.js';
import { solveInfieldGrounderIK, solveFirstBaseStretchIK } from './bb3d-ik.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vT = new THREE.Vector3();
const _dir1 = new THREE.Vector3();
const _dir2 = new THREE.Vector3();
const _qDelta = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _qChar = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _qTmpA = new THREE.Quaternion();
const _qTmpB = new THREE.Quaternion();

const POSE_BONES = [
  'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head',
  'upperarm_l', 'lowerarm_l', 'hand_l',
  'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l',
  'thigh_r', 'calf_r', 'foot_r'
];

// ===== 1. CC0 AnimationMixer 播放與切換 =====
export function playClip(rig, clipName, opts = {}) {
  if (!rig || !rig.isCC0 || !rig.mixer || !rig.clips) return;
  releaseIK(rig);
  const clip = rig.clips[clipName] || rig.clips.Idle_Loop;
  if (!clip) return;
  const fade = opts.fade ?? 0.16;
  const speed = opts.speed ?? 1.0;
  const loop = opts.loop !== false;

  if (rig.activeClipName === clipName && rig.activeAction) {
    rig.activeAction.timeScale = speed;
    return;
  }
  const next = rig.mixer.clipAction(clip);
  next.reset();
  next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  next.clampWhenFinished = !loop;
  next.timeScale = speed;
  next.play();
  if (rig.activeAction && rig.activeAction !== next) {
    rig.activeAction.crossFadeTo(next, fade, true);
  }
  if (rig.bones && rig.bones.pelvis && rig.bindPelvisPos) {
    rig.bones.pelvis.position.copy(rig.bindPelvisPos);
  }
  rig.activeAction = next;
  rig.activeClipName = clipName;
}

export function stepRigMixer(rig, dt) {
  if (!rig || !rig.isCC0 || !rig.mixer) return;
  rig.mixer.update(Math.min(0.05, Math.max(0.001, dt || 0.016)));
}

// 停止所有 mixer 動畫，讓關鍵幀系統完全接管整副骨架（杜絕與 OverhandThrow 疊加造成翻跟斗）
function stopMixerForKeyframe(rig) {
  if (rig.mixer && rig.activeAction) {
    rig.mixer.stopAllAction();
    rig.activeAction = null;
    rig.activeClipName = '';
  }
}

// 恢復標準 T-pose（供模型四角度檢驗使用）
export function setTPose(rig) {
  if (!rig || !rig.isCC0 || !rig.bindQuats) return;
  stopMixerForKeyframe(rig);
  for (const [bName, b] of Object.entries(rig.bones)) {
    if (rig.bindQuats[bName]) b.quaternion.copy(rig.bindQuats[bName]);
  }
  if (rig.bones.pelvis && rig.bindPelvisPos) {
    rig.bones.pelvis.position.copy(rig.bindPelvisPos);
  }
}

// ===== 2. 角色空間四元數關鍵幀核心 =====
// 座標約定（角色面向 +Z、頭頂 +Y、左手 +X）：
// rx > 0：前傾（脊椎）或膝蓋向後彎（小腿）；rx < 0：抬腿向前（大腿）或後仰（脊椎）
// ry > 0：向左轉（逆時針俯視）；ry < 0：向右轉
// rz > 0：向右側傾 / 右臂向下垂；rz < 0：向左側傾 / 左臂向下垂
function charRotToLocalQuat(rig, boneName, rx, ry, rz, outQuat) {
  const bq = rig.bindQuats && rig.bindQuats[boneName];
  const bwq = rig.bindWorldQuats && rig.bindWorldQuats[boneName];
  const bwqInv = rig.bindWorldQuatInvs && rig.bindWorldQuatInvs[boneName];
  if (!bq || !bwq || !bwqInv) return outQuat.identity();
  _euler.set(rx || 0, ry || 0, rz || 0, 'YXZ');
  _qChar.setFromEuler(_euler);
  // q_local = bindQuat * inv(bindWorldQuat) * Q_char * bindWorldQuat
  outQuat.copy(bq).multiply(bwqInv).multiply(_qChar).multiply(bwq);
  return outQuat;
}

// 左右手鏡像轉換（自動對調 _l / _r 並反轉 ry, rz）
function lookupPoseEntry(pose, boneName, mirror) {
  if (!mirror) return pose[boneName] || [0, 0, 0];
  let srcName = boneName;
  if (boneName.endsWith('_l')) srcName = boneName.slice(0, -2) + '_r';
  else if (boneName.endsWith('_r')) srcName = boneName.slice(0, -2) + '_l';
  const v = pose[srcName];
  if (!v) return [0, 0, 0];
  return [v[0], -v[1], -v[2]];
}

// 在關鍵幀陣列 [{ t, pelvisOffset?: [x,y,z], bones: { name: [rx,ry,rz] } }] 之間以四元數 slerp 平滑內插
function applyKeyframeSequence(rig, keyframes, progress, mirror = false) {
  if (!rig || !rig.isCC0 || !rig.bindQuats) return;
  releaseIK(rig);
  stopMixerForKeyframe(rig);
  const p = clamp(progress, 0, 1);
  let k0 = keyframes[0], k1 = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (p >= keyframes[i].t && p <= keyframes[i + 1].t) {
      k0 = keyframes[i];
      k1 = keyframes[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, k1.t - k0.t);
  const a = smooth(clamp((p - k0.t) / span, 0, 1));

  for (const bName of POSE_BONES) {
    const bone = rig.bones[bName];
    if (!bone) continue;
    const e0 = lookupPoseEntry(k0.bones, bName, mirror);
    const e1 = lookupPoseEntry(k1.bones, bName, mirror);
    charRotToLocalQuat(rig, bName, e0[0], e0[1], e0[2], _qTmpA);
    charRotToLocalQuat(rig, bName, e1[0], e1[1], e1[2], _qTmpB);
    bone.quaternion.copy(_qTmpA).slerp(_qTmpB, a);
  }

  if (rig.bones.pelvis && rig.bindPelvisPos) {
    const o0 = k0.pelvisOffset || [0, 0, 0];
    const o1 = k1.pelvisOffset || [0, 0, 0];
    const sx = mirror ? -1 : 1;
    // 將角色空間位移（+Y 向上、+Z 向前）正確轉換到 pelvis.parent 局部座標，避免滑壘／撲接飛到半空
    const pel = rig.bones.pelvis;
    pel.position.copy(rig.bindPelvisPos);
    rig.root.updateMatrixWorld(true);
    const ox = lerp(o0[0], o1[0], a) * sx;
    const oy = lerp(o0[1], o1[1], a);
    const oz = lerp(o0[2], o1[2], a);
    if (pel.parent) {
      const mToParent = new THREE.Matrix4().copy(pel.parent.matrixWorld).invert().multiply(rig.root.matrixWorld);
      const bindRootPos = pel.getWorldPosition(new THREE.Vector3()).applyMatrix4(
        new THREE.Matrix4().copy(rig.root.matrixWorld).invert()
      );
      bindRootPos.x += ox;
      bindRootPos.y = Math.max(0.22, bindRootPos.y + oy);
      bindRootPos.z += oz;
      pel.position.copy(bindRootPos.applyMatrix4(mToParent));
    }
    rig.root.updateMatrixWorld(true);
  }
}

// 讓站立／蹲姿／守備動作的最低腳踝貼齊地面，杜絕雙腳陷進紅土
function groundRigFeet(rig, targetFootY = 0.085) {
  if (!rig || !rig.bones || !rig.bones.pelvis || !rig.bones.foot_l || !rig.bones.foot_r) return;
  rig.root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
  const yl = rig.bones.foot_l.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot).y;
  const yr = rig.bones.foot_r.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot).y;
  let lowY = Math.min(yl, yr);
  // 若骨架含腳尖球骨（ball_l/ball_r），一併避免腳尖插進草地
  if (rig.bones.ball_l && rig.bones.ball_r) {
    const bl = rig.bones.ball_l.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot).y;
    const br = rig.bones.ball_r.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot).y;
    lowY = Math.min(lowY, Math.min(bl, br) + 0.055);
  }
  const dy = targetFootY - lowY;
  if (Math.abs(dy) < 0.002 || Math.abs(dy) > 1.6) return;
  const pel = rig.bones.pelvis;
  if (!pel.parent) return;
  const pelRoot = pel.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot);
  pelRoot.y += dy;
  const mToParent = new THREE.Matrix4().copy(pel.parent.matrixWorld).invert().multiply(rig.root.matrixWorld);
  pel.position.copy(pelRoot.applyMatrix4(mToParent));
  rig.root.updateMatrixWorld(true);
}

// ===== 3. 投球 6 關鍵姿勢（右投基準，左投自動左右鏡像）=====
// 1.準備 -> 2.抬腿 -> 3.跨步拉臂 -> 4.出手 -> 5.跟隨 -> 6.守備準備
const PITCH_KEYFRAMES = [
  { // 1. 準備：站立投手板、手套與投球手合於胸前
    t: 0.0, pelvisOffset: [0, 0, 0],
    bones: {
      pelvis: [0.05, 0, 0], spine_01: [0.04, 0, 0], spine_02: [0.04, 0, 0], Head: [-0.04, 0, 0],
      upperarm_r: [0.42, 0.35, 1.05], lowerarm_r: [0.95, 0.75, 0.2],
      upperarm_l: [0.45, -0.35, -1.05], lowerarm_l: [0.95, -0.75, -0.2],
      thigh_l: [-0.06, 0, 0.04], calf_l: [0.10, 0, 0],
      thigh_r: [-0.06, 0, -0.04], calf_r: [0.10, 0, 0]
    }
  },
  { // 2. 抬腿：前腳（左腿）膝蓋高抬至腰部，身體側對本壘，頭仍看本壘
    t: 0.24, pelvisOffset: [0, 0.02, 0],
    bones: {
      pelvis: [0.04, -0.95, 0], spine_01: [0.04, -0.15, -0.05], spine_02: [0.02, -0.10, 0],
      Head: [-0.04, 1.05, 0],
      upperarm_r: [0.45, 0.30, 1.08], lowerarm_r: [0.90, 0.70, 0.15],
      upperarm_l: [0.48, -0.30, -1.08], lowerarm_l: [0.90, -0.70, -0.15],
      thigh_l: [-1.38, 0.12, -0.06], calf_l: [1.45, 0, 0], foot_l: [0.20, 0, 0],
      thigh_r: [-0.14, 0, 0], calf_r: [0.22, 0, 0]
    }
  },
  { // 3. 跨步拉臂：前腳往本壘邁開、投球手（右臂）往後上方蓄力、手套手前指本壘
    t: 0.48, pelvisOffset: [0, -0.14, 0.22],
    bones: {
      pelvis: [0.08, -0.75, 0.06], spine_01: [0.05, -0.25, -0.08], spine_02: [0.04, -0.20, -0.06],
      Head: [-0.05, 1.05, 0.05],
      upperarm_r: [-0.45, -0.65, -0.22], lowerarm_r: [-0.95, -0.20, 0.35],
      upperarm_l: [0.15, 0.35, -0.25], lowerarm_l: [0.35, -0.35, 0],
      thigh_l: [-0.62, 0.45, -0.18], calf_l: [0.55, 0, 0],
      thigh_r: [0.42, -0.20, 0.12], calf_r: [0.35, 0, 0]
    }
  },
  { // 4. 出手：髖肩轉正面向本壘，右臂從頭斜上方高速前揮放球
    t: 0.68, pelvisOffset: [0, -0.12, 0.34],
    bones: {
      pelvis: [0.12, 0.18, 0.04], spine_01: [0.14, 0.22, -0.10], spine_02: [0.14, 0.20, -0.12],
      Head: [-0.18, -0.45, 0.12],
      upperarm_r: [-1.15, 0.25, -0.38], lowerarm_r: [-0.25, 0.10, 0.12],
      upperarm_l: [0.55, 0.45, -0.85], lowerarm_l: [0.95, -0.65, -0.15],
      thigh_l: [-0.52, -0.12, 0.04], calf_l: [0.42, 0, 0],
      thigh_r: [0.55, 0.15, -0.08], calf_r: [0.48, 0, 0]
    }
  },
  { // 5. 跟隨：右臂甩至左膝外側，上身前傾、右腳離地帶起
    t: 0.84, pelvisOffset: [0, -0.16, 0.40],
    bones: {
      pelvis: [0.22, 0.45, 0.06], spine_01: [0.24, 0.30, 0.08], spine_02: [0.22, 0.25, 0.06],
      Head: [-0.42, -0.78, -0.08],
      upperarm_r: [1.05, 0.65, 0.72], lowerarm_r: [0.45, 0.35, 0.15],
      upperarm_l: [0.35, -0.35, -0.95], lowerarm_l: [0.85, -0.50, 0],
      thigh_l: [-0.58, -0.25, 0], calf_l: [0.52, 0, 0],
      thigh_r: [0.58, 0.20, -0.12], calf_r: [0.75, 0, 0]
    }
  },
  { // 6. 回到守備姿勢
    t: 1.0, pelvisOffset: [0, -0.08, 0.28],
    bones: {
      pelvis: [0.14, 0, 0], spine_01: [0.12, 0, 0], spine_02: [0.10, 0, 0], Head: [-0.22, 0, 0],
      upperarm_r: [0.45, 0.25, 1.02], lowerarm_r: [0.82, 0.45, 0.1],
      upperarm_l: [0.48, -0.25, -1.02], lowerarm_l: [0.85, -0.45, -0.1],
      thigh_l: [-0.28, 0.06, -0.08], calf_l: [0.42, 0, 0],
      thigh_r: [-0.28, -0.06, 0.08], calf_r: [0.42, 0, 0]
    }
  }
];

// ===== 4. 揮棒 5 關鍵姿勢（右打基準，左打自動鏡像）=====
const SWING_KEYFRAMES = [
  { // 預備站姿（雙手舉棒於後肩上方）
    t: 0.0, pelvisOffset: [0, -0.06, 0],
    bones: {
      pelvis: [0.10, -0.12, 0], spine_01: [0.08, -0.14, 0], spine_02: [0.08, -0.12, 0],
      Head: [-0.08, 0.35, 0],
      upperarm_r: [0.15, -0.55, 0.48], lowerarm_r: [1.10, 0.35, 0.25],
      upperarm_l: [0.55, -0.78, -0.52], lowerarm_l: [0.88, -0.55, -0.15],
      thigh_l: [-0.26, 0.10, -0.14], calf_l: [0.36, 0, 0],
      thigh_r: [-0.26, -0.10, 0.14], calf_r: [0.36, 0, 0]
    }
  },
  { // 蓄力微抬前腳
    t: 0.20, pelvisOffset: [-0.04, -0.04, 0],
    bones: {
      pelvis: [0.10, -0.28, 0], spine_01: [0.08, -0.24, -0.04], spine_02: [0.06, -0.22, 0],
      Head: [-0.06, 0.58, 0],
      upperarm_r: [0.05, -0.72, 0.38], lowerarm_r: [1.22, 0.40, 0.25],
      upperarm_l: [0.50, -0.92, -0.42], lowerarm_l: [0.95, -0.58, -0.12],
      thigh_l: [-0.45, 0.12, -0.10], calf_l: [0.58, 0, 0],
      thigh_r: [-0.30, -0.12, 0.12], calf_r: [0.42, 0, 0]
    }
  },
  { // 轉髖擊球瞬間（手臂延伸掃過好球帶）
    t: 0.46, pelvisOffset: [0.08, -0.09, 0.04],
    bones: {
      pelvis: [0.12, 0.35, 0], spine_01: [0.10, 0.26, 0.05], spine_02: [0.10, 0.22, 0.05],
      Head: [-0.10, -0.55, 0],
      upperarm_r: [0.72, 0.45, 0.65], lowerarm_r: [0.35, 0.25, 0.10],
      upperarm_l: [0.68, 0.55, -0.68], lowerarm_l: [0.40, -0.25, -0.10],
      thigh_l: [-0.24, -0.18, -0.12], calf_l: [0.28, 0, 0],
      thigh_r: [-0.34, 0.28, 0.14], calf_r: [0.48, 0, 0]
    }
  },
  { // 延伸收棒（高收尾）
    t: 0.78, pelvisOffset: [0.10, -0.07, 0.06],
    bones: {
      pelvis: [0.08, 0.65, 0], spine_01: [0.05, 0.35, 0.08], spine_02: [0.04, 0.28, 0.08],
      Head: [-0.14, -0.95, 0],
      upperarm_r: [0.15, 0.95, 0.32], lowerarm_r: [1.15, 0.45, 0.15],
      upperarm_l: [-0.25, 0.85, -0.35], lowerarm_l: [1.05, -0.35, -0.15],
      thigh_l: [-0.20, -0.22, -0.10], calf_l: [0.24, 0, 0],
      thigh_r: [-0.30, 0.42, 0.16], calf_r: [0.50, 0, 0]
    }
  },
  { // 回穩看球
    t: 1.0, pelvisOffset: [0.06, -0.05, 0.04],
    bones: {
      pelvis: [0.08, 0.45, 0], spine_01: [0.06, 0.20, 0.04], spine_02: [0.05, 0.15, 0],
      Head: [-0.12, -0.62, 0],
      upperarm_r: [0.35, 0.65, 0.55], lowerarm_r: [0.90, 0.40, 0.15],
      upperarm_l: [0.25, 0.55, -0.58], lowerarm_l: [0.85, -0.35, -0.10],
      thigh_l: [-0.22, -0.15, -0.10], calf_l: [0.28, 0, 0],
      thigh_r: [-0.26, 0.25, 0.12], calf_r: [0.38, 0, 0]
    }
  }
];

// ===== 5. 短打姿勢 =====
const BUNT_KEYFRAMES = [
  SWING_KEYFRAMES[0],
  {
    t: 0.45, pelvisOffset: [0, -0.14, 0.06],
    bones: {
      pelvis: [0.18, 0.32, 0], spine_01: [0.18, 0.18, 0], spine_02: [0.14, 0.12, 0], Head: [-0.22, -0.35, 0],
      upperarm_r: [0.78, 0.12, 0.72], lowerarm_r: [0.55, 0.40, 0.10],
      upperarm_l: [0.82, -0.15, -0.72], lowerarm_l: [0.58, -0.40, -0.10],
      thigh_l: [-0.45, -0.10, -0.12], calf_l: [0.68, 0, 0],
      thigh_r: [-0.45, 0.10, 0.12], calf_r: [0.68, 0, 0]
    }
  },
  {
    t: 1.0, pelvisOffset: [0, -0.14, 0.06],
    bones: {
      pelvis: [0.18, 0.32, 0], spine_01: [0.18, 0.18, 0], spine_02: [0.14, 0.12, 0], Head: [-0.22, -0.35, 0],
      upperarm_r: [0.78, 0.12, 0.72], lowerarm_r: [0.55, 0.40, 0.10],
      upperarm_l: [0.82, -0.15, -0.72], lowerarm_l: [0.58, -0.40, -0.10],
      thigh_l: [-0.45, -0.10, -0.12], calf_l: [0.68, 0, 0],
      thigh_r: [-0.45, 0.10, 0.12], calf_r: [0.68, 0, 0]
    }
  }
];

// ===== 6. 傳球（外野／內野長傳）4 關鍵姿勢 =====
const THROW_KEYFRAMES = [
  {
    t: 0.0, pelvisOffset: [0, -0.08, 0],
    bones: {
      pelvis: [0.10, -0.65, 0], spine_01: [0.06, -0.22, -0.05], Head: [-0.06, 0.78, 0],
      upperarm_r: [-0.35, -0.60, -0.15], lowerarm_r: [-0.85, -0.20, 0.30],
      upperarm_l: [0.25, 0.35, -0.30], lowerarm_l: [0.40, -0.30, 0],
      thigh_l: [-0.42, 0.30, -0.12], calf_l: [0.46, 0, 0],
      thigh_r: [0.28, -0.18, 0.10], calf_r: [0.34, 0, 0]
    }
  },
  {
    t: 0.42, pelvisOffset: [0, -0.10, 0.18],
    bones: {
      pelvis: [0.12, 0.12, 0], spine_01: [0.14, 0.22, -0.08], Head: [-0.14, -0.30, 0.06],
      upperarm_r: [-1.18, 0.22, -0.35], lowerarm_r: [-0.22, 0.10, 0.10],
      upperarm_l: [0.50, 0.40, -0.88], lowerarm_l: [0.92, -0.60, -0.12],
      thigh_l: [-0.48, -0.10, 0], calf_l: [0.40, 0, 0],
      thigh_r: [0.48, 0.12, -0.08], calf_r: [0.44, 0, 0]
    }
  },
  {
    t: 0.75, pelvisOffset: [0, -0.12, 0.24],
    bones: {
      pelvis: [0.20, 0.42, 0.05], spine_01: [0.22, 0.28, 0.06], Head: [-0.32, -0.65, -0.06],
      upperarm_r: [0.98, 0.62, 0.72], lowerarm_r: [0.45, 0.35, 0.15],
      upperarm_l: [0.35, -0.25, -0.95], lowerarm_l: [0.85, -0.45, 0],
      thigh_l: [-0.52, -0.18, 0], calf_l: [0.48, 0, 0],
      thigh_r: [0.50, 0.15, -0.10], calf_r: [0.64, 0, 0]
    }
  },
  PITCH_KEYFRAMES[5]
];

// ===== 7. 接滾地球 4 關鍵姿勢 =====
const GROUNDER_KEYFRAMES = [
  {
    t: 0.0, pelvisOffset: [0, -0.12, 0],
    bones: {
      pelvis: [0.18, 0, 0], spine_01: [0.15, 0, 0], Head: [-0.22, 0, 0],
      upperarm_r: [0.52, 0.15, 0.95], lowerarm_r: [0.65, 0.30, 0],
      upperarm_l: [0.55, -0.15, -0.95], lowerarm_l: [0.65, -0.30, 0],
      thigh_l: [-0.42, 0.12, -0.16], calf_l: [0.64, 0, 0],
      thigh_r: [-0.42, -0.12, 0.16], calf_r: [0.64, 0, 0]
    }
  },
  { // 低重心手套貼地接球
    t: 0.45, pelvisOffset: [0, -0.32, 0.08],
    bones: {
      pelvis: [0.34, 0, 0], spine_01: [0.30, 0, 0], spine_02: [0.24, 0, 0], Head: [-0.58, 0, 0],
      upperarm_r: [1.15, 0.18, 0.85], lowerarm_r: [0.35, 0.25, 0],
      upperarm_l: [1.22, -0.12, -0.82], lowerarm_l: [0.25, -0.18, 0],
      thigh_l: [-0.88, 0.18, -0.22], calf_l: [1.24, 0, 0],
      thigh_r: [-0.88, -0.18, 0.22], calf_r: [1.24, 0, 0]
    }
  },
  { // 收球入懷起身準備傳球
    t: 0.78, pelvisOffset: [0, -0.18, 0.04],
    bones: {
      pelvis: [0.20, -0.22, 0], spine_01: [0.18, -0.10, 0], Head: [-0.28, 0.28, 0],
      upperarm_r: [0.65, 0.35, 0.95], lowerarm_r: [0.98, 0.65, 0.15],
      upperarm_l: [0.68, -0.35, -0.95], lowerarm_l: [0.98, -0.65, -0.15],
      thigh_l: [-0.52, 0.12, -0.14], calf_l: [0.72, 0, 0],
      thigh_r: [-0.48, -0.12, 0.14], calf_r: [0.68, 0, 0]
    }
  },
  PITCH_KEYFRAMES[5]
];

// ===== 8. 撲接（魚躍飛撲）4 關鍵姿勢 =====
const DIVE_KEYFRAMES = [
  {
    t: 0.0, pelvisOffset: [0, -0.14, 0],
    bones: {
      pelvis: [0.24, 0, -0.18], spine_01: [0.18, 0, -0.12], Head: [-0.28, 0, 0.15],
      upperarm_l: [-0.35, 0.20, -0.35], lowerarm_l: [0.20, 0, 0],
      upperarm_r: [0.45, -0.20, 0.85], lowerarm_r: [0.65, 0.20, 0],
      thigh_l: [-0.55, 0.10, -0.18], calf_l: [0.78, 0, 0],
      thigh_r: [-0.45, -0.10, 0.14], calf_r: [0.68, 0, 0]
    }
  },
  { // 騰空伸長手套手
    t: 0.42, pelvisOffset: [0.28, -0.42, 0.12],
    bones: {
      pelvis: [0.85, 0.12, -0.72], spine_01: [0.20, 0, -0.12], Head: [-0.55, -0.12, 0.38],
      upperarm_l: [-1.32, 0.15, -0.20], lowerarm_l: [0.12, 0, 0],
      upperarm_r: [0.55, -0.10, 0.78], lowerarm_r: [0.75, 0.35, 0],
      thigh_l: [0.18, 0, -0.08], calf_l: [0.25, 0, 0],
      thigh_r: [0.28, 0, 0.08], calf_r: [0.35, 0, 0]
    }
  },
  { // 落地滑行護球
    t: 0.78, pelvisOffset: [0.42, -0.62, 0.18],
    bones: {
      pelvis: [1.18, 0.10, -0.58], spine_01: [0.15, 0, -0.08], Head: [-0.62, 0, 0.25],
      upperarm_l: [-1.10, 0.25, -0.32], lowerarm_l: [0.38, -0.20, 0],
      upperarm_r: [0.75, 0.20, 0.72], lowerarm_r: [0.88, 0.45, 0],
      thigh_l: [0.10, 0, -0.12], calf_l: [0.48, 0, 0],
      thigh_r: [0.22, 0, 0.12], calf_r: [0.55, 0, 0]
    }
  },
  { // 起身
    t: 1.0, pelvisOffset: [0.18, -0.26, 0.10],
    bones: {
      pelvis: [0.35, 0, -0.10], spine_01: [0.22, 0, 0], Head: [-0.38, 0, 0],
      upperarm_l: [0.55, -0.20, -0.92], lowerarm_l: [0.85, -0.45, 0],
      upperarm_r: [0.55, 0.20, 0.92], lowerarm_r: [0.85, 0.45, 0],
      thigh_l: [-0.72, 0.10, -0.14], calf_l: [1.05, 0, 0],
      thigh_r: [-0.62, -0.10, 0.14], calf_r: [0.95, 0, 0]
    }
  }
];

// ===== 9. 滑壘（腳先滑壘）4 關鍵姿勢 =====
const SLIDE_KEYFRAMES = [
  {
    t: 0.0, pelvisOffset: [0, -0.12, 0],
    bones: {
      pelvis: [0.14, 0, 0], spine_01: [0.12, 0, 0], Head: [-0.18, 0, 0],
      upperarm_l: [-0.45, 0, -0.88], lowerarm_l: [0.75, 0, 0],
      upperarm_r: [0.45, 0, 0.88], lowerarm_r: [0.75, 0, 0],
      thigh_l: [-0.65, 0, 0], calf_l: [0.65, 0, 0],
      thigh_r: [0.38, 0, 0], calf_r: [0.68, 0, 0]
    }
  },
  { // 後仰伸直左腿滑進壘包、右腿微曲
    t: 0.45, pelvisOffset: [0, -0.66, 0.18],
    bones: {
      pelvis: [-0.88, 0.12, 0.08], spine_01: [0.22, 0, 0], spine_02: [0.22, 0, 0], Head: [0.36, 0, 0],
      upperarm_l: [0.35, -0.25, -0.62], lowerarm_l: [0.55, -0.25, 0],
      upperarm_r: [0.25, 0.30, 0.58], lowerarm_r: [0.55, 0.25, 0],
      thigh_l: [-0.42, 0, -0.06], calf_l: [0.14, 0, 0],
      thigh_r: [-0.62, -0.35, 0.28], calf_r: [1.32, 0, 0]
    }
  },
  { // 滑抵壘包
    t: 0.82, pelvisOffset: [0, -0.68, 0.26],
    bones: {
      pelvis: [-0.95, 0.10, 0.06], spine_01: [0.26, 0, 0], spine_02: [0.24, 0, 0], Head: [0.38, 0, 0],
      upperarm_l: [0.42, -0.22, -0.68], lowerarm_l: [0.62, -0.25, 0],
      upperarm_r: [0.32, 0.25, 0.65], lowerarm_r: [0.62, 0.25, 0],
      thigh_l: [-0.38, 0, -0.06], calf_l: [0.12, 0, 0],
      thigh_r: [-0.65, -0.38, 0.28], calf_r: [1.35, 0, 0]
    }
  },
  { // 站穩壘包
    t: 1.0, pelvisOffset: [0, -0.18, 0.12],
    bones: {
      pelvis: [0.18, 0, 0], spine_01: [0.14, 0, 0], Head: [-0.22, 0, 0],
      upperarm_l: [0.35, -0.20, -0.95], lowerarm_l: [0.68, -0.35, 0],
      upperarm_r: [0.35, 0.20, 0.95], lowerarm_r: [0.68, 0.35, 0],
      thigh_l: [-0.45, 0.08, -0.10], calf_l: [0.68, 0, 0],
      thigh_r: [-0.45, -0.08, 0.10], calf_r: [0.68, 0, 0]
    }
  }
];

// ===== 10. 雙骨手臂 IK：讓手套手真正伸向球的世界座標 =====
export function applyGloveIK(rig, ballWorldPos, weight = 1.0, dt = 0.016) {
  if (!rig || !rig.isCC0 || weight <= 0.01) return;
  const throwsLeft = Boolean(rig.root.userData.throwsLeft);
  const upper = throwsLeft ? rig.bones.upperarm_r : rig.bones.upperarm_l;
  const lower = throwsLeft ? rig.bones.lowerarm_r : rig.bones.lowerarm_l;
  const hand = throwsLeft ? rig.bones.hand_r : rig.bones.hand_l;
  if (!upper || !lower || !hand) return;

  // 捕手只追前方來球：球被打飛或越過本壘後當成「球不見了」，手臂平滑收回（第 11 輪的規則）
  if (ballWorldPos && rig.root.userData.role === 'catcher' && ballWorldPos.z > rig.root.position.z - 0.18) ballWorldPos = null;
  const stepDt = Math.min(0.05, Math.max(0.004, dt || 0.016));
  const st = rig._gloveIK || (rig._gloveIK = {
    holdT: 0, lastTarget: new THREE.Vector3(), hasPrev: false,
    upperQ: new THREE.Quaternion(), lowerQ: new THREE.Quaternion()
  });

  // 若球在接捕瞬間消失（ballWorldPos=null），平滑保持並於 0.34 秒內自然收回，杜絕單格抽搐回彈
  let effW = clamp(weight, 0, 1);
  if (ballWorldPos) {
    rig.root.updateMatrixWorld(true);
    upper.getWorldPosition(_vA);
    const rawDist = _vA.distanceTo(ballWorldPos);
    if (rawDist < 0.08 || rawDist > 3.5) {
      if (st.holdT <= 0.001) { st.hasPrev = false; return; }
      st.holdT = Math.max(0, st.holdT - stepDt);
      effW *= smooth(st.holdT / 0.34);
      _vT.copy(st.lastTarget);
    } else {
      // 距離 3.5m -> 1.8m 平滑淡入，避免跨越門檻時手臂瞬間跳動
      const distFade = smooth(clamp((3.5 - rawDist) / 1.7, 0, 1));
      effW *= distFade;
      if (st.holdT > 0.01) st.lastTarget.lerp(ballWorldPos, 1 - Math.exp(-16 * stepDt));
      else st.lastTarget.copy(ballWorldPos);
      st.holdT = 0.34;
      _vT.copy(st.lastTarget);
    }
  } else {
    if (st.holdT <= 0.001) { st.hasPrev = false; return; }
    st.holdT = Math.max(0, st.holdT - stepDt);
    effW *= smooth(st.holdT / 0.34);
    _vT.copy(st.lastTarget);
  }
  if (effW <= 0.005) { st.hasPrev = false; return; }

  rig.root.updateMatrixWorld(true);
  upper.getWorldPosition(_vA);
  lower.getWorldPosition(_vB);
  hand.getWorldPosition(_vC);

  _dir1.subVectors(_vC, _vA);
  _dir2.subVectors(_vT, _vA);
  if (_dir1.lengthSq() < 1e-5 || _dir2.lengthSq() < 1e-5) return;
  _dir1.normalize();
  _dir2.normalize();

  _qDelta.setFromUnitVectors(_dir1, _dir2);
  upper.parent.getWorldQuaternion(_qParentInv).invert();
  const curWorldQ = upper.getWorldQuaternion(_qTmpA);
  const targetLocalQ = _qParentInv.clone().multiply(_qDelta.clone().multiply(curWorldQ));
  const desiredUpper = upper.quaternion.clone().slerp(targetLocalQ, effW);

  // 時間軸四元數低通濾波（防止極近距離與重播時手臂軸向抖動）
  const dampAlpha = 1 - Math.exp(-15 * stepDt);
  if (st.hasPrev) {
    st.upperQ.slerp(desiredUpper, dampAlpha);
    upper.quaternion.copy(st.upperQ);
  } else {
    st.upperQ.copy(desiredUpper);
    upper.quaternion.copy(desiredUpper);
  }
  upper.updateMatrixWorld(true);

  lower.getWorldPosition(_vB);
  hand.getWorldPosition(_vC);
  _dir1.subVectors(_vC, _vB);
  _dir2.subVectors(_vT, _vB);
  if (_dir1.lengthSq() > 1e-5 && _dir2.lengthSq() > 1e-5) {
    _dir1.normalize();
    _dir2.normalize();
    _qDelta.setFromUnitVectors(_dir1, _dir2);
    lower.parent.getWorldQuaternion(_qParentInv).invert();
    const curLowQ = lower.getWorldQuaternion(_qTmpB);
    const tgtLowQ = _qParentInv.clone().multiply(_qDelta.clone().multiply(curLowQ));
    const desiredLower = lower.quaternion.clone().slerp(tgtLowQ, effW * 0.78);
    if (st.hasPrev) {
      st.lowerQ.slerp(desiredLower, dampAlpha);
      lower.quaternion.copy(st.lowerQ);
    } else {
      st.lowerQ.copy(desiredLower);
      lower.quaternion.copy(desiredLower);
    }
  }
  st.hasPrev = true;
}

// ===== 11. 對外動作 API（完全相容現有導演呼叫）=====
export function poseCC0Idle(rig, dt, opts = {}) {
  if (!rig || !rig.isCC0) return;
  const role = rig.root.userData.role;
  if (role === 'catcher') {
    prepRig(rig);
    playClip(rig, 'Crouch_Idle_Loop', { speed: 0.7 });
    stepRigMixer(rig, dt);
    // 修正捕手蹲姿：抬起胸椎直視投手、以 aimBone 舉起左手手套在胸前要球、右手收在右膝側
    const B = rig.bones;
    if (B) {
      if (B.spine_02) B.spine_02.rotation.x -= 0.24;
      if (B.spine_03) B.spine_03.rotation.x -= 0.22;
      if (B.neck_01) B.neck_01.rotation.x -= 0.24;
      if (B.Head) B.Head.rotation.x -= 0.20;
      rig.root.updateMatrixWorld(true);
      aimBone(rig, 'upperarm_l', new THREE.Vector3(0.10, -0.30, 0.94), new THREE.Vector3(1, 0, 0));
      aimBone(rig, 'lowerarm_l', new THREE.Vector3(-0.22, 0.18, 0.96), new THREE.Vector3(1, 0, 0));
      aimBone(rig, 'upperarm_r', new THREE.Vector3(-0.22, -0.82, 0.52), new THREE.Vector3(-1, 0, 0));
      aimBone(rig, 'lowerarm_r', new THREE.Vector3(0.12, -0.45, 0.88), new THREE.Vector3(-1, 0, 0));
      curlFingers(rig, 'l', 0.45);
      curlFingers(rig, 'r', 0.75);
      rig.root.updateMatrixWorld(true);
    }
    groundRigFeet(rig, 0.12);
    applyGloveIK(rig, opts.ballWorldPos || null, 0.52, dt);
    return;
  }
  if (role === 'umpire') {
    prepRig(rig);
    playClip(rig, 'Idle_Loop', { speed: 0.65 });
    stepRigMixer(rig, dt);
    const B = rig.bones;
    if (B) {
      // 主審自然下垂雙臂、微前傾觀球站姿（移除超級英雄握拳架開感）
      if (B.spine_01) B.spine_01.rotation.x += 0.08;
      if (B.Head) B.Head.rotation.x -= 0.06;
      rig.root.updateMatrixWorld(true);
      aimBone(rig, 'upperarm_l', new THREE.Vector3(0.16, -0.96, 0.22), new THREE.Vector3(1, 0, 0));
      aimBone(rig, 'lowerarm_l', new THREE.Vector3(-0.08, -0.84, 0.54), new THREE.Vector3(1, 0, 0));
      aimBone(rig, 'upperarm_r', new THREE.Vector3(-0.16, -0.96, 0.22), new THREE.Vector3(-1, 0, 0));
      aimBone(rig, 'lowerarm_r', new THREE.Vector3(0.08, -0.84, 0.54), new THREE.Vector3(-1, 0, 0));
      curlFingers(rig, 'l', 0.55);
      curlFingers(rig, 'r', 0.55);
      rig.root.updateMatrixWorld(true);
    }
    groundRigFeet(rig, 0.09);
    return;
  }
  if (role === 'batter') {
    if (!applyObmStance(rig, 'swing', Boolean(rig.root.userData.batsLeft), performance.now() / 1000)) poseStanceIK(rig, Boolean(rig.root.userData.batsLeft), performance.now() / 1000);
    return;
  }
  if (role === 'pitcher') {
    if (!applyObmStance(rig, 'pitch', Boolean(rig.root.userData.throwsLeft), performance.now() / 1000)) posePitcherSetIK(rig, Boolean(rig.root.userData.throwsLeft), performance.now() / 1000);
    return;
  }
  playClip(rig, 'Idle_Loop', { speed: 0.85 });
  stepRigMixer(rig, dt);
  groundRigFeet(rig, 0.085);
}

export function poseCC0Pitch(rig, progress, isStretch, dt) {
  if (!rig || !rig.isCC0) return;
  const throwsLeft = Boolean(rig.root.userData.throwsLeft);
  const p = isStretch ? lerp(0.18, 1.0, clamp(progress, 0, 1)) : clamp(progress, 0, 1);
  if (applyObmPitch(rig, p, throwsLeft, rig.root.userData.armSlot || 'three_quarter')) return; // 真人投手動作捕捉（Driveline OpenBiomechanics）
  if (isMocapReady() && applyMocapPose(rig, 'pitch', p, throwsLeft)) return;
  posePitchIK(rig, p, throwsLeft);
}

export function poseCC0Swing(rig, progress, mode, dt) {
  if (!rig || !rig.isCC0) return;
  const batsLeft = Boolean(rig.root.userData.batsLeft);
  const p = clamp(progress, 0, 1);
  if (mode === 'bunt') {
    // 短打直接使用 BUNT_SEQ IK，避免 CMU mocap 短打尾段球棒直插地面
    poseSwingIK(rig, p, batsLeft, true);
    return;
  }
  if (applyObmSwing(rig, p, batsLeft)) return; // 真人打者動作捕捉
  if (isMocapReady() && applyMocapPose(rig, 'swing', p, batsLeft, { withBat: true })) return;
  poseSwingIK(rig, p, batsLeft, false);
}

export function poseCC0Throw(rig, progress) {
  if (!rig || !rig.isCC0) return;
  // 優先使用原生 CC0 OverhandThrow 動畫並貼地，避免 CMU 傳球片段手掌張開與雙腳陷土
  const clip = rig.clips && rig.clips.OverhandThrow;
  if (clip) {
    playClip(rig, 'OverhandThrow', { loop: false, fade: 0.08 });
    if (rig.activeAction) { rig.activeAction.paused = true; rig.activeAction.time = clamp(progress, 0, 1) * (clip.duration - 0.01); }
    rig.mixer.update(0);
    groundRigFeet(rig, 0.085);
    return;
  }
  applyKeyframeSequence(rig, THROW_KEYFRAMES, clamp(progress, 0, 1), Boolean(rig.root.userData.throwsLeft));
  groundRigFeet(rig, 0.085);
}

export function poseCC0Grounder(rig, progress, ballWorldPos, opts = {}) {
  if (!rig || !rig.isCC0) return;
  const throwsLeft = Boolean(rig.root.userData.throwsLeft);
  const p = clamp(progress, 0, 1);
  // 使用 3-stage CCDIK：低重心鱷魚夾球 → 胸口雙手交球 → 側身轉傳（雙殺／傳一壘）
  const baseClip = p > 0.62 ? 'Idle_Loop' : 'Crouch_Idle_Loop';
  playClip(rig, baseClip, { speed: 0.22, fade: 0.06 });
  stepRigMixer(rig, 0.016);
  solveInfieldGrounderIK(rig, p, throwsLeft, opts);
  groundRigFeet(rig, 0.085);
}

export function poseCC0FirstBaseStretch(rig, progress, ballWorldPos) {
  if (!rig || !rig.isCC0) return;
  const throwsLeft = Boolean(rig.root.userData.throwsLeft);
  const p = clamp(progress, 0, 1);
  playClip(rig, 'Idle_Loop', { speed: 0.12, fade: 0.05 });
  stepRigMixer(rig, 0.016);
  solveFirstBaseStretchIK(rig, p, throwsLeft, ballWorldPos);
  groundRigFeet(rig, 0.085);
}

export function poseCC0Field(rig, kind, progress, dt, ballWorldPos) {
  if (!rig || !rig.isCC0) return;
  const p = clamp(progress, 0, 1);
  if (kind === 'throw') {
    poseCC0Throw(rig, p);
  } else if (kind === 'dive') {
    poseCC0Dive(rig, p, ballWorldPos);
  } else if (kind === 'jump' || kind === 'fly') {
    if (!(isMocapReady() && applyMocapPose(rig, 'fly', p, Boolean(rig.root.userData.throwsLeft)))) {
      playClip(rig, 'Jump_Start', { speed: 1.0, loop: false, fade: 0.1 });
      stepRigMixer(rig, dt);
    }
    groundRigFeet(rig, 0.085);
    // 接高飛球：落地前 0.8s 起將手套明確舉高至頭頂前上方，並朝來球方向微調（不受 3.2m 距離門檻截斷）
    const throwsLeft = Boolean(rig.root.userData.throwsLeft);
    const upper = throwsLeft ? rig.bones.upperarm_r : rig.bones.upperarm_l;
    if (upper) {
      rig.root.updateMatrixWorld(true);
      const shPos = upper.getWorldPosition(new THREE.Vector3());
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.root.quaternion).normalize();
      const side = new THREE.Vector3(throwsLeft ? 1 : -1, 0, 0).applyQuaternion(rig.root.quaternion).normalize();
      const target = shPos.clone().addScaledVector(fwd, 0.34).addScaledVector(side, 0.08);
      target.y = shPos.y + 0.56;
      if (ballWorldPos) {
        const toBall = new THREE.Vector3().subVectors(ballWorldPos, shPos);
        const bDist = toBall.length();
        if (bDist > 0.05) {
          toBall.normalize();
          // 球在遠處高空時先以方向引導舉高，最後 1.2m 內直接對準來球進入手套
          const directT = bDist < 1.2 ? clamp(1 - (bDist - 0.35) / 0.85, 0, 1) : 0;
          const guided = shPos.clone().addScaledVector(toBall, 0.62);
          guided.y = Math.max(shPos.y + 0.32, Math.min(shPos.y + 0.72, guided.y));
          target.lerp(guided, 0.55);
          if (directT > 0) target.lerp(ballWorldPos, directT * 0.65);
        }
      }
      const raiseW = clamp(0.45 + p * 0.55, 0.45, 1.0);
      applyGloveIK(rig, target, raiseW, dt);
    } else if (ballWorldPos) {
      applyGloveIK(rig, ballWorldPos, 0.85, dt);
    }
  } else if (kind === 'slide') {
    poseCC0Slide(rig, p);
  } else if (kind === 'pivot') {
    poseCC0Grounder(rig, 0.42 + p * 0.58, ballWorldPos, { isPivot: true });
  } else if (kind === 'stretch') {
    poseCC0FirstBaseStretch(rig, p, ballWorldPos);
  } else {
    poseCC0Grounder(rig, p, ballWorldPos, { isPivot: false });
  }
}

export function poseCC0Emote(rig, kind, dt) {
  if (!rig || !rig.isCC0) return;
  if (kind === 'umpOut' || kind === 'umpSafe') {
    playClip(rig, 'Idle_Loop', { speed: 0.2, fade: 0.05 });
    stepRigMixer(rig, 0.016);
    const B = rig.bones;
    if (B) {
      if (kind === 'umpOut') {
        // 裁判拉弓握拳判出局（右手高舉彎肘拉弓、左手收腰）
        if (B.upperarm_r) { B.upperarm_r.rotation.x -= 1.35; B.upperarm_r.rotation.z += 0.45; }
        if (B.lowerarm_r) { B.lowerarm_r.rotation.x -= 1.45; }
        if (B.upperarm_l) { B.upperarm_l.rotation.z -= 0.28; B.upperarm_l.rotation.x -= 0.15; }
        if (B.spine_01) B.spine_01.rotation.y += 0.18;
      } else {
        // 裁判雙手平伸展開判 Safe
        if (B.upperarm_r) { B.upperarm_r.rotation.z -= 1.25; B.upperarm_r.rotation.x -= 0.15; }
        if (B.upperarm_l) { B.upperarm_l.rotation.z += 1.25; B.upperarm_l.rotation.x -= 0.15; }
        if (B.lowerarm_r) { B.lowerarm_r.rotation.x -= 0.12; }
        if (B.lowerarm_l) { B.lowerarm_l.rotation.x -= 0.12; }
      }
      rig.root.updateMatrixWorld(true);
    }
    return;
  }
  if (kind === 'celebrate' || kind === 'hr') {
    playClip(rig, 'Yes', { speed: 1.0, fade: 0.16 });
  } else if (kind === 'frustrated' || kind === 'strikeout') {
    playClip(rig, 'Idle_No_Loop', { speed: 0.9, fade: 0.16 });
  } else {
    playClip(rig, 'Idle_Loop', { speed: 0.85, fade: 0.2 });
  }
  stepRigMixer(rig, dt);
  groundRigFeet(rig, 0.085);
}

export function poseCC0Run(rig, dt, opts = {}) {
  if (!rig || !rig.isCC0) return;
  const style = (opts && opts.style) || 'sprint';
  const speed = (opts && opts.speed) || (style === 'walk' ? 0.85 : 1.15);
  const clipName = style === 'walk' ? 'Walk_Loop' : (style === 'jog' ? 'Jog_Fwd_Loop' : 'Sprint_Loop');
  playClip(rig, clipName, { speed, fade: 0.12 });
  stepRigMixer(rig, dt);
  groundRigFeet(rig, 0.085);
}

export function poseCC0Dive(rig, progress, ballWorldPos) {
  if (!rig || !rig.isCC0) return;
  const throwsLeft = Boolean(rig.root.userData.throwsLeft);
  const p = clamp(progress, 0, 1);
  applyKeyframeSequence(rig, DIVE_KEYFRAMES, p, throwsLeft);
  if (ballWorldPos && p > 0.25 && p < 0.85) applyGloveIK(rig, ballWorldPos, 0.75);
}

export function poseCC0Slide(rig, progress) {
  if (!rig || !rig.isCC0) return;
  const p = clamp(progress, 0, 1);
  applyKeyframeSequence(rig, SLIDE_KEYFRAMES, p, false);
}
