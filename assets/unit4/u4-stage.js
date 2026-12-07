/* 第四單元第三版（方案丁 v3）：全寬互動舞台共用執行層
   提供：視窗外自動暫停動畫（IntersectionObserver + visibilitychange）、
   顯式寬高 SVG 圖示、可直接拖曳的膠捲時間軌、指標拖曳綁定、共用色彩與座標投影工具。 */
(function (global) {
  'use strict';

  const ST_ICONS = {
    play: '<path d="M5.5 3.6v10.8l8.5-5.4z" fill="currentColor"/>',
    pause: '<rect x="4" y="3.5" width="3.5" height="11" rx="1" fill="currentColor"/><rect x="10.5" y="3.5" width="3.5" height="11" rx="1" fill="currentColor"/>',
    rew: '<path d="M9.5 4.2L3.5 9l6 4.8V4.2zM15.5 4.2L9.5 9l6 4.8V4.2z" fill="currentColor"/>',
    ff: '<path d="M2.5 4.2L8.5 9l-6 4.8V4.2zM8.5 4.2L14.5 9l-6 4.8V4.2z" fill="currentColor"/>',
    slow: '<circle cx="9" cy="9" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 5.5V9l2.5 1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    reset: '<path d="M14.5 9a5.5 5.5 0 1 1-1.6-3.9L14.5 6.5M14.5 3.2v3.3h-3.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    hand: '<path d="M6.5 9V4.5a1 1 0 0 1 2 0V8m0-4.5a1 1 0 0 1 2 0V8m0-3.5a1 1 0 0 1 2 0V9.5c0 3-2 5-5 5-2.6 0-4.2-1.8-4.8-4.2l-.7-2.6a1 1 0 0 1 1.9-.6L6.5 9z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
    lens: '<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 12l3.8 3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    compass: '<circle cx="9" cy="9" r="6.8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 4.2l1.8 4.8L9 13.8 7.2 9z" fill="currentColor"/>',
    ship: '<path d="M2.5 12h13l-2 3.5h-9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 12V3.5l5 5.5H9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    fort: '<path d="M3 15V7.5l2.5-2L8 7.5l2-2L12.5 7.5l2.5-2V15z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.5 15v-3.5h3V15" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    scroll: '<path d="M4.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 13V5a1.5 1.5 0 0 1 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 7h6M6 10h6M6 12.5h3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    check: '<path d="M3.5 9.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    cross: '<path d="M4.5 4.5l9 9M13.5 4.5l-9 9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    warn: '<path d="M9 3L16 15H2L9 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 7.5v3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="13" r="0.9" fill="currentColor"/>',
    rotR: '<path d="M13.5 9a4.8 4.8 0 1 1-1.4-3.4L14 7.5M14 4v3.5h-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    wind: '<path d="M2.5 7h8.5a2 2 0 1 0-2-2M2.5 10.5h11a2 2 0 1 1-2 2M2.5 14h5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    moon: '<path d="M12.8 11.8A5.5 5.5 0 0 1 6.2 5.2a5.5 5.5 0 1 0 6.6 6.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    sun: '<circle cx="9" cy="9" r="3.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 2.2v1.6M9 14.2v1.6M2.2 9h1.6M14.2 9h1.6M4.2 4.2l1.2 1.2M12.6 12.6l1.2 1.2M13.8 4.2l-1.2 1.2M5.4 12.6l-1.2 1.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    wave: '<path d="M2 7c2-2 4-2 6 0s4 2 6 0M2 11.5c2-2 4-2 6 0s4 2 6 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    coin: '<circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="9" r="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    scale: '<path d="M9 3v12M5 15h8M4 6.5h10M4 6.5L2.5 10.5h3L4 6.5zM14 6.5l-1.5 4h3L14 6.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    book: '<path d="M3 4.5h4.5A2.5 2.5 0 0 1 10 7v8a2 2 0 0 0-2-2H3V4.5zM15 4.5h-4.5A2.5 2.5 0 0 0 8 7v8a2 2 0 0 1 2-2h5V4.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
  };

  /* 顯式設定 width / height，確保任何 SVG 圖示都不會撐滿畫面 */
  function stIcon(name, size) {
    const s = size || 18;
    const cls = s <= 15 ? 'st-ic st-ic-sm' : (s >= 22 ? 'st-ic st-ic-lg' : 'st-ic');
    const body = ST_ICONS[name] || ST_ICONS.lens;
    return `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 18 18" aria-hidden="true">${body}</svg>`;
  }

  /* 視窗外自動停止動畫的 rAF 管理器（遵守「畫面不在視窗內時停止動畫」與 prefers-reduced-motion） */
  function createStageLoop(stageEl, onTick) {
    let rafId = 0;
    let inView = false;
    let active = false;
    let lastT = 0;

    function tick(now) {
      rafId = 0;
      if (!active || !inView || document.hidden) return;
      const dt = lastT ? Math.min(0.06, Math.max(0.001, (now - lastT) / 1000)) : 0.016;
      lastT = now;
      const keep = onTick(dt, now);
      if (keep !== false && active && inView && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function kick() {
      if (!active || !inView || document.hidden || rafId) return;
      lastT = 0;
      rafId = requestAnimationFrame(tick);
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastT = 0;
    }

    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        inView = en.isIntersecting;
        if (inView) kick();
        else stopRaf();
      });
    }, { threshold: 0.05 });

    if (stageEl) io.observe(stageEl);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopRaf();
      else kick();
    });

    return {
      start() { active = true; kick(); },
      stop() { active = false; stopRaf(); },
      isRunning() { return active && inView && !document.hidden; },
      isInView() { return inView; },
      pulseOnce() { if (inView && !rafId) requestAnimationFrame(t => onTick(0.016, t)); }
    };
  }

  /* 建立可直接拖曳的電影時間膠捲軌（支援滑鼠、觸控、鍵盤左右鍵） */
  function mountRibbon(el, opts) {
    const min = opts.min;
    const max = opts.max;
    const marks = opts.marks || [];
    const fmt = opts.format || (v => String(Math.round(v)));

    el.className = 'st-ribbon';
    el.setAttribute('role', 'slider');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', opts.label || '時間軸');
    el.setAttribute('aria-valuemin', String(min));
    el.setAttribute('aria-valuemax', String(max));

    el.innerHTML =
      `<div class="st-ribbon-track">` +
        `<div class="st-ribbon-fill"></div>` +
        marks.map(m => {
          const pct = ((m.v - min) / (max - min)) * 100;
          return `<span class="st-ribbon-mark${m.hi ? ' st-hi' : ''}" style="left:${pct.toFixed(2)}%" title="${m.label || ''}"></span>`;
        }).join('') +
        `<div class="st-ribbon-head"></div>` +
      `</div>` +
      `<div class="st-ribbon-lbls"><span>${fmt(min)}</span><span>${fmt(max)}</span></div>`;

    const track = el.querySelector('.st-ribbon-track');
    const fill = el.querySelector('.st-ribbon-fill');
    const head = el.querySelector('.st-ribbon-head');
    let cur = min;
    let dragging = false;

    function setVal(v, silent) {
      cur = clamp(v, min, max);
      const pct = ((cur - min) / (max - min)) * 100;
      fill.style.width = pct.toFixed(2) + '%';
      head.style.left = pct.toFixed(2) + '%';
      el.setAttribute('aria-valuenow', String(Math.round(cur)));
      el.setAttribute('aria-valuetext', fmt(cur));
      if (!silent && opts.onInput) opts.onInput(cur);
    }

    function fromClientX(cx) {
      const r = track.getBoundingClientRect();
      if (!r.width) return cur;
      const t = clamp((cx - r.left) / r.width, 0, 1);
      return min + t * (max - min);
    }

    el.addEventListener('pointerdown', e => {
      dragging = true;
      if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
      if (opts.onStart) opts.onStart();
      setVal(fromClientX(e.clientX), false);
    });
    el.addEventListener('pointermove', e => {
      if (!dragging) return;
      setVal(fromClientX(e.clientX), false);
    });
    const endDrag = () => { dragging = false; };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('keydown', e => {
      const step = opts.step || Math.max(1, (max - min) / 40);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (opts.onStart) opts.onStart();
        setVal(cur + step, false);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (opts.onStart) opts.onStart();
        setVal(cur - step, false);
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (opts.onStart) opts.onStart();
        setVal(min, false);
      } else if (e.key === 'End') {
        e.preventDefault();
        if (opts.onStart) opts.onStart();
        setVal(max, false);
      }
    });

    setVal(opts.initial != null ? opts.initial : min, true);
    return { set: v => setVal(v, true), get: () => cur };
  }

  /* 電影式播放速率控制（倒帶 / 慢放 0.5× / 播放・暫停 / 快轉 2×） */
  function mountTransport(container, opts) {
    container.className = 'st-transport';
    container.innerHTML =
      `<button type="button" class="st-tbtn" data-act="rew" aria-pressed="false" aria-label="倒帶">${stIcon('rew', 16)}<span>倒帶</span></button>` +
      `<button type="button" class="st-tbtn" data-act="slow" aria-pressed="false" aria-label="慢放 0.5 倍">${stIcon('slow', 16)}<span>0.5×</span></button>` +
      `<button type="button" class="st-tbtn st-primary" data-act="play" aria-pressed="false" aria-label="播放或暫停">${stIcon('play', 16)}<span>播放</span></button>` +
      `<button type="button" class="st-tbtn" data-act="ff" aria-pressed="false" aria-label="快轉 2 倍">${stIcon('ff', 16)}<span>2×</span></button>`;

    const bRew = container.querySelector('[data-act="rew"]');
    const bSlow = container.querySelector('[data-act="slow"]');
    const bPlay = container.querySelector('[data-act="play"]');
    const bFf = container.querySelector('[data-act="ff"]');

    let rate = 0; // 0=paused, -1.5=rewind, 0.45=slow, 1=normal, 2.2=fast

    function syncUI() {
      bRew.setAttribute('aria-pressed', String(rate < 0));
      bSlow.setAttribute('aria-pressed', String(rate > 0 && rate < 0.8));
      bFf.setAttribute('aria-pressed', String(rate > 1.5));
      const playing = rate > 0;
      bPlay.setAttribute('aria-pressed', String(playing));
      bPlay.innerHTML = (playing ? stIcon('pause', 16) : stIcon('play', 16)) + `<span>${playing ? '暫停' : '播放'}</span>`;
    }

    function setRate(r) {
      rate = r;
      syncUI();
      if (opts.onRate) opts.onRate(rate);
    }

    bRew.addEventListener('click', () => setRate(rate < 0 ? 0 : -1.6));
    bSlow.addEventListener('click', () => setRate(rate > 0 && rate < 0.8 ? 0 : 0.45));
    bPlay.addEventListener('click', () => setRate(rate > 0 ? 0 : 1));
    bFf.addEventListener('click', () => setRate(rate > 1.5 ? 0 : 2.3));

    syncUI();
    return { setRate, getRate: () => rate };
  }

  /* 高 DPI Canvas 尺寸自動同步（支援 ResizeObserver，避免模糊與裁切） */
  function syncCanvas(cv, onResize) {
    let w = 0, h = 0, dpr = 1;
    function measure() {
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.round(r.width);
      h = Math.round(r.height);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (cv.width !== pw || cv.height !== ph) {
        cv.width = pw;
        cv.height = ph;
      }
      if (onResize) onResize(w, h, dpr);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(cv);
    measure();
    return {
      size: () => ({ w, h, dpr }),
      measure
    };
  }

  /* 建立符合 RELIEF 影像比例的「滿版置中」投影（讓地形底圖鋪滿全寬舞台且座標 100% 精準） */
  function makeReliefProjector(R, crop, w, h, padFrac) {
    const pad = padFrac == null ? 0.04 : padFrac;
    const kx = Math.cos(((R.lat0 + R.lat1) / 2) * Math.PI / 180);
    const cell = (R.lon1 - R.lon0) / R.w;
    const rawP = (lon, lat) => [(lon - R.lon0) / cell * kx, (R.lat1 - lat) / cell];
    const c = crop || [R.lon0, R.lon1, R.lat0, R.lat1];
    const p0 = rawP(c[0], c[3]);
    const p1 = rawP(c[1], c[2]);
    const rw = p1[0] - p0[0];
    const rh = p1[1] - p0[1];
    const sc = Math.min((w * (1 - pad * 2)) / rw, (h * (1 - pad * 2)) / rh);
    const ox = (w - rw * sc) / 2 - p0[0] * sc;
    const oy = (h - rh * sc) / 2 - p0[1] * sc;
    return {
      P: (lon, lat) => {
        const q = rawP(lon, lat);
        return [ox + q[0] * sc, oy + q[1] * sc];
      },
      imgRect: () => ({ x: ox, y: oy, w: R.w * kx * sc, h: R.h * sc }),
      scale: sc
    };
  }

  /* 預載 dataURL 圖片為 HTMLImageElement（供 Canvas 快速重繪） */
  function loadImg(src, onLoad) {
    const img = new Image();
    img.onload = () => { if (onLoad) onLoad(img); };
    img.src = src;
    return img;
  }

  global.U4Stage = {
    icon: stIcon,
    createLoop: createStageLoop,
    mountRibbon,
    mountTransport,
    syncCanvas,
    makeReliefProjector,
    loadImg
  };
})(window);
