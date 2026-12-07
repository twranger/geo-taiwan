/* 第四單元第四章（v3.1）：貿易怎麼改變臺灣？
   4-1（#deerskin）：一船一船的鹿皮去哪裡了？（1636–1659 臺灣村社 → 大員 → 日本動態流向＋24 年核對表）
   4-2（#sugar-kuo）：從蔗糖帳本到 1652 郭懷一事件（1636–1659 蔗糖帳本長條 × 臺南平原事件同步）
   出處：吳聰敏（2016、2023）；永積洋子（1999）；中村孝志（1997）；周婉窈《少年臺灣史》第二篇 2；
   李文成《上癮臺灣史》02；維基百科〈郭懷一事件〉；課本 p.96、99。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined' || typeof d3 === 'undefined') return;

  /* =========================================================
     4-1 一船一船的鹿皮去哪裡了？（#deerskin）
     ========================================================= */
  (function initDeerskinFlow() {
    const stage = $('#c4dStage');
    const cv = $('#c4dCv');
    if (!stage || !cv || typeof LANDS === 'undefined') return;

    const ctx = cv.getContext('2d');

    /* 1636–1659 荷蘭人運往日本的鹿皮張數（吳聰敏 2016 第 407 頁附錄表，24 年核對表） */
    const RECORD = [
      [1636, 71700], [1637, 151980], [1638, 143765], [1639, 15180],
      [1640, 88901], [1641, 20760], [1642, 62972], [1643, 38384],
      [1644, 51221], [1645, 35420], [1646, 55409], [1647, 54745],
      [1648, 64867], [1649, 83474], [1650, 84923], [1651, 99291],
      [1652, 56700], [1653, 32120], [1654, 113384], [1655, 73022],
      [1656, 59762], [1657, 105791], [1658, 134280], [1659, 69890]
    ];
    const MAX_N = 151980;
    const MIN_N = 15180;

    const PT = {
      village: [120.52, 23.52], // 臺灣西部平原村社
      tayouan: [120.16, 23.00], // 大員（今臺南安平）
      nagasaki: [129.87, 32.75] // 日本長崎
    };

    let W = 0, H = 0, DPR = 1;
    let proj = null;
    let idx = 1; // 預設停在 1637（最多的一年 151,980 張），一眼看見粗大流向
    let playing = false;
    let playAcc = 0;
    let animT = 0;

    const elYearPill = $('#c4dYear');
    const elPlay = $('#c4dPlay');
    const elBars = $('#c4dBars');
    const elCard = $('#c4dCard');
    const elCue = $('#c4dCue');

    function yearNote(y, n) {
      if (y === 1637) return '24 年紀錄裡<strong>最多的一年</strong>，超過 15 萬張鹿皮從大員運往日本。';
      if (y === 1638) return '連續兩年出口 14 萬到 15 萬張鹿皮，達到荷蘭時期高峰。';
      if (y === 1639) return '24 年裡<strong>最少的一年</strong>，只有 15,180 張。為什麼差這麼多？帳本沒寫原因，你可以猜猜看！';
      if (y === 1644) return '這一年開始實施<strong>「贌社」</strong>：漢人社商出「贌金」標下村社一年交易權，收購的鹿皮一定要賣給大員的公司。';
      if (y === 1648) return '村社抱怨社商賣的東西太貴，荷蘭東印度公司從這一年開始規定交換的價錢。';
      if (y >= 1657 && y <= 1658) return '1650 年代後期出口再度衝破 10 萬張（1658 年達 134,280 張）。';
      return '這些數字來自當時做生意的紀錄：記下運走多少、賣了多少；但獵人家裡還剩多少鹿，紀錄上沒有。';
    }

    function buildBars() {
      if (!elBars) return;
      elBars.innerHTML = RECORD.map(([y, n], i) => {
        const h = Math.max(8, Math.round((n / MAX_N) * 56));
        const isExt = n === MAX_N || n === MIN_N;
        return `<button type="button" class="c4-bcol${isExt ? ' hi' : ''}${i === idx ? ' sel' : ''}" data-i="${i}" aria-label="${y} 年運往日本 ${n.toLocaleString()} 張鹿皮">` +
          `${y === 1637 || y === 1639 || y === 1644 ? '<span class="c4-bdot" aria-hidden="true"></span>' : ''}` +
          `<span class="c4-bfill" style="height:${h}px"></span>` +
        `</button>`;
      }).join('');

      const pick = e => {
        const r = elBars.getBoundingClientRect();
        if (!r.width) return;
        const t = clamp((e.clientX - r.left) / r.width, 0, 0.9999);
        const ni = Math.floor(t * RECORD.length);
        setPlaying(false);
        if (elCue) elCue.classList.add('st-gone');
        selectYear(ni);
      };

      let dragging = false;
      elBars.addEventListener('pointerdown', e => {
        dragging = true;
        if (elBars.setPointerCapture) elBars.setPointerCapture(e.pointerId);
        pick(e);
      });
      elBars.addEventListener('pointermove', e => {
        if (dragging) pick(e);
      });
      const stop = () => { dragging = false; };
      elBars.addEventListener('pointerup', stop);
      elBars.addEventListener('pointercancel', stop);
      elBars.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); setPlaying(false); selectYear(idx + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); setPlaying(false); selectYear(idx - 1); }
      });
    }

    function setPlaying(on) {
      playing = on;
      playAcc = 0;
      if (elPlay) {
        elPlay.setAttribute('aria-pressed', String(playing));
        elPlay.innerHTML = (playing ? U4Stage.icon('pause', 16) : U4Stage.icon('play', 16)) +
          `<span>${playing ? '暫停' : '播放 1636–1659'}</span>`;
      }
      if (playing && idx >= RECORD.length - 1) selectYear(0);
      if (playing || !U4_RM()) loop.start();
      else loop.stop();
    }

    if (elPlay) {
      elPlay.addEventListener('click', () => {
        if (elCue) elCue.classList.add('st-gone');
        setPlaying(!playing);
      });
    }

    function selectYear(i) {
      idx = clamp(i, 0, RECORD.length - 1);
      const [y, n] = RECORD[idx];
      if (elYearPill) elYearPill.textContent = `${y} 年`;
      if (elBars) {
        elBars.querySelectorAll('.c4-bcol').forEach((b, k) => b.classList.toggle('sel', k === idx));
      }
      if (elCard) {
        const badge = n === MAX_N ? '24 年最多' : (n === MIN_N ? '24 年最少' : (y >= 1644 ? '贌社時期' : '史料紀錄・不能改'));
        elCard.innerHTML =
          `<div class="st-block">` +
            `<div class="c4d-kpi">` +
              `<span class="c4d-num">${y} 年 · ${n.toLocaleString()}<small>張鹿皮</small></span>` +
              `<span class="st-chip st-chip-real">${badge}</span>` +
            `</div>` +
            `<p style="margin-top:6px;font-size:14px;line-height:1.6">${yearNote(y, n)}</p>` +
          `</div>` +
          `<div class="st-block">` +
            `<div class="st-hud-title">鹿皮怎麼流到日本？</div>` +
            `<ol class="c4d-flow-steps">` +
              `<li><span class="c4d-dot" style="background:${NA}">1</span><span><b>臺灣村社（原住民獵人）</b>：到平原打鹿、剝皮曬乾，換取布、鐵鍋、鹽。打得越多，以後的鹿就越少。</span></li>` +
              `<li><span class="c4d-dot" style="background:${NL}">2</span><span><b>大員（漢人社商 → 荷蘭公司）</b>：${y >= 1644 ? '1644 年起社商交「贌金」取得村社一年交易權，鹿皮一定要照公司公布價賣給大員。' : '鹿皮集中到大員（今臺南安平）荷蘭東印度公司商館裝船。'}</span></li>` +
              `<li><span class="c4d-dot" style="background:${ZH}">3</span><span><b>日本買家（長崎）</b>：荷蘭商船把一船船鹿皮運往日本賣出。<span style="color:var(--muted)">（日本人買這麼多鹿皮做什麼用？目前還沒找到可引用的出處，先不寫。）</span></span></li>` +
            `</ol>` +
          `</div>`;
      }
      draw();
    }

    function quadPt(p0, cp, p1, t) {
      const mt = 1 - t;
      return [
        mt * mt * p0[0] + 2 * mt * t * cp[0] + t * t * p1[0],
        mt * mt * p0[1] + 2 * mt * t * cp[1] + t * t * p1[1]
      ];
    }

    function quadAngle(p0, cp, p1, t) {
      const dx = 2 * (1 - t) * (cp[0] - p0[0]) + 2 * t * (p1[0] - cp[0]);
      const dy = 2 * (1 - t) * (cp[1] - p0[1]) + 2 * t * (p1[1] - cp[1]);
      return Math.atan2(dy, dx);
    }

    function drawCargoShip(x, y, ang, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.scale(scale, scale);
      /* 船身 */
      ctx.fillStyle = '#784800';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(12, 0);
      ctx.lineTo(8, 6);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      /* 船上堆疊的鹿皮包 */
      ctx.fillStyle = '#E69F00';
      ctx.fillRect(-6, -4, 10, 4);
      /* 飽滿白帆 */
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#10313b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(1, -12);
      ctx.lineTo(9, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      /* 海洋背景 */
      const grad = ctx.createRadialGradient(W * 0.48, H * 0.52, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#d5eaf0');
      grad.addColorStop(1, '#a0c7d6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = d3.geoMercator().fitExtent([[28, 28], [W - 28, H - 28]], {
        type: 'MultiPoint',
        coordinates: [[117.6, 21.3], [132.4, 34.2]]
      });
      const pathGen = d3.geoPath(proj, ctx);

      /* 東亞陸地（突出臺灣） */
      LANDS.ea.forEach(feat => {
        const isTW = isTaiwanFeat(feat);
        ctx.beginPath();
        pathGen(feat);
        ctx.fillStyle = isTW ? '#e8dbb5' : '#d6e0c6';
        ctx.fill();
        ctx.strokeStyle = isTW ? '#8f6218' : '#738b6a';
        ctx.lineWidth = isTW ? 2 : 1;
        ctx.stroke();
      });

      /* 輔助地區標註 */
      ctx.font = '600 13px "Noto Sans TC", sans-serif';
      ctx.fillStyle = 'rgba(16, 49, 59, 0.58)';
      ctx.textAlign = 'center';
      [['中國大陸', 117.6, 27.6], ['東海', 124.5, 29.8], ['太平洋', 128.2, 24.4]].forEach(([t, lo, la]) => {
        const q = proj([lo, la]);
        if (q) ctx.fillText(t, q[0], q[1]);
      });

      const [y, n] = RECORD[idx];
      const frac = n / MAX_N; // ~0.10 .. 1.00
      const pV = proj(PT.village);
      const pT = proj(PT.tayouan);
      const pN = proj(PT.nagasaki);
      const cpSea = [(pT[0] + pN[0]) * 0.5 + 36, (pT[1] + pN[1]) * 0.5 + 14];

      /* 1) 臺灣村社 → 大員 內陸收購流向（粗細隨數量變） */
      const innerW = 3 + frac * 11;
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 158, 115, 0.55)';
      ctx.lineWidth = innerW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pV[0], pV[1]);
      ctx.lineTo(pT[0], pT[1]);
      ctx.stroke();
      ctx.restore();

      /* 2) 大員 → 日本長崎 海上鹿皮主航道（粗細依當年張數直接縮放！） */
      const seaW = 4 + frac * 22;
      ctx.save();
      ctx.strokeStyle = 'rgba(230, 159, 0, 0.34)';
      ctx.lineWidth = seaW + 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pT[0], pT[1]);
      ctx.quadraticCurveTo(cpSea[0], cpSea[1], pN[0], pN[1]);
      ctx.stroke();

      ctx.strokeStyle = n === MAX_N ? '#c93b22' : '#d18200';
      ctx.lineWidth = seaW;
      ctx.beginPath();
      ctx.moveTo(pT[0], pT[1]);
      ctx.quadraticCurveTo(cpSea[0], cpSea[1], pN[0], pN[1]);
      ctx.stroke();

      /* 流動方向虛線光紋（有動感，尊重 reduced-motion） */
      ctx.strokeStyle = 'rgba(255, 252, 235, 0.85)';
      ctx.lineWidth = Math.max(2, seaW * 0.22);
      ctx.setLineDash([12, 14]);
      ctx.lineDashOffset = U4_RM() ? 0 : -(animT * 52);
      ctx.beginPath();
      ctx.moveTo(pT[0], pT[1]);
      ctx.quadraticCurveTo(cpSea[0], cpSea[1], pN[0], pN[1]);
      ctx.stroke();
      ctx.restore();

      /* 3) 依數量多寡啟航的鹿皮商船（1～6 艘） */
      const shipCount = clamp(Math.round(n / 25000), 1, 6);
      const shipScale = 0.85 + frac * 0.38;
      for (let k = 0; k < shipCount; k++) {
        const baseT = (k + 0.5) / shipCount;
        const t = U4_RM() ? baseT : (baseT + animT * 0.14) % 1;
        const sp = quadPt(pT, cpSea, pN, t);
        const ang = quadAngle(pT, cpSea, pN, t);
        drawCargoShip(sp[0], sp[1], ang, shipScale);
      }

      /* 海面中央清晰數字標記 */
      const mid = quadPt(pT, cpSea, pN, 0.52);
      ctx.save();
      ctx.font = '700 14px "IBM Plex Mono", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      const cap = `${n.toLocaleString()} 張鹿皮`;
      const tw = ctx.measureText(cap).width;
      const bx = clamp(mid[0] + 18, 12, W - tw - 28);
      const by = clamp(mid[1] + 22, 34, H - 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = n === MAX_N ? '#c93b22' : '#8f6218';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx - 8, by - 16, tw + 16, 24, 12);
      else ctx.rect(bx - 8, by - 16, tw + 16, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = n === MAX_N ? '#a82a14' : '#10313b';
      ctx.fillText(cap, bx, by);
      ctx.restore();

      /* 三大站點標記 */
      const drawNode = (pt, col, title, sub, align, ox, oy, diamond) => {
        ctx.save();
        ctx.translate(pt[0], pt[1]);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (diamond) {
          ctx.moveTo(0, -9); ctx.lineTo(9, 0); ctx.lineTo(0, 9); ctx.lineTo(-9, 0); ctx.closePath();
        } else {
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
        }
        ctx.fill(); ctx.stroke();

        ctx.font = '700 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = align;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
        ctx.strokeText(title, ox, oy);
        ctx.fillStyle = '#10313b';
        ctx.fillText(title, ox, oy);
        if (sub) {
          ctx.font = '600 12px "Noto Sans TC", sans-serif';
          ctx.strokeText(sub, ox, oy + 16);
          ctx.fillStyle = '#47616a';
          ctx.fillText(sub, ox, oy + 16);
        }
        ctx.restore();
      };

      drawNode(pV, NA, '1. 臺灣村社', '原住民獵人打鹿', 'left', 13, -6, false);
      drawNode(pT, NL, '2. 大員（荷蘭商館）', y >= 1644 ? '社商贌社・裝船' : '收購・裝船', 'right', -13, 12, true);
      drawNode(pN, ZH, '3. 日本（長崎）', '買家收貨', 'right', -13, -4, false);

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      if (playing) {
        playAcc += dt;
        if (playAcc >= 0.95) {
          playAcc = 0;
          if (idx < RECORD.length - 1) selectYear(idx + 1);
          else setPlaying(false);
        }
      }
      draw();
      return !U4_RM() || playing;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
    });

    buildBars();
    selectYear(idx);
    if (!U4_RM()) loop.start();
  })();

  /* =========================================================
     4-2 從蔗糖帳本到 1652 郭懷一事件（#sugar-kuo）
     ========================================================= */
  (function initSugarKuoStage() {
    const stage = $('#c4sStage');
    const cv = $('#c4sCv');
    if (!stage || !cv || typeof RELIEF === 'undefined') return;

    const ctx = cv.getContext('2d');
    const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

    /* 1636–1659 荷蘭帳本真實蔗糖產量（擔，1 擔 ≈ 60 公斤；null＝史料無紀錄，絕不補填） */
    const SUGAR = [
      [1636, 3000], [1637, null], [1638, null], [1639, null], [1640, 5000],
      [1641, null], [1642, 2500], [1643, 3014], [1644, 15000], [1645, null],
      [1646, 8000], [1647, 9000], [1648, 5300], [1649, 12000], [1650, 35000],
      [1651, 8000], [1652, 9500], [1653, 18000], [1654, 4500], [1655, 26000],
      [1656, 22000], [1657, 1900], [1658, 17500], [1659, 15000]
    ];
    const MAX_S = 35000;

    const CROP = [120.06, 120.38, 22.92, 23.13];
    const PT = {
      tayouan: [120.1603, 23.0016],   // 大員・熱蘭遮城
      chikan: [120.205, 22.996],      // 赤崁街
      provintia: [120.2025, 23.001],  // 1653 普羅民遮城（今赤崁樓）
      youcun: [120.258, 23.035],      // 油村（今永康）
      xingang: [120.296, 23.070],     // 新港社
      fields: [120.258, 22.982],      // 赤崁周邊甘蔗與稻田
      seaOut: [120.082, 23.028]       // 外海糖船航向
    };

    const HAN_UNITS = Array.from({ length: 20 }, (_, i) => ({
      i, rebel: i < 5, lost: i < 4
    }));

    let W = 0, H = 0, DPR = 1;
    let proj = null;
    let idx = 14; // 預設從 1650 年（最高峰 35,000 擔）開始，直接銜接 1651→1652→1653 因果！
    let playing = false;
    let playAcc = 0;
    let animT = 0;

    const elYearPill = $('#c4sYear');
    const elPlay = $('#c4sPlay');
    const elBars = $('#c4sBars');
    const elCard = $('#c4sCard');
    const elCue = $('#c4sCue');
    const jumpBtns = $$('#c4sJumps button');

    function causalStage(y) {
      if (y === 1650) return 0;
      if (y === 1651) return 1;
      if (y === 1652) return 2;
      if (y >= 1653) return 3;
      return -1;
    }

    function storyFor(y, v) {
      if (y === 1650) {
        return '<strong>1650 年：蔗糖產量最高峰（35,000 擔，逾 2,100 公噸）</strong>。荷蘭東印度公司招來約 20,000 名漢人在赤崁與高雄一帶種甘蔗、稻米，糖運往日本長崎與更遠的波斯（今伊朗，賣到波斯更賺錢）。';
      }
      if (y === 1651) {
        return '<strong>1651 年：蔗糖暴跌到 8,000 擔！</strong>甘蔗田突然少了很多，許多農夫和工人沒工作。公司仍向漢人收「人頭稅」，士兵檢查稅單時常拿家當、半夜闖屋；荷蘭巡查官員自己也記下漢人很貧窮，借錢每月利息高達 10–12%。';
      }
      if (y === 1652) {
        return '<strong>1652 年 9 月 7 日：郭懷一事件爆發！</strong>油村（今永康）郭懷一帶領約 5,000 名漢人（約 1/4）拿鐮刀、竹矛反抗。荷蘭人從熱蘭遮城派火槍隊渡海增援，又找來近 1,000 名原住民（每殺 1 人獎 1 塊粗棉布，郭懷一被新港社人殺死），前後約 4,000 名漢人（約 1/5）被殺或餓死。';
      }
      if (y === 1653) {
        return '<strong>1653 年：改稅與築普羅民遮城</strong>。事件後公司取消人頭稅、改收固定金額的稅，並在赤崁街北邊蓋起「普羅民遮城（今赤崁樓）」用來防衛和管理漢人。外來統治者人很少，常利用一群在地人去打另一群在地人。';
      }
      if (y === 1655) {
        return '<strong>1655 年：產量回升（26,000 擔，第二高峰）</strong>。郭懷一事件與改稅築城後，赤崁周邊蔗糖生產再度回升，但產量仍隨年份劇烈起伏。';
      }
      if (v === null) {
        return `<strong>${y} 年：史料沒有留下蔗糖數字</strong>。歷史帳本缺漏的年份不能自行補填，只能誠實留白。`;
      }
      return `<strong>${y} 年：帳本記下 ${v.toLocaleString()} 擔蔗糖</strong>。${y < 1650 ? '荷蘭東印度公司從福建招來漢人開墾種蔗，1640 年代起產量漸增；往後點「1650 最高」看事件怎麼一路爆發。' : '普羅民遮城完工後，荷蘭人持續在赤崁收稅、管理漢人並外銷蔗糖。'}`;
    }

    function buildBars() {
      if (!elBars) return;
      elBars.innerHTML = SUGAR.map(([y, v], i) => {
        const h = v === null ? 14 : Math.max(8, Math.round((v / MAX_S) * 56));
        const isKey = y >= 1650 && y <= 1653;
        return `<button type="button" class="c4-bcol${v === null ? ' miss' : ''}${isKey ? ' hi' : ''}${i === idx ? ' sel' : ''}" data-i="${i}" aria-label="${y} 年蔗糖產量 ${v === null ? '史料無紀錄' : v.toLocaleString() + ' 擔'}">` +
          `${isKey ? '<span class="c4-bdot" aria-hidden="true"></span>' : ''}` +
          `<span class="c4-bfill" style="height:${h}px"></span>` +
        `</button>`;
      }).join('');

      const pick = e => {
        const r = elBars.getBoundingClientRect();
        if (!r.width) return;
        const t = clamp((e.clientX - r.left) / r.width, 0, 0.9999);
        const ni = Math.floor(t * SUGAR.length);
        setPlaying(false);
        if (elCue) elCue.classList.add('st-gone');
        selectYear(ni);
      };

      let dragging = false;
      elBars.addEventListener('pointerdown', e => {
        dragging = true;
        if (elBars.setPointerCapture) elBars.setPointerCapture(e.pointerId);
        pick(e);
      });
      elBars.addEventListener('pointermove', e => {
        if (dragging) pick(e);
      });
      const stop = () => { dragging = false; };
      elBars.addEventListener('pointerup', stop);
      elBars.addEventListener('pointercancel', stop);
      elBars.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); setPlaying(false); selectYear(idx + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); setPlaying(false); selectYear(idx - 1); }
      });
    }

    function setPlaying(on) {
      playing = on;
      playAcc = 0;
      if (elPlay) {
        elPlay.setAttribute('aria-pressed', String(playing));
        elPlay.innerHTML = (playing ? U4Stage.icon('pause', 16) : U4Stage.icon('play', 16)) +
          `<span>${playing ? '暫停' : '播放因果'}</span>`;
      }
      if (playing && idx >= SUGAR.length - 1) selectYear(14); // 從 1650 開始播因果
      if (playing || !U4_RM()) loop.start();
      else loop.stop();
    }

    if (elPlay) {
      elPlay.addEventListener('click', () => {
        if (elCue) elCue.classList.add('st-gone');
        if (!playing && idx < 13) selectYear(14); // 若在更早年份按播放，從 1650 起播最清楚
        setPlaying(!playing);
      });
    }

    jumpBtns.forEach(b => {
      b.addEventListener('click', () => {
        const targetY = +b.dataset.y;
        const ti = SUGAR.findIndex(([y]) => y === targetY);
        if (ti >= 0) {
          setPlaying(false);
          if (elCue) elCue.classList.add('st-gone');
          selectYear(ti);
        }
      });
    });

    function selectYear(i) {
      idx = clamp(i, 0, SUGAR.length - 1);
      const [y, v] = SUGAR[idx];
      if (elYearPill) elYearPill.textContent = `${y} 年`;
      if (elBars) {
        elBars.querySelectorAll('.c4-bcol').forEach((b, k) => b.classList.toggle('sel', k === idx));
      }
      jumpBtns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.y === y)));

      const cs = causalStage(y);
      if (elCard) {
        const tons = v !== null ? Math.round((v * 60) / 1000) : null;
        const ships = v !== null ? Math.max(1, Math.round(v / 3000)) : 0;
        const kpi = v === null
          ? `<span class="c4d-num">${y} 年 · 無紀錄</span><span class="st-chip st-chip-sim">虛線留白</span>`
          : `<span class="c4d-num">${y} 年 · ${v.toLocaleString()}<small>擔（約 ${tons.toLocaleString()} 噸）</small></span>` +
            `<span class="st-chip st-chip-real">約 ${ships} 艘船示意</span>`;

        const showKuoGrid = y >= 1651 && y <= 1653;
        const gridHtml = showKuoGrid
          ? `<div class="st-block">` +
              `<div class="st-hud-title">當時約 20,000 名漢人（每格 ≈ 1,000 人示意）</div>` +
              `<div class="c4s-kuo-grid" aria-label="20000 名漢人比例方格">${HAN_UNITS.map(u => {
                const cls = y >= 1652 && u.lost ? 'lost' : (y >= 1652 && u.rebel ? 'rebel' : '');
                return `<i class="${cls}"></i>`;
              }).join('')}</div>` +
              `<div class="c4s-kuo-leg">` +
                `<span><em style="background:var(--c-es-fill)"></em>1652 起事約 5,000 人（1/4）</span>` +
                `<span><em style="background:var(--typhoon)"></em>被殺或餓死約 4,000 人（1/5）</span>` +
              `</div>` +
            `</div>`
          : '';

        elCard.innerHTML =
          `<div class="c4s-chain" role="group" aria-label="蔗糖帳本到郭懷一事件四步驟">` +
            `<button type="button" class="c4s-step" data-cy="1650" aria-pressed="${cs === 0}"><small>1650</small>帳本最高</button>` +
            `<button type="button" class="c4s-step" data-cy="1651" aria-pressed="${cs === 1}"><small>1651</small>暴跌・苛稅</button>` +
            `<button type="button" class="c4s-step" data-cy="1652" aria-pressed="${cs === 2}"><small>1652</small>郭懷一起事</button>` +
            `<button type="button" class="c4s-step" data-cy="1653" aria-pressed="${cs === 3}"><small>1653</small>築普羅民遮</button>` +
          `</div>` +
          `<div class="st-block">` +
            `<div class="c4d-kpi">${kpi}</div>` +
            `<p style="margin-top:6px;font-size:14px;line-height:1.6">${storyFor(y, v)}</p>` +
          `</div>` +
          gridHtml;

        elCard.querySelectorAll('[data-cy]').forEach(btn => {
          btn.addEventListener('click', () => {
            const ti = SUGAR.findIndex(([yr]) => yr === +btn.dataset.cy);
            if (ti >= 0) { setPlaying(false); selectYear(ti); }
          });
        });
      }
      draw();
    }

    function drawArrow(a, b, col, dashed) {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[0] - 11 * Math.cos(ang - 0.4), b[1] - 11 * Math.sin(ang - 0.4));
      ctx.lineTo(b[0] - 11 * Math.cos(ang + 0.4), b[1] - 11 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, '#b2d4e0');
      grad.addColorStop(0.42, '#d1e6ed');
      grad.addColorStop(1, '#d3e2cf');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = U4Stage.makeReliefProjector(RELIEF.tw, CROP, W, H, 0.03);
      if (twImg.complete && twImg.naturalWidth) {
        const ir = proj.imgRect();
        ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
      }

      const [y, v] = SUGAR[idx];
      const frac = v === null ? 0.2 : clamp(v / MAX_S, 0.12, 1);

      const pTY = proj.P(...PT.tayouan);
      const pCK = proj.P(...PT.chikan);
      const pPR = proj.P(...PT.provintia);
      const pYC = proj.P(...PT.youcun);
      const pXG = proj.P(...PT.xingang);
      const pFD = proj.P(...PT.fields);
      const pSO = proj.P(...PT.seaOut);

      /* 赤崁周邊甘蔗與稻田（面積與色澤隨帳本產量即時伸縮！） */
      const rx = 28 + frac * 48;
      const ry = 18 + frac * 24;
      const isCrash = y === 1651 || y === 1652;
      ctx.save();
      ctx.fillStyle = v === null
        ? 'rgba(130, 145, 140, 0.25)'
        : (isCrash ? 'rgba(196, 128, 42, 0.36)' : `rgba(88, 160, 62, ${(0.22 + frac * 0.36).toFixed(2)})`);
      ctx.strokeStyle = isCrash ? '#a85a12' : '#4a8532';
      ctx.lineWidth = 2;
      if (v === null) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(pFD[0], pFD[1], rx, ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      const fLbl = v === null ? '甘蔗田（此年無紀錄）' : (y === 1650 ? '1650 甘蔗大豐收（35,000 擔）' : (y === 1651 ? '1651 甘蔗田暴跌（8,000 擔）' : (y === 1652 ? '田少失業＋重稅苛擾' : `赤崁甘蔗田（${v.toLocaleString()} 擔）`)));
      ctx.strokeText(fLbl, pFD[0], pFD[1] + 4);
      ctx.fillStyle = isCrash ? '#8a3c00' : '#265219';
      ctx.fillText(fLbl, pFD[0], pFD[1] + 4);
      ctx.restore();

      /* 外銷糖船（從大員往外海，船數反映當年產量） */
      if (v !== null) {
        const nShips = clamp(Math.round(v / 5500), 1, 6);
        for (let k = 0; k < nShips; k++) {
          const t = U4_RM() ? (k + 0.5) / nShips : ((k / nShips) + animT * 0.22) % 1;
          const sx = pTY[0] + (pSO[0] - pTY[0]) * t;
          const sy = pTY[1] + (pSO[1] - pTY[1]) * t + Math.sin(k * 2.1) * 14;
          ctx.fillStyle = '#E69F00';
          ctx.strokeStyle = '#10313b';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 6, sy + 4); ctx.lineTo(sx - 6, sy + 4); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      }

      /* 1651 漢人生活變差與人頭稅警戒環 */
      if (y === 1651) {
        ctx.save();
        ctx.strokeStyle = '#c93b22';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(pCK[0], pCK[1], 24, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(pYC[0], pYC[1], 22, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      /* 1652 年 9 月 7 日郭懷一事件衝突路線（油村→赤崁、大員火槍隊渡海、新港社原住民夾擊） */
      if (y === 1652) {
        const pulse = U4_RM() ? 0.85 : (0.55 + 0.45 * Math.sin(animT * 3.2));
        drawArrow(pYC, [pCK[0] + 10, pCK[1] - 4], '#c93b22', false);
        drawArrow(pTY, [pCK[0] - 10, pCK[1] + 2], NL, false);
        drawArrow(pXG, [pCK[0] + 8, pCK[1] - 12], NA, true);

        ctx.save();
        ctx.fillStyle = `rgba(201, 59, 34, ${(0.18 * pulse).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(pCK[0], pCK[1], 28, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.textAlign = 'center';
        ctx.strokeText('約 5,000 漢人起事（鐮刀・竹矛）', (pYC[0] + pCK[0]) / 2 + 24, (pYC[1] + pCK[1]) / 2 - 8);
        ctx.fillStyle = '#a82a14';
        ctx.fillText('約 5,000 漢人起事（鐮刀・竹矛）', (pYC[0] + pCK[0]) / 2 + 24, (pYC[1] + pCK[1]) / 2 - 8);

        ctx.strokeText('荷蘭火槍隊渡海', (pTY[0] + pCK[0]) / 2, pTY[1] + 22);
        ctx.fillStyle = '#784800';
        ctx.fillText('荷蘭火槍隊渡海', (pTY[0] + pCK[0]) / 2, pTY[1] + 22);

        ctx.strokeText('近 1,000 原住民（獎粗棉布）', (pXG[0] + pCK[0]) / 2 + 12, (pXG[1] + pCK[1]) / 2 - 14);
        ctx.fillStyle = '#005e44';
        ctx.fillText('近 1,000 原住民（獎粗棉布）', (pXG[0] + pCK[0]) / 2 + 12, (pXG[1] + pCK[1]) / 2 - 14);
        ctx.restore();
      }

      /* 基礎地標：新港社、油村、赤崁街、大員熱蘭遮城 */
      const pin = (pt, col, lbl, align, ox, oy, shape) => {
        ctx.save();
        ctx.translate(pt[0], pt[1]);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (shape === 'diamond') {
          ctx.moveTo(0, -9); ctx.lineTo(9, 0); ctx.lineTo(0, 9); ctx.lineTo(-9, 0); ctx.closePath();
        } else if (shape === 'square') {
          ctx.rect(-8, -8, 16, 16);
        } else {
          ctx.arc(0, 0, 7, 0, Math.PI * 2);
        }
        ctx.fill(); ctx.stroke();

        ctx.font = '700 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = align;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeText(lbl, ox, oy);
        ctx.fillStyle = '#10313b';
        ctx.fillText(lbl, ox, oy);
        ctx.restore();
      };

      pin(pXG, NA, '新港社', 'left', 11, 4, 'circle');
      pin(pYC, y === 1652 ? '#c93b22' : '#7a5c14', '油村（今永康）', 'left', 11, 4, 'circle');
      pin(pCK, ZH, '赤崁街', 'left', 12, 16, 'circle');
      pin(pTY, NL, '大員・熱蘭遮城', 'center', 0, 22, 'diamond');

      /* 1653 起：普羅民遮城（今赤崁樓）落成 */
      if (y >= 1653) {
        pin(pPR, '#c93b22', '1653 普羅民遮城', 'right', -12, -10, 'square');
      }

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      if (playing) {
        playAcc += dt;
        const wait = (SUGAR[idx][0] >= 1650 && SUGAR[idx][0] <= 1653) ? 1.8 : 0.75;
        if (playAcc >= wait) {
          playAcc = 0;
          if (idx < SUGAR.length - 1) selectYear(idx + 1);
          else setPlaying(false);
        }
      }
      draw();
      return !U4_RM() || playing;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
    });

    buildBars();
    selectYear(idx);
    if (!U4_RM()) loop.start();
  })();
})();
