// play.html draws the loose and flying ball as a real football next to the players.
// The field ball used to be makeBall()'s unit sphere unscaled: 2 m long, about
// seven times a real 28 cm ball, which is what made it look far too big.
import assert from 'node:assert/strict';
import * as THREE from '../web/vendor/three.module.js';
import { fieldBall } from '../web/play/visual.js';
import { buildBody, MeshPlayer } from '../web/mesh/body-mesh.js';
import { KITS } from '../web/play/visual-kits.js';
import { ACTIONS } from '../web/stack/actions.js';
import { fill } from '../web/stack/skeleton.js';

const size = new THREE.Box3().setFromObject(fieldBall()).getSize(new THREE.Vector3());
assert.ok(Math.abs(size.x - 0.28) < 0.01, `ball length ${size.x.toFixed(3)} m, a football is about 0.28 m`);
assert.ok(Math.abs(size.y - 0.17) < 0.01 && Math.abs(size.z - 0.17) < 0.01, `ball width ${size.y.toFixed(3)} x ${size.z.toFixed(3)} m, a football is about 0.17 m`);

// Against the same body the players are drawn with: a ball is a small fraction of a man.
const player = new MeshPlayer(buildBody(0.05), { kit: KITS[0], number: 1, ownBall: false });
player.setPose(fill(ACTIONS.ready.fn(0)));
player.root.updateMatrixWorld(true);
const tall = new THREE.Box3().setFromObject(player.root).getSize(new THREE.Vector3()).y;
const ratio = size.x / tall;
assert.ok(ratio > 0.12 && ratio < 0.2, `ball is ${(ratio * 100).toFixed(0)}% of a player's height`);
console.log(`play ball size: ${size.x.toFixed(2)} m long, ${(ratio * 100).toFixed(0)}% of a ${tall.toFixed(2)} m player`);
