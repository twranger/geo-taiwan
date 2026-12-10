/* bb-sound.js — 原創 Web Audio API 棒球音效引擎（木棒擊球／擦棒／捕手手套啪聲／出手風聲／滑壘／動態觀眾底噪） */
(function (root) {
  'use strict';

  let ctx = null;
  let masterGain = null;
  let enabled = true;
  let volume = 0.8;
  let crowdNode = null;
  let crowdGain = null;
  let crowdFilter = null;
  let suspended = false;

  // 從 localStorage 讀取音效設定（包在 try/catch 避免隱私模式報錯）
  try {
    const sOn = root.localStorage && root.localStorage.getItem('bb_sfx_on');
    const sVol = root.localStorage && root.localStorage.getItem('bb_sfx_vol');
    if (sOn === '0' || sOn === 'false') enabled = false;
    if (sVol != null && !Number.isNaN(Number(sVol))) volume = Math.max(0, Math.min(1, Number(sVol)));
  } catch (_) {}

  function savePrefs() {
    try {
      if (root.localStorage) {
        root.localStorage.setItem('bb_sfx_on', enabled ? '1' : '0');
        root.localStorage.setItem('bb_sfx_vol', String(volume));
      }
    } catch (_) {}
  }

  // 僅在第一次使用者點擊（例如「開始比賽」）時建立 AudioContext
  function unlock() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = enabled && !suspended ? volume : 0;
      masterGain.connect(ctx.destination);
    }
    if (ctx && ctx.state === 'suspended' && !suspended) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getCtx() {
    return (enabled && !suspended && ctx && masterGain) ? ctx : null;
  }

  function applyGain() {
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(enabled && !suspended ? volume : 0, ctx.currentTime, 0.02);
    }
  }

  function setEnabled(on) { enabled = Boolean(on); savePrefs(); applyGain(); }
  function isEnabled() { return enabled; }
  function setVolume(v) { volume = Math.max(0, Math.min(1, Number(v) || 0)); savePrefs(); applyGain(); }
  function getVolume() { return volume; }
  function setPaused(p) {
    suspended = Boolean(p);
    applyGain();
    if (ctx) {
      if (suspended && ctx.state === 'running') ctx.suspend().catch(() => {});
      else if (!suspended && ctx.state === 'suspended') ctx.resume().catch(() => {});
    }
  }

  function makeNoiseBuf(c, dur) {
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function tone(freq, dur, type, gainVal, delay = 0, endFreq = null) {
    const c = getCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, filterType, freq, q, gainVal, delay = 0, endFreq = null) {
    const c = getCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = makeNoiseBuf(c, dur);
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t0);
    if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    flt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(masterGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // 1. 投手出手風聲
  function playPitchWhoosh() {
    noiseBurst(0.18, 'bandpass', 1400, 2.2, 0.16, 0, 520);
  }

  // 2. 揮棒風聲
  function playSwing() {
    noiseBurst(0.16, 'bandpass', 950, 1.8, 0.22, 0, 320);
  }

  // 3. 木棒紮實擊球「喀！」（強打與一般安打）
  function playHit(isPower) {
    const boost = isPower ? 1.25 : 1.0;
    noiseBurst(0.09, 'bandpass', 1850, 2.5, 0.42 * boost);
    tone(320, 0.08, 'triangle', 0.32 * boost, 0, 110);
    tone(1120, 0.05, 'sine', 0.18 * boost, 0, 480);
    surgeCrowd(isPower ? 0.65 : 0.42, 1.8);
  }

  // 4. 擦棒界外「嗒」（清脆偏高、較短薄）
  function playFoul() {
    noiseBurst(0.05, 'highpass', 2400, 1.2, 0.24);
    tone(1450, 0.045, 'triangle', 0.16, 0, 720);
  }

  // 5. 捕手手套接球「啪！」
  function playMittPop() {
    noiseBurst(0.075, 'bandpass', 620, 1.4, 0.34);
    tone(145, 0.065, 'sine', 0.28, 0, 62);
  }

  // 6. 滑壘砂土聲
  function playSlide() {
    noiseBurst(0.38, 'bandpass', 1100, 0.9, 0.22, 0, 420);
  }

  // 7. 好球／壞球／三振／保送／全壘打／換局提示音
  function playStrike() {
    playMittPop();
    tone(523.25, 0.11, 'triangle', 0.14, 0.06);
  }
  function playBall() {
    playMittPop();
    tone(311.13, 0.13, 'sine', 0.12, 0.06);
  }
  function playWalk() {
    tone(440, 0.12, 'triangle', 0.16, 0);
    tone(554.37, 0.16, 'triangle', 0.16, 0.10);
  }
  function playStrikeout() {
    playMittPop();
    tone(392, 0.12, 'sawtooth', 0.12, 0.06);
    tone(293.66, 0.22, 'sawtooth', 0.14, 0.18);
    surgeCrowd(0.50, 1.6);
  }
  function playHomeRun() {
    playHit(true);
    surgeCrowd(0.95, 3.6);
  }
  function playInningChange() {
    tone(523.25, 0.14, 'triangle', 0.15, 0);
    tone(659.25, 0.14, 'triangle', 0.15, 0.12);
    tone(783.99, 0.24, 'triangle', 0.18, 0.24);
  }

  // 8. 動態球場觀眾底噪（比賽進行中維持柔和氛圍，安打／全壘打時歡呼放大）
  function startCrowdAmbience() {
    const c = getCtx();
    if (!c || crowdNode) return;
    const src = c.createBufferSource();
    src.buffer = makeNoiseBuf(c, 3.0);
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 620;
    flt.Q.value = 0.7;
    const g = c.createGain();
    g.gain.value = 0.045;
    src.connect(flt);
    flt.connect(g);
    g.connect(masterGain);
    src.start();
    crowdNode = src;
    crowdFilter = flt;
    crowdGain = g;
  }

  function stopCrowdAmbience() {
    if (crowdNode) {
      try { crowdNode.stop(); crowdNode.disconnect(); } catch (_) {}
      crowdNode = null; crowdFilter = null; crowdGain = null;
    }
  }

  function surgeCrowd(level, durSec = 2.0) {
    const c = getCtx();
    if (!c || !crowdGain || !crowdFilter) return;
    const now = c.currentTime;
    const targetG = 0.045 + Math.max(0, Math.min(1, level)) * 0.22;
    const targetF = 620 + Math.max(0, Math.min(1, level)) * 680;
    crowdGain.gain.cancelScheduledValues(now);
    crowdGain.gain.setTargetAtTime(targetG, now, 0.12);
    crowdGain.gain.setTargetAtTime(0.045, now + durSec * 0.55, 0.45);
    crowdFilter.frequency.cancelScheduledValues(now);
    crowdFilter.frequency.setTargetAtTime(targetF, now, 0.15);
    crowdFilter.frequency.setTargetAtTime(620, now + durSec * 0.55, 0.45);
  }

  root.BBSound = {
    unlock,
    getAudioContext: () => ctx,
    setEnabled, isEnabled,
    setVolume, getVolume,
    setPaused,
    playPitchWhoosh,
    playSwing,
    playHit,
    playFoul,
    playMittPop,
    playSlide,
    playStrike,
    playBall,
    playWalk,
    playStrikeout,
    playHomeRun,
    playInningChange,
    startCrowdAmbience,
    stopCrowdAmbience,
    surgeCrowd
  };
})(typeof window !== 'undefined' ? window : globalThis);
