// bb3d-replaycap.js — 重播用的「整個畫面」快照：所有球員的位置與骨架姿勢、球、轉播鏡頭（支援鏡頭硬切標記不內插）
// 錄下投球到守備、跑壘結束的每一格（約每秒 30 格），重播時原樣擺回去。
// 打完之後換了打者、跑者，舊的模型還留在記憶體：重播時暫時放回場上，播完再收走。
import * as THREE from 'three';

const CORE = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r',
  'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const NB = CORE.length;
const SIZE = 8 + 3 + NB * 4 + 8; // 根節點 7＋顯示 1、骨盆位置 3、骨頭四元數、球棒 8

const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _sv = new THREE.Vector3();
const _interpScratch = new Float32Array(SIZE);
const _nextMapScratch = new Map();
export function makeReplayCapture({ actorsGroup, ballMesh, camera, getRigs, getCamCutId }) {
  let live = null; // 重播開始前場上每個模型的顯示狀態
  const readded = new Set();
  const armSmooth = new Map(); // 重播慢動作專用：平滑捕手與野手手臂骨骼，徹底消除接球手部抽搐
  const ARM_IDXS = new Set([8, 9, 10, 11, 12, 13]); // upperarm_l..hand_r

  function capture() {
    const ents = [];
    for (const r of getRigs()) {
      if (!r || !r.root || !r.root.parent || !r.root.visible) continue;
      const d = new Float32Array(SIZE);
      const R = r.root;
      d.set([R.position.x, R.position.y, R.position.z, R.quaternion.x, R.quaternion.y, R.quaternion.z, R.quaternion.w, 1], 0);
      const pel = r.bones && r.bones.pelvis;
      if (pel) d.set([pel.position.x, pel.position.y, pel.position.z], 8);
      for (let i = 0; i < NB; i++) {
        const b = r.bones && r.bones[CORE[i]];
        if (b) d.set([b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], 11 + i * 4);
      }
      const bat = r.batMesh;
      if (bat) {
        const o = 11 + NB * 4;
        d.set([bat.parent === R ? 1 : 0, bat.position.x, bat.position.y, bat.position.z,
          bat.quaternion.x, bat.quaternion.y, bat.quaternion.z, bat.quaternion.w], o);
        ents.push({ rig: r, d, batVis: bat.visible, batParent: bat.parent });
      } else ents.push({ rig: r, d });
    }
    // 打者球棒的甜蜜點（離棒尾約 0.7 公尺）：重播時讓球剛好打在這裡
    let sweet = null, sweetLeft = false;
    for (const e of ents) {
      const r = e.rig;
      if (r.root.userData.role === 'batter' && r.batMesh && r.batMesh.visible) {
        r.batMesh.updateWorldMatrix(true, false);
        _sv.set(0, 0.70, 0).applyMatrix4(r.batMesh.matrixWorld);
        sweet = [_sv.x, _sv.y, _sv.z];
        sweetLeft = Boolean(r.root.userData.batsLeft);
      }
    }
    return {
      ents,
      sweet,
      batsLeft: sweetLeft,
      camCutId: typeof getCamCutId === 'function' ? getCamCutId() : 0,
      ball: { vis: ballMesh.visible, x: ballMesh.position.x, y: ballMesh.position.y, z: ballMesh.position.z },
      cam: [camera.position.x, camera.position.y, camera.position.z,
        camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w, camera.fov]
    };
  }

  function apply(snap, useCam, next, alpha) {
    const a = next && alpha > 0 ? alpha : 0;
    _nextMapScratch.clear();
    if (a > 0) next.ents.forEach((e) => _nextMapScratch.set(e.rig, e.d));
    if (!live) {
      live = new Map();
      actorsGroup.children.forEach((c) => live.set(c, c.visible));
    }
    actorsGroup.children.forEach((c) => { c.visible = false; });
    for (const e of snap.ents) {
      const r = e.rig, R = r.root, d0 = e.d, d1 = _nextMapScratch.get(r);
      // 兩格之間內插：零配置複用緩衝、最短路徑四元數球面內插（防止捕手手部翻轉抖動與 GC 尖峰）
      let d = d0;
      if (d1) {
        _interpScratch.set(d0);
        d = _interpScratch;
        for (let i = 0; i < 3; i++) d[i] = d0[i] + (d1[i] - d0[i]) * a;
        for (let i = 8; i < 11; i++) d[i] = d0[i] + (d1[i] - d0[i]) * a;
        const slq = (o) => {
          _qa.set(d0[o], d0[o + 1], d0[o + 2], d0[o + 3]);
          _qb.set(d1[o], d1[o + 1], d1[o + 2], d1[o + 3]);
          if (_qa.dot(_qb) < 0) _qb.set(-_qb.x, -_qb.y, -_qb.z, -_qb.w);
          _qa.slerp(_qb, a);
          d[o] = _qa.x; d[o + 1] = _qa.y; d[o + 2] = _qa.z; d[o + 3] = _qa.w;
        };
        slq(3);
        for (let i = 0; i < NB; i++) slq(11 + i * 4);
        const ob = 11 + NB * 4;
        if (d0[ob] === d1[ob]) { for (let i = 1; i < 4; i++) d[ob + i] = d0[ob + i] + (d1[ob + i] - d0[ob + i]) * a; slq(ob + 4); }
      }
      if (R.parent !== actorsGroup) { actorsGroup.add(R); readded.add(R); }
      // 投球那一段從捕手後方看：主審會擋住好球帶，先藏起來
      R.visible = useCam || R.userData.role !== 'umpire';
      R.position.set(d[0], d[1], d[2]);
      R.quaternion.set(d[3], d[4], d[5], d[6]);
      if (r.bones && r.bones.pelvis) r.bones.pelvis.position.set(d[8], d[9], d[10]);
      const role = R.userData && R.userData.role;
      const smoothArms = (role === 'catcher' || role === 'fielder');
      for (let i = 0; i < NB; i++) {
        const b = r.bones && r.bones[CORE[i]];
        if (!b) continue;
        const o = 11 + i * 4;
        if (smoothArms && ARM_IDXS.has(i)) {
          _qa.set(d[o], d[o + 1], d[o + 2], d[o + 3]);
          let prevQ = armSmooth.get(b);
          if (!prevQ) { prevQ = _qa.clone(); armSmooth.set(b, prevQ); }
          else prevQ.slerp(_qa, 0.34);
          b.quaternion.copy(prevQ);
        } else {
          b.quaternion.set(d[o], d[o + 1], d[o + 2], d[o + 3]);
        }
      }
      if (r.batMesh && e.batParent) {
        const o = 11 + NB * 4;
        if (r.batMesh.parent !== e.batParent) e.batParent.add(r.batMesh);
        r.batMesh.position.set(d[o + 1], d[o + 2], d[o + 3]);
        r.batMesh.quaternion.set(d[o + 4], d[o + 5], d[o + 6], d[o + 7]);
        r.batMesh.visible = e.batVis;
      }
    }
    if (useCam && snap.cam) {
      const c = snap.cam, c1 = a > 0 && next && next.cam ? next.cam : c;
      const posJump = Math.hypot(c1[0] - c[0], c1[1] - c[1], c1[2] - c[2]);
      _qa.set(c[3], c[4], c[5], c[6]); _qb.set(c1[3], c1[4], c1[5], c1[6]);
      const qDot = Math.abs(_qa.dot(_qb));
      const fovJump = Math.abs(c1[7] - c[7]);
      const cutChanged = next && snap.camCutId != null && next.camCutId != null && snap.camCutId !== next.camCutId;
      // 鏡頭硬切處絕不內插（避免從鏡頭 A 飛到鏡頭 B 拍到燈柱與計分板）
      const isHardCut = Boolean(cutChanged || posJump > 1.8 || qDot < 0.985 || fovJump > 5 || (next && snap.phase !== next.phase));
      if (isHardCut) {
        const pick = a < 0.5 ? c : c1;
        camera.position.set(pick[0], pick[1], pick[2]);
        camera.quaternion.set(pick[3], pick[4], pick[5], pick[6]);
        if (Math.abs(camera.fov - pick[7]) > 1e-4) { camera.fov = pick[7]; camera.updateProjectionMatrix(); }
      } else {
        camera.position.set(c[0] + (c1[0] - c[0]) * a, c[1] + (c1[1] - c[1]) * a, c[2] + (c1[2] - c[2]) * a);
        camera.quaternion.copy(_qa.slerp(_qb, a));
        const fov = c[7] + (c1[7] - c[7]) * a;
        if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
      }
    }
    const b0 = snap.ball, b1 = a > 0 ? next.ball : null;
    if (b1 && b0.vis && b1.vis) return { vis: true, x: b0.x + (b1.x - b0.x) * a, y: b0.y + (b1.y - b0.y) * a, z: b0.z + (b1.z - b0.z) * a };
    return b0;
  }

  // 重播結束：把暫時放回場上的舊模型收走，其他模型恢復原本的顯示狀態
  function end() {
    if (!live) return;
    for (const R of readded) if (!live.has(R)) actorsGroup.remove(R);
    readded.clear();
    armSmooth.clear();
    live.forEach((vis, c) => { c.visible = vis; });
    live = null;
  }

  return { capture, apply, end, isActive: () => Boolean(live) };
}
