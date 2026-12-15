// A player learns that a ball was caught only from his own delayed looks.
// Unit cases give him each kind of ball; live cases compare what he believes
// with what was true when he looked. Truth is used by the test only.
import assert from 'node:assert/strict';
import { observeAcquisition } from '../engine/autonomous/possession-recognition.js';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const G = 9.81, STEP = 0.1;
const ball = (t, x, z, vx, vz) => ({ observedAt: t, position: { x, y: 0 }, velocity: { x: vx, y: 0 }, z, vz });
const body = (id, t, x, vx = 0) => ({ id, raw: { observedAt: t, position: { x, y: 0 }, velocity: { x: vx, y: 0 }, down: false } });
function watch(looks, bodies) {
  let seen = null; const hands = [];
  for (const b of looks) { seen = observeAcquisition({ rawBall: b, candidates: bodies(b.observedAt), prior: seen }); hands.push(seen.inHands); }
  return hands;
}
const catcher = (t) => [body('R', t, 1.5)];
const flight = [ball(0, -1.4, 1.9, 14, -2), ball(STEP, 0, 1.7, 14, -3)];
const free = (from, n) => Array.from({ length: n }, (_, i) => { const s = (i + 1) * STEP; return ball(from.observedAt + s, from.position.x + from.velocity.x * s, from.z + from.vz * s - G * s * s / 2, from.velocity.x, from.vz - G * s); });

// Caught: drawn in, then settled. Known at the second look at his hands.
const drawn = [ball(2 * STEP, 1.1, 1.5, 3, -3), ball(3 * STEP, 1.4, 1.2, 1, -2), ball(4 * STEP, 1.5, 1.05, 0, 0)];
assert.deepEqual(watch([...flight, ...drawn], catcher), [null, null, null, 'R', 'R']);
// One look is never enough.
assert.equal(watch([...flight, drawn[0]], catcher).at(-1), null);
// A look at a free ball beside him comes before the catch and does not count.
// One settled look after it is only one look at his hands. The ordinary
// carried-ball rule then needs its own second look.
const lob = [ball(0, 0.2, 2.2, 6, 0), ball(STEP, 0.8, 2.15, 6, -G * STEP)];
const held = [ball(2 * STEP, 1.5, 1.05, 0, 0), ball(3 * STEP, 1.5, 1.05, 0, 0)];
assert.ok(watch([...lob, ...held], catcher).every((h) => h === null), 'one look after free flight');
// The same two looks count when the first already shows the ball in his hands
// and he saw no flight before it (the goal-line blocker).
assert.equal(watch([ball(0, 1.4, 1.9, 1, -5), ball(0.2, 1.5, 1.05, 0, 0)], catcher).at(-1), 'R');
// Deflected, dropped and bobbled balls fall freely after the touch.
for (const [name, touch] of [['deflection', ball(2 * STEP, 1.2, 1.6, 4, 1)], ['drop', ball(2 * STEP, 1.4, 1.5, 0.5, -0.5)], ['bobble', ball(2 * STEP, 1.5, 1.4, 0, 2.5)]])
  assert.ok(watch([...flight, touch, ...free(touch, 4)], catcher).every((h) => h === null), name);
// A pass that flies past a body is not caught by him.
assert.ok(watch([...flight, ...free(flight[1], 4)], catcher).every((h) => h === null), 'fly by');
// Two bodies equally close: whose hands these are is not known.
assert.ok(watch([...flight, ...drawn], (t) => [body('R', t, 1.5), body('D', t, 1.55)]).every((h) => h === null), 'contested');
// The catcher is hidden: a stale look at his body proves nothing.
assert.ok(watch([...flight, ...drawn], () => [body('R', 0, 1.5)]).every((h) => h === null), 'obstructed');
// Looks too far apart do not join into one catch.
assert.equal(watch([flight[1], ball(0.6, 1.4, 1.2, 1, -2)], catcher).at(-1), null);
// After he has seen it settled, a ball that leaves the hands is not a catch.
assert.equal(watch([...flight, ...drawn, ball(5 * STEP, 1.5, 1.1, 0, 0), ball(6 * STEP, 1.7, 1.3, 2, 2)], catcher).at(-1), null);

const n = { plays: 0, catches: 0, interceptions: 0, incomplete: 0, touched: 0, fumbles: 0, seen_in_hands: 0, unseen_catcher: 0, pursuits: 0 };
const latency = [];
for (const concept of ['slant_flat', 'curls', 'stick', 'dagger', 'play_action']) for (const direction of [1, -1]) for (let seed = 201; seed <= 208; seed++) {
  const label = `${concept} ${direction} ${seed}`;
  let W = null; const truth = [], beliefs = [];
  const snap = startUnifiedSnap(buildViewerCall({ concept, shell: seed % 2 ? 'man' : 'zone', side: seed % 3 ? 'right' : 'left', direction, seed: String(seed), front: 'nickel_over' }), {
    drive() {}, before(w) {
      truth.push([w.t, w.ball.state === 'held' ? w.ball.holder?.id : null]);
      if (W) return;
      W = w; const audit = w.auditDecision;
      w.auditDecision = (type, d) => { if (d?.source === 'delivered_visual_geometry') beliefs.push({ ...d, t: w.t }); audit?.call(w, type, d); };
    } });
  while (snap.step());
  const record = snap.record(), at = (e) => e.t ?? e.time;
  assert.equal(record.status, 'complete', label);
  const has = (re) => record.events.some((e) => re.test(e.type));
  n.plays++; n.incomplete += has(/^incomplete$/); n.touched += has(/^pass_deflected$|^pass_body_tip$/);
  n.fumbles += has(/^fumble$/); n.interceptions += has(/^interception$/);
  for (const b of beliefs.filter((x) => x.evidence === 'acquisition')) {
    const held = truth.filter(([t]) => Math.abs(t - b.observed_at_s) < 0.03).map(([, id]) => id);
    assert.ok(held.includes(b.carrier_id), `${label}: ${b.player_id} saw a catch by ${b.carrier_id} that was not there`);
    assert.ok(b.t > b.observed_at_s + 0.05, `${label}: ${b.player_id} knew before his reaction delay`);
    n.seen_in_hands++;
  }
  const caught = record.events.find((e) => ['catch', 'interception'].includes(e.type));
  if (!caught) continue;
  n.catches += caught.type === 'catch';
  const knew = new Map();
  for (const b of beliefs) if (b.carrier_id === caught.player_id && b.t >= at(caught) && !knew.has(b.player_id)) knew.set(b.player_id, b.t - at(caught));
  for (const seconds of knew.values()) { assert.ok(seconds >= 0.1, `${label}: knew the catch after ${seconds.toFixed(3)} s`); latency.push(seconds); }
  // Pursuit follows what a player saw. It never starts before he knows.
  for (const e of record.events.filter((x) => x.type === 'decision' && x.assignment === 'pursue recognized carrier' && at(x) > at(caught))) {
    assert.ok(beliefs.some((b) => b.player_id === e.player_id && b.kind === 'carrier' && b.t <= at(e) + 1e-6), `${label}: ${e.player_id} pursued without seeing a carrier`);
    n.pursuits++;
  }
  // Nobody is told: some players never see the catcher.
  n.unseen_catcher += 21 - knew.size;
}
for (const k of ['catches', 'incomplete', 'touched', 'fumbles', 'seen_in_hands', 'unseen_catcher', 'pursuits']) assert.ok(n[k] > 0, `no live ${k}`);
latency.sort((a, b) => a - b);
console.log('CATCH_RECOGNITION ' + JSON.stringify({ ...n, median_latency_s: +latency[latency.length >> 1].toFixed(3), first_s: +latency[0].toFixed(3) }));
