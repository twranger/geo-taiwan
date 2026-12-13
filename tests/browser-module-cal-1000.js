#!/usr/bin/env node
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const BASE = path.join(ROOT, 'assets', 'baseball');

function runChunk(startIdx, count, difficulty) {
  const c = vm.createContext({ console, URLSearchParams, location: { search: '' } });
  c.window = c;
  const mods = [
    'bb-data', 'bb-physics', 'bb-lab-core', 'bb-liveball', 'bb-lab-bridge',
    'bb-rules', 'bb-engine', 'bb-manual-ledger', 'bb-tactics', 'bb-fixed-step',
    'bb-batting', 'bb-relay', 'bb-pitch-lab', 'bb-pitch-bridge', 'bb-cpbl-cal', 'bb-cpu'
  ];
  for (const n of mods) {
    vm.runInContext(fs.readFileSync(path.join(BASE, n + '.js'), 'utf8'), c, { filename: n + '.js' });
  }
  const read = (n) => JSON.parse(fs.readFileSync(path.join(BASE, 'data', n + '.json'), 'utf8'));
  const db = c.BBData.buildDatabase({
    amisPlayers: read('amis-players'),
    opponentPlayers: read('opponent-players'),
    opponents: read('opponents'),
    gameRatings: read('game-ratings')
  });
  const E = c.BBEngine, P = c.BBPhysics, C = c.BBCpu;
  const stats = {
    games: count, finished: 0, unfinished: 0, scoreMismatch: 0,
    runs: 0, ab: 0, h: 0, bb: 0, hbp: 0, sf: 0, hr: 0, so: 0, pitches: 0,
    sb: 0, cs: 0, dp: 0, errors: []
  };
  for (let i = 0; i < count; i++) {
    const seed = 20260001 + startIdx + i;
    const g = E.createGame({
      awayTeam: c.BBData.buildOpponentTeam(db, 'p12'),
      homeTeam: c.BBData.loadSavedAmisLineup(db),
      innings: 9,
      seed
    });
    let guard = 0;
    try {
      while (!g.finished && guard++ < 1200) {
        C.maybeChangePitcher(g, E);
        const plan = C.choosePitch(g, difficulty);
        const b = E.getCurrentBatter(g).player;
        const p = E.getCurrentPitcher(g);
        const pitch = P.computePitch(p, Object.assign({}, plan.pitchChoice, { batterBats: b.bats }), plan.aimX, plan.aimY, E.getPitcherStaminaRatio(g), g.rng);
        const swing = C.chooseSwing(g, pitch, difficulty);
        swing.precomputedPitch = pitch;
        E.resolvePitch(g, plan.pitchChoice, plan.aimX, plan.aimY, swing);
      }
      if (g.finished) stats.finished += 1;
      else stats.unfinished += 1;
    } catch (e) {
      stats.errors.push(`seed ${seed}: ${e && e.message ? e.message : String(e)}`);
    }
    for (const k of ['away', 'home']) {
      const t = g.teams[k];
      const sumInn = g.inningScores[k].reduce((a, b) => a + b, 0);
      if (sumInn !== t.score) stats.scoreMismatch += 1;
      stats.runs += t.score;
      stats.sb += t.sb || 0;
      stats.cs += t.cs || 0;
      stats.dp += t.dp || 0;
      for (const b of t.batterStats) {
        for (const f of ['ab', 'h', 'bb', 'hbp', 'sf', 'hr', 'so']) stats[f] += b[f] || 0;
      }
      for (const p of t.pitcherStats) stats.pitches += p.pitches || 0;
    }
  }
  return stats;
}

if (!isMainThread) {
  const res = runChunk(workerData.startIdx, workerData.count, workerData.difficulty);
  parentPort.postMessage(res);
} else {
  const totalGames = Number(process.argv[2] || 1000);
  const difficulty = process.argv[3] || 'normal';
  const workers = Math.min(2, totalGames);
  const t0 = performance.now();
  const promises = [];
  const baseCount = Math.floor(totalGames / workers);
  let offset = 0;
  for (let w = 0; w < workers; w++) {
    const cnt = w === workers - 1 ? totalGames - offset : baseCount;
    const startIdx = offset;
    offset += cnt;
    promises.push(new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: { startIdx, count: cnt, difficulty } });
      worker.on('message', resolve);
      worker.on('error', reject);
    }));
  }
  Promise.all(promises).then((parts) => {
    const agg = {
      games: 0, finished: 0, unfinished: 0, scoreMismatch: 0,
      runs: 0, ab: 0, h: 0, bb: 0, hbp: 0, sf: 0, hr: 0, so: 0, pitches: 0,
      sb: 0, cs: 0, dp: 0, errors: []
    };
    for (const p of parts) {
      for (const k of Object.keys(agg)) {
        if (k === 'errors') agg.errors.push(...p.errors);
        else agg[k] += p[k];
      }
    }
    const elapsedSec = ((performance.now() - t0) / 1000).toFixed(2);
    const runsPerTeam = agg.runs / (2 * agg.games);
    const avg = agg.h / agg.ab;
    const obp = (agg.h + agg.bb + agg.hbp) / (agg.ab + agg.bb + agg.hbp + agg.sf);
    const hrPerGame = agg.hr / agg.games;
    const soPerTeam = agg.so / (2 * agg.games);
    const bbPerTeam = agg.bb / (2 * agg.games);
    const pitchesPerTeam = agg.pitches / (2 * agg.games);
    const sbPct = (agg.sb + agg.cs) > 0 ? (agg.sb / (agg.sb + agg.cs)) * 100 : 0;

    console.log(`=== ${agg.games} 場新版 Browser-Module (mode 5 + PitchBridge) 模擬統計（${difficulty}・${elapsedSec}s）===`);
    console.log(`每隊每場得分：${runsPerTeam.toFixed(2)}   （目標 4.0–5.0）`);
    console.log(`全隊打擊率：  .${Math.round(avg * 1000).toString().padStart(3, '0')}  （目標 .250–.270）`);
    console.log(`全隊上壘率：  .${Math.round(obp * 1000).toString().padStart(3, '0')}  （目標 .315–.340）`);
    console.log(`每場全壘打：  ${hrPerGame.toFixed(2)}   （兩隊合計，目標 1.4–2.2）`);
    console.log(`每場三振：    ${soPerTeam.toFixed(2)}   （每隊，目標 6.0–10.0）`);
    console.log(`每場保送：    ${bbPerTeam.toFixed(2)}   （每隊，目標 2.5–4.5）`);
    console.log(`平均投球數：  ${pitchesPerTeam.toFixed(1)}  （每隊，目標 120–160）`);
    console.log(`盜壘成功率：  ${sbPct.toFixed(1)}%  （成功 ${agg.sb}／嘗試 ${agg.sb + agg.cs}，目標 65%–80%）`);

    const checks = [
      ['每隊每場得分 (4.0-5.0)', runsPerTeam >= 4.0 && runsPerTeam <= 5.0],
      ['全隊打擊率 (.250-.270)', avg >= 0.250 && avg <= 0.270],
      ['全隊上壘率 (.315-.340)', obp >= 0.315 && obp <= 0.340],
      ['每場全壘打 (1.4-2.2)', hrPerGame >= 1.4 && hrPerGame <= 2.2],
      ['每場三振 (6.0-10.0)', soPerTeam >= 6.0 && soPerTeam <= 10.0],
      ['每場保送 (2.5-4.5)', bbPerTeam >= 2.5 && bbPerTeam <= 4.5],
      ['平均投球數 (120-160)', pitchesPerTeam >= 120 && pitchesPerTeam <= 160],
      ['盜壘成功率 (65%-80%)', sbPct >= 65 && sbPct <= 80],
      [`全部完賽 (unfinished=${agg.unfinished})`, agg.unfinished === 0],
      [`局分合計守恆 (scoreMismatch=${agg.scoreMismatch})`, agg.scoreMismatch === 0],
      [`零執行錯誤 (errors=${agg.errors.length})`, agg.errors.length === 0]
    ];
    console.log('\n=== 檢查總結 ===');
    let failed = 0;
    for (const [label, ok] of checks) {
      console.log(`[${ok ? 'PASS' : 'FAIL'}] ${label}`);
      if (!ok) failed += 1;
    }
    process.exitCode = failed > 0 ? 1 : 0;
  });
}
