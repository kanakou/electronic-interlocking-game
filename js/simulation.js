// 2-Station CTC Real-Time Train Simulation & Scoring Engine

window.Simulation = (function () {
  class TrainSimulation {
    constructor(interlocking, callbacks) {
      this.interlocking = interlocking;
      this.callbacks = callbacks || {};
      this.reset('noon');
    }

    reset(shiftId, stageId, clockMode, hardMode) {
      const targetStage = stageId || STATION.id || 'stage1';
      STATION.setStage(targetStage);
      this.stageId = STATION.id;
      const built = TIMETABLE.buildScheduleForMode(this.stageId, shiftId, clockMode);
      this.shiftId = built.shift.id;
      this.shiftName = built.shift.name;
      this.clockMode = built.clockMode;
      this.clockScale = built.clockScale;
      this.hardMode = !!hardMode;
      const schedule = built.trains;
      this.startSec = built.startSec;
      this.simTime = this.startSec;
      this.paused = false;
      this.speed = 1;
      this.finished = false;

      this.interlocking.reset();

      this.trains = schedule.map((cfg) => {
        const firstLeg = cfg.legs[0];
        const parked = !!(firstLeg && firstLeg.startParked);
        const tr = {
          ...cfg,
          dir: (firstLeg && firstLeg.dir) || cfg.dir,
          legIndex: 0,
          state: parked ? 'stopped' : 'scheduled',
          currentTrack: parked ? firstLeg.startTrack : null,
          viaTrack: null,
          assignedTrack: parked ? firstLeg.startTrack : null,
          homeRouteId: null,
          departRouteId: null,
          prevExitThroat: null,
          activeExitThroat: null,
          activeNextBlock: null,
          progress: parked ? 0.15 : 0,
          dwellElapsed: 0,
          reverseTimer: 0,
          stickStoppedTracks: {},
          stickStopTimer: null,
          stickStationName: null,
          waitingCouple: false,
          coupledInto: null,
          isCallingOnEntry: false,
          wasHeldAtHome: false,
          delaySec: 0,
          wrongTrack: false,
          x: -100,
          y: -100
        };
        if (parked) this.updateTrainXY(tr);
        return tr;
      });
      this.syncOccupancy();

      this.stats = {
        score: 1000,
        completedCount: 0,
        onTimeCount: 0,
        totalDelaySec: 0,
        homeStops: 0,
        lockErrors: 0,
        wrongTracks: 0
      };
      this.scoreBreakdown = {};
      this.blockClearCooldown = {};
    }

    recordScore(key, label, delta) {
      if (!delta) return;
      this.stats.score = Math.max(0, this.stats.score + delta);
      // Group by key + unit delta so `単価 × 回数 = 合計点` is always mathematically exact
      const bucketKey = `${key}_${delta}`;
      if (!this.scoreBreakdown[bucketKey]) {
        this.scoreBreakdown[bucketKey] = { label, unit: delta, count: 0, total: 0 };
      }
      this.scoreBreakdown[bucketKey].count += 1;
      this.scoreBreakdown[bucketKey].total += delta;
      if (this.callbacks.onScoreDelta) {
        this.callbacks.onScoreDelta({ label, delta });
      }
    }

    emitLog(level, msg) {
      if (this.callbacks.onLog) {
        this.callbacks.onLog(TIMETABLE.formatClock(this.simTime), level, msg);
      }
    }

    recordLockError() {
      this.stats.lockErrors += 1;
    }

    // Live mid-shift toggle between 'real' (1:1) and 'game' (compressed 1-hour) without losing progress!
    setClockMode(mode) {
      const stage = STATION.getStage();
      const targetMode = mode === 'real' ? 'real' : 'game';
      const targetScale = targetMode === 'real' ? 1 : (stage.gameClockScale || TIMETABLE.CLOCK_SCALE);
      if (this.clockMode === targetMode && this.clockScale === targetScale) return;

      const ratio = targetScale / (this.clockScale || 1);
      const s = this.startSec;
      const scaleT = (t) => s + (t - s) * ratio;

      this.simTime = scaleT(this.simTime);
      this.stats.totalDelaySec = Math.round(this.stats.totalDelaySec * ratio);

      this.trains.forEach((tr) => {
        tr.spawnTime = Math.round(scaleT(tr.spawnTime));
        tr.dwellElapsed *= ratio;
        tr.delaySec = Math.round(tr.delaySec * ratio);
        tr.legs.forEach((lg) => {
          lg.arrTime = Math.round(scaleT(lg.arrTime));
          lg.depTime = Math.round(scaleT(lg.depTime));
          if (typeof lg.effectiveDepTime === 'number') {
            lg.effectiveDepTime = Math.round(scaleT(lg.effectiveDepTime));
          }
          if (typeof lg.turnbackPropagatedDelay === 'number') {
            lg.turnbackPropagatedDelay = Math.round(lg.turnbackPropagatedDelay * ratio);
          }
          lg.dwell = Math.round(lg.dwell * ratio);
          lg.minDwell = Math.round(lg.minDwell * ratio);
          if (lg.turnback && typeof lg.turnback.minTurnbackSec === 'number') {
            lg.turnback.minTurnbackSec = Math.max(4, Math.round(lg.turnback.minTurnbackSec * ratio));
          }
        });
        const cols = TIMETABLE.formatTrainColumns(this.stageId, tr, targetScale);
        tr.col4Text = cols.col4Text;
        tr.col5Text = cols.col5Text;
      });

      this.clockMode = targetMode;
      this.clockScale = targetScale;
    }

    getCurrentLeg(tr) {
      return tr.legs[tr.legIndex] || tr.legs[tr.legs.length - 1];
    }

    // Returns true ONLY when a stopped train is waiting to couple on destTrack (and no other train is already entering it)
    canCallingOnDest(destTrack) {
      if (!destTrack) return false;
      const hasWaiting = this.trains.some(
        (t) => t.state === 'stopped' && t.waitingCouple && t.assignedTrack === destTrack
      );
      if (!hasWaiting) return false;
      const alreadyEntering = this.trains.some(
        (t) => (t.state === 'entering_throat' || t.state === 'entering_track') && t.assignedTrack === destTrack
      );
      return !alreadyEntering;
    }

    getApproachStates() {
      let downState = 'idle';
      let upState = 'idle';

      for (const tr of this.trains) {
        if (tr.legIndex !== 0) continue;
        if (tr.dir === 'R') {
          if (tr.state === 'held_home') downState = 'waiting';
          else if (tr.state === 'approaching' && downState !== 'waiting') downState = 'active';
        } else {
          if (tr.state === 'held_home') upState = 'waiting';
          else if (tr.state === 'approaching' && upState !== 'waiting') upState = 'active';
        }
      }
      return { downState, upState };
    }

    step(dtReal) {
      if (this.paused || this.finished) return;
      const dtPlay = dtReal * this.speed;
      const clockScale = this.clockScale || TIMETABLE.CLOCK_SCALE;
      const dtClock = dtPlay * clockScale;
      this.simTime += dtClock;

      // Tick single-track/approach block clearance cooldowns so opposing trains never spawn immediately after an exit
      Object.keys(this.blockClearCooldown).forEach((tid) => {
        if (this.blockClearCooldown[tid] > 0) {
          this.blockClearCooldown[tid] = Math.max(0, this.blockClearCooldown[tid] - dtPlay);
        }
      });

      const turnoutTick = this.interlocking.tickTurnouts(dtPlay);
      if (turnoutTick.completedTurnouts.length > 0 && this.callbacks.onTurnoutsCompleted) {
        this.callbacks.onTurnoutsCompleted(turnoutTick);
      }

      const unlockedApproach = this.interlocking.tickApproachLocks(dtPlay);
      if (unlockedApproach.length > 0) {
        unlockedApproach.forEach((route) => {
          SOUND.autoUnlock();
          this.emitLog('info', `【接近鎖錠 解錠完了】進路「${route.name}」の時素解錠が完了しました。`);
        });
      }

      for (const tr of this.trains) {
        this.updateTrain(tr, dtPlay, dtClock);
      }

      this.syncOccupancy();

      if (!this.finished && this.trains.length > 0 && this.trains.every((t) => t.state === 'completed')) {
        this.finished = true;
        SOUND.shiftComplete();
        this.emitLog('ok', `【勤務終了】${this.shiftName}の全列車（${this.trains.length}本）の取扱が完了しました。`);
        if (this.callbacks.onShiftComplete) {
          this.callbacks.onShiftComplete(this.getEvaluation());
        }
      }
    }

    syncOccupancy() {
      const occ = {};
      const occDirs = {};
      Object.keys(STATION.TRACKS).forEach((tid) => { occ[tid] = []; });

      for (const tr of this.trains) {
        if (tr.state === 'scheduled' || tr.state === 'completed') continue;

        const leg = this.getCurrentLeg(tr);
        const add = (tid) => {
          if (tid && occ[tid] && !occ[tid].includes(tr.id)) {
            occ[tid].push(tr.id);
            const tObj = STATION.TRACKS[tid];
            if (tObj && (tObj.isApproach || tObj.isBlock)) {
              occDirs[tid] = tr.dir;
            }
          }
        };

        switch (tr.state) {
          case 'approaching':
          case 'held_home':
          case 'reversing':
            if (tr.legIndex > 0 && tr.progress < 0.18 && tr.prevExitThroat) {
              add(tr.prevExitThroat);
            }
            add(leg.approachTrack);
            break;
          case 'entering_throat':
            if (tr.progress < 0.22) add(leg.approachTrack);
            add(leg.enterThroat);
            if (tr.progress > 0.78) add(tr.assignedTrack);
            break;
          case 'entering_track':
            if (tr.progress < 0.14) add(leg.enterThroat);
            add(tr.assignedTrack);
            break;
          case 'stopped':
          case 'ready_depart':
            add(tr.assignedTrack);
            break;
          case 'departing_track':
            add(tr.assignedTrack);
            if (tr.progress > 0.86) add(tr.activeExitThroat || leg.exitThroat);
            break;
          case 'departing_throat':
            if (tr.progress < 0.22) add(tr.assignedTrack);
            add(tr.activeExitThroat || leg.exitThroat);
            if (tr.progress > 0.78) add(tr.activeNextBlock || leg.nextBlock);
            break;
          case 'exiting_block':
            if (tr.progress < 0.20) add(tr.activeExitThroat || leg.exitThroat);
            add(tr.activeNextBlock || leg.nextBlock);
            break;
        }
      }

      this.interlocking.setOccupancy(occ, occDirs);
    }

    updateTrain(tr, dt, dtClock) {
      const leg = this.getCurrentLeg(tr);

      if (tr.state === 'scheduled') {
        if (this.simTime >= tr.spawnTime) {
          const blockBusy = this.interlocking.isTrackOccupied(leg.approachTrack) ||
                            this.interlocking.isApproachLockedForDeparture(leg.approachTrack) ||
                            (this.blockClearCooldown[leg.approachTrack] || 0) > 0;
          if (!blockBusy) {
            tr.state = 'approaching';
            tr.currentTrack = leg.approachTrack;
            tr.progress = 0.02;
            this.updateTrainXY(tr);
            SOUND.approach();
            const stage = STATION.getStage();
            const appLabels = stage && stage.approachLabels;
            const rawLabel = appLabels ? (tr.dir === 'R' ? appLabels.down : appLabels.up) : null;
            const dirLabel = rawLabel ? rawLabel.replace(/接近\s*/, '') : (tr.dir === 'R' ? '下り' : '上り');
            const trackObj = STATION.TRACKS[leg.approachTrack];
            const trackLabel = trackObj ? trackObj.name : leg.approachTrack;
            this.emitLog('info', `【列車接近】${tr.id}（${tr.type}・${dirLabel}）が${trackLabel}に進入しました。`);
          }
        }
        return;
      }

      if (tr.state === 'approaching') {
        const prev = tr.progress;
        const appTrackObj = STATION.TRACKS[leg.approachTrack];
        const isInterStation = !!(appTrackObj && appTrackObj.isBlock);
        const duration = isInterStation ? 13.5 : (leg.approachTrack === 'HD1' ? 5.5 : 10.5);

        // Stick-station (棒線駅) intermediate passenger stop for Local trains
        if (appTrackObj && appTrackObj.stickStation && !leg.isPass && tr.type === '普通' && !tr.stickStoppedTracks[leg.approachTrack]) {
          const stInfo = appTrackObj.stickStation;
          if (tr.stickStopTimer !== null) {
            tr.stickStopTimer -= dt;
            if (tr.stickStopTimer <= 0) {
              tr.stickStoppedTracks[leg.approachTrack] = true;
              tr.stickStopTimer = null;
              tr.stickStationName = null;
            }
            this.updateTrainXY(tr);
            return;
          }
          if (tr.progress + (dt / duration) * tr.speedMult >= stInfo.atProgress) {
            tr.progress = stInfo.atProgress;
            tr.stickStopTimer = stInfo.dwellPlaySec || 3.5;
            tr.stickStationName = stInfo.name;
            this.emitLog('info', `【棒線駅停車】${tr.id}が${stInfo.name}（棒線駅）に停車しました。`);
            this.updateTrainXY(tr);
            return;
          }
        }

        tr.progress += (dt / duration) * tr.speedMult;

        // Release previous station/shunt departure route once train clears its exit throat
        if (tr.legIndex > 0 && prev < 0.22 && tr.progress >= 0.22 && tr.departRouteId) {
          const released = this.interlocking.releaseRoute(tr.departRouteId);
          if (released) {
            SOUND.autoUnlock();
            this.emitLog('info', `【自動解錠】${tr.id}の進出により、進路「${released.name}」が自動解錠されました。`);
          }
          tr.departRouteId = null;
          tr.prevExitThroat = null;
        }

        // Shunt headshunt reversal (引上線エンド交換・折返！)
        if (leg.isShuntReverse && tr.progress >= 0.90) {
          tr.progress = 0.90;
          tr.state = 'reversing';
          tr.reverseTimer = 3.0; // 3 real seconds for cab change (エンド交換)
          this.emitLog('info', `【エンド交換】${tr.id}が引上線（HD1）へ到着。折返し入換の準備中です。`);
          this.updateTrainXY(tr);
          return;
        }

        if (tr.progress >= 0.90) {
          const activeHome = this.interlocking.getActiveRouteForSignal(leg.homeSignal);
          if (activeHome && activeHome.signalCleared && this.interlocking.isRouteReady(activeHome.route.id)) {
            this.enterHomeRoute(tr, activeHome);
          } else if (tr.progress >= 0.96) {
            tr.progress = 0.96;
            tr.state = 'held_home';
            if (!tr.wasHeldAtHome) {
              tr.wasHeldAtHome = true;
              this.stats.homeStops += 1;
              this.recordScore('home_stop', '場内停止', -15);
              this.emitLog('warn', `【場内停止】${tr.id}が${leg.stationName}${leg.homeSignal}赤のため手前で停車しました（-15点）。`);
            }
          }
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'reversing') {
        tr.reverseTimer -= dt;
        if (tr.reverseTimer <= 0) {
          // Flip train direction for return shunting movement!
          tr.dir = leg.reverseToDir || (tr.dir === 'R' ? 'L' : 'R');
          tr.progress = 0.90;
          tr.state = 'held_home';
          this.emitLog('info', `【入換待】${tr.id}のエンド交換完了。${leg.homeSignal}から折返し入換進路を構成してください。`);
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'held_home') {
        const activeHome = this.interlocking.getActiveRouteForSignal(leg.homeSignal);
        if (activeHome && activeHome.signalCleared && this.interlocking.isRouteReady(activeHome.route.id)) {
          this.enterHomeRoute(tr, activeHome);
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'entering_throat') {
        tr.progress += (dt / 5.2) * tr.speedMult;
        if (tr.progress >= 1) {
          tr.state = 'entering_track';
          tr.currentTrack = tr.assignedTrack;
          tr.progress = 0;
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'entering_track') {
        const prev = tr.progress;
        const entrySpeed = tr.isCallingOnEntry ? 0.55 : tr.speedMult;
        tr.progress += (dt / (leg.isPass ? 4.8 : 6.5)) * entrySpeed;

        // Auto-unlock home route once train clears throat
        if (prev < 0.16 && tr.progress >= 0.16 && tr.homeRouteId) {
          const released = this.interlocking.releaseRoute(tr.homeRouteId);
          if (released) {
            SOUND.autoUnlock();
            this.emitLog('info', `【自動解錠】${tr.id}の進入完了により、進路「${released.name}」が自動解錠されました。`);
          }
          tr.homeRouteId = null;
        }

        // Coupling (連結・併合): joining train reaches the waiting partner on the same track
        if (leg.coupleJoin) {
          const target = this.trains.find(
            (t) => t.id !== tr.id && t.state === 'stopped' && t.waitingCouple && t.assignedTrack === tr.assignedTrack
          );
          if (target) {
            if (tr.progress >= 0.55) {
              if (tr.homeRouteId) {
                this.interlocking.releaseRoute(tr.homeRouteId);
                tr.homeRouteId = null;
              }
              this.completeCoupling(tr, target);
            }
            this.updateTrainXY(tr);
            return;
          }
        }

        if (leg.isPass) {
          if (tr.progress >= 0.80) {
            const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
            const activeDep = depSig ? this.interlocking.getActiveRouteForSignal(depSig.id) : null;
            if (activeDep && activeDep.signalCleared && this.interlocking.isRouteReady(activeDep.route.id)) {
              this.startDeparture(tr, activeDep, true);
              return;
            } else if (tr.progress >= 0.88) {
              tr.progress = 0.88;
              tr.state = 'ready_depart';
              this.emitLog('warn', `【通過抑止】通過列車${tr.id}が${leg.stationName}出発信号赤のため停車しました。`);
            }
          }
        } else if (tr.progress >= 0.50) {
          tr.progress = 0.50;
          tr.state = 'stopped';
          tr.dwellElapsed = 0;
          this.checkTrackAssignment(tr, leg);
          if (leg.turnback) {
            this.handleTurnbackArrival(tr, leg);
          }
          if (leg.coupleWait) {
            const cw = leg.coupleWait;
            const allowed = cw.allowedTracks || (cw.requiredTrack ? [cw.requiredTrack] : null);
            const tObj = STATION.TRACKS[tr.assignedTrack];
            if (allowed && !allowed.includes(tr.assignedTrack)) {
              // Wrong track for coupling: avoid soft-lock by cancelling coupling requirement with penalty
              this.recordScore('wrong_track', '連結番線誤り', -20);
              this.emitLog('warn', `【連結不可】${tr.id}が${tObj ? tObj.shortName : tr.assignedTrack}に進入したため${cw.partnerId}と連結できず、単独運転に変更します（-20点）。`);
              const partner = this.trains.find((t) => t.id === cw.partnerId);
              if (partner) {
                partner.legs.forEach((pl) => {
                  if (pl.coupleJoin) pl.coupleJoin = null;
                });
              }
            } else {
              tr.waitingCouple = true;
              this.emitLog('info', `【連結待機】${tr.id}が${tObj ? tObj.shortName : tr.assignedTrack}で${cw.partnerId}との連結待ちに入りました（⚡誘導信号で同一番線へ進入）。`);
            }
          }
          if (leg.terminateInTrack) {
            // Depot / Yard put-away complete!
            const assignedObj = STATION.TRACKS[tr.assignedTrack];
            const gained = tr.wrongTrack ? 60 : 180;
            this.recordScore('depot_putaway', '入庫完了', gained);
            this.stats.onTimeCount += 1;
            this.stats.completedCount += 1;
            tr.state = 'completed';
            tr.currentTrack = null;
            this.emitLog('ok', `【入庫完了】${tr.id}が${assignedObj ? assignedObj.shortName : ''}への入換入庫を完了しました（+${gained}点）。`);
            return;
          }
        }

        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'stopped') {
        if (tr.waitingCouple) {
          this.updateTrainXY(tr);
          return;
        }
        const clockScale = this.clockScale || TIMETABLE.CLOCK_SCALE;
        tr.dwellElapsed += dtClock;
        const earlyMargin = clockScale === 1 ? 1 : 15;
        const targetDep = typeof leg.effectiveDepTime === 'number' ? leg.effectiveDepTime : leg.depTime;
        const reqDwell = (leg.turnback && tr.turnbackActive) ? leg.turnback.minTurnbackSec : leg.minDwell;
        if (tr.dwellElapsed >= reqDwell && this.simTime >= targetDep - earlyMargin) {
          tr.state = 'ready_depart';
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'ready_depart') {
        const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
        const activeDep = depSig ? this.interlocking.getActiveRouteForSignal(depSig.id) : null;
        if (activeDep && activeDep.signalCleared && this.interlocking.isRouteReady(activeDep.route.id)) {
          this.startDeparture(tr, activeDep, false);
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'departing_track') {
        tr.progress += (dt / 4.2) * tr.speedMult;
        if (tr.progress >= 1) {
          tr.state = 'departing_throat';
          tr.currentTrack = tr.activeExitThroat || leg.exitThroat;
          tr.viaTrack = tr.assignedTrack;
          tr.progress = 0;
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'departing_throat') {
        tr.progress += (dt / 5.0) * tr.speedMult;
        if (tr.progress >= 1) {
          const hasNextLeg = tr.legIndex < tr.legs.length - 1;
          if (hasNextLeg) {
            tr.prevExitThroat = tr.activeExitThroat || leg.exitThroat;
            tr.legIndex += 1;
            const nextLeg = tr.legs[tr.legIndex];
            if (nextLeg.dir) tr.dir = nextLeg.dir;
            if (nextLeg.enterDirectTrack) {
              // Direct depot-to-platform pull-out (e.g. ST1 -> S2T or KT3 -> K2T)
              tr.state = 'entering_track';
              tr.assignedTrack = nextLeg.directTrack;
              tr.currentTrack = nextLeg.directTrack;
              tr.viaTrack = nextLeg.directTrack;
              tr.homeRouteId = tr.departRouteId;
              tr.departRouteId = null;
              tr.activeExitThroat = null;
              tr.activeNextBlock = null;
              tr.progress = 0.02;
            } else {
              tr.state = 'approaching';
              tr.currentTrack = nextLeg.approachTrack;
              tr.viaTrack = null;
              tr.assignedTrack = null;
              tr.activeExitThroat = null;
              tr.activeNextBlock = null;
              tr.progress = 0.02;
              const nextTrackObj = STATION.TRACKS[nextLeg.approachTrack];
              if (nextTrackObj && nextTrackObj.isBlock) {
                SOUND.approach();
              }
            }
          } else {
            tr.state = 'exiting_block';
            tr.currentTrack = tr.activeNextBlock || leg.nextBlock;
            tr.viaTrack = null;
            tr.progress = 0;
          }
        }
        this.updateTrainXY(tr);
        return;
      }

      if (tr.state === 'exiting_block') {
        const prev = tr.progress;
        const exitedTrack = STATION.TRACKS[tr.currentTrack];
        const isDepot = !!(exitedTrack && exitedTrack.isDepot);
        // Realistic block transit time: ~12s on mainline/single-track block (balances realism & all 30 shift headways), ~6s into depot
        const exitDuration = isDepot ? 6.0 : 12.0;
        tr.progress += (dt / exitDuration) * tr.speedMult;

        // Release station departure route once train tail clears the exit throat (~22%)
        // while the outer block remains RED (occupied) until the train clears the block!
        if (prev < 0.22 && tr.progress >= 0.22 && tr.departRouteId) {
          const released = this.interlocking.releaseRoute(tr.departRouteId);
          if (released) {
            SOUND.autoUnlock();
            this.emitLog('info', `【自動解錠】${tr.id}の構内進出により、進路「${released.name}」が自動解錠されました（閉そく在線中）。`);
          }
          tr.departRouteId = null;
        }

        if (tr.progress >= 1) {
          if (tr.departRouteId) {
            const released = this.interlocking.releaseRoute(tr.departRouteId);
            if (released) {
              SOUND.autoUnlock();
              this.emitLog('info', `【自動解錠】${tr.id}の進出完了により、進路「${released.name}」が自動解錠されました。`);
            }
            tr.departRouteId = null;
          }
          if (isDepot) {
            this.emitLog('ok', `【入庫完了】${tr.id}が${exitedTrack.shortName}へ入庫しました。`);
          } else if (exitedTrack) {
            // Require realistic clearance interval (5 play-sec) before an opposing train can enter the same outer block
            this.blockClearCooldown[tr.currentTrack] = 5.0;
            this.emitLog('info', `【閉そく解除】${tr.id}が${exitedTrack.shortName}を通過完了しました。`);
          }
          tr.state = 'completed';
          tr.currentTrack = null;
          this.stats.completedCount += 1;
        }
        this.updateTrainXY(tr);
      }
    }

    enterHomeRoute(tr, activeHome) {
      tr.homeRouteId = activeHome.route.id;
      tr.assignedTrack = activeHome.route.destTrack;
      tr.viaTrack = activeHome.route.destTrack;
      tr.currentTrack = activeHome.route.throatTrack;
      tr.state = 'entering_throat';
      tr.progress = 0;
      tr.isCallingOnEntry = !!activeHome.isCallingOn;
      this.interlocking.onTrainPassSignal(activeHome.route.id);
      const modeText = activeHome.isCallingOn ? '誘導現示（低速連結進入）' : '進行現示';
      this.emitLog('ok', `【進入】${tr.id}が${activeHome.route.signal}${modeText}により${STATION.TRACKS[tr.assignedTrack].shortName}へ進入。`);
    }

    completeCoupling(joiner, target) {
      const tLeg = this.getCurrentLeg(target);
      const cw = tLeg.coupleWait || {};
      const oldTargetId = target.id;
      const clockScale = this.clockScale || TIMETABLE.CLOCK_SCALE;
      const prepSec = cw.couplePrepSec ?? (clockScale === 1 ? 6 : 60);

      SOUND.couple();
      this.recordScore('couple_ok', '連結完了', 80);

      // Mark joining train completed (merged into target consist)
      joiner.state = 'completed';
      joiner.currentTrack = null;
      joiner.coupledInto = cw.mergedId || oldTargetId;
      joiner.isCallingOnEntry = false;
      this.stats.completedCount += 1;
      this.stats.onTimeCount += 1;

      // Upgrade waiting train into combined consist & start brake-test prep
      target.waitingCouple = false;
      target.id = cw.mergedId || `${oldTargetId}+${joiner.id}`;
      if (cw.mergedHint) target.trackHint = cw.mergedHint;
      target.dwellElapsed = 0;
      tLeg.minDwell = prepSec;
      tLeg.effectiveDepTime = Math.max(tLeg.depTime, this.simTime + prepSec);

      const tObj = STATION.TRACKS[target.assignedTrack];
      this.emitLog('ok', `【連結完了】${joiner.id}が${tObj ? tObj.shortName : ''}の${oldTargetId}と連結し「${target.id}」となりました（+80点）。`);
    }

    handleTurnbackArrival(tr, leg) {
      const tb = leg.turnback;
      if (!tb) return;

      // If train arrived on a track that cannot perform the turnback (e.g. 1T instead of 2T), fall back cleanly so shift never deadlocks
      if (tb.requiredTrack && tr.assignedTrack !== tb.requiredTrack) {
        tr.turnbackActive = false;
        tr.dir = tb.fallbackDir || tr.dir;
        leg.expectedNextBlock = tb.fallbackNextBlock || leg.expectedNextBlock;
        leg.effectiveDepTime = Math.max(leg.depTime, this.simTime + leg.minDwell);
        return;
      }

      // Same consist turns around as next train number & flips direction!
      const prevId = tr.id;
      tr.originId = tr.originId || prevId;
      tr.id = tb.nextId;
      tr.type = tb.nextType || tr.type;
      tr.typeClass = tb.nextTypeClass || tr.typeClass;
      tr.dir = tb.nextDir;
      tr.turnbackActive = true;

      // Propagate arrival delay into turnback departure (minimum turnaround/prep time required after actual arrival!)
      const minReadyTime = this.simTime + tb.minTurnbackSec;
      const effectiveDep = Math.max(leg.depTime, minReadyTime);
      const propagated = Math.max(0, Math.round(effectiveDep - leg.depTime));
      leg.effectiveDepTime = effectiveDep;
      leg.turnbackPropagatedDelay = propagated;

      const fmt = (t) => (this.clockScale === 1 ? TIMETABLE.formatClock(t) : TIMETABLE.formatHHMM(t));
      if (propagated >= (this.clockScale === 1 ? 3 : 30)) {
        this.emitLog(
          'warn',
          `【折り返し遅延波及】${prevId}の到着遅延により、折り返し「${tr.id}」の発車準備完了が +${TIMETABLE.formatWait(propagated)} 遅れます（見込 ${fmt(effectiveDep)}）。`
        );
      } else {
        this.emitLog(
          'info',
          `【折り返し運用】${prevId}が折り返し「${tr.id}」（${tr.dir === 'L' ? '上り' : '下り'}）へ編成転換しました（所定発車 ${fmt(leg.depTime)}）。`
        );
      }
    }

    checkTrackAssignment(tr, leg) {
      const assignedObj = STATION.TRACKS[tr.assignedTrack];
      const isFreightTrack = !!(assignedObj && assignedObj.isFreight);
      const isDepotTrack = !!(assignedObj && assignedObj.isDepot);
      const needsFreight = leg.trackRule === 'freight' || leg.trackRule === 'freight5' || leg.trackRule === 'freight6' || leg.trackRule === 'yard_freight';
      const needsDepot = leg.trackRule === 'yard_depot';
      const requiredTbTrack = leg.turnback && leg.turnback.requiredTrack ? leg.turnback.requiredTrack : (leg.trackRule === 'turnback2' ? '2T' : (leg.trackRule === 'turnback3' ? '3T' : null));

      if (leg.trackRule === 'platform' && (isFreightTrack || isDepotTrack)) {
        tr.wrongTrack = true;
        this.stats.wrongTracks += 1;
        this.recordScore('wrong_track', '番線誤り', -40);
        this.emitLog('error', `【番線誤り】旅客列車${tr.id}がホームのない留置線・側線に入線しました（-40点）。`);
      } else if (requiredTbTrack && tr.assignedTrack !== requiredTbTrack) {
        tr.wrongTrack = true;
        this.stats.wrongTracks += 1;
        this.recordScore('wrong_turnback', '折返番線誤り', -30);
        const reqName = STATION.TRACKS[requiredTbTrack] ? STATION.TRACKS[requiredTbTrack].shortName : requiredTbTrack;
        this.emitLog('warn', `【折返番線誤り】折り返し列車${tr.id}は${reqName}指定ですが、${assignedObj.shortName}に入線しました（-30点）。`);
      } else if (needsDepot && tr.assignedTrack !== 'ST1') {
        tr.wrongTrack = true;
        this.stats.wrongTracks += 1;
        this.recordScore('wrong_depot', '指定外留置線', -30);
        this.emitLog('warn', `【指定外留置線】${tr.id}は車両留置線（ST1）入庫指定ですが、${assignedObj.shortName}に入線しました（-30点）。`);
      } else if (needsFreight && !isFreightTrack) {
        tr.wrongTrack = true;
        this.stats.wrongTracks += 1;
        this.recordScore('wrong_freight', '指定外番線', -20);
        this.emitLog('warn', `【指定外番線】貨物列車${tr.id}は貨物側線・仕訳線指定ですが、${assignedObj.shortName}に入線しました（-20点）。`);
      } else {
        this.emitLog('info', `【到着】${tr.id}が${assignedObj.shortName}に停車しました。`);
      }
    }

    startDeparture(tr, activeDep, wasPassingSmoothly) {
      const leg = this.getCurrentLeg(tr);
      const isLastLeg = tr.legIndex === tr.legs.length - 1;
      const clockScale = this.clockScale || TIMETABLE.CLOCK_SCALE;
      const onTimeLimit = clockScale === 1 ? 15 : 60;

      tr.departRouteId = activeDep.route.id;
      tr.activeExitThroat = activeDep.route.throatTrack;
      tr.activeNextBlock = activeDep.route.destTrack;
      this.interlocking.onTrainPassSignal(activeDep.route.id);

      // Junction destination check (誤方面発車チェック)
      if (leg.expectedNextBlock && activeDep.route.destTrack !== leg.expectedNextBlock) {
        tr.wrongTrack = true;
        this.stats.wrongTracks += 1;
        this.recordScore('wrong_dest', '誤方面発車', -50);
        const expName = STATION.TRACKS[leg.expectedNextBlock].shortName;
        const actName = STATION.TRACKS[activeDep.route.destTrack].shortName;
        this.emitLog('error', `【誤方面発車】${tr.id}は${expName}方面ですが、${actName}方面へ出発しました（-50点）。`);
      }

      const delay = Math.max(0, Math.round(this.simTime - leg.depTime));
      if (isLastLeg) {
        tr.delaySec = delay;
        this.stats.totalDelaySec += delay;
        if (delay <= onTimeLimit) {
          this.stats.onTimeCount += 1;
          const smoothBonus = (!tr.wasHeldAtHome && !tr.wrongTrack) ? 60 : 0;
          const passBonus = wasPassingSmoothly ? 30 : 0;
          const gained = 120 + smoothBonus + passBonus;
          const penaltyReason = tr.wasHeldAtHome ? '途中停止あり' : '番線・方面誤りあり';
          const key = wasPassingSmoothly
            ? (smoothBonus > 0 ? 'ontime_pass_smooth' : (tr.wasHeldAtHome ? 'ontime_pass_held' : 'ontime_pass_wrong'))
            : (smoothBonus > 0 ? 'ontime_dep_smooth' : (tr.wasHeldAtHome ? 'ontime_dep_held' : 'ontime_dep_wrong'));
          const label = wasPassingSmoothly
            ? (smoothBonus > 0 ? `${tr.type}無停車通過` : `${tr.type}通過（${penaltyReason}）`)
            : (smoothBonus > 0 ? '定時発車（無停止）' : `定時発車（${penaltyReason}）`);
          this.recordScore(key, label, gained);
          this.emitLog('ok', `【${wasPassingSmoothly ? '定時通過' : '定時発車'}】${tr.id}が${leg.stationName}を出発（+${gained}点）。`);
        } else {
          const unit = clockScale === 1 ? 15 : 60;
          const lateUnits = Math.ceil((delay - onTimeLimit) / unit);
          const penalty = Math.min(100, lateUnits * 20);
          const gained = Math.max(0, 90 - penalty);
          this.recordScore('late_dep', '遅延発車', gained);
          this.emitLog('warn', `【遅延発車】${tr.id}が${leg.stationName}を${TIMETABLE.formatWait(delay)}遅れで出発（+${gained}点）。`);
        }
      } else {
        const gained = delay <= onTimeLimit ? 50 : 20;
        const destObj = STATION.TRACKS[activeDep.route.destTrack];
        if (activeDep.route.destTrack === 'HD1') {
          this.recordScore('shunt_move', '入換発車', gained);
          this.emitLog('ok', `【入換発車】${tr.id}が引上線（HD1）へ入換開始（+${gained}点）。`);
        } else if (destObj && destObj.isPlatform) {
          this.recordScore('depot_pullout', '出庫入換', gained);
          this.emitLog('ok', `【出庫入換】${tr.id}が${destObj.shortName}へ出庫開始（+${gained}点）。`);
        } else {
          this.recordScore('interstation_dep', '駅間発車', gained);
          this.emitLog('ok', `【駅間発車】${tr.id}が${leg.stationName}を出発し${destObj ? destObj.shortName : '駅間単線'}へ進入（+${gained}点）。`);
        }
      }

      if (wasPassingSmoothly) {
        tr.state = 'departing_throat';
        tr.currentTrack = tr.activeExitThroat;
        tr.viaTrack = tr.assignedTrack;
        tr.progress = 0;
      } else {
        tr.state = 'departing_track';
      }
    }

    updateTrainXY(tr) {
      if (!tr.currentTrack) return;
      const path = STATION.getTrackPath(tr.currentTrack, tr.dir, tr.viaTrack);
      const pt = STATION.samplePolyline(path, tr.progress);
      tr.x = pt.x;
      tr.y = pt.y;
    }

    getEvaluation() {
      const total = this.trains.length || 1;
      const onTimeRate = Math.round((this.stats.onTimeCount / total) * 100);
      const avgDelay = Math.round(this.stats.totalDelaySec / total);
      const score = this.stats.score;

      let rank = 'C';
      let title = '要改善';
      if (onTimeRate >= 95 && this.stats.homeStops === 0 && this.stats.wrongTracks === 0) {
        rank = 'S';
        title = '優秀運転取扱（パーフェクト）';
      } else if (onTimeRate >= 80 && this.stats.wrongTracks === 0) {
        rank = 'A';
        title = '優良運転取扱';
      } else if (onTimeRate >= 60) {
        rank = 'B';
        title = '良好運転取扱';
      } else if (onTimeRate >= 40) {
        rank = 'C';
        title = '要改善（遅延多発）';
      } else {
        rank = 'D';
        title = '再訓練推奨';
      }

      return {
        rank,
        title,
        score,
        totalTrains: this.trains.length,
        onTimeCount: this.stats.onTimeCount,
        onTimeRate,
        avgDelay,
        homeStops: this.stats.homeStops,
        wrongTracks: this.stats.wrongTracks,
        lockErrors: this.stats.lockErrors,
        breakdown: Object.values(this.scoreBreakdown)
      };
    }
  }

  return TrainSimulation;
})();
