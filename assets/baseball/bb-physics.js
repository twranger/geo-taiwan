/* bb-physics.js — 可重現亂數、投球軌跡與變化球、揮棒判定、擊球落點與守備到壘計算 */
(function (root) {
  'use strict';

  // Mulberry32 可重現 PRNG
  function createRng(seed) {
    let s = (seed >>> 0) || 1;
    function next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    next.getState = () => s;
    next.setState = (state) => { if (!Number.isInteger(state) || state < 0 || state > 0xffffffff) throw new RangeError("Invalid RNG state"); s = state >>> 0; };
    return next;
  }

  function randNormal(rng) {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  // 好球帶座標：x ∈ [-1, 1]（負為打者左側／捕手視角左邊），y ∈ [-1, 1]（負為低球、正為高球）
  const STRIKE_ZONE = { xMin: -1, xMax: 1, yMin: -1, yMax: 1 };

  // 球種物理定義（以右投為基準；左投水平變化反向）
  const PITCH_TYPES = {
    '直球':       { speedRatio: 1.00, dx: 0.00, dy:  0.04, label: '直球' },
    '二縫線速球': { speedRatio: 0.96, dx: 0.22, dy: -0.10, label: '二縫線' },
    '卡特球':     { speedRatio: 0.94, dx: -0.26, dy: -0.06, label: '卡特球' },
    '滑球':       { speedRatio: 0.87, dx: -0.44, dy: -0.18, label: '滑球' },
    '曲球':       { speedRatio: 0.78, dx: -0.24, dy: -0.52, label: '曲球' },
    '變速球':     { speedRatio: 0.85, dx: 0.22, dy: -0.34, label: '變速球' },
    '指叉球':     { speedRatio: 0.89, dx: 0.04, dy: -0.50, label: '指叉球' },
    '伸卡球':     { speedRatio: 0.92, dx: 0.34, dy: -0.32, label: '伸卡球' },
    '快速指叉球': { speedRatio: 0.92, dx: 0.03, dy: -0.42, label: '指叉球' },
    '彈指曲球':   { speedRatio: 0.81, dx: -0.28, dy: -0.46, label: '曲球' },
    '螺旋球':     { speedRatio: 0.82, dx: 0.36, dy: -0.34, label: '螺旋球' }
  };

  function getPitchList(pitcher) {
    const list = [{ name: '直球', level: 0 }];
    const pMap = (pitcher && pitcher.pitching && pitcher.pitching.pitches) || { '滑球': 2, '變速球': 2 };
    for (const [k, lvl] of Object.entries(pMap)) {
      if (list.length >= 5) break;
      list.push({ name: k, level: clamp(Number(lvl) || 2, 1, 7) });
    }
    return list;
  }

  function getCursorRadius(batter, swingMode) {
    const con = (batter && batter.batting && batter.batting.con) || 60;
    // 巧打 40 → 0.25，巧打 95 → 0.44
    let r = 0.234 + (clamp(con, 30, 100) - 30) * 0.00245;
    if (swingMode === 'power') r *= 0.72;
    else if (swingMode === 'bunt') r *= 1.45;
    return clamp(r, 0.16, 0.62);
  }

  function computePitch(pitcher, pitchChoice, aimX, aimY, staminaRatio, rng) {
    const pt = (pitcher && pitcher.pitching) || { velo: 142, ctl: 65, sta: 65, k: 65 };
    const def = PITCH_TYPES[pitchChoice.name] || PITCH_TYPES['直球'];
    const level = pitchChoice.level || 0;
    const fatigue = staminaRatio < 0.35 ? (0.35 - staminaRatio) / 0.35 : 0;

    // 球速（km/h）：體力低於 35% 逐漸掉速最多 8 km/h
    const baseVelo = pt.velo - fatigue * 8;
    const speedKmh = Math.round(clamp(baseVelo * def.speedRatio + randNormal(rng) * 1.4, 108, 165));

    // 變化幅度：球種等級 1–7 控制
    const handSign = (pitcher.throws === 'L') ? -1 : 1;
    const breakScale = level > 0 ? (0.55 + level * 0.16) : 0.6;
    const breakX = def.dx * breakScale * handSign;
    const breakY = def.dy * breakScale;

    // 控球偏差：控球越高偏差越小；疲勞加大偏差
    const ctl = clamp(pt.ctl - fatigue * 20, 25, 99);
    const spread = clamp(0.46 - (ctl - 40) * 0.0046, 0.14, 0.52);
    const errX = randNormal(rng) * spread;
    const errY = randNormal(rng) * spread;

    // 最終進壘點 = 瞄準點 + 偏差（玩家瞄準的是進壘點，投出起點會往反方向回推變化量）
    const endX = clamp(aimX + errX, -1.95, 1.95);
    const endY = clamp(aimY + errY, -1.95, 1.95);
    const startX = clamp(endX - breakX, -2.0, 2.0);
    const startY = clamp(endY - breakY, -2.0, 2.0);

    // 飛行時間（秒）：155 km/h 約 0.46s，120 km/h 約 0.60s（考量國小生反應時間放寬到 0.58–0.82s）
    const flightTime = clamp(0.56 + (160 - speedKmh) * 0.0052, 0.54, 0.86);

    // 觸身球判定（偏離打者內角很遠）
    const isStrike = Math.abs(endX) <= 1.00 && Math.abs(endY) <= 1.00;
    const batterSide = (pitcher && pitchChoice && pitchChoice.batterBats === 'L') ? 1 : -1;
    const insideDepth = endX * batterSide;
    // 保留與模擬基準一致的亂數序列；超內角直擊身體（>1.78）不分我方或對方投手皆高機率判觸身球
    const isHbp = !isStrike && (insideDepth > 1.62) && Math.abs(endY) < 0.85 && (rng() < (insideDepth > 1.86 ? 0.55 : 0.26));

    return {
      name: pitchChoice.name,
      label: def.label,
      level,
      speedKmh,
      startX,
      startY,
      endX,
      endY,
      breakX,
      breakY,
      aimX,
      aimY,
      flightTime,
      isStrike,
      isHbp
    };
  }

  // 取得球在時間 t ∈ [0, 1] 的位置（變化球在後半段明顯折角）
  function samplePitchPos(pitch, t) {
    const u = clamp(t, 0, 1);
    const curve = u * u * (3 - 2 * u) * 0.35 + u * u * u * 0.65;
    return {
      x: pitch.startX + (pitch.endX - pitch.startX) * curve,
      y: pitch.startY + (pitch.endY - pitch.startY) * curve
    };
  }

  // 揮棒判定：cursorX/Y 與 pitch.endX/Y 距離 + timingError（-1 太早 ~ +1 太晚，0 完美）
  function evaluateSwing(batter, pitcher, pitch, cursorX, cursorY, timingError, swingMode, rng) {
    const bt = batter.batting;
    const pt = pitcher.pitching || { velo: 142, k: 65 };
    const radius = getCursorRadius(batter, swingMode);

    const dx = cursorX - pitch.endX;
    const dy = cursorY - pitch.endY;
    const dist = Math.hypot(dx, dy);
    const normDist = dist / radius;
    const absTiming = Math.abs(timingError);

    // 球威與三振能力會略微壓縮有效甜蜜點
    const stuffPenalty = clamp(((pt.k || 75) - 73) * 0.0017 + ((pitch.level || 0) * 0.012), -0.02, 0.14);
    const effDist = normDist + stuffPenalty + absTiming * 0.62;

    if (effDist > 0.99 || absTiming > 0.68) {
      return { outcome: 'whiff', label: '揮空' };
    }

    // 觸擊處理
    if (swingMode === 'bunt') {
      if (effDist > 0.95) return { outcome: 'foul', label: '觸擊界外' };
      const spray = (rng() - 0.5) * 55; // 度數，0 為中外野
      const distM = 11 + rng() * 14;
      return {
        outcome: 'inplay',
        battedType: 'bunt',
        exitVelo: 58 + rng() * 18,
        launchAngle: -8 + rng() * 12,
        sprayAngle: spray,
        distanceM: distM,
        hangTime: 0.45 + rng() * 0.25,
        quality: 0.25
      };
    }

    // 擦棒界外區
    if (effDist > 0.86 || absTiming > 0.50) {
      return { outcome: 'foul', label: '界外球' };
    }

    // 打進場內！計算擊球品質 quality ∈ [0.1, 1.0]
    const quality = clamp(1.05 - effDist * 0.82, 0.08, 1.0);
    const powerBonus = swingMode === 'power' ? 1.11 : 1.0;

    // 擊球初速（km/h）：長打 40–95 + 品質決定
    const powFactor = 133.5 + (bt.pow - 40) * 0.205;
    const exitVelo = clamp(
      (powFactor * (0.65 + quality * 0.42) * powerBonus) + randNormal(rng) * 10.2,
      80,
      180
    );

    // 仰角（度）：彈道 1–4 加上垂直擊球點（游標偏低 → 撈高球；偏高 → 壓成滾地）
    const trajBase = { 1: 9, 2: 13, 3: 17, 4: 21 }[bt.traj] || 13;
    const verticalLift = clamp(-dy * 24, -18, 22);
    const launchAngle = clamp(trajBase + verticalLift + randNormal(rng) * 14, -22, 62);

    // 噴射方向（度）：-45 左外野線，0 中外野，+45 右外野線
    const isLefty = batter.bats === 'L';
    // 右打者太早（timingError < 0）拉向左外野（負角），左打者相反
    const pullSign = isLefty ? -1 : 1;
    let sprayAngle = timingError * 46 * pullSign + randNormal(rng) * 14;

    // 超過 ±45 度視為界外球
    if (Math.abs(sprayAngle) > 45.5) {
      return { outcome: 'foul', label: '界外球' };
    }
    sprayAngle = clamp(sprayAngle, -44, 44);

    // 飛行距離（公尺）估算
    const rad = clamp(launchAngle, 2, 65) * Math.PI / 180;
    const vMs = exitVelo / 3.6;
    let distanceM;
    let hangTime;
    let battedType;

    if (launchAngle < 10) {
      battedType = 'grounder';
      distanceM = clamp(18 + (exitVelo - 87) * 0.50 + rng() * 14, 14, 74);
      hangTime = clamp(0.42 + distanceM / (vMs * 1.18), 0.48, 2.1);
    } else if (launchAngle < 22) {
      battedType = 'liner';
      distanceM = clamp((vMs * vMs * Math.sin(2 * rad)) / 11.4 * 0.88 + 17, 28, 115);
      hangTime = clamp((2 * vMs * Math.sin(rad)) / 9.8 * 0.72 + 0.45, 0.75, 2.8);
    } else {
      battedType = 'fly';
      distanceM = clamp((vMs * vMs * Math.sin(2 * rad)) / 12.45 + (bt.pow - 65) * 0.06, 32, 142);
      hangTime = clamp((2 * vMs * Math.sin(rad)) / 9.8 * 0.84, 1.8, 5.4);
    }

    // 球場全壘打牆距離（左右外野 98m，中外野 120m）
    const fenceDist = 120 - (Math.abs(sprayAngle) / 45) * 22;
    const isHomeRun = battedType !== 'grounder' && launchAngle >= 17 && launchAngle <= 46 && distanceM >= fenceDist;

    return {
      outcome: 'inplay',
      battedType,
      exitVelo: Math.round(exitVelo),
      launchAngle: Math.round(launchAngle),
      sprayAngle: Math.round(sprayAngle * 10) / 10,
      distanceM: Math.round(distanceM),
      fenceDist: Math.round(fenceDist),
      hangTime: Math.round(hangTime * 100) / 100,
      quality,
      isHomeRun
    };
  }

  // 球場 2D 座標（公尺）：本壘 (0, 0)，中外野 (0, 120)，一壘 (+19.4, +19.4)，三壘 (-19.4, +19.4)
  const FIELDER_HOME = {
    P:  { x:   0, y: 18.4 },
    C:  { x:   0, y:  2.2 },
    '1B': { x:  21, y: 26 },
    '2B': { x:  12, y: 38 },
    '3B': { x: -21, y: 26 },
    SS: { x: -12, y: 38 },
    LF: { x: -38, y: 76 },
    CF: { x:   0, y: 88 },
    RF: { x:  38, y: 76 }
  };

  function polarToField(distanceM, sprayAngleDeg) {
    const rad = sprayAngleDeg * Math.PI / 180;
    return {
      x: distanceM * Math.sin(rad),
      y: distanceM * Math.cos(rad)
    };
  }

  // 守備判定：找最近野手、算接球時間與傳球到壘時間，和打者跑壘時間比較
  function resolveFielding(hit, batter, defenseMap, rng) {
    const landing = polarToField(hit.distanceM, hit.sprayAngle);

    if (hit.isHomeRun) {
      return {
        result: 'HR',
        label: '全壘打',
        fielderPos: 'CF',
        landing,
        bases: 4,
        caughtInAir: false,
        error: false
      };
    }

    // 找離落點最近的野手
    let bestPos = 'CF';
    let bestDist = Infinity;
    let bestPlayer = null;
    for (const [pos, home] of Object.entries(FIELDER_HOME)) {
      if (pos === 'C' && hit.distanceM > 18) continue;
      if (pos === 'P' && hit.distanceM > 28 && hit.battedType !== 'grounder') continue;
      const d = Math.hypot(landing.x - home.x, landing.y - home.y);
      if (d < bestDist) {
        bestDist = d;
        bestPos = pos;
        bestPlayer = defenseMap[pos] || null;
      }
    }

    const defStat = bestPlayer ? (bestPlayer.isPitcher ? bestPlayer.pitching.def : bestPlayer.batting.def) : 65;
    const fldStat = bestPlayer ? (bestPlayer.isPitcher ? bestPlayer.pitching.def : bestPlayer.batting.fld) : 65;
    const armStat = bestPlayer ? (bestPlayer.isPitcher ? 68 : bestPlayer.batting.arm) : 65;

    // 野手移動速度（m/s）與反應時間
    const fielderSpeed = 6.60 + (defStat - 40) * 0.045;
    const reactionTime = clamp(0.44 - (defStat - 40) * 0.0035, 0.20, 0.48);
    const useAeroAir = Boolean((hit.battedType === 'fly' || hit.battedType === 'liner') && (hit.labPhysics || hit.labLiveBall || hit.labTrajectory));
    let runTimeToBall;
    if (useAeroAir) {
      // 真實空氣動力滯空時間（無 Classic 0.84x 壓縮）搭配真實起跑加速曲線（accel=4.2 m/s^2, reach=0.8m）
      const effDist = Math.max(0, bestDist - 0.80);
      const accel = 4.2;
      const accelDist = (fielderSpeed * fielderSpeed) / (2 * accel);
      const sprintTime = effDist <= accelDist
        ? Math.sqrt((2 * effDist) / accel)
        : fielderSpeed / accel + (effDist - accelDist) / fielderSpeed;
      runTimeToBall = reactionTime + sprintTime;
    } else {
      runTimeToBall = reactionTime + bestDist / fielderSpeed;
    }

    // 失誤機率（接球 90 → 0.5%，接球 50 → 3.2%）
    const errorProb = clamp(0.048 - (fldStat - 35) * 0.00072, 0.004, 0.055);
    const madeError = rng() < errorProb;

    // 高飛球與平飛球接殺判定
    if (hit.battedType === 'fly' || hit.battedType === 'liner') {
      const catchMargin = hit.hangTime - runTimeToBall;
      const caught = useAeroAir
        ? catchMargin >= (hit.battedType === 'liner' ? 0.09 : -0.02)
        : catchMargin >= (hit.battedType === 'liner' ? -0.04 : -0.29);
      if (caught && !madeError) {
        return {
          result: 'OUT_FLY',
          label: hit.battedType === 'liner' ? '平飛球接殺' : '高飛球接殺',
          fielderPos: bestPos,
          landing,
          bases: 0,
          caughtInAir: true,
          deepFly: hit.distanceM >= 72,
          error: false
        };
      }
      if (caught && madeError) {
        return {
          result: 'ERR',
          label: `${bestPos} 接球失誤`,
          fielderPos: bestPos,
          landing,
          bases: 1,
          caughtInAir: false,
          error: true
        };
      }

      // 落地形成安打！依落點深度與打者跑速算一壘／二壘／三壘安打
      const spd = batter.batting.spd || 60;
      const gapBonus = bestDist / 18;
      let bases = 1;
      if (hit.distanceM >= 95 && (spd >= 76 && gapBonus > 0.95 && rng() < 0.22)) {
        bases = 3;
      } else if (hit.distanceM >= (useAeroAir ? 80 : 68) && (gapBonus > 0.50 || hit.exitVelo >= 136) && rng() < (useAeroAir ? 0.42 : 0.66) + (spd - 60) * 0.006) {
        bases = 2;
      }
      return {
        result: bases === 3 ? '3B' : bases === 2 ? '2B' : '1B',
        label: bases === 3 ? '三壘安打' : bases === 2 ? '二壘安打' : '安打',
        fielderPos: bestPos,
        landing,
        bases,
        caughtInAir: false,
        error: false
      };
    }

    // 滾地球／觸擊：計算野手攔截時間 + 傳一壘時間 vs 打者跑上一壘時間
    const batterSpeed = 6.3 + ((batter.batting.spd || 60) - 40) * 0.038;
    const batterTo1B = 27.43 / batterSpeed + 0.32; // 約 3.9–4.7 秒

    // 外野滾地穿越（內野手沒攔到）
    const isOutfieldGrounder = (hit.distanceM > 58 && hit.exitVelo > 138) || bestPos === 'LF' || bestPos === 'CF' || bestPos === 'RF';
    if (isOutfieldGrounder) {
      const bases = (hit.distanceM > 72 && rng() < 0.16) ? 2 : 1;
      return {
        result: bases === 2 ? '2B' : '1B',
        label: bases === 2 ? '穿越二壘安打' : '穿越安打',
        fielderPos: bestPos,
        landing,
        bases,
        caughtInAir: false,
        error: false
      };
    }

    // 內野滾地球：球滾過去如果離內野手太遠也穿越成安打
    const reachDist = 12.1 + (defStat - 40) * 0.14;
    if (bestDist > reachDist && hit.battedType !== 'bunt') {
      return {
        result: '1B',
        label: '穿越內野安打',
        fielderPos: bestPos,
        landing,
        bases: 1,
        caughtInAir: false,
        error: false
      };
    }

    if (madeError) {
      return {
        result: 'ERR',
        label: `${bestPos} 守備失誤`,
        fielderPos: bestPos,
        landing,
        bases: 1,
        caughtInAir: false,
        error: true
      };
    }

    // 傳一壘時間
    const firstBase = { x: 19.4, y: 19.4 };
    const throwDist = Math.hypot(landing.x - firstBase.x, landing.y - firstBase.y);
    const throwSpeed = 28 + (armStat - 40) * 0.24; // m/s
    const fieldAndTransfer = Math.max(hit.hangTime, runTimeToBall) + 0.55;
    const throwTo1B = fieldAndTransfer + throwDist / throwSpeed;

    if (throwTo1B <= batterTo1B) {
      return {
        result: 'OUT_GROUND',
        label: '滾地球出局',
        fielderPos: bestPos,
        landing,
        bases: 0,
        caughtInAir: false,
        error: false,
        canDoublePlay: hit.battedType === 'grounder' && (throwTo1B + 0.68 <= batterTo1B) && bestPos !== 'P' && bestPos !== 'C' && rng() < 0.62
      };
    }

    return {
      result: '1B',
      label: hit.battedType === 'bunt' ? '觸擊內野安打' : '內野安打',
      fielderPos: bestPos,
      landing,
      bases: 1,
      caughtInAir: false,
      error: false
    };
  }

  // 盜壘成功率計算（依跑者跑速與捕手臂力）
  function resolveSteal(runner, catcher, rng, penalty = 0) {
    const spd = (runner && runner.batting && runner.batting.spd) || 60;
    const cArm = (catcher && catcher.batting && catcher.batting.arm) || 68;
    const prob = clamp(0.62 + (spd - cArm) * 0.0085 - clamp(Number(penalty) || 0, 0, 0.3), 0.22, 0.90);
    return rng() < prob;
  }


  // 九宮格進壘位置判定：好球帶 x,y ∈ [-1, 1] 切 3×3（1–3 高、4–6 中、7–9 低；由左至右），外圈為壞球區
  function getZoneCell(endX, endY) {
    const x = Number(endX) || 0;
    const y = Number(endY) || 0;
    if (Math.abs(x) <= 1.0 && Math.abs(y) <= 1.0) {
      const col = x < -0.333 ? 0 : (x > 0.333 ? 2 : 1);
      const row = y > 0.333 ? 0 : (y < -0.333 ? 2 : 1);
      const cell = row * 3 + col + 1;
      const rowNames = ['高', '中', '低'];
      const colNames = ['左', '中', '右'];
      const posName = (row === 1 && col === 1) ? '紅中' : (colNames[col] + rowNames[row]);
      return { cell, inZone: true, label: `第 ${cell} 格（${posName}）` };
    }
    const dir = y > 1.0 ? '偏高' : (y < -1.0 ? '偏低' : (x < -1.0 ? '偏左' : '偏右'));
    return { cell: 0, inZone: false, label: `壞球區（${dir}）` };
  }

  // 投球數據估算（遊戲估算值；範圍依據 MLB Statcast 2023–2025 與 CPBL 公開追蹤平均區間設計）：
  // - 四縫線直球：2100–2500 rpm（平均約 2280 rpm）、誘發垂直位移 +34～+48 cm、轉軸約 1:00–1:45（左投鏡像 10:15–11:00）
  // - 二縫線／伸卡球：1950–2350 rpm（平均約 2140 rpm）、誘發垂直位移 +14～+28 cm、轉軸約 1:45–2:30
  // - 卡特球：2200–2550 rpm（平均約 2380 rpm）、誘發垂直位移 +18～+30 cm、轉軸約 11:30–12:15
  // - 滑球：2300–2750 rpm（平均約 2480 rpm）、垂直位移 -6～+10 cm、轉軸約 9:30–10:45
  // - 曲球／彈指曲球：2300–2900 rpm（平均約 2550 rpm）、垂直位移 -38～-20 cm、轉軸約 7:00–8:00
  // - 變速球：1500–1950 rpm（平均約 1740 rpm）、垂直位移 +8～+22 cm、轉軸約 2:00–2:45
  // - 指叉球／快速指叉球：1000–1600 rpm（平均約 1320 rpm）、垂直位移 -12～+8 cm、轉軸約 12:30–1:30
  // - 螺旋球：2000–2400 rpm、轉軸約 3:30–4:30
  // - 出手延伸（Extension）：1.75–2.12 m（職棒平均約 1.95 m）
  const PITCH_TELEMETRY_SPEC = {
    '直球':       { spinMin: 2100, spinMax: 2500, axisMin: 75,  axisMax: 105, ivbBase: 41, hBase: 14 },
    '二縫線速球': { spinMin: 1950, spinMax: 2350, axisMin: 105, axisMax: 145, ivbBase: 24, hBase: 28 },
    '卡特球':     { spinMin: 2200, spinMax: 2550, axisMin: 690, axisMax: 735, ivbBase: 24, hBase: -12 },
    '滑球':       { spinMin: 2300, spinMax: 2750, axisMin: 570, axisMax: 645, ivbBase: 2,  hBase: -26 },
    '曲球':       { spinMin: 2300, spinMax: 2900, axisMin: 420, axisMax: 480, ivbBase: -30, hBase: -18 },
    '彈指曲球':   { spinMin: 2300, spinMax: 2900, axisMin: 430, axisMax: 490, ivbBase: -28, hBase: -20 },
    '變速球':     { spinMin: 1500, spinMax: 1950, axisMin: 120, axisMax: 165, ivbBase: 15, hBase: 24 },
    '伸卡球':     { spinMin: 1950, spinMax: 2350, axisMin: 115, axisMax: 155, ivbBase: 16, hBase: 32 },
    '指叉球':     { spinMin: 1000, spinMax: 1600, axisMin: 30,  axisMax: 90,  ivbBase: -4, hBase: 8 },
    '快速指叉球': { spinMin: 1100, spinMax: 1600, axisMin: 35,  axisMax: 90,  ivbBase: 2,  hBase: 8 },
    '螺旋球':     { spinMin: 2000, spinMax: 2400, axisMin: 210, axisMax: 270, ivbBase: -8, hBase: 26 }
  };

  function formatSpinClock(totalMins) {
    let m = ((Math.round(totalMins / 15) * 15) % 720 + 720) % 720;
    let hh = Math.floor(m / 60);
    const mm = m % 60;
    if (hh === 0) hh = 12;
    return `${hh}:${String(mm).padStart(2, '0')}`;
  }

  function estimatePitchTelemetry(pitch, pitcher, rng) {
    if (!pitch) return null;
    const spec = PITCH_TELEMETRY_SPEC[pitch.name] || PITCH_TELEMETRY_SPEC['直球'];
    const pt = (pitcher && pitcher.pitching) || { velo: 145, k: 70, ctl: 70 };
    const r = typeof rng === 'function' ? rng : Math.random;
    const skillU = clamp(((pt.k || 70) - 50) / 48 + ((pitch.level || 0) * 0.05), 0, 1);
    const jitter = (r() - 0.5) * 0.24;
    const spinU = clamp(skillU * 0.72 + 0.14 + jitter, 0, 1);
    const spinRpm = Math.round(spec.spinMin + (spec.spinMax - spec.spinMin) * spinU);

    // 轉軸時鐘方向（右投為基準；左投對 12:00 鏡像）
    let axisMin = spec.axisMin + (spec.axisMax - spec.axisMin) * clamp(0.5 + (r() - 0.5) * 0.8, 0, 1);
    const isLeft = pitcher && pitcher.throws === 'L';
    if (isLeft) axisMin = (720 - axisMin) % 720;
    const spinAxis = formatSpinClock(axisMin);

    // 水平與垂直位移（公分）：結合球種基準與實際 breakX / breakY
    const handSign = isLeft ? -1 : 1;
    const hCm = Math.round(clamp(spec.hBase * handSign + (pitch.breakX || 0) * 24 + (r() - 0.5) * 4, -52, 52));
    const vCm = Math.round(clamp(spec.ivbBase + (pitch.breakY || 0) * 18 + (r() - 0.5) * 4, -48, 54));

    // 出手延伸（公尺）：依球速與投手個體微調（1.75–2.12 m）
    const veloU = clamp(((pt.velo || 145) - 135) / 25, 0, 1);
    const extensionM = Number(clamp(1.78 + veloU * 0.24 + (r() - 0.5) * 0.08, 1.75, 2.12).toFixed(2));
    const zone = getZoneCell(pitch.endX, pitch.endY);

    return {
      pitchName: pitch.name || '直球',
      speedKmh: pitch.speedKmh || 140,
      spinRpm,
      spinAxis,
      horizBreakCm: hCm,
      vertBreakCm: vCm,
      extensionM,
      zone,
      isEstimate: true
    };
  }

  const BBPhysics = {
    createRng,
    randNormal,
    clamp,
    STRIKE_ZONE,
    PITCH_TYPES,
    FIELDER_HOME,
    getPitchList,
    getCursorRadius,
    computePitch,
    getZoneCell,
    estimatePitchTelemetry,
    samplePitchPos,
    evaluateSwing,
    polarToField,
    resolveFielding,
    resolveSteal
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBPhysics;
  } else {
    root.BBPhysics = BBPhysics;
  }
})(typeof window !== 'undefined' ? window : globalThis);
