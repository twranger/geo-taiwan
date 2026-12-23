/* inquiry.html 專題探究五步驟：第 5 步（和猜想比一比、結論、反方提問、研究限制、自己檢查、學習單匯出）。 */
(function () {
  'use strict';
  var Inq = window.Inq, C = Inq.C, D = Inq.D, h = Inq.h;
  function S() { return Inq.state; }

  /* 自評表：列是向度、欄是三個程度；最後一欄是系統從學生填的內容看到的事實，給學生對照。 */
  function evidence(id) {
    var s = S(), cov = C.coverage(s), u = s.srcs.filter(function (r) { return !r.todo; });
    if (id === 'r1') return s.topic.trim() ? '已檢查 ' + s.checks.length + ' / ' + D.PRINCIPLES.length + ' 個原則' : '還沒有改好的題目';
    if (id === 'r2') return s.subs.filter(function (x) { return x.title.trim(); }).length + ' 個子題，' + s.subs.filter(function (x) { return x.predict.trim(); }).length + ' 個寫了猜想';
    if (id === 'r3') { var ty = {}; u.forEach(function (r) { ty[r.type] = 1; }); return '共 ' + u.length + ' 筆、' + Object.keys(ty).length + ' 種來源；資料最少的子題有 ' + Math.min.apply(null, cov.map(function (c) { return c.n; })) + ' 筆'; }
    if (id === 'r4') return u.filter(function (r) { return r.stars && r.reason; }).length + ' 筆有星等和理由；' + s.kws.length + ' 次關鍵字紀錄';
    if (id === 'r5') return s.subs.filter(function (x) { return (s.cmp[x.id] || {}).r; }).length + ' / ' + s.subs.length + ' 個子題比過了';
    return (s.concl.trim() ? '結論寫了' : '結論還沒寫') + '；' + (s.limit.trim() ? '研究限制寫了' : '研究限制還沒寫');
  }
  function rubric(readOnly) {
    var s = S();
    return h('div.iq-tablewrap', null, h('table.iq-rubric', null,
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, '看哪裡'), D.LEVELS.map(function (l) { return h('th', { scope: 'col' }, l); }), h('th', { scope: 'col' }, '從我填的內容看到'))),
      h('tbody', null, D.RUBRIC.map(function (row) {
        return h('tr', null, h('th', { scope: 'row' }, row.t), row.d.map(function (txt, lv) {
          if (readOnly) return h('td' + (s.self[row.id] === lv ? '.on' : ''), null, (s.self[row.id] === lv ? '【我選這格】' : '') + txt);
          return h('td', { 'data-l': D.LEVELS[lv] }, h('label.iq-cell', null, h('input', { type: 'radio', name: 'rb-' + row.id, checked: s.self[row.id] === lv, 'aria-label': row.t + '：' + D.LEVELS[lv], onchange: function () { S().self[row.id] = lv; Inq.touch(); } }), h('span', null, txt)));
        }), h('td.ev', { 'data-l': '從我填的內容看到', 'data-ev': row.id }, evidence(row.id)));
      }))));
  }

  /* ---------- 學習單：畫面上的預覽與列印用同一份 ---------- */
  function sheet() {
    var s = S(), unit = D.UNITS.filter(function (u) { return u.id === s.unit; })[0];
    function name(list, id) { var x = list.filter(function (t) { return t.id === id; })[0]; return x ? x.n : ''; }
    function row(k, v) { return h('p', null, h('b', null, k + '：'), v || '（還沒寫）'); }
    return h('div.iq-sheet', null,
      h('h2', null, '專題探究學習單'),
      h('p.iq-sheet-who', null, '班級：' + (s.who.cls || '＿＿＿＿') + '　　組別或座號：' + (s.who.group || '＿＿＿＿') + '　　單元：' + unit.code + '〈' + unit.title + '〉'),
      h('h3', null, '題目'), row('我一開始的問題', s.q0), row('我為什麼好奇', s.why), row('改好的題目', s.topic),
      h('p', null, h('b', null, '檢查過的原則：'), s.checks.length + ' / ' + D.PRINCIPLES.length), s.target || s.place ? h('p', null, h('b', null, '研究的對象和地方：'), (s.target || '（沒寫）') + '；' + (s.place || '（沒寫）')) : null,
      s.term ? row('要先解釋的詞', s.term) : null,
      h('h3', null, '子題和查資料前的猜想'),
      h('ol', null, s.subs.map(function (x) { return h('li', null, h('b', null, x.title || '（還沒寫）'), x.owner ? '（負責：' + x.owner + '）' : '', h('br'), '猜想：' + (x.predict || '（還沒寫）')); })),
      s.kws.length ? [h('h3', null, '關鍵字紀錄'), h('ol', null, s.kws.map(function (k) { return h('li', null, k.kw + '　' + name(D.KW_RESULTS, k.res) + (k.note ? '。' + k.note : '')); }))] : null,
      h('h3', null, '資料'),
      s.subs.map(function (x, i) {
        var list = s.srcs.filter(function (r) { return r.sub === x.id && !r.todo; });
        return [h('h4', null, '子題 ' + (i + 1) + '：' + (x.title || '（還沒寫）') + '（' + list.length + ' 筆）'),
          list.map(function (r) {
            return h('div.iq-sheet-src', null, h('p', null, h('b', null, r.title), '　' + name(D.SOURCE_TYPES, r.type) + '　' + r.stars + ' 顆星' + (r.year ? '　' + r.year + ' 年' : '') + (r.pub ? '　' + r.pub : '')),
              r.url ? h('p.url', null, r.url) : null, r.reason ? h('p', null, '星等的理由：' + r.reason) : null, r.ask ? h('p', null, r.ask) : null,
              h('ol', null, r.notes.map(function (n) { return h('li', null, n); })), r.shot ? h('p', null, '截圖或照片：' + r.shot) : null);
          })];
      }),
      h('h3', null, '和猜想比一比'),
      h('ol', null, s.subs.map(function (x) { var c = s.cmp[x.id] || {}; return h('li', null, (name(D.CMP, c.r) || '（還沒比）') + (c.t ? '。' + c.t : '')); })),
      h('h3', null, '結論'), h('p', null, s.concl || '（還沒寫）'),
      h('h3', null, '研究限制'), h('p', null, s.limit || '（還沒寫）'),
      s.chatTopic.length || s.chatChal.length ? [h('h3', null, '提問紀錄'), [['教練', s.chatTopic], ['反方', s.chatChal]].map(function (p) {
        return p[1].length ? h('ul', null, p[1].map(function (t) { return h('li', null, h('b', null, (t.r === 'me' ? '我' : p[0]) + '：'), t.t); })) : null; })] : null,
      h('h3', null, '自己檢查'), rubric(true),
      h('p.iq-sheet-foot', null, '這張檢查表是依專題探究研習筆記的重點整理的，不是競賽的正式評分表。老師的話：'),
      h('div.iq-sheet-box'));
  }
  function printSheet() { var box = document.getElementById('iqPrint'); Inq.add(Inq.clear(box), sheet()); window.print(); }
  function download() {
    var text = C.sheetText(S(), D), name = '專題探究學習單' + (S().who.group ? '-' + S().who.group.replace(/[^\w\u4e00-\u9fff]/g, '') : '') + '.txt';
    try {
      var url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' })), a = h('a', { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000); Inq.toast('已下載文字檔');
    } catch (e) { Inq.toast('這台裝置不能下載，請改用「複製文字」或「列印」。'); }
  }
  function copy() {
    var text = C.sheetText(S(), D);
    function fallback() { var ta = h('textarea', { 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;opacity:0' }); ta.value = text; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); Inq.toast(ok ? '已複製學習單的文字' : '這台裝置不能自動複製，請改用下載或列印。'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { Inq.toast('已複製學習單的文字'); }, fallback); else fallback();
  }

  function step5() {
    var root = Inq.clear(document.getElementById('b5')), cmpBox = h('div.iq-cmps'), hints = h('div', { 'aria-live': 'polite' }), chat = h('div'), rub = h('div'), pre = h('div.iq-preview');
    function drawCmp() {
      Inq.clear(cmpBox);
      S().subs.forEach(function (x, i) {
        var c = S().cmp[x.id] || (S().cmp[x.id] = { r: '', t: '' });
        cmpBox.appendChild(h('div.iq-cmp', null, h('h4', null, '子題 ' + (i + 1) + (x.title ? '：' + x.title : '')),
          h('p.iq-quote', null, '我原來猜：' + (x.predict.trim() || '（第 3 步沒有寫猜想）')),
          Inq.radios({ label: '查完資料以後', value: c.r, options: D.CMP, onchange: function (v) { c.r = v; Inq.touch(); } }),
          Inq.field({ label: '是哪一筆資料讓我這樣說？', value: c.t, rows: 2, max: 600, oninput: function (v) { c.t = v; Inq.touch(); } })));
      });
    }
    var hintKey = null;
    function drawHints() {
      var list = C.limitHints(S(), D), k = list.join('|');
      if (k !== hintKey) {
        hintKey = k; Inq.clear(hints);
        if (list.length) Inq.add(hints, [h('p.iq-hint', null, '從你的資料看到這幾件事，可以參考著寫（要用自己的話）：'), h('ul.iq-limits', null, list.map(function (m) { return h('li', null, m); }))]);
        else hints.appendChild(h('p.iq-hint', null, '想一想：我的結論換一個地方、換一群人、少了某個條件，還會一樣嗎？'));
      }
      rub.querySelectorAll('[data-ev]').forEach(function (td) { var t = evidence(td.dataset.ev); if (td.textContent !== t) td.textContent = t; });
    }
    var key = '';
    function subKey() { return S().subs.map(function (x) { return x.id + x.title + x.predict; }).join('|'); }
    Inq.onChangeStep(5, function () { var k = subKey(); if (k !== key) { key = k; drawCmp(); } drawHints(); if (pre.firstChild) Inq.clear(pre); });
    Inq.add(root, [
      h('h3.first', null, '和原來的猜想比一比'), cmpBox,
      h('h3', null, '我的結論'),
      h('div.iq-form', null, Inq.field({ label: '把各個子題查到的連起來，回答我的題目', value: S().concl, rows: 5, max: 1200, hint: '每一句都要找得到資料支持。還沒有答案的地方，可以老實寫「目前還不知道」。', oninput: function (v) { S().concl = v; Inq.touch(); } })),
      h('h3', null, '反方提問'), chat,
      h('h3', null, '研究限制'),
      h('p.iq-p', null, '研究限制就是：我的結論在什麼情況下才成立。寫出來不是扣分，是誠實。'),
      hints,
      h('div.iq-form', null, Inq.field({ label: '我的研究限制', value: S().limit, rows: 4, max: 1200, placeholder: '例如：我的資料都是臺南的，別的縣市不一定一樣。', oninput: function (v) { S().limit = v; Inq.touch(); } })),
      h('h3', null, '自己檢查'),
      h('p.iq-p', null, '每一列選一格最像自己現在的樣子。最右邊是從你填的內容看到的，可以對照。'),
      rub,
      h('p.iq-hint', null, '這張表是依專題探究研習筆記的重點整理的，不是競賽的正式評分表。'),
      h('h3', null, '把學習單帶走'),
      h('div.iq-row', null, Inq.btn('iq-btn primary', '列印學習單（也可以存成 PDF）', 'print', printSheet), Inq.btn('iq-btn', '下載文字檔', 'down', download), Inq.btn('iq-btn', '複製文字', 'copy', copy),
        Inq.btn('iq-btn', '先看學習單長什麼樣子', null, function () { if (pre.firstChild) Inq.clear(pre); else { Inq.add(pre, sheet()); pre.scrollIntoView({ block: 'nearest' }); } })),
      pre
    ]);
    rub.appendChild(rubric(false)); key = subKey(); drawCmp(); drawHints(); Inq.chat('challenge', chat);
  }
  Inq.onRender(step5);
  window.addEventListener('afterprint', function () { Inq.clear(document.getElementById('iqPrint')); });
})();
