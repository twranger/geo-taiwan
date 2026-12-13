/* bb-render-hud.js — 電視轉播浮動計分板（逐局比分、>=56px 壘包、>=24px BSO 燈號）、精簡投打迷你卡、下三分之一結果字幕、開場陣容與結算 MVP */
(function (root) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }


  function renderPortraitHtml(player, team, role, cls) {
    const url = (root.BBPortraits && player) ? root.BBPortraits.getUrl(player, team, role) : '';
    const bg = (team && team.jerseyBg) || '#132f57';
    const acc = (team && (team.jerseyAccent || team.jerseyTrim)) || '#d63b30';
    if (url) {
      return `<img referrerpolicy="no-referrer" class="bb-portrait ${cls || ''}" src="${url}" alt="" style="border-color:${acc}">`;
    }
    const num = player && player.number != null ? `#${player.number}` : '';
    return `<span class="bb-portrait bb-portrait-fallback ${cls || ''}" style="background:${bg};border-color:${acc}">${esc(num)}</span>`;
  }

  function gradeBadge(v) {
    const m = root.BBData.getGradeMeta(v);
    return `<span class="bb-grade" style="background:${m.bg};color:${m.fg}">${m.letter}</span>`;
  }

  function renderLightDots(count, max, cls, symbol) {
    let out = '';
    for (let i = 0; i < max; i++) {
      const on = i < count;
      out += `<span class="bb-bso-dot ${cls} ${on ? 'is-on' : ''}" aria-hidden="true">${on ? symbol : ''}</span>`;
    }
    return out;
  }

  let _prevBases = [false, false, false];

  // 頂部電視轉播計分板（含逐局比分、>=22px 壘包燈、>=24px B/S/O 燈號）
  function renderScoreboard(el, game) {
    if (!el || !game) return;
    const away = game.teams.away;
    const home = game.teams.home;
    const cols = Math.max(game.totalInnings, game.inningScores.away.length, game.inningScores.home.length);
    const showCols = Math.min(cols, 9);
    const startIdx = Math.max(0, cols - showCols);

    let thInns = '';
    let tdAway = '';
    let tdHome = '';
    for (let i = startIdx; i < startIdx + showCols; i++) {
      const curCls = (i + 1 === game.inning) ? 'is-cur' : '';
      thInns += `<th class="${curCls}">${i + 1}</th>`;
      const aVal = game.inningScores.away[i];
      const hVal = game.inningScores.home[i];
      tdAway += `<td class="${curCls}">${aVal != null ? aVal : ''}</td>`;
      tdHome += `<td class="${curCls}">${hVal != null ? hVal : ''}</td>`;
    }

    const curB = [Boolean(game.bases[0]), Boolean(game.bases[1]), Boolean(game.bases[2])];
    const f0 = curB[0] !== _prevBases[0] ? ' is-flash' : '';
    const f1 = curB[1] !== _prevBases[1] ? ' is-flash' : '';
    const f2 = curB[2] !== _prevBases[2] ? ' is-flash' : '';
    _prevBases = curB;
    const b1 = (curB[0] ? 'is-on' : '') + f0;
    const b2 = (curB[1] ? 'is-on' : '') + f1;
    const b3 = (curB[2] ? 'is-on' : '') + f2;
    const halfArrow = game.half === 'top' ? '▲' : '▼';
    const halfText = `${game.inning}局${game.half === 'top' ? '上' : '下'}`;

    el.innerHTML = `
      <div class="bb-sb-linescore">
        <table class="bb-ls-table" aria-label="逐局比分">
          <thead>
            <tr>
              <th class="bb-ls-team">球隊</th>
              ${thInns}
              <th class="bb-ls-r">R</th>
              <th>H</th>
              <th>E</th>
            </tr>
          </thead>
          <tbody>
            <tr class="${game.half === 'top' ? 'is-batting' : ''}">
              <td class="bb-ls-team"><span class="bb-team-swatch" style="background:${away.jerseyBg};border-color:${away.jerseyAccent}"></span>${esc(away.shortName)}</td>
              ${tdAway}
              <td class="bb-ls-r">${away.score}</td>
              <td>${away.hits}</td>
              <td>${away.errors}</td>
            </tr>
            <tr class="${game.half === 'bottom' ? 'is-batting' : ''}">
              <td class="bb-ls-team"><span class="bb-team-swatch" style="background:${home.jerseyBg};border-color:${home.jerseyAccent}"></span>${esc(home.shortName)}</td>
              ${tdHome}
              <td class="bb-ls-r">${home.score}</td>
              <td>${home.hits}</td>
              <td>${home.errors}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="bb-sb-status">
        <div class="bb-sb-inn" aria-label="目前局數"><span class="bb-inn-arrow">${halfArrow}</span> ${halfText}</div>
        <div class="bb-sb-diamond" aria-label="壘包狀態：一壘${game.bases[0] ? '有人' : '無人'}、二壘${game.bases[1] ? '有人' : '無人'}、三壘${game.bases[2] ? '有人' : '無人'}">
          <svg viewBox="0 0 92 92" width="84" height="84" role="img" aria-hidden="true">
            <polygon points="46,14 78,46 46,78 14,46" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="2.2"/>
            <rect x="34" y="6" width="24" height="24" rx="2" transform="rotate(45 46 18)" class="bb-base-sq ${b2}"/>
            <rect x="62" y="34" width="24" height="24" rx="2" transform="rotate(45 74 46)" class="bb-base-sq ${b1}"/>
            <rect x="6" y="34" width="24" height="24" rx="2" transform="rotate(45 18 46)" class="bb-base-sq ${b3}"/>
            <polygon points="46,68 54,74 51,82 41,82 38,74" fill="rgba(255,255,255,0.8)"/>
          </svg>
        </div>
        <div class="bb-sb-bso" aria-label="球數 ${game.balls}壞 ${game.strikes}好 ${game.outs}出局">
          <div class="bb-bso-row"><span class="bb-bso-lbl">B</span>${renderLightDots(game.balls, 3, 'is-ball', 'B')}</div>
          <div class="bb-bso-row"><span class="bb-bso-lbl">S</span>${renderLightDots(game.strikes, 2, 'is-strike', 'S')}</div>
          <div class="bb-bso-row"><span class="bb-bso-lbl">O</span>${renderLightDots(game.outs, 2, 'is-out', 'O')}</div>
        </div>
      </div>
    `;
  }

  // 左下角打者精簡迷你卡（點擊展開完整 7 項能力與生涯簡介）
  function renderBatterCard(el, game, expanded) {
    if (!el || !game) return;
    const Engine = root.BBEngine;
    const off = Engine.getOffense(game);
    const slot = Engine.getCurrentBatter(game);
    const b = slot.player;
    const orderNum = (off.batterIdx % off.lineup.length) + 1;
    const st = off.batterStats.find(x => x.id === b.id) || { ab: 0, h: 0, hr: 0 };
    const bt = b.batting;
    const hand = b.bats === 'L' ? '左打' : b.bats === 'S' ? '左右開弓' : '右打';

    let detailHtml = '';
    if (expanded) {
      const specs = (b.specials || []).map(t => `<span class="bb-spec-tag">${esc(t)}</span>`).join('');
      detailHtml = `
        <div class="bb-mini-popover" role="region" aria-label="打者完整能力">
          <div class="bb-pop-grid">
            <span>彈道 <strong>${bt.traj}</strong></span>
            <span>巧打 ${gradeBadge(bt.con)} <strong>${bt.con}</strong></span>
            <span>長打 ${gradeBadge(bt.pow)} <strong>${bt.pow}</strong></span>
            <span>跑速 ${gradeBadge(bt.spd)} <strong>${bt.spd}</strong></span>
            <span>臂力 ${gradeBadge(bt.arm)} <strong>${bt.arm}</strong></span>
            <span>守備 ${gradeBadge(bt.def)} <strong>${bt.def}</strong></span>
            <span>接球 ${gradeBadge(bt.fld)} <strong>${bt.fld}</strong></span>
          </div>
          ${specs ? `<div class="bb-pop-specs">${specs}</div>` : ''}
          <div class="bb-pop-sum">${esc(b.summary)}</div>
        </div>
      `;
    }

    el.innerHTML = `
      ${detailHtml}
      <button type="button" class="bb-mini-btn bb-mini-with-portrait" data-toggle-batter aria-expanded="${expanded ? 'true' : 'false'}">
        ${renderPortraitHtml(b, off, 'batter', 'bb-portrait-card')}
        <div class="bb-mini-body">
          <div class="bb-mini-head">
            <span class="bb-mini-num" style="background:${off.jerseyBg};color:${off.jerseyFg};border-color:${off.jerseyAccent}">#${b.number}</span>
            <span class="bb-mini-name">${esc(b.name)}</span>
            <span class="bb-mini-sub">第${orderNum}棒・${slot.pos}・${hand}・今日 ${st.ab}-${st.h}${st.hr ? `(${st.hr}轟)` : ''}</span>
          </div>
          <div class="bb-mini-stats">
            <span>巧打 ${gradeBadge(bt.con)}<b>${bt.con}</b></span>
            <span>長打 ${gradeBadge(bt.pow)}<b>${bt.pow}</b></span>
            <span>跑速 ${gradeBadge(bt.spd)}<b>${bt.spd}</b></span>
            <span class="bb-mini-more">${expanded ? '收合' : '詳情'}</span>
          </div>
        </div>
      </button>
    `;
  }

  // 右下角投手精簡迷你卡（球速、體力條、球種選擇／顯示）
  function renderPitcherCard(el, game, selectedPitchName, isPlayerPitching) {
    if (!el || !game) return;
    const Engine = root.BBEngine;
    const Phys = root.BBPhysics;
    const def = Engine.getDefense(game);
    const p = Engine.getCurrentPitcher(game);
    const ps = Engine.getCurrentPitcherStat(game);
    const ratio = Engine.getPitcherStaminaRatio(game);
    const pct = Math.round(ratio * 100);
    const staCls = ratio < 0.30 ? 'is-low' : ratio < 0.60 ? 'is-mid' : 'is-ok';
    const hand = p.throws === 'L' ? '左投' : '右投';
    const list = Phys.getPitchList(p);

    const chips = list.map((it, idx) => {
      const active = it.name === selectedPitchName ? 'is-active' : '';
      const lvl = it.level ? ` Lv${it.level}` : '';
      if (isPlayerPitching) {
        return `<button type="button" class="bb-pitch-chip ${active}" data-pitch-idx="${idx}" aria-pressed="${active ? 'true' : 'false'}"><span class="bb-chip-key">${idx + 1}</span>${esc(it.name)}<small>${lvl.trim()}</small></button>`;
      }
      return `<span class="bb-pitch-tag">${esc(it.name)}${lvl}</span>`;
    }).join('');

    el.innerHTML = `
      <div class="bb-mini-with-portrait">
        ${renderPortraitHtml(p, def, 'pitcher', 'bb-portrait-card')}
        <div class="bb-mini-body">
          <div class="bb-mini-head">
            <span class="bb-mini-num" style="background:${def.jerseyBg};color:${def.jerseyFg};border-color:${def.jerseyAccent}">#${p.number}</span>
            <span class="bb-mini-name">${esc(p.name)}</span>
            <span class="bb-mini-sub">${hand}（${esc(p.armSlotLabel || "四分之三")}）・極速 ${p.pitching.velo} km/h・${ps.pitches} 球</span>
            <button type="button" class="bb-pitch-guide-btn" data-open-pitch-guide>球種說明</button>
          </div>
          <div class="bb-sta-row">
            <span class="bb-sta-lbl">體力 ${pct}%</span>
            <div class="bb-sta-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
              <div class="bb-sta-fill ${staCls}" style="width:${pct}%"></div>
            </div>
          </div>
        </div>
      </div>
      ${isPlayerPitching ? '' : `<div class="bb-pitch-chips">${chips}</div>`}
    `;
    const chipBox = root.document && root.document.getElementById('bbPitchChips');
    if (chipBox) {
      const html = isPlayerPitching ? chips : '';
      if (chipBox.innerHTML !== html) chipBox.innerHTML = html;
    }
  }

  // 下三分之一電視轉播結果字幕條（無螢幕中央彈窗）
  function renderChyron(el, badge, text, sub, tone) {
    if (!el) return;
    if (!text) {
      el.classList.remove('is-show');
      return;
    }
    el.className = `bb-chyron is-show tone-${tone || 'info'}`;
    el.innerHTML = `
      <span class="bb-chyron-badge">${esc(badge || '播報')}</span>
      <span class="bb-chyron-main">${esc(text)}</span>
      ${sub ? `<span class="bb-chyron-sub">${esc(sub)}</span>` : ''}
    `;
  }

  // 3 秒可跳過開場電視轉播陣容對照（含重複球員自動替補公告）
  function renderIntroOverlay(el, game) {
    if (!el || !game) return;
    const away = game.teams.away;
    const home = game.teams.home;
    const subs = (away.substitutions || []).concat(home.substitutions || []);

    const makeRows = (team) => team.lineup.map((sl, i) => `
      <li><span class="bb-intro-ord">${i + 1}</span><span class="bb-intro-pos">${sl.pos}</span><span class="bb-intro-nm">${esc(sl.player.name)}</span><span class="bb-intro-ovr">OVR ${sl.player.ovr}</span></li>
    `).join('');

    const subHtml = subs.length
      ? `<div class="bb-intro-subs"><strong>先發替補公告：</strong>${subs.map(s => `<span>${esc(s.text)}</span>`).join('；')}</div>`
      : '';

    el.innerHTML = `
      <div class="bb-intro-panel">
        <div class="bb-intro-top">
          <span class="bb-intro-tag">LIVE・花蓮棒球場・${game.totalInnings} 局賽</span>
          <h2>${esc(away.name)} <span class="bb-vs">VS</span> ${esc(home.name)}</h2>
          <p class="bb-intro-sp">先發投手：${esc(away.pitchers[0].name)}（${away.pitchers[0].pitching.velo} km/h）對決 ${esc(home.pitchers[0].name)}（${home.pitchers[0].pitching.velo} km/h）</p>
        </div>
        ${subHtml}
        <div class="bb-intro-cols">
          <div class="bb-intro-col">
            <h3 style="border-left:6px solid ${away.jerseyBg}">${esc(away.name)}（先攻）</h3>
            <ol>${makeRows(away)}</ol>
          </div>
          <div class="bb-intro-col">
            <h3 style="border-left:6px solid ${home.jerseyBg}">${esc(home.name)}（後攻）</h3>
            <ol>${makeRows(home)}</ol>
          </div>
        </div>
        <div class="bb-intro-foot">
          <button type="button" class="bb-btn-primary" id="bbSkipIntroBtn">立即開打（空白鍵／Enter 跳過）</button>
        </div>
      </div>
    `;
  }

  // 賽後結算（逐局比分、本場 MVP、投打紀錄表）
  function renderEndScreen(el, g, mvpArg) {
    if (!el || !g) return;
    const Engine = root.BBEngine;
    const away = g.teams.away;
    const home = g.teams.home;
    const mvp = mvpArg || (Engine.pickMvp ? Engine.pickMvp(g) : null);
    const winnerText = g.winner === 'home'
      ? `${home.name} 獲勝！${g.walkoff ? '（再見勝利）' : ''}`
      : (g.winner === 'away' ? `${away.name} 獲勝！` : '雙方握手言和！');
    const aRuns = (g.inningScores && g.inningScores.away) || [];
    const hRuns = (g.inningScores && g.inningScores.home) || [];
    const maxInn = Math.max(g.totalInnings, aRuns.length, hRuns.length);
    const cols = [];
    for (let i = 1; i <= maxInn; i++) cols.push(i);

    const boxHtml = (team) => {
      const bRows = (team.batterStats || []).map(b => {
        const sl = (team.lineup || []).find(x => x.player && x.player.id === b.id);
        return `<tr><td><span class="bb-td-player">${renderPortraitHtml(sl ? sl.player : b, team, 'batter', 'bb-portrait-sm')}<span>${esc(b.name)}</span></span></td><td>${esc(b.pos)}</td><td>${b.ab}</td><td>${b.h}</td><td>${b.hr}</td><td>${b.rbi}</td><td>${b.bb}</td><td>${b.so}</td></tr>`;
      }).join('');
      const pRows = (team.pitcherStats || []).map(p => {
        const po = (team.pitchers || []).find(x => x.id === p.id);
        return `<tr><td><span class="bb-td-player">${renderPortraitHtml(po || p, team, 'pitcher', 'bb-portrait-sm')}<span>${esc(p.name)}</span></span></td><td>${Engine.formatIP ? Engine.formatIP(p.outsRecorded) : p.outsRecorded}</td><td>${p.hitsAllowed}</td><td>${p.runsAllowed}</td><td>${p.so}</td><td>${p.bb}</td><td>${p.pitches}</td></tr>`;
      }).join('');
      return `
        <div>
          <h4 style="margin:0 0 8px;font-size:22px;color:#ffd84d">${esc(team.name)}（${team.score} 分）</h4>
          <table class="bb-box-table">
            <thead><tr><th>打者</th><th>守位</th><th>打數</th><th>安打</th><th>轟</th><th>打點</th><th>保送</th><th>三振</th></tr></thead>
            <tbody>${bRows}</tbody>
          </table>
          <table class="bb-box-table" style="margin-top:12px">
            <thead><tr><th>投手</th><th>局數</th><th>被安打</th><th>失分</th><th>三振</th><th>保送</th><th>用球</th></tr></thead>
            <tbody>${pRows}</tbody>
          </table>
        </div>`;
    };

    el.innerHTML = `
      <div class="bb-end-top">
        <div class="bb-end-result-tag">${esc(winnerText)}</div>
        <div class="bb-end-big-score">
          <span>${esc(away.shortName)}</span>
          <span class="bb-score-num">${away.score}</span>
          <span>：</span>
          <span class="bb-score-num">${home.score}</span>
          <span>${esc(home.shortName)}</span>
        </div>
      </div>
      <div class="bb-end-mid">
        ${mvp ? `
          <div class="bb-end-mvp-card">
            <span class="bb-mvp-badge">本場 MVP</span>
            <span class="bb-mvp-name">${esc(mvp.name)}</span>
            <span class="bb-mvp-line">${esc([mvp.team || mvp.teamName, mvp.role].filter(Boolean).join('・'))} — ${esc(mvp.summary || mvp.line || '')}</span>
          </div>` : ''}
        <div class="bb-end-linescore">
          <table>
            <thead><tr><th>球隊</th>${cols.map(n => `<th>${n}</th>`).join('')}<th>R</th><th>H</th><th>E</th></tr></thead>
            <tbody>
              <tr><td>${esc(away.name)}</td>${cols.map(n => `<td>${aRuns[n - 1] != null ? aRuns[n - 1] : '-'}</td>`).join('')}<td style="color:#ffd84d">${away.score}</td><td>${away.hits}</td><td>${away.errors}</td></tr>
              <tr><td>${esc(home.name)}</td>${cols.map(n => `<td>${hRuns[n - 1] != null ? hRuns[n - 1] : '-'}</td>`).join('')}<td style="color:#ffd84d">${home.score}</td><td>${home.hits}</td><td>${home.errors}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="bb-end-actions">
        <button type="button" class="bb-end-cta-main" id="bbRematchBtn">再打一場</button>
        <button type="button" class="bb-end-cta-sub" id="bbShowDetailBtn">看詳細成績</button>
        <button type="button" class="bb-end-cta-sub" id="bbChangeOppBtn">換對手</button>
        <button type="button" class="bb-end-cta-sub" id="bbBackGeo03Btn">回到夢幻隊頁</button>
      </div>
      <div id="bbDetailModal" class="bb-detail-modal" hidden>
        <div class="bb-detail-head">
          <h3>雙方詳細成績</h3>
          <button type="button" class="bb-btn-secondary" id="bbCloseDetailBtn">關閉</button>
        </div>
        <div class="bb-detail-grid">${boxHtml(away)}${boxHtml(home)}</div>
      </div>`;
  }


  // 球種對應視覺識別：顏色＋形狀（色盲與平板友善，不靠單一顏色區分）
  function pitchMarkerStyle(pitchName) {
    const n = String(pitchName || '直球');
    if (n.includes('直球') || n.includes('二縫')) return { color: '#ef4444', shape: 'circle', label: '速球' };
    if (n.includes('滑球') || n.includes('卡特')) return { color: '#38bdf8', shape: 'diamond', label: '滑／卡' };
    if (n.includes('曲球')) return { color: '#a855f7', shape: 'triangle', label: '曲球' };
    if (n.includes('變速') || n.includes('伸卡') || n.includes('螺旋')) return { color: '#22c55e', shape: 'square', label: '變／伸' };
    return { color: '#f59e0b', shape: 'hex', label: '指叉' };
  }

  function svgMarkerShape(shape, cx, cy, r, fill) {
    if (shape === 'diamond') {
      return `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="${fill}" stroke="#0f172a" stroke-width="1.6"/>`;
    }
    if (shape === 'triangle') {
      return `<polygon points="${cx},${cy - r} ${cx + r},${cy + r * 0.85} ${cx - r},${cy + r * 0.85}" fill="${fill}" stroke="#0f172a" stroke-width="1.6"/>`;
    }
    if (shape === 'square') {
      const s = r * 1.65;
      return `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="2" fill="${fill}" stroke="#0f172a" stroke-width="1.6"/>`;
    }
    if (shape === 'hex') {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="#0f172a" stroke-width="1.6"/>`;
    }
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#0f172a" stroke-width="1.6"/>`;
  }

  // 任務 4：投球九宮格（3x3 好球帶 + 外圍壞球區，可點擊瞄準與顯示實際進壘點，可收合）
  const ZONE_CELL_COORDS = [
    [-0.67,  0.67], [0,  0.67], [0.67,  0.67],
    [-0.67,  0.00], [0,  0.00], [0.67,  0.00],
    [-0.67, -0.67], [0, -0.67], [0.67, -0.67]
  ];
  const OUTER_BALL_ZONES = [
    { key: 'high',  label: '高壞球', x: 0,     y: 1.32,  cls: 'is-top' },
    { key: 'low',   label: '低壞球', x: 0,     y: -1.32, cls: 'is-bot' },
    { key: 'left',  label: '左壞球', x: -1.32, y: 0,     cls: 'is-left' },
    { key: 'right', label: '右壞球', x: 1.32,  y: 0,     cls: 'is-right' }
  ];

  function renderZoneGridWidget(el, opts) {
    if (!el || !opts) return;
    const isPitcher = Boolean(opts.isPitcher);
    const collapsed = Boolean(opts.collapsed);
    const history = Array.isArray(opts.history) ? opts.history : [];
    const aimX = Number(opts.aimX) || 0;
    const aimY = Number(opts.aimY) || 0;
    const selectedCell = opts.selectedCell || 0;

    // 將實際進壘點座標 (-1.7..1.7) 映至 210x210 SVG（內圈好球帶為 42..168）
    const mapX = (x) => 105 + Math.max(-1.6, Math.min(1.6, x)) * 63;
    const mapY = (y) => 105 - Math.max(-1.6, Math.min(1.6, y)) * 63;

    const markersSvg = history.slice(-18).map((p) => {
      const st = pitchMarkerStyle(p.pitchName);
      const cx = mapX(p.endX).toFixed(1);
      const cy = mapY(p.endY).toFixed(1);
      return `<g class="bb-zg-dot">${svgMarkerShape(st.shape, Number(cx), Number(cy), 10, st.color)}<text x="${cx}" y="${(Number(cy) + 4).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="900">${p.seq}</text></g>`;
    }).join('');

    const aimSvg = isPitcher
      ? `<circle cx="${mapX(aimX).toFixed(1)}" cy="${mapY(aimY).toFixed(1)}" r="9" fill="none" stroke="#ffd84d" stroke-width="2.5" stroke-dasharray="3 2"/>`
      : '';

    const cellsHtml = ZONE_CELL_COORDS.map((c, idx) => {
      const num = idx + 1;
      const act = isPitcher && selectedCell === num ? ' is-selected' : '';
      return `<button type="button" class="bb-zg-cell${act}" data-zone-cell="${num}" data-zx="${c[0]}" data-zy="${c[1]}" ${isPitcher ? '' : 'tabindex="-1" disabled'} aria-label="好球帶第 ${num} 格">${num}</button>`;
    }).join('');

    const outerHtml = isPitcher ? OUTER_BALL_ZONES.map((o) =>
      `<button type="button" class="bb-zg-outer ${o.cls}" data-zone-outer="${o.key}" data-zx="${o.x}" data-zy="${o.y}" aria-label="${o.label}">${o.label.slice(0, 1)}</button>`
    ).join('') : '';

    const title = isPitcher ? '投球九宮格' : '投手配球分布';
    el.classList.toggle('is-collapsed', collapsed);
    el.innerHTML = `
      <div class="bb-zg-head">
        <span class="bb-zg-title">${title}${history.length ? ` (${history.length})` : ''}</span>
        <button type="button" class="bb-zg-toggle" data-toggle-zone-grid aria-expanded="${collapsed ? 'false' : 'true'}">${collapsed ? '展開' : '收合'}</button>
      </div>
      ${collapsed ? '' : `
      <div class="bb-zg-body">
        <div class="bb-zg-board" role="group" aria-label="${isPitcher ? '選擇投球進壘位置（1至9格與壞球區）' : '本場投球落點分布'}">
          ${outerHtml}
          <div class="bb-zg-grid">${cellsHtml}</div>
          <svg class="bb-zg-svg" viewBox="0 0 210 210" aria-hidden="true">
            <rect x="42" y="42" width="126" height="126" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
            ${aimSvg}
            ${markersSvg}
          </svg>
        </div>
        <div class="bb-zg-legend" aria-label="球種形狀圖例">
          <span><svg viewBox="0 0 14 14" width="14" height="14">${svgMarkerShape('circle', 7, 7, 5.5, '#ef4444')}</svg>速球</span>
          <span><svg viewBox="0 0 14 14" width="14" height="14">${svgMarkerShape('diamond', 7, 7, 5.5, '#38bdf8')}</svg>滑/卡</span>
          <span><svg viewBox="0 0 14 14" width="14" height="14">${svgMarkerShape('triangle', 7, 7, 5.5, '#a855f7')}</svg>曲球</span>
          <span><svg viewBox="0 0 14 14" width="14" height="14">${svgMarkerShape('square', 7, 7, 5.5, '#22c55e')}</svg>變/伸</span>
          <span><svg viewBox="0 0 14 14" width="14" height="14">${svgMarkerShape('hex', 7, 7, 5.5, '#f59e0b')}</svg>指叉</span>
        </div>
      </div>`}
    `;
  }

  // 任務 5：每球投球數據小卡（標示「遊戲估算」，顯示 3 秒或下一球開始收起）
  function renderPitchDataCard(el, tel) {
    if (!el) return;
    if (!tel) {
      el.hidden = true;
      return;
    }
    const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
    el.hidden = false;
    el.innerHTML = `
      <div class="bb-pdc-head">
        <span class="bb-pdc-name">${esc(tel.pitchName)}</span>
        <span class="bb-pdc-velo">${tel.speedKmh} <small>km/h</small></span>
        <span class="bb-pdc-est">遊戲估算</span>
      </div>
      <div class="bb-pdc-grid">
        <div><span class="bb-pdc-k">轉速</span><strong>${tel.spinRpm} rpm</strong></div>
        <div><span class="bb-pdc-k">轉軸</span><strong>${esc(tel.spinAxis)}</strong></div>
        <div><span class="bb-pdc-k">水平位移</span><strong>${sign(tel.horizBreakCm)} cm</strong></div>
        <div><span class="bb-pdc-k">垂直位移</span><strong>${sign(tel.vertBreakCm)} cm</strong></div>
        <div><span class="bb-pdc-k">出手延伸</span><strong>${tel.extensionM.toFixed(2)} m</strong></div>
        <div><span class="bb-pdc-k">進壘位置</span><strong>${esc(tel.zone ? tel.zone.label : '-')}</strong></div>
      </div>
    `;
  }

  const BBRenderHud = {
    renderScoreboard,
    renderBatterCard,
    renderPitcherCard,
    renderChyron,
    renderIntroOverlay,
    renderEndScreen,
    renderZoneGridWidget,
    renderPitchDataCard,
    ZONE_CELL_COORDS
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBRenderHud;
  } else {
    root.BBRenderHud = BBRenderHud;
  }
})(typeof window !== 'undefined' ? window : globalThis);
