// bb3d-obm.js — 用真人職業／大學球員的動作捕捉「關節中心座標」驅動球員（投球、揮棒）
// 資料：Driveline OpenBiomechanics Project（openbiomechanics.org），CC BY-NC-SA 4.0；
// 由 tools/baseball/obm-extract.py 取樣成 30fps，轉成角色空間（+Z 面向、+Y 上、+X 角色左手）。
// 做法：骨盆、胸口的朝向由髖關節與胸椎標記算出；每節手腳只取「方向」對到我們的骨頭，
// 所以不管球員和模型身高差多少都不會變形；揮棒時雙手再用 IK 握到球棒上。
import * as THREE from 'three';
import { prepRig, aimBone, setRootQuat, solveLimb, orientHand, curlFingers, rememberBatHand } from './bb3d-pose.js';
import { solveTwoHandBatGripIK } from './bb3d-ik.js';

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
    // 打擊預備到蓄力跨步：雙手維持在後肩前方約肩膀高度，球棒往後上方斜舉（棒頭指後上方，絕不倒在臉前）
    const sw = opts.stanceWeight || 0;
    if (sw > 0) {
      const rearSign = opts.mirror ? 1 : -1; // 右打後肩在 -X、左打後肩在 +X
      const stanceDir = new THREE.Vector3(rearSign * 0.28, 0.89, -0.36).normalize();
      dir.lerp(stanceDir, sw).normalize();
      const targetMidX = rearSign * 0.23;
      const targetMidY = Math.max(mid.y + 0.04, pelPos.y + 0.54);
      const targetMidZ = Math.max(mid.z + 0.06, 0.24);
      mid.x = mid.x * (1 - sw) + targetMidX * sw;
      mid.y = mid.y * (1 - sw) + targetMidY * sw;
      mid.z = mid.z * (1 - sw) + targetMidZ * sw;
    }
    const knob = mid.addScaledVector(dir, -0.080);
    mesh.position.copy(knob);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const elbowHints = {
      l: pelPos.clone().add(J.elL.clone().sub(midHip).multiplyScalar(s)),
      r: pelPos.clone().add(J.elR.clone().sub(midHip).multiplyScalar(s)),
    };
    solveTwoHandBatGripIK(rig, knob, dir, elbowHints, { mirror: Boolean(opts.mirror) });
  }
}

// 依投手出手角度（高壓／四分之三／側投／下勾潛水艇）轉換動捕關節，讓陽介仁／黃子鵬呈現真實下勾出手
function applyArmSlotTransform(J, progress, mirror, armSlot) {
  if (!armSlot || armSlot === 'three_quarter') return J;
  // 投球動作主要在踏步到出手隨揮區間（0.22..0.96）展現出手角度差異
  const rise = Math.max(0, Math.min(1, (progress - 0.18) / 0.34));
  const fall = progress > 0.86 ? Math.max(0, 1 - (progress - 0.86) / 0.14) : 1;
  const env = (rise * rise * (3 - 2 * rise)) * fall;
  if (env <= 1e-4) return J;

  // 右投投球手在 -X（R），左投（mirror）投球手在 +X（L）
  const tS = mirror ? 'L' : 'R';
  const sign = mirror ? -1 : 1; // 旋轉方向：使投球側往下方（下勾／側投）或上方（高壓）偏轉
  let pelDrop = 0, trunkRoll = 0, trunkFwd = 0, armDrop = 0, armOut = 0;
  if (armSlot === 'submarine') {
    pelDrop = 0.24;     // 潛水艇經典深蹲低重心
    trunkRoll = 0.62;   // 上半身向投球側大幅側傾
    trunkFwd = 0.28;    // 軀幹前彎壓低
    armDrop = 1.18;     // 投球臂壓低至膝蓋／髖部下方掃出
    armOut = 0.12;
  } else if (armSlot === 'sidearm') {
    pelDrop = 0.08;
    trunkRoll = 0.28;
    trunkFwd = 0.10;
    armDrop = 0.72;     // 水平橫掃側投
    armOut = 0.10;
  } else if (armSlot === 'overhand') {
    pelDrop = -0.02;
    trunkRoll = -0.14;  // 上半身微向手套側反傾，拉高出手點
    trunkFwd = 0.04;
    armDrop = -0.26;    // 高壓直上直下壓球
    armOut = -0.04;
  }

  const midHip = J.hipL.clone().add(J.hipR).multiplyScalar(0.5);
  const qTrunk = new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(trunkFwd * env, 0, -sign * trunkRoll * env, 'ZXY'));
  const upperKeys = ['thDist', 'thProx', 'thAp', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'haL', 'haR'];

  // 下蹲壓低骨盆與膝蓋
  if (pelDrop !== 0) {
    for (const k of ['hipL', 'hipR', 'thDist', 'thProx', 'thAp', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'haL', 'haR']) {
      if (J[k]) J[k].y -= pelDrop * env;
    }
    if (J.kneeL) J.kneeL.y -= pelDrop * 0.48 * env;
    if (J.kneeR) J.kneeR.y -= pelDrop * 0.48 * env;
  }

  // 以新骨盆為軸心旋轉上半身（側傾＋前傾）
  const pivot = J.hipL.clone().add(J.hipR).multiplyScalar(0.5);
  for (const k of upperKeys) {
    if (J[k]) J[k].sub(pivot).applyQuaternion(qTrunk).add(pivot);
  }

  // 以投球側肩膀為軸心，將投球臂繞前向軸（+Z）下壓成下勾／側投，或上抬成高壓
  const sh = J['sh' + tS];
  if (sh && armDrop !== 0) {
    const qArm = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -sign * armDrop * env);
    for (const k of ['el' + tS, 'wr' + tS, 'ha' + tS]) {
      if (J[k]) {
        J[k].sub(sh).applyQuaternion(qArm).add(sh);
        J[k].x -= sign * armOut * env;
      }
    }
  }
  return J;
}

// 投球：progress 0..1（0.72 出手）；揮棒：progress 0..1（0.44 擊球）
export function applyObmPitch(rig, progress, mirror, armSlot) {
  const c = clips.pitch; if (!c) return false;
  const J = applyArmSlotTransform(sample(c, mapTime(c, progress), mirror), progress, mirror, armSlot || (rig && rig.root && rig.root.userData && rig.root.userData.armSlot));
  applyFrame(rig, J, c, { mirror, look: new THREE.Vector3(0, 1.0, 19) });
  return true;
}
export function applyObmSwing(rig, progress, mirror) {
  const c = clips.swing; if (!c) return false;
  const stanceWeight = progress < 0.24 ? Math.max(0, 1 - Math.pow(progress / 0.24, 1.6)) : 0;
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
