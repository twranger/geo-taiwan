/* bb-replay.js — 3 球環形緩衝逐球重播系統（擊球前後 ±0.3s 0.25x 慢動作、打擊停頓、同步音效、換角度鏡頭與好球帶球路軌跡） */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'amis_bb_replay_mode';
  const MAX_BUFFER = 3;
  const MAX_FRAMES = 960; // 每秒約 30–60 格，完整涵蓋長打、再見安打與跑者回本壘得分

  let mode = 'highlights'; // 'all' | 'highlights' | 'off'
  try {
    const saved = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
    if (saved === 'all' || saved === 'highlights' || saved === 'off') mode = saved;
  } catch (e) {}

  const buffer = [];
  let recording = null;
  let playback = null; // { clip, t, dur, speed, contactT, hitStopDone, hitStopLeft, hitFlash, recCamLocked, angle, onDone, onContact }
  let promptTimer = 0; // 「重播 (R)」按鈕顯示剩餘秒數（4 秒）

  function setMode(next) {
    if (next !== 'all' && next !== 'highlights' && next !== 'off') return;
    mode = next;
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, mode);
    } catch (e) {}
  }

  function getMode() {
    return mode;
  }

  function startPitch(meta) {
    recording = {
      meta: Object.assign({
        pitchName: '直球',
        speedKmh: 145,
        endX: 0,
        endY: 0,
        startX: 0,
        startY: 0,
        breakX: 0,
        breakY: 0,
        batterName: '',
        pitcherName: '',
        resultLabel: '',
        batted: false,
        isHighlight: false,
        exitVelo: 140,
        isHR: false
      }, meta || {}),
      frames: [],
      t: 0
    };
  }

  // dense＝每一格都存（球飛向本壘與擊球瞬間，確保慢動作平滑無跳格）
  function recordFrame(dt, snap, dense) {
    if (!recording || recording.frames.length >= MAX_FRAMES) return;
    recording.t += Math.max(0.004, Math.min(0.05, dt || 0.016));
    const last = recording.frames[recording.frames.length - 1];
    const forceContact = Boolean(recording.pendingContactAlign);
    if (!forceContact && last && recording.t - last.t < (dense ? 1 / 90 : 1 / 30)) return;
    recording.frames.push(Object.assign({ t: recording.t }, typeof snap === 'function' ? snap() : snap));
    if (forceContact) {
      recording.pendingContactAlign = false;
      alignContact();
    }
  }

  // 打進場內：記下結果與擊球資料，於擊球姿勢渲染完畢那一格對齊甜蜜點
  function setOutcome(outcome) {
    if (recording && outcome) {
      recording.pendingOutcome = outcome;
      if (outcome.exitVelo != null) recording.meta.exitVelo = outcome.exitVelo;
      if (outcome.isHR != null) recording.meta.isHR = Boolean(outcome.isHR);
      if (outcome.isWalkOff != null) recording.meta.isWalkOff = Boolean(outcome.isWalkOff);
      if (outcome.runs != null) recording.meta.runs = outcome.runs;
    }
    if (recording && outcome && outcome.batted && !recording.contactAligned) {
      recording.pendingContactAlign = true;
    }
  }

  // 球碰到球棒：以「整個投球飛行段」平滑對齊至擊球格的球棒甜蜜點（不靠最後 0.15 秒硬拉）
  function alignContact() {
    if (!recording || recording.contactAligned) return;
    const fr = recording.frames;
    let k = fr.length - 1;
    while (k >= 0 && !fr[k].sweet) k--;
    if (k < 0) return;
    const S = fr[k].sweet;
    const tc = fr[k].t;
    recording.contactT = tc;
    recording.contactIdx = k;
    recording.contactAligned = true;

    // 找出投球出手的第一格（phase === 'flight' 且球可見）
    let flightStart = k;
    for (let i = k - 1; i >= 0; i--) {
      if (fr[i].phase === 'flight' && fr[i].ball && fr[i].ball.vis) {
        flightStart = i;
      } else if (fr[i].phase === 'windup') {
        break;
      }
    }

    const bK = fr[k].ball;
    if (!bK) return;
    const t0 = fr[flightStart].t;
    const span = Math.max(0.05, tc - t0);

    // 偵測並消除「球先到本壘板上方停住等待揮棒 (waitingImpact)」的定點影格：
    // 收集實際移動中的投球路徑點，重新均勻取樣鋪滿整個 [t0, tc] 飛行段，最後一格精準落在球棒甜蜜點 S
    const rawPts = [];
    for (let i = flightStart; i <= k; i++) {
      const b = fr[i].ball;
      if (!b) continue;
      if (rawPts.length > 0) {
        const prev = rawPts[rawPts.length - 1];
        const moveDist = Math.hypot(b.x - prev.x, b.y - prev.y, b.z - prev.z);
        // 球已進壘且幾乎靜止不動（waitingImpact 停頓格）→ 不納入路徑取樣
        if (i < k && b.z < 1.8 && moveDist < 0.08) continue;
      }
      rawPts.push({ x: b.x, y: b.y, z: b.z });
    }
    if (rawPts.length >= 2) {
      const lastRaw = rawPts[rawPts.length - 1];
      const dx = S[0] - lastRaw.x;
      const dy = S[1] - lastRaw.y;
      const dz = S[2] - lastRaw.z;
      const nLast = rawPts.length - 1;
      for (let i = flightStart; i <= k; i++) {
        const b = fr[i].ball;
        if (!b) continue;
        const u = i === k ? 1 : Math.max(0, Math.min(1, (fr[i].t - t0) / span));
        const fIdx = u * nLast;
        const j0 = Math.min(nLast - 1, Math.floor(fIdx));
        const a = fIdx - j0;
        const p0 = rawPts[j0], p1 = rawPts[j0 + 1];
        const w = u * u;
        b.vis = true;
        b.x = p0.x + (p1.x - p0.x) * a + dx * w;
        b.y = p0.y + (p1.y - p0.y) * a + dy * w;
        b.z = p0.z + (p1.z - p0.z) * a + dz * w;
      }
    }
  }

  function finishPending() {
    if (recording && recording.pendingContactAlign) {
      recording.pendingContactAlign = false;
      alignContact();
    }
    if (recording && recording.pendingOutcome) finishPitch(recording.pendingOutcome);
  }

  function finishPitch(outcome) {
    if (!recording) return null;
    if (outcome) {
      recording.meta.resultLabel = outcome.label || recording.meta.resultLabel;
      recording.meta.batted = Boolean(outcome.batted);
      recording.meta.isHighlight = Boolean(outcome.isHighlight);
      if (outcome.exitVelo != null) recording.meta.exitVelo = outcome.exitVelo;
      if (outcome.isHR != null) recording.meta.isHR = Boolean(outcome.isHR);
    }
    if (recording.frames.length >= 4) {
      buffer.push(recording);
      if (buffer.length > MAX_BUFFER) buffer.shift();
      promptTimer = 4.0;
    }
    const done = recording;
    recording = null;
    return done;
  }

  function shouldAutoReplay(outcome, isCpuFast) {
    if (!buffer.length) return false;
    const latest = buffer[buffer.length - 1];
    if (!latest || latest.autoReplayed) return false;
    const isWalkOff = Boolean((outcome && outcome.isWalkOff) || (latest.meta && latest.meta.isWalkOff));
    const hasRuns = Boolean((outcome && outcome.runs > 0) || (latest.meta && latest.meta.runs > 0));
    if (isWalkOff && !isCpuFast) return true;
    if (isCpuFast || mode === 'off') return false;
    if (mode === 'all') return true;
    return Boolean((outcome && outcome.isHighlight) || hasRuns);
  }

  function startPlayback(fromLatestIdx, onDone, opts) {
    if (!buffer.length) return false;
    const idx = Math.max(0, buffer.length - 1 - (fromLatestIdx || 0));
    const clip = buffer[idx];
    if (!clip || !clip.frames.length) return false;
    const dur = Math.max(0.6, clip.frames[clip.frames.length - 1].t);
    const contactT = clip.contactT != null ? clip.contactT : -1;
    clip.autoReplayed = true;
    playback = {
      clip,
      t: 0,
      dur,
      speed: 0.5,
      lastSpeed: 0.5,
      contactT,
      hitStopDone: false,
      hitStopLeft: 0,
      hitFlash: 0,
      recCamLocked: false,
      angle: clip.meta.batted ? 'replaySide' : 'replayCatcher',
      onDone: typeof onDone === 'function' ? onDone : null,
      onContact: opts && typeof opts.onContact === 'function' ? opts.onContact : null
    };
    promptTimer = 0;
    return true;
  }

  function stopPlayback() {
    if (!playback) return;
    const cb = playback.onDone;
    playback = null;
    if (cb) cb();
  }

  function stepPrompt(rawDt) {
    if (promptTimer > 0) {
      promptTimer = Math.max(0, promptTimer - rawDt);
    }
    return promptTimer;
  }

  function stepPlayback(rawDt) {
    if (!playback) return null;
    const safeDt = Math.max(0.004, Math.min(0.05, rawDt || 0.016));
    const lastF = playback.lastFrame;
    const inSlowWindow = playback.contactT >= 0 && Math.abs(playback.t - playback.contactT) <= 0.30;
    const sp = inSlowWindow ? 0.25 : (lastF && lastF.phase === 'fielding' ? 0.9 : playback.speed);
    playback.lastSpeed = sp;

    let hitStopped = false;
    if (playback.hitStopLeft > 0) {
      // 打擊停頓：重播在擊球點停 2–3 格，讓撞擊感清晰可見
      playback.hitStopLeft -= 1;
      playback.t = playback.contactT;
      playback.hitFlash = Math.max(0.45, playback.hitFlash - 0.18);
      hitStopped = true;
    } else {
      const nextT = playback.t + safeDt * sp;
      if (playback.contactT >= 0 && !playback.hitStopDone && playback.t <= playback.contactT && nextT >= playback.contactT) {
        playback.t = nextT;
        playback.hitStopDone = true;
        playback.hitStopLeft = 0; // 0.25x 慢動作本身已清晰，不停頓定格，直接流暢擊出並閃光發聲
        playback.hitFlash = 1.0;
        hitStopped = false;
        if (playback.onContact) {
          try { playback.onContact(playback.clip.meta); } catch (e) {}
        }
      } else {
        playback.t = nextT;
        if (playback.hitFlash > 0) playback.hitFlash = Math.max(0, playback.hitFlash - safeDt * 4.5);
      }
    }

    if (playback.t >= playback.dur) {
      stopPlayback();
      return null;
    }

    const frames = playback.clip.frames;
    let lo = 0, hi = frames.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].t < playback.t) lo = mid + 1; else hi = mid;
    }
    const cur = frames[lo] || frames[frames.length - 1];
    const prev = lo > 0 ? frames[lo - 1] : cur;
    const span = cur.t - prev.t;
    const alpha = hitStopped ? 1 : (span > 1e-6 ? Math.max(0, Math.min(1, (playback.t - prev.t) / span)) : 1);
    playback.lastFrame = cur;
    const sinceContact = playback.contactT >= 0 ? playback.t - playback.contactT : null;
    // 擊球前後 ±0.30s 慢動作期間鏡頭完全固定不動，0.45s 後才切換至轉播鏡頭
    if (playback.angle === 'replaySide' && prev.phase === 'fielding' && sinceContact != null && sinceContact >= 0.45) {
      playback.recCamLocked = true;
    }
    return {
      frame: hitStopped ? cur : prev,
      next: cur,
      alpha,
      sinceContact,
      nearContact: inSlowWindow,
      hitStopped,
      hitFlash: playback.hitFlash,
      speed: sp,
      recCamLocked: playback.recCamLocked,
      meta: playback.clip.meta,
      angle: playback.angle,
      progress: playback.t / playback.dur
    };
  }

  function drawOverlay2D(ctx, zoneToStage) {
    if (!playback || !ctx) return;
    const meta = playback.clip.meta;
    ctx.save();
    // 左上角計分板正下方「重播」角標
    const spdTxt = playback.lastSpeed <= 0.3 ? '0.25×' : '0.5×';
    ctx.fillStyle = 'rgba(185, 28, 28, 0.94)';
    ctx.beginPath();
    ctx.roundRect(24, 252, 212, 46, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(50, 275, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '900 24px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`重播 ${spdTxt}`, 68, 276);

    // 底部資訊條（球種、球速、結果與按鍵跳過提示）
    const info = `${meta.pitchName} ${meta.speedKmh} km/h${meta.resultLabel ? '・' + meta.resultLabel : ''}｜按任意鍵跳過`;
    ctx.font = '800 22px "Noto Sans TC", sans-serif';
    const tw = Math.min(920, ctx.measureText(info).width + 48);
    ctx.fillStyle = 'rgba(11, 21, 36, 0.88)';
    ctx.strokeStyle = 'rgba(255, 216, 77, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(800 - tw / 2, 822, tw, 46, 23);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(info, 800, 845);

    // 若是捕手後方重播，疊加好球帶球路軌跡線與進壘點
    if (playback.angle === 'replayCatcher' && zoneToStage) {
      const pStart = zoneToStage(meta.startX || 0, meta.startY || 0);
      const pEnd = zoneToStage(meta.endX || 0, meta.endY || 0);
      const pMid = zoneToStage((meta.startX || 0) + (meta.breakX || 0) * 0.28, (meta.startY || 0) + (meta.breakY || 0) * 0.28);
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.quadraticCurveTo(pMid.x, pMid.y, pEnd.x, pEnd.y);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pEnd.x, pEnd.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  root.BBReplay = {
    getMode,
    setMode,
    startPitch,
    recordFrame,
    setOutcome,
    finishPending,
    isRecording: () => Boolean(recording),
    finishPitch,
    shouldAutoReplay,
    startPlayback,
    stopPlayback,
    stepPlayback,
    stepPrompt,
    drawOverlay2D,
    isPlaying: () => Boolean(playback),
    hasReplay: () => buffer.length > 0,
    getPromptTimer: () => promptTimer,
    getBufferCount: () => buffer.length,
    getPlaybackInfo: () => playback ? { t: playback.t, contactT: playback.contactT, hitStopped: playback.hitStopLeft > 0, hitFlash: playback.hitFlash, speed: playback.lastSpeed } : null
  };
})(window);
