// A caught ball starts at its real contact point and is drawn in. It must not
// jump to the body in one tick. The catch decision and its event do not move.
import assert from 'node:assert/strict';
import { CATCH_RETRACTION_MPS } from '../engine/world.js';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

let catches = 0, worst = 0, settled = 0;
for (const concept of ['slant_flat', 'curls', 'play_action', 'rpo']) for (const direction of [1, -1]) for (let seed = 1; seed <= 6; seed++) {
  const label = `${concept} ${direction} ${seed}`;
  let prev = null, start = null, holder = null;
  const snap = startUnifiedSnap(buildViewerCall({ concept, shell: seed % 2 ? 'man' : 'zone', side: 'right', direction, seed: String(seed), front: 'nickel_over' }), {
    drive() {}, before(W) {
      const b = W.ball;
      if (prev?.state === 'air' && b.state === 'held') { start = W.t; holder = b.holder; catches++; }
      if (start != null && b.state === 'held' && b.holder === holder && W.t - start < 0.5) {
        // Relative to the catcher, less the flight of the tick that made contact.
        const step = Math.hypot(b.x - prev.x, b.y - prev.y, b.z - prev.z), dt = W.t - prev.t;
        const speed = prev.state === 'air' ? prev.speed : Math.hypot(holder.v.x, holder.v.y) + holder.r * 12;
        assert.ok(step <= (CATCH_RETRACTION_MPS + speed + 2) * dt + 0.06, `${label}: ball moved ${step.toFixed(2)} m in one tick`);
        worst = Math.max(worst, step);
        if (W.t - start > 0.45 && !b.catchAcquisition) { settled++; start = null; }
      }
      prev = { x: b.x, y: b.y, z: b.z, t: W.t, state: b.state, speed: Math.hypot(b.vx, b.vy, b.vz) };
    } });
  while (snap.step());
  assert.equal(snap.record().status, 'complete', label);
}
assert.ok(catches >= 8, 'live catches exercised');
assert.ok(settled > 0, 'the ball reaches the carry position');
assert.ok(worst < 0.4, `largest step ${worst}`);
console.log('CATCH_CONTINUITY ' + JSON.stringify({ catches, settled, worst_step_m: worst }));
