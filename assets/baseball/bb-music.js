/* bb-music.js — 比賽中的配樂（阿美族進攻：原創應援團循環；對手進攻：Tanner Helland〈Daybreak〉）與精彩時刻短樂句（Kenney Music Jingles）。選單不放音樂。 */
(function (root) {
  'use strict';

  const KEY_ON = 'amis_bb_music_on';
  const KEY_VOL = 'amis_bb_music_vol';
  let enabled = true;
  let volume = 0.40;
  let paused = false;

  try {
    const sOn = root.localStorage && root.localStorage.getItem(KEY_ON);
    const sVol = root.localStorage && root.localStorage.getItem(KEY_VOL);
    if (sOn === '0') enabled = false;
    if (sVol != null && !Number.isNaN(Number(sVol))) volume = Math.max(0, Math.min(1, Number(sVol)));
  } catch (e) {}

  let bgmSrc = null;
  let bgmGain = null;
  let jingleLoaded = false;
  const buffers = new Map();
  const pending = new Map();

  function detectExt() {
    try {
      const a = document.createElement('audio');
      if (a && a.canPlayType && a.canPlayType('audio/ogg; codecs="vorbis"')) return 'ogg';
    } catch (e) {}
    return 'm4a';
  }
  const EXT = detectExt();

  function getCtx() {
    return root.BBSound && root.BBSound.getAudioContext ? root.BBSound.getAudioContext() : null;
  }

  async function loadTrack(name) {
    if (buffers.has(name)) return buffers.get(name);
    if (pending.has(name)) return pending.get(name);
    const c = getCtx();
    if (!c) return null;
    const p = (async () => {
      try {
        const key = `${name}.${EXT}`;
        const url = (root.__BB_AUDIO_URLS__ && root.__BB_AUDIO_URLS__[key]) || `assets/baseball/audio/${key}`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const buf = await c.decodeAudioData(await res.arrayBuffer());
        buffers.set(name, buf);
        return buf;
      } catch (e) {
        return null;
      } finally {
        pending.delete(name);
      }
    })();
    pending.set(name, p);
    return p;
  }

  function preloadGameJingles() {
    if (jingleLoaded) return;
    jingleLoaded = true;
    ['jingle_hit', 'jingle_run', 'jingle_hr', 'jingle_inning', 'jingle_end'].forEach(loadTrack);
  }

  function applyBgmGain() {
    const c = getCtx();
    if (!c) return;
    if (bgmGain) bgmGain.gain.setTargetAtTime((enabled && !paused) ? volume : 0, c.currentTime, 0.06);
    if (game.gain) game.gain.gain.setTargetAtTime(gameTarget(), c.currentTime, 0.06);
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    try { if (root.localStorage) root.localStorage.setItem(KEY_ON, enabled ? '1' : '0'); } catch (e) {}
    applyBgmGain();
  }
  function isEnabled() { return enabled; }
  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    try { if (root.localStorage) root.localStorage.setItem(KEY_VOL, String(volume)); } catch (e) {}
    applyBgmGain();
  }
  function getVolume() { return volume; }
  function setPaused(flag) {
    paused = Boolean(flag);
    applyBgmGain();
  }

  // 僅在選單播放 Tanner Helland 原創曲 Daybreak（無縫 28 秒循環）
  function startMenuBgm() {
    if (!enabled || paused || bgmSrc) return;
    const c = getCtx();
    if (!c) return;
    loadTrack('menu_bgm').then((buf) => {
      if (!buf || bgmSrc || !enabled || paused) return;
      bgmGain = c.createGain();
      bgmGain.gain.value = volume;
      bgmSrc = c.createBufferSource();
      bgmSrc.buffer = buf;
      bgmSrc.loop = true;
      bgmSrc.connect(bgmGain);
      bgmGain.connect(c.destination);
      bgmSrc.start();
    });
  }

  function stopMenuBgm() {
    if (bgmSrc) {
      try { bgmSrc.stop(); } catch (e) {}
      bgmSrc = null;
    }
    bgmGain = null;
  }

  function playJingle(name, gainScale = 0.9) {
    if (!enabled || paused) return;
    const c = getCtx();
    if (!c) return;
    const buf = buffers.get(name);
    if (!buf) {
      loadTrack(name).then((b) => { if (b && enabled && !paused) playJingle(name, gainScale); });
      return;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = Math.max(0.05, volume * gainScale);
    src.connect(g);
    g.connect(c.destination);
    src.start();
  }

  function playInningInterlude() { playJingle('jingle_inning', 0.85); }
  function playHitFanfare() { playJingle('jingle_hit', 0.95); }
  function playRunFanfare() { playJingle('jingle_run', 1.0); }
  function playHomeRunFanfare() { playJingle('jingle_hr', 1.1); }
  function playEndFanfare() { playJingle('jingle_end', 1.05); }

  // 比賽配樂：兩首循環，攻守交換時交叉淡入淡出。duck(true) 時降低音量（投球那一刻讓擊球聲、接球聲清楚）
  const game = { name: '', src: null, gain: null, duck: 1 };
  const LEVEL = { bgm_cheer: 0.75, menu_bgm: 0.45 };
  function gameTarget() { return (enabled && !paused) ? volume * (LEVEL[game.name] || 0.5) * game.duck : 0; }
  function startGameBgm(kind) {
    const name = kind === 'cheer' ? 'bgm_cheer' : 'menu_bgm';
    const c = getCtx();
    if (!c || game.name === name) return;
    const old = game.src, oldGain = game.gain;
    game.name = name; game.src = null; game.gain = null;
    if (old && oldGain) {
      oldGain.gain.setTargetAtTime(0, c.currentTime, 0.4);
      setTimeout(() => { try { old.stop(); } catch (e) {} }, 2500);
    }
    loadTrack(name).then((buf) => {
      if (!buf || game.name !== name || game.src) return;
      const g = c.createGain();
      g.gain.value = 0;
      const src = c.createBufferSource();
      src.buffer = buf; src.loop = true;
      src.connect(g); g.connect(c.destination);
      src.start();
      game.src = src; game.gain = g;
      g.gain.setTargetAtTime(gameTarget(), c.currentTime, 0.5);
    });
  }
  function stopGameBgm() {
    const c = getCtx();
    if (game.src && game.gain && c) {
      const s = game.src; game.gain.gain.setTargetAtTime(0, c.currentTime, 0.3);
      setTimeout(() => { try { s.stop(); } catch (e) {} }, 1500);
    }
    game.name = ''; game.src = null; game.gain = null;
  }
  function duckGameBgm(on) {
    const d = on ? 0.45 : 1;
    if (game.duck === d) return;
    game.duck = d;
    const c = getCtx();
    if (c && game.gain) game.gain.gain.setTargetAtTime(gameTarget(), c.currentTime, on ? 0.08 : 0.6);
  }

  root.BBMusic = {
    preloadGameJingles,
    setEnabled, isEnabled,
    setVolume, getVolume,
    setPaused,
    startMenuBgm,
    stopMenuBgm,
    startGameBgm,
    stopGameBgm,
    duckGameBgm,
    playInningInterlude,
    playHitFanfare,
    playRunFanfare,
    playHomeRunFanfare,
    playEndFanfare
  };
})(typeof window !== 'undefined' ? window : globalThis);
