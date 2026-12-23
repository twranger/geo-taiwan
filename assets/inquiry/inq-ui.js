/* inquiry.html 專題探究五步驟：共用工具（畫面元件、存檔、步驟列、老師連結、列印）。
   學生打的字一律用 textContent 放進畫面，不經過 innerHTML；innerHTML 只用在這個檔裡寫死的 SVG 圖示。
   資料只存在這台裝置的 localStorage（KEY），不上傳。 */
(function () {
  'use strict';
  var C = window.InqCore, D = window.InqData, KEY = 'hhl-inquiry-v1';
  var P = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    check: '<path d="M3 8.5l3.2 3.2L13 5" ' + P + '/>', plus: '<path d="M8 3v10M3 8h10" ' + P + '/>',
    trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" ' + P + '/>', edit: '<path d="M3 13l.6-2.8L10.8 3l2.2 2.2-7.2 7.2z" ' + P + '/>',
    out: '<path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5" ' + P + '/>', print: '<path d="M4.5 6V2.5h7V6M4.5 11.5H3V6.5h10v5h-1.5M4.5 9.5h7v4h-7z" ' + P + '/>',
    down: '<path d="M8 2.5v8M4.8 7.5L8 10.7l3.2-3.2M3 13.5h10" ' + P + '/>', copy: '<path d="M5.5 5.5V3h7.5v7.5h-2.5M3 5.5h7.5V13H3z" ' + P + '/>',
    warn: '<path d="M8 2.5l6 10.5H2zM8 6.5v3M8 11.4v.1" ' + P + '/>', info: '<circle cx="8" cy="8" r="5.5" ' + P + '/><path d="M8 7.3v3.4M8 5.2v.1" ' + P + '/>',
    stop: '<circle cx="8" cy="8" r="5.5" ' + P + '/><path d="M5 8h6" ' + P + '/>', chat: '<path d="M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z" ' + P + '/>',
    star: '<path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4L2.2 6.5l4-.6z" ' + P + '/>',
    starOn: '<path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4L2.2 6.5l4-.6z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    lock: '<path d="M4 7.5h8V13H4zM5.8 7.5V5.6a2.2 2.2 0 014.4 0v1.9" ' + P + '/>', right: '<path d="M6 3.5L10.5 8 6 12.5" ' + P + '/>',
    redo: '<path d="M3.2 8a4.8 4.8 0 108.3-3.3M11.8 2v3h-3" ' + P + '/>'
  };
  function icon(name) { var s = document.createElement('span'); s.className = 'iq-ic'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 16 16">' + ICONS[name] + '</svg>'; return s; }

  /* h('div.cls#id', {attr}, child, child…)：child 是字串就當純文字。 */
  function h(sel, attrs) {
    var m = sel.split(/(?=[.#])/), el = document.createElement(m[0] || 'div'), i, k;
    for (i = 1; i < m.length; i++) { if (m[i][0] === '.') el.classList.add(m[i].slice(1)); else el.id = m[i].slice(1); }
    if (attrs) for (k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v; else if (k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(el, x); }); else el.appendChild(c.nodeType ? c : document.createTextNode(String(c))); }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function btn(cls, label, ic, onclick, attrs) { var a = { type: 'button', onclick: onclick }, k; for (k in attrs || {}) a[k] = attrs[k]; return h('button.' + cls.split(' ').join('.'), a, ic ? icon(ic) : null, h('span', null, label)); }
  var fid = 0;
  /* 有標籤的輸入框。o: {label, hint, value, max, rows(多行), placeholder, oninput(value), type, list} */
  function field(o) {
    fid += 1; var id = 'iqf' + fid, inp;
    var a = { id: id, maxlength: o.max || 200, placeholder: o.placeholder, autocomplete: 'off', value: o.value || '', 'aria-describedby': o.hint ? id + 'h' : null,
      oninput: function () { if (o.oninput) o.oninput(inp.value); } };
    if (o.rows) { a.rows = o.rows; inp = h('textarea', a); } else { a.type = o.type || 'text'; if (o.inputmode) a.inputmode = o.inputmode; inp = h('input', a); }
    var wrap = h('div.iq-f' + (o.cls ? '.' + o.cls : ''), null, h('label', { for: id }, o.label), o.hint ? h('p.iq-hint', { id: id + 'h' }, o.hint) : null, inp);
    wrap.input = inp; return wrap;
  }
  function select(o) {
    fid += 1; var id = 'iqf' + fid;
    var sel = h('select', { id: id, onchange: function () { o.onchange(sel.value); } }, o.options.map(function (x) { var op = h('option', { value: x.id }, x.n); if (x.id === o.value) op.selected = true; return op; }));
    var wrap = h('div.iq-f', null, h('label', { for: id }, o.label), sel); wrap.input = sel; return wrap;
  }
  /* 單選：一排可以按的選項（真的 radio，鍵盤方向鍵可用）。 */
  function radios(o) {
    fid += 1; var name = 'iqr' + fid;
    return h('fieldset.iq-radios' + (o.cls ? '.' + o.cls : ''), null, h('legend', null, o.label), o.hint ? h('p.iq-hint', null, o.hint) : null,
      h('div.iq-opts', null, o.options.map(function (x) {
        return h('label.iq-opt', null, h('input', { type: 'radio', name: name, value: x.id, checked: x.id === o.value, onchange: function () { o.onchange(x.id); } }), h('span', null, x.n));
      })));
  }
  function note(kind, title, text) { return h('div.iq-note.' + kind, null, icon(kind === 'ok' ? 'check' : kind === 'stop' ? 'stop' : kind === 'info' ? 'info' : 'warn'), h('p', null, title ? h('b', null, title + '：') : null, text)); }
  /* 要按兩次才會做的按鈕（清除、蓋掉），不用彈出視窗。 */
  function confirmBtn(cls, label, ic, sure, fn) {
    var armed = false, t = 0, b = btn(cls, label, ic, function () {
      if (!armed) { armed = true; b.lastChild.textContent = sure; b.classList.add('armed'); t = setTimeout(reset, 6000); return; }
      reset(); fn();
    });
    function reset() { armed = false; clearTimeout(t); b.lastChild.textContent = label; b.classList.remove('armed'); }
    return b;
  }

  /* ---------- 存檔 ---------- */
  var state, saveT = 0, storageOk = true, listeners = [];
  function load() { var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { storageOk = false; try { localStorage.getItem(KEY); storageOk = true; } catch (e2) { /* 無法使用 */ } } return C.sanitize(raw, D); }
  function saveNow() {
    saveT = 0;
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; say('已經存在這台裝置'); } catch (e) { storageOk = false; say('這台裝置現在沒辦法存檔，離開前請先下載或列印', true); }
  }
  /* 改了資料以後呼叫：稍等一下再存檔，並更新會跟著變的小地方（不重畫輸入框）。 */
  function touch() { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); listeners.forEach(function (fn) { fn(); }); }
  function say(msg, bad) { var el = document.getElementById('iqSave'); if (!el) return; if (el.textContent !== msg) el.textContent = msg; el.classList.toggle('bad', !!bad); }
  var toastT = 0;
  function toast(msg) { var el = document.getElementById('iqToast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 3200); }

  /* ---------- 步驟列與模式 ---------- */
  function mode() { return D.MODES.filter(function (m) { return m.id === state.mode; })[0] || D.MODES[0]; }
  function syncRail() {
    var steps = mode().steps;
    for (var n = 1; n <= 5; n++) {
      var sec = document.getElementById('s' + n), a = document.querySelector('.rail a[href="#s' + n + '"]'), on = steps.indexOf(n) >= 0, done = C.stepDone(state, n);
      if (sec.hidden === on) sec.hidden = !on;
      if (a.hidden === on) a.hidden = !on;
      var st = a.querySelector('.st');
      if (a.classList.contains('done') !== done) { a.classList.toggle('done', done); clear(st); if (done) add(st, [icon('check'), h('span.iq-sr', null, '（做好了）')]); }
    }
  }

  /* ---------- 老師連結：#set=… 只帶模式、題目、子題名稱、資料包代號 ---------- */
  function readLink() {
    var m = /[#&]set=([^&]+)/.exec(location.hash); if (!m) return null;
    try { var o = JSON.parse(decodeURIComponent(m[1])); if (!o || typeof o !== 'object') return null;
      return { mode: C.sanitize({ mode: o.m }, D).mode, topic: C.str(o.t, C.LIM.line), subs: (Array.isArray(o.s) ? o.s : []).slice(0, C.LIM.subs).map(function (x) { return C.str(x, C.LIM.line); }).filter(Boolean), pack: C.sanitize({ pack: o.p }, D).pack };
    } catch (e) { return null; }
  }
  function makeLink(o) { var d = { m: o.mode }; if (o.topic) d.t = o.topic; if (o.subs && o.subs.length) d.s = o.subs; if (o.pack) d.p = o.pack; return location.origin + location.pathname + '#set=' + encodeURIComponent(JSON.stringify(d)); }
  function applyPack(id) {
    var p = D.PACKS.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    state.pack = p.id; state.unit = p.unit; state.topic = p.topic;
    state.subs = p.subs.map(function (t) { var s = C.newSub(); s.title = t; return s; });
    state.srcs = p.srcs.map(function (r) { return C.sanitize({ subs: state.subs, srcs: [{ sub: state.subs[r.sub].id, title: r.title, url: r.url, type: r.type, todo: true }] }, D).srcs[0]; });
    state.kws = []; state.cmp = {};
  }
  function showLinkBanner() {
    var set = readLink(), box = document.getElementById('iqBanner'); if (!set) return;
    var m = D.MODES.filter(function (x) { return x.id === set.mode; })[0], pack = D.PACKS.filter(function (x) { return x.id === set.pack; })[0];
    var has = state.topic.trim() || state.srcs.length;
    function done() { box.hidden = true; clear(box); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 不能改網址也沒關係 */ } }
    add(clear(box), [h('h2', null, '老師的連結帶來這些設定'),
      h('ul', null, h('li', null, '做法：' + m.n), pack ? h('li', null, '老師給的資料：' + pack.n + '（題目、子題和 ' + pack.srcs.length + ' 筆資料）') : null,
        !pack && set.topic ? h('li', null, '題目：' + set.topic) : null, !pack && set.subs.length ? h('li', null, '子題：' + set.subs.join('；')) : null),
      has && (pack || set.topic) ? note('warn', '注意', '套用以後，這台裝置上現在的題目、子題和資料會被換掉。') : null,
      h('div.iq-row', null, btn('iq-btn primary', '套用老師的設定', 'check', function () {
        state.mode = set.mode;
        if (pack) applyPack(pack.id);
        else if (set.topic || set.subs.length) { if (set.topic) state.topic = set.topic; if (set.subs.length) { state.subs = set.subs.map(function (t) { var s = C.newSub(); s.title = t; return s; }); state.srcs = []; state.kws = []; state.cmp = {}; } }
        done(); saveNow(); Inq.renderAll(); toast('已套用老師的設定');
      }), btn('iq-btn', '不用，照我原來的', null, done))]);
    box.hidden = false;
  }

  /* ---------- 全部重畫（只在換模式、清除、載入範例時） ---------- */
  var renderers = [];
  function renderAll() { renderers.forEach(function (fn) { fn(); }); listeners.forEach(function (fn) { fn(); }); }
  function boot() {
    state = Inq.state = load();
    listeners.unshift(syncRail);
    renderAll(); showLinkBanner();
    say(storageOk ? '寫的內容只存在這台裝置' : '這台裝置現在沒辦法存檔，離開前請先下載或列印', !storageOk);
    document.documentElement.classList.add('iq-ready');
    window.addEventListener('pagehide', function () { if (saveT) { clearTimeout(saveT); saveNow(); } });
  }
  function replaceState(next) { state = Inq.state = C.sanitize(next, D); clearTimeout(saveT); saveNow(); renderAll(); }
  function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* 沒有存檔可清 */ } state = Inq.state = C.emptyState(); clearTimeout(saveT); saveT = 0; renderAll(); say('已經清除這台裝置上的內容'); }

  var Inq = window.Inq = { C: C, D: D, h: h, add: add, clear: clear, icon: icon, btn: btn, field: field, select: select, radios: radios, note: note, confirmBtn: confirmBtn,
    touch: touch, toast: toast, mode: mode, renderAll: renderAll, replaceState: replaceState, wipe: wipe, makeLink: makeLink, applyPack: applyPack, saveNow: saveNow,
    onRender: function (fn) { renderers.push(fn); }, onChange: function (fn) { listeners.push(fn); },
    subName: function (id) { var i = state.subs.map(function (s) { return s.id; }).indexOf(id); return i < 0 ? '' : '子題 ' + (i + 1) + (state.subs[i].title ? '：' + state.subs[i].title : ''); } };
  document.addEventListener('DOMContentLoaded', boot);
})();
