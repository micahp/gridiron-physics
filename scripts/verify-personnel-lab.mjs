import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {simulateSplitScrimmage as simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {buildSampleCall,profileFor} from '../test/autonomous-fixtures.mjs';
import {personnelPosition,defensivePersonnelPosition,defensivePhysicalSlot,OFFENSE_FORMATIONS,LAB_DEFENSIVE_FRONTS} from '../engine/autonomous/formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';

const out=process.argv[2]??'audit-output/personnel-lab';
mkdirSync(out,{recursive:true});
const fronts=['nickel_over',...Object.keys(LAB_DEFENSIVE_FRONTS)],seeds=[0,5],rows=[];
const expected={singleback_10:{RB:1,TE:0,WR:4,FB:0},singleback_11:{RB:1,TE:1,WR:3,FB:0},
  singleback_12:{RB:1,TE:2,WR:2,FB:0},two_back_20:{RB:1,TE:0,WR:3,FB:1},
  two_back_21:{RB:1,TE:1,WR:2,FB:1},two_back_22:{RB:1,TE:2,WR:1,FB:1}};
const expectedDefense={nickel_over:{DL:4,LB:2,DB:5},base_43_over:{DL:4,LB:3,DB:4},
  base_43_under:{DL:4,LB:3,DB:4},base_34_odd:{DL:3,LB:4,DB:4},dime_41:{DL:4,LB:1,DB:6}};
for(const formation of OFFENSE_FORMATIONS)for(const front of fronts)for(const family of ['run','pass'])
for(const coverage of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const seed of seeds){
  const side=seed===0?'right':'left';
  const call=buildSampleCall({family,concept:family==='run'?'inside_zone':'assigned',snap_type:family==='run'?'under_center':'shotgun',
    direction:side,front,coverage:coverage.startsWith('man')?'cover_1':'cover_3'});
  call.seed=String(seed);call.play_id=[formation,front,family,coverage,dir,seed].join(':');
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.situation.offense_direction=dir;call.situation.yardline_100=dir===1?45:55;
  call.offense.formation=formation;call.player_evaluation_mode='shared_snapshot';
  call.research_playbook_version='playbook-lab-v1';call.output_mode='result_only';
  for(const [slot,old] of Object.entries(call.offense.lineup)){
    const pos=personnelPosition(formation,slot);
    const initial=personnelPosition('singleback_11',slot);
    if(pos!==initial){
      const id='ne-'+formation+'-'+pos.toLowerCase()+'-'+slot.toLowerCase();
      call.offense.lineup[slot]=id;delete call.player_profiles[old];
      call.player_profiles[id]=profileFor(pos==='FB'?'RB':pos==='WR'?'WR3':pos,'O');
      if(pos==='FB'||pos==='TE')call.player_profiles[id].physics.mass=112;
    }
    call.player_profiles[call.offense.lineup[slot]].personnel_position=pos;
  }
  for(const [slot,old] of Object.entries(call.defense.lineup)){
    const pos=defensivePersonnelPosition(front,slot),physical=defensivePhysicalSlot(front,slot);
    if(physical!==defensivePhysicalSlot('nickel_over',slot)){
      const id='chi-'+front+'-'+physical.toLowerCase();
      call.defense.lineup[slot]=id;delete call.player_profiles[old];
      call.player_profiles[id]=profileFor(pos==='DL'?'LDT':pos==='LB'?'MLB':'NB','D');
    }
    call.player_profiles[call.defense.lineup[slot]].personnel_position=pos;
  }
  if(family==='pass'){
    for(const profile of Object.values(call.player_profiles))for(const k of ['IBL','BCV','TRK','CIT'])delete profile.ratings[k];
    call.assignments=exampleAssignments('slant_flat',coverage,side);
    call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];
  }else{
    call.assignments=withRunCoverage(exampleRunAssignments(side),coverage,side);
    if(personnelPosition(formation,'WR3')==='FB')call.assignments.offense.WR3={kind:'block',target_slot:'MLB'};
    if(personnelPosition(formation,'TE')==='WR')call.assignments.offense.TE={kind:'block',target_slot:'NB'};
    if(personnelPosition(formation,'WR2')==='TE')call.assignments.offense.WR2={kind:'block',target_slot:'WLB'};
    if(front==='dime_41')call.assignments.defense.WLB={kind:'run_support',responsibility:'alley',pre_snap:call.assignments.defense.WLB.pre_snap};
  }
  let row={formation,front,family,coverage,dir,seed,side,problems:[]};
  try{
    const record=simulateAutonomousPlay(call);
    const roster=record.trajectory.roster;
    const counts=(team)=>Object.fromEntries(['QB','OL','RB','FB','TE','WR','DL','LB','DB'].map(pos=>[pos,roster.filter(p=>p.team===team&&p.personnel_position===pos).length]));
    const oc=counts('O'),dc=counts('D');
    const snap=record.events.find(e=>e.type==='snap_alignment');
    const ids=new Set(roster.map(p=>p.id));
    if(ids.size!==22||[...Object.values(call.offense.lineup),...Object.values(call.defense.lineup)].some(id=>!ids.has(id)))row.problems.push('identity_mapping');
    if(Object.entries(expected[formation]).some(([k,v])=>oc[k]!==v)||oc.QB!==1||oc.OL!==5)row.problems.push('offensive_personnel');
    if(Object.entries(expectedDefense[front]).some(([k,v])=>dc[k]!==v))row.problems.push('defensive_personnel');
    if(Object.entries(call.defense.lineup).some(([slot,id])=>roster.find(p=>p.id===id)?.physical_slot!==defensivePhysicalSlot(front,slot)))row.problems.push('defensive_physical_slot');
    if(!snap?.legal)row.problems.push('snap_alignment');
    if(record.status!=='complete')row.problems.push(record.failure?.reason??'incomplete');
    if(!record.diagnostics.reconciliation?.ok)row.problems.push(...(record.diagnostics.reconciliation?.problems??['reconciliation']));
    row={...row,offense_counts:oc,defense_counts:dc,roster,snap_alignment:snap??null,status:record.status,
      result:record.result,assignment_events:record.events.filter(e=>e.type==='assignment_executed').length};
    if(row.assignment_events!==22)row.problems.push('assignment_count');
  }catch(e){row.problems.push(String(e.message));}
  rows.push(row);appendFileSync(join(out,'attempts.jsonl'),JSON.stringify(row)+'\n');
}
const summary={attempts:rows.length,structurally_clean:rows.filter(r=>!r.problems.length).length,
  failures:rows.filter(r=>r.problems.length).map(r=>({formation:r.formation,front:r.front,family:r.family,coverage:r.coverage,dir:r.dir,seed:r.seed,problems:r.problems})),
  by_front:Object.fromEntries(fronts.map(front=>{const a=rows.filter(r=>r.front===front);return [front,{attempts:a.length,clean:a.filter(r=>!r.problems.length).length}]})),
  by_formation:Object.fromEntries(OFFENSE_FORMATIONS.map(formation=>{const a=rows.filter(r=>r.formation===formation);return [formation,{attempts:a.length,clean:a.filter(r=>!r.problems.length).length}]}))};
writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2));
console.log('PERSONNEL_LAB '+JSON.stringify({...summary,failures:summary.failures.slice(0,10),failure_count:summary.failures.length}));
assert.equal(summary.structurally_clean,summary.attempts,'personnel or execution blockers remain');
