/* 第四單元 第三章：誰住在臺灣、誰來了？（第二版全面重構）
   3-1 村社是自己的家（#c3-sha）：真實臺南平原地形圖＋連續滑桿空間關係形變
   3-2 誰占了港口（#rulers）：雙軌南北可拖曳時間軸＋永遠顯示可點原住民村社＋1664-1668 荷蘭重回雞籠航線
   3-3 人口大轉變（#c3-pop）：點陣人數場（每圖示約 2,000 人）＋滑桿預測再揭曉＋時期切換動畫
   3-4 郭懷一事件（#c3-kuo）：1652 臺南油村—赤崁—大員互動戰術地圖＋同步 20,000 人比例尺
   史實與出處完全保留（周婉窈《少年臺灣史》第二篇 1–4；李文成《上癮臺灣史》02）。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined') return;
  const SRC = t => `<p class="src">出處：${t}</p>`;
  const ZB = '周婉窈《少年臺灣史》', LW = '李文成《上癮臺灣史》';

  /* =========================================================
     3-1 村社是自己的家：真實臺南平原空間轉變圖（#c3-sha）
     ========================================================= */
  (function () {
    if (!$('#shaSvg')) return;
    let declT = 0, mkList = [];
    const rm = reliefMap('#shaSvg', {
      crop: [119.95, 120.72, 22.86, 23.33], maxZoom: 4,
      onZoom: () => { cancelAnimationFrame(declT); declT = requestAnimationFrame(() => declutterLabels(rm.svg.node(), mkList, -1)); }
    });
    zoomButtons($('#shaBox'), rm, [
      { label: '臺南平原與淺山', home: true },
      { label: '大員與新港社', lon: 120.23, lat: 23.04, k: 2.2 },
      { label: '麻豆與蕭壠社', lon: 120.22, lat: 23.18, k: 2.3 }
    ]);

    const defs = rm.svg.select('defs');
    addArrowMarker(defs, 'sha-ar-voc', '#8a5a00', 5);
    addArrowMarker(defs, 'sha-ar-strike', '#D55E00', 5.5);
    addArrowMarker(defs, 'sha-ar-jp', '#0072B2', 5.5);

    const V = [
      { k: 'sinkan', n: '新港社', lo: 120.296, la: 23.070, side: 'r', hill: false,
        d: '離大員最近的大社。1627 年曾有十六名族人隨日本船長到日本見將軍，想借日本力量對抗荷蘭人。後來也最早學用羅馬字寫契約（新港文書）。' },
      { k: 'bakloan', n: '目加溜灣社', lo: 120.302, la: 23.132, side: 'r', hill: false,
        d: '西拉雅大社之一（今臺南善化一帶），原本自主管理，1635 年後被迫參加荷蘭人的地方會議。' },
      { k: 'soulang', n: '蕭壠社', lo: 120.175, la: 23.168, side: 'l', hill: false,
        d: '西拉雅大社之一（今臺南佳里一帶），社內壯丁曾被荷蘭東印度公司徵召參與軍事行動。' },
      { k: 'mattau', n: '麻豆社', lo: 120.248, la: 23.192, side: 't', hill: false,
        d: '很會打仗的大社，荷蘭人剛來時曾打死一整隊荷蘭士兵。1635 年傳染病流行後遭荷蘭人出兵攻打，頭目被殺。' },
      { k: 'tavocan', n: '大目降社', lo: 120.335, la: 23.025, side: 'r', hill: false,
        d: '西拉雅大社之一（今臺南新化一帶），鄰近淺山丘陵，和其他平原村社有交換與結盟往來。' },
      { k: 'hill', n: '山裡的社', lo: 120.565, la: 23.135, side: 'b', hill: true,
        d: '山區與東部的許多村社，地勢險峻，荷蘭東印度公司一直管不到，維持自己的生活與秩序。' }
    ];
    const VOC_PT = [120.160, 23.002];
    const JP_PT = [120.03, 23.275];

    const netG = rm.g.append('g').attr('class', 'sha-net');
    const fxG = rm.g.append('g').attr('class', 'sha-fx');

    /* 荷蘭公司勢力覆蓋範圍（僅蓋平原、不到山區） */
    const VOC_POLY = [[120.08, 22.94], [120.39, 22.97], [120.41, 23.16], [120.32, 23.25], [120.13, 23.22], [120.10, 23.06]];
    const vocZone = netG.append('path').attr('class', 'sha-voc-zone')
      .attr('d', 'M' + VOC_POLY.map(([lo, la]) => rm.P(lo, la).join(',')).join('L') + 'Z');

    /* 階段 0：平等往來虛線 */
    const g0 = netG.append('g');
    [[0, 1], [1, 2], [2, 3], [0, 4], [1, 4], [4, 5], [3, 5]].forEach(([a, b]) => {
      g0.append('path').attr('class', 'sha-peer-line')
        .attr('d', pxCurve(rm.P(V[a].lo, V[a].la), rm.P(V[b].lo, V[b].la), 0.14));
    });
    const addPill = (parent, lon, lat, text) => {
      const p = rm.P(lon, lat);
      const pg = parent.append('g').attr('class', 'sha-tag-pill').attr('transform', `translate(${p[0]},${p[1]})`);
      const tx = pg.append('text').attr('y', 5).text(text);
      const w = text.length * 14 + 16;
      pg.insert('rect', 'text').attr('x', -w / 2).attr('y', -12).attr('width', w).attr('height', 24).attr('rx', 12);
      return pg;
    };
    addPill(g0, 120.23, 23.11, '平等往來・交換・結盟');
    addPill(g0, 120.46, 23.08, '有時也會打仗');

    /* 階段 1：荷蘭公司自上而下管轄與藤杖 */
    const g1 = netG.append('g');
    const vocP = rm.P(VOC_PT[0], VOC_PT[1]);
    [0, 1, 2, 4].forEach(idx => {
      const vp = rm.P(V[idx].lo, V[idx].la);
      g1.append('path').attr('class', 'sha-voc-ray')
        .attr('d', pxCurve(vocP, vp, idx === 2 ? -0.14 : 0.14))
        .attr('marker-end', 'url(#sha-ar-voc)');
      /* 銀頭藤杖小圖示 */
      const st = g1.append('g').attr('transform', `translate(${vp[0] + 15},${vp[1] - 14})`);
      st.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 20).attr('stroke', '#8a5a00').attr('stroke-width', 3).attr('stroke-linecap', 'round');
      st.append('circle').attr('cx', 0).attr('cy', -2).attr('r', 4).attr('fill', '#e6ecef').attr('stroke', '#8a5a00').attr('stroke-width', 1.6);
    });
    const matP = rm.P(V[3].lo, V[3].la);
    g1.append('path').attr('class', 'sha-strike-ray')
      .attr('d', pxCurve(vocP, matP, -0.18))
      .attr('marker-end', 'url(#sha-ar-strike)');
    g1.append('circle').attr('class', 'sha-ring-warn').attr('cx', matP[0]).attr('cy', matP[1]).attr('r', 22);
    addPill(g1, 120.38, 22.94, '服從：到赤崁領鑲銀藤杖');
    addPill(g1, 120.56, 23.22, '山區與東部：公司管不到');

    /* 階段 2：村社的對策（新港社借日本力量＋麻豆社善戰） */
    const g2 = netG.append('g');
    const sinP = rm.P(V[0].lo, V[0].la);
    const jpP = rm.P(JP_PT[0], JP_PT[1]);
    g2.append('path').attr('class', 'sha-jp-arc')
      .attr('d', pxCurve(sinP, jpP, 0.22))
      .attr('marker-end', 'url(#sha-ar-jp)');
    g2.append('circle').attr('class', 'sha-ring-warn').attr('cx', matP[0]).attr('cy', matP[1]).attr('r', 24);
    addPill(g2, 120.12, 23.25, '1627 新港社 16 人赴日本見將軍');
    addPill(g2, 120.35, 23.24, '麻豆社：曾殲滅一整隊荷軍');

    /* 互動標記 */
    const setTip = (title, desc, targetMk, lon, lat) => {
      mkList.forEach(m => m.classed('sel', m === targetMk));
      $('#shaTip').innerHTML = `<b>${title}</b>：${desc}`;
      if (lon != null) {
        const p = rm.P(lon, lat);
        mapRipple(fxG, p[0], p[1], '#007554', 28);
      }
    };

    const vocMk = marker(rm, VOC_PT[0], VOC_PT[1], {
      label: '荷蘭東印度公司（大員・赤崁）', color: NL, shape: 'fort', r: 8.5, side: 'b',
      onClick: () => setTip('荷蘭東印度公司', '公司在村社之上多設一層統治：服從的社頭目每年到赤崁開地方會議領取藤杖；不服從就出兵攻打。最多管到將近七萬人。', vocMk, VOC_PT[0], VOC_PT[1])
    });
    const jpMk = marker(rm, JP_PT[0], JP_PT[1], {
      label: '往日本（1627）', color: ZH, shape: 'diamond', r: 7.5, side: 'r',
      onClick: () => setTip('借日本的力量（1627）', '1627 年，十六位新港社原住民跟著日本船長到日本見將軍，想請日本幫忙抗衡荷蘭人，讓荷蘭人相當緊張。', jpMk, JP_PT[0], JP_PT[1])
    });
    const vilMks = V.map(v => {
      const m = marker(rm, v.lo, v.la, {
        label: v.n, color: v.hill ? '#2f7d5f' : '#007554', shape: 'triangle', r: 7.5, side: v.side,
        onClick: () => setTip(v.n, v.d, m, v.lo, v.la)
      });
      return m;
    });
    mkList = [vocMk, jpMk, ...vilMks];

    const CARD = [
      `<h3>每個社自己做主</h3><p>原住民族以「社」為單位生活。每個社有自己的頭目或領導的人，幾個社可能結成聯盟，也可能互相打仗，可是<b>沒有哪一個社管另一個社</b>。</p><p>臺南附近是西拉雅族的大社：新港社、目加溜灣社、蕭壠社、麻豆社、大目降社。</p>${SRC(ZB + '第二篇 2')}`,
      `<h3>社的上面，多了一層</h3><p>荷蘭東印度公司在每個社的上面，<b>多加了一層管理的人</b>。原本平等的社，變成一層一層往上管的金字塔。</p><p>服從的社，頭目每年到赤崁參加「地方會議」：長官請吃飯、送禮物，再發給一根鑲著公司銀色標誌的<b>藤杖</b>，代表公司承認他是頭目。</p><p>不服從的社會被出兵攻打。麻豆社的頭目就被殺了，換上願意服從的人，荷蘭人還叫其他社的壯丁一起去打。公司最多管到將近七萬人，但山區和東部很多社，公司一直管不到。</p>${SRC(ZB + '第二篇 2')}`,
      `<h3>村社也有自己的辦法</h3><p>村社不是只能聽話。<b>麻豆社</b>很會打仗，荷蘭人剛來的時候，曾經打死一整隊荷蘭士兵。</p><p><b>新港社</b>想借別人的力量：1627 年，十六個原住民跟著日本船長到日本，去見日本的將軍，想請日本幫忙。這件事讓荷蘭人很緊張。</p><p>後來南臺灣流行傳染病，很多年輕的勇士死了，荷蘭人趁這個機會出兵，大社一個一個被打敗，只好跟公司合作。</p>${SRC(ZB + '第二篇 2〈濱田彌兵衛事件〉；' + LW + ' 02')}<div class="qbox"><b>想一想</b>如果你是麻豆社的頭目，你會跟荷蘭人打，還是跟他們合作？各有什麼好處和壞處？</div>`
    ];
    const STAGE_NAMES = ['荷蘭人來以前', '荷蘭人來以後', '村社也有自己的辦法'];
    const tabs = $$('#shaTabs [role=tab]');
    let lastStage = -1;

    function applyMorph(val) {
      const t = clamp(val, 0, 200);
      const w0 = clamp(1 - t / 75, 0, 1);
      const w1 = t <= 100 ? clamp((t - 20) / 80, 0, 1) : clamp(1 - (t - 100) / 140, 0.25, 1);
      const w2 = clamp((t - 115) / 85, 0, 1);

      g0.style('opacity', w0).style('pointer-events', w0 > 0.2 ? null : 'none');
      g1.style('opacity', w1).style('pointer-events', w1 > 0.2 ? null : 'none');
      vocZone.attr('fill-opacity', w1 * 0.2).attr('stroke-opacity', w1 * 0.65);
      vocMk.style('opacity', clamp(t / 50, 0, 1)).style('pointer-events', t > 20 ? null : 'none');
      g2.style('opacity', w2).style('pointer-events', w2 > 0.2 ? null : 'none');
      jpMk.style('opacity', w2).style('pointer-events', w2 > 0.3 ? null : 'none');

      const stage = t < 65 ? 0 : t < 145 ? 1 : 2;
      $('#shaStageLbl').textContent = STAGE_NAMES[stage];
      if (stage !== lastStage) {
        lastStage = stage;
        tabs.forEach((tb, k) => { tb.setAttribute('aria-selected', String(k === stage)); tb.tabIndex = k === stage ? 0 : -1; });
        $('#shaCard').setAttribute('aria-labelledby', 'shaT' + stage);
        $('#shaCard').innerHTML = CARD[stage];
      }
    }

    $('#shaRange').addEventListener('input', e => applyMorph(+e.target.value));
    tabs.forEach((tb, i) => {
      tb.onclick = () => { const v = i * 100; $('#shaRange').value = v; applyMorph(v); };
      tb.onkeydown = e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); const j = (i + d + tabs.length) % tabs.length; const v = j * 100; $('#shaRange').value = v; applyMorph(v); tabs[j].focus(); }
      };
    });
    applyMorph(0);
    requestAnimationFrame(() => declutterLabels(rm.svg.node(), mkList, -1));
  })();

  /* =========================================================
     3-2 誰占了港口：雙軌南北可拖曳時間軸地圖（#rulers）
     ========================================================= */
  (function () {
    if (!$('#rulSvg')) return;
    const EV = [
      [1624, '荷蘭人在明國軍隊的壓力下離開澎湖，轉到大員（今臺南安平）登陸，建立奧倫尼亞城，作為和中國、日本做生意的據點。', 'an'],
      [1626, '西班牙人登陸臺灣北部雞籠的社寮島（今基隆和平島），建立聖薩爾瓦多城。', 'kee'],
      [1627, '荷蘭人把奧倫尼亞城改名為「熱蘭遮城」。', 'an'],
      [1628, '西班牙人在淡水建立聖多明哥城，作為經營北部的據點。', 'tam'],
      [1635, '南臺灣流行傳染病以後，荷蘭人出兵攻打麻豆社，之後西南部的大社一個一個被迫服從公司。', 'an'],
      [1636, '荷蘭人出兵小琉球（今屏東琉球鄉），四百多個島上的原住民死去，活下來的人大多被帶走當奴隸；到 1645 年，島上的原住民全部被遷走。', 'lqk'],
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

    let declT = 0, vilMk = [], fMk = [], spotNote = null;
    const rm = reliefMap('#rulSvg', {
      crop: [119.3, 122.15, 21.85, 25.4], maxZoom: 6,
      onZoom: () => { cancelAnimationFrame(declT); declT = requestAnimationFrame(runDeclutter); }
    });
    zoomButtons($('#rulBox'), rm, [
      { label: '全臺', home: true },
      { label: '臺南大員', lon: 120.24, lat: 23.06, k: 3.6 },
      { label: '北部雞籠淡水', lon: 121.6, lat: 25.15, k: 3.8 }
    ]);

    const polyPath = coords => 'M' + coords.map(([lo, la]) => rm.P(lo, la).join(',')).join('L') + 'Z';
    const SOUTH_COAST = [[120.02, 23.48], [120.38, 23.52], [120.52, 23.16], [120.55, 22.62], [120.35, 22.42], [120.14, 22.66], [120.04, 23.02]];
    const NORTH_COAST = [[121.32, 25.24], [121.74, 25.32], [121.96, 25.08], [121.76, 24.96], [121.42, 25.02]];

    const zoneG = rm.g.append('g').attr('class', 'rul-zones');
    const zS = zoneG.append('path').attr('class', 'zone').attr('d', polyPath(SOUTH_COAST))
      .attr('stroke-width', 2.4).attr('stroke-dasharray', '6 4').attr('stroke-linejoin', 'round');
    const zN = zoneG.append('path').attr('class', 'zone').attr('d', polyPath(NORTH_COAST))
      .attr('stroke-width', 2.4).attr('stroke-dasharray', '6 4').attr('stroke-linejoin', 'round');
    const fxG = rm.g.append('g');
    const retG = rm.g.append('g').style('display', 'none');
    addArrowMarker(rm.svg.select('defs'), 'rul-ret-ar', NL, 5.5);
    const retPathD = pxCurve(rm.P(121.1, 25.35), rm.P(121.74, 25.16), -0.18);

    const VIL = [
      ['新港社', 120.296, 23.07, 'r', '西拉雅族大社，荷蘭傳教士在此推廣羅馬字拼寫西拉雅語（新港文書）。'],
      ['目加溜灣社', 120.30, 23.13, 'r', '今臺南善化一帶的西拉雅大社，外來政權來去之間，村社一直都在。'],
      ['蕭壠社', 120.17, 23.17, 'l', '今臺南佳里一帶的西拉雅大社，鄰近台江內海北岸。'],
      ['麻豆社', 120.245, 23.19, 't', '曾重創荷軍的西拉雅大社，1635 年遭荷軍出兵攻打。'],
      ['大目降社', 120.33, 23.02, 'r', '今臺南新化一帶的西拉雅大社，靠近淺山丘陵。'],
      ['大雞籠社', 121.73, 25.12, 'b', '北海岸凱達格蘭／巴賽族村社，西班牙人與荷蘭人先後在附近築城。'],
      ['小琉球', 120.37, 22.34, 'r', '1636 年遭荷蘭人出兵，四百多人死亡；到 1645 年島上原住民全部被遷走。']
    ];
    vilMk = VIL.map(v => marker(rm, v[1], v[2], {
      label: v[0], color: '#007554', shape: 'triangle', r: 6.5, side: v[3],
      onClick: () => { spotNote = { t: v[0] + '（原住民村社）', d: v[4] }; renderCard(lastY); mapRipple(fxG, ...rm.P(v[1], v[2]), '#007554', 24); }
    }));
    const lqk = vilMk[vilMk.length - 1];

    const FORTS = [
      ['熱蘭遮城', 120.1603, 23.0016, 1624, 'l', '1624 年荷蘭人興建（原名奧倫尼亞城，1627 年改名熱蘭遮城），1662 年改稱安平鎮。'],
      ['普羅文西城', 120.2025, 22.9975, 1653, 'br', '1653 年郭懷一事件後荷蘭人在赤崁興建，用來防衛與管理漢人。'],
      ['聖薩爾瓦多城', 121.765, 25.16, 1626, 'tr', '1626 年西班牙人在雞籠社寮島興建；1642 年荷蘭人攻下；1664–1668 年荷蘭人一度重回駐守。'],
      ['聖多明哥城', 121.433, 25.175, 1628, 'tl', '1628 年西班牙人在淡水興建，1644 年荷蘭人重建，即今淡水紅毛城前身。'],
      ['承天府', 120.205, 22.99, 1662, 'b', '鄭氏政權在赤崁設立的行政中心，1684 年清國改設臺灣府。']
    ];
    fMk = FORTS.map(f => marker(rm, f[1], f[2], {
      label: f[0], color: '#10313b', shape: 'fort', r: 7.5, side: f[4],
      onClick: () => { spotNote = { t: f[0], d: f[5] }; renderCard(lastY); mapRipple(fxG, ...rm.P(f[1], f[2]), '#c93b22', 26); }
    }));

    const tagS = rm.pin(119.86, 22.38), tagN = rm.pin(120.42, 25.18);
    [tagS, tagN].forEach(t => {
      t.append('rect').attr('class', 'ztag-bg').attr('rx', 10).attr('height', 28).attr('y', -19);
      t.append('text').attr('class', 'ztag').attr('y', 0);
    });

    function runDeclutter() {
      const visible = [...fMk.filter(m => m.style('display') !== 'none'), ...vilMk];
      declutterLabels(rm.svg.node(), visible, 0);
    }

    /* 雙軌南北時代色帶（支援直接點擊與左右拖曳！） */
    const erasEl = $('#rulEras');
    erasEl.innerHTML = ['s', 'n'].map(part => {
      let out = '', y0 = 1620, cur = who(1620, part);
      for (let y = 1621; y <= 1691; y++) {
        const w = y <= 1690 ? who(y, part) : '__';
        if (w !== cur) {
          if (cur) out += `<i style="left:${(y0 - 1620) / 70 * 100}%;width:${(y - y0) / 70 * 100}%;background:${WHO[cur][1]};color:${cur === 'zh' || cur === 'es' ? '#fff' : '#10313b'}">${(y - y0) >= 7 ? WHO[cur][0].replace('政權', '').replace('人', '') : ''}</i>`;
          y0 = y; cur = w;
        }
      }
      return `<div class="yb-row"><span>${part === 's' ? '南部' : '北部'}</span><div class="yb-bar">${out}<span class="yb-needle"></span></div></div>`;
    }).join('');

    $('#rulTicks').innerHTML = [1620, 1630, 1640, 1650, 1660, 1670, 1680, 1690]
      .map(y => `<span style="left:${(y - 1620) / 70 * 100}%">${y}</span>`).join('') +
      EV.map(e => `<b style="left:${(e[0] - 1620) / 70 * 100}%"></b>`).join('');

    /* 直接在雙軌時間帶上拖曳年份 */
    let dragging = false;
    const scrubAt = clientX => {
      const bar = erasEl.querySelector('.yb-bar');
      if (!bar) return;
      const r = bar.getBoundingClientRect();
      const y = Math.round(clamp((clientX - r.left) / r.width, 0, 1) * 70 + 1620);
      $('#rulYear').value = y;
      drawYear(y);
    };
    erasEl.addEventListener('pointerdown', e => { stopRul(); dragging = true; erasEl.setPointerCapture(e.pointerId); scrubAt(e.clientX); });
    erasEl.addEventListener('pointermove', e => { if (dragging) scrubAt(e.clientX); });
    erasEl.addEventListener('pointerup', () => { dragging = false; });
    erasEl.addEventListener('pointercancel', () => { dragging = false; });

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

    function renderCard(y) {
      const s = who(y, 's'), n = who(y, 'n');
      const past = EV.filter(e => e[0] <= y), e = past[past.length - 1], exact = EV.find(x => x[0] === y);
      const china = y < 1644 ? '明國' : y < 1662 ? '清國（南方還有南明在抵抗）' : '清國';
      $('#rulHudYr').textContent = y;
      $('#rulHudChina').textContent = '中國：' + (y < 1644 ? '明國' : y < 1662 ? '清國／南明' : '清國');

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
        ${spotNote ? `<div class="rul-spot"><b>${spotNote.t}</b>${spotNote.d}</div>` : '<p class="note">點地圖上的任何一個村社三角形或城堡，查看該地介紹。</p>'}
        ${SRC(ZB + '第二篇 1–4')}`;
    }

    let lastY = null;
    function drawYear(y) {
      if (y === lastY) return;
      const prevY = lastY;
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

      /* 1664–1668 荷蘭人重回雞籠動態航線提示 */
      const showReturn = y >= 1664 && y < 1668;
      retG.style('display', showReturn ? null : 'none');
      if (showReturn && !(prevY >= 1664 && prevY < 1668)) {
        retG.selectAll('*').remove();
        animateRoute(retG, retPathD, { color: NL, markerEnd: 'rul-ret-ar', duration: 700, ship: true });
      }

      fMk.forEach((m, i) => {
        const fy = FORTS[i][3];
        const visible = y >= fy && !(FORTS[i][0] === '承天府' && y >= 1684);
        m.style('display', visible ? null : 'none');
        if (visible && prevY != null && prevY < fy) {
          mapRipple(fxG, ...rm.P(FORTS[i][1], FORTS[i][2]), '#c93b22', 28);
        }
      });
      lqk.style('opacity', y >= 1645 ? 0.32 : 1);
      const pct = ((y - 1620) / 70 * 100).toFixed(2) + '%';
      erasEl.querySelectorAll('.yb-needle').forEach(el => { el.style.left = pct; });
      $$('#rulJumps button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.y === y)));

      renderCard(y);
      $('#rulYear').setAttribute('aria-valuetext', y + ' 年');
      requestAnimationFrame(runDeclutter);
    }

    $('#rulYear').addEventListener('input', e => { stopRul(); drawYear(+e.target.value); });
    let rulT = null;
    const playBtn = $('#rulPlay');
    function stopRul() {
      if (rulT) { clearInterval(rulT); rulT = null; }
      playBtn.innerHTML = U4_IC.play;
      playBtn.setAttribute('aria-label', '播放時間軸');
    }
    playBtn.onclick = () => {
      if (rulT) { stopRul(); return; }
      const r = $('#rulYear');
      if (+r.value >= 1690) r.value = 1620;
      playBtn.innerHTML = U4_IC.pause;
      playBtn.setAttribute('aria-label', '暫停播放');
      rulT = setInterval(() => {
        const v = +r.value + 1;
        if (v > 1690) { stopRul(); return; }
        r.value = v;
        drawYear(v);
      }, U4_RM() ? 550 : 240);
    };
    playBtn.innerHTML = U4_IC.play;
    drawYear(1624);
  })();

  /* =========================================================
     3-3 人口大轉變：點陣人數場＋拉桿預測（#c3-pop）
     ========================================================= */
  (function () {
    const stage = $('#popStage');
    if (!stage) return;

    /* 每個圖示代表約 2,000 人（0.2 萬） */
    let guessVal = 5; /* 單位：萬，預設讓學生拖曳 2–14 */
    let revealed = false;
    let viewEra = 'both'; /* '1650' | '1680' | 'both' */

    function drawSwarmSVG() {
      const W = 680, H = 382;
      const cell = 17, cols = 28;
      let svg = `<svg class="pop-canvas" viewBox="0 0 ${W} ${H}" role="img" aria-label="1650 年代與 1680 年左右臺灣原住民與漢人估計人數點陣圖，每個圖示代表約兩千人">`;

      const tri = (x, y, fill, dashed) => dashed
        ? `<path d="M${x},${y - 5.5} L${x + 5.5},${y + 4.5} H${x - 5.5} Z" fill="none" stroke="#007554" stroke-width="1.5" stroke-dasharray="2.5 1.5"/>`
        : `<path d="M${x},${y - 5.5} L${x + 5.5},${y + 4.5} H${x - 5.5} Z" fill="${fill}"/>`;
      const sq = (x, y, fill, dashed) => dashed
        ? `<rect x="${x - 4.8}" y="${y - 4.8}" width="9.6" height="9.6" rx="1.8" fill="none" stroke="${fill}" stroke-width="1.5" stroke-dasharray="2.5 1.5"/>`
        : `<rect x="${x - 4.8}" y="${y - 4.8}" width="9.6" height="9.6" rx="1.8" fill="${fill}"/>`;

      const drawBand = (topY, title, naKnown, naEst, naUnk, hanArmy, hanBase, hanEst, hanLabel, naLabel, isGuess) => {
        const dim = (viewEra === '1650' && topY > 160) || (viewEra === '1680' && topY < 160);
        svg += `<g opacity="${dim ? 0.25 : 1}">`;
        svg += `<text x="12" y="${topY}" class="pop-era-ttl">${title}</text>`;

        /* 原住民列 */
        const y1 = topY + 26;
        svg += `<text x="12" y="${y1 + 4}" class="pop-sub-lbl">原住民</text>`;
        svg += `<text x="${W - 12}" y="${y1 + 4}" text-anchor="end" class="pop-val-lbl">${naLabel}</text>`;
        const totalNa = naKnown + naEst + naUnk;
        for (let k = 0; k < totalNa; k++) {
          const cx = 82 + (k % cols) * cell, cy = y1 + 22 + Math.floor(k / cols) * 18;
          if (k < naKnown) svg += tri(cx, cy, '#009E73', false);
          else if (k < naKnown + naEst) svg += tri(cx, cy, '#4fd1a5', false);
          else svg += tri(cx, cy, '#007554', true);
        }
        if (naUnk) {
          const qx = 82 + (totalNa % cols) * cell + 6, qy = y1 + 26 + Math.floor(totalNa / cols) * 18;
          svg += `<text x="${qx}" y="${qy}" font-size="14" font-weight="700" fill="#007554">？</text>`;
        }

        /* 漢人列 */
        const y2 = y1 + 64;
        svg += `<text x="12" y="${y2 + 4}" class="pop-sub-lbl">${isGuess ? '你的猜測（漢人）' : '漢人'}</text>`;
        svg += `<text x="${W - 12}" y="${y2 + 4}" text-anchor="end" class="pop-val-lbl" fill="${isGuess ? '#9a640e' : 'var(--ink)'}">${hanLabel}</text>`;
        const totalHan = hanArmy + hanBase + hanEst;
        for (let k = 0; k < totalHan; k++) {
          const cx = 82 + (k % cols) * cell, cy = y2 + 22 + Math.floor(k / cols) * 18;
          if (isGuess) svg += sq(cx, cy, '#E69F00', k >= Math.floor(guessVal * 5));
          else if (k < hanArmy) svg += sq(cx, cy, '#7c4e00', false);
          else if (k < hanArmy + hanBase) svg += sq(cx, cy, '#E69F00', false);
          else svg += sq(cx, cy, '#b36b00', true);
        }

        /* 揭曉後標示學生的猜測位置（精確對齊點陣列與行） */
        if (revealed && topY > 160) {
          const gk = Math.max(1, Math.round(guessVal * 5));
          const gRow = Math.floor((gk - 1) / cols);
          const gCol = (gk - 1) % cols;
          const gx = 82 + gCol * cell;
          const gy = y2 + 22 + gRow * 18;
          svg += `<circle cx="${gx}" cy="${gy}" r="8" fill="none" stroke="#c93b22" stroke-width="2.4"/>`;
          svg += `<line x1="${gx}" y1="${gy + 8}" x2="${gx}" y2="${y2 + 72}" stroke="#c93b22" stroke-width="1.8" stroke-dasharray="3 3"/>`;
          svg += `<text x="${Math.min(W - 96, Math.max(82, gx))}" y="${y2 + 86}" text-anchor="${gx > W - 110 ? 'end' : 'middle'}" font-size="13" font-weight="700" fill="#c93b22">你原本猜 ${guessVal} 萬（第 ${gk} 格）</text>`;
        }
        svg += `</g>`;
      };

      /* 1650 年代：原住民公司管 6-7 萬 (30 實 + 5 估) + 全島可能十多萬 (15 虛線?)；漢人 3-5 萬 (15 實 + 10 估) */
      drawBand(22, '荷蘭時期（1650 年代）', 30, 5, 15, 0, 15, 10, '約 3 萬（最高估 5 萬）', '公司管 6–7 萬・全島十多萬？', false);
      svg += `<line x1="12" y1="168" x2="${W - 12}" y2="168" stroke="var(--line)" stroke-dasharray="4 4"/>`;

      if (!revealed) {
        const gDots = Math.round(guessVal * 5);
        drawBand(196, '鄭氏時期快結束時（1680 年左右）— 先拉滑桿猜！', 0, 0, 50, 0, gDots, 0, `你猜約 ${guessVal} 萬人`, '沒有新的全島調查數字', true);
      } else {
        /* 1680 年：鄭軍士兵與家眷 3.6–3.7 萬 (18 深棕) + 其他漢人至 11 萬 (37 琥珀) + 估至 12 萬 (5 虛線) */
        drawBand(196, '鄭氏時期快結束時（1680 年左右）', 0, 0, 50, 18, 37, 5, '可能高達 11–12 萬', '沒有新的全島估計數字', false);
      }

      svg += `</svg>`;
      stage.innerHTML = svg;
    }

    function drawDock() {
      $('#popDock').innerHTML = `
        <div class="pop-key">
          <span><svg viewBox="-7 -7 14 14"><path d="M0,-5.5L5.5,4.5H-5.5Z" fill="#009E73"/></svg>原住民（每格約 2,000 人）</span>
          <span><svg viewBox="-7 -7 14 14"><path d="M0,-5.5L5.5,4.5H-5.5Z" fill="none" stroke="#007554" stroke-width="1.6" stroke-dasharray="2.5 1.5"/></svg>全島未精算範圍</span>
          <span><svg viewBox="-7 -7 14 14"><rect x="-5" y="-5" width="10" height="10" rx="2" fill="#E69F00"/></svg>漢人</span>
          ${revealed ? '<span><svg viewBox="-7 -7 14 14"><rect x="-5" y="-5" width="10" height="10" rx="2" fill="#7c4e00"/></svg>鄭軍士兵與家眷（約 3.6–3.7 萬）</span>' : ''}
        </div>
        ${revealed ? `<div class="pop-toggle" id="popEraToggle" role="group" aria-label="聚焦比較時期">
          <button type="button" data-e="both" aria-pressed="${viewEra === 'both'}">同時對照</button>
          <button type="button" data-e="1650" aria-pressed="${viewEra === '1650'}">看 1650 年代</button>
          <button type="button" data-e="1680" aria-pressed="${viewEra === '1680'}">看 1680 年左右</button>
        </div>` : ''}`;
      const tg = $('#popEraToggle');
      if (tg) tg.onclick = e => {
        const b = e.target.closest('[data-e]');
        if (!b) return;
        viewEra = b.dataset.e;
        drawSwarmSVG();
        drawDock();
      };
    }

    function renderCard() {
      const card = $('#popCard');
      if (!revealed) {
        card.innerHTML = `
          <h3>先猜一猜：1680 年有多少漢人？</h3>
          <p>1650 年代荷蘭時期，漢人只有大約 3 萬人（最高估 5 萬），遠比原住民少。到了 1680 年鄭氏時期快結束時，你猜島上的漢人增加到幾萬人？</p>
          <div class="pop-slider-box">
            <div class="pop-slider-top">
              <label for="popGuessRange">拉滑桿畫出你的猜測</label>
              <output id="popGuessOut">${guessVal} 萬人</output>
            </div>
            <input type="range" id="popGuessRange" min="2" max="14" step="1" value="${guessVal}">
            <div class="pop-slider-scale"><span>2 萬</span><span>6 萬</span><span>10 萬</span><span>14 萬</span></div>
          </div>
          <p class="note" id="popGuessHint">${guessVal >= 10 ? '你猜漢人可能已經超過或接近原住民了！' : guessVal >= 7 ? '你猜漢人變多很多，快追上原住民。' : '你猜還是原住民比較多。'}</p>
          <div class="u4-nav-row">
            <button type="button" class="bigbtn cta" id="popReveal">揭曉歷史學家的估計</button>
          </div>`;
        $('#popGuessRange').addEventListener('input', e => {
          guessVal = +e.target.value;
          $('#popGuessOut').value = guessVal + ' 萬人';
          const h = $('#popGuessHint');
          if (h) h.textContent = guessVal >= 10 ? '你猜漢人可能已經超過或接近原住民了！' : guessVal >= 7 ? '你猜漢人變多很多，快追上原住民。' : '你猜還是原住民比較多。';
          drawSwarmSVG();
        });
        $('#popReveal').onclick = () => {
          revealed = true;
          drawSwarmSVG();
          drawDock();
          renderCard();
        };
      } else {
        const close = Math.abs(guessVal - 11.5) <= 2;
        card.innerHTML = `
          <h3>揭曉：漢人可能已開始超過原住民</h3>
          <div class="pop-verdict">
            ${close ? '<b class="ok">非常接近！</b>' : '<b class="no">比你原本猜的還要多出不少。</b>'}
            你猜 <b>${guessVal} 萬人</b>；歷史學家估計 1680 年左右漢人可能高達 <b>11–12 萬人</b>（其中深棕色方格是跟著鄭軍來的士兵和家眷，約 <b>3.6–3.7 萬人</b>）。
          </div>
          <p>荷蘭時期，原住民比漢人多很多。鄭氏政權帶來三萬多名士兵和家眷，加上後來不斷搬來的移民，到這時候，<b>漢人可能已經開始比原住民多</b>。這是臺灣歷史上很大的轉變。</p>
          <p class="note">這些都是歷史學家的估計。那時候沒有全島的人口調查，所以只能寫「大約」「可能」。</p>
          <p>為什麼荷蘭時期只有漢人搬來？公司本來也找日本人來種甘蔗，可是 1635 年日本禁止人民出海，後來就只剩下漢人來開墾。</p>
          ${SRC(ZB + '第二篇 2、4')}
          <div class="qbox"><b>想一想</b>如果鄭成功沒有來，荷蘭人繼續統治臺灣，今天臺灣的人口可能會是什麼樣子？</div>
          <div class="u4-nav-row"><button type="button" class="bigbtn alt" id="popAgain">${U4_IC.refresh}重新猜一次</button></div>`;
        $('#popAgain').onclick = () => { revealed = false; viewEra = 'both'; drawSwarmSVG(); drawDock(); renderCard(); };
      }
    }

    drawSwarmSVG();
    drawDock();
    renderCard();
  })();

  /* =========================================================
     3-4 郭懷一事件：戰術地圖＋20,000 人比例尺（#c3-kuo）
     ========================================================= */
  (function () {
    const svg = d3.select('#kuoSvg');
    const meter = $('#kuoMeter');
    if (svg.empty() || !meter) return;

    meter.innerHTML = Array.from({ length: 20 }, (_, i) =>
      `<i data-i="${i}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5L15 15M15 5L5 15"/></svg></i>`).join('');
    const cells = $$('#kuoMeter i');

    /* 繪製 1652 年台江—赤崁—油村（今永康）戰術示意地圖 */
    svg.selectAll('*').remove();
    const defs = svg.append('defs');
    addArrowMarker(defs, 'kuo-ar-reb', '#E69F00', 5.5);
    addArrowMarker(defs, 'kuo-ar-nl', '#c93b22', 5.5);
    addArrowMarker(defs, 'kuo-ar-na', '#007554', 5.5);

    /* 海面、台江內海、東岸赤崁平原、西側大員沙洲 */
    svg.append('rect').attr('width', 720).attr('height', 430).attr('fill', '#93c7db');
    svg.append('path').attr('fill', '#b7dce9').attr('stroke', '#7cb8ce').attr('stroke-width', 2)
      .attr('d', 'M120,0 L420,0 Q450,120 430,240 Q420,340 380,430 L210,430 Q180,320 155,210 Z');
    /* 本島陸地（赤崁與永康甘蔗田） */
    svg.append('path').attr('fill', '#d5e4b8').attr('stroke', '#8cad70').attr('stroke-width', 2)
      .attr('d', 'M420,0 L720,0 L720,430 L380,430 Q420,340 430,240 Q450,120 420,0 Z');
    /* 大員沙洲 */
    svg.append('path').attr('fill', '#eddca6').attr('stroke', '#bfa862').attr('stroke-width', 1.8)
      .attr('d', 'M125,215 Q162,212 184,244 Q202,310 228,430 L195,430 Q170,320 148,255 Q126,232 125,215 Z');

    /* 甘蔗田圖層（步驟 1 會縮小變乾） */
    const caneG = svg.append('g');
    const CANE_CELLS = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        CANE_CELLS.push(caneG.append('rect')
          .attr('x', 475 + c * 46).attr('y', 195 + r * 36).attr('width', 38).attr('height', 28).attr('rx', 4)
          .attr('fill', (r + c) % 2 ? '#a9ca6e' : '#bed984').attr('stroke', '#789b44').attr('stroke-width', 1.2));
      }
    }

    svg.append('text').attr('class', 'kuo-lab sea').attr('x', 280).attr('y', 148).attr('text-anchor', 'middle').text('台江內海');
    svg.append('text').attr('class', 'kuo-lab sub').attr('x', 570).attr('y', 360).attr('text-anchor', 'middle').text('赤崁周邊甘蔗與稻田');

    /* 動態行動圖層 */
    const actG = svg.append('g');

    /* 固定據點 */
    const addSpot = (x, y, name, sub, col, fort) => {
      const g = svg.append('g').attr('transform', `translate(${x},${y})`);
      if (fort) {
        g.append('path').attr('d', 'M0,-13 L4.5,-4.5 L13,0 L4.5,4.5 L0,13 L-4.5,4.5 L-13,0 L-4.5,-4.5 Z')
          .attr('fill', col).attr('stroke', '#ffffff').attr('stroke-width', 1.6);
      } else {
        g.append('circle').attr('r', 8).attr('fill', col).attr('stroke', '#ffffff').attr('stroke-width', 2);
      }
      g.append('text').attr('class', 'kuo-lab').attr('y', -17).attr('text-anchor', 'middle').text(name);
      if (sub) g.append('text').attr('class', 'kuo-lab sub').attr('y', 24).attr('text-anchor', 'middle').text(sub);
      return g;
    };
    addSpot(168, 252, '大員・熱蘭遮城', '荷蘭火槍隊駐守', NL, true);
    addSpot(448, 246, '赤崁街', '漢人聚集區', '#8a5a00', false);
    addSpot(618, 134, '油村（今永康）', '郭懷一起事處', '#c45100', false);
    const sinG = svg.append('g').attr('transform', 'translate(585,48)');
    sinG.append('path').attr('d', 'M0,-10 L10,8 H-10 Z').attr('fill', '#007554').attr('stroke', '#ffffff').attr('stroke-width', 1.8);
    sinG.append('text').attr('class', 'kuo-lab').attr('x', 16).attr('y', 4).text('新港社等原住民村社');

    /* 1653 普羅文西城（最後一步浮現） */
    const provG = svg.append('g').attr('transform', 'translate(454,202)').style('opacity', 0);
    provG.append('path').attr('d', 'M-11 8V-5h4v-4h4v4h6v-4h4v4h4V8z').attr('fill', '#8a5a33').attr('stroke', '#ffffff').attr('stroke-width', 1.6);
    provG.append('text').attr('class', 'kuo-lab').attr('x', 18).attr('y', 4).text('1653 普羅文西城（今赤崁樓）');

    const ST = [
      { t: '1652 年以前：大約兩萬個漢人', g: 0, stat: '約 20,000 名漢人',
        d: '荷蘭東印度公司從福建招來很多漢人，在赤崁一帶和今天的高雄種甘蔗、種稻米。郭懷一事件的時候，臺灣大約有<b>兩萬個漢人</b>。', src: ZB + '第二篇 2' },
      { t: '原因一：甘蔗田突然少了很多', g: 0, stat: '1651 年甘蔗田驟減',
        d: '1651 年，種甘蔗的田一下子少了很多。很多人沒有工作，農夫和工人的生活變得很苦。', src: ZB + '第二篇 2〈郭懷一事件〉' },
      { t: '原因二：人頭稅', g: 0, stat: '公司徵收重稅',
        d: '公司向每一個漢人收「人頭稅」。漢人不滿意稅收得太多，也不滿意收稅的方式。', src: ZB + '第二篇 2〈郭懷一事件〉' },
      { t: '1652 年 9 月 7 日：起事', g: 1, stat: '約 5,000 人起事（1/4）',
        d: '郭懷一等人帶頭在赤崁起來反抗。參加的人大約有 <b>5,000</b> 個，差不多<b>每四個漢人就有一個</b>。可是他們沒有槍，大多只拿著鐮刀和竹矛。', src: ZB + '第二篇 2〈郭懷一事件〉' },
      { t: '結果：很多人死了', g: 2, stat: '約 4,000 人死亡（1/5）',
        d: '荷蘭人派出火槍隊，又找來將近一千個原住民幫忙，答應每殺一個起事的漢人，就給一塊粗棉布當獎賞。郭懷一被新港社的人殺死。前後大約 <b>4,000</b> 個漢人被殺或餓死，差不多<b>每五個漢人就有一個</b>。', src: ZB + '第二篇 2〈郭懷一事件〉；' + LW + ' 02' },
      { t: '後來：公司改了什麼？', g: 2, stat: '1653 年改稅・建普羅文西城',
        d: '1653 年，公司取消人頭稅，改成收固定金額的稅。同一年，公司在赤崁街的北邊蓋了普羅文西城（今天赤崁樓的位置），用來防衛，也用來管理漢人。', src: ZB + '第二篇 2' }
    ];

    let i = 0, playT = null;
    const key = g => `<span><i></i>當時的漢人（一格約 1,000 人）</span>` +
      (g >= 1 ? '<span><i class="k1"></i>參加起事（約 5,000 人）</span>' : '') +
      (g >= 2 ? '<span><i class="k2"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5L15 15M15 5L5 15"/></svg></i>被殺或餓死（約 4,000 人）</span>' : '');

    function stopPlay() {
      if (playT) { clearInterval(playT); playT = null; }
      const b = $('#kuoPlay');
      if (b) b.innerHTML = U4_IC.play + '播放';
    }

    function updateMap(step) {
      actG.selectAll('*').remove();
      /* 甘蔗田在步驟 1+ 顯示 1651 驟減狀態 */
      CANE_CELLS.forEach((r, idx) => {
        const dry = step >= 1 && step <= 4 && idx >= 5;
        r.attr('fill', dry ? '#d6cdb0' : (idx % 2 ? '#a9ca6e' : '#bed984'))
          .attr('stroke-dasharray', dry ? '3 3' : null);
      });
      provG.style('opacity', step === 5 ? 1 : 0);

      if (step === 1) {
        actG.append('text').attr('class', 'kuo-lab').attr('x', 560).attr('y', 278).attr('text-anchor', 'middle').attr('fill', '#c45100').text('1651 年甘蔗田大幅減少，農工失業');
      } else if (step === 2) {
        animateRoute(actG, pxCurve([182, 252], [435, 246], -0.14), { color: '#8a5a00', dash: true, duration: 500 });
        actG.append('text').attr('class', 'kuo-lab').attr('x', 310).attr('y', 214).attr('text-anchor', 'middle').text('向漢人徵收人頭稅');
      } else if (step === 3) {
        animateRoute(actG, pxCurve([610, 144], [462, 240], 0.16), { color: '#E69F00', markerEnd: 'kuo-ar-reb', width: 4.5, duration: 800 });
        actG.append('text').attr('class', 'kuo-lab').attr('x', 555).attr('y', 180).attr('text-anchor', 'middle').text('約 5,000 人持鐮刀竹矛起事');
        mapRipple(actG, 448, 246, '#E69F00', 34);
      } else if (step === 4) {
        animateRoute(actG, pxCurve([182, 252], [434, 248], -0.1), { color: '#c93b22', markerEnd: 'kuo-ar-nl', width: 4, duration: 750, ship: true });
        animateRoute(actG, pxCurve([580, 58], [462, 232], -0.14), { color: '#007554', markerEnd: 'kuo-ar-na', width: 3.5, duration: 850 });
        actG.append('text').attr('class', 'kuo-lab').attr('x', 300).attr('y', 278).attr('text-anchor', 'middle').text('荷蘭火槍隊渡海增援');
        actG.append('text').attr('class', 'kuo-lab').attr('x', 560).attr('y', 112).attr('text-anchor', 'middle').text('近千名原住民協助');
        mapRipple(actG, 448, 246, '#c93b22', 38);
      } else if (step === 5) {
        mapRipple(actG, 454, 202, '#0072B2', 32);
        actG.append('text').attr('class', 'kuo-lab').attr('x', 540).attr('y', 176).attr('text-anchor', 'middle').text('取消人頭稅・築城防衛');
      }
    }

    function draw() {
      const s = ST[i];
      cells.forEach((c, k) => { c.classList.toggle('j', s.g >= 1 && k < 5); c.classList.toggle('d', s.g >= 2 && k < 4); });
      $('#kuoStat').textContent = s.stat;
      $('#kuoKey').innerHTML = key(s.g);
      updateMap(i);

      $('#kuoCard').innerHTML = `
        <div class="kuo-pills" role="group" aria-label="切換步驟">${ST.map((_, k) => `<button type="button" data-k="${k}" aria-pressed="${k === i}">${k + 1}</button>`).join('')}</div>
        <h3>${s.t}</h3>
        <p>${s.d}</p>
        ${SRC(s.src)}
        ${i === ST.length - 1 ? `<div class="qbox"><b>想一想</b>起事的漢人比荷蘭士兵多很多，為什麼還是失敗了？荷蘭人為什麼要找原住民幫忙？</div>
          <details class="kuo-more"><summary>看看歷史學家怎麼說</summary><p>人數多的一方，打不過武器強的統治者，這在臺灣歷史上一再發生。外來的統治者人很少，常常利用一群在地人去打另一群在地人。</p>${SRC(ZB + '第二篇 2〈郭懷一事件〉')}</details>` : ''}
        <div class="u4-nav-row">
          <button type="button" class="bigbtn alt" id="kuoPrev" ${i ? '' : 'disabled'}>${U4_IC.prev}上一步</button>
          <button type="button" class="bigbtn alt" id="kuoPlay">${playT ? U4_IC.pause + '暫停' : U4_IC.play + '播放'}</button>
          <button type="button" class="bigbtn cta" id="kuoNext">${i < ST.length - 1 ? '下一步' + U4_IC.next : U4_IC.refresh + '重看'}</button>
        </div>`;

      $('#kuoCard').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { stopPlay(); i = +b.dataset.k; draw(); }; });
      $('#kuoPrev').onclick = () => { stopPlay(); i = Math.max(0, i - 1); draw(); };
      $('#kuoNext').onclick = () => { stopPlay(); i = i < ST.length - 1 ? i + 1 : 0; draw(); };
      $('#kuoPlay').onclick = () => {
        if (playT) { stopPlay(); return; }
        if (i >= ST.length - 1) i = 0;
        draw();
        $('#kuoPlay').innerHTML = U4_IC.pause + '暫停';
        playT = setInterval(() => {
          if (i >= ST.length - 1) { stopPlay(); return; }
          i++;
          draw();
        }, U4_RM() ? 2200 : 2800);
      };
    }
    draw();
  })();
})();
