/* bb-cpbl-cal.js — CPBL 公開數據（2024–2025 聯盟基準 / rebas.tw）配球與打席校準模組 */
(function (root) {
  'use strict';

  // 參考基準目標常數（以 CPBL 2024–2025 聯盟均值為調校參考，非逐球原始資料集）
  const PITCH_NAME_TO_CODE = {
    '直球': 'FF', '四縫線速球': 'FF', '速球': 'FF',
    '二縫線速球': 'FT', '伸卡球': 'SI', '卡特球': 'FC', '切球': 'FC',
    '滑球': 'SL', '橫掃滑球': 'SW', '曲球': 'CU', '彈指曲球': 'KC',
    '變速球': 'CH', '指叉球': 'FO', '快速指叉球': 'FS', '螺旋球': 'SC'
  };

  function resolvePitchCode(pitch) {
    if (!pitch) return '';
    const explicit = String(pitch.code || pitch.type || '').trim().toUpperCase();
    if (explicit && /^[A-Z]{2,4}$/.test(explicit)) return explicit;
    const name = String(pitch.name || pitch.label || '').trim();
    return PITCH_NAME_TO_CODE[name] || '';
  }

  const BENCHMARKS = {
    source: 'CPBL 2024–2025 參考目標常數（非逐球驗證資料集）',
    verifiedPrimarySource: false,
    avg: 0.268,
    obp: 0.336,
    slg: 0.382,
    ops: 0.718,
    kPct: 0.158,
    bbPct: 0.078,
    sbPct: 0.735,
    fastballRate: 0.51,
    firstPitchStrikeRate: 0.60,
    twoStrikeBreakingRate: 0.69
  };

  let enabled = true;

  function isEnabled() {
    return enabled;
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    return enabled;
  }

  // 依 CPBL 球數與得點圈情境回傳變化球比例與球種權重加成
  function getBreakingProb(game) {
    if (!enabled || !game) return null;
    const b = game.balls || 0;
    const s = game.strikes || 0;
    const risp = Boolean(game.bases && (game.bases[1] || game.bases[2]));

    // 3 壞球或 2-0 落後球數：中職投手大幅回歸速球搶好球
    if (b === 3 && s < 2) return 0.22;
    if (b === 2 && s === 0) return 0.28;
    // 0-2 / 1-2 球數領先：中職高比例使用指叉球／滑球／變速球吊球三振
    if (s === 2 && b <= 1) return risp ? 0.72 : 0.69;
    if (s === 2 && b >= 2) return 0.58;
    // 0-0 初球：約 56% 速球搶第一顆好球，得點圈略增變化球
    if (b === 0 && s === 0) return risp ? 0.48 : 0.43;
    return risp ? 0.54 : 0.49;
  }

  // 依球種代碼給予 CPBL 兩好球決勝球權重（指叉/滑球/變速在中職兩好球使用率最高）
  function pitchWeight(pitch, game) {
    const base = (pitch && pitch.level) || 2;
    if (!enabled || !game || !pitch) return base;
    const code = resolvePitchCode(pitch);
    const s = game.strikes || 0;
    if (s === 2) {
      if (code === 'FO' || code === 'FS' || code === 'SL' || code === 'SW') return base * 1.45;
      if (code === 'CH' || code === 'CU') return base * 1.22;
    }
    return base;
  }

  // 取得 CPBL 情境微調（得點圈或兩好球時壓低外角引誘球）
  function adjustAim(game, aimX, aimY, rng) {
    if (!enabled || !game) return { aimX, aimY };
    const risp = Boolean(game.bases && (game.bases[1] || game.bases[2]));
    const s = game.strikes || 0;
    let nx = aimX;
    let ny = aimY;
    // 兩好球且得點圈：略微壓低進壘點避免失投紅中
    if (s === 2 && risp) {
      ny -= 0.12 + rng() * 0.10;
    }
    // 0-0 初球：略微往好球帶邊角修正，貼近 CPBL ~60% 初球好球率
    if (game.balls === 0 && s === 0) {
      nx *= 0.92;
      ny *= 0.92;
    }
    return { aimX: nx, aimY: ny };
  }

  // 計算當場比賽數據與 CPBL 聯盟基準對照
  function compareGameStats(game) {
    if (!game || !game.teams) return null;
    let ab = 0, h = 0, bb = 0, hbp = 0, sf = 0, tb = 0, so = 0;
    ['away', 'home'].forEach((k) => {
      const t = game.teams[k];
      if (!t || !t.batterStats) return;
      t.batterStats.forEach((bs) => {
        ab += bs.ab || 0;
        h += bs.h || 0;
        bb += bs.bb || 0;
        hbp += bs.hbp || 0;
        sf += bs.sf || 0;
        so += bs.so || 0;
        const d2 = bs.doubles || 0, d3 = bs.triples || 0, hr = bs.hr || 0;
        const singles = Math.max(0, (bs.h || 0) - d2 - d3 - hr);
        tb += singles + d2 * 2 + d3 * 3 + hr * 4;
      });
    });
    const pa = ab + bb + hbp + sf;
    return {
      enabled,
      benchmark: BENCHMARKS,
      live: {
        pa,
        avg: ab > 0 ? h / ab : 0,
        obp: pa > 0 ? (h + bb + hbp) / pa : 0,
        slg: ab > 0 ? tb / ab : 0,
        kPct: pa > 0 ? so / pa : 0,
        bbPct: pa > 0 ? bb / pa : 0
      }
    };
  }

  const BBCpblCal = {
    BENCHMARKS,
    isEnabled,
    setEnabled,
    getBreakingProb,
    PITCH_NAME_TO_CODE,
    resolvePitchCode,
    pitchWeight,
    adjustAim,
    compareGameStats
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBCpblCal;
  } else {
    root.BBCpblCal = BBCpblCal;
  }
})(typeof window !== 'undefined' ? window : globalThis);
