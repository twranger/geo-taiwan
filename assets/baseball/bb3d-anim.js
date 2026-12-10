/* bb3d-anim.js — 3D 棒球員程式化關鍵影格動作系統（投、打、跑、滑、守、慶祝、主審手勢） */

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function resetJoints(rig) {
  const j = rig.joints;
  j.hips.position.set(0, 0.72, 0);
  j.hips.rotation.set(0, 0, 0);
  j.torso.rotation.set(0, 0, 0);
  j.head.rotation.set(0, 0, 0);
  j.armL.shoulder.rotation.set(0, 0, 0.12);
  j.armL.elbow.rotation.set(-0.2, 0, 0);
  j.armR.shoulder.rotation.set(0, 0, -0.12);
  j.armR.elbow.rotation.set(-0.2, 0, 0);
  j.legL.hip.rotation.set(0, 0, 0);
  j.legL.knee.rotation.set(0, 0, 0);
  j.legR.hip.rotation.set(0, 0, 0);
  j.legR.knee.rotation.set(0, 0, 0);
  if (rig.equip.bat) {
    rig.equip.bat.rotation.set(0.15, 0, 0);
    rig.equip.bat.position.set(0, 0, 0);
  }
}

export function poseIdle(rig, timeSec) {
  resetJoints(rig);
  const j = rig.joints;
  const phase = timeSec * (2.2 + (rig.meta.seed % 5) * 0.14) + rig.meta.seed;
  const breath = Math.sin(phase) * 0.025;
  j.hips.position.y = 0.72 + breath * 0.5;
  j.torso.rotation.x = 0.06 + breath;

  if (rig.meta.role === 'catcher') {
    j.hips.position.y = 0.48;
    j.torso.rotation.x = 0.38;
    j.legL.hip.rotation.set(-1.15, 0, -0.22);
    j.legL.knee.rotation.x = 1.65;
    j.legR.hip.rotation.set(-1.15, 0, 0.22);
    j.legR.knee.rotation.x = 1.65;
    j.armL.shoulder.rotation.set(-0.95, 0, 0.1);
    j.armL.elbow.rotation.x = -0.35;
    j.armR.shoulder.rotation.set(-0.4, 0, -0.25);
    return;
  }

  if (rig.meta.role === 'batter') {
    const dir = rig.meta.bats === 'L' ? -1 : 1;
    const waggle = Math.sin(phase * 1.45) * 0.09;
    j.hips.rotation.y = dir * 0.35;
    j.torso.rotation.y = dir * 0.42;
    j.torso.rotation.x = 0.1;
    j.head.rotation.y = -dir * 0.72;
    j.legL.hip.rotation.set(-0.18, 0, -0.1);
    j.legL.knee.rotation.x = 0.24;
    j.legR.hip.rotation.set(-0.18, 0, 0.1);
    j.legR.knee.rotation.x = 0.24;

    const backArm = dir > 0 ? j.armR : j.armL;
    const leadArm = dir > 0 ? j.armL : j.armR;
    backArm.shoulder.rotation.set(-1.35 + waggle, 0, -dir * 0.45);
    backArm.elbow.rotation.x = -1.15;
    leadArm.shoulder.rotation.set(-1.05 + waggle * 0.7, dir * 0.55, dir * 0.2);
    leadArm.elbow.rotation.x = -0.85;
    if (rig.equip.bat) {
      rig.equip.bat.rotation.set(-0.45 + waggle, 0, -dir * 0.32);
    }
    return;
  }

  if (rig.meta.role === 'pitcher') {
    // 投手待機雙手合胸口
    j.armL.shoulder.rotation.set(-0.75, 0.45, 0.1);
    j.armL.elbow.rotation.x = -0.95;
    j.armR.shoulder.rotation.set(-0.75, -0.45, -0.1);
    j.armR.elbow.rotation.x = -0.95;
    return;
  }

  // 野手微蹲守備準備
  j.hips.position.y = 0.66 + breath * 0.4;
  j.torso.rotation.x = 0.22;
  j.legL.hip.rotation.set(-0.28, 0, -0.12);
  j.legL.knee.rotation.x = 0.42;
  j.legR.hip.rotation.set(-0.28, 0, 0.12);
  j.legR.knee.rotation.x = 0.42;
  j.armL.shoulder.rotation.set(-0.55, 0, 0.22);
  j.armR.shoulder.rotation.set(-0.55, 0, -0.22);
}

// 投球動作（支援上肩／側投、左投鏡像、固定式／揮臂式）
export function posePitch(rig, tRaw, stretchMode) {
  resetJoints(rig);
  const t = clamp01(tRaw);
  const j = rig.joints;
  const dir = rig.meta.throws === 'L' ? -1 : 1; // 右投 +1，左投 -1
  const sidearm = rig.meta.pitchStyle === 'sidearm';
  const throwArm = dir > 0 ? j.armR : j.armL;
  const gloveArm = dir > 0 ? j.armL : j.armR;
  const leadLeg = dir > 0 ? j.legL : j.legR;
  const pivotLeg = dir > 0 ? j.legR : j.legL;

  if (t < 0.42) {
    // 1. 抬腿蓄力
    const p = smooth(t / 0.42);
    const lift = stretchMode ? 0.85 : 1.15;
    j.hips.rotation.y = dir * 0.65 * p;
    j.torso.rotation.y = dir * 0.25 * p;
    leadLeg.hip.rotation.x = -lift * p;
    leadLeg.knee.rotation.x = 1.45 * p;
    throwArm.shoulder.rotation.set(-0.85 * p, 0, -dir * 0.25 * p);
    throwArm.elbow.rotation.x = -0.9 * p;
    gloveArm.shoulder.rotation.set(-0.95 * p, dir * 0.4 * p, 0);
    gloveArm.elbow.rotation.x = -1.0 * p;
  } else if (t < 0.74) {
    // 2. 跨步揮臂出手
    const p = smooth((t - 0.42) / 0.32);
    j.hips.position.y = lerp(0.72, 0.58, p);
    j.hips.position.z = lerp(0, 0.55, p);
    j.hips.rotation.y = lerp(dir * 0.65, -dir * 0.38, p);
    j.torso.rotation.x = lerp(0.05, 0.36, p);
    j.torso.rotation.y = lerp(dir * 0.25, -dir * 0.45, p);
    leadLeg.hip.rotation.x = lerp(-1.05, -0.55, p);
    leadLeg.knee.rotation.x = lerp(1.3, 0.45, p);
    pivotLeg.hip.rotation.x = lerp(0, 0.55, p);

    if (sidearm) {
      throwArm.shoulder.rotation.set(lerp(-0.4, -1.25, p), 0, -dir * lerp(1.35, 0.35, p));
    } else {
      throwArm.shoulder.rotation.set(lerp(-2.55, -0.55, p), 0, -dir * lerp(0.45, 0.15, p));
    }
    throwArm.elbow.rotation.x = lerp(-0.95, -0.15, p);
    gloveArm.shoulder.rotation.set(-0.55, -dir * 0.35, dir * 0.45);
  } else {
    // 3. 出手跟隨收尾
    const p = smooth((t - 0.74) / 0.26);
    j.hips.position.y = lerp(0.58, 0.66, p);
    j.hips.position.z = lerp(0.55, 0.68, p);
    j.hips.rotation.y = -dir * lerp(0.38, 0.52, p);
    j.torso.rotation.x = lerp(0.36, 0.44, p);
    leadLeg.hip.rotation.x = -0.45;
    leadLeg.knee.rotation.x = 0.48;
    pivotLeg.hip.rotation.x = lerp(0.55, 0.88, p);
    pivotLeg.knee.rotation.x = 0.65 * p;
    throwArm.shoulder.rotation.set(lerp(-0.55, 0.35, p), dir * 0.55 * p, dir * 0.42 * p);
    throwArm.elbow.rotation.x = -0.45;
  }
}

// 揮棒動作（大棒 power、輕打 contact、短打 bunt、揮空失衡 whiff）
export function poseSwing(rig, tRaw, mode) {
  resetJoints(rig);
  const t = clamp01(tRaw);
  const j = rig.joints;
  const dir = rig.meta.bats === 'L' ? -1 : 1;
  const backArm = dir > 0 ? j.armR : j.armL;
  const leadArm = dir > 0 ? j.armL : j.armR;

  if (mode === 'bunt') {
    j.hips.position.y = 0.62;
    j.hips.rotation.y = 0;
    j.torso.rotation.x = 0.34;
    j.legL.hip.rotation.x = -0.45; j.legL.knee.rotation.x = 0.65;
    j.legR.hip.rotation.x = -0.45; j.legR.knee.rotation.x = 0.65;
    backArm.shoulder.rotation.set(-1.1, 0, -dir * 0.2);
    leadArm.shoulder.rotation.set(-1.1, 0, dir * 0.2);
    if (rig.equip.bat) rig.equip.bat.rotation.set(0.05, 0, dir * 1.48);
    return;
  }

  const powerBoost = mode === 'power' ? 1.2 : 1.0;
  const whiff = mode === 'whiff';

  if (t < 0.22) {
    // 蓄力拉棒
    const p = smooth(t / 0.22);
    j.hips.rotation.y = dir * lerp(0.35, 0.62, p);
    j.torso.rotation.y = dir * lerp(0.42, 0.72, p);
    j.head.rotation.y = -dir * 0.85;
    backArm.shoulder.rotation.set(-1.55, 0, -dir * 0.58);
    backArm.elbow.rotation.x = -1.25;
    leadArm.shoulder.rotation.set(-1.15, dir * 0.65, 0);
    if (rig.equip.bat) rig.equip.bat.rotation.set(-0.65, 0, -dir * 0.45);
  } else if (t < 0.58) {
    // 爆發揮棒擊球區
    const p = smooth((t - 0.22) / 0.36);
    j.hips.rotation.y = dir * lerp(0.62, -0.78 * powerBoost, p);
    j.torso.rotation.y = dir * lerp(0.72, -0.95 * powerBoost, p);
    j.torso.rotation.x = lerp(0.08, 0.22, p);
    j.head.rotation.y = dir * lerp(-0.85, 0.55, p);
    backArm.shoulder.rotation.set(lerp(-1.55, -1.25, p), dir * lerp(0, 0.85, p), -dir * lerp(0.58, -0.45, p));
    backArm.elbow.rotation.x = lerp(-1.25, -0.25, p);
    leadArm.shoulder.rotation.set(-1.2, dir * lerp(0.65, -0.75, p), 0);
    if (rig.equip.bat) {
      rig.equip.bat.rotation.set(lerp(-0.65, 0.35, p), 0, dir * lerp(-0.45, 1.45, p));
    }
  } else {
    // 跟隨收棒（揮空時重心前傾失去平衡）
    const p = smooth((t - 0.58) / 0.42);
    j.hips.rotation.y = -dir * (0.85 + (whiff ? 0.35 * p : 0.1 * p));
    j.torso.rotation.y = -dir * (1.05 + (whiff ? 0.35 * p : 0.15 * p));
    j.torso.rotation.x = whiff ? lerp(0.22, 0.48, p) : 0.16;
    j.hips.position.y = whiff ? lerp(0.72, 0.58, p) : 0.72;
    backArm.shoulder.rotation.set(-1.85, dir * 0.75, dir * 0.45);
    backArm.elbow.rotation.x = -0.8;
    leadArm.shoulder.rotation.set(-1.6, -dir * 0.7, 0);
    if (rig.equip.bat) rig.equip.bat.rotation.set(-0.5, 0, dir * 1.9);
  }
}

export function poseRun(rig, timeSec, speedFactor) {
  resetJoints(rig);
  const j = rig.joints;
  const spd = speedFactor || 1.0;
  const cyc = timeSec * 12.5 * spd + rig.meta.seed;
  const s = Math.sin(cyc);
  const c = Math.cos(cyc);

  j.hips.position.y = 0.68 + Math.abs(c) * 0.09;
  j.torso.rotation.x = 0.26 * spd;
  j.torso.rotation.y = s * 0.18;
  j.legL.hip.rotation.x = s * 0.85;
  j.legL.knee.rotation.x = Math.max(0.1, -c * 1.15);
  j.legR.hip.rotation.x = -s * 0.85;
  j.legR.knee.rotation.x = Math.max(0.1, c * 1.15);

  j.armL.shoulder.rotation.x = -s * 0.85;
  j.armL.elbow.rotation.x = -1.15;
  j.armR.shoulder.rotation.x = s * 0.85;
  j.armR.elbow.rotation.x = -1.15;
}

export function poseSlide(rig, headFirst) {
  resetJoints(rig);
  const j = rig.joints;
  if (headFirst) {
    j.hips.position.y = 0.24;
    j.hips.rotation.x = 1.38;
    j.armL.shoulder.rotation.x = -2.6;
    j.armR.shoulder.rotation.x = -2.6;
    j.legL.knee.rotation.x = 0.35;
    j.legR.knee.rotation.x = 0.45;
  } else {
    j.hips.position.y = 0.26;
    j.hips.rotation.x = -1.12;
    j.legL.hip.rotation.x = -0.2;
    j.legR.hip.rotation.x = -0.65;
    j.legR.knee.rotation.x = 1.3;
    j.armL.shoulder.rotation.set(-0.4, 0, 0.7);
    j.armR.shoulder.rotation.set(-0.4, 0, -0.7);
  }
}

export function poseField(rig, kind, tRaw) {
  resetJoints(rig);
  const j = rig.joints;
  const t = clamp01(tRaw);
  const gloveArm = rig.meta.throws === 'L' ? j.armR : j.armL;
  const throwArm = rig.meta.throws === 'L' ? j.armL : j.armR;

  if (kind === 'ground') {
    // 蹲低接滾地球
    j.hips.position.y = 0.46;
    j.torso.rotation.x = 0.62;
    j.legL.hip.rotation.set(-0.85, 0, -0.2); j.legL.knee.rotation.x = 1.15;
    j.legR.hip.rotation.set(-0.85, 0, 0.2); j.legR.knee.rotation.x = 1.15;
    gloveArm.shoulder.rotation.set(-0.75, 0, 0.1);
    throwArm.shoulder.rotation.set(-0.65, 0, -0.1);
  } else if (kind === 'fly') {
    // 舉手套接高飛球
    j.torso.rotation.x = -0.18;
    j.head.rotation.x = -0.45;
    gloveArm.shoulder.rotation.set(-2.45, 0, 0.2);
    gloveArm.elbow.rotation.x = -0.2;
    throwArm.shoulder.rotation.set(-1.4, 0, -0.35);
  } else if (kind === 'jump') {
    const hop = Math.sin(t * Math.PI) * 0.85;
    j.hips.position.y = 0.72 + hop;
    gloveArm.shoulder.rotation.set(-2.85, 0, 0.15);
    j.legL.knee.rotation.x = 0.55;
    j.legR.knee.rotation.x = 0.75;
  } else if (kind === 'dive') {
    j.hips.position.y = 0.30;
    j.hips.rotation.z = 1.18;
    gloveArm.shoulder.rotation.set(-2.6, 0, 0.2);
  } else if (kind === 'throw') {
    posePitch(rig, t, true);
  }
}

export function poseEmote(rig, kind, timeSec) {
  resetJoints(rig);
  const j = rig.joints;
  const pulse = Math.sin(timeSec * 8 + rig.meta.seed);
  if (kind === 'celebrate') {
    j.hips.position.y = 0.72 + Math.abs(pulse) * 0.22;
    j.armL.shoulder.rotation.set(-2.65, 0, 0.35);
    j.armR.shoulder.rotation.set(-2.65, 0, -0.35);
    j.head.rotation.x = -0.15;
  } else if (kind === 'fistpump') {
    j.torso.rotation.y = -0.25;
    j.armR.shoulder.rotation.set(-1.95 + pulse * 0.25, 0, -0.35);
    j.armR.elbow.rotation.x = -1.2;
    j.armL.shoulder.rotation.set(-0.6, 0, 0.3);
  } else if (kind === 'frustrated') {
    j.torso.rotation.x = 0.26;
    j.head.rotation.x = 0.42;
    j.armL.shoulder.rotation.set(0.1, 0, 0.18);
    j.armR.shoulder.rotation.set(0.1, 0, -0.18);
  } else if (kind === 'umpOut') {
    j.torso.rotation.y = -0.35;
    j.armR.shoulder.rotation.set(-2.1, 0, -0.25);
    j.armR.elbow.rotation.x = -1.1;
  } else if (kind === 'umpSafe') {
    j.hips.position.y = 0.62;
    j.armL.shoulder.rotation.set(-0.35, 0, 1.38);
    j.armR.shoulder.rotation.set(-0.35, 0, -1.38);
  }
}
