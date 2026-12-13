// Pass-protection geometry from whole-play-trace.mjs outputs (2026-12-11),
// read-only. Snap to throw (or sack/end): rusher access to the QB, pocket
// width and depth, line spacing and blocker drift. Positions are 0.05 s samples.
// Usage: node protection-geometry.mjs TRACE.json [...]
import { readFileSync } from 'node:fs';

const OL = ['LT', 'LG', 'C', 'RG', 'RT'], YD = .9144, r2 = v => v == null ? null : +v.toFixed(2);
for (const file of process.argv.slice(2)) {
  const trace = JSON.parse(readFileSync(file, 'utf8'));
  for (const x of trace.executions) {
    const id = Object.fromEntries(Object.entries(x.slots).map(([k, s]) => [s.slot, k]));
    const defense = Object.keys(x.slots).filter(k => x.slots[k].team === 'defense');
    const s0 = x.samples[0], c0 = s0.p[id.C], dir = Math.sign(s0.p[id.QB][0] - c0[0]) * -1;
    const end = x.events.find(e => ['throw', 'sack'].includes(e.type)) ?? x.events.at(-1);
    const pre = x.samples.filter(s => s.t <= end.t);
    const depth = p => (p[0] - c0[0]) * -dir / YD, lat = (p, q) => Math.abs(p[1] - q[1]);
    let qbMin = Infinity, pressureAt = null, crowdTicks = 0, minGapSum = 0;
    for (const s of pre) {
      const qb = s.p[id.QB];
      for (const d of defense) { if (s.p[d][4]) continue; const m = Math.hypot(s.p[d][0] - qb[0], s.p[d][1] - qb[1]);
        qbMin = Math.min(qbMin, m); if (m < 2 * YD && pressureAt == null) pressureAt = s.t; }
      const gaps = OL.slice(1).map((slot, i) => Math.hypot(s.p[id[slot]][0] - s.p[id[OL[i]]][0], s.p[id[slot]][1] - s.p[id[OL[i]]][1]));
      minGapSum += Math.min(...gaps); if (gaps.some(g => g < 1.0)) crowdTicks++;
    }
    const last = pre.at(-1), qb = last.p[id.QB];
    const ol = OL.map(slot => last.p[id[slot]]);
    const free = defense.filter(d => !last.p[d][3] && !last.p[d][4] && Math.hypot(last.p[d][0] - qb[0], last.p[d][1] - qb[1]) < 3 * YD).map(d => x.slots[d].slot);
    const drift = OL.map(slot => lat(last.p[id[slot]], s0.p[id[slot]]) / YD);
    console.log(JSON.stringify({ play: trace.play_id, executor: x.executor, end: `${end.type}@${end.t}`, result: `${x.result.event} ${x.result.yards_gained.toFixed(1)}`,
      qb_min_defender_m: r2(qbMin), first_defender_within_2yd_s: pressureAt, free_rushers_within_3yd_at_end: free,
      pocket_width_yd_at_end: r2((Math.max(...ol.map(p => p[1])) - Math.min(...ol.map(p => p[1]))) / YD),
      ol_mean_depth_yd_at_end: r2(ol.reduce((a, p) => a + depth(p), 0) / 5), qb_depth_yd_at_end: r2(depth(qb)),
      ol_mean_lateral_drift_yd: r2(drift.reduce((a, b) => a + b, 0) / 5), mean_min_adjacent_ol_gap_m: r2(minGapSum / pre.length),
      share_samples_adjacent_ol_under_1m: r2(crowdTicks / pre.length) }));
  }
}
