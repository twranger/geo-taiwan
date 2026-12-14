/* bb3d-scene.js — 原創花蓮棒球場 3D 場景（草皮割草紋、中央山脈、夜間燈塔、即時外野計分板） */
import * as THREE from 'three';

function makeFieldTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');

  // 鮮明電玩級翠綠草皮底色
  g.fillStyle = '#329a47';
  g.fillRect(0, 0, 1024, 1024);

  // 高對比交替割草條紋（清爽明亮、對比鮮明）
  const stripeW = 36;
  for (let i = 0; i < 32; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(116, 224, 118, 0.30)' : 'rgba(20, 92, 38, 0.16)';
    g.fillRect(i * stripeW, 0, stripeW, 1024);
  }
  // 細微草紋顆粒
  for (let i = 0; i < 4200; i++) {
    const x = (i * 197) % 1024;
    const y = (i * 353) % 1024;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    g.fillRect(x, y, 2, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

function makeDirtTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d48a4f';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    g.fillStyle = i % 3 === 0 ? 'rgba(240,200,160,0.14)' : 'rgba(90,48,22,0.12)';
    g.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeWallBannerTexture(text, bgColor, textColor, accentColor) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bgColor || '#133a2c';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = accentColor || '#ffd84d';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 500, 116);
  g.fillStyle = textColor || '#ffffff';
  g.font = '900 44px "Noto Sans TC", "PingFang TC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyDome() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  // 傍晚轉夜間花蓮天空：頂端深藍夜空 → 靛藍 → 暖橘金晚霞地平線
  grad.addColorStop(0.0, '#1653b0');
  grad.addColorStop(0.30, '#3687d8');
  grad.addColorStop(0.52, '#7bc2f5');
  grad.addColorStop(0.67, '#ffe0a3');
  grad.addColorStop(0.76, '#ffbe76');
  grad.addColorStop(1.0, '#2a4c3b');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(420, 24, 16);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
  return new THREE.Mesh(geo, mat);
}

function createOutfieldScoreboard() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const group = new THREE.Group();
  // 外野大型電子記分板結構（設於中外野全壘打牆正後方）
  const frameMat = new THREE.MeshStandardMaterial({ color: '#141e2e', roughness: 0.7 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(36, 17, 2.2), frameMat);
  frame.position.set(0, 17.5, -134);
  group.add(frame);

  // 兩支支撐鋼柱
  const legGeo = new THREE.CylinderGeometry(0.9, 1.1, 12, 10);
  const legL = new THREE.Mesh(legGeo, frameMat);
  legL.position.set(-12, 5, -134);
  const legR = new THREE.Mesh(legGeo, frameMat);
  legR.position.set(12, 5, -134);
  group.add(legL, legR);

  // 螢幕平面（字大清晰，轉播鏡頭清晰可辨）
  const screenMat = new THREE.MeshBasicMaterial({ map: tex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(34, 15.2), screenMat);
  screen.position.set(0, 17.5, -132.8);
  group.add(screen);

  function update(game) {
    ctx.fillStyle = '#0c1626';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 496);

    // 頂部標題
    ctx.fillStyle = '#132f57';
    ctx.fillRect(14, 14, 996, 68);
    ctx.fillStyle = '#ffd84d';
    ctx.font = '900 38px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('花蓮棒球場  LIVE  阿美族棒球夢幻隊', 512, 60);

    const away = game && game.teams ? game.teams.away : { shortName: '客隊', runs: 0, hits: 0, errors: 0, color: '#facc15', inningRuns: [] };
    const home = game && game.teams ? game.teams.home : { shortName: '阿美族', runs: 0, hits: 0, errors: 0, color: '#d63b30', inningRuns: [] };
    const maxInn = game ? Math.max(game.totalInnings || 3, game.inning || 1) : 3;

    // 局數表頭
    ctx.font = '800 30px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#9db4d4';
    ctx.textAlign = 'left';
    ctx.fillText('球隊', 36, 134);
    const colStart = 285;
    const colW = maxInn > 6 ? 52 : 72;
    ctx.textAlign = 'center';
    for (let i = 1; i <= maxInn; i++) {
      ctx.fillText(String(i), colStart + (i - 1) * colW, 134);
    }
    const rX = 815;
    ctx.fillStyle = '#ffd84d';
    ctx.fillText('R', rX, 134);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('H', rX + 74, 134);
    ctx.fillText('E', rX + 144, 134);

    // 繪製兩隊得分列
    const drawRow = (team, y) => {
      ctx.fillStyle = team.jerseyBg || '#ffd84d';
      ctx.beginPath();
      ctx.arc(46, y - 12, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 40px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((team.shortName || '').slice(0, 5), 72, y);
      ctx.font = '800 36px "Noto Sans TC", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < maxInn; i++) {
        const v = team.inningRuns && team.inningRuns[i] != null ? String(team.inningRuns[i]) : '-';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(v, colStart + i * colW, y);
      }
      ctx.fillStyle = '#ffd84d';
      ctx.font = '900 44px "Noto Sans TC", monospace';
      ctx.fillText(String(team.score || 0), rX, y);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 36px "Noto Sans TC", monospace';
      ctx.fillText(String(team.hits || 0), rX + 74, y);
      ctx.fillText(String(team.errors || 0), rX + 144, y);
    };
    drawRow(away, 214);
    drawRow(home, 294);

    // 底部打者與 BSO 狀態
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(24, 336, 976, 146);
    const innTxt = game ? `${game.inning} 局${game.half === 'top' ? '上' : '下'}` : '1 局上';
    const batter = game && game.teams ? (game.half === 'top' ? game.teams.away : game.teams.home).lineup[(game.half === 'top' ? game.teams.away : game.teams.home).batterIdx % 9] : null;
    ctx.fillStyle = '#ffd84d';
    ctx.font = '900 40px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(innTxt, 48, 396);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "Noto Sans TC", sans-serif';
    ctx.fillText(batter ? `打者 #${batter.player.number || 1} ${batter.player.name}` : '比賽準備中', 210, 396);

    // B/S/O 燈號
    const bso = [
      { label: 'B', val: game ? game.balls : 0, max: 3, col: '#22c55e', x: 640 },
      { label: 'S', val: game ? game.strikes : 0, max: 2, col: '#facc15', x: 640 },
      { label: 'O', val: game ? game.outs : 0, max: 2, col: '#ef4444', x: 640 }
    ];
    bso.forEach((row, ri) => {
      const y = 376 + ri * 40;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '900 28px sans-serif';
      ctx.fillText(row.label, row.x, y + 10);
      for (let i = 0; i < row.max; i++) {
        ctx.beginPath();
        ctx.arc(row.x + 56 + i * 42, y, 13, 0, Math.PI * 2);
        ctx.fillStyle = i < row.val ? row.col : '#334155';
        ctx.fill();
      }
    });

    tex.needsUpdate = true;
  }

  update(null);
  return { group, update };
}

export function createStadiumScene(scene) {
  const root = new THREE.Group();
  root.name = 'HualienStadium';

  // 1. 傍晚到夜間天空穹頂與遠景霧氣
  scene.add(makeSkyDome());
  scene.fog = new THREE.FogExp2('#9dc8eb', 0.00072);

  // 2. 明亮黃金午後三點球場照明（暖陽主光 + 清澈天光 + 柔和輪廓補光）
  const hemi = new THREE.HemisphereLight('#e0f2fe', '#3a6b42', 1.12);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff6e5', 1.85);
  keyLight.position.set(48, 72, 36);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 15;
  keyLight.shadow.camera.far = 220;
  const d = 68;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#93c5fd', 0.65);
  fillLight.position.set(-45, 36, -50);
  scene.add(fillLight);

  // 3. 球場大地面與扇形草皮
  const grassTex = makeFieldTexture();
  const dirtTex = makeDirtTexture();

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(148, 48),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // 外野警戒紅土帶（弧形）
  const trackGeo = new THREE.RingGeometry(114, 123, 40, 1, Math.PI * 0.24, Math.PI * 0.52);
  const dirtMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.95 });
  const track = new THREE.Mesh(trackGeo, dirtMat);
  track.rotation.x = -Math.PI / 2;
  track.position.set(0, 0.02, 0);
  track.receiveShadow = true;
  root.add(track);

  // 內野紅土區（標準扇形弧 + 本壘圓）
  const infieldDirt = new THREE.Mesh(new THREE.CircleGeometry(28.5, 36), dirtMat);
  infieldDirt.rotation.x = -Math.PI / 2;
  infieldDirt.position.set(0, 0.03, -21);
  infieldDirt.receiveShadow = true;
  root.add(infieldDirt);

  // 內野草皮菱形（疊在紅土上）
  const innerGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(22.5, 22.5),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })
  );
  innerGrass.rotation.x = -Math.PI / 2;
  innerGrass.rotation.z = Math.PI / 4;
  innerGrass.position.set(0, 0.045, -19.4);
  innerGrass.receiveShadow = true;
  root.add(innerGrass);

  // 本壘圓紅土
  const homeCircle = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), dirtMat);
  homeCircle.rotation.x = -Math.PI / 2;
  homeCircle.position.set(0, 0.05, 0);
  homeCircle.receiveShadow = true;
  root.add(homeCircle);

  // 投手丘（略隆起的圓丘 + 投手板）
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.3, 0.28, 24), dirtMat);
  mound.position.set(0, 0.14, -18.44);
  mound.receiveShadow = true;
  root.add(mound);
  const rubber = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.05, 0.16),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
  );
  rubber.position.set(0, 0.29, -18.44);
  root.add(rubber);

  // 4. 壘包與白線
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
  const basePos = [
    [19.4, -19.4],  // 1B
    [0, -38.8],     // 2B
    [-19.4, -19.4]  // 3B
  ];
  basePos.forEach(([bx, bz]) => {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), whiteMat);
    bag.position.set(bx, 0.08, bz);
    bag.rotation.y = Math.PI / 4;
    bag.castShadow = true;
    root.add(bag);
  });

  // 本壘五角板
  const homePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 5), whiteMat);
  homePlate.position.set(0, 0.06, 0);
  root.add(homePlate);

  // 界外白線（本壘沿一三壘延伸 108 公尺）
  const lineLen = 108;
  [-1, 1].forEach((side) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.22, lineLen), whiteMat);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = side * (Math.PI / 4);
    const half = (lineLen / 2) * Math.SQRT1_2;
    line.position.set(side * half, 0.06, -half);
    root.add(line);
  });

  // 左右打擊區框線
  [-1.35, 1.35].forEach((bx) => {
    const boxEdges = [
      [0.08, 2.2, bx - 0.65, 0], [0.08, 2.2, bx + 0.65, 0],
      [1.3, 0.08, bx, -1.1], [1.3, 0.08, bx, 1.1]
    ];
    boxEdges.forEach(([w, h, px, pz]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), whiteMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(px, 0.062, pz);
      root.add(m);
    });
  });

  // 5. 全壘打牆（弧形深綠牆 + 黃色上緣 + 原創廣告招牌）
  const wallR = 122;
  const wallSegs = 28;
  const wallH = 3.8;
  const wallMat = new THREE.MeshStandardMaterial({ color: '#14422f', roughness: 0.8 });
  const topTrimMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 });
  const wallSigns = [
    { idx: 4, text: '325  花蓮棒球場', bg: '#132f57', fg: '#ffd84d' },
    { idx: 9, text: '海佃地圖', bg: '#133a2c', fg: '#ffffff' },
    { idx: 14, text: '400  阿美族夢幻隊', bg: '#132f57', fg: '#ffd84d' },
    { idx: 19, text: '海佃地圖', bg: '#133a2c', fg: '#ffffff' },
    { idx: 24, text: '花蓮棒球場  325', bg: '#132f57', fg: '#ffd84d' }
  ];
  const signMap = new Map(wallSigns.map((s) => [s.idx, s]));

  for (let i = 0; i < wallSegs; i++) {
    const a0 = -Math.PI * 0.25 + (i / wallSegs) * (Math.PI * 0.5);
    const a1 = -Math.PI * 0.25 + ((i + 1) / wallSegs) * (Math.PI * 0.5);
    const am = (a0 + a1) * 0.5;
    const segLen = wallR * (a1 - a0) + 0.2;
    const wx = Math.sin(am) * wallR;
    const wz = -Math.cos(am) * wallR;

    const seg = new THREE.Mesh(new THREE.BoxGeometry(segLen, wallH, 0.9), wallMat);
    seg.position.set(wx, wallH / 2, wz);
    seg.rotation.y = -am;
    seg.receiveShadow = true;
    root.add(seg);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.35, 1.05), topTrimMat);
    trim.position.set(wx, wallH + 0.15, wz);
    trim.rotation.y = -am;
    root.add(trim);

    if (signMap.has(i)) {
      const info = signMap.get(i);
      const signTex = makeWallBannerTexture(info.text, info.bg, info.fg, '#ffd84d');
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(segLen * 2.1, 2.8),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      const bx = Math.sin(am) * (wallR - 0.55);
      const bz = -Math.cos(am) * (wallR - 0.55);
      board.position.set(bx, 1.9, bz);
      board.rotation.y = -am;
      root.add(board);
    }
  }

  // 左右外野黃色界外標竿
  const poleMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#ca8a04', emissiveIntensity: 0.25 });
  [-1, 1].forEach((side) => {
    const px = side * wallR * Math.SQRT1_2;
    const pz = -wallR * Math.SQRT1_2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 20, 8), poleMat);
    pole.position.set(px, 10, pz);
    root.add(pole);
  });

  // 6. 內外野階梯看台（開放式明亮球場結構，杜絕鏡頭邊緣黑塊或黑色三角形遮擋）
  const standMat = new THREE.MeshStandardMaterial({ color: '#3b4e68', roughness: 0.82 });
  const backStandMat = new THREE.MeshStandardMaterial({ color: '#425874', roughness: 0.80 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 });
  for (let tier = 0; tier < 5; tier++) {
    const r = 127 + tier * 2.6;
    const h = 4.2 + tier * 1.45;
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 1.2, 1.5, 36, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      standMat
    );
    ring.position.set(0, h, 0);
    root.add(ring);
  }
  // 一三壘側開放式階梯看台（外推至界外區外側，絕不穿幫高角鏡頭）
  // 四階，和界外線平行、離界外線約 13–21 公尺（觀眾坐在每一階上，見 bb3d-crowd.js SIDE_STAND）
  [-1, 1].forEach((side) => {
    for (let row = 0; row < 4; row++) {
      const hgt = 1.6 + row * 1.0;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.25, hgt, 62), standMat);
      const off = 13.6 + row * 2.25; // 離界外線的距離
      // 界外線方向 (side, -1)/√2，往外的法線 (side, 1)/√2；看台中心在本壘往外 34 公尺處
      const along = 34 * Math.SQRT2;
      step.position.set(side * (along + off) * Math.SQRT1_2, hgt / 2, (-along + off) * Math.SQRT1_2);
      step.rotation.y = side * (-Math.PI / 4);
      root.add(step);
    }
    // 一三壘看台兩端階梯式收邊低護欄（貼合各階高度，不凸出巨型灰牆）
    const railMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });
    const along0 = 34 * Math.SQRT2;
    for (let row = 0; row < 4; row++) {
      const hgt = 1.6 + row * 1.0;
      const off = 13.6 + row * 2.25;
      [-31.05, 31.05].forEach((endOff) => {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.3, hgt + 0.35, 0.22), railMat);
        const a = along0 + endOff;
        cap.position.set(side * (a + off) * Math.SQRT1_2, (hgt + 0.35) / 2, (-a + off) * Math.SQRT1_2);
        cap.rotation.y = side * (-Math.PI / 4);
        root.add(cap);
      });
    }
  });
  // 本壘後方護牆、安全網欄杆與明亮階梯觀眾席（觀眾由 bb3d-crowd.js 坐滿）
  const padMat = new THREE.MeshStandardMaterial({ color: '#174938', roughness: 0.72 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(40, 1.45, 0.8), padMat);
  backWall.position.set(0, 0.72, 12.2);
  root.add(backWall);
  const backSignTex = makeWallBannerTexture('花蓮棒球場  ・  海佃地圖', '#112238', '#8aa0ba', '#233852');
  const backSign = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 0.64), new THREE.MeshBasicMaterial({ map: backSignTex }));
  backSign.position.set(0, 0.36, 11.75);
  backSign.rotation.y = Math.PI;
  root.add(backSign);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.08, 0.12), railMat);
  topRail.position.set(0, 1.38, 12.2);
  root.add(topRail);
  for (let tier = 0; tier < 5; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(42, 0.78, 2.1), backStandMat);
    step.position.set(0, 1.38 + tier * 0.76, 13.8 + tier * 2.05);
    root.add(step);
  }
  // 補一盞面向本壘看台與球員臉部的柔和球場補光，讓本壘後方看台與人物五官清晰明亮
  const homeFill = new THREE.DirectionalLight('#dbeafe', 0.85);
  homeFill.position.set(-14, 22, -32);
  root.add(homeFill);

  // 7. 四座夜間球場燈塔（具微發光燈箱）
  const towerPositions = [[-74, -108], [-32, -138], [32, -138], [74, -108]];
  const poleDark = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: '#fff8db' });
  towerPositions.forEach(([tx, tz]) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 34, 8), poleDark);
    tower.position.set(tx, 17, tz);
    root.add(tower);

    const head = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.6, 1.2), poleDark);
    head.position.set(tx, 34, tz);
    head.lookAt(0, 0, -25);
    root.add(head);

    const glow = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.6), lampGlow);
    glow.position.set(tx, 34, tz);
    glow.lookAt(0, 0, -25);
    glow.translateZ(0.68);
    root.add(glow);
  });

  // 8. 四層中央山脈剪影（花蓮球場背後地標）
  const mtnLayers = [
    { dist: 210, h: 42, col: '#1f3b4d', peaks: 9, seed: 1.2 },
    { dist: 245, h: 64, col: '#2b4d68', peaks: 7, seed: 2.7 },
    { dist: 280, h: 86, col: '#3a5d7f', peaks: 6, seed: 4.1 }
  ];
  mtnLayers.forEach((L) => {
    const shape = new THREE.Shape();
    shape.moveTo(-260, 0);
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const x = -260 + t * 520;
      const wave =
        Math.sin(t * Math.PI * L.peaks + L.seed) * 0.45 +
        Math.cos(t * Math.PI * (L.peaks * 0.55) + L.seed * 2) * 0.35 +
        0.55;
      const edgeFade = Math.sin(t * Math.PI);
      const y = Math.max(4, wave * L.h * (0.35 + 0.65 * edgeFade));
      shape.lineTo(x, y);
    }
    shape.lineTo(260, 0);
    shape.closePath();
    const mtn = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({ color: L.col, side: THREE.DoubleSide })
    );
    mtn.position.set(0, -2, -L.dist);
    root.add(mtn);
  });

  // 9. 外野即時電子記分板
  const scoreboard = createOutfieldScoreboard();
  root.add(scoreboard.group);

  scene.add(root);
  return {
    root,
    keyLight,
    updateScoreboard: scoreboard.update,
    setShadowQuality(level) {
      if (level === 'low') {
        keyLight.castShadow = false;
      } else {
        keyLight.castShadow = true;
        const size = level === 'high' ? 2048 : 1024;
        if (keyLight.shadow.mapSize.width !== size) {
          keyLight.shadow.mapSize.set(size, size);
          if (keyLight.shadow.map) {
            keyLight.shadow.map.dispose();
            keyLight.shadow.map = null;
          }
        }
      }
    }
  };
}
