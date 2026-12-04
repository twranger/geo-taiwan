/* 幕 7｜史料實境與視角濾鏡：同一段歷史，為什麼不同的人說法不一樣？我們怎麼查證？
   三個實體捲軸標本桌：
   - 捲軸 A：17 世紀真古圖放大鏡（1626 西班牙大員情報圖縮放平移取證、1630 vs 1654 北臺古圖疊層刮幕、1669 赫波特圍城版畫）
   - 捲軸 B：鄭成功足跡「真／傳」光學濾鏡地圖（拉動濾鏡掃過全島，傳說轉虛線、史實留實心）
   - 捲軸 C：立場組句台＋查證三問實戰卡（福爾摩沙名稱、鄭軍人數） */
(function () {
  'use strict';
  const stage = document.getElementById('s7Stage');
  if (!stage || !window.U4 || !window.U4D || typeof RELIEF === 'undefined') return;

  const { el, svgEl, ICONS, reliefProj, makePopover, clamp } = window.U4;
  const D = window.U4D.s7;

  stage.classList.add('tall', 's7-workbench');

  /* 頂部三捲軸選擇列 */
  const bar = el('div', { class: 's7-scroll-bar', role: 'group', 'aria-label': '選擇歷史檢驗台標本捲軸' }, stage);
  const SCROLLS = [
    ['maps', '捲軸 A：17 世紀真古圖放大鏡'],
    ['koxinga', '捲軸 B：鄭成功真／傳濾鏡地圖'],
    ['persp', '捲軸 C：立場組句台與查證三問']
  ];
  const scrollBtns = SCROLLS.map(([k, lb], i) => el('button', {
    type: 'button', class: 'u4-btn', 'data-sc': k, 'aria-pressed': String(i === 0), text: lb
  }, bar));

  const body = el('div', { style: 'position:relative;width:100%;height:100%;overflow:hidden' }, stage);
  const pop = makePopover(body, 's7Pop');

  /* ==================== 捲軸 A：17 世紀真古圖放大鏡 ==================== */
  const paneA = el('div', { class: 's7-pane' }, body);
  const imgStage = el('div', { class: 's7-img-wrap' }, paneA);
  const imgInner = el('div', { class: 's7-img-inner' }, imgStage);
  const errBox = el('div', { class: 's7-err', hidden: '' }, paneA);

  /* 1630 vs 1654 疊層刮幕容器 */
  const cmpWrap = el('div', { class: 'u4-layer', hidden: '', style: 'background:#14110c' }, paneA);

  let curMapIdx = 0;
  let zoom = 1, panX = 0, panY = 0;

  function applyImgTransform() {
    imgInner.style.transform = 'translate(' + panX.toFixed(1) + 'px,' + panY.toFixed(1) + 'px) scale(' + zoom.toFixed(2) + ')';
  }

  function fitMap() {
    const m = D.maps[curMapIdx];
    if (!m || m.compare) return;
    const r = imgStage.getBoundingClientRect();
    const sw = r.width || 900, sh = r.height || 500;
    const baseScale = Math.min(sw / m.w, sh / m.h);
    const dw = m.w * baseScale, dh = m.h * baseScale;
    imgInner.style.width = dw.toFixed(1) + 'px';
    imgInner.style.height = dh.toFixed(1) + 'px';
    zoom = 1;
    panX = (sw - dw) / 2;
    panY = (sh - dh) / 2;
    applyImgTransform();
  }

  /* 拖曳平移古圖 */
  let dragImg = false, sx0 = 0, sy0 = 0;
  imgStage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    dragImg = true; sx0 = e.clientX - panX; sy0 = e.clientY - panY;
    imgStage.setPointerCapture(e.pointerId);
  });
  imgStage.addEventListener('pointermove', e => {
    if (!dragImg) return;
    panX = e.clientX - sx0;
    panY = e.clientY - sy0;
    applyImgTransform();
  });
  imgStage.addEventListener('pointerup', () => { dragImg = false; });
  imgStage.addEventListener('pointercancel', () => { dragImg = false; });

  function renderMapA(idx) {
    curMapIdx = idx;
    const m = D.maps[idx];
    pop.hide();
    errBox.hidden = true;
    mapSwitchBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
    mapCredit.textContent = m.credit;

    if (m.compare) {
      imgStage.hidden = true;
      cmpWrap.hidden = false;
      zoomGroup.style.display = 'none';
      buildNorthCompare(m);
      return;
    }

    imgStage.hidden = false;
    cmpWrap.hidden = true;
    zoomGroup.style.display = 'inline-flex';
    imgInner.innerHTML = '';

    const img = el('img', { src: m.url, alt: m.credit }, imgInner);
    img.addEventListener('error', () => {
      errBox.hidden = false;
      errBox.innerHTML = '<div><h3>古圖目前無法從維基共享資源載入</h3><p>離線或網路受限時會無法顯示外部古圖。你仍可點擊上方發光點位讀史料摘要，或直接前往 <a href="' + m.page + '" target="_blank" rel="noopener" style="color:#f2c14e">維基共享資源原圖頁</a>。</p></div>';
    });

    m.spots.forEach(sp => {
      const b = el('button', {
        type: 'button', class: 's7-hs',
        style: 'left:' + sp.x + '%;top:' + sp.y + '%',
        'aria-label': '古圖細節 ' + sp.n + '：' + sp.title,
        text: String(sp.n)
      }, imgInner);
      b.addEventListener('click', e => {
        e.stopPropagation();
        pop.show({ title: sp.title, meta: m.label + '・實證取樣', kind: 'record', html: sp.html, src: m.credit });
      });
    });

    fitMap();
  }

  /* 1630 vs 1654 疊層對照刮幕 */
  let northF = 0.5;
  function buildNorthCompare(m) {
    cmpWrap.innerHTML = '';
    const box = el('div', { style: 'position:relative;width:100%;height:100%;overflow:hidden' }, cmpWrap);
    /* 底層：1654 密密麻麻畫滿原住民村社 */
    const imgB = el('img', {
      src: m.urlB, alt: '約 1654 年荷蘭繪大臺北村社古地圖（VEL1127）',
      style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none'
    }, box);
    /* 上層裁切：1630 內陸空白敵情航海圖 */
    const over = el('div', {
      style: 'position:absolute;inset:0;overflow:hidden;clip-path:inset(0 50% 0 0);pointer-events:none'
    }, box);
    const imgA = el('img', {
      src: m.urlA, alt: '約 1630 年荷蘭繪北臺敵情航海圖（VELH0141）',
      style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain'
    }, over);

    const onImgErr = () => {
      errBox.hidden = false;
      errBox.innerHTML = '<div><h3>北臺古圖目前無法從維基共享資源載入</h3><p>' + m.note + '</p></div>';
    };
    imgA.addEventListener('error', onImgErr);
    imgB.addEventListener('error', onImgErr);

    el('div', { class: 's6-curtain-lab l', text: '1630 敵情航海圖（內陸空白）' }, box);
    el('div', { class: 's6-curtain-lab r', text: '1654 大臺北古地圖（畫滿村社）' }, box);

    const hdl = el('button', {
      type: 'button', class: 's6-handle', role: 'slider',
      'aria-label': '拉動比對 1630 年與 1654 年兩張荷蘭北臺古地圖',
      'aria-valuemin': '5', 'aria-valuemax': '95', 'aria-valuenow': '50',
      html: '<span class="s6-knob">' + ICONS.swipe + '</span>'
    }, box);

    const setF = f => {
      northF = clamp(f, 0.05, 0.95);
      over.style.clipPath = 'inset(0 ' + ((1 - northF) * 100).toFixed(1) + '% 0 0)';
      hdl.style.left = (northF * 100).toFixed(1) + '%';
      hdl.setAttribute('aria-valuenow', String(Math.round(northF * 100)));
    };
    let dr = false;
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.u4-hud-top, .u4-hud-bot')) return;
      dr = true; box.setPointerCapture(e.pointerId);
      const r = box.getBoundingClientRect(); setF((e.clientX - r.left) / r.width);
    });
    box.addEventListener('pointermove', e => {
      if (!dr) return;
      const r = box.getBoundingClientRect(); setF((e.clientX - r.left) / r.width);
    });
    box.addEventListener('pointerup', () => { dr = false; });
    box.addEventListener('pointercancel', () => { dr = false; });
    hdl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setF(northF - 0.05); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setF(northF + 0.05); }
    });
    setF(0.5);
  }

  /* 捲軸 A 浮動工具列 */
  const hudATop = el('div', { class: 'u4-hud-top' }, paneA);
  const mapSwitchBar = el('div', { class: 'u4-pill-bar', role: 'group', 'aria-label': '切換 17 世紀古圖' }, hudATop);
  const mapSwitchBtns = D.maps.map((m, i) => {
    const b = el('button', { type: 'button', class: 'u4-btn', 'aria-pressed': String(i === 0), text: m.label }, mapSwitchBar);
    b.addEventListener('click', () => renderMapA(i));
    return b;
  });

  const zoomGroup = el('div', { class: 'u4-pill-bar' }, hudATop);
  const zIn = el('button', { type: 'button', class: 'u4-btn', 'aria-label': '放大古圖', html: ICONS.zoomIn }, zoomGroup);
  const zOut = el('button', { type: 'button', class: 'u4-btn', 'aria-label': '縮小古圖', html: ICONS.zoomOut }, zoomGroup);
  const zFit = el('button', { type: 'button', class: 'u4-btn', 'aria-label': '恢復原比例', html: ICONS.reset }, zoomGroup);
  zIn.addEventListener('click', () => { zoom = clamp(zoom * 1.35, 0.8, 3.2); applyImgTransform(); });
  zOut.addEventListener('click', () => { zoom = clamp(zoom / 1.35, 0.8, 3.2); applyImgTransform(); });
  zFit.addEventListener('click', fitMap);

  const hudABot = el('div', { class: 'u4-hud-bot' }, paneA);
  const mapCredit = el('div', { class: 's1-readout' }, hudABot);

  /* ==================== 捲軸 B：鄭成功足跡「真／傳」濾鏡地圖 ==================== */
  const paneB = el('div', { class: 's7-pane', hidden: '' }, body);
  const kRP = reliefProj(RELIEF.tw, [119.25, 122.20, 21.85, 25.40]);
  const kSvg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: kRP.x0 + ' ' + kRP.y0 + ' ' + kRP.VW + ' ' + kRP.VH,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': '鄭成功真實足跡與民間傳說濾鏡地圖'
  }, paneB);
  svgEl('rect', { x: kRP.x0 - 400, y: kRP.y0 - 400, width: kRP.VW + 800, height: kRP.VH + 800, fill: '#0c1822' }, kSvg);
  svgEl('image', { href: RELIEF.tw.src, width: kRP.imgW, height: kRP.imgH, preserveAspectRatio: 'none', opacity: '0.85' }, kSvg);

  /* 史料證實真實路線（金門 → 澎湖 → 臺南） */
  const kRealG = svgEl('g', { opacity: '0.15' }, kSvg);
  const kmP = kRP.P(119.30, 24.15), phP = kRP.P(119.58, 23.57), tnP = kRP.P(120.19, 23.02);
  svgEl('path', {
    d: 'M' + kmP[0] + ',' + kmP[1] + ' Q' + (phP[0] + 20) + ',' + ((kmP[1] + phP[1]) / 2) + ' ' + phP[0] + ',' + phP[1] + ' L' + tnP[0] + ',' + tnP[1],
    fill: 'none', stroke: '#56B4E9', 'stroke-width': '4', 'stroke-dasharray': '9 6'
  }, kRealG);
  svgEl('ellipse', { cx: tnP[0] + 10, cy: tnP[1], rx: 32, ry: 44, fill: 'rgba(0,114,178,0.28)', stroke: '#56B4E9', 'stroke-width': '2.5' }, kRealG);

  const kNodes = D.koxingaSites.map(site => {
    const p = kRP.P(site.lon, site.lat);
    const g = svgEl('g', {
      class: 'svg-btn', transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')',
      tabindex: '0', role: 'button', 'aria-label': site.name
    }, kSvg);
    svgEl('circle', { r: 24, fill: 'transparent' }, g);
    const ring = svgEl('circle', { r: 12, fill: '#E69F00', stroke: '#ffffff', 'stroke-width': '2.2' }, g);
    const tag = svgEl('text', { x: 16, y: 5, class: 'map-lbl', text: site.name }, g);
    const open = () => pop.show({
      title: site.name,
      meta: site.fact ? '史料證實：鄭成功真實足跡' : '民間傳說：鄭成功未曾親至',
      kind: 'record',
      html: '<p>' + (site.fact ? site.story : site.reason) + '</p>',
      src: '楊英《先王實錄》；周婉窈《少年臺灣史》第二篇 3'
    });
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    return { site, p, ring, tag };
  });

  let filterF = 0.20;
  const filterShade = el('div', {
    style: 'position:absolute;top:0;bottom:0;left:0;width:20%;background:rgba(0,114,178,0.12);border-right:2px solid #56B4E9;pointer-events:none'
  }, paneB);
  const filterHandle = el('button', {
    type: 'button', class: 's6-handle', role: 'slider',
    'aria-label': '向右拖曳史料濾鏡掃描全島，區分鄭成功真實足跡與民間傳說',
    'aria-valuemin': '5', 'aria-valuemax': '95', 'aria-valuenow': '20',
    html: '<span class="s6-knob">' + ICONS.lens + '</span>'
  }, paneB);

  const hudBTop = el('div', { class: 'u4-hud-top' }, paneB);
  el('div', {
    class: 'u4-pill-bar',
    html: '<span class="u4-tag record">' + ICONS.lens + '拖曳藍色史料濾鏡向右掃過全島</span>'
  }, hudBTop);
  const hudBBot = el('div', { class: 'u4-hud-bot' }, paneB);
  const kSummary = el('div', { class: 's1-readout', 'aria-live': 'polite' }, hudBBot);

  function syncFilter(f) {
    filterF = clamp(f, 0.05, 0.95);
    filterShade.style.width = (filterF * 100).toFixed(1) + '%';
    filterHandle.style.left = (filterF * 100).toFixed(1) + '%';
    filterHandle.setAttribute('aria-valuenow', String(Math.round(filterF * 100)));

    const r = paneB.getBoundingClientRect();
    const w = r.width || 800, h = r.height || 520;
    const scale = Math.min(w / kRP.VW, h / kRP.VH);
    const ox = (w - kRP.VW * scale) / 2;
    const splitSvgX = kRP.x0 + (filterF * w - ox) / scale;

    let checked = 0;
    kNodes.forEach(({ site, p, ring, tag }) => {
      const scanned = p[0] <= splitSvgX;
      if (scanned) {
        checked++;
        if (site.fact) {
          ring.setAttribute('fill', '#0072B2');
          ring.setAttribute('stroke-dasharray', '');
          tag.textContent = site.name + '（史實）';
        } else {
          ring.setAttribute('fill', 'rgba(204,121,167,0.35)');
          ring.setAttribute('stroke-dasharray', '4 3');
          tag.textContent = site.name + '（傳說）';
        }
      } else {
        ring.setAttribute('fill', '#E69F00');
        ring.setAttribute('stroke-dasharray', '');
        tag.textContent = site.name;
      }
    });
    kRealG.setAttribute('opacity', filterF > 0.45 ? '1' : '0.15');
    kSummary.innerHTML = checked === kNodes.length
      ? '<b>全島掃描完成！</b>鄭成功在臺僅一年餘，史實活動主要在<b>臺南與澎湖</b>（實心藍圈）；北中東部傳說反映後人敬佩、解釋奇岩地貌與移民記憶。'
      : '已掃描 ' + checked + ' / ' + kNodes.length + ' 處地點：把濾鏡往右拉到底，看看哪些是史實、哪些是民間傳說！點任一點可讀詳情。';
  }

  let dragF = false;
  paneB.addEventListener('pointerdown', e => {
    if (e.target.closest('.svg-btn, .u4-pop, .u4-hud-top, .u4-hud-bot')) return;
    dragF = true; paneB.setPointerCapture(e.pointerId);
    const r = paneB.getBoundingClientRect(); syncFilter((e.clientX - r.left) / r.width);
  });
  paneB.addEventListener('pointermove', e => {
    if (!dragF) return;
    const r = paneB.getBoundingClientRect(); syncFilter((e.clientX - r.left) / r.width);
  });
  paneB.addEventListener('pointerup', () => { dragF = false; });
  paneB.addEventListener('pointercancel', () => { dragF = false; });
  filterHandle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); syncFilter(filterF - 0.06); }
    if (e.key === 'ArrowRight') { e.preventDefault(); syncFilter(filterF + 0.06); }
  });

  /* ==================== 捲軸 C：立場組句台與查證三問 ==================== */
  const paneC = el('div', { class: 's7-pane', hidden: '' }, body);
  const perspWrap = el('div', { class: 's7-persp' }, paneC);
  const sentBox = el('div', { class: 's7-sent-box' }, perspWrap);
  const q3Box = el('div', { class: 's7-q3' }, perspWrap);

  const pick = { state: 0, man: 0, act: 0 };
  function renderPersp() {
    const sOpt = D.perspSlots[0].opts[pick.state];
    const mOpt = D.perspSlots[1].opts[pick.man];
    const aOpt = D.perspSlots[2].opts[pick.act];
    sentBox.innerHTML =
      '<span class="u4-tag record">' + ICONS.doc + '立場透視句型組裝台</span>' +
      '<p class="s7-sent" aria-live="polite">1661 年，<em>' + sOpt.w + '</em>的<em>' + mOpt.w + '</em><em>' + aOpt.w + '</em>臺灣。</p>' +
      '<div id="s7SlotHost"></div>' +
      '<ul class="s7-notes">' +
        '<li><b>' + sOpt.w + '</b>（' + sOpt.who + '）：' + sOpt.why + '</li>' +
        '<li><b>' + mOpt.w + '</b>（' + mOpt.who + '）：' + mOpt.why + '</li>' +
        '<li><b>' + aOpt.w + '</b>（' + aOpt.who + '）：' + aOpt.why + '</li>' +
      '</ul>';
    const host = sentBox.querySelector('#s7SlotHost');
    D.perspSlots.forEach(sl => {
      const row = el('div', { class: 's7-slot-row', role: 'group', 'aria-label': sl.label }, host);
      el('span', { class: 'sl', text: sl.label }, row);
      sl.opts.forEach((o, i) => {
        const b = el('button', {
          type: 'button', class: 'u4-btn', 'aria-pressed': String(pick[sl.key] === i), text: o.w
        }, row);
        b.addEventListener('click', () => { pick[sl.key] = i; renderPersp(); });
      });
    });
  }

  D.verifyCards.forEach(vc => {
    const c = el('article', { class: 's7-q3-card' }, q3Box);
    el('h3', { text: vc.title }, c);
    el('p', { html: vc.body }, c);
  });
  renderPersp();

  /* ==================== 捲軸切換 ==================== */
  function setScroll(key) {
    pop.hide();
    scrollBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sc === key)));
    paneA.hidden = key !== 'maps';
    paneB.hidden = key !== 'koxinga';
    paneC.hidden = key !== 'persp';
    if (key === 'maps') setTimeout(fitMap, 20);
    if (key === 'koxinga') setTimeout(() => syncFilter(filterF), 20);
  }
  scrollBtns.forEach(b => b.addEventListener('click', () => setScroll(b.dataset.sc)));
  if (window.ResizeObserver) new ResizeObserver(() => {
    if (!paneA.hidden) fitMap();
    if (!paneB.hidden) syncFilter(filterF);
  }).observe(stage);
  window.addEventListener('resize', () => {
    if (!paneA.hidden) fitMap();
    if (!paneB.hidden) syncFilter(filterF);
  });

  renderMapA(0);
  setScroll('maps');
})();
