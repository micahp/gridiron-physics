import assert from 'node:assert/strict';
import {World} from '../engine/world.js';
import {YD,FIELD_W} from '../engine/constants.js';
import {simulateAutonomousSpecialTeams as simulate,kickoffTouchbackSpot} from '../engine/autonomous/special-teams.js';
import {specialCall as call} from './autonomous-special-fixtures.mjs';

// Explicit synthetic physical stimuli, NOT sampled NFL rates or generated outcome
// inputs. Change the ball trajectory at a genuine launch/muff event, then run
// the real executor through ground contact, boundary and whistle.
const originalEvent=World.prototype.event;
function run(input,hook){
  let injected=0;
  World.prototype.event=function(type,data={}){
    const result=originalEvent.call(this,type,data);
    if(hook?.(this,type,data))injected++;
    return result;
  };
  try{
    const r=simulate(input);
    return {r,injected};
  }finally{World.prototype.event=originalEvent;}
}
const ball=(w,values)=>Object.assign(w.ball,values);
const moveAway=w=>{for(const p of w.players){p.p.x=50*YD;p.p.y=(3+w.players.indexOf(p)*2)*YD;p.v={x:0,y:0};p.dv={x:0,y:0};}};
const check=(r,label)=>{assert.equal(r.status,'complete',label+': '+JSON.stringify(r.failure));assert.equal(r.events.at(-1).type,'whistle');assert.equal(r.diagnostics.assignments_executed,22);};
function launch(input,values,expected,extra){
  const {r,injected}=run(input,(w,type)=>{if(type!=='kick')return false;moveAway(w);ball(w,values);extra?.(w);return true;});
  assert.equal(injected,1);check(r,expected);assert.equal(r.result.result,expected);
  console.log('KICK_RULE_WITNESS '+JSON.stringify({name:expected,result:r.result}));return r;
}
assert.equal(kickoffTouchbackSpot(65,false),35);
assert.equal(kickoffTouchbackSpot(65,true),20);
assert.equal(kickoffTouchbackSpot(50,false),20);
assert.equal(kickoffTouchbackSpot(80,false),35);
const kickoff=call({kind:'kickoff',seed:42});
const short=launch(kickoff,{x:79*YD,y:26*YD,z:.12,vx:1,vy:0,vz:-2},'short_of_landing_zone');
assert.ok(short.result.kick_contact.first.at.x<80);assert.equal(short.result.kick_contact.first.kind,'ground');
assert.equal(short.result.clock_runoff_seconds,0);assert.equal(short.result.return_yards,null);
assert.ok(!short.events.some(e=>['catch','kick_recovery'].includes(e.type)));
const bounce=launch(kickoff,{x:99.6*YD,y:FIELD_W-.3,z:.12,vx:14,vy:2,vz:-1},'touchback');
assert.equal(bounce.result.kick_contact.first.kind,'ground');
assert.equal(bounce.result.kick_contact.landing_zone_touched,true);
assert.equal(bounce.result.dead_ball_yardline_100,20);assert.equal(bounce.result.clock_runoff_seconds,0);
const airborne=launch(kickoff,{x:109.9*YD,y:26*YD,z:2,vx:20,vy:0,vz:-1},'touchback');
assert.equal(airborne.result.kick_contact.first,null);assert.equal(airborne.result.dead_ball_yardline_100,35);
const groundEnd=launch(kickoff,{x:102*YD,y:26*YD,z:.12,vx:1,vy:0,vz:-2},'touchback',w=>{
  const p=w.players.find(p=>p.id==='R');p.p={x:102*YD,y:26*YD};
});
assert.equal(groundEnd.result.kick_contact.first.kind,'ground');assert.equal(groundEnd.result.dead_ball_yardline_100,35);
assert.ok(groundEnd.events.some(e=>e.type==='grounded_kick_fielded'));
const groundedK=launch(kickoff,{x:85*YD,y:26*YD,z:.12,vx:1,vy:0,vz:-2},'kicking_team_recovery',w=>{
  const p=w.players.find(p=>p.id==='C0');p.p={x:85*YD,y:26*YD};
});
assert.equal(groundedK.result.recovery_team,'kicking_team');assert.equal(groundedK.result.clock_runoff_seconds,0);
assert.equal(groundedK.result.return_yards,null);assert.equal(groundedK.result.recovery_yardline_100,groundedK.result.dead_ball_yardline_100);
for(const [kind,seed,awr] of [['kickoff',2,70],['punt',3,1]]){
  const {r,injected}=run(call({kind,seed,cth:1,awr}),(w,type)=>{
    if(type!=='muff')return false;
    ball(w,{x:85*YD,y:FIELD_W-.02,z:1,vx:0,vy:7,vz:-1});return true;
  });
  assert.equal(injected,1,kind+' natural muff');check(r,kind+' muff OOB');
  assert.equal(r.result.result,'out_of_bounds');assert.equal(r.result.possession_after,'receiving_team');
  assert.equal(r.result.out_of_bounds_spot_yardline_100,15);assert.equal(r.result.return_yards,null);
  assert.ok(r.result.muffed);assert.equal(r.result.recoverer_id,undefined);
  if(kind==='kickoff')assert.equal(r.result.kickoff_oob_cause,'receiving_team_last_touched');
  console.log('KICK_RULE_WITNESS '+JSON.stringify({name:kind+'_muff_oob',result:r.result}));
}
// Find natural signaled muffs (the search is bounded and not a rate estimate),
// then test a new physical airborne contact and a separate grounded recovery.
function protectedWitness(name,hook,match){
  for(let seed=0;seed<96;seed++){
    const input=call({kind:'punt',seed,cth:60,awr:99,spd:99});
    const {r,injected}=run(input,(w,type)=>{
      if(type!=='muff'||!w.events.some(e=>e.type==='fair_catch_signal'))return false;
      hook(w);return true;
    });
    if(injected&&r.status==='complete'&&match(r)){
      console.log('KICK_RULE_WITNESS '+JSON.stringify({name,seed,result:r.result}));check(r,name);return r;
    }
  }
  assert.fail('no positive '+name+' witness in bounded search');
}
const afterGround=protectedWitness('signaled_ground_recovery',w=>{
  const p=w.players.find(p=>p.id==='R'),at={...p.p};moveAway(w);p.p=at;
  ball(w,{x:at.x,y:at.y,z:.12,vx:0,vy:0,vz:-2});
},r=>r.events.some(e=>e.type==='signaled_kick_dead_on_recovery')&&r.result.result==='muff'&&r.result.recovery_team==='receiving_team');
assert.equal(afterGround.result.return_yards,0);
assert.equal(afterGround.result.kick_contact.grounded,true);
assert.equal(afterGround.events.some(e=>e.type==='fair_catch'),false);
const recatch=protectedWitness('protected_air_recapture',w=>{
  const p=w.players.find(p=>p.id==='R'),at={...p.p};moveAway(w);p.p=at;p.h=Math.PI/2;
  ball(w,{x:at.x,y:at.y+2,z:1.5,vx:0,vy:-8,vz:1});
},r=>r.result.result==='fair_catch'&&r.events.some(e=>e.type==='fair_catch'&&e.after_muff));
assert.equal(recatch.result.kick_contact.grounded,false);
assert.ok(recatch.events.some(e=>e.type==='protected_muff_recapture_attempt'));
const interference=protectedWitness('protected_muff_interference',w=>{
  const p=w.players.find(p=>p.id==='R'),k=w.players.find(p=>p.id==='C0'),at={...p.p};
  for(const e of [...w.engagements])w.disengage(e);
  moveAway(w);p.p=at;k.p={x:at.x+p.r+k.r+.01,y:at.y};k.v={x:-9,y:0};k.h=Math.PI;
  ball(w,{x:at.x,y:at.y,z:1.5,vx:0,vy:0,vz:-1});
},r=>r.events.some(e=>e.type==='fair_catch_interference_after_muff')&&r.result.result==='fair_catch');
assert.equal(interference.result.return_yards,null);
assert.equal(interference.result.kick_contact.grounded,false);
console.log('2026 kickoff and protected muff rules executed through physical whistle');
