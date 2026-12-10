/* bb-sound.js — 100% 真實錄音棒球音效引擎（Google Sound Library + Kenney CC0，依瀏覽器支援度選 ogg/m4a，開賽才載入） */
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
  let crowdBaseLevel = 0.22; // 基礎比擊球低約 18 dB（0.125 ~ 0.22）
  let gameAudioLoaded = false;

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

  function getCtx() {
    if (ctx) return ctx;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = (enabled && !paused) ? volume : 0;
      masterGain.connect(ctx.destination);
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
    if (c.state === 'suspended' && c.resume) c.resume().catch(() => {});
    loadClip('ui_click');
    return c;
  }

  function preloadGameAudio() {
    if (gameAudioLoaded) return;
    gameAudioLoaded = true;
    ['bat_hit', 'bat_hr', 'bat_foul', 'bat_drop', 'mitt_pop', 'glove_catch', 'pitch_whoosh', 'swing_whoosh', 'tag_out', 'slide', 'cheer', 'cheer_big', 'crowd_loop'].forEach(loadClip);
  }

  function applyMasterGain() {
    const c = getCtx();
    if (!c || !masterGain) return;
    masterGain.gain.setTargetAtTime((enabled && !paused) ? volume : 0, c.currentTime, 0.03);
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    try { if (root.localStorage) root.localStorage.setItem(KEY_ON, enabled ? '1' : '0'); } catch (e) {}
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
    applyMasterGain();
  }

  function playBuf(name, gainVal = 1.0, rate = 1.0) {
    if (!enabled || paused) return;
    const c = getCtx();
    if (!c || !masterGain) return;
    const buf = buffers.get(name);
    if (!buf) {
      loadClip(name).then((b) => { if (b && enabled && !paused) playBuf(name, gainVal, rate); });
      return;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.75, Math.min(1.35, rate));
    const g = c.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(masterGain);
    src.start();
  }

  // 1. UI 點擊（選單階段即可用）
  function playUiClick() { playBuf('ui_click', 0.55, 1.0); }

  // 2. 投球準備／手套微響
  function playPitchWhoosh(kmh) { playBuf('pitch_whoosh', 0.30, 0.9 + Math.min(0.25, Math.max(0, ((kmh || 140) - 110) / 200))); }

  // 3. 揮棒（空揮／準備）
  function playSwing() { playBuf('swing_whoosh', 0.42, 1.0); }
  function playGloveCatch() { playBuf('glove_catch', 0.7, 1.0); }

  // 4. 木棒擊球（依擊球初速選強弱音量與音高，擊球聲為全場最大）
  function playHit(exitVelo, isHR) {
    const v = Number(exitVelo) || 140;
    const ratio = Math.max(0, Math.min(1, (v - 105) / 65));
    const g = 0.78 + ratio * 0.37;
    const rate = 0.94 + ratio * 0.14;
    if (isHR || v >= 158) playBuf('bat_hr', Math.min(1.18, g), rate);
    else playBuf('bat_hit', g, rate);
  }

  // 5. 擦棒界外（Kenney impactWood_light）
  function playFoul() { playBuf('bat_foul', 0.65, 1.04); }

  // 6. 捕手接球「啪」（好球特別清楚）
  function playMittPop(isStrike) { playBuf('mitt_pop', isStrike ? 0.92 : 0.72, isStrike ? 1.05 : 0.96); }

  // 7. 滑壘（Kenney impactSoft）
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

  // 10. 動態球場觀眾底噪（24 秒無縫迴圈，平常小聲、兩好球／得點圈變大聲）
  function startCrowdAmbience() {
    preloadGameAudio();
    const c = getCtx();
    if (!c || !masterGain || crowdSrc) return;
    loadClip('crowd_loop').then((buf) => {
      if (!buf || crowdSrc) return;
      crowdGain = c.createGain();
      crowdGain.gain.value = crowdBaseLevel;
      crowdSrc = c.createBufferSource();
      crowdSrc.buffer = buf;
      crowdSrc.loop = true;
      crowdSrc.connect(crowdGain);
      crowdGain.connect(masterGain);
      crowdSrc.start();
    });
  }

  function stopCrowdAmbience() {
    if (crowdSrc) {
      try { crowdSrc.stop(); } catch (e) {}
      crowdSrc = null;
    }
    crowdGain = null;
  }

  function updateCrowdSituation(game) {
    if (!game || !crowdGain || !ctx) return;
    const twoStrikes = (game.strikes || 0) >= 2;
    const risp = Boolean(game.bases && (game.bases[1] || game.bases[2]));
    const target = (twoStrikes && risp) ? 0.52 : (twoStrikes || risp) ? 0.38 : 0.22;
    crowdBaseLevel = target;
    crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
  }

  function surgeCrowd(level) {
    if (level >= 0.8) playBuf('cheer_big', 0.88, 1.0);
    else playBuf('cheer', 0.72, 1.0);
    if (crowdGain && ctx) {
      const now = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setTargetAtTime(Math.min(0.75, crowdBaseLevel + 0.28), now, 0.15);
      crowdGain.gain.setTargetAtTime(crowdBaseLevel, now + 1.8, 0.5);
    }
  }

  root.BBSound = {
    unlock,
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
    startCrowdAmbience,
    stopCrowdAmbience,
    updateCrowdSituation,
    surgeCrowd
  };
})(typeof window !== 'undefined' ? window : globalThis);
