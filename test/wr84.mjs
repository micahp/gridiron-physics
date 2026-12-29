import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GLTFLoader } from '../web/vendor/GLTFLoader.js';
import { buildRiggedPlayer, animateRigged, POSE } from '../web/rigged-player.js';
import { WEEK7_TEAM_KITS } from '../web/football-kits.js';

test('WR84 binds all clips, follows the head and detaches independently across a roster', async t => {
  // Node has no browser image decoder. This test covers geometry and animation.
  const saved = [globalThis.self, globalThis.createImageBitmap];
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
  t.after(() => { [globalThis.self, globalThis.createImageBitmap] = saved; });
  const bytes = readFileSync(new URL('../web/assets/football-player-rigged-animated.glb', import.meta.url));
  const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  const players = Array.from({ length: 22 }, (_, i) => buildRiggedPlayer(asset, { id: 'slot' + i, jersey: i + 1 },
    i < 11 ? WEEK7_TEAM_KITS.BAL.home : WEEK7_TEAM_KITS.CIN.away));
  t.after(() => players.forEach(p => p.userData.dispose()));
  const helmets = players.map(p => p.getObjectByName('Helmet'));
  assert.equal(new Set(helmets).size, 22);
  const first = players[0];
  for (const clip of asset.animations) {
    for (const track of clip.tracks) assert.ok(first.getObjectByName(track.name.split('.')[0]), track.name);
  }
  const helmet = helmets[0];
  assert.equal(helmet.parent, first.userData.bones.spine006);
  const start = helmet.matrixWorld.clone();
  for (const p of players) {
    animateRigged(p, POSE.RUN, 7, 1 / 30, false, 0);
    animateRigged(p, POSE.RUN, 7, 1 / 30, false, 1 / 30);
    p.updateMatrixWorld(true);
    assert.ok(p.userData.animation.activeClipName);
    assert.ok(p.getObjectByName('Helmet').matrixWorld.elements.every(Number.isFinite));
  }
  assert.ok(!start.equals(helmet.matrixWorld));
  helmet.removeFromParent();
  assert.ok(first.getObjectByName('Player'));
  assert.equal(first.getObjectByName('Helmet'), undefined);
  assert.ok(players[1].getObjectByName('Helmet'));
});
