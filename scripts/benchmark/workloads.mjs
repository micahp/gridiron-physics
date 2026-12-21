// Registered benchmark workloads. Each builder runs ONCE against a pinned
// fixture tree and returns complete serializable scenarios; every engine then
// replays the same frozen bytes (freeze.mjs). A builder never selects seeds by
// outcome: seed lists are fixed ranges or recorded historical witnesses.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { snapshot } from './snapshot.mjs';
import { revision, treeDir, readJson, CACHE as CACHE_DIR } from './lib.mjs';

const imp = (root, f) => import(pathToFileURL(path.join(root, f)).href);
const root = (label) => { snapshot(label); return treeDir(revision(label).sha); };

// Historical four-engine 1,000-call workload, verbatim from
// .github/workflows/four-engine-1000-call.yml at b6a86f03 (2026-12-01).
async function historical1000() {
  const fx = root('X-frozen-fixtures-1cb375c6');
  const { buildSampleCall } = await imp(fx, 'test/autonomous-fixtures.mjs');
  const { exampleAssignments, exampleRunAssignments } = await imp(fx, 'engine/autonomous/example-assignments.js');
  const concepts = ['inside_zone', 'slant_flat', 'curls', 'four_verticals'], calls = [];
  for (let ci = 0; ci < 4; ci++) for (let i = 0; i < 250; i++) {
    const concept = concepts[ci], run = ci === 0, cell = (i + 2 * ci) % 8, seed = String(20000 + Math.floor(i / 8));
    const shell = cell & 1 ? 'zone' : 'man', direction = cell & 2 ? 'right' : 'left', field = cell & 4 ? -1 : 1;
    const c = buildSampleCall({ family: run ? 'run' : 'pass', concept: run ? 'inside_zone' : 'assigned', direction, snap_type: run ? 'under_center' : 'shotgun', coverage: shell === 'man' ? 'cover_1' : 'cover_3' });
    c.play_id = [concept, shell, direction, field, seed].join(':'); c.seed = seed; c.situation.offense_direction = field; c.situation.yardline_100 = field === 1 ? 45 : 55;
    c.assignments = run ? exampleRunAssignments(direction) : exampleAssignments(concept, shell, direction); c.output_mode = 'result_only';
    calls.push({ concept, call: c });
  }
  // The historical fixture hash is sha256 of JSON.stringify(calls), not canonical JSON.
  const historical = createHash('sha256').update(JSON.stringify(calls)).digest('hex');
  const expected = 'd774804bfdbd2521b22696848681aaca9dc84a1c12338e36ae0b1281da232742';
  if (historical !== expected) throw new Error(`historical-1000 fixture hash ${historical} != recorded ${expected}`);
  return { verification: { historical_fixture_sha256: historical, matches_recorded: true, source: 'b6a86f03:.github/workflows/four-engine-1000-call.yml' },
    scenarios: calls.map(({ concept, call }) => ({ id: call.play_id, adapter: 'autonomous', input: call,
      meta: { concept, family: concept === 'inside_zone' ? 'run' : 'pass', seed: call.seed, shell: call.play_id.split(':')[1], side: call.play_id.split(':')[2], direction: call.situation.offense_direction } })) };
}

// Every viewer-exposed play: concept x package x front x shell, built by the
// viewer's own call builder at FIXTURE revision. mobile-matrix-v1 is the
// 2026-12-12 matrix (07c2f44, 504 cells x seeds 10000-10003, right side,
// direction 1, generic ratings), verified against its recorded call hashes.
async function mobileMatrix(fixtureLabel, historicalCoverage) {
  const fx = root(fixtureLabel);
  const { PLAYS, FRONTS, SHELLS, viewerSetupSupported, buildViewerCall } = await imp(fx, 'web/autonomous-playbook.js');
  const cells = [];
  for (const [concept, , packages] of PLAYS) for (const personnel of packages) for (const [front] of FRONTS) for (const shell of SHELLS)
    if (viewerSetupSupported({ concept, personnel, front, shell })) cells.push({ concept, personnel, front, shell });
  const scenarios = [];
  for (const cell of cells) for (const seed of ['10000', '10001', '10002', '10003']) {
    const call = buildViewerCall({ ...cell, side: 'right', direction: 1, seed });
    call.output_mode = 'full';
    const key = [cell.concept, cell.personnel, cell.front, cell.shell, 'right', 1].join('|');
    scenarios.push({ id: `${key}|${seed}`, adapter: 'autonomous', input: call, meta: { ...cell, family: cell.concept, side: 'right', direction: 1, seed },
      legacy_call_sha256: createHash('sha256').update(JSON.stringify(call)).digest('hex') });
  }
  let verification = { cells: cells.length, calls: scenarios.length };
  if (historicalCoverage && fs.existsSync(historicalCoverage)) {
    const rows = readJson(historicalCoverage).rows, byKey = new Map(rows.map((r) => [`${r.play}|${r.seed}`, r.call_sha256]));
    const matched = scenarios.filter((s) => byKey.get(s.id) === s.legacy_call_sha256).length;
    verification = { ...verification, historical_rows: rows.length, call_hash_matches: matched, source: historicalCoverage };
    if (matched !== scenarios.length || rows.length !== scenarios.length) throw new Error(`mobile matrix does not reproduce the recorded calls: ${matched}/${scenarios.length} of ${rows.length}`);
  }
  return { verification, scenarios };
}

// Special teams: 400 stratified scenarios plus the recorded special-teams
// fixtures of scripts/audit-special-team-fixtures.mjs (historical witnesses).
async function specialTeams() {
  const fx = root('G-current-main-dev-2026-12-16');
  const { specialCall } = await imp(fx, 'test/autonomous-special-fixtures.mjs');
  const scenarios = [], add = (id, input, meta) => scenarios.push({ id, adapter: 'special', input, meta });
  const tiers = { low: 40, mid: 70, high: 95 };
  let seed = 50000;
  // kickoffs 100: kicker power x returner hands, 4 seeds each + spot variants
  for (const [kp, kpv] of Object.entries(tiers)) for (const [rc, cth] of Object.entries(tiers)) for (let i = 0; i < 10; i++) {
    const s = seed++; add(`kickoff|kpw_${kp}|cth_${rc}|${s}`, specialCall({ kind: 'kickoff', seed: s, kpw: kpv, cth }), { kind: 'kickoff', kpw: kp, cth: rc, seed: s, yardline_100: 65 });
  }
  for (let i = 0; i < 10; i++) { const s = seed++; add(`kickoff|onside_spot_50|${s}`, { ...specialCall({ kind: 'kickoff', seed: s }), yardline_100: 50 }, { kind: 'kickoff', variant: 'spot_50', seed: s, yardline_100: 50 }); }
  // punts 100: field position x returner awareness
  for (const yl of [35, 45, 55, 65]) for (const [ra, awr] of Object.entries(tiers)) for (let i = 0; i < 8; i++) {
    const s = seed++; add(`punt|yl_${yl}|awr_${ra}|${s}`, { ...specialCall({ kind: 'punt', seed: s, awr }), yardline_100: yl }, { kind: 'punt', yardline_100: yl, awr: ra, seed: s });
  }
  for (let i = 0; i < 4; i++) { const s = seed++; add(`punt|yl_85|${s}`, { ...specialCall({ kind: 'punt', seed: s }), yardline_100: 85 }, { kind: 'punt', yardline_100: 85, seed: s }); }
  // field goals 150: distance x hash x kicker accuracy; extra-point distance (yardline 15) 50
  for (const yl of [5, 15, 25, 35, 45]) for (const lat of [18.5, 26.67, 34.8]) for (const [ka, kac] of Object.entries(tiers)) for (let i = 0; i < 3; i++) {
    const s = seed++; add(`field_goal|yl_${yl}|lat_${lat}|kac_${ka}|${s}`, { ...specialCall({ kind: 'field_goal', seed: s, kac, kpw: kac }), yardline_100: yl, ball_lateral_yards: lat },
      { kind: 'field_goal', yardline_100: yl, distance_yards: yl + 17, lateral: lat, kac: ka, seed: s });
  }
  for (let i = 0; i < 15; i++) { const s = seed++; add(`field_goal|block_rush|${s}`, specialCall({ kind: 'field_goal', seed: s, kpw: 1, kac: 1, rush: 99, protect: 1 }), { kind: 'field_goal', variant: 'block_pressure', seed: s, yardline_100: 35 }); }
  for (let i = 0; i < 50; i++) { const s = seed++; const lat = [18.5, 26.67, 34.8][i % 3];
    add(`extra_point_distance|lat_${lat}|${s}`, { ...specialCall({ kind: 'field_goal', seed: s }), yardline_100: 15, ball_lateral_yards: lat }, { kind: 'field_goal', variant: 'extra_point_distance', yardline_100: 15, lateral: lat, seed: s }); }
  const stratified = scenarios.length;
  // Recorded witness fixtures, unchanged.
  for (const [name, file] of [['saved_block', 'blocked-field-goal-seed-300027.json'], ['saved_muff', 'muffed-kick-endline-seed-300021.json']])
    add(`witness|${name}`, readJson(path.join(fx, 'test/fixtures', file)), { kind: 'witness', witness: name, source: `test/fixtures/${file}` });
  const named = [['punt', { kind: 'punt', seed: 42 }], ['kickoff', { kind: 'kickoff', seed: 42 }], ['fg', { kind: 'field_goal', seed: 42 }],
    ['original_block', { kind: 'field_goal', seed: 0, kpw: 1, kac: 1, rush: 99, protect: 1 }], ['prior_block', { kind: 'field_goal', seed: 27, kpw: 1, kac: 1, rush: 99, protect: 1 }],
    ['poor_hands', { kind: 'kickoff', seed: 2, cth: 1 }], ['sure_hands', { kind: 'kickoff', seed: 2, cth: 99 }], ['kicking_muff', { kind: 'punt', seed: 0, cth: 1, awr: 1 }],
    ['near_goal_muff', { kind: 'kickoff', seed: 5, cth: 1 }], ['low_awr', { kind: 'punt', seed: 2, awr: 1 }], ['high_awr', { kind: 'punt', seed: 2, awr: 99 }],
    ['fair', { kind: 'punt', seed: 0, cth: 99, awr: 99, spd: 99 }], ['prior_fair', { kind: 'punt', seed: 1, cth: 99, awr: 99, spd: 99 }],
    ['long_return', { kind: 'kickoff', seed: 29 }], ['kickback', { kind: 'kickoff', seed: 12 }]];
  for (const [name, args] of named) add(`witness|${name}`, specialCall(args), { kind: 'witness', witness: name, source: 'scripts/audit-special-team-fixtures.mjs', ...args });
  add('witness|punt_touchback', { ...specialCall({ kind: 'punt', seed: 0 }), yardline_100: 15 }, { kind: 'witness', witness: 'punt_touchback' });
  add('witness|midfield', { ...specialCall({ kind: 'kickoff', seed: 12 }), yardline_100: 50 }, { kind: 'witness', witness: 'midfield' });
  add('witness|safety', { ...specialCall({ kind: 'kickoff', seed: 12 }), yardline_100: 80 }, { kind: 'witness', witness: 'safety' });
  return { verification: { stratified, witnesses: scenarios.length - stratified, extra_point: 'no distinct extra-point kind in the engine; extra_point_distance is a field goal from yardline 15' }, scenarios };
}

// Center-exchange pilot witnesses (test/autonomous-runner-state.mjs): seeds 5
// and 18, two run gaps. Built once at the pilot's before revision.
async function runnerState() {
  const fx = root('P1-pilot-before-ed9b6728');
  const { buildSampleCall } = await imp(fx, 'test/autonomous-fixtures.mjs');
  const { exampleRunAssignments } = await imp(fx, 'engine/autonomous/example-assignments.js');
  const scenarios = [];
  for (const seed of ['5', '18']) for (const gap of ['play_side_a', 'backside_c']) {
    const call = buildSampleCall({ family: 'run', concept: 'inside_zone', direction: 'right' });
    call.seed = seed; call.assignments = exampleRunAssignments('right'); call.assignments.offense.RB.aiming_gap = gap;
    scenarios.push({ id: `runner_state|${seed}|${gap}`, adapter: 'autonomous', input: call,
      meta: { concept: 'inside_zone', family: 'run', seed, gap, witness: seed === '5' ? 'original_test_seed_before_change' : 'current_test_seed_after_change', source_test: 'test/autonomous-runner-state.mjs' } });
  }
  return { verification: { source: 'scripts/witness/corpora/runner-state-v1.json' }, scenarios };
}

// Saturday Playable scrimmage controls (pilot seeds 29 and 49, human target
// O.WR1 after 0.74 s) and a range of untargeted seeds per concept.
async function saturday() {
  const fx = root('C-previous-main');
  const { match, clubs } = await imp(fx, 'web/saturday/football.js');
  const m = match(), scenarios = [];
  for (const seed of [29, 49]) scenarios.push({ id: `saturday|slant_flat|man|right|${seed}|target_wr1`, adapter: 'saturday',
    input: { match: m, teams: [0, 1], concept: 'slant_flat', shell: 'man', side: 'right', seed, human: true, target: 'O.WR1', target_after_s: 0.74 },
    meta: { concept: 'slant_flat', seed, witness: 'pilot mode control' } });
  for (const concept of ['inside_zone', 'slant_flat', 'curls', 'four_verticals']) for (const shell of ['man', 'zone']) for (let seed = 60000; seed < 60004; seed++)
    scenarios.push({ id: `saturday|${concept}|${shell}|right|${seed}`, adapter: 'saturday',
      input: { match: m, teams: [0, 1], concept, shell, side: 'right', seed, human: false }, meta: { concept, shell, seed } });
  return { verification: { clubs: clubs.length, fixture: 'C-previous-main web/saturday match()' }, scenarios };
}

// Film Room historical controls: every play of the pinned game.json. The
// recorded result is authoritative there; this is a negative control.
async function filmRoom() {
  const fx = root('P1-pilot-before-ed9b6728');
  const game = readJson(path.join(fx, 'web/data/game.json'));
  const plays = game.plays.filter((p) => p.id === '4018729951469' || game.plays.indexOf(p) % 10 === 0);
  return { verification: { plays_in_game: game.plays.length, selected: 'direct-snap control 4018729951469 plus every tenth play', game_sha256: createHash('sha256').update(JSON.stringify(game)).digest('hex') },
    shared: { game }, scenarios: plays.map((p) => ({ id: `film|${p.id}`, adapter: 'film', input: { play_id: p.id }, meta: { play_id: p.id, witness: p.id === '4018729951469' ? 'direct-snap negative control' : null } })) };
}

// Playable full-game lifecycle (web/playable/full-game.js), five smoke games.
async function fullGameSmoke() {
  return { verification: { note: 'createFullGame({teams:[0,1], length:240, seed}); no human input; Playable full game only (F, G)' },
    scenarios: [1, 2, 3, 4, 5].map((seed) => ({ id: `playable_full_game|${seed}`, adapter: 'playable_game', input: { teams: [0, 1], length: 240, seed }, meta: { seed } })) };
}

// Every engine call the current test suite makes (inventory.mjs --runtime
// capture at G), replayed per test file through the entry it used. Stepped
// starts (startUnifiedSnap) are listed in the inventory but not replayed here.
async function testScenarios() {
  // Captures: G's suite first, then older suites (their seeds include witnesses later re-pinned).
  const runDir = path.join(CACHE_DIR, 'runs/bench-2026-12-16');
  const sources = [['G-current-main-dev-2026-12-16', path.join(runDir, 'inventory/capture')],
    ...fs.readdirSync(runDir).filter((d) => d.startsWith('inventory-')).map((d) => [d.slice('inventory-'.length), path.join(runDir, d, 'capture')])].filter(([, d]) => fs.existsSync(d));
  const byKey = new Map(), skipped = [];
  for (const [label, capDir] of sources) for (const f of fs.readdirSync(capDir).filter((x) => x.endsWith('.json.gz')).sort()) {
    const cap = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(capDir, f))));
    const test = f.replace(/\.json\.gz$/, '').replaceAll('__', '/');
    for (const x of cap.inputs) {
      if (x.entry === 'startUnifiedSnap') { skipped.push(`${label}:${test}:${x.sha.slice(0, 12)}`); continue; }
      const key = `${test}|${x.entry}|${x.sha.slice(0, 16)}`;
      if (byKey.has(key)) { byKey.get(key).meta.suites.push(label); continue; }
      byKey.set(key, { id: key, adapter: 'entry', input: { entry: x.entry, input: x.input },
        meta: { test, entry: x.entry, seed: x.input?.seed ?? null, concept: x.input?.offense?.call?.concept ?? x.input?.kind ?? null, family: x.input?.offense?.call?.family ?? null, suites: [label], truncated_capture: cap.inputs_truncated } });
    }
  }
  const scenarios = [...byKey.values()];
  for (const s of scenarios) s.meta.only_in_older_suite = !s.meta.suites.includes('G-current-main-dev-2026-12-16');
  return { verification: { sources: sources.map(([l]) => l), tests_with_inputs: new Set(scenarios.map((s) => s.meta.test)).size, older_suite_only: scenarios.filter((s) => s.meta.only_in_older_suite).length, stepped_not_replayed: skipped.length }, scenarios };
}

// Full games through the Legendary Picks V1 Complete bridge (research/lp-bridge,
// engine pin removed) on the rebuilt week 12 inputs. Executed by lp-games.mjs.
const LP_INPUTS = '/root/runs/week-12/v1-complete-inputs-rebuilt-2026-12-16';
async function lpWeek12(seeds = [300001]) {
  const manifest = readJson(path.join(LP_INPUTS, 'manifest.json'));
  const games = manifest.notes.games;
  return { verification: { inputs: LP_INPUTS, inputs_manifest_sha256: createHash('sha256').update(fs.readFileSync(path.join(LP_INPUTS, 'manifest.json'))).digest('hex'), notes: manifest.notes },
    scenarios: games.flatMap((g) => seeds.map((seed) => ({ id: `${g}|${seed}`, adapter: 'lp_game',
      input: { game_id: g, seed, snapshot: `snapshots/${g}.json`, ratings: `final-ratings/ratings-${g}.json`, files: Object.fromEntries(Object.entries(manifest.files).filter(([k]) => k.includes(g) || !/2026_12_/.test(k))) },
      meta: { game: g, seed } }))) };
}

// Original 2026-12-21 pursuit comparison: retain the entire fixed seed range,
 // including Power O 15007, not only the favorable outcomes.
async function pursuitPanel() {
  const pin = '7a2df96b78588e06f5e6a169db020cea68c173af', fx = root(pin);
  const {buildSampleCall} = await imp(fx, 'test/autonomous-fixtures.mjs');
  const {exampleAssignments, examplePitchAssignments, examplePowerAssignments, exampleRunAssignments} = await imp(fx, 'engine/autonomous/example-assignments.js');
  const {personnelPosition} = await imp(fx, 'engine/autonomous/formation-alignment.js');
  const runAssign = {pitch: examplePitchAssignments, power_o: examplePowerAssignments, inside_zone: exampleRunAssignments};
  const scenarios = [];
  for (const concept of ['pitch','power_o','inside_zone','four_verticals','slant_flat']) for (let i=0;i<8;i++) {
    const run = !!runAssign[concept], side = i%2 ? 'left':'right', shell = i%4<2 ? 'zone':'man';
    const call = buildSampleCall({family:run?'run':'pass',concept:run?concept:'assigned',direction:side,snap_type:run?'under_center':'shotgun',coverage:run||shell==='zone'?'cover_3':'cover_1'});
    call.play_id='orbit-panel'; call.seed=String(15000+i); call.situation.legal_placement_version='exact-legal-placement-v1';
    call.research_playbook_version='playbook-lab-v1'; call.player_evaluation_mode='shared_snapshot'; call.output_mode='result_only';
    call.assignments=run?runAssign[concept](side):exampleAssignments(concept,shell,side);
    for (const [slot,id] of Object.entries(call.offense.lineup)) call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);
    scenarios.push({id:concept+'-'+call.seed,adapter:'autonomous',input:call,meta:{concept,family:run?'run':'pass',seed:call.seed,side,shell,coverage:call.defense.coverage}});
  }
  return {verification:{fixture_revision:pin,source:'scripts/trace-defender-orbit.mjs',seeds:'15000–15007, no outcome selection'},scenarios};
}

export const WORKLOADS = {
  'pursuit-panel-v1': {build:pursuitPanel,tier:0,description:'Matched split/unified pursuit panel, 40 frozen calls'},
  'lp-bridge-week12-v1': { build: () => lpWeek12(), tier: 4, description: 'Week 12 full games through the LP V1 Complete bridge (pin removed), rebuilt inputs' },
  'lp-bridge-week12-20seeds-v1': { build: () => lpWeek12(Array.from({ length: 20 }, (_, i) => 300001 + i)), tier: 4, description: 'Week 12 full games through the LP V1 Complete bridge, 20 seeds per game' },
  'test-scenarios-v1': { build: testScenarios, tier: 0, description: 'Every engine call captured from the test suite at G, replayed through its own entry' },
  'historical-1000-v1': { build: historical1000, tier: 1, description: 'Historical four-engine 1,000-call workload (12-01), exact frozen inputs' },
  'mobile-matrix-v1': { build: () => mobileMatrix('M1-mobile-candidate-07c2f44', '/root/runs/gridiron-mobile-release-20261212/cand-generic/coverage.json'), tier: 2, description: '2,016-call mobile release matrix (12-12), exact frozen inputs' },
  'mobile-matrix-current-v1': { build: () => mobileMatrix('G-current-main-dev-2026-12-16', null), tier: 2, description: 'Viewer matrix as exposed at current main (separately versioned)' },
  'special-teams-v1': { build: specialTeams, tier: 3, description: '400 stratified special-teams scenarios plus recorded fixtures' },
  'runner-state-witness-v1': { build: runnerState, tier: 0, description: 'Center-exchange pilot witnesses (regression fixture)' },
  'saturday-controls-v1': { build: saturday, tier: 0, description: 'Saturday Playable scrimmage controls' },
  'film-room-controls-v1': { build: filmRoom, tier: 0, description: 'Film Room historical negative controls' },
  'playable-full-game-smoke-v1': { build: fullGameSmoke, tier: 4, description: 'Playable full-game lifecycle smoke games' },
};
