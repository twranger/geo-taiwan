/* 第四單元共用工具與互動歷史地圖引擎（方案丁 Antigravity）
   特色：海洋深淺漸層、經緯網格、海岸淺棚暈染、臺灣突出標示、指北針與動態比例尺、
   形狀＋色彩雙重編碼標記（44px 觸控熱區）、自動避讓標籤、流暢弧線與船隻航行動畫。 */
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const U4_RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 全單元共用 Okabe-Ito 色票（文字搭配符合對比規範） */
const NL = '#E69F00';
const ES = '#D55E00';
const ZH = '#0072B2';
const QG = '#CC79A7';
const NA = '#009E73';

/* 統一線條 SVG 圖示集（1.8px 圓角端點，全單元零 emoji） */
const U4_IC = {
  zoomIn: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11"/></svg>',
  zoomOut: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.5 10h11"/></svg>',
  home: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8V3.5H8M12 3.5h4.5V8M16.5 12v4.5H12M8 16.5H3.5V12"/></svg>',
  play: '<svg viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.6v10.8l8.5-5.4z"/></svg>',
  pause: '<svg viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="4" y="3.5" width="3.5" height="11" rx="1"/><rect x="10.5" y="3.5" width="3.5" height="11" rx="1"/></svg>',
  prev: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4L6 9l5 5"/></svg>',
  next: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4l5 5-5 5"/></svg>',
  check: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.5l3.5 3.5 7.5-8"/></svg>',
  cross: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5l9 9M13.5 4.5l-9 9"/></svg>',
  refresh: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 9a5.5 5.5 0 1 1-1.6-3.9L14.5 6.5M14.5 3.2v3.3h-3.3"/></svg>',
  lens: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5"/><path d="M12 12l3.5 3.5"/></svg>',
  curtain: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2.5v13M5.5 6L2.5 9l3 3M12.5 6l3 3-3 3"/></svg>',
  fort: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17V8l3-2.5L9 8l2-2.5L14 8l3-2.5V17z"/><path d="M8 17v-4h4v4"/></svg>',
  ship: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 13h15l-2.5 4h-10z"/><path d="M10 13V3.5l5.5 6H10"/></svg>',
  sound: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3l4-3.5v11L6 11H3zM13 6.5a3.5 3.5 0 0 1 0 5"/></svg>',
  wave: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 7c2-2 4-2 6 0s4 2 6 0M2 11.5c2-2 4-2 6 0s4 2 6 0"/></svg>',
  tag: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V3.5h5.5l6.5 6.5-5.5 5.5z"/><circle cx="6.2" cy="6.2" r="1"/></svg>',
  timer: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="10" r="5.5"/><path d="M9 7.2V10l2 1.4M7 2.5h4"/></svg>',
  rotL: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 9a4.8 4.8 0 1 0 1.4-3.4L4 7.5M4 4v3.5h3.5"/></svg>',
  rotR: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 9a4.8 4.8 0 1 1-1.4-3.4L14 7.5M14 4v3.5h-3.5"/></svg>',
  pin: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 16s5-4.6 5-8.8a5 5 0 1 0-10 0C4 11.4 9 16 9 16z"/><circle cx="9" cy="7.2" r="1.7"/></svg>'
};

let _u4DefSeq = 0;

/* 海洋漸層與箭頭定義 */
function ensureOceanDefs(svg) {
  let defs = svg.select('defs');
  if (defs.empty()) defs = svg.append('defs');
  const id = 'u4sea-' + (++_u4DefSeq);
  const grad = defs.append('radialGradient').attr('id', id).attr('cx', '48%').attr('cy', '42%').attr('r', '72%');
  grad.append('stop').attr('offset', '0%').attr('stop-color', 'var(--u4-sea-hi)');
  grad.append('stop').attr('offset', '100%').attr('stop-color', 'var(--u4-sea-lo)');
  return { defs, oceanId: id };
}

function addArrowMarker(defs, id, color, size = 5.5) {
  const m = defs.append('marker')
    .attr('id', id)
    .attr('viewBox', '0 0 10 10')
    .attr('refX', 8)
    .attr('refY', 5)
    .attr('markerWidth', size)
    .attr('markerHeight', size)
    .attr('orient', 'auto');
  m.append('path').attr('d', 'M1,1.5 L9,5 L1,8.5 L3,5 Z').attr('fill', color);
  return id;
}

/* 指北針（SVG HUD，不隨縮放變形） */
function addCompass(svg, x, y) {
  const g = svg.append('g').attr('class', 'u4-compass').attr('transform', `translate(${x},${y})`).attr('pointer-events', 'none');
  g.append('circle').attr('r', 16);
  g.append('path').attr('d', 'M0,-12 L4,2 L0,-1 L-4,2 Z');
  g.append('path').attr('d', 'M0,12 L3,2 L0,4 L-3,2 Z').attr('opacity', 0.3);
  g.append('text').attr('y', -18).text('N');
  return g;
}

/* 動態比例尺（依目前縮放倍率 k 即時換算公里數） */
function addScaleBar(svg, x, y, pxPerKmAt1) {
  const g = svg.append('g').attr('class', 'u4-scale').attr('transform', `translate(${x},${y})`).attr('pointer-events', 'none');
  const bg = g.append('rect').attr('x', -8).attr('y', -18).attr('height', 26).attr('rx', 6);
  const ln = g.append('line').attr('x1', 0).attr('y1', 0).attr('y2', 0);
  const t0 = g.append('line').attr('x1', 0).attr('y1', -4).attr('x2', 0).attr('y2', 2);
  const t1 = g.append('line').attr('y1', -4).attr('y2', 2);
  const txt = g.append('text').attr('y', -6);
  const STEPS = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
  function update(k) {
    const pxPerKm = pxPerKmAt1 * k;
    let km = STEPS[0];
    for (const s of STEPS) {
      if (s * pxPerKm <= 115) km = s;
    }
    const w = Math.max(36, Math.min(120, km * pxPerKm));
    ln.attr('x2', w);
    t1.attr('x1', w).attr('x2', w);
    txt.attr('x', w / 2).attr('text-anchor', 'middle').text(km >= 1000 ? `${km / 1000} 千公里` : `${km} 公里`);
    bg.attr('width', w + 16);
  }
  update(1);
  return { g, update };
}

/* 判斷 GeoJSON 多邊形是否為臺灣本島（供平面地圖溫和突出顯示） */
function isTaiwanFeat(f) {
  const b = d3.geoBounds(f);
  if (!b) return false;
  const [[x0, y0], [x1, y1]] = b;
  return x0 > 119.5 && x1 < 122.4 && y0 > 21.5 && y1 < 25.6 && (y1 - y0) > 1.2;
}

/* 臺灣地形底圖（Copernicus GLO-30 數值地表模型 + 指北針 + 動態比例尺） */
function reliefMap(svgSel, opts = {}) {
  const R = opts.relief || RELIEF.tw;
  const kx = Math.cos(23.6 * Math.PI / 180);
  const cell = (R.lon1 - R.lon0) / R.w;
  const P = (lon, lat) => [(lon - R.lon0) / cell * kx, (R.lat1 - lat) / cell];
  const c = opts.crop || [R.lon0, R.lon1, R.lat0, R.lat1];
  const a = P(c[0], c[3]), b = P(c[1], c[2]);
  const VW = b[0] - a[0], VH = b[1] - a[1];

  const svg = d3.select(svgSel).attr('viewBox', `0 0 ${VW} ${VH}`);
  svg.selectAll('*').remove();
  const { oceanId } = ensureOceanDefs(svg);
  svg.append('rect').attr('width', VW).attr('height', VH).attr('fill', `url(#${oceanId})`);

  const g = svg.append('g');
  const inner = g.append('g').attr('transform', `translate(${-a[0]},${-a[1]})`);

  /* 細緻經緯線（每 1 度） */
  const gratG = inner.append('g').attr('class', 'u4-grat-layer');
  for (let lon = Math.ceil(c[0]); lon <= Math.floor(c[1]); lon++) {
    const p0 = P(lon, c[3]), p1 = P(lon, c[2]);
    gratG.append('line').attr('class', 'u4-grat').attr('x1', p0[0]).attr('y1', p0[1]).attr('x2', p1[0]).attr('y2', p1[1]);
  }
  for (let lat = Math.ceil(c[2]); lat <= Math.floor(c[3]); lat++) {
    const p0 = P(c[0], lat), p1 = P(c[1], lat);
    gratG.append('line').attr('class', 'u4-grat').attr('x1', p0[0]).attr('y1', p0[1]).attr('x2', p1[0]).attr('y2', p1[1]);
  }

  const img = inner.append('image')
    .attr('href', opts.src || R.src)
    .attr('x', 0).attr('y', 0)
    .attr('width', R.w * kx).attr('height', R.h)
    .attr('preserveAspectRatio', 'none');

  /* 每公里對應的 viewBox 單位（1 度緯度 ≈ 111.2 km） */
  const pxPerKmAt1 = (1 / cell) / 111.2;
  const scaleBar = opts.noScale ? null : addScaleBar(svg, 22, VH - 22, pxPerKmAt1);
  if (!opts.noCompass) addCompass(svg, 34, 42);

  let K = 1, S = 1;
  const pinScale = () => Math.min(1.05, Math.max(S, 0.68)) / (K * S);
  const upd = () => {
    const sc = pinScale();
    svg.selectAll('.zs').attr('transform', function () {
      const p = this.dataset.p.split(',');
      return `translate(${p[0]},${p[1]}) scale(${sc})`;
    });
  };

  const z = d3.zoom()
    .scaleExtent([1, opts.maxZoom || 8])
    .translateExtent([[0, 0], [VW, VH]])
    .extent([[0, 0], [VW, VH]])
    .on('zoom', e => {
      K = e.transform.k;
      g.attr('transform', e.transform);
      upd();
      if (scaleBar) scaleBar.update(K);
      if (opts.onZoom) opts.onZoom(K);
    });

  svg.call(z).on('dblclick.zoom', null);
  new ResizeObserver(() => {
    const r = svg.node().getBoundingClientRect();
    if (r.width && r.height) {
      S = Math.min(r.width / VW, r.height / VH);
      upd();
      if (opts.onZoom) opts.onZoom(K);
    }
  }).observe(svg.node());

  return {
    svg, g: inner, P, VW, VH, img,
    k: () => K, s: () => S,
    zoomIn: () => svg.transition().duration(U4_RM() ? 0 : 280).call(z.scaleBy, 1.6),
    zoomOut: () => svg.transition().duration(U4_RM() ? 0 : 280).call(z.scaleBy, 1 / 1.6),
    home: () => svg.transition().duration(U4_RM() ? 0 : 480).call(z.transform, d3.zoomIdentity),
    flyTo: (lon, lat, k) => {
      const p = P(lon, lat);
      svg.transition().duration(U4_RM() ? 0 : 620)
        .call(z.transform, d3.zoomIdentity.translate(VW / 2, VH / 2).scale(k).translate(-(p[0] - a[0]), -(p[1] - a[1])));
    },
    pin: (lon, lat) => {
      const p = P(lon, lat);
      return inner.append('g')
        .attr('class', 'zs')
        .attr('data-p', p.join(','))
        .attr('transform', `translate(${p[0]},${p[1]}) scale(${pinScale()})`);
    }
  };
}

/* 世界與東亞平面地圖（含海洋漸層、經緯網、海岸淺棚、臺灣突出、指北針） */
function flatMap(svgSel, feats, proj, opts = {}) {
  const svg = d3.select(svgSel);
  const W = +svg.attr('data-w') || 780;
  const H = +svg.attr('data-h') || 460;
  svg.attr('viewBox', `0 0 ${W} ${H}`);
  svg.selectAll('*').remove();

  const { defs, oceanId } = ensureOceanDefs(svg);
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', `url(#${oceanId})`);

  const g = svg.append('g');
  const path = d3.geoPath(proj);

  /* 經緯線 */
  const step = opts.gratStep || (feats === LANDS.world ? [30, 30] : [10, 10]);
  g.append('path')
    .datum(d3.geoGraticule().step(step)())
    .attr('class', 'u4-grat')
    .attr('d', path);

  /* 海岸淺棚暈染層 + 陸地層 */
  const landG = g.append('g').attr('class', 'u4-lands');
  landG.selectAll('path.land-shelf')
    .data(feats).join('path')
    .attr('class', 'land-shelf')
    .attr('d', path);

  landG.selectAll('path.land')
    .data(feats).join('path')
    .attr('class', d => isTaiwanFeat(d) ? 'land land-tw' : 'land')
    .attr('d', path);

  if (!opts.noCompass) addCompass(svg, 28, 38);

  /* 區域地圖加動態比例尺（依畫面中心緯度估算） */
  let scaleBar = null;
  if (opts.scale && proj) {
    const p1 = proj([120, 23.5]), p2 = proj([121, 23.5]);
    if (p1 && p2) {
      const pxPerKm = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / (111.2 * Math.cos(23.5 * Math.PI / 180));
      scaleBar = addScaleBar(svg, 20, H - 18, pxPerKm);
    }
  }

  let K = 1, S = 1;
  const pinScale = () => Math.min(1.05, Math.max(S, 0.72)) / (K * S);
  const upd = () => {
    const sc = pinScale();
    svg.selectAll('.zs').attr('transform', function () {
      const p = this.dataset.p.split(',');
      return `translate(${p[0]},${p[1]}) scale(${sc})`;
    });
  };

  const z = d3.zoom()
    .scaleExtent([1, opts.maxZoom || 6])
    .translateExtent([[0, 0], [W, H]])
    .extent([[0, 0], [W, H]])
    .on('zoom', e => {
      K = e.transform.k;
      g.attr('transform', e.transform);
      upd();
      if (scaleBar) scaleBar.update(K);
      if (opts.onZoom) opts.onZoom(K);
    });

  svg.call(z).on('dblclick.zoom', null);
  new ResizeObserver(() => {
    const r = svg.node().getBoundingClientRect();
    if (r.width && r.height) {
      S = Math.min(r.width / W, r.height / H);
      upd();
      if (opts.onZoom) opts.onZoom(K);
    }
  }).observe(svg.node());

  return {
    svg, g, defs, path, proj, W, H,
    k: () => K,
    zoomIn: () => svg.transition().duration(U4_RM() ? 0 : 280).call(z.scaleBy, 1.6),
    zoomOut: () => svg.transition().duration(U4_RM() ? 0 : 280).call(z.scaleBy, 1 / 1.6),
    home: () => svg.transition().duration(U4_RM() ? 0 : 480).call(z.transform, d3.zoomIdentity),
    flyTo: (lon, lat, k = 2.4) => {
      const p = proj([lon, lat]);
      if (!p) return;
      svg.transition().duration(U4_RM() ? 0 : 620)
        .call(z.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-p[0], -p[1]));
    },
    pin: (lon, lat) => {
      const p = proj([lon, lat]);
      return g.append('g')
        .attr('class', 'zs')
        .attr('data-p', p.join(','))
        .attr('transform', `translate(${p[0]},${p[1]}) scale(${pinScale()})`);
    },
    sc: () => K * S / Math.min(1.05, Math.max(S, 0.72))
  };
}

/* 縮放工具列＋可選快速視角按鈕（零 emoji，44x44px 觸控目標） */
function zoomButtons(box, api, presets) {
  if (!box) return;
  const old = box.querySelector('.zoomer');
  if (old) old.remove();
  const z = document.createElement('div');
  z.className = 'zoomer';
  z.innerHTML = `<button type="button" aria-label="放大地圖">${U4_IC.zoomIn}</button>` +
    `<button type="button" aria-label="縮小地圖">${U4_IC.zoomOut}</button>` +
    `<button type="button" aria-label="回到整張地圖">${U4_IC.home}</button>`;
  const [bi, bo, bh] = z.querySelectorAll('button');
  bi.onclick = api.zoomIn;
  bo.onclick = api.zoomOut;
  bh.onclick = api.home;
  box.appendChild(z);

  if (presets && presets.length) {
    const oldBar = box.querySelector('.cam-bar');
    if (oldBar) oldBar.remove();
    const bar = document.createElement('div');
    bar.className = 'cam-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '地圖視角切換');
    bar.innerHTML = presets.map((p, i) => `<button type="button" data-p="${i}" aria-pressed="${i === 0}">${p.label}</button>`).join('');
    bar.addEventListener('click', e => {
      const b = e.target.closest('button[data-p]');
      if (!b) return;
      const idx = +b.dataset.p;
      bar.querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-pressed', String(k === idx)));
      const p = presets[idx];
      if (p.home) api.home();
      else api.flyTo(p.lon, p.lat, p.k);
    });
    box.appendChild(bar);
  }
}

/* 地圖標記：支援不同形狀（圓、三角、菱形、方形、星堡）＋ 44px 無障礙觸控熱區 */
function marker(api, lon, lat, o = {}) {
  const r = o.r || 7.5;
  const m = api.pin(lon, lat)
    .attr('class', 'zs mk' + (o.cls ? ' ' + o.cls : ''))
    .attr('tabindex', o.interactive === false ? null : 0)
    .attr('role', o.interactive === false ? null : 'button')
    .attr('aria-label', o.label || '');

  if (o.interactive !== false) {
    m.append('circle').attr('class', 'mk-hit').attr('r', 22);
  }
  m.append('circle').attr('class', 'ring').attr('r', r + 5.5);

  const fill = o.color || 'var(--typhoon)';
  const shape = o.shape || 'circle';
  if (shape === 'triangle') {
    m.append('path').attr('class', 'mk-shape dot')
      .attr('d', `M0,${-r * 1.25} L${r * 1.15},${r * 0.9} L${-r * 1.15},${r * 0.9} Z`)
      .attr('fill', fill);
  } else if (shape === 'diamond') {
    m.append('path').attr('class', 'mk-shape dot')
      .attr('d', `M0,${-r * 1.2} L${r * 1.2},0 L0,${r * 1.2} L${-r * 1.2},0 Z`)
      .attr('fill', fill);
  } else if (shape === 'square') {
    m.append('rect').attr('class', 'mk-shape dot')
      .attr('x', -r * 0.9).attr('y', -r * 0.9)
      .attr('width', r * 1.8).attr('height', r * 1.8)
      .attr('rx', 2.5).attr('fill', fill);
  } else if (shape === 'fort') {
    const s = r * 1.25;
    m.append('path').attr('class', 'mk-shape dot')
      .attr('d', `M0,${-s} L${s * 0.36},${-s * 0.36} L${s},0 L${s * 0.36},${s * 0.36} L0,${s} L${-s * 0.36},${s * 0.36} L${-s},0 L${-s * 0.36},${-s * 0.36} Z`)
      .attr('fill', fill);
  } else {
    m.append('circle').attr('class', 'mk-shape dot').attr('r', r).attr('fill', fill);
  }

  if (o.text !== false && o.label) {
    const t = m.append('text').text(o.label).attr('dy', '0.35em');
    const pad = r + 7;
    if (o.side === 'l') t.attr('x', -pad).attr('text-anchor', 'end');
    else if (o.side === 't') t.attr('y', -pad - 4).attr('dy', 0).attr('text-anchor', 'middle');
    else if (o.side === 'b') t.attr('y', pad + 12).attr('dy', 0).attr('text-anchor', 'middle');
    else if (o.side === 'tl') t.attr('x', -pad * 0.7).attr('y', -pad * 0.7).attr('text-anchor', 'end');
    else if (o.side === 'tr') t.attr('x', pad * 0.7).attr('y', -pad * 0.7).attr('text-anchor', 'start');
    else if (o.side === 'bl') t.attr('x', -pad * 0.7).attr('y', pad * 0.9 + 6).attr('text-anchor', 'end');
    else if (o.side === 'br') t.attr('x', pad * 0.7).attr('y', pad * 0.9 + 6).attr('text-anchor', 'start');
    else t.attr('x', pad).attr('text-anchor', 'start');
  }

  if (o.onClick) {
    m.on('click', o.onClick);
    m.on('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        o.onClick(e);
      }
    });
  }
  return m;
}

/* 雙層白邊＋流暢描繪動畫的航線繪製工具（可選擇附帶航行帆船剪影） */
function animateRoute(layer, pathD, opts = {}) {
  const color = opts.color || ZH;
  const duration = U4_RM() ? 0 : (opts.duration ?? 850);
  const delay = U4_RM() ? 0 : (opts.delay || 0);
  const g = layer.append('g').attr('class', opts.cls || 'u4-route-g');

  if (!opts.noCasing) {
    g.append('path').attr('class', 'route-case').attr('d', pathD)
      .attr('opacity', opts.muted ? 0.25 : 0.75);
  }
  const p = g.append('path')
    .attr('class', 'route' + (opts.dash ? ' dash' : '') + (opts.muted ? ' muted' : ''))
    .attr('stroke', color)
    .attr('d', pathD);

  if (opts.width) p.attr('stroke-width', opts.width);
  if (opts.markerEnd) p.attr('marker-end', `url(#${opts.markerEnd})`);

  const node = p.node();
  const L = node ? node.getTotalLength() : 0;
  if (L > 0 && !opts.dash && duration > 0) {
    p.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L)
      .transition().delay(delay).duration(duration).ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0)
      .on('end', () => p.attr('stroke-dasharray', null));
  }

  /* 可選帆船沿著路線滑行一次（播完停駐或移除，閒置時零 CPU） */
  if (opts.ship && L > 20 && !U4_RM()) {
    const ship = g.append('g').attr('class', 'u4-ship-icon').attr('pointer-events', 'none');
    ship.append('path').attr('d', 'M-7,2 L7,2 L5,6 L-5,6 Z').attr('fill', color).attr('stroke', '#fff').attr('stroke-width', 1);
    ship.append('path').attr('d', 'M0,2 L0,-8 L6,-1 Z').attr('fill', '#fff').attr('stroke', color).attr('stroke-width', 1);
    const startPt = node.getPointAtLength(0);
    ship.attr('transform', `translate(${startPt.x},${startPt.y})`).attr('opacity', 0);
    ship.transition().delay(delay).duration(120).attr('opacity', 1)
      .transition().duration(duration).ease(d3.easeCubicOut)
      .attrTween('transform', () => t => {
        const pt = node.getPointAtLength(t * L);
        return `translate(${pt.x},${pt.y})`;
      })
      .on('end', () => {
        if (!opts.keepShip) ship.transition().duration(250).attr('opacity', 0).remove();
      });
  }
  return { g, path: p, length: L };
}

/* 兩點間優雅弧線（支援地理座標或像素座標） */
function geoCurve(proj, a, b, bend = 0.16) {
  const p = proj(a), q = proj(b);
  const mx = (p[0] + q[0]) / 2 + (q[1] - p[1]) * bend;
  const my = (p[1] + q[1]) / 2 - (q[0] - p[0]) * bend;
  return `M${p[0]},${p[1]} Q${mx},${my} ${q[0]},${q[1]}`;
}
function pxCurve(p, q, bend = 0.16) {
  const mx = (p[0] + q[0]) / 2 + (q[1] - p[1]) * bend;
  const my = (p[1] + q[1]) / 2 - (q[0] - p[0]) * bend;
  return `M${p[0]},${p[1]} Q${mx},${my} ${q[0]},${q[1]}`;
}
/* 一次性擴散波紋（事件發生時即時提示，播完即移除，閒置零耗能） */
function mapRipple(layer, x, y, color = '#D55E00', maxR = 30) {
  if (U4_RM()) return;
  layer.append('circle').attr('cx', x).attr('cy', y).attr('r', 4)
    .attr('fill', 'none').attr('stroke', color).attr('stroke-width', 3).attr('opacity', 0.9)
    .attr('pointer-events', 'none')
    .transition().duration(700).ease(d3.easeCubicOut)
    .attr('r', maxR).attr('opacity', 0).remove();
}

/* 自動避讓重疊標籤 */
function declutterLabels(svgEl, markers, priorityIdx = -1) {
  if (!svgEl || !markers || !markers.length) return;
  const sb = svgEl.getBoundingClientRect();
  if (!sb.width) return;
  const boxes = [];
  const order = markers.map((_, i) => i).filter(i => markers[i]).sort((a, b) => (b === priorityIdx) - (a === priorityIdx));
  order.forEach(i => {
    const m = markers[i];
    const t = m.select('text');
    if (t.empty()) return;
    t.style('display', null);
    const r = t.node().getBoundingClientRect();
    const dot = m.select('.dot').node();
    const d = dot ? dot.getBoundingClientRect() : null;
    if (!r.width) return;
    if (r.left < sb.left - 4 || r.right > sb.right + 4 || r.top < sb.top - 4 || r.bottom > sb.bottom + 4) {
      if (i !== priorityIdx) { t.style('display', 'none'); return; }
    }
    const pad = 2;
    const hit = boxes.some(b => !(r.right + pad < b.left || r.left - pad > b.right || r.bottom + pad < b.top || r.top - pad > b.bottom));
    if (hit && i !== priorityIdx) {
      t.style('display', 'none');
    } else {
      boxes.push(r);
    }
    if (d) boxes.push(d);
  });
}

/* 小測驗元件（含進度條與無障礙標記） */
function quiz(box, scoreEl, QZ, progEl) {
  const st = {};
  const draw = () => {
    box.innerHTML = QZ.map((z, i) => `
      <article class="panel pad qcard" data-q="${i}">
        <div class="qn">第 ${i + 1} 題</div>
        <h3>${z.q}</h3>
        <div class="qopts">${z.o.map((o, j) => `<button type="button" class="qo" data-j="${j}"><span>${o}</span><span class="qo-mark" aria-hidden="true"></span></button>`).join('')}</div>
        <div class="qfb" aria-live="polite"></div>
      </article>`).join('');
    score();
  };
  const score = () => {
    const n = Object.keys(st).length;
    const c = Object.values(st).filter(Boolean).length;
    scoreEl.textContent = n ? `已答 ${n} / ${QZ.length} 題，答對 ${c} 題` : `共 ${QZ.length} 題`;
    if (progEl) progEl.style.width = (n / QZ.length * 100) + '%';
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('.qo');
    if (!b) return;
    const card = b.closest('.qcard');
    const i = +card.dataset.q;
    if (i in st) return;
    const j = +b.dataset.j;
    const ok = j === QZ[i].a;
    st[i] = ok;
    card.querySelectorAll('.qo').forEach((x, k) => {
      const mk = x.querySelector('.qo-mark');
      if (k === QZ[i].a) {
        x.classList.add('right');
        mk.textContent = '正確答案';
      } else if (k === j) {
        x.classList.add('wrong');
        mk.textContent = '你選的';
      }
      x.disabled = true;
    });
    card.querySelector('.qfb').innerHTML = (ok ? '<b class="ok">答對了！</b> ' : '<b class="no">再想想。</b> ') + QZ[i].e;
    score();
  });
  draw();
  return () => {
    for (const k in st) delete st[k];
    draw();
  };
}

/* 章節導覽列捲動監聽 */
function railSpy() {
  const links = $$('#rail a');
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  let raf = 0;
  const set = () => {
    raf = 0;
    const mid = innerHeight * 0.35;
    let cur = secs[0] || null;
    secs.forEach(x => {
      const r = x.getBoundingClientRect();
      if (r.top <= mid) cur = x;
    });
    links.forEach(a => a.classList.toggle('on', !!cur && a.getAttribute('href') === '#' + cur.id));
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(set); }, { passive: true });
  set();
}

/* 簡潔折線圖（模擬結果比較用） */
function lineChart(svgSel, series, opt) {
  const svg = d3.select(svgSel);
  const W = opt.w || 640, H = opt.h || 230, M = { l: 48, r: 24, t: 22, b: 32 };
  svg.attr('viewBox', `0 0 ${W} ${H}`).selectAll('*').remove();
  const x = d3.scaleLinear().domain(opt.x).range([M.l, W - M.r]);
  const y = d3.scaleLinear().domain(opt.y).range([H - M.b, M.t]);

  /* 細淡水平參考線 */
  y.ticks(4).forEach(v => {
    svg.append('line').attr('x1', M.l).attr('x2', W - M.r).attr('y1', y(v)).attr('y2', y(v))
      .attr('stroke', 'var(--line)').attr('stroke-dasharray', '3 3');
  });
  svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - M.b})`)
    .call(d3.axisBottom(x).ticks(opt.xt || 6).tickFormat(opt.xf || (d => d)));
  svg.append('g').attr('class', 'ax').attr('transform', `translate(${M.l},0)`)
    .call(d3.axisLeft(y).ticks(4));

  series.forEach(s => {
    const p = svg.append('path')
      .attr('d', d3.line().x(pt => x(pt[0])).y(pt => y(pt[1])).curve(d3.curveMonotoneX)(s.pts))
      .attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.w || 3)
      .attr('stroke-dasharray', s.dash || null);
    if (s.label) {
      const l = s.pts[s.pts.length - 1];
      svg.append('text').attr('x', x(l[0]) - 4).attr('y', y(l[1]) - 8)
        .attr('text-anchor', 'end').attr('font-size', 13).attr('font-weight', 700)
        .attr('fill', s.color).text(s.label);
    }
    return p;
  });
  if (opt.ylab) {
    svg.append('text').attr('x', M.l).attr('y', M.t - 6).attr('font-size', 13).attr('fill', 'var(--muted)').text(opt.ylab);
  }
  return { x, y, svg };
}
