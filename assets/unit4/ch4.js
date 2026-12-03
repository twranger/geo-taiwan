/* 第四單元 第四章：貿易怎麼改變臺灣？
   4-1 荷蘭人的帳本：蔗糖（#c4-data）：可點擊查閱各年產量的互動長條圖
   4-2 遊戲：大員商館（#trade）：加入夏冬動態季風流線與船隻航行動畫
   4-3 遊戲：部落獵人（#deer）：升級插畫質感生態平原畫布＋即時動態折線圖（閒置自動休眠）
   4-5 後來呢：鹿場變成了田（#c4-after）：三時期西部平原變遷剖面動畫
   史料與出處完全保留自 main（吳聰敏 2016；周婉窈《少年臺灣史》；李文成《上癮臺灣史》）。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined') return;

  /* =========================================================
     4-1 荷蘭人的帳本：蔗糖（#c4-data）
     ========================================================= */
  (function () {
    const box = $('#tdChart');
    if (!box) return;
    const WU = '吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉附錄，<a href="https://doi.org/10.6277/TER.2016.443.1" target="_blank" rel="noopener">《經濟論文叢刊》44 卷 3 期</a>（整理自中村孝志的研究）';
    const Y0 = 1636, Y1 = 1659;
    const DATA = {
      n: '蔗糖', u: '擔', c: '#0072B2', max: 40000, tick: 10000,
      v: { 1636: 3000, 1640: 5000, 1642: 2500, 1643: 3014, 1644: 15000, 1646: 8000, 1647: 9000, 1648: 5300, 1649: 12000, 1650: 35000, 1651: 8000, 1652: 9500, 1653: 18000, 1654: 4500, 1655: 26000, 1656: 22000, 1657: 1900, 1658: 17500, 1659: 15000 },
      note: { 1650: ['1650 最多：3.5 萬擔', 38200], 1651: ['1651 驟降', 14200] },
      card: `<h3>蔗糖：1650 年做得最多</h3>
        <p>公司從福建招來漢人種甘蔗、做糖。1650 年做出大約 <b>35,000 擔</b>糖。1 擔大約 60 公斤，加起來有兩千多公噸。</p>
        <p>可是隔年（1651 年），種甘蔗的田一下子少了很多，糖只剩 <b>8,000 擔</b>。很多人沒有工作，這就是<a href="#c3-kuo">第三章「郭懷一事件」</a>的原因之一。</p>
        <p>臺灣的糖賣到日本，也賣到很遠的波斯（今天的伊朗），而且賣到波斯比賣到日本更賺錢。</p>
        <p class="src">出處：吳聰敏（2016）；周婉窈《少年臺灣史》第二篇 2〈郭懷一事件〉</p>`
    };
    const fmt = v => v >= 10000 ? (v / 10000) + ' 萬' : String(v);
    let selYear = 1650, lastW = 0;

    function updateReadout(yr) {
      selYear = yr;
      const v = DATA.v[yr];
      $('#tdReadout').textContent = v == null ? `${yr} 年：沒有留下紀錄` : `${yr} 年：${v.toLocaleString()} ${DATA.u}（約 ${Math.round(v * 60 / 1000).toLocaleString()} 公噸）`;
      box.querySelectorAll('[data-yr]').forEach(el => el.classList.toggle('sel', +el.dataset.yr === yr));
    }

    function draw() {
      const W = Math.max(300, Math.min(740, box.clientWidth || 560));
      const H = Math.round(Math.max(240, Math.min(310, W * 0.56)));
      const M = { l: 54, r: 12, t: 32, b: 34 };
      lastW = box.clientWidth;
      const n = Y1 - Y0 + 1, bw = (W - M.l - M.r) / n;
      const y = v => H - M.b - (v / DATA.max) * (H - M.t - M.b);

      let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="1636 到 1659 年每年蔗糖產量長條圖，單位：擔">`;
      for (let v = 0; v <= DATA.max; v += DATA.tick) {
        s += `<line x1="${M.l}" x2="${W - M.r}" y1="${y(v)}" y2="${y(v)}" class="td-grid"/>` +
          `<text x="${M.l - 6}" y="${y(v) + 5}" text-anchor="end" class="td-ax">${fmt(v)}</text>`;
      }
      s += `<text x="${M.l}" y="16" class="td-ax">單位：${DATA.u}</text>`;
      for (let i = 0; i < n; i++) {
        const yr = Y0 + i, v = DATA.v[yr], x = M.l + i * bw + bw * 0.14, w = bw * 0.72;
        if (v == null) {
          s += `<rect data-yr="${yr}" tabindex="0" role="button" aria-label="${yr} 年沒有紀錄" x="${x}" y="${y(DATA.max * 0.06)}" width="${w}" height="${H - M.b - y(DATA.max * 0.06)}" class="td-none"><title>${yr} 年：沒有留下紀錄</title></rect>`;
        } else {
          const fill = yr === 1651 ? '#D55E00' : DATA.c;
          s += `<rect data-yr="${yr}" tabindex="0" role="button" aria-label="${yr} 年 ${v.toLocaleString()} 擔" x="${x}" y="${y(v)}" width="${w}" height="${H - M.b - y(v)}" fill="${fill}" rx="2" class="td-bar${yr === selYear ? ' sel' : ''}"><title>${yr} 年：${v.toLocaleString()} ${DATA.u}</title></rect>`;
        }
        if (DATA.note[yr]) {
          const [t, lv] = DATA.note[yr], ty = y(lv), cx = x + w / 2;
          const anchor = yr === 1650 ? 'end' : 'start';
          s += `<line x1="${cx}" x2="${cx}" y1="${ty + 4}" y2="${y(v) - 3}" class="td-lead"/>` +
            `<text x="${anchor === 'end' ? cx - 2 : cx + 4}" y="${ty}" text-anchor="${anchor}" class="td-note">${t}</text>`;
        }
        if (yr % 4 === 0) s += `<text x="${x + w / 2}" y="${H - M.b + 22}" text-anchor="middle" class="td-ax">${yr}</text>`;
      }
      s += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}" class="td-base"/></svg>`;
      box.innerHTML = s + `<p class="td-key"><span><i style="background:${DATA.c}"></i>有紀錄的年份</span><span><i style="background:#D55E00"></i>1651 年甘蔗田驟減</span><span><i class="none"></i>沒有留下紀錄</span></p><p class="src">資料：${WU}</p>`;
      box.querySelectorAll('[data-yr]').forEach(el => {
        el.onclick = () => updateReadout(+el.dataset.yr);
        el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); updateReadout(+el.dataset.yr); } };
      });
      updateReadout(selYear);
    }

    $('#tdTable').innerHTML = `<table><thead><tr><th scope="col">年份</th><th scope="col">${DATA.n}（${DATA.u}）</th></tr></thead><tbody>` +
      Array.from({ length: Y1 - Y0 + 1 }, (_, i) => {
        const yr = Y0 + i, v = DATA.v[yr];
        return `<tr><td>${yr}</td><td>${v == null ? '沒有紀錄' : v.toLocaleString()}</td></tr>`;
      }).join('') + `</tbody></table>`;
    $('#tdCard').innerHTML = DATA.card;
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - lastW) > 6) draw(); }).observe(box);
    draw();
  })();

  /* =========================================================
     4-2 遊戲：大員商館（#trade）：加入夏冬動態季風流線
     ========================================================= */
  (function () {
    if (!$('#trSvg')) return;
    const tproj = d3.geoMercator().fitExtent([[18, 18], [682, 562]], { type: 'MultiPoint', coordinates: [[103, -8], [133, 35]] });
    const tm = flatMap('#trSvg', LANDS.ea, tproj, { maxZoom: 5, scale: true });
    zoomButtons($('#trBox'), tm);

    [['中國', 112, 29], ['日本', 135.5, 35.2], ['菲律賓', 122.6, 12.5], ['東南亞', 104, 9]].forEach(([t, lo, la]) => {
      tm.pin(lo, la).append('text').attr('class', 'mlabel soft').attr('text-anchor', 'middle').text(t);
    });
    const TP = { an: [120.16, 23.0], nag: [129.87, 32.75], bat: [106.8, -6.2], fuj: [118.1, 24.47] };
    const windG = tm.g.append('g').attr('class', 'tr-winds');
    const tl = tm.g.append('g');
    [['tr-a1', '#0072B2'], ['tr-a2', '#D55E00'], ['tr-a3', '#009E73'], ['tr-w-s', '#D55E00'], ['tr-w-w', '#0072B2']].forEach(([id, c]) =>
      addArrowMarker(tm.defs, id, c, 5));

    [['大員', TP.an, 'b', '#0072B2'], ['長崎（日本）', TP.nag, 'r', '#D55E00'], ['巴達維亞', TP.bat, 'r', '#009E73'], ['中國商人（福建）', TP.fuj, 'l', '#5E5E5E']]
      .forEach(([n, p, s, c]) => marker(tm, p[0], p[1], { label: n, color: c, r: 7, side: s }));

    function drawWind(mode) {
      windG.selectAll('*').remove();
      if (mode === 'summer') {
        [[[113, 12], [126, 27]], [[117, 15], [130, 30]], [[111, 5], [121, 19]]].forEach(([a, b]) => {
          windG.append('path').attr('class', 'tr-wind summer').attr('d', geoCurve(tproj, a, b, 0.08)).attr('marker-end', 'url(#tr-w-s)');
        });
        $('#trWindNote').textContent = '夏天吹西南季風（橘紅箭頭）：順風把帆船從大員往北推向日本長崎。';
      } else if (mode === 'winter') {
        [[[128, 30], [115, 14]], [[124, 24], [111, 8]], [[118, 12], [107, -3]]].forEach(([a, b]) => {
          windG.append('path').attr('class', 'tr-wind winter').attr('d', geoCurve(tproj, a, b, -0.08)).attr('marker-end', 'url(#tr-w-w)');
        });
        $('#trWindNote').textContent = '冬天吹東北季風（藍色箭頭）：順風把帆船從大員往南推向巴達維亞。';
      } else {
        $('#trWindNote').textContent = '春天：中國商船從福建來到大員交易。';
      }
    }

    const drawRoute = (a, b, c, id, bend, ship) => animateRoute(tl, geoCurve(tproj, a, b, bend), {
      color: c, markerEnd: id, duration: 900, ship
    });

    const G = [
      { k: 'silk', n: '生絲', from: '中國商人', buy: 10, jp: 20, bt: 12 },
      { k: 'china', n: '瓷器', from: '中國商人', buy: 5, jp: 6, bt: 11 },
      { k: 'sugar', n: '蔗糖', from: '赤崁附近的蔗農', buy: 3, jp: 6, bt: 8 },
      { k: 'hide', n: '鹿皮', from: '部落和收購商', buy: 2, jp: 6, bt: 2 }
    ];
    const PEP = { buy: 4, sell: 8 }, CAP = 10, START = 100;
    let S;
    const reset = () => {
      S = { step: 0, silver: START, inv: { silk: 0, china: 0, sugar: 0, hide: 0 }, jp: { silk: 0, china: 0, sugar: 0, hide: 0 }, bt: { silk: 0, china: 0, sugar: 0, hide: 0 }, pep: 0, bought: { silk: 0, china: 0, sugar: 0, hide: 0 }, jpRev: 0, btRev: 0, pepRev: 0 };
      tl.selectAll('*').remove();
      drawRoute(TP.fuj, TP.an, '#5E5E5E', 'tr-a1', 0.2, false);
      drawWind('spring');
    };
    const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
    const bank = () => {
      $('#trSilver').textContent = S.silver;
      $('#trStock').textContent = sum(S.inv);
      $$('#trSteps li').forEach((li, i) => { li.classList.toggle('on', i === S.step - 1); li.classList.toggle('done', i < S.step - 1); });
    };
    const season = t => { $('#trSeason').textContent = t; };
    const stepper = (key, val, canAdd, label, sub) => `<div class="tr-row"><div class="tr-g"><b>${label}</b><small>${sub}</small></div><div class="tr-step"><button type="button" data-d="-1" data-k="${key}" aria-label="${label}少一箱" ${val <= 0 ? 'disabled' : ''}>－</button><output>${val}</output><button type="button" data-d="1" data-k="${key}" aria-label="${label}多一箱" ${canAdd ? '' : 'disabled'}>＋</button></div></div>`;

    function card() {
      bank();
      const c = $('#trCard');
      if (S.step === 0) {
        season('1640 年 春');
        drawWind('spring');
        c.innerHTML = `<h3>準備開張</h3><p>公司給你 <b>${START} 兩白銀</b>。一年裡會有兩艘船從大員出發，每艘最多裝 <b>${CAP} 箱</b>：</p>
          <ul class="tr-list"><li><b>夏天</b>吹西南季風，船往北開到<b>日本長崎</b>。</li><li><b>冬天</b>吹東北季風，船往南開到公司在亞洲的總部<b>巴達維亞</b>（今印尼雅加達）。</li></ul>
          <p>同樣一箱貨，賣到不同地方，價錢不一樣。先想好再買！</p>
          <button class="tr-go" id="trGo" type="button">開始採購 →</button>`;
        $('#trGo').onclick = () => { S.step = 1; card(); };
        return;
      }
      if (S.step === 1) {
        season('1640 年 春：中國商船來到大員');
        drawWind('spring');
        c.innerHTML = `<h3>春天：在大員採購</h3><p>最多買 ${CAP * 2} 箱（兩艘船裝得下的量）。</p>
          ${G.map(g => stepper(g.k, S.inv[g.k], S.silver >= g.buy && sum(S.inv) < CAP * 2, g.n, `${g.buy} 兩／箱・向${g.from}買`)).join('')}
          <div class="tr-price"><b>各地收購價（一箱）</b><table><tr><th></th>${G.map(g => `<th>${g.n}</th>`).join('')}</tr><tr><td>日本</td>${G.map(g => `<td>${g.jp}</td>`).join('')}</tr><tr><td>巴達維亞</td>${G.map(g => `<td>${g.bt}</td>`).join('')}</tr></table></div>
          <button class="tr-go" id="trGo" type="button" ${sum(S.inv) ? '' : 'disabled'}>採購完成，等夏天的季風 →</button>`;
        c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
          const g = G.find(x => x.k === b.dataset.k), d = +b.dataset.d;
          if (d > 0 && S.silver >= g.buy && sum(S.inv) < CAP * 2) { S.inv[g.k]++; S.bought[g.k]++; S.silver -= g.buy; }
          if (d < 0 && S.inv[g.k] > 0) { S.inv[g.k]--; S.bought[g.k]--; S.silver += g.buy; }
          card();
        });
        $('#trGo').onclick = () => { S.step = 2; card(); };
        return;
      }
      if (S.step === 2) {
        season('1640 年 夏：西南季風吹起');
        drawWind('summer');
        c.innerHTML = `<h3>夏天：裝船去日本</h3><p>西南季風把帆船往北推。選出要送去<b>日本長崎</b>的貨，最多 ${CAP} 箱。日本人用<b>白銀</b>付錢。</p>
          ${G.filter(g => S.inv[g.k] + S.jp[g.k] > 0).map(g => stepper(g.k, S.jp[g.k], S.inv[g.k] > 0 && sum(S.jp) < CAP, g.n, `日本收購 ${g.jp} 兩／箱・倉庫還有 ${S.inv[g.k]} 箱`)).join('')}
          <p class="tr-sum">這艘船：${sum(S.jp)} / ${CAP} 箱，賣完可以拿到 <b>${G.reduce((a, g) => a + S.jp[g.k] * g.jp, 0)} 兩</b></p>
          <button class="tr-go" id="trGo" type="button">開船去日本 →</button>`;
        c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
          const k = b.dataset.k, d = +b.dataset.d;
          if (d > 0 && S.inv[k] > 0 && sum(S.jp) < CAP) { S.inv[k]--; S.jp[k]++; }
          if (d < 0 && S.jp[k] > 0) { S.jp[k]--; S.inv[k]++; }
          card();
        });
        $('#trGo').onclick = () => {
          S.jpRev = G.reduce((a, g) => a + S.jp[g.k] * g.jp, 0);
          S.silver += S.jpRev;
          drawRoute(TP.an, TP.nag, '#D55E00', 'tr-a2', 0.14, true);
          S.step = 3;
          card();
        };
        return;
      }
      if (S.step === 3) {
        season('1640 年 冬：東北季風吹起');
        drawWind('winter');
        const pepMax = Math.min(CAP, Math.floor(S.silver / PEP.buy));
        if (S.pep > pepMax) S.pep = pepMax;
        c.innerHTML = `<p class="tr-news"><span class="cb" style="--cb:#0072B2">船</span>日本的船回來了，帶回 <b>${S.jpRev} 兩白銀</b>。</p>
          <h3>冬天：裝船去巴達維亞</h3><p>東北季風把帆船往南推。選出要送去<b>巴達維亞</b>的貨，最多 ${CAP} 箱；沒賣掉的會一直放在倉庫。</p>
          ${G.filter(g => S.inv[g.k] + S.bt[g.k] > 0).map(g => stepper(g.k, S.bt[g.k], S.inv[g.k] > 0 && sum(S.bt) < CAP, g.n, `巴達維亞收購 ${g.bt} 兩／箱・倉庫還有 ${S.inv[g.k]} 箱`)).join('') || '<p class="note">倉庫已經空了。</p>'}
          <div class="tr-pep">${stepper('pep', S.pep, S.pep < pepMax, '回程買胡椒', `巴達維亞 ${PEP.buy} 兩／箱，明年春天賣給中國商人 ${PEP.sell} 兩／箱`)}</div>
          <button class="tr-go" id="trGo" type="button">開船去巴達維亞 →</button>`;
        c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
          const k = b.dataset.k, d = +b.dataset.d;
          if (k === 'pep') { S.pep = clamp(S.pep + d, 0, pepMax); card(); return; }
          if (d > 0 && S.inv[k] > 0 && sum(S.bt) < CAP) { S.inv[k]--; S.bt[k]++; }
          if (d < 0 && S.bt[k] > 0) { S.bt[k]--; S.inv[k]++; }
          card();
        });
        $('#trGo').onclick = () => {
          S.btRev = G.reduce((a, g) => a + S.bt[g.k] * g.bt, 0);
          S.silver += S.btRev - S.pep * PEP.buy;
          S.pepRev = S.pep * PEP.sell;
          S.silver += S.pepRev;
          drawRoute(TP.an, TP.bat, '#009E73', 'tr-a3', 0.12, true);
          setTimeout(() => drawRoute(TP.bat, TP.an, '#009E73', 'tr-a3', 0.12, true), 650);
          S.step = 4;
          card();
        };
        return;
      }
      if (S.step === 4) {
        season('1641 年 春：結算');
        drawWind('spring');
        const left = sum(S.inv), gain = S.silver - START;
        const per = G.map(g => ({ g, n: S.jp[g.k] + S.bt[g.k], p: S.jp[g.k] * (g.jp - g.buy) + S.bt[g.k] * (g.bt - g.buy) })).filter(x => x.n);
        const best = per.slice().sort((a, b) => b.p - a.p)[0];
        const hides = S.bought.hide;
        c.innerHTML = `<h3>一年過去了</h3>
          <p class="tr-big">${gain >= 0 ? '公司賺了' : '公司虧了'} <b>${Math.abs(gain)} 兩</b>白銀${left ? `，倉庫還剩 ${left} 箱沒賣掉` : ''}</p>
          <div class="tr-bars">${per.map(x => `<div><span>${x.g.n}（${x.n} 箱）</span><i style="width:${Math.max(5, Math.min(100, Math.abs(x.p) * 2.5))}%;background:${x.p >= 0 ? '#0072B2' : '#D55E00'}"></i><b>${x.p >= 0 ? '+' : ''}${x.p}</b></div>`).join('')}${S.pep ? `<div><span>胡椒（${S.pep} 箱）</span><i style="width:${Math.min(100, S.pep * (PEP.sell - PEP.buy) * 2.5)}%;background:#009E73"></i><b>+${S.pep * (PEP.sell - PEP.buy)}</b></div>` : ''}</div>
          ${best ? `<p>最賺錢的是 <b>${best.g.n}</b>。</p>` : ''}
          <div class="qbox"><b>想一想，選一個並說出理由</b>大員商館賺的錢，大部分來自哪裡？
            <div class="tr-q" id="trQ"><button type="button" data-a="0">臺灣自己生產的東西</button><button type="button" data-a="1">把別的地方的東西買進來、再轉賣出去</button></div>
            <div id="trQfb" aria-live="polite"></div>
          </div>
          ${hides >= 5 ? `<p class="tr-warn"><span class="cb" style="--cb:#007a59">鹿</span>你這一年收購了約 ${hides * 1000} 張鹿皮。真實的帳本上，1637、1638 年臺灣一年就運出了 14 萬到 15 萬張鹿皮。去<a href="#deer">「部落的獵人」</a>看看梅花鹿後來怎麼了。</p>` : ''}
          <button class="tr-go alt" id="trAgain" type="button">再玩一次，換個買法</button>`;
        $('#trAgain').onclick = () => { reset(); S.step = 1; card(); };
        $('#trQ').onclick = e => {
          const b = e.target.closest('[data-a]');
          if (!b) return;
          $$('#trQ button').forEach(x => x.classList.toggle('sel', x === b));
          $('#trQfb').innerHTML = `<p style="margin-top:8px">${b.dataset.a === '1' ? '<b class="ok">說得好！</b>' : '<b class="no">再看看你的帳本。</b>'} 生絲和瓷器都是向中國商人買的，日本人付的是白銀，胡椒來自南洋。大員自己生產的蔗糖和鹿皮也賣得出去，但最賺錢的是<b>把中國的生絲轉賣到日本</b>。像大員這樣，靠著位置把貨物買進、再轉運賣出的港口，就叫做<b>轉運站</b>。</p>
            <p class="note" style="margin-top:6px">真實的大員：1640 年，荷蘭人從大員運到日本的生絲，價值大約 75 萬荷盾；臺灣的糖運到波斯，比運到日本更賺錢。</p>
            <p class="src">出處：吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉，<a href="https://doi.org/10.6277/TER.2016.443.1" target="_blank" rel="noopener">《經濟論文叢刊》44 卷 3 期</a></p>`;
        };
      }
    }
    reset();
    card();
  })();

  /* =========================================================
     4-3 遊戲：部落獵人（#deer）：升級插畫生態畫布＋即時折線圖
     ========================================================= */
  (function () {
    const cv = $('#deerCv');
    if (!cv) return;
    const c = cv.getContext('2d'), W = 760, H = 440, PL = [62, 560];
    const RD = [
      { y: 1624, t: '荷蘭商人來了！', d: '荷蘭商人說：「一張鹿皮可以換鹽、布或鐵器。」族人都很想要那些新東西。' },
      { y: 1632, t: '鄰近的部落也開始多打鹿', d: '鹿皮越來越值錢，附近的部落為了換更多日常用品，不再只在冬天打獵了。' },
      { y: 1640, t: '漢人帶著陷阱來了', d: '荷蘭人讓漢人也來捕鹿。漢人用陷阱，一次可以抓好多隻。這不是你能決定的。' },
      { y: 1648, t: '平原上的陷阱越來越多', d: '到處都是陷阱，連小鹿也逃不掉。' },
      { y: 1656, t: '獵場越來越安靜了', d: null },
      { y: 1664, t: '鄭氏政權來了', d: '鄭氏軍隊在平原上屯墾，草原開始變成農田，鹿可以住的地方變少了。' },
      { y: 1672, t: '漢人移民越來越多', d: '越來越多漢人來臺灣開墾，農田一年比一年大。' }
    ];
    const CH = {
      trad: ['守規矩：只在冬天打獵', 0.06, '鹿群可以慢慢長回來，但換到的東西比較少。'],
      more: ['多打一些，換點東西', 0.16, '一年四季都去打獵，換到更多鹽、布和鐵器。'],
      max: ['能打多少就打多少', 0.30, '把鹿皮全部拿去換，族人馬上就能過好日子。']
    };
    const farmAt = y => y < 1662 ? 0 : Math.min(0.82, (y - 1662) * 0.045);
    function simStep(st, ch, prev, y, dt) {
      const K = 150 * (1 - farmAt(y)) + 4;
      const nb = y < 1632 ? 0 : 0.05 + ((prev === 'max' || ch === 'max') ? 0.04 : 0);
      const tr = y < 1640 ? 0 : y < 1648 ? 0.07 : 0.11;
      const h = CH[ch][1];
      st.g += h * st.N * dt;
      st.N = Math.max(0, st.N + dt * (0.32 * st.N * (1 - st.N / K)) - (h + nb + tr) * st.N * dt);
    }
    function simAll(chs) {
      const st = { N: 150, g: 0 }, pts = [[1624, 150]];
      let prev = null;
      RD.forEach((r, i) => {
        for (let k = 0; k < 32; k++) simStep(st, chs[i], prev, r.y + k / 4, 0.25);
        prev = chs[i];
        pts.push([r.y + 8, st.N]);
      });
      return { pts, g: Math.round(st.g / 5), N: st.N };
    }

    let st, ri, chs, hist, anim = null, year = 1624, deer = [], traps = [], hunters = [], nh = 1;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const farmX = () => PL[0] + farmAt(year) * (PL[1] - PL[0]);

    function addDeer(n) {
      for (let k = 0; k < n; k++) {
        const fx = farmX();
        deer.push({ x: rnd(Math.max(fx + 14, PL[0] + 34), W - 44), y: rnd(72, H - 36), vx: rnd(-0.35, 0.35), vy: rnd(-0.3, 0.3), stag: k % 4 === 0 });
      }
    }
    function sync() {
      const want = Math.round(st.N);
      while (deer.length > want) deer.splice(Math.floor(Math.random() * deer.length), 1);
      if (deer.length < want) addDeer(want - deer.length);
      while (hunters.length < nh) hunters.push({ x: rnd(PL[0] + 30, PL[1]), y: rnd(86, H - 64), t: rnd(0, 6) });
      while (hunters.length > nh) hunters.pop();
      const wantT = year < 1640 ? 0 : year < 1648 ? 6 : 14;
      while (traps.length < wantT) traps.push({ x: rnd(PL[0] + 95, PL[1] + 30), y: rnd(84, H - 34) });
      traps = traps.filter(t => t.x > farmX() + 10);
    }

    function drawLiveChart(final) {
      const series = [{ pts: hist, color: '#007a59', w: 3.5 }];
      if (final) {
        const all = simAll(Array(7).fill('trad')), grd = simAll(Array(7).fill('max'));
        series.unshift({ pts: grd.pts, color: '#D55E00', dash: '3 4', w: 2.2 }, { pts: all.pts, color: '#7c8f96', dash: '6 5', w: 2.2 });
        $('#deerLeg').innerHTML = '<span><i style="background:#007a59"></i>你的選擇</span><span><i style="background:#7c8f96"></i>每回合都守規矩</span><span><i style="background:#D55E00"></i>每回合都拚命打</span>';
      } else {
        $('#deerLeg').innerHTML = '<span><i style="background:#007a59"></i>梅花鹿數量變化（每完成一回合即時更新）</span>';
      }
      lineChart('#deerChart', series, { x: [1624, 1680], y: [0, 160], w: 680, h: 160, ylab: '梅花鹿（示意）', xt: 7 });
    }

    function reset() {
      st = { N: 150, g: 0 }; ri = 0; chs = []; hist = [[1624, 150]]; year = 1624;
      deer = []; traps = []; hunters = []; nh = 1;
      addDeer(150); sync(); drawLiveChart(false); cardRound(null); draw();
    }
    function dots() {
      $('#dgDots').innerHTML = RD.map((r, i) => `<i class="${i < ri ? 'done' : i === ri ? 'on' : ''}">${r.y}</i>`).join('') +
        `<i class="${ri >= RD.length ? 'on' : ''}">1680</i>`;
    }
    function cardRound(res) {
      dots();
      const r = RD[ri];
      const dtxt = r.d || (st.N < 40 ? '你出去打獵，走了好久都看不到鹿。族人開始擔心：以後要拿什麼去換東西？' : '鹿還有一些，可是比以前難找了。');
      $('#dgCard').innerHTML = (res || '') + `<span class="pill" style="background:var(--leaf)">第 ${ri + 1} 回合，共 ${RD.length} 回合　${r.y}–${r.y + 8} 年</span>` +
        `<h3 style="margin-top:8px">${r.t}</h3><p>${dtxt}</p>` +
        `<p style="font-weight:700;margin-top:10px">這 8 年，你要怎麼打獵？</p>` +
        `<div class="choice">${Object.entries(CH).map(([k, v]) => `<button type="button" data-c="${k}"><b>${v[0]}</b><span>${v[2]}</span></button>`).join('')}</div>`;
    }

    $('#dgCard').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || anim) return;
      if (b.dataset.act === 'again') { reset(); wake(); return; }
      const ch = b.dataset.c;
      if (!ch) return;
      chs.push(ch);
      nh = ch === 'trad' ? 1 : ch === 'more' ? 3 : 5;
      const N0 = st.N, g0 = st.g, prev = chs[ri - 1] || null, y0 = RD[ri].y;
      let k = 0;
      $$('#dgCard button').forEach(x => x.disabled = true);
      wake();
      anim = setInterval(() => {
        simStep(st, ch, prev, y0 + k / 4, 0.25);
        k++;
        year = y0 + k / 4;
        sync();
        if (U4_RM() || !raf) draw();
        if (k >= 32) {
          clearInterval(anim); anim = null;
          hist.push([y0 + 8, st.N]);
          ri++;
          const got = Math.round((st.g - g0) / 5);
          const res = `<div class="dg-res"><b>${y0}–${y0 + 8} 年的結果</b><span>鹿群：${Math.round(N0)} → <b style="color:${st.N < N0 * 0.6 ? 'var(--typhoon)' : 'var(--leaf)'}">${Math.round(st.N)}</b> 隻</span><span>換到日常用品 <b>${got}</b> 件</span></div>`;
          if (ri >= RD.length) end(res);
          else { drawLiveChart(false); cardRound(res); }
        }
      }, 75);
    });

    function end(res) {
      dots();
      const grd = simAll(Array(7).fill('max')), G = Math.round(st.g / 5), N = st.N;
      const v = N >= 18
        ? '1680 年，平原上還有一些梅花鹿，你的子孫還能打獵。不過你也發現了：就算你守規矩，陷阱和開墾還是讓鹿越來越少。'
        : N >= 5 ? '1680 年，平原上的梅花鹿已經很少了。族人很難再靠打鹿換東西，生活開始改變。'
        : '1680 年，平原上幾乎看不到梅花鹿了。沒有鹿，就換不到東西，族人原本的生活方式也很難維持下去。';
      $('#dgCard').innerHTML = res + `<span class="pill" style="background:var(--leaf)">遊戲結束</span>` +
        `<h3 style="margin-top:8px">60 年後的獵場</h3><p>${v}</p>` +
        `<p>你一共換到 <b>${G}</b> 件日常用品，平原上還有 <b>${Math.round(N)}</b> 隻鹿。如果一開始就拚命打，只能換到約 ${grd.g} 件，因為鹿很快就被打光了。</p>` +
        `<div class="qbox"><b>真實的歷史</b>荷蘭人的帳本上，1637、1638 年一年就運出 14 萬到 15 萬張鹿皮（見<a href="#deerskin">「一船一船的鹿皮去哪裡了？」</a>）。加上陷阱捕鹿和開墾，西部平原的梅花鹿幾乎消失。後來臺灣野外的梅花鹿一度絕跡，墾丁國家公園從 1980 年代開始復育，再把梅花鹿放回野外。</div>` +
        `<div class="qbox"><b>想一想</b>梅花鹿變少，對靠打鹿生活的原住民有什麼影響？</div>` +
        `<button type="button" class="bigbtn alt" data-act="again" style="margin-top:12px">再玩一次，換個做法</button>`;
      drawLiveChart(true);
    }

    function draw() {
      c.clearRect(0, 0, W, H);
      /* 臺灣海峽漸層與海浪細紋 */
      const seaG = c.createLinearGradient(0, 0, PL[0], 0);
      seaG.addColorStop(0, '#8dbcd0'); seaG.addColorStop(1, '#c4e0ea');
      c.fillStyle = seaG; c.fillRect(0, 0, PL[0] + 10, H);
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.4;
      for (let y = 36; y < H; y += 44) {
        c.beginPath(); c.moveTo(10, y); c.quadraticCurveTo(28, y - 5, 44, y); c.stroke();
      }
      /* 西部草澤平原（暖草地漸層 + 細緻等高地形線） */
      const plG = c.createLinearGradient(PL[0], 0, PL[1], 0);
      plG.addColorStop(0, '#dde4be'); plG.addColorStop(0.65, '#cfe0b0'); plG.addColorStop(1, '#b6cf97');
      c.fillStyle = plG;
      c.beginPath(); c.moveTo(PL[0], 0);
      for (let y = 0; y <= H; y += 40) c.lineTo(PL[0] + Math.sin(y * 0.03) * 6, y);
      c.lineTo(W, H); c.lineTo(W, 0); c.closePath(); c.fill();

      /* 淡色等高線 */
      c.strokeStyle = 'rgba(110,138,84,0.22)'; c.lineWidth = 1;
      for (let x = PL[0] + 90; x < PL[1]; x += 85) {
        c.beginPath(); c.moveTo(x, 0);
        for (let y = 0; y <= H; y += 30) c.lineTo(x + Math.sin(y * 0.02 + x) * 14, y);
        c.stroke();
      }

      /* 東邊山脈丘陵多層稜線 */
      [[PL[1], '#9eb983', 0], [PL[1] + 56, '#84a36b', 28], [PL[1] + 115, '#6a8b56', 54]].forEach(([bx, col, off]) => {
        c.fillStyle = col; c.beginPath(); c.moveTo(bx, H);
        for (let y = H; y >= 0; y -= 22) c.lineTo(bx + Math.sin(y * 0.04 + off) * 16, y);
        c.lineTo(W, 0); c.lineTo(W, H); c.closePath(); c.fill();
      });

      /* 鄭氏以後開墾農田格網 */
      const fx = farmX();
      if (fx > PL[0] + 4) {
        for (let x = PL[0] + 2; x < fx; x += 28) {
          for (let y = 6; y < H - 6; y += 24) {
            c.fillStyle = ((x / 28 + y / 24) | 0) % 2 ? '#b4cf72' : '#cadc8b';
            c.fillRect(x, y, 26, 22);
            c.strokeStyle = '#8cab56'; c.lineWidth = 0.8; c.strokeRect(x + 0.5, y + 0.5, 25, 21);
          }
        }
        c.fillStyle = '#4a6423'; c.font = 'bold 14px "Noto Sans TC",sans-serif';
        c.fillText('開墾農田', Math.max(PL[0] + 10, fx - 64), 26);
      }

      /* 區域標示 */
      c.fillStyle = '#1b5570'; c.font = '600 13px "Noto Sans TC",sans-serif';
      c.save(); c.translate(22, H / 2); c.rotate(-Math.PI / 2); c.fillText('臺灣海峽', -26, 0); c.restore();
      c.fillStyle = '#f2f7ec'; c.font = 'bold 14px "Noto Sans TC",sans-serif'; c.fillText('淺山與山區', W - 82, 26);

      /* 西拉雅部落與換回的日常用品 */
      const vx = Math.min(PL[1] - 90, fx + 18), vy = H - 62;
      for (let i = 0; i < 3; i++) {
        const hx = vx + i * 28;
        c.fillStyle = '#8b5e34'; c.beginPath(); c.moveTo(hx - 2, vy + 18); c.lineTo(hx + 11, vy + 3); c.lineTo(hx + 24, vy + 18); c.closePath(); c.fill();
        c.fillStyle = '#d3a970'; c.fillRect(hx + 3, vy + 18, 16, 12);
      }
      c.fillStyle = '#10313b'; c.font = 'bold 13px "Noto Sans TC",sans-serif'; c.fillText('你的部落', vx, vy - 4);
      const goods = Math.min(40, Math.round(st.g / 5));
      for (let i = 0; i < goods; i++) {
        c.fillStyle = ['#f5f5f5', '#0072B2', '#5E5E5E'][i % 3];
        c.fillRect(vx + 86 + (i % 10) * 8, vy + 24 - Math.floor(i / 10) * 7, 6.5, 5.5);
      }

      /* 陷阱（X 標記） */
      traps.forEach(t => {
        c.strokeStyle = '#7a3c16'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(t.x - 6, t.y - 6); c.lineTo(t.x + 6, t.y + 6); c.moveTo(t.x + 6, t.y - 6); c.lineTo(t.x - 6, t.y + 6); c.stroke();
      });

      /* 梅花鹿群（含白色梅花斑點與鹿角） */
      deer.forEach(d => {
        const dir = d.vx >= 0 ? 1 : -1;
        c.fillStyle = '#a8642c';
        c.beginPath(); c.ellipse(d.x, d.y, 8, 4.5, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(d.x + dir * 7.5, d.y - 4.5, 3, 0, Math.PI * 2); c.fill();
        if (d.stag) {
          c.strokeStyle = '#6c401a'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(d.x + dir * 8, d.y - 7); c.lineTo(d.x + dir * 10, d.y - 11); c.stroke();
        }
        c.strokeStyle = '#7a451d'; c.lineWidth = 1.3;
        c.beginPath(); c.moveTo(d.x - 4.5, d.y + 3); c.lineTo(d.x - 4.5, d.y + 9); c.moveTo(d.x + 4.5, d.y + 3); c.lineTo(d.x + 4.5, d.y + 9); c.stroke();
        c.fillStyle = '#fff5e0';
        c.beginPath(); c.arc(d.x - 2, d.y - 1, 1.1, 0, Math.PI * 2); c.arc(d.x + 2, d.y, 1.1, 0, Math.PI * 2); c.fill();
      });

      /* 獵人 */
      hunters.forEach(h => {
        c.fillStyle = '#2c221b';
        c.beginPath(); c.arc(h.x, h.y - 10, 3.8, 0, Math.PI * 2); c.fill();
        c.fillRect(h.x - 2.4, h.y - 6, 4.8, 10);
        c.strokeStyle = '#2c221b'; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(h.x + 3, h.y - 4); c.lineTo(h.x + 12, h.y - 12); c.stroke();
      });

      $('#deerYear').textContent = Math.floor(year) + ' 年';
      $('#deerN').textContent = `梅花鹿（示意）：${Math.round(st.N)} 隻`;
      $('#deerG').textContent = `換到的東西：${Math.round(st.g / 5)} 件`;
    }

    let last = 0, raf = 0, seen = false, idleAt = 0;
    const wake = () => {
      idleAt = performance.now() + 12000;
      if (!raf && seen && !document.hidden && !U4_RM()) { last = 0; raf = requestAnimationFrame(frame); }
      if (U4_RM()) draw();
    };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) wake(); }, { threshold: 0.05 }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    function frame(t) {
      raf = 0;
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      const fx = farmX();
      deer.forEach(d => {
        d.vx = clamp(d.vx + rnd(-0.08, 0.08), -0.8, 0.8);
        d.vy = clamp(d.vy + rnd(-0.08, 0.08), -0.6, 0.6);
        if (d.x < fx + 14) d.vx += 0.25;
        if (d.x > W - 18) d.vx -= 0.2;
        if (d.y < 60) d.vy += 0.12;
        if (d.y > H - 24) d.vy -= 0.12;
        d.x += d.vx * dt * 60; d.y += d.vy * dt * 60;
      });
      hunters.forEach(h => {
        h.t += dt;
        h.x = clamp(h.x + Math.cos(h.t * 0.7) * 0.6, fx + 14, PL[1] + 50);
        h.y = clamp(h.y + Math.sin(h.t * 0.5) * 0.4, 70, H - 40);
      });
      draw();
      if (seen && !document.hidden && (anim || t < idleAt)) raf = requestAnimationFrame(frame);
    }
    reset();
  })();

  /* =========================================================
     4-5 後來呢：鹿場變成了田（#c4-after 三時期互動剖面）
     ========================================================= */
  (function () {
    const svg = d3.select('#afSvg');
    if (svg.empty()) return;
    const ERAS = [
      {
        t: '荷蘭人來以前：草原與鹿場',
        cap: '西部平原長滿草原與灌木，梅花鹿成群奔跑，原住民族依季節在這裡打獵。',
        p: '平原上有很多梅花鹿，原住民族以「社」為單位在這裡打獵、耕作，過著自給自足的生活。',
        farm: 0, cane: 0, deer: 9
      },
      {
        t: '荷蘭時期（1624–1662）：鹿皮出口與甘蔗田',
        cap: '荷蘭東印度公司收購大量鹿皮運往日本，並從福建招來漢人開墾甘蔗與稻米。',
        p: '鹿皮大量賣到日本；公司招漢人來種甘蔗和稻米。蔗糖是拿去賣的貨，稻米是給島上的人吃的。',
        farm: 3, cane: 4, deer: 4
      },
      {
        t: '鄭氏時期（1661–1683）：軍隊屯田變農田',
        cap: '數萬名士兵與家眷來臺，鄭成功與鄭經大力推動「屯田」，草原幾乎全變成農田。',
        p: '一下子來了好幾萬名士兵和家眷，糧食不夠，鄭成功命令軍隊「屯田」：一邊駐守，一邊開墾種田。鄭經的時候開墾得更多，臺灣慢慢變成以農業為主的地方。',
        farm: 8, cane: 4, deer: 1
      }
    ];

    function render(idx) {
      const e = ERAS[idx];
      $$('#afTabs [data-a]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.a === idx)));
      svg.selectAll('*').remove();

      /* 天空與遠山 */
      svg.append('rect').attr('width', 720).attr('height', 155).attr('fill', '#dfeef3');
      svg.append('path').attr('d', 'M0,155 L110,115 L230,145 L390,82 L530,130 L640,68 L720,104 L720,155 Z').attr('fill', '#9eb595');
      svg.append('path').attr('d', 'M0,155 L720,155 L720,320 L0,320 Z').attr('fill', '#d2e2b4');

      /* 農田與甘蔗田格線 */
      for (let i = 0; i < e.farm; i++) {
        const x = 28 + i * 74;
        svg.append('rect').attr('x', x).attr('y', 178).attr('width', 66).attr('height', 56).attr('rx', 4)
          .attr('fill', i % 2 ? '#b4cf72' : '#c6dc88').attr('stroke', '#87a74f').attr('stroke-width', 1.2);
      }
      for (let i = 0; i < e.cane; i++) {
        const x = 44 + i * 96;
        svg.append('rect').attr('x', x).attr('y', 246).attr('width', 84).attr('height', 46).attr('rx', 4)
          .attr('fill', '#8fb662').attr('stroke', '#678c41').attr('stroke-width', 1.2);
        for (let k = 0; k < 5; k++) {
          svg.append('line').attr('x1', x + 12 + k * 15).attr('y1', 284).attr('x2', x + 12 + k * 15).attr('y2', 256)
            .attr('stroke', '#4d6f2c').attr('stroke-width', 2);
        }
      }

      /* 梅花鹿剪影（隨時期銳減） */
      const DEER_POS = [[110, 210], [210, 260], [310, 200], [420, 250], [520, 205], [610, 258], [160, 286], [370, 284], [580, 192]];
      DEER_POS.slice(0, e.deer).forEach(([dx, dy]) => {
        const g = svg.append('g').attr('transform', `translate(${dx},${dy})`);
        g.append('ellipse').attr('rx', 12).attr('ry', 6.5).attr('fill', '#a8642c');
        g.append('circle').attr('cx', 11).attr('cy', -7).attr('r', 4.2).attr('fill', '#a8642c');
        g.append('line').attr('x1', -6).attr('y1', 4).attr('x2', -6).attr('y2', 13).attr('stroke', '#6e3f19').attr('stroke-width', 2);
        g.append('line').attr('x1', 6).attr('y1', 4).attr('x2', 6).attr('y2', 13).attr('stroke', '#6e3f19').attr('stroke-width', 2);
        g.append('circle').attr('cx', -3).attr('cy', -1).attr('r', 1.5).attr('fill', '#fff5e0');
        g.append('circle').attr('cx', 3).attr('cy', 1).attr('r', 1.5).attr('fill', '#fff5e0');
      });

      /* 標籤 */
      if (e.farm) svg.append('text').attr('class', 'mlabel').attr('x', 36).attr('y', 172).text('開墾稻田');
      if (e.cane) svg.append('text').attr('class', 'mlabel').attr('x', 44).attr('y', 242).text('甘蔗田');
      svg.append('text').attr('class', 'mlabel').attr('x', 694).attr('y', 172).attr('text-anchor', 'end').text(e.deer >= 4 ? '草原鹿場' : '梅花鹿已極稀少');

      $('#afCap').textContent = e.cap;
      $('#afEraCard').innerHTML = `<h3>${e.t}</h3><p>${e.p}</p>`;
    }

    $('#afTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (b) render(+b.dataset.a);
    });
    render(0);
  })();
})();
