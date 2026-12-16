// CI mode groups come from measured import closures (scripts/ci/mode-groups.mjs).
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { classify, CLOSURES } from '../scripts/ci/mode-groups.mjs';

const on = (p) => Object.entries(classify([p]).groups).filter(([, v]) => v).map(([k]) => k).sort();
const ALL = ['autonomous', 'film_room', 'playable', 'shared'];
// Shared mechanics and presentation run every mode.
for (const p of ['engine/world.js', 'engine/ball.js', 'engine/routes.js', 'web/render.js', 'web/replay-pose.js', 'package.json', 'index.html']) assert.deepEqual(on(p), ALL, p);
// The autonomous suite imports the historical director (kneel, spike, rules hashes), so play.js is shared today.
assert.deepEqual(on('engine/play.js'), ALL);
// Playable steps the autonomous run executor, so autonomous engine files run both.
assert.deepEqual(on('engine/autonomous/passing.js'), ALL);
assert.deepEqual(on('engine/autonomous-run.js'), ALL);
assert.deepEqual(on('web/autonomous.js'), ['autonomous', 'shared']);
assert.deepEqual(on('web/playable/session.js'), ['playable', 'shared']);
assert.deepEqual(on('web/playable/worker.js'), ['playable', 'shared']);
assert.deepEqual(on('playable.html'), ['playable', 'shared']);
assert.deepEqual(on('play.html'), ['playable', 'shared']);
assert.deepEqual(on('web/play/game.js'), ['playable', 'shared']);
assert.deepEqual(on('test/play-full.browser.mjs'), ['playable', 'shared']);
assert.deepEqual(on('web/play/input.js'), ['playable', 'shared']);
// Browser tests run with their mode (the Autonomous one regressed unseen).
assert.deepEqual(on('test/playable.browser.mjs'), ['playable', 'shared']);
assert.deepEqual(on('test/autonomous.browser.mjs'), ['autonomous', 'shared']);
assert.deepEqual(on('web/app.js'), ['film_room', 'shared']);
assert.ok(CLOSURES.film_room.has('film-room.html'));
assert.ok(CLOSURES.film_room.has('web/app.js'));
assert.deepEqual(on('test/validate.mjs'), ['film_room', 'shared']);
assert.deepEqual(on('test/film-room-physics-invariants.mjs'), ['shared']);
// A file no closure reaches under engine/, web/, data/ or assets/ runs every mode.
assert.deepEqual(on('engine/vec.js'), ALL);
assert.deepEqual(on('docs/README.md'), []);
assert.deepEqual(on('scripts/research/x.mjs'), []);
// Every tracked file each suite names exists in its closure.
for (const [k, c] of Object.entries(CLOSURES)) assert.ok(c.size > 0, `${k} closure is empty`);
// Every tracked engine and web module reaches a mode or the fail-safe.
const tracked = execSync('git ls-files engine web', { encoding: 'utf8' }).trim().split('\n');
assert.ok(tracked.every((p) => on(p).length > 0), 'an engine or web file runs no mode');
console.log('ci mode groups: ' + Object.entries(CLOSURES).map(([k, c]) => `${k}=${c.size}`).join(' '));
