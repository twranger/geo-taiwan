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
