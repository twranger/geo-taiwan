/* 第四單元第六章：同一段歷史，不同的說法（第二版全面重構）
   6-1 同一個人、同一件事，好多種叫法（#words）：5 種歷史立場「戴眼鏡」即時連動造句＋三組詞庫
   6-2 鄭成功真的來過這裡嗎？（#legend）：地形地圖＋形狀雙編碼印章＋真實航線與傳說擴散弧線
   6-3 史料偵探（#sources）：三層可信度歸檔桌＋查證三問進度表
   （6-4 史料實境位於 assets/unit4/ch6-timewalk.js）
   史實與出處完全保留（周婉窈《少年臺灣史》、中研院臺史所翁佳音等）。 */
(function () {
  'use strict';

  /* =========================================================
     6-1 多視角語彙工作室（#words）
     ========================================================= */
  (function () {
    if (!$('#wdTabs')) return;
    const S1 = '周婉窈《少年臺灣史》第二篇 1', S3 = '周婉窈《少年臺灣史》第二篇 3', S4 = '周婉窈《少年臺灣史》第二篇 4';
    const KF = '<a href="koxinga-faces.html">「好多個鄭成功」</a>';
    const G = {
      state: {
        q: '400 年前，鄭成功效忠的那個國家，要怎麼叫？',
        terms: [
          { w: '明朝', who: '後來的人、大部分的課本和書', say: '回頭看歷史的說法', x: '後來的人把中國的歷史排成一個朝代接一個朝代：唐朝、宋朝、明朝、清朝。這是站在後面回頭看，才看得出「朝代換了」。', src: S1 },
          { w: '明國、大明', who: '那個時候的人自己', say: '當時的人自己的說法', x: '當時的人說自己的國家是「大明」，對外說自己是「明國人」。他們不會說自己是「明朝人」，因為沒有人知道自己的國家後來會被換掉。《少年臺灣史》選這種寫法，想更接近當時的樣子。', src: S1 },
          { w: '中國', who: '今天的人', say: '用今天的眼光看過去', x: '用「中國人」來指一個從古到今一直延續的民族，大約是清國末年才開始的。所以說「中國人陳第來到臺灣」，是用今天的說法講 400 年前的人。', src: S1 }
        ]
      },
      man: {
        q: '這個人，有幾個名字？',
        terms: [
          { w: '鄭福松', who: '家人', say: '小時候的名字', x: '1624 年他在日本平戶出生，小名叫福松。爸爸鄭芝龍是海商，媽媽是日本人田川氏。', src: S3 },
          { w: '鄭森', who: '爸爸和老師', say: '讀書時的名字', x: '7 歲時被接回福建老家，改名「森」，讀書準備考科舉。', src: S3 },
          { w: '朱成功', who: '南明的隆武帝（唐王）', say: '皇帝送的名字', x: '清兵打進來以後，明國的皇族在南方繼續抵抗。唐王很欣賞他，把皇帝的姓「朱」送給他，還給他取名「成功」。在當時，他的名字是朱成功。', src: S3 },
          { w: '國姓爺', who: '他自己和身邊的人', say: '當時大家怎麼叫他', x: '他不敢直接用皇帝的姓，就自稱「國姓」；大家尊稱他「國姓爺」。和荷蘭人談判時，他堅持條約上要寫「大明招討大將軍國姓」。', src: S3 },
          { w: 'Koxinga', who: '荷蘭人和其他西方人', say: '外國人聽到的名字', x: '他的軍隊大多講閩南語，「國姓爺」唸作 Kok-sèng-iâ。荷蘭人照聲音寫成 Koxinga，今天的外國書也這樣叫他。', src: S3 },
          { w: '鄭成功', who: '清國的人，後來大家沿用', say: '敵人那一邊的叫法', x: '清國不承認明國皇帝送他的姓，就用他本來的姓叫他「鄭成功」。後來的人一直這樣叫，課本也是。', src: S3 },
          { w: '開臺聖王', who: '拜他的民眾', say: '變成神明以後的名字', x: '他死後，有些人把他當神明拜，叫他「開臺聖王」。名字裡的「開臺」，在「那件事」這一組會再看到。', src: KF }
        ]
      },
      act: {
        q: '1661 年他帶兵到臺灣這件事，要怎麼說？',
        terms: [
          { w: '收復、復臺', who: '1960 年代的紀念活動、中國大陸到今天', say: '「復」是拿回來', x: '說「拿回來」，意思是臺灣本來就是他的、或本來就屬於中國。可是那時候，澎湖屬於明國，臺灣不是明國的領土。', src: S1 + '；' + KF },
          { w: '開臺', who: '過去的歷史書、民間信仰', say: '「開」是第一個打開', x: '這是從漢人的角度看，好像臺灣是從他開始的。可是原住民族早就在這裡住了幾千年，荷蘭人也已經在這裡 38 年了。', src: S4 },
          { w: '來臺', who: '2023、2024 年政府的祭典', say: '「來」只說他來了', x: '這個字不說他是拿回來、還是打開，只說他來了。這樣就完全公平了嗎？', src: KF },
          { w: '攻臺', who: '《少年臺灣史》這類歷史研究', say: '用武力打進來', x: '作者認為，國姓爺攻打臺灣和荷蘭人占領大員其實很像：都是用比較強的武力進來，再一步一步控制島上原本的人。', src: S4 },
          { w: '失去福爾摩沙', who: '荷蘭人', say: '輸掉的那一方', x: '對荷蘭東印度公司來說，這是丟掉了一個殖民地。1675 年荷蘭出了一本書叫《被遺忘的福爾摩沙》，替戰敗的長官揆一說話，怪公司沒有好好派援軍。', src: S3 }
        ]
      }
    };

    const SL = [
      { k: 'A', lab: '哪一國', opts: [['明朝', 'state', 0], ['明國', 'state', 1], ['中國', 'state', 2]] },
      { k: 'B', lab: '誰', opts: [['鄭成功', 'man', 5], ['朱成功', 'man', 2], ['國姓爺', 'man', 3], ['Koxinga', 'man', 4]] },
      { k: 'C', lab: '做了什麼', opts: [['收復了', 'act', 0], ['開拓了', 'act', 1], ['來到了', 'act', 2], ['攻下了', 'act', 3]] }
    ];
    const PRESETS = [
      { n: '1661 年大明軍民', A: 1, B: 2, C: 3 },
      { n: '荷蘭東印度公司', A: 1, B: 3, C: 3 },
      { n: '過去的紀念活動', A: 0, B: 0, C: 0 },
      { n: '民間信仰角度', A: 0, B: 0, C: 1 },
      { n: '2023–24 政府祭典', A: 0, B: 0, C: 2 }
    ];

    const pick = { A: 1, B: 2, C: 3 };
    let activePreset = 0;

    function buildStudio() {
      $('#wdPresets').innerHTML = PRESETS.map((p, i) =>
        `<button type="button" data-pr="${i}" aria-pressed="${i === activePreset}">${p.n}</button>`).join('');
      $('#wdSlots').innerHTML = SL.map(s => `<div class="wd-slot" role="group" aria-label="${s.lab}"><span>${s.lab}</span>${s.opts.map((o, i) => `<button type="button" data-s="${s.k}" data-i="${i}" aria-pressed="${pick[s.k] === i}">${o[0]}</button>`).join('')}</div>`).join('');
      const w = k => SL.find(s => s.k === k).opts[pick[k]];
      $('#wdSent').innerHTML = `「1661 年，<b>${w('A')[0]}</b>的<b>${w('B')[0]}</b><b>${w('C')[0]}</b>臺灣。」`;
      $('#wdNotes').innerHTML = ['A', 'B', 'C'].map(k => {
        const [x, gg, i] = w(k), t = G[gg].terms[i];
        return `<li><b>${x.replace(/了$/, '')}</b>${t.say}（${t.who}）</li>`;
      }).join('');
    }
    $('#wdPresets').addEventListener('click', e => {
      const b = e.target.closest('[data-pr]');
      if (!b) return;
      activePreset = +b.dataset.pr;
      const p = PRESETS[activePreset];
      pick.A = p.A; pick.B = p.B; pick.C = p.C;
      buildStudio();
    });
    $('#wdSlots').addEventListener('click', e => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      pick[b.dataset.s] = +b.dataset.i;
      activePreset = PRESETS.findIndex(p => p.A === pick.A && p.B === pick.B && p.C === pick.C);
      buildStudio();
    });
    buildStudio();

    /* 下方三組詞庫深入查閱 */
    let g = 'state', sel = 0;
    function drawDict() {
      const T = G[g];
      $('#wdQ').textContent = T.q;
      $('#wdTerms').innerHTML = T.terms.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${i === sel}"><b>${t.w}</b><span>${t.say}</span></button>`).join('');
      const t = T.terms[sel];
      $('#wdCard').innerHTML = `<h3>${t.w}</h3><p class="wd-who"><span>誰這樣說</span>${t.who}</p><p>${t.x}</p><p class="src">出處：${t.src}</p>`;
    }
    $('#wdTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-g]');
      if (!b) return;
      g = b.dataset.g; sel = 0;
      $$('#wdTabs [data-g]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      drawDict();
    });
    $('#wdTerms').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { sel = +b.dataset.i; drawDict(); } });
    drawDict();
  })();

  /* =========================================================
     6-2 鄭成功真的來過這裡嗎？（#legend）
     ========================================================= */
  (function () {
    if (typeof d3 === 'undefined' || !$('#lgSvg')) return;
    let declT = 0, ms = [], cur = null;
    const lm = reliefMap('#lgSvg', {
      crop: [119.3, 122.1, 21.85, 25.4], maxZoom: 6,
      onZoom: () => { cancelAnimationFrame(declT); declT = requestAnimationFrame(() => declutterLabels(lm.svg.node(), ms, cur ?? -1)); }
    });
    zoomButtons($('#lgBox'), lm, [
      { label: '全臺', home: true },
      { label: '臺南赤崁', lon: 120.2, lat: 23.08, k: 3.5 },
      { label: '北部傳說', lon: 121.6, lat: 24.95, k: 3.5 }
    ]);

    const LG = [
      { n: '臺南（鹿耳門、赤崁）', lo: 120.19, la: 23.02, s: 'r', ans: 'f', story: '1661 年，鄭成功的船隊從鹿耳門開進台江內海，在赤崁設立承天府。1662 年雙方簽約，荷蘭人交出熱蘭遮城、離開臺灣。', why: '這是歷史事實。荷蘭人和鄭氏雙方都留下了紀錄。' },
      { n: '澎湖', lo: 119.6, la: 23.57, s: 't', ans: 'f', story: '鄭成功從金門出發，先到澎湖，再渡海進攻臺灣。', why: '這是歷史事實，課本 p.93 的地圖畫的就是這條路線。' },
      { n: '龜山島（宜蘭）', lo: 121.95, la: 24.84, s: 'l', ans: 'l', story: '鄭成功的軍隊走到宜蘭海邊，一隻烏龜精對著岸邊吐霧氣，好像要吞掉士兵。鄭成功命人開大砲，烏龜精沉進海裡，再浮出來就變成了龜山島。', why: '這是傳說。根據記載，鄭成功從來沒有去過宜蘭。龜山島其實是一座火山島。' },
      { n: '鶯歌石、鳶山（新北）', lo: 121.36, la: 24.95, s: 'l', ans: 'l', story: '大漢溪兩岸住著鶯哥鳥精和老鷹精，會吐出毒霧擋住軍隊。鄭成功開砲打斷了牠們的頭，就變成了今天的鶯歌石和鳶山。', why: '這是傳說。鄭成功沒有到過臺灣北部。鶯歌石和鳶山的樣子像鳥，人們就用故事來解釋它們的形狀。' },
      { n: '劍潭（臺北）', lo: 121.523, la: 25.083, s: 't', ans: 'l', story: '潭裡有妖怪興風作浪，鄭成功把寶劍投進潭裡鎮住牠，所以這裡叫做「劍潭」。', why: '這是傳說。另外還有一個說法，說是荷蘭人把劍插在潭邊的樹上。兩個故事都找不到可靠的紀錄。' },
      { n: '鐵砧山（臺中大甲）', lo: 120.637, la: 24.358, s: 'r', ans: 'l', story: '軍隊走到山上找不到水，鄭成功把劍插進地裡，泉水就冒了出來。這口井叫做「國姓井」，也叫「劍井」。', why: '這是傳說。根據記載，鄭成功本人沒有到過大甲。把井叫做國姓井，是人們紀念他的方式。' }
    ];
    const got = {};
    const C = { f: '#0072B2', l: '#a33862', q: '#75858c' };
    const real = lm.g.append('g').attr('class', 'lg-real').style('display', 'none');
    const fxG = lm.g.append('g');
    ms = LG.map((p, i) => marker(lm, p.lo, p.la, {
      label: p.n, color: C.q, r: 9, side: p.s, onClick: () => show(i, false)
    }));

    function prog() {
      const n = Object.keys(got).length, ok = Object.values(got).filter(Boolean).length;
      $('#lgProg').innerHTML = LG.map((p, i) => `<button type="button" data-i="${i}" class="${i === cur ? 'on ' : ''}${i in got ? (LG[i].ans === 'f' ? 'f' : 'l') : ''}">${p.n.replace(/（.*）/, '')}</button>`).join('') +
        `<span>${n < LG.length ? `已鑑定 ${n} / ${LG.length}` : `答對 ${ok} / ${LG.length}`}</span>`;
    }
    function verdict(i) {
      const p = LG[i], ok = got[i];
      const nextIdx = LG.findIndex((_, k) => !(k in got));
      return `<p class="lg-v" style="color:${ok ? 'var(--leaf)' : 'var(--typhoon)'}">${ok ? '答對了！' : '不對喔！'}</p><p>${p.why}</p>` +
        (nextIdx >= 0 ? `<div class="u4-nav-row"><button type="button" class="bigbtn alt" data-go="${nextIdx}">鑑定下一個：${LG[nextIdx].n.replace(/（.*）/, '')}${U4_IC.next}</button></div>` : '');
    }
    function show(i, fly) {
      cur = i;
      const p = LG[i];
      ms.forEach((m, k) => m.classed('sel', k === i));
      if (fly) lm.flyTo(p.lo, p.la, 3.2);
      $('#lgCard').innerHTML = `<h3>${p.n}</h3><p class="lg-story">「${p.story}」</p>` +
        (i in got ? verdict(i) : `<p style="font-weight:700">幫這個故事蓋上鑑定章：</p><div class="lg-btns"><button type="button" class="bigbtn cta" data-a="f" style="background:${C.f}">歷史事實</button><button type="button" class="bigbtn cta" data-a="l" style="background:${C.l}">傳說</button></div>`);
      prog();
      requestAnimationFrame(() => declutterLabels(lm.svg.node(), ms, cur));
    }

    $('#lgCard').addEventListener('click', e => {
      const g = e.target.closest('[data-go]');
      if (g) { show(+g.dataset.go, true); return; }
      const b = e.target.closest('[data-a]');
      if (!b || cur == null || cur in got) return;
      const p = LG[cur];
      got[cur] = b.dataset.a === p.ans;
      const dot = ms[cur].select('.dot');
      if (p.ans === 'l') {
        dot.remove();
        ms[cur].insert('path', 'text').attr('class', 'mk-shape dot').attr('d', 'M0,-10 L10,0 L0,10 L-10,0 Z').attr('fill', C.l);
      } else {
        dot.attr('fill', C.f);
      }
      mapRipple(fxG, ...lm.P(p.lo, p.la), p.ans === 'f' ? C.f : C.l, 32);
      show(cur, false);
      if (Object.keys(got).length === LG.length) setTimeout(finish, 500);
    });
    $('#lgProg').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) show(+b.dataset.i, true); });

    function finish() {
      real.style('display', null);
      lm.home();
      const a = lm.P(119.3, 24.2), b = lm.P(119.6, 23.57), c = lm.P(120.13, 23.05);
      real.selectAll('*').remove();
      const d = `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2 + 28},${(a[1] + b[1]) / 2} ${b[0]},${b[1]} Q${(b[0] + c[0]) / 2},${(b[1] + c[1]) / 2 - 20} ${c[0]},${c[1]}`;
      animateRoute(real, d, { color: '#0072B2', duration: 1000, width: 4.5, ship: true });
      const t = lm.P(120.25, 23.05);
      real.append('ellipse').attr('cx', t[0]).attr('cy', t[1]).attr('rx', 36).attr('ry', 48).attr('class', 'lg-area');
      /* 從臺南向外輻射的虛線「傳說傳播線」 */
      LG.filter(x => x.ans === 'l').forEach(p => {
        real.append('path').attr('class', 'lg-spread').attr('d', pxCurve(t, lm.P(p.lo, p.la), -0.14));
      });
      const tl = lm.P(119.36, 24.14);
      real.append('text').attr('x', tl[0]).attr('y', tl[1]).attr('class', 'lg-rt').text('從金門出發（真實航線）');

      $('#lgCard').innerHTML += `<div class="lg-end"><h3>鄭成功真正走過的地方</h3>
        <p>鄭成功 1661 年 4 月來到臺灣，隔年 6 月就病逝了，在臺灣只待了一年多，大部分時間都在<b>臺南一帶</b>（藍色範圍）。紫色虛線是後來傳說隨著移民往北流傳的樣子：</p>
        <ul><li>人們很敬佩他，後來還把他當作神明，稱他「開臺聖王」。</li><li>用英雄的故事，來解釋長得很特別的石頭、山和島嶼。</li><li>鄭氏的部隊和後來的移民到各地開墾，把他的故事也帶了過去。</li></ul>
        <div class="qbox"><b>想一想</b>傳說不是真的發生過，那它還有沒有價值？</div></div>`;
    }

    prog();
    show(0, false);
  })();

  /* =========================================================
     6-3 史料偵探：三層可信度歸檔桌（#sources）
     ========================================================= */
  (function () {
    if (!$('#sdTabs')) return;
    const T = [
      { id: 1, name: '當時的人留下的紀錄', col: '#0072B2' },
      { id: 2, name: '後來的人研究整理', col: '#007554' },
      { id: 3, name: '沒寫出處的說法', col: '#c45100' }
    ];
    const CASES = {
      army: {
        claim: '「1661 年，鄭成功帶著兩萬五千名士兵來到臺灣。」',
        cards: [
          { t: 1, who: '荷蘭長官揆一的估計', when: '1661 年 5 月', txt: '普羅民遮城投降的時候，揆一估計鄭軍的營地裡大約有一萬二千名士兵。', why: '揆一當時就在現場，可是他守在熱蘭遮城裡，只能從遠處估計。' },
          { t: 1, who: '《被遺忘的福爾摩沙》', when: '1675 年出版', txt: '書裡記下：一個被抓到的鄭軍士兵說，上岸的有兩萬人。', why: '這是當時的人說的，可是轉了好幾手：俘虜說給荷蘭人聽，再被寫進書裡。這本書是替戰敗的揆一辯護的，把敵人寫得越多，越能說明他輸了不是因為不努力。' },
          { t: 2, who: '周婉窈《少年臺灣史》', when: '2019 年', txt: '國姓爺帶著一萬大軍，趁著大潮開進台江。', why: '這是歷史學者寫給少年讀者的書，用的是一個整數。' },
          { t: 2, who: '英文維基百科（引用 Clodfelter 的戰爭統計書）', when: '2017 年出版的書', txt: '大約兩萬五千名士兵和水手，坐大約四百艘船。', why: '這是後來的人整理的，而且把開船的水手也算進去了。' }
        ],
        q: '那麼，寫學習單的時候，鄭軍的人數最好怎麼寫？',
        opts: ['寫兩萬五千人，因為這個數字最大', '寫一萬多到兩萬多人，並說明不同資料說法不同', '不要寫，因為沒有人知道'],
        a: 1,
        fb: '每一份資料算的東西不一樣：有的只算士兵，有的連水手也算；有的是親眼估計，有的是聽俘虜說的。數字不一樣，不一定是誰說謊，而是<b>要寫清楚是誰說的、怎麼算的</b>。所以寫「一萬多到兩萬多人，不同資料說法不同」最誠實。',
        src: '周婉窈《少年臺灣史》第二篇 3；<a href="https://vocwarfare.net/thesis/4/fort-zeelandia" target="_blank" rel="noopener">VOC Warfare〈The shameful fall of fort Zeelandia〉</a>；<a href="https://en.wikipedia.org/wiki/Siege_of_Fort_Zeelandia" target="_blank" rel="noopener">英文維基百科〈Siege of Fort Zeelandia〉</a>'
      },
      formosa: {
        claim: '「16 世紀，葡萄牙水手經過臺灣，看到高山綠樹，大喊 Ilha Formosa（美麗之島），臺灣就被叫做福爾摩沙。」',
        cards: [
          { t: 3, who: '網路文章、旅遊介紹', when: '年代不明', txt: '葡萄牙水手驚呼「Ilha Formosa！」，從此臺灣有了福爾摩沙這個名字。', why: '沒有寫出這件事是誰記錄的、記在哪裡。很多文章互相抄，說的人多，不代表有證據。' },
          { t: 1, who: '葡萄牙製圖師 Lopo Homem 畫的地圖', when: '1554 年', txt: '在北回歸線以北畫了一座小島，旁邊寫著「I. Fremosa」。', why: '這是當時留下的資料，可是只有一個名字，沒有說是誰取的。學者也懷疑地圖上那座島是不是臺灣。' },
          { t: 1, who: '西班牙人 Francisco Gali 的航海紀錄', when: '1580 年代', txt: '用「As Ilhas Fermosas」來指臺灣本島。', why: '這是當時的人寫的，而且清楚指的是臺灣。研究者認為，到了 1580 年代，西班牙人才比較明確地用福爾摩沙稱呼臺灣。' },
          { t: 2, who: '中研院臺灣史研究所 翁佳音研究員', when: '2006 年', txt: '找遍各種語言出版的文獻，到現在還找不到葡萄牙船長或水手航經臺灣時，驚呼本島為 Ilha Formosa 的直接紀錄。葡萄牙人的可靠文件，大多把臺灣叫做 Lequeo pequeno（小琉球）。', why: '這是後來的研究，但研究者讀過很多當時的史料，還說清楚他查了哪些、沒查到什麼。' }
        ],
        q: '那麼，「葡萄牙水手驚呼取名」這句話是……',
        opts: ['已經被證實了', '證據不夠，只是流傳很廣的說法', '已經被證明是假的'],
        a: 1,
        fb: '沒有任何一份當時的紀錄寫到水手驚呼這件事，所以不能說「已經證實」；可是也沒有證據證明它一定沒發生，所以也不能說「是假的」。最準確的說法是：<b>這是流傳很廣、但找不到證據的說法</b>。福爾摩沙這個名字確實出現在 16 世紀的葡萄牙和西班牙地圖、紀錄上。',
        src: '<a href="https://archives.ith.sinica.edu.tw/collections_con.php?no=25" target="_blank" rel="noopener">中研院臺史所檔案館〈福爾摩沙〉（翁佳音，2006）</a>'
      },
      kuo: {
        claim: '1652 年，住在大員附近油村（今臺南永康）的郭懷一，帶領數千名漢人農民起來反抗荷蘭人。他們為什麼要這樣做？',
        cards: [
          { t: 1, who: '荷蘭東印度公司的稅務紀錄', when: '1640 年起', txt: '公司開始向漢人收「人頭稅」，派士兵檢查。漢人抱怨士兵故意沒收稅單、拿走家當，還在半夜闖進家裡檢查。', why: '這是荷蘭人自己留下的紀錄，連他們都記下了漢人的抱怨，可信度高。' },
          { t: 1, who: '一位來臺灣巡查的荷蘭公司官員', when: '1651 年', txt: '「臺灣可以看到漢人很貧窮……向地主借錢，每個月要付 10–12% 的利息。」', why: '這是當時親眼看到的人寫的報告。寫的人是荷蘭官員，卻承認漢人過得很苦。' },
          { t: 1, who: '荷蘭東印度公司的紀錄', when: '1650 年代', txt: '記下郭懷一曾經多次在承包和部落交易的權利（叫做「贌社」）時，出價有不當的地方。', why: '這也是當時的紀錄，但寫的人是郭懷一的敵人。敵人寫的事不一定是假的，但讀的時候要想一想：他為什麼要這樣寫？' },
          { t: 2, who: '後來的歷史課本與研究', when: '現代', txt: '郭懷一事件是漢人農民反抗荷蘭人重稅和士兵欺壓的行動，最後被荷蘭軍隊和協助他們的原住民部落打敗。事件後，荷蘭人在赤崁蓋了普羅民遮城（今赤崁樓）。', why: '這是後人整理很多資料寫成的，比較完整。但要記得，它用的資料幾乎都是荷蘭人寫的。' }
        ],
        q: '下面哪一個原因，連荷蘭人自己的紀錄都承認？',
        opts: ['漢人農民生活很苦，稅又重', '郭懷一只是想搶荷蘭人的錢', '原住民逼漢人起來反抗'],
        a: 0,
        fb: '人頭稅、士兵欺壓、借錢利息很高，都寫在荷蘭人自己的紀錄裡，所以可信度很高。還要想一想：<b>這個事件的資料幾乎都是荷蘭人寫的</b>，起事的漢人農民沒有留下自己的紀錄。少了他們的聲音，我們看到的故事就可能不完整。',
        src: '<a href="https://zh.wikipedia.org/zh-tw/%E9%83%AD%E6%87%B7%E4%B8%80%E4%BA%8B%E4%BB%B6" target="_blank" rel="noopener">維基百科〈郭懷一事件〉（整理自荷蘭東印度公司檔案與學者研究）</a>'
      }
    };

    let cur = 'army';
    const st = {};
    function draw() {
      const C = CASES[cur];
      st[cur] = st[cur] || {};
      const s = st[cur];
      const pending = C.cards.map((c, i) => ({ c, i })).filter(({ i }) => s[i] == null);

      $('#sdClaim').innerHTML = `<span class="sd-tag">要查證的說法</span><p>${C.claim}</p>`;
      $('#sdMeter').innerHTML = `<div class="sd-qchips"><span>① 誰寫的？</span><span>② 什麼時候寫的？</span><span>③ 他怎麼知道的？</span></div>
        <span class="num">已歸檔 ${C.cards.length - pending.length} / ${C.cards.length} 張線索</span>`;

      const trayHTML = pending.length
        ? `<div class="sd-tray">
            <b style="font-size:15px">待歸檔線索（把線索分到下面三個證據層級）：</b>
            ${pending.slice(0, 1).map(({ c, i }) => `
              <article class="sd-slip" data-i="${i}">
                <header><b>${c.who}</b><span>${c.when}</span></header>
                <p>${c.txt}</p>
                <div class="sd-file-btns" role="group" aria-label="歸檔這張線索卡">
                  ${T.map(t => `<button type="button" data-t="${t.id}"><i style="background:${t.col}"></i>${t.name}</button>`).join('')}
                </div>
              </article>`).join('')}
            ${pending.length > 1 ? `<span class="note">後面還有 ${pending.length - 1} 張線索等著歸檔。</span>` : ''}
          </div>` : '';

      const tiersHTML = `<div class="sd-tiers">${T.map(tier => {
        const list = C.cards.map((c, i) => ({ c, i })).filter(({ c, i }) => s[i] != null && c.t === tier.id);
        return `<div class="sd-tier">
          <h4><i style="background:${tier.col}"></i>${tier.name}（${list.length}）</h4>
          ${list.length ? list.map(({ c, i }) => {
            const ok = s[i] === c.t;
            return `<div class="sd-filed ${ok ? 'ok' : 'bad'}"><b>${c.who}（${c.when}）</b><p>${ok ? '<span class="ok">歸檔正確！</span>' : '<span class="no">已移到正確層級：</span>'} ${c.why}</p></div>`;
          }).join('') : '<p class="note">尚未放入線索</p>'}
        </div>`;
      }).join('')}</div>`;

      $('#sdDesk').innerHTML = trayHTML + tiersHTML;

      const all = pending.length === 0;
      $('#sdVerdict').innerHTML = all
        ? `<div class="qbox sd-q"><b>蓋下你的查證判斷</b>${C.q}<div class="tr-q">${C.opts.map((o, j) => `<button type="button" data-v="${j}" class="${s.v === j ? 'sel' : ''}" ${s.v != null ? 'disabled' : ''}>${o}</button>`).join('')}</div>
            ${s.v != null ? `<p>${s.v === C.a ? '<b class="ok">答對了！</b>' : '<b class="no">再想想。</b>'} ${C.fb}</p><p class="src">資料來源：${C.src}</p><p class="sd-three"><span>查證三問：</span><b>誰寫的？</b><b>什麼時候寫的？</b><b>他怎麼知道的？</b><span>在<a href="explore.html#check">主題探究的「景點現況查證站」</a>也用得到。</span></p>` : ''}</div>`
        : '';
    }

    $('#sdDesk').addEventListener('click', e => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      const slip = b.closest('.sd-slip');
      if (!slip) return;
      st[cur][+slip.dataset.i] = +b.dataset.t;
      draw();
    });
    $('#sdVerdict').addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      st[cur].v = +b.dataset.v;
      draw();
    });
    $('#sdTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      cur = b.dataset.c;
      $$('#sdTabs [data-c]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      draw();
    });
    draw();
  })();
})();
