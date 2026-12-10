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
  const whistle=r.events.find(x=>x.type==='whistle'&&x.reason==='tackle'&&x.t===e.t);
  if(!whistle||Math.abs(whistle.spot.x-e.physical_spot_m.x/YD)>1e-8)failures.push({i,reason:'whistle not at physical ball'});
  rows.push({i,id:r.id,text:game.plays[i].text,contact:contact.t,complete:e.t,maxStep,maxExcess,physical:r.end.x,reference:r.expectEndX,error:r.expectEndX==null?null:r.end.x-r.expectEndX});
 }
}
assert.ok(rows.length>0,'no tackle witnesses');
console.log('HISTORICAL_TACKLES '+JSON.stringify({count:rows.length,failures,worst:rows.sort((a,b)=>b.maxExcess-a.maxExcess).slice(0,10),dobbins:rows.filter(x=>/Dobbins/i.test(x.text??'')).slice(0,15)}));
assert.deepEqual(failures,[]);
// This is a diagnostic of sampled displacement, not a proof of collision
// or animation fidelity. Reject very large movement in one replay frame.
assert.ok(rows.every(x=>x.maxExcess<.75),'large contact displacement');
