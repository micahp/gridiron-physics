import assert from 'node:assert/strict';
import { World } from '../engine/world.js';
import { exampleAssignments, exampleRunAssignments } from '../engine/autonomous/example-assignments.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';

const call = buildSampleCall({ family: 'pass', concept: 'assigned', snap_type: 'shotgun', coverage: 'cover_3' });
call.assignments = exampleAssignments('slant_flat', 'zone');
call.player_evaluation_mode = 'shared_snapshot';
const interceptionCall = buildSampleCall({ family: 'pass', concept: 'assigned', snap_type: 'shotgun', coverage: 'cover_1' });
interceptionCall.assignments = exampleAssignments('four_verticals', 'man');
interceptionCall.player_evaluation_mode = 'shared_snapshot';
for (const [id, profile] of Object.entries(interceptionCall.player_profiles)) {
  if (id.startsWith('chi-')) {
    profile.ratings.CTH = 99;
    profile.ratings.PRC = 99;
    profile.ratings.SPD = 99;
  } else {
    profile.ratings.CTH = 1;
  }
}
const fumbleCall = buildSampleCall({ family: 'run', direction: 'right', front: 'nickel_over' });
fumbleCall.situation.yardline_100 = 40;
fumbleCall.assignments = exampleRunAssignments('right');
fumbleCall.player_evaluation_mode = 'shared_snapshot';
fumbleCall.player_profiles['ne-rb'].ratings.CAR = 1;
for (const id of Object.values(fumbleCall.defense.lineup)) {
  Object.assign(fumbleCall.player_profiles[id].ratings, { TAK: 99, STR: 99, PRC: 99 });
}

const EPS = 1e-8;
function execute(input, seed) {
  const prior = World.prototype.auditDecision;
  const observations = [];
  World.prototype.auditDecision = function(type, data) {
    if (type === 'role_observation') observations.push({ ...data, t: this.t });
    prior?.call(this, type, data);
  };
  try {
    const result = simulateAutonomousPlay({ ...structuredClone(input), seed: String(seed) });
    assert.equal(result.status, 'complete');
    assert.equal(result.diagnostics.reconciliation.ok, true);
    assert.deepEqual(result.diagnostics.outcome_inputs, []);
    return { result, observations };
  } finally {
    if (prior === undefined) delete World.prototype.auditDecision;
    else World.prototype.auditDecision = prior;
  }
}

// Positive witnesses found in CI 46165530653 at 49e1cf21; preserve originals.
// Catch seed 3 and interception seed 7 re-pinned after the QB read timing change
// (ae6c8d4); the old seeds 33 and 170 no longer produce these events.
// Interception seed 70 re-pinned from 7 after the center's hand exchange moved
// snap timing.
// The interception negative control is seed 84 after the full-flight throw lead;
// seed 83 now has an interception.
// The catch negative control is seed 10 after the route-aware lead; seed 0
// now has a catch.
const cases = [
  { input: call, original: 10, seed: 3, acquisition: 'catch', side: 'offense',
    support: 'escort the carrier', pursue: 'pursue the carrier',
    search: ['locate teammate carrier', 'locate the carrier', 'shed the block'],
    supportChannel: 'support:', pursueChannel: 'carrier:' },
  { input: interceptionCall, original: 84, seed: 70, acquisition: 'interception', side: 'defense',
    support: 'escort the carrier', pursue: 'pursue the returner',
    search: ['locate teammate carrier', 'locate the carrier', 'shed the block'],
    supportChannel: 'support:', pursueChannel: 'carrier:' },
  { input: fumbleCall, original: 19, seed: 34, acquisition: 'fumble_recovery', side: 'defense',
    support: 'escort the fumble return', pursue: 'pursue the fumble returner',
    search: ['locate recovered carrier', 'shed return block'],
    supportChannel: 'recovered-carrier:', pursueChannel: 'recovered-carrier:' },
];
for (const spec of cases) {
  const original = execute(spec.input, spec.original).result;
  assert.ok(!original.events.some(e => e.type === spec.acquisition),
    `${spec.acquisition}: original negative control changed; investigate`);
  const { result, observations } = execute(spec.input, spec.seed);
  const acquisition = result.events.find(e => e.type === spec.acquisition);
  assert.ok(acquisition, `${spec.acquisition}: pinned positive witness`);
  // Seed 34 is a defensive-recovery witness (48 until the 2026-12-13 zone blocking repair moved the draws, then 52 until the center's hand exchange moved snap timing). Seed 39 recovers on offense, so the
  // defense-side checks below apply only to this witness.
  if (spec.acquisition === 'fumble_recovery') assert.equal(acquisition.team, 'D', 'pinned witness: the defense recovers');
  const carrier = acquisition.recoverer_id ?? acquisition.player_id;
  const teammates = new Set(Object.values(spec.input[spec.side].lineup));
  const opponents = new Set(Object.values(spec.input[spec.side === 'offense' ? 'defense' : 'offense'].lineup));
  assert.ok(teammates.has(carrier));
  teammates.delete(carrier);
  const decisions = result.events.filter(e => e.type === 'decision' && e.t >= acquisition.t - EPS);
  const immediate = decisions.filter(e => Math.abs(e.t - acquisition.t) < EPS);
  const expected = new Set([...teammates, ...opponents]);
  const searching = new Set(immediate.filter(e => spec.search.includes(e.assignment)).map(e => e.player_id));
  assert.deepEqual(searching, expected, 'all 21 other players enter search or resolve existing local contact');
  assert.ok(!immediate.some(e => [spec.support, spec.pursue].includes(e.assignment)),
    'new acquisition cannot grant instant remote knowledge');
  assert.ok(!decisions.some(e => /^run .* route$/.test(e.assignment)), 'old routes stop at possession');
  for (const [assignment, channel, allowed] of [
    [spec.support, spec.supportChannel, teammates], [spec.pursue, spec.pursueChannel, opponents],
  ]) {
    const steering = decisions.filter(e => e.assignment === assignment);
    assert.ok(steering.length > 0, `positive ${assignment} witness required`);
    for (const e of steering) {
      assert.ok(allowed.has(e.player_id), `incorrect team for ${assignment}`);
      assert.ok(observations.some(o => o.player_id === e.player_id && o.target_id === carrier
        && o.channel.startsWith(channel) && o.estimate && Math.abs(o.t - e.t) < EPS
        && o.estimate.observedAt >= acquisition.t - EPS
        && o.estimate.observedAt + o.reaction_delay_s <= e.t + EPS),
      `${assignment}: actual delivered post-acquisition observation required for ${e.player_id}`);
    }
  }
}
console.log('catch, interception and fumble transitions preserve negative controls and delivered observations');
