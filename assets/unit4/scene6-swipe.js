/* 幕 6｜拉開四百年：大航海時代還留在我們腳下和餐桌上的哪裡？
   互動：
   - 鏡頭 A：滿版台江內海 1624 ↔ 2026 古今刮幕（拖曳高對比拉桿，看見海佃國小沉入 400 年前台江內海；支援選疊國土測繪中心街道圖）
   - 鏡頭 B：全臺四百年遺產探測（古蹟遺構 × 地名變身條 × 文字與食物密碼，含新港文書與紅毛塗水泥辨證） */
(function () {
  'use strict';
  const stage = document.getElementById('s6Stage');
  if (!stage || !window.U4 || !window.U4D || typeof RELIEF === 'undefined') return;

  const { el, svgEl, ICONS, reliefProj, makePopover, shapePath, clamp } = window.U4;
  const D = window.U4D.s6;

  stage.classList.add('light');
  let lens = 'taijiang'; // 'taijiang' | 'alltw'
  let cat = 'monument';  // 'monument' | 'rename' | 'life'
  let swipeF = 0.58;

  const pop = makePopover(stage, 's6Pop');

  /* ==================== 鏡頭 A：台江內海 1624 ↔ 2026 刮幕 ==================== */
  const paneA = el('div', { class: 'u4-layer' }, stage);
  const tjP = reliefProj(RELIEF.tjNow);
  const tjSvg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: '0 0 ' + tjP.VW + ' ' + tjP.VH,
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': '台江內海 400 年前與今日地形刮幕對照地圖'
  }, paneA);

  /* 今日底圖 */
  svgEl('rect', { width: tjP.VW, height: tjP.VH, fill: '#bcdbe6' }, tjSvg);
  svgEl('image', { href: RELIEF.tjNow.src, width: tjP.imgW, height: tjP.imgH, preserveAspectRatio: 'none' }, tjSvg);

  /* 可選疊加：國土測繪中心 EMAP 街道圖（僅 http/https 載入） */
  const emapG = svgEl('g', { style: 'display:none' }, tjSvg);
  const canEmap = /^https?:/.test(window.location.protocol);
  if (canEmap) {
    const Rn = RELIEF.tjNow, z = 12, Z = Math.pow(2, z);
    const tx = lon => Math.floor(((lon + 180) / 360) * Z);
    const ty = lat => {
      const rad = (lat * Math.PI) / 180;
      return Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * Z);
    };
    const lonOf = x => (x / Z) * 360 - 180;
    const latOf = y => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / Z))) * 180) / Math.PI;
    for (let y = ty(Rn.lat1); y <= ty(Rn.lat0); y++) {
      for (let x = tx(Rn.lon0); x <= tx(Rn.lon1); x++) {
        const a = tjP.P(lonOf(x), latOf(y)), b = tjP.P(lonOf(x + 1), latOf(y + 1));
        svgEl('image', {
          href: 'https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/' + z + '/' + y + '/' + x,
          x: a[0].toFixed(1), y: a[1].toFixed(1),
          width: (b[0] - a[0]).toFixed(1), height: (b[1] - a[1]).toFixed(1),
          preserveAspectRatio: 'none'
        }, emapG);
      }
    }
  }

  /* 400 年前台江內海（clipPath 刮幕裁切層） */
  const defs = svgEl('defs', {}, tjSvg);
  const clip = svgEl('clipPath', { id: 's6Clip' }, defs);
  const clipRect = svgEl('rect', { x: 0, y: 0, width: tjP.VW * swipeF, height: tjP.VH }, clip);

  const oldG = svgEl('g', { 'clip-path': 'url(#s6Clip)' }, tjSvg);
  svgEl('rect', { width: tjP.VW, height: tjP.VH, fill: '#9ccbdd' }, oldG);
  svgEl('image', { href: RELIEF.tjOld.src, width: tjP.imgW, height: tjP.imgH, preserveAspectRatio: 'none' }, oldG);
  [['加老灣', 120.095, 23.105], ['北線尾', 120.132, 23.030], ['一鯤身（大員）', 120.150, 22.996],
   ['七鯤身', 120.165, 22.952], ['台江內海', 120.190, 23.048]].forEach(([t, lo, la]) => {
    const p = tjP.P(lo, la);
    svgEl('text', {
      x: p[0], y: p[1], 'text-anchor': 'middle',
      class: t === '台江內海' ? 'map-lbl sea-light' : 'map-lbl light', 'font-size': '15', text: t
    }, oldG);
  });

  /* 臺南五個地標（海佃國小、熱蘭遮堡遺構、赤崁樓、鹿耳門、孔廟） */
  D.tjPins.forEach(pt => {
    const p = tjP.P(pt.lon, pt.lat);
    const g = svgEl('g', {
      class: 'svg-btn',
      transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')',
      tabindex: '0', role: 'button', 'aria-label': pt.name
    }, tjSvg);
    svgEl('circle', { r: 22, fill: 'transparent' }, g);
    svgEl('circle', { r: pt.name === '海佃國小' ? 9 : 7, fill: pt.col, stroke: '#ffffff', 'stroke-width': '2.5' }, g);
    svgEl('text', {
      x: 0, y: -13, 'text-anchor': 'middle', class: 'map-lbl light', 'font-size': '15', text: pt.name
    }, g);
    const open = () => pop.show({
      title: pt.name,
      meta: pt.name === '海佃國小' ? '1624 仍在台江內海・1823 浮陸' : '臺南四百年地景錨點',
      kind: 'record',
      html: '<p>' + pt.txt + '</p>',
      src: '古地圖考證；Copernicus GLO-30 地形模型；文化部國家文化資產網'
    });
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* 刮幕標籤與拉桿 */
  el('div', { class: 's6-curtain-lab l', text: '約 1624 年台江內海（示意）' }, paneA);
  el('div', { class: 's6-curtain-lab r', text: '2026 年今日臺南' }, paneA);
  const handle = el('button', {
    type: 'button', class: 's6-handle', role: 'slider',
    'aria-label': '左右拖曳比較 1624 年台江內海與今日臺南，也可用左右方向鍵調整',
    'aria-valuemin': '5', 'aria-valuemax': '95', 'aria-valuenow': String(Math.round(swipeF * 100)),
    html: '<span class="s6-knob">' + ICONS.swipe + '</span>'
  }, paneA);

  function syncSwipe(f) {
    swipeF = clamp(f, 0.05, 0.95);
    handle.style.left = (swipeF * 100).toFixed(2) + '%';
    handle.setAttribute('aria-valuenow', String(Math.round(swipeF * 100)));
    /* 依 preserveAspectRatio="xMidYMid slice" 換算正確 clipRect 寬度 */
    const r = paneA.getBoundingClientRect();
    const w = r.width || 800, h = r.height || 540;
    const scale = Math.max(w / tjP.VW, h / tjP.VH);
    const visW = w / scale;
    const leftX = (tjP.VW - visW) / 2;
    clipRect.setAttribute('width', (leftX + swipeF * visW).toFixed(1));
  }

  let swiping = false;
  paneA.addEventListener('pointerdown', e => {
    if (e.target.closest('.svg-btn, .u4-pop, .u4-hud-top, .u4-hud-bot')) return;
    swiping = true;
    paneA.setPointerCapture(e.pointerId);
    const r = paneA.getBoundingClientRect();
    syncSwipe((e.clientX - r.left) / r.width);
  });
  paneA.addEventListener('pointermove', e => {
    if (!swiping) return;
    const r = paneA.getBoundingClientRect();
    syncSwipe((e.clientX - r.left) / r.width);
  });
  paneA.addEventListener('pointerup', () => { swiping = false; });
  paneA.addEventListener('pointercancel', () => { swiping = false; });
  handle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); syncSwipe(swipeF - 0.05); }
    if (e.key === 'ArrowRight') { e.preventDefault(); syncSwipe(swipeF + 0.05); }
  });

  /* ==================== 鏡頭 B：全臺四百年遺產探測 ==================== */
  const paneB = el('div', { class: 'u4-layer', hidden: '' }, stage);
  const twP = reliefProj(RELIEF.tw, [119.25, 122.20, 21.85, 25.40]);
  const twSvg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: twP.x0 + ' ' + twP.y0 + ' ' + twP.VW + ' ' + twP.VH,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': '全臺灣大航海時代古蹟、地名變身與生活遺產地圖'
  }, paneB);
  svgEl('rect', { x: twP.x0 - 400, y: twP.y0 - 400, width: twP.VW + 800, height: twP.VH + 800, fill: '#b8d9e3' }, twSvg);
  svgEl('image', { href: RELIEF.tw.src, width: twP.imgW, height: twP.imgH, preserveAspectRatio: 'none' }, twSvg);
  const herG = svgEl('g', {}, twSvg);

  function drawHeritage() {
    herG.innerHTML = '';
    const items = D.heritage.filter(x => x.cat === cat);
    items.forEach(it => {
      const p = twP.P(it.lon, it.lat);
      const col = window.U4.COLORS[it.who] || '#0072B2';
      const g = svgEl('g', {
        class: 'svg-btn',
        transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')',
        tabindex: '0', role: 'button', 'aria-label': it.name
      }, herG);
      svgEl('circle', { r: 24, fill: 'transparent' }, g);
      svgEl('path', { d: shapePath(it.who, 11), fill: col, stroke: '#ffffff', 'stroke-width': '2.4' }, g);
      const dx = it.lon > 121.3 ? 15 : -15;
      svgEl('text', {
        x: dx, y: 5, 'text-anchor': dx > 0 ? 'start' : 'end', class: 'map-lbl light', 'font-size': '15', text: it.name
      }, g);
      const open = () => {
        let extra = '';
        if (it.steps) {
          extra = '<div class="s6-rename-strip">' +
            it.steps.map(([y, n]) => '<div class="s6-rstep"><span>' + y + '</span><b>' + n + '</b></div>').join('') +
            '</div>';
        }
        pop.show({ title: it.name, meta: it.meta, kind: 'record', html: extra + it.html, src: it.src });
      };
      g.addEventListener('click', open);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }

  /* ==================== 共用 HUD ==================== */
  const hudTop = el('div', { class: 'u4-hud-top' }, stage);
  const lensBar = el('div', { class: 'u4-pill-bar', role: 'group', 'aria-label': '切換臺南台江刮幕或全臺遺產' }, hudTop);
  const btnA = el('button', { type: 'button', class: 'u4-btn', 'aria-pressed': 'true', text: '臺南台江今昔刮幕' }, lensBar);
  const btnB = el('button', { type: 'button', class: 'u4-btn', 'aria-pressed': 'false', text: '全臺四百年遺產探測' }, lensBar);

  /* 右上動態控制列：鏡頭 A 顯示街道疊加，鏡頭 B 顯示 3 種遺產濾鏡 */
  const rightBar = el('div', { class: 'u4-pill-bar' }, hudTop);
  const emapBtn = el('button', {
    type: 'button', class: 'u4-btn', 'aria-pressed': 'false',
    text: '疊加今日街道圖（國土測繪中心）'
  }, rightBar);
  if (!canEmap) emapBtn.hidden = true;
  let emapOn = false;
  emapBtn.addEventListener('click', () => {
    emapOn = !emapOn;
    emapBtn.setAttribute('aria-pressed', String(emapOn));
    emapG.style.display = emapOn ? '' : 'none';
  });

  const catGroup = el('div', { style: 'display:none;gap:6px;flex-wrap:wrap', role: 'group', 'aria-label': '遺產分類篩選' }, rightBar);
  const CATS = [['monument', '古蹟遺構'], ['rename', '地名變身條'], ['life', '文字與食物']];
  const catBtns = CATS.map(([k, lb]) => {
    const b = el('button', { type: 'button', class: 'u4-btn', 'aria-pressed': String(k === cat), text: lb }, catGroup);
    b.addEventListener('click', () => {
      cat = k;
      catBtns.forEach((x, idx) => x.setAttribute('aria-pressed', String(CATS[idx][0] === cat)));
      pop.hide();
      drawHeritage();
    });
    return b;
  });

  const hudBot = el('div', { class: 'u4-hud-bot' }, stage);
  const botTip = el('div', {
    class: 'u4-pill-bar',
    html: '<b>試試看：</b>左右拉開中間拉桿，看<b>海佃國小</b>如何浮出 1624 年的台江內海；點地標看古今變化！'
  }, hudBot);

  function setLens(next) {
    lens = next;
    pop.hide();
    const isA = lens === 'taijiang';
    paneA.hidden = !isA;
    paneB.hidden = isA;
    btnA.setAttribute('aria-pressed', String(isA));
    btnB.setAttribute('aria-pressed', String(!isA));
    if (canEmap) emapBtn.hidden = !isA;
    catGroup.style.display = isA ? 'none' : 'inline-flex';
    botTip.innerHTML = isA
      ? '<b>臺南台江刮幕：</b>左右拉開中間拉桿，看見海佃國小在 1624 年仍在海裡；點紅點看詳細說明。'
      : '<b>全臺遺產探測：</b>點右上切換「古蹟遺構」「地名變身條」「文字與食物」，再點地圖各點展開密碼卡！';
    if (isA) syncSwipe(swipeF);
    else drawHeritage();
  }

  btnA.addEventListener('click', () => setLens('taijiang'));
  btnB.addEventListener('click', () => setLens('alltw'));
  if (window.ResizeObserver) new ResizeObserver(() => { if (lens === 'taijiang') syncSwipe(swipeF); }).observe(stage);
  window.addEventListener('resize', () => { if (lens === 'taijiang') syncSwipe(swipeF); });

  setLens('taijiang');
})();
