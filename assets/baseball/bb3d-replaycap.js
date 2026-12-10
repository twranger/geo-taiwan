// bb3d-replaycap.js — 重播用的「整個畫面」快照：所有球員的位置與骨架姿勢、球、轉播鏡頭
// 錄下投球到守備、跑壘結束的每一格（約每秒 30 格），重播時原樣擺回去。
// 打完之後換了打者、跑者，舊的模型還留在記憶體：重播時暫時放回場上，播完再收走。
import * as THREE from 'three';

const CORE = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r',
  'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const NB = CORE.length;
const SIZE = 8 + 3 + NB * 4 + 8; // 根節點 7＋顯示 1、骨盆位置 3、骨頭四元數、球棒 8

export function makeReplayCapture({ actorsGroup, ballMesh, camera, getRigs }) {
  let live = null; // 重播開始前場上每個模型的顯示狀態
  const readded = new Set();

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
    return {
      ents,
      ball: { vis: ballMesh.visible, x: ballMesh.position.x, y: ballMesh.position.y, z: ballMesh.position.z },
      cam: [camera.position.x, camera.position.y, camera.position.z,
        camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w, camera.fov]
    };
  }

  function apply(snap, useCam) {
    if (!live) {
      live = new Map();
      actorsGroup.children.forEach((c) => live.set(c, c.visible));
    }
    actorsGroup.children.forEach((c) => { c.visible = false; });
    for (const e of snap.ents) {
      const r = e.rig, R = r.root, d = e.d;
      if (R.parent !== actorsGroup) { actorsGroup.add(R); readded.add(R); }
      // 投球那一段從捕手後方看：主審會擋住好球帶，先藏起來
      R.visible = useCam || R.userData.role !== 'umpire';
      R.position.set(d[0], d[1], d[2]);
      R.quaternion.set(d[3], d[4], d[5], d[6]);
      if (r.bones && r.bones.pelvis) r.bones.pelvis.position.set(d[8], d[9], d[10]);
      for (let i = 0; i < NB; i++) {
        const b = r.bones && r.bones[CORE[i]];
        if (b) { const o = 11 + i * 4; b.quaternion.set(d[o], d[o + 1], d[o + 2], d[o + 3]); }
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
      const c = snap.cam;
      camera.position.set(c[0], c[1], c[2]);
      camera.quaternion.set(c[3], c[4], c[5], c[6]);
      if (camera.fov !== c[7]) { camera.fov = c[7]; camera.updateProjectionMatrix(); }
    }
    return snap.ball;
  }

  // 重播結束：把暫時放回場上的舊模型收走，其他模型恢復原本的顯示狀態
  function end() {
    if (!live) return;
    for (const R of readded) if (!live.has(R)) actorsGroup.remove(R);
    readded.clear();
    live.forEach((vis, c) => { c.visible = vis; });
    live = null;
  }

  return { capture, apply, end, isActive: () => Boolean(live) };
}
