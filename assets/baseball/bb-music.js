/* bb-music.js — 原創五聲音階配樂與鼓號樂（Web Audio API 即時合成，無任何外部音檔或既有歌曲） */
(function (root) {
  'use strict';

  let enabled = true;
  let volume = 0.40; // 預設開、音量 40%
  let paused = false;
  let menuTimer = null;
  let menuStep = 0;
  let musicGain = null;

  try {
    const mOn = root.localStorage && root.localStorage.getItem('bb_bgm_on');
    const mVol = root.localStorage && root.localStorage.getItem('bb_bgm_vol');
    if (mOn === '0' || mOn === 'false') enabled = false;
    if (mVol != null && !Number.isNaN(Number(mVol))) volume = Math.max(0, Math.min(1, Number(mVol)));
  } catch (_) {}

  function savePrefs() {
    try {
      if (root.localStorage) {
        root.localStorage.setItem('bb_bgm_on', enabled ? '1' : '0');
        root.localStorage.setItem('bb_bgm_vol', String(volume));
      }
    } catch (_) {}
  }

  function ensureGain() {
    const Sound = root.BBSound;
    const c = Sound && Sound.getAudioContext ? Sound.getAudioContext() : null;
    if (!c) return null;
    if (!musicGain || musicGain.context !== c) {
      musicGain = c.createGain();
      musicGain.gain.value = enabled && !paused ? volume : 0;
      musicGain.connect(c.destination);
    }
    return { c, g: musicGain };
  }

  function applyGain() {
    if (musicGain && musicGain.context) {
      musicGain.gain.setTargetAtTime(enabled && !paused ? volume : 0, musicGain.context.currentTime, 0.03);
    }
  }

  function setEnabled(on) { enabled = Boolean(on); savePrefs(); applyGain(); if (!enabled) stopMenuBgm(); }
  function isEnabled() { return enabled; }
  function setVolume(v) { volume = Math.max(0, Math.min(1, Number(v) || 0)); savePrefs(); applyGain(); }
  function getVolume() { return volume; }
  function setPaused(p) { paused = Boolean(p); applyGain(); }

  function playNote(freq, startOffset, dur, type, amp) {
    if (!enabled || paused || !freq) return;
    const env = ensureGain();
    if (!env) return;
    const { c, g } = env;
    const t0 = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const ng = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(amp, t0 + 0.018);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(ng);
    ng.connect(g);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  // 原創五聲音階音高表（C 大調五聲音階：C D E G A，純原創輕快節奏）
  const N = {
    C3: 130.81, G3: 196.00, A3: 220.00,
    C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.00, A4: 440.00,
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.00, C6: 1046.50
  };

  // 1. 選單輕快原創五聲音階迴圈（16 拍循環，BPM 126）
  const MENU_MELODY = [
    N.C5, 0, N.E5, N.G5,  N.A5, 0, N.G5, N.E5,
    N.D5, 0, N.E5, N.G5,  N.E5, 0, N.D5, 0,
    N.C5, 0, N.D5, N.E5,  N.G5, 0, N.A5, N.G5,
    N.E5, N.D5, N.C5, 0,  N.G4, 0, N.C5, 0
  ];
  const MENU_BASS = [
    N.C3, 0, N.G3, 0,  N.A3, 0, N.G3, 0,
    N.G3, 0, N.C3, 0,  N.G3, 0, N.G3, 0,
    N.C3, 0, N.G3, 0,  N.A3, 0, N.E4, 0,
    N.G3, 0, N.G3, 0,  N.C3, 0, N.C3, 0
  ];

  function startMenuBgm() {
    if (!enabled || menuTimer) return;
    const stepMs = 238; // ~126 BPM 八分音符
    menuStep = 0;
    menuTimer = root.setInterval(() => {
      if (!enabled || paused) return;
      const idx = menuStep % MENU_MELODY.length;
      if (MENU_MELODY[idx]) playNote(MENU_MELODY[idx], 0, 0.21, 'triangle', 0.22);
      if (MENU_BASS[idx]) playNote(MENU_BASS[idx], 0, 0.28, 'sine', 0.20);
      menuStep++;
    }, stepMs);
  }

  function stopMenuBgm() {
    if (menuTimer) {
      root.clearInterval(menuTimer);
      menuTimer = null;
    }
  }

  // 2. 換局 4 小節原創過門（約 3.2 秒，輕快明亮）
  function playInningInterlude() {
    if (!enabled || paused) return;
    const seq = [
      [N.C5, 0.00, 0.18], [N.D5, 0.20, 0.18], [N.E5, 0.40, 0.18], [N.G5, 0.60, 0.28],
      [N.A5, 0.95, 0.18], [N.G5, 1.15, 0.18], [N.E5, 1.35, 0.30],
      [N.D5, 1.72, 0.18], [N.E5, 1.92, 0.18], [N.G5, 2.12, 0.18], [N.A5, 2.32, 0.24],
      [N.G5, 2.60, 0.18], [N.C6, 2.82, 0.42]
    ];
    seq.forEach(([f, t, d]) => {
      playNote(f, t, d, 'triangle', 0.26);
      playNote(f * 0.5, t, d, 'sine', 0.14);
    });
  }

  // 3. 安打短鼓號樂（約 0.9 秒）
  function playHitFanfare() {
    if (!enabled || paused) return;
    [[N.C5, 0, 0.14], [N.E5, 0.15, 0.14], [N.G5, 0.30, 0.14], [N.C6, 0.46, 0.36]].forEach(([f, t, d]) => {
      playNote(f, t, d, 'sawtooth', 0.14);
      playNote(f, t, d, 'triangle', 0.20);
    });
  }

  // 4. 得分短鼓號樂（約 1.3 秒）
  function playRunFanfare() {
    if (!enabled || paused) return;
    [[N.G4, 0, 0.12], [N.C5, 0.14, 0.14], [N.E5, 0.30, 0.14], [N.G5, 0.46, 0.16], [N.A5, 0.64, 0.16], [N.C6, 0.82, 0.44]].forEach(([f, t, d]) => {
      playNote(f, t, d, 'sawtooth', 0.15);
      playNote(f * 0.5, t, d, 'triangle', 0.16);
    });
  }

  // 5. 全壘打盛大鼓號樂（約 2.1 秒）
  function playHomeRunFanfare() {
    if (!enabled || paused) return;
    const notes = [
      [N.C5, 0.00, 0.15], [N.C5, 0.16, 0.12], [N.G5, 0.30, 0.22],
      [N.E5, 0.56, 0.16], [N.G5, 0.74, 0.16], [N.A5, 0.92, 0.24],
      [N.G5, 1.20, 0.16], [N.C6, 1.38, 0.65]
    ];
    notes.forEach(([f, t, d]) => {
      playNote(f, t, d, 'sawtooth', 0.17);
      playNote(f * 0.5, t, d, 'triangle', 0.18);
    });
  }

  root.BBMusic = {
    setEnabled, isEnabled,
    setVolume, getVolume,
    setPaused,
    startMenuBgm,
    stopMenuBgm,
    playInningInterlude,
    playHitFanfare,
    playRunFanfare,
    playHomeRunFanfare
  };
})(typeof window !== 'undefined' ? window : globalThis);
