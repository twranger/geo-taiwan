/* bb3d-director.js — Three.js 3D 轉播導演與演出引擎（鏡頭排程、球路、角色調度與畫質自適應） */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStadiumScene } from './bb3d-scene.js';
import { createStadiumCrowd } from './bb3d-crowd.js';
import { createCameraController, CAM_PRESETS, CAMERA_CYCLE } from './bb3d-camera.js';
import { measureFootSlipCm } from './bb3d-mocap.js';
import { createPlayerRig } from './bb3d-player.js';
import { poseIdle as pIdle, posePitch as pPitch, poseSwing as pSwing, poseRun as pRun, poseSlide as pSlide, poseField as pField, poseEmote as pEmote } from './bb3d-anim.js';
import { loadCC0ModelPack, createCC0PlayerRig } from './bb3d-model.js';
import { makeZoneHelpers, drawStageOverlay2D } from './bb3d-zone.js';
import { poseCC0Idle, poseCC0Pitch, poseCC0Swing, poseCC0Run, poseCC0Slide, poseCC0Field, poseCC0Emote, poseCC0Throw, poseCC0Grounder, poseCC0FirstBaseStretch, poseCC0Dive, setTPose } from './bb3d-model-anim.js';
import { createFieldingVisuals } from './bb3d-fielding-view.js';
import { createBroadcastController } from './bb3d-broadcast.js';
import { makeReplayCapture } from './bb3d-replaycap.js';
import { applyUmpCall } from './bb3d-ump.js';
import { createPortraitRenderer } from './bb3d-portrait.js';
const FIELDER_COORDS = {
  P: [0, -18.44], C: [0, 1.35],
  '1B': [22.2, -23.5], '2B': [11.5, -35.8], SS: [-11.5, -35.8], '3B': [-22.2, -23.5],
  LF: [-36.0, -76.0], CF: [0.0, -88.0], RF: [36.0, -76.0]
};
const BASE_PTS = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(19.4, 0, -19.4),
  new THREE.Vector3(0, 0, -38.8),
  new THREE.Vector3(-19.4, 0, -19.4)
];
function makeBaseballTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#dc2626';
  g.lineWidth = 3;
  g.beginPath();
  for (let x = 0; x <= 128; x += 4) {
    const y = 32 + Math.sin((x / 128) * Math.PI * 4) * 16;
    if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function getTeamPalette(team) {
  if (!team) return { primary: '#132f57', accent: '#d63b30', isAmis: true, tag: 'AMIS' };
  const isAmis = team.key === 'amis' || (team.name && team.name.includes('阿美'));
  if (isAmis) return { primary: '#132f57', accent: '#d63b30', isAmis: true, tag: 'AMIS' };
  return {
    primary: team.jerseyBg || '#eab308',
    accent: team.jerseyTrim || '#1e3a8a',
    isAmis: false,
    tag: (team.shortName || 'PRO').slice(0, 4)
  };
}
export function createBB3DDirector(canvas, opts = {}) {
  let cc0Pack = opts.cc0Pack || null;
  let usingCC0 = Boolean(cc0Pack);
  let lastDt = 0.016;
  function makeRig(cfg) {
    const rig = cc0Pack
      ? createCC0PlayerRig(cc0Pack, {
          ...cfg,
          batsLeft: cfg.batsLeft !== undefined ? Boolean(cfg.batsLeft) : cfg.bats === 'L',
          throwsLeft: cfg.throwsLeft !== undefined ? Boolean(cfg.throwsLeft) : cfg.throws === 'L'
        })
      : createPlayerRig(cfg);
    rig.root.userData.rig = rig; // 重播快照用：從場上的物件找回球員
    rig.root.userData.role = cfg.role;
    if (cfg.armSlot) rig.root.userData.armSlot = cfg.armSlot;
    return rig;
  }
  // 裁判手勢：rig → { kind, start }（秒）
  const umpCalls = new Map();
  const nowS = () => performance.now() / 1000;
  function umpCall(who, kind) {
    const rig = who === 'first' ? actors.firstUmp : actors.homeUmp;
    if (rig) umpCalls.set(rig, { kind, start: nowS() });
  }
  function poseIdle(rig, nowSec, extra) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Idle(rig, lastDt, extra); else pIdle(rig, nowSec);
    const call = rig.isCC0 && umpCalls.get(rig);
    if (call) {
      const t = nowS() - call.start;
      if (t > 1.6) umpCalls.delete(rig); else applyUmpCall(rig, call.kind, t);
    }
  }
  function posePitch(rig, prog, stretch) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Pitch(rig, prog, Boolean(stretch), lastDt); else pPitch(rig, prog, stretch);
  }
  function poseSwing(rig, prog, mode) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Swing(rig, prog, mode, lastDt); else pSwing(rig, prog, mode);
  }
  function poseRun(rig, nowSec, isSprint = true) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Run(rig, lastDt, { sprint: isSprint }); else pRun(rig, nowSec);
  }
  function poseSlide(rig, prog) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Slide(rig, prog); else pSlide(rig, prog);
  }
  function poseField(rig, style, prog) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Field(rig, style, prog || 0.5, lastDt, ballMesh.visible ? ballMesh.position : null); else pField(rig, style, prog);
  }
  function poseEmote(rig, kind, nowSec) {
    if (!rig) return;
    // 一壘審、主審的出局／安全手勢：同一次判決只開始一次
    if (kind === 'umpOut' || kind === 'umpSafe') {
      const k = kind === 'umpOut' ? 'out' : 'safe';
      const cur = umpCalls.get(rig);
      if (!cur || cur.kind !== k || nowS() - cur.start > 2) umpCalls.set(rig, { kind: k, start: nowS() });
      poseIdle(rig, nowSec);
      return;
    }
    if (rig.isCC0) poseCC0Emote(rig, kind, lastDt); else pEmote(rig, kind, nowSec);
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  if (!renderer.getContext()) return null;
  const glCtx = renderer.getContext();
  const glRen = glCtx ? String(glCtx.getParameter(glCtx.RENDERER) || '') : '';
  const isSoftGL = /SwiftShader|llvmpipe|Software/i.test(glRen);
  renderer.setPixelRatio(isSoftGL ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(1600, 900, false);
  renderer.shadowMap.enabled = !isSoftGL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1600 / 900, 0.25, 650);
  const camCtrl = createCameraController(camera);
  const stadium = createStadiumScene(scene);
  const crowd = createStadiumCrowd(scene);
  const fieldingVis = createFieldingVisuals(scene);
  // 後處理（高畫質啟用柔和夜間燈光 Bloom）
  let composer = null;
  let bloomPass = null;
  if (!isSoftGL) try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(800, 450), 0.28, 0.5, 0.88);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (e) {
    composer = null;
  }
  let quality = 'high'; // 'high' | 'medium' | 'low'
  let reducedMotion = false;
  let autoQualityChecked = false;
  let autoFrames = 0;
  let autoTimeAcc = 0;
  // 3D 球（直徑在 1920 寬畫面 >= 10px，帶微自發光與清晰白色殘影）、地面陰影、球路尾跡
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 12),
    new THREE.MeshStandardMaterial({ map: makeBaseballTexture(), roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.22 })
  );
  const pitchTrailDots = [];
  for (let i = 0; i < 8; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.052 * (1 - i * 0.09), 8, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.58 * (1 - i * 0.11) })
    );
    dot.visible = false;
    scene.add(dot);
    pitchTrailDots.push(dot);
  }
  ballMesh.castShadow = true;
  ballMesh.visible = false;
  scene.add(ballMesh);
  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 12),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35 })
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.08;
  ballShadow.visible = false;
  scene.add(ballShadow);
  const trailPts = [];
  const trailGeo = new THREE.BufferGeometry();
  const trailMat = new THREE.LineBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.72 });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.visible = false;
  scene.add(trailLine);
  function makeImpactFlashTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const g = cv.getContext('2d');
    if (g) {
      const rg = g.createRadialGradient(64, 64, 3, 64, 64, 58);
      rg.addColorStop(0.0, 'rgba(255, 255, 240, 0.98)');
      rg.addColorStop(0.28, 'rgba(255, 224, 102, 0.78)');
      rg.addColorStop(0.62, 'rgba(251, 146, 60, 0.25)');
      rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
      // 8 道細短撞擊星芒
      g.save();
      g.translate(64, 64);
      for (let i = 0; i < 8; i++) {
        g.rotate(Math.PI / 4);
        const lg = g.createLinearGradient(0, 0, 56, 0);
        lg.addColorStop(0, 'rgba(255, 255, 245, 0.92)');
        lg.addColorStop(1, 'rgba(255, 216, 77, 0.0)');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(4, -2.5); g.lineTo(54, 0); g.lineTo(4, 2.5); g.closePath();
        g.fill();
      }
      g.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }
  const flashMesh = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: makeImpactFlashTexture(), transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  flashMesh.scale.set(0.46, 0.46, 1);
  flashMesh.visible = false;
  scene.add(flashMesh);
  // 3D 半透明細線好球帶（僅 1P 打擊明顯顯示，1P 投球淡顯示，電腦對戰隱藏）
  const szGroup = new THREE.Group();
  const szMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 });
  const szCorners = [
    new THREE.Vector3(-0.34, 0.56, 0.02), new THREE.Vector3(0.34, 0.56, 0.02),
    new THREE.Vector3(0.34, 1.32, 0.02), new THREE.Vector3(-0.34, 1.32, 0.02),
    new THREE.Vector3(-0.34, 0.56, 0.02)
  ];
  szGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(szCorners), szMat));
  scene.add(szGroup);
  // 角色管理容器
  const actorsGroup = new THREE.Group();
  scene.add(actorsGroup);
  const actors = {
    pitcher: null, batter: null, catcher: null, homeUmp: null, firstUmp: null,
    fielders: {}, runners: [], celebrateSquad: [], hrGreeters: []
  };
  let rosterKey = '';
  let lastScoreboardKey = '';
  const rigCache = new Map();
  function getCachedRig(cacheKey, cfg) {
    let rig = rigCache.get(cacheKey);
    if (!rig) {
      rig = makeRig(cfg);
      rigCache.set(cacheKey, rig);
    }
    rig.root.visible = true;
    if (rig.setOpacityFade) rig.setOpacityFade(1);
    return rig;
  }
  function clearActors() {
    while (actorsGroup.children.length) actorsGroup.remove(actorsGroup.children[0]);
    actors.fielders = {};
    actors.runners = [];
    actors.celebrateSquad = [];
    actors.hrGreeters = [];
  }
  function syncActors(game) {
    if (!game || !game.teams) return;
    const batTeam = game.half === 'top' ? game.teams.away : game.teams.home;
    const fldTeam = game.half === 'top' ? game.teams.home : game.teams.away;
    const batter = batTeam.lineup[batTeam.batterIdx % batTeam.lineup.length];
    const pitcher = fldTeam.pitchers[fldTeam.activePitcherIdx || 0];
    const basesKey = (game.bases || []).map((b) => (b ? b.id : '-')).join(',');
    const sbKey = `${game.inning}_${game.half}_${game.outs}_${game.balls}_${game.strikes}_${game.teams.away.score}_${game.teams.home.score}_${batter.player.id}_${pitcher.id}_${basesKey}`;
    if (sbKey !== lastScoreboardKey) {
      lastScoreboardKey = sbKey;
      stadium.updateScoreboard(game);
    }
    const key = `${game.half}_${batter.player.id}_${pitcher.id}_${basesKey}`;
    if (key === rosterKey) return;
    // 轉播演出（尤其全壘打繞壘與本壘隊友迎接）期間不重建角色，避免清掉 hrGreeters 或中途換成下一棒
    if (seq) return;
    rosterKey = key;
    clearActors();
    const batPal = getTeamPalette(batTeam);
    const fldPal = getTeamPalette(fldTeam);

    // 投手
    actors.pitcher = getCachedRig(`P_${fldPal.tag}_${pitcher.id}`, {
      role: 'pitcher', pos: 'P', name: pitcher.name, number: pitcher.number,
      throws: pitcher.throws || 'R', armSlot: pitcher.armSlot || 'three_quarter', ...fldPal
    });
    actors.pitcher.root.position.set(0, 0.28, -18.44);
    actors.pitcher.root.rotation.y = 0; // 面向本壘 (+Z)
    actorsGroup.add(actors.pitcher.root);

    // 打者（右打站本壘左側 -X，左打站右側 +X）
    const batsL = batter.player.bats === 'L';
    const batterCfg = {
      role: 'batter', pos: batter.pos, name: batter.player.name, number: batter.player.number,
      bats: batter.player.bats || 'R', power: batter.player.batting ? batter.player.batting.power : 70, ...batPal
    };
    actors.batter = getCachedRig(`B_${batPal.tag}_${batter.player.id}_${batter.pos}`, batterCfg);
    Object.assign(actors.batter, { cfgKey: `${game.half}_${batter.player.id}`, cfg: batterCfg });
    actors.batter.root.position.set(batsL ? 0.92 : -0.92, 0.04, 0.05);
    actors.batter.root.rotation.y = batsL ? -Math.PI * 0.45 : Math.PI * 0.45;
    actorsGroup.add(actors.batter.root);

    // 捕手
    actors.catcher = getCachedRig(`C_${fldPal.tag}`, {
      role: 'catcher', pos: 'C', name: '捕手', number: 2, throws: 'R', ...fldPal
    });
    actors.catcher.root.position.set(0, 0.04, 1.55);
    actors.catcher.root.rotation.y = Math.PI; // 面向投手 (-Z)
    actorsGroup.add(actors.catcher.root);

    // 主審與一壘審
    actors.homeUmp = getCachedRig('UMP_H', { role: 'umpire', name: 'UMP' });
    actors.homeUmp.root.position.set(0, 0.04, 2.75);
    actors.homeUmp.root.rotation.y = Math.PI;
    actorsGroup.add(actors.homeUmp.root);

    actors.firstUmp = getCachedRig('UMP_1', { role: 'umpire', name: 'UMP1' });
    actors.firstUmp.root.position.set(22.2, 0.04, -17.2);
    actors.firstUmp.root.rotation.y = -Math.PI * 0.65;
    actorsGroup.add(actors.firstUmp.root);

    // 七位內外野守備員
    ['1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'].forEach((pKey, idx) => {
      const slot = fldTeam.lineup.find((s) => s.pos === pKey) || fldTeam.lineup[idx % fldTeam.lineup.length];
      const rig = getCachedRig(`F_${fldPal.tag}_${pKey}_${slot.player.id}`, {
        role: 'fielder', pos: pKey, name: slot.player.name, number: slot.player.number,
        throws: slot.player.throws || 'R', ...fldPal
      });
      const [fx, fz] = FIELDER_COORDS[pKey];
      rig.root.position.set(fx, 0.04, fz);
      rig.root.lookAt(0, 0.04, 0);
      rig.basePos = new THREE.Vector3(fx, 0.04, fz);
      actors.fielders[pKey] = rig;
      actorsGroup.add(rig.root);
    });

    // 壘上跑者
    (game.bases || []).forEach((rp, bi) => {
      if (!rp) return;
      const rig = getCachedRig(`R_${batPal.tag}_${rp.id}_${bi}`, {
        role: 'fielder', pos: 'CF', name: rp.name, number: rp.number, ...batPal
      });
      const bp = BASE_PTS[bi + 1];
      rig.root.position.set(bp.x, 0.04, bp.z);
      rig.root.lookAt(0, 0.04, -18.44);
      rig.startBase = bi + 1;
      actors.runners.push(rig);
      actorsGroup.add(rig.root);
    });
  }

  // 演出腳本狀態機（投球後進入轉播鏡頭演出，按鍵可跳過）
  let seq = null; // { kind, t, dur, data, onDone }
  let camWasAway = false; // 剛播完守備或轉播片段：回到投打畫面時直接切鏡，不要慢慢滑過一大片紅土
  let victoryMode = false;
  let cameraModeIdx = 0;
  function cycleCameraMode() { cameraModeIdx = (cameraModeIdx + 1) % CAMERA_CYCLE.length; return CAMERA_CYCLE[cameraModeIdx]; }
  function resetCameraMode() { cameraModeIdx = 0; return CAMERA_CYCLE[0]; }
  function getCameraMode() { return CAMERA_CYCLE[cameraModeIdx]; }

  function setTrail(points) {
    if (!points || points.length < 2) {
      trailLine.visible = false;
      return;
    }
    trailGeo.setFromPoints(points);
    trailLine.visible = true;
  }

  function startSequence(kind, data, speedMult) {
    victoryMode = false;
    const mult = Math.max(1, speedMult || 1);
    const durMap = {
      grounder: 3.1 / mult,
      fly: 3.2 / mult,
      liner: 3.0 / mult,
      homerun: 6.4 / mult,
      strikeout: 1.5 / mult,
      walk: 1.8 / mult,
      steal: 2.0 / mult,
      pickoff: 1.42 / mult,
      inning: 2.0 / mult
    };
    actors.hrGreeters.forEach((g) => { if (g && g.root) { g.root.visible = false; actorsGroup.remove(g.root); } });
    actors.hrGreeters = [];
    if (kind === 'homerun') {
      const isAmisBat = Boolean(data && data.isAmisBat);
      const gPal = isAmisBat
        ? { isAmis: true, primary: '#14213d', accent: '#c9382b', pants: '#f4f6f9', socks: '#14213d', trim: '#f2b705' }
        : { isAmis: false, primary: '#1d4ed8', accent: '#dc2626', pants: '#f8fafc', socks: '#1d4ed8', trim: '#ffffff' };
      const spots = [[-1.55, -0.65], [1.55, -0.65], [0.0, -1.55]];
      spots.forEach(([gx, gz], gi) => {
        const g = makeRig({ role: 'fielder', pos: 'DH', name: '隊友', number: String(11 + gi * 7), ...gPal });
        if (g.setBatVisible) g.setBatVisible(false);
        if (g.gloveMesh) g.gloveMesh.visible = false;
        g.root.position.set(gx, 0.04, gz);
        g.root.lookAt(-10, 0.04, -10);
        g.root.visible = false;
        actors.hrGreeters.push(g);
        actorsGroup.add(g.root);
      });
    }
    seq = {
      kind,
      t: 0,
      dur: durMap[kind] || 2.4 / mult,
      data: data || {},
      cutPhase: -1
    };
    trailPts.length = 0;

    if (kind === 'homerun') {
      crowd.triggerExcitement(5.5, Boolean(data && data.isAmisBat));
    } else if (data && data.runsScored > 0) {
      crowd.triggerExcitement(3.8, Boolean(data && data.isAmisBat));
    }
  }

  function seekSequenceRatio(ratio) {
    if (!seq) return;
    const r = Math.max(0, Math.min(0.98, Number(ratio) || 0));
    seq.t = Math.max(seq.t, seq.dur * r);
  }

  function skipSequence() {
    seq = null;
    flashMesh.visible = false;
    trailLine.visible = false;
    if (broadcastCtrl && broadcastCtrl.hideHalo) broadcastCtrl.hideHalo();
    actors.hrGreeters.forEach((g) => { if (g && g.root) g.root.visible = false; });
  }

  function enterVictoryStage(winTeam) {
    victoryMode = true;
    seq = null;
    clearActors();
    rosterKey = '';
    const pal = getTeamPalette(winTeam);
    const squad = (winTeam && winTeam.lineup ? winTeam.lineup.slice(0, 6) : []);
    squad.forEach((slot, i) => {
      const rig = makeRig({
        role: 'fielder', pos: slot.pos, name: slot.player.name, number: slot.player.number, ...pal
      });
      const angle = (i - 2.5) * 0.42;
      rig.root.position.set(Math.sin(angle) * 4.4, 0.25, -18.44 + Math.cos(angle) * 2.2);
      rig.root.lookAt(0, 1.2, -9.0);
      rig.setExpression('happy');
      actors.celebrateSquad.push(rig);
      actorsGroup.add(rig.root);
    });
    ballMesh.visible = false;
    ballShadow.visible = false;
    trailLine.visible = false;
    szGroup.visible = false;
    crowd.triggerExcitement(99, pal.isAmis);
    camCtrl.cutToPreset('victoryStage');
  }

  function updateBall(x, y, z) {
    ballMesh.visible = true;
    ballMesh.position.set(x, Math.max(0.11, y), z);
    ballMesh.rotation.x += 0.45;
    ballMesh.rotation.z += 0.25;
    ballShadow.visible = true;
    ballShadow.position.set(x, 0.08, z);
    const s = Math.max(0.35, 1 - y * 0.035);
    ballShadow.scale.setScalar(s);
  }

  let broadcastCtrl = null;
  function getBroadcastCtrl() {
    if (!broadcastCtrl) {
      broadcastCtrl = createBroadcastController({
        scene, camera, camCtrl, actors, BASE_PTS,
        updateBall, setTrail, trailPts, trailLine, flashMesh,
        ballMesh, ballShadow, szGroup,
        poseIdle, poseSwing, poseRun, poseField, poseSlide, poseEmote, posePitch,
        onEvent: (ev) => { if (opts.onEvent) opts.onEvent(ev); }
      });
    }
    return broadcastCtrl;
  }

  function stepSequence(dt, nowSec) {
    getBroadcastCtrl().step(seq, dt, nowSec, reducedMotion);
  }

  function applyCameraAntiClip() {
    const camPos = camera.position;
    const all = [actors.pitcher, actors.batter, actors.catcher, actors.homeUmp, actors.firstUmp,
      ...Object.values(actors.fielders), ...actors.runners];
    for (const rig of all) {
      if (!rig || !rig.root) continue;
      if (rig === actors.batter && !seq) { if (!replayCap.isActive()) rig.root.visible = true; continue; }
      // 保留 1P 打擊時隱藏主審規則
      const dx = rig.root.position.x - camPos.x;
      const dz = rig.root.position.z - camPos.z;
      const dy = (rig.root.position.y + 1.35) - camPos.y;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.85) {
        rig.root.visible = false;
      } else if (rig !== actors.homeUmp) {
        rig.root.visible = true;
      }
    }
  }

  function restorePlateActors(is1PBat) {
    if (broadcastCtrl && broadcastCtrl.hideHalo) broadcastCtrl.hideHalo();
    if (actors.batter) {
      const bl = Boolean(actors.batter.root.userData.batsLeft);
      actors.batter.root.position.set(bl ? 0.92 : -0.92, 0.04, 0.18);
      actors.batter.root.rotation.set(0, bl ? -Math.PI * 0.48 : Math.PI * 0.48, 0);
      actors.batter.root.scale.setScalar(1); actors.batter.root.visible = true;
      if (actors.batter.setBatVisible) actors.batter.setBatVisible(true);
      if (actors.batter.setHeadgear) actors.batter.setHeadgear('helmet');
    }
    if (actors.pitcher) { actors.pitcher.root.position.set(0, 0.18, -18.44); actors.pitcher.root.rotation.set(0, 0, 0); actors.pitcher.root.visible = true; }
    if (actors.catcher) { actors.catcher.root.position.set(0, 0.04, 1.55); actors.catcher.root.rotation.set(0, Math.PI, 0); actors.catcher.root.visible = true; }
    if (actors.homeUmp) { actors.homeUmp.root.position.set(0, 0.04, 2.55); actors.homeUmp.root.rotation.set(0, Math.PI, 0); actors.homeUmp.root.visible = !is1PBat; }
    actors.hrGreeters.forEach((g) => { if (g && g.root) g.root.visible = false; });
  }

  const _fGlovePos = new THREE.Vector3(), _fGloveQ = new THREE.Quaternion(), _fGloveOff = new THREE.Vector3();
  function renderFieldingSession(sess, dt, nowSec) {
    szGroup.visible = false; flashMesh.visible = false; pitchTrailDots.forEach((d) => { d.visible = false; });
    const b = sess.ball;
    updateBall(b.x, Math.max(0.08, b.y), b.z);
    const airProg = b.state === 'air' && b.flightDur > 0 ? Math.min(1, b.t / b.flightDur) : 0;
    const isThrow = b.state === 'throw';
    const throwProg = isThrow && b.flightDur > 0 ? Math.min(1, b.t / b.flightDur) : 0;
    let holderRig = null;
    let receiverRig = null;
    let receiverBestD = 4.2;
    if (isThrow && b.targetX != null && b.targetZ != null) {
      sess.fielders.forEach((f) => {
        const d = Math.hypot(f.x - b.targetX, f.z - b.targetZ);
        if (d < receiverBestD) {
          const rig = f.pos === 'P' ? actors.pitcher : (f.pos === 'C' ? actors.catcher : actors.fielders[f.pos]);
          if (rig) { receiverBestD = d; receiverRig = rig; }
        }
      });
    }
    sess.fielders.forEach((f, idx) => {
      const rig = f.pos === 'P' ? actors.pitcher : (f.pos === 'C' ? actors.catcher : actors.fielders[f.pos]);
      if (!rig) return;
      if (b.state === 'held' && b.holderIdx === idx) holderRig = rig;
      rig.root.visible = true;
      rig.root.position.set(f.x, f.pos === 'P' && Math.hypot(f.x, f.z + 18.44) < 2.2 ? 0.14 : 0.04, f.z);
      rig.root.rotation.set(0, f.rotY, 0);
      const nearFlyLand = b.state === 'air' && airProg > 0.50 && Math.hypot(f.x - b.landX, f.z - b.landZ) < 2.4;
      if (f.animState === 'dive') { const p = 1 - Math.max(0, Math.min(1, f.diveT / 0.52)); if (rig.isCC0) poseCC0Dive(rig, p, ballMesh.position); else poseField(rig, 'dive', p, nowSec); }
      else if (f.animState === 'throw') { const p = 1 - Math.max(0, Math.min(1, f.throwAnimT / 0.42)); if (rig.isCC0) poseCC0Throw(rig, p); else poseField(rig, 'throw', p, nowSec); }
      else if (f.animState === 'grounder') { if (rig.isCC0) poseCC0Grounder(rig, 0.55, ballMesh.position); else poseField(rig, 'grounder', 0.55, nowSec); }
      else if (rig === receiverRig) {
        // 接傳球壘手正面朝向來球方向並伸長手套接捕（絕不背對、絕不讓球卡在脖子）
        rig.root.lookAt(b.x, 0.04, b.z);
        if (rig.isCC0) poseCC0FirstBaseStretch(rig, Math.min(1, 0.35 + throwProg * 0.85), ballMesh.position);
        else poseIdle(rig, nowSec);
      }
      else if (nearFlyLand) { rig.root.lookAt(b.x, 0.04, b.z); poseField(rig, 'fly', Math.min(1, (airProg - 0.50) / 0.50), nowSec); }
      else if (f.animState === 'run') poseRun(rig, nowSec, { speed: 1.15, style: 'sprint' });
      else poseIdle(rig, nowSec);
    });
    // 傳球最後 25% 導引球精準飛入接球壘手手套內
    if (isThrow && receiverRig && throwProg > 0.72) {
      receiverRig.root.updateMatrixWorld(true);
      const tLeft = Boolean(receiverRig.root.userData && receiverRig.root.userData.throwsLeft);
      const hb = receiverRig.gloveBone || (receiverRig.bones && (tLeft ? receiverRig.bones.hand_r : receiverRig.bones.hand_l));
      if (hb) {
        hb.getWorldPosition(_fGlovePos); hb.getWorldQuaternion(_fGloveQ);
        _fGloveOff.set(0, 0.08, 0.025).applyQuaternion(_fGloveQ);
        _fGlovePos.add(_fGloveOff);
        const snapT = Math.min(1, (throwProg - 0.72) / 0.28);
        updateBall(
          THREE.MathUtils.lerp(b.x, _fGlovePos.x, snapT),
          Math.max(0.08, THREE.MathUtils.lerp(b.y, _fGlovePos.y, snapT)),
          THREE.MathUtils.lerp(b.z, _fGlovePos.z, snapT)
        );
      }
    }
    // 手動守備持球時，球跟著野手手套手；傳球揮臂階段改移至投球手
    if (holderRig) {
      holderRig.root.updateMatrixWorld(true);
      const isThrowing = Boolean(sess.throwAnim && sess.throwAnim > 0);
      const tLeft = Boolean(holderRig.root.userData && holderRig.root.userData.throwsLeft);
      const hb = isThrowing
        ? (holderRig.bones && (tLeft ? holderRig.bones.hand_l : holderRig.bones.hand_r))
        : (holderRig.gloveBone || (holderRig.bones && (tLeft ? holderRig.bones.hand_r : holderRig.bones.hand_l)));
      if (hb) {
        hb.getWorldPosition(_fGlovePos); hb.getWorldQuaternion(_fGloveQ);
        _fGloveOff.set(0, isThrowing ? 0.06 : 0.08, 0.025).applyQuaternion(_fGloveQ);
        _fGlovePos.add(_fGloveOff);
        updateBall(_fGlovePos.x, Math.max(0.08, _fGlovePos.y), _fGlovePos.z);
      }
    }
    sess.runners.forEach((r, idx) => {
      const rig = r.isBatter ? actors.batter : actors.runners[idx % Math.max(1, actors.runners.length)];
      if (!rig) return;
      rig.root.visible = !r.out && !r.scored;
      if (!rig.root.visible) return;
      if (rig.setBatVisible) rig.setBatVisible(false);
      rig.root.position.set(r.x, 0.04, r.z); rig.root.rotation.set(0, r.rotY, 0);
      if (r.safe) poseIdle(rig, nowSec); else poseRun(rig, nowSec, { speed: 1.2, style: 'sprint' });
    });
    fieldingVis.update(sess, nowSec, camCtrl);
  }

  function renderFrame(state, dt, nowSec) {
    lastDt = Math.min(0.05, Math.max(0.008, dt || 0.016));
    // 第一秒自動評估 FPS 選擇畫質
    if (!autoQualityChecked && dt > 0 && dt < 0.25) {
      autoFrames++;
      autoTimeAcc += dt;
      if (autoTimeAcc >= 1.0) {
        autoQualityChecked = true;
        const fps = autoFrames / autoTimeAcc;
        if (fps < 28) setQuality('low');
        else if (fps < 45) setQuality('medium');
      }
    }

    if (victoryMode && state && state.phase !== 'end') {
      victoryMode = false;
      actors.celebrateSquad.forEach((r) => { r.root.visible = false; });
      [actors.pitcher, actors.batter, actors.catcher, actors.homeUmp, actors.firstUmp, ...Object.values(actors.fielders)].forEach((r) => { if (r) r.root.visible = true; });
    }
    if (victoryMode) {
      actors.celebrateSquad.forEach((r) => poseEmote(r, 'celebrate', nowSec));
      crowd.update(dt, nowSec, reducedMotion);
      camCtrl.update(dt);
      doRender();
      return;
    }

    if (state && state.game) syncActors(state.game);
    if (state && (state.phase === 'ready' || state.phase === 'between' || state.phase === 'windup' || state.phase === 'flight')) {
      seq = null;
      restorePlateActors(state.controlRole === 'bat');
    }

    if (state && state.fieldingSession && state.fieldingSession.active) {
      camWasAway = true;
      renderFieldingSession(state.fieldingSession, dt, nowSec);
    } else if (seq) {
      camWasAway = true;
      fieldingVis.hide();
      stepSequence(dt, nowSec);
      if (seq && seq.t >= seq.dur) {
        seq = null;
        if (broadcastCtrl && broadcastCtrl.hideHalo) broadcastCtrl.hideHalo();
        actors.hrGreeters.forEach((g) => { if (g && g.root) g.root.visible = false; });
      }
    } else if (state) {
      fieldingVis.hide();
      restorePlateActors(state.controlRole === 'bat');
      // 投打對決即時畫面
      const is1PBat = state.controlRole === 'bat';
      const is1PPitch = state.controlRole === 'pitch';
      const inBatterIntro = state.batterIntroT > 0;
      szGroup.visible = (is1PBat || is1PPitch) && !inBatterIntro;
      szMat.opacity = is1PBat ? 0.58 : 0.25;

      // 鏡頭定位：1P 打擊／投球穩定不自動干擾，電腦對戰採中外野轉播望遠鏡頭（蓄力極慢推近）
      if (actors.homeUmp) actors.homeUmp.root.visible = !is1PBat;
      if (actors.catcher && actors.catcher.setOpacityFade) actors.catcher.setOpacityFade(is1PBat && !inBatterIntro ? 0.22 : 1);
      // 長鏡頭的左右位置跟著打者：右打者在畫面右邊時，鏡頭往左偏，投手就出現在打者左側、不擋住
      const camSide = actors.batter && actors.batter.root.userData.batsLeft ? -1 : 1;
      if (is1PBat || is1PPitch) camWasAway = false;
      const camOverride = CAMERA_CYCLE[cameraModeIdx].key;
      if (actors.batter) {
        actors.batter.root.visible = camOverride !== 'batterFpv';
        if (actors.batter.setOpacityFade) actors.batter.setOpacityFade(1);
      }
      if (actors.pitcher && actors.pitcher.setOpacityFade) {
        actors.pitcher.setOpacityFade(camOverride === 'pitcherPov' ? 0.16 : 1);
      }
      if (camOverride !== 'auto') {
        const cp = CAM_PRESETS[camOverride] || CAM_PRESETS.broadcastPitch;
        const pSide = actors.pitcher && actors.pitcher.root.userData.throwsLeft ? -1 : 1;
        const mx = (camOverride === 'broadcastPitch' || camOverride === 'batterFpv') ? camSide : (camOverride === 'pitcherPov' ? pSide : 1);
        camCtrl.cutTo(new THREE.Vector3(cp.pos.x * mx, cp.pos.y, cp.pos.z), new THREE.Vector3(cp.look.x * mx, cp.look.y, cp.look.z), cp.fov);
      } else if (state.batterIntroT > 0 && actors.batter) {
        // 下一棒上場：從投手那一側拍打者上半身，慢慢推近
        const bp = actors.batter.root.position, bl = actors.batter.root.userData.batsLeft ? -1 : 1;
        const k = Math.min(1, 1 - state.batterIntroT / 2);
        camCtrl.cutTo(new THREE.Vector3(bp.x + 2.6 * bl, 1.55, bp.z - 3.4 + k * 0.5), new THREE.Vector3(bp.x, 1.45, bp.z), 30 - k * 4);
        camWasAway = true;
      } else if (is1PBat) {
        camCtrl.cutToPreset('bat1P');
      } else if (is1PPitch) {
        const pp = CAM_PRESETS.pitch1P;
        camCtrl.cutTo(new THREE.Vector3(pp.pos.x * camSide, pp.pos.y, pp.pos.z), new THREE.Vector3(pp.look.x * camSide, pp.look.y, pp.look.z), pp.fov);
      } else {
        const zoom = state.phase === 'windup' ? (state.windupT || 0) * 0.6 : 0;
        const base = CAM_PRESETS.broadcastPitch;
        if (camWasAway) {
          camWasAway = false;
          camCtrl.cutTo(new THREE.Vector3(base.pos.x * camSide, base.pos.y, base.pos.z), new THREE.Vector3(base.look.x * camSide, base.look.y, base.look.z), base.fov);
        }
        camCtrl.trackTo(new THREE.Vector3(base.pos.x * camSide, base.pos.y, base.pos.z), new THREE.Vector3(base.look.x * camSide, base.look.y, base.look.z), base.fov - zoom, 0.32);
      }

      // 角色動作同步
      if (actors.pitcher) {
        actors.pitcher.setExpression('focused');
        if (state.phase === 'windup' || state.phase === 'flight') {
          posePitch(actors.pitcher, state.windupT || 0, Boolean(state.game && state.game.bases && state.game.bases.some(Boolean)));
        } else {
          poseIdle(actors.pitcher, nowSec);
        }
      }
      if (actors.batter) {
        actors.batter.setExpression('focused');
        if (state.swingAnimT > 0) {
          poseSwing(actors.batter, state.swingAnimT, state.swingMode || 'contact');
        } else {
          poseIdle(actors.batter, nowSec);
        }
      }
      const catcherTrackBall = (state.phase === 'flight' && ballMesh.visible && ballMesh.position.z < 1.35) ? ballMesh.position : null;
      if (actors.catcher) poseIdle(actors.catcher, nowSec, { ballWorldPos: catcherTrackBall });
      if (actors.homeUmp) poseIdle(actors.homeUmp, nowSec);
      if (actors.firstUmp) poseIdle(actors.firstUmp, nowSec);
      Object.values(actors.fielders).forEach((f) => poseIdle(f, nowSec));
      actors.runners.forEach((r) => poseIdle(r, nowSec));

      // 投球飛行中的 3D 球路（含變化球明顯弧度＋短短白色殘影）
      if (state.activePitch && state.pitchFlightT >= 0 && state.pitchFlightT <= 1.06) {
        const t = Math.min(1, state.pitchFlightT);
        const p = state.activePitch;
        const breakX = (p.breakX || 0) * 0.42;
        const breakY = (p.breakY || 0) * 0.36;
        // 依左右投偏移出手點（右投從 -X 右手側、左投從 +X 左手側出手），避免球憑空出現在投手帽頂
        const pLeft = Boolean(actors.pitcher && actors.pitcher.root.userData.throwsLeft);
        const relX = pLeft ? 0.48 : -0.48;
        const relY = 1.76;
        const relZ = -17.05;
        const posAt = (u) => {
          const cu = Math.max(0, Math.min(1, u));
          /* BB_LAB_V8 */
          if(p.labPitch && window.BBPitchLab)return window.BBPitchLab.world(p.labPitch,cu);
          const late = cu * cu * cu;
          // 終點對準物理計算的進壘點（y 正值＝偏高）；變化量在最後一段才出現
          const x = THREE.MathUtils.lerp(relX, (p.endX || 0) * 0.36, cu) + breakX * (late - cu);
          const y = THREE.MathUtils.lerp(relY, 0.95 + (p.endY || 0) * 0.38, cu) + Math.sin(cu * Math.PI) * 0.20 + breakY * (late - cu);
          const z = THREE.MathUtils.lerp(relZ, 0.05, cu);
          return [x, y, z];
        };
        const [bx, by, bz] = posAt(t);
        updateBall(bx, by, bz);
        for (let i = 0; i < pitchTrailDots.length; i++) {
          const tu = t - (i + 1) * 0.032;
          if (tu > 0.02) {
            const [tx, ty, tz] = posAt(tu);
            pitchTrailDots[i].position.set(tx, ty, tz);
            pitchTrailDots[i].visible = true;
          } else {
            pitchTrailDots[i].visible = false;
          }
        }
      } else {
        ballMesh.visible = false;
        ballShadow.visible = false;
        pitchTrailDots.forEach((d) => { d.visible = false; });
      }

      if (state.impactFlash && state.impactFlash.t > 0) {
        flashMesh.visible = true;
        flashMesh.position.set((state.impactFlash.x || 0) * 0.34, 0.95 - (state.impactFlash.y || 0) * 0.36, 0.05);
        flashMesh.material.opacity = Math.min(1, state.impactFlash.t * 2.5);
      } else {
        flashMesh.visible = false;
      }
    }

    crowd.update(dt, nowSec, reducedMotion);
    camCtrl.update(dt);
    applyCameraAntiClip();
    doRender();
  }

  function doRender() {
    if (quality === 'high' && composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function setQuality(q) {
    if (!['high', 'medium', 'low'].includes(q)) return;
    quality = q;
    const pr = q === 'high' ? 1.5 : (q === 'medium' ? 1.15 : 0.85);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr));
    stadium.setShadowQuality(q);
  }

  function setReducedMotion(flag) {
    reducedMotion = Boolean(flag);
    camCtrl.setReducedMotion(reducedMotion);
  }

  function getActorCheck() {
    const b = actors.batter;
    if (!b) return { batterVisible: false, batterDist: 99, inView: false };
    const bl = Boolean(b.root.userData.batsLeft);
    const dist = Math.hypot(b.root.position.x - (bl ? 0.92 : -0.92), b.root.position.z - 0.18);
    const inView = camCtrl.isAnyPointInView([b.root.position], 0.98);
    if (!b.root.visible || dist > 1.0) console.warn('[BB3D] Batter check warning:', { visible: b.root.visible, dist: +dist.toFixed(2), inView });
    return { batterVisible: b.root.visible, batterDist: +dist.toFixed(3), inView };
  }

  // 重播：每一格記下整個場面（所有球員姿勢、球、鏡頭）；投球階段從捕手後方看，打出去之後照當時的轉播鏡頭播
  const replayCap = makeReplayCapture({
    actorsGroup, ballMesh, camera,
    getRigs: () => actorsGroup.children.map((c) => c.userData.rig).filter(Boolean),
    getCamCutId: () => (broadcastCtrl && broadcastCtrl.getCamCutSeq ? broadcastCtrl.getCamCutSeq() : 0)
  });
  function captureReplaySnap(st) {
    const snap = replayCap.capture();
    snap.phase = st.phase;
    return snap;
  }
  function renderReplayFrame(rep, nowSec) {
    if (!rep || !rep.frame) return;
    const f = rep.frame;
    fieldingVis.hide(); flashMesh.visible = false; if (broadcastCtrl && broadcastCtrl.hideHalo) broadcastCtrl.hideHalo(); pitchTrailDots.forEach((d) => { d.visible = false; });
    // 打出去的球：擊球前後 ±0.30s 慢動作期間鏡頭完全固定在打者側拍，0.45s 後再硬切至轉播鏡頭
    const isBattedClip = rep.angle === 'replaySide';
    const useRecCam = isBattedClip && Boolean(rep.recCamLocked || (f.phase === 'fielding' && rep.sinceContact != null && rep.sinceContact >= 0.45));
    const sideShot = isBattedClip && !useRecCam;
    const ball = replayCap.apply(f, useRecCam, rep.next, rep.alpha);
    szGroup.visible = !isBattedClip; szMat.opacity = 0.6;
    if (ball && ball.vis) {
      updateBall(ball.x, ball.y, ball.z);
      if (rep.hitFlash > 0.02) {
        flashMesh.visible = true;
        flashMesh.position.set(ball.x, ball.y, ball.z);
        const s = 0.36 + (1 - rep.hitFlash) * 0.28;
        flashMesh.scale.set(s, s, 1);
        flashMesh.material.opacity = Math.min(0.95, rep.hitFlash);
      }
    } else { ballMesh.visible = false; ballShadow.visible = false; }
    if (sideShot) {
      // 打者面向本壘：右打站三壘側（x<0）、從一壘側往回拍他的正面；左打相反
      const side = f.batsLeft ? -1 : 1;
      camCtrl.cutTo(new THREE.Vector3(6.8 * side, 1.7, -1.2), new THREE.Vector3(-0.5 * side, 1.0, -1.4), 32);
    } else if (!useRecCam) camCtrl.cutToPreset('replayCatcher');
    doRender();
  }
  function endReplay() { replayCap.end(); }
  function setShowcasePose(opts = {}) {
    victoryMode = false; seq = null; fieldingVis.hide();
    szGroup.visible = false; ballMesh.visible = false; ballShadow.visible = false;
    let target = opts.useBatter ? actors.batter : actors.pitcher;
    if (opts.customCfg && cc0Pack) {
      if (actors._showcase) actorsGroup.remove(actors._showcase.root);
      actors._showcase = makeRig(opts.customCfg);
      actorsGroup.add(actors._showcase.root); target = actors._showcase;
    }
    if (!target) return;
    [actors.pitcher, actors.batter, actors.catcher, actors.homeUmp, actors.firstUmp, actors._showcase, ...Object.values(actors.fielders), ...actors.runners].forEach((r) => { if (r) r.root.visible = (r === target); });
    const px = 0, pz = -18.44, py = 0.18;
    target.root.position.set(px, py, pz); target.root.rotation.set(0, 0, 0);
    if (opts.lighting === 'day') renderer.toneMappingExposure = 1.25; else if (opts.lighting === 'night') renderer.toneMappingExposure = 0.88;
    if (opts.tpose) setTPose(target);
    else if (opts.anim === 'pitch') poseCC0Pitch(target, opts.progress || 0, false, 0.016);
    else if (opts.anim === 'swing') poseCC0Swing(target, opts.progress || 0, 'normal', 0.016);
    else if (opts.anim === 'bunt') poseCC0Swing(target, opts.progress || 0, 'bunt', 0.016);
    else if (opts.anim === 'run') poseCC0Run(target, (opts.progress || 0) * 1.1, { sprint: true });
    else if (opts.anim === 'fly') poseCC0Field(target, 'fly', opts.progress || 0, 0.016);
    else if (opts.anim === 'throw') poseCC0Throw(target, opts.progress || 0);
    else if (opts.anim === 'grounder') poseCC0Grounder(target, opts.progress || 0);
    else if (opts.anim === 'dive') poseCC0Dive(target, opts.progress || 0);
    else if (opts.anim === 'slide') poseCC0Slide(target, opts.progress || 0);
    else poseCC0Idle(target, 0.016);
    const rad = ((opts.angleDeg || 0) * Math.PI) / 180, dist = opts.dist || 3.45, lookY = opts.lookY != null ? opts.lookY : 0.96, camY = opts.camY != null ? opts.camY : 1.12;
    camCtrl.cutTo(new THREE.Vector3(px + Math.sin(rad) * dist, py + camY, pz + Math.cos(rad) * dist), new THREE.Vector3(px, py + lookY, pz), opts.fov || 36);
    doRender();
  }
  const { zoneToStage, stageToZone, zoneScreenSignX } = makeZoneHelpers(camera);
  const drawOverlay2D = (ctx, st) => drawStageOverlay2D(ctx, st, zoneToStage);

  async function loadModels(onProgress) {
    try {
      cc0Pack = await loadCC0ModelPack(onProgress);
      usingCC0 = true;
      rosterKey = ''; // 強制下次重建全場 CC0 球員
      return { ok: true };
    } catch (err) {
      cc0Pack = null;
      usingCC0 = false;
      return { ok: false, error: String(err && err.message ? err.message : err) };
    }
  }
  const portraitRenderer = createPortraitRenderer({ renderer, getPack: () => cc0Pack });
  const _pickV = new THREE.Vector3();
  // 點擊 3D 場上壘包（傳入 1600x900 stage 座標，回傳 1=一壘, 2=二壘, 3=三壘, 4=本壘, 0=未點中）
  function pickBaseAtStage(stageX, stageY) {
    camera.updateMatrixWorld(true);
    const mapIdxToBase = [4, 1, 2, 3]; // BASE_PTS: [0]=本壘, [1]=一壘, [2]=二壘, [3]=三壘
    let bestBase = 0;
    let bestDist = 66;
    for (let i = 0; i < BASE_PTS.length; i++) {
      _pickV.copy(BASE_PTS[i]).setY(0.35).project(camera);
      if (_pickV.z <= -1 || _pickV.z >= 1) continue;
      const sx = (_pickV.x * 0.5 + 0.5) * 1600;
      const sy = (1 - (_pickV.y * 0.5 + 0.5)) * 900;
      const d = Math.hypot(stageX - sx, stageY - sy);
      if (d < bestDist) {
        bestDist = d;
        bestBase = mapIdxToBase[i];
      }
    }
    return bestBase;
  }
  function pickRunnerAtStage(stageX, stageY, session) {
    if (!session || !session.runners || !session.runners.length) return -1;
    camera.updateMatrixWorld(true);
    let bestIdx = -1;
    let bestDist = 78;
    for (let i = 0; i < session.runners.length; i++) {
      const r = session.runners[i];
      if (!r || r.out || r.scored) continue;
      _pickV.set(r.x, 1.05, r.z).project(camera);
      if (_pickV.z < -1 || _pickV.z > 1) continue;
      const sx = (_pickV.x * 0.5 + 0.5) * 1600;
      const sy = (-_pickV.y * 0.5 + 0.5) * 900;
      const d = Math.hypot(sx - stageX, sy - stageY);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    return bestIdx;
  }


  if (typeof window !== 'undefined') {
    window.BBPortraits = {
      getUrl: (player, team, role) => portraitRenderer.getUrl(player, team, role),
      prebakeGame: (g) => portraitRenderer.prebakeGame(g),
      clearCache: () => portraitRenderer.clearCache(),
      size: () => portraitRenderer.size()
    };
  }

  const api = {

    loadModels,
    getPortraitUrl: (player, team, role) => portraitRenderer.getUrl(player, team, role),
    prebakePortraits: (g) => portraitRenderer.prebakeGame(g),
    pickBaseAtStage,
    pickRunnerAtStage,
    isUsingCC0: () => usingCC0,
    renderFrame,
    drawOverlay2D,
    zoneToStage,
    stageToZone,
    zoneScreenSignX,
    startSequence,
    playPickoffSequence: (data) => startSequence('pickoff', data || {}, 1),
    seekSequenceRatio,
    getBroadcastTelemetry: () => getBroadcastCtrl().getTelemetry(),
    getCameraState: () => ({ pos: [camera.position.x, camera.position.y, camera.position.z], quat: [camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w], fov: camera.fov }),
    skipSequence,
    isSequenceActive: () => Boolean(seq),
    getSequenceDuration: () => (seq ? seq.dur : 0),
    enterVictoryStage,
    setQuality,
    getQuality: () => quality,
    setReducedMotion,
    getActorCheck,
    setShowcasePose,
    cycleCameraMode,
    resetCameraMode,
    getCameraMode,
    captureReplaySnap,
    renderReplayFrame,
    endReplay,
    umpCall,
    measureFootSlipCm: (useBatter, clipName) => measureFootSlipCm(useBatter ? actors.batter : actors.pitcher, clipName),
    dispose() {
      renderer.dispose();
    }
  };
  if (typeof window !== 'undefined') window.__bbDirector = api;
  return api;
}
