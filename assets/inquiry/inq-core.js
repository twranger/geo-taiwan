/* inquiry.html 專題探究五步驟：規則（不碰畫面，Node 也能跑；測試 tests/inquiry-core.test.cjs）。
   全部是固定規則，不靠 AI：題目診斷、網址檢查、資料四關、子題筆數、對象與地方、資料適切性、教練與反方的內建提問。 */
(function (root) {
  'use strict';

  var LIM = { short: 60, line: 200, text: 600, url: 500, subs: 6, srcs: 40, kws: 60, notes: 8, turns: 24 };
  function str(v, max) { return (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, max || LIM.text); }
  function oneOf(v, list, dflt) { return list.indexOf(v) >= 0 ? v : dflt; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  var uidN = 0;
  function uid(p) { uidN += 1; return p + Date.now().toString(36) + uidN.toString(36); }
  function okId(v, p) { v = str(v, 24); return /^[a-z0-9]+$/i.test(v) ? v : uid(p); }

  function emptyState() {
    return { v: 1, mode: 'full', who: { cls: '', group: '' }, unit: 'u1', pick: '', q0: '', why: '', checks: [], topic: '',
      target: '', place: '', term: '', subs: [newSub(), newSub(), newSub()], kws: [], srcs: [], cmp: {}, concl: '', limit: '',
      chatTopic: [], chatChal: [], self: {}, pin: '', pack: '' };
  }
  function newSub() { return { id: uid('s'), title: '', owner: '', predict: '' }; }

  /* 從 localStorage 或老師連結讀進來的東西一律重新整理成固定形狀：型別不對就丟掉、太長就截短。 */
  function sanitize(raw, D) {
    var s = emptyState(), r = raw && typeof raw === 'object' ? raw : {};
    var typeIds = D.SOURCE_TYPES.map(function (t) { return t.id; });
    s.mode = oneOf(r.mode, D.MODES.map(function (m) { return m.id; }), 'full');
    s.who = { cls: str(r.who && r.who.cls, 12), group: str(r.who && r.who.group, 20) };
    s.unit = oneOf(r.unit, D.UNITS.map(function (u) { return u.id; }), 'u1');
    s.pick = str(r.pick, LIM.line); s.q0 = str(r.q0, LIM.line); s.why = str(r.why); s.topic = str(r.topic, LIM.line);
    s.target = str(r.target, LIM.short); s.place = str(r.place, LIM.short); s.term = str(r.term, LIM.line);
    s.checks = arr(r.checks).filter(function (id) { return D.PRINCIPLES.some(function (p) { return p.id === id; }); });
    var subs = arr(r.subs).slice(0, LIM.subs).map(function (x) { x = x || {}; return { id: okId(x.id, 's'), title: str(x.title, LIM.line), owner: str(x.owner, 20), predict: str(x.predict) }; });
    if (subs.length) s.subs = subs;
    var subIds = s.subs.map(function (x) { return x.id; });
    s.kws = arr(r.kws).slice(0, LIM.kws).map(function (x) { x = x || {}; return { id: okId(x.id, 'k'), sub: oneOf(x.sub, subIds, subIds[0]), kw: str(x.kw, LIM.short), res: oneOf(x.res, D.KW_RESULTS.map(function (k) { return k.id; }), 'ok'), note: str(x.note, LIM.line) }; }).filter(function (x) { return x.kw; });
    s.srcs = arr(r.srcs).slice(0, LIM.srcs).map(function (x) {
      x = x || {};
      return { id: okId(x.id, 'r'), sub: oneOf(x.sub, subIds, subIds[0]), title: str(x.title, LIM.line), url: str(x.url, LIM.url), type: oneOf(x.type, typeIds, 'gov'),
        rel: oneOf(x.rel, ['yes', 'part'], 'yes'), pub: str(x.pub, LIM.short), year: str(x.year, 12), stars: Math.min(5, Math.max(0, Math.round(+x.stars || 0))),
        reason: str(x.reason, LIM.line), who: str(x.who, LIM.short), where: str(x.where, LIM.short), hasData: !!x.hasData,
        stance: oneOf(x.stance, D.STANCES.map(function (t) { return t.id; }), 'mid'), ask: str(x.ask, LIM.line), shot: str(x.shot, LIM.short),
        notes: arr(x.notes).slice(0, LIM.notes).map(function (n) { return str(n, LIM.line); }).filter(Boolean), todo: !!x.todo };
    }).filter(function (x) { return x.title; });
    var cmpIds = D.CMP.map(function (c) { return c.id; });
    subIds.forEach(function (id) { var c = r.cmp && r.cmp[id]; if (c && typeof c === 'object') s.cmp[id] = { r: oneOf(c.r, cmpIds, ''), t: str(c.t) }; });
    s.concl = str(r.concl, 1200); s.limit = str(r.limit, 1200);
    ['chatTopic', 'chatChal'].forEach(function (k) { s[k] = arr(r[k]).slice(-LIM.turns).map(function (t) { t = t || {}; return { r: t.r === 'me' ? 'me' : 'coach', t: str(t.t), ai: !!t.ai, nudge: !!t.nudge, end: !!t.end }; }).filter(function (t) { return t.t; }); });
    D.RUBRIC.forEach(function (row) { var v = r.self && r.self[row.id]; if (v === 0 || v === 1 || v === 2) s.self[row.id] = v; });
    s.pin = str(r.pin, 40); s.pack = oneOf(r.pack, D.PACKS.map(function (p) { return p.id; }), '');
    return s;
  }

  /* ---------- 第 2 步：題目診斷（選題八原則） ---------- */
  var TERMS = [['短視頻', '短影音'], ['視頻', '影片'], ['軟件', '軟體'], ['網絡', '網路'], ['質量', '品質'], ['信息', '資訊'], ['屏幕', '螢幕'], ['數據庫', '資料庫']];
  function analyzeTopic(q) {
    q = str(q).trim(); var out = [];
    if (!q) return out;
    function add(p, lv, t, m) { out.push({ p: p, lv: lv, t: t, m: m }); }
    if (q.length < 8 || !/[？?]|如何|怎麼|為什麼|影響|比較|差|關係|要不要|該不該|會不會|有沒有|嗎/.test(q))
      add('p1', 'warn', '範圍可能太大', '現在比較像一個大主題。加上一個地方、一段時間或一件事，再問「有什麼影響？」或「怎麼兼顧？」');
    if (/臺灣的.{0,4}問題|台灣的.{0,4}問題|全世界|所有的|全部的/.test(q)) add('p1', 'warn', '範圍可能太大', '「全部」「所有」「臺灣的某某問題」太大了，縮到一個地方或一件事。');
    if (/擦乾淨|橡皮擦|做實驗|幾度|會不會融化|浮起來|哪個比較快|哪一種比較快/.test(q)) add('p2', 'info', '可能要做實驗才知道', '這一題聽起來要動手做實驗。這次練習的是查資料，可以改問相關的生活習慣、歷史或規定。');
    TERMS.forEach(function (t) { if (q.indexOf(t[0]) >= 0 && !(t[0] === '視頻' && q.indexOf('短視頻') >= 0)) add('p3', 'warn', '用臺灣習慣的說法', '「' + t[0] + '」在臺灣通常說「' + t[1] + '」，用這個詞比較找得到本地資料。'); });
    if (/那麼愛|都喜歡|都愛|都不|一定是|總是|很爛|最好的|最差|抓光|太可怕|害死/.test(q)) add('p4', 'warn', '題目好像先決定了答案', '這個問法已經先認定一件事。先問「是不是這樣？」「有哪些原因？」再去查，才不會只找支持自己的資料。');
    if (/殺人|兇手|血腥|自殺|犯案|分屍|毒品|槍/.test(q)) add('p5', 'stop', '這個方向不適合小學生查', '查暴力和犯罪的細節會讓人不舒服。可以保留你的關心，改問「法律和制度怎麼保護人？」有需要也可以找老師聊。');
    if (/最新的?\s*AI|哪個\s*AI|ChatGPT|最新款|最新的手機|現在最紅/i.test(q)) add('p6', 'info', '這件事變得很快', '這類事情每個月都在變，報告還沒做完答案就不一樣了。可以改問比較不會變的事，例如「怎麼判斷網路上的資訊？」');
    if (/在哪裡|哪一年|幾年|是誰|有幾個|有幾族|叫什麼|是什麼意思|準不準|是不是真的/.test(q)) add('p7', 'warn', '可能一查就有答案', '這一題查一個網站就知道了。再往下問「為什麼會這樣？」「有什麼好處和壞處？」「有衝突時怎麼辦？」');
    return out;
  }

  /* ---------- 第 4 步：網址 ---------- */
  var SHORT = ['bit.ly', 'reurl.cc', 'tinyurl.com', 'goo.gl', 'forms.gle', 'maps.app.goo.gl', 't.co', 'lihi.cc', 'lihi1.cc', 'lihi2.cc', 'lihi3.cc', 'pse.is', 'ppt.cc', 'is.gd', 'shorturl.at', 'rebrand.ly', 'lin.ee', 'ow.ly', 'buff.ly', 'cutt.ly', 'tiny.cc', 'psee.io', 'myppt.cc', 'supr.link', 'fb.me', 'wp.me', 's.id', 'rb.gy', 'url.cy'];
  var EDU = { ilc: '宜蘭縣', tn: '臺南市', kh: '高雄市', tp: '臺北市', ntpc: '新北市', tyc: '桃園市', hcc: '新竹縣', hc: '新竹市', mlc: '苗栗縣', tc: '臺中市', chc: '彰化縣', ntct: '南投縣', ylc: '雲林縣', cyc: '嘉義縣', cy: '嘉義市', ptc: '屏東縣', ttct: '臺東縣', hlc: '花蓮縣', phc: '澎湖縣', km: '金門縣', matsu: '連江縣', kl: '基隆市' };
  function hostOf(url) {
    var m = /^\s*(?:https?:\/\/)?([^\/\s?#:@]+)(?::\d+)?(?:[\/?#]|$)/i.exec(str(url, LIM.url));
    return m && /\./.test(m[1]) ? m[1].toLowerCase().replace(/^www\./, '') : '';
  }
  /* 回傳 {state:'empty'|'bad'|'short'|'ok', host, hint, region, kind} */
  function checkUrl(url) {
    url = str(url, LIM.url).trim();
    if (!url) return { state: 'empty' };
    if (/^\s*(javascript|data|vbscript|file):/i.test(url)) return { state: 'bad', msg: '這不是網頁的網址。' };
    var host = hostOf(url);
    if (!host || /\s/.test(url)) return { state: 'bad', msg: '這看起來不是完整的網址。請從瀏覽器最上面的網址列整段複製。' };
    if (SHORT.indexOf(host) >= 0) return { state: 'short', host: host, msg: '這是縮網址。縮網址過一陣子可能會失效，也看不出是誰的網站。請點開它，再從網址列複製完整的網址貼回來。' };
    var out = { state: 'ok', host: host, kind: '', region: '', hint: '' }, m;
    if (/\.gov\.tw$/.test(host)) { out.kind = 'gov'; out.hint = '政府機關的網站'; }
    else if ((m = /(?:^|\.)([a-z]+)\.edu\.tw$/.exec(host))) {
      out.kind = 'edu';
      if (EDU[m[1]]) { out.region = EDU[m[1]]; out.hint = out.region + '的學校或教育網站'; } else out.hint = '學校或教育單位的網站';
    } else if (/\.edu\.tw$/.test(host)) { out.kind = 'edu'; out.hint = '學校或教育單位的網站'; }
    else if (/\.org\.tw$|\.org$/.test(host)) { out.kind = 'org'; out.hint = '團體或組織的網站'; }
    else if (/wikipedia\.org$/.test(host)) { out.kind = 'wiki'; out.hint = '維基百科（大家都可以改，要再找別的資料對照）'; }
    else if (/facebook\.com$|instagram\.com$|threads\.net$|tiktok\.com$|dcard\.tw$|ptt\.cc$/.test(host)) { out.kind = 'social'; out.hint = '社群或論壇（是個人的說法，要再找別的資料對照）'; }
    else if (/news|udn\.com|ltn\.com|chinatimes|cna\.com|pts\.org|ettoday|tvbs|setn/.test(host)) { out.kind = 'news'; out.hint = '新聞網站'; }
    if (/wikipedia\.org$/.test(host)) { out.kind = 'wiki'; out.hint = '維基百科（大家都可以改，要再找別的資料對照）'; }
    return out;
  }
  function httpUrl(url) { url = str(url, LIM.url).trim(); return /^https?:\/\/[^\s]+$/i.test(url) && checkUrl(url).state === 'ok' ? url : ''; }

  /* ---------- 第 4 步：每個子題幾筆 ---------- */
  function used(state, subId) { return state.srcs.filter(function (s) { return s.sub === subId && !s.todo; }); }
  function coverage(state) {
    return state.subs.map(function (sub, i) {
      var list = used(state, sub.id), n = list.length, types = {}, hosts = {};
      list.forEach(function (s) { types[s.type] = 1; var h = hostOf(s.url) || s.pub || s.title; hosts[h] = 1; });
      return { id: sub.id, i: i, n: n, types: Object.keys(types).length, places: Object.keys(hosts).length,
        level: n >= 3 ? 2 : n >= 2 ? 1 : 0, label: n >= 3 ? '夠了' : n === 2 ? '達到最少，再 1 筆更好' : n === 1 ? '還差 1 筆' : '還沒有資料' };
    });
  }

  /* 兩段字是不是在講同一個對象或地方：去掉空白標點後，一段包含另一段就算一樣。 */
  function norm(t) { return str(t).replace(/[\s，。、．,.\-－—「」『』（）()]/g, '').replace(/台/g, '臺'); }
  function sameThing(a, b) { a = norm(a); b = norm(b); return !a || !b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0; }
  var TREND = /越來越|變多|變少|增加|減少|多少|幾成|幾個|幾次|比例|趨勢|雨量|氣溫|溫度|人口|數量|面積|有沒有變|這十年|這幾年|幾年來/;

  /* ---------- 第 4 步：一筆資料的提醒（依四關的順序） ---------- */
  function sourceFlags(state, src, D) {
    var f = [], others = used(state, src.sub).filter(function (s) { return s.id !== src.id; });
    var type = D.SOURCE_TYPES.filter(function (t) { return t.id === src.type; })[0] || {};
    function add(step, k, m) { f.push({ step: step, k: k, m: m }); }
    if (src.rel === 'part') add(1, 'rel', '只回答了子題的一部分，記得再找能補上另一部分的資料。');
    if (src.stars <= 2) add(2, 'stars', '你自己只給了 ' + src.stars + ' 顆星。可信度低的資料，結論不要只靠它。');
    var u = checkUrl(src.url);
    if (u.kind === 'wiki' || u.kind === 'social') add(2, 'kind', '這是' + u.hint + '。');
    if (!src.year) add(2, 'year', '沒有寫資料是哪一年的。太舊的資料可能已經不一樣了。');
    var h = hostOf(src.url);
    if (h && others.some(function (s) { return hostOf(s.url) === h; })) add(3, 'host', '這個子題已經有同一個網站的資料了。再找一筆別的單位寫的，才能互相對照。');
    else if (src.pub && others.some(function (s) { return s.pub && norm(s.pub) === norm(src.pub); })) add(3, 'host', '這個子題已經有同一個單位的資料了。再找一筆別的單位寫的。');
    if (others.length >= 1 && others.every(function (s) { return s.stance === src.stance; }) && src.stance !== 'mid') add(4, 'stance', '這個子題的資料都站在同一邊。找一筆看法不同的，看看對方的理由。');
    if (src.who && state.target && !sameThing(src.who, state.target)) add(5, 'who', '對象不一樣：你要研究的是「' + state.target + '」，這筆資料講的是「' + src.who + '」。是同一群人（或同一種東西）嗎？不是的話，寫進研究限制。');
    var region = src.where || u.region;
    if (region && state.place && !sameThing(region, state.place)) add(5, 'where', '地方不一樣：你要研究的是「' + state.place + '」，這筆資料是「' + region + '」的。別的地方的情況不一定能直接拿來用，寫進研究限制。');
    if (type.ev && !src.shot) add(6, 'shot', '記得把畫面截圖存起來，並寫下檔名，之後報告才拿得出證據。');
    return f;
  }

  /* 子題在問數量或變化，卻沒有一筆帶數字的官方資料、圖資或實測 → 資料不夠適切。 */
  function fitFlags(state, D) {
    var out = [];
    state.subs.forEach(function (sub, i) {
      var list = used(state, sub.id);
      if (!list.length || !TREND.test(sub.title)) return;
      var ok = list.some(function (s) { var t = D.SOURCE_TYPES.filter(function (x) { return x.id === s.type; })[0] || {}; return s.hasData && t.official; });
      if (!ok) out.push({ sub: sub.id, i: i, m: '子題 ' + (i + 1) + ' 在問數量或變化。只有新聞或說法還不夠，要找一筆有統計數字的官方資料、地圖圖資，或自己實測。' });
    });
    return out;
  }

  /* 對象定義：同一個子題的資料講的對象彼此不同。 */
  function defFlags(state) {
    var out = [];
    state.subs.forEach(function (sub, i) {
      var whos = []; used(state, sub.id).forEach(function (s) { if (s.who && !whos.some(function (w) { return sameThing(w, s.who); })) whos.push(s.who); });
      if (whos.length >= 2) out.push({ sub: sub.id, i: i, m: '子題 ' + (i + 1) + ' 的資料講的對象不一樣：' + whos.map(function (w) { return '「' + w + '」'; }).join('、') + '。整理時要分開寫，不要混在一起。' });
    });
    return out;
  }

  /* 第 5 步：可以寫進研究限制的提醒（全部從學生自己的資料算出來）。 */
  function limitHints(state, D) {
    var out = [], seen = {};
    function add(m) { if (!seen[m]) { seen[m] = 1; out.push(m); } }
    coverage(state).forEach(function (c) { if (c.n === 1) add('子題 ' + (c.i + 1) + ' 只有 1 筆資料，沒有辦法對照。'); if (c.n === 0) add('子題 ' + (c.i + 1) + ' 還沒有資料。'); });
    state.srcs.forEach(function (s) { if (s.todo) return; sourceFlags(state, s, D).forEach(function (f) { if (f.k === 'who' || f.k === 'where') add('「' + s.title + '」：' + f.m.split('。')[0].replace(/^[^：]+：/, '') + '。'); }); });
    defFlags(state).forEach(function (f) { add(f.m); });
    fitFlags(state, D).forEach(function (f) { add(f.m); });
    var u = state.srcs.filter(function (s) { return !s.todo; });
    if (u.length >= 2 && u.every(function (s) { return s.stance === u[0].stance; })) add('全部資料的看法都在同一邊。');
    return out;
  }

  /* ---------- 教練的內建提問（沒有 AI 時用；有 AI 而連不上時也用） ---------- */
  function topicQuestions(state, D) {
    var t = (state.topic || state.q0).trim(), qs = [];
    if (!t) return ['先在上面寫下你的題目，我才有辦法問你。'];
    var seen = {};
    analyzeTopic(t).forEach(function (a) {
      if (seen[a.p]) return; seen[a.p] = 1;
      if (a.p === 'p1') qs.push('你的題目是「' + t + '」。如果只能選一個地方、一段時間來查，你會選哪裡、什麼時候？為什麼？');
      if (a.p === 'p2') qs.push('這一題要不要動手做實驗才知道？如果只能查資料，你會改問什麼？');
      if (a.p === 'p3') qs.push('題目裡有一個詞在臺灣不常這樣說。你會換成哪個詞？');
      if (a.p === 'p4') qs.push('你的題目裡，哪幾個字已經先決定了答案？把那幾個字拿掉，題目會變成什麼？');
      if (a.p === 'p5') qs.push('你關心這件事很好。如果改成查「法律或制度怎麼保護人」，題目可以怎麼寫？');
      if (a.p === 'p6') qs.push('這件事一個月後答案會不會不一樣？有沒有比較不會變的地方可以查？');
      if (a.p === 'p7') qs.push('這一題查一個網站就有答案嗎？如果是，再往下問一個「為什麼」或「怎麼辦」，會變成什麼題目？');
    });
    qs.push('誰會在乎這個問題的答案？至少說出兩種不同的人，他們在乎的一樣嗎？');
    qs.push('查資料之前，你猜答案是什麼？你為什麼這樣猜？');
    qs.push('要回答這一題，你需要哪幾種資料？（例如官方數字、新聞、地圖、訪問）哪一種可能最難找？');
    qs.push('把你剛剛的回答放進去，題目現在要怎麼寫？寫好以後填到上面「改好的題目」。');
    return qs;
  }
  function challengeQuestions(state, D) {
    var qs = [], u = state.srcs.filter(function (s) { return !s.todo; });
    if (!state.concl.trim()) return ['先寫下你的結論，我才有辦法提問。'];
    if (u.length < 2) qs.push('你現在只有 ' + u.length + ' 筆資料。只靠這些，別人為什麼要相信你的結論？');
    var st = {}; u.forEach(function (s) { st[s.stance] = 1; });
    if (u.length && Object.keys(st).length === 1) qs.push('你的資料都站在同一邊。如果有人的看法和你相反，他會拿出什麼理由？');
    else qs.push('你的結論裡，有沒有哪一句是「我覺得」，其實資料裡沒有寫？是哪一句？');
    var lh = limitHints(state, D);
    if (lh.length) qs.push('我注意到：' + lh[0] + '這會不會讓你的結論只在某些情況下才對？');
    else qs.push('你的結論在什麼條件下才成立？換一個地方、換一群人，結果會一樣嗎？');
    var ty = {}; u.forEach(function (s) { ty[s.type] = 1; });
    if (u.length && Object.keys(ty).length === 1) qs.push('你的資料都是同一種來源。再加哪一種資料（官方數字、地圖、訪問、書），會讓結論更站得住？');
    var flipped = state.subs.filter(function (s) { var c = state.cmp[s.id]; return c && (c.r === 'flip' || c.r === 'fix'); }).length;
    if (!flipped) qs.push('你原來的猜想全部都對嗎？有沒有哪一筆資料和你的猜想不太一樣，卻被你跳過了？');
    qs.push('這個問題真的有唯一的答案嗎？如果現在還沒有答案，你願意老實寫出來嗎？');
    qs.push('把上面的回答整理成一兩句，寫進「研究限制」：我的結論在什麼情況下才成立？');
    return qs;
  }
  /* 多輪對話：turns 是 [{r:'coach'|'me', t}]。回傳下一句教練的話；問完了回傳 null。 */
  function nextCoachTurn(kind, state, turns, D) {
    var qs = kind === 'topic' ? topicQuestions(state, D) : challengeQuestions(state, D);
    var asked = turns.filter(function (t) { return t.r === 'coach' && !t.ai && !t.nudge; }).length;
    var last = turns[turns.length - 1], prev = turns[turns.length - 2];
    if (last && last.r === 'me' && last.t.replace(/\s/g, '').length < 6 && prev && !prev.nudge && asked <= qs.length)
      return { t: '可以多說一點嗎？寫出你的理由，或舉一個例子。', nudge: true };
    return asked < qs.length ? { t: qs[asked] } : null;
  }

  /* ---------- 匯出：學習單文字 ---------- */
  function sheetText(state, D) {
    var L = [], unit = D.UNITS.filter(function (u) { return u.id === state.unit; })[0];
    function name(list, id) { var x = list.filter(function (t) { return t.id === id; })[0]; return x ? x.n : ''; }
    L.push('專題探究學習單', '班級：' + (state.who.cls || '＿＿') + '　組別或座號：' + (state.who.group || '＿＿'), '單元：' + unit.code + '〈' + unit.title + '〉', '');
    L.push('一、題目', '我一開始的問題：' + state.q0, '我為什麼好奇：' + state.why, '改好的題目：' + state.topic, '檢查過的原則：' + state.checks.length + ' / ' + D.PRINCIPLES.length);
    if (state.target || state.place) L.push('研究的對象：' + state.target + '　地方：' + state.place);
    if (state.term) L.push('要先解釋的詞：' + state.term);
    L.push('', '二、子題和查資料前的猜想');
    state.subs.forEach(function (s, i) { L.push('子題 ' + (i + 1) + '：' + s.title + (s.owner ? '（負責：' + s.owner + '）' : ''), '　猜想：' + s.predict); });
    L.push('', '三、關鍵字紀錄');
    if (!state.kws.length) L.push('（沒有紀錄）');
    state.kws.forEach(function (k) { var i = state.subs.map(function (s) { return s.id; }).indexOf(k.sub); L.push('子題 ' + (i + 1) + '｜' + k.kw + '｜' + name(D.KW_RESULTS, k.res) + (k.note ? '｜' + k.note : '')); });
    L.push('', '四、資料');
    state.subs.forEach(function (s, i) {
      var list = used(state, s.id); L.push('子題 ' + (i + 1) + '（' + list.length + ' 筆）');
      list.forEach(function (r, j) {
        L.push('　' + (j + 1) + '. ' + r.title + '｜' + name(D.SOURCE_TYPES, r.type) + '｜' + r.stars + ' 顆星' + (r.year ? '｜' + r.year : ''));
        if (r.url) L.push('　　網址：' + r.url);
        if (r.pub) L.push('　　誰寫的：' + r.pub);
        if (r.reason) L.push('　　星等理由：' + r.reason);
        if (r.ask) L.push('　　看的圖或做法：' + r.ask);
        if (r.shot) L.push('　　截圖或照片檔名：' + r.shot);
        r.notes.forEach(function (n, k) { L.push('　　重點 ' + (k + 1) + '：' + n); });
      });
    });
    L.push('', '五、和猜想比一比');
    state.subs.forEach(function (s, i) { var c = state.cmp[s.id] || {}; L.push('子題 ' + (i + 1) + '：' + (name(D.CMP, c.r) || '（還沒比）') + (c.t ? '。' + c.t : '')); });
    L.push('', '六、結論', state.concl, '', '七、研究限制', state.limit, '', '八、提問紀錄');
    [['題目', state.chatTopic], ['結論', state.chatChal]].forEach(function (p) { p[1].forEach(function (t) { L.push((t.r === 'me' ? '我：' : '提問（' + p[0] + '）：') + t.t); }); });
    L.push('', '九、自己檢查');
    D.RUBRIC.forEach(function (row) { var v = state.self[row.id]; L.push(row.t + '：' + (v == null ? '（還沒選）' : D.LEVELS[v] + '，' + row.d[v])); });
    return L.join('\n');
  }

  /* 每一步做完了沒（給上方的步驟列用）。 */
  function stepDone(state, n) {
    if (n === 1) return !!state.q0.trim();
    if (n === 2) return !!state.topic.trim();
    if (n === 3) return state.subs.filter(function (s) { return s.title.trim() && s.predict.trim(); }).length >= 2;
    if (n === 4) return state.subs.length > 0 && coverage(state).every(function (c) { return c.n >= 2; });
    return !!state.concl.trim() && !!state.limit.trim();
  }

  var api = { LIM: LIM, str: str, uid: uid, emptyState: emptyState, newSub: newSub, sanitize: sanitize, analyzeTopic: analyzeTopic, hostOf: hostOf, checkUrl: checkUrl, httpUrl: httpUrl,
    coverage: coverage, sameThing: sameThing, sourceFlags: sourceFlags, fitFlags: fitFlags, defFlags: defFlags, limitHints: limitHints,
    topicQuestions: topicQuestions, challengeQuestions: challengeQuestions, nextCoachTurn: nextCoachTurn, sheetText: sheetText, stepDone: stepDone };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.InqCore = api;
})(typeof self !== 'undefined' ? self : this);
