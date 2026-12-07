/* pingpu.html — 平埔族群去哪裡了？資料在 pingpu.json，數字出處見 docs/ 筆記。 */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt = n => n.toLocaleString('en-US');
const NS = 'http://www.w3.org/2000/svg';
const press = (btns, on) => btns.forEach(b => b.setAttribute('aria-pressed', b === on ? 'true' : 'false'));
let D;

fetch('assets/pingpu/pingpu.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  D = d;
  sources(); saying(); marry(); villages(); form(); map(); path();
}).catch(() => {
  $$('.state').forEach(el => { el.classList.add('err'); el.textContent = '資料沒有載入成功。請檢查網路，再重新整理一次這一頁。'; });
});

function srcText(id) {
  const [t, u] = D.sources[id];
  return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
}
function sources() {
  $$('[data-src]').forEach(el => { el.innerHTML = srcText(el.dataset.src); });
  if (window.cite) { window.cite.collect(); Object.keys(D.sources).forEach(k => window.cite('*', srcText(k))); }
}

/* 1. 唐山媽 */
function saying() {
  const fb = $('#sayFb'), btns = $$('#sayPoll button');
  const say = {
    qing: '很多人也這樣猜。往右邊去查查看，清朝的文獻裡有沒有這句話。',
    jp: '有可能嗎？往右邊去查查看，日治時代收集的俗語裡有沒有。',
    new: '你猜對了方向。往右邊去查查看，舊資料裡到底有沒有。'};
  btns.forEach(b => b.addEventListener('click', () => { press(btns, b); fb.textContent = say[b.dataset.v]; }));
  const ul = $('#dbList'); let done = 0;
  ul.innerHTML = D.dbs.map((d, i) => `<li><span><b>${esc(d.n)}</b><small>${esc(d.what)}</small></span>
    <button type="button" class="ghost" data-i="${i}">查查看</button><span class="res" aria-live="polite"></span></li>`).join('');
  $$('button', ul).forEach(b => b.addEventListener('click', () => {
    const li = b.closest('li'), res = li.querySelector('.res');
    b.disabled = true; b.textContent = '查過了';
    res.innerHTML = `<span class="w">找到意思相近的句子：</span>0 筆`;
    if (++done === D.dbs.length) $('#dbFb').innerHTML = '三個地方都找不到。研究者說，這句話在清朝和日治時代的文獻裡都查不到，是 1990 年代以後才流行起來的。<span class="soft">找不到，不代表一定沒有人說過；但想說「以前的人都這樣講」，就要拿得出以前的紀錄。</span>';
  }));
}

/* 2. 點點圖：從哪一邊看 */
function marry() {
  const box = $('#dots'), big = $('#dotsBig'), say = $('#dotsSay'), btns = $$('#marry .seg button');
  const M = D.marry;
  const V = {
    pp: {n: 99, cols: 11, on: M.pp, cls: '', big: `每 3 個平埔族人，大約 <b>1</b> 個和漢人結婚`,
      say: '1930 年代，結婚的平埔族女性大約四成嫁給漢人或招漢人入贅，男性大約三成娶了漢人。對平埔族來說，和漢人結婚是很常見的事。'},
    fu: {n: 1000, cols: 40, on: M.fu, cls: 'han', big: `每 1,000 個福佬人，<b>不到 5</b> 個和平埔族結婚`,
      say: '圖上亮起來的 5 個點是「最多」。平埔族 1943 年大約 6 萬人，福佬人卻多了好幾十倍，大部分福佬人身邊根本沒有平埔族的對象。'},
    ke: {n: 1000, cols: 40, on: M.ke, cls: 'han', big: `每 1,000 個客家人，<b>不到 10</b> 個和平埔族結婚`,
      say: '客家人比福佬人多一點，但也不到百分之一。如果「大部分臺灣人都有平埔族的血統」，這個比例要高很多才說得通。'}};
  function show(k) {
    const v = V[k];
    box.className = 'dots ' + v.cls;
    box.style.gridTemplateColumns = `repeat(${v.cols},minmax(0,1fr))`;
    box.style.maxWidth = k === 'pp' ? '340px' : '520px';
    // 亮點分散放，避免看起來像排在一起的一塊
    const on = new Set(); const step = v.n / v.on;
    for (let i = 0; i < v.on; i++) on.add(Math.floor(i * step + step / 2));
    box.innerHTML = Array.from({length: v.n}, (_, i) => `<i${on.has(i) ? ' class="on"' : ''}></i>`).join('');
    box.setAttribute('aria-label', `${v.n} 個點裡亮了 ${v.on} 個`);
    big.innerHTML = v.big; say.textContent = v.say;
  }
  btns.forEach(b => b.addEventListener('click', () => { press(btns, b); show(b.dataset.side); }));
  show('pp');
  // 隨便配對的村子（示意）
  const r = $('#simR'), bars = $('#simBars');
  function sim() {
    const p = +r.value, h = 100 - p;
    $('#simN').textContent = p; $('#simH').textContent = h;
    const a = Math.round(h / 99 * 100), b = Math.round((p) / 99 * 100);
    bars.innerHTML = `<div class="sbar pp"><span class="t">平埔族的另一半是漢人</span><span class="tr"><i style="width:${a}%"></i></span><b>${a}%</b></div>
      <div class="sbar han"><span class="t">漢人的另一半是平埔族</span><span class="tr"><i style="width:${b}%"></i></span><b>${b}%</b></div>`;
  }
  r.addEventListener('input', sim); sim();
}

/* 3. 八個村子 */
function villages() {
  const box = $('#vil'), fb = $('#vilFb'), V = D.villages;
  const mx = 100;
  box.innerHTML = `<div class="vrow head" aria-hidden="true"><span>平埔族人和漢人結婚</span><span></span><span>漢人和平埔族人結婚</span></div>` +
    V.map((v, i) => `<div class="vrow"><span class="vb l"><i style="width:${v.pp / mx * 100}%"></i><b>${v.pp}%</b></span>
      <button type="button" data-i="${i}" aria-pressed="false">${esc(v.n)}</button>
      <span class="vb r"><i style="width:${v.han / mx * 100}%"></i><b>${v.han}%</b></span></div>`).join('');
  const btns = $$('button', box);
  btns.forEach(b => b.addEventListener('click', () => {
    press(btns, b); const v = V[+b.dataset.i];
    const where = {頂清水: '宜蘭五結', 新港社: '苗栗後龍', 後壠南社: '苗栗後龍', 岸裡大社: '臺中神岡', 吉貝耍: '臺南東山', 番仔田: '臺南官田（今天叫隆田）', 頭社: '臺南大內', 老埤: '屏東內埔'}[v.n];
    let t = `${v.n}在今天的${where}，是${v.g}的村子。村裡的平埔族人，${v.pp}% 和漢人結婚；村裡的漢人，${v.han}% 和平埔族人結婚。`;
    if (v.n === '岸裡大社') t += '這裡的平埔族只剩一百多人，四周幾乎都是漢人，所以平埔族人很多和漢人結婚；漢人那邊卻幾乎看不出來。';
    if (v.n === '吉貝耍') t += '這裡反過來：村裡的漢人很少，一半和平埔族人結婚。人少的那一群，比較常和另一群人結婚。';
    if (v.n === '後壠南社') t += '這個社只有一百多人，八成和漢人結婚，旁邊一千人的新港社，四十年裡和它只結了三對夫妻。';
    fb.textContent = t;
  }));
}

/* 4. 1956 年普查表 */
function form() {
  const card = $('#formCard'), res = $('#formRes'), btns = $$('#form .seg button');
  function show(id) {
    const T = D.form.towns.find(t => t.id === id);
    card.innerHTML = `<h3>你是 1956 年住在${esc(T.n)}的平埔族人</h3>
      <p class="hint">日治時代，你家的戶口簿寫的是「熟」。普查員來到你家，問你的祖籍要填什麼。</p>
      <div class="sheet" role="group" aria-label="普查表">
        <div class="row"><span>籍別</span><span>臺灣省</span></div>
        <div class="row"><span>祖籍</span><div class="cells">${T.opts.map(o => `<button type="button" aria-pressed="false">${esc(o)}</button>`).join('')}</div></div>
      </div>`;
    res.innerHTML = `<h3>先在左邊的普查表上選一格</h3><p class="hint">選好以後，這裡會出現 1956 年這個鄉真正的普查結果。</p>`;
    const cells = $$('.cells button', card);
    cells.forEach(b => b.addEventListener('click', () => { press(cells, b); answer(T, b.textContent); }));
  }
  function answer(T, pick) {
    const mx = Math.max(T.y35, ...T.res.map(r => r[1]));
    const isPP = pick === '平埔', hit = T.res.find(r => r[0] === pick);
    let lead;
    if (isPP) lead = '你寫了「平埔」。可是三年後印出來的統計表沒有這一格，你被算進「族系未詳」。';
    else if (hit) lead = `你選了「${pick}」，這個鄉很多人也被這樣填。從此，你在統計上就不是平埔族了。`;
    else lead = `你選了「${pick}」。也有平埔族人這樣填，從此在統計上就和漢人分不開了；書裡沒有算出這個鄉有多少人這樣填。`;
    const row = (t, v, cls, mine) => `<div class="rbar ${cls}"><span class="t${mine ? ' mine' : ''}">${esc(t)}${mine ? '（你選的）' : ''}</span><span class="tr"><i style="width:${v / mx * 100}%"></i></span><b>${fmt(v)}</b></div>`;
    res.innerHTML = `<h3>${esc(T.n)}的真實結果</h3><p>${esc(lead)}</p>
      <div class="rbars">${row('1935 年日本人普查：平埔族', T.y35, 'y35')}
      ${T.res.map(r => row('1956 年：' + r[0], r[1], '', r[0] === pick || (isPP && r[0].startsWith('族系未詳')))).join('')}</div>
      <p class="note">${esc(T.note)}</p>`;
  }
  btns.forEach(b => b.addEventListener('click', () => { press(btns, b); show(b.dataset.town); }));
  show('manzhou');
}

/* 5. 地圖 */
const STORY = {
  '萬巒': '1956 年說自己是平埔的人，比 1935 年的平埔族還多。可能有人搬進來，也可能是普查員照實寫下「平埔」。統計表看不出原因。',
  '內埔': '1935 年有將近兩千個平埔族人，1956 年寫「平埔」的只剩 31 人。隔壁的萬巒卻變多了。同一年、同一種表格，不同的普查員、不同的家庭，填出來就差這麼多。',
  '六龜': '1956 年還有 2,500 人說自己是平埔族，大部分人都沒有換掉身分。',
  '富里': '1935 年是表上平埔族最多的鄉。1956 年還有一千五百多人寫「平埔」，大約一半。',
  '玉里': '1956 年寫「平埔」的人比 1935 年的平埔族還多。',
  '滿州': '這裡的人很多被寫成排灣族、阿美族，後來登記成「平地山胞」。去上面的普查表選選看。',
  '魚池': '大部分人被寫成「曹族」，後來登記成平地山胞。他們今天已經正名為邵族。',
  '水里（當時叫水裡）': '1956 年有 73 人寫「平埔」。到 1959 年，這裡的平地山胞有 90 人，九族卻只有 1 人，表示寫「平埔」的人後來登記成了山胞。'};
const TAINAN = '這裡是西拉雅族的老家，1956 年臺南縣全縣還有六千多人說自己是平埔族。1957 年第一道「日治寫『熟』的人可以登記成平地山胞」的公文，只發給屏東、苗栗、臺東、花蓮，沒有發給臺南縣；第二道公文有發副本給各縣，可是兩道公文都在登記期限過了以後才發。';
function map() {
  const M = D.map, [L0, L1, B0, B1] = M.box, W = M.w, H = M.h;
  const px = ll => [(ll[0] - L0) / (L1 - L0) * W, (B1 - ll[1]) / (B1 - B0) * H];
  const R = v => Math.sqrt(v) * 1.0;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'pm'); svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', '平埔族人口地圖');
  svg.innerHTML = `<image href="${M.img}" x="0" y="0" width="${W}" height="${H}"/>`;
  const towns = D.towns.slice().sort((a, b) => Math.max(b.p35 || 0, b.u56 || b.u56min) - Math.max(a.p35 || 0, a.u56 || a.u56min));
  const gs = [];
  towns.forEach(t => {
    const [x, y] = px(t.ll), g = document.createElementNS(NS, 'g');
    const r35 = t.p35 ? R(t.p35) : 0, r56 = t.u56 != null ? R(t.u56) : R(t.u56min), rr = Math.max(r35, r56, 9);
    g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0');
    g.setAttribute('aria-label', t.n + (t.p35 != null ? `，1935 年平埔族 ${t.p35} 人，1956 年族系未詳 ${t.u56} 人` : '，1956 年族系未詳超過 500 人'));
    g.innerHTML = `<circle class="pm-hit" cx="${x}" cy="${y}" r="${rr + 8}"/>` +
      (t.u56min ? `<circle class="pm-min" cx="${x}" cy="${y}" r="${r56}"/>` : (t.u56 ? `<circle class="pm-c56" cx="${x}" cy="${y}" r="${Math.max(r56, 2.5)}"/>` : '')) +
      (r35 ? `<circle class="pm-c35" cx="${x}" cy="${y}" r="${Math.max(r35, 3)}"/>` : '') +
      `<circle class="pm-ring" vector-effect="non-scaling-stroke" cx="${x}" cy="${y}" r="${rr + 4}"/>`;
    g.dataset.n = t.n; t.g = g; t.xy = [x, y]; t.rr = rr;
    g.addEventListener('click', () => pick(t));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(t); } });
    svg.appendChild(g); gs.push(g);
  });
  const labs = document.createElementNS(NS, 'g'); svg.appendChild(labs);
  const box = $('#mapBox'); box.innerHTML = ''; box.appendChild(svg);
  const FEAT = ['萬巒', '內埔', '六龜', '富里', '滿州', '魚池', '大內'];
  const chips = $('#tChips');
  chips.innerHTML = FEAT.map(n => `<button type="button" aria-pressed="false">${n}</button>`).join('');
  const cb = $$('button', chips);
  cb.forEach(b => b.addEventListener('click', () => pick(D.towns.find(t => t.n === b.textContent))));
  let fs = 30, zoomed = false, sel = null;
  // 放大時標出所有鄉鎮；全臺灣只標幾個重點。名字互相壓到就跳過。
  let vbw = W;
  function label() {
    const cw = svg.getBoundingClientRect().width; fs = 13 * vbw / (cw || 536);
    const list = zoomed ? D.towns.slice().sort((a, b) => (b === sel) - (a === sel) || b.rr - a.rr) : D.towns.filter(t => FEAT.includes(t.n) || t === sel);
    const boxes = [], out = [];
    list.forEach(t => {
      const [x, y] = t.xy, left = x > W * 0.62, n = t.n.replace(/（.*/, ''), w = n.length * fs * 1.02, r = t.rr * (zoomed ? 1 : 1);
      const x0 = left ? x - r - 6 - w : x + r + 6, bx = [x0, y - fs * .6, x0 + w, y + fs * .5];
      if (boxes.some(b => b[0] < bx[2] && bx[0] < b[2] && b[1] < bx[3] && bx[1] < b[3])) return;
      boxes.push(bx);
      out.push(`<text class="pm-lab" x="${left ? x - r - 6 : x + r + 6}" y="${y + fs * .35}" text-anchor="${left ? 'end' : 'start'}" style="font-size:${fs}px;stroke-width:${fs / 7}px">${esc(n)}</text>`);
    });
    labs.innerHTML = out.join('');
  }
  label(); addEventListener('resize', () => label());
  // 放大：三個視窗的長寬比和整張地圖一樣，才不會留白
  const VIEW = {all: [L0, B1, L1 - L0], south: [120.12, 23.33, 0.8], east: [120.85, 24.16, 0.9]};
  const vb = $$('#map .seg button');
  vb.forEach(b => b.addEventListener('click', () => {
    press(vb, b); const [lo, la, span] = VIEW[b.dataset.view];
    const [x, y] = px([lo, la]), w = span / (L1 - L0) * W, h = w * H / W;
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); vbw = w; zoomed = b.dataset.view !== 'all'; label();
  }));
  function pick(t) {
    gs.forEach(g => g.classList.toggle('on', g === t.g));
    press(cb, cb.find(b => b.textContent === t.n));
    sel = t; label();
    const c = $('#tCard');
    if (t.u56min) {
      c.innerHTML = `<h3>${esc(t.n)}</h3><p class="cty">${esc(t.c)}</p>
        <p class="t">1956 年說自己是「平埔」的人<b>超過 500 人</b>。書裡沒有列出確切數字，也沒有這裡 1935 年的數字，所以地圖上只畫虛線圈。</p>
        ${t.c === '臺南' ? `<p class="t">${esc(TAINAN)}</p>` : ''}`;
      return;
    }
    const mx = Math.max(t.p35, t.u56, 1);
    const bar = (lab, v, cls) => `<div class="rbar ${cls}"><span class="t">${lab}</span><span class="tr"><i style="width:${v / mx * 100}%"></i></span><b>${fmt(v)}</b></div>`;
    c.innerHTML = `<h3>${esc(t.n)}</h3><p class="cty">${esc(t.c)}</p>
      <div class="rbars">${bar('1935 年：平埔族', t.p35, 'y35')}${bar('1956 年：說自己是「平埔」', t.u56, '')}</div>
      <p class="t">${esc(STORY[t.n] || (t.u56 < t.p35 / 4 ? '1956 年說自己是平埔族的人少了很多。其他人可能被寫成福建、廣東或九族之一，也可能搬走了。' : '1956 年還有不少人說自己是平埔族。'))}</p>
      ${t.est ? '<p class="est">1935 年數字是用更小的地區資料換算的。</p>' : ''}`;
  }
  // 全臺灣加起來
  const T = D.totals, mx = T[0].v;
  $('#funnel').innerHTML = `<div class="fun">${T.map(t => `<div><span><span class="y">${t.y}</span><span class="v">${t.approx ? '約 ' : ''}${fmt(t.v)}</span> 人</span>
    <span class="tr"><i style="width:${t.v / mx * 100}%"></i></span><small>${esc(t.t)}</small></div>`).join('')}</div>`;
}

/* 6. 身分的路 */
function path() {
  $('#tl').innerHTML = D.timeline.map(t => `<li${t.y === '1994' ? ' class="key94"' : ''}><span class="y">${esc(t.y)}</span><p>${esc(t.t)}</p></li>`).join('');
  const box = $('#claims'), C = D.claims;
  box.innerHTML = C.slice(0, 2).map((c, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(c.n)}<span>${esc(c.t)}</span></button>`).join('');
  const btns = $$('button', box);
  btns.forEach(b => b.addEventListener('click', () => {
    press(btns, b);
    $('#claimFb').innerHTML = `<div class="answer"><b>${esc(C[2].n)}</b>${esc(C[2].t)}</div>`;
  }));
}
})();
