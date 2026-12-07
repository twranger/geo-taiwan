/* 第四單元第六章（方案丁 v3）：同一段歷史，不同的說法
   6-A（#words）：歷史立場稜鏡（15 組詞彙機械轉輪＋5 種立場造句）＆ 拖曳「史料探照燈」掃描全臺 6 處實跡與傳說
   6-B（#sources）：史料光譜檢視桌（查證三問＋三層光譜＋三樁案件全部 12 條證據）
   6-C（#timewalk）：17 世紀古地圖暗房轉盤（親手轉正東方朝上 90°＋顯影放大鏡掃描 3 大古圖 25 考據點＋5 張東方朝上古圖膠捲）
   出處：課本 p.93、95；周婉窈《少年臺灣史》第二篇 1、3、4；翁佳音（2006）；中研院臺史所；維基共享資源公有領域古圖。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined' || typeof RELIEF === 'undefined') return;

  /* =========================================================
     6-A 歷史立場稜鏡 ＋ 全臺史實／傳說探照燈（#words）
     ========================================================= */
  (function initWordsLegendStage() {
    const stage = $('#c6aStage');
    const cv = $('#c6aCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');
    const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

    /* 15 條詞彙完整清單 */
    const COUNTRIES = [
      { w: '明國', who: '當時的人自己（明國、大明）', view: '當時的人自稱大明、明國人，不會說「明朝人」，因為沒人知道國家後來會被換掉。《少年臺灣史》選這種寫法。', src: '周婉窈《少年臺灣史》第二篇 1' },
      { w: '明朝', who: '後來的人、大部分課本', view: '回頭看歷史把朝代排成唐、宋、明、清，站在後面才看得出「朝代換了」。', src: '周婉窈《少年臺灣史》第二篇 1' },
      { w: '中國', who: '今天的人', view: '用「中國人」指延續的民族約自清國末年才開始；說「中國人陳第來臺」是用今天眼光看 400 年前。', src: '周婉窈《少年臺灣史》第二篇 1' }
    ];

    const NAMES = [
      { w: '鄭福松', who: '家人（小時候）', view: '1624 年生於日本平戶，小名福松。爸爸鄭芝龍是海商，媽媽是日本人田川氏。', src: '周婉窈《少年臺灣史》第二篇 3' },
      { w: '鄭森', who: '爸爸與老師（讀書時）', view: '7 歲接回福建老家，改名「森」，讀書準備考科舉。', src: '周婉窈《少年臺灣史》第二篇 3' },
      { w: '朱成功', who: '南明隆武帝（唐王）', view: '唐王欣賞他，賜皇帝姓「朱」並取名「成功」。在當時他的名字是朱成功。', src: '周婉窈《少年臺灣史》第二篇 3' },
      { w: '國姓爺', who: '自己與身邊的人', view: '不敢直用皇姓，自稱「國姓」、眾人尊稱「國姓爺」。談判時堅持寫「大明招討大將軍國姓」。', src: '周婉窈《少年臺灣史》第二篇 3' },
      { w: 'Koxinga', who: '荷蘭人與西方人', view: '軍隊多講閩南語，「國姓爺」唸 Kok-sèng-iâ，荷蘭人照音拼成 Koxinga，外國書沿用至今。', src: '周婉窈《少年臺灣史》第二篇 3' },
      { w: '鄭成功', who: '清國的人（後來沿用）', view: '清國不承認明國皇帝賜姓，用本姓叫他「鄭成功」，後來的人與課本一直沿用。', src: '周婉窈《少年臺灣史》第二篇 3' },
      { w: '開臺聖王', who: '拜他的民眾', view: '死後被部分民眾當成神明祭拜，尊稱「開臺聖王」。', src: 'koxinga-faces.html' }
    ];

    const ACTS = [
      { w: '攻下了', label: '攻臺', who: '《少年臺灣史》歷史研究', view: '用武力打進來，和荷蘭占領大員很像：以強大武力進來，再一步步控制島上原本的人。', src: '周婉窈《少年臺灣史》第二篇 4' },
      { w: '收復了', label: '收復・復臺', who: '1960 年代紀念、中國大陸', view: '「復」指拿回來，暗示臺灣原本屬於中國。但當時澎湖屬明國，臺灣不是明國領土。', src: '周婉窈《少年臺灣史》第二篇 1；koxinga-faces.html' },
      { w: '開拓了', label: '開臺', who: '過去歷史書、民間信仰', view: '從漢人角度看像從他開始；可是原住民族已住幾千年，荷蘭人也已在這裡 38 年。', src: '周婉窈《少年臺灣史》第二篇 4' },
      { w: '來到了', label: '來臺', who: '2023–2024 年政府祭典', view: '不說拿回來也不說打開，只說他來了。這樣就完全公平了嗎？', src: 'koxinga-faces.html' },
      { w: '奪走了（失去福爾摩沙）', label: '失去福爾摩沙', who: '荷蘭東印度公司', view: '輸掉的一方丟了殖民地。1675 年荷蘭出版《被遺忘的福爾摩沙》替戰敗長官揆一說話，怪公司沒派援軍。', src: '周婉窈《少年臺灣史》第二篇 3' }
    ];

    if (window.cite) [COUNTRIES, NAMES, ACTS].forEach(arr => arr.forEach(x => x.src && window.cite('#words', x.src)));
    const PRESETS = [
      { lbl: '1661 大明軍民', c: 0, n: 3, a: 0 },
      { lbl: '荷蘭東印度公司', c: 0, n: 4, a: 4 },
      { lbl: '過去紀念活動', c: 1, n: 5, a: 1 },
      { lbl: '民間信仰角度', c: 1, n: 6, a: 2 },
      { lbl: '2023–24 政府祭典', c: 1, n: 5, a: 3 }
    ];

    /* 6 個地點史實與傳說清單 */
    const PLACES = [
      { name: '臺南（鹿耳門、赤崁）', lon: 120.19, lat: 23.02, real: true, story: '1661 年鄭軍從鹿耳門開進台江內海，在赤崁設承天府；1662 年簽約荷蘭人交出熱蘭遮城。', why: '歷史事實！荷蘭人與鄭氏雙方都留下紀錄。鄭成功 1661 年 4 月來臺，隔年 6 月病逝，在臺僅 1 年多，多在臺南。' },
      { name: '澎湖', lon: 119.60, lat: 23.57, real: true, story: '鄭成功從金門出發，先到澎湖，再渡海進攻臺灣。', why: '歷史事實！課本 p.93 地圖畫的就是這條路線。' },
      { name: '龜山島（宜蘭）', lon: 121.95, lat: 24.84, real: false, story: '傳說烏龜精吐霧擋兵，鄭成功開大砲擊沉牠，浮出變成龜山島。', why: '民間傳說！記載中鄭成功從沒去過宜蘭，龜山島其實是一座火山島。' },
      { name: '鶯歌石、鳶山（新北）', lon: 121.36, lat: 24.95, real: false, story: '傳說大漢溪兩岸鶯哥鳥精與老鷹精吐毒霧，鄭成功開砲打斷牠們的頭變成山石。', why: '民間傳說！鄭成功沒到過北臺灣；石頭像鳥，人們用英雄故事解釋形狀。' },
      { name: '劍潭（臺北）', lon: 121.523, lat: 25.083, real: false, story: '傳說鄭成功把寶劍投進潭裡鎮住興風作浪的妖怪，故名「劍潭」。', why: '民間傳說！另有荷蘭人插劍在樹上的說法，兩個故事都找不到可靠紀錄。' },
      { name: '鐵砧山（臺中大甲）', lon: 120.637, lat: 24.358, real: false, story: '傳說軍隊缺水，鄭成功插劍入地湧出泉水，稱「國姓井」或「劍井」。', why: '民間傳說！鄭成功本人沒到過大甲，這是人們紀念他的方式。' }
    ];

    let ci = 0, ni = 3, ai = 0;
    let lastTouched = 'who'; // 'c' | 'who' | 'act'
    let W = 0, H = 0, DPR = 1;
    let proj = null;
    /* 探照燈（lon, lat 初始在臺中大甲鐵砧山，鼓勵拖往南北掃描） */
    const lens = { lon: 120.64, lat: 24.36, dragging: false };

    const btnC = $('#c6aDialC');
    const btnN = $('#c6aDialN');
    const btnA = $('#c6aDialA');
    const elWordInfo = $('#c6aWordInfo');
    const elPresets = $('#c6aPresets');
    const elRadar = $('#c6aRadar');
    const elCue = $('#c6aCue');

    function renderPrism() {
      const c = COUNTRIES[ci], n = NAMES[ni], a = ACTS[ai];
      if (btnC) btnC.innerHTML = `${c.w}<span class="c6a-dial-sub">(${ci + 1}/3)</span>`;
      if (btnN) btnN.innerHTML = `${n.w}<span class="c6a-dial-sub">(${ni + 1}/7)</span>`;
      if (btnA) btnA.innerHTML = `${a.w}<span class="c6a-dial-sub">(${ai + 1}/5)</span>`;

      const cur = lastTouched === 'c' ? c : (lastTouched === 'act' ? a : n);
      if (elWordInfo) {
        elWordInfo.innerHTML =
          `<b>誰這樣說：${cur.who}</b> — ${cur.view}` +
          `<small>點句子裡的三個詞，可以一個一個換。</small>`;
      }
      if (elPresets) {
        elPresets.querySelectorAll('button').forEach((b, k) => {
          const p = PRESETS[k];
          b.setAttribute('aria-pressed', String(p.c === ci && p.n === ni && p.a === ai));
        });
      }
    }

    if (btnC) btnC.addEventListener('click', () => { ci = (ci + 1) % COUNTRIES.length; lastTouched = 'c'; renderPrism(); });
    if (btnN) btnN.addEventListener('click', () => { ni = (ni + 1) % NAMES.length; lastTouched = 'who'; renderPrism(); });
    if (btnA) btnA.addEventListener('click', () => { ai = (ai + 1) % ACTS.length; lastTouched = 'act'; renderPrism(); });

    if (elPresets) {
      elPresets.innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="false">${p.lbl}</button>`).join('');
      elPresets.addEventListener('click', e => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        const p = PRESETS[+b.dataset.i];
        ci = p.c; ni = p.n; ai = p.a;
        lastTouched = 'act';
        renderPrism();
      });
    }

    function nearestPlace() {
      if (!proj) return PLACES[0];
      const lp = proj.P(lens.lon, lens.lat);
      let best = null, bestD = 9999;
      for (const pl of PLACES) {
        const pp = proj.P(pl.lon, pl.lat);
        const d = Math.hypot(pp[0] - lp[0], pp[1] - lp[1]);
        if (d < bestD) { bestD = d; best = pl; }
      }
      return bestD < 75 ? best : null;
    }

    function updateRadarHUD() {
      if (!elRadar) return;
      const hit = nearestPlace();
      if (hit) {
        elRadar.innerHTML =
          `<div class="st-hud-title">${hit.name} <span class="st-chip ${hit.real ? 'st-chip-real' : 'st-chip-sim'}">${hit.real ? '歷史事實' : '民間傳說'}</span></div>` +
          `<div style="margin-top:6px;font-size:18px"><b>流傳故事：</b>${hit.story}</div>` +
          `<div style="margin-top:4px;font-size:18px;color:${hit.real ? 'var(--leaf)' : 'var(--typhoon)'}"><b>查證結果：</b>${hit.why}</div>` +
          `<div class="st-hud-sub" style="margin-top:6px">傳說流傳 3 原因：① 敬佩他、尊稱開臺聖王 ② 用英雄解釋奇特石頭山島 ③ 鄭氏部隊與移民帶去各地。</div>`;
      } else {
        elRadar.innerHTML =
          `<div class="st-hud-title">把圓圈拖到 6 個地點看看</div>` +
          `<div class="st-hud-sub">藍線是鄭成功 1661 年 4 月到 1662 年 6 月真正走過的路：金門、澎湖、臺南。把圓圈拖到北部、中部的地點，看看那些是不是傳說。</div>`;
      }
    }

    /* 拖曳圓形「史料探照燈」掃描地圖 */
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
        /* 點擊某地點也可直接把探照燈移過去 */
        for (const pl of PLACES) {
          const pp = proj.P(pl.lon, pl.lat);
          if (Math.hypot(mx - pp[0], my - pp[1]) < 34) {
            lens.lon = pl.lon; lens.lat = pl.lat;
            if (elCue) elCue.classList.add('st-gone');
            updateRadarHUD(); draw();
            break;
          }
        }
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!lens.dragging || !proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      /* 簡易反推經緯度（以 RELIEF.tw 線性比例） */
      const pA = proj.P(119.3, 25.4), pB = proj.P(122.1, 21.85);
      lens.lon = clamp(119.3 + ((mx - pA[0]) / (pB[0] - pA[0])) * (122.1 - 119.3), 119.3, 122.1);
      lens.lat = clamp(25.4 - ((my - pA[1]) / (pB[1] - pA[1])) * (25.4 - 21.85), 21.85, 25.4);
      updateRadarHUD();
      draw();
    });

    const stopLens = () => { lens.dragging = false; };
    cv.addEventListener('pointerup', stopLens);
    cv.addEventListener('pointercancel', stopLens);

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      const grad = ctx.createRadialGradient(W * 0.58, H * 0.48, 30, W * 0.55, H * 0.5, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#d7e9ee');
      grad.addColorStop(1, '#aacad6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      /* 立場稜鏡已移至上方附掛條，臺灣本島與澎湖可完整置中呈現 */
      proj = U4Stage.makeReliefProjector(RELIEF.tw, [119.1, 122.3, 21.85, 25.45], W, H, 0.04);
      if (twImg.complete && twImg.naturalWidth) {
        const ir = proj.imgRect();
        ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
      }

      /* 鄭成功真實航線（金門 → 澎湖 → 臺南鹿耳門） */
      const pJM = proj.P(119.3, 24.2), pPH = proj.P(119.6, 23.57), pTN = proj.P(120.13, 23.05);
      ctx.save();
      ctx.strokeStyle = ZH; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(pJM[0], pJM[1]); ctx.lineTo(pPH[0], pPH[1]); ctx.lineTo(pTN[0], pTN[1]); ctx.stroke();
      ctx.fillStyle = 'rgba(0,114,178,0.22)';
      ctx.beginPath(); ctx.arc(pTN[0] + 6, pTN[1], 24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const lp = proj.P(lens.lon, lens.lat);

      /* 地圖窄（手機）時只寫地名，括號裡的縣市省略 */
      const nm = pl => W < 560 ? pl.name.replace(/（[^）]*）/, '') : pl.name;
      /* 北部三個傳說地點靠得很近：地名排成一欄放到東邊海上，用細線連回地點，避免疊在一起 */
      const LAB = new Map();
      const north = PLACES.filter(pl => pl.lon > 121.3).map(pl => ({ pl, pp: proj.P(pl.lon, pl.lat) }))
        .sort((a, b) => a.pp[1] - b.pp[1]);
      if (north.length) {
        ctx.font = '700 18px "Noto Sans TC", sans-serif';
        const tw = Math.max(...north.map(o => ctx.measureText(nm(o.pl)).width));
        /* 寬的時候放東邊海上；窄的時候東邊放不下，改放西北邊的海上（字靠右對齊） */
        const east = Math.max(...north.map(o => o.pp[0])) + 34;
        const left = east + tw + 10 > W;
        const colX = left ? Math.min(...north.map(o => o.pp[0])) - 56 : east;
        const gap = W < 560 ? 24 : 30;
        let y = left ? 20 : Math.max(20, north[0].pp[1] - gap);
        north.forEach(o => { y = Math.max(y, o.pp[1] - gap); LAB.set(o.pl, [colX, y, left]); y += gap; });
      }

      /* 6 個史實與傳說地點 */
      PLACES.forEach(pl => {
        const pp = proj.P(pl.lon, pl.lat);
        const inside = Math.hypot(pp[0] - lp[0], pp[1] - lp[1]) < 60;
        ctx.save();
        if (!pl.real) {
          /* 傳說淡淡金色雲霧 */
          ctx.fillStyle = inside ? 'rgba(213, 94, 0, 0.22)' : 'rgba(230, 159, 0, 0.26)';
          ctx.beginPath(); ctx.arc(pp[0], pp[1], 18, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath();
        if (pl.real) {
          ctx.arc(pp[0], pp[1], 7.5, 0, Math.PI * 2);
        } else {
          ctx.moveTo(pp[0], pp[1] - 9); ctx.lineTo(pp[0] + 8.5, pp[1] + 7); ctx.lineTo(pp[0] - 8.5, pp[1] + 7); ctx.closePath();
        }
        ctx.fillStyle = pl.real ? ZH : ES;
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();

        ctx.font = '700 18px "Noto Sans TC", sans-serif';
        const lab = LAB.get(pl);
        let tx, ty;
        if (lab) {
          /* 引線：從地點拉到東邊的地名欄 */
          ctx.strokeStyle = 'rgba(156,62,0,0.7)'; ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (lab[2]) { ctx.moveTo(pp[0] - 6, pp[1]); ctx.lineTo(lab[0] + 4, lab[1] - 5); }
          else { ctx.moveTo(pp[0] + 6, pp[1]); ctx.lineTo(lab[0] - 4, lab[1] - 5); }
          ctx.stroke();
          ctx.textAlign = lab[2] ? 'right' : 'left'; tx = lab[0]; ty = lab[1];
        } else if (pp[0] - 12 - ctx.measureText(nm(pl)).width < 4) {
          ctx.textAlign = 'left'; tx = pp[0] + 12; ty = pp[1] + 4;
        } else {
          ctx.textAlign = 'right'; tx = pp[0] - 12; ty = pp[1] + 4;
        }
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
        ctx.strokeText(nm(pl), tx, ty);
        ctx.fillStyle = pl.real ? '#004f7d' : '#9c3e00';
        ctx.fillText(nm(pl), tx, ty);
        ctx.restore();
      });

      /* 圓形「史料探照燈」本體 */
      ctx.save();
      ctx.translate(lp[0], lp[1]);
      ctx.fillStyle = 'rgba(255, 250, 224, 0.25)';
      ctx.strokeStyle = '#10313b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#E69F00';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(0, 0, 41, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 17px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText('拖這裡', 0, 62);
      ctx.fillStyle = '#10313b';
      ctx.fillText('拖這裡', 0, 62);
      ctx.restore();

      ctx.restore();
    }

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
      updateRadarHUD();
    });

    renderPrism();
    updateRadarHUD();
    draw();
  })();

  /* =========================================================
     6-B 史料光譜檢視桌：查證三問與三樁歷史懸案（#sources）
     ========================================================= */
  (function initSourcesStage() {
    const stage = $('#c6bStage');
    if (!stage) return;

    const CASES = [
      {
        id: 'army', title: '案件一：鄭軍到底有幾個人？', sub: '1 萬、1.2 萬、2 萬、2.5 萬差很大',
        claim: '「1661 年，鄭成功帶著兩萬五千名士兵來到臺灣。」',
        verdict: '寫學習單最誠實的寫法：<b>寫「一萬多到兩萬多人」，並說明不同資料說法不同</b>。有的只算士兵、有的連水手也算；有的是遠處估計、有的是俘虜轉述。',
        src: '周婉窈《少年臺灣史》第二篇 3；VOC Warfare；英文維基百科〈Siege of Fort Zeelandia〉',
        clues: [
          { lane: 0, title: '荷蘭長官揆一的估計（1661 年 5 月）', text: '估計鄭軍營地約 12,000 名士兵。', judge: '誰／怎麼知道：當時在現場，但守在熱蘭遮城裡只能遠處估計。' },
          { lane: 0, title: '《被遺忘的福爾摩沙》（1675 年）', text: '記下被抓鄭軍士兵說上岸有 20,000 人。', judge: '誰／立場：轉了好幾手，且本書替戰敗揆一辯護，敵人寫越多越能說明不是不努力。' },
          { lane: 1, title: '周婉窈《少年臺灣史》（2019 年）', text: '國姓爺帶著 10,000 大軍趁大潮進台江。', judge: '後人整理：歷史學者寫給少年讀者用的整數估計。' },
          { lane: 1, title: '英文維基引 Clodfelter（2017 年）', text: '約 25,000 名士兵和水手，坐約 400 艘船。', judge: '後人統計：把開船的水手也算進去了，所以數字較大。' }
        ]
      },
      {
        id: 'formosa', title: '案件二：「福爾摩沙」是誰取的？', sub: '葡萄牙水手真的大喊過嗎？',
        claim: '「16 世紀葡萄牙水手經過臺灣，大喊 Ilha Formosa（美麗之島），臺灣就被叫福爾摩沙。」',
        verdict: '檢視結論：<b>證據不夠，只是流傳很廣的說法</b>（不能說已證實，也不能證明一定沒發生）。但福爾摩沙這名字確實出現在 16 世紀葡、西地圖與紀錄上。',
        src: '中研院臺史所檔案館〈福爾摩沙〉（翁佳音，2006）；賴祥蔚《穿越臺灣趣歷史》〈用福爾摩沙稱呼臺灣有陷阱〉',
        clues: [
          { lane: 2, title: '網路文章、旅遊介紹（年代不明）', text: '水手驚呼「Ilha Formosa！」，從此有了這名字。', judge: '沒寫出處：沒寫誰記的、記在哪裡。很多文章互相抄，說的人多不代表有證據。' },
          { lane: 0, title: '葡製圖師 Lopo Homem 地圖（1554 年）', text: '北回歸線以北畫一小島，旁寫 I. Fremosa。', judge: '當時紀錄：只有地名沒寫誰取的；學者也懷疑那座島是不是臺灣。' },
          { lane: 0, title: '西班牙人 Francisco Gali 航海紀錄（1580 年代）', text: '用 As Ilhas Fermosas 指臺灣本島。', judge: '當時紀錄：清楚指臺灣。研究者認為 1580 年代西班牙人才明確用這名稱呼臺灣。' },
          { lane: 1, title: '中研院翁佳音研究員（2006 年）', text: '找遍各語言文獻都找不到葡水手驚呼紀錄；葡人可靠文件多稱臺灣 Lequeo pequeno（小琉球）。', judge: '嚴謹研究：說清楚查了哪些史料、沒查到什麼。' }
        ]
      },
      {
        id: 'kuo', title: '案件三：郭懷一為什麼起事？', sub: '幾乎所有紀錄都是荷蘭人寫的',
        claim: '「1652 年住油村（今永康）的郭懷一帶領數千名漢人農民反抗荷蘭人，為什麼？」',
        verdict: '檢視結論：<b>漢人農民生活很苦、稅又重，連荷蘭人自己的紀錄都承認</b>！但要記得：這起事件的資料幾乎都是荷蘭人寫的，少了起事漢人自己的聲音。',
        src: '維基百科〈郭懷一事件〉（整理自 VOC 檔案與學者研究）',
        clues: [
          { lane: 0, title: 'VOC 稅務紀錄（1640 年起）', text: '收「人頭稅」並派士兵檢查；記下漢人抱怨士兵沒收稅單、拿家當、半夜闖進家。', judge: '荷蘭自記：連荷蘭人都記下漢人的抱怨，可信度高。' },
          { lane: 0, title: '荷蘭巡查官員報告（1651 年）', text: '「臺灣可以看到漢人很貧窮……向地主借錢，每月要付 10–12% 的利息。」', judge: '親眼目擊：荷蘭官員自己承認漢人過得很苦。' },
          { lane: 0, title: 'VOC 紀錄（1650 年代）', text: '記下郭懷一多次承包「贌社」時出價有不當之處。', judge: '敵人立場：寫的人是郭懷一的敵人，讀時要問「他為什麼這樣寫？」' },
          { lane: 1, title: '現代歷史課本與研究', text: '反抗重稅與士兵欺壓，遭荷軍與原住民打敗；事後建普羅民遮城（赤崁樓）。', judge: '後人整理：較完整，但來源幾乎全是荷蘭紀錄，沒有起事農民寫下的文字。' }
        ]
      }
      ,{
        id: 'ufo', title: '案件四：西班牙人看見了飛碟？', sub: '1632 年，基隆河上空奇怪的光',
        claim: '「400 年前，西班牙人在臺灣看見了飛碟！」',
        verdict: '檢視結論：<b>當時真的有人寫下「天上出現比月亮還大的記號」，但那到底是什麼，現在沒辦法確定</b>。寫報告的是神父，他相信這是上帝給的記號；說成「飛碟」，是今天的人加上去的猜測。',
        src: '賴祥蔚《穿越臺灣趣歷史 3》〈四百年前 西班牙人在臺灣看見了飛碟〉',
        clues: [
          { lane: 0, title: '西班牙神父艾斯奇維的報告（1632 年）', text: '西班牙人從淡水沿河往內陸走，在今天的基隆河一帶，看見天上出現一個比月亮還大的「señal（記號）」，持續很久，看到的人都很高興。', judge: '當時紀錄：寫的人是來傳教的神父，他相信這是神蹟，所以叫它「記號」。' },
          { lane: 1, title: '賴祥蔚整理（近年出版的書）', text: '用天文學檢查：晚上用眼睛看不到比月亮還大的星星；1632 年也沒有人記下特別明顯的大彗星。', judge: '後人研究：說清楚用什麼方法檢查，也承認還找不到答案。' },
          { lane: 2, title: '網路標題（年代不明）', text: '「西班牙人在臺灣目擊 UFO！」', judge: '沒寫出處：把神父寫的「記號」直接說成飛碟，是加上去的猜測。' }
        ]
      }
    ];

    let curIdx = 0;
    const litSet = new Set();

    const elRail = $('#c6bRail');
    const elClaim = $('#c6bClaim');
    const elLanes = $('#c6bLanes');
    const elVerdict = $('#c6bVerdict');

    function render() {
      const c = CASES[curIdx];
      if (elRail) {
        elRail.innerHTML =
          CASES.map((k, i) => `<button type="button" class="c6b-case-btn" data-i="${i}" aria-pressed="${i === curIdx}"><span>${k.title}</span><small>${k.sub}</small></button>`).join('') +
          `<div class="c6b-three-q"><b>查證三問</b><br>① 誰寫的？<br>② 什麼時候寫的？<br>③ 他怎麼知道的？<br>點右邊任何一張資料卡，看看用這三問檢查的結果。</div>`;
      }
      if (elClaim) elClaim.innerHTML = `<strong>要查證的說法：</strong>${c.claim}`;
      if (elLanes) {
        const laneTitles = ['1. 當時的人留下的紀錄', '2. 後來的人研究整理', '3. 沒寫出處的說法'];
        elLanes.innerHTML = laneTitles.map((lt, li) => {
          const items = c.clues.map((cl, ci) => ({ cl, ci })).filter(x => x.cl.lane === li);
          return `<div class="c6b-lane"><h4>${lt}</h4>` +
            (items.length
              ? items.map(({ cl, ci }) => {
                  const key = `${c.id}-${ci}`;
                  const lit = litSet.has(key);
                  return `<button type="button" class="c6b-slide${lit ? ' st-lit' : ''}" data-key="${key}"><b>${cl.title}</b>${cl.text}${lit ? `<span class="c6b-judge">${cl.judge}</span>` : `<span class="c6b-judge">用三問檢查</span>`}</button>`;
                }).join('')
              : `<div style="font-size:18px;color:#7e9aab;padding:6px">本案無此類線索</div>`) +
          `</div>`;
        }).join('');
      }
      if (elVerdict) {
        const litCount = c.clues.filter((_, ci) => litSet.has(`${c.id}-${ci}`)).length;
        elVerdict.innerHTML = litCount >= 2
          ? `${c.verdict}<div style="font-size:18px;color:#9cc7ba;margin-top:4px">資料來源：${c.src}</div>`
          : `<b>已經檢查 ${litCount} / ${c.clues.length} 張資料卡</b>：至少檢查 2 張不同來源的資料，再來看結論。`;
      }
    }

    if (elRail) {
      elRail.addEventListener('click', e => {
        const b = e.target.closest('.c6b-case-btn');
        if (!b) return;
        curIdx = +b.dataset.i;
        render();
      });
    }
    if (elLanes) {
      elLanes.addEventListener('click', e => {
        const s = e.target.closest('.c6b-slide');
        if (!s) return;
        const k = s.dataset.key;
        if (litSet.has(k)) litSet.delete(k);
        else litSet.add(k);
        render();
      });
    }

    render();
  })();

  /* =========================================================
     6-C 17 世紀古地圖暗房轉盤與顯影放大鏡（#timewalk）
     ========================================================= */
  (function initTimewalkStage() {
    const stage = $('#c6cStage');
    if (!stage) return;

    const MAPS = [
      {
        id: 'sp1626', label: '1626 西班牙情報圖', canRotate: true,
        title: '1626 年西班牙人偷偷畫的大員港（上＝東 ORIENTE）',
        meta: '傳為 Pedro de Vera 繪，約 1626 年，西班牙馬德里海軍博物館（維基共享資源公有領域）',
        img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Description_of_the_Dutch_port_on_Formosa_Island_%28Taiwan%29%2C_drawing_1626.jpg/1920px-Description_of_the_Dutch_port_on_Formosa_Island_%28Taiwan%29%2C_drawing_1626.jpg',
        warn: '西班牙人是對手，把對岸赤崁寫成「漁民和盜賊」；東方畫在上面是因為船從西邊臺灣海峽開來往東看，絕不是不知道東西南北（圖上明明寫了四個方向）！',
        spots: [
          { x: 66, y: 74.5, t: '荷蘭人的城堡（今安平古堡）', orig: 'Fuerça del Olandes puesta en un alto', d: '1624 年建在高處的沙洲城堡，後來改名熱蘭遮城。' },
          { x: 55, y: 71, t: '入口的 6 門小砲', orig: '6 piezas pequeñas de la entrada', d: '守住狹窄港口入口，管住誰能開進來。' },
          { x: 39, y: 48, t: '港內水深 4 噚（約 7 公尺）', orig: 'Aquí dentro es el fondo de 4 brazas', d: '特別量水深是為了確認打仗時大船能不能開進來。' },
          { x: 24, y: 87, t: '中國帆船', orig: '福建貿易帆船', d: '載生絲、瓷器來大員，荷蘭再轉運日本與巴達維亞。' },
          { x: 9.5, y: 60, t: '地圖上的人數說明（漢人最多！）', orig: '220 Olandeses · 5U000 chinas · 160 japones', d: '220 名荷蘭人（城 100、小堡 10、商館 8、船上其餘），5,000 個中國人（5U000 的 U 是千），160 個日本人。' },
          { x: 25, y: 59, t: '荷蘭人的商館', orig: 'Fatoria del Olandes', d: '做生意與存放貨物處，紅色圍牆保護。' },
          { x: 13, y: 49, t: '日本人住的地方', orig: 'Lugar de los japones', d: '日本商人來買生絲鹿皮，曾因收稅與荷蘭吵架。' },
          { x: 84, y: 42, t: '原住民在打獵', orig: 'Campaña de caza', d: '拿長矛追鹿，鹿皮賣給漢人與荷蘭再運往日本。' },
          { x: 9, y: 36, t: '原住民的村子（西拉雅族）', orig: '… de los naturales', d: '圖左上方畫了好幾個原住民村子。' },
          { x: 66, y: 24, t: '對岸赤崁（今赤崁樓一帶）', orig: 'Chacam, lugar de chinos pescadores y ladrones', d: '西班牙人稱「中國漁民和盜賊住的地方」，顯出敵對立場！旁有小堡與養牛處。' }
        ]
      },
      {
        id: 'dp1670', label: '1670 Dapper 版畫', canRotate: false,
        title: '約 1670 年出版：熱蘭遮城和大員市鎮（從海上往東看）',
        meta: 'Jacob van Meurs 刻，收於 Olfert Dapper 書中（維基共享資源公有領域）',
        img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/AMH-6844-KB_View_of_city_and_Fort_Zeelandia_on_Taiwan.jpg/1920px-AMH-6844-KB_View_of_city_and_Fort_Zeelandia_on_Taiwan.jpg',
        warn: '偵探提醒：Dapper 從來沒去過臺灣！圖是根據別人說法編畫，所以遠方的山畫得又高又近、不一定準確。上方 A–L 標示長官房、教堂、秤重所、打鐵鋪、法院、肉市場、市場、監獄等。',
        spots: [
          { x: 60.5, y: 60, t: '熱蘭遮城（今安平古堡）', orig: 'L. \'t Casteel', d: '層層升高的沙洲要塞，蓋在港口入口可管住所有進出貿易船與收稅。' },
          { x: 22, y: 66, t: '大員市鎮（今安平延平街一帶）', orig: 'Stadt … Zelandia', d: '住滿漢人商人，有教堂、市場、法院、監獄，像熱鬧小城市。' },
          { x: 92.5, y: 51.5, t: '荷蘭東印度公司大船', orig: 'VOC 大帆船', d: '從巴達維亞開來，再把貨物運往日本或歐洲。' },
          { x: 9.5, y: 85, t: '中國帆船', orig: '多面方形帆', d: '港裡停泊許多中國式帆船。' },
          { x: 86, y: 63, t: '彎彎的沙洲（今臺南安平）', orig: '大員沙洲島', d: '昔日台江內海外的沙洲島，後來泥沙淤積連成陸地。' },
          { x: 11, y: 47, t: '對面的山（畫家沒來過！）', orig: '臺灣本島遠景', d: '畫家沒親眼看過，把山畫得比實際更高更近。' },
          { x: 34, y: 80, t: '划槳小船', orig: '接駁駁船', d: '大船吃水深不能靠岸，靠小船來回載人載貨。' },
          { x: 31, y: 92, t: '岸邊漁網', orig: '淺水捕魚', d: '除了大貿易，也有人靠捕魚過日子。' }
        ]
      },
      {
        id: 'hp1669', label: '1669 赫波特圍城圖', canRotate: false,
        title: '1661 年鄭成功包圍熱蘭遮城（瑞士士兵赫波特 1669 出版）',
        meta: 'Albrecht Herport，1661 年親在臺灣替 VOC 當兵（維基共享資源公有領域）',
        img: 'https://upload.wikimedia.org/wikipedia/commons/8/84/Herport_Albrecht_Zeelandia_1669.jpg',
        warn: '偵探提醒：赫波特真的在臺灣，但圖中「爆炸的赫克托號」海戰其實發生在另一邊海面，畫家為讓畫面刺激把它硬畫進來！親歷者的畫也可能加油添醋。',
        spots: [
          { x: 33, y: 25, t: '城堡放大圖', orig: '布條特寫', d: '怕城堡太小看不清，另在上方布條放大畫一次。' },
          { x: 60, y: 47.5, t: '熱蘭遮城（記號 1）', orig: '守了約 9 個月', d: '城裡約 1,700 多人（軍人約 900 人），從 1661/4/30 守到 1662/2/1 簽約、2/9 舉旗打鼓離開。' },
          { x: 60.5, y: 39.5, t: '烏特勒支堡（記號 2）', orig: '山丘制高點', d: '1662 年 1 月被鄭軍用大砲攻下，可直接打進主城。' },
          { x: 39.7, y: 45.5, t: '大員市鎮（記號 3）', orig: '城外街市', d: '鄭軍一來就占領市鎮，團團包圍城堡。' },
          { x: 5, y: 21.5, t: '對岸赤崁（記號 6）', orig: '普羅民遮城', d: '鄭軍登陸沒幾天就投降了。' },
          { x: 93.8, y: 58, t: '爆炸的大船「赫克托號」（記號 8）', orig: '戲劇化改畫！', d: '荷蘭最大戰船被包圍爆炸沉沒，但海戰其實在另一邊海面發生！' },
          { x: 52, y: 85, t: '鄭成功的軍隊', orig: '長刀、長矛、弓箭', d: '前排整隊列陣，帶來一萬多到兩萬多名士兵與幾百艘船。' }
        ]
      },
      {
        id: 'lo1625', label: '1625 荷蘭大員海圖（上＝東）', canRotate: true,
        title: '1625 年荷蘭測量員 Lootsman 大員海圖（東方朝上）',
        meta: '維基共享資源公有領域（AMH-4839-NA）',
        img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/AMH-4839-NA_Map_of_the_Taouan_peninsula.jpg/1920px-AMH-4839-NA_Map_of_the_Taouan_peninsula.jpg',
        warn: '荷蘭人到大員第二年畫的航海圖：上面是一排山、左下是澎湖、滿布航海放射線。外來者只熟西岸與港口，對東邊高山陌生，自然把東畫上面當遠景。',
        spots: [{ x: 50, y: 50, t: '五張「東方朝上」古圖共通原因', orig: '上＝東，左＝北', d: '① 從西邊海上來往東看 ② 給船長軍官看港口水深大砲 ③ 熟悉西岸不熟東山。按「轉正 90°」對照今天北方朝上！' }]
      },
      {
        id: 'kx1700', label: '1699–1704 康熙臺灣輿圖', canRotate: true,
        title: '康熙臺灣輿圖局部（約 1699–1704，國立臺灣博物館國寶）',
        meta: '清帝國繪製，全長 5 公尺多長卷（維基共享資源／開放博物館）',
        img: 'https://upload.wikimedia.org/wikipedia/commons/2/24/%E5%BA%B7%E7%86%99%E8%87%BA%E7%81%A3%E8%BC%BF%E5%9C%96.jpg',
        warn: '同樣是「上＝東、左＝北」！從臺灣海峽上空往東看，北方在左、南方在右。按「右轉 90°」對照今天的北方朝上。',
        spots: [{ x: 50, y: 50, t: '康熙臺灣輿圖（國寶長卷）', orig: '上＝東・左＝北', d: '全長 5 公尺多，收藏在國立臺灣博物館，從臺灣海峽上空往東看。' }]
      },
      {
        id: 'ql1750', label: '1700s 乾隆臺灣地圖（故宮）', canRotate: true,
        title: '乾隆年間臺灣地圖北端局部（1700 年代中期，故宮收藏）',
        meta: '清帝國繪製，方位上＝東、左＝北（維基共享資源公有領域）',
        img: 'https://upload.wikimedia.org/wikipedia/commons/4/44/%E5%8F%A4%E5%9C%B0%E5%9C%96%E5%B1%95-%E5%8F%B0%E7%81%A3%E5%9C%B0%E5%9C%96a.jpg',
        warn: '五張古地圖（1625 荷蘭海圖、1626 西班牙情報圖、1670 Dapper 版畫、康熙臺灣輿圖、乾隆臺灣地圖）全都把東邊畫在上面或正面，證明這是船隻由西往東看臺灣的共同視角！',
        spots: [{ x: 32, y: 44, t: '大雞籠城（今基隆和平島）', orig: '北方在左・北部海岸朝左', d: '左邊大海裡的小島上寫著「大雞籠城」，因為北方在左邊，所以北部海岸朝左。' }]
      }
    ];

    let curMap = 0;
    let rotDeg = 0; // 0 (東朝上) -> 90 (北朝上)
    let loupeX = 66, loupeY = 74.5; // %
    let draggingLoupe = false;

    const elRotator = $('#c6cRotator');
    const elImg = $('#c6cImg');
    const elFallback = $('#c6cFallback');
    const elSpots = $('#c6cSpots');
    const elLoupe = $('#c6cLoupe');
    const elHud = $('#c6cHud');
    const elMeta = $('#c6cMeta');
    const elFilm = $('#c6cFilm');
    const btnRot = $('#c6cRotBtn');

    function setMap(idx) {
      curMap = clamp(idx, 0, MAPS.length - 1);
      rotDeg = 0;
      const m = MAPS[curMap];
      loupeX = m.spots[0].x;
      loupeY = m.spots[0].y;

      if (elImg) {
        elImg.style.display = 'block';
        elImg.src = m.img;
        elImg.alt = m.title;
      }
      if (elFallback) elFallback.style.display = 'none';
      if (elMeta) elMeta.innerHTML = `<div class="st-hud-title">${m.title}</div><div class="st-hud-sub">${m.meta}</div>`;
      if (btnRot) {
        btnRot.disabled = !m.canRotate;
        btnRot.innerHTML = U4Stage.icon('rotR', 16) + '<span>右轉 90° 對照北方朝上</span>';
      }
      if (elRotator) elRotator.style.transform = 'rotate(0deg)';

      if (elSpots) {
        elSpots.innerHTML = m.spots.map((s, i) =>
          `<button type="button" class="c6c-spot" data-i="${i}" style="left:${s.x}%;top:${s.y}%" aria-label="${s.t}"></button>`
        ).join('');
      }
      if (elFilm) {
        elFilm.innerHTML = MAPS.map((mp, i) =>
          `<button type="button" data-i="${i}" aria-pressed="${i === curMap}">${mp.label}</button>`
        ).join('');
      }
      syncLoupe();
    }

    if (elImg) {
      elImg.addEventListener('error', () => {
        elImg.style.display = 'none';
        if (elFallback) elFallback.style.display = 'flex';
      });
    }

    function syncLoupe() {
      const m = MAPS[curMap];
      if (elLoupe) {
        elLoupe.style.left = loupeX.toFixed(1) + '%';
        elLoupe.style.top = loupeY.toFixed(1) + '%';
      }
      let best = m.spots[0], bestD = 999;
      m.spots.forEach((s, i) => {
        const d = Math.hypot(s.x - loupeX, s.y - loupeY);
        if (d < bestD) { bestD = d; best = s; }
        const btn = elSpots && elSpots.querySelector(`[data-i="${i}"]`);
        if (btn) btn.classList.toggle('st-near', d < 12);
      });
      if (elHud) {
        elHud.innerHTML =
          `<div class="st-hud-title">${best.t}</div>` +
          `<span class="c6c-orig">${best.orig}</span>` +
          `<div>${best.d}</div>` +
          `<div class="st-hud-sub" style="margin-top:6px;border-top:1px solid #2b4758;padding-top:6px">${m.warn}</div>`;
      }
    }

    if (elLoupe && elRotator) {
      elLoupe.addEventListener('pointerdown', e => {
        draggingLoupe = true;
        if (elLoupe.setPointerCapture) elLoupe.setPointerCapture(e.pointerId);
      });
      elLoupe.addEventListener('pointermove', e => {
        if (!draggingLoupe) return;
        const r = elRotator.getBoundingClientRect();
        if (!r.width || !r.height) return;
        let nx = clamp(((e.clientX - r.left) / r.width) * 100, 4, 96);
        let ny = clamp(((e.clientY - r.top) / r.height) * 100, 4, 96);
        if (rotDeg === 90) {
          /* 旋轉 90° 時將螢幕座標反投影回原圖百分比 */
          const ox = ny, oy = 100 - nx;
          nx = ox; ny = oy;
        }
        loupeX = nx; loupeY = ny;
        syncLoupe();
      });
      const stopL = () => { draggingLoupe = false; };
      elLoupe.addEventListener('pointerup', stopL);
      elLoupe.addEventListener('pointercancel', stopL);
    }

    if (elSpots) {
      elSpots.addEventListener('click', e => {
        const b = e.target.closest('.c6c-spot');
        if (!b) return;
        const s = MAPS[curMap].spots[+b.dataset.i];
        loupeX = s.x; loupeY = s.y;
        syncLoupe();
      });
    }

    if (elFilm) {
      elFilm.addEventListener('click', e => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        setMap(+b.dataset.i);
      });
    }

    if (btnRot) {
      btnRot.addEventListener('click', () => {
        rotDeg = rotDeg === 0 ? 90 : 0;
        if (elRotator) elRotator.style.transform = rotDeg === 90 ? 'rotate(90deg) scale(0.76)' : 'rotate(0deg)';
        btnRot.innerHTML = U4Stage.icon('rotR', 16) + `<span>${rotDeg === 90 ? '已轉正（北朝上）· 點此轉回東朝上' : '右轉 90° 對照北方朝上'}</span>`;
      });
    }

    setMap(0);
  })();
})();
