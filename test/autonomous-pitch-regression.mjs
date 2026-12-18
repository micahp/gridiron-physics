import assert from 'node:assert/strict';
import {YD} from '../engine/constants.js';
import {startInsideZone} from '../engine/autonomous-run.js';
import {reconcileResult} from '../engine/autonomous/results.js';
import {createHash} from 'node:crypto';
import {simulateAutonomousPlay,simulateSplitScrimmage,scenarioFromCall} from '../engine/autonomous/simulator.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {buildViewerCall,runViewerPlay,FRONTS,SHELLS} from '../web/autonomous-playbook.js';

// Pinned reporting witnesses: the exact user-visible miss and a successful
// untouched pitch. The trace hashes were captured before the reporting fix.
for(const [mode,execute,hash,defensiveSeed] of [
  ['unified',simulateAutonomousPlay,'ee27e382ef','10000'],
  ['split',simulateSplitScrimmage,'13a9ac7f51','10001'],
]){
  const call=buildViewerCall({concept:'pitch',seed:'10000'});
  const r=execute(call), stat=r.result.fumble;
  assert.equal(r.status,'complete');
  assert.equal(stat.fumbler_id,'O.QB');
  assert.equal(stat.recoverer_id,'O.RB');
  assert.equal(stat.forced_by_id,null);
  assert.equal(stat.lost,false);
  assert.equal(stat.ball_status,'backward_pass');
  assert.equal(stat.trigger,'ground_contact');
  assert.equal(r.result.turnover,false);
  assert.equal(r.result.event,'tackle');
  assert.deepEqual(stat,r.result.backward_pass.statistical_fumble);
  assert.equal(r.events.filter(e=>e.type==='fumble'&&e.statistical_only).length,1);
  assert.equal(r.events.filter(e=>e.type==='fumble_recovery'&&e.statistical_only).length,1);
  assert.equal(stat.time,r.events.find(e=>e.type==='pitch_ground_contact').t);
  assert.equal(createHash('sha256').update(JSON.stringify(r.trajectory.frames)).digest('hex').slice(0,10),hash,mode+' movement unchanged');
  for(const mutate of [
    x=>{x.result.fumble=null;},
    x=>{x.events=x.events.filter(e=>e.type!=='pitch_ground_contact');},
    x=>{x.result.backward_pass.statistical_fumble.fumbler_id='O.RB';},
    x=>{x.events=x.events.filter(e=>e.type!=='fumble_recovery');},
    x=>{const e=x.events.find(e=>e.type==='fumble');x.events.splice(x.events.indexOf(e),0,{...e});},
  ]){
    const broken=structuredClone(r);mutate(broken);
    assert.equal(reconcileResult(broken).ok,false,mode+' rejects corrupt statistical reporting');
  }
  const clean=execute(buildViewerCall({concept:'pitch',seed:'10003'}));
  assert.equal(clean.result.backward_pass.recovery.kind,'air_acquisition');
  assert.equal(clean.result.backward_pass.statistical_fumble,null);
  assert.equal(clean.result.fumble,null);
  const defense=buildViewerCall({concept:'pitch',seed:defensiveSeed});
  defense.output_mode='result_only';
  for(const id of Object.values(defense.defense.lineup))
    Object.assign(defense.player_profiles[id].ratings,{SPD:99,ACC:99,AGI:99,PRC:99,AWR:99,CTH:99});
  Object.assign(defense.player_profiles['O.RB'].ratings,{CTH:1,AWR:1});
  const lost=execute(defense);
  assert.equal(lost.status,'complete');
  assert.equal(lost.result.fumble.recovery_side,'D');
  assert.equal(lost.result.fumble.lost,true);
  assert.equal(lost.result.turnover,true);
  assert.equal(lost.participants.interceptor,null);
}

// Same viewer call, physics kernel, ratings and seeds as the release evaluation.
// Legal placement is separate from the last physical ball pose.
const rows=[];
for(const personnel of ['11','12','21']) for(const [front] of FRONTS.filter(f=>f[0]!=='dime_41'))
for(const shell of SHELLS) for(const seed of ['10000','10001','10002','10003']){
  const options={concept:'pitch',personnel,front,shell,seed};
  const {record,run}=runViewerPlay(options);
  const o=run.roster.length*6;
  let peak=0,away=0;
  for(let i=0;i<run.frames.length;i++){
    const b=run.frames[i];
    if(i){const a=run.frames[i-1];
      peak=Math.max(peak,Math.hypot((b[o]-a[o])*YD,(b[o+1]-a[o+1])*YD,b[o+2]-a[o+2])*run.hz);
    }
    for(let j=0;j<run.roster.length;j++) if(b[j*6+5]&&i<run.frames.length-1)
      away=Math.max(away,Math.hypot(b[o]-b[j*6],b[o+1]-b[j*6+1])*YD);
  }
  const events=run.events;
  rows.push({options,peak,away,complete:record.status==='complete'&&record.diagnostics.reconciliation.ok,
    release:events.filter(e=>e.type==='pitch_release').length,
    airborne:events.some(e=>e.type==='pitch_acquisition'),
    ground:events.some(e=>e.type==='backward_pass_recovery'),
    loose:events.some(e=>e.type==='pitch_loose_ball'||e.type==='pitch_deflection'),
    forced:events.filter(e=>e.type==='fumble'&&!e.statistical_only).length,
    lost:record.result?.fumble?.recovery_side==='D',
    turnover:record.result?.turnover,reason:record.result?.event});
}
const summary={calls:rows.length,complete:rows.filter(r=>r.complete).length,
  jumps:rows.filter(r=>r.peak>40).length,away:rows.filter(r=>r.away>1).length,
  airborne:rows.filter(r=>r.airborne).length,ground:rows.filter(r=>r.ground).length,
  loose:rows.filter(r=>r.loose).length,forced:rows.filter(r=>r.forced).length,lost:rows.filter(r=>r.lost).length};
console.log('PITCH_PANEL '+JSON.stringify(summary));
assert.equal(rows.length,192);
assert.ok(rows.every(r=>r.complete&&r.release===1),JSON.stringify(rows.filter(r=>!r.complete||r.release!==1).slice(0,3)));
assert.equal(summary.jumps,0,JSON.stringify(rows.filter(r=>r.peak>40).slice(0,3)));
assert.equal(summary.away,0,JSON.stringify(rows.filter(r=>r.away>1).slice(0,3)));

// Step the same public call (not a second simulation); test a human input path
// after acquisition, without requiring a particular yardage or forced outcome.
const config=scenarioFromCall(validatePlayInput(buildViewerCall({concept:'pitch',seed:'10003'}))).config;
const stepper=startInsideZone(config,{input:()=>({forward:1,left:0})});
while(stepper.live())stepper.step();
const run=stepper.result();
assert.ok(run.resolved,JSON.stringify(run.failure));
assert.ok(run.events.some(e=>e.type==='pitch_release'));
assert.ok(run.events.some(e=>e.type==='human_control'),'the running back must be controllable after the toss');
console.log('pitch playback and human control verified');
