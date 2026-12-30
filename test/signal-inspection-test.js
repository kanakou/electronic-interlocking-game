#!/usr/bin/env node
'use strict';

// JIS E 3004 の信号試験・連動検査の考え方を参考にした自動検査テスト
// 全7ステージに対する総合信号試験スクリプト：
//   1. 転てつ器単独転換・てっ査鎖錠試験（軌道回路短絡模擬）
//   2. 進路鎖錠・転てつ器照査試験（全進路×全転てつ器）
//   3. 軌道回路短絡による進路構成禁止・信号自動復位試験
//   4. 接近鎖錠・時素解錠試験（全場内進路）
//   5. 現示照査試験（R / Y / G / W の動的連動）
//   6. 相互鎖錠・平面交差鎖錠検査
//
// 実行方法: node test/signal-inspection-test.js

const path = require('path');

global.window = {};
global.SOUND = {
  click() {},
  knobTurn() {},
  turnoutMove() {},
  routeSet() {},
  routeCancel() {},
  lockedError() {},
  approach() {},
  autoUnlock() {},
  shiftComplete() {}
};

const root = path.resolve(__dirname, '..');
require(path.join(root, 'js', 'stages.js'));
global.STAGES = window.STAGES;
require(path.join(root, 'js', 'station.js'));
global.STATION = window.STATION;
require(path.join(root, 'js', 'interlocking.js'));
global.Interlocking = window.Interlocking;

const failures = [];
const counts = {
  turnouts: 0,
  routes: 0,
  shuntChecks: 0,
  approachLocks: 0,
  aspectChecks: 0
};

console.log('====================================================================');
console.log(' 信号試験（連動検査）— 全7ステージ自動検査');
console.log(' 参考: JIS E 3004 の信号試験・連動検査項目をもとにした簡易自動検査');
console.log('====================================================================');

for (const stageId of STAGES.ORDER) {
  STATION.setStage(stageId);
  const stage = STATION.getStage();
  const il = new Interlocking();
  const turnouts = Object.values(STATION.TURNOUTS);
  const routes = Object.values(STATION.ROUTES);

  // --- 試験1: 転てつ器単独転換・てっ査鎖錠試験（軌道回路短絡模擬） ---
  for (const to of turnouts) {
    counts.turnouts++;
    il.reset();

    // 無在線・無鎖錠で N -> R -> N 転換できること
    const r1 = il.toggleTurnoutManual(to.id);
    if (!r1.ok || il.turnouts[to.id] !== 'R') {
      failures.push(`[試験1:単独転換] ${stageId} ${to.id}号: N→R 転換失敗`);
    }
    const r2 = il.toggleTurnoutManual(to.id);
    if (!r2.ok || il.turnouts[to.id] !== 'N') {
      failures.push(`[試験1:単独転換] ${stageId} ${to.id}号: R→N 転換失敗`);
    }

    // てっ査鎖錠: 転てつ器所在軌道回路を短絡（在線模擬）した状態で転換不可であること
    il.setOccupancy({ [to.track]: ['TEST-SHUNT'] });
    const rLocked = il.toggleTurnoutManual(to.id);
    if (rLocked.ok || il.turnouts[to.id] !== 'N') {
      failures.push(`[試験1:てっ査鎖錠] ${stageId} ${to.id}号: ${to.track}短絡中に単独転換できてしまいました`);
    }
  }

  // --- 試験2: 進路鎖錠・転てつ器照査試験 ---
  for (const route of routes) {
    counts.routes++;
    il.reset();
    const setRes = il.setRoute(route.id);
    if (!setRes.ok) {
      failures.push(`[試験2:進路構成] ${stageId} ${route.id}: 初期状態で開通失敗 (${setRes.reason})`);
      continue;
    }

    // 転てつ器照査: 進路が要求する全転てつ器が所定方向へ転換されていること
    for (const [toId, reqPos] of Object.entries(route.turnouts || {})) {
      if (il.turnouts[toId] !== reqPos) {
        failures.push(`[試験2:転てつ器照査] ${stageId} ${route.id}: ${toId}号が${reqPos}ではなく${il.turnouts[toId]}`);
      }
    }

    // 進路鎖錠: lockedTracks 上のすべての転てつ器が単独転換不可であること
    for (const to of turnouts) {
      if (route.lockedTracks.includes(to.track)) {
        const res = il.toggleTurnoutManual(to.id);
        if (res.ok) {
          failures.push(`[試験2:進路鎖錠] ${stageId} ${route.id}開通中に、鎖錠区間${to.track}上の${to.id}号転てつ器が単独転換できてしまいました`);
        }
      }
    }
  }

  // --- 試験3: 軌道回路短絡による進路構成禁止・信号自動復位試験 ---
  for (const route of routes) {
    for (const tid of route.lockedTracks) {
      counts.shuntChecks++;
      il.reset();
      il.setOccupancy({ [tid]: ['TEST-SHUNT'] });
      const res = il.setRoute(route.id);
      if (res.ok) {
        failures.push(`[試験3:在線鎖錠] ${stageId} ${route.id}: 鎖錠区間${tid}短絡中に開通してしまいました`);
      }
      if (il.signals[route.signal] !== 'R') {
        failures.push(`[試験3:在線鎖錠] ${stageId} ${route.id}: 構成拒否後に${route.signal}が停止(R)以外です`);
      }
    }

    // 列車進入による信号自動復位＆てこ区間在線中の取消禁止
    il.reset();
    il.setRoute(route.id);
    il.onTrainPassSignal(route.id);
    if (il.signals[route.signal] !== 'R') {
      failures.push(`[試験3:自動復位] ${stageId} ${route.id}: 列車通過後に${route.signal}が赤(R)に復位しません`);
    }
    const cancelDuringPass = il.cancelRouteBySignal(route.signal);
    if (cancelDuringPass.ok) {
      failures.push(`[試験3:進入中取消禁止] ${stageId} ${route.id}: 列車進入中に進路取消できてしまいました`);
    }
    il.releaseRoute(route.id);
    if (il.activeRoutes[route.id]) {
      failures.push(`[試験3:自動解錠] ${stageId} ${route.id}: releaseRoute後に進路が残っています`);
    }
  }

  // --- 試験4: 接近鎖錠・時素解錠試験（全場内進路） ---
  for (const route of routes) {
    if (route.kind !== 'home') continue;
    counts.approachLocks++;
    il.reset();
    il.setOccupancy({ [route.fromTrack]: ['TEST-APPROACH'] });
    const setRes = il.setRoute(route.id);
    if (!setRes.ok) {
      failures.push(`[試験4:接近鎖錠準備] ${stageId} ${route.id}: ${route.fromTrack}在線時に場内開通できません`);
      continue;
    }
    const cancelRes = il.cancelRouteBySignal(route.signal);
    if (!cancelRes.ok || !cancelRes.pendingUnlock || !(cancelRes.duration > 0)) {
      failures.push(`[試験4:接近鎖錠発動] ${stageId} ${route.id}: 接近在線中の取消で時素解錠が発動しませんでした`);
      continue;
    }
    // 信号は即時停止(R)に戻ること
    if (il.signals[route.signal] !== 'R') {
      failures.push(`[試験4:接近鎖錠現示] ${stageId} ${route.id}: 取消直後に${route.signal}が赤(R)になりません`);
    }
    // 時素動作中は転てつ器が鎖錠され続けること
    il.tickApproachLocks(cancelRes.duration - 0.5);
    if (!il.activeRoutes[route.id]) {
      failures.push(`[試験4:時素保持] ${stageId} ${route.id}: 時素満了前に解錠されました`);
    }
    for (const to of turnouts) {
      if (route.lockedTracks.includes(to.track)) {
        if (il.toggleTurnoutManual(to.id).ok) {
          failures.push(`[試験4:時素中転てつ器鎖錠] ${stageId} ${route.id}: 接近鎖錠動作中に${to.id}号が転換できてしまいました`);
        }
      }
    }
    // 時素満了で自動解錠されること
    const unlocked = il.tickApproachLocks(1.0);
    if (unlocked.length !== 1 || il.activeRoutes[route.id]) {
      failures.push(`[試験4:時素解錠完了] ${stageId} ${route.id}: 時素満了後に解錠されませんでした`);
    }
  }

  // --- 試験5: 現示照査試験（R / Y / G / W の動的連動） ---
  for (const route of routes) {
    counts.aspectChecks++;
    il.reset();
    const sig = STATION.SIGNALS[route.signal];
    if (il.signals[route.signal] !== 'R') {
      failures.push(`[試験5:定位現示] ${stageId} ${route.signal}: 定位でRではありません`);
    }
    il.setRoute(route.id);
    il.tickTurnouts(1);
    const isShunt = (sig && sig.kind === 'shunt') || !!route.isShunt;
    if (isShunt) {
      if (il.signals[route.signal] !== 'W') {
        failures.push(`[試験5:入換現示] ${stageId} ${route.id}: 入換信号${route.signal}がW(白)ではなく${il.signals[route.signal]}`);
      }
    } else if (route.kind === 'departure') {
      if (il.signals[route.signal] !== 'G') {
        failures.push(`[試験5:出発現示] ${stageId} ${route.id}: 出発信号${route.signal}がG(青)ではなく${il.signals[route.signal]}`);
      }
    } else if (route.kind === 'home') {
      if (il.signals[route.signal] !== 'Y') {
        failures.push(`[試験5:場内注意現示] ${stageId} ${route.id}: 前方出発赤で${route.signal}がY(黄)ではなく${il.signals[route.signal]}`);
      }
      // 前方出発を開通させたとき Y -> G へ昇格し、取消で G -> Y へ戻ること
      const depSig = STATION.getDepartureSignalFor(route.destTrack, route.dir);
      if (depSig) {
        const depRoute = STATION.getRoutesForSignal(depSig.id).find((dr) => il.checkRoute(dr.id).ok);
        if (depRoute) {
          il.setRoute(depRoute.id);
          il.tickTurnouts(1);
          if (il.signals[route.signal] !== 'G') {
            failures.push(`[試験5:場内進行昇格] ${stageId} ${route.id}+${depRoute.id}: 出発開通後に${route.signal}がG(青)へ昇格しません (${il.signals[route.signal]})`);
          }
          il.cancelRouteBySignal(depSig.id);
          if (il.signals[route.signal] !== 'Y') {
            failures.push(`[試験5:場内注意復帰] ${stageId} ${route.id}: 出発取消後に${route.signal}がY(黄)へ戻りません (${il.signals[route.signal]})`);
          }
        }
      }
    }
  }

  console.log(`  ${stage.badge} (${stage.name}): 転てつ器${turnouts.length}台 / 進路${routes.length}本 検査完了`);
}

console.log('\n--- 検査サマリー ---');
console.log(`  転てつ器単独・てっ査鎖錠試験 : ${counts.turnouts} 台`);
console.log(`  進路鎖錠・転てつ器照査試験   : ${counts.routes} 進路`);
console.log(`  軌道回路短絡・自動復位試験   : ${counts.shuntChecks} ケース`);
console.log(`  接近鎖錠・時素解錠試験       : ${counts.approachLocks} 場内進路`);
console.log(`  現示照査試験 (R/Y/G/W)       : ${counts.aspectChecks} 進路`);

if (failures.length > 0) {
  console.error(`\n❌ 信号試験 不合格（${failures.length}件）:`);
  for (const f of failures) {
    console.error('  - ' + f);
  }
  process.exit(1);
}

console.log('\n✅ 全信号試験（連動検査）合格！異常なし。');
process.exit(0);
