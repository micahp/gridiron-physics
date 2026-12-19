// The 2026-12-01 four-engine 1,000-call aggregation, ported verbatim from
// .github/workflows/four-engine-1000-call.yml (b6a86f03) to read benchmark
// records instead of live results. Used to check the rerun against the
// ledger's recorded table (FOOTBALL-ENGINE-CONFIGURATION-LEDGER-2026-12-01.md).
export const RECORDED = {
  '2e8b5a5c': { clean: 995, mean_yards: 7.019, off_td: 26, def_td: 1, loss: 212, zero: 533, positive: 250, first_down_gain: 123, penalty_flag: 130, targets: 738, catches: 199, sacks: 0, off_fumbles: 1, off_fumbles_lost: 1, interceptions: 13, turnover: 14, carry: 250, failed_contests: 37, failed_contest_incomplete_plays: 31, unattributed_turnovers: 0 },
  '0fb22006': { clean: 1000, mean_yards: 10.084, off_td: 61, def_td: 5, loss: 90, zero: 463, positive: 447, first_down_gain: 229, penalty_flag: 175, targets: 654, catches: 198, sacks: 79, off_fumbles: 3, off_fumbles_lost: 2, interceptions: 10, turnover: 12, carry: 250, failed_contests: 50, failed_contest_incomplete_plays: 27, unattributed_turnovers: 0 },
  '80f0f545': { clean: 1000, mean_yards: 6.902, off_td: 18, def_td: 3, loss: 79, zero: 470, positive: 451, first_down_gain: 147, penalty_flag: 181, targets: 663, catches: 198, sacks: 68, off_fumbles: 4, off_fumbles_lost: 2, interceptions: 14, turnover: 16, carry: 250, failed_contests: 47, failed_contest_incomplete_plays: 24, unattributed_turnovers: 0 },
  '992b2ace': { clean: 1000, mean_yards: 8.951, off_td: 11, def_td: 5, loss: 62, zero: 329, positive: 609, first_down_gain: 211, penalty_flag: 269, targets: 680, catches: 357, sacks: 49, off_fumbles: 9, off_fumbles_lost: 7, interceptions: 15, turnover: 21, carry: 250, failed_contests: 70, failed_contest_incomplete_plays: 28, unattributed_turnovers: 0 },
};

export function reduce(records, scenarios) {
  const concepts = ['inside_zone', 'slant_flat', 'curls', 'four_verticals'];
  const empty = () => ({ attempted: 0, clean: 0, invalid: 0, yard_sum: 0, off_td: 0, def_td: 0, loss: 0, zero: 0, positive: 0, first_down_gain: 0, turnover: 0, interceptions: 0, off_fumbles: 0, off_fumbles_lost: 0, targets: 0, catches: 0, throwaways: 0, sacks: 0, carry: 0, failed_contests: 0, failed_contest_incomplete_plays: 0, penalty_flag: 0, unattributed_turnovers: 0 });
  const all = empty(), byConcept = Object.fromEntries(concepts.map((c) => [c, empty()])), issues = {};
  for (const rec of records) {
    const s = scenarios.get(rec.id), call = s.input, concept = s.meta.concept;
    const groups = [all, byConcept[concept]];
    const O = new Set(Object.values(call.offense.lineup)), D = new Set(Object.values(call.defense.lineup));
    const add = (k, v = 1) => groups.forEach((g) => (g[k] += v));
    add('attempted');
    const events = rec.events ?? [], r = rec.result, types = events.map((e) => e.type), problems = [];
    if (rec.status === 'execution_failure') problems.push('exception');
    if (rec.status !== 'complete' || !r) problems.push('incomplete');
    if (rec.reconciliation?.ok !== true) problems.push('unreconciled');
    if (types.filter((t) => t === 'whistle').length !== 1 || types.at(-1) !== 'whistle') problems.push('whistle_order');
    if (!types.includes('snap') || !types.includes('snap_receive') || types.indexOf('snap_receive') <= types.indexOf('snap')) problems.push('snap_order');
    if (!Number.isFinite(r?.yards_gained)) problems.push('invalid_gain');
    if (problems.length) { add('invalid'); for (const p of problems) issues[p] = (issues[p] ?? 0) + 1; continue; }
    add('clean'); add('yard_sum', r.yards_gained);
    const retained = r.possession_team === call.offense.team, turnover = !retained, td = r.is_touchdown === true, penalty = events.some((e) => /penalty|interference|^flag$/.test(e.type));
    if (td) add(retained ? 'off_td' : 'def_td');
    if (r.yards_gained < 0) add('loss'); else if (r.yards_gained === 0) add('zero'); else add('positive');
    if (retained && !td && !penalty && r.yards_gained >= call.situation.yards_to_go) add('first_down_gain');
    if (penalty) add('penalty_flag'); if (turnover) add('turnover');
    const throws = events.filter((e) => e.type === 'throw'), catches = events.filter((e) => e.type === 'catch'), ints = events.filter((e) => e.type === 'interception'), fumbles = events.filter((e) => e.type === 'fumble'), recoveries = events.filter((e) => e.type === 'fumble_recovery');
    for (const e of throws) if (O.has(e.target_id)) add('targets');
    for (const e of catches) if (O.has(e.player_id)) add('catches');
    if (events.some((e) => e.type === 'throw_away')) add('throwaways');
    if (r.event === 'sack' || events.some((e) => e.type === 'sack')) add('sacks');
    const give = events.find((e) => e.type === 'handoff'), scramble = events.find((e) => e.type === 'quarterback_state' && e.state === 'carry' && e.reason === 'crossed_line');
    if (give && O.has(give.to)) add('carry');
    else if (scramble && !throws.length) add('carry');
    else if (concept === 'inside_zone' && O.has(r.carrier_id) && !throws.length && !events.some((e) => e.type === 'sack')) add('carry');
    const incompleteActors = new Set();
    for (const e of events.filter((e) => e.type === 'catch_contest' && O.has(e.player_id)))
      if (!catches.some((c) => c.player_id === e.player_id && c.t === e.t)) { add('failed_contests'); if (r.event === 'incomplete' && !catches.length && !ints.length && !penalty) incompleteActors.add(e.player_id); }
    if (incompleteActors.size) add('failed_contest_incomplete_plays');
    let attributed = false;
    for (const e of ints) { add('interceptions'); if (turnover && !attributed) attributed = true; }
    for (const e of fumbles) if (O.has(e.fumbler_id)) {
      add('off_fumbles'); const rec2 = recoveries.find((z) => z.fumbler_id === e.fumbler_id && z.t >= e.t);
      const lost = rec2 ? D.has(rec2.recoverer_id) : r.fumble?.fumbler_id === e.fumbler_id && r.fumble?.recovery_side === 'D';
      if (lost) { add('off_fumbles_lost'); if (turnover && !attributed) attributed = true; }
    }
    if (turnover && !attributed) add('unattributed_turnovers');
  }
  const summarize = (g) => ({ ...g, mean_yards: g.clean ? Math.round((g.yard_sum / g.clean) * 1000) / 1000 : null });
  return { all: summarize(all), concepts: Object.fromEntries(Object.entries(byConcept).map(([k, g]) => [k, summarize(g)])), issues };
}
