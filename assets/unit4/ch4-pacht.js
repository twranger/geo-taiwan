/* 第四章 #pacht：贌社——一年喊價一次，標下一個村社的生意。
   贌金數字：吳聰敏〈第 4 章 贌社〉（臺大經濟系講義，2023）。出處列在頁面最下面。 */
(function () {
  'use strict';
  const box = document.getElementById('paGame');
  if (!box) return;

  const SRC = '<a href="https://homepage.ntu.edu.tw/~ntut019/te400/bm-T4A-Pacht.pdf" target="_blank" rel="noopener">吳聰敏〈第 4 章 贌社〉（臺大經濟系講義，2023）</a>';
  if (window.cite) {
    window.cite('#pacht', SRC);
    window.cite('#pacht', '賴祥蔚《穿越臺灣趣歷史 2》〈贌社制度的起源是荷蘭嗎？還是戰國時期？〉');
  }

  const YEARS = [1646, 1647, 1650, 1654];
  /* 贌金（里耳）；null＝講義表格裡沒有這一年 */
  const V = [
    { n: '竹塹社', v: [500, 940, 2700, 1550] },
    { n: '虎尾壠社', v: [400, null, 7550, 4325] },
    { n: '諸羅山社', v: [650, 1100, 5250, 3425] },
    { n: '麻豆社', v: [690, 900, 2850, 660] },
    { n: '阿緱社', v: [380, 370, 800, 330] },
    { n: '放索社', v: [270, 170, 300, 140] }
  ];
  const fmt = n => n.toLocaleString('en-US');

  /* ---------- 喊價遊戲 ---------- */
  const selV = document.getElementById('paVillage');
  const selY = document.getElementById('paYear');
  const priceEl = document.getElementById('paPrice');
  const msg = document.getElementById('paMsg');
  const btnNext = document.getElementById('paNext');
  const btnBuy = document.getElementById('paBuy');
  const btnReset = document.getElementById('paReset');
  let vi = 3, yi = 1, price = 0, step = 0, real = 0, done = false, calls = 0;

  selV.innerHTML = V.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === vi}">${x.n}</button>`).join('');
  selY.innerHTML = YEARS.map((y, i) => `<button type="button" data-i="${i}" aria-pressed="${i === yi}">${y} 年</button>`).join('');

  function start() {
    real = V[vi].v[yi];
    if (real == null) { yi = YEARS.findIndex((_, i) => V[vi].v[i] != null); real = V[vi].v[yi]; }
    selV.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === vi)));
    selY.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === yi));
      b.disabled = V[vi].v[i] == null;
    });
    const top = Math.ceil(real * 2.4 / 100) * 100;
    step = Math.max(10, Math.round(top / 12 / 10) * 10);
    price = top; done = false; calls = 1;
    priceEl.textContent = fmt(price);
    msg.innerHTML = `${YEARS[yi]} 年五月，公司開始喊${V[vi].n}的價錢。覺得太貴就按「喊下一個價」；覺得划算，就搶先按「我要買！」`;
    btnNext.disabled = false; btnBuy.disabled = false; btnReset.hidden = true;
  }
  function end(html) {
    done = true; msg.innerHTML = html;
    btnNext.disabled = true; btnBuy.disabled = true; btnReset.hidden = false; btnReset.focus();
  }
  btnNext.addEventListener('click', () => {
    if (done) return;
    const nextP = price - step;
    calls++;
    if (nextP < real) {
      priceEl.textContent = fmt(real);
      end(`<b>被搶走了！</b>真實的 ${YEARS[yi]} 年，價錢喊到 <b>${fmt(real)} 里耳</b> 時，就有商人喊「要」，標下了${V[vi].n}一整年的生意。`);
      return;
    }
    price = nextP; priceEl.textContent = fmt(price);
    msg.textContent = `沒有人要……價錢降到 ${fmt(price)} 里耳。還要再等嗎？`;
  });
  btnBuy.addEventListener('click', () => {
    if (done) return;
    const diff = price - real;
    end(`<b>你標到了！</b>你出 ${fmt(price)} 里耳。真實的 ${YEARS[yi]} 年，${V[vi].n}是以 <b>${fmt(real)} 里耳</b> 標出去的，` +
      (diff === 0 ? '你出的價錢剛剛好。' : `你多付了 ${fmt(diff)} 里耳。等太久會被別人搶走，太早喊又會付太多——這就是喊價的難處。`));
  });
  btnReset.addEventListener('click', start);
  selV.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { vi = +b.dataset.i; start(); } });
  selY.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { yi = +b.dataset.i; start(); } });
  start();

  /* ---------- 四個年份的贌金 ---------- */
  const tabs = document.getElementById('paTabs');
  const bars = document.getElementById('paBars');
  const note = document.getElementById('paNote');
  const MAX = 7550;
  const NOTE = {
    1646: '一開始，每個村社的價錢都不到 700 里耳。',
    1647: '價錢慢慢往上漲。',
    1650: '漲到最高！那幾年中國在打仗，福建的鹿肉變貴，商人覺得標下村社比較好賺，就出更高的價錢。',
    1654: '價錢掉下來了。鹿越打越少，最多鹿的地方也從麻豆、諸羅山往北移到虎尾壠。'
  };
  let ty = 2;
  tabs.innerHTML = YEARS.map((y, i) => `<button type="button" data-i="${i}" aria-pressed="${i === ty}">${y}</button>`).join('');
  function draw() {
    tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === ty)));
    bars.innerHTML = V.map(x => {
      const v = x.v[ty];
      return `<div class="pa-row"><span class="pa-lab">${x.n}</span><span class="pa-track">` +
        (v == null ? '<em>沒有紀錄</em>' : `<i style="width:${(v / MAX * 100).toFixed(1)}%"></i><b>${fmt(v)}</b>`) + '</span></div>';
    }).join('');
    note.textContent = NOTE[YEARS[ty]];
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ty = +b.dataset.i; draw(); } });
  draw();
})();
