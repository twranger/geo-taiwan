/* bb-sound.js — Web Audio API 程式合成音效（預設關閉，無外部音檔） */
(function (root) {
  'use strict';

  let ctx = null;
  let enabled = false;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    if (!enabled && ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    } else if (enabled) {
      ensureContext();
    }
  }

  function isEnabled() {
    return enabled;
  }

  function playTone(freq, duration, type, gainVal, endFreq) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal || 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playNoise(duration, filterFreq, gainVal) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * duration));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq || 1200, now);
    flt.Q.setValueAtTime(1.2, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(gainVal || 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  const BBSound = {
    setEnabled,
    isEnabled,
    pitch() {
      playTone(320, 0.08, 'triangle', 0.08, 190);
    },
    mitt() {
      playNoise(0.07, 650, 0.2);
      playTone(130, 0.07, 'sine', 0.14, 70);
    },
    swingMiss() {
      playNoise(0.11, 900, 0.12);
    },
    batHit(strong) {
      playNoise(strong ? 0.14 : 0.09, strong ? 1900 : 1400, strong ? 0.32 : 0.22);
      playTone(strong ? 520 : 380, strong ? 0.12 : 0.08, 'triangle', 0.18, 180);
    },
    foul() {
      playNoise(0.06, 2200, 0.15);
      playTone(460, 0.06, 'square', 0.07, 290);
    },
    strike() {
      playTone(440, 0.1, 'sine', 0.1, 360);
    },
    ball() {
      playTone(260, 0.09, 'sine', 0.08, 240);
    },
    out() {
      playTone(300, 0.14, 'triangle', 0.12, 180);
    },
    run() {
      playTone(523, 0.12, 'triangle', 0.12, 659);
      setTimeout(() => playTone(659, 0.18, 'triangle', 0.12, 784), 95);
    },
    homerun() {
      playNoise(0.18, 2100, 0.35);
      playTone(523, 0.14, 'triangle', 0.15);
      setTimeout(() => playTone(659, 0.14, 'triangle', 0.15), 110);
      setTimeout(() => playTone(784, 0.28, 'triangle', 0.16), 220);
    },
    uiClick() {
      playTone(480, 0.04, 'sine', 0.06, 540);
    },
    playSwing() { this.swingMiss(); },
    playHit() { this.batHit(true); },
    playHomeRun() { this.homerun(); },
    playStrike() { this.strike(); },
    playBall() { this.ball(); },
    playStrikeout() { this.out(); },
    playWalk() { this.run(); }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BBSound;
  } else {
    root.BBSound = BBSound;
  }
})(typeof window !== 'undefined' ? window : globalThis);
