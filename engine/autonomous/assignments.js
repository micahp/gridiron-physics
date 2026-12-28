// A composable pre-snap assignment description. Validation alone does not
// mean a particular executor supports or executes these assignments.
import { assertNoOutcomeFields, OFFENSE_ROLES, DEFENSE_ROLES } from './schema.js';
import { routeOffsets } from '../routes.js';

export const ASSIGNMENT_SCHEMA = 'gridiron.assignments.v1';
const DEFENSE_KINDS = new Set(['man', 'zone', 'rush', 'read']);
const RUN_GAPS = new Set(['backside_c', 'backside_b', 'backside_a', 'play_side_a', 'play_side_b', 'play_side_c']);
const RUN_SUPPORT = new Set(['force', 'alley', 'deep', 'corner']);
// Run concepts whose linemen block named defenders (some pull) rather than
// zone tracks, and which linemen each may pull.
const GAP_RUN_CONCEPTS = new Set(['power_o', 'counter', 'trap', 'iso']);
const PULLERS = { power_o: ['LG', 'RG'], counter: ['LT', 'LG', 'RG', 'RT'], trap: ['LG', 'RG'], iso: [] };

export function validateAssignments(input, { executable = false, family = 'pass', concept = 'inside_zone',front=null,direction=null } = {}) {
  assertNoOutcomeFields(input);
  if (!input || input.schema_version !== ASSIGNMENT_SCHEMA) throw new TypeError('unsupported assignment schema');
  if (!input.offense || !input.defense) throw new TypeError('both assignment sides are required');
  for (const [slot, task] of Object.entries(input.offense)) {
    if (!OFFENSE_ROLES.includes(slot) || !task || !['route', 'block', 'quarterback', 'runner', 'zone_block', 'pull_block', 'mesh_runner'].includes(task.kind)) {
      throw new TypeError(`unsupported offensive assignment: ${slot}`);
    }
    if (task.kind === 'route') routeOffsets(task.route, task.lateral ?? 1);
    if (task.check_release != null && typeof task.check_release !== 'boolean') throw new TypeError('check_release must be boolean');
  }
  if (family !== 'pass' && family !== 'run') throw new RangeError('assignment family must be pass or run');
  if (executable) {
    for (const slot of OFFENSE_ROLES) if (!input.offense[slot]) throw new TypeError(`missing offensive assignment: ${slot}`);
    for (const slot of DEFENSE_ROLES) if (!input.defense[slot]) throw new TypeError(`missing defensive assignment: ${slot}`);
    if (family === 'run') {
      const runnerSlot = concept === 'jet_sweep' ? 'WR3' : 'RB';
      const exchange = concept === 'pitch' ? 'pitch' : 'handoff';
      if (input.offense.QB.kind !== 'quarterback' || input.offense.QB.action !== exchange || input.offense.QB.target_slot !== runnerSlot) {
        throw new TypeError('run QB exchange must match concept and runner');
      }
      const runner = input.offense[runnerSlot];
      if (runner.kind !== 'runner' || !RUN_GAPS.has(runner.aiming_gap) || runner.read !== 'daylight') {
        throw new TypeError('run carrier needs a declared aiming gap and daylight read');
      }
      const qbKeys = ['kind', 'action', 'target_slot'];
      const rbKeys = ['kind', 'aiming_gap', 'read'];
      if (Object.keys(input.offense.QB).some((key) => !qbKeys.includes(key))) throw new TypeError('unsupported run QB assignment field');
      if (Object.keys(runner).some((key) => !rbKeys.includes(key))) throw new TypeError('unsupported run RB assignment field');
      // Gap schemes name every lineman's target; zone schemes give tracks.
      const gapScheme = GAP_RUN_CONCEPTS.has(concept);
      for (const slot of ['LT', 'LG', 'C', 'RG', 'RT']) {
        const task = input.offense[slot];
        if (gapScheme) {
          if (!['block', 'pull_block'].includes(task.kind) || !DEFENSE_ROLES.includes(task.target_slot))
            throw new TypeError(`${slot} needs a named ${concept === 'power_o' ? 'power' : concept} blocking target`);
          const allowed = task.kind === 'pull_block' ? ['kind', 'target_slot', 'waypoints'] : ['kind', 'target_slot', 'combination_with'];
          if (Object.keys(task).some(key => !allowed.includes(key))) throw new TypeError(`unsupported ${concept === 'power_o' ? 'power' : concept} blocking field`);
          if (task.kind === 'pull_block' && (!PULLERS[concept].includes(slot) || !Array.isArray(task.waypoints)
            || task.waypoints.length !== 3 || task.waypoints.some(p => !Array.isArray(p) || p.length !== 2
              || !p.every(Number.isFinite) || p[0] > 0 || p[0] < -5 || Math.abs(p[1]) > 8))) {
            throw new TypeError(slot.endsWith('G') ? 'pulling guard needs three bounded backfield landmarks' : 'pulling tackle needs three bounded backfield landmarks');
          }
        } else {
          if (task.kind !== 'zone_block' || !RUN_GAPS.has(task.track_gap)) throw new TypeError(`${slot} needs a zone-block track gap`);
          if (Object.keys(task).some((key) => !['kind', 'track_gap','combination_with'].includes(key))) throw new TypeError(`unsupported ${slot} zone-block assignment field`);
        }
        if(task.combination_with!=null){
          const order=['LT','LG','C','RG','RT'];
          const partner=input.offense[task.combination_with];
          if(!order.includes(task.combination_with)||Math.abs(order.indexOf(slot)-order.indexOf(task.combination_with))!==1||
              partner?.kind!==task.kind||partner.combination_with!==slot)
            throw new TypeError('combination block requires reciprocal adjacent assignments of one kind');
        }
      }
      const pulls = ['LT','LG','C','RG','RT'].filter(slot => input.offense[slot].kind === 'pull_block');
      if (concept === 'power_o' && ['LG','RG'].filter(slot => input.offense[slot].kind === 'pull_block').length !== 1)
        throw new TypeError('power O requires exactly one pulling guard');
      // Counter: the backside guard kicks out and the backside tackle wraps.
      // Both run from the backside, away from the called direction.
      const backside = direction === 'left' ? ['RG', 'RT'] : direction === 'right' ? ['LT', 'LG'] : null;
      if (concept === 'counter' && !(pulls.join() === 'LT,LG' || pulls.join() === 'RG,RT'))
        throw new TypeError('counter requires the guard and tackle on one side to pull');
      if (concept === 'counter' && backside && pulls.join() !== backside.join())
        throw new TypeError('counter pulls the backside guard and tackle');
      // Trap: one guard pulls to block a defensive tackle the line let through.
      if (concept === 'trap' && (pulls.length !== 1 || !['LG','RG'].includes(pulls[0])
          || !['LDT','RDT'].includes(input.offense[pulls[0]].target_slot)))
        throw new TypeError('trap requires one pulling guard on a defensive tackle');
      if (concept === 'trap' && backside && (!backside.includes(pulls[0])
          || input.offense[pulls[0]].target_slot !== (direction === 'left' ? 'LDT' : 'RDT')))
        throw new TypeError('trap pulls the backside guard onto the play-side tackle');
      if (concept === 'iso' && pulls.length) throw new TypeError('iso has no pulling linemen');
      if (concept === 'iso' && !['TE','WR3'].some(slot => slot !== runnerSlot && ['MLB','WLB'].includes(input.offense[slot].target_slot)))
        throw new TypeError('iso requires a lead blocker on a linebacker');
      if (concept === 'duo' && ['LT','LG','C','RG','RT'].filter(slot => input.offense[slot].combination_with).length < 4)
        throw new TypeError('duo requires two double-team pairs');
      if (concept === 'outside_zone' && !['play_side_b','play_side_c'].includes(input.offense[runnerSlot].aiming_gap))
        throw new TypeError('outside zone aims outside the guard');
      for (const slot of ['RB','TE', 'WR1', 'WR2', 'WR3'].filter(s => s !== runnerSlot)) {
        const task = input.offense[slot];
        if (task.kind !== 'block' || !DEFENSE_ROLES.includes(task.target_slot)) throw new TypeError(`${slot} needs a named run-block target`);
        if (Object.keys(task).some((key) => !['kind', 'target_slot'].includes(key))) throw new TypeError(`unsupported ${slot} run-block assignment field`);
      }
      const gapRoles=['LEDGE','LDT','RDT','REDGE','MLB',...(front==='dime_41'?[]:['WLB'])];
      const supportRoles=['NB','LCB','RCB','SS','FS',...(front==='dime_41'?['WLB']:[])];
      for (const slot of gapRoles) {
        const task = input.defense[slot];
        if (task.kind !== 'gap_fit' || !RUN_GAPS.has(task.gap)) throw new TypeError(`${slot} needs a declared defensive gap fit`);
        if (Object.keys(task).some((key) => !['kind', 'gap','pre_snap'].includes(key))) throw new TypeError(`unsupported ${slot} gap-fit assignment field`);
      }
      for (const slot of supportRoles) {
        const task = input.defense[slot];
        if (task.kind !== 'run_support' || !RUN_SUPPORT.has(task.responsibility)) throw new TypeError(`${slot} needs a declared run-support responsibility`);
        if (Object.keys(task).some((key) => !['kind', 'responsibility','pre_snap'].includes(key))) throw new TypeError(`unsupported ${slot} run-support assignment field`);
      }
      for (const [slot, task] of Object.entries(input.offense)) {
        if (slot !== 'QB' && slot !== 'RB' && slot !== 'LT' && slot !== 'LG' && slot !== 'C' && slot !== 'RG' && slot !== 'RT'
            && slot !== 'TE' && slot !== 'WR1' && slot !== 'WR2' && slot !== 'WR3') throw new TypeError(`unsupported run assignment: ${slot}`);
        if (task.kind === 'pull_block' && !PULLERS[concept]?.includes(slot)) throw new TypeError('unexpected pull assignment');
        if (task.kind === 'mesh_runner' || task.kind === 'route' || task.kind === 'runner' && slot !== runnerSlot || task.kind === 'zone_block' && !['LT', 'LG', 'C', 'RG', 'RT'].includes(slot)) {
          throw new TypeError(`assignment kind does not fit run role: ${slot}`);
        }
      }
      for (const [slot, task] of Object.entries(input.defense)) {
        const shell=task.pre_snap;
        if(shell!=null){
          if(!['man','zone','rush'].includes(shell.kind))throw new TypeError('unsupported initial defensive shell');
          const allowed=shell.kind==='man'?['kind','target_slot']:shell.kind==='zone'?['kind','bounds']:['kind'];
          if(Object.keys(shell).some(k=>!allowed.includes(k)))throw new TypeError('unexpected initial defensive shell field');
          if(shell.kind==='man'&&!['RB','TE','WR1','WR2','WR3'].includes(shell.target_slot))throw new TypeError('invalid initial man target');
          if(shell.kind==='zone'&&(!Array.isArray(shell.bounds)||shell.bounds.length!==4||
            !shell.bounds.every(Number.isFinite)||shell.bounds[0]>=shell.bounds[1]||shell.bounds[2]>=shell.bounds[3]))
            throw new TypeError('invalid initial run zone');
        }
        if (task.kind === 'gap_fit' && !gapRoles.includes(slot)
            || task.kind === 'run_support' && !supportRoles.includes(slot)
            || ['man', 'zone', 'rush', 'read'].includes(task.kind)) throw new TypeError(`assignment kind does not fit run role: ${slot}`);
      }
    } else {
    if (input.offense.QB.kind !== 'quarterback') throw new TypeError('QB needs quarterback assignment');
    const rpo = input.offense.QB.rpo_read;
    const fake=input.offense.QB.play_action;
    if(fake!=null&&(!fake||rpo||Object.keys(fake).join(',')!=='mesh_seconds'||!Number.isFinite(fake.mesh_seconds)||fake.mesh_seconds<.5||fake.mesh_seconds>1.5||input.offense.RB.kind!=='mesh_runner'))throw new TypeError('invalid play-action mesh contract');
    if (rpo != null && (!rpo || Object.keys(rpo).sort().join(',') !== 'defender_slot,mesh_seconds'
        || !DEFENSE_ROLES.includes(rpo.defender_slot) || !Number.isFinite(rpo.mesh_seconds)
        || rpo.mesh_seconds < .5 || rpo.mesh_seconds > 1.5 || input.offense.RB.kind !== 'mesh_runner'))
      throw new TypeError('invalid RPO read/mesh contract');
    if (input.offense.RB.kind === 'mesh_runner' && !rpo&&!fake) throw new TypeError('mesh runner requires RPO or play-action');
    for (const [slot, task] of Object.entries(input.offense)) {
      const allowed = task.kind === 'route' ? ['kind', 'route', 'check_release'] :
        task.kind === 'quarterback' ? ['kind', 'decision_delay_seconds', 'read_order', 'rpo_read', 'play_action'] : task.kind === 'block' ? ['kind', 'protection_area', 'screen_release', 'rpo_track'] : ['kind'];
      if (Object.keys(task).some((key) => !allowed.includes(key))) throw new TypeError(`unsupported offensive assignment field: ${slot}`);
      if (task.kind === 'pull_block' || task.kind === 'runner' || task.kind === 'zone_block' || (task.kind==='mesh_runner' && (slot!=='RB'||!(rpo||fake)))) throw new TypeError('run assignment in pass call');
      if (task.rpo_track != null && (!rpo || !['LT','LG','C','RG','RT'].includes(slot) || !Number.isFinite(task.rpo_track) || Math.abs(task.rpo_track)>5)) throw new TypeError('invalid RPO blocking track');
      if (task.screen_release != null) {
        const r = task.screen_release;
        if (task.kind !== 'block' || !['LT','LG','C','RG','RT'].includes(slot)
          || !input.offense.RB || input.offense.RB.route !== 'rb_screen'
          || !r || Object.keys(r).sort().join(',') !== 'after_seconds,forward,lateral'
          || ![r.after_seconds,r.forward,r.lateral].every(Number.isFinite)
          || r.after_seconds < 0 || r.after_seconds > 3 || r.forward > -0.5 || r.forward < -5 || Math.abs(r.lateral) > 10)
          throw new TypeError('invalid behind-LOS screen release assignment');
      }
      if (task.decision_delay_seconds != null && (!Number.isFinite(task.decision_delay_seconds) || task.decision_delay_seconds < 0 || task.decision_delay_seconds > 4)) throw new RangeError('decision delay must be from 0 to 4 seconds');
      if (task.protection_area != null && (!Array.isArray(task.protection_area) || task.protection_area.length !== 2
          || !task.protection_area.every(Number.isFinite) || task.protection_area[0] >= task.protection_area[1])) {
        throw new TypeError(`invalid protection area: ${slot}`);
      }
      if (task.read_order != null && (slot !== 'QB' || !Array.isArray(task.read_order)
          || task.read_order.length === 0 || new Set(task.read_order).size !== task.read_order.length
          || task.read_order.some((target) => input.offense[target]?.kind !== 'route')
          || task.read_order.length !== Object.values(input.offense).filter((item) => item.kind === 'route').length)) {
        throw new TypeError('QB read order must list each assigned route exactly once');
      }
    }
    for (const slot of ['LT', 'LG', 'C', 'RG', 'RT']) {
      if (input.offense[slot].kind !== 'block') throw new TypeError(`${slot} must block`);
    }
    for (const slot of ['RB', 'TE', 'WR1', 'WR2', 'WR3']) {
      if (!['route', 'block', ...(slot==='RB'&&(rpo||fake)?['mesh_runner']:[])].includes(input.offense[slot].kind)) throw new TypeError(`${slot} must run a route or block`);
    }
    if (!['RB', 'TE', 'WR1', 'WR2', 'WR3'].some((slot) => input.offense[slot].kind === 'route')) throw new TypeError('at least one eligible route required');
    for (const [slot, task] of Object.entries(input.defense)) {
      const allowed = task.kind === 'man' ? ['kind', 'target_slot'] : task.kind === 'zone' ? ['kind', 'bounds'] : task.kind === 'rush' ? ['kind', 'rush_lane'] : ['kind'];
      if (Object.keys(task).some((key) => !allowed.includes(key))) throw new TypeError(`unsupported defensive assignment field: ${slot}`);
      if (task.kind === 'man' && !['RB','TE','WR1','WR2','WR3'].includes(task.target_slot))
        throw new TypeError(`${slot} man target must be an eligible receiver`);
      if (task.rush_lane != null && !['outside', 'direct'].includes(task.rush_lane)) throw new TypeError(`invalid rush lane: ${slot}`);
    }
    }
  }
  for (const [slot, task] of Object.entries(input.defense)) {
    if (!DEFENSE_ROLES.includes(slot) || !task || !(DEFENSE_KINDS.has(task.kind) || task.kind === 'gap_fit' || task.kind === 'run_support')) {
      throw new TypeError(`unsupported defensive assignment: ${slot}`);
    }
    if (task.kind === 'man' && !OFFENSE_ROLES.includes(task.target_slot)) throw new TypeError(`invalid man assignment: ${slot}`);
    if (task.kind === 'zone' && (!Array.isArray(task.bounds) || task.bounds.length !== 4 || !task.bounds.every(Number.isFinite)
        || task.bounds[0] >= task.bounds[1] || task.bounds[2] >= task.bounds[3])) throw new TypeError(`invalid zone bounds: ${slot}`);
    if (task.kind === 'block' && task.target_slot != null && !DEFENSE_ROLES.includes(task.target_slot)) throw new TypeError(`invalid run-block target: ${slot}`);
    if (task.kind === 'gap_fit' && !RUN_GAPS.has(task.gap)) throw new TypeError(`invalid gap fit: ${slot}`);
    if (task.kind === 'run_support' && !RUN_SUPPORT.has(task.responsibility)) throw new TypeError(`invalid run-support responsibility: ${slot}`);
  }
  return input;
}
