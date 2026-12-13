// Does the unified defensive_run_read event mean a local run recognition?
// Nickel viewer calls on the unified executor. It must never fire on a pass,
// RPO or play-action call, nor after a fumble or interception; on inside
// zone it must name a defender, and we count events reported before the
// runner physically held the ball (a belief formed at the mesh).
// Usage: node event-validity.mjs
import { buildViewerCall } from '../../../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../../../engine/autonomous/simulator.js';

const SHELLS = ['man', 'zone', 'man_blitz', 'zone_blitz'];
const out = {};
for (const concept of ['inside_zone', 'slant_flat', 'curls', 'four_verticals', 'rb_screen', 'rpo', 'play_action']) {
  const s = out[concept] = { plays: 0, unified: 0, events: 0, before_runner_held_ball: 0, after_fumble_or_interception: 0, non_defender: 0, fumbles: 0, interceptions: 0, completions: 0 };
  for (let i = 0; i < 40; i++) {
    let run = null;
    const record = simulateAutonomousPlay(buildViewerCall({ concept, front: 'nickel_over', seed: String(30000 + i), shell: SHELLS[i % 4], side: i % 2 ? 'left' : 'right' }), { inspect: (r) => { run = r; } });
    s.plays++;
    if (record.diagnostics.scrimmage_kernel?.startsWith('unified')) s.unified++;
    const ev = run.events;
    const handoff = ev.find((e) => e.type === 'handoff')?.t ?? Infinity;
    const turnover = ev.find((e) => e.type === 'fumble' || e.type === 'interception')?.t ?? Infinity;
    if (ev.some((e) => e.type === 'fumble')) s.fumbles++;
    if (ev.some((e) => e.type === 'interception')) s.interceptions++;
    if (ev.some((e) => e.type === 'catch')) s.completions++;
    for (const e of ev.filter((x) => x.type === 'defensive_run_read')) {
      s.events++;
      if (e.t < handoff) s.before_runner_held_ball++;
      if (e.t > turnover) s.after_fumble_or_interception++;
      if (!e.player_id?.startsWith('D.')) s.non_defender++;
    }
  }
}
console.log(JSON.stringify(out, null, 1));
