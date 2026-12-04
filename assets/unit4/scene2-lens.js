/* 幕 2｜史料透視鏡：外來的大船來了，臺灣原本的主人只是被動挨打嗎？
   互動：可拖曳／鍵盤移動 220px 圓形「在地透視鏡」＋一鍵全開透視＋5 個年代脈衝切換（含 1664–1668 荷返雞籠）＋4 位在地主角短卡
   不退回規則：時間軸上原住民族村社（綠色三角形）一直都在，絕不消失 */
(function () {
  'use strict';
  const stage = document.getElementById('s2Stage');
  if (!stage || !window.U4 || !window.U4D || typeof RELIEF === 'undefined') return;

  const { el, svgEl, ICONS, reliefProj, makePopover, shapePath, clamp } = window.U4;
  const D = window.U4D.s2;

  const RP = reliefProj(RELIEF.tw, [119.3, 122.25, 21.85, 25.4]);
  const { P, x0, y0, VW, VH, imgW, imgH } = RP;

  let curEra = D.eras[0];
  let revealAll = false;
  /* 透視鏡位置（以舞台百分比 0..1 記錄，自動對應 SVG viewBox） */
  let lensFx = 0.50, lensFy = 0.48;
  const LENS_PX = 110;

  const svg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: x0 + ' ' + y0 + ' ' + VW + ' ' + VH,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': '1624 至 1668 年臺灣全島史料透視鏡地圖'
  }, stage);

  /* 底色海洋 */
  svgEl('rect', { x: x0 - 400, y: y0 - 400, width: VW + 800, height: VH + 800, fill: '#112a38' }, svg);

  /* 底圖 1：外來者視角（略暗地形＋半透明舊羊皮紙色迷霧，但保留淡綠原住民村社錨點確保「一直都在」） */
  svgEl('image', {
    href: RELIEF.tw.src, x: 0, y: 0, width: imgW, height: imgH, preserveAspectRatio: 'none', opacity: '0.62'
  }, svg);
  svgEl('rect', {
    x: x0 - 200, y: y0 - 200, width: VW + 400, height: VH + 400,
    fill: 'rgba(210, 198, 170, 0.36)', id: 's2Mist'
  }, svg);

  /* 常駐原住民村社淡標（確保未開透視鏡時村社也一直存在於時間軸地圖上） */
  const baseVilG = svgEl('g', { opacity: '0.78' }, svg);
  D.villages.forEach(v => {
    const pt = P(v.lon, v.lat);
    svgEl('path', {
      d: shapePath('na', 6),
      transform: 'translate(' + pt[0].toFixed(1) + ',' + pt[1].toFixed(1) + ')',
      fill: '#009E73', stroke: '#0c1822', 'stroke-width': '1.2',
      'data-lamei': v.isLamei ? '1' : '0'
    }, baseVilG);
  });

  /* clipPath 定義：圓形透視鏡 */
  const defs = svgEl('defs', {}, svg);
  const clip = svgEl('clipPath', { id: 's2Clip' }, defs);
  const clipCircle = svgEl('circle', { cx: x0 + VW * 0.5, cy: y0 + VH * 0.5, r: 165 }, clip);

  /* 透視鏡內顯影層：完整的原住民族世界 */
  const revealG = svgEl('g', { 'clip-path': 'url(#s2Clip)' }, svg);
  svgEl('image', {
    href: RELIEF.tw.src, x: 0, y: 0, width: imgW, height: imgH, preserveAspectRatio: 'none'
  }, revealG);

  /* 中央山脈與東部「外來政權管不到」區域 */
  const mtnPts = [[121.55, 24.55], [121.05, 24.25], [120.80, 23.60], [120.68, 22.85], [120.92, 22.35],
    [121.25, 22.80], [121.62, 23.85], [121.85, 24.55]].map(c => P(c[0], c[1]));
  svgEl('polygon', {
    points: mtnPts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '),
    fill: 'rgba(0, 158, 115, 0.28)', stroke: '#009E73', 'stroke-width': '2', 'stroke-dasharray': '7 5'
  }, revealG);
  const mtnLbl = P(121.18, 23.68);
  svgEl('text', {
    x: mtnLbl[0], y: mtnLbl[1], 'text-anchor': 'middle', class: 'map-lbl', fill: '#a9f5da',
    text: '山區與東部：外來政權管不到'
  }, revealG);

  /* 大肚王國聯盟範圍 */
  const daduP = P(120.57, 24.16);
  svgEl('ellipse', {
    cx: daduP[0], cy: daduP[1], rx: 46, ry: 58,
    fill: 'rgba(0, 158, 115, 0.26)', stroke: '#6ff0c4', 'stroke-width': '2.4'
  }, revealG);
  svgEl('text', {
    x: daduP[0] - 52, y: daduP[1] - 4, 'text-anchor': 'end', class: 'map-lbl', fill: '#a9f5da',
    text: '大肚王國聯盟'
  }, revealG);

  /* 北臺巴賽人海陸商道 */
  const basayRoute = [[121.43, 25.17], [121.52, 25.07], [121.74, 25.13], [121.92, 25.02], [121.82, 24.75]].map(c => P(c[0], c[1]));
  svgEl('path', {
    d: 'M' + basayRoute.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L'),
    fill: 'none', stroke: '#6ff0c4', 'stroke-width': '3', 'stroke-dasharray': '5 4'
  }, revealG);

  /* 1650 四集會區動態層 */
  const zone315G = svgEl('g', { style: 'display:none' }, revealG);
  [[120.32, 23.38, 62, '北部集會區'], [120.45, 22.65, 58, '南部集會區'],
   [121.50, 25.06, 54, '淡水集會區'], [121.12, 22.80, 42, '卑南集會區']].forEach(([lo, la, r, lb]) => {
    const p = P(lo, la);
    svgEl('circle', { cx: p[0], cy: p[1], r: r, fill: 'rgba(230,159,0,0.16)', stroke: '#f2c14e', 'stroke-width': '1.8', 'stroke-dasharray': '5 4' }, zone315G);
    svgEl('text', { x: p[0], y: p[1] - r - 6, 'text-anchor': 'middle', class: 'map-lbl', fill: '#f2c14e', text: lb }, zone315G);
  });

  /* 1636 地方會議連線 */
  const meetG = svgEl('g', { style: 'display:none' }, revealG);
  const ckP = P(120.20, 23.00);
  [[120.296, 23.07], [120.30, 23.13], [120.17, 23.17], [120.248, 23.19]].forEach(c => {
    const p = P(c[0], c[1]);
    svgEl('line', { x1: ckP[0], y1: ckP[1], x2: p[0], y2: p[1], stroke: '#f2c14e', 'stroke-width': '2', 'stroke-dasharray': '4 3' }, meetG);
  });

  /* 透視鏡內清楚呈現的原住民村社（三角形＋地名） */
  const revVilNodes = [];
  D.villages.forEach(v => {
    const p = P(v.lon, v.lat);
    const g = svgEl('g', { transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')' }, revealG);
    svgEl('path', { d: shapePath('na', 9), fill: '#009E73', stroke: '#ffffff', 'stroke-width': '1.8' }, g);
    if (!v.mountain) {
      const dx = v.lon > 121.3 ? 13 : -13;
      svgEl('text', {
        x: dx, y: 4, 'text-anchor': dx > 0 ? 'start' : 'end', class: 'map-lbl',
        text: v.name
      }, g);
    }
    revVilNodes.push({ v, g });
  });

  /* 鏡外始終可見的沿海歐洲／鄭氏城堡層 */
  const fortG = svgEl('g', {}, svg);

  /* 4 位在地主角徽章層 */
  const heroG = svgEl('g', {}, svg);
  const pop = makePopover(stage, 's2Pop');

  D.heroes.forEach(h => {
    const p = P(h.lon, h.lat);
    const g = svgEl('g', {
      class: 'svg-btn',
      transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')',
      tabindex: '0',
      role: 'button',
      'aria-label': '查看主角：' + h.name
    }, heroG);
    svgEl('circle', { r: 24, fill: 'transparent' }, g);
    svgEl('circle', { r: 13, fill: '#00684B', stroke: '#f2c14e', 'stroke-width': '2.4' }, g);
    svgEl('path', { d: shapePath('na', 6), fill: '#f2c14e' }, g);
    const side = h.lon > 121 ? -17 : 17;
    svgEl('text', {
      x: side, y: 4, 'text-anchor': side > 0 ? 'start' : 'end', class: 'map-lbl', fill: '#f2c14e',
      text: h.name.split('・')[0]
    }, g);
    const open = () => pop.show({ title: h.name, meta: h.meta, kind: h.kind, html: h.html, src: h.src });
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* 可拖曳的圓形透視鏡把手 */
  const handle = el('button', {
    type: 'button',
    class: 's2-lens-handle',
    'aria-label': '拖曳史料透視鏡，或用方向鍵移動透視鏡掃描臺灣全島'
  }, stage);
  el('span', { class: 's2-lens-hint', text: '拖動透視鏡掃描原住民世界' }, handle);

  function syncLens() {
    const rect = stage.getBoundingClientRect();
    const w = rect.width || 800, h = rect.height || 560;
    const px = clamp(lensFx * w, 44, w - 44);
    const py = clamp(lensFy * h, 44, h - 44);
    handle.style.left = px + 'px';
    handle.style.top = py + 'px';
    handle.hidden = revealAll;
    const mist = svg.querySelector('#s2Mist');
    if (mist) mist.setAttribute('opacity', revealAll ? '0' : '1');

    if (revealAll) {
      clipCircle.setAttribute('cx', x0 + VW / 2);
      clipCircle.setAttribute('cy', y0 + VH / 2);
      clipCircle.setAttribute('r', Math.max(VW, VH) * 1.4);
      return;
    }

    /* 把舞台 px 精準換算成 preserveAspectRatio="xMidYMid meet" 的 SVG 座標 */
    const scale = Math.min(w / VW, h / VH);
    const ox = (w - VW * scale) / 2;
    const oy = (h - VH * scale) / 2;
    const sx = x0 + (px - ox) / scale;
    const sy = y0 + (py - oy) / scale;
    clipCircle.setAttribute('cx', sx.toFixed(1));
    clipCircle.setAttribute('cy', sy.toFixed(1));
    clipCircle.setAttribute('r', (LENS_PX / scale).toFixed(1));
  }

  let dragging = false;
  handle.addEventListener('pointerdown', e => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  handle.addEventListener('pointermove', e => {
    if (!dragging) return;
    const r = stage.getBoundingClientRect();
    lensFx = clamp((e.clientX - r.left) / r.width, 0.08, 0.92);
    lensFy = clamp((e.clientY - r.top) / r.height, 0.12, 0.88);
    syncLens();
  });
  handle.addEventListener('pointerup', () => { dragging = false; });
  handle.addEventListener('pointercancel', () => { dragging = false; });
  handle.addEventListener('keydown', e => {
    const step = 0.04;
    if (e.key === 'ArrowLeft') { lensFx = clamp(lensFx - step, 0.08, 0.92); e.preventDefault(); syncLens(); }
    if (e.key === 'ArrowRight') { lensFx = clamp(lensFx + step, 0.08, 0.92); e.preventDefault(); syncLens(); }
    if (e.key === 'ArrowUp') { lensFy = clamp(lensFy - step, 0.12, 0.88); e.preventDefault(); syncLens(); }
    if (e.key === 'ArrowDown') { lensFy = clamp(lensFy + step, 0.12, 0.88); e.preventDefault(); syncLens(); }
  });
  /* 點地圖空白處也可直接把透視鏡滑過去 */
  stage.addEventListener('pointerdown', e => {
    if (revealAll || e.target.closest('button, .svg-btn, .u4-pop, .u4-hud-top, .u4-hud-bot')) return;
    const r = stage.getBoundingClientRect();
    lensFx = clamp((e.clientX - r.left) / r.width, 0.08, 0.92);
    lensFy = clamp((e.clientY - r.top) / r.height, 0.12, 0.88);
    syncLens();
  });

  /* 繪製指定年代 */
  function setEra(era) {
    curEra = era;
    fortG.innerHTML = '';
    era.forts.forEach(f => {
      const p = P(f.lon, f.lat);
      const col = window.U4.COLORS[f.who] || '#E69F00';
      const g = svgEl('g', { transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')' }, fortG);
      svgEl('path', { d: shapePath(f.who, 10), fill: col, stroke: '#ffffff', 'stroke-width': '2' }, g);
      const dx = f.lon > 121.5 ? 14 : -14;
      svgEl('text', {
        x: dx, y: f.name.indexOf('赤崁') >= 0 ? 18 : 4,
        'text-anchor': dx > 0 ? 'start' : 'end', class: 'map-lbl', text: f.name
      }, g);
    });

    zone315G.style.display = era.show315 ? '' : 'none';
    meetG.style.display = era.showMeet ? '' : 'none';

    revVilNodes.forEach(({ v, g }) => {
      if (v.isLamei) g.setAttribute('opacity', era.lameiDim ? '0.35' : '1');
    });
    baseVilG.querySelectorAll('[data-lamei="1"]').forEach(n => {
      n.setAttribute('opacity', era.lameiDim ? '0.35' : '1');
    });

    eraBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.era === era.id)));
    eraNote.innerHTML = '<b>' + era.label + '</b>：' + era.summary;
  }

  /* 頂部 HUD：5 個年代節點＋全開透視切換 */
  const hudTop = el('div', { class: 'u4-hud-top' }, stage);
  const eraBar = el('div', { class: 'u4-pill-bar s2-era-bar', role: 'group', 'aria-label': '選擇歷史年代' }, hudTop);
  const eraBtns = D.eras.map(era => {
    const b = el('button', {
      type: 'button', class: 'u4-btn', 'data-era': era.id, 'aria-pressed': 'false', text: era.label
    }, eraBar);
    b.addEventListener('click', () => setEra(era));
    return b;
  });

  const rightBar = el('div', { class: 'u4-pill-bar' }, hudTop);
  el('span', { class: 'u4-tag record', html: ICONS.doc + '史料紀錄' }, rightBar);
  const allBtn = el('button', {
    type: 'button', class: 'u4-btn', 'aria-pressed': 'false',
    html: ICONS.eye + '全開透視'
  }, rightBar);
  allBtn.addEventListener('click', () => {
    revealAll = !revealAll;
    allBtn.setAttribute('aria-pressed', String(revealAll));
    allBtn.innerHTML = (revealAll ? ICONS.lens + '改回圓形透視鏡' : ICONS.eye + '全開透視');
    syncLens();
  });

  /* 底部 HUD：形狀色票圖例＋年代摘要 */
  const hudBot = el('div', { class: 'u4-hud-bot' }, stage);
  const leg = el('div', { class: 's2-legend', 'aria-label': '圖例：顏色與形狀' }, hudBot);
  leg.innerHTML =
    '<span><svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><path d="' + shapePath('na', 8) + '" fill="#009E73"/></svg>原住民族村社（一直都在）</span>' +
    '<span><svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><path d="' + shapePath('nl', 8) + '" fill="#E69F00"/></svg>荷蘭</span>' +
    '<span><svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><path d="' + shapePath('es', 8) + '" fill="#D55E00"/></svg>西班牙</span>' +
    '<span><svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><path d="' + shapePath('zh', 8) + '" fill="#0072B2"/></svg>鄭氏</span>';

  const eraNote = el('div', { class: 's1-readout', 'aria-live': 'polite' }, hudBot);

  if (window.ResizeObserver) new ResizeObserver(syncLens).observe(stage);
  window.addEventListener('resize', syncLens);
  setEra(D.eras[0]);
  syncLens();
})();
