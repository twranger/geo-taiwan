/* 第四單元第五章（方案丁 v3）：1661–1662 鄭荷之戰
   5-A（#luermen）：台江內海潮汐物理領航（直接拖船闖鹿耳門）＋ 285 天熱蘭遮城圍城紀錄片動畫
   5-B（#treaty）：1662 條約談判海港桌（拖曳 9 項條文到城堡或帆船）＋ 物理掀開 1662→1683 歷史真相
   出處：課本 p.90、93；《從征實錄》《熱蘭遮城日誌》；周婉窈《少年臺灣史》第二篇 3；
   VOC Warfare；Atlas of Mutual Heritage；USC US-China Institute 條約英譯；Tonio Andrade《Lost Colony》。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined') return;

  /* =========================================================
     5-A 潮汐領航闖鹿耳門 ＋ 285 天圍城動畫（#luermen）
     ========================================================= */
  (function initLuermenSiegeStage() {
    const stage = $('#c5aStage');
    const cv = $('#c5aCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');

    /* 農曆四種潮汐參數（週期 12.42 小時，吃水需要 1.8m，白天 06:00–18:30） */
    const MOONS = [
      { id: 'm1', name: '初一（朔）', amp: 1.0, phase: 12.6, spring: true },
      { id: 'm8', name: '初八上弦', amp: 0.42, phase: 18.8, spring: false },
      { id: 'm15', name: '十五（望）', amp: 0.95, phase: 12.2, spring: true },
      { id: 'm23', name: '廿三下弦', amp: 0.45, phase: 6.4, spring: false }
    ];

    /* 圍城 285 天全 11 則史實里程碑（day 1 = 1661-04-30，day 286 = 1662-02-09） */
    const SIEGE = [
      { day: 1, date: '1661 年 4 月 30 日', t: '鄭軍趁農曆初一大潮開進台江', s: '荷軍剛遭突襲｜糧食尚足｜防線完整', d: '天剛亮船隊抵鹿耳門外，上午約 10 點小船進入，中午過後漲潮大船開進台江於禾寮港上岸（《從征實錄》《熱蘭遮城日誌》）。' },
      { day: 5, date: '1661 年 5 月 4 日', t: '普羅民遮城談好條件投降', s: '鄭軍控制本島｜熱蘭遮城孤立', d: '赤崁普羅民遮城守軍僅 100 多人，周圍漢人農田有糧食；不到 5 天荷蘭人投降出城。' },
      { day: 13, date: '1661 年 5 月', t: '被派去勸降的牧師亨布魯克', s: '守軍決心固守｜補給切斷', d: '國姓爺派被俘荷蘭牧師亨布魯克勸降，他反鼓勵大家固守。2 女兒在城內哭求他留下，但他因妻兒仍在鄭營而回去，後來被處死。' },
      { day: 27, date: '1661 年 5 月底', t: '強攻熱蘭遮城失敗', s: '改採長期包圍｜城牆擋住強攻', d: '鄭軍砲轟衝鋒被城上大砲打退、死傷很多；國姓爺改為長期圍城，不讓糧食與援兵進城。' },
      { day: 105, date: '1661 年 8 月', t: '荷蘭援軍 10 船 700 人遭颱風逼退', s: '颱風季節受阻｜城內仍受困', d: '巴達維亞（今雅加達）總部派約 10 艘船、700 名士兵來救，卻遇夏秋颱風常被風浪逼回外海。' },
      { day: 149, date: '1661 年秋天', t: '荷蘭人反攻也失敗了', s: '折損百餘人｜糧食匱乏只能等', d: '援軍與城內士兵聯手反攻台江內海的鄭軍船隊，結果損失數船與 100 多名士兵。' },
      { day: 218, date: '1661 年 12 月', t: '援軍撤離・德國逃兵洩露高地弱點', s: '士氣低落｜烏特勒支碉堡危急', d: '援軍指揮官帶船離開；1 名德國籍士兵逃往鄭軍，指點先打城南小丘的「烏特勒支碉堡」（荷蘭紀錄有寫，鄭軍紀錄未寫）。' },
      { day: 271, date: '1662 年 1 月 25 日', t: '堆「籧篨」攻下烏特勒支碉堡', s: '制高點失守｜主城暴露砲火下', d: '鄭軍從七鯤鯓繞過來，把土裝進竹簍堆牆（籧篨，ㄑㄩˊ ㄔㄨˊ）一步步推進猛轟，荷蘭人當晚放棄碉堡。' },
      { day: 273, date: '1662 年 1 月 27 日', t: '高處砲火壓制・荷蘭決定談判', s: '守軍無力再戰｜決定談判', d: '碉堡在熱蘭遮城旁高處，鄭軍可直接把砲彈打進城裡；兩天後荷蘭開會決定和國姓爺談判。' },
      { day: 278, date: '1662 年 2 月 1 日', t: '簽下 18 條條約', s: '雙方停火｜交出熱蘭遮城', d: '揆一與國姓爺簽下 18 條條約，條約上頭銜照閩南語拼出「大明招討大將軍國姓」。' },
      { day: 286, date: '1662 年 2 月 9 日', t: '荷蘭人搭船離開・結束 38 年統治', s: '改名安平鎮｜部分荷人未能走', d: '荷蘭人搭船離開大員往巴達維亞，38 年統治結束；熱蘭遮城改稱「安平鎮」。' }
    ];

    /* 760×500 示意海圖座標 */
    const SHOALS = [[214, 136], [242, 156], [188, 122], [272, 174], [228, 116]];
    const PT = {
      zeelandia: [336, 272],
      provintia: [640, 272],
      heliao: [596, 238],
      luermen: [204, 128],
      utrecht: [358, 326],
      dutchShip1: [300, 240],
      dutchShip2: [370, 240],
      reliefOff: [118, 306],
      jialaowan: [172, 60],
      beixianwei: [250, 180],
      qikunshen: [372, 424]
    };

    let W = 0, H = 0, DPR = 1;
    let moonIdx = 1; // 預設初八上弦（讓學生發現過不去，再切初一大潮＋中午！）
    let hour = 8.0;
    let siegeMode = false;
    let siegeDay = 1;
    let rate = 0;
    let animT = 0;
    let landed = false;

    /* 鄭軍旗艦（在 760×500 座標空間） */
    const ship = { x: 96, y: 155, dragging: false };

    const elMoonBtns = $$('#c5aMoons button');
    const elClock = $('#c5aClock');
    const elClockLbl = $('#c5aClockLbl');
    const elDepthBar = $('#c5aDepthBar');
    const elDepthTxt = $('#c5aDepthTxt');
    const elToast = $('#c5aToast');
    const elSiegeHud = $('#c5aSiegeHud');
    const elCue = $('#c5aCue');
    const btnResetShip = $('#c5aResetShip');

    function waterDepth(t, mi) {
      const m = MOONS[mi];
      return 1.1 + m.amp * Math.cos((2 * Math.PI * (t - m.phase)) / 12.42);
    }

    function isDaytime(t) {
      return t >= 6 && t <= 18.5;
    }

    function sx(x) { return (x / 760) * W; }
    function sy(y) { return (y / 500) * H; }
    function ix(px) { return (px / W) * 760; }
    function iy(py) { return (py / H) * 500; }

    function activeSiege() {
      let best = SIEGE[0];
      for (const s of SIEGE) { if (siegeDay >= s.day) best = s; }
      return best;
    }

    const ribbon = U4Stage.mountRibbon($('#c5aRibbon'), {
      min: 1, max: 286, initial: 1, step: 5,
      label: '熱蘭遮城圍城 285 天時間軸',
      format: d => `第 ${Math.round(d)} 天`,
      marks: [
        { v: 1, label: '4/30 進台江' },
        { v: 5, label: '5/4 普羅民遮城降' },
        { v: 27, label: '5月底 強攻失敗' },
        { v: 105, label: '8月 援軍遇颱風' },
        { v: 218, label: '12月 德國逃兵' },
        { v: 271, label: '1/25 籧篨攻下烏特勒支碉堡', hi: true },
        { v: 278, label: '2/1 簽 18 條條約', hi: true }
      ],
      onStart: () => {
        siegeMode = true;
        transport.setRate(0);
        if (elCue) elCue.classList.add('st-gone');
      },
      onInput: d => {
        siegeMode = true;
        siegeDay = d;
        updateHUD();
        draw();
      }
    });

    const transport = U4Stage.mountTransport($('#c5aTransport'), {
      onRate: r => {
        rate = r;
        siegeMode = true;
        if (elCue) elCue.classList.add('st-gone');
        if (rate > 0 && siegeDay >= 285.9) siegeDay = 1;
        if (rate < 0 && siegeDay <= 1.1) siegeDay = 286;
        updateHUD();
        if (rate !== 0) loop.start();
      }
    });

    elMoonBtns.forEach((b, i) => {
      b.addEventListener('click', () => {
        moonIdx = i;
        siegeMode = false;
        transport.setRate(0);
        elMoonBtns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
        if (elCue) elCue.classList.add('st-gone');
        updateHUD();
        draw();
      });
    });

    if (elClock) {
      elClock.addEventListener('input', () => {
        hour = +elClock.value;
        siegeMode = false;
        transport.setRate(0);
        if (elCue) elCue.classList.add('st-gone');
        updateHUD();
        draw();
      });
    }

    if (btnResetShip) {
      btnResetShip.addEventListener('click', () => {
        siegeMode = false;
        landed = false;
        transport.setRate(0);
        ship.x = 96; ship.y = 155;
        updateHUD();
        draw();
      });
    }

    /* 直接在海圖上拖曳鄭軍旗艦闖大員港道或鹿耳門水道 */
    cv.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect();
      const mx = ix(e.clientX - r.left), my = iy(e.clientY - r.top);
      if (Math.hypot(mx - ship.x, my - ship.y) < 55) {
        siegeMode = false;
        transport.setRate(0);
        ship.dragging = true;
        if (elCue) elCue.classList.add('st-gone');
        if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!ship.dragging) return;
      const r = cv.getBoundingClientRect();
      const tx = clamp(ix(e.clientX - r.left), 45, 620);
      const ty = clamp(iy(e.clientY - r.top), 55, 445);

      /* 大員港道砲火攔截檢查 */
      const nearTayouanGate = tx > 240 && tx < 385 && ty > 210 && ty < 305;
      if (nearTayouanGate) {
        ship.x = Math.min(tx, 232);
        ship.y = ty;
        if (elToast) {
          elToast.innerHTML = '<strong>大員港道被大砲封鎖！</strong>水雖深，但熱蘭遮城大砲對準港道、荷蘭戰船守在入口，強闖會被打退。試試北邊的<strong>鹿耳門水道</strong>！';
        }
        draw();
        return;
      }

      /* 鹿耳門水道淺灘與白天檢查 */
      const inLuermen = tx > 170 && tx < 305 && ty > 95 && ty < 195;
      const d = waterDepth(hour, moonIdx);
      const dayOk = isDaytime(hour);

      if (inLuermen) {
        if (!dayOk) {
          ship.x = Math.min(tx, 182);
          ship.y = ty;
          if (elToast) {
            elToast.innerHTML = '<strong>天黑看不見沙洲！</strong>現在是夜晚，鹿耳門沙洲密布容易撞上淺灘；把上方時間調到<strong>白天（06:00–18:30）</strong>再進港。';
          }
          draw();
          return;
        }
        if (d < 1.8) {
          ship.x = Math.min(tx, 195);
          ship.y = ty;
          if (elToast) {
            elToast.innerHTML = `<strong>大船卡在淺灘了！</strong>現在水深僅 <b>${d.toFixed(2)} 公尺</b>（需要 1.8 公尺）。試著切到<strong>農曆初一（朔）大潮</strong>並把時間調到<strong>中午過後滿潮</strong>！`;
          }
          draw();
          return;
        }
      }

      ship.x = tx;
      ship.y = ty;

      if (tx > 470 && ty < 310 && !landed) {
        landed = true;
        ship.dragging = false;
        if (elToast) {
          elToast.innerHTML = '<strong>成功闖進鹿耳門、在禾寮港登陸！</strong>1661 年 4 月 30 日正是農曆四月初一大潮白天：何斌帶地圖引路，天剛亮抵外海、上午 10 點小船先入、中午漲潮大船全進台江！按下方<strong>播放</strong>看接下來的 285 天圍城。';
        }
      }
      draw();
    });

    const endShip = () => { ship.dragging = false; };
    cv.addEventListener('pointerup', endShip);
    cv.addEventListener('pointercancel', endShip);

    function updateHUD() {
      const d = waterDepth(hour, moonIdx);
      const dayOk = isDaytime(hour);
      const pass = d >= 1.8 && dayOk;
      const hh = String(Math.floor(hour)).padStart(2, '0');
      const mm = hour % 1 >= 0.5 ? '30' : '00';

      if (elClockLbl) elClockLbl.textContent = `${hh}:${mm}（${dayOk ? '白天可見水道' : '夜晚視線暗'}）`;
      if (elDepthBar) {
        elDepthBar.style.width = clamp((d / 2.5) * 100, 5, 100).toFixed(0) + '%';
        elDepthBar.style.background = d >= 1.8 ? '#009E73' : '#c93b22';
      }
      if (elDepthTxt) {
        elDepthTxt.innerHTML = `鹿耳門水深 <b class="num">${d.toFixed(2)} m</b>（吃水需 1.8 m）· ${pass ? '<span style="color:var(--leaf)">可通行！拖船進港</span>' : '<span style="color:var(--typhoon)">水太淺或天黑</span>'}`;
      }

      if (siegeMode) {
        const ev = activeSiege();
        if (elToast) elToast.innerHTML = `<strong>${ev.date}（第 ${ev.day} 天）${ev.t}</strong>：${ev.d}`;
        if (elSiegeHud) {
          elSiegeHud.innerHTML =
            `<div class="st-hud-title">圍城第 <span class="num">${Math.round(siegeDay)}</span> / 286 天</div>` +
            `<div class="st-hud-sub">${ev.s}</div>` +
            `<div class="c5a-army-row"><b>鄭軍人數兩說（教學寫：一萬多到兩萬多人）</b></div>` +
            `<div class="c5a-army-row">周婉窈《少年臺灣史》：10,000 大軍<div class="c5a-army-bar"><i style="width:40%;background:#0072B2"></i></div></div>` +
            `<div class="c5a-army-row">英文維基引 Clodfelter：約 25,000（兵 1.2 萬＋水手 1.3 萬）<div class="c5a-army-bar"><i style="width:48%;background:#0072B2"></i><i style="width:52%;background:#56B4E9"></i></div></div>`;
        }
      } else if (elSiegeHud) {
        elSiegeHud.innerHTML =
          `<div class="st-hud-title">1661 年 4 月 30 日領航挑戰</div>` +
          `<div class="st-hud-sub">鄭軍 1–2 萬多人、數百艘船自金門經澎湖抵台江外海。何斌帶來地圖，指出漲潮可走鹿耳門。</div>` +
          `<div class="st-hud-sub" style="margin-top:4px">傳說向媽祖祈禱海水漲高；科學上當天是<strong>農曆初一大潮</strong>。</div>`;
      }
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      const d = waterDepth(hour, moonIdx);
      const day = siegeMode ? true : isDaytime(hour);

      /* 海面底色（隨潮汐深淺與晝夜即時變化！） */
      ctx.fillStyle = day ? (d >= 1.8 ? '#589db8' : '#7cb5c7') : '#162d3c';
      ctx.fillRect(0, 0, W, H);

      /* 動態波紋 */
      ctx.strokeStyle = day ? 'rgba(255,255,255,0.22)' : 'rgba(130,190,220,0.16)';
      ctx.lineWidth = 1.5;
      const waveShift = U4_RM() ? 0 : (animT * 18) % 48;
      for (let wy = 40; wy < H - 60; wy += 44) {
        ctx.beginPath();
        for (let wx = -48; wx < W + 48; wx += 48) {
          ctx.moveTo(wx + waveShift, wy);
          ctx.quadraticCurveTo(wx + waveShift + 12, wy - 5, wx + waveShift + 24, wy);
        }
        ctx.stroke();
      }

      /* 臺灣本島東岸（赤崁、禾寮港） */
      ctx.fillStyle = day ? '#d5dfb8' : '#354a3f';
      ctx.strokeStyle = '#6f8760';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(565), 0);
      ctx.quadraticCurveTo(sx(540), sy(140), sx(585), sy(235));
      ctx.quadraticCurveTo(sx(618), sy(310), sx(570), sy(500));
      ctx.lineTo(W, H); ctx.lineTo(W, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();

      /* 沙洲群（加老灣、北線尾、大員一鯤身、七鯤身） */
      const sandFill = day ? '#e5d4a3' : '#5e5642';
      const sandStroke = '#9f8344';
      const drawBar = (x, y, rx, ry, rot) => {
        ctx.save();
        ctx.translate(sx(x), sy(y));
        ctx.rotate(rot);
        ctx.fillStyle = sandFill; ctx.strokeStyle = sandStroke; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(0, 0, sx(rx), sy(ry), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawBar(172, 60, 46, 19, -0.35);
      drawBar(250, 180, 52, 22, 0.55);
      drawBar(336, 285, 58, 28, 0.35);
      drawBar(372, 424, 34, 52, 0.25);

      /* 水下淺灘群（水深 < 1.8m 時明顯露沙警戒；>= 1.8m 時沉沒呈深青水色） */
      SHOALS.forEach(([x, y]) => {
        const exposed = !siegeMode && d < 1.8;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sx(x), sy(y), sx(18), sy(11), 0.2, 0, Math.PI * 2);
        ctx.fillStyle = exposed ? 'rgba(218, 178, 92, 0.85)' : 'rgba(190, 224, 232, 0.28)';
        ctx.fill();
        if (exposed) {
          ctx.strokeStyle = '#a8361f';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
        }
        ctx.restore();
      });

      /* 大員港道荷蘭戰船與火砲警戒扇形 */
      if (!siegeMode || siegeDay < 278) {
        const zP = [sx(PT.zeelandia[0]), sy(PT.zeelandia[1])];
        ctx.save();
        ctx.fillStyle = 'rgba(201, 59, 34, 0.18)';
        ctx.beginPath();
        ctx.moveTo(zP[0], zP[1]);
        ctx.arc(zP[0], zP[1], sx(82), Math.PI * 0.85, Math.PI * 1.48);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        [PT.dutchShip1, PT.dutchShip2].forEach(([dx, dy]) => {
          ctx.save();
          ctx.translate(sx(dx), sy(dy));
          ctx.fillStyle = NL; ctx.strokeStyle = '#10313b'; ctx.lineWidth = 1.4;
          ctx.fillRect(-10, -4, 20, 8); ctx.strokeRect(-10, -4, 20, 8);
          ctx.restore();
        });
      }

      /* 圍城 285 天專屬即時戰場動畫 */
      if (siegeMode) {
        const zP = [sx(PT.zeelandia[0]), sy(PT.zeelandia[1])];
        const pP = [sx(PT.provintia[0]), sy(PT.provintia[1])];
        const uP = [sx(PT.utrecht[0]), sy(PT.utrecht[1])];
        const qP = [sx(PT.qikunshen[0]), sy(PT.qikunshen[1])];

        /* 鄭軍進入台江航跡 */
        ctx.save();
        ctx.strokeStyle = ZH; ctx.lineWidth = 3; ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.moveTo(sx(80), sy(140));
        ctx.quadraticCurveTo(sx(220), sy(125), sx(PT.heliao[0]), sy(PT.heliao[1]));
        ctx.stroke();
        ctx.restore();

        /* 包圍熱蘭遮城的封鎖弧 */
        if (siegeDay >= 20 && siegeDay < 278) {
          ctx.save();
          ctx.strokeStyle = '#c93b22';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(zP[0], zP[1], sx(55), -Math.PI * 0.4, Math.PI * 0.6);
          ctx.stroke();
          ctx.restore();
        }

        /* 1661/8 荷蘭援軍 10 船 700 人 ＋ 颱風漩渦 */
        if (siegeDay >= 95 && siegeDay <= 215) {
          const rP = [sx(PT.reliefOff[0]), sy(PT.reliefOff[1])];
          ctx.save();
          ctx.translate(rP[0], rP[1]);
          if (siegeDay < 145) {
            /* 旋轉颱風逼退船隊 */
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.lineWidth = 2.5;
            for (let k = 0; k < 3; k++) {
              const ang = (U4_RM() ? 0 : animT * 3) + k * 2.1;
              ctx.beginPath(); ctx.arc(0, 0, 26 + k * 9, ang, ang + 1.4); ctx.stroke();
            }
          }
          ctx.fillStyle = NL;
          ctx.fillRect(-12, -5, 24, 10);
          ctx.font = '700 12px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(siegeDay < 145 ? '援軍 10 船 700 人遇颱風' : '援軍反攻折損百餘人', 0, 24);
          ctx.restore();
        }

        /* 1661/12 德國逃兵指向烏特勒支碉堡 */
        if (siegeDay >= 210 && siegeDay < 271) {
          ctx.save();
          ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(zP[0], zP[1]); ctx.lineTo(uP[0], uP[1]); ctx.stroke();
          ctx.restore();
        }

        /* 1662/1/25 七鯤鯓堆「籧篨（竹簍土牆）」推進攻下烏特勒支碉堡 */
        if (siegeDay >= 250) {
          const walls = clamp(Math.floor((siegeDay - 245) / 5), 1, 6);
          for (let w = 0; w < walls; w++) {
            const t = w / 6;
            const wx = qP[0] + (uP[0] - qP[0]) * t;
            const wy = qP[1] + (uP[1] - qP[1]) * t;
            ctx.fillStyle = '#8b5a2b';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.4;
            ctx.fillRect(wx - 7, wy - 4, 14, 8);
            ctx.strokeRect(wx - 7, wy - 4, 14, 8);
          }
          if (siegeDay >= 271) {
            /* 高處砲火射向熱蘭遮城 */
            ctx.save();
            ctx.strokeStyle = '#c93b22'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(uP[0], uP[1]); ctx.lineTo(zP[0], zP[1]); ctx.stroke();
            ctx.restore();
          }
        }

        /* 1662/2/9 荷蘭船隊離臺 */
        if (siegeDay >= 278) {
          const outT = clamp((siegeDay - 278) / 8, 0, 1);
          const bx = zP[0] - outT * 210;
          const by = zP[1] + outT * 50;
          ctx.fillStyle = NL; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(bx - 12, by); ctx.lineTo(bx + 12, by); ctx.lineTo(bx + 8, by + 8); ctx.lineTo(bx - 8, by + 8); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.font = '700 12px "Noto Sans TC", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
          ctx.fillText('2/9 荷蘭搭船離臺（往巴達維亞）', bx, by - 10);
        }

        /* 普羅民遮城 5/4 後改藍旗 */
        ctx.fillStyle = siegeDay >= 5 ? ZH : NL;
        ctx.beginPath(); ctx.arc(pP[0], pP[1], 11, 0, Math.PI * 2); ctx.fill();
      }

      /* 重要城堡與地標 */
      const label = (txt, x, y, col, align) => {
        ctx.save();
        ctx.font = '700 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = align || 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = day ? 'rgba(255,255,255,0.92)' : 'rgba(15,30,41,0.92)';
        ctx.strokeText(txt, sx(x), sy(y));
        ctx.fillStyle = day ? (col || '#10313b') : '#e9eef2';
        ctx.fillText(txt, sx(x), sy(y));
        ctx.restore();
      };

      /* 熱蘭遮城、烏特勒支碉堡、普羅民遮城、禾寮港 */
      const drawFort = (x, y, col) => {
        ctx.save();
        ctx.translate(sx(x), sy(y));
        ctx.fillStyle = col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };

      drawFort(PT.zeelandia[0], PT.zeelandia[1], siegeMode && siegeDay >= 278 ? ZH : NL);
      drawFort(PT.provintia[0], PT.provintia[1], siegeMode && siegeDay >= 5 ? ZH : NL);
      drawFort(PT.utrecht[0], PT.utrecht[1], siegeMode && siegeDay >= 271 ? ZH : '#8a5600');

      label(siegeMode && siegeDay >= 286 ? '安平鎮（原熱蘭遮城）' : '熱蘭遮城', 336, 252, '#784800');
      label('烏特勒支碉堡', 368, 348, '#784800', 'left');
      label('普羅民遮城（赤崁）', 640, 298, '#10313b');
      label('禾寮港（登陸點）', 596, 224, '#005587');
      label('鹿耳門水道', 204, 106, '#005587');
      label('大員港道（砲火封鎖）', 252, 260, '#a8361f', 'right');
      label('加老灣', 172, 64, '#5f4312');
      label('北線尾', 250, 184, '#5f4312');
      label('七鯤身', 372, 428, '#5f4312');
      label('台江內海', 475, 195, '#0f3644');

      /* 玩家可直接拖曳的鄭成功旗艦（非圍城動畫模式時顯示） */
      if (!siegeMode) {
        const bx = sx(ship.x), by = sy(ship.y);
        ctx.save();
        ctx.translate(bx, by);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = ZH; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(16, 4); ctx.lineTo(11, 13); ctx.lineTo(-11, 13); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = ZH;
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -18); ctx.lineTo(16, -3); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.font = '700 12px "Noto Sans TC", sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeText('拖我進港', 0, 28);
        ctx.fillStyle = '#005587';
        ctx.fillText('拖我進港', 0, 28);
        ctx.restore();
      }

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      if (siegeMode && rate !== 0) {
        siegeDay += dt * 26 * rate;
        if (siegeDay >= 286) { siegeDay = 286; transport.setRate(0); }
        if (siegeDay <= 1) { siegeDay = 1; transport.setRate(0); }
        ribbon.set(siegeDay);
        updateHUD();
      }
      draw();
      return !U4_RM() || (siegeMode && rate !== 0);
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
     5-B 1662 條約談判海港桌 ＋ 掀開 1662→1683 歷史真相（#treaty）
     ========================================================= */
  (function initTreatyStage() {
    const stage = $('#c5bStage');
    if (!stage) return;

    const ITEMS = [
      { id: 't1', art: '第 2 條', to: 'fort', ic: 'fort', name: '熱蘭遮城與外圍小堡壘', why: '荷蘭人投降交出城堡與外圍堡壘給鄭成功。' },
      { id: 't2', art: '第 2 條', to: 'fort', ic: 'warn', name: '城裡大砲與武器彈藥', why: '大砲和剩下的作戰物資都留在熱蘭遮城。' },
      { id: 't3', art: '第 2 條', to: 'fort', ic: 'coin', name: '荷蘭東印度公司的貨物和錢', why: '這是公司的財產，不是個人私物，全部交出。' },
      { id: 't4', art: '第 7 條', to: 'fort', ic: 'scroll', name: '欠公司錢的漢人名單', why: '誰欠公司錢、欠多少，名單交給鄭成功以後去收。' },
      { id: 't5', art: '第 3 條', to: 'ship', ic: 'ship', name: '回巴達維亞路上的米、肉、酒', why: '回巴達維亞（今雅加達）需要的糧食與船上用品，可以帶走。' },
      { id: 't6', art: '第 4 條', to: 'ship', ic: 'hand', name: '官員自己的私人財物', why: '私人物品可帶走，但要先讓鄭成功派的人檢查過。' },
      { id: 't7', art: '第 5 條', to: 'ship', ic: 'coin', name: '28 位議員每人 200 銀幣（20 平民共 1,000）', why: '條約明定 28 位議員每人 200 枚銀幣、20 位平民共 1,000 枚可帶走。' },
      { id: 't8', art: '第 6 條', to: 'ship', ic: 'compass', name: '士兵旗子、鼓與裝子彈的槍', why: '士兵可以舉旗、打鼓、扛槍排隊出城上船，有面子地離開。' },
      { id: 't9', art: '第 8 條', to: 'ship', ic: 'book', name: '公司的檔案文件', why: '公司的紀錄和檔案可以全部帶回巴達維亞。' }
    ];

    const placed = {};
    const zFort = $('#c5bFort');
    const zShip = $('#c5bShip');
    const zFortList = $('#c5bFortList');
    const zShipList = $('#c5bShipList');
    const desk = $('#c5bDesk');
    const toast = $('#c5bToast');
    const truth = $('#c5bTruth');
    const peelBar = $('#c5bPeel');
    const peelBtn = $('#c5bPeelBtn');
    const lanterns = $('#c5bLanterns');

    /* 270 盞燈熄滅剩 3 盞（普羅民遮城 270 多名俘虜僅 3 人活下來） */
    if (lanterns) {
      lanterns.innerHTML = Array.from({ length: 90 }, (_, i) => `<i${i < 1 ? ' class="alive"' : ''}></i>`).join('') +
        `<span style="font-size:12px;color:#f2c14e;margin-left:6px">每 3 人 1 點：270+ 人 → 僅 3 人生還</span>`;
    }

    function renderDesk() {
      const rem = ITEMS.filter(it => !placed[it.id]);
      if (desk) {
        desk.innerHTML =
          `<div class="c5b-desk-title">1662/2/1 條約 18 條（剩 ${rem.length} 項）</div>` +
          (rem.length
            ? rem.map(it => `<button type="button" class="c5b-token" data-id="${it.id}">${U4Stage.icon(it.ic, 16)}<span>${it.name}</span></button>`).join('')
            : `<p style="font-size:13px;color:#0b5a42;font-weight:700;text-align:center;padding:8px 0">9 項條約已全部敲定！現在向左拖動右邊的金色「掀開真相」拉把，看看後來發生了什麼事。</p>`) +
          `<div class="c5b-empty-chair"><b>缺席的椅子：原住民族村社</b><br>這份條約由鄭成功與荷蘭人兩邊談成，住在這裡的村社沒有參加。</div>`;
      }
      const fortItems = ITEMS.filter(it => placed[it.id] === 'fort');
      const shipItems = ITEMS.filter(it => placed[it.id] === 'ship');
      if (zFortList) {
        zFortList.innerHTML = fortItems.map(it => `<span class="c5b-placed-chip">${U4Stage.icon(it.ic, 15)}<span>${it.name}</span><small>${it.art}</small></span>`).join('');
      }
      if (zShipList) {
        zShipList.innerHTML = shipItems.map(it => `<span class="c5b-placed-chip">${U4Stage.icon(it.ic, 15)}<span>${it.name}</span><small>${it.art}</small></span>`).join('');
      }
    }

    function tryPlace(id, target) {
      const it = ITEMS.find(x => x.id === id);
      if (!it) return;
      if (it.to === target) {
        placed[id] = target;
        if (toast) toast.innerHTML = `<strong>${it.art} 敲定！</strong>${it.why}`;
        renderDesk();
      } else {
        if (toast) {
          toast.innerHTML = `<strong>談判桌彈回！</strong>「${it.name}」照 1662 年條約${it.art}，其實是${it.to === 'fort' ? '留在熱蘭遮城交給鄭成功' : '搬上帆船讓荷蘭人帶走'}：${it.why}`;
        }
      }
    }

    /* 實體拖曳條約籌碼到左邊城堡或右邊帆船（亦支援鍵盤點擊快速分配） */
    let dragEl = null, dragId = null, startX = 0, startY = 0, moved = false;

    if (desk) {
      desk.addEventListener('pointerdown', e => {
        const tok = e.target.closest('.c5b-token');
        if (!tok) return;
        dragId = tok.dataset.id;
        startX = e.clientX; startY = e.clientY; moved = false;
        dragEl = tok.cloneNode(true);
        dragEl.classList.add('st-dragging');
        dragEl.style.left = (e.clientX - 110) + 'px';
        dragEl.style.top = (e.clientY - 22) + 'px';
        document.body.appendChild(dragEl);
        if (desk.setPointerCapture) desk.setPointerCapture(e.pointerId);
      });

      desk.addEventListener('pointermove', e => {
        if (!dragEl) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) moved = true;
        dragEl.style.left = (e.clientX - 110) + 'px';
        dragEl.style.top = (e.clientY - 22) + 'px';
        const rF = zFort.getBoundingClientRect(), rS = zShip.getBoundingClientRect();
        zFort.classList.toggle('st-over', e.clientX >= rF.left && e.clientX <= rF.right && e.clientY >= rF.top && e.clientY <= rF.bottom);
        zShip.classList.toggle('st-over', e.clientX >= rS.left && e.clientX <= rS.right && e.clientY >= rS.top && e.clientY <= rS.bottom);
      });

      const dropToken = e => {
        if (!dragEl) return;
        const rF = zFort.getBoundingClientRect(), rS = zShip.getBoundingClientRect();
        const onF = e.clientX >= rF.left && e.clientX <= rF.right && e.clientY >= rF.top && e.clientY <= rF.bottom;
        const onS = e.clientX >= rS.left && e.clientX <= rS.right && e.clientY >= rS.top && e.clientY <= rS.bottom;
        dragEl.remove();
        dragEl = null;
        zFort.classList.remove('st-over');
        zShip.classList.remove('st-over');
        if (onF) tryPlace(dragId, 'fort');
        else if (onS) tryPlace(dragId, 'ship');
        else if (!moved) {
          /* 點擊或鍵盤觸發直接展示其歸屬，兼顧無障礙操作 */
          const it = ITEMS.find(x => x.id === dragId);
          if (it) tryPlace(dragId, it.to);
        }
        dragId = null;
      };
      desk.addEventListener('pointerup', dropToken);
      desk.addEventListener('pointercancel', dropToken);
      desk.addEventListener('keydown', e => {
        const tok = e.target.closest('.c5b-token');
        if (!tok) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); tryPlace(tok.dataset.id, 'fort'); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); tryPlace(tok.dataset.id, 'ship'); }
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const it = ITEMS.find(x => x.id === tok.dataset.id);
          if (it) tryPlace(it.id, it.to);
        }
      });
    }

    /* 物理掀開「1662 → 1683 歷史真相」簾幕（0% = 隱藏真相，100% = 全開真相） */
    let peelPct = 0; // 0..100 (right-to-left reveal)
    let peeling = false;

    function setPeel(pct) {
      peelPct = clamp(pct, 0, 100);
      const leftEdge = 100 - peelPct;
      if (truth) {
        truth.style.clipPath = `inset(0 0 0 ${leftEdge.toFixed(1)}%)`;
        truth.classList.toggle('st-open', peelPct > 25);
      }
      if (peelBar) {
        peelBar.style.left = clamp(leftEdge, 4, 96).toFixed(1) + '%';
        peelBar.setAttribute('aria-valuenow', String(Math.round(peelPct)));
      }
      if (peelBtn) {
        peelBtn.innerHTML = U4Stage.icon('scroll', 16) + `<span>${peelPct > 50 ? '回到 1662 談判桌' : '掀開 20 年後真相'}</span>`;
      }
    }

    if (peelBar) {
      peelBar.addEventListener('pointerdown', e => {
        peeling = true;
        if (peelBar.setPointerCapture) peelBar.setPointerCapture(e.pointerId);
      });
      peelBar.addEventListener('pointermove', e => {
        if (!peeling) return;
        const r = stage.getBoundingClientRect();
        const xPct = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
        setPeel(100 - xPct);
      });
      const stopPeel = () => { peeling = false; };
      peelBar.addEventListener('pointerup', stopPeel);
      peelBar.addEventListener('pointercancel', stopPeel);
      peelBar.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); setPeel(peelPct + 20); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); setPeel(peelPct - 20); }
      });
    }

    if (peelBtn) {
      peelBtn.addEventListener('click', () => setPeel(peelPct > 50 ? 0 : 100));
    }

    renderDesk();
    setPeel(0);
  })();
})();
