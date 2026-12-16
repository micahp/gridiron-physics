// PUR must reach the pursuit angle of the live engine. Matched plays: same
// call, same seed, only the defenders' PUR differs. The two plays are the same
// play until the first pursuit decision that PUR changes, so that decision
// shows the rating and nothing else. No check looks at yards or scores.
import assert from 'node:assert/strict';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { pursuitLead } from '../engine/autonomous/perception.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

assert.equal(pursuitLead(undefined), 1, 'no rating keeps the full lead');
for (let r = 1; r <= 99; r++) assert.ok(pursuitLead(r) >= pursuitLead(r - 1) && pursuitLead(r) <= 1);
assert.ok(pursuitLead(5) < pursuitLead(50) && pursuitLead(50) < pursuitLead(95));

function play(options, rating, value) {
  const call = buildViewerCall(options), log = [];
  for (const id of Object.values(call.defense.lineup)) call.player_profiles[id].ratings[rating] = value;
  let world = null;
  const moved = new Map(); // tick -> every player's true velocity then
  const snap = startUnifiedSnap(call, { drive() {}, before(W) {
    moved.set(Math.round(W.t * 1000), new Map(W.players.map((p) => [p.id, { ...p.v }])));
    if (world) return;
    world = W;
    const prior = W.auditDecision;
    W.auditDecision = (type, d) => {
      if (['run_pursuit_geometry', 'local_pursuit_action'].includes(type)) {
        const p = W.players.find((q) => q.id === d.player_id);
        // The runner as this defender saw him, not as he moves now.
        const runner = moved.get(Math.round((d.observed_at_s ?? -1) * 1000))?.get(d.target_id) ?? null;
        log.push({ type, t: W.t, id: d.player_id, seen_at: d.observed_at_s ?? null, target: { ...(d.target_m ?? d.target) },
          lead: d.lead_seconds ?? null, speed: d.desired_velocity_mps ? Math.hypot(d.desired_velocity_mps.x, d.desired_velocity_mps.y) : null,
          vmax: p.vmax, at: [p.p.x, p.p.y, p.v.x, p.v.y], runner });
      }
      prior?.call(W, type, d);
    };
  } });
  while (snap.step());
  assert.equal(snap.record().status, 'complete');
  return log;
}

const seen = { run_support: 0, open_field: 0 };
for (const [concept, shell, side, direction, seed] of [
  ['inside_zone', 'zone', 'right', 1, 1], ['inside_zone', 'zone', 'left', -1, 2], ['pitch', 'man', 'right', -1, 3],
  ['jet_sweep', 'zone', 'left', 1, 4], ['slant_flat', 'zone', 'right', 1, 1], ['slant_flat', 'man', 'left', -1, 2],
  ['play_action', 'zone', 'right', -1, 3], ['play_action', 'man', 'left', 1, 4],
]) {
  const options = { concept, shell, side, direction, seed: String(seed), front: 'nickel_over' }, label = Object.values(options).join(' ');
  const low = play(options, 'PUR', 5), high = play(options, 'PUR', 95);
  const i = low.findIndex((a, k) => JSON.stringify(a) !== JSON.stringify(high[k]));
  if (i < 0) continue;
  const a = low[i], b = high[i];
  // Same defender, same moment, same sight, same body: only the aim differs.
  for (const key of ['type', 't', 'id', 'seen_at', 'vmax', 'at']) assert.deepEqual(a[key], b[key], `${label}: PUR changed ${key} before the aim`);
  if (a.type === 'run_pursuit_geometry') {
    assert.ok(Math.abs(a.lead / b.lead - pursuitLead(5) / pursuitLead(95)) < 1e-6, `${label}: lead ${a.lead} ${b.lead}`);
    seen.run_support++;
  } else {
    // Both obey the one steering rule: full pursuit speed, less only when the
    // aim point is close (under about 2 m). PUR gives no speed of its own.
    for (const d of [a, b]) assert.ok(Math.abs(d.speed - Math.min(d.vmax * .98,
      Math.sqrt(40 * Math.hypot(d.target.x - d.at[0], d.target.y - d.at[1])))) < 1e-6, `${label}: PUR changed the speed rule`);
    assert.ok(a.runner, `${label}: the sighting has no recorded tick`);
    const ahead = (b.target.x - a.target.x) * a.runner.x + (b.target.y - a.target.y) * a.runner.y;
    assert.ok(ahead > 0, `${label}: the better pursuer must aim further ahead of the runner`);
    seen.open_field++;
  }
}
assert.ok(seen.run_support >= 1, 'PUR no longer reaches run support pursuit');
assert.ok(seen.open_field >= 1, 'PUR no longer reaches open field pursuit');
console.log('PURSUIT_RATING_WITNESS ' + JSON.stringify(seen));
