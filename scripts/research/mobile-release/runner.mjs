// Mobile release evaluation (2026-12-12). Runs every play the mobile viewer
// exposes (web/autonomous-playbook.js) on one engine tree, with full
// trajectories for scripts/research/movement-overlap/movement_audit.py.
// The call is always built by the candidate's own viewer builder, so every
// engine gets the same input. An engine that rejects the call is recorded as
// unsupported, never retried with a different call.
// Report: docs/research/MOBILE-RELEASE-EVALUATION-2026-12-12.md
// Usage: node runner.mjs OUT_DIR ENGINE_ID ENGINE_ROOT PROFILE SEEDS SIDES [REPEAT]
//   PROFILE  generic | real | slider_low | slider_high
//   SEEDS    comma list, e.g. 10000,10001
//   SIDES    comma list of side:direction, e.g. right:1,left:-1
//   REPEAT   1 = run each call twice and compare hashes (determinism)
import fs from 'node:fs';
import zlib from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';

const [,, outArg, engineId, engineRoot, profile, seedArg, sideArg, repeat] = process.argv;
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const load = (root, file) => import(pathToFileURL(resolve(root, file)).href);
const {PLAYS, FRONTS, SHELLS, viewerSetupSupported, buildViewerCall} = await load(repo, 'web/autonomous-playbook.js');
const {defensivePhysicalSlot} = await load(repo, 'engine/autonomous/formation-alignment.js');
const {simulateAutonomousPlay} = await load(engineRoot, 'engine/autonomous/simulator.js');
const out = resolve(outArg, `${engineId}-${profile}`);
if (fs.existsSync(out)) throw Error('output exists: ' + out);
fs.mkdirSync(out + '/replays', {recursive: true});
const hash = x => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');

// Exposed slider extremes. The viewer's own ranges: OL, DL, RB 40 to 99; THA 1 to 99.
const SLIDERS = {generic: {}, real: {}, slider_low: {ol: 40, dl: 99, rb: 40, tha: 1}, slider_high: {ol: 99, dl: 40, rb: 99, tha: 99}};
const RATING_NAMES = new Set(['SPD', 'ACC', 'AGI', 'STR', 'AWR', 'RBK', 'IBL', 'PBK', 'BSH', 'PMV', 'FMV', 'TAK', 'BTK', 'ELU', 'BCV', 'TRK', 'PUR', 'CAR', 'PRC', 'CTH', 'CIT', 'THA']);

// Real players from data/ratings.json (Film Room DEN and SEA rosters), best
// overall first, no player used twice. Offense DEN, defense SEA.
const roster = Object.values(JSON.parse(fs.readFileSync(resolve(repo, 'data/ratings.json'))).players);
const OFF_POS = {QB: ['QB'], RB: ['RB'], LT: ['OT', 'G'], RT: ['OT', 'G'], LG: ['G', 'OT'], RG: ['G', 'OT'], C: ['C', 'G'], TE: ['TE'], WR: ['WR'], FB: ['FB', 'RB', 'TE']};
const DEF_POS = {LDE: ['DE', 'LB', 'DT'], RDE: ['DE', 'LB', 'DT'], LDT: ['DT', 'DE'], RDT: ['DT', 'DE'], NT: ['DT', 'DE'], LOLB: ['LB', 'DE'], ROLB: ['LB', 'DE'],
  MIKE: ['LB'], WILL: ['LB'], SAM: ['LB'], LCB: ['CB', 'S'], RCB: ['CB', 'S'], NB: ['CB', 'S'], DIME: ['CB', 'S'], SS: ['S', 'CB'], FS: ['S', 'CB']};
function realProfiles(call, front) {
  const used = new Set(), chosen = {};
  const pick = (team, wants) => {
    for (const pos of wants) {
      const p = roster.filter(x => x.team === team && x.pos === pos && !used.has(x.id)).sort((a, b) => b.ovr - a.ovr || a.id.localeCompare(b.id))[0];
      if (p) { used.add(p.id); return p; }
    }
    throw Error(`no ${team} player for ${wants}`);
  };
  const pass = call.offense.call.concept === 'assigned';
  for (const [team, unit, side] of [['DEN', call.offense, 'O'], ['SEA', call.defense, 'D']]) {
    for (const [slot, id] of Object.entries(unit.lineup)) {
      const old = call.player_profiles[id];
      const wants = side === 'O'
        ? (OFF_POS[slot] ?? (old.personnel_position === 'TE' ? ['TE'] : old.personnel_position === 'FB' ? OFF_POS.FB : OFF_POS.WR))
        : DEF_POS[defensivePhysicalSlot(front, slot)];
      const p = pick(team, wants);
      const ratings = Object.fromEntries(Object.entries(p.ratings).filter(([k]) => RATING_NAMES.has(k)));
      if (pass) for (const k of ['IBL', 'BCV', 'TRK', 'CIT']) delete ratings[k];
      if (!(pass && slot === 'QB' && side === 'O')) delete ratings.THA;
      call.player_profiles[id] = {...old, name: p.name, ratings, physics: {mass: p.physics.mass}};
      chosen[slot] = `${p.short} ${p.pos} ${p.ovr}`;
    }
  }
  return chosen;
}

const sides = sideArg.split(',').map(s => { const [side, dir] = s.split(':'); return {side, direction: Number(dir)}; });
const seeds = seedArg.split(',');
const cells = [];
for (const [concept, , packages] of PLAYS) for (const personnel of packages) for (const [front] of FRONTS) for (const shell of SHELLS)
  if (viewerSetupSupported({concept, personnel, front, shell})) cells.push({concept, personnel, front, shell});
// Smoke runs only: MR_ONLY=concept,concept keeps the first matching cell of each.
if (process.env.MR_ONLY) {
  const only = process.env.MR_ONLY.split(',');
  cells.splice(0, cells.length, ...only.map(c => cells.find(x => x.concept === c)).filter(Boolean));
}

const manifest = {plays: [...new Set(cells.map(c => c.concept))].map(id => ({id})), seeds, sides, profile, sliders: SLIDERS[profile],
  engines: [{id: engineId, root: engineRoot}], cells: cells.length,
  configuration: 'every viewer-exposed concept x package x front x shell; viewer call builder; ball at the 35 (direction 1) or 65 (direction -1)', rows: []};
const terminalTypes = new Set(['tackle', 'touchdown', 'incomplete', 'sack', 'interception', 'out_of_bounds', 'safety', 'whistle']);
const executed = (concept, types, record) => {
  const has = t => types.has(t);
  if (concept === 'jet_sweep') return has('jet_motion_snap') && record.events.some(e => e.type === 'handoff' && /WR3$/.test(e.to ?? ''));
  if (concept === 'pitch') return has('pitch_release');
  if (['inside_zone', 'power_o'].includes(concept)) return record.events.some(e => e.type === 'handoff' && /RB$/.test(e.to ?? ''));
  if (concept === 'rpo') return has('rpo_read') && (has('handoff') || has('throw') || has('sack'));
  if (concept === 'play_action') return has('play_action_fake');
  if (concept === 'rb_screen') return has('screen_release') && (has('throw') || has('sack'));
  return has('throw') || has('sack') || has('throw_away');
};

let n = 0;
for (const cell of cells) for (const {side, direction} of sides) for (const seed of seeds) {
  const setup = {...cell, side, direction, seed, ...SLIDERS[profile]};
  const call = buildViewerCall(setup);
  call.output_mode = 'full';
  const players = profile === 'real' ? realProfiles(call, cell.front) : null;
  const key = [cell.concept, cell.personnel, cell.front, cell.shell, side, direction].join('|');
  const row = {play: key, ...cell, side, direction, family: cell.concept, seed: Number(seed), engine: engineId, profile, call_sha256: hash(call)};
  const file = `replays/${engineId}-${profile}-${key.replaceAll('|', '_')}-${seed}.json`;
  try {
    let native;
    const t0 = performance.now();
    const record = simulateAutonomousPlay(structuredClone(call), {inspect: r => native = r.trajectories});
    row.wall_ms = Math.round(performance.now() - t0);
    row.status = record.status;
    row.kernel = record.diagnostics?.scrimmage_kernel ?? 'ordinary';
    row.reconciliation_ok = record.diagnostics?.reconciliation?.ok ?? null;
    row.reconciliation_problems = record.diagnostics?.reconciliation?.problems ?? null;
    row.outcome = record.result;
    row.failure = record.failure ?? null;
    const types = new Set((record.events ?? []).map(e => e.type));
    row.simulation_failure_event = types.has('simulation_failure');
    row.concept_executed = executed(cell.concept, types, record);
    row.terminal_t = Math.max(0, ...(record.events ?? []).filter(e => terminalTypes.has(e.type)).map(e => e.t ?? 0));
    row.result_sha256 = hash({result: record.result, events: record.events, status: record.status, failure: record.failure});
    if (repeat === '1') {
      const again = simulateAutonomousPlay(structuredClone(call));
      row.repeat_identical = row.result_sha256 === hash({result: again.result, events: again.events, status: again.status, failure: again.failure});
    }
    if (players && seed === seeds[0] && side === sides[0].side) row.players = players;
    const t = record.trajectory;
    if (record.status === 'complete' && t?.frames?.length && t.roster.length === 22) {
      fs.writeFileSync(out + '/' + file + '.gz', zlib.gzipSync(JSON.stringify({input: call, result: record, native_player_trajectories: native ?? null},
        (_, v) => ArrayBuffer.isView(v) ? Array.from(v) : v)));
      row.path = file;
      row.frames = t.frames.length;
    } else if (record.status === 'complete') row.status = 'complete_without_trajectory';
  } catch (e) {
    row.status = /supported|unknown|requires|invalid|must be|not used/i.test(e.message) ? 'unsupported' : 'execution failure';
    row.error = String(e.stack ?? e).split('\n').slice(0, 3).join(' | ');
  }
  manifest.rows.push(row);
  if (++n % 100 === 0) { fs.writeFileSync(out + '/coverage.json', JSON.stringify(manifest)); console.log(engineId, profile, n); }
}
fs.writeFileSync(out + '/coverage.json', JSON.stringify(manifest));
console.log('done', engineId, profile, manifest.rows.length);
