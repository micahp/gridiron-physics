// For plays whose result changed with the run-latch repair: who tackled,
// and each defender's intent sequence after the handoff. Run once per
// engine version and diff. Usage: node outcome-diff.mjs 7 20 36 24
import { runBoth } from './compare.mjs';

for (const i of process.argv.slice(2).map(Number)) {
  const { record, unified } = runBoth(i);
  const ev = unified.events, handoff = ev.find((e) => e.type === 'handoff')?.t ?? 0;
  const contact = ev.filter((e) => ['tackle_contact', 'tackle', 'broken_tackle', 'tackle_attempt'].includes(e.type))
    .map((e) => `${e.type}:${e.tackler_id ?? e.player_id ?? e.defender_id ?? '?'}@${e.t.toFixed(2)}`);
  console.log(`\n## Play ${i}: ${record.result?.is_touchdown ? 'touchdown' : record.result?.event} ${record.result?.yards_gained?.toFixed(1)} yd, whistle ${ev.find((e) => e.type === 'whistle')?.t.toFixed(2)} s`);
  console.log('contact: ' + (contact.join(' ') || 'none'));
  const seq = new Map();
  for (const e of ev) if (e.type === 'decision' && e.player_id?.startsWith('D.') && e.t >= handoff) {
    const s = seq.get(e.player_id) ?? []; if (s.at(-1)?.[1] !== e.assignment) s.push([e.t, e.assignment]); seq.set(e.player_id, s);
  }
  for (const [id, s] of [...seq].sort()) console.log(`${id}: ${s.map(([t, a]) => `${t.toFixed(2)} ${a}`).join(' > ')}`);
}
