import assert from 'node:assert/strict';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {exampleAssignments} from '../engine/autonomous/example-assignments.js';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {ObservationMemory} from '../engine/autonomous/perception.js';
import {World} from '../engine/world.js';
import {YD} from '../engine/constants.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';

// Throwing-lane risk (audit blocker G2). Separation and lane obstruction are
// different: the defender nearest the receiver also counts in the lane when he
// stands on the throwing line. The lane is recomputed here from the QB's own
// delivered estimates at each decision tick. Outcomes are not checked.
function call(concept, seed, coverage = 'man') {
  const c = buildSampleCall({family: 'pass', concept: 'assigned', direction: 'right', snap_type: 'shotgun', coverage: coverage === 'man' ? 'cover_1' : 'cover_3'});
  c.seed = String(seed); c.output_mode = 'result_only'; c.player_evaluation_mode = 'shared_snapshot';
  c.assignments = exampleAssignments(concept, coverage, 'right');
  Object.assign(c.situation, {legal_placement_version: 'exact-legal-placement-v1', offense_direction: 1, yardline_100: 45, ball_lateral_yards: 160 / 6});
  c.offense.formation = 'singleback_11';
  for (const [slot, id] of Object.entries(c.offense.lineup)) c.player_profiles[id].personnel_position = personnelPosition(c.offense.formation, slot);
  c.research_playbook_version = 'playbook-lab-v1'; c.behavior_mode = 'retro';
  return c;
}

// Per QB decision tick: his position, his delivered estimates of every
// defender and receiver, the options he scored, and true defender positions
// (evaluation only).
function run(input) {
  const qbId = input.offense.lineup.QB, defense = new Set(Object.values(input.defense.lineup));
  const ticks = [], latest = new Map(), receivers = new Map();
  const capture = ObservationMemory.prototype.capture, estimate = ObservationMemory.prototype.estimate;
  ObservationMemory.prototype.capture = function (observer, ...rest) { this.owner ??= observer?.id; return capture.call(this, observer, ...rest); };
  ObservationMemory.prototype.estimate = function (id, now) {
    const out = estimate.call(this, id, now);
    if (this.owner === qbId) latest.set(id, {now, estimate: out ? structuredClone(out) : null});
    return out;
  };
  World.prototype.auditDecision = function (type, data) {
    if (type === 'qb_receiver_input') receivers.set(data.receiver_id, data.estimate ? structuredClone(data.estimate) : null);
    if (type !== 'qb_options') return;
    const qb = this.players.find((p) => p.id === qbId);
    const seen = [...latest].filter(([id, e]) => defense.has(id) && Math.abs(e.now - this.t) < 1e-9).map(([id, e]) => ({id, estimate: e.estimate}));
    ticks.push({t: this.t, qb: {...qb.p}, defenders: seen, receivers: new Map(receivers), candidates: structuredClone(data.candidates),
      truth: new Map(this.players.filter((p) => defense.has(p.id)).map((p) => [p.id, {...p.p}]))});
  };
  try { return {result: simulateAutonomousPlay(input), ticks}; }
  finally { ObservationMemory.prototype.capture = capture; ObservationMemory.prototype.estimate = estimate; delete World.prototype.auditDecision; }
}

// Independent lane: each seen defender between the QB and the aim adds
// (1 - perp/radius) * confidence. skipNearest gives the original rule.
function lane(tick, cand, skipNearest = false) {
  const rec = tick.receivers.get(cand.id), qb = tick.qb;
  const seen = tick.defenders.filter((d) => d.estimate && !d.estimate.down && d.estimate.confidence > 0.08)
    .map((d) => ({...d, distance: Math.hypot(d.estimate.position.x - rec.position.x, d.estimate.position.y - rec.position.y)}))
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
  const ux = cand.aim.x - qb.x, uy = cand.aim.y - qb.y, len = Math.hypot(ux, uy) || 1;
  const terms = seen.map((d) => {
    const rx = d.estimate.position.x - qb.x, ry = d.estimate.position.y - qb.y;
    const along = (rx * ux + ry * uy) / len, perp = Math.abs(rx * uy - ry * ux) / len;
    const radius = YD + d.estimate.uncertaintyMeters + rec.uncertaintyMeters;
    return {id: d.id, along, perp, len, term: along > 0.4 && along < len && perp < radius ? (1 - perp / radius) * d.estimate.confidence : 0};
  });
  const total = terms.reduce((s, x, i) => s + (skipNearest && i === 0 ? 0 : x.term), seen.length ? 0 : 0.45);
  return {total, nearest: terms[0] ?? null, nearestEstimate: seen[0]?.estimate ?? null};
}

const witness = {};
// Screen 6000 and flood 6001 are the G2 witnesses (split path); slant_flat is
// admitted to the unified path. Zone seed 6000 has an obstructing nearest defender.
for (const [concept, seed, coverage] of [['rb_screen', 6000, 'man'], ['flood', 6001, 'man'], ['slant_flat', 6000, 'man'], ['slant_flat', 6000, 'zone']]) {
  const input = call(concept, seed, coverage);
  const {result, ticks} = run(structuredClone(input));
  const kernel = result.diagnostics.scrimmage_kernel === 'unified-local-possession-v1' ? 'unified' : 'split';
  assert.ok(ticks.length > 0, `${concept} ${seed}: QB decision ticks`);
  for (const tick of ticks) for (const cand of tick.candidates) {
    const got = lane(tick, cand);
    assert.ok(Math.abs(got.total - cand.lane) < 1e-9, `${concept} ${seed} t=${tick.t}: lane ${cand.lane} from delivered estimates ${got.total}`);
    if (!got.nearest) continue;
    const kind = got.nearest.term > 0 ? 'nearest_obstructs' : 'nearest_outside_lane';
    if (witness[kernel + ':' + kind]) continue;
    const truth = tick.truth.get(got.nearest.id);
    witness[kernel + ':' + kind] = {concept, seed, coverage, kernel, t: tick.t, receiver: cand.id, nearest: got.nearest.id, lane: cand.lane,
      original_rule_lane: lane(tick, cand, true).total, nearest_term: got.nearest.term,
      delivered: {position_m: got.nearestEstimate.position, observed_at: got.nearestEstimate.observedAt, age_s: got.nearestEstimate.ageSeconds,
        confidence: got.nearestEstimate.confidence, uncertainty_m: got.nearestEstimate.uncertaintyMeters, along_m: got.nearest.along, perp_m: got.nearest.perp, line_m: got.nearest.len},
      truth_for_evaluation: {position_m: truth, estimate_error_m: Math.hypot(truth.x - got.nearestEstimate.position.x, truth.y - got.nearestEstimate.position.y)}};
  }
  assert.deepEqual(simulateAutonomousPlay(structuredClone(input)).events, result.events, `${concept} ${seed}: deterministic replay`);
}
for (const k of ['split:nearest_obstructs', 'split:nearest_outside_lane', 'unified:nearest_obstructs', 'unified:nearest_outside_lane']) {
  assert.ok(witness[k], `witness ${k}`);
  const w = witness[k];
  if (k.endsWith('obstructs')) assert.ok(w.lane > w.original_rule_lane && w.nearest_term > 0, `${k}: the obstructing nearest defender adds lane risk`);
  else assert.ok(Math.abs(w.lane - w.original_rule_lane) < 1e-12 && w.nearest_term === 0, `${k}: a nearest defender off the lane adds nothing`);
  console.log('LANE_RISK ' + JSON.stringify({witness: k, ...w}));
}
console.log('lane risk ok');
