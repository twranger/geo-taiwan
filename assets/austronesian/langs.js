/* austronesian.html「一千多種語言，十個大家族」：先猜幾支只在臺灣，再看每一支的語言在哪裡。
   資料 langs.json 由 tools/austronesian/build-langs.py 從 Glottolog 5.4 產生。只在按按鈕時重畫。 */
(function () {
  'use strict';
  var box = document.getElementById('fam');
  if (!box) return;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var data = null, cur = -1;
  function el(tag, attrs, parent, txt) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (txt != null) e.textContent = txt;
    if (parent) parent.appendChild(e);
    return e;
  }
  // 世界圖和航程地圖同一個範圍：東經 40～290 度、北緯 30～南緯 50 度，1 度 = 3 單位
  function world(i) { return [(data.pts[i * 3] / 10 - 40) * 3, (30 - data.pts[i * 3 + 1] / 10) * 3]; }
  function zoom(i) { return [data.pts[i * 3] * 10 - 11990, 2540 - data.pts[i * 3 + 1] * 10]; }
  // 一支的所有點畫成一條路徑（長度 0 的線＋圓頭＝點），比一千多個 circle 省
  function dots(g, at, ok) {
    var d = '';
    for (var i = 0; i < data.names.length; i++) {
      if (data.pts[i * 3 + 2] !== g || (ok && !ok(i))) continue;
      var p = at(i); d += 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'h0';
    }
    return d;
  }
  var inTw = function (i) { return data.pts[i * 3] >= 1199 && data.pts[i * 3] <= 1222 && data.pts[i * 3 + 1] >= 219; };
  function draw() {
    var w = $('famWorld'), t = $('famTw');
    el('path', { 'class': 'fm-land', d: data.tw }, t);
    data.groups.forEach(function (g, k) {
      var c = 'fm-dot' + (g.n > g.tw ? ' out' : '');
      el('path', { 'class': c, 'data-g': k, d: dots(k, world) }, w);
      el('path', { 'class': c, 'data-g': k, d: dots(k, zoom, inTw) }, t);
    });
    el('g', { id: 'famLab' }, t);
    var list = $('famList');
    data.groups.forEach(function (g, k) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.g = k; b.setAttribute('aria-pressed', 'false');
      var n = document.createElement('b'); n.textContent = g.zh;
      var s = document.createElement('span');
      s.textContent = g.n === g.tw ? g.n + ' 種，都在臺灣' : g.n.toLocaleString() + ' 種，' + g.tw + ' 種在臺灣';
      b.append(n, s);
      b.addEventListener('click', function () { pick(cur === k ? -1 : k); });
      list.appendChild(b);
    });
  }
  // 放大圖上的名字：太近的往下推
  function labels(k) {
    var g = $('famLab'); g.textContent = '';
    if (k < 0) return;
    var L = [];
    for (var i = 0; i < data.names.length; i++) if (data.pts[i * 3 + 2] === k && inTw(i)) L.push({ n: data.names[i], p: zoom(i) });
    L.sort(function (a, b) { return a.p[1] - b.p[1]; });
    var last = -99;
    L.forEach(function (o) {
      var y = Math.max(o.p[1] + 5, last + 18), left = o.p[0] < 80; last = y;
      el('text', { 'class': 'fm-t', x: o.p[0] + (left ? -9 : 9), y: y, 'text-anchor': left ? 'end' : 'start' }, g, o.n.replace(/（.*）/, ''));
    });
  }
  function pick(k) {
    cur = k;
    box.querySelectorAll('.fm-dot').forEach(function (p) {
      p.classList.toggle('on', +p.dataset.g === k); p.classList.toggle('dim', k >= 0 && +p.dataset.g !== k);
    });
    $('famList').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.g === k ? 'true' : 'false'); });
    labels(k);
    var g = data.groups[k], c = $('famCap');
    if (!g) c.textContent = '黃色的點是只在臺灣的 9 支，白色的點是傳到臺灣以外的那一支。按一支，看它的語言在哪裡。';
    else if (g.n > g.tw) c.textContent = g.zh + '有 ' + g.n.toLocaleString() + ' 種語言，從馬達加斯加一路分布到復活節島。臺灣只有蘭嶼的達悟語在這一支。';
    else c.textContent = g.zh + '：' + g.langs.join('、') + '。' + (g.n === 1 ? '這一種語言自己就是一支，找不到更近的親戚。' : '只有臺灣有。');
  }
  function reveal(btn) {
    var ok = btn.dataset.n === '9';
    $('famGuess').querySelectorAll('button').forEach(function (b) { b.disabled = true; b.classList.toggle('right', b.dataset.n === '9'); b.classList.toggle('mine', b === btn); });
    $('famAns').textContent = (ok ? '你猜對了，是 9 支。' : '你猜 ' + btn.dataset.n + ' 支，答案是 9 支。') + '十支裡有九支只在臺灣，剩下的那一支走遍半個地球。';
    $('famShow').hidden = false;
    pick(-1);
  }
  fetch('assets/austronesian/langs.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
    data = j; draw();
    $('famGuess').querySelectorAll('button').forEach(function (b) { b.disabled = false; b.addEventListener('click', function () { reveal(b); }); });
    $('famAns').textContent = '先猜再看答案。';
  }).catch(function () {
    $('famAns').textContent = '語言資料讀不到。請檢查網路，再重新整理頁面。'; $('famAns').classList.add('err');
  });
})();
