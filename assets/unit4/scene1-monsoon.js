/* 幕 1｜全球季風與白銀流向：為什麼全世界的船都擠到臺灣旁邊？
   互動：旋轉季風羅盤（夏西南↔冬東北）、放船受風航行、大明海禁封鎖改道、點選海上史料浮標 */
(function () {
  'use strict';
  const stage = document.getElementById('s1Stage');
  if (!stage || !window.U4 || !window.U4D || typeof LANDS === 'undefined') return;

  const { el, svgEl, ICONS, mercatorProj, geoToPath, createTicker, makePopover, clamp } = window.U4;
  const D = window.U4D.s1;

  const W = 1000, H = 560;
  const proj = mercatorProj([99, 144, -9, 39], W, H, 10);

  let season = 'summer'; // 'summer' (SW -> NE) | 'winter' (NE -> SW)
  let seaBan = false;

  /* 1. SVG 底圖（深色海圖＋陸地＋海禁層＋太平洋大帆船入流＋浮標） */
  const svg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: '0 0 ' + W + ' ' + H,
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': '16 至 17 世紀東亞季風與白銀貿易航線互動海圖'
  }, stage);

  svgEl('rect', { width: W, height: H, fill: '#0c1822' }, svg);

  /* 經緯格線 */
  const gridG = svgEl('g', { stroke: 'rgba(159,180,196,0.1)', 'stroke-width': '1', fill: 'none' }, svg);
  [105, 115, 125, 135].forEach(lon => {
    const a = proj(lon, -9), b = proj(lon, 39);
    svgEl('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, gridG);
  });
  [0, 10, 20, 30].forEach(lat => {
    const a = proj(99, lat), b = proj(144, lat);
    svgEl('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, gridG);
  });

  /* 陸地 */
  svgEl('path', {
    d: geoToPath(LANDS.ea, proj),
    fill: '#22333f',
    stroke: '#395264',
    'stroke-width': '1'
  }, svg);

  /* 臺灣醒目外框 */
  const twPt = proj(120.9, 23.7);
  svgEl('ellipse', {
    cx: twPt[0], cy: twPt[1], rx: 22, ry: 34,
    fill: 'rgba(242,193,78,0.14)', stroke: '#f2c14e', 'stroke-width': '1.6', 'stroke-dasharray': '4 3'
  }, svg);

  /* 太平洋大帆船入流箭頭（右側導引） */
  const manPt = proj(120.98, 14.6);
  const pacStart = [W - 14, manPt[1] - 18];
  svgEl('path', {
    d: 'M' + pacStart[0] + ',' + pacStart[1] + ' Q' + (W - 120) + ',' + (manPt[1] - 32) + ' ' + (manPt[0] + 12) + ',' + manPt[1],
    fill: 'none', stroke: '#D55E00', 'stroke-width': '2.4', 'stroke-dasharray': '8 5'
  }, svg);
  svgEl('text', {
    x: W - 18, y: pacStart[1] - 10, 'text-anchor': 'end', class: 'map-lbl', fill: '#ffb085',
    text: '← 美洲波托西白銀（1565 起馬尼拉大帆船）'
  }, svg);

  /* 海域與陸地名稱 */
  [['大明（明國）', 112.5, 29.5, 'map-lbl'], ['日本', 136.5, 36.2, 'map-lbl'],
   ['菲律賓', 123.5, 11.2, 'map-lbl'], ['南洋群島', 112.5, -1.5, 'map-lbl'],
   ['臺灣海峽', 118.2, 22.0, 'map-lbl sea'], ['南海', 114.2, 13.5, 'map-lbl sea'],
   ['東海', 125.8, 29.5, 'map-lbl sea']].forEach(([t, lo, la, cls]) => {
    const p = proj(lo, la);
    svgEl('text', { x: p[0], y: p[1], 'text-anchor': 'middle', class: cls, text: t }, svg);
  });

  /* 大明海禁封鎖層（預設隱藏） */
  const banG = svgEl('g', { id: 's1BanLayer', style: 'display:none' }, svg);
  const fjCoast = [[113.5, 22.0], [116.5, 23.0], [118.4, 24.5], [120.2, 26.8], [121.6, 29.8]].map(p => proj(p[0], p[1]));
  svgEl('path', {
    d: 'M' + fjCoast.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L'),
    fill: 'none', stroke: '#ff6b52', 'stroke-width': '6', 'stroke-linecap': 'round', 'stroke-dasharray': '10 8', opacity: '0.88'
  }, banG);
  const mcP = proj(113.55, 22.19), phP = proj(119.55, 23.54);
  [[mcP, '澳門受阻（1622）'], [phP, '澎湖拆城（1624）']].forEach(([p, lb]) => {
    svgEl('circle', { cx: p[0], cy: p[1], r: 16, fill: 'rgba(213,94,0,0.28)', stroke: '#ff7b54', 'stroke-width': '2' }, banG);
    svgEl('text', { x: p[0] - 18, y: p[1] - 18, 'text-anchor': 'end', class: 'map-lbl', fill: '#ffb299', text: lb }, banG);
  });
  const banLabelP = proj(116.8, 26.4);
  svgEl('text', {
    x: banLabelP[0], y: banLabelP[1], 'text-anchor': 'end', class: 'map-lbl', fill: '#ff8f7a',
    text: '大明海禁封鎖（禁私出海）'
  }, banG);

  /* 2. Canvas 季風粒子與實時船隻航行層 */
  const cv = el('canvas', { class: 'u4-layer pe-none', width: W, height: H }, stage);
  const ctx = cv.getContext('2d');

  /* 3. 上層 SVG：港口點與可點選史料浮標 */
  const topSvg = svgEl('svg', {
    class: 'u4-layer',
    viewBox: '0 0 ' + W + ' ' + H,
    preserveAspectRatio: 'xMidYMid slice'
  }, stage);

  D.ports.forEach(pt => {
    const p = proj(pt.lon, pt.lat);
    const g = svgEl('g', { transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')' }, topSvg);
    svgEl('circle', { r: pt.id === 'tayouan' ? 7 : 5, fill: pt.col, stroke: '#0c1822', 'stroke-width': '2' }, g);
    const dx = pt.id === 'fujian' || pt.id === 'macau' ? -10 : 10;
    const anchor = dx < 0 ? 'end' : 'start';
    const dy = pt.id === 'penghu' ? -12 : pt.id === 'tayouan' ? 16 : 4;
    svgEl('text', { x: dx, y: dy, 'text-anchor': anchor, class: 'map-lbl', text: pt.name }, g);
  });

  const pop = makePopover(stage, 's1Pop');

  D.buoys.forEach(b => {
    const p = proj(b.lon, b.lat);
    const g = svgEl('g', {
      class: 'svg-btn',
      transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')',
      tabindex: '0',
      role: 'button',
      'aria-label': b.title
    }, topSvg);
    svgEl('circle', { r: 22, fill: 'transparent' }, g);
    svgEl('circle', { r: 10, fill: '#0f1e29', stroke: '#f2c14e', 'stroke-width': '2.2' }, g);
    svgEl('circle', { r: 3.5, fill: '#f2c14e' }, g);
    svgEl('text', {
      x: 0, y: -15, 'text-anchor': 'middle', class: 'map-lbl', fill: '#f2c14e',
      text: b.yr
    }, g);
    const open = () => pop.show({ title: b.title, meta: b.meta, kind: b.kind, html: b.html, src: b.src });
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* 4. 季風粒子與帆船物理 */
  const particles = Array.from({ length: 68 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    len: 14 + Math.random() * 18,
    spd: 55 + Math.random() * 45,
    life: Math.random()
  }));

  const ships = [];
  function spawnShip(typeId, showHint) {
    const ft = D.fleetTypes.find(f => f.id === typeId) || D.fleetTypes[0];
    const startPt = proj(ft.from[0], ft.from[1]);
    let targetLonLat = season === 'summer' ? ft.summerTo : ft.winterTo;
    let viaLonLat = ft.via;
    if (seaBan && ft.id === 'voc') {
      viaLonLat = [119.55, 23.54];
      targetLonLat = [120.16, 23.00];
    }
    const viaPt = proj(viaLonLat[0], viaLonLat[1]);
    const endPt = proj(targetLonLat[0], targetLonLat[1]);
    ships.push({
      ft,
      pts: [startPt, viaPt, endPt],
      seg: 0,
      t: 0,
      x: startPt[0],
      y: startPt[1],
      trail: [[startPt[0], startPt[1]]],
      done: false,
      bounceMsg: ''
    });
    if (ships.length > 8) ships.shift();
    if (showHint) {
      readout.innerHTML = '<b>' + ft.name + '</b>出航：' + (seaBan && ft.id === 'voc'
        ? '海禁擋住澳門與澎湖，1624 轉進臺灣大員！'
        : ft.note);
    }
    ticker.wake();
  }

  function updateShipTargets() {
    ships.forEach(s => {
      const dst = (seaBan && s.ft.id === 'voc')
        ? [120.16, 23.00]
        : (season === 'summer' ? s.ft.summerTo : s.ft.winterTo);
      const endPt = proj(dst[0], dst[1]);
      s.pts = [[s.x, s.y], proj(s.ft.via[0], s.ft.via[1]), endPt];
      s.seg = 0;
      s.t = 0;
      s.done = false;
    });
  }

  function renderFrame(dt) {
    ctx.clearRect(0, 0, W, H);
    /* 風向向量（夏：西南→東北 +x -y；冬：東北→西南 -x +y） */
    const ang = season === 'summer' ? -Math.PI / 4.2 : (3 * Math.PI) / 4.2;
    const vx = Math.cos(ang), vy = Math.sin(ang);

    /* 畫季風流線 */
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += vx * p.spd * dt;
      p.y += vy * p.spd * dt;
      if (p.x < -30) p.x = W + 20;
      if (p.x > W + 30) p.x = -20;
      if (p.y < -30) p.y = H + 20;
      if (p.y > H + 30) p.y = -20;
      ctx.strokeStyle = season === 'summer' ? 'rgba(242,193,78,0.28)' : 'rgba(86,180,233,0.32)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - vx * p.len, p.y - vy * p.len);
      ctx.stroke();
    }

    /* 畫船隻與航跡 */
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s.done && dt > 0) {
        const a = s.pts[s.seg], b = s.pts[s.seg + 1];
        if (b) {
          const dist = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          s.t += (dt * 115) / dist;
          if (s.t >= 1) {
            s.x = b[0]; s.y = b[1]; s.t = 0; s.seg++;
            if (s.seg >= s.pts.length - 1) s.done = true;
          } else {
            s.x = a[0] + (b[0] - a[0]) * s.t;
            s.y = a[1] + (b[1] - a[1]) * s.t;
          }
          s.trail.push([s.x, s.y]);
          if (s.trail.length > 75) s.trail.shift();
        }
      }

      /* 航跡 */
      if (s.trail.length > 1) {
        ctx.strokeStyle = s.ft.col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(s.trail[0][0], s.trail[0][1]);
        for (let k = 1; k < s.trail.length; k++) ctx.lineTo(s.trail[k][0], s.trail[k][1]);
        ctx.stroke();
      }

      /* 帆船剪影 */
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.fillStyle = s.ft.col;
      ctx.strokeStyle = '#0c1822';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, 3); ctx.lineTo(10, 3); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 3); ctx.lineTo(0, -11); ctx.lineTo(9, -1); ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  /* 5. 浮動 HUD：左上（海禁開關＋狀態）、右上（季風羅盤）、左下（放船列） */
  const hudTop = el('div', { class: 'u4-hud-top' }, stage);
  const leftBar = el('div', { class: 'u4-pill-bar' }, hudTop);
  el('span', { class: 'u4-tag model', html: ICONS.sliders + '教學示意：季風流場' }, leftBar);

  const banBtn = el('button', {
    type: 'button', class: 'u4-btn', 'aria-pressed': 'false',
    html: ICONS.shield + '大明海禁封鎖層'
  }, leftBar);

  const sleepBadge = el('span', { class: 'u4-sleep', text: '互動即流動' }, leftBar);

  /* 旋轉季風羅盤 */
  const compassBtn = el('button', {
    type: 'button', class: 's1-compass',
    'aria-label': '切換季風風向，目前為夏天西南季風'
  }, hudTop);
  compassBtn.innerHTML =
    '<svg width="92" height="92" viewBox="-46 -46 92 92" aria-hidden="true">' +
      '<circle r="40" fill="none" stroke="rgba(159,180,196,0.35)" stroke-width="1.5"/>' +
      '<text x="0" y="-28" text-anchor="middle" fill="#9fb4c4" font-size="11" font-weight="700">北</text>' +
      '<text x="0" y="36" text-anchor="middle" fill="#9fb4c4" font-size="11" font-weight="700">南</text>' +
      '<text x="31" y="4" text-anchor="middle" fill="#9fb4c4" font-size="11" font-weight="700">東</text>' +
      '<text x="-31" y="4" text-anchor="middle" fill="#9fb4c4" font-size="11" font-weight="700">西</text>' +
      '<g id="s1Needle" style="transition:transform 220ms ease-out">' +
        '<path d="M0,-24 L7,4 L0,-2 L-7,4 Z" fill="#f2c14e"/>' +
        '<path d="M0,24 L6,-2 L0,3 L-6,-2 Z" fill="#56B4E9"/>' +
      '</g>' +
    '</svg>' +
    '<span class="s1-compass-lab" id="s1SeasonLab">夏・西南風 ↗</span>';

  const hudBot = el('div', { class: 'u4-hud-bot' }, stage);
  const shipRow = el('div', { class: 's1-ships', role: 'group', 'aria-label': '放船進港口' }, hudBot);
  D.fleetTypes.forEach(ft => {
    const b = el('button', {
      type: 'button', class: 's1-ship-btn',
      html: '<span class="sw" style="background:' + ft.col + '"></span>' + ICONS.ship + ft.name
    }, shipRow);
    b.addEventListener('click', () => spawnShip(ft.id, true));
  });

  const readout = el('div', {
    class: 's1-readout', 'aria-live': 'polite',
    html: '點左下角放船，或按右上角<b>季風羅盤</b>切換夏冬風向；點金色圓點看 1582–1624 史料。'
  }, hudBot);

  function setSeason(next) {
    season = next;
    const needle = compassBtn.querySelector('#s1Needle');
    const lab = compassBtn.querySelector('#s1SeasonLab');
    if (season === 'summer') {
      needle.setAttribute('transform', 'rotate(45)');
      lab.textContent = '夏・西南風 ↗';
      compassBtn.setAttribute('aria-label', '切換季風風向，目前為夏天西南季風，船往北開向臺灣與長崎');
      readout.innerHTML = '<b>夏天吹西南季風</b>：帆船順風北上，經過臺灣海峽前往日本長崎。';
    } else {
      needle.setAttribute('transform', 'rotate(225)');
      lab.textContent = '冬・東北風 ↙';
      compassBtn.setAttribute('aria-label', '切換季風風向，目前為冬天東北季風，船往南回馬尼拉與巴達維亞');
      readout.innerHTML = '<b>冬天吹東北季風</b>：帆船順風南下，把白銀與生絲運回馬尼拉與巴達維亞。兩股季風交會口就在臺灣！';
    }
    updateShipTargets();
    ticker.wake();
  }

  compassBtn.addEventListener('click', () => setSeason(season === 'summer' ? 'winter' : 'summer'));
  compassBtn.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setSeason(season === 'summer' ? 'winter' : 'summer');
    }
  });

  banBtn.addEventListener('click', () => {
    seaBan = !seaBan;
    banBtn.setAttribute('aria-pressed', String(seaBan));
    banG.style.display = seaBan ? '' : 'none';
    if (seaBan) {
      readout.innerHTML = '<b>大明海禁封鎖啟動</b>：福建禁私出海，荷蘭 1622 攻澳門失敗、1624 澎湖風櫃尾被明軍逼退拆城，轉進大員！';
      spawnShip('voc', false);
    } else {
      readout.innerHTML = '已關閉海禁封鎖層。再按左下角放不同船隻試試看！';
    }
    updateShipTargets();
    ticker.wake();
  });

  const ticker = createTicker(stage, renderFrame, {
    idleMs: 14000,
    onState: st => {
      sleepBadge.textContent = st === 'run' ? '季風流動中' : st === 'reduced' ? '靜態呈現' : '已省電暫停（點一下喚醒）';
    }
  });

  setSeason('summer');
  spawnShip('silk', false);
  spawnShip('silver', false);
  renderFrame(0.016);
})();
