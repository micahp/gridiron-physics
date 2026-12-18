// Stopping gate D (spec, work package D): the play.html playbook and CPU.
//  1. Each exposed call produces its intended assignment set, and the shared
//     executor receives exactly that set (assignment_executed events).
//  2. Changing one assignment of a call makes that call's check fail.
//  3. The CPU cannot see the opponent's call: its choices depend only on what
//     it could see (situation, personnel, plays already observed).
//  4. A 200-game seeded batch, both teams on the CPU policy: no offensive
//     call is more than 35% of neutral 1st-and-10 choices.
//  5. The play-card art is current (scripts/gen-play-art.mjs).
// The two play-action calls are checked like every other call: the sheet
// names the mesh runner and the quarterback's play-action read.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OFFENSE, DEFENSE, playAssignments, customCall, offenseCall } from '../web/play/playbook.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { defensivePhysicalSlot } from '../engine/autonomous/formation-alignment.js';
import { cpuOffense, cpuDefense, defenseShares, visibleOffense, cpuFourthDown, fieldGoalRange, kickDistance } from '../web/play/cpu.js';
import { playArt } from '../scripts/gen-play-art.mjs';

// The intended call sheet, written out by hand: one line per call. A right-side
// call; left calls are their mirror. Defense lines leave out the four linemen,
// who rush on passes and keep their run fits on runs.
const OFFENSE_SHEET = {
  ace_iz: {QB:'handoff RB', RB:'run play_side_a', LT:'zone backside_c', LG:'zone backside_a', C:'zone play_side_a', RG:'zone play_side_b', RT:'zone play_side_c', TE:'block REDGE', WR1:'block LCB', WR2:'block RCB', WR3:'block NB'},
  ace_power_l: {QB:'handoff RB', RB:'run play_side_b', LT:'block MLB', LG:'block LDT', C:'block RDT', RG:'pull LEDGE', RT:'block REDGE', TE:'block WLB', WR1:'block LCB', WR2:'block RCB', WR3:'block NB'},
  single_toss: {QB:'pitch RB', RB:'run play_side_c', LT:'zone backside_c', LG:'zone backside_a', C:'zone play_side_a', RG:'zone play_side_b', RT:'zone play_side_c', TE:'block REDGE', WR1:'block LCB', WR2:'block RCB', WR3:'block NB'},
  single_jet: {QB:'handoff WR3', RB:'block NB', LT:'zone backside_c', LG:'zone backside_a', C:'zone play_side_a', RG:'zone play_side_b', RT:'zone play_side_c', TE:'block REDGE', WR1:'block LCB', WR2:'block RCB', WR3:'run play_side_c'},
  i_power_r: {QB:'handoff RB', RB:'run play_side_b', LT:'block LEDGE', LG:'pull REDGE', C:'block LDT', RG:'block RDT', RT:'block RDT', TE:'block WLB', WR1:'block LCB', WR2:'block RCB', WR3:'block MLB'},
  goal_power: {QB:'handoff RB', RB:'run play_side_b', LT:'block LEDGE', LG:'pull REDGE', C:'block LDT', RG:'block RDT', RT:'block RDT', TE:'block WLB', WR1:'block LCB', WR2:'block RCB', WR3:'block MLB'},
  ace_oz: {QB:'handoff RB', RB:'run play_side_c', LT:'zone backside_b', LG:'zone backside_a', C:'zone play_side_a', RG:'zone play_side_b with RT', RT:'zone play_side_c with RG', TE:'block REDGE', WR1:'block LCB', WR2:'block RCB', WR3:'block NB'},
  ace_duo: {QB:'handoff RB', RB:'run play_side_a', LT:'zone backside_b', LG:'zone backside_a with C', C:'zone backside_a with LG', RG:'zone play_side_a with RT', RT:'zone play_side_b with RG', TE:'block REDGE', WR1:'block LCB', WR2:'block RCB', WR3:'block NB'},
  ace_counter_l: {QB:'handoff RB', RB:'run play_side_b', LT:'block WLB', LG:'block LDT', C:'block RDT', RG:'pull LEDGE', RT:'pull MLB', TE:'block NB', WR1:'block LCB', WR2:'block RCB', WR3:'block REDGE'},
  single_trap: {QB:'handoff RB', RB:'run play_side_a', LT:'block LEDGE', LG:'pull RDT', C:'block LDT', RG:'block MLB', RT:'block WLB', TE:'block REDGE', WR1:'block LCB', WR2:'block RCB', WR3:'block NB'},
  i_iso: {QB:'handoff RB', RB:'run play_side_a', LT:'block LEDGE', LG:'block LDT', C:'block WLB', RG:'block RDT', RT:'block REDGE', TE:'block NB', WR1:'block LCB', WR2:'block RCB', WR3:'block MLB'},
  dbl_option: {QB:'rpo MLB read WR2,WR3,WR1', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'mesh_runner', TE:'block', WR1:'go', WR2:'slant', WR3:'flat'},
  ace_slants: {QB:'read WR2,WR3,WR1,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'block', WR1:'go', WR2:'slant', WR3:'flat'},
  ace_curls: {QB:'read WR2,WR1,WR3,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'block', WR1:'curl', WR2:'curl', WR3:'out'},
  ace_verts: {QB:'read WR3,TE,WR1,WR2', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'block', TE:'seam', WR1:'go', WR2:'go', WR3:'seam'},
  trips_mesh: {QB:'read WR1,WR2,WR3,TE,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'seam', WR1:'drag_low', WR2:'drag_high', WR3:'curl'},
  trips_stick: {QB:'read TE,WR3,WR2,WR1,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'stick', WR1:'slant', WR2:'go', WR3:'flat'},
  trips_flood: {QB:'read WR3,TE,WR2,WR1,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'flat', WR1:'dig', WR2:'go', WR3:'out'},
  trips_verts: {QB:'read WR3,TE,WR1,WR2', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'block', TE:'seam', WR1:'go', WR2:'go', WR3:'seam'},
  dbl_spacing: {QB:'read WR3,TE,WR2,WR1,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'flat', WR1:'hitch', WR2:'hitch', WR3:'stick'},
  dbl_dagger: {QB:'read WR2,WR3,WR1,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'block', WR1:'go', WR2:'dig', WR3:'seam'},
  dbl_drive: {QB:'read WR3,TE,WR1,WR2,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'dig', WR1:'go', WR2:'go', WR3:'drag_low'},
  dbl_smash: {QB:'read WR3,WR2,WR1,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'block', WR1:'go', WR2:'hitch', WR3:'corner'},
  i_te_corner: {QB:'read TE,WR3,WR1,WR2,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'corner', WR1:'post', WR2:'hitch', WR3:'flat'},
  goal_fade: {QB:'read WR1,TE,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'flat', WR1:'go', WR2:'block', WR3:'block'},
  dbl_mills: {QB:'read WR1,WR3,TE,WR2,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'hitch', WR1:'post', WR2:'go', WR3:'dig'},
  dbl_hoss: {QB:'read WR3,TE,WR1,WR2,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'seam', WR1:'hitch', WR2:'hitch', WR3:'seam'},
  ace_outs: {QB:'read WR1,WR2,WR3,TE,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'seam', WR1:'out', WR2:'out', WR3:'flat'},
  trips_shallow: {QB:'read TE,WR3,WR1,WR2,RB', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'check', TE:'drag_low', WR1:'curl', WR2:'go', WR3:'dig'},
  ace_pa_cross: {QB:'play-action read TE,WR1,WR3,WR2', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'mesh_runner', TE:'dig', WR1:'post', WR2:'curl', WR3:'flat'},
  goal_pa_flat: {QB:'play-action read TE,WR3,WR1', LT:'block', LG:'block', C:'block', RG:'block', RT:'block', RB:'mesh_runner', TE:'flat', WR1:'go', WR2:'block', WR3:'drag_low'},
  trips_screen: {QB:'read RB,WR1,WR2,WR3', LT:'block then screen', LG:'block then screen', C:'block', RG:'block', RT:'block', RB:'rb_screen', TE:'block', WR1:'go', WR2:'go', WR3:'seam'},
};
const DEFENSE_SHEET = {
  base_c1: {MLB:'man RB', WLB:'man TE', NB:'man WR3', SS:'zone 3,12,-8,2', LCB:'man WR1', RCB:'man WR2', FS:'zone 12,30,-8,8'},
  base_c2: {MLB:'zone 3,12,-6,6', WLB:'zone 3,12,6,16', NB:'zone 3,12,-16,-6', SS:'zone 12,35,-27,0', LCB:'zone 0,10,8,27', RCB:'zone 0,10,-27,-8', FS:'zone 12,35,0,27'},
  base_c3: {MLB:'zone 3,12,-2,8', WLB:'zone 3,12,8,26', NB:'zone 3,12,-26,-8', SS:'zone 3,12,-8,2', LCB:'zone 12,30,8,27', RCB:'zone 12,30,-27,-8', FS:'zone 12,30,-8,8'},
  base_tampa2: {MLB:'zone 8,20,-6,6', WLB:'zone 3,12,6,16', NB:'zone 3,12,-16,-6', SS:'zone 12,35,-27,0', LCB:'zone 0,10,8,27', RCB:'zone 0,10,-27,-8', FS:'zone 12,35,0,27'},
  base_sam: {MLB:'man RB', WLB:'man TE', NB:'rush outside', SS:'man WR3', LCB:'man WR1', RCB:'man WR2', FS:'zone 12,30,-8,8'},
  base_mike: {MLB:'rush direct', WLB:'man TE', NB:'man WR3', SS:'man RB', LCB:'man WR1', RCB:'man WR2', FS:'zone 12,30,-8,8'},
  nickel_man: {MLB:'man RB', WLB:'man TE', NB:'man WR3', SS:'zone 3,12,-8,2', LCB:'man WR1', RCB:'man WR2', FS:'zone 12,30,-8,8'},
  nickel_c2: {MLB:'zone 3,12,-6,6', WLB:'zone 3,12,6,16', NB:'zone 3,12,-16,-6', SS:'zone 12,35,-27,0', LCB:'zone 0,10,8,27', RCB:'zone 0,10,-27,-8', FS:'zone 12,35,0,27'},
  nickel_c3: {MLB:'zone 3,12,-2,8', WLB:'zone 3,12,8,26', NB:'zone 3,12,-26,-8', SS:'zone 3,12,-8,2', LCB:'zone 12,30,8,27', RCB:'zone 12,30,-27,-8', FS:'zone 12,30,-8,8'},
  nickel_c4: {MLB:'zone 3,12,-6,6', WLB:'zone 3,12,6,20', NB:'zone 3,12,-20,-6', SS:'zone 12,35,-13,0', LCB:'zone 12,35,13,27', RCB:'zone 12,35,-27,-13', FS:'zone 12,35,0,13'},
  nickel_slot: {MLB:'man RB', WLB:'man TE', NB:'rush outside', SS:'man WR3', LCB:'man WR1', RCB:'man WR2', FS:'zone 12,30,-8,8'},
  nickel_double_a: {MLB:'rush direct', WLB:'rush direct', NB:'man WR3', SS:'man TE', LCB:'man WR1', RCB:'man WR2', FS:'man RB'},
};

const describeOffense = t => t.kind === 'route' ? t.route
  : t.kind === 'block' ? (t.target_slot ? 'block ' + t.target_slot : 'block') + (t.screen_release ? ' then screen' : '')
  : t.kind === 'zone_block' ? 'zone ' + t.track_gap + (t.combination_with ? ' with ' + t.combination_with : '')
  : t.kind === 'runner' ? 'run ' + t.aiming_gap
  : t.kind === 'pull_block' ? 'pull ' + t.target_slot
  : t.kind === 'quarterback' ? (t.action ? t.action + ' ' + (t.target_slot ?? '') : (t.rpo_read ? 'rpo ' + t.rpo_read.defender_slot + ' ' : '') + (t.play_action ? 'play-action ' : '') + 'read ' + t.read_order.join(',')).trim()
  : t.kind;
const describeDefense = t => t.kind === 'zone' ? 'zone ' + t.bounds.join(',') : t.kind === 'man' ? 'man ' + t.target_slot
  : t.kind === 'rush' ? ('rush ' + (t.rush_lane ?? '')).trim() : t.kind;
const sheetOf = (tasks, describe, skip = []) => Object.fromEntries(Object.entries(tasks).filter(([k]) => !skip.includes(k)).map(([k, v]) => [k, describe(v)]));
const LINE = ['LEDGE', 'LDT', 'RDT', 'REDGE'];
const PASS_REF = OFFENSE.find(o => o.id === 'trips_mesh');

// The dedicated check for one call. Exported shape: throws on any difference.
export function checkOffense(id, assignments) {
  assert.deepEqual(sheetOf(assignments.offense, describeOffense), OFFENSE_SHEET[id], id + ': offense assignments differ from its call sheet');
}
export function checkDefense(id, assignments) {
  assert.deepEqual(sheetOf(assignments.defense, describeDefense, LINE), DEFENSE_SHEET[id], id + ': defense assignments differ from its call sheet');
}

// 1. Sheets cover exactly the exposed calls, and each call builds its sheet.
assert.deepEqual(Object.keys(OFFENSE_SHEET).sort(), OFFENSE.map(o => o.id).sort());
assert.deepEqual(Object.keys(DEFENSE_SHEET).sort(), DEFENSE.map(d => d.id).sort());
for (const o of OFFENSE) checkOffense(o.id, playAssignments(o, DEFENSE[2]));
for (const d of DEFENSE) checkDefense(d.id, playAssignments(PASS_REF, d));

// ...and the executor receives that set. Every offense call against every
// defense call, both directions: the run completes and every one of the 22
// players logs the exact task it was handed.
let snaps = 0;
for (const o of OFFENSE) for (const d of DEFENSE) for (const side of ['right', 'left']) {
  const custom = customCall(o, d, side);
  const call = buildViewerCall({ custom, personnel: o.personnel, front: d.front, side, direction: side === 'right' ? 1 : -1, seed: String(4100 + snaps) });
  const r = simulateAutonomousPlay(call);
  assert.equal(r.status, 'complete', `${o.id} vs ${d.id} ${side}: ${JSON.stringify(r.failure)}`);
  const executed = Object.fromEntries(r.events.filter(e => e.type === 'assignment_executed').map(e => [e.role, e.task]));
  // The run executor names defenders by their spot in the front (SAM, MIKE,
  // ...) and resolves a blocker's target to that player; the pass executor
  // keeps the call's slot names. Map the call the way this executor does.
  const physical = !executed['D.LEDGE'];
  const phys = slot => 'D.' + (physical ? defensivePhysicalSlot(d.front, slot) : slot);
  const resolve = (task, team) => {
    const t = structuredClone(task);
    if (physical && team === 'O' && ['block', 'pull_block'].includes(t.kind) && t.target_slot) t.target_slot = phys(t.target_slot);
    // A run's ball carrier comes from the run concept (jet: WR3, else RB); the
    // run executor logs the handoff target unresolved, so it is checked by the carrier below.
    if (team === 'O' && t.kind === 'quarterback' && t.action) delete t.target_slot;
    return t;
  };
  for (const [team, tasks] of [['O', custom.assignments.offense], ['D', custom.assignments.defense]])
    for (const [slot, task] of Object.entries(tasks)) {
      const role = team === 'O' ? 'O.' + slot : phys(slot), got = structuredClone(executed[role]);
      if (got?.kind === 'quarterback' && got.action) delete got.target_slot;
      assert.deepEqual(got, resolve(task, team), `${o.id} vs ${d.id} ${side}: ${role} not executed as called`);
    }
  assert.equal(Object.keys(executed).length, 22, `${o.id} vs ${d.id}: ${Object.keys(executed).length} assignments executed`);
  // The first exchange from the QB (handoff, or the toss's pitch) goes to the
  // player the call names: WR3 on the jet, the back on every other run.
  if (o.family === 'run') {
    const exchange = r.events.find(e => (e.type === 'handoff' || e.type === 'pitch_release') && e.from === 'O.QB');
    assert.equal(exchange?.to, 'O.' + custom.assignments.offense.QB.target_slot, `${o.id} vs ${d.id} ${side}: ball did not go to the called carrier`);
  }
  snaps++;
}
// Left calls mirror right calls: the same sheet, with play-side gaps and zone lanes flipped by the builders.
for (const o of OFFENSE) assert.deepEqual(Object.keys(playAssignments(o, DEFENSE[0], 'left').offense).sort(), Object.keys(OFFENSE_SHEET[o.id]).sort());

// 2. Mutation: change one assignment per call and its check must fail.
const ROUTES = ['go', 'curl', 'out', 'dig', 'slant', 'flat', 'post', 'seam', 'hitch', 'corner'];
for (const o of OFFENSE) {
  const a = playAssignments(o, DEFENSE[2]);
  const [slot, task] = Object.entries(a.offense).find(([, t]) => t.kind === 'route') ?? Object.entries(a.offense).find(([, t]) => t.kind === 'runner');
  const bad = structuredClone(a);
  if (task.kind === 'route') bad.offense[slot].route = ROUTES.find(r => r !== task.route);
  else bad.offense[slot].aiming_gap = task.aiming_gap === 'play_side_a' ? 'play_side_c' : 'play_side_a';
  assert.throws(() => checkOffense(o.id, bad), /differ/, o.id + ': mutating ' + slot + ' went unnoticed');
}
for (const d of DEFENSE) {
  const a = playAssignments(PASS_REF, d);
  const slot = ['FS', 'MLB', 'LCB'].find(s => a.defense[s]);
  const bad = structuredClone(a);
  bad.defense[slot] = a.defense[slot].kind === 'rush' ? { kind: 'man', target_slot: 'RB' } : { kind: 'rush', rush_lane: 'direct' };
  assert.throws(() => checkDefense(d.id, bad), /differ/, d.id + ': mutating ' + slot + ' went unnoticed');
}

// 3. The CPU is blind to the opponent's call. Its functions take no call as
// input; this checks the outcome too: two different human offenses with the
// same personnel get the same CPU defense from the same seed, in every
// situation tried, and the CPU offense ignores whatever defense is coming.
const seeded = seed => { let a = seed >>> 0; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; };
const situations = [];
for (const down of [1, 2, 3, 4]) for (const toGo of [1, 4, 10]) for (const x of [12, 45, 80, 97]) situations.push({ down, x, line: Math.min(100, x + toGo), q: 2, clock: 400, score: [7, 3] });
const byPersonnel = {};
for (const o of OFFENSE) (byPersonnel[o.personnel] ??= []).push(o);
let blindPairs = 0;
for (const group of Object.values(byPersonnel)) for (const a of group) for (const b of group) {
  if (a === b) continue;
  for (const [i, m] of situations.entries()) {
    const pick = o => cpuDefense({ m, personnel: visibleOffense(o).personnel, observed: ['run', 'pass', 'run'], recent: [] }, seeded(i + 1));
    assert.equal(pick(a), pick(b), `CPU defense changed between ${a.id} and ${b.id}, which look the same at the line`);
    blindPairs++;
  }
}
assert.deepEqual(Object.keys(visibleOffense(OFFENSE[0])), ['personnel'], 'the CPU defense may see personnel only');
for (const [i, m] of situations.entries()) assert.equal(cpuOffense({ m, recent: [] }, seeded(i + 7)), cpuOffense({ m, recent: [], defense: DEFENSE[i % DEFENSE.length].id }, seeded(i + 7)));
// play.html hands the CPU defense only visibleOffense(...): no call id reaches it.
const gameSource = readFileSync(new URL('../web/play/game.js', import.meta.url), 'utf8');
for (const use of gameSource.matchAll(/cpuDefense\(\{([^}]*)\}/g)) assert.match(use[1], /personnel:visibleOffense\(\w+\)\.personnel/, 'game.js gives the CPU defense more than personnel');
assert.ok(!/cpuOffense\([^)]*(shell|defense|job)/.test(gameSource), 'game.js gives the CPU offense the defense call');
// The CPU defense follows personnel to the matching front.
for (const [p, front] of [['10', 'nickel_over'], ['11', 'nickel_over'], ['12', 'base_43_over'], ['21', 'base_43_over'], ['22', 'base_43_over']])
  for (const [id] of defenseShares({ m: situations[0], personnel: p })) assert.equal(DEFENSE.find(d => d.id === id).front, front);

// 4th down: range comes from the engine's kick launch model, not a fixed line.
const range = fieldGoalRange();
assert.ok(range > 40 && range < 70, 'field goal range ' + range);
assert.equal(cpuFourthDown({ x: 117 - range, line: 127 - range, q: 1, clock: 600, score: [0, 0] }), 'fg');
assert.equal(cpuFourthDown({ x: 116 - range, line: 126 - range, q: 1, clock: 600, score: [0, 0] }), 'punt');
assert.equal(kickDistance({ x: 117 - range }), range);
assert.equal(cpuFourthDown({ x: 60, line: 61, q: 3, clock: 600, score: [10, 3] }), 'go', 'trailing in the second half, short, in opponent territory');
assert.equal(cpuFourthDown({ x: 40, line: 41, q: 3, clock: 600, score: [10, 3] }), 'punt', 'own side defaults to punt');

// 4. 200-game seeded batch through the gate B harness with both teams on the CPU policy.
const out = join(mkdtempSync(join(tmpdir(), 'gate-d-')), 'calls.json');
execFileSync(process.execPath, [new URL('./play-gate-b.mjs', import.meta.url).pathname],
  { env: { ...process.env, GATE_B_GAMES: '200', GATE_B_OT_GAMES: '0', GATE_B_CALLER: 'cpu', GATE_B_OUT: out }, stdio: ['ignore', 'ignore', 'inherit'] });
const batch = JSON.parse(readFileSync(out, 'utf8'));
assert.equal(batch.games, 200);
const neutral = Object.values(batch.neutral).reduce((a, b) => a + b, 0);
assert.ok(neutral > 500, 'only ' + neutral + ' neutral 1st-and-10 calls');
const [topId, topCount] = Object.entries(batch.neutral).sort((a, b) => b[1] - a[1])[0];
assert.ok(topCount / neutral <= .35, `${topId} was ${(100 * topCount / neutral).toFixed(1)}% of neutral 1st-and-10 calls`);
const called = new Set(Object.keys(batch.offense));
for (const o of OFFENSE) assert.ok(called.has(o.id), o.id + ' never called in 200 games');

// 5. The card art in play.html matches the calls.
assert.equal(readFileSync(new URL('../web/play/play-art.js', import.meta.url), 'utf8'), playArt(), 'play art is stale: run node scripts/gen-play-art.mjs');

const isPA = o => !!o.offense?.(o.side ?? 'right').QB?.play_action;
const runs = OFFENSE.filter(o => o.family === 'run').length, pa = OFFENSE.filter(isPA).length;
const passes = OFFENSE.filter(o => o.family === 'pass' && o.tag === 'pass').length - pa;
assert.equal(pa, 2, 'the spec asks for two play-action calls');
console.log(`Gate D: ${OFFENSE.length} offensive calls (${runs} runs, ${passes} passes, ${pa} play-action, ${OFFENSE.length - runs - passes - pa} read option) and ${DEFENSE.length} defensive calls`);
console.log(`  ${snaps} executor snaps took every call sheet as written; ${OFFENSE.length + DEFENSE.length} one-assignment mutations each failed their check`);
console.log(`  CPU blind to the opponent's call across ${blindPairs} same-personnel pairs; field goal range ${range} yd from the launch model`);
console.log(`  200 games: top neutral 1st-and-10 call ${topId} at ${(100 * topCount / neutral).toFixed(1)}% of ${neutral}; 4th downs ${JSON.stringify(batch.fourth)}`);
