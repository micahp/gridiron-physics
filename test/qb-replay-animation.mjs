import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import * as THREE from '../web/vendor/three.module.js';
import {Renderer,buildPlayer} from '../web/render.js';
import {packLabReplay,labGame} from '../web/lab-replay.js';
import {solveTwoBone} from '../web/qb-replay-animation.js';
import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import {YD} from '../engine/constants.js';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const point=p=>v(p.x/YD,p.z/YD,p.y/YD);
const kit={jersey:'#f3cf4b',number:'#fff',trim:'#174e38',pants:'#174e38',sock:'#174e38',helmet:'#174e38',mask:'#ccc'};
// Stub only jersey texture drawing. Use the actual shared rig, pose sampler,
// and Renderer.draw, without WebGL, no alternate physical/animation model.
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeText(){},fillText(){}})})};
function fixture(trace){
 const rec=packLabReplay(trace),players=new Map(rec.roster.map(p=>[p.id,buildPlayer(p,kit)]));
 const r={players,ball:new THREE.Group(),ballMesh:new THREE.Group(),trailN:0,trailPos:new Float32Array(360),
   trailGeo:{setDrawRange(){},attributes:{position:{needsUpdate:false}}}};
 const root=players.get(rec.roster.find(p=>p.slot==='QB').id),hand=root.userData.arms[0].hand;
 const draw=(i,on)=>{r.qbAnimationEnabled=on;r.trailN=0;Renderer.prototype.draw.call(r,rec,i/rec.hz,0);
  return {root:root.position.toArray(),ball:r.ball.position.toArray(),hand:hand.getWorldPosition(v(0,0,0)).toArray(),diag:r.qbAnimationDiagnostics};};
 return {rec,root,hand,draw};
}
test('analytic two-bone solution preserves length, clamps impossible targets',()=>{
 for(const target of [v(.4,.15,.2),v(4,2,1),v(0,0,0),v(0,-1,0)]){
  const s=solveTwoBone(v(0,0,0),target,v(0,-.45,1),.32,.30);
  near(s.elbow.length(),.32);near(s.end.distanceTo(s.elbow),.30);
  assert.ok(s.end.toArray().every(Number.isFinite));
  if(target.length()>1||target.length()===0)assert.ok(s.clamped);
 }
});
const run=(mechanic,trajectory)=>runActionLab('prepared_throw',{hz:120,seed:10000,dir:1,side:1,throwProbe:{mechanic,trajectory,distanceYd:15,thp:95,arm:'candidate'}});
test('actual QB replay: same physics, bounded arm correction, repeatable seeking',()=>{
 for(const [mechanic,trajectory] of [['planted','bullet'],['planted','touch'],['planted','lob'],['on_run','touch'],['back_foot','touch']]){
  const trace=run(mechanic,trajectory),before=hash(trace),{rec,root,hand,draw}=fixture(trace);
  assert.deepEqual(trace.errors,[]);assert.ok(trace.probeResult.feasible,mechanic+' '+trajectory);
  let n=0,clamped=0,oldSum=0,newSum=0;
  for(let i=0;i<trace.frames.length;i++){
   const f=trace.frames[i],original=draw(i,false),candidate=draw(i,true);
   assert.deepEqual(candidate.root,original.root);
   assert.deepEqual(candidate.ball,original.ball);
   const {sh,el}=root.userData.arms[0],scale=root.userData.body.scale.x;
   near(sh.getWorldPosition(v(0,0,0)).distanceTo(el.getWorldPosition(v(0,0,0))),.32*scale);
   near(el.getWorldPosition(v(0,0,0)).distanceTo(hand.getWorldPosition(v(0,0,0))),.30*scale);
   if(f.ball.state==='held'||i===rec.qbAnimation.releaseIndex){
    const goal=point(f.ball),a=v(...original.hand).distanceTo(goal)*YD,b=v(...candidate.hand).distanceTo(goal)*YD;
    oldSum+=a;newSum+=b;n++;
    if(candidate.diag?.clamped)clamped++;
    else assert.ok(b<1e-5,`${mechanic}/${trajectory} frame ${i}: reachable residual ${b}`);
   }
  }
  assert.ok(n>0&&newSum<oldSum,'must improve measured alignment');
  const index=rec.qbAnimation.releaseIndex,release=draw(index,true);
  assert.ok(index>=0);
  draw(trace.frames.length-1,true);draw(0,false);
  assert.deepEqual(draw(index,true),release,'seek order cannot change pose');
  assert.equal(hash(trace),before,'presentation cannot modify trace');
  assert.equal(hash(run(mechanic,trajectory)),before,'engine repeated trace identical');
  console.log(JSON.stringify({mechanic,trajectory,n,clamped,original_mean_m:oldSum/n,coordinated_mean_m:newSum/n,trace_sha256:before}));
 }
});
test('no recorded action anchor: do not invent one',()=>{
 const trace=runActionLab('instant_throw',{hz:120,seed:10000});
 assert.equal(packLabReplay(trace).qbAnimation,null);
});
