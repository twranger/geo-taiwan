/* bb-music.js — 比賽配樂引擎（阿美族應援團 / 球場配樂 / 關鍵時刻熱血循環）與精彩時刻短樂句，含防中斷看門狗與自動恢復。 */
(function (root) {
  'use strict';

  const KEY_ON = 'amis_bb_music_on';
  const KEY_VOL = 'amis_bb_music_vol';
  let enabled = true;
  let volume = 0.42;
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
    if (root.BBSound && root.BBSound.getAudioContext) {
      let c = root.BBSound.getAudioContext();
      if (!c && root.BBSound.unlock) c = root.BBSound.unlock();
      return c;
    }
    return null;
  }

  function resumeCtx() {
    const c = getCtx();
    if (!c) return null;
    if ((c.state === 'suspended' || c.state === 'interrupted') && c.resume) {
      c.resume().catch(() => {});
    }
    return c;
  }

  function safeRamp(gainNode, target, timeConst, c) {
    if (!gainNode || !c) return;
    const now = c.currentTime;
    try {
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.setTargetAtTime(target, now, timeConst);
    } catch (e) {
      gainNode.gain.value = target;
    }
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
    ['jingle_hit', 'jingle_run', 'jingle_hr', 'jingle_inning', 'jingle_end', 'bgm_cheer', 'bgm_clutch', 'menu_bgm'].forEach(loadTrack);
  }

  // 比賽配樂：三首循環（應援團 / 球場 / 關鍵時刻），攻守與戰況切換時平滑淡入淡出
  const game = {
    wantedKind: '',
    name: '',
    src: null,
    gain: null,
    duck: 1,
    reqId: 0,
    loading: false,
    watchdogId: null
  };
  const LEVEL = { bgm_cheer: 0.78, bgm_clutch: 0.72, menu_bgm: 0.48 };
  function trackNameFor(kind) {
    if (kind === 'clutch') return 'bgm_clutch';
    if (kind === 'cheer') return 'bgm_cheer';
    return 'menu_bgm';
  }
  function gameTarget() {
    return (enabled && !paused) ? volume * (LEVEL[game.name] || 0.52) * game.duck : 0;
  }

  function applyBgmGain() {
    const c = resumeCtx();
    if (!c) return;
    if (bgmGain) safeRamp(bgmGain, (enabled && !paused) ? volume : 0, 0.06, c);
    if (game.gain) safeRamp(game.gain, gameTarget(), 0.06, c);
  }

  function ensureWatchdog() {
    if (game.watchdogId || typeof setInterval !== 'function') return;
    game.watchdogId = setInterval(() => {
      if (!game.wantedKind || !enabled || paused) return;
      const c = resumeCtx();
      if (!c) return;
      if (!game.src && !game.loading) {
        startGameBgm(game.wantedKind, true);
      } else if (game.gain && c.state === 'running') {
        const tgt = gameTarget();
        if (tgt > 0.01 && game.gain.gain.value < tgt * 0.15) {
          safeRamp(game.gain, tgt, 0.25, c);
        }
      }
    }, 4000);
  }

  function clearWatchdog() {
    if (game.watchdogId) {
      clearInterval(game.watchdogId);
      game.watchdogId = null;
    }
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    try { if (root.localStorage) root.localStorage.setItem(KEY_ON, enabled ? '1' : '0'); } catch (e) {}
    if (enabled && !paused) {
      resumeCtx();
      if (game.wantedKind && !game.src && !game.loading) startGameBgm(game.wantedKind, true);
    }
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
    if (!paused && enabled) {
      resumeCtx();
      if (game.wantedKind && !game.src && !game.loading) startGameBgm(game.wantedKind, true);
    }
    applyBgmGain();
  }

  function startMenuBgm() {
    if (!enabled || paused || bgmSrc) return;
    const c = resumeCtx();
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
      bgmSrc.onended = () => { if (bgmSrc) bgmSrc = null; };
      bgmSrc.start();
    });
  }

  function stopMenuBgm() {
    if (bgmSrc) {
      const s = bgmSrc;
      bgmSrc = null;
      s.onended = null;
      try { s.stop(); } catch (e) {}
    }
    bgmGain = null;
  }

  function playJingle(name, gainScale = 0.9) {
    if (!enabled || paused) return;
    const c = resumeCtx();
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

  function fadeOutOld(oldSrc, oldGain, c) {
    if (!oldSrc) return;
    oldSrc.onended = null;
    if (oldGain && c) {
      safeRamp(oldGain, 0, 0.35, c);
      setTimeout(() => { try { oldSrc.stop(); } catch (e) {} }, 1800);
    } else {
      try { oldSrc.stop(); } catch (e) {}
    }
  }

  function startGameBgm(kind, forceRestart) {
    const wanted = kind || 'stadium';
    const name = trackNameFor(wanted);
    game.wantedKind = wanted;
    ensureWatchdog();
    const c = resumeCtx();
    if (!c) return;
    // 只有當同一首且音源真的活著才跳過，避免載入失敗或中斷後永久靜音
    if (!forceRestart && game.name === name && game.src) {
      applyBgmGain();
      return;
    }
    const reqId = ++game.reqId;
    const oldSrc = game.src;
    const oldGain = game.gain;
    game.name = name;
    game.src = null;
    game.gain = null;
    game.loading = true;
    fadeOutOld(oldSrc, oldGain, c);

    loadTrack(name).then((buf) => {
      if (reqId !== game.reqId || game.name !== name) return;
      game.loading = false;
      if (!buf) {
        // 若新曲失敗，回退到 menu_bgm 確保不靜音
        if (name !== 'menu_bgm' && buffers.has('menu_bgm')) {
          game.name = 'menu_bgm';
          buf = buffers.get('menu_bgm');
        } else {
          return;
        }
      }
      const curCtx = resumeCtx();
      if (!curCtx || reqId !== game.reqId) return;
      const g = curCtx.createGain();
      g.gain.value = 0;
      const src = curCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(g);
      g.connect(curCtx.destination);
      src.onended = () => {
        if (game.src === src) {
          game.src = null;
          game.gain = null;
          if (game.wantedKind && enabled && !paused) {
            setTimeout(() => {
              if (game.wantedKind && !game.src && !game.loading && enabled && !paused) {
                startGameBgm(game.wantedKind, true);
              }
            }, 400);
          }
        }
      };
      src.start();
      game.src = src;
      game.gain = g;
      safeRamp(g, gameTarget(), 0.45, curCtx);
    });
  }

  function stopGameBgm() {
    const c = getCtx();
    game.reqId += 1;
    game.wantedKind = '';
    game.loading = false;
    clearWatchdog();
    const oldSrc = game.src;
    const oldGain = game.gain;
    game.name = '';
    game.src = null;
    game.gain = null;
    fadeOutOld(oldSrc, oldGain, c);
  }

  function duckGameBgm(on) {
    const d = on ? 0.48 : 1;
    if (game.duck === d) return;
    game.duck = d;
    const c = getCtx();
    if (c && game.gain) safeRamp(game.gain, gameTarget(), on ? 0.08 : 0.55, c);
  }

  function ensurePlaying() {
    if (!enabled || paused) return;
    resumeCtx();
    if (game.wantedKind && !game.src && !game.loading) {
      startGameBgm(game.wantedKind, true);
    } else {
      applyBgmGain();
    }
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
    ensurePlaying,
    playInningInterlude,
    playHitFanfare,
    playRunFanfare,
    playHomeRunFanfare,
    playEndFanfare
  };
})(typeof window !== 'undefined' ? window : globalThis);
