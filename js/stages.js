// All 3 Playable Stages for the Electronic Interlocking Panel Game:
//   Stage 1: 白樺駅 — 単線2面2線＋貨物側線（基本編・現実的な単線間隔）
//   Stage 2: 白樺〜楓川 — 単線2駅CTC連繋（応用編・駅間単線閉そくBT1）
//   Stage 3: 桜町ターミナル — 複線2面4線＋貨物側線（上級編・高密度＆緩急追抜き）

window.STAGES = (function () {
  // =========================================================================
  // STAGE 1: 白樺駅（単線2面2線＋貨物側線 — 基本編）
  // =========================================================================
  const STAGE1 = {
    id: 'stage1',
    badge: 'Stage 1',
    clockScale: 15,
    gameClockScale: 15,
    defaultClockMode: 'game',
    name: '白樺駅（単線・基本）',
    fullTitle: '白樺駅 電子連動制御盤',
    subtitle: 'Stage 1 ｜ 単線2面2線＋貨物側線（基本編）',
    desc: '単線2面2線＋貨物側線の標準駅。無理のない単線間隔で、行き違いと貨物待避の基本を学べます。',
    diffLabel: '基本',
    diffClass: 'diff-normal',
    viewBox: '0 0 1240 430',
    vbW: 1240,
    vbH: 430,
    approachLabels: { down: '下り接近 (桜町方)', up: '上り接近 (楓川方)' },
    timetableHeaders: {
      title: '運転ダイヤ（白樺駅 発着予定）',
      meta: '下り: 桜町→白樺→楓川 ／ 上り: 楓川→白樺→桜町',
      col4: '到着',
      col5: '発車'
    },
    boardDecor: {
      stationPlates: [{ cx: 620, w: 296, text: '白 樺 駅  連 動 表 示 盤' }],
      dirPlates: [
        { x: 38, y: 22, w: 182, text: '◀ 上り方（桜町駅・単線）' },
        { x: 1020, y: 22, w: 182, text: '下り方（楓川駅・単線） ▶' }
      ],
      extraLabels: [],
      platforms: [
        { x: 475, y: 76, w: 290, h: 36, labelW: 148, title: '1番ホーム（旅客）', isFreight: false },
        { x: 475, y: 172, w: 290, h: 36, labelW: 148, title: '2番ホーム（旅客）', isFreight: false },
        { x: 475, y: 350, w: 290, h: 36, labelW: 148, title: '貨物側線（待避用）', isFreight: true }
      ],
      joints: [
        [240, 140], [420, 140], [420, 235], [420, 330],
        [820, 140], [820, 235], [820, 330], [1000, 140]
      ]
    },
    leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '下り場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-1T', title: '4L / 3R', sub: '1番線出発', leftSig: '4L', rightSig: '3R' },
        { id: 'LVR-2T', title: '6L / 5R', sub: '2番線出発', leftSig: '6L', rightSig: '5R' },
        { id: 'LVR-3T', title: '8L / 7R', sub: '側線出発', leftSig: '8L', rightSig: '7R' },
        { id: 'LVR-2L', title: '2L', sub: '上り場内', leftSig: '2L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '西本線' },
        { id: '13', sub: '西側線' },
        { id: '12', sub: '東本線' },
        { id: '14', sub: '東側線' }
      ]
    },
    TRACKS: {
      AT1: {
        id: 'AT1', name: '桜町方接近軌道（AT1）', shortName: 'AT1', isApproach: true,
        segments: [{ x1: 30, y1: 140, x2: 240, y2: 140 }], labelPos: { x: 135, y: 162 }
      },
      '11T': {
        id: '11T', name: '西転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 240, y1: 140, x2: 420, y2: 140, branch: '1T' },
          { x1: 275, y1: 140, x2: 345, y2: 235, branch: '23T' },
          { x1: 345, y1: 235, x2: 420, y2: 235, branch: '2T' },
          { x1: 345, y1: 235, x2: 420, y2: 330, branch: '3T' }
        ],
        labelPos: { x: 292, y: 118 }
      },
      '1T': {
        id: '1T', name: '1番線（1T）', shortName: '1番線', isPlatform: true,
        segments: [{ x1: 420, y1: 140, x2: 820, y2: 140 }], labelPos: { x: 505, y: 158 }
      },
      '2T': {
        id: '2T', name: '2番線（2T）', shortName: '2番線', isPlatform: true,
        segments: [{ x1: 420, y1: 235, x2: 820, y2: 235 }], labelPos: { x: 505, y: 253 }
      },
      '3T': {
        id: '3T', name: '貨物側線（3T）', shortName: '貨物側線', isFreight: true,
        segments: [{ x1: 420, y1: 330, x2: 820, y2: 330 }], labelPos: { x: 505, y: 315 }
      },
      '12T': {
        id: '12T', name: '東転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 820, y1: 140, x2: 1000, y2: 140, branch: '1T' },
          { x1: 895, y1: 235, x2: 965, y2: 140, branch: '23T' },
          { x1: 820, y1: 235, x2: 895, y2: 235, branch: '2T' },
          { x1: 820, y1: 330, x2: 895, y2: 235, branch: '3T' }
        ],
        labelPos: { x: 948, y: 118 }
      },
      AT2: {
        id: 'AT2', name: '楓川方接近軌道（AT2）', shortName: 'AT2', isApproach: true,
        segments: [{ x1: 1000, y1: 140, x2: 1210, y2: 140 }], labelPos: { x: 1105, y: 162 }
      }
    },
    TURNOUTS: {
      '11': { id: '11', name: '11号転てつ器', track: '11T', x: 275, y: 140, normalEnd: { x: 303, y: 140 }, reverseEnd: { x: 295, y: 167 }, labelPos: { x: 268, y: 163 } },
      '13': { id: '13', name: '13号転てつ器', track: '11T', x: 345, y: 235, normalEnd: { x: 373, y: 235 }, reverseEnd: { x: 365, y: 260 }, labelPos: { x: 330, y: 256 } },
      '12': { id: '12', name: '12号転てつ器', track: '12T', x: 965, y: 140, normalEnd: { x: 937, y: 140 }, reverseEnd: { x: 945, y: 167 }, labelPos: { x: 972, y: 163 } },
      '14': { id: '14', name: '14号転てつ器', track: '12T', x: 895, y: 235, normalEnd: { x: 867, y: 235 }, reverseEnd: { x: 875, y: 260 }, labelPos: { x: 910, y: 256 } }
    },
    SIGNALS: {
      '1R': { id: '1R', name: '1R 下り場内', shortRole: '下り場内', kind: 'home', dir: 'R', track: 'AT1', x: 232, y: 120, btnPos: { x: 204, y: 66 }, btnLabel: '1R▶' },
      '2L': { id: '2L', name: '2L 上り場内', shortRole: '上り場内', kind: 'home', dir: 'L', track: 'AT2', x: 1008, y: 120, btnPos: { x: 1036, y: 66 }, btnLabel: '◀2L' },
      '4L': { id: '4L', name: '4L 1番上り出発', shortRole: '1番上り発', kind: 'departure', dir: 'L', track: '1T', x: 446, y: 122, btnPos: { x: 422, y: 80 }, btnLabel: '◀4L' },
      '3R': { id: '3R', name: '3R 1番下り出発', shortRole: '1番下り発', kind: 'departure', dir: 'R', track: '1T', x: 794, y: 122, btnPos: { x: 818, y: 80 }, btnLabel: '3R▶' },
      '6L': { id: '6L', name: '6L 2番上り出発', shortRole: '2番上り発', kind: 'departure', dir: 'L', track: '2T', x: 446, y: 217, btnPos: { x: 422, y: 177 }, btnLabel: '◀6L' },
      '5R': { id: '5R', name: '5R 2番下り出発', shortRole: '2番下り発', kind: 'departure', dir: 'R', track: '2T', x: 794, y: 217, btnPos: { x: 818, y: 177 }, btnLabel: '5R▶' },
      '8L': { id: '8L', name: '8L 側線上り出発', shortRole: '側線上り発', kind: 'departure', dir: 'L', track: '3T', x: 446, y: 312, btnPos: { x: 422, y: 274 }, btnLabel: '◀8L' },
      '7R': { id: '7R', name: '7R 側線下り出発', shortRole: '側線下り発', kind: 'departure', dir: 'R', track: '3T', x: 794, y: 312, btnPos: { x: 818, y: 274 }, btnLabel: '7R▶' }
    },
    EXIT_BUTTONS: {
      'EXIT-1T': { id: 'EXIT-1T', label: '1番着', targetTrack: '1T', x: 706, y: 94 },
      'EXIT-2T': { id: 'EXIT-2T', label: '2番着', targetTrack: '2T', x: 706, y: 190 },
      'EXIT-3T': { id: 'EXIT-3T', label: '側線着', targetTrack: '3T', x: 706, y: 368 },
      'EXIT-UP': { id: 'EXIT-UP', label: '◀上り発', targetTrack: 'AT1', x: 92, y: 92 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '下り発▶', targetTrack: 'AT2', x: 1148, y: 92 }
    },
    ROUTES: {
      '1R-1T': { id: '1R-1T', name: '1R → 1番線', signal: '1R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: '1T', lockedTracks: ['11T', '1T'], turnouts: { '11': 'N' }, polyline: [[240, 140], [420, 140], [820, 140]] },
      '1R-2T': { id: '1R-2T', name: '1R → 2番線', signal: '1R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: '2T', lockedTracks: ['11T', '2T'], turnouts: { '11': 'R', '13': 'N' }, polyline: [[240, 140], [275, 140], [345, 235], [420, 235], [820, 235]] },
      '1R-3T': { id: '1R-3T', name: '1R → 貨物側線', signal: '1R', exitBtn: 'EXIT-3T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: '3T', lockedTracks: ['11T', '3T'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[240, 140], [275, 140], [345, 235], [420, 330], [820, 330]] },
      '2L-1T': { id: '2L-1T', name: '2L → 1番線', signal: '2L', exitBtn: 'EXIT-1T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '12T', destTrack: '1T', lockedTracks: ['12T', '1T'], turnouts: { '12': 'N' }, polyline: [[1000, 140], [820, 140], [420, 140]] },
      '2L-2T': { id: '2L-2T', name: '2L → 2番線', signal: '2L', exitBtn: 'EXIT-2T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '12T', destTrack: '2T', lockedTracks: ['12T', '2T'], turnouts: { '12': 'R', '14': 'N' }, polyline: [[1000, 140], [965, 140], [895, 235], [820, 235], [420, 235]] },
      '2L-3T': { id: '2L-3T', name: '2L → 貨物側線', signal: '2L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '12T', destTrack: '3T', lockedTracks: ['12T', '3T'], turnouts: { '12': 'R', '14': 'R' }, polyline: [[1000, 140], [965, 140], [895, 235], [820, 330], [420, 330]] },
      '3R-DOWN': { id: '3R-DOWN', name: '3R → 下り方（楓川方）', signal: '3R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '12T', destTrack: 'AT2', lockedTracks: ['12T', 'AT2'], turnouts: { '12': 'N' }, polyline: [[820, 140], [1000, 140], [1210, 140]] },
      '5R-DOWN': { id: '5R-DOWN', name: '5R → 下り方（楓川方）', signal: '5R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '12T', destTrack: 'AT2', lockedTracks: ['12T', 'AT2'], turnouts: { '12': 'R', '14': 'N' }, polyline: [[820, 235], [895, 235], [965, 140], [1000, 140], [1210, 140]] },
      '7R-DOWN': { id: '7R-DOWN', name: '7R → 下り方（楓川方）', signal: '7R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '3T', throatTrack: '12T', destTrack: 'AT2', lockedTracks: ['12T', 'AT2'], turnouts: { '12': 'R', '14': 'R' }, polyline: [[820, 330], [895, 235], [965, 140], [1000, 140], [1210, 140]] },
      '4L-UP': { id: '4L-UP', name: '4L → 上り方（桜町方）', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '1T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'N' }, polyline: [[420, 140], [240, 140], [30, 140]] },
      '6L-UP': { id: '6L-UP', name: '6L → 上り方（桜町方）', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '2T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'R', '13': 'N' }, polyline: [[420, 235], [345, 235], [275, 140], [240, 140], [30, 140]] },
      '8L-UP': { id: '8L-UP', name: '8L → 上り方（桜町方）', signal: '8L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[420, 330], [345, 235], [275, 140], [240, 140], [30, 140]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1') return dir === 'R' ? [[55, 140], [196, 140]] : [[240, 140], [30, 140]];
      if (trackId === 'AT2') return dir === 'L' ? [[1185, 140], [1044, 140]] : [[1000, 140], [1210, 140]];
      if (trackId === '1T') return dir === 'R' ? [[420, 140], [820, 140]] : [[820, 140], [420, 140]];
      if (trackId === '2T') return dir === 'R' ? [[420, 235], [820, 235]] : [[820, 235], [420, 235]];
      if (trackId === '3T') return dir === 'R' ? [[420, 330], [820, 330]] : [[820, 330], [420, 330]];
      if (trackId === '11T') {
        const t = viaTrack || '1T';
        if (t === '1T') return dir === 'R' ? [[240, 140], [420, 140]] : [[420, 140], [240, 140]];
        if (t === '2T') return dir === 'R' ? [[240, 140], [275, 140], [345, 235], [420, 235]] : [[420, 235], [345, 235], [275, 140], [240, 140]];
        return dir === 'R' ? [[240, 140], [275, 140], [345, 235], [420, 330]] : [[420, 330], [345, 235], [275, 140], [240, 140]];
      }
      if (trackId === '12T') {
        const t = viaTrack || '1T';
        if (t === '1T') return dir === 'R' ? [[820, 140], [1000, 140]] : [[1000, 140], [820, 140]];
        if (t === '2T') return dir === 'R' ? [[820, 235], [895, 235], [965, 140], [1000, 140]] : [[1000, 140], [965, 140], [895, 235], [820, 235]];
        return dir === 'R' ? [[820, 330], [895, 235], [965, 140], [1000, 140]] : [[1000, 140], [965, 140], [895, 235], [820, 330]];
      }
      return [[620, 140], [620, 140]];
    },
    branchMatches(targetBranch, segBranch) {
      return (targetBranch === '1T' && segBranch === '1T') ||
             (targetBranch === '2T' && (segBranch === '23T' || segBranch === '2T')) ||
             (targetBranch === '3T' && (segBranch === '23T' || segBranch === '3T'));
    }
  };

  // =========================================================================
  // STAGE 2: 白樺〜楓川（単線2駅CTC連繋 — 応用編）
  // =========================================================================
  const STAGE2 = {
    id: 'stage2',
    badge: 'Stage 2',
    clockScale: 15,
    gameClockScale: 15,
    defaultClockMode: 'game',
    name: '白樺〜楓川（単線2駅CTC）',
    fullTitle: '白樺〜楓川 CTC電子連動制御盤',
    subtitle: 'Stage 2 ｜ 単線2駅連繋（白樺2面2線＋貨物側線 ⇔ 楓川2面2線）',
    desc: '2駅と駅間単線閉そく（BT1）をまとめて制御するCTC連動盤。駅間閉そくを意識した高度な行き違いが楽しめます。',
    diffLabel: '応用',
    diffClass: 'diff-var',
    viewBox: '0 0 1440 430',
    vbW: 1440,
    vbH: 430,
    approachLabels: { down: '下り接近 (桜町方)', up: '上り接近 (青葉方)' },
    timetableHeaders: {
      title: '運転ダイヤ（白樺駅・楓川駅 発車予定）',
      meta: '下り: 桜町→白樺→楓川→青葉 ／ 上り: 青葉→楓川→白樺→桜町',
      col4: '白樺発',
      col5: '楓川発'
    },
    boardDecor: {
      stationPlates: [
        { cx: 404, w: 220, text: '白 樺 駅' },
        { cx: 1060, w: 220, text: '楓 川 駅' }
      ],
      dirPlates: [
        { x: 34, y: 20, w: 148, text: '◀ 上り方（桜町駅）' },
        { x: 1258, y: 20, w: 148, text: '下り方（青葉駅） ▶' }
      ],
      extraLabels: [
        { x: 682, y: 19, w: 124, h: 24, text: '単線閉そく BT1' }
      ],
      platforms: [
        { x: 304, y: 76, w: 200, h: 36, labelW: 108, title: '白樺 1番ホーム', isFreight: false },
        { x: 304, y: 172, w: 200, h: 36, labelW: 108, title: '白樺 2番ホーム', isFreight: false },
        { x: 304, y: 350, w: 200, h: 36, labelW: 108, title: '貨物側線（待避）', isFreight: true },
        { x: 964, y: 76, w: 194, h: 36, labelW: 108, title: '楓川 1番ホーム', isFreight: false },
        { x: 964, y: 172, w: 194, h: 36, labelW: 108, title: '楓川 2番ホーム', isFreight: false }
      ],
      joints: [
        [144, 140], [264, 140], [264, 235], [264, 330],
        [544, 140], [544, 235], [544, 330], [664, 140],
        [824, 140], [924, 140], [924, 235],
        [1196, 140], [1196, 235], [1296, 140]
      ]
    },
    leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '白・下場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-1T', title: '4L / 3R', sub: '白1番発', leftSig: '4L', rightSig: '3R' },
        { id: 'LVR-2T', title: '6L / 5R', sub: '白2番発', leftSig: '6L', rightSig: '5R' },
        { id: 'LVR-3T', title: '8L / 7R', sub: '白側線発', leftSig: '8L', rightSig: '7R' },
        { id: 'LVR-2L', title: '2L', sub: '白・上場内', leftSig: '2L', rightSig: null },
        { id: 'LVR-21R', title: '21R', sub: '楓・下場内', leftSig: null, rightSig: '21R' },
        { id: 'LVR-K1T', title: '24L / 23R', sub: '楓1番発', leftSig: '24L', rightSig: '23R' },
        { id: 'LVR-K2T', title: '26L / 25R', sub: '楓2番発', leftSig: '26L', rightSig: '25R' },
        { id: 'LVR-22L', title: '22L', sub: '楓・上場内', leftSig: '22L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '白・西本' }, { id: '13', sub: '白・西側' },
        { id: '12', sub: '白・東本' }, { id: '14', sub: '白・東側' },
        { id: '21', sub: '楓・西' }, { id: '22', sub: '楓・東' }
      ]
    },
    TRACKS: {
      AT1: { id: 'AT1', name: '桜町方接近軌道（AT1）', shortName: 'AT1', isApproach: true, segments: [{ x1: 24, y1: 140, x2: 144, y2: 140 }], labelPos: { x: 84, y: 160 } },
      '11T': {
        id: '11T', name: '白樺西転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 144, y1: 140, x2: 264, y2: 140, branch: '1T' },
          { x1: 172, y1: 140, x2: 218, y2: 235, branch: '23T' },
          { x1: 218, y1: 235, x2: 264, y2: 235, branch: '2T' },
          { x1: 218, y1: 235, x2: 264, y2: 330, branch: '3T' }
        ], labelPos: { x: 184, y: 118 }
      },
      '1T': { id: '1T', name: '白樺 1番線（1T）', shortName: '白1番', isPlatform: true, segments: [{ x1: 264, y1: 140, x2: 544, y2: 140 }], labelPos: { x: 316, y: 159 } },
      '2T': { id: '2T', name: '白樺 2番線（2T）', shortName: '白2番', isPlatform: true, segments: [{ x1: 264, y1: 235, x2: 544, y2: 235 }], labelPos: { x: 316, y: 254 } },
      '3T': { id: '3T', name: '白樺 貨物側線（3T）', shortName: '貨物側線', isFreight: true, segments: [{ x1: 264, y1: 330, x2: 544, y2: 330 }], labelPos: { x: 320, y: 314 } },
      '12T': {
        id: '12T', name: '白樺東転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 544, y1: 140, x2: 664, y2: 140, branch: '1T' },
          { x1: 590, y1: 235, x2: 636, y2: 140, branch: '23T' },
          { x1: 544, y1: 235, x2: 590, y2: 235, branch: '2T' },
          { x1: 544, y1: 330, x2: 590, y2: 235, branch: '3T' }
        ], labelPos: { x: 624, y: 118 }
      },
      BT1: { id: 'BT1', name: '白樺〜楓川 駅間単線区間（BT1）', shortName: '駅間BT1', isBlock: true, segments: [{ x1: 664, y1: 140, x2: 824, y2: 140 }], labelPos: { x: 744, y: 162 } },
      '21T': {
        id: '21T', name: '楓川西転てつ器区間（21T）', shortName: '21T', isThroat: true,
        segments: [
          { x1: 824, y1: 140, x2: 924, y2: 140, branch: 'K1T' },
          { x1: 860, y1: 140, x2: 924, y2: 235, branch: 'K2T' }
        ], labelPos: { x: 874, y: 118 }
      },
      K1T: { id: 'K1T', name: '楓川 1番線（K1T）', shortName: '楓1番', isPlatform: true, segments: [{ x1: 924, y1: 140, x2: 1196, y2: 140 }], labelPos: { x: 974, y: 159 } },
      K2T: { id: 'K2T', name: '楓川 2番線（K2T）', shortName: '楓2番', isPlatform: true, segments: [{ x1: 924, y1: 235, x2: 1196, y2: 235 }], labelPos: { x: 974, y: 254 } },
      '22T': {
        id: '22T', name: '楓川東転てつ器区間（22T）', shortName: '22T', isThroat: true,
        segments: [
          { x1: 1196, y1: 140, x2: 1296, y2: 140, branch: 'K1T' },
          { x1: 1196, y1: 235, x2: 1260, y2: 140, branch: 'K2T' }
        ], labelPos: { x: 1246, y: 118 }
      },
      AT2: { id: 'AT2', name: '青葉方接近軌道（AT2）', shortName: 'AT2', isApproach: true, segments: [{ x1: 1296, y1: 140, x2: 1416, y2: 140 }], labelPos: { x: 1356, y: 160 } }
    },
    TURNOUTS: {
      '11': { id: '11', name: '白樺11号転てつ器', track: '11T', x: 172, y: 140, normalEnd: { x: 196, y: 140 }, reverseEnd: { x: 185, y: 167 }, labelPos: { x: 162, y: 163 } },
      '13': { id: '13', name: '白樺13号転てつ器', track: '11T', x: 218, y: 235, normalEnd: { x: 242, y: 235 }, reverseEnd: { x: 231, y: 261 }, labelPos: { x: 204, y: 256 } },
      '12': { id: '12', name: '白樺12号転てつ器', track: '12T', x: 636, y: 140, normalEnd: { x: 612, y: 140 }, reverseEnd: { x: 623, y: 167 }, labelPos: { x: 646, y: 163 } },
      '14': { id: '14', name: '白樺14号転てつ器', track: '12T', x: 590, y: 235, normalEnd: { x: 566, y: 235 }, reverseEnd: { x: 577, y: 261 }, labelPos: { x: 604, y: 256 } },
      '21': { id: '21', name: '楓川21号転てつ器', track: '21T', x: 860, y: 140, normalEnd: { x: 884, y: 140 }, reverseEnd: { x: 876, y: 164 }, labelPos: { x: 852, y: 163 } },
      '22': { id: '22', name: '楓川22号転てつ器', track: '22T', x: 1260, y: 140, normalEnd: { x: 1236, y: 140 }, reverseEnd: { x: 1244, y: 164 }, labelPos: { x: 1268, y: 163 } }
    },
    SIGNALS: {
      '1R': { id: '1R', name: '白樺 1R 下り場内', shortRole: '白・下場内', kind: 'home', dir: 'R', track: 'AT1', x: 136, y: 121, btnPos: { x: 118, y: 74 }, btnLabel: '1R▶' },
      '2L': { id: '2L', name: '白樺 2L 上り場内', shortRole: '白・上場内', kind: 'home', dir: 'L', track: 'BT1', x: 674, y: 121, btnPos: { x: 678, y: 74 }, btnLabel: '◀2L' },
      '4L': { id: '4L', name: '白樺 4L 1番上り出発', shortRole: '1番上発', kind: 'departure', dir: 'L', track: '1T', x: 282, y: 122, btnPos: { x: 266, y: 80 }, btnLabel: '◀4L' },
      '3R': { id: '3R', name: '白樺 3R 1番下り出発', shortRole: '1番下発', kind: 'departure', dir: 'R', track: '1T', x: 526, y: 122, btnPos: { x: 542, y: 80 }, btnLabel: '3R▶' },
      '6L': { id: '6L', name: '白樺 6L 2番上り出発', shortRole: '2番上発', kind: 'departure', dir: 'L', track: '2T', x: 282, y: 217, btnPos: { x: 266, y: 177 }, btnLabel: '◀6L' },
      '5R': { id: '5R', name: '白樺 5R 2番下り出発', shortRole: '2番下発', kind: 'departure', dir: 'R', track: '2T', x: 526, y: 217, btnPos: { x: 542, y: 177 }, btnLabel: '5R▶' },
      '8L': { id: '8L', name: '白樺 8L 側線上り出発', shortRole: '側線上発', kind: 'departure', dir: 'L', track: '3T', x: 282, y: 312, btnPos: { x: 266, y: 274 }, btnLabel: '◀8L' },
      '7R': { id: '7R', name: '白樺 7R 側線下り出発', shortRole: '側線下発', kind: 'departure', dir: 'R', track: '3T', x: 526, y: 312, btnPos: { x: 542, y: 274 }, btnLabel: '7R▶' },
      '21R': { id: '21R', name: '楓川 21R 下り場内', shortRole: '楓・下場内', kind: 'home', dir: 'R', track: 'BT1', x: 814, y: 121, btnPos: { x: 810, y: 74 }, btnLabel: '21R▶' },
      '22L': { id: '22L', name: '楓川 22L 上り場内', shortRole: '楓・上場内', kind: 'home', dir: 'L', track: 'AT2', x: 1304, y: 121, btnPos: { x: 1322, y: 74 }, btnLabel: '◀22L' },
      '24L': { id: '24L', name: '楓川 24L 1番上り出発', shortRole: '1番上発', kind: 'departure', dir: 'L', track: 'K1T', x: 942, y: 122, btnPos: { x: 928, y: 80 }, btnLabel: '◀24L' },
      '23R': { id: '23R', name: '楓川 23R 1番下り出発', shortRole: '1番下発', kind: 'departure', dir: 'R', track: 'K1T', x: 1178, y: 122, btnPos: { x: 1192, y: 80 }, btnLabel: '23R▶' },
      '26L': { id: '26L', name: '楓川 26L 2番上り出発', shortRole: '2番上発', kind: 'departure', dir: 'L', track: 'K2T', x: 942, y: 217, btnPos: { x: 928, y: 177 }, btnLabel: '◀26L' },
      '25R': { id: '25R', name: '楓川 25R 2番下り出発', shortRole: '2番下発', kind: 'departure', dir: 'R', track: 'K2T', x: 1178, y: 217, btnPos: { x: 1192, y: 177 }, btnLabel: '25R▶' }
    },
    EXIT_BUTTONS: {
      'EXIT-UP': { id: 'EXIT-UP', label: '◀桜町発', targetTrack: 'AT1', x: 52, y: 102 },
      'EXIT-1T': { id: 'EXIT-1T', label: '白1番着', targetTrack: '1T', x: 462, y: 94 },
      'EXIT-2T': { id: 'EXIT-2T', label: '白2番着', targetTrack: '2T', x: 462, y: 190 },
      'EXIT-3T': { id: 'EXIT-3T', label: '側線着', targetTrack: '3T', x: 462, y: 368 },
      'EXIT-BT-DOWN': { id: 'EXIT-BT-DOWN', label: '楓川へ▶', targetTrack: 'BT1', x: 744, y: 100 },
      'EXIT-BT-UP': { id: 'EXIT-BT-UP', label: '◀白樺へ', targetTrack: 'BT1', x: 744, y: 196 },
      'EXIT-K1T': { id: 'EXIT-K1T', label: '楓1番着', targetTrack: 'K1T', x: 1118, y: 94 },
      'EXIT-K2T': { id: 'EXIT-K2T', label: '楓2番着', targetTrack: 'K2T', x: 1118, y: 190 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '青葉発▶', targetTrack: 'AT2', x: 1388, y: 102 }
    },
    ROUTES: {
      '1R-1T': { id: '1R-1T', name: '白樺 1R → 1番線', signal: '1R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: '1T', lockedTracks: ['11T', '1T'], turnouts: { '11': 'N' }, polyline: [[144, 140], [264, 140], [544, 140]] },
      '1R-2T': { id: '1R-2T', name: '白樺 1R → 2番線', signal: '1R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: '2T', lockedTracks: ['11T', '2T'], turnouts: { '11': 'R', '13': 'N' }, polyline: [[144, 140], [172, 140], [218, 235], [264, 235], [544, 235]] },
      '1R-3T': { id: '1R-3T', name: '白樺 1R → 貨物側線', signal: '1R', exitBtn: 'EXIT-3T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: '3T', lockedTracks: ['11T', '3T'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[144, 140], [172, 140], [218, 235], [264, 330], [544, 330]] },
      '2L-1T': { id: '2L-1T', name: '白樺 2L → 1番線', signal: '2L', exitBtn: 'EXIT-1T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: '1T', lockedTracks: ['12T', '1T'], turnouts: { '12': 'N' }, polyline: [[664, 140], [544, 140], [264, 140]] },
      '2L-2T': { id: '2L-2T', name: '白樺 2L → 2番線', signal: '2L', exitBtn: 'EXIT-2T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: '2T', lockedTracks: ['12T', '2T'], turnouts: { '12': 'R', '14': 'N' }, polyline: [[664, 140], [636, 140], [590, 235], [544, 235], [264, 235]] },
      '2L-3T': { id: '2L-3T', name: '白樺 2L → 貨物側線', signal: '2L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: '3T', lockedTracks: ['12T', '3T'], turnouts: { '12': 'R', '14': 'R' }, polyline: [[664, 140], [636, 140], [590, 235], [544, 330], [264, 330]] },
      '3R-BT1': { id: '3R-BT1', name: '白樺 3R → 楓川へ（駅間BT1）', signal: '3R', exitBtn: 'EXIT-BT-DOWN', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'N' }, polyline: [[544, 140], [664, 140], [824, 140]] },
      '5R-BT1': { id: '5R-BT1', name: '白樺 5R → 楓川へ（駅間BT1）', signal: '5R', exitBtn: 'EXIT-BT-DOWN', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'R', '14': 'N' }, polyline: [[544, 235], [590, 235], [636, 140], [664, 140], [824, 140]] },
      '7R-BT1': { id: '7R-BT1', name: '白樺 7R → 楓川へ（駅間BT1）', signal: '7R', exitBtn: 'EXIT-BT-DOWN', kind: 'departure', dir: 'R', fromTrack: '3T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'R', '14': 'R' }, polyline: [[544, 330], [590, 235], [636, 140], [664, 140], [824, 140]] },
      '4L-UP': { id: '4L-UP', name: '白樺 4L → 桜町方（AT1）', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '1T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'N' }, polyline: [[264, 140], [144, 140], [24, 140]] },
      '6L-UP': { id: '6L-UP', name: '白樺 6L → 桜町方（AT1）', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '2T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'R', '13': 'N' }, polyline: [[264, 235], [218, 235], [172, 140], [144, 140], [24, 140]] },
      '8L-UP': { id: '8L-UP', name: '白樺 8L → 桜町方（AT1）', signal: '8L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[264, 330], [218, 235], [172, 140], [144, 140], [24, 140]] },
      '21R-K1T': { id: '21R-K1T', name: '楓川 21R → 1番線', signal: '21R', exitBtn: 'EXIT-K1T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: 'K1T', lockedTracks: ['21T', 'K1T'], turnouts: { '21': 'N' }, polyline: [[824, 140], [924, 140], [1196, 140]] },
      '21R-K2T': { id: '21R-K2T', name: '楓川 21R → 2番線', signal: '21R', exitBtn: 'EXIT-K2T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: 'K2T', lockedTracks: ['21T', 'K2T'], turnouts: { '21': 'R' }, polyline: [[824, 140], [860, 140], [924, 235], [1196, 235]] },
      '22L-K1T': { id: '22L-K1T', name: '楓川 22L → 1番線', signal: '22L', exitBtn: 'EXIT-K1T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '22T', destTrack: 'K1T', lockedTracks: ['22T', 'K1T'], turnouts: { '22': 'N' }, polyline: [[1296, 140], [1196, 140], [924, 140]] },
      '22L-K2T': { id: '22L-K2T', name: '楓川 22L → 2番線', signal: '22L', exitBtn: 'EXIT-K2T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '22T', destTrack: 'K2T', lockedTracks: ['22T', 'K2T'], turnouts: { '22': 'R' }, polyline: [[1296, 140], [1260, 140], [1196, 235], [924, 235]] },
      '23R-DOWN': { id: '23R-DOWN', name: '楓川 23R → 青葉方（AT2）', signal: '23R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: 'K1T', throatTrack: '22T', destTrack: 'AT2', lockedTracks: ['22T', 'AT2'], turnouts: { '22': 'N' }, polyline: [[1196, 140], [1296, 140], [1416, 140]] },
      '25R-DOWN': { id: '25R-DOWN', name: '楓川 25R → 青葉方（AT2）', signal: '25R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: 'K2T', throatTrack: '22T', destTrack: 'AT2', lockedTracks: ['22T', 'AT2'], turnouts: { '22': 'R' }, polyline: [[1196, 235], [1260, 140], [1296, 140], [1416, 140]] },
      '24L-BT1': { id: '24L-BT1', name: '楓川 24L → 白樺へ（駅間BT1）', signal: '24L', exitBtn: 'EXIT-BT-UP', kind: 'departure', dir: 'L', fromTrack: 'K1T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'N' }, polyline: [[924, 140], [824, 140], [664, 140]] },
      '26L-BT1': { id: '26L-BT1', name: '楓川 26L → 白樺へ（駅間BT1）', signal: '26L', exitBtn: 'EXIT-BT-UP', kind: 'departure', dir: 'L', fromTrack: 'K2T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'R' }, polyline: [[924, 235], [860, 140], [824, 140], [664, 140]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1') return dir === 'R' ? [[42, 140], [100, 140]] : [[144, 140], [24, 140]];
      if (trackId === 'AT2') return dir === 'L' ? [[1398, 140], [1340, 140]] : [[1296, 140], [1416, 140]];
      if (trackId === 'BT1') return dir === 'R' ? [[664, 140], [780, 140]] : [[824, 140], [708, 140]];
      if (trackId === '1T') return dir === 'R' ? [[264, 140], [544, 140]] : [[544, 140], [264, 140]];
      if (trackId === '2T') return dir === 'R' ? [[264, 235], [544, 235]] : [[544, 235], [264, 235]];
      if (trackId === '3T') return dir === 'R' ? [[264, 330], [544, 330]] : [[544, 330], [264, 330]];
      if (trackId === 'K1T') return dir === 'R' ? [[924, 140], [1196, 140]] : [[1196, 140], [924, 140]];
      if (trackId === 'K2T') return dir === 'R' ? [[924, 235], [1196, 235]] : [[1196, 235], [924, 235]];
      if (trackId === '11T') {
        const t = viaTrack || '1T';
        if (t === '1T') return dir === 'R' ? [[144, 140], [264, 140]] : [[264, 140], [144, 140]];
        if (t === '2T') return dir === 'R' ? [[144, 140], [172, 140], [218, 235], [264, 235]] : [[264, 235], [218, 235], [172, 140], [144, 140]];
        return dir === 'R' ? [[144, 140], [172, 140], [218, 235], [264, 330]] : [[264, 330], [218, 235], [172, 140], [144, 140]];
      }
      if (trackId === '12T') {
        const t = viaTrack || '1T';
        if (t === '1T') return dir === 'R' ? [[544, 140], [664, 140]] : [[664, 140], [544, 140]];
        if (t === '2T') return dir === 'R' ? [[544, 235], [590, 235], [636, 140], [664, 140]] : [[664, 140], [636, 140], [590, 235], [544, 235]];
        return dir === 'R' ? [[544, 330], [590, 235], [636, 140], [664, 140]] : [[664, 140], [636, 140], [590, 235], [544, 330]];
      }
      if (trackId === '21T') {
        const t = viaTrack || 'K1T';
        if (t === 'K1T') return dir === 'R' ? [[824, 140], [924, 140]] : [[924, 140], [824, 140]];
        return dir === 'R' ? [[824, 140], [860, 140], [924, 235]] : [[924, 235], [860, 140], [824, 140]];
      }
      if (trackId === '22T') {
        const t = viaTrack || 'K1T';
        if (t === 'K1T') return dir === 'R' ? [[1196, 140], [1296, 140]] : [[1296, 140], [1196, 140]];
        return dir === 'R' ? [[1196, 235], [1260, 140], [1296, 140]] : [[1296, 140], [1260, 140], [1196, 235]];
      }
      return [[744, 140], [744, 140]];
    },
    branchMatches(targetBranch, segBranch) {
      return (targetBranch === '1T' && segBranch === '1T') ||
             (targetBranch === '2T' && (segBranch === '23T' || segBranch === '2T')) ||
             (targetBranch === '3T' && (segBranch === '23T' || segBranch === '3T')) ||
             (targetBranch === 'K1T' && segBranch === 'K1T') ||
             (targetBranch === 'K2T' && segBranch === 'K2T');
    }
  };

  // =========================================================================
  // STAGE 3: 桜町ターミナル（複線2面4線＋貨物側線 — 上級編・緩急追抜き）
  // =========================================================================
  const STAGE3 = {
    id: 'stage3',
    badge: 'Stage 3',
    clockScale: 15,
    gameClockScale: 15,
    defaultClockMode: 'game',
    name: '桜町ターミナル（複線2面4線）',
    fullTitle: '桜町ターミナル 複線電子連動制御盤',
    subtitle: 'Stage 3 ｜ 複線2面4線＋貨物側線（上級編・高密度＆緩急接続）',
    desc: '上下独立の複線に島式ホーム2面4線＋貨物側線を備えた主要駅。特急の高速追抜きと高密度ラッシュを同時にさばきます。',
    diffLabel: '上級',
    diffClass: 'diff-hard',
    viewBox: '0 0 1320 470',
    vbW: 1320,
    vbH: 470,
    approachLabels: { down: '下り接近 (西方面・複線)', up: '上り接近 (東方面・複線)' },
    timetableHeaders: {
      title: '運転ダイヤ（桜町ターミナル 発着予定）',
      meta: '下り線: 1番(本線)/2番(待避) ／ 上り線: 4番(本線)/3番(待避)/貨物側線',
      col4: '到着',
      col5: '発車'
    },
    boardDecor: {
      stationPlates: [{ cx: 660, w: 340, text: '桜 町 タ ー ミ ナ ル  連 動 表 示 盤' }],
      dirPlates: [
        { x: 34, y: 20, w: 182, text: '◀ 西方面（複線：下り入/上り出）' },
        { x: 1104, y: 20, w: 182, text: '東方面（複線：下り出/上り入） ▶' }
      ],
      extraLabels: [],
      platforms: [
        { x: 472, y: 146, w: 388, h: 38, labelW: 140, title: '1・2番ホーム（下り）', isFreight: false },
        { x: 472, y: 292, w: 388, h: 38, labelW: 140, title: '3・4番ホーム（上り）', isFreight: false },
        { x: 472, y: 428, w: 388, h: 32, labelW: 150, title: '貨物側線（上り待避）', isFreight: true }
      ],
      joints: [
        [240, 114], [420, 114], [420, 212], [900, 114], [900, 212], [1080, 114],
        [240, 356], [420, 268], [420, 356], [420, 410], [900, 268], [900, 356], [900, 410], [1080, 356]
      ]
    },
      leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '下り場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-3R', title: '3R', sub: '1番下り発', leftSig: null, rightSig: '3R' },
        { id: 'LVR-2T', title: '7L / 5R', sub: '2番折返', leftSig: '7L', rightSig: '5R' },
        { id: 'LVR-2L', title: '2L', sub: '上り場内', leftSig: '2L', rightSig: null },
        { id: 'LVR-6L', title: '6L', sub: '3番上り発', leftSig: '6L', rightSig: null },
        { id: 'LVR-4L', title: '4L', sub: '4番上り発', leftSig: '4L', rightSig: null },
        { id: 'LVR-8L', title: '8L', sub: '側線上り発', leftSig: '8L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '下り西' }, { id: '12', sub: '下り東' },
        { id: '13', sub: '上り西本' }, { id: '17', sub: '西折返' }, { id: '15', sub: '上り西側' },
        { id: '14', sub: '上り東本' }, { id: '16', sub: '上り東側' }
      ]
    },
    TRACKS: {
      // --- 下り線 (Down, Left -> Right) ---
      AT1D: { id: 'AT1D', name: '下り接近軌道（AT1D）', shortName: '下り接近', isApproach: true, segments: [{ x1: 30, y1: 114, x2: 240, y2: 114 }], labelPos: { x: 135, y: 136 } },
      '11T': {
        id: '11T', name: '下り西転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 240, y1: 114, x2: 420, y2: 114, branch: '1T' },
          { x1: 290, y1: 114, x2: 365, y2: 212, branch: '2T' },
          { x1: 365, y1: 212, x2: 420, y2: 212, branch: '2T' }
        ], labelPos: { x: 304, y: 94 }
      },
      '1T': { id: '1T', name: '1番線・下り本線（1T）', shortName: '1番(下本)', isPlatform: true, segments: [{ x1: 420, y1: 114, x2: 900, y2: 114 }], labelPos: { x: 515, y: 100 } },
      '2T': { id: '2T', name: '2番線・下り待避/折返（2T）', shortName: '2番(折返)', isPlatform: true, segments: [{ x1: 420, y1: 212, x2: 900, y2: 212 }], labelPos: { x: 515, y: 230 } },
      '12T': {
        id: '12T', name: '下り東転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 900, y1: 114, x2: 1080, y2: 114, branch: '1T' },
          { x1: 900, y1: 212, x2: 955, y2: 212, branch: '2T' },
          { x1: 955, y1: 212, x2: 1030, y2: 114, branch: '2T' }
        ], labelPos: { x: 1016, y: 94 }
      },
      AT2D: { id: 'AT2D', name: '下り進出軌道（AT2D）', shortName: '下り進出', isApproach: true, segments: [{ x1: 1080, y1: 114, x2: 1290, y2: 114 }], labelPos: { x: 1185, y: 136 } },

      // --- 上り線 (Up, Right -> Left) ---
      AT1U: { id: 'AT1U', name: '上り進出軌道（AT1U）', shortName: '上り進出', isApproach: true, segments: [{ x1: 30, y1: 356, x2: 240, y2: 356 }], labelPos: { x: 135, y: 378 } },
      '13T': {
        id: '13T', name: '上り西転てつ器区間（13T）', shortName: '13T', isThroat: true,
        segments: [
          { x1: 240, y1: 356, x2: 420, y2: 356, branch: '4T' },
          { x1: 290, y1: 356, x2: 355, y2: 268, branch: '23T' },
          { x1: 355, y1: 268, x2: 420, y2: 268, branch: '3T' },
          { x1: 355, y1: 268, x2: 392, y2: 212, branch: '2T' },
          { x1: 392, y1: 212, x2: 420, y2: 212, branch: '2T' },
          { x1: 325, y1: 356, x2: 375, y2: 410, branch: '5T' },
          { x1: 375, y1: 410, x2: 420, y2: 410, branch: '5T' }
        ], labelPos: { x: 278, y: 334 }
      },
      '3T': { id: '3T', name: '3番線・上り待避（3T）', shortName: '3番(上待)', isPlatform: true, segments: [{ x1: 420, y1: 268, x2: 900, y2: 268 }], labelPos: { x: 515, y: 254 } },
      '4T': { id: '4T', name: '4番線・上り本線（4T）', shortName: '4番(上本)', isPlatform: true, segments: [{ x1: 420, y1: 356, x2: 900, y2: 356 }], labelPos: { x: 515, y: 376 } },
      '5T': { id: '5T', name: '貨物側線（5T）', shortName: '貨物側線', isFreight: true, segments: [{ x1: 420, y1: 410, x2: 900, y2: 410 }], labelPos: { x: 515, y: 398 } },
      '14T': {
        id: '14T', name: '上り東転てつ器区間（14T）', shortName: '14T', isThroat: true,
        segments: [
          { x1: 900, y1: 356, x2: 1080, y2: 356, branch: '4T' },
          { x1: 900, y1: 268, x2: 965, y2: 268, branch: '3T' },
          { x1: 965, y1: 268, x2: 1030, y2: 356, branch: '3T' },
          { x1: 900, y1: 410, x2: 945, y2: 410, branch: '5T' },
          { x1: 945, y1: 410, x2: 995, y2: 356, branch: '5T' }
        ], labelPos: { x: 1008, y: 318 }
      },
      AT2U: { id: 'AT2U', name: '上り接近軌道（AT2U）', shortName: '上り接近', isApproach: true, segments: [{ x1: 1080, y1: 356, x2: 1290, y2: 356 }], labelPos: { x: 1185, y: 378 } }
    },
    TURNOUTS: {
      '11': { id: '11', name: '11号転てつ器', track: '11T', x: 290, y: 114, normalEnd: { x: 316, y: 114 }, reverseEnd: { x: 308, y: 138 }, labelPos: { x: 282, y: 136 } },
      '12': { id: '12', name: '12号転てつ器', track: '12T', x: 1030, y: 114, normalEnd: { x: 1004, y: 114 }, reverseEnd: { x: 1012, y: 138 }, labelPos: { x: 1038, y: 136 } },
      '13': { id: '13', name: '13号転てつ器', track: '13T', x: 290, y: 356, normalEnd: { x: 316, y: 356 }, reverseEnd: { x: 308, y: 332 }, labelPos: { x: 282, y: 378 } },
      '17': { id: '17', name: '17号折返転てつ器', track: '13T', x: 355, y: 268, normalEnd: { x: 381, y: 268 }, reverseEnd: { x: 370, y: 244 }, labelPos: { x: 384, y: 286 } },
      '15': { id: '15', name: '15号転てつ器', track: '13T', x: 325, y: 356, normalEnd: { x: 351, y: 356 }, reverseEnd: { x: 344, y: 376 }, labelPos: { x: 326, y: 392 } },
      '14': { id: '14', name: '14号転てつ器', track: '14T', x: 1030, y: 356, normalEnd: { x: 1004, y: 356 }, reverseEnd: { x: 1012, y: 332 }, labelPos: { x: 1038, y: 378 } },
      '16': { id: '16', name: '16号転てつ器', track: '14T', x: 995, y: 356, normalEnd: { x: 969, y: 356 }, reverseEnd: { x: 976, y: 376 }, labelPos: { x: 994, y: 392 } }
    },
    SIGNALS: {
      '1R': { id: '1R', name: '1R 下り場内', shortRole: '下り場内', kind: 'home', dir: 'R', track: 'AT1D', x: 232, y: 95, btnPos: { x: 204, y: 60 }, btnLabel: '1R▶' },
      '3R': { id: '3R', name: '3R 1番下り出発', shortRole: '1番下発', kind: 'departure', dir: 'R', track: '1T', x: 874, y: 96, btnPos: { x: 896, y: 62 }, btnLabel: '3R▶' },
      '5R': { id: '5R', name: '5R 2番下り出発', shortRole: '2番下発', kind: 'departure', dir: 'R', track: '2T', x: 874, y: 194, btnPos: { x: 896, y: 162 }, btnLabel: '5R▶' },
      '7L': { id: '7L', name: '7L 2番上り折返発', shortRole: '2番折返', kind: 'departure', dir: 'L', track: '2T', x: 446, y: 194, btnPos: { x: 422, y: 156 }, btnLabel: '◀7L' },
      '2L': { id: '2L', name: '2L 上り場内', shortRole: '上り場内', kind: 'home', dir: 'L', track: 'AT2U', x: 1088, y: 336, btnPos: { x: 1116, y: 294 }, btnLabel: '◀2L' },
      '6L': { id: '6L', name: '6L 3番上り出発', shortRole: '3番上発', kind: 'departure', dir: 'L', track: '3T', x: 446, y: 250, btnPos: { x: 422, y: 298 }, btnLabel: '◀6L' },
      '4L': { id: '4L', name: '4L 4番上り出発', shortRole: '4番上発', kind: 'departure', dir: 'L', track: '4T', x: 446, y: 338, btnPos: { x: 422, y: 382 }, btnLabel: '◀4L' },
      '8L': { id: '8L', name: '8L 側線上り出発', shortRole: '側線上発', kind: 'departure', dir: 'L', track: '5T', x: 446, y: 394, btnPos: { x: 422, y: 444 }, btnLabel: '◀8L' }
    },
    EXIT_BUTTONS: {
      'EXIT-1T': { id: 'EXIT-1T', label: '1番着', targetTrack: '1T', x: 690, y: 165 },
      'EXIT-2T': { id: 'EXIT-2T', label: '2番着', targetTrack: '2T', x: 786, y: 165 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '下り発▶', targetTrack: 'AT2D', x: 1218, y: 74 },
      'EXIT-3T': { id: 'EXIT-3T', label: '3番着', targetTrack: '3T', x: 690, y: 311 },
      'EXIT-4T': { id: 'EXIT-4T', label: '4番着', targetTrack: '4T', x: 786, y: 311 },
      'EXIT-5T': { id: 'EXIT-5T', label: '側線着', targetTrack: '5T', x: 740, y: 444 },
      'EXIT-UP': { id: 'EXIT-UP', label: '◀上り発', targetTrack: 'AT1U', x: 104, y: 316 }
    },
    ROUTES: {
      '1R-1T': { id: '1R-1T', name: '1R → 1番線（下り本線）', signal: '1R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '1T', lockedTracks: ['11T', '1T'], turnouts: { '11': 'N' }, polyline: [[240, 114], [420, 114], [900, 114]] },
      '1R-2T': { id: '1R-2T', name: '1R → 2番線（下り待避）', signal: '1R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '2T', lockedTracks: ['11T', '2T'], turnouts: { '11': 'R' }, polyline: [[240, 114], [290, 114], [365, 212], [420, 212], [900, 212]] },
      '3R-DOWN': { id: '3R-DOWN', name: '3R → 東方面（下り本線）', signal: '3R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '12T', destTrack: 'AT2D', lockedTracks: ['12T', 'AT2D'], turnouts: { '12': 'N' }, polyline: [[900, 114], [1080, 114], [1290, 114]] },
      '5R-DOWN': { id: '5R-DOWN', name: '5R → 東方面（下り本線）', signal: '5R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '12T', destTrack: 'AT2D', lockedTracks: ['12T', 'AT2D'], turnouts: { '12': 'R' }, polyline: [[900, 212], [955, 212], [1030, 114], [1080, 114], [1290, 114]] },

      '2L-4T': { id: '2L-4T', name: '2L → 4番線（上り本線）', signal: '2L', exitBtn: 'EXIT-4T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '4T', lockedTracks: ['14T', '4T'], turnouts: { '14': 'N', '16': 'N' }, polyline: [[1080, 356], [900, 356], [420, 356]] },
      '2L-3T': { id: '2L-3T', name: '2L → 3番線（上り待避）', signal: '2L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '3T', lockedTracks: ['14T', '3T'], turnouts: { '14': 'R' }, polyline: [[1080, 356], [1030, 356], [965, 268], [900, 268], [420, 268]] },
      '2L-5T': { id: '2L-5T', name: '2L → 貨物側線（5T）', signal: '2L', exitBtn: 'EXIT-5T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '5T', lockedTracks: ['14T', '5T'], turnouts: { '14': 'N', '16': 'R' }, polyline: [[1080, 356], [995, 356], [945, 410], [900, 410], [420, 410]] },
      '4L-UP': { id: '4L-UP', name: '4L → 西方面（上り本線）', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '4T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '13': 'N', '15': 'N' }, polyline: [[420, 356], [240, 356], [30, 356]] },
      '6L-UP': { id: '6L-UP', name: '6L → 西方面（上り本線）', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '13': 'R', '17': 'N' }, polyline: [[420, 268], [355, 268], [290, 356], [240, 356], [30, 356]] },
      '7L-UP': { id: '7L-UP', name: '7L → 西方面（2番折返上り）', signal: '7L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '2T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '13': 'R', '17': 'R' }, polyline: [[420, 212], [392, 212], [355, 268], [290, 356], [240, 356], [30, 356]] },
      '8L-UP': { id: '8L-UP', name: '8L → 西方面（上り本線）', signal: '8L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '5T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '13': 'N', '15': 'R' }, polyline: [[420, 410], [375, 410], [325, 356], [240, 356], [30, 356]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1D') return [[55, 114], [196, 114]];
      if (trackId === 'AT2D') return [[1080, 114], [1290, 114]];
      if (trackId === 'AT2U') return [[1265, 356], [1124, 356]];
      if (trackId === 'AT1U') return [[240, 356], [30, 356]];
      if (trackId === '1T') return [[420, 114], [900, 114]];
      if (trackId === '2T') return dir === 'R' ? [[420, 212], [900, 212]] : [[900, 212], [420, 212]];
      if (trackId === '3T') return [[900, 268], [420, 268]];
      if (trackId === '4T') return [[900, 356], [420, 356]];
      if (trackId === '5T') return [[900, 410], [420, 410]];
      if (trackId === '11T') return (viaTrack === '2T') ? [[240, 114], [290, 114], [365, 212], [420, 212]] : [[240, 114], [420, 114]];
      if (trackId === '12T') return (viaTrack === '2T') ? [[900, 212], [955, 212], [1030, 114], [1080, 114]] : [[900, 114], [1080, 114]];
      if (trackId === '14T') {
        if (viaTrack === '3T') return [[1080, 356], [1030, 356], [965, 268], [900, 268]];
        if (viaTrack === '5T') return [[1080, 356], [995, 356], [945, 410], [900, 410]];
        return [[1080, 356], [900, 356]];
      }
      if (trackId === '13T') {
        if (viaTrack === '2T') return [[420, 212], [392, 212], [355, 268], [290, 356], [240, 356]];
        if (viaTrack === '3T') return [[420, 268], [355, 268], [290, 356], [240, 356]];
        if (viaTrack === '5T') return [[420, 410], [375, 410], [325, 356], [240, 356]];
        return [[420, 356], [240, 356]];
      }
      return [[660, 235], [660, 235]];
    },
    branchMatches(targetBranch, segBranch) {
      if (targetBranch === segBranch) return true;
      if ((targetBranch === '2T' || targetBranch === '3T') && segBranch === '23T') return true;
      return false;
    }
  };

  // =========================================================================
  // STAGE 4: 中央ジャンクション（実時間1:1・複線本線＋単線支線分岐・3面5線＋貨物側線）
  // =========================================================================
  const STAGE4 = {
    id: 'stage4',
    badge: 'Stage 4',
    clockScale: 1, // 実時間 1:1 モード！
    gameClockScale: 15,
    defaultClockMode: 'real',
    name: '中央ジャンクション（実時間・分岐）',
    fullTitle: '中央ジャンクション 実時間電子連動制御盤',
    subtitle: 'Stage 4 ｜ 実時間(1:1) 複線本線＋単線支線分岐・3面5線＋貨物側線（プロ編）',
    desc: '時計が実時間(1:1)で進む超本格ステージ。東本線(複線)と山手支線(単線)が分岐し、中線・待避線・貨物側線を駆使して方面別発着をさばきます。',
    diffLabel: '実時間・超難',
    diffClass: 'diff-hard',
    viewBox: '0 0 1460 510',
    vbW: 1460,
    vbH: 510,
    approachLabels: { down: '下り接近 (西本線)', up: '上り接近 (東本線・支線)' },
    timetableHeaders: {
      title: '運転ダイヤ（中央ジャンクション・実時間1:1）',
      meta: '1番:下本 / 2番:下待・支線 / 3番:中線(支線・両方向) / 4番:上待 / 5番:上本 / 6番:貨物側線',
      col4: '到着',
      col5: '発車'
    },
    boardDecor: {
      stationPlates: [{ cx: 730, w: 390, text: '中 央 ジ ャ ン ク シ ョ ン  実 時 間 連 動 盤' }],
      dirPlates: [
        { x: 26, y: 18, w: 132, text: '◀ 西本線（複線）' },
        { x: 1244, y: 18, w: 186, text: '東本線（複線）＆支線（単線）▶' }
      ],
      extraLabels: [
        { x: 1252, y: 214, w: 162, h: 22, text: '山手支線（単線・AT3B）' }
      ],
      platforms: [
        { x: 468, y: 124, w: 464, h: 32, labelW: 152, title: '1・2番ホーム（下り・支線）', isFreight: false },
        { x: 468, y: 274, w: 464, h: 32, labelW: 152, title: '3・4番ホーム（中線・上り）', isFreight: false },
        { x: 468, y: 392, w: 464, h: 28, labelW: 128, title: '5番ホーム（上り本線）', isFreight: false },
        { x: 468, y: 468, w: 464, h: 28, labelW: 146, title: '貨物側線（6番・上り待避）', isFreight: true }
      ],
      joints: [
        [230, 96], [420, 96], [420, 180], [420, 248],
        [980, 96], [980, 180], [980, 248], [1180, 96], [1180, 248],
        [230, 372], [420, 326], [420, 372], [420, 446],
        [980, 326], [980, 372], [980, 446], [1180, 372]
      ]
    },
    leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '西下場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-3R', title: '3R', sub: '1番下発', leftSig: null, rightSig: '3R' },
        { id: 'LVR-5R', title: '5R', sub: '2番下/支発', leftSig: null, rightSig: '5R' },
        { id: 'LVR-3T', title: '6L / 7R', sub: '3番中線', leftSig: '6L', rightSig: '7R' },
        { id: 'LVR-12L', title: '12L', sub: '支上場内', leftSig: '12L', rightSig: null },
        { id: 'LVR-2L', title: '2L', sub: '東上場内', leftSig: '2L', rightSig: null },
        { id: 'LVR-4L', title: '4L', sub: '4番上発', leftSig: '4L', rightSig: null },
        { id: 'LVR-8L', title: '8L', sub: '5番上発', leftSig: '8L', rightSig: null },
        { id: 'LVR-10L', title: '10L', sub: '貨物上発', leftSig: '10L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '西下本' }, { id: '13', sub: '西下中' },
        { id: '12', sub: '東下本' }, { id: '21', sub: '支線分' }, { id: '23', sub: '支線上' },
        { id: '14', sub: '東上本' }, { id: '16', sub: '東上貨' },
        { id: '15', sub: '西上本' }, { id: '17', sub: '西上中' }, { id: '19', sub: '西上貨' }
      ]
    },
    TRACKS: {
      // --- 西・下り接近 & 転てつ器 ---
      AT1D: { id: 'AT1D', name: '西本線 下り接近（AT1D）', shortName: '下り接近', isApproach: true, segments: [{ x1: 28, y1: 96, x2: 230, y2: 96 }], labelPos: { x: 128, y: 118 } },
      '11T': {
        id: '11T', name: '西下り転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 230, y1: 96, x2: 420, y2: 96, branch: '1T' },
          { x1: 274, y1: 96, x2: 336, y2: 180, branch: '23T' },
          { x1: 336, y1: 180, x2: 420, y2: 180, branch: '2T' },
          { x1: 336, y1: 180, x2: 386, y2: 248, branch: '3T' },
          { x1: 386, y1: 248, x2: 420, y2: 248, branch: '3T' }
        ], labelPos: { x: 300, y: 76 }
      },
      // --- 駅構内 6線 ---
      '1T': { id: '1T', name: '1番線・下り本線（1T）', shortName: '1番(下本)', isPlatform: true, segments: [{ x1: 420, y1: 96, x2: 980, y2: 96 }], labelPos: { x: 515, y: 82 } },
      '2T': { id: '2T', name: '2番線・下り待避/支線（2T）', shortName: '2番(下待)', isPlatform: true, segments: [{ x1: 420, y1: 180, x2: 980, y2: 180 }], labelPos: { x: 515, y: 198 } },
      '3T': { id: '3T', name: '3番線・中線/支線（3T）', shortName: '3番(中線)', isPlatform: true, segments: [{ x1: 420, y1: 248, x2: 980, y2: 248 }], labelPos: { x: 515, y: 234 } },
      '4T': { id: '4T', name: '4番線・上り待避（4T）', shortName: '4番(上待)', isPlatform: true, segments: [{ x1: 420, y1: 326, x2: 980, y2: 326 }], labelPos: { x: 515, y: 344 } },
      '5T': { id: '5T', name: '5番線・上り本線（5T）', shortName: '5番(上本)', isPlatform: true, segments: [{ x1: 420, y1: 372, x2: 980, y2: 372 }], labelPos: { x: 515, y: 388 } },
      '6T': { id: '6T', name: '貨物側線（6T）', shortName: '貨物側線', isFreight: true, segments: [{ x1: 420, y1: 446, x2: 980, y2: 446 }], labelPos: { x: 515, y: 434 } },

      // --- 東・下り本線進出 ---
      '12T': {
        id: '12T', name: '東下り転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 980, y1: 96, x2: 1180, y2: 96, branch: '1T' },
          { x1: 980, y1: 180, x2: 1052, y2: 180, branch: '2T' },
          { x1: 1052, y1: 180, x2: 1118, y2: 96, branch: '2T' }
        ], labelPos: { x: 1106, y: 76 }
      },
      AT2D: { id: 'AT2D', name: '東本線 下り進出（AT2D）', shortName: '東下り出', isApproach: true, segments: [{ x1: 1180, y1: 96, x2: 1432, y2: 96 }], labelPos: { x: 1306, y: 118 } },

      // --- 東・山手支線（単線分岐！）---
      '15T': {
        id: '15T', name: '山手支線分岐区間（15T）', shortName: '15T', isThroat: true,
        segments: [
          { x1: 980, y1: 248, x2: 1180, y2: 248, branch: '3T' },
          { x1: 980, y1: 180, x2: 1034, y2: 180, branch: '2T' },
          { x1: 1034, y1: 180, x2: 1094, y2: 248, branch: '2T' },
          { x1: 980, y1: 326, x2: 1042, y2: 326, branch: '4T' },
          { x1: 1042, y1: 326, x2: 1118, y2: 248, branch: '4T' }
        ], labelPos: { x: 1096, y: 212 }
      },
      AT3B: { id: 'AT3B', name: '山手支線 単線軌道（AT3B）', shortName: '支線単線', isBlock: true, segments: [{ x1: 1180, y1: 248, x2: 1432, y2: 248 }], labelPos: { x: 1306, y: 270 } },

      // --- 東・上り本線接近 ---
      '14T': {
        id: '14T', name: '東上り転てつ器区間（14T）', shortName: '14T', isThroat: true,
        segments: [
          { x1: 980, y1: 372, x2: 1180, y2: 372, branch: '5T' },
          { x1: 980, y1: 326, x2: 1058, y2: 326, branch: '4T' },
          { x1: 1058, y1: 326, x2: 1114, y2: 372, branch: '4T' },
          { x1: 980, y1: 446, x2: 1048, y2: 446, branch: '6T' },
          { x1: 1048, y1: 446, x2: 1100, y2: 372, branch: '6T' }
        ], labelPos: { x: 1074, y: 312 }
      },
      AT2U: { id: 'AT2U', name: '東本線 上り接近（AT2U）', shortName: '東上り接', isApproach: true, segments: [{ x1: 1180, y1: 372, x2: 1432, y2: 372 }], labelPos: { x: 1306, y: 394 } },

      // --- 西・上り本線進出 ---
      '13T': {
        id: '13T', name: '西上り転てつ器区間（13T）', shortName: '13T', isThroat: true,
        segments: [
          { x1: 230, y1: 372, x2: 420, y2: 372, branch: '5T' },
          { x1: 280, y1: 372, x2: 336, y2: 326, branch: '34T' },
          { x1: 336, y1: 326, x2: 420, y2: 326, branch: '4T' },
          { x1: 336, y1: 326, x2: 382, y2: 248, branch: '3T' },
          { x1: 382, y1: 248, x2: 420, y2: 248, branch: '3T' },
          { x1: 312, y1: 372, x2: 368, y2: 446, branch: '6T' },
          { x1: 368, y1: 446, x2: 420, y2: 446, branch: '6T' }
        ], labelPos: { x: 266, y: 350 }
      },
      AT1U: { id: 'AT1U', name: '西本線 上り進出（AT1U）', shortName: '西上り出', isApproach: true, segments: [{ x1: 28, y1: 372, x2: 230, y2: 372 }], labelPos: { x: 128, y: 394 } }
    },
    TURNOUTS: {
      '11': { id: '11', name: '11号転てつ器', track: '11T', x: 274, y: 96, normalEnd: { x: 298, y: 96 }, reverseEnd: { x: 290, y: 118 }, labelPos: { x: 264, y: 118 } },
      '13': { id: '13', name: '13号転てつ器', track: '11T', x: 336, y: 180, normalEnd: { x: 360, y: 180 }, reverseEnd: { x: 352, y: 202 }, labelPos: { x: 322, y: 200 } },
      '12': { id: '12', name: '12号転てつ器', track: '12T', x: 1118, y: 96, normalEnd: { x: 1094, y: 96 }, reverseEnd: { x: 1102, y: 118 }, labelPos: { x: 1126, y: 118 } },
      '21': { id: '21', name: '21号支線転てつ器', track: '15T', x: 1094, y: 248, normalEnd: { x: 1070, y: 248 }, reverseEnd: { x: 1076, y: 228 }, labelPos: { x: 1092, y: 268 } },
      '23': { id: '23', name: '23号支線転てつ器', track: '15T', x: 1118, y: 248, normalEnd: { x: 1142, y: 248 }, reverseEnd: { x: 1100, y: 268 }, labelPos: { x: 1134, y: 270 } },
      '14': { id: '14', name: '14号転てつ器', track: '14T', x: 1114, y: 372, normalEnd: { x: 1090, y: 372 }, reverseEnd: { x: 1096, y: 354 }, labelPos: { x: 1126, y: 392 } },
      '16': { id: '16', name: '16号貨物転てつ器', track: '14T', x: 1100, y: 372, normalEnd: { x: 1076, y: 372 }, reverseEnd: { x: 1084, y: 392 }, labelPos: { x: 1080, y: 410 } },
      '15': { id: '15', name: '15号転てつ器', track: '13T', x: 280, y: 372, normalEnd: { x: 304, y: 372 }, reverseEnd: { x: 298, y: 354 }, labelPos: { x: 270, y: 394 } },
      '17': { id: '17', name: '17号中線転てつ器', track: '13T', x: 336, y: 326, normalEnd: { x: 360, y: 326 }, reverseEnd: { x: 350, y: 304 }, labelPos: { x: 322, y: 314 } },
      '19': { id: '19', name: '19号貨物転てつ器', track: '13T', x: 312, y: 372, normalEnd: { x: 336, y: 372 }, reverseEnd: { x: 328, y: 392 }, labelPos: { x: 316, y: 410 } }
    },
    SIGNALS: {
      '1R': { id: '1R', name: '1R 西下り場内', shortRole: '西下場内', kind: 'home', dir: 'R', track: 'AT1D', x: 222, y: 78, btnPos: { x: 196, y: 50 }, btnLabel: '1R▶' },
      '3R': { id: '3R', name: '3R 1番下り出発', shortRole: '1番下発', kind: 'departure', dir: 'R', track: '1T', x: 954, y: 78, btnPos: { x: 974, y: 50 }, btnLabel: '3R▶' },
      '5R': { id: '5R', name: '5R 2番下り/支線発', shortRole: '2番下/支', kind: 'departure', dir: 'R', track: '2T', x: 954, y: 162, btnPos: { x: 974, y: 132 }, btnLabel: '5R▶' },
      '7R': { id: '7R', name: '7R 3番支線出発', shortRole: '3番支発', kind: 'departure', dir: 'R', track: '3T', x: 954, y: 230, btnPos: { x: 974, y: 202 }, btnLabel: '7R▶' },
      '12L': { id: '12L', name: '12L 支線上り場内', shortRole: '支上場内', kind: 'home', dir: 'L', track: 'AT3B', x: 1188, y: 230, btnPos: { x: 1208, y: 196 }, btnLabel: '◀12L' },
      '2L': { id: '2L', name: '2L 東上り場内', shortRole: '東上場内', kind: 'home', dir: 'L', track: 'AT2U', x: 1188, y: 354, btnPos: { x: 1212, y: 318 }, btnLabel: '◀2L' },
      '6L': { id: '6L', name: '6L 3番上り出発', shortRole: '3番上発', kind: 'departure', dir: 'L', track: '3T', x: 444, y: 230, btnPos: { x: 416, y: 214 }, btnLabel: '◀6L' },
      '4L': { id: '4L', name: '4L 4番上り出発', shortRole: '4番上発', kind: 'departure', dir: 'L', track: '4T', x: 444, y: 308, btnPos: { x: 416, y: 288 }, btnLabel: '◀4L' },
      '8L': { id: '8L', name: '8L 5番上り出発', shortRole: '5番上発', kind: 'departure', dir: 'L', track: '5T', x: 444, y: 356, btnPos: { x: 416, y: 396 }, btnLabel: '◀8L' },
      '10L': { id: '10L', name: '10L 貨物上り出発', shortRole: '貨物上発', kind: 'departure', dir: 'L', track: '6T', x: 444, y: 428, btnPos: { x: 416, y: 478 }, btnLabel: '◀10L' }
    },
    EXIT_BUTTONS: {
      'EXIT-1T': { id: 'EXIT-1T', label: '1番着', targetTrack: '1T', x: 740, y: 140 },
      'EXIT-2T': { id: 'EXIT-2T', label: '2番着', targetTrack: '2T', x: 834, y: 140 },
      'EXIT-3T': { id: 'EXIT-3T', label: '3番着', targetTrack: '3T', x: 740, y: 290 },
      'EXIT-4T': { id: 'EXIT-4T', label: '4番着', targetTrack: '4T', x: 834, y: 290 },
      'EXIT-5T': { id: 'EXIT-5T', label: '5番着', targetTrack: '5T', x: 786, y: 406 },
      'EXIT-6T': { id: 'EXIT-6T', label: '側線着', targetTrack: '6T', x: 786, y: 482 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '東本線発▶', targetTrack: 'AT2D', x: 1368, y: 66 },
      'EXIT-BR': { id: 'EXIT-BR', label: '支線発▶', targetTrack: 'AT3B', x: 1368, y: 296 },
      'EXIT-UP': { id: 'EXIT-UP', label: '◀西上り発', targetTrack: 'AT1U', x: 96, y: 332 }
    },
    ROUTES: {
      // 西下り場内 (1R) -> 1T / 2T / 3T
      '1R-1T': { id: '1R-1T', name: '1R → 1番線（下り本線）', signal: '1R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '1T', lockedTracks: ['11T', '1T'], turnouts: { '11': 'N' }, polyline: [[230, 96], [420, 96], [980, 96]] },
      '1R-2T': { id: '1R-2T', name: '1R → 2番線（下り待避/支線）', signal: '1R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '2T', lockedTracks: ['11T', '2T'], turnouts: { '11': 'R', '13': 'N' }, polyline: [[230, 96], [274, 96], [336, 180], [420, 180], [980, 180]] },
      '1R-3T': { id: '1R-3T', name: '1R → 3番線（中線/支線）', signal: '1R', exitBtn: 'EXIT-3T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '3T', lockedTracks: ['11T', '3T'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[230, 96], [274, 96], [336, 180], [386, 248], [420, 248], [980, 248]] },

      // 下り出発 (東本線 & 山手支線)
      '3R-DOWN': { id: '3R-DOWN', name: '3R → 東本線（下り）', signal: '3R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '12T', destTrack: 'AT2D', lockedTracks: ['12T', 'AT2D'], turnouts: { '12': 'N' }, polyline: [[980, 96], [1180, 96], [1432, 96]] },
      '5R-DOWN': { id: '5R-DOWN', name: '5R → 東本線（下り）', signal: '5R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '12T', destTrack: 'AT2D', lockedTracks: ['12T', 'AT2D'], turnouts: { '12': 'R' }, polyline: [[980, 180], [1052, 180], [1118, 96], [1180, 96], [1432, 96]] },
      '5R-BR': { id: '5R-BR', name: '5R → 山手支線（単線）', signal: '5R', exitBtn: 'EXIT-BR', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '15T', destTrack: 'AT3B', lockedTracks: ['15T', 'AT3B'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[980, 180], [1034, 180], [1094, 248], [1180, 248], [1432, 248]] },
      '7R-BR': { id: '7R-BR', name: '7R → 山手支線（単線）', signal: '7R', exitBtn: 'EXIT-BR', kind: 'departure', dir: 'R', fromTrack: '3T', throatTrack: '15T', destTrack: 'AT3B', lockedTracks: ['15T', 'AT3B'], turnouts: { '21': 'N', '23': 'N' }, polyline: [[980, 248], [1180, 248], [1432, 248]] },

      // 支線上り場内 (12L) -> 3T / 4T
      '12L-3T': { id: '12L-3T', name: '12L → 3番線（中線）', signal: '12L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'AT3B', throatTrack: '15T', destTrack: '3T', lockedTracks: ['15T', '3T'], turnouts: { '21': 'N', '23': 'N' }, polyline: [[1180, 248], [980, 248], [420, 248]] },
      '12L-4T': { id: '12L-4T', name: '12L → 4番線（上り待避）', signal: '12L', exitBtn: 'EXIT-4T', kind: 'home', dir: 'L', fromTrack: 'AT3B', throatTrack: '15T', destTrack: '4T', lockedTracks: ['15T', '4T'], turnouts: { '23': 'R' }, polyline: [[1180, 248], [1118, 248], [1042, 326], [980, 326], [420, 326]] },

      // 東上り場内 (2L) -> 4T / 5T / 6T
      '2L-5T': { id: '2L-5T', name: '2L → 5番線（上り本線）', signal: '2L', exitBtn: 'EXIT-5T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '5T', lockedTracks: ['14T', '5T'], turnouts: { '14': 'N', '16': 'N' }, polyline: [[1180, 372], [980, 372], [420, 372]] },
      '2L-4T': { id: '2L-4T', name: '2L → 4番線（上り待避）', signal: '2L', exitBtn: 'EXIT-4T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '4T', lockedTracks: ['14T', '4T'], turnouts: { '14': 'R' }, polyline: [[1180, 372], [1114, 372], [1058, 326], [980, 326], [420, 326]] },
      '2L-6T': { id: '2L-6T', name: '2L → 貨物側線（6T）', signal: '2L', exitBtn: 'EXIT-6T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '6T', lockedTracks: ['14T', '6T'], turnouts: { '14': 'N', '16': 'R' }, polyline: [[1180, 372], [1100, 372], [1048, 446], [980, 446], [420, 446]] },

      // 西上り出発 (6L / 4L / 8L / 10L -> AT1U)
      '6L-UP': { id: '6L-UP', name: '6L → 西本線（上り）', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '15': 'R', '17': 'R' }, polyline: [[420, 248], [382, 248], [336, 326], [280, 372], [230, 372], [28, 372]] },
      '4L-UP': { id: '4L-UP', name: '4L → 西本線（上り）', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '4T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '15': 'R', '17': 'N' }, polyline: [[420, 326], [336, 326], [280, 372], [230, 372], [28, 372]] },
      '8L-UP': { id: '8L-UP', name: '8L → 西本線（上り）', signal: '8L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '5T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '15': 'N', '19': 'N' }, polyline: [[420, 372], [230, 372], [28, 372]] },
      '10L-UP': { id: '10L-UP', name: '10L → 西本線（上り）', signal: '10L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '6T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '15': 'N', '19': 'R' }, polyline: [[420, 446], [368, 446], [312, 372], [230, 372], [28, 372]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1D') return [[52, 96], [188, 96]];
      if (trackId === 'AT2D') return [[1180, 96], [1432, 96]];
      if (trackId === 'AT3B') return dir === 'R' ? [[1180, 248], [1432, 248]] : [[1408, 248], [1226, 248]];
      if (trackId === 'AT2U') return [[1408, 372], [1226, 372]];
      if (trackId === 'AT1U') return [[230, 372], [28, 372]];
      if (trackId === '1T') return [[420, 96], [980, 96]];
      if (trackId === '2T') return [[420, 180], [980, 180]];
      if (trackId === '3T') return dir === 'R' ? [[420, 248], [980, 248]] : [[980, 248], [420, 248]];
      if (trackId === '4T') return [[980, 326], [420, 326]];
      if (trackId === '5T') return [[980, 372], [420, 372]];
      if (trackId === '6T') return [[980, 446], [420, 446]];

      if (trackId === '11T') {
        if (viaTrack === '2T') return [[230, 96], [274, 96], [336, 180], [420, 180]];
        if (viaTrack === '3T') return [[230, 96], [274, 96], [336, 180], [386, 248], [420, 248]];
        return [[230, 96], [420, 96]];
      }
      if (trackId === '12T') {
        if (viaTrack === '2T') return [[980, 180], [1052, 180], [1118, 96], [1180, 96]];
        return [[980, 96], [1180, 96]];
      }
      if (trackId === '15T') {
        if (viaTrack === '2T') return [[980, 180], [1034, 180], [1094, 248], [1180, 248]];
        if (viaTrack === '4T') return [[1180, 248], [1118, 248], [1042, 326], [980, 326]];
        return dir === 'R' ? [[980, 248], [1180, 248]] : [[1180, 248], [980, 248]];
      }
      if (trackId === '14T') {
        if (viaTrack === '4T') return [[1180, 372], [1114, 372], [1058, 326], [980, 326]];
        if (viaTrack === '6T') return [[1180, 372], [1100, 372], [1048, 446], [980, 446]];
        return [[1180, 372], [980, 372]];
      }
      if (trackId === '13T') {
        if (viaTrack === '3T') return [[420, 248], [382, 248], [336, 326], [280, 372], [230, 372]];
        if (viaTrack === '4T') return [[420, 326], [336, 326], [280, 372], [230, 372]];
        if (viaTrack === '6T') return [[420, 446], [368, 446], [312, 372], [230, 372]];
        return [[420, 372], [230, 372]];
      }
      return [[730, 248], [730, 248]];
    },
    branchMatches(targetBranch, segBranch) {
      if (targetBranch === segBranch) return true;
      if ((targetBranch === '2T' || targetBranch === '3T') && segBranch === '23T') return true;
      if ((targetBranch === '3T' || targetBranch === '4T') && segBranch === '34T') return true;
      return false;
    }
  };

  // =========================================================================
  // STAGE 5: 新川操車場駅（実時間1:1・複線＋引上線＋車両留置線＋貨物仕訳線 — 入換マスター編）
  // =========================================================================
  const STAGE5 = {
    id: 'stage5',
    badge: 'Stage 5',
    clockScale: 1, // 実時間 1:1
    gameClockScale: 15,
    defaultClockMode: 'real',
    name: '新川操車場駅（入換・出庫・入庫）',
    fullTitle: '新川操車場駅 入換対応電子連動制御盤',
    subtitle: 'Stage 5 ｜ 実時間(1:1) 複線2面4線＋引上線＋車両留置線＋貨物仕訳線（入換マスター編）',
    desc: '留置線からの出庫入換・当駅止まりの入庫入換・貨物仕訳線への入換を引上線(HD1)で折り返しながら、本線列車と並行してさばく最高難度ステージ。',
    diffLabel: '入換・極難',
    diffClass: 'diff-hard',
    viewBox: '0 0 1460 520',
    vbW: 1460,
    vbH: 520,
    approachLabels: { down: '下り接近 (西本線)', up: '上り接近 (東本線)' },
    timetableHeaders: {
      title: '運転・入換ダイヤ（新川操車場駅・実時間1:1）',
      meta: '出庫: 留置1/貨物庫→引上線→2・3番→発車 ／ 入庫: 到着→2・3番→引上線→留置1/貨物庫',
      col4: '到着/出庫',
      col5: '発車/入換'
    },
    boardDecor: {
      stationPlates: [{ cx: 730, w: 390, text: '新 川 操 車 場 駅  入 換 連 動 盤' }],
      dirPlates: [
        { x: 26, y: 18, w: 132, text: '◀ 西本線（複線）' },
        { x: 1296, y: 18, w: 134, text: '東本線（複線）▶' }
      ],
      extraLabels: [
        { x: 1252, y: 210, w: 162, h: 22, text: '引上線（HD1・折返専用）' }
      ],
      platforms: [
        { x: 468, y: 120, w: 464, h: 32, labelW: 156, title: '1・2番ホーム（下り・折返）', isFreight: false },
        { x: 468, y: 270, w: 464, h: 32, labelW: 156, title: '3・4番ホーム（中線・上り）', isFreight: false },
        { x: 468, y: 392, w: 464, h: 28, labelW: 154, title: '車両留置線（ST1・出庫/入庫）', isFreight: true },
        { x: 468, y: 472, w: 464, h: 28, labelW: 154, title: '貨物仕訳線（FT1・貨物入換）', isFreight: true }
      ],
      joints: [
        [230, 94], [420, 94], [420, 176], [420, 244],
        [980, 94], [980, 176], [980, 244], [1180, 94], [1180, 244],
        [230, 326], [420, 326], [980, 326], [1180, 326],
        [980, 378], [980, 452]
      ]
    },
    leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '西下場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-3R', title: '3R', sub: '1番下発', leftSig: null, rightSig: '3R' },
        { id: 'LVR-2T', title: '4L / 5R', sub: '2番折返', leftSig: '4L', rightSig: '5R' },
        { id: 'LVR-3T', title: '6L / 7R', sub: '3番中線', leftSig: '6L', rightSig: '7R' },
        { id: 'LVR-2L', title: '2L', sub: '東上場内', leftSig: '2L', rightSig: null },
        { id: 'LVR-8L', title: '8L', sub: '4番上発', leftSig: '8L', rightSig: null },
        { id: 'LVR-13R', title: '13R', sub: '留置入換', leftSig: null, rightSig: '13R' },
        { id: 'LVR-15R', title: '15R', sub: '貨物入換', leftSig: null, rightSig: '15R' },
        { id: 'LVR-14L', title: '14L', sub: '引上入換', leftSig: '14L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '西下本' }, { id: '13', sub: '西下中' },
        { id: '12', sub: '東下本' }, { id: '14', sub: '東上本' },
        { id: '15', sub: '西上本' }, { id: '17', sub: '西上2番' },
        { id: '21', sub: '引上2番' }, { id: '23', sub: '引上留置' }, { id: '25', sub: '引上貨物' }
      ]
    },
    TRACKS: {
      // --- 西・下り ---
      AT1D: { id: 'AT1D', name: '西本線 下り接近（AT1D）', shortName: '下り接近', isApproach: true, segments: [{ x1: 28, y1: 94, x2: 230, y2: 94 }], labelPos: { x: 128, y: 116 } },
      '11T': {
        id: '11T', name: '西下り転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 230, y1: 94, x2: 420, y2: 94, branch: '1T' },
          { x1: 274, y1: 94, x2: 336, y2: 176, branch: '23T' },
          { x1: 336, y1: 176, x2: 420, y2: 176, branch: '2T' },
          { x1: 336, y1: 176, x2: 386, y2: 244, branch: '3T' },
          { x1: 386, y1: 244, x2: 420, y2: 244, branch: '3T' }
        ], labelPos: { x: 300, y: 74 }
      },
      // --- 駅構内ホーム 4線 ---
      '1T': { id: '1T', name: '1番線・下り本線（1T）', shortName: '1番(下本)', isPlatform: true, segments: [{ x1: 420, y1: 94, x2: 980, y2: 94 }], labelPos: { x: 515, y: 80 } },
      '2T': { id: '2T', name: '2番線・折返/待避（2T）', shortName: '2番(折返)', isPlatform: true, segments: [{ x1: 420, y1: 176, x2: 980, y2: 176 }], labelPos: { x: 515, y: 194 } },
      '3T': { id: '3T', name: '3番線・中線/入換（3T）', shortName: '3番(中線)', isPlatform: true, segments: [{ x1: 420, y1: 244, x2: 980, y2: 244 }], labelPos: { x: 515, y: 230 } },
      '4T': { id: '4T', name: '4番線・上り本線（4T）', shortName: '4番(上本)', isPlatform: true, segments: [{ x1: 420, y1: 326, x2: 980, y2: 326 }], labelPos: { x: 515, y: 344 } },

      // --- 操車場 留置線（行止り・東側接続） ---
      ST1: { id: 'ST1', name: '車両留置線（ST1）', shortName: '車両留置', isDepot: true, segments: [{ x1: 468, y1: 378, x2: 980, y2: 378 }], labelPos: { x: 525, y: 368 } },
      FT1: { id: 'FT1', name: '貨物仕訳線（FT1）', shortName: '貨物仕訳', isFreight: true, isDepot: true, segments: [{ x1: 468, y1: 452, x2: 980, y2: 452 }], labelPos: { x: 525, y: 442 } },

      // --- 東・下り本線進出 ---
      '12T': {
        id: '12T', name: '東下り転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 980, y1: 94, x2: 1180, y2: 94, branch: '1T' },
          { x1: 980, y1: 176, x2: 1052, y2: 176, branch: '2T' },
          { x1: 1052, y1: 176, x2: 1118, y2: 94, branch: '2T' }
        ], labelPos: { x: 1106, y: 74 }
      },
      AT2D: { id: 'AT2D', name: '東本線 下り進出（AT2D）', shortName: '東下り出', isApproach: true, segments: [{ x1: 1180, y1: 94, x2: 1432, y2: 94 }], labelPos: { x: 1306, y: 116 } },

      // --- 東・入換転てつ器区間（15T）＆ 引上線（HD1） ---
      '15T': {
        id: '15T', name: '東入換転てつ器区間（15T）', shortName: '15T(入換)', isThroat: true,
        segments: [
          { x1: 980, y1: 244, x2: 1180, y2: 244, branch: '3T' },
          { x1: 980, y1: 176, x2: 1034, y2: 176, branch: '2T' },
          { x1: 1034, y1: 176, x2: 1094, y2: 244, branch: '2T' },
          { x1: 980, y1: 378, x2: 1050, y2: 378, branch: 'ST1' },
          { x1: 1050, y1: 378, x2: 1126, y2: 244, branch: 'STFT' },
          { x1: 980, y1: 452, x2: 1024, y2: 452, branch: 'FT1' },
          { x1: 1024, y1: 452, x2: 1072, y2: 378, branch: 'FT1' }
        ], labelPos: { x: 1104, y: 210 }
      },
      HD1: { id: 'HD1', name: '東引上線（HD1）', shortName: '引上線HD1', isHeadshunt: true, segments: [{ x1: 1180, y1: 244, x2: 1420, y2: 244 }], labelPos: { x: 1306, y: 266 } },

      // --- 東・上り本線接近 ---
      '14T': {
        id: '14T', name: '東上り転てつ器区間（14T）', shortName: '14T', isThroat: true,
        segments: [
          { x1: 980, y1: 326, x2: 1180, y2: 326, branch: '4T' },
          { x1: 980, y1: 244, x2: 1044, y2: 244, branch: '3T' },
          { x1: 1044, y1: 244, x2: 1118, y2: 326, branch: '3T' }
        ], labelPos: { x: 1134, y: 306 }
      },
      AT2U: { id: 'AT2U', name: '東本線 上り接近（AT2U）', shortName: '東上り接', isApproach: true, segments: [{ x1: 1180, y1: 326, x2: 1432, y2: 326 }], labelPos: { x: 1306, y: 348 } },

      // --- 西・上り本線進出 ---
      '13T': {
        id: '13T', name: '西上り転てつ器区間（13T）', shortName: '13T', isThroat: true,
        segments: [
          { x1: 230, y1: 326, x2: 420, y2: 326, branch: '4T' },
          { x1: 280, y1: 326, x2: 336, y2: 244, branch: '23T' },
          { x1: 336, y1: 244, x2: 420, y2: 244, branch: '3T' },
          { x1: 336, y1: 244, x2: 382, y2: 176, branch: '2T' },
          { x1: 382, y1: 176, x2: 420, y2: 176, branch: '2T' }
        ], labelPos: { x: 266, y: 306 }
      },
      AT1U: { id: 'AT1U', name: '西本線 上り進出（AT1U）', shortName: '西上り出', isApproach: true, segments: [{ x1: 28, y1: 326, x2: 230, y2: 326 }], labelPos: { x: 128, y: 348 } }
    },
    TURNOUTS: {
      '11': { id: '11', name: '11号転てつ器', track: '11T', x: 274, y: 94, normalEnd: { x: 298, y: 94 }, reverseEnd: { x: 290, y: 116 }, labelPos: { x: 264, y: 116 } },
      '13': { id: '13', name: '13号転てつ器', track: '11T', x: 336, y: 176, normalEnd: { x: 360, y: 176 }, reverseEnd: { x: 352, y: 198 }, labelPos: { x: 322, y: 196 } },
      '12': { id: '12', name: '12号転てつ器', track: '12T', x: 1118, y: 94, normalEnd: { x: 1094, y: 94 }, reverseEnd: { x: 1102, y: 116 }, labelPos: { x: 1126, y: 116 } },
      '14': { id: '14', name: '14号転てつ器', track: '14T', x: 1118, y: 326, normalEnd: { x: 1094, y: 326 }, reverseEnd: { x: 1102, y: 306 }, labelPos: { x: 1126, y: 346 } },
      '15': { id: '15', name: '15号転てつ器', track: '13T', x: 280, y: 326, normalEnd: { x: 304, y: 326 }, reverseEnd: { x: 296, y: 304 }, labelPos: { x: 270, y: 348 } },
      '17': { id: '17', name: '17号2番転てつ器', track: '13T', x: 336, y: 244, normalEnd: { x: 360, y: 244 }, reverseEnd: { x: 352, y: 222 }, labelPos: { x: 322, y: 266 } },
      '21': { id: '21', name: '21号入換転てつ器', track: '15T', x: 1094, y: 244, normalEnd: { x: 1070, y: 244 }, reverseEnd: { x: 1076, y: 224 }, labelPos: { x: 1090, y: 264 } },
      '23': { id: '23', name: '23号留置転てつ器', track: '15T', x: 1126, y: 244, normalEnd: { x: 1150, y: 244 }, reverseEnd: { x: 1112, y: 268 }, labelPos: { x: 1144, y: 266 } },
      '25': { id: '25', name: '25号貨物転てつ器', track: '15T', x: 1072, y: 378, normalEnd: { x: 1048, y: 378 }, reverseEnd: { x: 1058, y: 400 }, labelPos: { x: 1086, y: 398 } }
    },
    SIGNALS: {
      '1R': { id: '1R', name: '1R 西下り場内', shortRole: '西下場内', kind: 'home', dir: 'R', track: 'AT1D', x: 222, y: 76, btnPos: { x: 196, y: 48 }, btnLabel: '1R▶' },
      '3R': { id: '3R', name: '3R 1番下り出発', shortRole: '1番下発', kind: 'departure', dir: 'R', track: '1T', x: 954, y: 76, btnPos: { x: 974, y: 48 }, btnLabel: '3R▶' },
      '5R': { id: '5R', name: '5R 2番下り/入換', shortRole: '2番下/入換', kind: 'departure', dir: 'R', track: '2T', x: 954, y: 158, btnPos: { x: 974, y: 128 }, btnLabel: '5R▶' },
      '7R': { id: '7R', name: '7R 3番入換出発', shortRole: '3番入換', kind: 'shunt', dir: 'R', track: '3T', x: 954, y: 226, btnPos: { x: 974, y: 198 }, btnLabel: '7R▶' },
      '13R': { id: '13R', name: '13R 留置線入換', shortRole: '留置入換', kind: 'shunt', dir: 'R', track: 'ST1', x: 954, y: 360, btnPos: { x: 974, y: 398 }, btnLabel: '13R▶' },
      '15R': { id: '15R', name: '15R 貨物庫入換', shortRole: '貨物入換', kind: 'shunt', dir: 'R', track: 'FT1', x: 954, y: 434, btnPos: { x: 974, y: 478 }, btnLabel: '15R▶' },
      '14L': { id: '14L', name: '14L 引上線入換', shortRole: '引上入換', kind: 'shunt', dir: 'L', track: 'HD1', x: 1188, y: 226, btnPos: { x: 1208, y: 186 }, btnLabel: '◀14L' },
      '2L': { id: '2L', name: '2L 東上り場内', shortRole: '東上場内', kind: 'home', dir: 'L', track: 'AT2U', x: 1188, y: 308, btnPos: { x: 1216, y: 378 }, btnLabel: '◀2L' },
      '4L': { id: '4L', name: '4L 2番上り出発', shortRole: '2番上発', kind: 'departure', dir: 'L', track: '2T', x: 444, y: 158, btnPos: { x: 416, y: 132 }, btnLabel: '◀4L' },
      '6L': { id: '6L', name: '6L 3番上り出発', shortRole: '3番上発', kind: 'departure', dir: 'L', track: '3T', x: 444, y: 226, btnPos: { x: 416, y: 212 }, btnLabel: '◀6L' },
      '8L': { id: '8L', name: '8L 4番上り出発', shortRole: '4番上発', kind: 'departure', dir: 'L', track: '4T', x: 444, y: 308, btnPos: { x: 416, y: 292 }, btnLabel: '◀8L' }
    },
    EXIT_BUTTONS: {
      'EXIT-1T': { id: 'EXIT-1T', label: '1番着', targetTrack: '1T', x: 740, y: 136 },
      'EXIT-2T': { id: 'EXIT-2T', label: '2番着', targetTrack: '2T', x: 834, y: 136 },
      'EXIT-3T': { id: 'EXIT-3T', label: '3番着', targetTrack: '3T', x: 740, y: 286 },
      'EXIT-4T': { id: 'EXIT-4T', label: '4番着', targetTrack: '4T', x: 834, y: 286 },
      'EXIT-ST1': { id: 'EXIT-ST1', label: '留置1着', targetTrack: 'ST1', x: 786, y: 406 },
      'EXIT-FT1': { id: 'EXIT-FT1', label: '貨物庫着', targetTrack: 'FT1', x: 786, y: 486 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '東本線発▶', targetTrack: 'AT2D', x: 1368, y: 64 },
      'EXIT-HD1': { id: 'EXIT-HD1', label: '引上線着▶', targetTrack: 'HD1', x: 1368, y: 292 },
      'EXIT-UP': { id: 'EXIT-UP', label: '◀西上り発', targetTrack: 'AT1U', x: 96, y: 286 }
    },
    ROUTES: {
      // 西下り場内 (1R)
      '1R-1T': { id: '1R-1T', name: '1R → 1番線（下り本線）', signal: '1R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '1T', lockedTracks: ['11T', '1T'], turnouts: { '11': 'N' }, polyline: [[230, 94], [420, 94], [980, 94]] },
      '1R-2T': { id: '1R-2T', name: '1R → 2番線（折返/待避）', signal: '1R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '2T', lockedTracks: ['11T', '2T'], turnouts: { '11': 'R', '13': 'N' }, polyline: [[230, 94], [274, 94], [336, 176], [420, 176], [980, 176]] },
      '1R-3T': { id: '1R-3T', name: '1R → 3番線（中線/入換）', signal: '1R', exitBtn: 'EXIT-3T', kind: 'home', dir: 'R', fromTrack: 'AT1D', throatTrack: '11T', destTrack: '3T', lockedTracks: ['11T', '3T'], conflictRoutes: ['4L-UP'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[230, 94], [274, 94], [336, 176], [386, 244], [420, 244], [980, 244]] },

      // 東下り本線出発
      '3R-DOWN': { id: '3R-DOWN', name: '3R → 東本線（下り）', signal: '3R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '12T', destTrack: 'AT2D', lockedTracks: ['12T', 'AT2D'], turnouts: { '12': 'N' }, polyline: [[980, 94], [1180, 94], [1432, 94]] },
      '5R-DOWN': { id: '5R-DOWN', name: '5R → 東本線（下り）', signal: '5R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '12T', destTrack: 'AT2D', lockedTracks: ['12T', 'AT2D'], turnouts: { '12': 'R' }, polyline: [[980, 176], [1052, 176], [1118, 94], [1180, 94], [1432, 94]] },

      // 東・入換進路 → 引上線 (HD1)
      '5R-HD1': { id: '5R-HD1', name: '5R → 引上線（入換）', signal: '5R', exitBtn: 'EXIT-HD1', kind: 'departure', isShunt: true, dir: 'R', fromTrack: '2T', throatTrack: '15T', destTrack: 'HD1', lockedTracks: ['15T', 'HD1'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[980, 176], [1034, 176], [1094, 244], [1180, 244], [1420, 244]] },
      '7R-HD1': { id: '7R-HD1', name: '7R → 引上線（入換）', signal: '7R', exitBtn: 'EXIT-HD1', kind: 'departure', isShunt: true, dir: 'R', fromTrack: '3T', throatTrack: '15T', destTrack: 'HD1', lockedTracks: ['15T', 'HD1'], turnouts: { '21': 'N', '23': 'N' }, polyline: [[980, 244], [1180, 244], [1420, 244]] },
      '13R-HD1': { id: '13R-HD1', name: '13R → 引上線（出庫入換）', signal: '13R', exitBtn: 'EXIT-HD1', kind: 'departure', isShunt: true, dir: 'R', fromTrack: 'ST1', throatTrack: '15T', destTrack: 'HD1', lockedTracks: ['15T', '14T', 'HD1'], turnouts: { '23': 'R', '25': 'N' }, polyline: [[980, 378], [1050, 378], [1126, 244], [1180, 244], [1420, 244]] },
      '15R-HD1': { id: '15R-HD1', name: '15R → 引上線（貨物出庫）', signal: '15R', exitBtn: 'EXIT-HD1', kind: 'departure', isShunt: true, dir: 'R', fromTrack: 'FT1', throatTrack: '15T', destTrack: 'HD1', lockedTracks: ['15T', '14T', 'HD1'], turnouts: { '23': 'R', '25': 'R' }, polyline: [[980, 452], [1024, 452], [1072, 378], [1126, 244], [1180, 244], [1420, 244]] },

      // 引上線 (14L) からの折返入換進路 → 2T / 3T / ST1 / FT1
      '14L-2T': { id: '14L-2T', name: '14L → 2番線（出庫入換）', signal: '14L', exitBtn: 'EXIT-2T', kind: 'home', isShunt: true, dir: 'L', fromTrack: 'HD1', throatTrack: '15T', destTrack: '2T', lockedTracks: ['15T', '2T'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[1180, 244], [1094, 244], [1034, 176], [980, 176], [420, 176]] },
      '14L-3T': { id: '14L-3T', name: '14L → 3番線（出庫入換）', signal: '14L', exitBtn: 'EXIT-3T', kind: 'home', isShunt: true, dir: 'L', fromTrack: 'HD1', throatTrack: '15T', destTrack: '3T', lockedTracks: ['15T', '3T'], turnouts: { '21': 'N', '23': 'N' }, polyline: [[1180, 244], [980, 244], [420, 244]] },
      '14L-ST1': { id: '14L-ST1', name: '14L → 車両留置線（入庫）', signal: '14L', exitBtn: 'EXIT-ST1', kind: 'home', isShunt: true, dir: 'L', fromTrack: 'HD1', throatTrack: '15T', destTrack: 'ST1', lockedTracks: ['15T', '14T', 'ST1'], turnouts: { '23': 'R', '25': 'N' }, polyline: [[1180, 244], [1126, 244], [1050, 378], [980, 378], [468, 378]] },
      '14L-FT1': { id: '14L-FT1', name: '14L → 貨物仕訳線（入庫）', signal: '14L', exitBtn: 'EXIT-FT1', kind: 'home', isShunt: true, dir: 'L', fromTrack: 'HD1', throatTrack: '15T', destTrack: 'FT1', lockedTracks: ['15T', '14T', 'FT1'], turnouts: { '23': 'R', '25': 'R' }, polyline: [[1180, 244], [1126, 244], [1072, 378], [1024, 452], [980, 452], [468, 452]] },

      // 東上り場内 (2L)
      '2L-4T': { id: '2L-4T', name: '2L → 4番線（上り本線）', signal: '2L', exitBtn: 'EXIT-4T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '4T', lockedTracks: ['14T', '4T'], turnouts: { '14': 'N' }, polyline: [[1180, 326], [980, 326], [420, 326]] },
      '2L-3T': { id: '2L-3T', name: '2L → 3番線（中線/入換）', signal: '2L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'AT2U', throatTrack: '14T', destTrack: '3T', lockedTracks: ['14T', '3T'], turnouts: { '14': 'R' }, polyline: [[1180, 326], [1118, 326], [1044, 244], [980, 244], [420, 244]] },

      // 西上り出発 (4L / 6L / 8L -> AT1U)
      '4L-UP': { id: '4L-UP', name: '4L → 西本線（上り）', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '2T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], conflictRoutes: ['1R-3T'], turnouts: { '15': 'R', '17': 'R' }, polyline: [[420, 176], [382, 176], [336, 244], [280, 326], [230, 326], [28, 326]] },
      '6L-UP': { id: '6L-UP', name: '6L → 西本線（上り）', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '15': 'R', '17': 'N' }, polyline: [[420, 244], [336, 244], [280, 326], [230, 326], [28, 326]] },
      '8L-UP': { id: '8L-UP', name: '8L → 西本線（上り）', signal: '8L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: '4T', throatTrack: '13T', destTrack: 'AT1U', lockedTracks: ['13T', 'AT1U'], turnouts: { '15': 'N' }, polyline: [[420, 326], [230, 326], [28, 326]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1D') return [[52, 94], [188, 94]];
      if (trackId === 'AT2D') return [[1180, 94], [1432, 94]];
      if (trackId === 'AT2U') return [[1408, 326], [1226, 326]];
      if (trackId === 'AT1U') return [[230, 326], [28, 326]];
      if (trackId === 'HD1') return dir === 'R' ? [[1180, 244], [1345, 244]] : [[1345, 244], [1226, 244]];
      if (trackId === '1T') return [[420, 94], [980, 94]];
      if (trackId === '2T') return dir === 'R' ? [[420, 176], [980, 176]] : [[980, 176], [420, 176]];
      if (trackId === '3T') return dir === 'R' ? [[420, 244], [980, 244]] : [[980, 244], [420, 244]];
      if (trackId === '4T') return [[980, 326], [420, 326]];
      if (trackId === 'ST1') return dir === 'R' ? [[680, 378], [980, 378]] : [[980, 378], [680, 378]];
      if (trackId === 'FT1') return dir === 'R' ? [[680, 452], [980, 452]] : [[980, 452], [680, 452]];

      if (trackId === '11T') {
        if (viaTrack === '2T') return [[230, 94], [274, 94], [336, 176], [420, 176]];
        if (viaTrack === '3T') return [[230, 94], [274, 94], [336, 176], [386, 244], [420, 244]];
        return [[230, 94], [420, 94]];
      }
      if (trackId === '12T') {
        if (viaTrack === '2T') return [[980, 176], [1052, 176], [1118, 94], [1180, 94]];
        return [[980, 94], [1180, 94]];
      }
      if (trackId === '14T') {
        if (viaTrack === '3T') return [[1180, 326], [1118, 326], [1044, 244], [980, 244]];
        return [[1180, 326], [980, 326]];
      }
      if (trackId === '13T') {
        if (viaTrack === '2T') return [[420, 176], [382, 176], [336, 244], [280, 326], [230, 326]];
        if (viaTrack === '3T') return [[420, 244], [336, 244], [280, 326], [230, 326]];
        return [[420, 326], [230, 326]];
      }
      if (trackId === '15T') {
        if (viaTrack === '2T') return dir === 'R' ? [[980, 176], [1034, 176], [1094, 244], [1180, 244]] : [[1180, 244], [1094, 244], [1034, 176], [980, 176]];
        if (viaTrack === 'ST1') return dir === 'R' ? [[980, 378], [1050, 378], [1126, 244], [1180, 244]] : [[1180, 244], [1126, 244], [1050, 378], [980, 378]];
        if (viaTrack === 'FT1') return dir === 'R' ? [[980, 452], [1024, 452], [1072, 378], [1126, 244], [1180, 244]] : [[1180, 244], [1126, 244], [1072, 378], [1024, 452], [980, 452]];
        return dir === 'R' ? [[980, 244], [1180, 244]] : [[1180, 244], [980, 244]];
      }
      return [[730, 244], [730, 244]];
    },
    branchMatches(targetBranch, segBranch) {
      if (targetBranch === segBranch) return true;
      if ((targetBranch === '2T' || targetBranch === '3T') && segBranch === '23T') return true;
      if ((targetBranch === 'ST1' || targetBranch === 'FT1') && segBranch === 'STFT') return true;
      return false;
    }
  };

  // =========================================================================
  // STAGE 6: あおば渓谷線（3駅連繋ローカル線CTC・入換あり・ゆったり編）
  //   桜町駅(2面2線+車庫ST1) ══ BT1 ══ 白樺駅(2面2線+貨物3T) ══ BT2 ══ 楓川駅(2面2線+留置KT3)
  // =========================================================================
  const STAGE6 = {
    id: 'stage6',
    badge: 'Stage 6',
    clockScale: 10, // ゲーム時間時は10倍時計、デフォルトは実時間(等倍1:1)
    gameClockScale: 10,
    defaultClockMode: 'real',
    name: 'あおば渓谷線（3駅・入換・ゆったり）',
    fullTitle: 'あおば渓谷線 3駅連繋CTC電子連動盤',
    subtitle: 'Stage 6 ｜ ローカル単線3駅（桜町＋車庫 ⇔ 白樺＋貨物 ⇔ 楓川＋留置）ゆったり運転',
    desc: '桜町・白樺・楓川の3駅を2つの単線区間で結ぶローカル線。本数は控えめでゆったり進められ、車庫からの出庫入換・留置線への入庫・貨物待避をのんびり楽しめます。',
    diffLabel: 'ゆったり・3駅',
    diffClass: 'diff-normal',
    viewBox: '0 0 1560 440',
    vbW: 1560,
    vbH: 440,
    approachLabels: { down: '下り接近 (西連絡線)', up: '上り接近 (青葉方)' },
    timetableHeaders: {
      title: '運転・入換ダイヤ（あおば渓谷線 3駅・ゆったり）',
      meta: '下り: 桜町(車庫)→BT1→白樺(貨物)→BT2→楓川(留置) ／ 上り: 青葉→楓川→白樺→桜町',
      col4: '始発/桜町',
      col5: '楓川/終着'
    },
    boardDecor: {
      stationPlates: [
        { cx: 280, w: 190, text: '桜 町 駅' },
        { cx: 780, w: 190, text: '白 樺 駅' },
        { cx: 1280, w: 190, text: '楓 川 駅' }
      ],
      dirPlates: [
        { x: 24, y: 18, w: 122, text: '◀ 西連絡線' },
        { x: 1414, y: 18, w: 122, text: '青葉方面 ▶' }
      ],
      extraLabels: [
        { x: 478, y: 19, w: 104, h: 22, text: '単線 BT1' },
        { x: 978, y: 19, w: 104, h: 22, text: '単線 BT2' }
      ],
      platforms: [
        { x: 204, y: 76, w: 152, h: 32, labelW: 72, title: '桜1ホーム', isFreight: false },
        { x: 204, y: 172, w: 152, h: 32, labelW: 72, title: '桜2ホーム', isFreight: false },
        { x: 28, y: 266, w: 112, h: 28, labelW: 96, title: '桜町車庫(ST1)', isFreight: true },

        { x: 704, y: 76, w: 152, h: 32, labelW: 72, title: '白1ホーム', isFreight: false },
        { x: 704, y: 172, w: 152, h: 32, labelW: 72, title: '白2ホーム', isFreight: false },
        { x: 690, y: 350, w: 180, h: 32, labelW: 94, title: '白樺貨物側線', isFreight: true },

        { x: 1204, y: 76, w: 152, h: 32, labelW: 72, title: '楓1ホーム', isFreight: false },
        { x: 1204, y: 172, w: 152, h: 32, labelW: 72, title: '楓2ホーム', isFreight: false },
        { x: 1420, y: 266, w: 112, h: 28, labelW: 96, title: '楓川留置(KT3)', isFreight: true }
      ],
      joints: [
        [106, 140], [186, 140], [186, 232], [374, 140], [374, 232], [454, 140],
        [606, 140], [686, 140], [686, 232], [686, 326], [874, 140], [874, 232], [874, 326], [954, 140],
        [1106, 140], [1186, 140], [1186, 232], [1374, 140], [1374, 232], [1454, 140]
      ]
    },
    leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '桜下場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-13R', title: '13R', sub: '桜車庫出', leftSig: null, rightSig: '13R' },
        { id: 'LVR-S1', title: '4L / 3R', sub: '桜1番発', leftSig: '4L', rightSig: '3R' },
        { id: 'LVR-S2', title: '6L / 5R', sub: '桜2番発', leftSig: '6L', rightSig: '5R' },
        { id: 'LVR-2L', title: '2L', sub: '桜上場内', leftSig: '2L', rightSig: null },
        { id: 'LVR-21R', title: '21R', sub: '白下場内', leftSig: null, rightSig: '21R' },
        { id: 'LVR-1T', title: '24L / 23R', sub: '白1番発', leftSig: '24L', rightSig: '23R' },
        { id: 'LVR-2T', title: '26L / 25R', sub: '白2番発', leftSig: '26L', rightSig: '25R' },
        { id: 'LVR-3T', title: '28L / 27R', sub: '白貨物発', leftSig: '28L', rightSig: '27R' },
        { id: 'LVR-22L', title: '22L', sub: '白上場内', leftSig: '22L', rightSig: null },
        { id: 'LVR-31R', title: '31R', sub: '楓下場内', leftSig: null, rightSig: '31R' },
        { id: 'LVR-K1', title: '34L / 33R', sub: '楓1番発', leftSig: '34L', rightSig: '33R' },
        { id: 'LVR-K2', title: '36L / 35R', sub: '楓2番発', leftSig: '36L', rightSig: '35R' },
        { id: 'LVR-32L', title: '32L', sub: '楓上場内', leftSig: '32L', rightSig: null },
        { id: 'LVR-38L', title: '38L', sub: '楓留置出', leftSig: '38L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '桜西本' }, { id: '13', sub: '桜車庫' }, { id: '12', sub: '桜東' },
        { id: '21', sub: '白西本' }, { id: '23', sub: '白西貨' }, { id: '22', sub: '白東本' }, { id: '24', sub: '白東貨' },
        { id: '31', sub: '楓西' }, { id: '32', sub: '楓東本' }, { id: '34', sub: '楓留置' }
      ]
    },
    TRACKS: {
      // --- 桜町駅 ---
      AT1: { id: 'AT1', name: '西連絡線（AT1）', shortName: 'AT1', isApproach: true, segments: [{ x1: 24, y1: 140, x2: 106, y2: 140 }], labelPos: { x: 64, y: 160 } },
      ST1: { id: 'ST1', name: '桜町車庫（ST1）', shortName: '桜車庫', isDepot: true, segments: [{ x1: 24, y1: 232, x2: 106, y2: 232 }], labelPos: { x: 64, y: 218 } },
      '11T': {
        id: '11T', name: '桜町西本線転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 106, y1: 140, x2: 186, y2: 140, branch: 'S1T' },
          { x1: 128, y1: 140, x2: 166, y2: 232, branch: 'S2T' }
        ], labelPos: { x: 146, y: 102 }
      },
      '13T': {
        id: '13T', name: '桜町車庫入換区間（13T）', shortName: '13T', isThroat: true,
        segments: [
          { x1: 106, y1: 232, x2: 186, y2: 232, branch: 'ST1' }
        ], labelPos: { x: 130, y: 254 }
      },
      S1T: { id: 'S1T', name: '桜町 1番線（S1T）', shortName: '桜1番', isPlatform: true, segments: [{ x1: 186, y1: 140, x2: 374, y2: 140 }], labelPos: { x: 214, y: 158 } },
      S2T: { id: 'S2T', name: '桜町 2番線（S2T）', shortName: '桜2番', isPlatform: true, segments: [{ x1: 186, y1: 232, x2: 374, y2: 232 }], labelPos: { x: 214, y: 252 } },
      '12T': {
        id: '12T', name: '桜町東転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 374, y1: 140, x2: 454, y2: 140, branch: 'S1T' },
          { x1: 374, y1: 232, x2: 432, y2: 140, branch: 'S2T' }
        ], labelPos: { x: 414, y: 102 }
      },

      // --- 駅間 BT1 ---
      BT1: { id: 'BT1', name: '桜町〜白樺 単線区間（BT1）', shortName: 'BT1', isBlock: true, segments: [{ x1: 454, y1: 140, x2: 606, y2: 140 }], labelPos: { x: 530, y: 162 } },

      // --- 白樺駅 ---
      '21T': {
        id: '21T', name: '白樺西転てつ器区間（21T）', shortName: '21T', isThroat: true,
        segments: [
          { x1: 606, y1: 140, x2: 686, y2: 140, branch: '1T' },
          { x1: 626, y1: 140, x2: 654, y2: 232, branch: '23T' },
          { x1: 654, y1: 232, x2: 686, y2: 232, branch: '2T' },
          { x1: 654, y1: 232, x2: 686, y2: 326, branch: '3T' }
        ], labelPos: { x: 646, y: 102 }
      },
      '1T': { id: '1T', name: '白樺 1番線（1T）', shortName: '白1番', isPlatform: true, segments: [{ x1: 686, y1: 140, x2: 874, y2: 140 }], labelPos: { x: 714, y: 158 } },
      '2T': { id: '2T', name: '白樺 2番線（2T）', shortName: '白2番', isPlatform: true, segments: [{ x1: 686, y1: 232, x2: 874, y2: 232 }], labelPos: { x: 714, y: 252 } },
      '3T': { id: '3T', name: '白樺 貨物側線（3T）', shortName: '白貨物', isFreight: true, segments: [{ x1: 686, y1: 326, x2: 874, y2: 326 }], labelPos: { x: 714, y: 312 } },
      '22T': {
        id: '22T', name: '白樺東転てつ器区間（22T）', shortName: '22T', isThroat: true,
        segments: [
          { x1: 874, y1: 140, x2: 954, y2: 140, branch: '1T' },
          { x1: 906, y1: 232, x2: 934, y2: 140, branch: '23T' },
          { x1: 874, y1: 232, x2: 906, y2: 232, branch: '2T' },
          { x1: 874, y1: 326, x2: 906, y2: 232, branch: '3T' }
        ], labelPos: { x: 914, y: 102 }
      },

      // --- 駅間 BT2 ---
      BT2: { id: 'BT2', name: '白樺〜楓川 単線区間（BT2）', shortName: 'BT2', isBlock: true, segments: [{ x1: 954, y1: 140, x2: 1106, y2: 140 }], labelPos: { x: 1030, y: 162 } },

      // --- 楓川駅 ---
      '31T': {
        id: '31T', name: '楓川西転てつ器区間（31T）', shortName: '31T', isThroat: true,
        segments: [
          { x1: 1106, y1: 140, x2: 1186, y2: 140, branch: 'K1T' },
          { x1: 1128, y1: 140, x2: 1186, y2: 232, branch: 'K2T' }
        ], labelPos: { x: 1146, y: 102 }
      },
      K1T: { id: 'K1T', name: '楓川 1番線（K1T）', shortName: '楓1番', isPlatform: true, segments: [{ x1: 1186, y1: 140, x2: 1374, y2: 140 }], labelPos: { x: 1214, y: 158 } },
      K2T: { id: 'K2T', name: '楓川 2番線（K2T）', shortName: '楓2番', isPlatform: true, segments: [{ x1: 1186, y1: 232, x2: 1374, y2: 232 }], labelPos: { x: 1214, y: 252 } },
      '32T': {
        id: '32T', name: '楓川東本線転てつ器区間（32T）', shortName: '32T', isThroat: true,
        segments: [
          { x1: 1374, y1: 140, x2: 1454, y2: 140, branch: 'K1T' },
          { x1: 1394, y1: 232, x2: 1432, y2: 140, branch: 'K2T' }
        ], labelPos: { x: 1414, y: 102 }
      },
      '34T': {
        id: '34T', name: '楓川留置入換区間（34T）', shortName: '34T', isThroat: true,
        segments: [
          { x1: 1374, y1: 232, x2: 1454, y2: 232, branch: 'KT3' }
        ], labelPos: { x: 1428, y: 254 }
      },
      AT2: { id: 'AT2', name: '青葉方接近軌道（AT2）', shortName: 'AT2', isApproach: true, segments: [{ x1: 1454, y1: 140, x2: 1536, y2: 140 }], labelPos: { x: 1496, y: 160 } },
      KT3: { id: 'KT3', name: '楓川留置線（KT3）', shortName: '楓留置', isDepot: true, segments: [{ x1: 1454, y1: 232, x2: 1536, y2: 232 }], labelPos: { x: 1496, y: 218 } }
    },
    TURNOUTS: {
      '11': { id: '11', name: '桜11号転てつ器', track: '11T', x: 128, y: 140, normalEnd: { x: 148, y: 140 }, reverseEnd: { x: 140, y: 162 }, labelPos: { x: 120, y: 160 } },
      '13': { id: '13', name: '桜13号車庫転てつ器', track: '13T', x: 166, y: 232, normalEnd: { x: 146, y: 232 }, reverseEnd: { x: 156, y: 210 }, labelPos: { x: 166, y: 254 } },
      '12': { id: '12', name: '桜12号転てつ器', track: '12T', x: 432, y: 140, normalEnd: { x: 412, y: 140 }, reverseEnd: { x: 420, y: 162 }, labelPos: { x: 436, y: 160 } },
      '21': { id: '21', name: '白21号転てつ器', track: '21T', x: 626, y: 140, normalEnd: { x: 646, y: 140 }, reverseEnd: { x: 636, y: 162 }, labelPos: { x: 618, y: 160 } },
      '23': { id: '23', name: '白23号貨物転てつ器', track: '21T', x: 654, y: 232, normalEnd: { x: 674, y: 232 }, reverseEnd: { x: 666, y: 254 }, labelPos: { x: 642, y: 252 } },
      '22': { id: '22', name: '白22号転てつ器', track: '22T', x: 934, y: 140, normalEnd: { x: 914, y: 140 }, reverseEnd: { x: 924, y: 162 }, labelPos: { x: 942, y: 160 } },
      '24': { id: '24', name: '白24号貨物転てつ器', track: '22T', x: 906, y: 232, normalEnd: { x: 886, y: 232 }, reverseEnd: { x: 894, y: 254 }, labelPos: { x: 918, y: 252 } },
      '31': { id: '31', name: '楓31号転てつ器', track: '31T', x: 1128, y: 140, normalEnd: { x: 1148, y: 140 }, reverseEnd: { x: 1140, y: 162 }, labelPos: { x: 1120, y: 160 } },
      '32': { id: '32', name: '楓32号転てつ器', track: '32T', x: 1432, y: 140, normalEnd: { x: 1412, y: 140 }, reverseEnd: { x: 1420, y: 162 }, labelPos: { x: 1440, y: 160 } },
      '34': { id: '34', name: '楓34号留置転てつ器', track: '34T', x: 1394, y: 232, normalEnd: { x: 1414, y: 232 }, reverseEnd: { x: 1404, y: 210 }, labelPos: { x: 1392, y: 254 } }
    },
    SIGNALS: {
      // 桜町駅
      '1R': { id: '1R', name: '桜町 1R 下り場内', shortRole: '桜下場内', kind: 'home', dir: 'R', track: 'AT1', x: 100, y: 122, btnPos: { x: 84, y: 74 }, btnLabel: '1R▶' },
      '13R': { id: '13R', name: '桜町 13R 車庫出庫', shortRole: '車庫出庫', kind: 'shunt', dir: 'R', track: 'ST1', x: 100, y: 214, btnPos: { x: 84, y: 316 }, btnLabel: '13R▶' },
      '4L': { id: '4L', name: '桜町 4L 1番上り発', shortRole: '桜1上発', kind: 'departure', dir: 'L', track: 'S1T', x: 202, y: 122, btnPos: { x: 174, y: 60 }, btnLabel: '◀4L' },
      '3R': { id: '3R', name: '桜町 3R 1番下り発', shortRole: '桜1下発', kind: 'departure', dir: 'R', track: 'S1T', x: 358, y: 122, btnPos: { x: 386, y: 60 }, btnLabel: '3R▶' },
      '6L': { id: '6L', name: '桜町 6L 2番上/入庫', shortRole: '桜2上/庫', kind: 'departure', dir: 'L', track: 'S2T', x: 202, y: 214, btnPos: { x: 174, y: 316 }, btnLabel: '◀6L' },
      '5R': { id: '5R', name: '桜町 5R 2番下り発', shortRole: '桜2下発', kind: 'departure', dir: 'R', track: 'S2T', x: 358, y: 214, btnPos: { x: 386, y: 280 }, btnLabel: '5R▶' },
      '2L': { id: '2L', name: '桜町 2L 上り場内', shortRole: '桜上場内', kind: 'home', dir: 'L', track: 'BT1', x: 462, y: 122, btnPos: { x: 472, y: 74 }, btnLabel: '◀2L' },

      // 白樺駅
      '21R': { id: '21R', name: '白樺 21R 下り場内', shortRole: '白下場内', kind: 'home', dir: 'R', track: 'BT1', x: 598, y: 122, btnPos: { x: 588, y: 74 }, btnLabel: '21R▶' },
      '24L': { id: '24L', name: '白樺 24L 1番上り発', shortRole: '白1上発', kind: 'departure', dir: 'L', track: '1T', x: 702, y: 122, btnPos: { x: 674, y: 60 }, btnLabel: '◀24L' },
      '23R': { id: '23R', name: '白樺 23R 1番下り発', shortRole: '白1下発', kind: 'departure', dir: 'R', track: '1T', x: 858, y: 122, btnPos: { x: 886, y: 60 }, btnLabel: '23R▶' },
      '26L': { id: '26L', name: '白樺 26L 2番上り発', shortRole: '白2上発', kind: 'departure', dir: 'L', track: '2T', x: 702, y: 214, btnPos: { x: 660, y: 280 }, btnLabel: '◀26L' },
      '25R': { id: '25R', name: '白樺 25R 2番下り発', shortRole: '白2下発', kind: 'departure', dir: 'R', track: '2T', x: 858, y: 214, btnPos: { x: 900, y: 280 }, btnLabel: '25R▶' },
      '28L': { id: '28L', name: '白樺 28L 貨物上り発', shortRole: '貨上発', kind: 'departure', dir: 'L', track: '3T', x: 702, y: 308, btnPos: { x: 636, y: 366 }, btnLabel: '◀28L' },
      '27R': { id: '27R', name: '白樺 27R 貨物下り発', shortRole: '貨下発', kind: 'departure', dir: 'R', track: '3T', x: 858, y: 308, btnPos: { x: 924, y: 366 }, btnLabel: '27R▶' },
      '22L': { id: '22L', name: '白樺 22L 上り場内', shortRole: '白上場内', kind: 'home', dir: 'L', track: 'BT2', x: 962, y: 122, btnPos: { x: 972, y: 74 }, btnLabel: '◀22L' },

      // 楓川駅
      '31R': { id: '31R', name: '楓川 31R 下り場内', shortRole: '楓下場内', kind: 'home', dir: 'R', track: 'BT2', x: 1098, y: 122, btnPos: { x: 1088, y: 74 }, btnLabel: '31R▶' },
      '34L': { id: '34L', name: '楓川 34L 1番上り発', shortRole: '楓1上発', kind: 'departure', dir: 'L', track: 'K1T', x: 1202, y: 122, btnPos: { x: 1174, y: 60 }, btnLabel: '◀34L' },
      '33R': { id: '33R', name: '楓川 33R 1番下り発', shortRole: '楓1下発', kind: 'departure', dir: 'R', track: 'K1T', x: 1358, y: 122, btnPos: { x: 1386, y: 60 }, btnLabel: '33R▶' },
      '36L': { id: '36L', name: '楓川 36L 2番上り発', shortRole: '楓2上発', kind: 'departure', dir: 'L', track: 'K2T', x: 1202, y: 214, btnPos: { x: 1174, y: 280 }, btnLabel: '◀36L' },
      '35R': { id: '35R', name: '楓川 35R 2番下/留置', shortRole: '楓2下/庫', kind: 'departure', dir: 'R', track: 'K2T', x: 1358, y: 214, btnPos: { x: 1386, y: 316 }, btnLabel: '35R▶' },
      '32L': { id: '32L', name: '楓川 32L 上り場内', shortRole: '楓上場内', kind: 'home', dir: 'L', track: 'AT2', x: 1460, y: 122, btnPos: { x: 1476, y: 74 }, btnLabel: '◀32L' },
      '38L': { id: '38L', name: '楓川 38L 留置出庫', shortRole: '留置出庫', kind: 'shunt', dir: 'L', track: 'KT3', x: 1460, y: 214, btnPos: { x: 1476, y: 316 }, btnLabel: '◀38L' }
    },
    EXIT_BUTTONS: {
      'EXIT-UP': { id: 'EXIT-UP', label: '◀西へ発', targetTrack: 'AT1', x: 56, y: 108 },
      'EXIT-ST1': { id: 'EXIT-ST1', label: '◀桜車庫', targetTrack: 'ST1', x: 64, y: 368 },
      'EXIT-S1T': { id: 'EXIT-S1T', label: '桜1着', targetTrack: 'S1T', x: 316, y: 92 },
      'EXIT-S2T': { id: 'EXIT-S2T', label: '桜2着', targetTrack: 'S2T', x: 316, y: 188 },
      'EXIT-BT1-R': { id: 'EXIT-BT1-R', label: 'BT1へ▶', targetTrack: 'BT1', x: 530, y: 104 },
      'EXIT-BT1-L': { id: 'EXIT-BT1-L', label: '◀BT1へ', targetTrack: 'BT1', x: 530, y: 196 },
      'EXIT-1T': { id: 'EXIT-1T', label: '白1着', targetTrack: '1T', x: 816, y: 92 },
      'EXIT-2T': { id: 'EXIT-2T', label: '白2着', targetTrack: '2T', x: 816, y: 188 },
      'EXIT-3T': { id: 'EXIT-3T', label: '貨物着', targetTrack: '3T', x: 826, y: 366 },
      'EXIT-BT2-R': { id: 'EXIT-BT2-R', label: 'BT2へ▶', targetTrack: 'BT2', x: 1030, y: 104 },
      'EXIT-BT2-L': { id: 'EXIT-BT2-L', label: '◀BT2へ', targetTrack: 'BT2', x: 1030, y: 196 },
      'EXIT-K1T': { id: 'EXIT-K1T', label: '楓1着', targetTrack: 'K1T', x: 1316, y: 92 },
      'EXIT-K2T': { id: 'EXIT-K2T', label: '楓2着', targetTrack: 'K2T', x: 1316, y: 188 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '青葉発▶', targetTrack: 'AT2', x: 1504, y: 108 },
      'EXIT-KT3': { id: 'EXIT-KT3', label: '楓留置▶', targetTrack: 'KT3', x: 1496, y: 368 }
    },
    ROUTES: {
      // 桜町駅 (11T=本線側 / 13T=車庫側を分離し、車庫入換と本線1番発着を独立並行可能に！)
      '1R-S1T': { id: '1R-S1T', name: '桜町 1R → 1番線', signal: '1R', exitBtn: 'EXIT-S1T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: 'S1T', lockedTracks: ['11T', 'S1T'], turnouts: { '11': 'N' }, polyline: [[106, 140], [186, 140], [374, 140]] },
      '1R-S2T': { id: '1R-S2T', name: '桜町 1R → 2番線', signal: '1R', exitBtn: 'EXIT-S2T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: 'S2T', lockedTracks: ['11T', '13T', 'S2T'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[106, 140], [128, 140], [166, 232], [186, 232], [374, 232]] },
      '13R-S2T': { id: '13R-S2T', name: '桜町 13R → 2番線（出庫入換）', signal: '13R', exitBtn: 'EXIT-S2T', kind: 'departure', isShunt: true, dir: 'R', fromTrack: 'ST1', throatTrack: '13T', destTrack: 'S2T', lockedTracks: ['13T', 'S2T'], turnouts: { '13': 'N' }, polyline: [[106, 232], [186, 232], [374, 232]] },
      '2L-S1T': { id: '2L-S1T', name: '桜町 2L → 1番線', signal: '2L', exitBtn: 'EXIT-S1T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: 'S1T', lockedTracks: ['12T', 'S1T'], turnouts: { '12': 'N' }, polyline: [[454, 140], [374, 140], [186, 140]] },
      '2L-S2T': { id: '2L-S2T', name: '桜町 2L → 2番線', signal: '2L', exitBtn: 'EXIT-S2T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: 'S2T', lockedTracks: ['12T', 'S2T'], turnouts: { '12': 'R' }, polyline: [[454, 140], [432, 140], [374, 232], [186, 232]] },
      '3R-BT1': { id: '3R-BT1', name: '桜町 3R → 白樺へ（BT1）', signal: '3R', exitBtn: 'EXIT-BT1-R', kind: 'departure', dir: 'R', fromTrack: 'S1T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'N' }, polyline: [[374, 140], [454, 140], [606, 140]] },
      '5R-BT1': { id: '5R-BT1', name: '桜町 5R → 白樺へ（BT1）', signal: '5R', exitBtn: 'EXIT-BT1-R', kind: 'departure', dir: 'R', fromTrack: 'S2T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'R' }, polyline: [[374, 232], [432, 140], [454, 140], [606, 140]] },
      '4L-UP': { id: '4L-UP', name: '桜町 4L → 西連絡線', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: 'S1T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'N' }, polyline: [[186, 140], [106, 140], [24, 140]] },
      '6L-UP': { id: '6L-UP', name: '桜町 6L → 西連絡線', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: 'S2T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', '13T', 'AT1'], turnouts: { '11': 'R', '13': 'R' }, polyline: [[186, 232], [166, 232], [128, 140], [106, 140], [24, 140]] },
      '6L-ST1': { id: '6L-ST1', name: '桜町 6L → 車庫（入庫入換）', signal: '6L', exitBtn: 'EXIT-ST1', kind: 'departure', isShunt: true, dir: 'L', fromTrack: 'S2T', throatTrack: '13T', destTrack: 'ST1', lockedTracks: ['13T', 'ST1'], turnouts: { '13': 'N' }, polyline: [[186, 232], [106, 232], [24, 232]] },

      // 白樺駅
      '21R-1T': { id: '21R-1T', name: '白樺 21R → 1番線', signal: '21R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: '1T', lockedTracks: ['21T', '1T'], turnouts: { '21': 'N' }, polyline: [[606, 140], [686, 140], [874, 140]] },
      '21R-2T': { id: '21R-2T', name: '白樺 21R → 2番線', signal: '21R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: '2T', lockedTracks: ['21T', '2T'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[606, 140], [626, 140], [654, 232], [686, 232], [874, 232]] },
      '21R-3T': { id: '21R-3T', name: '白樺 21R → 貨物側線', signal: '21R', exitBtn: 'EXIT-3T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: '3T', lockedTracks: ['21T', '3T'], turnouts: { '21': 'R', '23': 'R' }, polyline: [[606, 140], [626, 140], [654, 232], [686, 326], [874, 326]] },
      '22L-1T': { id: '22L-1T', name: '白樺 22L → 1番線', signal: '22L', exitBtn: 'EXIT-1T', kind: 'home', dir: 'L', fromTrack: 'BT2', throatTrack: '22T', destTrack: '1T', lockedTracks: ['22T', '1T'], turnouts: { '22': 'N' }, polyline: [[954, 140], [874, 140], [686, 140]] },
      '22L-2T': { id: '22L-2T', name: '白樺 22L → 2番線', signal: '22L', exitBtn: 'EXIT-2T', kind: 'home', dir: 'L', fromTrack: 'BT2', throatTrack: '22T', destTrack: '2T', lockedTracks: ['22T', '2T'], turnouts: { '22': 'R', '24': 'N' }, polyline: [[954, 140], [934, 140], [906, 232], [874, 232], [686, 232]] },
      '22L-3T': { id: '22L-3T', name: '白樺 22L → 貨物側線', signal: '22L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'BT2', throatTrack: '22T', destTrack: '3T', lockedTracks: ['22T', '3T'], turnouts: { '22': 'R', '24': 'R' }, polyline: [[954, 140], [934, 140], [906, 232], [874, 326], [686, 326]] },
      '23R-BT2': { id: '23R-BT2', name: '白樺 23R → 楓川へ（BT2）', signal: '23R', exitBtn: 'EXIT-BT2-R', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '22T', destTrack: 'BT2', lockedTracks: ['22T', 'BT2'], turnouts: { '22': 'N' }, polyline: [[874, 140], [954, 140], [1106, 140]] },
      '25R-BT2': { id: '25R-BT2', name: '白樺 25R → 楓川へ（BT2）', signal: '25R', exitBtn: 'EXIT-BT2-R', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '22T', destTrack: 'BT2', lockedTracks: ['22T', 'BT2'], turnouts: { '22': 'R', '24': 'N' }, polyline: [[874, 232], [906, 232], [934, 140], [954, 140], [1106, 140]] },
      '27R-BT2': { id: '27R-BT2', name: '白樺 27R → 楓川へ（BT2）', signal: '27R', exitBtn: 'EXIT-BT2-R', kind: 'departure', dir: 'R', fromTrack: '3T', throatTrack: '22T', destTrack: 'BT2', lockedTracks: ['22T', 'BT2'], turnouts: { '22': 'R', '24': 'R' }, polyline: [[874, 326], [906, 232], [934, 140], [954, 140], [1106, 140]] },
      '24L-BT1': { id: '24L-BT1', name: '白樺 24L → 桜町へ（BT1）', signal: '24L', exitBtn: 'EXIT-BT1-L', kind: 'departure', dir: 'L', fromTrack: '1T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'N' }, polyline: [[686, 140], [606, 140], [454, 140]] },
      '26L-BT1': { id: '26L-BT1', name: '白樺 26L → 桜町へ（BT1）', signal: '26L', exitBtn: 'EXIT-BT1-L', kind: 'departure', dir: 'L', fromTrack: '2T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[686, 232], [654, 232], [626, 140], [606, 140], [454, 140]] },
      '28L-BT1': { id: '28L-BT1', name: '白樺 28L → 桜町へ（BT1）', signal: '28L', exitBtn: 'EXIT-BT1-L', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'R', '23': 'R' }, polyline: [[686, 326], [654, 232], [626, 140], [606, 140], [454, 140]] },

      // 楓川駅 (32T=本線側 / 34T=留置側を分離)
      '31R-K1T': { id: '31R-K1T', name: '楓川 31R → 1番線', signal: '31R', exitBtn: 'EXIT-K1T', kind: 'home', dir: 'R', fromTrack: 'BT2', throatTrack: '31T', destTrack: 'K1T', lockedTracks: ['31T', 'K1T'], turnouts: { '31': 'N' }, polyline: [[1106, 140], [1186, 140], [1374, 140]] },
      '31R-K2T': { id: '31R-K2T', name: '楓川 31R → 2番線', signal: '31R', exitBtn: 'EXIT-K2T', kind: 'home', dir: 'R', fromTrack: 'BT2', throatTrack: '31T', destTrack: 'K2T', lockedTracks: ['31T', 'K2T'], turnouts: { '31': 'R' }, polyline: [[1106, 140], [1128, 140], [1186, 232], [1374, 232]] },
      '32L-K1T': { id: '32L-K1T', name: '楓川 32L → 1番線', signal: '32L', exitBtn: 'EXIT-K1T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '32T', destTrack: 'K1T', lockedTracks: ['32T', 'K1T'], turnouts: { '32': 'N' }, polyline: [[1454, 140], [1374, 140], [1186, 140]] },
      '32L-K2T': { id: '32L-K2T', name: '楓川 32L → 2番線', signal: '32L', exitBtn: 'EXIT-K2T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '32T', destTrack: 'K2T', lockedTracks: ['32T', '34T', 'K2T'], turnouts: { '32': 'R', '34': 'R' }, polyline: [[1454, 140], [1432, 140], [1394, 232], [1374, 232], [1186, 232]] },
      '38L-K2T': { id: '38L-K2T', name: '楓川 38L → 2番線（出庫入換）', signal: '38L', exitBtn: 'EXIT-K2T', kind: 'departure', isShunt: true, dir: 'L', fromTrack: 'KT3', throatTrack: '34T', destTrack: 'K2T', lockedTracks: ['34T', 'K2T'], turnouts: { '34': 'N' }, polyline: [[1454, 232], [1374, 232], [1186, 232]] },
      '33R-DOWN': { id: '33R-DOWN', name: '楓川 33R → 青葉方', signal: '33R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: 'K1T', throatTrack: '32T', destTrack: 'AT2', lockedTracks: ['32T', 'AT2'], turnouts: { '32': 'N' }, polyline: [[1374, 140], [1454, 140], [1536, 140]] },
      '35R-DOWN': { id: '35R-DOWN', name: '楓川 35R → 青葉方', signal: '35R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: 'K2T', throatTrack: '32T', destTrack: 'AT2', lockedTracks: ['32T', '34T', 'AT2'], turnouts: { '32': 'R', '34': 'R' }, polyline: [[1374, 232], [1394, 232], [1432, 140], [1454, 140], [1536, 140]] },
      '35R-KT3': { id: '35R-KT3', name: '楓川 35R → 留置線（入庫入換）', signal: '35R', exitBtn: 'EXIT-KT3', kind: 'departure', isShunt: true, dir: 'R', fromTrack: 'K2T', throatTrack: '34T', destTrack: 'KT3', lockedTracks: ['34T', 'KT3'], turnouts: { '34': 'N' }, polyline: [[1374, 232], [1454, 232], [1536, 232]] },
      '34L-BT2': { id: '34L-BT2', name: '楓川 34L → 白樺へ（BT2）', signal: '34L', exitBtn: 'EXIT-BT2-L', kind: 'departure', dir: 'L', fromTrack: 'K1T', throatTrack: '31T', destTrack: 'BT2', lockedTracks: ['31T', 'BT2'], turnouts: { '31': 'N' }, polyline: [[1186, 140], [1106, 140], [954, 140]] },
      '36L-BT2': { id: '36L-BT2', name: '楓川 36L → 白樺へ（BT2）', signal: '36L', exitBtn: 'EXIT-BT2-L', kind: 'departure', dir: 'L', fromTrack: 'K2T', throatTrack: '31T', destTrack: 'BT2', lockedTracks: ['31T', 'BT2'], turnouts: { '31': 'R' }, polyline: [[1186, 232], [1128, 140], [1106, 140], [954, 140]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1') return dir === 'R' ? [[38, 140], [72, 140]] : [[106, 140], [24, 140]];
      if (trackId === 'ST1') return dir === 'R' ? [[56, 232], [106, 232]] : [[106, 232], [56, 232]];
      if (trackId === 'AT2') return dir === 'L' ? [[1522, 140], [1488, 140]] : [[1454, 140], [1536, 140]];
      if (trackId === 'KT3') return dir === 'R' ? [[1454, 232], [1504, 232]] : [[1504, 232], [1454, 232]];
      if (trackId === 'BT1') return dir === 'R' ? [[454, 140], [566, 140]] : [[606, 140], [494, 140]];
      if (trackId === 'BT2') return dir === 'R' ? [[954, 140], [1066, 140]] : [[1106, 140], [994, 140]];

      if (trackId === 'S1T') return dir === 'R' ? [[186, 140], [374, 140]] : [[374, 140], [186, 140]];
      if (trackId === 'S2T') return dir === 'R' ? [[186, 232], [374, 232]] : [[374, 232], [186, 232]];
      if (trackId === '1T') return dir === 'R' ? [[686, 140], [874, 140]] : [[874, 140], [686, 140]];
      if (trackId === '2T') return dir === 'R' ? [[686, 232], [874, 232]] : [[874, 232], [686, 232]];
      if (trackId === '3T') return dir === 'R' ? [[686, 326], [874, 326]] : [[874, 326], [686, 326]];
      if (trackId === 'K1T') return dir === 'R' ? [[1186, 140], [1374, 140]] : [[1374, 140], [1186, 140]];
      if (trackId === 'K2T') return dir === 'R' ? [[1186, 232], [1374, 232]] : [[1374, 232], [1186, 232]];

      if (trackId === '13T') return dir === 'R' ? [[106, 232], [186, 232]] : [[186, 232], [106, 232]];
      if (trackId === '11T') {
        if (viaTrack === 'S2T') return dir === 'R' ? [[106, 140], [128, 140], [166, 232], [186, 232]] : [[186, 232], [166, 232], [128, 140], [106, 140]];
        return dir === 'R' ? [[106, 140], [186, 140]] : [[186, 140], [106, 140]];
      }
      if (trackId === '12T') return (viaTrack === 'S2T') ? (dir === 'R' ? [[374, 232], [432, 140], [454, 140]] : [[454, 140], [432, 140], [374, 232]]) : (dir === 'R' ? [[374, 140], [454, 140]] : [[454, 140], [374, 140]]);
      if (trackId === '21T') {
        if (viaTrack === '2T') return dir === 'R' ? [[606, 140], [626, 140], [654, 232], [686, 232]] : [[686, 232], [654, 232], [626, 140], [606, 140]];
        if (viaTrack === '3T') return dir === 'R' ? [[606, 140], [626, 140], [654, 232], [686, 326]] : [[686, 326], [654, 232], [626, 140], [606, 140]];
        return dir === 'R' ? [[606, 140], [686, 140]] : [[686, 140], [606, 140]];
      }
      if (trackId === '22T') {
        if (viaTrack === '2T') return dir === 'R' ? [[874, 232], [906, 232], [934, 140], [954, 140]] : [[954, 140], [934, 140], [906, 232], [874, 232]];
        if (viaTrack === '3T') return dir === 'R' ? [[874, 326], [906, 232], [934, 140], [954, 140]] : [[954, 140], [934, 140], [906, 232], [874, 326]];
        return dir === 'R' ? [[874, 140], [954, 140]] : [[954, 140], [874, 140]];
      }
      if (trackId === '31T') return (viaTrack === 'K2T') ? (dir === 'R' ? [[1106, 140], [1128, 140], [1186, 232]] : [[1186, 232], [1128, 140], [1106, 140]]) : (dir === 'R' ? [[1106, 140], [1186, 140]] : [[1186, 140], [1106, 140]]);
      if (trackId === '34T') return dir === 'R' ? [[1374, 232], [1454, 232]] : [[1454, 232], [1374, 232]];
      if (trackId === '32T') {
        if (viaTrack === 'K2T') return dir === 'R' ? [[1374, 232], [1394, 232], [1432, 140], [1454, 140]] : [[1454, 140], [1432, 140], [1394, 232], [1374, 232]];
        return dir === 'R' ? [[1374, 140], [1454, 140]] : [[1454, 140], [1374, 140]];
      }
      return [[780, 140], [780, 140]];
    },
    branchMatches(targetBranch, segBranch) {
      if (targetBranch === segBranch) return true;
      if ((targetBranch === '2T' || targetBranch === '3T') && segBranch === '23T') return true;
      return false;
    }
  };

  // =========================================================================
  // STAGE 7: あおば本線 単線5駅CTC（上下2段折り返し表示：交換可能3駅＋棒線2駅）
  // 上段: 桜町(交換) — 森の里(棒線/BT1) — 白樺(交換+貨物) — ▼下段へ
  // 下段: ▲上段より — 渓谷口(棒線/BT2) — 楓川(交換) — 青葉方面
  // =========================================================================
  const STAGE7 = {
    id: 'stage7',
    badge: 'Stage 7',
    defaultClockMode: 'real',
    clockScale: 10,
    gameClockScale: 10,
    name: 'あおば本線（単線5駅CTC・棒線駅あり）',
    fullTitle: 'あおば本線 単線5駅CTC電子連動盤',
    subtitle: 'Stage 7 ｜ 単線5駅CTC（上段:桜町—森の里—白樺 ／ 下段:渓谷口—楓川）',
    desc: '行き違い可能な3駅（桜町・白樺・楓川）と、信号機・分岐器のない棒線2駅（森の里・渓谷口）を上下2段で見やすく配置した単線5駅CTC。普通は棒線駅に自動停車し、特急・貨物は通過します。',
    diffLabel: '5駅CTC',
    diffClass: 'diff-hard',
    viewBox: '0 0 1380 500',
    vbW: 1380,
    vbH: 500,
    approachLabels: { down: '下り接近 (西本線方)', up: '上り接近 (青葉方)' },
    timetableHeaders: {
      title: '運転ダイヤ（あおば本線 単線5駅CTC）',
      meta: '上段: 桜町→森の里(棒線)→白樺(貨物) ／ 下段: 渓谷口(棒線)→楓川',
      col4: '桜町発',
      col5: '楓川発'
    },
    boardDecor: {
      stationPlates: [
        { cx: 286, w: 170, text: '桜 町 駅（交換）' },
        { cx: 984, w: 196, text: '白 樺 駅（交換・貨物）' }
      ],
      dirPlates: [
        { x: 20, y: 14, w: 106, text: '◀ 西本線方' },
        { x: 1218, y: 14, w: 142, text: '▼ 下段・渓谷口へ' },
        { x: 20, y: 298, w: 142, text: '▲ 上段・白樺より' },
        { x: 1244, y: 298, w: 116, text: '青葉方面 ▶' }
      ],
      extraLabels: [
        { x: 554, y: 15, w: 124, h: 22, text: '森の里（棒線駅）' },
        { x: 234, y: 298, w: 124, h: 22, text: '渓谷口（棒線駅）' },
        { x: 735, y: 298, w: 170, h: 22, text: '楓 川 駅（交換）' }
      ],
      platforms: [
        // 上段：桜町駅
        { x: 204, y: 46, w: 164, h: 28, labelW: 72, title: '桜1ホーム', isFreight: false },
        { x: 204, y: 126, w: 164, h: 28, labelW: 72, title: '桜2ホーム', isFreight: false },
        // 上段：森の里（棒線駅・1面1線）
        { x: 552, y: 122, w: 128, h: 28, labelW: 106, title: '森の里 1面1線', isFreight: false },
        // 上段：白樺駅
        { x: 876, y: 46, w: 216, h: 28, labelW: 76, title: '白1ホーム', isFreight: false },
        { x: 876, y: 126, w: 216, h: 28, labelW: 76, title: '白2ホーム', isFreight: false },
        { x: 876, y: 266, w: 216, h: 26, labelW: 100, title: '白樺貨物側線', isFreight: true },
        // 下段：渓谷口（棒線駅・1面1線）
        { x: 228, y: 382, w: 136, h: 28, labelW: 106, title: '渓谷口 1面1線', isFreight: false },
        // 下段：楓川駅
        { x: 686, y: 306, w: 268, h: 28, labelW: 72, title: '楓1ホーム', isFreight: false },
        { x: 686, y: 386, w: 268, h: 28, labelW: 72, title: '楓2ホーム', isFreight: false }
      ],
      joints: [
        // 上段
        [108, 105], [184, 105], [184, 178], [388, 105], [388, 178], [464, 105],
        [768, 105], [856, 105], [856, 178], [856, 248], [1112, 105], [1112, 178], [1112, 248], [1200, 105],
        // 下段
        [576, 365], [660, 365], [660, 438], [980, 365], [980, 438], [1064, 365]
      ]
    },
    leverDesk: {
      signalLevers: [
        { id: 'LVR-1R', title: '1R', sub: '桜下場内', leftSig: null, rightSig: '1R' },
        { id: 'LVR-S1', title: '4L / 3R', sub: '桜1番発', leftSig: '4L', rightSig: '3R' },
        { id: 'LVR-S2', title: '6L / 5R', sub: '桜2番発', leftSig: '6L', rightSig: '5R' },
        { id: 'LVR-2L', title: '2L', sub: '桜上場内', leftSig: '2L', rightSig: null },
        { id: 'LVR-21R', title: '21R', sub: '白下場内', leftSig: null, rightSig: '21R' },
        { id: 'LVR-1T', title: '24L / 23R', sub: '白1番発', leftSig: '24L', rightSig: '23R' },
        { id: 'LVR-2T', title: '26L / 25R', sub: '白2番発', leftSig: '26L', rightSig: '25R' },
        { id: 'LVR-3T', title: '28L / 27R', sub: '白貨物発', leftSig: '28L', rightSig: '27R' },
        { id: 'LVR-22L', title: '22L', sub: '白上場内', leftSig: '22L', rightSig: null },
        { id: 'LVR-31R', title: '31R', sub: '楓下場内', leftSig: null, rightSig: '31R' },
        { id: 'LVR-K1', title: '34L / 33R', sub: '楓1番発', leftSig: '34L', rightSig: '33R' },
        { id: 'LVR-K2', title: '36L / 35R', sub: '楓2番発', leftSig: '36L', rightSig: '35R' },
        { id: 'LVR-32L', title: '32L', sub: '楓上場内', leftSig: '32L', rightSig: null }
      ],
      turnoutKnobs: [
        { id: '11', sub: '桜西' }, { id: '12', sub: '桜東' },
        { id: '21', sub: '白西本' }, { id: '23', sub: '白西貨' }, { id: '22', sub: '白東本' }, { id: '24', sub: '白東貨' },
        { id: '31', sub: '楓西' }, { id: '32', sub: '楓東' }
      ]
    },
    TRACKS: {
      // --- 上段：桜町駅（交換可能） ---
      AT1: { id: 'AT1', name: '西本線接近軌道（AT1）', shortName: 'AT1', isApproach: true, segments: [{ x1: 24, y1: 105, x2: 108, y2: 105 }], labelPos: { x: 64, y: 124 } },
      '11T': {
        id: '11T', name: '桜町西転てつ器区間（11T）', shortName: '11T', isThroat: true,
        segments: [
          { x1: 108, y1: 105, x2: 184, y2: 105, branch: 'S1T' },
          { x1: 132, y1: 105, x2: 184, y2: 178, branch: 'S2T' }
        ], labelPos: { x: 146, y: 74 }
      },
      S1T: { id: 'S1T', name: '桜町 1番線（S1T）', shortName: '桜1番', isPlatform: true, segments: [{ x1: 184, y1: 105, x2: 388, y2: 105 }], labelPos: { x: 222, y: 122 } },
      S2T: { id: 'S2T', name: '桜町 2番線（S2T）', shortName: '桜2番', isPlatform: true, segments: [{ x1: 184, y1: 178, x2: 388, y2: 178 }], labelPos: { x: 222, y: 196 } },
      '12T': {
        id: '12T', name: '桜町東転てつ器区間（12T）', shortName: '12T', isThroat: true,
        segments: [
          { x1: 388, y1: 105, x2: 464, y2: 105, branch: 'S1T' },
          { x1: 388, y1: 178, x2: 440, y2: 105, branch: 'S2T' }
        ], labelPos: { x: 426, y: 74 }
      },

      // --- 上段：単線閉そく BT1（途中に棒線駅：森の里） ---
      BT1: {
        id: 'BT1', name: '桜町〜森の里(棒線)〜白樺 単線閉そく（BT1）', shortName: 'BT1・森の里',
        isBlock: true,
        stickStation: { name: '森の里', atProgress: 0.50, dwellPlaySec: 3.5 },
        segments: [{ x1: 464, y1: 105, x2: 768, y2: 105 }],
        labelPos: { x: 616, y: 97 }
      },

      // --- 上段：白樺駅（交換可能＋貨物側線） ---
      '21T': {
        id: '21T', name: '白樺西転てつ器区間（21T）', shortName: '21T', isThroat: true,
        segments: [
          { x1: 768, y1: 105, x2: 856, y2: 105, branch: '1T' },
          { x1: 792, y1: 105, x2: 824, y2: 178, branch: '23T' },
          { x1: 824, y1: 178, x2: 856, y2: 178, branch: '2T' },
          { x1: 824, y1: 178, x2: 856, y2: 248, branch: '3T' }
        ], labelPos: { x: 812, y: 74 }
      },
      '1T': { id: '1T', name: '白樺 1番線（1T）', shortName: '白1番', isPlatform: true, segments: [{ x1: 856, y1: 105, x2: 1112, y2: 105 }], labelPos: { x: 896, y: 122 } },
      '2T': { id: '2T', name: '白樺 2番線（2T）', shortName: '白2番', isPlatform: true, segments: [{ x1: 856, y1: 178, x2: 1112, y2: 178 }], labelPos: { x: 896, y: 196 } },
      '3T': { id: '3T', name: '白樺 貨物側線（3T）', shortName: '白貨物', isFreight: true, segments: [{ x1: 856, y1: 248, x2: 1112, y2: 248 }], labelPos: { x: 896, y: 236 } },
      '22T': {
        id: '22T', name: '白樺東転てつ器区間（22T）', shortName: '22T', isThroat: true,
        segments: [
          { x1: 1112, y1: 105, x2: 1200, y2: 105, branch: '1T' },
          { x1: 1144, y1: 178, x2: 1176, y2: 105, branch: '23T' },
          { x1: 1112, y1: 178, x2: 1144, y2: 178, branch: '2T' },
          { x1: 1112, y1: 248, x2: 1144, y2: 178, branch: '3T' }
        ], labelPos: { x: 1156, y: 74 }
      },

      // --- 上段右端→下段左端 折り返し単線閉そく BT2（途中に棒線駅：渓谷口） ---
      BT2: {
        id: 'BT2', name: '白樺〜渓谷口(棒線)〜楓川 単線閉そく（BT2）', shortName: 'BT2・渓谷口',
        isBlock: true,
        stickStation: { name: '渓谷口', atProgress: 0.50, dwellPlaySec: 3.5 },
        segments: [
          { x1: 1200, y1: 105, x2: 1352, y2: 105 },
          { x1: 28, y1: 365, x2: 576, y2: 365 }
        ],
        labelPos: { x: 296, y: 357 }
      },

      // --- 下段：楓川駅（交換可能） ---
      '31T': {
        id: '31T', name: '楓川西転てつ器区間（31T）', shortName: '31T', isThroat: true,
        segments: [
          { x1: 576, y1: 365, x2: 660, y2: 365, branch: 'K1T' },
          { x1: 600, y1: 365, x2: 660, y2: 438, branch: 'K2T' }
        ], labelPos: { x: 618, y: 334 }
      },
      K1T: { id: 'K1T', name: '楓川 1番線（K1T）', shortName: '楓1番', isPlatform: true, segments: [{ x1: 660, y1: 365, x2: 980, y2: 365 }], labelPos: { x: 706, y: 382 } },
      K2T: { id: 'K2T', name: '楓川 2番線（K2T）', shortName: '楓2番', isPlatform: true, segments: [{ x1: 660, y1: 438, x2: 980, y2: 438 }], labelPos: { x: 706, y: 456 } },
      '32T': {
        id: '32T', name: '楓川東転てつ器区間（32T）', shortName: '32T', isThroat: true,
        segments: [
          { x1: 980, y1: 365, x2: 1064, y2: 365, branch: 'K1T' },
          { x1: 980, y1: 438, x2: 1040, y2: 365, branch: 'K2T' }
        ], labelPos: { x: 1022, y: 334 }
      },
      AT2: { id: 'AT2', name: '青葉方接近軌道（AT2）', shortName: 'AT2', isApproach: true, segments: [{ x1: 1064, y1: 365, x2: 1352, y2: 365 }], labelPos: { x: 1210, y: 384 } }
    },
    TURNOUTS: {
      '11': { id: '11', name: '桜11号転てつ器', track: '11T', x: 132, y: 105, normalEnd: { x: 152, y: 105 }, reverseEnd: { x: 144, y: 126 }, labelPos: { x: 124, y: 125 } },
      '12': { id: '12', name: '桜12号転てつ器', track: '12T', x: 440, y: 105, normalEnd: { x: 420, y: 105 }, reverseEnd: { x: 428, y: 126 }, labelPos: { x: 448, y: 125 } },
      '21': { id: '21', name: '白21号転てつ器', track: '21T', x: 792, y: 105, normalEnd: { x: 812, y: 105 }, reverseEnd: { x: 802, y: 126 }, labelPos: { x: 784, y: 125 } },
      '23': { id: '23', name: '白23号貨物転てつ器', track: '21T', x: 824, y: 178, normalEnd: { x: 844, y: 178 }, reverseEnd: { x: 836, y: 200 }, labelPos: { x: 812, y: 198 } },
      '22': { id: '22', name: '白22号転てつ器', track: '22T', x: 1176, y: 105, normalEnd: { x: 1156, y: 105 }, reverseEnd: { x: 1166, y: 126 }, labelPos: { x: 1184, y: 125 } },
      '24': { id: '24', name: '白24号貨物転てつ器', track: '22T', x: 1144, y: 178, normalEnd: { x: 1124, y: 178 }, reverseEnd: { x: 1132, y: 200 }, labelPos: { x: 1156, y: 198 } },
      '31': { id: '31', name: '楓31号転てつ器', track: '31T', x: 600, y: 365, normalEnd: { x: 620, y: 365 }, reverseEnd: { x: 612, y: 386 }, labelPos: { x: 592, y: 385 } },
      '32': { id: '32', name: '楓32号転てつ器', track: '32T', x: 1040, y: 365, normalEnd: { x: 1020, y: 365 }, reverseEnd: { x: 1028, y: 386 }, labelPos: { x: 1048, y: 385 } }
    },
    SIGNALS: {
      // 上段：桜町駅
      '1R': { id: '1R', name: '桜町 1R 下り場内', shortRole: '桜下場内', kind: 'home', dir: 'R', track: 'AT1', x: 96, y: 88, btnPos: { x: 80, y: 50 }, btnLabel: '1R▶' },
      '4L': { id: '4L', name: '桜町 4L 1番上り発', shortRole: '桜1上発', kind: 'departure', dir: 'L', track: 'S1T', x: 200, y: 88, btnPos: { x: 168, y: 34 }, btnLabel: '◀4L' },
      '3R': { id: '3R', name: '桜町 3R 1番下り発', shortRole: '桜1下発', kind: 'departure', dir: 'R', track: 'S1T', x: 372, y: 88, btnPos: { x: 404, y: 34 }, btnLabel: '3R▶' },
      '6L': { id: '6L', name: '桜町 6L 2番上り発', shortRole: '桜2上発', kind: 'departure', dir: 'L', track: 'S2T', x: 200, y: 161, btnPos: { x: 170, y: 224 }, btnLabel: '◀6L' },
      '5R': { id: '5R', name: '桜町 5R 2番下り発', shortRole: '桜2下発', kind: 'departure', dir: 'R', track: 'S2T', x: 372, y: 161, btnPos: { x: 402, y: 224 }, btnLabel: '5R▶' },
      '2L': { id: '2L', name: '桜町 2L 上り場内', shortRole: '桜上場内', kind: 'home', dir: 'L', track: 'BT1', x: 478, y: 88, btnPos: { x: 492, y: 50 }, btnLabel: '◀2L' },

      // 上段：白樺駅
      '21R': { id: '21R', name: '白樺 21R 下り場内', shortRole: '白下場内', kind: 'home', dir: 'R', track: 'BT1', x: 754, y: 88, btnPos: { x: 740, y: 50 }, btnLabel: '21R▶' },
      '24L': { id: '24L', name: '白樺 24L 1番上り発', shortRole: '白1上発', kind: 'departure', dir: 'L', track: '1T', x: 872, y: 88, btnPos: { x: 840, y: 34 }, btnLabel: '◀24L' },
      '23R': { id: '23R', name: '白樺 23R 1番下り発', shortRole: '白1下発', kind: 'departure', dir: 'R', track: '1T', x: 1096, y: 88, btnPos: { x: 1128, y: 34 }, btnLabel: '23R▶' },
      '26L': { id: '26L', name: '白樺 26L 2番上り発', shortRole: '白2上発', kind: 'departure', dir: 'L', track: '2T', x: 872, y: 161, btnPos: { x: 786, y: 226 }, btnLabel: '◀26L' },
      '25R': { id: '25R', name: '白樺 25R 2番下り発', shortRole: '白2下発', kind: 'departure', dir: 'R', track: '2T', x: 1096, y: 161, btnPos: { x: 1182, y: 226 }, btnLabel: '25R▶' },
      '28L': { id: '28L', name: '白樺 28L 貨物上り発', shortRole: '貨上発', kind: 'departure', dir: 'L', track: '3T', x: 872, y: 231, btnPos: { x: 762, y: 274 }, btnLabel: '◀28L' },
      '27R': { id: '27R', name: '白樺 27R 貨物下り発', shortRole: '貨下発', kind: 'departure', dir: 'R', track: '3T', x: 1096, y: 231, btnPos: { x: 1206, y: 274 }, btnLabel: '27R▶' },
      '22L': { id: '22L', name: '白樺 22L 上り場内', shortRole: '白上場内', kind: 'home', dir: 'L', track: 'BT2', x: 1214, y: 88, btnPos: { x: 1230, y: 152 }, btnLabel: '◀22L' },

      // 下段：楓川駅
      '31R': { id: '31R', name: '楓川 31R 下り場内', shortRole: '楓下場内', kind: 'home', dir: 'R', track: 'BT2', x: 562, y: 348, btnPos: { x: 544, y: 312 }, btnLabel: '31R▶' },
      '34L': { id: '34L', name: '楓川 34L 1番上り発', shortRole: '楓1上発', kind: 'departure', dir: 'L', track: 'K1T', x: 676, y: 348, btnPos: { x: 644, y: 298 }, btnLabel: '◀34L' },
      '33R': { id: '33R', name: '楓川 33R 1番下り発', shortRole: '楓1下発', kind: 'departure', dir: 'R', track: 'K1T', x: 964, y: 348, btnPos: { x: 996, y: 298 }, btnLabel: '33R▶' },
      '36L': { id: '36L', name: '楓川 36L 2番上り発', shortRole: '楓2上発', kind: 'departure', dir: 'L', track: 'K2T', x: 676, y: 421, btnPos: { x: 644, y: 478 }, btnLabel: '◀36L' },
      '35R': { id: '35R', name: '楓川 35R 2番下り発', shortRole: '楓2下発', kind: 'departure', dir: 'R', track: 'K2T', x: 964, y: 421, btnPos: { x: 996, y: 478 }, btnLabel: '35R▶' },
      '32L': { id: '32L', name: '楓川 32L 上り場内', shortRole: '楓上場内', kind: 'home', dir: 'L', track: 'AT2', x: 1078, y: 348, btnPos: { x: 1096, y: 312 }, btnLabel: '◀32L' }
    },
    EXIT_BUTTONS: {
      'EXIT-UP': { id: 'EXIT-UP', label: '◀西へ発', targetTrack: 'AT1', x: 62, y: 156 },
      'EXIT-S1T': { id: 'EXIT-S1T', label: '桜1着', targetTrack: 'S1T', x: 320, y: 60 },
      'EXIT-S2T': { id: 'EXIT-S2T', label: '桜2着', targetTrack: 'S2T', x: 320, y: 140 },
      'EXIT-BT1-R': { id: 'EXIT-BT1-R', label: '森の里へ▶', targetTrack: 'BT1', x: 616, y: 60 },
      'EXIT-BT1-L': { id: 'EXIT-BT1-L', label: '◀森の里へ', targetTrack: 'BT1', x: 616, y: 176 },
      'EXIT-1T': { id: 'EXIT-1T', label: '白1着', targetTrack: '1T', x: 1030, y: 60 },
      'EXIT-2T': { id: 'EXIT-2T', label: '白2着', targetTrack: '2T', x: 1030, y: 140 },
      'EXIT-3T': { id: 'EXIT-3T', label: '貨物着', targetTrack: '3T', x: 1030, y: 279 },
      'EXIT-BT2-R': { id: 'EXIT-BT2-R', label: '渓谷口へ▼', targetTrack: 'BT2', x: 1304, y: 62 },
      'EXIT-BT2-L': { id: 'EXIT-BT2-L', label: '▲白樺へ', targetTrack: 'BT2', x: 120, y: 416 },
      'EXIT-K1T': { id: 'EXIT-K1T', label: '楓1着', targetTrack: 'K1T', x: 896, y: 320 },
      'EXIT-K2T': { id: 'EXIT-K2T', label: '楓2着', targetTrack: 'K2T', x: 896, y: 400 },
      'EXIT-DOWN': { id: 'EXIT-DOWN', label: '青葉発▶', targetTrack: 'AT2', x: 1296, y: 416 }
    },
    ROUTES: {
      // 上段：桜町駅
      '1R-S1T': { id: '1R-S1T', name: '桜町 1R → 1番線', signal: '1R', exitBtn: 'EXIT-S1T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: 'S1T', lockedTracks: ['11T', 'S1T'], turnouts: { '11': 'N' }, polyline: [[108, 105], [184, 105], [388, 105]] },
      '1R-S2T': { id: '1R-S2T', name: '桜町 1R → 2番線', signal: '1R', exitBtn: 'EXIT-S2T', kind: 'home', dir: 'R', fromTrack: 'AT1', throatTrack: '11T', destTrack: 'S2T', lockedTracks: ['11T', 'S2T'], turnouts: { '11': 'R' }, polyline: [[108, 105], [132, 105], [184, 178], [388, 178]] },
      '2L-S1T': { id: '2L-S1T', name: '桜町 2L → 1番線', signal: '2L', exitBtn: 'EXIT-S1T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: 'S1T', lockedTracks: ['12T', 'S1T'], turnouts: { '12': 'N' }, polyline: [[464, 105], [388, 105], [184, 105]] },
      '2L-S2T': { id: '2L-S2T', name: '桜町 2L → 2番線', signal: '2L', exitBtn: 'EXIT-S2T', kind: 'home', dir: 'L', fromTrack: 'BT1', throatTrack: '12T', destTrack: 'S2T', lockedTracks: ['12T', 'S2T'], turnouts: { '12': 'R' }, polyline: [[464, 105], [440, 105], [388, 178], [184, 178]] },
      '3R-BT1': { id: '3R-BT1', name: '桜町 3R → 森の里・白樺へ（BT1）', signal: '3R', exitBtn: 'EXIT-BT1-R', kind: 'departure', dir: 'R', fromTrack: 'S1T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'N' }, polyline: [[388, 105], [464, 105], [768, 105]] },
      '5R-BT1': { id: '5R-BT1', name: '桜町 5R → 森の里・白樺へ（BT1）', signal: '5R', exitBtn: 'EXIT-BT1-R', kind: 'departure', dir: 'R', fromTrack: 'S2T', throatTrack: '12T', destTrack: 'BT1', lockedTracks: ['12T', 'BT1'], turnouts: { '12': 'R' }, polyline: [[388, 178], [440, 105], [464, 105], [768, 105]] },
      '4L-UP': { id: '4L-UP', name: '桜町 4L → 西本線', signal: '4L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: 'S1T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'N' }, polyline: [[184, 105], [108, 105], [24, 105]] },
      '6L-UP': { id: '6L-UP', name: '桜町 6L → 西本線', signal: '6L', exitBtn: 'EXIT-UP', kind: 'departure', dir: 'L', fromTrack: 'S2T', throatTrack: '11T', destTrack: 'AT1', lockedTracks: ['11T', 'AT1'], turnouts: { '11': 'R' }, polyline: [[184, 178], [132, 105], [108, 105], [24, 105]] },

      // 上段：白樺駅
      '21R-1T': { id: '21R-1T', name: '白樺 21R → 1番線', signal: '21R', exitBtn: 'EXIT-1T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: '1T', lockedTracks: ['21T', '1T'], turnouts: { '21': 'N' }, polyline: [[768, 105], [856, 105], [1112, 105]] },
      '21R-2T': { id: '21R-2T', name: '白樺 21R → 2番線', signal: '21R', exitBtn: 'EXIT-2T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: '2T', lockedTracks: ['21T', '2T'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[768, 105], [792, 105], [824, 178], [856, 178], [1112, 178]] },
      '21R-3T': { id: '21R-3T', name: '白樺 21R → 貨物側線', signal: '21R', exitBtn: 'EXIT-3T', kind: 'home', dir: 'R', fromTrack: 'BT1', throatTrack: '21T', destTrack: '3T', lockedTracks: ['21T', '3T'], turnouts: { '21': 'R', '23': 'R' }, polyline: [[768, 105], [792, 105], [824, 178], [856, 248], [1112, 248]] },
      '22L-1T': { id: '22L-1T', name: '白樺 22L → 1番線', signal: '22L', exitBtn: 'EXIT-1T', kind: 'home', dir: 'L', fromTrack: 'BT2', throatTrack: '22T', destTrack: '1T', lockedTracks: ['22T', '1T'], turnouts: { '22': 'N' }, polyline: [[1352, 105], [1200, 105], [1112, 105], [856, 105]] },
      '22L-2T': { id: '22L-2T', name: '白樺 22L → 2番線', signal: '22L', exitBtn: 'EXIT-2T', kind: 'home', dir: 'L', fromTrack: 'BT2', throatTrack: '22T', destTrack: '2T', lockedTracks: ['22T', '2T'], turnouts: { '22': 'R', '24': 'N' }, polyline: [[1352, 105], [1200, 105], [1176, 105], [1144, 178], [1112, 178], [856, 178]] },
      '22L-3T': { id: '22L-3T', name: '白樺 22L → 貨物側線', signal: '22L', exitBtn: 'EXIT-3T', kind: 'home', dir: 'L', fromTrack: 'BT2', throatTrack: '22T', destTrack: '3T', lockedTracks: ['22T', '3T'], turnouts: { '22': 'R', '24': 'R' }, polyline: [[1352, 105], [1200, 105], [1176, 105], [1144, 178], [1112, 248], [856, 248]] },
      '23R-BT2': { id: '23R-BT2', name: '白樺 23R → 渓谷口・楓川へ（BT2）', signal: '23R', exitBtn: 'EXIT-BT2-R', kind: 'departure', dir: 'R', fromTrack: '1T', throatTrack: '22T', destTrack: 'BT2', lockedTracks: ['22T', 'BT2'], turnouts: { '22': 'N' }, polyline: [[1112, 105], [1200, 105], [1352, 105]] },
      '25R-BT2': { id: '25R-BT2', name: '白樺 25R → 渓谷口・楓川へ（BT2）', signal: '25R', exitBtn: 'EXIT-BT2-R', kind: 'departure', dir: 'R', fromTrack: '2T', throatTrack: '22T', destTrack: 'BT2', lockedTracks: ['22T', 'BT2'], turnouts: { '22': 'R', '24': 'N' }, polyline: [[1112, 178], [1144, 178], [1176, 105], [1200, 105], [1352, 105]] },
      '27R-BT2': { id: '27R-BT2', name: '白樺 27R → 渓谷口・楓川へ（BT2）', signal: '27R', exitBtn: 'EXIT-BT2-R', kind: 'departure', dir: 'R', fromTrack: '3T', throatTrack: '22T', destTrack: 'BT2', lockedTracks: ['22T', 'BT2'], turnouts: { '22': 'R', '24': 'R' }, polyline: [[1112, 248], [1144, 178], [1176, 105], [1200, 105], [1352, 105]] },
      '24L-BT1': { id: '24L-BT1', name: '白樺 24L → 森の里・桜町へ（BT1）', signal: '24L', exitBtn: 'EXIT-BT1-L', kind: 'departure', dir: 'L', fromTrack: '1T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'N' }, polyline: [[856, 105], [768, 105], [464, 105]] },
      '26L-BT1': { id: '26L-BT1', name: '白樺 26L → 森の里・桜町へ（BT1）', signal: '26L', exitBtn: 'EXIT-BT1-L', kind: 'departure', dir: 'L', fromTrack: '2T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'R', '23': 'N' }, polyline: [[856, 178], [824, 178], [792, 105], [768, 105], [464, 105]] },
      '28L-BT1': { id: '28L-BT1', name: '白樺 28L → 森の里・桜町へ（BT1）', signal: '28L', exitBtn: 'EXIT-BT1-L', kind: 'departure', dir: 'L', fromTrack: '3T', throatTrack: '21T', destTrack: 'BT1', lockedTracks: ['21T', 'BT1'], turnouts: { '21': 'R', '23': 'R' }, polyline: [[856, 248], [824, 178], [792, 105], [768, 105], [464, 105]] },

      // 下段：楓川駅
      '31R-K1T': { id: '31R-K1T', name: '楓川 31R → 1番線', signal: '31R', exitBtn: 'EXIT-K1T', kind: 'home', dir: 'R', fromTrack: 'BT2', throatTrack: '31T', destTrack: 'K1T', lockedTracks: ['31T', 'K1T'], turnouts: { '31': 'N' }, polyline: [[576, 365], [660, 365], [980, 365]] },
      '31R-K2T': { id: '31R-K2T', name: '楓川 31R → 2番線', signal: '31R', exitBtn: 'EXIT-K2T', kind: 'home', dir: 'R', fromTrack: 'BT2', throatTrack: '31T', destTrack: 'K2T', lockedTracks: ['31T', 'K2T'], turnouts: { '31': 'R' }, polyline: [[576, 365], [600, 365], [660, 438], [980, 438]] },
      '32L-K1T': { id: '32L-K1T', name: '楓川 32L → 1番線', signal: '32L', exitBtn: 'EXIT-K1T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '32T', destTrack: 'K1T', lockedTracks: ['32T', 'K1T'], turnouts: { '32': 'N' }, polyline: [[1064, 365], [980, 365], [660, 365]] },
      '32L-K2T': { id: '32L-K2T', name: '楓川 32L → 2番線', signal: '32L', exitBtn: 'EXIT-K2T', kind: 'home', dir: 'L', fromTrack: 'AT2', throatTrack: '32T', destTrack: 'K2T', lockedTracks: ['32T', 'K2T'], turnouts: { '32': 'R' }, polyline: [[1064, 365], [1040, 365], [980, 438], [660, 438]] },
      '33R-DOWN': { id: '33R-DOWN', name: '楓川 33R → 青葉方', signal: '33R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: 'K1T', throatTrack: '32T', destTrack: 'AT2', lockedTracks: ['32T', 'AT2'], turnouts: { '32': 'N' }, polyline: [[980, 365], [1064, 365], [1352, 365]] },
      '35R-DOWN': { id: '35R-DOWN', name: '楓川 35R → 青葉方', signal: '35R', exitBtn: 'EXIT-DOWN', kind: 'departure', dir: 'R', fromTrack: 'K2T', throatTrack: '32T', destTrack: 'AT2', lockedTracks: ['32T', 'AT2'], turnouts: { '32': 'R' }, polyline: [[980, 438], [1040, 365], [1064, 365], [1352, 365]] },
      '34L-BT2': { id: '34L-BT2', name: '楓川 34L → 渓谷口・白樺へ（BT2）', signal: '34L', exitBtn: 'EXIT-BT2-L', kind: 'departure', dir: 'L', fromTrack: 'K1T', throatTrack: '31T', destTrack: 'BT2', lockedTracks: ['31T', 'BT2'], turnouts: { '31': 'N' }, polyline: [[660, 365], [576, 365], [28, 365]] },
      '36L-BT2': { id: '36L-BT2', name: '楓川 36L → 渓谷口・白樺へ（BT2）', signal: '36L', exitBtn: 'EXIT-BT2-L', kind: 'departure', dir: 'L', fromTrack: 'K2T', throatTrack: '31T', destTrack: 'BT2', lockedTracks: ['31T', 'BT2'], turnouts: { '31': 'R' }, polyline: [[660, 438], [600, 365], [576, 365], [28, 365]] }
    },
    getTrackPath(trackId, dir, viaTrack) {
      if (trackId === 'AT1') return dir === 'R' ? [[34, 105], [76, 105]] : [[108, 105], [24, 105]];
      if (trackId === 'AT2') return dir === 'L' ? [[1330, 365], [1110, 365]] : [[1064, 365], [1342, 365]];
      if (trackId === 'BT1') return dir === 'R' ? [[464, 105], [728, 105]] : [[768, 105], [504, 105]];
      if (trackId === 'BT2') return dir === 'R' ? [[44, 365], [536, 365]] : [[576, 365], [64, 365]];

      if (trackId === 'S1T') return dir === 'R' ? [[184, 105], [388, 105]] : [[388, 105], [184, 105]];
      if (trackId === 'S2T') return dir === 'R' ? [[184, 178], [388, 178]] : [[388, 178], [184, 178]];
      if (trackId === '1T') return dir === 'R' ? [[856, 105], [1112, 105]] : [[1112, 105], [856, 105]];
      if (trackId === '2T') return dir === 'R' ? [[856, 178], [1112, 178]] : [[1112, 178], [856, 178]];
      if (trackId === '3T') return dir === 'R' ? [[856, 248], [1112, 248]] : [[1112, 248], [856, 248]];
      if (trackId === 'K1T') return dir === 'R' ? [[660, 365], [980, 365]] : [[980, 365], [660, 365]];
      if (trackId === 'K2T') return dir === 'R' ? [[660, 438], [980, 438]] : [[980, 438], [660, 438]];

      if (trackId === '11T') return (viaTrack === 'S2T') ? (dir === 'R' ? [[108, 105], [132, 105], [184, 178]] : [[184, 178], [132, 105], [108, 105]]) : (dir === 'R' ? [[108, 105], [184, 105]] : [[184, 105], [108, 105]]);
      if (trackId === '12T') return (viaTrack === 'S2T') ? (dir === 'R' ? [[388, 178], [440, 105], [464, 105]] : [[464, 105], [440, 105], [388, 178]]) : (dir === 'R' ? [[388, 105], [464, 105]] : [[464, 105], [388, 105]]);
      if (trackId === '21T') {
        if (viaTrack === '2T') return dir === 'R' ? [[768, 105], [792, 105], [824, 178], [856, 178]] : [[856, 178], [824, 178], [792, 105], [768, 105]];
        if (viaTrack === '3T') return dir === 'R' ? [[768, 105], [792, 105], [824, 178], [856, 248]] : [[856, 248], [824, 178], [792, 105], [768, 105]];
        return dir === 'R' ? [[768, 105], [856, 105]] : [[856, 105], [768, 105]];
      }
      if (trackId === '22T') {
        if (viaTrack === '2T') return dir === 'R' ? [[1112, 178], [1144, 178], [1176, 105], [1200, 105]] : [[1200, 105], [1176, 105], [1144, 178], [1112, 178]];
        if (viaTrack === '3T') return dir === 'R' ? [[1112, 248], [1144, 178], [1176, 105], [1200, 105]] : [[1200, 105], [1176, 105], [1144, 178], [1112, 248]];
        return dir === 'R' ? [[1112, 105], [1200, 105]] : [[1200, 105], [1112, 105]];
      }
      if (trackId === '31T') return (viaTrack === 'K2T') ? (dir === 'R' ? [[576, 365], [600, 365], [660, 438]] : [[660, 438], [600, 365], [576, 365]]) : (dir === 'R' ? [[576, 365], [660, 365]] : [[660, 365], [576, 365]]);
      if (trackId === '32T') return (viaTrack === 'K2T') ? (dir === 'R' ? [[980, 438], [1040, 365], [1064, 365]] : [[1064, 365], [1040, 365], [980, 438]]) : (dir === 'R' ? [[980, 365], [1064, 365]] : [[1064, 365], [980, 365]]);
      return [[690, 250], [690, 250]];
    },
    branchMatches(targetBranch, segBranch) {
      if (targetBranch === segBranch) return true;
      if ((targetBranch === '2T' || targetBranch === '3T') && segBranch === '23T') return true;
      return false;
    }
  };

  return {
    stage1: STAGE1,
    stage2: STAGE2,
    stage3: STAGE3,
    stage4: STAGE4,
    stage5: STAGE5,
    stage6: STAGE6,
    stage7: STAGE7,
    ORDER: ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6', 'stage7']
  };
})();
