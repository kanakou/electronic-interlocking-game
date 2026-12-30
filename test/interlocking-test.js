#!/usr/bin/env node
'use strict';

// Exhaustive Interlocking Logic Regression Test & All-Shift Simulation Verifier
// Run: node test/interlocking-test.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function loadAppContext() {
  const ctx = {
    window: null,
    console,
    Math,
    Object,
    Array,
    Set,
    Map,
    Number,
    String,
    Boolean,
    SOUND: {
      click() {},
      knobTurn() {},
      routeSet() {},
      routeCancel() {},
      lockedError() {},
      approach() {},
      autoUnlock() {},
      couple() {},
      shiftComplete() {}
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);

  const files = [
    'js/stages.js',
    'js/station.js',
    'js/interlocking.js',
    'js/timetable-data.js',
    'js/timetable.js',
    'js/simulation.js'
  ];

  for (const rel of files) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx;
}

const ctx = loadAppContext();
const { STAGES, STATION, Interlocking, Simulation } = ctx;

const failures = [];
let totalPairsChecked = 0;

console.log('=== 1. 連動論理 全進路ペア総当たり回帰テスト ===');

for (const stageId of STAGES.ORDER) {
  STATION.setStage(stageId);
  const stage = STATION.getStage();
  const routes = Object.values(STATION.ROUTES);
  const il = new Interlocking();
  let stagePairs = 0;
  let stageFails = 0;

  for (let i = 0; i < routes.length; i++) {
    for (let j = i + 1; j < routes.length; j++) {
      const A = routes[i];
      const B = routes[j];
      stagePairs++;
      totalPairsChecked++;

      // Test A then B
      il.reset();
      const setA = il.setRoute(A.id);
      if (!setA.ok) {
        failures.push(`[${stageId}] Empty panel rejected single route ${A.id}: ${setA.reason}`);
        stageFails++;
        continue;
      }
      const checkBAfterA = il.checkRoute(B.id);

      // Test B then A
      il.reset();
      const setB = il.setRoute(B.id);
      if (!setB.ok) {
        failures.push(`[${stageId}] Empty panel rejected single route ${B.id}: ${setB.reason}`);
        stageFails++;
        continue;
      }
      const checkAAfterB = il.checkRoute(A.id);

      // 1. Symmetry check: A->B ok <=> B->A ok
      if (checkBAfterA.ok !== checkAAfterB.ok) {
        failures.push(
          `[${stageId}] 非対称競合判定: (${A.id} -> ${B.id})=${checkBAfterA.ok} vs (${B.id} -> ${A.id})=${checkAAfterB.ok}`
        );
        stageFails++;
      }

      // 2. Shared isThroat track must NOT allow simultaneous routes
      const sharedThroat = A.lockedTracks.find(
        (t) => STATION.TRACKS[t] && STATION.TRACKS[t].isThroat && B.lockedTracks.includes(t)
      );
      if (sharedThroat && (checkBAfterA.ok || checkAAfterB.ok)) {
        failures.push(
          `[${stageId}] てこ区間共有(${sharedThroat})なのに同時開通許可: ${A.id} & ${B.id}`
        );
        stageFails++;
      }

      // 3. Conflicting turnout positions (N vs R on same turnout) must NOT allow simultaneous routes
      const conflictingTurnout = Object.keys(A.turnouts).find(
        (toId) => B.turnouts[toId] && A.turnouts[toId] !== B.turnouts[toId]
      );
      if (conflictingTurnout && (checkBAfterA.ok || checkAAfterB.ok)) {
        failures.push(
          `[${stageId}] 転てつ器(${conflictingTurnout})が反対方向(${A.turnouts[conflictingTurnout]} vs ${B.turnouts[conflictingTurnout]})なのに同時開通許可: ${A.id} & ${B.id}`
        );
        stageFails++;
      }

      // 4. Opposing home routes into the same station track must NOT allow simultaneous routes
      if (A.kind === 'home' && B.kind === 'home' && A.destTrack === B.destTrack) {
        if (checkBAfterA.ok || checkAAfterB.ok) {
          failures.push(
            `[${stageId}] 同一番線(${A.destTrack})への対向場内進路が同時開通許可: ${A.id} & ${B.id}`
          );
          stageFails++;
        }
      }
    }
  }

  console.log(`  ${stage.badge} (${stage.name}): ${routes.length}進路 / ${stagePairs}ペア検証 -> ${stageFails === 0 ? 'PASS' : `FAIL (${stageFails})`}`);
}

console.log('\n=== 2. 全ステージ × 全勤務（開始〜完了）スモークテスト ===');

const SHIFT_IDS = ['noon', 'morning', 'evening', 'night', 'random'];
let shiftsVerified = 0;

function chooseHomeRoute(il, tr, leg) {
  const candidates = STATION.getRoutesForSignal(leg.homeSignal);
  if (!candidates.length) return null;

  // Prefer matching track rule (freight/depot vs platform) and never route platform trains into dead-end depot tracks
  const score = (r) => {
    const t = STATION.TRACKS[r.destTrack];
    if (leg.trackRule === 'yard_depot') return r.destTrack === 'ST1' ? 10 : -10;
    if (leg.trackRule === 'yard_freight') return r.destTrack === 'FT1' ? 10 : -10;
    if (leg.turnback && leg.turnback.requiredTrack) return r.destTrack === leg.turnback.requiredTrack ? 10 : 0;
    if (leg.coupleWait && leg.coupleWait.requiredTrack) return r.destTrack === leg.coupleWait.requiredTrack ? 10 : 0;
    if (leg.trackRule === 'turnback2') return r.destTrack === '2T' ? 10 : 0;
    if (leg.trackRule === 'turnback3') return r.destTrack === '3T' ? 10 : 0;
    if (leg.trackRule === 'freight' || leg.trackRule === 'freight5' || leg.trackRule === 'freight6') {
      return t && t.isFreight ? 10 : 1;
    }
    if (t && (t.isFreight || t.isDepot)) return -10;
    // For trains heading to HD1/ST1/KT3/AT3B on next departure, pick a track that can reach it
    if (leg.expectedNextBlock) {
      const depSig = STATION.getDepartureSignalFor(r.destTrack, leg.dir || tr.dir);
      if (depSig) {
        const canReach = STATION.getRoutesForSignal(depSig.id).some((dr) => dr.destTrack === leg.expectedNextBlock);
        if (canReach) return 8;
        return 0;
      }
    }
    return 5;
  };
  const sorted = [...candidates].filter((r) => score(r) >= 0).sort((a, b) => score(b) - score(a));

  for (const r of sorted) {
    if (il.checkRoute(r.id).ok) return r;
  }
  return null;
}

function chooseDepRoute(il, tr, leg) {
  const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
  if (!depSig) return null;
  const candidates = STATION.getRoutesForSignal(depSig.id);
  const preferred = leg.expectedNextBlock
    ? candidates.find((r) => r.destTrack === leg.expectedNextBlock)
    : candidates[0];
  if (preferred && il.checkRoute(preferred.id).ok) return preferred;
  return candidates.find((r) => il.checkRoute(r.id).ok) || null;
}

for (const stageId of STAGES.ORDER) {
  for (const shiftId of SHIFT_IDS) {
    const il = new Interlocking();
    let completedEvent = null;
    const sim = new Simulation(il, {
      onShiftComplete(ev) {
        completedEvent = ev;
      }
    });
    sim.reset(shiftId, stageId);
    sim.speed = 4;

    // Simulate up to 240 real seconds (at 4x = 960 play seconds, plenty for any shift)
    const dt = 0.25;
    for (let step = 0; step < 960 && !sim.finished; step++) {
      // Auto-dispatch approaching/held trains and ready-to-depart trains
      for (const tr of sim.trains) {
        if (tr.state === 'scheduled' || tr.state === 'completed') continue;
        const leg = sim.getCurrentLeg(tr);
        if ((tr.state === 'approaching' && tr.progress >= 0.4 && !leg.isShuntReverse) || tr.state === 'held_home') {
          if (leg.homeSignal && !il.getActiveRouteForSignal(leg.homeSignal)) {
            if (leg.coupleJoin) {
              // Coupling joiner: wait until target is stopped & waitingCouple, then route via calling-on signal!
              const target = sim.trains.find((t) => t.waitingCouple && t.state === 'stopped');
              if (target && sim.canCallingOnDest(target.assignedTrack)) {
                const cRoute = STATION.getRoutesForSignal(leg.homeSignal).find((r) => r.destTrack === target.assignedTrack);
                if (cRoute) {
                  const opts = { callingOn: true, allowOccupiedDest: target.assignedTrack };
                  if (il.checkRoute(cRoute.id, opts).ok) il.setRoute(cRoute.id, opts);
                }
              }
            } else {
              const route = chooseHomeRoute(il, tr, leg);
              if (route) il.setRoute(route.id);
            }
          }
        } else if (tr.state === 'ready_depart' || (tr.state === 'entering_track' && leg.isPass && tr.progress >= 0.3)) {
          const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
          if (depSig && !il.getActiveRouteForSignal(depSig.id)) {
            const route = chooseDepRoute(il, tr, leg);
            if (route) il.setRoute(route.id);
          }
        }
      }
      sim.step(dt);
    }

    if (!sim.finished || !completedEvent) {
      const stuck = sim.trains
        .filter((t) => t.state !== 'completed')
        .map((t) => `${t.id}(${t.state}@${t.currentTrack || '-'})`)
        .join(', ');
      failures.push(`[${stageId}/${shiftId}] 勤務完了せず: 残り=${stuck}`);
    } else {
      shiftsVerified++;
    }
  }
}

console.log(`  全勤務検証: ${shiftsVerified}/${STAGES.ORDER.length * SHIFT_IDS.length} パターン完了`);

console.log('\n=== 3. 折り返し運用・到着遅延波及テスト (Stage 3 昼勤務 711M → 718M) ===');
{
  const il = new Interlocking();
  const sim = new Simulation(il, {});
  sim.reset('noon', 'stage3', 'game');
  sim.speed = 1;

  const tbTrain = sim.trains.find((t) => t.id === '711M');
  if (!tbTrain || !tbTrain.legs[0].turnback || tbTrain.legs[0].turnback.nextId !== '718M') {
    failures.push('[turnback] Stage 3 昼勤務に 711M → 718M の折り返し定義が見つかりません');
  } else {
    // Deliberately hold 711M at red 1R long enough (~38s play = ~9.5 game min) so arrival delay exceeds slack and propagates!
    for (let i = 0; i < 160; i++) sim.step(0.25);
    if (tbTrain.state !== 'held_home') {
      failures.push(`[turnback] 711M が場内停止状態になりませんでした: ${tbTrain.state}`);
    }
    // Now route 711M into 2T
    const setRes = il.setRoute('1R-2T');
    if (!setRes.ok) {
      failures.push(`[turnback] 1R-2T 構成失敗: ${setRes.reason}`);
    }
    // Advance until 711M stops at 2T and flips to 718M
    for (let i = 0; i < 80 && tbTrain.state !== 'stopped'; i++) sim.step(0.25);

    const leg = tbTrain.legs[0];
    if (tbTrain.id !== '718M' || tbTrain.dir !== 'L' || !tbTrain.turnbackActive) {
      failures.push(`[turnback] 2番線到着後に 718M (上り) へ折り返し転換されませんでした: id=${tbTrain.id}, dir=${tbTrain.dir}`);
    } else if (!(leg.turnbackPropagatedDelay > 0 && leg.effectiveDepTime > leg.depTime)) {
      failures.push(`[turnback] 到着遅延が折り返し発車時刻へ波及していません: prop=${leg.turnbackPropagatedDelay}, eff=${leg.effectiveDepTime}, dep=${leg.depTime}`);
    } else {
      console.log(`  PASS: 711M 遅延到着 → 同一編成 718M (上り) 転換・発車遅延波及 (+${leg.turnbackPropagatedDelay}秒) を確認`);
    }
  }
}

console.log('\n=== 4. 多現示（注意Y/進行G/入換W）＆ 接近鎖錠（時素解錠）テスト ===');
{
  // 4a. Stage 1: Straight home (1R-1T) shows Y when departure 3R is red, upgrades to G when 3R clears
  STATION.setStage('stage1');
  const il = new Interlocking();
  il.reset();
  const r1 = il.setRoute('1R-1T');
  if (!r1.ok || il.signals['1R'] !== 'Y') {
    failures.push(`[aspect] Stage 1 1R-1T（出発赤）の現示がYではありません: ${il.signals['1R']}`);
  }
  const r3 = il.setRoute('3R-DOWN');
  if (!r3.ok || il.signals['3R'] !== 'G' || il.signals['1R'] !== 'G') {
    failures.push(`[aspect] Stage 1 3R開通後の1R連動昇格がGになりませんでした: 1R=${il.signals['1R']}, 3R=${il.signals['3R']}`);
  }

  // 4b. Diverging route (1R-2T) shows Y while 5R is red, then upgrades to G once 5R-DOWN is cleared
  il.reset();
  il.setRoute('1R-2T');
  il.tickTurnouts(1);
  if (il.signals['1R'] !== 'Y') {
    failures.push(`[aspect] Stage 1 分岐側場内(1R-2T・出発赤)がYになりませんでした: 1R=${il.signals['1R']}`);
  }
  il.setRoute('5R-DOWN');
  il.tickTurnouts(1);
  if (il.signals['1R'] !== 'G' || il.signals['5R'] !== 'G') {
    failures.push(`[aspect] Stage 1 分岐側進路(1R-2T/5R-DOWN)が出発開通後にGになりませんでした: 1R=${il.signals['1R']}, 5R=${il.signals['5R']}`);
  }

  // 4c. Approach locking: cancelling 1R-1T while AT1 is occupied holds lock for 10s, then auto-releases
  il.reset();
  il.setOccupancy({ AT1: ['101M'] });
  il.setRoute('1R-1T');
  const cancelRes = il.cancelRouteBySignal('1R');
  if (!cancelRes.ok || !cancelRes.pendingUnlock || il.signals['1R'] !== 'R') {
    failures.push(`[approach-lock] AT1在線時の取消で接近鎖錠が動作しませんでした: ${JSON.stringify(cancelRes)}`);
  }
  // Conflicting route (4L-UP) must remain blocked while timer is active
  if (il.checkRoute('4L-UP').ok) {
    failures.push('[approach-lock] 接近鎖錠時素動作中に競合進路4L-UPが構成可能になってしまいました');
  }
  il.tickApproachLocks(5);
  if (!il.activeRoutes['1R-1T']) {
    failures.push('[approach-lock] 5秒経過時点で早すぎに解錠されました');
  }
  const unlocked = il.tickApproachLocks(6);
  if (unlocked.length !== 1 || il.activeRoutes['1R-1T']) {
    failures.push('[approach-lock] 10秒経過後に自動解錠されませんでした');
  }

  // 4d. Stage 5 & Stage 6 shunting signals / dual-purpose shunting routes show White ('W') and lock/unlock properly
  STATION.setStage('stage5');
  il.reset();
  const rs = il.setRoute('13R-HD1');
  il.tickTurnouts(1);
  if (!rs.ok || il.signals['13R'] !== 'W') {
    failures.push(`[shunt-aspect] Stage 5 入換信号機13RがW(白)になりませんでした: ${il.signals['13R']}`);
  }
  il.reset();
  const r5h = il.setRoute('5R-HD1');
  il.tickTurnouts(1);
  if (!r5h.ok || il.signals['5R'] !== 'W') {
    failures.push(`[shunt-aspect] Stage 5 兼用入換進路5R-HD1がW(白)になりませんでした: ${il.signals['5R']}`);
  }
  if (il.checkRoute('5R-DOWN').ok || il.checkRoute('7R-HD1').ok) {
    failures.push('[shunt-lock] Stage 5 5R-HD1開通中に競合進路(5R-DOWN / 7R-HD1)が構成可能になってしまいました');
  }
  il.cancelRouteBySignal('5R');
  if (il.signals['5R'] !== 'R' || !il.checkRoute('7R-HD1').ok) {
    failures.push('[shunt-lock] Stage 5 5R-HD1取消後に復位・解錠されませんでした');
  }

  STATION.setStage('stage6');
  il.reset();
  const r6s = il.setRoute('6L-ST1');
  il.tickTurnouts(1);
  if (!r6s.ok || il.signals['6L'] !== 'W') {
    failures.push(`[shunt-aspect] Stage 6 兼用入換進路6L-ST1がW(白)になりませんでした: ${il.signals['6L']}`);
  }
  if (il.checkRoute('6L-UP').ok || il.checkRoute('13R-S2T').ok) {
    failures.push('[shunt-lock] Stage 6 6L-ST1開通中に競合進路(6L-UP / 13R-S2T)が構成可能になってしまいました');
  }
  il.releaseRoute('6L-ST1');
  if (il.signals['6L'] !== 'R' || !il.checkRoute('13R-S2T').ok) {
    failures.push('[shunt-lock] Stage 6 6L-ST1解錠後に復位・競合解除されませんでした');
  }
  il.reset();
  const r35k = il.setRoute('35R-KT3');
  il.tickTurnouts(1);
  if (!r35k.ok || il.signals['35R'] !== 'W') {
    failures.push(`[shunt-aspect] Stage 6 兼用入換進路35R-KT3がW(白)になりませんでした: ${il.signals['35R']}`);
  }
  if (il.checkRoute('35R-DOWN').ok || il.checkRoute('38L-K2T').ok) {
    failures.push('[shunt-lock] Stage 6 35R-KT3開通中に競合進路(35R-DOWN / 38L-K2T)が構成可能になってしまいました');
  }
  il.cancelRouteBySignal('35R');
  if (il.signals['35R'] !== 'R' || !il.checkRoute('38L-K2T').ok) {
    failures.push('[shunt-lock] Stage 6 35R-KT3取消後に復位・解錠されませんでした');
  }

  // 4e. Turnout throw delay & simulation time / speed / pause integration
  STATION.setStage('stage1');
  il.reset();
  const thrHome = il.setRoute('1R-2T');
  if (!thrHome.ok || il.signals['1R'] !== 'R' || !il.isTurnoutMoving('11') || il.isRouteReady('1R-2T')) {
    failures.push(`[turnout-wait] 1R-2T転換中はRかつ未完了であるべき: sig=${il.signals['1R']}, moving=${il.isTurnoutMoving('11')}, ready=${il.isRouteReady('1R-2T')}`);
  }
  il.tickTurnouts(0.4);
  if (il.signals['1R'] !== 'R' || il.isRouteReady('1R-2T')) {
    failures.push(`[turnout-wait] 0.4秒経過時点で早すぎに現示されました: sig=${il.signals['1R']}`);
  }
  il.tickTurnouts(0.4);
  if (il.signals['1R'] !== 'Y' || !il.isRouteReady('1R-2T') || il.isTurnoutMoving('11')) {
    failures.push(`[turnout-wait] 0.8秒経過後にYになりませんでした: sig=${il.signals['1R']}`);
  }

  // Already aligned route clears immediately with no wait
  il.reset();
  const immRes = il.setRoute('1R-1T');
  if (!immRes.ok || il.signals['1R'] !== 'Y' || !il.isRouteReady('1R-1T') || immRes.pendingTurnouts.length !== 0) {
    failures.push(`[turnout-wait] 転換不要の1R-1Tが即座にYになりませんでした: sig=${il.signals['1R']}`);
  }

  // Manual throw followed immediately by route using that target position stays R until manual throw finishes
  il.reset();
  const mRes = il.toggleTurnoutManual('11');
  if (!mRes.ok || mRes.pos !== 'R' || !il.isTurnoutMoving('11')) {
    failures.push(`[turnout-wait] 単独転換11号が転換中になりませんでした: ${JSON.stringify(mRes)}`);
  }
  const afterManual = il.setRoute('1R-2T');
  if (!afterManual.ok || il.signals['1R'] !== 'R' || il.isRouteReady('1R-2T')) {
    failures.push(`[turnout-wait] 単独転換直後の1R-2Tが転換完了前に現示されました: sig=${il.signals['1R']}`);
  }
  il.tickTurnouts(0.4);
  if (il.signals['1R'] !== 'R') {
    failures.push(`[turnout-wait] 単独転換直後の1R-2Tが0.4秒で早すぎに現示されました: sig=${il.signals['1R']}`);
  }
  il.tickTurnouts(0.4);
  if (il.signals['1R'] !== 'Y' || !il.isRouteReady('1R-2T')) {
    failures.push(`[turnout-wait] 単独転換完了後に1R-2TがYになりませんでした: sig=${il.signals['1R']}`);
  }

  // Departure (G) and Shunting (W) also wait in R until throw finishes
  il.reset();
  il.setRoute('5R-DOWN');
  if (il.signals['5R'] !== 'R') {
    failures.push(`[turnout-wait] 出発5R-DOWNが転換中にRではありません: ${il.signals['5R']}`);
  }
  il.tickTurnouts(0.8);
  if (il.signals['5R'] !== 'G') {
    failures.push(`[turnout-wait] 出発5R-DOWNが転換完了後にGになりませんでした: ${il.signals['5R']}`);
  }

  STATION.setStage('stage5');
  il.reset();
  il.setRoute('13R-HD1');
  if (il.signals['13R'] !== 'R') {
    failures.push(`[turnout-wait] 入換13R-HD1が転換中にRではありません: ${il.signals['13R']}`);
  }
  il.tickTurnouts(0.8);
  if (il.signals['13R'] !== 'W') {
    failures.push(`[turnout-wait] 入換13R-HD1が転換完了後にWになりませんでした: ${il.signals['13R']}`);
  }

  // Simulation speed & pause integration
  const simWait = new Simulation(il, {});
  simWait.reset('noon', 'stage1');
  il.setRoute('1R-2T');
  simWait.paused = true;
  simWait.step(1.0);
  if (il.signals['1R'] !== 'R' || !il.isTurnoutMoving('11')) {
    failures.push(`[turnout-wait-sim] 一時停止中に転換タイマーが進んでしまいました: sig=${il.signals['1R']}`);
  }
  simWait.paused = false;
  simWait.speed = 0.5;
  simWait.step(1.0); // dtPlay = 0.5s
  if (il.signals['1R'] !== 'R') {
    failures.push(`[turnout-wait-sim] 0.5x×1.0s(=0.5s)で早すぎに現示されました: sig=${il.signals['1R']}`);
  }
  simWait.step(0.6); // dtPlay = 0.3s (total 0.8s)
  if (il.signals['1R'] !== 'Y' || !il.isRouteReady('1R-2T')) {
    failures.push(`[turnout-wait-sim] 0.5x累計0.8s後にYになりませんでした: sig=${il.signals['1R']}`);
  }

  if (failures.length === 0) {
    console.log('  PASS: 多現示（Y→G動的昇格・分岐Y・入換W）および接近鎖錠（10秒時素解錠）を確認');
  }
}

console.log('\n=== 5. 全ステージ幾何学的平面交差・同時開通禁止テスト ===');
{
  const segsOf = (poly) => {
    const out = [];
    for (let i = 0; i < poly.length - 1; i++) out.push([poly[i], poly[i + 1]]);
    return out;
  };
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const onSeg = (p, a, b) =>
    Math.min(a[0], b[0]) - 1e-6 <= p[0] && p[0] <= Math.max(a[0], b[0]) + 1e-6 &&
    Math.min(a[1], b[1]) - 1e-6 <= p[1] && p[1] <= Math.max(a[1], b[1]) + 1e-6;
  const segIntersects = (a, b, c, d) => {
    const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    if (Math.abs(d1) < 1e-6 && onSeg(a, c, d)) return true;
    if (Math.abs(d2) < 1e-6 && onSeg(b, c, d)) return true;
    if (Math.abs(d3) < 1e-6 && onSeg(c, a, b)) return true;
    if (Math.abs(d4) < 1e-6 && onSeg(d, a, b)) return true;
    return false;
  };
  const polysCross = (p1, p2) => {
    for (const [a, b] of segsOf(p1)) {
      for (const [c, d] of segsOf(p2)) {
        const isEndpointOnly =
          (a[0] === c[0] && a[1] === c[1]) || (a[0] === d[0] && a[1] === d[1]) ||
          (b[0] === c[0] && b[1] === c[1]) || (b[0] === d[0] && b[1] === d[1]);
        if (isEndpointOnly) continue;
        if (segIntersects(a, b, c, d)) return true;
      }
    }
    return false;
  };

  let crossingErrors = 0;
  for (const sid of STAGES.ORDER) {
    STATION.setStage(sid);
    const il = new Interlocking();
    const routes = Object.values(STATION.ROUTES);
    for (let i = 0; i < routes.length; i++) {
      for (let j = i + 1; j < routes.length; j++) {
        const r1 = routes[i], r2 = routes[j];
        if (!polysCross(r1.polyline, r2.polyline)) continue;
        il.reset();
        const s1 = il.setRoute(r1.id);
        const s2 = il.checkRoute(r2.id);
        if (s1.ok && s2.ok) {
          crossingErrors++;
          failures.push(`[flat-crossing] ${sid}: 平面交差する ${r1.id} と ${r2.id} が同時開通可能です`);
        }
      }
    }
  }
  if (crossingErrors === 0) {
    console.log('  PASS: 全7ステージで平面交差・対向進路の同時開通漏れ 0件を確認');
  }
}

console.log('\n=== 6. 誘導信号＆連結（併合・機関車連結）テスト ===');
{
  // 6a. Calling-on interlocking checks:
  //     - Normal routing into occupied track is rejected
  //     - Calling-on waits for turnout throw (stays R until ready), then shows C and locks turnout
  //     - Intermediate/throat occupancy is rejected
  //     - Conflicting route / approach-locking / same-track departure is rejected
  //     - Non-home / outer-block calling-on is rejected
  STATION.setStage('stage4');
  const il = new Interlocking();
  il.reset();
  il.setOccupancy({ '4T': ['1202M'] });
  if (il.setRoute('12L-4T').ok) {
    failures.push('[coupling] 通常操作で在線中の4Tへ開通してしまいました');
  }
  const cRes = il.setRoute('12L-4T', { callingOn: true, allowOccupiedDest: '4T' });
  if (!cRes.ok || il.signals['12L'] !== 'R' || il.isRouteReady('12L-4T')) {
    failures.push(`[coupling] 誘導信号12L-4Tが転てつ器転換中にR待機しませんでした: sig=${il.signals['12L']}, ready=${il.isRouteReady('12L-4T')}`);
  }
  if (il.toggleTurnoutManual('23').ok) {
    failures.push('[coupling] 誘導進路12L-4T開通中に23号転てつ器が単独転換できてしまいました');
  }
  il.tickTurnouts(0.4);
  if (il.signals['12L'] !== 'R') {
    failures.push(`[coupling] 誘導信号12L-4Tが0.4秒時点で早すぎに現示されました: sig=${il.signals['12L']}`);
  }
  il.tickTurnouts(0.4);
  if (il.signals['12L'] !== 'C' || !il.isRouteReady('12L-4T')) {
    failures.push(`[coupling] 誘導信号12L-4Tが転換完了後に現示Cになりませんでした: sig=${il.signals['12L']}`);
  }

  // Intermediate / throat track occupancy MUST still be rejected
  il.reset();
  il.setOccupancy({ '4T': ['1202M'], '15T': ['BLOCKER'] });
  if (il.setRoute('12L-4T', { callingOn: true, allowOccupiedDest: '4T' }).ok) {
    failures.push('[coupling] 途中てこ区間(15T)在線中に誘導信号12L-4Tが開通してしまいました');
  }

  STATION.setStage('stage5');
  il.reset();
  il.setOccupancy({ ST1: ['STOCK'], '14T': ['BLOCKER'] });
  if (il.setRoute('14L-ST1', { callingOn: true, allowOccupiedDest: 'ST1' }).ok) {
    failures.push('[coupling] 途中区間(14T)在線中に誘導信号14L-ST1が開通してしまいました');
  }

  // Conflicting active route & approach-locking exclusion
  STATION.setStage('stage4');
  il.reset();
  il.setRoute('2L-4T');
  il.setOccupancy({ '4T': ['1202M'] });
  if (il.setRoute('12L-4T', { callingOn: true, allowOccupiedDest: '4T' }).ok) {
    failures.push('[coupling] 競合進路(2L-4T)開通中に誘導信号12L-4Tが開通してしまいました');
  }
  il.reset();
  il.setOccupancy({ AT2U: ['APP'] });
  il.setRoute('2L-4T');
  il.cancelRouteBySignal('2L'); // enters approach-locking countdown
  il.setOccupancy({ AT2U: ['APP'], '4T': ['1202M'] });
  if (il.setRoute('12L-4T', { callingOn: true, allowOccupiedDest: '4T' }).ok) {
    failures.push('[coupling] 接近鎖錠中(2L-4T)に誘導信号12L-4Tが開通してしまいました');
  }

  // Same-track departure (4L-UP) cannot coexist with calling-on entry into 4T
  il.reset();
  il.setRoute('4L-UP');
  il.setOccupancy({ '4T': ['1202M'] });
  if (il.setRoute('12L-4T', { callingOn: true, allowOccupiedDest: '4T' }).ok) {
    failures.push('[coupling] 同一番線出発(4L-UP)開通中に誘導信号12L-4Tが開通してしまいました');
  }
  // Reverse order: calling-on entry first, then departure from 4T
  il.reset();
  il.setOccupancy({ '4T': ['1202M'] });
  const cFirst = il.setRoute('12L-4T', { callingOn: true, allowOccupiedDest: '4T' });
  if (!cFirst.ok || il.setRoute('4L-UP').ok) {
    failures.push('[coupling] 誘導信号12L-4T開通中に同一番線出発(4L-UP)が開通してしまいました');
  }

  // Non-home / outer-block calling-on MUST be rejected
  il.reset();
  il.setOccupancy({ AT1U: ['OCC'] });
  if (il.setRoute('8L-UP', { callingOn: true, allowOccupiedDest: 'AT1U' }).ok) {
    failures.push('[coupling] 場内以外/閉そく区間(8L-UP/AT1U)で誘導信号が開通してしまいました');
  }

  // 6b. Stage 4 noon end-to-end coupling (1202M + 704M -> 1202M(併合))
  const sim4 = new Simulation(il, {});
  sim4.reset('noon', 'stage4');
  sim4.speed = 4;
  let coupled4 = false;
  for (let s = 0; s < 600 && !sim4.finished; s++) {
    for (const tr of sim4.trains) {
      if (tr.state === 'scheduled' || tr.state === 'completed') continue;
      const leg = sim4.getCurrentLeg(tr);
      if ((tr.state === 'approaching' && tr.progress >= 0.4) || tr.state === 'held_home') {
        if (leg.homeSignal && !il.getActiveRouteForSignal(leg.homeSignal)) {
          if (leg.coupleJoin) {
            const target = sim4.trains.find((t) => t.waitingCouple && t.state === 'stopped');
            if (target && sim4.canCallingOnDest(target.assignedTrack)) {
              const r = STATION.getRoutesForSignal(leg.homeSignal).find((x) => x.destTrack === target.assignedTrack);
              if (r && il.checkRoute(r.id, { callingOn: true, allowOccupiedDest: target.assignedTrack }).ok) {
                il.setRoute(r.id, { callingOn: true, allowOccupiedDest: target.assignedTrack });
              }
            }
          } else {
            const r = chooseHomeRoute(il, tr, leg);
            if (r) il.setRoute(r.id);
          }
        }
      } else if (tr.state === 'ready_depart' || (tr.state === 'entering_track' && leg.isPass && tr.progress >= 0.3)) {
        const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
        if (depSig && !il.getActiveRouteForSignal(depSig.id)) {
          const r = chooseDepRoute(il, tr, leg);
          if (r) il.setRoute(r.id);
        }
      }
    }
    sim4.step(0.25);
    if (sim4.trains.some((t) => t.id === '1202M(併合)')) coupled4 = true;
  }
  if (!coupled4 || !sim4.finished) {
    failures.push(`[coupling] Stage 4 昼勤務の併合連結(1202M+704M)または完走に失敗: coupled=${coupled4}, finished=${sim4.finished}`);
  } else {
    console.log('  PASS: Stage 4 昼勤務 本線＋支線併合連結（1202M + 704M → 1202M(併合)）を確認');
  }

  // 6c. Stage 5 night end-to-end shunting-locomotive coupling (5081レ + 入換DE10 -> 入換5081レ)
  const sim5 = new Simulation(il, {});
  sim5.reset('night', 'stage5');
  sim5.speed = 4;
  let coupled5 = false;
  for (let s = 0; s < 700 && !sim5.finished; s++) {
    for (const tr of sim5.trains) {
      if (tr.state === 'scheduled' || tr.state === 'completed') continue;
      const leg = sim5.getCurrentLeg(tr);
      if ((tr.state === 'approaching' && tr.progress >= 0.4 && !leg.isShuntReverse) || tr.state === 'held_home') {
        if (leg.homeSignal && !il.getActiveRouteForSignal(leg.homeSignal)) {
          if (leg.coupleJoin) {
            const target = sim5.trains.find((t) => t.waitingCouple && t.state === 'stopped');
            if (target && sim5.canCallingOnDest(target.assignedTrack)) {
              const r = STATION.getRoutesForSignal(leg.homeSignal).find((x) => x.destTrack === target.assignedTrack);
              if (r && il.checkRoute(r.id, { callingOn: true, allowOccupiedDest: target.assignedTrack }).ok) {
                il.setRoute(r.id, { callingOn: true, allowOccupiedDest: target.assignedTrack });
              }
            }
          } else {
            const r = chooseHomeRoute(il, tr, leg);
            if (r) il.setRoute(r.id);
          }
        }
      } else if (tr.state === 'ready_depart' || (tr.state === 'entering_track' && leg.isPass && tr.progress >= 0.3)) {
        const depSig = STATION.getDepartureSignalFor(tr.assignedTrack, tr.dir);
        if (depSig && !il.getActiveRouteForSignal(depSig.id)) {
          const r = chooseDepRoute(il, tr, leg);
          if (r) il.setRoute(r.id);
        }
      }
    }
    sim5.step(0.25);
    if (sim5.trains.some((t) => t.id === '入換5081レ')) coupled5 = true;
  }
  if (!coupled5 || !sim5.finished) {
    failures.push(`[coupling] Stage 5 夜勤務の入換機関車連結(5081レ+入換DE10)または完走に失敗: coupled=${coupled5}, finished=${sim5.finished}`);
  } else {
    console.log('  PASS: Stage 5 夜勤務 貨物＋入換機連結（5081レ + 入換DE10 → 入換5081レ）を確認');
  }
}

console.log('\n=== 7. AT（接近・進出先区間）在線・進出時の鎖錠テスト ===');
{
  // 7a. Stage 1 AT1 occupied by exiting train (dir: 'L'): block departure, opposing home, and manual turnout throw
  STATION.setStage('stage1');
  const il = new Interlocking();
  il.reset();
  il.setOccupancy({ AT1: ['212M'] }, { AT1: 'L' });
  if (il.setRoute('4L-UP').ok || il.signals['4L'] !== 'R') {
    failures.push('[at-lock] Stage 1 AT1進出在線中に出発4L-UPが構成できました');
  }
  if (il.setRoute('1R-1T').ok || il.setRoute('1R-2T').ok || il.signals['1R'] !== 'R') {
    failures.push('[at-lock] Stage 1 AT1進出在線中に対向場内1Rが構成できました');
  }
  if (il.toggleTurnoutManual('11').ok) {
    failures.push('[at-lock] Stage 1 AT1進出在線中に11号転てつ器が単独転換できました');
  }
  // Clear AT1 -> routes and turnout throw succeed again
  il.setOccupancy({}, {});
  if (!il.setRoute('1R-1T').ok) {
    failures.push('[at-lock] Stage 1 AT1在線解消後に1R-1Tが構成できません');
  }
  il.cancelRouteBySignal('1R');
  if (!il.setRoute('4L-UP').ok) {
    failures.push('[at-lock] Stage 1 AT1在線解消後に4L-UPが構成できません');
  }
  il.cancelRouteBySignal('4L');
  if (!il.toggleTurnoutManual('11').ok) {
    failures.push('[at-lock] Stage 1 AT1在線解消後に11号転てつ器が単独転換できません');
  }

  // 7b. Stage 1 AT1 occupied by approaching train (dir: 'R'): block departure, ALLOW home entry
  il.reset();
  il.setOccupancy({ AT1: ['101M'] }, { AT1: 'R' });
  if (il.setRoute('4L-UP').ok) {
    failures.push('[at-lock] Stage 1 AT1接近在線中に出発4L-UPが構成できました');
  }
  const homeOk = il.setRoute('1R-1T');
  if (!homeOk.ok || il.signals['1R'] !== 'Y') {
    failures.push(`[at-lock] Stage 1 AT1接近在線中に場内1R-1Tが構成できませんでした: ${JSON.stringify(homeOk)}`);
  }

  // 7c. Stage 3 AT2D (exit-only outer block): block departure and manual turnout throw on feeding throat
  STATION.setStage('stage3');
  il.reset();
  il.setOccupancy({ AT2D: ['101M'] });
  if (il.setRoute('3R-DOWN').ok) {
    failures.push('[at-lock] Stage 3 AT2D進出在線中に出発3R-DOWNが構成できました');
  }
  if (il.toggleTurnoutManual('12').ok) {
    failures.push('[at-lock] Stage 3 AT2D進出在線中に12号転てつ器が単独転換できました');
  }
  il.setOccupancy({});
  if (!il.setRoute('3R-DOWN').ok) {
    failures.push('[at-lock] Stage 3 AT2D在線解消後に3R-DOWNが構成できません');
  }
  il.cancelRouteBySignal('3R');
  if (!il.toggleTurnoutManual('12').ok) {
    failures.push('[at-lock] Stage 3 AT2D在線解消後に12号転てつ器が単独転換できません');
  }

  // 7d. End-to-end simulation check: exiting_block on AT1 keeps lock active until train clears AT1
  const simAt = new Simulation(il, {});
  simAt.reset('noon', 'stage1');
  simAt.speed = 4;
  const upTr = simAt.trains.find((t) => t.dir === 'L');
  let sawExitingLocked = false;
  let sawClearedUnlocked = false;
  if (upTr) {
    // Place train directly into departing_throat -> exiting_block on AT1
    upTr.state = 'exiting_block';
    upTr.currentTrack = 'AT1';
    upTr.activeExitThroat = '11T';
    upTr.activeNextBlock = 'AT1';
    upTr.assignedTrack = '2T';
    upTr.progress = 0.5;
    simAt.syncOccupancy();
    if (il.isTrackOccupied('AT1') &&
        !il.setRoute('1R-1T').ok &&
        !il.setRoute('4L-UP').ok &&
        !il.toggleTurnoutManual('11').ok) {
      sawExitingLocked = true;
    }
    // Advance until exiting_block completes
    for (let i = 0; i < 60 && upTr.state !== 'completed'; i++) simAt.step(0.25);
    if (upTr.state === 'completed' && !il.isTrackOccupied('AT1')) {
      if (il.setRoute('1R-1T').ok) {
        il.cancelRouteBySignal('1R');
        if (il.toggleTurnoutManual('11').ok) sawClearedUnlocked = true;
      }
    }
  }
  if (!sawExitingLocked || !sawClearedUnlocked) {
    failures.push(`[at-lock-sim] exiting_block中の鎖錠(${sawExitingLocked})または進出完了後の解除(${sawClearedUnlocked})に失敗しました`);
  } else {
    console.log('  PASS: AT接近・進出区間の在線方向鎖錠（場内・出発・単独転換・動的現示）と解消後復帰を確認');
  }
}

if (failures.length > 0) {
  console.error('\n❌ テスト失敗:');
  for (const f of failures) {
    console.error('  - ' + f);
  }
  process.exit(1);
}

console.log(`\n✅ 全テスト合格（進路ペア: ${totalPairsChecked}件、勤務パターン: ${shiftsVerified}件）`);
process.exit(0);
