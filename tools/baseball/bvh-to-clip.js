#!/usr/bin/env node
/* tools/baseball/bvh-to-clip.js — 離線將 CMU Motion Capture BVH 轉成精簡 30fps glTF 2.0（mocap.glb）
 * 用法：node tools/baseball/bvh-to-clip.js <bvh-dir> [output-glb]
 * 資料來源：CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), NSF EIA-0196217
 */
const fs = require('fs');
const path = require('path');

const BVH_DIR = process.argv[2] || path.resolve(__dirname, '../../../bb-round7-brief/amis-baseball-round7/mocap-cmu');
const OUT_GLB = process.argv[3] || path.resolve(__dirname, '../../assets/baseball/models/mocap.glb');
const OUT_REF = path.resolve(__dirname, '../../lab/bvh-ref.json');

// UE 骨架名稱與 CMU BVH 骨骼對應表
const BONE_MAP = [
  { ue: 'pelvis',      bvh: 'Hips' },
  { ue: 'spine_01',    bvh: 'LowerBack' },
  { ue: 'spine_02',    bvh: 'Spine' },
  { ue: 'spine_03',    bvh: 'Spine1' },
  { ue: 'neck_01',     bvh: 'Neck' },
  { ue: 'Head',        bvh: 'Head' },
  { ue: 'upperarm_l',  bvh: 'LeftArm' },
  { ue: 'lowerarm_l',  bvh: 'LeftForeArm' },
  { ue: 'hand_l',      bvh: 'LeftHand' },
  { ue: 'upperarm_r',  bvh: 'RightArm' },
  { ue: 'lowerarm_r',  bvh: 'RightForeArm' },
  { ue: 'hand_r',      bvh: 'RightHand' },
  { ue: 'thigh_l',     bvh: 'LeftUpLeg' },
  { ue: 'calf_l',      bvh: 'LeftLeg' },
  { ue: 'foot_l',      bvh: 'LeftFoot' },
  { ue: 'thigh_r',     bvh: 'RightUpLeg' },
  { ue: 'calf_r',      bvh: 'RightLeg' },
  { ue: 'foot_r',      bvh: 'RightFoot' }
];

// 各動作裁切區間（120fps 原始影格）、目標關鍵點對齊（time warp）與正面朝向修正角
const CLIP_SPECS = [
  { name: 'pitch',    file: '124_01.bvh', start: 280, end: 515, keyFrame: 448, keyNorm: 0.72, targetFps: 30, yawAlign: 'stride' },
  { name: 'swing',    file: '124_07.bvh', start: 265, end: 455, keyFrame: 343, keyNorm: 0.44, targetFps: 30, yawAlign: 'swing' },
  { name: 'bunt',     file: '124_08.bvh', start: 400, end: 560, keyFrame: 495, keyNorm: 0.44, targetFps: 30, yawAlign: 'swing' },
  { name: 'run',      file: '09_01.bvh',  start: 12,  end: 144, keyFrame: null, keyNorm: null, targetFps: 30, yawAlign: 'stride', stripXZ: true },
  { name: 'grounder', file: '33_01.bvh',  start: 770, end: 900, keyFrame: 839, keyNorm: 0.52, targetFps: 30, yawAlign: 'initial' },
  { name: 'fly',      file: '33_01.bvh',  start: 2070, end: 2200, keyFrame: 2141, keyNorm: 0.55, targetFps: 30, yawAlign: 'initial' },
  { name: 'throw',    file: '33_01.bvh',  start: 225, end: 355, keyFrame: 290, keyNorm: 0.55, targetFps: 30, yawAlign: 'initial' },
  { name: 'dive',     file: '33_02.bvh',  start: 690, end: 815, keyFrame: 743, keyNorm: 0.48, targetFps: 30, yawAlign: 'stride' }
];

function qMul(a, b) {
  return [
    a[3]*b[0] + a[0]*b[3] + a[1]*b[2] - a[2]*b[1],
    a[3]*b[1] - a[0]*b[2] + a[1]*b[3] + a[2]*b[0],
    a[3]*b[2] + a[0]*b[1] - a[1]*b[0] + a[2]*b[3],
    a[3]*b[3] - a[0]*b[0] - a[1]*b[1] - a[2]*b[2]
  ];
}
function qNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0]/l, q[1]/l, q[2]/l, q[3]/l];
}
function qAxis(ax, deg) {
  const r = deg * Math.PI / 360, s = Math.sin(r), c = Math.cos(r);
  if (ax === 'X') return [s, 0, 0, c];
  if (ax === 'Y') return [0, s, 0, c];
  return [0, 0, s, c];
}
function qRotVec(q, v) {
  const [qx, qy, qz, qw] = q, [vx, vy, vz] = v;
  const tx = 2 * (qy * vz - qz * vy), ty = 2 * (qz * vx - qx * vz), tz = 2 * (qx * vy - qy * vx);
  return [vx + qw * tx + (qy * tz - qz * ty), vy + qw * ty + (qz * tx - qx * tz), vz + qw * tz + (qx * ty - qy * tx)];
}

function parseBVH(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const bones = [], stack = [];
  let i = 0, chOff = 0;
  while (i < lines.length && lines[i] !== 'MOTION') {
    const l = lines[i];
    if (l.startsWith('ROOT ') || l.startsWith('JOINT ')) {
      bones.push({ name: l.split(/\s+/)[1], parent: stack.length ? stack[stack.length - 1] : -1, offset: [0,0,0], channels: [], chOff });
      stack.push(bones.length - 1);
    } else if (l.startsWith('End Site')) stack.push(-2);
    else if (l.startsWith('OFFSET ')) {
      const cur = stack[stack.length - 1];
      if (cur >= 0) bones[cur].offset = l.split(/\s+/).slice(1, 4).map(Number);
    } else if (l.startsWith('CHANNELS ')) {
      const cur = stack[stack.length - 1];
      if (cur >= 0) { bones[cur].channels = l.split(/\s+/).slice(2); bones[cur].chOff = chOff; chOff += bones[cur].channels.length; }
    } else if (l === '}') stack.pop();
    i++;
  }
  const data = [];
  let frameTime = 1 / 120;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('Frame Time:')) frameTime = Number(l.split(':')[1]);
    else if (/^[-0-9.]/.test(l)) data.push(l.split(/\s+/).map(Number));
  }
  return { bones, frames: data.length, frameTime, data };
}

function evalFrame(bvh, fIdx) {
  const row = bvh.data[Math.max(0, Math.min(bvh.frames - 1, Math.round(fIdx)))];
  const wp = [], wq = [];
  for (let i = 0; i < bvh.bones.length; i++) {
    const b = bvh.bones[i];
    let q = [0, 0, 0, 1], pos = b.offset.slice();
    let k = b.chOff;
    for (const ch of b.channels) {
      const val = row[k++];
      if (ch === 'Xposition') pos[0] = val;
      else if (ch === 'Yposition') pos[1] = val;
      else if (ch === 'Zposition') pos[2] = val;
      else if (ch === 'Zrotation') q = qMul(q, qAxis('Z', val));
      else if (ch === 'Yrotation') q = qMul(q, qAxis('Y', val));
      else if (ch === 'Xrotation') q = qMul(q, qAxis('X', val));
    }
    q = qNorm(q);
    if (b.parent < 0) { wp.push(pos); wq.push(q); }
    else {
      const rp = qRotVec(wq[b.parent], pos);
      const pp = wp[b.parent];
      wp.push([pp[0] + rp[0], pp[1] + rp[1], pp[2] + rp[2]]);
      wq.push(qNorm(qMul(wq[b.parent], q)));
    }
  }
  return { wp, wq };
}

// 分段線性時間扭曲：把原始 keyFrame 精確對齊到 keyNorm（0..1），不裁切動作
function mapNormToFrame(u, start, end, keyFrame, keyNorm) {
  if (keyFrame == null || keyNorm == null) return start + u * (end - start);
  if (u <= keyNorm) return start + (u / keyNorm) * (keyFrame - start);
  return keyFrame + ((u - keyNorm) / (1 - keyNorm)) * (end - keyFrame);
}

const bvhCache = {};
function loadBVH(fn) {
  if (!bvhCache[fn]) bvhCache[fn] = parseBVH(path.join(BVH_DIR, fn));
  return bvhCache[fn];
}

// 計算單一動作的 30fps 世界四元數軌道＋骨盆位移＋BVH 參考骨架點
const clipsOut = [];
const refOut = {};

for (const spec of CLIP_SPECS) {
  const bvh = loadBVH(spec.file);
  const nameToIdx = {};
  bvh.bones.forEach((b, idx) => { nameToIdx[b.name] = idx; });

  // 量測 CMU 骨架高度（骨盆到腳底）以換算成公尺（UE player.glb 骨盆約 0.94m）
  const rest = evalFrame(bvh, 0);
  const hipRestY = rest.wp[0][1];
  const lfRestY = rest.wp[nameToIdx.LeftFoot][1];
  const bvhLegLen = Math.max(5, hipRestY - lfRestY);
  const scaleToM = 0.89 / bvhLegLen;

  // 決定整體水平旋轉對齊角（讓投球／跑動朝 +Z，打擊側身朝 +X/-X 正對本壘）
  const fStart = evalFrame(bvh, spec.start);
  const fMid = evalFrame(bvh, spec.keyFrame || Math.round((spec.start + spec.end) / 2));
  const fEnd = evalFrame(bvh, spec.end);
  let yawDeg = 0;
  if (spec.yawAlign === 'stride') {
    const dx = fEnd.wp[0][0] - fStart.wp[0][0];
    const dz = fEnd.wp[0][2] - fStart.wp[0][2];
    if (Math.hypot(dx, dz) > 2.0) yawDeg = -Math.atan2(dx, dz) * 180 / Math.PI;
  } else if (spec.yawAlign === 'swing') {
    // 揮棒時以雙肩連線在起勢時面向 +Z 的角度微調，保留真實側身打擊姿態
    const ls = fMid.wp[nameToIdx.LeftArm], rs = fMid.wp[nameToIdx.RightArm];
    const sx = ls[0] - rs[0], sz = ls[2] - rs[2];
    yawDeg = Math.atan2(sz, sx) * 180 / Math.PI;
  } else {
    const ls = fStart.wp[nameToIdx.LeftArm], rs = fStart.wp[nameToIdx.RightArm];
    yawDeg = Math.atan2(ls[2] - rs[2], ls[0] - rs[0]) * 180 / Math.PI;
  }
  const qYaw = qAxis('Y', yawDeg);

  const durSec = (spec.end - spec.start) * bvh.frameTime;
  const numSamples = Math.max(16, Math.min(72, Math.round(durSec * spec.targetFps) + 1));
  const times = [];
  const pelvisPos = [];
  const boneQuats = BONE_MAP.map(() => []);
  const refFrames = [];

  // 計算起始水平原點與最低腳底高度（確保雙腳落地不懸空）
  const startHipRot = qRotVec(qYaw, fStart.wp[0]);
  let minFootY = Infinity;
  for (let s = 0; s < numSamples; s++) {
    const u = s / (numSamples - 1);
    const ev = evalFrame(bvh, mapNormToFrame(u, spec.start, spec.end, spec.keyFrame, spec.keyNorm));
    const ly = ev.wp[nameToIdx.LeftFoot][1], ry = ev.wp[nameToIdx.RightFoot][1];
    if (ly < minFootY) minFootY = ly;
    if (ry < minFootY) minFootY = ry;
  }

  for (let s = 0; s < numSamples; s++) {
    const u = s / (numSamples - 1);
    times.push(Number(u.toFixed(5))); // 正規化時間 0..1，直接對應 progress！
    const fRaw = mapNormToFrame(u, spec.start, spec.end, spec.keyFrame, spec.keyNorm);
    const ev = evalFrame(bvh, fRaw);
    const hipR = qRotVec(qYaw, ev.wp[0]);
    const dx = spec.stripXZ ? 0 : (hipR[0] - startHipRot[0]) * scaleToM;
    const dy = (hipR[1] - minFootY) * scaleToM + 0.055;
    const dz = spec.stripXZ ? 0 : (hipR[2] - startHipRot[2]) * scaleToM;
    pelvisPos.push(dx, dy, dz);

    BONE_MAP.forEach((bm, bi) => {
      const idx = nameToIdx[bm.bvh];
      const q = qNorm(qMul(qYaw, ev.wq[idx]));
      // 保證相鄰影格四元數同半球（避免 slerp 繞遠路翻轉）
      const arr = boneQuats[bi];
      if (arr.length >= 4) {
        const dot = arr[arr.length-4]*q[0] + arr[arr.length-3]*q[1] + arr[arr.length-2]*q[2] + arr[arr.length-1]*q[3];
        if (dot < 0) { q[0]=-q[0]; q[1]=-q[1]; q[2]=-q[2]; q[3]=-q[3]; }
      }
      arr.push(q[0], q[1], q[2], q[3]);
    });

    // 存 8 格等距 BVH 原始關節 3D 座標，供並排自檢圖使用
    if (refFrames.length < 8 && s === Math.round((refFrames.length / 7) * (numSamples - 1))) {
      const pts = {};
      for (const bm of BONE_MAP) {
        const idx = nameToIdx[bm.bvh];
        const p = qRotVec(qYaw, ev.wp[idx]);
        pts[bm.ue] = [
          Number(((p[0] - startHipRot[0]) * scaleToM).toFixed(3)),
          Number(((p[1] - minFootY) * scaleToM + 0.055).toFixed(3)),
          Number(((p[2] - startHipRot[2]) * scaleToM).toFixed(3))
        ];
      }
      refFrames.push(pts);
    }
  }
  clipsOut.push({ name: spec.name, times, pelvisPos, boneQuats, durSec: Number(durSec.toFixed(3)) });
  refOut[spec.name] = refFrames;
}

// 打包成標準 glTF 2.0 二進位檔（mocap.glb）：每個 UE 骨頭對應一個 node，每段動作為一個 animation
const binChunks = [];
let byteLen = 0;
const bufferViews = [];
const accessors = [];

function pushFloatArray(arr, type) {
  const pad = (4 - (byteLen % 4)) % 4;
  if (pad) { binChunks.push(Buffer.alloc(pad)); byteLen += pad; }
  const f32 = new Float32Array(arr);
  const buf = Buffer.from(f32.buffer);
  const bvIdx = bufferViews.length;
  bufferViews.push({ buffer: 0, byteOffset: byteLen, byteLength: buf.length });
  binChunks.push(buf);
  byteLen += buf.length;
  const comps = type === 'SCALAR' ? 1 : (type === 'VEC3' ? 3 : 4);
  const count = arr.length / comps;
  const acc = { bufferView: bvIdx, componentType: 5126, count, type };
  if (type === 'SCALAR') {
    acc.min = [Math.min(...arr)];
    acc.max = [Math.max(...arr)];
  }
  const accIdx = accessors.length;
  accessors.push(acc);
  return accIdx;
}

const nodes = BONE_MAP.map((bm) => ({ name: bm.ue }));
const animations = [];

for (const clip of clipsOut) {
  const tAcc = pushFloatArray(clip.times, 'SCALAR');
  const pAcc = pushFloatArray(clip.pelvisPos, 'VEC3');
  const samplers = [{ input: tAcc, interpolation: 'LINEAR', output: pAcc }];
  const channels = [{ sampler: 0, target: { node: 0, path: 'translation' } }];
  clip.boneQuats.forEach((qArr, bi) => {
    const qAcc = pushFloatArray(qArr, 'VEC4');
    const sIdx = samplers.length;
    samplers.push({ input: tAcc, interpolation: 'LINEAR', output: qAcc });
    channels.push({ sampler: sIdx, target: { node: bi, path: 'rotation' } });
  });
  animations.push({ name: clip.name, channels, samplers });
}

const gltf = {
  asset: { version: '2.0', generator: 'amis-baseball bvh-to-clip.js (CMU Mocap)' },
  scenes: [{ nodes: nodes.map((_, i) => i) }],
  scene: 0,
  nodes,
  animations,
  buffers: [{ byteLength: byteLen }],
  bufferViews,
  accessors
};

const jsonBufRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonBufRaw.length % 4)) % 4;
const jsonBuf = Buffer.concat([jsonBufRaw, Buffer.alloc(jsonPad, 0x20)]);
const binBufRaw = Buffer.concat(binChunks);
const binPad = (4 - (binBufRaw.length % 4)) % 4;
const binBuf = Buffer.concat([binBufRaw, Buffer.alloc(binPad, 0x00)]);

const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
const header = Buffer.alloc(12);
header.write('glTF', 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(totalLen, 8);
const jHdr = Buffer.alloc(8);
jHdr.writeUInt32LE(jsonBuf.length, 0); jHdr.write('JSON', 4);
const bHdr = Buffer.alloc(8);
bHdr.writeUInt32LE(binBuf.length, 0); bHdr.write('BIN\0', 4);

fs.mkdirSync(path.dirname(OUT_GLB), { recursive: true });
fs.writeFileSync(OUT_GLB, Buffer.concat([header, jHdr, jsonBuf, bHdr, binBuf]));
fs.mkdirSync(path.dirname(OUT_REF), { recursive: true });
fs.writeFileSync(OUT_REF, JSON.stringify(refOut));

const kb = (fs.statSync(OUT_GLB).size / 1024).toFixed(1);
console.log(`Generated ${OUT_GLB} (${kb} KB, ${animations.length} clips) + ${OUT_REF}`);
for (const c of clipsOut) console.log(`  - ${c.name}: ${c.times.length} frames @ 30fps (raw ${c.durSec}s)`);
