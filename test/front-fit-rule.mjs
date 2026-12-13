// The front gap-fit pursuit rule both executors share (frontFitPursues).
// 2026-12-12: a carrier who stands still or drifts behind the line threatens
// no gap, so an unblocked fit attacks him; a runner pressing toward another
// gap still leaves this fit on his landmark.
import assert from 'node:assert/strict';
import { frontFitPursues } from '../engine/autonomous/scrimmage-mechanics.js';

const fit = (forward, lateral, gap, forwardSpeedYds) => frontFitPursues({ forward, lateral, gap, forwardSpeedYds });
// Stationary carrier 3.1 yd deep, 1.6 yd from this fit's gap (the stalled
// Playable snap, setup 10011): attack.
assert.equal(fit(-3.1, 0.6, -1.0, 0), true);
// The same spot while pressing the line at 2 yd/s toward another gap: hold.
assert.equal(fit(-3.1, 0.6, -1.0, 2), false);
// A slow sideways drift (no forward speed): attack.
assert.equal(fit(-2, 3, -1.0, 0.1), true);
// Drifting backward: attack.
assert.equal(fit(-2, 3, -1.0, -1.5), true);
// Unchanged cases: past the line, or within 1.12 yd of the fit's own gap.
assert.equal(fit(0.5, 4, -1.0, 3), true);
assert.equal(fit(-1, -0.2, -1.0, 3), true);
// The threshold is the visible run cue's 0.35 yd/s.
assert.equal(fit(-2, 3, -1.0, 0.35), true);
assert.equal(fit(-2, 3, -1.0, 0.36), false);
console.log('front fit rule: stalled runners attacked, pressing runners leave other gaps held');
