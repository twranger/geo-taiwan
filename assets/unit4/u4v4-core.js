/* 第四單元 v4 共用核心：投影、SVG 圖示、省電休眠動畫控制器、浮動短卡與段落導覽 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* SVG 統一線條圖示（1.8px 圓角端點，一律明設 width 與 height） */
  const ICONS = {
    x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    ship: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16h18l-2.5 4h-13z"/><path d="M12 16V4l6 8h-6"/></svg>',
    wind: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 18h8"/></svg>',
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/></svg>',
    lens: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    reset: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
    fort: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V9h3V6h3v3h4V6h3v3h3v11z"/><path d="M10 20v-5h4v5"/></svg>',
    arrowR: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    arrowL: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    doc: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h5"/></svg>',
    sliders: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    scale: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16M5 8h14M7 8l-3 6h6zM17 8l-3 6h6zM8 20h8"/></svg>',
    zoomIn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    zoomOut: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    swipe: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>'
  };

  function el(tag, attrs, parent) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(k => {
        if (attrs[k] == null || attrs[k] === false) return;
        if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(k => {
        if (k === 'text') node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  /* 麥卡托投影：給東亞／臺灣海峽向量底圖使用（零外部 CDN 依賴） */
  function mercatorProj(bounds, W, H, pad) {
    const p = pad == null ? 16 : pad;
    // 換成「度」為單位，和經度同一個比例尺（原本是弧度，地圖會被壓成一條線）
    const my = lat => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180 / Math.PI;
    const x0 = bounds[0], x1 = bounds[1];
    const y0 = my(bounds[2]), y1 = my(bounds[3]);
    const sx = (W - p * 2) / (x1 - x0);
    const sy = (H - p * 2) / (y1 - y0);
    const s = Math.min(sx, sy);
    const ox = (W - (x1 - x0) * s) / 2;
    const oy = (H - (y1 - y0) * s) / 2;
    return function (lon, lat) {
      return [ox + (lon - x0) * s, oy + (y1 - my(lat)) * s];
    };
  }

  /* 地形圖等距修正投影（與 u4-data.js RELIEF 座標精準對齊） */
  function reliefProj(relief, crop) {
    const midLat = (relief.lat0 + relief.lat1) / 2;
    const kx = Math.cos((midLat * Math.PI) / 180);
    const cell = (relief.lon1 - relief.lon0) / relief.w;
    const P = (lon, lat) => [((lon - relief.lon0) / cell) * kx, (relief.lat1 - lat) / cell];
    const c = crop || [relief.lon0, relief.lon1, relief.lat0, relief.lat1];
    const tl = P(c[0], c[3]);
    const br = P(c[1], c[2]);
    return {
      P,
      x0: tl[0],
      y0: tl[1],
      VW: br[0] - tl[0],
      VH: br[1] - tl[1],
      imgW: relief.w * kx,
      imgH: relief.h
    };
  }

  /* 把 GeoJSON Feature 陣列轉成 SVG path d 字串 */
  function geoToPath(features, proj) {
    let d = '';
    const ringToD = ring => {
      if (!ring || ring.length < 2) return '';
      let s = '';
      for (let i = 0; i < ring.length; i++) {
        const pt = proj(ring[i][0], ring[i][1]);
        s += (i === 0 ? 'M' : 'L') + pt[0].toFixed(1) + ',' + pt[1].toFixed(1);
      }
      return s + 'Z';
    };
    for (let i = 0; i < features.length; i++) {
      const g = features[i].geometry;
      if (!g) continue;
      if (g.type === 'Polygon') {
        for (let r = 0; r < g.coordinates.length; r++) d += ringToD(g.coordinates[r]);
      } else if (g.type === 'MultiPolygon') {
        for (let p = 0; p < g.coordinates.length; p++) {
          for (let r = 0; r < g.coordinates[p].length; r++) d += ringToD(g.coordinates[p][r]);
        }
      }
    }
    return d;
  }

  /* 節能動畫控制器：
     - 離開視窗（IntersectionObserver）立刻停止 rAF
     - 頁籤隱藏（visibilitychange）立刻停止
     - 閒置超過 idleMs 自動休眠（零背景空轉），使用者一互動立即喚醒
     - prefers-reduced-motion 下僅渲染單幀靜態畫面，不連續空轉 */
  function createTicker(stageEl, onFrame, opts) {
    const idleMs = (opts && opts.idleMs) || 14000;
    const onState = opts && opts.onState;
    let visible = false;
    let rafId = 0;
    let lastTs = 0;
    let lastWake = performance.now();
    let sleeping = false;

    function stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function loop(ts) {
      if (!visible || document.hidden) {
        stop();
        return;
      }
      if (ts - lastWake > idleMs) {
        stop();
        sleeping = true;
        if (onState) onState('sleep');
        return;
      }
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      onFrame(dt, ts);
      rafId = requestAnimationFrame(loop);
    }

    function wake() {
      lastWake = performance.now();
      sleeping = false;
      if (RM.matches) {
        onFrame(0, lastWake);
        if (onState) onState('reduced');
        return;
      }
      if (visible && !document.hidden && !rafId) {
        lastTs = 0;
        if (onState) onState('run');
        rafId = requestAnimationFrame(loop);
      }
    }

    const io = new IntersectionObserver(entries => {
      visible = !!(entries[0] && entries[0].isIntersecting);
      if (visible) {
        wake();
      } else {
        stop();
        if (onState) onState('hidden');
      }
    }, { threshold: 0.08 });
    io.observe(stageEl);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (visible && !sleeping) wake();
    });

    ['pointerdown', 'keydown', 'click'].forEach(evt => {
      stageEl.addEventListener(evt, wake, { passive: true });
    });

    return {
      wake,
      stop,
      isReduced: () => RM.matches
    };
  }

  /* 舞台內浮動短卡工具 */
  function makePopover(stageEl, id) {
    const pop = el('aside', {
      class: 'u4-pop',
      id: id,
      role: 'region',
      'aria-live': 'polite',
      hidden: ''
    }, stageEl);

    function show(opts) {
      const tagMap = {
        record: ['史料紀錄', ICONS.doc],
        estimate: ['學界推估', ICONS.doc],
        model: ['教學示意', ICONS.sliders]
      };
      const tg = opts.kind && tagMap[opts.kind]
        ? '<span class="u4-tag ' + opts.kind + '">' + tagMap[opts.kind][1] + tagMap[opts.kind][0] + '</span>'
        : '';
      pop.innerHTML =
        '<div class="u4-pop-head">' +
          '<div>' + tg + '<h3>' + opts.title + '</h3>' +
          (opts.meta ? '<div class="u4-pop-meta">' + opts.meta + '</div>' : '') +
          '</div>' +
          '<button type="button" class="u4-close" aria-label="關閉說明">' + ICONS.x + '</button>' +
        '</div>' +
        '<div class="u4-pop-body">' + opts.html + '</div>' +
        (opts.src ? '<p class="u4-pop-meta" style="margin-top:8px">出處：' + opts.src + '</p>' : '');
      pop.hidden = false;
      const btn = pop.querySelector('.u4-close');
      if (btn) btn.onclick = () => { pop.hidden = true; };
    }

    function hide() { pop.hidden = true; }
    return { el: pop, show, hide };
  }

  /* 勢力形狀標記（Okabe–Ito 色票＋形狀雙重編碼） */
  function shapePath(type, r) {
    const s = r || 8;
    if (type === 'na') return 'M0,' + (-s * 1.15) + ' L' + (s * 1.05) + ',' + (s * 0.85) + ' L' + (-s * 1.05) + ',' + (s * 0.85) + ' Z';
    if (type === 'nl') return 'M0,' + (-s * 1.15) + ' L' + (s * 1.15) + ',0 L0,' + (s * 1.15) + ' L' + (-s * 1.15) + ',0 Z';
    if (type === 'es') return 'M' + (-s * 0.9) + ',' + (-s * 0.9) + ' H' + (s * 0.9) + ' V' + (s * 0.9) + ' H' + (-s * 0.9) + ' Z';
    if (type === 'qg') {
      let d = '';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        d += (i === 0 ? 'M' : 'L') + (Math.cos(a) * s * 1.05).toFixed(1) + ',' + (Math.sin(a) * s * 1.05).toFixed(1);
      }
      return d + 'Z';
    }
    /* zh / default: 圓形用 path 畫 */
    return 'M' + (-s) + ',0 A' + s + ',' + s + ' 0 1,0 ' + s + ',0 A' + s + ',' + s + ' 0 1,0 ' + (-s) + ',0 Z';
  }

  /* 段落導覽列高亮追蹤 */
  function initRailSpy() {
    const links = $$('#rail a');
    if (!links.length) return;
    const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
    let ticking = false;
    function update() {
      ticking = false;
      const mid = window.innerHeight * 0.34;
      let cur = secs[0] || null;
      for (let i = 0; i < secs.length; i++) {
        const r = secs[i].getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) { cur = secs[i]; break; }
      }
      links.forEach(a => a.classList.toggle('on', !!cur && a.getAttribute('href') === '#' + cur.id));
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  window.U4 = {
    $, $$, clamp, el, svgEl, ICONS,
    mercatorProj, reliefProj, geoToPath,
    createTicker, makePopover, shapePath, initRailSpy,
    COLORS: {
      na: '#009E73', nl: '#E69F00', es: '#D55E00', zh: '#0072B2', qg: '#CC79A7', sky: '#56B4E9'
    }
  };
})();
