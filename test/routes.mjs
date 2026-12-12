import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { routeOffsets, routeWaypoints, ROUTE_LIBRARY_VERSION } from '../engine/routes.js';
import { simulatePlay } from '../engine/play.js';

assert.equal(ROUTE_LIBRARY_VERSION, 'gridiron.routes.v1');
assert.deepEqual(routeOffsets('curl', -2), [[11, 0], [9.5, 1]]);
assert.deepEqual(routeWaypoints('out', 1, 2, (f, l) => [f, l]), [[11, 2], [11.5, 9]]);
assert.throws(() => routeOffsets('unknown', 0), /unsupported route/);

// Route geometry of the nine original routes, generated from engine/routes.js
// at 7dd7613, the commit that extracted it from the historical director.
// Until 2026-12-12 this test pinned SHA-256 hashes of four whole historical
// replays instead. Those hashes covered tackles, contact and the whistle as
// well as routes, so the intended tackle-warp removal (67f6621) broke them
// while the route geometry stayed equal. Whole replays are measured by the
// Film Room acceptance suite (recorded spots, tackle continuity).
const ORIGINAL = {
  go: [[[12, 0], [35, -1]], [[12, 0], [35, 1]]],
  curl: [[[11, 0], [9.5, 1]], [[11, 0], [9.5, -1]]],
  out: [[[10, 0], [10.5, -7]], [[10, 0], [10.5, 7]]],
  dig: [[[12, 0], [12, 12]], [[12, 0], [12, -12]]],
  slant: [[[2.5, 0], [8, 6]], [[2.5, 0], [8, -6]]],
  flat: [[[1, -3], [2, -9]], [[1, 3], [2, 9]]],
  post: [[[11, 0], [26, 10]], [[11, 0], [26, -10]]],
  seam: [[[10, 0], [28, 1]], [[10, 0], [28, -1]]],
  check: [[[0.5, -2.5], [3, -5]], [[0.5, 2.5], [3, 5]]],
};
for (const [kind, [left, right]] of Object.entries(ORIGINAL)) {
  assert.deepEqual(routeOffsets(kind, -1), left, `${kind} left changed`);
  assert.deepEqual(routeOffsets(kind, 1), right, `${kind} right changed`);
}

// The historical replays that use routes stay deterministic.
const game = JSON.parse(readFileSync(new URL('../web/data/game.json', import.meta.url)));
const hash = (index) => createHash('sha256').update(JSON.stringify(simulatePlay(game, game.plays[index]))).digest('hex');
for (const index of [1, 7, 13, 154]) assert.equal(hash(index), hash(index), `historical replay ${index} is not deterministic`);
console.log('route geometry unchanged from 7dd7613; four historical replays deterministic');
