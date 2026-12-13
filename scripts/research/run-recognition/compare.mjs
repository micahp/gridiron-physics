// Run recognition, unified versus split executor, on the same 40 viewer
// calls (nickel over inside zone, 4 shells, both sides). 2026-12-12.
// Both measures are the defensive_run_read event: a defender's first local
// recognition that the runner carries the ball. Usage: node compare.mjs
import { buildViewerCall } from '../../../web/autonomous-playbook.js';
import { simulateAutonomousPlay, scenarioFromCall } from '../../../engine/autonomous/simulator.js';
import { validatePlayInput } from '../../../engine/autonomous/schema.js';
import { simulateInsideZone } from '../../../engine/autonomous-run.js';

export const SHELLS = ['man', 'zone', 'man_blitz', 'zone_blitz'];
export const setupFor = (i) => ({ front: 'nickel_over', concept: 'inside_zone', personnel: '11', seed: String(20000 + i), shell: SHELLS[i % 4], side: i % 2 ? 'left' : 'right' });
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

export function runBoth(i) {
  const call = buildViewerCall(setupFor(i));
  let unified = null;
  const record = simulateAutonomousPlay(call, { inspect: (run) => { unified = run; } });
  const split = simulateInsideZone(scenarioFromCall(validatePlayInput(call)).config);
  return { call, record, unified, split };
}

function summary(run, yards, td) {
  const handoff = run.events.find((e) => e.type === 'handoff')?.t;
  const reads = run.events.filter((e) => e.type === 'defensive_run_read');
  return { yards, td, readers: reads.length, delay: med(reads.map((e) => e.t - handoff)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [];
  for (let i = 0; i < 40; i++) {
    const { record, unified, split } = runBoth(i);
    rows.push({ i, setup: setupFor(i),
      unified: summary(unified, record.result?.yards_gained ?? null, !!record.result?.is_touchdown),
      split: summary(split, split.terminal?.yards_gained ?? null, split.terminal?.reason === 'touchdown') });
  }
  for (const r of rows) console.log(JSON.stringify(r));
  const agg = (k) => ({ plays: rows.length, touchdowns: rows.filter((r) => r[k].td).length,
    median_yards: med(rows.map((r) => r[k].yards)), median_readers: med(rows.map((r) => r[k].readers)),
    median_first_to_read_s: med(rows.map((r) => r[k].delay)) });
  console.log('SUMMARY ' + JSON.stringify({ unified: agg('unified'), split: agg('split') }));
}
