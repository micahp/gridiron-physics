// Which ratings change a real play? Real Legendary Picks calls and ratings.
// One rating of one position group goes to 5 and then to 95. Nothing else
// changes. A rating is "live" when the events or the result differ.
// Usage: node scripts/research/rating-use-audit.mjs CALLS.json RATINGS.json [GROUP...]
// CALLS: engine calls from a Legendary Picks game record. RATINGS: its
// player rating file. Output: one JSON line for each group and rating.
import { readFileSync } from 'node:fs';
import { simulateAutonomousPlay } from '../../engine/autonomous/simulator.js';
import { personnelPosition, defensivePersonnelPosition } from '../../engine/autonomous/formation-alignment.js';

const [callsPath, ratingsPath, ...only] = process.argv.slice(2);
const players = JSON.parse(readFileSync(ratingsPath, 'utf8')).players;
const all = JSON.parse(readFileSync(callsPath, 'utf8')).filter((c) => c.assignments);
const GROUPS = { QB: /^QB$/, RB: /^RB\d?$/, WR_TE: /^(WR|TE)\d?$/, OL: /^(LT|LG|C|RG|RT)$/, DL: /^(LEDGE|REDGE|LDT|RDT)$/, LB_DB: /^(MLB|WLB|SLB|NB|LCB|RCB|SS|FS)$/ };
// The same filter as the Legendary Picks bridge (_scrimmage_ratings).
const ACCEPTED = ['SPD', 'ACC', 'AGI', 'STR', 'AWR', 'RBK', 'IBL', 'PBK', 'BSH', 'PMV', 'FMV', 'TAK', 'BTK', 'ELU', 'BCV', 'TRK', 'PUR', 'CAR', 'PRC', 'CTH', 'CIT', 'THA'];
const concept = (c) => c.offense.call.concept;
const sample = [];
for (const name of new Set(all.map(concept))) {
  const rows = all.filter((c) => concept(c) === name), n = name === 'assigned' ? 16 : 4;
  for (let i = 0; i < Math.min(n, rows.length); i++) sample.push(rows[Math.floor(i * rows.length / n)]);
}
function ratingsFor(call, id) {
  const pass = concept(call) === 'assigned', out = {};
  for (const [name, value] of Object.entries(players[id].ratings)) {
    if (!ACCEPTED.includes(name)) continue;
    if (name === 'THA' && (!pass || id !== call.offense.lineup.QB)) continue;
    if (pass && ['IBL', 'BCV', 'TRK', 'CIT'].includes(name)) continue;
    out[name] = value;
  }
  return out;
}
function run(call, group, rating, value) {
  const { player_profile_ids, player_profiles_sha256, ...input } = structuredClone(call);
  input.player_profiles = {};
  let used = false;
  for (const side of ['offense', 'defense']) for (const [slot, id] of Object.entries(call[side].lineup)) {
    const ratings = ratingsFor(call, id);
    if (GROUPS[group].test(slot) && rating in ratings) { ratings[rating] = value; used = true; }
    input.player_profiles[id] = { ratings, physics: { mass: players[id].physics.mass },
      personnel_position: side === 'offense' ? personnelPosition(call.offense.formation, slot) : defensivePersonnelPosition(call.defense.call.front, slot) };
  }
  return used ? simulateAutonomousPlay(input) : null;
}
const same = (a, b) => JSON.stringify([a.result, a.events]) === JSON.stringify([b.result, b.events]);
for (const group of only.length ? only : Object.keys(GROUPS)) for (const rating of ACCEPTED) {
  const row = { group, rating, run: [0, 0], pass: [0, 0] };
  for (const call of sample) {
    const kind = concept(call) === 'assigned' ? 'pass' : 'run';
    if (row[kind][0] >= 2) continue; // proven live for this family
    const low = run(call, group, rating, 5);
    if (!low) continue;
    if (low.status !== 'complete') throw Error(`${group} ${rating}: ${JSON.stringify(low.failure)}`);
    row[kind][1]++;
    if (!same(low, run(call, group, rating, 95))) row[kind][0]++;
  }
  console.log(JSON.stringify(row));
}
