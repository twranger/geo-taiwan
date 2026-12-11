/* bb-replay.js — 3 球環形緩衝逐球重播系統（0.5x 慢動作、換角度鏡頭、好球帶球路軌跡與重播設定） */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'amis_bb_replay_mode';
  const MAX_BUFFER = 3;
  const MAX_FRAMES = 450; // 每秒約 30 格，最多 15 秒：投球＋整個守備跑壘

  let mode = 'highlights'; // 'all' | 'highlights' | 'off'
  try {
    const saved = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
    if (saved === 'all' || saved === 'highlights' || saved === 'off') mode = saved;
  } catch (e) {}

  const buffer = [];
  let recording = null;
  let playback = null; // { clip, t, dur, angle, onDone }
  let promptTimer = 0; // 右下角「重播 (R)」按鈕顯示剩餘秒數（4 秒）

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
        isHighlight: false
      }, meta || {}),
      frames: [],
      t: 0
    };
  }

  // dense＝每一格都存（球飛向本壘那半秒，才看得到球碰到球棒）
  function recordFrame(dt, snap, dense) {
    if (!recording || recording.frames.length >= MAX_FRAMES) return;
    recording.t += Math.max(0.004, Math.min(0.05, dt || 0.016));
    // 平常每 1/30 秒才存一格，省記憶體；待對齊擊球點時強制錄下擊球那一格
    const last = recording.frames[recording.frames.length - 1];
    const forceContact = Boolean(recording.pendingContactAlign);
    if (!forceContact && last && recording.t - last.t < (dense ? 1 / 90 : 1 / 30)) return;
    recording.frames.push(Object.assign({ t: recording.t }, typeof snap === 'function' ? snap() : snap));
    if (forceContact) {
      recording.pendingContactAlign = false;
      alignContact();
    }
  }
  // 打進場內：先記下結果，等下一格擊球姿勢渲染完畢即對齊甜蜜點（避免重複對齊把 contactT 蓋到守備結尾）
  function setOutcome(outcome) {
    if (recording && outcome) recording.pendingOutcome = outcome;
    if (recording && outcome && outcome.batted && !recording.contactAligned) {
      recording.pendingContactAlign = true;
    }
  }
  // 球碰到球棒：前 0.15 秒的球路平滑收斂到「擊球那一刻的球棒甜蜜點」，擊球點記成 contactT
  function alignContact() {
    if (!recording || recording.contactAligned) return;
    const fr = recording.frames;
    let k = fr.length - 1;
    while (k >= 0 && !fr[k].sweet) k--;
    if (k < 0) return;
    const S = fr[k].sweet, tc = fr[k].t;
    recording.contactT = tc;
    recording.contactAligned = true;
    const WIN = 0.15;
    for (let i = k; i >= 0 && tc - fr[i].t <= WIN; i--) {
      const b = fr[i].ball;
      if (!b) continue;
      const u = Math.max(0, Math.min(1, 1 - (tc - fr[i].t) / WIN));
      const w = i === k ? 1 : Math.pow(u, 1.5);
      b.vis = true;
      b.x += (S[0] - b.x) * w; b.y += (S[1] - b.y) * w; b.z += (S[2] - b.z) * w;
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
    if (isCpuFast || mode === 'off') return false;
    if (!buffer.length) return false;
    const latest = buffer[buffer.length - 1];
    if (!latest || latest.autoReplayed) return false;
    if (mode === 'all') return true;
    return Boolean(outcome && outcome.isHighlight);
  }

  function startPlayback(fromLatestIdx, onDone) {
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
      contactT,
      recCamLocked: false,
      angle: clip.meta.batted ? 'replaySide' : 'replayCatcher',
      onDone: typeof onDone === 'function' ? onDone : null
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
    // 投球 0.5 倍慢動作；擊球前後 0.15 秒 0.25 倍（看清楚球碰到球棒）；打出去之後 0.9 倍
    const lastF = playback.lastFrame;
    const nearContact = playback.contactT >= 0 && Math.abs(playback.t - playback.contactT) < 0.15;
    const sp = nearContact ? 0.25 : (lastF && lastF.phase === 'fielding' ? 0.9 : playback.speed);
    playback.t += Math.max(0.004, Math.min(0.05, rawDt || 0.016)) * sp;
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
    // 前後兩格之間內插，畫面才不會一頓一頓
    const cur = frames[lo] || frames[frames.length - 1];
    const prev = lo > 0 ? frames[lo - 1] : cur;
    const span = cur.t - prev.t;
    const alpha = span > 1e-6 ? Math.max(0, Math.min(1, (playback.t - prev.t) / span)) : 1;
    playback.lastFrame = cur;
    const sinceContact = playback.contactT >= 0 ? playback.t - playback.contactT : null;
    if (playback.angle === 'replaySide' && prev.phase === 'fielding' && sinceContact != null && sinceContact >= 0.4) {
      playback.recCamLocked = true;
    }
    return {
      frame: prev,
      next: cur,
      alpha,
      sinceContact,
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
    // 左上角計分板正下方「重播」角標（計分板底部約 y=236，避開計分板與右上 #bbChyron）
    ctx.fillStyle = 'rgba(185, 28, 28, 0.94)';
    ctx.beginPath();
    ctx.roundRect(24, 252, 196, 46, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(50, 275, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '900 24px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('重播 0.5×', 68, 276);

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
    getBufferCount: () => buffer.length
  };
})(window);
