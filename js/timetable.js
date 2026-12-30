// Realistic Japanese Railway Timetables (1-Hour Shift Scale: 15x Timetable Clock)
// 1 real second (at 1x) = 15 timetable seconds -> 1-hour shift plays in ~4 real minutes!
// Features authentic asymmetric crossing dwell times (先着長め・後着短め) & realistic single-track headways.

window.TIMETABLE = (function () {
  const CLOCK_SCALE = 15; // 15 timetable seconds per 1 play-second

  function formatClock(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(sec / 3600) % 24;
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  }

  function formatHHMM(totalSeconds) {
    const sec = Math.max(0, Math.round(totalSeconds / 60) * 60);
    const h = Math.floor(sec / 3600) % 24;
    const m = Math.floor((sec % 3600) / 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function formatWait(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    if (s >= 60) {
      const m = Math.floor(s / 60);
      const r = s % 60;
      return r > 0 ? `${m}分${r}秒` : `${m}分`;
    }
    return `${s}秒`;
  }

  function speedFor(type) {
    return type === '特急' ? 1.35 : type === '高速貨物' ? 1.22 : type === '快速' ? 1.15 : type === '単機' ? 1.05 : type === '貨物' ? 0.85 : 1.0;
  }

  // Helper: minutes offset -> seconds
  const min = (m) => Math.round(m * 60);

  // ===== Stage 1 Builder (Single Station: 白樺駅, 1-Hour Realistic Single-Track) =====
  // Play-time to arrive from spawn: ~(10.5 + 5.2 + 3.3) / spd * 15s ≈ 285 / spd timetable sec (~4.7m)
  function makeStage1Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + min(cfg.spawnMin);
    const isPass = !!cfg.isPass;
    const tb = cfg.turnback || null;
    const dwell = isPass ? 0 : min(cfg.dwellMin ?? (tb ? 6 : 2));
    const arrTime = spawnTime + Math.round(285 / spd);
    const depTime = isPass ? arrTime + Math.round(60 / spd) : arrTime + dwell;

    const exitDir = tb ? tb.nextDir : cfg.dir;
    const exitThroat = exitDir === 'R' ? '12T' : '11T';
    const nextBlock = exitDir === 'R' ? 'AT2' : 'AT1';
    const defaultHint = tb
      ? `1・2番折返(→${tb.nextId})`
      : (cfg.type === '貨物' ? '貨物側線' : (isPass ? '1番通過' : '1・2番線'));

    return {
      id: cfg.id,
      originId: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: cfg.dir,
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || defaultHint,
      col4Text: isPass ? '通過' : formatHHMM(arrTime),
      col5Text: tb ? `折返 ${formatHHMM(depTime)}` : formatHHMM(depTime),
      legs: [{
        station: 'shirakaba',
        stationName: '白樺',
        dir: cfg.dir,
        approachTrack: isDown ? 'AT1' : 'AT2',
        homeSignal: isDown ? '1R' : '2L',
        enterThroat: isDown ? '11T' : '12T',
        exitThroat,
        nextBlock,
        expectedNextBlock: nextBlock,
        arrTime,
        depTime,
        effectiveDepTime: depTime,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 60), // minimum 1 timetable min (4 real sec)
        isPass,
        trackRule: cfg.trackRule || (cfg.type === '貨物' ? 'freight' : 'platform'),
        turnback: tb ? {
          nextId: tb.nextId,
          nextType: tb.nextType || cfg.type,
          nextTypeClass: tb.nextTypeClass || cfg.typeClass,
          nextDir: tb.nextDir,
          minTurnbackSec: min(tb.minTurnbackMin ?? 3),
          requiredTrack: tb.requiredTrack || null,
          fallbackDir: cfg.dir,
          fallbackNextBlock: isDown ? 'AT2' : 'AT1'
        } : null
      }]
    };
  }

  // ===== Stage 2 Builder (2-Station CTC: 白樺 ⇔ BT1 ⇔ 楓川, 1-Hour Realistic Single-Track) =====
  // Play-time between Station 1 dep & Station 2 arr: ~(4.2 + 5.0 + 12.5 + 5.2 + 3.3) / spd * 15s ≈ 450 / spd (~7.5m)
  function makeStage2Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + min(cfg.spawnMin);
    const leg0Pass = !!cfg.leg0Pass;
    const leg1Pass = !!cfg.leg1Pass;
    const leg0Dwell = leg0Pass ? 0 : min(cfg.leg0DwellMin ?? 2);
    const leg1Dwell = leg1Pass ? 0 : min(cfg.leg1DwellMin ?? 2);

    const leg0Arr = spawnTime + Math.round(285 / spd);
    const leg0Dep = leg0Pass ? leg0Arr + Math.round(60 / spd) : leg0Arr + leg0Dwell;
    const leg1Arr = leg0Dep + Math.round(450 / spd);
    const leg1Dep = leg1Pass ? leg1Arr + Math.round(60 / spd) : leg1Arr + leg1Dwell;

    const shiraDep = isDown ? leg0Dep : leg1Dep;
    const kaedeDep = isDown ? leg1Dep : leg0Dep;
    const shiraPass = isDown ? leg0Pass : leg1Pass;
    const kaedePass = isDown ? leg1Pass : leg0Pass;

    return {
      id: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: cfg.dir,
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || (cfg.type === '貨物' ? '白樺:側線待避' : (leg0Pass && leg1Pass ? '両駅通過' : '1・2番線')),
      col4Text: shiraPass ? `通過 ${formatHHMM(shiraDep)}` : formatHHMM(shiraDep),
      col5Text: kaedePass ? `通過 ${formatHHMM(kaedeDep)}` : formatHHMM(kaedeDep),
      legs: isDown
        ? [
            {
              station: 'shirakaba', stationName: '白樺',
              approachTrack: 'AT1', homeSignal: '1R', enterThroat: '11T', exitThroat: '12T', nextBlock: 'BT1',
              arrTime: leg0Arr, depTime: leg0Dep, dwell: leg0Dwell, minDwell: leg0Pass ? 0 : Math.min(leg0Dwell, 60),
              isPass: leg0Pass, trackRule: cfg.shirakabaRule || (cfg.type === '貨物' ? 'freight' : 'platform')
            },
            {
              station: 'kaedegawa', stationName: '楓川',
              approachTrack: 'BT1', homeSignal: '21R', enterThroat: '21T', exitThroat: '22T', nextBlock: 'AT2',
              arrTime: leg1Arr, depTime: leg1Dep, dwell: leg1Dwell, minDwell: leg1Pass ? 0 : Math.min(leg1Dwell, 60),
              isPass: leg1Pass, trackRule: 'platform'
            }
          ]
        : [
            {
              station: 'kaedegawa', stationName: '楓川',
              approachTrack: 'AT2', homeSignal: '22L', enterThroat: '22T', exitThroat: '21T', nextBlock: 'BT1',
              arrTime: leg0Arr, depTime: leg0Dep, dwell: leg0Dwell, minDwell: leg0Pass ? 0 : Math.min(leg0Dwell, 60),
              isPass: leg0Pass, trackRule: 'platform'
            },
            {
              station: 'shirakaba', stationName: '白樺',
              approachTrack: 'BT1', homeSignal: '2L', enterThroat: '12T', exitThroat: '11T', nextBlock: 'AT1',
              arrTime: leg1Arr, depTime: leg1Dep, dwell: leg1Dwell, minDwell: leg1Pass ? 0 : Math.min(leg1Dwell, 60),
              isPass: leg1Pass, trackRule: cfg.shirakabaRule || (cfg.type === '貨物' ? 'freight' : 'platform')
            }
          ]
    };
  }

  // ===== Stage 3 Builder (Double-Track Terminal: 桜町ターミナル, 1-Hour High-Density + Turnback) =====
  function makeStage3Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + min(cfg.spawnMin);
    const isPass = !!cfg.isPass;
    const tb = cfg.turnback || null;
    const dwell = isPass ? 0 : min(cfg.dwellMin ?? (tb ? 5 : 2));
    const arrTime = spawnTime + Math.round(285 / spd);
    const depTime = isPass ? arrTime + Math.round(60 / spd) : arrTime + dwell;

    const defaultHint = tb
      ? `2番折返 → ${tb.nextId} (${tb.nextDir === 'L' ? '西上り' : '東下り'})`
      : cfg.type === '貨物'
        ? '貨物側線(5番)'
        : isDown
          ? (isPass ? '1番通過' : (cfg.preferWait ? '2番待避' : '1・2番線'))
          : (isPass ? '4番通過' : (cfg.preferWait ? '3番待避' : '3・4番線'));

    const exitDir = tb ? tb.nextDir : cfg.dir;
    const exitThroat = exitDir === 'R' ? '12T' : '13T';
    const nextBlock = exitDir === 'R' ? 'AT2D' : 'AT1U';

    return {
      id: cfg.id,
      originId: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: cfg.dir,
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || defaultHint,
      col4Text: isPass ? '通過' : formatHHMM(arrTime),
      col5Text: tb ? `折返 ${formatHHMM(depTime)}` : formatHHMM(depTime),
      legs: [{
        station: 'sakura',
        stationName: '桜町',
        dir: cfg.dir,
        approachTrack: isDown ? 'AT1D' : 'AT2U',
        homeSignal: isDown ? '1R' : '2L',
        enterThroat: isDown ? '11T' : '14T',
        exitThroat,
        nextBlock,
        expectedNextBlock: nextBlock,
        arrTime,
        depTime,
        effectiveDepTime: depTime,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 60),
        isPass,
        trackRule: cfg.trackRule || (tb ? 'turnback2' : (cfg.type === '貨物' ? 'freight5' : 'platform')),
        turnback: tb ? {
          nextId: tb.nextId,
          nextType: tb.nextType || cfg.type,
          nextTypeClass: tb.nextTypeClass || cfg.typeClass,
          nextDir: tb.nextDir,
          minTurnbackSec: min(tb.minTurnbackMin ?? 3),
          requiredTrack: tb.requiredTrack || '2T',
          fallbackDir: cfg.dir,
          fallbackNextBlock: isDown ? 'AT2D' : 'AT1U'
        } : null
      }]
    };
  }

  // ===== Stage 4 Builder (Real-Time 1:1 Complex Junction: 中央ジャンクション) =====
  // clockScale = 1 (1 real second = 1 clock second!)
  // routeType: 'down_main' | 'down_branch' | 'up_main' | 'up_branch'
  function makeStage4Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const rt = cfg.routeType;
    const isDown = rt === 'down_main' || rt === 'down_branch';
    const isBranch = rt === 'down_branch' || rt === 'up_branch';
    const spawnTime = startSec + cfg.spawnSec;
    const isPass = !!cfg.isPass;
    const tb = cfg.turnback || null;
    const dwell = isPass ? 0 : (cfg.dwellSec ?? (tb ? 26 : 22));
    const arrTime = spawnTime + Math.round(19 / spd);
    const depTime = isPass ? arrTime + Math.round(5 / spd) : arrTime + dwell;

    const fallbackNextBlock =
      rt === 'down_main' ? 'AT2D' :
      rt === 'down_branch' ? 'AT3B' : 'AT1U';
    const expectedNextBlock = tb ? (tb.nextBlock || 'AT3B') : fallbackNextBlock;
    const exitThroat = tb
      ? (tb.exitThroat || '15T')
      : (rt === 'down_main' ? '12T' : (rt === 'down_branch' ? '15T' : '13T'));

    const defaultHint = tb
      ? `3番折返(→${tb.nextId} 支線発▶)`
      : cfg.type === '貨物' ? '貨物側線(6番)' :
      rt === 'down_branch' ? '2・3番 → 支線発▶' :
      rt === 'up_branch' ? '支線入 → 3・4番' :
      rt === 'down_main' ? (isPass ? '1番通過 → 東本線' : (cfg.preferWait ? '2番待避 → 東本線' : '1・2番 → 東本線')) :
      (isPass ? '5番通過 → 西本線' : (cfg.preferWait ? '4番待避 → 西本線' : '4・5番 → 西本線'));

    return {
      id: cfg.id,
      originId: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: isDown ? 'R' : 'L',
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || defaultHint,
      col4Text: isPass ? '通過' : formatClock(arrTime),
      col5Text: tb ? `折返 ${formatClock(depTime)}` : formatClock(depTime),
      legs: [{
        station: 'chuo',
        stationName: '中央JCT',
        dir: isDown ? 'R' : 'L',
        approachTrack: isDown ? 'AT1D' : (isBranch ? 'AT3B' : 'AT2U'),
        homeSignal: isDown ? '1R' : (isBranch ? '12L' : '2L'),
        enterThroat: isDown ? '11T' : (isBranch ? '15T' : '14T'),
        exitThroat,
        nextBlock: expectedNextBlock,
        expectedNextBlock,
        arrTime,
        depTime,
        effectiveDepTime: depTime,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 12),
        isPass,
        trackRule: cfg.trackRule || (tb ? 'turnback3' : (cfg.type === '貨物' ? 'freight6' : 'platform')),
        coupleWait: cfg.coupleWait || null,
        coupleJoin: cfg.coupleJoin || null,
        turnback: tb ? {
          nextId: tb.nextId,
          nextType: tb.nextType || cfg.type,
          nextTypeClass: tb.nextTypeClass || cfg.typeClass,
          nextDir: tb.nextDir,
          minTurnbackSec: tb.minTurnbackSec ?? 14,
          requiredTrack: tb.requiredTrack || '3T',
          fallbackDir: isDown ? 'R' : 'L',
          fallbackNextBlock
        } : null
      }]
    };
  }

  // ===== Stage 5 Builder (Real-Time 1:1 Shunting Yard Station: 新川操車場駅) =====
  // mode: 'main_down' | 'main_up' | 'pullout_depot' | 'pullout_freight' | 'putaway_depot' | 'putaway_freight'
  function makeStage5Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const mode = cfg.mode;

    // 1. 出庫入換 (留置1番 ST1 or 貨物仕訳線 FT1 → 引上線 HD1 で折返 → 2/3番線 → 西上り発車！)
    if (mode === 'pullout_depot' || mode === 'pullout_freight') {
      const startTrack = mode === 'pullout_freight' ? 'FT1' : 'ST1';
      const pulloutTime = startSec + cfg.spawnSec;
      const depMainTime = pulloutTime + 46;
      return {
        id: cfg.id,
        type: cfg.type,
        typeClass: cfg.typeClass,
        dir: 'R',
        spawnTime: startSec,
        speedMult: spd,
        trackHint: mode === 'pullout_freight'
          ? '貨物庫→引上→2/3番→西発'
          : '留置1→引上→2/3番→西発',
        col4Text: `出庫 ${formatClock(pulloutTime)}`,
        col5Text: `始発 ${formatClock(depMainTime)}`,
        legs: [
          {
            station: 'shinkawa', stationName: '新川',
            dir: 'R', startParked: true, startTrack,
            approachTrack: startTrack, homeSignal: null, enterThroat: '15T', exitThroat: '15T', nextBlock: 'HD1',
            expectedNextBlock: 'HD1',
            arrTime: startSec, depTime: pulloutTime, dwell: cfg.spawnSec, minDwell: Math.max(2, cfg.spawnSec - 2),
            isPass: false, trackRule: 'platform'
          },
          {
            station: 'shinkawa', stationName: '新川',
            dir: 'R', isShuntReverse: true, reverseToDir: 'L',
            approachTrack: 'HD1', homeSignal: '14L', enterThroat: '15T', exitThroat: '13T', nextBlock: 'AT1U',
            expectedNextBlock: 'AT1U',
            arrTime: pulloutTime + 22, depTime: depMainTime, dwell: 16, minDwell: 10,
            isPass: false, trackRule: 'platform',
            coupleJoin: cfg.coupleJoin || null
          }
        ]
      };
    }

    // 2. 入庫入換 (西本線から到着 → 2/3番線で降車 → 引上線 HD1 で折返 → 留置1番 ST1 / 貨物仕訳線 FT1 入庫完了！)
    if (mode === 'putaway_depot' || mode === 'putaway_freight') {
      const isFreight = mode === 'putaway_freight';
      const spawnTime = startSec + cfg.spawnSec;
      const arrTime = spawnTime + Math.round(19 / spd);
      const shuntDepTime = arrTime + (cfg.dwellSec ?? 16);
      return {
        id: cfg.id,
        type: cfg.type,
        typeClass: cfg.typeClass,
        dir: 'R',
        spawnTime,
        speedMult: spd,
        trackHint: cfg.trackHint || (isFreight ? '2/3番→引上→貨物庫入庫' : '2/3番→引上→留置1入庫'),
        col4Text: formatClock(arrTime),
        col5Text: `入換 ${formatClock(shuntDepTime)}`,
        legs: [
          {
            station: 'shinkawa', stationName: '新川',
            dir: 'R',
            approachTrack: 'AT1D', homeSignal: '1R', enterThroat: '11T', exitThroat: '15T', nextBlock: 'HD1',
            expectedNextBlock: 'HD1',
            arrTime, depTime: shuntDepTime, dwell: cfg.dwellSec ?? 16, minDwell: 10,
            isPass: false, trackRule: 'platform',
            coupleWait: cfg.coupleWait || null
          },
          {
            station: 'shinkawa', stationName: '新川',
            dir: 'R', isShuntReverse: true, reverseToDir: 'L', terminateInTrack: true,
            approachTrack: 'HD1', homeSignal: '14L', enterThroat: '15T', exitThroat: '15T', nextBlock: isFreight ? 'FT1' : 'ST1',
            arrTime: shuntDepTime + 20, depTime: shuntDepTime + 30, dwell: 0, minDwell: 0,
            isPass: false, trackRule: isFreight ? 'yard_freight' : 'yard_depot'
          }
        ]
      };
    }

    // 3. 本線列車 (main_down / main_up)
    const isDown = mode === 'main_down';
    const spawnTime = startSec + cfg.spawnSec;
    const isPass = !!cfg.isPass;
    const dwell = isPass ? 0 : (cfg.dwellSec ?? 18);
    const arrTime = spawnTime + Math.round(19 / spd);
    const depTime = isPass ? arrTime + Math.round(5 / spd) : arrTime + dwell;

    return {
      id: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: isDown ? 'R' : 'L',
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || (isDown ? (isPass ? '1番通過 → 東本線' : '1・2番 → 東本線') : (isPass ? '4番通過 → 西本線' : '3・4番 → 西本線')),
      col4Text: isPass ? '通過' : formatClock(arrTime),
      col5Text: formatClock(depTime),
      legs: [{
        station: 'shinkawa', stationName: '新川',
        dir: isDown ? 'R' : 'L',
        approachTrack: isDown ? 'AT1D' : 'AT2U',
        homeSignal: isDown ? '1R' : '2L',
        enterThroat: isDown ? '11T' : '14T',
        exitThroat: isDown ? '12T' : '13T',
        nextBlock: isDown ? 'AT2D' : 'AT1U',
        expectedNextBlock: isDown ? 'AT2D' : 'AT1U',
        arrTime, depTime, dwell, minDwell: isPass ? 0 : Math.min(dwell, 10),
        isPass, trackRule: 'platform'
      }]
    };
  }

  // ===== Stage 6 Builder (Relaxed 3-Station Scenic Single-Track CTC with Depot Shunting) =====
  // clockScale = 10 (1 real sec = 10 timetable sec -> super cozy pace!)
  // options: startFromDepot ('ST1' | 'KT3'), endInDepot ('ST1' | 'KT3'), freightWaitAtShirakaba, isPassAll
  function makeStage6Train(startSec, cfg) {
    const spd = (cfg.type === '特急' ? 1.2 : cfg.type === '高速貨物' ? 1.1 : cfg.type === '貨物' ? 0.78 : 0.85);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + min(cfg.spawnMin);
    const isPassAll = !!cfg.isPassAll;
    const legs = [];

    // Helper for station legs in order of travel
    const stNames = isDown ? ['桜町', '白樺', '楓川'] : ['楓川', '白樺', '桜町'];
    let tCursor = spawnTime;

    // Optional depot pull-out leg (桜町車庫 ST1 -> 桜2番 S2T, or 楓川留置 KT3 -> 楓2番 K2T)
    if (cfg.startFromDepot) {
      const depot = cfg.startFromDepot;
      const pulloutTime = spawnTime;
      const directTrack = depot === 'ST1' ? 'S2T' : 'K2T';
      const throat = depot === 'ST1' ? '13T' : '34T';
      legs.push({
        station: depot === 'ST1' ? 'sakura' : 'kaede',
        stationName: depot === 'ST1' ? '桜町' : '楓川',
        dir: isDown ? 'R' : 'L',
        startParked: true,
        startTrack: depot,
        approachTrack: depot,
        homeSignal: null,
        enterThroat: throat,
        exitThroat: throat,
        nextBlock: directTrack,
        expectedNextBlock: directTrack,
        arrTime: startSec,
        depTime: pulloutTime,
        dwell: min(cfg.spawnMin),
        minDwell: Math.max(30, min(cfg.spawnMin) - 30),
        isPass: false,
        trackRule: 'platform'
      });
      tCursor = pulloutTime + 120;
    }

    // Build 3 station legs (桜町 / 白樺 / 楓川)
    const downSpecs = [
      { st: 'sakura', name: '桜町', app: 'AT1', home: '1R', inT: '11T', outT: '12T', next: 'BT1', dwellMin: cfg.d0 ?? 2 },
      { st: 'shira', name: '白樺', app: 'BT1', home: '21R', inT: '21T', outT: '22T', next: 'BT2', dwellMin: cfg.d1 ?? 2.5 },
      { st: 'kaede', name: '楓川', app: 'BT2', home: '31R', inT: '31T', outT: cfg.endInDepot === 'KT3' ? '34T' : '32T', next: cfg.endInDepot === 'KT3' ? 'KT3' : 'AT2', dwellMin: cfg.d2 ?? 2 }
    ];
    const upSpecs = [
      { st: 'kaede', name: '楓川', app: 'AT2', home: '32L', inT: '32T', outT: '31T', next: 'BT2', dwellMin: cfg.d0 ?? 2 },
      { st: 'shira', name: '白樺', app: 'BT2', home: '22L', inT: '22T', outT: '21T', next: 'BT1', dwellMin: cfg.d1 ?? 2.5 },
      { st: 'sakura', name: '桜町', app: 'BT1', home: '2L', inT: '12T', outT: cfg.endInDepot === 'ST1' ? '13T' : '11T', next: cfg.endInDepot === 'ST1' ? 'ST1' : 'AT1', dwellMin: cfg.d2 ?? 2 }
    ];
    const specs = isDown ? downSpecs : upSpecs;

    specs.forEach((sp, idx) => {
      const isDirectFromDepot = (idx === 0 && !!cfg.startFromDepot);
      const arr = isDirectFromDepot ? tCursor : tCursor + Math.round((idx === 0 ? 180 : 320) / spd);
      const isPass = isPassAll;
      const dwell = isPass ? 0 : min(sp.dwellMin);
      const dep = isPass ? arr + Math.round(45 / spd) : arr + dwell;
      tCursor = dep;

      legs.push({
        station: sp.st,
        stationName: sp.name,
        dir: isDown ? 'R' : 'L',
        enterDirectTrack: isDirectFromDepot,
        directTrack: isDirectFromDepot ? (cfg.startFromDepot === 'ST1' ? 'S2T' : 'K2T') : null,
        approachTrack: sp.app,
        homeSignal: sp.home,
        enterThroat: sp.inT,
        exitThroat: sp.outT,
        nextBlock: sp.next,
        expectedNextBlock: sp.next,
        arrTime: arr,
        depTime: dep,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 45),
        isPass,
        trackRule: (sp.st === 'shira' && cfg.type === '貨物') ? 'freight' : 'platform'
      });
    });

    const firstDep = legs[cfg.startFromDepot ? 1 : 0].depTime;
    const lastDep = legs[legs.length - 1].depTime;
    const hintParts = [];
    if (cfg.startFromDepot) hintParts.push(cfg.startFromDepot === 'ST1' ? '桜車庫出' : '楓留置出');
    if (cfg.type === '貨物') hintParts.push('白樺:貨物待避');
    if (isPassAll) hintParts.push('3駅通過');
    if (cfg.endInDepot) hintParts.push(cfg.endInDepot === 'ST1' ? '桜2→車庫入' : '楓2→留置入');

    return {
      id: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: isDown ? 'R' : 'L',
      spawnTime: cfg.startFromDepot ? startSec : spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || (hintParts.length ? hintParts.join(' / ') : '各駅 1・2番'),
      col4Text: cfg.startFromDepot ? `出庫 ${formatHHMM(spawnTime)}` : (isPassAll ? `通過 ${formatHHMM(firstDep)}` : formatHHMM(firstDep)),
      col5Text: cfg.endInDepot ? `入庫 ${formatHHMM(lastDep)}` : formatHHMM(lastDep),
      legs
    };
  }

  // ===== Stage 7 Builder (Single-Track 5-Station CTC: 3 Crossing + 2 Stick Stations) =====
  // 桜町(交換) — 森の里(棒線/BT1) — 白樺(交換+貨物) — 渓谷口(棒線/BT2) — 楓川(交換)
  function makeStage7Train(startSec, cfg) {
    const spd = (cfg.type === '特急' ? 1.25 : cfg.type === '高速貨物' ? 1.12 : cfg.type === '貨物' ? 0.78 : 0.90);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + min(cfg.spawnMin);
    const isPassAll = !!cfg.isPassAll;
    const stopsAtStick = (!isPassAll && cfg.type === '普通');
    const stickExtra = stopsAtStick ? 35 : 0; // +3.5 play-sec = 35 timetable-sec per stick station
    let tCursor = spawnTime;

    const downSpecs = [
      { st: 'sakura', name: '桜町', app: 'AT1', home: '1R', inT: '11T', outT: '12T', next: 'BT1', dwellMin: cfg.d0 ?? 2 },
      { st: 'shira', name: '白樺', app: 'BT1', home: '21R', inT: '21T', outT: '22T', next: 'BT2', dwellMin: cfg.d1 ?? 2.5 },
      { st: 'kaede', name: '楓川', app: 'BT2', home: '31R', inT: '31T', outT: '32T', next: 'AT2', dwellMin: cfg.d2 ?? 2 }
    ];
    const upSpecs = [
      { st: 'kaede', name: '楓川', app: 'AT2', home: '32L', inT: '32T', outT: '31T', next: 'BT2', dwellMin: cfg.d0 ?? 2 },
      { st: 'shira', name: '白樺', app: 'BT2', home: '22L', inT: '22T', outT: '21T', next: 'BT1', dwellMin: cfg.d1 ?? 2.5 },
      { st: 'sakura', name: '桜町', app: 'BT1', home: '2L', inT: '12T', outT: '11T', next: 'AT1', dwellMin: cfg.d2 ?? 2 }
    ];
    const specs = isDown ? downSpecs : upSpecs;

    const legs = specs.map((sp, idx) => {
      const transit = idx === 0 ? Math.round(180 / spd) : Math.round(320 / spd) + stickExtra;
      const arr = tCursor + transit;
      const isPass = isPassAll;
      const dwell = isPass ? 0 : min(sp.dwellMin);
      const dep = isPass ? arr + Math.round(45 / spd) : arr + dwell;
      tCursor = dep;

      return {
        station: sp.st,
        stationName: sp.name,
        dir: isDown ? 'R' : 'L',
        approachTrack: sp.app,
        homeSignal: sp.home,
        enterThroat: sp.inT,
        exitThroat: sp.outT,
        nextBlock: sp.next,
        expectedNextBlock: sp.next,
        arrTime: arr,
        depTime: dep,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 45),
        isPass,
        trackRule: (sp.st === 'shira' && cfg.type === '貨物') ? 'freight' : 'platform'
      };
    });

    const sakuraLeg = legs.find((l) => l.station === 'sakura');
    const kaedeLeg = legs.find((l) => l.station === 'kaede');
    const defaultHint = isPassAll
      ? '5駅全通過（1番線）'
      : cfg.type === '貨物'
        ? '白樺:貨物側線待避'
        : '各駅停車（棒線2駅停車）';

    return {
      id: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: isDown ? 'R' : 'L',
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || defaultHint,
      col4Text: sakuraLeg.isPass ? `通過 ${formatHHMM(sakuraLeg.depTime)}` : formatHHMM(sakuraLeg.depTime),
      col5Text: kaedeLeg.isPass ? `通過 ${formatHHMM(kaedeLeg.depTime)}` : formatHHMM(kaedeLeg.depTime),
      legs
    };
  }

  // ===== Per-Stage 1-Hour Realistic Timetables =====
  const STAGE_SHIFTS = {
    stage1: {
      noon: {
        id: 'noon', name: '昼勤務', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 先着211M（4分停車で交換待ち） vs 後着212M（1分停車で即発車）— 実物通りの非対称交換！
            makeStage1Train(s, { id: '211M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, dwellMin: 4.5 }),
            makeStage1Train(s, { id: '212M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 4, dwellMin: 1.5 }),
            // 貨物3051レが側線で10分待避、その間に特急1003Mが1番線を通過＆上り214Mと交換！
            makeStage1Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 18, dwellMin: 11, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '1003M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 27, isPass: true, trackHint: '1番通過' }),
            makeStage1Train(s, { id: '214M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 34, dwellMin: 2 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            // 朝ラッシュ（7本/時 — 地方単線近郊のリアルなピーク密度）
            makeStage1Train(s, { id: '101M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, dwellMin: 4 }),
            makeStage1Train(s, { id: '102M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 4, dwellMin: 1.5 }),
            makeStage1Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 17, dwellMin: 10, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '103M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 22, dwellMin: 2 }),
            makeStage1Train(s, { id: '1002M', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 32, isPass: true, trackHint: '1番通過' }),
            makeStage1Train(s, {
              id: '105M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 41, dwellMin: 6.5,
              turnback: { nextId: '108M', nextDir: 'L', minTurnbackMin: 3 }
            }),
            makeStage1Train(s, { id: '106M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 44, dwellMin: 1.5 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage1Train(s, { id: '501M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 1, dwellMin: 4 }),
            makeStage1Train(s, { id: '502M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 4.5, dwellMin: 1.5 }),
            makeStage1Train(s, { id: '5083レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 18, dwellMin: 11, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '2007M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 27, isPass: true, trackHint: '1番通過' }),
            makeStage1Train(s, { id: '504M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 35, dwellMin: 2 }),
            makeStage1Train(s, { id: '505M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 46, dwellMin: 4 }),
            makeStage1Train(s, { id: '506M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 49, dwellMin: 1.5 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(貨物)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage1Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 1, dwellMin: 10, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', dir: 'R', spawnMin: 8, isPass: true, trackRule: 'platform', trackHint: '1番通過' }),
            makeStage1Train(s, { id: '3052レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 15, dwellMin: 3, trackRule: 'platform', trackHint: '1・2番交換' }),
            makeStage1Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 28, dwellMin: 10, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', dir: 'L', spawnMin: 36, isPass: true, trackRule: 'platform', trackHint: '1番通過' }),
            makeStage1Train(s, { id: '単572レ', type: '単機', typeClass: 'light', dir: 'L', spawnMin: 45, dwellMin: 2, trackRule: 'platform', trackHint: '1・2番線' })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダムダイヤ', startSec: 9 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let lastR = -99, lastL = -99, cursorMin = 1;
          let dNum = 301, uNum = 302, hasFreight = false;
          for (let i = 0; i < 6; i++) {
            const dir = i % 2 === 0 ? 'R' : 'L';
            if (dir === 'R') { cursorMin = Math.max(cursorMin, lastR + 14); lastR = cursorMin; }
            else { cursorMin = Math.max(cursorMin, lastL + 14); lastL = cursorMin; }
            const isFirstOfPair = i % 2 === 0;
            let kind = (!hasFreight && i === 2) ? 'freight' : (Math.random() < 0.5 ? 'local' : Math.random() < 0.8 ? 'rapid' : 'express');
            if (kind === 'freight') {
              hasFreight = true;
              trains.push(makeStage1Train(s, { id: `${6051 + i}レ`, type: '貨物', typeClass: 'freight', dir, spawnMin: cursorMin, dwellMin: 10, trackHint: '貨物側線' }));
            } else if (kind === 'express') {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage1Train(s, { id: `${3000 + num}M`, type: '特急', typeClass: 'express', dir, spawnMin: cursorMin, isPass: true, trackHint: '1番通過' }));
            } else {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage1Train(s, { id: `${num}M`, type: kind === 'rapid' ? '快速' : '普通', typeClass: kind, dir, spawnMin: cursorMin, dwellMin: isFirstOfPair ? 4 : 1.5 }));
            }
            cursorMin += isFirstOfPair ? 3.5 : 11;
          }
          trains.sort((a, b) => a.spawnTime - b.spawnTime);
          return trains;
        }
      }
    },

    stage2: {
      noon: {
        id: 'noon', name: '昼勤務', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 211Mと212Mが楓川でリアルに交換（先着4分・後着1.5分）
            makeStage2Train(s, { id: '211M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, leg0DwellMin: 2, leg1DwellMin: 1.5 }),
            makeStage2Train(s, { id: '212M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 5, leg0DwellMin: 4.5, leg1DwellMin: 2 }),
            // 貨物3051レが白樺貨物側線で11分待避し、特急1003Mが両駅一線スルー通過！
            makeStage2Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 17, leg0DwellMin: 11, leg1Pass: true, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '1003M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 27, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '214M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 32, leg0DwellMin: 4.5, leg1DwellMin: 2 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage2Train(s, { id: '101M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, leg0DwellMin: 2, leg1DwellMin: 1.5 }),
            makeStage2Train(s, { id: '102M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 5, leg0DwellMin: 4, leg1DwellMin: 2 }),
            makeStage2Train(s, { id: '103M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 15, leg0DwellMin: 2, leg1DwellMin: 2 }),
            makeStage2Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 19, leg0Pass: true, leg1DwellMin: 10, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '1002M', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 31, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '105M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 36, leg0DwellMin: 4, leg1DwellMin: 1.5 }),
            makeStage2Train(s, { id: '106M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 45, leg0DwellMin: 2, leg1DwellMin: 2 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage2Train(s, { id: '501M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 1, leg0DwellMin: 2, leg1DwellMin: 1.5 }),
            makeStage2Train(s, { id: '502M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 5.5, leg0DwellMin: 4.5, leg1DwellMin: 2 }),
            makeStage2Train(s, { id: '5083レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 15.5, leg0DwellMin: 11, leg1Pass: true, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '2007M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 26, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '504M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 29.5, leg0DwellMin: 4.5, leg1DwellMin: 2 }),
            makeStage2Train(s, { id: '505M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 41, leg0DwellMin: 2, leg1DwellMin: 1.5 }),
            makeStage2Train(s, { id: '506M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 47, leg0DwellMin: 2, leg1DwellMin: 2 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(貨物)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage2Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 1, leg0DwellMin: 11, leg1DwellMin: 2, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', dir: 'R', spawnMin: 9, leg0Pass: true, leg1Pass: true, shirakabaRule: 'platform', trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '3052レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 14, leg0DwellMin: 4, leg1DwellMin: 2, shirakabaRule: 'platform', trackHint: '楓川・白樺交換' }),
            makeStage2Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 28, leg0Pass: true, leg1DwellMin: 10, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', dir: 'L', spawnMin: 37, leg0Pass: true, leg1Pass: true, shirakabaRule: 'platform', trackHint: '両駅通過' })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダムダイヤ', startSec: 9 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let lastR = -99, lastL = -99, cursorMin = 1;
          let dNum = 301, uNum = 302, hasFreight = false;
          for (let i = 0; i < 6; i++) {
            const dir = i % 2 === 0 ? 'R' : 'L';
            if (dir === 'R') { cursorMin = Math.max(cursorMin, lastR + 12); lastR = cursorMin; }
            else { cursorMin = Math.max(cursorMin, lastL + 12); lastL = cursorMin; }
            let kind = (!hasFreight && (i === 2 || i === 3)) ? 'freight' : (Math.random() < 0.5 ? 'local' : Math.random() < 0.8 ? 'rapid' : 'express');
            if (kind === 'freight') {
              hasFreight = true;
              const isDown = dir === 'R';
              trains.push(makeStage2Train(s, {
                id: `${6051 + i}レ`, type: '貨物', typeClass: 'freight', dir, spawnMin: cursorMin,
                leg0DwellMin: isDown ? 10 : 0, leg0Pass: !isDown, leg1DwellMin: isDown ? 0 : 10, leg1Pass: isDown,
                shirakabaRule: 'freight', trackHint: '白樺:側線待避'
              }));
            } else if (kind === 'express') {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage2Train(s, { id: `${3000 + num}M`, type: '特急', typeClass: 'express', dir, spawnMin: cursorMin, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }));
            } else {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage2Train(s, { id: `${num}M`, type: kind === 'rapid' ? '快速' : '普通', typeClass: kind, dir, spawnMin: cursorMin, leg0DwellMin: i % 2 === 0 ? 2 : 4, leg1DwellMin: 2 }));
            }
            cursorMin += (i % 2 === 0) ? 5 : 9;
          }
          trains.sort((a, b) => a.spawnTime - b.spawnTime);
          return trains;
        }
      }
    },

    stage3: {
      noon: {
        id: 'noon', name: '昼勤務', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 折り返し運用: 下り普通 711M が2番線到着(12:06) → 上り特急 3002M(12:11通過)を先に通した後、
            // 同一編成で折り返し上り普通 718M(12:15発)として西方面へ出発！
            // 712M(3番線待避)は718M進出後の12:20発で、全列車が無理なく定時運行可能。
            makeStage3Train(s, {
              id: '711M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, dwellMin: 9,
              turnback: { nextId: '718M', nextDir: 'L', minTurnbackMin: 4.5, requiredTrack: '2T' }
            }),
            makeStage3Train(s, { id: '712M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 3, dwellMin: 12, preferWait: true }),
            makeStage3Train(s, { id: '3001M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 6.5, isPass: true }),
            makeStage3Train(s, { id: '3002M', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 7.5, isPass: true }),
            makeStage3Train(s, { id: '5082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 18, dwellMin: 10 }),
            makeStage3Train(s, { id: '713M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 19, dwellMin: 2.5 }),
            makeStage3Train(s, { id: '714M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 25, dwellMin: 2.5 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage3Train(s, { id: '801M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, dwellMin: 8, preferWait: true }),
            makeStage3Train(s, { id: '802M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 1.5, dwellMin: 8, preferWait: true }),
            makeStage3Train(s, { id: '3011M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 6.5, isPass: true }),
            makeStage3Train(s, { id: '3012M', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 7, isPass: true }),
            makeStage3Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 14, dwellMin: 11 }),
            makeStage3Train(s, { id: '803M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 15.5, dwellMin: 2.5 }),
            makeStage3Train(s, { id: '804M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 20, dwellMin: 2.5 }),
            makeStage3Train(s, {
              id: '805M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 24, dwellMin: 8.5,
              turnback: { nextId: '808M', nextDir: 'L', minTurnbackMin: 4, requiredTrack: '2T' }
            }),
            makeStage3Train(s, { id: '3013M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 29.5, isPass: true }),
            makeStage3Train(s, { id: '806M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 30.5, dwellMin: 2.5 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage3Train(s, {
              id: '901M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, dwellMin: 9,
              turnback: { nextId: '908M', nextDir: 'L', minTurnbackMin: 4.5, requiredTrack: '2T' }
            }),
            makeStage3Train(s, { id: '902M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 2, dwellMin: 2.5 }),
            makeStage3Train(s, { id: '3021M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 7, isPass: true }),
            makeStage3Train(s, { id: '5084レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 10, dwellMin: 11 }),
            makeStage3Train(s, { id: '903M', type: '快速', typeClass: 'rapid', dir: 'R', spawnMin: 16, dwellMin: 2.5 }),
            makeStage3Train(s, { id: '904M', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 16.5, dwellMin: 8.5, preferWait: true }),
            makeStage3Train(s, { id: '3022M', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 22.5, isPass: true }),
            makeStage3Train(s, { id: '905M', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 25.5, dwellMin: 8, preferWait: true }),
            makeStage3Train(s, { id: '3023M', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 31, isPass: true }),
            makeStage3Train(s, { id: '906M', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 33, dwellMin: 2.5 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(貨物)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage3Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 1, dwellMin: 8, trackRule: 'platform', trackHint: '2番待避' }),
            makeStage3Train(s, { id: '5082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 2, dwellMin: 10, trackHint: '貨物側線(5番)' }),
            makeStage3Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', dir: 'R', spawnMin: 6.5, isPass: true, trackRule: 'platform', trackHint: '1番通過' }),
            makeStage3Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', dir: 'L', spawnMin: 8, isPass: true, trackRule: 'platform', trackHint: '4番通過' }),
            makeStage3Train(s, { id: '4084レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 16, dwellMin: 9, trackHint: '貨物側線(5番)' }),
            makeStage3Train(s, { id: '2053レ', type: '高速貨物', typeClass: 'freight', dir: 'R', spawnMin: 18, isPass: true, trackRule: 'platform', trackHint: '1番通過' }),
            makeStage3Train(s, { id: '2054レ', type: '高速貨物', typeClass: 'freight', dir: 'L', spawnMin: 22, isPass: true, trackRule: 'platform', trackHint: '4番通過' }),
            makeStage3Train(s, { id: '単571レ', type: '単機', typeClass: 'light', dir: 'R', spawnMin: 25, dwellMin: 2, trackRule: 'platform', trackHint: '1・2番線' })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダムダイヤ', startSec: 9 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let downM = 1, upM = 2;
          let dNum = 751, uNum = 752;
          for (let i = 0; i < 4; i++) {
            if (i === 0) {
              trains.push(makeStage3Train(s, { id: `${dNum}M`, type: '普通', typeClass: 'local', dir: 'R', spawnMin: downM, dwellMin: 8, preferWait: true }));
              dNum += 2;
              downM += 6;
              trains.push(makeStage3Train(s, { id: `${3000 + dNum}M`, type: '特急', typeClass: 'express', dir: 'R', spawnMin: downM, isPass: true }));
              dNum += 2;
              downM += 9;
              i++;
            } else {
              const rapid = Math.random() < 0.5;
              trains.push(makeStage3Train(s, { id: `${dNum}M`, type: rapid ? '快速' : '普通', typeClass: rapid ? 'rapid' : 'local', dir: 'R', spawnMin: downM, dwellMin: 2.5 }));
              dNum += 2;
              downM += 8;
            }
          }
          for (let i = 0; i < 4; i++) {
            if (i === 1) {
              trains.push(makeStage3Train(s, { id: `6082レ`, type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: upM, dwellMin: 10 }));
              upM += 7;
            } else if (i === 2) {
              trains.push(makeStage3Train(s, { id: `${3000 + uNum}M`, type: '特急', typeClass: 'express', dir: 'L', spawnMin: upM, isPass: true }));
              uNum += 2;
              upM += 8;
            } else {
              const rapid = Math.random() < 0.5;
              trains.push(makeStage3Train(s, { id: `${uNum}M`, type: rapid ? '快速' : '普通', typeClass: rapid ? 'rapid' : 'local', dir: 'L', spawnMin: upM, dwellMin: 2.5 }));
              uNum += 2;
              upM += 8;
            }
          }
          trains.sort((a, b) => a.spawnTime - b.spawnTime);
          return trains;
        }
      }
    },

    // Stage 4: True 1:1 Real-Time Complex Junction Timetables (spawnSec & dwellSec in real seconds!)
    stage4: {
      noon: {
        id: 'noon', name: '昼勤務(実時間)', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage4Train(s, { id: '1201M', type: '普通', typeClass: 'local', routeType: 'down_main', spawnSec: 4, dwellSec: 36, preferWait: true }),
            makeStage4Train(s, {
              id: '702M', type: '普通', typeClass: 'local', routeType: 'up_branch', spawnSec: 10, dwellSec: 26,
              turnback: { nextId: '705M', nextDir: 'R', minTurnbackSec: 14, requiredTrack: '3T', nextBlock: 'AT3B', exitThroat: '15T' }
            }),
            makeStage4Train(s, { id: '3001M', type: '特急', typeClass: 'express', routeType: 'down_main', spawnSec: 28, isPass: true }),
            // 本線＋支線の併合連結: 1202M(東本線→4番)が先着連結待ち → 704M(山手支線→⚡誘導信号で4番進入)が併合！
            makeStage4Train(s, {
              id: '1202M', type: '快速', typeClass: 'rapid', routeType: 'up_main', spawnSec: 48, dwellSec: 48,
              trackHint: '4番着・704M連結待',
              coupleWait: { partnerId: '704M', mergedId: '1202M(併合)', mergedHint: '4番発 → 西本線(併合)', couplePrepSec: 6, requiredTrack: '4T' }
            }),
            makeStage4Train(s, {
              id: '704M', type: '普通', typeClass: 'local', routeType: 'up_branch', spawnSec: 68, dwellSec: 12,
              trackHint: '⚡誘導→4番(1202M連結)',
              coupleJoin: { targetId: '1202M' }
            }),
            makeStage4Train(s, { id: '703M', type: '普通', typeClass: 'local', routeType: 'down_branch', spawnSec: 96, dwellSec: 22 }),
            makeStage4Train(s, { id: '5082レ', type: '貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: 108, dwellSec: 42 }),
            makeStage4Train(s, { id: '3002M', type: '特急', typeClass: 'express', routeType: 'up_main', spawnSec: 124, isPass: true })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務(実時間)', startSec: 8 * 3600 + 10 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage4Train(s, { id: '801M', type: '普通', typeClass: 'local', routeType: 'down_main', spawnSec: 4, dwellSec: 34, preferWait: true }),
            makeStage4Train(s, { id: '802M', type: '普通', typeClass: 'local', routeType: 'up_main', spawnSec: 6, dwellSec: 34, preferWait: true }),
            makeStage4Train(s, {
              id: '712M', type: '普通', typeClass: 'local', routeType: 'up_branch', spawnSec: 14, dwellSec: 26,
              turnback: { nextId: '715M', nextDir: 'R', minTurnbackSec: 14, requiredTrack: '3T', nextBlock: 'AT3B', exitThroat: '15T' }
            }),
            makeStage4Train(s, { id: '3011M', type: '特急', typeClass: 'express', routeType: 'down_main', spawnSec: 26, isPass: true }),
            makeStage4Train(s, { id: '3012M', type: '特急', typeClass: 'express', routeType: 'up_main', spawnSec: 30, isPass: true }),
            makeStage4Train(s, { id: '713M', type: '普通', typeClass: 'local', routeType: 'down_branch', spawnSec: 52, dwellSec: 22 }),
            makeStage4Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: 60, dwellSec: 48 }),
            makeStage4Train(s, { id: '803M', type: '快速', typeClass: 'rapid', routeType: 'down_main', spawnSec: 78, dwellSec: 18 }),
            makeStage4Train(s, { id: '804M', type: '快速', typeClass: 'rapid', routeType: 'up_main', spawnSec: 86, dwellSec: 18 }),
            makeStage4Train(s, { id: '714M', type: '普通', typeClass: 'local', routeType: 'up_branch', spawnSec: 108, dwellSec: 20 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務(実時間)', startSec: 18 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage4Train(s, { id: '901M', type: '普通', typeClass: 'local', routeType: 'down_branch', spawnSec: 4, dwellSec: 22 }),
            makeStage4Train(s, { id: '902M', type: '普通', typeClass: 'local', routeType: 'up_main', spawnSec: 8, dwellSec: 36, preferWait: true }),
            makeStage4Train(s, { id: '903M', type: '普通', typeClass: 'local', routeType: 'down_main', spawnSec: 26, dwellSec: 34, preferWait: true }),
            makeStage4Train(s, { id: '3022M', type: '特急', typeClass: 'express', routeType: 'up_main', spawnSec: 32, isPass: true }),
            makeStage4Train(s, { id: '3021M', type: '特急', typeClass: 'express', routeType: 'down_main', spawnSec: 48, isPass: true }),
            makeStage4Train(s, {
              id: '722M', type: '普通', typeClass: 'local', routeType: 'up_branch', spawnSec: 56, dwellSec: 26,
              turnback: { nextId: '725M', nextDir: 'R', minTurnbackSec: 14, requiredTrack: '3T', nextBlock: 'AT3B', exitThroat: '15T' }
            }),
            makeStage4Train(s, { id: '5084レ', type: '貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: 68, dwellSec: 46 }),
            makeStage4Train(s, { id: '723M', type: '普通', typeClass: 'local', routeType: 'down_branch', spawnSec: 88, dwellSec: 22 }),
            makeStage4Train(s, { id: '904M', type: '快速', typeClass: 'rapid', routeType: 'up_main', spawnSec: 96, dwellSec: 18 }),
            makeStage4Train(s, { id: '905M', type: '快速', typeClass: 'rapid', routeType: 'down_main', spawnSec: 112, dwellSec: 18 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(貨物)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage4Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', routeType: 'down_main', spawnSec: 4, dwellSec: 34, trackRule: 'platform', trackHint: '2番待避 → 東本線' }),
            makeStage4Train(s, { id: '5082レ', type: '貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: 8, dwellSec: 44, trackHint: '貨物側線(6番)' }),
            makeStage4Train(s, { id: '6052レ', type: '貨物', typeClass: 'freight', routeType: 'up_branch', spawnSec: 16, dwellSec: 22, trackRule: 'platform', trackHint: '支線入 → 3・4番' }),
            makeStage4Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', routeType: 'down_main', spawnSec: 28, isPass: true, trackRule: 'platform', trackHint: '1番通過 → 東本線' }),
            makeStage4Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: 34, isPass: true, trackRule: 'platform', trackHint: '5番通過 → 西本線' }),
            makeStage4Train(s, { id: '6053レ', type: '貨物', typeClass: 'freight', routeType: 'down_branch', spawnSec: 58, dwellSec: 22, trackRule: 'platform', trackHint: '2・3番 → 支線発▶' }),
            makeStage4Train(s, { id: '4084レ', type: '貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: 72, dwellSec: 40, trackHint: '貨物側線(6番)' }),
            makeStage4Train(s, { id: '2053レ', type: '高速貨物', typeClass: 'freight', routeType: 'down_main', spawnSec: 94, isPass: true, trackRule: 'platform', trackHint: '1番通過 → 東本線' })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダム(実時間)', startSec: 10 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let downT = 5, upT = 9, brT = 14;
          let dNum = 1301, uNum = 1302, bNum = 751;
          for (let i = 0; i < 3; i++) {
            const isBr = (i === 1);
            if (isBr) {
              trains.push(makeStage4Train(s, { id: `${bNum}M`, type: '普通', typeClass: 'local', routeType: 'down_branch', spawnSec: Math.max(downT, brT + 38), dwellSec: 22 }));
              bNum += 2;
              downT += 34;
              brT = Math.max(downT, brT + 48);
            } else if (i === 0) {
              trains.push(makeStage4Train(s, { id: `${dNum}M`, type: '普通', typeClass: 'local', routeType: 'down_main', spawnSec: downT, dwellSec: 34, preferWait: true }));
              dNum += 2;
              downT += 24;
              trains.push(makeStage4Train(s, { id: `${3000 + dNum}M`, type: '特急', typeClass: 'express', routeType: 'down_main', spawnSec: downT, isPass: true }));
              dNum += 2;
              downT += 34;
            } else {
              trains.push(makeStage4Train(s, { id: `${dNum}M`, type: '快速', typeClass: 'rapid', routeType: 'down_main', spawnSec: downT, dwellSec: 20 }));
              dNum += 2;
              downT += 32;
            }
          }
          // 1 Branch Up + 3 Main Up (including 1 freight & 1 express)
          trains.push(makeStage4Train(s, { id: `${bNum + 1}M`, type: '普通', typeClass: 'local', routeType: 'up_branch', spawnSec: 12, dwellSec: 22 }));
          trains.push(makeStage4Train(s, { id: `${uNum}M`, type: '普通', typeClass: 'local', routeType: 'up_main', spawnSec: upT, dwellSec: 34, preferWait: true }));
          trains.push(makeStage4Train(s, { id: `${3000 + uNum + 2}M`, type: '特急', typeClass: 'express', routeType: 'up_main', spawnSec: upT + 26, isPass: true }));
          trains.push(makeStage4Train(s, { id: `6084レ`, type: '貨物', typeClass: 'freight', routeType: 'up_main', spawnSec: upT + 56, dwellSec: 42 }));

          trains.sort((a, b) => a.spawnTime - b.spawnTime);
          return trains;
        }
      }
    },

    // Stage 5: Real-Time 1:1 Shunting & Yard Master Timetables (出庫・入庫・貨物入換＋本線)
    stage5: {
      noon: {
        id: 'noon', name: '昼勤務(入換)', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 留置1番に停車中の始発用編成：引上線→2/3番線→西上りへ出庫！
            makeStage5Train(s, { id: '回101M', type: '回送', typeClass: 'rapid', mode: 'pullout_depot', spawnSec: 8 }),
            // 本線の下り特急通過 & 上り普通
            makeStage5Train(s, { id: '3001M', type: '特急', typeClass: 'express', mode: 'main_down', spawnSec: 18, isPass: true }),
            makeStage5Train(s, { id: '1402M', type: '普通', typeClass: 'local', mode: 'main_up', spawnSec: 32, dwellSec: 18 }),
            // 当駅止まりの普通：2/3番線到着→引上線→留置1番へ入庫！
            makeStage5Train(s, { id: '1403M', type: '当駅止', typeClass: 'local', mode: 'putaway_depot', spawnSec: 52, dwellSec: 16 }),
            // 貨物列車：2/3番線到着→引上線→貨物仕訳線(FT1)へ入庫！
            makeStage5Train(s, { id: '5081レ', type: '貨物', typeClass: 'freight', mode: 'putaway_freight', spawnSec: 86, dwellSec: 16 }),
            makeStage5Train(s, { id: '3002M', type: '特急', typeClass: 'express', mode: 'main_up', spawnSec: 94, isPass: true })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務(出庫ラッシュ)', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            // 留置1番＆貨物仕訳線の両方に車両が待機中！順番に出庫入換！
            makeStage5Train(s, { id: '回201M', type: '回送', typeClass: 'rapid', mode: 'pullout_depot', spawnSec: 6 }),
            makeStage5Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', mode: 'pullout_freight', spawnSec: 46 }),
            makeStage5Train(s, { id: '3011M', type: '特急', typeClass: 'express', mode: 'main_down', spawnSec: 16, isPass: true }),
            makeStage5Train(s, { id: '1502M', type: '快速', typeClass: 'rapid', mode: 'main_up', spawnSec: 26, dwellSec: 16 }),
            makeStage5Train(s, { id: '1503M', type: '当駅止', typeClass: 'local', mode: 'putaway_depot', spawnSec: 62, dwellSec: 16 }),
            makeStage5Train(s, { id: '3012M', type: '特急', typeClass: 'express', mode: 'main_up', spawnSec: 78, isPass: true }),
            makeStage5Train(s, { id: '1505M', type: '普通', typeClass: 'local', mode: 'main_down', spawnSec: 96, dwellSec: 18 }),
            makeStage5Train(s, { id: '5083レ', type: '貨物', typeClass: 'freight', mode: 'putaway_freight', spawnSec: 112, dwellSec: 16 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務(入庫ラッシュ)', startSec: 18 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage5Train(s, { id: '回501M', type: '回送', typeClass: 'rapid', mode: 'pullout_depot', spawnSec: 8 }),
            makeStage5Train(s, { id: '1801M', type: '快速', typeClass: 'rapid', mode: 'main_down', spawnSec: 14, dwellSec: 16 }),
            makeStage5Train(s, { id: '1802M', type: '普通', typeClass: 'local', mode: 'main_up', spawnSec: 28, dwellSec: 18 }),
            makeStage5Train(s, { id: '1803M', type: '当駅止', typeClass: 'local', mode: 'putaway_depot', spawnSec: 46, dwellSec: 16 }),
            makeStage5Train(s, { id: '3021M', type: '特急', typeClass: 'express', mode: 'main_down', spawnSec: 66, isPass: true }),
            makeStage5Train(s, { id: '5085レ', type: '貨物', typeClass: 'freight', mode: 'putaway_freight', spawnSec: 78, dwellSec: 16 }),
            makeStage5Train(s, { id: '3022M', type: '特急', typeClass: 'express', mode: 'main_up', spawnSec: 94, isPass: true }),
            makeStage5Train(s, { id: '1805M', type: '快速', typeClass: 'rapid', mode: 'main_down', spawnSec: 108, dwellSec: 16 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(貨物操車)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage5Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', mode: 'pullout_freight', spawnSec: 8 }),
            makeStage5Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', mode: 'main_down', spawnSec: 18, isPass: true }),
            makeStage5Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', mode: 'main_up', spawnSec: 34, isPass: true }),
            // 入換機関車連結: 本線貨物5081レ(2/3番着・連結待)へ、留置1番の入換機(入換DE10)が引上線経由→⚡誘導信号で連結し、貨物仕訳線へ入換入庫！
            makeStage5Train(s, {
              id: '5081レ', type: '貨物', typeClass: 'freight', mode: 'putaway_freight', spawnSec: 34, dwellSec: 36,
              trackHint: '2/3番着・入換機連結待',
              coupleWait: { partnerId: '入換DE10', mergedId: '入換5081レ', mergedHint: '入換機牽引→引上→貨物仕訳線', couplePrepSec: 5, allowedTracks: ['2T', '3T'] }
            }),
            makeStage5Train(s, {
              id: '入換DE10', type: '入換機', typeClass: 'light', mode: 'pullout_depot', spawnSec: 42,
              trackHint: '留置1→引上→⚡誘導で連結',
              coupleJoin: { targetId: '5081レ' }
            }),
            makeStage5Train(s, { id: '2053レ', type: '高速貨物', typeClass: 'freight', mode: 'main_down', spawnSec: 80, isPass: true }),
            makeStage5Train(s, { id: '2054レ', type: '高速貨物', typeClass: 'freight', mode: 'main_up', spawnSec: 98, isPass: true })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダム(入換)', startSec: 10 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [
            makeStage5Train(s, { id: '回601M', type: '回送', typeClass: 'rapid', mode: 'pullout_depot', spawnSec: 8 }),
            makeStage5Train(s, { id: '3051M', type: '特急', typeClass: 'express', mode: 'main_down', spawnSec: 18, isPass: true }),
            makeStage5Train(s, { id: '1602M', type: '普通', typeClass: 'local', mode: 'main_up', spawnSec: 30, dwellSec: 18 }),
            makeStage5Train(s, { id: '1603M', type: '当駅止', typeClass: 'local', mode: 'putaway_depot', spawnSec: 50, dwellSec: 16 }),
            makeStage5Train(s, { id: '6081レ', type: '貨物', typeClass: 'freight', mode: 'putaway_freight', spawnSec: 84, dwellSec: 16 }),
            makeStage5Train(s, { id: '3052M', type: '特急', typeClass: 'express', mode: 'main_up', spawnSec: 98, isPass: true })
          ];
          return trains;
        }
      }
    },

    // Stage 6: Relaxed 3-Station Rural Single-Track Line with Cozy Depot Shunting (全4〜5本)
    stage6: {
      noon: {
        id: 'noon', name: '昼勤務(ゆったり)', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 桜町車庫(ST1)からゆったり出庫 → 桜2番 → 白樺 → 楓川 → 青葉へ
            makeStage6Train(s, { id: '回101D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', d0: 2, d1: 3, d2: 2 }),
            // 青葉から上り普通 → 白樺で回101Dと交換 → 桜2番 → 桜町車庫(ST1)へ入庫！
            makeStage6Train(s, { id: '202D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 5, endInDepot: 'ST1', d0: 2, d1: 3.5, d2: 2 }),
            // のんびり貨物列車 → 白樺貨物側線で10分待避 → 楓2番 → 楓川留置線(KT3)へ入庫！
            makeStage6Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 16, endInDepot: 'KT3', d0: 2, d1: 11, d2: 2 }),
            // 観光特急：全3駅を1番線一線スルー通過！
            makeStage6Train(s, { id: '1003D', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 28, isPassAll: true })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務(ゆったり)', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage6Train(s, { id: '回111D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', d0: 2, d1: 3, d2: 2 }),
            makeStage6Train(s, { id: '回112D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 3, startFromDepot: 'KT3', d0: 2, d1: 4, d2: 2 }),
            makeStage6Train(s, { id: '1001D', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 18, isPassAll: true }),
            makeStage6Train(s, { id: '214D', type: '快速', typeClass: 'rapid', dir: 'L', spawnMin: 24, endInDepot: 'ST1', d0: 2, d1: 3, d2: 2 }),
            makeStage6Train(s, { id: '3053レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 34, endInDepot: 'KT3', d0: 2, d1: 8, d2: 2 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務(ゆったり)', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage6Train(s, { id: '501D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, endInDepot: 'KT3', d0: 2, d1: 3.5, d2: 2 }),
            makeStage6Train(s, { id: '502D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 4, endInDepot: 'ST1', d0: 2, d1: 3, d2: 2 }),
            makeStage6Train(s, { id: '3055レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 18, d0: 2, d1: 10, d2: 2 }),
            makeStage6Train(s, { id: '1006D', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 26, isPassAll: true }),
            makeStage6Train(s, { id: '505D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 38, endInDepot: 'KT3', d0: 2, d1: 2.5, d2: 2 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(深夜貨物)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 3051レ: 桜町車庫出庫 → 白樺貨物側線で14分待避（51レの通過を待ってから楓川へ、KT3入庫）
            makeStage6Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', endInDepot: 'KT3', d0: 2, d1: 14, d2: 2 }),
            // 51レ: 下り高速貨物（3051レが白樺側線へ入った後に3駅完全無停車通過！）
            makeStage6Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', dir: 'R', spawnMin: 13, isPassAll: true }),
            // 3052レ: 上り貨物（51レ通過後に楓川発・3051レと交換 → 白樺貨物側線で11分待避 → 桜町車庫ST1入庫）
            makeStage6Train(s, { id: '3052レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 28, endInDepot: 'ST1', d0: 2, d1: 11, d2: 2 }),
            // 50レ: 上り高速貨物（3052レが白樺側線へ入った後に3駅完全無停車通過！）
            makeStage6Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', dir: 'L', spawnMin: 40, isPassAll: true })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダム(ゆったり)', startSec: 10 * 3600,
        build() {
          const s = (9 + Math.floor(Math.random() * 8)) * 3600;
          this.startSec = s;
          return [
            makeStage6Train(s, { id: '回701D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', d0: 2, d1: 3, d2: 2 }),
            makeStage6Train(s, { id: '702D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 5, endInDepot: 'ST1', d0: 2, d1: 3.5, d2: 2 }),
            makeStage6Train(s, { id: '6051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 17, endInDepot: 'KT3', d0: 2, d1: 10, d2: 2 }),
            makeStage6Train(s, { id: '1009D', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 29, isPassAll: true })
          ];
        }
      }
    },

    // Stage 7: Single-Track 5-Station CTC (3 Crossing + 2 Stick Stations: 普通・特急・貨物)
    stage7: {
      noon: {
        id: 'noon', name: '昼勤務(5駅CTC)', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            // 下り普通221Dと上り普通222Dが白樺で交換（各々、森の里・渓谷口の棒線駅に自動停車！）
            makeStage7Train(s, { id: '221D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 }),
            makeStage7Train(s, { id: '222D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 }),
            // 貨物3051レが白樺貨物側線で14分待避 → 下り特急1003Dが棒線2駅含む5駅全通過！
            makeStage7Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 16, d0: 2, d1: 14, d2: 2 }),
            makeStage7Train(s, { id: '1003D', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 28, isPassAll: true }),
            // 上り普通224Dが楓川で3051レと交換し全5駅を走る
            makeStage7Train(s, { id: '224D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 39, d0: 2, d1: 2.5, d2: 2 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務(5駅CTC)', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage7Train(s, { id: '121D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 }),
            makeStage7Train(s, { id: '122D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 }),
            makeStage7Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 16, d0: 2, d1: 14, d2: 2 }),
            makeStage7Train(s, { id: '1002D', type: '特急', typeClass: 'express', dir: 'L', spawnMin: 28, isPassAll: true }),
            makeStage7Train(s, { id: '123D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 38, d0: 2, d1: 2.5, d2: 2 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務(5駅CTC)', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage7Train(s, { id: '521D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 }),
            makeStage7Train(s, { id: '522D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 }),
            makeStage7Train(s, { id: '5083レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 16, d0: 2, d1: 14, d2: 2 }),
            makeStage7Train(s, { id: '2007D', type: '特急', typeClass: 'express', dir: 'R', spawnMin: 28, isPassAll: true }),
            makeStage7Train(s, { id: '524D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 39, d0: 2, d1: 2.5, d2: 2 })
          ];
        }
      },
      night: {
        id: 'night', name: '夜勤務(深夜貨物)', startSec: 1 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage7Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnMin: 1, d0: 2, d1: 14, d2: 2 }),
            makeStage7Train(s, { id: '51レ', type: '高速貨物', typeClass: 'freight', dir: 'R', spawnMin: 13, isPassAll: true }),
            makeStage7Train(s, { id: '3052レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnMin: 28, d0: 2, d1: 12, d2: 2 }),
            makeStage7Train(s, { id: '50レ', type: '高速貨物', typeClass: 'freight', dir: 'L', spawnMin: 40, isPassAll: true })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダム(5駅CTC)', startSec: 10 * 3600,
        build() {
          const s = (9 + Math.floor(Math.random() * 8)) * 3600;
          this.startSec = s;
          const flip = Math.random() < 0.5;
          return [
            makeStage7Train(s, { id: '721D', type: '普通', typeClass: 'local', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 }),
            makeStage7Train(s, { id: '722D', type: '普通', typeClass: 'local', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 }),
            makeStage7Train(s, { id: flip ? '6052レ' : '6051レ', type: '貨物', typeClass: 'freight', dir: flip ? 'L' : 'R', spawnMin: 16, d0: 2, d1: 14, d2: 2 }),
            makeStage7Train(s, { id: flip ? '1008D' : '1009D', type: '特急', typeClass: 'express', dir: flip ? 'L' : 'R', spawnMin: 28, isPassAll: true }),
            makeStage7Train(s, { id: flip ? '723D' : '724D', type: '普通', typeClass: 'local', dir: flip ? 'R' : 'L', spawnMin: 39, d0: 2, d1: 2.5, d2: 2 })
          ];
        }
      }
    }
  };

  function getShift(stageId, shiftId) {
    const catalog = STAGE_SHIFTS[stageId] || STAGE_SHIFTS.stage1;
    return catalog[shiftId] || catalog.noon;
  }

  function formatTrainColumns(stageId, tr, targetScale) {
    const fmt = (sec) => (targetScale === 1 ? formatClock(sec) : formatHHMM(sec));
    const legs = tr.legs;
    const firstLeg = legs[0];
    const lastLeg = legs[legs.length - 1];

    if (stageId === 'stage2') {
      const isDown = tr.dir === 'R';
      const shiraLeg = isDown ? legs[0] : legs[1];
      const kaedeLeg = isDown ? legs[1] : legs[0];
      return {
        col4Text: shiraLeg.isPass ? `通過 ${fmt(shiraLeg.depTime)}` : fmt(shiraLeg.depTime),
        col5Text: kaedeLeg.isPass ? `通過 ${fmt(kaedeLeg.depTime)}` : fmt(kaedeLeg.depTime)
      };
    }
    if (stageId === 'stage5') {
      if (firstLeg.startParked) {
        return { col4Text: `出庫 ${fmt(firstLeg.depTime)}`, col5Text: `始発 ${fmt(lastLeg.depTime)}` };
      }
      if (lastLeg.terminateInTrack) {
        return { col4Text: fmt(firstLeg.arrTime), col5Text: `入換 ${fmt(firstLeg.depTime)}` };
      }
      return { col4Text: firstLeg.isPass ? '通過' : fmt(firstLeg.arrTime), col5Text: fmt(firstLeg.depTime) };
    }
    if (stageId === 'stage7') {
      const sakuraLeg = legs.find((l) => l.station === 'sakura');
      const kaedeLeg = legs.find((l) => l.station === 'kaede');
      return {
        col4Text: sakuraLeg.isPass ? `通過 ${fmt(sakuraLeg.depTime)}` : fmt(sakuraLeg.depTime),
        col5Text: kaedeLeg.isPass ? `通過 ${fmt(kaedeLeg.depTime)}` : fmt(kaedeLeg.depTime)
      };
    }
    if (stageId === 'stage6') {
      const firstMain = firstLeg.startParked ? legs[1] : firstLeg;
      const endDepot = lastLeg.nextBlock === 'ST1' || lastLeg.nextBlock === 'KT3';
      return {
        col4Text: firstLeg.startParked
          ? `出庫 ${fmt(firstLeg.depTime)}`
          : (firstMain.isPass ? `通過 ${fmt(firstMain.depTime)}` : fmt(firstMain.depTime)),
        col5Text: endDepot ? `入庫 ${fmt(lastLeg.depTime)}` : fmt(lastLeg.depTime)
      };
    }
    if (firstLeg.turnback) {
      return {
        col4Text: fmt(firstLeg.arrTime),
        col5Text: `折返 ${fmt(firstLeg.depTime)}`
      };
    }
    return { col4Text: firstLeg.isPass ? '通過' : fmt(firstLeg.arrTime), col5Text: fmt(firstLeg.depTime) };
  }

  // Dynamically scale any stage's generated timetable between 'real' (1:1) and 'game' (compressed 1-hour)
  function buildScheduleForMode(stageId, shiftId, clockMode) {
    const stage = STAGES[stageId] || STAGES.stage1;
    const shift = getShift(stageId, shiftId);
    const rawTrains = shift.build();
    const startSec = shift.startSec;
    const baseScale = stage.clockScale || CLOCK_SCALE;
    const mode = clockMode || stage.defaultClockMode || 'game';
    const targetScale = mode === 'real' ? 1 : (stage.gameClockScale || CLOCK_SCALE);
    const ratio = targetScale / baseScale;

    const scaleTime = (t) => startSec + Math.round((t - startSec) * ratio);
    const scaleDur = (d) => Math.round(d * ratio);

    const trains = rawTrains.map((tr) => {
      const legs = tr.legs.map((lg) => {
        const scaledDep = scaleTime(lg.depTime);
        return {
          ...lg,
          arrTime: scaleTime(lg.arrTime),
          depTime: scaledDep,
          effectiveDepTime: scaledDep,
          dwell: scaleDur(lg.dwell),
          minDwell: scaleDur(lg.minDwell),
          turnback: lg.turnback ? {
            ...lg.turnback,
            minTurnbackSec: Math.max(4, scaleDur(lg.turnback.minTurnbackSec))
          } : null
        };
      });
      const scaled = { ...tr, spawnTime: scaleTime(tr.spawnTime), legs };
      const cols = formatTrainColumns(stageId, scaled, targetScale);
      return { ...scaled, ...cols };
    });

    return {
      shift,
      startSec,
      clockMode: mode,
      clockScale: targetScale,
      trains
    };
  }

  return {
    CLOCK_SCALE,
    STAGE_SHIFTS,
    getShift,
    buildScheduleForMode,
    formatTrainColumns,
    formatClock,
    formatHHMM,
    formatWait
  };
})();
