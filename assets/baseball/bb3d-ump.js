// bb3d-ump.js — 裁判手勢：好球、三振、出局、安全上壘
// 用法：先照常擺好待機姿勢（Idle 動畫），再呼叫 applyUmpCall(rig, kind, t) 蓋掉手臂。
// t＝手勢開始後經過的秒數。手臂方向以角色自己的座標表示：+X 是角色的左邊、+Z 是前方、+Y 是上方。
import * as THREE from 'three';
import { prepRig, aimBone, curlFingers } from './bb3d-pose.js';

const ARM = ['upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'hand_l', 'hand_r'];
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

// 每個手勢的關鍵姿勢：[上臂方向, 前臂方向, 彎曲平面法線]
const POSES = {
  // 好球：右手握拳往旁邊一敲（像敲門），手肘彎 90 度、拳頭在耳朵旁
  strike: { r: [V(-1, 0.25, 0.25), V(0, 1, 0.15), V(0, 0, -1)] },
  // 三振：右手往右側用力伸直出拳
  strikeout: { r: [V(-1, 0.1, 0.35), V(-1, 0.12, 0.2), V(0, 0, -1)] },
  // 出局：右拳舉到頭旁，跟好球一樣但更高、更用力
  out: { r: [V(-0.85, 0.55, 0.2), V(0, 1, 0.1), V(0, 0, -1)] },
  // 安全上壘：雙手往兩側平伸
  safe: { l: [V(1, 0.02, 0.25), V(1, 0, 0.3), V(0, 0, 1)], r: [V(-1, 0.02, 0.25), V(-1, 0, 0.3), V(0, 0, -1)] }
};

const _saved = new Map();

// 手勢的力道：0.18 秒舉起、停一下、慢慢放下；好球和出局在中段多「敲」一下
function weight(kind, t) {
  const total = kind === 'safe' ? 1.5 : 1.3;
  if (t < 0 || t > total) return 0;
  const up = Math.min(1, t / 0.18);
  const down = t > total - 0.35 ? Math.max(0, (total - t) / 0.35) : 1;
  return up * down;
}

export function applyUmpCall(rig, kind, t) {
  const P = POSES[kind];
  if (!rig || !rig.bones || !P) return false;
  const w = weight(kind, t);
  if (w <= 0) return false;
  // 第一次用會先把骨架歸回 T-pose 量骨長，這一格不畫手勢（避免閃一下 T-pose）
  if (!rig._pose) { prepRig(rig); return false; }
  // 先記下動畫給的手臂姿勢，再算出手勢姿勢，最後依力道混合
  ARM.forEach((n) => { const b = rig.bones[n]; if (b) _saved.set(n, b.quaternion.clone()); });
  rig.root.updateMatrixWorld(true);
  for (const sd of ['l', 'r']) {
    const p = P[sd];
    if (!p) continue;
    // 敲擊：拳頭往下帶一點再回來
    let fore = p[1];
    if ((kind === 'strike' || kind === 'out') && t > 0.2 && t < 0.5) {
      const k = Math.sin((t - 0.2) / 0.3 * Math.PI);
      fore = p[1].clone().lerp(V(-0.6, 0.6, 0.3), k * 0.6).normalize();
    }
    aimBone(rig, 'upperarm_' + sd, p[0], p[2]);
    rig.root.updateMatrixWorld(true);
    aimBone(rig, 'lowerarm_' + sd, fore, p[2]);
    rig.root.updateMatrixWorld(true);
  }
  if (kind !== 'safe') curlFingers(rig, 'r', 1.0);
  ARM.forEach((n) => {
    const b = rig.bones[n], q0 = _saved.get(n);
    if (b && q0) b.quaternion.copy(q0.slerp(b.quaternion.clone(), w));
  });
  rig.root.updateMatrixWorld(true);
  return true;
}
