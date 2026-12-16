// Authored demonstration calls assembled from shared route primitives.
// These are not team playbooks or historical team tendencies.
import { ASSIGNMENT_SCHEMA } from './assignments.js';
import { insideZoneInitialOffsets } from '../autonomous-run.js';
import { RUSH_FRONT } from './formation-alignment.js';

export function exampleAssignments(concept, coverage, direction = 'right') {
  if(concept==='slant_flat_double_primary'){
    // Counterfactual defensive call: two defenders explicitly cover the
    // primary slant, leaving other routes to the ordinary coverage rules.
    const a=exampleAssignments('slant_flat',coverage,direction);
    a.defense.RCB={kind:'man',target_slot:'WR2'};
    a.defense.FS={kind:'man',target_slot:'WR2'};
    return a;
  }
  if(concept==='play_action'||concept==='play_action_control'){
    // Same routes, pass protection and defense as each other. The only
    // designed difference is the backfield fake versus straight drop.
    const a=exampleAssignments('rpo',coverage,direction);
    delete a.offense.QB.rpo_read;
    for(const t of Object.values(a.offense))delete t.rpo_track;
    // Time-matched read eligibility in both arms (not forced release).
    a.offense.QB.decision_delay_seconds=.55;
    if(concept==='play_action')a.offense.QB.play_action={mesh_seconds:.55};
    else a.offense.RB={kind:'block'};
    return a;
  }
  const routes = {
    slant_flat: { WR1: 'go', WR2: 'slant', WR3: 'flat', RB: 'check' },
    curls: { WR1: 'curl', WR2: 'curl', WR3: 'out', RB: 'check' },
    four_verticals: { WR1: 'go', WR2: 'go', WR3: 'seam', TE: 'seam' },
    rb_screen: { WR1: 'go', WR2: 'go', WR3: 'seam', RB: 'rb_screen' },
    flood: { WR1:'dig', WR2:'go', WR3:'out', TE:'flat', RB:'check' },
    smash: { WR1:'go', WR2:'hitch', WR3:'corner', RB:'check' },
    mesh: { WR1:'drag_low', WR2:'drag_high', WR3:'curl', TE:'seam', RB:'check' },
    stick: { WR1:'slant', WR2:'go', WR3:'flat', TE:'stick', RB:'check' },
    dagger: { WR1:'go', WR2:'dig', WR3:'seam', RB:'check' },
    rpo: {WR1:'go',WR2:'slant',WR3:'flat'},
  }[concept];
  if (!routes) throw new RangeError(`unsupported example concept: ${concept}`);
  if (!['man', 'zone', 'man_blitz', 'zone_blitz'].includes(coverage)) throw new RangeError(`unsupported example coverage: ${coverage}`);
  if (!['left', 'right'].includes(direction)) throw new RangeError(`unsupported example direction: ${direction}`);
  const readOrder = {
    slant_flat: ['WR2', 'WR3', 'WR1', 'RB'],
    curls: ['WR2', 'WR1', 'WR3', 'RB'],
    four_verticals: ['WR3', 'TE', 'WR1', 'WR2'],
    rb_screen: ['RB', 'WR1', 'WR2', 'WR3'],
    flood:['WR3','TE','WR2','WR1','RB'],
    smash:['WR3','WR2','WR1','RB'],
    mesh:['WR1','WR2','WR3','TE','RB'],
    stick:['TE','WR3','WR2','WR1','RB'],
    dagger:['WR2','WR3','WR1','RB'],
    rpo:['WR2','WR3','WR1'],
  }[concept];
  const offense = { QB: { kind: 'quarterback', read_order: readOrder } };
  for (const slot of ['LT', 'LG', 'C', 'RG', 'RT', 'RB', 'TE', 'WR1', 'WR2', 'WR3']) {
    offense[slot] = routes[slot] ? { kind: 'route', route: routes[slot], ...(slot === 'RB' && concept !== 'rb_screen' ? { check_release: true } : {}) } : { kind: 'block' };
  }
  const protectionAreas = { LT: [0.8, 7], LG: [-0.3, 3], C: [-1.4, 1.4], RG: [-3, 0.3], RT: [-7, -0.8] };
  for (const [slot, protection_area] of Object.entries(protectionAreas)) offense[slot].protection_area = protection_area;
  if (concept === 'rpo') {
    offense.QB.rpo_read={defender_slot:'MLB',mesh_seconds:.85};
    offense.RB={kind:'mesh_runner'};
    const sign=direction==='left'?1:-1;
    const tracks={LT:2.25,LG:1.12,C:0,RG:-1.12,RT:-2.25};
    for(const [slot,l] of Object.entries(tracks)) offense[slot].rpo_track=l+sign*.6;
  }
  if (concept === 'rb_screen') {
    // RB is offset opposite the declared concept side in the existing shotgun alignment.
    const sign = direction === 'right' ? 1 : -1;
    const blockers = sign > 0 ? ['LG','LT'] : ['RG','RT'];
    // Coordinate the pass progression with the linemen's release and RB route.
    // Authored delayed screen timing, not a sampled completion or fitted rate.
    offense.QB.decision_delay_seconds=.65;
    for (const [i,slot] of blockers.entries()) offense[slot].screen_release =
      {after_seconds:0.45,forward:-.5,lateral:sign*(6.0+i*2.0)};
  }
  const defense = Object.fromEntries(['LEDGE', 'LDT', 'RDT', 'REDGE'].map((slot) => [slot, { kind: 'rush' }]));
  defense.LEDGE.rush_lane = 'outside';
  defense.REDGE.rush_lane = 'outside';
  // Cover 3: three deep thirds and four underneath zones. Coordinates are
  // forward and lateral yards relative to the offense's line of scrimmage.
  const zones = { MLB: [3, 12, -2, 8], WLB: [3, 12, 8, 26], NB: [3, 12, -26, -8],
    SS: [3, 12, -8, 2], LCB: [12, 30, 8, 27], RCB: [12, 30, -27, -8],
    FS: [12, 30, -8, 8] };
  const man = { LCB: 'WR1', RCB: 'WR2', NB: 'WR3', MLB: 'RB', WLB: 'TE' };
  for (const [slot, originalBounds] of Object.entries(zones)) {
    const bounds = direction === 'left'
      ? [originalBounds[0], originalBounds[1], -originalBounds[3], -originalBounds[2]] : originalBounds;
    const target = man[slot];
    defense[slot] = coverage.startsWith('man') && target && offense[target].kind === 'route'
      ? { kind: 'man', target_slot: target } : { kind: 'zone', bounds };
  }
  // Five-man pressure retains the actual man/zone assignments for other defenders.
  // This is an authored pressure variant, not a complete NFL blitz taxonomy.
  if (coverage === 'man_blitz') defense.SS = {kind:'rush',rush_lane:'direct'};
  if (coverage === 'zone_blitz') defense.MLB = {kind:'rush',rush_lane:'direct'};
  return { schema_version: ASSIGNMENT_SCHEMA, offense, defense };
}

const MIRROR_GAP = {
  backside_c: 'play_side_c', backside_b: 'play_side_b', backside_a: 'play_side_a',
  play_side_a: 'backside_a', play_side_b: 'backside_b', play_side_c: 'backside_c',
};

/**
 * An authored executable inside-zone diagram. Its assignments are a V1
 * implementation choice and make no claim about a particular team's calls.
 */
export function exampleRunAssignments(direction = 'right') {
  if (!['left', 'right'].includes(direction)) throw new RangeError(`unsupported run direction: ${direction}`);
  const left = direction === 'left';
  const track = left
    ? { LT: 'play_side_c', LG: 'play_side_b', C: 'play_side_a', RG: 'backside_a', RT: 'backside_c' }
    : { LT: 'backside_c', LG: 'backside_a', C: 'play_side_a', RG: 'play_side_b', RT: 'play_side_c' };
  const offense = {
    QB: { kind: 'quarterback', action: 'handoff', target_slot: 'RB' },
    RB: { kind: 'runner', aiming_gap: 'play_side_a', read: 'daylight' },
  };
  for (const [slot, gap] of Object.entries(track)) offense[slot] = { kind: 'zone_block', track_gap: gap };
  offense.TE = { kind: 'block', target_slot: left ? 'LEDGE' : 'REDGE' };
  offense.WR1 = { kind: 'block', target_slot: 'LCB' };
  offense.WR2 = { kind: 'block', target_slot: 'RCB' };
  offense.WR3 = { kind: 'block', target_slot: 'NB' };

  const baseGaps = {
    LEDGE: 'backside_c', LDT: 'backside_a', RDT: 'play_side_a', REDGE: 'play_side_c',
    MLB: 'play_side_a', WLB: 'backside_b',
  };
  const defense = Object.fromEntries(Object.entries(baseGaps).map(([slot, gap]) => [slot,
    { kind: 'gap_fit', gap: left ? MIRROR_GAP[gap] : gap }]));
  for (const [slot, responsibility] of Object.entries({
    NB: 'force', LCB: 'corner', RCB: 'corner', SS: 'alley', FS: 'deep',
  })) defense[slot] = { kind: 'run_support', responsibility };
  return { schema_version: ASSIGNMENT_SCHEMA, offense, defense };
}


/** Authored Power O: backside guard pulls behind the line to kick out the edge.
 * All other linemen have explicit down-block/second-level responsibilities.
 * No force, yardage or blocking success is prescribed. */
export function examplePowerAssignments(direction = 'right') {
  const a = exampleRunAssignments(direction);
  const left = direction === 'left';
  const s = left ? 1 : -1;
  const guard = left ? 'RG' : 'LG';
  const targets = left ? {RT:'REDGE',C:'RDT',LG:'LDT',LT:'MLB'}
                       : {LT:'LEDGE',C:'LDT',RG:'RDT',RT:'MLB'};
  for (const [slot,target_slot] of Object.entries(targets)) a.offense[slot] = {kind:'block',target_slot};
  // Power's double team: play-side guard and tackle on the tackle's inside
  // neighbor, then the tackle climbs to his linebacker if he can.
  const [near, far] = left ? ['LG','LT'] : ['RG','RT'];
  a.offense[near].combination_with = far; a.offense[far].combination_with = near;
  a.offense[guard] = {kind:'pull_block',target_slot:left?'LEDGE':'REDGE',
    waypoints:[[-1.6,-s*1.12],[-1.6,s*2.6],[-0.25,s*3.6]]};
  a.offense.TE = {kind:'block',target_slot:'WLB'};
  a.offense.RB.aiming_gap = 'play_side_b';
  return a;
}


/** Receiver crosses the formation before the snap, then receives a handoff.
 * The normal RB is a blocker, not a disguised WR or forced ball carrier. */
export function exampleJetAssignments(direction = 'right') {
  const a=exampleRunAssignments(direction);
  a.offense.QB.target_slot='WR3';
  a.offense.WR3={kind:'runner',aiming_gap:'play_side_c',read:'daylight'};
  a.offense.RB={kind:'block',target_slot:'NB'};
  return a;
}

/** Backward toss into the perimeter. The executor must observe the exchange. */
export function examplePitchAssignments(direction = 'right') {
  const a=exampleRunAssignments(direction);
  a.offense.QB.action='pitch';
  a.offense.RB.aiming_gap='play_side_c';
  return a;
}


/** Outside zone (stretch): every lineman takes a play-side track, the
 * play-side guard and tackle work a double team, and the back aims outside
 * the tackle from a wider mesh. Where he cuts is his own daylight read. */
export function exampleOutsideZoneAssignments(direction = 'right') {
  const a = exampleRunAssignments(direction);
  const left = direction === 'left';
  const track = left
    ? { LT: 'play_side_c', LG: 'play_side_b', C: 'play_side_a', RG: 'backside_a', RT: 'backside_b' }
    : { LT: 'backside_b', LG: 'backside_a', C: 'play_side_a', RG: 'play_side_b', RT: 'play_side_c' };
  for (const [slot, gap] of Object.entries(track)) a.offense[slot] = { kind: 'zone_block', track_gap: gap };
  const [g, t] = left ? ['LG', 'LT'] : ['RG', 'RT'];
  a.offense[g].combination_with = t; a.offense[t].combination_with = g;
  a.offense.RB.aiming_gap = 'play_side_c';
  return a;
}

/** Duo: two double teams (backside guard and center, play-side guard and
 * tackle) climb to the linebackers; the back presses the play-side A gap. */
export function exampleDuoAssignments(direction = 'right') {
  const a = exampleRunAssignments(direction);
  const left = direction === 'left';
  const track = left
    ? { LT: 'play_side_b', LG: 'play_side_a', C: 'backside_a', RG: 'backside_a', RT: 'backside_b' }
    : { LT: 'backside_b', LG: 'backside_a', C: 'backside_a', RG: 'play_side_a', RT: 'play_side_b' };
  for (const [slot, gap] of Object.entries(track)) a.offense[slot] = { kind: 'zone_block', track_gap: gap };
  for (const [x, y] of left ? [['RG', 'C'], ['LG', 'LT']] : [['LG', 'C'], ['RG', 'RT']]) {
    a.offense[x].combination_with = y; a.offense[y].combination_with = x;
  }
  a.offense.RB.aiming_gap = 'play_side_a';
  return a;
}

/** Counter: the back jabs away, the backside guard pulls to kick out the
 * play-side edge and the backside tackle wraps through the hole to a
 * linebacker. The play side blocks down; the other tight end hinges. */
export function exampleCounterAssignments(direction = 'right') {
  const a = exampleRunAssignments(direction);
  const left = direction === 'left';
  const s = left ? 1 : -1;
  const [guard, tackle] = left ? ['RG', 'RT'] : ['LG', 'LT'];
  const targets = left ? { LT: 'WLB', LG: 'LDT', C: 'RDT' } : { RT: 'WLB', RG: 'RDT', C: 'LDT' };
  for (const [slot, target_slot] of Object.entries(targets)) a.offense[slot] = { kind: 'block', target_slot };
  a.offense[guard] = { kind: 'pull_block', target_slot: left ? 'LEDGE' : 'REDGE',
    waypoints: [[-1.0, -s * 0.4], [-1.3, s * 2.0], [-0.3, s * 3.6]] };
  a.offense[tackle] = { kind: 'pull_block', target_slot: 'MLB',
    waypoints: [[-2.0, -s * 1.6], [-1.9, s * 1.2], [-0.3, s * 1.8]] };
  a.offense.TE = { kind: 'block', target_slot: 'NB' };
  a.offense.RB.aiming_gap = 'play_side_b';
  return a;
}

/** Trap: the line lets the play-side defensive tackle in and blocks past
 * him; the backside guard pulls flat to trap that tackle. Quick hitter. */
export function exampleTrapAssignments(direction = 'right') {
  const a = exampleRunAssignments(direction);
  const left = direction === 'left';
  const s = left ? 1 : -1;
  const guard = left ? 'RG' : 'LG';
  const targets = left ? { RT: 'REDGE', C: 'RDT', LG: 'MLB', LT: 'WLB' }
                       : { LT: 'LEDGE', C: 'LDT', RG: 'MLB', RT: 'WLB' };
  for (const [slot, target_slot] of Object.entries(targets)) a.offense[slot] = { kind: 'block', target_slot };
  a.offense[guard] = { kind: 'pull_block', target_slot: left ? 'LDT' : 'RDT',
    waypoints: [[-1.6, -s * 1.12], [-1.6, s * 0.3], [-0.3, s * 1.25]] };
  a.offense.TE = { kind: 'block', target_slot: left ? 'LEDGE' : 'REDGE' };
  a.offense.RB.aiming_gap = 'play_side_a';
  return a;
}

/** Iso: the line blocks the four down linemen and the backside linebacker;
 * a lead blocker (the fullback in WR3's slot) isolates the Mike. */
export function exampleIsoAssignments(direction = 'right') {
  const a = exampleRunAssignments(direction);
  const left = direction === 'left';
  const targets = left ? { RT: 'REDGE', RG: 'RDT', C: 'WLB', LG: 'LDT', LT: 'LEDGE' }
                       : { LT: 'LEDGE', LG: 'LDT', C: 'WLB', RG: 'RDT', RT: 'REDGE' };
  for (const [slot, target_slot] of Object.entries(targets)) a.offense[slot] = { kind: 'block', target_slot };
  a.offense.TE = { kind: 'block', target_slot: 'NB' };
  a.offense.WR3 = { kind: 'block', target_slot: 'MLB' };
  a.offense.RB.aiming_gap = 'play_side_a';
  return a;
}

/** Carry the declared pre-snap responsibility into the run-read phase.
 * No defender gets a privileged "run called" signal from this adapter. */
export function withRunCoverage(assignments,coverage,direction='right'){
  if(!['man','zone','man_blitz','zone_blitz'].includes(coverage))throw new RangeError('unsupported run shell');
  const a=structuredClone(assignments);
  // Use the existing coverage geometry and role mappings, not a second zone model.
  const shell=exampleAssignments('mesh',coverage,direction).defense;
  for(const [slot,task] of Object.entries(shell)){
    // The original four DL run their existing gap fits; the extra rusher
    // is a real initial pressure assignment before reading the carrier.
    if(['LEDGE','LDT','RDT','REDGE'].includes(slot))continue;
    const initial=task.kind==='rush'?{kind:'rush'}:task;
    a.defense[slot].pre_snap=structuredClone(initial);
  }
  return a;
}

/** Explicit authored center/playside guard combination responsibility.
 * The pair may engage only a shared locally observed first-level threat.
 * Neither contact nor successful second-level climb is prescribed. */
export function withCombinationBlocking(assignments,direction='right'){
  if(!['left','right'].includes(direction))throw new RangeError('invalid combination direction');
  const a=structuredClone(assignments),guard=direction==='left'?'LG':'RG';
  if(a.offense.C.kind!=='zone_block'||a.offense[guard].kind!=='zone_block')
    throw new RangeError('combination requires zone-block roles');
  a.offense.C.combination_with=guard;
  a.offense[guard].combination_with='C';
  return a;
}

/** Inside zone with a called double team. The play caller asks for it; no run
 * gets one by default. The front must suit it: nobody over the center and a
 * lineman over the play-side guard (stage-one spec, coordination principles).
 * Every lineman covers the blocker nearest to him before the snap. The pair is
 * an assignment, not a result: they double only a tackle both reach, and no
 * climb is promised. */
export function withFrontCombination(assignments,front,direction='right'){
  const offsets=insideZoneInitialOffsets({front:RUSH_FRONT[front],runSide:direction});
  const line=['LT','LG','C','RG','RT'],lateral=(slot)=>offsets['O.'+slot].l;
  const covered=new Set(Object.entries(offsets).filter(([id])=>/^D\.(LDE|LDT|NT|RDT|RDE)$/.test(id))
    .map(([,at])=>line.reduce((best,slot)=>Math.abs(lateral(slot)-at.l)<Math.abs(lateral(best)-at.l)?slot:best)));
  if(covered.has('C')||!covered.has(direction==='left'?'LG':'RG'))throw new RangeError(`double team does not fit ${front}`);
  return withCombinationBlocking(assignments,direction);
}
