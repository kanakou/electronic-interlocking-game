// Active Stage Facade (window.STATION) — delegates to window.STAGES[currentStageId]

window.STATION = (function () {
  let current = STAGES.stage1;

  function setStage(stageId) {
    current = STAGES[stageId] || STAGES.stage1;
    return current;
  }

  function getStage() {
    return current;
  }

  function getRoutesForSignal(signalId) {
    return Object.values(current.ROUTES).filter((r) => r.signal === signalId);
  }

  function findRoute(signalId, exitBtnId) {
    return Object.values(current.ROUTES).find(
      (r) => r.signal === signalId && r.exitBtn === exitBtnId
    ) || null;
  }

  function getDepartureSignalFor(trackId, dir) {
    return Object.values(current.SIGNALS).find(
      (s) => (s.kind === 'departure' || s.kind === 'shunt') && s.track === trackId && s.dir === dir
    ) || null;
  }

  function samplePolyline(points, t) {
    const clamped = Math.max(0, Math.min(1, t));
    let totalLen = 0;
    const segLens = [];
    for (let i = 0; i < points.length - 1; i++) {
      const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
      segLens.push(len);
      totalLen += len;
    }
    let target = clamped * totalLen;
    for (let i = 0; i < segLens.length; i++) {
      if (target <= segLens[i] || i === segLens.length - 1) {
        const localT = segLens[i] === 0 ? 0 : target / segLens[i];
        return {
          x: points[i][0] + (points[i + 1][0] - points[i][0]) * localT,
          y: points[i][1] + (points[i + 1][1] - points[i][1]) * localT
        };
      }
      target -= segLens[i];
    }
    return { x: points[0][0], y: points[0][1] };
  }

  return {
    setStage,
    getStage,
    get id() { return current.id; },
    get TRACKS() { return current.TRACKS; },
    get TURNOUTS() { return current.TURNOUTS; },
    get SIGNALS() { return current.SIGNALS; },
    get EXIT_BUTTONS() { return current.EXIT_BUTTONS; },
    get ROUTES() { return current.ROUTES; },
    getRoutesForSignal,
    findRoute,
    getDepartureSignalFor,
    samplePolyline,
    getTrackPath(trackId, dir, viaTrack) {
      return current.getTrackPath(trackId, dir, viaTrack);
    },
    branchMatches(targetBranch, segBranch) {
      return current.branchMatches(targetBranch, segBranch);
    }
  };
})();
