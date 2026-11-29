// Paired architectural experiment; original calls unchanged, no outcome targets.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {simulateAutonomousPlay,simulateSplitScrimmage,simulateUnifiedScrimmage} from '../engine/autonomous/simulator.js';
import {World} from '../engine/world.js';
import {buildSampleCall} from '../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {exampleRunAssignments,withRunCoverage,exampleAssignments} from '../engine/autonomous/example-assignments.js';

const concepts=['inside_zone','slant_flat','rpo'];
const shells=['man','zone','man_blitz','zone_blitz'];
const directions=[1,-1],sides=['left','right'];
const holdout=process.argv.includes('--holdout'),seeds=holdout?[7,23,67,311]:[0,5,19,1042];
const baseline='2eb603552341868af78b2ce839d63b0c365fe8d1';
const frozenRoot=process.argv.find(x=>x.startsWith('--frozen='))?.slice('--frozen='.length);
if(process.argv.includes('--strict')&&!frozenRoot)throw Error('--strict requires a frozen baseline checkout');
let frozen=null,frozenWorld=null;
if(frozenRoot){
  const actual=execFileSync('git',['-C',frozenRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert.equal(actual,baseline,'frozen baseline identity');
  assert.equal(execFileSync('git',['-C',frozenRoot,'status','--porcelain'],{encoding:'utf8'}).trim(),'','frozen baseline must be clean');
  frozen=(await import(pathToFileURL(resolve(frozenRoot,'engine/autonomous/simulator.js')).href)).simulateAutonomousPlay;
  frozenWorld=(await import(pathToFileURL(resolve(frozenRoot,'engine/world.js')).href)).World;
}
const output=process.argv.slice(2).find(x=>!x.startsWith('--'))??'audit-output/unified-scrimmage';
mkdirSync(output,{recursive:true});
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const manifest={baseline_commit:baseline,frozen_checkout_verified:!!frozen,panel:holdout?'holdout':'initial',
 candidate_commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 concepts,shells,directions,sides,seeds,personnel:'11',front:'nickel_over',
 scope:'synthetic paired structural/mechanism experiment, not calibrated NFL performance'};
writeFileSync(join(output,'manifest.json'),JSON.stringify(manifest,null,2));
const rows=[];
function build(concept,shell,dir,side,seed){
  const run=concept==='inside_zone';
  const call=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',
    direction:side,snap_type:run?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
  call.play_id=[concept,shell,dir,side,seed].join(':');
  call.seed=String(seed);
  call.situation={...call.situation,legal_placement_version:'exact-legal-placement-v1',
    offense_direction:dir,yardline_100:dir===1?45:55};
  call.research_playbook_version='playbook-lab-v1';
  call.player_evaluation_mode='shared_snapshot';
  call.assignments=run?withRunCoverage(exampleRunAssignments(side),shell,side):exampleAssignments(concept,shell,side);
  for(const [slot,id] of Object.entries(call.offense.lineup))
    call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);
  call.output_mode='result_only';
  return call;
}
function execute(call,executor,concept,WorldClass=World){
  const worlds=new Set(),step=WorldClass.prototype.step;
  let ticks=0,badTicks=0;
  WorldClass.prototype.step=function(dt,brain,after){
    worlds.add(this);const seen=[];
    const value=step.call(this,dt,p=>{seen.push(p.id);brain(p);},after);
    ticks++;
    if(seen.length!==22||new Set(seen).size!==22)badTicks++;
    return value;
  };
  try{
    const record=executor(call),ev=record.events,all=t=>ev.filter(e=>e.type===t),first=t=>all(t)[0];
    const snap=first('snap'),receipt=first('snap_receive'),handoff=first('handoff'),read=first('rpo_read'),
      thrown=first('throw')??first('throw_away'),catchEvent=first('catch'),whistle=first('whistle');
    const problems=[];
    if(worlds.size!==1||!ticks||badTicks)problems.push('world_or_actor_coverage');
    if(record.status!=='complete')problems.push(record.failure?.reason??'unresolved');
    if(!record.diagnostics.reconciliation?.ok)problems.push(...(record.diagnostics.reconciliation?.problems??['missing_reconciliation']));
    if(!snap||!receipt||ev.indexOf(receipt)<=ev.indexOf(snap))problems.push('snap_order');
    if(whistle&&ev.at(-1)!==whistle)problems.push('whistle_order');
    if(all('handoff').length>1||handoff&&thrown)problems.push('contradictory_possession_actions');
    const qb=call.offense.lineup.QB,rb=call.offense.lineup.RB;
    if(handoff&&(handoff.from!==qb||handoff.to!==rb||ev.indexOf(handoff)<=ev.indexOf(receipt)))problems.push('handoff_identity_or_order');
    if(concept==='inside_zone'&&thrown)problems.push('designed_run_threw');
    if(concept==='slant_flat'&&handoff)problems.push('dropback_handoff');
    if(concept==='rpo'){
      if(read&&(read.choice==='give'&&!handoff||read.choice==='pass'&&handoff))problems.push('rpo_branch_conflict');
      if(handoff&&(!read||ev.indexOf(read)>=ev.indexOf(handoff)))problems.push('rpo_read_order');
    }
    const mechanism=concept==='inside_zone'?!!handoff:concept==='slant_flat'?!!thrown:
      read?.choice==='give'&&handoff?'give':read?.choice==='pass'&&thrown?'pass':null;
    const replay={result:record.result,events:ev,status:record.status,failure:record.failure};
    return {status:record.status,problems:[...new Set(problems)],mechanism,
      branch:read?.choice??null,catch:!!catchEvent,block_contacts:all('block_engage').length,
      result:record.result,failure:record.failure,ticks,worlds:worlds.size,
      phases:{snap:snap?.t??null,receive:receipt?.t??null,mesh_read:read?.t??null,
        exchange:handoff?.t??null,release:thrown?.t??null,catch:catchEvent?.t??null,whistle:whistle?.t??null},
      replay_hash:hash(replay),replay};
  }catch(error){return {status:'exception',problems:[String(error.stack??error)],mechanism:null,worlds:worlds.size,ticks};}
  finally{WorldClass.prototype.step=step;}
}
for(const concept of concepts)for(const shell of shells)for(const dir of directions)for(const side of sides)for(const seed of seeds){
  const call=build(concept,shell,dir,side,seed),before=hash(call);
  const control=execute(call,simulateSplitScrimmage,concept);
  const candidate=execute(call,input=>{
    const r=simulateAutonomousPlay(input);
    assert.equal(r.diagnostics.scrimmage_kernel,'unified-local-possession-v1','default must execute unified, not compatibility');
    return r;
  },concept);
  const frozenRecord=frozen?execute(call,frozen,concept,frozenWorld):null;
  const controlParity=frozenRecord?!!control.replay_hash&&control.replay_hash===frozenRecord.replay_hash:null;
  assert.equal(hash(call),before,'executor mutated source call');
  if(seed===seeds[0]){
    const repeat=execute(call,simulateUnifiedScrimmage,concept);
    if(!candidate.replay_hash||candidate.replay_hash!==repeat.replay_hash)candidate.problems.push('candidate_replay_mismatch');
  }
  if(seed===seeds[0]||candidate.problems.length){
    const key=call.play_id.replaceAll(':','_');
    writeFileSync(join(output,key+'.json'),JSON.stringify({call,control,candidate,frozen:frozenRecord,control_parity:controlParity}));
  }
  delete control.replay;delete candidate.replay;
  const row={concept,shell,dir,side,seed,call_sha256:before,control,candidate,control_parity:controlParity};
  rows.push(row);appendFileSync(join(output,'attempts.jsonl'),JSON.stringify(row)+'\n');
}
const metrics=rs=>({
  attempts:rs.length,complete:rs.filter(r=>r.status==='complete').length,
  clean:rs.filter(r=>!r.problems.length).length,
  mechanism:rs.filter(r=>r.mechanism&&!r.problems.length).length,
  give:rs.filter(r=>r.mechanism==='give'&&!r.problems.length).length,
  pass:rs.filter(r=>r.mechanism==='pass'&&!r.problems.length).length,
  caught:rs.filter(r=>r.catch&&!r.problems.length).length,
  positive_yards:rs.filter(r=>!r.problems.length&&r.result?.yards_gained>0).length,
  negative_yards:rs.filter(r=>!r.problems.length&&r.result?.yards_gained<0).length,
  turnovers:rs.filter(r=>!r.problems.length&&r.result?.turnover).length,
  mean_block_contacts:rs.length?rs.reduce((s,r)=>s+(r.block_contacts??0),0)/rs.length:null,
  mean_yards:rs.filter(r=>r.result).length?rs.filter(r=>r.result).reduce((s,r)=>s+r.result.yards_gained,0)/rs.filter(r=>r.result).length:null,
  blockers:[...new Set(rs.flatMap(r=>r.problems))]});
const summary=Object.fromEntries(concepts.map(c=>[c,Object.fromEntries(['control','candidate'].map(k=>[k,metrics(rows.filter(r=>r.concept===c).map(r=>r[k]))]))]));
const missing=[];
for(const concept of concepts)for(const shell of shells)for(const dir of directions)for(const side of sides){
  const cell=rows.filter(r=>r.concept===concept&&r.shell===shell&&r.dir===dir&&r.side===side);
  if(!cell.some(r=>r.candidate.mechanism&&!r.candidate.problems.length))missing.push([concept,shell,dir,side]);
}
const structural=rows.every(r=>!r.candidate.problems.length);
const branchCoverage=summary.rpo.candidate.give>0&&summary.rpo.candidate.pass>0;
const controlParity=frozen?rows.every(r=>r.control_parity):null;
const report={summary,paired_attempts:rows.length,panel:manifest.panel,missing_cells:missing,structural,branch_coverage:branchCoverage,
 frozen_control_parity:controlParity,frozen_control_mismatches:rows.filter(r=>r.control_parity===false).map(r=>[r.concept,r.shell,r.dir,r.side,r.seed]),
 accepted:structural&&branchCoverage&&!missing.length&&controlParity!==false,full_game_valid:false};
writeFileSync(join(output,'summary.json'),JSON.stringify(report,null,2));
console.log('UNIFIED_SCRIMMAGE '+JSON.stringify(report));
if(process.argv.includes('--strict'))assert.ok(report.accepted,'unified acceptance gate failed; inspect retained evidence');
