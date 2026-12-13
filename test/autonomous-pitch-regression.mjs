import assert from 'node:assert/strict';
import {YD} from '../engine/constants.js';
import {startInsideZone} from '../engine/autonomous-run.js';
import {scenarioFromCall} from '../engine/autonomous/simulator.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {buildViewerCall,runViewerPlay,FRONTS,SHELLS} from '../web/autonomous-playbook.js';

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
    forced:events.filter(e=>e.type==='fumble').length,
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
