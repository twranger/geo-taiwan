#!/usr/bin/env node
/**
 * tools/trim-anims.js
 * 從 Quaternius UAL1_Standard.glb 與 UAL2_Standard.glb 只保留棒球遊戲實際用到的動作，
 * 重新打包成單一精簡 GLB（assets/baseball/models/anims.glb），大幅壓縮下載體積。
 *
 * 用法：
 *   node tools/trim-anims.js <UAL1_Standard.glb> <UAL2_Standard.glb> <out/anims.glb>
 */
'use strict';

const fs = require('fs');
const path = require('path');

const KEEP_UAL1 = new Set([
  'Idle_Loop',
  'Walk_Loop',
  'Jog_Fwd_Loop',
  'Sprint_Loop',
  'Crouch_Idle_Loop',
  'Jump_Start',
  'Roll'
]);

const KEEP_UAL2 = new Set([
  'OverhandThrow',
  'Slide_Start',
  'Slide_Loop',
  'Slide_Exit',
  'Idle_FoldArms_Loop',
  'Yes',
  'Idle_No_Loop'
]);

function parseGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.readUInt32LE(0) !== 0x46546c67) {
    throw new Error(`Not a valid GLB file: ${filePath}`);
  }
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  const bin = buf.subarray(binOff + 8, binOff + 8 + binLen);
  return { json, bin };
}

function componentByteSize(componentType) {
  switch (componentType) {
    case 5120: case 5121: return 1;
    case 5122: case 5123: return 2;
    case 5125: case 5126: return 4;
    default: throw new Error(`Unknown componentType: ${componentType}`);
  }
}

function typeNumComponents(type) {
  switch (type) {
    case 'SCALAR': return 1;
    case 'VEC2': return 2;
    case 'VEC3': return 3;
    case 'VEC4': return 4;
    case 'MAT2': return 4;
    case 'MAT3': return 9;
    case 'MAT4': return 16;
    default: throw new Error(`Unknown accessor type: ${type}`);
  }
}

function pad4(buf) {
  const rem = buf.length % 4;
  return rem === 0 ? buf : Buffer.concat([buf, Buffer.alloc(4 - rem)]);
}

function buildTrimmedGlb(ual1Path, ual2Path, outPath) {
  const u1 = parseGlb(ual1Path);
  const u2 = parseGlb(ual2Path);

  // Use UAL1's node hierarchy (skeleton) as the canonical node table
  const baseNodes = (u1.json.nodes || []).map((n) => {
    const c = { ...n };
    delete c.mesh;
    delete c.skin;
    return c;
  });
  const nameToBaseNodeIdx = new Map();
  baseNodes.forEach((n, idx) => {
    if (n.name) nameToBaseNodeIdx.set(n.name, idx);
  });

  const outAccessors = [];
  const outBufferViews = [];
  const binChunks = [];
  let binOffset = 0;

  function copyAccessor(srcJson, srcBin, accIdx) {
    const acc = srcJson.accessors[accIdx];
    const bv = srcJson.bufferViews[acc.bufferView];
    const elemSize = componentByteSize(acc.componentType) * typeNumComponents(acc.type);
    const stride = bv.byteStride || elemSize;
    const baseOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const outBuf = Buffer.alloc(acc.count * elemSize);

    if (stride === elemSize) {
      srcBin.copy(outBuf, 0, baseOff, baseOff + acc.count * elemSize);
    } else {
      for (let i = 0; i < acc.count; i++) {
        srcBin.copy(outBuf, i * elemSize, baseOff + i * stride, baseOff + i * stride + elemSize);
      }
    }

    const padded = pad4(outBuf);
    const newBvIdx = outBufferViews.length;
    outBufferViews.push({
      buffer: 0,
      byteOffset: binOffset,
      byteLength: outBuf.length
    });
    binChunks.push(padded);
    binOffset += padded.length;

    const newAcc = {
      bufferView: newBvIdx,
      componentType: acc.componentType,
      count: acc.count,
      type: acc.type
    };
    if (acc.min) newAcc.min = acc.min;
    if (acc.max) newAcc.max = acc.max;
    const newAccIdx = outAccessors.length;
    outAccessors.push(newAcc);
    return newAccIdx;
  }

  const outAnimations = [];

  function extractFrom(src, keepSet, label) {
    const srcNodes = src.json.nodes || [];
    let count = 0;
    for (const anim of (src.json.animations || [])) {
      if (!keepSet.has(anim.name)) continue;
      const samplerMap = new Map();
      const newSamplers = [];
      const newChannels = [];

      for (const ch of anim.channels) {
        const srcNode = srcNodes[ch.target.node];
        const targetIdx = srcNode && srcNode.name ? nameToBaseNodeIdx.get(srcNode.name) : undefined;
        if (targetIdx === undefined) continue;

        let newSamplerIdx = samplerMap.get(ch.sampler);
        if (newSamplerIdx === undefined) {
          const s = anim.samplers[ch.sampler];
          newSamplerIdx = newSamplers.length;
          newSamplers.push({
            input: copyAccessor(src.json, src.bin, s.input),
            interpolation: s.interpolation || 'LINEAR',
            output: copyAccessor(src.json, src.bin, s.output)
          });
          samplerMap.set(ch.sampler, newSamplerIdx);
        }
        newChannels.push({
          sampler: newSamplerIdx,
          target: { node: targetIdx, path: ch.target.path }
        });
      }

      if (newChannels.length > 0) {
        outAnimations.push({
          name: anim.name,
          channels: newChannels,
          samplers: newSamplers
        });
        count++;
      }
    }
    console.log(`[trim-anims] Extracted ${count} clips from ${label}`);
  }

  extractFrom(u1, KEEP_UAL1, path.basename(ual1Path));
  extractFrom(u2, KEEP_UAL2, path.basename(ual2Path));

  const outBin = Buffer.concat(binChunks);
  const outJson = {
    asset: { version: '2.0', generator: 'amis-baseball trim-anims.js' },
    scene: 0,
    scenes: u1.json.scenes || [{ nodes: [0] }],
    nodes: baseNodes,
    buffers: [{ byteLength: outBin.length }],
    bufferViews: outBufferViews,
    accessors: outAccessors,
    animations: outAnimations
  };

  let jsonBuf = Buffer.from(JSON.stringify(outJson), 'utf8');
  while (jsonBuf.length % 4 !== 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.from([0x20])]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + outBin.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // glTF
  header.writeUInt32LE(2, 4);          // version 2
  header.writeUInt32LE(totalLen, 8);

  const jsonChunkHead = Buffer.alloc(8);
  jsonChunkHead.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHead.writeUInt32LE(0x4e4f534a, 4); // JSON

  const binChunkHead = Buffer.alloc(8);
  binChunkHead.writeUInt32LE(outBin.length, 0);
  binChunkHead.writeUInt32LE(0x004e4942, 4); // BIN

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.concat([header, jsonChunkHead, jsonBuf, binChunkHead, outBin]));
  console.log(`[trim-anims] Wrote ${outPath} (${(totalLen / 1024).toFixed(1)} KB, ${outAnimations.length} clips)`);
}

if (require.main === module) {
  const [u1, u2, out] = process.argv.slice(2);
  if (!u1 || !u2 || !out) {
    console.error('Usage: node tools/trim-anims.js <UAL1_Standard.glb> <UAL2_Standard.glb> <out/anims.glb>');
    process.exit(1);
  }
  buildTrimmedGlb(u1, u2, out);
}
