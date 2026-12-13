// Free-protector audit (mechanism A, 2026-12-11), read-only, from
// whole-play-trace.mjs outputs. Snap to throw (or sack/end), for each pass
// protector while not engaged: his protection target, whether that target is
// held by a teammate (physics truth, diagnostic only), whether the held target
// is in his grip range, free defensive linemen meanwhile, and grip-range contacts.
// Usage: node free-protector-audit.mjs TRACE.json [EXECUTOR_INDEX]
import { readFileSync } from 'node:fs';

const [file, which] = process.argv.slice(2);
const trace = JSON.parse(readFileSync(file, 'utf8'));
const DL = new Set(['LEDGE', 'LDT', 'RDT', 'REDGE', 'NT']), GRIP = .15, YD = .9144, r2 = v => v == null ? null : +v.toFixed(2);
for (const [k, x] of trace.executions.entries()) {
  if (which != null && k !== +which) continue;
  const slot = id => x.slots[id]?.slot ?? id, team = id => x.slots[id]?.team;
  const blockers = Object.keys(x.slots).filter(id => x.slots[id].team === 'offense' && x.slots[id].task?.kind === 'block');
  const end = x.events.find(e => ['throw', 'sack'].includes(e.type)) ?? x.events.at(-1);
  const snap = x.events.find(e => e.type === 'snap')?.t ?? 0;
  const pre = x.samples.filter(s => s.t >= snap && s.t <= end.t), dt = x.samples[1].t - x.samples[0].t;
  const targets = x.decisions.filter(d => d.why.some(w => w.type === 'protection_target'));
  const targetAt = (id, t) => targets.filter(d => d.id === id && d.t <= t + 1e-9).at(-1)?.why.find(w => w.type === 'protection_target')?.target_id ?? null;
  const out = {};
  for (const id of blockers) {
    const a = out[slot(id)] = { free_s: 0, target_held_by_teammate_s: 0, no_target_s: 0, free_rusher_in_grip_s: 0, held_target_in_grip_s: 0, free_rushers_while_target_held: {}, targets: {}, missed_grips: [], engagements: 0 };
    for (const s of pre) {
      const me = s.p[id]; if (me[3]) continue;
      a.free_s += dt;
      const tg = targetAt(id, s.t);
      if (!tg) { a.no_target_s += dt; continue; }
      const held = s.p[tg][3];
      const key = slot(tg) + (held ? ` held by ${slot(held)}` : ' free');
      a.targets[key] = r2((a.targets[key] ?? 0) + dt);
      if (held && team(held) === 'offense') {
        a.target_held_by_teammate_s += dt;
        if (Math.hypot(s.p[tg][0] - me[0], s.p[tg][1] - me[1]) - x.radius[tg] - x.radius[id] <= GRIP) a.held_target_in_grip_s += dt;
        for (const d of Object.keys(x.slots).filter(q => team(q) === 'defense' && DL.has(slot(q)) && !s.p[q][3] && !s.p[q][4]))
          a.free_rushers_while_target_held[slot(d)] = r2((a.free_rushers_while_target_held[slot(d)] ?? 0) + dt);
      }
      for (const d of Object.keys(x.slots).filter(q => team(q) === 'defense' && !s.p[q][3] && !s.p[q][4])) {
        const gap = Math.hypot(s.p[d][0] - me[0], s.p[d][1] - me[1]) - x.radius[d] - x.radius[id];
        if (gap <= GRIP && d !== tg) { a.free_rusher_in_grip_s += dt; if (a.missed_grips.at(-1)?.rusher !== slot(d)) a.missed_grips.push({ t: s.t, rusher: slot(d), target: slot(tg) }); break; }
      }
    }
    a.engagements = x.engagements.filter(e => e.id === id && e.kind === 'engage').map(e => `${e.t} ${slot(e.to)}`);
    for (const f of ['free_s', 'target_held_by_teammate_s', 'no_target_s', 'free_rusher_in_grip_s', 'held_target_in_grip_s']) a[f] = r2(a[f]);
  }
  console.log(JSON.stringify({ play: trace.play_id, executor: x.executor, end: `${end.type}@${end.t}`, protectors: out }));
}
