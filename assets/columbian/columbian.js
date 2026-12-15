/* columbian.html — 哥倫布大交換。資料出處列在頁面各段的 .src-line（refs.js 收到頁尾）。 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 交換了哪些東西 ---------- */
  const CATS = [
    { n: '主食', out: '玉米、馬鈴薯、地瓜、木薯', inn: '小麥、大麥、稻米', why: '很多地方的人改吃新的主食，能養活的人變多了。' },
    { n: '蔬菜水果調味', out: '番茄、辣椒、南瓜、花生、鳳梨', inn: '柑橘、葡萄、香蕉', why: '今天看起來很「傳統」的菜，很多用到的是 500 年前才傳來的材料。' },
    { n: '可以賣錢的作物', out: '菸草、可可', inn: '甘蔗、咖啡', why: '能賺大錢，但也讓大農場和強迫勞動變多。' },
    { n: '動物', out: '火雞', inn: '馬、牛、豬、羊', why: '美洲多了耕田、運貨、騎乘的動物，很多土地也變成牧場。兩邊交換的數量差很多。' },
    { n: '疾病', out: '梅毒相關的病原（研究支持從美洲傳出）', inn: '天花、麻疹、流感、瘧疾、黃熱病', why: '新的疾病加上戰爭和強迫勞動，美洲很多原住民族社會人口大量減少。' },
    { n: '藥和原料', out: '金雞納樹皮（可以做治瘧疾的奎寧）、橡膠', inn: '—', why: '改變了醫療，後來也改變工業。' },
    { n: '人', out: '—', inn: '歐洲移民、被抓去當奴隸的非洲人、坐船橫越太平洋的亞洲人', why: '人不是「貨物」，種田、加工、蓋城市的本事跟著人走。' },
    { n: '白銀和商品', out: '美洲的白銀運到歐洲和亞洲', inn: '中國的絲綢、瓷器運到美洲', why: '把美洲的礦場、亞洲的市場和跨海的航線連在一起。' }
  ];
  function initCats() {
    const box = $('cats'), card = $('catCard');
    if (!box) return;
    box.innerHTML = CATS.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(c.n)}</button>`).join('');
    const show = (i) => {
      const c = CATS[i];
      box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
      card.innerHTML = `<h3>${esc(c.n)}</h3><div class="dir">
        <p><b>美洲 → 其他地方</b><span>${esc(c.out)}</span></p>
        <p><b>其他地方 → 美洲</b><span>${esc(c.inn)}</span></p></div>
        <p class="why">${esc(c.why)}</p>`;
    };
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
    show(0);
  }

  /* ---------- 三條海上的路 ---------- */
  const W = 1080, H = 312, LON0 = -170, LAT0 = 62, SPAN = 104;
  const P = (lon, lat) => { let d = lon - LON0; if (d < 0) d += 360; return [d / 360 * W, (LAT0 - lat) / SPAN * H]; };
  const ROUTES = [
    { k: 'atl', n: '大西洋', legs: [[[-9, 38], [-16, 28], [-40, 20], [-66, 18]], [[3, 6], [-15, 2], [-35, -8]], [[-66, 18], [-50, 32], [-20, 40], [-9, 38]]],
      t: '歐洲、非洲、美洲之間', d: '作物、家畜、疾病、移民往美洲；糖、菸草、白銀往歐洲。最殘酷的是，上千萬名非洲人被抓上船，運到美洲當奴隸。不是每艘船都走完一整個三角形。' },
    { k: 'ind', n: '印度洋', legs: [[[-9, 38], [-18, 10], [8, -30], [20, -36], [45, -18], [73, 15], [100, 3], [113, 21], [120.2, 23]]],
      t: '歐洲繞過非洲到亞洲', d: '葡萄牙人等繞過非洲南端，到印度、東南亞，再進入中國沿海。美洲的作物也這樣轉進亞洲，再由各地商人、農民一站一站傳下去。' },
    { k: 'pac', n: '太平洋', legs: [[[-100, 17], [-135, 13], [-170, 13]], [[190, 13], [150, 13], [121, 14.6]], [[121, 14.6], [120.2, 23]]],
      t: '墨西哥阿卡普爾科到菲律賓馬尼拉', d: '西班牙的「馬尼拉大帆船」從 1565 年跑到 1815 年：美洲的白銀和作物往西，亞洲的絲綢、瓷器往東。船上也載了上千名亞洲人到美洲。馬尼拉離臺灣很近。' }
  ];
  const PLACES = [
    { n: '西班牙、葡萄牙', ll: [-9, 38], dx: 8, dy: -10 },
    { n: '西非', ll: [3, 6], dx: 8, dy: 18 },
    { n: '加勒比海', ll: [-66, 18], dx: -8, dy: -10, end: 1 },
    { n: '巴西', ll: [-35, -8], dx: 8, dy: 6 },
    { n: '阿卡普爾科', ll: [-100, 17], dx: -8, dy: 20, end: 1 },
    { n: '馬尼拉', ll: [121, 14.6], dx: 10, dy: 20 },
    { n: '臺灣', ll: [120.2, 23], dx: 12, dy: -8, tw: 1 }
  ];
  const CONT = [['北美洲', -100, 45], ['南美洲', -60, -20], ['歐洲', 20, 52], ['非洲', 20, 8], ['亞洲', 95, 45]];
  function initRoutes() {
    const svg = $('routeSvg'), btns = $('routeBtns'), card = $('routeCard');
    if (!svg) return;
    const path = (pts) => 'M' + pts.map((p) => P(p[0], p[1]).map((v) => v.toFixed(1)).join(',')).join(' L');
    let s = '';
    ROUTES.forEach((r) => { r.legs.forEach((l) => { s += `<path class="rt ${r.k}" data-k="${r.k}" d="${path(l)}"/>`; }); });
    CONT.forEach(([n, lo, la]) => { const [x, y] = P(lo, la); s += `<text class="clab" x="${x.toFixed(0)}" y="${y.toFixed(0)}">${n}</text>`; });
    PLACES.forEach((p) => {
      const [x, y] = P(p.ll[0], p.ll[1]);
      s += `<circle class="pt${p.tw ? ' tw' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.tw ? 7 : 5}"/>`;
      s += `<text class="plab" x="${(x + p.dx).toFixed(0)}" y="${(y + p.dy).toFixed(0)}"${p.end ? ' text-anchor="end"' : ''}>${p.n}</text>`;
    });
    svg.innerHTML = s;
    btns.innerHTML = ROUTES.map((r, i) => `<button type="button" class="${r.k}" data-i="${i}" aria-pressed="false"><i aria-hidden="true"></i>${r.n}</button>`).join('');
    const show = (i) => {
      const r = ROUTES[i];
      btns.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
      svg.querySelectorAll('.rt').forEach((p) => p.classList.toggle('on', p.dataset.k === r.k));
      card.innerHTML = `<h3>${r.n}：${esc(r.t)}</h3><p>${esc(r.d)}</p>`;
    };
    btns.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
    show(2);
  }

  /* ---------- 老家在哪裡 ---------- */
  const AM = '美洲', OW = '歐洲、非洲、亞洲';
  const ITEMS = [
    ['地瓜', AM, '16 世紀起傳進亞洲。荷蘭人來以前，臺灣就有地瓜的紀錄。在不好的土地也長得好，常用來度過饑荒。'],
    ['甘蔗', OW, '老家在亞洲。被帶到加勒比海、巴西大量種植；種甘蔗、做糖的工作，很多是被抓去的非洲人被迫做的。'],
    ['辣椒', AM, '傳到歐洲、非洲、亞洲後，很多地方的菜變辣了。名字有「番」字，不能證明是哪一年傳來的。'],
    ['馬', OW, '從歐洲帶進美洲。後來很多美洲原住民族自己養馬、騎馬，改變了打獵、交通和打仗的方式。'],
    ['鳳梨', AM, '經葡萄牙、西班牙的航線帶進亞洲，再由各地商人傳開。17 世紀的臺灣已經有人種。'],
    ['咖啡', OW, '老家在非洲。先在其他地方種，再被運到美洲。今天美洲是咖啡的大產地，老家和產地分開了。'],
    ['馬鈴薯', AM, '老家在南美洲的安地斯山。傳到歐洲後養活很多人；但大家太依賴它，1845–1852 年馬鈴薯生病爛掉，愛爾蘭發生大饑荒。'],
    ['秋葵', OW, '老家在非洲。被抓到美洲的非洲人，帶著它和種法、煮法。非洲不是只有被帶走勞力，也帶去了農業知識。'],
    ['玉米', AM, '16 世紀起變成非洲、亞洲很多地方的重要糧食。如果只吃玉米、其他營養不夠，容易生病。'],
    ['稻米', OW, '亞洲有亞洲的稻，非洲也有非洲的稻。被抓到美洲的非洲人帶去了種稻和處理稻米的本事。'],
    ['花生', AM, '16、17 世紀慢慢傳開。荷蘭時代的臺灣已經有運進來的紀錄。'],
    ['牛', OW, '從歐洲帶進美洲，提供肉、奶、皮和拉犁的力氣，很多土地也變成了牧場。'],
    ['可可', AM, '做巧克力的原料。美洲原住民族本來就會用可可做飲料，這些知識不能被忘記。'],
    ['香蕉', OW, '老家在亞洲。被帶到美洲後變成重要的食物，後來發展成很大的產業。'],
    ['火雞', AM, '少數從美洲傳出去的家禽家畜。和大量進入美洲的牛、馬、羊、豬比起來，數量差很多。'],
    ['小麥', OW, '歐洲、亞洲本來就有的作物，跟著移民進入美洲。']
  ];
  function quiz(listId, tallyId, rows, opts, doneText) {
    const list = $(listId), tally = $(tallyId);
    if (!list) return;
    let done = 0, right = 0;
    list.innerHTML = rows.map((r, i) => `<li data-i="${i}"><div class="q"><b>${esc(r[0])}</b><span class="yn" role="group" aria-label="${esc(r[0])}">${
      opts.map((o) => `<button type="button" data-a="${esc(o)}" aria-pressed="false">${esc(o)}</button>`).join('')}</span></div><div class="ans" hidden></div></li>`).join('');
    list.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const li = b.closest('li'), r = rows[+li.dataset.i], ok = b.dataset.a === r[1];
      li.querySelectorAll('button').forEach((x) => { x.disabled = true; x.setAttribute('aria-pressed', String(x === b)); });
      const a = li.querySelector('.ans');
      a.hidden = false;
      a.innerHTML = `<p><span class="mark ${ok ? 'ok' : 'no'}">${ok ? '答對了' : '再想想'}：</span>${esc(r[2])}</p>`;
      done++; if (ok) right++;
      tally.textContent = done < rows.length ? `已經選了 ${done}／${rows.length} 個。` : doneText(right, rows.length);
    });
  }

  /* ---------- 臺灣 ---------- */
  const TW = [
    { h: '地瓜', p: '荷蘭人來以前，臺灣就有地瓜的紀錄；鄭氏時期種得更多。', fix: '「鄭成功第一個帶來地瓜」這個說法不對。' },
    { h: '南瓜', p: '1582 年可能有人在臺灣看到（但認不太出來是不是南瓜）。1624 年蕭壠社有人種，1642 年北部很多地方都種。', fix: '美洲作物不必等荷蘭人統治，就已經在臺灣傳開。' },
    { h: '玉米、花生、鳳梨、番石榴、菸草、辣椒、釋迦', p: '17 世紀的臺灣已經有人種。', fix: '第一個帶來的人常常查不到，不能都填「荷蘭人」。' },
    { h: '芒果、蓮霧、波羅蜜、耕牛', p: '同一個時代，從亞洲其他地方坐船來到臺灣。', fix: '它們不是美洲來的，是亞洲裡面的交換。' },
    { h: '原住民族', p: '新作物來了以後，原住民族自己選擇要種什麼、留種子、和別人交換。', fix: '他們不是只會「收到」東西的人。' },
    { h: '亞洲商人', p: '華人商人、東南亞的航海人，把作物從一個港口帶到另一個港口。', fix: '傳播的人很多，不只歐洲人。' }
  ];
  const TL = [[1492, '哥倫布到美洲'], [1565, '馬尼拉大帆船開始'], [1624, '荷蘭人到大員'], [1662, '鄭氏時期開始'], [1946, '吳郭魚', 1], [1954, '愛文芒果', 1], [1979, '福壽螺', 1]];
  function initTaiwan() {
    const ul = $('twCards');
    if (ul) ul.innerHTML = TW.map((t) => `<li><h3>${esc(t.h)}</h3><p>${esc(t.p)}</p><p class="fix">${esc(t.fix)}</p></li>`).join('');
    const bar = $('tlBar');
    if (!bar) return;
    // 兩段之間差了快 300 年，中間截斷，不照比例
    const X = [8, 22, 36, 50, 72, 84, 94];
    bar.innerHTML = TL.map(([y, n, late], i) => `<span class="${late ? 'late' : ''}" style="left:${X[i]}%;top:${i % 2 ? 44 : -9}px"><b>${y}</b>${esc(n)}</span>`).join('')
      + '<em class="gap" style="left:61%">約 280 年</em>';
  }

  /* ---------- 好處和代價 ---------- */
  const FLIPS = [
    ['糖變多、變便宜', '種甘蔗、做糖的人，很多是被抓去的非洲人。估計約 1,250 萬人被運離非洲，只有約 1,070 萬人活著到美洲。'],
    ['白銀讓全世界的生意更熱絡', '礦工被強迫工作。煉銀要用汞（水銀），讓礦工中毒，也污染城市和土地。'],
    ['馬鈴薯養活很多人', '大家太依賴同一種作物。1845–1852 年馬鈴薯得病，愛爾蘭發生大饑荒。'],
    ['木薯是很多人重要的食物', '木薯含有毒的成分，沒有處理好，加上營養不夠，會讓人中毒、生病。'],
    ['新的船、新的人來來往往', '天花、麻疹傳進美洲。1635 年臺灣的麻豆社也被天花打擊，之後荷蘭東印度公司出兵攻打（沒有證據說有人故意散播病毒）。'],
    ['鹿皮賣到日本很賺錢（臺灣）', '收購越來越多，獵鹿的人和方法也變多，鹿越來越少，原住民族的生活跟著改變。']
  ];
  function initFlips() {
    const ul = $('flips');
    if (!ul) return;
    ul.innerHTML = FLIPS.map((f, i) => `<li><p class="good">${esc(f[0])}</p><button type="button" aria-expanded="false" aria-controls="fc${i}">看代價</button><p class="cost" id="fc${i}" hidden><b>代價：</b>${esc(f[1])}</p></li>`).join('');
    ul.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const c = $(b.getAttribute('aria-controls')), open = b.getAttribute('aria-expanded') !== 'true';
      c.hidden = !open; b.setAttribute('aria-expanded', String(open)); b.textContent = open ? '收起來' : '看代價';
    });
  }

  /* ---------- 對還是不對 ---------- */
  const MYTH = [
    ['「交換」就是公平的，雙方都很高興。', '不對', '很多交換是靠征服、奴役、搶土地發生的，好處和代價分得很不平均。'],
    ['用歐洲的船運來的，老家就在歐洲。', '不對', '咖啡的老家在非洲、甘蔗在亞洲。要分清楚「老家」和「從哪個港口運來」。'],
    ['這些東西都是哥倫布本人帶來帶去的。', '不對', '大交換持續好幾百年，參與的有商人、水手、農民、被奴役的人和原住民族。'],
    ['1492 年以前，美洲沒有任何疾病。', '不對', '研究發現，梅毒相關的病原和另一種漢生病的病原，在歐洲人來以前美洲就有了。'],
    ['美洲原住民族死很多人，是因為他們身體比較弱。', '不對', '是因為以前沒碰過這些病，又同時遭遇戰爭、強迫勞動和飢荒，跟體質好壞無關。'],
    ['臺灣的外來作物，都是荷蘭人帶來的。', '不對', '亞洲商人、原住民族、移民都參與了，很多作物查不到第一個帶來的人。'],
    ['馬尼拉大帆船也載了亞洲人到美洲。', '對', '這段貿易期間，有上千名自由的或被奴役的亞洲人坐船到了美洲。'],
    ['愛文芒果是 1954 年才引進臺灣的。', '對', '比大交換晚了三百多年，是後來另一次的引種，不能算同一批。']
  ];

  function init() {
    initCats();
    initRoutes();
    quiz('sortGrid', 'sortTally', ITEMS, [AM, OW], (r, n) => `${n} 個都選完了，答對 ${r} 個。很多「臺灣味」的東西，老家其實在美洲。`);
    initTaiwan();
    initFlips();
    quiz('mythList', 'mythTally', MYTH, ['對', '不對'], (r, n) => `${n} 句都選完了，答對 ${r} 句。`);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
