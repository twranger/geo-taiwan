/* bb-engine.js — 棒球比賽規則與狀態機（好壞球、出局、跑壘、換局、再見安打、體力與紀錄表） */
(function (root) {
  'use strict';

  const Phys = (typeof module !== 'undefined' && module.exports)
    ? require('./bb-physics.js')
    : root.BBPhysics;

  function makeBatterStat(player, pos) {
    return {
      id: player.id,
      name: player.name,
      pos,
      ab: 0,
      h: 0,
      doubles: 0,
      triples: 0,
      hr: 0,
      rbi: 0,
      bb: 0,
      so: 0,
      sb: 0,
      cs: 0,
      sf: 0
    };
  }

  function makePitcherStat(player) {
    const sta = (player.pitching && player.pitching.sta) || 65;
    const maxStamina = Math.round(78 + sta * 0.72); // 約 115–150 球續航
    return {
      id: player.id,
      name: player.name,
      outsRecorded: 0,
      hitsAllowed: 0,
      runsAllowed: 0,
      bb: 0,
      so: 0,
      hrAllowed: 0,
      pitches: 0,
      stamina: maxStamina,
      maxStamina
    };
  }

  function createGame(config) {
    const totalInnings = config.innings || 1;
    const rng = Phys.createRng(config.seed || Date.now());

    // 客隊先攻（top），主隊後攻（bottom）：阿美族隊固定為主隊（或依設定）
    const away = cloneTeamState(config.awayTeam);
    const home = cloneTeamState(config.homeTeam);

    return {
      totalInnings,
      inning: 1,
      half: 'top', // 'top' = 客隊進攻, 'bottom' = 主隊進攻
      balls: 0,
      strikes: 0,
      outs: 0,
      bases: [null, null, null], // [1B, 2B, 3B]
      teams: { away, home },
      inningScores: { away: [0], home: [0] },
      finished: false,
      winner: null, // 'away' | 'home' | 'tie'
      walkOff: false,
      lastEventText: '比賽開始！',
      log: [],
      rng
    };
  }

  function cloneTeamState(team) {
    const lineup = team.lineup.map(slot => ({ pos: slot.pos, player: slot.player }));
    const pitchers = team.pitchers.slice();
    const bench = (team.bench || []).slice();
    const batterStats = lineup.map(slot => makeBatterStat(slot.player, slot.pos));
    const pitcherStats = [makePitcherStat(pitchers[0])];
    return {
      key: team.key,
      name: team.name,
      shortName: team.shortName || team.name,
      jerseyBg: team.jerseyBg,
      jerseyFg: team.jerseyFg,
      jerseyAccent: team.jerseyAccent,
      lineup,
      pitchers,
      usedPitcherIds: new Set([pitchers[0].id]),
      activePitcherIdx: 0,
      bench,
      batterIdx: 0,
      score: 0,
      hits: 0,
      errors: 0,
      dp: 0,
      sb: 0,
      cs: 0,
      batterStats,
      pitcherStats
    };
  }

  function getOffenseKey(g) {
    return g.half === 'top' ? 'away' : 'home';
  }

  function getDefenseKey(g) {
    return g.half === 'top' ? 'home' : 'away';
  }

  function getOffense(g) {
    return g.teams[getOffenseKey(g)];
  }

  function getDefense(g) {
    return g.teams[getDefenseKey(g)];
  }

  function getCurrentBatter(g) {
    const off = getOffense(g);
    return off.lineup[off.batterIdx % off.lineup.length];
  }

  function getCurrentPitcher(g) {
    const def = getDefense(g);
    return def.pitchers[def.activePitcherIdx];
  }

  function getCurrentPitcherStat(g) {
    const def = getDefense(g);
    return def.pitcherStats[def.pitcherStats.length - 1];
  }

  function getCurrentBatterStat(g) {
    const off = getOffense(g);
    return off.batterStats[off.batterIdx % off.batterStats.length];
  }

  function getDefenseMap(g) {
    const def = getDefense(g);
    const map = {};
    def.lineup.forEach(slot => {
      if (slot.pos !== 'DH') map[slot.pos] = slot.player;
    });
    map.P = getCurrentPitcher(g);
    return map;
  }

  function getPitcherStaminaRatio(g) {
    const ps = getCurrentPitcherStat(g);
    return ps.maxStamina > 0 ? Math.max(0, ps.stamina / ps.maxStamina) : 1;
  }

  function ensureInningArray(g) {
    const k = getOffenseKey(g);
    while (g.inningScores[k].length < g.inning) {
      g.inningScores[k].push(0);
    }
  }

  function addRuns(g, runs, creditRbi) {
    if (runs <= 0) return;
    const offKey = getOffenseKey(g);
    const off = getOffense(g);
    const ps = getCurrentPitcherStat(g);
    const bs = getCurrentBatterStat(g);

    off.score += runs;
    ensureInningArray(g);
    g.inningScores[offKey][g.inning - 1] += runs;
    ps.runsAllowed += runs;
    if (creditRbi) bs.rbi += runs;

    // 下半局達到最終局（或延長賽）且主隊超前 → 再見安打／再見保送立刻結束
    if (g.half === 'bottom' && g.inning >= g.totalInnings && g.teams.home.score > g.teams.away.score) {
      g.finished = true;
      g.winner = 'home';
      g.walkOff = true;
    }
  }

  function advanceBatter(g) {
    const off = getOffense(g);
    off.batterIdx = (off.batterIdx + 1) % off.lineup.length;
    g.balls = 0;
    g.strikes = 0;
  }

  function checkHalfInningEnd(g) {
    if (g.finished) return true;
    if (g.outs < 3) return false;

    // 換半局
    g.outs = 0;
    g.balls = 0;
    g.strikes = 0;
    g.bases = [null, null, null];

    if (g.half === 'top') {
      // 若為最終局上半結束且主隊已領先，不需打下半局，比賽結束
      if (g.inning >= g.totalInnings && g.teams.home.score > g.teams.away.score) {
        g.finished = true;
        g.winner = 'home';
        return true;
      }
      g.half = 'bottom';
      ensureInningArray(g);
      return true;
    }

    // 下半局結束
    if (g.inning >= g.totalInnings) {
      if (g.teams.home.score !== g.teams.away.score) {
        g.finished = true;
        g.winner = g.teams.home.score > g.teams.away.score ? 'home' : 'away';
        return true;
      }
      // 平手最多延長 3 局，避免無限比賽
      if (g.inning >= g.totalInnings + 3) {
        g.finished = true;
        g.winner = 'tie';
        return true;
      }
    }

    g.inning += 1;
    g.half = 'top';
    ensureInningArray(g);
    return true;
  }

  // 保送或觸身球推擠跑者
  function walkBatter(g, isHbp) {
    const batter = getCurrentBatter(g).player;
    const bs = getCurrentBatterStat(g);
    const ps = getCurrentPitcherStat(g);
    bs.bb += 1;
    ps.bb += 1;

    let runs = 0;
    const b = g.bases;
    if (b[0] && b[1] && b[2]) {
      runs = 1;
      b[2] = b[1];
      b[1] = b[0];
      b[0] = batter;
    } else if (b[0] && b[1]) {
      b[2] = b[1];
      b[1] = b[0];
      b[0] = batter;
    } else if (b[0]) {
      b[1] = b[0];
      b[0] = batter;
    } else {
      b[0] = batter;
    }

    addRuns(g, runs, true);
    const text = isHbp
      ? `${batter.name} 觸身球保送上壘${runs ? '，擠回 1 分！' : ''}`
      : `${batter.name} 選到四壞球保送${runs ? '，擠回 1 分！' : ''}`;
    g.lastEventText = text;
    g.log.push(text);
    advanceBatter(g);
    return { type: isHbp ? 'hbp' : 'walk', runs, text, halfEnded: false };
  }

  // 推進跑者（安打／全壘打／失誤）
  function advanceRunnersOnHitLegacy(g, basesToAdvance, batter, extraBaseBias) {
    let runs = 0;
    const next = [null, null, null];
    for (let i = 2; i >= 0; i--) {
      const r = g.bases[i];
      if (!r) continue;
      let move = basesToAdvance;
      // 跑壘推進：一壘安打時二壘跑者有機會衝本壘；二壘安打時一壘跑者有機會直衝本壘
      const rSpd = (r.batting && r.batting.spd) || 60;
      if (basesToAdvance === 1 && i === 1 && (extraBaseBias || g.outs === 2)) {
        if (g.rng() < 0.52 + (rSpd - 60) * 0.008) move = 2;
      } else if (basesToAdvance === 1 && i === 0 && extraBaseBias) {
        if (g.rng() < 0.34 + (rSpd - 60) * 0.007) move = 2;
      } else if (basesToAdvance === 2 && i === 0) {
        if (g.rng() < 0.50 + (rSpd - 60) * 0.008) move = 3;
      }
      // 領先跑者先結算；後方跑者不得占用已有人停留的壘包。
      let dest = i + move;
      while (dest < 3 && dest > i + basesToAdvance && next[dest]) dest -= 1;
      if (dest >= 3) runs += 1;
      else next[dest] = r;
    }
    if (basesToAdvance >= 4) {
      runs += 1;
    } else {
      next[basesToAdvance - 1] = batter;
    }
    g.bases = next;
    return runs;
  }

  /* BB_LAB_V4_HITS */
  function advanceRunnersOnHit(g, basesToAdvance, batter, extraBaseBias) {
    if (!root.BBRules || !root.BBLabBridge || ![4,5].includes(root.BBLabBridge.mode())) {
      return advanceRunnersOnHitLegacy(g, basesToAdvance, batter, extraBaseBias);
    }
    const oldBases = g.bases.slice();
    const plan = root.BBRules.hitPlan({
      bases: oldBases.map((r,i) => r ? 'R'+(i+1) : null),
      batter: 'B', outs: g.outs, hitBases: basesToAdvance,
      extra(i) {
        const r = oldBases[i-1];
        const speed = (r.batting && r.batting.spd) || 60;
        if (basesToAdvance === 1 && i === 2 && (extraBaseBias || g.outs === 2)) return g.rng() < 0.52 + (speed-60)*0.008 ? 1 : 0;
        if (basesToAdvance === 1 && i === 1 && extraBaseBias) return g.rng() < 0.34 + (speed-60)*0.007 ? 1 : 0;
        if (basesToAdvance === 2 && i === 1) return g.rng() < 0.50 + (speed-60)*0.008 ? 1 : 0;
        return 0;
      }
    });
    const result = root.BBRules.settle(plan);
    g.bases = result.bases.map(id => id === null ? null : id === 'B' ? batter : oldBases[Number(id[1])-1]);
    // Preserve legacy scoring API; on non-HR walk-off only winning runs count.
    const needed = g.half === 'bottom' && g.inning >= g.totalInnings ? g.teams.away.score - g.teams.home.score + 1 : Infinity;
    return basesToAdvance === 4 ? result.runs : Math.min(result.runs, Math.max(1,needed));
  }

  // 投球與打擊結算入口
  function resolvePitch(g, pitchChoice, aimX, aimY, swingInput) {
    if (g.finished) return null;

    const batterSlot = getCurrentBatter(g);
    const batter = batterSlot.player;
    const pitcher = getCurrentPitcher(g);
    const ps = getCurrentPitcherStat(g);
    const bs = getCurrentBatterStat(g);
    const off = getOffense(g);
    const def = getDefense(g);

    const staminaRatio = getPitcherStaminaRatio(g);
    const pitch = (swingInput && swingInput.precomputedPitch) || Phys.computePitch(
      pitcher,
      Object.assign({}, pitchChoice, { batterBats: batter.bats }),
      aimX,
      aimY,
      staminaRatio,
      g.rng
    );

    // 消耗投手體力與球數
    ps.pitches += 1;
    ps.stamina = Math.max(0, ps.stamina - (pitch.level > 0 ? 1.08 : 0.96));

    // 盜壘／打帶跑輔助：先保留隨機序列穩定度；未揮棒或揮空時結算盜壘，揮擊擊入場內則發動打帶跑（跑者提前起跑），界外球安全回壘
    let stealResult = null;
    const hasStealAttempt = Boolean(swingInput && swingInput.steal && (g.bases[0] || g.bases[1]));
    const _stealDefMap = hasStealAttempt ? getDefenseMap(g) : null;
    const _stealLeadIdx = hasStealAttempt ? (g.bases[1] && !g.bases[2] ? 1 : (g.bases[0] && !g.bases[1] ? 0 : -1)) : -1;
    const _stealRunner = _stealLeadIdx >= 0 ? g.bases[_stealLeadIdx] : null;
    const _stealSafePre = _stealRunner ? Phys.resolveSteal(_stealRunner, _stealDefMap.C, g.rng) : false;
    function runStealAttempt() {
      if (!_stealRunner || _stealLeadIdx < 0) return null;
      const leadIdx = _stealLeadIdx;
      const runner = _stealRunner;
      const safe = _stealSafePre;
      if (safe) {
        g.bases[leadIdx + 1] = runner;
        g.bases[leadIdx] = null;
        const rStat = off.batterStats.find(s => s.id === runner.id);
        if (rStat) rStat.sb += 1;
        off.sb += 1;
        stealResult = { safe: true, text: `${runner.name} 盜壘成功！` };
      } else {
        g.bases[leadIdx] = null;
        g.outs += 1;
        ps.outsRecorded += 1;
        const rStatCs = off.batterStats.find(st => st.id === runner.id);
        if (rStatCs) rStatCs.cs += 1;
        off.cs += 1;
        stealResult = { safe: false, text: `${runner.name} 盜壘被阻殺出局！` };
        if (g.outs >= 3) {
          g.lastEventText = stealResult.text;
          g.log.push(stealResult.text);
          const halfEnded = checkHalfInningEnd(g);
          return { pitch, play: { type: 'steal_out', text: stealResult.text, halfEnded }, stealResult };
        }
      }
      return null;
    }

    // 未揮棒：先結算盜壘再判好壞球
    if (!swingInput || !swingInput.swung) {
      const stealEnd = runStealAttempt();
      if (stealEnd) return stealEnd;
      if (pitch.isHbp) {
        const play = walkBatter(g, true);
        return { pitch, play, stealResult };
      }
      if (pitch.isStrike) {
        g.strikes += 1;
        if (g.strikes >= 3) {
          g.outs += 1;
          bs.ab += 1;
          bs.so += 1;
          ps.so += 1;
          ps.outsRecorded += 1;
          const text = `${batter.name} 遭到三振出局！（${pitch.label} ${pitch.speedKmh} km/h）`;
          g.lastEventText = text;
          g.log.push(text);
          advanceBatter(g);
          const halfEnded = checkHalfInningEnd(g);
          return { pitch, play: { type: 'strikeout', text, halfEnded }, stealResult };
        }
        const text = `好球！（${pitch.label} ${pitch.speedKmh} km/h）`;
        g.lastEventText = text;
        return { pitch, play: { type: 'strike', text, halfEnded: false }, stealResult };
      } else {
        g.balls += 1;
        if (g.balls >= 4) {
          const play = walkBatter(g, false);
          return { pitch, play, stealResult };
        }
        const text = `壞球（${pitch.label} ${pitch.speedKmh} km/h）`;
        g.lastEventText = text;
        return { pitch, play: { type: 'ball', text, halfEnded: false }, stealResult };
      }
    }

    // 有揮棒
    const swing = Phys.evaluateSwing(
      batter,
      pitcher,
      pitch,
      swingInput.cursorX,
      swingInput.cursorY,
      swingInput.timingError,
      swingInput.mode || 'normal',
      g.rng
    );

    if (swing.outcome === 'whiff') {
      const stealEnd = runStealAttempt();
      if (stealEnd) return stealEnd;
      g.strikes += 1;
      if (g.strikes >= 3) {
        g.outs += 1;
        bs.ab += 1;
        bs.so += 1;
        ps.so += 1;
        ps.outsRecorded += 1;
        const text = `${batter.name} 揮棒落空，三振出局！（${pitch.label} ${pitch.speedKmh} km/h）`;
        g.lastEventText = text;
        g.log.push(text);
        advanceBatter(g);
        const halfEnded = checkHalfInningEnd(g);
        return { pitch, swing, play: { type: 'strikeout', text, halfEnded }, stealResult };
      }
      const text = `揮空好球！（${pitch.label} ${pitch.speedKmh} km/h）`;
      g.lastEventText = text;
      return { pitch, swing, play: { type: 'whiff', text, halfEnded: false }, stealResult };
    }

    if (swing.outcome === 'foul') {
      // 兩好球後界外不加好球（但觸擊界外仍算第三好球出局）
      if (swingInput.mode === 'bunt' && g.strikes === 2) {
        g.outs += 1;
        bs.ab += 1;
        bs.so += 1;
        ps.so += 1;
        ps.outsRecorded += 1;
        const text = `${batter.name} 兩好球觸擊界外，三振出局！`;
        g.lastEventText = text;
        g.log.push(text);
        advanceBatter(g);
        const halfEnded = checkHalfInningEnd(g);
        return { pitch, swing, play: { type: 'strikeout', text, halfEnded }, stealResult };
      }
      if (g.strikes < 2) g.strikes += 1;
      const text = `界外球（${pitch.label} ${pitch.speedKmh} km/h）`;
      g.lastEventText = text;
      return { pitch, swing, play: { type: 'foul', text, halfEnded: false }, stealResult };
    }

    // 打進場內：守備判定
    const defMap = getDefenseMap(g);
    const field = Phys.resolveFielding(swing, batter, defMap, g.rng);
    /* BB_LAB_V5 */
    if (root.BBLabBridge && root.BBLabBridge.mode() === 5 && swing.labLiveBall && swing.labLiveBall.reason === 'ground_rule_double') {
      Object.assign(field, {result:'2B',label:'場地規則二壘安打',bases:2,caughtInAir:false,error:false});
    }
    let committed = false;
    function finishBattedBall() {
    if (committed) throw new Error('Batted ball already settled');
    committed = true;
    if(root.BBLabBridge && root.BBLabBridge.mode() === 5 && root.BBManual){
      const c=root.BBManual.autoCommit(g,field,swing,BBEngine);
      return {pitch,swing,field,play:{type:field.result,runs:c.runs,text:c.text,halfEnded:c.halfEnded,walkOff:g.walkOff},stealResult};
    }
    let runs = 0;
    let text = '';

    if (field.result === 'HR') {
      bs.ab += 1;
      bs.h += 1;
      bs.hr += 1;
      off.hits += 1;
      ps.hitsAllowed += 1;
      ps.hrAllowed += 1;
      runs = advanceRunnersOnHit(g, 4, batter, false);
      addRuns(g, runs, true);
      text = `${batter.name} 轟出 ${runs} 分全壘打！（飛行 ${swing.distanceM} 公尺）`;
    } else if (field.result === '1B' || field.result === '2B' || field.result === '3B') {
      bs.ab += 1;
      bs.h += 1;
      if (field.result === '2B') bs.doubles += 1;
      if (field.result === '3B') bs.triples += 1;
      off.hits += 1;
      ps.hitsAllowed += 1;
      const isHitAndRun = hasStealAttempt && (field.result === '1B' || field.result === '2B');
      runs = advanceRunnersOnHit(g, field.bases, batter, (field.result === '1B' && (swing.distanceM >= 55 || isHitAndRun)));
      addRuns(g, runs, true);
      text = `${batter.name} ${isHitAndRun ? '打帶跑' : ''}擊出${field.label}！${runs ? `帶回 ${runs} 分打點！` : ''}`;
    } else if (field.result === 'ERR') {
      bs.ab += 1;
      def.errors += 1;
      runs = advanceRunnersOnHit(g, 1, batter, false);
      addRuns(g, runs, false);
      text = `${batter.name} 靠${field.label}上壘！${runs ? `趁機跑回 ${runs} 分！` : ''}`;
    } else if (field.result === 'OUT_FLY') {
      g.outs += 1;
      ps.outsRecorded += 1;
      // 高飛犧牲打：未滿兩出局且三壘有人、深遠飛球
      if (g.outs < 3 && g.bases[2] && field.deepFly) {
        const scorer = g.bases[2];
        g.bases[2] = null;
        runs = 1;
        bs.sf += 1;
        addRuns(g, 1, true);
        text = `${batter.name} 高飛犧牲打，${scorer.name} 跑回本壘得分！`;
      } else {
        bs.ab += 1;
        text = `${batter.name} ${field.label}（${field.fielderPos} 接殺）`;
      }
    } else {
      // 滾地球出局（含雙殺判定）
      bs.ab += 1;
      g.outs += 1;
      ps.outsRecorded += 1;
      if (field.canDoublePlay && g.outs < 3 && g.bases[0]) {
        g.outs += 1;
        ps.outsRecorded += 1;
        g.bases[0] = null;
        off.dp += 1;
        text = `${batter.name} 擊出雙殺打！一次造成兩個出局數`;
      } else {
        // 未滿三出局時，壘上跑者推進一壘
        if (g.outs < 3) {
          if (g.bases[2]) {
            runs += 1;
            g.bases[2] = null;
            addRuns(g, 1, true);
          }
          if (g.bases[1] && !g.bases[2]) { g.bases[2] = g.bases[1]; g.bases[1] = null; }
          if (g.bases[0] && !g.bases[1]) { g.bases[1] = g.bases[0]; g.bases[0] = null; }
        }
        text = `${batter.name} ${field.label}（${field.fielderPos} 傳一壘）${runs ? `，三壘跑者趁機得分！` : ''}`;
      }
    }

    if (g.walkOff) {
      text += ' 再見勝利，比賽結束！';
    }

    g.lastEventText = text;
    g.log.push(text);
    advanceBatter(g);
    const halfEnded = checkHalfInningEnd(g);

    return {
      pitch,
      swing,
      field,
      play: { type: field.result, runs, text, halfEnded, walkOff: g.walkOff },
      stealResult
    };
    }
    if (swingInput && swingInput.deferFielding && field.result !== 'HR' && !(swing.labLiveBall && swing.labLiveBall.reason === 'ground_rule_double')) {
      return {pitch,swing,field,play:{type:'pending',runs:0,text:'場內球',halfEnded:false},stealResult,deferred:true,commitFallback:finishBattedBall};
    }
    return finishBattedBall();
  }

  // 換投（9 局模式或體力不足時使用）
  function changePitcher(g, teamKey, newPitcherIdx) {
    const t = g.teams[teamKey];
    if (!t || !t.pitchers[newPitcherIdx]) return false;
    const nextP = t.pitchers[newPitcherIdx];
    if (t.usedPitcherIds.has(nextP.id)) return false;
    t.activePitcherIdx = newPitcherIdx;
    t.usedPitcherIds.add(nextP.id);
    t.pitcherStats.push(makePitcherStat(nextP));
    const msg = `${t.shortName} 更換投手：${nextP.name} 上場`;
    g.lastEventText = msg;
    g.log.push(msg);
    return true;
  }

  // 換代打（9 局模式從板凳挑選）
  function pinchHit(g, teamKey, lineupIdx, benchIdx) {
    const t = g.teams[teamKey];
    if (!t || !t.lineup[lineupIdx] || !t.bench[benchIdx]) return false;
    const sub = t.bench.splice(benchIdx, 1)[0];
    const oldSlot = t.lineup[lineupIdx];
    oldSlot.player = sub;
    t.batterStats.push(makeBatterStat(sub, oldSlot.pos));
    const msg = `${t.shortName} 代打上場：${sub.name}`;
    g.lastEventText = msg;
    g.log.push(msg);
    return true;
  }

  function formatIP(outs) {
    const full = Math.floor(outs / 3);
    const rem = outs % 3;
    return rem ? `${full}.${rem}` : `${full}.0`;
  }


  function pickMvp(g) {
    const winKey = g.winner === 'away' ? 'away' : (g.winner === 'home' ? 'home' : null);
    const keys = winKey ? [winKey] : ['home', 'away'];
    let best = null;
    let bestScore = -999;
    for (const k of keys) {
      const t = g.teams[k];
      for (const b of t.batterStats) {
        const sc = b.h * 2 + b.doubles * 1 + b.triples * 2 + b.hr * 4 + b.rbi * 2.5 + b.bb * 1 + b.sb * 1.2 - b.so * 0.4;
        if (sc > bestScore) {
          bestScore = sc;
          best = {
            teamName: t.shortName,
            name: b.name,
            role: '打者',
            line: `${b.ab} 打數 ${b.h} 安打${b.hr ? `（${b.hr} 轟）` : ''}${b.rbi ? `、${b.rbi} 打點` : ''}${b.sb ? `、${b.sb} 盜壘` : ''}`
          };
        }
      }
      for (const ps of t.pitcherStats) {
        if (ps.outsRecorded < 3) continue;
        const sc = ps.outsRecorded * 0.9 + ps.so * 1.5 - ps.runsAllowed * 2.8 - ps.hitsAllowed * 0.4;
        if (sc > bestScore) {
          bestScore = sc;
          best = {
            teamName: t.shortName,
            name: ps.name,
            role: '投手',
            line: `主投 ${formatIP(ps.outsRecorded)} 局、失 ${ps.runsAllowed} 分、${ps.so} 次三振`
          };
        }
      }
    }
    return best;
  }

  const BBEngine = {
    createGame,
    advanceBatter,
    checkHalfInningEnd,
    getOffenseKey,
    getDefenseKey,
    getOffense,
    getDefense,
    getCurrentBatter,
    getCurrentPitcher,
    getCurrentPitcherStat,
    getCurrentBatterStat,
    getDefenseMap,
    getPitcherStaminaRatio,
    resolvePitch,
    changePitcher,
    pinchHit,
    formatIP,
    pickMvp
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBEngine;
  } else {
    root.BBEngine = BBEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
