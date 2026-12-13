// Hash of frames, results and events for 40 nickel viewer calls per play
// family on the unified executor. A run-only change must leave every pass
// family identical. Usage: node family-hashes.mjs
import { createHash } from 'node:crypto';
import { buildViewerCall } from '../../../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../../../engine/autonomous/simulator.js';

const SHELLS = ['man', 'zone', 'man_blitz', 'zone_blitz'];
for (const concept of ['inside_zone', 'slant_flat', 'rpo', 'play_action']) {
  const h = createHash('sha256');
  for (let i = 0; i < 40; i++) {
    let run = null;
    const record = simulateAutonomousPlay(buildViewerCall({ concept, front: 'nickel_over', seed: String(30000 + i), shell: SHELLS[i % 4], side: i % 2 ? 'left' : 'right' }), { inspect: (r) => { run = r; } });
    h.update(JSON.stringify([record.result, record.status, run.frames.map((f) => [...f]), run.events]));
  }
  console.log(concept, h.digest('hex').slice(0, 16));
}
