// Same trace, both the old skeletal sample and the Saturday presentation.
// Run from the repo root with node test/saturday-athletes.mjs.
import assert from 'node:assert/strict';
import { scrimmage, match, kick } from '../web/saturday/football.js';
import { athlete } from '../web/saturday/athlete.js';
import { sampleAthlete, animateAthlete } from '../web/saturday/motion/playback.js';
import { sampleReplayPose } from '../web/replay-pose.js';
import { ORDER, fk } from '../web/saturday/motion/skeleton.js';
import { Vector3 } from '../web/vendor/three.module.js';

const {play,control,info}=scrimmage(match(),[0,1],'slant_flat','man','right',29,true);
while(play.step())if(play.time>.74)control.target='O.WR1';
const played=play.result();
const rec={frames:play.frames,roster:play.roster,t0:0,hz:30,concept:'slant_flat'};
const saved=rec.frames.map(f=>f.slice());
const receiver=rec.roster.findIndex(p=>p.id==='O.WR1');
const model=athlete(info[receiver],{helmet:'#ac3414'});
const {bones,mesh}=model.userData;
const wrist=ORDER.indexOf('wrR');
const vertex=mesh.geometry.attributes.skinIndex.array.findIndex((x,i)=>i%4===0&&x===wrist)/4;
assert.ok(vertex>=0);
const action=(i,k)=>sampleAthlete(rec,i,k/30).name;
assert.equal(action(0,0),'shotgun');
assert.equal(action(4,0),'stance3');
assert.equal(action(receiver,0),'stance2');
assert.equal(action(0,24),'throw');
assert.equal(action(receiver,60),'catch');
assert.equal(action(receiver,93),'carry');
// The carrier protects the ball while a tackler holds him, and at no other
// time. Found by state: the hold starts when the physical tackle starts.
const cell=(i,k,n)=>rec.frames[k][i*6+n],WRAPPED=10,frames=rec.frames.map((_,k)=>k);
const heldAt=frames.find(k=>cell(receiver,k,4)===WRAPPED&&cell(receiver,k,5)>.5);
const tackleAt=played.events.find(e=>e.type==='tackle').t*rec.hz;
assert.ok(heldAt!==undefined&&Math.abs(heldAt-tackleAt)<=2,`hold ${heldAt}, tackle ${tackleAt}`);
assert.equal(action(receiver,heldAt),'protect');
assert.equal(action(receiver,heldAt-1),'carry');
const tally={protect:0,freeCarrier:0,tackler:0};
for(const k of frames.slice(1))for(let i=0;i<22;i++){
  const wrapped=cell(i,k,4)===WRAPPED,ball=cell(i,k,5)>.5,name=action(i,k);
  assert.equal(name==='protect',wrapped&&ball,`${rec.roster[i].id} frame ${k}: ${name}`);
  if(name==='protect')tally.protect++;
  else if(ball&&i===receiver)tally.freeCarrier++;
  else if(wrapped){assert.equal(name,'wrap');tally.tackler++;}
}
assert.ok(tally.protect>0&&tally.freeCarrier>0&&tally.tackler>0,JSON.stringify(tally));
assert.equal(sampleReplayPose(rec,receiver,93/30).armF[0],2.8);

for(const k of [0,28,56,60,72,93,120,heldAt,135]){
  const t=k/rec.hz;
  const {name,raw,result}=sampleAthlete(rec,receiver,t);
  const target=fk(result).wrR.p;
  animateAthlete(model,rec,receiver,t);
  model.updateMatrixWorld(true);
  mesh.skeleton.update();
  const actual=bones[wrist].matrix.elements.slice(12,15);
  assert.deepEqual(actual,target);
  const point=new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,vertex);
  const skin=mesh.applyBoneTransform(vertex,point);
  assert.ok(skin.toArray().every(Number.isFinite));
  console.log({frame:k,action:name,raw:raw.shR,blended:result.shR,wrist:actual,glove:skin.toArray()});
}
const streaming={...rec,frames:[]};
for(let f=0;f<rec.frames.length;f++){
  streaming.frames.push(rec.frames[f]);
  const t=f/rec.hz;
  for(let i=0;i<22;i++){
    animateAthlete(model,streaming,i,t);
    assert.ok(Number.isFinite(mesh.position.y)&&bones.every(b=>b.matrix.elements.every(Number.isFinite)));
    assert.deepEqual(sampleAthlete(streaming,i,t),sampleAthlete(rec,i,t));
  }
}
assert.deepEqual(saved,rec.frames);
const special=kick({...match(),x:35,pending:'kickoff'},'kickoff',1,[0,1],42);
const actions=new Set();
for(let f=0;f<special.frames.length;f++){
  animateAthlete(model,special,0,f/special.hz);
  actions.add(model.userData.action);
  assert.ok(Number.isFinite(mesh.position.y));
}
assert.ok(actions.has('kick'));
console.log('All '+rec.frames.length*22+' player frames finite and identical on seek. Kick clip present.');
