/* 幕 5｜擴張漣漪與棄留天平：荷蘭人走了以後，臺灣怎麼變成漢人農耕社會與清帝國的一府？
   互動：
   - 鏡頭一（1661–1683 屯田擴張）：直接拉開承天府周圍的金色「開墾前線環」，營盤地名與 1665 孔廟依序亮起、左上角人口點陣即時翻轉、越過大肚溪觸發 1670 沙轆社之役
   - 一鏡到底按鈕「推進到 1683 年：澎湖海戰與棄留抉擇 ▸」平滑拉遠鏡頭至臺灣海峽＋江浙閩粵四省，拖／點 4 枚歷史籌碼操作棄留天平，顯現 1684 臺灣府三縣版圖 */
(function () {
  'use strict';
  const stage = document.getElementById('s5Stage');
  if (!stage || !window.U4 || !window.U4D || typeof RELIEF === 'undefined' || typeof LANDS === 'undefined') return;

  const { el, svgEl, ICONS, geoToPath, makePopover, shapePath, clamp } = window.U4;
  const D = window.U4D.s5;

  /* 以等距修正（cos 23.6°）統一對齊 RELIEF.tw 與 LANDS.ea */
  const R = RELIEF.tw;
  const kx = Math.cos((23.6 * Math.PI) / 180);
  const cell = (R.lon1 - R.lon0) / R.w;
  const P = (lon, lat) => [((lon - R.lon0) / cell) * kx, (R.lat1 - lat) / cell];
  const imgW = R.w * kx, imgH = R.h;

  /* 兩個平滑鏡頭的 viewBox：鏡頭 1 聚焦臺灣西半部；鏡頭 2 拉遠至東南四省＋澎湖＋臺灣 */
  const cam1TL = P(119.55, 24.75), cam1BR = P(121.65, 22.30);
  const VB1 = [cam1TL[0], cam1TL[1], cam1BR[0] - cam1TL[0], cam1BR[1] - cam1TL[1]];

  const cam2TL = P(115.60, 26.60), cam2BR = P(122.40, 21.70);
  const VB2 = [cam2TL[0], cam2TL[1], cam2BR[0] - cam2TL[0], cam2BR[1] - cam2TL[1]];

  let phase = 1;       // 1 = 屯田擴張, 2 = 1683–1684 棄留抉擇
  let frontierKm = 28; // 10..170 km
  const chipSide = {};
  D.chips.forEach(c => { chipSide[c.id] = c.defaultSide; });

  const svg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: VB1.join(' '),
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': '1661 至 1684 年鄭氏屯田擴張與清初臺灣棄留戰略地圖'
  }, stage);

  /* 深色海圖背景＋東南沿海陸地（LANDS.ea）＋臺灣高程底圖 */
  svgEl('rect', { x: VB2[0] - 500, y: VB2[1] - 500, width: VB2[2] + 1000, height: VB2[3] + 1000, fill: '#0c1822' }, svg);
  svgEl('path', {
    d: geoToPath(LANDS.ea, P),
    fill: '#22333f', stroke: '#3a5366', 'stroke-width': '1.8'
  }, svg);
  svgEl('image', {
    href: R.src, x: 0, y: 0, width: imgW, height: imgH, preserveAspectRatio: 'none', opacity: '0.88'
  }, svg);

  /* ========== 階段 1 圖層：屯田開墾前線環＋營盤地名＋沙轆社衝突 ========== */
  const p1G = svgEl('g', {}, svg);
  const originP = P(120.205, 22.990); // 承天府
  const pxPerKm = Math.abs(P(120.205, 23.99)[1] - originP[1]) / 111;

  const frontRing = svgEl('circle', {
    cx: originP[0], cy: originP[1], r: frontierKm * pxPerKm,
    fill: 'rgba(230, 159, 0, 0.16)', stroke: '#f2c14e', 'stroke-width': '4', 'stroke-dasharray': '10 6'
  }, p1G);

  /* 沙轆社衝突警示波紋（前線 >= 140km 亮起） */
  const shaluP = P(120.566, 24.236);
  const shaluWarn = svgEl('g', { style: 'display:none' }, p1G);
  svgEl('circle', { cx: shaluP[0], cy: shaluP[1], r: 38, fill: 'rgba(213,94,0,0.32)', stroke: '#ff7b54', 'stroke-width': '3' }, shaluWarn);
  svgEl('circle', { cx: shaluP[0], cy: shaluP[1], r: 62, fill: 'none', stroke: '#ff7b54', 'stroke-width': '2', 'stroke-dasharray': '6 5' }, shaluWarn);

  const pop = makePopover(stage, 's5Pop');
  const campNodes = D.camps.map(c => {
    const pt = P(c.lon, c.lat);
    const g = svgEl('g', {
      class: 'svg-btn',
      transform: 'translate(' + pt[0].toFixed(1) + ',' + pt[1].toFixed(1) + ')',
      tabindex: '0', role: 'button', 'aria-label': c.name
    }, p1G);
    svgEl('circle', { r: 24, fill: 'transparent' }, g);
    const col = c.kind === 'conflict' ? '#D55E00' : c.kind === 'edu' ? '#56B4E9' : '#0072B2';
    const shp = c.kind === 'conflict' ? 'na' : 'zh';
    svgEl('path', { d: shapePath(shp, 9), fill: col, stroke: '#ffffff', 'stroke-width': '2' }, g);
    const dx = c.kind === 'conflict' ? -15 : 14;
    svgEl('text', {
      x: dx, y: 5, 'text-anchor': dx > 0 ? 'start' : 'end', class: 'map-lbl',
      'font-size': '16', text: c.name
    }, g);
    const open = () => pop.show({
      title: c.name,
      meta: c.kind === 'conflict' ? '1670 土地擴張衝突・大肚王國轄下' : '鄭氏時期屯田與文教紀錄',
      kind: 'record',
      html: '<p>' + c.txt + '</p>' +
        (c.kind === 'conflict' ? '<p>延伸閱讀：<a href="pingpu.html">平埔族群去哪裡了？</a></p>' : '<p>延伸閱讀：<a href="tuntian.html">從地名找回鄭氏的兵營</a></p>'),
      src: '蔣毓英《臺灣府志》；連橫《臺灣通史》；國立臺灣歷史博物館；文化部文資網'
    });
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    return { c, g };
  });

  /* 開墾前線拖曳把手（放在環的北側，可直接上下拉動） */
  const ringHandle = svgEl('g', {
    class: 'svg-btn', tabindex: '0', role: 'slider',
    'aria-label': '拉動金色開墾前線環（距離承天府 10 至 170 公里）',
    'aria-valuemin': '10', 'aria-valuemax': '170', 'aria-valuenow': String(frontierKm)
  }, p1G);
  svgEl('circle', { r: 30, fill: 'transparent' }, ringHandle);
  svgEl('circle', { r: 16, fill: '#f2c14e', stroke: '#0c1822', 'stroke-width': '3' }, ringHandle);
  svgEl('text', { x: 22, y: 6, class: 'map-lbl', fill: '#f2c14e', 'font-size': '16', text: '拉開開墾前線 ↑' }, ringHandle);

  /* ========== 階段 2 圖層：1683 澎湖海戰＋四省海防＋1684 臺灣府三縣＋棄留天平 ========== */
  const p2G = svgEl('g', { style: 'display:none' }, svg);

  /* 東南四省標註 */
  [['福建', 117.6, 25.4], ['廣東', 116.1, 23.4], ['浙江（北鄰江浙）', 119.8, 26.2]].forEach(([t, lo, la]) => {
    const p = P(lo, la);
    svgEl('text', { x: p[0], y: p[1], 'text-anchor': 'middle', class: 'map-lbl', 'font-size': '26', fill: '#9fb4c4', text: t }, p2G);
  });

  /* 1683 施琅澎湖海戰航線 */
  const xm = P(118.1, 24.45), ph = P(119.58, 23.57), tn = P(120.20, 23.00);
  svgEl('path', {
    d: 'M' + xm[0] + ',' + xm[1] + ' Q' + ((xm[0] + ph[0]) / 2) + ',' + (xm[1] + 40) + ' ' + ph[0] + ',' + ph[1] + ' L' + tn[0] + ',' + tn[1],
    fill: 'none', stroke: '#CC79A7', 'stroke-width': '5', 'stroke-dasharray': '12 8'
  }, p2G);
  svgEl('circle', { cx: ph[0], cy: ph[1], r: 14, fill: '#CC79A7', stroke: '#ffffff', 'stroke-width': '3' }, p2G);
  svgEl('text', { x: ph[0] - 20, y: ph[1] - 20, 'text-anchor': 'end', class: 'map-lbl', 'font-size': '24', fill: '#f4b8dc', text: '1683 施琅澎湖海戰勝鄭' }, p2G);

  /* 棄臺警告外力箭頭（偏向棄臺時顯示） */
  const dropWarnG = svgEl('g', { style: 'display:none' }, p2G);
  const w1 = P(122.2, 24.2), w2 = P(121.0, 23.7), w3 = P(118.4, 24.2);
  svgEl('path', {
    d: 'M' + w1[0] + ',' + w1[1] + ' L' + w2[0] + ',' + w2[1] + ' L' + w3[0] + ',' + w3[1],
    fill: 'none', stroke: '#ff6b52', 'stroke-width': '7', 'stroke-dasharray': '14 8'
  }, dropWarnG);
  svgEl('text', {
    x: w2[0], y: w2[1] - 32, 'text-anchor': 'middle', class: 'map-lbl', 'font-size': '24', fill: '#ff8f7a',
    text: '施琅警告：若棄臺，恐遭外人或海盜再據、威脅東南四省！'
  }, dropWarnG);

  /* 1684 臺灣府三縣版圖（偏向留臺時顯示） */
  const keepMapG = svgEl('g', {}, p2G);
  const cPoly = [[120.15, 24.10], [120.68, 24.10], [120.55, 22.35], [120.20, 22.55], [120.06, 23.15]].map(c => P(c[0], c[1]));
  svgEl('polygon', {
    points: cPoly.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '),
    fill: 'rgba(204, 121, 167, 0.35)', stroke: '#f4b8dc', 'stroke-width': '4'
  }, keepMapG);
  D.counties1684.forEach(ct => {
    const p = P(ct.lon, ct.lat);
    svgEl('path', { d: shapePath('qg', 12), transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')', fill: '#CC79A7', stroke: '#ffffff', 'stroke-width': '2.5' }, keepMapG);
    svgEl('text', { x: p[0] + 18, y: p[1] + 8, class: 'map-lbl', 'font-size': '22', fill: '#ffe3f3', text: ct.name }, keepMapG);
  });

  /* SVG 棄留天平（畫在海峽上方） */
  const balCenter = P(118.2, 22.7);
  const balG = svgEl('g', { transform: 'translate(' + balCenter[0].toFixed(1) + ',' + balCenter[1].toFixed(1) + ')' }, p2G);
  svgEl('rect', { x: -16, y: 20, width: 32, height: 110, rx: 6, fill: '#3a5366' }, balG);
  svgEl('rect', { x: -75, y: 120, width: 150, height: 18, rx: 6, fill: '#3a5366' }, balG);
  const balBeam = svgEl('g', { style: 'transition:transform 240ms ease-out' }, balG);
  svgEl('line', { x1: -140, y1: 0, x2: 140, y2: 0, stroke: '#f2c14e', 'stroke-width': '10', 'stroke-linecap': 'round' }, balBeam);
  svgEl('circle', { cx: -140, cy: 26, r: 32, fill: '#47210c', stroke: '#D55E00', 'stroke-width': '4' }, balBeam);
  svgEl('text', { x: -140, y: 34, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': '24', 'font-weight': '700', text: '棄' }, balBeam);
  svgEl('circle', { cx: 140, cy: 26, r: 32, fill: '#0f362c', stroke: '#009E73', 'stroke-width': '4' }, balBeam);
  svgEl('text', { x: 140, y: 34, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': '24', 'font-weight': '700', text: '留' }, balBeam);

  /* ========== 浮動 HUD ========== */
  const hudTop = el('div', { class: 'u4-hud-top' }, stage);

  /* 左上：人口翻轉點陣 HUD（階段 1 顯示） */
  const popHud = el('div', { class: 's5-pop-hud' }, hudTop);
  popHud.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<span class="u4-tag estimate">' + ICONS.doc + '學界推估：人口翻轉</span>' +
    '</div>' +
    '<div class="s5-dots" id="s5Dots" aria-hidden="true"></div>' +
    '<div id="s5PopTxt" aria-live="polite"></div>';

  /* 右上：階段標籤 */
  const topRight = el('div', { class: 'u4-pill-bar' }, hudTop);
  const stageTag = el('span', { class: 'u4-tag record', html: ICONS.doc + '1661–1683 鄭氏屯田與人口轉變' }, topRight);

  /* 底部 HUD：動態說明＋棄留籌碼（階段 2）＋一鏡切換主按鈕 */
  const hudBot = el('div', { class: 'u4-hud-bot' }, stage);
  const botLeft = el('div', { style: 'display:flex;flex-direction:column;gap:8px;max-width:680px' }, hudBot);
  const chipTray = el('div', { class: 's5-scale-chips', hidden: '' }, botLeft);
  const readout = el('div', { class: 's1-readout', 'aria-live': 'polite' }, botLeft);

  const camBtn = el('button', {
    type: 'button', class: 'u4-btn primary',
    html: '推進到 1683 年：澎湖海戰與棄留抉擇' + ICONS.arrowR
  }, hudBot);

  /* 更新階段 1 狀態 */
  function syncFrontier() {
    frontierKm = clamp(Math.round(frontierKm), 10, 170);
    const r = frontierKm * pxPerKm;
    frontRing.setAttribute('r', r.toFixed(1));
    ringHandle.setAttribute('transform', 'translate(' + originP[0].toFixed(1) + ',' + (originP[1] - r).toFixed(1) + ')');
    ringHandle.setAttribute('aria-valuenow', String(frontierKm));

    let litCount = 0;
    campNodes.forEach(({ c, g }) => {
      const on = frontierKm >= c.dist;
      g.setAttribute('opacity', on ? '1' : '0.28');
      if (on) litCount++;
    });

    const hitShalu = frontierKm >= 140;
    shaluWarn.style.display = hitShalu ? '' : 'none';

    /* 人口點陣（20 格：原民綠 vs 漢人藍，隨擴張進度從 1650s 翻轉至 1680） */
    const f = clamp((frontierKm - 10) / 140, 0, 1);
    const hanBlocks = Math.round(5 + f * 7); // 5/20 -> 12/20
    const dotsEl = popHud.querySelector('#s5Dots');
    dotsEl.innerHTML = Array.from({ length: 20 }, (_, i) =>
      '<i style="background:' + (i < hanBlocks ? '#0072B2' : '#009E73') + '"></i>'
    ).join('');
    popHud.querySelector('#s5PopTxt').innerHTML = f < 0.35
      ? '<b>1650 年代</b>：漢人約 3–5 萬，少於原住民族（受管 6–7 萬、全島可能十餘萬）。'
      : f < 0.75
        ? '<b>1660 年代</b>：鄭氏帶來軍民眷屬約 3.6–3.7 萬人，營盤屯田向南北展開。'
        : '<b>約 1680 年</b>：漢人估達 <b>11–12 萬人</b>，首度可能多於原住民族！';

    readout.innerHTML = hitShalu
      ? '<b style="color:#ff8f5e">前線觸及中部大肚王國（1670 沙轆社之役）！</b>1661 官令不許圈占現耕田卻未含獵場，劉國軒鎮壓沙轆社，餘眾退入內山。點地圖各點看史料！'
      : '<b>開墾半徑 ' + frontierKm + ' 公里</b>（亮起 ' + litCount + ' 處據點）：往上拉動金色圓點擴大屯田，看看田額 30,055 甲如何翻轉人口與土地！';
  }

  /* 拖曳金色開墾前線環 */
  let dragRing = false;
  ringHandle.addEventListener('pointerdown', e => {
    dragRing = true;
    ringHandle.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  ringHandle.addEventListener('pointermove', e => {
    if (!dragRing) return;
    const ctm = svg.getScreenCTM(); if (!ctm) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    const distPx = Math.hypot(p.x - originP[0], p.y - originP[1]);
    frontierKm = clamp(distPx / pxPerKm, 10, 170);
    syncFrontier();
  });
  ringHandle.addEventListener('pointerup', () => { dragRing = false; });
  ringHandle.addEventListener('pointercancel', () => { dragRing = false; });
  ringHandle.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); frontierKm += 15; syncFrontier(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); frontierKm -= 15; syncFrontier(); }
  });

  /* 更新階段 2 天平狀態 */
  function syncScale() {
    let keep = 0, drop = 0;
    D.chips.forEach(c => { if (chipSide[c.id] === 'keep') keep++; else drop++; });
    const tilt = clamp((keep - drop) * 7, -18, 18);
    balBeam.setAttribute('transform', 'rotate(' + tilt + ')');

    const isKeep = keep >= drop;
    keepMapG.style.display = isKeep ? '' : 'none';
    dropWarnG.style.display = isKeep ? 'none' : '';

    chipTray.innerHTML = '';
    D.chips.forEach(c => {
      const s = chipSide[c.id];
      const b = el('button', {
        type: 'button',
        class: 's5-chip',
        'data-side': s,
        text: c.label + (s === 'keep' ? '（放留臺）' : '（放棄臺）')
      }, chipTray);
      b.addEventListener('click', () => {
        chipSide[c.id] = s === 'keep' ? 'drop' : 'keep';
        readout.innerHTML = '<b>' + c.label + '</b>：' + c.desc;
        syncScale();
      });
    });

    if (isKeep) {
      readout.innerHTML = '<b style="color:#6ff0c4">天平偏向「留臺」（留 ' + keep + ' vs 棄 ' + drop + '）</b>：1684 年清廷採納施琅〈恭陳臺灣棄留疏〉，正式納入版圖設<b>臺灣府</b>（轄臺灣、鳳山、諸羅三縣）。點籌碼可切換棄留！';
    } else {
      readout.innerHTML = '<b style="color:#ff8f5e">天平偏向「棄臺」（棄 ' + drop + ' vs 留 ' + keep + '）</b>：清廷一度擬遷民棄地，施琅上疏警告若放棄恐遭外人或海盜占據、危及江浙閩粵四省！';
    }
  }

  /* 一鏡到底平滑切換 viewBox */
  function animateCamera(from, to) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      svg.setAttribute('viewBox', to.join(' '));
      return;
    }
    const t0 = performance.now(), dur = 420;
    function step(now) {
      const f = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - f, 3);
      const vb = from.map((v, i) => (v + (to[i] - v) * e).toFixed(1));
      svg.setAttribute('viewBox', vb.join(' '));
      if (f < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function setPhase(next) {
    const prev = phase;
    phase = next;
    pop.hide();
    if (phase === 1) {
      p1G.style.display = '';
      p2G.style.display = 'none';
      popHud.hidden = false;
      chipTray.hidden = true;
      stageTag.innerHTML = ICONS.doc + '1661–1683 鄭氏屯田與人口轉變';
      camBtn.innerHTML = '推進到 1683 年：澎湖海戰與棄留抉擇' + ICONS.arrowR;
      if (prev !== 1) animateCamera(VB2, VB1);
      syncFrontier();
    } else {
      p1G.style.display = 'none';
      p2G.style.display = '';
      popHud.hidden = true;
      chipTray.hidden = false;
      stageTag.innerHTML = ICONS.scale + '1683–1684 施琅〈恭陳臺灣棄留疏〉與設府';
      camBtn.innerHTML = ICONS.arrowL + '回到 1661–1683 屯田擴張';
      if (prev !== 2) animateCamera(VB1, VB2);
      syncScale();
    }
  }

  camBtn.addEventListener('click', () => setPhase(phase === 1 ? 2 : 1));
  setPhase(1);
})();
