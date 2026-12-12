import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {simulateGame} from '../engine/game.js';
import {YD} from '../engine/constants.js';
const game=JSON.parse(readFileSync(new URL('../web/data/game.json',import.meta.url)));
const records=simulateGame(game),rows=[],failures=[];
for(let i=0;i<records.length;i++){
 const r=records[i];if(!r)continue;
 for(const e of r.events.filter(e=>e.type==='tackle_complete')){
  const contact=r.events.find(x=>x.type==='tackle'&&x.by===e.by&&x.on===e.on&&x.t<=e.t);
  if(!contact){failures.push({i,reason:'completion without contact'});continue;}
  const ids=[e.by,e.on],indices=ids.map(id=>r.roster.findIndex(p=>p.id===id));
  let maxExcess=0,maxStep=0;
  // At 30 Hz compare displacement against the two recorded speeds plus
  // a small allowance for collision separation. Do not count ball-anchor
  // height change as player teleport. Expose exceptions rather than warp.
  for(let k=1;k<r.frames.length;k++){
   const t=r.t0+k/r.hz;if(t<contact.t||t>e.t+1/r.hz)continue;
   const a=r.frames[k-1],b=r.frames[k];
   for(const j of indices){
    if(j<0){failures.push({i,reason:'missing participant'});continue;}
    const o=j*6,d=Math.hypot(b[o]-a[o],b[o+1]-a[o+1])*YD;
    maxStep=Math.max(maxStep,d);maxExcess=Math.max(maxExcess,d-Math.max(a[o+3],b[o+3])/r.hz);
   }
  }
  // Three spots stay separate: the physical ball (where physics left it),
  // the legal dead-ball spot (forward progress) and the recorded spot.
  const whistle=r.events.find(x=>x.type==='whistle'&&x.reason==='tackle'&&x.t===e.t);
  if(!whistle||Math.abs(whistle.physical.x-e.physical_spot_m.x/YD)>1e-8)failures.push({i,reason:'whistle physical spot not at physical ball'});
  if(!whistle||Math.abs(whistle.spot.x-e.legal_spot_x)>1e-8||r.end.x!==whistle.spot.x)failures.push({i,reason:'legal spot not the forward-progress point'});
  // Forward progress: the legal spot is the most forward recorded ball
  // position while the carrier was wrapped, never behind the physical ball
  // and never a point the ball did not reach.
  const wrap=r.events.find(x=>x.type==='wrapped'&&x.on===e.on&&x.t<=e.t),c=r.roster.find(p=>p.id===e.on);
  const fwd=game.plays[i].dir*(c.team===game.plays[i].off?1:-1),bo=r.roster.length*6;
  let reach=-Infinity;
  for(let k=0;k<r.frames.length;k++){const t=r.t0+k/r.hz;if(t>=wrap.t-1/r.hz&&t<=e.t+1/r.hz)reach=Math.max(reach,r.frames[k][bo]*fwd);}
  const legal=whistle.spot.x*fwd,physical=whistle.physical.x*fwd;
  if(legal<physical-1e-9)failures.push({i,reason:'legal spot behind the physical ball'});
  if(legal>reach+0.25)failures.push({i,reason:'legal spot ahead of any point the ball reached',legal,reach});
  rows.push({i,id:r.id,text:game.plays[i].text,contact:contact.t,complete:e.t,maxStep,maxExcess,physical:whistle.physical.x,legal:whistle.spot.x,drivenBack:legal-physical,reference:r.expectEndX,error:r.expectEndX==null?null:r.end.x-r.expectEndX});
 }
}
assert.ok(rows.length>0,'no tackle witnesses');
console.log('HISTORICAL_TACKLES '+JSON.stringify({count:rows.length,failures,drivenBack:rows.filter(x=>x.drivenBack>0.05).length,maxDrivenBack:Math.max(...rows.map(x=>x.drivenBack)),worst:rows.sort((a,b)=>b.maxExcess-a.maxExcess).slice(0,10),dobbins:rows.filter(x=>/Dobbins/i.test(x.text??'')).slice(0,15)}));
assert.deepEqual(failures,[]);
// This is a diagnostic of sampled displacement, not a proof of collision
// or animation fidelity. Reject very large movement in one replay frame.
assert.ok(rows.every(x=>x.maxExcess<.75),'large contact displacement');
