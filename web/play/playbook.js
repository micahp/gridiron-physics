// Consumer playbook for play.html. Every call is an assignment set handed to
// the shared executor through buildViewerCall; nothing here decides an
// outcome. A concept the executor cannot run has no entry, so it has no button.
import {
  exampleAssignments, exampleRunAssignments, examplePowerAssignments,
  exampleJetAssignments, examplePitchAssignments, exampleOutsideZoneAssignments,
  exampleDuoAssignments, exampleCounterAssignments, exampleTrapAssignments, exampleIsoAssignments
} from '../../engine/autonomous/example-assignments.js';

const clone = v => structuredClone(v);
const route = (r, extra = {}) => ({ kind: 'route', route: r, ...extra });

// Offense: assignments for the offense only. The defense half comes from the
// defensive call (pass) or the run diagram's gap fits plus the call (run).
function passOffense(concept, side) { return clone(exampleAssignments(concept, 'man', side).offense); }
function runDiagram(fn, side, fullback = false, hinge = false) {
  const a = clone(fn(side));
  // With both tackles' side pulling, the backside tight end (WR3 in 12
  // personnel) hinges on the backside edge so he is not left free.
  if (hinge) a.offense.WR3 = { kind: 'block', target_slot: side === 'left' ? 'REDGE' : 'LEDGE' };
  // A fullback (WR3 in 21/22) leads on the Mike, as the viewer's 21 runs do.
  if (fullback) {
    a.offense.WR3 = { kind: 'block', target_slot: 'MLB' };
    // The tackle who had the Mike doubles the tackle instead.
    if (fn === examplePowerAssignments) a.offense[side === 'left' ? 'LT' : 'RT'].target_slot = side === 'left' ? 'LDT' : 'RDT';
  }
  return a;
}
function custom(base, side, routes, readOrder) {
  const o = passOffense(base, side);
  for (const [slot, task] of Object.entries(routes)) o[slot] = task;
  o.QB = { ...o.QB, read_order: readOrder };
  return o;
}

// Play-action: the back carries out a run fake at the mesh and the quarterback
// keeps the ball, using the executor's own play-action contract.
function playAction(side, routes, readOrder) {
  const o = custom('curls', side, routes, readOrder);
  const example = exampleAssignments('play_action', 'man', side).offense;
  o.RB = clone(example.RB);
  o.QB = { ...o.QB, decision_delay_seconds: example.QB.decision_delay_seconds, play_action: clone(example.QB.play_action) };
  return o;
}

export const FORMATIONS = {
  ace: 'Singleback Ace', single: 'Singleback', trips: 'Shotgun Trips',
  doubles: 'Shotgun Doubles', iform: 'I-Form', goal: 'Goal Line'
};

// family 'run' | 'pass'; tag is the card label ('run', 'pass', 'option').
export const OFFENSE = [
  { id: 'ace_iz', name: 'Inside Zone', formation: 'ace', personnel: '12', family: 'run', concept: 'inside_zone', side: 'right', tag: 'run',
    desc: 'Zone blocks step right; the back reads for a crease.', run: s => runDiagram(exampleRunAssignments, s) },
  { id: 'ace_power_l', name: 'Power L', formation: 'ace', personnel: '12', family: 'run', concept: 'power_o', side: 'left', tag: 'run',
    desc: 'Backside guard pulls and leads through the left B gap.', run: s => runDiagram(examplePowerAssignments, s) },
  { id: 'single_toss', name: 'Toss R', formation: 'single', personnel: '11', family: 'run', concept: 'pitch', side: 'right', tag: 'run',
    desc: 'Quick pitch to the back, who races for the right edge.', run: s => runDiagram(examplePitchAssignments, s) },
  { id: 'single_jet', name: 'Jet Sweep', formation: 'single', personnel: '11', family: 'run', concept: 'jet_sweep', side: 'right', tag: 'run',
    desc: 'Slot receiver in motion takes the handoff around the right end.', run: s => runDiagram(exampleJetAssignments, s) },
  { id: 'i_power_r', name: 'Power R', formation: 'iform', personnel: '21', family: 'run', concept: 'power_o', side: 'right', tag: 'run',
    desc: 'Fullback leads on the Mike; the guard pulls for the right B gap.', run: s => runDiagram(examplePowerAssignments, s, true) },
  { id: 'goal_power', name: 'Power', formation: 'goal', personnel: '22', family: 'run', concept: 'power_o', side: 'right', tag: 'run',
    desc: 'Two tight ends and a fullback; the guard pulls and leads right.', run: s => runDiagram(examplePowerAssignments, s, true) },
  { id: 'ace_oz', name: 'Outside Zone', formation: 'ace', personnel: '12', family: 'run', concept: 'outside_zone', side: 'right', tag: 'run',
    desc: 'Line reaches right together; the back presses wide and cuts upfield.', run: s => runDiagram(exampleOutsideZoneAssignments, s) },
  { id: 'ace_duo', name: 'Duo', formation: 'ace', personnel: '12', family: 'run', concept: 'duo', side: 'right', tag: 'run',
    desc: 'Two double teams up front; the back runs downhill behind them.', run: s => runDiagram(exampleDuoAssignments, s) },
  { id: 'ace_counter_l', name: 'Counter L', formation: 'ace', personnel: '12', family: 'run', concept: 'counter', side: 'left', tag: 'run',
    desc: 'Back jabs right; the right guard kicks out and the tackle wraps to the left.', run: s => runDiagram(exampleCounterAssignments, s, false, true) },
  { id: 'single_trap', name: 'Trap', formation: 'single', personnel: '11', family: 'run', concept: 'trap', side: 'right', tag: 'run',
    desc: 'The tackle is let through; the backside guard pulls and traps him.', run: s => runDiagram(exampleTrapAssignments, s) },
  { id: 'i_iso', name: 'Iso', formation: 'iform', personnel: '21', family: 'run', concept: 'iso', side: 'right', tag: 'run',
    desc: 'Fullback leads straight up on the Mike; the back follows him.', run: s => runDiagram(exampleIsoAssignments, s) },
  { id: 'dbl_option', name: 'Read Option', formation: 'doubles', personnel: '11', family: 'pass', concept: 'rpo', side: 'right', tag: 'option',
    desc: 'QB reads the Mike: hand it off, or pull it and throw the slant.', offense: s => passOffense('rpo', s) },

  { id: 'ace_slants', name: 'Slants', formation: 'ace', personnel: '12', family: 'pass', concept: 'slant_flat', side: 'right', tag: 'pass',
    desc: 'Quick slants outside with a flat underneath.', offense: s => passOffense('slant_flat', s) },
  { id: 'ace_curls', name: 'Curls', formation: 'ace', personnel: '12', family: 'pass', concept: 'curls', side: 'right', tag: 'pass',
    desc: 'Outside receivers sit down at 10 yards; an out underneath.', offense: s => passOffense('curls', s) },
  { id: 'ace_verts', name: 'Four Verticals', formation: 'ace', personnel: '12', family: 'pass', concept: 'four_verticals', side: 'right', tag: 'pass',
    desc: 'Everyone goes deep to stretch the safeties.', offense: s => passOffense('four_verticals', s) },
  { id: 'trips_mesh', name: 'Mesh', formation: 'trips', personnel: '11', family: 'pass', concept: 'mesh', side: 'right', tag: 'pass',
    desc: 'Two shallow crossers rub past each other underneath.', offense: s => passOffense('mesh', s) },
  { id: 'trips_stick', name: 'Stick', formation: 'trips', personnel: '11', family: 'pass', concept: 'stick', side: 'right', tag: 'pass',
    desc: 'Quick stick at 5 yards with a flat to the trips side.', offense: s => passOffense('stick', s) },
  { id: 'trips_flood', name: 'Flood R', formation: 'trips', personnel: '11', family: 'pass', concept: 'flood', side: 'right', tag: 'pass',
    desc: 'Deep, middle and flat routes all to the right side.', offense: s => passOffense('flood', s) },
  { id: 'trips_verts', name: 'Verticals', formation: 'trips', personnel: '11', family: 'pass', concept: 'four_verticals', side: 'right', tag: 'pass',
    desc: 'Trips verticals: four receivers attack deep.', offense: s => passOffense('four_verticals', s) },
  { id: 'dbl_spacing', name: 'Spacing', formation: 'doubles', personnel: '10', family: 'pass', concept: 'spacing', side: 'right', tag: 'pass',
    desc: 'Hitches outside, a stick and a flat: five-yard spacing.',
    offense: s => custom('curls', s, { WR1: route('hitch'), WR2: route('hitch'), WR3: route('stick'), TE: route('flat') }, ['WR3', 'TE', 'WR2', 'WR1', 'RB']) },
  { id: 'dbl_dagger', name: 'Dagger', formation: 'doubles', personnel: '10', family: 'pass', concept: 'dagger', side: 'right', tag: 'pass',
    desc: 'A seam clears the middle for a dig behind it.', offense: s => passOffense('dagger', s) },
  { id: 'dbl_drive', name: 'Drive', formation: 'doubles', personnel: '10', family: 'pass', concept: 'drive', side: 'right', tag: 'pass',
    desc: 'Shallow drag with a dig over the top; outside receivers clear.',
    offense: s => custom('curls', s, { WR3: route('drag_low'), TE: route('dig'), WR1: route('go'), WR2: route('go') }, ['WR3', 'TE', 'WR1', 'WR2', 'RB']) },
  { id: 'dbl_smash', name: 'Smash', formation: 'doubles', personnel: '10', family: 'pass', concept: 'smash', side: 'right', tag: 'pass',
    desc: 'Hitch underneath a corner route: a high-low on the corner.', offense: s => passOffense('smash', s) },
  { id: 'i_te_corner', name: 'TE Corner', formation: 'iform', personnel: '21', family: 'pass', concept: 'te_corner', side: 'right', tag: 'pass',
    desc: 'Tight end runs the corner; fullback to the flat underneath.',
    offense: s => custom('curls', s, { TE: route('corner'), WR3: route('flat'), WR1: route('post'), WR2: route('hitch') }, ['TE', 'WR3', 'WR1', 'WR2', 'RB']) },
  { id: 'goal_fade', name: 'Fade', formation: 'goal', personnel: '22', family: 'pass', concept: 'fade', side: 'right', tag: 'pass',
    desc: 'Lone receiver runs a fade; the tight end slips to the flat.',
    offense: s => custom('curls', s, { WR1: route('go'), TE: route('flat'), WR2: { kind: 'block' }, WR3: { kind: 'block' } }, ['WR1', 'TE', 'RB']) },
  { id: 'dbl_mills', name: 'Post-Dig', formation: 'doubles', personnel: '10', family: 'pass', concept: 'mills', side: 'right', tag: 'pass',
    desc: 'Outside post over a slot dig on the same side; a hitch away.',
    offense: s => custom('curls', s, { WR1: route('post'), WR3: route('dig'), TE: route('hitch'), WR2: route('go') }, ['WR1', 'WR3', 'TE', 'WR2', 'RB']) },
  { id: 'dbl_hoss', name: 'Hitch-Seam', formation: 'doubles', personnel: '10', family: 'pass', concept: 'hoss', side: 'right', tag: 'pass',
    desc: 'Both slots run seams; the outside receivers sit on hitches.',
    offense: s => custom('curls', s, { WR1: route('hitch'), WR2: route('hitch'), WR3: route('seam'), TE: route('seam') }, ['WR3', 'TE', 'WR1', 'WR2', 'RB']) },
  { id: 'ace_outs', name: 'Outs', formation: 'ace', personnel: '12', family: 'pass', concept: 'outs', side: 'right', tag: 'pass',
    desc: 'Both outside receivers run 10-yard outs; a tight end seams, the other to the flat.',
    offense: s => custom('curls', s, { WR1: route('out'), WR2: route('out'), TE: route('seam'), WR3: route('flat') }, ['WR1', 'WR2', 'WR3', 'TE', 'RB']) },
  { id: 'trips_shallow', name: 'Shallow', formation: 'trips', personnel: '11', family: 'pass', concept: 'shallow', side: 'right', tag: 'pass',
    desc: 'Inside man drags across shallow under a dig; a curl on the single side.',
    offense: s => custom('curls', s, { TE: route('drag_low'), WR3: route('dig'), WR2: route('go'), WR1: route('curl') }, ['TE', 'WR3', 'WR1', 'WR2', 'RB']) },
  { id: 'trips_screen', name: 'RB Screen', formation: 'trips', personnel: '11', family: 'pass', concept: 'rb_screen', side: 'right', tag: 'pass',
    desc: 'Two linemen release late in front of the back; receivers clear deep.', offense: s => passOffense('rb_screen', s) },
  { id: 'ace_pa_cross', name: 'PA Cross', formation: 'ace', personnel: '12', family: 'pass', concept: 'pa_cross', side: 'right', tag: 'pass',
    desc: 'Run fake to the back; the tight end crosses deep under a post, with a curl away and the flat.',
    offense: s => playAction(s, { TE: route('dig'), WR1: route('post'), WR2: route('curl'), WR3: route('flat') }, ['TE', 'WR1', 'WR3', 'WR2']) },
  { id: 'goal_pa_flat', name: 'PA Flat', formation: 'goal', personnel: '22', family: 'pass', concept: 'pa_flat', side: 'right', tag: 'pass',
    desc: 'Run fake to the back; the tight end slips to the flat with a drag under him and a fade outside.',
    offense: s => playAction(s, { TE: route('flat'), WR3: route('drag_low'), WR1: route('go'), WR2: { kind: 'block' } }, ['TE', 'WR3', 'WR1']) }
];

// Defense. Zones are [forward0, forward1, lateral0, lateral1] yards from the
// offense's line, written for a right-side call and mirrored for a left one.
// C1 and C3 are the executor's own Cover 1 and Cover 3 shells, number for number.
const ZONE3 = { MLB: [3, 12, -2, 8], WLB: [3, 12, 8, 26], NB: [3, 12, -26, -8], SS: [3, 12, -8, 2], LCB: [12, 30, 8, 27], RCB: [12, 30, -27, -8], FS: [12, 30, -8, 8] };
const MAN1 = { LCB: 'WR1', RCB: 'WR2', NB: 'WR3', MLB: 'RB', WLB: 'TE' };
const COVER2 = { LCB: [0, 10, 8, 27], RCB: [0, 10, -27, -8], FS: [12, 35, 0, 27], SS: [12, 35, -27, 0], MLB: [3, 12, -6, 6], WLB: [3, 12, 6, 16], NB: [3, 12, -16, -6] };
const TAMPA2 = { ...COVER2, MLB: [8, 20, -6, 6] };
const COVER4 = { LCB: [12, 35, 13, 27], RCB: [12, 35, -27, -13], FS: [12, 35, 0, 13], SS: [12, 35, -13, 0], MLB: [3, 12, -6, 6], WLB: [3, 12, 6, 20], NB: [3, 12, -20, -6] };

export const DEFENSE = [
  { id: 'base_c1', name: 'Cover 1', front: 'base_43_over', group: 'man', zones: ZONE3, man: MAN1, rush: {}, desc: 'Man across with a free safety deep.' },
  { id: 'base_c2', name: 'Cover 2', front: 'base_43_over', group: 'zone', zones: COVER2, man: {}, rush: {}, desc: 'Two deep halves; corners squat in the flats.' },
  { id: 'base_c3', name: 'Cover 3', front: 'base_43_over', group: 'zone', zones: ZONE3, man: {}, rush: {}, desc: 'Three deep thirds, four underneath.' },
  { id: 'base_tampa2', name: 'Tampa 2', front: 'base_43_over', group: 'zone', zones: TAMPA2, man: {}, rush: {}, desc: 'Cover 2 with the Mike running the deep middle.' },
  { id: 'base_sam', name: 'Sam Blitz', front: 'base_43_over', group: 'blitz', zones: { FS: [12, 30, -8, 8] }, man: { LCB: 'WR1', RCB: 'WR2', SS: 'WR3', MLB: 'RB', WLB: 'TE' }, rush: { NB: 'outside' }, desc: 'Strongside backer comes off the edge; man behind it.' },
  { id: 'base_mike', name: 'Mike Blitz', front: 'base_43_over', group: 'blitz', zones: { FS: [12, 30, -8, 8] }, man: { LCB: 'WR1', RCB: 'WR2', NB: 'WR3', WLB: 'TE', SS: 'RB' }, rush: { MLB: 'direct' }, desc: 'Middle backer shoots the A gap; man behind it.' },
  { id: 'nickel_man', name: 'Nickel Man', front: 'nickel_over', group: 'man', zones: ZONE3, man: MAN1, rush: {}, desc: 'Five DBs in man with a free safety deep.' },
  { id: 'nickel_c2', name: 'Nickel Cover 2', front: 'nickel_over', group: 'zone', zones: COVER2, man: {}, rush: {}, desc: 'Two deep halves with five underneath.' },
  { id: 'nickel_c3', name: 'Nickel Cover 3', front: 'nickel_over', group: 'zone', zones: ZONE3, man: {}, rush: {}, desc: 'Three deep thirds from the nickel.' },
  { id: 'nickel_c4', name: 'Nickel Cover 4', front: 'nickel_over', group: 'zone', zones: COVER4, man: {}, rush: {}, desc: 'Quarters: four deep, three underneath.' },
  { id: 'nickel_slot', name: 'Slot Blitz', front: 'nickel_over', group: 'blitz', zones: { FS: [12, 30, -8, 8] }, man: { LCB: 'WR1', RCB: 'WR2', SS: 'WR3', MLB: 'RB', WLB: 'TE' }, rush: { NB: 'outside' }, desc: 'Nickel corner blitzes off the slot; man behind it.' },
  { id: 'nickel_double_a', name: 'Double A Gap', front: 'nickel_over', group: 'blitz', zones: {}, man: { LCB: 'WR1', RCB: 'WR2', NB: 'WR3', SS: 'TE', FS: 'RB' }, rush: { MLB: 'direct', WLB: 'direct' }, desc: 'Both backers blitz the A gaps; zero coverage behind.' }
];

export const offenseCall = id => OFFENSE.find(c => c.id === id);
export const defenseCall = id => DEFENSE.find(c => c.id === id);
const mirror = (b, side) => side === 'left' ? [b[0], b[1], -b[3], -b[2]] : [...b];

// One task per non-lineman defender. A man defender whose receiver does not
// release (he blocks) plays the Cover 3 zone for his spot instead.
function coverTasks(call, side, offense) {
  const tasks = {};
  for (const slot of ['MLB', 'WLB', 'NB', 'SS', 'LCB', 'RCB', 'FS']) {
    if (call.rush[slot]) { tasks[slot] = { kind: 'rush', rush_lane: call.rush[slot] }; continue; }
    const target = call.man[slot];
    if (target && (!offense || offense[target]?.kind === 'route')) { tasks[slot] = { kind: 'man', target_slot: target }; continue; }
    tasks[slot] = { kind: 'zone', bounds: mirror(call.zones[slot] ?? ZONE3[slot], side) };
  }
  return tasks;
}

export function playAssignments(off, def, side = off.side) {
  if (off.family === 'run') {
    const a = off.run(side);
    // The four linemen keep their run fits; the others start in the call's
    // coverage (or rush) and then read the run, as withRunCoverage does.
    for (const [slot, task] of Object.entries(coverTasks(def, side, null))) {
      a.defense[slot].pre_snap = task.kind === 'rush' ? { kind: 'rush' } : task;
    }
    return a;
  }
  const offense = off.offense(side);
  const defense = Object.fromEntries(['LEDGE', 'LDT', 'RDT', 'REDGE'].map(s => [s, { kind: 'rush' }]));
  defense.LEDGE.rush_lane = 'outside'; defense.REDGE.rush_lane = 'outside';
  Object.assign(defense, coverTasks(def, side, offense));
  return { schema_version: exampleAssignments('curls', 'man', side).schema_version, offense, defense };
}

// The request for buildViewerCall's custom path.
export function customCall(off, def, side = off.side) {
  return { id: off.id + '/' + def.id, family: off.family, concept: off.family === 'run' ? off.concept : 'assigned', assignments: playAssignments(off, def, side) };
}
