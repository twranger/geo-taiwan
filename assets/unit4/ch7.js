/* 第四單元第七章：地名裡的四百年（第二版全面重構）
   7-1 台江內海（#taijiang）：拉簾左右對照＋「時光透視鏡」X 光透視 1624 年＋淤積三階段
   7-2 一個地方，四百年換了幾個名字（#renames）：1600–2026 年份滑桿與播放，四城地圖名牌同時翻牌
   7-3 地名裡的大航海時代（#names）：紅毛三類鑑識儀表＋荷蘭引進物產 SVG 圖卡＋西班牙北臺灣登陸航線
   史實與出處完全保留。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined') return;

  /* =========================================================
     7-1 400 年前的臺南：台江內海（#taijiang）— 拉簾＋時光透視鏡
     ========================================================= */
  (function () {
    if (!$('#tjSvg') || typeof RELIEF === 'undefined') return;
    const Rn = RELIEF.tjNow, Ro = RELIEF.tjOld;
    const kx = Math.cos(23 * Math.PI / 180), cell = (Rn.lon1 - Rn.lon0) / Rn.w, W = Rn.w * kx, H = Rn.h;
    const P = (lon, lat) => [(lon - Rn.lon0) / cell * kx, (Rn.lat1 - lat) / cell];

    const svg = d3.select('#tjSvg').attr('viewBox', `0 0 ${W} ${H}`);
    svg.selectAll('*').remove();
    svg.append('rect').attr('width', W).attr('height', H).attr('fill', '#bcdbe6');
    svg.append('image').attr('href', Rn.src).attr('width', W).attr('height', H).attr('preserveAspectRatio', 'none');

    /* 選擇性疊加國土測繪中心街道地圖（網站連線模式） */
    const em = svg.append('g').style('display', 'none');
    if (/^https?:/.test(location.protocol)) {
      const z = 12, Z = 2 ** z;
      const tx = lon => Math.floor((lon + 180) / 360 * Z);
      const ty = lat => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Z); };
      const lonOf = x => x / Z * 360 - 180;
      const latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / Z))) * 180 / Math.PI;
      for (let y = ty(Rn.lat1); y <= ty(Rn.lat0); y++) {
        for (let x = tx(Rn.lon0); x <= tx(Rn.lon1); x++) {
          const p = P(lonOf(x), latOf(y)), q = P(lonOf(x + 1), latOf(y + 1));
          em.append('image').attr('href', `https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/${z}/${y}/${x}`)
            .attr('x', p[0]).attr('y', p[1]).attr('width', q[0] - p[0]).attr('height', q[1] - p[1]).attr('preserveAspectRatio', 'none');
        }
      }
      $('#tjEmapLab').hidden = false;
      $('#tjEmap').addEventListener('change', e => {
        em.style('display', e.target.checked ? null : 'none');
        $('#tjCredit').hidden = !e.target.checked;
      });
    }

    const defs = svg.append('defs');
    const cpRect = defs.append('clipPath').attr('id', 'tjcRect').append('rect').attr('height', H).attr('width', W * 0.64);
    const lensR = Math.min(W, H) * 0.21;
    const cpLens = defs.append('clipPath').attr('id', 'tjcLens').append('circle').attr('cx', W * 0.55).attr('cy', H * 0.45).attr('r', lensR);

    const og = svg.append('g').attr('clip-path', 'url(#tjcRect)');
    og.append('rect').attr('width', W).attr('height', H).attr('fill', '#9ccbdd');
    og.append('image').attr('href', Ro.src).attr('width', W).attr('height', H).attr('preserveAspectRatio', 'none');

    [['加老灣', 120.092, 23.112], ['北線尾', 120.134, 23.031], ['一鯤身（大員）', 120.153, 22.996],
      ['二鯤身', 120.158, 22.988], ['三鯤身', 120.1615, 22.976], ['四鯤身', 120.165, 22.9645],
      ['五鯤身', 120.168, 22.953], ['六鯤身', 120.171, 22.942], ['七鯤身', 120.1745, 22.928]].forEach(([t, lo, la]) => {
      const q = P(lo, la), mid = /^[二三四五六]/.test(t), east = t === '加老灣';
      og.append('g').attr('class', 'tjl' + (mid ? ' k2' : '')).attr('transform', `translate(${q[0]},${q[1]})`)
        .append('text').attr('class', 'tjsand').attr('x', east ? 12 : -10).attr('dy', 5).attr('text-anchor', east ? 'start' : 'end').text(t);
    });
    og.append('g').attr('class', 'tjl k7').attr('transform', `translate(${P(120.162, 22.96)})`)
      .append('text').attr('class', 'tjsand').attr('x', -12).attr('text-anchor', 'end').text('七鯤身');
    og.append('g').attr('class', 'tjl').attr('transform', `translate(${P(120.193, 22.958)})`)
      .append('text').attr('class', 'tjsand sea').attr('text-anchor', 'middle').text('台江內海');
    og.append('g').attr('class', 'tjl').attr('transform', `translate(${P(120.085, 22.945)})`)
      .append('text').attr('class', 'tjsand sea out').attr('text-anchor', 'middle').text('臺灣海峽');

    /* 時光透視鏡外框 */
    const lensRingG = svg.append('g').style('display', 'none').attr('pointer-events', 'none');
    const lRing1 = lensRingG.append('circle').attr('class', 'tj-lens-ring').attr('r', lensR);
    const lRing2 = lensRingG.append('circle').attr('class', 'tj-lens-ring-in').attr('r', lensR - 5);

    const PL = [
      ['熱蘭遮城', 120.1603, 23.0016, 't', '#E69F00', '今天的安平古堡。1624 年荷蘭人在這裡登陸，蓋了城堡。當時這裡是七鯤身最北邊的沙洲「一鯤身」，又叫「大員」，熱蘭遮城就面對著台江內海。'],
      ['普羅民遮城', 120.2025, 22.9975, 'r', '#E69F00', '今天的赤崁樓。1653 年荷蘭人在台江內海的東岸興建。當時城堡就在海邊！'],
      ['鹿耳門水道', 120.117, 23.0555, 'r', '#0072B2', '進出台江內海的水道，水很淺、沙洲很多，荷蘭人以為大船開不進來。1661 年鄭成功的船隊是怎麼開進來的？可以回到第五章當一次領航員！'],
      ['海佃國小', 120.2004, 23.0277, 't', '#c93b22', '我們學校所在的安南區，400 年前還是一片內海。後來河流帶來的泥沙慢慢堆積，1823 年一場大風雨後，大片內海浮出成為陸地，才有今天的安南區。'],
      ['臺南孔廟', 120.2045, 22.9905, 'b', '#6d4db8', '鄭經和陳永華興建，是臺灣最早的孔子廟。']
    ];

    $('#tjStages').innerHTML = `
      <div><b>1624 年</b>大員是沙洲島，安平到赤崁之間是一大片可停大船的內海。</div>
      <div><b>1823 年</b>曾文溪大水帶來大量泥沙，一場大風雨後大片內海浮出成陸地。</div>
      <div><b>今天</b>安平與本島連成一片，昔日內海變成安南區與海佃國小所在。</div>`;

    let mode = 'curtain', f = 0.64, lensPt = P(120.2004, 23.0277);
    const box = $('#tjBox'), hd = $('#tjHandle');

    function updateLens(px, py) {
      lensPt = [clamp(px, 0, W), clamp(py, 0, H)];
      cpLens.attr('cx', lensPt[0]).attr('cy', lensPt[1]);
      lRing1.attr('cx', lensPt[0]).attr('cy', lensPt[1]);
      lRing2.attr('cx', lensPt[0]).attr('cy', lensPt[1]);
    }

    function setMode(m) {
      mode = m;
      $$('#tjModeBar [data-m]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === m)));
      const isLens = m === 'lens';
      box.classList.toggle('lens-mode', isLens);
      hd.hidden = isLens;
      lensRingG.style('display', isLens ? null : 'none');
      og.attr('clip-path', isLens ? 'url(#tjcLens)' : 'url(#tjcRect)');
      $('#tjPresets').style.display = isLens ? 'none' : '';
      $('#tjLabL').textContent = isLens ? '移動游標／手指透視 400 年前' : '約 400 年前（示意）';
      $('#tjLabR').textContent = isLens ? '底圖：現在' : '現在';
      if (isLens) updateLens(lensPt[0], lensPt[1]);
    }
    $('#tjModeBar').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); });

    $('#tjPicks').innerHTML = PL.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="false">${p[0]}</button>`).join('');
    $('#tjPicks').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) card(+b.dataset.i); });

    const card = i => {
      const p = PL[i];
      $('#tjCard').innerHTML = `<h3>${p[0]}</h3><p>${p[5]}</p><div class="qbox"><b>想一想</b>如果現在的安南區在 400 年前是海，那時候的人要怎麼從安平到赤崁？</div>`;
      svg.selectAll('.tjm').classed('sel', (_, k) => k === i);
      $$('#tjPicks button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      if (mode === 'lens') updateLens(...P(p[1], p[2]));
    };

    PL.forEach((p, i) => {
      const q = P(p[1], p[2]);
      const g = svg.append('g').attr('class', 'mk tjm').attr('transform', `translate(${q[0]},${q[1]})`)
        .attr('tabindex', 0).attr('role', 'button').attr('aria-label', p[0])
        .on('click', () => card(i)).on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card(i); } });
      g.append('circle').attr('class', 'mk-hit').attr('r', 22);
      g.append('circle').attr('class', 'ring').attr('r', 12);
      g.append('circle').attr('class', 'mk-shape dot').attr('r', 6.5).attr('fill', p[4]);
      const t = g.append('text').attr('class', 'tjt').text(p[0]);
      if (p[3] === 'l') t.attr('x', -11).attr('dy', 5).attr('text-anchor', 'end');
      else if (p[3] === 't') t.attr('y', -13).attr('text-anchor', 'middle');
      else if (p[3] === 'b') t.attr('y', 22).attr('text-anchor', 'middle');
      else t.attr('x', 11).attr('dy', 5);
    });
    card(3);

    const fit = () => {
      const rw = $('#tjSvg').getBoundingClientRect().width;
      const s = rw / W || 1;
      const small = rw < 560;
      svg.selectAll('.k2').style('display', small ? 'none' : null);
      svg.selectAll('.k7').style('display', small ? null : 'none');
      svg.selectAll('.tjm,.tjl').each(function () {
        const g = d3.select(this), tr = g.attr('transform').replace(/ scale\(.*\)/, '');
        g.attr('transform', `${tr} scale(${1 / s})`);
      });
    };
    new ResizeObserver(fit).observe($('#tjSvg'));
    fit();

    const setCurtain = v => {
      f = clamp(v, 0.02, 0.98);
      cpRect.attr('width', W * f);
      hd.style.left = (f * 100) + '%';
      hd.setAttribute('aria-valuenow', Math.round(f * 100));
      $$('#tjPresets button').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.f - f) < 0.08)));
    };

    let on = false;
    const handlePointer = e => {
      const r = box.getBoundingClientRect();
      if (mode === 'lens') {
        updateLens((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
      } else {
        setCurtain((e.clientX - r.left) / r.width);
      }
    };
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.tjm')) return;
      on = true;
      box.setPointerCapture(e.pointerId);
      handlePointer(e);
    });
    box.addEventListener('pointermove', e => {
      if (mode === 'lens' && e.pointerType === 'mouse') { handlePointer(e); return; }
      if (on) handlePointer(e);
    });
    box.addEventListener('pointerup', () => { on = false; });
    box.addEventListener('pointercancel', () => { on = false; });
    hd.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { setCurtain(f - 0.05); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setCurtain(f + 0.05); e.preventDefault(); }
    });
    $('#tjPresets').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) setCurtain(+b.dataset.f); });
    setCurtain(0.64);
    setMode('curtain');
  })();

  /* =========================================================
     7-2 一個地方，四百年換了幾個名字（#renames）— 四城地圖名牌即時翻牌
     ========================================================= */
  (function () {
    if (!$('#rnTabs') || !$('#rnSvg')) return;
    const S2 = '周婉窈《少年臺灣史》第二篇 2', S4 = '周婉窈《少年臺灣史》第二篇 4';
    const NP = '<a href="https://www.nippon.com/hk/japan-topics/g01040/" target="_blank" rel="noopener">nippon.com〈從打狗到高雄〉</a>';
    const KL = '<a href="https://en.wikipedia.org/wiki/Keelung" target="_blank" rel="noopener">英文維基百科〈Keelung〉</a>';
    const WHO = { na: ['原住民族', NA], nl: ['荷蘭人', NL], es: ['西班牙人', ES], zh: ['鄭氏', ZH], qg: ['清國', QG], jp: ['日本', '#5E5E5E'], un: ['說法不一', '#8ca0a6'] };
    const Y0 = 1600, Y1 = 2026;

    const PL = {
      anping: {
        n: '大員 → 安平', pos: [120.1603, 23.0016], side: 'l',
        seg: [[1600, 1624, '大員', 'na', 0], [1624, 1662, '大員・熱蘭遮城', 'nl', 1], [1662, 2026, '安平', 'zh', 2]],
        nameAt: y => y < 1624 ? ['大員', 'na'] : y < 1662 ? ['熱蘭遮城', 'nl'] : ['安平鎮／安平', 'zh'],
        steps: [
          { y: '1624 年以前', w: '大員', who: 'na', x: '西拉雅人住在這一帶，這裡的名字唸起來像 Tayouan，漢人寫成「大員」。', src: S4 },
          { y: '1624 年', w: '大員、熱蘭遮城', who: 'nl', x: '荷蘭人在這裡蓋了熱蘭遮城，城外規劃了「大員市鎮」。他們照當地的發音，把這裡寫成 Taiouan。', src: S2 },
          { y: '1662 年', w: '安平鎮', who: 'zh', x: '荷蘭人投降以後，國姓爺把熱蘭遮城改叫「安平鎮」。鄭家在福建住的地方叫安平，這個地名就搬到了臺灣。「鎮」是軍隊駐守的單位，不是市鎮。', src: S4 },
          { y: '今天', w: '臺南市安平區', who: 'zh', x: '「大員」不再用了，「安平」一直用到今天。', src: S4 }
        ]
      },
      tainan: {
        n: '赤崁 → 臺南', pos: [120.205, 22.996], side: 'r',
        seg: [[1600, 1653, '赤崁', 'na', 0], [1653, 1661, '普羅民遮城', 'nl', 1], [1661, 1684, '東都・東寧', 'zh', 2], [1684, 1887, '臺灣府', 'qg', 4], [1887, 2026, '臺南', 'qg', 5]],
        nameAt: y => y < 1653 ? ['赤崁', 'na'] : y < 1661 ? ['普羅民遮城', 'nl'] : y < 1684 ? ['東都・東寧', 'zh'] : y < 1887 ? ['臺灣府（府城）', 'qg'] : ['臺南', 'qg'],
        steps: [
          { y: '1653 年以前', w: '赤崁', who: 'na', x: '大員對岸的赤崁，原本是西拉雅人的地方。荷蘭人招漢人來種田以後，這裡變成熱鬧的街市。', src: S2 },
          { y: '1653 年', w: '普羅民遮城', who: 'nl', x: '郭懷一事件後，荷蘭人在赤崁街北邊蓋了普羅民遮城，用來看管漢人，也是地方官辦公的地方。今天赤崁樓的位置就在這裡。', src: '周婉窈《少年臺灣史》第二篇 2、4' },
          { y: '1661 年', w: '東都、承天府', who: 'zh', x: '國姓爺拿下普羅民遮城，把這裡叫「東都明京」，設了承天府。從此以後，臺灣的中心從大員搬到赤崁。', src: S4 },
          { y: '後來', w: '東寧', who: 'zh', x: '鄭氏政權後來把「東都」改叫「東寧」，所以後人也把鄭氏政權叫做「東寧王國」。', src: '李文成《上癮臺灣史》第 1 章' },
          { y: '1684 年', w: '臺灣府（府城）', who: 'qg', x: '清國打敗鄭氏，把臺灣放進版圖，在這裡設臺灣府。有兩百多年，這裡都是臺灣最重要的城市，所以很多臺南人到今天還驕傲地說自己來自「府城」。', src: '周婉窈《少年臺灣史》第二篇 4、第三篇 1' },
          { y: '1887 年', w: '臺南府', who: 'qg', x: '臺灣獨立成為一個省，「臺灣府」搬到中部，原來的臺灣府改叫「臺南府」。在那之前的兩百年，「臺灣人」指的就是住在今天臺南一帶的人。', src: '周婉窈《少年臺灣史》第三篇 8（小事典〈清領時期，誰是「臺灣人」？〉）' }
        ]
      },
      takau: {
        n: '打狗 → 高雄', pos: [120.28, 22.62], side: 'r',
        seg: [[1600, 1920, '打狗', 'na', 0], [1920, 2026, '高雄', 'jp', 1]],
        nameAt: y => y < 1920 ? ['打狗', 'na'] : ['高雄', 'jp'],
        steps: [
          { y: '很早以前', w: '打狗', who: 'na', x: '「打狗」和狗沒有關係。這是當地馬卡道族的地名，漢人照閩南語的聲音寫成「打狗」。', src: NP },
          { y: '1920 年', w: '高雄', who: 'jp', x: '日本統治時，臺灣總督府重新劃分行政區，把打狗改成「高雄」。「高雄」用日語唸是 Takao，和打狗的聲音很像；日本京都也有一座有名的高雄山。總督府沒有公開說為什麼選這兩個字。', src: NP }
        ]
      },
      kelang: {
        n: '雞籠 → 基隆', pos: [121.742, 25.13], side: 'l',
        seg: [[1600, 1626, '雞籠', 'un', 0], [1626, 1642, '至聖三位一體', 'es', 1], [1642, 1875, '雞籠', 'nl', 2], [1875, 2026, '基隆', 'qg', 3]],
        nameAt: y => y < 1626 ? ['雞籠', 'un'] : y < 1642 ? ['至聖三位一體', 'es'] : y < 1875 ? ['雞籠', 'nl'] : ['基隆', 'qg'],
        steps: [
          { y: '很早以前', w: '雞籠', who: 'un', x: '「雞籠」怎麼來的，有好幾種說法：有人說附近的山長得像雞籠，也有人說是漢人照著原住民族「凱達格蘭」的聲音寫的。', src: KL },
          { y: '1626 年', w: '至聖三位一體', who: 'es', x: '西班牙人來到這裡，把港口取名「至聖三位一體」（Santísima Trinidad），在和平島蓋了聖薩爾瓦多城。這個名字沒有留下來。', src: KL },
          { y: '1642、1664 年', w: '雞籠', who: 'nl', x: '1642 年荷蘭人趕走西班牙人；1662 年熱蘭遮城投降以後，荷蘭人在 1664 年又回到雞籠，一直待到 1668 年才離開。', src: KL },
          { y: '1875 年', w: '基隆', who: 'qg', x: '清國把「雞籠」改成發音相近的「基隆」，取「基地昌隆」的好意思。', src: KL }
        ]
      }
    };

    const rm = reliefMap('#rnSvg', { crop: [119.3, 122.15, 21.85, 25.4], maxZoom: 6, noScale: true });
    zoomButtons($('#rnMapBox'), rm);

    /* 在地圖上替四座城市建立「即時翻牌名牌」 */
    const pills = {};
    Object.entries(PL).forEach(([k, p]) => {
      const g = rm.pin(p.pos[0], p.pos[1]).attr('class', 'zs mk').attr('tabindex', 0).attr('role', 'button').attr('aria-label', p.n);
      g.append('circle').attr('class', 'mk-hit').attr('r', 22);
      const dot = g.append('circle').attr('class', 'mk-shape dot').attr('r', 7.5);
      const leftSide = p.side === 'l';
      const dy = k === 'anping' ? -18 : k === 'tainan' ? 16 : 0;
      const pg = g.append('g').attr('transform', `translate(${leftSide ? -14 : 14},${dy})`);
      const rect = pg.append('rect').attr('class', 'rn-pill-bg').attr('y', -13).attr('height', 26).attr('rx', 13);
      const txt = pg.append('text').attr('class', 'rn-pill-txt').attr('y', 5).attr('text-anchor', leftSide ? 'end' : 'start');
      g.on('click', () => { cur = k; draw(); });
      g.on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cur = k; draw(); } });
      pills[k] = { g, dot, rect, txt, leftSide };
    });

    let cur = 'anping', curYear = 1626, playT = null;
    const playBtn = $('#rnPlay');
    function stopPlay() { if (playT) { clearInterval(playT); playT = null; } playBtn.innerHTML = U4_IC.play; }

    function draw() {
      const P = PL[cur];
      $('#rnYearLbl').textContent = curYear + ' 年';
      $('#rnYear').value = curYear;
      $$('#rnTabs [data-p]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.p === cur)));

      /* 更新地圖上四座城市的即時名稱與顏色 */
      Object.entries(PL).forEach(([k, city]) => {
        const [nm, whoKey] = city.nameAt(curYear);
        const p = pills[k];
        p.dot.attr('fill', WHO[whoKey][1]);
        p.txt.text(nm);
        const w = nm.length * 13 + 22;
        p.rect.attr('width', w).attr('x', p.leftSide ? -w - 4 : -4).classed('sel', k === cur);
        p.txt.attr('x', p.leftSide ? -14 : 8);
      });

      const X = y => (y - Y0) / (Y1 - Y0) * 100;
      let hlIdx = 0;
      P.seg.forEach(([a, b, , , si]) => { if (curYear >= a && curYear <= b) hlIdx = si; });

      $('#rnStrip').innerHTML = `<div class="rn-bar">${P.seg.map(([a, b, n, w, si]) =>
        `<button type="button" class="rn-seg${si === hlIdx ? ' hl' : ''}" data-y="${a}" style="left:${X(a).toFixed(2)}%;width:${(X(b) - X(a)).toFixed(2)}%;--c:${WHO[w][1]}" title="${a}–${b}：${n}">${(X(b) - X(a)) >= 7 ? `<b>${n}</b>` : ''}</button>`).join('')}
        <span class="rn-needle" style="left:${X(curYear).toFixed(2)}%"></span></div>
        <div class="rn-axis" aria-hidden="true">${[1600, 1700, 1800, 1900, 2000].map(y => `<span style="left:${X(y).toFixed(2)}%">${y}</span>`).join('')}</div>`;
      const used = [...new Set(P.steps.map(s => s.who))];
      $('#rnKey').innerHTML = used.map(w => `<span><i style="background:${WHO[w][1]}"></i>${WHO[w][0]}</span>`).join('');
      $('#rnSteps').innerHTML = P.steps.map((s, idx) => `<li class="${idx === hlIdx ? 'hl' : ''}"><span class="rn-y">${s.y}</span><div><h3>${s.w}<span class="rn-who" style="--c:${WHO[s.who][1]}">${WHO[s.who][0]}</span></h3><p>${s.x}</p><p class="src">出處：${s.src}</p></div></li>`).join('');
    }

    $('#rnYear').addEventListener('input', e => { stopPlay(); curYear = +e.target.value; draw(); });
    $('#rnStrip').addEventListener('click', e => { const b = e.target.closest('[data-y]'); if (b) { stopPlay(); curYear = +b.dataset.y; draw(); } });
    $('#rnTabs').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { cur = b.dataset.p; draw(); } });
    playBtn.onclick = () => {
      if (playT) { stopPlay(); return; }
      if (curYear >= 2020) curYear = 1600;
      playBtn.innerHTML = U4_IC.pause;
      playT = setInterval(() => {
        curYear = Math.min(2026, curYear + (curYear < 1700 ? 4 : 12));
        draw();
        if (curYear >= 2026) stopPlay();
      }, U4_RM() ? 450 : 220);
    };
    playBtn.innerHTML = U4_IC.play;
    draw();
  })();

  /* =========================================================
     7-3 地名裡的大航海時代（#names）
     ========================================================= */
  (function () {
    if (!$('#nameSvg')) return;
    let declT = 0, tab = 'red', ms = [], sel = null;
    const ans = {};
    const nm = reliefMap('#nameSvg', {
      crop: [119.3, 122.1, 21.85, 25.4], maxZoom: 12,
      onZoom: () => { cancelAnimationFrame(declT); declT = requestAnimationFrame(declutter); }
    });
    const routeG = nm.g.append('g');
    const fxG = nm.g.append('g');
    addArrowMarker(nm.svg.select('defs'), 'nm-es-ar', ES, 5.5);

    function declutter() {
      const idx = sel == null || !ms[sel] ? -1 : ms.slice(0, sel + 1).filter(Boolean).length - 1;
      declutterLabels(nm.svg.node(), ms.filter(Boolean), idx);
    }
    zoomButtons($('#nameBox'), nm);

    const NM = {
      red: {
        col: '#a33862', fly: null, quiz: true,
        intro: `<h3>「紅毛」真的是荷蘭人嗎？</h3><p>歐洲人的頭髮大多是紅褐色或金色，以前的漢人就叫他們「紅毛」。可是，名字裡有「紅毛」，就一定和荷蘭人有關嗎？在地圖上逐一鑑定：</p>`,
        pts: [
          ['紅毛城', 121.433, 25.175, 'l', '新北市淡水區', '西班牙人 1628 年在這裡蓋了聖多明哥城。荷蘭人趕走西班牙人以後，1644 年重建，取名聖安東尼奧城，漢人就叫它紅毛城。1867 年起英國人租用這裡，旁邊的紅磚建築是英國人蓋的。', 'doc'],
          ['赤崁樓（紅毛樓）', 120.2025, 22.9975, 'r', '臺南市中西區', '赤崁樓的原址是荷蘭人 1653 年蓋的普羅民遮城，以前的人也叫它「紅毛樓」。現在還留著普羅民遮城的部分磚牆。', 'doc'],
          ['風櫃尾紅毛城', 119.555, 23.540, 'b', '澎湖縣馬公市', '1622 年荷蘭人第一次來到澎湖，在風櫃尾的蛇頭山蓋了城堡，被叫做紅毛城。1624 年被明帝國的軍隊趕走，荷蘭人才轉往臺灣。據說他們還把石材拆下來，運到大員蓋城。', 'doc'],
          ['紅毛井（蘭井）', 120.452, 23.481, 't', '嘉義市東區', '相傳荷蘭人約 1637 年後來到諸羅山社，為了生活挖了這口井，漢人叫它紅毛井，後來改名「蘭井」。這是地方上流傳的說法，課本也用「相傳」來說明。', 'leg'],
          ['紅毛埤（今蘭潭）', 120.480, 23.468, 'r', '嘉義市東區', '地方上的說法是：荷蘭人在這裡築堤存水來灌溉，所以叫紅毛埤。日本時代的地圖上，這裡已經乾掉變成農田。1944 年在原址蓋了蘭潭水庫。', 'leg'],
          ['紅毛路', 120.240, 23.570, 'l', '雲林縣水林鄉', '傳說和荷蘭人在這裡進出有關。附近農田裡有一口七角井，推測是荷蘭時期挖的，到今天水還很清澈。', 'leg'],
          ['紅毛港（高雄）', 120.300, 22.548, 'r', '高雄市小港區', '一位法國領事在 1880 年寫的書裡說，荷蘭人曾經到過旗津一帶的潟湖。也有人說，荷蘭人被鄭成功打敗後，曾經退到這裡。說法很多，還不能確定。', 'leg'],
          ['紅毛港（新竹）', 120.975, 24.905, 'l', '新竹縣新豐鄉', '日本時代的《新竹廳志》說，荷蘭人和鄭氏的船曾經停在這裡補給。也有人說，最早是西班牙人在用這個港。這裡的「紅毛」到底是誰，說法不一樣。', 'leg'],
          ['紅毛塗（水泥）', null, null, null, '不是地名，是生活用語', '閩南語把水泥叫「紅毛塗」，客家語叫「紅毛泥」。可是水泥是十九世紀英國人發明的，荷蘭人在臺灣的時候，世界上還沒有水泥！以前的人把歐洲來的外國人都叫「紅毛番」，所以歐洲人做的水泥就叫紅毛塗。', 'no']
        ]
      },
      nl: {
        col: NL, fly: null,
        intro: `<h3>荷蘭人留下的</h3><p>荷蘭人在臺灣南部經營了 38 年，引進了動植物，也留下了城堡、文字和地名。點地圖上的據點看詳細故事。</p>`,
        pts: [
          ['熱蘭遮城（安平古堡）', 120.1603, 23.0016, 'l', '臺南市安平區', '1624 年荷蘭人登陸後蓋的第一座城叫奧倫尼亞城，1627 年改名熱蘭遮城。1662 年鄭成功改稱安平鎮，現在叫安平古堡，城裡還留著荷蘭時代的磚牆。'],
          ['普羅民遮城（赤崁樓）', 120.2025, 22.9975, 'r', '臺南市中西區', '郭懷一事件後，荷蘭人在 1653 年蓋了普羅民遮城。荷蘭人招募漢人在赤崁一帶種稻米和甘蔗，還引進黃牛來耕田。'],
          ['新港社', 120.290, 23.068, 'r', '今臺南市新市區', '荷蘭傳教士在西拉雅族的新港社蓋教堂和學校，用羅馬字母拼寫西拉雅語。後來原住民用這種文字和漢人簽土地契約，叫做「新港文書」，一直用到清帝國時期。'],
          ['麻豆社', 120.248, 23.181, 'l', '今臺南市麻豆區', '西拉雅族的大社之一。荷蘭人在這裡，以及附近的蕭壠社（今佳里）、目加溜灣社（今善化）設教堂和學校，傳播基督教。'],
          ['富貴角', 121.537, 25.297, 'r', '新北市石門區', '臺灣最北端的岬角。荷蘭人把這裡叫做「Hoek」（岬角的意思），閩南語唸起來像「富貴」，就變成了富貴角。']
        ]
      },
      es: {
        col: ES, fly: [121.65, 25.1, 4.2],
        intro: `<h3>西班牙人留下的</h3><p>西班牙人 1626 年到 1642 年在臺灣北部，沿著東北角三貂角、雞籠港到淡水蓋城堡、做生意、傳播天主教，留下了發音轉換過來的地名。</p>`,
        pts: [
          ['三貂角', 121.95, 25.01, 'b', '新北市貢寮區', '1626 年 5 月，西班牙艦隊第一次登陸臺灣就在這附近，取名「Santiago」（聖地牙哥）。漢人照著發音寫，就變成「三貂角」。'],
          ['雞籠港（基隆）', 121.742, 25.13, 'l', '基隆市', '西班牙人把雞籠港取名為「至聖三位一體」（Santísima Trinidad）。港灣又深又安全，他們就在這裡建立據點。'],
          ['聖薩爾瓦多城', 121.762, 25.162, 't', '基隆市和平島（以前叫社寮島）', '1626 年西班牙人蓋的城堡，守著雞籠港的入口。1642 年荷蘭人北上攻下這裡，趕走了西班牙人。'],
          ['諸聖教堂遺址', 121.775, 25.154, 'r', '基隆市和平島', '西班牙人為了傳播天主教，在聖薩爾瓦多城附近蓋了諸聖教堂。考古學家在和平島找到了教堂的遺址。'],
          ['聖多明哥城（紅毛城）', 121.433, 25.175, 'b', '新北市淡水區', '1628 年西班牙人在淡水河口北岸的山丘上蓋的城堡。後來荷蘭人重建，改名聖安東尼奧城，漢人叫它紅毛城；1867 年英國人租用。一座城換了好多個名字！']
        ]
      }
    };
    const VL = { doc: '有紀錄證明', leg: '只是相傳', no: '其實沒關係' };

    function renderDock() {
      const dock = $('#nmDock');
      if (tab === 'red') {
        const donePts = NM.red.pts.map((p, i) => ans['red' + i] ? p[6] : null).filter(Boolean);
        const cnt = k => donePts.filter(x => x === k).length;
        dock.innerHTML = `<div class="nm-tally">
          <b>紅毛鑑識統計（已鑑定 ${donePts.length} / ${NM.red.pts.length}）：</b>
          <div class="nm-tally-pills">
            <span class="v doc">有紀錄 ${cnt('doc')}</span>
            <span class="v leg">只是相傳 ${cnt('leg')}</span>
            <span class="v no">沒關係 ${cnt('no')}</span>
          </div>
        </div>`;
      } else if (tab === 'nl') {
        dock.innerHTML = `<div class="bring">
          <div><b><svg viewBox="0 0 20 20"><path d="M4 13c0-3 2-5 6-5s6 2 6 5M5 8c-1-2-2-3-2-4M15 8c1-2 2-3 2-4"/></svg>黃牛</b><span>漢人用牛耕田、做粗重工作。</span></div>
          <div><b><svg viewBox="0 0 20 20"><path d="M4 13c4 2 9 0 12-6-5-1-10 1-12 6z"/><circle cx="9" cy="11" r="1.2"/><circle cx="12.5" cy="9" r="1.2"/></svg>荷蘭豆</b><span>荷蘭人引進的豌豆。</span></div>
          <div><b><svg viewBox="0 0 20 20"><path d="M10 4c3 0 5 3 4 7-1 3-3 5-4 5s-3-2-4-5c-1-4 1-7 4-7z"/><path d="M10 4V2"/></svg>蓮霧、芒果</b><span>也是荷蘭人引進。</span></div>
          <div><b><svg viewBox="0 0 20 20"><path d="M5 15L9 5l4 10M6.5 11.5h5M14 15v-6"/></svg>羅馬字</b><span>拼寫西拉雅語簽契約。</span></div>
        </div>`;
      } else {
        dock.innerHTML = `<p class="note">橘紅虛線顯示 1626–1628 年西班牙船隊自<b>三貂角</b>北上登陸<b>雞籠</b>、再西進<b>淡水</b>的北海岸據點連線。</p>`;
      }
    }

    function chips() {
      const T = NM[tab];
      const done = T.pts.map((_, i) => ans[tab + i]).filter(Boolean);
      const sc = done.length ? `猜對 ${done.filter(x => x.ok).length} / ${T.pts.length}` : '';
      $('#nmChips').innerHTML = T.pts.map((p, i) => {
        const a = ans[tab + i];
        return `<button type="button" data-i="${i}" class="${i === sel ? 'on ' : ''}${a ? (a.ok ? 'ok' : 'bad') : ''}">${p[0]}</button>`;
      }).join('') + (T.quiz ? `<span class="nm-score">${sc}</span>` : '');
    }

    function draw() {
      ms.forEach(m => m && m.remove());
      routeG.selectAll('*').remove();
      const T = NM[tab];
      sel = null;

      if (tab === 'es') {
        const p1 = nm.P(121.95, 25.01), p2 = nm.P(121.75, 25.15), p3 = nm.P(121.433, 25.175);
        animateRoute(routeG, pxCurve(p1, p2, -0.22), { color: ES, markerEnd: 'nm-es-ar', duration: 700, ship: true });
        animateRoute(routeG, pxCurve(p2, p3, -0.25), { color: ES, markerEnd: 'nm-es-ar', duration: 750, delay: 450, ship: true });
      }

      ms = T.pts.map((p, i) => {
        if (p[1] == null) return null;
        const a = ans[tab + i];
        const col = a ? { doc: '#0072B2', leg: '#E69F00', no: '#5E5E5E' }[p[6]] : T.col;
        const shape = a ? { doc: 'square', leg: 'diamond', no: 'circle' }[p[6]] : (tab === 'nl' || tab === 'es' ? 'fort' : 'circle');
        return marker(nm, p[1], p[2], { label: p[0], color: col, shape, r: 7.5, side: p[3], onClick: () => pick(i, false) });
      });

      $('#nmIntro').innerHTML = T.intro;
      renderDock();
      chips();
      $('#nmDetail').innerHTML = '<p class="note">點地圖上的標記或上方按鈕開始探索。</p>';
      $$('#nameTabs [data-n]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.n === tab)));
      if (T.fly) nm.flyTo(...T.fly);
      else nm.home();
      setTimeout(declutter, 680);
    }

    function pick(i, fly) {
      sel = i;
      const T = NM[tab], p = T.pts[i];
      ms.forEach((m, k) => m && m.classed('sel', k === i));
      chips();
      let h = `<div class="nm-d"><h3>${p[0]}</h3><div class="meta">${p[4]}</div>`;
      if (T.quiz && !ans[tab + i]) {
        h += `<p style="margin-top:8px;font-weight:700">你覺得這個「紅毛」和荷蘭人的關係是？</p><div class="nm-guess">${Object.entries(VL).map(([k, v]) => `<button type="button" class="v ${k}" data-v="${k}">${v}</button>`).join('')}</div>`;
      } else {
        if (T.quiz) {
          const a = ans[tab + i];
          h += `<p class="nm-verdict"><span class="v ${p[6]}">${VL[p[6]]}</span>${a.ok ? '<b class="ok">你猜對了！</b>' : '<b class="no">你猜的是「' + VL[a.v] + '」。</b>'}</p>`;
        }
        h += `<p style="margin-top:8px">${p[5]}</p>`;
      }
      $('#nmDetail').innerHTML = h + '</div>';
      if (T.quiz && T.pts.every((_, k) => ans[tab + k])) {
        $('#nmDetail').innerHTML += '<div class="qbox"><b>想一想</b>用「紅毛」命名的東西，一定和荷蘭人有關嗎？為什麼「相傳」的說法也要查證？</div>';
      }
      if (fly && p[1] != null) nm.flyTo(p[1], p[2], Math.max(nm.k(), tab === 'es' ? 5.5 : 4.2));
      setTimeout(declutter, fly ? 680 : 0);
    }

    $('#nmDetail').addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (!b || sel == null) return;
      const p = NM[tab].pts[sel];
      ans[tab + sel] = { v: b.dataset.v, ok: b.dataset.v === p[6] };
      if (ms[sel]) {
        const col = { doc: '#0072B2', leg: '#E69F00', no: '#5E5E5E' }[p[6]];
        const dot = ms[sel].select('.dot');
        if (p[6] === 'leg') {
          dot.remove();
          ms[sel].insert('path', 'text').attr('class', 'mk-shape dot').attr('d', 'M0,-9 L9,0 L0,9 L-9,0 Z').attr('fill', col);
        } else if (p[6] === 'doc') {
          dot.remove();
          ms[sel].insert('rect', 'text').attr('class', 'mk-shape dot').attr('x', -7).attr('y', -7).attr('width', 14).attr('height', 14).attr('rx', 2.5).attr('fill', col);
        } else {
          dot.attr('fill', col);
        }
        mapRipple(fxG, ...nm.P(p[1], p[2]), col, 28);
      }
      renderDock();
      pick(sel, false);
    });
    $('#nmChips').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i, true); });
    $('#nameTabs').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) { tab = b.dataset.n; draw(); } });
    draw();
  })();
})();
