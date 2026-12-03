/* 第四單元 第三章：誰住在臺灣、誰來了？
   3-1 村社是自己的家（#c3-sha）：可點擊的西拉雅五大社與公司關係圖
   3-2 誰占了港口（#rulers）：海岸貼合型勢力範圍＋永遠顯示原住民村社＋1664-1668荷蘭重回雞籠＋快速視角
   3-3 人口大轉變（#c3-pop）
   3-4 郭懷一事件（#c3-kuo）
   出處：周婉窈《少年臺灣史》第二篇 1–4；李文成《上癮臺灣史》02。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined') return;
  const SRC = t => `<p class="src">出處：${t}</p>`;
  const ZB = '周婉窈《少年臺灣史》', LW = '李文成《上癮臺灣史》';

  /* =========================================================
     3-1 村社是自己的家（#c3-sha）
     ========================================================= */
  (function () {
    const svg = d3.select('#shaSvg');
    if (svg.empty()) return;
    svg.selectAll('*').remove();

    /* 淡色地理背景帶（海岸 → 平原 → 東邊丘陵山區） */
    svg.append('rect').attr('x', 0).attr('y', 0).attr('width', 680).attr('height', 440).attr('fill', 'var(--surface-2)');
    svg.append('path').attr('d', 'M515,0 Q495,120 520,250 Q535,340 505,440 L680,440 L680,0 Z')
      .attr('fill', 'color-mix(in srgb, var(--land) 35%, var(--surface-2))');
    svg.append('text').attr('class', 'sha-vs').attr('x', 655).attr('y', 30).attr('text-anchor', 'end').text('山區丘陵');
    svg.append('text').attr('class', 'sha-vs').attr('x', 24).attr('y', 422).text('西南部平原（西拉雅族大社）');

    const V = [
      ['新港社', 82, 290, '離大員最近的大社。1627 年曾有十六名族人隨日本船長到日本見將軍，想借日本力量對抗荷蘭人。後來也最早學用羅馬字寫契約（新港文書）。'],
      ['目加溜灣社', 194, 344, '西拉雅大社之一（今臺南善化一帶），原本自主管理，1635 年後被迫參加荷蘭人的地方會議。'],
      ['蕭壠社', 306, 290, '西拉雅大社之一（今臺南佳里一帶），社內壯丁曾被荷蘭東印度公司徵召參與軍事行動。'],
      ['麻豆社', 418, 344, '很會打仗的大社，荷蘭人剛來時曾打死一整隊荷蘭士兵。1635 年傳染病流行後遭荷蘭人出兵攻打，頭目被殺。'],
      ['大目降社', 526, 290, '西拉雅大社之一（今臺南新化一帶），鄰近淺山丘陵，和其他平原村社有交換與結盟往來。']
    ];
    const HILL = [604, 134, '山區與東部的許多村社，地勢險峻，荷蘭東印度公司一直管不到，維持自己的生活與秩序。'];

    /* 0 以前 */
    const g0 = svg.append('g').attr('class', 'only0');
    const link = (a, b, t) => {
      g0.append('line').attr('class', 'sha-link').attr('x1', a[1]).attr('y1', a[2]).attr('x2', b[1]).attr('y2', b[2]);
      if (t) g0.append('text').attr('class', 'sha-lt mid').attr('x', (a[1] + b[1]) / 2).attr('y', (a[2] + b[2]) / 2 - 14).attr('text-anchor', 'middle').text(t);
    };
    link(V[0], V[1], '交換東西');
    link(V[1], V[2]);
    link(V[2], V[3], '結盟');
    link(V[3], V[4]);
    link(V[4], ['', HILL[0], HILL[1]]);
    g0.append('text').attr('class', 'sha-lt mid').attr('x', 562).attr('y', 222).attr('text-anchor', 'end').text('也會打仗');
    g0.append('text').attr('class', 'sha-head').attr('x', 32).attr('y', 64).text('每個社自己做主');
    g0.append('text').attr('class', 'sha-lt').attr('x', 32).attr('y', 94).text('彼此平等往來，沒有哪一個社管另一個社');

    /* 1、2 以後 */
    const g1 = svg.append('g').attr('class', 'only12');
    const vocG = g1.append('g').attr('class', 'sha-node').attr('tabindex', 0).attr('role', 'button').attr('aria-label', '荷蘭東印度公司');
    vocG.append('rect').attr('class', 'sha-voc').attr('x', 150).attr('y', 30).attr('width', 300).attr('height', 72).attr('rx', 10);
    vocG.append('text').attr('class', 'sha-vt').attr('x', 300).attr('y', 62).attr('text-anchor', 'middle').text('荷蘭東印度公司');
    vocG.append('text').attr('class', 'sha-vs').attr('x', 300).attr('y', 88).attr('text-anchor', 'middle').text('大員長官・赤崁地方會議');
    const vocAct = () => setTip('荷蘭東印度公司', '公司在村社之上多設一層統治：服從的社頭目每年到赤崁開地方會議領取藤杖；不服從就出兵攻打。最多管到將近七萬人。', vocG.node());
    vocG.on('click', vocAct).on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vocAct(); } });

    V.forEach(v => g1.append('line').attr('class', 'sha-rule').attr('x1', 300).attr('y1', 102).attr('x2', v[1]).attr('y2', v[2] - 24));
    [0, 1, 2, 4].forEach(i => {
      const [, x, y] = V[i];
      const s = g1.append('g').attr('class', 'sha-staff').attr('transform', `translate(${x + 26},${y - 26})`);
      s.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 36);
      s.append('circle').attr('cx', 0).attr('cy', -2).attr('r', 5);
    });
    g1.append('text').attr('class', 'sha-lt only1').attr('x', 300).attr('y', 194).attr('text-anchor', 'middle').text('服從的社：頭目拿到鑲銀標誌的藤杖');
    g1.append('text').attr('class', 'sha-warn only1').attr('x', 418).attr('y', 416).attr('text-anchor', 'middle').text('不服從：被出兵攻打');
    g1.append('text').attr('class', 'sha-lt').attr('x', HILL[0]).attr('y', HILL[1] + 42).attr('text-anchor', 'middle').text('公司管不到');

    /* 2 村社的對策 */
    const g2 = svg.append('g').attr('class', 'only2');
    const jpG = g2.append('g').attr('class', 'sha-node').attr('tabindex', 0).attr('role', 'button').attr('aria-label', '日本');
    jpG.append('rect').attr('class', 'sha-jp').attr('x', 16).attr('y', 142).attr('width', 96).attr('height', 48).attr('rx', 10);
    jpG.append('text').attr('class', 'sha-vt').attr('x', 64).attr('y', 174).attr('text-anchor', 'middle').text('日本');
    const jpAct = () => setTip('借日本的力量（1627）', '1627 年，十六位新港社原住民跟著日本船長到日本見將軍，想請日本幫忙抗衡荷蘭人，讓荷蘭人相當緊張。', jpG.node());
    jpG.on('click', jpAct).on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jpAct(); } });

    svg.append('defs').append('marker').attr('id', 'shaAr').attr('viewBox', '0 0 10 10').attr('refX', 7).attr('refY', 5).attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto')
      .append('path').attr('d', 'M0,0L10,5L0,10z').attr('class', 'sha-arhead');
    g2.append('path').attr('class', 'sha-arrow').attr('d', 'M82,262 C 50,238 48,218 60,194').attr('marker-end', 'url(#shaAr)');
    g2.append('circle').attr('class', 'sha-ring').attr('cx', 418).attr('cy', 338).attr('r', 34);
    g2.append('text').attr('class', 'sha-warn').attr('x', 418).attr('y', 416).attr('text-anchor', 'middle').text('麻豆社：很會打仗');
    g2.append('text').attr('class', 'sha-lt').attr('x', 124).attr('y', 222).text('新港社：借日本的力量');

    /* 可點選的村社三角形 */
    const gv = svg.append('g');
    const nodes = [];
    const setTip = (title, desc, el) => {
      nodes.forEach(n => n.classed('sel', n.node() === el));
      $('#shaTip').innerHTML = `<b>${title}</b>：${desc}`;
    };
    const makeVil = (name, x, y, desc, isHill) => {
      const g = gv.append('g').attr('class', 'sha-node').attr('tabindex', 0).attr('role', 'button').attr('aria-label', name);
      g.append('circle').attr('cx', x).attr('cy', y).attr('r', 28).attr('fill', 'transparent');
      g.append('path').attr('class', isHill ? 'sha-v hill' : 'sha-v').attr('d', `M${x},${y - 19}L${x + 19},${y + 13}H${x - 19}Z`);
      g.append('text').attr('class', 'sha-vn').attr('x', x).attr('y', isHill ? y - 26 : y + 36).attr('text-anchor', 'middle').text(name);
      const act = () => setTip(name, desc, g.node());
      g.on('click', act).on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      nodes.push(g);
    };
    V.forEach(([n, x, y, d]) => makeVil(n, x, y, d, false));
    makeVil('山裡的社', HILL[0], HILL[1], HILL[2], true);

    const CARD = [
      `<h3>每個社自己做主</h3><p>原住民族以「社」為單位生活。每個社有自己的頭目或領導的人，幾個社可能結成聯盟，也可能互相打仗，可是<b>沒有哪一個社管另一個社</b>。</p><p>臺南附近是西拉雅族的大社：新港社、目加溜灣社、蕭壠社、麻豆社、大目降社。</p>${SRC(ZB + '第二篇 2')}`,
      `<h3>社的上面，多了一層</h3><p>荷蘭東印度公司在每個社的上面，<b>多加了一層管理的人</b>。原本平等的社，變成一層一層往上管的金字塔。</p><p>服從的社，頭目每年到赤崁參加「地方會議」：長官請吃飯、送禮物，再發給一根鑲著公司銀色標誌的<b>藤杖</b>，代表公司承認他是頭目。</p><p>不服從的社會被出兵攻打。麻豆社的頭目就被殺了，換上願意服從的人，荷蘭人還叫其他社的壯丁一起去打。公司最多管到將近七萬人，但山區和東部很多社，公司一直管不到。</p>${SRC(ZB + '第二篇 2')}`,
      `<h3>村社也有自己的辦法</h3><p>村社不是只能聽話。<b>麻豆社</b>很會打仗，荷蘭人剛來的時候，曾經打死一整隊荷蘭士兵。</p><p><b>新港社</b>想借別人的力量：1627 年，十六個原住民跟著日本船長到日本，去見日本的將軍，想請日本幫忙。這件事讓荷蘭人很緊張。</p><p>後來南臺灣流行傳染病，很多年輕的勇士死了，荷蘭人趁這個機會出兵，大社一個一個被打敗，只好跟公司合作。</p>${SRC(ZB + '第二篇 2〈濱田彌兵衛事件〉；' + LW + ' 02')}<div class="qbox"><b>想一想</b>如果你是麻豆社的頭目，你會跟荷蘭人打，還是跟他們合作？各有什麼好處和壞處？</div>`
    ];
    const tabs = $$('#shaTabs [role=tab]');
    const show = i => {
      svg.attr('data-s', i);
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      $('#shaCard').setAttribute('aria-labelledby', 'shaT' + i);
      $('#shaCard').innerHTML = CARD[i];
    };
    tabs.forEach((t, i) => {
      t.onclick = () => show(i);
      t.onkeydown = e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); const j = (i + d + tabs.length) % tabs.length; show(j); tabs[j].focus(); }
      };
    });
    show(0);
  })();

  /* =========================================================
     3-2 誰占了港口：海岸貼合型勢力地圖（#rulers）
     ========================================================= */
  (function () {
    if (!$('#rulSvg')) return;
    const EV = [
      [1624, '荷蘭人在明國軍隊的壓力下離開澎湖，轉到大員（今臺南安平）登陸，建立奧倫尼亞城，作為和中國、日本做生意的據點。', 'an'],
      [1626, '西班牙人登陸臺灣北部雞籠的社寮島（今基隆和平島），建立聖薩爾瓦多城。', 'kee'],
      [1627, '荷蘭人把奧倫尼亞城改名為「熱蘭遮城」。', 'an'],
      [1628, '西班牙人在淡水建立聖多明哥城，作為經營北部的據點。', 'tam'],
      [1635, '南臺灣流行傳染病以後，荷蘭人出兵攻打麻豆社，之後西南部的大社一個一個被迫服從公司。', 'an'],
      [1636, '荷蘭人出兵小琉球（今屏東琉球鄉），四百多個島上的原住民死去，活下來的人大多被帶走當奴隸；到 1645 年，島上的原住民全部被遷走。', 'an'],
      [1642, '荷蘭人派兵北上趕走西班牙人，勢力擴張到臺灣北部。', 'kee'],
      [1644, '滿人入關，明國的首都北京被攻下，清國開始統治中國。南方還有明國皇族繼續抵抗，後來叫做「南明」。', null],
      [1652, '漢人郭懷一帶著五千多人反抗荷蘭人，只有鐮刀和竹矛，敵不過火槍而失敗，叫做「郭懷一事件」（下面有詳細的說明）。', 'an'],
      [1653, '郭懷一事件以後，荷蘭人在赤崁蓋了普羅文西城（今天赤崁樓的位置），用來防衛和管理漢人。', 'chk'],
      [1661, '鄭成功（國姓爺）帶著大軍從金門出發，經過澎湖，4 月 30 日開進台江內海，五天內赤崁的普羅文西城投降，接著包圍熱蘭遮城。', 'chk'],
      [1662, '熱蘭遮城被圍了大約九個月，荷蘭人簽約投降，2 月 9 日離開大員。鄭氏政權開始統治臺灣西南部。同年 6 月鄭成功病逝，後來由兒子鄭經繼續統治。', 'an'],
      [1664, '荷蘭人想和清國合作對付鄭氏政權，又回到北部的雞籠，重建城堡。', 'kee'],
      [1668, '荷蘭人在雞籠的生意一直做不起來，放棄城堡，再度離開臺灣。', 'kee'],
      [1683, '清國派施琅攻打臺灣，鄭軍在澎湖戰敗，鄭克塽投降。', 'an'],
      [1684, '清國把臺灣西部的一部分畫進自己的領土。', 'an']
    ];
    const who = (y, part) => part === 's'
      ? (y < 1624 ? null : y < 1662 ? 'nl' : y < 1684 ? 'zh' : 'qg')
      : (y < 1626 ? null : y < 1642 ? 'es' : y < 1662 ? 'nl' : y < 1664 ? 'zh' : y < 1668 ? 'nl' : y < 1684 ? 'zh' : 'qg');
    const WHO = { nl: ['荷蘭人', NL], es: ['西班牙人', ES], zh: ['鄭氏政權', ZH], qg: ['清國', QG] };
    const TXT = { nl: '#8a5a00', es: '#a33f00', zh: '#0072B2', qg: '#8f3f73', na: '#007554' };
    const ONC = { nl: '#10313b', es: '#ffffff', zh: '#ffffff', qg: '#10313b', na: '#10313b' };

    let declT = 0, vilMk = [], fMk = [];
    const rm = reliefMap('#rulSvg', {
      crop: [119.3, 122.15, 21.85, 25.4], maxZoom: 6,
      onZoom: () => { cancelAnimationFrame(declT); declT = requestAnimationFrame(runDeclutter); }
    });
    zoomButtons($('#rulBox'), rm, [
      { label: '全臺', home: true },
      { label: '臺南大員', lon: 120.24, lat: 23.06, k: 3.6 },
      { label: '北部雞籠淡水', lon: 121.6, lat: 25.15, k: 3.8 }
    ]);

    /* 貼合海岸線與平原的有機勢力區域（取代舊版的兩個僵硬正圓！） */
    const polyPath = coords => 'M' + coords.map(([lo, la]) => rm.P(lo, la).join(',')).join('L') + 'Z';
    const SOUTH_COAST = [[120.02, 23.48], [120.38, 23.52], [120.52, 23.16], [120.55, 22.62], [120.35, 22.42], [120.14, 22.66], [120.04, 23.02]];
    const NORTH_COAST = [[121.32, 25.24], [121.74, 25.32], [121.96, 25.08], [121.76, 24.96], [121.42, 25.02]];

    const zoneG = rm.g.append('g').attr('class', 'rul-zones');
    const zS = zoneG.append('path').attr('class', 'zone').attr('d', polyPath(SOUTH_COAST))
      .attr('stroke-width', 2.4).attr('stroke-dasharray', '6 4').attr('stroke-linejoin', 'round');
    const zN = zoneG.append('path').attr('class', 'zone').attr('d', polyPath(NORTH_COAST))
      .attr('stroke-width', 2.4).attr('stroke-dasharray', '6 4').attr('stroke-linejoin', 'round');

    /* 原住民族村社（從頭到尾都留在臺灣地圖上） */
    const VIL = [
      ['新港社', 120.296, 23.07, 'r'], ['目加溜灣社', 120.30, 23.13, 'r'],
      ['蕭壠社', 120.17, 23.17, 'l'], ['麻豆社', 120.245, 23.19, 't'],
      ['大目降社', 120.33, 23.02, 'r'], ['大雞籠社', 121.73, 25.12, 'b'],
      ['小琉球', 120.37, 22.34, 'r']
    ];
    vilMk = VIL.map(v => marker(rm, v[1], v[2], {
      label: v[0], color: '#007554', shape: 'triangle', r: 6.5, side: v[3], interactive: false
    }).attr('data-vil', v[0]));
    const lqk = vilMk[vilMk.length - 1];

    /* 外來城堡據點（星堡形狀，與村社三角形清楚區隔） */
    const FORTS = [
      ['熱蘭遮城', 120.1603, 23.0016, 1624, 'l'],
      ['普羅文西城', 120.2025, 22.9975, 1653, 'br'],
      ['聖薩爾瓦多城', 121.765, 25.16, 1626, 'tr'],
      ['聖多明哥城', 121.433, 25.175, 1628, 'tl'],
      ['承天府', 120.205, 22.99, 1662, 'b']
    ];
    fMk = FORTS.map(f => marker(rm, f[1], f[2], {
      label: f[0], color: '#10313b', shape: 'fort', r: 7.5, side: f[4], interactive: false
    }));

    /* 南北勢力狀態標籤 */
    const tagS = rm.pin(119.86, 22.38), tagN = rm.pin(120.42, 25.18);
    [tagS, tagN].forEach(t => {
      t.append('rect').attr('class', 'ztag-bg').attr('rx', 10).attr('height', 28).attr('y', -19);
      t.append('text').attr('class', 'ztag').attr('y', 0);
    });

    function runDeclutter() {
      const visible = [...fMk.filter(m => m.style('display') !== 'none'), ...vilMk];
      declutterLabels(rm.svg.node(), visible, 0);
    }

    /* 時代色帶與年份跳轉按鈕 */
    $('#rulEras').innerHTML = ['s', 'n'].map(part => {
      let out = '', y0 = 1620, cur = who(1620, part);
      for (let y = 1621; y <= 1691; y++) {
        const w = y <= 1690 ? who(y, part) : '__';
        if (w !== cur) {
          if (cur) out += `<i style="left:${(y0 - 1620) / 70 * 100}%;width:${(y - y0) / 70 * 100}%;background:${WHO[cur][1]};color:${cur === 'zh' || cur === 'es' ? '#fff' : '#10313b'}">${(y - y0) >= 7 ? WHO[cur][0].replace('政權', '').replace('人', '') : ''}</i>`;
          y0 = y; cur = w;
        }
      }
      return `<div class="yb-row"><span>${part === 's' ? '南部' : '北部'}</span><div>${out}</div></div>`;
    }).join('');

    $('#rulTicks').innerHTML = [1620, 1630, 1640, 1650, 1660, 1670, 1680, 1690]
      .map(y => `<span style="left:${(y - 1620) / 70 * 100}%">${y}</span>`).join('') +
      EV.map(e => `<b style="left:${(e[0] - 1620) / 70 * 100}%"></b>`).join('');

    const JUMPS = [1624, 1626, 1635, 1642, 1652, 1661, 1662, 1664, 1668, 1683];
    $('#rulJumps').innerHTML = JUMPS.map(y => `<button type="button" data-y="${y}" aria-pressed="false">${y}</button>`).join('');
    $('#rulJumps').addEventListener('click', e => {
      const b = e.target.closest('[data-y]');
      if (!b) return;
      stopRul();
      const y = +b.dataset.y;
      $('#rulYear').value = y;
      drawYear(y);
    });

    let lastY = null;
    function drawYear(y) {
      if (y === lastY) return;
      lastY = y;
      const s = who(y, 's'), n = who(y, 'n');
      zS.attr('fill', s ? WHO[s][1] : NA).attr('stroke', s ? WHO[s][1] : NA).attr('fill-opacity', s ? 0.3 : 0.12).attr('stroke-opacity', s ? 0.85 : 0.3);
      zN.attr('fill', n ? WHO[n][1] : NA).attr('stroke', n ? WHO[n][1] : NA).attr('fill-opacity', n ? 0.32 : 0.12).attr('stroke-opacity', n ? 0.85 : 0.3);

      [[tagS, s, '南部'], [tagN, n, '北部']].forEach(([t, w, p]) => {
        const txt = w ? `${p}港口：${WHO[w][0]}` : `${p}：原住民族`;
        t.select('text').text(txt).attr('fill', TXT[w || 'na']);
        const bb = t.select('text').node().getBBox();
        t.select('rect').attr('x', bb.x - 10).attr('width', bb.width + 20);
      });

      fMk.forEach((m, i) => {
        const visible = y >= FORTS[i][3] && !(FORTS[i][0] === '承天府' && y >= 1684);
        m.style('display', visible ? null : 'none');
      });
      lqk.style('opacity', y >= 1645 ? 0.32 : 1);
      $$('#rulJumps button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.y === y)));

      const past = EV.filter(e => e[0] <= y), e = past[past.length - 1], exact = EV.find(x => x[0] === y);
      const china = y < 1644 ? '明國' : y < 1662 ? '清國（南方還有南明在抵抗）' : '清國';

      $('#rulCard').innerHTML = `
        <div class="yr">${y}<small>年</small></div>
        <div class="meta">這時候統治中國的：${china}</div>
        <div class="who2">
          <span style="background:${s ? WHO[s][1] : NA};color:${ONC[s || 'na']}">南部港口：${s ? WHO[s][0] : '原住民族'}</span>
          <span style="background:${n ? WHO[n][1] : NA};color:${ONC[n || 'na']}">北部港口：${n ? WHO[n][0] : '原住民族'}</span>
          <span style="background:${NA};color:#10313b"><svg viewBox="-7 -7 14 14" width="13" height="13" aria-hidden="true"><path d="M0,-6L6,4H-6Z" fill="#10313b"/></svg>原住民族村社：一直都在</span>
        </div>
        ${s || n ? '<p class="note">外來的人主要占港口和附近的平原。山區、東部和很多村社，仍然是原住民族自己生活、自己管理的地方。</p>' : ''}
        ${exact ? `<span class="k">這一年發生了</span><p>${exact[1]}</p>`
          : e ? `<span class="k">最近一件大事（${e[0]} 年）</span><p>${e[1]}</p>`
          : '<p>這時候還沒有歐洲人在臺灣建立據點。中國和日本的海商、海盜會到臺灣西南海邊做生意或躲藏。澎湖屬於明國，臺灣不是。</p>'}
        ${SRC(ZB + '第二篇 1–4')}`;
      $('#rulYear').setAttribute('aria-valuetext', y + ' 年');
      requestAnimationFrame(runDeclutter);
    }

    $('#rulYear').addEventListener('input', e => { stopRul(); drawYear(+e.target.value); });
    let rulT = null;
    function stopRul() {
      if (rulT) { clearInterval(rulT); rulT = null; }
      $('#rulPlay').innerHTML = '<i class="ic ic-play" aria-hidden="true"></i>';
      $('#rulPlay').setAttribute('aria-label', '播放時間軸');
    }
    $('#rulPlay').onclick = () => {
      if (rulT) { stopRul(); return; }
      const r = $('#rulYear');
      if (+r.value >= 1690) r.value = 1620;
      $('#rulPlay').innerHTML = '<i class="ic ic-pause" aria-hidden="true"></i>';
      $('#rulPlay').setAttribute('aria-label', '暫停播放');
      rulT = setInterval(() => {
        const v = +r.value + 1;
        if (v > 1690) { stopRul(); return; }
        r.value = v;
        drawYear(v);
      }, U4_RM() ? 550 : 250);
    };
    drawYear(1624);
  })();

  /* =========================================================
     3-3 人口大轉變（#c3-pop）
     ========================================================= */
  (function () {
    const box = $('#popChart');
    if (!box) return;
    const MAX = 13;
    const pc = v => (v / MAX * 100).toFixed(2) + '%';
    const NAS = '<svg class="pop-ico" viewBox="-7 -7 14 14" aria-hidden="true"><path d="M0,-6L6,4H-6Z"/></svg>';
    const HAN = '<svg class="pop-ico" viewBox="-7 -7 14 14" aria-hidden="true"><rect x="-5" y="-5" width="10" height="10"/></svg>';
    const G = [
      {
        t: '荷蘭時期（1650 年代）', rows: [
          { ic: NAS, n: '原住民：公司管得到的村社', seg: [[0, 6, 'na'], [6, 7, 'na est']], v: '約 6–7 萬' },
          { ic: NAS, n: '原住民：全島', seg: [[0, 10, 'na unk']], q: 1, v: '可能十多萬，沒辦法算清楚' },
          { ic: HAN, n: '漢人', seg: [[0, 3, 'han'], [3, 5, 'han est']], v: '約 3 萬（最高的估計 5 萬）' }
        ]
      },
      {
        t: '鄭氏時期快結束時（1680 年左右）', rows: [
          { ic: NAS, n: '原住民：全島', seg: [[0, 10, 'na unk']], q: 1, v: '沒有新的估計數字' },
          { ic: HAN, n: '漢人', seg: [[0, 3.65, 'han army'], [3.65, 11, 'han'], [11, 12, 'han est']], v: '可能高達 11–12 萬' }
        ]
      }
    ];
    const row = r => `<div class="pop-row"><div class="pop-n">${r.ic}${r.n}</div><div class="pop-bar">${r.seg.map(s => `<i class="${s[2]}" style="left:${pc(s[0])};width:${pc(s[1] - s[0])}"></i>`).join('')}${r.q ? `<span class="pop-q" style="left:${pc(10)}">？</span>` : ''}</div><div class="pop-v">${r.v}</div></div>`;
    const axis = `<div class="pop-ax" aria-hidden="true">${[0, 2, 4, 6, 8, 10, 12].map(v => `<span style="left:${pc(v)}">${v}${v ? ' 萬' : ''}</span>`).join('')}</div>`;
    const grp = (g, i) => `<div class="pop-g${i ? ' later' : ''}"><h3>${g.t}</h3>${g.rows.map(row).join('')}${i ? '<p class="pop-army"><i class="han army"></i>深色那一段：跟著鄭軍來的士兵和家眷，約 3.6–3.7 萬人</p>' : ''}</div>`;
    const key = `<p class="pop-key"><span><i class="na"></i>書上的估計</span><span><i class="na est"></i>可能更多（估計的範圍）</span><span><i class="na unk"></i>沒辦法算清楚</span></p>`;

    let guessed = false;
    const draw = () => {
      box.innerHTML = grp(G[0], 0) + (guessed ? grp(G[1], 1) : `<div class="pop-g later pop-hide"><h3>${G[1].t}</h3><p>先在右邊猜一猜，再揭曉 1680 年左右的估計。</p></div>`) + axis + key;
    };
    draw();

    const card = $('#popCard');
    card.innerHTML = `<h3>先猜一猜</h3><p>鄭氏政權統治臺灣快結束的時候（1680 年左右），島上的<b>漢人</b>和<b>原住民</b>，哪一邊比較多？</p>
      <div class="pop-guess" role="group" aria-label="選一個答案">
        <button type="button" data-g="na" aria-pressed="false">原住民比較多</button>
        <button type="button" data-g="han" aria-pressed="false">漢人可能已經比較多</button>
        <button type="button" data-g="eq" aria-pressed="false">差不多</button>
      </div><div id="popFb" aria-live="polite"></div>`;
    card.querySelector('.pop-guess').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      card.querySelectorAll('.pop-guess button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      guessed = true;
      draw();
      $('#popFb').innerHTML = `<p style="margin-top:12px">${b.dataset.g === 'han' ? '<b class="ok">猜對了。</b>' : '<b class="no">答案可能和你想的不一樣。</b>'}荷蘭時期，原住民比漢人多很多。鄭氏政權帶來三萬多名士兵和家眷，加上後來不斷搬來的移民，到這時候，<b>漢人可能已經開始比原住民多</b>。這是臺灣歷史上很大的轉變。</p>
        <p class="note" style="margin-top:8px">這些都是歷史學家的估計。那時候沒有全島的人口調查，所以只能寫「大約」「可能」。</p>
        <p style="margin-top:8px">為什麼荷蘭時期只有漢人搬來？公司本來也找日本人來種甘蔗，可是 1635 年日本禁止人民出海，後來就只剩下漢人來開墾。</p>
        ${SRC(ZB + '第二篇 2、4')}
        <div class="qbox"><b>想一想</b>如果鄭成功沒有來，荷蘭人繼續統治臺灣，今天臺灣的人口可能會是什麼樣子？</div>`;
    };
  })();

  /* =========================================================
     3-4 郭懷一事件（#c3-kuo）：一格代表 1,000 個漢人
     ========================================================= */
  (function () {
    const grid = $('#kuoGrid');
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 20 }, (_, i) => `<i data-i="${i}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5L15 15M15 5L5 15"/></svg></i>`).join('');
    const cells = $$('#kuoGrid i');
    const ST = [
      { t: '1652 年以前：大約兩萬個漢人', g: 0, d: '荷蘭東印度公司從福建招來很多漢人，在赤崁一帶和今天的高雄種甘蔗、種稻米。郭懷一事件的時候，臺灣大約有<b>兩萬個漢人</b>。', src: ZB + '第二篇 2' },
      { t: '原因一：甘蔗田突然少了很多', g: 0, d: '1651 年，種甘蔗的田一下子少了很多。很多人沒有工作，農夫和工人的生活變得很苦。', src: ZB + '第二篇 2〈郭懷一事件〉' },
      { t: '原因二：人頭稅', g: 0, d: '公司向每一個漢人收「人頭稅」。漢人不滿意稅收得太多，也不滿意收稅的方式。', src: ZB + '第二篇 2〈郭懷一事件〉' },
      { t: '1652 年 9 月 7 日：起事', g: 1, d: '郭懷一等人帶頭在赤崁起來反抗。參加的人大約有 <b>5,000</b> 個，差不多<b>每四個漢人就有一個</b>。可是他們沒有槍，大多只拿著鐮刀和竹矛。', src: ZB + '第二篇 2〈郭懷一事件〉' },
      { t: '結果：很多人死了', g: 2, d: '荷蘭人派出火槍隊，又找來將近一千個原住民幫忙，答應每殺一個起事的漢人，就給一塊粗棉布當獎賞。郭懷一被新港社的人殺死。前後大約 <b>4,000</b> 個漢人被殺或餓死，差不多<b>每五個漢人就有一個</b>。', src: ZB + '第二篇 2〈郭懷一事件〉；' + LW + ' 02' },
      { t: '後來：公司改了什麼？', g: 2, d: '1653 年，公司取消人頭稅，改成收固定金額的稅。同一年，公司在赤崁街的北邊蓋了普羅文西城（今天赤崁樓的位置），用來防衛，也用來管理漢人。', src: ZB + '第二篇 2' }
    ];
    let i = 0;
    const key = g => `<span><i class="k0"></i>當時的漢人（一格約 1,000 人）</span>` +
      (g >= 1 ? '<span><i class="k1"></i>參加起事（約 5,000 人）</span>' : '') +
      (g >= 2 ? '<span><i class="k2"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5L15 15M15 5L5 15"/></svg></i>被殺或餓死（約 4,000 人）</span>' : '');

    const draw = () => {
      const s = ST[i];
      cells.forEach((c, k) => { c.classList.toggle('j', s.g >= 1 && k < 5); c.classList.toggle('d', s.g >= 2 && k < 4); });
      grid.setAttribute('aria-label', s.g === 0 ? '約兩萬名漢人，每一格代表一千人' : s.g === 1 ? '兩萬名漢人裡，約五千人參加起事' : '兩萬名漢人裡，約五千人參加起事，約四千人被殺或餓死');
      $('#kuoKey').innerHTML = key(s.g);
      $('#kuoCard').innerHTML = `
        <div class="kuo-pills" role="group" aria-label="切換步驟">${ST.map((_, k) => `<button type="button" data-k="${k}" aria-pressed="${k === i}">${k + 1}</button>`).join('')}</div>
        <h3>${s.t}</h3>
        <p>${s.d}</p>
        ${SRC(s.src)}
        ${i === ST.length - 1 ? `<div class="qbox"><b>想一想</b>起事的漢人比荷蘭士兵多很多，為什麼還是失敗了？荷蘭人為什麼要找原住民幫忙？</div>
          <details class="kuo-more"><summary>看看歷史學家怎麼說</summary><p>人數多的一方，打不過武器強的統治者，這在臺灣歷史上一再發生。外來的統治者人很少，常常利用一群在地人去打另一群在地人。</p>${SRC(ZB + '第二篇 2〈郭懷一事件〉')}</details>` : ''}
        <div class="u4-nav-row">
          <button type="button" class="bigbtn alt" id="kuoPrev" ${i ? '' : 'disabled'}>${U4_IC.prev}上一步</button>
          <button type="button" class="bigbtn cta" id="kuoNext">${i < ST.length - 1 ? '下一步' + U4_IC.next : U4_IC.refresh + '從頭再看一次'}</button>
        </div>`;
      $('#kuoCard').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { i = +b.dataset.k; draw(); }; });
      $('#kuoPrev').onclick = () => { i = Math.max(0, i - 1); draw(); };
      $('#kuoNext').onclick = () => { i = i < ST.length - 1 ? i + 1 : 0; draw(); };
    };
    draw();
  })();
})();
