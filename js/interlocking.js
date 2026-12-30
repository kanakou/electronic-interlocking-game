// 2-Station CTC Electronic Interlocking Logic Engine (電子連動論理部)
// Supports 白樺駅 + 駅間単線閉そく(BT1) + 楓川駅

window.Interlocking = (function () {
  class InterlockingEngine {
    constructor() {
      this.turnoutMoveDuration = 0.75; // 転てつ器転換時間（シミュレーション秒）
      this.reset();
    }

    reset() {
      this.turnouts = {};
      this.turnoutMoving = {};
      Object.keys(STATION.TURNOUTS).forEach((id) => {
        this.turnouts[id] = 'N';
      });

      this.occupancy = {};
      this.occupancyDirs = {};
      Object.keys(STATION.TRACKS).forEach((tid) => {
        this.occupancy[tid] = [];
      });

      this.activeRoutes = {};
      this.signals = {};
      Object.keys(STATION.SIGNALS).forEach((id) => {
        this.signals[id] = 'R';
      });
    }

    isTrackOccupied(trackId) {
      return !!(this.occupancy[trackId] && this.occupancy[trackId].length > 0);
    }

    setOccupancy(occupancyMap, occupancyDirMap) {
      this.occupancyDirs = {};
      Object.keys(this.occupancy).forEach((tid) => {
        this.occupancy[tid] = occupancyMap[tid] ? [...occupancyMap[tid]] : [];
        if (this.occupancy[tid].length > 0 && occupancyDirMap && occupancyDirMap[tid]) {
          this.occupancyDirs[tid] = occupancyDirMap[tid];
        }
      });
      this.syncSignalAspects();
    }

    isTrackOccupiedByExiting(trackId, depDir) {
      if (!this.isTrackOccupied(trackId)) return false;
      if (this.occupancyDirs[trackId]) {
        return this.occupancyDirs[trackId] === depDir;
      }
      // If direction is unknown, treat exit-only outer tracks (no home route originating from them) as exiting occupancy
      const hasHomeFrom = Object.values(STATION.ROUTES).some(
        (r) => r.kind === 'home' && r.fromTrack === trackId
      );
      return !hasHomeFrom;
    }

    getActiveRouteForSignal(signalId) {
      return Object.values(this.activeRoutes).find((ar) => ar.route.signal === signalId) || null;
    }

    // Current direction locked on BT1 ('R' | 'L' | null)
    getBlockDirection(trains) {
      for (const ar of Object.values(this.activeRoutes)) {
        if (ar.route.destTrack === 'BT1') return ar.route.dir;
      }
      if (trains && this.isTrackOccupied('BT1')) {
        const tr = trains.find((t) => this.occupancy.BT1.includes(t.id));
        if (tr) return tr.dir;
      }
      return null;
    }

    checkRoute(routeId, options) {
      const route = STATION.ROUTES[routeId];
      if (!route) return { ok: false, reason: '指定された進路が存在しません。' };
      const opts = options || {};
      const destObj = STATION.TRACKS[route.destTrack];
      if (opts.callingOn) {
        if (route.kind !== 'home' || !destObj || destObj.isThroat || destObj.isApproach || destObj.isBlock) {
          return {
            ok: false,
            reason: `【誘導不可】誘導信号は着発線への進入進路のみ構成できます（${route.name}は対象外）。`,
            conflictTrack: route.destTrack
          };
        }
      }
      const allowOccDest = (opts.callingOn && (!opts.allowOccupiedDest || opts.allowOccupiedDest === route.destTrack))
        ? route.destTrack
        : null;

      // 1. Same signal already active
      const existingSameSig = this.getActiveRouteForSignal(route.signal);
      if (existingSameSig) {
        return {
          ok: false,
          reason: `【進路重複】${route.signal}は既に「${existingSameSig.route.name}」で開通中です。変更する場合は進路取消を行ってください。`,
          conflictRoute: existingSameSig.route.id
        };
      }

      // 2. Check conflicting active routes
      for (const active of Object.values(this.activeRoutes)) {
        const other = active.route;

        // Shared throat track (checks all throat tracks in lockedTracks for crossover routes!)
        const sharedThroat = route.lockedTracks.find(
          (tid) => STATION.TRACKS[tid] && STATION.TRACKS[tid].isThroat && other.lockedTracks.includes(tid)
        );
        if (sharedThroat) {
          const throatName = STATION.TRACKS[sharedThroat].name;
          return {
            ok: false,
            reason: `【競合進路鎖錠】${throatName}が他の開通進路（${other.name}）により鎖錠中のため、${route.name}は構成できません。`,
            conflictTrack: sharedThroat,
            conflictRoute: other.id
          };
        }

        // Opposing home routes into the same station track (1T/2T/3T/K1T/K2T)
        if (route.kind === 'home' && other.kind === 'home' && route.destTrack === other.destTrack) {
          const destName = STATION.TRACKS[route.destTrack].name;
          return {
            ok: false,
            reason: `【対向進路鎖錠】${destName}へは既に対向の場内進路（${other.name}）が開通中のため構成できません。`,
            conflictTrack: route.destTrack,
            conflictRoute: other.id
          };
        }

        // Opposing departures into the same single-track block (BT1)
        if (route.kind === 'departure' && other.kind === 'departure' && route.destTrack === other.destTrack) {
          return {
            ok: false,
            reason: `【駅間単線閉そく鎖錠】${STATION.TRACKS[route.destTrack].name}は既に「${other.name}」により閉そく確保中のため、${route.name}は構成できません。`,
            conflictTrack: route.destTrack,
            conflictRoute: other.id
          };
        }

        // Explicit flat-crossing (平面交差・シーサース) route conflict check (symmetric)
        if ((route.conflictRoutes && route.conflictRoutes.includes(other.id)) ||
            (other.conflictRoutes && other.conflictRoutes.includes(route.id))) {
          return {
            ok: false,
            reason: `【平面交差鎖錠】開通中の進路（${other.name}）と平面交差で支障するため、${route.name}は構成できません。`,
            conflictTrack: other.throatTrack,
            conflictRoute: other.id
          };
        }

        // Opposing home vs departure on the same station track (e.g. 1R->2T vs 7L/4L out of 2T)
        // Note: Same-direction home into 1T + departure out of 1T IS allowed for smooth through-routing!
        if (route.kind === 'departure' && other.kind === 'home' && route.fromTrack === other.destTrack && route.dir !== other.dir) {
          return {
            ok: false,
            reason: `【対向進路鎖錠】${STATION.TRACKS[route.fromTrack].name}へ対向の場内進路（${other.name}）が開通中のため、${route.name}は構成できません。`,
            conflictTrack: route.fromTrack,
            conflictRoute: other.id
          };
        }
        if (route.kind === 'home' && other.kind === 'departure' && route.destTrack === other.fromTrack && route.dir !== other.dir) {
          return {
            ok: false,
            reason: `【対向進路鎖錠】${STATION.TRACKS[route.destTrack].name}から対向の出発進路（${other.name}）が開通中のため、${route.name}は構成できません。`,
            conflictTrack: route.destTrack,
            conflictRoute: other.id
          };
        }

        // Departure vs opposing-direction home on the same single-track block (AT1 / BT1 / AT2)
        // Note: Same-direction departure into BT1 + home from BT1 IS allowed for smooth through-routing!
        if (route.kind === 'departure' && other.kind === 'home' && route.destTrack === other.fromTrack && route.dir !== other.dir) {
          return {
            ok: false,
            reason: `【単線閉そく鎖錠】対向の場内進路（${other.name}）が開通中のため、${route.name}は構成できません。`,
            conflictTrack: route.destTrack,
            conflictRoute: other.id
          };
        }
        if (route.kind === 'home' && other.kind === 'departure' && route.fromTrack === other.destTrack && route.dir !== other.dir) {
          return {
            ok: false,
            reason: `【単線閉そく鎖錠】対向の出発進路（${other.name}）が開通中のため、${route.name}は構成できません。`,
            conflictTrack: route.fromTrack,
            conflictRoute: other.id
          };
        }

        // Calling-on entry into an occupied track cannot coexist with any departure route from that track
        if (opts.callingOn && other.kind === 'departure' && other.fromTrack === route.destTrack) {
          return {
            ok: false,
            reason: `【誘導競合鎖錠】${STATION.TRACKS[route.destTrack].name}から出発進路（${other.name}）が開通中のため、誘導進路（${route.name}）は構成できません。`,
            conflictTrack: route.destTrack,
            conflictRoute: other.id
          };
        }
        if (active.isCallingOn && route.kind === 'departure' && route.fromTrack === other.destTrack) {
          return {
            ok: false,
            reason: `【誘導競合鎖錠】${STATION.TRACKS[route.fromTrack].name}へ誘導進路（${other.name}）が開通中のため、出発進路（${route.name}）は構成できません。`,
            conflictTrack: route.fromTrack,
            conflictRoute: other.id
          };
        }
      }

      // 3. Reject opposing home route while an exiting train still occupies the outer AT/BT block
      if (route.kind === 'home' && this.isTrackOccupied(route.fromTrack) &&
          this.occupancyDirs[route.fromTrack] && this.occupancyDirs[route.fromTrack] !== route.dir) {
        return {
          ok: false,
          reason: `【閉そく方向鎖錠】${STATION.TRACKS[route.fromTrack].name}を進出中の列車が在線中のため、${route.name}は構成できません。`,
          conflictTrack: route.fromTrack
        };
      }

      // 4. Check track occupancy on lockedTracks (calling-on mode allows ONLY the designated coupling destination track)
      for (const tid of route.lockedTracks) {
        if (allowOccDest && tid === allowOccDest) continue;
        if (this.isTrackOccupied(tid)) {
          const tObj = STATION.TRACKS[tid];
          const tName = tObj.name;
          if (tObj.isApproach || tObj.isBlock) {
            return {
              ok: false,
              reason: `【閉そく在線鎖錠】${tName}に列車が在線中のため、${route.name}の出発進路は構成できません。`,
              conflictTrack: tid
            };
          }
          if (STATION.TRACKS[tid].isThroat) {
            return {
              ok: false,
              reason: `【転てつ器在線鎖錠】${tName}に列車が在線中のため、転てつ器を転換できず${route.name}は構成できません。`,
              conflictTrack: tid
            };
          }
          return {
            ok: false,
            reason: `【軌道在線鎖錠】${tName}に列車が在線中のため、${route.name}は構成できません。`,
            conflictTrack: tid
          };
        }
      }

      return { ok: true };
    }

    isTurnoutMoving(turnoutId) {
      return !!(this.turnoutMoving[turnoutId] && this.turnoutMoving[turnoutId].remaining > 0);
    }

    getTurnoutMovingState(turnoutId) {
      return this.turnoutMoving[turnoutId] || null;
    }

    isRouteReady(routeId) {
      const route = STATION.ROUTES[routeId];
      if (!route) return false;
      return !Object.keys(route.turnouts || {}).some((toId) => this.isTurnoutMoving(toId));
    }

    startTurnoutMove(toId, nextPos) {
      const prevPos = this.turnouts[toId] || 'N';
      if (prevPos === nextPos) return false;
      this.turnouts[toId] = nextPos;
      this.turnoutMoving[toId] = {
        from: prevPos,
        to: nextPos,
        remaining: this.turnoutMoveDuration
      };
      return true;
    }

    tickTurnouts(dtPlay) {
      if (!dtPlay || dtPlay <= 0) {
        return { completedTurnouts: [], clearedRoutes: [] };
      }

      const unreadyBefore = new Set();
      Object.entries(this.activeRoutes).forEach(([routeId, ar]) => {
        if (ar.signalCleared && !this.isRouteReady(routeId)) {
          unreadyBefore.add(routeId);
        }
      });

      const completedTurnouts = [];
      Object.entries(this.turnoutMoving).forEach(([toId, st]) => {
        st.remaining -= dtPlay;
        if (st.remaining <= 0) {
          delete this.turnoutMoving[toId];
          completedTurnouts.push(toId);
        }
      });

      const clearedRoutes = [];
      if (completedTurnouts.length > 0) {
        this.syncSignalAspects();
        unreadyBefore.forEach((routeId) => {
          const ar = this.activeRoutes[routeId];
          if (ar && ar.signalCleared && this.isRouteReady(routeId)) {
            clearedRoutes.push(ar.route);
          }
        });
      }

      return { completedTurnouts, clearedRoutes };
    }

    syncSignalAspects() {
      Object.keys(STATION.SIGNALS).forEach((sigId) => {
        const active = this.getActiveRouteForSignal(sigId);
        if (!active || !active.signalCleared || !this.isRouteReady(active.route.id)) {
          this.signals[sigId] = 'R';
          return;
        }
        const route = active.route;
        const hasLockedOcc = route.lockedTracks.some((tid) => {
          if (active.isCallingOn && tid === route.destTrack) return false;
          return this.isTrackOccupied(tid);
        });
        const hasOpposingExit = route.kind === 'home' &&
          this.isTrackOccupied(route.fromTrack) &&
          this.occupancyDirs[route.fromTrack] &&
          this.occupancyDirs[route.fromTrack] !== route.dir;
        if (hasLockedOcc || hasOpposingExit) {
          this.signals[sigId] = 'R';
          return;
        }
        const sig = STATION.SIGNALS[sigId];
        // Calling-on signal (誘導信号現示) -> 'C'
        if (active.isCallingOn) {
          this.signals[sigId] = 'C';
          return;
        }
        // Shunting signal or shunting route -> White proceed ('W')
        if ((sig && sig.kind === 'shunt') || route.isShunt) {
          this.signals[sigId] = 'W';
          return;
        }
        if (route.kind === 'home') {
          const depSig = STATION.getDepartureSignalFor(route.destTrack, route.dir);
          const depActive = depSig ? this.getActiveRouteForSignal(depSig.id) : null;
          const depCleared = !!(depActive && depActive.signalCleared && this.isRouteReady(depActive.route.id));
          // Home signal shows Yellow ('Y') ONLY when the ahead departure signal is Red; Green ('G') once cleared
          this.signals[sigId] = depCleared ? 'G' : 'Y';
          return;
        }
        // Departure signal -> Green ('G')
        this.signals[sigId] = 'G';
      });
    }

    setRoute(routeId, options) {
      const check = this.checkRoute(routeId, options);
      if (!check.ok) return check;
      const opts = options || {};

      const route = STATION.ROUTES[routeId];
      const movedTurnouts = [];
      Object.entries(route.turnouts).forEach(([toId, pos]) => {
        if (this.startTurnoutMove(toId, pos)) {
          movedTurnouts.push(toId);
        }
      });
      const pendingTurnouts = Object.keys(route.turnouts || {}).filter((toId) => this.isTurnoutMoving(toId));

      this.activeRoutes[routeId] = {
        route,
        signalCleared: true,
        trainEnteredThroat: false,
        approachLockRemaining: 0,
        isCallingOn: !!opts.callingOn
      };
      this.syncSignalAspects();

      return { ok: true, route, aspect: this.signals[route.signal], movedTurnouts, pendingTurnouts };
    }

    cancelRouteBySignal(signalId) {
      const active = this.getActiveRouteForSignal(signalId);
      if (!active) {
        return { ok: false, reason: `${signalId}には現在開通中の進路がありません。` };
      }
      if (active.approachLockRemaining > 0) {
        return {
          ok: false,
          reason: `【接近鎖錠 時素動作中】${active.route.name}は接近鎖錠中です（解錠まであと ${Math.ceil(active.approachLockRemaining)}秒）。`,
          conflictTrack: active.route.throatTrack
        };
      }
      if (this.isTrackOccupied(active.route.throatTrack) || active.trainEnteredThroat) {
        return {
          ok: false,
          reason: `【接近・在線鎖錠】列車が既に${STATION.TRACKS[active.route.throatTrack].name}へ進入中のため、${active.route.name}は取り消せません。`,
          conflictTrack: active.route.throatTrack
        };
      }

      // Approach Locking (接近鎖錠・時素解錠): if a train is occupying the approach track of a home route,
      // immediately drop signal to Red but hold route lock for timer!
      const isApproaching = active.route.kind === 'home' && this.isTrackOccupied(active.route.fromTrack);
      if (isApproaching) {
        const sig = STATION.SIGNALS[signalId];
        const duration = ((sig && sig.kind === 'shunt') || active.route.isShunt) ? 5 : 10;
        active.signalCleared = false;
        active.approachLockRemaining = duration;
        this.syncSignalAspects();
        return { ok: true, pendingUnlock: true, duration, route: active.route };
      }

      delete this.activeRoutes[active.route.id];
      this.syncSignalAspects();
      return { ok: true, pendingUnlock: false, route: active.route };
    }

    tickApproachLocks(dtPlay) {
      if (!dtPlay || dtPlay <= 0) return [];
      const unlocked = [];
      Object.entries(this.activeRoutes).forEach(([routeId, active]) => {
        if (active.approachLockRemaining > 0) {
          active.approachLockRemaining -= dtPlay;
          if (active.approachLockRemaining <= 0) {
            active.approachLockRemaining = 0;
            delete this.activeRoutes[routeId];
            unlocked.push(active.route);
          }
        }
      });
      if (unlocked.length > 0) {
        this.syncSignalAspects();
      }
      return unlocked;
    }

    onTrainPassSignal(routeId) {
      const active = this.activeRoutes[routeId];
      if (!active) return;
      active.signalCleared = false;
      active.trainEnteredThroat = true;
      this.syncSignalAspects();
    }

    releaseRoute(routeId) {
      const active = this.activeRoutes[routeId];
      if (!active) return null;
      delete this.activeRoutes[active.route.id];
      this.syncSignalAspects();
      return active.route;
    }

    toggleTurnoutManual(turnoutId) {
      const to = STATION.TURNOUTS[turnoutId];
      if (!to) return { ok: false, reason: '指定された転てつ器が存在しません。' };

      if (this.isTrackOccupied(to.track)) {
        const tName = STATION.TRACKS[to.track].name;
        return {
          ok: false,
          reason: `【転てつ器在線鎖錠】${tName}に列車が在線中のため、${to.name}は単独転換できません。`,
          conflictTrack: to.track
        };
      }

      for (const active of Object.values(this.activeRoutes)) {
        if (active.route.throatTrack === to.track || (active.route.lockedTracks && active.route.lockedTracks.includes(to.track))) {
          return {
            ok: false,
            reason: `【転てつ器進路鎖錠】開通中の進路（${active.route.name}）により鎖錠中のため、${to.name}は単独転換できません。`,
            conflictTrack: to.track
          };
        }
      }

      // Lock turnouts on the feeding throat while an exiting train occupies the outer AT approach/exit block
      for (const r of Object.values(STATION.ROUTES)) {
        if (r.kind === 'departure' && r.throatTrack === to.track &&
            STATION.TRACKS[r.destTrack] && STATION.TRACKS[r.destTrack].isApproach &&
            this.isTrackOccupiedByExiting(r.destTrack, r.dir)) {
          return {
            ok: false,
            reason: `【進出在線鎖錠】${STATION.TRACKS[r.destTrack].name}に列車が進出在線中のため、${to.name}は単独転換できません。`,
            conflictTrack: r.destTrack
          };
        }
      }

      const nextPos = this.turnouts[turnoutId] === 'N' ? 'R' : 'N';
      this.startTurnoutMove(turnoutId, nextPos);
      return { ok: true, turnout: to, pos: nextPos, moving: true };
    }

    isApproachLockedForDeparture(approachTrackId) {
      return Object.values(this.activeRoutes).some(
        (ar) => ar.route.kind === 'departure' && ar.route.destTrack === approachTrackId
      );
    }
  }

  return InterlockingEngine;
})();
