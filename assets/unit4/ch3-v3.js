/* 第四單元第三章（v3.1）：西拉雅村社與荷蘭人的「鑲銀藤杖」（#c3-power）
   依老師意見：
   - 刪除 #rulers 全島縮時
   - 郭懷一事件移至第四章與蔗糖帳本合併（#sugar-kuo）
   - 拿掉「統治力百分比」「約管幾人」等非史料精確數字，只用有紀錄的村社、地方會議、年份
   出處：周婉窈《少年臺灣史》第二篇 2〈濱田彌兵衛事件〉；李文成《上癮臺灣史》02。 */
(function () {
  'use strict';
  if (typeof U4Stage === 'undefined' || typeof RELIEF === 'undefined') return;

  const stage = $('#c3bStage');
  const cv = $('#c3bCv');
  if (!stage || !cv) return;

  const ctx = cv.getContext('2d');
  const twImg = U4Stage.loadImg(RELIEF.tw.src, () => draw());

  const CROP = [119.95, 120.72, 22.86, 23.33];
  const VOC_POLY = [[120.08, 22.94], [120.39, 22.97], [120.41, 23.16], [120.32, 23.25], [120.13, 23.22], [120.10, 23.06]];

  const NODES = [
    { id: 'xingang', name: '新港社', short: '新港社', lon: 120.296, lat: 23.070, mtn: false,
      note: '離大員最近的大社；1627 年 16 名族人跟日本船長赴日本見將軍，想請日本幫忙抗衡荷蘭人；後來最早學用羅馬字寫契約（新港文書）。' },
    { id: 'baccluan', name: '目加溜灣社（今善化）', short: '目加溜灣社', lon: 120.302, lat: 23.132, mtn: false,
      note: '西拉雅五大社之一；1635 年以後被迫參加赤崁「地方會議」，領取鑲銀藤杖與公司合作。' },
    { id: 'soulang', name: '蕭壠社（今佳里）', short: '蕭壠社', lon: 120.175, lat: 23.168, mtn: false,
      note: '西拉雅五大社之一；荷蘭東印度公司曾徵召蕭壠社等村社的壯丁參與軍事行動。' },
    { id: 'mattau', name: '麻豆社', short: '麻豆社', lon: 120.248, lat: 23.192, mtn: false,
      note: '很會打仗，荷蘭人剛來時曾殲滅一整隊荷軍；1635 年南臺灣流行傳染病後遭荷軍攻打，頭目被殺，換上願意服從的人。' },
    { id: 'tavocan', name: '大目降社（今新化）', short: '大目降社', lon: 120.335, lat: 23.025, mtn: false,
      note: '鄰近淺山丘陵，原本與平原及山區村社平等交換與結盟。' },
    { id: 'mountain', name: '山裡的社', short: '山區與東部村社', lon: 120.565, lat: 23.135, mtn: true,
      note: '代表山區與東部許多村社：地勢險峻，荷蘭東印度公司一直管不到，始終維持自己的生活與秩序。' }
  ];

  const LINKS = [
    ['xingang', 'baccluan'], ['baccluan', 'soulang'], ['soulang', 'mattau'],
    ['xingang', 'tavocan'], ['baccluan', 'tavocan'], ['tavocan', 'mountain'], ['mattau', 'mountain']
  ];

  const VOC_POS = { lon: 120.160, lat: 23.002 }; // 大員・赤崁
  const JP_POS = { lon: 120.030, lat: 23.275 };

  let year = 1620;
  let caneReach = 0; // 0 (1624 前自主) -> 1 (1635 地方會議與鑲銀藤杖)
  let selectedId = 'xingang';
  let japanTrip = 0;
  let proj = null;
  let W = 0, H = 0, DPR = 1;
  let draggingCane = false;

  const elYear = $('#c3bYear');
  const elToast = $('#c3bToast');
  const elHud = $('#c3bHud');
  const elCue = $('#c3bCue');
  const chipBtns = $$('#c3bChips button');

  const ribbon = U4Stage.mountRibbon($('#c3bRibbon'), {
    min: 1620, max: 1636, initial: 1620, step: 1,
    label: '1620 到 1636 年臺南平原西拉雅村社與地方會議年份',
    format: v => `${Math.floor(v)} 年`,
    marks: [
      { v: 1624, label: '1624 荷蘭進駐大員' },
      { v: 1627, label: '1627 新港社 16 人赴日', hi: true },
      { v: 1635, label: '1635 攻打麻豆社與地方會議', hi: true }
    ],
    onStart: () => { if (elCue) elCue.classList.add('st-gone'); },
    onInput: v => {
      year = v;
      caneReach = clamp((year - 1624) / 11, 0, 1);
      updateHUD();
      draw();
    }
  });

  function jumpTo(yr, triggerJapan) {
    year = yr;
    caneReach = clamp((year - 1624) / 11, 0, 1);
    ribbon.set(year);
    if (elCue) elCue.classList.add('st-gone');
    if (triggerJapan) {
      selectedId = 'xingang';
      japanTrip = U4_RM() ? 0.9 : 0.01;
      if (!U4_RM()) loop.start();
    } else if (yr >= 1635) {
      selectedId = 'mattau';
      japanTrip = 0;
    } else {
      japanTrip = 0;
    }
    updateHUD();
    draw();
  }

  chipBtns.forEach(b => {
    b.addEventListener('click', () => {
      const yr = +b.dataset.y;
      jumpTo(yr, yr === 1627);
    });
  });

  function canePosPx() {
    if (!proj) return [120, 300];
    const p0 = proj.P(VOC_POS.lon, VOC_POS.lat);
    const p1 = proj.P(120.30, 23.12);
    return [p0[0] + (p1[0] - p0[0]) * caneReach, p0[1] + (p1[1] - p0[1]) * caneReach];
  }

  /* 直接在平原地圖上拖曳「鑲銀藤杖」，或點村社查看紀錄 */
  cv.addEventListener('pointerdown', e => {
    if (!proj) return;
    const r = cv.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    const cp = canePosPx();
    if (Math.hypot(mx - cp[0], my - cp[1]) < 46) {
      draggingCane = true;
      if (elCue) elCue.classList.add('st-gone');
      if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      return;
    }
    for (const n of NODES) {
      const p = proj.P(n.lon, n.lat);
      if (Math.hypot(mx - p[0], my - p[1]) < 26) {
        selectedId = n.id;
        if (elCue) elCue.classList.add('st-gone');
        updateHUD();
        draw();
        return;
      }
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
    year = 1624 + caneReach * 11.5;
    ribbon.set(year);
    updateHUD();
    draw();
  });

  const stopCane = () => { draggingCane = false; };
  cv.addEventListener('pointerup', stopCane);
  cv.addEventListener('pointercancel', stopCane);

  function villageStatus(n) {
    if (n.mtn) return { cls: 'free', txt: '公司管不到' };
    if (year < 1624) return { cls: 'free', txt: '各自自主・平等往來' };
    if (year < 1635) {
      if (n.id === 'xingang' && year >= 1627 && year < 1630) return { cls: 'fight', txt: '1627 赴日借力' };
      if (n.id === 'mattau') return { cls: 'fight', txt: '武力抵抗荷軍' };
      return { cls: 'free', txt: '與荷蘭周旋中' };
    }
    if (n.id === 'mattau') return { cls: 'fight', txt: '1635 戰敗・被迫服從' };
    if (n.id === 'soulang') return { cls: 'meet', txt: '地方會議・曾被徵壯丁' };
    return { cls: 'meet', txt: '參加赤崁地方會議' };
  }

  function updateHUD() {
    const yr = Math.floor(year);
    if (elYear) elYear.textContent = yr < 1624 ? '1624 年以前' : `${yr} 年`;

    chipBtns.forEach(b => {
      const y = +b.dataset.y;
      const active = (y === 1620 && yr < 1624) || (y === 1627 && yr >= 1624 && yr < 1635) || (y === 1635 && yr >= 1635);
      b.setAttribute('aria-pressed', String(active));
    });

    if (elToast) {
      if (year < 1624) {
        elToast.innerHTML = '<strong>荷蘭人來以前（村社自主）</strong>：西拉雅五大社各自有頭目，彼此平等往來、交換、結盟，有時也會打仗，沒有哪一個社管另一個社。';
      } else if (year < 1635) {
        if (yr >= 1627 && yr <= 1629) {
          elToast.innerHTML = '<strong>1627 年新港社赴日本借力</strong>：16 名新港社族人跟日本船長到日本見將軍，想請日本幫忙抗衡荷蘭人；麻豆社也曾殲滅一整隊荷軍。';
        } else {
          elToast.innerHTML = '<strong>1624 年荷蘭東印度公司進駐大員</strong>：公司在村社上面多加了一層管理；把「鑲銀藤杖」往內陸拉，看平原村社的關係怎麼改變。';
        }
      } else {
        elToast.innerHTML = '<strong>1635 年攻打麻豆社與地方會議</strong>：傳染病使年輕勇士死亡，荷軍徵召蕭壠社等壯丁攻打麻豆社、殺頭目。服從的社每年赴赤崁參加「地方會議」領鑲銀藤杖，但山區與東部始終管不到。';
      }
    }

    if (elHud) {
      const selNode = NODES.find(x => x.id === selectedId) || NODES[0];
      elHud.innerHTML =
        `<div class="st-hud-title">有紀錄的村社與地方會議</div>` +
        `<div class="st-hud-sub">點選村社看史實紀錄（只列有紀錄的村社與年份）：</div>` +
        `<ul class="c3p-list">` +
          NODES.map(n => {
            const st = villageStatus(n);
            return `<li><button type="button" class="c3p-vrow${n.id === selectedId ? ' sel' : ''}" data-id="${n.id}">` +
              `<span class="c3p-vname">${n.short}</span>` +
              `<span class="c3p-vtag ${st.cls}">${st.txt}</span>` +
            `</button></li>`;
          }).join('') +
        `</ul>` +
        `<div class="c3p-vdetail"><b>${selNode.name}</b>${selNode.note}</div>`;
    }
  }

  if (elHud) {
    elHud.addEventListener('click', e => {
      const b = e.target.closest('.c3p-vrow');
      if (!b) return;
      selectedId = b.dataset.id;
      updateHUD();
      draw();
    });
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

    proj = U4Stage.makeReliefProjector(RELIEF.tw, CROP, W, H, 0.04);
    if (twImg.complete && twImg.naturalWidth) {
      const ir = proj.imgRect();
      ctx.drawImage(twImg, ir.x, ir.y, ir.w, ir.h);
    }

    const vocP = proj.P(VOC_POS.lon, VOC_POS.lat);

    /* 荷蘭公司平原勢力示意覆蓋（僅平原，始終被東邊淺山擋住） */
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

    const nodeMap = {};
    NODES.forEach(n => { nodeMap[n.id] = proj.P(n.lon, n.lat); });

    /* 村社原本平等往來連線 */
    LINKS.forEach(([aId, bId]) => {
      const a = nodeMap[aId], b = nodeMap[bId];
      const keepFull = aId === 'mountain' || bId === 'mountain';
      ctx.save();
      ctx.strokeStyle = keepFull ? 'rgba(0,158,115,0.72)' : `rgba(0,158,115,${(0.75 * (1 - caneReach * 0.8)).toFixed(2)})`;
      ctx.lineWidth = keepFull ? 2.4 : 2.5 * (1 - caneReach * 0.5);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.restore();
    });

    /* 由上而下控制線（地方會議・鑲銀藤杖） */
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
    if (year >= 1634.5) {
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
      const t = japanTrip > 0 ? japanTrip : clamp((year - 1626.5) / 2.2, 0.25, 0.92);
      const sx = xg[0] + (jp[0] - xg[0]) * t;
      const sy = xg[1] + (jp[1] - xg[1]) * t;
      ctx.save();
      ctx.fillStyle = ZH;
      ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 12px "Noto Sans TC", sans-serif';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText('1627 新港社 16 人赴日見將軍', sx + 10, sy - 6);
      ctx.fillStyle = '#005587';
      ctx.fillText('1627 新港社 16 人赴日見將軍', sx + 10, sy - 6);
      ctx.restore();
    }

    /* 繪製 6 個村社節點 */
    NODES.forEach(n => {
      const p = nodeMap[n.id];
      const subdued = !n.mtn && caneReach > 0.72;
      const mattauHit = n.id === 'mattau' && year >= 1635;
      const isSel = n.id === selectedId;
      ctx.save();
      if (isSel) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], n.mtn ? 15 : 13.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#10313b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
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
      ctx.strokeText(n.short, lx, ly);
      ctx.fillStyle = n.mtn ? '#005e44' : '#10313b';
      ctx.fillText(n.short, lx, ly);

      if (n.mtn && caneReach > 0.45) {
        ctx.font = '700 12px "Noto Sans TC", sans-serif';
        ctx.strokeText('地勢險峻，公司管不到', p[0], p[1] + 24);
        ctx.fillStyle = '#005e44';
        ctx.fillText('地勢險峻，公司管不到', p[0], p[1] + 24);
      }
      ctx.restore();
    });

    /* 大員・赤崁荷蘭據點 */
    ctx.save();
    ctx.translate(vocP[0], vocP[1]);
    ctx.fillStyle = NL; ctx.strokeStyle = '#10313b'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.font = '700 13px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.strokeText('荷蘭公司（大員・赤崁）', 0, 24);
    ctx.fillStyle = '#784800';
    ctx.fillText('荷蘭公司（大員・赤崁）', 0, 24);
    ctx.restore();

    /* 可直接拖曳的「鑲銀藤杖」手柄 */
    const cp = canePosPx();
    ctx.save();
    ctx.translate(cp[0], cp[1]);
    ctx.fillStyle = '#10313b';
    ctx.strokeStyle = '#E69F00';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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

    ctx.restore();
  }

  const loop = U4Stage.createLoop(stage, dt => {
    if (japanTrip > 0 && japanTrip < 1) {
      japanTrip = Math.min(1, japanTrip + dt * 0.55);
      draw();
      return japanTrip < 1;
    }
    return false;
  });

  U4Stage.syncCanvas(cv, (w, h, dpr) => {
    W = w; H = h; DPR = dpr;
    draw();
  });

  updateHUD();
  draw();
})();
