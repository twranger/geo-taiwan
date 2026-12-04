/* 幕 4｜台江潮汐戰場：鄭成功只有木帆船，為什麼能打下歐洲最強的熱蘭遮城？
   互動：
   1. 頂部天空弧直接切月相（初一/初八/十五/廿三）＋拖曳太陽改時辰 → 台江水位、沙洲面積與日夜光線即時改變
   2. 直接在地圖上拖曳鄭軍船隊試闖大員港道（遭紅砲火逼退）或鹿耳門（淺灘卡船／黑夜觸礁／初一大潮白天順利登陸禾寮港）
   3. 登陸後點擊 285 天圍城縮時事件點，並把 6 項真實條約物資拖放／點交進「熱蘭遮城」或「荷蘭帆船」 */
(function () {
  'use strict';
  const stage = document.getElementById('s4Stage');
  if (!stage || !window.U4 || !window.U4D) return;

  const { el, svgEl, ICONS, makePopover, clamp } = window.U4;
  const D = window.U4D.s4;

  const W = 960, H = 560;
  let moonIdx = 1;    // 預設初八小潮（讓學生發現過不去，再調到初一/十五大潮）
  let hour = 7.5;     // 預設清晨 07:30
  let landed = false;
  let treatyMode = false;
  let selectedChip = null;
  const placed = {};  // item.id -> { side, ok }

  function waterDepth(h, mi) {
    const m = D.moons[mi];
    return 1.1 + m.amp * Math.cos((2 * Math.PI * (h - m.peak)) / 12.42);
  }
  const isNight = h => h < 6 || h > 18.5;
  const fmtHour = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');

  const svg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: '0 0 ' + W + ' ' + H,
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': '1661 至 1662 年台江內海潮汐沙盤與鄭荷之戰互動地圖'
  }, stage);

  /* 天空與海面 */
  const seaBg = svgEl('rect', { width: W, height: H, fill: '#2c6e8f' }, svg);
  const innerSea = svgEl('path', {
    d: 'M185,55 L745,55 Q795,140 778,225 Q805,310 776,385 Q755,465 690,560 L490,560 Q445,455 430,365 Q410,305 375,260 L260,185 Z',
    fill: '#5ba2bf'
  }, svg);

  /* 東岸臺灣本島 */
  svgEl('path', {
    d: 'M745,55 L960,55 L960,560 L690,560 Q755,465 776,385 Q805,310 778,225 Q795,140 745,55 Z',
    fill: '#9ab67c', stroke: '#6c8854', 'stroke-width': '2'
  }, svg);

  /* 鹿耳門水下淺灘（隨潮位即時縮放露出面積） */
  const shoalG = svgEl('g', {}, svg);
  const SHOALS = [
    [255, 165, 36, 15], [295, 185, 30, 12], [225, 148, 24, 11],
    [325, 206, 28, 12], [272, 138, 22, 10]
  ];
  const shoalEls = SHOALS.map(([cx, cy, rx, ry]) => svgEl('ellipse', {
    cx, cy, rx, ry, fill: '#dfcf9b', opacity: '0.85'
  }, shoalG));

  /* 外圍沙洲：加老灣、北線尾、七鯤身 */
  const sandFill = '#e2ce94', sandStroke = '#a69156';
  svgEl('path', { d: 'M135,55 L182,55 Q218,108 238,144 Q232,155 220,148 Q185,104 135,55 Z', fill: sandFill, stroke: sandStroke }, svg);
  svgEl('path', { d: 'M272,190 Q320,224 364,264 Q358,278 345,274 Q300,238 262,202 Z', fill: sandFill, stroke: sandStroke }, svg);
  svgEl('path', { d: 'M384,306 Q418,300 434,328 Q448,380 462,438 Q480,500 508,560 L476,560 Q448,492 432,430 Q418,370 392,332 Z', fill: sandFill, stroke: sandStroke }, svg);

  /* 熱蘭遮城重砲扇形危險區（守大員港道） */
  const cannonFan = svgEl('path', {
    d: 'M404,326 L260,262 A165,165 0 0,0 264,394 Z',
    fill: 'rgba(213, 94, 0, 0.22)', stroke: '#D55E00', 'stroke-width': '2', 'stroke-dasharray': '6 5'
  }, svg);

  /* 地理文字標籤 */
  [['臺灣海峽', 110, 390, 'map-lbl sea'], ['台江內海', 580, 185, 'map-lbl sea'],
   ['加老灣', 184, 108, 'map-lbl light'], ['北線尾', 316, 236, 'map-lbl light'],
   ['七鯤身', 452, 465, 'map-lbl light'], ['鹿耳門水道（淺灘）', 228, 198, 'map-lbl'],
   ['大員港道（重砲封鎖）', 274, 344, 'map-lbl'], ['禾寮港', 735, 250, 'map-lbl']].forEach(([t, x, y, cls]) => {
    svgEl('text', { x, y, 'text-anchor': 'middle', class: cls, text: t }, svg);
  });

  /* 城堡與荷蘭帆船（兼作條約點交投放目標） */
  const fortZ = svgEl('g', {
    class: 'svg-btn', transform: 'translate(410, 326)', tabindex: '0', role: 'button',
    'aria-label': '熱蘭遮城（條約點交時代表：交給鄭成功）'
  }, svg);
  svgEl('circle', { r: 34, fill: 'transparent' }, fortZ);
  const fortZRing = svgEl('circle', { r: 28, fill: 'rgba(0,114,178,0.18)', stroke: '#56B4E9', 'stroke-width': '2.5', 'stroke-dasharray': '5 4', style: 'display:none' }, fortZ);
  svgEl('path', { d: 'M-18,12 V-10 h6 v-6 h6 v6 h12 v-6 h6 v6 h6 V12 Z', fill: '#8a5a33', stroke: '#ffffff', 'stroke-width': '2' }, fortZ);
  const fortZFlag = svgEl('path', { d: 'M0,-16 V-32 L16,-26 L0,-20', fill: '#E69F00', stroke: '#0c1822' }, fortZ);
  svgEl('text', { x: 24, y: 8, class: 'map-lbl', text: '熱蘭遮城' }, fortZ);

  /* 烏特勒支碉堡 */
  const utrechtG = svgEl('g', { transform: 'translate(442, 376)' }, svg);
  svgEl('rect', { x: -8, y: -8, width: 16, height: 16, rx: 2, fill: '#7d4d2a', stroke: '#ffffff', 'stroke-width': '1.5' }, utrechtG);
  svgEl('text', { x: 14, y: 5, class: 'map-lbl', text: '烏特勒支碉堡' }, utrechtG);

  /* 普羅民遮城（赤崁） */
  const fortP = svgEl('g', { transform: 'translate(792, 304)' }, svg);
  svgEl('path', { d: 'M-14,10 V-8 h5 v-5 h5 v5 h8 v-5 h5 v5 h5 V10 Z', fill: '#8a5a33', stroke: '#ffffff', 'stroke-width': '1.8' }, fortP);
  const fortPFlag = svgEl('path', { d: 'M0,-13 V-26 L13,-21 L0,-16', fill: '#E69F00', stroke: '#0c1822' }, fortP);
  svgEl('text', { x: 0, y: 28, 'text-anchor': 'middle', class: 'map-lbl', text: '普羅民遮城（赤崁）' }, fortP);

  /* 荷蘭帆船（兼作條約點交目標：荷蘭人帶走） */
  const dutchShip = svgEl('g', {
    class: 'svg-btn', transform: 'translate(310, 294)', tabindex: '0', role: 'button',
    'aria-label': '荷蘭東印度公司帆船（條約點交時代表：荷蘭人可以帶走）'
  }, svg);
  svgEl('circle', { r: 34, fill: 'transparent' }, dutchShip);
  const dutchRing = svgEl('circle', { r: 28, fill: 'rgba(230,159,0,0.18)', stroke: '#f2c14e', 'stroke-width': '2.5', 'stroke-dasharray': '5 4', style: 'display:none' }, dutchShip);
  svgEl('path', { d: 'M-18,4 H18 L12,13 H-12 Z', fill: '#3a2c22', stroke: '#ffffff', 'stroke-width': '1.5' }, dutchShip);
  svgEl('rect', { x: -10, y: -16, width: 20, height: 18, fill: '#f6efe0', stroke: '#3a2c22', 'stroke-width': '1.2' }, dutchShip);
  svgEl('text', { x: 0, y: 28, 'text-anchor': 'middle', class: 'map-lbl', text: '荷蘭帆船' }, dutchShip);

  /* 夜幕遮罩（隨太陽時間變化） */
  const nightMask = svgEl('rect', { width: W, height: H, fill: '#081322', opacity: '0', 'pointer-events': 'none' }, svg);

  /* 頂部天空帶：太陽弧軌（可直接拖曳太陽改時辰） */
  const skyG = svgEl('g', {}, svg);
  svgEl('rect', { x: 0, y: 0, width: W, height: 58, fill: 'rgba(12, 24, 34, 0.78)' }, skyG);
  svgEl('path', { d: 'M240,46 Q480,6 720,46', fill: 'none', stroke: 'rgba(242,193,78,0.5)', 'stroke-width': '2', 'stroke-dasharray': '5 4' }, skyG);
  svgEl('text', { x: 232, y: 48, 'text-anchor': 'end', fill: '#9fb4c4', 'font-size': '12', text: '00:00' }, skyG);
  svgEl('text', { x: 480, y: 20, 'text-anchor': 'middle', fill: '#f2c14e', 'font-size': '12', 'font-weight': '700', text: '拖動太陽改時辰（12:00 正午）' }, skyG);
  svgEl('text', { x: 728, y: 48, 'text-anchor': 'start', fill: '#9fb4c4', 'font-size': '12', text: '24:00' }, skyG);

  const sunHandle = svgEl('g', {
    class: 'svg-btn', tabindex: '0', role: 'slider',
    'aria-label': '拖曳太陽調整時辰（0 至 24 時）', 'aria-valuemin': '0', 'aria-valuemax': '24', 'aria-valuenow': String(hour)
  }, skyG);
  svgEl('circle', { r: 22, fill: 'transparent' }, sunHandle);
  const sunDisc = svgEl('circle', { r: 12, fill: '#f2c14e', stroke: '#ffffff', 'stroke-width': '2' }, sunHandle);
  const sunLbl = svgEl('text', { x: 0, y: 26, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': '12', 'font-weight': '700', 'font-family': 'IBM Plex Mono, monospace' }, sunHandle);

  /* 圍城 285 天縮時事件節點層（登陸後顯示） */
  const siegeG = svgEl('g', { style: 'display:none' }, svg);
  const pop = makePopover(stage, 's4Pop');
  D.siegeEvents.forEach(ev => {
    const g = svgEl('g', {
      class: 'svg-btn', transform: 'translate(' + ev.x + ',' + ev.y + ')',
      tabindex: '0', role: 'button', 'aria-label': ev.date + ' ' + ev.title
    }, siegeG);
    svgEl('circle', { r: 22, fill: 'transparent' }, g);
    svgEl('circle', { r: 11, fill: '#0072B2', stroke: '#f2c14e', 'stroke-width': '2.4' }, g);
    svgEl('circle', { r: 4, fill: '#f2c14e' }, g);
    svgEl('text', { x: 0, y: -15, 'text-anchor': 'middle', class: 'map-lbl', fill: '#f2c14e', text: ev.date }, g);
    const open = () => {
      if (ev.id === 'prov') fortPFlag.setAttribute('fill', '#0072B2');
      pop.show({ title: ev.title, meta: ev.date + '・285 天圍城紀錄', kind: ev.kind, html: ev.html, src: '楊英《先王實錄》；《熱蘭遮城日誌》；Atlas of Mutual Heritage' });
    };
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* 可拖曳的鄭軍船隊 */
  let fleetX = 105, fleetY = 250, fleetTilt = 0;
  const fleet = svgEl('g', {
    class: 'svg-btn', id: 's4Fleet', tabindex: '0', role: 'button',
    'aria-label': '拖曳鄭成功船隊前往鹿耳門水道或大員港道，或用方向鍵移動'
  }, svg);
  svgEl('circle', { r: 34, fill: 'transparent' }, fleet);
  svgEl('circle', { r: 26, fill: 'rgba(0,114,178,0.28)', stroke: '#56B4E9', 'stroke-width': '2', 'stroke-dasharray': '4 3' }, fleet);
  [[-10, -10], [8, 0], [-6, 12]].forEach(([dx, dy]) => {
    const j = svgEl('g', { transform: 'translate(' + dx + ',' + dy + ')' }, fleet);
    svgEl('path', { d: 'M-12,2 H12 L8,8 H-8 Z', fill: '#6e3f1c', stroke: '#ffffff', 'stroke-width': '1' }, j);
    svgEl('path', { d: 'M-2,2 V-13 Q-10,-6 -2,2 M4,2 V-8 Q-2,-3 4,2', fill: '#0072B2', stroke: '#ffffff', 'stroke-width': '0.9' }, j);
  });
  svgEl('text', { x: 0, y: 34, 'text-anchor': 'middle', class: 'map-lbl', fill: '#a9dcff', text: '拖我進港（鄭軍船隊）' }, fleet);

  /* 砲擊煙霧特效群組 */
  const fxG = svgEl('g', { 'pointer-events': 'none' }, svg);

  function syncFleet() {
    fleet.setAttribute('transform', 'translate(' + fleetX.toFixed(1) + ',' + fleetY.toFixed(1) + ') rotate(' + fleetTilt + ')');
  }

  function flashBoom(x, y) {
    fxG.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      svgEl('circle', {
        cx: x + (i - 2) * 14, cy: y + ((i % 2) ? -10 : 10), r: 10 + (i % 3) * 4,
        fill: i % 2 ? '#ff8f5e' : '#ffffff', opacity: '0.85'
      }, fxG);
    }
    setTimeout(() => { fxG.innerHTML = ''; }, 700);
  }

  /* 浮動 HUD：左上（月相切換＋狀態）、右上（即時吃水剖面浮窗） */
  const hudTop = el('div', { class: 'u4-hud-top', style: 'top:64px' }, stage);
  const moonBar = el('div', { class: 'u4-pill-bar', role: 'group', 'aria-label': '選擇農曆月相' }, hudTop);
  el('span', { class: 'u4-tag model', html: ICONS.sliders + '教學示意：潮汐與吃水' }, moonBar);
  const moonBtns = D.moons.map((m, idx) => {
    const b = el('button', {
      type: 'button', class: 'u4-btn', 'aria-pressed': String(idx === moonIdx), text: m.name
    }, moonBar);
    b.addEventListener('click', () => { moonIdx = idx; syncTide(); });
    return b;
  });

  const depthBox = el('div', { class: 's4-depth-box' }, hudTop);
  const depthSvg = svgEl('svg', { width: '190', height: '84', viewBox: '0 0 190 84', 'aria-hidden': 'true' }, depthBox);
  const depthTxt = el('div', { class: 'num', 'aria-live': 'polite' }, depthBox);

  /* 底部 HUD：即時回饋＋快捷操作＋條約點交托盤 */
  const hudBot = el('div', { class: 'u4-hud-bot' }, stage);
  const msgBox = el('div', { class: 's1-readout', 'aria-live': 'polite' }, hudBot);

  const actBar = el('div', { class: 'u4-pill-bar' }, hudBot);
  const tryLuBtn = el('button', { type: 'button', class: 'u4-btn', html: ICONS.ship + '試闖鹿耳門' }, actBar);
  const treatyBtn = el('button', { type: 'button', class: 'u4-btn primary', html: ICONS.doc + '1662 城門條約點交' }, actBar);
  const resetBtn = el('button', { type: 'button', class: 'u4-btn', html: ICONS.reset + '重設' }, actBar);

  /* 條約點交托盤（切換到條約模式才顯示） */
  const treatyTray = el('div', { class: 's4-treaty-tray', hidden: '' }, hudBot);

  function syncTide() {
    const d = waterDepth(hour, moonIdx);
    const night = isNight(hour);
    moonBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === moonIdx)));

    /* 更新太陽弧軌位置 */
    const f = hour / 24;
    const sx = 240 + f * 480;
    const sy = 46 - Math.sin(f * Math.PI) * 28;
    sunHandle.setAttribute('transform', 'translate(' + sx.toFixed(1) + ',' + sy.toFixed(1) + ')');
    sunHandle.setAttribute('aria-valuenow', hour.toFixed(1));
    sunDisc.setAttribute('fill', night ? '#9fb4c4' : '#f2c14e');
    sunLbl.textContent = fmtHour(hour) + (night ? ' 夜' : ' 日');

    /* 更新天色與鹿耳門沙洲面積（水位越高沙洲越小、顏色越深藍） */
    nightMask.setAttribute('opacity', night ? '0.42' : '0');
    const tideFactor = clamp((d - 0.1) / 2.0, 0, 1);
    seaBg.setAttribute('fill', d >= D.needDepth ? '#1f6488' : '#3a7a96');
    innerSea.setAttribute('fill', d >= D.needDepth ? '#3b8fb3' : '#73b2c9');
    shoalEls.forEach((sh, i) => {
      const s = 1.2 - tideFactor * 0.65;
      sh.setAttribute('rx', (SHOALS[i][2] * s).toFixed(1));
      sh.setAttribute('ry', (SHOALS[i][3] * s).toFixed(1));
      sh.setAttribute('opacity', (0.92 - tideFactor * 0.55).toFixed(2));
    });

    /* 更新右上角吃水剖面圖 */
    const bed = 74, surf = bed - clamp(d, 0.2, 2.3) * 26;
    const keelY = Math.min(bed, surf + D.needDepth * 26);
    const stuck = surf + D.needDepth * 26 > bed + 1;
    depthSvg.innerHTML =
      '<rect width="190" height="84" fill="' + (night ? '#122238' : '#24465c') + '" rx="6"/>' +
      '<rect x="0" y="' + surf.toFixed(1) + '" width="190" height="' + (84 - surf).toFixed(1) + '" fill="#3d8eb3"/>' +
      '<rect x="0" y="' + bed + '" width="190" height="10" fill="#d9c282"/>' +
      '<path d="M58,' + (keelY - D.needDepth * 26).toFixed(1) + ' H132 L120,' + keelY.toFixed(1) + ' H70 Z" fill="#8a5226" stroke="#fff" stroke-width="1.2"/>' +
      '<line x1="12" x2="178" y1="' + (surf + D.needDepth * 26).toFixed(1) + '" y2="' + (surf + D.needDepth * 26).toFixed(1) + '" stroke="#ff8f5e" stroke-width="1.8" stroke-dasharray="4 3"/>';
    depthTxt.innerHTML = '水深 <b>' + d.toFixed(1) + 'm</b> / 船需 <b>1.8m</b>・' +
      (stuck ? '<span style="color:#ff8f5e">會卡灘</span>' : night ? '<span style="color:#f2c14e">天黑危險</span>' : '<span style="color:#6ff0c4">可過！</span>');
  }

  function evaluateFleetPosition() {
    /* 撞大員港道重砲區 */
    if (fleetX > 250 && fleetX < 420 && fleetY > 255 && fleetY < 395) {
      flashBoom(fleetX, fleetY);
      fleetX = 115; fleetY = 270; fleetTilt = 0; syncFleet();
      msgBox.innerHTML = '<b style="color:#ff8f5e">大員港道砲火太猛！</b>熱蘭遮城重砲和荷蘭戰船都守在這裡。前通事何斌建議：改走北邊的<b>鹿耳門水道</b>！';
      return;
    }
    /* 進鹿耳門水道 */
    if (fleetX > 210 && fleetX < 380 && fleetY > 110 && fleetY < 235) {
      const d = waterDepth(hour, moonIdx);
      if (d < D.needDepth) {
        fleetTilt = -12; syncFleet();
        msgBox.innerHTML = '<b style="color:#ff8f5e">卡在鹿耳門沙洲上！</b>現在水深只有 ' + d.toFixed(1) + ' 公尺（船底需要 1.8 公尺）。快把月相切到<b>初一或十五大潮</b>並拖太陽到漲潮！';
        return;
      }
      if (isNight(hour)) {
        fleetTilt = 10; syncFleet();
        msgBox.innerHTML = '<b style="color:#f2c14e">水夠深，可是天太黑看不到水道！</b>把頂部太陽拖到<b>白天（06:00–18:00）</b>再試一次。';
        return;
      }
      /* 成功登陸！ */
      landed = true;
      fleetX = 708; fleetY = 250; fleetTilt = 0; syncFleet();
      siegeG.style.display = '';
      msgBox.innerHTML = '<b style="color:#6ff0c4">1661/4/30（農曆四月初一）大潮登陸成功！</b>鄭軍（一萬多到兩萬多人）破浪入台江登陸禾寮港。點地圖上發光的日期看 285 天圍城，或按右下角進行「1662 城門條約點交」！';
    }
  }

  /* 拖曳太陽 */
  let dragSun = false;
  sunHandle.addEventListener('pointerdown', e => { dragSun = true; sunHandle.setPointerCapture(e.pointerId); e.stopPropagation(); });
  sunHandle.addEventListener('pointermove', e => {
    if (!dragSun) return;
    const ctm = svg.getScreenCTM(); if (!ctm) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    hour = clamp(((p.x - 240) / 480) * 24, 0, 24);
    syncTide();
  });
  sunHandle.addEventListener('pointerup', () => { dragSun = false; });
  sunHandle.addEventListener('pointercancel', () => { dragSun = false; });
  sunHandle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); hour = clamp(hour - 0.5, 0, 24); syncTide(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); hour = clamp(hour + 0.5, 0, 24); syncTide(); }
  });

  /* 拖曳鄭軍船隊 */
  let dragFleet = false;
  fleet.addEventListener('pointerdown', e => {
    if (treatyMode) return;
    dragFleet = true; fleetTilt = 0;
    fleet.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  fleet.addEventListener('pointermove', e => {
    if (!dragFleet) return;
    const ctm = svg.getScreenCTM(); if (!ctm) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    fleetX = clamp(p.x, 50, 740);
    fleetY = clamp(p.y, 90, 500);
    syncFleet();
  });
  fleet.addEventListener('pointerup', () => {
    if (!dragFleet) return;
    dragFleet = false;
    evaluateFleetPosition();
  });
  fleet.addEventListener('pointercancel', () => { dragFleet = false; });
  fleet.addEventListener('keydown', e => {
    if (treatyMode) return;
    const step = 28;
    if (e.key === 'ArrowRight') { e.preventDefault(); fleetX = clamp(fleetX + step, 50, 740); syncFleet(); evaluateFleetPosition(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); fleetX = clamp(fleetX - step, 50, 740); syncFleet(); evaluateFleetPosition(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); fleetY = clamp(fleetY - step, 90, 500); syncFleet(); evaluateFleetPosition(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); fleetY = clamp(fleetY + step, 90, 500); syncFleet(); evaluateFleetPosition(); }
  });

  tryLuBtn.addEventListener('click', () => {
    if (treatyMode) setTreatyMode(false);
    fleetX = 278; fleetY = 174; fleetTilt = 0; syncFleet();
    evaluateFleetPosition();
  });

  /* 城門條約點交模式（支援拖放到城堡／荷蘭帆船，也支援先點物資再點目標） */
  function assignItem(itemId, side) {
    const item = D.treatyItems.find(x => x.id === itemId);
    if (!item) return;
    const ok = item.side === side;
    placed[itemId] = { side: item.side, ok };
    selectedChip = null;
    if (Object.keys(placed).length === D.treatyItems.length) {
      fortZFlag.setAttribute('fill', '#0072B2');
    }
    renderTreatyTray();
    msgBox.innerHTML =
      '<b style="color:' + (ok ? '#6ff0c4' : '#f2c14e') + '">' +
      (ok ? '點交正確！' : '條約寫的是另一邊：') + '</b>' + item.why +
      '（1662/2/1 締和條約第 ' + item.art + ' 條）';
  }

  function renderTreatyTray() {
    treatyTray.innerHTML = '';
    const doneN = Object.keys(placed).length;
    el('span', {
      style: 'width:100%;font-size:13px;color:#f2c14e;font-weight:700',
      text: '1662/2/1 城門條約點交（' + doneN + '/' + D.treatyItems.length + '）：點選下方物資，再點地圖上的「熱蘭遮城（交鄭）」或「荷蘭帆船（帶走）」！'
    }, treatyTray);
    D.treatyItems.forEach(it => {
      const p = placed[it.id];
      const b = el('button', {
        type: 'button',
        class: 's4-tchip' + (p ? ' done' : ''),
        'aria-pressed': String(selectedChip === it.id),
        text: it.name + (p ? (p.side === 'z' ? ' → 交鄭（第' + it.art + '條）' : ' → 荷帶走（第' + it.art + '條）') : '')
      }, treatyTray);
      b.addEventListener('pointerdown', e => {
        const startX = e.clientX, startY = e.clientY;
        let ghost = null, moved = false;
        const onMove = mv => {
          if (!moved && Math.hypot(mv.clientX - startX, mv.clientY - startY) > 10) {
            moved = true;
            ghost = el('div', { class: 's4-ghost', text: it.name }, document.body);
          }
          if (ghost) { ghost.style.left = mv.clientX + 'px'; ghost.style.top = mv.clientY + 'px'; }
        };
        const onUp = up => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          if (ghost) ghost.remove();
          if (moved) {
            const hits = document.elementsFromPoint ? document.elementsFromPoint(up.clientX, up.clientY) : [];
            if (hits.some(n => fortZ.contains(n))) assignItem(it.id, 'z');
            else if (hits.some(n => dutchShip.contains(n))) assignItem(it.id, 'd');
          }
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
      b.addEventListener('click', () => {
        selectedChip = (selectedChip === it.id) ? null : it.id;
        renderTreatyTray();
        if (selectedChip) {
          msgBox.innerHTML = '已選「<b>' + it.name + '</b>」：直接拖到或點擊地圖上的<b>熱蘭遮城（交給鄭成功）</b>或<b>荷蘭帆船（荷蘭人帶走）</b>！';
        }
      });
    });
  }

  function setTreatyMode(on) {
    treatyMode = on;
    treatyTray.hidden = !on;
    fortZRing.style.display = on ? '' : 'none';
    dutchRing.style.display = on ? '' : 'none';
    siegeG.style.display = (on || landed) ? '' : 'none';
    treatyBtn.setAttribute('aria-pressed', String(on));
    if (on) {
      renderTreatyTray();
      msgBox.innerHTML = '<b>1662 年 2 月 1 日締和條約（18 條）</b>：點選物資，分給熱蘭遮城（交鄭）或荷蘭帆船（荷帶走）！';
    }
  }

  fortZ.addEventListener('click', () => {
    if (treatyMode && selectedChip) assignItem(selectedChip, 'z');
    else pop.show({ title: '熱蘭遮城', meta: '1661/4–1662/2 被圍 285 天', kind: 'record',
      html: '<p>荷蘭人在臺灣最堅固的城堡，守住大員港道。1662 年 2 月 1 日簽訂 18 條締和條約後交給鄭成功。</p>' });
  });
  dutchShip.addEventListener('click', () => {
    if (treatyMode && selectedChip) assignItem(selectedChip, 'd');
    else pop.show({ title: '荷蘭東印度公司帆船', meta: '1662/2/9 搭船離開臺灣', kind: 'record',
      html: '<p>依締和條約第 3–6、8 條，荷軍攜帶返程糧食、私物、議員每人 200 銀幣與公司檔案，舉旗打鼓離開大員，結束 38 年統治。</p>' });
  });
  fortZ.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fortZ.dispatchEvent(new Event('click')); } });
  dutchShip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dutchShip.dispatchEvent(new Event('click')); } });

  treatyBtn.addEventListener('click', () => setTreatyMode(!treatyMode));
  resetBtn.addEventListener('click', () => {
    landed = false; treatyMode = false; selectedChip = null;
    Object.keys(placed).forEach(k => delete placed[k]);
    moonIdx = 1; hour = 7.5; fleetX = 105; fleetY = 250; fleetTilt = 0;
    fortZFlag.setAttribute('fill', '#E69F00');
    fortPFlag.setAttribute('fill', '#E69F00');
    siegeG.style.display = 'none';
    treatyTray.hidden = true;
    fortZRing.style.display = 'none';
    dutchRing.style.display = 'none';
    treatyBtn.setAttribute('aria-pressed', 'false');
    syncFleet(); syncTide();
    msgBox.innerHTML = '調上方<b>月相</b>與<b>太陽時辰</b>，再把藍色<b>鄭軍船隊</b>拖進鹿耳門水道試試看！';
  });

  syncFleet();
  syncTide();
  msgBox.innerHTML = '先調上方<b>月相</b>與拖動<b>太陽時辰</b>，再直接把左側<b>鄭軍船隊</b>拖向大員港道或鹿耳門水道試試看！';
})();
