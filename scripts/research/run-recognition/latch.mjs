// After a defender recognizes the runner (role pursuit on O.RB), does he
// keep run behavior while the runner still carries the ball, or does his
// role fall back to the pre-snap assignment? Unified executor, the 40 calls
// of compare.mjs. Reporting hooks only. Usage: node latch.mjs
import { World } from '../../../engine/world.js';
import { runBoth } from './compare.mjs';

let T = null;
const audit = World.prototype.auditDecision;
World.prototype.auditDecision = function (type, d) {
  if (T && type === 'local_role_dispatch' && d.player_id?.startsWith('D.')) {
    const carrying = this.ball.holder?.id === 'O.RB' && this.ball.state === 'held';
    const s = T.get(d.player_id) ?? { recognized: null, after: 0, reverted: 0, firstRevert: null, kinds: {} };
    T.set(d.player_id, s);
    if (d.role === 'pursuit' && d.target_id === 'O.RB') s.recognized ??= this.t;
    else if (s.recognized != null && carrying) {
      s.reverted++; s.firstRevert ??= this.t;
      s.kinds[d.known_kind] = (s.kinds[d.known_kind] ?? 0) + 1;
    }
    if (s.recognized != null && carrying) s.after++;
  }
  return audit?.call(this, type, d);
};

const intents = {};
let recognizers = 0, reverters = 0, after = 0, reverted = 0;
const kinds = {}, perPlay = [];
for (let i = 0; i < 40; i++) {
  T = new Map();
  const { record, unified } = runBoth(i);
  const states = T; T = null;
  let playRev = 0;
  for (const [id, s] of states) {
    if (s.recognized == null) continue;
    recognizers++; after += s.after; reverted += s.reverted;
    if (s.reverted) { reverters++; playRev++; }
    for (const [k, n] of Object.entries(s.kinds)) kinds[k] = (kinds[k] ?? 0) + n;
    // Intents chosen after the first fall-back while the play was live.
    if (s.firstRevert != null) for (const e of unified.events) if (e.type === 'decision' && e.player_id === id && e.t >= s.firstRevert) intents[e.assignment] = (intents[e.assignment] ?? 0) + 1;
  }
  perPlay.push({ i, yards: record.result?.yards_gained, td: !!record.result?.is_touchdown, reverting_defenders: playRev });
}
for (const p of perPlay) console.log(JSON.stringify(p));
const td = perPlay.filter((p) => p.td), long = perPlay.filter((p) => !p.td && p.yards >= 10), short = perPlay.filter((p) => p.yards < 10);
const mean = (a) => (a.reduce((x, p) => x + p.reverting_defenders, 0) / Math.max(1, a.length)).toFixed(1);
console.log('SUMMARY ' + JSON.stringify({
  recognizing_defenders: recognizers, of_which_fell_back_while_runner_carried: reverters,
  dispatches_after_recognition_while_carried: after, of_which_assignment_role: reverted,
  knowledge_at_fall_back: kinds, intents_after_fall_back: intents,
  mean_reverting_defenders: { touchdown_plays: mean(td), gain_10_plus: mean(long), under_10: mean(short) },
}));
