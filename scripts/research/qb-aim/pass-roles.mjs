// Flood, smash and screen: which role decides the result after the release.
// Per play, over the seeds: was the ball tipped or deflected, did the target
// form a ball read, did the target get a catch draw, was the target still in
// check-release protection at the throw, and the result (information only).
// ROOT is the base engine (straight-line aim) or the engine with
// route-active.patch (route aim).
// Usage: node pass-roles.mjs ROOT LABEL SEEDS OUT.jsonl
import {loadLab, seedsOf, writeRows} from './lab.mjs';
const [root, label, nSeeds, outFile] = process.argv.slice(2);
const lab = await loadLab(root);
const rows = [];
for (const id of ['flood', 'smash', 'rb_screen']) for (const seed of seedsOf(nSeeds)) {
  const log = [];
  lab.World.prototype.auditDecision = function (type, data) {
    if (['qb_launch', 'receiver_ball_read', 'contest_draw'].includes(type)) log.push({type, t: this.t, data: structuredClone(data)});
  };
  let r;
  try { r = lab.simulate(lab.call(lab.plays.find((p) => p.id === id), seed)); } finally { delete lab.World.prototype.auditDecision; }
  const L = log.find((x) => x.type === 'qb_launch');
  if (!L) { rows.push({label, play: id, seed, threw: false}); continue; }
  const tid = L.data.target_id, after = r.events.filter((e) => e.t >= L.t);
  const tip = after.find((e) => e.type === 'pass_body_tip' || e.type === 'pass_deflected');
  const read = log.find((x) => x.type === 'receiver_ball_read' && x.data.player_id === tid && x.data.estimate);
  const release = r.events.find((e) => e.type === 'protection_release' && e.player_id === tid);
  rows.push({label, play: id, seed, threw: true, target: tid, release_t: L.t,
    target_in_protection_at_throw: !!release && release.t > L.t, target_protection_release_t: release?.t ?? null,
    tipped: !!tip, first_tip_after_release_s: tip ? tip.t - L.t : null,
    target_ball_read: !!read, target_ball_read_after_release_s: read ? read.t - L.t : null,
    target_catch_draw: log.some((x) => x.type === 'contest_draw' && x.data.player_id === tid),
    caught: after.some((e) => e.type === 'catch'), incomplete: after.some((e) => e.type === 'incomplete'),
    intercepted: after.some((e) => e.type === 'interception'), result: r.result.event});
}
writeRows(outFile, rows);
console.log(label, 'rows', rows.length);
