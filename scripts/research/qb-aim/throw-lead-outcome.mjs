// Outcomes before and after change 3, for information only: the QB does not
// control catches or yards. Same calls and seeds for both engines.
// Usage: node throw-lead-outcome.mjs BEFORE_ROOT AFTER_ROOT SEEDS OUT.jsonl PART PARTS
import {loadLab, partOf, seedsOf, kernelOf, writeRows} from './lab.mjs';
const [A, B, nSeeds, outFile, part, parts] = process.argv.slice(2);
const lab = await loadLab(A);
const engines = {before: lab.simulate, after: (await loadLab(B)).simulate};
// Closest horizontal approach of the ball to the throw target while the ball is in the air.
function miss(r) {
  const th = r.events.find((e) => e.type === 'throw'); if (!th) return null;
  const end = r.events.find((e) => e.t > th.t && ['catch', 'incomplete', 'interception', 'pass_deflected', 'pass_body_tip', 'catch_contest'].includes(e.type));
  const t = r.trajectory, i = t.roster.findIndex((p) => p.id === th.target_id), ball = t.roster.length * 6; if (i < 0) return null;
  let best = Infinity;
  for (let k = 0; k < t.frames.length; k++) {
    const time = t.t0 + k / t.hz; if (time < th.t) continue; if (end && time > end.t + 1e-9) break;
    const f = t.frames[k]; best = Math.min(best, Math.hypot(f[ball] - f[i * 6], f[ball + 1] - f[i * 6 + 1]));
  }
  return Number.isFinite(best) ? best : null;
}
const rows = [];
for (const play of partOf(lab.plays, part, parts)) for (const seed of seedsOf(nSeeds)) for (const [eng, run] of Object.entries(engines)) {
  let r; try { r = run(lab.call(play, seed)); } catch (e) { rows.push({play: play.id, seed, eng, error: e.message}); continue; }
  const th = r.events.find((e) => e.type === 'throw');
  rows.push({play: play.id, seed, eng, path: kernelOf(r), status: r.status, result: r.result?.event, yards: r.result?.yards_gained,
    threw: !!th, target: th?.target_id ?? null, throw_t: th?.t ?? null,
    caught: r.events.some((e) => e.type === 'catch'), intercepted: r.events.some((e) => e.type === 'interception'), miss: miss(r)});
}
writeRows(outFile, rows);
console.log('part', part, 'rows', rows.length, 'errors', rows.filter((r) => r.error).length);
