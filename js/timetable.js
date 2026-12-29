// Stage-Aware Timetables for All 3 Stages (Stage 1 / Stage 2 / Stage 3)
// Each stage has 4 shifts: noon (昼勤務), morning (朝勤務), evening (夕方勤務), random (ランダムダイヤ)

window.TIMETABLE = (function () {
  function formatClock(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(sec / 3600) % 24;
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  }

  function speedFor(type) {
    return type === '特急' ? 1.35 : type === '快速' ? 1.15 : type === '貨物' ? 0.85 : 1.0;
  }

  // ===== Stage 1 Builder (Single Station, Realistic Single-Track Spacing) =====
  function makeStage1Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + cfg.spawnOffset;
    const isPass = !!cfg.isPass;
    const dwell = isPass ? 0 : (cfg.dwell ?? 16);
    const arrTime = spawnTime + Math.round(18 / spd);
    const depTime = isPass ? arrTime + Math.round(6 / spd) : arrTime + dwell + 4;

    return {
      id: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: cfg.dir,
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || (cfg.type === '貨物' ? '貨物側線' : (isPass ? '本線通過' : '1・2番線')),
      col4Text: isPass ? '通過' : formatClock(arrTime),
      col5Text: formatClock(depTime),
      legs: [{
        station: 'shirakaba',
        stationName: '白樺',
        approachTrack: isDown ? 'AT1' : 'AT2',
        homeSignal: isDown ? '1R' : '2L',
        enterThroat: isDown ? '11T' : '12T',
        exitThroat: isDown ? '12T' : '11T',
        nextBlock: isDown ? 'AT2' : 'AT1',
        arrTime,
        depTime,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 10),
        isPass,
        trackRule: cfg.trackRule || (cfg.type === '貨物' ? 'freight' : 'platform')
      }]
    };
  }

  // ===== Stage 2 Builder (2-Station CTC: 白樺 ⇔ BT1 ⇔ 楓川) =====
  function makeStage2Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + cfg.spawnOffset;
    const leg0Pass = !!cfg.leg0Pass;
    const leg1Pass = !!cfg.leg1Pass;
    const leg0Dwell = leg0Pass ? 0 : (cfg.leg0Dwell ?? 15);
    const leg1Dwell = leg1Pass ? 0 : (cfg.leg1Dwell ?? 15);

    const leg0Arr = spawnTime + Math.round(20 / spd);
    const leg0Dep = leg0Pass ? leg0Arr + Math.round(6 / spd) : leg0Arr + leg0Dwell + 4;
    const leg1Arr = leg0Dep + Math.round(28 / spd);
    const leg1Dep = leg1Pass ? leg1Arr + Math.round(6 / spd) : leg1Arr + leg1Dwell + 4;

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
      trackHint: cfg.trackHint || (cfg.type === '貨物' ? '白樺:側線' : (leg0Pass && leg1Pass ? '両駅通過' : '1・2番線')),
      col4Text: shiraPass ? `通過 ${formatClock(shiraDep)}` : formatClock(shiraDep),
      col5Text: kaedePass ? `通過 ${formatClock(kaedeDep)}` : formatClock(kaedeDep),
      legs: isDown
        ? [
            {
              station: 'shirakaba', stationName: '白樺',
              approachTrack: 'AT1', homeSignal: '1R', enterThroat: '11T', exitThroat: '12T', nextBlock: 'BT1',
              arrTime: leg0Arr, depTime: leg0Dep, dwell: leg0Dwell, minDwell: leg0Pass ? 0 : Math.min(leg0Dwell, 10),
              isPass: leg0Pass, trackRule: cfg.shirakabaRule || (cfg.type === '貨物' ? 'freight' : 'platform')
            },
            {
              station: 'kaedegawa', stationName: '楓川',
              approachTrack: 'BT1', homeSignal: '21R', enterThroat: '21T', exitThroat: '22T', nextBlock: 'AT2',
              arrTime: leg1Arr, depTime: leg1Dep, dwell: leg1Dwell, minDwell: leg1Pass ? 0 : Math.min(leg1Dwell, 10),
              isPass: leg1Pass, trackRule: 'platform'
            }
          ]
        : [
            {
              station: 'kaedegawa', stationName: '楓川',
              approachTrack: 'AT2', homeSignal: '22L', enterThroat: '22T', exitThroat: '21T', nextBlock: 'BT1',
              arrTime: leg0Arr, depTime: leg0Dep, dwell: leg0Dwell, minDwell: leg0Pass ? 0 : Math.min(leg0Dwell, 10),
              isPass: leg0Pass, trackRule: 'platform'
            },
            {
              station: 'shirakaba', stationName: '白樺',
              approachTrack: 'BT1', homeSignal: '2L', enterThroat: '12T', exitThroat: '11T', nextBlock: 'AT1',
              arrTime: leg1Arr, depTime: leg1Dep, dwell: leg1Dwell, minDwell: leg1Pass ? 0 : Math.min(leg1Dwell, 10),
              isPass: leg1Pass, trackRule: cfg.shirakabaRule || (cfg.type === '貨物' ? 'freight' : 'platform')
            }
          ]
    };
  }

  // ===== Stage 3 Builder (Double-Track 2面4線＋貨物側線: High-Density Overtaking) =====
  function makeStage3Train(startSec, cfg) {
    const spd = speedFor(cfg.type);
    const isDown = cfg.dir === 'R';
    const spawnTime = startSec + cfg.spawnOffset;
    const isPass = !!cfg.isPass;
    const dwell = isPass ? 0 : (cfg.dwell ?? 16);
    const arrTime = spawnTime + Math.round(18 / spd);
    const depTime = isPass ? arrTime + Math.round(6 / spd) : arrTime + dwell + 4;

    const defaultHint = cfg.type === '貨物'
      ? '貨物側線(5番)'
      : isDown
        ? (isPass ? '1番通過' : (cfg.preferWait ? '2番待避' : '1・2番線'))
        : (isPass ? '4番通過' : (cfg.preferWait ? '3番待避' : '3・4番線'));

    return {
      id: cfg.id,
      type: cfg.type,
      typeClass: cfg.typeClass,
      dir: cfg.dir,
      spawnTime,
      speedMult: spd,
      trackHint: cfg.trackHint || defaultHint,
      col4Text: isPass ? '通過' : formatClock(arrTime),
      col5Text: formatClock(depTime),
      legs: [{
        station: 'sakura',
        stationName: '桜町',
        approachTrack: isDown ? 'AT1D' : 'AT2U',
        homeSignal: isDown ? '1R' : '2L',
        enterThroat: isDown ? '11T' : '14T',
        exitThroat: isDown ? '12T' : '13T',
        nextBlock: isDown ? 'AT2D' : 'AT1U',
        arrTime,
        depTime,
        dwell,
        minDwell: isPass ? 0 : Math.min(dwell, 10),
        isPass,
        trackRule: cfg.trackRule || (cfg.type === '貨物' ? 'freight5' : 'platform')
      }]
    };
  }

  // ===== Per-Stage Shift Catalog =====
  const STAGE_SHIFTS = {
    stage1: {
      noon: {
        id: 'noon', name: '昼勤務', startSec: 12 * 3600,
        build() {
          const s = this.startSec;
          return [
            makeStage1Train(s, { id: '211M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, dwell: 18 }),
            makeStage1Train(s, { id: '212M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 16, dwell: 18 }),
            makeStage1Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnOffset: 74, dwell: 42, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '1003M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 112, isPass: true, trackHint: '1番通過' }),
            makeStage1Train(s, { id: '214M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 138, dwell: 18 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage1Train(s, { id: '101M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, dwell: 16 }),
            makeStage1Train(s, { id: '102M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 16, dwell: 16 }),
            makeStage1Train(s, { id: '4081レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnOffset: 72, dwell: 42, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '103M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 88, dwell: 16 }),
            makeStage1Train(s, { id: '1002M', type: '特急', typeClass: 'express', dir: 'L', spawnOffset: 134, isPass: true, trackHint: '2番通過' }),
            makeStage1Train(s, { id: '105M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 168, dwell: 16 }),
            makeStage1Train(s, { id: '106M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 184, dwell: 16 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage1Train(s, { id: '501M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 4, dwell: 16 }),
            makeStage1Train(s, { id: '502M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 18, dwell: 18 }),
            makeStage1Train(s, { id: '5083レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnOffset: 74, dwell: 44, trackHint: '貨物側線' }),
            makeStage1Train(s, { id: '2007M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 114, isPass: true, trackHint: '1番通過' }),
            makeStage1Train(s, { id: '504M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 144, dwell: 16 }),
            makeStage1Train(s, { id: '505M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 192, dwell: 16 }),
            makeStage1Train(s, { id: '506M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 206, dwell: 16 })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダムダイヤ', startSec: 9 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let lastR = -999, lastL = -999, cursor = 5;
          let dNum = 301, uNum = 302, hasFreight = false;
          for (let i = 0; i < 6; i++) {
            const dir = i % 2 === 0 ? 'R' : 'L';
            if (dir === 'R') { cursor = Math.max(cursor, lastR + 58); lastR = cursor; }
            else { cursor = Math.max(cursor, lastL + 58); lastL = cursor; }
            let kind = (!hasFreight && i === 2) ? 'freight' : (Math.random() < 0.5 ? 'local' : Math.random() < 0.8 ? 'rapid' : 'express');
            if (kind === 'freight') {
              hasFreight = true;
              trains.push(makeStage1Train(s, { id: `${6051 + i}レ`, type: '貨物', typeClass: 'freight', dir, spawnOffset: cursor, dwell: 40, trackHint: '貨物側線' }));
            } else if (kind === 'express') {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage1Train(s, { id: `${3000 + num}M`, type: '特急', typeClass: 'express', dir, spawnOffset: cursor, isPass: true }));
            } else {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage1Train(s, { id: `${num}M`, type: kind === 'rapid' ? '快速' : '普通', typeClass: kind, dir, spawnOffset: cursor, dwell: 16 }));
            }
            cursor += (i % 2 === 0) ? 14 : 46;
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
            makeStage2Train(s, { id: '211M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '212M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 24, leg0Dwell: 16, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '3051レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnOffset: 68, leg0Dwell: 44, leg1Pass: true, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '1003M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 108, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '214M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 128, leg0Dwell: 20, leg1Dwell: 14 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage2Train(s, { id: '101M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '102M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 20, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '103M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 60, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '4081レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnOffset: 78, leg0Pass: true, leg1Dwell: 42, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '1002M', type: '特急', typeClass: 'express', dir: 'L', spawnOffset: 124, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '105M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 146, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '106M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 184, leg0Dwell: 14, leg1Dwell: 14 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage2Train(s, { id: '501M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 4, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '502M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 22, leg0Dwell: 16, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '5083レ', type: '貨物', typeClass: 'freight', dir: 'R', spawnOffset: 62, leg0Dwell: 46, leg1Pass: true, shirakabaRule: 'freight', trackHint: '白樺:側線待避' }),
            makeStage2Train(s, { id: '2007M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 104, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }),
            makeStage2Train(s, { id: '504M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 118, leg0Dwell: 18, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '505M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 164, leg0Dwell: 14, leg1Dwell: 14 }),
            makeStage2Train(s, { id: '506M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 188, leg0Dwell: 14, leg1Dwell: 14 })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダムダイヤ', startSec: 9 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let lastR = -999, lastL = -999, cursor = 5;
          let dNum = 301, uNum = 302, hasFreight = false;
          for (let i = 0; i < 6; i++) {
            const dir = i % 2 === 0 ? 'R' : 'L';
            if (dir === 'R') { cursor = Math.max(cursor, lastR + 48); lastR = cursor; }
            else { cursor = Math.max(cursor, lastL + 48); lastL = cursor; }
            let kind = (!hasFreight && (i === 2 || i === 3)) ? 'freight' : (Math.random() < 0.5 ? 'local' : Math.random() < 0.8 ? 'rapid' : 'express');
            if (kind === 'freight') {
              hasFreight = true;
              const isDown = dir === 'R';
              trains.push(makeStage2Train(s, {
                id: `${6051 + i}レ`, type: '貨物', typeClass: 'freight', dir, spawnOffset: cursor,
                leg0Dwell: isDown ? 42 : 0, leg0Pass: !isDown, leg1Dwell: isDown ? 0 : 42, leg1Pass: isDown,
                shirakabaRule: 'freight', trackHint: '白樺:側線待避'
              }));
            } else if (kind === 'express') {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage2Train(s, { id: `${3000 + num}M`, type: '特急', typeClass: 'express', dir, spawnOffset: cursor, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' }));
            } else {
              const num = dir === 'R' ? (dNum += 2) : (uNum += 2);
              trains.push(makeStage2Train(s, { id: `${num}M`, type: kind === 'rapid' ? '快速' : '普通', typeClass: kind, dir, spawnOffset: cursor, leg0Dwell: 14, leg1Dwell: 14 }));
            }
            cursor += (i % 2 === 0) ? 22 : 36;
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
            // Down: Local waits on 2番線 while Express overtakes on 1番線!
            makeStage3Train(s, { id: '711M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, dwell: 36, preferWait: true }),
            // Up: Simultaneous arrival on double track!
            makeStage3Train(s, { id: '712M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 8, dwell: 36, preferWait: true }),
            makeStage3Train(s, { id: '3001M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 28, isPass: true }),
            makeStage3Train(s, { id: '3002M', type: '特急', typeClass: 'express', dir: 'L', spawnOffset: 34, isPass: true }),
            // Up Freight into 貨物側線 (5T), overtaken by Up Rapid on 4T!
            makeStage3Train(s, { id: '5082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnOffset: 68, dwell: 42 }),
            makeStage3Train(s, { id: '713M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 76, dwell: 16 }),
            makeStage3Train(s, { id: '714M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 94, dwell: 16 })
          ];
        }
      },
      morning: {
        id: 'morning', name: '朝勤務', startSec: 7 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage3Train(s, { id: '801M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, dwell: 34, preferWait: true }),
            makeStage3Train(s, { id: '802M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 6, dwell: 34, preferWait: true }),
            makeStage3Train(s, { id: '3011M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 26, isPass: true }),
            makeStage3Train(s, { id: '3012M', type: '特急', typeClass: 'express', dir: 'L', spawnOffset: 28, isPass: true }),
            makeStage3Train(s, { id: '4082レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnOffset: 56, dwell: 46 }),
            makeStage3Train(s, { id: '803M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 62, dwell: 16 }),
            makeStage3Train(s, { id: '804M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 80, dwell: 16 }),
            makeStage3Train(s, { id: '805M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 96, dwell: 34, preferWait: true }),
            makeStage3Train(s, { id: '3013M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 118, isPass: true }),
            makeStage3Train(s, { id: '806M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 122, dwell: 16 })
          ];
        }
      },
      evening: {
        id: 'evening', name: '夕方勤務', startSec: 17 * 3600 + 30 * 60,
        build() {
          const s = this.startSec;
          return [
            makeStage3Train(s, { id: '901M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 4, dwell: 36, preferWait: true }),
            makeStage3Train(s, { id: '902M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 8, dwell: 16 }),
            makeStage3Train(s, { id: '3021M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 28, isPass: true }),
            makeStage3Train(s, { id: '5084レ', type: '貨物', typeClass: 'freight', dir: 'L', spawnOffset: 40, dwell: 48 }),
            makeStage3Train(s, { id: '903M', type: '快速', typeClass: 'rapid', dir: 'R', spawnOffset: 64, dwell: 16 }),
            makeStage3Train(s, { id: '904M', type: '普通', typeClass: 'local', dir: 'L', spawnOffset: 66, dwell: 36, preferWait: true }),
            makeStage3Train(s, { id: '3022M', type: '特急', typeClass: 'express', dir: 'L', spawnOffset: 90, isPass: true }),
            makeStage3Train(s, { id: '905M', type: '普通', typeClass: 'local', dir: 'R', spawnOffset: 102, dwell: 34, preferWait: true }),
            makeStage3Train(s, { id: '3023M', type: '特急', typeClass: 'express', dir: 'R', spawnOffset: 124, isPass: true }),
            makeStage3Train(s, { id: '906M', type: '快速', typeClass: 'rapid', dir: 'L', spawnOffset: 132, dwell: 16 })
          ];
        }
      },
      random: {
        id: 'random', name: 'ランダムダイヤ', startSec: 9 * 3600,
        build() {
          const s = (8 + Math.floor(Math.random() * 11)) * 3600;
          this.startSec = s;
          const trains = [];
          let downT = 5, upT = 9;
          let dNum = 751, uNum = 752;
          // 4 Down trains + 4 Up trains (including 1 Up freight & overtaking pairs)
          for (let i = 0; i < 4; i++) {
            const isOvertakePair = (i === 0);
            if (isOvertakePair) {
              trains.push(makeStage3Train(s, { id: `${dNum}M`, type: '普通', typeClass: 'local', dir: 'R', spawnOffset: downT, dwell: 34, preferWait: true }));
              dNum += 2;
              downT += 24;
              trains.push(makeStage3Train(s, { id: `${3000 + dNum}M`, type: '特急', typeClass: 'express', dir: 'R', spawnOffset: downT, isPass: true }));
              dNum += 2;
              downT += 36;
              i++;
            } else {
              const rapid = Math.random() < 0.5;
              trains.push(makeStage3Train(s, { id: `${dNum}M`, type: rapid ? '快速' : '普通', typeClass: rapid ? 'rapid' : 'local', dir: 'R', spawnOffset: downT, dwell: 16 }));
              dNum += 2;
              downT += 32;
            }
          }
          for (let i = 0; i < 4; i++) {
            if (i === 1) {
              trains.push(makeStage3Train(s, { id: `6082レ`, type: '貨物', typeClass: 'freight', dir: 'L', spawnOffset: upT, dwell: 42 }));
              upT += 28;
            } else if (i === 2) {
              trains.push(makeStage3Train(s, { id: `${3000 + uNum}M`, type: '特急', typeClass: 'express', dir: 'L', spawnOffset: upT, isPass: true }));
              uNum += 2;
              upT += 30;
            } else {
              const rapid = Math.random() < 0.5;
              trains.push(makeStage3Train(s, { id: `${uNum}M`, type: rapid ? '快速' : '普通', typeClass: rapid ? 'rapid' : 'local', dir: 'L', spawnOffset: upT, dwell: 16 }));
              uNum += 2;
              upT += 32;
            }
          }
          trains.sort((a, b) => a.spawnTime - b.spawnTime);
          return trains;
        }
      }
    }
  };

  function getShift(stageId, shiftId) {
    const catalog = STAGE_SHIFTS[stageId] || STAGE_SHIFTS.stage1;
    return catalog[shiftId] || catalog.noon;
  }

  return {
    STAGE_SHIFTS,
    getShift,
    formatClock
  };
})();
