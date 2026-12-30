// Main Controller: Wires Interlocking Panel, Simulation Loop, Timetable UI, and Modals

(function () {
  const interlocking = new Interlocking();

  const uiState = {
    selectedSignal: null,
    hoverSignal: null,
    cancelMode: false,
    callingOnMode: false,
    ttDockMode: 'normal', // 'normal' | 'min' | 'max'
    activeSideTab: 'timetable' // 'timetable' | 'log'
  };
  let uiDirty = true;
  let lastHudKey = '';
  let lastTransitHtml = '';
  let lastTimetableHtml = '';
  let lastRenderTime = 0;
  const RENDER_INTERVAL_MS = 33; // ~30fps cap while active; instant render on user interaction

  function markUiDirty() {
    uiDirty = true;
  }

  function formatAspectLabel(aspect) {
    if (aspect === 'C') return '誘導現示（低速連結）';
    if (aspect === 'G') return '進行（青）';
    if (aspect === 'Y') return '注意（黄）';
    if (aspect === 'W') return '入換進行（白）';
    return '停止（赤）';
  }

  // DOM References
  const dom = {
    brandTitle: document.getElementById('brand-title'),
    brandSub: document.getElementById('brand-sub'),
    clock: document.getElementById('sim-clock'),
    shiftBadge: document.getElementById('shift-badge'),
    clockModePill: document.getElementById('clock-mode-pill'),
    hardModePill: document.getElementById('hard-mode-pill'),
    hudScore: document.getElementById('hud-score'),
    hudProgress: document.getElementById('hud-progress'),
    scoreToastHost: document.getElementById('score-toast-host'),
    sysLed: document.getElementById('sys-led'),
    btnPause: document.getElementById('btn-pause'),
    speedBtns: Array.from(document.querySelectorAll('.speed-btn')),
    topClockBtns: Array.from(document.querySelectorAll('.clock-btn')),
    btnTitle: document.getElementById('btn-title'),
    btnSound: document.getElementById('btn-sound'),
    btnRestart: document.getElementById('btn-restart'),
    btnShiftMenu: document.getElementById('btn-shift-menu'),
    btnHelp: document.getElementById('btn-help'),
    startScreen: document.getElementById('start-screen'),
    startBtnQuick: document.getElementById('start-btn-quick'),
    startBtnStages: document.getElementById('start-btn-stages'),
    startBtnHelp: document.getElementById('start-btn-help'),
    startStageGrid: document.getElementById('start-stage-grid'),
    btnCallingOn: document.getElementById('btn-calling-on'),
    btnCancelMode: document.getElementById('btn-cancel-mode'),
    appShell: document.querySelector('.app-shell'),
    panelSection: document.querySelector('.panel-section'),
    boardContainer: document.getElementById('board-container'),
    cancelModeBanner: document.getElementById('cancel-mode-banner'),
    callingOnBanner: document.getElementById('calling-on-banner'),
    btnToggleLevers: document.getElementById('btn-toggle-levers'),
    leverDesk: document.getElementById('lever-desk'),
    lampDown: document.getElementById('lamp-approach-down'),
    lampUp: document.getElementById('lamp-approach-up'),
    lampDownText: document.getElementById('lamp-down-text'),
    lampUpText: document.getElementById('lamp-up-text'),
    msgBox: document.getElementById('interlock-msg'),
    msgTag: document.getElementById('interlock-msg-tag'),
    msgText: document.getElementById('interlock-msg-text'),
    bottomDock: document.getElementById('bottom-dock'),
    tabTimetable: document.getElementById('tab-timetable'),
    tabLog: document.getElementById('tab-log'),
    paneTimetable: document.getElementById('pane-timetable'),
    paneLog: document.getElementById('pane-log'),
    logUnreadDot: document.getElementById('log-unread-dot'),
    btnTtMin: document.getElementById('btn-tt-min'),
    btnTtMax: document.getElementById('btn-tt-max'),
    timetableTitle: document.getElementById('timetable-title'),
    timetableMeta: document.getElementById('timetable-meta'),
    thCol4: document.getElementById('th-col4'),
    thCol5: document.getElementById('th-col5'),
    transitStrip: document.getElementById('transit-strip'),
    timetableBody: document.getElementById('timetable-body'),
    logList: document.getElementById('log-list'),
    btnClearLog: document.getElementById('btn-clear-log'),
    signalKnobsRow: document.getElementById('signal-knobs-row'),
    turnoutKnobsRow: document.getElementById('turnout-knobs-row'),
    stageGrid: document.getElementById('stage-grid'),
    clockModeBtns: Array.from(document.querySelectorAll('.clock-mode-btn')),
    chkHardMode: document.getElementById('chk-hard-mode'),

    // Modals
    modalShift: document.getElementById('modal-shift'),
    closeShiftModal: document.getElementById('close-shift-modal'),
    shiftOptions: Array.from(document.querySelectorAll('.shift-option')),
    modalResult: document.getElementById('modal-result'),
    resRank: document.getElementById('res-rank'),
    resTitle: document.getElementById('res-title'),
    resScore: document.getElementById('res-score'),
    resStats: document.getElementById('res-stats'),
    resBreakdown: document.getElementById('res-breakdown'),
    btnRetryShift: document.getElementById('btn-retry-shift'),
    btnChooseOther: document.getElementById('btn-choose-other'),
    modalHelp: document.getElementById('modal-help'),
    closeHelpModal: document.getElementById('close-help-modal'),
    btnHelpOk: document.getElementById('btn-help-ok')
  };

  function setStatusMessage(level, tag, text) {
    dom.msgBox.setAttribute('data-level', level);
    dom.msgTag.textContent = tag;
    dom.msgText.textContent = text;
  }

  function addLog(timeStr, level, text) {
    const entry = document.createElement('div');
    entry.className = `log-entry lvl-${level}`;
    const tSpan = document.createElement('span');
    tSpan.className = 'log-time';
    tSpan.textContent = timeStr;
    const mSpan = document.createElement('span');
    mSpan.className = 'log-msg';
    mSpan.textContent = text;
    entry.appendChild(tSpan);
    entry.appendChild(mSpan);
    dom.logList.prepend(entry);

    // Keep log tidy (max 80 entries)
    while (dom.logList.children.length > 80) {
      dom.logList.removeChild(dom.logList.lastChild);
    }
    if ((level === 'warn' || level === 'error') && uiState.activeSideTab !== 'log' && dom.logUnreadDot) {
      dom.logUnreadDot.hidden = false;
    }
  }

  function showScoreDelta(label, delta) {
    if (!dom.scoreToastHost) return;
    const toast = document.createElement('div');
    toast.className = `score-toast ${delta >= 0 ? 'pos' : 'neg'}`;
    const sign = delta >= 0 ? '+' : '';
    toast.textContent = `${label} ${sign}${delta}`;
    dom.scoreToastHost.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 2400);
  }

  const sim = new Simulation(interlocking, {
    onLog(timeStr, level, msg) {
      addLog(timeStr, level, msg);
    },
    onScoreDelta({ label, delta }) {
      showScoreDelta(label, delta);
    },
    onTurnoutsCompleted(turnoutTick) {
      markUiDirty();
      if (turnoutTick.clearedRoutes.length > 0) {
        SOUND.routeSet();
        if (dom.msgTag.textContent === '転てつ器転換中') {
          const r = turnoutTick.clearedRoutes[turnoutTick.clearedRoutes.length - 1];
          const aspectLabel = formatAspectLabel(interlocking.signals[r.signal]);
          setStatusMessage('ok', interlocking.activeRoutes[r.id]?.isCallingOn ? '誘導信号現示' : '進路開通', `進路「${r.name}」が開通しました。白線点灯・${r.signal} ${aspectLabel}。`);
        }
      } else if (turnoutTick.completedTurnouts.length > 0 && dom.msgTag.textContent === '単独転換') {
        const id = turnoutTick.completedTurnouts[turnoutTick.completedTurnouts.length - 1];
        const to = STATION.TURNOUTS[id];
        const posLabel = interlocking.turnouts[id] === 'N' ? '定位（N）' : '反位（R）';
        setStatusMessage('info', '単独転換完了', `${to ? to.name : `${id}号`}が${posLabel}に転換・鎖錠されました。`);
      }
    },
    onShiftComplete(evalData) {
      showResultModal(evalData);
    }
  });

  const renderer = new Renderer(document.getElementById('interlocking-svg'), {
    onEntranceClick(signalId) {
      markUiDirty();
      handleEntranceClick(signalId);
    },
    onEntranceHover(signalId) {
      if (uiState.hoverSignal !== signalId) {
        uiState.hoverSignal = signalId;
        markUiDirty();
      }
    },
    onExitClick(exitId) {
      markUiDirty();
      handleExitClick(exitId);
    }
  });

  // ===== Physical Lever/Knob Desk (stage-aware, dynamically rebuilt per stage) =====
  let signalLeverNodes = {};
  let turnoutKnobNodes = {};

  function buildLeverDesk() {
    const cfg = STATION.getStage().leverDesk;
    signalLeverNodes = {};
    turnoutKnobNodes = {};

    // 1. Red Signal Levers
    dom.signalKnobsRow.innerHTML = '';
    cfg.signalLevers.forEach((lvr) => {
      const unit = document.createElement('div');
      unit.className = 'knob-unit knob-unit-3pos';
      unit.dataset.leverId = lvr.id;

      const leftNotchHtml = lvr.leftSig
        ? `<button type="button" class="dial-notch dial-notch-left" data-pos="L" title="${lvr.leftSig}（左回転・反位）">${lvr.leftSig}</button>`
        : '';
      const rightNotchHtml = lvr.rightSig
        ? `<button type="button" class="dial-notch dial-notch-right" data-pos="R" title="${lvr.rightSig}（右回転・反位）">${lvr.rightSig}</button>`
        : '';

      unit.innerHTML = `
        <div class="knob-lamps">
          ${lvr.leftSig ? `<span class="knob-lamp-wrap"><span class="knob-jewel" data-role="lamp-l"></span>L</span>` : ''}
          <span class="knob-lamp-wrap"><span class="knob-jewel" data-role="lamp-n"></span>N</span>
          ${lvr.rightSig ? `<span class="knob-lamp-wrap"><span class="knob-jewel" data-role="lamp-r"></span>R</span>` : ''}
        </div>
        <div class="knob-dial">
          ${leftNotchHtml}
          <button type="button" class="dial-notch dial-notch-top" data-pos="N" title="定位（N）へ復位・取消">N</button>
          ${rightNotchHtml}
          <div class="knob-collar" data-role="collar">
            <div class="knob-handle knob-red" data-role="handle"></div>
          </div>
        </div>
        <div class="knob-plate">
          <span class="knob-plate-id">${lvr.title}</span>
          <span class="knob-plate-sub">${lvr.sub}</span>
        </div>
      `;

      // Notch buttons: L / N / R
      const btnL = unit.querySelector('[data-pos="L"]');
      const btnN = unit.querySelector('[data-pos="N"]');
      const btnR = unit.querySelector('[data-pos="R"]');
      const collar = unit.querySelector('[data-role="collar"]');

      if (btnL) {
        btnL.addEventListener('click', (e) => {
          e.stopPropagation();
          handleLeverTurn(lvr, 'L');
        });
        btnL.addEventListener('mouseenter', () => { uiState.hoverSignal = lvr.leftSig; });
        btnL.addEventListener('mouseleave', () => { uiState.hoverSignal = null; });
      }
      if (btnR) {
        btnR.addEventListener('click', (e) => {
          e.stopPropagation();
          handleLeverTurn(lvr, 'R');
        });
        btnR.addEventListener('mouseenter', () => { uiState.hoverSignal = lvr.rightSig; });
        btnR.addEventListener('mouseleave', () => { uiState.hoverSignal = null; });
      }
      btnN.addEventListener('click', (e) => {
        e.stopPropagation();
        handleLeverTurn(lvr, 'N');
      });

      // Clicking the knob body itself: for 2-pos (1R/2L) toggles N <-> R/L; for 3-pos cycles or returns to N if active
      collar.addEventListener('click', (e) => {
        e.stopPropagation();
        const curPos = getLeverPosition(lvr);
        if (curPos !== 'N') {
          handleLeverTurn(lvr, 'N');
        } else if (lvr.rightSig && !lvr.leftSig) {
          handleLeverTurn(lvr, 'R');
        } else if (lvr.leftSig && !lvr.rightSig) {
          handleLeverTurn(lvr, 'L');
        } else {
          // 3-pos knob: click left half -> L, right half -> R
          const rect = collar.getBoundingClientRect();
          const relX = e.clientX - rect.left;
          handleLeverTurn(lvr, relX < rect.width / 2 ? 'L' : 'R');
        }
      });

      dom.signalKnobsRow.appendChild(unit);
      signalLeverNodes[lvr.id] = {
        lvr,
        unit,
        handle: unit.querySelector('[data-role="handle"]'),
        lampL: unit.querySelector('[data-role="lamp-l"]'),
        lampN: unit.querySelector('[data-role="lamp-n"]'),
        lampR: unit.querySelector('[data-role="lamp-r"]'),
        btnL,
        btnN,
        btnR
      };
    });

    // 2. Black Turnout Knobs
    dom.turnoutKnobsRow.innerHTML = '';
    cfg.turnoutKnobs.forEach(({ id, sub }) => {
      const unit = document.createElement('div');
      unit.className = 'knob-unit';
      unit.dataset.knobTurnout = id;
      unit.title = `${id}号転てつ器 単独てこ（クリックで定位N / 反位R転換）`;

      unit.innerHTML = `
        <div class="knob-lamps">
          <span class="knob-lamp-wrap"><span class="knob-jewel" data-role="lamp-n"></span>N</span>
          <span class="knob-lamp-wrap"><span class="knob-jewel" data-role="lamp-r"></span>R</span>
        </div>
        <div class="knob-dial">
          <button type="button" class="dial-notch dial-notch-left" data-to-pos="N">N</button>
          <button type="button" class="dial-notch dial-notch-right" data-to-pos="R">R</button>
          <div class="knob-collar" data-role="collar">
            <div class="knob-handle knob-black" data-role="handle"></div>
          </div>
        </div>
        <div class="knob-plate">
          <span class="knob-plate-id">${id}号</span>
          <span class="knob-plate-sub">${sub}</span>
        </div>
      `;

      unit.querySelector('[data-to-pos="N"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (interlocking.turnouts[id] !== 'N') handleTurnoutKnobClick(id);
      });
      unit.querySelector('[data-to-pos="R"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (interlocking.turnouts[id] !== 'R') handleTurnoutKnobClick(id);
      });
      unit.querySelector('[data-role="collar"]').addEventListener('click', (e) => {
        e.stopPropagation();
        handleTurnoutKnobClick(id);
      });

      dom.turnoutKnobsRow.appendChild(unit);
      turnoutKnobNodes[id] = {
        unit,
        handle: unit.querySelector('[data-role="handle"]'),
        lampN: unit.querySelector('[data-role="lamp-n"]'),
        lampR: unit.querySelector('[data-role="lamp-r"]'),
        btnN: unit.querySelector('[data-to-pos="N"]'),
        btnR: unit.querySelector('[data-to-pos="R"]')
      };
    });
  }

  function getLeverPosition(lvr) {
    const activeL = lvr.leftSig && interlocking.getActiveRouteForSignal(lvr.leftSig);
    const activeR = lvr.rightSig && interlocking.getActiveRouteForSignal(lvr.rightSig);
    if (activeL || (lvr.leftSig && uiState.selectedSignal === lvr.leftSig)) return 'L';
    if (activeR || (lvr.rightSig && uiState.selectedSignal === lvr.rightSig)) return 'R';
    return 'N';
  }

  function guardPausedHardMode() {
    if (sim.hardMode && sim.paused) {
      SOUND.lockedError();
      setStatusMessage('error', '操作不可', '一時停止中は操作できません。再開してから進路・転てつ器を操作してください。');
      return true;
    }
    return false;
  }

  function handleLeverTurn(lvr, targetPos) {
    if (guardPausedHardMode()) return;
    markUiDirty();
    if (targetPos === 'N') {
      // Return to Normal (定位): deselect or cancel active route on either side
      const activeSig =
        (lvr.leftSig && interlocking.getActiveRouteForSignal(lvr.leftSig) && lvr.leftSig) ||
        (lvr.rightSig && interlocking.getActiveRouteForSignal(lvr.rightSig) && lvr.rightSig);

      if (activeSig) {
        const res = interlocking.cancelRouteBySignal(activeSig);
        if (res.ok) {
          SOUND.knobTurn();
          if (res.pendingUnlock) {
            setStatusMessage('warn', '接近鎖錠', `${activeSig}を停止（赤）に戻しました。接近列車があるため接近鎖錠が働き、${res.duration}秒後に自動解錠されます。`);
            addLog(TIMETABLE.formatClock(sim.simTime), 'warn', `【接近鎖錠】${activeSig}復位・停止現示。時素解錠中（${res.duration}秒）。`);
          } else {
            setStatusMessage('warn', 'てこ復位', `${activeSig}てこを定位（N）へ戻し、進路「${res.route.name}」を取り消しました。`);
            addLog(TIMETABLE.formatClock(sim.simTime), 'warn', `【てこ復位】${activeSig}を定位に戻し、${res.route.name}を取り消しました。`);
          }
        } else {
          SOUND.lockedError();
          sim.recordLockError();
          triggerKnobShake(signalLeverNodes[lvr.id]?.unit);
          if (res.conflictTrack) renderer.flashConflictTrack(res.conflictTrack);
          setStatusMessage('error', 'てこ鎖錠', res.reason);
          addLog(TIMETABLE.formatClock(sim.simTime), 'error', res.reason);
        }
        return;
      }

      if (uiState.selectedSignal === lvr.leftSig || uiState.selectedSignal === lvr.rightSig) {
        SOUND.knobTurn();
        uiState.selectedSignal = null;
        setStatusMessage('info', '定位', `${lvr.title}てこを定位（N）へ戻しました。`);
      }
      return;
    }

    const sigId = targetPos === 'L' ? lvr.leftSig : lvr.rightSig;
    if (!sigId) return;

    // Prevent turning straight across L <-> R while the opposite side is actively locked
    const oppSig = targetPos === 'L' ? lvr.rightSig : lvr.leftSig;
    if (oppSig && interlocking.getActiveRouteForSignal(oppSig)) {
      SOUND.lockedError();
      sim.recordLockError();
      triggerKnobShake(signalLeverNodes[lvr.id]?.unit);
      setStatusMessage('error', 'てこ鎖錠', `【反対側開通中】${oppSig}が開通中のため、先に定位（N）へ復位してから${sigId}へ回してください。`);
      return;
    }

    // If this signal already has an active route, inform without error
    const existing = interlocking.getActiveRouteForSignal(sigId);
    if (existing) {
      SOUND.click();
      setStatusMessage('info', '開通中', `${sigId}は既に「${existing.route.name}」で開通中（進行）です。取り消す場合は定位（N）へ戻してください。`);
      return;
    }

    // Open directly if turnouts uniquely match a route OR if this signal only has 1 possible route (e.g. 4L, 3R, 6L, 8L)
    const candidates = STATION.getRoutesForSignal(sigId);
    const matchedRoutes = candidates.filter((r) => {
      const req = r.turnouts || {};
      return Object.entries(req).every(([toId, pos]) => interlocking.turnouts[toId] === pos);
    });
    const targetRoute = matchedRoutes.length === 1
      ? matchedRoutes[0]
      : (candidates.length === 1 ? candidates[0] : null);

    if (targetRoute) {
      const route = targetRoute;
      const isCallingOn = uiState.callingOnMode;
      const opts = isCallingOn ? { callingOn: true, allowOccupiedDest: route.destTrack } : {};
      if (isCallingOn && !sim.canCallingOnDest(route.destTrack)) {
        SOUND.lockedError();
        sim.recordLockError();
        triggerKnobShake(signalLeverNodes[lvr.id]?.unit);
        setStatusMessage('error', '誘導信号不可', `【誘導対象なし】${route.destTrack}に連結待ち列車が停車していないため、誘導信号は現示できません。`);
        return;
      }
      const result = interlocking.setRoute(route.id, opts);
      if (result.ok) {
        SOUND.knobTurn();
        uiState.selectedSignal = null;
        if (isCallingOn) setCallingOnMode(false);
        if (result.movedTurnouts.length > 0) {
          SOUND.turnoutMove(interlocking.turnoutMoveDuration / (sim.speed || 1));
        }
        if (result.pendingTurnouts.length > 0) {
          setStatusMessage('ok', '転てつ器転換中', `${sigId}てこ反位：転てつ器（${result.pendingTurnouts.map((id) => `${id}号`).join('・')}）転換中… 鎖錠完了後に信号が現示されます。`);
          addLog(TIMETABLE.formatClock(sim.simTime), 'ok', `【${isCallingOn ? '誘導てこ反位' : 'てこ反位'}】${sigId}を反位にし、${route.name}を指令（転てつ器転換中）。`);
        } else {
          SOUND.routeSet();
          const aspectLabel = formatAspectLabel(result.aspect);
          setStatusMessage('ok', isCallingOn ? '誘導信号現示' : '信号反位', `${sigId}てこを反位にし、${isCallingOn ? '誘導進路' : '構成済み進路'}「${route.name}」が開通しました（${sigId} ${aspectLabel}）。`);
          addLog(TIMETABLE.formatClock(sim.simTime), 'ok', `【${isCallingOn ? '誘導てこ反位' : 'てこ反位'}】${sigId}を反位にし、${route.name}を開通（${sigId} ${aspectLabel}）。`);
        }
      } else {
        SOUND.lockedError();
        sim.recordLockError();
        triggerKnobShake(signalLeverNodes[lvr.id]?.unit);
        if (result.conflictTrack) renderer.flashConflictTrack(result.conflictTrack);
        setStatusMessage('error', 'てこ鎖錠', result.reason);
        addLog(TIMETABLE.formatClock(sim.simTime), 'error', result.reason);
      }
      return;
    }

    SOUND.knobTurn();
    handleEntranceClick(sigId);
  }

  function handleTurnoutKnobClick(turnoutId) {
    if (guardPausedHardMode()) return;
    markUiDirty();
    const res = interlocking.toggleTurnoutManual(turnoutId);
    if (res.ok) {
      SOUND.knobTurn();
      SOUND.turnoutMove(interlocking.turnoutMoveDuration / (sim.speed || 1));
      const posLabel = res.pos === 'N' ? '定位（N）' : '反位（R）';
      setStatusMessage('info', '単独転換', `${res.turnout.name}を${posLabel}へ転換中…`);
      addLog(TIMETABLE.formatClock(sim.simTime), 'info', `【転てつ器単独操作】${res.turnout.name}を${posLabel}に転換。`);
    } else {
      SOUND.lockedError();
      sim.recordLockError();
      triggerKnobShake(turnoutKnobNodes[turnoutId]?.unit);
      if (res.conflictTrack) renderer.flashConflictTrack(res.conflictTrack);
      setStatusMessage('error', '転てつ器鎖錠', res.reason);
      addLog(TIMETABLE.formatClock(sim.simTime), 'error', res.reason);
    }
  }

  function triggerKnobShake(el) {
    if (!el) return;
    el.classList.remove('is-locked-shake');
    void el.offsetWidth;
    el.classList.add('is-locked-shake');
  }

  function updateLeverDesk() {
    if (dom.leverDesk && dom.leverDesk.hidden) return;
    // Sync Red Signal Levers (L / N / R)
    Object.values(signalLeverNodes).forEach((node) => {
      const { lvr } = node;
      const pos = getLeverPosition(lvr);
      const angle = pos === 'L' ? -45 : pos === 'R' ? 45 : 0;

      const activeL = lvr.leftSig && interlocking.getActiveRouteForSignal(lvr.leftSig);
      const activeR = lvr.rightSig && interlocking.getActiveRouteForSignal(lvr.rightSig);
      const clearingL = !!(activeL && !interlocking.isRouteReady(activeL.route.id));
      const clearingR = !!(activeR && !interlocking.isRouteReady(activeR.route.id));
      const selL = lvr.leftSig && uiState.selectedSignal === lvr.leftSig;
      const selR = lvr.rightSig && uiState.selectedSignal === lvr.rightSig;

      node.handle.style.transform = `rotate(${angle}deg)`;
      node.unit.classList.toggle('is-selected', !!(selL || selR));
      node.unit.classList.toggle('is-active', !!(activeL || activeR));

      if (node.lampL) {
        const sigL = interlocking.signals[lvr.leftSig];
        const appLockL = activeL && activeL.approachLockRemaining > 0;
        node.lampL.className = 'knob-jewel' + (clearingL || appLockL ? ' lit-amber' : activeL ? (sigL === 'G' ? ' lit-green' : sigL === 'Y' ? ' lit-amber' : ' lit-white') : selL ? ' lit-amber' : '');
      }
      if (node.lampR) {
        const sigR = interlocking.signals[lvr.rightSig];
        const appLockR = activeR && activeR.approachLockRemaining > 0;
        node.lampR.className = 'knob-jewel' + (clearingR || appLockR ? ' lit-amber' : activeR ? (sigR === 'G' ? ' lit-green' : sigR === 'Y' ? ' lit-amber' : ' lit-white') : selR ? ' lit-amber' : '');
      }
      node.lampN.className = 'knob-jewel' + (pos === 'N' ? ' lit-white' : '');

      if (node.btnL) node.btnL.classList.toggle('notch-active', pos === 'L');
      if (node.btnR) node.btnR.classList.toggle('notch-active', pos === 'R');
      node.btnN.classList.toggle('notch-active', pos === 'N');
    });

    // Sync Black Turnout Knobs (both N/R lamps go dark while point machine is throwing!)
    Object.entries(turnoutKnobNodes).forEach(([toId, node]) => {
      const pos = interlocking.turnouts[toId] || 'N';
      const moving = interlocking.isTurnoutMoving(toId);
      node.handle.style.transform = `rotate(${pos === 'N' ? -45 : 45}deg)`;
      node.lampN.className = 'knob-jewel' + (!moving && pos === 'N' ? ' lit-white' : '');
      node.lampR.className = 'knob-jewel' + (!moving && pos === 'R' ? ' lit-amber' : '');
      node.btnN.classList.toggle('notch-active', pos === 'N');
      node.btnR.classList.toggle('notch-active', pos === 'R');
    });
  }

  buildLeverDesk();

  // ===== NX Button Interaction =====
  function handleEntranceClick(signalId) {
    if (guardPausedHardMode()) return;
    const sig = STATION.SIGNALS[signalId];
    if (!sig) return;

    // Cancel mode: cancel active route on this signal and automatically exit cancel mode
    if (uiState.cancelMode) {
      const res = interlocking.cancelRouteBySignal(signalId);
      setCancelMode(false);
      if (res.ok) {
        SOUND.routeCancel();
        if (res.pendingUnlock) {
          setStatusMessage('warn', '接近鎖錠', `${signalId}を赤（停止）に戻しました。接近列車があるため接近鎖錠が働き、${res.duration}秒後に自動解錠されます。`);
          addLog(TIMETABLE.formatClock(sim.simTime), 'warn', `【接近鎖錠】${res.route.name}の信号を停止現示へ変更。時素解錠中（${res.duration}秒）。`);
        } else {
          setStatusMessage('warn', '進路取消', `進路「${res.route.name}」を取り消しました。`);
          addLog(TIMETABLE.formatClock(sim.simTime), 'warn', `【進路取消】${res.route.name}を取り消しました。`);
        }
      } else {
        SOUND.lockedError();
        sim.recordLockError();
        if (res.conflictTrack) renderer.flashConflictTrack(res.conflictTrack);
        setStatusMessage('error', '取消不可', res.reason);
        addLog(TIMETABLE.formatClock(sim.simTime), 'error', res.reason);
      }
      return;
    }

    // Deselect if clicking the same entrance button
    if (uiState.selectedSignal === signalId) {
      SOUND.click();
      uiState.selectedSignal = null;
      setStatusMessage('info', '待機', '始点選択を解除しました。始点ボタンを押して進路を構成してください。');
      return;
    }

    // If this signal already has an active route, tell the user immediately
    const active = interlocking.getActiveRouteForSignal(signalId);
    if (active) {
      SOUND.lockedError();
      sim.recordLockError();
      setStatusMessage('error', '開通中', `【進路重複】${sig.name}は既に「${active.route.name}」で開通中です。変更する場合は「✕ 進路取消」を使用してください。`);
      return;
    }

    // Select entrance button -> matching exit buttons will blink
    SOUND.click();
    uiState.selectedSignal = signalId;
    const candidates = STATION.getRoutesForSignal(signalId);
    const exitLabels = candidates.map((r) => STATION.EXIT_BUTTONS[r.exitBtn].label).join('・');
    setStatusMessage('info', `始点:${signalId}`, `${sig.name}を選択中 — 点滅している終点ボタン（${exitLabels}）を押してください。`);
  }

  function handleExitClick(exitId) {
    if (guardPausedHardMode()) return;
    if (uiState.cancelMode) {
      SOUND.click();
      setStatusMessage('warn', '取消モード', '取消モード中です。取り消したい開通済み進路の始点ボタン（赤点滅）を押すか、Escで解除してください。');
      return;
    }

    if (!uiState.selectedSignal) {
      SOUND.click();
      setStatusMessage('warn', '操作順序', '先に信号機の横にある始点ボタン（例：1R▶・◀2L など）を押してください。');
      return;
    }

    const route = STATION.findRoute(uiState.selectedSignal, exitId);
    if (!route) {
      SOUND.lockedError();
      sim.recordLockError();
      const sigName = STATION.SIGNALS[uiState.selectedSignal].name;
      const exitLabel = STATION.EXIT_BUTTONS[exitId].label;
      const reason = `【進路なし】${sigName}から「${exitLabel}」への進路は定義されていません。点滅している終点ボタンを押してください。`;
      setStatusMessage('error', '進路不可', reason);
      addLog(TIMETABLE.formatClock(sim.simTime), 'error', reason);
      return;
    }

    let routeOpts = null;
    if (uiState.callingOnMode) {
      if (!sim.canCallingOnDest(route.destTrack)) {
        SOUND.lockedError();
        sim.recordLockError();
        const dName = STATION.TRACKS[route.destTrack] ? STATION.TRACKS[route.destTrack].shortName : route.destTrack;
        setStatusMessage('error', '誘導不可', `【誘導条件不成立】${dName}に連結待ちの停車列車がいないため、誘導信号は現示できません。`);
        return;
      }
      routeOpts = { callingOn: true, allowOccupiedDest: route.destTrack };
    }
    const result = interlocking.setRoute(route.id, routeOpts);
    if (result.ok) {
      if (uiState.callingOnMode) setCallingOnMode(false);
      uiState.selectedSignal = null;
      if (result.movedTurnouts.length > 0) {
        SOUND.turnoutMove(interlocking.turnoutMoveDuration / (sim.speed || 1));
      }
      if (result.pendingTurnouts.length > 0) {
        setStatusMessage('ok', '転てつ器転換中', `転てつ器（${result.pendingTurnouts.map((id) => `${id}号`).join('・')}）転換中… 鎖錠完了後に「${route.name}」が現示されます。`);
        addLog(TIMETABLE.formatClock(sim.simTime), 'ok', `【進路構成】${route.name}を指令（転てつ器転換中）。`);
      } else {
        SOUND.routeSet();
        const aspectLabel = formatAspectLabel(result.aspect);
        setStatusMessage('ok', '進路開通', `進路「${route.name}」を構成しました。白線点灯・${route.signal} ${aspectLabel}。`);
        addLog(TIMETABLE.formatClock(sim.simTime), 'ok', `【進路構成】${route.name}を開通（${route.signal} ${aspectLabel}）。`);
      }
    } else {
      SOUND.lockedError();
      sim.recordLockError();
      if (result.conflictTrack) renderer.flashConflictTrack(result.conflictTrack);
      setStatusMessage('error', '鎖錠警報', result.reason);
      addLog(TIMETABLE.formatClock(sim.simTime), 'error', result.reason);
      uiState.selectedSignal = null;
    }
  }

  function setCancelMode(active) {
    uiState.cancelMode = !!active;
    markUiDirty();
    if (dom.panelSection) dom.panelSection.classList.toggle('cancel-mode-active', uiState.cancelMode);
    if (dom.cancelModeBanner) dom.cancelModeBanner.hidden = !uiState.cancelMode;
    if (uiState.cancelMode) {
      uiState.selectedSignal = null;
      dom.btnCancelMode.classList.add('active');
      dom.btnCancelMode.textContent = '✕ 取消中 (Esc解除)';
      setStatusMessage('warn', '取消モード', '取り消したい開通済み進路の始点ボタン（赤点滅）を押してください（Escまたはボタン再押下で解除）。');
    } else {
      dom.btnCancelMode.classList.remove('active');
      dom.btnCancelMode.textContent = '✕ 進路取消';
    }
  }

  // ===== Priority & Pre-warning Helpers =====
  function isPrewarningHomeRed(tr) {
    if (tr.state !== 'approaching') return false;
    const leg = sim.getCurrentLeg(tr);
    if (!leg || leg.isShuntReverse || !leg.homeSignal) return false;
    return tr.progress >= 0.35 && interlocking.signals[leg.homeSignal] === 'R';
  }

  function getMostUrgentTrainId() {
    let bestId = null;
    let bestScore = 0;
    const scale = sim.clockScale || 1;

    for (const tr of sim.trains) {
      if (tr.state === 'scheduled' || tr.state === 'completed') continue;
      const leg = sim.getCurrentLeg(tr);
      let score = 0;

      if (tr.state === 'held_home') {
        score = leg.isShuntReverse ? 72 : 100;
      } else if (isPrewarningHomeRed(tr)) {
        score = 75 + tr.progress * 22;
      } else if (tr.state === 'ready_depart') {
        const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
        const depCleared = depSig && interlocking.signals[depSig.id] !== 'R';
        if (!depCleared) {
          const latePlaySec = Math.max(0, (sim.simTime - leg.depTime) / scale);
          score = 62 + Math.min(35, latePlaySec * 1.5);
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestId = tr.id;
      }
    }
    return bestId;
  }

  // ===== Timetable & HUD Rendering =====
  function getTrainStatusBadge(tr) {
    const leg = sim.getCurrentLeg(tr);
    switch (tr.state) {
      case 'scheduled':
        return { text: '接近前', cls: 'st-scheduled' };
      case 'approaching': {
        if (tr.stickStopTimer > 0 && tr.stickStationName) {
          return { text: `${tr.stickStationName}(棒線) 停車中`, cls: 'st-stopped' };
        }
        if (isPrewarningHomeRed(tr)) {
          return { text: `⚠ 場内未開通 (${leg.homeSignal})`, cls: 'st-prewarn' };
        }
        const appTrackObj = STATION.TRACKS[leg.approachTrack];
        return { text: (appTrackObj && appTrackObj.isBlock) ? `駅間走行 → ${leg.stationName}` : `${leg.stationName} 接近中`, cls: 'st-approaching' };
      }
      case 'reversing':
        return { text: '引上線停車中（エンド交換中）', cls: 'st-entering' };
      case 'held_home':
        if (leg.isShuntReverse) {
          if (leg.terminateInTrack) {
            const targetHint = leg.trackRule === 'yard_freight'
              ? `貨物庫入庫待ち（次:${leg.homeSignal}→貨物庫着）`
              : `留置1番入庫待ち（次:${leg.homeSignal}→留置1着）`;
            return { text: `引上線停車中・${targetHint}`, cls: 'st-ready' };
          }
          return { text: `引上線停車中・ホーム入換待ち（次:${leg.homeSignal}→2/3番着）`, cls: 'st-ready' };
        }
        return { text: `${leg.stationName} 場内停止`, cls: 'st-held' };
      case 'entering_throat':
      case 'entering_track': {
        const tObj = STATION.TRACKS[tr.assignedTrack];
        if (tr.isCallingOnEntry) {
          return { text: `${tObj.shortName} 誘導低速進入（連結）`, cls: 'st-entering' };
        }
        if (leg.terminateInTrack) {
          return { text: `${tObj.shortName} 入庫進入中`, cls: 'st-entering' };
        }
        return { text: `${tObj.shortName} 進入中`, cls: 'st-entering' };
      }
      case 'stopped': {
        if (tr.waitingCouple && leg.coupleWait) {
          return { text: `${STATION.TRACKS[tr.assignedTrack].shortName} 連結待ち（${leg.coupleWait.partnerId}を⚡誘導信号で進入）`, cls: 'st-ready' };
        }
        const targetDep = typeof leg.effectiveDepTime === 'number' ? leg.effectiveDepTime : leg.depTime;
        const rem = Math.max(0, Math.ceil(targetDep - sim.simTime));
        if (tr.turnbackActive) {
          const prop = leg.turnbackPropagatedDelay || 0;
          const delayNote = prop >= (sim.clockScale === 1 ? 3 : 30) ? ` 遅延波及+${TIMETABLE.formatWait(prop)}` : '';
          return {
            text: `${STATION.TRACKS[tr.assignedTrack].shortName} 折返整備 (${TIMETABLE.formatWait(rem)})${delayNote}`,
            cls: delayNote ? 'st-prewarn' : 'st-stopped'
          };
        }
        const label = leg.startParked ? '留置・出庫待機' : '停車';
        return { text: `${STATION.TRACKS[tr.assignedTrack].shortName} ${label} (${TIMETABLE.formatWait(rem)})`, cls: 'st-stopped' };
      }
      case 'ready_depart': {
        const late = Math.max(0, Math.floor(sim.simTime - leg.depTime));
        const suffix = late >= 30 ? ` +${TIMETABLE.formatWait(late)}` : '';
        const tName = STATION.TRACKS[tr.assignedTrack].shortName;
        const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
        const sigStr = depSig ? depSig.id : '';
        if (tr.turnbackActive) {
          return { text: `${tName} 折返発車待（次:${sigStr}→◀上り発）${suffix}`, cls: 'st-ready' };
        }
        if (leg.startParked) {
          const destExit = leg.expectedNextBlock === 'HD1' ? '引上線着▶' : (leg.expectedNextBlock === 'S2T' ? '桜2着' : '楓2着');
          return { text: `${tName} 出庫待ち（次:${sigStr}→${destExit}）${suffix}`, cls: 'st-ready' };
        }
        if (leg.expectedNextBlock === 'HD1') {
          return { text: `${tName} 引上入換待ち（次:${sigStr}→引上線着▶）${suffix}`, cls: 'st-ready' };
        }
        if (leg.expectedNextBlock === 'ST1' || leg.expectedNextBlock === 'KT3') {
          const destExit = leg.expectedNextBlock === 'ST1' ? '◀桜車庫' : '楓留置▶';
          return { text: `${tName} 入庫待ち（次:${sigStr}→${destExit}）${suffix}`, cls: 'st-ready' };
        }
        return { text: `${tName} 発車待${suffix}`, cls: 'st-ready' };
      }
      case 'departing_track':
      case 'departing_throat':
      case 'exiting_block': {
        const nextT = tr.activeNextBlock || leg.nextBlock;
        if (nextT === 'HD1') return { text: '引上線へ入換中', cls: 'st-departing' };
        if (STATION.TRACKS[nextT] && STATION.TRACKS[nextT].isDepot) return { text: `${STATION.TRACKS[nextT].shortName}へ入庫中`, cls: 'st-departing' };
        if (STATION.TRACKS[nextT] && STATION.TRACKS[nextT].isPlatform) return { text: `${STATION.TRACKS[nextT].shortName}へ出庫中`, cls: 'st-departing' };
        return { text: tr.legIndex < tr.legs.length - 1 ? '駅間へ発車中' : '区間進出中', cls: 'st-departing' };
      }
      case 'completed': {
        if (tr.coupledInto) return { text: `連結完了 (→${tr.coupledInto})`, cls: 'st-done' };
        const limit = (sim.clockScale || 15) === 1 ? 15 : 60;
        return { text: tr.delaySec > limit ? `完了 (+${TIMETABLE.formatWait(tr.delaySec)})` : '定時完了', cls: 'st-done' };
      }
      default:
        return { text: '-', cls: 'st-scheduled' };
    }
  }

  function renderTransitStrip() {
    if (!dom.transitStrip) return;
    const chips = [];

    // 1. Active trains currently running inside approach / inter-station blocks
    for (const tr of sim.trains) {
      if (tr.state === 'approaching') {
        const leg = sim.getCurrentLeg(tr);
        const pct = Math.min(100, Math.max(0, Math.round(tr.progress * 100)));
        const trackObj = STATION.TRACKS[leg.approachTrack];
        const blockName = trackObj ? trackObj.shortName : leg.approachTrack;
        const isWarn = isPrewarningHomeRed(tr);
        const appTrackObj = STATION.TRACKS[leg.approachTrack];
        const durPlay = (appTrackObj && appTrackObj.isBlock) ? 13.5 : (leg.approachTrack === 'HD1' ? 5.5 : 10.5);
        const remClockSec = Math.max(0, ((0.92 - tr.progress) * durPlay / tr.speedMult) * (sim.clockScale || 1));
        const remText = remClockSec > 1 ? `あと${TIMETABLE.formatWait(remClockSec)}` : 'まもなく場内';
        chips.push(`
          <span class="transit-chip ${isWarn ? 'chip-warn' : ''}">
            <strong>${tr.id}</strong>
            <span>${blockName}→${leg.stationName}</span>
            <span class="transit-bar"><span class="transit-bar-fill" style="width:${pct}%"></span></span>
            <span>${pct}% (${remText})</span>
          </span>
        `);
      }
    }

    // 2. Countdown to next scheduled train approach (全ステージ共通・待ち時間対策)
    const nextSched = sim.trains
      .filter((t) => t.state === 'scheduled')
      .sort((a, b) => a.spawnTime - b.spawnTime)[0];

    if (nextSched) {
      const rem = Math.max(0, nextSched.spawnTime - sim.simTime);
      const dirLabel = nextSched.dir === 'R' ? '下り▶' : '◀上り';
      const firstLeg = nextSched.legs[0];
      const remStr = rem <= 1 ? '閉そく空き待ち' : `あと ${TIMETABLE.formatWait(rem)}`;
      chips.push(`
        <span class="transit-chip chip-next">
          <span>次の接近:</span>
          <strong>${nextSched.id}</strong>
          <span>(${nextSched.type}・${dirLabel} ${firstLeg.approachTrack})</span>
          <span>${remStr}</span>
        </span>
      `);
    } else if (chips.length === 0) {
      const activeCount = sim.trains.filter((t) => t.state !== 'completed').length;
      chips.push(`<span class="transit-chip chip-next">${activeCount > 0 ? '全列車接近済み（構内取扱中）' : '全列車の取扱が完了しました'}</span>`);
    }

    const transitHtml = chips.join('');
    if (transitHtml !== lastTransitHtml) {
      lastTransitHtml = transitHtml;
      dom.transitStrip.innerHTML = transitHtml;
    }
  }

  let lastTimetableRender = 0;
  function renderTimetable(force) {
    const now = performance.now();
    if (!force && now - lastTimetableRender < 500) return;
    lastTimetableRender = now;
    renderTransitStrip();

    const urgentId = getMostUrgentTrainId();

    let visibleTrains = sim.trains;
    if (uiState.ttDockMode === 'min') {
      const activeTrains = sim.trains.filter((t) => t.state !== 'scheduled' && t.state !== 'completed');
      const nextSched = sim.trains
        .filter((t) => t.state === 'scheduled')
        .sort((a, b) => a.spawnTime - b.spawnTime)[0];
      visibleTrains = nextSched ? [...activeTrains, nextSched] : activeTrains;
    }

    if (visibleTrains.length === 0) {
      const emptyHtml = '<div style="text-align:center;color:var(--text-muted);padding:12px 6px;font-size:11.5px;">在線中・接近予定の列車はありません（「⤢ 最大」で進出済み含め全列車表示）</div>';
      if (emptyHtml !== lastTimetableHtml) {
        lastTimetableHtml = emptyHtml;
        dom.timetableBody.innerHTML = emptyHtml;
      }
      return;
    }

    const cards = visibleTrains.map((tr) => {
      const st = getTrainStatusBadge(tr);
      const leg = sim.getCurrentLeg(tr);
      const dirText = tr.dir === 'R' ? '下り▶' : '◀上り';
      const dirCls = tr.dir === 'R' ? 'dir-down' : 'dir-up';
      const isUrgent = tr.id === urgentId;
      const rowCls =
        tr.state === 'completed' ? 'row-done' :
        isUrgent ? 'row-priority' :
        (tr.state === 'held_home' || isPrewarningHomeRed(tr) || (tr.state === 'ready_depart' && sim.simTime > leg.depTime + 5)) ? 'row-alert' :
        tr.state !== 'scheduled' ? 'row-active' : '';
      const priBadge = isUrgent ? '<span class="priority-badge">⚡優先</span>' : '';
      const tbInfo = leg.turnback
        ? (tr.turnbackActive
            ? `<span class="turnback-tag">←${tr.originId}折返</span>`
            : `<span class="turnback-tag">↩${leg.turnback.nextId}</span>`)
        : '';

      return `<div class="tt-item ${rowCls}">
        <div class="tt-row-top">
          <div class="tt-id-group">
            <span class="tt-id">${tr.id}</span>
            <span class="train-type-pill type-${tr.typeClass}">${tr.type}</span>
            <span class="dir-tag ${dirCls}">${dirText}</span>
            ${tbInfo}${priBadge}
          </div>
          <span class="status-pill ${st.cls}">${st.text}</span>
        </div>
        <div class="tt-row-mid">
          <span class="tt-times">${tr.col4Text} → ${tr.col5Text}</span>
          <span class="tt-hint">${tr.trackHint}</span>
        </div>
      </div>`;
    });

    const ttHtml = cards.join('');
    if (ttHtml !== lastTimetableHtml) {
      lastTimetableHtml = ttHtml;
      dom.timetableBody.innerHTML = ttHtml;
    }
  }

  function updateHUD() {
    const stage = STATION.getStage();
    const clockText = TIMETABLE.formatClock(sim.simTime);
    const { downState, upState } = sim.getApproachStates();
    let downPrewarnSig = null;
    let upPrewarnSig = null;
    for (const tr of sim.trains) {
      if (tr.legIndex === 0 && isPrewarningHomeRed(tr)) {
        const sig = sim.getCurrentLeg(tr).homeSignal;
        if (tr.dir === 'R') downPrewarnSig = sig;
        else upPrewarnSig = sig;
      }
    }
    const downCls = downState === 'waiting' ? 'waiting' : downPrewarnSig ? 'prewarn' : downState;
    const upCls = upState === 'waiting' ? 'waiting' : upPrewarnSig ? 'prewarn' : upState;

    const hudKey = `${stage.id}|${sim.shiftName}|${clockText}|${sim.clockMode}|${sim.clockScale}|${sim.hardMode ? 1 : 0}|${sim.stats.score}|${sim.stats.completedCount}/${sim.trains.length}|${downCls}|${downPrewarnSig || ''}|${upCls}|${upPrewarnSig || ''}|${sim.paused ? 1 : 0}`;
    if (hudKey === lastHudKey) return;
    lastHudKey = hudKey;

    dom.clock.textContent = clockText;
    dom.shiftBadge.textContent = `${stage.badge}・${sim.shiftName}`;
    if (sim.clockMode === 'real') {
      dom.clockModePill.textContent = '等倍 1:1';
      dom.clockModePill.className = 'clock-mode-pill mode-real';
    } else {
      dom.clockModePill.textContent = `${sim.clockScale}倍時計`;
      dom.clockModePill.className = 'clock-mode-pill';
    }
    dom.topClockBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.topClock === sim.clockMode);
    });
    dom.hardModePill.hidden = !sim.hardMode;
    dom.hudScore.textContent = String(sim.stats.score);
    dom.hudProgress.textContent = `${sim.stats.completedCount}/${sim.trains.length}`;

    dom.lampDown.className = 'ind-lamp' + (downCls !== 'idle' ? ` ${downCls}` : '');
    dom.lampUp.className = 'ind-lamp' + (upCls !== 'idle' ? ` ${upCls}` : '');
    dom.lampDownText.textContent = downPrewarnSig
      ? `${stage.approachLabels.down} ⚠ ${downPrewarnSig}未開通`
      : stage.approachLabels.down;
    dom.lampUpText.textContent = upPrewarnSig
      ? `${stage.approachLabels.up} ⚠ ${upPrewarnSig}未開通`
      : stage.approachLabels.up;

    dom.sysLed.className = 'status-led ' + (sim.paused ? 'led-amber' : 'led-green');
  }

  // ===== Stage, Clock Mode & Shift Selection =====
  let modalSelectedStageId = 'stage1';
  let modalSelectedClockMode = 'game';

  function updateClockModeButtons() {
    dom.clockModeBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.clockMode === modalSelectedClockMode);
    });
  }

  function buildStageSelector() {
    dom.stageGrid.innerHTML = '';
    STAGES.ORDER.forEach((sid) => {
      const st = STAGES[sid];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-card' + (sid === modalSelectedStageId ? ' active' : '');
      btn.dataset.stage = sid;
      btn.innerHTML = `
        <div class="stage-card-head">
          <span class="stage-card-badge">${st.badge}</span>
          <span class="diff-tag ${st.diffClass}">${st.diffLabel}</span>
        </div>
        <div class="stage-card-title">${st.name}</div>
        <p>${st.desc}</p>
      `;
      btn.addEventListener('click', () => {
        SOUND.click();
        modalSelectedStageId = sid;
        modalSelectedClockMode = st.defaultClockMode || 'game';
        updateClockModeButtons();
        dom.stageGrid.querySelectorAll('.stage-card').forEach((c) => {
          c.classList.toggle('active', c.dataset.stage === sid);
        });
      });
      dom.stageGrid.appendChild(btn);
    });
    updateClockModeButtons();
  }

  function buildStartStageCards() {
    if (!dom.startStageGrid) return;
    dom.startStageGrid.innerHTML = '';
    STAGES.ORDER.forEach((sid) => {
      const st = STAGES[sid];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'start-stage-card';
      btn.innerHTML = `
        <div class="ssc-head">
          <span class="ssc-badge">${st.badge}</span>
          <span class="diff-tag ${st.diffClass}">${st.diffLabel}</span>
        </div>
        <div class="ssc-title">${st.name}</div>
        <div class="ssc-desc">${st.desc}</div>
      `;
      btn.addEventListener('click', () => {
        SOUND.click();
        modalSelectedStageId = sid;
        modalSelectedClockMode = st.defaultClockMode || 'game';
        if (dom.chkHardMode) dom.chkHardMode.checked = sim.hardMode;
        buildStageSelector();
        dom.modalShift.hidden = false;
      });
      dom.startStageGrid.appendChild(btn);
    });
  }

  function openStartScreen() {
    sim.paused = true;
    uiState.selectedSignal = null;
    setCancelMode(false);
    dom.modalShift.hidden = true;
    dom.modalHelp.hidden = true;
    dom.modalResult.hidden = true;
    if (dom.startScreen) dom.startScreen.hidden = false;
    updatePauseButton();
  }

  function applyStageChrome() {
    const stage = STATION.getStage();
    dom.brandTitle.textContent = stage.fullTitle;
    dom.brandSub.textContent = stage.subtitle;
    dom.lampDownText.textContent = stage.approachLabels.down;
    dom.lampUpText.textContent = stage.approachLabels.up;
    dom.timetableTitle.textContent = stage.timetableHeaders.title;
    dom.timetableMeta.textContent = stage.timetableHeaders.meta;
    dom.thCol4.textContent = stage.timetableHeaders.col4;
    dom.thCol5.textContent = stage.timetableHeaders.col5;
  }

  function startShift(shiftId, stageId, clockMode, hardMode) {
    const targetStage = stageId || sim.stageId || 'stage1';
    const stageDef = STAGES[targetStage] || STAGES.stage1;
    const targetMode = clockMode || stageDef.defaultClockMode || 'game';
    const targetHard = typeof hardMode === 'boolean' ? hardMode : !!sim.hardMode;
    sim.reset(shiftId, targetStage, targetMode, targetHard);
    modalSelectedStageId = sim.stageId;
    modalSelectedClockMode = sim.clockMode;
    if (dom.chkHardMode) dom.chkHardMode.checked = sim.hardMode;
    uiState.selectedSignal = null;
    uiState.hoverSignal = null;
    lastHudKey = '';
    lastTransitHtml = '';
    lastTimetableHtml = '';
    markUiDirty();
    setCancelMode(false);
    setCallingOnMode(false);
    applyStageChrome();
    renderer.rebuildBoard();
    buildLeverDesk();

    dom.logList.innerHTML = '';
    if (dom.startScreen) dom.startScreen.hidden = true;
    dom.modalShift.hidden = true;
    dom.modalResult.hidden = true;
    updatePauseButton();
    const stage = STATION.getStage();
    const modeLabel = sim.clockMode === 'real' ? '実時間(等倍1:1)' : `ゲーム時間(${sim.clockScale}倍時計)`;
    setStatusMessage('info', '勤務開始', `${stage.badge}「${stage.name}」${sim.shiftName}［${modeLabel}］を開始しました。`);
    addLog(TIMETABLE.formatClock(sim.simTime), 'info', `【勤務開始】${stage.badge} ${stage.name} ／ ${sim.shiftName} ／ ${modeLabel}（全${sim.trains.length}本）`);
    renderTimetable(true);
    updateHUD();
  }

  function showResultModal(ev) {
    dom.resRank.textContent = ev.rank;
    dom.resRank.className = `rank-badge rank-${ev.rank}`;
    dom.resTitle.textContent = ev.title;
    dom.resScore.textContent = String(ev.score);

    const statsHtml = [
      ['完了列車数', `${ev.totalTrains} 本`],
      ['定時運行率', `${ev.onTimeRate}% (${ev.onTimeCount}/${ev.totalTrains})`],
      ['平均遅延時間', TIMETABLE.formatWait(ev.avgDelay)],
      ['場内信号停止', `${ev.homeStops} 回`],
      ['番線誤り', `${ev.wrongTracks} 回`],
      ['鎖錠警報回数', `${ev.lockErrors} 回`]
    ].map(([label, val]) => `
      <div class="stat-box">
        <div class="stat-box-label">${label}</div>
        <div class="stat-box-val">${val}</div>
      </div>
    `).join('');
    dom.resStats.innerHTML = statsHtml;

    if (dom.resBreakdown) {
      const items = ev.breakdown || [];
      const rowsHtml = [
        `<tr>
          <td>基本点（勤務開始）</td>
          <td class="num bd-pos">+1000</td>
          <td class="op">×</td>
          <td class="num">1回</td>
          <td class="op">=</td>
          <td class="num bd-pos">+1000</td>
        </tr>`,
        ...items.map((it) => {
          const uSign = it.unit >= 0 ? '+' : '';
          const tSign = it.total >= 0 ? '+' : '';
          const cls = it.total >= 0 ? 'bd-pos' : 'bd-neg';
          return `<tr>
            <td>${it.label}</td>
            <td class="num ${cls}">${uSign}${it.unit}</td>
            <td class="op">×</td>
            <td class="num">${it.count}回</td>
            <td class="op">=</td>
            <td class="num ${cls}">${tSign}${it.total}</td>
          </tr>`;
        })
      ].join('');
      dom.resBreakdown.innerHTML = `
        <div class="breakdown-title">加点・減点の内訳（単価 × 回数 = 合計点）</div>
        <table class="breakdown-table">
          <thead>
            <tr>
              <th>項目</th>
              <th class="num">単価</th>
              <th class="op"></th>
              <th class="num">回数</th>
              <th class="op"></th>
              <th class="num">合計点</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      `;
    }
    dom.modalResult.hidden = false;
  }

  function updatePauseButton() {
    if (sim.paused) {
      dom.btnPause.textContent = '▶ 再開';
      dom.btnPause.classList.add('paused');
    } else {
      dom.btnPause.textContent = '⏸ 停止';
      dom.btnPause.classList.remove('paused');
    }
  }

  // ===== Event Listeners =====
  dom.btnPause.addEventListener('click', () => {
    sim.paused = !sim.paused;
    markUiDirty();
    SOUND.click();
    updatePauseButton();
    setStatusMessage(
      sim.paused ? 'warn' : 'info',
      sim.paused ? '一時停止' : '再開',
      sim.paused ? 'シミュレーションを一時停止中です。「▶ 再開」またはSpaceキーで再開します。' : '運転取扱を再開しました。'
    );
  });

  const SPEED_LEVELS = [0.5, 1, 1.5, 2, 4];

  function setSpeed(spd) {
    if (!SPEED_LEVELS.includes(spd)) return;
    sim.speed = spd;
    markUiDirty();
    dom.speedBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === spd));
  }

  dom.speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const spd = Number(btn.dataset.speed) || 1;
      SOUND.click();
      setSpeed(spd);
    });
  });

  dom.topClockBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.topClock;
      if (nextMode === sim.clockMode) return;
      SOUND.click();
      sim.setClockMode(nextMode);
      modalSelectedClockMode = nextMode;
      updateClockModeButtons();
      renderTimetable(true);
      updateHUD();
      const label = nextMode === 'real' ? '実時間（等倍 1:1）' : `ゲーム時間（${sim.clockScale}倍時計）`;
      setStatusMessage('info', '時計切替', `時計表示を「${label}」へ換算しました（列車速度・進行状態はそのまま維持されます）。`);
    });
  });

  if (dom.btnTitle) {
    dom.btnTitle.addEventListener('click', () => {
      SOUND.click();
      openStartScreen();
    });
  }

  if (dom.startBtnQuick) {
    dom.startBtnQuick.addEventListener('click', () => {
      SOUND.click();
      startShift('noon', 'stage1', 'game', false);
    });
  }

  if (dom.startBtnStages) {
    dom.startBtnStages.addEventListener('click', () => {
      SOUND.click();
      modalSelectedStageId = sim.stageId || 'stage1';
      modalSelectedClockMode = (STAGES[modalSelectedStageId] && STAGES[modalSelectedStageId].defaultClockMode) || 'game';
      if (dom.chkHardMode) dom.chkHardMode.checked = sim.hardMode;
      buildStageSelector();
      dom.modalShift.hidden = false;
    });
  }

  if (dom.startBtnHelp) {
    dom.startBtnHelp.addEventListener('click', () => {
      SOUND.click();
      dom.modalHelp.hidden = false;
    });
  }

  dom.btnSound.addEventListener('click', () => {
    const next = !SOUND.isEnabled();
    SOUND.setEnabled(next);
    dom.btnSound.textContent = next ? '🔊' : '🔇';
    if (next) SOUND.click();
  });

  dom.btnRestart.addEventListener('click', () => {
    SOUND.click();
    startShift(sim.shiftId, sim.stageId, sim.clockMode, sim.hardMode);
  });

  dom.clockModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      SOUND.click();
      modalSelectedClockMode = btn.dataset.clockMode;
      updateClockModeButtons();
    });
  });

  function setCallingOnMode(active) {
    uiState.callingOnMode = !!active;
    markUiDirty();
    if (uiState.callingOnMode) {
      setCancelMode(false);
      setStatusMessage('info', '誘導信号', '連結待ち列車が停車中の番線へ始点→終点ボタンを押すと、誘導現示で低速連結進入できます。');
    }
    if (dom.btnCallingOn) {
      dom.btnCallingOn.classList.toggle('active', uiState.callingOnMode);
      dom.btnCallingOn.textContent = uiState.callingOnMode ? '⚡ 誘導中' : '⚡ 誘導信号';
    }
    if (dom.panelSection) dom.panelSection.classList.toggle('calling-on-active', uiState.callingOnMode);
    if (dom.callingOnBanner) dom.callingOnBanner.hidden = !uiState.callingOnMode;
  }

  if (dom.btnCallingOn) {
    dom.btnCallingOn.addEventListener('click', () => {
      if (guardPausedHardMode()) return;
      SOUND.click();
      setCallingOnMode(!uiState.callingOnMode);
    });
  }

  dom.btnCancelMode.addEventListener('click', () => {
    if (guardPausedHardMode()) return;
    SOUND.click();
    if (!uiState.cancelMode) setCallingOnMode(false);
    setCancelMode(!uiState.cancelMode);
  });

  dom.btnToggleLevers.addEventListener('click', () => {
    SOUND.click();
    const isNowVisible = dom.leverDesk.hidden;
    if (isNowVisible) {
      if (dom.boardContainer && dom.appShell) {
        const curH = Math.max(300, Math.round(dom.boardContainer.getBoundingClientRect().height));
        dom.appShell.style.setProperty('--board-locked-h', `${curH}px`);
        dom.appShell.classList.add('lever-desk-open');
      }
      dom.leverDesk.hidden = false;
      updateLeverDesk();
    } else {
      dom.leverDesk.hidden = true;
      if (dom.appShell) {
        dom.appShell.classList.remove('lever-desk-open');
        dom.appShell.style.removeProperty('--board-locked-h');
      }
    }
    dom.btnToggleLevers.classList.toggle('active', isNowVisible);
    markUiDirty();
  });

  window.addEventListener('resize', () => {
    if (dom.appShell && dom.appShell.classList.contains('lever-desk-open')) {
      dom.appShell.style.removeProperty('--board-locked-h');
    }
  });

  function applyDockLayout() {
    if (!dom.bottomDock) return;
    const mode = uiState.ttDockMode;
    const tab = uiState.activeSideTab;

    dom.bottomDock.classList.toggle('dock-min', mode === 'min');
    dom.bottomDock.classList.toggle('dock-max', mode === 'max');

    if (dom.tabTimetable) {
      dom.tabTimetable.classList.toggle('active', tab === 'timetable');
      dom.tabTimetable.setAttribute('aria-selected', String(tab === 'timetable'));
    }
    if (dom.tabLog) {
      dom.tabLog.classList.toggle('active', tab === 'log');
      dom.tabLog.setAttribute('aria-selected', String(tab === 'log'));
    }
    if (dom.paneTimetable) dom.paneTimetable.hidden = tab !== 'timetable';
    if (dom.paneLog) dom.paneLog.hidden = tab !== 'log';
    if (tab === 'log' && dom.logUnreadDot) dom.logUnreadDot.hidden = true;

    if (dom.btnTtMin) {
      dom.btnTtMin.classList.toggle('active', mode === 'min');
      dom.btnTtMin.textContent = mode === 'min' ? '□ 戻す' : '＿ 最小';
    }
    if (dom.btnTtMax) {
      dom.btnTtMax.classList.toggle('active', mode === 'max');
      dom.btnTtMax.textContent = mode === 'max' ? '⤡ 戻す' : '⤢ 最大';
    }
    renderTimetable(true);
  }

  if (dom.tabTimetable) {
    dom.tabTimetable.addEventListener('click', () => {
      SOUND.click();
      uiState.activeSideTab = 'timetable';
      applyDockLayout();
    });
  }
  if (dom.tabLog) {
    dom.tabLog.addEventListener('click', () => {
      SOUND.click();
      uiState.activeSideTab = 'log';
      applyDockLayout();
    });
  }
  if (dom.btnTtMin) {
    dom.btnTtMin.addEventListener('click', () => {
      SOUND.click();
      uiState.ttDockMode = uiState.ttDockMode === 'min' ? 'normal' : 'min';
      applyDockLayout();
    });
  }
  if (dom.btnTtMax) {
    dom.btnTtMax.addEventListener('click', () => {
      SOUND.click();
      uiState.ttDockMode = uiState.ttDockMode === 'max' ? 'normal' : 'max';
      applyDockLayout();
    });
  }

  dom.btnClearLog.addEventListener('click', () => {
    dom.logList.innerHTML = '';
  });

  dom.btnShiftMenu.addEventListener('click', () => {
    SOUND.click();
    modalSelectedStageId = sim.stageId;
    modalSelectedClockMode = sim.clockMode;
    if (dom.chkHardMode) dom.chkHardMode.checked = sim.hardMode;
    buildStageSelector();
    dom.modalShift.hidden = false;
  });

  dom.closeShiftModal.addEventListener('click', () => {
    dom.modalShift.hidden = true;
  });

  dom.shiftOptions.forEach((btn) => {
    btn.addEventListener('click', () => {
      SOUND.click();
      const hard = dom.chkHardMode ? dom.chkHardMode.checked : false;
      startShift(btn.dataset.shift, modalSelectedStageId, modalSelectedClockMode, hard);
    });
  });

  dom.btnRetryShift.addEventListener('click', () => {
    SOUND.click();
    startShift(sim.shiftId, sim.stageId, sim.clockMode, sim.hardMode);
  });

  dom.btnChooseOther.addEventListener('click', () => {
    SOUND.click();
    dom.modalResult.hidden = true;
    modalSelectedStageId = sim.stageId;
    modalSelectedClockMode = sim.clockMode;
    if (dom.chkHardMode) dom.chkHardMode.checked = sim.hardMode;
    buildStageSelector();
    dom.modalShift.hidden = false;
  });

  dom.btnHelp.addEventListener('click', () => {
    SOUND.click();
    dom.modalHelp.hidden = false;
  });

  dom.closeHelpModal.addEventListener('click', () => {
    dom.modalHelp.hidden = true;
  });

  dom.btnHelpOk.addEventListener('click', () => {
    dom.modalHelp.hidden = true;
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'Escape') {
      uiState.selectedSignal = null;
      markUiDirty();
      setCancelMode(false);
      setCallingOnMode(false);
      dom.modalHelp.hidden = true;
      dom.modalShift.hidden = true;
      setStatusMessage('info', '待機', '選択を解除しました。');
    } else if ((!dom.startScreen || dom.startScreen.hidden) && dom.modalShift.hidden && dom.modalHelp.hidden && dom.modalResult.hidden) {
      if (e.code === 'Space') {
        e.preventDefault();
        dom.btnPause.click();
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        SOUND.click();
        setSpeed(SPEED_LEVELS[idx]);
      } else if (e.key === '[' || e.key === '-') {
        const idx = Math.max(0, SPEED_LEVELS.indexOf(sim.speed) - 1);
        SOUND.click();
        setSpeed(SPEED_LEVELS[idx]);
      } else if (e.key === ']' || e.key === '+' || e.key === '=') {
        const idx = Math.min(SPEED_LEVELS.length - 1, SPEED_LEVELS.indexOf(sim.speed) + 1);
        SOUND.click();
        setSpeed(SPEED_LEVELS[idx]);
      }
    }
  });

  // ===== Main Animation Loop (30fps cap while active, idle-skip when paused/hidden) =====
  let lastFrame = performance.now();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastFrame = performance.now();
      markUiDirty();
    }
  });

  function loop(now) {
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    const startOpen = !!(dom.startScreen && !dom.startScreen.hidden);
    const activeSim = !startOpen && !sim.paused && !sim.finished;
    const flashing = renderer.hasActiveFlash(now);

    if (activeSim) {
      sim.step(dt);
    }

    const shouldRender = uiDirty || flashing || (activeSim && now - lastRenderTime >= RENDER_INTERVAL_MS);
    if (shouldRender) {
      lastRenderTime = now;
      uiDirty = false;
      renderer.render(sim, uiState);
      updateLeverDesk();
      updateHUD();
      if (activeSim) {
        renderTimetable(false);
      }
    }

    requestAnimationFrame(loop);
  }

  // Boot with Stage 1 rendered in background, showing Start Page first
  buildStageSelector();
  buildStartStageCards();
  applyDockLayout();
  startShift('noon', 'stage1');
  openStartScreen();
  requestAnimationFrame(loop);
})();
