/* inquiry.html 的規則測試：node tests/inquiry-core.test.cjs（不用瀏覽器、不用網路） */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('../assets/inquiry/inq-core.js'), D = require('../assets/inquiry/inq-data.js');
let n = 0; function test(name, fn) { fn(); n += 1; console.log('ok', n, name); }
function state(over) { return C.sanitize(Object.assign({ topic: '我家附近的魚塭被填平以後，積水有沒有變多？', target: '住在重劃區的居民', place: '臺南市安南區', subs: [{ id: 'a', title: '積水有沒有變多？', predict: 'p' }, { id: 'b', title: '居民怎麼看？', predict: 'p' }] }, over), D); }
function src(o) { return Object.assign({ id: 'r' + Math.random().toString(36).slice(2, 8), sub: 'a', title: 't', url: '', type: 'news', rel: 'yes', stars: 4, reason: 'r', year: '2024', stance: 'mid', notes: ['n'] }, o); }

test('題目診斷：八個原則各抓得到', function () {
  const p = q => C.analyzeTopic(q).map(a => a.p);
  assert.ok(p('臺灣的教育問題').includes('p1')); assert.ok(p('哪一種橡皮擦擦乾淨？').includes('p2')); assert.ok(p('短視頻對小學生有什麼影響？').includes('p3'));
  assert.strictEqual(p('短視頻對小學生有什麼影響？').filter(x => x === 'p3').length, 1, '「短視頻」不要再報一次「視頻」');
  assert.ok(p('為什麼臺灣人那麼愛喝咖啡？').includes('p4')); assert.ok(p('隨機殺人的兇手在想什麼？').includes('p5')); assert.ok(p('現在哪個 AI 最厲害？').includes('p6')); assert.ok(p('八仙洞在哪裡？').includes('p7'));
  assert.deepStrictEqual(p('保存考古遺址和使用土地有衝突時，要怎麼決定？'), []); assert.deepStrictEqual(p(''), []);
  assert.strictEqual(C.analyzeTopic('自殺的人為什麼變多？')[0].lv, 'stop');
});
test('網址：縮網址擋下、怪網址擋下、網域提示', function () {
  ['https://bit.ly/abc', 'reurl.cc/xyz', 'https://tinyurl.com/a', 'http://www.pse.is/1'].forEach(u => assert.strictEqual(C.checkUrl(u).state, 'short', u));
  ['javascript:alert(1)', 'data:text/html,x', 'abc', 'https://a b.com'].forEach(u => assert.strictEqual(C.checkUrl(u).state, 'bad', u));
  assert.strictEqual(C.checkUrl('').state, 'empty');
  assert.strictEqual(C.checkUrl('https://www.cwa.gov.tw/V8/C/').kind, 'gov');
  assert.strictEqual(C.checkUrl('https://www.xxes.ilc.edu.tw/bird').region, '宜蘭縣'); assert.strictEqual(C.checkUrl('https://www.hdes.tn.edu.tw/').region, '臺南市');
  assert.strictEqual(C.checkUrl('https://zh.wikipedia.org/wiki/x').kind, 'wiki');
  assert.strictEqual(C.httpUrl('javascript:alert(1)'), ''); assert.strictEqual(C.httpUrl('https://bit.ly/a'), ''); assert.strictEqual(C.httpUrl('https://sound.twranger.com/gis.html'), 'https://sound.twranger.com/gis.html');
});
test('每個子題至少 2 筆、建議 3 筆', function () {
  const s = state({ srcs: [src({ sub: 'a' }), src({ sub: 'a' }), src({ sub: 'a' }), src({ sub: 'b' })] }), c = C.coverage(s);
  assert.deepStrictEqual(c.map(x => [x.n, x.level]), [[3, 2], [1, 0]]); assert.strictEqual(C.stepDone(s, 4), false);
  s.srcs.push(C.sanitize({ subs: s.subs, srcs: [src({ sub: 'b' })] }, D).srcs[0]); assert.strictEqual(C.coverage(s)[1].level, 1); assert.strictEqual(C.stepDone(s, 4), true);
  const t = state({ srcs: [src({ sub: 'a', todo: true })] }); assert.strictEqual(C.coverage(t)[0].n, 0, '老師給的、還沒讀的不算');
});
test('不同來源、多元觀點、對象定義、地區代表性', function () {
  const s = state({ srcs: [src({ id: 'r1', url: 'https://news.example.tw/1', stance: 'con' }), src({ id: 'r2', url: 'https://news.example.tw/2', stance: 'con' }),
    src({ id: 'r3', sub: 'b', who: '新手媽媽', where: '宜蘭縣' }), src({ id: 'r4', sub: 'b', who: '職業婦女', url: 'https://www.xxes.ilc.edu.tw/a' }), src({ id: 'r5', sub: 'b', who: '重劃區的居民', where: '安南區' })] });
  const k = id => C.sourceFlags(s, s.srcs.find(r => r.id === id), D).map(f => f.k);
  assert.ok(k('r2').includes('host')); assert.ok(k('r2').includes('stance'));
  assert.ok(k('r3').includes('who') && k('r3').includes('where')); assert.ok(k('r4').includes('where'), '從 ilc.edu.tw 看出是宜蘭');
  assert.ok(!k('r5').includes('who') && !k('r5').includes('where'), '「安南區」算在「臺南市安南區」裡面');
  assert.strictEqual(C.defFlags(s).length, 1); assert.match(C.defFlags(s)[0].m, /新手媽媽.*職業婦女/);
  assert.ok(C.limitHints(s, D).length >= 3);
});
test('資料適切性：問數量或變化，要有帶數字的官方資料、圖資或實測', function () {
  let s = state({ srcs: [src({ sub: 'a', type: 'news' }), src({ sub: 'a', type: 'news', hasData: true })] }); assert.strictEqual(C.fitFlags(s, D).length, 1);
  s = state({ srcs: [src({ sub: 'a', type: 'gov', hasData: true })] }); assert.strictEqual(C.fitFlags(s, D).length, 0);
  s = state({ srcs: [src({ sub: 'a', type: 'obs', hasData: true })] }); assert.strictEqual(C.fitFlags(s, D).length, 0);
  s = state({ srcs: [src({ sub: 'b', type: 'news' })] }); assert.strictEqual(C.fitFlags(s, D).length, 0, '不是數量題就不提醒');
});
test('內建提問：一次一題、問完會結束、回答太短會請他多說', function () {
  const s = state({ concl: '填平以後比較容易積水。' }); let turns = [], seen = [];
  for (let i = 0; i < 30; i++) { const t = C.nextCoachTurn('challenge', s, turns, D); if (!t) break; seen.push(t.t); turns.push({ r: 'coach', t: t.t, nudge: t.nudge }); turns.push({ r: 'me', t: '因為我的資料只有新聞，沒有官方的數字。' }); }
  assert.ok(seen.length >= 4 && seen.length < 12); assert.strictEqual(new Set(seen).size, seen.length);
  turns = [{ r: 'coach', t: 'q' }, { r: 'me', t: '對' }]; assert.strictEqual(C.nextCoachTurn('topic', s, turns, D).nudge, true);
  turns.push({ r: 'coach', t: 'x', nudge: true }, { r: 'me', t: '嗯' }); assert.ok(!C.nextCoachTurn('topic', s, turns, D).nudge, '不連續催兩次');
  assert.match(C.topicQuestions(state({ topic: '', q0: '' }), D)[0], /先在上面寫下/);
});
test('讀進來的資料會整理成固定形狀', function () {
  const s = C.sanitize({ mode: ['x'], unit: 'zz', subs: 'no', srcs: [{ title: '<b>x</b>', url: 'javascript:alert(1)', stars: '99', notes: 'n', type: 'evil', sub: 'nope' }, null, { title: '' }], cmp: 7, self: { r1: 9, r2: 1 }, checks: ['p1', 'px'], chatTopic: [{ r: 'system', t: 'x' }], q0: 'a'.repeat(999), pack: '../x' }, D);
  assert.strictEqual(s.mode, 'full'); assert.strictEqual(s.unit, 'u1'); assert.strictEqual(s.subs.length, 3); assert.strictEqual(s.srcs.length, 1);
  assert.strictEqual(s.srcs[0].stars, 5); assert.deepStrictEqual(s.srcs[0].notes, []); assert.strictEqual(s.srcs[0].type, 'gov'); assert.strictEqual(s.srcs[0].sub, s.subs[0].id);
  assert.deepStrictEqual(s.self, { r2: 1 }); assert.deepStrictEqual(s.checks, ['p1']); assert.strictEqual(s.chatTopic[0].r, 'coach'); assert.strictEqual(s.q0.length, C.LIM.line); assert.strictEqual(s.pack, '');
  assert.ok(!('name' in s.who), '不存姓名');
});
test('學習單文字有每一段', function () {
  const s = state({ q0: 'q', kws: [{ sub: 'a', kw: '魚塭 填平', res: 'many' }], srcs: [src({ sub: 'a', title: '資料甲', url: 'https://x.gov.tw/a' })], concl: '結論', limit: '限制', self: { r1: 2 } }), t = C.sheetText(s, D);
  ['改好的題目', '魚塭 填平', '資料甲', 'https://x.gov.tw/a', '結論', '限制', '做得很好'].forEach(w => assert.ok(t.includes(w), w));
});
test('資料檔：本站連結的檔案和段落都存在；外部連結都是 https；單檔不超過 1000 行', function () {
  const root = path.join(__dirname, '..'); let geo = 0, ext = 0;
  D.UNITS.forEach(u => u.items.forEach(it => it.links.forEach(l => {
    assert.ok(D.KIND[l.k], l.k);
    if (l.k === 'geo') { geo += 1; const m = /^([^#]*)(?:#(.+))?$/.exec(l.u), file = m[1] === './' || m[1] === '' ? 'index.html' : m[1]; assert.ok(fs.existsSync(path.join(root, file)), l.u);
      if (m[2]) assert.ok(new RegExp('id="' + m[2] + '"').test(fs.readFileSync(path.join(root, file), 'utf8')), l.u); }
    else { ext += 1; assert.ok(/^https:\/\//.test(l.u), l.u); assert.strictEqual(C.checkUrl(l.u).state, 'ok', l.u); }
  })));
  assert.ok(geo >= 20 && ext >= 20);
  D.PACKS.forEach(p => { assert.ok(p.srcs.length >= 3); p.srcs.forEach(r => { assert.ok(C.httpUrl(r.url)); assert.ok(r.sub < p.subs.length); }); });
  assert.strictEqual(D.RUBRIC.every(r => r.d.length === D.LEVELS.length), true);
  fs.readdirSync(path.join(root, 'assets/inquiry')).concat(['../../inquiry.html', '../../api/coach.js']).forEach(f => { const lines = fs.readFileSync(path.join(root, 'assets/inquiry', f), 'utf8').split('\n').length; assert.ok(lines <= 1000, f + ' ' + lines); });
});
console.log('全部通過：' + n + ' 項');
