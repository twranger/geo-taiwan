/* austronesian.html：航程地圖、同一個字、家族樹。資料來源寫在頁面 .src-line。 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  // 地圖範圍：東經 40～290 度、北緯 30～南緯 50 度，1 度 = 3 單位（和 land.png 一致）
  function P(lon, lat) { if (lon < 0) lon += 360; return [(lon - 40) * 3, (30 - lat) * 3]; }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---- 航程 ----
  var PL = {
    fj: { n: '中國東南沿海', ll: [118.5, 25.5], dx: -7, dy: 8, a: 'end' },
    tw: { n: '臺灣', ll: [121, 23.7], dx: 8, dy: 4, tw: 1 },
    ph: { n: '菲律賓', ll: [121.5, 13], dx: 8, dy: 4 },
    bo: { n: '婆羅洲', ll: [114, 1], dx: -6, dy: -4, a: 'end' },
    su: { n: '蘇拉威西', ll: [121, -2], dx: 6, dy: 12 },
    ja: { n: '爪哇', ll: [110, -7.5], dx: -6, dy: 12, a: 'end' },
    bi: { n: '俾斯麥群島', ll: [151, -4], dx: 6, dy: -6 },
    fi: { n: '斐濟', ll: [178, -18], dx: -6, dy: 12, a: 'end' },
    sa: { n: '薩摩亞', ll: [-172, -13.8], dx: 6, dy: -4 },
    ha: { n: '夏威夷', ll: [-155.5, 19.9], dx: 6, dy: 4 },
    ea: { n: '復活節島', ll: [-109.4, -27.1], dx: -6, dy: 14, a: 'end' },
    nz: { n: '紐西蘭', ll: [174.8, -40], dx: 8, dy: 4 },
    ma: { n: '馬達加斯加', ll: [47, -19], dx: 10, dy: 4 }
  };
  // 每一段：起點、終點、彎曲（正負代表往哪邊彎）
  var STEPS = [
    { y: '6,000 多年前', t: '從大陸來到臺灣',
      b: '一群人從中國東南沿海渡海來到臺灣，在這裡住了大約一千年，說的話漸漸變成南島語的祖先。',
      legs: [['fj', 'tw', 0.2]], on: ['fj', 'tw'] },
    { y: '約 5,000 年前', t: '一小群人往南到菲律賓',
      b: '一小群人從臺灣南下到菲律賓。從這裡開始，南島語慢慢離開老家。',
      legs: [['tw', 'ph', -0.15]], on: ['ph'] },
    { y: '約 4,000 年前', t: '散到東南亞的島嶼',
      b: '往南進入婆羅洲、蘇拉威西、爪哇。今天的印尼、馬來西亞，大部分的人都說南島語。',
      legs: [['ph', 'bo', 0.2], ['ph', 'su', -0.1], ['bo', 'ja', 0.15]], on: ['bo', 'su', 'ja'] },
    { y: '約 3,300 年前', t: '走進太平洋',
      b: '到了新幾內亞外海的島，留下一種畫著細細花紋的陶器，考古學家叫它「拉皮塔陶器」。',
      legs: [['su', 'bi', -0.15]], on: ['bi'] },
    { y: '約 3,000 年前', t: '斐濟、薩摩亞，然後停下來',
      b: '越過一大片開闊的海，到了斐濟、東加、薩摩亞。接著停了一千多年，學者猜他們在學怎麼航得更遠。',
      legs: [['bi', 'fi', -0.2], ['fi', 'sa', -0.3]], on: ['fi', 'sa'] },
    { y: '約 1,500～750 年前', t: '最後的大航行',
      b: '划向太平洋最遠的島：夏威夷、復活節島，最後是紐西蘭。這三點圍起來的一大片海，叫做「玻里尼西亞三角」。',
      legs: [['sa', 'ha', 0.15], ['sa', 'ea', -0.2], ['fi', 'nz', 0.2]], on: ['ha', 'ea', 'nz'] },
    { y: '約 1,500～1,300 年前', t: '往西，橫渡印度洋',
      b: '另一群人從婆羅洲出發，往西渡過整個印度洋，到了非洲旁邊的馬達加斯加。今天那裡的話，和婆羅洲的一種話最像。',
      legs: [['ja', 'ma', 0.18]], on: ['ma'] }
  ];
  var svg = document.getElementById('vSvg');
  if (svg) {
    var gLeg = el('g', {}, svg), gStop = el('g', {}, svg), gLab = el('g', {}, svg);
    var legEls = [], stopEls = {}, labEls = {};
    STEPS.forEach(function (s, i) {
      legEls[i] = s.legs.map(function (l) {
        var a = P.apply(null, PL[l[0]].ll), b = P.apply(null, PL[l[1]].ll);
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
        var cx = mx - dy * l[2], cy = my + dx * l[2];
        var p = el('path', { 'class': 'leg', d: 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) }, gLeg);
        return p;
      });
    });
    Object.keys(PL).forEach(function (k) {
      var p = PL[k], xy = P.apply(null, p.ll);
      stopEls[k] = el('circle', { 'class': 'stop' + (p.tw ? ' tw' : ''), cx: xy[0], cy: xy[1], r: p.tw ? 4.5 : 3 }, gStop);
      var t = el('text', { 'class': 'vlab' + (p.tw ? ' tw' : ''), x: xy[0] + p.dx, y: xy[1] + p.dy, 'text-anchor': p.a || 'start' }, gLab);
      t.textContent = p.n; labEls[k] = t;
    });
    var dots = document.getElementById('vDots');
    STEPS.forEach(function () { dots.appendChild(document.createElement('i')); });
    var cur = 0;
    function show(n, all) {
      cur = n;
      var lit = {};
      STEPS.forEach(function (s, i) {
        var on = all || i <= n;
        legEls[i].forEach(function (p) { p.classList.toggle('on', on); p.classList.toggle('now', !all && i === n); });
        if (on) s.on.forEach(function (k) { lit[k] = 1; });
        dots.children[i].classList.toggle('on', on);
      });
      Object.keys(PL).forEach(function (k) { stopEls[k].classList.toggle('on', !!lit[k]); labEls[k].classList.toggle('on', !!lit[k]); });
      var s = all ? { y: '6,000 年前到 1,300 年前', t: '半個地球，一家人', b: '最北是臺灣，最南是紐西蘭，最東是復活節島，最西是馬達加斯加。這麼大的範圍，在大航海時代以前，是世界上分布最廣的一個語系。' } : STEPS[n];
      document.getElementById('vYear').innerHTML = '<b>' + s.y.replace(/年前$/, '') + '</b>' + (/年前$/.test(s.y) ? '年前' : '');
      document.getElementById('vTitle').textContent = s.t;
      document.getElementById('vBody').textContent = s.b;
      document.getElementById('vPrev').disabled = !all && n === 0;
      document.getElementById('vNext').disabled = !all && n === STEPS.length - 1;
      document.getElementById('vNext').textContent = all ? '從頭再走一次' : '下一站';
    }
    var allMode = false;
    document.getElementById('vNext').addEventListener('click', function () { if (allMode) { allMode = false; show(0); } else show(Math.min(cur + 1, STEPS.length - 1)); });
    document.getElementById('vPrev').addEventListener('click', function () { if (allMode) { allMode = false; show(STEPS.length - 1); } else show(Math.max(cur - 1, 0)); });
    document.getElementById('vAll').addEventListener('click', function () { allMode = true; show(STEPS.length - 1, true); });
    show(0);
  }

  // ---- 同一個字 ----
  // 不同的字母用 [ ] 標出來
  var LANGS = [
    ['阿美語', '臺灣東部', 1], ['達悟語', '臺灣蘭嶼', 1], ['他加祿語', '菲律賓'],
    ['馬來語', '馬來西亞、印尼'], ['馬達加斯加語', '非洲東邊的大島'], ['斐濟語', '斐濟'],
    ['薩摩亞語', '薩摩亞'], ['夏威夷語', '夏威夷'], ['毛利語', '紐西蘭']
  ];
  var WORDS = {
    five: { w: ['lima', '[a]lima', 'lima', 'lima', '[d]im[y]', 'lima', 'lima', 'lima', '[r]ima'],
      n: '「五」在很多地方也是「手」的意思：一隻手有五根手指。有的地方 l 變成 d 或 r，這種有規律的變化，正是一家人的證據。' },
    eye: { w: ['mata', 'mata', 'mata', 'mata', 'ma[so]', 'mata', 'mata', 'ma[k]a', 'mata'],
      n: '馬來語的「太陽」是 mata hari，意思是「白天的眼睛」。夏威夷語把 t 都說成 k，所以 mata 變成 maka。' },
    two: { w: ['[t]usa', '[a]d[o]a', 'da[lawa]', 'dua', '[r]o[a]', '[r]ua', '[l]ua', '[l]ua', '[r]ua'],
      n: '「二」變得比較多，可是 d、l、r、t 互相換來換去，還是看得出同一個樣子。語言學家就是這樣一個字一個字比對，找出誰跟誰是一家。' }
  };
  var list = document.getElementById('wordList'), note = document.getElementById('wordNote');
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function renderWord(k) {
    var d = WORDS[k];
    list.innerHTML = LANGS.map(function (l, i) {
      var w = esc(d.w[i]).replace(/\[([^\]]+)\]/g, '<em>$1</em>');
      return '<li' + (l[2] ? ' class="tw"' : '') + '><span class="w" lang="und-Latn">' + w + '</span><span class="lang">' + l[0] + '</span><span class="where">' + l[1] + '</span></li>';
    }).join('');
    note.textContent = d.n;
  }
  if (list) {
    var tabs = document.querySelectorAll('.wordtabs button');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        renderWord(b.dataset.w);
      });
    });
    renderWord('five');
  }

  // ---- 家族樹 ----
  var tree = document.getElementById('tree');
  if (tree) {
    var TW = ['泰雅', '賽夏', '布農', '鄒', '魯凱', '排灣', '卑南', '阿美', '西拉雅'];
    var OUT = ['達悟', '他加祿', '馬來', '馬達加斯加', '斐濟', '夏威夷', '毛利'];
    var root = [150, 290], twLines = [], outLines = [];
    el('text', { 'class': 'tr-t b', x: 136, y: 296, 'text-anchor': 'end' }, tree).textContent = '南島語的祖先';
    el('circle', { 'class': 'tr-root', cx: root[0], cy: root[1], r: 7 }, tree);
    // 臺灣的語言：從根附近就各自分開
    el('rect', { 'class': 'tr-box', x: 250, y: 8, width: 260, height: 290, rx: 12 }, tree);
    el('text', { 'class': 'tr-t sm', x: 266, y: 32 }, tree).textContent = '只在臺灣';
    TW.forEach(function (n, i) {
      var y = 52 + i * 28, x = 300, bx = 175 + i * 8;
      twLines.push(el('path', { 'class': 'tr-ln', d: 'M' + root[0] + ' ' + root[1] + 'L' + bx + ' ' + root[1] + 'Q' + bx + ' ' + y + ' ' + (bx + 30) + ' ' + y + 'L' + x + ' ' + y }, tree));
      el('circle', { 'class': 'tr-node', cx: x, cy: y, r: 4 }, tree);
      el('text', { 'class': 'tr-t', x: x + 12, y: y + 5 }, tree).textContent = n + '語';
    });
    // 臺灣以外：同一枝，很晚才分
    var mp = [620, 340];
    outLines.push(el('path', { 'class': 'tr-ln mp', d: 'M' + root[0] + ' ' + root[1] + 'Q' + (root[0] + 40) + ' ' + mp[1] + ' ' + (root[0] + 140) + ' ' + mp[1] + 'L' + mp[0] + ' ' + mp[1] }, tree));
    el('circle', { 'class': 'tr-node', cx: mp[0], cy: mp[1], r: 6 }, tree);
    OUT.forEach(function (n, i) {
      var y = 190 + i * 32, x = 760;
      outLines.push(el('path', { 'class': 'tr-ln', d: 'M' + mp[0] + ' ' + mp[1] + 'C' + (mp[0] + 70) + ' ' + mp[1] + ' ' + (x - 90) + ' ' + y + ' ' + x + ' ' + y }, tree));
      el('circle', { 'class': 'tr-node', cx: x, cy: y, r: 4 }, tree);
      el('text', { 'class': 'tr-t', x: x + 12, y: y + 5 }, tree).textContent = n + '語';
    });
    el('text', { 'class': 'tr-t sm', x: 250, y: 372 }, tree).textContent = '臺灣以外的一千多種語言，都從這一枝分出去';
    var CAP = {
      tw: '臺灣這一小塊地方的語言，很早就各自分開，彼此差得很多。李壬癸的研究指出，南投一帶的語言差別最大，泰雅語、布農語的老家都在南投。',
      out: '從菲律賓到夏威夷、馬達加斯加的一千多種語言，都擠在同一枝上，分得比較晚，彼此反而比較像。（蘭嶼的達悟語也在這一枝，和菲律賓北邊的話最近。）'
    };
    var tbs = document.querySelectorAll('.treebtns button');
    tbs.forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        tbs.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        twLines.forEach(function (p) { p.classList.toggle('hi', on && b.dataset.t === 'tw'); });
        outLines.forEach(function (p) { p.classList.toggle('hi', on && b.dataset.t === 'out'); });
        document.getElementById('treeCap').textContent = on ? CAP[b.dataset.t] : '點上面的按鈕，看看家族樹的兩邊。';
      });
    });
  }
})();
