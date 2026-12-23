/* inquiry.html 專題探究五步驟：第 4 步（找資料、判斷資料）。
   新增資料的表單照「相關 → 可信 → 不同來源 → 不同看法」四關的順序，前一關沒過，後面先鎖住。
   另有：縮網址擋下、每個子題幾筆的進度、對象與地方是否一致、數字題要有數字資料、關鍵字紀錄。 */
(function () {
  'use strict';
  var Inq = window.Inq, C = Inq.C, D = Inq.D, h = Inq.h;
  function S() { return Inq.state; }
  function typeOf(id) { return D.SOURCE_TYPES.filter(function (t) { return t.id === id; })[0] || D.SOURCE_TYPES[0]; }
  function nameOf(list, id) { var x = list.filter(function (t) { return t.id === id; })[0]; return x ? x.n : ''; }
  var draft = null, editing = '';
  function blank() { return { id: '', sub: (S().subs[0] || {}).id, title: '', url: '', type: 'gov', rel: '', pub: '', year: '', stars: 0, reason: '', who: '', where: '', hasData: false, stance: '', ask: '', shot: '', notes: ['', ''] }; }

  /* ---------- 新增／修改一筆資料的表單 ---------- */
  function buildForm(box, onSaved) {
    Inq.clear(box);
    if (!draft) draft = blank();
    var d = draft, t = typeOf(d.type), subs = S().subs.map(function (s, i) { return { id: s.id, n: '子題 ' + (i + 1) + (s.title ? '：' + s.title : '') }; });
    var urlMsg = h('div', { 'aria-live': 'polite' }), g1msg = h('div', { 'aria-live': 'polite' }), g3msg = h('div', { 'aria-live': 'polite' }), g4msg = h('div', { 'aria-live': 'polite' }), err = h('div.iq-errs', { role: 'alert' });
    var starLabel = h('span.iq-starlabel'), starBox = h('div.iq-stars', { role: 'radiogroup', 'aria-label': '可信度，1 到 5 顆星' });
    function drawStars() {
      Inq.clear(starBox);
      for (var n = 1; n <= 5; n++) (function (n) {
        var b = h('button', { type: 'button', role: 'radio', 'aria-checked': d.stars === n ? 'true' : 'false', 'aria-label': n + ' 顆星', tabindex: (d.stars || 1) === n ? '0' : '-1',
          onclick: function () { d.stars = n; drawStars(); sync(); starBox.querySelector('[aria-checked="true"]').focus(); },
          onkeydown: function (e) { var k = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (!k) return; e.preventDefault(); d.stars = Math.min(5, Math.max(1, (d.stars || 0) + k)); drawStars(); sync(); starBox.querySelector('[aria-checked="true"]').focus(); } },
        Inq.icon(n <= d.stars ? 'starOn' : 'star'));
        starBox.appendChild(b);
      })(n);
      starLabel.textContent = d.stars ? d.stars + ' 顆星' : '還沒評';
    }
    var notesBox = h('div.iq-bullets');
    function drawNotes() {
      Inq.clear(notesBox);
      d.notes.forEach(function (n, i) {
        var warn = h('p.iq-hint.warn', { hidden: n.length <= 60 }, '這一條很長，像是整段貼上的。用自己的話縮短。');
        notesBox.appendChild(h('div.iq-bullet', null, Inq.field({ label: '重點 ' + (i + 1), value: n, max: 200, oninput: function (v) { d.notes[i] = v; warn.hidden = v.length <= 60; } }), warn));
      });
    }
    var f2 = h('fieldset.iq-gate'), f3 = h('fieldset.iq-gate'), f4 = h('fieldset.iq-gate'), f5 = h('fieldset.iq-gate');
    var lock2 = h('p.iq-lock'), lock3 = h('p.iq-lock'), urlField, pubField;

    function sync() {
      /* 網址 */
      var u = C.checkUrl(d.url); Inq.clear(urlMsg);
      if (u.state === 'short' || u.state === 'bad') urlMsg.appendChild(Inq.note('stop', u.state === 'short' ? '請換成完整的網址' : '網址怪怪的', u.msg));
      else if (u.state === 'ok' && u.hint) urlMsg.appendChild(Inq.note('info', '從網址看起來', '這是' + u.hint + '。'));
      /* 第 1 關 */
      Inq.clear(g1msg);
      if (d.rel === 'no') g1msg.appendChild(Inq.note('stop', '這一筆先不用', '不相關的資料，再可信也幫不上忙。換一筆，或想想它是不是比較適合別的子題。'));
      var open2 = d.rel === 'yes' || d.rel === 'part', open3 = open2 && d.stars > 0 && d.reason.trim().length > 0;
      f2.disabled = !open2; f3.disabled = f4.disabled = f5.disabled = !open3;
      lock2.hidden = open2; lock3.hidden = open3 || !open2;
      /* 第 3、4 關的自動提醒：拿現在填的內容去和這個子題已有的資料比 */
      var probe = C.sanitize({ subs: S().subs, srcs: [Object.assign({}, d, { id: d.id || 'probe', title: d.title || '（這一筆）', rel: d.rel === 'part' ? 'part' : 'yes', stance: d.stance || 'mid' })] }, D).srcs[0];
      var flags = probe ? C.sourceFlags(S(), probe, D) : [], others = S().srcs.filter(function (r) { return r.sub === d.sub && r.id !== d.id && !r.todo; });
      Inq.clear(g3msg); Inq.clear(g4msg);
      if (open3) {
        var f3s = flags.filter(function (f) { return f.step === 3 || f.step === 5; });
        if (!others.length) g3msg.appendChild(Inq.note('info', '', '這是這個子題的第 1 筆資料。下一筆記得找別的單位寫的。'));
        else if (!f3s.some(function (f) { return f.step === 3; })) g3msg.appendChild(Inq.note('ok', '', '和這個子題已有的 ' + others.length + ' 筆資料來自不同地方。'));
        f3s.forEach(function (f) { g3msg.appendChild(Inq.note('warn', '', f.m)); });
        if (d.stance) flags.filter(function (f) { return f.step === 4; }).forEach(function (f) { g4msg.appendChild(Inq.note('warn', '', f.m)); });
      }
    }
    function rebuildTypeParts() { buildForm(box, onSaved); box.querySelectorAll('select')[1].focus(); }

    urlField = Inq.field({ label: t.noUrl ? '網址（沒有就不用填）' : '完整的網址', value: d.url, max: 500, type: 'url', inputmode: 'url', placeholder: 'https://', hint: '從瀏覽器最上面的網址列整段複製。不要用縮網址。', oninput: function (v) { d.url = v; sync(); } });
    pubField = Inq.field({ label: t.id === 'talk' ? '受訪的人是什麼身分？' : t.id === 'obs' ? '是誰量的、誰觀察的？' : '是哪個單位或誰寫的？', value: d.pub, max: 60, hint: t.id === 'talk' ? '寫身分就好（例如：在魚塭工作 20 年的長輩），不要寫名字。' : null, oninput: function (v) { d.pub = v; sync(); } });

    Inq.add(f2, [h('legend', null, '第 2 關　可以相信嗎？'), lock2,
      h('div.iq-form.two', null, pubField,
        Inq.field({ label: '這是哪一年的資料？', value: d.year, max: 12, placeholder: '例如 2024', inputmode: 'numeric', oninput: function (v) { d.year = v; } })),
      h('div.iq-f', null, h('span.iq-lab', null, '我給它幾顆星？'), h('div.iq-starrow', null, starBox, starLabel)),
      Inq.field({ label: '為什麼給這個星等？', value: d.reason, max: 200, hint: '要有理由。「它是電視台」不算理由；看的是誰寫的、有沒有證據、是不是最近的。', oninput: function (v) { d.reason = v; sync(); } })]);
    Inq.add(f3, [h('legend', null, '第 3 關　和別的資料來自不同地方嗎？'), lock3, g3msg,
      h('div.iq-form.two', null,
        Inq.field({ label: '這筆資料講的是誰（或什麼）？', value: d.who, max: 60, hint: S().target ? '你要研究的是「' + S().target + '」。' : '第 3 步還沒寫研究對象。', oninput: function (v) { d.who = v; sync(); } }),
        Inq.field({ label: '講的是哪個地方？', value: d.where, max: 60, hint: S().place ? '你要研究的是「' + S().place + '」。' : '第 3 步還沒寫研究的地方。', oninput: function (v) { d.where = v; sync(); } })),
      h('label.iq-check', null, h('input', { type: 'checkbox', checked: d.hasData, onchange: function (e) { d.hasData = e.target.checked; } }), h('span', null, '這筆資料裡有統計數字或量出來的結果'))]);
    Inq.add(f4, [h('legend', null, '第 4 關　它站在哪一邊？'),
      Inq.radios({ label: '這筆資料的看法', value: d.stance, options: D.STANCES, onchange: function (v) { d.stance = v; sync(); } }), g4msg]);
    Inq.add(f5, [h('legend', null, '用自己的話寫重點'),
      t.ev ? Inq.field({ label: t.ask, value: d.ask, max: 200, oninput: function (v) { d.ask = v; } }) : null,
      h('p.iq-hint', null, t.ev ? t.seen + ' 一條寫一件事。' : '一條寫一件事，不要整段複製貼上。'), notesBox,
      h('div.iq-row', null, Inq.btn('iq-btn small', '再加一條重點', 'plus', function () { if (d.notes.length < C.LIM.notes) { d.notes.push(''); drawNotes(); var a = notesBox.querySelectorAll('input'); a[a.length - 1].focus(); } })),
      t.ev ? Inq.field({ label: '截圖或照片的檔名', value: d.shot, max: 60, hint: '把畫面截圖存起來，這裡只記檔名（圖片不會上傳）。報告時配上圖，比只有文字更有說服力。', oninput: function (v) { d.shot = v; } }) : null]);

    function save() {
      var errs = [], first = null, u = C.checkUrl(d.url);
      function bad(msg, el) { errs.push(msg); if (!first) first = el; }
      if (!d.title.trim()) bad('還沒寫資料的標題。', titleField.input);
      if (u.state === 'short' || u.state === 'bad') bad(u.state === 'short' ? '網址是縮網址，請換成完整的網址。' : '網址不完整。', urlField.input);
      if (u.state === 'empty' && !t.noUrl && !t.ev) bad('這種來源要有網址。', urlField.input);
      if (!d.rel) bad('第 1 關還沒選。', box.querySelector('input[type=radio]'));
      else if (d.rel === 'no') bad('這筆資料和子題不相關，不用存。', box.querySelector('input[type=radio]'));
      else {
        if (!d.stars) bad('第 2 關還沒評星等。', starBox.querySelector('button'));
        if (!d.reason.trim()) bad('第 2 關還沒寫星等的理由。', f2.querySelectorAll('input')[2]);
        if (d.stars && d.reason.trim()) {
          if (!d.stance) bad('第 4 關還沒選。', f4.querySelector('input'));
          if (!d.notes.some(function (n) { return n.trim(); })) bad('至少要寫一條重點。', notesBox.querySelector('input'));
        }
      }
      Inq.clear(err);
      if (errs.length) { err.appendChild(Inq.note('stop', '還不能存', errs.join(' '))); if (first) first.focus(); return; }
      var st = S(), rec = Object.assign({}, d, { id: d.id || C.uid('r'), todo: false, notes: d.notes.map(function (n) { return n.trim(); }).filter(Boolean) });
      var i = st.srcs.map(function (r) { return r.id; }).indexOf(rec.id);
      if (i >= 0) st.srcs[i] = rec; else st.srcs.push(rec);
      Inq.state.srcs = C.sanitize(st, D).srcs;
      draft = null; editing = ''; Inq.touch(); Inq.toast('已存好這筆資料'); onSaved();
    }
    var titleField = Inq.field({ label: '資料的標題', value: d.title, max: 200, cls: 'wide', oninput: function (v) { d.title = v; } });
    Inq.add(box, [
      h('h3', null, editing ? '修改這筆資料' : '新增一筆資料'),
      h('div.iq-form.two', null,
        Inq.select({ label: '這筆資料要回答哪個子題？', value: d.sub, options: subs, onchange: function (v) { d.sub = v; sync(); } }),
        Inq.select({ label: '這是哪一種來源？', value: d.type, options: D.SOURCE_TYPES, onchange: function (v) { d.type = v; rebuildTypeParts(); } }),
        titleField, h('div.wide', null, urlField, urlMsg)),
      h('fieldset.iq-gate', null, h('legend', null, '第 1 關　和子題有關嗎？'),
        Inq.radios({ label: '這筆資料能回答這個子題嗎？', value: d.rel, options: [{ id: 'yes', n: '能' }, { id: 'part', n: '只能回答一部分' }, { id: 'no', n: '不能' }], onchange: function (v) { d.rel = v; sync(); } }), g1msg),
      f2, f3, f4, f5, err,
      h('div.iq-row', null, Inq.btn('iq-btn primary', editing ? '存好修改' : '存下這筆資料', 'check', save),
        editing ? Inq.btn('iq-btn', '不改了', null, function () { draft = null; editing = ''; onSaved(); }) : null)
    ]);
    lock2.appendChild(Inq.icon('lock')); lock2.appendChild(document.createTextNode('先過第 1 關，這裡才會打開。'));
    lock3.appendChild(Inq.icon('lock')); lock3.appendChild(document.createTextNode('先評星等、寫理由，後面幾關才會打開。'));
    drawStars(); drawNotes(); sync();
  }

  /* ---------- 已經有的資料（依子題）＋進度＋關鍵字紀錄 ---------- */
  function buildList(box, formBox, redraw) {
    Inq.clear(box);
    var st = S(), cov = C.coverage(st), fit = C.fitFlags(st, D), defs = C.defFlags(st);
    st.subs.forEach(function (sub, i) {
      var c = cov[i], list = st.srcs.filter(function (r) { return r.sub === sub.id; });
      var sec = h('section.iq-subsec', { 'aria-label': '子題 ' + (i + 1) },
        h('div.iq-subhead', null, h('h4', null, '子題 ' + (i + 1) + (sub.title ? '：' + sub.title : '（還沒寫）')),
          h('div.iq-meter.l' + c.level + '.n' + Math.min(c.n, 3), { role: 'img', 'aria-label': '已有 ' + c.n + ' 筆，' + c.label }, h('i'), h('i'), h('i'), h('span', null, c.n + ' 筆　' + c.label))));
      fit.concat(defs).filter(function (f) { return f.sub === sub.id; }).forEach(function (f) { sec.appendChild(Inq.note('warn', '', f.m)); });
      if (!list.length) sec.appendChild(h('p.iq-empty', null, '這個子題還沒有資料。至少要 2 筆才能互相對照，3 筆更好。'));
      list.forEach(function (r) {
        var u = C.httpUrl(r.url), flags = r.todo ? [] : C.sourceFlags(st, r, D);
        sec.appendChild(h('article.iq-src' + (r.todo ? '.todo' : ''), null,
          h('h5', null, r.title),
          r.todo ? h('p.iq-meta', null, '老師給的資料，還沒讀。打開來讀，再回來填。')
            : h('p.iq-meta', null, nameOf(D.SOURCE_TYPES, r.type) + '　' + r.stars + ' 顆星' + (r.year ? '　' + r.year + ' 年' : '') + (r.pub ? '　' + r.pub : '') + '　' + nameOf(D.STANCES, r.stance)),
          u ? h('p.iq-url', null, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, r.url)) : r.url ? h('p.iq-url', null, r.url) : null,
          r.reason ? h('p.iq-why', null, '星等的理由：' + r.reason) : null,
          r.ask ? h('p.iq-why', null, r.ask) : null,
          r.notes.length ? h('ol.iq-notes', null, r.notes.map(function (n) { return h('li', null, n); })) : null,
          r.shot ? h('p.iq-why', null, '截圖或照片：' + r.shot) : null,
          flags.map(function (f) { return Inq.note('warn', '', f.m); }),
          h('div.iq-row', null, Inq.btn('iq-btn small', r.todo ? '讀完了，來填這一筆' : '修改', 'edit', function () {
            draft = Object.assign(blank(), r, { rel: r.todo ? '' : r.rel, stance: r.todo ? '' : r.stance, notes: r.notes.length ? r.notes.slice() : ['', ''] }); editing = r.id;
            buildForm(formBox, redraw); formBox.scrollIntoView({ block: 'start' }); formBox.querySelector('select').focus({ preventScroll: true });
          }), Inq.confirmBtn('iq-btn quiet small', '刪掉', 'trash', '確定刪掉？再按一次', function () { S().srcs = S().srcs.filter(function (x) { return x.id !== r.id; }); if (editing === r.id) { draft = null; editing = ''; } Inq.touch(); redraw(); }))));
      });
      sec.appendChild(kwBlock(sub, redraw));
      box.appendChild(sec);
    });
  }
  function kwBlock(sub, redraw) {
    var list = S().kws.filter(function (k) { return k.sub === sub.id; }), nk = { kw: '', res: 'many', note: '' };
    var kwF = Inq.field({ label: '我打的關鍵字', max: 60, placeholder: '用空格分開', oninput: function (v) { nk.kw = v; } });
    return h('details.iq-kw', { open: list.length ? true : null }, h('summary', null, '關鍵字紀錄（' + list.length + ' 次）'),
      h('p.iq-hint', null, '每換一次關鍵字就記一筆：打了什麼、結果怎樣、下次怎麼改。看得出自己越搜越準。'),
      list.length ? h('ol.iq-kwlist', null, list.map(function (k) {
        return h('li', null, h('b', null, k.kw), h('span', null, nameOf(D.KW_RESULTS, k.res) + (k.note ? '。' + k.note : '')),
          Inq.btn('iq-btn quiet small', '刪掉', 'trash', function () { S().kws = S().kws.filter(function (x) { return x.id !== k.id; }); Inq.touch(); redraw(); }, { 'aria-label': '刪掉關鍵字「' + k.kw + '」' }));
      })) : null,
      h('div.iq-form.two', null, kwF,
        Inq.select({ label: '結果怎麼樣？', value: nk.res, options: D.KW_RESULTS, onchange: function (v) { nk.res = v; } }),
        Inq.field({ label: '下次我要怎麼改？', max: 200, cls: 'wide', placeholder: '例如：加上地名、換一個說法', oninput: function (v) { nk.note = v; } })),
      h('div.iq-row', null, Inq.btn('iq-btn small', '記下這次搜尋', 'plus', function () {
        if (!nk.kw.trim()) { kwF.input.focus(); return; }
        if (S().kws.length >= C.LIM.kws) { Inq.toast('關鍵字紀錄已經很多了。'); return; }
        S().kws.push({ id: C.uid('k'), sub: sub.id, kw: nk.kw.trim(), res: nk.res, note: nk.note.trim() }); Inq.touch(); redraw();
      })));
  }

  function step4() {
    var root = Inq.clear(document.getElementById('b4')), formBox = h('div.iq-panel#iqSrcForm'), listBox = h('div#iqSrcList'), sum = h('p.iq-sum', { 'aria-live': 'polite' });
    function drawSum() {
      var cov = C.coverage(S()), ok = cov.filter(function (c) { return c.n >= 2; }).length, t = cov.length + ' 個子題裡，' + ok + ' 個已經有 2 筆以上的資料。';
      if (sum.textContent !== t) sum.textContent = t;
    }
    function redraw() { if (S().subs.every(function (s) { return s.id !== (draft || {}).sub; })) draft = null; buildForm(formBox, redraw); buildList(listBox, formBox, redraw); drawSum(); }
    var key = '';
    function subKey() { var st = S(); return st.target + '|' + st.place + '|' + st.subs.map(function (x) { return x.id + x.title; }).join('|'); }
    /* 第 3 步改了子題、對象或地方，這裡的清單和提醒要跟著換（表單裡打到一半的內容留在 draft，不會不見） */
    Inq.onChangeStep(4, function () { var k = subKey(); if (k !== key) { key = k; redraw(); } else drawSum(); });
    Inq.add(root, [
      h('ol.iq-order', null,
        h('li', null, h('b', null, '有關嗎'), h('span', null, '不能回答子題，就不用往下看。')),
        h('li', null, h('b', null, '可信嗎'), h('span', null, '看是誰寫的、哪一年、有沒有證據。')),
        h('li', null, h('b', null, '來源不同嗎'), h('span', null, '不要全部來自同一個網站或同一種人。')),
        h('li', null, h('b', null, '看法不同嗎'), h('span', null, '支持和反對的理由都要看。'))),
      h('p.iq-p', null, '這四關有先後順序，不能倒過來。除了網站和書，地圖上的圖層、新舊地圖比一比、自己量和觀察，也都是資料，而且常常比文字更有說服力。'),
      sum, formBox,
      h('h3', null, '已經有的資料'), listBox,
      h('p.iq-next', null, h('a.iq-go', { href: '#s5' }, '每個子題都有 2 筆以上了，到第 5 步寫結論', Inq.icon('right')))
    ]);
    key = subKey(); redraw();
  }
  Inq.onRender(function () { draft = null; editing = ''; step4(); });
})();
