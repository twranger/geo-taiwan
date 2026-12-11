// bb3d-ik.js — Three.js 多關節 CCDIK 求解器、雙手握棒掌心鎖定與內野雙殺轉傳動作系統
// 參考 Three.js CCDIKSolver 迭代收斂架構與 Driveline 棒球生物力學關節限制：
//   1. 3-bone CCDIK（鎖骨 clavicle → 上臂 upperarm → 前臂 lowerarm → 手腕 hand）
//   2. 打者雙手「指節對齊（Door-Knocking Knuckles）」握棒鎖定，消除手腕反折與脫棒
//   3. 內野滾地球三段式動作：低重心鱷魚夾球（Scoop）→ 胸口雙手交球（Funnel & Exchange）→ 側身快傳（Pivot Throw）
//   4. 一壘手劈腿拉長接球（1B Stretch）與四元數平順混合
import * as THREE from 'three';
import { prepRig, aimBone, solveLimb, orientHand, curlFingers } from './bb3d-pose.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

const _mInv = new THREE.Matrix4();
const _vEff = new THREE.Vector3();
const _vLink = new THREE.Vector3();
const _vToEff = new THREE.Vector3();
const _vToTgt = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _qDelta = new THREE.Quaternion();
const _qLinkWorld = new THREE.Quaternion();
const _qLocalDelta = new THREE.Quaternion();
const _qTmp = new THREE.Quaternion();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();

/**
 * 在角色根節點空間（root space）執行多關節 CCDIK 迭代求解。
 * chainNames 由遠端（接近末端）排到近端，例如 ['lowerarm_l', 'upperarm_l', 'clavicle_l']。
 * effectorName 為末端關節（例如 'hand_l'）。
 */
export function solveCCDIK(rig, effectorName, chainSpec, targetRootPos, opts = {}) {
  if (!rig || !rig.bones) return false;
  const effBone = rig.bones[effectorName];
  if (!effBone) return false;

  const iterations = opts.iterations != null ? opts.iterations : 8;
  const epsSq = (opts.epsilon != null ? opts.epsilon : 0.003) ** 2;

  rig.root.updateMatrixWorld(true);
  _mInv.copy(rig.root.matrixWorld).invert();
  const targetWorld = _vA.copy(targetRootPos).applyMatrix4(rig.root.matrixWorld);

  for (let iter = 0; iter < iterations; iter++) {
    effBone.getWorldPosition(_vEff);
    if (_vEff.distanceToSquared(targetWorld) < epsSq) break;

    for (let i = 0; i < chainSpec.length; i++) {
      const spec = chainSpec[i];
      const link = rig.bones[spec.name];
      if (!link) continue;

      link.getWorldPosition(_vLink);
      effBone.getWorldPosition(_vEff);

      _vToEff.subVectors(_vEff, _vLink);
      _vToTgt.subVectors(targetWorld, _vLink);
      if (_vToEff.lengthSq() < 1e-8 || _vToTgt.lengthSq() < 1e-8) continue;

      _vToEff.normalize();
      _vToTgt.normalize();

      let angle = Math.acos(clamp(_vToEff.dot(_vToTgt), -1, 1));
      if (angle < 1e-4) continue;

      const maxStep = spec.maxStep != null ? spec.maxStep : 0.35;
      angle = Math.min(angle, maxStep);

      _vAxis.crossVectors(_vToEff, _vToTgt);
      if (_vAxis.lengthSq() < 1e-8) continue;
      _vAxis.normalize();

      // 將世界空間旋轉軸轉回 link 的父空間，再套用至 link.quaternion
      link.parent.getWorldQuaternion(_qLinkWorld);
      _qTmp.copy(_qLinkWorld).invert();
      _vAxis.applyQuaternion(_qTmp).normalize();

      _qLocalDelta.setFromAxisAngle(_vAxis, angle);
      link.quaternion.premultiply(_qLocalDelta).normalize();

      // 若有綁定初始四元數與最大偏轉角限制（例如鎖骨最大 ±20°），進行圓錐夾限避免脫臼
      if (spec.maxFromBind != null && rig.bindQuats && rig.bindQuats[spec.name]) {
        const bindQ = rig.bindQuats[spec.name];
        const dev = 2 * Math.acos(clamp(Math.abs(link.quaternion.dot(bindQ)), 0, 1));
        if (dev > spec.maxFromBind) {
          const t = spec.maxFromBind / dev;
          link.quaternion.copy(bindQ).slerp(link.quaternion, t).normalize();
        }
      }

      link.updateMatrixWorld(true);
    }
  }
  return true;
}

/**
 * 雙手握棒 3-bone CCDIK + 指節對齊鎖定：
 * 1. 先讓鎖骨（clavicle）微幅前引／上提，釋放胸前延伸空間
 * 2. 用解析 2-bone IK 精準對齊肘部平面（pole vector），再用 CCDIK 微調收斂至 <2mm
 * 3. 手掌中心與球棒軸心零反折對齊，五指自然緊握握把
 */
export function solveTwoHandBatGripIK(rig, knobRoot, batDirRoot, elbowHints, opts = {}) {
  if (!rig || !rig.bones) return;
  prepRig(rig);
  const B = rig.bones;
  const bottomSd = opts.mirror ? 'r' : 'l';
  const toRoot = _mInv.copy(rig.root.matrixWorld).invert();
  const wp = (b, out) => b.getWorldPosition(out || new THREE.Vector3()).applyMatrix4(toRoot);

  for (const sd of ['l', 'r']) {
    const ua = B['upperarm_' + sd];
    const la = B['lowerarm_' + sd];
    const hd = B['hand_' + sd];
    const clav = B['clavicle_' + sd];
    if (!ua || !la || !hd) continue;

    // 下手距棒尾 5.5cm、上手緊貼在 12.8cm，兩拳緊靠不穿模也不分離
    const gripOffset = sd === bottomSd ? 0.055 : 0.128;
    const grip = knobRoot.clone().addScaledVector(batDirRoot, gripOffset);
    const elbowHint = elbowHints[sd] || new THREE.Vector3(sd === 'l' ? 0.28 : -0.28, 1.1, 0.15);

    // 讓手腕中心點沿垂直棒軸指向手肘的方向退 6.2cm，使掌心正中心落在球棒軸線上
    const off = elbowHint.clone().sub(grip);
    off.addScaledVector(batDirRoot, -off.dot(batDirRoot));
    if (off.lengthSq() < 1e-6) off.set(0, -1, 0);
    off.normalize();
    const wristTarget = grip.clone().addScaledVector(off, 0.062);

    // 先由鎖骨做 3 步輕量 CCDIK（限制最大 ±18°），讓跨胸擊球時肩膀自然前送
    if (clav) {
      solveCCDIK(
        rig,
        'hand_' + sd,
        [
          { name: 'clavicle_' + sd, maxStep: 0.12, maxFromBind: 0.31 },
        ],
        wristTarget,
        { iterations: 3, epsilon: 0.008 }
      );
      rig.root.updateMatrixWorld(true);
    }

    // 解析式 2-bone IK 精準鎖定肘部朝向（保留真實動捕肘位）
    _mInv.copy(rig.root.matrixWorld).invert();
    const lenA = wp(ua, _vA).distanceTo(wp(la, _vB));
    const lenB = wp(la, _vB).distanceTo(wp(hd, _vC));
    solveLimb(rig, 'upperarm_' + sd, 'lowerarm_' + sd, 'hand_' + sd, wristTarget, elbowHint, lenA, lenB);

    // 再用 4 步微幅 CCDIK 把手腕誤差收斂到 2mm 內（極小步長避免翻轉肘平面）
    solveCCDIK(
      rig,
      'hand_' + sd,
      [
        { name: 'lowerarm_' + sd, maxStep: 0.08 },
        { name: 'upperarm_' + sd, maxStep: 0.06 },
      ],
      wristTarget,
      { iterations: 4, epsilon: 0.002 }
    );

    rig.root.updateMatrixWorld(true);
    // 手指方向由手腕指向球棒中心，拇指方向對齊棒頭方向（零手腕翻轉）
    const fingerDir = grip.clone().sub(wristTarget).normalize();
    orientHand(rig, sd, fingerDir, batDirRoot, 0);
    curlFingers(rig, sd, 1.0, 'bat');
  }
  rig.root.updateMatrixWorld(true);
}

/**
 * 內野滾地球接球 → 胸口交球 → 雙殺轉傳（3-stage CCDIK 守備動作）
 * progress:
 *   0.00..0.44  低重心寬步深蹲 + 手套貼地迎球 + 徒手鱷魚夾球
 *   0.44..0.72  起身把球收進胸口交給傳球手 + 髖部轉向目標壘
 *   0.72..1.00  雙殺快傳／強勁傳球出手與收手套隨揮
 */
export function solveInfieldGrounderIK(rig, progress, throwsLeft, opts = {}) {
  if (!rig || !rig.bones) return;
  prepRig(rig);
  const B = rig.bones;
  const p = clamp(progress, 0, 1);
  const gSide = throwsLeft ? -1 : 1; // +1 = 左手戴手套（右投），-1 = 右手戴手套（左投）
  const isPivot = Boolean(opts.isPivot);

  const gUpper = throwsLeft ? 'upperarm_r' : 'upperarm_l';
  const gLower = throwsLeft ? 'lowerarm_r' : 'lowerarm_l';
  const gHand  = throwsLeft ? 'hand_r' : 'hand_l';
  const gClav  = throwsLeft ? 'clavicle_r' : 'clavicle_l';
  const tUpper = throwsLeft ? 'upperarm_l' : 'upperarm_r';
  const tLower = throwsLeft ? 'lowerarm_l' : 'lowerarm_r';
  const tHand  = throwsLeft ? 'hand_l' : 'hand_r';
  const tClav  = throwsLeft ? 'clavicle_l' : 'clavicle_r';

  // 三階段權重
  const funnelT = smooth(clamp((p - 0.42) / 0.28, 0, 1));
  const throwT  = smooth(clamp((p - 0.70) / 0.30, 0, 1));

  // 軀幹前傾與轉體（蹲接前傾 → 起身交球 → 轉體出手）
  const spineFwd = lerp(0.38, 0.14, funnelT) + throwT * 0.12;
  const spineTwist = (isPivot ? -0.35 : -0.18) * gSide * funnelT + 0.45 * gSide * throwT;
  if (B.spine_01) {
    B.spine_01.rotation.x += spineFwd * 0.65;
    B.spine_01.rotation.y += spineTwist * 0.55;
  }
  if (B.spine_02) {
    B.spine_02.rotation.x += spineFwd * 0.35;
    B.spine_02.rotation.y += spineTwist * 0.45;
  }
  // 頭部保持盯球／盯目標壘
  if (B.neck_01) B.neck_01.rotation.x -= spineFwd * 0.60;
  if (B.Head) {
    B.Head.rotation.x -= spineFwd * 0.36;
    B.Head.rotation.y -= spineTwist * 0.70;
  }
  rig.root.updateMatrixWorld(true);

  if (!B[gUpper] || !B[gLower] || !B[gHand] || !B[tUpper] || !B[tLower] || !B[tHand]) return;

  _mInv.copy(rig.root.matrixWorld).invert();
  const wp = (b, out) => b.getWorldPosition(out || new THREE.Vector3()).applyMatrix4(_mInv);
  const gLenA = wp(B[gUpper], _vA).distanceTo(wp(B[gLower], _vB));
  const gLenB = wp(B[gLower], _vB).distanceTo(wp(B[gHand], _vC));
  const tLenA = wp(B[tUpper], _vA).distanceTo(wp(B[tLower], _vB));
  const tLenB = wp(B[tLower], _vB).distanceTo(wp(B[tHand], _vC));

  // 手套手目標點：低位貼地迎球 → 收回胸口交球 → 出手時內收護肋（glove tuck）
  const gScoop  = new THREE.Vector3(gSide * 0.06, 0.28, 0.48);
  const gFunnel = new THREE.Vector3(gSide * 0.04, 1.04, 0.36);
  const gTuck   = new THREE.Vector3(gSide * 0.22, 1.06, 0.22);
  const gTarget = gScoop.clone().lerp(gFunnel, funnelT).lerp(gTuck, throwT);
  const gElbow  = new THREE.Vector3(
    gSide * lerp(0.38, 0.34, funnelT),
    lerp(0.66, 1.02, funnelT),
    lerp(0.24, 0.14, funnelT)
  );

  // 徒手（傳球手）目標點：手套上方 12cm 鱷魚蓋球 → 胸口交球 → 拉弓後揮並前甩出手
  const tScoop  = new THREE.Vector3(-gSide * 0.03, 0.41, 0.44);
  const tFunnel = new THREE.Vector3(-gSide * 0.04, 1.06, 0.36);
  const tLoad   = new THREE.Vector3(-gSide * 0.44, 1.46, -0.18);
  const tRel    = new THREE.Vector3(-gSide * 0.16, 1.52, 0.56);

  let tTarget;
  let tElbow;
  if (throwT <= 0.001) {
    tTarget = tScoop.clone().lerp(tFunnel, funnelT);
    tElbow  = new THREE.Vector3(-gSide * 0.36, lerp(0.74, 1.08, funnelT), lerp(0.20, 0.16, funnelT));
  } else if (throwT < 0.45) {
    const u = smooth(throwT / 0.45);
    tTarget = tFunnel.clone().lerp(tLoad, u);
    tElbow  = new THREE.Vector3(-gSide * 0.46, lerp(1.12, 1.38, u), lerp(0.12, -0.16, u));
  } else {
    const u = smooth((throwT - 0.45) / 0.55);
    tTarget = tLoad.clone().lerp(tRel, u);
    tElbow  = new THREE.Vector3(-gSide * lerp(0.46, 0.28, u), lerp(1.40, 1.36, u), lerp(-0.10, 0.36, u));
  }

  // 鎖骨微幅連動 + 解析 2-bone IK + CCDIK 精度收斂
  if (B[gClav]) {
    solveCCDIK(rig, gHand, [{ name: gClav, maxStep: 0.10, maxFromBind: 0.26 }], gTarget, { iterations: 2 });
    rig.root.updateMatrixWorld(true);
  }
  solveLimb(rig, gUpper, gLower, gHand, gTarget, gElbow, gLenA, gLenB);
  solveCCDIK(rig, gHand, [{ name: gLower, maxStep: 0.08 }, { name: gUpper, maxStep: 0.06 }], gTarget, { iterations: 3 });

  if (B[tClav]) {
    solveCCDIK(rig, tHand, [{ name: tClav, maxStep: 0.10, maxFromBind: 0.28 }], tTarget, { iterations: 2 });
    rig.root.updateMatrixWorld(true);
  }
  solveLimb(rig, tUpper, tLower, tHand, tTarget, tElbow, tLenA, tLenB);
  solveCCDIK(rig, tHand, [{ name: tLower, maxStep: 0.08 }, { name: tUpper, maxStep: 0.06 }], tTarget, { iterations: 3 });

  // 手指自然收合
  curlFingers(rig, throwsLeft ? 'r' : 'l', 0.45);
  curlFingers(rig, throwsLeft ? 'l' : 'r', throwT > 0.72 ? 0.15 : 0.75);
  rig.root.updateMatrixWorld(true);
}

/**
 * 一壘手接球拉長（1B Stretch）：
 * 身體朝傳球方向大幅前傾伸展，手套臂透過鎖骨 + 上臂 + 前臂 3-bone CCDIK 往前拉長接球。
 */
export function solveFirstBaseStretchIK(rig, stretchFrac, throwsLeft) {
  if (!rig || !rig.bones) return;
  prepRig(rig);
  const B = rig.bones;
  const s = smooth(clamp(stretchFrac, 0, 1));
  const gSide = throwsLeft ? -1 : 1;

  const gUpper = throwsLeft ? 'upperarm_r' : 'upperarm_l';
  const gLower = throwsLeft ? 'lowerarm_r' : 'lowerarm_l';
  const gHand  = throwsLeft ? 'hand_r' : 'hand_l';
  const gClav  = throwsLeft ? 'clavicle_r' : 'clavicle_l';
  const tUpper = throwsLeft ? 'upperarm_l' : 'upperarm_r';
  const tLower = throwsLeft ? 'lowerarm_l' : 'lowerarm_r';
  const tHand  = throwsLeft ? 'hand_l' : 'hand_r';

  if (B.spine_01) B.spine_01.rotation.x += 0.30 * s;
  if (B.spine_02) B.spine_02.rotation.x += 0.16 * s;
  if (B.neck_01)  B.neck_01.rotation.x  -= 0.28 * s;
  if (B.Head)     B.Head.rotation.x     -= 0.16 * s;
  rig.root.updateMatrixWorld(true);

  if (!B[gUpper] || !B[gLower] || !B[gHand]) return;
  _mInv.copy(rig.root.matrixWorld).invert();
  const wp = (b, out) => b.getWorldPosition(out || new THREE.Vector3()).applyMatrix4(_mInv);
  const gLenA = wp(B[gUpper], _vA).distanceTo(wp(B[gLower], _vB));
  const gLenB = wp(B[gLower], _vB).distanceTo(wp(B[gHand], _vC));

  // 手套直直朝前方迎球伸展
  const gTarget = new THREE.Vector3(gSide * 0.10, lerp(1.08, 1.18, s), lerp(0.36, 0.88, s));
  const gElbow  = new THREE.Vector3(gSide * 0.28, 1.10, 0.34);
  if (B[gClav]) {
    solveCCDIK(rig, gHand, [{ name: gClav, maxStep: 0.14, maxFromBind: 0.34 }], gTarget, { iterations: 3 });
    rig.root.updateMatrixWorld(true);
  }
  solveLimb(rig, gUpper, gLower, gHand, gTarget, gElbow, gLenA, gLenB);
  solveCCDIK(rig, gHand, [{ name: gLower, maxStep: 0.08 }, { name: gUpper, maxStep: 0.08 }], gTarget, { iterations: 4 });

  // 徒手往後微張保持身體平衡
  if (B[tUpper] && B[tLower] && B[tHand]) {
    const tLenA = wp(B[tUpper], _vA).distanceTo(wp(B[tLower], _vB));
    const tLenB = wp(B[tLower], _vB).distanceTo(wp(B[tHand], _vC));
    const tTarget = new THREE.Vector3(-gSide * 0.42, 0.96, -0.26 * s);
    const tElbow  = new THREE.Vector3(-gSide * 0.48, 1.04, -0.18 * s);
    solveLimb(rig, tUpper, tLower, tHand, tTarget, tElbow, tLenA, tLenB);
  }
  rig.root.updateMatrixWorld(true);
}
