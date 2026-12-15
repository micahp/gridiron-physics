// Approved mechanisms must stay reachable and switched on through the routes
// the products use: the Autonomous default, the Legendary Picks server call
// and the Playable session. This fails when a mechanism is disabled or
// disconnected even though its source and its unit tests are still there.
// It checks that mechanisms run, never how well a play turns out.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { simulateAutonomousPlay, simulateLocalPossessionScrimmage } from '../engine/autonomous/simulator.js';
import { startPlayableSnap } from '../web/playable/session.js';

const KERNEL = 'unified-local-possession-v1';
// The owner keeps physical QB release off until it meets its own acceptance.
// Changing the mode is a decision: it must change this line too.
const QB_RELEASE_MODE = 'timed_control';
const SEEDS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const CONTACT = ['snap_receive', 'block_engage', 'block_release', 'lane_read', 'tackle_contact', 'tackle', 'assist', 'broken_tackle'];
const REQUIRED = {
  inside_zone: ['handoff', 'defensive_run_read', ...CONTACT],
  power_o: ['handoff', 'pull_waypoint', 'pull_complete', 'defensive_run_read', ...CONTACT],
  jet_sweep: ['handoff', 'defensive_run_read', ...CONTACT],
  pitch: ['pitch_release', 'pitch_acquisition', 'defensive_run_read', ...CONTACT],
  slant_flat: ['snap_receive', 'route_break', 'throw', 'catch_contest'],
  rpo: ['snap_receive', 'rpo_read', 'handoff', 'tackle_contact'],
  play_action: ['snap_receive', 'play_action_fake', 'throw', 'catch', 'tackle_contact'],
};
// The Playable page offers one call today.
const PLAYABLE = ['inside_zone'];
const setup = (concept, seed) => ({ concept, seed, front: 'nickel_over', shell: 'man', side: 'right', direction: 1 });
const plain = (v) => JSON.parse(JSON.stringify(v, (_k, x) => ArrayBuffer.isView(x) ? Array.from(x) : x));

const server = spawn(process.execPath, [new URL('../engine/autonomous/slc-server.js', import.meta.url).pathname], { stdio: ['pipe', 'pipe', 'inherit'] });
const waiting = [];
createInterface({ input: server.stdout }).on('line', (line) => waiting.shift()(JSON.parse(line)));
let id = 0;
const ask = (body) => new Promise((done) => { waiting.push(done); server.stdin.write(JSON.stringify({ id: ++id, ...body }) + '\n'); });

const summary = {};
try {
  for (const [concept, required] of Object.entries(REQUIRED)) {
    const seen = new Set();
    for (const seed of SEEDS) {
      const call = buildViewerCall(setup(concept, seed)), label = `${concept} ${seed}`;
      const record = simulateAutonomousPlay(call);
      assert.equal(record.status, 'complete', label);
      assert.equal(record.diagnostics.scrimmage_kernel, KERNEL, `${label}: Autonomous executor`);
      assert.equal(record.diagnostics.qb_release_mode, QB_RELEASE_MODE, `${label}: Autonomous QB release mode`);
      for (const e of record.events) seen.add(e.type);
      assert.deepEqual(plain(simulateLocalPossessionScrimmage(call)), plain(record), `${label}: explicit and default routes`);
      if (seed === SEEDS[0]) {
        const reply = await ask({ op: 'play', executor: 'unified', call });
        assert.ok(reply.ok, `${label}: ${reply.error?.message}`);
        assert.deepEqual(reply.value, plain(record), `${label}: Legendary Picks server route`);
      }
      if (PLAYABLE.includes(concept)) {
        const snap = startPlayableSnap(setup(concept, seed));
        assert.equal(snap.kernel, KERNEL, `${label}: Playable executor`);
        while (snap.play.step());
        assert.deepEqual(snap.play.record().diagnostics.qb_release_mode, QB_RELEASE_MODE, `${label}: Playable QB release mode`);
        assert.deepEqual(plain(snap.play.record().events), plain(record.events), `${label}: Playable events`);
      }
    }
    const missing = required.filter((type) => !seen.has(type));
    assert.deepEqual(missing, [], `${concept}: approved mechanism no longer runs`);
    summary[concept] = required.length;
  }
} finally { server.stdin.end(); }
console.log('EFFECTIVE_CONFIGURATION ' + JSON.stringify({ kernel: KERNEL, qb_release_mode: QB_RELEASE_MODE, mechanisms: summary }));
