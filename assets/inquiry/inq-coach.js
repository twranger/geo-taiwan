/* inquiry.html 專題探究五步驟：提問對話（第 2 步「教練提問」、第 5 步「反方提問」共用）。
   預設用 inq-core.js 的內建提問，一次問一題，不需要網路。
   只有在「給老師」那一段輸入了課堂通行碼，才會把這一步的內容送到 /api/coach；
   連不上、還沒啟用、通行碼不對，都自動改回內建提問，學生不會看到錯誤畫面。 */
(function () {
  'use strict';
  var Inq = window.Inq, C = Inq.C, D = Inq.D, h = Inq.h;
  var ENDPOINT = (document.querySelector('meta[name="inq-coach"]') || {}).content || '/api/coach';
  var KINDS = {
    topic: { key: 'chatTopic', who: '教練', start: '請教練問我一題', empty: '教練不會幫你出題目，只會問你問題，讓你自己把題目想清楚。', end: '問完了。把剛剛想到的，改進上面「改好的題目」。' },
    challenge: { key: 'chatChal', who: '反方', start: '請反方對我的結論提問', empty: '反方會專門找結論裡站不穩的地方。被問倒不丟臉，找到漏洞正好寫進研究限制。', end: '問完了。把回答裡提到的條件，寫進下面的「研究限制」。' }
  };
  var aiOff = false; /* 這次開頁面期間，API 回報沒啟用或通行碼不對，就不再試 */

  function payload(kind) {
    var s = Inq.state, unit = D.UNITS.filter(function (u) { return u.id === s.unit; })[0];
    var p = { initialQuestion: s.q0, refinedTopic: s.topic, target: s.target, place: s.place, subtopics: s.subs.map(function (x) { return { title: x.title, prediction: x.predict }; }) };
    if (kind === 'challenge') {
      p.sources = s.srcs.filter(function (r) { return !r.todo; }).map(function (r) {
        return { subtopic: Inq.subName(r.sub), title: r.title, type: (D.SOURCE_TYPES.filter(function (t) { return t.id === r.type; })[0] || {}).n, stars: r.stars, who: r.who, where: r.where, notes: r.notes };
      });
      p.conclusion = s.concl; p.researchLimitation = s.limit;
    }
    return { pin: s.pin, mode: kind, unit: unit.code + '〈' + unit.title + '〉', payload: p, turns: s[KINDS[kind].key].map(function (t) { return { role: t.r === 'me' ? 'student' : 'coach', text: t.t }; }) };
  }
  /* 回傳 Promise<{t, ai:true} | null>；null 表示改用內建提問。 */
  function askAI(kind) {
    if (!Inq.state.pin || aiOff || !window.fetch) return Promise.resolve(null);
    var ctl = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload(kind)), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (r) {
        clearTimeout(timer);
        if (r.j && r.j.ok && typeof r.j.reply === 'string' && r.j.reply.trim()) return { t: C.str(r.j.reply, 600), ai: true };
        if (r.j && (r.j.code === 'not_enabled' || r.j.code === 'bad_pin')) { aiOff = true; return { fallback: r.j.code }; }
        return null;
      }).catch(function () { clearTimeout(timer); return null; });
  }

  function mount(kind, box) {
    var K = KINDS[kind], list = h('ol.iq-chat', { 'aria-label': K.who + '提問的紀錄' }), status = h('p.iq-chat-status', { role: 'status' }), form = h('div.iq-chat-form');
    var busy = false, notice = '';
    function turns() { return Inq.state[K.key]; }
    function draw() {
      Inq.clear(list);
      turns().forEach(function (t) { list.appendChild(h('li.' + (t.r === 'me' ? 'me' : 'coach'), null, h('b', null, t.r === 'me' ? '我' : K.who + (t.ai ? '（AI）' : '')), h('p', null, t.t))); });
      list.hidden = !turns().length;
      var last = turns()[turns().length - 1], waiting = last && last.r === 'coach' && !last.end;
      Inq.clear(form);
      if (busy) { status.textContent = K.who + '在想問題……'; return; }
      status.textContent = notice;
      if (!turns().length) { Inq.add(form, [h('p.iq-hint', null, K.empty), Inq.btn('iq-btn', K.start, 'chat', next)]); return; }
      if (waiting) {
        var f = Inq.field({ label: '我的回答', rows: 3, max: 300, hint: '用自己的話寫。' });
        Inq.add(form, [f, h('div.iq-row', null, Inq.btn('iq-btn', '送出回答', 'right', function () {
          var v = f.input.value.trim(); if (!v) { f.input.focus(); status.textContent = '先寫下你的回答。'; return; }
          turns().push({ r: 'me', t: C.str(v, 300) }); Inq.touch(); next();
        }), Inq.confirmBtn('iq-btn quiet', '重新開始提問', 'redo', '確定要清掉這段紀錄？再按一次', restart))]);
      } else Inq.add(form, Inq.confirmBtn('iq-btn quiet', '重新開始提問', 'redo', '確定要清掉這段紀錄？再按一次', restart));
    }
    function restart() { Inq.state[K.key] = []; notice = ''; Inq.touch(); draw(); }
    function push(t) { turns().push(t); Inq.touch(); draw(); var f = form.querySelector('textarea'); if (f) f.focus(); }
    function rule() { var n = C.nextCoachTurn(kind, Inq.state, turns(), D); push(n ? { r: 'coach', t: n.t, nudge: !!n.nudge } : { r: 'coach', t: K.end, nudge: true, end: true }); }
    function next() {
      var aiTurns = turns().filter(function (t) { return t.ai; }).length;
      if (!Inq.state.pin || aiOff || aiTurns >= 6) { if (aiTurns >= 6 && !turns().some(function (t) { return t.end; })) return push({ r: 'coach', t: K.end, nudge: true, end: true }); return rule(); }
      busy = true; draw();
      askAI(kind).then(function (r) {
        busy = false;
        if (r && r.t) { notice = ''; return push(r); }
        notice = r && r.fallback === 'bad_pin' ? '通行碼不對，先用內建的提問。通行碼請問老師。' : '現在用的是內建的提問。';
        rule();
      });
    }
    Inq.add(Inq.clear(box), [list, status, form]); draw();
  }
  Inq.chat = mount;
})();
