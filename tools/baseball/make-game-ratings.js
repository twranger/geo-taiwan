/* 產生 data/game-ratings.json：阿美族 59 位＋對手全部球員，用同一套規則換算。
   用法：node tools/make-game-ratings.js
   1. 用 reference/rating-model-from-geo03.js（原頁的程式，原樣）算出六角 radar 和 ovr。
      所以 opponent-players.json 的每筆資料，欄位寫法要和 amis-players.json 一樣：
      offenseSummary 開頭寫聯盟（「MLB」「NPB 一軍」「CPBL」…），再寫「｜」和生涯數字（場、安打、轟、盜、ERA、K、局、勝、救援、中繼、WHIP），
      原頁的換算程式是用文字比對抓這些數字的。
   2. 再依 BRIEF.md 第 4 節換成遊戲能力；scouting.json 的左右投打、球速、球種蓋過估算值。 */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const model = Function(fs.readFileSync(path.join(root, 'reference/rating-model-from-geo03.js'), 'utf8') +
  '\nreturn {computeRadar,getPlayerOvr,isPitcherPlayer};')();

const amis = read('data/amis-players.json').map(p => ({ ...p, team: 'amis' }));
let opp = [];
try { opp = read('data/opponent-players.json').map(p => ({ ...p, team: p.team || 'opp' })); } catch (e) { console.log('還沒有 data/opponent-players.json，只算阿美族'); }
const scout = read('data/scouting.json');

const grade = v => v == null ? null : v >= 90 ? 'S' : v >= 80 ? 'A' : v >= 70 ? 'B' : v >= 60 ? 'C' : v >= 50 ? 'D' : v >= 40 ? 'E' : v >= 20 ? 'F' : 'G';
const clamp = (v, a = 1, b = 99) => Math.max(a, Math.min(b, Math.round(v)));
const TWO_WAY = new Set(['x48']);

const out = [...amis, ...opp].map(p => {
  const radar = model.computeRadar(p), ovr = model.getPlayerOvr(p);
  const A = k => { const a = radar.axes.find(x => x.k === k); return a ? a.v : null; };
  const isP = model.isPitcherPlayer(p) || p.group === 'P';
  const s = scout[p.id] || {};
  const o = { id: p.id, name: p.name, team: p.team, pos: p.primaryPos, positions: p.positions, ovr,
    throws: s.throws ?? null, bats: s.bats ?? null, src: s.src || [] };
  if (!isP || TWO_WAY.has(p.id)) {
    let con = A('巧打接觸'), pow = A('長打火力'), spd = A('速度跑壘'), def = A('守備防區');
    const armBonus = { C: 8, SS: 8, RF: 8, '3B': 5, CF: 4, P: 5 }[p.primaryPos] || 0;
    o.batting = { 彈道: pow < 55 ? 1 : pow < 70 ? 2 : pow < 85 ? 3 : 4, 巧打: con, 長打: pow, 跑速: spd,
      臂力: clamp(def * 0.85 + armBonus + 5, 20), 守備: def, 接球: clamp(def * 0.9 + Math.min(12, (p.ggCount || 0) * 3) + 4, 20) };
  }
  if (isP || TWO_WAY.has(p.id)) {
    let ball = A('球速球威'), ctl = A('控球穩定'), sta = A('勝場續航'), k = A('三振K功'), pd = A('守備能力');
    if (ctl == null) { const b = Math.max(55, ovr - 4); ball = ctl = sta = k = b; pd = A('守備防區') || 65; o.note = '二刀流：原頁只有打擊雷達，投手能力暫估'; }
    const velo = s.velo || p.velo || Math.min(158, Math.round(135 + ((ball || 70) - 60) * 0.5));
    o.pitching = { 最快球速: velo, 控球: ctl, 體力: sta, 守備: pd, 三振: k };
    o.veloSource = s.velo ? '查證' : p.velo ? '原頁資料' : '估算（待查）';
    let pitches = s.pitches ? { ...s.pitches } : null;
    if (pitches && k >= 85) { const top = Object.entries(pitches).sort((a, b) => b[1] - a[1])[0]; pitches[top[0]] = Math.min(7, top[1] + 1); }
    o.pitches = pitches;
  }
  for (const key of ['batting', 'pitching']) if (o[key]) o[key + 'Grade'] = Object.fromEntries(Object.entries(o[key])
    .map(([kk, v]) => [kk, kk === '彈道' || kk === '最快球速' ? String(v) : `${grade(v)} ${v}`]));
  return o;
});
fs.writeFileSync(path.join(root, 'data/game-ratings.json'), JSON.stringify(out, null, 1));
const missing = out.filter(o => (o.pitching && (!o.throws || !o.pitches || o.veloSource !== '查證' && o.veloSource !== '原頁資料')) || (o.batting && !o.bats));
console.log(`共 ${out.length} 人（阿美族 ${amis.length}、對手 ${opp.length}）。還缺左右投打／球速／球種的：${missing.length} 人`);
console.log(missing.map(o => `${o.team}:${o.name}`).join('、'));
