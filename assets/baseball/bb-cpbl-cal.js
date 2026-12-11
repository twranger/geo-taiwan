/* bb-cpbl-cal.js — 中職風格的配球與打席校準模組（聯盟平均數字見 BENCHMARKS 的說明） */
(function (root) {
  'use strict';

  // 基準常數（只用來顯示和比對，不直接影響比賽）。
  // 打擊率、上壘率、長打率是 2024 中職整季聯盟平均（PTT Baseball 版〈2024中職wRC+（整季）〉文中的「聯盟平均」，2026-12-11 查證）。
  // 其餘比例與下面依球數調整的配球權重，是 neon 依經驗設定的估計值，沒有逐項查證。
  const BENCHMARKS = {
    source: '2024 中職整季聯盟平均（打擊率、上壘率、長打率）；其餘為估計值',
    avg: 0.264,
    obp: 0.330,
    slg: 0.362,
    ops: 0.692,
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
    const code = String(pitch.code || pitch.type || '').toUpperCase();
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
