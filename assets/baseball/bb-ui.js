/* bb-ui.js — 遊戲主迴圈、打擊手感、投球準度條、重播／圖鑑／紀錄整合與零閒置耗電管理 */
(function (root) {
  'use strict';
  const Data = root.BBData, Phys = root.BBPhysics, Engine = root.BBEngine, Cpu = root.BBCpu;
  const Sound = root.BBSound, Music = root.BBMusic, Fielding = root.BBFielding;
  const RenderPitch = root.BBRenderPitch, RenderField = root.BBRenderField, Hud = root.BBRenderHud;
  const PitchGuide = root.BBPitchGuide, Replay = root.BBReplay, Log = root.BBLog;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let db = null, game = null, rafId = null, lastFrameTs = 0, lastDt = 0.016;
  let director3D = null, director3DLoading = null, webglFailed = false;

  function updateStageScale() {
    const vw = root.innerWidth || 1366, vh = root.innerHeight || 768;
    document.documentElement.style.setProperty('--bb-stage-scale', String(Math.min(vw / 1600, vh / 900)));
    const gnav = $('gnav');
    const navH = (gnav && gnav.offsetHeight > 0 && !document.body.classList.contains('bb-playing-mode')) ? gnav.offsetHeight : 0;
    document.body.classList.toggle('bb-no-nav', navH === 0);
  }
  // 3D 畫面裡發生的事（球進手套）→ 在那一刻放音效，聲音才會跟畫面同步
  function on3DEvent(ev) {
    if (!Sound) return;
    if (ev === 'fieldGrounder' || ev === 'catchFly') Sound.playGloveCatch();
    else if (ev === 'catchFirstOut' || ev === 'catchFirstSafe') Sound.playMittPop(false);
  }
  async function ensure3DDirector() {
    if (director3D || webglFailed) return director3D;
    if (director3DLoading) return director3DLoading;
    const c3d = $('bb3dCanvas');
    if (!c3d) { webglFailed = true; return null; }
    director3DLoading = (async () => {
      const ov = $('bbLoadOverlay'), lt = $('bbLoadText'), lf = $('bbLoadFill');
      const setProg = (s, t, msg) => {
        if (ov) ov.hidden = false;
        if (lt) lt.textContent = msg || `載入球員模型 ${s}/${t}`;
        if (lf) lf.style.width = `${Math.round((s / Math.max(1, t)) * 100)}%`;
      };
      try {
        setProg(0, 5, '載入 3D 球場引擎…');
        let factory = root.__BB3D_FACTORY__;
        if (!factory) { const mod = await import('./bb3d-director.js'); factory = mod.createBB3DDirector; }
        const inst = factory ? factory(c3d, { onEvent: on3DEvent }) : null;
        if (!inst) { webglFailed = true; if (ov) ov.hidden = true; return null; }
        inst.setReducedMotion(reducedMotion);
        if (inst.loadModels) {
          const res = await inst.loadModels((s, t, label) => setProg(s, t, label));
          if (!res.ok && $('bbChyron')) Hud.renderChyron($('bbChyron'), '提示', '3D 人物模型載入失敗，已自動退回程式球員', '', 'out');
        }
        director3D = inst;
        if (ov) ov.hidden = true;
        return inst;
      } catch (err) { console.warn("[BB3D] 3D 畫面啟動失敗，改用平面畫面：", err); webglFailed = true; if (ov) ov.hidden = true; return null; }
    })();
    return director3DLoading;
  }

  const cfg = {
    oppKey: 'p12', innings: 1, pitchSpeed: 0.7, mode: '1p', difficulty: 'normal',
    cpuSpeed: 1, fieldingMode: 'manual', timingRing: true,
    replayMode: Replay ? Replay.getMode() : 'highlights'
  };
  const st = {
    phase: 'menu', paused: false, showZoneGrid: false, batterExpanded: false, ignorePortrait: false,
    controlRole: 'bat', cursorX: 0, cursorY: 0, targetCursorX: 0, targetCursorY: 0, aimX: 0, aimY: 0,
    selectedPitchIdx: 0, swingMode: 'normal', stealQueued: false,
    pitchMeterActive: false, pitchMeterPos: 0.5, pitchMeterDir: 1, pitchMeterHoldMs: 0,
    windupT: 0, pitchFlightT: -1, swingAnimT: 0, swingTriggered: false, waitingImpact: false,
    pendingSwingInput: null, activePitch: null, activePitchChoice: null, activePitcher: null,
    fieldAnim: null, fieldingSession: null, fieldTutorialShown: false, joyVec: { x: 0, z: 0 },
    betweenTimer: 0, introTimer: 0, shakeT: 0, impactFlash: null, swingFeedback: null,
    earlyHint: null, earlyHintShownThisPA: false, lastPaKey: '',
    showTimingRing: true, easyHintDot: false, difficulty: 'normal',
    replayPendingAfter: null, keysDown: new Set(), reducedMotion
  };
  // 測試用：網址加 ?debug 才露出狀態
  if (typeof location !== "undefined" && /[?&]debug/.test(location.search)) { root.__bbSt = st; root.__bbGame = () => game; }
  // 新的結果字幕出現時，重新計算 4 秒
  if (Hud && Hud.renderChyron) { const rc = Hud.renderChyron; Hud.renderChyron = (...a) => { st.chyronAge = 0; return rc(...a); }; }
  const OPP_ORDER = ['p12', 'cpbl_champ', 'asia_stars', 'all_taiwan'];
  const OPP_COLORS = { p12: '#0c4ea2', cpbl_champ: '#d4a300', asia_stars: '#a81d25', all_taiwan: '#166652' };

  function getControlRole() {
    if (!game || cfg.mode === 'cpu') return 'watch';
    if (cfg.mode === '2p') return 'bat';
    return game.half === 'bottom' ? 'bat' : 'pitch';
  }
  function setBodyInGame(inGame) {
    const showStage = inGame || st.phase === 'end';
    document.body.classList.toggle('bb-playing-mode', showStage);
    $('bbMenuScreen').hidden = showStage;
    $('bbGameViewport').hidden = !showStage;
    $('bbEndScreen').hidden = st.phase !== 'end';
    if ($('bbStage')) $('bbStage').classList.toggle('is-end', st.phase === 'end');
    updateStageScale(); checkPortraitPrompt();
  }
  function checkPortraitPrompt() {
    const tip = $('bbPortraitTip');
    if (!tip) return;
    tip.hidden = !(!st.ignorePortrait && st.phase !== 'menu' && st.phase !== 'end' && root.innerWidth < 760 && root.innerHeight > root.innerWidth);
  }
  function syncAudioUi() {
    if (Sound && $('bbSoundBtn')) {
      const on = Sound.isEnabled();
      $('bbSoundBtn').setAttribute('aria-pressed', String(on));
      if ($('bbSfxVol')) $('bbSfxVol').value = String(Math.round(Sound.getVolume() * 100));
    }
    if (Music && $('bbMusicBtn')) {
      const on = Music.isEnabled();
      $('bbMusicBtn').setAttribute('aria-pressed', String(on));
      if ($('bbMusicVol')) $('bbMusicVol').value = String(Math.round(Music.getVolume() * 100));
    }
  }
  function syncTimingAndReplayUi() {
    const tTxt = `時機圈：${cfg.timingRing ? '開' : '關'}`;
    if ($('bbMenuTimingBtn')) { $('bbMenuTimingBtn').textContent = tTxt; $('bbMenuTimingBtn').setAttribute('aria-pressed', String(cfg.timingRing)); }
    if ($('bbPauseTimingBtn')) $('bbPauseTimingBtn').textContent = tTxt;
    document.querySelectorAll('[data-replay-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.replayMode === cfg.replayMode));
    if ($('bbPauseReplayBtn')) $('bbPauseReplayBtn').disabled = !(Replay && Replay.hasReplay());
  }

  const CHECK_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function renderMenu() {
    const amis = Data.loadSavedAmisLineup(db);
    if ($('bbSavedNote')) $('bbSavedNote').textContent = amis.usedSavedLineup ? '（用你在夢幻隊頁存的名單）' : '（預設名單）';
    $('bbOppGrid').innerHTML = OPP_ORDER.map((key) => {
      const meta = db.opponents[key], stars = Data.getTeamStars(db, key).join('、'), on = cfg.oppKey === key;
      return `<button type="button" class="bb-opp-card ${on ? 'is-selected' : ''}" data-opp="${key}" role="radio" aria-checked="${on}"><span class="bb-opp-dot" style="background:${OPP_COLORS[key]}" aria-hidden="true"></span><span class="bb-opp-name">${meta.title}</span><span class="bb-opp-check">${CHECK_SVG}已選</span><span class="bb-opp-stars">${stars}</span></button>`;
    }).join('');
    $('bbLineupPreview').innerHTML = `<li><b>投</b>${amis.pitchers[0].name}</li>` + amis.lineup.map((sl, i) => `<li><b>${i + 1}</b>${sl.player.name}</li>`).join('');
    syncMenuControls();
  }
  function syncMenuControls() {
    document.querySelectorAll('.bb-seg-row').forEach((row) => {
      const g = row.dataset.group;
      const cur = g === 'fieldingMode' && cfg.mode === 'cpu' ? 'auto' : String(cfg[g]);
      row.querySelectorAll('.bb-seg').forEach((b) => {
        const on = String(Number.isNaN(Number(b.dataset.val)) ? b.dataset.val : Number(b.dataset.val)) === cur;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    });
    const watch = cfg.mode === 'cpu';
    document.querySelectorAll('[data-group="fieldingMode"] .bb-seg').forEach((b) => { b.disabled = watch; });
    const btn = $('bbStartBtn');
    if (btn && db && db.opponents[cfg.oppKey]) {
      btn.innerHTML = `開始比賽<small>阿美族夢幻隊 vs ${db.opponents[cfg.oppKey].shortName}${watch ? '（看電腦打）' : ''}</small>`;
    }
    syncTimingAndReplayUi();
  }

  function startMatch() {
    if (Sound) { Sound.unlock(); Sound.preloadGameAudio(); Sound.startCrowdAmbience(); }
    if (Music) { Music.stopMenuBgm(); Music.preloadGameJingles(); }
    if (Log) Log.clearLog();
    ensure3DDirector().then((d3) => { if (d3 && game) draw(performance.now()); });
    const amisTeam = Data.loadSavedAmisLineup(db);
    const oppTeam = Data.buildOpponentTeam(db, cfg.oppKey, amisTeam);
    game = Engine.createGame({ awayTeam: oppTeam, homeTeam: amisTeam, innings: cfg.innings, seed: Date.now() & 0x7fffffff });
    game.teams.away.substitutions = oppTeam.substitutions || [];
    game.teams.home.substitutions = [];
    Object.assign(st, {
      phase: 'intro', paused: false, batterExpanded: false, swingMode: 'normal', stealQueued: false,
      selectedPitchIdx: 0, cursorX: 0, cursorY: 0, targetCursorX: 0, targetCursorY: 0, aimX: 0, aimY: 0,
      pitchMeterActive: false, pitchMeterPos: 0.5, activePitch: null, fieldAnim: null, introTimer: 3.2,
      controlRole: getControlRole(), earlyHint: null, earlyHintShownThisPA: false, lastPaKey: '',
      showTimingRing: cfg.timingRing, easyHintDot: cfg.difficulty === 'easy', difficulty: cfg.difficulty,
      lastIntroBatter: '', batterIntroT: 0, transT: 0, transDone: null, chyronAge: 0
    });
    hideBanner();
    $('bbCpuBar').hidden = cfg.mode !== 'cpu';
    ['bbPauseOverlay', 'bbHandoffOverlay', 'bbBullpenOverlay', 'bbReplayBtn'].forEach((id) => { if ($(id)) $(id).hidden = true; });
    if ($('bbChyron')) $('bbChyron').classList.remove('is-show');
    setBodyInGame(true);
    Hud.renderIntroOverlay($('bbIntroOverlay'), game);
    $('bbIntroOverlay').hidden = false;
    if ($('bbSkipIntroBtn')) $('bbSkipIntroBtn').onclick = skipIntro;
    syncAudioUi(); syncHud(); startLoop();
  }
  function skipIntro() {
    if (st.phase !== 'intro') return;
    $('bbIntroOverlay').hidden = true;
    enterReadyState();
  }
  function enterReadyState() {
    if (!game || game.finished) { finishMatch(); return; }
    st.phase = 'ready';
    st.controlRole = getControlRole();
    st.windupT = 0; st.pitchFlightT = -1;
    // 不立即截斷正在播放中的 0.36s 揮棒收尾動作
    if (st.swingAnimT >= 1) st.swingAnimT = 0;
    st.swingTriggered = false; st.waitingImpact = false; st.pendingSwingInput = null;
    st.activePitch = null; st.fieldAnim = null; st.fieldingSession = null;
    st.joyVec.x = 0; st.joyVec.z = 0; st.pitchMeterActive = false; st.pitchMeterPos = 0.5; st.stealQueued = false;
    st.showTimingRing = cfg.timingRing; st.easyHintDot = cfg.difficulty === 'easy'; st.difficulty = cfg.difficulty;
    // 比賽配樂：阿美族進攻放應援團，對手進攻放球場音樂
    if (Music && Music.startGameBgm) Music.startGameBgm(Engine.getOffenseKey(game) === 'home' ? 'cheer' : 'stadium');
    const bat = Engine.getCurrentBatter(game);
    const paKey = `${game.inning}_${game.half}_${bat ? bat.player.id : ''}_${game.outs}`;
    if (paKey !== st.lastPaKey) { st.lastPaKey = paKey; st.earlyHintShownThisPA = false; }
    const batId = bat ? `${game.inning}_${game.half}_${bat.player.id}` : '';
    if (batId && batId !== st.lastIntroBatter) { st.lastIntroBatter = batId; startBatterIntro(); }
    const pitcher = Engine.getCurrentPitcher(game);
    st.activePitcher = pitcher;
    const pList = Phys.getPitchList(pitcher);
    if (st.selectedPitchIdx >= pList.length) st.selectedPitchIdx = 0;
    st.activePitchChoice = pList[st.selectedPitchIdx] || pList[0];
    syncHud();
    if (st.controlRole !== 'pitch') {
      st.betweenTimer = (cfg.mode === 'cpu' ? (0.45 / cfg.cpuSpeed) : 0.60) + (st.batterIntroT > 0 ? st.batterIntroT : 0);
      st.phase = 'between';
    }
  }
  function syncHud() {
    if (!game) return;
    if (Sound && Sound.updateCrowdSituation) Sound.updateCrowdSituation(game);
    Hud.renderScoreboard($('bbScoreboard'), game);
    Hud.renderBatterCard($('bbBatterCard'), game, st.batterExpanded);
    const pitcher = Engine.getCurrentPitcher(game);
    st.activePitcher = pitcher;
    const pList = Phys.getPitchList(pitcher);
    const sel = pList[st.selectedPitchIdx] || pList[0];
    st.activePitchChoice = sel;
    Hud.renderPitcherCard($('bbPitcherCard'), game, sel ? sel.name : '直球', st.controlRole === 'pitch');
    $('bbBatActions').hidden = st.controlRole !== 'bat';
    $('bbPitchActions').hidden = st.controlRole !== 'pitch';
    $('bbPowerBtn').setAttribute('aria-pressed', String(st.swingMode === 'power'));
    $('bbBuntBtn').setAttribute('aria-pressed', String(st.swingMode === 'bunt'));
    $('bbStealBtn').disabled = !Boolean(game.bases[0] || game.bases[1]);
    syncFieldingPads(); syncTimingAndReplayUi();
  }
  function syncFieldingPads() {
    const sess = st.phase === 'fielding' ? st.fieldingSession : null;
    const isDef = Boolean(sess && sess.isPlayerDefense), isOff = Boolean(sess && sess.isPlayerOffense);
    if ($('bbFieldPad')) $('bbFieldPad').hidden = !isDef;
    if ($('bbThrowPad')) $('bbThrowPad').hidden = !isDef;
    if ($('bbRunnerPad')) $('bbRunnerPad').hidden = !isOff;
    if ($('bbFieldTutorial')) $('bbFieldTutorial').hidden = !(isDef && !st.fieldTutorialShown && !sess.caughtOnce);
    ['bbActionCluster', 'bbBatterCard', 'bbPitcherCard'].forEach((id) => { if ($(id)) $(id).hidden = isDef || isOff; });
    if ($('bbThrowFill') && isDef) $('bbThrowFill').style.width = `${Math.round(Math.min(1, (sess.input.chargeTime || 0) / 0.85) * 100)}%`;
  }

  function launchPitch(pitchChoice, aimX, aimY, meterAccuracyBonus) {
    if (!game || game.finished) return;
    Cpu.maybeChangePitcher(game, Engine);
    const pitcher = Engine.getCurrentPitcher(game);
    const batter = Engine.getCurrentBatter(game).player;
    let finalAimX = aimX, finalAimY = aimY;
    if (typeof meterAccuracyBonus === 'number') {
      const err = meterAccuracyBonus * 0.42;
      finalAimX = Phys.clamp(aimX + Phys.randNormal(game.rng) * err, -1.6, 1.6);
      finalAimY = Phys.clamp(aimY + Phys.randNormal(game.rng) * err, -1.6, 1.6);
    }
    const pitch = Phys.computePitch(pitcher, Object.assign({}, pitchChoice, { batterBats: batter.bats }), finalAimX, finalAimY, Engine.getPitcherStaminaRatio(game), game.rng);
    st.activePitch = pitch; st.activePitchChoice = pitchChoice; st.activePitcher = pitcher;
    st.windupT = 0.001; st.pitchFlightT = -1; st.swingAnimT = 0; st.swingTriggered = false; st.waitingImpact = false;
    st.pendingSwingInput = null; st.phase = 'windup';
    if (Replay) {
      Replay.startPitch({
        pitchName: pitch.name, speedKmh: pitch.speedKmh, startX: pitch.startX, startY: pitch.startY,
        endX: pitch.endX, endY: pitch.endY, breakX: pitch.breakX, breakY: pitch.breakY,
        batterName: batter.name, pitcherName: pitcher.name
      });
    }
    if (st.controlRole !== 'bat') {
      const plan = Cpu.chooseSwing(game, pitch, cfg.difficulty);
      plan.precomputedPitch = pitch;
      st.pendingSwingInput = plan;
    }
  }

  function triggerPlayerSwing() {
    if (st.controlRole !== 'bat' || (Replay && Replay.isPlaying())) return;
    // 隨時可揮棒：球未出手前為練習揮棒（不判好球，每打席最多提示一次）
    if (st.phase === 'ready' || st.phase === 'between' || st.phase === 'windup') {
      if (st.swingAnimT === 0 || st.swingAnimT >= 0.85) {
        st.swingAnimT = 0.001;
        if (Sound) Sound.playSwing();
      }
      if (!st.earlyHintShownThisPA) {
        st.earlyHintShownThisPA = true;
        st.earlyHint = { text: '還沒投喔，等球出手再揮', t: 1.5 };
      }
      return;
    }
    if (st.phase !== 'flight' || st.swingTriggered || !st.activePitch) return;
    st.swingTriggered = true;
    st.swingAnimT = 0.001;
    const idealT = 0.88;
    let timingError = Phys.clamp((st.pitchFlightT - idealT) * 2.2, -1, 1);
    let effX = st.cursorX, effY = st.cursorY;
    // 簡單難度：1.6 倍擊球判定寬容度（不修改 bb-physics.js）
    if (cfg.difficulty === 'easy') {
      const w = 2.2;
      effX = st.activePitch.endX + (st.cursorX - st.activePitch.endX) / w;
      effY = st.activePitch.endY + (st.cursorY - st.activePitch.endY) / w;
      timingError /= w;
    }
    st.pendingSwingInput = {
      swung: true, cursorX: effX, cursorY: effY, rawCursorX: st.cursorX, rawCursorY: st.cursorY,
      timingError, mode: st.swingMode, steal: st.stealQueued, precomputedPitch: st.activePitch
    };
    if (Sound) Sound.playSwing();
  }

  function makeSwingFeedback(swingInput, pitch, swingRes) {
    if (!swingInput || !swingInput.swung || !pitch) return null;
    const te = swingInput.timingError || 0;
    const timing = te < -0.22 ? '太早' : te > 0.22 ? '太晚' : '剛好！';
    const cy = swingInput.rawCursorY != null ? swingInput.rawCursorY : swingInput.cursorY;
    const dy = cy - pitch.endY;
    const contact = (swingRes && swingRes.outcome === 'whiff') ? '揮空' : (dy > 0.24 ? '偏上' : dy < -0.24 ? '偏下' : '打到中心');
    const good = timing === '剛好！' && contact === '打到中心';
    const color = good ? '#ffd84d' : (swingRes && swingRes.outcome === 'whiff') ? '#94a3b8' : '#7dd3fc';
    return { x: swingInput.rawCursorX != null ? swingInput.rawCursorX : swingInput.cursorX, y: cy, timing, contact, color, t: 0.001 };
  }

  function startReplayPlayback(onDone) {
    if (!Replay || !Replay.hasReplay()) { if (onDone) onDone(); return; }
    st.replayPendingAfter = onDone || null;
    Replay.startPlayback(0, () => {
      if (director3D && director3D.endReplay) director3D.endReplay();
      if ($('bbStage')) $('bbStage').dataset.phase = st.phase || 'ready';
      const cv = $('bbCanvas');
      if (cv) { const c2 = cv.getContext('2d'); if (c2) c2.clearRect(0, 0, cv.width, cv.height); }
      const cb = st.replayPendingAfter;
      st.replayPendingAfter = null;
      if (cb) cb();
    });
    if ($('bbReplayBtn')) $('bbReplayBtn').hidden = true;
  }

  function settleCurrentPitch() {
    const preSnap = Fielding ? Fielding.capturePrePitchSnapshot(game) : null;
    const prevBases = game.bases.slice(), prevHalf = game.half, prevInning = game.inning;
    const batterName = Engine.getCurrentBatter(game).player.name;
    const swingInput = st.pendingSwingInput || { swung: false, steal: st.stealQueued, precomputedPitch: st.activePitch };
    const res = Engine.resolvePitch(game, st.activePitchChoice, st.activePitch.aimX, st.activePitch.aimY, swingInput);
    if (swingInput.swung && st.controlRole === 'bat') st.swingFeedback = makeSwingFeedback(swingInput, res.pitch, res.swing);
    if (res.stealResult && Sound) Sound.playSlide();

    const scoreTxt = `${game.teams.away.shortName} ${game.teams.away.score}:${game.teams.home.score} ${game.teams.home.shortName}`;
    const isInplay = Boolean(res.swing && res.swing.outcome === 'inplay' && res.field);
    if (Log) {
      const lbl = isInplay ? (res.field.result === 'HR' ? '全壘打' : res.field.label) : (res.play.type === 'strikeout' ? '三振' : res.play.type === 'walk' ? '保送' : res.play.type === 'foul' ? '界外' : res.play.type === 'ball' ? '壞球' : '好球');
      Log.pushEntry({ inning: prevInning, half: prevHalf, badge: lbl, text: `${res.pitch.name} ${res.pitch.speedKmh} km/h｜${res.play.text}`, score: scoreTxt });
    }

    if (isInplay) {
      const isHR = res.field.result === 'HR';
      const isHit = isHR || res.field.bases > 0;
      const runs = res.play.runs || 0;
      st.impactFlash = { x: res.pitch.endX, y: res.pitch.endY, t: 0 };
      st.shakeT = isHR ? 1.0 : 0.6;
      if (Sound) {
        if (isHR) Sound.playHomeRun();
        else Sound.playHit(res.swing ? res.swing.exitVelo : 140, false);
        if (isHit || runs > 0) Sound.surgeCrowd(isHR ? 1.0 : 0.65);
      }
      if (Music) {
        if (isHR) Music.playHomeRunFanfare();
        else if (runs > 0) Music.playRunFanfare();
        else if (isHit) Music.playHitFanfare();
      }
      if (Replay) Replay.setOutcome({ label: isHR ? '全壘打' : res.field.label, batted: true, isHighlight: true });
      const sub = `初速 ${res.swing.exitVelo} km/h・飛行 ${res.swing.distanceM} 公尺`;
      const useInteractive = !isHR && Fielding && preSnap && cfg.mode !== 'cpu' && cfg.fieldingMode === 'manual' && (st.controlRole === 'pitch' || st.controlRole === 'bat'); // 電腦自動：守備、跑壘都交給電腦
      if (useInteractive) {
        Fielding.restorePrePitchForManualFielding(game, preSnap);
        const isDef = st.controlRole === 'pitch' && cfg.fieldingMode === 'manual';
        st.fieldingSession = Fielding.createSession(game, res.swing, res.field, { playerDefense: isDef, playerOffense: st.controlRole === 'bat', difficulty: cfg.difficulty });
        const bName = res.swing.battedType === 'grounder' ? '滾地球' : (res.swing.battedType === 'liner' ? '平飛球' : '飛球');
        Hud.renderChyron($('bbChyron'), isDef ? '手動守備' : '場內球', `${batterName} 擊出${bName}！`, sub, 'info');
        st.pitchMeterActive = false; st.fieldAnim = null; st.phase = 'fielding';
        const cvF = $('bbCanvas'); if (cvF) { const c2 = cvF.getContext('2d'); if (c2) c2.clearRect(0, 0, cvF.width, cvF.height); }
        syncHud(); return;
      }
      Hud.renderChyron($('bbChyron'), isHR ? '全壘打' : res.field.label, res.play.text, sub, isHR ? 'hr' : (isHit ? 'hit' : 'out'));
      st.fieldAnim = { t: 0, duration: isHR ? 2.6 : 1.75, swing: res.swing, field: res.field, prevBases, batterName, halfChanged: (game.half !== prevHalf || game.inning !== prevInning), isHighlight: true };
      st.phase = 'fielding';
      if (director3D) {
        const bType = res.swing.battedType;
        const seqKind = isHR ? 'homerun' : (bType === 'grounder' ? 'grounder' : (bType === 'liner' ? 'liner' : 'fly'));
        director3D.startSequence(seqKind, { fielderPos: res.field.fielderPos, landing: res.field.landing, result: res.field.result, bases: res.field.bases, caughtInAir: res.field.caughtInAir, runsScored: runs, isAmisBat: Engine.getOffenseKey(game) === 'home' }, cfg.mode === 'cpu' ? cfg.cpuSpeed : 1);
        // 等轉播把接球、傳球、裁判判決播完才進下一步（原本 1.75 秒就切走，接球畫面都沒播到）
        const seqDur = director3D.getSequenceDuration ? director3D.getSequenceDuration() : 0;
        if (seqDur > 0) st.fieldAnim.duration = seqDur + 0.25; // 兩邊的時間都用同一個 dt 前進
      }
      syncHud(); return;
    }

    const ptype = res.play.type;
    // 主審手勢：看著的好球舉拳、三振出拳；揮空三振用出局手勢
    if (director3D && director3D.umpCall) {
      if (ptype === 'strike') director3D.umpCall('home', 'strike');
      else if (ptype === 'strikeout') director3D.umpCall('home', swingInput.swung ? 'out' : 'strikeout');
    }
    if (Sound) {
      if (ptype === 'strikeout') { Sound.playStrikeout(); Sound.surgeCrowd(0.5); }
      else if (ptype === 'walk' || ptype === 'hbp') Sound.playWalk();
      else if (ptype === 'foul') Sound.playFoul();
      else if (ptype === 'strike' || ptype === 'whiff') Sound.playStrike();
      else Sound.playBall();
    }
    const badgeMap = { strike: '好球', whiff: '揮空', ball: '壞球', foul: '界外', strikeout: '三振', walk: '保送', hbp: '觸身球', steal_out: '阻殺' };
    const isHighlight = ptype === 'strikeout' || ptype === 'steal_out';
    if (Replay) Replay.finishPitch({ label: badgeMap[ptype] || '投球', batted: false, isHighlight });
    Hud.renderChyron($('bbChyron'), badgeMap[ptype] || '播報', res.play.text, '', isHighlight ? 'out' : (ptype === 'walk' ? 'hit' : 'info'));
    const hasStealSeq = Boolean(res.stealResult) || ptype === 'steal_out';
    const nonHitSeq = hasStealSeq ? 'steal' : ((ptype === 'strikeout' || ptype === 'walk') ? ptype : null);
    if (director3D && nonHitSeq) {
      director3D.startSequence(nonHitSeq, { safe: Boolean(res.stealResult && !res.stealResult.out) }, cfg.mode === 'cpu' ? cfg.cpuSpeed : 1);
      const seqDur = director3D.getSequenceDuration ? director3D.getSequenceDuration() : 1.4;
      st.fieldAnim = { t: 0, duration: Math.max(0.55, seqDur + 0.15), field: { result: ptype }, halfChanged: (game.half !== prevHalf || game.inning !== prevInning), isHighlight };
      st.phase = 'fielding';
      syncHud();
      return;
    }
    syncHud();
    afterPlayResolved(game.half !== prevHalf || game.inning !== prevInning, isHighlight);
  }

  // ---- 轉場字卡 ----
  const POS_ZH = { P: '投手', C: '捕手', '1B': '一壘手', '2B': '二壘手', '3B': '三壘手', SS: '游擊手', LF: '左外野手', CF: '中外野手', RF: '右外野手', DH: '指定打擊' };
  function showBanner(kind, k, main, sub) {
    const el = $('bbBanner');
    if (!el) return;
    el.className = `bb-banner is-${kind}`;
    el.querySelector('.bb-banner-k').textContent = k || '';
    el.querySelector('.bb-banner-main').textContent = main || '';
    el.querySelector('.bb-banner-sub').textContent = sub || '';
    el.hidden = false;
  }
  function hideBanner() { if ($('bbBanner')) $('bbBanner').hidden = true; }
  // 攻守交換：空拍球場＋中央字卡 2.6 秒，再開始下半局
  function startHalfTransition(done) {
    const off = Engine.getOffense(game);
    const half = `${game.inning} 局${game.half === 'top' ? '上' : '下'}`;
    const A = game.teams.away, H = game.teams.home;
    showBanner('half', '三人出局・攻守交換', `${half}　${off.name} 進攻`, `${A.shortName} ${A.score} : ${H.score} ${H.shortName}`);
    st.phase = 'transition'; st.transT = 2.6; st.transDone = done;
    if (director3D) director3D.startSequence('inning', {}, 1);
    if (Music && Music.startGameBgm) Music.startGameBgm(Engine.getOffenseKey(game) === 'home' ? 'cheer' : 'stadium');
  }
  // 下一棒上場：打者特寫＋左下名牌 2 秒
  function startBatterIntro() {
    const off = Engine.getOffense(game), slot = Engine.getCurrentBatter(game);
    if (!slot) return;
    const b = slot.player, order = (off.batterIdx % off.lineup.length) + 1;
    const bs = (off.batterStats || []).find((x) => x.id === b.id) || { ab: 0, h: 0, hr: 0 };
    const today = bs.ab ? `今日 ${bs.ab} 打數 ${bs.h} 安打${bs.hr ? `、${bs.hr} 支全壘打` : ''}` : '今天第一次上場打擊';
    showBanner('batter', `第 ${order} 棒・${POS_ZH[slot.pos] || slot.pos}・${b.bats === 'L' ? '左打' : '右打'}`, `#${b.number} ${b.name}`, today);
    st.batterIntroT = cfg.mode === 'cpu' && cfg.cpuSpeed > 1 ? 0.9 : 2.0;
  }

  function afterPlayResolved(halfChanged, isHighlight) {
    if (Replay) Replay.finishPending(); // 打進場內的那一球：守備、跑壘都錄完了才收
    const proceed = () => {
      if (game.finished) { finishMatch(); return; }
      if (halfChanged) {
        if (Sound) Sound.playInningChange();
        if (Music) Music.playInningInterlude();
        if (cfg.mode === '2p') { show2PHandoff(); return; }
        if (!(cfg.mode === 'cpu' && cfg.cpuSpeed > 2)) { startHalfTransition(() => enterReadyState()); return; }
      }
      enterReadyState();
    };
    const isCpuFast = cfg.mode === 'cpu' && cfg.cpuSpeed > 1;
    if (Replay && Replay.shouldAutoReplay({ isHighlight: Boolean(isHighlight) }, isCpuFast)) {
      startReplayPlayback(proceed);
      return;
    }
    proceed();
  }
  function show2PHandoff() {
    st.phase = 'handoff';
    const off = Engine.getOffense(game), slot = Engine.getCurrentBatter(game);
    $('bbHandoffTitle').textContent = `${game.inning}局${game.half === 'top' ? '上' : '下'}・輪到 ${off.name} 進攻`;
    $('bbHandoffDesc').textContent = `目前比分 ${game.teams.away.shortName} ${game.teams.away.score}：${game.teams.home.score} ${game.teams.home.shortName}｜下一棒：第 ${(off.batterIdx % off.lineup.length) + 1} 棒 ${slot.player.name}（${slot.pos}）`;
    $('bbHandoffOverlay').hidden = false;
  }
  function finishMatch() {
    st.phase = 'end'; stopLoop(); setBodyInGame(false);
    if (Sound) Sound.stopCrowdAmbience();
    if (Music && Music.stopGameBgm) Music.stopGameBgm();
    if (Music && Music.playEndFanfare) Music.playEndFanfare();
    const mvp = Engine.pickMvp ? Engine.pickMvp(game) : null;
    if (director3D) {
      director3D.enterVictoryStage(game.winner === 'away' ? game.teams.away : game.teams.home);
      director3D.renderFrame({ ...st, game }, 0.016, performance.now() * 0.001);
      startLoop();
    }
    Hud.renderEndScreen($('bbEndScreen'), game, mvp);
    if ($('bbRematchBtn')) $('bbRematchBtn').onclick = startMatch;
    if ($('bbChangeOppBtn')) $('bbChangeOppBtn').onclick = returnToMenu;
    if ($('bbBackGeo03Btn')) $('bbBackGeo03Btn').onclick = () => { root.location.href = 'geo03.html'; };
    if ($('bbShowDetailBtn')) $('bbShowDetailBtn').onclick = () => { $('bbDetailModal').hidden = false; };
    if ($('bbCloseDetailBtn')) $('bbCloseDetailBtn').onclick = () => { $('bbDetailModal').hidden = true; };
  }
  function returnToMenu() {
    st.phase = 'menu'; st.paused = false; st.fieldingSession = null;
    if (Replay) Replay.stopPlayback();
    if (Sound) Sound.stopCrowdAmbience();
    if (Music) Music.stopGameBgm(); // 回到選單：不放音樂
    syncFieldingPads(); stopLoop();
    ['bbPauseOverlay', 'bbIntroOverlay', 'bbHandoffOverlay', 'bbReplayBtn'].forEach((id) => { if ($(id)) $(id).hidden = true; });
    setBodyInGame(false); renderMenu();
  }
  function instantFinishCpuGame() {
    if (!game || game.finished) return;
    let guard = 0;
    while (!game.finished && guard < 1200) {
      guard++; Cpu.maybeChangePitcher(game, Engine);
      const pPlan = Cpu.choosePitch(game, cfg.difficulty), pitcher = Engine.getCurrentPitcher(game), batter = Engine.getCurrentBatter(game).player;
      const pitch = Phys.computePitch(pitcher, Object.assign({}, pPlan.pitchChoice, { batterBats: batter.bats }), pPlan.aimX, pPlan.aimY, Engine.getPitcherStaminaRatio(game), game.rng);
      const sPlan = Cpu.chooseSwing(game, pitch, cfg.difficulty); sPlan.precomputedPitch = pitch;
      Engine.resolvePitch(game, pPlan.pitchChoice, pPlan.aimX, pPlan.aimY, sPlan);
    }
    finishMatch();
  }

  function tick(ts) {
    rafId = null;
    if (document.hidden || st.paused || st.phase === 'menu') { lastFrameTs = 0; return; }
    const rawDt = lastFrameTs ? Math.min(0.05, (ts - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = ts;
    if (st.phase === 'end') {
      if (director3D && game) director3D.renderFrame({ ...st, game }, rawDt, (ts || performance.now()) * 0.001);
      rafId = root.requestAnimationFrame(tick);
      return;
    }
    const speedMult = cfg.mode === 'cpu' ? cfg.cpuSpeed : 1;
    const dt = rawDt * speedMult; lastDt = dt;
    update(dt, rawDt);
    draw(ts);
    rafId = root.requestAnimationFrame(tick);
  }
  function startLoop() {
    if (rafId != null || document.hidden || st.paused || st.phase === 'menu') return;
    lastFrameTs = 0; rafId = root.requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (rafId != null) { root.cancelAnimationFrame(rafId); rafId = null; }
    lastFrameTs = 0;
  }

  function update(dt, rawDt) {
    // 0. 重播播放中
    if (Replay && Replay.isPlaying()) {
      if ($('bbStage') && $('bbStage').dataset.phase !== 'replay') $('bbStage').dataset.phase = 'replay';
      const rep = Replay.stepPlayback(rawDt);
      if (rep && director3D) director3D.renderReplayFrame(rep, performance.now() * 0.001);
      return;
    }
    if (Replay && $('bbReplayBtn')) {
      const rem = Replay.stepPrompt(rawDt);
      $('bbReplayBtn').hidden = !(rem > 0 && Replay.hasReplay() && st.phase !== 'intro' && st.phase !== 'fielding');
    }
    // 1. 鍵盤移動游標／瞄準
    const moveSpd = 2.6 * rawDt;
    let dx = 0, dy = 0;
    if (st.keysDown.has('ArrowLeft') || st.keysDown.has('KeyA')) dx -= moveSpd;
    if (st.keysDown.has('ArrowRight') || st.keysDown.has('KeyD')) dx += moveSpd;
    if (st.keysDown.has('ArrowUp') || st.keysDown.has('KeyW')) dy += moveSpd;
    if (st.keysDown.has('ArrowDown') || st.keysDown.has('KeyS')) dy -= moveSpd;
    if (director3D && director3D.zoneScreenSignX && st.phase !== 'menu') dx *= director3D.zoneScreenSignX();
    if (st.controlRole === 'bat') {
      st.targetCursorX = Phys.clamp(st.targetCursorX + dx, -1.55, 1.55);
      st.targetCursorY = Phys.clamp(st.targetCursorY + dy, -1.55, 1.55);
      const ease = Math.min(1, rawDt * 18);
      st.cursorX += (st.targetCursorX - st.cursorX) * ease;
      st.cursorY += (st.targetCursorY - st.cursorY) * ease;
    } else if (st.controlRole === 'pitch' && st.phase === 'ready') {
      st.aimX = Phys.clamp(st.aimX + dx, -1.45, 1.45);
      st.aimY = Phys.clamp(st.aimY + dy, -1.45, 1.45);
    }
    if (st.pitchMeterActive && st.phase === 'ready') {
      st.pitchMeterHoldMs += rawDt * 1000;
      st.pitchMeterPos += st.pitchMeterDir * rawDt * 1.45;
      if (st.pitchMeterPos >= 1) { st.pitchMeterPos = 1; st.pitchMeterDir = -1; }
      if (st.pitchMeterPos <= 0) { st.pitchMeterPos = 0; st.pitchMeterDir = 1; }
    }
    if (st.shakeT > 0) st.shakeT = Math.max(0, st.shakeT - rawDt * 6.5);
    if (st.impactFlash) { st.impactFlash.t += rawDt / 0.14; if (st.impactFlash.t >= 1) st.impactFlash = null; }
    if (st.swingFeedback) { st.swingFeedback.t += rawDt / 1.2; if (st.swingFeedback.t >= 1) st.swingFeedback = null; }
    if (st.earlyHint) { st.earlyHint.t -= rawDt; if (st.earlyHint.t <= 0) st.earlyHint = null; }
    if (st.swingAnimT > 0 && st.swingAnimT < 1) {
      st.swingAnimT = Math.min(1, st.swingAnimT + rawDt / 0.36);
      if (st.swingAnimT >= 1 && st.phase !== 'flight') st.swingAnimT = 0;
    }
    if (Music && Music.duckGameBgm) Music.duckGameBgm(st.phase === 'windup' || st.phase === 'flight');
    // 畫面狀態給 CSS 用（打出去、轉場時收起打者／投手卡）；值沒變就不寫
    const stage = $('bbStage');
    if (stage) {
      const ph = st.phase === 'fielding' || st.phase === 'transition' ? st.phase : 'play';
      if (stage.dataset.phase !== ph) stage.dataset.phase = ph;
      const intro = st.batterIntroT > 0 ? '1' : '0';
      if (stage.dataset.intro !== intro) stage.dataset.intro = intro;
    }
    // 結果字幕 4 秒後自己收起來（打出去的那段不收）
    const chy = $('bbChyron');
    if (chy && chy.classList.contains('is-show') && st.phase !== 'fielding') {
      st.chyronAge = (st.chyronAge || 0) + rawDt;
      if (st.chyronAge > 4 || st.phase === 'windup') { chy.classList.remove('is-show'); st.chyronAge = 0; }
    } else st.chyronAge = 0;
    if (st.batterIntroT > 0) { st.batterIntroT -= rawDt; if (st.batterIntroT <= 0) { st.batterIntroT = 0; if (st.phase !== 'transition') hideBanner(); } }
    if (st.phase === 'transition') {
      st.transT -= rawDt;
      if (st.transT <= 0) { hideBanner(); const cb = st.transDone; st.transDone = null; if (cb) cb(); }
      return;
    }
    if (st.phase === 'intro') { st.introTimer -= rawDt; if (st.introTimer <= 0) skipIntro(); return; }
    if (st.phase === 'between') {
      st.betweenTimer -= dt;
      if (st.betweenTimer <= 0) { const plan = Cpu.choosePitch(game, cfg.difficulty); launchPitch(plan.pitchChoice, plan.aimX, plan.aimY, null); }
      return;
    }
    if (st.phase === 'windup') {
      const windupDur = 0.72 / Math.max(0.5, cfg.pitchSpeed);
      st.windupT += dt / windupDur;
      if (st.windupT >= 0.72 && st.pitchFlightT < 0) {
        st.pitchFlightT = 0; st.phase = 'flight';
        if (Sound) Sound.playPitchWhoosh(st.activePitch ? st.activePitch.speedKmh : 145);
      }
      return;
    }
    if (st.phase === 'flight') {
      if (!st.activePitch) { st.phase = 'ready'; return; }
      st.windupT = Math.min(1, st.windupT + dt / 0.35);
      let flightDur = (st.activePitch.flightTime || 0.64) / Math.max(0.45, cfg.pitchSpeed);
      if (cfg.difficulty === 'easy') flightDur /= 0.85; // 簡單難度球速 -15%
      st.pitchFlightT += dt / flightDur;
      if (st.controlRole !== 'bat' && st.pendingSwingInput && st.pendingSwingInput.swung && !st.swingTriggered && st.pitchFlightT >= 0.74) {
        st.swingTriggered = true; st.swingAnimT = 0.001;
        if (Sound) Sound.playSwing();
      }
      if (st.pitchFlightT >= 1.0) {
        // 若已揮棒，等待球棒到達擊球幀 (>= 0.44) 再結算
        if (st.swingTriggered && st.swingAnimT < 0.44) { st.waitingImpact = true; return; }
        settleCurrentPitch();
      }
      return;
    }
    if (st.phase === 'fielding' && st.fieldingSession && Fielding) {
      const sess = st.fieldingSession;
      let mx = st.joyVec.x, mz = st.joyVec.z;
      if (st.keysDown.has('ArrowLeft') || st.keysDown.has('KeyA')) mx -= 1;
      if (st.keysDown.has('ArrowRight') || st.keysDown.has('KeyD')) mx += 1;
      if (st.keysDown.has('ArrowUp') || st.keysDown.has('KeyW')) mz -= 1;
      if (st.keysDown.has('ArrowDown') || st.keysDown.has('KeyS')) mz += 1;
      const mlen = Math.hypot(mx, mz);
      sess.input.moveX = mlen > 1 ? mx / mlen : mx;
      sess.input.moveZ = mlen > 1 ? mz / mlen : mz;
      Fielding.step(sess, rawDt, game);
      if (sess.caughtOnce && !st.fieldTutorialShown) st.fieldTutorialShown = true;
      syncFieldingPads();
      if (sess.finished) {
        const committed = Fielding.commitResultToEngine(game, sess);
        if (Sound) { if (committed.outs > 0) Sound.playStrikeout(); else Sound.playHit(); }
        Hud.renderChyron($('bbChyron'), committed.badge, committed.text, '', committed.tone);
        st.fieldingSession = null; syncHud();
        afterPlayResolved(committed.halfEnded, true);
      }
      return;
    }
    if (st.phase === 'fielding' && st.fieldAnim) {
      st.fieldAnim.t += dt / st.fieldAnim.duration;
      if (st.fieldAnim.t >= 1.0) {
        const hc = st.fieldAnim.halfChanged, hi = st.fieldAnim.isHighlight;
        st.fieldAnim = null;
        afterPlayResolved(hc, hi);
      }
    }
  }

  function draw(ts) {
    const canvas = $('bbCanvas');
    if (!canvas || !game) return;
    const ctx = canvas.getContext('2d');
    if (director3D) {
      if (!(Replay && Replay.isPlaying())) {
        director3D.renderFrame({ ...st, game }, lastDt, (ts || performance.now()) * 0.001);
        // 投球、擊球、守備、跑壘都錄進重播（畫完這一格再拍，鏡頭與姿勢都是最新的）；球飛向本壘時每格都存
        if (Replay && Replay.isRecording() && (st.phase === 'fielding' || st.phase === 'windup' || st.phase === 'flight')) Replay.recordFrame(lastDt, () => director3D.captureReplaySnap(st), st.phase === 'flight');
      }
      director3D.drawOverlay2D(ctx, st);
      return;
    }
    if (director3DLoading && !webglFailed) return;
    if (st.phase === 'fielding' && st.fieldAnim) RenderField.render(ctx, game, st.fieldAnim, ts, reducedMotion);
    else RenderPitch.render(ctx, game, st, ts);
  }

  function beginPitchMeter() {
    if (st.controlRole !== 'pitch' || st.phase !== 'ready' || st.pitchMeterActive) return;
    if (st.batterIntroT > 0) {
      st.batterIntroT = 0;
      if (st.phase !== 'transition') hideBanner();
    }
    st.pitchMeterActive = true; st.pitchMeterPos = 0.08; st.pitchMeterDir = 1; st.pitchMeterHoldMs = 0;
  }
  function releasePitchMeter() {
    if (!st.pitchMeterActive || st.controlRole !== 'pitch' || st.phase !== 'ready') return;
    st.pitchMeterActive = false;
    const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
    const choice = pList[st.selectedPitchIdx] || pList[0];
    const accuracyErr = st.pitchMeterHoldMs < 110 ? 0.22 : Math.abs(st.pitchMeterPos - 0.5) * 2;
    launchPitch(choice, st.aimX, st.aimY, accuracyErr);
  }

  function openBullpen() {
    if (!game) return;
    const def = game.teams[Engine.getDefenseKey(game)];
    $('bbBullpenList').innerHTML = def.pitchers.map((p, idx) => {
      const used = def.usedPitcherIds.has(p.id), isCur = idx === def.activePitcherIdx;
      return `<button type="button" class="bb-bullpen-item" data-bp-idx="${idx}" ${used ? 'disabled' : ''}><span>#${p.number} ${p.name}（${p.throws === 'L' ? '左投' : '右投'}・${p.pitching.velo} km/h・OVR ${p.ovr}）</span><span>${isCur ? '投球中' : used ? '已登板' : '上場'}</span></button>`;
    }).join('');
    st.paused = true; stopLoop(); $('bbBullpenOverlay').hidden = false;
  }
  function closeBullpen() { $('bbBullpenOverlay').hidden = true; st.paused = false; startLoop(); }
  function togglePause(forceState) {
    if (st.phase === 'menu' || st.phase === 'end') return;
    st.paused = typeof forceState === 'boolean' ? forceState : !st.paused;
    $('bbPauseOverlay').hidden = !st.paused;
    if (Sound) Sound.setPaused(st.paused);
    if (Music) Music.setPaused(st.paused);
    syncTimingAndReplayUi(); syncAudioUi();
    if (st.paused) { st.showZoneGrid = true; draw(performance.now()); stopLoop(); }
    else { st.showZoneGrid = false; startLoop(); }
  }
  function cycleCamera() {
    if (!director3D || !director3D.cycleCameraMode) return;
    const cm = director3D.cycleCameraMode();
    if ($('bbCamBtn')) $('bbCamBtn').textContent = `${cm.label} (C)`;
    Hud.renderChyron($('bbChyron'), '鏡頭', `切換視角：${cm.label}`, '', 'info');
  }

  function bindEvents() {
    const wakeMenuAudio = () => {
      if (Sound) Sound.unlock();
    };
    const menuEl = $('bbMenuScreen');
    if (menuEl) {
      menuEl.addEventListener('pointerdown', wakeMenuAudio, { once: true });
      menuEl.addEventListener('click', (e) => {
        if (e.target.closest('button') && !e.target.closest('#bbStartBtn') && Sound && Sound.playUiClick) Sound.playUiClick();
      });
    }
    $('bbOppGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-opp]'); if (!card) return;
      cfg.oppKey = card.dataset.opp; renderMenu();
    });
    document.querySelectorAll('.bb-seg-row').forEach((row) => {
      row.addEventListener('click', (e) => {
        const btn = e.target.closest('.bb-seg'); if (!btn || btn.disabled) return;
        const g = row.dataset.group;
        if (g === 'innings') cfg.innings = Number(btn.dataset.val);
        else if (g === 'pitchSpeed') cfg.pitchSpeed = Number(btn.dataset.val);
        else if (g === 'mode') cfg.mode = btn.dataset.val;
        else if (g === 'difficulty') { cfg.difficulty = btn.dataset.val; cfg.timingRing = cfg.difficulty !== 'hard'; }
        else if (g === 'fieldingMode') cfg.fieldingMode = btn.dataset.val;
        else if (g === 'replayMode') { cfg.replayMode = btn.dataset.val; if (Replay) Replay.setMode(cfg.replayMode); }
        syncMenuControls();
      });
    });
    $('bbStartBtn').addEventListener('click', startMatch);
    if ($('bbMenuPitchGuideBtn')) $('bbMenuPitchGuideBtn').addEventListener('click', () => { if (PitchGuide) PitchGuide.open({ all: true }); });
    const toggleTiming = () => { cfg.timingRing = !cfg.timingRing; st.showTimingRing = cfg.timingRing; syncTimingAndReplayUi(); };
    if ($('bbMenuTimingBtn')) $('bbMenuTimingBtn').addEventListener('click', toggleTiming);
    if ($('bbPauseTimingBtn')) $('bbPauseTimingBtn').addEventListener('click', toggleTiming);
    document.querySelectorAll('[data-replay-mode]').forEach((b) => {
      b.addEventListener('click', () => { cfg.replayMode = b.dataset.replayMode; if (Replay) Replay.setMode(cfg.replayMode); syncMenuControls(); });
    });
    if ($('bbPauseReplayBtn')) $('bbPauseReplayBtn').addEventListener('click', () => { togglePause(false); startReplayPlayback(); });
    if ($('bbReplayBtn')) $('bbReplayBtn').addEventListener('click', () => startReplayPlayback());
    if ($('bbCamBtn')) $('bbCamBtn').addEventListener('click', cycleCamera);
    if ($('bbLogBtn')) $('bbLogBtn').addEventListener('click', () => { if (Log) Log.toggle('log', game); });
    if ($('bbBoxBtn')) $('bbBoxBtn').addEventListener('click', () => { if (Log) Log.toggle('box', game); });

    $('bbPauseBtn').addEventListener('click', () => togglePause());
    $('bbResumeBtn').addEventListener('click', () => togglePause(false));
    $('bbBackMenuBtn').addEventListener('click', returnToMenu);
    $('bbToggleGridBtn').addEventListener('click', () => {
      st.showZoneGrid = !st.showZoneGrid;
      $('bbToggleGridBtn').textContent = `九宮格輔助線：${st.showZoneGrid ? '開' : '關'}`;
      draw(performance.now());
    });
    $('bbSoundBtn').addEventListener('click', () => { if (Sound) Sound.setEnabled(!Sound.isEnabled()); syncAudioUi(); });
    if ($('bbMusicBtn')) $('bbMusicBtn').addEventListener('click', () => { if (Music) Music.setEnabled(!Music.isEnabled()); syncAudioUi(); });
    if ($('bbSfxVol')) $('bbSfxVol').addEventListener('input', (e) => { if (Sound) Sound.setVolume(Number(e.target.value) / 100); });
    if ($('bbMusicVol')) $('bbMusicVol').addEventListener('input', (e) => { if (Music) Music.setVolume(Number(e.target.value) / 100); });
    $('bbFsBtn').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
      else document.exitFullscreen && document.exitFullscreen().catch(() => {});
    });
    $('bbCpuBar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cpu-speed]'); if (!btn) return;
      cfg.cpuSpeed = Number(btn.dataset.cpuSpeed);
      $('bbCpuBar').querySelectorAll('[data-cpu-speed]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
    $('bbCpuInstantBtn').addEventListener('click', instantFinishCpuGame);
    $('bbBatterCard').addEventListener('click', (e) => { if (e.target.closest('[data-toggle-batter]')) { st.batterExpanded = !st.batterExpanded; syncHud(); } });
    $('bbPitchChips').addEventListener('click', (e) => { const c = e.target.closest('[data-pitch-idx]'); if (c) { st.selectedPitchIdx = Number(c.dataset.pitchIdx); syncHud(); } });
    $('bbPitcherCard').addEventListener('click', (e) => {
      if (e.target.closest('[data-open-pitch-guide]') && PitchGuide && game) { PitchGuide.open({ pitcher: Engine.getCurrentPitcher(game) }); return; }
      const c = e.target.closest('[data-pitch-idx]');
      if (c && st.controlRole === 'pitch') { st.selectedPitchIdx = Number(c.dataset.pitchIdx); syncHud(); }
    });
    $('bbSwingBtn').addEventListener('click', triggerPlayerSwing);
    $('bbPowerBtn').addEventListener('click', () => { st.swingMode = st.swingMode === 'power' ? 'normal' : 'power'; syncHud(); });
    $('bbBuntBtn').addEventListener('click', () => { st.swingMode = st.swingMode === 'bunt' ? 'normal' : 'bunt'; syncHud(); });
    $('bbStealBtn').addEventListener('click', () => {
      st.stealQueued = !st.stealQueued;
      Hud.renderChyron($('bbChyron'), '戰術', st.stealQueued ? '已下達盜壘暗號，下一球起跑！' : '已取消盜壘暗號', '', 'info');
    });
    const pBtn = $('bbPitchBtn');
    pBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); beginPitchMeter(); });
    pBtn.addEventListener('pointerup', releasePitchMeter);
    pBtn.addEventListener('pointerleave', () => { if (st.pitchMeterActive) releasePitchMeter(); });
    $('bbChangePitcherBtn').addEventListener('click', openBullpen);
    $('bbBullpenCloseBtn').addEventListener('click', closeBullpen);
    $('bbBullpenList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bp-idx]'); if (!btn || btn.disabled) return;
      Engine.changePitcher(game, Engine.getDefenseKey(game), Number(btn.dataset.bpIdx));
      st.selectedPitchIdx = 0; closeBullpen(); syncHud();
    });
    $('bbHandoffOkBtn').addEventListener('click', () => { $('bbHandoffOverlay').hidden = true; enterReadyState(); });
    $('bbIgnorePortraitBtn').addEventListener('click', () => { st.ignorePortrait = true; $('bbPortraitTip').hidden = true; });

    const canvas = $('bbCanvas');
    const mapPointer = (e) => {
      const rect = canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * RenderPitch.W, ly = ((e.clientY - rect.top) / rect.height) * RenderPitch.H;
      if (director3D && director3D.stageToZone) return director3D.stageToZone((lx / RenderPitch.W) * 1600, (ly / RenderPitch.H) * 900);
      return RenderPitch.zonePxToNorm(lx, ly);
    };
    canvas.addEventListener('pointermove', (e) => {
      if (st.paused || st.phase === 'menu' || st.phase === 'end') return;
      const n = mapPointer(e);
      if (st.controlRole === 'bat') { st.targetCursorX = n.x; st.targetCursorY = n.y; }
      else if (st.controlRole === 'pitch' && st.phase === 'ready') { st.aimX = n.x; st.aimY = n.y; }
    });
    // 平板點畫面任意處揮棒（排除所有按鈕與面板）
    $('bbStage').addEventListener('pointerdown', (e) => {
      if (st.paused || st.phase === 'menu' || st.phase === 'end') return;
      if (e.target.closest('button, a, input, select, summary, .bb-overlay, .bb-hud-top-right, .bb-hud-bot-left, .bb-hud-bot-right, .bb-field-pad, .bb-throw-pad, .bb-runner-pad, .bb-replay-fab')) return;
      if (Replay && Replay.isPlaying()) { Replay.stopPlayback(); return; }
      if (st.phase === 'fielding' && st.fieldAnim && st.fieldAnim.field && st.fieldAnim.field.result === 'HR') { st.fieldAnim.t = 1; return; }
      const n = mapPointer(e);
      if (st.controlRole === 'bat') { st.targetCursorX = n.x; st.targetCursorY = n.y; triggerPlayerSwing(); }
      else if (st.controlRole === 'pitch' && st.phase === 'ready') { st.aimX = n.x; st.aimY = n.y; beginPitchMeter(); }
    });
    root.addEventListener('pointerup', () => { if (st.pitchMeterActive) releasePitchMeter(); });

    root.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (PitchGuide && PitchGuide.isOpen()) { e.preventDefault(); PitchGuide.close(); return; }
        if (Log && Log.isOpen()) { e.preventDefault(); Log.close(); return; }
        if (st.phase !== 'menu' && st.phase !== 'end') { e.preventDefault(); togglePause(); }
        return;
      }
      if (st.phase === 'menu' || st.phase === 'end' || st.paused) return;
      if (Replay && Replay.isPlaying()) { e.preventDefault(); Replay.stopPlayback(); return; }
      if (e.code === 'KeyC') {
        e.preventDefault();
        if (st.batterIntroT > 0) { st.batterIntroT = 0; if (st.phase !== 'transition') hideBanner(); }
        cycleCamera();
        return;
      }
      if (e.code === 'KeyL') { e.preventDefault(); if (Log) Log.toggle('log', game); return; }
      if (e.code === 'KeyB') { e.preventDefault(); if (Log) Log.toggle('box', game); return; }
      if (e.code === 'KeyR' && Replay && Replay.hasReplay()) { e.preventDefault(); startReplayPlayback(); return; }
      if (st.phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); skipIntro(); return; }
      if (st.phase === 'handoff' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); $('bbHandoffOverlay').hidden = true; enterReadyState(); return; }
      if (st.phase === 'fielding' && st.fieldAnim) { st.fieldAnim.t = 1; if (director3D) director3D.skipSequence(); return; }
      st.keysDown.add(e.code);
      if (st.phase === 'fielding' && st.fieldingSession && Fielding) {
        const sess = st.fieldingSession;
        if ((e.code === 'Space' || e.code === 'Enter') && sess.isPlayerDefense) { e.preventDefault(); Fielding.requestDive(sess); }
        else if (/^Digit[1-4]$/.test(e.code) && sess.isPlayerDefense && !e.repeat) { e.preventDefault(); Fielding.startThrowCharge(sess, Number(e.code.slice(-1))); }
        else if (e.code === 'KeyE' && sess.isPlayerOffense) Fielding.commandRunners(sess, 'advance_all');
        else if (e.code === 'KeyQ' && sess.isPlayerOffense) Fielding.commandRunners(sess, 'retreat_all');
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (st.controlRole === 'bat') triggerPlayerSwing();
        else if (st.controlRole === 'pitch' && !e.repeat) beginPitchMeter();
      } else if (e.code === 'KeyZ') { st.swingMode = st.swingMode === 'power' ? 'normal' : 'power'; syncHud(); }
      else if (e.code === 'KeyX') { st.swingMode = st.swingMode === 'bunt' ? 'normal' : 'bunt'; syncHud(); }
      else if (e.code === 'KeyS' && st.controlRole === 'bat') { st.stealQueued = !st.stealQueued; }
      else if (e.code === 'PageDown' || e.code === 'PageUp') {
        e.preventDefault();
        if (st.controlRole === 'pitch') {
          const len = Phys.getPitchList(Engine.getCurrentPitcher(game)).length;
          st.selectedPitchIdx = (st.selectedPitchIdx + (e.code === 'PageDown' ? 1 : len - 1)) % len; syncHud();
        } else if (st.controlRole === 'bat') {
          const modes = ['normal', 'power', 'bunt']; st.swingMode = modes[(modes.indexOf(st.swingMode) + 1) % modes.length]; syncHud();
        }
      } else if (/^Digit[1-5]$/.test(e.code) && st.controlRole === 'pitch') {
        const idx = Number(e.code.slice(-1)) - 1;
        if (idx < Phys.getPitchList(Engine.getCurrentPitcher(game)).length) { st.selectedPitchIdx = idx; syncHud(); }
      }
    });
    root.addEventListener('keyup', (e) => {
      st.keysDown.delete(e.code);
      if ((e.code === 'Space' || e.code === 'Enter') && st.pitchMeterActive) { if (st.phase === 'ready') releasePitchMeter(); else st.pitchMeterActive = false; }
      if (/^Digit[1-4]$/.test(e.code) && st.phase === 'fielding' && st.fieldingSession && st.fieldingSession.isPlayerDefense && Fielding) {
        Fielding.releaseThrow(st.fieldingSession, Number(e.code.slice(-1)));
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (Sound) Sound.setPaused(document.hidden || st.paused);
      if (Music) Music.setPaused(document.hidden || st.paused);
      if (document.hidden) stopLoop();
      else if (!st.paused && st.phase !== 'menu') startLoop();
    });
    root.addEventListener('resize', () => { updateStageScale(); checkPortraitPrompt(); });
    document.querySelectorAll('.bb-q-btn[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.bb-q-btn[data-quality]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (director3D) director3D.setQuality(btn.dataset.quality);
      });
    });
    const joy = $('bbJoystick'), knob = $('bbJoyKnob');
    if (joy && knob) {
      let activeId = null;
      const updJoy = (e) => {
        const r = joy.getBoundingClientRect(), maxR = r.width * 0.36;
        let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        st.joyVec.x = dx / maxR; st.joyVec.z = dy / maxR;
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      joy.addEventListener('pointerdown', (e) => { activeId = e.pointerId; joy.setPointerCapture(e.pointerId); updJoy(e); });
      joy.addEventListener('pointermove', (e) => { if (e.pointerId === activeId) updJoy(e); });
      const endJoy = (e) => { if (e.pointerId === activeId) { activeId = null; st.joyVec.x = 0; st.joyVec.z = 0; knob.style.transform = ''; } };
      joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
    }
    if ($('bbDiveBtn')) $('bbDiveBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (st.fieldingSession && Fielding) Fielding.requestDive(st.fieldingSession); });
    document.querySelectorAll('[data-throw-base]').forEach((btn) => {
      const b = Number(btn.dataset.throwBase);
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (st.fieldingSession && Fielding) Fielding.startThrowCharge(st.fieldingSession, b); });
      const rel = () => { if (st.fieldingSession && Fielding && st.fieldingSession.input.chargeBase === b) Fielding.releaseThrow(st.fieldingSession, b); };
      btn.addEventListener('pointerup', rel); btn.addEventListener('pointercancel', rel);
    });
    document.querySelectorAll('[data-run-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => { if (st.fieldingSession && Fielding) Fielding.commandRunners(st.fieldingSession, btn.dataset.runCmd); });
    });
  }

  root.__bbDebug = {
    getState: () => ({ cfg, st, game }),
    getDb: () => db,
    startMatch, skipIntro, returnToMenu, instantFinishCpuGame, triggerPlayerSwing, launchPitch,
    startReplayPlayback, cycleCamera,
    setConfig: (patch) => { Object.assign(cfg, patch); renderMenu(); },
    ensure3D: ensure3DDirector, has3D: () => Boolean(director3D), getDirector: () => director3D
  };
  async function init() {
    try {
      db = await Data.fetchAllData('assets/baseball/data');
      renderMenu(); bindEvents(); syncAudioUi(); updateStageScale();
    } catch (err) {
      const box = $('bbMenuError');
      if (box) {
        box.hidden = false;
        box.innerHTML = root.location.protocol === 'file:'
          ? '這個遊戲要從網站開啟，直接打開下載的檔案讀不到球員資料。請到 <a href="https://geo.twranger.com/baseball.html">geo.twranger.com/baseball.html</a> 玩。'
          : '球員資料載入失敗。請重新整理頁面；如果一直失敗，請檢查網路連線。';
      }
      if ($('bbStartBtn')) $('bbStartBtn').disabled = true;
      if ($('bbSavedNote')) $('bbSavedNote').textContent = '';
      console.error(err);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
