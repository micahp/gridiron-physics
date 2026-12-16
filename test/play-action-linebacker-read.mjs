// Play-action linebacker read. Real linebackers key the guards and the
// backfield first and confirm with the ball last: a guard firing out and a
// back flowing to the line read as run, so they step up before they see the
// quarterback kept the ball. On play-action the line shows that run look.
//
// play.html's PA Cross and PA Flat (split executor), every defense, against a
// no-fake control of the same call (back blocks, no fake):
//  - the guards fire forward in the first half second of a fake, and set back
//    on the control and on drop-back passes;
//  - linebackers get closer to the line than they stood at the snap in the
//    half second after the fake, and closer than on the control at the same
//    clock time;
//  - a linebacker who fills on his keys and then sees the ball thrown goes
//    back to his pass job within his recognition time of that sighting (up
//    to 0.30 s rated, plus one 0.10 s decision tick); he is not frozen. One
//    who never gets a look at the ball before the catch stays fooled, which
//    is what a good fake does; those are counted, not failed;
//  - no linebacker fills on his keys on a drop-back pass (guards set back).
// Movement is measured in the window Ferraiola's play-action bite charting
// uses (0.5 s after the fake). Nothing here asks for a particular yardage.
import assert from 'node:assert/strict';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {OFFENSE,DEFENSE,customCall} from '../web/play/playbook.js';
import {World} from '../engine/world.js';
const FILL='fill on run keys',RECOVER_S=.30+.10;
// Each defender's own first sighting of the thrown ball, from the engine's
// coverage read audit (the same cue the coverage break uses).
let ballCue=new Map();
const priorAudit=World.prototype.auditDecision;
World.prototype.auditDecision=function(type,d){if(type==='coverage_ball_read'&&d.cue_at_s!=null&&!ballCue.has(d.player_id))ballCue.set(d.player_id,d.cue_at_s);};
const idx=(T,id)=>T.roster.findIndex(p=>p.id===id);
const attack=T=>{const F=T.frames[0];return Math.sign(F[idx(T,'O.C')*6]-F[idx(T,'O.QB')*6])||1;};
const isLB=p=>p.team==='D'&&/LB$/.test(p.id);
// Farthest a linebacker gets toward the line, measured from where he stood
// at the snap, over the half second after the fake (Ferraiola's window).
function lbForward(r,t0){const T=r.trajectory,F=T.frames,a=attack(T),i0=Math.min(Math.round(t0*T.hz),F.length-1),i1=Math.min(i0+Math.round(.5*T.hz),F.length-1);
 return T.roster.flatMap((p,i)=>{if(!isLB(p))return [];let m=-Infinity;for(let k=i0;k<=i1;k++)m=Math.max(m,-(F[k][i*6]-F[0][i*6])*a);return [m];});}
function guardForward(r){const T=r.trajectory,F=T.frames,a=attack(T),i1=Math.min(Math.round(.5*T.hz),F.length-1);
 return ['O.LG','O.RG'].map(id=>{const i=idx(T,id);return (F[i1][i*6]-F[0][i*6])*a;});}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const fills=r=>r.events.filter(e=>e.type==='decision'&&e.assignment===FILL);
const fake={lb:[],g:[],n:0},ctrl={lb:[],g:[]},drop={g:[],fills:0,n:0},frozen=[];let filled=0,neverSaw=0;
for(const id of ['ace_pa_cross','goal_pa_flat']){const o=OFFENSE.find(x=>x.id===id);assert.ok(o,`play.html offense ${id}`);
 for(const d of DEFENSE)for(let s=1;s<=6;s++){const side=s%2?'right':'left';
  const call=buildViewerCall({seed:String(900+s),custom:customCall(o,d,side),personnel:o.personnel,front:d.front,side,direction:1});
  ballCue=new Map();const r=simulateAutonomousPlay(call),fk=r.events.find(e=>e.type==='play_action_fake');if(!fk)continue;fake.n++;
  fake.lb.push(...lbForward(r,fk.t));fake.g.push(...guardForward(r));
  const cues=ballCue;
  for(const pid of new Set(fills(r).map(e=>e.player_id))){filled++;
   const first=fills(r).find(e=>e.player_id===pid).t;
   const back=r.events.find(e=>e.type==='decision'&&e.player_id===pid&&e.t>first&&e.assignment!==FILL);
   const cue=cues.get(pid);
   if(cue==null){if(!back)frozen.push(`${id} vs ${d.id} seed ${900+s}: ${pid} filling until the play ended`);else neverSaw++;continue;}
   if(!back||back.t>Math.max(cue,first)+RECOVER_S)frozen.push(`${id} vs ${d.id} seed ${900+s}: ${pid} still filling ${back?(back.t-cue).toFixed(2)+' s':'all play'} after he saw the throw`);}
  const c=structuredClone(call);delete c.assignments.offense.QB.play_action;c.assignments.offense.RB={kind:'block'};
  const rc=simulateAutonomousPlay(c);ctrl.lb.push(...lbForward(rc,fk.t));ctrl.g.push(...guardForward(rc));}}
for(const id of ['ace_curls','trips_stick','dbl_smash','ace_slants']){const o=OFFENSE.find(x=>x.id===id);
 for(const d of DEFENSE)for(let s=1;s<=3;s++){const side=s%2?'right':'left';
  const r=simulateAutonomousPlay(buildViewerCall({seed:String(900+s),custom:customCall(o,d,side),personnel:o.personnel,front:d.front,side,direction:1}));
  drop.n++;drop.g.push(...guardForward(r));drop.fills+=new Set(fills(r).map(e=>e.player_id)).size;}}
const summary={fakes:fake.n,guard_fwd_yd:{fake:+mean(fake.g).toFixed(2),control:+mean(ctrl.g).toFixed(2),dropback:+mean(drop.g).toFixed(2)},
 lb_fwd_yd_half_second_after_fake:{fake:+mean(fake.lb).toFixed(2),control:+mean(ctrl.lb).toFixed(2)},lbs_filled:filled,still_filling_after_seeing_throw:frozen.length,never_saw_throw_before_catch:neverSaw,dropback_fills:`${drop.fills} in ${drop.n} snaps`};
if(priorAudit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=priorAudit;
console.log('PLAY_ACTION_LB_READ '+JSON.stringify(summary));
assert.ok(fake.n>=100,`play-action fakes happen (${fake.n})`);
assert.ok(mean(fake.g)>0,`guards fire forward on play-action (mean ${mean(fake.g).toFixed(2)} yd in 0.5 s)`);
assert.ok(mean(ctrl.g)<0&&mean(drop.g)<0,'guards set back on the control and on drop-back passes');
assert.ok(mean(fake.lb)>0,`linebackers step toward the line after the fake (mean ${mean(fake.lb).toFixed(2)} yd)`);
assert.ok(mean(fake.lb)>mean(ctrl.lb),`linebackers step up more on the fake than on the control (${mean(fake.lb).toFixed(2)} vs ${mean(ctrl.lb).toFixed(2)} yd)`);
assert.deepEqual(frozen.slice(0,10),[],`${frozen.length} linebackers never recover from the fake`);
assert.equal(drop.fills,0,'no linebacker fills on run keys on a drop-back pass');
