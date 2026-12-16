// The Playable session must run the same approved engine configuration as
// Autonomous: same executor, same QB release mode, same events for one call.
// The Playable page offers one call today.
import assert from 'node:assert/strict';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { startPlayableSnap } from '../web/playable/session.js';

const KERNEL = 'unified-local-possession-v1', QB_RELEASE_MODE = 'timed_control';
const plain = (v) => JSON.parse(JSON.stringify(v, (_k, x) => ArrayBuffer.isView(x) ? Array.from(x) : x));
for (const concept of ['inside_zone']) for (const seed of ['1', '2', '3', '4', '5', '6', '7', '8']) {
  const setup = { concept, seed, front: 'nickel_over', shell: 'man', side: 'right', direction: 1 }, label = `${concept} ${seed}`;
  const snap = startPlayableSnap(setup);
  assert.equal(snap.kernel, KERNEL, `${label}: Playable executor`);
  while (snap.play.step());
  const record = snap.play.record();
  assert.equal(record.diagnostics.qb_release_mode, QB_RELEASE_MODE, `${label}: Playable QB release mode`);
  assert.deepEqual(plain(record.events), plain(simulateAutonomousPlay(buildViewerCall(setup)).events), `${label}: Playable events`);
}
console.log('playable effective configuration passed');
