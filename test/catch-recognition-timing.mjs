// Regression: nobody knows a catch too early. An earlier version counted a
// look at the ball still in flight beside the runner as a look at his hands,
// so a tackle and the quarterback knew a pitch 0.24 s too soon, after one look.
// A player needs two of his own looks at the ball, both taken after the catch.
// The true time of the catch is used by this test only.
import assert from 'node:assert/strict';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const n = { pitch: 0, pass: 0 }, players = new Set(), early = [];
for (const concept of ['pitch', 'slant_flat', 'curls', 'play_action']) for (const side of ['left', 'right']) for (const direction of [1, -1]) for (const seed of [301, 302, 306, 307]) {
  let W = null; const views = [];
  const snap = startUnifiedSnap(buildViewerCall({ concept, shell: seed % 2 ? 'man' : 'zone', side, direction, seed: String(seed), front: 'nickel_over' }), {
    drive() {}, before(w) {
      if (W) return;
      W = w; const audit = w.auditDecision;
      w.auditDecision = (type, d) => { if (d?.source === 'delivered_visual_geometry' && d.kind) views.push({ ...d, t: w.t }); audit?.call(w, type, d); };
    } });
  while (snap.step());
  const caught = snap.record().events.find((e) => ['catch', 'interception', 'pitch_acquisition'].includes(e.type));
  if (!caught) continue;
  const time = caught.t ?? caught.time, done = new Set(), looks = new Map();
  for (const v of views) {
    if (done.has(v.player_id) || v.player_id === caught.player_id || v.observed_at_s == null || v.observed_at_s < time - 1e-6) continue;
    if (!looks.has(v.player_id)) looks.set(v.player_id, new Set());
    looks.get(v.player_id).add(v.observed_at_s);
    if (v.kind !== 'carrier' || v.carrier_id !== caught.player_id) continue;
    done.add(v.player_id); players.add(v.player_id); n[concept === 'pitch' ? 'pitch' : 'pass']++;
    if (looks.get(v.player_id).size < 2) early.push(`${concept} ${side} ${direction} ${seed}: ${v.player_id} knew ${(v.t - time).toFixed(2)} s after the catch, from one look`);
  }
}
assert.deepEqual(early, [], `${early.length} players knew a catch from one look`);
assert.ok(n.pitch > 50 && n.pass > 50, 'both kinds of catch exercised ' + JSON.stringify(n));
// The players of the original fault are in the sample.
for (const id of ['O.QB', 'D.RDT', 'D.LDT']) assert.ok(players.has(id), id);
console.log('CATCH_RECOGNITION_TIMING ' + JSON.stringify(n));
