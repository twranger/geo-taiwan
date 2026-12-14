/* bb-ui.js — 遊戲主迴圈、打擊手感、投球準度條、重播／圖鑑／紀錄整合與零閒置耗電管理 */
(function (root) {
  'use strict';
  const Data = root.BBData, Phys = root.BBPhysics, Engine = root.BBEngine, Cpu = root.BBCpu;
  const Sound = root.BBSound, Music = root.BBMusic, Fielding = root.BBFielding;
  const RenderPitch = root.BBRenderPitch, RenderField = root.BBRenderField, Hud = root.BBRenderHud;
  const PitchGuide = root.BBPitchGuide, Replay = root.BBReplay, Log = root.BBLog, V9 = root.BBV9Modes;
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
  function bbWithTimeout(p,ms){let id;return Promise.race([p,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('3D load timeout')),ms)})]).finally(()=>clearTimeout(id));}
  async function ensure3DDirector() {
    if (director3D || webglFailed) return director3D;
    if (director3DLoading) return director3DLoading;
    const c3d = $('bb3dCanvas');
    if (!c3d) { webglFailed = true; return null; }
    director3DLoading = (async () => {
      const ov = $('bbLoadOverlay'), lt = $('bbLoadText'), lf = $('bbLoadFill'), lb = $('bbLoadBar');
      // 只給沙漏和百分比，不告訴學生正在讀哪個檔（老師 2026-12-13：出戲）
      const setProg = (s, t) => {
        if (ov) ov.hidden = false;
        const pct = Math.round(((s + 1) / (Math.max(1, t) + 1)) * 100);
        if (lt) lt.textContent = `${pct}%`;
        if (lf) lf.style.width = `${pct}%`;
        if (lb) lb.setAttribute('aria-valuenow', String(pct));
      };
      try {
        setProg(-1, 5);
        let factory = root.__BB3D_FACTORY__;
        if (!factory) { const mod = await bbWithTimeout(import('./bb3d-director.js'),8000); factory = mod.createBB3DDirector; }
        const inst = factory ? factory(c3d, { onEvent: on3DEvent }) : null;
        if (!inst) { webglFailed = true; if (ov) ov.hidden = true; return null; }
        inst.setReducedMotion(reducedMotion);
        if (inst.loadModels) {
          const res = await bbWithTimeout(inst.loadModels((s,t)=>{if(!webglFailed)setProg(s,t)}),15000);
          if (!res.ok && $('bbChyron')) Hud.renderChyron($('bbChyron'), '提示', '畫面改用簡易球員', '', 'out');
        }
        director3D = inst;
        if (ov) ov.hidden = true;
        if (game) syncHud(); // 頭像模組（BBPortraits）這時才有，讓球員卡換上頭像
        return inst;
      } catch (err) { console.warn("[BB3D] 3D 畫面啟動失敗，改用平面畫面：", err); webglFailed = true; if (ov) ov.hidden = true; return null; }
    })();
    return director3DLoading;
  }

  const cfg = {
    oppKey: 'p12', innings: 1, pitchSpeed: 0.7, mode: '1p', difficulty: 'normal',
    cpuSpeed: 1, fieldingMode: 'auto', timingRing: true,
    umpireMode: 'challenge', lockPlayerId: '',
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
    replayPendingAfter: null, keysDown: new Set(), reducedMotion,
    eventLedger: null, challengesLeft: { home: 2, away: 2 },
    lastUmpCall: null, challengeWindowT: 0,
    pickoffAttempts: 0, stealPenalty: 0,
    catcherPlan: null, catcherSigned: false, lastFraming: null,
    playerLock: null, derby: null, showTacticsOverlay: true
  };
  // 測試用：網址加 ?debug 才露出狀態
  if (typeof location !== "undefined" && /[?&]debug/.test(location.search)) { root.__bbSt = st; root.__bbGame = () => game; root.__bbV9Actions = { doPickoff, doIntentionalWalk, doAbsChallenge, triggerCatcherSign, exportTelemetryCsv }; }
  // 新的結果字幕出現時，重新計算 4 秒
  if (Hud && Hud.renderChyron) { const rc = Hud.renderChyron; Hud.renderChyron = (...a) => { st.chyronAge = 0; return rc(...a); }; }
  const OPP_ORDER = ['wbc_japan', 'p12', 'cpbl_champ', 'asia_stars', 'all_taiwan'];
  const OPP_COLORS = { wbc_japan: '#0c2340', p12: '#0c4ea2', cpbl_champ: '#d4a300', asia_stars: '#a81d25', all_taiwan: '#166652' };
  const CpblCal = root.BBCpblCal || null;
  // Release gate: dual-browser pitch ownership is not yet verified.
  // Only local development may opt in; public URLs cannot enable it via query string.
  const onlineDev = ['localhost', '127.0.0.1', '[::1]'].includes(root.location.hostname) &&
    new URLSearchParams(root.location.search).get('bbOnlineDev') === '1';
  const onlineCtrl = (onlineDev && root.BBOnline && root.BBOnline.createController) ? root.BBOnline.createController() : null;

  function getControlRole() {
    if (!game) return 'watch';
    if (onlineCtrl && onlineCtrl.isOnlineMatch()) {
      const side = onlineCtrl.getPlayerSide();
      return (side === 'home') ? (game.half === 'bottom' ? 'bat' : 'pitch') : (game.half === 'top' ? 'bat' : 'pitch');
    }
    if (cfg.mode === 'cpu') return 'watch';
    if (cfg.mode === 'derby') return 'bat';
    if (cfg.mode === '2p') return 'bat';
    if (cfg.mode === 'catcher') return game.half === 'bottom' ? 'bat' : 'catcher';
    if (cfg.mode === 'lock' && st.playerLock && V9) {
      const turn = V9.isLockedPlayerTurn(st.playerLock, game, Engine);
      return turn.involved ? turn.role : 'watch';
    }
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
    const lockSel = $('bbLockPlayerSel');
    if (lockSel && amis && amis.lineup) {
      const prevVal = cfg.lockPlayerId || lockSel.value;
      const opts = [
        ...(amis.pitchers && amis.pitchers[0] ? [{ id: amis.pitchers[0].id, name: amis.pitchers[0].name, pos: 'P' }] : []),
        ...amis.lineup.map((sl) => ({ id: sl.player.id, name: sl.player.name, pos: sl.pos || sl.player.pos || '' }))
      ];
      lockSel.innerHTML = opts.map((pl) => `<option value="${pl.id}">${pl.name}（${pl.pos}）</option>`).join('');
      if (prevVal && opts.some((pl) => pl.id === prevVal)) lockSel.value = prevVal;
      cfg.lockPlayerId = lockSel.value;
    }
    syncMenuControls();
  }
  function syncMenuControls() {
    if ($('bbLockRow')) $('bbLockRow').hidden = cfg.mode !== 'lock';
    if ($('bbUmpRow')) $('bbUmpRow').hidden = cfg.mode === 'derby';
    if ($('bbFieldRow')) $('bbFieldRow').hidden = cfg.mode === 'cpu' || cfg.mode === 'derby';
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

  function startMatch(onlineOpts) {
    _lastScoreKey = ''; _lastBatKey = ''; _lastPitchKey = ''; // 新的一場一定重畫計分板與球員卡
    const isOnlineOpts = Boolean(onlineOpts && typeof onlineOpts === 'object' && !(typeof Event !== 'undefined' && onlineOpts instanceof Event) && (onlineOpts.seed != null || onlineOpts.oppKey != null));
    if (isOnlineOpts) {
      if (onlineOpts.oppKey) cfg.oppKey = onlineOpts.oppKey;
      if (onlineOpts.innings) cfg.innings = onlineOpts.innings;
      if (onlineOpts.difficulty) cfg.difficulty = onlineOpts.difficulty;
      cfg.mode = '1p';
    }
    st.onlineSeed = (isOnlineOpts && onlineOpts.seed) || null;
    if (Sound) { Sound.unlock(); Sound.preloadGameAudio(); Sound.startCrowdAmbience(); }
    if (Music) { Music.stopMenuBgm(); Music.preloadGameJingles(); }
    if (Log) Log.clearLog();
    ensure3DDirector().then((d3) => {
      if (d3 && game) {
        if (d3.prebakePortraits) d3.prebakePortraits(game);
        syncHud();
        draw(performance.now());
      }
    });
    const amisTeam = Data.loadSavedAmisLineup(db);
    const oppTeam = Data.buildOpponentTeam(db, cfg.oppKey, amisTeam);
    if (onlineCtrl && onlineCtrl.isOnlineMatch()) cfg.fieldingMode = 'auto';
    const matchSeed = st.onlineSeed != null ? st.onlineSeed : (Date.now() & 0x7fffffff);
    game = Engine.createGame({
      awayTeam: oppTeam, homeTeam: amisTeam, innings: cfg.innings, seed: matchSeed
    });
    st.onlineSeq = 0;
    if (onlineCtrl && onlineCtrl.barrier) onlineCtrl.barrier.reset();
    st.absTx = null; st.absProceed = null;
    game.teams.away.substitutions = oppTeam.substitutions || [];
    game.teams.home.substitutions = [];
    st.eventLedger = V9 ? V9.createEventLedger('AMIS') : null;
    st.challengesLeft = { home: 2, away: 2 };
    st.lastUmpCall = null; st.challengeWindowT = 0;
    st.pickoffAttempts = 0; st.stealPenalty = 0;
    st.catcherPlan = null; st.catcherSigned = false; st.lastFraming = null;
    st.playerLock = null; st.derby = null;
    if (cfg.mode === 'derby' && V9) {
      game.half = 'bottom';
      st.derby = V9.createDerbyState(Engine.getCurrentBatter(game).player, 10);
    } else if (cfg.mode === 'lock' && V9) {
      const allHome = [
        ...amisTeam.lineup.map((sl) => Object.assign({}, sl.player, { pos: sl.pos || sl.player.pos })),
        ...(amisTeam.pitchers || []).map((pi) => Object.assign({}, pi, { pos: 'P' }))
      ];
      const target = allHome.find((pl) => pl.id === cfg.lockPlayerId) || allHome[0];
      st.playerLock = V9.createPlayerLock('home', target);
    }
    Object.assign(st, {
      phase: 'intro', paused: false, batterExpanded: false, swingMode: 'normal', stealQueued: false,
      selectedPitchIdx: 0, cursorX: 0, cursorY: 0, targetCursorX: 0, targetCursorY: 0, aimX: 0, aimY: 0,
      pitchMeterActive: false, pitchMeterPos: 0.5, activePitch: null, fieldAnim: null, introTimer: 3.2,
      controlRole: getControlRole(), earlyHint: null, earlyHintShownThisPA: false, lastPaKey: '',
      showTimingRing: cfg.timingRing, easyHintDot: cfg.difficulty === 'easy', difficulty: cfg.difficulty,
      lastIntroBatter: '', batterIntroT: 0, swallowRelease: false, inputCooldownUntil: 0, transT: 0, transDone: null, chyronAge: 0,
      zoneGridCollapsed: true, zoneSelectedCell: 5, pitchHistoryByPitcher: {},
      pitchDataCard: null, pitchDataTimer: 0
    });
    try {
      if (root.localStorage && root.localStorage.getItem('amis_bb_field_tutorial_seen') === '1') {
        st.fieldTutorialShown = true;
      }
    } catch (e) {}
    hideBanner();
    $('bbCpuBar').hidden = cfg.mode !== 'cpu';
    ['bbPauseOverlay', 'bbHandoffOverlay', 'bbBullpenOverlay', 'bbReplayBtn', 'bbPitchDataCard'].forEach((id) => { if ($(id)) $(id).hidden = true; });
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
    // 比賽配樂：全壘打大賽 / 滿壘 / 後半局緊繃比分放關鍵熱血曲，其餘依攻守放應援團或球場音樂
    if (Music && Music.startGameBgm) {
      const basesLoaded = Boolean(game.bases && game.bases[0] && game.bases[1] && game.bases[2]);
      const lateClose = game.inning >= Math.max(2, (game.totalInnings || 9) - 2) && Math.abs((game.teams.home.score || 0) - (game.teams.away.score || 0)) <= 2;
      const bgmKind = (cfg.mode === 'derby' || basesLoaded || lateClose) ? 'clutch' : (Engine.getOffenseKey(game) === 'home' ? 'cheer' : 'stadium');
      Music.startGameBgm(bgmKind);
      const rallyKey = `${game.inning}_${game.half}`;
      if (Sound && Sound.playOrganCharge && st.lastOrganKey !== rallyKey && (basesLoaded || ((game.outs || 0) === 2 && game.bases && (game.bases[1] || game.bases[2])))) {
        st.lastOrganKey = rallyKey;
        Sound.playOrganCharge();
      }
    }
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
    st.pickoffAttempts = 0; st.stealPenalty = 0;
    st.catcherSigned = false;
    if (st.controlRole === 'catcher' && V9) {
      st.catcherPlan = V9.createCatcherPlan(pitcher, game, game.rng, pList);
      st.selectedPitchIdx = st.catcherPlan.pitchIdx;
      st.aimX = st.catcherPlan.targetX;
      st.aimY = st.catcherPlan.targetY;
    } else {
      st.catcherPlan = null;
    }
    syncHud();
    if (st.controlRole !== 'pitch' && st.controlRole !== 'catcher') {
      const fastWatch = (cfg.mode === 'lock' && st.controlRole === 'watch');
      st.betweenTimer = (fastWatch ? 0.12 : (cfg.mode === 'cpu' ? (0.45 / cfg.cpuSpeed) : 0.60)) + (st.batterIntroT > 0 && !fastWatch ? st.batterIntroT : 0);
      st.phase = 'between';
    }
  }
  let _lastScoreKey = '', _lastBatKey = '', _lastPitchKey = '';
  function syncHud() {
    if (!game) return;
    if (Sound && Sound.updateCrowdSituation) Sound.updateCrowdSituation(game);
    const bStr = [0, 1, 2].map((i) => (game.bases[i] ? '1' : '0')).join('');
    const A = game.teams.away, H = game.teams.home;
    const sKey = `${A.shortName}_${H.shortName}_${game.inning}_${game.half}_${game.outs}_${game.balls}_${game.strikes}_${A.score}_${H.score}_${A.hits}_${H.hits}_${A.errors}_${H.errors}_${bStr}_${game.finished}`;
    if (sKey !== _lastScoreKey) {
      _lastScoreKey = sKey;
      Hud.renderScoreboard($('bbScoreboard'), game);
    }
    const curBat = Engine.getCurrentBatter(game);
    const batStats = curBat ? (Engine.getOffense(game).batterStats || []).find((x) => x.id === curBat.player.id) : null;
    const portraitsReady = Boolean(root.BBPortraits); // 頭像模組晚一點才載入，載入後要重畫一次
    const batKey = `${portraitsReady}_${curBat ? curBat.player.id : ''}_${st.batterExpanded}_${batStats ? `${batStats.ab}_${batStats.h}_${batStats.hr}` : ''}_${game.half}`;
    if (batKey !== _lastBatKey) {
      _lastBatKey = batKey;
      Hud.renderBatterCard($('bbBatterCard'), game, st.batterExpanded);
    }
    const pitcher = Engine.getCurrentPitcher(game);
    st.activePitcher = pitcher;
    const pList = Phys.getPitchList(pitcher);
    const sel = pList[st.selectedPitchIdx] || pList[0];
    st.activePitchChoice = sel;
    const isPitchOrCatcher = st.controlRole === 'pitch' || st.controlRole === 'catcher';
    const pKey = `${portraitsReady}_${pitcher ? `${pitcher.id}_${pitcher.pitches}_${Math.round(pitcher.stamina || 0)}` : ''}_${sel ? sel.name : ''}_${isPitchOrCatcher}`;
    if (pKey !== _lastPitchKey) {
      _lastPitchKey = pKey;
      Hud.renderPitcherCard($('bbPitcherCard'), game, sel ? sel.name : '直球', isPitchOrCatcher);
    }
    $('bbBatActions').hidden = st.controlRole !== 'bat';
    $('bbPitchActions').hidden = !isPitchOrCatcher;
    if ($('bbPitchBtn')) {
      $('bbPitchBtn').textContent = st.controlRole === 'catcher'
        ? (st.catcherSigned ? '移動滑鼠接捕 Framing' : '下達配球暗號 (空白鍵)')
        : '按住投球 (空白鍵)';
    }
    $('bbPowerBtn').setAttribute('aria-pressed', String(st.swingMode === 'power'));
    $('bbBuntBtn').setAttribute('aria-pressed', String(st.swingMode === 'bunt'));
    $('bbStealBtn').disabled = !Boolean(game.bases[0] || game.bases[1]);
    $('bbStealBtn').setAttribute('aria-pressed', String(st.stealQueued));
    const isDefReady = (st.controlRole === 'pitch' || st.controlRole === 'catcher') && st.phase === 'ready' && cfg.mode !== 'derby' && !(onlineCtrl && onlineCtrl.isOnlineMatch());
    const defBar = $('bbDefTactics');
    if (defBar) {
      defBar.hidden = !isDefReady;
      const baseLbl = ['一壘', '二壘', '三壘'];
      defBar.querySelectorAll('[data-pickoff]').forEach((b) => {
        const bi = Number(b.dataset.pickoff);
        const runner = game.bases && game.bases[bi];
        b.hidden = !Boolean(runner);
        if (runner) {
          const spd = (runner.batting && runner.batting.spd) || 65;
          const baseLead = 2.4 + ((spd - 40) / 60) * 1.4 - Math.min(2, st.pickoffAttempts || 0) * 0.45;
          const leadM = Math.max(1.8, Math.min(4.2, baseLead)).toFixed(1);
          b.textContent = `牽制${baseLbl[bi]}・離壘 ${leadM}m (Shift+${bi + 1})`;
        }
      });
    }
    const catBar = $('bbCatcherBar');
    if (catBar) {
      const showCat = st.controlRole === 'catcher' && st.catcherPlan;
      catBar.hidden = !showCat;
      if (showCat) {
        catBar.textContent = st.catcherSigned
          ? '已下達暗號！移動滑鼠手套精準接捕 Framing'
          : `捕手配球建議：${st.catcherPlan.pitchName}｜按 1–4 換球種・點畫面或空白鍵下暗號`;
      }
    }
    const dBar = $('bbDerbyBar');
    if (dBar) {
      dBar.hidden = !(cfg.mode === 'derby' && st.derby);
      if (cfg.mode === 'derby' && st.derby) {
        dBar.textContent = `全壘打大賽｜全壘打 ${st.derby.hrs}｜出局 ${st.derby.outs}/${st.derby.maxOuts}｜最遠 ${st.derby.longestM}m｜最高初速 ${st.derby.maxExitKmh} km/h`;
      }
    }
    if ($('bbChallengeBtn')) {
      const chalTeam = st.absTx && st.absTx.teamKey;
      const remChal = (st.challengesLeft && st.challengesLeft[chalTeam] != null) ? st.challengesLeft[chalTeam] : 0;
      const canChal = Boolean(chalTeam && remChal > 0 && st.challengeWindowT > 0 && st.lastUmpCall && st.lastUmpCall.challengeable);
      $('bbChallengeBtn').hidden = !canChal;
      if (canChal) $('bbChallengeBtn').textContent = `電子挑戰・剩 ${remChal} 次 (C)`;
    }
    const zEl = $('bbZoneWidget');
    if (zEl && Hud && Hud.renderZoneGridWidget) {
      const showZone = (st.controlRole === 'pitch' || st.controlRole === 'bat') &&
        st.phase !== 'intro' && st.phase !== 'fielding' && st.phase !== 'transition' && st.phase !== 'end' && st.phase !== 'menu';
      zEl.hidden = !showZone;
      if (showZone) {
        const pid = pitcher ? pitcher.id : 'p';
        const hist = (st.pitchHistoryByPitcher && st.pitchHistoryByPitcher[pid]) || [];
        Hud.renderZoneGridWidget(zEl, {
          isPitcher: st.controlRole === 'pitch',
          collapsed: Boolean(st.zoneGridCollapsed),
          history: hist,
          aimX: st.aimX,
          aimY: st.aimY,
          selectedCell: st.zoneSelectedCell || 0
        });
      }
    }
    syncFieldingPads(); syncTimingAndReplayUi();
  }
  function markFieldTutorialSeen() {
    st.fieldTutorialShown = true;
    try { if (root.localStorage) root.localStorage.setItem('amis_bb_field_tutorial_seen', '1'); } catch (e) {}
    if ($('bbFieldTutorial')) $('bbFieldTutorial').hidden = true;
  }
  function syncFieldingPads() {
    const sess = st.phase === 'fielding' ? st.fieldingSession : null;
    const isDef = Boolean(sess && sess.isPlayerDefense), isOff = Boolean(sess && sess.isPlayerOffense);
    if ($('bbFieldPad')) $('bbFieldPad').hidden = !isDef;
    if ($('bbThrowPad')) $('bbThrowPad').hidden = !isDef;
    if ($('bbRunnerPad')) $('bbRunnerPad').hidden = !isOff;
    if ($('bbFieldTutorial')) $('bbFieldTutorial').hidden = !(isDef && !st.fieldTutorialShown && !sess.caughtOnce);
    ['bbActionCluster', 'bbBatterCard', 'bbPitcherCard', 'bbZoneWidget'].forEach((id) => { if ($(id)) $(id).hidden = isDef || isOff || (id === 'bbZoneWidget' && st.controlRole !== 'pitch' && st.controlRole !== 'bat'); });
    if ($('bbThrowFill') && isDef) $('bbThrowFill').style.width = `${Math.round(Math.min(1, (sess.input.chargeTime || 0) / 0.85) * 100)}%`;
    if (isDef && Fielding && Fielding.getRecommendedThrowBase) {
      const recBase = Fielding.getRecommendedThrowBase(sess);
      const baseNames = { 1: '一壘', 2: '二壘', 3: '三壘', 4: '本壘' };
      document.querySelectorAll('#bbThrowPad [data-throw-base]').forEach((btn) => {
        const isRec = Number(btn.dataset.throwBase) === recBase;
        btn.classList.toggle('is-recommended', isRec);
        const tag = btn.querySelector('.bb-rec-tag');
        if (tag) tag.hidden = !isRec;
      });
      if ($('bbSmartThrowBtn')) $('bbSmartThrowBtn').textContent = `傳${baseNames[recBase] || '一壘'}・建議 (空白)`;
    }
    if (isOff && $('bbRunnerSelectRow') && sess) {
      const row = $('bbRunnerSelectRow');
      const bLabels = ['本壘', '1B', '2B', '3B', '得分'];
      const activeRunners = sess.runners.map((r, i) => ({ r, i })).filter(({ r }) => !r.out && !r.scored);
      const chips = [`<button type="button" class="bb-runner-chip${sess.selectedRunnerIdx < 0 ? ' is-selected' : ''}" data-sel-runner="-1">全體跑者</button>`];
      activeRunners.forEach(({ r, i }) => {
        const cls = (sess.selectedRunnerIdx === i ? ' is-selected' : '') + (r.inRundown ? ' is-rundown' : '');
        const tag = r.inRundown ? '・夾殺中!' : '';
        chips.push(`<button type="button" class="bb-runner-chip${cls}" data-sel-runner="${i}">${bLabels[r.fromBase] || ''} ${r.name}${tag}</button>`);
      });
      const html = chips.join('');
      if (row.dataset.lastHtml !== html) {
        row.innerHTML = html;
        row.dataset.lastHtml = html;
      }
    }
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
    st.lastUmpCall = null; st.challengeWindowT = 0; st.absTx = null;
    st.activePitch = pitch; st.activePitchChoice = pitchChoice; st.activePitcher = pitcher;
    st.windupT = 0.001; st.pitchFlightT = -1; st.swingAnimT = 0; st.swingTriggered = false; st.waitingImpact = false;
    st.pendingSwingInput = null; st.phase = 'windup'; st.pitchDataTimer = 0; st.pitchDataCard = null; if ($('bbPitchDataCard')) $('bbPitchDataCard').hidden = true;
    if (Replay) {
      Replay.startPitch({
        pitchName: pitch.name, speedKmh: pitch.speedKmh, startX: pitch.startX, startY: pitch.startY,
        endX: pitch.endX, endY: pitch.endY, breakX: pitch.breakX, breakY: pitch.breakY,
        batterName: batter.name, pitcherName: pitcher.name
      });
    }
    if (st.controlRole !== 'bat') {
      if (onlineCtrl && onlineCtrl.isOnlineMatch()) {
        // 線上對手打擊中：等待遠端傳回 swing_commit，若未揮棒則進壘自動判好壞球
        st.pendingSwingInput = null;
      } else {
        const plan = Cpu.chooseSwing(game, pitch, cfg.difficulty);
        plan.precomputedPitch = pitch;
        st.pendingSwingInput = plan;
      }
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
    /* BB_LAB_V7 */
    if(root.BBBatting && root.BBLabBridge && root.BBLabBridge.mode()===5 && (new URLSearchParams(root.location.search).get('bbClassic')!=='1' && new URLSearchParams(root.location.search).get('bbBat')!=='0')){
      const flight=(st.activePitch.flightTime||.64)/Math.max(.45,cfg.pitchSpeed)/(cfg.difficulty==='easy'?.85:1);
      st.activePitch.labContactInput={cursorX:st.cursorX,cursorY:st.cursorY,offsetMs:(st.pitchFlightT-idealT)*flight*1000,difficulty:cfg.difficulty};
    }
    st.pendingSwingInput = {
      swung: true, cursorX: effX, cursorY: effY, rawCursorX: st.cursorX, rawCursorY: st.cursorY,
      timingError, mode: st.swingMode, steal: st.stealQueued, precomputedPitch: st.activePitch
    };
    if (onlineCtrl && onlineCtrl.isOnlineMatch()) {
      onlineCtrl.send({
        type: 'swing_commit',
        seq: st.onlineSeq || 0,
        swung: true, cursorX: effX, cursorY: effY, rawCursorX: st.cursorX, rawCursorY: st.cursorY,
        timingError, mode: st.swingMode, steal: st.stealQueued,
        labContactInput: st.activePitch && st.activePitch.labContactInput ? Object.assign({}, st.activePitch.labContactInput) : null
      });
    }
    if (Sound) Sound.playSwing();
  }

  function makeSwingFeedback(swingInput, pitch, swingRes) {
    if (!swingInput || !swingInput.swung || !pitch) return null;
    if(swingRes && swingRes.feedback){const f=swingRes.feedback;return {x:swingInput.rawCursorX??swingInput.cursorX,y:swingInput.rawCursorY??swingInput.cursorY,timing:f.timing+' '+Math.abs(f.offsetMs)+'ms',contact:swingRes.outcome==='whiff'?'揮空':f.location,color:f.quality>.8?'#ffd84d':'#7dd3fc',t:.001};}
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
    }, {
      onContact: (meta) => {
        if (!Sound) return;
        if (meta && meta.isHR) Sound.playHomeRun();
        else Sound.playHit((meta && meta.exitVelo) || 140, false);
      }
    });
    if ($('bbReplayBtn')) $('bbReplayBtn').hidden = true;
  }

  function settleCurrentPitch() {
    const preSnap = Fielding ? Fielding.capturePrePitchSnapshot(game) : null;
    const prevBases = game.bases.slice(), prevHalf = game.half, prevInning = game.inning;
    const batterName = Engine.getCurrentBatter(game).player.name;
    const swingInput = st.pendingSwingInput || { swung: false, steal: st.stealQueued, precomputedPitch: st.activePitch };
    swingInput.stealPenalty = st.stealPenalty || 0; st.stealPenalty = 0;
    /* BB_LAB_V5 */
    const lab5 = root.BBLabBridge && root.BBLabBridge.mode() === 5 && root.BBManual;
    if(lab5 && Fielding && cfg.mode !== 'cpu' && cfg.fieldingMode === 'manual' && ['pitch','bat'].includes(st.controlRole)) swingInput.deferFielding = true;
    if (st.controlRole === 'catcher' && V9 && st.activePitch) {
      st.lastFraming = V9.evaluateCatcherFrame(st.activePitch, st.cursorX, st.cursorY);
      // 透過正式引擎事件結算捕逸（更新局分、投手失分、再見與紀錄），不直接改 score
      if (st.lastFraming.passedBall) st.activePitch.passedBall = true;
    } else {
      st.lastFraming = null;
    }
    let authUmpCall = null;
    let preAbsSnap = null;
    if (V9 && !swingInput.swung && cfg.mode !== 'derby' && !(st.activePitch && st.activePitch.isHbp)) {
      authUmpCall = V9.evaluateUmpireCall(st.activePitch, {
        umpireMode: onlineCtrl && onlineCtrl.isOnlineMatch() ? 'abs' : cfg.umpireMode,
        framingScore: st.lastFraming ? st.lastFraming.framingScore : 0,
        rng: game.rng
      });
      swingInput.calledStrike = authUmpCall.calledStrike;
      if (authUmpCall.challengeable && authUmpCall.isBorderline && Engine.captureStateSnapshot) {
        preAbsSnap = Engine.captureStateSnapshot(game);
      }
    }
    const res = Engine.resolvePitch(game, st.activePitchChoice, st.activePitch.aimX, st.activePitch.aimY, swingInput);
    if (res && res.pitch && st.activePitcher) {
      const pid = st.activePitcher.id || 'p';
      if (!st.pitchHistoryByPitcher) st.pitchHistoryByPitcher = {};
      if (!st.pitchHistoryByPitcher[pid]) st.pitchHistoryByPitcher[pid] = [];
      const arr = st.pitchHistoryByPitcher[pid];
      arr.push({
        seq: arr.length + 1,
        pitchName: res.pitch.name,
        endX: res.pitch.endX,
        endY: res.pitch.endY,
        isStrike: Boolean(res.pitch.isStrike),
        speedKmh: res.pitch.speedKmh
      });
      if (Phys && Phys.estimatePitchTelemetry && Hud && Hud.renderPitchDataCard) {
        // Cosmetic telemetry must not alter simulation/rollback randomness.
        st.pitchDataCard = Phys.estimatePitchTelemetry(res.pitch, st.activePitcher, Math.random);
        st.pitchDataTimer = 3.0;
        Hud.renderPitchDataCard($('bbPitchDataCard'), st.pitchDataCard);
      }
    }
    const playId = st.eventLedger ? st.eventLedger.nextPlayId(prevInning, prevHalf) : '';
    if (st.eventLedger) {
      const lp = res.pitch && res.pitch.labPitch;
      st.eventLedger.recordEvent({
        playId, inning: prevInning, half: prevHalf,
        batter: batterName, pitcher: st.activePitcher ? st.activePitcher.name : '',
        pitchType: res.pitch ? res.pitch.name : '',
        releaseKmh: res.pitch ? res.pitch.speedKmh : '',
        plateKmh: lp && lp.plateKmh ? lp.plateKmh : '',
        exitKmh: res.swing && res.swing.exitVelo ? res.swing.exitVelo : '',
        launchDeg: res.swing && res.swing.launchAngle != null ? res.swing.launchAngle : '',
        distanceM: res.swing && res.swing.distanceM ? res.swing.distanceM : '',
        outcome: res.play ? res.play.type : '',
        badge: res.field ? res.field.result : (res.play ? res.play.type : ''),
        outs: game.outs,
        bases: [0, 1, 2].map((i) => (game.bases[i] ? String(i + 1) : '-')).join(''),
        score: `${game.teams.away.score}:${game.teams.home.score}`,
        umpireCall: cfg.umpireMode,
        framingScore: st.lastFraming ? st.lastFraming.framingScore : ''
      });
    }
    const challengedSide = authUmpCall && authUmpCall.calledStrike ? (prevHalf === 'top' ? 'away' : 'home') : (prevHalf === 'top' ? 'home' : 'away');
    const humanCanChallenge = authUmpCall && (authUmpCall.calledStrike ? st.controlRole === 'bat' : ['pitch','catcher'].includes(st.controlRole));
    if (humanCanChallenge && (st.challengesLeft[challengedSide] || 0) > 0 && authUmpCall.challengeable && preAbsSnap && res && res.play && ['strike', 'ball', 'strikeout', 'walk', 'dropped_third_strike'].includes(res.play.type)) {
      st.lastUmpCall = authUmpCall;
      st.absTx = {
        snap: preAbsSnap,
        teamKey: challengedSide,
        prevHalf, prevInning,
        pitchChoice: st.activePitchChoice,
        pitch: res.pitch || st.activePitch,
        swingInput: Object.assign({}, swingInput),
        playId
      };
      st.challengeWindowT = 3.5;
    } else {
      st.lastUmpCall = null;
      st.absTx = null;
      st.challengeWindowT = 0;
    }
    if (onlineCtrl && onlineCtrl.isOnlineMatch() && onlineCtrl.getState && onlineCtrl.getState().role === 'host' && Engine.captureStateSnapshot) {
      st.onlineSeq = (st.onlineSeq || 0) + 1;
      const hash = `${game.inning}|${game.half}|${game.outs}|${game.balls}|${game.strikes}|${game.bases.map((b) => (b ? b.id : '-')).join(',')}|${game.teams.away.score}:${game.teams.home.score}`;
      if (onlineCtrl.barrier) onlineCtrl.barrier.commitHostDigest(st.onlineSeq, hash);
      onlineCtrl.send({ type: 'state_digest', seq: st.onlineSeq, hash, snapshot: Engine.captureStateSnapshot(game) });
    }
    if (cfg.mode === 'derby' && st.derby && V9) {
      const dRes = V9.recordDerbySwing(st.derby, swingInput.swung ? (res.swing || { outcome: 'whiff' }) : { outcome: 'take' });
      game.balls = 0; game.strikes = 0; game.outs = 0; game.bases = [null, null, null]; game.half = 'bottom';
      if (st.derby.finished) game.finished = true;
      Hud.renderChyron($('bbChyron'), dRes.isHR ? '全壘打大賽！' : '全壘打大賽', dRes.label, '', dRes.isHR ? 'hr' : 'info');
      if (dRes.isHR && Sound) Sound.playHomeRun();
      syncHud();
      if (st.derby.finished) { finishMatch(); return; }
      if (!dRes.isHR) { st.phase = 'between'; st.betweenTimer = 0.7; return; }
    }
    if (swingInput.swung && st.controlRole === 'bat') st.swingFeedback = makeSwingFeedback(swingInput, res.pitch, res.swing);
    if (res.stealResult && Sound) Sound.playSlide();

    const scoreTxt = `${game.teams.away.shortName} ${game.teams.away.score}:${game.teams.home.score} ${game.teams.home.shortName}`;
    const isInplay = Boolean(res.swing && res.swing.outcome === 'inplay' && res.field);
    if (Log && !res.deferred) {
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
        if (!res.deferred && (isHit || runs > 0)) Sound.surgeCrowd(isHR ? 1.0 : 0.65);
      }
      if (Music && !res.deferred) {
        if (isHR) Music.playHomeRunFanfare();
        else if (runs > 0) Music.playRunFanfare();
        else if (isHit) Music.playHitFanfare();
      }
      if (Replay) Replay.setOutcome({ label: res.deferred ? '場內球' : (isHR ? '全壘打' : res.field.label), batted: true, isHighlight: true, exitVelo: res.swing.exitVelo, isHR, runs, isWalkOff: Boolean(game.finished) });
      const sub = `初速 ${res.swing.exitVelo} km/h・飛行 ${res.swing.distanceM} 公尺`;
      const useInteractive = !isHR && Fielding && preSnap && cfg.mode !== 'cpu' && cfg.fieldingMode === 'manual' && (st.controlRole === 'pitch' || st.controlRole === 'bat'); // 電腦自動：守備、跑壘都交給電腦
      if (res.deferred || (!lab5 && useInteractive)) {
        if(!res.deferred) Fielding.restorePrePitchForManualFielding(game, preSnap);
        const isDef = st.controlRole === 'pitch' && cfg.fieldingMode === 'manual';
        st.fieldingSession = Fielding.createSession(game, res.swing, res.field, { playerDefense: isDef, playerOffense: st.controlRole === 'bat', difficulty: cfg.difficulty });
        if(res.deferred){
          root.BBManual.start(game,st.fieldingSession);
          st.fieldingSession.fallback=res.commitFallback;
          st.fieldingSession.labLog={playId,inning:prevInning,half:prevHalf,pitch:`${res.pitch.name} ${res.pitch.speedKmh} km/h`};
        }
        const bName = res.swing.battedType === 'grounder' ? '滾地球' : (res.swing.battedType === 'liner' ? '平飛球' : '飛球');
        Hud.renderChyron($('bbChyron'), isDef ? '手動守備' : '場內球', `${batterName} 擊出${bName}！`, sub, 'info');
        st.pitchMeterActive = false; st.fieldAnim = null; st.phase = 'fielding';
        const cvF = $('bbCanvas'); if (cvF) { const c2 = cvF.getContext('2d'); if (c2) c2.clearRect(0, 0, cvF.width, cvF.height); }
        syncHud(); return;
      }
      Hud.renderChyron($('bbChyron'), isHR ? '全壘打' : res.field.label, res.play.text, sub, isHR ? 'hr' : (isHit ? 'hit' : 'out'));
      st.fieldAnim = { t: 0, duration: isHR ? 2.6 : 1.75, swing: res.swing, field: res.field, prevBases, batterName, halfChanged: (game.half !== prevHalf || game.inning !== prevInning), isHighlight: true, runs, isWalkOff: Boolean(game.finished) };
      st.phase = 'fielding';
      if (director3D) {
        const bType = res.swing.battedType;
        const seqKind = isHR ? 'homerun' : (bType === 'grounder' ? 'grounder' : (bType === 'liner' ? 'liner' : 'fly'));
        director3D.startSequence(seqKind, { fielderPos: res.field.fielderPos, landing: res.field.landing, result: res.field.result, bases: res.field.bases, caughtInAir: res.field.caughtInAir, runsScored: runs, isAmisBat: prevHalf === 'bottom', exitVelo: res.swing.exitVelo, launchAngle: res.swing.launchAngle, sprayAngle: res.swing.sprayAngle, distanceM: res.swing.distanceM, hangTime: res.swing.hangTime }, cfg.mode === 'cpu' ? cfg.cpuSpeed : 1);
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
    const nonHitRuns = (res.play && res.play.runs) || 0;
    const isWalkOffNonHit = Boolean(game.finished && (nonHitRuns > 0 || ptype === 'walk' || ptype === 'hbp'));
    const isHighlight = ptype === 'strikeout' || ptype === 'steal_out' || nonHitRuns > 0 || isWalkOffNonHit;
    if (Replay) Replay.finishPitch({ label: isWalkOffNonHit ? '再見致勝分' : (badgeMap[ptype] || '投球'), batted: false, isHighlight, runs: nonHitRuns, isWalkOff: isWalkOffNonHit });
    Hud.renderChyron($('bbChyron'), badgeMap[ptype] || '播報', res.play.text, '', isHighlight ? 'out' : (ptype === 'walk' ? 'hit' : 'info'));
    if (st.absTx && st.challengeWindowT > 0) {
      st.phase = 'abs_wait';
      st.absProceed = () => afterPlayResolved(game.half !== prevHalf || game.inning !== prevInning, false);
      syncHud(); return;
    }
    const hasStealSeq = Boolean(res.stealResult) || ptype === 'steal_out';
    const nonHitSeq = hasStealSeq ? 'steal' : ((ptype === 'strikeout' || ptype === 'walk') ? ptype : null);
    if (director3D && nonHitSeq) {
      director3D.startSequence(nonHitSeq, { safe: Boolean(res.stealResult && res.stealResult.safe) }, cfg.mode === 'cpu' ? cfg.cpuSpeed : 1);
      const seqDur = director3D.getSequenceDuration ? director3D.getSequenceDuration() : 1.4;
      st.fieldAnim = { t: 0, duration: Math.max(0.55, seqDur + 0.15), field: { result: ptype }, halfChanged: (game.half !== prevHalf || game.inning !== prevInning), isHighlight };
      st.phase = 'fielding';
      syncHud();
      return;
    }
    syncHud();
    afterPlayResolved(game.half !== prevHalf || game.inning !== prevInning, isHighlight, { runs: nonHitRuns, isWalkOff: isWalkOffNonHit });
  }

  // ---- 轉場字卡 ----
  const POS_ZH = { P: '投手', C: '捕手', '1B': '一壘手', '2B': '二壘手', '3B': '三壘手', SS: '游擊手', LF: '左外野手', CF: '中外野手', RF: '右外野手', DH: '指定打擊' };
  function showBanner(kind, k, main, sub, portraitUrl) {
    const el = $('bbBanner');
    if (!el) return;
    el.className = `bb-banner is-${kind}`;
    el.querySelector('.bb-banner-k').textContent = k || '';
    el.querySelector('.bb-banner-main').textContent = main || '';
    el.querySelector('.bb-banner-sub').textContent = sub || '';
    const pEl = $('bbBannerPortrait');
    if (pEl) {
      if (portraitUrl) {
        pEl.innerHTML = `<img referrerpolicy="no-referrer" class="bb-portrait bb-portrait-banner" src="${portraitUrl}" alt="">`;
        pEl.hidden = false;
      } else {
        pEl.innerHTML = '';
        pEl.hidden = true;
      }
    }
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
    if (Music && Music.startGameBgm) {
      const lateClose = game.inning >= Math.max(2, (game.totalInnings || 9) - 2) && Math.abs((game.teams.home.score || 0) - (game.teams.away.score || 0)) <= 2;
      Music.startGameBgm((cfg.mode === 'derby' || lateClose) ? 'clutch' : (Engine.getOffenseKey(game) === 'home' ? 'cheer' : 'stadium'));
    }
  }
  // 下一棒上場：打者特寫＋左下名牌 2 秒
  function startBatterIntro() {
    const off = Engine.getOffense(game), slot = Engine.getCurrentBatter(game);
    if (!slot) return;
    const b = slot.player, order = (off.batterIdx % off.lineup.length) + 1;
    const bs = (off.batterStats || []).find((x) => x.id === b.id) || { ab: 0, h: 0, hr: 0 };
    const today = bs.ab ? `今日 ${bs.ab} 打數 ${bs.h} 安打${bs.hr ? `、${bs.hr} 支全壘打` : ''}` : '今天第一次上場打擊';
    const pUrl = (root.BBPortraits && b) ? root.BBPortraits.getUrl(b, off, 'batter') : '';
    showBanner('batter', `第 ${order} 棒・${POS_ZH[slot.pos] || slot.pos}・${b.bats === 'L' ? '左打' : '右打'}`, `#${b.number} ${b.name}`, today, pUrl);
    st.batterIntroT = cfg.mode === 'cpu' && cfg.cpuSpeed > 1 ? 0.9 : 2.0;
  }

  function afterPlayResolved(halfChanged, isHighlight, meta = {}) {
    if (Replay) Replay.finishPending(); // 打進場內的那一球：守備、跑壘都錄完了才收
    const runs = Number(meta.runs || 0);
    const isWalkOff = Boolean(meta.isWalkOff || (game && game.finished && (runs > 0 || isHighlight)));
    const proceed = () => {
      if (game.finished) { finishMatch(); return; }
      if (halfChanged) {
        // 攻守交換時自動重置回自動轉播視角，避免投球/觀賽時的視角帶入打擊變成第一人稱
        if (director3D && director3D.resetCameraMode) director3D.resetCameraMode();
        if (Sound) Sound.playInningChange();
        if (Music) Music.playInningInterlude();
        if (cfg.mode === '2p') { show2PHandoff(); return; }
        if (!(cfg.mode === 'cpu' && cfg.cpuSpeed > 2)) { startHalfTransition(() => enterReadyState()); return; }
      }
      enterReadyState();
    };
    const isCpuFast = cfg.mode === 'cpu' && cfg.cpuSpeed > 1;
    if (Replay && Replay.shouldAutoReplay({ isHighlight: Boolean(isHighlight || runs > 0 || isWalkOff), isWalkOff, runs }, isCpuFast)) {
      if (isWalkOff) {
        Hud.renderChyron($('bbChyron'), '關鍵致勝分重播', '再見關鍵一擊・慢動作重播後進入勝利慶祝', '', 'hr');
      } else if (runs > 0) {
        Hud.renderChyron($('bbChyron'), '關鍵得分重播', `本打席攻下 ${runs} 分・精彩畫面重播`, '', 'hit');
      }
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
    if (Sound && Sound.playWalkOffHorn && game && game.half === 'bottom' && game.winner === 'home') Sound.playWalkOffHorn();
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
    st.absTx = null; st.absProceed = null; st.lastUmpCall = null; st.challengeWindowT = 0;
    st.replayPendingAfter=null;
    if (Replay) Replay.stopPlayback();
    if (Sound) Sound.stopCrowdAmbience();
    if (Music) Music.stopGameBgm(); // 回到選單：不放音樂
    syncFieldingPads(); stopLoop();
    ['bbPauseOverlay', 'bbIntroOverlay', 'bbHandoffOverlay', 'bbReplayBtn'].forEach((id) => { if ($(id)) $(id).hidden = true; });
    setBodyInGame(false); renderMenu();
  }
  function doPickoff(baseIdx) {
    if (!V9 || !game || st.phase !== 'ready' || !['pitch','catcher'].includes(st.controlRole) || (onlineCtrl && onlineCtrl.isOnlineMatch())) return;
    const inning = game.inning, half = game.half;
    const res = Engine.applyPickoff(game, V9.resolvePickoff(game, baseIdx, st.pickoffAttempts, game.rng));
    if (!res) return;
    st.pickoffAttempts += 1;
    st.stealPenalty = res.outcome === 'safe' ? res.stealPenalty : 0;
    if (Sound) { if (Sound.playPickoffSnap) Sound.playPickoffSnap(res.outcome); else if (res.outcome === 'out') Sound.playStrikeout(); else if (res.outcome === 'error') Sound.playFoul(); else Sound.playStrike(); }
    if (Log) Log.pushEntry({ inning, half, badge: res.badge, text: res.text, score: `${game.teams.away.shortName} ${game.teams.away.score}:${game.teams.home.score} ${game.teams.home.shortName}` });
    Hud.renderChyron($('bbChyron'), res.badge, res.text, '', res.outcome === 'out' ? 'out' : 'info');
    syncHud();
    // 牽制演出與重播：牽制出局自動錄製並觸發慢動作重播
    if (director3D && director3D.playPickoffSequence) {
      if (Replay) {
        // 原本呼叫的 Replay.beginPlay 不存在，改用 startPitch 開一段錄影（2026-12-14）
        Replay.startPitch({ pitchName: res.badge, pitcherName: (Engine.getCurrentPitcher(game) || {}).name || '' });
        Replay.setOutcome({ label: res.badge, batted: false, isHighlight: res.outcome === 'out' }); // 牽制沒有擊球，不做擊球對齊
      }
      director3D.playPickoffSequence({ baseIdx, outcome: res.outcome });
      st.phase = 'fielding';
      st.fieldAnim = { duration: 1.42, t: 0, halfChanged: Boolean(res.halfEnded), isHighlight: res.outcome === 'out' };
      return;
    }
    if (res.halfEnded || game.finished) afterPlayResolved(res.halfEnded, res.outcome === 'out');
  }

  function doIntentionalWalk() {
    if (!game || st.phase !== 'ready' || !['pitch','catcher'].includes(st.controlRole) || (onlineCtrl && onlineCtrl.isOnlineMatch())) return;
    const inning = game.inning, half = game.half;
    const res = Engine.intentionalWalk(game);
    if (!res) return;
    if (Sound) Sound.playWalk();
    if (Log) Log.pushEntry({ inning, half, badge: '故意四壞', text: res.text, score: `${game.teams.away.shortName} ${game.teams.away.score}:${game.teams.home.score} ${game.teams.home.shortName}` });
    Hud.renderChyron($('bbChyron'), '故意四壞', res.text, '', 'info');
    syncHud(); afterPlayResolved(res.halfEnded, false);
  }

  function doAbsChallenge() {
    if (!V9 || !game || !st.lastUmpCall || st.challengeWindowT <= 0) return;
    if (st.phase !== 'abs_wait' || !st.absTx) return;
    const teamKey = st.absTx.teamKey;
    const rem = st.challengesLeft[teamKey] ?? 0;
    const res = V9.challengeUmpireCall(st.lastUmpCall, rem);
    if (!res.allowed) return;
    st.challengesLeft[teamKey] = res.remaining;
    st.challengeWindowT = 0;
    if (res.overturned) {
      if (st.absTx && Engine.restoreStateSnapshot) {
        Engine.restoreStateSnapshot(game, st.absTx.snap);
        const reSwing = Object.assign({}, st.absTx.swingInput, {
          precomputedPitch: st.absTx.pitch,
          calledStrike: res.trueStrike
        });
        const reRes = Engine.resolvePitch(game, st.absTx.pitchChoice, st.absTx.pitch.aimX, st.absTx.pitch.aimY, reSwing);
        if (st.eventLedger && st.eventLedger.updateEvent && st.absTx.playId && reRes && reRes.play) {
          st.eventLedger.updateEvent(st.absTx.playId, {
            outcome: reRes.play.type,
            badge: reRes.play.type,
            outs: game.outs,
            bases: [0, 1, 2].map((i) => (game.bases[i] ? String(i + 1) : '-')).join(''),
            score: `${game.teams.away.score}:${game.teams.home.score}`,
            absOverturned: true
          });
        }
      }
      if (Sound) { if (Sound.playAbsChime) Sound.playAbsChime(true); else Sound.playStrikeout(); }
    } else if (Sound) {
      if (Sound.playAbsChime) Sound.playAbsChime(false); else Sound.playBall();
    }
    if (Log) {
      const scoreTxt = `${game.teams.away.shortName} ${game.teams.away.score}:${game.teams.home.score} ${game.teams.home.shortName}`;
      Log.pushEntry({ inning: game.inning, half: game.half, badge: 'ABS挑戰', text: res.label, score: scoreTxt });
    }
    Hud.renderChyron($('bbChyron'), 'ABS 電子挑戰', res.label, '', res.overturned ? 'hr' : 'info');
    st.lastUmpCall = null;
    st.absTx = null;
    syncHud();
    const proceed = st.absProceed; st.absProceed = null;
    if (proceed) proceed();
  }

  function triggerCatcherSign() {
    if (st.controlRole !== 'catcher' || st.phase !== 'ready' || st.catcherSigned) return;
    st.catcherSigned = true;
    const pitcher = Engine.getCurrentPitcher(game);
    const pList = Phys.getPitchList(pitcher);
    const choice = pList[st.selectedPitchIdx] || pList[0];
    syncHud();
    launchPitch(choice, st.aimX, st.aimY, 0.22);
  }

  function exportTelemetryCsv() {
    if (!st.eventLedger) return;
    const csv = st.eventLedger.buildCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'amis-baseball-telemetry.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function instantFinishCpuGame() {
    if (!game || game.finished || cfg.mode !== 'cpu') return;
    st.replayPendingAfter=null; if(Replay)Replay.stopPlayback();
    let guard = 0;
    while (!game.finished && guard < 1200) {
      guard++; Cpu.maybeChangePitcher(game, Engine);
      const pPlan = Cpu.choosePitch(game, cfg.difficulty), pitcher = Engine.getCurrentPitcher(game), batter = Engine.getCurrentBatter(game).player;
      const pitch = Phys.computePitch(pitcher, Object.assign({}, pPlan.pitchChoice, { batterBats: batter.bats }), pPlan.aimX, pPlan.aimY, Engine.getPitcherStaminaRatio(game), game.rng);
      const sPlan = Cpu.chooseSwing(game, pitch, cfg.difficulty); sPlan.precomputedPitch = pitch;
      Engine.resolvePitch(game, pPlan.pitchChoice, pPlan.aimX, pPlan.aimY, sPlan);
    }
    if(game.finished)finishMatch();else{enterReadyState();Hud.renderChyron($('bbChyron'),'模擬暫停','已完成 1,200 球，尚未完賽，可再按直接看結果。','','info');}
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
    if (st.challengeWindowT > 0) {
      st.challengeWindowT = Math.max(0, st.challengeWindowT - rawDt);
      if (st.challengeWindowT <= 0) {
        st.absClosedAt = performance.now();
        if ($('bbChallengeBtn')) $('bbChallengeBtn').hidden = true;
      }
    }
    if (st.phase === 'abs_wait') {
      if (st.challengeWindowT <= 0) {
        st.lastUmpCall = null; st.absTx = null;
        const proceed = st.absProceed; st.absProceed = null;
        if (proceed) proceed();
      }
      return;
    }
    if (st.pitchDataTimer > 0) {
      st.pitchDataTimer = Math.max(0, st.pitchDataTimer - rawDt);
      if (st.pitchDataTimer <= 0 && $('bbPitchDataCard')) $('bbPitchDataCard').hidden = true;
    }
    // 1. 鍵盤移動游標／瞄準
    const moveSpd = 2.6 * rawDt;
    let dx = 0, dy = 0;
    if (st.keysDown.has('ArrowLeft') || st.keysDown.has('KeyA')) dx -= moveSpd;
    if (st.keysDown.has('ArrowRight') || st.keysDown.has('KeyD')) dx += moveSpd;
    if (st.keysDown.has('ArrowUp') || st.keysDown.has('KeyW')) dy += moveSpd;
    if (st.keysDown.has('ArrowDown') || (st.controlRole !== 'bat' && st.keysDown.has('KeyS'))) dy -= moveSpd;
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
      if (onlineCtrl && onlineCtrl.isOnlineMatch() && st.controlRole === 'bat') {
        return; // 等待線上對手投球
      }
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
      // 讓投球飛行時間與揮棒擊球點（0.44 * 0.36s = 0.1584s）自然同步，不靠最後 0.15s 硬拉
      const swingContactSec = 0.44 * 0.36;
      const cpuSwingStart = Math.max(0.50, 1 - swingContactSec / Math.max(0.24, flightDur));
      if (st.swingTriggered && st.swingAnimT < 0.44 && st.pitchFlightT > 0.72) {
        const remSwingSec = Math.max(0.016, (0.44 - st.swingAnimT) * 0.36);
        const remFlight = Math.max(0.001, 1.0 - st.pitchFlightT);
        const syncedStep = Math.min(dt / flightDur, (remFlight / remSwingSec) * rawDt);
        st.pitchFlightT = Math.min(0.995, st.pitchFlightT + syncedStep);
      } else {
        st.pitchFlightT += dt / flightDur;
      }
      if (st.controlRole !== 'bat' && st.pendingSwingInput && st.pendingSwingInput.swung && !st.swingTriggered && st.pitchFlightT >= cpuSwingStart) {
        st.swingTriggered = true; st.swingAnimT = 0.001;
        if (Sound) Sound.playSwing();
      }
      if (st.pitchFlightT >= 1.0 || (st.swingTriggered && st.waitingImpact && st.swingAnimT >= 0.44)) {
        if (st.swingTriggered && st.swingAnimT < 0.44) { st.waitingImpact = true; return; }
        st.pitchFlightT = 1.0;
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
      /* BB_LAB_V6 */
      if (root.BBTactics && root.BBTactics.enabled(sess) && root.BBFixedStep) {
        root.BBFixedStep.advance(sess.fixedClock||(sess.fixedClock={}),rawDt,h=>{
          Fielding.step(sess,h,game);return !sess.finished;
        });
      } else Fielding.step(sess, rawDt, game);
      if (sess.caughtOnce && !st.fieldTutorialShown) markFieldTutorialSeen();
      syncFieldingPads();
      if (sess.finished) {
        let committed;
        if(sess.ledger){
          try { committed=root.BBManual.commit(game,sess,Engine); }
          catch(err){
            if(sess.ledger.committing || sess.ledger.committed) throw err;
            console.warn('[BBLab5] Invalid manual ledger; applying one automatic result',err);
            const f=sess.fallback();
            committed={badge:f.field.label,text:f.play.text+'（自動判定備援）',tone:f.field.bases>0?'hit':'out',halfEnded:f.play.halfEnded,runs:f.play.runs,outs:0};
          }
          const m=sess.labLog;
          if(st.eventLedger && st.eventLedger.updateEvent && m && m.playId){
            st.eventLedger.updateEvent(m.playId, {
              outcome: committed.tone === 'hit' ? 'hit' : 'out',
              badge: committed.badge,
              outs: game.outs,
              bases: [0, 1, 2].map((i) => (game.bases[i] ? String(i + 1) : '-')).join(''),
              score: `${game.teams.away.score}:${game.teams.home.score}`
            });
          }
          if(Log){Log.pushEntry({inning:m.inning,half:m.half,badge:committed.badge,text:`${m.pitch}｜${committed.text}`,score:`${game.teams.away.shortName} ${game.teams.away.score}:${game.teams.home.score} ${game.teams.home.shortName}`});}
          if(Replay)Replay.setOutcome({label:committed.badge,batted:true,isHighlight:true});
          sess.logMeta=null;
        }else{
          committed=Fielding.commitResultToEngine(game,sess);
          if(Replay)Replay.setOutcome({label:committed.badge,batted:true,isHighlight:true,runs:committed.runs||0,isWalkOff:Boolean(game.finished)});
        }
        if (Sound) { if (committed.outs > 0) Sound.playStrikeout(); else Sound.playHit(); }
        Hud.renderChyron($('bbChyron'), committed.badge, committed.text, '', committed.tone);
        st.fieldingSession = null; syncHud();
        afterPlayResolved(committed.halfEnded, true, { runs: committed.runs || 0, isWalkOff: Boolean(game.finished) });
      }
      return;
    }
    if (st.phase === 'fielding' && st.fieldAnim) {
      st.fieldAnim.t += dt / st.fieldAnim.duration;
      if (st.fieldAnim.t >= 1.0) {
        const hc = st.fieldAnim.halfChanged, hi = st.fieldAnim.isHighlight;
        const rRuns = st.fieldAnim.runs || 0, rWalkOff = Boolean(st.fieldAnim.isWalkOff || game.finished);
        st.fieldAnim = null;
        afterPlayResolved(hc, hi, { runs: rRuns, isWalkOff: rWalkOff });
      }
    }
  }

  function draw(ts) {
    st.labBatDimensions=null;
    if(game && st.controlRole==='bat' && root.BBBatting && root.BBLabBridge && root.BBLabBridge.mode()===5 && (new URLSearchParams(root.location.search).get('bbClassic')!=='1' && new URLSearchParams(root.location.search).get('bbBat')!=='0')){
      const current=Engine.getCurrentBatter(game);
      if(current)st.labBatDimensions=root.BBBatting.dimensions(current.player,st.swingMode,cfg.difficulty);
    }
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
    // Draw 2D while loading, or when WebGL is unavailable.
    if (st.phase === 'fielding' && st.fieldingSession && root.BBFielding2D) root.BBFielding2D.render(ctx,st.fieldingSession);
    else if (st.phase === 'fielding' && st.fieldAnim) RenderField.render(ctx, game, st.fieldAnim, ts, reducedMotion);
    else RenderPitch.render(ctx, game, st, ts);
  }

  // 轉場（打者名牌、攻守交換）時按空白鍵／Enter／點畫面＝只略過，不投球也不揮棒（2026-12-14）
  // 這一下的放開也吃掉；略過後 250ms 內不接受投球、揮棒，避免連按變成直接出手。
  function inCutscene() {
    return st.phase === 'transition' || (st.batterIntroT > 0 && st.phase !== 'fielding');
  }
  function skipCutscene() {
    if (st.phase === 'transition') {
      st.transT = 0;
    } else if (st.batterIntroT > 0) {
      if (st.phase === 'between') st.betweenTimer = Math.max(0.15, st.betweenTimer - st.batterIntroT);
      st.batterIntroT = 0;
      hideBanner();
    }
    st.swallowRelease = true;
    st.inputCooldownUntil = performance.now() + 250;
  }
  function inputCoolingDown() { return performance.now() < (st.inputCooldownUntil || 0); }

  function beginPitchMeter() {
    if (st.controlRole !== 'pitch' || st.phase !== 'ready' || st.pitchMeterActive) return;
    if (inCutscene() || inputCoolingDown()) return;
    st.pitchMeterActive = true; st.pitchMeterPos = 0.08; st.pitchMeterDir = 1; st.pitchMeterHoldMs = 0;
  }
  function releasePitchMeter() {
    if (!st.pitchMeterActive || st.controlRole !== 'pitch' || st.phase !== 'ready') return;
    st.pitchMeterActive = false;
    const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
    const choice = pList[st.selectedPitchIdx] || pList[0];
    const accuracyErr = st.pitchMeterHoldMs < 110 ? 0.22 : Math.abs(st.pitchMeterPos - 0.5) * 2;
    if (onlineCtrl && onlineCtrl.isOnlineMatch()) {
      if (onlineCtrl.barrier && !onlineCtrl.barrier.beginPitch(st.onlineSeq || 0)) return;
      onlineCtrl.send({ type: 'pitch_commit', seq: st.onlineSeq || 0, pitchIdx: st.selectedPitchIdx, aimX: st.aimX, aimY: st.aimY, accuracyErr });
    }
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
    if ($('bbCamCycleBtn')) $('bbCamCycleBtn').textContent = `視角：${cm.label}`;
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
        else if (g === 'umpireMode') cfg.umpireMode = btn.dataset.val;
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
    if ($('bbLockPlayerSel')) $('bbLockPlayerSel').addEventListener('change', (e) => { cfg.lockPlayerId = e.target.value; });
    if ($('bbChallengeBtn')) $('bbChallengeBtn').addEventListener('click', doAbsChallenge);
    if ($('bbIbbBtn')) $('bbIbbBtn').addEventListener('click', doIntentionalWalk);
    if ($('bbDefTactics')) $('bbDefTactics').addEventListener('click', (e) => {
      const b = e.target.closest('[data-pickoff]'); if (b) doPickoff(Number(b.dataset.pickoff));
    });
    if ($('bbExportCsvBtn')) $('bbExportCsvBtn').addEventListener('click', exportTelemetryCsv);
    if ($('bbToggleTacticsBtn')) $('bbToggleTacticsBtn').addEventListener('click', () => {
      st.showTacticsOverlay = !st.showTacticsOverlay;
      $('bbToggleTacticsBtn').textContent = `守備戰術雷達：${st.showTacticsOverlay ? '開' : '關'}`;
    });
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
      $('bbStealBtn').setAttribute('aria-pressed', String(st.stealQueued));
      $('bbStealBtn').blur();
      Hud.renderChyron($('bbChyron'), '戰術', st.stealQueued ? '已下達盜壘／打帶跑暗號：不揮棒盜壘，揮擊則提前起跑！' : '已取消盜壘暗號', '', 'info');
    });
    const pBtn = $('bbPitchBtn');
    pBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (inCutscene()) { skipCutscene(); return; } if (inputCoolingDown()) return; if (st.controlRole === 'catcher') triggerCatcherSign(); else beginPitchMeter(); });
    pBtn.addEventListener('pointerup', () => { if (st.swallowRelease) { st.swallowRelease = false; return; } releasePitchMeter(); });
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
      else if (st.controlRole === 'catcher') { st.targetCursorX = n.x; st.targetCursorY = n.y; if (st.phase === 'ready' && !st.catcherSigned) { st.aimX = n.x; st.aimY = n.y; } }
    });
    // 平板點畫面任意處揮棒（排除所有按鈕與面板）
    if ($('bbZoneWidget')) {
      $('bbZoneWidget').addEventListener('click', (e) => {
        const tog = e.target.closest('[data-toggle-zone-grid]');
        if (tog) { st.zoneGridCollapsed = !st.zoneGridCollapsed; syncHud(); return; }
        const cell = e.target.closest('[data-zone-cell]');
        if (cell && st.controlRole === 'pitch' && st.phase === 'ready') {
          st.aimX = Number(cell.dataset.zx);
          st.aimY = Number(cell.dataset.zy);
          st.zoneSelectedCell = Number(cell.dataset.zoneCell);
          syncHud();
          return;
        }
        const outer = e.target.closest('[data-zone-outer]');
        if (outer && st.controlRole === 'pitch' && st.phase === 'ready') {
          st.aimX = Number(outer.dataset.zx);
          st.aimY = Number(outer.dataset.zy);
          st.zoneSelectedCell = 0;
          syncHud();
        }
      });
    }
    if ($('bbFieldTutOkBtn')) $('bbFieldTutOkBtn').addEventListener('click', markFieldTutorialSeen);
    if ($('bbSmartThrowBtn')) {
      $('bbSmartThrowBtn').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (st.fieldingSession && Fielding && st.fieldingSession.isPlayerDefense) {
          const b = Fielding.getRecommendedThrowBase ? Fielding.getRecommendedThrowBase(st.fieldingSession) : 1;
          Fielding.startThrowCharge(st.fieldingSession, b);
          Fielding.releaseThrow(st.fieldingSession, b);
          markFieldTutorialSeen();
        }
      });
    }
    $('bbStage').addEventListener('pointerdown', (e) => {
      if (st.paused || st.phase === 'menu' || st.phase === 'end') return;
      if (e.target.closest('button, a, input, select, summary, .bb-overlay, .bb-hud-top-right, .bb-hud-bot-left, .bb-hud-bot-right, .bb-field-pad, .bb-throw-pad, .bb-runner-pad, .bb-temp-actions, .bb-zone-widget, .bb-pitch-data-card, .bb-field-tutorial')) return;
      if (Replay && Replay.isPlaying()) { Replay.stopPlayback(); return; }
      if (st.phase === 'fielding' && st.fieldingSession && st.fieldingSession.isPlayerDefense && st.fieldingSession.ball && st.fieldingSession.ball.state === 'held' && director3D && director3D.pickBaseAtStage && Fielding) {
        const rect = canvas.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * 1600;
        const sy = ((e.clientY - rect.top) / rect.height) * 900;
        const pickedBase = director3D.pickBaseAtStage(sx, sy);
        if (pickedBase > 0) {
          Fielding.startThrowCharge(st.fieldingSession, pickedBase);
          Fielding.releaseThrow(st.fieldingSession, pickedBase);
          markFieldTutorialSeen();
          return;
        }
      }
      if (st.phase === 'fielding' && st.fieldingSession && st.fieldingSession.isPlayerOffense && director3D && director3D.pickRunnerAtStage && Fielding) {
        const rect = canvas.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * 1600;
        const sy = ((e.clientY - rect.top) / rect.height) * 900;
        const rIdx = director3D.pickRunnerAtStage(sx, sy, st.fieldingSession);
        if (rIdx >= 0) {
          Fielding.selectRunner(st.fieldingSession, rIdx);
          syncFieldingHud();
          return;
        }
      }
      if (st.phase === 'fielding' && st.fieldAnim && st.fieldAnim.field && st.fieldAnim.field.result === 'HR') { st.fieldAnim.t = 1; return; }
      if (inCutscene()) { e.preventDefault(); skipCutscene(); return; }
      if (inputCoolingDown()) return;
      const n = mapPointer(e);
      if (st.controlRole === 'bat') { st.targetCursorX = n.x; st.targetCursorY = n.y; triggerPlayerSwing(); }
      else if (st.controlRole === 'pitch' && st.phase === 'ready') { st.aimX = n.x; st.aimY = n.y; beginPitchMeter(); }
      else if (st.controlRole === 'catcher' && st.phase === 'ready') { st.aimX = n.x; st.aimY = n.y; triggerCatcherSign(); }
    });
    root.addEventListener('pointerup', () => { if (st.swallowRelease) { st.swallowRelease = false; return; } if (st.pitchMeterActive) releasePitchMeter(); });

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
        if ($('bbChallengeBtn') && !$('bbChallengeBtn').hidden) { doAbsChallenge(); return; }
        if (st.batterIntroT > 0) { st.batterIntroT = 0; if (st.phase !== 'transition') hideBanner(); return; }
        // ABS 挑戰視窗剛結束 1.5 秒內忽略 C 鍵切鏡頭，避免誤切到第一人稱
        if (performance.now() - (st.absClosedAt || 0) < 1500) return;
        cycleCamera();
        return;
      }
      if (e.code === 'KeyL') { e.preventDefault(); if (Log) Log.toggle('log', game); return; }
      if (e.code === 'KeyB') { e.preventDefault(); if (Log) Log.toggle('box', game); return; }
      if (e.code === 'KeyR' && Replay && Replay.hasReplay()) { e.preventDefault(); startReplayPlayback(); return; }
      if (st.phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); skipIntro(); return; }
      if (st.phase === 'handoff' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); $('bbHandoffOverlay').hidden = true; enterReadyState(); return; }
      if (st.phase === 'fielding' && st.fieldAnim) { st.fieldAnim.t = 1; if (director3D) director3D.skipSequence(); return; }
      if ((e.code === 'Space' || e.code === 'Enter') && st.phase !== 'fielding') {
        if (inCutscene()) { e.preventDefault(); if (!e.repeat) skipCutscene(); return; }
        if (e.repeat && st.swallowRelease) { e.preventDefault(); return; }
        if (inputCoolingDown()) { e.preventDefault(); return; }
      }
      st.keysDown.add(e.code);
      if (st.phase === 'fielding' && st.fieldingSession && Fielding) {
        const sess = st.fieldingSession;
        const holdingBall = Boolean(sess.isPlayerDefense && sess.ball && sess.ball.state === 'held');
        if ((e.code === 'Space' || e.code === 'Enter') && sess.isPlayerDefense) {
          e.preventDefault();
          if (holdingBall && !e.repeat) {
            const recB = Fielding.getRecommendedThrowBase ? Fielding.getRecommendedThrowBase(sess) : 1;
            Fielding.startThrowCharge(sess, recB);
            Fielding.releaseThrow(sess, recB);
            markFieldTutorialSeen();
          } else {
            Fielding.requestDive(sess);
          }
        } else if (holdingBall && !e.repeat && (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowDown' || e.code === 'KeyS')) {
          e.preventDefault();
          const dirBase = (e.code === 'ArrowRight' || e.code === 'KeyD') ? 1
            : (e.code === 'ArrowUp' || e.code === 'KeyW') ? 2
            : (e.code === 'ArrowLeft' || e.code === 'KeyA') ? 3 : 4;
          Fielding.startThrowCharge(sess, dirBase);
          Fielding.releaseThrow(sess, dirBase);
          markFieldTutorialSeen();
        } else if (/^Digit[1-4]$/.test(e.code) && sess.isPlayerDefense && !e.repeat) {
          e.preventDefault();
          Fielding.startThrowCharge(sess, Number(e.code.slice(-1)));
        } else if (e.code === 'KeyE' && sess.isPlayerOffense) Fielding.commandRunners(sess, 'advance_all');
        else if (e.code === 'KeyQ' && sess.isPlayerOffense) Fielding.commandRunners(sess, 'retreat_all');
        return;
      }
      if (/^Numpad[1-9]$/.test(e.code) && st.controlRole === 'pitch' && st.phase === 'ready' && Hud && Hud.ZONE_CELL_COORDS) {
        e.preventDefault();
        const cellNum = Number(e.code.slice(-1));
        const pt = Hud.ZONE_CELL_COORDS[cellNum - 1];
        if (pt) { st.aimX = pt[0]; st.aimY = pt[1]; st.zoneSelectedCell = cellNum; syncHud(); }
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (st.controlRole === 'bat') triggerPlayerSwing();
        else if (st.controlRole === 'pitch' && !e.repeat) beginPitchMeter();
        else if (st.controlRole === 'catcher' && !e.repeat) triggerCatcherSign();
      } else if (e.code === 'KeyZ' && !e.repeat) { st.swingMode = st.swingMode === 'power' ? 'normal' : 'power'; syncHud(); }
      else if (e.code === 'KeyX' && !e.repeat) { st.swingMode = st.swingMode === 'bunt' ? 'normal' : 'bunt'; syncHud(); }
      else if (e.code === 'KeyS' && st.controlRole === 'bat' && !e.repeat) { st.stealQueued = !st.stealQueued; }
      else if (e.code === 'PageDown' || e.code === 'PageUp') {
        e.preventDefault();
        if (st.controlRole === 'pitch') {
          const len = Phys.getPitchList(Engine.getCurrentPitcher(game)).length;
          st.selectedPitchIdx = (st.selectedPitchIdx + (e.code === 'PageDown' ? 1 : len - 1)) % len; syncHud();
        } else if (st.controlRole === 'bat') {
          const modes = ['normal', 'power', 'bunt']; st.swingMode = modes[(modes.indexOf(st.swingMode) + 1) % modes.length]; syncHud();
        }
      } else if (/^Digit[1-5]$/.test(e.code) && (st.controlRole === 'pitch' || st.controlRole === 'catcher')) {
        const idx = Number(e.code.slice(-1)) - 1;
        const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
        if (idx < pList.length) { st.selectedPitchIdx = idx; if (st.catcherPlan) { st.catcherPlan.pitchIdx = idx; st.catcherPlan.pitchName = pList[idx].name; } syncHud(); }
      }
    });
    root.addEventListener('keyup', (e) => {
      st.keysDown.delete(e.code);
      if ((e.code === 'Space' || e.code === 'Enter') && st.swallowRelease) { st.swallowRelease = false; return; }
      if ((e.code === 'Space' || e.code === 'Enter') && st.pitchMeterActive) { if (st.phase === 'ready') releasePitchMeter(); else st.pitchMeterActive = false; }
      if (/^Digit[1-4]$/.test(e.code) && st.phase === 'fielding' && st.fieldingSession && st.fieldingSession.isPlayerDefense && Fielding) {
        Fielding.releaseThrow(st.fieldingSession, Number(e.code.slice(-1)));
      }
    });
    root.addEventListener('blur',()=>{st.keysDown.clear();st.pitchMeterActive=false;st.joyVec.x=0;st.joyVec.z=0;if(st.fieldingSession){st.fieldingSession.input.chargeBase=0;st.fieldingSession.input.chargeTime=0;}});
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !st.paused && Sound && Sound.unlock) Sound.unlock();
      if (Sound) Sound.setPaused(document.hidden || st.paused);
      if (Music) {
        Music.setPaused(document.hidden || st.paused);
        if (!document.hidden && !st.paused && Music.ensurePlaying) Music.ensurePlaying();
      }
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
      btn.addEventListener('click', () => {
        if (!st.fieldingSession || !Fielding) return;
        const cmd = btn.dataset.runCmd;
        if (cmd.startsWith('sel_') && Fielding.commandSelectedRunner) {
          Fielding.commandSelectedRunner(st.fieldingSession, cmd.slice(4));
        } else {
          Fielding.commandRunners(st.fieldingSession, cmd);
        }
      });
    });
    if ($('bbRunnerSelectRow')) {
      $('bbRunnerSelectRow').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-sel-runner]');
        if (!chip || !st.fieldingSession || !Fielding || !Fielding.selectRunner) return;
        Fielding.selectRunner(st.fieldingSession, Number(chip.dataset.selRunner));
        syncFieldingHud();
      });
    }
    if ($('bbCamCycleBtn')) {
      $('bbCamCycleBtn').addEventListener('click', () => { cycleCamera(); $('bbCamCycleBtn').blur(); });
    }
    if ($('bbMenuCpblBtn') && CpblCal) {
      $('bbMenuCpblBtn').addEventListener('click', () => {
        const next = CpblCal.setEnabled(!CpblCal.isEnabled());
        $('bbMenuCpblBtn').setAttribute('aria-pressed', String(next));
        $('bbMenuCpblBtn').textContent = `CPBL 數據校準：${next ? '開' : '關'}`;
      });
    }
    root.addEventListener('keydown', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.code === 'KeyV' && st.phase !== 'menu' && st.phase !== 'end') {
        e.preventDefault();
        cycleCamera();
      } else if (st.phase === 'fielding' && st.fieldingSession && st.fieldingSession.isPlayerOffense && Fielding && Fielding.commandSelectedRunner) {
        if (e.code === 'KeyE') { e.preventDefault(); Fielding.commandSelectedRunner(st.fieldingSession, 'advance'); }
        else if (e.code === 'KeyQ') { e.preventDefault(); Fielding.commandSelectedRunner(st.fieldingSession, 'retreat'); }
        else if (e.code === 'KeyF') { e.preventDefault(); Fielding.commandSelectedRunner(st.fieldingSession, 'feint'); }
        else if (e.code === 'Space') { e.preventDefault(); Fielding.commandSelectedRunner(st.fieldingSession, 'dodge'); }
      }
    });

    // === 線上 1v1 對戰彈窗與即時同步事件 ===
    if (onlineCtrl) {
      const updateOnlineUi = (os) => {
        if ($('bbOnlineStatus')) $('bbOnlineStatus').textContent = os.statusText + (os.latencyMs ? `（延遲 ${os.latencyMs}ms）` : '');
        if ($('bbOnlineStartBtn')) $('bbOnlineStartBtn').disabled = !(os.connected && os.role === 'host');
        if ($('bbOnlineBadge')) {
          $('bbOnlineBadge').hidden = !os.connected;
          $('bbOnlineBadge').textContent = `線上 1v1・${os.role === 'host' ? '主場' : '客場'}${os.latencyMs ? ` ${os.latencyMs}ms` : ''}`;
        }
      };
      onlineCtrl.onState(updateOnlineUi);
      onlineCtrl.onMessage((msg) => {
        if (msg.type === 'match_start') {
          if (onlineCtrl.getState().role !== 'guest') return;
          if ($('bbOnlineModal')) $('bbOnlineModal').hidden = true;
          startMatch({ seed: msg.seed, oppKey: msg.oppKey, innings: msg.innings, difficulty: msg.difficulty });
          skipIntro();
        } else if (msg.type === 'pitch_commit' && game && st.controlRole === 'bat') {
          if (onlineCtrl.barrier && !onlineCtrl.barrier.acceptPitchCommit(msg)) return;
          if (Number.isInteger(msg.seq)) st.onlineSeq = msg.seq;
          const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
          const choice = pList[msg.pitchIdx] || pList[0];
          launchPitch(choice, msg.aimX, msg.aimY, msg.accuracyErr);
        } else if (msg.type === 'swing_commit' && st.activePitch && st.controlRole === 'pitch') {
          if (onlineCtrl.barrier && !onlineCtrl.barrier.acceptSwingCommit(msg)) return;
          st.swingTriggered = true;
          st.swingAnimT = 0.001;
          if (msg.labContactInput) st.activePitch.labContactInput = Object.assign({}, msg.labContactInput);
          st.pendingSwingInput = Object.assign({}, msg, { precomputedPitch: st.activePitch });
          if (Sound) Sound.playSwing();
        } else if (msg.type === 'sync_request' && game && onlineCtrl.getState && onlineCtrl.getState().role === 'host' && Engine.captureStateSnapshot) {
          const hash = `${game.inning}|${game.half}|${game.outs}|${game.balls}|${game.strikes}|${game.bases.map((b) => (b ? b.id : '-')).join(',')}|${game.teams.away.score}:${game.teams.home.score}`;
          onlineCtrl.send({ type: 'state_digest', seq: st.onlineSeq || 0, hash, snapshot: Engine.captureStateSnapshot(game), forced: true });
        } else if (msg.type === 'state_digest' && game && msg.snapshot && Engine.restoreStateSnapshot && onlineCtrl.getState().role === 'guest') {
          if (onlineCtrl.barrier && !onlineCtrl.barrier.acceptStateDigest(msg)) return;
          if (Number.isInteger(msg.seq)) st.onlineSeq = msg.seq;
          const localHash = `${game.inning}|${game.half}|${game.outs}|${game.balls}|${game.strikes}|${game.bases.map((b) => (b ? b.id : '-')).join(',')}|${game.teams.away.score}:${game.teams.home.score}`;
          if (msg.forced || localHash !== msg.hash) {
            Engine.restoreStateSnapshot(game, msg.snapshot);
            syncHud();
          }
        }
      });

      if ($('bbOnlineBtn')) {
        $('bbOnlineBtn').disabled = false;
        $('bbOnlineBtn').textContent = '線上 1v1（本機開發測試）';
        $('bbOnlineBtn').addEventListener('click', () => { $('bbOnlineModal').hidden = false; });
      }
    }

    // 球隊經理不依賴線上連線。
    {
      // 球隊經理養成與輪值介面
      const Mgr = window.BBManager;
      if (Mgr && $('bbManagerBtn') && $('bbManagerModal')) {
        let mgrState = Mgr.loadManagerState(null, 'amis');
        const renderManagerModal = () => {
          const sumEl = $('bbManagerSummary');
          const rotEl = $('bbManagerRotation');
          const trnEl = $('bbManagerTrainList');
          const hisEl = $('bbManagerHistory');
          const winPct = Mgr.getWinPct(mgrState);
          const streakStr = mgrState.streak > 0 ? `${mgrState.streak} 連勝` : (mgrState.streak < 0 ? `${Math.abs(mgrState.streak)} 連敗` : '—');
          if (sumEl) {
            sumEl.innerHTML = [
              ['賽季戰績', `${mgrState.wins}勝 ${mgrState.losses}敗 ${mgrState.ties}和`],
              ['勝率 / 連勝', `${winPct}（${streakStr}）`],
              ['得失分差', `${mgrState.runsFor} : ${mgrState.runsAgainst}`],
              ['訓練點數 TP', `${mgrState.tp} TP`]
            ].map(([k, v]) => `<div style="background:rgba(15,23,42,.7);border:1px solid rgba(148,163,184,.25);border-radius:8px;padding:8px;text-align:center;"><div style="font-size:11px;color:#94a3b8;">${k}</div><div style="font-size:15px;font-weight:700;color:#f8fafc;margin-top:2px;">${v}</div></div>`).join('');
          }
          const teamData = (db && Data && Data.loadSavedAmisLineup) ? Data.loadSavedAmisLineup(db) : null;
          const pitchers = (teamData && teamData.pitchers) || [];
          const rec = Mgr.getRecommendedStarter(mgrState, pitchers);
          if (rotEl) {
            rotEl.innerHTML = pitchers.slice(0, 6).map((p) => {
              const id = p.id || p.name;
              const fat = Mgr.getPitcherFatigue(mgrState, id);
              const stamina = 100 - fat;
              const isRec = rec && (rec.pitcher.id || rec.pitcher.name) === id;
              const barColor = stamina >= 65 ? '#22c55e' : (stamina >= 40 ? '#eab308' : '#ef4444');
              return `<div style="display:flex;align-items:center;justify-content:space-between;background:rgba(15,23,42,.55);padding:6px 8px;border-radius:6px;border:1px solid ${isRec ? '#ffd84d' : 'rgba(148,163,184,.2)'};">
                <span><b>#${p.number || ''} ${p.name}</b>${isRec ? ' <span style="color:#ffd84d;font-size:11px;">★推薦先發</span>' : ''}</span>
                <span style="display:flex;align-items:center;gap:6px;"><span style="width:64px;height:7px;background:#1e293b;border-radius:4px;overflow:hidden;display:inline-block;"><span style="display:block;height:100%;width:${stamina}%;background:${barColor};"></span></span><span>${stamina}%</span></span>
              </div>`;
            }).join('') || '<div style="color:#94a3b8;">尚無投手名單</div>';
          }
          const batters = (teamData && Array.isArray(teamData.lineup) ? teamData.lineup.map((x) => x.player || x) : []) || [];
          if (trnEl) {
            trnEl.innerHTML = batters.slice(0, 6).map((b) => {
              const id = b.id || b.name;
              const up = (mgrState.upgrades && mgrState.upgrades[id]) || {};
              return `<div style="display:flex;align-items:center;justify-content:space-between;background:rgba(15,23,42,.55);padding:5px 8px;border-radius:6px;">
                <span><b>${b.name}</b> <span style="font-size:11px;color:#94a3b8;">巧+${up.con || 0} 長+${up.pwr || 0} 速+${up.spd || 0}</span></span>
                <span style="display:flex;gap:4px;">
                  <button type="button" class="bb-hud-btn bb-mgr-train" data-pid="${id}" data-stat="con" style="padding:2px 6px;font-size:11px;">+巧</button>
                  <button type="button" class="bb-hud-btn bb-mgr-train" data-pid="${id}" data-stat="pwr" style="padding:2px 6px;font-size:11px;">+長</button>
                  <button type="button" class="bb-hud-btn bb-mgr-train" data-pid="${id}" data-stat="spd" style="padding:2px 6px;font-size:11px;">+速</button>
                </span>
              </div>`;
            }).join('');
            trnEl.querySelectorAll('.bb-mgr-train').forEach((btn) => {
              btn.addEventListener('click', () => {
                const res = Mgr.trainPlayer(mgrState, btn.dataset.pid, btn.dataset.stat);
                if (res.ok) {
                  Mgr.saveManagerState(mgrState);
                  renderManagerModal();
                }
              });
            });
          }
          if (hisEl) {
            hisEl.innerHTML = (mgrState.history && mgrState.history.length)
              ? mgrState.history.slice(0, 8).map((h) => `<div style="padding:3px 0;border-bottom:1px solid rgba(148,163,184,.12);">${h.date} vs ${h.opponent}：<b>${h.myScore}:${h.oppScore}</b>（${h.outcome === 'win' ? '勝' : h.outcome === 'loss' ? '敗' : '和'}，+${h.tpEarned} TP）</div>`).join('')
              : '尚未有完賽紀錄（完成一場比賽後自動累計戰績、輪值疲勞與訓練點數）';
          }
        };
        $('bbManagerBtn').addEventListener('click', () => {
          mgrState = Mgr.loadManagerState(null, 'amis');
          renderManagerModal();
          $('bbManagerModal').hidden = false;
        });
        if ($('bbManagerCloseBtn')) $('bbManagerCloseBtn').addEventListener('click', () => { $('bbManagerModal').hidden = true; });
        if ($('bbManagerDoneBtn')) $('bbManagerDoneBtn').addEventListener('click', () => { $('bbManagerModal').hidden = true; });
        if ($('bbManagerResetBtn')) $('bbManagerResetBtn').addEventListener('click', () => {
          mgrState = Mgr.createManagerState('amis');
          Mgr.saveManagerState(mgrState);
          renderManagerModal();
        });
      }

    }

    if (onlineCtrl) {
      if ($('bbOnlineCloseBtn')) $('bbOnlineCloseBtn').addEventListener('click', () => { $('bbOnlineModal').hidden = true; });
      document.querySelectorAll('[data-pvp-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
          const key = tab.dataset.pvpTab;
          document.querySelectorAll('[data-pvp-tab]').forEach((t) => t.classList.toggle('is-active', t.dataset.pvpTab === key));
          document.querySelectorAll('[data-pvp-pane]').forEach((pn) => { pn.hidden = pn.dataset.pvpPane !== key; });
        });
      });
      if ($('bbLocalHostBtn')) $('bbLocalHostBtn').addEventListener('click', () => onlineCtrl.connectLocal($('bbLocalRoomInput').value, 'host'));
      if ($('bbLocalJoinBtn')) $('bbLocalJoinBtn').addEventListener('click', () => onlineCtrl.connectLocal($('bbLocalRoomInput').value, 'guest'));
      if ($('bbWsHostBtn')) $('bbWsHostBtn').addEventListener('click', () => onlineCtrl.connectWebSocket($('bbWsUrlInput').value, $('bbWsRoomInput').value, 'host'));
      if ($('bbWsJoinBtn')) $('bbWsJoinBtn').addEventListener('click', () => onlineCtrl.connectWebSocket($('bbWsUrlInput').value, $('bbWsRoomInput').value, 'guest'));
      if ($('bbRtcHostBtn')) $('bbRtcHostBtn').addEventListener('click', async () => {
        try { $('bbRtcSignalBox').value = await onlineCtrl.createWebRtcOffer(); } catch (err) { $('bbOnlineStatus').textContent = '建立失敗：' + err.message; }
      });
      if ($('bbRtcGuestBtn')) $('bbRtcGuestBtn').addEventListener('click', async () => {
        try { $('bbRtcSignalBox').value = await onlineCtrl.acceptWebRtcOffer($('bbRtcSignalBox').value); } catch (err) { $('bbOnlineStatus').textContent = '加入失敗：' + err.message; }
      });
      if ($('bbRtcFinishBtn')) $('bbRtcFinishBtn').addEventListener('click', async () => {
        try { await onlineCtrl.acceptWebRtcAnswer($('bbRtcSignalBox').value); } catch (err) { $('bbOnlineStatus').textContent = '完成連線失敗：' + err.message; }
      });
      if ($('bbOnlineStartBtn')) $('bbOnlineStartBtn').addEventListener('click', () => {
        const seed = (Date.now() % 900000) + 100000;
        const payload = { type: 'match_start', seed, oppKey: cfg.oppKey, innings: cfg.innings, difficulty: cfg.difficulty };
        onlineCtrl.send(payload);
        $('bbOnlineModal').hidden = true;
        startMatch(payload);
        skipIntro();
      });
      if ($('bbOnlineDisconnectBtn')) $('bbOnlineDisconnectBtn').addEventListener('click', () => onlineCtrl.disconnect());
    }
  }

  root.__bbDebug = {
    getState: () => ({ cfg, st, game }),
    getDb: () => db,
    startMatch, skipIntro, returnToMenu, instantFinishCpuGame, triggerPlayerSwing, launchPitch,
    startReplayPlayback, cycleCamera, onlineCtrl,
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
