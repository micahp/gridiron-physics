// Approved mechanisms must stay reachable and switched on through the routes
// the products use: the Autonomous default and the Legendary Picks server
// call. playable-effective-configuration.mjs checks Playable. This fails when a mechanism is disabled or
// disconnected even though its source and its unit tests are still there.
// It checks that mechanisms run, never how well a play turns out.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { simulateAutonomousPlay, simulateLocalPossessionScrimmage } from '../engine/autonomous/simulator.js';

const KERNEL = 'unified-local-possession-v1';
// The owner keeps physical QB release off until it meets its own acceptance.
// Changing the mode is a decision: it must change this line too.
const QB_RELEASE_MODE = 'timed_control';
// Power O witnesses for the center's snap (PR #37 engine): 37 is the first Power O
// with an assisted tackle, a combination block and a completed pull; 47 is a
// second completed pull; 18 is an earlier assisted tackle.
const SEEDS = ['1', '2', '3', '4', '5', '6', '7', '8', '18', '37', '47'];
// Extra calls, on top of SEEDS. Jet sweep 12 is the assisted tackle witness:
// with PUR in the pursuit angle, seeds 1 to 8 finish without an assist.
// Pitch 25 is the same witness for the outside path to the edge.
const EXTRA = { jet_sweep: ['12'], pitch: ['25'] };
const CONTACT = ['snap_receive', 'block_engage', 'block_release', 'lane_read', 'tackle_contact', 'tackle', 'assist', 'broken_tackle'];
const OUTSIDE = CONTACT.filter((type) => type !== 'lane_read');
const REQUIRED = {
  inside_zone: ['handoff', 'defensive_run_read', ...CONTACT],
  power_o: ['handoff', 'combination_block', 'pull_waypoint', 'pull_complete', 'defensive_run_read', ...CONTACT],
  // Outside runs press the edge and turn upfield. They read inside lanes only
  // when the edge is closed, which test/outside-run-witness.mjs stages.
  jet_sweep: ['jet_motion_start', 'jet_motion_snap', 'handoff', 'sweep_turn_upfield', 'defensive_run_read', ...OUTSIDE],
  pitch: ['pitch_release', 'pitch_acquisition', 'sweep_turn_upfield', 'defensive_run_read', ...OUTSIDE],
  slant_flat: ['snap_receive', 'route_break', 'throw', 'catch_contest'],
  rpo: ['snap_receive', 'rpo_read', 'handoff', 'tackle_contact'],
  play_action: ['snap_receive', 'play_action_fake', 'throw', 'catch', 'tackle_contact'],
};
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
    for (const seed of [...SEEDS, ...(EXTRA[concept] ?? [])]) {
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
    }
    const missing = required.filter((type) => !seen.has(type));
    assert.deepEqual(missing, [], `${concept}: approved mechanism no longer runs`);
    summary[concept] = required.length;
  }
} finally { server.stdin.end(); }
console.log('EFFECTIVE_CONFIGURATION ' + JSON.stringify({ kernel: KERNEL, qb_release_mode: QB_RELEASE_MODE, mechanisms: summary }));
