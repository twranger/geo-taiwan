/* 第四單元第五章 5-3 上半部：1662 打開真正的條約（第二版全面重構：視覺化互動談判桌）
   9 件具象圖示籌碼一次展開於桌上，支援滑鼠拖曳與點選歸類到「熱蘭遮城（交給鄭成功）」或「荷蘭帆船（帶走）」。
   史實與出處完全保留自原版（USC US-China Institute、Tonio Andrade《Lost Colony》）。 */
(function () {
  'use strict';
  const root = document.getElementById('trtApp');
  if (!root) return;

  const SRC_TREATY = 'https://china.usc.edu/node/20504';
  const SRC_DATE = 'https://en.wikipedia.org/wiki/Siege_of_Fort_Zeelandia';

  const ICONS = {
    fort: '<svg viewBox="0 0 20 20"><path d="M3 17V8l3-2 4 2 4-2 3 2v9zM8 17v-4h4v4"/></svg>',
    gun: '<svg viewBox="0 0 20 20"><path d="M3 13l9-5 3 2-9 5z"/><circle cx="7" cy="14" r="2.5"/><path d="M15 8l2-2"/></svg>',
    goods: '<svg viewBox="0 0 20 20"><rect x="3" y="5" width="14" height="11" rx="2"/><path d="M3 9h14M10 5v11"/></svg>',
    debt: '<svg viewBox="0 0 20 20"><rect x="4" y="2.5" width="12" height="15" rx="1.5"/><path d="M7 7h6M7 10.5h6M7 14h4"/></svg>',
    food: '<svg viewBox="0 0 20 20"><path d="M4 11c0-3.5 3-6 6-6s6 2.5 6 6v4H4z"/><path d="M2.5 15h15"/></svg>',
    own: '<svg viewBox="0 0 20 20"><rect x="3" y="6" width="14" height="10" rx="2"/><path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6"/></svg>',
    silver: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5"/><circle cx="10" cy="10" r="3"/></svg>',
    flag: '<svg viewBox="0 0 20 20"><path d="M5 17V3l10 3.5-10 4"/></svg>',
    paper: '<svg viewBox="0 0 20 20"><path d="M5 3h7l3 3v11H5zM12 3v3h3M8 10h4M8 13h4"/></svg>'
  };

  const ITEMS = [
    { id: 'fort', side: 'z', short: '熱蘭遮城與小堡', name: '熱蘭遮城和外面的小堡壘', art: 2, why: '第 2 條：城堡、外圍的堡壘，全部交給鄭成功。' },
    { id: 'gun', side: 'z', short: '大砲與武器彈藥', name: '城裡的大砲和剩下的武器彈藥', art: 2, why: '第 2 條：大砲和剩下的作戰物資，都留給鄭成功。' },
    { id: 'goods', side: 'z', short: '公司貨物與錢', name: '荷蘭東印度公司的貨物和錢', art: 2, why: '第 2 條：公司的貨物、錢和其他財產，都交出來。這是公司的，不是個人的。' },
    { id: 'debt', side: 'z', short: '漢人欠債名單', name: '欠公司錢的漢人名單', art: 7, why: '第 7 條：哪些漢人欠公司錢、欠多少，要把名單交給鄭成功。以後由鄭成功這邊去收。' },
    { id: 'food', side: 'd', short: '回程糧食與酒', name: '回巴達維亞路上要吃的米、麵包、肉和酒', art: 3, why: '第 3 條：搭船回巴達維亞（今天印尼的雅加達）路上需要的糧食和船上用品，可以帶上船。' },
    { id: 'own', side: 'd', short: '官員私人財物', name: '官員自己的私人財物', art: 4, why: '第 4 條：私人的東西可以帶走，但要先讓鄭成功派的人檢查過，才能搬上船。' },
    { id: 'silver', side: 'd', short: '每人 200 枚銀幣', name: '每位議員 200 枚銀幣', art: 5, why: '第 5 條：28 位議員每人可以帶 200 枚銀幣（荷蘭的大銀幣），另外 20 位平民一共可以帶 1,000 枚。' },
    { id: 'flag', side: 'd', short: '旗、鼓與裝彈的槍', name: '士兵的旗子、鼓和裝好子彈的槍', art: 6, why: '第 6 條：士兵可以舉著旗、打著鼓、扛著裝好子彈的槍，排隊走出城上船。這是有面子地離開，不是被抓走。' },
    { id: 'paper', side: 'd', short: '公司檔案文件', name: '公司的檔案文件', art: 8, why: '第 8 條：公司的紀錄和文件，可以全部帶回巴達維亞。' }
  ];
  const SIDES = { z: '留在熱蘭遮城・交給鄭成功', d: '搬上荷蘭帆船・可以帶走' };

  let placed = {}, selectedId = null, lastFb = null, score = 0;

  function remaining() { return ITEMS.filter(it => !placed[it.id]); }

  function assign(id, side) {
    const it = ITEMS.find(x => x.id === id);
    if (!it || placed[id]) return;
    const ok = side === it.side;
    if (ok) score++;
    placed[id] = { ok, pick: side };
    lastFb = { ok, it };
    const rem = remaining();
    selectedId = rem.length ? rem[0].id : null;
    render();
  }

  function zoneHTML(side) {
    const list = ITEMS.filter(it => placed[it.id] && it.side === side);
    const ic = side === 'z' ? U4_IC.fort : U4_IC.ship;
    return `<div class="panel trt2-zone" data-drop="${side}">
      <h3><span>${ic}${SIDES[side]}</span><span class="num">${list.length} 件</span></h3>
      ${list.length
        ? `<ul>${list.map(it => `<li class="${placed[it.id].ok ? '' : 'fix'}"><span>${it.name}</span><span class="art">第 ${it.art} 條</span></li>`).join('')}</ul>`
        : `<p class="note" style="margin-top:12px">把上面的物品拖到這裡，或點按鈕放進來。</p>`}
    </div>`;
  }

  function render() {
    const rem = remaining();
    if (!selectedId && rem.length) selectedId = rem[0].id;
    const cur = rem.find(x => x.id === selectedId) || null;
    const done = rem.length === 0;

    let topHTML;
    if (done) {
      topHTML = `<div class="panel trt2-tray">
        <div class="trt2-tray-head">
          <h3>全部分好了！第一次就分對 <span class="num">${score} / ${ITEMS.length}</span> 件</h3>
          <button type="button" class="bigbtn alt" data-act="again">${U4_IC.refresh}重新分一次</button>
        </div>
        <p>這是一份談出來的條約：荷蘭人交出的是<b>城堡和公司的東西</b>；帶走的是<b>自己的東西、回家的糧食，還有士兵出城的尊嚴</b>。虛線框是原本分錯、已自動移回正確那一邊的項目。</p>
        <p style="margin-top:8px">想一想：這份條約是鄭成功和荷蘭人兩邊談的，住在這裡的原住民族村社沒有參加。換了新的統治者，村社的生活可能會有什麼改變？</p>
        <p class="src">出處：條約內容依英譯〈Treaty between Koxinga and the Dutch Government 1662〉（<a href="${SRC_TREATY}" target="_blank" rel="noopener">USC US-China Institute</a>），這裡用白話改寫，不是逐字翻譯。圍城的經過和 2 月 9 日離開，依 <a href="${SRC_DATE}" target="_blank" rel="noopener">Wikipedia〈Siege of Fort Zeelandia〉</a>所引 Tonio Andrade《Lost Colony》（2011）第 294 頁。條約的荷蘭文原件收藏在荷蘭海牙的國家檔案館，國立臺灣博物館有翻攝照片；照片的使用授權還沒確認，所以這裡沒有放圖。</p>
      </div>`;
    } else {
      topHTML = `<div class="panel trt2-tray">
        <div class="trt2-tray-head">
          <h3>待分配物品（還有 <span class="num">${rem.length}</span> / ${ITEMS.length} 件）</h3>
          <span class="note">點選任一件，或直接拖曳到下方兩個區域</span>
        </div>
        <div class="trt2-tokens" role="group" aria-label="選擇要分配的條約物品">
          ${rem.map(it => `<button type="button" class="trt2-tok" draggable="true" data-tok="${it.id}" aria-pressed="${it.id === selectedId}">${ICONS[it.id]}<span>${it.short}</span></button>`).join('')}
        </div>
        ${cur ? `<div class="trt2-act-bar">
          <p class="trt2-sel-title">目前選中：${cur.name}</p>
          <div class="trt2-assign">
            <button type="button" data-put="z">${U4_IC.fort}交給鄭成功</button>
            <button type="button" data-put="d">${U4_IC.ship}荷蘭人帶走</button>
          </div>
        </div>` : ''}
        ${lastFb ? `<div class="trt2-fb ${lastFb.ok ? 'ok' : 'no'}" style="margin-top:12px" aria-live="polite">
          <b>${lastFb.ok ? '放對了！' : '不對，應該是「' + SIDES[lastFb.it.side] + '」：'}</b> ${lastFb.it.why}
        </div>` : ''}
      </div>`;
    }

    root.innerHTML = `<div class="trt2-desk">${topHTML}<div class="trt2-zones">${zoneHTML('z')}${zoneHTML('d')}</div></div>`;

    /* 綁定拖曳事件 */
    root.querySelectorAll('[data-tok]').forEach(el => {
      el.addEventListener('dragstart', e => {
        selectedId = el.dataset.tok;
        e.dataTransfer.setData('text/plain', el.dataset.tok);
      });
    });
    root.querySelectorAll('[data-drop]').forEach(z => {
      z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', e => {
        e.preventDefault();
        z.classList.remove('over');
        const id = e.dataTransfer.getData('text/plain') || selectedId;
        if (id) assign(id, z.dataset.drop);
      });
    });
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tok]');
    if (t) { selectedId = t.dataset.tok; render(); return; }
    const p = e.target.closest('[data-put]');
    if (p && selectedId) { assign(selectedId, p.dataset.put); return; }
    if (e.target.closest('[data-act="again"]')) { placed = {}; score = 0; lastFb = null; selectedId = ITEMS[0].id; render(); }
  });

  render();
})();
