'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const V9 = require('../assets/baseball/bb-v9-modes.js');

test('EventLedger assigns unique playIds and exports valid UTF-8 BOM CSV', () => {
  const ledger = V9.createEventLedger('AMIS-01');
  const id1 = ledger.nextPlayId(1, 'top');
  const id2 = ledger.nextPlayId(1, 'bottom');
  assert.equal(id1, 'AMIS-01-I1T-P001');
  assert.equal(id2, 'AMIS-01-I1B-P002');
  ledger.recordEvent({ playId: id1, inning: 1, half: 'top', batter: '陳晨威', pitcher: '陳義信', pitchType: '四縫線速球', releaseKmh: 147, plateKmh: 134.2, exitKmh: 162.5, launchDeg: 28, distanceM: 124, outcome: 'HR', badge: '全壘打', outs: 0, bases: '---', score: '1:0' });
  assert.throws(() => ledger.recordEvent({ playId: id1 }), /Duplicate playId/);
  const csv = ledger.buildCsv();
  assert.ok(csv.startsWith('\uFEFFplayId,inning,half,batter'));
  assert.ok(csv.includes('AMIS-01-I1T-P001,1,上,陳晨威,陳義信'));
});

test('ABS Challenge retains challenge on overturn and deducts when upheld', () => {
  const missedCall = { calledStrike: true, trueStrike: false, challengeable: true };
  const r1 = V9.challengeUmpireCall(missedCall, 2);
  assert.equal(r1.allowed, true);
  assert.equal(r1.overturned, true);
  assert.equal(r1.remaining, 2);

  const correctCall = { calledStrike: true, trueStrike: true, challengeable: true };
  const r2 = V9.challengeUmpireCall(correctCall, 2);
  assert.equal(r2.overturned, false);
  assert.equal(r2.remaining, 1);

  const noRem = V9.challengeUmpireCall(missedCall, 0);
  assert.equal(noRem.allowed, false);
});

test('Catcher framing expands borderline strike call and dirt miss triggers passedBall', () => {
  const edgeBall = { endX: 1.05, endY: 0.1 };
  const goodFrame = V9.evaluateCatcherFrame(edgeBall, 1.04, 0.1);
  assert.equal(goodFrame.framingScore, 1.0);
  assert.equal(goodFrame.passedBall, false);
  const ump = V9.evaluateUmpireCall(edgeBall, { umpireMode: 'challenge', framingScore: goodFrame.framingScore, rng: () => 0.5 });
  assert.equal(ump.calledStrike, true);
  assert.equal(ump.trueStrike, false);

  const dirtBall = { endX: 0.2, endY: -1.35 };
  const missDirt = V9.evaluateCatcherFrame(dirtBall, -0.5, 0.2);
  assert.equal(missDirt.passedBall, true);
});

test('Pickoff resolves out, error, and safe with steal penalty', () => {
  const game = { bases: [{ name: '陳晨威', speed: 95 }, null, null] };
  assert.equal(V9.resolvePickoff(game, 1, 0, () => 0.01).valid, false);
  assert.equal(V9.resolvePickoff(game, 0, 0, () => 0.01).outcome, 'out');
  assert.equal(V9.resolvePickoff(game, 0, 0, () => 0.11).outcome, 'error');
  const safe = V9.resolvePickoff(game, 0, 0, () => 0.5);
  assert.equal(safe.outcome, 'safe');
  assert.ok(safe.stealPenalty > 0);
});

test('PlayerLock detects when locked batter, runner, pitcher, or catcher is involved', () => {
  const fakeEngine = {
    getOffenseKey: (g) => g.half === 'top' ? 'away' : 'home',
    getDefenseKey: (g) => g.half === 'top' ? 'home' : 'away',
    getCurrentBatter: (g) => g.curBatter,
    getCurrentPitcher: (g) => g.curPitcher
  };
  const lockBat = V9.createPlayerLock('home', { id: 'p20', name: '張育成', pos: 'SS' });
  assert.equal(V9.isLockedPlayerTurn(lockBat, { half: 'bottom', curBatter: { id: 'p20', name: '張育成' }, bases: [null, null, null] }, fakeEngine).involved, true);
  assert.equal(V9.isLockedPlayerTurn(lockBat, { half: 'bottom', curBatter: { id: 'p99', name: '隊友' }, bases: [null, null, null] }, fakeEngine).involved, false);

  const lockCat = V9.createPlayerLock('home', { id: 'c2', name: '高志綱', pos: 'C' });
  const cTurn = V9.isLockedPlayerTurn(lockCat, { half: 'top', bases: [null, null, null] }, fakeEngine);
  assert.equal(cTurn.involved, true);
  assert.equal(cTurn.role, 'catcher');
});

test('Home Run Derby counts 10 outs, free takes, HRs, streaks, and max distance', () => {
  const d = V9.createDerbyState({ id: 'p1', name: '林智勝' }, 3);
  assert.equal(V9.recordDerbySwing(d, { outcome: 'take' }).outAdded, false);
  assert.equal(d.outs, 0);
  const hr1 = V9.recordDerbySwing(d, { outcome: 'inplay', isHomeRun: true, distanceM: 128, exitVelo: 168 });
  assert.equal(hr1.isHR, true);
  assert.equal(d.hrs, 1);
  assert.equal(d.longestM, 128);
  assert.equal(d.outs, 0);
  V9.recordDerbySwing(d, { outcome: 'whiff' });
  V9.recordDerbySwing(d, { outcome: 'foul' });
  assert.equal(d.finished, false);
  const fin = V9.recordDerbySwing(d, { outcome: 'inplay', isHomeRun: false, distanceM: 82, exitVelo: 140 });
  assert.equal(fin.finished, true);
  assert.equal(d.outs, 3);
  assert.equal(d.hrs, 1);
});


const BBData = require('../assets/baseball/bb-data.js');
const BBPhysics = require('../assets/baseball/bb-physics.js');
const BBEngine = require('../assets/baseball/bb-engine.js');
const BBManager = require('../assets/baseball/bb-manager.js');
const makeMockTeam = (id, name) => ({
  id, name,
  lineup: Array.from({ length: 9 }, (_, i) => ({ pos: i === 0 ? 'C' : 'CF', player: { id: `${id}_b${i}`, name: `${name}打者${i + 1}`, pos: i === 0 ? 'C' : 'CF', speed: 80, contact: 75, power: 75, fielding: 75, arm: 75 } })),
  pitchers: [{ id: `${id}_p1`, name: `${name}投手1`, control: 72, velocity: 145, stamina: 100, pitches: ['fourSeam', 'slider'] }],
  bench: []
});


test('Wild Pitch advances runners and scores runner from third base', () => {
  const g = BBEngine.createGame({ awayTeam: makeMockTeam('a', '客隊'), homeTeam: makeMockTeam('h', '主隊'), innings: 9, difficulty: 'normal', seed: 42 });
  const r1 = { id: 'r1', name: '跑者一', speed: 80 };
  const r3 = { id: 'r3', name: '跑者三', speed: 82 };
  g.bases = [r1, null, r3];
  const beforeScore = g.teams.away.score;
  const adv = BBEngine.advanceRunnersOnWildPitch(g);
  assert.equal(adv.runs, 1);
  assert.equal(adv.advanced, 2);
  assert.equal(g.teams.away.score, beforeScore + 1);
  assert.equal(g.bases[0], null);
  assert.equal(g.bases[1].id, 'r1');
  assert.equal(g.bases[2], null);
});

test('Dropped Third Strike follows official rule 5.05(a)(2) (1B empty or 2 outs only)', () => {
  const g = BBEngine.createGame({ awayTeam: makeMockTeam('a', '客隊'), homeTeam: makeMockTeam('h', '主隊'), innings: 9, difficulty: 'normal', seed: 99 });
  const batter = BBEngine.getCurrentBatter(g);
  const pitcher = BBEngine.getCurrentPitcher(g);
  const catcher = { name: '捕手', arm: 70, fielding: 70 };
  const pitch = { label: '指叉球', speedKmh: 136, endX: 0.2, endY: -1.45, passedBall: true };

  // Case 1: 0 outs, 1B occupied -> NOT eligible
  g.outs = 0;
  g.bases = [{ id: 'occ', name: '一壘跑者' }, null, null];
  const blocked = BBEngine.resolveDroppedThirdStrike(g, batter, pitcher, catcher, pitch, { isWildPitch: false, isPassedBall: true, severity: 0.8 }, () => 0.1);
  assert.equal(blocked, null);

  // Case 2: 0 outs, 1B empty, low RNG -> safe at 1B (0 outs added, K credited)
  g.bases = [null, null, null];
  const safeRes = BBEngine.resolveDroppedThirdStrike(g, batter, pitcher, catcher, pitch, { isWildPitch: true, isPassedBall: false, severity: 0.8 }, () => 0.05);
  assert.equal(safeRes.type, 'dropped_third_strike');
  assert.equal(safeRes.safe, true);
  assert.equal(g.outs, 0);
  assert.equal(g.bases[0].name, batter.name);

  // Case 3: 2 outs, 1B occupied -> eligible! High RNG -> catcher throws out at 1B (2-3)
  g.outs = 2;
  g.bases = [{ id: 'occ2', name: '一壘跑者' }, null, null];
  const outRes = BBEngine.resolveDroppedThirdStrike(g, BBEngine.getCurrentBatter(g), pitcher, catcher, pitch, { isWildPitch: true, isPassedBall: false, severity: 0.4 }, () => 0.95);
  assert.equal(outRes.type, 'strikeout');
  assert.equal(outRes.droppedThirdStrike, 'out');
  assert.equal(outRes.safe, false);
});

test('Team Manager tracks standings, pitcher fatigue rotation, and persistent TP upgrades', () => {
  const st = BBManager.createManagerState('amis');
  const pitchers = [{ id: 'p1', name: '陽介仁' }, { id: 'p2', name: '陳義信' }, { id: 'p3', name: '郭源治' }];
  const rec1 = BBManager.getRecommendedStarter(st, pitchers);
  assert.equal(rec1.pitcher.id, 'p1');

  const res = BBManager.recordMatchResult(st, { myScore: 5, oppScore: 2, opponentName: '12強中華', starterId: 'p1', pitchesThrown: 95, rotationSize: 3 });
  assert.equal(res.outcome, 'win');
  assert.equal(res.tpEarned, 30);
  assert.equal(st.wins, 1);
  assert.equal(st.streak, 1);
  assert.ok(BBManager.getPitcherFatigue(st, 'p1') >= 75);

  const rec2 = BBManager.getRecommendedStarter(st, pitchers);
  assert.equal(rec2.pitcher.id, 'p2');

  const tr = BBManager.trainPlayer(st, 'b1', 'pwr');
  assert.equal(tr.ok, true);
  assert.equal(tr.boost, 2);
  const upgraded = BBManager.applyManagerUpgrades([{ id: 'b1', name: '張育成', power: 88 }], st);
  assert.equal(upgraded[0].power, 90);
});
