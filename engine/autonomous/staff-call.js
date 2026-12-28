// Pure assignment compiler. Inputs are already committed. No score, seed or outcome.
import {exampleAssignments, exampleRunAssignments, examplePowerAssignments,
  exampleJetAssignments, examplePitchAssignments} from './example-assignments.js';
import {validateAssignments} from './assignments.js';

const runs = {inside_zone:exampleRunAssignments, power_o:examplePowerAssignments,
  jet_sweep:exampleJetAssignments, pitch:examplePitchAssignments};
export const catalog = {
  version:'staff-v1', formation:'singleback_11', front:'nickel_over',
  run:Object.keys(runs),
  pass:['slant_flat','mesh','flood','curls','four_verticals','stick','smash','dagger','play_action'],
  defense:['man','zone','man_blitz','zone_blitz','double','zero'],
  tags:['base','flat_first','keep_back','switch']
};
function requireKeys(value,keys){
  if(!value || Object.keys(value).sort().join(',')!==keys.sort().join(','))
    throw new TypeError('invalid staff intent fields');
}

// The defense never sees the offensive call. Zone landmarks use a fixed
// offense-relative field frame. Slot bindings refer to visible alignment.
export function defensivePlan(intent){
  requireKeys(intent,['shell','help']);
  const {shell,help}=intent;
  if(!catalog.defense.includes(shell) ||
     (shell==='double' ? !['WR1','WR2','WR3'].includes(help) : help!==null))
    throw new RangeError('invalid staff coverage');
  const base=shell==='zero'||shell==='double'?'man':shell;
  const tasks=exampleAssignments('mesh',base,'right').defense;
  tasks.MLB=base.startsWith('man')?{kind:'man',target_slot:'RB'}:tasks.MLB;
  if(shell==='double') tasks.FS={kind:'man',target_slot:help};
  if(shell==='zero'){
    tasks.MLB=tasks.WLB={kind:'rush',rush_lane:'direct'};
    tasks.SS={kind:'man',target_slot:'TE'};
    tasks.FS={kind:'man',target_slot:'RB'};
  }
  return tasks;
}

export function compileStaffCall(attack, defense){
  requireKeys(attack,['concept','side','tag']);
  const {concept,side,tag}=attack;
  const run=catalog.run.includes(concept);
  if(!['left','right'].includes(side)||!catalog.tags.includes(tag)||
    (!run&&!catalog.pass.includes(concept))||(run&&tag!=='base')||
    (tag==='flat_first'&&concept!=='slant_flat')) throw new RangeError('unsupported staff variant');
  const tasks=defensivePlan(defense);
  const diagram=run?runs[concept](side):exampleAssignments(concept,'zone',side);
  // Default formation reflects its visible strength with side. Mirror zone
  // coordinates to the actual receiver alignment, regardless of route or tag.
  const o=diagram.offense;
  if(side==='left'){
    for(const task of Object.values(tasks)){
      if(task.kind==='zone'){
        const [lo,hi,l,r]=task.bounds;
        task.bounds=[lo,hi,-r,-l];
      }
    }
  }
  if(run){
    for(const [slot,task] of Object.entries(tasks)){
      if(['LEDGE','LDT','RDT','REDGE'].includes(slot))continue;
      diagram.defense[slot].pre_snap=task.kind==='rush'?{kind:'rush'}:task;
    }
  } else {
    if(tag==='switch'){
      [o.WR1,o.WR2]=[o.WR2,o.WR1];
      o.QB.read_order=o.QB.read_order.map(s=>s==='WR1'?'WR2':s==='WR2'?'WR1':s);
    }
    if(tag==='flat_first')o.QB.read_order=['WR3','WR2','WR1','RB'];
    if(tag==='keep_back'){
      if(o.RB.kind!=='route')throw new RangeError('no RB outlet to retain');
      o.RB={kind:'block'};
      o.QB.read_order=o.QB.read_order.filter(s=>s!=='RB');
    }
    // The legacy validator requires man targets to release. Defenders whose
    // man stays in retain responsibility for his area, never reroll a shell.
    const fallback=exampleAssignments('mesh','zone',side).defense;
    for(const [slot,t] of Object.entries(tasks))
      if(t.kind==='man'&&o[t.target_slot].kind!=='route')tasks[slot]=fallback[slot];
    diagram.defense=tasks;
  }
  const family=run?'run':'pass';
  const label=run?concept:'assigned';
  validateAssignments(diagram,{executable:true,family,concept:label,front:catalog.front,direction:side});
  return {family,concept:label,coverage:defense.shell.startsWith('zone')?'cover_3':'cover_1',assignments:diagram};
}
