// Motor capability, not tackling probability. Actual Player.locomote with
// fixed observed carrier motion and identical 20-tick tactical cadence.
import assert from 'node:assert/strict';
import {Player} from '../engine/world.js';
import {beginPursuitApproach,refreshPursuitApproach,pursuitApproach} from '../engine/autonomous/perception.js';

const info={id:'defender',ratings:{},physics:{mass:90,radius:.32,vmax:10,f0:850,drive:500,alat:7,reach:.8}};
function approach(initial, runnerV, fix, side=1){
  const p=new Player(info,'D','FS');
  p.v={x:initial.x,y:initial.y*side}; p.h=Math.atan2(p.v.y,p.v.x);
  let min=Infinity, reached=false;
  for(let i=0;i<240;i++){
    const t=i/120;
    const estimate={position:{x:1.4+runnerV.x*t,y:runnerV.y*t*side},
      velocity:{x:runnerV.x,y:runnerV.y*side},ageSeconds:0};
    if(i%20===0){
      const dx=estimate.position.x-p.p.x,dy=estimate.position.y-p.p.y,d=Math.hypot(dx,dy);
      p.dv={x:dx/d*9.9,y:dy/d*9.9};
      if(fix)p.dv=beginPursuitApproach(p,estimate,p.dv,.99,t);
    }else if(fix)refreshPursuitApproach(p,t);
    assert.ok(Math.hypot(p.dv.x,p.dv.y)<=9.9+1e-9);
    p.locomote(1/120);
    assert.ok(p.speed<=p.vmax+1e-9);
    const gap=Math.hypot(1.4+runnerV.x*(t+1/120)-p.p.x,runnerV.y*(t+1/120)*side-p.p.y);
    min=Math.min(min,gap);
    if(gap<=.72){reached=true;break;} // diagnostic geometric opportunity only
  }
  return {min,reached};
}
for(const side of [1,-1]){
  const old=approach({x:6,y:5},{x:6,y:0},false,side);
  const repaired=approach({x:6,y:5},{x:6,y:0},true,side);
  assert.equal(old.reached,false);
  assert.equal(repaired.reached,true);
}
assert.equal(approach({x:2,y:0},{x:12,y:0},true).reached,false,'unreachable runner must stay unreachable');
assert.equal(approach({x:0,y:0},{x:0,y:0},true).reached,true);
const p=new Player(info,'D','FS');
p.v={x:6,y:5};
const estimate={position:{x:1.4,y:0},velocity:{x:6,y:0},ageSeconds:.2};
const original={x:9.9,y:0};
const before={p:{...p.p},v:{...p.v}};
p.dv=beginPursuitApproach(p,estimate,original,.99,0);
assert.deepEqual({p:p.p,v:p.v},before,'command cannot modify actual motion');
const planned=JSON.stringify(p.ai.pursuitApproach);
estimate.position.x=999;
refreshPursuitApproach(p,.1);
assert.equal(JSON.stringify(p.ai.pursuitApproach),planned,'no new observation or mutation of cached sample');
const untouched={...p.dv};p.engaged={};
refreshPursuitApproach(p,.15);assert.deepEqual(p.dv,untouched);
assert.deepEqual(pursuitApproach(p,{position:{x:100,y:0},velocity:{x:6,y:0}},original,.99),original,'far steering unchanged');
console.log('pursuit motor: mirrored transverse approach, stationary and unreachable controls, speed cap, cached observations and engagement guard passed');
