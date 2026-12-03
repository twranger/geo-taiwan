/* 第四單元第五章：1661–1662 鄭荷之戰（第二版全面重構）
   5-1 領航員挑戰（#luermen）：海圖上直接點航道與城堡＋砲火射程扇形＋潮汐水深/日夜即時連動海圖
   5-2 圍城九個月（#siege）：285 天連續時間滑桿＋戰局壓力表＋籧篨攻碉堡動畫＋兵力組成比較
   5-3 說好的事，做到了嗎？（#treaty 下半部；上半部條約桌在 ch5-treaty.js）
   史實與出處完全保留（周婉窈《少年臺灣史》第二篇 3、Atlas of Mutual Heritage、VOC Warfare、USC US-China Institute）。 */
(function () {
  'use strict';
  if (typeof d3 === 'undefined') return;

  /* 共用：繪製十七世紀台江內海歷史海圖（含可連動的水淺沙洲群與日夜遮罩） */
  function drawTaijiangChart(svg, W, H) {
    svg.selectAll('*').remove();
    const defs = svg.append('defs');
    const sg = defs.append('linearGradient').attr('id', svg.attr('id') + '-sea').attr('x1', 0).attr('x2', 1);
    sg.append('stop').attr('offset', '0%').attr('stop-color', '#3a7fa3');
    sg.append('stop').attr('offset', '55%').attr('stop-color', '#65aac7');
    sg.append('stop').attr('offset', '100%').attr('stop-color', '#94cbe0');

    const wp = defs.append('pattern').attr('id', svg.attr('id') + '-wave').attr('width', 52).attr('height', 28).attr('patternUnits', 'userSpaceOnUse');
    wp.append('path').attr('d', 'M2 14q11-6 22 0t22 0').attr('fill', 'none').attr('stroke', 'rgba(255,255,255,0.28)').attr('stroke-width', 1.4);

    const sx = W / 760, sy = H / 500;
    const g = svg.append('g').attr('transform', `scale(${sx},${sy})`);

    g.append('rect').attr('width', 760).attr('height', 500).attr('fill', `url(#${svg.attr('id')}-sea)`);
    g.append('rect').attr('width', 760).attr('height', 500).attr('fill', `url(#${svg.attr('id')}-wave)`);

    const rhumb = g.append('g').attr('stroke', 'rgba(255,255,255,0.16)').attr('stroke-width', 0.9);
    for (let a = 0; a < 180; a += 30) {
      const r = a * Math.PI / 180;
      rhumb.append('line').attr('x1', 120 - Math.cos(r) * 700).attr('y1', 350 - Math.sin(r) * 700)
        .attr('x2', 120 + Math.cos(r) * 700).attr('y2', 350 + Math.sin(r) * 700);
    }

    g.append('path').attr('fill', '#add9e8').attr('stroke', '#7ebcd4').attr('stroke-width', 2)
      .attr('d', 'M158 0 L592 0 Q626 84 612 156 Q635 218 616 274 Q628 344 580 398 Q544 456 498 500 L410 500 Q366 426 350 344 Q342 302 318 272 L310 240 Q262 188 214 146 Z');

    /* 鹿耳門水下淺灘（漲潮時透明淹沒、退潮時浮出顯影） */
    const shoalG = g.append('g').attr('class', 'lm-shoals');
    [[214, 136, 28, 12], [242, 156, 23, 9], [188, 122, 17, 8], [272, 174, 21, 8], [228, 116, 15, 7]].forEach(([x, y, rx, ry]) => {
      shoalG.append('ellipse').attr('cx', x).attr('cy', y).attr('rx', rx).attr('ry', ry)
        .attr('fill', '#e3d8a8').attr('stroke', '#b9a66b').attr('stroke-dasharray', '3 3');
    });

    g.append('path').attr('fill', '#d2e2b4').attr('stroke', '#8cad70').attr('stroke-width', 2)
      .attr('d', 'M592 0 L760 0 L760 500 L498 500 Q544 456 580 398 Q628 344 616 274 Q635 218 612 156 Q626 84 592 0 Z');
    [[668, 92], [686, 176], [656, 344], [692, 412], [712, 258]].forEach(([x, y]) => {
      const fg = g.append('g').attr('transform', `translate(${x},${y})`);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        fg.append('rect').attr('x', i * 13).attr('y', j * 10).attr('width', 11.5).attr('height', 8.5)
          .attr('fill', (i + j) % 2 ? '#b8d486' : '#c6df98');
      }
    });

    const SAND = '#ecdca6', SANDL = '#bfa862';
    [
      'M118 0 L152 0 Q182 60 200 112 Q196 122 188 118 Q162 60 118 0 Z',
      'M224 148 Q260 174 294 212 Q291 221 282 219 Q246 189 216 156 Q214 148 224 148 Z',
      'M314 256 Q342 252 352 272 Q362 312 370 354 Q385 416 412 500 L392 500 Q366 426 352 366 Q342 314 321 280 Q310 266 314 256 Z'
    ].forEach(d => g.append('path').attr('fill', SAND).attr('stroke', SANDL).attr('stroke-width', 1.6).attr('d', d));

    const nightOverlay = g.append('rect').attr('width', 760).attr('height', 500)
      .attr('fill', '#0d1b2e').attr('opacity', 0).attr('pointer-events', 'none');

    addCompass(svg, 36, 44);
    return { g, defs, shoalG, nightOverlay };
  }

  function drawFort(parent, x, y, name, side, star) {
    const g = parent.append('g').attr('class', 'lm-fort').attr('transform', `translate(${x},${y})`);
    if (star) {
      g.append('path').attr('d', 'M0,-14 L5,-5 L14,0 L5,5 L0,14 L-5,5 L-14,0 L-5,-5 Z')
        .attr('fill', '#8a5a33').attr('stroke', '#ffffff').attr('stroke-width', 1.6);
    } else {
      g.append('path').attr('d', 'M-11 8V-5h4v-4h4v4h6v-4h4v4h4V8z')
        .attr('fill', '#8a5a33').attr('stroke', '#ffffff').attr('stroke-width', 1.5);
    }
    const flag = g.append('path').attr('class', 'fort-flag').attr('d', 'M0 -11V-24l11 4.5-11 4.5')
      .attr('fill', '#E69F00').attr('stroke', '#5a3d22').attr('stroke-width', 1);
    const tx = side === 'b' || side === 't' ? 0 : side === 'l' ? -18 : 18;
    const ty = side === 'b' ? 28 : side === 't' ? -28 : 5;
    g.append('text').attr('class', 'lm-lab fort').attr('x', tx).attr('y', ty)
      .attr('text-anchor', side === 'b' || side === 't' ? 'middle' : side === 'l' ? 'end' : 'start').text(name);
    return { g, flag };
  }

  /* =========================================================
     5-1 1661 年，你是鄭成功的領航員（#luermen）
     ========================================================= */
  (function () {
    const svg = d3.select('#lmSvg');
    if (svg.empty()) return;
    const { g, shoalG, nightOverlay } = drawTaijiangChart(svg, 760, 500);

    /* 熱蘭遮城大砲警戒扇形（直覺顯示為何大員港道極危險） */
    const cannonCone = g.append('path')
      .attr('d', 'M336,272 L238,204 A120,120 0 0,0 232,318 Z')
      .attr('fill', '#c93b22').attr('fill-opacity', 0.16).attr('stroke', '#c93b22').attr('stroke-dasharray', '5 4').attr('stroke-width', 1.4);

    const lab = (x, y, t, c, o = {}) => g.append('text').attr('x', x).attr('y', y)
      .attr('class', 'lm-lab' + (c ? ' ' + c : '')).attr('text-anchor', o.a || 'middle')
      .attr('transform', o.r ? `rotate(${o.r} ${x} ${y})` : null).text(t);
    lab(92, 354, '臺灣海峽', 'sea');
    lab(470, 148, '台江內海', 'sea2');
    lab(680, 42, '臺灣本島', 'land');
    lab(250, 180, '北線尾', 'sand', { r: 42 });
    lab(372, 424, '七鯤身', 'sand', { r: 70 });
    lab(172, 60, '加老灣', 'sand', { r: 58 });

    const fZ = drawFort(g, 336, 272, '熱蘭遮城', 'r', true);
    const fP = drawFort(g, 640, 272, '普羅民遮城', 'b', false);
    g.append('text').attr('class', 'lm-lab small').attr('x', 640).attr('y', 322).attr('text-anchor', 'middle').text('（赤崁）');
    g.append('g').attr('transform', 'translate(596,238)').call(hg => {
      hg.append('circle').attr('r', 4.5).attr('fill', '#0072B2').attr('stroke', '#fff').attr('stroke-width', 1.4);
      hg.append('text').attr('class', 'lm-lab small').attr('x', 8).attr('y', -10).text('禾寮港');
    });

    function junk(target, col, sail) {
      target.append('path').attr('d', 'M-14 2h28l-6 8h-16z').attr('fill', col).attr('stroke', '#3b2410').attr('stroke-width', 0.8);
      target.append('path').attr('d', 'M-3 2V-16M6 2V-10').attr('stroke', '#5a3d22').attr('stroke-width', 1.6);
      target.append('path').attr('d', 'M-3 -15q-9 7 0 15M6 -9q-6 5 0 10').attr('fill', sail).attr('stroke', '#5a3d22').attr('stroke-width', 0.8);
    }
    function dship(x, y) {
      const dg = g.append('g').attr('transform', `translate(${x},${y})`);
      dg.append('path').attr('d', 'M-16 2h32l-6 9h-20z').attr('fill', '#3a2c22');
      dg.append('path').attr('d', 'M0 2V-20').attr('stroke', '#3a2c22').attr('stroke-width', 1.6);
      dg.append('rect').attr('x', -9).attr('y', -18).attr('width', 18).attr('height', 14).attr('fill', '#ffffff').attr('stroke', '#3a2c22').attr('stroke-width', 0.8);
      [['#E69F00', -20], ['#ffffff', -17], ['#0072B2', -14]].forEach(([c, yy]) =>
        dg.append('rect').attr('x', 1).attr('y', yy - 4).attr('width', 10).attr('height', 3).attr('fill', c));
    }
    dship(300, 240);
    dship(370, 240);

    const fx = g.append('g');
    const routes = g.append('g');
    const hotspotsG = g.append('g');
    const fleet = [0, 1, 2, 3, 4].map(i => {
      const fg = g.append('g').attr('class', 'lm-ship');
      junk(fg, '#7a4a22', i % 2 ? '#c93b22' : '#f0b23c');
      return fg;
    });

    const RT = {
      start: 'M42 204 L64 208',
      A: 'M64 208 C156 228 230 240 280 242',
      Aback: 'M280 242 C230 240 146 228 64 208',
      B1: 'M64 208 C116 176 168 130 204 128',
      B2: 'M204 128 C242 146 314 186 438 228 S554 256 580 254',
      Bstuck: 'M204 128 C214 132 220 136 226 140',
      Z: 'M580 254 C522 258 438 264 376 266',
      Zback: 'M376 266 C448 264 522 258 580 254'
    };
    const pathNode = d => routes.append('path').attr('d', d).attr('fill', 'none').attr('stroke', 'none').node();
    const rnd = (a, b) => a + Math.random() * (b - a);
    let busy = false;

    function sail(key, ms, done, opt = {}) {
      const pn = pathNode(RT[key]), L = pn.getTotalLength(), gap = opt.gap ?? 16;
      const dur = U4_RM() ? 200 : ms;
      busy = true;
      if (opt.trail) routes.append('path').attr('d', RT[key]).attr('class', 'lm-trail').attr('stroke', opt.trail);
      const t = d3.timer(el => {
        const f = Math.min(1, el / dur);
        fleet.forEach((fg, i) => {
          const d = Math.max(0, f * L - i * gap * (1 - f * 0.3));
          const p = pn.getPointAtLength(Math.min(L, d)), q = pn.getPointAtLength(Math.min(L, d + 2));
          const back = q.x < p.x - 0.01;
          const off = [[0, 0], [-4, -14], [-4, 14], [-8, -26], [-8, 26]][i];
          fg.attr('transform', `translate(${p.x + off[0] * 0.6},${p.y + off[1] * 0.55}) scale(${back ? -1 : 1},1)${opt.tilt && f > 0.7 ? ` rotate(${opt.tilt * (f - 0.7) / 0.3})` : ''}`);
        });
        if (f >= 1) { t.stop(); busy = false; if (done) done(); }
      });
    }
    function placeAt(key) {
      const pn = pathNode(RT[key]), L = pn.getTotalLength();
      fleet.forEach((fg, i) => {
        const p = pn.getPointAtLength(Math.max(0, L - i * 16));
        const off = [[0, 0], [-4, -14], [-4, 14], [-8, -26], [-8, 26]][i];
        fg.attr('transform', `translate(${p.x + off[0] * 0.6},${p.y + off[1] * 0.55})`);
      });
    }
    function boom(x, y, n = 6) {
      if (U4_RM()) return;
      for (let i = 0; i < n; i++) {
        fx.append('circle').attr('cx', x + rnd(-18, 18)).attr('cy', y + rnd(-12, 12)).attr('r', 2).attr('fill', '#ffffff').attr('opacity', 0.95)
          .transition().delay(i * 140).duration(650).attr('r', rnd(10, 18)).attr('opacity', 0).remove();
        fx.append('circle').attr('cx', x + rnd(-10, 10)).attr('cy', y + rnd(-8, 8)).attr('r', 3).attr('fill', '#ff9a3c')
          .transition().delay(i * 140).duration(280).attr('r', 8).attr('opacity', 0).remove();
      }
    }

    /* 在海圖上建立可直接點擊的決策熱區 */
    function setMapTargets(list) {
      hotspotsG.selectAll('*').remove();
      list.forEach(({ x, y, text, cmd, warn }) => {
        const hg = hotspotsG.append('g').attr('class', 'lm-hotspot' + (warn ? ' warn' : ''))
          .attr('transform', `translate(${x},${y})`).attr('tabindex', 0).attr('role', 'button').attr('aria-label', text);
        const w = text.length * 14 + 26;
        hg.append('rect').attr('class', 'lm-hs-bg').attr('x', -w / 2).attr('y', -18).attr('width', w).attr('height', 36).attr('rx', 18);
        hg.append('text').attr('y', 5).text(text);
        hg.on('click', () => handleChoice(cmd));
        hg.on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleChoice(cmd); } });
      });
    }

    let step = 'route', miss = 0, moon = 8;
    const card = $('#lmCard'), tideBox = $('#lmTide');
    const setDate = t => { $('#lmDate').textContent = t; };
    const setTry = () => { $('#lmTry').textContent = miss ? `選錯 ${miss} 次` : ''; };

    function cardRoute() {
      step = 'route';
      nightOverlay.attr('opacity', 0);
      shoalG.attr('opacity', 0.9);
      cannonCone.style('display', null);
      setMapTargets([
        { x: 185, y: 120, text: '點此走鹿耳門水道', cmd: 'B', warn: false },
        { x: 226, y: 268, text: '點此走大員港道', cmd: 'A', warn: true }
      ]);
      card.innerHTML = `<span class="pill" style="background:#0072B2">第 1 關　選航道</span>
        <h3>要從哪裡開進台江內海？</h3>
        <p>1661 年 4 月，鄭成功帶著<b>一萬多到兩萬多名</b>士兵（不同資料寫的人數不一樣）、幾百艘船從金門出發，先在澎湖停留等待風向，現在來到台江內海外面。熱蘭遮城的大砲就對準大員港道（紅色警戒區）。</p>
        <div class="choice">
          <button type="button" data-c="A"><b>走大員港道</b><span>水比較深，大船好走。可是熱蘭遮城就在旁邊，城上有大砲，荷蘭戰船也守在這裡。</span></button>
          <button type="button" data-c="B"><b>走鹿耳門水道</b><span>離熱蘭遮城比較遠，荷蘭人幾乎沒有防守。可是水很淺、沙洲很多，大船很容易卡住。</span></button>
        </div>
        <details class="hintd"><summary>問問何斌</summary><p>何斌以前替荷蘭人工作，後來跑到廈門投靠鄭成功，還帶去一張臺灣的地圖。他說：「鹿耳門雖然淺，可是漲潮的時候，船開得過去。」</p></details>`;
    }
    function cardTide() {
      step = 'tide';
      setMapTargets([]);
      tideBox.hidden = false;
      card.innerHTML = `<span class="pill" style="background:#0072B2">第 2 關　等水漲</span>
        <h3>水好淺！什麼時候才過得去？</h3>
        <p>鹿耳門的沙洲很多，船底下要有大約 <b>1.8 公尺</b>深的水才不會卡住（示意）。海水每天漲潮、退潮兩次，每個月不同日子漲潮高度也不同。</p>
        <p>在地圖下方<b>選農曆日子、拉動時間</b>，注意海圖上的日夜光線與沙洲水深會一起變！覺得可以了，按「趁現在開船！」</p>
        <details class="hintd"><summary>小提示</summary><p>農曆初一（看不到月亮）和十五（滿月）前後，月亮和太陽一起拉動海水，漲潮特別高，叫做「大潮」。</p><p>還要選<b>白天</b>：晚上看不見水道和沙洲，船隊很容易撞上去。</p></details>
        <p class="lm-msg" id="lmMsg" aria-live="polite"></p>`;
      drawTide();
    }
    function cardAttack() {
      step = 'attack';
      nightOverlay.attr('opacity', 0);
      shoalG.attr('opacity', 0.45);
      cannonCone.style('display', null);
      setMapTargets([
        { x: 336, y: 218, text: '先攻熱蘭遮城', cmd: 'Z', warn: true },
        { x: 640, y: 218, text: '先攻普羅民遮城', cmd: 'P', warn: false }
      ]);
      card.innerHTML = `<span class="pill" style="background:#0072B2">第 3 關　先攻哪裡？</span>
        <h3>船隊在禾寮港登陸了</h3>
        <p>直接點海圖上的城堡，或用下方按鈕決定要先攻哪一座！</p>
        <div class="choice">
          <button type="button" data-c="Z"><b>攻打熱蘭遮城</b><span>荷蘭人在臺灣最堅固的城，城牆又高又厚，有很多大砲。打下來，荷蘭人就輸了。</span></button>
          <button type="button" data-c="P"><b>攻打普羅民遮城</b><span>就在赤崁，城比較小、守軍比較少，周圍是漢人的農田，有糧食。</span></button>
        </div>`;
    }
    function cardSiege() {
      step = 'siege';
      setMapTargets([
        { x: 336, y: 218, text: '強攻熱蘭遮城', cmd: 'hit', warn: true },
        { x: 336, y: 332, text: '包圍熱蘭遮城', cmd: 'wait', warn: false }
      ]);
      card.innerHTML = `<span class="pill" style="background:#0072B2">第 4 關　最後一戰</span>
        <h3>熱蘭遮城要怎麼拿下？</h3>
        <p>荷蘭長官揆一帶著士兵守在熱蘭遮城裡，不肯交出城堡。</p>
        <div class="choice">
          <button type="button" data-c="hit"><b>再強攻一次</b><span>集合所有士兵和大砲，一口氣衝進去。</span></button>
          <button type="button" data-c="wait"><b>包圍起來，等他們出來談判</b><span>守住四周，不讓糧食和援兵進城，慢慢等。</span></button>
        </div>`;
    }
    function bad(title, txt, again) {
      miss++; setTry();
      setMapTargets([]);
      card.innerHTML = `<span class="pill" style="background:var(--typhoon)">糟糕！</span><h3>${title}</h3>${txt}<div class="u4-nav-row"><button type="button" class="bigbtn cta" data-act="${again}">再選一次</button></div>`;
    }
    const rankTitle = () => miss === 0 ? '神機妙算的領航員' : miss <= 2 ? '經驗豐富的領航員' : '越挫越勇的領航員';

    function handleChoice(c) {
      if (busy) return;
      if (c === 'A') {
        setMapTargets([]);
        sail('A', 1800, () => {
          boom(296, 246, 9);
          setTimeout(() => sail('Aback', 1400), 700);
          bad('砲火太猛了！', '<p>船隊一靠近，熱蘭遮城的大砲和荷蘭戰船就一起開火，好幾艘船被打中，只好退回外海。</p><p class="note">荷蘭人最重視這條航道，把大砲和戰船都放在這裡。</p>', 'route');
        });
      } else if (c === 'B') {
        setMapTargets([]);
        sail('B1', 1800, cardTide);
      } else if (c === 'Z') {
        setMapTargets([]);
        sail('Z', 1500, () => {
          boom(342, 268, 10);
          setTimeout(() => sail('Zback', 1300), 700);
          bad('城牆太堅固了！', '<p>士兵衝了好幾次都攻不上去，死傷很多，只好退回來。</p><p class="note">歷史上，鄭軍在 1661 年 5 月底真的強攻過熱蘭遮城，結果失敗，死傷很多。</p>', 'attack');
        });
      } else if (c === 'P') {
        setMapTargets([]);
        boom(640, 268, 4);
        fP.flag.transition().duration(500).attr('fill', '#0072B2');
        setDate('1661 年 5 月 4 日');
        card.innerHTML = `<span class="pill" style="background:var(--leaf)">成功！</span><h3>普羅民遮城投降了</h3>
          <p>普羅民遮城的守軍只有一百多人，被團團圍住。5 月 4 日，雙方<b>談好條件</b>，城裡的荷蘭人投降。鄭軍拿到了糧食，也有了在臺灣的據點。</p>
          <div class="u4-nav-row"><button type="button" class="bigbtn cta" data-act="siege">下一關${U4_IC.next}</button></div>`;
      } else if (c === 'hit') {
        setMapTargets([]);
        sail('Z', 1500, () => {
          boom(342, 268, 10);
          setTimeout(() => sail('Zback', 1300), 700);
          bad('還是攻不下來！', '<p>熱蘭遮城的城牆和大砲太厲害了，硬打只會損失更多士兵。</p>', 'siege');
        });
      } else if (c === 'wait') {
        setMapTargets([]);
        runSiege();
      }
    }

    card.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || busy) return;
      const c = b.dataset.c, a = b.dataset.act;
      if (a === 'route') { placeAt('start'); cardRoute(); return; }
      if (a === 'attack') { placeAt('B2'); cardAttack(); return; }
      if (a === 'siege') { cardSiege(); return; }
      if (a === 'next') { tideBox.hidden = true; cardAttack(); return; }
      if (a === 'replay') { reset(); return; }
      if (c) handleChoice(c);
    });

    function runSiege() {
      busy = true;
      cannonCone.style('display', 'none');
      const ring = fx.append('circle').attr('cx', 336).attr('cy', 272).attr('r', 42).attr('class', 'lm-ring');
      const M = ['1661 年 5 月', '1661 年 6 月', '1661 年 7 月', '1661 年 8 月', '1661 年 9 月', '1661 年 10 月', '1661 年 11 月', '1661 年 12 月', '1662 年 1 月', '1662 年 2 月 1 日'];
      let i = 0;
      card.innerHTML = `<span class="pill" style="background:#0072B2">包圍中……</span><h3 id="lmSiegeT">${M[0]}</h3><p>城裡的糧食一天天變少，荷蘭人派來的援兵也打不進來。</p>`;
      const t = setInterval(() => {
        i++;
        setDate(M[i]);
        const tt = $('#lmSiegeT');
        if (tt) tt.textContent = M[i];
        if (i % 3 === 0) boom(336, 272, 2);
        if (i >= M.length - 1) {
          clearInterval(t); busy = false;
          fZ.flag.transition().duration(500).attr('fill', '#0072B2');
          ring.transition().duration(600).attr('opacity', 0).remove();
          card.innerHTML = `<span class="pill" style="background:var(--leaf)">完成！</span><h3>1662 年 2 月 1 日，荷蘭人簽約投降</h3>
            <p>熱蘭遮城被圍了大約九個月。荷蘭長官揆一和國姓爺談判，雙方簽下條約；2 月 9 日，荷蘭人搭船離開。荷蘭東印度公司在臺灣 38 年的統治就此結束。</p>
            <div class="lm-score"><b>${rankTitle()}</b><span>${miss ? `一路上選錯 ${miss} 次。` : '一次都沒有選錯！'}</span></div>
            <div class="qbox"><b>想一想</b>鄭軍能開進台江內海，和沙洲、潮汐有什麼關係？如果你是荷蘭人，會怎麼守？</div>
            <div class="u4-nav-row"><button type="button" class="bigbtn alt" data-act="replay">${U4_IC.refresh}再玩一次</button></div>`;
        }
      }, U4_RM() ? 220 : 360);
    }

    function reset() {
      fx.selectAll('*').remove(); routes.selectAll('*').remove();
      miss = 0; setTry(); setDate('1661 年 4 月'); tideBox.hidden = true;
      [fZ, fP].forEach(f => f.flag.attr('fill', '#E69F00'));
      placeAt('start'); cardRoute();
    }

    /* 潮汐互動面板（即時同步海圖日夜光影與沙洲露出度！） */
    const MOONS = [[1, '初一', 1.0, 12.6], [8, '初八', 0.42, 18.8], [15, '十五', 0.95, 12.2], [23, '廿三', 0.45, 6.4]];
    const depth = (t, m) => { const M = MOONS.find(x => x[0] === m); return 1.1 + M[2] * Math.cos(2 * Math.PI * (t - M[3]) / 12.42); };
    const NEED = 1.8, isNight = t => t < 6 || t > 18.5;
    $('#lmMoons').innerHTML = MOONS.map(([d, n]) => `<button type="button" role="radio" data-m="${d}" aria-checked="${d === moon}"><svg viewBox="-12 -12 24 24" width="22" height="22" aria-hidden="true"><circle r="10" fill="${d === 1 ? '#34495e' : '#f7f1c8'}" stroke="#34495e" stroke-width="1.5"/>${d === 8 ? '<path d="M0 -10A10 10 0 0 0 0 10Z" fill="#34495e"/>' : d === 23 ? '<path d="M0 -10A10 10 0 0 1 0 10Z" fill="#34495e"/>' : ''}</svg>${n}</button>`).join('');
    $('#lmMoons').addEventListener('click', e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      moon = +b.dataset.m;
      $$('#lmMoons [data-m]').forEach(x => x.setAttribute('aria-checked', String(+x.dataset.m === moon)));
      drawTide();
    });
    $('#lmTime').addEventListener('input', drawTide);
    const sec = d3.select('#lmSec'), cur = d3.select('#lmCurve');
    const hh = t => `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;

    function drawTide() {
      const t = +$('#lmTime').value, d = depth(t, moon), night = isNight(t);
      $('#lmTimeV').textContent = hh(t) + (night ? ' 晚上' : ' 白天');
      /* 即時連動主海圖：夜晚變暗、高潮沙洲沉沒 */
      nightOverlay.attr('opacity', night ? 0.36 : 0);
      shoalG.attr('opacity', clamp(1.15 - (d / 2.2), 0.15, 0.95));

      sec.selectAll('*').remove();
      const S = 44, bed = 166, surf = bed - d * S;
      sec.append('rect').attr('width', 720).attr('height', 184).attr('fill', night ? '#203148' : '#def0f8');
      if (night) [[80, 28], [200, 18], [520, 26], [640, 38], [380, 14]].forEach(([x, y]) => sec.append('circle').attr('cx', x).attr('cy', y).attr('r', 1.6).attr('fill', '#ffffff'));
      sec.append('rect').attr('x', 0).attr('y', surf).attr('width', 720).attr('height', 184 - surf).attr('fill', night ? '#2d5c82' : '#6db4d2');
      sec.append('path').attr('d', `M0 184 L0 ${bed - 4} Q90 ${bed - 12} 180 ${bed - 2} T360 ${bed} T540 ${bed - 6} T720 ${bed - 2} L720 184Z`).attr('fill', '#e6d39a').attr('stroke', '#bfa862');
      const keel = Math.min(surf + NEED * S, bed), stuck = surf + NEED * S > bed, shipY = keel - NEED * S;
      const sh = sec.append('g').attr('transform', `translate(360,${shipY}) ${stuck ? 'rotate(-6)' : ''}`);
      sh.append('path').attr('d', `M-108 0 L108 0 L82 ${NEED * S} L-82 ${NEED * S} Z`).attr('fill', '#7a4a22').attr('stroke', '#4a2c14').attr('stroke-width', 2);
      sh.append('path').attr('d', 'M-20 0V-66M40 0V-48').attr('stroke', '#4a2c14').attr('stroke-width', 4);
      sh.append('path').attr('d', 'M-20 -64q-32 28 0 60M40 -46q-22 20 0 42').attr('fill', '#f0b23c').attr('stroke', '#4a2c14').attr('stroke-width', 1.5);
      sec.append('line').attr('x1', 204).attr('x2', 204).attr('y1', surf).attr('y2', bed).attr('class', 'lm-dim');
      sec.append('text').attr('x', 194).attr('y', (surf + bed) / 2 + 6).attr('text-anchor', 'end').attr('class', 'lm-dimt').attr('fill', night ? '#ffffff' : '#10313b').text(`水深 ${d.toFixed(1)} 公尺`);
      sec.append('line').attr('x1', 470).attr('x2', 694).attr('y1', surf + NEED * S).attr('y2', surf + NEED * S).attr('class', 'lm-need');
      sec.append('text').attr('x', 694).attr('y', surf + NEED * S - 6).attr('text-anchor', 'end').attr('class', 'lm-dimt small').attr('fill', night ? '#ffd7c2' : '#b3361d').text('船底（吃水 1.8 公尺）');
      sec.append('text').attr('x', 706).attr('y', 28).attr('text-anchor', 'end').attr('class', 'lm-big').attr('fill', stuck ? '#c93b22' : night ? '#ffd23f' : '#007a59').text(stuck ? '會卡在沙洲上！' : night ? '水夠深，可是天太黑了……' : '水夠深，過得去！');

      cur.selectAll('*').remove();
      const X = v => 40 + v / 24 * 660, Y = v => 126 - v / 2.4 * 112;
      cur.append('rect').attr('x', X(0)).attr('width', X(6) - X(0)).attr('y', 8).attr('height', 118).attr('class', 'lm-night');
      cur.append('rect').attr('x', X(18.5)).attr('width', X(24) - X(18.5)).attr('y', 8).attr('height', 118).attr('class', 'lm-night');
      cur.append('path').attr('d', d3.line()(d3.range(0, 24.01, 0.2).map(v => [X(v), Y(depth(v, moon))]))).attr('fill', 'none').attr('stroke', '#0072B2').attr('stroke-width', 3);
      cur.append('line').attr('x1', X(0)).attr('x2', X(24)).attr('y1', Y(NEED)).attr('y2', Y(NEED)).attr('class', 'lm-need');
      cur.append('text').attr('x', 704).attr('y', 22).attr('text-anchor', 'end').attr('class', 'lm-dimt small').attr('fill', '#b3361d').text('--- 船需要的水深 1.8m');
      [0, 6, 12, 18, 24].forEach(v => cur.append('text').attr('x', X(v)).attr('y', 148).attr('text-anchor', v === 0 ? 'start' : v === 24 ? 'end' : 'middle').attr('class', 'lm-ax').text(v + ' 時'));
      cur.append('text').attr('x', X(0) + 4).attr('y', 22).attr('class', 'lm-ax').text('水深（公尺）');
      cur.append('circle').attr('cx', X(t)).attr('cy', Y(d)).attr('r', 7.5).attr('fill', d >= NEED && !night ? '#007a59' : '#c93b22').attr('stroke', '#ffffff').attr('stroke-width', 2);
      cur.on('click', e => { const [mx] = d3.pointer(e); $('#lmTime').value = clamp(Math.round((mx - 40) / 660 * 24 * 4) / 4, 0, 24); drawTide(); });
    }

    $('#lmGo').onclick = () => {
      if (busy || step !== 'tide') return;
      const t = +$('#lmTime').value, d = depth(t, moon), night = isNight(t), m = $('#lmMsg');
      if (d < NEED) {
        sail('Bstuck', 850, () => { miss++; setTry(); m.innerHTML = `<b class="no">擱淺了！</b>水深只有 ${d.toFixed(1)} 公尺，船底卡在沙洲上，好不容易才退出來。換個日子或時間再試試。`; setTimeout(() => placeAt('B1'), 300); }, { tilt: 14 });
        return;
      }
      if (night) {
        sail('Bstuck', 850, () => { miss++; setTry(); m.innerHTML = '<b class="no">撞上沙洲了！</b>水是夠深，可是天太黑，看不清楚水道，有幾艘船撞上了沙洲。白天再試試。'; setTimeout(() => placeAt('B1'), 300); }, { tilt: 10 });
        return;
      }
      tideBox.hidden = true;
      nightOverlay.attr('opacity', 0);
      setDate('1661 年 4 月 30 日');
      sail('B2', 2600, () => {
        card.innerHTML = `<span class="pill" style="background:var(--leaf)">成功！</span><h3>船隊開進台江內海了！</h3>
          <p>歷史上，鄭成功的船隊是在<b>白天</b>通過鹿耳門的。那天是 1661 年 4 月 30 日，正好是<b>農曆四月初一</b>，是大潮的日子：</p>
          <ul class="lm-tl"><li><b>天剛亮</b>船隊來到鹿耳門外。</li><li><b>上午約 10 點</b>荷蘭人看到小船開始駛進鹿耳門。</li><li><b>中午過後</b>漲潮了，大船一艘接一艘開進台江內海。</li></ul>
          <p class="note">根據鄭軍的《從征實錄》和荷蘭人的《熱蘭遮城日誌》。荷蘭人以為大船過不了鹿耳門，完全沒想到！</p>
          <div class="qbox"><b>傳說和事實</b>傳說鄭成功向媽祖祈禱，海水就漲高了。從你剛剛的實驗來看，那天的海水為什麼特別高？</div>
          <div class="u4-nav-row"><button type="button" class="bigbtn cta" data-act="next">下一關${U4_IC.next}</button></div>`;
      }, { trail: '#0072B2' });
    };
    reset();
  })();

  /* =========================================================
     5-2 圍城九個月：285 天滑桿＋戰局壓力儀（#siege）
     ========================================================= */
  (function () {
    const svg = d3.select('#sgMap');
    if (svg.empty()) return;
    const SB = '周婉窈《少年臺灣史》第二篇 3';
    const A = '<a href="https://atlasofmutualheritage.nl/en/id/2242" target="_blank" rel="noopener">Atlas of Mutual Heritage〈Utrecht redoubt〉</a>';
    const V = '<a href="https://vocwarfare.net/thesis/4/fort-zeelandia" target="_blank" rel="noopener">VOC Warfare〈The shameful fall of fort Zeelandia〉</a>';
    const W = '<a href="https://en.wikipedia.org/wiki/Siege_of_Fort_Zeelandia" target="_blank" rel="noopener">英文維基百科〈Siege of Fort Zeelandia〉</a>';
    const U = '<a href="https://china.usc.edu/node/20504" target="_blank" rel="noopener">條約英譯（美國南加州大學 US-China Institute）</a>';

    const EV = [
      { d: '1661-04-30', when: '1661 年 4 月 30 日', chip: '開進台江', t: '鄭軍開進台江內海', hl: ['L', 'H'], path: 'enter', pOwn: 'nl', zOwn: 'nl', st: ['荷軍剛遭突襲', '糧食尚足', '防線完整'],
        x: '這天是農曆四月初一，正好是大潮。鄭軍的船趁著漲潮，從水淺的鹿耳門開進台江內海，在禾寮港一帶上岸。荷蘭人以為大船過不了鹿耳門，沒有在那裡防守。', src: SB },
      { d: '1661-05-04', when: '1661 年 5 月 4 日', chip: '赤崁投降', t: '普羅民遮城談好條件，投降', hl: ['P'], pOwn: 'zh', zOwn: 'nl', st: ['鄭軍控制本島', '城內孤立', '熱蘭遮城完好'],
        x: '普羅民遮城（今天赤崁樓的位置）被團團圍住，城裡的守軍只有一百多人。不到五天，雙方談好條件，荷蘭人投降出城。', src: SB + '；守軍人數：' + W },
      { d: '1661-05-12', when: '1661 年 5 月', chip: '牧師勸降', t: '被派去勸降的牧師', hl: ['Z', 'P'], pOwn: 'zh', zOwn: 'nl', st: ['守軍決心固守', '城內孤立', '熱蘭遮城完好'],
        x: '國姓爺派被抓的荷蘭牧師亨布魯克去熱蘭遮城，勸荷蘭人投降。他沒有勸降，反而鼓勵大家守下去。他有兩個女兒在城裡，哭著求他留下；可是他的妻子和其他孩子還在鄭軍那邊，他只好回去。後來，他被處死了。', src: SB },
      { d: '1661-05-26', when: '1661 年 5 月底', chip: '強攻失敗', t: '強攻熱蘭遮城，失敗', hl: ['Z'], pOwn: 'zh', zOwn: 'nl', siege: true, st: ['轉為長期圍困', '補給線被切斷', '城牆擋住強攻'],
        x: '鄭軍用大砲轟城，再派士兵往前衝，被城上的大砲打退，死傷很多。國姓爺改變作法：不再硬攻，把城圍起來，不讓糧食和援兵進去。', src: V },
      { d: '1661-08-12', when: '1661 年 8 月', chip: '援軍來了', t: '荷蘭援軍來了', hl: ['S'], path: 'relief', pOwn: 'zh', zOwn: 'nl', siege: true, st: ['10 船 700 人馳援', '遭颱風逼退外海', '城內仍受困'],
        x: '荷蘭東印度公司在巴達維亞（今天印尼的雅加達）的總部收到消息，派了大約十艘船、七百名士兵來救。可是夏天到秋天是颱風季節，船隊常被風浪逼回外海。', src: V },
      { d: '1661-09-25', when: '1661 年秋天', chip: '反攻失敗', t: '荷蘭人反攻，也失敗了', hl: ['Z', 'S'], pOwn: 'zh', zOwn: 'nl', siege: true, st: ['反攻折損百餘人', '糧食日漸匱乏', '守軍只能苦撐'],
        x: '援軍和城裡的士兵一起反攻，想打敗台江內海裡的鄭軍船隊，結果損失了好幾艘船和一百多名士兵。從這時候起，城裡的人只能等。', src: V + '；' + W },
      { d: '1661-12-03', when: '1661 年 12 月', chip: '士兵投奔', t: '援軍走了，有士兵跑去投靠鄭軍', hl: ['U'], pOwn: 'zh', zOwn: 'nl', siege: true, st: ['援軍撤離・士氣低', '關鍵弱點曝光', '高地碉堡危急'],
        x: '援軍的指揮官帶著幾艘船離開了。不久，一名德國籍的士兵從城裡逃出去投靠鄭軍，告訴他們：先打城南小山丘上的<b>烏特勒支碉堡</b>，就能從高處打進熱蘭遮城。<span class="sg-aside">這件事記在荷蘭人的紀錄裡，鄭軍那邊的紀錄沒有寫。</span>', src: V + '；' + W },
      { d: '1662-01-25', when: '1662 年 1 月 25 日', chip: '攻下碉堡', t: '攻下烏特勒支碉堡', hl: ['U'], path: 'qikun', pOwn: 'zh', zOwn: 'nl', siege: true, bamboo: true, st: ['鄭軍堆籧篨推進', '制高點失守', '主城暴露砲火下'],
        x: '鄭軍從南邊的七鯤鯓沙洲繞過來，把土裝進竹簍，堆成一道一道的牆（叫做「籧篨」，讀作ㄑㄩˊ ㄔㄨˊ），躲在後面一步一步往前推，再用大砲猛轟。1 月 25 日晚上，荷蘭人放棄了碉堡。', src: SB + '（小事典〈籧篨〉）；日期：' + A },
      { d: '1662-01-27', when: '1662 年 1 月 27 日', chip: '決定談判', t: '荷蘭人決定談判', hl: ['Z', 'U'], pOwn: 'zh', zOwn: 'nl', siege: true, bamboo: true, st: ['高處砲火壓制主城', '守軍無力再戰', '決定出面談判'],
        x: '碉堡就在熱蘭遮城旁邊的高處，鄭軍在那裡可以直接把砲彈打進城裡。兩天後，荷蘭人開會，決定和國姓爺談判。', src: A },
      { d: '1662-02-01', when: '1662 年 2 月 1 日', chip: '簽下條約', t: '簽下條約', hl: ['Z'], pOwn: 'zh', zOwn: 'zh', st: ['簽署 18 條條約', '雙方停火', '交出熱蘭遮城'],
        x: '荷蘭長官揆一和國姓爺簽下條約，一共 18 條。條約上，國姓爺的頭銜是「大明招討大將軍國姓」，荷蘭人照閩南語的發音拼出來。', src: U + '；' + SB + '（小事典〈朱成功的頭銜〉）' },
      { d: '1662-02-09', when: '1662 年 2 月 9 日', chip: '荷蘭離開', t: '荷蘭人搭船離開', hl: ['Z', 'S'], path: 'leave', pOwn: 'zh', zOwn: 'zh', st: ['結束 38 年統治', '改名安平鎮', '部分荷人未能走'],
        x: '荷蘭人搭船離開臺灣，前往巴達維亞。荷蘭東印度公司在臺灣 38 年的統治結束了。國姓爺把熱蘭遮城改叫「安平鎮」。不過，還有一些荷蘭人沒能一起走。', src: SB }
    ];
    const day = s => Date.UTC(...s.split('-').map((v, i) => i === 1 ? v - 1 : +v)) / 864e5;
    const D0 = day(EV[0].d), DN = day(EV[EV.length - 1].d);

    const { g, defs } = drawTaijiangChart(svg, 720, 450);
    addArrowMarker(defs, 'sg-ar-zh', '#0072B2', 5.5);
    addArrowMarker(defs, 'sg-ar-nl', '#D55E00', 5.5);

    const lab = (x, y, t, c, a = 'middle') => g.append('text').attr('x', x).attr('y', y).attr('class', 'sg-lab' + (c ? ' ' + c : '')).attr('text-anchor', a).text(t);
    lab(88, 68, '臺灣海峽', 'sea', 'start');
    lab(464, 134, '台江內海', 'sea2');
    lab(686, 44, '臺灣本島', 'land');
    lab(372, 434, '七鯤鯓', 'sand', 'end');
    lab(252, 174, '北線尾', 'sand', 'end');

    const PT = {
      L: [204, 132, '鹿耳門', 'end'], H: [596, 232, '禾寮港', 'end'],
      P: [646, 276, '普羅民遮城', 'b'], Z: [336, 272, '熱蘭遮城', 'l'],
      U: [358, 326, '烏特勒支碉堡', 'r'], S: [118, 306, '荷蘭船隊', 'middle']
    };
    const routes = g.append('g');
    const ring = g.append('g');
    const RT = {
      enter: { d: 'M32 178 C110 154 168 128 204 132 C284 166 432 212 588 232', c: '#0072B2', ar: 'sg-ar-zh' },
      relief: { d: 'M14 378 C100 354 172 328 242 294', c: '#D55E00', ar: 'sg-ar-nl' },
      qikun: { d: 'M402 486 C386 436 374 384 360 342', c: '#0072B2', ar: 'sg-ar-zh' },
      leave: { d: 'M314 282 C238 308 140 344 26 392', c: '#D55E00', ar: 'sg-ar-nl' }
    };

    const fZ = drawFort(g, PT.Z[0], PT.Z[1], '熱蘭遮城', 'l', true);
    const fP = drawFort(g, PT.P[0], PT.P[1], '普羅民遮城', 'b', false);
    const fU = drawFort(g, PT.U[0], PT.U[1], '烏特勒支碉堡', 'r', false);
    ['L', 'H'].forEach(k => {
      const [x, y, n, a] = PT[k];
      const pg = g.append('g').attr('transform', `translate(${x},${y})`);
      pg.append('circle').attr('r', 5.5).attr('fill', '#0072B2').attr('stroke', '#ffffff').attr('stroke-width', 1.6);
      pg.append('text').attr('class', 'sg-lab').attr('x', a === 'end' ? -12 : 12).attr('y', 5).attr('text-anchor', a).text(n);
    });
    const shipG = g.append('g').attr('transform', `translate(${PT.S[0]},${PT.S[1]})`);
    shipG.append('path').attr('d', 'M-15 2h30l-6 9h-18z').attr('fill', '#3a2c22');
    shipG.append('path').attr('d', 'M0 2V-18').attr('stroke', '#3a2c22').attr('stroke-width', 1.6);
    shipG.append('rect').attr('x', -8).attr('y', -16).attr('width', 16).attr('height', 12).attr('fill', '#ffffff').attr('stroke', '#3a2c22').attr('stroke-width', 0.8);
    shipG.append('text').attr('class', 'sg-lab').attr('y', 28).attr('text-anchor', 'middle').text('荷蘭船隊');

    const tl = $('#sgTl');
    tl.innerHTML = `<div class="sg-chips">${EV.map((e, i) => `<button type="button" data-i="${i}" aria-pressed="false">${e.chip}</button>`).join('')}</div>`;

    let cur = 0, playT = null;
    const playBtn = $('#sgPlay');
    function stopPlay() {
      if (playT) { clearInterval(playT); playT = null; }
      playBtn.innerHTML = U4_IC.play + '播放';
    }

    function show(i, fromSlider) {
      cur = clamp(i, 0, EV.length - 1);
      const e = EV[cur], n = day(e.d) - D0 + 1;
      if (!fromSlider) $('#sgSlider').value = n - 1;
      $('#sgDayBadge').textContent = `第 ${n} / ${DN - D0 + 1} 天`;
      $('#sgStatusTxt').textContent = e.chip;
      $$('#sgTl [data-i]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === cur)));

      $('#sgMeterBar').innerHTML = `
        <div class="sg-m-item"><b>戰局進展</b><span>${e.st[0]}</span></div>
        <div class="sg-m-item"><b>城內補給</b><span>${e.st[1]}</span></div>
        <div class="sg-m-item"><b>城堡防線</b><span>${e.st[2]}</span></div>`;

      fP.flag.attr('fill', e.pOwn === 'zh' ? '#0072B2' : '#E69F00');
      fZ.flag.attr('fill', e.zOwn === 'zh' ? '#0072B2' : '#E69F00');
      fU.flag.attr('fill', cur >= 7 ? '#0072B2' : '#E69F00');

      ring.selectAll('*').remove();
      routes.selectAll('*').remove();
      if (e.siege) ring.append('circle').attr('cx', PT.Z[0]).attr('cy', PT.Z[1]).attr('r', 46).attr('class', 'lm-ring');
      if (e.bamboo) {
        /* 畫出從烏特勒支高地壓制熱蘭遮城的砲火弧線 */
        animateRoute(routes, pxCurve([PT.U[0], PT.U[1] - 10], [PT.Z[0] + 6, PT.Z[1] + 10], -0.25), { color: '#c93b22', duration: 600, dash: true });
      }
      e.hl.forEach(k => {
        const [x, y] = PT[k];
        ring.append('circle').attr('cx', x).attr('cy', y - 2).attr('r', 22).attr('class', 'sg-ring');
      });
      if (e.path) {
        const r = RT[e.path];
        animateRoute(routes, r.d, { color: r.c, markerEnd: r.ar, duration: 850, ship: true });
      }
      $('#sgCard').innerHTML = `<p class="sg-when"><b>${e.when}</b><span>第 ${n} 天</span></p><h3>${e.t}</h3><p>${e.x}</p><p class="src">出處：${e.src}</p>`;
      $('#sgPrev').disabled = cur === 0;
      $('#sgNext').disabled = cur === EV.length - 1;
    }

    $('#sgSlider').addEventListener('input', e => {
      stopPlay();
      const targetDay = D0 + (+e.target.value);
      let idx = 0;
      EV.forEach((ev, k) => { if (day(ev.d) <= targetDay) idx = k; });
      $('#sgDayBadge').textContent = `第 ${+e.target.value + 1} / ${DN - D0 + 1} 天`;
      if (idx !== cur) show(idx, true);
    });
    tl.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { stopPlay(); show(+b.dataset.i); } });
    $('#sgPrev').onclick = () => { stopPlay(); if (cur > 0) show(cur - 1); };
    $('#sgNext').onclick = () => { stopPlay(); if (cur < EV.length - 1) show(cur + 1); };
    playBtn.onclick = () => {
      if (playT) { stopPlay(); return; }
      if (cur >= EV.length - 1) show(0);
      playBtn.innerHTML = U4_IC.pause + '暫停';
      playT = setInterval(() => {
        if (cur >= EV.length - 1) { stopPlay(); return; }
        show(cur + 1);
      }, U4_RM() ? 2000 : 2500);
    };
    playBtn.innerHTML = U4_IC.play + '播放';
    show(0);

    /* 鄭軍人數比較 */
    const AR = [
      ['《少年臺灣史》', '周婉窈，2019', '一萬大軍（整數估計）', 10000, 0],
      ['英文維基百科', '引用 Clodfelter，2017', '約兩萬五千名（含士兵與水手）', 12000, 13000]
    ];
    $('#sgArmy').innerHTML = AR.map(([n, c, t, v1, v2]) => `
      <div class="sg-row">
        <p class="sg-who"><b>${n}</b><span>${c}</span></p>
        <div class="sg-track">
          <div class="sg-b sg-b0" style="width:${v1 / 25000 * 100}%">${v2 ? '士兵估計' : t}</div>
          ${v2 ? `<div class="sg-b sg-b1" style="width:${v2 / 25000 * 100}%">＋水手與其他人員（共約 2.5 萬）</div>` : ''}
        </div>
      </div>`).join('');
  })();

  /* =========================================================
     5-3 投降條約下半部：說好的事，做到了嗎？
     ========================================================= */
  (function () {
    const grid = $('#tyGrid');
    if (!grid) return;
    const SB = '周婉窈《少年臺灣史》第二篇 3';
    const CARDS = [
      { g: '熱蘭遮城條約・1662 年 2 月 1 日', n: '第 9 條：釋放被關人員',
        t: '被關在臺灣的公司人員，要在約定的時間內放出來，讓他們上船回去。', o: 'n',
        r: '沒有做到。兩位牧師和他們的家人，還有好幾戶失去丈夫、爸爸的婦女和孩子，一直被關在赤崁。二十多年後，1683 年清國的施琅攻下臺灣，還活著的人才被放出來。' },
      { g: '普羅民遮城・1661 年 5 月 4 日', n: '投降以後的安全承諾',
        t: '荷蘭人交出城堡投降。照約定，投降的人應該得到保護。', o: 'n',
        r: '沒有做到。城裡和附近有兩百七十多人成為俘虜，遭遇非常悲慘，最後只有三個人活下來。' },
      { g: '普羅民遮城・1661 年 5 月 4 日', n: '活下來的土地測量師',
        t: '活下來的三個人裡，有一位土地測量師。他後來做了一件很重要的事，你猜是什麼？', o: 's',
        r: '他叫梅氏，在鄭軍那邊待了九個月，見過國姓爺好幾次。1662 年 2 月 9 日他跟著離開臺灣，把親眼看到的事寫成報告交給公司，就是今天的《梅氏日記》。這場戰爭的很多細節，就是靠他的紀錄才知道的。' }
    ];
    const SRC = '出處：' + SB + '（含小事典〈《梅氏日記》〉）；第 9 條：<a href="https://china.usc.edu/node/20504" target="_blank" rel="noopener">條約英譯（美國南加州大學 US-China Institute）</a>。';
    const ICON = {
      y: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>',
      n: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',
      s: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h9l3 3v11H4z M7 9h6M7 12h6"/></svg>'
    };
    const TAG = { y: '做到了', n: '沒有做到', s: '留下了史料' };
    const st = {};
    function draw() {
      $('#tySrc').innerHTML = SRC;
      grid.innerHTML = CARDS.map((c, i) => {
        const s = st[i] || {}, open = s.open;
        const guess = c.o === 's' ? '' : `<div class="ty-guess" role="group" aria-label="你猜呢？"><span>你猜：</span>${['y', 'n'].map(g => `<button type="button" data-g="${g}" aria-pressed="${s.g === g}" ${open ? 'disabled' : ''}>${g === 'y' ? '有做到' : '沒做到'}</button>`).join('')}</div>`;
        return `<article class="panel pad ty-card${open ? ' open' : ''}" data-k="${i}">
          <p class="ty-g">${c.g}</p>
          <h4>${c.n}</h4>
          <p class="ty-clause">${c.t}</p>
          ${guess}
          ${open ? `<p class="ty-tag t-${c.o}" tabindex="-1">${ICON[c.o]}${TAG[c.o]}${s.g && c.o !== 's' ? `<span>${s.g === c.o ? '你猜對了' : '和你猜的不一樣'}</span>` : ''}</p><p class="ty-r">${c.r}</p>`
            : `<button type="button" class="bigbtn alt" data-open>翻開：後來真的發生什麼？</button>`}
        </article>`;
      }).join('');
    }
    grid.addEventListener('click', e => {
      const card = e.target.closest('.ty-card');
      if (!card) return;
      const k = +card.dataset.k;
      st[k] = st[k] || {};
      const g = e.target.closest('[data-g]');
      if (g) { st[k].g = g.dataset.g; draw(); return; }
      if (e.target.closest('[data-open]')) { st[k].open = true; draw(); const n = $(`#tyGrid [data-k="${k}"] .ty-tag`); if (n) n.focus(); }
    });
    draw();
  })();
})();
