// Browser and native smoke use the same pre-snap call and actual executor.
// No outcome selection, retries, or alternate UI-only football mechanics.
import {buildSampleCall,profileFor} from '../engine/autonomous/research-profiles.js';
import {withFrontCombination,exampleAssignments,exampleRunAssignments,examplePowerAssignments,exampleJetAssignments,examplePitchAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {personnelPosition,defensivePersonnelPosition} from '../engine/autonomous/formation-alignment.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {createInsideZoneRoster} from '../engine/autonomous-run.js';
import {createPassRoster} from '../engine/autonomous/passing.js';
const runs={inside_zone:exampleRunAssignments,power_o:examplePowerAssignments,jet_sweep:exampleJetAssignments,pitch:examplePitchAssignments};
export const PLAYS=[
 ['inside_zone','Inside zone',['11','12','21']],['power_o','Power O',['11','12','21']],['jet_sweep','Jet sweep',['11']],['pitch','Pitch / toss',['11','12','21']],
 ['slant_flat','Slant–flat',['11','21']],['flat_first','Flat first',['11','21']],['curls','Curls',['11','12']],['four_verticals','Four verticals',['11','12']],['rb_screen','RB screen',['11','12']],['flood','Flood',['11']],['smash','Smash',['11']],['mesh','Mesh',['11','12']],['stick','Stick',['11']],['dagger','Dagger',['11']],['rpo','RPO',['11']],['play_action','Play action',['11']],
];
export const PACKAGES={'11':'singleback_11','12':'singleback_12','21':'two_back_21'};
// Consumer-game packages. The viewer menus keep PACKAGES; a custom call may also
// use the 2x2 and goal-line alignments the shared executor already supports.
export const CUSTOM_PACKAGES={...PACKAGES,'10':'singleback_10','22':'two_back_22'};
export const FRONTS=[['nickel_over','Nickel 4–2–5'],['base_43_over','Base 4–3 over'],['base_43_under','Base 4–3 under'],['base_34_odd','Base 3–4 odd'],['dime_41','Dime 4–1–6']];
export const SHELLS=['man','zone','man_blitz','zone_blitz'];
// custom: {family, concept, assignments} from a consumer playbook call. Its
// assignments go to the same executor unchanged; nothing here picks outcomes.
export function buildViewerCall({concept='inside_zone',personnel='11',front='nickel_over',shell='man',side='right',direction=1,seed='10000',ol=76,dl=75,rb=78,tha=75,custom=null,doubleTeam=false}={}){
 if(custom)return buildCustomCall({personnel,front,side,direction,seed,ol,dl,rb,tha,custom});
 const selected=PLAYS.find(p=>p[0]===concept);
 if(!selected?.[2].includes(personnel)||!SHELLS.includes(shell)||!FRONTS.some(f=>f[0]===front))throw RangeError('unsupported viewer play setup');
 if(concept==='play_action'&&front!=='nickel_over')throw RangeError('play action requires unified nickel execution');
 if(runs[concept]&&front==='dime_41')throw RangeError('dime run-fit diagram not exposed');
 if(doubleTeam&&concept!=='inside_zone')throw RangeError('double team is an inside zone call');
 const pass=!runs[concept];
 const call=buildSampleCall({offenseTeam:'O',defenseTeam:'D',family:pass?'pass':'run',concept:pass?'assigned':concept,
   direction:side,snap_type:pass?'shotgun':'under_center',front,coverage:shell.startsWith('man')?'cover_1':'cover_3'});
 call.seed=String(seed);call.play_id=['viewer',concept,personnel,front,shell,side,direction,seed].join(':');
 call.situation={...call.situation,legal_placement_version:'exact-legal-placement-v1',offense_direction:direction,yardline_100:direction===1?35:65};
 call.offense.formation=PACKAGES[personnel];call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='full';
 call.assignments=pass?exampleAssignments(concept==='flat_first'?'slant_flat':concept,shell,side):withRunCoverage(doubleTeam?withFrontCombination(runs[concept](side),front,side):runs[concept](side),shell,side);
 if(concept==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];
 if(!pass&&personnel==='21'){
  call.assignments.offense.WR3={kind:'block',target_slot:'MLB'};
  if(concept==='power_o')call.assignments.offense[side==='left'?'LT':'RT'].target_slot=side==='left'?'LDT':'RDT';
 }
 for(const [team,unit] of [['O',call.offense],['D',call.defense]])for(const [slot,old] of Object.entries(unit.lineup)){
  const pos=team==='O'?personnelPosition(call.offense.formation,slot):defensivePersonnelPosition(front,slot);
  const id=team+'.'+slot;
  let profile=call.player_profiles[old];delete call.player_profiles[old];
  if(team==='O'&&slot==='WR3'&&personnel!=='11'){
   profile=profileFor(personnel==='12'?'TE':'RB','O');profile.physics.mass=112;
  }
  unit.lineup[slot]=id;call.player_profiles[id]=profile;profile.personnel_position=pos;
  const ratings=profile.ratings;
  if(team==='O'&&['LT','LG','C','RG','RT','TE','WR1','WR2','WR3'].includes(slot))Object.assign(ratings,{RBK:ol,IBL:ol,PBK:ol,STR:Math.min(99,ol+3)});
  if(team==='D')Object.assign(ratings,{BSH:dl,TAK:dl,STR:Math.min(99,dl+3)});
  if(team==='O'&&slot==='RB')Object.assign(ratings,{BCV:rb,AWR:rb,AGI:rb});
  if(team==='O'&&['WR1','WR2','WR3','TE'].includes(slot))Object.assign(ratings,{CTH:rb,CIT:rb});
  if(pass){for(const k of ['IBL','BCV','TRK','CIT'])delete ratings[k];if(team==='O'&&slot==='QB')ratings.THA=tha;}
 }
 return call;
}
function buildCustomCall({personnel,front,side,direction,seed,ol,dl,rb,tha,custom}){
 const formation=CUSTOM_PACKAGES[personnel];
 if(!formation||!FRONTS.some(f=>f[0]===front)||!custom.assignments)throw RangeError('unsupported custom play setup');
 const pass=custom.family==='pass';
 const man=Object.values(custom.assignments.defense).some(t=>(t.pre_snap??t).kind==='man');
 // The schema knows two coverage labels; the assignments are what execute.
 const call=buildSampleCall({offenseTeam:'O',defenseTeam:'D',family:custom.family,concept:pass?'assigned':custom.concept,
   direction:side,snap_type:pass?'shotgun':'under_center',front,coverage:man?'cover_1':'cover_3'});
 call.seed=String(seed);call.play_id=['play',custom.id??custom.concept,personnel,front,side,direction,seed].join(':');
 call.situation={...call.situation,legal_placement_version:'exact-legal-placement-v1',offense_direction:direction,yardline_100:direction===1?35:65};
 call.offense.formation=formation;call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='full';
 call.assignments=structuredClone(custom.assignments);
 for(const [team,unit] of [['O',call.offense],['D',call.defense]])for(const [slot,old] of Object.entries(unit.lineup)){
  const pos=team==='O'?personnelPosition(formation,slot):defensivePersonnelPosition(front,slot);
  const id=team+'.'+slot;
  let profile=call.player_profiles[old];delete call.player_profiles[old];
  if(team==='O'&&slot.startsWith('WR')&&pos!=='WR'){profile=profileFor(pos==='TE'?'TE':'RB','O');profile.physics.mass=112;}
  if(team==='O'&&slot==='TE'&&pos==='WR')profile=profileFor('WR3','O');
  unit.lineup[slot]=id;call.player_profiles[id]=profile;profile.personnel_position=pos;
  const ratings=profile.ratings;
  if(team==='O'&&['LT','LG','C','RG','RT','TE','WR1','WR2','WR3'].includes(slot))Object.assign(ratings,{RBK:ol,IBL:ol,PBK:ol,STR:Math.min(99,ol+3)});
  if(team==='D')Object.assign(ratings,{BSH:dl,TAK:dl,STR:Math.min(99,dl+3)});
  if(team==='O'&&slot==='RB')Object.assign(ratings,{BCV:rb,AWR:rb,AGI:rb});
  if(team==='O'&&['WR1','WR2','WR3','TE'].includes(slot))Object.assign(ratings,{CTH:rb,CIT:rb});
  if(pass){for(const k of ['IBL','BCV','TRK','CIT'])delete ratings[k];if(team==='O'&&slot==='QB')ratings.THA=tha;}
 }
 return call;
}
export function viewerSetupSupported(options){try{validatePlayInput(buildViewerCall(options));return true;}catch{return false;}}
export function runViewerPlay(options){
 const call=buildViewerCall(options);
 let run,scenario;
 const record=simulateAutonomousPlay(call,{inspect(execution,s){run=execution;scenario=s;}});
 if(!run||!scenario)throw Error('executor did not return replay evidence');
 const rosterInfo=scenario.kind==='pass'?createPassRoster(scenario.config):createInsideZoneRoster(scenario.config);
 const ids=new Set(rosterInfo.map(p=>p.id));
 if(run.roster.length!==22||ids.size!==22||!run.roster.every(p=>ids.has(p.id)))throw Error('viewer roster mismatch');
 return {record,rosterInfo,run:{...run,play_call:options.concept,viewer_setup:{...options},viewer_kernel:record.diagnostics.scrimmage_kernel}};
}
