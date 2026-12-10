/* bb-ui.js — 遊戲主迴圈、平滑慣性游標、投球準度條、0.6s 節奏、鍵盤／簡報筆／觸控與零閒置耗電管理 */
(function (root) {
  'use strict';
  const Data = root.BBData;
  const Phys = root.BBPhysics;
  const Engine = root.BBEngine;
  const Cpu = root.BBCpu;
  const Sound = root.BBSound;
  const Fielding = root.BBFielding;
  const RenderPitch = root.BBRenderPitch;
  const RenderField = root.BBRenderField;
  const Hud = root.BBRenderHud;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = Boolean(
    root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  let db = null;
  let game = null;
  let rafId = null;
  let lastFrameTs = 0, lastDt = 0.016, director3D = null, director3DLoading = null, webglFailed = false;
  function updateStageScale() {
    const vw = root.innerWidth || 1366, vh = root.innerHeight || 768;
    document.documentElement.style.setProperty('--bb-stage-scale', String(Math.min(vw / 1600, vh / 900)));
    const gnav = $('gnav');
    const navH = (gnav && gnav.offsetHeight > 0 && !document.body.classList.contains('bb-playing-mode')) ? gnav.offsetHeight : 0;
    document.body.classList.toggle('bb-no-nav', navH === 0);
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
        const inst = factory ? factory(c3d) : null;
        if (!inst) { webglFailed = true; if (ov) ov.hidden = true; return null; }
        inst.setReducedMotion(reducedMotion);
        if (inst.loadModels) {
          const res = await inst.loadModels((s, t, label) => setProg(s, t, label));
          if (!res.ok && $('bbChyron')) Hud.renderChyron($('bbChyron'), '提示', '3D 人物模型載入失敗，已自動退回程式球員', '', 'out');
        }
        director3D = inst;
        if (ov) ov.hidden = true;
        return inst;
      } catch (err) { webglFailed = true; if (ov) ov.hidden = true; return null; }
    })();
    return director3DLoading;
  }
  // 設定選項
  const cfg = {
    oppKey: 'p12',
    innings: 1,
    pitchSpeed: 0.7,
    mode: '1p',        // '1p' | '2p' | 'cpu'
    difficulty: 'normal',
    cpuSpeed: 1,
    fieldingMode: 'manual'
  };
  // 即時演出與操控狀態
  const st = {
    phase: 'menu',     // 'menu' | 'intro' | 'ready' | 'windup' | 'flight' | 'fielding' | 'between' | 'handoff' | 'end'
    paused: false,
    soundOn: true,
    showZoneGrid: false,
    batterExpanded: false,
    ignorePortrait: false,
    controlRole: 'bat', // 'bat' | 'pitch' | 'watch'
    cursorX: 0,
    cursorY: 0,
    targetCursorX: 0,
    targetCursorY: 0,
    aimX: 0,
    aimY: 0,
    selectedPitchIdx: 0,
    swingMode: 'normal', // 'normal' | 'power' | 'bunt'
    stealQueued: false,
    // 投球準度條
    pitchMeterActive: false,
    pitchMeterPos: 0.5,
    pitchMeterDir: 1,
    pitchMeterHoldMs: 0,
    // 動畫計時器
    windupT: 0,
    pitchFlightT: -1,
    swingAnimT: 0,
    swingTriggered: false,
    pendingSwingInput: null,
    activePitch: null,
    activePitchChoice: null,
    fieldAnim: null,
    fieldingSession: null,
    fieldTutorialShown: false,
    joyVec: { x: 0, z: 0 },
    betweenTimer: 0,
    introTimer: 0,
    shakeT: 0,
    impactFlash: null,
    swingFeedback: null,
    keysDown: new Set(),
    reducedMotion
  };
  const OPP_ORDER = ['p12', 'cpbl_champ', 'asia_stars', 'all_taiwan'];
  const OPP_COLORS = {
    p12: '#0c4ea2',
    cpbl_champ: '#d4a300',
    asia_stars: '#a81d25',
    all_taiwan: '#166652'
  };
  function getControlRole() {
    if (!game) return 'watch';
    if (cfg.mode === 'cpu') return 'watch';
    if (cfg.mode === '2p') {
      // 雙人模式：主隊（下）與客隊（上）輪流進攻，目前進攻方打擊
      return 'bat';
    }
    // 單人模式：阿美族夢幻隊為後攻（home），下半局打擊、上半局投球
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
    const isPortraitMobile = !st.ignorePortrait &&
      st.phase !== 'menu' && st.phase !== 'end' &&
      root.innerWidth < 760 && root.innerHeight > root.innerWidth;
    tip.hidden = !isPortraitMobile;
  }
  // ===== 選單渲染與綁定 =====
  const CHECK_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function renderMenu() {
    const amis = Data.loadSavedAmisLineup(db);
    const savedNote = $('bbSavedNote');
    if (savedNote) {
      savedNote.textContent = amis.usedSavedLineup ? '（用你在夢幻隊頁存的名單）' : '（預設名單）';
    }
    const oppGrid = $('bbOppGrid');
    oppGrid.innerHTML = OPP_ORDER.map(key => {
      const meta = db.opponents[key];
      const stars = Data.getTeamStars(db, key).join('、');
      const on = cfg.oppKey === key;
      return `
        <button type="button" class="bb-opp-card ${on ? 'is-selected' : ''}" data-opp="${key}" role="radio" aria-checked="${on}">
          <span class="bb-opp-dot" style="background:${OPP_COLORS[key]}" aria-hidden="true"></span>
          <span class="bb-opp-name">${meta.title}</span>
          <span class="bb-opp-check">${CHECK_SVG}已選</span>
          <span class="bb-opp-stars">${stars}</span>
        </button>
      `;
    }).join('');
    const preview = $('bbLineupPreview');
    preview.innerHTML = `<li><b>投</b>${amis.pitchers[0].name}</li>` +
      amis.lineup.map((sl, i) => `<li><b>${i + 1}</b>${sl.player.name}</li>`).join('');
    syncMenuControls();
  }
  // 選單狀態：按鈕的選取、觀戰時守備固定自動、開打鍵寫出對戰組合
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
    // 看電腦打的時候守備一律自動：按鈕停用，顯示「電腦幫忙守」被選
    document.querySelectorAll('[data-group="fieldingMode"] .bb-seg').forEach((b) => { b.disabled = watch; });
    const btn = $('bbStartBtn');
    if (btn && db && db.opponents[cfg.oppKey]) {
      btn.innerHTML = `開始比賽<small>阿美族夢幻隊 vs ${db.opponents[cfg.oppKey].shortName}${watch ? '（看電腦打）' : ''}</small>`;
    }
  }
  // ===== 開始新比賽 =====
  function startMatch() {
    ensure3DDirector().then((d3) => { if (d3 && game) draw(performance.now()); });
    const amisTeam = Data.loadSavedAmisLineup(db);
    const oppTeam = Data.buildOpponentTeam(db, cfg.oppKey, amisTeam);
    game = Engine.createGame({
      awayTeam: oppTeam,
      homeTeam: amisTeam,
      innings: cfg.innings,
      seed: Date.now() & 0x7fffffff
    });
    game.teams.away.substitutions = oppTeam.substitutions || [];
    game.teams.home.substitutions = [];
    st.phase = 'intro';
    st.paused = false;
    st.batterExpanded = false;
    st.swingMode = 'normal';
    st.stealQueued = false;
    st.selectedPitchIdx = 0;
    st.cursorX = 0; st.cursorY = 0;
    st.targetCursorX = 0; st.targetCursorY = 0;
    st.aimX = 0; st.aimY = 0;
    st.pitchMeterActive = false;
    st.pitchMeterPos = 0.5;
    st.activePitch = null;
    st.fieldAnim = null;
    st.introTimer = 3.2;
    st.controlRole = getControlRole();
    $('bbCpuBar').hidden = cfg.mode !== 'cpu';
    $('bbPauseOverlay').hidden = true;
    $('bbHandoffOverlay').hidden = true;
    $('bbBullpenOverlay').hidden = true;
    if ($('bbChyron')) $('bbChyron').classList.remove('is-show');
    setBodyInGame(true);
    Hud.renderIntroOverlay($('bbIntroOverlay'), game);
    $('bbIntroOverlay').hidden = false;
    const skipBtn = $('bbSkipIntroBtn');
    if (skipBtn) skipBtn.onclick = skipIntro;
    syncHud();
    startLoop();
  }
  function skipIntro() {
    if (st.phase !== 'intro') return;
    $('bbIntroOverlay').hidden = true;
    enterReadyState();
  }
  function enterReadyState() {
    if (!game || game.finished) {
      finishMatch();
      return;
    }
    st.phase = 'ready';
    st.controlRole = getControlRole();
    st.windupT = 0;
    st.pitchFlightT = -1;
    st.swingAnimT = 0;
    st.swingTriggered = false;
    st.pendingSwingInput = null;
    st.activePitch = null;
    st.fieldAnim = null;
    st.fieldingSession = null;
    st.joyVec.x = 0; st.joyVec.z = 0;
    st.pitchMeterActive = false;
    st.pitchMeterPos = 0.5;
    st.stealQueued = false;
    const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
    if (st.selectedPitchIdx >= pList.length) st.selectedPitchIdx = 0;
    syncHud();
    // 電腦投球（單人下半局打擊／雙人／觀戰）：0.6s 節奏後自動投球
    if (st.controlRole !== 'pitch') {
      st.betweenTimer = cfg.mode === 'cpu' ? (0.45 / cfg.cpuSpeed) : 0.60;
      st.phase = 'between';
    }
  }
  function syncHud() {
    if (!game) return;
    Hud.renderScoreboard($('bbScoreboard'), game);
    Hud.renderBatterCard($('bbBatterCard'), game, st.batterExpanded);
    const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
    const sel = pList[st.selectedPitchIdx] || pList[0];
    Hud.renderPitcherCard($('bbPitcherCard'), game, sel ? sel.name : '直球', st.controlRole === 'pitch');
    const isBat = st.controlRole === 'bat';
    const isPitch = st.controlRole === 'pitch';
    $('bbBatActions').hidden = !isBat;
    $('bbPitchActions').hidden = !isPitch;
    $('bbPowerBtn').setAttribute('aria-pressed', String(st.swingMode === 'power'));
    $('bbBuntBtn').setAttribute('aria-pressed', String(st.swingMode === 'bunt'));
    const canSteal = Boolean(game.bases[0] || game.bases[1]);
    $('bbStealBtn').disabled = !canSteal;
    syncFieldingPads();
  }
  function syncFieldingPads() {
    const sess = st.phase === 'fielding' ? st.fieldingSession : null;
    const isDef = Boolean(sess && sess.isPlayerDefense);
    const isOff = Boolean(sess && sess.isPlayerOffense);
    if ($('bbFieldPad')) $('bbFieldPad').hidden = !isDef;
    if ($('bbThrowPad')) $('bbThrowPad').hidden = !isDef;
    if ($('bbRunnerPad')) $('bbRunnerPad').hidden = !isOff;
    if ($('bbFieldTutorial')) $('bbFieldTutorial').hidden = !(isDef && !st.fieldTutorialShown && !sess.caughtOnce);
    if ($('bbActionCluster')) $('bbActionCluster').hidden = isDef || isOff;
    if ($('bbBatterCard')) $('bbBatterCard').hidden = isDef || isOff;
    if ($('bbPitcherCard')) $('bbPitcherCard').hidden = isDef || isOff;
    if ($('bbThrowFill') && isDef) {
      const pct = Math.round(Math.min(1, (sess.input.chargeTime || 0) / 0.85) * 100);
      $('bbThrowFill').style.width = `${pct}%`;
    }
  }
  // ===== 開始投球（電腦或玩家放開控球條） =====
  function launchPitch(pitchChoice, aimX, aimY, meterAccuracyBonus) {
    if (!game || game.finished) return;
    Cpu.maybeChangePitcher(game, Engine);
    const pitcher = Engine.getCurrentPitcher(game);
    const batter = Engine.getCurrentBatter(game).player;
    // 控球條準度誤差（正中央 0.5 誤差最小，邊緣略微放大散佈）
    let finalAimX = aimX;
    let finalAimY = aimY;
    if (typeof meterAccuracyBonus === 'number') {
      const err = meterAccuracyBonus * 0.42;
      finalAimX = Phys.clamp(aimX + Phys.randNormal(game.rng) * err, -1.6, 1.6);
      finalAimY = Phys.clamp(aimY + Phys.randNormal(game.rng) * err, -1.6, 1.6);
    }
    const pitch = Phys.computePitch(
      pitcher,
      Object.assign({}, pitchChoice, { batterBats: batter.bats }),
      finalAimX,
      finalAimY,
      Engine.getPitcherStaminaRatio(game),
      game.rng
    );
    st.activePitch = pitch;
    st.activePitchChoice = pitchChoice;
    st.windupT = 0.001;
    st.pitchFlightT = -1;
    st.swingAnimT = 0;
    st.swingTriggered = false;
    st.pendingSwingInput = null;
    st.phase = 'windup';
    // 若輪到電腦打擊（玩家投球或 CPU 觀戰），預先決定電腦是否出棒
    if (st.controlRole !== 'bat') {
      const plan = Cpu.chooseSwing(game, pitch, cfg.difficulty);
      plan.precomputedPitch = pitch;
      st.pendingSwingInput = plan;
    }
  }
  // 玩家按下揮棒（在投球飛行中或剛出手時）
  function triggerPlayerSwing() {
    if (st.controlRole !== 'bat' || st.swingTriggered) return;
    if (st.phase !== 'flight' && st.phase !== 'windup') return;
    st.swingTriggered = true;
    st.swingAnimT = 0.001;
    // 計算時機誤差：理想擊球點在 flightT = 0.88（-1 太早 ~ +1 太晚）
    const idealT = 0.88;
    const rawT = st.phase === 'windup' ? -0.35 : st.pitchFlightT;
    const timingError = Phys.clamp((rawT - idealT) * 2.2, -1, 1);
    st.pendingSwingInput = {
      swung: true,
      cursorX: st.cursorX,
      cursorY: st.cursorY,
      timingError,
      mode: st.swingMode,
      steal: st.stealQueued,
      precomputedPitch: st.activePitch
    };
    if (st.soundOn) Sound.playSwing();
  }
  // 產生游標旁即時回饋標籤
  function makeSwingFeedback(swingInput, pitch, swingRes) {
    if (!swingInput || !swingInput.swung || !pitch) return null;
    const te = swingInput.timingError || 0;
    const timing = te < -0.22 ? '太早' : te > 0.22 ? '太晚' : '剛好！';
    const dy = swingInput.cursorY - pitch.endY;
    let contact = '';
    if (swingRes && swingRes.outcome === 'whiff') {
      contact = '揮空';
    } else {
      contact = dy > 0.24 ? '打到上緣' : dy < -0.24 ? '打到下緣' : '打到中心';
    }
    const good = timing === '剛好！' && contact === '打到中心';
    const color = good ? '#ffd84d' : (swingRes && swingRes.outcome === 'whiff') ? '#94a3b8' : '#7dd3fc';
    return {
      x: swingInput.cursorX,
      y: swingInput.cursorY,
      timing,
      contact,
      color,
      t: 0
    };
  }
  // 結算這一球並啟動下三分之一字幕或 3/4 守備動畫
  function settleCurrentPitch() {
    const preSnap = Fielding ? Fielding.capturePrePitchSnapshot(game) : null;
    const prevBases = game.bases.slice();
    const prevHalf = game.half;
    const prevInning = game.inning;
    const batterName = Engine.getCurrentBatter(game).player.name;
    const swingInput = st.pendingSwingInput || {
      swung: false,
      steal: st.stealQueued,
      precomputedPitch: st.activePitch
    };
    const res = Engine.resolvePitch(
      game,
      st.activePitchChoice,
      st.activePitch.aimX,
      st.activePitch.aimY,
      swingInput
    );
    if (swingInput.swung && st.controlRole === 'bat') {
      st.swingFeedback = makeSwingFeedback(swingInput, res.pitch, res.swing);
    }
    if (res.stealResult && st.soundOn) {
      Sound.playBall();
    }
    // 若打進場內：閃光環 + 微震動 + 切換到 3/4 俯視守備畫面
    if (res.swing && res.swing.outcome === 'inplay' && res.field) {
      st.impactFlash = { x: res.pitch.endX, y: res.pitch.endY, t: 0 };
      st.shakeT = res.field.result === 'HR' ? 1.0 : 0.6;
      if (st.soundOn) {
        if (res.field.result === 'HR') Sound.playHomeRun();
        else Sound.playHit();
      }
      const isHR = res.field.result === 'HR';
      const sub = `初速 ${res.swing.exitVelo} km/h・飛行 ${res.swing.distanceM} 公尺`;
      const useInteractive = !isHR && Fielding && preSnap && cfg.mode !== 'cpu' && ((st.controlRole === 'pitch' && cfg.fieldingMode === 'manual') || st.controlRole === 'bat');
      if (useInteractive) {
        Fielding.restorePrePitchForManualFielding(game, preSnap);
        const isDef = st.controlRole === 'pitch' && cfg.fieldingMode === 'manual';
        st.fieldingSession = Fielding.createSession(game, res.swing, res.field, { playerDefense: isDef, playerOffense: st.controlRole === 'bat', difficulty: cfg.difficulty });
        const bName = res.swing.battedType === 'grounder' ? '滾地球' : (res.swing.battedType === 'liner' ? '平飛球' : '飛球');
        Hud.renderChyron($('bbChyron'), isDef ? '手動守備' : '場內球', `${batterName} 擊出${bName}！`, sub, 'info');
        st.fieldAnim = null;
        st.phase = 'fielding';
        syncHud(); return;
      }
      const tone = isHR ? 'hr' : (res.field.bases > 0 ? 'hit' : 'out');
      const badge = isHR ? '全壘打' : res.field.label;
      Hud.renderChyron($('bbChyron'), badge, res.play.text, sub, tone);
      st.fieldAnim = {
        t: 0,
        duration: isHR ? 2.6 : 1.75,
        swing: res.swing,
        field: res.field,
        prevBases,
        batterName,
        halfChanged: (game.half !== prevHalf || game.inning !== prevInning)
      };
      st.phase = 'fielding';
      if (director3D) {
        const bType = res.swing.battedType;
        const seqKind = isHR ? 'homerun' : (bType === 'grounder' ? 'grounder' : (bType === 'liner' ? 'liner' : 'fly'));
        director3D.startSequence(seqKind, { fielderPos: res.field.fielderPos, landing: res.field.landing, result: res.field.result, bases: res.field.bases, caughtInAir: res.field.caughtInAir, runsScored: res.play.runs || 0, isAmisBat: Engine.getOffenseKey(game) === 'home' }, cfg.mode === 'cpu' ? cfg.cpuSpeed : 1);
      }
      syncHud(); return;
    }
    // 非場內球（好球／壞球／界外／三振／保送）
    const ptype = res.play.type;
    if (st.soundOn) {
      if (ptype === 'strikeout') Sound.playStrikeout();
      else if (ptype === 'walk' || ptype === 'hbp') Sound.playWalk();
      else if (ptype === 'strike' || ptype === 'whiff') Sound.playStrike();
      else Sound.playBall();
    }
    const badgeMap = {
      strike: '好球', whiff: '揮空', ball: '壞球', foul: '界外',
      strikeout: '三振', walk: '保送', hbp: '觸身球', steal_out: '阻殺'
    };
    const tone = (ptype === 'strikeout' || ptype === 'steal_out') ? 'out' : (ptype === 'walk' ? 'hit' : 'info');
    Hud.renderChyron($('bbChyron'), badgeMap[ptype] || '播報', res.play.text, '', tone);
    if (director3D && (ptype === 'strikeout' || ptype === 'walk' || ptype === 'steal_out')) {
      director3D.startSequence(ptype === 'steal_out' ? 'steal' : ptype, {}, cfg.mode === 'cpu' ? cfg.cpuSpeed : 1);
    }
    syncHud();
    afterPlayResolved(game.half !== prevHalf || game.inning !== prevInning);
  }
  function afterPlayResolved(halfChanged) {
    if (game.finished) {
      finishMatch();
      return;
    }
    if (halfChanged && cfg.mode === '2p') {
      show2PHandoff();
      return;
    }
    enterReadyState();
  }
  function show2PHandoff() {
    st.phase = 'handoff';
    const off = Engine.getOffense(game);
    const slot = Engine.getCurrentBatter(game);
    const orderNum = (off.batterIdx % off.lineup.length) + 1;
    $('bbHandoffTitle').textContent = `${game.inning}局${game.half === 'top' ? '上' : '下'}・輪到 ${off.name} 進攻`;
    $('bbHandoffDesc').textContent = `目前比分 ${game.teams.away.shortName} ${game.teams.away.score}：${game.teams.home.score} ${game.teams.home.shortName}｜下一棒：第 ${orderNum} 棒 ${slot.player.name}（${slot.pos}）`;
    $('bbHandoffOverlay').hidden = false;
  }
  function finishMatch() {
    st.phase = 'end'; stopLoop(); setBodyInGame(false);
    const mvp = Engine.pickMvp ? Engine.pickMvp(game) : null;
    if (director3D) {
      director3D.enterVictoryStage(game.winner === 'away' ? game.teams.away : game.teams.home);
      director3D.renderFrame({ ...st, game }, 0.016, 1.0);
    }
    Hud.renderEndScreen($('bbEndScreen'), game, mvp);
    if ($('bbRematchBtn')) $('bbRematchBtn').onclick = startMatch;
    if ($('bbChangeOppBtn')) $('bbChangeOppBtn').onclick = returnToMenu;
    if ($('bbBackGeo03Btn')) $('bbBackGeo03Btn').onclick = () => { root.location.href = 'geo03.html'; };
    if ($('bbShowDetailBtn')) $('bbShowDetailBtn').onclick = () => { $('bbDetailModal').hidden = false; };
    if ($('bbCloseDetailBtn')) $('bbCloseDetailBtn').onclick = () => { $('bbDetailModal').hidden = true; };
  }
  function returnToMenu() {
    st.phase = 'menu';
    st.paused = false;
    st.fieldingSession = null;
    syncFieldingPads();
    stopLoop();
    $('bbPauseOverlay').hidden = true;
    $('bbIntroOverlay').hidden = true;
    $('bbHandoffOverlay').hidden = true;
    setBodyInGame(false);
    renderMenu();
  }
  // ===== 電腦觀戰「直接看結果」 =====
  function instantFinishCpuGame() {
    if (!game || game.finished) return;
    let guard = 0;
    while (!game.finished && guard < 1200) {
      guard++;
      Cpu.maybeChangePitcher(game, Engine);
      const pPlan = Cpu.choosePitch(game, cfg.difficulty);
      const pitcher = Engine.getCurrentPitcher(game);
      const batter = Engine.getCurrentBatter(game).player;
      const pitch = Phys.computePitch(
        pitcher,
        Object.assign({}, pPlan.pitchChoice, { batterBats: batter.bats }),
        pPlan.aimX,
        pPlan.aimY,
        Engine.getPitcherStaminaRatio(game),
        game.rng
      );
      const sPlan = Cpu.chooseSwing(game, pitch, cfg.difficulty);
      sPlan.precomputedPitch = pitch;
      Engine.resolvePitch(game, pPlan.pitchChoice, pPlan.aimX, pPlan.aimY, sPlan);
    }
    finishMatch();
  }
  // ===== 主更新與繪圖迴圈（嚴格零閒置耗電） =====
  function tick(ts) {
    rafId = null;
    if (document.hidden || st.paused || st.phase === 'menu' || st.phase === 'end') {
      lastFrameTs = 0;
      return;
    }
    const rawDt = lastFrameTs ? Math.min(0.05, (ts - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = ts;
    const speedMult = cfg.mode === 'cpu' ? cfg.cpuSpeed : 1;
    const dt = rawDt * speedMult; lastDt = dt;
    update(dt, rawDt);
    draw(ts);
    rafId = root.requestAnimationFrame(tick);
  }
  function startLoop() {
    if (rafId != null || document.hidden || st.paused || st.phase === 'menu' || st.phase === 'end') return;
    lastFrameTs = 0;
    rafId = root.requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (rafId != null) {
      root.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastFrameTs = 0;
  }
  function update(dt, rawDt) {
    // 1. 鍵盤移動游標／瞄準（平滑慣性）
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
    // 2. 投球準度條指針來回擺動
    if (st.pitchMeterActive && st.phase === 'ready') {
      st.pitchMeterHoldMs += rawDt * 1000;
      st.pitchMeterPos += st.pitchMeterDir * rawDt * 1.45;
      if (st.pitchMeterPos >= 1) { st.pitchMeterPos = 1; st.pitchMeterDir = -1; }
      if (st.pitchMeterPos <= 0) { st.pitchMeterPos = 0; st.pitchMeterDir = 1; }
    }
    // 3. 特效淡出
    if (st.shakeT > 0) st.shakeT = Math.max(0, st.shakeT - rawDt * 6.5);
    if (st.impactFlash) {
      st.impactFlash.t += rawDt / 0.14;
      if (st.impactFlash.t >= 1) st.impactFlash = null;
    }
    if (st.swingFeedback) {
      st.swingFeedback.t += rawDt / 0.95;
      if (st.swingFeedback.t >= 1) st.swingFeedback = null;
    }
    if (st.swingAnimT > 0 && st.swingAnimT < 1) {
      st.swingAnimT = Math.min(1, st.swingAnimT + rawDt / 0.36);
    }
    // 4. 各階段狀態機
    if (st.phase === 'intro') {
      st.introTimer -= rawDt;
      if (st.introTimer <= 0) skipIntro();
      return;
    }
    if (st.phase === 'between') {
      st.betweenTimer -= dt;
      if (st.betweenTimer <= 0) {
        const plan = Cpu.choosePitch(game, cfg.difficulty);
        launchPitch(plan.pitchChoice, plan.aimX, plan.aimY, null);
      }
      return;
    }
    if (st.phase === 'windup') {
      const windupDur = 0.72 / Math.max(0.5, cfg.pitchSpeed);
      st.windupT += dt / windupDur;
      if (st.windupT >= 0.72 && st.pitchFlightT < 0) {
        st.pitchFlightT = 0;
        st.phase = 'flight';
      }
      return;
    }
    if (st.phase === 'flight') {
      if (!st.activePitch) { st.phase = 'ready'; return; }
      st.windupT = Math.min(1, st.windupT + dt / 0.35);
      const flightDur = (st.activePitch.flightTime || 0.64) / Math.max(0.45, cfg.pitchSpeed);
      st.pitchFlightT += dt / flightDur;
      // 電腦打者在抵達本壘板前觸發揮棒動畫
      if (st.controlRole !== 'bat' && st.pendingSwingInput && st.pendingSwingInput.swung && !st.swingTriggered && st.pitchFlightT >= 0.74) {
        st.swingTriggered = true;
        st.swingAnimT = 0.001;
        if (st.soundOn) Sound.playSwing();
      }
      if (st.pitchFlightT >= 1.0) {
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
        if (st.soundOn) { if (committed.outs > 0) Sound.playStrikeout(); else Sound.playHit(); }
        Hud.renderChyron($('bbChyron'), committed.badge, committed.text, '', committed.tone);
        st.fieldingSession = null;
        syncHud();
        afterPlayResolved(committed.halfEnded);
      }
      return;
    }
    if (st.phase === 'fielding' && st.fieldAnim) {
      st.fieldAnim.t += dt / st.fieldAnim.duration;
      if (st.fieldAnim.t >= 1.0) {
        const hc = st.fieldAnim.halfChanged;
        st.fieldAnim = null;
        afterPlayResolved(hc);
      }
    }
  }
  function draw(ts) {
    const canvas = $('bbCanvas');
    if (!canvas || !game) return;
    const ctx = canvas.getContext('2d');
    if (director3D) {
      director3D.renderFrame({ ...st, game }, lastDt, (ts || performance.now()) * 0.001);
      director3D.drawOverlay2D(ctx, st);
      return;
    }
    if (director3DLoading && !webglFailed) return;
    if (st.phase === 'fielding' && st.fieldAnim) RenderField.render(ctx, game, st.fieldAnim, ts, reducedMotion);
    else RenderPitch.render(ctx, game, st, ts);
  }
  // ===== 投球按住／放開處理 =====
  function beginPitchMeter() {
    if (st.controlRole !== 'pitch' || st.phase !== 'ready' || st.pitchMeterActive) return;
    st.pitchMeterActive = true;
    st.pitchMeterPos = 0.08;
    st.pitchMeterDir = 1;
    st.pitchMeterHoldMs = 0;
  }
  function releasePitchMeter() {
    if (!st.pitchMeterActive || st.controlRole !== 'pitch' || st.phase !== 'ready') return;
    st.pitchMeterActive = false;
    const pList = Phys.getPitchList(Engine.getCurrentPitcher(game));
    const choice = pList[st.selectedPitchIdx] || pList[0];
    // 簡報筆瞬間點擊（< 110ms）給予中等穩定度 0.22；長按則依離中央 0.5 的距離決定準度
    const accuracyErr = st.pitchMeterHoldMs < 110 ? 0.22 : Math.abs(st.pitchMeterPos - 0.5) * 2;
    launchPitch(choice, st.aimX, st.aimY, accuracyErr);
  }
  // ===== 換投選單 =====
  function openBullpen() {
    if (!game) return;
    const defKey = Engine.getDefenseKey(game);
    const def = game.teams[defKey];
    const list = $('bbBullpenList');
    list.innerHTML = def.pitchers.map((p, idx) => {
      const used = def.usedPitcherIds.has(p.id);
      const isCur = idx === def.activePitcherIdx;
      return `
        <button type="button" class="bb-bullpen-item" data-bp-idx="${idx}" ${used ? 'disabled' : ''}>
          <span>#${p.number} ${p.name}（${p.throws === 'L' ? '左投' : '右投'}・${p.pitching.velo} km/h・OVR ${p.ovr}）</span>
          <span>${isCur ? '投球中' : used ? '已登板' : '上場'}</span>
        </button>
      `;
    }).join('');
    st.paused = true;
    stopLoop();
    $('bbBullpenOverlay').hidden = false;
  }
  function closeBullpen() {
    $('bbBullpenOverlay').hidden = true;
    st.paused = false;
    startLoop();
  }
  function togglePause(forceState) {
    if (st.phase === 'menu' || st.phase === 'end') return;
    st.paused = typeof forceState === 'boolean' ? forceState : !st.paused;
    $('bbPauseOverlay').hidden = !st.paused;
    if (st.paused) {
      st.showZoneGrid = true;
      draw(performance.now());
      stopLoop();
    } else {
      st.showZoneGrid = false;
      startLoop();
    }
  }
  // ===== 事件監聽器 =====
  function bindEvents() {
    // 選單點擊
    $('bbOppGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-opp]');
      if (!card) return;
      cfg.oppKey = card.dataset.opp;
      renderMenu();
    });
    document.querySelectorAll('.bb-seg-row').forEach(row => {
      row.addEventListener('click', (e) => {
        const btn = e.target.closest('.bb-seg');
        if (!btn || btn.disabled) return;
        const g = row.dataset.group;
        if (g === 'innings') cfg.innings = Number(btn.dataset.val);
        else if (g === 'pitchSpeed') cfg.pitchSpeed = Number(btn.dataset.val);
        else if (g === 'mode') cfg.mode = btn.dataset.val;
        else if (g === 'difficulty') cfg.difficulty = btn.dataset.val;
        else if (g === 'fieldingMode') cfg.fieldingMode = btn.dataset.val;
        syncMenuControls();
      });
    });
    $('bbStartBtn').addEventListener('click', startMatch);
    // 頂部控制鍵
    $('bbPauseBtn').addEventListener('click', () => togglePause());
    $('bbResumeBtn').addEventListener('click', () => togglePause(false));
    $('bbBackMenuBtn').addEventListener('click', returnToMenu);
    $('bbToggleGridBtn').addEventListener('click', () => {
      st.showZoneGrid = !st.showZoneGrid;
      $('bbToggleGridBtn').textContent = `九宮格輔助線：${st.showZoneGrid ? '開' : '關'}`;
      draw(performance.now());
    });
    $('bbSoundBtn').addEventListener('click', () => {
      st.soundOn = !st.soundOn;
      $('bbSoundBtn').textContent = `音效：${st.soundOn ? '開' : '關'}`;
      $('bbSoundBtn').setAttribute('aria-pressed', String(st.soundOn));
    });
    $('bbFsBtn').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen && document.exitFullscreen().catch(() => {});
      }
    });
    // CPU 觀戰倍速
    $('bbCpuBar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cpu-speed]');
      if (!btn) return;
      cfg.cpuSpeed = Number(btn.dataset.cpuSpeed);
      $('bbCpuBar').querySelectorAll('[data-cpu-speed]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
    $('bbCpuInstantBtn').addEventListener('click', instantFinishCpuGame);
    // 打者卡展開／收合
    $('bbBatterCard').addEventListener('click', (e) => {
      if (e.target.closest('[data-toggle-batter]')) {
        st.batterExpanded = !st.batterExpanded;
        syncHud();
      }
    });
    // 投手卡點選球種
    $('bbPitchChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-pitch-idx]');
      if (!chip) return;
      st.selectedPitchIdx = Number(chip.dataset.pitchIdx);
      syncHud();
    });
    $('bbPitcherCard').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-pitch-idx]');
      if (!chip || st.controlRole !== 'pitch') return;
      st.selectedPitchIdx = Number(chip.dataset.pitchIdx);
      syncHud();
    });
    // 打擊與投球行動鍵
    $('bbSwingBtn').addEventListener('click', triggerPlayerSwing);
    $('bbPowerBtn').addEventListener('click', () => {
      st.swingMode = st.swingMode === 'power' ? 'normal' : 'power';
      syncHud();
    });
    $('bbBuntBtn').addEventListener('click', () => {
      st.swingMode = st.swingMode === 'bunt' ? 'normal' : 'bunt';
      syncHud();
    });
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
      const btn = e.target.closest('[data-bp-idx]');
      if (!btn || btn.disabled) return;
      Engine.changePitcher(game, Engine.getDefenseKey(game), Number(btn.dataset.bpIdx));
      st.selectedPitchIdx = 0;
      closeBullpen();
      syncHud();
    });
    $('bbHandoffOkBtn').addEventListener('click', () => {
      $('bbHandoffOverlay').hidden = true;
      enterReadyState();
    });
    $('bbIgnorePortraitBtn').addEventListener('click', () => {
      st.ignorePortrait = true;
      $('bbPortraitTip').hidden = true;
    });
    // 畫布滑鼠／觸控定位與揮棒／跳過全壘打繞壘
    const canvas = $('bbCanvas');
    const mapPointer = (e) => {
      const rect = canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * RenderPitch.W;
      const ly = ((e.clientY - rect.top) / rect.height) * RenderPitch.H;
      if (director3D && director3D.stageToZone) return director3D.stageToZone((lx / RenderPitch.W) * 1600, (ly / RenderPitch.H) * 900);
      return RenderPitch.zonePxToNorm(lx, ly);
    };
    canvas.addEventListener('pointermove', (e) => {
      if (st.paused || st.phase === 'menu' || st.phase === 'end') return;
      const n = mapPointer(e);
      if (st.controlRole === 'bat') {
        st.targetCursorX = n.x;
        st.targetCursorY = n.y;
      } else if (st.controlRole === 'pitch' && st.phase === 'ready') {
        st.aimX = n.x;
        st.aimY = n.y;
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (st.phase === 'fielding' && st.fieldAnim && st.fieldAnim.field.result === 'HR') {
        st.fieldAnim.t = 1;
        return;
      }
      if (st.controlRole === 'bat') {
        const n = mapPointer(e);
        st.targetCursorX = n.x; st.targetCursorY = n.y;
        triggerPlayerSwing();
      } else if (st.controlRole === 'pitch' && st.phase === 'ready') {
        const n = mapPointer(e);
        st.aimX = n.x; st.aimY = n.y;
        beginPitchMeter();
      }
    });
    canvas.addEventListener('pointerup', () => {
      if (st.pitchMeterActive) releasePitchMeter();
    });
    // 鍵盤與簡報筆支援
    root.addEventListener('keydown', (e) => {
      if (st.phase === 'menu' || st.phase === 'end') return;
      if (e.code === 'Escape') { e.preventDefault(); togglePause(); return; }
      if (st.paused) return;
      if (st.phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault(); skipIntro(); return;
      }
      if (st.phase === 'handoff' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault(); $('bbHandoffOverlay').hidden = true; enterReadyState(); return;
      }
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
      } else if (e.code === 'KeyZ') {
        st.swingMode = st.swingMode === 'power' ? 'normal' : 'power'; syncHud();
      } else if (e.code === 'KeyX') {
        st.swingMode = st.swingMode === 'bunt' ? 'normal' : 'bunt'; syncHud();
      } else if (e.code === 'KeyS' && st.controlRole === 'bat') {
        st.stealQueued = !st.stealQueued;
      } else if (e.code === 'PageDown' || e.code === 'PageUp') {
        e.preventDefault();
        if (st.controlRole === 'pitch') {
          const len = Phys.getPitchList(Engine.getCurrentPitcher(game)).length;
          st.selectedPitchIdx = (st.selectedPitchIdx + (e.code === 'PageDown' ? 1 : len - 1)) % len;
          syncHud();
        } else if (st.controlRole === 'bat') {
          const modes = ['normal', 'power', 'bunt'];
          st.swingMode = modes[(modes.indexOf(st.swingMode) + 1) % modes.length];
          syncHud();
        }
      } else if (/^Digit[1-5]$/.test(e.code) && st.controlRole === 'pitch') {
        const idx = Number(e.code.slice(-1)) - 1;
        const len = Phys.getPitchList(Engine.getCurrentPitcher(game)).length;
        if (idx < len) { st.selectedPitchIdx = idx; syncHud(); }
      }
    });
    root.addEventListener('keyup', (e) => {
      st.keysDown.delete(e.code);
      if ((e.code === 'Space' || e.code === 'Enter') && st.pitchMeterActive) releasePitchMeter();
      if (/^Digit[1-4]$/.test(e.code) && st.phase === 'fielding' && st.fieldingSession && st.fieldingSession.isPlayerDefense && Fielding) {
        Fielding.releaseThrow(st.fieldingSession, Number(e.code.slice(-1)));
      }
    });
    // 頁籤切換背景時嚴格停止 rAF（零閒置 CPU）
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else if (!st.paused && st.phase !== 'menu' && st.phase !== 'end') startLoop();
    });
    root.addEventListener('resize', () => { updateStageScale(); checkPortraitPrompt(); });
    document.querySelectorAll('.bb-q-btn').forEach(btn => { btn.addEventListener('click', () => { document.querySelectorAll('.bb-q-btn').forEach(b => b.classList.remove('is-active')); btn.classList.add('is-active'); if (director3D) director3D.setQuality(btn.dataset.quality); }); });
    // 手動守備虛擬搖桿、撲接、傳球與跑壘按鈕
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
    startMatch, skipIntro, returnToMenu, instantFinishCpuGame,
    setConfig: (patch) => { Object.assign(cfg, patch); renderMenu(); },
    ensure3D: ensure3DDirector, has3D: () => Boolean(director3D),
    getDirector: () => director3D
  };
  async function init() {
    try {
      db = await Data.fetchAllData('assets/baseball/data');
      renderMenu(); bindEvents(); updateStageScale();
      const q = new URLSearchParams(root.location.search);
      const sc = q.get('scene');
      if (sc) {
        if (q.get('opp')) cfg.oppKey = q.get('opp');
        if (q.get('innings')) cfg.innings = Number(q.get('innings'));
        renderMenu();
        if (sc === 'end') { startMatch(); instantFinishCpuGame(); }
        else if (sc !== 'menu') { startMatch(); stopLoop(); root.__bbDebug.setupScene(sc); }
      }
    } catch (err) {
      // 直接雙擊 html 檔（file://）時瀏覽器不准讀資料檔：說清楚要怎麼開
      const box = $('bbMenuError');
      if (box) {
        box.hidden = false;
        box.innerHTML = root.location.protocol === 'file:'
          ? '這個遊戲要從網站開啟，直接打開下載的檔案讀不到球員資料。請到 <a href="https://geo.twranger.com/baseball.html">geo.twranger.com/baseball.html</a> 玩。'
          : '球員資料載入失敗。請重新整理頁面；如果一直失敗，請檢查網路連線。';
      }
      const sb = $('bbStartBtn');
      if (sb) sb.disabled = true;
      const note = $('bbSavedNote');
      if (note) note.textContent = '';
      console.error(err);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
