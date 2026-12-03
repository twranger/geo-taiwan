/* 第四單元第三章（方案丁 v3）：誰住在臺灣、誰來了？
   3-A（#rulers）：1620–1690 臺灣全島縮時攝影機（港口易主、原住民村社常在、1664–68 荷蘭重回雞籠、人口翻轉活粒子）
   3-B（#c3-power）：臺南平原權力場（拉動荷蘭「鑲銀藤杖」改變西拉雅村社關係網 ＋ 即時重演 1652 郭懷一事件）
   出處：課本 p.90–95；周婉窈《少年臺灣史》第二篇 1–4；李文成《上癮臺灣史》02。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined' || typeof RELIEF === 'undefined') return;

  /* =========================================================
     3-A 1620–1690 臺灣全島縮時攝影機（#rulers）
     ========================================================= */
  (function initRulersStage() {
    const stage = $('#c3aStage');
    const cv = $('#c3aCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');
    const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

    const CROP = [119.3, 122.15, 21.85, 25.4];
    const POLY_S = [[120.02, 23.48], [120.38, 23.52], [120.52, 23.16], [120.55, 22.62], [120.35, 22.42], [120.14, 22.66], [120.04, 23.02]];
    const POLY_N = [[121.32, 25.24], [121.74, 25.32], [121.96, 25.08], [121.76, 24.96], [121.42, 25.02]];

    const VILLAGES = [
      { name: '新港社', lon: 120.296, lat: 23.07, note: '西拉雅族大社，荷蘭傳教士在此推廣羅馬字拼寫西拉雅語（新港文書）。' },
      { name: '目加溜灣社', lon: 120.30, lat: 23.13, note: '今臺南善化一帶的西拉雅大社，外來政權來去之間，村社一直都在。' },
      { name: '蕭壠社', lon: 120.17, lat: 23.17, note: '今臺南佳里一帶的西拉雅大社，鄰近台江內海北岸。' },
      { name: '麻豆社', lon: 120.245, lat: 23.19, note: '曾重創荷軍的西拉雅大社，1635 年遭荷軍出兵攻打。' },
      { name: '大目降社', lon: 120.33, lat: 23.02, note: '今臺南新化一帶的西拉雅大社，靠近淺山丘陵。' },
      { name: '大雞籠社', lon: 121.73, lat: 25.12, note: '北海岸凱達格蘭／巴賽族村社，西班牙人與荷蘭人先後在附近築城。' },
      { name: '小琉球', lon: 120.37, lat: 22.34, note: '1636 年遭荷蘭人出兵，400 多人死亡、活下來的多被帶走當奴隸；到 1645 年島上原住民全被遷走。' }
    ];

    const FORTS = [
      { name: '熱蘭遮城', lon: 120.1603, lat: 23.0016, since: 1624, note: '1624 年原名奧倫尼亞城，1627 年改名熱蘭遮城，1662 年鄭氏改稱安平鎮。' },
      { name: '普羅文西城', lon: 120.2025, lat: 22.9975, since: 1653, note: '1652 年郭懷一事件後，1653 年荷蘭人在赤崁興建，用來防衛與管理漢人。' },
      { name: '聖薩爾瓦多城', lon: 121.765, lat: 25.16, since: 1626, note: '1626 年西班牙人在雞籠社寮島（今和平島）興建；1642 年荷蘭攻下；1664–1668 年荷蘭一度重回駐守。' },
      { name: '聖多明哥城', lon: 121.433, lat: 25.175, since: 1628, note: '1628 年西班牙人在淡水興建，1644 年荷蘭人重建，即今淡水紅毛城前身。' },
      { name: '承天府', lon: 120.205, lat: 22.99, since: 1662, note: '1662 年鄭氏政權在赤崁設立的行政中心，1684 年清國改設臺灣府。' }
    ];

    const EVENTS = [
      { y: 1620, lon: 120.16, lat: 23.00, t: '1620–1623 村社自主、海商往來', d: '還沒有歐洲人在臺灣建據點。中國和日本海商、海盜會來西南海邊做生意或躲藏。澎湖屬於明國，臺灣不是。' },
      { y: 1624, lon: 120.16, lat: 23.00, t: '1624 荷蘭人登陸大員', d: '荷蘭人在明國軍隊壓力下離開澎湖，轉到大員（今臺南安平）建奧倫尼亞城，和中國、日本做生意。' },
      { y: 1626, lon: 121.765, lat: 25.16, t: '1626 西班牙人登陸雞籠', d: '西班牙人登陸雞籠社寮島（今基隆和平島），建立聖薩爾瓦多城。' },
      { y: 1627, lon: 120.16, lat: 23.00, t: '1627 改名熱蘭遮城', d: '荷蘭人把奧倫尼亞城改名為「熱蘭遮城」。' },
      { y: 1628, lon: 121.433, lat: 25.175, t: '1628 西班牙人建聖多明哥城', d: '西班牙人在淡水建立聖多明哥城，經營北臺灣。' },
      { y: 1635, lon: 120.245, lat: 23.19, t: '1635 麻豆社遭攻打・日本鎖國', d: '南臺灣流行傳染病後，荷蘭人出兵攻打麻豆社，西南部大社被迫服從；同年日本禁止人民出海，來開墾的只剩漢人。' },
      { y: 1636, lon: 120.37, lat: 22.34, t: '1636–1645 小琉球悲劇', d: '荷蘭人出兵小琉球，400 多個島上原住民死去，活下來的多被帶走當奴隸；1645 年島上原住民全部被遷走。' },
      { y: 1642, lon: 121.765, lat: 25.16, t: '1642 荷蘭人北上趕走西班牙人', d: '荷蘭人派兵北上攻下聖薩爾瓦多城，趕走西班牙人，勢力擴張到北部港口。' },
      { y: 1644, lon: 121.433, lat: 25.175, t: '1644 滿人入關・重建淡水城堡', d: '北京被攻下，清國開始統治中國，南方還有「南明」繼續抵抗。同年荷蘭人重建淡水聖多明哥城（紅毛城前身）。' },
      { y: 1652, lon: 120.22, lat: 23.02, t: '1652 郭懷一事件', d: '漢人郭懷一帶著 5,000 多人拿鐮刀、竹矛反抗荷蘭人，敵不過火槍而失敗。' },
      { y: 1653, lon: 120.2025, lat: 22.9975, t: '1653 赤崁建普羅文西城', d: '郭懷一事件後，荷蘭人在赤崁蓋普羅文西城（今赤崁樓位置），防衛並管理漢人。' },
      { y: 1661, lon: 120.12, lat: 23.05, t: '1661 鄭成功開進台江內海', d: '鄭成功（國姓爺）率大軍從金門經澎湖，4 月 30 日進台江，5 天內普羅文西城投降，接著包圍熱蘭遮城。' },
      { y: 1662, lon: 120.16, lat: 23.00, t: '1662 荷蘭投降・設承天府', d: '熱蘭遮城被圍約 9 個月，荷蘭人 2 月 9 日離開大員。城改稱安平鎮、赤崁設承天府；6 月鄭成功病逝，子鄭經接續。' },
      { y: 1664, lon: 121.74, lat: 25.16, t: '1664 荷蘭人重回雞籠', d: '荷蘭人想和清國合作對付鄭氏政權，又回到北部雞籠重建城堡！' },
      { y: 1668, lon: 121.74, lat: 25.16, t: '1668 荷蘭人放棄雞籠離開', d: '荷蘭人在雞籠生意一直做不起來，放棄城堡，再度離開臺灣。' },
      { y: 1683, lon: 119.58, lat: 23.56, t: '1683 施琅攻臺・鄭克塽投降', d: '清國派施琅攻打臺灣，鄭軍在澎湖戰敗，鄭克塽投降。' },
      { y: 1684, lon: 120.205, lat: 22.99, t: '1684 清國設「臺灣府」', d: '清國把臺灣西部的一部分畫進領土，改設臺灣府。山區與東部仍是原住民族自己生活管理的地方。' }
    ];

    function regimeAt(y) {
      const yr = Math.floor(y);
      if (yr <= 1623) return { s: '原住民族', sc: NA, n: '原住民族', nc: NA, cn: '明國', cnc: '#7a5c14' };
      if (yr <= 1625) return { s: '荷蘭人', sc: NL, n: '原住民族', nc: NA, cn: '明國', cnc: '#7a5c14' };
      if (yr <= 1641) return { s: '荷蘭人', sc: NL, n: '西班牙人', nc: ES, cn: '明國', cnc: '#7a5c14' };
      if (yr <= 1643) return { s: '荷蘭人', sc: NL, n: '荷蘭人', nc: NL, cn: '明國', cnc: '#7a5c14' };
      if (yr <= 1661) return { s: '荷蘭人', sc: NL, n: '荷蘭人', nc: NL, cn: '清國（含南明）', cnc: QG };
      if (yr <= 1663) return { s: '鄭氏政權', sc: ZH, n: '鄭氏政權', nc: ZH, cn: '清國', cnc: QG };
      if (yr <= 1667) return { s: '鄭氏政權', sc: ZH, n: '荷蘭（重回雞籠）', nc: NL, cn: '清國', cnc: QG };
      if (yr <= 1683) return { s: '鄭氏政權', sc: ZH, n: '鄭氏政權', nc: ZH, cn: '清國', cnc: QG };
      return { s: '清國', sc: QG, n: '清國', nc: QG, cn: '清國', cnc: QG };
    }

    /* 固定種子的活粒子群（每 1 點 ≈ 2,000 人示意，避免雜亂閃跳） */
    function seeded(n) {
      let s = n * 9301 + 49297;
      return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    }
    const rnd = seeded(301);

    /* 原住民粒子（55 點 = 約 11 萬全島示意，山區與東部常駐，西部村社也在） */
    const IND_DOTS = Array.from({ length: 56 }, (_, i) => {
      const mtn = i < 36;
      const lat = 22.1 + rnd() * 3.05;
      const baseLon = mtn ? (120.72 + (lat - 22.1) * 0.25 + rnd() * 0.55) : (120.18 + (lat - 22.1) * 0.28 + rnd() * 0.35);
      return { lon: clamp(baseLon, 120.15, 121.85), lat, ph: rnd() * Math.PI * 2, mtn };
    });

    /* 漢人粒子（最多 60 點 = 12 萬人示意：隨年份從 1624 逐漸增至 1650s 15–25 點，1661–1680 暴增至 58 點） */
    const HAN_DOTS = Array.from({ length: 60 }, (_, i) => {
      const isZhengArmy = i >= 18 && i < 37; // 19 點 ≈ 3.6–3.7 萬鄭軍軍民
      const lat = isZhengArmy ? (22.65 + rnd() * 0.95) : (22.55 + rnd() * 2.45);
      const lon = clamp(120.14 + Math.max(0, lat - 23.0) * 0.36 + rnd() * 0.32, 120.14, 121.55);
      const arrive = i < 6 ? 1624 + i * 2 : (i < 18 ? 1636 + (i - 6) * 1.9 : (isZhengArmy ? 1661.2 + (i - 18) * 0.14 : 1663 + (i - 37) * 0.85));
      return { lon, lat, arrive, isZhengArmy, ph: rnd() * Math.PI * 2 };
    });

    let year = 1620;
    let rate = 0;
    let animT = 0;
    let proj = null;
    let hoverObj = null;
    let W = 0, H = 0, DPR = 1;

    const elYear = $('#c3aYear');
    const elReg = $('#c3aReg');
    const elToast = $('#c3aToast');
    const elPop = $('#c3aPop');
    const elTip = $('#c3aTip');
    const elCue = $('#c3aCue');

    const ribbon = U4Stage.mountRibbon($('#c3aRibbon'), {
      min: 1620, max: 1690, initial: 1620, step: 1,
      label: '1620 到 1690 年臺灣政權與人口縮時時間軸',
      format: v => `${Math.floor(v)} 年`,
      marks: [
        { v: 1624, label: '1624 荷蘭到大員', hi: true },
        { v: 1626, label: '1626 西班牙到雞籠' },
        { v: 1635, label: '1635 麻豆社與日本鎖國' },
        { v: 1642, label: '1642 荷蘭北上' },
        { v: 1652, label: '1652 郭懷一事件' },
        { v: 1661, label: '1661 鄭成功進台江', hi: true },
        { v: 1664, label: '1664 荷蘭重回雞籠', hi: true },
        { v: 1683, label: '1683 施琅攻臺', hi: true }
      ],
      onStart: () => { transport.setRate(0); if (elCue) elCue.classList.add('st-gone'); },
      onInput: v => { year = v; updateHUD(); draw(); }
    });

    const transport = U4Stage.mountTransport($('#c3aTransport'), {
      onRate: r => {
        rate = r;
        if (elCue) elCue.classList.add('st-gone');
        if (rate > 0 && year >= 1689.9) year = 1620;
        if (rate < 0 && year <= 1620.1) year = 1690;
        if (rate !== 0) loop.start();
        else loop.stop();
      }
    });

    /* 在海面上直接左右拖曳也能操控時間（直接操控） */
    let scrubDrag = false;
    let scrubStartX = 0;
    let scrubStartY = 1620;
    cv.addEventListener('pointerdown', e => {
      if (e.target !== cv) return;
      const hit = hitTest(e);
      if (hit) {
        hoverObj = hit;
        showTip(hit, e);
        return;
      }
      scrubDrag = true;
      scrubStartX = e.clientX;
      scrubStartY = year;
      transport.setRate(0);
      if (elCue) elCue.classList.add('st-gone');
      if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (scrubDrag) {
        const dx = e.clientX - scrubStartX;
        year = clamp(scrubStartY + dx * 0.14, 1620, 1690);
        ribbon.set(year);
        updateHUD();
        draw();
        return;
      }
      const hit = hitTest(e);
      hoverObj = hit;
      if (hit) showTip(hit, e);
      else if (elTip) elTip.hidden = true;
    });
    const endScrub = () => { scrubDrag = false; };
    cv.addEventListener('pointerup', endScrub);
    cv.addEventListener('pointercancel', endScrub);
    cv.addEventListener('pointerleave', () => { if (!scrubDrag && elTip) elTip.hidden = true; });

    function hitTest(e) {
      if (!proj) return null;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      for (const f of FORTS) {
        if (year < f.since) continue;
        const p = proj.P(f.lon, f.lat);
        if (Math.hypot(mx - p[0], my - p[1]) < 18) return { kind: 'fort', ...f, px: p[0], py: p[1] };
      }
      for (const v of VILLAGES) {
        const p = proj.P(v.lon, v.lat);
        if (Math.hypot(mx - p[0], my - p[1]) < 18) return { kind: 'village', ...v, px: p[0], py: p[1] };
      }
      return null;
    }

    function showTip(item, e) {
      if (!elTip) return;
      const r = stage.getBoundingClientRect();
      const lx = clamp(e.clientX - r.left + 14, 12, Math.max(12, r.width - 270));
      const ly = clamp(e.clientY - r.top - 20, 12, Math.max(12, r.height - 140));
      elTip.style.left = lx + 'px';
      elTip.style.top = ly + 'px';
      elTip.innerHTML = `<b>${item.name}</b>${item.note}`;
      elTip.hidden = false;
    }

    function activeEvent(y) {
      let best = EVENTS[0];
      for (const ev of EVENTS) {
        if (y >= ev.y) best = ev;
      }
      return best;
    }

    function updateHUD() {
      const yr = Math.floor(year);
      if (elYear) elYear.textContent = `${yr} 年`;
      const reg = regimeAt(year);
      if (elReg) {
        elReg.innerHTML =
          `<div class="c3-reg-cell"><span class="c3-reg-k">南部港口</span><span class="c3-reg-v"><i class="c3-swatch" style="background:${reg.sc}"></i>${reg.s}</span></div>` +
          `<div class="c3-reg-cell"><span class="c3-reg-k">北部港口</span><span class="c3-reg-v"><i class="c3-swatch tri" style="background:${reg.nc}"></i>${reg.n}</span></div>` +
          `<div class="c3-reg-cell"><span class="c3-reg-k">中國政權</span><span class="c3-reg-v"><i class="c3-swatch dia" style="background:${reg.cnc}"></i>${reg.cn}</span></div>`;
      }
      const ev = activeEvent(year);
      if (elToast) {
        elToast.innerHTML = `<strong>${ev.t}</strong>：${ev.d}`;
      }
      if (elPop) {
        const hanVis = HAN_DOTS.filter(d => year >= d.arrive).length;
        const isZheng = year >= 1662;
        const hanPct = clamp((hanVis / 60) * 100, 5, 100);
        const indTxt = isZheng ? '無新全島調查（持續生活在各地）' : '公司管轄約 6–7 萬・全島十多萬';
        const hanTxt = yr < 1624 ? '季節往來漁商' : (yr < 1661 ? '約 3 萬人（最高估 5 萬）' : (yr < 1670 ? '隨鄭軍增約 3.6–3.7 萬軍民' : '可能高達 11–12 萬人（可能已逾原住民）'));
        const nlTxt = (yr >= 1624 && yr <= 1661) || (yr >= 1664 && yr <= 1667) ? '僅幾百到 1,000 多名士兵' : '不在大員駐守';
        elPop.innerHTML =
          `<div class="st-hud-title">島上人口消長（每 1 點 ≈ 2,000 人示意）</div>` +
          `<div class="c3-pop-row"><span>原住民族</span><div class="c3-pop-bar"><i style="width:${isZheng ? 78 : 88}%;background:${NA}"></i></div><span class="c3-pop-val">${indTxt}</span></div>` +
          `<div class="c3-pop-row"><span>漢人移民</span><div class="c3-pop-bar"><i style="width:${hanPct.toFixed(0)}%;background:${ZH}"></i></div><span class="c3-pop-val">${hanTxt}</span></div>` +
          `<div class="c3-pop-row"><span>荷蘭士兵</span><div class="c3-pop-bar"><i style="width:${(yr >= 1624 && yr <= 1661) ? 4 : (yr >= 1664 && yr <= 1667 ? 2 : 0)}%;background:${NL}"></i></div><span class="c3-pop-val">${nlTxt}</span></div>` +
          `<div class="c3-pop-note">史料無全島人口普查，以上為歷史學家估計。${yr >= 1635 && yr <= 1660 ? '1635 年日本鎖國禁止出海，來開墾的只剩漢人。' : ''}</div>`;
      }
    }

    function drawPoly(coords, fill, stroke) {
      ctx.beginPath();
      coords.forEach((pt, i) => {
        const q = proj.P(pt[0], pt[1]);
        if (i === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    function drawShip(x, y, col, label) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, 3);
      ctx.lineTo(10, 3);
      ctx.lineTo(7, 9);
      ctx.lineTo(-7, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(0, -11);
      ctx.lineTo(9, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (label) {
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText(label, 0, -15);
        ctx.fillStyle = '#10313b';
        ctx.fillText(label, 0, -15);
      }
      ctx.restore();
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      /* 海洋背景 */
      const grad = ctx.createRadialGradient(W * 0.48, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#d8eaef');
      grad.addColorStop(1, '#aecfd9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = U4Stage.makeReliefProjector(RELIEF.tw, CROP, W, H, 0.05);

      /* 經緯線 */
      ctx.strokeStyle = 'rgba(16,49,59,0.09)';
      ctx.lineWidth = 1;
      for (let lon = 120; lon <= 122; lon++) {
        const a = proj.P(lon, 25.4), b = proj.P(lon, 21.85);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      for (let lat = 22; lat <= 25; lat++) {
        const a = proj.P(119.3, lat), b = proj.P(122.15, lat);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }

      /* 臺灣真實地形底圖 */
      if (twImg.complete && twImg.naturalWidth) {
        const ir = proj.imgRect();
        ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
      }

      /* 南北港口沿海勢力多邊形（只占港口與周邊平原，絕不蓋滿山區東部） */
      const yr = Math.floor(year);
      if (yr >= 1624) {
        const sCol = yr <= 1661 ? 'rgba(230,159,0,0.28)' : (yr <= 1683 ? 'rgba(0,114,178,0.28)' : 'rgba(204,121,167,0.28)');
        const sStr = yr <= 1661 ? NL : (yr <= 1683 ? ZH : QG);
        drawPoly(POLY_S, sCol, sStr);
      }
      if (yr >= 1626) {
        const nCol = yr <= 1641 ? 'rgba(213,94,0,0.28)' : (yr <= 1661 ? 'rgba(230,159,0,0.28)' : (yr <= 1663 ? 'rgba(0,114,178,0.24)' : (yr <= 1667 ? 'rgba(230,159,0,0.34)' : (yr <= 1683 ? 'rgba(0,114,178,0.24)' : 'rgba(204,121,167,0.28)'))));
        const nStr = yr <= 1641 ? ES : (yr <= 1661 ? NL : (yr <= 1663 ? ZH : (yr <= 1667 ? NL : (yr <= 1683 ? ZH : QG))));
        drawPoly(POLY_N, nCol, nStr);
      }

      /* 活人口粒子層（原住民永遠在島上，漢人隨年份西岸增加） */
      const rm = U4_RM();
      IND_DOTS.forEach(d => {
        const p = proj.P(d.lon, d.lat);
        const dx = rm ? 0 : Math.sin(animT * 1.4 + d.ph) * 2.2;
        const dy = rm ? 0 : Math.cos(animT * 1.1 + d.ph) * 2.2;
        ctx.fillStyle = 'rgba(0, 158, 115, 0.72)';
        ctx.beginPath();
        ctx.arc(p[0] + dx, p[1] + dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      HAN_DOTS.forEach(d => {
        if (year < d.arrive) return;
        const p = proj.P(d.lon, d.lat);
        const enter = clamp((year - d.arrive) / 1.5, 0, 1);
        const startX = p[0] - (1 - enter) * 90;
        const dx = rm ? 0 : Math.cos(animT * 1.3 + d.ph) * 2;
        const dy = rm ? 0 : Math.sin(animT * 1.5 + d.ph) * 2;
        ctx.fillStyle = d.isZhengArmy ? 'rgba(0, 114, 178, 0.88)' : 'rgba(0, 114, 178, 0.68)';
        ctx.beginPath();
        ctx.arc(startX + dx, p[1] + dy, 3.3, 0, Math.PI * 2);
        ctx.fill();
      });

      /* 關鍵船隊航線動畫 */
      if (year >= 1624 && year <= 1626.5) {
        const t = clamp((year - 1624) / 2, 0, 1);
        const p0 = proj.P(119.58, 23.56), p1 = proj.P(120.16, 23.00);
        drawShip(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, NL, '荷蘭船隊');
      }
      if (year >= 1626 && year <= 1629) {
        const t = clamp((year - 1626) / 2, 0, 1);
        const p0 = proj.P(122.05, 24.4), p1 = proj.P(121.76, 25.16);
        drawShip(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, ES, '西班牙船隊');
      }
      if (year >= 1661 && year <= 1663) {
        const t = clamp((year - 1661) / 1.2, 0, 1);
        const p0 = proj.P(119.35, 24.1), p1 = proj.P(120.12, 23.05);
        drawShip(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, ZH, '鄭成功大軍');
      }
      /* 1664–1668 荷蘭重回雞籠航線（不可退回） */
      if (year >= 1664 && year <= 1668.5) {
        const a = proj.P(121.1, 25.35), b = proj.P(121.74, 25.16);
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = NL;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.restore();
        const t = year < 1667.5 ? clamp((year - 1664) / 1.2, 0, 1) : 1 - clamp((year - 1667.5) / 1, 0, 1);
        drawShip(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NL, year < 1668 ? '1664 荷蘭重回雞籠' : '1668 撤離雞籠');
      }
      if (year >= 1683 && year <= 1685.5) {
        const t = clamp((year - 1683) / 1.4, 0, 1);
        const p0 = proj.P(119.35, 23.85), p1 = proj.P(120.16, 23.00);
        drawShip(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, QG, '施琅清軍');
      }

      /* 原住民 7 大村社（全程常駐；小琉球於 1636–1645 呈現悲劇黯淡標記） */
      VILLAGES.forEach(v => {
        const p = proj.P(v.lon, v.lat);
        const isLiuqiuGone = v.name === '小琉球' && year >= 1645;
        const isLiuqiuHit = v.name === '小琉球' && year >= 1636 && year < 1645;
        ctx.save();
        ctx.beginPath();
        ctx.arc(p[0], p[1], 5.5, 0, Math.PI * 2);
        ctx.fillStyle = isLiuqiuGone ? '#6f7e82' : (isLiuqiuHit ? '#c93b22' : NA);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        if (v.name === '新港社' || v.name === '麻豆社' || v.name === '大雞籠社' || v.name === '小琉球') {
          ctx.font = '700 12px "Noto Sans TC", sans-serif';
          ctx.textAlign = v.name === '大雞籠社' ? 'left' : (v.name === '小琉球' ? 'left' : 'left');
          const ox = v.name === '麻豆社' ? 9 : 9;
          const oy = v.name === '新港社' ? 12 : (v.name === '麻豆社' ? -4 : 4);
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          const lbl = isLiuqiuGone ? '小琉球（1645全遷走）' : (isLiuqiuHit ? '小琉球（1636遭攻打）' : v.name);
          ctx.strokeText(lbl, p[0] + ox, p[1] + oy);
          ctx.fillStyle = isLiuqiuGone ? '#55656b' : '#0b5a42';
          ctx.fillText(lbl, p[0] + ox, p[1] + oy);
        }
        ctx.restore();
      });

      /* 5 座城堡與行政中心（星堡菱形標記） */
      FORTS.forEach(f => {
        if (year < f.since) return;
        const p = proj.P(f.lon, f.lat);
        let col = NL;
        if (f.name === '聖薩爾瓦多城') col = yr <= 1641 ? ES : (yr <= 1661 || (yr >= 1664 && yr <= 1667) ? NL : (yr <= 1683 ? ZH : QG));
        else if (f.name === '聖多明哥城') col = yr <= 1641 ? ES : (yr <= 1661 ? NL : (yr <= 1683 ? ZH : QG));
        else if (f.name === '承天府') col = yr <= 1683 ? ZH : QG;
        else col = yr <= 1661 ? NL : (yr <= 1683 ? ZH : QG);

        ctx.save();
        ctx.translate(p[0], p[1]);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -8); ctx.lineTo(8, 0); ctx.lineTo(0, 8); ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        const lbl = f.name === '熱蘭遮城' ? (yr < 1627 ? '奧倫尼亞城' : (yr < 1662 ? '熱蘭遮城' : '安平鎮')) :
          (f.name === '承天府' ? (yr < 1684 ? '承天府' : '臺灣府') : f.name);
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'right';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        const ly = f.name === '普羅文西城' ? -10 : (f.name === '承天府' ? 16 : 4);
        ctx.strokeText(lbl, -10, ly);
        ctx.fillStyle = '#10313b';
        ctx.fillText(lbl, -10, ly);
        ctx.restore();
      });

      /* 山區東部常駐標註 */
      const mtnPt = proj.P(121.22, 23.68);
      ctx.font = '700 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText('山區與東部：原住民族自主生活', mtnPt[0], mtnPt[1]);
      ctx.fillStyle = '#00664a';
      ctx.fillText('山區與東部：原住民族自主生活', mtnPt[0], mtnPt[1]);

      /* 當前事件水波提示 */
      const ev = activeEvent(year);
      if (ev && !rm) {
        const ep = proj.P(ev.lon, ev.lat);
        const rad = 10 + ((animT * 24) % 24);
        const al = 1 - (rad - 10) / 24;
        ctx.strokeStyle = `rgba(201,59,34,${al.toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(ep[0], ep[1], rad, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      if (rate !== 0) {
        year += dt * 3.8 * rate;
        if (year >= 1690) { year = 1690; transport.setRate(0); }
        if (year <= 1620) { year = 1620; transport.setRate(0); }
        ribbon.set(year);
        updateHUD();
      }
      draw();
      return rate !== 0;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
    });

    updateHUD();
    draw();
  })();

  /* =========================================================
     3-B 臺南平原權力場：拉動荷蘭「鑲銀藤杖」＆ 1652 郭懷一事件（#c3-power）
     ========================================================= */
  (function initPowerStage() {
    const stage = $('#c3bStage');
    const cv = $('#c3bCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');
    const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

    const CROP = [119.95, 120.72, 22.86, 23.33];
    const VOC_POLY = [[120.08, 22.94], [120.39, 22.97], [120.41, 23.16], [120.32, 23.25], [120.13, 23.22], [120.10, 23.06]];

    const NODES = [
      { id: 'xingang', name: '新港社', lon: 120.296, lat: 23.070, mtn: false, note: '離大員最近的大社；1627 年 16 人赴日本借力；最早學用羅馬字寫新港文書。' },
      { id: 'baccluan', name: '目加溜灣社（今善化）', lon: 120.302, lat: 23.132, mtn: false, note: '1635 年後被迫參加地方會議、跟公司合作。' },
      { id: 'soulang', name: '蕭壠社（今佳里）', lon: 120.175, lat: 23.168, mtn: false, note: '壯丁曾被荷蘭東印度公司徵召參與軍事行動（以社制社）。' },
      { id: 'mattau', name: '麻豆社', lon: 120.248, lat: 23.192, mtn: false, note: '很會打仗，曾殲滅一整隊荷軍；1635 年傳染病後遭荷軍攻打、頭目被殺。' },
      { id: 'tavocan', name: '大目降社（今新化）', lon: 120.335, lat: 23.025, mtn: false, note: '鄰近淺山丘陵，與平原村社平等交換與結盟。' },
      { id: 'mountain', name: '山裡的社', lon: 120.565, lat: 23.135, mtn: true, note: '代表山區與東部村社：地勢險峻，荷蘭公司一直管不到，維持自己的生活與秩序。' }
    ];

    const LINKS = [
      ['xingang', 'baccluan'], ['baccluan', 'soulang'], ['soulang', 'mattau'],
      ['xingang', 'tavocan'], ['baccluan', 'tavocan'], ['tavocan', 'mountain'], ['mattau', 'mountain']
    ];

    const VOC_POS = { lon: 120.160, lat: 23.002 }; // 大員・赤崁
    const CHIKAN_POS = { lon: 120.205, lat: 22.998 }; // 赤崁街
    const YOUCUN_POS = { lon: 120.258, lat: 23.035 }; // 油村（今永康）
    const JP_POS = { lon: 120.030, lat: 23.275 };

    /* 20 個漢人聚落單位（每格 ≈ 1,000 人，共 20,000 漢人：5 格起事 ≈ 5,000 人、4 格被殺或餓死 ≈ 4,000 人） */
    const HAN_UNITS = Array.from({ length: 20 }, (_, i) => ({
      i,
      rebel: i < 5,
      lost: i < 4,
      ox: (i % 5 - 2) * 14,
      oy: (Math.floor(i / 5) - 1.5) * 12
    }));

    let year = 1620;
    let caneReach = 0; // 0 (自主) -> 1 (1635 平原金字塔統治)
    let rate = 0;
    let animT = 0;
    let proj = null;
    let W = 0, H = 0, DPR = 1;
    let draggingCane = false;

    const elYear = $('#c3bYear');
    const elToast = $('#c3bToast');
    const elHud = $('#c3bHud');
    const elCue = $('#c3bCue');
    const btnJapan = $('#c3bJapan');
    const btnKuo = $('#c3bKuo');

    let japanTrip = 0; // 0..1 animation when 1627 triggered

    const ribbon = U4Stage.mountRibbon($('#c3bRibbon'), {
      min: 1620, max: 1653, initial: 1620, step: 1,
      label: '1620 到 1653 年臺南平原權力變化與郭懷一事件',
      format: v => `${Math.floor(v)} 年`,
      marks: [
        { v: 1624, label: '1624 荷蘭進駐大員' },
        { v: 1627, label: '1627 新港社 16 人赴日', hi: true },
        { v: 1635, label: '1635 傳染病與攻打麻豆社', hi: true },
        { v: 1651, label: '1651 甘蔗田驟減' },
        { v: 1652, label: '1652/9/7 郭懷一事件', hi: true },
        { v: 1653, label: '1653 改稅・建普羅文西城' }
      ],
      onStart: () => { transport.setRate(0); if (elCue) elCue.classList.add('st-gone'); },
      onInput: v => {
        year = v;
        caneReach = clamp((year - 1624) / 12, 0, 1);
        updateHUD();
        draw();
      }
    });

    const transport = U4Stage.mountTransport($('#c3bTransport'), {
      onRate: r => {
        rate = r;
        if (elCue) elCue.classList.add('st-gone');
        if (rate > 0 && year >= 1652.95) year = 1620;
        if (rate < 0 && year <= 1620.05) year = 1653;
        if (rate !== 0) loop.start();
        else loop.stop();
      }
    });

    if (btnJapan) {
      btnJapan.addEventListener('click', () => {
        transport.setRate(0);
        year = 1627;
        caneReach = 0.25;
        japanTrip = 0.01;
        ribbon.set(year);
        if (elCue) elCue.classList.add('st-gone');
        updateHUD();
        loop.start();
      });
    }

    if (btnKuo) {
      btnKuo.addEventListener('click', () => {
        year = 1651;
        caneReach = 1;
        ribbon.set(year);
        if (elCue) elCue.classList.add('st-gone');
        transport.setRate(0.45);
      });
    }

    function canePosPx() {
      if (!proj) return [120, 320];
      const p0 = proj.P(VOC_POS.lon, VOC_POS.lat);
      const p1 = proj.P(120.30, 23.12);
      return [p0[0] + (p1[0] - p0[0]) * caneReach, p0[1] + (p1[1] - p0[1]) * caneReach];
    }

    /* 直接在平原上拖曳荷蘭「鑲銀藤杖」來伸展／收回公司統治網 */
    cv.addEventListener('pointerdown', e => {
      if (!proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const cp = canePosPx();
      if (Math.hypot(mx - cp[0], my - cp[1]) < 46) {
        draggingCane = true;
        transport.setRate(0);
        if (elCue) elCue.classList.add('st-gone');
        if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!draggingCane || !proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const p0 = proj.P(VOC_POS.lon, VOC_POS.lat);
      const p1 = proj.P(120.30, 23.12);
      const vx = p1[0] - p0[0], vy = p1[1] - p0[1];
      const len2 = vx * vx + vy * vy || 1;
      const projT = ((mx - p0[0]) * vx + (my - p0[1]) * vy) / len2;
      caneReach = clamp(projT, 0, 1);
      year = 1624 + caneReach * 12; // 1624 -> 1636
      ribbon.set(year);
      updateHUD();
      draw();
    });

    const stopCane = () => { draggingCane = false; };
    cv.addEventListener('pointerup', stopCane);
    cv.addEventListener('pointercancel', stopCane);

    function updateHUD() {
      const yr = Math.floor(year);
      if (elYear) elYear.textContent = `${yr} 年`;

      let msg = '';
      if (year < 1624) {
        msg = '<strong>荷蘭人來以前（村社自主）</strong>：西拉雅五大社各自有頭目，平等往來、交換、結盟，有時也會打仗，沒有哪一個社管另一個社。';
      } else if (year < 1635) {
        if (yr >= 1627 && yr <= 1629) {
          msg = '<strong>1627 年新港社赴日本借力</strong>：16 名新港社族人跟日本船長到日本見將軍想抗衡荷蘭人，讓荷蘭人很緊張；麻豆社也曾殲滅一整隊荷軍。';
        } else {
          msg = '<strong>往內陸拖曳「鑲銀藤杖」</strong>：荷蘭東印度公司在村社上面加了一層統治，想把平等往來的村社變成一層層往上管的金字塔。';
        }
      } else if (year < 1651) {
        msg = '<strong>1635 年傳染病與地方會議</strong>：傳染病使年輕勇士死亡，荷軍徵召蕭壠社等壯丁攻打麻豆社、殺頭目。服從的社每年赴赤崁地方會議領「鑲銀藤杖」，最多管將近 70,000 人，但山區與東部一直管不到。';
      } else if (year < 1652) {
        msg = '<strong>1651 年甘蔗田驟減＋人頭稅</strong>：赤崁與高雄約有 20,000 名漢人。1651 年甘蔗田大減沒工作，加上不滿人頭稅與收稅方式，怨氣爆發。';
      } else if (year < 1653) {
        msg = '<strong>1652 年 9 月 7 日郭懷一事件</strong>：郭懷一在油村（永康）帶約 5,000 人（1/4）拿鐮刀竹矛起事；荷蘭火槍隊＋近 1,000 名原住民（每殺 1 人獎 1 塊粗棉布，郭懷一被新港社人殺死）鎮壓，約 4,000 名漢人（1/5）被殺或餓死。';
      } else {
        msg = '<strong>1653 年改稅與築城</strong>：公司取消人頭稅改固定稅，並在赤崁街北蓋普羅文西城（今赤崁樓）防衛管理漢人。外來統治者人少，常利用一群在地人去打另一群在地人。';
      }
      if (elToast) elToast.innerHTML = msg;

      if (elHud) {
        const isKuo = year >= 1651;
        if (!isKuo) {
          const controlled = Math.round(caneReach * 70000);
          elHud.innerHTML =
            `<div class="st-hud-title">平原統治力：${Math.round(caneReach * 100)}%</div>` +
            `<div class="c3p-meters">` +
              `<div class="c3p-meter-row"><span>公司管轄估計</span><b class="num">約 ${controlled.toLocaleString()} 人</b></div>` +
              `<div class="c3p-meter-row"><span>山區與東部村社</span><b style="color:var(--leaf)">始終管不到</b></div>` +
              `<div class="c3p-meter-row"><span>新港社羅馬字</span><span>最早學寫新港文書</span></div>` +
            `</div>`;
        } else {
          const phase = year < 1652 ? '醞釀：1651 蔗田大減＋人頭稅' : (year < 1652.6 ? '起事：約 5,000 人（每 4 人有 1 人）' : '鎮壓後：約 4,000 人被殺或餓死（每 5 人有 1 人）');
          const cells = HAN_UNITS.map(u => {
            const cls = year >= 1652.5 && u.lost ? 'lost' : (year >= 1652 && u.rebel ? 'rebel' : '');
            return `<i class="${cls}"></i>`;
          }).join('');
          elHud.innerHTML =
            `<div class="st-hud-title">1652 漢人人口比例（每格 ≈ 1,000 人）</div>` +
            `<div class="st-hud-sub">${phase}（總數約 20,000 名漢人）</div>` +
            `<div class="c3p-kuo-grid" aria-label="20000 名漢人比例方格">${cells}</div>`;
        }
      }
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, '#b9d8e2');
      grad.addColorStop(0.45, '#d5e8ee');
      grad.addColorStop(1, '#cde0ce');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = U4Stage.makeReliefProjector(RELIEF.tw, CROP, W, H, 0.03);
      if (twImg.complete && twImg.naturalWidth) {
        const ir = proj.imgRect();
        ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
      }

      const vocP = proj.P(VOC_POS.lon, VOC_POS.lat);

      /* 荷蘭公司平原勢力覆蓋多邊形（隨藤杖拉動擴張，但始終被東邊淺山擋住） */
      if (caneReach > 0.04) {
        ctx.save();
        ctx.beginPath();
        VOC_POLY.forEach((pt, i) => {
          const target = proj.P(pt[0], pt[1]);
          const x = vocP[0] + (target[0] - vocP[0]) * caneReach;
          const y = vocP[1] + (target[1] - vocP[1]) * caneReach;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = `rgba(230, 159, 0, ${(0.12 + caneReach * 0.2).toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = NL;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.restore();
      }

      /* 村社原本平等往來連線（隨藤杖拉入淡出，轉為向大員匯聚的金字塔控制線） */
      const nodeMap = {};
      NODES.forEach(n => { nodeMap[n.id] = proj.P(n.lon, n.lat); });

      LINKS.forEach(([aId, bId]) => {
        const a = nodeMap[aId], b = nodeMap[bId];
        const keepFull = aId === 'mountain' || bId === 'mountain';
        ctx.save();
        ctx.strokeStyle = keepFull ? 'rgba(0,158,115,0.65)' : `rgba(0,158,115,${(0.75 * (1 - caneReach * 0.8)).toFixed(2)})`;
        ctx.lineWidth = keepFull ? 2.2 : 2.5 * (1 - caneReach * 0.5);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.restore();
      });

      /* 荷蘭公司由上而下控制線（地方會議・鑲銀藤杖） */
      if (caneReach > 0.1) {
        NODES.forEach(n => {
          if (n.mtn) return;
          const p = nodeMap[n.id];
          const mx = vocP[0] + (p[0] - vocP[0]) * caneReach;
          const my = vocP[1] + (p[1] - vocP[1]) * caneReach;
          ctx.save();
          ctx.strokeStyle = n.id === 'mattau' && year < 1635 ? ES : NL;
          ctx.lineWidth = 2.5;
          if (n.id === 'mattau' && year < 1635) ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.moveTo(vocP[0], vocP[1]); ctx.lineTo(mx, my); ctx.stroke();
          ctx.restore();
        });
      }

      /* 1635 蕭壠社壯丁被徵召協助攻打麻豆社箭頭 */
      if (year >= 1634.5 && year <= 1637.5) {
        const sl = nodeMap.soulang, mt = nodeMap.mattau;
        ctx.save();
        ctx.strokeStyle = '#c93b22';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 3]);
        ctx.beginPath(); ctx.moveTo(sl[0], sl[1]); ctx.lineTo(mt[0], mt[1]); ctx.stroke();
        ctx.restore();
      }

      /* 1627 新港社 16 人赴日本航線 */
      if ((year >= 1626.5 && year <= 1629.5) || japanTrip > 0) {
        const xg = nodeMap.xingang, jp = proj.P(JP_POS.lon, JP_POS.lat);
        ctx.save();
        ctx.strokeStyle = ZH;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.moveTo(xg[0], xg[1]);
        ctx.quadraticCurveTo((xg[0] + jp[0]) / 2 - 20, (xg[1] + jp[1]) / 2 + 12, jp[0], jp[1]);
        ctx.stroke();
        ctx.restore();
        const t = japanTrip > 0 ? japanTrip : clamp((year - 1626.5) / 2, 0.2, 0.95);
        const sx = xg[0] + (jp[0] - xg[0]) * t;
        const sy = xg[1] + (jp[1] - xg[1]) * t;
        ctx.save();
        ctx.fillStyle = ZH;
        ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
        ctx.strokeText('1627 新港社 16 人往日本見將軍', sx + 10, sy - 6);
        ctx.fillStyle = '#005587';
        ctx.fillText('1627 新港社 16 人往日本見將軍', sx + 10, sy - 6);
        ctx.restore();
      }

      /* 1651–1653 郭懷一事件活粒子衝突（就在同一張臺南地圖上即時演出！） */
      if (year >= 1650.8) {
        const ckP = proj.P(CHIKAN_POS.lon, CHIKAN_POS.lat);
        const ycP = proj.P(YOUCUN_POS.lon, YOUCUN_POS.lat);
        const xgP = nodeMap.xingang;

        /* 甘蔗田區塊（1651 驟減枯黃） */
        ctx.save();
        ctx.fillStyle = year < 1651.5 ? 'rgba(130, 175, 70, 0.35)' : 'rgba(185, 130, 50, 0.25)';
        ctx.beginPath();
        ctx.ellipse(ycP[0] + 10, ycP[1] + 55, 58, 28, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#5f4312';
        ctx.fillText(year < 1651.5 ? '赤崁周邊甘蔗與稻田' : '1651 甘蔗田驟減・農工失業', ycP[0] + 10, ycP[1] + 60);
        ctx.restore();

        /* 20 格漢人群體（每點代表 1,000 人） */
        const march = clamp((year - 1651.9) / 0.5, 0, 1);
        const afterClash = clamp((year - 1652.45) / 0.4, 0, 1);

        HAN_UNITS.forEach(u => {
          const baseX = u.rebel ? ycP[0] : ckP[0] + 22;
          const baseY = u.rebel ? ycP[1] : ckP[1] + 26;
          const tx = u.rebel ? (baseX + (ckP[0] - baseX) * march) : baseX;
          const ty = u.rebel ? (baseY + (ckP[1] - baseY) * march) : baseY;
          const dead = u.lost && afterClash > 0.5;
          ctx.save();
          ctx.fillStyle = dead ? 'rgba(120,120,120,0.45)' : (u.rebel ? '#c93b22' : ZH);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(tx + u.ox * 0.65, ty + u.oy * 0.65, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });

        /* 荷蘭火槍隊渡海 ＋ 近 1,000 名原住民從新港社夾擊 */
        if (year >= 1652.1 && year <= 1652.95) {
          const c = clamp((year - 1652.1) / 0.5, 0, 1);
          ctx.save();
          ctx.strokeStyle = NL; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(vocP[0], vocP[1]); ctx.lineTo(vocP[0] + (ckP[0] - vocP[0]) * c, vocP[1] + (ckP[1] - vocP[1]) * c); ctx.stroke();
          ctx.strokeStyle = NA; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(xgP[0], xgP[1]); ctx.lineTo(xgP[0] + (ckP[0] - xgP[0]) * c, xgP[1] + (ckP[1] - xgP[1]) * c); ctx.stroke();
          ctx.restore();

          ctx.font = '700 12px "Noto Sans TC", sans-serif';
          ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
          ctx.strokeText('荷蘭火槍隊渡海增援', (vocP[0] + ckP[0]) / 2 - 48, vocP[1] - 12);
          ctx.fillStyle = '#8a5600';
          ctx.fillText('荷蘭火槍隊渡海增援', (vocP[0] + ckP[0]) / 2 - 48, vocP[1] - 12);

          ctx.strokeText('近 1,000 原住民（獎粗棉布）', (xgP[0] + ckP[0]) / 2 + 8, (xgP[1] + ckP[1]) / 2);
          ctx.fillStyle = '#00664a';
          ctx.fillText('近 1,000 原住民（獎粗棉布）', (xgP[0] + ckP[0]) / 2 + 8, (xgP[1] + ckP[1]) / 2);
        }

        /* 1653 普羅文西城（赤崁樓）落成 */
        if (year >= 1652.9) {
          ctx.save();
          ctx.translate(ckP[0], ckP[1] - 16);
          ctx.fillStyle = NL; ctx.strokeStyle = '#10313b'; ctx.lineWidth = 2;
          ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18);
          ctx.font = '700 12px "Noto Sans TC", sans-serif';
          ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.strokeText('1653 普羅文西城（今赤崁樓）', 14, 4);
          ctx.fillStyle = '#7c4c00';
          ctx.fillText('1653 普羅文西城（今赤崁樓）', 14, 4);
          ctx.restore();
        }
      }

      /* 繪製 6 個村社節點 */
      NODES.forEach(n => {
        const p = nodeMap[n.id];
        const subdued = !n.mtn && caneReach > 0.65;
        const mattauHit = n.id === 'mattau' && year >= 1635 && year <= 1638;
        ctx.save();
        ctx.beginPath();
        ctx.arc(p[0], p[1], n.mtn ? 10 : 8.5, 0, Math.PI * 2);
        ctx.fillStyle = mattauHit ? '#c93b22' : (n.mtn ? '#007a59' : (subdued ? '#c98200' : NA));
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.font = '700 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = n.mtn ? 'center' : 'left';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.94)';
        const lx = n.mtn ? p[0] : p[0] + 13;
        const ly = n.mtn ? p[1] - 16 : p[1] + 5;
        ctx.strokeText(n.name, lx, ly);
        ctx.fillStyle = n.mtn ? '#005e44' : '#10313b';
        ctx.fillText(n.name, lx, ly);

        if (n.mtn && caneReach > 0.5) {
          ctx.font = '700 12px "Noto Sans TC", sans-serif';
          ctx.strokeText('地勢險峻，公司管不到', p[0], p[1] + 24);
          ctx.fillStyle = '#005e44';
          ctx.fillText('地勢險峻，公司管不到', p[0], p[1] + 24);
        }
        ctx.restore();
      });

      /* 大員・熱蘭遮城據點 */
      ctx.save();
      ctx.translate(vocP[0], vocP[1]);
      ctx.fillStyle = NL; ctx.strokeStyle = '#10313b'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.font = '700 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'right';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
      ctx.strokeText('荷蘭東印度公司（大員・赤崁）', -14, 5);
      ctx.fillStyle = '#784800';
      ctx.fillText('荷蘭東印度公司（大員・赤崁）', -14, 5);
      ctx.restore();

      /* 可直接拖曳的「鑲銀藤杖」操控手柄（1620–1650 時可自由拉動） */
      if (year < 1651) {
        const cp = canePosPx();
        ctx.save();
        ctx.translate(cp[0], cp[1]);
        ctx.fillStyle = '#10313b';
        ctx.strokeStyle = '#E69F00';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        /* 畫一根清楚的鑲銀藤杖圖樣 */
        ctx.strokeStyle = '#f3d078'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(6, -6); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(6, -6, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeText('拖我：鑲銀藤杖', 0, 32);
        ctx.fillStyle = '#10313b';
        ctx.fillText('拖我：鑲銀藤杖', 0, 32);
        ctx.restore();
      }

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      let keep = false;
      if (japanTrip > 0) {
        japanTrip += dt * 0.55;
        if (japanTrip >= 1) japanTrip = 0;
        else keep = true;
      }
      if (rate !== 0) {
        year += dt * 2.4 * rate;
        if (year >= 1653) { year = 1653; transport.setRate(0); }
        if (year <= 1620) { year = 1620; transport.setRate(0); }
        caneReach = clamp((year - 1624) / 12, 0, 1);
        ribbon.set(year);
        updateHUD();
        keep = true;
      }
      draw();
      return keep;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
    });

    updateHUD();
    draw();
  })();
})();
