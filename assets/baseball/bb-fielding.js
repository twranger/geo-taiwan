/* bb-fielding.js — 第五輪即時互動守備與跑壘引擎（移動、撲接、蓄力傳球、封殺／觸殺／雙殺、結果回寫 Engine） */
(function (root) {
  'use strict';

  const BASE_DIST = 27.43; // 90 ft
  const D = BASE_DIST * Math.SQRT1_2; // 19.396m
  // 座標約定與 3D 球場一致：本壘 (0,0)、一壘 (+D, -D)、二壘 (0, -2D)、三壘 (-D, -D)
  const BASES = [
    { idx: 0, key: 'HOME', label: '本壘', x: 0, z: 0 },
    { idx: 1, key: '1B', label: '一壘', x: D, z: -D },
    { idx: 2, key: '2B', label: '二壘', x: 0, z: -2 * D },
    { idx: 3, key: '3B', label: '三壘', x: -D, z: -D }
  ];

  const DEFAULT_POS = {
    P:  { x: 0,     z: -18.44 },
    C:  { x: 0,     z: 1.55 },
    '1B': { x: 18.2,  z: -24.5 },
    '2B': { x: 10.8,  z: -38.5 },
    SS: { x: -10.8, z: -38.5 },
    '3B': { x: -18.2, z: -24.5 },
    LF: { x: -38.0, z: -72.0 },
    CF: { x: 0.0,   z: -84.0 },
    RF: { x: 38.0,  z: -72.0 }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const hypot = (dx, dz) => Math.hypot(dx, dz);

  // 記錄投球前 game 狀態快照，以便互動守備結束後將真實結果回寫
  function capturePrePitchSnapshot(game) {
    const offKey = game.half === 'top' ? 'away' : 'home';
    const defKey = game.half === 'top' ? 'home' : 'away';
    const off = game.teams[offKey];
    const def = game.teams[defKey];
    const bs = off.batterStats[off.batterIdx];
    const ps = def.pitcherStats[def.pitcherStats.length - 1];
    return {
      inning: game.inning,
      half: game.half,
      balls: game.balls,
      strikes: game.strikes,
      outs: game.outs,
      bases: game.bases.slice(),
      finished: game.finished,
      winner: game.winner,
      walkOff: game.walkOff,
      offKey,
      defKey,
      batterIdx: off.batterIdx,
      offScore: off.score,
      offHits: off.hits,
      offDp: off.dp,
      defErrors: def.errors,
      awayInn: game.inningScores.away.slice(),
      homeInn: game.inningScores.home.slice(),
      logLen: game.log.length,
      bs: Object.assign({}, bs),
      psOuts: ps.outsRecorded,
      psHits: ps.hitsAllowed,
      psRuns: ps.runsAllowed,
      psHr: ps.hrAllowed
    };
  }

  function restorePrePitchForManualFielding(game, snap) {
    const off = game.teams[snap.offKey];
    const def = game.teams[snap.defKey];
    game.inning = snap.inning;
    game.half = snap.half;
    game.balls = 0;
    game.strikes = 0;
    game.outs = snap.outs;
    game.bases = snap.bases.slice();
    game.finished = false;
    game.winner = null;
    game.walkOff = false;
    off.batterIdx = snap.batterIdx;
    off.score = snap.offScore;
    off.hits = snap.offHits;
    off.dp = snap.offDp;
    def.errors = snap.defErrors;
    game.inningScores.away = snap.awayInn.slice();
    game.inningScores.home = snap.homeInn.slice();
    game.log.length = snap.logLen;
    Object.assign(off.batterStats[snap.batterIdx], snap.bs);
    const ps = def.pitcherStats[def.pitcherStats.length - 1];
    ps.outsRecorded = snap.psOuts;
    ps.hitsAllowed = snap.psHits;
    ps.runsAllowed = snap.psRuns;
    ps.hrAllowed = snap.psHr;
  }

  function basePos(b) {
    return BASES[b === 4 ? 0 : clamp(b, 0, 3)];
  }

  function buildFielders(game) {
    const defKey = game.half === 'top' ? 'home' : 'away';
    const def = game.teams[defKey];
    const byPos = {};
    def.lineup.forEach((sl) => { byPos[sl.pos] = sl.player; });
    const pitcher = def.pitchers[def.activePitcherIdx] || def.pitchers[0];
    byPos.P = pitcher;

    const list = [];
    Object.keys(DEFAULT_POS).forEach((pos) => {
      const p = byPos[pos] || def.lineup[0].player;
      const fld = (p && p.fielding && p.fielding.fld) || 70;
      const arm = (p && p.fielding && p.fielding.arm) || 70;
      const spd = (p && p.batting && p.batting.spd) || 70;
      list.push({
        pos,
        player: p,
        name: p ? p.name : pos,
        number: p ? p.number : '',
        x: DEFAULT_POS[pos].x,
        z: DEFAULT_POS[pos].z,
        homeX: DEFAULT_POS[pos].x,
        homeZ: DEFAULT_POS[pos].z,
        vx: 0,
        vz: 0,
        rotY: Math.atan2(-DEFAULT_POS[pos].x, -DEFAULT_POS[pos].z),
        maxSpeed: 5.6 + (spd / 100) * 3.1, // 5.6..8.7 m/s
        fld,
        arm,
        spd,
        hasBall: false,
        diveT: 0,
        diveDirX: 0,
        diveDirZ: 0,
        throwAnimT: 0,
        animState: 'idle' // idle | run | dive | grounder | throw
      });
    });
    return list;
  }

  function buildRunners(game, batter) {
    const runners = [];
    // 現有壘上跑者（3B -> 2B -> 1B）
    for (let b = 3; b >= 1; b--) {
      const p = game.bases[b - 1];
      if (!p) continue;
      const spd = (p.batting && p.batting.spd) || 70;
      const bp = basePos(b);
      runners.push({
        id: p.id || `r${b}`,
        player: p,
        name: p.name,
        isBatter: false,
        fromBase: b,
        targetBase: b,
        x: bp.x,
        z: bp.z,
        rotY: 0,
        speed: 5.9 + (spd / 100) * 2.4,
        startDelay: 0.20,
        forced: false,
        out: false,
        scored: false,
        needsTagUp: false,
        safe: true
      });
    }
    // 打者由本壘出發往一壘
    const bSpd = (batter.batting && batter.batting.spd) || 70;
    runners.push({
      id: batter.id || 'batter',
      player: batter,
      name: batter.name,
      isBatter: true,
      fromBase: 0,
      targetBase: 1,
      x: 0,
      z: 0,
      rotY: Math.atan2(D, -D),
      speed: 5.7 + (bSpd / 100) * 2.3,
      startDelay: 0.55,
      forced: true,
      out: false,
      scored: false,
      needsTagUp: false,
      safe: false
    });
    // 判定封殺狀態（連續佔壘者皆被迫推進）
    const r1 = runners.find((r) => r.fromBase === 1);
    const r2 = runners.find((r) => r.fromBase === 2);
    const r3 = runners.find((r) => r.fromBase === 3);
    if (r1) { r1.forced = true; r1.targetBase = 2; r1.safe = false; }
    if (r1 && r2) { r2.forced = true; r2.targetBase = 3; r2.safe = false; }
    if (r1 && r2 && r3) { r3.forced = true; r3.targetBase = 4; r3.safe = false; }
    return runners;
  }

  // 建立互動守備／跑壘即時階段
  function createSession(game, swing, fieldPreview, opts) {
    const offKey = game.half === 'top' ? 'away' : 'home';
    const batter = game.teams[offKey].lineup[game.teams[offKey].batterIdx].player;
    const isPlayerDefense = Boolean(opts && opts.playerDefense);
    const isPlayerOffense = Boolean(opts && opts.playerOffense);
    const difficulty = (opts && opts.difficulty) || 'normal';

    const lx = (fieldPreview && fieldPreview.landing) ? fieldPreview.landing.x : Math.sin((swing.sprayAngle || 0) * Math.PI / 180) * (swing.distanceM || 45);
    const lz = (fieldPreview && fieldPreview.landing) ? -Math.abs(fieldPreview.landing.y) : -Math.cos((swing.sprayAngle || 0) * Math.PI / 180) * (swing.distanceM || 45);
    const dist = Math.max(10, hypot(lx, lz));
    const isGrounder = swing.battedType === 'grounder' || swing.battedType === 'bunt';
    const isLiner = swing.battedType === 'liner';

    // 計算逼真的球飛行與滾動參數
    const flightDur = isGrounder
      ? clamp(dist / 30, 0.35, 0.72)
      : isLiner
        ? clamp(dist / 36, 0.55, 1.45)
        : clamp(1.35 + (dist / 85) * 2.1, 1.4, 3.6);
    const peakY = isGrounder ? 1.15 : (isLiner ? clamp(3.2 + dist * 0.06, 3.5, 9.5) : clamp(12 + dist * 0.24, 14, 34));

    const fielders = buildFielders(game);
    const runners = buildRunners(game, batter);

    // 飛球／平飛球標記壘上跑者需待接殺後再起跑（tag up）
    if (!isGrounder) {
      runners.forEach((r) => {
        if (!r.isBatter) {
          r.needsTagUp = true;
          r.targetBase = r.fromBase; // 先留在原壘觀望，落地或接殺後決定進壘
        }
      });
    }

    // 預估最佳攔截點，自動挑選離球最近、最快抵達的野手交給玩家操控
    const interceptX = isGrounder ? lx * 0.78 : lx;
    const interceptZ = isGrounder ? lz * 0.78 : lz;
    let bestIdx = 0;
    let bestEta = Infinity;
    fielders.forEach((f, i) => {
      if (f.pos === 'C' && dist > 16) return;
      if (f.pos === 'P' && dist > 26) return;
      const eta = hypot(f.x - interceptX, f.z - interceptZ) / f.maxSpeed;
      if (eta < bestEta) { bestEta = eta; bestIdx = i; }
    });

    const ball = {
      state: 'air', // air | rolling | held | thrown
      x: 0, y: 1.05, z: -0.2,
      startX: 0, startY: 1.05, startZ: -0.2,
      landX: lx, landZ: lz,
      vx: lx / Math.max(0.25, flightDur),
      vz: lz / Math.max(0.25, flightDur),
      t: 0,
      flightDur,
      peakY,
      bounced: false,
      holderIdx: -1,
      throwFromX: 0, throwFromY: 1.5, throwFromZ: 0,
      throwToX: 0, throwToY: 1.2, throwToZ: 0,
      throwTargetBase: 0,
      throwTargetFielderIdx: -1,
      throwT: 0,
      throwDur: 0.5,
      wildThrow: false
    };

    /* BB_LAB_V3_MANUAL */
    // Use the same physical trajectory for interception and actual manual play.
    const lab = swing.labLiveBall;
    if (lab && root.BBLiveBall && !lab.homeRun && lab.reason !== 'ground_rule_double') {
      ball.labPath = lab; ball.labElapsed = 0; ball.labContact = false;
      const fMap = Object.fromEntries(fielders.map(f => [f.pos, {position:[f.x,-f.z],speed:f.maxSpeed,reaction:0.25,maxHeight:2.25}]));
      const pick = root.BBLiveBall.intercept(lab, fMap);
      if (pick) {
        bestIdx = fielders.findIndex(f => f.pos === pick.fielder);
        ball.landX = pick.p[0]; ball.landZ = -pick.p[1];
      }
    }
    return {
      active: true,
      rng: game.rng,
      finished: false,
      elapsed: 0,
      maxDuration: 11.5,
      settleTimer: 0,
      isPlayerDefense,
      isPlayerOffense,
      difficulty,
      swing,
      fieldPreview,
      batter,
      fielders,
      runners,
      ball,
      controlledIdx: bestIdx,
      // 玩家即時輸入（鍵盤方向鍵／WASD＋虛擬搖桿）
      input: { moveX: 0, moveZ: 0, diveRequested: false, chargeBase: 0, chargeTime: 0 },
      // 結果統計
      outsRecorded: 0,
      runsScored: 0,
      caughtInAir: false,
      errorOccurred: false,
      outDescriptions: [],
      bannerText: '',
      doublePlay: false,
      caughtOnce: false,
      selectedRunnerIdx: -1,
      activeRundownIdx: -1
    };
  }

  // 玩家觸發撲接／跳接
  function requestDive(session) {
    if (!session || !session.active || !session.isPlayerDefense) return;
    const f = session.fielders[session.controlledIdx];
    if (!f || f.hasBall || f.diveT > 0) return;
    let dx = session.input.moveX;
    let dz = session.input.moveZ;
    if (hypot(dx, dz) < 0.1) {
      dx = session.ball.x - f.x;
      dz = session.ball.z - f.z;
    }
    const len = hypot(dx, dz) || 1;
    f.diveDirX = dx / len;
    f.diveDirZ = dz / len;
    f.diveT = 0.52;
    f.animState = 'dive';
  }

  // 開始／放開傳球蓄力（baseNum: 1=一壘, 2=二壘, 3=三壘, 4=本壘）

  // 依跑者狀況自動推薦最該傳的壘（1=一壘, 2=二壘, 3=三壘, 4=本壘）：有封殺優先傳最前方的封殺壘，否則傳一壘或領先跑者目標壘
  function getRecommendedThrowBase(session) {
    if (!session || !session.runners) return 1;
    const active = session.runners.filter((r) => !r.out && !r.scored);
    if (!active.length) return 1;
    // 1. 檢查封殺（forced 且尚未安全到壘）
    const forced = active.filter((r) => r.forced && !r.safe && r.targetBase >= 1 && r.targetBase <= 4);
    if (forced.length) {
      // 若有跑者被封殺在本壘/三壘/二壘，優先傳最領先的封殺壘（滿壘滾地抓本壘或二壘雙殺，一壘有人抓二壘）
      forced.sort((a, b) => b.targetBase - a.targetBase);
      return forced[0].targetBase;
    }
    // 2. 無封殺時，若打者跑者還沒到一壘，傳一壘最穩妥
    const batterRunner = active.find((r) => r.fromBase === 0 && !r.safe && r.targetBase === 1);
    if (batterRunner) return 1;
    // 3. 否則針對最前方正在推進的跑者傳向其目標壘
    const moving = active.filter((r) => !r.safe && r.targetBase >= 1 && r.targetBase <= 4);
    if (moving.length) {
      moving.sort((a, b) => b.targetBase - a.targetBase);
      return moving[0].targetBase;
    }
    return 1;
  }

  function startThrowCharge(session, baseNum) {
    if (!session || !session.active || !session.isPlayerDefense) return;
    if (session.ball.state !== 'held') return;
    session.input.chargeBase = baseNum;
    session.input.chargeTime = 0.01;
  }

  function releaseThrow(session, baseNum) {
    if (!session || !session.active) return;
    if (!session.input.chargeBase) return;
    const targetBase = baseNum || session.input.chargeBase;
    const charge = clamp(session.input.chargeTime / 0.65, 0.2, 1.0);
    session.input.chargeBase = 0;
    session.input.chargeTime = 0;
    if (!targetBase || session.ball.state !== 'held') return;
    executeThrow(session, targetBase, charge);
  }

  function executeThrow(session, targetBase, chargePower, allowRelay=true) {
    const b = session.ball;
    const thrower = session.fielders[b.holderIdx];
    if (!thrower) return;
    const bp = basePos(targetBase);

    // 找出補位該壘包的野手
    const coverMap = { 1: '1B', 2: (thrower.pos === '2B' ? 'SS' : '2B'), 3: '3B', 4: 'C' };
    let recIdx = session.fielders.findIndex((f) => f.pos === coverMap[targetBase] && f !== thrower);
    if (root.BBTactics && root.BBTactics.enabled(session)) {
      const route=root.BBTactics.direct(session,targetBase,b.holderIdx);
      if(route)recIdx=route.idx;
    }
    if (recIdx < 0) recIdx = session.fielders.findIndex((f) => f !== thrower);

    // 依臂力計算球速與是否暴投（低臂力過度蓄力容易暴投）
    const armSpeed = 24 + (thrower.arm / 100) * 16 + chargePower * 8; // 28..48 m/s
    let tx = bp.x;
    let tz = bp.z;
    /* BB_LAB_V7 */
    const relay = root.BBRelay && root.BBRelay.enabled(session) ? root.BBRelay : null;
    const route = relay && allowRelay && !session.isPlayerDefense ? relay.plan(session,targetBase,b.holderIdx,chargePower) : null;
    if(route){ recIdx=route.idx; [tx,tz]=route.target; }
    if(relay)relay.begin(session,route,targetBase);
    let wild = false;
    if (chargePower > 0.86 && thrower.arm < 68 && (session.rng || Math.random)() < (0.34 - thrower.arm * 0.003)) {
      wild = true;
      tx += ((session.rng || Math.random)() > 0.5 ? 1 : -1) * 5.2;
      tz += ((session.rng || Math.random)() > 0.5 ? 1 : -1) * 4.5;
      session.errorOccurred = true;
      session.bannerText = `${thrower.name} 傳球太用力，發生暴投！`;
    }

    const dist = Math.max(2, hypot(tx - thrower.x, tz - thrower.z));
    thrower.hasBall = false;
    thrower.throwAnimT = 0.42;
    thrower.animState = 'throw';
    thrower.rotY = Math.atan2(tx - thrower.x, tz - thrower.z);

    b.state = 'thrown';
    b.holderIdx = -1;
    b.throwFromX = thrower.x; b.throwFromY = 1.55; b.throwFromZ = thrower.z;
    b.throwToX = tx; b.throwToY = 1.25; b.throwToZ = tz;
    b.throwTargetBase = targetBase;
    b.throwTargetFielderIdx = recIdx;
    b.throwT = 0;
    const dpQuick = (session.outsRecorded >= 1 && targetBase === 1) ? 0.68 : 1.0;
    b.throwDur = (relay ? relay.time(thrower,dist,chargePower) : clamp(dist / armSpeed, 0.22, 1.35)) * dpQuick;
    b.wildThrow = wild;
  }

  // 打擊方跑壘指令（支援全體/個別進退壘、飛球再觸壘與夾殺折返）
  function commandRunners(session, mode) {
    if (!session || !session.active || !session.isPlayerOffense) return;
    const ballHeld = Boolean(session.ball && session.ball.state === 'held');
    session.runners.forEach((r) => {
      if (r.out || r.scored) return;
      const isRetreatSingle = mode.startsWith('retreat_') && mode !== 'retreat_all';
      const retBase = isRetreatSingle ? Number(mode.slice(8)) : -1;
      const isAdvSingle = mode.startsWith('base_');
      const advBase = isAdvSingle ? Number(mode.slice(5)) : -1;

      if (session.ledger) {
        if (r.needsTagUp && !session.caughtInAir) {
          // 飛球未接殺前強行離壘者，標記需要再觸壘，可按退壘回原壘
          if (mode === 'retreat_all' || (isRetreatSingle && (r.fromBase === retBase || r.targetBase === retBase))) {
            r.targetBase = Math.max(1, r.fromBase);
            r.safe = false;
            r.retreating = true;
          }
          return;
        }
        if (mode === 'advance_all' || (isAdvSingle && (r.fromBase === advBase || r.targetBase === advBase))) {
          r.targetBase = Math.min(4, Math.max(r.targetBase, r.fromBase + 1));
          r.safe = false;
          r.retreating = false;
          if (r.inRundown) r.inRundown = false;
        } else if ((mode === 'retreat_all' || (isRetreatSingle && (r.fromBase === retBase || r.targetBase === retBase))) && !r.forced) {
          r.targetBase = Math.max(1, r.fromBase);
          r.safe = false;
          r.retreating = true;
          if (ballHeld && r.progress > 0.12 && r.progress < 0.88) {
            r.inRundown = true;
            session.bannerText = '夾殺折返！按 E 衝壘或 Q 退回原壘';
          }
        }
        return;
      }

      if (mode === 'advance_all') {
        r.targetBase = Math.min(4, Math.max(r.targetBase, r.fromBase + 1));
        if (r.safe && r.targetBase < 4) { r.targetBase += 1; r.safe = false; }
        r.retreating = false;
      } else if (mode === 'retreat_all' || (isRetreatSingle && (r.fromBase === retBase || r.targetBase === retBase))) {
        if (!r.forced) {
          r.targetBase = Math.max(r.isBatter ? 1 : r.fromBase, r.targetBase - 1);
          r.safe = false;
          r.retreating = true;
          if (ballHeld && r.progress > 0.12 && r.progress < 0.88) {
            r.inRundown = true;
            session.bannerText = '夾殺折返！按 E 衝壘或 Q 退回原壘';
          }
        }
      } else if (isAdvSingle) {
        if (r.fromBase === advBase || r.targetBase === advBase) {
          r.targetBase = Math.min(4, r.targetBase + 1);
          r.safe = false;
          r.retreating = false;
        }
      }
    });
  }

  // 選取單一跑者（idx = -1 代表全體跑者）
  function selectRunner(session, idx) {
    if (!session || !session.runners) return -1;
    if (idx < 0 || idx >= session.runners.length) {
      session.selectedRunnerIdx = -1;
      return -1;
    }
    const r = session.runners[idx];
    if (!r || r.out || r.scored) {
      session.selectedRunnerIdx = -1;
      return -1;
    }
    session.selectedRunnerIdx = (session.selectedRunnerIdx === idx) ? -1 : idx;
    if (session.selectedRunnerIdx >= 0) {
      session.bannerText = `已鎖定跑者：${r.name}（E 衝壘・Q 退壘・F 假跑・空白鍵閃避）`;
    }
    return session.selectedRunnerIdx;
  }

  // 對單一（或全體）跑者下達進階指令：advance / retreat / feint / dodge
  function commandSelectedRunner(session, action) {
    if (!session || !session.active || !session.isPlayerOffense) return false;
    const targets = [];
    if (session.selectedRunnerIdx >= 0 && session.runners[session.selectedRunnerIdx]) {
      const sel = session.runners[session.selectedRunnerIdx];
      if (!sel.out && !sel.scored) targets.push(sel);
    }
    if (!targets.length) {
      session.runners.forEach((r) => { if (!r.out && !r.scored) targets.push(r); });
    }
    if (!targets.length) return false;
    const ballHeld = Boolean(session.ball && session.ball.state === 'held');
    let acted = false;
    targets.forEach((r) => {
      if (action === 'advance') {
        if (r.needsTagUp && !session.caughtInAir) return;
        r.targetBase = Math.min(4, Math.max(r.targetBase, r.fromBase + 1));
        r.safe = false;
        r.retreating = false;
        r.feintT = 0;
        acted = true;
      } else if (action === 'retreat') {
        if (r.forced) return;
        r.targetBase = Math.max(1, r.fromBase);
        r.safe = false;
        r.retreating = true;
        r.feintT = 0;
        if (ballHeld) {
          const bpA = basePos(r.fromBase);
          const bpB = basePos(Math.min(4, r.fromBase + 1));
          const dA = hypot(r.x - bpA.x, r.z - bpA.z);
          const dB = hypot(r.x - bpB.x, r.z - bpB.z);
          if (dA > 2.2 && dB > 2.2) {
            r.inRundown = true;
            session.bannerText = `夾殺折返！${r.name} 急停回壘（按 E 衝前壘・空白鍵閃避）`;
          }
        }
        acted = true;
      } else if (action === 'feint') {
        if (r.forced || r.fromBase >= 3) return;
        // 假跑誘傳：離壘衝刺 0.45 秒後自動急停回原壘，吸引守方誤傳
        r.feintT = 0.45;
        r.targetBase = Math.min(4, r.fromBase + 1);
        r.safe = false;
        r.retreating = false;
        session.bannerText = `${r.name} 假跑誘傳！吸引守備注意力！`;
        acted = true;
      } else if (action === 'dodge') {
        if (r.dodgeCooldown > 0) return;
        r.dodgeT = 0.48;
        r.dodgeCooldown = 1.6;
        session.bannerText = `${r.name} 滑壘閃避加速！`;
        acted = true;
      }
    });
    return acted;
  }

  function getRundownStatus(session) {
    if (!session || !session.runners) return null;
    const idx = session.runners.findIndex((r) => !r.out && !r.scored && r.inRundown);
    if (idx < 0) return null;
    const r = session.runners[idx];
    const backBase = Math.max(1, r.fromBase);
    const frontBase = Math.min(4, r.fromBase + 1);
    const bpBack = basePos(backBase);
    const bpFront = basePos(frontBase);
    return {
      runnerIdx: idx,
      name: r.name,
      backBase,
      frontBase,
      distBack: hypot(r.x - bpBack.x, r.z - bpBack.z),
      distFront: hypot(r.x - bpFront.x, r.z - bpFront.z),
      dodging: (r.dodgeT || 0) > 0
    };
  }

  // 記錄跑者出局並檢查是否構成雙殺
  /* BB_LAB_V5 */
  function recordRunnerOut(session, runner, desc, kind='tag', base=null) {
    if (runner.out || runner.scored) return;
    if (session.ledger && !root.BBManual.out(session,runner,kind,base)) return;
    runner.out = true;
    session.outsRecorded += 1;
    if(session.ledger) root.BBManual.refresh(session);
    session.outDescriptions.push(desc);
    if (session.outsRecorded >= 2) {
      session.doublePlay = true;
      session.bannerText = `雙殺打！${desc}`;
    } else {
      session.bannerText = desc;
    }
  }

  // 檢查持球野手是否完成封殺或觸殺
  function checkOutsAtFielder(session, fielder) {
    if (!fielder || !fielder.hasBall) return;
    // 1. 檢查是否踩在任一壘包上完成封殺
    for (let b = 1; b <= 4; b++) {
      const bp = basePos(b);
      if (hypot(fielder.x - bp.x, fielder.z - bp.z) <= 1.85) {
        session.runners.forEach((r) => {
          if (r.out || r.scored) return;
          // 封殺條件：跑者被迫前往此壘且尚未安全上壘；或飛球接殺後離壘未回壘
          if (session.ledger ? root.BBManual.forced(session,r) === b : ((r.forced && r.targetBase === b && !r.safe) || (session.caughtInAir && r.needsTagUp && r.fromBase === b && hypot(r.x - bp.x, r.z - bp.z) > 2.2))) {
            recordRunnerOut(session, r, `${fielder.name} 踩${bp.label}封殺 ${r.name} 出局！`,'force',b);
          }
        });
      }
    }
    // 2. 檢查是否直接觸殺離壘跑者（夾殺滑壘閃避期間縮短觸殺判定半徑）
    session.runners.forEach((r) => {
      if (r.out || r.scored || r.safe) return;
      const tagReach = (r.dodgeT || 0) > 0 ? 0.75 : 1.45;
      if (hypot(fielder.x - r.x, fielder.z - r.z) <= tagReach) {
        recordRunnerOut(session, r, `${fielder.name} 觸殺 ${r.name} 出局！`);
      }
    });
  }

  // 每幀更新即時守備與跑壘物理
  function step(session, dt, game) {
    if (!session || !session.active || session.finished) return;
    const h = Math.min(0.05, Math.max(0.001, dt || 0.016));
    session.elapsed += h;

    const b = session.ball;
    if (session.input.chargeBase > 0 && b.state === 'held') {
      session.input.chargeTime += h;
    }

    // 1. 更新球的位置
    if (b.labPath && (b.state === 'air' || b.state === 'rolling')) {
      b.labElapsed += h;
      const snap = root.BBLiveBall.sampleAt(b.labPath, b.labElapsed);
      b.x = snap.p[0]; b.z = -snap.p[1]; b.y = Math.max(0.08, snap.p[2]);
      b.vx = snap.v[0]; b.vz = -snap.v[1];
      const gnd = b.labPath.firstGround, wall = b.labPath.wallCrossing;
      const contacted = (gnd && b.labElapsed >= gnd.t) || (wall && b.labElapsed >= wall.t);
      if (contacted && !b.labContact) {
        b.labContact = true; b.bounced = true; b.state = 'rolling';
        session.runners.forEach(r => {
          if (!r.out && !r.scored && r.needsTagUp) {
            r.needsTagUp = false;
            r.targetBase = Math.min(4, r.fromBase + (Math.hypot(b.x,b.z)>62 ? 2 : 1));
            r.safe = false;
          }
        });
      }
    } else if (b.state === 'air') {
      b.t += h;
      const u = clamp(b.t / b.flightDur, 0, 1);
      b.x = b.startX + (b.landX - b.startX) * u;
      b.z = b.startZ + (b.landZ - b.startZ) * u;
      b.y = b.startY * (1 - u) + 4 * b.peakY * u * (1 - u);
      if (u >= 1) {
        b.state = 'rolling';
        b.bounced = true;
        b.y = 0.08;
        const speed = Math.min(20, hypot(b.vx, b.vz) * 0.45);
        const dirLen = hypot(b.landX, b.landZ) || 1;
        b.vx = (b.landX / dirLen) * speed;
        b.vz = (b.landZ / dirLen) * speed;
        // 球落地成安打：原本留壘觀望的跑者開始起跑
        session.runners.forEach((r) => {
          if (!r.out && !r.scored && r.needsTagUp) {
            r.needsTagUp = false;
            r.targetBase = Math.min(4, r.fromBase + (hypot(b.landX, b.landZ) > 62 ? 2 : 1));
            r.safe = false;
          }
        });
      }
    } else if (b.state === 'rolling') {
      const friction = Math.pow(0.24, h);
      b.vx *= friction;
      b.vz *= friction;
      b.x += b.vx * h;
      b.z += b.vz * h;
      b.y = 0.08;
      // 限制在全壘打牆內
      const rDist = hypot(b.x, b.z);
      if (rDist > 118) {
        b.x = (b.x / rDist) * 118;
        b.z = (b.z / rDist) * 118;
        b.vx *= -0.25;
        b.vz *= -0.25;
      }
    } else if (b.state === 'thrown') {
      b.throwT += h;
      const u = clamp(b.throwT / b.throwDur, 0, 1);
      b.x = b.throwFromX + (b.throwToX - b.throwFromX) * u;
      b.z = b.throwFromZ + (b.throwToZ - b.throwFromZ) * u;
      b.y = b.throwFromY * (1 - u) + b.throwToY * u + Math.sin(u * Math.PI) * Math.min(4.2, hypot(b.throwToX - b.throwFromX, b.throwToZ - b.throwFromZ) * 0.08);
      if (u >= 1) {
        if (b.wildThrow) {
          b.state = 'rolling';
          b.y = 0.08;
          b.vx = (b.throwToX - b.throwFromX) * 0.15;
          b.vz = (b.throwToZ - b.throwFromZ) * 0.15;
          b.wildThrow = false;
          if(root.BBRelay)root.BBRelay.clear(session);
        } else {
          const rec = session.fielders[b.throwTargetFielderIdx];
          if (rec && (!session.ledger || hypot(rec.x-b.throwToX,rec.z-b.throwToZ)<=4.2)) {
            // 補位野手伸展接球並順勢踩壘，避免快傳二壘拼雙殺時因距離差半步誤判漏球
            if (b.throwTargetBase >= 1 && b.throwTargetBase <= 4) {
              rec.x = b.throwToX;
              rec.z = b.throwToZ;
            }
            b.state = 'held';
            b.holderIdx = b.throwTargetFielderIdx;
            rec.hasBall = true;
            session.controlledIdx = b.throwTargetFielderIdx;
            const outsBefore = session.outsRecorded;
            if(!(root.BBRelay && root.BBRelay.received(session)))checkOutsAtFielder(session, rec);
            // 完成第一個封殺後若打者跑者尚未上一壘，提示玩家立刻轉傳一壘拼雙殺
            if (session.isPlayerDefense && session.outsRecorded > outsBefore && session.outsRecorded === 1 && b.throwTargetBase >= 2) {
              const batR = session.runners.find((r) => r.isBatter && !r.out && !r.safe);
              if (batR) session.bannerText = '封殺成功！快按 1 或空白鍵轉傳一壘拼雙殺！';
            }
          } else {
            b.state = 'rolling';
            b.y = 0.08;
            if(session.ledger){b.vx=0;b.vz=0;b.labPath=null;session.errorOccurred=true;if(root.BBRelay)root.BBRelay.clear(session);}
          }
        }
      }
    } else if (b.state === 'held') {
      const holder = session.fielders[b.holderIdx];
      if (holder) {
        b.x = holder.x;
        b.y = 1.15;
        b.z = holder.z;
        checkOutsAtFielder(session, holder);
        const hop=root.BBRelay && root.BBRelay.pending(session);
        if(hop){if(!hop.wait)executeThrow(session,hop.base,0.72,false);}
        else if(session.ledger){
          const next=root.BBManual.nextThrow(session);
          if(next){executeThrow(session,next.base,0.72);}
          else {
            // 夾殺偵測與電腦夾殺追趕／前壘夾擊
            let rdIdx = -1;
            for (let ri = 0; ri < session.runners.length; ri++) {
              const rr = session.runners[ri];
              if (rr.out || rr.scored || rr.safe || rr.forced) continue;
              const bpA = basePos(Math.max(1, rr.fromBase));
              const bpB = basePos(Math.min(4, rr.fromBase + 1));
              const dA = hypot(rr.x - bpA.x, rr.z - bpA.z);
              const dB = hypot(rr.x - bpB.x, rr.z - bpB.z);
              if (dA > 2.4 && dB > 2.4) { rr.inRundown = true; rdIdx = ri; break; }
            }
            session.activeRundownIdx = rdIdx;
            if (rdIdx >= 0) {
              const rr = session.runners[rdIdx];
              const chaseBase = rr.retreating ? Math.max(1, rr.fromBase) : Math.min(4, rr.fromBase + 1);
              if (!session.isPlayerDefense) {
                const dHold = hypot(holder.x - rr.x, holder.z - rr.z);
                if (dHold > 7.5) {
                  executeThrow(session, chaseBase, 0.76);
                } else {
                  // 持球者直接追趕受困跑者
                  const dx = rr.x - holder.x, dz = rr.z - holder.z, dd = hypot(dx, dz) || 1;
                  holder.x += (dx / dd) * holder.maxSpeed * h;
                  holder.z += (dz / dd) * holder.maxSpeed * h;
                  holder.rotY = Math.atan2(dx, dz);
                  holder.animState = 'run';
                }
              } else {
                session.bannerText = `夾殺！追趕 ${rr.name} 或按 ${chaseBase} 鍵傳前壘夾擊！`;
              }
            }
          }
        }
      }
    }

    /* BB_LAB_V6 */
    const tactics = root.BBTactics && root.BBTactics.enabled(session) ? root.BBTactics.refresh(session) : null;
    // 2. 更新 9 名野手移動（被操控野手受鍵盤／搖桿控制，隊友自動補位）
    const coverTargets = {
      '1B': basePos(1),
      '2B': basePos(2),
      SS: { x: -3.5, z: -2 * D + 2.5 },
      '3B': basePos(3),
      C: basePos(0)
    };

    session.fielders.forEach((f, idx) => {
      if (f.throwAnimT > 0) {
        f.throwAnimT = Math.max(0, f.throwAnimT - h);
        f.animState = 'throw';
        return;
      }
      if (f.diveT > 0) {
        f.diveT = Math.max(0, f.diveT - h);
        const burst = f.maxSpeed * 1.45;
        f.x += f.diveDirX * burst * h;
        f.z += f.diveDirZ * burst * h;
        f.rotY = Math.atan2(f.diveDirX, f.diveDirZ);
        f.animState = 'dive';
        return;
      }

      const isCtrl = idx === session.controlledIdx && session.isPlayerDefense;
      let mx = 0, mz = 0;
      let spd = f.maxSpeed;

      if (isCtrl) {
        mx = session.input.moveX;
        mz = session.input.moveZ;
        if (session.difficulty === 'easy') {
          spd *= 1.20;
          // 簡單模式：自動微幅往球落點對準
          if (b.state === 'air' || b.state === 'rolling') {
            const tx = b.state === 'air' ? b.landX : b.x;
            const tz = b.state === 'air' ? b.landZ : b.z;
            const dtx = tx - f.x, dtz = tz - f.z;
            const dl = hypot(dtx, dtz);
            if (dl > 0.4) {
              mx = mx * 0.65 + (dtx / dl) * 0.45;
              mz = mz * 0.65 + (dtz / dl) * 0.45;
            }
          }
        }
        const mLen = hypot(mx, mz);
        if (mLen > 0.05) {
          const k = Math.min(1, mLen) / mLen;
          f.vx = mx * k * spd;
          f.vz = mz * k * spd;
          f.x += f.vx * h;
          f.z += f.vz * h;
          f.rotY = Math.atan2(f.vx, f.vz);
          f.animState = 'run';
        } else {
          f.vx = 0; f.vz = 0;
          f.animState = 'idle';
        }
      } else {
        // AI 隊友補位（或電腦守備時自動追球）
        let tx = f.homeX, tz = f.homeZ;
        if (!session.isPlayerDefense && idx === session.controlledIdx && (b.state === 'air' || b.state === 'rolling')) {
          if (b.state === 'air') {
            tx = b.landX; tz = b.landZ;
          } else {
            const leadT = clamp(hypot(b.x - f.x, b.z - f.z) / Math.max(4, spd + 6), 0.06, 0.42);
            tx = b.x + (b.vx || 0) * leadT;
            tz = b.z + (b.vz || 0) * leadT;
          }
        } else if (b.state === 'thrown' && idx === b.throwTargetFielderIdx) {
          tx = b.throwToX; tz = b.throwToZ;
        } else if (tactics && tactics.roles[idx]) {
          [tx,tz]=tactics.roles[idx].target;
        } else if (coverTargets[f.pos]) {
          tx = coverTargets[f.pos].x; tz = coverTargets[f.pos].z;
        }
        const dx = tx - f.x, dz = tz - f.z;
        const d = hypot(dx, dz);
        if (d > 0.35) {
          const stepSpd = Math.min(spd, d / h);
          f.vx = (dx / d) * stepSpd;
          f.vz = (dz / d) * stepSpd;
          f.x += f.vx * h;
          f.z += f.vz * h;
          f.rotY = Math.atan2(dx, dz);
          f.animState = 'run';
        } else {
          f.vx = 0; f.vz = 0;
          f.animState = 'idle';
        }
      }
    });

    // 3. 接球判定（自動接球或撲接）
    if (b.state === 'air' || b.state === 'rolling') {
      for (let i = 0; i < session.fielders.length; i++) {
        const f = session.fielders[i];
        const reach = f.diveT > 0 ? 2.65 : (session.difficulty === 'easy' ? 1.85 : 1.50);
        const maxH = f.diveT > 0 ? 2.55 : 2.25;
        if (b.y <= maxH && hypot(f.x - b.x, f.z - b.z) <= reach) {
          // 依守備能力判定撲接是否漏接
          const bobbleProb = f.diveT > 0 ? clamp(0.28 - f.fld * 0.0022, 0.04, 0.24) : clamp(0.08 - f.fld * 0.0007, 0.01, 0.06);
          if ((session.rng || Math.random)() < bobbleProb && !session.errorOccurred) {
            session.errorOccurred = true;
            b.labPath = null; // a bobble changes the physical trajectory
            b.state = 'rolling';
            b.bounced = true;
            b.vx = ((session.rng || Math.random)() - 0.5) * 4.5;
            b.vz = ((session.rng || Math.random)() - 0.5) * 4.5;
            session.bannerText = `${f.name} 沒接穩漏球！快補撿傳球！`;
            break;
          }
          const wasInAir = b.state === 'air' && !b.bounced;
          b.labPath = null; // fielded: return to existing throw/hold mechanics
          b.state = 'held';
          b.holderIdx = i;
          f.hasBall = true;
          session.controlledIdx = i;
          session.caughtOnce = true;

          if (wasInAir) {
            session.caughtInAir = true;
            const batterR = session.runners.find((r) => r.isBatter);
            if (batterR) recordRunnerOut(session, batterR, `${f.name} 美技接殺 ${batterR.name} 出局！`, 'catch');
            if (session.ledger) session.runners.forEach(r=>{if(!r.isBatter&&!r.out&&!r.scored){r.needsTagUp=false;r.targetBase=r.fromBase;r.safe=true;}});
          } else {
            f.animState = 'grounder';
            const recB = getRecommendedThrowBase(session);
            session.bannerText = (session.isPlayerDefense && recB >= 2)
              ? `${f.name} 接到滾地球！按 ${recB} 或空白鍵先封殺再拼雙殺！`
              : `${f.name} 接到球！按 1・2・3・4 或空白鍵傳向壘包`;
          }
          checkOutsAtFielder(session, f);

          // 若為電腦守備，接到球後自動判斷雙殺或傳一壘
          if (!session.isPlayerDefense && session.ledger) {
            const next=root.BBManual.nextThrow(session);if(next)executeThrow(session,next.base,0.72);
          } else if (!session.isPlayerDefense) {
            const leadForced = session.runners.find((r) => !r.out && !r.scored && r.forced && r.targetBase >= 2);
            const targetB = leadForced ? leadForced.targetBase : 1;
            executeThrow(session, targetB, 0.72);
          }
          break;
        }
      }
    }

    // 4. 更新跑者移動
    let anyRunnerMoving = false;
    session.runners.forEach((r) => {
      if (r.out || r.scored) return;
      if (r.needsTagUp && !session.caughtInAir) return;
      if (r.targetBase <= r.fromBase && r.safe) return;
      if (r.startDelay > 0) {
        r.startDelay = Math.max(0, r.startDelay - h);
        anyRunnerMoving = true;
        return;
      }

      const nextB = r.targetBase > r.fromBase ? r.fromBase + 1 : r.targetBase;
      const bp = basePos(nextB);
      const dx = bp.x - r.x, dz = bp.z - r.z;
      const d = hypot(dx, dz);
      if (d <= 0.45) {
        if(session.ledger && !root.BBManual.touch(session,r,nextB)) {anyRunnerMoving=true;return;}
        r.x = bp.x; r.z = bp.z;
        r.fromBase = nextB;
        if(session.ledger) root.BBManual.refresh(session);
        if (nextB === 4) {
          r.scored = true;
          r.safe = true;
          session.runsScored += 1;
          session.bannerText = `${r.name} 跑回本壘得分！`;
        } else if (r.fromBase >= r.targetBase) {
          r.safe = true;
          r.forced = false;
        } else {
          anyRunnerMoving = true;
        }
      } else {
        anyRunnerMoving = true;
        r.safe = false;
        if (r.feintT > 0) {
          r.feintT = Math.max(0, r.feintT - h);
          if (r.feintT === 0 && !r.forced) {
            r.targetBase = Math.max(1, r.fromBase);
            r.retreating = true;
          }
        }
        if (r.dodgeT > 0) r.dodgeT = Math.max(0, r.dodgeT - h);
        if (r.dodgeCooldown > 0) r.dodgeCooldown = Math.max(0, r.dodgeCooldown - h);
        const speedMult = (r.dodgeT || 0) > 0 ? 1.32 : 1.0;
        const stepD = Math.min(d, r.speed * speedMult * h);
        r.x += (dx / d) * stepD;
        r.z += (dz / d) * stepD;
        r.rotY = Math.atan2(dx, dz);
      }
    });

    // 5. 結束判定（三出局、或球在內野手手中且全體跑者已安全停壘、或超時）
    const totalOuts = game.outs + session.outsRecorded;
    const ballControlled = b.state === 'held' && b.holderIdx >= 0 && !session.relayPending;
    if (totalOuts >= 3) {
      session.settleTimer += h;
      if (session.settleTimer >= 0.75) { session.finished = true; session.active = false; }
    } else if (ballControlled && !anyRunnerMoving) {
      session.settleTimer += h;
      if (session.settleTimer >= 0.70) { session.finished = true; session.active = false; }
    } else if (session.elapsed >= session.maxDuration) {
      session.finished = true;
      session.active = false;
    } else {
      session.settleTimer = 0;
    }
  }

  // 將即時守備結果安全回寫至 game（與 bb-engine.js 規則完全一致）
  function commitResultToEngine(game, session) {
    const offKey = game.half === 'top' ? 'away' : 'home';
    const defKey = game.half === 'top' ? 'home' : 'away';
    const off = game.teams[offKey];
    const def = game.teams[defKey];
    const bs = off.batterStats[off.batterIdx];
    const ps = def.pitcherStats[def.pitcherStats.length - 1];

    const prevOuts = game.outs;
    const newOuts = Math.min(3, prevOuts + session.outsRecorded);
    const actualOutsAdded = newOuts - prevOuts;
    game.outs = newOuts;
    ps.outsRecorded += actualOutsAdded;

    // 只有未滿三出局（或第三出局非封殺）才計算得分
    const validRuns = newOuts >= 3 && session.runners.some((r) => r.out && r.forced) ? 0 : session.runsScored;
    const batterRunner = session.runners.find((r) => r.isBatter);
    const batterReached = batterRunner && !batterRunner.out && batterRunner.fromBase >= 1;

    bs.ab += 1;
    if (batterReached && !session.errorOccurred) {
      bs.h += 1;
      off.hits += 1;
      ps.hitsAllowed += 1;
      if (batterRunner.fromBase === 2) bs.doubles += 1;
      else if (batterRunner.fromBase === 3) bs.triples += 1;
    } else if (session.errorOccurred) {
      def.errors += 1;
    }

    if (validRuns > 0) {
      off.score += validRuns;
      const innIdx = game.inning - 1;
      const arr = game.inningScores[offKey];
      while (arr.length <= innIdx) arr.push(0);
      arr[innIdx] += validRuns;
      bs.rbi += validRuns;
      ps.runsAllowed += validRuns;
    }

    // 重建壘包狀態
    const nextBases = [null, null, null];
    session.runners.forEach((r) => {
      if (!r.out && !r.scored && r.fromBase >= 1 && r.fromBase <= 3) {
        nextBases[r.fromBase - 1] = r.player;
      }
    });
    game.bases = nextBases;

    // 推進棒次
    off.batterIdx = (off.batterIdx + 1) % off.lineup.length;
    game.balls = 0;
    game.strikes = 0;

    // 換局／再見勝利／終場判定
    let halfEnded = false;
    if (game.half === 'bottom' && game.inning >= game.totalInnings && game.teams.home.score > game.teams.away.score) {
      game.finished = true;
      game.winner = 'home';
      game.walkOff = true;
    } else if (game.outs >= 3) {
      halfEnded = true;
      game.outs = 0;
      game.bases = [null, null, null];
      if (game.half === 'top') {
        if (game.inning >= game.totalInnings && game.teams.home.score > game.teams.away.score) {
          game.finished = true;
          game.winner = 'home';
        } else {
          game.half = 'bottom';
          if (game.inningScores.home.length < game.inning) game.inningScores.home.push(0);
        }
      } else {
        if (game.inning >= game.totalInnings && game.teams.home.score !== game.teams.away.score) {
          game.finished = true;
          game.winner = game.teams.home.score > game.teams.away.score ? 'home' : 'away';
        } else if (game.inning >= game.totalInnings + 3) {
          game.finished = true;
          game.winner = 'tie';
        } else {
          game.inning += 1;
          game.half = 'top';
          game.inningScores.away.push(0);
        }
      }
    }

    const hitLabels = { 1: '一壘安打', 2: '二壘安打', 3: '三壘安打' };
    let badge = '守備完成';
    let text = session.bannerText || `${session.batter.name} 擊球出局`;
    let tone = 'out';
    if (session.doublePlay) {
      badge = '雙殺打';
      tone = 'out';
    } else if (session.caughtInAir) {
      badge = '飛球接殺';
      tone = 'out';
    } else if (batterReached && !session.errorOccurred) {
      badge = hitLabels[batterRunner.fromBase] || '安打';
      text = `${session.batter.name} 擊出${badge}！${validRuns > 0 ? `（帶有 ${validRuns} 分打點）` : ''}`;
      tone = 'hit';
    } else if (session.errorOccurred && batterReached) {
      badge = '守備失誤';
      text = `${session.batter.name} 趁守備失誤上壘！`;
      tone = 'hit';
    } else if (session.outsRecorded > 0) {
      badge = '刺殺出局';
      tone = 'out';
    }

    game.lastEventText = text;
    game.log.push(text);
    return { badge, text, tone, halfEnded, runs: validRuns, outs: session.outsRecorded, doublePlay: session.doublePlay };
  }

  root.BBFielding = {
    BASES,
    DEFAULT_POS,
    capturePrePitchSnapshot,
    restorePrePitchForManualFielding,
    createSession,
    requestDive,
    getRecommendedThrowBase,
    startThrowCharge,
    releaseThrow,
    commandRunners,
    selectRunner,
    commandSelectedRunner,
    getRundownStatus,
    step,
    commitResultToEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
