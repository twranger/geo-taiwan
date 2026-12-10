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
import { poseCC0Idle, poseCC0Pitch, poseCC0Swing, poseCC0Run, poseCC0Slide, poseCC0Field, poseCC0Emote, poseCC0Throw, poseCC0Grounder, poseCC0Dive, setTPose } from './bb3d-model-anim.js';
import { createFieldingVisuals } from './bb3d-fielding-view.js';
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
    if (cc0Pack) {
      return createCC0PlayerRig(cc0Pack, {
        ...cfg,
        batsLeft: cfg.bats === 'L',
        throwsLeft: cfg.throws === 'L'
      });
    }
    return createPlayerRig(cfg);
  }
  function poseIdle(rig, nowSec, extra) {
    if (!rig) return;
    if (rig.isCC0) poseCC0Idle(rig, lastDt, extra); else pIdle(rig, nowSec);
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
  renderer.toneMappingExposure = 1.05;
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
  const flashMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#fff7ad', transparent: true, opacity: 0.0 })
  );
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
    fielders: {}, runners: [], celebrateSquad: []
  };
  let rosterKey = '';
  let replayBatter = null; // 重播時，打者已換人：另外放一個剛剛那位打者
  function clearActors() {
    while (actorsGroup.children.length) actorsGroup.remove(actorsGroup.children[0]);
    replayBatter = null;
    actors.fielders = {};
    actors.runners = [];
    actors.celebrateSquad = [];
  }
  function syncActors(game) {
    if (!game || !game.teams) return;
    const batTeam = game.half === 'top' ? game.teams.away : game.teams.home;
    const fldTeam = game.half === 'top' ? game.teams.home : game.teams.away;
    const batter = batTeam.lineup[batTeam.batterIdx % batTeam.lineup.length];
    const pitcher = fldTeam.pitchers[fldTeam.activePitcherIdx || 0];
    const key = `${game.half}_${batter.player.id}_${pitcher.id}_${(game.bases || []).map((b) => (b ? b.id : '-')).join(',')}`;
    stadium.updateScoreboard(game);
    if (key === rosterKey) return;
    rosterKey = key;
    clearActors();
    const batPal = getTeamPalette(batTeam);
    const fldPal = getTeamPalette(fldTeam);

    // 投手
    actors.pitcher = makeRig({
      role: 'pitcher', pos: 'P', name: pitcher.name, number: pitcher.number,
      throws: pitcher.throws || 'R', ...fldPal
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
    actors.batter = makeRig(batterCfg);
    Object.assign(actors.batter, { cfgKey: `${game.half}_${batter.player.id}`, cfg: batterCfg });
    actors.batter.root.position.set(batsL ? 0.92 : -0.92, 0.04, 0.05);
    actors.batter.root.rotation.y = batsL ? -Math.PI * 0.45 : Math.PI * 0.45;
    actorsGroup.add(actors.batter.root);

    // 捕手
    actors.catcher = makeRig({
      role: 'catcher', pos: 'C', name: '捕手', number: 2, throws: 'R', ...fldPal
    });
    actors.catcher.root.position.set(0, 0.04, 1.55);
    actors.catcher.root.rotation.y = Math.PI; // 面向投手 (-Z)
    actorsGroup.add(actors.catcher.root);

    // 主審與一壘審
    actors.homeUmp = makeRig({ role: 'umpire', name: 'UMP' });
    actors.homeUmp.root.position.set(0, 0.04, 2.75);
    actors.homeUmp.root.rotation.y = Math.PI;
    actorsGroup.add(actors.homeUmp.root);

    actors.firstUmp = makeRig({ role: 'umpire', name: 'UMP1' });
    actors.firstUmp.root.position.set(22.2, 0.04, -17.2);
    actors.firstUmp.root.rotation.y = -Math.PI * 0.65;
    actorsGroup.add(actors.firstUmp.root);

    // 七位內外野守備員
    ['1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'].forEach((pKey, idx) => {
      const slot = fldTeam.lineup.find((s) => s.pos === pKey) || fldTeam.lineup[idx % fldTeam.lineup.length];
      const rig = makeRig({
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
      const rig = makeRig({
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
      homerun: 5.6 / mult,
      strikeout: 1.5 / mult,
      walk: 1.8 / mult,
      steal: 2.0 / mult,
      inning: 2.0 / mult
    };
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

  function skipSequence() {
    seq = null;
    flashMesh.visible = false;
    trailLine.visible = false;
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

  function stepSequence(dt, nowSec) {
    if (actors.catcher) poseIdle(actors.catcher, nowSec);
    if (actors.homeUmp) poseIdle(actors.homeUmp, nowSec);
    if (actors.firstUmp) poseIdle(actors.firstUmp, nowSec);
    Object.values(actors.fielders).forEach((f) => poseIdle(f, nowSec));
    if (!seq) return;
    seq.t += dt;
    const p = Math.min(1, seq.t / seq.dur);
    const d = seq.data;
    szGroup.visible = false;

    // 1. 滾地球：0.12s 停格閃光 → 內野鏡頭追滾球 → 守備員接球推近 → 追傳一壘 0.5s 慢動作 ＋ 一壘審手勢
    if (seq.kind === 'grounder') {
      const fKey = (d.fielderPos && actors.fielders[d.fielderPos]) ? d.fielderPos : 'SS';
      const fld = actors.fielders[fKey];
      const landX = d.landing ? d.landing.x : -10;
      const landZ = d.landing ? -d.landing.y : -34;
      const isOut = d.result === 'OUT' || d.result === 'DP' || d.result === 'GO';

      if (seq.t < 0.12) {
        // 擊球停格閃光
        flashMesh.visible = true;
        flashMesh.position.set(0, 0.95, 0);
        flashMesh.material.opacity = 0.85;
        if (actors.batter) poseSwing(actors.batter, 0.44, 'contact');
        updateBall(0, 0.95, 0);
        return;
      }
      flashMesh.visible = false;

      if (p < 0.45) {
        const u = p / 0.45;
        const bx = landX * u;
        const bz = landZ * u;
        const bounce = Math.abs(Math.sin(u * Math.PI * 3.5)) * (1 - u) * 0.9;
        updateBall(bx, 0.14 + bounce, bz);
        if (seq.cutPhase !== 0) {
          seq.cutPhase = 0;
          camCtrl.cutToPreset('infieldHigh');
        }
        camCtrl.trackTo(new THREE.Vector3(bx * 0.45, 7.5 - u * 3.5, bz * 0.35 + 14), new THREE.Vector3(bx, 0.8, bz), 36, 0.22);
        if (fld) {
          fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.18);
          fld.root.lookAt(bx, 0.04, bz);
          if (u > 0.72) poseField(fld, 'ground', (u - 0.72) / 0.28);
          else poseRun(fld, nowSec, 1.1);
        }
      } else {
        // 傳向一壘（末端 0.5 秒慢動作）
        const rawU = (p - 0.45) / 0.55;
        const u = rawU > 0.65 ? 0.65 + (rawU - 0.65) * 0.65 : rawU;
        const tThrow = Math.min(1, u * 1.15);
        const tx = THREE.MathUtils.lerp(landX, 19.4, tThrow);
        const tz = THREE.MathUtils.lerp(landZ, -19.4, tThrow);
        const ty = 1.2 + Math.sin(tThrow * Math.PI) * 2.1;
        updateBall(tx, ty, tz);
        if (seq.cutPhase !== 1) {
          seq.cutPhase = 1;
          camCtrl.cutToPreset('firstBasePlay');
        }
        camCtrl.trackTo(new THREE.Vector3(25.2, 3.2, -11.8), new THREE.Vector3(19.4, 1.0, -19.4), 30, 0.25);
        if (fld) poseField(fld, 'throw', Math.min(1, rawU * 2.5));
        if (actors.firstUmp && rawU > 0.55) {
          poseEmote(actors.firstUmp, isOut ? 'umpOut' : 'umpSafe', nowSec);
        }
      }
      // 打者全力衝刺一壘
      if (actors.batter) {
        const runU = Math.min(1, p * 1.08);
        actors.batter.root.position.set(19.4 * runU, 0.04, -19.4 * runU);
        actors.batter.root.lookAt(19.4, 0.04, -19.4);
        poseRun(actors.batter, nowSec, 1.25);
      }
      return;
    }

    // 2. 平飛／高飛球：高處廣角追球 → 推近接球外野手 → 安打後跟拍跑者與回傳
    if (seq.kind === 'fly' || seq.kind === 'liner') {
      const fKey = (d.fielderPos && actors.fielders[d.fielderPos]) ? d.fielderPos : 'CF';
      const fld = actors.fielders[fKey];
      const landX = d.landing ? d.landing.x : 0;
      const landZ = d.landing ? -d.landing.y : -78;
      const peakH = seq.kind === 'fly' ? 24 : 9.5;
      const caught = Boolean(d.caughtInAir);

      if (seq.t < 0.12) {
        flashMesh.visible = true;
        flashMesh.position.set(0, 1.05, 0);
        flashMesh.material.opacity = 0.9;
        if (actors.batter) poseSwing(actors.batter, 0.45, 'power');
        return;
      }
      flashMesh.visible = false;

      if (p < 0.62) {
        const u = p / 0.62;
        const bx = landX * u;
        const bz = landZ * u;
        const by = 1.1 + Math.sin(u * Math.PI) * peakH;
        updateBall(bx, by, bz);
        if (seq.cutPhase !== 0) {
          seq.cutPhase = 0;
          camCtrl.cutToPreset('outfieldHigh');
        }
        // 球落點前順暢推近接球外野手
        const camX = THREE.MathUtils.lerp(0, landX * 0.72, u * u);
        const camY = THREE.MathUtils.lerp(22, 5.2, u * u);
        const camZ = THREE.MathUtils.lerp(18, landZ + 18, u * u);
        camCtrl.trackTo(new THREE.Vector3(camX, camY, camZ), new THREE.Vector3(bx, Math.max(1.2, by * 0.55), bz), 40, 0.24);
        if (fld) {
          fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.12);
          fld.root.lookAt(bx, 0.04, bz);
          if (u > 0.76) poseField(fld, caught ? 'fly' : 'dive', (u - 0.76) / 0.24);
          else poseRun(fld, nowSec, 1.15);
        }
      } else {
        const u = (p - 0.62) / 0.38;
        if (caught) {
          updateBall(landX, 1.5, landZ);
          if (fld) {
            poseEmote(fld, 'fistpump', nowSec);
            fld.setExpression('happy');
          }
          camCtrl.trackTo(new THREE.Vector3(landX + 5, 3.2, landZ + 8.5), new THREE.Vector3(landX, 1.2, landZ), 30, 0.22);
        } else {
          // 長打／安打：外野手轉傳中繼回本壘＋跑者滑壘
          const cutX = landX * 0.35;
          const cutZ = landZ * 0.45;
          const tx = u < 0.5 ? THREE.MathUtils.lerp(landX, cutX, u * 2) : THREE.MathUtils.lerp(cutX, 0, (u - 0.5) * 2);
          const tz = u < 0.5 ? THREE.MathUtils.lerp(landZ, cutZ, u * 2) : THREE.MathUtils.lerp(cutZ, 0, (u - 0.5) * 2);
          const ty = 1.4 + Math.sin((u * 2 % 1) * Math.PI) * 3.8;
          updateBall(tx, ty, tz);
          if (d.runsScored > 0) {
            if (seq.cutPhase !== 1) { seq.cutPhase = 1; camCtrl.cutToPreset('homePlatePlay'); }
            if (actors.batter) {
              actors.batter.root.position.set(THREE.MathUtils.lerp(-14, 0, u), 0.04, THREE.MathUtils.lerp(-14, 0, u));
              actors.batter.root.lookAt(0, 0.04, 0);
              if (u > 0.68) poseSlide(actors.batter, true);
              else poseRun(actors.batter, nowSec, 1.3);
            }
          } else {
            camCtrl.trackTo(new THREE.Vector3(24, 5.5, -28), new THREE.Vector3(10, 1.2, -26), 36, 0.24);
          }
        }
      }
      if (actors.batter && !(p >= 0.62 && !caught && d.runsScored > 0)) {
        const bU = Math.min(1, p * 1.1);
        const targetB = d.bases >= 2 ? BASE_PTS[2] : BASE_PTS[1];
        actors.batter.root.position.lerpVectors(BASE_PTS[0], targetB, bU);
        actors.batter.root.lookAt(targetB.x, 0.04, targetB.z);
        poseRun(actors.batter, nowSec, 1.2);
      }
      return;
    }

    // 3. 全壘打：追球飛過大牆落入看台 → 側面跟拍慢跑繞壘 → 進本壘擊掌
    if (seq.kind === 'homerun') {
      const landX = d.landing ? d.landing.x : 18;
      const landZ = -134;
      if (seq.t < 0.12) {
        flashMesh.visible = true;
        flashMesh.position.set(0, 1.05, 0);
        flashMesh.material.opacity = 1.0;
        if (actors.batter) poseSwing(actors.batter, 0.45, 'power');
        return;
      }
      flashMesh.visible = false;

      if (p < 0.48) {
        const u = p / 0.48;
        const bx = landX * u;
        const bz = landZ * u;
        const by = 1.2 + Math.sin(u * Math.PI) * 32 + u * 6;
        updateBall(bx, by, bz);
        trailPts.push(new THREE.Vector3(bx, by, bz));
        if (trailPts.length > 26) trailPts.shift();
        setTrail(trailPts);
        if (seq.cutPhase !== 0) {
          seq.cutPhase = 0;
          camCtrl.cutToPreset('hrLaunch');
        }
        camCtrl.trackTo(
          new THREE.Vector3(bx * 0.42 - 8, 8 + u * 16, bz * 0.55 + 22),
          new THREE.Vector3(bx, by * 0.85, bz),
          40, 0.25
        );
      } else {
        // 側面跟拍打者全壘打慢跑繞壘
        trailLine.visible = false;
        ballMesh.visible = false;
        ballShadow.visible = false;
        const u = (p - 0.48) / 0.52;
        const seg = Math.min(3, Math.floor(u * 4));
        const sub = (u * 4) - seg;
        const p0 = BASE_PTS[seg];
        const p1 = BASE_PTS[(seg + 1) % 4];
        const rx = THREE.MathUtils.lerp(p0.x, p1.x, sub);
        const rz = THREE.MathUtils.lerp(p0.z, p1.z, sub);
        if (actors.batter) {
          actors.batter.root.position.set(rx, 0.04, rz);
          actors.batter.root.lookAt(p1.x, 0.04, p1.z);
          actors.batter.setExpression('happy');
          if (u > 0.9) poseEmote(actors.batter, 'celebrate', nowSec);
          else poseRun(actors.batter, nowSec, 0.72);
        }
        if (seq.cutPhase !== 1) {
          seq.cutPhase = 1;
          camCtrl.cutTo(new THREE.Vector3(rx + 9, 3.0, rz + 7), new THREE.Vector3(rx, 1.15, rz), 32);
        }
        camCtrl.trackTo(new THREE.Vector3(rx + 8.5, 2.8, rz + 7.5), new THREE.Vector3(rx, 1.15, rz), 32, 0.26);
      }
      return;
    }

    // 4. 三振特寫：捕手後方特寫，投手握拳歡呼，打者低頭懊惱
    if (seq.kind === 'strikeout') {
      if (seq.cutPhase !== 0) {
        seq.cutPhase = 0;
        camCtrl.cutToPreset('strikeoutCloseup');
      }
      camCtrl.trackTo(new THREE.Vector3(1.1, 1.8, 3.2), new THREE.Vector3(0, 1.25, -2.5), 29, 0.35);
      if (actors.pitcher) {
        actors.pitcher.setExpression('happy');
        poseEmote(actors.pitcher, 'fistpump', nowSec);
      }
      if (actors.batter) {
        actors.batter.setExpression('frustrated');
        poseEmote(actors.batter, 'frustrated', nowSec);
      }
      return;
    }

    // 5. 四壞球：打者丟棒慢跑上一壘
    if (seq.kind === 'walk') {
      if (actors.batter) {
        actors.batter.root.position.lerpVectors(BASE_PTS[0], BASE_PTS[1], p);
        actors.batter.root.lookAt(19.4, 0.04, -19.4);
        poseRun(actors.batter, nowSec, 0.65);
        camCtrl.trackTo(new THREE.Vector3(14, 3.2, -2), actors.batter.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 36, 0.28);
      }
      return;
    }

    // 6. 盜壘：跟拍跑者＋捕手傳二壘＋游擊手觸殺
    if (seq.kind === 'steal') {
      const tx = THREE.MathUtils.lerp(0, 0, p);
      const tz = THREE.MathUtils.lerp(1.4, -38.8, Math.min(1, p * 1.15));
      updateBall(tx, 1.5 + Math.sin(p * Math.PI) * 2.2, tz);
      const rx = THREE.MathUtils.lerp(19.4, 0, p);
      const rz = THREE.MathUtils.lerp(-19.4, -38.8, p);
      if (actors.runners[0]) {
        actors.runners[0].root.position.set(rx, 0.04, rz);
        actors.runners[0].root.lookAt(0, 0.04, -38.8);
        if (p > 0.72) poseSlide(actors.runners[0], true);
        else poseRun(actors.runners[0], nowSec, 1.35);
      }
      camCtrl.trackTo(new THREE.Vector3(rx + 9, 3.4, rz + 9), new THREE.Vector3(rx, 1.0, rz), 34, 0.22);
      return;
    }

    // 7. 換局 2 秒花蓮球場與中央山脈全景空拍掠過
    if (seq.kind === 'inning') {
      const ang = -0.65 + p * 1.3;
      camCtrl.trackTo(
        new THREE.Vector3(Math.sin(ang) * 58, 28 - p * 6, 36 - p * 18),
        new THREE.Vector3(0, 4, -55),
        46, 0.35
      );
    }
  }

  function applyCameraAntiClip() {
    const camPos = camera.position;
    const all = [actors.pitcher, actors.batter, actors.catcher, actors.homeUmp, actors.firstUmp,
      ...Object.values(actors.fielders), ...actors.runners];
    for (const rig of all) {
      if (!rig || !rig.root) continue;
      if (rig === actors.batter && !seq) { if (!(replayBatter && replayBatter.root.visible)) rig.root.visible = true; continue; }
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
    if (replayBatter) replayBatter.root.visible = false;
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
  }

  function renderFieldingSession(sess, dt, nowSec) {
    szGroup.visible = false; flashMesh.visible = false; pitchTrailDots.forEach((d) => { d.visible = false; });
    const b = sess.ball;
    updateBall(b.x, Math.max(0.08, b.y), b.z);
    sess.fielders.forEach((f) => {
      const rig = f.pos === 'P' ? actors.pitcher : (f.pos === 'C' ? actors.catcher : actors.fielders[f.pos]);
      if (!rig) return;
      rig.root.visible = true;
      rig.root.position.set(f.x, f.pos === 'P' && Math.hypot(f.x, f.z + 18.44) < 2.2 ? 0.14 : 0.04, f.z);
      rig.root.rotation.set(0, f.rotY, 0);
      if (f.animState === 'dive') { const p = 1 - Math.max(0, Math.min(1, f.diveT / 0.52)); if (rig.isCC0) poseCC0Dive(rig, p, ballMesh.position); else poseField(rig, 'dive', p, nowSec); }
      else if (f.animState === 'throw') { const p = 1 - Math.max(0, Math.min(1, f.throwAnimT / 0.42)); if (rig.isCC0) poseCC0Throw(rig, p); else poseField(rig, 'throw', p, nowSec); }
      else if (f.animState === 'grounder') { if (rig.isCC0) poseCC0Grounder(rig, 0.55, ballMesh.position); else poseField(rig, 'grounder', 0.55, nowSec); }
      else if (f.animState === 'run') poseRun(rig, nowSec, { speed: 1.15, style: 'sprint' });
      else poseIdle(rig, nowSec);
    });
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
      const checkPts = [];
      if (ballMesh.visible) checkPts.push(ballMesh.position);
      if (actors.batter && actors.batter.root.visible) checkPts.push(actors.batter.root.position);
      if (actors.pitcher && actors.pitcher.root.visible) checkPts.push(actors.pitcher.root.position);
      if (checkPts.length && !camCtrl.isAnyPointInView(checkPts, 0.96)) {
        camCtrl.trackPreset(seq.kind === 'fly' || seq.kind === 'homerun' ? 'outfieldHigh' : 'infieldHigh', 0.16);
      }
      if (seq && seq.t >= seq.dur) seq = null;
    } else if (state) {
      fieldingVis.hide();
      restorePlateActors(state.controlRole === 'bat');
      // 投打對決即時畫面
      const is1PBat = state.controlRole === 'bat';
      const is1PPitch = state.controlRole === 'pitch';
      szGroup.visible = is1PBat || is1PPitch;
      szMat.opacity = is1PBat ? 0.58 : 0.25;

      // 鏡頭定位：1P 打擊／投球穩定不自動干擾，電腦對戰採中外野轉播望遠鏡頭（蓄力極慢推近）
      if (actors.homeUmp) actors.homeUmp.root.visible = !is1PBat;
      if (actors.catcher && actors.catcher.setOpacityFade) actors.catcher.setOpacityFade(is1PBat ? 0.22 : 1);
      // 長鏡頭的左右位置跟著打者：右打者在畫面右邊時，鏡頭往左偏，投手就出現在打者左側、不擋住
      const camSide = actors.batter && actors.batter.root.userData.batsLeft ? -1 : 1;
      if (is1PBat || is1PPitch) camWasAway = false;
      const camOverride = CAMERA_CYCLE[cameraModeIdx].key;
      if (camOverride !== 'auto') {
        const cp = CAM_PRESETS[camOverride] || CAM_PRESETS.broadcastPitch;
        const mx = camOverride === 'broadcastPitch' ? camSide : 1;
        camCtrl.cutTo(new THREE.Vector3(cp.pos.x * mx, cp.pos.y, cp.pos.z), new THREE.Vector3(cp.look.x * mx, cp.look.y, cp.look.z), cp.fov);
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
      if (actors.catcher) poseIdle(actors.catcher, nowSec, { ballWorldPos: ballMesh.visible ? ballMesh.position : null });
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
        const posAt = (u) => {
          const cu = Math.max(0, Math.min(1, u));
          const late = cu * cu * cu;
          // 終點對準物理計算的進壘點（y 正值＝偏高）；變化量在最後一段才出現
          const x = THREE.MathUtils.lerp(0, (p.endX || 0) * 0.36, cu) + breakX * (late - cu);
          const y = THREE.MathUtils.lerp(1.68, 0.95 + (p.endY || 0) * 0.38, cu) + Math.sin(cu * Math.PI) * 0.24 + breakY * (late - cu);
          const z = THREE.MathUtils.lerp(-17.8, 0.05, cu);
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

  function captureReplaySnap(st) {
    return {
      ball: { vis: ballMesh.visible, x: ballMesh.position.x, y: ballMesh.position.y, z: ballMesh.position.z },
      windupT: st.windupT || 0, swingAnimT: st.swingAnimT || 0, swingMode: st.swingMode || 'normal',
      batterKey: actors.batter ? actors.batter.cfgKey : '', batterCfg: actors.batter ? actors.batter.cfg : null,
      batterPos: actors.batter ? [actors.batter.root.position.x, actors.batter.root.position.y, actors.batter.root.position.z] : null,
      batterRotY: actors.batter ? actors.batter.root.rotation.y : 0
    };
  }
  function renderReplayFrame(rep, nowSec) {
    if (!rep || !rep.frame) return;
    const f = rep.frame;
    fieldingVis.hide(); flashMesh.visible = false; pitchTrailDots.forEach((d) => { d.visible = false; });
    restorePlateActors(rep.angle === 'replayCatcher');
    if (actors.catcher && actors.catcher.setOpacityFade) actors.catcher.setOpacityFade(rep.angle === 'replayCatcher' ? 0.3 : 1);
    szGroup.visible = rep.angle === 'replayCatcher'; szMat.opacity = 0.6;
    if (actors.pitcher) posePitch(actors.pitcher, f.windupT || 0, false);
    // 重播的是上一球：如果打者已經換人，就用剛剛那位打者的模型
    let rb = actors.batter;
    if (rb && f.batterCfg && f.batterKey && f.batterKey !== rb.cfgKey) {
      if (!replayBatter || replayBatter.cfgKey !== f.batterKey) {
        if (replayBatter) actorsGroup.remove(replayBatter.root);
        replayBatter = makeRig(f.batterCfg); replayBatter.cfgKey = f.batterKey; actorsGroup.add(replayBatter.root);
      }
      rb.root.visible = false; replayBatter.root.visible = true; rb = replayBatter;
    }
    if (rb) {
      if (f.batterPos) rb.root.position.set(f.batterPos[0], f.batterPos[1], f.batterPos[2]);
      if (typeof f.batterRotY === 'number') rb.root.rotation.y = f.batterRotY;
      if (f.swingAnimT > 0) poseSwing(rb, f.swingAnimT, f.swingMode || 'normal'); else poseIdle(rb, nowSec);
    }
    if (f.ball && f.ball.vis) updateBall(f.ball.x, f.ball.y, f.ball.z); else { ballMesh.visible = false; ballShadow.visible = false; }
    camCtrl.cutToPreset(rep.angle || 'replayCatcher');
    applyCameraAntiClip(); doRender();
  }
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
  return {
    loadModels,
    isUsingCC0: () => usingCC0,
    renderFrame,
    drawOverlay2D,
    zoneToStage,
    stageToZone,
    zoneScreenSignX,
    startSequence,
    skipSequence,
    isSequenceActive: () => Boolean(seq),
    enterVictoryStage,
    setQuality,
    getQuality: () => quality,
    setReducedMotion,
    getActorCheck,
    setShowcasePose,
    cycleCameraMode,
    getCameraMode,
    captureReplaySnap,
    renderReplayFrame,
    measureFootSlipCm: (useBatter, clipName) => measureFootSlipCm(useBatter ? actors.batter : actors.pitcher, clipName),
    dispose() {
      renderer.dispose();
    }
  };
}
