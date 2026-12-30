// Static Fixed-Shift Timetable Data (Declarative `trains` arrays)
// Expanded at runtime by js/timetable.js via per-stage builders.
// `typeClass` is optional and auto-resolved from `type` when omitted.

window.TIMETABLE_DATA = {
  // ===== Stage 1: 白樺駅（単線・基本） =====
  stage1: {
    noon: {
      id: 'noon',
      name: '昼勤務',
      startSec: 12 * 3600,
      trains: [
        // 先着211M（4分停車で交換待ち） vs 後着212M（1分停車で即発車）— 実物通りの非対称交換！
        { id: '211M', type: '普通', dir: 'R', spawnMin: 1, dwellMin: 4.5 },
        { id: '212M', type: '普通', dir: 'L', spawnMin: 4, dwellMin: 1.5 },
        // 貨物3051レが側線で10分待避、その間に特急1003Mが1番線を通過＆上り214Mと交換！
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 18, dwellMin: 11, trackHint: '貨物側線' },
        { id: '1003M', type: '特急', dir: 'R', spawnMin: 27, isPass: true, trackHint: '1番通過' },
        { id: '214M', type: '普通', dir: 'L', spawnMin: 34, dwellMin: 2 }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務',
      startSec: 7 * 3600 + 30 * 60,
      trains: [
        // 朝ラッシュ（7本/時 — 地方単線近郊のリアルなピーク密度）
        { id: '101M', type: '普通', dir: 'R', spawnMin: 1, dwellMin: 4 },
        { id: '102M', type: '快速', dir: 'L', spawnMin: 4, dwellMin: 1.5 },
        { id: '4082レ', type: '貨物', dir: 'L', spawnMin: 17, dwellMin: 10, trackHint: '貨物側線' },
        { id: '103M', type: '快速', dir: 'R', spawnMin: 22, dwellMin: 2 },
        { id: '1002M', type: '特急', dir: 'L', spawnMin: 32, isPass: true, trackHint: '1番通過' },
        {
          id: '105M', type: '普通', dir: 'R', spawnMin: 41, dwellMin: 6.5,
          turnback: { nextId: '108M', nextDir: 'L', minTurnbackMin: 3 }
        },
        { id: '106M', type: '普通', dir: 'L', spawnMin: 44, dwellMin: 1.5 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務',
      startSec: 17 * 3600 + 30 * 60,
      trains: [
        { id: '501M', type: '快速', dir: 'R', spawnMin: 1, dwellMin: 4 },
        { id: '502M', type: '普通', dir: 'L', spawnMin: 4.5, dwellMin: 1.5 },
        { id: '5083レ', type: '貨物', dir: 'R', spawnMin: 18, dwellMin: 11, trackHint: '貨物側線' },
        { id: '2007M', type: '特急', dir: 'R', spawnMin: 27, isPass: true, trackHint: '1番通過' },
        { id: '504M', type: '快速', dir: 'L', spawnMin: 35, dwellMin: 2 },
        { id: '505M', type: '普通', dir: 'R', spawnMin: 46, dwellMin: 4 },
        { id: '506M', type: '普通', dir: 'L', spawnMin: 49, dwellMin: 1.5 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(貨物)',
      startSec: 1 * 3600,
      trains: [
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 1, dwellMin: 10, trackHint: '貨物側線' },
        { id: '51レ', type: '高速貨物', dir: 'R', spawnMin: 8, isPass: true, trackRule: 'platform', trackHint: '1番通過' },
        { id: '3052レ', type: '貨物', dir: 'L', spawnMin: 15, dwellMin: 3, trackRule: 'platform', trackHint: '1・2番交換' },
        { id: '4082レ', type: '貨物', dir: 'L', spawnMin: 28, dwellMin: 10, trackHint: '貨物側線' },
        { id: '50レ', type: '高速貨物', dir: 'L', spawnMin: 36, isPass: true, trackRule: 'platform', trackHint: '1番通過' },
        { id: '単572レ', type: '単機', dir: 'L', spawnMin: 45, dwellMin: 2, trackRule: 'platform', trackHint: '1・2番線' }
      ]
    }
  },

  // ===== Stage 2: 白樺〜楓川（単線2駅CTC） =====
  stage2: {
    noon: {
      id: 'noon',
      name: '昼勤務',
      startSec: 12 * 3600,
      trains: [
        // 211Mと212Mが楓川でリアルに交換（先着4分・後着1.5分）
        { id: '211M', type: '普通', dir: 'R', spawnMin: 1, leg0DwellMin: 2, leg1DwellMin: 1.5 },
        { id: '212M', type: '普通', dir: 'L', spawnMin: 5, leg0DwellMin: 4.5, leg1DwellMin: 2 },
        // 貨物3051レが白樺貨物側線で11分待避し、特急1003Mが両駅一線スルー通過！
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 17, leg0DwellMin: 11, leg1Pass: true, shirakabaRule: 'freight', trackHint: '白樺:側線待避' },
        { id: '1003M', type: '特急', dir: 'R', spawnMin: 27, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' },
        { id: '214M', type: '普通', dir: 'L', spawnMin: 32, leg0DwellMin: 4.5, leg1DwellMin: 2 }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務',
      startSec: 7 * 3600 + 30 * 60,
      trains: [
        { id: '101M', type: '普通', dir: 'R', spawnMin: 1, leg0DwellMin: 2, leg1DwellMin: 1.5 },
        { id: '102M', type: '快速', dir: 'L', spawnMin: 5, leg0DwellMin: 4, leg1DwellMin: 2 },
        { id: '103M', type: '快速', dir: 'R', spawnMin: 15, leg0DwellMin: 2, leg1DwellMin: 2 },
        { id: '4082レ', type: '貨物', dir: 'L', spawnMin: 19, leg0Pass: true, leg1DwellMin: 10, shirakabaRule: 'freight', trackHint: '白樺:側線待避' },
        { id: '1002M', type: '特急', dir: 'L', spawnMin: 31, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' },
        { id: '105M', type: '普通', dir: 'R', spawnMin: 36, leg0DwellMin: 4, leg1DwellMin: 1.5 },
        { id: '106M', type: '普通', dir: 'L', spawnMin: 45, leg0DwellMin: 2, leg1DwellMin: 2 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務',
      startSec: 17 * 3600 + 30 * 60,
      trains: [
        { id: '501M', type: '快速', dir: 'R', spawnMin: 1, leg0DwellMin: 2, leg1DwellMin: 1.5 },
        { id: '502M', type: '普通', dir: 'L', spawnMin: 5.5, leg0DwellMin: 4.5, leg1DwellMin: 2 },
        { id: '5083レ', type: '貨物', dir: 'R', spawnMin: 15.5, leg0DwellMin: 11, leg1Pass: true, shirakabaRule: 'freight', trackHint: '白樺:側線待避' },
        { id: '2007M', type: '特急', dir: 'R', spawnMin: 26, leg0Pass: true, leg1Pass: true, trackHint: '両駅通過' },
        { id: '504M', type: '快速', dir: 'L', spawnMin: 29.5, leg0DwellMin: 4.5, leg1DwellMin: 2 },
        { id: '505M', type: '普通', dir: 'R', spawnMin: 41, leg0DwellMin: 2, leg1DwellMin: 1.5 },
        { id: '506M', type: '普通', dir: 'L', spawnMin: 47, leg0DwellMin: 2, leg1DwellMin: 2 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(貨物)',
      startSec: 1 * 3600,
      trains: [
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 1, leg0DwellMin: 11, leg1DwellMin: 2, shirakabaRule: 'freight', trackHint: '白樺:側線待避' },
        { id: '51レ', type: '高速貨物', dir: 'R', spawnMin: 9, leg0Pass: true, leg1Pass: true, shirakabaRule: 'platform', trackHint: '両駅通過' },
        { id: '3052レ', type: '貨物', dir: 'L', spawnMin: 14, leg0DwellMin: 4, leg1DwellMin: 2, shirakabaRule: 'platform', trackHint: '楓川・白樺交換' },
        { id: '4082レ', type: '貨物', dir: 'L', spawnMin: 28, leg0Pass: true, leg1DwellMin: 10, shirakabaRule: 'freight', trackHint: '白樺:側線待避' },
        { id: '50レ', type: '高速貨物', dir: 'L', spawnMin: 37, leg0Pass: true, leg1Pass: true, shirakabaRule: 'platform', trackHint: '両駅通過' }
      ]
    }
  },

  // ===== Stage 3: 桜町ターミナル（複線2面4線） =====
  stage3: {
    noon: {
      id: 'noon',
      name: '昼勤務',
      startSec: 12 * 3600,
      trains: [
        // 折り返し運用: 下り普通 711M が2番線到着(12:06) → 上り特急 3002M(12:11通過)を先に通した後、
        // 同一編成で折り返し上り普通 718M(12:15発)として西方面へ出発！
        // 712M(3番線待避)は718M進出後の12:20発で、全列車が無理なく定時運行可能。
        {
          id: '711M', type: '普通', dir: 'R', spawnMin: 1, dwellMin: 9,
          turnback: { nextId: '718M', nextDir: 'L', minTurnbackMin: 4.5, requiredTrack: '2T' }
        },
        { id: '712M', type: '普通', dir: 'L', spawnMin: 3, dwellMin: 12, preferWait: true },
        { id: '3001M', type: '特急', dir: 'R', spawnMin: 6.5, isPass: true },
        { id: '3002M', type: '特急', dir: 'L', spawnMin: 7.5, isPass: true },
        { id: '5082レ', type: '貨物', dir: 'L', spawnMin: 18, dwellMin: 10 },
        { id: '713M', type: '快速', dir: 'R', spawnMin: 19, dwellMin: 2.5 },
        { id: '714M', type: '快速', dir: 'L', spawnMin: 25, dwellMin: 2.5 }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務',
      startSec: 7 * 3600 + 30 * 60,
      trains: [
        { id: '801M', type: '普通', dir: 'R', spawnMin: 1, dwellMin: 8, preferWait: true },
        { id: '802M', type: '普通', dir: 'L', spawnMin: 1.5, dwellMin: 8, preferWait: true },
        { id: '3011M', type: '特急', dir: 'R', spawnMin: 6.5, isPass: true },
        { id: '3012M', type: '特急', dir: 'L', spawnMin: 7, isPass: true },
        { id: '4082レ', type: '貨物', dir: 'L', spawnMin: 14, dwellMin: 11 },
        { id: '803M', type: '快速', dir: 'R', spawnMin: 15.5, dwellMin: 2.5 },
        { id: '804M', type: '快速', dir: 'L', spawnMin: 20, dwellMin: 2.5 },
        {
          id: '805M', type: '普通', dir: 'R', spawnMin: 24, dwellMin: 8.5,
          turnback: { nextId: '808M', nextDir: 'L', minTurnbackMin: 4, requiredTrack: '2T' }
        },
        { id: '3013M', type: '特急', dir: 'R', spawnMin: 29.5, isPass: true },
        { id: '806M', type: '普通', dir: 'L', spawnMin: 30.5, dwellMin: 2.5 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務',
      startSec: 17 * 3600 + 30 * 60,
      trains: [
        {
          id: '901M', type: '普通', dir: 'R', spawnMin: 1, dwellMin: 9,
          turnback: { nextId: '908M', nextDir: 'L', minTurnbackMin: 4.5, requiredTrack: '2T' }
        },
        { id: '902M', type: '快速', dir: 'L', spawnMin: 2, dwellMin: 2.5 },
        { id: '3021M', type: '特急', dir: 'R', spawnMin: 7, isPass: true },
        { id: '5084レ', type: '貨物', dir: 'L', spawnMin: 10, dwellMin: 11 },
        { id: '903M', type: '快速', dir: 'R', spawnMin: 16, dwellMin: 2.5 },
        { id: '904M', type: '普通', dir: 'L', spawnMin: 16.5, dwellMin: 8.5, preferWait: true },
        { id: '3022M', type: '特急', dir: 'L', spawnMin: 22.5, isPass: true },
        { id: '905M', type: '普通', dir: 'R', spawnMin: 25.5, dwellMin: 8, preferWait: true },
        { id: '3023M', type: '特急', dir: 'R', spawnMin: 31, isPass: true },
        { id: '906M', type: '快速', dir: 'L', spawnMin: 33, dwellMin: 2.5 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(貨物)',
      startSec: 1 * 3600,
      trains: [
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 1, dwellMin: 8, trackRule: 'platform', trackHint: '2番待避' },
        { id: '5082レ', type: '貨物', dir: 'L', spawnMin: 2, dwellMin: 10, trackHint: '貨物側線(5番)' },
        { id: '51レ', type: '高速貨物', dir: 'R', spawnMin: 6.5, isPass: true, trackRule: 'platform', trackHint: '1番通過' },
        { id: '50レ', type: '高速貨物', dir: 'L', spawnMin: 8, isPass: true, trackRule: 'platform', trackHint: '4番通過' },
        { id: '4084レ', type: '貨物', dir: 'L', spawnMin: 16, dwellMin: 9, trackHint: '貨物側線(5番)' },
        { id: '2053レ', type: '高速貨物', dir: 'R', spawnMin: 18, isPass: true, trackRule: 'platform', trackHint: '1番通過' },
        { id: '2054レ', type: '高速貨物', dir: 'L', spawnMin: 22, isPass: true, trackRule: 'platform', trackHint: '4番通過' },
        { id: '単571レ', type: '単機', dir: 'R', spawnMin: 25, dwellMin: 2, trackRule: 'platform', trackHint: '1・2番線' }
      ]
    }
  },

  // ===== Stage 4: 中央ジャンクション（実時間1:1・分岐） =====
  stage4: {
    noon: {
      id: 'noon',
      name: '昼勤務(実時間)',
      startSec: 12 * 3600,
      trains: [
        { id: '1201M', type: '普通', routeType: 'down_main', spawnSec: 4, dwellSec: 36, preferWait: true },
        {
          id: '702M', type: '普通', routeType: 'up_branch', spawnSec: 10, dwellSec: 26,
          turnback: { nextId: '705M', nextDir: 'R', minTurnbackSec: 14, requiredTrack: '3T', nextBlock: 'AT3B', exitThroat: '15T' }
        },
        { id: '3001M', type: '特急', routeType: 'down_main', spawnSec: 28, isPass: true },
        // 本線＋支線の併合連結: 1202M(東本線→4番)が先着連結待ち → 704M(山手支線→⚡誘導信号で4番進入)が併合！
        {
          id: '1202M', type: '快速', routeType: 'up_main', spawnSec: 48, dwellSec: 48,
          trackHint: '4番着・704M連結待',
          coupleWait: { partnerId: '704M', mergedId: '1202M(併合)', mergedHint: '4番発 → 西本線(併合)', couplePrepSec: 6, requiredTrack: '4T' }
        },
        {
          id: '704M', type: '普通', routeType: 'up_branch', spawnSec: 68, dwellSec: 12,
          trackHint: '⚡誘導→4番(1202M連結)',
          coupleJoin: { targetId: '1202M' }
        },
        { id: '703M', type: '普通', routeType: 'down_branch', spawnSec: 96, dwellSec: 22 },
        { id: '5082レ', type: '貨物', routeType: 'up_main', spawnSec: 108, dwellSec: 42 },
        { id: '3002M', type: '特急', routeType: 'up_main', spawnSec: 124, isPass: true }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務(実時間)',
      startSec: 8 * 3600 + 10 * 60,
      trains: [
        { id: '801M', type: '普通', routeType: 'down_main', spawnSec: 4, dwellSec: 34, preferWait: true },
        { id: '802M', type: '普通', routeType: 'up_main', spawnSec: 6, dwellSec: 34, preferWait: true },
        {
          id: '712M', type: '普通', routeType: 'up_branch', spawnSec: 14, dwellSec: 26,
          turnback: { nextId: '715M', nextDir: 'R', minTurnbackSec: 14, requiredTrack: '3T', nextBlock: 'AT3B', exitThroat: '15T' }
        },
        { id: '3011M', type: '特急', routeType: 'down_main', spawnSec: 26, isPass: true },
        { id: '3012M', type: '特急', routeType: 'up_main', spawnSec: 30, isPass: true },
        { id: '713M', type: '普通', routeType: 'down_branch', spawnSec: 52, dwellSec: 22 },
        { id: '4082レ', type: '貨物', routeType: 'up_main', spawnSec: 60, dwellSec: 48 },
        { id: '803M', type: '快速', routeType: 'down_main', spawnSec: 78, dwellSec: 18 },
        { id: '804M', type: '快速', routeType: 'up_main', spawnSec: 86, dwellSec: 18 },
        { id: '714M', type: '普通', routeType: 'up_branch', spawnSec: 108, dwellSec: 20 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務(実時間)',
      startSec: 18 * 3600,
      trains: [
        { id: '901M', type: '普通', routeType: 'down_branch', spawnSec: 4, dwellSec: 22 },
        { id: '902M', type: '普通', routeType: 'up_main', spawnSec: 8, dwellSec: 36, preferWait: true },
        { id: '903M', type: '普通', routeType: 'down_main', spawnSec: 26, dwellSec: 34, preferWait: true },
        { id: '3022M', type: '特急', routeType: 'up_main', spawnSec: 32, isPass: true },
        { id: '3021M', type: '特急', routeType: 'down_main', spawnSec: 48, isPass: true },
        {
          id: '722M', type: '普通', routeType: 'up_branch', spawnSec: 56, dwellSec: 26,
          turnback: { nextId: '725M', nextDir: 'R', minTurnbackSec: 14, requiredTrack: '3T', nextBlock: 'AT3B', exitThroat: '15T' }
        },
        { id: '5084レ', type: '貨物', routeType: 'up_main', spawnSec: 68, dwellSec: 46 },
        { id: '723M', type: '普通', routeType: 'down_branch', spawnSec: 88, dwellSec: 22 },
        { id: '904M', type: '快速', routeType: 'up_main', spawnSec: 96, dwellSec: 18 },
        { id: '905M', type: '快速', routeType: 'down_main', spawnSec: 112, dwellSec: 18 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(貨物)',
      startSec: 1 * 3600,
      trains: [
        { id: '3051レ', type: '貨物', routeType: 'down_main', spawnSec: 4, dwellSec: 34, trackRule: 'platform', trackHint: '2番待避 → 東本線' },
        { id: '5082レ', type: '貨物', routeType: 'up_main', spawnSec: 8, dwellSec: 44, trackHint: '貨物側線(6番)' },
        { id: '6052レ', type: '貨物', routeType: 'up_branch', spawnSec: 16, dwellSec: 22, trackRule: 'platform', trackHint: '支線入 → 3・4番' },
        { id: '51レ', type: '高速貨物', routeType: 'down_main', spawnSec: 28, isPass: true, trackRule: 'platform', trackHint: '1番通過 → 東本線' },
        { id: '50レ', type: '高速貨物', routeType: 'up_main', spawnSec: 34, isPass: true, trackRule: 'platform', trackHint: '5番通過 → 西本線' },
        { id: '6053レ', type: '貨物', routeType: 'down_branch', spawnSec: 58, dwellSec: 22, trackRule: 'platform', trackHint: '2・3番 → 支線発▶' },
        { id: '4084レ', type: '貨物', routeType: 'up_main', spawnSec: 72, dwellSec: 40, trackHint: '貨物側線(6番)' },
        { id: '2053レ', type: '高速貨物', routeType: 'down_main', spawnSec: 94, isPass: true, trackRule: 'platform', trackHint: '1番通過 → 東本線' }
      ]
    }
  },

  // ===== Stage 5: 新川操車場駅（入換・出庫・入庫） =====
  stage5: {
    noon: {
      id: 'noon',
      name: '昼勤務(入換)',
      startSec: 12 * 3600,
      trains: [
        // 留置1番に停車中の始発用編成：引上線→2/3番線→西上りへ出庫！
        { id: '回101M', type: '回送', mode: 'pullout_depot', spawnSec: 8 },
        // 本線の下り特急通過 & 上り普通
        { id: '3001M', type: '特急', mode: 'main_down', spawnSec: 18, isPass: true },
        { id: '1402M', type: '普通', mode: 'main_up', spawnSec: 32, dwellSec: 18 },
        // 当駅止まりの普通：2/3番線到着→引上線→留置1番へ入庫！
        { id: '1403M', type: '当駅止', mode: 'putaway_depot', spawnSec: 52, dwellSec: 16 },
        // 貨物列車：2/3番線到着→引上線→貨物仕訳線(FT1)へ入庫！
        { id: '5081レ', type: '貨物', mode: 'putaway_freight', spawnSec: 86, dwellSec: 16 },
        { id: '3002M', type: '特急', mode: 'main_up', spawnSec: 94, isPass: true }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務(出庫ラッシュ)',
      startSec: 7 * 3600 + 30 * 60,
      trains: [
        // 留置1番＆貨物仕訳線の両方に車両が待機中！順番に出庫入換！
        { id: '回201M', type: '回送', mode: 'pullout_depot', spawnSec: 6 },
        { id: '4082レ', type: '貨物', mode: 'pullout_freight', spawnSec: 46 },
        { id: '3011M', type: '特急', mode: 'main_down', spawnSec: 16, isPass: true },
        { id: '1502M', type: '快速', mode: 'main_up', spawnSec: 26, dwellSec: 16 },
        { id: '1503M', type: '当駅止', mode: 'putaway_depot', spawnSec: 62, dwellSec: 16 },
        { id: '3012M', type: '特急', mode: 'main_up', spawnSec: 78, isPass: true },
        { id: '1505M', type: '普通', mode: 'main_down', spawnSec: 96, dwellSec: 18 },
        { id: '5083レ', type: '貨物', mode: 'putaway_freight', spawnSec: 112, dwellSec: 16 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務(入庫ラッシュ)',
      startSec: 18 * 3600,
      trains: [
        { id: '回501M', type: '回送', mode: 'pullout_depot', spawnSec: 8 },
        { id: '1801M', type: '快速', mode: 'main_down', spawnSec: 14, dwellSec: 16 },
        { id: '1802M', type: '普通', mode: 'main_up', spawnSec: 28, dwellSec: 18 },
        { id: '1803M', type: '当駅止', mode: 'putaway_depot', spawnSec: 46, dwellSec: 16 },
        { id: '3021M', type: '特急', mode: 'main_down', spawnSec: 66, isPass: true },
        { id: '5085レ', type: '貨物', mode: 'putaway_freight', spawnSec: 78, dwellSec: 16 },
        { id: '3022M', type: '特急', mode: 'main_up', spawnSec: 94, isPass: true },
        { id: '1805M', type: '快速', mode: 'main_down', spawnSec: 108, dwellSec: 16 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(貨物操車)',
      startSec: 1 * 3600,
      trains: [
        { id: '4082レ', type: '貨物', mode: 'pullout_freight', spawnSec: 8 },
        { id: '51レ', type: '高速貨物', mode: 'main_down', spawnSec: 18, isPass: true },
        { id: '50レ', type: '高速貨物', mode: 'main_up', spawnSec: 34, isPass: true },
        // 入換機関車連結: 本線貨物5081レ(2/3番着・連結待)へ、留置1番の入換機(入換DE10)が引上線経由→⚡誘導信号で連結し、貨物仕訳線へ入換入庫！
        {
          id: '5081レ', type: '貨物', mode: 'putaway_freight', spawnSec: 34, dwellSec: 36,
          trackHint: '2/3番着・入換機連結待',
          coupleWait: { partnerId: '入換DE10', mergedId: '入換5081レ', mergedHint: '入換機牽引→引上→貨物仕訳線', couplePrepSec: 5, allowedTracks: ['2T', '3T'] }
        },
        {
          id: '入換DE10', type: '入換機', mode: 'pullout_depot', spawnSec: 42,
          trackHint: '留置1→引上→⚡誘導で連結',
          coupleJoin: { targetId: '5081レ' }
        },
        { id: '2053レ', type: '高速貨物', mode: 'main_down', spawnSec: 80, isPass: true },
        { id: '2054レ', type: '高速貨物', mode: 'main_up', spawnSec: 98, isPass: true }
      ]
    }
  },

  // ===== Stage 6: あおば渓谷線（3駅・入換・ゆったり） =====
  stage6: {
    noon: {
      id: 'noon',
      name: '昼勤務(ゆったり)',
      startSec: 12 * 3600,
      trains: [
        // 桜町車庫(ST1)からゆったり出庫 → 桜2番 → 白樺 → 楓川 → 青葉へ
        { id: '回101D', type: '普通', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', d0: 2, d1: 3, d2: 2 },
        // 青葉から上り普通 → 白樺で回101Dと交換 → 桜2番 → 桜町車庫(ST1)へ入庫！
        { id: '202D', type: '普通', dir: 'L', spawnMin: 5, endInDepot: 'ST1', d0: 2, d1: 3.5, d2: 2 },
        // のんびり貨物列車 → 白樺貨物側線で10分待避 → 楓2番 → 楓川留置線(KT3)へ入庫！
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 16, endInDepot: 'KT3', d0: 2, d1: 11, d2: 2 },
        // 観光特急：全3駅を1番線一線スルー通過！
        { id: '1003D', type: '特急', dir: 'R', spawnMin: 28, isPassAll: true }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務(ゆったり)',
      startSec: 7 * 3600 + 30 * 60,
      trains: [
        { id: '回111D', type: '普通', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', d0: 2, d1: 3, d2: 2 },
        { id: '回112D', type: '普通', dir: 'L', spawnMin: 3, startFromDepot: 'KT3', d0: 2, d1: 4, d2: 2 },
        { id: '1001D', type: '特急', dir: 'R', spawnMin: 18, isPassAll: true },
        { id: '214D', type: '快速', dir: 'L', spawnMin: 24, endInDepot: 'ST1', d0: 2, d1: 3, d2: 2 },
        { id: '3053レ', type: '貨物', dir: 'R', spawnMin: 34, endInDepot: 'KT3', d0: 2, d1: 8, d2: 2 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務(ゆったり)',
      startSec: 17 * 3600 + 30 * 60,
      trains: [
        { id: '501D', type: '普通', dir: 'R', spawnMin: 1, endInDepot: 'KT3', d0: 2, d1: 3.5, d2: 2 },
        { id: '502D', type: '普通', dir: 'L', spawnMin: 4, endInDepot: 'ST1', d0: 2, d1: 3, d2: 2 },
        { id: '3055レ', type: '貨物', dir: 'R', spawnMin: 18, d0: 2, d1: 10, d2: 2 },
        { id: '1006D', type: '特急', dir: 'L', spawnMin: 26, isPassAll: true },
        { id: '505D', type: '普通', dir: 'R', spawnMin: 38, endInDepot: 'KT3', d0: 2, d1: 2.5, d2: 2 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(深夜貨物)',
      startSec: 1 * 3600,
      trains: [
        // 3051レ: 桜町車庫出庫 → 白樺貨物側線で14分待避（51レの通過を待ってから楓川へ、KT3入庫）
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 1, startFromDepot: 'ST1', endInDepot: 'KT3', d0: 2, d1: 14, d2: 2 },
        // 51レ: 下り高速貨物（3051レが白樺側線へ入った後に3駅完全無停車通過！）
        { id: '51レ', type: '高速貨物', dir: 'R', spawnMin: 13, isPassAll: true },
        // 3052レ: 上り貨物（51レ通過後に楓川発・3051レと交換 → 白樺貨物側線で11分待避 → 桜町車庫ST1入庫）
        { id: '3052レ', type: '貨物', dir: 'L', spawnMin: 28, endInDepot: 'ST1', d0: 2, d1: 11, d2: 2 },
        // 50レ: 上り高速貨物（3052レが白樺側線へ入った後に3駅完全無停車通過！）
        { id: '50レ', type: '高速貨物', dir: 'L', spawnMin: 40, isPassAll: true }
      ]
    }
  },

  // ===== Stage 7: あおば本線（単線5駅CTC・棒線駅あり） =====
  stage7: {
    noon: {
      id: 'noon',
      name: '昼勤務(5駅CTC)',
      startSec: 12 * 3600,
      trains: [
        // 下り普通221Dと上り普通222Dが白樺で交換（各々、森の里・渓谷口の棒線駅に自動停車！）
        { id: '221D', type: '普通', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 },
        { id: '222D', type: '普通', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 },
        // 貨物3051レが白樺貨物側線で14分待避 → 下り特急1003Dが棒線2駅含む5駅全通過！
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 16, d0: 2, d1: 14, d2: 2 },
        { id: '1003D', type: '特急', dir: 'R', spawnMin: 28, isPassAll: true },
        // 上り普通224Dが楓川で3051レと交換し全5駅を走る
        { id: '224D', type: '普通', dir: 'L', spawnMin: 39, d0: 2, d1: 2.5, d2: 2 }
      ]
    },
    morning: {
      id: 'morning',
      name: '朝勤務(5駅CTC)',
      startSec: 7 * 3600 + 30 * 60,
      trains: [
        { id: '121D', type: '普通', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 },
        { id: '122D', type: '普通', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 },
        { id: '4082レ', type: '貨物', dir: 'L', spawnMin: 16, d0: 2, d1: 14, d2: 2 },
        { id: '1002D', type: '特急', dir: 'L', spawnMin: 28, isPassAll: true },
        { id: '123D', type: '普通', dir: 'R', spawnMin: 38, d0: 2, d1: 2.5, d2: 2 }
      ]
    },
    evening: {
      id: 'evening',
      name: '夕方勤務(5駅CTC)',
      startSec: 17 * 3600 + 30 * 60,
      trains: [
        { id: '521D', type: '普通', dir: 'R', spawnMin: 1, d0: 2, d1: 3.5, d2: 2 },
        { id: '522D', type: '普通', dir: 'L', spawnMin: 2, d0: 2, d1: 2.5, d2: 2 },
        { id: '5083レ', type: '貨物', dir: 'R', spawnMin: 16, d0: 2, d1: 14, d2: 2 },
        { id: '2007D', type: '特急', dir: 'R', spawnMin: 28, isPassAll: true },
        { id: '524D', type: '普通', dir: 'L', spawnMin: 39, d0: 2, d1: 2.5, d2: 2 }
      ]
    },
    night: {
      id: 'night',
      name: '夜勤務(深夜貨物)',
      startSec: 1 * 3600,
      trains: [
        { id: '3051レ', type: '貨物', dir: 'R', spawnMin: 1, d0: 2, d1: 14, d2: 2 },
        { id: '51レ', type: '高速貨物', dir: 'R', spawnMin: 13, isPassAll: true },
        { id: '3052レ', type: '貨物', dir: 'L', spawnMin: 28, d0: 2, d1: 12, d2: 2 },
        { id: '50レ', type: '高速貨物', dir: 'L', spawnMin: 40, isPassAll: true }
      ]
    }
  }
};
