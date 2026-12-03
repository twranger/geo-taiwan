/* 第四單元 第四章 4-4：一船一船的鹿皮去哪裡了？（#deerskin 第二版全面重構）
   兩種模式嚴格分開：
   - 史料紀錄（不能改）：24 年核對過的鹿皮出口動態長條圖＋同步四站貿易流向圖（點任一站看付出／得到）
   - 試試看（模型示意）：即時動態 SVG 桑基分帳流向圖（拉動收購價與交換價，看 10 份日本售價如何流向各方）
   史實與出處完全保留自原版 assets/deerskin.js（吳聰敏 2016；吳聰敏 2023〈贌社〉講義）。 */
(function () {
  'use strict';
  const root = document.getElementById('dsApp');
  if (!root) return;

  const RECORD = [
    [1636, 71700], [1637, 151980], [1638, 143765], [1639, 15180], [1640, 88901], [1641, 20760],
    [1642, 62972], [1643, 38384], [1644, 51221], [1645, 35420], [1646, 55409], [1647, 54745],
    [1648, 64867], [1649, 83474], [1650, 84923], [1651, 99291], [1652, 56700], [1653, 32120],
    [1654, 113384], [1655, 73022], [1656, 59762], [1657, 105791], [1658, 134280], [1659, 69890]
  ].map(([y, n]) => ({ y, n }));

  const RECORD_SRC = {
    text: '吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉，《經濟論文叢刊》44 卷 3 期，第 407 頁附錄表；數字原本由永積洋子（1999）和中村孝志（1997）整理。',
    url: 'https://homepage.ntu.edu.tw/~ntut019/ltes/Dutch-trade-TER.pdf',
    link: '論文 PDF'
  };
  const PACHT = 'https://homepage.ntu.edu.tw/~ntut019/te400/bm-T4A-Pacht.pdf';

  const ROLES = [
    { id: 'hunter', short: '1. 原住民獵人', name: '原住民獵人', col: '#009E73',
      give: ['到平原上打鹿、剝皮、曬乾', '鹿皮、鹿肉、鹿角'],
      get: ['社商帶進村社的布、鐵鍋、鹽'],
      note: '鹿是村社自己的食物和生活。打得越多，以後的鹿就越少。' },
    { id: 'pacht', short: '2. 漢人社商', name: '漢人社商（贌社）', col: '#56B4E9',
      give: ['參加荷蘭人辦的標售，出價買下一個村社一年的交易權，這筆錢叫「贌金」，交給荷蘭東印度公司', '把布、鐵鍋、鹽運進村社'],
      get: ['這一年只有他能在這個村社收購鹿皮、鹿肉、鹿角', '鹿肉和鹿角可以運到福建賣'],
      note: '鹿皮一定要照公司事先公布的價錢，賣給大員的公司。1648 年，村社抱怨社商的東西太貴，公司開始規定交換的價錢。' },
    { id: 'voc', short: '3. 荷蘭商務員', name: '荷蘭商務員', col: '#E69F00',
      give: ['照公布的價錢向社商收購鹿皮', '用船把鹿皮運到日本'],
      get: ['社商交來的贌金（公司的收入）', '鹿皮在日本賣掉的錢'],
      note: '荷蘭東印度公司是一家公司，來臺灣是為了做生意、賺錢。' },
    { id: 'japan', short: '4. 日本買家', name: '日本買家', col: '#0072B2',
      give: ['付錢買鹿皮'],
      get: ['從臺灣運來的鹿皮'],
      note: '日本人買這麼多鹿皮做什麼用？目前還沒找到可以引用的出處，所以這裡先不寫。' }
  ];

  const IC = {
    rec: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
    mod: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
  };

  const fmt = n => n.toLocaleString('zh-Hant');
  const MAX_N = Math.max(...RECORD.map(r => r.n));
  const MIN_N = Math.min(...RECORD.map(r => r.n));
  const SELL = 10, SHIP = 1;

  let mode = 'rec', role = 'hunter', selYear = 1637, buy = 5, goods = 2;

  /* 史料模式：24 年互動長條圖＋即時流向鏈 SVG */
  function buildRecSVG() {
    const W = 700, H = 228, M = { l: 52, r: 14, t: 22, b: 32 };
    const n = RECORD.length, bw = (W - M.l - M.r) / n;
    const y = v => H - M.b - (v / 160000) * (H - M.t - M.b);
    let s = `<svg id="dsBarSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="1636 到 1659 年荷蘭人運到日本的鹿皮張數互動圖">`;
    [0, 40000, 80000, 120000, 160000].forEach(v => {
      s += `<line x1="${M.l}" x2="${W - M.r}" y1="${y(v)}" y2="${y(v)}" class="td-grid"/>` +
        `<text x="${M.l - 6}" y="${y(v) + 4}" text-anchor="end" class="td-ax">${v ? (v / 10000) + ' 萬' : '0'}</text>`;
    });
    RECORD.forEach((r, i) => {
      const x = M.l + i * bw + bw * 0.14, w = bw * 0.72;
      const isHi = r.n === MAX_N || r.n === MIN_N;
      const fill = r.y === selYear ? '#c93b22' : isHi ? '#D55E00' : '#0072B2';
      s += `<rect data-dy="${r.y}" tabindex="0" role="button" aria-label="${r.y} 年 ${fmt(r.n)} 張" x="${x}" y="${y(r.n)}" width="${w}" height="${H - M.b - y(r.n)}" fill="${fill}" rx="2" class="td-bar${r.y === selYear ? ' sel' : ''}"><title>${r.y} 年：${fmt(r.n)} 張</title></rect>`;
      if (r.y % 4 === 0) s += `<text x="${x + w / 2}" y="${H - M.b + 20}" text-anchor="middle" class="td-ax">${r.y}</text>`;
    });
    s += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}" class="td-base"/></svg>`;
    return s;
  }

  function buildChainFlowSVG() {
    const rec = RECORD.find(r => r.y === selYear) || RECORD[0];
    const thick = Math.max(4, Math.min(18, (rec.n / MAX_N) * 18));
    const stops = [
      { id: 'hunter', x: 86, t: '原住民村社', sub: '打鹿曬皮', c: '#009E73' },
      { id: 'pacht', x: 258, t: '漢人社商', sub: '贌社標售', c: '#56B4E9' },
      { id: 'voc', x: 434, t: '大員公司', sub: '收購裝船', c: '#E69F00' },
      { id: 'japan', x: 610, t: '日本長崎', sub: '海外買家', c: '#0072B2' }
    ];
    let s = `<svg viewBox="0 0 700 132" role="img" aria-label="鹿皮從村社經過社商與大員運往日本的動態流向圖">
      <rect width="700" height="132" rx="10" fill="var(--surface-2)"/>
      <path d="M86,62 L610,62" fill="none" stroke="color-mix(in srgb, #0072B2 22%, var(--surface))" stroke-width="${thick + 6}" stroke-linecap="round"/>
      <path class="ds2-flow-bar" d="M86,62 L610,62" fill="none" stroke="#0072B2" stroke-width="${thick}" stroke-linecap="round"/>
      <text x="348" y="24" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">${rec.y} 年出口流量：${fmt(rec.n)} 張鹿皮（流線寬度隨該年張數變化）</text>`;
    stops.forEach(st => {
      const sel = st.id === role;
      s += `<g data-role="${st.id}" tabindex="0" role="button" aria-label="${st.t}" style="cursor:pointer">
        <circle cx="${st.x}" cy="62" r="${sel ? 20 : 16}" fill="${st.c}" stroke="${sel ? 'var(--ink)' : '#ffffff'}" stroke-width="${sel ? 3.5 : 2.5}"/>
        <text x="${st.x}" y="102" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${st.t}</text>
        <text x="${st.x}" y="120" text-anchor="middle" font-size="12" fill="var(--muted)">${st.sub}</text>
      </g>`;
    });
    s += `</svg>`;
    return s;
  }

  /* 試試看模式：即時動態 SVG 桑基分帳圖 */
  function buildSankeySVG() {
    const g = Math.min(goods, buy), p = buy - g, c = SELL - SHIP - buy;
    const W = 700, H = 320, y0 = 45, totalH = 210;
    const scale = totalH / SELL;
    const bands = [
      { n: '荷蘭東印度公司賺的', v: c, col: '#0072B2', txt: '#ffffff' },
      { n: '漢人社商賺的', v: p, col: '#56B4E9', txt: '#10313b' },
      { n: '原住民獵人換到的東西', v: g, col: '#E69F00', txt: '#10313b' },
      { n: '海上運費', v: SHIP, col: '#8fa3ab', txt: '#10313b' }
    ];
    let curY = y0;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="一張鹿皮在日本賣十份錢的即時分帳流向圖">
      <rect width="${W}" height="${H}" rx="10" fill="var(--surface-2)"/>
      <rect x="24" y="${y0}" width="110" height="${totalH}" rx="8" fill="#10313b"/>
      <text x="79" y="${y0 + totalH / 2 - 8}" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">日本售價</text>
      <text x="79" y="${y0 + totalH / 2 + 16}" text-anchor="middle" font-size="22" font-weight="700" fill="#E69F00" class="num">${SELL} 份</text>`;

    let targetY = 20;
    bands.forEach(b => {
      const h = Math.max(0, b.v * scale);
      const boxH = Math.max(30, h);
      if (h > 0) {
        const sy1 = curY, sy2 = curY + h;
        const ty1 = targetY + (boxH - h) / 2, ty2 = ty1 + h;
        const d = `M134,${sy1} C260,${sy1} 310,${ty1} 420,${ty1} L420,${ty2} C310,${ty2} 260,${sy2} 134,${sy2} Z`;
        s += `<path d="${d}" fill="${b.col}" fill-opacity="0.72"/>`;
      }
      s += `<rect x="420" y="${targetY}" width="256" height="${boxH}" rx="8" fill="${b.col}"/>
        <text x="434" y="${targetY + boxH / 2 + 5}" font-size="14" font-weight="700" fill="${b.txt}">${b.n}</text>
        <text x="662" y="${targetY + boxH / 2 + 5}" text-anchor="end" font-size="16" font-weight="700" fill="${b.txt}" class="num">${b.v} 份</text>`;
      curY += h;
      targetY += boxH + 10;
    });
    s += `</svg>`;
    return s;
  }

  function rolePanelHTML() {
    const r = ROLES.find(x => x.id === role);
    return `
      <div>
        <h3 style="margin-bottom:8px">一張鹿皮經過四種人的手</h3>
        <div class="ds2-chain-btns" role="group" aria-label="選擇貿易鏈上的角色">
          ${ROLES.map(x => `<button type="button" data-role="${x.id}" aria-pressed="${x.id === role}">${x.short}</button>`).join('')}
        </div>
      </div>
      <div class="ds2-role-grid" aria-live="polite">
        <div class="ds2-role-box"><h4>付出</h4><ul>${r.give.map(t => `<li>${t}</li>`).join('')}</ul></div>
        <div class="ds2-role-box"><h4>得到</h4><ul>${r.get.map(t => `<li>${t}</li>`).join('')}</ul></div>
      </div>
      <p>${r.note}</p>
      <p class="src">出處：吳聰敏〈贌社〉（臺灣大學經濟學系講義，2023）<a href="${PACHT}" target="_blank" rel="noopener">PDF</a>。贌社從 1644 年開始。</p>`;
  }

  function render() {
    const rec = RECORD.find(r => r.y === selYear) || RECORD[0];
    let leftHTML, rightHTML;
    if (mode === 'rec') {
      leftHTML = `
        <div class="u4-map-toolbar">
          <span class="ds2-badge ds2-rec">${IC.rec}史料紀錄・不能改</span>
          <span class="td-readout" id="dsReadout">${rec.y} 年：${fmt(rec.n)} 張鹿皮</span>
        </div>
        <div class="ds2-viz">
          ${buildRecSVG()}
          ${buildChainFlowSVG()}
        </div>
        <div class="u4-map-dock">
          <p class="note">最多的一年是 <b class="num">1637</b> 年（<span class="num">${fmt(MAX_N)}</span> 張）；最少是 <b class="num">1639</b> 年（<span class="num">${fmt(MIN_N)}</span> 張）。紀錄只記下運走多少，獵人家裡還剩多少鹿，紀錄上沒有。</p>
          <p class="src" style="margin-top:6px">出處：${RECORD_SRC.text}<a href="${RECORD_SRC.url}" target="_blank" rel="noopener">${RECORD_SRC.link}</a></p>
        </div>`;
      rightHTML = rolePanelHTML();
    } else {
      leftHTML = `
        <div class="u4-map-toolbar">
          <span class="ds2-badge ds2-mod">${IC.mod}試試看・模型示意（非史料）</span>
          <span class="note">假設日本售價 ${SELL} 份、運費 ${SHIP} 份</span>
        </div>
        <div class="ds2-viz" id="dsSankeyWrap">
          ${buildSankeySVG()}
          <div class="ds2-sl"><label for="dsBuy">公司向社商收購一張鹿皮，付幾份？</label><input type="range" id="dsBuy" min="2" max="8" step="1" value="${buy}"><output for="dsBuy" id="dsBuyV">${buy} 份</output></div>
          <div class="ds2-sl"><label for="dsGoods">社商拿多少份的布和鹽，跟獵人換一張鹿皮？</label><input type="range" id="dsGoods" min="1" max="8" step="1" value="${goods}"><output for="dsGoods" id="dsGoodsV">${goods} 份</output></div>
          <div id="dsModWarn" aria-live="polite">${goods > buy ? '<p class="note" style="color:var(--typhoon);font-weight:700">社商換給獵人的東西比公司付他的還多，他會虧錢，所以模型把它算成和收購價一樣。</p>' : ''}</div>
        </div>
        <div class="u4-map-dock">
          <p class="note">想一想：價錢由誰決定？獵人能不能自己把鹿皮賣給別人？（點右邊「漢人社商」找線索。）</p>
        </div>`;
      rightHTML = rolePanelHTML();
    }

    root.innerHTML = `
      <div class="tabs ds2-modes" role="tablist" aria-label="看史料，還是玩模型">
        <button type="button" role="tab" id="dsTabRec" aria-controls="dsPane" aria-selected="${mode === 'rec'}" data-mode="rec">史料紀錄（24 年出口與流向）</button>
        <button type="button" role="tab" id="dsTabMod" aria-controls="dsPane" aria-selected="${mode === 'mod'}" data-mode="mod">試試看（一張鹿皮錢怎麼分）</button>
      </div>
      <div id="dsPane" role="tabpanel" aria-labelledby="${mode === 'rec' ? 'dsTabRec' : 'dsTabMod'}">
        <div class="duo u4-atlas">
          <div class="u4-map-col ds2-col">${leftHTML}</div>
          <div class="u4-side card">${rightHTML}</div>
        </div>
      </div>`;
  }

  root.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]');
    if (m && m.dataset.mode !== mode) { mode = m.dataset.mode; render(); return; }
    const dy = e.target.closest('[data-dy]');
    if (dy) { selYear = +dy.dataset.dy; render(); return; }
    const rl = e.target.closest('[data-role]');
    if (rl) { role = rl.dataset.role; render(); }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      const dy = e.target.closest('[data-dy]');
      if (dy) { e.preventDefault(); selYear = +dy.dataset.dy; render(); return; }
      const rl = e.target.closest('[data-role]');
      if (rl && rl.tagName !== 'BUTTON') { e.preventDefault(); role = rl.dataset.role; render(); }
    }
  });
  root.addEventListener('input', e => {
    if (e.target.id === 'dsBuy') { buy = +e.target.value; $('#dsBuyV').value = buy + ' 份'; }
    else if (e.target.id === 'dsGoods') { goods = +e.target.value; $('#dsGoodsV').value = goods + ' 份'; }
    else return;
    const wrap = $('#dsSankeyWrap');
    if (wrap) {
      wrap.querySelector('svg').outerHTML = buildSankeySVG();
      $('#dsModWarn').innerHTML = goods > buy ? '<p class="note" style="color:var(--typhoon);font-weight:700">社商換給獵人的東西比公司付他的還多，他會虧錢，所以模型把它算成和收購價一樣。</p>' : '';
    }
  });

  render();
})();
