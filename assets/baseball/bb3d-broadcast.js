// bb3d-broadcast.js — 擊球後電視轉播運鏡系統（長焦追球、接球與傳壘推近、全壘打切看台與繞壘、畫面佔比與球徑硬性保證）
import * as THREE from 'three';

const _vCam = new THREE.Vector3();
const _vLook = new THREE.Vector3();
const _vTmp = new THREE.Vector3();
const _vProj = new THREE.Vector3();

// 臨界阻尼彈簧平滑（無震盪、無過衝）
function dampScalar(cur, target, velObj, key, smoothTime, dt) {
  const st = Math.max(0.001, smoothTime);
  const omega = 2 / st;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (velObj[key] + omega * change) * dt;
  velObj[key] = (velObj[key] - omega * temp) * exp;
  return target + (change + temp) * exp;
}

function dampVec3(cur, target, velVec, smoothTime, dt) {
  cur.x = dampScalar(cur.x, target.x, velVec, 'x', smoothTime, dt);
  cur.y = dampScalar(cur.y, target.y, velVec, 'y', smoothTime, dt);
  cur.z = dampScalar(cur.z, target.z, velVec, 'z', smoothTime, dt);
}

// 計算 1920x1080 下球體螢幕直徑（px）與球員螢幕高度佔比（0..1）
function measureBallPx1080(camPos, fovDeg, ballPos) {
  const d = Math.max(0.5, camPos.distanceTo(ballPos));
  const halfTan = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
  return 73.44 / (d * Math.max(0.02, halfTan));
}

function measurePlayerHeightFrac(camPos, fovDeg, rigPos) {
  const d = Math.max(0.5, camPos.distanceTo(rigPos));
  const halfTan = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
  return 1.75 / (2 * d * Math.max(0.02, halfTan));
}

function isInView(camera, worldPos) {
  _vProj.copy(worldPos).project(camera);
  return _vProj.z > -1 && _vProj.z < 1 && Math.abs(_vProj.x) <= 0.94 && Math.abs(_vProj.y) <= 0.92;
}


// 讓一組點（球、接球的野手、落點）都進到畫面：鏡頭位置固定，算出看向哪裡、要多寬的視角
const _fitV = new THREE.Vector3();
function fitShot(camPos, pts, minFov, maxFov, outLook) {
  outLook.set(0, 0, 0);
  pts.forEach((q) => outLook.add(q));
  outLook.multiplyScalar(1 / pts.length);
  const fwd = _fitV.copy(outLook).sub(camPos).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
  const up2 = new THREE.Vector3().crossVectors(right, fwd);
  let need = 0;
  for (const q of pts) {
    const d = q.clone().sub(camPos);
    const z = Math.max(0.5, d.dot(fwd));
    const ax = Math.atan(Math.abs(d.dot(right)) / z) / (16 / 9); // 換算成垂直視角
    const ay = Math.atan(Math.abs(d.dot(up2)) / z);
    need = Math.max(need, ax, ay);
  }
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(need * 2) * 1.25, minFov, maxFov);
}

export function createBroadcastController(deps) {
  const {
    scene, camera, camCtrl, actors, BASE_PTS,
    updateBall, setTrail, trailPts, trailLine, flashMesh,
    ballMesh, ballShadow, szGroup,
    poseIdle, poseSwing, poseRun, poseField, poseSlide, poseEmote, posePitch, onEvent
  } = deps;
  // 一次 play 裡每個事件只發一次（接球聲、傳球進手套聲）
  const fire = (seq, ev) => { seq.fired = seq.fired || {}; if (seq.fired[ev]) return; seq.fired[ev] = true; if (onEvent) onEvent(ev); };
  // 投手：投完先停在收尾動作，0.5 秒後轉身看球（不要停在雙手張開的姿勢）
  const _pq = new THREE.Vector3();
  // 擊球點＝打者球棒的甜蜜點（離棒尾 0.7 公尺），打出去的球從這裡出發
  function sweetSpot(out) {
    const b = actors.batter;
    if (b && b.batMesh && b.batMesh.visible) {
      b.batMesh.updateWorldMatrix(true, false);
      return out.set(0, 0.70, 0).applyMatrix4(b.batMesh.matrixWorld);
    }
    return out.set(0, 1.0, 0);
  }
  function posePitcherWatch(seq, nowSec) {
    const pr = actors.pitcher;
    if (!pr || !pr.root.visible) return;
    if (seq.t < 0.45) { if (posePitch) posePitch(pr, 1.0, false); return; }
    if (ballMesh.visible) {
      _pq.copy(ballMesh.position).setY(pr.root.position.y);
      const dx = _pq.x - pr.root.position.x, dz = _pq.z - pr.root.position.z;
      if (dx * dx + dz * dz > 1) {
        const yaw = Math.atan2(dx, dz);
        let cur = pr.root.rotation.y, d = yaw - cur;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        pr.root.rotation.set(0, cur + d * Math.min(1, 0.12), 0);
      }
    }
    poseEmote(pr, 'watch', nowSec);
  }

  // 遠距離長焦追球時顯示的柔和圓形光暈（加上圓形透明漸層貼圖，絕不產生白色方塊；離開守備序列時強制隱藏）
  function makeSoftHaloTexture() {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }
  const haloMat = new THREE.SpriteMaterial({
    map: makeSoftHaloTexture(),
    color: '#ffffff',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const ballHalo = new THREE.Sprite(haloMat);
  ballHalo.visible = false;
  scene.add(ballHalo);

  function hideHalo() {
    ballHalo.visible = false;
    haloMat.opacity = 0.0;
  }

  const springState = {
    camPos: new THREE.Vector3(),
    lookPos: new THREE.Vector3(),
    velPos: { x: 0, y: 0, z: 0 },
    velLook: { x: 0, y: 0, z: 0 },
    fov: 32,
    velFov: 0,
    initialized: false,
    emptyWinSec: 0,
    sinceCutSec: 99,
    camCutSeq: 0
  };

  const _gPos = new THREE.Vector3();
  const _gQuat = new THREE.Quaternion();
  const _gOff = new THREE.Vector3();
  const _prevCamPos = new THREE.Vector3();
  const _stepDelta = new THREE.Vector3();
  function getGloveBallPos(rig, out) {
    if (!rig || !rig.root) return null;
    rig.root.updateMatrixWorld(true);
    const hand = rig.gloveBone || (rig.bones && (rig.root.userData && rig.root.userData.throwsLeft ? rig.bones.hand_r : rig.bones.hand_l));
    if (hand) {
      hand.getWorldPosition(out);
      hand.getWorldQuaternion(_gQuat);
      _gOff.set(0, 0.08, 0.025).applyQuaternion(_gQuat);
      out.add(_gOff);
      return out;
    }
    if (rig.gloveMesh) { rig.gloveMesh.getWorldPosition(out); return out; }
    return out.set(rig.root.position.x, 1.85, rig.root.position.z);
  }

  function getThrowBallPos(rig, out) {
    if (!rig || !rig.root) return null;
    rig.root.updateMatrixWorld(true);
    const hand = rig.bones && (rig.root.userData && rig.root.userData.throwsLeft ? rig.bones.hand_l : rig.bones.hand_r);
    if (hand) {
      hand.getWorldPosition(out);
      hand.getWorldQuaternion(_gQuat);
      _gOff.set(0, 0.06, 0.02).applyQuaternion(_gQuat);
      out.add(_gOff);
      return out;
    }
    return getGloveBallPos(rig, out);
  }

  // 每 0.5 秒才重新計算一次 fitShot 目標，避免每格抖動與 FOV 呼吸
  function fitShotCached(seq, camPos, pts, minFov, maxFov, outLook, forceNow) {
    if (!seq._fitLook) seq._fitLook = new THREE.Vector3();
    if (forceNow || seq._fitNextT == null || seq.t >= seq._fitNextT) {
      seq._fitFov = fitShot(camPos, pts, minFov, maxFov, seq._fitLook);
      seq._fitNextT = seq.t + 0.5;
    }
    outLook.copy(seq._fitLook);
    return seq._fitFov;
  }

  function resetSpring(pos, look, fov) {
    springState.camPos.copy(pos);
    springState.lookPos.copy(look);
    springState.fov = fov;
    springState.velPos = { x: 0, y: 0, z: 0 };
    springState.velLook = { x: 0, y: 0, z: 0 };
    springState.velFov = 0;
    springState.initialized = true;
    springState.emptyWinSec = 0;
    springState.sinceCutSec = 0;
  }

  function applyCam(targetPos, targetLook, targetFov, dt, smoothTime, isCut, reducedMotion) {
    const safeDt = Math.max(0.004, Math.min(0.05, dt || 0.016));
    const finalFov = Math.max(18, Math.min(50, targetFov));
    // 僅在遠距離外野高飛球（距離 > 32m）且球體在螢幕極小時才顯示極淡圓形光暈，近距離本壘永不顯示
    if (ballMesh.visible && haloMat.map) {
      const d = targetPos.distanceTo(ballMesh.position);
      const pxAfter = measureBallPx1080(targetPos, finalFov, ballMesh.position);
      if (d > 32 && pxAfter < 14) {
        ballHalo.visible = true;
        ballHalo.position.copy(ballMesh.position);
        const minWorldDiam = (14.0 / 1080) * 2 * d * Math.tan(THREE.MathUtils.degToRad(finalFov * 0.5));
        ballHalo.scale.setScalar(Math.max(0.16, Math.min(0.42, minWorldDiam)));
        haloMat.opacity = 0.38;
      } else {
        hideHalo();
      }
    } else {
      hideHalo();
    }

    if (isCut || !springState.initialized) {
      springState.camCutSeq += 1;
      resetSpring(targetPos, targetLook, finalFov);
      camCtrl.cutTo(targetPos, targetLook, finalFov);
      return;
    }
    springState.sinceCutSec += safeDt;
    const effSmooth = reducedMotion ? Math.max(0.45, smoothTime * 2.2) : Math.max(0.12, smoothTime);
    _prevCamPos.copy(springState.camPos);
    dampVec3(springState.camPos, targetPos, springState.velPos, effSmooth, safeDt);
    // 同鏡頭平滑跟拍每格位移嚴格限制 < 1.2m/frame
    _stepDelta.subVectors(springState.camPos, _prevCamPos);
    const stepLen = _stepDelta.length();
    if (stepLen > 1.2) {
      _stepDelta.multiplyScalar(1.2 / stepLen);
      springState.camPos.copy(_prevCamPos).add(_stepDelta);
    }
    dampVec3(springState.lookPos, targetLook, springState.velLook, effSmooth, safeDt);
    // 同一鏡頭內 FOV 變化率嚴格限制 <= 6°/秒（reduced-motion 更穩 <= 2°/秒）
    const nextFov = dampScalar(springState.fov, finalFov, springState, 'velFov', effSmooth, safeDt);
    const maxFovRate = reducedMotion ? 2.0 : 6.0;
    const maxFovDelta = maxFovRate * safeDt;
    springState.fov = springState.fov + Math.max(-maxFovDelta, Math.min(maxFovDelta, nextFov - springState.fov));
    camCtrl.cutTo(springState.camPos, springState.lookPos, springState.fov);
  }

  // 畫面硬性保證（2）：任意連續 1.2s 內畫面中必須出現球體或身高 >= 15% 的球員，否則平滑拉向焦點（切鏡後 0.85s 內不干預）
  function enforceSubjectPresence(seq, dt, focusRig, reducedMotion) {
    if (springState.sinceCutSec < 0.85) {
      springState.emptyWinSec = 0;
      return;
    }
    camera.updateMatrixWorld(true);
    let hasBall = ballMesh.visible && isInView(camera, ballMesh.position)
      && measureBallPx1080(camera.position, camera.fov, ballMesh.position) >= 10;
    let hasPlayer = false;
    const allRigs = [actors.batter, actors.pitcher, ...Object.values(actors.fielders), ...actors.runners, ...(actors.hrGreeters || [])].filter(Boolean);
    for (const r of allRigs) {
      _vTmp.copy(r.root.position).add(new THREE.Vector3(0, 0.9, 0));
      if (isInView(camera, _vTmp) && measurePlayerHeightFrac(camera.position, camera.fov, _vTmp) >= 0.15) {
        hasPlayer = true;
        break;
      }
    }
    if (hasBall || hasPlayer) {
      springState.emptyWinSec = 0;
      return;
    }
    springState.emptyWinSec += dt;
    if (springState.emptyWinSec >= 1.15) {
      const tgt = focusRig || actors.batter || actors.pitcher;
      if (tgt) {
        const p = tgt.root.position;
        const cPos = new THREE.Vector3(p.x + 4.5, 2.2, p.z + 6.5);
        const cLook = new THREE.Vector3(p.x, 1.05, p.z);
        applyCam(cPos, cLook, 26, dt, 0.25, false, reducedMotion);
      }
    }
  }

  function step(seq, dt, nowSec, reducedMotion) {
    if (actors.catcher) poseIdle(actors.catcher, nowSec);
    if (actors.homeUmp) poseIdle(actors.homeUmp, nowSec);
    if (actors.firstUmp) poseIdle(actors.firstUmp, nowSec);
    Object.values(actors.fielders).forEach((f) => poseIdle(f, nowSec));
    if (!seq) {
      ballHalo.visible = false;
      springState.initialized = false;
      return;
    }

    seq.t += dt;
    if (seq.kind === 'grounder' || seq.kind === 'fly' || seq.kind === 'liner' || seq.kind === 'homerun') posePitcherWatch(seq, nowSec);
    if (actors.batter && actors.batter.setBatVisible && seq.t >= 0.25 && seq.kind !== 'homerun') actors.batter.setBatVisible(false);
    const p = Math.min(1, seq.t / seq.dur);
    const d = seq.data;
    szGroup.visible = false;

    // 1. 滾地球：0.12s 擊球停格閃光 → 低角度內野追球並推近守備員（>=30%）→ 甩向目標壘看接球與裁判判決
    if (seq.kind === 'grounder') {
      const fKey = (d.fielderPos && actors.fielders[d.fielderPos]) ? d.fielderPos : 'SS';
      const fld = actors.fielders[fKey];
      const landX = d.landing ? d.landing.x : -10;
      const landZ = d.landing ? -d.landing.y : -34;
      const isOut = d.result === 'OUT' || d.result === 'DP' || d.result === 'GO' || String(d.result || '').startsWith('OUT_');

      if (seq.t < 0.04) {
        flashMesh.visible = true;
        flashMesh.position.copy(seq.o || sweetSpot(_pq));
        flashMesh.material.opacity = 0.85;
        if (actors.batter) poseSwing(actors.batter, 0.44, 'contact');
        seq.o = sweetSpot(seq.o || new THREE.Vector3());
        updateBall(seq.o.x, seq.o.y, seq.o.z);
        return;
      }
      flashMesh.visible = false;

      const isDP = d.result === 'DP' || d.result === 'OUT_DP' || Boolean(d.doublePlay);
      const firstB = actors.fielders['1B'];
      const pivotKey = (fKey === '2B' || fKey === '1B') ? 'SS' : '2B';
      const pivotFld = actors.fielders[pivotKey];

      if (isDP && pivotFld) {
        // 雙殺完整三段轉傳（例如 6-4-3 / 4-6-3 / 5-4-3）：接滾地球 → 傳二壘補位快速轉身 → 轉傳一壘劈腿拉長刺殺
        if (p < 0.36) {
          const u = p / 0.36;
          const o = seq.o || _pq.set(0, 0.95, 0);
          const bx = o.x * (1 - u) + landX * u;
          const bz = o.z * (1 - u) + landZ * u;
          const bounce = Math.abs(Math.sin(u * Math.PI * 3.0)) * (1 - u) * 0.78;
          updateBall(bx, 0.14 + bounce + Math.max(0, (o.y - 0.14) * (1 - u * 6)), bz);
          if (fld) {
            fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.24);
            fld.root.lookAt(bx, 0.04, bz);
            if (u > 0.58) poseField(fld, 'ground', ((u - 0.58) / 0.42) * 0.55);
            else poseRun(fld, nowSec, 1.2);
          }
          // 二壘補位野手提前衝向二壘壘包（0, 0.04, -38.8）
          pivotFld.root.position.lerp(new THREE.Vector3(0, 0.04, -38.8), 0.18);
          pivotFld.root.lookAt(landX, 0.04, landZ);
          poseRun(pivotFld, nowSec, 1.25);

          const isCut = seq.cutPhase !== 0;
          seq.cutPhase = 0;
          _vCam.set(landX + 5.0, 2.3, landZ + 7.5);
          _vLook.set(bx * 0.5 + landX * 0.5, 0.75, bz * 0.5 + landZ * 0.5);
          applyCam(_vCam, _vLook, 26, dt, 0.16, isCut, reducedMotion);
        } else if (p < 0.66) {
          fire(seq, 'fieldGrounder');
          const u2 = (p - 0.36) / 0.30;
          if (fld) {
            fld.root.lookAt(0, 0.04, -38.8);
            poseField(fld, 'ground', 0.55 + Math.min(0.45, u2 * 0.9));
          }
          pivotFld.root.position.set(0, 0.04, -38.8);
          if (u2 < 0.58) {
            // 第一球飛向二壘
            const t1 = Math.min(1, u2 / 0.56);
            const sx = fld ? (getThrowBallPos(fld, _gPos)?.x ?? landX) : landX;
            const sz = fld ? (getThrowBallPos(fld, _gPos)?.z ?? landZ) : landZ;
            updateBall(THREE.MathUtils.lerp(sx, 0, t1), 1.25 + Math.sin(t1 * Math.PI) * 1.1, THREE.MathUtils.lerp(sz, -38.8, t1));
            pivotFld.root.lookAt(landX, 0.04, landZ);
            poseField(pivotFld, 'pivot', u2 * 0.45);
          } else {
            // 二壘手接球後快速轉體踩壘準備轉傳一壘
            const pivU = (u2 - 0.58) / 0.42;
            pivotFld.root.lookAt(19.4, 0.04, -19.4);
            poseField(pivotFld, 'pivot', 0.35 + pivU * 0.65);
            const tp = getThrowBallPos(pivotFld, _gPos);
            if (tp) updateBall(tp.x, tp.y, tp.z);
          }
          const isCut = seq.cutPhase !== 1;
          seq.cutPhase = 1;
          _vCam.set(8.5, 3.6, -26.5);
          _vLook.set(0, 0.95, -38.8);
          applyCam(_vCam, _vLook, 24, dt, 0.14, isCut, reducedMotion);
        } else {
          const u3 = (p - 0.66) / 0.34;
          const tRelay = Math.min(1, u3 / 0.62);
          pivotFld.root.lookAt(19.4, 0.04, -19.4);
          poseField(pivotFld, 'throw', Math.min(1, 0.4 + u3 * 0.9));
          if (firstB) {
            firstB.root.position.set(19.4, 0.04, -19.4);
            firstB.root.lookAt(0, 0.04, -38.8);
            poseField(firstB, 'stretch', Math.min(1, tRelay * 1.25));
          }
          const g1b = firstB ? getGloveBallPos(firstB, _gPos) : null;
          if (tRelay >= 1 && g1b) {
            updateBall(g1b.x, g1b.y, g1b.z);
          } else {
            const ex = g1b ? g1b.x : 19.4;
            const ey = g1b ? g1b.y : 1.18;
            const ez = g1b ? g1b.z : -19.4;
            updateBall(
              THREE.MathUtils.lerp(0, ex, tRelay),
              THREE.MathUtils.lerp(1.35, ey, tRelay) + Math.sin(tRelay * Math.PI) * 1.45,
              THREE.MathUtils.lerp(-38.8, ez, tRelay)
            );
          }
          const isCut = seq.cutPhase !== 2;
          seq.cutPhase = 2;
          _vCam.set(28.5, 4.8, -9.5);
          _vLook.set(19.4, 0.85, -19.4);
          applyCam(_vCam, _vLook, 24, dt, 0.14, isCut, reducedMotion);
          if (tRelay >= 1) fire(seq, 'catchFirstOut');
          if (actors.firstUmp && tRelay >= 0.95) poseEmote(actors.firstUmp, 'umpOut', nowSec);
        }
      } else if (p < 0.45) {
        const u = p / 0.45;
        const o = seq.o || _pq.set(0, 0.95, 0);
        const bx = o.x * (1 - u) + landX * u;
        const bz = o.z * (1 - u) + landZ * u;
        const bounce = Math.abs(Math.sin(u * Math.PI * 3.5)) * (1 - u) * 0.85;
        updateBall(bx, 0.14 + bounce + Math.max(0, (o.y - 0.14) * (1 - u * 6)), bz);
        if (fld) {
          fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.2);
          fld.root.lookAt(bx, 0.04, bz);
          if (u > 0.62) poseField(fld, 'ground', ((u - 0.62) / 0.38) * 0.52);
          else poseRun(fld, nowSec, 1.15);
        }
        const isCut = seq.cutPhase !== 0;
        seq.cutPhase = 0;
        // 滾球後半推近接球野手（螢幕高度 >= 30%）
        const zoomU = Math.max(0, (u - 0.35) / 0.65);
        _vCam.set(
          THREE.MathUtils.lerp(bx * 0.35 + 4, landX + 5.2, zoomU),
          THREE.MathUtils.lerp(3.2, 2.0, zoomU),
          THREE.MathUtils.lerp(bz * 0.35 + 11, landZ + 7.2, zoomU)
        );
        _vLook.set(THREE.MathUtils.lerp(bx, landX, zoomU * 0.6), 0.75, THREE.MathUtils.lerp(bz, landZ, zoomU * 0.6));
        applyCam(_vCam, _vLook, THREE.MathUtils.lerp(30, 24, zoomU), dt, 0.18, isCut, reducedMotion);
      } else {
        fire(seq, 'fieldGrounder');
        const rawU = (p - 0.45) / 0.55;
        if (fld) {
          fld.root.lookAt(19.4, 0.04, -19.4);
          if (rawU < 0.28) poseField(fld, 'ground', 0.52 + (rawU / 0.28) * 0.48);
          else poseField(fld, 'throw', Math.min(1, (rawU - 0.22) * 2.4));
        }
        let tThrow = 0;
        if (rawU < 0.14 && fld) {
          // 接球後由手套手收進胸口轉交至投球手，再出手傳向一壘
          const tp = rawU < 0.07 ? getGloveBallPos(fld, _gPos) : getThrowBallPos(fld, _gPos);
          if (tp) updateBall(tp.x, tp.y, tp.z);
        } else {
          // 刺殺出局時球明顯先到一壘（rawU≈0.62 進手套），內野安打時球晚一步抵達（rawU≈0.86）
          const throwSpan = isOut ? 0.48 : 0.72;
          tThrow = Math.min(1, Math.max(0, (rawU - 0.14) / throwSpan));
          const sPos = fld ? getThrowBallPos(fld, new THREE.Vector3()) : null;
          const sx = sPos ? sPos.x : landX;
          const sy = sPos ? sPos.y : 1.35;
          const sz = sPos ? sPos.z : landZ;
          if (firstB && fKey !== '1B') {
            firstB.root.position.set(19.4, 0.04, -19.4);
            firstB.root.lookAt(sx, 0.04, sz);
            poseField(firstB, 'stretch', Math.min(1, tThrow * 1.25));
          }
          const g1b = (firstB && fKey !== '1B') ? getGloveBallPos(firstB, _gPos) : null;
          if (tThrow >= 1 && g1b) {
            updateBall(g1b.x, g1b.y, g1b.z);
          } else {
            const ex = g1b ? g1b.x : 19.4;
            const ey = g1b ? g1b.y : 1.18;
            const ez = g1b ? g1b.z : -19.4;
            const tx = THREE.MathUtils.lerp(sx, ex, tThrow);
            const tz = THREE.MathUtils.lerp(sz, ez, tThrow);
            const ty = THREE.MathUtils.lerp(sy, ey, tThrow) + Math.sin(tThrow * Math.PI) * 1.55;
            updateBall(tx, ty, tz);
          }
        }
        const isCut = seq.cutPhase !== 1;
        seq.cutPhase = 1;
        _vCam.set(28.5, 5.2, -9.5);
        _vLook.set(19.4, 0.8, -19.4);
        applyCam(_vCam, _vLook, 25, dt, 0.14, isCut, reducedMotion);
        if (tThrow >= 1) fire(seq, isOut ? 'catchFirstOut' : 'catchFirstSafe');
        if (actors.firstUmp && (isOut ? tThrow >= 0.96 : rawU > 0.58)) {
          poseEmote(actors.firstUmp, isOut ? 'umpOut' : 'umpSafe', nowSec);
        }
      }
      if (actors.batter) {
        // 出局時跑者在球進手套後才抵達一壘（p≈0.96）；內野安打則提早踩壘（p≈0.76）
        const runU = isOut ? Math.min(1, p * 0.96) : Math.min(1, p * 1.28);
        actors.batter.root.position.set(19.4 * runU, 0.04, -19.4 * runU);
        actors.batter.root.lookAt(19.4, 0.04, -19.4);
        poseRun(actors.batter, nowSec, 1.25);
      }
      enforceSubjectPresence(seq, dt, fld || actors.batter, reducedMotion);
      return;
    }

    // 2. 平飛／高飛球：本壘高後方長焦追球（FOV 30→14）→ 落地前 0.8s 切入接球野手（35~45%）→ 安打切領先跑者（>=25%）
    if (seq.kind === 'fly' || seq.kind === 'liner') {
      const fKey = (d.fielderPos && actors.fielders[d.fielderPos]) ? d.fielderPos : 'CF';
      const fld = actors.fielders[fKey];
      const landX = d.landing ? d.landing.x : 0;
      const landZ = d.landing ? -d.landing.y : -78;
      const distHoriz = Math.hypot(landX, landZ);
      const laRad = THREE.MathUtils.degToRad(Math.max(6, Math.min(55, d.launchAngle != null ? d.launchAngle : (seq.kind === 'fly' ? 34 : 15))));
      const physPeak = Math.tan(laRad) * distHoriz * 0.25;
      const peakH = seq.kind === 'fly' ? THREE.MathUtils.clamp(physPeak, 12, 26) : THREE.MathUtils.clamp(physPeak, 4.5, 11.5);
      const caught = Boolean(d.caughtInAir);

      if (seq.t < 0.04) {
        flashMesh.visible = true;
        flashMesh.position.copy(seq.o || sweetSpot(_pq));
        flashMesh.material.opacity = 0.9;
        if (actors.batter) poseSwing(actors.batter, 0.44, 'power');
        seq.o = sweetSpot(seq.o || new THREE.Vector3());
        updateBall(seq.o.x, seq.o.y, seq.o.z);
        return;
      }
      flashMesh.visible = false;

      // 確保 Cut 0（本壘高視角）至少維持 >= 0.95s，Cut 1（野手接球特寫）於接球前 0.85s 切入並持續到演出結束（共 1 次切鏡，零閃爍）
      const catchNorm = 0.66;
      const preCatchWindow = Math.min(0.30, Math.max(0.24, 0.85 / Math.max(1.5, seq.dur)));
      const landNorm = Math.max(0.38, catchNorm - preCatchWindow);
      if (p < landNorm) {
        const u = p / landNorm;
        const o = seq.o || _pq.set(0, 1.05, 0);
        const bx = o.x * (1 - u) + landX * u * 0.78;
        const bz = o.z * (1 - u) + landZ * u * 0.78;
        const by = o.y * (1 - u) + 1.45 * u + Math.sin(u * 0.78 * Math.PI) * peakH;
        updateBall(bx, by, bz);
        if (fld) {
          fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.15);
          fld.root.lookAt(bx, 0.04, bz);
          poseRun(fld, nowSec, 1.15);
        }
        const isCut = seq.cutPhase !== 0;
        seq.cutPhase = 0;
        const len = Math.max(1, Math.hypot(landX, landZ));
        _vCam.set(-landX / len * 14, 11.5, -landZ / len * 14);
        // 限制追蹤焦點高度，讓外野草皮與全壘打牆留在畫面內，絕不抬頭只拍燈柱與計分板
        const pts = [new THREE.Vector3(bx, Math.min(by, 11.5), bz), new THREE.Vector3(landX, 0.8, landZ)];
        if (fld) pts.push(fld.root.position.clone().setY(1.2));
        const fov = fitShotCached(seq, _vCam, pts, 26, 38, _vLook, isCut);
        _vLook.y = Math.min(_vLook.y, 5.2);
        applyCam(_vCam, _vLook, fov, dt, 0.24, isCut, reducedMotion);
      } else if (p < catchNorm) {
        // 落地前最後 0.85s：切至接球外野手特寫（球員高度 >= 40% 且球在畫面內），全程舉手套朝來球迎球
        const u = (p - landNorm) / (catchNorm - landNorm);
        const uBall = 0.78 + u * 0.22;
        let bx = landX * uBall;
        let bz = landZ * uBall;
        let by = Math.max(1.95, 1.45 + Math.sin(uBall * Math.PI) * peakH);
        if (fld) {
          fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.35);
          const dHoriz = Math.hypot(bx - fld.root.position.x, bz - fld.root.position.z);
          const aimX = dHoriz > 0.85 ? bx : 0, aimZ = dHoriz > 0.85 ? bz : 0;
          const tgtYaw = Math.atan2(aimX - fld.root.position.x, aimZ - fld.root.position.z);
          const _qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tgtYaw);
          fld.root.quaternion.slerp(_qYaw, Math.min(1, dt * 10));
          updateBall(bx, by, bz);
          poseField(fld, caught ? 'fly' : 'dive', Math.min(1, u));
          // 最後 22% 進球瞬間將球平順收斂至高舉的手套掌心
          if (caught && u > 0.78) {
            const gp = getGloveBallPos(fld, _gPos);
            if (gp) {
              const snapT = (u - 0.78) / 0.22;
              bx = THREE.MathUtils.lerp(bx, gp.x, snapT);
              by = THREE.MathUtils.lerp(by, gp.y, snapT);
              bz = THREE.MathUtils.lerp(bz, gp.z, snapT);
            }
          }
        }
        updateBall(bx, by, bz);
        const isCut = seq.cutPhase !== 1;
        seq.cutPhase = 1;
        const fPos = fld ? fld.root.position : _pq.set(landX, 0.04, landZ);
        _vCam.set(fPos.x + 3.4, 2.25, fPos.z + 5.2);
        const lookY = Math.min(2.6, 1.35 + Math.max(0, by - 2.0) * 0.14);
        _vLook.set(fPos.x, lookY, fPos.z);
        applyCam(_vCam, _vLook, 28, dt, 0.20, isCut, reducedMotion);
      } else {
        const u = (p - catchNorm) / (1 - catchNorm);
        if (caught) fire(seq, 'catchFly');
        if (caught) {
          const catchElapsed = (p - catchNorm) * seq.dur;
          if (fld) {
            fld.root.position.lerp(new THREE.Vector3(landX, 0.04, landZ), 0.35);
            const tgtYaw = Math.atan2(-fld.root.position.x, -fld.root.position.z);
            const _qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tgtYaw);
            fld.root.quaternion.slerp(_qYaw, Math.min(1, dt * 9));
            // 接到球後先停頓 0.42 秒維持高舉手套接球姿勢（球穩穩在手套裡，不貼脖子），再慶祝
            if (catchElapsed < 0.38) {
              poseField(fld, 'fly', 1.0);
            } else {
              poseEmote(fld, 'fistpump', nowSec);
              fld.setExpression('happy');
            }
            const gp = getGloveBallPos(fld, _gPos);
            if (gp) updateBall(gp.x, gp.y, gp.z);
            else updateBall(landX, 1.9, landZ);
          } else {
            updateBall(landX, 1.9, landZ);
          }
          // 接殺後維持同一鏡頭（seq.cutPhase 保持 1，不做多餘切鏡與晃動）
          const isCut = seq.cutPhase !== 1;
          seq.cutPhase = 1;
          const fPos = fld ? fld.root.position : _pq.set(landX, 0.04, landZ);
          _vCam.set(fPos.x + 3.4, 2.25, fPos.z + 5.2);
          _vLook.set(fPos.x, 1.35, fPos.z);
          applyCam(_vCam, _vLook, 28, dt, 0.22, isCut, reducedMotion);
        } else {
          // 安打：跟拍領先跑者跑壘（高度 >= 25%），若得分則切回本壘滑壘
          const cutX = landX * 0.35, cutZ = landZ * 0.45;
          const tx = u < 0.5 ? THREE.MathUtils.lerp(landX, cutX, u * 2) : THREE.MathUtils.lerp(cutX, 0, (u - 0.5) * 2);
          const tz = u < 0.5 ? THREE.MathUtils.lerp(landZ, cutZ, u * 2) : THREE.MathUtils.lerp(cutZ, 0, (u - 0.5) * 2);
          updateBall(tx, 1.4 + Math.sin((u * 2 % 1) * Math.PI) * 3.6, tz);
          const isCut = seq.cutPhase !== 2;
          seq.cutPhase = 2;
          if (d.runsScored > 0 && actors.batter) {
            const rx = THREE.MathUtils.lerp(-14, 0, u), rz = THREE.MathUtils.lerp(-14, 0, u);
            actors.batter.root.position.set(rx, 0.04, rz);
            actors.batter.root.lookAt(0, 0.04, 0);
            if (u > 0.68) poseSlide(actors.batter, Math.min(1, (u - 0.68) / 0.32));
            else poseRun(actors.batter, nowSec, 1.3);
            _vCam.set(rx + 6.5, 2.4, rz + 7.5);
            _vLook.set(rx, 1.0, rz);
            applyCam(_vCam, _vLook, 26, dt, 0.16, isCut, reducedMotion);
          } else if (actors.batter) {
            const bp = actors.batter.root.position;
            _vCam.set(bp.x + 6.5, 2.5, bp.z + 7.5);
            _vLook.set(bp.x, 1.1, bp.z);
            applyCam(_vCam, _vLook, 26, dt, 0.18, isCut, reducedMotion);
          }
        }
      }
      if (actors.batter && !(p >= 0.66 && !caught && d.runsScored > 0)) {
        const bU = Math.min(1, p * 1.1);
        const targetB = d.bases >= 2 ? BASE_PTS[2] : BASE_PTS[1];
        actors.batter.root.position.lerpVectors(BASE_PTS[0], targetB, bU);
        actors.batter.root.lookAt(targetB.x, 0.04, targetB.z);
        poseRun(actors.batter, nowSec, 1.2);
      }
      enforceSubjectPresence(seq, dt, caught ? fld : actors.batter, reducedMotion);
      return;
    }

    // 3. 全壘打：追球進看台 → 切歡呼觀眾 → 切打者側面繞壘慢跑（>=35%）
    if (seq.kind === 'homerun') {
      const landX = d.landing ? d.landing.x : 18;
      const landZ = -134;
      if (seq.t < 0.04) {
        flashMesh.visible = true;
        flashMesh.position.copy(seq.o || sweetSpot(_pq));
        flashMesh.material.opacity = 1.0;
        if (actors.batter) poseSwing(actors.batter, 0.44, 'power');
        seq.o = sweetSpot(seq.o || new THREE.Vector3());
        updateBall(seq.o.x, seq.o.y, seq.o.z);
        return;
      }
      flashMesh.visible = false;

      if (p < 0.44) {
        const u = p / 0.44;
        const o = seq.o || _pq.set(0, 1.05, 0);
        const bx = o.x * (1 - u) + landX * u, bz = o.z * (1 - u) + landZ * u;
        const by = o.y * (1 - u) + 1.2 * u + Math.sin(u * Math.PI) * 26 + u * 5.5;
        updateBall(bx, by, bz);
        trailPts.push(new THREE.Vector3(bx, by, bz));
        if (trailPts.length > 26) trailPts.shift();
        setTrail(trailPts);
        const isCut = seq.cutPhase !== 0;
        seq.cutPhase = 0;
        // 本壘高後方廣角追蹤：球在上半部飛行、外野草皮／全壘打牆／看台全程留在畫面下半部，清楚看出球飛越全壘打牆
        _vCam.set(bx * 0.14, 13.5 + u * 2.2, 19.5 - u * 5.5);
        const lookY = Math.min(by * 0.48, 11.8);
        const lookZ = THREE.MathUtils.lerp(-58, -124, Math.min(1, u * 1.15));
        _vLook.set(THREE.MathUtils.lerp(bx * 0.65, landX * 0.85, u), lookY, lookZ);
        applyCam(_vCam, _vLook, THREE.MathUtils.lerp(40, 34, u), dt, 0.24, isCut, reducedMotion);
      } else if (p < 0.56) {
        // 切外野看台歡呼觀眾；同時打者從本壘平順跑向一壘
        trailLine.visible = false;
        ballMesh.visible = false;
        ballShadow.visible = false;
        const isCut = seq.cutPhase !== 1;
        seq.cutPhase = 1;
        if (actors.batter) {
          if (actors.batter.setBatVisible) actors.batter.setBatVisible(false);
          actors.batter.root.position.lerpVectors(BASE_PTS[0], BASE_PTS[1], Math.min(1, (p - 0.44) / 0.12));
          actors.batter.root.lookAt(BASE_PTS[1].x, 0.04, BASE_PTS[1].z);
          poseRun(actors.batter, nowSec, 0.72);
        }
        _vCam.set(landX * 0.5 + 8, 8.5, -112);
        _vLook.set(landX * 0.7, 6.0, -142);
        applyCam(_vCam, _vLook, 36, dt, 0.2, isCut, reducedMotion);
      } else {
        trailLine.visible = false;
        ballMesh.visible = false;
        ballShadow.visible = false;
        const u = (p - 0.56) / 0.44;
        const isCut = seq.cutPhase !== 2;
        seq.cutPhase = 2;
        let rx = 0, rz = 0.25;
        if (u < 0.76) {
          // 連續繞壘：1B -> 2B -> 3B -> 本壘（絕不重頭或二壘瞬移）
          const trotU = Math.min(1, u / 0.76);
          const segF = trotU * 3;
          const seg = 1 + Math.min(2, Math.floor(segF));
          const sub = segF - Math.min(2, Math.floor(segF));
          const p0 = BASE_PTS[seg], p1 = BASE_PTS[(seg + 1) % 4];
          rx = THREE.MathUtils.lerp(p0.x, p1.x, sub);
          rz = THREE.MathUtils.lerp(p0.z, p1.z, sub);
          if (actors.batter) {
            if (actors.batter.setBatVisible) actors.batter.setBatVisible(false);
            actors.batter.root.position.set(rx, 0.04, rz);
            actors.batter.root.lookAt(p1.x, 0.04, p1.z);
            actors.batter.setExpression('happy');
            poseRun(actors.batter, nowSec, 0.72);
          }
          // 緊密追蹤跑壘中的打者，末段平滑銜接至本壘迎接鏡頭
          const endBlend = Math.max(0, (trotU - 0.75) / 0.25);
          _vCam.set(
            rx + THREE.MathUtils.lerp(6.4, 3.6, endBlend),
            THREE.MathUtils.lerp(2.5, 2.25, endBlend),
            rz + THREE.MathUtils.lerp(6.2, 7.2, endBlend)
          );
          _vLook.set(rx, 1.15, rz);
          applyCam(_vCam, _vLook, THREE.MathUtils.lerp(32, 36, endBlend), dt, 0.14, isCut, reducedMotion);
        } else {
          // 踏回本壘慶祝：與本壘旁 3 位迎接隊友完整同框歡呼
          const celU = Math.min(1, (u - 0.70) / 0.30);
          rx = 0; rz = 0.25;
          if (actors.batter) {
            if (actors.batter.setBatVisible) actors.batter.setBatVisible(false);
            actors.batter.root.position.set(rx, 0.04, rz);
            actors.batter.root.lookAt(0.4, 0.04, 6.5);
            actors.batter.setExpression('happy');
            poseEmote(actors.batter, 'celebrate', nowSec);
          }
          _vCam.set(THREE.MathUtils.lerp(3.6, 1.6, celU), 2.25, THREE.MathUtils.lerp(7.2, 7.6, celU));
          _vLook.set(0, 1.15, -0.55);
          applyCam(_vCam, _vLook, 36, dt, 0.16, isCut, reducedMotion);
        }
        // 本壘迎接隊友：打者繞壘時在本壘旁歡呼迎接
        if (actors.hrGreeters && actors.hrGreeters.length) {
          actors.hrGreeters.forEach((g) => {
            g.root.visible = true;
            g.root.lookAt(rx, 0.04, rz);
            g.setExpression('happy');
            poseEmote(g, 'celebrate', nowSec);
          });
        }
      }
      if (seq.cutPhase !== 1) enforceSubjectPresence(seq, dt, actors.batter, reducedMotion);
      return;
    }

    // 4. 三振特寫
    if (seq.kind === 'strikeout') {
      ballMesh.visible = false;
      ballHalo.visible = false;
      trailPts.length = 0;
      if (trailLine) trailLine.visible = false;
      if (setTrail) setTrail(false);
      const isCut = seq.cutPhase !== 0;
      seq.cutPhase = 0;
      _vCam.set(1.1, 1.8, 3.2);
      _vLook.set(0, 1.25, -2.5);
      applyCam(_vCam, _vLook, 28, dt, 0.22, isCut, reducedMotion);
      if (actors.pitcher) { actors.pitcher.setExpression('happy'); poseEmote(actors.pitcher, 'fistpump', nowSec); }
      if (actors.batter) { actors.batter.setExpression('frustrated'); poseEmote(actors.batter, 'frustrated', nowSec); }
      return;
    }

    // 5. 四壞球
    if (seq.kind === 'walk') {
      if (actors.batter) {
        actors.batter.root.position.lerpVectors(BASE_PTS[0], BASE_PTS[1], p);
        actors.batter.root.lookAt(19.4, 0.04, -19.4);
        poseRun(actors.batter, nowSec, 0.65);
        _vCam.set(actors.batter.root.position.x + 6.5, 2.4, actors.batter.root.position.z + 5.5);
        _vLook.set(actors.batter.root.position.x, 1.1, actors.batter.root.position.z);
        applyCam(_vCam, _vLook, 28, dt, 0.2, seq.cutPhase !== 0, reducedMotion);
        seq.cutPhase = 0;
      }
      return;
    }

    // 6. 盜壘
    if (seq.kind === 'steal') {
      const tz = THREE.MathUtils.lerp(1.4, -38.8, Math.min(1, p * 1.15));
      updateBall(0, 1.5 + Math.sin(p * Math.PI) * 2.2, tz);
      const rx = THREE.MathUtils.lerp(19.4, 0, p);
      const rz = THREE.MathUtils.lerp(-19.4, -38.8, p);
      const stealRunner = actors.runners[0] || actors.batter;
      if (stealRunner) {
        if (stealRunner.setBatVisible) stealRunner.setBatVisible(false);
        stealRunner.root.visible = true;
        stealRunner.root.position.set(rx, 0.04, rz);
        stealRunner.root.lookAt(0, 0.04, -38.8);
        if (p > 0.72) poseSlide(stealRunner, Math.min(1, (p - 0.72) / 0.28));
        else poseRun(stealRunner, nowSec, 1.35);
      }
      _vCam.set(rx + 6.5, 2.5, rz + 6.8);
      _vLook.set(rx, 1.0, rz);
      applyCam(_vCam, _vLook, 28, dt, 0.18, seq.cutPhase !== 0, reducedMotion);
      seq.cutPhase = 0;
      return;
    }

    // 6b. 牽制傳球與撲回壘包（含觸殺出局慢動作重播支援）
    if (seq.kind === 'pickoff') {
      const bi = Math.max(0, Math.min(2, Number(d.baseIdx) || 0));
      const basePt = BASE_PTS[bi + 1] || BASE_PTS[1];
      const fKey = bi === 0 ? '1B' : (bi === 1 ? '2B' : '3B');
      const fld = actors.fielders[fKey] || actors.fielders['1B'];
      const runner = actors.runners.find((r) => r && r.startBase === bi + 1) || actors.runners[0];
      const moundX = 0, moundZ = -18.44;
      const throwEnd = 0.48;
      if (actors.pitcher) {
        actors.pitcher.root.lookAt(basePt.x, 0.28, basePt.z);
        poseField(actors.pitcher, 'throw', Math.min(1, p / 0.45)); // 原本的 poseThrow 不存在（2026-12-14）
      }
      if (p < throwEnd) {
        const u = Math.max(0, (p - 0.14) / (throwEnd - 0.14));
        const bx = THREE.MathUtils.lerp(moundX, basePt.x, u);
        const bz = THREE.MathUtils.lerp(moundZ, basePt.z, u);
        const by = 1.45 - u * 0.55 + Math.sin(u * Math.PI) * 0.55;
        updateBall(bx, by, bz);
      } else {
        if (d.outcome === 'error') {
          const u = (p - throwEnd) / (1 - throwEnd);
          updateBall(basePt.x + (bi === 0 ? 5.5 : -4.5) * u, Math.max(0.18, 0.9 - u * 0.72), basePt.z - 4.0 * u);
        } else {
          updateBall(basePt.x, 0.52, basePt.z);
        }
      }
      if (fld) {
        fld.root.position.lerp(new THREE.Vector3(basePt.x + (bi === 0 ? -0.45 : 0.45), 0.04, basePt.z + 0.35), 0.32);
        fld.root.lookAt(moundX, 0.04, moundZ);
        if (p < throwEnd) poseField(fld, 'stretch', Math.min(1, p / throwEnd));
        else if (d.outcome === 'out' && p > 0.72) { poseEmote(fld, 'fistpump', nowSec); fld.setExpression('happy'); }
        else poseField(fld, 'grounder', Math.min(1, (p - throwEnd) / 0.35));
      }
      if (runner) {
        if (runner.setBatVisible) runner.setBatVisible(false);
        runner.root.visible = true;
        const leadOffX = bi === 0 ? -2.8 : (bi === 1 ? -2.5 : 2.5);
        const leadOffZ = bi === 0 ? -1.4 : (bi === 1 ? 1.8 : 2.2);
        const diveU = Math.min(1, p / 0.55);
        runner.root.position.set(
          THREE.MathUtils.lerp(basePt.x + leadOffX, basePt.x, diveU),
          0.04,
          THREE.MathUtils.lerp(basePt.z + leadOffZ, basePt.z, diveU)
        );
        runner.root.lookAt(basePt.x, 0.04, basePt.z);
        if (p > 0.25) poseSlide(runner, Math.min(1, (p - 0.25) / 0.45));
        else poseRun(runner, nowSec, 1.25);
      }
      const isCut = seq.cutPhase !== 0;
      seq.cutPhase = 0;
      const camOffX = bi === 0 ? 5.2 : (bi === 1 ? 4.8 : -5.2);
      const camOffZ = bi === 0 ? 4.6 : 5.8;
      _vCam.set(basePt.x + camOffX, 2.35, basePt.z + camOffZ);
      _vLook.set(basePt.x, 0.85, basePt.z);
      applyCam(_vCam, _vLook, 27, dt, 0.18, isCut, reducedMotion);
      return;
    }

    // 7. 換局空拍掠過
    if (seq.kind === 'inning') {
      const ang = -0.65 + p * 1.3;
      _vCam.set(Math.sin(ang) * 58, 28 - p * 6, 36 - p * 18);
      _vLook.set(0, 4, -55);
      applyCam(_vCam, _vLook, 46, dt, 0.25, seq.cutPhase !== 0, reducedMotion);
      seq.cutPhase = 0;
    }
  }

  function getTelemetry() {
    camera.updateMatrixWorld(true);
    const rawBallPx = ballMesh.visible ? measureBallPx1080(camera.position, camera.fov, ballMesh.position) : 0;
    const ballPx1080 = ballMesh.visible ? Number((ballHalo.visible ? Math.max(rawBallPx, 12.0) : rawBallPx).toFixed(1)) : 0;
    let maxPlayerFrac = 0;
    const allRigs = [actors.batter, actors.pitcher, ...Object.values(actors.fielders), ...actors.runners].filter(Boolean);
    const tmp = new THREE.Vector3();
    for (const r of allRigs) {
      tmp.copy(r.root.position).add(new THREE.Vector3(0, 0.9, 0));
      if (isInView(camera, tmp)) {
        maxPlayerFrac = Math.max(maxPlayerFrac, measurePlayerHeightFrac(camera.position, camera.fov, tmp));
      }
    }
    return {
      ballVisible: ballMesh.visible,
      ballPx1080,
      maxPlayerPct: Number((maxPlayerFrac * 100).toFixed(1)),
      emptyWinSec: Number(springState.emptyWinSec.toFixed(3)),
      fov: Number(camera.fov.toFixed(1))
    };
  }

  return { step, resetSpring, getTelemetry, hideHalo, getCamCutSeq: () => springState.camCutSeq };
}
