/* 第四單元第四章（方案丁 v3）：貿易怎麼改變臺灣？
   4-A（#trade）：東亞季風航運沙盒（即時季風流場物理＋直接拖船航行＋1636–1659 蔗糖帳本航隊）
   4-B（#deer）：西部平原活生態、贌社 10 份帳流與鹿場變農田（1620–1683 即時 ODE 鹿群＋1636–59 真實鹿皮出口）
   出處：課本 p.96、99；吳聰敏（2016、2023）；周婉窈《少年臺灣史》第二篇 2、4；李文成《上癮臺灣史》16。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined' || typeof LANDS === 'undefined' || typeof d3 === 'undefined') return;

  /* =========================================================
     4-A 東亞季風航運沙盒 ＋ 1636–1659 蔗糖帳本（#trade）
     ========================================================= */
  (function initTradeStage() {
    const stage = $('#c4aStage');
    const cv = $('#c4aCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');

    /* 1636–1659 荷蘭帳本真實蔗糖產量（擔，1 擔 ≈ 60 公斤；null＝史料無紀錄，絕不補填） */
    const SUGAR = [
      [1636, 3000], [1637, null], [1638, null], [1639, null], [1640, 5000],
      [1641, null], [1642, 2500], [1643, 3014], [1644, 15000], [1645, null],
      [1646, 8000], [1647, 9000], [1648, 5300], [1649, 12000], [1650, 35000],
      [1651, 8000], [1652, 9500], [1653, 18000], [1654, 4500], [1655, 26000],
      [1656, 22000], [1657, 1900], [1658, 17500], [1659, 15000]
    ];

    const PORTS = {
      ty: { name: '大員（荷蘭商館）', lon: 120.16, lat: 23.00, col: NL },
      ng: { name: '日本長崎', lon: 129.87, lat: 32.75, col: ZH },
      bt: { name: '巴達維亞（VOC 總部）', lon: 106.80, lat: -6.20, col: ES },
      fj: { name: '中國福建（海商）', lon: 118.10, lat: 24.47, col: '#7a5c14' }
    };

    const LABELS = [
      ['中國', 112, 29], ['日本', 135.5, 35.2], ['菲律賓', 122.6, 12.5], ['東南亞', 104, 9]
    ];

    /* 簡化價目表（單位：兩／箱，標註：價錢是簡化設定，貨物和航線是真的） */
    const GOODS = [
      { id: 'silk', name: '生絲', from: '中國商人', buy: 10, ng: 20, bt: 12, local: false, col: '#CC79A7' },
      { id: 'porc', name: '瓷器', from: '中國商人', buy: 5, ng: 6, bt: 11, local: false, col: '#56B4E9' },
      { id: 'sugar', name: '蔗糖', from: '赤崁蔗農', buy: 3, ng: 6, bt: 8, local: true, col: '#E69F00' },
      { id: 'deer', name: '鹿皮', from: '部落與社商', buy: 2, ng: 6, bt: 2, local: true, col: '#009E73' }
    ];

    let W = 0, H = 0, DPR = 1;
    let proj = null;
    let season = 'summer'; // 'spring' | 'summer' | 'winter'
    let silver = 100;
    let cargo = { silk: 0, porc: 0, sugar: 0, deer: 0, pepper: 0 };
    let profitEntre = 0; // 轉口利潤（生絲/瓷器/胡椒）
    let profitLocal = 0; // 本地利潤（蔗糖/鹿皮）
    let trips = 0;
    let selectedSugarIdx = 14; // 1650 (35,000 擔)

    /* VOC 主船物理狀態（可直接拖曳瞄準，順風加速、逆風被吹退！） */
    const ship = { lon: 120.16, lat: 23.00, vx: 0, vy: 0, dragging: false, atPort: 'ty', sailTarget: null, angle: 0 };

    /* 80 條季風流線粒子 */
    const windParticles = Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      spd: 0.4 + Math.random() * 0.7,
      len: 18 + Math.random() * 26
    }));

    /* 春季福建船與蔗糖帳本護航船 */
    let animT = 0;
    let sugarShips = [];

    const elCrates = $('#c4aCrates');
    const elMoney = $('#c4aMoney');
    const elSplit = $('#c4aSplit');
    const elToast = $('#c4aToast');
    const elLedger = $('#c4aLedger');
    const elLedgerMeta = $('#c4aLedgerMeta');
    const elCue = $('#c4aCue');
    const seasonBtns = $$('#c4aSeason button');

    function totalCargo() {
      return cargo.silk + cargo.porc + cargo.sugar + cargo.deer + cargo.pepper;
    }

    function windVec() {
      if (season === 'summer') return { dx: 0.72, dy: -0.69 }; // 西南季風吹向東北
      if (season === 'winter') return { dx: -0.68, dy: 0.73 }; // 東北季風吹向西南
      return { dx: 0.25, dy: -0.12 }; // 春季微風（福建商船抵大員）
    }

    function setSeason(s) {
      season = s;
      seasonBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === s)));
      if (s === 'spring') {
        showMsg('<strong>春天・福建商船來大員</strong>：中國商船載著生絲、瓷器來大員交易。點選左方貨物裝船（上限 10 箱），再換季順風出發！');
      } else if (s === 'summer') {
        showMsg('<strong>夏天・西南季風吹向東北</strong>：順風把帆船從大員推往日本長崎換白銀！試著<strong>直接拖曳帆船</strong>往長崎滑行。');
      } else {
        showMsg('<strong>冬天・東北季風吹向西南</strong>：順風把船推往巴達維亞（今雅加達）與波斯方向！回程還能順買南洋胡椒（4兩→大員賣8兩）。');
      }
      renderDock();
      draw();
    }

    seasonBtns.forEach(b => b.addEventListener('click', () => {
      if (elCue) elCue.classList.add('st-gone');
      setSeason(b.dataset.s);
    }));

    function showMsg(html) {
      if (elToast) elToast.innerHTML = html;
    }

    function renderDock() {
      if (elMoney) {
        const cap = totalCargo();
        elMoney.innerHTML =
          `<div class="st-hud-title">大員商館船艙 <span class="num">${cap}/10 箱</span></div>` +
          `<div class="st-hud-sub">白銀 <b class="num">${silver} 兩</b>｜倉庫上限 20 箱・簡化價目示意</div>`;
      }
      if (elCrates) {
        const capFull = totalCargo() >= 10;
        elCrates.innerHTML = GOODS.map(g => {
          const cnt = cargo[g.id];
          const cantBuy = ship.atPort !== 'ty' || capFull || silver < g.buy;
          return `<button type="button" class="c4a-crate" data-g="${g.id}" ${cantBuy ? 'disabled' : ''}>` +
            `<b>${g.name}（船上 ${cnt}）</b>` +
            `<span>買 ${g.buy}｜長崎 ${g.ng}｜巴城 ${g.bt}</span>` +
          `</button>`;
        }).join('');
      }
      if (elSplit) {
        const tot = Math.max(1, profitEntre + profitLocal);
        const ep = Math.round((profitEntre / tot) * 100);
        const lp = profitEntre + profitLocal === 0 ? 0 : 100 - ep;
        elSplit.innerHTML =
          `<div class="st-hud-title">利潤來源對照（轉運站）</div>` +
          `<div class="c4a-split-bar"><i style="width:${ep}%;background:#CC79A7"></i><i style="width:${lp}%;background:#009E73"></i></div>` +
          `<div class="c4a-split-lbl"><span>轉口（絲・瓷・胡椒）+${profitEntre}兩</span><span>本地（糖・鹿皮）+${profitLocal}兩</span></div>` +
          `<div class="st-hud-sub">1640 年史料：生絲運日約 75 萬荷盾；1637–38 年出口 14–15 萬張鹿皮；蔗糖賣波斯比日本更賺。</div>`;
      }
    }

    if (elCrates) {
      elCrates.addEventListener('click', e => {
        const b = e.target.closest('[data-g]');
        if (!b || b.disabled) return;
        const g = GOODS.find(x => x.id === b.dataset.g);
        if (!g || silver < g.buy || totalCargo() >= 10 || ship.atPort !== 'ty') return;
        silver -= g.buy;
        cargo[g.id] += 1;
        if (elCue) elCue.classList.add('st-gone');
        showMsg(`已裝載 1 箱<strong>${g.name}</strong>（${g.id === 'deer' ? '1 箱示意約 1,000 張鹿皮' : '來自' + g.from}）。現在把海上的荷蘭帆船拖向順風港口！`);
        renderDock();
      });
    }

    /* 1636–1659 蔗糖帳本航隊互動條 */
    function buildSugarLedger() {
      if (!elLedger) return;
      const maxS = 35000;
      elLedger.innerHTML = SUGAR.map(([y, v], i) => {
        const h = v ? Math.max(8, Math.round((v / maxS) * 40)) : 14;
        return `<button type="button" class="c4a-lcol${v === null ? ' miss' : ''}${i === selectedSugarIdx ? ' sel' : ''}" data-i="${i}" aria-label="${y} 年蔗糖產量 ${v === null ? '史料無紀錄' : v + ' 擔'}"><span class="c4a-lbar" style="height:${h}px"></span></button>`;
      }).join('');

      elLedger.addEventListener('pointerdown', e => pickLedger(e));
      elLedger.addEventListener('pointermove', e => { if (e.buttons) pickLedger(e); });
      selectSugar(selectedSugarIdx);
    }

    function pickLedger(e) {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      selectSugar(+b.dataset.i);
    }

    function selectSugar(idx) {
      selectedSugarIdx = clamp(idx, 0, SUGAR.length - 1);
      if (elLedger) {
        elLedger.querySelectorAll('.c4a-lcol').forEach((c, i) => c.classList.toggle('sel', i === selectedSugarIdx));
      }
      const [y, v] = SUGAR[selectedSugarIdx];
      if (elLedgerMeta) {
        if (v === null) {
          elLedgerMeta.innerHTML = `<b class="num">${y} 年</b>：史料沒有留下紀錄（不能自行補填）`;
          sugarShips = [];
        } else {
          const tons = Math.round((v * 60) / 1000);
          const nShips = Math.max(1, Math.round(v / 3000));
          const extra = y === 1650 ? '（荷蘭時期最高峰！）' : (y === 1651 ? '（蔗田驟減→隔年郭懷一事件）' : (y === 1655 ? '（事件後第二高峰）' : ''));
          elLedgerMeta.innerHTML = `<b class="num">${y} 年</b>：<b>${v.toLocaleString()} 擔</b>（約 ${tons.toLocaleString()} 公噸，約 ${nShips} 艘船）${extra}`;
          sugarShips = Array.from({ length: Math.min(12, nShips) }, (_, k) => ({
            t: (k / Math.min(12, nShips)) * 0.85,
            toPersia: k % 2 === 0
          }));
        }
      }
    }

    /* 拖船直接操控（含順逆風物理回饋） */
    cv.addEventListener('pointerdown', e => {
      if (!proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const sp = proj([ship.lon, ship.lat]);
      if (Math.hypot(mx - sp[0], my - sp[1]) < 48) {
        ship.dragging = true;
        ship.sailTarget = null;
        if (elCue) elCue.classList.add('st-gone');
        if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      } else {
        /* 點擊港口也可讓帆船依目前季風嘗試啟航 */
        for (const [k, p] of Object.entries(PORTS)) {
          if (k === 'fj') continue;
          const pp = proj([p.lon, p.lat]);
          if (Math.hypot(mx - pp[0], my - pp[1]) < 36) {
            launchTo(k);
            break;
          }
        }
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!ship.dragging || !proj) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const inv = proj.invert([mx, my]);
      if (!inv) return;
      /* 檢查方向是否逆風 */
      const dLon = inv[0] - ship.lon;
      const dLat = inv[1] - ship.lat;
      const wv = windVec();
      const screenDx = dLon;
      const screenDy = -dLat;
      const dot = screenDx * wv.dx + screenDy * wv.dy;
      const headwind = (season === 'summer' && dLat < -0.5) || (season === 'winter' && dLat > 0.5);
      const damp = headwind && dot < 0 ? 0.18 : 0.9;
      ship.lon = clamp(ship.lon + dLon * damp, 104, 132);
      ship.lat = clamp(ship.lat + dLat * damp, -7, 34);
      if (headwind && dot < -0.4) {
        showMsg(`<strong>逆風推不動！</strong>現在吹的是${season === 'summer' ? '西南季風（往北）' : '東北季風（往南）'}，請等換季或順著風向開往${season === 'summer' ? '長崎' : '巴達維亞'}。`);
      }
      checkPortArrival();
      draw();
    });

    const endShip = () => {
      if (!ship.dragging) return;
      ship.dragging = false;
      /* 若拖離港口且順風，自動滑行至目標港 */
      if (ship.atPort === null) {
        if (season === 'summer' && ship.lat > 24.5) launchTo('ng');
        else if (season === 'winter' && ship.lat < 20) launchTo('bt');
        else if (ship.lat > 19 && ship.lat < 26) launchTo('ty');
      }
    };
    cv.addEventListener('pointerup', endShip);
    cv.addEventListener('pointercancel', endShip);

    function launchTo(targetKey) {
      if (targetKey === 'ng' && season === 'winter') {
        showMsg('<strong>冬天吹東北季風，逆風開不去長崎！</strong>請切換到「夏・西南季風」再北上。');
        return;
      }
      if (targetKey === 'bt' && season === 'summer') {
        showMsg('<strong>夏天吹西南季風，逆風開不去巴達維亞！</strong>請切換到「冬・東北季風」再南下。');
        return;
      }
      if (targetKey !== 'ty' && totalCargo() === 0 && cargo.pepper === 0) {
        showMsg('船艙是空的！先在左上方點貨物裝上船，或直接出發探路也可以。');
      }
      ship.sailTarget = targetKey;
      ship.atPort = null;
      loop.start();
    }

    function checkPortArrival() {
      for (const key of ['ty', 'ng', 'bt']) {
        const p = PORTS[key];
        const dist = Math.hypot(ship.lon - p.lon, ship.lat - p.lat);
        if (dist < 2.2) {
          if (ship.atPort !== key) arriveAt(key);
          return;
        }
      }
      ship.atPort = null;
    }

    function arriveAt(key) {
      ship.atPort = key;
      ship.sailTarget = null;
      ship.lon = PORTS[key].lon;
      ship.lat = PORTS[key].lat;

      if (key === 'ng') {
        const silkRev = cargo.silk * 20, porcRev = cargo.porc * 6, sugRev = cargo.sugar * 6, deerRev = cargo.deer * 6;
        const totRev = silkRev + porcRev + sugRev + deerRev;
        if (totRev > 0) {
          const eGain = cargo.silk * (20 - 10) + cargo.porc * (6 - 5);
          const lGain = cargo.sugar * (6 - 3) + cargo.deer * (6 - 2);
          profitEntre += Math.max(0, eGain);
          profitLocal += Math.max(0, lGain);
          silver += totRev;
          cargo.silk = cargo.porc = cargo.sugar = cargo.deer = 0;
          trips++;
          showMsg(`<strong>抵達日本長崎！</strong>賣出貨物換回 <b>${totRev} 兩白銀</b>！生絲轉賣日本利潤翻倍（10兩→20兩），正是大員成為「轉運站」最賺錢的關鍵。`);
        } else {
          showMsg('<strong>抵達日本長崎</strong>！請等冬天東北季風吹起，順風回大員裝貨。');
        }
      } else if (key === 'bt') {
        const silkRev = cargo.silk * 12, porcRev = cargo.porc * 11, sugRev = cargo.sugar * 8, deerRev = cargo.deer * 2;
        const totRev = silkRev + porcRev + sugRev + deerRev;
        if (totRev > 0) {
          const eGain = cargo.silk * (12 - 10) + cargo.porc * (11 - 5);
          const lGain = cargo.sugar * (8 - 3);
          profitEntre += Math.max(0, eGain);
          profitLocal += Math.max(0, lGain);
          silver += totRev;
          cargo.silk = cargo.porc = cargo.sugar = cargo.deer = 0;
          /* 順買南洋胡椒（4 兩/箱）帶回大員賣給中國商人（8 兩） */
          const buyPep = Math.min(4, Math.floor(silver / 4));
          if (buyPep > 0) {
            silver -= buyPep * 4;
            cargo.pepper += buyPep;
          }
          trips++;
          showMsg(`<strong>抵達巴達維亞（VOC 總部）！</strong>收進 <b>${totRev} 兩</b>（蔗糖還能繼續運到更遠的波斯更賺錢），順手買了 ${buyPep} 箱南洋胡椒，等夏天西南季風帶回大員賣中國商人！`);
        } else {
          showMsg('<strong>抵達巴達維亞</strong>！等夏天吹起西南季風就能順風北返大員。');
        }
      } else if (key === 'ty') {
        if (cargo.pepper > 0) {
          const pepRev = cargo.pepper * 8;
          profitEntre += cargo.pepper * 4;
          silver += pepRev;
          const cnt = cargo.pepper;
          cargo.pepper = 0;
          showMsg(`<strong>回到大員！</strong>把 ${cnt} 箱南洋胡椒賣給福建中國商人，再進帳 <b>${pepRev} 兩白銀</b>！看右上角：大員大部分利潤來自把別地的貨買進再轉賣。`);
        }
      }
      renderDock();
      draw();
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      /* 深淺海洋底色 */
      const grad = ctx.createRadialGradient(W * 0.55, H * 0.42, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#c8e3ec');
      grad.addColorStop(1, '#98bfd0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      proj = d3.geoMercator().fitExtent([[36, 36], [W - 36, H - 88]], {
        type: 'MultiPoint',
        coordinates: [[103, -8], [133, 35]]
      });
      const pathGen = d3.geoPath(proj, ctx);

      /* 東亞與東南亞陸地 */
      LANDS.ea.forEach(feat => {
        const isTW = isTaiwanFeat(feat);
        ctx.beginPath();
        pathGen(feat);
        ctx.fillStyle = isTW ? '#e8dbb5' : '#d6e0c6';
        ctx.fill();
        ctx.strokeStyle = isTW ? '#8f6218' : '#738b6a';
        ctx.lineWidth = isTW ? 1.8 : 1;
        ctx.stroke();
      });

      /* 即時季風流線粒子 */
      const wv = windVec();
      const windCol = season === 'summer' ? 'rgba(0, 114, 178, 0.36)' : (season === 'winter' ? 'rgba(213, 94, 0, 0.36)' : 'rgba(0, 158, 115, 0.28)');
      ctx.strokeStyle = windCol;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      windParticles.forEach(p => {
        const px = p.x * W;
        const py = p.y * (H - 70);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + wv.dx * p.len, py + wv.dy * p.len);
        ctx.stroke();
      });

      /* 區域名稱 */
      ctx.font = '600 13px "Noto Sans TC", sans-serif';
      ctx.fillStyle = 'rgba(16, 49, 59, 0.62)';
      ctx.textAlign = 'center';
      LABELS.forEach(([t, lo, la]) => {
        const pt = proj([lo, la]);
        if (pt) ctx.fillText(t, pt[0], pt[1]);
      });

      /* 固定參考航線（虛線） */
      const pTY = proj([PORTS.ty.lon, PORTS.ty.lat]);
      const pNG = proj([PORTS.ng.lon, PORTS.ng.lat]);
      const pBT = proj([PORTS.bt.lon, PORTS.bt.lat]);
      const pFJ = proj([PORTS.fj.lon, PORTS.fj.lat]);

      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(16,49,59,0.28)';
      ctx.beginPath(); ctx.moveTo(pTY[0], pTY[1]); ctx.quadraticCurveTo((pTY[0] + pNG[0]) / 2 + 26, (pTY[1] + pNG[1]) / 2, pNG[0], pNG[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pTY[0], pTY[1]); ctx.quadraticCurveTo((pTY[0] + pBT[0]) / 2 + 34, (pTY[1] + pBT[1]) / 2 + 12, pBT[0], pBT[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pFJ[0], pFJ[1]); ctx.lineTo(pTY[0], pTY[1]); ctx.stroke();
      ctx.restore();

      /* 往波斯方向標記（蔗糖外銷遠方更賺錢） */
      const persiaX = Math.max(26, pBT[0] - 88);
      const persiaY = pBT[1] - 42;
      ctx.save();
      ctx.strokeStyle = '#9a640e';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(pBT[0], pBT[1]); ctx.lineTo(persiaX, persiaY); ctx.stroke();
      ctx.font = '700 12px "Noto Sans TC", sans-serif';
      ctx.fillStyle = '#784800';
      ctx.textAlign = 'left';
      ctx.fillText('← 續運波斯（今伊朗，賣糖更賺）', persiaX, persiaY - 6);
      ctx.restore();

      /* 蔗糖帳本護航船隊（依底部選定年份動態航行） */
      sugarShips.forEach(ss => {
        const a = pTY;
        const b = ss.toPersia ? pBT : pNG;
        const x = a[0] + (b[0] - a[0]) * ss.t;
        const y = a[1] + (b[1] - a[1]) * ss.t;
        ctx.fillStyle = '#E69F00';
        ctx.strokeStyle = '#10313b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y + 3); ctx.lineTo(x - 5, y + 3); ctx.closePath();
        ctx.fill(); ctx.stroke();
      });

      /* 春季福建來船動畫 */
      if (season === 'spring') {
        const t = (animT * 0.45) % 1;
        const fx = pFJ[0] + (pTY[0] - pFJ[0]) * t;
        const fy = pFJ[1] + (pTY[1] - pFJ[1]) * t;
        ctx.fillStyle = '#8a5a00';
        ctx.beginPath(); ctx.arc(fx, fy, 4.5, 0, Math.PI * 2); ctx.fill();
      }

      /* 繪製 4 大港口 */
      Object.entries(PORTS).forEach(([k, p]) => {
        const pt = proj([p.lon, p.lat]);
        ctx.save();
        ctx.beginPath(); ctx.arc(pt[0], pt[1], k === 'ty' ? 9 : 7, 0, Math.PI * 2);
        ctx.fillStyle = p.col; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.font = '700 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = k === 'fj' ? 'right' : 'left';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
        const ox = k === 'fj' ? -12 : 12;
        ctx.strokeText(p.name, pt[0] + ox, pt[1] + 5);
        ctx.fillStyle = '#10313b';
        ctx.fillText(p.name, pt[0] + ox, pt[1] + 5);
        ctx.restore();
      });

      /* 玩家可直接拖曳的荷蘭大帆船 */
      const sp = proj([ship.lon, ship.lat]);
      ctx.save();
      ctx.translate(sp[0], sp[1]);
      /* 觸控光環 */
      ctx.strokeStyle = 'rgba(16, 49, 59, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
      /* 船身與白帆 */
      ctx.fillStyle = '#784800';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 4); ctx.lineTo(14, 4); ctx.lineTo(10, 12); ctx.lineTo(-10, 12); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#10313b';
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.lineTo(0, -16); ctx.lineTo(14, -2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = NL;
      ctx.fillRect(-10, -14, 9, 5);
      ctx.font = '700 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText(`拖我航行（${totalCargo()}箱）`, 0, 26);
      ctx.fillStyle = '#10313b';
      ctx.fillText(`拖我航行（${totalCargo()}箱）`, 0, 26);
      ctx.restore();

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      const rm = U4_RM();
      const wv = windVec();
      if (!rm) {
        windParticles.forEach(p => {
          p.x = (p.x + wv.dx * dt * 0.14 * p.spd + 1) % 1;
          p.y = (p.y + wv.dy * dt * 0.14 * p.spd + 1) % 1;
        });
        sugarShips.forEach(ss => {
          ss.t = (ss.t + dt * 0.22) % 1;
        });
      }
      if (ship.sailTarget && !ship.dragging) {
        const tgt = PORTS[ship.sailTarget];
        const dx = tgt.lon - ship.lon, dy = tgt.lat - ship.lat;
        const d = Math.hypot(dx, dy);
        if (d < 0.8) {
          arriveAt(ship.sailTarget);
        } else {
          const spd = 11.5;
          ship.lon += (dx / d) * spd * dt;
          ship.lat += (dy / d) * spd * dt;
        }
      }
      draw();
      return !rm || !!ship.sailTarget;
    });

    U4Stage.syncCanvas(cv, (w, h, dpr) => {
      W = w; H = h; DPR = dpr;
      draw();
    });

    buildSugarLedger();
    renderDock();
    setSeason('summer');
    loop.start();
  })();

  /* =========================================================
     4-B 西部平原活生態、贌社帳流與鹿場變農田（#deer）
     ========================================================= */
  (function initDeerStage() {
    const stage = $('#c4bStage');
    const cv = $('#c4bCv');
    if (!stage || !cv) return;

    const ctx = cv.getContext('2d');

    /* 1636–1659 真實運往日本的鹿皮張數（[史料紀錄・不能改]） */
    const SKINS = [
      [1636, 71700], [1637, 151980], [1638, 143765], [1639, 15180], [1640, 88901], [1641, 20760],
      [1642, 62972], [1643, 38384], [1644, 51221], [1645, 35420], [1646, 55409], [1647, 54745],
      [1648, 64867], [1649, 83474], [1650, 84923], [1651, 99291], [1652, 56700], [1653, 32120],
      [1654, 113384], [1655, 73022], [1656, 59762], [1657, 105791], [1658, 134280], [1659, 69890]
    ];

    const EVENTS = [
      { y: 1620, t: '1620 年代前：草原與鹿場', d: '西部平原長滿草原與灌木，梅花鹿成群奔跑，原住民族依季節打獵、耕作，自給自足。' },
      { y: 1624, t: '1624 荷蘭商人來了', d: '荷蘭商人用鹽、布、鐵器交換鹿皮；公司從福建招漢人開墾種甘蔗（外銷）與稻米（島上吃）。' },
      { y: 1632, t: '1632 鄰近部落也多打鹿', d: '鹿皮越來越值錢，附近部落為換日常用品，不再只在冬天打獵。' },
      { y: 1637, t: '1637–1638 鹿皮出口高峰', d: '荷蘭帳本記下：1637 年出口 151,980 張（最多）、1638 年 143,765 張；1639 年驟降至 15,180 張（最少）。' },
      { y: 1640, t: '1640 漢人帶著陷阱來了', d: '荷蘭人讓漢人也來捕鹿，陷阱一次抓很多隻，不是單一部落能決定的。' },
      { y: 1644, t: '1644 贌社制度開始', d: '漢人社商出「贌金」標下村社一年交易權，鹿皮一定要賣給公司；1648 年村社抱怨太貴，公司介入定價。' },
      { y: 1648, t: '1648 平原陷阱越來越多', d: '到處都是陷阱，連小鹿也逃不掉；1656 年後草原經常走了半天都看不到鹿影。' },
      { y: 1662, t: '1662–1664 鄭氏政權軍隊屯墾', d: '數萬名士兵與家眷糧食不夠，鄭成功令軍隊「屯田」，鄭經時開墾更多，草原幾乎全變農田，鹿退向淺山。' },
      { y: 1672, t: '1672 漢人移民與鄭氏海外貿易', d: '清國海禁反讓鄭氏幾乎獨占海上生意：運砂糖、鹿皮、稻米、藥材到日本換銅、白銀、武器，也和東南亞、英國東印度公司貿易。' },
      { y: 1680, t: '1680–1683 鹿場變成了農田', d: '農田與蔗田擴張至約 85%，梅花鹿一度在野外絕跡，直到 1980 年代墾丁國家公園復育放回野外。' }
    ];

    /* 預先跑出 1620–1683 三種獵人強度的精準生態 ODE 曲線（供任意快轉/倒帶/即時切換！） */
    const MODES = [
      { id: 'calm', name: '守規矩（冬天 1 人）', h: 0.06, hunters: 1 },
      { id: 'mid', name: '多打一些（四季 3 人）', h: 0.16, hunters: 3 },
      { id: 'max', name: '全力捕獵（5 人）', h: 0.30, hunters: 5 }
    ];

    function farmAt(y) {
      return y < 1662 ? 0 : Math.min(0.82, (y - 1662) * 0.045);
    }

    function landPctAt(y) {
      if (y < 1624) return 0;
      if (y < 1662) return ((y - 1624) / 38) * 0.45;
      return Math.min(0.85, 0.45 + ((y - 1662) / 21) * 0.40);
    }

    function computeCurve(modeIdx) {
      const m = MODES[modeIdx];
      const steps = 640; // 1620..1684, dt = 0.1 yr
      const out = [];
      let N = 150, g = 0;
      for (let i = 0; i <= steps; i++) {
        const y = 1620 + i * 0.1;
        out.push({ y, N, goods: Math.round(g / 5) });
        if (y >= 1624) {
          const K = 150 * (1 - farmAt(y)) + 4;
          const nb = y < 1632 ? 0 : (0.05 + (modeIdx === 2 ? 0.04 : 0));
          const tr = y < 1640 ? 0 : (y < 1648 ? 0.07 : 0.11);
          const dN = 0.32 * N * (1 - N / K) - (m.h + nb + tr) * N;
          N = Math.max(0.5, N + dN * 0.1);
          g += m.h * N * 0.1;
        }
      }
      return out;
    }

    const CURVES = [computeCurve(0), computeCurve(1), computeCurve(2)];

    let modeIdx = 0;
    let year = 1620;
    let rate = 0;
    let animT = 0;
    let W = 0, H = 0, DPR = 1;

    /* 贌社 10 份分帳模型（[模型示意・非史料]：日本售價 10 份，運費固定 1 份） */
    let companyBuy = 5; // 2..8 份
    let toHunter = 2;   // 1..8 份

    /* 150 隻活梅花鹿個體（在草原與淺山奔跑） */
    const DEER_POOL = Array.from({ length: 150 }, (_, i) => ({
      x: 0.24 + (i * 0.6180339 % 1) * 0.56,
      y: 0.38 + ((i * 0.381966) % 1) * 0.42,
      vx: (Math.random() - 0.5) * 0.04,
      vy: (Math.random() - 0.5) * 0.02,
      ph: i * 0.7
    }));

    const TRAPS = Array.from({ length: 14 }, (_, i) => ({
      x: 0.28 + ((i * 0.29 + 0.11) % 0.44),
      y: 0.44 + ((i * 0.41 + 0.07) % 0.34)
    }));

    const elYear = $('#c4bYear');
    const elHud = $('#c4bHud');
    const elToast = $('#c4bToast');
    const elSplit = $('#c4bSplit');
    const elRoles = $('#c4bRoles');
    const elCue = $('#c4bCue');
    const huntBtns = $$('#c4bHunt button');

    const ribbon = U4Stage.mountRibbon($('#c4bRibbon'), {
      min: 1620, max: 1683, initial: 1620, step: 1,
      label: '1620 到 1683 年西部平原梅花鹿生態與農田變化',
      format: v => `${Math.floor(v)} 年`,
      marks: [
        { v: 1624, label: '1624 荷蘭商船來換鹿皮' },
        { v: 1637, label: '1637 出口 151,980 張（最多）', hi: true },
        { v: 1640, label: '1640 漢人陷阱來了', hi: true },
        { v: 1644, label: '1644 贌社制度開始' },
        { v: 1648, label: '1648 陷阱暴增・公司定價' },
        { v: 1662, label: '1662 鄭氏軍隊屯田', hi: true },
        { v: 1680, label: '1680 生態結果' }
      ],
      onStart: () => { transport.setRate(0); if (elCue) elCue.classList.add('st-gone'); },
      onInput: v => { year = v; updateHUD(); draw(); }
    });

    const transport = U4Stage.mountTransport($('#c4bTransport'), {
      onRate: r => {
        rate = r;
        if (elCue) elCue.classList.add('st-gone');
        if (rate > 0 && year >= 1682.9) year = 1620;
        if (rate < 0 && year <= 1620.1) year = 1683;
        if (rate !== 0) loop.start();
        else loop.stop();
      }
    });

    huntBtns.forEach((b, idx) => {
      b.addEventListener('click', () => {
        modeIdx = idx;
        huntBtns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === idx)));
        if (elCue) elCue.classList.add('st-gone');
        updateHUD();
        draw();
      });
    });

    /* 贌社 10 份雙手柄拖曳模型 */
    function renderPacht() {
      if (!elSplit || !elRoles) return;
      const effHunter = Math.min(toHunter, companyBuy);
      const merchant = Math.max(0, companyBuy - effHunter);
      const company = Math.max(0, 10 - 1 - companyBuy);
      const shipCost = 1;

      elSplit.innerHTML =
        `<div class="c4b-seg" style="width:${effHunter * 10}%;background:#009E73;color:#fff">獵人 ${effHunter}</div>` +
        `<div class="c4b-seg" style="width:${merchant * 10}%;background:#0072B2;color:#fff">${merchant > 0 ? '社商 ' + merchant : ''}</div>` +
        `<div class="c4b-seg" style="width:${company * 10}%;background:#E69F00;color:#10313b">公司 ${company}</div>` +
        `<div class="c4b-seg" style="width:${shipCost * 10}%;background:#5E5E5E;color:#fff">運1</div>` +
        `<div class="c4b-handle" data-h="hunter" style="left:${effHunter * 10}%" role="slider" tabindex="0" aria-label="社商給獵人的份數" aria-valuemin="1" aria-valuemax="8" aria-valuenow="${effHunter}"></div>` +
        `<div class="c4b-handle" data-h="comp" style="left:${companyBuy * 10}%" role="slider" tabindex="0" aria-label="公司向社商收購價" aria-valuemin="2" aria-valuemax="8" aria-valuenow="${companyBuy}"></div>`;

      elRoles.innerHTML =
        `<b>贌社四角色（1644 始・1648 公司定價）</b>：原住民獵人打鹿換布、鐵鍋、鹽 → 漢人社商交「贌金」獨占交易權（鹿肉鹿角可運福建）→ 荷蘭商務員照公布價收鹿皮運日 → 日本買家付錢（用途尚無可引用出處，先留白）。<br>` +
        `<i>拖動上方兩顆圓鈕試算：價錢由誰決定？獵人能不能自己賣給別人？</i>`;
    }

    if (elSplit) {
      let dragH = null;
      elSplit.addEventListener('pointerdown', e => {
        const h = e.target.closest('.c4b-handle');
        if (!h) return;
        dragH = h.dataset.h;
        if (elSplit.setPointerCapture) elSplit.setPointerCapture(e.pointerId);
      });
      elSplit.addEventListener('pointermove', e => {
        if (!dragH) return;
        const r = elSplit.getBoundingClientRect();
        const val = Math.round(clamp((e.clientX - r.left) / r.width, 0.1, 0.8) * 10);
        if (dragH === 'comp') {
          companyBuy = clamp(val, 2, 8);
          if (toHunter > companyBuy) toHunter = companyBuy;
        } else {
          toHunter = clamp(val, 1, companyBuy);
        }
        renderPacht();
      });
      const stopH = () => { dragH = null; };
      elSplit.addEventListener('pointerup', stopH);
      elSplit.addEventListener('pointercancel', stopH);
      elSplit.addEventListener('keydown', e => {
        const h = e.target.closest('.c4b-handle');
        if (!h) return;
        const d = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
        if (!d) return;
        e.preventDefault();
        if (h.dataset.h === 'comp') {
          companyBuy = clamp(companyBuy + d, 2, 8);
          if (toHunter > companyBuy) toHunter = companyBuy;
        } else {
          toHunter = clamp(toHunter + d, 1, companyBuy);
        }
        renderPacht();
      });
    }

    function stateAt(y) {
      const curve = CURVES[modeIdx];
      const idx = clamp(Math.round((y - 1620) * 10), 0, curve.length - 1);
      return curve[idx];
    }

    function skinAt(yr) {
      const found = SKINS.find(([y]) => y === yr);
      return found ? found[1] : null;
    }

    function updateHUD() {
      const yr = Math.floor(year);
      const st = stateAt(year);
      const N = Math.round(st.N);
      const farmPct = Math.round(landPctAt(year) * 100);
      const grassPct = 100 - farmPct;
      const realSkin = skinAt(yr);

      if (elYear) elYear.textContent = `${yr} 年`;
      if (elHud) {
        let verdict = '';
        if (yr >= 1680) {
          verdict = N >= 18
            ? '1680 結果：還有一些梅花鹿，但陷阱與開墾仍讓鹿減少。'
            : (N >= 5 ? '1680 結果：梅花鹿已很少，部落生活開始改變。' : '1680 結果：平原幾乎看不到鹿，原本生活方式難維持。');
        }
        elHud.innerHTML =
          `<div class="st-hud-title">梅花鹿（示意）<span class="num" style="color:${N < 20 ? 'var(--typhoon)' : 'var(--leaf)'}">${N} 隻</span></div>` +
          `<div class="st-hud-sub">草原鹿場 <b class="num">${grassPct}%</b>｜農田蔗田 <b class="num">${farmPct}%</b>｜換得物品 <b class="num">${st.goods} 件</b></div>` +
          (realSkin !== null
            ? `<div class="st-hud-sub" style="color:var(--plate);font-weight:700">史料紀錄・${yr} 年運往日本：${realSkin.toLocaleString()} 張鹿皮</div>`
            : `<div class="st-hud-sub">史料僅有 1636–1659 運走紀錄，沒記剩多少鹿。</div>`) +
          (verdict ? `<div class="st-hud-sub" style="color:var(--typhoon);font-weight:700">${verdict}</div>` : '');
      }

      let ev = EVENTS[0];
      for (const e of EVENTS) { if (year >= e.y) ev = e; }
      if (elToast) elToast.innerHTML = `<strong>${ev.t}</strong>：${ev.d}`;
    }

    function draw() {
      if (!W || !H) return;
      ctx.save();
      ctx.scale(DPR, DPR);

      const st = stateAt(year);
      const deerCount = Math.round(st.N);
      const farmFrac = landPctAt(year);
      const seaW = W * 0.22;
      const mtnX = W * 0.78;
      const horizonY = H * 0.30;

      /* 天空 */
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, '#cfe5ec');
      sky.addColorStop(1, '#eaf2ec');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, horizonY);

      /* 右側遠山與淺山 */
      ctx.fillStyle = '#5c8469';
      ctx.beginPath();
      ctx.moveTo(mtnX - 40, horizonY + 20);
      ctx.quadraticCurveTo(mtnX + 60, horizonY - 95, W + 20, horizonY - 40);
      ctx.lineTo(W + 20, H);
      ctx.lineTo(mtnX - 40, H);
      ctx.closePath();
      ctx.fill();

      /* 西部平原底色（草原） */
      ctx.fillStyle = '#bcd49c';
      ctx.fillRect(seaW, horizonY, mtnX - seaW + 40, H - horizonY);

      /* 動態擴張的甘蔗田、稻田與鄭氏屯田軍營（自海邊向東吞噬草原，至 85%） */
      const plainW = mtnX - seaW;
      const farmW = plainW * farmFrac;
      if (farmW > 4) {
        ctx.fillStyle = year >= 1662 ? '#d6c278' : '#c9d17b';
        ctx.fillRect(seaW, horizonY, farmW, H - horizonY);
        /* 田埂條紋（地形資料視覺化） */
        ctx.strokeStyle = 'rgba(120, 96, 36, 0.26)';
        ctx.lineWidth = 1.5;
        for (let gx = seaW + 18; gx < seaW + farmW; gx += 26) {
          ctx.beginPath(); ctx.moveTo(gx, horizonY + 4); ctx.lineTo(gx, H - 70); ctx.stroke();
        }
        for (let gy = horizonY + 24; gy < H - 70; gy += 28) {
          ctx.beginPath(); ctx.moveTo(seaW + 2, gy); ctx.lineTo(seaW + farmW, gy); ctx.stroke();
        }
        /* 1628 起甘蔗田標記；1662 起鄭氏屯田軍營 */
        ctx.font = '700 13px "Noto Sans TC", sans-serif';
        ctx.fillStyle = '#5f4312';
        ctx.textAlign = 'center';
        if (year >= 1628) {
          ctx.fillText(year >= 1662 ? '稻田・甘蔗田與鄭氏屯田軍營' : '漢人開墾甘蔗田與稻田', seaW + farmW / 2, horizonY + 56);
        }
        if (year >= 1662) {
          /* 畫幾座鄭氏軍營帳棚 */
          const camps = Math.min(5, Math.floor((year - 1661) / 3));
          for (let c = 0; c < camps; c++) {
            const cx = seaW + 32 + c * Math.max(36, (farmW - 50) / 5);
            const cy = horizonY + 86 + (c % 2) * 32;
            ctx.fillStyle = ZH;
            ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 12, cy + 6); ctx.lineTo(cx - 12, cy + 6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, cy, 4, 6);
          }
        }
      }

      /* 左側臺灣海峽與出口貿易帆船 */
      const seaGrad = ctx.createLinearGradient(0, horizonY, seaW, horizonY);
      seaGrad.addColorStop(0, '#5a94ab');
      seaGrad.addColorStop(1, '#8fc0cf');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, seaW, H - horizonY);

      /* 海上貨船（荷蘭鹿皮船 1624–1661；鄭氏商船 1662–1683） */
      if (year >= 1624) {
        const boatX = seaW * 0.48 + (U4_RM() ? 0 : Math.sin(animT * 1.2) * 14);
        const boatY = horizonY + 120;
        ctx.save();
        ctx.translate(boatX, boatY);
        ctx.fillStyle = year < 1662 ? '#8a5600' : ZH;
        ctx.beginPath(); ctx.moveTo(-22, 6); ctx.lineTo(22, 6); ctx.lineTo(15, 16); ctx.lineTo(-15, 16); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#10313b'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -24); ctx.lineTo(20, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
        ctx.fillText(year < 1662 ? '鹿皮運往日本' : '鄭氏貿易船', 0, 32);
        if (year >= 1662) {
          ctx.fillText('糖・鹿皮・米・藥材', 0, 48);
        }
        ctx.restore();
      }

      /* 1640 / 1648 漢人捕鹿陷阱（十字叉標記） */
      const trapCount = year < 1640 ? 0 : (year < 1648 ? 6 : 14);
      for (let i = 0; i < trapCount; i++) {
        const tr = TRAPS[i];
        const tx = tr.x * W, ty = tr.y * H;
        ctx.strokeStyle = '#a8361f';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty - 6); ctx.lineTo(tx + 6, ty + 6);
        ctx.moveTo(tx + 6, ty - 6); ctx.lineTo(tx - 6, ty + 6);
        ctx.stroke();
      }

      /* 活梅花鹿群（隨著農田東擴退向淺山！） */
      const minDeerX = (seaW + farmW * 0.92) / W;
      for (let i = 0; i < deerCount; i++) {
        const d = DEER_POOL[i];
        const rx = clamp(Math.max(d.x, minDeerX + (i % 7) * 0.015), 0.24, 0.92);
        const px = rx * W;
        const py = d.y * H;
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = '#8b4d1b';
        ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, -3.5, 2.5, 0, Math.PI * 2); ctx.fill();
        /* 梅花白點 */
        ctx.fillStyle = '#fff5dc';
        ctx.fillRect(-2, -1.5, 1.5, 1.5);
        ctx.fillRect(1, 0, 1.5, 1.5);
        ctx.restore();
      }

      /* 區域地景標題 */
      ctx.font = '700 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText('臺灣海峽', seaW * 0.5, horizonY + 26);
      ctx.fillStyle = '#0f3644';
      ctx.fillText('臺灣海峽', seaW * 0.5, horizonY + 26);

      ctx.strokeText('淺山與山區（鹿群退守處）', mtnX + (W - mtnX) * 0.5, horizonY + 26);
      ctx.fillStyle = '#154734';
      ctx.fillText('淺山與山區（鹿群退守處）', mtnX + (W - mtnX) * 0.5, horizonY + 26);

      /* 1636–1659 真實鹿皮出口張數浮動小脈衝圖（右下方海平面上，不能改的史料紀錄） */
      const boxW = Math.min(310, W * 0.42), boxH = 74;
      const bx = W - boxW - 14, by = H - boxH - 80;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = '#cad8d8';
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);
      ctx.font = '700 12px "Noto Sans TC", sans-serif';
      ctx.fillStyle = '#6b4500';
      ctx.textAlign = 'left';
      ctx.fillText('史料不能改：1636–59 運日鹿皮（最高 151,980 張）', bx + 8, by + 16);
      const bw = (boxW - 16) / SKINS.length;
      const curYr = Math.floor(year);
      SKINS.forEach(([sy, sv], i) => {
        const bh = Math.max(3, (sv / 155000) * 44);
        ctx.fillStyle = sy === curYr ? '#c93b22' : (sy === 1637 ? '#b87600' : '#4a8599');
        ctx.fillRect(bx + 8 + i * bw, by + boxH - 8 - bh, Math.max(2, bw - 2), bh);
      });
      ctx.restore();

      ctx.restore();
    }

    const loop = U4Stage.createLoop(stage, dt => {
      animT += dt;
      if (!U4_RM()) {
        DEER_POOL.forEach(d => {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < 0.24 || d.x > 0.90) d.vx *= -1;
          if (d.y < 0.36 || d.y > 0.80) d.vy *= -1;
        });
      }
      if (rate !== 0) {
        year += dt * 3.4 * rate;
        if (year >= 1683) { year = 1683; transport.setRate(0); }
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

    renderPacht();
    updateHUD();
    draw();
  })();
})();
