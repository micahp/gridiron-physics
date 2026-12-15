// Hands on the quarterback's ball in the play.html renderer. Drives the real
// GameMeshes (web/mesh/game-meshes.js) headless with engine frames, mapped the
// way web/play/visual.js apply() maps them, and reads the posed skeletons back.
//  - Every frame the quarterback holds the ball in front of him below throw
//    height (no handoff or throw action moving it): both palms within PALM_M of
//    the ball. That covers the play-action ride, where the ball goes out to the
//    back's belly, and the ordinary chest hold on every other play.
//  - Every frame the ball rides in the back's belly on a fake: both of his palms
//    within POCKET_M of it (arms closed over it, top and bottom).
// PA Cross and PA Flat against every play.html defense, and every other
// play.html offense against two defenses.
import assert from 'node:assert/strict';
import * as THREE from '../web/vendor/three.module.js';
import { GameMeshes } from '../web/mesh/game-meshes.js';
import { palmPoint } from '../web/mesh/ik.js';
import { RIDE, toBody, toWorld } from '../web/mesh/ride-arms.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { OFFENSE, DEFENSE, customCall } from '../web/play/playbook.js';
import { POSE } from '../web/pose-codes.js';

// the ball is .28 m long: a palm within .12 m of its centre is on it
const YD = 0.9144, PALM_M = 0.12, POCKET_M = 0.13;
// game-meshes.js starts each gait at a random phase; fix it so runs repeat
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const gm = new GameMeshes(new THREE.Scene(), { grid: 0.028, blobGeo: new THREE.PlaneGeometry(1, 1), blobMat: new THREE.MeshBasicMaterial() });
const players = Array.from({ length: 22 }, (_, i) => ({ i, slot: 'WR1', off: i < 11, number: i, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, pose: POSE.STANCE, cues: [] }));
const game = { players, t: 0, phase: 'live', play: { kind: 'pass', carrier: null }, ballState: { holder: null, flight: true }, qb: null, ball: [0, 0, 0], ballWorldM: () => game.ball };
gm.attach(game);
const placeOf = (i) => { const mp = gm.mp[i], p = players[i]; return { x: p.x * YD, z: p.z * YD, yaw: p.yaw, scale: mp.root.scale.x, ground: mp.inner.position.y }; };
const palms = (i) => { const pl = placeOf(i), J = gm.mp[i].J; return ['R', 'L'].map((s) => toWorld(pl, palmPoint(J, s))); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Run one play's frames through the renderer; visit(ctx) after each frame is posed. */
function render(result, kind, visit) {
  const T = result.trajectory, n = T.roster.length, hz = T.hz;
  const map = T.roster.map((r, k) => k), b = n * 6;
  T.roster.forEach((r, k) => { const p = players[k]; p.id = r.id; p.slot = r.id.split('.').at(-1); p.off = r.team === 'O'; p.cues = []; p.mk = null; p.down = 0; p.tackle = null; p.vx = p.vz = 0; });
  game.qb = players[T.roster.findIndex((r) => r.id === 'O.QB')];
  game.t = 0; let last = null;
  game.ballState = { holder: null, flight: true }; game.play.kind = kind;
  T.frames.forEach((f, fi) => {
    game.t = fi / hz; let holder = null;
    for (const k of map) {
      const p = players[k], o = k * 6;
      const previous = p.pose;
      p.vx = last ? (f[o] - last[o]) * hz : 0; p.vz = last ? (f[o + 1] - last[o + 1]) * hz : 0;
      p.x = f[o]; p.z = f[o + 1]; p.yaw = f[o + 2]; p.pose = f[o + 4]; p.down = p.pose === POSE.DOWN ? 1 : 0;
      p.role = p.pose === POSE.BLOCK ? 1 : 0; if (f[o + 5]) holder = p;
      // the same action cues visual.js apply() pushes
      if (last && p.pose !== previous) {
        if (p.pose === POSE.THROW) p.cues.push({ kind: 'throw', at: game.t });
        if (p.pose === POSE.CATCH) p.cues.push({ kind: 'catch', at: game.t });
        if (p.pose === POSE.DOWN) p.cues.push({ kind: 'fall_variant', at: game.t });
      }
    }
    const old = game.ballState.holder;
    if (last && old && holder && old !== holder && old === game.qb && game.play.kind === 'run') {
      old.cues.push({ kind: 'handoff_give', at: game.t }); holder.cues.push({ kind: 'handoff_take', at: game.t });
    }
    game.ballState = { holder, flight: !holder }; game.play.carrier = holder === game.qb ? null : holder;
    game.ball = [f[b] * YD, Math.max(0.1, f[b + 2] / YD) * YD, f[b + 1] * YD];
    gm.update(game, 1 / hz); last = f;
    visit({ t: fi / hz, holder, f });
  });
}

const qi = () => players.indexOf(game.qb), ri = () => players.findIndex((p) => p.off && p.slot === 'RB');
const bad = [], S = { snaps: 0, holdFrames: 0, rideFrames: 0, pocketFrames: 0, maxQbPalmM: 0, maxRbPalmM: 0, otherSnaps: 0, otherHoldFrames: 0, maxOtherQbPalmM: 0, actionFrames: 0 };
/** Quarterback palms on the ball, if he holds it in front of him below throw height. */
function qbHands(label, t) {
  const q = qi(), ball = game.ball, pl = placeOf(q);
  if (gm.mp[q].J._pose.ball !== 'chest') { S.actionFrames++; return null; }
  if (ball[1] > RIDE.FADE_FROM_M || toBody(pl, ball)[0] < RIDE.FRONT_M) return null;
  const m = Math.max(...palms(q).map((p) => dist(p, ball)));
  if (m > PALM_M) bad.push(`${label} t=${t.toFixed(2)}: QB palm ${m.toFixed(2)} m from the ball`);
  return { m, out: Math.hypot(ball[0] - pl.x, ball[2] - pl.z) };
}

for (const id of ['ace_pa_cross', 'goal_pa_flat']) {
  const o = OFFENSE.find((x) => x.id === id);
  for (const d of DEFENSE) for (const seed of [901, 904]) {
    const side = seed % 2 ? 'right' : 'left';
    const r = simulateAutonomousPlay(buildViewerCall({ seed: String(seed), custom: customCall(o, d, side), personnel: o.personnel, front: d.front, side, direction: 1 }));
    const ev = (t) => r.events.find((e) => e.type === t), fake = ev('play_action_fake');
    if (!fake) { bad.push(`${id} vs ${d.id} ${seed}: no fake`); continue; }
    const end = ev('throw')?.t ?? ev('sack')?.t ?? Infinity; S.snaps++;
    render(r, 'pass', ({ t, holder }) => {
      if (t < fake.t || t >= end || holder !== game.qb) return;
      const rb = ri(), ball = game.ball, rp = placeOf(rb), h = qbHands(`${id} vs ${d.id} ${seed}`, t);
      if (h) { S.holdFrames++; S.maxQbPalmM = Math.max(S.maxQbPalmM, h.m); if (h.out > RIDE.RIDE_OUT_M) S.rideFrames++; }
      if (Math.hypot(ball[0] - rp.x, ball[2] - rp.z) <= RIDE.BELLY - 0.08) {
        S.pocketFrames++; const m = Math.max(...palms(rb).map((p) => dist(p, ball))); S.maxRbPalmM = Math.max(S.maxRbPalmM, m);
        if (m > POCKET_M) bad.push(`${id} vs ${d.id} ${seed} t=${t.toFixed(2)}: back's palm ${m.toFixed(2)} m from the ball`);
      }
    });
  }
}
// every other play.html offense: the chest hold, handoffs and throws
for (const o of OFFENSE) {
  if (o.offense?.('right')?.QB?.play_action) continue;
  for (const d of DEFENSE.slice(0, 2)) {
    const r = simulateAutonomousPlay(buildViewerCall({ seed: '11', custom: customCall(o, d, 'right'), personnel: o.personnel, front: d.front, side: 'right', direction: 1 }));
    S.otherSnaps++;
    render(r, o.family === 'run' ? 'run' : 'pass', ({ t, holder }) => {
      if (holder !== game.qb) return;
      const h = qbHands(`${o.id} vs ${d.id}`, t);
      if (h) { S.otherHoldFrames++; S.maxOtherQbPalmM = Math.max(S.maxOtherQbPalmM, h.m); }
    });
  }
}
for (const k of ['maxQbPalmM', 'maxRbPalmM', 'maxOtherQbPalmM']) S[k] = +S[k].toFixed(3);
console.log('PLAY_ACTION_ARMS ' + JSON.stringify({ ...S, bad: bad.length }));
assert.ok(S.snaps > 0 && S.rideFrames > 0 && S.pocketFrames > 0 && S.otherHoldFrames > 0, 'ride and hold frames were checked');
assert.deepEqual(bad.slice(0, 10), [], `${bad.length} frames where the hands are off the ball`);
