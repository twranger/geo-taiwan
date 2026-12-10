/* bb-music.js — 選單原創配樂（Tanner Helland）與精彩時刻真實短樂句（Kenney Music Jingles） */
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
    if (!c || !bgmGain) return;
    bgmGain.gain.setTargetAtTime((enabled && !paused) ? volume : 0, c.currentTime, 0.06);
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

  root.BBMusic = {
    preloadGameJingles,
    setEnabled, isEnabled,
    setVolume, getVolume,
    setPaused,
    startMenuBgm,
    stopMenuBgm,
    playInningInterlude,
    playHitFanfare,
    playRunFanfare,
    playHomeRunFanfare,
    playEndFanfare
  };
})(typeof window !== 'undefined' ? window : globalThis);
