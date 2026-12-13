/* tests/sim-check.js — 執行 1,000 場 9 局模擬並驗證 POLISH.md §6 所有校準門檻 */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const BBData = require(path.join(root, 'assets/baseball/bb-data.js'));
const BBPhysics = require(path.join(root, 'assets/baseball/bb-physics.js'));
const BBEngine = require(path.join(root, 'assets/baseball/bb-engine.js'));
const BBCpu = require(path.join(root, 'assets/baseball/bb-cpu.js'));

const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const db = BBData.buildDatabase({
  amisPlayers: read('assets/baseball/data/amis-players.json'),
  opponentPlayers: read('assets/baseball/data/opponent-players.json'),
  opponents: read('assets/baseball/data/opponents.json'),
  gameRatings: read('assets/baseball/data/game-ratings.json')
});

function simulateOneGame(awayTeam, homeTeam, seed, difficulty) {
  const g = BBEngine.createGame({
    awayTeam,
    homeTeam,
    innings: 9,
    seed
  });

  let guard = 0;
  while (!g.finished && guard < 1200) {
    guard++;
    BBCpu.maybeChangePitcher(g, BBEngine);
    const pPlan = BBCpu.choosePitch(g, difficulty);
    const pitcher = BBEngine.getCurrentPitcher(g);
    const batter = BBEngine.getCurrentBatter(g).player;
    const pitch = BBPhysics.computePitch(
      pitcher,
      Object.assign({}, pPlan.pitchChoice, { batterBats: batter.bats }),
      pPlan.aimX,
      pPlan.aimY,
      BBEngine.getPitcherStaminaRatio(g),
      g.rng
    );
    const sPlan = BBCpu.chooseSwing(g, pitch, difficulty);
    sPlan.precomputedPitch = pitch;
    BBEngine.resolvePitch(g, pPlan.pitchChoice, pPlan.aimX, pPlan.aimY, sPlan);
  }
  return g;
}

function summarize(games) {
  let runs = 0, ab = 0, h = 0, hr = 0, so = 0, bb = 0, sf = 0, pitches = 0;
  let dp = 0, sb = 0, cs = 0;
  let homeWins = 0, awayWins = 0, ties = 0;

  for (const g of games) {
    if (g.winner === 'home') homeWins++;
    else if (g.winner === 'away') awayWins++;
    else ties++;

    for (const k of ['away', 'home']) {
      const t = g.teams[k];
      runs += t.score;
      dp += (t.dp || 0);
      sb += (t.sb || 0);
      cs += (t.cs || 0);
      for (const bs of t.batterStats) {
        ab += bs.ab;
        h += bs.h;
        hr += bs.hr;
        so += bs.so;
        bb += bs.bb;
        sf += (bs.sf || 0);
      }
      for (const ps of t.pitcherStats) {
        pitches += ps.pitches;
      }
    }
  }

  const n = games.length;
  const hbp = games.reduce((acc, g) => acc + ['away', 'home'].reduce((s, k) => s + g.teams[k].batterStats.reduce((x, b) => x + (b.hbp || 0), 0), 0), 0);
  const pa = ab + bb + hbp + sf;
  const obp = pa > 0 ? (h + bb + hbp) / pa : 0;
  const stealAtt = sb + cs;
  return {
    games: n,
    runsPerTeam: runs / (n * 2),
    battingAvg: ab > 0 ? h / ab : 0,
    obp,
    hrPerGame: hr / n,
    soPerTeam: so / (n * 2),
    bbPerTeam: bb / (n * 2),
    pitchesPerTeam: pitches / (n * 2),
    dpPerGame: dp / n,
    sb,
    cs,
    stealRate: stealAtt > 0 ? sb / stealAtt : 0,
    homeWinRate: homeWins / n,
    homeWinRateNoTies: (homeWins + awayWins) > 0 ? homeWins / (homeWins + awayWins) : 0.5,
    awayWinRate: awayWins / n,
    tieRate: ties / n
  };
}

function cloneWithStats(team, overrides) {
  return Object.assign({}, team, {
    lineup: team.lineup.map(slot => ({
      pos: slot.pos,
      player: Object.assign({}, slot.player, {
        batting: Object.assign({}, slot.player.batting, overrides.batting || {})
      })
    })),
    pitchers: team.pitchers.map(p => Object.assign({}, p, {
      pitching: Object.assign({}, p.pitching, overrides.pitching || {})
    }))
  });
}

const amisTeam = BBData.loadSavedAmisLineup(db);
const oppKeys = ['p12', 'cpbl_champ', 'asia_stars', 'all_taiwan'];
const oppTeams = oppKeys.map(k => BBData.buildOpponentTeam(db, k));

const mainGames = [];
for (let i = 0; i < 1000; i++) {
  const opp = oppTeams[i % oppTeams.length];
  mainGames.push(simulateOneGame(opp, amisTeam, 20260001 + i, 'normal'));
}
const s = summarize(mainGames);
let unfinished = 0, scoreMismatch = 0;
for (const g of mainGames) {
  if (!g.finished) unfinished++;
  for (const k of ['away', 'home']) {
    const sumInn = (g.inningScores[k] || []).reduce((a, b) => a + b, 0);
    if (sumInn !== g.teams[k].score) scoreMismatch++;
  }
}


console.log('=== 1,000 場 9 局模擬統計（普通難度） ===');
console.log(`每隊每場得分：${s.runsPerTeam.toFixed(2)}   （目標 4.0–5.0）`);
console.log(`全隊打擊率：  .${Math.round(s.battingAvg * 1000).toString().padStart(3, '0')}  （目標 .250–.270）`);
console.log(`全隊上壘率：  .${Math.round(s.obp * 1000).toString().padStart(3, '0')}  （目標 .315–.340）`);
console.log(`每場全壘打：  ${s.hrPerGame.toFixed(2)}   （兩隊合計，目標 1.4–2.2）`);
console.log(`每場三振：    ${s.soPerTeam.toFixed(2)}   （每隊，目標 6.0–10.0）`);
console.log(`每場保送：    ${s.bbPerTeam.toFixed(2)}   （每隊，目標 2.5–4.5）`);
console.log(`平均投球數：  ${s.pitchesPerTeam.toFixed(1)}  （每隊，目標 120–160）`);
console.log(`每場雙殺打：  ${s.dpPerGame.toFixed(2)}   （兩隊合計）`);
console.log(`盜壘成功率：  ${(s.stealRate * 100).toFixed(1)}%  （成功 ${s.sb}／嘗試 ${s.sb + s.cs}，目標 65%–80%）`);

const superAmis = cloneWithStats(amisTeam, {
  batting: { traj: 4, con: 95, pow: 95, spd: 92, arm: 92, def: 92, fld: 92 },
  pitching: { velo: 158, ctl: 95, sta: 95, def: 92, k: 95 }
});
const avgOpp = cloneWithStats(oppTeams[1], {
  batting: { traj: 2, con: 70, pow: 70, spd: 70, arm: 70, def: 70, fld: 70 },
  pitching: { velo: 144, ctl: 70, sta: 70, def: 70, k: 70 }
});
const sVsAvg = [];
for (let i = 0; i < 200; i++) {
  sVsAvg.push(simulateOneGame(avgOpp, superAmis, 90001 + i, 'normal'));
}
const sWinRate = summarize(sVsAvg).homeWinRate;

const conS = cloneWithStats(amisTeam, { batting: { con: 95, pow: 70, traj: 2 } });
const conE = cloneWithStats(amisTeam, { batting: { con: 44, pow: 70, traj: 2 } });
let abS = 0, hS = 0, abE = 0, hE = 0;
for (let i = 0; i < 150; i++) {
  const g1 = simulateOneGame(avgOpp, conS, 50001 + i, 'normal');
  g1.teams.home.batterStats.forEach(b => { abS += b.ab; hS += b.h; });
  const g2 = simulateOneGame(avgOpp, conE, 60001 + i, 'normal');
  g2.teams.home.batterStats.forEach(b => { abE += b.ab; hE += b.h; });
}
const avgConS = hS / abS;
const avgConE = hE / abE;

const powS = cloneWithStats(amisTeam, { batting: { con: 72, pow: 95, traj: 4 } });
const powE = cloneWithStats(amisTeam, { batting: { con: 72, pow: 44, traj: 1 } });
let paPS = 0, hrPS = 0, paPE = 0, hrPE = 0;
for (let i = 0; i < 200; i++) {
  const g1 = simulateOneGame(avgOpp, powS, 70001 + i, 'normal');
  g1.teams.home.batterStats.forEach(b => { paPS += b.ab + b.bb + (b.sf || 0); hrPS += b.hr; });
  const g2 = simulateOneGame(avgOpp, powE, 80001 + i, 'normal');
  g2.teams.home.batterStats.forEach(b => { paPE += b.ab + b.bb + (b.sf || 0); hrPE += b.hr; });
}
const hrPaS = hrPS / paPS;
const hrPaE = hrPE / paPE;
const hrRatio = hrPaS / Math.max(0.0001, hrPaE);

// 鏡像對決（1,000 場完全相同的隊伍互打，驗證後攻主場優勢在 50%–56%）
const mirrorGames = [];
for (let i = 0; i < 1000; i++) {
  mirrorGames.push(simulateOneGame(avgOpp, avgOpp, 300001 + i, 'normal'));
}
const mirror = summarize(mirrorGames);

console.log('\n=== 能力值與公平性驗證 ===');
console.log(`全 S 隊對 OVR 70 勝率： ${(sWinRate * 100).toFixed(1)}%   （目標 >= 80%）`);
console.log(`巧打 S 打擊率：         .${Math.round(avgConS * 1000).toString().padStart(3, '0')}  （目標 .310–.350）`);
console.log(`巧打 E 打擊率：         .${Math.round(avgConE * 1000).toString().padStart(3, '0')}  （目標 .190–.230，差 ${(avgConS - avgConE).toFixed(3)}）`);
console.log(`長打 S 全壘打／打席：   ${(hrPaS * 100).toFixed(2)}% （目標 5.0%–8.0%）`);
console.log(`長打 E 全壘打／打席：   ${(hrPaE * 100).toFixed(2)}% （目標 0.3%–1.0%，倍率 ${hrRatio.toFixed(1)}x）`);
console.log(`鏡像對決後攻勝率：      ${(mirror.homeWinRateNoTies * 100).toFixed(1)}%（含和局 ${(mirror.homeWinRate * 100).toFixed(1)}%，和局 ${(mirror.tieRate * 100).toFixed(1)}%，目標 50%–56%）`);

const checks = [
  ['每隊每場得分 (4.0-5.0)', s.runsPerTeam >= 4.0 && s.runsPerTeam <= 5.0],
  ['全隊打擊率 (.250-.270)', s.battingAvg >= 0.250 && s.battingAvg <= 0.270],
  ['全隊上壘率 (.315-.340)', s.obp >= 0.315 && s.obp <= 0.340],
  ['每場全壘打 (1.4-2.2)', s.hrPerGame >= 1.4 && s.hrPerGame <= 2.2],
  ['每場三振 (6.0-10.0)', s.soPerTeam >= 6.0 && s.soPerTeam <= 10.0],
  ['每場保送 (2.5-4.5)', s.bbPerTeam >= 2.5 && s.bbPerTeam <= 4.5],
  ['平均投球數 (120-160)', s.pitchesPerTeam >= 120 && s.pitchesPerTeam <= 160],
  ['盜壘成功率 (65%-80%)', s.stealRate >= 0.65 && s.stealRate <= 0.80],
  ['全S勝率 (>=80%)', sWinRate >= 0.80],
  ['巧打S打擊率 (.310-.350)', avgConS >= 0.310 && avgConS <= 0.350],
  ['巧打E打擊率 (.190-.230)', avgConE >= 0.190 && avgConE <= 0.230],
  ['長打S全壘打率 (5%-8%)', hrPaS >= 0.05 && hrPaS <= 0.08],
  ['長打E全壘打率 (0.3%-1%)', hrPaE >= 0.003 && hrPaE <= 0.01],
  ['鏡像對決後攻勝率 (50%-56%)', mirror.homeWinRateNoTies >= 0.50 && mirror.homeWinRateNoTies <= 0.56]
,
  ['1000場全部完賽 (unfinished=0)', unfinished === 0],
  ['局分合計守恆 (scoreMismatch=0)', scoreMismatch === 0]
];
const failed = checks.filter(c => !c[1]);
console.log('\n=== 檢查總結 ===');
checks.forEach(([name, ok]) => console.log(`${ok ? '[PASS]' : '[FAIL]'} ${name}`));
process.exit(failed.length ? 1 : 0);
