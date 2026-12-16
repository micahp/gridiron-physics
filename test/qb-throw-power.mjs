// Arm capacity (THP) limits the real release speed of the ball, on both
// executors. It is a physical limit, not a completion modifier. The 18 to
// 27 m/s scale is an authored placeholder, not a calibrated one.
import assert from 'node:assert/strict';
import { YD } from '../engine/constants.js';
import { throwSpeedLimit, planRatedPass, ratedRelease, launchSpeed, positionAt } from '../engine/autonomous/qb-throw-power.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const from = { x: 0, y: 0, z: 1.45 };
const plan = (yards, rating) => planRatedPass({ from, predict: () => ({ x: yards * YD, y: 0 }), rating });
const weak = plan(15, 30), strong = plan(15, 95);
assert.ok(throwSpeedLimit(95) > throwSpeedLimit(30));
assert.ok(strong.flight < weak.flight && strong.speed > weak.speed, 'a stronger arm reaches 15 yards sooner');
assert.ok(plan(40, 95), 'a strong arm reaches 40 yards');
assert.equal(plan(80, 1), null, 'an unreachable window stays unreachable');
assert.ok(Math.abs(launchSpeed(strong.launch) - strong.speed) < 1e-9);
assert.ok(Math.hypot(positionAt(from, strong.launch, strong.flight).x - strong.aim.x) < 0.05);
const short = ratedRelease(from, { x: 30 * YD, y: 0, z: 1.5 }, 0.5, 30);
assert.ok(short.limited && short.speed <= short.limit + 1e-8 && short.arrival.x < 30 * YD, 'the ball falls short, the result is not edited');

const kernels = new Set(), mean = { 30: [], 95: [] };
for (const front of ['nickel_over', 'base_43_over']) for (const concept of ['slant_flat', 'curls']) for (const direction of [1, -1]) for (const seed of ['1', '2', '3']) {
  const base = buildViewerCall({ concept, shell: 'man', side: 'right', direction, seed, front });
  const control = simulateAutonomousPlay(base).events.find((e) => e.type === 'throw');
  assert.ok(!control || !('throw_power_rating' in control), 'no declared rating, no arm model');
  for (const rating of [30, 95]) {
    const call = structuredClone(base);
    call.player_profiles['O.QB'].ratings.THP = rating;
    const record = simulateAutonomousPlay(call);
    assert.equal(record.status, 'complete', `${front} ${concept} ${direction} ${seed} THP ${rating}`);
    kernels.add(record.diagnostics.scrimmage_kernel);
    for (const e of record.events.filter((x) => ['throw', 'throw_away'].includes(x.type))) {
      assert.equal(e.throw_power_rating, rating);
      assert.ok(e.release_speed_mps > 0 && e.release_speed_mps <= throwSpeedLimit(rating) + 1e-8);
      if (e.type === 'throw') mean[rating].push(e.release_speed_mps);
    }
  }
}
assert.deepEqual([...kernels].sort(), ['split-compatibility', 'unified-local-possession-v1']);
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
assert.ok(avg(mean[95]) > avg(mean[30]), 'live releases follow the rating');
const wrong = buildViewerCall({ concept: 'slant_flat', seed: '1' });
wrong.player_profiles['O.WR3'].ratings.THP = 90;
assert.throws(() => simulateAutonomousPlay(wrong), /THP is supported only/);
console.log('QB_THROW_POWER ' + JSON.stringify({ weak_mps: avg(mean[30]), strong_mps: avg(mean[95]), flight_15yd_s: [weak.flight, strong.flight] }));
