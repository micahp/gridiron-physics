// Same trace, both the old skeletal sample and the Saturday presentation.
// Run from the repo root with node test/saturday-athletes.mjs.
import assert from 'node:assert/strict';
import { scrimmage, match, kick } from '../web/saturday/football.js';
import { athlete } from '../web/saturday/athlete.js';
import { sampleAthlete, animateAthlete } from '../web/saturday/motion/playback.js';
import { sampleReplayPose } from '../web/replay-pose.js';
import { ORDER, fk } from '../web/saturday/motion/skeleton.js';
import { Vector3 } from '../web/vendor/three.module.js';

// Seed 29 until an about-face turned the same way in both directions; there
// the receiver is now wrapped at the catch. 36 catches on the same frames.
const {play,control,info}=scrimmage(match(),[0,1],'slant_flat','man','right',36,true);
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
// Frames re-pinned when the snap started coming from the center's hands
// (the release moved from frame 24 to 26 and the catch from 60 to 61); on
// this trace the receiver is no longer tackled, so the wrap is checked on the
// same call and throw time with seed 49, where he is wrapped on frames 60-73.
assert.equal(action(0,0),'shotgun');
assert.equal(action(4,0),'snapStance');
assert.equal(action(2,0),'stance3');
assert.equal(action(receiver,0),'stance2');
assert.equal(action(0,26),'throw');
assert.equal(action(receiver,61),'catch');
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
// PR #37 witnesses for the center's snap, kept with the seed 29 checks above.
// Seed 36 catches on the same frames the center exchange moved them to.
{
  const p36 = scrimmage(match(), [0, 1], 'slant_flat', 'man', 'right', 36, true);
  while (p36.play.step()) if (p36.play.time > .74) p36.control.target = 'O.WR1';
  p36.play.result();
  const r36 = { frames: p36.play.frames, roster: p36.play.roster, t0: 0, hz: 30, concept: 'slant_flat' };
  const rc = r36.roster.findIndex((p) => p.id === 'O.WR1');
  const a36 = (i, k) => sampleAthlete(r36, i, k / 30).name;
  assert.equal(a36(0, 0), 'shotgun');
  assert.equal(a36(4, 0), 'snapStance');
  assert.equal(a36(2, 0), 'stance3');
  assert.equal(a36(rc, 0), 'stance2');
  assert.equal(a36(0, 26), 'throw');
  assert.equal(a36(rc, 61), 'catch');
  assert.equal(a36(rc, 93), 'carry');
}
// Seed 49: the receiver is wrapped on frames 60-73 and is protecting the ball at 66.
{
  const late = scrimmage(match(), [0, 1], 'slant_flat', 'man', 'right', 49, true);
  while (late.play.step()) if (late.play.time > .74) late.control.target = 'O.WR1';
  late.play.result();
  const r2 = { frames: late.play.frames, roster: late.play.roster, t0: 0, hz: 30, concept: 'slant_flat' };
  assert.equal(sampleAthlete(r2, r2.roster.findIndex((p) => p.id === 'O.WR1'), 66 / 30).name, 'protect');
}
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
