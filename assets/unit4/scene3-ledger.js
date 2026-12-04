/* 幕 3｜帳本連動平原：一張鹿皮和一擔砂糖，怎麼點燃五千人的反抗？
   互動：直接手刷（Scrub）底部 1636–1659 真實帳本波形，連動上方嘉南平原鹿群、蔗田、贌社貨流與 1652 郭懷一事件；
   另有明確區隔之「生態壓力試試看（教學示意）」模式。 */
(function () {
  'use strict';
  const stage = document.getElementById('s3Stage');
  if (!stage || !window.U4 || !window.U4D || typeof RELIEF === 'undefined') return;

  const { el, svgEl, ICONS, reliefProj, createTicker, shapePath, clamp } = window.U4;
  const D = window.U4D.s3;
  const Y0 = 1636, Y1 = 1659;

  /* 舞台結構：上方 1fr 嘉南平原地圖，下方 168px 帳本波形軌 */
  stage.classList.add('s3-stage');
  const mapWrap = el('div', { class: 's3-map-wrap' }, stage);
  const ledgerWrap = el('div', { class: 's3-ledger-wrap' }, stage);

  /* 嘉南平原裁切投影 */
  const RP = reliefProj(RELIEF.tw, [120.04, 120.54, 22.88, 23.30]);
  const { P, x0, y0, VW, VH, imgW, imgH } = RP;
  const CW = 960, CH = 420;
  const toCv = (lon, lat) => {
    const p = P(lon, lat);
    return [((p[0] - x0) / VW) * CW, ((p[1] - y0) / VH) * CH];
  };

  /* SVG 底圖 */
  const mapSvg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: x0 + ' ' + y0 + ' ' + VW + ' ' + VH,
    preserveAspectRatio: 'none',
    role: 'img',
    'aria-label': '1636 至 1659 年嘉南平原鹿群、蔗田與贌社貿易連動地圖'
  }, mapWrap);
  svgEl('rect', { x: x0, y: y0, width: VW, height: VH, fill: '#12303e' }, mapSvg);
  svgEl('image', { href: RELIEF.tw.src, x: 0, y: 0, width: imgW, height: imgH, preserveAspectRatio: 'none', opacity: '0.78' }, mapSvg);

  /* Canvas 動態生態＋貿易流＋郭懷一衝擊層 */
  const cv = el('canvas', { class: 'u4-layer pe-none', width: CW, height: CH }, mapWrap);
  const ctx = cv.getContext('2d');

  /* 上層 SVG：地標與普羅民遮城（1653 出現） */
  const pinSvg = svgEl('svg', {
    class: 'u4-layer pe-none',
    viewBox: '0 0 ' + CW + ' ' + CH,
    preserveAspectRatio: 'none'
  }, mapWrap);

  const LOCS = [
    { id: 'zeel', name: '熱蘭遮城（大員）', lon: 120.160, lat: 23.002, who: 'nl' },
    { id: 'chikan', name: '赤崁街', lon: 120.203, lat: 22.998, who: 'nl' },
    { id: 'youcun', name: '油村（郭懷一）', lon: 120.250, lat: 23.032, who: 'es' },
    { id: 'sinkan', name: '新港社', lon: 120.296, lat: 23.070, who: 'na' },
    { id: 'mattau', name: '麻豆社', lon: 120.248, lat: 23.185, who: 'na' },
    { id: 'soulang', name: '蕭壠社', lon: 120.178, lat: 23.168, who: 'na' },
    { id: 'baccloang', name: '目加溜灣社', lon: 120.300, lat: 23.130, who: 'na' }
  ];
  LOCS.forEach(l => {
    const p = toCv(l.lon, l.lat);
    const g = svgEl('g', { transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')' }, pinSvg);
    svgEl('path', {
      d: shapePath(l.who, 7),
      fill: window.U4.COLORS[l.who], stroke: '#0c1822', 'stroke-width': '1.8'
    }, g);
    const side = l.id === 'zeel' || l.id === 'soulang' ? -12 : 12;
    svgEl('text', {
      x: side, y: l.id === 'chikan' ? 16 : 4,
      'text-anchor': side > 0 ? 'start' : 'end', class: 'map-lbl', text: l.name
    }, g);
  });

  const provNode = svgEl('g', {
    transform: 'translate(' + toCv(120.206, 22.992)[0].toFixed(1) + ',' + toCv(120.206, 22.992)[1].toFixed(1) + ')',
    style: 'display:none'
  }, pinSvg);
  svgEl('rect', { x: -10, y: -10, width: 20, height: 20, rx: 3, fill: '#E69F00', stroke: '#ffffff', 'stroke-width': '2' }, provNode);
  svgEl('text', { x: 14, y: -6, class: 'map-lbl', fill: '#f2c14e', text: '1653 普羅民遮城新建' }, provNode);

  /* 外銷海向指標（左側海面） */
  svgEl('text', { x: 26, y: 120, class: 'map-lbl', fill: '#56B4E9', text: '↖ 鹿皮往日本長崎' }, pinSvg);
  svgEl('text', { x: 26, y: 310, class: 'map-lbl', fill: '#ffb085', text: '↙ 蔗糖往日本與波斯（伊朗）' }, pinSvg);

  /* 狀態變數 */
  let curYear = 1650;
  let mode = 'record'; // 'record' | 'model'
  let simFarm = 55;    // 0..100
  let simHunt = 60;    // 0..100
  let animPhase = 0;

  /* 固定種子的梅花鹿群座標 */
  const deerPool = Array.from({ length: 72 }, (_, i) => {
    const a = (i * 137.5) % 360;
    const r = ((i * 29) % 100) / 100;
    return {
      x: 430 + r * 470,
      y: 36 + (((i * 73) % 100) / 100) * 340,
      vx: Math.cos(a) * 14,
      vy: Math.sin(a) * 10
    };
  });

  const deerMap = {};
  D.deerskin.forEach(([y, n]) => { deerMap[y] = n; });

  function getPlainMetrics() {
    if (mode === 'model') {
      const habitat = Math.max(0.08, 1 - simFarm / 115);
      const survive = Math.max(0.05, habitat * (1 - simHunt / 135));
      return {
        deerRatio: survive,
        farmRatio: simFarm / 100,
        huntSpeed: 0.4 + (simHunt / 100) * 2.2,
        isKuo: false,
        isFall: false
      };
    }
    const dVal = deerMap[curYear] || 50000;
    const sVal = D.sugar[curYear];
    const progress = (curYear - Y0) / (Y1 - Y0);
    const deerRatio = clamp(0.95 - progress * 0.45 - (dVal / 160000) * 0.35, 0.14, 0.96);
    const farmRatio = sVal != null ? clamp(sVal / 36000, 0.08, 1) : clamp(0.2 + progress * 0.4, 0.1, 0.7);
    return {
      deerRatio,
      farmRatio,
      huntSpeed: 0.5 + (dVal / 151980) * 2.1,
      isKuo: curYear === 1652,
      isFall: curYear === 1651
    };
  }

  function renderPlain(dt) {
    animPhase += dt;
    ctx.clearRect(0, 0, CW, CH);
    const m = getPlainMetrics();

    /* 1. 甘蔗與農田色塊（赤崁周邊往東擴張） */
    const ck = toCv(120.22, 23.02);
    const cols = Math.round(3 + m.farmRatio * 9);
    const rows = Math.round(2 + m.farmRatio * 6);
    ctx.fillStyle = m.isFall ? 'rgba(130, 105, 70, 0.55)' : 'rgba(230, 159, 0, 0.42)';
    ctx.strokeStyle = m.isFall ? 'rgba(180, 150, 110, 0.45)' : 'rgba(242, 193, 78, 0.65)';
    ctx.lineWidth = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const fx = ck[0] + 18 + c * 26;
        const fy = ck[1] - 90 + r * 24;
        if (fx < CW - 30 && fy > 24 && fy < CH - 24) {
          ctx.fillRect(fx, fy, 22, 19);
          ctx.strokeRect(fx, fy, 22, 19);
        }
      }
    }

    /* 2. 梅花鹿群（開墾區東側活動，隨壓力縮減） */
    const wantDeer = Math.max(4, Math.round(deerPool.length * m.deerRatio));
    const farmEdge = ck[0] + 24 + cols * 26;
    ctx.fillStyle = '#8ef5cc';
    for (let i = 0; i < wantDeer; i++) {
      const d = deerPool[i];
      if (dt > 0) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < Math.max(farmEdge + 10, 390)) { d.x = Math.max(farmEdge + 10, 390); d.vx = Math.abs(d.vx); }
        if (d.x > CW - 28) { d.x = CW - 28; d.vx = -Math.abs(d.vx); }
        if (d.y < 32) { d.y = 32; d.vy = Math.abs(d.vy); }
        if (d.y > CH - 32) { d.y = CH - 32; d.vy = -Math.abs(d.vy); }
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 3. 贌社貿易貨流弧線（村社 → 大員 → 長崎／波斯） */
    const zeel = toCv(120.16, 23.00);
    const mattau = toCv(120.25, 23.185);
    const sinkan = toCv(120.296, 23.07);
    const drawFlow = (a, b, col, speed) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -animPhase * 42 * speed;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 24, b[0], b[1]);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawFlow(mattau, zeel, '#56B4E9', m.huntSpeed);
    drawFlow(sinkan, zeel, '#56B4E9', m.huntSpeed);
    drawFlow(zeel, [34, 136], '#56B4E9', m.huntSpeed);
    drawFlow(ck, zeel, '#E69F00', 0.6 + m.farmRatio * 1.4);
    drawFlow(zeel, [34, 294], '#D55E00', 0.6 + m.farmRatio * 1.4);

    /* 4. 1652 郭懷一事件點陣衝擊波 */
    if (m.isKuo) {
      const yc = toCv(120.25, 23.03);
      const pulse = 22 + ((animPhase * 34) % 58);
      ctx.strokeStyle = 'rgba(255, 110, 82, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(yc[0], yc[1], pulse, 0, Math.PI * 2);
      ctx.stroke();
      /* 20 個方塊象徵約 2 萬漢人（每格千人：5 橘起事、4 紅喪生） */
      const bx = yc[0] + 44, by = yc[1] - 58;
      ctx.fillStyle = 'rgba(15, 30, 41, 0.92)';
      ctx.fillRect(bx - 8, by - 26, 174, 74);
      ctx.fillStyle = '#ffb085';
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.fillText('1652 郭懷一：5千起事/4千亡', bx, by - 10);
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = i < 4 ? '#D55E00' : i === 4 ? '#E69F00' : '#4a6270';
        ctx.fillRect(bx + (i % 10) * 16, by + Math.floor(i / 10) * 18, 12, 12);
      }
    }
  }

  /* 頂部浮動 HUD（模式切換與即時數據） */
  const hudTop = el('div', { class: 'u4-hud-top' }, mapWrap);
  const statBox = el('div', { class: 's3-stats', 'aria-live': 'polite' }, hudTop);

  const modeBar = el('div', { class: 'u4-pill-bar' }, hudTop);
  const modeTag = el('span', { class: 'u4-tag record', html: ICONS.doc + '史料帳本模式' }, modeBar);
  const simToggle = el('button', {
    type: 'button', class: 'u4-btn', 'aria-pressed': 'false',
    html: ICONS.sliders + '生態壓力試試看（示意）'
  }, modeBar);

  /* 推估試試看控制列（預設隱藏） */
  const hudBot = el('div', { class: 'u4-hud-bot' }, mapWrap);
  const modelBar = el('div', { class: 's3-model-bar', hidden: '' }, hudBot);
  modelBar.innerHTML =
    '<span>教學示意（非史料數字）：</span>' +
    '<label>開墾蔗田面積 <input id="s3FarmIn" type="range" min="10" max="95" value="55"></label>' +
    '<label>鹿皮收購強度 <input id="s3HuntIn" type="range" min="10" max="95" value="60"></label>';

  const yearNote = el('div', { class: 's1-readout', 'aria-live': 'polite' }, hudBot);

  /* 下方：1636–1659 真實雙指標帳本波形 SVG（可刷讀） */
  const lHead = el('div', { class: 's3-ledger-head' }, ledgerWrap);
  lHead.innerHTML =
    '<span><span class="u4-tag record">' + ICONS.doc + '史料紀錄・不可修改</span> 左右滑動或按方向鍵刷讀 1636–1659</span>' +
    '<span><b style="color:#56B4E9">■ 鹿皮（張）</b>　<b style="color:#E69F00">● 蔗糖（擔，缺年留空）</b></span>';

  const LW = 960, LH = 118, ML = 42, MR = 20, MT = 16, MB = 24;
  const lSvg = svgEl('svg', {
    class: 's3-ledger-svg',
    viewBox: '0 0 ' + LW + ' ' + LH,
    preserveAspectRatio: 'none',
    tabindex: '0',
    role: 'slider',
    'aria-label': '刷讀 1636 至 1659 年荷蘭東印度公司鹿皮與蔗糖真實帳本',
    'aria-valuemin': String(Y0),
    'aria-valuemax': String(Y1),
    'aria-valuenow': String(curYear)
  }, ledgerWrap);

  const count = Y1 - Y0 + 1;
  const stepX = (LW - ML - MR) / count;
  const xOf = yr => ML + (yr - Y0 + 0.5) * stepX;
  const yDeer = v => LH - MB - (v / 160000) * (LH - MT - MB);
  const ySugar = v => LH - MB - (v / 38000) * (LH - MT - MB);

  /* 鹿皮長條 */
  const barEls = {};
  D.deerskin.forEach(([yr, n]) => {
    const x = ML + (yr - Y0) * stepX + stepX * 0.16;
    const bw = stepX * 0.68;
    const y = yDeer(n);
    barEls[yr] = svgEl('rect', {
      x: x.toFixed(1), y: y.toFixed(1), width: bw.toFixed(1), height: (LH - MB - y).toFixed(1),
      fill: '#2b7db3', rx: '2'
    }, lSvg);
    if (yr % 4 === 0 || yr === 1659) {
      svgEl('text', {
        x: xOf(yr).toFixed(1), y: LH - 6, 'text-anchor': 'middle',
        fill: '#9fb4c4', 'font-size': '11', 'font-family': 'IBM Plex Mono, monospace',
        text: String(yr)
      }, lSvg);
    }
  });

  /* 蔗糖折線（缺年斷開，絕不補值） */
  let segD = '';
  for (let yr = Y0; yr <= Y1; yr++) {
    const v = D.sugar[yr];
    if (v == null) {
      if (segD) {
        svgEl('path', { d: segD, fill: 'none', stroke: '#E69F00', 'stroke-width': '2.4' }, lSvg);
        segD = '';
      }
    } else {
      segD += (segD ? ' L' : 'M') + xOf(yr).toFixed(1) + ',' + ySugar(v).toFixed(1);
    }
  }
  if (segD) svgEl('path', { d: segD, fill: 'none', stroke: '#E69F00', 'stroke-width': '2.4' }, lSvg);

  for (let yr = Y0; yr <= Y1; yr++) {
    const v = D.sugar[yr];
    if (v != null) {
      svgEl('circle', {
        cx: xOf(yr).toFixed(1), cy: ySugar(v).toFixed(1), r: yr === 1650 || yr === 1651 ? 4.5 : 3,
        fill: yr === 1651 ? '#ff6b52' : '#f2c14e', stroke: '#0f1e29', 'stroke-width': '1.2'
      }, lSvg);
    }
  }

  /* 關鍵年份標註 */
  [[1637, '1637 鹿皮最高'], [1650, '1650 糖最高'], [1652, '1652 郭懷一']].forEach(([yr, lb]) => {
    svgEl('text', {
      x: xOf(yr).toFixed(1), y: 12, 'text-anchor': 'middle',
      fill: yr === 1652 ? '#ff8f7a' : '#f2c14e', 'font-size': '11', 'font-weight': '700', text: lb
    }, lSvg);
  });

  /* 刷讀垂直指針 */
  const cursorLine = svgEl('line', {
    x1: xOf(curYear), x2: xOf(curYear), y1: 14, y2: LH - MB,
    stroke: '#ffffff', 'stroke-width': '2.5'
  }, lSvg);

  function syncYear(yr) {
    curYear = clamp(Math.round(yr), Y0, Y1);
    lSvg.setAttribute('aria-valuenow', String(curYear));
    const cx = xOf(curYear);
    cursorLine.setAttribute('x1', cx);
    cursorLine.setAttribute('x2', cx);
    Object.keys(barEls).forEach(k => {
      barEls[k].setAttribute('fill', +k === curYear ? '#56B4E9' : '#235c82');
    });
    provNode.style.display = curYear >= 1653 ? '' : 'none';

    const dVal = deerMap[curYear];
    const sVal = D.sugar[curYear];
    if (mode === 'record') {
      statBox.innerHTML =
        '<span>年份<b style="color:#f2c14e">' + curYear + '</b></span>' +
        '<span>鹿皮出口<b style="color:#56B4E9">' + (dVal != null ? dVal.toLocaleString('zh-Hant') + ' 張' : '無紀錄') + '</b></span>' +
        '<span>蔗糖產量<b style="color:#E69F00">' + (sVal != null ? sVal.toLocaleString('zh-Hant') + ' 擔' : '缺年無紀錄') + '</b></span>';
      yearNote.innerHTML = D.yearNotes[curYear]
        ? '<b>' + curYear + ' 年</b>：' + D.yearNotes[curYear]
        : '<b>' + curYear + ' 年</b>：鹿皮與蔗糖持續經由大員外銷；左右刷動波形，看 1637、1650、1651 與 1652 年的劇烈轉折！';
    } else {
      const m = getPlainMetrics();
      statBox.innerHTML =
        '<span>教學示意模式</span>' +
        '<span>推估鹿群剩餘<b style="color:#8ef5cc">' + Math.round(m.deerRatio * 100) + '%</b></span>' +
        '<span>農田覆蓋<b style="color:#E69F00">' + simFarm + '%</b></span>';
      yearNote.innerHTML = '拉動下方「開墾蔗田面積」與「鹿皮收購強度」，觀察梅花鹿棲地如何同時被收購與農田壓縮。';
    }
    ticker.wake();
  }

  /* 指標刷讀事件 */
  let scrubbing = false;
  function scrubAt(clientX) {
    if (mode !== 'record') {
      mode = 'record';
      simToggle.setAttribute('aria-pressed', 'false');
      modelBar.hidden = true;
      modeTag.className = 'u4-tag record';
      modeTag.innerHTML = ICONS.doc + '史料帳本模式';
    }
    const r = lSvg.getBoundingClientRect();
    const fx = clamp((clientX - r.left) / r.width, 0, 1);
    const ux = fx * LW;
    const yr = Y0 + Math.floor((ux - ML) / stepX);
    syncYear(yr);
  }
  ledgerWrap.addEventListener('pointerdown', e => {
    scrubbing = true;
    ledgerWrap.setPointerCapture(e.pointerId);
    scrubAt(e.clientX);
  });
  ledgerWrap.addEventListener('pointermove', e => { if (scrubbing) scrubAt(e.clientX); });
  ledgerWrap.addEventListener('pointerup', () => { scrubbing = false; });
  ledgerWrap.addEventListener('pointercancel', () => { scrubbing = false; });
  lSvg.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); syncYear(curYear - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); syncYear(curYear + 1); }
  });

  simToggle.addEventListener('click', () => {
    mode = mode === 'record' ? 'model' : 'record';
    const isMod = mode === 'model';
    simToggle.setAttribute('aria-pressed', String(isMod));
    modelBar.hidden = !isMod;
    modeTag.className = 'u4-tag ' + (isMod ? 'model' : 'record');
    modeTag.innerHTML = isMod ? (ICONS.sliders + '教學示意模式') : (ICONS.doc + '史料帳本模式');
    syncYear(curYear);
  });

  modelBar.querySelector('#s3FarmIn').addEventListener('input', e => { simFarm = +e.target.value; syncYear(curYear); });
  modelBar.querySelector('#s3HuntIn').addEventListener('input', e => { simHunt = +e.target.value; syncYear(curYear); });

  const ticker = createTicker(stage, renderPlain, { idleMs: 14000 });
  syncYear(1650);
  renderPlain(0.016);
})();
