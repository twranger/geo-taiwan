/* bb-cpu.js — 電腦對手投球、打擊、盜壘與換投決策（使用可重現亂數） */
(function (root) {
  'use strict';

  const Phys = (typeof module !== 'undefined' && module.exports)
    ? require('./bb-physics.js')
    : root.BBPhysics;
  const CpblCal = (typeof module !== 'undefined' && module.exports)
    ? require('./bb-cpbl-cal.js')
    : root.BBCpblCal;

  const DIFF_CFG = {
    easy:   { aimSpread: 0.44, swingErr: 0.29, timeErr: 0.28, chaseRate: 0.38, powerRate: 0.08 },
    normal: { aimSpread: 0.24, swingErr: 0.21, timeErr: 0.22, chaseRate: 0.24, powerRate: 0.20 },
    hard:   { aimSpread: 0.12, swingErr: 0.14, timeErr: 0.15, chaseRate: 0.15, powerRate: 0.30 }
  };

  function getDiff(name) {
    return DIFF_CFG[name] || DIFF_CFG.normal;
  }

  // 電腦投球決策：依球數挑選球種與進壘目標
  function choosePitch(game, difficulty) {
    const rng = game.rng;
    const diff = getDiff(difficulty);
    const def = game.teams[game.half === 'top' ? 'home' : 'away'];
    const pitcher = def.pitchers[def.activePitcherIdx];
    const pitchList = Phys.getPitchList(pitcher);

    // 決定球種：2 好球時提高變化球比例；3 壞球時多投直球搶好球
    let choice = pitchList[0];
    if (pitchList.length > 1) {
      const calProb = (CpblCal && CpblCal.isEnabled()) ? CpblCal.getBreakingProb(game) : null;
      const breakingProb = calProb !== null ? calProb : (game.strikes === 2 ? 0.68 : (game.balls === 3 ? 0.25 : 0.48));
      if (rng() < breakingProb) {
        // 依球種等級與 CPBL 兩好球決勝球權重加權挑選
        const breaking = pitchList.slice(1);
        const wFn = (bp) => (CpblCal && CpblCal.isEnabled()) ? CpblCal.pitchWeight(bp, game) : (bp.level || 2);
        const totalW = breaking.reduce((s, bp) => s + wFn(bp), 0);
        let r = rng() * totalW;
        for (const bp of breaking) {
          r -= wFn(bp);
          if (r <= 0) { choice = bp; break; }
        }
      }
    }

    // 決定瞄準點：模擬真實職棒邊角配球（約 45% 邊角與壞球區引誘球）
    let aimX, aimY;
    if (game.balls >= 3) {
      // 3 壞球仍會力求邊角，偶有保送
      aimX = (rng() - 0.5) * 2.05;
      aimY = (rng() - 0.5) * 2.05;
    } else if (game.strikes === 2) {
      const side = rng() < 0.5 ? -1 : 1;
      aimX = side * (0.95 + rng() * 0.65);
      aimY = -0.65 - rng() * 0.85;
    } else if (rng() < 0.54) {
      // 邊角／壞球區吊球
      const side = rng() < 0.5 ? -1 : 1;
      aimX = side * (0.98 + rng() * 0.58);
      aimY = (rng() - 0.5) * 2.65;
    } else {
      aimX = (rng() - 0.5) * 1.85;
      aimY = (rng() - 0.5) * 1.85;
    }

    // CPBL 公開數據情境微調（得點圈壓低／初球邊角）
    if (CpblCal && CpblCal.isEnabled()) {
      const adj = CpblCal.adjustAim(game, aimX, aimY, rng);
      aimX = adj.aimX;
      aimY = adj.aimY;
    }

    // 低難度額外放水偏差
    aimX = Phys.clamp(aimX + Phys.randNormal(rng) * diff.aimSpread * 0.4, -1.45, 1.45);
    aimY = Phys.clamp(aimY + Phys.randNormal(rng) * diff.aimSpread * 0.4, -1.45, 1.45);

    return { pitchChoice: choice, aimX, aimY };
  }

  // 電腦打擊決策：依「巧打」與難度決定是否出棒、游標位置、時機誤差與強振
  function chooseSwing(game, pitchPreview, difficulty) {
    const rng = game.rng;
    const diff = getDiff(difficulty);
    const off = game.teams[game.half === 'top' ? 'away' : 'home'];
    const batter = off.lineup[off.batterIdx % off.lineup.length].player;
    const con = (batter.batting && batter.batting.con) || 60;
    const pow = (batter.batting && batter.batting.pow) || 60;

    // 盜壘決策：一壘有人、二壘空、兩出局前且跑速 >= 78
    let steal = false;
    if (game.bases[0] && !game.bases[1] && game.outs < 2 && game.balls < 3) {
      const rSpd = (game.bases[0].batting && game.bases[0].batting.spd) || 60;
      if (rSpd >= 78 && rng() < 0.14) steal = true;
    }

    // 判斷球是否進好球帶（視覺誤差）
    const eyeNoise = (difficulty === 'easy' ? 0.30 : difficulty === 'hard' ? 0.12 : 0.20);
    const perceivedX = pitchPreview.endX + Phys.randNormal(rng) * eyeNoise;
    const perceivedY = pitchPreview.endY + Phys.randNormal(rng) * eyeNoise;
    const looksStrike = Math.abs(perceivedX) <= 1.05 && Math.abs(perceivedY) <= 1.05;

    let shouldSwing = false;
    if (looksStrike) {
      // 好球出棒率：兩好球必積極出棒，初球較常觀察
      const strikeSwingProb = game.strikes === 2 ? 0.90 : (game.balls === 0 && game.strikes === 0 ? 0.46 : 0.68);
      shouldSwing = rng() < strikeSwingProb;
    } else {
      // 壞球追打率：距離好球帶越近越容易被釣
      const outDist = Math.max(0, Math.abs(pitchPreview.endX) - 1, Math.abs(pitchPreview.endY) - 1);
      const chase = diff.chaseRate * Math.exp(-outDist * 2.0) * (game.strikes === 2 ? 1.35 : 0.72);
      shouldSwing = rng() < chase;
    }

    if (!shouldSwing) {
      return { swung: false, steal };
    }

    // 游標追蹤誤差：巧打越高越準
    const conFactor = Phys.clamp(1.00 - (con - 70) * (con > 70 ? -0.0007 : 0.0052), 0.995, 1.22);
    const homeBonus = game.half === 'bottom' ? 0.974 : 1.0;
    const cursorX = pitchPreview.endX + Phys.randNormal(rng) * diff.swingErr * conFactor * homeBonus;
    const cursorY = pitchPreview.endY + Phys.randNormal(rng) * diff.swingErr * conFactor * homeBonus;
    const timingError = Phys.randNormal(rng) * diff.timeErr * conFactor;

    // 強振選擇：長打 >= 72 且非兩好球時較常使用
    let mode = 'normal';
    if (game.strikes < 2 && pow >= 72 && rng() < diff.powerRate) {
      mode = 'power';
    }

    return {
      swung: true,
      cursorX,
      cursorY,
      timingError,
      mode,
      steal
    };
  }

  // 9 局模式：體力低於 30% 時電腦自動換投
  function maybeChangePitcher(game, engine) {
    if (game.totalInnings < 3 || game.finished) return false;
    const defKey = engine.getDefenseKey(game);
    const def = game.teams[defKey];
    const ratio = engine.getPitcherStaminaRatio(game);
    if (ratio >= 0.30) return false;

    for (let i = 0; i < def.pitchers.length; i++) {
      if (!def.usedPitcherIds.has(def.pitchers[i].id)) {
        return engine.changePitcher(game, defKey, i);
      }
    }
    return false;
  }

  const BBCpu = {
    choosePitch,
    chooseSwing,
    maybeChangePitcher
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBCpu;
  } else {
    root.BBCpu = BBCpu;
  }
})(typeof window !== 'undefined' ? window : globalThis);
