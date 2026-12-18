// Play-action ride regression: on a fake the QB never lets go of the ball.
// From the fake to the throw (or sack), on every recorded frame:
//  - the QB is recorded holding the ball,
//  - the back is never recorded holding it,
//  - the ball stays within the QB's arm reach (the horizontal length of
//    QB_ACTION_PROXY.extension, the repo's own hand-extension point).
// Covers play.html's PA Cross and PA Flat on the split executor against every
// defense, and the unified autonomous play_action call against every shell.
import assert from 'node:assert/strict';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {QB_ACTION_PROXY} from '../engine/autonomous/qb-action.js';
import {buildViewerCall,SHELLS} from '../web/autonomous-playbook.js';
import {OFFENSE,DEFENSE,customCall} from '../web/play/playbook.js';
const YD=.9144,REACH=Math.hypot(QB_ACTION_PROXY.extension.x,QB_ACTION_PROXY.extension.y),TOL=.005;
const calls=[];
for(const id of ['ace_pa_cross','goal_pa_flat']){
 const o=OFFENSE.find(x=>x.id===id);assert.ok(o,`play.html offense ${id}`);
 for(const d of DEFENSE)for(let s=1;s<=6;s++){const side=s%2?'right':'left';
  calls.push([`split ${id} vs ${d.id} seed ${900+s}`,buildViewerCall({seed:String(900+s),custom:customCall(o,d,side),personnel:o.personnel,front:d.front,side,direction:1})]);}}
for(const sh of SHELLS)for(let s=1;s<=10;s++)
 calls.push([`unified play_action ${sh} seed ${s}`,buildViewerCall({concept:'play_action',personnel:'11',front:'nickel_over',shell:sh,side:s%2?'right':'left',seed:String(s)})]);
const bad=[];let fakes=0,frames=0,maxM=0;
for(const [name,call] of calls){
 const r=simulateAutonomousPlay(call),T=r.trajectory,ev=t=>r.events.find(e=>e.type===t);
 const fake=ev('play_action_fake');if(!fake)continue;fakes++;
 const end=ev('throw')?.t??ev('sack')?.t??T.frames.length/T.hz;
 const qi=T.roster.findIndex(p=>p.id==='O.QB'),ri=T.roster.findIndex(p=>p.id==='O.RB'),b=T.roster.length*6;
 assert.ok(qi>=0&&ri>=0,`${name}: QB and RB in the roster`);
 for(let i=0;i<T.frames.length;i++){const t=i/T.hz;if(t<fake.t||t>=end)continue;const f=T.frames[i];frames++;
  const m=Math.hypot(f[b]-f[qi*6],f[b+1]-f[qi*6+1])*YD;maxM=Math.max(maxM,m);
  const why=[];
  if(!f[qi*6+5])why.push('QB not holding the ball');
  if(f[ri*6+5])why.push('back recorded holding the ball');
  if(m>REACH+TOL)why.push(`ball ${m.toFixed(2)} m from the QB, past his ${REACH.toFixed(2)} m reach`);
  if(why.length)bad.push(`${name} t=${t.toFixed(2)}s: ${why.join('; ')}`);}}
console.log('PLAY_ACTION_RIDE '+JSON.stringify({snaps:calls.length,fakes,frames,reach_m:+REACH.toFixed(3),max_ball_from_qb_m:+maxM.toFixed(3),bad_frames:bad.length}));
assert.ok(fakes>=calls.length/2,`play-action fakes happen (${fakes} of ${calls.length})`);
assert.deepEqual(bad.slice(0,10),[],`${bad.length} play-action frames where the QB let go of the ball`);
