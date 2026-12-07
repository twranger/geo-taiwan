/* 第四單元第七章（方案丁 v3）：地名裡的四百年
   7-A（#taijiang）：台江內海 400 年泥沙淤積與 1823 大水動畫（看著海佃國小浮出水面＋時空探測浮標＋國土測繪中心街道疊合）
   7-B（#renames）：四百年地名翻牌變形舞台（安平、臺南、高雄、基隆 1600–2026 即時翻牌＋原住民原名常駐底層）
   7-C（#names）：「紅毛」真偽掃描鑑定鏡 ＆ 荷蘭・西班牙留下的全臺印記（全部 19 筆資料＋紅毛塗水泥＋北海岸登陸航線）
   出處：課本 p.90、96–98、101、104–107；周婉窈《少年臺灣史》；李文成《上癮臺灣史》；nippon.com；英文維基百科；國土測繪中心。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined' || typeof RELIEF === 'undefined') return;

  /* =========================================================
     7-A 台江內海 400 年泥沙淤積動畫（#taijiang）
     ========================================================= */
  (function initTaijiangStage() {
    const stage = $('#c7aStage');
    const cv = $('#c7aCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');
    const oldImg = U4Stage.loadImg(RELIEF.tjOld.src, () => draw());
    const nowImg = U4Stage.loadImg(RELIEF.tjNow.src, () => draw());

    const LANDMARKS = [
      { name: '熱蘭遮城（安平古堡）', lon: 120.1603, lat: 23.0016, was: '一鯤身沙洲（大員），面對台江內海', now: '臺南市安平區（已與本島相連）', note: '1624 年荷蘭人登陸蓋城堡，面對台江內海。' },
      { name: '普羅民遮城（赤崁樓）', lon: 120.2025, lat: 22.9975, was: '台江內海東岸海邊', now: '臺南市中西區市中心', note: '1653 年荷蘭人在內海東岸興建，當時就在海邊。' },
      { name: '鹿耳門水道', lon: 120.1170, lat: 23.0555, was: '淺水沙洲水道入口', now: '臺南安南區鹿耳門一帶', note: '1661 年鄭成功船隊趁大潮由此開進台江內海。' },
      { name: '海佃國小', lon: 120.2004, lat: 23.0277, was: '台江內海海面下！', now: '臺南市安南區陸地', note: '400 年前還是一片內海！泥沙慢慢堆積，1823 年一場大風雨後大片內海浮出成陸。' },
      { name: '臺南孔廟', lon: 120.2045, lat: 22.9905, was: '台江內海東岸高地', now: '臺南市中西區', note: '鄭經與陳永華興建，是臺灣最早的孔子廟。' }
    ];

    const SANDBARS = [
      ['加老灣', 120.092, 23.112], ['北線尾', 120.134, 23.031],
      ['一鯤身（大員）', 120.153, 22.996], ['二鯤身', 120.158, 22.988],
      ['三鯤身', 120.1615, 22.976], ['四鯤身', 120.165, 22.9645],
      ['五鯤身', 120.168, 22.953], ['六鯤身', 120.171, 22.942],
      ['七鯤身', 120.1745, 22.928], ['台江內海', 120.193, 22.958],
      ['臺灣海峽', 120.085, 22.945]
    ];

    /* 45 顆曾文溪泥沙流動粒子 */
    const SILT = Array.from({ length: 48 }, (_, i) => ({
      t: (i / 48),
      spread: ((i * 37) % 100) / 100 - 0.5
    }));

    let year = 1624;
    let rate = 0;
    let animT = 0;
    let showStreet = false;
    let W = 0, H = 0, DPR = 1;
    let proj = null;

    /* 國土測繪中心 WMTS 街道瓦片快取（z = 12） */
    const tileCache = {};
    function getStreetTile(z, x, y) {
      const k = `${z}/${y}/${x}`;
      if (!tileCache[k]) {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => draw();
        im.src = `https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/${z}/${y}/${x}`;
        tileCache[k] = im;
      }
      return tileCache[k];
    }

    function lonLatToTile(lon, lat, z) {
      const n = Math.pow(2, z);
      const x = Math.floor(((lon + 180) / 360) * n);
      const rad = (lat * Math.PI) / 180;
      const y = Math.floor((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n);
      return [x, y];
    }

    function tileToLonLat(x, y, z) {
      const n = Math.pow(2, z);
      const lon = (x / n) * 360 - 180;
      const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * (180 / Math.PI);
      return [lon, lat];
    }

    /* 可拖曳的「時空探測浮標」（預設放在海佃國小上！） */
    const probe = { lon: 120.2004, lat: 23.0277, dragging: false };

    const elYear = $('#c7aYear');
    const elToast = $('#c7aToast');
    const elProbe = $('#c7aProbe');
    const elCue = $('#c7aCue');
    const btnStreet = $('#c7aStreet');

    const ribbon = U4Stage.mountRibbon($('#c7aRibbon'), {
      min: 1624, max: 2026, initial: 1624, step: 8,
      label: '1624 到 2026 年台江內海淤積成陸時間軸',
      format: v => `${Math.floor(v)} 年`,
      marks: [
        { v: 1624, label: '1624 大員沙洲與台江內海' },
        { v: 1823, label: '1823 曾文溪大水・大片內海浮出成陸', hi: true },
        { v: 2026, label: '今天：安南區與海佃國小' }
      ],
      onStart: () => { transport.setRate(0); if (elCue) elCue.classList.add('st-gone'); },
      onInput: v => { year = v; updateHUD(); draw(); }
    });

    const transport = U4Stage.mountTransport($('#c7aTransport'), {
      onRate: r => {
        rate = r;
        if (elCue) elCue.classList.add('st-gone');
        if (rate > 0 && year >= 2025.9) year = 1624;
        if (rate < 0 && year <= 1624.1) year = 2026;
        if (rate !== 0) loop.start();
        else loop.stop();
      }
    });

    if (btnStreet) {
      btnStreet.addEventListener('click', () => {
        showStreet = !showStreet;
        btnStreet.setAttribute('aria-pressed', String(showStreet));
        btnStreet.innerHTML = U4Stage.icon('compass', 16) + `<span>${showStreet ? '關閉街道底圖' : '疊合今日街道地圖'}</span>`;
        draw();
      });
    }

    function landBlend() {
      /* 1624–1818 緩慢淤積 0 → 0.18；1823 曾文溪大水急劇浮出至 0.82；至 2026 達 1.0 */
      if (year < 1818) return ((year - 1624) / 194) * 0.18;
      if (year < 1835) return 0.18 + ((year - 1818) / 17) * 0.64;
      return clamp(0.82 + ((year - 1835) / 191) * 0.18, 0, 1);
    }

    function nearestLandmark() {
      let best = LANDMARKS[3], bestD = 999;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(lm.lon - probe.lon, lm.lat - probe.lat);
        if (d < bestD) { bestD = d; best = lm; }
      }
      return bestD < 0.03 ? best : null;
    }

    function updateHUD() {
      const yr = Math.floor(year);
      if (elYear) elYear.textContent = `${yr} 年`;

      if (elToast) {
        if (yr < 1820) {
          elToast.innerHTML = '<strong>1624 年代的台江內海</strong>：大員是一鯤身沙洲島，安平與赤崁間是能停大船的內海，往來要搭船！看海佃國小的位置——現在還在海面下。';
        } else if (yr < 1840) {
          elToast.innerHTML = '<strong>1823 年曾文溪大水！</strong>一場大風雨帶來大量泥沙，大片台江內海浮出成為陸地，沙洲開始與本島相連。';
        } else {
          elToast.innerHTML = '<strong>今天的臺南</strong>：安平已與本島連成一片，昔日內海變成今天的臺南市安南區與海佃國小所在！';
        }
      }

      if (elProbe) {
        const lm = nearestLandmark();
        const isLandNow = year >= 1823;
        if (lm) {
          elProbe.innerHTML =
            `<div class="st-hud-title">探測點：${lm.name}</div>` +
            `<div style="font-size:18px;margin-top:4px"><b>1624 年：</b>${lm.was}<br><b>今天：</b>${lm.now}</div>` +
            `<div class="st-hud-sub" style="margin-top:4px">${lm.note}</div>`;
        } else {
          elProbe.innerHTML =
            `<div class="st-hud-title">十字標記（拖到各個地點）</div>` +
            `<div class="st-hud-sub">目前座標 (${probe.lon.toFixed(3)}°E, ${probe.lat.toFixed(3)}°N)：${isLandNow ? '1823 年大水後逐漸成為陸地' : '400 年前台江海域與沙洲地帶'}。</div>`;
        }
      }
    }

    /* 拖曳「時空探測浮標」 */
    cv.addEventListener('pointerdown', e => {
      if (!proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const pp = proj.P(probe.lon, probe.lat);
      if (Math.hypot(mx - pp[0], my - pp[1]) < 48) {
        probe.dragging = true;
        if (elCue) elCue.classList.add('st-gone');
        if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      } else {
        for (const lm of LANDMARKS) {
          const lp = proj.P(lm.lon, lm.lat);
          if (Math.hypot(mx - lp[0], my - lp[1]) < 28) {
            probe.lon = lm.lon; probe.lat = lm.lat;
            if (elCue) elCue.classList.add('st-gone');
            updateHUD(); draw();
            break;
          }
        }
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!probe.dragging || !proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const pA = proj.P(RELIEF.tjOld.lon0, RELIEF.tjOld.lat1);
      const pB = proj.P(RELIEF.tjOld.lon1, RELIEF.tjOld.lat0);
      probe.lon = clamp(RELIEF.tjOld.lon0 + ((mx - pA[0]) / (pB[0] - pA[0])) * (RELIEF.tjOld.lon1 - RELIEF.tjOld.lon0), 120.06, 120.32);
      probe.lat = clamp(RELIEF.tjOld.lat1 - ((my - pA[1]) / (pB[1] - pA[1])) * (RELIEF.tjOld.lat1 - RELIEF.tjOld.lat0), 22.93, 23.14);
      updateHUD();
      draw();
    });

    const stopProbe = () => { probe.dragging = false; };
    cv.addEventListener('pointerup', stopProbe);
    cv.addEventListener('pointercancel', stopProbe);

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      ctx.fillStyle = '#9ec4d4';
      ctx.fillRect(0, 0, W, H);

      const R = RELIEF.tjOld;
      proj = U4Stage.makeReliefProjector(R, [R.lon0, R.lon1, R.lat0, R.lat1], W, H, 0.01);
      const ir = proj.imgRect();
      const blend = landBlend();

      /* 底層 1624 台江內海示意圖 ＋ 隨年份與 1823 大水浮出的今日地形 */
      if (oldImg.complete && oldImg.naturalWidth) {
        ctx.drawImage(oldImg, ir.x, ir.y, ir.w, ir.h);
      }
      if (nowImg.complete && nowImg.naturalWidth && blend > 0.01) {
        ctx.save();
        ctx.globalAlpha = blend;
        ctx.drawImage(nowImg, ir.x, ir.y, ir.w, ir.h);
        ctx.restore();
      }

      /* 可選疊合：內政部國土測繪中心 WMTS 街道地圖（z = 12） */
      if (showStreet) {
        const z = 12;
        const [x0, y0] = lonLatToTile(R.lon0, R.lat1, z);
        const [x1, y1] = lonLatToTile(R.lon1, R.lat0, z);
        ctx.save();
        ctx.globalAlpha = clamp(0.25 + blend * 0.6, 0.25, 0.82);
        for (let tx = x0; tx <= x1; tx++) {
          for (let ty = y0; ty <= y1; ty++) {
            const tile = getStreetTile(z, tx, ty);
            if (tile.complete && tile.naturalWidth) {
              const tl = proj.P(...tileToLonLat(tx, ty, z));
              const br = proj.P(...tileToLonLat(tx + 1, ty + 1, z));
              ctx.drawImage(tile, tl[0], tl[1], br[0] - tl[0], br[1] - tl[1]);
            }
          }
        }
        ctx.restore();
      }

      /* 曾文溪泥沙流粒子（1823 年大水暴增！） */
      const storm = year >= 1818 && year <= 1835;
      if (year < 1920) {
        const pSrc = proj.P(120.28, 23.14);
        const pDst = proj.P(120.175, 23.025);
        ctx.fillStyle = storm ? 'rgba(154, 100, 14, 0.85)' : 'rgba(184, 134, 48, 0.55)';
        SILT.forEach(s => {
          const sx = pSrc[0] + (pDst[0] - pSrc[0]) * s.t + s.spread * 75 * s.t;
          const sy = pSrc[1] + (pDst[1] - pSrc[1]) * s.t + s.spread * 40 * s.t;
          ctx.beginPath(); ctx.arc(sx, sy, storm ? 4.2 : 2.6, 0, Math.PI * 2); ctx.fill();
        });
      }

      /* 1624–1820 安平↔赤崁跨海渡船（回答「400年前怎麼從安平到赤崁？」） */
      if (year < 1823) {
        const pA = proj.P(120.1603, 23.0016), pB = proj.P(120.2025, 22.9975);
        const f = U4_RM() ? 0.5 : (0.5 + 0.42 * Math.sin(animT * 1.4));
        const bx = pA[0] + (pB[0] - pA[0]) * f;
        const by = pA[1] + (pB[1] - pA[1]) * f - 4;
        ctx.save();
        ctx.fillStyle = '#0072B2'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(bx - 8, by); ctx.lineTo(bx + 8, by); ctx.lineTo(bx + 5, by + 5); ctx.lineTo(bx - 5, by + 5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      /* 11 處沙洲與海域標註（古台江時期最清晰，現代淡出） */
      if (blend < 0.72) {
        ctx.save();
        ctx.globalAlpha = 1 - blend * 1.1;
        ctx.font = '600 17px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        SANDBARS.forEach(([nm, lo, la]) => {
          const q = proj.P(lo, la);
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.88)';
          ctx.strokeText(nm, q[0], q[1]);
          ctx.fillStyle = nm.includes('海') ? '#15566d' : '#6b4d16';
          ctx.fillText(nm, q[0], q[1]);
        });
        ctx.restore();
      }

      /* 5 大歷史與今日地標 */
      LANDMARKS.forEach(lm => {
        const q = proj.P(lm.lon, lm.lat);
        const isSchool = lm.name === '海佃國小';
        ctx.save();
        ctx.beginPath();
        ctx.arc(q[0], q[1], isSchool ? 8.5 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = isSchool ? (year < 1823 ? '#0072B2' : '#c93b22') : '#8a5600';
        ctx.fill();
        ctx.lineWidth = 2.2; ctx.strokeStyle = '#ffffff'; ctx.stroke();

        ctx.font = '700 18px "Noto Sans TC", sans-serif';
        ctx.textAlign = lm.lon < 120.17 ? 'right' : 'left';
        const ox = lm.lon < 120.17 ? -11 : 11;
        const oy = lm.name === '臺南孔廟' ? 14 : 4;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        const lbl = isSchool ? (year < 1823 ? '海佃國小（海面下！）' : '海佃國小（安南區陸地）') : lm.name;
        ctx.strokeText(lbl, q[0] + ox, q[1] + oy);
        ctx.fillStyle = isSchool ? '#a82a14' : '#10313b';
        ctx.fillText(lbl, q[0] + ox, q[1] + oy);
        ctx.restore();
      });

      /* 可拖曳的時空探測浮標 */
      const pp = proj.P(probe.lon, probe.lat);
      ctx.save();
      ctx.translate(pp[0], pp[1]);
      ctx.strokeStyle = '#10313b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      if (!U4_RM()) {
        SILT.forEach(s => { s.t = (s.t + dt * (year >= 1818 && year <= 1835 ? 0.55 : 0.22)) % 1; });
      }
      if (rate !== 0) {
        year += dt * 32 * rate;
        if (year >= 2026) { year = 2026; transport.setRate(0); }
        if (year <= 1624) { year = 1624; transport.setRate(0); }
        ribbon.set(year);
        updateHUD();
      }
      draw();
      return !U4_RM() || rate !== 0;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
    });

    updateHUD();
    draw();
    loop.start();
  })();

  /* =========================================================
     7-B 四百年地名翻牌變形舞台（#renames：1600–2026）
     ========================================================= */
  (function initRenamesStage() {
    const stage = $('#c7bStage');
    const cv = $('#c7bCv');
    const boards = $('#c7bBoards');
    if (!stage || !cv || !boards) return;

    const ctx = cv.getContext('2d');
    const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

    const CITIES = [
      {
        id: 'anping', lon: 120.1603, lat: 23.0016, root: '西拉雅語 Tayouan', ox: -135, oy: 18,
        stages: [
          { from: 1600, name: '大員', who: '原住民族（西拉雅族）', col: NA, d: '西拉雅人住在這一帶，名字唸起來像 Tayouan，漢人寫成「大員」。', src: '周婉窈《少年臺灣史》第二篇 4' },
          { from: 1624, name: '大員・熱蘭遮城', who: '荷蘭人', col: NL, d: '荷蘭人蓋熱蘭遮城與大員市鎮，照當地發音寫成 Taiouan。', src: '周婉窈《少年臺灣史》第二篇 2' },
          { from: 1662, name: '安平鎮', who: '鄭氏政權', col: ZH, d: '荷蘭投降後國姓爺改叫「安平鎮」（福建老家安平搬來；「鎮」是軍隊駐守單位）。', src: '周婉窈《少年臺灣史》第二篇 4' },
          { from: 1945, name: '臺南市安平區', who: '鄭氏沿用至今', col: ZH, d: '「大員」不再用了，「安平」一直用到今天。', src: '周婉窈《少年臺灣史》第二篇 4' }
        ]
      },
      {
        id: 'tainan', lon: 120.205, lat: 22.996, root: '西拉雅族原名：赤崁', ox: 145, oy: -42,
        stages: [
          { from: 1600, name: '赤崁', who: '原住民族（西拉雅族）', col: NA, d: '大員對岸的赤崁原是西拉雅人之地，荷蘭招漢人種田後變成熱鬧街市。', src: '周婉窈《少年臺灣史》第二篇 2' },
          { from: 1653, name: '普羅民遮城', who: '荷蘭人', col: NL, d: '郭懷一事件後在赤崁街北蓋普羅民遮城（今赤崁樓）看管漢人與辦公。', src: '周婉窈《少年臺灣史》第二篇 2、4' },
          { from: 1661, name: '東都・承天府', who: '鄭氏政權', col: ZH, d: '國姓爺拿下普羅民遮城稱「東都明京」、設承天府，臺灣中心從大員搬到赤崁。', src: '周婉窈《少年臺灣史》第二篇 4' },
          { from: 1664, name: '東寧（承天府）', who: '鄭氏政權', col: ZH, d: '鄭氏後來把「東都」改叫「東寧」，後人也稱鄭氏政權為「東寧王國」。', src: '李文成《上癮臺灣史》第 1 章' },
          { from: 1684, name: '臺灣府（府城）', who: '清國', col: QG, d: '清國設臺灣府，200 多年都是臺灣最重要城市，很多臺南人至今仍說自己來自「府城」。', src: '周婉窈《少年臺灣史》第二篇 4、第三篇 1' },
          { from: 1887, name: '臺南府（臺南）', who: '清國設省後', col: QG, d: '臺灣獨立成省，臺灣府搬到中部，原處改稱臺南府。此前 200 年「臺灣人」指的就是今臺南一帶的人。', src: '周婉窈《少年臺灣史》第三篇 8' }
        ]
      },
      {
        id: 'kaohsiung', lon: 120.28, lat: 22.62, root: '馬卡道族原名：打狗', ox: 130, oy: 48,
        stages: [
          { from: 1600, name: '打狗', who: '原住民族（馬卡道族）', col: NA, d: '「打狗」和狗沒關係！是當地馬卡道族的地名，漢人照閩南語音寫成打狗。', src: 'nippon.com〈從打狗到高雄〉' },
          { from: 1920, name: '高雄（Takao）', who: '日本總督府', col: '#5E5E5E', d: '1920 年臺灣總督府重劃行政區改名「高雄」：日語唸 Takao 與打狗音近，日本京都也有高雄山（總督府未公開選字理由）。', src: 'nippon.com〈從打狗到高雄〉' }
        ]
      },
      {
        id: 'keelung', lon: 121.742, lat: 25.13, root: '原名雞籠（山形或凱達格蘭音）', ox: -145, oy: 12,
        stages: [
          { from: 1600, name: '雞籠', who: '說法不一', col: NA, d: '有人說附近山形似雞籠，也有人說是漢人照原住民族「凱達格蘭」的聲音寫的。', src: '英文維基百科〈Keelung〉' },
          { from: 1626, name: '至聖三位一體', who: '西班牙人', col: ES, d: '西班牙人取名 Santísima Trinidad，在和平島蓋聖薩爾瓦多城；這名字沒有留下來。', src: '英文維基百科〈Keelung〉' },
          { from: 1642, name: '雞籠（1664–68 荷返）', who: '荷蘭人', col: NL, d: '1642 年荷蘭趕走西班牙；1662 投降後，1664 年又重回雞籠待到 1668 年才離開。', src: '英文維基百科〈Keelung〉' },
          { from: 1875, name: '基隆', who: '清國', col: QG, d: '1875 年清國把「雞籠」改成發音相近的「基隆」，取「基地昌隆」的好意思。', src: '英文維基百科〈Keelung〉' }
        ]
      }
    ];

    let year = 1600;
    let rate = 0;
    let focusCity = 'tainan';
    let W = 0, H = 0, DPR = 1;
    let proj = null;

    const elYear = $('#c7bYear');
    const elDetail = $('#c7bDetail');
    const elCue = $('#c7bCue');

    function stageAt(city, y) {
      let best = city.stages[0];
      for (const s of city.stages) { if (y >= s.from) best = s; }
      return best;
    }

    const ribbon = U4Stage.mountRibbon($('#c7bRibbon'), {
      min: 1600, max: 2026, initial: 1600, step: 10,
      label: '1600 到 2026 年四座城市更名時間軸',
      format: v => `${Math.floor(v)} 年`,
      marks: [
        { v: 1624, label: '1624 熱蘭遮城' },
        { v: 1626, label: '1626 至聖三位一體' },
        { v: 1661, label: '1661 東都承天府', hi: true },
        { v: 1662, label: '1662 安平鎮' },
        { v: 1684, label: '1684 臺灣府', hi: true },
        { v: 1875, label: '1875 基隆' },
        { v: 1887, label: '1887 臺南府', hi: true },
        { v: 1920, label: '1920 高雄', hi: true }
      ],
      onStart: () => { transport.setRate(0); if (elCue) elCue.classList.add('st-gone'); },
      onInput: v => { year = v; renderBoards(); draw(); }
    });

    const transport = U4Stage.mountTransport($('#c7bTransport'), {
      onRate: r => {
        rate = r;
        if (elCue) elCue.classList.add('st-gone');
        if (rate > 0 && year >= 2025.5) year = 1600;
        if (rate < 0 && year <= 1600.5) year = 2026;
        if (rate !== 0) loop.start();
        else loop.stop();
      }
    });

    function plaquePos(c) {
      const p = proj.P(c.lon, c.lat);
      const sx = W < 520 ? 0.56 : 0.88;
      const sy = W < 520 ? 0.72 : 0.92;
      const padX = W < 520 ? 74 : 96;
      const padY = W < 520 ? 44 : 52;
      const bx = clamp(p[0] + c.ox * sx, padX, Math.max(padX, W - padX));
      const by = clamp(p[1] + c.oy * sy, padY, Math.max(padY, H - padY));
      return [p, bx, by];
    }

    function renderBoards() {
      if (elYear) elYear.textContent = `${Math.floor(year)} 年`;
      if (!proj) return;
      if (window.cite) CITIES.forEach(c => c.stages.forEach(s => s.src && window.cite('#renames', s.src)));
      boards.innerHTML = CITIES.map(c => {
        const st = stageAt(c, year);
        const [, bx, by] = plaquePos(c);
        return `<button type="button" class="c7b-plaque${focusCity === c.id ? ' st-focus' : ''}" data-c="${c.id}" style="left:${bx.toFixed(0)}px;top:${by.toFixed(0)}px;border-color:${st.col}">` +
          `<span class="c7b-plaque-now">${st.name}</span>` +
          `<span class="c7b-plaque-who" style="color:${st.col}">${st.who}</span>` +
          `<span class="c7b-plaque-root">底層原名：${c.root}</span>` +
        `</button>`;
      }).join('');

      const fc = CITIES.find(c => c.id === focusCity) || CITIES[1];
      const fs = stageAt(fc, year);
      if (elDetail) {
        elDetail.innerHTML =
          `<div class="st-hud-title">${fs.name}（${Math.floor(year)} 年）</div>` +
          `<div style="font-size:18px;margin-top:4px">${fs.d}</div>` +
          `<div class="st-hud-sub" style="margin-top:4px">點地圖上任一塊牌子，看詳細說明。</div>`;
      }
    }

    boards.addEventListener('click', e => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      focusCity = b.dataset.c;
      renderBoards();
      draw();
    });

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.45, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#d8eaef');
      grad.addColorStop(1, '#abcad6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = U4Stage.makeReliefProjector(RELIEF.tw, [119.3, 122.15, 21.85, 25.4], W, H, 0.06);
      if (twImg.complete && twImg.naturalWidth) {
        const ir = proj.imgRect();
        ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
      }

      CITIES.forEach(c => {
        const st = stageAt(c, year);
        const [p, bx, by] = plaquePos(c);
        ctx.save();
        ctx.strokeStyle = st.col; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(bx, by); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = st.col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      });

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      if (rate !== 0) {
        year += dt * 36 * rate;
        if (year >= 2026) { year = 2026; transport.setRate(0); }
        if (year <= 1600) { year = 1600; transport.setRate(0); }
        ribbon.set(year);
        renderBoards();
        draw();
      }
      return rate !== 0;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
      renderBoards();
    });
  })();

  /* =========================================================
     7-C 「紅毛」真偽掃描鑑定鏡 ＆ 荷蘭・西班牙留下的（#names）
     ========================================================= */
  (function initNamesForensicsStage() {
    const stage = $('#c7cStage');
    const cv = $('#c7cCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');
    const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

    /* 全部 19 筆資料：9 筆紅毛鑑定 ＋ 5 筆荷蘭留下 ＋ 5 筆西班牙留下 */
    const ITEMS = [
      /* 9 筆「紅毛」真偽鑑定 */
      { name: '淡水紅毛城', lon: 121.433, lat: 25.175, cat: 'proved', badge: '有紀錄證明', area: '新北市淡水區', d: '1628 年西班牙蓋聖多明哥城，1644 年荷蘭重建名聖安東尼奧城，漢人叫紅毛城；1867 年起英國人租用並蓋旁側紅磚建築。' },
      { name: '赤崁樓（紅毛樓）', lon: 120.2025, lat: 22.9975, cat: 'proved', badge: '有紀錄證明', area: '臺南市中西區', d: '原址為 1653 年荷蘭蓋的普羅民遮城，以前也叫「紅毛樓」，至今留有部分磚牆。荷蘭人在赤崁招漢人種稻米和甘蔗，並引進黃牛耕田。' },
      { name: '風櫃尾紅毛城', lon: 119.555, lat: 23.540, cat: 'proved', badge: '有紀錄證明', area: '澎湖縣馬公市', d: '1622 年荷蘭首抵澎湖在蛇頭山蓋城；1624 年被明軍趕走才轉往臺灣，據說拆石材運去大員蓋城。' },
      { name: '紅毛井（蘭井）', lon: 120.452, lat: 23.481, cat: 'rumor', badge: '只是相傳', area: '嘉義市東區', d: '相傳荷蘭人約 1637 年後在諸羅山社挖井，後改名「蘭井」。屬地方傳說，課本也用「相傳」說明。' },
      { name: '紅毛埤（今蘭潭）', lon: 120.480, lat: 23.468, cat: 'rumor', badge: '只是相傳', area: '嘉義市東區', d: '地方相傳荷蘭築堤存水灌溉；日本時代地圖已乾涸成農田，1944 年原址建蘭潭水庫。' },
      { name: '紅毛路', lon: 120.240, lat: 23.570, cat: 'rumor', badge: '只是相傳', area: '雲林縣水林鄉', d: '傳說和荷蘭人進出有關，附近農田有一口推測為荷蘭時期的七角井，至今水仍清澈。' },
      { name: '紅毛港（高雄）', lon: 120.300, lat: 22.548, cat: 'rumor', badge: '只是相傳', area: '高雄市小港區', d: '1880 年法國領事著作提過荷蘭到過旗津潟湖，也有人說戰敗後曾退此，說法不一未能確定。' },
      { name: '紅毛港（新竹）', lon: 120.975, lat: 24.905, cat: 'rumor', badge: '只是相傳', area: '新竹縣新豐鄉', d: '日本時代《新竹廳志》記荷鄭船曾停此補給，亦傳西班牙最早用此港，「紅毛」指誰說法不一。' },
      { name: '紅毛塗（水泥）', lon: 119.62, lat: 22.45, cat: 'false', badge: '其實沒關係！生活用語', area: '非地名（海面樣本袋）', d: '閩南語叫水泥「紅毛塗」、客語「紅毛泥」。但水泥是 19 世紀英國人發明的，荷蘭在臺時世上還沒有水泥！只是以前把歐洲外國人都叫紅毛番。' },

      /* 5 處荷蘭留下 */
      { name: '熱蘭遮城（安平古堡）', lon: 120.1603, lat: 23.0016, cat: 'nl', badge: '荷蘭留下（38 年）', area: '臺南市安平區', d: '1624 奧倫尼亞城→1627 熱蘭遮城→1662 安平鎮，城裡仍留荷蘭時代磚牆。' },
      { name: '新港社（新港文書）', lon: 120.290, lat: 23.068, cat: 'nl', badge: '荷蘭留下・羅馬字', area: '今臺南市新市區', d: '傳教士設教堂與學校，用羅馬字母拼寫西拉雅語簽土地契約（新港文書），一直用到清帝國時期。' },
      { name: '麻豆社（教堂學校）', lon: 120.248, lat: 23.181, cat: 'nl', badge: '荷蘭留下・傳教', area: '今臺南市麻豆區', d: '荷蘭在麻豆社、蕭壠社（今佳里）、目加溜灣社（今善化）設教堂學校傳基督教；也在赤崁引進黃牛耕田。' },
      { name: '富貴角（Hoek）', lon: 121.537, lat: 25.297, cat: 'nl', badge: '荷蘭留下・地名', area: '新北市石門區', d: '臺灣最北端岬角，荷蘭稱 Hoek（岬角），閩南語音近「富貴」變成富貴角。' },

      /* 5 處西班牙北臺留下（1626–1642） */
      { name: '三貂角（Santiago）', lon: 121.950, lat: 25.010, cat: 'es', badge: '西班牙留下（1626）', area: '新北市貢寮區', d: '1626 年 5 月西班牙艦隊首登陸附近，取名 Santiago（聖地牙哥），漢人音譯「三貂角」。' },
      { name: '雞籠港（至聖三位一體）', lon: 121.742, lat: 25.130, cat: 'es', badge: '西班牙留下', area: '基隆市', d: '西班牙取名 Santísima Trinidad，因港灣又深又安全而建據點。' },
      { name: '聖薩爾瓦多城', lon: 121.762, lat: 25.162, cat: 'es', badge: '西班牙留下（1626）', area: '基隆市和平島（社寮島）', d: '1626 年建城守雞籠港入口；1642 年荷蘭北上攻下趕走西班牙。' },
      { name: '諸聖教堂遺址', lon: 121.775, lat: 25.154, cat: 'es', badge: '西班牙留下・考古', area: '基隆市和平島', d: '西班牙傳天主教於城堡旁建諸聖教堂，考古學家已在和平島找到遺址。' }
    ];

    const CAT_COL = { proved: NA, rumor: NL, false: '#c93b22', nl: '#9a640e', es: ES };

    let W = 0, H = 0, DPR = 1;
    let proj = null;
    /* 掃描鏡初始位置放在「紅毛塗（水泥）」旁邊，馬上引發好奇！ */
    const lens = { lon: 120.45, lat: 23.48, dragging: false };

    const elHud = $('#c7cHud');
    const elQuick = $('#c7cQuick');
    const elCue = $('#c7cCue');

    function nearestItem() {
      if (!proj) return ITEMS[3];
      const lp = proj.P(lens.lon, lens.lat);
      let best = ITEMS[0], bestD = 9999;
      for (const it of ITEMS) {
        const pp = proj.P(it.lon, it.lat);
        const d = Math.hypot(pp[0] - lp[0], pp[1] - lp[1]);
        if (d < bestD) { bestD = d; best = it; }
      }
      return best;
    }

    function updateHUD() {
      const it = nearestItem();
      if (elHud) {
        elHud.innerHTML =
          `<span class="c7c-stamp st-${it.cat}">${U4Stage.icon(it.cat === 'proved' ? 'check' : (it.cat === 'false' ? 'cross' : 'lens'), 14)}<span>${it.badge}</span></span>` +
          `<div class="st-hud-title">${it.name}</div>` +
          `<div class="st-hud-sub">${it.area}</div>` +
          `<div style="font-size:18px;margin-top:4px">${it.d}</div>` +
          `<div class="c7c-intro-strip"><b>荷蘭人引進 4 事物</b>：黃牛（耕田）、荷蘭豆（豌豆）、蓮霧與芒果、羅馬字（新港文書）。<br><b>紅毛由來</b>：昔日漢人稱紅褐或金髮歐洲人為「紅毛」，但名字有紅毛不一定和荷蘭有關！</div>`;
      }
    }

    if (elQuick) {
      const picks = [
        ['紅毛塗（水泥）', 119.62, 22.45],
        ['淡水紅毛城', 121.433, 25.175],
        ['澎湖風櫃尾', 119.555, 23.540],
        ['嘉義紅毛井', 120.452, 23.481],
        ['三貂角→和平島', 121.86, 25.09],
        ['富貴角 Hoek', 121.537, 25.297]
      ];
      elQuick.innerHTML = picks.map((p, i) => `<button type="button" data-i="${i}">${p[0]}</button>`).join('');
      elQuick.addEventListener('click', e => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        const p = picks[+b.dataset.i];
        lens.lon = p[1]; lens.lat = p[2];
        if (elCue) elCue.classList.add('st-gone');
        updateHUD(); draw();
      });
    }

    /* 拖曳「史料真偽鑑定鏡」直接掃描全臺 */
    cv.addEventListener('pointerdown', e => {
      if (!proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const lp = proj.P(lens.lon, lens.lat);
      if (Math.hypot(mx - lp[0], my - lp[1]) < 62) {
        lens.dragging = true;
        if (elCue) elCue.classList.add('st-gone');
        if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      } else {
        for (const it of ITEMS) {
          const pp = proj.P(it.lon, it.lat);
          if (Math.hypot(mx - pp[0], my - pp[1]) < 26) {
            lens.lon = it.lon; lens.lat = it.lat;
            if (elCue) elCue.classList.add('st-gone');
            updateHUD(); draw();
            break;
          }
        }
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!lens.dragging || !proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const pA = proj.P(119.3, 25.4), pB = proj.P(122.1, 21.85);
      lens.lon = clamp(119.3 + ((mx - pA[0]) / (pB[0] - pA[0])) * (122.1 - 119.3), 119.35, 122.05);
      lens.lat = clamp(25.4 - ((my - pA[1]) / (pB[1] - pA[1])) * (25.4 - 21.85), 21.95, 25.35);
      updateHUD();
      draw();
    });

    const stopLens = () => { lens.dragging = false; };
    cv.addEventListener('pointerup', stopLens);
    cv.addEventListener('pointercancel', stopLens);

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      const grad = ctx.createRadialGradient(W * 0.45, H * 0.45, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#d8eaef');
      grad.addColorStop(1, '#aacad6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = U4Stage.makeReliefProjector(RELIEF.tw, [119.3, 122.1, 21.85, 25.4], W, H, 0.05);
      if (twImg.complete && twImg.naturalWidth) {
        const ir = proj.imgRect();
        ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
      }

      /* 1626–1628 西班牙北海岸登陸航線（三貂角 → 雞籠 → 淡水） */
      const pSD = proj.P(121.95, 25.01), pKL = proj.P(121.75, 25.15), pDS = proj.P(121.433, 25.175);
      ctx.save();
      ctx.strokeStyle = ES; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(pSD[0], pSD[1]); ctx.lineTo(pKL[0], pKL[1]); ctx.lineTo(pDS[0], pDS[1]); ctx.stroke();
      ctx.restore();

      const focus = nearestItem();

      ITEMS.forEach(it => {
        const pp = proj.P(it.lon, it.lat);
        const isSel = it === focus;
        const col = CAT_COL[it.cat];
        ctx.save();
        ctx.translate(pp[0], pp[1]);
        ctx.fillStyle = col;
        ctx.strokeStyle = isSel ? '#10313b' : '#ffffff';
        ctx.lineWidth = isSel ? 3 : 2;
        if (it.cat === 'proved') {
          ctx.fillRect(-7, -7, 14, 14); ctx.strokeRect(-7, -7, 14, 14);
        } else if (it.cat === 'false') {
          ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(9, -7); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (it.cat === 'es') {
          ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(8.5, 7); ctx.lineTo(-8.5, 7); ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(0, 0, isSel ? 8.5 : 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        if (isSel || it.cat === 'false' || it.name === '淡水紅毛城' || it.name === '三貂角（Santiago）' || it.name === '風櫃尾紅毛城' || it.name === '紅毛井（蘭井）') {
          ctx.font = '700 17px "Noto Sans TC", sans-serif';
          ctx.textAlign = it.lon < 120.3 ? 'right' : 'left';
          const ox = it.lon < 120.3 ? -12 : 12;
          ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.strokeText(it.name, ox, 4);
          ctx.fillStyle = '#10313b';
          ctx.fillText(it.name, ox, 4);
        }
        ctx.restore();
      });

      /* 圓形「史料真偽鑑定掃描鏡」 */
      const lp = proj.P(lens.lon, lens.lat);
      ctx.save();
      ctx.translate(lp[0], lp[1]);
      ctx.fillStyle = 'rgba(255, 252, 232, 0.25)';
      ctx.strokeStyle = '#10313b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = CAT_COL[focus.cat]; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 17px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText('拖這裡', 0, 58);
      ctx.fillStyle = '#10313b';
      ctx.fillText('拖這裡', 0, 58);
      ctx.restore();

      ctx.restore();
    }

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
      updateHUD();
    });
  })();
})();
