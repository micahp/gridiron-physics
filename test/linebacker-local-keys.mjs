// Native unified and split witnesses for the linebacker read; no outcome quotas.
import assert from 'node:assert/strict';
import {World} from '../engine/world.js';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {exampleAssignments} from '../engine/autonomous/example-assignments.js';
import {simulateAutonomousPlay,simulateSplitScrimmage} from '../engine/autonomous/simulator.js';

const prior=World.prototype.auditDecision;
let traces=[];
World.prototype.auditDecision=function(type,data){
  if(['linebacker_key_run','linebacker_key_pass','coverage_ball_read'].includes(type))
    traces.push({type,t:this.t,...data});
  return prior?.call(this,type,data);
};
const counts={unified:{fakes:0,reads:0,forward:0},split:{fakes:0,reads:0,forward:0}};
try{
  for(const [mode,execute] of [['unified',simulateAutonomousPlay],['split',simulateSplitScrimmage]])
    for(const direction of [1,-1])for(const side of ['right','left'])for(const seed of ['10000','10001'])
      for(const concept of ['play_action','play_action_control','slant_flat','inside_zone']){
        const call=buildViewerCall({concept:concept==='play_action_control'?'play_action':concept,shell:'zone',direction,side,seed});
        if(concept==='play_action_control')call.assignments=exampleAssignments(concept,'zone',side);
        traces=[];
        const r=execute(call),label=[mode,concept,direction,side,seed].join(':');
        assert.equal(r.status,'complete',label);
        assert.ok(r.diagnostics.reconciliation.ok,label);
        if(mode==='unified')assert.equal(r.diagnostics.scrimmage_kernel,'unified-local-possession-v1',label);
        const released=r.events.find(e=>['throw','throw_away'].includes(e.type));
        const fake=r.events.find(e=>e.type==='play_action_fake');
        if(fake)counts[mode].fakes++;
        const lbIds=new Set(Object.entries(call.defense.lineup).filter(([slot])=>slot.endsWith('LB')).map(([,id])=>id));
        assert.ok(!r.events.some(e=>e.type==='decision'&&lbIds.has(e.player_id)&&e.assignment==='read step'),label+' ambiguous read halted coverage');
        for(const row of traces.filter(e=>e.type==='linebacker_key_run')){
          assert.equal(row.source,'delivered_memory',label);
          assert.ok(row.back_forward_mps>.5&&row.qb_back_distance_yards<=1.5+1e-8,label+' uncorroborated run key');
          assert.ok(Math.abs(row.back_observed_at_s-row.qb_observed_at_s)<=.100001,label+' mismatched observations');
          assert.ok(row.back_observed_at_s<=row.t&&row.qb_observed_at_s<=row.t,label+' future observation');
          if(concept==='play_action')counts[mode].reads++;
        }
        for(const row of traces.filter(e=>e.type==='linebacker_key_pass'&&e.cue==='observed_forward_flight')){
          assert.ok(released&&row.observed_at_s>=released.t-1e-6&&row.observed_at_s<=row.t,label+' snap/lateral mistaken for a forward throw');
          counts[mode].forward++;
        }
        if(mode==='unified')for(const row of traces.filter(e=>e.type==='coverage_ball_read'&&e.cue_at_s!=null))
          assert.ok(released&&row.cue_at_s>=released.t-1e-6,label+' premature coverage cue');
        if(concept==='play_action'&&released){
          const facts=r.events.find(e=>e.type==='play_action_release_eligibility_facts');
          assert.ok(facts&&Math.abs(facts.t-released.t)<1e-6,label+' missing release geometry');
          assert.ok(facts.linemen_beyond_one_yard.every(p=>p.forward_yards>1),label+' invalid geometry');
        }
      }
}finally{if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
console.log('LINEBACKER_LOCAL_KEYS '+JSON.stringify(counts));
for(const [mode,c] of Object.entries(counts)){
  assert.ok(c.fakes>0,mode+' no fake witnessed');
  assert.ok(c.reads>0,mode+' no positive run-key witness on play-action');
  assert.ok(c.forward>0,mode+' no observed forward-flight witness');
}
