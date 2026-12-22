/* 第三章 #lamey、第五章 #crossroads、第六章 #temple（2026-12-17，取材自 docs/unit4-redesign.md 列的參考書）。
   找得到元素才動作；數字與出處寫在頁面的 .src-line。 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, a, p) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // ================= #lamey 小琉球 =================
  (function () {
    var svg = document.getElementById('lmSvg'); if (!svg) return;
    var C = [235, 235], RX = 165, RY = 82, ROT = -32 * Math.PI / 180;
    // 島的外形：橢圓加一點起伏
    var pts = [];
    for (var i = 0; i < 64; i++) {
      var t = i / 64 * Math.PI * 2, r = 1 + 0.05 * Math.sin(3 * t) + 0.04 * Math.cos(5 * t + 1);
      var x = Math.cos(t) * RX * r * 1.08, y = Math.sin(t) * RY * r * 1.12;
      pts.push([C[0] + x * Math.cos(ROT) - y * Math.sin(ROT), C[1] + x * Math.sin(ROT) + y * Math.cos(ROT)]);
    }
    el('path', { 'class': 'lm-island', d: 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z' }, svg);
    var tIs = el('text', { 'class': 'lm-lab', x: 70, y: 70 }, svg); tIs.textContent = '拉美島（今小琉球）';
    // 被帶走的人去的地方
    var DX = 560, DY = 120;
    el('rect', { 'class': 'lm-dest', x: DX - 20, y: DY - 30, width: 250, height: 250, rx: 14 }, svg);
    var tD = el('text', { 'class': 'lm-lab', x: DX - 4, y: DY - 44 }, svg); tD.textContent = '被帶離小琉球';
    var tD2 = el('text', { 'class': 'lm-lab sm', x: DX - 4, y: DY + 248 }, svg); tD2.textContent = '去巴達維亞（今雅加達）';
    var tD3 = el('text', { 'class': 'lm-lab sm', x: DX - 4, y: DY + 272 }, svg); tD3.textContent = '和新港社；少數被收養';
    var arrow = el('path', { 'class': 'lm-arrow', d: 'M405 200 Q470 170 525 190', 'marker-end': 'url(#lmHead)' }, svg);
    var defs = el('defs', {}, svg), mk = el('marker', { id: 'lmHead', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
    el('path', { d: 'M0 0L10 5L0 10Z', 'class': 'lm-head' }, mk);
    // 1622、1631 船員被殺的地方（示意）
    var ship = el('g', { 'class': 'lm-ship' }, svg);
    el('path', { d: 'M92 330 l38 0 l-8 12 l-22 0 Z M111 330 l0 -30 l16 24 Z' }, ship);
    var tS = el('text', { 'class': 'lm-lab sm', x: 50, y: 370 }, ship); tS.textContent = '1622、1631 年：荷蘭船員上岸被殺';
    // 點：110 個，一個約 10 人。42 個死難、68 個被帶走
    var N = 110, DEAD = 42, dots = [], pick = [];
    for (var sp = 26; sp > 8; sp -= 0.5) {
      var home = [];
      for (var yy = -RY; yy <= RY; yy += sp * 0.87) {
        var row = Math.round((yy + RY) / (sp * 0.87));
        for (var xx = -RX - sp; xx <= RX + sp; xx += sp) {
          var ox = xx + (row % 2 ? sp / 2 : 0);
          if ((ox * ox) / (RX * RX * 0.86) + (yy * yy) / (RY * RY * 0.80) <= 1) home.push([C[0] + ox * Math.cos(ROT) - yy * Math.sin(ROT), C[1] + ox * Math.sin(ROT) + yy * Math.cos(ROT)]);
        }
      }
      if (home.length >= N) break;
    }
    // 多出來的位置平均拿掉
    var extra = home.length - N;
    home.forEach(function (p, i) { if (Math.floor((i + 1) * extra / home.length) === Math.floor(i * extra / home.length)) pick.push(p); });
    pick = pick.slice(0, N);
    // 隨機但固定的順序決定誰死難
    var order = pick.map(function (_, i) { return i; }).sort(function (a, b) { return ((a * 37) % 101) - ((b * 37) % 101); });
    var dead = {}; for (i = 0; i < DEAD; i++) dead[order[i]] = 1;
    var oi = 0, gDots = el('g', {}, svg);
    pick.forEach(function (p, i) {
      var c = el('circle', { 'class': 'lm-dot', cx: p[0], cy: p[1], r: 5.2 }, gDots);
      var d = { el: c, home: p, dead: !!dead[i] };
      if (!d.dead) { var k = oi++; d.out = [DX + (k % 10) * 21, DY + Math.floor(k / 10) * 26]; }
      dots.push(d);
    });
    var STEPS = [
      { k: '1636 以前', t: '拉美島上的人', b: '島上大約一千一百多人，種田、捕魚，和臺灣本島的人往來。他們叫這座島「拉美」；荷蘭人叫它「金獅島」。', st: 'home' },
      { k: '為什麼', t: '公司要報復', b: '1622 年、1631 年，荷蘭船員兩次在島上被殺。荷蘭東印度公司一直想報復，也想把這條航路上的「麻煩」清掉。', st: 'home', ship: 1 },
      { k: '1636 年', t: '公司出兵', b: '公司派兵上島，還動員了七個村社的原住民一起去。四百多人在這場攻擊裡死去。', st: 'dead' },
      { k: '之後', t: '活下來的人被帶走', b: '活下來的近七百人被帶離小琉球：多數被送到巴達維亞（今天的印尼雅加達）和新港社當奴隸，少數被荷蘭人的家庭收養。', st: 'out' },
      { k: '1645 年', t: '島上空了', b: '公司把島上最後的居民也帶走，再把島租給漢人。從此小琉球原本的人、他們的話和故事，都不在這座島上了。', st: 'empty' }
    ];
    var stepsBox = document.getElementById('lmSteps'), card = document.getElementById('lmCard');
    STEPS.forEach(function (s, i) {
      var b = h('button', null, s.k); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { show(i); }); stepsBox.appendChild(b);
    });
    function show(n) {
      var s = STEPS[n];
      [].forEach.call(stepsBox.children, function (b, i) { b.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
      card.innerHTML = '<h3>' + s.t + '</h3><p>' + s.b + '</p>' + (n < STEPS.length - 1 ? '<button type="button" class="lm-next">往下看：' + STEPS[n + 1].k + '</button>' : '');
      var nx = card.querySelector('.lm-next'); if (nx) nx.addEventListener('click', function () { show(n + 1); stepsBox.children[n + 1].focus(); });
      ship.classList.toggle('on', !!s.ship);
      var outOn = s.st === 'out' || s.st === 'empty';
      arrow.classList.toggle('on', outOn);
      dots.forEach(function (d) {
        var cls = 'lm-dot';
        if (s.st !== 'home' && d.dead) cls += ' gone';
        if (outOn && !d.dead) cls += ' out';
        if (s.st === 'empty' && d.dead) cls += ' faint';
        d.el.setAttribute('class', cls);
        var to = outOn && !d.dead ? d.out : d.home;
        d.el.style.transform = 'translate(' + (to[0] - d.home[0]).toFixed(1) + 'px,' + (to[1] - d.home[1]).toFixed(1) + 'px)';
      });
      var on = dots.filter(function (d) { return !(s.st !== 'home' && d.dead) && !(outOn && !d.dead); }).length;
      tIs.textContent = '拉美島（今小琉球）　' + (on ? '約 ' + (on * 10).toLocaleString() + ' 人' : '沒有原本的居民');
    }
    show(0);
  })();

  // ================= #crossroads 鄭家的岔路口 =================
  (function () {
    var road = document.getElementById('crRoad'), card = document.getElementById('crCard'); if (!road) return;
    var X = [
      { y: '1633', who: '鄭芝龍', age: '30 歲左右，明朝的海防將領，也是海上最大的商人',
        q: '荷蘭人想在中國沿海自由做生意，聯合海盜、帶著戰船來到金門外海。你是鄭芝龍，你會？',
        a: ['和荷蘭人談條件，一起分生意', '出兵，在海上和荷蘭艦隊打一場'], pick: 1,
        real: '他選擇打。10 月在金門料羅灣，他把自己的船點火、衝進荷蘭艦隊，打贏了這場仗。',
        then: '從此鄭家成了中國東南海上最有勢力的一家。後來荷蘭人在大員的生意，有不少貨要靠鄭家的商船運來。' },
      { y: '1646', who: '鄭芝龍與兒子鄭森', age: '鄭森 22 歲，正在讀書準備考科舉',
        q: '明朝在北京已經亡了，清兵打到福建。清朝說：投降就給你更大的官。你是鄭芝龍，你會？',
        a: ['投降清朝，保住家族和生意', '繼續幫南方的明朝皇帝打清兵'], pick: 0,
        real: '鄭芝龍選擇投降。兒子勸他不要，他不聽。結果清朝把他帶到北京看管，他再也沒有回來。',
        then: '清兵打到鄭家老家，鄭森的母親田川氏過世。鄭森悲痛又憤怒，決定起兵抗清，這時他才 23 歲。他早就被明朝皇帝賜姓「朱」，大家叫他「國姓爺」。' },
      { y: '1661', who: '國姓爺（鄭成功）', age: '30 多歲，兩年前攻打南京大敗',
        q: '軍隊要吃飯、家眷要安置，金門、廈門太小。你是國姓爺，你會？',
        a: ['留在金門、廈門，繼續在大陸沿海打清兵', '渡海攻打荷蘭人的臺灣，當作後方基地'], pick: 1,
        real: '他選擇打臺灣。4 月底帶一萬大軍乘大潮進入台江，圍熱蘭遮城九個月，1662 年 2 月荷蘭人投降。',
        then: '可是一起抗清的人很失望，擔心他有了退路就不再打；有的部將不想來，有士兵逃走。1661 年，他的父親在北京被處死。1662 年 6 月，國姓爺在臺灣病逝，還不到 40 歲。' }
    ];
    var chosen = {};
    X.forEach(function (x, i) {
      var b = h('button', 'cr-stop', '<b>' + x.y + '</b><span>' + x.who + '</span>');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'crTab' + i; b.setAttribute('aria-controls', 'crCard');
      b.addEventListener('click', function () { show(i); });
      road.appendChild(b);
    });
    function show(n) {
      var x = X[n];
      [].forEach.call(road.children, function (b, i) { b.setAttribute('aria-selected', i === n ? 'true' : 'false'); b.classList.toggle('done', chosen[i] != null); });
      card.setAttribute('aria-labelledby', 'crTab' + n);
      var c = chosen[n];
      var html = '<div class="cr-who"><b>' + x.y + '　' + x.who + '</b><span>' + x.age + '</span></div><p class="cr-q">' + x.q + '</p><div class="cr-ab">';
      x.a.forEach(function (t, j) {
        var cls = c == null ? '' : (j === x.pick ? ' real' : (j === c ? ' mine' : ' dim'));
        var tag = c == null ? '' : (j === x.pick ? '<em>他真的走了這條路</em>' : (j === c ? '<em>你選的</em>' : ''));
        html += '<button type="button" class="cr-opt' + cls + '" data-j="' + j + '"' + (c != null ? ' disabled' : '') + '><span>' + t + '</span>' + tag + '</button>';
      });
      html += '</div>';
      if (c != null) {
        html += '<div class="cr-out"><p><b>' + (c === x.pick ? '你和他選的一樣。' : '你和他選的不一樣。') + '</b>' + x.real + '</p><p><b>後來：</b>' + x.then + '</p>' +
          (n < X.length - 1 ? '<button type="button" class="cr-next">往下一個岔路口：' + X[n + 1].y + '</button>' : '<p class="cr-end">三個岔路口都走過了。想想看：每一次，如果選了另一條路，臺灣後來會不一樣嗎？</p>') + '</div>';
      }
      card.innerHTML = html;
      card.querySelectorAll('.cr-opt:not([disabled])').forEach(function (b) {
        b.addEventListener('click', function () { chosen[n] = +b.dataset.j; show(n); var o = card.querySelector('.cr-out'); if (o) o.setAttribute('tabindex', '-1'), o.focus({ preventScroll: true }); });
      });
      var nx = card.querySelector('.cr-next'); if (nx) nx.addEventListener('click', function () { show(n + 1); road.children[n + 1].focus(); });
    }
    show(0);
  })();

  // ================= #temple 說法從哪裡來 =================
  (function () {
    var list = document.getElementById('tpList'); if (!list) return;
    var SRC = [
      { k: 'book', n: '古書', d: '道教最早的典籍' },
      { k: 'novel', n: '小說', d: '明朝的神怪小說《北遊記》' },
      { k: 'agree', n: '研究者大多同意', d: '一般認為是這樣' },
      { k: 'temple', n: '廟方自己說', d: '還找不到確實的證據' },
      { k: 'maybe', n: '「據說」', d: '書上也不確定，還要查' }
    ];
    var Q = [
      { t: '上帝公原本是北方天上的星宿「玄武」，也是水神。', a: 'book', e: '道教最早的典籍這樣寫。古人把天空分四方：青龍、白虎、朱雀、玄武，玄武在北方，北方屬水。' },
      { t: '上帝公原本是殺豬的屠夫，後悔殺生太多，修道成了神。', a: 'novel', e: '明朝萬曆年間的小說《北遊記》寫上帝公投胎成凡人修道，後來才演變出屠夫的故事。1980 年代的電影也這樣拍，所以很多人相信。' },
      { t: '1661 年鄭軍攻下普羅民遮城後，在鷲嶺蓋了大上帝廟，就是今天的北極殿。', a: 'agree', e: '一般認為這是臺灣最早的上帝公廟，也是第一座由官方蓋的上帝公廟。' },
      { t: '1657 年，南投松柏嶺就有人在家裡拜上帝公，比北極殿還早。', a: 'temple', e: '這是松柏嶺受天宮在自己網站上的說法。可能是真的，可是還找不到確實的紀錄。那裡蓋小廟是 1681 年，蓋成大廟是 1745 年。' },
      { t: '清朝故意打壓明朝推崇的上帝公，屠夫的故事才傳得這麼廣。', a: 'maybe', e: '作者用的是「據說」。這是一種解釋，聽起來有道理，但還要更多證據。' }
    ];
    var leg = document.getElementById('tpLegend');
    SRC.forEach(function (s) { leg.appendChild(h('li', 'tp-' + s.k, '<b>' + s.n + '</b><span>' + s.d + '</span>')); });
    var ans = {}, score = document.getElementById('tpScore');
    list.innerHTML = '';
    Q.forEach(function (q, i) {
      var li = h('li', 'tp-item');
      li.innerHTML = '<p class="tp-claim">' + q.t + '</p><div class="tp-btns" role="group" aria-label="這句話從哪裡來"></div><div class="tp-res" aria-live="polite"></div>';
      var bx = li.querySelector('.tp-btns');
      SRC.forEach(function (s) {
        var b = h('button', null, s.n); b.type = 'button'; b.dataset.k = s.k;
        b.addEventListener('click', function () {
          ans[i] = s.k;
          bx.querySelectorAll('button').forEach(function (x) {
            x.disabled = true;
            x.classList.toggle('right', x.dataset.k === q.a);
            x.classList.toggle('wrong', x.dataset.k === s.k && s.k !== q.a);
          });
          var ok = s.k === q.a, src = SRC.filter(function (z) { return z.k === q.a; })[0];
          li.querySelector('.tp-res').innerHTML = '<p><b>' + (ok ? '對，' : '答案是') + '「' + src.n + '」。</b>' + q.e + '</p>';
          li.classList.add('done-q');
          var n = Object.keys(ans).length, r = Q.filter(function (z, j) { return ans[j] === z.a; }).length;
          score.textContent = n < Q.length ? '已經看了 ' + n + ' 句，還有 ' + (Q.length - n) + ' 句。' : '五句都看完了，你認出了 ' + r + ' 句的來源。';
        });
        bx.appendChild(b);
      });
      list.appendChild(li);
    });
    score.textContent = '每一句選一種來源。';
  })();
  // ================= #confucius 孔子的話怎麼來到臺灣 =================
  (function () {
    var road = document.getElementById('cfRoad'), card = document.getElementById('cfCard'); if (!road) return;
    var T = [
      { y: '1666', n: '鄭氏', t: '陳永華蓋孔廟、設學校',
        b: '鄭經把治理交給陳永華。陳永華在臺南蓋了「先師聖廟」，旁邊設學校「明倫堂」，大約 1666 年完成。從這時開始，臺灣有了教漢字和儒家經典的官辦學校，也開始舉辦考試、選人當官。' },
      { y: '1685', n: '清朝', t: '變成臺灣府學，讀書要考試',
        b: '清朝接手後，把這裡改成「臺灣府學」。想當官，先要考進儒學當「秀才」，再搭船到福建的福州參加考試。1710 年代，清官陳璸用自己的收入大修孔廟，說好不花公家的錢、不向百姓收錢。' },
      { y: '1895', n: '日本時代', t: '當過兵營，也當過小學教室',
        b: '日本軍隊剛來的時候，孔廟被拿來駐兵、當官員宿舍，也當過「臺南第一公學校」的教室。1917 年，臺南的日本官員和地方人士一起出錢出力，把孔廟大修了一次。' },
      { y: '今天', n: '現在', t: '古蹟，也是教師節的祭典',
        b: '孔子的生日 9 月 28 日是臺灣的教師節，臺南孔廟每年這天清早舉行祭孔典禮。平常它是古蹟和公園，大成殿、泮池、明倫堂都還在，可以走進去看。' }
    ];
    T.forEach(function (x, i) {
      var b = h('button', 'cr-stop', '<b>' + x.y + '</b><span>' + x.n + '</span>');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'cfTab' + i; b.setAttribute('aria-controls', 'cfCard');
      b.addEventListener('click', function () { show(i); });
      road.appendChild(b);
    });
    function show(n) {
      [].forEach.call(road.children, function (b, i) { b.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
      card.setAttribute('aria-labelledby', 'cfTab' + n);
      var x = T[n];
      card.innerHTML = '<div class="cr-who"><b>' + x.y + '　' + x.t + '</b></div><p class="cf-body">' + x.b + '</p>' +
        (n < T.length - 1 ? '<button type="button" class="cr-next">下一個時代：' + T[n + 1].n + '</button>' : '');
      var nx = card.querySelector('.cr-next'); if (nx) nx.addEventListener('click', function () { show(n + 1); road.children[n + 1].focus(); });
    }
    show(0);

    document.querySelectorAll('#pwList .pw-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var box = document.getElementById(b.getAttribute('aria-controls')), open = box.hidden;
        box.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
        b.textContent = open ? '收起來' : '看被跳過的另一半';
        b.closest('li').classList.toggle('open', open);
      });
    });
    var list = document.getElementById('cfList'), score = document.getElementById('cfScore');
    var K = [{ k: 'yes', n: '原文就是這樣' }, { k: 'half', n: '只說對一半' }, { k: 'no', n: '孔子沒這樣說' }];
    var Q = [
      { t: '孔子說：別人傷害你，你要用恩惠回報他（以德報怨）。', a: 'no',
        o: '或曰：「以德報怨，何如？」子曰：「何以報德？以直報怨，以德報德。」——《論語・憲問》',
        e: '「以德報怨」是別人問孔子的。孔子反問：那別人對你好，你又拿什麼回報？他說要「以直報怨」：用正直、公正的態度處理，不是報復，也不是一味忍耐。' },
      { t: '孔子說：臣子要對君主忠心。', a: 'half',
        o: '君使臣以禮，臣事君以忠。——《論語・八佾》',
        e: '後半句是「臣事君以忠」，可是前半句是「君使臣以禮」：君主也要用禮對待臣子。只講後半句，就少了一半。' },
      { t: '孔子說：讀書只要把書背熟就好。', a: 'no',
        o: '學而不思則罔，思而不學則殆。——《論語・為政》',
        e: '孔子說：只讀書不思考，會迷惘；只空想不讀書，會出問題。他要學習和思考一起來。' },
      { t: '孔子說：父母在，不遠遊。', a: 'half',
        o: '父母在，不遠遊，遊必有方。——《論語・里仁》',
        e: '後面還有「遊必有方」：要出遠門，就讓家人知道你去哪裡。不是說一輩子不能離開家。' },
      { t: '「不孝有三，無後為大」是孔子說的。', a: 'no',
        o: '不孝有三，無後為大。——《孟子・離婁上》',
        e: '這句出自《孟子》，是孟子說的，不是孔子。引用之前，先查清楚是誰說的。' },
      { t: '孔子說：三人行，必有我師焉。', a: 'yes',
        o: '三人行，必有我師焉：擇其善者而從之，其不善者而改之。——《論語・述而》',
        e: '這句真的是孔子說的：幾個人走在一起，一定有值得我學習的人。好的地方跟著學，不好的地方拿來檢查自己。' }
    ];
    var ans = {};
    list.innerHTML = '';
    Q.forEach(function (q, i) {
      var li = h('li', 'tp-item');
      li.innerHTML = '<p class="tp-claim">' + q.t + '</p><div class="tp-btns" role="group" aria-label="這句話是不是孔子說的"></div><div class="tp-res" aria-live="polite"></div>';
      var bx = li.querySelector('.tp-btns');
      K.forEach(function (c) {
        var b = h('button', null, c.n); b.type = 'button'; b.dataset.k = c.k;
        b.addEventListener('click', function () {
          ans[i] = c.k;
          bx.querySelectorAll('button').forEach(function (x) {
            x.disabled = true;
            x.classList.toggle('right', x.dataset.k === q.a);
            x.classList.toggle('wrong', x.dataset.k === c.k && c.k !== q.a);
          });
          var right = K.filter(function (z) { return z.k === q.a; })[0];
          li.querySelector('.tp-res').innerHTML = '<p class="cf-orig">' + q.o + '</p><p><b>' + (c.k === q.a ? '對，' : '答案是') + '「' + right.n + '」。</b>' + q.e + '</p>';
          var n = Object.keys(ans).length, r = Q.filter(function (z, j) { return ans[j] === z.a; }).length;
          score.textContent = n < Q.length ? '已經看了 ' + n + ' 句，還有 ' + (Q.length - n) + ' 句。' : '六句都看完了，你判斷對了 ' + r + ' 句。';
        });
        bx.appendChild(b);
      });
      list.appendChild(li);
    });
    score.textContent = '每一句選一個。';
  })();
})();
