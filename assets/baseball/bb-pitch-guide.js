/* bb-pitch-guide.js — 球種圖鑑與軌跡 SVG 面板（直接讀取 BBPhysics.PITCH_TYPES，不重複定義數值） */
(function (root) {
  'use strict';

  const PITCH_DESC = {
    '直球': '最基本的快速球，幾乎直直飛進好球帶，球速最快。',
    '二縫線速球': '球速接近直球，靠近本壘時會微微往投球手那一側下沉。',
    '卡特球': '比直球稍慢一點，快進本壘時會突然往反方向橫向切進去。',
    '滑球': '橫向彎曲幅度很大、還會稍微下墜，常讓打者揮空外角球。',
    '曲球': '球速比較慢，會畫出大弧線往下掉，節奏跟直球差很多。',
    '變速球': '投球姿勢像直球但球速慢一截，還會往下沉，最容易騙到太早揮棒。',
    '指叉球': '飛到本壘前會突然大幅度往下掉，打者常會揮在球的上方。',
    '伸卡球': '球速快又會往投球手側斜下方沉下去，很容易打成滾地球。',
    '快速指叉球': '比一般指叉球更快，進壘前才急墜，很難分辨是不是直球。',
    '彈指曲球': '用指尖彈出的曲球，弧度俐落、落差大，常搶好球數。',
    '螺旋球': '變化方向跟滑球相反，會往投球手那一側拐彎並下墜。'
  };

  let overlayEl = null;
  let openState = false;
  let currentMode = 'all'; // 'all' | 'pitcher'
  let currentThrows = 'R';
  let currentPitcher = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function makeFrontSvg(def, level, throwsHand) {
    const handSign = throwsHand === 'L' ? -1 : 1;
    const scale = level > 0 ? (0.55 + level * 0.16) : 0.6;
    const bx = def.dx * scale * handSign;
    const by = def.dy * scale;
    // 好球帶中心 (64, 58)，寬 64 高 68（對應 x,y in [-1, 1]）
    const cx = 64, cy = 58;
    const sx = cx - bx * 22;
    const sy = cy + by * 20;
    const ex = cx + bx * 36;
    const ey = cy - by * 34;
    const mx = (sx + ex) * 0.5 - bx * 8;
    const my = (sy + ey) * 0.5 + by * 8;
    const id = 'arrF_' + Math.random().toString(36).slice(2, 7);
    return `
      <svg class="bb-pg-svg" viewBox="0 0 128 116" role="img" aria-label="正面變化軌跡（捕手視角）">
        <defs>
          <marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#ffd84d"/>
          </marker>
        </defs>
        <rect x="32" y="24" width="64" height="68" rx="4" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.55)" stroke-width="1.8"/>
        <line x1="53" y1="24" x2="53" y2="92" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3"/>
        <line x1="75" y1="24" x2="75" y2="92" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3"/>
        <line x1="32" y1="47" x2="96" y2="47" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3"/>
        <line x1="32" y1="69" x2="96" y2="69" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3"/>
        <path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="#ffd84d" stroke-width="3.2" stroke-linecap="round" marker-end="url(#${id})"/>
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.5" fill="#94a3b8"/>
        <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="5" fill="#ffffff" stroke="#d63b30" stroke-width="1.8"/>
        <text x="64" y="109" text-anchor="middle" fill="#cbd5e1" font-size="11">正面（捕手視角）</text>
      </svg>`;
  }

  function makeSideSvg(def, level) {
    const scale = level > 0 ? (0.55 + level * 0.16) : 0.6;
    const drop = -def.dy * scale; // 正值代表下墜
    const sx = 18, sy = 34;
    const ex = 112;
    const ey = Math.max(24, Math.min(86, 48 + drop * 44));
    const ctrlX = 76;
    const ctrlY = Math.max(16, Math.min(68, 30 + drop * 12));
    const id = 'arrS_' + Math.random().toString(36).slice(2, 7);
    return `
      <svg class="bb-pg-svg" viewBox="0 0 128 116" role="img" aria-label="側面高度軌跡">
        <defs>
          <marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#38bdf8"/>
          </marker>
        </defs>
        <line x1="12" y1="94" x2="120" y2="94" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
        <rect x="106" y="42" width="10" height="44" rx="2" fill="rgba(255,216,77,0.16)" stroke="rgba(255,216,77,0.65)" stroke-width="1.4"/>
        <path d="M ${sx} ${sy} Q ${ctrlX} ${ctrlY.toFixed(1)} ${ex} ${ey.toFixed(1)}" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" marker-end="url(#${id})"/>
        <circle cx="${sx}" cy="${sy}" r="3.5" fill="#94a3b8"/>
        <circle cx="${ex}" cy="${ey.toFixed(1)}" r="4.8" fill="#ffffff" stroke="#d63b30" stroke-width="1.6"/>
        <text x="20" y="109" fill="#94a3b8" font-size="10">投手</text>
        <text x="96" y="109" fill="#94a3b8" font-size="10">本壘</text>
        <text x="64" y="16" text-anchor="middle" fill="#cbd5e1" font-size="11">側面高低變化</text>
      </svg>`;
  }

  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    const el = document.createElement('div');
    el.id = 'bbPitchGuideOverlay';
    el.className = 'bb-overlay bb-pg-overlay';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '球種圖鑑與變化軌跡');
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-pg-close]')) { close(); return; }
      const handBtn = e.target.closest('[data-pg-hand]');
      if (handBtn) { currentThrows = handBtn.dataset.pgHand; render(); return; }
      const tabBtn = e.target.closest('[data-pg-tab]');
      if (tabBtn) { currentMode = tabBtn.dataset.pgTab; render(); }
    });
    overlayEl = el;
    return el;
  }

  function render() {
    const Phys = root.BBPhysics;
    if (!Phys || !Phys.PITCH_TYPES) return;
    const el = ensureOverlay();
    const hasPitcher = Boolean(currentPitcher);
    const mode = hasPitcher && currentMode === 'pitcher' ? 'pitcher' : 'all';
    const throwsHand = mode === 'pitcher' && currentPitcher ? (currentPitcher.throws || 'R') : currentThrows;
    const baseVelo = mode === 'pitcher' && currentPitcher && currentPitcher.pitching ? currentPitcher.pitching.velo : 148;
    const items = mode === 'pitcher'
      ? Phys.getPitchList(currentPitcher)
      : Object.keys(Phys.PITCH_TYPES).map((name) => ({ name, level: name === '直球' ? 0 : 4 }));

    const cards = items.map((it) => {
      const def = Phys.PITCH_TYPES[it.name] || Phys.PITCH_TYPES['直球'];
      const avgKmh = Math.round(baseVelo * def.speedRatio);
      const lvlBadge = it.level ? `<span class="bb-pg-lvl">Lv${it.level}</span>` : '<span class="bb-pg-lvl is-base">基本球種</span>';
      return `
        <article class="bb-pg-card">
          <div class="bb-pg-card-head">
            <strong class="bb-pg-name">${esc(it.name)}</strong>
            ${lvlBadge}
            <span class="bb-pg-velo">約 ${avgKmh} km/h</span>
          </div>
          <div class="bb-pg-svgs">
            ${makeFrontSvg(def, it.level || 4, throwsHand)}
            ${makeSideSvg(def, it.level || 4)}
          </div>
          <p class="bb-pg-desc">${esc(PITCH_DESC[it.name] || '具變化效果的實戰球種。')}</p>
        </article>`;
    }).join('');

    const title = mode === 'pitcher' && currentPitcher
      ? `${esc(currentPitcher.name)} 的球種說明（${throwsHand === 'L' ? '左投' : '右投'}）`
      : `球種圖鑑（${throwsHand === 'L' ? '左投' : '右投'}視角）`;

    el.innerHTML = `
      <div class="bb-modal-box bb-pg-box">
        <div class="bb-pg-top">
          <h2>${title}</h2>
          <div class="bb-pg-controls">
            ${hasPitcher ? `
              <button type="button" class="bb-q-btn ${mode === 'pitcher' ? 'is-active' : ''}" data-pg-tab="pitcher">目前投手</button>
              <button type="button" class="bb-q-btn ${mode === 'all' ? 'is-active' : ''}" data-pg-tab="all">全部球種</button>
            ` : ''}
            ${mode === 'all' ? `
              <button type="button" class="bb-q-btn ${throwsHand === 'R' ? 'is-active' : ''}" data-pg-hand="R">右投</button>
              <button type="button" class="bb-q-btn ${throwsHand === 'L' ? 'is-active' : ''}" data-pg-hand="L">左投</button>
            ` : ''}
            <button type="button" class="bb-btn-secondary bb-pg-close-btn" data-pg-close>關閉 (Esc)</button>
          </div>
        </div>
        <div class="bb-pg-grid">${cards}</div>
      </div>`;
  }

  function open(opts = {}) {
    currentPitcher = opts.pitcher || null;
    currentMode = opts.pitcher && !opts.all ? 'pitcher' : 'all';
    if (opts.pitcher && opts.pitcher.throws) currentThrows = opts.pitcher.throws;
    const el = ensureOverlay();
    render();
    el.hidden = false;
    openState = true;
  }

  function close() {
    if (overlayEl) overlayEl.hidden = true;
    openState = false;
  }

  function toggle(opts = {}) {
    if (openState) close(); else open(opts);
  }

  // 1P 投球時在好球帶畫出淡淡的預計變化曲線（簡單／普通開啟，困難關閉）
  function drawPitchPreview2D(ctx, opts) {
    const Phys = root.BBPhysics;
    if (!ctx || !Phys || !opts || !opts.zoneToStage || !opts.pitcher || !opts.pitchChoice) return;
    if (opts.difficulty === 'hard') return;
    const def = Phys.PITCH_TYPES[opts.pitchChoice.name] || Phys.PITCH_TYPES['直球'];
    const level = opts.pitchChoice.level || 0;
    const handSign = opts.pitcher.throws === 'L' ? -1 : 1;
    const breakScale = level > 0 ? (0.55 + level * 0.16) : 0.6;
    const bx = def.dx * breakScale * handSign;
    const by = def.dy * breakScale;
    const endX = opts.aimX || 0;
    const endY = opts.aimY || 0;
    const startX = Phys.clamp(endX - bx, -1.9, 1.9);
    const startY = Phys.clamp(endY - by, -1.9, 1.9);

    const p0 = opts.zoneToStage(startX, startY);
    const p1 = opts.zoneToStage(endX, endY);
    const pm = opts.zoneToStage(startX + bx * 0.25, startY + by * 0.25);

    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(pm.x, pm.y, p1.x, p1.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  root.BBPitchGuide = {
    open,
    close,
    toggle,
    isOpen: () => openState,
    drawPitchPreview2D
  };
})(window);
