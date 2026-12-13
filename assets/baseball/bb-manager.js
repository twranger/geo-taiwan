/* bb-manager.js — 球隊經理養成、賽季戰績、先發輪值疲勞管理與球員訓練點數（支援瀏覽器 localStorage 與 Node 單元測試） */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'bb_manager_v1';
  const TRAIN_COST = 15;
  const TRAIN_STEP = 2;
  const MAX_BOOST_PER_STAT = 12;
  const ALLOWED_STATS = ['con', 'pwr', 'spd', 'ctrl', 'vel'];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function createManagerState(teamId = 'amis') {
    return {
      version: 1,
      teamId,
      season: 1,
      wins: 0,
      losses: 0,
      ties: 0,
      runsFor: 0,
      runsAgainst: 0,
      streak: 0, // 正數連勝、負數連敗
      tp: 30, // 初始贈送 30 訓練點數，開局就能體驗育成
      rotationIndex: 0,
      pitcherFatigue: {}, // { [pitcherId]: 0..100 }
      upgrades: {}, // { [playerId]: { con, pwr, spd, ctrl, vel } }
      history: [] // 最近 20 場戰績
    };
  }

  function loadManagerState(storage, teamId = 'amis') {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return createManagerState(teamId);
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return createManagerState(teamId);
      const parsed = JSON.parse(raw);
      return Object.assign(createManagerState(teamId), parsed || {});
    } catch (_) {
      return createManagerState(teamId);
    }
  }

  function saveManagerState(state, storage) {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store || !state) return false;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getPitcherFatigue(state, pitcherId) {
    if (!state || !state.pitcherFatigue || !pitcherId) return 0;
    return clamp(Number(state.pitcherFatigue[pitcherId]) || 0, 0, 100);
  }

  function getRecommendedStarter(state, pitchers) {
    if (!Array.isArray(pitchers) || !pitchers.length) return null;
    const n = pitchers.length;
    const baseIdx = ((state && state.rotationIndex) || 0) % n;
    // 優先從輪值順位找疲勞度 < 45% 的投手
    for (let offset = 0; offset < n; offset++) {
      const p = pitchers[(baseIdx + offset) % n];
      const id = p.id || p.name;
      if (getPitcherFatigue(state, id) < 45) {
        return { pitcher: p, index: (baseIdx + offset) % n, fatigue: getPitcherFatigue(state, id) };
      }
    }
    // 全員疲勞時挑體力最好的投手
    let bestIdx = 0;
    let bestFat = Infinity;
    pitchers.forEach((p, idx) => {
      const f = getPitcherFatigue(state, p.id || p.name);
      if (f < bestFat) { bestFat = f; bestIdx = idx; }
    });
    return { pitcher: pitchers[bestIdx], index: bestIdx, fatigue: bestFat };
  }

  function recordMatchResult(state, match) {
    if (!state || !match) return { tpEarned: 0, outcome: 'tie' };
    const myScore = Number(match.myScore) || 0;
    const oppScore = Number(match.oppScore) || 0;
    let outcome = 'tie';
    let tpEarned = 18;
    if (myScore > oppScore) {
      outcome = 'win';
      state.wins += 1;
      state.streak = state.streak >= 0 ? state.streak + 1 : 1;
      tpEarned = 30;
    } else if (myScore < oppScore) {
      outcome = 'loss';
      state.losses += 1;
      state.streak = state.streak <= 0 ? state.streak - 1 : -1;
      tpEarned = 12;
    } else {
      state.ties += 1;
      state.streak = 0;
    }
    state.runsFor += myScore;
    state.runsAgainst += oppScore;
    state.tp = (Number(state.tp) || 0) + tpEarned;

    // 休息投手恢復 35% 體力
    if (!state.pitcherFatigue) state.pitcherFatigue = {};
    for (const pid of Object.keys(state.pitcherFatigue)) {
      state.pitcherFatigue[pid] = clamp((Number(state.pitcherFatigue[pid]) || 0) - 35, 0, 100);
    }

    // 登板投手依用球數累積疲勞
    const pitches = Number(match.pitchesThrown) || 0;
    if (match.starterId && pitches > 0) {
      const prev = getPitcherFatigue(state, match.starterId);
      state.pitcherFatigue[match.starterId] = clamp(Math.round(prev + pitches * 0.85), 0, 100);
    }
    if (Array.isArray(match.pitcherUsage)) {
      for (const u of match.pitcherUsage) {
        if (!u || !u.id || !(u.pitches > 0)) continue;
        const prev = getPitcherFatigue(state, u.id);
        state.pitcherFatigue[u.id] = clamp(Math.round(prev + u.pitches * 0.85), 0, 100);
      }
    }

    state.rotationIndex = ((Number(state.rotationIndex) || 0) + 1) % Math.max(1, Number(match.rotationSize) || 5);
    state.history = Array.isArray(state.history) ? state.history : [];
    state.history.unshift({
      date: match.date || new Date().toISOString().slice(0, 10),
      opponent: match.opponentName || '對手球隊',
      myScore,
      oppScore,
      outcome,
      tpEarned
    });
    if (state.history.length > 20) state.history.length = 20;
    return { tpEarned, outcome };
  }

  function trainPlayer(state, playerId, statKey) {
    if (!state || !playerId || !ALLOWED_STATS.includes(statKey)) {
      return { ok: false, reason: 'invalid_stat' };
    }
    if ((Number(state.tp) || 0) < TRAIN_COST) {
      return { ok: false, reason: 'insufficient_tp', required: TRAIN_COST, current: Number(state.tp) || 0 };
    }
    if (!state.upgrades) state.upgrades = {};
    if (!state.upgrades[playerId]) state.upgrades[playerId] = {};
    const curBoost = Number(state.upgrades[playerId][statKey]) || 0;
    if (curBoost >= MAX_BOOST_PER_STAT) {
      return { ok: false, reason: 'max_reached', boost: curBoost };
    }
    const nextBoost = Math.min(MAX_BOOST_PER_STAT, curBoost + TRAIN_STEP);
    state.upgrades[playerId][statKey] = nextBoost;
    state.tp -= TRAIN_COST;
    return { ok: true, playerId, statKey, boost: nextBoost, remainingTp: state.tp };
  }

  function applyManagerUpgrades(roster, state) {
    if (!Array.isArray(roster) || !state || !state.upgrades) return roster;
    return roster.map((p) => {
      const id = p.id || p.name;
      const up = state.upgrades[id];
      if (!up) return p;
      const copy = Object.assign({}, p);
      if (up.con) copy.contact = clamp((copy.contact || 65) + up.con, 30, 99);
      if (up.pwr) copy.power = clamp((copy.power || 65) + up.pwr, 30, 99);
      if (up.spd) copy.speed = clamp((copy.speed || 65) + up.spd, 30, 99);
      if (up.ctrl) copy.control = clamp((copy.control || 68) + up.ctrl, 30, 99);
      if (up.vel) copy.velocity = clamp((copy.velocity || 140) + Math.round(up.vel * 0.5), 118, 165);
      return copy;
    });
  }

  function getWinPct(state) {
    if (!state) return '.000';
    const dec = (state.wins || 0) + (state.losses || 0);
    if (dec <= 0) return '.000';
    const pct = state.wins / dec;
    return pct >= 1 ? '1.000' : pct.toFixed(3).replace(/^0/, '');
  }

  const api = {
    STORAGE_KEY,
    TRAIN_COST,
    TRAIN_STEP,
    MAX_BOOST_PER_STAT,
    ALLOWED_STATS,
    createManagerState,
    loadManagerState,
    saveManagerState,
    getPitcherFatigue,
    getRecommendedStarter,
    recordMatchResult,
    trainPlayer,
    applyManagerUpgrades,
    getWinPct
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.BBManager = api;
})(typeof window !== 'undefined' ? window : globalThis);
