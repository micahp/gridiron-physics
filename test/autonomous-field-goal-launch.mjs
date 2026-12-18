// Launch-based field goal (2026-12-13). Kick Power sets launch speed, Kick
// Accuracy sets the launch-angle spread, and the height at the posts comes out
// of the ball's flight; nothing aims a kick at a height. These checks are about
// the flight, not about any make rate. Make rates are printed as data only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { simulateAutonomousSpecialTeams, KICK_POSE_SECONDS, FG_LAUNCH, FG_BAR_CLEAR, fieldGoalLaunch, fieldGoalHeightAtPosts }
  from '../engine/autonomous/special-teams.js';
import { flyStep } from '../engine/ball.js';
import { DT, YD } from '../engine/constants.js';
import { POSE } from '../engine/world.js';
import { specialCall as call } from './autonomous-special-fixtures.mjs';

const fg = (seed, yardline, kpw, kac) => simulateAutonomousSpecialTeams({ ...call({ kind: 'field_goal', seed, kpw, kac }), yardline_100: yardline });
const speedOf = kpw => FG_LAUNCH.speedAt25 + FG_LAUNCH.speedPerPoint * (kpw - 25);
const from = { x: 0, y: 0, z: 0.55 };
const heightAt = (yards, kpw, angle = FG_LAUNCH.angleMeanDeg) => fieldGoalHeightAtPosts(from, yards * YD, speedOf(kpw), angle);

// 1. The engine's crossing height is the integrated flight of the recorded launch.
let compared = 0, worst = 0;
for (let seed = 0; seed < 60; seed++) {
  const r = fg(seed, 5 + (seed % 40), 40 + (seed % 60), 30 + (seed % 70));
  const km = r.diagnostics.kick_model, c = r.result.crossing;
  if (r.result.result === 'blocked' || !km || !c) continue;
  const goal = km.goal_plane_x_m, v = fieldGoalLaunch(km.launch_from_m, { x: goal, y: c.y * YD }, km.launch_speed_mps, km.launch_angle_deg);
  const b = { ...km.launch_from_m, vx: v.vx, vy: v.vy, vz: v.vz };
  let z = null;
  while (b.z > 0) { const px = b.x, pz = b.z; flyStep(b, DT, v.k); if (b.x >= goal) { z = pz + (goal - px) / (b.x - px) * (b.z - pz); break; } }
  assert.ok(z != null, `seed ${seed}: launch never reached the posts but the engine recorded a crossing`);
  worst = Math.max(worst, Math.abs(z - c.z)); compared++;
  assert.equal(r.result.result === 'made', Math.abs(c.y * YD - 53.333333 * YD / 2) <= 2.82 - 0.11 && c.z >= FG_BAR_CLEAR, `seed ${seed}: ruling disagrees with the crossing`);
}
assert.ok(compared >= 30, 'too few unblocked kicks reached the posts');
assert.ok(worst < 0.05, `crossing height differs from the integrated launch by ${worst.toFixed(3)} m`);

// 2. The same launch crosses lower as the kick gets longer, once past its peak.
for (const kpw of [50, 70, 85, 99]) for (let d = 40; d < 64; d++) {
  const a = heightAt(d, kpw), b = heightAt(d + 1, kpw);
  assert.ok(b < a || (a === -Infinity && b === -Infinity), `KPW ${kpw}: ${d + 1} yd crosses no lower than ${d} yd`);
}

// 3. Short kicks clear the bar unless something touches them: extra points
// (32 yd) at a weak and a full meter, over many seeds.
let shortKicks = 0;
for (const [kpw, kac] of [[62, 49], [99, 85], [40, 30]]) for (let seed = 0; seed < 50; seed++) {
  const r = fg(seed, 15, kpw, kac);
  if (r.result.result === 'blocked') continue;
  shortKicks++;
  assert.ok(r.result.crossing && r.result.crossing.z >= FG_BAR_CLEAR,
    `extra point under the bar with KPW ${kpw}: ${JSON.stringify(r.result.crossing)}`);
}
assert.ok(shortKicks >= 120, 'too few unblocked extra points');

// 4. A kick falls short only when its launch can't reach: every unblocked kick's
// result matches what its own speed and angle predict at the posts.
for (let seed = 0; seed < 80; seed++) {
  const r = fg(seed, 30 + (seed % 25), 30 + (seed % 70), 70);
  if (r.result.result === 'blocked') continue;
  const km = r.diagnostics.kick_model;
  const z = fieldGoalHeightAtPosts(km.launch_from_m, km.goal_plane_x_m, km.launch_speed_mps, km.launch_angle_deg, DT, km.aim_y_m);
  const reached = r.result.crossing != null;
  assert.equal(reached, z > 0, `seed ${seed}: reached the posts ${reached}, predicted height ${z.toFixed?.(2)}`);
  if (reached) assert.equal(r.result.crossing.z >= FG_BAR_CLEAR, z >= FG_BAR_CLEAR, `seed ${seed}: bar clearance disagrees (predicted ${z.toFixed(3)} m, crossed ${r.result.crossing.z.toFixed(3)} m)`);
}

// 5. Ratings: more Kick Power, more range; more Kick Accuracy, a tighter angle.
const range = kpw => { let g = 0; for (let d = 18; d <= 90; d += 0.5) if (heightAt(d, kpw) >= FG_BAR_CLEAR) g = d; return g; };
const ranges = [25, 50, 70, 85, 99].map(range);
for (let i = 1; i < ranges.length; i++) assert.ok(ranges[i] > ranges[i - 1], `range does not grow with Kick Power: ${ranges}`);
const spread = kac => { const a = []; for (let seed = 0; seed < 80; seed++) a.push(fg(seed, 20, 80, kac).diagnostics.kick_model?.launch_angle_deg); const v = a.filter(Number.isFinite), m = v.reduce((s, x) => s + x, 0) / v.length; return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length); };
const loose = spread(30), tight = spread(99);
assert.ok(tight < loose, `Kick Accuracy 99 spread ${tight.toFixed(2)} deg is not tighter than 30 (${loose.toFixed(2)})`);

// 6. Kickoffs and punts with no input are unchanged by the field-goal model.
// The hash was taken before the kick pose was shortened, so the kicker's pose
// channel is read with KICK and RUN as one; positions, ball, events and result
// must be identical. Then the kicker must leave KICK after the follow-through.
const h = createHash('sha256');
for (let seed = 0; seed < 12; seed++) for (const kind of ['kickoff', 'punt']) {
  const r = simulateAutonomousSpecialTeams(call({ kind, seed })), tr = r.trajectory, n = tr.roster.length;
  const kickIdx = new Set();
  for (const f of tr.frames) for (let i = 0; i < n; i++) if (f[i * 6 + 4] === POSE.KICK) kickIdx.add(i);
  assert.equal(kickIdx.size, 1, `${kind} seed ${seed}: one kicker`);
  const [k] = kickIdx, kickFrames = tr.frames.filter(f => f[k * 6 + 4] === POSE.KICK).length / tr.hz;
  assert.ok(kickFrames <= KICK_POSE_SECONDS + 1.5 / tr.hz, `${kind} seed ${seed}: kick pose held ${kickFrames.toFixed(2)} s`);
  const frames = tr.frames.map(f => { const g = Array.from(f); if (g[k * 6 + 4] === POSE.RUN) g[k * 6 + 4] = POSE.KICK; return Array.isArray(f) ? g : Object.fromEntries(g.map((v, j) => [j, v])); });
  h.update(JSON.stringify({ ...r, trajectory: { ...tr, frames } }));
}
// Re-taken 2026-12-16 for two intended kickoff and punt changes: the dynamic
// kickoff alignment (cover men on the receivers' 40, return team in the 35 to 30
// set-up zone, both held until the kick lands) and the ball carrier dropping any
// facing left from tracking the kick, so he runs facing the way he runs.
assert.equal(h.digest('hex').slice(0, 16), 'd4c9da96bda00dba', 'kickoff or punt output changed');

// Data only: how often kicks are good, by distance and Kick Power (KAC 70).
const rows = [];
for (const kpw of [50, 70, 85, 99]) {
  const cells = [];
  for (const yards of [33, 45, 55, 60]) {
    let made = 0, n = 0;
    for (let seed = 0; seed < 30; seed++) { const r = fg(seed, yards - 17, kpw, 70); n++; if (r.result.result === 'made') made++; }
    cells.push(`${yards} yd ${Math.round(100 * made / n)}%`);
  }
  rows.push(`KPW ${kpw} (${(speedOf(kpw) * 2.23694).toFixed(0)} mph, range ${range(kpw)} yd): ${cells.join(', ')}`);
}
console.log(`field goal launch checks passed: ${compared} crossings within ${worst.toFixed(3)} m of the integrated flight, ${shortKicks} unblocked extra points cleared, ranges ${ranges.join('/')} yd, angle spread ${tight.toFixed(1)} to ${loose.toFixed(1)} deg`);
console.log('  make rate, data only (30 seeds each):\n  ' + rows.join('\n  '));
