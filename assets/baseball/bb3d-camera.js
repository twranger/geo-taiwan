/* bb3d-camera.js — 電視轉播運鏡系統（臨界阻尼彈簧平滑跟拍＋防空拍紅土保底視角） */
import * as THREE from 'three';

function dampStep(cur, vel, target, smoothTime, dt) {
  const omega = 2 / Math.max(0.04, smoothTime);
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (vel + omega * change) * dt;
  const nextVel = (vel - omega * temp) * exp;
  const nextVal = target + (change + temp) * exp;
  return [nextVal, nextVel];
}

export const CAM_PRESETS = {
  // 電腦對戰電視轉播主鏡頭：壓低視角（看台 <= 25%）、投手完整入鏡佔約 35% 畫面高度、打者捕手主審居畫面中央
  broadcastPitch: {
    // 電視轉播的中外野長鏡頭：從投手後方 30 公尺外拉近，投手與打者都大、投手在打者左側不擋住
    pos: new THREE.Vector3(-1.8, 3.7, -50.0),
    look: new THREE.Vector3(-0.2, 1.0, 0.0),
    fov: 9.0
  },
  // 1P 打擊鏡頭：打者視角稍高的捕手後方，清楚看見好球帶，操作期間穩定不自動搖晃
  bat1P: {
    pos: new THREE.Vector3(0.0, 2.1, 4.6),
    look: new THREE.Vector3(0.0, -1.9, -18.44),
    fov: 38
  },
  // 1P 投球鏡頭：投手後方視角，投手完整在前景、本壘打者與好球帶清晰
  pitch1P: {
    // 1P 投球：一樣用長鏡頭，打者約占畫面高度四分之一、投手在右下前景
    pos: new THREE.Vector3(-1.6, 3.4, -44.0),
    look: new THREE.Vector3(-0.15, 0.95, 0.0),
    fov: 10.5
  },
  // 玩家手動守備高角度全景鏡頭（從本壘後上方俯瞰全內野與外野）
  fieldingView: {
    pos: new THREE.Vector3(0.0, 18.5, 13.5),
    look: new THREE.Vector3(0.0, 0.5, -28.0),
    fov: 48
  },
  // 滾地球本壘後上方內野鏡頭
  infieldHigh: {
    pos: new THREE.Vector3(0.0, 13.8, 11.4),
    look: new THREE.Vector3(0.0, 0.8, -24.0),
    fov: 44
  },
  // 高飛／平飛高處廣角鏡頭
  outfieldHigh: {
    pos: new THREE.Vector3(0.0, 20.5, 11.5),
    look: new THREE.Vector3(0.0, 2.2, -58.0),
    fov: 46
  },
  // 一壘攻防特寫
  firstBasePlay: {
    pos: new THREE.Vector3(21.2, 3.4, -10.2),
    look: new THREE.Vector3(19.4, 1.0, -19.4),
    fov: 36
  },
  // 本壘攻防滑壘鏡頭
  homePlatePlay: {
    pos: new THREE.Vector3(-7.8, 3.2, 6.2),
    look: new THREE.Vector3(0.0, 1.0, 0.0),
    fov: 36
  },
  // 三振捕手後方特寫
  strikeoutCloseup: {
    pos: new THREE.Vector3(-3.6, 1.55, -2.5),
    look: new THREE.Vector3(0.0, 1.15, 0.4),
    fov: 28
  },
  // 全壘打高空追球起始點
  hrLaunch: {
    pos: new THREE.Vector3(-4.5, 4.4, 7.5),
    look: new THREE.Vector3(0.0, 12.0, -55.0),
    fov: 42
  },
  // 結束畫面勝隊慶祝鏡頭
  victoryStage: {
    pos: new THREE.Vector3(0.0, 3.8, -9.2),
    look: new THREE.Vector3(0.0, 1.35, -18.44),
    fov: 38
  }
};

export function createCameraController(camera) {
  const curPos = CAM_PRESETS.broadcastPitch.pos.clone();
  const curLook = CAM_PRESETS.broadcastPitch.look.clone();
  const targetPos = curPos.clone();
  const targetLook = curLook.clone();
  const velPos = new THREE.Vector3();
  const velLook = new THREE.Vector3();
  let curFov = CAM_PRESETS.broadcastPitch.fov;
  let targetFov = curFov;
  let velFov = 0;
  let smoothTime = 0.28;
  let reducedMotion = false;
  const _proj = new THREE.Vector3();

  function apply() {
    camera.position.copy(curPos);
    camera.lookAt(curLook);
    if (Math.abs(camera.fov - curFov) > 0.02) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld(true);
  }

  function cutTo(pos, look, fov) {
    curPos.copy(pos);
    targetPos.copy(pos);
    curLook.copy(look);
    targetLook.copy(look);
    velPos.set(0, 0, 0);
    velLook.set(0, 0, 0);
    if (typeof fov === 'number') {
      curFov = fov;
      targetFov = fov;
      velFov = 0;
    }
    apply();
  }

  function cutToPreset(name) {
    const p = CAM_PRESETS[name] || CAM_PRESETS.broadcastPitch;
    cutTo(p.pos, p.look, p.fov);
  }

  function trackTo(pos, look, fov, smooth) {
    if (reducedMotion) {
      cutTo(pos, look, typeof fov === 'number' ? fov : targetFov);
      return;
    }
    targetPos.copy(pos);
    targetLook.copy(look);
    if (typeof fov === 'number') targetFov = fov;
    if (typeof smooth === 'number') smoothTime = smooth;
  }

  function trackPreset(name, smooth) {
    const p = CAM_PRESETS[name] || CAM_PRESETS.broadcastPitch;
    trackTo(p.pos, p.look, p.fov, smooth);
  }

  function setReducedMotion(flag) {
    reducedMotion = Boolean(flag);
  }

  // 檢查指定世界點清單中是否至少有一點落在可視畫面內（防鏡頭空拍紅土）
  function isAnyPointInView(points, margin = 0.96) {
    if (!points || !points.length) return true;
    camera.updateMatrixWorld(true);
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      if (!pt) continue;
      _proj.copy(pt).project(camera);
      if (_proj.z >= -1 && _proj.z <= 1 && Math.abs(_proj.x) <= margin && Math.abs(_proj.y) <= margin) {
        return true;
      }
    }
    return false;
  }

  function update(dt) {
    if (reducedMotion) {
      cutTo(targetPos, targetLook, targetFov);
      return;
    }
    const clamped = Math.min(0.05, Math.max(0.001, dt));
    [curPos.x, velPos.x] = dampStep(curPos.x, velPos.x, targetPos.x, smoothTime, clamped);
    [curPos.y, velPos.y] = dampStep(curPos.y, velPos.y, targetPos.y, smoothTime, clamped);
    [curPos.z, velPos.z] = dampStep(curPos.z, velPos.z, targetPos.z, smoothTime, clamped);
    [curLook.x, velLook.x] = dampStep(curLook.x, velLook.x, targetLook.x, smoothTime, clamped);
    [curLook.y, velLook.y] = dampStep(curLook.y, velLook.y, targetLook.y, smoothTime, clamped);
    [curLook.z, velLook.z] = dampStep(curLook.z, velLook.z, targetLook.z, smoothTime, clamped);
    [curFov, velFov] = dampStep(curFov, velFov, targetFov, smoothTime, clamped);
    apply();
  }

  apply();
  return {
    cutTo,
    cutToPreset,
    trackTo,
    trackPreset,
    setReducedMotion,
    isAnyPointInView,
    update,
    getState: () => ({ pos: curPos.clone(), look: curLook.clone(), fov: curFov })
  };
}
