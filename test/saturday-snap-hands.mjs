// Saturday presentation of the snap: the center's hand is on the ball while
// the recording says he holds it, and an under-center quarterback's hands
// wait at the exchange point under the center's hips until the ball reaches
// them. Measured on the drawn characters after the same steps
// SaturdayRenderer.draw takes (place, animate, equipment contact, settle), against
// the ball where Renderer.draw puts it. The recording is never changed.
//   node test/saturday-snap-hands.mjs
import assert from 'node:assert/strict';
import { scrimmage, match } from '../web/saturday/football.js';
import { athlete } from '../web/saturday/athlete.js';
import { animateAthlete, meet, settleExchange, heldProp } from '../web/saturday/motion/playback.js';
import { ORDER } from '../web/saturday/motion/skeleton.js';
import { CENTER_EXCHANGE } from '../engine/autonomous/scrimmage-mechanics.js';
import { Vector3, Group } from '../web/vendor/three.module.js';

const YD = 0.9144;
// The knuckle point sits on the ball's surface, not its centre: the ball's
// half-length is 0.15 × 1.34 yards (Saturday app scale). A hand farther than this from the drawn ball's centre
// is not on it. The quarterback's hands are measured to the exchange point.
const ON_BALL_M = 0.15, AT_EXCHANGE_M = 0.08;

function draw(view, rec, t) {
  const u = Math.max(0, Math.min(rec.frames.length - 1.001, t * rec.hz)), k = Math.floor(u), a = u - k;
  const f0 = rec.frames[k], f1 = rec.frames[Math.min(rec.frames.length - 1, k + 1)];
  const L = (i) => f0[i] + (f1[i] - f0[i]) * a;
  rec.roster.forEach(({ id }, i) => {
    const o = view.players.get(id), b = i * 6;
    o.position.set(L(b), 0, L(b + 1));
    let dh = f1[b + 2] - f0[b + 2];
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    o.rotation.y = -(f0[b + 2] + dh * a);
    animateAthlete(o, rec, i, t);
  });
  meet(view, rec);
  settleExchange(view, rec);
  const B = rec.roster.length * 6;
  view.ball.position.set(L(B), Math.max(0.12, L(B + 2) / YD), L(B + 1));
  heldProp(view, rec, t);
  return view.ball.position;
}
const joint = (o, name) => {
  o.updateMatrixWorld(true);
  const { bones, mesh } = o.userData;
  return new Vector3(...bones[ORDER.indexOf(name)].matrix.elements.slice(12, 15)).applyMatrix4(mesh.matrixWorld);
};

// Equipment vertices (as test/saturday-contact.mjs and motion/contact.js
// select them: helmet, neck, trunk, pelvis, shoulder caps and sleeves).
function equipment(o) {
  o.updateMatrixWorld(true);
  const { mesh, bones } = o.userData, { position, skinIndex } = mesh.geometry.attributes, out = [];
  for (let k = 0; k < position.count; k++) {
    const b = bones[skinIndex.getX(k)];
    if (b.name.startsWith('sh') && position.getY(k) < -0.19) continue;
    if (/^(head|neck|chest|spine|pelvis|shL|shR)$/.test(b.name)) out.push(new Vector3().fromBufferAttribute(position, k).applyMatrix4(b.matrixWorld));
  }
  return out;
}
const clearance = (a, b) => { let m = Infinity; for (const p of a) for (const q of b) m = Math.min(m, p.distanceTo(q)); return m * YD; };
// The quarterback's and center's equipment may come close under the center,
// never into each other (vertex to vertex, metres).
const MIN_CLEARANCE_M = 0.01;

const report = [];
for (const [concept, seed] of [['inside_zone', 21], ['power_o', 5], ['slant_flat', 21], ['curls', 9]]) {
  for (const side of ['right', 'left']) {
    const s = scrimmage(match(), [0, 1], concept, 'man', side, seed, false);
    let n = 0;
    while (s.play.step() && n++ < 90);
    const rec = { frames: s.play.frames, roster: s.play.roster, t0: 0, hz: 30, concept };
    const before = rec.frames.map((f) => f.slice());
    const view = { ball: new Group(), ballMesh: new Group(), players: new Map(rec.roster.map(({ id }, i) => [id, athlete(s.info[i], { helmet: '#ac3414' })])) };
    const c = rec.roster.findIndex((p) => p.id === 'O.C'), q = rec.roster.findIndex((p) => p.id === 'O.QB');
    const under = Math.hypot(rec.frames[0][q * 6] - rec.frames[0][c * 6], rec.frames[0][q * 6 + 1] - rec.frames[0][c * 6 + 1]) < 1.6;
    let worstC = 0, worstQ = 0, held = 0, received = 0, waiting = 0, gap = Infinity;
    // Frame zero held over the breathing stance, then every 1/120 s of the exchange.
    const times = [0, 0.6, 1.2, 1.8];
    for (let t = 1 / 120; t < 0.4; t += 1 / 120) times.push(t);
    for (const t of times) {
      const frame = Math.min(rec.frames.length - 1, Math.round(t * rec.hz));
      const ball = draw(view, rec, t);
      if (rec.frames[frame][c * 6 + 5] > 0.5) {
        const d = joint(view.players.get('O.C'), 'fiR').distanceTo(ball) * YD;
        worstC = Math.max(worstC, d); held++;
      }
      const qb = view.players.get('O.QB');
      if (under && qb.userData.action === 'underCenter') {
        const u = Math.min(rec.frames.length - 1.001, t * rec.hz), k = Math.floor(u), a = u - k;
        const L = (i) => rec.frames[k][i] + (rec.frames[k + 1][i] - rec.frames[k][i]) * a;
        // Check the receiving pocket behind the center and both gloves
        // against the actual drawn football on the possession frame.
        const h = rec.frames[0][c * 6 + 2], { f, z } = CENTER_EXCHANGE.under_center.end;
        const back = f - 0.28;
        const point = new Vector3(L(c * 6) + Math.cos(h) * back / YD, z / YD, L(c * 6 + 1) + Math.sin(h) * back / YD);
        for (const name of ['fiR', 'fiL']) worstQ = Math.max(worstQ, joint(qb, name).distanceTo(point) * YD - 0.03);
        if (rec.frames[frame][q * 6 + 5] > 0.5) {
          received++;
          for (const hand of ['fiR', 'fiL']) assert.ok(joint(qb, hand).distanceTo(ball) * YD <= ON_BALL_M);
          const front = ball.clone().add(new Vector3(Math.cos(h), 0, Math.sin(h)).multiplyScalar(0.15 * 1.34));
          const d = joint(view.players.get('O.C'), 'fiR').distanceTo(front) * YD;
          assert.ok(d <= AT_EXCHANGE_M, `${concept} ${side} center to nose ${d}`);
        }
        if (t === 0) {
          const center = view.players.get('O.C');
          gap = clearance(equipment(qb), equipment(center));
          for (const side of ['R', 'L']) {
            const knee = joint(center, 'kn' + side);
            const thigh = joint(center, 'hip' + side).sub(knee);
            const shin = joint(center, 'an' + side).sub(knee);
            assert.ok(thigh.y > 0 && thigh.angleTo(shin) > Math.PI / 2, 'center sits too low');
          }
        }
        waiting++;
      }
    }
    assert.deepEqual(rec.frames, before, 'presentation changed the recording');
    report.push({ concept, side, under, held, worst_center_hand_m: +worstC.toFixed(3), waiting, worst_qb_hands_m: +worstQ.toFixed(3), qb_center_clearance_m: under ? +gap.toFixed(3) : null });
    assert.ok(held > 0, `${concept} ${side}: the center never held the ball`);
    assert.ok(worstC <= ON_BALL_M, `${concept} ${side}: center's hand ${worstC.toFixed(3)} m from the ball while he holds it`);
    if (under) {
      assert.ok(received > 0, `${concept} ${side}: QB dropped the pocket on receipt`);
      assert.ok(waiting > 0, `${concept} ${side}: quarterback never set under the center`);
      assert.ok(worstQ <= AT_EXCHANGE_M, `${concept} ${side}: quarterback's hands ${worstQ.toFixed(3)} m from the exchange point`);
      assert.ok(gap >= MIN_CLEARANCE_M, `${concept} ${side}: quarterback and center equipment ${gap.toFixed(3)} m apart`);
    }
  }
}
console.log('SNAP_HANDS ' + JSON.stringify(report));
console.log('center hands on the ball and quarterback hands at the exchange: passed');
