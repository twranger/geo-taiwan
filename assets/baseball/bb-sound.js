/* bb-sound.js — 真實錄音＋球場合成音效引擎（含自動恢復 AudioContext 與豐富球場事件音效） */
(function (root) {
  'use strict';

  const KEY_ON = 'amis_bb_sfx_on';
  const KEY_VOL = 'amis_bb_sfx_vol';
  let enabled = true;
  let volume = 0.85;
  let paused = false;
  try {
    const sOn = root.localStorage && root.localStorage.getItem(KEY_ON);
    const sVol = root.localStorage && root.localStorage.getItem(KEY_VOL);
    if (sOn === '0') enabled = false;
    if (sVol != null && !Number.isNaN(Number(sVol))) volume = Math.max(0, Math.min(1, Number(sVol)));
  } catch (e) {}

  let ctx = null;
  let masterGain = null;
  let crowdGain = null;
  let crowdSrc = null;
  let crowdWanted = false;
  let crowdBaseLevel = 0.22; // 基礎比擊球低約 18 dB（0.125 ~ 0.22）
  let gameAudioLoaded = false;
  let resumeHooksBound = false;

  const buffers = new Map();
  const pendingLoads = new Map();

  function detectExt() {
    try {
      const a = document.createElement('audio');
      if (a && a.canPlayType && a.canPlayType('audio/ogg; codecs="vorbis"')) return 'ogg';
    } catch (e) {}
    return 'm4a';
  }
  const EXT = detectExt();

  function ensureRunning() {
    if (!ctx) return null;
    if ((ctx.state === 'suspended' || ctx.state === 'interrupted') && ctx.resume) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function bindResumeHooks() {
    if (resumeHooksBound || typeof root.addEventListener !== 'function') return;
    resumeHooksBound = true;
    const wake = () => {
      if (paused) return;
      ensureRunning();
      if (root.BBMusic && root.BBMusic.ensurePlaying) root.BBMusic.ensurePlaying();
    };
    root.addEventListener('pointerdown', wake, { passive: true });
    root.addEventListener('keydown', wake, { passive: true });
    root.addEventListener('focus', wake, { passive: true });
    root.addEventListener('pageshow', wake, { passive: true });
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) wake();
      });
    }
  }

  function getCtx() {
    if (ctx) return ctx;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = (enabled && !paused) ? volume : 0;
      masterGain.connect(ctx.destination);
      ctx.onstatechange = () => {
        if (!paused && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
          ctx.resume().catch(() => {});
        }
      };
      bindResumeHooks();
    } catch (e) { ctx = null; }
    return ctx;
  }

  async function loadClip(name) {
    if (buffers.has(name)) return buffers.get(name);
    if (pendingLoads.has(name)) return pendingLoads.get(name);
    const c = getCtx();
    if (!c) return null;
    const p = (async () => {
      try {
        const key = `${name}.${EXT}`;
        const url = (root.__BB_AUDIO_URLS__ && root.__BB_AUDIO_URLS__[key]) || `assets/baseball/audio/${key}`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const ab = await res.arrayBuffer();
        const buf = await c.decodeAudioData(ab);
        buffers.set(name, buf);
        return buf;
      } catch (e) {
        return null;
      } finally {
        pendingLoads.delete(name);
      }
    })();
    pendingLoads.set(name, p);
    return p;
  }

  function unlock() {
    const c = getCtx();
    if (!c) return null;
    ensureRunning();
    loadClip('ui_click');
    // 預熱核心投打音效，避免第一球擊球或進壘時才 decodeAudioData 造成畫面頓挫
    if (!gameAudioLoaded) {
      const schedule = root.requestIdleCallback || ((fn) => setTimeout(fn, 60));
      schedule(() => preloadGameAudio());
    }
    return c;
  }

  function preloadGameAudio() {
    if (gameAudioLoaded) return;
    gameAudioLoaded = true;
    ['bat_hit', 'bat_hr', 'bat_foul', 'bat_drop', 'mitt_pop', 'glove_catch', 'pitch_whoosh', 'swing_whoosh', 'tag_out', 'slide', 'cheer', 'cheer_big', 'crowd_loop', 'sfx_walkoff_horn', 'sfx_organ_charge', 'sfx_abs_overturned', 'sfx_abs_upheld', 'sfx_double_play', 'sfx_pickoff_out', 'sfx_pickoff_safe', 'sfx_bat_sweetspot'].forEach(loadClip);
  }

  function applyMasterGain() {
    const c = getCtx();
    if (!c || !masterGain) return;
    const now = c.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.setTargetAtTime((enabled && !paused) ? volume : 0, now, 0.03);
    } catch (e) {
      masterGain.gain.value = (enabled && !paused) ? volume : 0;
    }
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    try { if (root.localStorage) root.localStorage.setItem(KEY_ON, enabled ? '1' : '0'); } catch (e) {}
    if (enabled && !paused) ensureRunning();
    applyMasterGain();
  }
  function isEnabled() { return enabled; }
  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    try { if (root.localStorage) root.localStorage.setItem(KEY_VOL, String(volume)); } catch (e) {}
    applyMasterGain();
  }
  function getVolume() { return volume; }
  function setPaused(flag) {
    paused = Boolean(flag);
    if (!paused) ensureRunning();
    applyMasterGain();
  }

  function playBuf(name, gainVal = 1.0, rate = 1.0, delaySec = 0) {
    if (!enabled || paused) return;
    const c = getCtx();
    if (!c || !masterGain) return;
    ensureRunning();
    const buf = buffers.get(name);
    if (!buf) {
      loadClip(name).then((b) => { if (b && enabled && !paused) playBuf(name, gainVal, rate, 0); });
      return;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.75, Math.min(1.35, rate));
    const g = c.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(masterGain);
    src.start(delaySec > 0 ? c.currentTime + delaySec : 0);
  }

  // 合成音色輔助：用於球場風琴、ABS 電子挑戰提示、強擊木棒共鳴與再見號角
  function playTone(freq, startOffset, dur, type = 'triangle', peakGain = 0.16, slideTo = null) {
    if (!enabled || paused) return;
    const c = getCtx();
    if (!c || !masterGain) return;
    ensureRunning();
    const t0 = c.currentTime + Math.max(0, startOffset);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peakGain, t0 + Math.min(0.025, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // 1. UI 點擊（選單階段即可用）
  function playUiClick() { playBuf('ui_click', 0.55, 1.0); }

  // 2. 投球準備／手套微響
  function playPitchWhoosh(kmh) { playBuf('pitch_whoosh', 0.30, 0.9 + Math.min(0.25, Math.max(0, ((kmh || 140) - 110) / 200))); }

  // 3. 揮棒（空揮／準備）
  function playSwing() { playBuf('swing_whoosh', 0.42, 1.0); }
  function playGloveCatch() { playBuf('glove_catch', 0.72, 1.0); }

  // 4. 木棒擊球（依擊球初速選強弱音量與音高，150+ km/h 疊加甜區清脆木棒共鳴）
  function playHit(exitVelo, isHR) {
    const v = Number(exitVelo) || 140;
    const ratio = Math.max(0, Math.min(1, (v - 105) / 65));
    const g = 0.78 + ratio * 0.37;
    const rate = 0.94 + ratio * 0.14;
    if (isHR || v >= 158) playBuf('bat_hr', Math.min(1.18, g), rate);
    else playBuf('bat_hit', g, rate);
    if (isHR || v >= 150) {
      playBuf('sfx_bat_sweetspot', Math.min(1.02, g * 0.90), rate);
    }
  }

  // 5. 擦棒界外
  function playFoul() { playBuf('bat_foul', 0.65, 1.04); }

  // 6. 捕手接球「啪」（好球特別清楚）
  function playMittPop(isStrike) { playBuf('mitt_pop', isStrike ? 0.92 : 0.72, isStrike ? 1.05 : 0.96); }

  // 7. 滑壘
  function playSlide() { playBuf('slide', 0.72, 0.96); }

  // 8. 觸殺／出局
  function playTagOut() { playBuf('tag_out', 0.82, 1.0); }

  // 9. 各種判決與事件音效
  function playStrike() { playMittPop(true); }
  function playBall() { playMittPop(false); }
  function playWalk() { playBuf('bat_drop', 0.65, 1.0); }
  function playStrikeout() { playMittPop(true); playBuf('cheer', 0.55, 1.0); }
  function playHomeRun() { playHit(172, true); playBuf('cheer_big', 0.95, 1.0); }
  function playInningChange() { playBuf('cheer', 0.45, 0.96); }

  // 10. 獨立後製球場事件音效（實錄級母帶／專屬擬音，不再以簡易波形或重複剪貼拼湊）
  function playOrganCharge() {
    playBuf('sfx_organ_charge', 0.94, 1.0);
  }

  function playAbsChime(overturned) {
    playBuf(overturned ? 'sfx_abs_overturned' : 'sfx_abs_upheld', 0.92, 1.0);
  }

  function playPickoffSnap(outcome) {
    if (outcome === 'out') {
      playBuf('sfx_pickoff_out', 0.96, 1.0);
    } else if (outcome === 'error') {
      playBuf('pitch_whoosh', 0.38, 1.28);
      playBuf('bat_foul', 0.70, 0.92, 0.14);
    } else {
      playBuf('sfx_pickoff_safe', 0.92, 1.0);
    }
  }

  function playDoublePlay() {
    playBuf('sfx_double_play', 0.98, 1.0);
  }

  function playWalkOffHorn() {
    playBuf('sfx_walkoff_horn', 1.0, 1.0);
  }

  // 11. 動態球場觀眾底噪（24 秒無縫迴圈，含意外中斷自動恢復）
  function startCrowdAmbience() {
    crowdWanted = true;
    preloadGameAudio();
    const c = getCtx();
    if (!c || !masterGain || crowdSrc) return;
    ensureRunning();
    loadClip('crowd_loop').then((buf) => {
      if (!buf || crowdSrc || !crowdWanted) return;
      crowdGain = c.createGain();
      crowdGain.gain.value = crowdBaseLevel;
      crowdSrc = c.createBufferSource();
      crowdSrc.buffer = buf;
      crowdSrc.loop = true;
      crowdSrc.connect(crowdGain);
      crowdGain.connect(masterGain);
      crowdSrc.onended = () => {
        crowdSrc = null;
        crowdGain = null;
        if (crowdWanted && enabled && !paused) {
          setTimeout(() => { if (crowdWanted && !crowdSrc) startCrowdAmbience(); }, 500);
        }
      };
      crowdSrc.start();
    });
  }

  function stopCrowdAmbience() {
    crowdWanted = false;
    if (crowdSrc) {
      const s = crowdSrc;
      crowdSrc = null;
      s.onended = null;
      try { s.stop(); } catch (e) {}
    }
    crowdGain = null;
  }

  function updateCrowdSituation(game) {
    if (!game || !crowdGain || !ctx) return;
    const twoStrikes = (game.strikes || 0) >= 2;
    const risp = Boolean(game.bases && (game.bases[1] || game.bases[2]));
    const target = (twoStrikes && risp) ? 0.52 : (twoStrikes || risp) ? 0.38 : 0.22;
    crowdBaseLevel = target;
    const now = ctx.currentTime;
    try {
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
      crowdGain.gain.setTargetAtTime(target, now, 0.4);
    } catch (e) {
      crowdGain.gain.value = target;
    }
  }

  function surgeCrowd(level) {
    if (level >= 0.8) playBuf('cheer_big', 0.88, 1.0);
    else playBuf('cheer', 0.72, 1.0);
    if (crowdGain && ctx) {
      const now = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
      crowdGain.gain.setTargetAtTime(Math.min(0.75, crowdBaseLevel + 0.28), now, 0.15);
      crowdGain.gain.setTargetAtTime(crowdBaseLevel, now + 1.8, 0.5);
    }
  }

  root.BBSound = {
    unlock,
    ensureRunning,
    preloadGameAudio,
    getAudioContext: () => ctx,
    setEnabled, isEnabled,
    setVolume, getVolume,
    setPaused,
    playUiClick,
    playPitchWhoosh,
    playSwing,
    playHit,
    playFoul,
    playMittPop,
    playGloveCatch,
    playSlide,
    playTagOut,
    playStrike,
    playBall,
    playWalk,
    playStrikeout,
    playHomeRun,
    playInningChange,
    playOrganCharge,
    playAbsChime,
    playPickoffSnap,
    playDoublePlay,
    playWalkOffHorn,
    startCrowdAmbience,
    stopCrowdAmbience,
    updateCrowdSituation,
    surgeCrowd
  };
})(typeof window !== 'undefined' ? window : globalThis);
