/* 第四章 #plants：400 年前，哪些水果和作物傳進臺灣？
   世界地圖畫出原產地和傳到臺灣的路；右邊卡片寫證據有多強。
   出處統一列在頁面最下面（window.cite，見 CLAUDE.md「資料來源」）。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined' || !document.getElementById('plSvg')) return;

  const L = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const S = {
    fz: L('https://kmweb.moa.gov.tw/subject/subject.php?id=5948', '蔣毓英《臺灣府志》（1685）卷四〈果之屬〉（農業知識入口網）'),
    fz2: L('https://kmweb.moa.gov.tw/subject/subject.php?id=52751', '〈臺南的番茄〉，引蔣毓英《臺灣府志》「柑仔蜜」（農業知識入口網）'),
    zeng: L('https://www.drnh.gov.tw/var/file/3/1003/img/10/353711375.pdf', '曾品滄〈物競與人擇：荷治與明鄭時期臺灣的農業發展與環境改造〉（國史館，2007）'),
    gvm: L('https://www.gvm.com.tw/article/113523', '遠見雜誌，2024，摘自李廼澔《餐桌上的臺灣史》'),
    chili: L('https://n.yam.com/Article/20240907460379', '蕃新聞〈今天中國人變成吃辣民族…〉，引《重修臺灣府志》（1747）'),
    sugarApple: L('https://www.moa.gov.tw/ws.php?id=2447078', '農業部〈釋迦〉'),
    wax: L('https://www.thenewslens.com/article/58323', '關鍵評論網〈蓮霧〉'),
    pea: L('https://udn.com/news/story/7266/9643439', '聯合新聞網，2026-07-22（引用農糧署）'),
    kx: '吳宜蓉《開箱臺灣史》第二篇〈荷蘭豆、土檨仔、黃牛〉',
    hz: '黃震南《臺灣史上最有梗的臺灣史》第 2 章',
    zw: '周婉窈《少年臺灣史》第二篇 1（小事典〈陳第〈東番記〉〉）',
    lai1: '賴祥蔚《穿越臺灣趣歷史》輯一〈本島鳳梨比土鳳梨更土〉',
    lai2: '賴祥蔚《穿越臺灣趣歷史 2》〈三歲吃木棍——甘蔗促成漢人來臺〉'
  };

  /* 證據強弱：A 荷蘭、鄭氏時代就有紀錄；B 清朝初年的地方志才寫；C 只有後來的說法 */
  const EV = {
    A: { t: '荷蘭、鄭氏時代就有紀錄', c: '#00684B' },
    B: { t: '清朝初年的地方志才寫到', c: '#8A5A00' },
    C: { t: '沒找到早期紀錄，只有後來的說法', c: '#A33F00' }
  };
  /* 傳來的路 */
  const RT = {
    es: { t: '西班牙大帆船從墨西哥到馬尼拉，再到福建、臺灣', c: '#A33F00' },
    nl: { t: '荷蘭船經過巴達維亞，運到大員', c: '#0072B2' },
    han: { t: '漢人的商船從福建帶來', c: '#8F3F73' },
    unk: { t: '誰帶來的，紀錄沒有寫', c: '#5E5E5E' }
  };
  const P = {
    tw: [120.16, 23.0], man: [120.98, 14.6], fuj: [117.9, 24.4],
    bat: [106.8, -6.2], aca: [-99.9, 16.85]
  };

  const PL = [
    { id: 'mango', n: '檨仔（土芒果）', from: '南亞（印度、緬甸一帶）', o: [92, 22], rt: 'nl', ev: 'A',
      pts: ['1625 年，荷蘭東印度公司在臺灣的第一任長官宋克，寫信請巴達維亞送芒果等果樹的苗來。',
        '1685 年的《臺灣府志》寫：檨是荷蘭人從他們的國家移來的；三、四月的青芒果很酸，可以用鹽醃起來當菜。',
        '荷蘭太冷，種不出芒果，苗應該是從南洋送來的。'],
      now: '夏天的芒果青、土芒果。', src: [S.gvm, S.fz, S.kx, S.hz] },
    { id: 'sweetpotato', n: '番薯', from: '中美洲', o: [-88, 15], rt: 'es', ev: 'A',
      pts: ['番薯原產美洲。西班牙人的大帆船把它從墨西哥運到菲律賓，再傳到福建。',
        '陳第的〈東番記〉（大約 1603 年）已經記下臺灣有番薯，比荷蘭人來還早。',
        '鄭成功來了以後，《梅氏日記》記下：每個移民都要種很多番薯，多到夠吃三個月。'],
      now: '地瓜球、番薯籤；臺灣人還自稱「番薯仔」。', src: [S.zeng, S.zw] },
    { id: 'cane', n: '甘蔗', from: '新幾內亞一帶', o: [145, -6], rt: 'han', ev: 'A',
      pts: ['陳第的〈東番記〉（大約 1603 年）已經記下臺灣有人種甘蔗，比荷蘭人來還早。',
        '荷蘭人來了以後，從福建找很多漢人農夫來種甘蔗、做糖。臺灣的漢人從兩、三千人，增加到 1661 年的將近三萬人。'],
      now: '甘蔗汁、黑糖。', src: [S.lai2, S.zw] },
    { id: 'peanut', n: '落花生（塗豆）', from: '南美洲', o: [-60, -18], rt: 'han', ev: 'A',
      pts: ['荷蘭時代的船貨紀錄裡，漢人的船從福建運來西瓜、落花生、番薯苗、果樹苗。',
        '1685 年的《臺灣府志》也列了落花生。'],
      now: '花生糖、花生湯；臺語叫「塗豆」。', src: [S.zeng] },
    { id: 'melon', n: '西瓜', from: '非洲', o: [22, -15], rt: 'han', ev: 'A',
      pts: ['西瓜很早以前就從非洲傳到中國。',
        '荷蘭時代的船貨紀錄裡，有漢人的船把西瓜運到臺灣。'],
      now: '夏天的西瓜。', src: [S.zeng] },
    { id: 'jack', n: '波羅蜜', from: '南亞（印度西南部）', o: [76, 11], rt: 'nl', ev: 'B',
      pts: ['1685 年的《臺灣府志》寫：波羅蜜也是從荷蘭移來的。',
        '它和芒果一樣原產熱帶亞洲，應該也是荷蘭船從南洋帶來的。'],
      now: '南部的庭院和路邊，還看得到大大的波羅蜜。', src: [S.fz] },
    { id: 'chili', n: '番薑（辣椒）', from: '中美洲（墨西哥一帶）', o: [-100, 20], rt: 'nl', ev: 'B',
      pts: ['1747 年的《重修臺灣府志》寫：番薑「種自荷蘭」，熟了紅紅的，很辣；大陸叫它番椒。',
        '辣椒原產美洲，被西班牙、葡萄牙人帶到亞洲，再由荷蘭人帶到臺灣。'],
      now: '臺語還把辣椒叫「番薑仔」。', src: [S.chili] },
    { id: 'tomato', n: '柑仔蜜（番茄）', from: '南美洲西部', o: [-77, -8], rt: 'unk', ev: 'B',
      pts: ['1685 年的《臺灣府志》寫了「柑仔蜜」：樣子像柿子，熟了是紅的，裡面很多小籽，可以加糖煮成茶點。',
        '番茄原產美洲；誰把它帶到臺灣，紀錄沒有寫。'],
      now: '臺南人吃番茄切盤，沾薑汁醬油膏；臺語還叫「柑仔蜜」。', src: [S.fz2, S.hz] },
    { id: 'guava', n: '番石榴（芭樂）', from: '中南美洲', o: [-80, 6], rt: 'unk', ev: 'B',
      pts: ['1685 年的《臺灣府志》寫：番石榴皮青肉紅，裡面很多小籽，大家叫它「梨仔犮」。',
        '番石榴原產美洲；誰帶來的，紀錄沒有寫。'],
      now: '芭樂；臺語叫「菝仔」。', src: [S.fz] },
    { id: 'pine', n: '鳳梨', from: '南美洲', o: [-55, -12], rt: 'han', ev: 'B',
      pts: ['1685 年的《臺灣府志》已經列了鳳梨。1717 年的《諸羅縣志》說，它頂上的一簇葉子像鳳凰的尾巴，所以叫鳳梨。',
        '最早的「本島鳳梨」，據說是漢人從福建帶來的。網路上說「鄭成功引進鳳梨」並不對。',
        '今天說的「土鳳梨」，其實是日治時期才引進的開英種。'],
      now: '鳳梨酥、金鑽鳳梨。', src: [S.fz, S.lai1] },
    { id: 'sugarapple', n: '釋迦（番荔枝）', from: '中美洲', o: [-86, 14], rt: 'nl', ev: 'C',
      pts: ['農業部的介紹說，臺灣的釋迦最早是荷蘭人引進的。',
        '可是我們沒有找到荷蘭時代或清朝初年的紀錄。「番荔枝」的「番」只告訴我們它是外來的。'],
      now: '臺東是釋迦的大產地。', src: [S.sugarApple] },
    { id: 'wax', n: '蓮霧', from: '馬來群島（今天的印尼一帶）', o: [113, -3], rt: 'nl', ev: 'C',
      pts: ['常見的說法：荷蘭人從印尼帶來。印尼話叫它 jambu，清朝的文獻把這個音寫成暖霧、軟霧、剪霧、蓮霧。',
        '我們沒有找到荷蘭時代的紀錄。'],
      now: '屏東的「黑珍珠」蓮霧。', src: [S.wax] },
    { id: 'pea', n: '荷蘭豆（豌豆）', from: '地中海一帶', o: [25, 37], rt: 'nl', ev: 'C',
      pts: ['名字裡有「荷蘭」，常見的說法是荷蘭人把它帶到東亞。',
        '我們沒有找到荷蘭時代在臺灣種豌豆的紀錄，根據主要是名字。'],
      now: '炒荷蘭豆。', src: [S.pea, S.kx] }
  ];

  if (window.cite) {
    PL.forEach(p => p.src.forEach(s => window.cite('#plants', s)));
  }

  /* ---------- 地圖 ---------- */
  const proj = d3.geoNaturalEarth1().rotate([-165, 0])
    .fitExtent([[16, 16], [804, 444]], { type: 'MultiPoint', coordinates: [[15, 48], [-115, 48], [15, -35], [-115, -35], [-50, -30]] });
  const map = flatMap('#plSvg', LANDS.world, proj, { maxZoom: 5 });
  zoomButtons(document.getElementById('plBox'), map);
  Object.entries(RT).forEach(([k, r]) => addArrowMarker(map.defs, 'pl-' + k, r.c, 5));
  addArrowMarker(map.defs, 'pl-o', '#5E5E5E', 5);

  const gRoute = map.g.append('g').attr('class', 'pl-routes');
  const gPin = map.g.append('g');
  const line = coords => map.path({ type: 'LineString', coordinates: coords });

  /* 固定的地點：大員、馬尼拉、巴達維亞、福建、墨西哥阿卡普爾科 */
  const HUB = [['大員（臺灣）', P.tw, 'r'], ['馬尼拉', P.man, 'r'], ['巴達維亞', P.bat, 'r'], ['福建', P.fuj, 'l'], ['墨西哥', P.aca, 't']];
  HUB.forEach(h => marker(map, h[1][0], h[1][1], { label: h[0], color: '#10313b', r: 5, interactive: false, side: h[2] }));

  let originMk = null;
  function drawRoute(p) {
    gRoute.selectAll('*').remove();
    if (originMk) { originMk.remove(); originMk = null; }
    if (!p) return;
    const r = RT[p.rt];
    const seg = (coords, k, dash) => gRoute.append('path').attr('d', line(coords))
      .attr('class', 'pl-line' + (dash ? ' dash' : '')).attr('stroke', dash ? '#5E5E5E' : RT[k].c)
      .attr('marker-end', `url(#pl-${dash ? 'o' : k})`);
    if (p.rt === 'es') {
      seg([p.o, P.aca], 'es', true);
      seg([P.aca, P.man], 'es');
      seg([P.man, P.fuj], 'es');
      seg([P.fuj, P.tw], 'es');
    } else if (p.rt === 'nl') {
      seg([p.o, P.bat], 'nl', true);
      seg([P.bat, P.tw], 'nl');
    } else if (p.rt === 'han') {
      seg([p.o, P.fuj], 'han', true);
      seg([P.fuj, P.tw], 'han');
    } else {
      seg([p.o, P.tw], 'unk', true);
    }
    originMk = marker(map, p.o[0], p.o[1], { label: '原產地', color: r.c, r: 8, interactive: false, shape: 'diamond', side: p.o[0] < 0 ? 'b' : 'r' });
  }

  /* ---------- 卡片 ---------- */
  const card = document.getElementById('plCard');
  const pick = document.getElementById('plPick');
  const shape = ev => `<i class="pl-ev pl-ev-${ev}" aria-hidden="true"></i>`;

  pick.innerHTML = PL.map(p => `<button type="button" data-id="${p.id}" aria-pressed="false">${p.n}</button>`).join('');

  function intro() {
    card.innerHTML = `<h3>點上面的名字</h3>
      <p>這些水果和作物，原本都不是臺灣的。點一種，地圖會畫出它從哪裡來、怎麼來，右邊會說證據有多強。</p>
      <ul class="pl-key">${Object.keys(EV).map(k => `<li>${shape(k)}${EV[k].t}</li>`).join('')}</ul>
      <p class="pl-also">荷蘭人也試種過棉花、菸草、桑樹（養蠶），很多都沒有種成功。</p>`;
  }

  function show(id) {
    const p = PL.find(x => x.id === id);
    pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    drawRoute(p);
    const r = RT[p.rt];
    card.innerHTML = `<h3>${p.n}</h3>
      <p class="pl-from"><b>原產地：</b>${p.from}</p>
      <p class="pl-rt"><i style="background:${r.c}"></i>${r.t}</p>
      <p class="pl-evline" style="--c:${EV[p.ev].c}">${shape(p.ev)}<b>${EV[p.ev].t}</b></p>
      <ul class="pl-pts">${p.pts.map(t => `<li>${t}</li>`).join('')}</ul>
      <p class="pl-now"><b>今天：</b>${p.now}</p>`;
  }

  pick.addEventListener('click', e => {
    const b = e.target.closest('button[data-id]');
    if (b) show(b.dataset.id);
  });
  intro();
})();
