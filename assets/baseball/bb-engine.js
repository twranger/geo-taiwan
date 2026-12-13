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
      hbp: 0,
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
      earnedRuns: 0,
      bb: 0,
      hbp: 0,
      so: 0,
      hrAllowed: 0,
      pitches: 0,
      stamina: maxStamina,
      maxStamina
    };
  }

  function createGame(config) {
    const totalInnings = config.innings || 1;
    const rng = Phys.createRng(config.seed ?? Date.now());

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
      baseUnearned: [false, false, false], // 各壘跑者是否為失誤上壘（非責失）
      errorOuts: 0, // 本半局因守備失誤免於出局的次數（供責失分判定）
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

  function addRuns(g, runs, creditRbi, earnedCount) {
    if (runs <= 0) return;
    const offKey = getOffenseKey(g);
    const off = getOffense(g);
    const ps = getCurrentPitcherStat(g);
    const bs = getCurrentBatterStat(g);

    off.score += runs;
    ensureInningArray(g);
    g.inningScores[offKey][g.inning - 1] += runs;
    ps.runsAllowed += runs;
    const inningExtendedByError = (g.outs + (g.errorOuts || 0)) >= 3;
    const er = inningExtendedByError ? 0 : (typeof earnedCount === 'number' ? Math.max(0, Math.min(runs, earnedCount)) : runs);
    ps.earnedRuns = (ps.earnedRuns || 0) + er;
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
    g.baseUnearned = [false, false, false];
    g.errorOuts = 0;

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
    if (isHbp) {
      bs.hbp = (bs.hbp || 0) + 1;
      ps.hbp = (ps.hbp || 0) + 1;
    } else {
      bs.bb += 1;
      ps.bb += 1;
    }

    let runs = 0;
    let earnedRuns = 0;
    const b = g.bases;
    const u = g.baseUnearned || (g.baseUnearned = [false, false, false]);
    if (b[0] && b[1] && b[2]) {
      runs = 1;
      earnedRuns = u[2] ? 0 : 1;
      b[2] = b[1]; u[2] = u[1];
      b[1] = b[0]; u[1] = u[0];
      b[0] = batter; u[0] = false;
    } else if (b[0] && b[1]) {
      b[2] = b[1]; u[2] = u[1];
      b[1] = b[0]; u[1] = u[0];
      b[0] = batter; u[0] = false;
    } else if (b[0]) {
      b[1] = b[0]; u[1] = u[0];
      b[0] = batter; u[0] = false;
    } else {
      b[0] = batter; u[0] = false;
    }

    addRuns(g, runs, true, earnedRuns);
    const text = isHbp
      ? `${batter.name} 觸身球保送上壘${runs ? '，擠回 1 分！' : ''}`
      : `${batter.name} 選到四壞球保送${runs ? '，擠回 1 分！' : ''}`;
    g.lastEventText = text;
    g.log.push(text);
    advanceBatter(g);
    return { type: isHbp ? 'hbp' : 'walk', runs, text, halfEnded: false };
  }

  // 牽制與故意四壞均使用正式計分及換局入口；不計入投球數。
  function applyPickoff(g, result) {
    if (!g || g.finished || !result || !result.valid || !Number.isInteger(result.baseIdx) || result.baseIdx < 0 || result.baseIdx > 2 || !g.bases[result.baseIdx]) return null;
    let runs = 0, halfEnded = false;
    if (result.outcome === 'out') {
      g.bases[result.baseIdx] = null;
      if (g.baseUnearned) g.baseUnearned[result.baseIdx] = false;
      g.outs += 1;
      getCurrentPitcherStat(g).outsRecorded += 1;
      halfEnded = checkHalfInningEnd(g);
    } else if (result.outcome === 'error') {
      getDefense(g).errors += 1;
      runs = advanceRunnersOnWildPitch(g, { unearned: true }).runs;
      halfEnded = g.finished;
    } else if (result.outcome !== 'safe') return null;
    g.lastEventText = result.text; g.log.push(result.text);
    return { ...result, runs, halfEnded };
  }
  function intentionalWalk(g) {
    if (!g || g.finished) return null;
    const batter = getCurrentBatter(g).player;
    const result = walkBatter(g, false);
    const text = `故意四壞！${batter.name} 獲保送上壘${result.runs ? '，擠回 1 分！' : '。'}`;
    g.lastEventText = text; g.log[g.log.length - 1] = text;
    return { ...result, text, intentional: true, halfEnded: g.finished };
  }

  // 推進跑者（安打／全壘打／失誤）
  function advanceRunnersOnHitLegacy(g, basesToAdvance, batter, extraBaseBias, batterUnearned) {
    let runs = 0;
    let earned = 0;
    const oldU = g.baseUnearned || [false, false, false];
    const next = [null, null, null];
    const nextU = [false, false, false];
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
      if (dest >= 3) {
        runs += 1;
        if (!oldU[i] && !batterUnearned) earned += 1;
      } else {
        next[dest] = r;
        nextU[dest] = Boolean(oldU[i]);
      }
    }
    if (basesToAdvance >= 4) {
      runs += 1;
      if (!batterUnearned) earned += 1;
    } else {
      next[basesToAdvance - 1] = batter;
      nextU[basesToAdvance - 1] = Boolean(batterUnearned);
    }
    g.bases = next;
    g.baseUnearned = nextU;
    g._lastAdvanceEarned = earned;
    return runs;
  }

  /* BB_LAB_V4_HITS */
  function advanceRunnersOnHit(g, basesToAdvance, batter, extraBaseBias, batterUnearned) {
    if (!root.BBRules || !root.BBLabBridge || ![4,5].includes(root.BBLabBridge.mode())) {
      return advanceRunnersOnHitLegacy(g, basesToAdvance, batter, extraBaseBias, batterUnearned);
    }
    const oldBases = g.bases.slice();
    const oldU = (g.baseUnearned || [false, false, false]).slice();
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
    g.baseUnearned = result.bases.map(id => id === null ? false : id === 'B' ? Boolean(batterUnearned) : Boolean(oldU[Number(id[1])-1]));
    // Preserve legacy scoring API; on non-HR walk-off only winning runs count.
    const needed = g.half === 'bottom' && g.inning >= g.totalInnings ? g.teams.away.score - g.teams.home.score + 1 : Infinity;
    const finalRuns = basesToAdvance === 4 ? result.runs : Math.min(result.runs, Math.max(1, needed));
    const scoredIds = Array.isArray(result.scored) ? result.scored.slice(0, finalRuns) : [];
    let earned = 0;
    if (batterUnearned) {
      earned = 0;
    } else if (scoredIds.length) {
      for (const sid of scoredIds) {
        if (sid === 'B') earned += 1;
        else if (!oldU[Number(sid[1]) - 1]) earned += 1;
      }
    } else {
      earned = finalRuns;
    }
    g._lastAdvanceEarned = earned;
    return finalRuns;
  }

  // 投球與打擊結算入口

  // 暴投（Wild Pitch）與捕逸判定：投球大幅偏離好球帶或挖地瓜時依控球、體力與捕手擋球能力觸發
  function evaluateWildPitch(pitch, pitcher, catcher, rng) {
    if (!pitch) return { isWildPitch: false, isPassedBall: false };
    if (pitch.passedBall) return { isWildPitch: false, isPassedBall: true };
    const ex = Number(pitch.endX) || 0;
    const ey = Number(pitch.endY) || 0;
    const dist = Math.hypot(ex, ey);
    const isDirt = ey < -1.32;
    const isFarOff = dist > 1.55;
    if (!isDirt && !isFarOff) return { isWildPitch: false, isPassedBall: false };
    const ctrl = (pitcher && (pitcher.control || pitcher.ctrl)) || 72;
    const stam = (pitcher && typeof pitcher.stamina === 'number') ? pitcher.stamina : 0.85;
    const cFld = (catcher && (catcher.fielding || catcher.fld)) || 75;
    const severity = isDirt ? Math.min(1, (-ey - 1.20) / 0.55) : Math.min(1, (dist - 1.38) / 0.65);
    const ctrlFactor = Math.max(0.25, (115 - ctrl) / 70);
    const fatigueBoost = stam < 0.35 ? 1.45 : 1.0;
    const catcherBlock = Math.max(0.45, (118 - cFld) / 65);
    // 基準機率校準至 CPBL／MLB 真實暴投率（每場約 0.35-0.55 次，不破壞 1,000 場模擬統計）
    const wpProb = Math.min(0.42, (0.045 + severity * 0.14) * ctrlFactor * fatigueBoost * catcherBlock);
    const r = (typeof rng === 'function' ? rng() : Math.random());
    return { isWildPitch: r < wpProb, isPassedBall: false, severity };
  }

  function advanceRunnersOnWildPitch(g, opts) {
    const o = opts || {};
    const skipIdx = typeof o.skipBaseIdx === 'number' ? o.skipBaseIdx : -1;
    const minIdx = typeof o.minBaseIdx === 'number' ? o.minBaseIdx : 0;
    const u = g.baseUnearned || (g.baseUnearned = [false, false, false]);
    let runs = 0;
    let advanced = 0;
    if (g.bases[2] && skipIdx !== 2 && minIdx <= 2) {
      const earned = (o.unearned || u[2]) ? 0 : 1;
      addRuns(g, 1, false, earned);
      g.bases[2] = null;
      u[2] = false;
      runs += 1;
      advanced += 1;
    }
    if (g.bases[1] && !g.bases[2] && skipIdx !== 1 && minIdx <= 1) {
      g.bases[2] = g.bases[1];
      u[2] = Boolean(u[1] || o.unearned);
      g.bases[1] = null;
      u[1] = false;
      advanced += 1;
    }
    if (g.bases[0] && !g.bases[1] && skipIdx !== 0 && minIdx <= 0) {
      g.bases[1] = g.bases[0];
      u[1] = Boolean(u[0] || o.unearned);
      g.bases[0] = null;
      u[0] = false;
      advanced += 1;
    }
    return { advanced, runs };
  }

  // 不死三振（Dropped / Uncaught Third Strike）：
  // 依官方規則 5.05(a)(2)：第三好球發生暴投或捕逸，且「一壘無人」或「兩出局」時，打者可衝一壘！
  function resolveDroppedThirdStrike(g, batter, pitcher, catcher, pitch, wpInfo, rng, opts) {
    const o = opts || {};
    const preOccupied1B = typeof o.preOccupied1B === 'boolean' ? o.preOccupied1B : Boolean(g.bases[0]);
    const preOuts = typeof o.preOuts === 'number' ? o.preOuts : g.outs;
    const eligible = (wpInfo.isWildPitch || wpInfo.isPassedBall) && (!preOccupied1B || preOuts === 2);
    if (!eligible) return null;
    const bs = getCurrentBatterStat(g);
    const ps = getCurrentPitcherStat(g);
    bs.ab += 1;
    bs.so += 1;
    ps.so += 1;

    const spd = (batter && (batter.speed || batter.spd)) || 70;
    const cArm = (catcher && (catcher.arm || catcher.fielding || catcher.fld)) || 75;
    const r = (typeof rng === 'function' ? rng() : Math.random());
    // 跑速愈快、球彈跳愈偏，打者衝上一壘機率愈高（基準約 38% 安全上壘、62% 捕手傳一壘 2-3 刺殺）
    const safeProb = Math.max(0.18, Math.min(0.68, 0.36 + (spd - cArm) * 0.006 + (wpInfo.severity || 0.3) * 0.14));
    const safe = r < safeProb;
    const reasonTag = wpInfo.isPassedBall ? '捕逸' : '暴投';

    if (safe) {
      const adv = advanceRunnersOnWildPitch(g, { unearned: Boolean(wpInfo.isPassedBall), skipBaseIdx: typeof o.skipBaseIdx === 'number' ? o.skipBaseIdx : -1 });
      g.bases[0] = batter;
      if (g.baseUnearned) g.baseUnearned[0] = Boolean(wpInfo.isPassedBall);
      const runNote = adv.runs > 0 ? `，並趁機跑回 ${adv.runs} 分！` : '！';
      const text = `${batter.name} 不死三振（${reasonTag}）！捕手漏球，打者全力衝上一壘安全上壘${runNote}`;
      g.lastEventText = text;
      g.log.push(text);
      advanceBatter(g);
      return {
        type: 'dropped_third_strike',
        safe: true,
        wildPitch: wpInfo.isWildPitch,
        passedBall: wpInfo.isPassedBall,
        wpRuns: adv.runs,
        text,
        halfEnded: false
      };
    } else {
      // 捕手追球快傳一壘刺殺（2-3），若非 3 出局則壘上跑者仍可趁暴投推進
      g.outs += 1;
      ps.outsRecorded += 1;
      let wpRuns = 0;
      if (g.outs < 3) {
        const adv = advanceRunnersOnWildPitch(g, { unearned: Boolean(wpInfo.isPassedBall), skipBaseIdx: typeof o.skipBaseIdx === 'number' ? o.skipBaseIdx : -1 });
        wpRuns = adv.runs;
      }
      const text = `${batter.name} 不死三振（${reasonTag}）！捕手迅速追球傳一壘刺殺出局（2-3）！`;
      g.lastEventText = text;
      g.log.push(text);
      advanceBatter(g);
      const halfEnded = checkHalfInningEnd(g);
      return {
        type: 'strikeout',
        droppedThirdStrike: 'out',
        safe: false,
        wildPitch: wpInfo.isWildPitch,
        passedBall: wpInfo.isPassedBall,
        wpRuns,
        text,
        halfEnded
      };
    }
  }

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
    const _stealSafePre = _stealRunner && !pitch.isHbp ? Phys.resolveSteal(_stealRunner, _stealDefMap.C, g.rng, swingInput && swingInput.stealPenalty) : false;
    function runStealAttempt() {
      if (!_stealRunner || _stealLeadIdx < 0) return null;
      const leadIdx = _stealLeadIdx;
      const runner = _stealRunner;
      const safe = _stealSafePre;
      if (safe) {
        g.bases[leadIdx + 1] = runner;
        g.bases[leadIdx] = null;
        if (g.baseUnearned) {
          g.baseUnearned[leadIdx + 1] = g.baseUnearned[leadIdx];
          g.baseUnearned[leadIdx] = false;
        }
        const rStat = off.batterStats.find(s => s.id === runner.id);
        if (rStat) rStat.sb += 1;
        off.sb += 1;
        stealResult = { safe: true, text: `${runner.name} 盜壘成功！` };
      } else {
        g.bases[leadIdx] = null;
        if (g.baseUnearned) g.baseUnearned[leadIdx] = false;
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

    // 未揮棒：觸身球為死球（優先於盜壘，不觸發盜壘）；其餘先結算盜壘再依權威判決判好壞球
    if (!swingInput || !swingInput.swung) {
      if (pitch.isHbp) {
        const play = walkBatter(g, true);
        return { pitch, play, stealResult: null };
      }
      const preStealOccupied1B = Boolean(g.bases[0]);
      const preStealOuts = g.outs;
      const stealEnd = runStealAttempt();
      if (stealEnd) return stealEnd;
      const stealSkipIdx = (stealResult && stealResult.safe && _stealLeadIdx >= 0) ? (_stealLeadIdx + 1) : -1;
      const catcherDef = getDefenseMap(g).C || null;
      const wpInfo = evaluateWildPitch(pitch, pitcher, catcherDef, g.rng);
      const calledStrike = (swingInput && typeof swingInput.calledStrike === 'boolean')
        ? swingInput.calledStrike
        : Boolean(pitch.isStrike);
      if (calledStrike) {
        g.strikes += 1;
        if (g.strikes >= 3) {
          const dts = resolveDroppedThirdStrike(g, batter, pitcher, catcherDef, pitch, wpInfo, g.rng, {
            preOccupied1B: preStealOccupied1B,
            preOuts: preStealOuts,
            skipBaseIdx: stealSkipIdx
          });
          if (dts) return { pitch, play: dts, stealResult };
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
        const adv = (wpInfo.isPassedBall || wpInfo.isWildPitch) && !stealResult
          ? advanceRunnersOnWildPitch(g, { unearned: Boolean(wpInfo.isPassedBall) })
          : { advanced: 0, runs: 0 };
        const text = `好球！（${pitch.label} ${pitch.speedKmh} km/h）` + (adv.advanced ? ` ${wpInfo.isPassedBall ? '捕逸' : '暴投'}，跑者推進！` : '');
        g.lastEventText = text;
        return { pitch, play: { type: 'strike', text, runs: adv.runs, wpRuns: adv.runs, passedBall: wpInfo.isPassedBall, wildPitch: wpInfo.isWildPitch, halfEnded: g.finished }, stealResult };
      } else {
        g.balls += 1;
        if (g.balls >= 4) {
          const play = walkBatter(g, false);
          if ((wpInfo.isWildPitch || wpInfo.isPassedBall) && !g.finished) {
            // 四壞球同時暴投／捕逸（活球）：打者保送上一壘，原壘上二三壘跑者可額外推進一個壘包
            const extraAdv = advanceRunnersOnWildPitch(g, {
              unearned: Boolean(wpInfo.isPassedBall),
              minBaseIdx: 1,
              skipBaseIdx: stealSkipIdx
            });
            if (extraAdv.advanced > 0) {
              const tag = wpInfo.isPassedBall ? '捕逸' : '暴投';
              play.wildPitch = Boolean(wpInfo.isWildPitch);
              play.passedBall = Boolean(wpInfo.isPassedBall);
              play.wpRuns = extraAdv.runs;
              play.runs = (play.runs || 0) + extraAdv.runs;
              play.halfEnded = g.finished;
              play.text += ` 同時發生${tag}，壘上跑者額外推進${extraAdv.runs ? `並得分！` : '！'}`;
              g.lastEventText = play.text;
              if (g.log.length) g.log[g.log.length - 1] = play.text;
            }
          }
          return { pitch, play, stealResult };
        }
        const hasRunners = Boolean(g.bases[0] || g.bases[1] || g.bases[2]);
        if ((wpInfo.isWildPitch || wpInfo.isPassedBall) && hasRunners && !stealResult) {
          const adv = advanceRunnersOnWildPitch(g, { unearned: Boolean(wpInfo.isPassedBall) });
          const tag = wpInfo.isPassedBall ? '捕逸' : '暴投';
          const text = adv.runs > 0
            ? `${tag}！三壘跑者趁機奔回本壘得分！（${pitch.label} ${pitch.speedKmh} km/h）`
            : `${tag}！壘上跑者推進一個壘包！（${pitch.label} ${pitch.speedKmh} km/h）`;
          g.lastEventText = text;
          g.log.push(text);
          return { pitch, play: { type: 'wild_pitch', wildPitch: wpInfo.isWildPitch, passedBall: wpInfo.isPassedBall, wpRuns: adv.runs, text, halfEnded: g.finished }, stealResult };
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
      const preStealOccupied1B = Boolean(g.bases[0]);
      const preStealOuts = g.outs;
      const stealEnd = runStealAttempt();
      if (stealEnd) return stealEnd;
      const stealSkipIdx = (stealResult && stealResult.safe && _stealLeadIdx >= 0) ? (_stealLeadIdx + 1) : -1;
      g.strikes += 1;
      if (g.strikes >= 3) {
        const catcherDef = getDefenseMap(g).C || null;
        const wpInfo = evaluateWildPitch(pitch, pitcher, catcherDef, g.rng);
        const dts = resolveDroppedThirdStrike(g, batter, pitcher, catcherDef, pitch, wpInfo, g.rng, {
          preOccupied1B: preStealOccupied1B,
          preOuts: preStealOuts,
          skipBaseIdx: stealSkipIdx
        });
        if (dts) return { pitch, swing, play: dts, stealResult };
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
      const wpInfo = pitch.passedBall ? { isPassedBall: true } : { isPassedBall: false };
      const adv = wpInfo.isPassedBall && !stealResult
        ? advanceRunnersOnWildPitch(g, { unearned: true })
        : { advanced: 0, runs: 0 };
      const text = `揮空好球！（${pitch.label} ${pitch.speedKmh} km/h）` + (adv.advanced ? ' 捕逸，跑者推進！' : '');
      g.lastEventText = text;
      return { pitch, swing, play: { type: 'whiff', text, runs: adv.runs, wpRuns: adv.runs, passedBall: wpInfo.isPassedBall, halfEnded: g.finished }, stealResult };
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
      runs = advanceRunnersOnHit(g, 4, batter, false, false);
      addRuns(g, runs, true, g._lastAdvanceEarned);
      text = `${batter.name} 轟出 ${runs} 分全壘打！（飛行 ${swing.distanceM} 公尺）`;
    } else if (field.result === '1B' || field.result === '2B' || field.result === '3B') {
      bs.ab += 1;
      bs.h += 1;
      if (field.result === '2B') bs.doubles += 1;
      if (field.result === '3B') bs.triples += 1;
      off.hits += 1;
      ps.hitsAllowed += 1;
      const isHitAndRun = hasStealAttempt && (field.result === '1B' || field.result === '2B');
      runs = advanceRunnersOnHit(g, field.bases, batter, (field.result === '1B' && (swing.distanceM >= 55 || isHitAndRun)), false);
      addRuns(g, runs, true, g._lastAdvanceEarned);
      text = `${batter.name} ${isHitAndRun ? '打帶跑' : ''}擊出${field.label}！${runs ? `帶回 ${runs} 分打點！` : ''}`;
    } else if (field.result === 'ERR') {
      bs.ab += 1;
      def.errors += 1;
      g.errorOuts = (g.errorOuts || 0) + 1;
      runs = advanceRunnersOnHit(g, 1, batter, false, true);
      addRuns(g, runs, false, 0);
      text = `${batter.name} 靠${field.label}上壘！${runs ? `趁機跑回 ${runs} 分！` : ''}`;
    } else if (field.result === 'OUT_FLY') {
      g.outs += 1;
      ps.outsRecorded += 1;
      // 高飛犧牲打：未滿兩出局且三壘有人、深遠飛球
      if (g.outs < 3 && g.bases[2] && field.deepFly) {
        const scorer = g.bases[2];
        const scorerUnearned = Boolean(g.baseUnearned && g.baseUnearned[2]);
        g.bases[2] = null;
        if (g.baseUnearned) g.baseUnearned[2] = false;
        runs = 1;
        bs.sf += 1;
        addRuns(g, 1, true, scorerUnearned ? 0 : 1);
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
        if (g.baseUnearned) g.baseUnearned[0] = false;
        off.dp += 1;
        text = `${batter.name} 擊出雙殺打！一次造成兩個出局數`;
      } else {
        // 未滿三出局時，壘上跑者推進一壘
        if (g.outs < 3) {
          if (g.bases[2]) {
            runs += 1;
            const earned = !(g.baseUnearned && g.baseUnearned[2]);
            g.bases[2] = null;
            if (g.baseUnearned) g.baseUnearned[2] = false;
            addRuns(g, 1, true, earned ? 1 : 0);
          }
          const u = g.baseUnearned || (g.baseUnearned = [false,false,false]);
          if (g.bases[1] && !g.bases[2]) { g.bases[2] = g.bases[1]; u[2]=u[1]; g.bases[1] = null; u[1]=false; }
          if (g.bases[0] && !g.bases[1]) { g.bases[1] = g.bases[0]; u[1]=u[0]; g.bases[0] = null; u[0]=false; }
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


  function captureStateSnapshot(g) {
    if (!g) return null;
    const snapTeam = (t) => ({
      batterIdx: t.batterIdx,
      activePitcherIdx: t.activePitcherIdx,
      usedPitcherIds: Array.from(t.usedPitcherIds),
      score: t.score,
      hits: t.hits,
      errors: t.errors,
      dp: t.dp,
      sb: t.sb,
      cs: t.cs,
      batterStats: t.batterStats.map((s) => Object.assign({}, s)),
      pitcherStats: t.pitcherStats.map((s) => Object.assign({}, s))
    });
    return {
      inning: g.inning,
      half: g.half,
      balls: g.balls,
      strikes: g.strikes,
      outs: g.outs,
      bases: g.bases.slice(),
      baseUnearned: (g.baseUnearned || [false, false, false]).slice(),
      errorOuts: g.errorOuts || 0,
      finished: g.finished,
      winner: g.winner,
      walkOff: g.walkOff,
      lastEventText: g.lastEventText,
      logLen: g.log.length,
      rngState: g.rng.getState ? g.rng.getState() : null,
      inningScores: {
        away: g.inningScores.away.slice(),
        home: g.inningScores.home.slice()
      },
      teams: {
        away: snapTeam(g.teams.away),
        home: snapTeam(g.teams.home)
      }
    };
  }

  function restoreStateSnapshot(g, snap) {
    if (!g || !snap) return false;
    g.inning = snap.inning;
    g.half = snap.half;
    g.balls = snap.balls;
    g.strikes = snap.strikes;
    g.outs = snap.outs;
    g.bases = snap.bases.slice();
    g.baseUnearned = Array.isArray(snap.baseUnearned) ? snap.baseUnearned.slice() : [false, false, false];
    g.errorOuts = typeof snap.errorOuts === 'number' ? snap.errorOuts : 0;
    g.finished = snap.finished;
    g.winner = snap.winner;
    g.walkOff = snap.walkOff;
    g.lastEventText = snap.lastEventText;
    // Local rollback truncates logs; remote snapshots must not create sparse entries.
    g.log.length = Math.min(g.log.length, snap.logLen);
    if (snap.rngState != null && g.rng.setState) g.rng.setState(snap.rngState);
    g.inningScores = {
      away: snap.inningScores.away.slice(),
      home: snap.inningScores.home.slice()
    };
    for (const k of ['away', 'home']) {
      const t = g.teams[k], st = snap.teams[k];
      t.batterIdx = st.batterIdx;
      t.activePitcherIdx = st.activePitcherIdx;
      if (Array.isArray(st.usedPitcherIds)) t.usedPitcherIds = new Set(st.usedPitcherIds);
      t.score = st.score;
      t.hits = st.hits;
      t.errors = st.errors;
      t.dp = st.dp;
      t.sb = st.sb;
      t.cs = st.cs;
      t.batterStats = st.batterStats.map((s) => Object.assign({}, s));
      t.pitcherStats = st.pitcherStats.map((s) => Object.assign({}, s));
    }
    return true;
  }

  const BBEngine = {
    createGame,
    captureStateSnapshot,
    restoreStateSnapshot,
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
    evaluateWildPitch,
    resolveDroppedThirdStrike,
    advanceRunnersOnWildPitch,
    applyPickoff,
    intentionalWalk,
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
