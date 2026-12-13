/* bb-log.js — 逐球紀錄 (L) 與即時成績表 Box Score (B) 頁內面板（文字 >= 20px、零 emoji） */
(function (root) {
  'use strict';

  let overlayEl = null;
  let activeTab = null; // null | 'log' | 'box'
  let lastGame = null;
  const extraLog = [];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function clearLog() {
    extraLog.length = 0;
  }

  function pushEntry(entry) {
    if (!entry) return;
    extraLog.push(entry);
    if (extraLog.length > 160) extraLog.shift();
    if (activeTab === 'log' && overlayEl && !overlayEl.hidden) render();
  }

  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    const el = document.createElement('div');
    el.id = 'bbLogOverlay';
    el.className = 'bb-overlay bb-log-overlay';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-log-close]')) { close(); return; }
      const tab = e.target.closest('[data-log-tab]');
      if (tab) { activeTab = tab.dataset.logTab; render(); }
    });
    overlayEl = el;
    return el;
  }

  function fmtIp(outs) {
    const o = Math.max(0, Number(outs) || 0);
    return `${Math.floor(o / 3)}.${o % 3}`;
  }

  function renderLogBody(game) {
    const rows = extraLog.length
      ? extraLog.slice().reverse()
      : ((game && game.log) ? game.log.slice().reverse().map((it) => ({
          inning: it.inning || 1,
          half: it.half || 'top',
          badge: it.type || '播報',
          text: it.text || '',
          score: ''
        })) : []);
    if (!rows.length) {
      return '<div class="bb-log-empty">比賽剛開始，還沒有投打紀錄。</div>';
    }
    return `
      <ol class="bb-log-list">
        ${rows.map((r) => `
          <li class="bb-log-item">
            <span class="bb-log-inn">${r.inning}局${r.half === 'top' ? '上' : '下'}</span>
            <span class="bb-log-badge">${esc(r.badge || '播報')}</span>
            <span class="bb-log-text">${esc(r.text)}</span>
            ${r.score ? `<span class="bb-log-score">${esc(r.score)}</span>` : ''}
          </li>`).join('')}
      </ol>`;
  }

  function portraitThumb(player, team, role) {
    const url = (root.BBPortraits && player) ? root.BBPortraits.getUrl(player, team, role) : '';
    if (url) return `<img referrerpolicy="no-referrer" class="bb-portrait-sm" src="${url}" alt="">`;
    const num = player && player.number != null ? `#${player.number}` : '';
    const bg = (team && team.jerseyBg) || '#132f57';
    return `<span class="bb-portrait-sm bb-portrait-fallback" style="background:${bg}">${esc(num)}</span>`;
  }

  function renderTeamBatting(team) {
    const rows = (team.lineup || []).map((sl, i) => {
      const s = (team.batterStats || []).find((x) => x.id === sl.player.id) || { ab: 0, h: 0, hr: 0, rbi: 0, k: 0, bb: 0 };
      return `<tr>
        <td>${i + 1}</td>
        <td class="bb-td-name"><span class="bb-td-player">${portraitThumb(sl.player, team, 'batter')}<span>${esc(sl.player.name)} <small>${esc(sl.pos)}</small></span></span></td>
        <td>${s.ab || 0}</td><td>${s.h || 0}</td><td>${s.hr || 0}</td><td>${s.rbi || 0}</td><td>${s.k || 0}</td><td>${s.bb || 0}</td>
      </tr>`;
    }).join('');
    return `
      <div class="bb-box-team">
        <h3>${esc(team.name)} 打擊成績</h3>
        <table class="bb-box-table">
          <thead><tr><th>棒</th><th>球員</th><th>打數</th><th>安打</th><th>轟</th><th>打點</th><th>三振</th><th>保送</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  function renderTeamPitching(team) {
    const pStats = team.pitcherStats || [];
    const rows = pStats.map((ps) => {
      const p = (team.pitchers || []).find((x) => x.id === ps.id);
      const name = p ? p.name : (ps.name || '投手');
      return `<tr>
        <td class="bb-td-name"><span class="bb-td-player">${portraitThumb(p, team, 'pitcher')}<span>${esc(name)}</span></span></td>
        <td>${fmtIp(ps.outs)}</td><td>${ps.pitches || 0}</td><td>${ps.h || 0}</td><td>${ps.k || 0}</td><td>${ps.bb || 0}</td><td>${ps.r || 0}</td>
      </tr>`;
    }).join('');
    return `
      <div class="bb-box-team">
        <h3>${esc(team.name)} 投手成績</h3>
        <table class="bb-box-table">
          <thead><tr><th>投手</th><th>局數</th><th>用球</th><th>被安</th><th>三振</th><th>保送</th><th>失分</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7">尚未登板</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function renderBoxBody(game) {
    if (!game || !game.teams) return '<div class="bb-log-empty">目前沒有進行中的比賽。</div>';
    const away = game.teams.away;
    const home = game.teams.home;
    const totalInn = Math.max(game.totalInnings || 1, (away.inningRuns || []).length, (home.inningRuns || []).length);
    const innHeads = Array.from({ length: totalInn }, (_, i) => `<th>${i + 1}</th>`).join('');
    const lineRow = (t) => {
      const cells = Array.from({ length: totalInn }, (_, i) => `<td>${t.inningRuns && t.inningRuns[i] != null ? t.inningRuns[i] : '-'}</td>`).join('');
      return `<tr><td class="bb-td-name">${esc(t.shortName || t.name)}</td>${cells}<td class="bb-td-total">${t.score || 0}</td><td>${t.hits || 0}</td><td>${t.errors || 0}</td></tr>`;
    };
    return `
      <table class="bb-box-table bb-line-score">
        <thead><tr><th>球隊</th>${innHeads}<th>R</th><th>H</th><th>E</th></tr></thead>
        <tbody>${lineRow(away)}${lineRow(home)}</tbody>
      </table>
      <div class="bb-box-grid">
        ${renderTeamBatting(away)}
        ${renderTeamBatting(home)}
      </div>
      <div class="bb-box-grid">
        ${renderTeamPitching(away)}
        ${renderTeamPitching(home)}
      </div>`;
  }

  function render() {
    const el = ensureOverlay();
    const isLog = activeTab === 'log';
    el.setAttribute('aria-label', isLog ? '逐球紀錄' : '即時成績表');
    el.innerHTML = `
      <div class="bb-modal-box bb-log-box">
        <div class="bb-pg-top">
          <h2>${isLog ? '逐球紀錄 (L)' : '即時成績表 (B)'}</h2>
          <div class="bb-pg-controls">
            <button type="button" class="bb-q-btn ${isLog ? 'is-active' : ''}" data-log-tab="log">逐球紀錄 (L)</button>
            <button type="button" class="bb-q-btn ${!isLog ? 'is-active' : ''}" data-log-tab="box">成績表 (B)</button>
            <button type="button" class="bb-btn-secondary bb-pg-close-btn" data-log-close>關閉 (Esc)</button>
          </div>
        </div>
        <div class="bb-log-body">
          ${isLog ? renderLogBody(lastGame) : renderBoxBody(lastGame)}
        </div>
      </div>`;
  }

  function open(tab, game) {
    lastGame = game || lastGame;
    activeTab = tab === 'box' ? 'box' : 'log';
    const el = ensureOverlay();
    render();
    el.hidden = false;
  }

  function close() {
    if (overlayEl) overlayEl.hidden = true;
    activeTab = null;
  }

  function toggle(tab, game) {
    if (activeTab === tab && overlayEl && !overlayEl.hidden) close();
    else open(tab, game);
  }

  root.BBLog = {
    clearLog,
    pushEntry,
    open,
    close,
    toggle,
    isOpen: () => Boolean(activeTab && overlayEl && !overlayEl.hidden),
    getActiveTab: () => activeTab
  };
})(window);
