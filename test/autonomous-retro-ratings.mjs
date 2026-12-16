// Matched-seed interaction fixtures. Authored ratings, no NFL calibration.
import assert from 'node:assert/strict';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { tackleFinishChance } from '../engine/autonomous/passing.js';
import { exampleAssignments } from '../engine/autonomous/example-assignments.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { World } from '../engine/world.js';
function run(attribute, value, seed) {
  const call = buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_3'});
  call.seed = String(seed);
  call.assignments = exampleAssignments('slant_flat','zone');
  const offensive = ['PBK','RBK','BTK','ELU','CAR','CTH'].includes(attribute);
  for (const [id, profile] of Object.entries(call.player_profiles)) {
    if ((id.startsWith('ne-')) !== offensive) continue;
    if (attribute === 'RBK') delete profile.ratings.PBK; // fallback path
    if (attribute === 'CAR') delete profile.ratings.CTH; // fallback path
    if (attribute === 'ELU') profile.ratings.BTK = 1;
    if (attribute === 'BTK') profile.ratings.ELU = 1;
    if (['BSH','PMV','FMV'].includes(attribute)) for (const n of ['BSH','PMV','FMV']) profile.ratings[n] = 1;
    profile.ratings[attribute] = value;
  }
  return simulateAutonomousPlay(call);
}
const events = (r, type) => r.events.filter((e) => e.type === type);
for (const name of ['PBK','RBK','BSH','PMV','FMV']) {
  const low = run(name, 5, 1), high = run(name, 95, 1);
  assert.notDeepEqual(events(low,'block_release'), events(high,'block_release'), `${name} changes actual block releases`);
}
for (const name of ['TAK','BTK','ELU']) {
  // Hold the physical contact and every other rating fixed. Successful tackle
  // events are selection-biased and may describe different later contacts.
  const low = tackleFinishChance({
    tak: name === 'TAK' ? 5 : 70,
    btk: name === 'BTK' ? 5 : name === 'ELU' ? 5 : 70,
    strength: 0, closing: 1.5,
  });
  const high = tackleFinishChance({
    tak: name === 'TAK' ? 95 : 70,
    btk: name === 'BTK' ? 95 : name === 'ELU' ? 95 : 70,
    strength: 0, closing: 1.5,
  });
  assert.ok(name === 'TAK' ? high > low : high < low, `${name} changes the same-contact tackle chance`);
}
for (const name of ['CTH','CAR']) {
  const low = events(run(name,5,8),'catch_contest')[0];
  const high = events(run(name,95,8),'catch_contest')[0];
  assert.ok(low && high && high.chance > low.chance, `${name} changes catch odds`);
}
// PUR no longer sets when a defender reacts: PRC and AWR do, since pursuit
// moved to delayed observations. It sets how far ahead of the carrier he aims.
// Both plays are the same play up to the first pursuit decision PUR changes.
function pursuit(value, seed) {
  const prior = World.prototype.auditDecision, log = [];
  World.prototype.auditDecision = function (type, d) {
    if (type === 'possession_pursuit' || type === 'local_pursuit_action') {
      const p = this.players.find((q) => q.id === d.player_id);
      log.push({ type, t: this.t, id: d.player_id, carrier: d.carrier_id ?? d.target_id, at: [p.p.x, p.p.y, p.v.x, p.v.y], vmax: p.vmax,
        delay: d.reaction_delay_s ?? null, seen: d.estimate ? { ...d.estimate.position, vx: d.estimate.velocity.x, vy: d.estimate.velocity.y } : null,
        seen_at: d.observed_at_s ?? null, target: { ...d.target_m } });
    }
    return prior?.call(this, type, d);
  };
  try { run('PUR', value, seed); } finally {
    if (prior === undefined) delete World.prototype.auditDecision; else World.prototype.auditDecision = prior;
  }
  return log;
}
const low = pursuit(5, 8), high = pursuit(95, 8);
assert.ok(low.length && high.length, 'the play has pursuit decisions');
const k = low.findIndex((d, i) => JSON.stringify(d) !== JSON.stringify(high[i]));
assert.ok(k >= 0, 'PUR changes a pursuit decision');
const { target: near, ...a } = low[k], { target: far, ...b } = high[k];
assert.deepEqual(a, b, 'same defender, moment, sight, delay and body: only the aim point differs');
if (a.seen) assert.ok((far.x - near.x) * a.seen.vx + (far.y - near.y) * a.seen.vy > 0, 'the better pursuer aims further ahead of the carrier');
else assert.fail('the first changed decision must carry the sighting it used');
console.log('matched-seed blocking, shedding, tackling, catch and pursuit rating effects passed');
