// Playable draws the field ball as a real football next to its players.
// Before 2026-12-16 the shared renderer drew it 0.48 x 0.30 yd (about 44 x 27
// cm), roughly 1.6 times a real ball, which read as far too big beside a man.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../web/vendor/three.module.js';
import * as render from '../web/render.js';

const YD = 0.9144;
assert.equal(typeof render.makeBall, 'function', 'render.js exports no makeBall');
const metres = (obj) => new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()).multiplyScalar(YD);
const real = metres(render.makeBall(render.BALL_REAL));
assert.ok(Math.abs(real.x - 0.28) < 0.01, `ball length ${real.x.toFixed(3)} m, a football is about 0.28 m`);
assert.ok(Math.abs(real.y - 0.17) < 0.012 && Math.abs(real.z - 0.17) < 0.012, `ball width ${real.y.toFixed(3)} x ${real.z.toFixed(3)} m, a football is about 0.17 m`);
// buildPlayer scales its body to the player's height, 1.88 m when none is given.
const ratio = real.x / 1.88;
assert.ok(ratio > 0.12 && ratio < 0.2, `ball is ${(ratio * 100).toFixed(0)}% of a player's height`);

// The page asks the renderer for the real ball, and the renderer honours it.
const page = readFileSync(new URL('../web/playable/page.js', import.meta.url), 'utf8');
assert.match(page, /new Renderer\([^)]*ball: 'real'/, 'playable page does not ask for the real-size ball');
const src = readFileSync(new URL('../web/render.js', import.meta.url), 'utf8');
assert.match(src, /makeBall\(ballSize === 'real' \? BALL_REAL/, 'Renderer ignores the ball option');

const old = metres(render.makeBall());
console.log(`playable ball size: ${real.x.toFixed(2)} x ${real.y.toFixed(2)} m, ${(ratio * 100).toFixed(0)}% of a 1.88 m player (other pages still ${old.x.toFixed(2)} m)`);
