import assert from 'node:assert/strict';
import { World } from '../engine/world.js';
import { simulateUnifiedScrimmage, simulateSplitScrimmage } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { personnelPosition } from '../engine/autonomous/formation-alignment.js';
import { exampleRunAssignments, withRunCoverage, exampleAssignments } from '../engine/autonomous/example-assignments.js';

function build(concept, shell, dir, side, seed) {
  const run = concept === 'inside_zone';
  const call = buildSampleCall({ family: run ? 'run' : 'pass', concept: run ? 'inside_zone' : 'assigned',
    direction: side, snap_type: run ? 'under_center' : 'shotgun',
    coverage: shell.startsWith('man') ? 'cover_1' : 'cover_3' });
  call.play_id = [concept, shell, dir, side, seed].join(':');
  call.seed = String(seed);
  call.situation = { ...call.situation, legal_placement_version: 'exact-legal-placement-v1',
    offense_direction: dir, yardline_100: dir === 1 ? 45 : 55 };
  call.research_playbook_version = 'playbook-lab-v1';
  call.player_evaluation_mode = 'shared_snapshot';
  call.assignments = run ? withRunCoverage(exampleRunAssignments(side), shell, side)
    : exampleAssignments(concept, shell, side);
  for (const [slot, id] of Object.entries(call.offense.lineup))
    call.player_profiles[id].personnel_position = personnelPosition(call.offense.formation, slot);
  call.output_mode = 'result_only';
  return call;
}
function execute(call, executor) {
  const audit = World.prototype.auditDecision;
  const observations = [];
  World.prototype.auditDecision = function(type, data) {
    observations.push({ type, t: this.t, ...data });
    audit?.call(this, type, data);
  };
  try {
    const before = JSON.stringify(call);
    const result = executor(call);
    assert.equal(JSON.stringify(call), before);
    assert.equal(result.status, 'complete', JSON.stringify(result.failure));
    assert.equal(result.diagnostics.reconciliation.ok, true);
    return { result, observations };
  } finally {
    if (audit === undefined) delete World.prototype.auditDecision;
    else World.prototype.auditDecision = audit;
  }
}
const counts = { split: 0, unified: 0, rpoGive: 0, rpoPass: 0, scores: 0, openField: 0 };
for (const concept of ['inside_zone', 'rpo', 'slant_flat'])
for (const shell of ['man', 'zone', 'man_blitz', 'zone_blitz'])
for (const dir of [1, -1])
for (const side of ['left', 'right']) {
  const call = build(concept, shell, dir, side, 7);
  for (const [kind, executor] of (concept === 'inside_zone'
    ? [['split', simulateSplitScrimmage], ['unified', simulateUnifiedScrimmage]]
    : [['unified', simulateUnifiedScrimmage]])) {
    const { result, observations } = execute(call, executor);
    const give = result.events.find(e => e.type === 'handoff');
    const rb = call.offense.lineup.RB;
    const reads = observations.filter(e => e.type === 'rb_read' && e.player_id === rb);
    const steering = observations.filter(e => e.type === 'rb_steering' && e.player_id === rb);
    const scores = observations.filter(e => e.type === 'rb_lane_scores' && e.player_id === rb);
    if (concept === 'inside_zone') assert.ok(give, 'designed handoff required');
    if (!give) {
      assert.equal(reads.length + steering.length + scores.length, 0, 'no run policy on pass branch');
      if (concept === 'rpo' && result.events.some(e => e.type === 'rpo_read' && e.choice === 'pass')) counts.rpoPass++;
      continue;
    }
    assert.equal(give.to, rb);
    assert.ok(reads.length && steering.length, 'handoff must execute the shared RB policy');
    assert.ok(reads[0].first_assigned_read, 'first read commits to authored aiming gap');
    assert.equal(reads[0].selected_gap, call.assignments.offense.RB.aiming_gap ?? 'play_side_a');
    assert.ok([...reads, ...steering, ...scores].every(e => e.t >= give.t - 1e-8));
    assert.ok(steering.every(e => Number.isFinite(e.observed_center_yards)
      && Math.abs(e.observed_center_yards - e.applied_lane) <= .55 + 1e-8));
    for (const e of scores) {
      assert.equal(e.candidates.length, 6);
      assert.equal(new Set(e.candidates.map(c => c.gap)).size, 6);
      assert.ok(e.candidates.every(c => Number.isFinite(c.score)));
      assert.ok(e.candidates.every((c, i) => i === 0 || c.score >= e.candidates[i-1].score));
    }
    counts[kind]++;
    counts.scores += scores.length;
    if (concept === 'rpo') counts.rpoGive++;
    if (result.events.some(e => e.type === 'runner_state' && e.state === 'open_field')) counts.openField++;
  }
}
assert.ok(counts.split && counts.unified && counts.rpoGive && counts.rpoPass && counts.scores && counts.openField,
  JSON.stringify(counts));
console.log('shared runner policy live dispatch:', JSON.stringify(counts));
