/* inquiry.html 專題探究五步驟：第 1 步（想問題）、第 2 步（改題目）、第 3 步（子題和猜想）。 */
(function () {
  'use strict';
  var Inq = window.Inq, C = Inq.C, D = Inq.D, h = Inq.h;
  function S() { return Inq.state; }
  function body(n) { return Inq.clear(document.getElementById('b' + n)); }

  /* ---------- 第 1 步 ---------- */
  function step1() {
    var root = body(1), s = S();
    var tabs = h('div.iq-tabs', { role: 'tablist', 'aria-label': '選一個單元' }), panel = h('div.iq-items', { role: 'tabpanel', id: 'iqUnitPanel', tabindex: '0' });
    function drawTabs() {
      Inq.clear(tabs);
      D.UNITS.forEach(function (u, i) {
        var on = u.id === S().unit;
        tabs.appendChild(h('button', { type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', 'aria-controls': 'iqUnitPanel', tabindex: on ? '0' : '-1',
          onclick: function () { S().unit = u.id; Inq.touch(); drawTabs(); drawItems(); },
          onkeydown: function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); S().unit = D.UNITS[(i + d + D.UNITS.length) % D.UNITS.length].id; Inq.touch(); drawTabs(); drawItems(); tabs.querySelector('[aria-selected="true"]').focus(); } },
        h('b', null, u.code), h('span', null, u.title)));
      });
    }
    function drawItems() {
      var u = D.UNITS.filter(function (x) { return x.id === S().unit; })[0];
      Inq.clear(panel); panel.setAttribute('aria-label', u.code + '可以延伸的問題');
      u.items.forEach(function (it) {
        var on = S().pick === it.q;
        panel.appendChild(h('article.iq-item' + (on ? '.on' : ''), null,
          h('div', null, h('h4', null, it.q), h('p.iq-from', null, '課本主題：' + it.from + (it.tip ? '。' + it.tip : '')),
            it.links.length ? h('ul.iq-links', { 'aria-label': '可以先看' }, it.links.map(function (l) {
              var ext = l.k !== 'geo';
              return h('li', null, h('a', { href: l.u, target: ext ? '_blank' : null, rel: ext ? 'noopener' : null }, l.n), h('span.iq-kind', null, D.KIND[l.k]));
            })) : h('p.iq-from', null, '這一題還沒有現成的頁面，要自己找資料或訪問。')),
          Inq.btn('iq-btn' + (on ? ' on' : ''), on ? '已選這一題' : '選這一題', on ? 'check' : null, function () { S().pick = on ? '' : it.q; Inq.touch(); drawItems(); }, { 'aria-pressed': on ? 'true' : 'false' })));
      });
    }
    drawTabs(); drawItems();
    var empty = !s.q0 && !s.topic && !s.srcs.length;
    Inq.add(root, [
      h('div.iq-who', null,
        Inq.field({ label: '班級', value: s.who.cls, max: 12, placeholder: '例如 五年三班', hint: '寫班級就好。', oninput: function (v) { S().who.cls = v; Inq.touch(); } }),
        Inq.field({ label: '組別或座號', value: s.who.group, max: 20, placeholder: '例如 第 2 組', hint: '不要寫名字。', oninput: function (v) { S().who.group = v; Inq.touch(); } })),
      h('h3', null, '課本沒說完的問題'),
      h('p.iq-p', null, '選一個單元，看看有哪些問題課本只講了一半。選一題當起點，或是完全用自己想的也可以。'),
      tabs, panel,
      h('h3', null, '寫下我自己的問題'),
      h('p.iq-p', null, '先自己想，不要急著問 AI 或上網查。題目很大、很怪、寫得不完整都沒關係，下一步再改。'),
      h('div.iq-form', null,
        Inq.field({ label: '我想知道的問題', value: s.q0, rows: 2, max: 200, placeholder: '例如：魚塭不見了會怎樣？', oninput: function (v) { S().q0 = v; Inq.touch(); } }),
        Inq.field({ label: '我為什麼對這個問題好奇？', value: s.why, rows: 3, max: 600, hint: '從自己身邊看到、聽到的事情寫起。', oninput: function (v) { S().why = v; Inq.touch(); } })),
      h('p.iq-next', null, Inq.confirmBtn('iq-btn quiet', '看一個做到第 3 步的範例', null, empty ? '載入範例' : '會蓋掉現在寫的，再按一次才載入', function () {
        var d = D.DEMO, next = C.emptyState(); next.mode = S().mode; next.who = S().who; next.pin = S().pin;
        ['unit', 'pick', 'q0', 'why', 'topic', 'target', 'place'].forEach(function (k) { next[k] = d[k]; });
        next.subs = d.subs.map(function (x) { var n = C.newSub(); n.title = x.title; n.owner = x.owner; n.predict = x.predict; return n; });
        Inq.replaceState(next); Inq.toast('已載入範例。資料要自己找，範例裡沒有。');
      }), h('a.iq-go', { href: '#s2' }, '寫好了，到第 2 步改題目', Inq.icon('right')))
    ]);
  }

  /* ---------- 第 2 步 ---------- */
  function step2() {
    var root = body(2), s = S();
    var orig = h('p.iq-quote'), diag = h('div.iq-diag', { 'aria-live': 'polite' }), count = h('p.iq-count', { 'aria-live': 'polite' }), chat = h('div');
    function drawDiag() {
      var st = S(), t = (st.topic || st.q0).trim(), key = t + '|' + st.q0;
      if (diag.dataset.k === key) return; diag.dataset.k = key;
      var o = st.q0.trim() ? '我一開始的問題：' + st.q0.trim() : '第 1 步還沒有寫問題。先回去寫，或直接在下面寫題目。';
      if (orig.textContent !== o) orig.textContent = o;
      Inq.clear(diag);
      if (!t) { diag.appendChild(Inq.note('info', '', '寫下題目以後，這裡會馬上告訴你哪裡可以改。')); return; }
      var al = C.analyzeTopic(t);
      diag.appendChild(h('p.iq-diag-h', null, '檢查的是：「' + t + '」'));
      if (!al.length) diag.appendChild(Inq.note('ok', '沒有發現明顯的問題', '再用下面的八個原則自己檢查一次。'));
      al.forEach(function (a) { diag.appendChild(Inq.note(a.lv === 'stop' ? 'stop' : a.lv, a.t, a.m)); });
    }
    function drawCount() { var t = '已經檢查 ' + S().checks.length + ' / ' + D.PRINCIPLES.length + ' 個'; if (count.textContent !== t) count.textContent = t; }
    Inq.onChangeStep(2, function () { drawDiag(); drawCount(); });
    Inq.add(root, [
      orig,
      h('div.iq-duo', null,
        h('div.iq-form', null,
          Inq.field({ label: '改好的題目', value: s.topic, rows: 3, max: 200, hint: '只改題目，不要整個換掉。保留原來好奇的事，把問法改清楚。', oninput: function (v) { S().topic = v; Inq.touch(); } }),
          diag),
        h('div', null, h('h3.iq-h3s', null, '不知道怎麼改？換個角度看'),
          h('dl.iq-angles', null, D.ANGLES.map(function (a) { return h('div', null, h('dt', null, a.t), h('dd', null, a.d)); })))),
      h('h3', null, '用八個原則自己檢查'),
      count,
      h('ul.iq-checks', null, D.PRINCIPLES.map(function (p) {
        return h('li', null, h('label', null, h('input', { type: 'checkbox', checked: s.checks.indexOf(p.id) >= 0, onchange: function (e) {
          var list = S().checks, i = list.indexOf(p.id); if (e.target.checked && i < 0) list.push(p.id); if (!e.target.checked && i >= 0) list.splice(i, 1); Inq.touch();
        } }), h('span', null, h('b', null, p.t), h('span.iq-d', null, p.d), h('span.iq-ex', null, '例如：' + p.ex))));
      })),
      h('h3', null, '教練提問'), chat,
      h('p.iq-next', null, h('a.iq-go', { href: '#s3' }, '題目改好了，到第 3 步拆子題', Inq.icon('right')))
    ]);
    drawDiag(); drawCount(); Inq.chat('topic', chat);
  }

  /* ---------- 第 3 步 ---------- */
  function step3() {
    var root = body(3), s = S(), list = h('div.iq-subs'), topicLine = h('p.iq-quote'), teacherNote = h('div');
    function drawTop() {
      var t = S().topic.trim() || S().q0.trim(), txt = t ? '我的題目：' + t : '還沒有題目。先到第 2 步把題目寫好。';
      if (topicLine.textContent !== txt) topicLine.textContent = txt;
    }
    function drawSubs() {
      Inq.clear(list);
      S().subs.forEach(function (sub, i) {
        var n = S().srcs.filter(function (r) { return r.sub === sub.id; }).length;
        list.appendChild(h('fieldset.iq-sub', null, h('legend', null, '子題 ' + (i + 1)),
          Inq.field({ label: '子題要問什麼', value: sub.title, max: 200, cls: 'wide', oninput: function (v) { sub.title = v; Inq.touch(); } }),
          Inq.field({ label: '誰負責', value: sub.owner, max: 20, placeholder: '座號', hint: '寫座號，不寫名字。', oninput: function (v) { sub.owner = v; Inq.touch(); } }),
          Inq.field({ label: '查資料前，我猜答案是……', value: sub.predict, rows: 2, max: 600, cls: 'wide', hint: '猜錯沒關係。先寫下來，查完才知道想法有沒有變。', oninput: function (v) { sub.predict = v; Inq.touch(); } }),
          S().subs.length > 1 ? Inq.confirmBtn('iq-btn quiet small', '刪掉這個子題', 'trash', n ? '這個子題的 ' + n + ' 筆資料也會刪掉，再按一次' : '確定刪掉？再按一次', function () {
            var st = S(); st.subs.splice(i, 1); st.srcs = st.srcs.filter(function (r) { return r.sub !== sub.id; }); st.kws = st.kws.filter(function (k) { return k.sub !== sub.id; }); delete st.cmp[sub.id];
            Inq.touch(); Inq.renderAll(); document.getElementById('s3').scrollIntoView();
          }) : null));
      });
    }
    drawTop(); drawSubs();
    Inq.onChangeStep(3, drawTop);
    if (s.mode === 'data') teacherNote.appendChild(Inq.note('info', '這一次從找資料開始', '題目和子題由老師決定。把老師給的題目和子題填在這裡（或用老師給的連結），再到第 4 步。'));
    Inq.add(root, [
      topicLine, teacherNote,
      h('div.iq-form.two', null,
        Inq.field({ label: '我要研究的對象是誰（或什麼）？', value: s.target, max: 60, placeholder: '例如：住在重劃區的居民', hint: '寫清楚，之後才能檢查資料講的是不是同一群人。', oninput: function (v) { S().target = v; Inq.touch(); } }),
        Inq.field({ label: '我要研究的是哪個地方？', value: s.place, max: 60, placeholder: '例如：臺南市安南區', hint: '別的縣市的資料不一定能直接用。', oninput: function (v) { S().place = v; Inq.touch(); } }),
        Inq.field({ label: '題目裡有沒有大家不懂的詞？有的話先解釋', value: s.term, max: 200, cls: 'wide', hint: '大家都懂的詞（像「颱風」）不用解釋；只有特別的詞才要。可以不填。', oninput: function (v) { S().term = v; Inq.touch(); } })),
      h('h3', null, '把題目拆成幾個子題'),
      h('p.iq-p', null, '子題就是查資料的地圖。拆 3 到 4 個就好，四個人一組的話剛好一人一個。'),
      list,
      h('div.iq-row', null, Inq.btn('iq-btn', '再加一個子題', 'plus', function () {
        if (S().subs.length >= C.LIM.subs) { Inq.toast('子題最多 ' + C.LIM.subs + ' 個，太多會做不完。'); return; }
        S().subs.push(C.newSub()); Inq.touch(); Inq.renderAll(); var f = list.querySelectorAll('fieldset'); f[f.length - 1].querySelector('input').focus();
      })),
      h('details.iq-more', null, h('summary', null, '查不到資料怎麼辦？'),
        h('p', null, '研習裡分享過一個例子：有一組同學研究新住民媽媽怎麼適應臺灣的生活，一開始照「食、衣、住、行」分四個子題。查了以後發現，「衣」和「住」幾乎找不到適應上的困難，反而一直看到「分擔家裡的經濟」和「同鄉朋友互相陪伴」的資料。他們就把子題改成「食、行、經濟、心靈寄託」。'),
        h('p', null, '原來的子題查不到，不是失敗。回來改子題，並記下為什麼改，是專題探究裡很重要的一步。')),
      h('p.iq-next', null, h('a.iq-go', { href: '#s4', hidden: Inq.mode().steps.indexOf(4) < 0 }, '子題和猜想寫好了，到第 4 步找資料', Inq.icon('right')))
    ]);
  }

  /* 每一步只在自己的區塊有畫出來時才更新 */
  var stepFns = {};
  Inq.onChangeStep = function (n, fn) { stepFns[n] = fn; };
  Inq.onChange(function () { for (var n in stepFns) if (!document.getElementById('s' + n).hidden) stepFns[n](); });
  Inq.onRender(function () { stepFns = {}; step1(); step2(); step3(); });
})();
