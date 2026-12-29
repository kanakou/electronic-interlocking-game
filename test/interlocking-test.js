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
      shiftComplete() {}
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);

  const files = [
    'js/stages.js',
    'js/station.js',
    'js/interlocking.js',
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

  // Prefer matching track rule (freight/depot vs platform)
  const sorted = [...candidates].sort((a, b) => {
    const score = (r) => {
      const t = STATION.TRACKS[r.destTrack];
      if (leg.trackRule === 'yard_depot') return r.destTrack === 'ST1' ? 10 : 0;
      if (leg.trackRule === 'yard_freight') return r.destTrack === 'FT1' ? 10 : 0;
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
    return score(b) - score(a);
  });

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
            const route = chooseHomeRoute(il, tr, leg);
            if (route) il.setRoute(route.id);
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

if (failures.length > 0) {
  console.error('\n❌ テスト失敗:');
  for (const f of failures) {
    console.error('  - ' + f);
  }
  process.exit(1);
}

console.log(`\n✅ 全テスト合格（進路ペア: ${totalPairsChecked}件、勤務パターン: ${shiftsVerified}件）`);
process.exit(0);
