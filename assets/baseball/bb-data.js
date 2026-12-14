/* bb-data.js — 讀取資料、陣容銜接（geo03.v9.lineup）、能力分級與特殊能力標記
   特殊能力門檻（完全依原頁公開成績，不編造事蹟）：
   - 野手：
     1. 「重砲」：生涯全壘打 >= 100，或長打 >= 85
     2. 「千安名將」：生涯安打 >= 1000
     3. 「盜壘高手」：跑速 >= 82（或生涯盜壘 >= 80）
     4. 「守備高手」：金手套 >= 3 座，或守備 >= 85
     5. 「強肩」：臂力 >= 85
     6. 「巧打名家」：巧打 >= 85
     7. 「二刀流」：id === 'x48'（陽耀勳）
   - 投手：
     1. 「火球男」：最快球速 >= 153 km/h
     2. 「奪三振王」：三振 >= 85
     3. 「控球大師」：控球 >= 85
     4. 「鐵人續航」：體力 >= 85
     5. 「守備高手」：金手套 >= 2 座，或守備 >= 88
   每位球員最多顯示 3 個特殊能力標籤（純文字，無 emoji）。
*/
(function (root) {
  'use strict';

  const DEFAULT_AMIS_PRESET_NAMES = {
    P: '陳義信', C: '高宇杰', '1B': '王光輝', '2B': '黃忠義', '3B': '王威晨',
    SS: '王勝偉', LF: '蘇智傑', CF: '陽岱鋼', RF: '張正偉', DH: '林智勝'
  };

  const POS_SLOTS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
  const BATTER_SLOTS = ['CF', '2B', 'RF', 'DH', '1B', 'LF', '3B', 'SS', 'C'];

  const DEFAULT_PITCHES = { '滑球': 2, '變速球': 2 };

  // Okabe-Ito 色弱友善等級配色，文字與底色對比皆 >= 4.5:1
  const GRADE_META = {
    S: { letter: 'S', bg: '#9b2c1a', fg: '#ffffff', label: '頂尖' },
    A: { letter: 'A', bg: '#b84a00', fg: '#ffffff', label: '極佳' },
    B: { letter: 'B', bg: '#d48800', fg: '#141a1d', label: '優秀' },
    C: { letter: 'C', bg: '#007a5a', fg: '#ffffff', label: '良好' },
    D: { letter: 'D', bg: '#006299', fg: '#ffffff', label: '中上' },
    E: { letter: 'E', bg: '#4e5d66', fg: '#ffffff', label: '普通' },
    F: { letter: 'F', bg: '#6c757d', fg: '#ffffff', label: '待加強' },
    G: { letter: 'G', bg: '#3e454a', fg: '#ffffff', label: '基礎' }
  };

  function getGrade(v) {
    if (v == null || Number.isNaN(v)) return 'D';
    if (v >= 90) return 'S';
    if (v >= 80) return 'A';
    if (v >= 70) return 'B';
    if (v >= 60) return 'C';
    if (v >= 50) return 'D';
    if (v >= 40) return 'E';
    if (v >= 20) return 'F';
    return 'G';
  }

  function getGradeMeta(v) {
    return GRADE_META[getGrade(v)] || GRADE_META.D;
  }

  function parseMetric(txt, re) {
    const m = String(txt || '').match(re);
    return m ? Number(m[1].replace(/,/g, '')) : null;
  }

  function extractSpecials(rating, raw) {
    const tags = [];
    const p = raw || {};
    const blob = `${p.offenseSummary || ''} ${p.offenseDetail || ''}`;
    if (rating.id === 'x48') tags.push('二刀流');

    if (rating.pitching && !rating.batting) {
      const pt = rating.pitching;
      if ((pt['最快球速'] || 0) >= 153) tags.push('火球男');
      if ((pt['三振'] || 0) >= 85) tags.push('奪三振王');
      if ((pt['控球'] || 0) >= 85) tags.push('控球大師');
      if ((pt['體力'] || 0) >= 85) tags.push('鐵人續航');
      if ((p.ggCount || 0) >= 2 || (pt['守備'] || 0) >= 88) tags.push('守備高手');
    } else if (rating.batting) {
      const bt = rating.batting;
      const sb = parseMetric(blob, /([\d,]+)\s*盜/) || 0;
      if ((p.hr || 0) >= 100 || (bt['長打'] || 0) >= 85) tags.push('重砲');
      if ((p.hits || 0) >= 1000) tags.push('千安名將');
      if ((bt['巧打'] || 0) >= 85) tags.push('巧打名家');
      if ((bt['跑速'] || 0) >= 82 || sb >= 80) tags.push('盜壘高手');
      if ((p.ggCount || 0) >= 3 || (bt['守備'] || 0) >= 85) tags.push('守備高手');
      if ((bt['臂力'] || 0) >= 85) tags.push('強肩');
    }
    return tags.slice(0, 3);
  }

  function shortSummary(raw) {
    const s = String((raw && raw.offenseSummary) || '').trim();
    if (!s) return '依公開生涯成績換算能力值';
    return s.length > 54 ? s.slice(0, 53) + '…' : s;
  }

  function assignJerseyNumber(id, index) {
    let h = 0;
    const str = String(id || index);
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 99;
    return (h % 98) + 1;
  }

  function normalizePlayer(rating, raw, idx) {
    const isPitcher = Boolean(rating.pitching && !rating.batting);
    const batting = rating.batting
      ? {
          traj: rating.batting['彈道'] || 2,
          con: rating.batting['巧打'] || 60,
          pow: rating.batting['長打'] || 60,
          spd: rating.batting['跑速'] || 60,
          arm: rating.batting['臂力'] || 60,
          def: rating.batting['守備'] || 60,
          fld: rating.batting['接球'] || 60
        }
      : { traj: 1, con: 35, pow: 30, spd: 45, arm: 65, def: 65, fld: 65 };

    const pitchesObj = rating.pitches && Object.keys(rating.pitches).length > 0
      ? rating.pitches
      : DEFAULT_PITCHES;

    const pitching = rating.pitching
      ? {
          velo: rating.pitching['最快球速'] || 142,
          ctl: rating.pitching['控球'] || 65,
          sta: rating.pitching['體力'] || 65,
          def: rating.pitching['守備'] || 65,
          k: rating.pitching['三振'] || 65,
          pitches: Object.assign({}, pitchesObj)
        }
      : null;

    return {
      id: rating.id,
      name: rating.name,
      team: rating.team,
      pos: rating.pos || (raw && raw.primaryPos) || 'DH',
      positions: rating.positions || (raw && raw.positions) || [rating.pos || 'DH'],
      ovr: rating.ovr || 70,
      throws: (raw && raw.throws) || rating.throws || 'R',
      bats: (raw && raw.bats) || rating.bats || 'R',
      armSlot: (raw && raw.armSlot) || rating.armSlot || 'three_quarter',
      armSlotLabel: (raw && raw.armSlotLabel) || ({ overhand: '高壓', three_quarter: '四分之三', sidearm: '側投', submarine: '下勾' }[(raw && raw.armSlot) || rating.armSlot] || '四分之三'),
      isPitcher,
      batting,
      pitching,
      number: assignJerseyNumber(rating.id, idx),
      specials: extractSpecials(rating, raw),
      summary: shortSummary(raw),
      sourceUrl: (raw && raw.sourceUrl) || '',
      wiki: (raw && raw.wiki) || '',
      isAmis: rating.team === 'amis'
    };
  }

  function buildDatabase(rawBundle) {
    const amisRaw = rawBundle.amisPlayers || [];
    const oppRaw = rawBundle.opponentPlayers || [];
    const ratings = rawBundle.gameRatings || [];
    const opponents = rawBundle.opponents || {};

    const rawById = new Map();
    amisRaw.forEach(p => rawById.set(p.id, p));
    oppRaw.forEach(p => { if (!rawById.has(p.id)) rawById.set(p.id, p); });

    const playersById = new Map();
    const allPlayers = [];
    ratings.forEach((r, idx) => {
      const norm = normalizePlayer(r, rawById.get(r.id), idx);
      playersById.set(norm.id, norm);
      allPlayers.push(norm);
    });

    const amisPlayers = allPlayers.filter(p => p.isAmis);
    return { playersById, allPlayers, amisPlayers, opponents, rawById };
  }

  function loadSavedAmisLineup(db) {
    let saved = null;
    try {
      const txt = root.localStorage && root.localStorage.getItem('geo03.v9.lineup');
      if (txt) saved = JSON.parse(txt);
    } catch (e) {
      saved = null;
    }

    const slots = {};
    const used = new Set();

    if (saved && typeof saved === 'object') {
      for (const pos of POS_SLOTS) {
        const id = saved[pos];
        const p = id && db.playersById.get(id);
        if (p && !used.has(p.id)) {
          slots[pos] = p;
          used.add(p.id);
        }
      }
    }

    // 讀不到或有缺格時，用 geo03.html presets.def 補齊
    for (const pos of POS_SLOTS) {
      if (slots[pos]) continue;
      const targetName = DEFAULT_AMIS_PRESET_NAMES[pos];
      let p = db.amisPlayers.find(x => x.name === targetName && !used.has(x.id));
      if (!p) {
        p = db.amisPlayers.find(x => (pos === 'P' ? x.pitching : x.positions.includes(pos)) && !used.has(x.id));
      }
      if (!p) {
        p = db.amisPlayers.find(x => !used.has(x.id));
      }
      if (p) {
        slots[pos] = p;
        used.add(p.id);
      }
    }

    // 依打擊特性自動排成 1–9 棒（可玩性佳：快腿開路、強棒中心）
    const batters = BATTER_SLOTS.map(pos => ({ pos, player: slots[pos] })).filter(x => x.player);
    // 投手群：先發 + 4 位高 OVR 阿美族後援投手
    const starter = slots.P;
    const bullpen = db.amisPlayers
      .filter(p => p.pitching && p.id !== starter.id)
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 4);

    // 板凳野手（9 局代打用）
    const bench = db.amisPlayers
      .filter(p => !p.isPitcher && !used.has(p.id))
      .sort((a, b) => b.ovr - a.ovr);

    return {
      key: 'amis',
      name: '阿美族夢幻隊',
      shortName: '阿美族',
      jerseyBg: '#132f57',
      jerseyFg: '#ffffff',
      jerseyAccent: '#d63b30',
      lineup: batters,
      pitchers: [starter, ...bullpen],
      bench,
      usedSavedLineup: Boolean(saved && Object.keys(saved).length >= 9)
    };
  }

  function buildOpponentTeam(db, oppKey, excludeTeam) {
    const meta = db.opponents[oppKey] || db.opponents.p12;
    const shortName = meta.shortName || meta.title.slice(0, 5);
    const excludeIds = new Set();
    if (excludeTeam) {
      (excludeTeam.lineup || []).forEach(sl => sl && sl.player && excludeIds.add(sl.player.id));
      (excludeTeam.pitchers || []).forEach(pt => pt && excludeIds.add(pt.id));
    }

    const lineup = [];
    const used = new Set();
    const substitutions = [];

    const reservePool = (meta.reserves || [])
      .map(id => db.playersById.get(id))
      .filter(Boolean);
    const pitcherReservePool = (meta.pitcherReserves || [])
      .map(id => db.playersById.get(id))
      .filter(p => p && p.pitching);

    const pickBatterReserve = (pos) => {
      let c = reservePool.find(r => !used.has(r.id) && !excludeIds.has(r.id) && (r.positions || []).includes(pos));
      if (!c) c = reservePool.find(r => !used.has(r.id) && !excludeIds.has(r.id));
      if (!c) c = db.allPlayers.find(r => !r.isAmis && !r.isPitcher && !used.has(r.id) && !excludeIds.has(r.id));
      return c || null;
    };

    const pickPitcherReserve = () => {
      let c = pitcherReservePool.find(r => !used.has(r.id) && !excludeIds.has(r.id));
      if (!c) c = db.allPlayers.find(r => !r.isAmis && r.pitching && !used.has(r.id) && !excludeIds.has(r.id));
      return c || null;
    };

    const lineupSpec = meta.lineup || meta.roster.filter(r => r.pos !== 'P');
    for (const entry of lineupSpec) {
      let p = entry.id ? db.playersById.get(entry.id) : null;
      if (!p) p = db.allPlayers.find(x => x.name === entry.name);
      if (!p) continue;
      if (excludeIds.has(p.id)) {
        const sub = pickBatterReserve(entry.pos);
        if (sub) {
          substitutions.push({
            outName: p.name,
            inName: sub.name,
            pos: entry.pos,
            text: `${p.name} 在夢幻隊，${shortName}改由 ${sub.name} 先發`
          });
          p = sub;
        }
      }
      lineup.push({ pos: entry.pos, player: p });
      used.add(p.id);
    }

    const pitchers = [];
    const pitchSpec = meta.pitchers || meta.roster.filter(r => r.pos === 'P');
    for (const entry of pitchSpec) {
      let p = entry.id ? db.playersById.get(entry.id) : null;
      if (!p) p = db.allPlayers.find(x => x.name === entry.name);
      if (!p || !p.pitching) continue;
      if (excludeIds.has(p.id)) {
        const sub = pickPitcherReserve();
        if (sub) {
          substitutions.push({
            outName: p.name,
            inName: sub.name,
            pos: 'P',
            text: `${p.name} 在夢幻隊，${shortName}改由 ${sub.name} 登板`
          });
          p = sub;
        }
      }
      pitchers.push(p);
      used.add(p.id);
    }

    const teamColors = {
      p12:        { bg: '#0c4ea2', fg: '#ffffff', accent: '#e0352b' },
      cpbl_champ: { bg: '#e6b800', fg: '#141a1d', accent: '#12263a' },
      asia_stars: { bg: '#a81d25', fg: '#ffffff', accent: '#f0ece1' },
      wbc_japan: { bg: '#0c2340', fg: '#ffffff', accent: '#c8102e' },
      all_taiwan: { bg: '#166652', fg: '#ffffff', accent: '#e69f00' }
    };
    const col = teamColors[oppKey] || teamColors.p12;

    return {
      key: oppKey,
      name: meta.title,
      shortName,
      sub: meta.sub || '',
      source: meta.source || '',
      jerseyBg: col.bg,
      jerseyFg: col.fg,
      jerseyAccent: col.accent,
      lineup: lineup.slice(0, 9),
      pitchers,
      bench: [],
      substitutions
    };
  }

  function getTeamStars(db, oppKey) {
    const t = buildOpponentTeam(db, oppKey);
    const pool = [...t.lineup.map(s => s.player), ...t.pitchers.slice(0, 2)];
    const unique = [];
    const seen = new Set();
    for (const p of pool.sort((a, b) => b.ovr - a.ovr)) {
      if (!seen.has(p.id)) { seen.add(p.id); unique.push(p.name); }
      if (unique.length >= 3) break;
    }
    return unique;
  }

  async function fetchAllData(basePath) {
    if (root.__BB_INLINE_DATA__) {
      return buildDatabase(root.__BB_INLINE_DATA__);
    }
    const base = basePath || 'data';
    const [amisPlayers, opponentPlayers, opponents, gameRatings] = await Promise.all([
      fetch(`${base}/amis-players.json`).then(r => r.json()),
      fetch(`${base}/opponent-players.json`).then(r => r.json()),
      fetch(`${base}/opponents.json`).then(r => r.json()),
      fetch(`${base}/game-ratings.json`).then(r => r.json())
    ]);
    return buildDatabase({ amisPlayers, opponentPlayers, opponents, gameRatings });
  }

  const BBData = {
    GRADE_META,
    getGrade,
    getGradeMeta,
    extractSpecials,
    buildDatabase,
    loadSavedAmisLineup,
    buildOpponentTeam,
    getTeamStars,
    fetchAllData
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBData;
  } else {
    root.BBData = BBData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
