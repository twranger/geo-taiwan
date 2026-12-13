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
      if (_vAxis.lengthSq() < 1e-8) {
        // 反向共線時叉積為零，但仍需轉動 180°；選穩定的垂直軸。
        if (_vToEff.dot(_vToTgt) >= 0) continue;
        _vAxis.set(Math.abs(_vToEff.x) < 0.9 ? 1 : 0, Math.abs(_vToEff.x) < 0.9 ? 0 : 1, 0).cross(_vToEff);
      }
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
          // 保存超限姿勢，否則 copy(bindQ) 後兩個插值端點相同。
          _qTmp.copy(link.quaternion);
          link.quaternion.copy(bindQ).slerp(_qTmp, t).normalize();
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
function getCalibratedPalmAnchor(rig, sd, rBat) {
  const B = rig.bones;
  const hd = B['hand_' + sd];
  if (!hd) return { local: new THREE.Vector3(0, 0.10, 0), worldScale: new THREE.Vector3(1, 1, 1) };
  if (!rig._mcpMidLocal) rig._mcpMidLocal = {};
  if (!rig._mcpMidLocal[sd]) {
    // 以綁定姿態實測 4 根掌指關節（index/middle/ring/pinky_01）在 hand_sd 局部空間的真實中點
    const saved = {};
    for (const f of ['index', 'middle', 'ring', 'pinky']) {
      const b = B[`${f}_01_${sd}`];
      if (b && rig.bindQuats && rig.bindQuats[b.name]) {
        saved[b.name] = b.quaternion.clone();
        b.quaternion.copy(rig.bindQuats[b.name]);
      }
    }
    hd.updateMatrixWorld(true);
    const hdInv = new THREE.Matrix4().copy(hd.matrixWorld).invert();
    const mid = new THREE.Vector3();
    let cnt = 0;
    for (const f of ['index', 'middle', 'ring', 'pinky']) {
      const b = B[`${f}_01_${sd}`];
      if (b) {
        mid.add(b.getWorldPosition(new THREE.Vector3()).applyMatrix4(hdInv));
        cnt++;
      }
    }
    if (cnt > 0) mid.divideScalar(cnt);
    for (const [k, q] of Object.entries(saved)) {
      if (B[k]) B[k].quaternion.copy(q);
    }
    rig._mcpMidLocal[sd] = mid;
  }
  const ws = new THREE.Vector3();
  hd.getWorldScale(ws);
  const sx = Math.max(0.2, ws.x);
  const sy = Math.max(0.2, ws.y);
  const palmSign = sd === 'l' ? 1 : -1;
  // 握拳球棒軸心精準位於掌指關節線內側 (rBat + 10.5mm 掌肉厚)，往腕側微收 7mm
  const local = rig._mcpMidLocal[sd].clone();
  local.x += palmSign * ((rBat + 0.0045) / sx);
  local.y -= 0.012 / sy;
  if (!rig._palmLocal) rig._palmLocal = {};
  rig._palmLocal[sd] = local.clone();
  return { local, worldScale: ws };
}

/**
 * 統一雙手握棒約束（支援正常握棒與短打分掌握棒）：
 * 1. 依角色實際骨架實測掌心錨點（自動適配身高、臂長、手掌縮放 0.86 與左右打鏡像），零硬編碼 6.2cm 偏移
 * 2. 2-bone IK + 鎖骨微幅前引 + CCDIK 收斂手腕至精確掌心反推點（掌心誤差 <= 10mm）
 * 3. Swing-Twist 88% 前臂旋前轉移消除手腕扭斷
 * 4. 以真實世界公尺（非縮放後局部單位）解算四指與拇指 360° 圓柱貼合握棒，短打上手採分掌護指握法
 */
export function solveTwoHandBatGripIK(rig, knobRoot, batDirRoot, elbowHints, opts = {}) {
  if (!rig || !rig.bones) return;
  prepRig(rig);
  const B = rig.bones;
  const bottomSd = opts.mirror ? 'r' : 'l';
  const isBunt = Boolean(opts.bunt);
  const toRoot = _mInv.copy(rig.root.matrixWorld).invert();
  const wp = (b, out) => b.getWorldPosition(out || new THREE.Vector3()).applyMatrix4(toRoot);

  const midGrip = knobRoot.clone().addScaledVector(batDirRoot, isBunt ? 0.19 : 0.092);
  const elL = (elbowHints && elbowHints.l) || new THREE.Vector3(0.28, 1.1, 0.15);
  const elR = (elbowHints && elbowHints.r) || new THREE.Vector3(-0.28, 1.1, 0.15);
  const sharedFwd = midGrip.clone().sub(elL.clone().add(elR).multiplyScalar(0.5));
  sharedFwd.addScaledVector(batDirRoot, -sharedFwd.dot(batDirRoot));
  if (sharedFwd.lengthSq() < 1e-6) sharedFwd.set(0, 0, 1);
  sharedFwd.normalize();

  for (const sd of ['l', 'r']) {
    const ua = B['upperarm_' + sd];
    const la = B['lowerarm_' + sd];
    const hd = B['hand_' + sd];
    const clav = B['clavicle_' + sd];
    if (!ua || !la || !hd) continue;

    const isTopHand = sd !== bottomSd;
    const isBuntTop = isBunt && isTopHand;
    // 正常握棒：下手 5.8cm（小指緊靠棒尾球頭上方）、上手 12.8cm（無縫緊靠下手）
    // 短打握棒：下手穩握握把 5.8cm、上手滑移至棒身錐部 34.0cm 處托控球棒
    const gripOffset = isTopHand ? (isBunt ? 0.34 : 0.128) : 0.058;
    const rBat = isBuntTop ? 0.0235 : 0.0155;
    const grip = knobRoot.clone().addScaledVector(batDirRoot, gripOffset);
    const elbowHint = ((elbowHints && elbowHints[sd]) || new THREE.Vector3(sd === 'l' ? 0.28 : -0.28, 1.1, 0.15)).clone();

    _mInv.copy(rig.root.matrixWorld).invert();
    const shPos = wp(ua, _vA).clone();
    const shToGrip = grip.clone().sub(shPos).normalize();
    const elbowToGrip = grip.clone().sub(elbowHint).normalize();
    const armApproach = elbowToGrip.clone().multiplyScalar(0.55).addScaledVector(shToGrip, 0.45).normalize();

    const trueFwd = armApproach.clone().addScaledVector(batDirRoot, -armApproach.dot(batDirRoot));
    if (trueFwd.lengthSq() < 1e-6) trueFwd.copy(sharedFwd); else trueFwd.normalize();
    const axialTilt = clamp(armApproach.dot(batDirRoot), -0.45, 0.45);
    const handFingerDir = trueFwd.clone().addScaledVector(batDirRoot, axialTilt).normalize();

    // 依 orientHand 骨架正交基底：hand +Y = handFingerDir, hand +Z = batDirRoot, hand ±X = palmNormal
    const palmNormal = sd === 'l'
      ? new THREE.Vector3().crossVectors(handFingerDir, batDirRoot).normalize()
      : new THREE.Vector3().crossVectors(batDirRoot, handFingerDir).normalize();

    // 依實測骨架掌心錨點（自動納入 hand.scale 0.86 與球員體型縮放）精確反推手腕目標
    const cal = getCalibratedPalmAnchor(rig, sd, rBat);
    const palmSign = sd === 'l' ? 1 : -1;
    const rootScale = rig.root.scale ? rig.root.scale : new THREE.Vector3(1, 1, 1);
    const handRelScaleX = cal.worldScale.x / Math.max(0.2, rootScale.x);
    const handRelScaleY = cal.worldScale.y / Math.max(0.2, rootScale.y);
    const handRelScaleZ = cal.worldScale.z / Math.max(0.2, rootScale.z);
    const offY = cal.local.y * handRelScaleY;
    const offPalm = (cal.local.x * palmSign) * handRelScaleX;
    const offZ = cal.local.z * handRelScaleZ;

    const wristTarget = grip.clone()
      .addScaledVector(handFingerDir, -offY)
      .addScaledVector(palmNormal, -offPalm)
      .addScaledVector(batDirRoot, -offZ);

    if (clav) {
      solveCCDIK(
        rig,
        'hand_' + sd,
        [{ name: 'clavicle_' + sd, maxStep: 0.14, maxFromBind: 0.48 }],
        wristTarget,
        { iterations: 4, epsilon: 0.005 }
      );
      rig.root.updateMatrixWorld(true);
    }

    _mInv.copy(rig.root.matrixWorld).invert();
    const lenA = wp(ua, _vA).distanceTo(wp(la, _vB));
    const lenB = wp(la, _vB).distanceTo(wp(hd, _vC));
    solveLimb(rig, 'upperarm_' + sd, 'lowerarm_' + sd, 'hand_' + sd, wristTarget, elbowHint, lenA, lenB);

    solveCCDIK(
      rig,
      'hand_' + sd,
      [
        { name: 'lowerarm_' + sd, maxStep: 0.08 },
        { name: 'upperarm_' + sd, maxStep: 0.06 },
        ...(clav ? [{ name: 'clavicle_' + sd, maxStep: 0.06, maxFromBind: 0.50 }] : []),
      ],
      wristTarget,
      { iterations: 6, epsilon: 0.0015 }
    );

    rig.root.updateMatrixWorld(true);
    // Pass 2：依實際前臂方向對齊手掌並重算手腕目標點，同時降低手腕折角且維持掌心誤差 < 5mm
    _mInv.copy(rig.root.matrixWorld).invert();
    const solvedLa = wp(la, _vA).clone();
    const solvedHd = wp(hd, _vB).clone();
    const solvedForearm = solvedHd.sub(solvedLa);
    if (solvedForearm.lengthSq() > 1e-6) {
      solvedForearm.normalize();
      const perpF = solvedForearm.clone().addScaledVector(batDirRoot, -solvedForearm.dot(batDirRoot));
      if (perpF.lengthSq() > 1e-6) {
        perpF.normalize();
        const fTilt = clamp(solvedForearm.dot(batDirRoot), -0.48, 0.48);
        const alignedDir = perpF.addScaledVector(batDirRoot, fTilt).normalize();
        handFingerDir.lerp(alignedDir, isBuntTop ? 0.30 : 0.55).normalize();
        const palmNormal2 = sd === 'l'
          ? new THREE.Vector3().crossVectors(handFingerDir, batDirRoot).normalize()
          : new THREE.Vector3().crossVectors(batDirRoot, handFingerDir).normalize();
        const wristTarget2 = grip.clone()
          .addScaledVector(handFingerDir, -offY)
          .addScaledVector(palmNormal2, -offPalm)
          .addScaledVector(batDirRoot, -offZ);
        solveLimb(rig, 'upperarm_' + sd, 'lowerarm_' + sd, 'hand_' + sd, wristTarget2, elbowHint, lenA, lenB);
        solveCCDIK(
          rig,
          'hand_' + sd,
          [
            { name: 'lowerarm_' + sd, maxStep: 0.08 },
            { name: 'upperarm_' + sd, maxStep: 0.06 },
            ...(clav ? [{ name: 'clavicle_' + sd, maxStep: 0.05, maxFromBind: 0.50 }] : []),
          ],
          wristTarget2,
          { iterations: 5, epsilon: 0.0012 }
        );
        rig.root.updateMatrixWorld(true);
      }
    }
    orientHand(rig, sd, handFingerDir, batDirRoot, 0);

    // 精準 Swing-Twist 轉移：把 88% 前臂旋前／旋後扭轉從手腕轉移至前臂
    const bindH = rig.bindQuats && rig.bindQuats['hand_' + sd];
    if (bindH) {
      const qLocal = hd.quaternion.clone();
      if (qLocal.w < 0) qLocal.set(-qLocal.x, -qLocal.y, -qLocal.z, -qLocal.w);
      const twLen = Math.hypot(qLocal.y, qLocal.w);
      if (twLen > 1e-5) {
        const twistAng = 2 * Math.atan2(qLocal.y / twLen, qLocal.w / twLen);
        const shareAng = clamp(twistAng * 0.88, -2.1, 2.1);
        const qShare = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), shareAng);
        const qShareInv = qShare.clone().invert();
        la.quaternion.multiply(qShare).normalize();
        hd.quaternion.premultiply(qShareInv).normalize();
        la.updateMatrixWorld(true);
      }
    }

    if (rig.battingGloveShell) rig.battingGloveShell.visible = true;
    for (const fn of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
      for (let seg = 1; seg <= 3; seg++) {
        const fb = B[`${fn}_0${seg}_${sd}`];
        if (fb) fb.scale.set(1, 1, 1);
      }
    }

    // 傳入真實世界座標（公尺）進行五指圓柱貼合解算，徹底修正縮放比例誤差
    hd.updateMatrixWorld(true);
    const gripW = grip.clone().applyMatrix4(rig.root.matrixWorld);
    const tipW = grip.clone().add(batDirRoot).applyMatrix4(rig.root.matrixWorld);
    const batDirW = tipW.sub(gripW).normalize();

    solveFingerCylinderGrip(rig, sd, hd, gripW, batDirW, rBat, isBuntTop);
  }
  rig.root.updateMatrixWorld(true);
}

/**
 * 真實世界公尺三指節圓柱貼合握棒求解器：
 * 1. 所有距離均在世界空間（公尺）量測，確保指節外表面精準包覆球棒外緣 (rBat + rFinger)，絕不陷入木棒或懸空。
 * 2. 四指（食／中／無名／小指）沿真實解剖屈曲軸逐節包覆 270°；短打上手改採棒身後方托握護指姿態。
 * 3. 拇指三節以世界空間目標點反向包覆球棒前緣並扣壓於食指／中指外側。
 */
function solveFingerCylinderGrip(rig, sd, hd, gripW, batDirW, rBat = 0.0155, isBuntTop = false) {
  const B = rig.bones;
  const pp = rig._pose;
  if (!pp || !pp.fingers || !pp.fingers[sd]) return;

  const sign = sd === 'l' ? -1 : 1;
  const palmSign = sd === 'l' ? 1 : -1;
  const fingerMap = {};
  for (const f of pp.fingers[sd]) {
    fingerMap[`${f.finger}_${f.seg}`] = f;
  }

  for (const f of pp.fingers[sd]) {
    if (rig.bindQuats && rig.bindQuats[f.name]) {
      f.bone.quaternion.copy(rig.bindQuats[f.name]);
    }
  }
  hd.updateMatrixWorld(true);

  // 建立球棒在世界空間的局部正交基底（單位：公尺）
  const hdWorldQ = hd.getWorldQuaternion(new THREE.Quaternion());
  const uZ = batDirW.clone().normalize();
  const uPalm = new THREE.Vector3(palmSign, 0, 0).applyQuaternion(hdWorldQ);
  uPalm.addScaledVector(uZ, -uPalm.dot(uZ));
  if (uPalm.lengthSq() < 1e-6) uPalm.set(1, 0, 0);
  uPalm.normalize();
  const uFing = new THREE.Vector3(0, 1, 0).applyQuaternion(hdWorldQ);
  uFing.addScaledVector(uZ, -uFing.dot(uZ));
  uFing.addScaledVector(uPalm, -uFing.dot(uPalm));
  if (uFing.lengthSq() < 1e-6) uFing.crossVectors(uZ, uPalm).multiplyScalar(palmSign);
  uFing.normalize();

  const tmpP = new THREE.Vector3();
  const tmpRel = new THREE.Vector3();
  const qCand = new THREE.Quaternion();

  // 真實世界公尺目標半徑（木棒半徑 rBat + 指骨中心至表面半厚 3.4~4.6mm，緊貼零縫隙）
  const r1 = rBat + 0.0046;
  const r2 = rBat + 0.0040;
  const r3 = rBat + 0.0034;
  const rMinClear = rBat + 0.0025;

  const segRanges = isBuntTop
    ? [
        [0.55, 1.15], // 短打上手：托握護指，四指收於棒身後方
        [0.80, 1.38],
        [0.60, 1.18],
      ]
    : [
        [0.98, 1.62], // MCP: 緊壓棒頂繞過前緣，消除無名指／小指懸空
        [1.34, 1.92], // PIP: 緊扣球棒遠側
        [1.14, 1.78], // DIP: 指尖完全收攏緊貼棒底與掌心
      ];

  const rTgts = [r1, r2, r3];

  for (const fn of ['index', 'middle', 'ring', 'pinky']) {
    for (let seg = 1; seg <= 3; seg++) {
      const f = fingerMap[`${fn}_${seg}`];
      if (!f || !rig.bindQuats[f.name]) continue;
      const childName = seg < 3 ? `${fn}_0${seg + 1}_${sd}` : `${fn}_04_leaf_${sd}`;
      const child = B[childName];
      if (!child) continue;

      const bindQ = rig.bindQuats[f.name];
      const [minA, maxA] = segRanges[seg - 1];
      const rTgt = rTgts[seg - 1];

      let bestAng = (minA + maxA) * 0.5;
      let bestErr = Infinity;
      const steps = 22;
      for (let k = 0; k <= steps; k++) {
        const ang = minA + ((maxA - minA) * k) / steps;
        qCand.setFromAxisAngle(f.axis, sign * ang);
        f.bone.quaternion.copy(bindQ).multiply(qCand);
        f.bone.updateMatrixWorld(true);

        child.getWorldPosition(tmpP);
        tmpRel.copy(tmpP).sub(gripW);
        const along = tmpRel.dot(uZ);
        tmpRel.addScaledVector(uZ, -along);
        const dist = tmpRel.length();
        const onPalm = tmpRel.dot(uPalm);
        const onFing = tmpRel.dot(uFing);

        let err = Math.abs(dist - rTgt);
        if (dist < rMinClear) err += (rMinClear - dist) * 6.0;
        if (!isBuntTop) {
          if (seg === 1 && onFing < 0.004) err += (0.004 - onFing) * 1.4;
          if (seg === 2 && onPalm < 0.008) err += (0.008 - onPalm) * 1.8;
          if (seg === 3 && onFing > 0.006) err += (onFing - 0.006) * 2.0;
        } else {
          if (seg === 2 && onPalm < 0.004) err += (0.004 - onPalm) * 1.2;
        }

        if (err < bestErr) {
          bestErr = err;
          bestAng = ang;
        }
      }

      qCand.setFromAxisAngle(f.axis, sign * bestAng);
      f.bone.quaternion.copy(bindQ).multiply(qCand);
      f.bone.updateMatrixWorld(true);
    }
  }

  // 拇指三節：以真實世界公尺目標點包覆球棒上緣／前緣並扣壓食指外側
  const thumbTargets = isBuntTop
    ? [
        gripW.clone().addScaledVector(uZ, 0.022).addScaledVector(uPalm, rBat + 0.006).addScaledVector(uFing, -0.016),
        gripW.clone().addScaledVector(uZ, 0.016).addScaledVector(uPalm, rBat + 0.009).addScaledVector(uFing, 0.004),
        gripW.clone().addScaledVector(uZ, 0.008).addScaledVector(uPalm, rBat + 0.008).addScaledVector(uFing, 0.020),
      ]
    : [
        gripW.clone().addScaledVector(uZ, 0.026).addScaledVector(uPalm, rBat + 0.006).addScaledVector(uFing, -0.012),
        gripW.clone().addScaledVector(uZ, 0.020).addScaledVector(uPalm, rBat + 0.010).addScaledVector(uFing, 0.010),
        gripW.clone().addScaledVector(uZ, 0.006).addScaledVector(uPalm, rBat + 0.009).addScaledVector(uFing, 0.024),
      ];

  const qParentInv = new THREE.Quaternion();
  const boneWorldQ = new THREE.Quaternion();
  const curDir = new THREE.Vector3();
  const desDir = new THREE.Vector3();
  const qDeltaW = new THREE.Quaternion();
  const pJoint = new THREE.Vector3();
  const pNext = new THREE.Vector3();

  for (let seg = 1; seg <= 3; seg++) {
    const bone = B[`thumb_0${seg}_${sd}`];
    const nextBone = seg < 3 ? B[`thumb_0${seg + 1}_${sd}`] : B[`thumb_04_leaf_${sd}`];
    if (!bone || !nextBone) continue;

    bone.updateMatrixWorld(true);
    bone.getWorldPosition(pJoint);
    nextBone.getWorldPosition(pNext);
    curDir.subVectors(pNext, pJoint);
    desDir.subVectors(thumbTargets[seg - 1], pJoint);
    if (curDir.lengthSq() < 1e-8 || desDir.lengthSq() < 1e-8) continue;
    curDir.normalize();
    desDir.normalize();

    qDeltaW.setFromUnitVectors(curDir, desDir);
    bone.parent.getWorldQuaternion(qParentInv).invert();
    bone.getWorldQuaternion(boneWorldQ);
    bone.quaternion.copy(qParentInv.multiply(qDeltaW).multiply(boneWorldQ)).normalize();
    bone.updateMatrixWorld(true);
  }
}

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

export function solveFirstBaseStretchIK(rig, stretchFrac, throwsLeft, ballWorldPos) {
  if (!rig || !rig.bones) return;
  prepRig(rig);
  const B = rig.bones;
  const s = smooth(clamp(stretchFrac, 0, 1));
  const gSide = throwsLeft ? -1 : 1; // +1 = 左手戴手套（右投，右腳踩壘、左腳往前跨）

  const gUpper = throwsLeft ? 'upperarm_r' : 'upperarm_l';
  const gLower = throwsLeft ? 'lowerarm_r' : 'lowerarm_l';
  const gHand  = throwsLeft ? 'hand_r' : 'hand_l';
  const gClav  = throwsLeft ? 'clavicle_r' : 'clavicle_l';
  const tUpper = throwsLeft ? 'upperarm_l' : 'upperarm_r';
  const tLower = throwsLeft ? 'lowerarm_l' : 'lowerarm_r';
  const tHand  = throwsLeft ? 'hand_l' : 'hand_r';

  // 踩壘跨步拉長：手套側前腳往前大步跨出、另一腳留在壘包上、軀幹前傾盯球
  const strideThigh = throwsLeft ? 'thigh_r' : 'thigh_l';
  const strideCalf  = throwsLeft ? 'calf_r'  : 'calf_l';
  const anchorThigh = throwsLeft ? 'thigh_l' : 'thigh_r';
  const anchorCalf  = throwsLeft ? 'calf_l'  : 'calf_r';
  if (B[strideThigh]) B[strideThigh].rotation.x -= 0.42 * s;
  if (B[strideCalf])  B[strideCalf].rotation.x  += 0.35 * s;
  if (B[anchorThigh]) B[anchorThigh].rotation.x += 0.32 * s;
  if (B[anchorCalf])  B[anchorCalf].rotation.x  += 0.14 * s;

  if (B.spine_01) B.spine_01.rotation.x += 0.32 * s;
  if (B.spine_02) B.spine_02.rotation.x += 0.16 * s;
  if (B.neck_01)  B.neck_01.rotation.x  -= 0.30 * s;
  if (B.Head)     B.Head.rotation.x     -= 0.16 * s;
  rig.root.updateMatrixWorld(true);

  if (!B[gUpper] || !B[gLower] || !B[gHand]) return;
  _mInv.copy(rig.root.matrixWorld).invert();
  const wp = (b, out) => b.getWorldPosition(out || new THREE.Vector3()).applyMatrix4(_mInv);
  const gLenA = wp(B[gUpper], _vA).distanceTo(wp(B[gLower], _vB));
  const gLenB = wp(B[gLower], _vB).distanceTo(wp(B[gHand], _vC));

  // 手套直直朝前方迎球伸展；若傳入來球座標，則微調高度與左右對準進手套位置（絕不縮回脖子）
  const gTarget = new THREE.Vector3(gSide * 0.12, lerp(1.08, 1.24, s), lerp(0.42, 0.86, s));
  if (ballWorldPos) {
    const bLocal = ballWorldPos.clone().applyMatrix4(_mInv);
    if (bLocal.z > 0.1 && bLocal.length() < 6.5) {
      gTarget.x = lerp(gTarget.x, clamp(bLocal.x, -0.42, 0.42), 0.55 * s);
      gTarget.y = lerp(gTarget.y, clamp(bLocal.y, 0.72, 1.62), 0.65 * s);
      gTarget.z = lerp(gTarget.z, clamp(bLocal.z, 0.48, 0.90), 0.50 * s);
    }
  }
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
