'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const net = require('node:net');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const BASE = path.join(ROOT, 'assets', 'baseball');

function loadBrowserRuntime() {
  const c = vm.createContext({ console, URLSearchParams, location: { search: '' }, TextEncoder, TextDecoder });
  c.window = c;
  const mods = [
    'bb-data', 'bb-physics', 'bb-lab-core', 'bb-liveball', 'bb-lab-bridge',
    'bb-rules', 'bb-engine', 'bb-manual-ledger', 'bb-tactics', 'bb-fixed-step',
    'bb-batting', 'bb-relay', 'bb-pitch-lab', 'bb-pitch-bridge', 'bb-cpbl-cal',
    'bb-cpu', 'bb-v9-modes'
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
  return { c, db };
}

test('P0-4: HBP increments hbp (never bb) and is a dead ball (no steal)', () => {
  const { c, db } = loadBrowserRuntime();
  const h = c.BBData.loadSavedAmisLineup(db);
  const a = c.BBData.buildOpponentTeam(db, 'p12');
  const E = c.BBEngine;
  const g = E.createGame({ awayTeam: a, homeTeam: h, innings: 9, seed: 101 });
  // Put a runner on 1B and attempt steal on HBP -> dead ball: runner forced to 2B, NO sb/cs credited
  const r1 = g.teams.away.lineup[8].player;
  g.bases[0] = r1;
  const batter = E.getCurrentBatterStat(g);
  const pitcher = E.getCurrentPitcherStat(g);
  const res = E.resolvePitch(g, { name: '直球' }, 0, 0, {
    swung: false,
    steal: true,
    precomputedPitch: { isHbp: true, isStrike: false, name: '直球', label: '直球', level: 0, speedKmh: 142 }
  });
  assert.equal(res.play.type, 'hbp');
  assert.equal(batter.hbp, 1);
  assert.equal(batter.bb, 0);
  assert.equal(pitcher.hbp, 1);
  assert.equal(pitcher.bb, 0);
  assert.equal(res.stealResult, null);
  assert.equal(g.teams.away.sb, 0);
  assert.equal(g.teams.away.cs, 0);
  assert.equal(g.bases[1], r1);
});

test('P0-3: Authoritative umpire call with framing and full ABS rollback on 3rd strike', () => {
  const { c, db } = loadBrowserRuntime();
  const h = c.BBData.loadSavedAmisLineup(db);
  const a = c.BBData.buildOpponentTeam(db, 'p12');
  const E = c.BBEngine, V9 = c.BBV9Modes;
  const g = E.createGame({ awayTeam: a, homeTeam: h, innings: 9, seed: 202 });
  g.strikes = 2;
  g.outs = 2;
  const pitch = { endX: 1.03, endY: 0, isStrike: false, name: '直球', label: '直球', level: 0, speedKmh: 148 };
  const call = V9.evaluateUmpireCall(pitch, { umpireMode: 'challenge', framingScore: 1, rng: () => 0.9 });
  assert.equal(call.calledStrike, true);
  assert.equal(call.trueStrike, false);

  const snap = E.captureStateSnapshot(g);
  const res1 = E.resolvePitch(g, { name: '直球' }, 1.03, 0, {
    swung: false,
    precomputedPitch: pitch,
    calledStrike: call.calledStrike
  });
  // Framed strike 3 ended the half-inning!
  assert.equal(res1.play.type, 'strikeout');
  assert.equal(g.half, 'bottom');

  // ABS Challenge overturns -> full rollback & re-resolve as ball!
  const ch = V9.challengeUmpireCall(call, 2);
  assert.equal(ch.overturned, true);
  assert.equal(ch.remaining, 2);
  E.restoreStateSnapshot(g, snap);
  const res2 = E.resolvePitch(g, { name: '直球' }, 1.03, 0, {
    swung: false,
    precomputedPitch: pitch,
    calledStrike: ch.trueStrike
  });
  assert.equal(res2.play.type, 'ball');
  assert.equal(g.half, 'top');
  assert.equal(g.outs, 2);
  assert.equal(g.strikes, 2);
  assert.equal(g.balls, 1);
});

test('P0-2: bb-ui.js createGame has single seed property and online state_digest wiring', () => {
  const uiSrc = fs.readFileSync(path.join(BASE, 'bb-ui.js'), 'utf8');
  const idx = uiSrc.indexOf('game = Engine.createGame({');
  assert.ok(idx > 0);
  const snippet = uiSrc.slice(idx, idx + 180);
  const seedMatches = snippet.match(/\bseed\s*:/g) || [];
  assert.equal(seedMatches.length, 1, 'createGame options must have exactly one seed key');
  assert.ok(uiSrc.includes("type: 'state_digest'"), 'online state_digest sync must exist');
  assert.ok(uiSrc.includes('labContactInput:'), 'swing_commit must forward labContactInput');
});

test('P1-1: BBCpblCal.pitchWeight matches Chinese pitch names from BBPhysics.getPitchList', () => {
  const { c, db } = loadBrowserRuntime();
  const h = c.BBData.loadSavedAmisLineup(db);
  const pitcher = h.pitchers[0];
  const pList = c.BBPhysics.getPitchList(pitcher);
  const g2s = { strikes: 2, balls: 0, bases: [null, null, null] };
  const slider = pList.find((p) => p.name === '滑球') || { name: '滑球', level: 4 };
  const fork = pList.find((p) => p.name === '指叉球') || { name: '指叉球', level: 4 };
  assert.equal(c.BBCpblCal.resolvePitchCode(slider), 'SL');
  assert.equal(c.BBCpblCal.resolvePitchCode(fork), 'FO');
  assert.ok(c.BBCpblCal.pitchWeight(slider, g2s) > slider.level);
  assert.ok(c.BBCpblCal.pitchWeight(fork, g2s) > fork.level);
  assert.equal(c.BBCpblCal.BENCHMARKS.verifiedPrimarySource, false);
});

test('P1-2: EventLedger.updateEvent updates deferred playId in place without duplicate rows', () => {
  const { c } = loadBrowserRuntime();
  const ledger = c.BBV9Modes.createEventLedger('TEST');
  const id = ledger.nextPlayId(1, 'top');
  ledger.recordEvent({ playId: id, inning: 1, half: 'top', batter: 'A', pitcher: 'B', outcome: 'pending', badge: '場內球', outs: 0, bases: '---', score: '0:0' });
  ledger.updateEvent(id, { outcome: 'hit', badge: '二壘安打', outs: 0, bases: '-2-', score: '1:0' });
  assert.equal(ledger.count(), 1);
  const row = ledger.getLastEvent();
  assert.equal(row.playId, id);
  assert.equal(row.outcome, 'hit');
  assert.equal(row.badge, '二壘安打');
  assert.equal(row.bases, '-2-');
  assert.equal(row.score, '1:0');
});

test('P0-5: Hardened WebSocket relay enforces room cap, isolation, ping/pong, and fragmentation', { timeout: 10000 }, async (t) => {
  const { createRelayServer, parseFrames } = require(path.join(ROOT, 'server', 'bb-pvp-relay.js'));
  const { server } = createRelayServer({ maxRoomSize: 2, maxPayloadBytes: 512 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const sockets = [];
  t.after(() => { for (const s of sockets) s.destroy(); server.close(); });

  function makeMaskedFrame(opcode, payloadBuf, fin = true) {
    const mask = crypto.randomBytes(4);
    const len = payloadBuf.length;
    let head;
    if (len < 126) {
      head = Buffer.from([(fin ? 0x80 : 0x00) | opcode, 0x80 | len]);
    } else {
      head = Buffer.alloc(4);
      head[0] = (fin ? 0x80 : 0x00) | opcode;
      head[1] = 0x80 | 126;
      head.writeUInt16BE(len, 2);
    }
    const masked = Buffer.alloc(len);
    for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ mask[i % 4];
    return Buffer.concat([head, mask, masked]);
  }

  function connectClient() {
    return new Promise((resolve, reject) => {
      const sock = net.createConnection({ host: '127.0.0.1', port });
      sock.setNoDelay(true); sockets.push(sock);
      const inbox = [];
      let upgraded = false;
      let buf = Buffer.alloc(0);
      sock.on('connect', () => {
        const key = crypto.randomBytes(16).toString('base64');
        sock.write(
          `GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
        );
      });
      sock.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        if (!upgraded) {
          const idx = buf.indexOf('\r\n\r\n');
          if (idx === -1) return;
          upgraded = true;
          buf = buf.subarray(idx + 4);
          resolve({ sock, inbox });
        }
        if (buf.length > 0) {
          const parsed = parseFrames(buf, 4096);
          buf = parsed.rest;
          for (const fr of parsed.frames) inbox.push(fr);
        }
      });
      sock.on('error', reject);
    });
  }

  const until = async (fn) => { const end = Date.now() + 2000; while (!fn() && Date.now() < end) await new Promise(r => setTimeout(r, 10)); assert.ok(fn(), 'Timed out waiting for WebSocket event'); };
  const c1 = await connectClient();
  const c2 = await connectClient();
  const c3 = await connectClient();

  // 1. Unjoined client cannot send to a room via obj.room
  c1.sock.write(makeMaskedFrame(0x1, Buffer.from(JSON.stringify({ room: 'ROOM1', data: 'hack' }))));
  await until(() => c1.inbox.some((f) => f.opcode === 0x1 && f.data.toString().includes('not_joined')));

  // 2. Join room up to cap=2; 3rd client rejected with room_full
  c1.sock.write(makeMaskedFrame(0x1, Buffer.from(JSON.stringify({ join: 'ROOM1' }))));
  c2.sock.write(makeMaskedFrame(0x1, Buffer.from(JSON.stringify({ join: 'ROOM1' }))));
  await until(() => c1.inbox.some(f => f.data.toString().includes('"joined"')) && c2.inbox.some(f => f.data.toString().includes('"joined"')));
  c3.sock.write(makeMaskedFrame(0x1, Buffer.from(JSON.stringify({ join: 'ROOM1' }))));
  await until(() => c3.inbox.some((f) => f.opcode === 0x1 && f.data.toString().includes('room_full')));

  // 3. Fragmented text frame reassembly from c1 -> delivered to c2
  const fullMsg = JSON.stringify({ type: 'ping_test', seq: 7 });
  const p1 = Buffer.from(fullMsg.slice(0, 10));
  const p2 = Buffer.from(fullMsg.slice(10));
  c1.sock.write(makeMaskedFrame(0x1, p1, false));
  c1.sock.write(makeMaskedFrame(0x0, p2, true));
  await until(() => c2.inbox.some((f) => f.opcode === 0x1 && f.data.toString() === fullMsg));

  // 4. Ping -> Pong echo
  c1.sock.write(makeMaskedFrame(0x9, Buffer.from('hi')));
  await until(() => c1.inbox.some((f) => f.opcode === 0xA && f.data.toString() === 'hi'));


});

test('audit: RNG snapshot restores exact sequence and used pitchers', () => {
  const {c,db}=loadBrowserRuntime(), E=c.BBEngine;
  const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:9,seed:123});
  const snap=E.captureStateSnapshot(g); const expected=Array.from({length:20},()=>g.rng());
  g.teams.home.usedPitcherIds.add('extra'); E.restoreStateSnapshot(g,snap);
  assert.deepEqual(Array.from({length:20},()=>g.rng()),expected);
  assert.equal(g.teams.home.usedPitcherIds.has('extra'),false);
});
test('audit: ABS replay with a live steal consumes the same RNG as direct correct call', () => {
  const {c,db}=loadBrowserRuntime(), E=c.BBEngine;
  function make(){const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:9,seed:123});g.bases[0]=g.teams.away.lineup[8].player;return g;}
  const a=make(),b=make();
  const pitch={endX:1.03,endY:0,isStrike:false,name:'直球',label:'直球',level:0,speedKmh:148};
  const snap=E.captureStateSnapshot(a);const input={swung:false,steal:true,precomputedPitch:pitch};
  E.resolvePitch(a,{name:'直球'},0,0,{...input,calledStrike:true});
  E.restoreStateSnapshot(a,snap);E.resolvePitch(a,{name:'直球'},0,0,{...input,calledStrike:false});
  E.resolvePitch(b,{name:'直球'},0,0,{...input,calledStrike:false});
  assert.equal(JSON.stringify(E.captureStateSnapshot(a)),JSON.stringify(E.captureStateSnapshot(b)));
});
test('audit: passed ball on first strike scores runner and preserves strike count', () => {
  const {c,db}=loadBrowserRuntime(), E=c.BBEngine;
  const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:9,seed:123});
  g.bases[2]=g.teams.away.lineup[8].player;
  const r=E.resolvePitch(g,{name:'直球'},0,0,{swung:false,precomputedPitch:{passedBall:true,isStrike:true,endX:0,endY:0,name:'直球',label:'直球',level:0,speedKmh:140}});
  assert.equal(r.play.type,'strike');assert.equal(r.play.wpRuns,1);assert.equal(g.strikes,1);assert.equal(g.teams.away.score,1);assert.equal(g.bases[2],null);assert.equal(E.getCurrentBatterStat(g).rbi,0);
});
test('audit: protocol parser rejects unmasked client, fragmented control, reserved opcode', () => {
  const {parseFrames}=require('../server/bb-pvp-relay.js');
  for(const bytes of [[0x81,0],[0x09,0x80,0,0,0,0],[0x83,0x80,0,0,0,0]])assert.equal(parseFrames(Buffer.from(bytes),512,true).error,'protocol_error');
});
test('audit: third-out pickoff ends the last inning and credits pitching outs',()=>{
  const {c,db}=loadBrowserRuntime(),E=c.BBEngine;const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:1,seed:1});
  g.half='bottom';g.outs=2;g.teams.away.score=1;g.inningScores.away=[1];g.bases[0]=g.teams.home.lineup[8].player;const ps=E.getCurrentPitcherStat(g);
  const r=E.applyPickoff(g,{valid:true,baseIdx:0,outcome:'out',text:'牽制出局'});assert.equal(r.halfEnded,true);assert.equal(g.finished,true);assert.equal(g.winner,'away');assert.equal(ps.outsRecorded,1);
});
test('audit: loaded bases intentional walk uses normal score and no pitch',()=>{
  const {c,db}=loadBrowserRuntime(),E=c.BBEngine;const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:1,seed:1});
  g.half='bottom';g.bases=[1,2,3].map(i=>g.teams.home.lineup[i].player);const bs=E.getCurrentBatterStat(g),ps=E.getCurrentPitcherStat(g);const r=E.intentionalWalk(g);
  assert.equal(r.runs,1);assert.equal(g.teams.home.score,1);assert.equal(g.inningScores.home[0],1);assert.equal(bs.bb,1);assert.equal(bs.rbi,1);assert.equal(ps.bb,1);assert.equal(ps.runsAllowed,1);assert.equal(ps.pitches,0);assert.equal(g.walkOff,true);assert.equal(g.finished,true);
});
test('audit: pickoff error advances runner and scores without RBI',()=>{
  const {c,db}=loadBrowserRuntime(),E=c.BBEngine;const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:1,seed:1});
  g.bases[2]=g.teams.away.lineup[8].player;const r=E.applyPickoff(g,{valid:true,baseIdx:2,outcome:'error',text:'暴傳'});
  assert.equal(r.runs,1);assert.equal(g.inningScores.away[0],1);assert.equal(g.teams.home.errors,1);assert.equal(E.getCurrentPitcherStat(g).runsAllowed,1);assert.equal(E.getCurrentBatterStat(g).rbi,0);
});
test('audit: pickoff penalty affects steal probability',()=>{const {c}=loadBrowserRuntime();const r={batting:{spd:70}}, catcher={batting:{arm:70}};assert.equal(c.BBPhysics.resolveSteal(r,catcher,()=>0.5),true);assert.equal(c.BBPhysics.resolveSteal(r,catcher,()=>0.5,0.18),false);});
test('audit: catcher plan chooses real pitch arsenal at two strikes',()=>{const {c}=loadBrowserRuntime();const pitcher={pitching:{pitches:{'滑球':4,'變速球':3}}};const list=c.BBPhysics.getPitchList(pitcher);const plan=c.BBV9Modes.createCatcherPlan(pitcher,{strikes:2,balls:0},()=>0.4,list);assert.ok(plan.pitchIdx>0);assert.equal(plan.pitchName,list[plan.pitchIdx].name);});

test('item4: BB + passed ball walks batter and advances existing 3B runner as unearned', () => {
  const { c, db } = loadBrowserRuntime();
  const E = c.BBEngine;
  const g = E.createGame({ awayTeam: c.BBData.buildOpponentTeam(db, 'p12'), homeTeam: c.BBData.loadSavedAmisLineup(db), innings: 9, seed: 4401 });
  g.balls = 3;
  g.strikes = 1;
  g.bases = [null, null, g.teams.away.lineup[2].player];
  g.baseUnearned = [false, false, false];
  const ps = E.getCurrentPitcherStat(g);
  const res = E.resolvePitch(g, { name: '直球', speed: 145, movement: 0.2 }, 0, 0, {
    swung: false,
    calledStrike: false,
    precomputedPitch: { label: '直球', speedKmh: 145, isStrike: false, isHbp: false, passedBall: true, endX: 0.9, endY: -1.4 }
  });
  assert.equal(res.play.type, 'walk');
  assert.equal(res.play.passedBall, true);
  assert.equal(res.play.wpRuns, 1);
  assert.equal(g.teams.away.score, 1);
  assert.equal(ps.runsAllowed, 1);
  assert.equal(ps.earnedRuns, 0, 'passed ball run must be unearned');
  assert.ok(g.bases[0], 'walked batter occupies 1B');
  assert.equal(g.bases[2], null, '3B runner scored on passed ball');
});

test('item4: DTS + steal on same pitch does not double-advance stealing runner', () => {
  const { c, db } = loadBrowserRuntime();
  const E = c.BBEngine;
  const g = E.createGame({ awayTeam: c.BBData.buildOpponentTeam(db, 'p12'), homeTeam: c.BBData.loadSavedAmisLineup(db), innings: 9, seed: 4402 });
  const r1 = g.teams.away.lineup[1].player;
  g.outs = 2; // 2 outs makes DTS eligible even with 1B occupied
  g.strikes = 2;
  g.bases = [r1, null, null];
  g.rng = (() => { let calls = 0; const seq = [0.01, 0.01, 0.01, 0.01]; return () => seq[calls++ % seq.length]; })();
  const res = E.resolvePitch(g, { name: '指叉球', speed: 132, movement: 0.5 }, 0, -1.5, {
    swung: false,
    calledStrike: true,
    steal: true,
    precomputedPitch: { label: '指叉球', speedKmh: 132, isStrike: true, isHbp: false, passedBall: true, endX: 0.1, endY: -1.5 }
  });
  assert.equal(res.stealResult.safe, true);
  assert.equal(res.play.type, 'dropped_third_strike');
  assert.equal(res.play.safe, true);
  assert.equal(g.bases[1], r1, 'stealing runner must stop at 2B and not be double-advanced to 3B');
  assert.equal(g.bases[2], null);
  assert.ok(g.bases[0], 'batter reached 1B on DTS');
});

test('item4: fielding error marks runner unearned and error-extended 3-out inning charges 0 ER', () => {
  const { c, db } = loadBrowserRuntime();
  const E = c.BBEngine;
  const g = E.createGame({ awayTeam: c.BBData.buildOpponentTeam(db, 'p12'), homeTeam: c.BBData.loadSavedAmisLineup(db), innings: 9, seed: 4403 });
  g.outs = 2;
  g.errorOuts = 1; // 2 outs + 1 errorOut = 3 -> all subsequent runs in half-inning are unearned
  g.bases = [g.teams.away.lineup[1].player, g.teams.away.lineup[2].player, g.teams.away.lineup[3].player];
  const ps = E.getCurrentPitcherStat(g);
  E.intentionalWalk(g);
  assert.equal(ps.runsAllowed, 1);
  assert.equal(ps.earnedRuns, 0, 'runs after error-extended 3rd out must be unearned');
  const snap = E.captureStateSnapshot(g);
  assert.equal(snap.errorOuts, 1);
  g.errorOuts = 0;
  E.restoreStateSnapshot(g, snap);
  assert.equal(g.errorOuts, 1, 'snapshot restores errorOuts');
});

test('item3: BBOnline validateMessage and per-pitch sync barrier reject stale/duplicate/invalid frames', () => {
  const BBOnline = require(path.join(ROOT, 'assets/baseball/bb-online.js'));
  assert.equal(BBOnline.validateMessage({ type: 'unknown_hack' }), false);
  assert.equal(BBOnline.validateMessage({ type: 'pitch_commit', pitchIdx: 99, aimX: 0, aimY: 0, accuracyErr: 0 }), false);
  assert.equal(BBOnline.validateMessage({ type: 'pitch_commit', seq: 0, pitchIdx: 0, aimX: 0.1, aimY: -0.2, accuracyErr: 0.05 }), true);

  const barrier = BBOnline.createSyncBarrier();
  assert.equal(barrier.acceptPitchCommit({ type: 'pitch_commit', seq: 0, pitchIdx: 0, aimX: 0, aimY: 0, accuracyErr: 0 }), true);
  assert.equal(barrier.acceptPitchCommit({ type: 'pitch_commit', seq: 0, pitchIdx: 0, aimX: 0, aimY: 0, accuracyErr: 0 }), false, 'duplicate pitch rejected');
  assert.equal(barrier.acceptSwingCommit({ type: 'swing_commit', seq: 99, swung: true }), false, 'mismatched seq rejected');
  assert.equal(barrier.acceptSwingCommit({ type: 'swing_commit', seq: 0, swung: true }), true);
  assert.equal(barrier.acceptStateDigest({ type: 'state_digest', seq: 1, hash: 'h1', snapshot: {} }), true);
  assert.equal(barrier.acceptStateDigest({ type: 'state_digest', seq: 1, hash: 'h1', snapshot: {} }), false, 'stale digest rejected');
  assert.equal(barrier.acceptStateDigest({ type: 'state_digest', seq: 1, hash: 'h1', snapshot: {}, forced: true }), true, 'forced reconnect digest accepted');
});

test('item3: WebSocket relay enforces room token, prevents role hijacking, and emits peer_left on disconnect', async () => {
  const { createRelayServer } = require(path.join(ROOT, 'server/bb-pvp-relay.js'));
  const { server } = createRelayServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const openRaw = (onMsg) => new Promise((resolve, reject) => {
    const sock = net.connect(port, '127.0.0.1');
    let upgraded = false;
    let buf = Buffer.alloc(0);
    sock.on('connect', () => {
      sock.write('GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n');
    });
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx >= 0) {
          upgraded = true;
          buf = buf.subarray(idx + 4);
          resolve(sock);
        }
      }
      if (upgraded && buf.length >= 2) {
        while (buf.length >= 2) {
          const len = buf[1] & 0x7f;
          let off = 2, plen = len;
          if (len === 126) { if (buf.length < 4) break; plen = buf.readUInt16BE(2); off = 4; }
          if (buf.length < off + plen) break;
          const payload = buf.subarray(off, off + plen).toString('utf8');
          buf = buf.subarray(off + plen);
          try { onMsg(JSON.parse(payload)); } catch (_) {}
        }
      }
    });
    sock.on('error', reject);
  });
  const sendMasked = (sock, obj) => {
    const payload = Buffer.from(JSON.stringify(obj), 'utf8');
    const mask = Buffer.from([1, 2, 3, 4]);
    const head = payload.length < 126
      ? Buffer.from([0x81, 0x80 | payload.length])
      : Buffer.from([0x81, 0x80 | 126, (payload.length >> 8) & 255, payload.length & 255]);
    const masked = Buffer.alloc(payload.length);
    for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i % 4];
    sock.write(Buffer.concat([head, mask, masked]));
  };
  const waitFor = (arr, pred, ms = 1000) => new Promise((res, rej) => {
    const start = Date.now();
    const tick = () => {
      const hit = arr.find(pred);
      if (hit) return res(hit);
      if (Date.now() - start > ms) return rej(new Error('timeout'));
      setTimeout(tick, 10);
    };
    tick();
  });

  const mHost = [], mBad = [], mDup = [], mGuest = [];
  const sHost = await openRaw((m) => mHost.push(m));
  const sBad = await openRaw((m) => mBad.push(m));
  const sDup = await openRaw((m) => mDup.push(m));
  const sGuest = await openRaw((m) => mGuest.push(m));
  try {
    sendMasked(sHost, { join: 'TOKROOM', role: 'host', token: 'SECRET99' });
    await waitFor(mHost, (m) => m.joined === 'TOKROOM');

    sendMasked(sBad, { join: 'TOKROOM', role: 'guest', token: 'WRONG' });
    await waitFor(mBad, (m) => m.error === 'invalid_token');

    sendMasked(sDup, { join: 'TOKROOM', role: 'host', token: 'SECRET99' });
    await waitFor(mDup, (m) => m.error === 'role_taken');

    sendMasked(sGuest, { join: 'TOKROOM', role: 'guest', token: 'SECRET99' });
    await waitFor(mGuest, (m) => m.joined === 'TOKROOM');

    sGuest.destroy();
    await waitFor(mHost, (m) => m.peer_left === 'TOKROOM');
  } finally {
    sHost.destroy(); sBad.destroy(); sDup.destroy(); sGuest.destroy();
    server.close();
  }
});

test('item15 audit: default ledger preserves inherited runner flags and records earned runs', () => {
  const { c, db } = loadBrowserRuntime(); const E = c.BBEngine;
  const g = E.createGame({ awayTeam:c.BBData.buildOpponentTeam(db,'p12'), homeTeam:c.BBData.loadSavedAmisLineup(db), innings:9,seed:711 });
  const M = c.BBManual, ps = E.getCurrentPitcherStat(g);
  assert.equal(c.BBLabBridge.mode(),5);
  g.bases = [g.teams.away.lineup[1].player,null,g.teams.away.lineup[3].player];
  g.baseUnearned = [true,false,false];
  M.autoCommit(g,{result:'1B',bases:1},{distanceM:20},E);
  assert.equal(g.teams.away.score,1);assert.equal(ps.earnedRuns,1);
  assert.equal(g.baseUnearned[0],false);assert.equal(g.baseUnearned[1],true);assert.equal(g.baseUnearned[2],false);
  M.autoCommit(g,{result:'HR',bases:4},{distanceM:125},E);
  assert.equal(ps.runsAllowed,4);assert.equal(ps.earnedRuns,3);assert.deepEqual(Array.from(g.baseUnearned),[false,false,false]);
});
test('item15 audit: ledger error extends inning and marks the new runner', () => {
  const { c,db } = loadBrowserRuntime(); const E=c.BBEngine;
  const g=E.createGame({awayTeam:c.BBData.buildOpponentTeam(db,'p12'),homeTeam:c.BBData.loadSavedAmisLineup(db),innings:9,seed:712});
  g.outs=2;const ps=E.getCurrentPitcherStat(g);const M=c.BBManual;
  M.autoCommit(g,{result:'ERR',bases:1},{distanceM:10},E);
  assert.equal(g.errorOuts,1); assert.equal(g.baseUnearned[0],true);
  M.autoCommit(g,{result:'HR',bases:4},{distanceM:125},E);
  assert.equal(ps.runsAllowed,2);assert.equal(ps.earnedRuns,0);
});
test('item15 audit: barrier cannot reopen an active pitch or accept a stale forced digest',()=>{
  const O=require(path.join(BASE,'bb-online.js')); const b=O.createSyncBarrier();
  const pitch=seq=>({type:'pitch_commit',seq,pitchIdx:0,aimX:0,aimY:0,accuracyErr:0});
  const dig=(seq,forced=false)=>({type:'state_digest',seq,hash:'h',snapshot:{},forced});
  assert.equal(b.acceptPitchCommit(pitch(1)),false);
  assert.equal(b.beginPitch(0),true); assert.equal(b.beginPitch(1),false);
  assert.equal(b.acceptSwingCommit({type:'swing_commit',seq:0,swung:true}),true);
  assert.equal(b.acceptPitchCommit(pitch(0)),false);assert.equal(b.acceptPitchCommit(pitch(1)),false);
  assert.equal(b.acceptStateDigest(dig(1)),true);assert.equal(b.acceptStateDigest(dig(0,true)),false);
  assert.equal(b.acceptPitchCommit(pitch(1)),true);
});
