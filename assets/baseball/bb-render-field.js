/* bb-render-field.js — 1600x900 擊球後 3/4 俯視花蓮球場：野手追球、拋物線傳球、跑者衝壘與全壘打飛越外野牆 */
(function (root) {
  'use strict';

  const W = 1600;
  const H = 900;

  // 3/4 俯視球場透視投影：將球場公尺座標 (x: -95..+95, y: 0..135) 映射到 1600x900
  const HOME_PX = { x: 800, y: 816 };

  function fieldToPx(fx, fy) {
    // 透視收斂：越往外野（fy 越大）水平略微收窄、垂直略微壓縮
    const depth = Math.max(-0.08, Math.min(1.25, fy / 122));
    const persp = 1 - depth * 0.24;
    const px = HOME_PX.x + fx * 6.55 * persp;
    const py = HOME_PX.y - Math.pow(Math.max(0, fy), 0.94) * 5.75;
    return { x: px, y: py, scale: 1.0 - depth * 0.36 };
  }

  let fieldBgCache = null;

  function buildFieldBackdrop() {
    if (typeof document === 'undefined') return null;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const ctx = off.getContext('2d');

    // 1. 頂部天空與遠方中央山脈（與投打畫面連貫的花蓮白天氛圍）
    const sky = ctx.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, '#2c7cd6');
    sky.addColorStop(1, '#bfe3fa');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 220);

    // 遠近山脈兩層
    ctx.fillStyle = '#7ea3c1';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    [[140, 120], [320, 148], [520, 92], [740, 134], [960, 88], [1180, 136], [1420, 102], [1600, 140]]
      .forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(W, 210);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#437365';
    ctx.beginPath();
    ctx.moveTo(0, 225);
    [[200, 162], [460, 178], [760, 146], [1080, 172], [1360, 148], [1600, 174]]
      .forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(W, 225);
    ctx.closePath();
    ctx.fill();

    // 2. 球場外圍深綠草坡與看台背景
    ctx.fillStyle = '#253647';
    ctx.fillRect(0, 188, W, H - 188);

    // 外野看台觀眾色點（扇形上方）
    const crowdColors = ['#e05a47', '#f2c14e', '#4aa3df', '#f4f6f8', '#2a9d8f', '#d97a29'];
    let seed = 99;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let y = 196; y < 270; y += 11) {
      for (let x = 30; x < W - 30; x += 16) {
        if (rand() < 0.28) continue;
        ctx.fillStyle = crowdColors[Math.floor(rand() * crowdColors.length)];
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. 球場扇形外野牆與紅土警戒道
    const fencePts = [];
    for (let deg = -48; deg <= 48; deg += 3) {
      const dist = 120 - (Math.abs(deg) / 45) * 22;
      const rad = deg * Math.PI / 180;
      fencePts.push(fieldToPx(dist * Math.sin(rad), dist * Math.cos(rad)));
    }

    // 全壘打牆體（深綠牆面）
    ctx.fillStyle = '#144532';
    ctx.beginPath();
    ctx.moveTo(fencePts[0].x, fencePts[0].y - 26);
    fencePts.forEach(p => ctx.lineTo(p.x, p.y - 26));
    for (let i = fencePts.length - 1; i >= 0; i--) ctx.lineTo(fencePts[i].x, fencePts[i].y + 4);
    ctx.closePath();
    ctx.fill();

    // 黃色全壘打頂線
    ctx.strokeStyle = '#f2c12e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    fencePts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y - 26) : ctx.lineTo(p.x, p.y - 26)));
    ctx.stroke();

    // 牆面「海佃地圖」「400」「325」字樣
    ctx.fillStyle = 'rgba(244,248,250,0.9)';
    ctx.font = '800 16px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    const midWall = fieldToPx(0, 120);
    const leftWall = fieldToPx(-34, 104);
    const rightWall = fieldToPx(34, 104);
    ctx.fillText('400  花蓮球場', midWall.x, midWall.y - 11);
    ctx.fillText('海佃地圖', leftWall.x - 10, leftWall.y - 14);
    ctx.fillText('海佃地圖', rightWall.x + 10, rightWall.y - 14);

    // 4. 扇形草皮與紅土警戒道
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(HOME_PX.x, HOME_PX.y + 52);
    fencePts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = '#a86b42'; // 警戒道底色
    ctx.fill();
    ctx.clip();

    // 內縮 6m 的修剪草皮扇形
    ctx.beginPath();
    ctx.moveTo(HOME_PX.x, HOME_PX.y + 48);
    for (let deg = -48; deg <= 48; deg += 3) {
      const dist = 114 - (Math.abs(deg) / 45) * 21;
      const rad = deg * Math.PI / 180;
      const p = fieldToPx(dist * Math.sin(rad), dist * Math.cos(rad));
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = '#3c8f44';
    ctx.fill();

    // 修剪草皮棋盤斜紋
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < W; x += 68) {
      ctx.fillRect(x, 180, 34, H);
    }
    ctx.restore();

    // 5. 內野紅土大扇形
    const p1B = fieldToPx(19.4, 19.4);
    const p2B = fieldToPx(0, 38.8);
    const p3B = fieldToPx(-19.4, 19.4);
    const pHome = fieldToPx(0, 0);
    const pMound = fieldToPx(0, 18.4);

    ctx.fillStyle = '#c58851';
    ctx.beginPath();
    ctx.moveTo(pHome.x, pHome.y + 26);
    ctx.lineTo(p1B.x + 48, p1B.y + 8);
    ctx.quadraticCurveTo(p2B.x, p2B.y - 68, p3B.x - 48, p3B.y + 8);
    ctx.closePath();
    ctx.fill();

    // 內野草皮鑽石
    ctx.fillStyle = '#479f50';
    ctx.beginPath();
    ctx.moveTo(pHome.x, pHome.y - 24);
    ctx.lineTo(p1B.x - 26, p1B.y);
    ctx.lineTo(p2B.x, p2B.y + 22);
    ctx.lineTo(p3B.x + 26, p3B.y);
    ctx.closePath();
    ctx.fill();

    // 投手丘
    ctx.fillStyle = '#cc905a';
    ctx.beginPath();
    ctx.ellipse(pMound.x, pMound.y, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pMound.x - 8, pMound.y - 2, 16, 4);

    // 白色界線與左右全壘打標竿
    const foulL = fieldToPx(-69.3, 69.3);
    const foulR = fieldToPx(69.3, 69.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pHome.x, pHome.y); ctx.lineTo(foulL.x, foulL.y);
    ctx.moveTo(pHome.x, pHome.y); ctx.lineTo(foulR.x, foulR.y);
    ctx.stroke();

    // 黃色全壘打標竿
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(foulL.x, foulL.y); ctx.lineTo(foulL.x, foulL.y - 95);
    ctx.moveTo(foulR.x, foulR.y); ctx.lineTo(foulR.x, foulR.y - 95);
    ctx.stroke();

    // 四個壘包
    const drawBase = (pt) => {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(13, 0); ctx.lineTo(0, 10); ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawBase(p1B);
    drawBase(p2B);
    drawBase(p3B);
    drawBase(pHome);

    return off;
  }

  // 繪製 3/4 俯視 Q 版球員（帶奔跑擺腿與陰影）
  function drawMiniPlayer(ctx, fx, fy, jersey, accent, isRunning, now, phaseOffset, label) {
    const pt = fieldToPx(fx, fy);
    const s = pt.scale;
    const stride = isRunning ? Math.sin(now * 0.022 + (phaseOffset || 0)) * 7 * s : 0;

    ctx.save();
    ctx.translate(pt.x, pt.y);
    // 地面柔影
    ctx.fillStyle = 'rgba(15,23,36,0.34)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 14 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 雙腿
    ctx.strokeStyle = '#f4f5f7';
    ctx.lineWidth = 5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -12 * s); ctx.lineTo(-4 * s - stride * 0.5, 0);
    ctx.moveTo(4 * s, -12 * s);  ctx.lineTo(4 * s + stride * 0.5, 0);
    ctx.stroke();

    // 身體球衣
    ctx.fillStyle = jersey;
    ctx.strokeStyle = '#18222e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10 * s, -30 * s, 20 * s, 20 * s, 5 * s);
    ctx.fill();
    ctx.stroke();
    // 滾邊
    ctx.fillStyle = accent;
    ctx.fillRect(-10 * s, -22 * s, 20 * s, 3.5 * s);

    // 頭部與球帽
    ctx.fillStyle = '#efc39c';
    ctx.beginPath();
    ctx.arc(0, -39 * s, 9.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = jersey;
    ctx.beginPath();
    ctx.arc(0, -41 * s, 10 * s, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.fillStyle = 'rgba(13,20,30,0.78)';
      ctx.beginPath();
      ctx.roundRect(-24, 7, 48, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 17);
    }
    ctx.restore();
  }

  // 壘包座標（公尺）
  const BASE_COORDS = [
    { x: 0, y: 0 },       // Home
    { x: 19.4, y: 19.4 }, // 1B
    { x: 0, y: 38.8 },    // 2B
    { x: -19.4, y: 19.4 },// 3B
    { x: 0, y: 0 }        // Home again
  ];

  function sampleRunnerPath(startBase, basesMoved, progress) {
    const total = Math.max(0.01, basesMoved);
    const cur = startBase + total * Math.min(1, Math.max(0, progress));
    const seg = Math.min(3, Math.floor(cur));
    const frac = cur - seg;
    const a = BASE_COORDS[seg];
    const b = BASE_COORDS[seg + 1];
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac
    };
  }

  function render(ctx, game, anim, now, reducedMotion) {
    if (!fieldBgCache) fieldBgCache = buildFieldBackdrop();
    if (fieldBgCache) ctx.drawImage(fieldBgCache, 0, 0);

    const Engine = root.BBEngine;
    const Phys = root.BBPhysics;
    const offTeam = Engine.getOffense(game);
    const defTeam = Engine.getDefense(game);

    const t = Math.min(1, Math.max(0, anim.t || 0));
    const hit = anim.swing || { battedType: 'fly', distanceM: 75, sprayAngle: 0, launchAngle: 22 };
    const field = anim.field || { result: '1B', fielderPos: 'CF', landing: { x: 0, y: 75 }, bases: 1 };
    const isHR = field.result === 'HR';

    // 階段拆解：0..0.58 球飛向落點＋野手追球；0.58..1.00 野手傳球回內野／全壘打繞壘
    const flightT = Math.min(1, t / 0.58);
    const throwT = t > 0.58 ? (t - 0.58) / 0.42 : 0;

    // 1. 畫全部 9 位守備員（追球野手向落點衝刺）
    const activePos = field.fielderPos || 'CF';
    for (const [pos, home] of Object.entries(Phys.FIELDER_HOME)) {
      let fx = home.x;
      let fy = home.y;
      let running = false;
      if (pos === activePos && !isHR) {
        const chaseU = Math.min(1, flightT * 1.05);
        fx = home.x + (field.landing.x - home.x) * chaseU;
        fy = home.y + (field.landing.y - home.y) * chaseU;
        running = chaseU < 0.98;
      }
      drawMiniPlayer(ctx, fx, fy, defTeam.jerseyBg, defTeam.jerseyAccent, running, now, pos.charCodeAt(0));
    }

    // 2. 畫跑者（打者＋原本壘上跑者）
    const runnerAdvance = isHR ? 4 : Math.max(1, field.bases || 1);
    const runProgress = isHR ? Math.min(1, t * 1.02) : Math.min(1, t * 1.15);
    const batterPos = sampleRunnerPath(0, runnerAdvance, runProgress);
    drawMiniPlayer(ctx, batterPos.x, batterPos.y, offTeam.jerseyBg, offTeam.jerseyAccent, runProgress < 0.98, now, 1, anim.batterName);

    if (anim.prevBases) {
      anim.prevBases.forEach((r, idx) => {
        if (!r) return;
        const pos = sampleRunnerPath(idx + 1, Math.min(4 - (idx + 1), runnerAdvance), runProgress);
        drawMiniPlayer(ctx, pos.x, pos.y, offTeam.jerseyBg, offTeam.jerseyAccent, runProgress < 0.98, now, idx + 3);
      });
    }

    // 3. 球的飛行與拋物線傳球
    if (flightT < 1 || isHR) {
      const u = isHR ? Math.min(1, t / 0.65) : flightT;
      const land = isHR
        ? { x: field.landing.x * 1.25, y: Math.max(132, field.landing.y * 1.18) }
        : field.landing;
      const bx = land.x * u;
      const by = land.y * u;
      const pt = fieldToPx(bx, by);
      const peakH = isHR ? 240 : (hit.battedType === 'fly' ? 170 : hit.battedType === 'liner' ? 68 : 16);
      const elev = hit.battedType === 'grounder'
        ? Math.abs(Math.sin(u * Math.PI * 3)) * 14 * (1 - u * 0.5)
        : Math.sin(u * Math.PI) * peakH;

      // 落地前的尾跡
      ctx.save();
      ctx.strokeStyle = isHR ? 'rgba(255,216,77,0.72)' : 'rgba(255,255,255,0.52)';
      ctx.lineWidth = isHR ? 5 : 3;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const ui = (u * i) / 14;
        const p = fieldToPx(land.x * ui, land.y * ui);
        const ei = hit.battedType === 'grounder'
          ? Math.abs(Math.sin(ui * Math.PI * 3)) * 14 * (1 - ui * 0.5)
          : Math.sin(ui * Math.PI) * peakH;
        if (i === 0) ctx.moveTo(p.x, p.y - ei); else ctx.lineTo(p.x, p.y - ei);
      }
      ctx.stroke();
      ctx.restore();

      // 地面陰影
      ctx.fillStyle = 'rgba(15,23,36,0.34)';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 球體
      const r = isHR ? 9.5 : 8;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = isHR ? '#d97706' : '#c8372d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - elev, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 全壘打越牆瞬間慶祝煙火光點（prefers-reduced-motion 停用）
      if (isHR && u > 0.72 && !reducedMotion) {
        const burst = (u - 0.72) / 0.28;
        ctx.save();
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2;
          const dist = 18 + burst * 85;
          ctx.fillStyle = k % 2 === 0
            ? `rgba(255,216,77,${(1 - burst) * 0.95})`
            : `rgba(255,120,75,${(1 - burst) * 0.9})`;
          ctx.beginPath();
          ctx.arc(pt.x + Math.cos(ang) * dist, pt.y - elev + Math.sin(ang) * dist, 5.5 * (1 - burst * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (throwT > 0 && !field.caughtInAir) {
      // 野手拋物線傳球回內野（一壘或二壘）
      const dest = (field.result === 'OUT_GROUND' || field.result === 'ERR')
        ? BASE_COORDS[1]
        : BASE_COORDS[2];
      const tx = field.landing.x + (dest.x - field.landing.x) * throwT;
      const ty = field.landing.y + (dest.y - field.landing.y) * throwT;
      const pt = fieldToPx(tx, ty);
      const elev = Math.sin(throwT * Math.PI) * 58;

      ctx.strokeStyle = 'rgba(255,232,128,0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      const p0 = fieldToPx(field.landing.x, field.landing.y);
      const p1 = fieldToPx(dest.x, dest.y);
      ctx.moveTo(p0.x, p0.y - 16);
      ctx.quadraticCurveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - 80, p1.x, p1.y - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c8372d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - 16 - elev, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 全壘打頂部橫幅提示（可按任意鍵跳過繞壘）
    if (isHR) {
      ctx.save();
      ctx.fillStyle = 'rgba(13,20,30,0.82)';
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 250, 128, 500, 68, 34);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd84d';
      ctx.font = '900 32px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`全壘打！飛行 ${hit.distanceM || 118} 公尺`, W / 2, 162);
      ctx.restore();
    }
  }

  const BBRenderField = {
    W,
    H,
    fieldToPx,
    render
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBRenderField;
  } else {
    root.BBRenderField = BBRenderField;
  }
})(typeof window !== 'undefined' ? window : globalThis);
