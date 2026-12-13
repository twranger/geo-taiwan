/* 阿美族棒球夢幻隊 V9 進階玩法核心：統一事件帳本、ABS電子挑戰、牽制、捕手配球接捕、球員鎖定、全壘打大賽、課堂CSV匯出 */
(function (root) {
  'use strict';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ── 1. 每球唯一事件 ID 與課堂匿名遙測帳本 ── */
  function createEventLedger(matchTag) {
    const tag = String(matchTag || 'AMIS').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 12) || 'AMIS';
    let seq = 0;
    const events = [];

    function nextPlayId(inning, half) {
      seq += 1;
      const h = half === 'bottom' ? 'B' : 'T';
      const inn = Math.max(1, Number(inning) || 1);
      return `${tag}-I${inn}${h}-P${String(seq).padStart(3, '0')}`;
    }

    function roundMetric(v, digits = 1) {
      if (v == null || v === '' || typeof v !== 'number' || !Number.isFinite(v)) return '';
      const k = 10 ** digits;
      return Math.round(v * k) / k;
    }

    function recordEvent(ev) {
      if (!ev || !ev.playId) throw new Error('Event requires playId');
      if (events.some((e) => e.playId === ev.playId)) {
        throw new Error(`Duplicate playId: ${ev.playId}`);
      }
      const row = {
        playId: ev.playId,
        inning: Number(ev.inning) || 1,
        half: ev.half === 'bottom' ? '下' : '上',
        batter: String(ev.batter || ''),
        pitcher: String(ev.pitcher || ''),
        pitchType: String(ev.pitchType || ''),
        releaseKmh: roundMetric(ev.releaseKmh),
        plateKmh: roundMetric(ev.plateKmh),
        exitKmh: roundMetric(ev.exitKmh),
        launchDeg: roundMetric(ev.launchDeg),
        distanceM: roundMetric(ev.distanceM),
        outcome: String(ev.outcome || ''),
        badge: String(ev.badge || ''),
        outs: Number(ev.outs) || 0,
        bases: String(ev.bases || '---'),
        score: String(ev.score || '0:0'),
        umpireCall: String(ev.umpireCall || ''),
        absOverturned: ev.absOverturned ? 'Y' : '',
        framingScore: roundMetric(ev.framingScore, 2)
      };
      events.push(row);
      return row;
    }

    function csvCell(v) {
      const s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }

    function buildCsv() {
      const cols = [
        'playId', 'inning', 'half', 'batter', 'pitcher', 'pitchType',
        'releaseKmh', 'plateKmh', 'exitKmh', 'launchDeg', 'distanceM',
        'outcome', 'badge', 'outs', 'bases', 'score', 'umpireCall', 'absOverturned', 'framingScore'
      ];
      const header = cols.join(',');
      const lines = events.map((r) => cols.map((c) => csvCell(r[c])).join(','));
      return '\uFEFF' + [header, ...lines].join('\n');
    }

    function updateEvent(playId, patch) {
      if (!playId || !patch) return null;
      const row = events.find((e) => e.playId === playId);
      if (!row) return null;
      const allowed = ['outcome', 'badge', 'outs', 'bases', 'score', 'umpireCall', 'absOverturned', 'framingScore'];
      for (const k of allowed) {
        if (patch[k] !== undefined) {
          if (k === 'absOverturned') row[k] = patch[k] ? 'Y' : '';
          else if (k === 'outs') row[k] = Number(patch[k]) || 0;
          else if (k === 'framingScore') row[k] = roundMetric(patch[k], 2);
          else row[k] = String(patch[k]);
        }
      }
      return row;
    }

    return {
      nextPlayId,
      recordEvent,
      updateEvent,
      getEvents: () => events.slice(),
      getLastEvent: () => (events.length ? events[events.length - 1] : null),
      count: () => events.length,
      buildCsv
    };
  }

  /* ── 2. 主審判決與 ABS 電子好球帶挑戰系統 ── */
  function isTrueStrike(endX, endY) {
    return Math.abs(endX) <= 1.0 && Math.abs(endY) <= 1.0;
  }

  function evaluateUmpireCall(pitch, opts) {
    const o = opts || {};
    const mode = o.umpireMode || 'challenge'; // 'abs' | 'challenge' | 'human'
    const rng = o.rng || Math.random;
    const framing = clamp(Number(o.framingScore) || 0, -1, 1);
    const ex = Number(pitch.endX) || 0;
    const ey = Number(pitch.endY) || 0;
    const trueS = isTrueStrike(ex, ey);
    const maxEdge = Math.max(Math.abs(ex), Math.abs(ey));
    const isBorderline = maxEdge >= 0.84 && maxEdge <= 1.18;

    if (mode === 'abs') {
      return {
        calledStrike: trueS,
        trueStrike: trueS,
        isBorderline,
        challengeable: false,
        framingApplied: 0,
        endX: ex,
        endY: ey
      };
    }

    // 捕手接捕 Framing 影響邊角好球判定（好接捕往內縮 0.09，漏接/大幅拉手套往外擴 -0.07）
    const frameShift = framing >= 0 ? framing * 0.09 : framing * 0.07;
    const effLimit = 1.0 + frameShift;
    let called = Math.abs(ex) <= effLimit && Math.abs(ey) <= effLimit;

    // 人類主審在邊角區有約 8% 誤判率（與真實主審 ~92% 準確率一致）
    if (isBorderline && rng() < 0.08) {
      called = !called;
    }

    return {
      calledStrike: called,
      trueStrike: trueS,
      isBorderline,
      challengeable: mode === 'challenge',
      framingApplied: Math.round(frameShift * 1000) / 1000,
      endX: ex,
      endY: ey
    };
  }

  function challengeUmpireCall(callInfo, remainingChallenges) {
    const rem = Math.max(0, Number(remainingChallenges) || 0);
    if (!callInfo || !callInfo.challengeable || rem <= 0) {
      return { allowed: false, overturned: false, remaining: rem, label: '目前無法提出電子挑戰' };
    }
    const overturned = Boolean(callInfo.calledStrike !== callInfo.trueStrike);
    // 挑戰成功保留次數，失敗扣一次（比照 MLB ABS Challenge 規則）
    const nextRem = overturned ? rem : Math.max(0, rem - 1);
    return {
      allowed: true,
      overturned,
      trueStrike: callInfo.trueStrike,
      remaining: nextRem,
      label: overturned
        ? (callInfo.trueStrike ? 'ABS 挑戰成功！改判好球（保留挑戰權）' : 'ABS 挑戰成功！改判壞球（保留挑戰權）')
        : `ABS 維持原判（剩餘 ${nextRem} 次挑戰）`
    };
  }

  /* ── 3. 牽制球系統 (Pickoff: Shift+1/2/3) ── */
  function resolvePickoff(game, baseIdx, attemptCount, rng) {
    const r = rng || Math.random;
    if (!game || !game.bases || baseIdx < 0 || baseIdx > 2 || !game.bases[baseIdx]) {
      return { valid: false, outcome: 'none', text: '該壘包目前沒有跑者' };
    }
    const runner = game.bases[baseIdx];
    const spd = Number(runner.batting && runner.batting.spd) || Number(runner.speed) || 70;
    const attempts = Math.max(0, Number(attemptCount) || 0);
    const baseName = ['一壘', '二壘', '三壘'][baseIdx];

    // 牽制出局率依跑者速度與嘗試次數微調（約 7%–14%），暴傳率約 2.5%
    const outProb = clamp(0.11 - (spd - 72) * 0.0012 + (attempts === 0 ? 0.02 : -0.02), 0.04, 0.16);
    const errProb = 0.025;
    const roll = r();

    if (roll < outProb) {
      return {
        valid: true,
        baseIdx,
        outcome: 'out',
        runner,
        stealPenalty: 0,
        badge: '牽制出局',
        text: `快速牽制${baseName}！${runner.name} 回壘不及遭觸殺出局！`
      };
    }
    if (roll < outProb + errProb) {
      return {
        valid: true,
        baseIdx,
        outcome: 'error',
        runner,
        stealPenalty: 0,
        badge: '牽制失誤',
        text: `牽制${baseName}發生暴傳！壘上跑者趁機推進一個壘包！`
      };
    }
    return {
      valid: true,
      baseIdx,
      outcome: 'safe',
      runner,
      stealPenalty: 0.18, // 牽制成功看管跑者，降低下一球盜壘成功率
      badge: '牽制安全',
      text: `牽制${baseName}，${runner.name} 撲回壘包安全上壘（看管生效）。`
    };
  }

  /* ── 4. 捕手配球與接捕 Framing / 阻殺系統 ── */
  function createCatcherPlan(pitcher, game, rng, pitchList) {
    const r = rng || Math.random;
    const pitches = Array.isArray(pitchList) && pitchList.length ? pitchList : (pitcher && Array.isArray(pitcher.pitches) && pitcher.pitches.length) ? pitcher.pitches : [{ id: 'fourSeam', name: '直球' }];
    const balls = game ? (game.balls || 0) : 0;
    const strikes = game ? (game.strikes || 0) : 0;
    // 球數領先配邊角變化球，球數落後配好球帶速球
    let idx = 0;
    if (strikes >= 2 && pitches.length > 1) idx = 1 + Math.floor(r() * (pitches.length - 1));
    else if (balls >= 2) idx = 0;
    else idx = Math.floor(r() * pitches.length);

    const side = r() < 0.5 ? -1 : 1;
    const targetX = strikes >= 2 ? side * (0.72 + r() * 0.25) : side * (0.35 + r() * 0.45);
    const targetY = strikes >= 2 ? (-0.75 - r() * 0.25) : (-0.35 + r() * 0.7);
    return {
      pitchIdx: idx,
      pitchName: pitches[idx].name || pitches[idx].id || '直球',
      targetX: Math.round(clamp(targetX, -1.1, 1.1) * 100) / 100,
      targetY: Math.round(clamp(targetY, -1.15, 1.05) * 100) / 100
    };
  }

  function evaluateCatcherFrame(pitch, gloveX, gloveY) {
    const ex = Number(pitch && pitch.endX) || 0;
    const ey = Number(pitch && pitch.endY) || 0;
    const gx = Number(gloveX) || 0;
    const gy = Number(gloveY) || 0;
    const dist = Math.hypot(gx - ex, gy - ey);

    // 挖地瓜球 (ey < -1.12) 未擋住則形成捕逸/暴投
    const inDirt = ey < -1.12;
    const passedBall = inDirt && dist > 0.55;

    let framingScore = 0;
    let grade = '穩健接捕';
    if (passedBall) {
      framingScore = -0.9;
      grade = '捕逸漏球';
    } else if (dist <= 0.20) {
      framingScore = 1.0;
      grade = '完美偷好球 (Framing+)';
    } else if (dist <= 0.42) {
      framingScore = 0.55;
      grade = '精準接捕';
    } else if (dist <= 0.68) {
      framingScore = 0.05;
      grade = '普通接捕';
    } else {
      framingScore = -0.65;
      grade = '拉手套過度 (Framing-)';
    }

    return {
      dist: Math.round(dist * 1000) / 1000,
      framingScore,
      passedBall,
      inDirt,
      grade
    };
  }

  function evaluateCatcherThrowDown(catcher, runner, timingScore, rng) {
    const r = rng || Math.random;
    const arm = Number(catcher && (catcher.arm || catcher.fielding)) || 75;
    const spd = Number(runner && runner.speed) || 75;
    const tq = clamp(Number(timingScore) || 0.5, 0, 1);
    const outProb = clamp(0.28 + (arm - spd) * 0.008 + (tq - 0.5) * 0.45, 0.08, 0.88);
    const out = r() < outProb;
    return {
      out,
      outProb: Math.round(outProb * 100) / 100,
      badge: out ? '捕手阻殺' : '盜壘成功',
      text: out ? '捕手雷射肩快傳阻殺！跑者觸殺出局！' : '跑者高速滑壘，驚險盜壘成功！'
    };
  }

  /* ── 5. 球員鎖定模式 (Player Lock) ── */
  function createPlayerLock(teamKey, player) {
    return {
      active: true,
      teamKey: teamKey === 'away' ? 'away' : 'home',
      playerId: player ? (player.id || player.name) : '',
      playerName: player ? player.name : '',
      pos: player ? (player.pos || '') : '',
      isPitcher: Boolean(player && (player.pos === 'P' || player.pitches)),
      isCatcher: Boolean(player && player.pos === 'C'),
      stats: { pa: 0, ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, so: 0, plays: 0 }
    };
  }

  function isLockedPlayerTurn(lock, game, Engine) {
    if (!lock || !lock.active || !game || !Engine) return { involved: true, role: 'bat' };
    const offKey = Engine.getOffenseKey(game);
    const defKey = Engine.getDefenseKey(game);
    if (offKey === lock.teamKey) {
      const batter = Engine.getCurrentBatter(game);
      if (batter && (batter.id === lock.playerId || batter.name === lock.playerName)) {
        return { involved: true, role: 'bat', reason: '打擊輪次' };
      }
      // 跑者在壘上也可參與跑壘
      if (game.bases && game.bases.some((b) => b && (b.id === lock.playerId || b.name === lock.playerName))) {
        return { involved: true, role: 'bat', reason: '壘上跑者' };
      }
      return { involved: false, role: 'sim', reason: '非鎖定球員打席' };
    }
    if (defKey === lock.teamKey) {
      if (lock.isPitcher) {
        const pitcher = Engine.getCurrentPitcher(game);
        if (pitcher && (pitcher.id === lock.playerId || pitcher.name === lock.playerName)) {
          return { involved: true, role: 'pitch', reason: '登板投球' };
        }
      }
      if (lock.isCatcher) {
        return { involved: true, role: 'catcher', reason: '捕手蹲捕配球' };
      }
      return { involved: false, role: 'sim', reason: '守備自動快轉' };
    }
    return { involved: false, role: 'sim', reason: '自動快轉' };
  }

  /* ── 6. 全壘打大賽 (Home Run Derby, 10 出局制) ── */
  function createDerbyState(batter, maxOuts) {
    return {
      active: true,
      batterName: batter ? batter.name : '打者',
      batterId: batter ? (batter.id || batter.name) : '',
      maxOuts: Math.max(1, Number(maxOuts) || 10),
      outs: 0,
      hrs: 0,
      swings: 0,
      streak: 0,
      bestStreak: 0,
      longestM: 0,
      maxExitKmh: 0,
      history: [],
      finished: false
    };
  }

  function recordDerbySwing(derby, swing) {
    if (!derby || derby.finished) return { finished: true, isHR: false, outAdded: false };
    // 未揮棒（選球）不計出局數
    if (!swing || swing.outcome === 'take' || swing.outcome === 'ball') {
      return { finished: false, isHR: false, outAdded: false, label: '選掉這球（不計出局）' };
    }
    derby.swings += 1;
    const dist = Math.round(Number(swing.distanceM) || 0);
    const exitV = Math.round(Number(swing.exitVelo || swing.exitKmh) || 0);
    const isHR = Boolean(swing.isHomeRun || (swing.outcome === 'inplay' && dist >= 100));

    if (exitV > derby.maxExitKmh) derby.maxExitKmh = exitV;
    if (isHR) {
      derby.hrs += 1;
      derby.streak += 1;
      if (derby.streak > derby.bestStreak) derby.bestStreak = derby.streak;
      if (dist > derby.longestM) derby.longestM = dist;
      derby.history.push({ hr: true, dist, exitV });
      return {
        finished: false,
        isHR: true,
        outAdded: false,
        label: `全壘打！${dist} 公尺（初速 ${exitV} km/h，連轟 ${derby.streak} 支）`
      };
    }

    derby.outs += 1;
    derby.streak = 0;
    derby.history.push({ hr: false, dist, exitV, outcome: swing.outcome || 'out' });
    if (derby.outs >= derby.maxOuts) derby.finished = true;
    return {
      finished: derby.finished,
      isHR: false,
      outAdded: true,
      label: derby.finished
        ? `大賽結束！共轟出 ${derby.hrs} 支全壘打，最遠 ${derby.longestM} 公尺`
        : `${swing.outcome === 'whiff' ? '揮棒落空' : (swing.outcome === 'foul' ? '界外球' : `場內飛球 ${dist}m`)}（出局 ${derby.outs}/${derby.maxOuts}）`
    };
  }

  root.BBV9Modes = {
    createEventLedger,
    isTrueStrike,
    evaluateUmpireCall,
    challengeUmpireCall,
    resolvePickoff,
    createCatcherPlan,
    evaluateCatcherFrame,
    evaluateCatcherThrowDown,
    createPlayerLock,
    isLockedPlayerTurn,
    createDerbyState,
    recordDerbySwing
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.BBV9Modes;
  }
})(typeof window === 'undefined' ? globalThis : window);
