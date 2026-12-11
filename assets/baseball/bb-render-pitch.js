/* bb-render-pitch.js — 1600x900 投打對決視角：花蓮日間球場、四層中央山脈、1:4 關節 Q 版球員、四段投球、三段揮棒與投球準度條 */
(function (root) {
  'use strict';

  const W = 1600;
  const H = 900;

  // 好球帶（1600x900 邏輯座標，教室遠看清晰）
  const ZONE = { cx: 800, cy: 618, hw: 102, hh: 124 };

  // 離屏快取靜態球場背景（保持整合顯卡穩定 60fps）
  let bgCache = null;

  function normToZonePx(nx, ny) {
    return {
      x: ZONE.cx + nx * ZONE.hw,
      y: ZONE.cy - ny * ZONE.hh
    };
  }

  function zonePxToNorm(px, py) {
    return {
      x: Math.max(-1.65, Math.min(1.65, (px - ZONE.cx) / ZONE.hw)),
      y: Math.max(-1.65, Math.min(1.65, (ZONE.cy - py) / ZONE.hh))
    };
  }

  function buildStaticBackdrop() {
    if (typeof document === 'undefined') return null;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const ctx = off.getContext('2d');

    // 1. 花蓮日間晴朗天空
    const sky = ctx.createLinearGradient(0, 0, 0, 390);
    sky.addColorStop(0, '#2a7bd6');
    sky.addColorStop(0.55, '#6cb9f2');
    sky.addColorStop(0.88, '#bce2fa');
    sky.addColorStop(1, '#e6f3f5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 390);

    // 柔光白雲
    const drawCloud = (cx, cy, s) => {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 88 * s, 24 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 48 * s, cy + 6 * s, 56 * s, 19 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 52 * s, cy + 5 * s, 62 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawCloud(260, 108, 1.15);
    drawCloud(690, 82, 0.9);
    drawCloud(1140, 118, 1.25);
    drawCloud(1460, 88, 0.85);

    // 2. 四層中央山脈（遠山淡藍紫 → 近山蒼翠，呈現花蓮縱谷景深）
    const drawMountainLayer = (pts, fill, highlight) => {
      ctx.beginPath(); ctx.moveTo(0, 395);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(W, 395);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (highlight) {
        ctx.strokeStyle = highlight; ctx.lineWidth = 2;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
      }
    };

    // 第 1 層：最遠中央山脈主稜（淡青灰藍）
    drawMountainLayer(
      [[0, 275], [140, 205], [290, 232], [450, 162], [620, 212], [790, 148], [970, 198], [1160, 152], [1340, 204], [1500, 174], [1600, 220]],
      '#86a8c6', 'rgba(230,244,255,0.45)'
    );
    // 第 2 層：中遠層山脈
    drawMountainLayer(
      [[0, 298], [180, 240], [360, 266], [530, 206], [710, 250], [880, 196], [1070, 242], [1250, 208], [1430, 248], [1600, 224]],
      '#618ca3', 'rgba(195,228,242,0.3)'
    );
    // 第 3 層：近山丘陵
    drawMountainLayer(
      [[0, 326], [190, 278], [410, 298], [610, 256], [820, 286], [1040, 252], [1260, 288], [1460, 264], [1600, 294]],
      '#427366', null
    );
    // 第 4 層：球場外圍綠帶樹林
    drawMountainLayer(
      [[0, 352], [120, 328], [280, 340], [490, 318], [720, 336], [960, 316], [1200, 334], [1420, 320], [1600, 342]],
      '#2f5e4d', null
    );

    // 3. 球場高架燈柱（左右各兩座）
    const drawTower = (x, baseY, h, tilt) => {
      ctx.save(); ctx.strokeStyle = '#334657'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, baseY);
      ctx.lineTo(x + tilt, baseY - h);
      ctx.stroke();
      // 燈架
      const lx = x + tilt;
      const ly = baseY - h;
      ctx.fillStyle = '#253544';
      ctx.fillRect(lx - 32, ly - 16, 64, 24);
      ctx.fillStyle = '#f8f6e8';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(lx - 26 + i * 14, ly - 11, 10, 13);
      }
      ctx.restore();
    };
    drawTower(165, 360, 195, 10);
    drawTower(440, 345, 165, 6);
    drawTower(1160, 345, 165, -6);
    drawTower(1435, 360, 195, -10);

    // 4. 外野看台與左右內野看台
    ctx.fillStyle = '#293a4c';
    ctx.fillRect(0, 342, W, 62);
    // 看台階梯線
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
    for (let y = 352; y <= 394; y += 10) {
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // 靜態底層觀眾色塊（動態波浪於主繪圖層疊加）
    const crowdColors = ['#e05a47', '#f2c14e', '#4aa3df', '#f4f6f8', '#2a9d8f', '#d97a29', '#7b8fa1'];
    let seed = 42;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let row = 0; row < 4; row++) {
      const y = 350 + row * 12;
      for (let x = 14; x < W - 14; x += 15) {
        if (rand() < 0.22) continue;
        ctx.fillStyle = crowdColors[Math.floor(rand() * crowdColors.length)];
        ctx.beginPath(); ctx.arc(x + (rand() - 0.5) * 4, y, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. 外野全壘打牆 + 黃線 + 標語板（僅海佃地圖與球場字樣，無真實商業品牌）
    ctx.fillStyle = '#154734';
    ctx.fillRect(0, 398, W, 56);
    ctx.fillStyle = '#f2c12e';
    ctx.fillRect(0, 396, W, 6);
    // 牆面看板分隔
    const boards = [
      { x: 40,  w: 220, bg: '#133a2d', text: '花蓮棒球場' },
      { x: 300, w: 230, bg: '#163c5e', text: '海佃地圖' },
      { x: 640, w: 320, bg: '#12382b', text: '400  阿美族夢幻隊' },
      { x: 1070, w: 230, bg: '#163c5e', text: '海佃地圖' },
      { x: 1340, w: 220, bg: '#133a2d', text: '花蓮棒球場' }
    ];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const b of boards) {
      ctx.fillStyle = b.bg;
      ctx.fillRect(b.x, 408, b.w, 36);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, 408, b.w, 36);
      ctx.fillStyle = 'rgba(244,248,250,0.92)';
      ctx.font = '700 20px "Noto Sans TC", sans-serif';
      ctx.fillText(b.text, b.x + b.w / 2, 427);
    }
    // 左右 325 標示
    ctx.fillStyle = '#ffe169';
    ctx.font = '800 18px "Noto Sans TC", sans-serif';
    ctx.fillText('325', 22, 427);
    ctx.fillText('325', W - 22, 427);

    // 6. 警戒道紅土帶
    ctx.fillStyle = '#a86b42';
    ctx.fillRect(0, 454, W, 16);

    // 7. 透視修剪草皮條紋（外野 → 內野）
    const grassGrad = ctx.createLinearGradient(0, 470, 0, H);
    grassGrad.addColorStop(0, '#347d3d');
    grassGrad.addColorStop(0.55, '#42964a');
    grassGrad.addColorStop(1, '#2f7236');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, 470, W, H - 470);

    // 放射狀草皮割草條紋
    ctx.save(); ctx.beginPath();
    ctx.rect(0, 470, W, H - 470);
    ctx.clip();
    const vanishX = W / 2;
    const vanishY = 310;
    for (let i = -10; i <= 10; i++) {
      if (i % 2 !== 0) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.065)';
      ctx.beginPath(); ctx.moveTo(vanishX + i * 70, 470);
      ctx.lineTo(vanishX + (i + 1) * 70, 470);
      ctx.lineTo(vanishX + (i + 1) * 240, H);
      ctx.lineTo(vanishX + i * 240, H);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // 8. 內野紅土扇形與壘間通道
    const dirtGrad = ctx.createRadialGradient(800, 740, 80, 800, 620, 560);
    dirtGrad.addColorStop(0, '#d89f68');
    dirtGrad.addColorStop(0.6, '#c1834c');
    dirtGrad.addColorStop(1, '#a96d3c');
    ctx.fillStyle = dirtGrad;
    ctx.beginPath(); ctx.moveTo(0, 760);
    ctx.quadraticCurveTo(800, 520, W, 760);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath(); ctx.fill();

    // 內野草皮鑽石區（本壘與投手丘之間）
    const infieldGrass = ctx.createLinearGradient(0, 520, 0, 725);
    infieldGrass.addColorStop(0, '#469e4f');
    infieldGrass.addColorStop(1, '#398641');
    ctx.fillStyle = infieldGrass;
    ctx.beginPath(); ctx.moveTo(800, 515);
    ctx.lineTo(1280, 650);
    ctx.lineTo(800, 738);
    ctx.lineTo(320, 650);
    ctx.closePath(); ctx.fill();

    // 9. 投手丘（紅土小丘 + 投手板）
    const moundGrad = ctx.createRadialGradient(800, 558, 12, 800, 566, 98);
    moundGrad.addColorStop(0, '#e0ac78');
    moundGrad.addColorStop(0.72, '#be804a');
    moundGrad.addColorStop(1, '#9f6537');
    ctx.fillStyle = moundGrad;
    ctx.beginPath(); ctx.ellipse(800, 564, 96, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(774, 559, 52, 7);

    // 10. 白色界線、打擊區與本壘板
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(800, 816);
    ctx.lineTo(0, 620);
    ctx.moveTo(800, 816);
    ctx.lineTo(W, 620);
    ctx.stroke();

    // 本壘周圍紅土圓
    ctx.fillStyle = '#ca8d56';
    ctx.beginPath(); ctx.ellipse(800, 802, 220, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // 左右打擊區框線
    ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 4;
    ctx.strokeRect(592, 744, 134, 92);
    ctx.strokeRect(874, 744, 134, 92);

    // 本壘板（五角形）
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(762, 774);
    ctx.lineTo(838, 774);
    ctx.lineTo(834, 796);
    ctx.lineTo(800, 816);
    ctx.lineTo(766, 796);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // 11. 兩側邊緣微透本壘護網（增加現場轉播景深，絕不遮擋好球帶）
    ctx.save(); ctx.strokeStyle = 'rgba(15,23,36,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < 170; x += 22) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W - x, 0); ctx.lineTo(W - x, H); ctx.stroke();
    }
    ctx.restore();

    return off;
  }

  // 共用 1:4 比例原創 Q 版人偶輔助（非積木人、非大眼圓頭）
  function drawCapsule(ctx, x1, y1, x2, y2, w, color, outline) {
    ctx.save(); ctx.lineCap = 'round';
    if (outline) {
      ctx.strokeStyle = outline; ctx.lineWidth = w + 4;
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawRoundedTorso(ctx, cx, cy, w, h, fill, accent, fg, num) {
    ctx.save();
    const r = 10;
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, r);
    ctx.fill(); ctx.stroke();
    // 滾邊條紋
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - w * 0.14, cy - h / 2 + 2);
    ctx.lineTo(cx - w * 0.14, cy + h / 2 - 2);
    ctx.moveTo(cx + w * 0.14, cy - h / 2 + 2);
    ctx.lineTo(cx + w * 0.14, cy + h / 2 - 2);
    ctx.stroke();
    if (num != null) {
      ctx.fillStyle = fg;
      ctx.font = `900 ${Math.round(h * 0.44)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(num), cx, cy + 2);
    }
    ctx.restore();
  }

  // 繪製投手（1:4 比例 Q 版、4 段投球動作：抬腿 → 跨步 → 出手 → 收尾，左右投鏡像）
  function drawPitcher(ctx, pitcher, team, windupT, now) {
    const isLefty = pitcher && pitcher.throws === 'L';
    const dir = isLefty ? -1 : 1; // +1 右投（出手臂在畫面左側）, -1 左投
    const baseX = 800;
    const baseY = 556;
    const scale = 1.05;

    // 4 段動作關鍵姿勢內插
    let legLift = 0;      // 抬腿高度 0..1
    let stride = 0;       // 跨步前移 0..1
    let armCock = 0;      // 拉臂 0..1
    let armWhip = 0;      // 揮臂出手 0..1
    let bodyDrop = 0;     // 重心下壓 0..1

    if (windupT > 0) {
      if (windupT < 0.34) {
        const u = windupT / 0.34;
        legLift = Math.sin(u * Math.PI * 0.5);
        armCock = u * 0.35;
      } else if (windupT < 0.64) {
        const u = (windupT - 0.34) / 0.30;
        legLift = 1 - u * 0.7;
        stride = u;
        armCock = 0.35 + u * 0.65;
        bodyDrop = u * 0.75;
      } else if (windupT < 0.82) {
        const u = (windupT - 0.64) / 0.18;
        stride = 1;
        armCock = 1 - u;
        armWhip = u;
        bodyDrop = 0.75 + u * 0.25;
      } else {
        const u = (windupT - 0.82) / 0.18;
        stride = 1;
        armWhip = 1 + u * 0.25;
        bodyDrop = 1 - u * 0.2;
      }
    }

    const breathe = windupT === 0 ? Math.sin(now * 0.004) * 1.5 : 0;
    const px = baseX + stride * 4 * dir;
    const py = baseY + stride * 18 + bodyDrop * 7 + breathe;

    ctx.save(); ctx.translate(px, py);
    ctx.scale(scale, scale);

    // 地面方向性柔影
    ctx.fillStyle = 'rgba(18,28,36,0.34)';
    ctx.beginPath(); ctx.ellipse(6, 4, 34 + stride * 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    const jersey = (team && team.jerseyBg) || '#0c4ea2';
    const fg = (team && team.jerseyFg) || '#ffffff';
    const accent = (team && team.jerseyAccent) || '#e0352b';

    // 軸心腳（後腳）
    const pivotFootX = -11 * dir;
    const pivotFootY = -2 - Math.max(0, armWhip - 0.6) * 18;
    drawCapsule(ctx, -9 * dir, -34, pivotFootX, pivotFootY, 12, '#f4f5f7', '#18222e');
    drawCapsule(ctx, pivotFootX - 3, pivotFootY, pivotFootX + 6 * dir, pivotFootY + 2, 8, '#1e293b', null);

    // 自由腳（前腳抬腿 → 跨步）
    const freeHipX = 9 * dir;
    const freeKneeX = (14 + legLift * 14 + stride * 6) * dir;
    const freeKneeY = -22 - legLift * 22 + stride * 10;
    const freeFootX = (12 + legLift * 8 + stride * 12) * dir;
    const freeFootY = -2 - legLift * 24 + stride * 24;
    drawCapsule(ctx, freeHipX, -34, freeKneeX, freeKneeY, 12, '#f4f5f7', '#18222e');
    drawCapsule(ctx, freeKneeX, freeKneeY, freeFootX, freeFootY, 11, '#f4f5f7', '#18222e');
    drawCapsule(ctx, freeFootX - 3, freeFootY, freeFootX + 7 * dir, freeFootY + 2, 8, '#1e293b', null);

    // 身體球衣（1:4 比例）
    drawRoundedTorso(ctx, 0, -56, 38, 44, jersey, accent, fg, pitcher && pitcher.number);

    // 手套手
    const gloveX = (22 - armWhip * 16) * dir;
    const gloveY = -56 - legLift * 6 + armWhip * 12;
    drawCapsule(ctx, 16 * dir, -68, gloveX, gloveY, 9, jersey, '#18222e');
    ctx.fillStyle = '#8b4e24';
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(gloveX, gloveY, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 投球手（抬腿收手套 → 跨步拉弓 → 出手高壓甩臂）
    const shX = -16 * dir;
    const shY = -68;
    let handX = -8 * dir;
    let handY = -52;
    if (armCock > 0 && armWhip === 0) {
      handX = (-24 - armCock * 14) * dir;
      handY = -66 - armCock * 20;
    } else if (armWhip > 0) {
      const a = -Math.PI * 0.75 + armWhip * Math.PI * 1.15;
      handX = shX + Math.cos(a) * 34 * -dir;
      handY = shY + Math.sin(a) * 34;
    }
    drawCapsule(ctx, shX, shY, handX, handY, 9, jersey, '#18222e');
    // 手掌與尚未出手時的球
    ctx.fillStyle = '#efc39c';
    ctx.beginPath(); ctx.arc(handX, handY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (windupT > 0.05 && windupT < 0.72) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c8372d'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(handX, handY - 3, 5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // 頭部（1:4 比例，簡潔堅定眼神線）
    ctx.fillStyle = '#efc39c';
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -94, 17, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 球帽與帽簷
    ctx.fillStyle = jersey;
    ctx.beginPath(); ctx.arc(0, -98, 17.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-15, -101, 30, 5);

    // 俐落眼神線（非圓大眼）
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, -91); ctx.lineTo(-3, -91);
    ctx.moveTo(3, -91);  ctx.lineTo(8, -91);
    ctx.stroke();

    ctx.restore();
  }

  // 繪製打者（1:4 比例 Q 版、待機微晃、三段揮棒引棒/揮擊/收棒、短打預備姿勢）
  function drawBatter(ctx, batter, team, state, now) {
    const isLefty = batter && batter.bats === 'L';
    const side = isLefty ? 1 : -1; // -1 右打（站在畫面左側）, +1 左打（站在畫面右側）
    const bx = 800 + side * 195;
    const by = 805;

    const jersey = (team && team.jerseyBg) || '#132f57';
    const fg = (team && team.jerseyFg) || '#ffffff';
    const accent = (team && team.jerseyAccent) || '#d63b30';

    const swT = state.swingAnimT || 0; // 0 = 待機, 0..1 = 三段揮棒
    const isBunt = state.swingMode === 'bunt';
    const isPower = state.swingMode === 'power';
    const idleWaggle = swT === 0 ? Math.sin(now * 0.0055) : 0;

    // 計算揮棒角度（以打者肩膀為軸）
    let batAngle = -0.68 + idleWaggle * 0.07; // 待機高舉
    let torsoTwist = 0;
    let strideX = 0;
    let showBlur = false;

    if (isBunt && swT === 0) {
      batAngle = 0.05;
      torsoTwist = 0.25;
    } else if (swT > 0) {
      if (swT < 0.22) {
        const u = swT / 0.22;
        batAngle = -0.68 - u * 0.35; // 引棒蓄力
        strideX = u * 12;
      } else if (swT < 0.56) {
        const u = (swT - 0.22) / 0.34;
        batAngle = -1.03 + u * 2.65; // 揮擊橫掃好球帶
        torsoTwist = u * 0.7;
        strideX = 12 + u * 10;
        showBlur = u > 0.15 && u < 0.92;
      } else {
        const u = (swT - 0.56) / 0.44;
        batAngle = 1.62 + u * 0.38; // 收棒延伸
        torsoTwist = 0.7 - u * 0.15;
        strideX = 22;
      }
    }

    ctx.save(); ctx.translate(bx, by);
    // 左打者水平鏡像
    ctx.scale(isLefty ? -1 : 1, 1);

    // 地面柔影
    ctx.fillStyle = 'rgba(15,23,36,0.34)';
    ctx.beginPath(); ctx.ellipse(10, 6, 56, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 強振蓄力光暈（不遮視線）
    if (isPower && swT === 0) {
      ctx.strokeStyle = 'rgba(255,140,66,0.45)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(8, 4, 62, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 雙腿（棒球長褲 + 襪套 + 釘鞋）
    drawCapsule(ctx, -16, -66, -26, -4, 21, '#f4f5f7', '#18222e');
    drawCapsule(ctx, 14, -66, 24 + strideX, -4, 21, '#f4f5f7', '#18222e');
    // 釘鞋
    drawCapsule(ctx, -32, -2, -16, -2, 13, '#1e293b', null);
    drawCapsule(ctx, 18 + strideX, -2, 36 + strideX, -2, 13, '#1e293b', null);

    // 軀幹球衣（稍微側身面向本壘，背面清晰顯示背號）
    drawRoundedTorso(ctx, torsoTwist * 10, -112, 64, 80, jersey, accent, fg, batter && batter.number);

    // 頭部與打擊頭盔（含護耳）
    ctx.fillStyle = '#efc39c';
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(6 + torsoTwist * 6, -176, 28, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 頭盔
    ctx.fillStyle = jersey;
    ctx.beginPath(); ctx.arc(4 + torsoTwist * 6, -181, 29.5, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // 帽簷朝本壘
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.roundRect(14 + torsoTwist * 6, -184, 24, 9, 4);
    ctx.fill(); ctx.stroke();

    // 側面專注眼神線
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16 + torsoTwist * 6, -172);
    ctx.lineTo(25 + torsoTwist * 6, -172);
    ctx.stroke();

    // 手臂與球棒
    const handX = isBunt ? 46 : (16 + Math.sin(batAngle) * 28 + torsoTwist * 20);
    const handY = isBunt ? -128 : (-130 + Math.cos(batAngle) * 10);
    drawCapsule(ctx, -8, -132, handX, handY, 15, jersey, '#18222e');
    drawCapsule(ctx, 18, -128, handX + 4, handY + 4, 15, jersey, '#18222e');

    // 揮棒殘影弧線（揮擊段）
    if (showBlur && !state.reducedMotion) {
      ctx.save();
      const grad = ctx.createLinearGradient(handX, handY - 70, handX + 140, handY + 10);
      grad.addColorStop(0, 'rgba(255,244,196,0.0)');
      grad.addColorStop(0.5, isPower ? 'rgba(255,150,70,0.45)' : 'rgba(255,246,204,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.strokeStyle = grad; ctx.lineWidth = 26;
      ctx.beginPath(); ctx.arc(handX - 10, handY + 12, 118, -0.75, 0.55);
      ctx.stroke();
      ctx.restore();
    }

    // 木棒
    ctx.save(); ctx.translate(handX, handY);
    if (isBunt && swT === 0) {
      ctx.rotate(0.08);
      drawCapsule(ctx, -12, 0, 108, -6, 12, '#d49a56', '#18222e');
    } else {
      ctx.rotate(batAngle - 1.15);
      // 握把
      drawCapsule(ctx, 0, 0, 0, -34, 8, '#334155', '#18222e');
      // 棒身（漸粗）
      ctx.fillStyle = '#d9a05b';
      ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-4, -30);
      ctx.lineTo(-9, -122);
      ctx.quadraticCurveTo(0, -130, 9, -122);
      ctx.lineTo(4, -30);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // 打擊手套
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(handX, handY, 9, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  // 繪製蹲捕捕手（半透明前景，不遮擋好球帶）
  function drawCatcher(ctx, team, aimPx) {
    const cx = 800 + (aimPx ? (aimPx.x - 800) * 0.14 : 0);
    const cy = 875;
    const jersey = (team && team.jerseyBg) || '#0c4ea2';
    ctx.save(); ctx.globalAlpha = 0.86;
    // 護胸與蹲姿
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cx - 48, cy - 72, 96, 64, 18);
    ctx.fill(); ctx.stroke();
    // 護具條紋
    ctx.fillStyle = jersey;
    ctx.fillRect(cx - 34, cy - 58, 68, 12);
    ctx.fillRect(cx - 30, cy - 38, 60, 12);
    // 頭盔與面罩
    ctx.fillStyle = jersey;
    ctx.beginPath(); ctx.arc(cx, cy - 92, 26, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 捕手手套朝向進壘點
    const mx = aimPx ? cx + (aimPx.x - cx) * 0.35 : cx - 38;
    const my = aimPx ? Math.max(765, aimPx.y + 42) : 790;
    ctx.fillStyle = '#7c4522';
    ctx.beginPath(); ctx.arc(mx, my, 18, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 繪製飛行中的棒球（透視縮放、旋轉紅線、地面陰影、變化球微軌跡）
  function drawPitchBall(ctx, pitch, t, now) {
    if (!pitch || t < 0) return;
    const Phys = root.BBPhysics;
    const pos = Phys.samplePitchPos(pitch, t);
    const targetPx = normToZonePx(pos.x, pos.y);
    const startPx = { x: 800, y: 478 };
    const u = Math.min(1, Math.max(0, t));
    // 透視深度曲線
    const depth = Math.pow(u, 1.38);
    const bx = startPx.x + (targetPx.x - startPx.x) * depth;
    const by = startPx.y + (targetPx.y - startPx.y) * depth - Math.sin(u * Math.PI) * 18;
    const r = 5.5 + depth * 17.5;

    // 地面投影（幫助判斷高度與深度）
    const groundY = 562 + (785 - 562) * depth;
    ctx.fillStyle = `rgba(15,23,36,${0.14 + depth * 0.22})`;
    ctx.beginPath(); ctx.ellipse(bx, groundY, r * 1.15, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 變化球淡淡尾跡（最後 0.35 段清晰顯示折角）
    if (u > 0.12) {
      ctx.save(); ctx.strokeStyle = pitch.level > 0 ? 'rgba(255,245,180,0.42)' : 'rgba(255,255,255,0.34)'; ctx.lineWidth = Math.max(2, r * 0.55);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const ti = Math.max(0, u - i * 0.045);
        const pi = Phys.samplePitchPos(pitch, ti);
        const ppx = normToZonePx(pi.x, pi.y);
        const di = Math.pow(ti, 1.38);
        const tx = startPx.x + (ppx.x - startPx.x) * di;
        const ty = startPx.y + (ppx.y - startPx.y) * di - Math.sin(ti * Math.PI) * 18;
        if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 球體漸層
    ctx.save(); ctx.translate(bx, by);
    const ballGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.75, '#f0f2f5');
    ballGrad.addColorStop(1, '#c6ced8');
    ctx.fillStyle = ballGrad;
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 旋轉紅色縫線
    ctx.rotate(u * 14 + (now * 0.01));
    ctx.strokeStyle = '#cc2929'; ctx.lineWidth = Math.max(1.2, r * 0.12);
    ctx.beginPath(); ctx.arc(-r * 0.62, 0, r * 0.72, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.62, 0, r * 0.72, Math.PI - 0.75, Math.PI + 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // 好球帶外框（比賽中僅淡薄外框，教學／暫停時才顯示 3x3 格線）
  function drawStrikeZone(ctx, showGrid) {
    const x = ZONE.cx - ZONE.hw;
    const y = ZONE.cy - ZONE.hh;
    const w = ZONE.hw * 2;
    const h = ZONE.hh * 2;

    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.62)'; ctx.lineWidth = 2.2;
    ctx.strokeRect(x, y, w, h);

    // 四角 L 型準星刻痕
    const tick = 14;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(x, y + tick); ctx.lineTo(x, y); ctx.lineTo(x + tick, y);
    ctx.moveTo(x + w - tick, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + tick);
    ctx.moveTo(x, y + h - tick); ctx.lineTo(x, y + h); ctx.lineTo(x + tick, y + h);
    ctx.moveTo(x + w - tick, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - tick);
    ctx.stroke();

    if (showGrid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + (w * i) / 3, y); ctx.lineTo(x + (w * i) / 3, y + h);
        ctx.moveTo(x, y + (h * i) / 3); ctx.lineTo(x + w, y + (h * i) / 3);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 打擊游標（半透明橢圓 + 中心點）
  function drawBattingCursor(ctx, batter, state) {
    const Phys = root.BBPhysics;
    const mode = state.swingMode || 'normal';
    const rNorm = Phys.getCursorRadius(batter, mode);
    const px = normToZonePx(state.cursorX || 0, state.cursorY || 0);
    /* BB_LAB_V7 */
    const rx = state.labBatDimensions ? state.labBatDimensions.rx * ZONE.hw : rNorm * ZONE.hw * (mode === 'bunt' ? 1.45 : 1.18);
    const ry = state.labBatDimensions ? state.labBatDimensions.ry * ZONE.hh : rNorm * ZONE.hh * (mode === 'bunt' ? 0.52 : 0.72);

    const color = mode === 'power' ? '#ff7b47' : mode === 'bunt' ? '#51cf96' : '#ffd84d';
    ctx.save(); ctx.fillStyle = mode === 'power'
      ? 'rgba(255,123,71,0.18)'
      : mode === 'bunt'
        ? 'rgba(81,207,150,0.20)'
        : 'rgba(255,216,77,0.18)';
    ctx.strokeStyle = color; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(px.x, px.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 中心精準點
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#18222e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px.x, px.y, 6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 投球瞄準準星 + 投球準度條（按住移動指針，放開決定控球精準度）
  function drawPitchingOverlay(ctx, state) {
    const px = normToZonePx(state.aimX || 0, state.aimY || 0);
    ctx.save();
    // 準星
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px.x, px.y, 16, 0, Math.PI * 2);
    ctx.moveTo(px.x - 24, px.y); ctx.lineTo(px.x - 8, px.y);
    ctx.moveTo(px.x + 8, px.y);  ctx.lineTo(px.x + 24, px.y);
    ctx.moveTo(px.x, px.y - 24); ctx.lineTo(px.x, px.y - 8);
    ctx.moveTo(px.x, px.y + 8);  ctx.lineTo(px.x, px.y + 24);
    ctx.stroke();

    // 右側垂直投球力量／準度條
    const bx = ZONE.cx + ZONE.hw + 52;
    const by = ZONE.cy - ZONE.hh + 8;
    const bw = 28;
    const bh = ZONE.hh * 2 - 16;

    // 外框底板
    ctx.fillStyle = 'rgba(13,20,30,0.78)';
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx - 10, by - 34, bw + 20, bh + 64, 14);
    ctx.fill(); ctx.stroke();

    // 區段條（上下紅、中黃、中央綠金甜蜜點）
    ctx.fillStyle = '#c8372d';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#e69f00';
    ctx.fillRect(bx, by + bh * 0.20, bw, bh * 0.60);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(bx, by + bh * 0.40, bw, bh * 0.20);
    // 中心甜蜜線
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 3, by + bh * 0.50 - 2, bw + 6, 4);

    // 移動指針（pitchMeterPos ∈ [0, 1]，0.5 為正中央甜蜜點）
    const pos = typeof state.pitchMeterPos === 'number' ? state.pitchMeterPos : 0.5;
    const ny = by + pos * bh;
    ctx.fillStyle = state.pitchMeterActive ? '#ffd84d' : '#e2e8f0';
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 12, ny);
    ctx.lineTo(bx + 2, ny - 8);
    ctx.lineTo(bx + 2, ny + 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(bx - 2, ny - 3, bw + 4, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('控球', bx + bw / 2, by - 14);
    ctx.font = '700 15px "Noto Sans TC", sans-serif';
    ctx.fillStyle = state.pitchMeterActive ? '#ffd84d' : '#cbd5e1';
    ctx.fillText(state.pitchMeterActive ? '放開！' : '按住', bx + bw / 2, by + bh + 20);
    ctx.restore();
  }

  // 擊球瞬間閃光環 + 游標旁即時回饋（太早／剛好／太晚 + 上緣／中心／下緣）
  function drawImpactAndFeedback(ctx, state) {
    // 1. 擊球閃光環（0.12s）
    if (state.impactFlash && state.impactFlash.t < 1) {
      const f = state.impactFlash;
      const px = normToZonePx(f.x, f.y);
      ctx.save();
      const r = 18 + f.t * 78;
      ctx.strokeStyle = `rgba(255,244,180,${(1 - f.t) * 0.92})`; ctx.lineWidth = 7 * (1 - f.t) + 1.5;
      ctx.beginPath(); ctx.arc(px.x, px.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${(1 - f.t) * 0.45})`;
      ctx.beginPath(); ctx.arc(px.x, px.y, 26 * (1 - f.t), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 游標旁即時揮棒回饋（0.95s 淡出）
    if (state.swingFeedback && state.swingFeedback.t < 1) {
      const fb = state.swingFeedback;
      const px = normToZonePx(fb.x, fb.y);
      const alpha = fb.t < 0.72 ? 1 : Math.max(0, (1 - fb.t) / 0.28);
      const lift = fb.t * 24;
      const fx = Math.max(220, Math.min(W - 220, px.x));
      const fy = Math.max(140, px.y - 54 - lift);

      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = '800 22px "Noto Sans TC", sans-serif';
      const label = fb.contact ? `${fb.timing}・${fb.contact}` : fb.timing;
      const tw = ctx.measureText(label).width + 32;
      ctx.fillStyle = 'rgba(14,22,34,0.88)';
      ctx.strokeStyle = fb.color || '#ffd84d'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(fx - tw / 2, fy - 22, tw, 44, 22);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = fb.color || '#ffd84d';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, fx, fy + 1);
      ctx.restore();
    }
  }

  // 主繪圖入口
  function render(ctx, game, state, now) {
    if (!bgCache) bgCache = buildStaticBackdrop();

    ctx.save();
    // 擊球微震動（prefers-reduced-motion 時停用）
    if (state.shakeT > 0 && !state.reducedMotion) {
      const mag = state.shakeT * 8;
      ctx.translate((Math.sin(now * 0.09) * mag), (Math.cos(now * 0.11) * mag));
    }

    if (bgCache) {
      ctx.drawImage(bgCache, 0, 0);
    } else {
      ctx.fillStyle = '#3b8245';
      ctx.fillRect(0, 0, W, H);
    }

    const Engine = root.BBEngine;
    const offTeam = Engine.getOffense(game);
    const defTeam = Engine.getDefense(game);
    const batter = Engine.getCurrentBatter(game).player;
    const pitcher = Engine.getCurrentPitcher(game);

    // 投手
    drawPitcher(ctx, pitcher, defTeam, state.windupT || 0, now);

    // 好球帶外框
    drawStrikeZone(ctx, Boolean(state.showZoneGrid));

    // 投球中顯示準星與準度條；打擊中顯示打擊游標
    if (state.controlRole === 'pitch') {
      drawPitchingOverlay(ctx, state);
    } else if (state.controlRole === 'bat') {
      drawBattingCursor(ctx, batter, state);
    }

    // 飛行中的球
    if (state.activePitch && state.pitchFlightT != null && state.pitchFlightT >= 0) {
      drawPitchBall(ctx, state.activePitch, state.pitchFlightT, now);
    }

    // 打者
    drawBatter(ctx, batter, offTeam, state, now);

    // 捕手
    const aimPx = state.controlRole === 'pitch'
      ? normToZonePx(state.aimX || 0, state.aimY || 0)
      : (state.activePitch ? normToZonePx(state.activePitch.endX, state.activePitch.endY) : null);
    drawCatcher(ctx, defTeam, aimPx);

    // 擊球閃光與游標旁回饋
    drawImpactAndFeedback(ctx, state);

    ctx.restore();
  }

  const BBRenderPitch = {
    W,
    H,
    ZONE,
    normToZonePx,
    zonePxToNorm,
    render
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBRenderPitch;
  } else {
    root.BBRenderPitch = BBRenderPitch;
  }
})(typeof window !== 'undefined' ? window : globalThis);
