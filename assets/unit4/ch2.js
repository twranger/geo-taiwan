/* 第四單元第二章：臺灣為什麼被看見？
   2-1 臺灣是怎麼被看見的（#seen）：1582–1624 動態航跡＋播放＋年份條
   2-2 商人？海盜？還是官員？（#merchants）：平戶–泉州–澎湖–臺灣海上三角地圖＋多重視角
   2-3 臺灣，東亞海上的十字路口（#hub，整合並全面升級原 old-hub.js）
   出處：周婉窈《少年臺灣史》第二篇 1、2、3；李文成《上癮臺灣史》Chapter 1-01。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined') return;

  /* =========================================================
     2-1 臺灣是怎麼被看見的（#seen）
     ========================================================= */
  (function () {
    if (!$('#seenSvg')) return;
    const C = { pt: '#5E5E5E', jp: '#9c4d7a', mg: '#9c6b00', nl: '#c98200' };
    const WHO = { pt: '葡萄牙船上的人', jp: '日本', mg: '明國', nl: '荷蘭人' };
    const EV = [
      {
        y: '1582', w: 'pt', t: '一艘船在臺灣西岸外撞礁', p: [120.1, 23.5], from: [113.55, 22.2],
        x: '一艘從澳門開往日本長崎的帆船，遇到颱風，在臺灣西岸外撞礁解體。三百多人逃上岸，在島上住了兩個半月，自己造了小船回到澳門。船上的傳教士寫了信，這是目前知道最早、確實登上臺灣的歐洲人留下的紀錄。'
      },
      {
        y: '1593', w: 'jp', t: '豐臣秀吉想寫信給「高山國」', p: [121.55, 25.0], from: [130.4, 33.6],
        x: '日本人把臺灣叫做「高山國」，可能只是指北部一帶。豐臣秀吉要部下帶著信來，要高山國來進貢。可是臺灣沒有一個統一的王，信要交給誰呢？這封信好像沒有送出去。'
      },
      {
        y: '1603', w: 'mg', t: '陳第到大員，寫下〈東番記〉', p: [120.16, 23.0], from: [119.5, 26.2],
        x: '明國人陳第跟著好朋友沈有容將軍追海盜，來到大員（今天的臺南安平）一帶，停了 21 天。回去以後寫了〈東番記〉，記下這裡的人怎麼生活、怎麼結婚、吃什麼。這是最早確實登上臺灣的中文紀錄。'
      },
      {
        y: '1609', w: 'jp', t: '德川幕府派人來看臺灣', p: [120.6, 24.2], from: [130.4, 33.6],
        x: '日本的德川幕府派兵來臺灣看看，抓了幾個住在臺灣的人回去。將軍德川家康接見他們、送他們禮物，再把他們送回臺灣。'
      },
      {
        y: '1616', w: 'jp', t: '13 艘船要遠征雞籠，被颱風吹散', p: [121.74, 25.13], from: [129.87, 32.75],
        x: '日本長崎的官員派了 13 艘帆船，要遠征雞籠（今天的基隆），結果遇到颱風，船都被吹散了。'
      },
      {
        y: '1617–25', w: 'jp', t: '李旦的船，停靠臺灣七次', p: [120.3, 23.2], from: [129.55, 33.37],
        x: '日本的大海商李旦（他是明國人）的貿易船，八、九年間停靠「高砂」（臺灣）七次。也就是說，荷蘭人來以前，臺灣已經是日本人做生意的一站。'
      },
      {
        y: '1622–24', w: 'nl', t: '荷蘭人占領澎湖，被明國打敗', p: [119.58, 23.57], from: [113.55, 22.2],
        x: '荷蘭人最想搶葡萄牙人的澳門，打輸了，就去占領澎湖。可是澎湖屬於明國，雙方談談打打兩年，最後荷蘭人被明國的軍隊打敗，撤出澎湖。'
      },
      {
        y: '1624', w: 'nl', t: '荷蘭人改到大員', p: [120.16, 23.0], from: [119.58, 23.57],
        x: '荷蘭人接受明國官員先前的建議，改去占領臺灣的大員。澳門不成、澎湖不成，大員是第三個選擇。那時候他們還以為臺灣是三個島。'
      }
    ];

    const proj = d3.geoMercator().fitExtent([[18, 18], [742, 502]], { type: 'MultiPoint', coordinates: [[112.4, 20.4], [131.6, 34.4]] });
    const m = flatMap('#seenSvg', LANDS.ea, proj, { maxZoom: 6, scale: true });
    zoomButtons($('#seenBox'), m);

    Object.entries(C).forEach(([k, col]) => addArrowMarker(m.defs, 'sn-' + k, col, 5));
    [['明國', 115.2, 26.8], ['日本', 131.2, 32.2], ['臺灣（各村社自治）', 122.4, 23.6], ['澎湖（明國）', 118.4, 23.4]].forEach(([t, lo, la]) => {
      m.pin(lo, la).append('text').attr('class', 'mlabel soft').attr('text-anchor', 'middle').text(t);
    });

    const lines = m.g.append('g');
    const pins = EV.map((e, i) => marker(m, e.p[0], e.p[1], {
      label: e.y, color: C[e.w], r: 7, side: i % 2 ? 'l' : 'r',
      onClick: () => { stopPlay(); show(i); }
    }).classed('seen-mk', true));

    const scrub = $('#seenScrub');
    scrub.innerHTML = EV.map((e, i) => `<button type="button" data-i="${i}" aria-pressed="false">${e.y}</button>`).join('');

    const card = $('#seenCard'), prev = $('#seenPrev'), next = $('#seenNext'), playBtn = $('#seenPlay');
    let cur = 0, timer = null;

    function stopPlay() {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.innerHTML = U4_IC.play + '播放';
      playBtn.setAttribute('aria-label', '自動播放');
    }

    function show(i) {
      cur = clamp(i, 0, EV.length - 1);
      const e = EV[cur];
      pins.forEach((p, k) => {
        p.classed('past', k < cur).classed('cur', k === cur).classed('later', k > cur).classed('sel', k === cur);
      });
      scrub.querySelectorAll('button').forEach((b, k) => {
        b.setAttribute('aria-pressed', String(k === cur));
        b.classList.toggle('past', k < cur);
      });

      lines.selectAll('*').remove();
      /* 保留已發生過的淡色軌跡，顯示各方勢力逐步匯聚到臺灣 */
      EV.slice(0, cur).forEach(pe => {
        if (pe.from) animateRoute(lines, geoCurve(proj, pe.from, pe.p, 0.14), { color: C[pe.w], duration: 0, muted: true, noCasing: true });
      });
      if (e.from) {
        animateRoute(lines, geoCurve(proj, e.from, e.p, 0.15), {
          color: C[e.w], markerEnd: 'sn-' + e.w, duration: 900, ship: true
        });
      }

      card.innerHTML = `<p class="seen-y">${e.y}</p><h3>${e.t}</h3>` +
        `<p class="seen-who"><i style="background:${C[e.w]}"></i>${WHO[e.w]}</p><p>${e.x}</p>`;
      prev.disabled = cur === 0;
      next.disabled = cur === EV.length - 1;
      $('#seenStep').textContent = `第 ${cur + 1} 件，共 ${EV.length} 件`;
      requestAnimationFrame(() => declutterLabels(m.svg.node(), pins, cur));
    }

    scrub.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { stopPlay(); show(+b.dataset.i); } });
    prev.addEventListener('click', () => { stopPlay(); show(cur - 1); });
    next.addEventListener('click', () => { stopPlay(); show(cur + 1); });
    playBtn.addEventListener('click', () => {
      if (timer) { stopPlay(); return; }
      if (cur >= EV.length - 1) show(0);
      playBtn.innerHTML = U4_IC.pause + '暫停';
      playBtn.setAttribute('aria-label', '暫停播放');
      timer = setInterval(() => {
        if (cur >= EV.length - 1) { stopPlay(); return; }
        show(cur + 1);
      }, U4_RM() ? 2200 : 2600);
    });
    playBtn.innerHTML = U4_IC.play + '播放';
    show(0);
  })();

  /* =========================================================
     2-2 商人？海盜？還是官員？（#merchants）
     ========================================================= */
  (function () {
    if (!$('#mcSvg')) return;
    const proj = d3.geoMercator().fitExtent([[20, 20], [680, 460]], { type: 'MultiPoint', coordinates: [[115.5, 21.6], [131.5, 34.4]] });
    const mm = flatMap('#mcSvg', LANDS.ea, proj, { maxZoom: 5, scale: true });
    zoomButtons($('#mcBox'), mm);
    addArrowMarker(mm.defs, 'mc-ar', '#0072B2', 5);
    addArrowMarker(mm.defs, 'mc-ar2', '#D55E00', 5);

    const PT = {
      hirado: [129.55, 33.37], quanzhou: [118.6, 24.87],
      penghu: [119.58, 23.57], tayouan: [120.16, 23.0], chiayi: [120.4, 23.43]
    };
    const layer = mm.g.append('g');
    const mkList = [
      marker(mm, PT.hirado[0], PT.hirado[1], { label: '平戶（日本）', color: '#9c4d7a', r: 7, side: 'l' }),
      marker(mm, PT.quanzhou[0], PT.quanzhou[1], { label: '泉州（福建）', color: '#9c6b00', r: 7, side: 'l' }),
      marker(mm, PT.penghu[0], PT.penghu[1], { label: '澎湖', color: '#5E5E5E', r: 6, side: 'tl' }),
      marker(mm, PT.tayouan[0], PT.tayouan[1], { label: '臺灣（大員）', color: '#0072B2', r: 7, side: 'r' }),
      marker(mm, PT.chiayi[0], PT.chiayi[1], { label: '嘉義水上', color: '#007554', r: 6, side: 'r' })
    ];

    const P = {
      lidan: {
        n: '李旦',
        p: ['明國人，在日本的平戶一帶做大生意，是當時有名的大海商。', '1617 到 1625 年，他的貿易船停靠臺灣七次。1625 年他過世以後，他的海上勢力被鄭芝龍接收。'],
        s: '周婉窈《少年臺灣史》第二篇 2、3',
        story: '有一本書說，和他做生意的外國商人叫他「Captain China」（中國甲必丹），意思是中國人的頭頭。',
        ss: '李文成《上癮臺灣史》Chapter 1-01',
        routes: [[PT.hirado, PT.tayouan, '#0072B2', 'mc-ar', 0.16], [PT.tayouan, PT.quanzhou, '#0072B2', 'mc-ar', 0.16]],
        hl: [0, 3]
      },
      zzl: {
        n: '鄭芝龍',
        p: ['福建泉州南安人，年輕時出海，加入海盜、海商集團。大明不准百姓出海，出海的人本來就是犯法的人。', '他在日本平戶娶了田川氏，1624 年生下兒子福松，就是後來的鄭成功。', '1625 年李旦死後，他接收李旦的海上勢力，成為大海盜集團的頭目。1628 年，他接受明國的招撫，當了明國的「游擊將軍」，可是還是繼續控制海上的貿易：又是官員、又是商人，也像海盜。'],
        s: '周婉窈《少年臺灣史》第二篇 3',
        story: '有一本書說，他會說好幾種語言，荷蘭人和明國談判澎湖的事情時，李旦派他去兩邊傳話。',
        ss: '李文成《上癮臺灣史》Chapter 1-01',
        routes: [[PT.quanzhou, PT.hirado, '#D55E00', 'mc-ar2', -0.14], [PT.quanzhou, PT.penghu, '#0072B2', 'mc-ar', 0.18], [PT.hirado, PT.tayouan, '#D55E00', 'mc-ar2', 0.14]],
        hl: [0, 1, 2, 3]
      },
      yan: {
        n: '顏思齊',
        p: ['很多地方的故事說，他是最早帶人到臺灣開墾的人之一。', '可是關於他的史料很少，又有點奇怪：有學者認為他可能就是李旦的手下，甚至可能就是李旦的另一個名字，因為兩個人死亡的時間一樣。', '1950 年代，在今天的嘉義縣水上鄉發現了一座顏思齊的墓。'],
        s: '李文成《上癮臺灣史》Chapter 1-01（引翁佳音的研究）',
        routes: [[PT.hirado, PT.chiayi, '#007554', 'mc-ar', 0.12]],
        hl: [0, 4]
      }
    };

    function person(k) {
      const x = P[k];
      $$('#mcList button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      layer.selectAll('*').remove();
      x.routes.forEach(([a, b, col, ar, bend], idx) => {
        animateRoute(layer, geoCurve(proj, a, b, bend), { color: col, markerEnd: ar, duration: 850, delay: idx * 180, ship: idx === 0 });
      });
      mkList.forEach((m, idx) => m.classed('sel', x.hl.includes(idx)));
      $('#mcCard').innerHTML = `<h3>${x.n}</h3>${x.p.map(t => `<p>${t}</p>`).join('')}<p class="src-line">出處：${x.s}</p>` +
        (x.story ? `<div class="mc-story"><p>${x.story}</p><p class="src-line">出處：${x.ss}</p></div>` : '');
    }

    $('#mcList').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) person(b.dataset.k); });
    person('zzl');

    const FB = {
      shang: '也對。日本人、荷蘭人都和他做生意，在他們眼中，他是做大生意的商人。',
      dao: '也對。大明不准百姓出海，在 1628 年以前，明國官府把他當成海盜。',
      guan: '也對。1628 年以後，明國給他「游擊將軍」的官位。'
    };
    $('#mcName').addEventListener('click', e => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      $$('#mcName button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $('#mcNameFb').innerHTML = `<p>${FB[b.dataset.v]}</p>` +
        `<p style="margin-top:6px">三個答案都對，看是<b>誰在說、在什麼時候說</b>。同一個人，站在不同的位置，叫法就不一樣。</p>` +
        `<div class="mc-tri"><span>荷蘭／日本眼裡：商人</span><span>1628 前明國官府：海盜</span><span>1628 後明國官府：官員</span></div>`;
    });
  })();

  /* =========================================================
     2-3 臺灣，東亞海上的十字路口（#hub，升級原 old-hub.js）
     ========================================================= */
  (function () {
    if (!$('#hubSvg')) return;
    const hproj = d3.geoMercator().fitExtent([[16, 16], [744, 544]], { type: 'MultiPoint', coordinates: [[101, -8], [137, 36]] });
    const hm = flatMap('#hubSvg', LANDS.ea, hproj, { maxZoom: 6, scale: true });
    zoomButtons($('#hubBox'), hm);

    [['中國', 112, 30], ['日本', 134, 34.5], ['菲律賓', 122.5, 12], ['東南亞', 106, 6]].forEach(([t, lo, la]) => {
      hm.pin(lo, la).append('text').attr('class', 'mlabel soft').attr('text-anchor', 'middle').text(t);
    });
    const seaL = hm.pin(130.5, 20).append('text').attr('class', 'mlabel sea').attr('text-anchor', 'middle').text('太平洋');
    const hl = hm.g.append('g');
    [['a-nl', NL], ['a-es', ES], ['a-zh', ZH], ['a-in', '#0072B2'], ['a-out', '#D55E00'], ['a-k', '#10313b']].forEach(([id, c]) =>
      addArrowMarker(hm.defs, id, c, 5.5));

    const PT = {
      bat: [106.8, -6.2], mac: [113.55, 22.2], peng: [119.58, 23.57], an: [120.16, 23.0],
      kee: [121.77, 25.15], mni: [120.98, 14.6], fuj: [118.1, 24.47], nag: [129.87, 32.75], kh: [120.28, 22.6]
    };

    function seg(pts, c, id, animateLast) {
      for (let i = 0; i < pts.length - 1; i++) {
        const isLast = i === pts.length - 2;
        const d = geoCurve(hproj, pts[i], pts[i + 1], 0.13);
        animateRoute(hl, d, {
          color: c,
          markerEnd: isLast ? id : null,
          duration: animateLast ? (isLast ? 800 : 0) : 650,
          delay: animateLast ? 0 : i * 380,
          ship: isLast
        });
      }
    }

    let tradeDir = 'all';

    const HUB = {
      nl: {
        base() {
          return [['巴達維亞', PT.bat, 'r', NL], ['澳門（葡萄牙人）', PT.mac, 'l', '#5E5E5E'], ['澎湖', PT.peng, 'l', NL],
            ['大員（安平）', PT.an, 'b', NL], ['馬尼拉（西班牙人）', PT.mni, 'l', ES], ['雞籠（基隆）', PT.kee, 'r', ES]]
            .map(([n, p, s, c]) => marker(hm, p[0], p[1], { label: n, color: c, r: 7, side: s }).classed('hubmk', true));
        },
        steps: [
          { y: '1600 年代初', t: '荷蘭人想和中國做生意', segs: [], p: '1602 年，荷蘭人成立了<b>東印度公司</b>，後來把亞洲總部設在巴達維亞（今印尼雅加達）。他們最想買的是中國的<b>生絲和瓷器</b>。', why: '可是明帝國只准少數地方和外國人做生意。葡萄牙人早就住在<b>澳門</b>，西班牙人在<b>馬尼拉</b>，荷蘭人卻還沒有靠近中國的據點。' },
          { y: '1604 年', t: '第一次到澎湖，被勸走', segs: [[[PT.bat, PT.peng], NL, 'a-nl']], p: '荷蘭人的船隊開到<b>澎湖</b>，想請明帝國准許他們通商。明帝國的將領<b>沈有容</b>帶著船隊到澎湖，把荷蘭人勸走。澎湖天后宮裡到今天還留著記錄這件事的石碑。', why: '澎湖離福建很近，是中國商船往來的地方，荷蘭人覺得在這裡最容易和中國做生意。' },
          { y: '1622 年', t: '攻打澳門，失敗', segs: [[[PT.bat, PT.mac], NL, 'a-nl']], p: '荷蘭人想搶下葡萄牙人在<b>澳門</b>的據點，派船隊攻打，結果打輸了。', why: '澳門是葡萄牙人和中國做生意的大港口。搶下澳門，就能直接和中國貿易，還能打擊對手葡萄牙人。' },
          { y: '1622 年', t: '改去澎湖築城', segs: [[[PT.bat, PT.mac, PT.peng], NL, 'a-nl']], p: '打不下澳門，船隊轉往<b>澎湖</b>，在那裡蓋了一座城堡，要求明帝國開放福建的港口和他們做生意，還攔截開往馬尼拉的中國商船。', why: '有了澎湖的城堡，荷蘭人就能守在中國商船必經的海上，逼明帝國答應通商。' },
          { y: '1624 年', t: '被趕出澎湖，轉到大員', segs: [[[PT.bat, PT.mac, PT.peng, PT.an], NL, 'a-nl']], p: '明帝國派出大軍和幾十艘戰船包圍澎湖。8 月，荷蘭人求和，答應<b>離開澎湖、搬到臺灣</b>；明帝國則允許中國商人到臺灣和他們交易。荷蘭人來到<b>大員</b>（今臺南安平），開始蓋熱蘭遮城。', why: '明帝國不准荷蘭人留在澎湖，但臺灣當時不在明帝國的管轄之下。大員外面有沙洲擋浪，裡面是平靜的台江內海，離福建也近，中國商人可以划船過來做生意。' },
          { y: '1626 年', t: '西班牙人到北部的雞籠', segs: [[[PT.bat, PT.mac, PT.peng, PT.an], NL, 'a-nl'], [[PT.mni, [121.6, 20], PT.kee], ES, 'a-es']], p: '西班牙人從<b>馬尼拉</b>北上，在臺灣北部的<b>雞籠</b>（今基隆和平島）蓋城，後來也到了淡水。', why: '荷蘭人在大員，就在馬尼拉往中國、日本的航線旁邊。西班牙人為了保護自己的生意、和荷蘭人競爭，也在臺灣搶一個據點。' },
          { y: '1642 年', t: '荷蘭人趕走西班牙人', segs: [[[PT.bat, PT.mac, PT.peng, PT.an, PT.kee], NL, 'a-nl'], [[PT.mni, [121.6, 20], PT.kee], ES, 'a-es']], p: '荷蘭人派兵北上，打敗雞籠的西班牙人。從此臺灣南部和北部的據點，都由荷蘭人掌握。', why: '把西班牙人趕走，荷蘭人就能獨占臺灣的貿易。往下看第三章「誰占了港口」的時間軸，可以看到每一年誰管哪裡。' }
        ],
        q: '看完了，換你說說看：荷蘭人為什麼最後選了大員，而不是澳門或澎湖？'
      },
      zheng: {
        base() {
          return [['金門、廈門', PT.fuj, 'l', ZH], ['澎湖', PT.peng, 't', ZH], ['鹿耳門、大員', PT.an, 'b', ZH]]
            .map(([n, p, s, c]) => marker(hm, p[0], p[1], { label: n, color: c, r: 7, side: s }).classed('hubmk', true));
        },
        steps: [
          { y: '1640–1650 年代', t: '在金門、廈門抗清', segs: [], p: '明帝國滅亡、清帝國進入中國以後，<b>鄭成功</b>以福建的<b>金門、廈門</b>為基地繼續抵抗清帝國。他的家族有很大的船隊，靠海上貿易賺錢來養軍隊。', why: '鄭家本來就是做海上貿易起家的，船隊和航海的本領是他最大的力量。' },
          { y: '1659 年', t: '進攻南京失敗', segs: [], p: '鄭成功帶兵北上攻打南京，結果大敗，只好退回金門、廈門。', why: '打了敗仗以後，金門、廈門太小，很難長期養活大軍，鄭成功需要一個新的、更大的基地。' },
          { y: '1661 年 4 月 21 日', t: '從金門出發，先到澎湖', segs: [[[PT.fuj, PT.peng], ZH, 'a-zh']], p: '鄭成功的船隊從金門出發，先在<b>澎湖</b>停留，等待風浪和適合的時間。', why: '臺灣離福建近，土地又比金門、廈門大得多，可以種田養兵，也能繼續做海上貿易。' },
          { y: '1661 年 4 月 30 日', t: '趁漲潮通過鹿耳門', segs: [[[PT.fuj, PT.peng, PT.an], ZH, 'a-zh']], p: '船隊趁著漲潮，從水很淺的<b>鹿耳門</b>水道開進台江內海，沒幾天就讓赤崁的<b>普羅民遮城</b>投降。', why: '荷蘭人以為大船過不了鹿耳門，所以那裡防守比較少。往下玩第五章「1661 年，你是鄭成功的領航員」，試試看選哪一天、幾點出發。' },
          { y: '1661–1662 年', t: '圍攻熱蘭遮城', segs: [[[PT.fuj, PT.peng, PT.an], ZH, 'a-zh']], p: '熱蘭遮城很堅固，鄭成功的軍隊圍了大約 9 個月。1662 年 2 月 1 日，雙方談好條件、簽下條約：荷蘭人交出城堡，2 月 9 日搭船離開臺灣。', why: '城裡的荷蘭人等不到足夠的援軍，糧食和士兵越來越少，只好和鄭成功談判。' },
          { y: '1662 年以後', t: '鄭氏政權經營臺灣', segs: [[[PT.fuj, PT.peng, PT.an], ZH, 'a-zh']], p: '鄭成功在 1662 年過世，兒子<b>鄭經</b>繼續經營臺灣：開墾土地、設立學校和孔廟，也繼續和日本、東南亞做生意。', why: '點上面的「鄭氏政權的貿易」，看看他們把什麼賣到哪裡。' }
        ],
        q: '荷蘭人、西班牙人和鄭成功，選擇來臺灣的原因有什麼一樣、什麼不一樣？'
      },
      trade: {
        draw() {
          const TW = [120.4, 23.2];
          const F = [
            { dir: 'out', a: TW, b: [130.5, 33.2], id: 'a-out', c: '#D55E00', t: '輸出：鹿皮、蔗糖', bend: 0.2, lp: [127.6, 31.4] },
            { dir: 'in', a: [130, 32.2], b: [121.2, 24], id: 'a-in', c: '#0072B2', t: '輸入：銀、軍需品', bend: 0.2, lp: [126.2, 25.4] },
            { dir: 'out', a: TW, b: [113.5, 27.5], id: 'a-out', c: '#D55E00', t: '輸出：香料、銀', bend: -0.18, lp: [114.8, 27.4] },
            { dir: 'in', a: [114, 26.6], b: [119.8, 23.8], id: 'a-in', c: '#0072B2', t: '輸入：絲綢、瓷器、藥材', bend: -0.18, lp: [115.6, 22.8] },
            { dir: 'out', a: TW, b: [108, 9], id: 'a-out', c: '#D55E00', t: '輸出：蔗糖、瓷器、絲綢', bend: 0.16, lp: [110.2, 16.5] },
            { dir: 'in', a: [109.5, 8.2], b: [119.8, 22.4], id: 'a-in', c: '#0072B2', t: '輸入：香料、布匹、軍需品', bend: 0.16, lp: [115.2, 12.2] }
          ];
          F.forEach((f, i) => {
            const on = tradeDir === 'all' || tradeDir === f.dir;
            animateRoute(hl, geoCurve(hproj, f.a, f.b, f.bend), {
              color: f.c, markerEnd: f.id, duration: on ? 750 : 0, delay: on ? i * 160 : 0, muted: !on, ship: on && tradeDir !== 'all'
            });
            if (on) {
              const m = hproj(f.lp);
              hl.append('text').attr('class', 'mlabel trade').attr('x', m[0]).attr('y', m[1])
                .attr('text-anchor', 'middle').attr('fill', f.c).text(f.t);
            }
          });
          marker(hm, TW[0], TW[1], { label: '臺灣', color: ZH, r: 8, side: 'r' }).classed('hubmk', true);
          $('#hubDock').innerHTML = `<div class="hub-filter" id="hubTrFilter" role="group" aria-label="篩選進出航線">` +
            `<button type="button" data-d="all" aria-pressed="${tradeDir === 'all'}">全部航線</button>` +
            `<button type="button" data-d="out" aria-pressed="${tradeDir === 'out'}">只看臺灣輸出</button>` +
            `<button type="button" data-d="in" aria-pressed="${tradeDir === 'in'}">只看輸入臺灣</button></div>`;
          $('#hubTrFilter').onclick = e => {
            const b = e.target.closest('[data-d]');
            if (!b) return;
            tradeDir = b.dataset.d;
            hl.selectAll('*').remove();
            hm.svg.selectAll('.hubmk').remove();
            HUB.trade.draw();
          };
        },
        card: `<span class="pill" style="background:${ZH}">鄭氏政權</span><h3>臺灣是海上貿易的轉運站</h3>
          <p>鄭經利用臺灣的位置，和日本、中國、東南亞做生意：把臺灣的<b>蔗糖、鹿皮</b>賣到日本，換回<b>銀和軍需品</b>；也把中國的<b>瓷器、絲綢</b>轉運到東南亞。</p>
          <p class="leg2"><span style="color:#c45100">橘紅箭頭＝從臺灣輸出</span><span style="color:#0072B2">藍色箭頭＝輸入臺灣</span></p>
          <div class="qbox"><b>想一想</b>這樣的貿易方式，對鄭氏政權和人民有什麼好處和壞處？</div>`
      },
      today: {
        draw() {
          const K = PT.kh;
          const D = [['東北亞航線', [126.5, 34.6]], ['美洲航線', [136.5, 24]], ['兩岸航線', [116, 30]],
            ['東南亞航線', [104, 4]], ['紐澳航線', [133, -6]], ['中東、歐洲、非洲航線', [102, 10.5]]];
          D.forEach(([t, b], i) => {
            animateRoute(hl, geoCurve(hproj, K, b, 0.08), { color: '#10313b', markerEnd: 'a-k', duration: 750, delay: i * 160, ship: i % 2 === 0 });
            const q = hproj(b);
            hl.append('text').attr('class', 'mlabel trade').attr('x', q[0]).attr('y', q[1] + (q[1] < 280 ? -10 : 18))
              .attr('text-anchor', q[0] > 650 ? 'end' : q[0] < 100 ? 'start' : 'middle').text(t);
          });
          marker(hm, K[0], K[1], { label: '高雄港', color: '#10313b', r: 8, shape: 'square', side: 'b' }).classed('hubmk', true);
          $('#hubDock').innerHTML = '<span class="note">從高雄港放射出去的全球主要貨櫃航線示意</span>';
        },
        card: `<span class="pill">今天</span><h3>高雄港通往全世界</h3>
          <p>今天臺灣西邊的臺灣海峽有大量貨櫃船通過，是全球繁忙的航道之一。高雄港有通往世界各國的航線，是全球重要的貨櫃港之一。</p>
          <p>四百年前，臺灣因為位置重要登上世界舞臺；四百年後，這個位置一樣重要。</p>
          <div class="qbox"><b>比一比</b>大航海時代和今天，經過臺灣的船載的貨物有什麼不同？</div>`
      }
    };

    let hub = 'nl', hubStep = 0;

    function hubStepView() {
      const H = HUB[hub], st = H.steps[hubStep], n = H.steps.length;
      hl.selectAll('*').remove();
      st.segs.forEach(([pts, c, id]) => seg(pts, c, id, true));

      $('#hubDock').innerHTML = `<div class="hs-dots" role="group" aria-label="步驟進度">` +
        H.steps.map((x, i) => `<button type="button" data-si="${i}" class="${i === hubStep ? 'on' : i < hubStep ? 'done' : ''}" aria-label="第 ${i + 1} 步：${x.t}"><i></i></button>`).join('') +
        `</div>`;
      $('#hubDock').onclick = e => { const b = e.target.closest('[data-si]'); if (b) { hubStep = +b.dataset.si; hubStepView(); } };

      $('#hubCard').innerHTML = `
        <div class="hs-top"><span class="hs-year">${st.y}</span><span class="hs-n">${hubStep + 1} / ${n}</span></div>
        <h3>${st.t}</h3>
        <p>${st.p}</p>
        <div class="hs-why"><b>為什麼？</b>${st.why}</div>
        ${hubStep === n - 1 ? `<div class="qbox"><b>想一想</b>${H.q}</div>` : ''}
        <div class="u4-nav-row">
          <button type="button" class="bigbtn alt hs-prev" ${hubStep ? '' : 'disabled'}>${U4_IC.prev}上一步</button>
          <button type="button" class="bigbtn cta hs-next">${hubStep < n - 1 ? '下一步' + U4_IC.next : U4_IC.refresh + '從頭再看'}</button>
        </div>`;
      $('#hubCard .hs-prev').onclick = () => { if (hubStep > 0) { hubStep--; hubStepView(); } };
      $('#hubCard .hs-next').onclick = () => { hubStep = hubStep < n - 1 ? hubStep + 1 : 0; hubStepView(); };
    }

    function drawHub() {
      seaL.style('display', hub === 'trade' || hub === 'today' ? 'none' : null);
      hl.selectAll('*').remove();
      hm.svg.selectAll('.hubmk').remove();
      const H = HUB[hub];
      if (H.steps) {
        const mks = H.base();
        hubStep = 0;
        hubStepView();
        requestAnimationFrame(() => declutterLabels(hm.svg.node(), mks, 3));
      } else {
        tradeDir = 'all';
        H.draw();
        $('#hubCard').innerHTML = H.card;
      }
      $$('#hubTabs [data-h]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.h === hub)));
    }

    $('#hubTabs').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) { hub = b.dataset.h; drawHub(); } });
    drawHub();
  })();
})();
