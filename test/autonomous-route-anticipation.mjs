import assert from 'node:assert/strict';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {simulatePassPlay} from '../engine/autonomous/passing.js';
import {exampleAssignments} from '../engine/autonomous/example-assignments.js';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {routeOffsets} from '../engine/routes.js';
import {World} from '../engine/world.js';
import {YD} from '../engine/constants.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';

// Route-aware receiver anticipation. The QB's aim must be computable from
// public inputs only: the called routes, the pre-snap alignment and his own
// delivered estimate of the target at the decision. This test recomputes the
// aim independently from those inputs. Outcomes are not checked.
function call(concept, seed) {
  const c = buildSampleCall({family: 'pass', concept: 'assigned', direction: 'right', snap_type: 'shotgun', coverage: 'cover_1'});
  c.seed = String(seed); c.output_mode = 'result_only'; c.player_evaluation_mode = 'shared_snapshot';
  c.assignments = exampleAssignments(concept, 'man', 'right');
  Object.assign(c.situation, {legal_placement_version: 'exact-legal-placement-v1', offense_direction: 1, yardline_100: 45, ball_lateral_yards: 160 / 6});
  c.offense.formation = 'singleback_11';
  for (const [slot, id] of Object.entries(c.offense.lineup)) c.player_profiles[id].personnel_position = personnelPosition(c.offense.formation, slot);
  c.research_playbook_version = 'playbook-lab-v1'; c.behavior_mode = 'retro';
  return c;
}

// Run one call. Record the pre-snap alignment (positions before the first
// step) and the QB's audit records.
function run(input) {
  const log = []; let alignment = null;
  const step = World.prototype.step;
  World.prototype.auditDecision = function (type, data) {
    if (['qb_launch', 'qb_receiver_input', 'qb_options'].includes(type)) log.push({type, t: this.t, data: structuredClone(data)});
  };
  World.prototype.step = function (...args) {
    alignment ??= Object.fromEntries(this.players.map((p) => [p.id, {...p.p}]));
    return step.apply(this, args);
  };
  try { return {result: simulateAutonomousPlay(input), log, alignment}; }
  finally { World.prototype.step = step; delete World.prototype.auditDecision; }
}

// Independent route lead: nearest called-route leg not against the seen
// motion, follow the route at the seen speed, stop at the last point.
function expectedAim(input, slot, start, estimate, seconds) {
  const dir = input.situation.offense_direction ?? 1, ballY = input.situation.ball_lateral_yards * YD;
  const l = (start.y - ballY) / YD / dir;
  const side = input.offense.call.direction === 'left' ? 1 : -1;
  const pts = [start, ...routeOffsets(input.assignments.offense[slot].route, l || side)
    .map(([df, dl]) => ({x: start.x + dir * df * YD, y: start.y + dir * dl * YD}))];
  const {position: pos, velocity: vel} = estimate, speed = Math.hypot(vel.x, vel.y);
  let seg = -1, near = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y;
    if (speed > 1 && vel.x * dx + vel.y * dy < 0) continue;
    const u = Math.min(1, Math.max(0, ((pos.x - a.x) * dx + (pos.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(a.x + dx * u - pos.x, a.y + dy * u - pos.y);
    if (d <= near + 1e-9) { near = d; seg = i; }
  }
  if (seg < 0) return null;
  let left = speed * seconds, from = pos;
  for (let i = seg + 1; i < pts.length; i++) {
    const to = pts[i], d = Math.hypot(to.x - from.x, to.y - from.y);
    if (d >= left) return d ? {x: from.x + (to.x - from.x) * left / d, y: from.y + (to.y - from.y) * left / d} : {...to};
    left -= d; from = to;
  }
  return from;
}

const seen = new Set();
for (const concept of ['rb_screen', 'slant_flat', 'smash', 'stick']) {
  const input = call(concept, 6000);
  const {result, log, alignment} = run(structuredClone(input));
  const L = log.find((x) => x.type === 'qb_launch');
  assert.ok(L, `${concept}: the QB threw`);
  const target = L.data.target_id;
  const slot = Object.entries(input.offense.lineup).find(([, id]) => id === target)[0];
  const est = log.find((x) => x.type === 'qb_receiver_input' && x.data.receiver_id === target && Math.abs(x.t - L.t) < 1e-9)?.data.estimate;
  assert.ok(est, `${concept}: delivered estimate of the target at the decision`);
  const expected = expectedAim(input, slot, alignment[target], est, L.data.flight_s);
  assert.ok(expected, `${concept}: a usable route leg`);
  const miss = Math.hypot(L.data.aim.x - expected.x, L.data.aim.y - expected.y);
  assert.ok(miss < 1e-9, `${concept}: aim follows the called route from the delivered estimate (off by ${miss} m)`);
  const chosen = log.filter((x) => x.type === 'qb_options' && x.t <= L.t + 1e-9).pop().data.candidates.find((c) => c.id === target);
  assert.equal(chosen.anticipation, 'called_route', `${concept}: anticipation basis recorded`);
  // The aim differs from where the target truly is when the QB decides: the
  // estimate is delayed, so live truth was not used.
  assert.notDeepEqual(est.position, L.data.target_position_m, `${concept}: estimate is not live truth`);
  // Same call, same result: deterministic replay.
  assert.deepEqual(simulateAutonomousPlay(structuredClone(input)).events, result.events, `${concept}: deterministic replay`);
  seen.add(result.diagnostics.scrimmage_kernel);
  console.log('ROUTE_ANTICIPATION ' + JSON.stringify({concept, kernel: result.diagnostics.scrimmage_kernel, target, route: input.assignments.offense[slot].route,
    aim_vs_straight_yd: Math.hypot(L.data.aim.x - (est.position.x + est.velocity.x * L.data.flight_s), L.data.aim.y - (est.position.y + est.velocity.y * L.data.flight_s)) / YD}));
}
assert.ok(seen.size === 2, 'both pass paths exercised: ' + [...seen]);

// Without assignments there is no called route: the straight-line lead stays.
{
  const log = [];
  World.prototype.auditDecision = function (type, data) { if (type === 'qb_options') log.push(structuredClone(data)); };
  try { simulatePassPlay({seed: 'no-call', resultOnly: true}); } finally { delete World.prototype.auditDecision; }
  const bases = new Set(log.flatMap((x) => x.candidates.map((c) => c.anticipation)));
  assert.ok(!bases.has('called_route'), 'no called route without assignments');
}
console.log('route anticipation ok');
