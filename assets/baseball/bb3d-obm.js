// bb3d-obm.js — 用真人職業／大學球員的動作捕捉「關節中心座標」驅動球員（投球、揮棒）
// 資料：Driveline OpenBiomechanics Project（openbiomechanics.org），CC BY-NC-SA 4.0；
// 由 tools/baseball/obm-extract.py 取樣成 30fps，轉成角色空間（+Z 面向、+Y 上、+X 角色左手）。
// 做法：骨盆、胸口的朝向由髖關節與胸椎標記算出；每節手腳只取「方向」對到我們的骨頭，
// 所以不管球員和模型身高差多少都不會變形；揮棒時雙手再用 IK 握到球棒上。
import * as THREE from 'three';
import { prepRig, aimBone, setRootQuat, solveLimb, orientHand, curlFingers, rememberBatHand } from './bb3d-pose.js';

const clips = {};
let loadPromise = null;

function resolveUrl(name) {
  const m = (typeof window !== 'undefined' && window.__BB_MODEL_URLS__) || {};
  return m['obm/' + name] || `./assets/baseball/models/obm/${name}`;
}
export function loadObmPack() {
  if (loadPromise) return loadPromise;
  loadPromise = Promise.all(['pitch', 'swing'].map(async (k) => {
    try {
      const res = await fetch(resolveUrl(k + '.json'));
      if (!res.ok) throw new Error(res.status);
      clips[k] = prepClip(k, await res.json());
    } catch (err) {
      console.warn('[BB3D-OBM] 載入失敗，改用備用動作：', k, err);
    }
  }));
  return loadPromise;
}
export function isObmReady(kind) { return Boolean(clips[kind]); }

// 統一關節名稱：l／r 是角色自己的左右（右投：前腳＝左腳、投球手＝右手；右打：資料本來就是左右）
const MAP = {
  pitch: { hipL: 'lead_hip', hipR: 'rear_hip', kneeL: 'lead_knee_jc', kneeR: 'rear_knee_jc', ankL: 'lead_ankle_jc', ankR: 'rear_ankle_jc',
    shL: 'glove_shoulder_jc', shR: 'shoulder_jc', elL: 'glove_elbow_jc', elR: 'elbow_jc', wrL: 'glove_wrist_jc', wrR: 'wrist_jc', haL: 'glove_hand_jc', haR: 'hand_jc' },
  swing: { hipL: 'left_hip', hipR: 'right_hip', kneeL: 'lkjc', kneeR: 'rkjc', ankL: 'lajc', ankR: 'rajc',
    shL: 'lsjc', shR: 'rsjc', elL: 'lejc', elR: 'rejc', wrL: 'lwjc', wrR: 'rwjc', haL: 'lhjc', haR: 'rhjc', knob: 'blast_hand', sweet: 'sweet_spot' }
};
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function prepClip(kind, raw) {
  const map = MAP[kind];
  const frames = raw.frames.map((f) => {
    const o = {};
    for (const [k, src] of Object.entries(map)) if (f[src]) o[k] = V(f[src]);
    o.thAp = V(f.thorax_ap); o.thDist = V(f.thorax_dist); o.thProx = V(f.thorax_prox);
    return o;
  });
  const f0 = frames[0];
  const leg = f0.hipL.distanceTo(f0.kneeL) + f0.kneeL.distanceTo(f0.ankL);
  return { kind, frames, events: raw.events, leg, dur: raw.dur };
}

// 遊戲進度 0..1 → 片段時間 0..1（關鍵事件對齊：投球出手 0.72、擊球 0.44）
function mapTime(clip, p) {
  const key = clip.kind === 'pitch' ? clip.events.BR_time : clip.events.contact_time;
  const at = clip.kind === 'pitch' ? 0.72 : 0.44;
  return p <= at ? (p / at) * key : key + ((p - at) / (1 - at)) * (1 - key);
}
function sample(clip, u, mirror) {
  const n = clip.frames.length;
  const x = Math.max(0, Math.min(1, u)) * (n - 1);
  const i = Math.min(n - 2, Math.floor(x));
  const a = x - i;
  const A = clip.frames[i], B = clip.frames[i + 1];
  const out = {};
  for (const k of Object.keys(A)) {
    const v = A[k].clone().lerp(B[k], a);
    if (mirror) v.x = -v.x;
    out[k] = v;
  }
  if (mirror) { // 左投、左打：左右對調
    for (const base of ['hip', 'knee', 'ank', 'sh', 'el', 'wr', 'ha']) {
      const t = out[base + 'L']; out[base + 'L'] = out[base + 'R']; out[base + 'R'] = t;
    }
  }
  return out;
}

const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
function basisQuat(xAxis, yAxis) {
  const y = yAxis.clone().normalize();
  const x = xAxis.clone().addScaledVector(y, -xAxis.dot(y)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  _m.makeBasis(x, y, z);
  return new THREE.Quaternion().setFromRotationMatrix(_m);
}
function bendNormal(a, b, c, fallback) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, b));
  return n.lengthSq() < 1e-8 ? fallback.clone() : n.normalize();
}

function applyFrame(rig, J, clip, opts) {
  const pp = prepRig(rig);
  const B = rig.bones, bw = rig.bindWorldQuats;
  if (rig.mixer && rig.activeAction) { rig.mixer.stopAllAction(); rig.activeAction = null; rig.activeClipName = ''; }
  for (const n of Object.keys(rig.bindQuats)) if (B[n]) B[n].quaternion.copy(rig.bindQuats[n]);
  const s = (pp.len.thigh + pp.len.calf) / clip.leg; // 球員腿長 → 模型腿長
  const midHip = J.hipL.clone().add(J.hipR).multiplyScalar(0.5);

  // 骨盆位置
  const pel = B.pelvis;
  pel.parent.updateWorldMatrix(true, false);
  const toParent = new THREE.Matrix4().copy(pel.parent.matrixWorld).invert().multiply(rig.root.matrixWorld);
  const pelPos = midHip.clone().multiplyScalar(s);
  pel.position.copy(pelPos).applyMatrix4(toParent);

  // 骨盆、胸口朝向
  const up0 = J.thDist.clone().sub(midHip);
  const qPel = basisQuat(J.hipL.clone().sub(J.hipR), up0);
  // 胸口：左右軸用兩肩連線（thorax_ap 不是正前方的點，不能拿來當前方）
  const chUp = J.thProx.clone().sub(J.thDist);
  const qCh = basisQuat(J.shL.clone().sub(J.shR), chUp);
  // 頭：朝向目標（投手看本壘、打者看投手），只轉左右與一點點俯仰
  const look = (opts.look || new THREE.Vector3(0, 1.4, 20)).clone();
  if (opts.mirror) look.x = -look.x;
  const head = J.thProx.clone().multiplyScalar(s);
  const ld = look.sub(head); ld.y *= 0.3;
  const qHead = basisQuat(new THREE.Vector3(0, 1, 0).cross(ld), new THREE.Vector3(0, 1, 0));
  const setSeg = (name, q) => { if (B[name]) setRootQuat(rig, B[name], _q.copy(q).multiply(bw[name])); };
  setSeg('pelvis', qPel);
  setSeg('spine_01', qPel.clone().slerp(qCh, 0.35));
  setSeg('spine_02', qPel.clone().slerp(qCh, 0.7));
  setSeg('spine_03', qCh);
  setSeg('neck_01', qCh.clone().slerp(qHead, 0.5));
  setSeg('Head', qCh.clone().slerp(qHead, 0.85));
  rig.root.updateMatrixWorld(true);

  // 腳：每節只取方向
  const side = J.hipL.clone().sub(J.hipR).normalize();
  for (const sd of ['l', 'r']) {
    const S = sd.toUpperCase();
    const n = bendNormal(J['hip' + S], J['knee' + S], J['ank' + S], side);
    aimBone(rig, 'thigh_' + sd, J['knee' + S].clone().sub(J['hip' + S]), n);
    aimBone(rig, 'calf_' + sd, J['ank' + S].clone().sub(J['knee' + S]), n);
    // 腳掌：腳尖朝膝蓋所指的水平方向，平放
    const kf = J['knee' + S].clone().sub(J['hip' + S].clone().add(J['ank' + S]).multiplyScalar(0.5));
    kf.y = 0;
    if (kf.lengthSq() < 1e-4) kf.set(0, 0, 1).applyQuaternion(qPel).setY(0);
    const yaw = Math.atan2(kf.x, kf.z);
    setSeg('foot_' + sd, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
  }
  rig.root.updateMatrixWorld(true);

  // 落地：讓比較低的那隻腳踝高度等於資料裡的高度（避免浮空或陷進地面）
  const toRoot = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
  const ankY = (sd) => B['foot_' + sd].getWorldPosition(new THREE.Vector3()).applyMatrix4(toRoot).y;
  const low = ankY('l') < ankY('r') ? 'l' : 'r';
  const want = Math.max(0.085, J['ank' + low.toUpperCase()].y * s);
  pelPos.y += want - ankY(low);
  pel.position.copy(pelPos).applyMatrix4(toParent);
  rig.root.updateMatrixWorld(true);

  // 手
  let bat = null;
  if (opts.withBat && J.knob && J.sweet) {
    const dir = J.sweet.clone().sub(J.knob).normalize();
    // 球棒位置跟著我們的骨盆走，再依比例放大縮小
    const knob = pelPos.clone().add(J.knob.clone().sub(midHip).multiplyScalar(s));
    bat = { knob, dir };
  }
  for (const sd of ['l', 'r']) {
    const S = sd.toUpperCase();
    const n = bendNormal(J['sh' + S], J['el' + S], J['wr' + S], new THREE.Vector3(0, -1, 0));
    aimBone(rig, 'upperarm_' + sd, J['el' + S].clone().sub(J['sh' + S]), n);
    aimBone(rig, 'lowerarm_' + sd, J['wr' + S].clone().sub(J['el' + S]), n);
    rig.root.updateMatrixWorld(true);
    const fd = J['ha' + S].clone().sub(J['wr' + S]);
    orientHand(rig, sd, fd.lengthSq() > 1e-6 ? fd : J['wr' + S].clone().sub(J['el' + S]), bat ? bat.dir : n);
    curlFingers(rig, sd, bat ? 1.0 : 0.6);
  }
  rig.root.updateMatrixWorld(true);

  // 球棒：雙手要握在一起。棒尾放在資料裡的位置，下手握在棒尾上方 5 公分、上手緊貼在下手上方，
  // 兩隻手臂用 IK 伸到握把上（手肘的方向照資料），手指包住球棒、拇指朝棒頭。
  if (bat && rig.batMesh) {
    rememberBatHand(rig);
    const mesh = rig.batMesh;
    if (mesh.parent !== rig.root) rig.root.add(mesh);
    const dir = bat.dir;
    // 握把位置跟著手走（資料的手臂比例和我們的模型不同，直接用資料的棒尾位置手會搆不到）
    const wpos = (b) => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(toRoot);
    const mid = wpos(B.hand_l).add(wpos(B.hand_r)).multiplyScalar(0.5);
    // 手腕留在資料的位置（打擊預備姿勢才會是雙手舉在後肩旁）：把球棒往「離開手肘」的方向移 6 公分，
    // 讓棒子剛好穿過兩隻手掌，而不是把手拉下來找棒子
    const elMid = pelPos.clone().add(J.elL.clone().add(J.elR).multiplyScalar(0.5).sub(midHip).multiplyScalar(s));
    const away = mid.clone().sub(elMid); away.addScaledVector(dir, -away.dot(dir));
    if (away.lengthSq() > 1e-6) mid.addScaledVector(away.normalize(), 0.06);
    // 打擊預備姿勢：雙手略微往後肩抬高、球棒更立起，兩手仍由下方 IK 牢牢握在握把上
    const sw = opts.stanceWeight || 0;
    if (sw > 0) {
      mid.y += 0.075 * sw;
      mid.x += (opts.mirror ? 0.035 : -0.035) * sw;
      mid.z -= 0.03 * sw;
      dir.y += 0.24 * sw;
      dir.normalize();
    }
    const knob = mid.addScaledVector(dir, -0.0975);
    mesh.position.copy(knob);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const bottomSd = opts.mirror ? 'r' : 'l';
    for (const sd of ['l', 'r']) {
      const S = sd.toUpperCase();
      // 雙手緊靠疊握（下手距棒尾 5.5cm、上手緊貼在 11.4cm，指關節對齊不留縫）
      const grip = knob.clone().addScaledVector(dir, sd === bottomSd ? 0.055 : 0.114);
      const elbowData = pelPos.clone().add(J['el' + S].clone().sub(midHip).multiplyScalar(s));
      const ua = B['upperarm_' + sd], la = B['lowerarm_' + sd], hd = B['hand_' + sd];
      const wp = (b) => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(toRoot);
      const lenA = wp(ua).distanceTo(wp(la)), lenB = wp(la).distanceTo(wp(hd));
      // 球棒深嵌入掌心紋路（手腕距棒心 4.3cm，並依左右手微旋掌面使手指完全包覆握把）
      const off = elbowData.clone().sub(grip); off.addScaledVector(dir, -off.dot(dir));
      if (off.lengthSq() < 1e-6) off.set(0, -1, 0);
      off.normalize();
      const palmSide = new THREE.Vector3().crossVectors(dir, off).normalize();
      const palmSign = sd === 'l' ? 1 : -1;
      const wrist = grip.clone().addScaledVector(off, 0.043).addScaledVector(palmSide, palmSign * 0.014);
      solveLimb(rig, 'upperarm_' + sd, 'lowerarm_' + sd, 'hand_' + sd, wrist, elbowData, lenA, lenB);
      rig.root.updateMatrixWorld(true);
      const fingerDir = grip.clone().sub(wrist).normalize();
      orientHand(rig, sd, fingerDir, dir, palmSign * 0.24);
      curlFingers(rig, sd, 1.0, 'bat');
    }
    rig.root.updateMatrixWorld(true);
  }
}

// 投球：progress 0..1（0.72 出手）；揮棒：progress 0..1（0.44 擊球）
export function applyObmPitch(rig, progress, mirror) {
  const c = clips.pitch; if (!c) return false;
  applyFrame(rig, sample(c, mapTime(c, progress), mirror), c, { mirror, look: new THREE.Vector3(0, 1.0, 19) });
  return true;
}
export function applyObmSwing(rig, progress, mirror) {
  const c = clips.swing; if (!c) return false;
  const stanceWeight = progress < 0.18 ? Math.max(0, 1 - progress / 0.18) : 0;
  applyFrame(rig, sample(c, mapTime(c, progress), mirror), c, { mirror, withBat: true, stanceWeight, look: new THREE.Vector3(20, 1.4, 0.5) });
  return true;
}
// 待機：投手的固定式、打者的預備姿勢＝片段第一格，加一點呼吸
export function applyObmStance(rig, kind, mirror, timeSec) {
  const c = clips[kind]; if (!c) return false;
  const J = sample(c, 0, mirror);
  const b = Math.sin((timeSec || 0) * 2.2) * 0.004;
  for (const k of Object.keys(J)) J[k].y += b;
  applyFrame(rig, J, c, { mirror, withBat: kind === 'swing', stanceWeight: kind === 'swing' ? 1 : 0, look: kind === 'pitch' ? new THREE.Vector3(0, 1.0, 19) : new THREE.Vector3(20, 1.4, 0.5) });
  return true;
}
