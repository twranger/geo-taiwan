// bb3d-portrait.js — 使用遊戲內 3D 球員模型離屏繪製頭肩特寫頭像並快取（每位球員只繪製一次，不連外部圖片）
import * as THREE from 'three';
import { createCC0PlayerRig } from './bb3d-model.js';
import { createPlayerRig } from './bb3d-player.js';
import { poseCC0Idle } from './bb3d-model-anim.js';
import { poseIdle as poseFallbackIdle } from './bb3d-anim.js';

function getTeamPalette(team) {
  if (!team) return { primary: '#132f57', accent: '#d63b30', isAmis: true, tag: 'AMIS' };
  const isAmis = team.key === 'amis' || (team.name && team.name.includes('阿美'));
  if (isAmis) return { primary: '#132f57', accent: '#d63b30', isAmis: true, tag: 'AMIS' };
  return {
    primary: team.jerseyBg || '#eab308',
    accent: team.jerseyTrim || team.jerseyAccent || '#1e3a8a',
    isAmis: false,
    tag: (team.shortName || 'PRO').slice(0, 4)
  };
}

export function createPortraitRenderer({ renderer, getPack }) {
  const SIZE = 160;
  const cache = new Map();
  const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true
  });

  const pScene = new THREE.Scene();
  const pCam = new THREE.PerspectiveCamera(26, 1, 0.1, 10);
  pCam.position.set(0.08, 1.54, 1.06);
  pCam.lookAt(0, 1.46, 0);

  // 棚拍三點打光，確保膚色、球帽／頭盔與球衣領口立體清晰
  const hemi = new THREE.HemisphereLight('#ffffff', '#334155', 1.55);
  const key = new THREE.DirectionalLight('#fff7ed', 1.95);
  key.position.set(1.4, 2.3, 2.8);
  const fill = new THREE.DirectionalLight('#e0f2fe', 1.05);
  fill.position.set(-1.8, 1.7, 2.0);
  const rim = new THREE.DirectionalLight('#fde68a', 0.75);
  rim.position.set(0.0, 2.2, -2.0);
  pScene.add(hemi, key, fill, rim);

  const pixelBuf = new Uint8Array(SIZE * SIZE * 4);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = SIZE;
  outCanvas.height = SIZE;
  const outCtx = outCanvas.getContext('2d');
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = SIZE;
  tmpCanvas.height = SIZE;
  const tmpCtx = tmpCanvas.getContext('2d');
  const imgData = tmpCtx ? tmpCtx.createImageData(SIZE, SIZE) : null;

  function makeKey(player, team, role) {
    const pid = (player && (player.id || player.name)) || 'unknown';
    const tid = (team && (team.key || team.shortName || team.name)) || 'team';
    const head = (role === 'batter' || role === 'runner') ? 'helmet' : 'cap';
    return `${pid}__${tid}__${head}`;
  }

  function renderOne(player, team, role) {
    if (!player || !renderer || !outCtx || !tmpCtx || !imgData) return '';
    const keyStr = makeKey(player, team, role);
    if (cache.has(keyStr)) return cache.get(keyStr);

    const pal = getTeamPalette(team);
    const pack = typeof getPack === 'function' ? getPack() : null;
    const isBat = role === 'batter' || role === 'runner';
    const cfg = {
      name: player.name || '',
      number: player.number != null ? player.number : 0,
      role: 'fielder',
      jerseyColor: pal.primary,
      accentColor: pal.accent,
      isAmis: pal.isAmis,
      teamTag: pal.tag,
      bats: player.bats || 'R',
      throws: player.throws || 'R',
      batsLeft: player.bats === 'L',
      throwsLeft: player.throws === 'L'
    };

    const rig = pack ? createCC0PlayerRig(pack, cfg) : createPlayerRig(cfg);
    if (rig.setBatVisible) rig.setBatVisible(false);
    if (rig.setHeadgear) rig.setHeadgear(isBat ? 'helmet' : 'cap');
    rig.root.position.set(0, 0, 0);
    rig.root.rotation.set(0, isBat ? (cfg.batsLeft ? -0.14 : 0.14) : -0.08, 0);
    pScene.add(rig.root);

    if (rig.isCC0) poseCC0Idle(rig, 0.016);
    else poseFallbackIdle(rig, 0);
    rig.root.updateMatrixWorld(true);

    // 偵測頭部實際高度，讓不同身高的球員都穩定居中於頭肩特寫
    let headY = 1.56;
    if (rig.bones && rig.bones.Head) {
      const hv = new THREE.Vector3();
      rig.bones.Head.getWorldPosition(hv);
      if (Number.isFinite(hv.y) && hv.y > 0.8 && hv.y < 2.2) headY = hv.y + 0.04;
    }
    pCam.position.set(0.06, headY - 0.02, 1.04);
    pCam.lookAt(0, headY - 0.09, 0);

    const prevTarget = renderer.getRenderTarget();
    const prevClearColor = new THREE.Color();
    renderer.getClearColor(prevClearColor);
    const prevClearAlpha = renderer.getClearAlpha();

    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, true);
    renderer.render(pScene, pCam);
    renderer.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, pixelBuf);

    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    pScene.remove(rig.root);

    // 翻轉 Y 軸寫入 tmpCanvas
    const dst = imgData.data;
    for (let y = 0; y < SIZE; y++) {
      const srcRow = (SIZE - 1 - y) * SIZE * 4;
      const dstRow = y * SIZE * 4;
      for (let x = 0; x < SIZE * 4; x++) {
        dst[dstRow + x] = pixelBuf[srcRow + x];
      }
    }
    tmpCtx.putImageData(imgData, 0, 0);

    // 合成球隊漸層底色與 3D 頭肩特寫
    outCtx.clearRect(0, 0, SIZE, SIZE);
    const bgGrad = outCtx.createLinearGradient(0, 0, 0, SIZE);
    bgGrad.addColorStop(0, '#1e3a5f');
    bgGrad.addColorStop(0.65, '#0f172a');
    bgGrad.addColorStop(1, pal.primary || '#132f57');
    outCtx.fillStyle = bgGrad;
    outCtx.fillRect(0, 0, SIZE, SIZE);

    // 柔光光暈
    const rad = outCtx.createRadialGradient(SIZE * 0.5, SIZE * 0.36, 8, SIZE * 0.5, SIZE * 0.42, SIZE * 0.52);
    rad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    outCtx.fillStyle = rad;
    outCtx.fillRect(0, 0, SIZE, SIZE);

    outCtx.drawImage(tmpCanvas, 0, 0);

    // 底部細邊條顯示球隊強調色
    outCtx.fillStyle = pal.accent || '#d63b30';
    outCtx.fillRect(0, SIZE - 6, SIZE, 6);

    const url = outCanvas.toDataURL('image/png');
    cache.set(keyStr, url);
    return url;
  }

  const OWN_PORTRAITS = new Set(["chang_ch", "chang_cm", "chang_cw", "chang_ts", "chang_yu", "chen_ch", "chen_cw", "chen_wc", "chen_yk", "chen_ys", "cheng_ch", "cheng_th", "chou_sc", "huang_cy", "jhang_jd", "jp_darvish", "jp_fujihira", "jp_genda", "jp_imanaga", "jp_kondo", "jp_kozono", "jp_kurihara", "jp_kuwahara", "jp_maki", "jp_morishita", "jp_murakami", "jp_nakamura", "jp_nootbaar", "jp_ohtani", "jp_ohtani_p", "jp_okamoto", "jp_sakakura", "jp_sano", "jp_sasaki", "jp_sumida", "jp_taisei", "jp_takahashi", "jp_tatsumi", "jp_togo", "jp_yamada", "jp_yamamoto", "jp_yoshida", "kao_kh", "kao_yc", "kuo_yc", "li_kw", "lin_cs", "lin_li", "lin_ym", "opp_chan_th", "opp_chen_jh", "opp_chen_kw", "opp_chen_ky", "opp_chiang_ky", "opp_chiu_cc", "opp_chu_yh", "opp_de_paula", "opp_hsu_ch", "opp_huang_tp", "opp_lin_ak", "opp_lin_cc", "opp_lu_yc", "opp_mccarty", "opp_tai_pf", "opp_wu_cw", "opp_yueh_ch", "opp_yueh_th", "su_cc", "sung_ch", "tsao_ch", "tseng_se", "tw_chen_cf", "tw_chen_yw", "tw_hu_cl", "tw_kuo_yw", "tw_lee_cc", "tw_lin_hy", "tw_lin_yc", "tw_lin_yp", "tw_pan_wh", "tw_peng_cm", "tw_tseng_cy", "tw_wang_cm", "tw_wang_pj", "wang_kh", "wang_sw", "wang_wc", "x31", "x32", "x33", "x34", "x35", "x36", "x37", "x38", "x39", "x40", "x41", "x42", "x43", "x44", "x45", "x46", "x47", "x48", "x49", "x50", "x51", "x52", "x53", "x54", "x55", "x56", "x57", "x58", "yang_cf", "yang_dk"]);

  function getUrl(player, team, role) {
    if (!player) return '';
    // 使用者繪製的 104 張頭像（2026-12-14）：清單與來源在 data/wiki-portraits.json
    if (player.id && OWN_PORTRAITS.has(player.id)) return `./assets/baseball/portraits/${player.id}.jpg`;
    const keyStr = makeKey(player, team, role);
    if (cache.has(keyStr)) return cache.get(keyStr);
    return renderOne(player, team, role);
  }

  function prebakeGame(game) {
    if (!game || !game.teams) return;
    ['away', 'home'].forEach((tk) => {
      const team = game.teams[tk];
      if (!team) return;
      (team.lineup || []).forEach((sl) => {
        if (sl && sl.player) getUrl(sl.player, team, 'batter');
      });
      (team.pitchers || []).forEach((p) => {
        if (p) getUrl(p, team, 'pitcher');
      });
    });
  }

  function clearCache() {
    cache.clear();
  }

  return { getUrl, prebakeGame, clearCache, size: () => cache.size };
}
