// Deterministic playbook lab. Real engine calls; no outcome injection or seed replacement.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {simulateSplitScrimmage as simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {World} from '../engine/world.js';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {buildSampleCall,profileFor} from '../test/autonomous-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments,examplePowerAssignments,
  exampleJetAssignments,examplePitchAssignments,withRunCoverage,withCombinationBlocking} from '../engine/autonomous/example-assignments.js';

const manifest=JSON.parse(readFileSync(new URL('../test/fixtures/playbook-lab-v1.json',import.meta.url),'utf8'));
const args=process.argv.slice(2);
const out=args.find(x=>!x.startsWith('--'))??'audit-output/playbook-lab';
if(existsSync(join(out,'manifest.json')))throw new Error('use a unique output directory');
const value=key=>args.find(x=>x.startsWith(key+'='))?.slice(key.length+1);
const seeds=args.includes('--extended')?manifest.extended_seeds:manifest.seeds;
const only=value('--play'),onlyPackage=value('--package'),onlyCoverage=value('--coverage');
const combination=args.includes('--combination');
if(combination&&only!=='inside_zone')throw new Error('--combination requires --play=inside_zone');
if(only&&!manifest.plays.some(p=>p.id===only))throw new Error('unknown play filter');
if(onlyPackage&&!manifest.packages.some(p=>p.id===onlyPackage))throw new Error('unknown package filter');
if(onlyCoverage&&!manifest.coverages.includes(onlyCoverage))throw new Error('unknown coverage filter');
mkdirSync(join(out,'replays'),{recursive:true});
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const rows=[],cells=[],blocked=[];
const runBuilders={inside_zone:exampleRunAssignments,power_o:examplePowerAssignments,jet_sweep:exampleJetAssignments,pitch:examplePitchAssignments};
const save=(path,x)=>writeFileSync(join(out,path),JSON.stringify(x,null,2));
save('manifest.json',{engine_commit:head,fixture_sha256:hash(manifest),fixture:manifest,seeds,
  filters:{play:only??null,package:onlyPackage??null,coverage:onlyCoverage??null,combination}});

function build(play,pkg,coverage,dir,side,seed){
  const pass=play.family==='pass';
  const call=buildSampleCall({family:play.family,concept:pass?'assigned':play.id,
    direction:side,snap_type:pass?'shotgun':'under_center',coverage:coverage.startsWith('man')?'cover_1':'cover_3'});
  call.seed=String(seed);
  call.play_id=[play.id,pkg.id,coverage,dir,side,seed].join(':');
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.situation.offense_direction=dir;
  call.situation.yardline_100=dir===1?45:55;
  call.situation.ball_lateral_yards=160/6;
  call.offense.formation=pkg.formation;
  call.player_evaluation_mode='shared_snapshot';
  call.research_playbook_version='playbook-lab-v1';
  call.output_mode='full';
  if(pkg.id!=='11'){
    // WR3 is the explicit flex ALIGNMENT SLOT; a distinct TE2/FB player fills it.
    const old=call.offense.lineup.WR3;
    const id=pkg.id==='12'?'ne-te2':'ne-fb';
    call.offense.lineup.WR3=id;
    delete call.player_profiles[old];
    call.player_profiles[id]=profileFor(pkg.id==='12'?'TE':'RB','O');
    call.player_profiles[id].physics.mass=112;
    if(pass)for(const k of ['IBL','BCV','TRK','CIT'])delete call.player_profiles[id].ratings[k];
  }
  for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(pkg.formation,slot);
  if(pass){
    call.assignments=exampleAssignments(play.id==='flat_first'?'slant_flat':play.id,coverage,side);
    if(play.id==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];
    call.behavior_mode='retro';
  }else{
    call.assignments=withRunCoverage(runBuilders[play.id](side),coverage,side);
    if(combination)call.assignments=withCombinationBlocking(call.assignments,side);
    if(pkg.id==='21'){
      call.assignments.offense.WR3={kind:'block',target_slot:'MLB'};
      if(play.id==='power_o')call.assignments.offense[side==='left'?'LT':'RT'].target_slot=side==='left'?'LDT':'RDT';
    }
  }
  return call;
}

// Low-overhead observation of actual World.step and audit decisions. No
// control changes, no extra RNG. Compare representative result/event parity.
function instrument(call){
  const step=World.prototype.step,prior=World.prototype.auditDecision;
  const audit=[],tickFailures=[];
  let ticks=0;
  World.prototype.auditDecision=function(type,data){
    audit.push({type,t:this.t,player_id:data?.player_id??null,
      target_id:data?.target_id??data?.carrier_id??null,
      source:data?.source??data?.target_source??null,kind:data?.assignment?.kind??null,
      recognized:data?.recognized??null});
  };
  World.prototype.step=function(dt,brain,after){
    const seen=[],endedBefore=!!this.livePlayEnded,eventStart=this.events.length,timeBefore=this.t;
    const result=step.call(this,dt,p=>{seen.push(p.id);brain(p);},after);
    ticks++;
    const expected=this.players.map(p=>p.id);
    const distinct=new Set(seen).size===seen.length&&seen.every(id=>expected.includes(id));
    const legalTerminal=!endedBefore&&this.livePlayEnded===true&&this.t===timeBefore&&
      this.events.slice(eventStart).filter(e=>e.type==='whistle').length===1&&this.events.at(-1)?.type==='whistle';
    if(endedBefore||!distinct||expected.length!==22||new Set(expected).size!==22||
      (seen.length!==22&&!legalTerminal))tickFailures.push({tick:ticks,actors:seen});
    return result;
  };
  try {return {result:simulateAutonomousPlay(call),audit,ticks,tickFailures};}
  finally{
    World.prototype.step=step;
    if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;
  }
}
const eventTime=e=>e?.t??null;
function analyze(call,play,coverage,execution){
  const {result:record,audit,ticks,tickFailures}=execution;
  const events=record.events,r=record.result;
  const get=t=>events.find(e=>e.type===t);
  const all=t=>events.filter(e=>e.type===t);
  const snap=get('snap'),receive=get('snap_receive'),throwEvent=get('throw'),throwAway=get('throw_away');
  const handoff=get('handoff'),pitch=get('pitch_release'),acq=get('pitch_acquisition'),catchEvent=get('catch'),interception=get('interception');
  const acquisition=handoff??acq??catchEvent??interception;
  const transfer=throwEvent??throwAway??pitch??handoff;
  const whistle=get('whistle'),read=get('rpo_read');
  const roleIds=[...Object.values(call.offense.lineup),...Object.values(call.defense.lineup)];
  const assignments=all('assignment_executed');
  const assignedIds=new Set(assignments.map(e=>e.player_id));
  const blockers=[];
  const structural=[];
  if(record.status!=='complete')structural.push(record.failure?.reason??'unresolved');
  if(!record.diagnostics.reconciliation?.ok)structural.push(...(record.diagnostics.reconciliation?.problems??['reconciliation missing']));
  if(ticks===0||tickFailures.length)structural.push('native_callback_coverage');
  if(assignedIds.size!==22||!roleIds.every(id=>assignedIds.has(id)))structural.push('assignment_identity_coverage');
  if(!snap||!receive||receive.t<snap.t)structural.push('snap_receive_order');
  const alignment=get('snap_alignment');
  if(!alignment?.legal||alignment.on_line_count!==7||alignment.eligible_end_slots?.length!==2)structural.push('legal_snap_alignment_not_demonstrated');
  if(transfer&&receive&&transfer.t<receive.t)structural.push('transfer_before_receive');
  if(whistle&&transfer&&whistle.t<transfer.t)structural.push('whistle_before_transfer');
  if(throwEvent&&handoff)structural.push('forward_throw_and_handoff_same_snap');
  if(r?.carrier_id&&!roleIds.includes(r.carrier_id))structural.push('unknown_carrier');
  const defTasks=call.assignments.defense;
  const extra=coverage==='man_blitz'?'SS':coverage==='zone_blitz'?'MLB':null;
  const extraId=extra?call.defense.lineup[extra]:null;
  const rushExecuted=extraId?audit.some(a=>a.player_id===extraId&&(a.type==='pass_rush_read'||(a.type==='initial_run_shell'&&a.kind==='rush'))):null;
  if(extra&&!rushExecuted)blockers.push('extra_rusher_no_live_rush_evidence');
  if(play.family==='run'&&!audit.some(a=>a.type==='initial_run_shell'&&a.kind===(coverage.startsWith('man')?'man':'zone')))
    blockers.push('initial_coverage_not_executed');
  let mechanism=null;
  const clean=record.status==='complete'&&record.diagnostics.reconciliation?.ok&&
    !r?.turnover&&!r?.fumble&&!r?.loose_ball_ruling&&!get('pass_interference');
  const air=catchEvent?.at?.x!=null?(catchEvent.at.x-call.situation.yardline_100)*call.situation.offense_direction:null;
  const gain=r?.yards_gained??null;
  const yac=air!=null&&gain!=null&&catchEvent.player_id===r?.carrier_id?gain-air:null;
  const progress=clean&&gain>=1;
  const rb=call.offense.lineup.RB,wr3=call.offense.lineup.WR3;
  if(play.id==='rb_screen'){
    const releases=all('screen_release'),primary=throwEvent?.target_id===rb;
    const declared=Object.entries(call.assignments.offense).filter(([,t])=>t.screen_release).map(([s])=>call.offense.lineup[s]);
    const early=releases.filter(e=>catchEvent&&e.t<=catchEvent.t&&declared.includes(e.player_id));
    const lead=all('block_engage').filter(e=>catchEvent&&e.t>=catchEvent.t&&declared.includes(e.blocker_id));
    mechanism={screen_target:primary,behind_line_catch:air!=null&&air<0&&catchEvent?.player_id===rb,
      released_blockers:early.map(e=>e.player_id),post_catch_block_contacts:lead,
      // A legal screen release is evidence even if a defender breaks it up.
      witness:!!(primary&&releases.some(e=>e.t<=throwEvent.t&&declared.includes(e.player_id))),
      reception_witness:!!(primary&&air<0&&catchEvent?.player_id===rb),
      escort_witness:!!(primary&&air<0&&catchEvent?.player_id===rb&&early.length&&lead.length)};
  }else if(play.id==='rpo'){
    const eligibleFacts=get('rpo_release_eligibility_facts');
    mechanism={release_eligibility:eligibleFacts??null,decision:read??null,give:!!(read?.choice==='give'&&handoff?.to===rb&&!throwEvent),
      pass:!!(read?.choice==='pass'&&throwEvent&&!handoff)};
    mechanism.witness=!!((mechanism.give||mechanism.pass)&&
      (!mechanism.pass||eligibleFacts?.linemen_beyond_one_yard?.length===0));
    if(mechanism.pass&&(!eligibleFacts||eligibleFacts.linemen_beyond_one_yard.length))blockers.push('rpo_release_eligibility_requires_ruling');
    if(read&&read.source==='delivered_memory'&&read.observation_age_s==null)structural.push('rpo_memory_age_missing');
    if(read?.key_engaged)structural.push('rpo_read_key_blocked_before_mesh');
    if(read&&read.choice==='give'&&!mechanism.give)structural.push('rpo_give_without_exchange');
  }else if(play.id==='power_o'){
    const guard=Object.entries(call.assignments.offense).find(([,t])=>t.kind==='pull_block')?.[0];
    const id=call.offense.lineup[guard],pull=all('pull_waypoint').filter(e=>e.player_id===id);
    const complete=all('pull_complete').find(e=>e.player_id===id);
    const contacts=all('block_engage').filter(e=>e.blocker_id===id);
    if(contacts.some(e=>!complete||e.t<complete.t))structural.push('guard_contact_before_pull_complete');
    mechanism={guard:id,waypoints:pull,complete:complete??null,block_contacts:contacts,
      witness:!!(handoff?.to===rb&&pull.length===3&&complete),contact_witness:!!contacts.length};
  }else if(play.id==='jet_sweep'){
    const motion=get('jet_motion_start'),motionSnap=get('jet_motion_snap');
    mechanism={motion:motion??null,motion_snap:motionSnap??null,handoff:handoff??null,
      turn:get('sweep_turn_upfield')??null,witness:!!(motion&&motionSnap&&motion.t<snap?.t&&handoff?.to===wr3)};
    if(handoff&&handoff.to!==wr3)structural.push('jet_wrong_runner');
  }else if(play.id==='pitch'){
    const backwards=pitch?(pitch.aim.x-pitch.release.x)*call.situation.offense_direction<0:null;
    mechanism={release:pitch??null,backwards,acquisition:acq??null,loose_ball:get('pitch_loose_ball')??get('pitch_deflection')??null,
      recovery:get('backward_pass_recovery')??null,boundary:get('backward_pass_boundary_ruling')??null,
      witness:!!(pitch&&backwards&&(acq||get('backward_pass_recovery')||get('backward_pass_boundary_ruling'))),intended_acquisition_witness:acq?.player_id===rb};
    if(pitch&&!backwards)structural.push('nonbackward_pitch');
    if(pitch&&record.status==='complete'&&!acq&&!mechanism.recovery&&!mechanism.boundary)structural.push('backward_pass_unresolved');
    if(handoff)structural.push('pitch_replaced_with_handoff');
  }else if(play.family==='run'){
    mechanism={handoff:handoff??null,lane_reads:all('lane_read').length,
      combination_blocks:all('combination_block'),combination_climbs:all('combination_climb'),witness:!!(handoff?.to===rb)};
  }else{
    mechanism={throw:throwEvent??null,route_breaks:all('route_break').length,
      catch:catchEvent??null,witness:!!throwEvent,reception_witness:!!catchEvent};
  }
  // Absence in a contested trial is an observation, not a defect by itself.
  // Actual contradictions above remain hard failures; isolated commanded
  // action fixtures establish capability independently of defensive success.
  mechanism.positive_witness=!!(progress&&mechanism.witness);
  mechanism.observation=mechanism.witness?'executed':'not_observed';
  if(!mechanism.witness)mechanism.not_observed_terminal=r?.event??record.failure?.reason??'unknown';
  const motionOffset=get('jet_motion_snap')?.pre_snap_seconds??0;
  const anchors=[
    ['alignment_and_motion',events[0]?.t??0],
    ['snap',eventTime(snap)],
    ['exchange_protection_and_reads',eventTime(receive)],
    ['ball_transfer',eventTime(transfer)],
    ['possession_and_live_advance',eventTime(acquisition)],
    ['terminal',eventTime(whistle)]
  ];
  const present=anchors.filter(([,t])=>t!=null);
  const phaseOf=t=>{let phase='alignment_and_motion';for(const [name,start] of present)if(t>=start-1e-9)phase=name;return phase;};
  const phases=Object.fromEntries(anchors.map(([phase,start])=>[phase,{start_s:start,event_counts:{},audit_counts:{},actors:[]}]));
  const inc=(obj,key)=>obj[key]=(obj[key]??0)+1;
  for(const e of events){const p=phases[phaseOf(e.t)];inc(p.event_counts,e.type);const actor=e.player_id??e.carrier_id??e.quarterback_id??e.blocker_id??e.defender_id??null;if(actor&&!p.actors.includes(actor))p.actors.push(actor);}
  for(const a of audit){const p=phases[phaseOf(a.t-motionOffset)];inc(p.audit_counts,a.type);if(a.player_id&&!p.actors.includes(a.player_id))p.actors.push(a.player_id);}
  // Same-instant handoff / acquisition and whistle events are separately
  // exposed as anchors; zero-length phases are honest, not fabricated.
  return {play:play.id,family:play.family,package:call.offense.formation,coverage,
    direction:call.situation.offense_direction,side:call.offense.call.direction,seed:call.seed,call_sha256:hash(call),
    assignment_sha256:hash(call.assignments),events_sha256:hash(events),status:record.status,
    result:r,failure:record.failure,structural_problems:[...new Set(structural)],mechanism_blockers:blockers,
    mechanism,phases,snap_alignment:alignment??null,air_yards:air,yards_after_catch:yac,positive_clean:!!progress,
    ticks,tick_callback_failures:tickFailures,physical_warnings:record.diagnostics.physical_warnings,
    reconciliation:record.diagnostics.reconciliation,
    defense_assignment_counts:Object.fromEntries(['man','zone','rush','gap_fit','run_support'].map(k=>[k,Object.values(defTasks).filter(t=>t.kind===k).length])),
    extra_rush_executed:rushExecuted,event_counts:Object.fromEntries([...new Set(events.map(e=>e.type))].map(t=>[t,all(t).length]))};
}
function replayRecord(record){
  return {...record,trajectory:{...record.trajectory,frames:record.trajectory.frames?.map(f=>Array.from(f))??null}};
}
function writeRow(row){rows.push(row);appendFileSync(join(out,'attempts.jsonl'),JSON.stringify(row)+'\n');}
for(const play of manifest.plays.filter(p=>!only||p.id===only)){
 for(const pkg of manifest.packages.filter(p=>!onlyPackage||p.id===onlyPackage)){
  if(!play.packages.includes(pkg.id)){
    blocked.push({play:play.id,package:pkg.id,status:'unsupported_package_concept',requested_coverages:manifest.coverages});
    continue;
  }
  for(const coverage of manifest.coverages.filter(c=>!onlyCoverage||c===onlyCoverage))
   for(const dir of manifest.field_directions)for(const side of manifest.play_sides){
    const key=[play.id,pkg.id,coverage,dir,side].join('_');
    const group=[];let witnessSaved=false,failureSaved=false;
    for(const seed of seeds){
      let call;
      try{
        call=build(play,pkg,coverage,dir,side,seed);
        const execution=instrument(call);
        const row=analyze(call,play,coverage,execution);
        if(seed===seeds[0]){
          const control=simulateAutonomousPlay(call);
          if(hash(control.result)!==hash(execution.result.result)||hash(control.events)!==hash(execution.result.events))
            row.structural_problems.push('instrumentation_changes_result_or_events');
        }
        const suffix=seed===seeds[0]?'first':row.mechanism.witness&&!witnessSaved?'witness':
          row.structural_problems.length&&!failureSaved?'failure':null;
        if(suffix){
          const name='replays/'+key+'_'+suffix+'.json';
          save(name,{call,record:replayRecord(execution.result),analysis:row});
          row.replay=name;
        }
        witnessSaved ||=row.mechanism.witness;
        failureSaved ||=row.structural_problems.length>0;
        group.push(row);writeRow(row);
      }catch(error){
        const row={play:play.id,family:play.family,package:pkg.formation,coverage,direction:dir,side,
          seed:String(seed),status:'exception',call_sha256:call?hash(call):null,structural_problems:[String(error.message)],
          mechanism_blockers:['executor_exception'],mechanism:{witness:false}};
        if(!failureSaved){const name='replays/'+key+'_exception.json';save(name,{call:call??null,error:String(error.stack??error)});row.replay=name;failureSaved=true;}
        group.push(row);writeRow(row);
      }
    }
    cells.push({play:play.id,package:pkg.id,coverage,direction:dir,side,attempts:group.length,
      complete:group.filter(x=>x.status==='complete').length,structurally_clean:group.filter(x=>!x.structural_problems.length).length,
      clean_positive:group.filter(x=>x.positive_clean).length,witnesses:group.filter(x=>x.mechanism.witness&&!x.structural_problems.length).length,
      positive_witnesses:group.filter(x=>x.mechanism.positive_witness&&!x.structural_problems.length).length,
      outcome_counts:Object.fromEntries([...new Set(group.map(x=>x.result?.event??x.status))].map(k=>[k,group.filter(x=>(x.result?.event??x.status)===k).length])),
      blockers:[...new Set(group.flatMap(x=>[...x.structural_problems,...x.mechanism_blockers]))]});
   }
 }
}
const rpo=rows.filter(r=>r.play==='rpo');
const report={engine_commit:head,scope:manifest.scope,attempts:rows.length,complete:rows.filter(r=>r.status==='complete').length,
  structurally_clean:rows.filter(r=>!r.structural_problems.length).length,
  cells,unsupported_package_concepts:blocked,
  rpo_branches:{give:rpo.filter(r=>r.mechanism.give&&!r.structural_problems.length).length,
    pass:rpo.filter(r=>r.mechanism.pass&&!r.structural_problems.length).length,
    positive_give:rpo.filter(r=>r.mechanism.give&&r.mechanism.positive_witness&&!r.structural_problems.length).length,
    positive_pass:rpo.filter(r=>r.mechanism.pass&&r.mechanism.positive_witness&&!r.structural_problems.length).length},
  missing_mechanism_cells:cells.filter(c=>!c.witnesses).map(c=>[c.play,c.package,c.coverage,c.direction,c.side]),
  full_playbook_acceptance:false,
  explanation:'Contested outcomes are diagnostic, not acceptance quotas. Mechanism evidence no longer depends on positive gain or catch success. Missing witnesses require causal investigation, not an automatic offensive-failure verdict. This is an authored synthetic mechanism diagnostic. Package-concept gaps, unsupported loose pitch adjudication, named roster, RPO branch validity, run shell fidelity, play legality and full-game integration remain distinct gates.'};
save('summary.json',report);
const md=['# Playbook lab — '+head,'','Attempts: '+report.attempts+'; complete: '+report.complete+'; structurally clean: '+report.structurally_clean,
  '', '| Play | Package | Shell | Direction/side | Complete | Mechanism witness | Blockers |',
  '| --- | --- | --- | --- | ---: | ---: | --- |',
  ...cells.map(c=>'| '+[c.play,c.package,c.coverage,c.direction+'/'+c.side,c.complete+'/'+c.attempts,c.witnesses,c.blockers.join('; ').replaceAll('|','/')||'none'].join(' | ')+' |'),
  '', 'RPO give/pass branch counts: '+report.rpo_branches.give+'/'+report.rpo_branches.pass,
  '', 'Unsupported package/concept pairs: '+blocked.map(b=>b.play+'/'+b.package).join(', '),
  '', 'See attempts.jsonl for actual event/phase counts and replays/ for fixed representative frames, raw events, and failed calls. A legal negative outcome is not a failed test. Missing witnesses are diagnostic coverage gaps, not automatic failures. Full playbook acceptance is not established.'];
writeFileSync(join(out,'REPORT.md'),md.join('\n'));
console.log('PLAYBOOK_LAB '+JSON.stringify({attempts:report.attempts,complete:report.complete,structurally_clean:report.structurally_clean,
  missing_mechanism_cells:report.missing_mechanism_cells.length,rpo_branches:report.rpo_branches,output:out}));
console.log('PLAYBOOK_BREAKDOWN '+JSON.stringify(Object.fromEntries(manifest.plays.map(p=>{const a=rows.filter(r=>r.play===p.id);return [p.id,{attempts:a.length,complete:a.filter(r=>r.status==='complete').length,witnesses:a.filter(r=>r.mechanism.witness&&!r.structural_problems.length).length,blockers:[...new Set(a.flatMap(r=>r.structural_problems))]}]}))));
if(args.includes('--require-structural'))assert.equal(report.structurally_clean,report.attempts,'structural blockers remain');
if(args.includes('--require-witnesses'))console.warn('Deprecated contested witness gate: report missing cells as diagnostics; use controlled action fixtures to test capability. Structural gates remain enforced.');

if(combination){
  const contacts=rows.reduce((n,r)=>n+(r.event_counts?.combination_block??0),0);
  const climbs=rows.reduce((n,r)=>n+(r.event_counts?.combination_climb??0),0);
  console.log('COMBINATION_LAB '+JSON.stringify({attempts:rows.length,contacts,climbs}));
  assert.ok(contacts>0&&climbs>0,'explicit combination must demonstrate contact and second-level release');
}
