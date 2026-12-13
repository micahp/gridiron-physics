// Film Room second-game evaluation (2026-12-12): every spot-gate failure of a
// built game, with the facts used to classify it. Same expected spot and
// tolerance as test/validate.mjs. Usage: node classify.mjs GAME.json > OUT.jsonl
import {readFileSync} from 'node:fs';
import {simulateGame} from '../../../engine/game.js';
const game = JSON.parse(readFileSync(process.argv[2]));
const res = simulateGame(game);
for (let i = 0; i < game.plays.length; i++) {
  const S = game.plays[i], r = res[i];
  if (!r) continue;
  let expect = null;
  if (['run', 'scramble', 'complete', 'sack', 'kneel'].includes(S.kind) && !S.td) expect = S.los + S.dir * (S.gain ?? 0);
  if (S.kind === 'int' || (['punt', 'kickoff'].includes(S.kind) && S.returner && !S.fairCatch && !S.touchback)) expect = S.end;
  if (S.kind === 'punt' && (S.fairCatch || S.oob)) expect = S.land;
  if (expect == null) continue;
  const tol = /out_of_bounds/.test(r.end.reason) ? 1.5 : 1.0;
  const carrier = r.roster.find((p) => p.id === r.carrierId);
  const fwd = S.dir * (carrier && carrier.team !== S.off ? -1 : 1);
  const wrap = r.events.find((e) => e.type === 'wrapped');
  console.log(JSON.stringify({
    i, id: S.id, kind: S.kind, reason: r.end.reason, expected: expect, legal: r.end.x, physical: r.end.physical?.x,
    error: r.end.x - expect, pass: Math.abs(r.end.x - expect) <= tol,
    // + = past the recorded spot in the carrier's direction, - = short of it
    past_yd: (r.end.x - expect) * fwd, driven_back_yd: r.end.physical ? (r.end.x - r.end.physical.x) * fwd : null,
    wrap_t: wrap?.t ?? null, yac: S.yac ?? null, beyond_goal: (fwd > 0 ? r.end.x > 100 : r.end.x < 0) && !S.td,
    text: S.text.slice(0, 120),
  }));
}
