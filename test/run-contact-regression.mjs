// Native viewer path. No forced tackle, outcome target or increased reach.
import {World,POSE} from '../engine/world.js';
import * as mechanics from '../engine/autonomous/scrimmage-mechanics.js';
import {buildViewerCall,runViewerPlay} from '../web/autonomous-playbook.js';
import {startUnifiedSnap} from '../engine/autonomous/simulator.js';
import {sampleReplayPose} from '../web/replay-pose.js';

const failures=[], summaries=[];
const check=(ok,message)=>{if(!ok)failures.push(message);};
const near=(a,b,e=1e-6)=>Math.abs(a-b)<=e;
const dist=(a,b)=>Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y);
const body=(id,team,x,y,vx,vy)=>({id,team,p:{x,y},v:{x:vx,y:vy},r:.35,m:100,h:0,down:false,engaged:null});

// A real World collision, not a fabricated pre/post velocity pair.
{
  const W=new World(()=>.5),d=W.add(body('D','D',0,0,5,0)),c=W.add(body('O','O',.6,0,-5,0));
  let fact;W.onTouch=(a,b,f)=>{fact=f;};W.collide();
  check(fact&&near(fact.closing_mps,10),'head-on collision did not expose actual pre-impact closing');
  check(Math.abs(d.v.x-c.v.x)<10,'collision control did not change relative velocity');
  if(typeof mechanics.tackleContactKinematics==='function'){
    const k=mechanics.tackleContactKinematics(d,c,fact);
    check(k.preimpact&&near(k.relative_mps,10)&&near(k.closing_mps,10),'tackle lost pre-impact velocity');
    const k2=mechanics.tackleContactKinematics(d,c);
    check(!k2.preimpact&&near(k2.relative_mps,Math.abs(d.v.x-c.v.x)),'reach-only contact used unavailable collision data');
  }else check(false,'missing pre-impact tackle kinematics');
}
// Two actual approaching contacts must both deliver physical impulses.
{
  const W=new World(()=>.5),c=W.add(body('O','O',0,0,0,0));
  W.add(body('D1','D',-.62,0,5,0));W.add(body('D2','D',.62,0,-5,0));
  const facts=[];W.onTouch=(a,b,f)=>facts.push(f);W.collide();
  check(facts.filter(f=>f.a==='O'&&f.closing_mps>0).length===2,'two-defender contact did not transfer both impulses');
}
// `expected` names the executor that must run the play, so a change of route
// cannot quietly move a case away from the mechanics it protects.
function execute(concept,side='right',setup={},expected='unified-local-possession-v1'){
  const label=[concept,side,...Object.values(setup)].join(':'), carrierId=concept==='jet_sweep'?'O.WR3':'O.RB';
  const original=World.prototype.step, prior=World.prototype.auditDecision;
  const draws=[],pursuit=[],blocked=new Set(),eligibleAfterBlock=new Set(),cooldownGap=new Set();
  let pending=[],opportunities=0,assists=0,contacts=0,world=null;
  World.prototype.auditDecision=function(type,data){
    // Same contest record: split run executor, unified executor.
    if(type==='run_tackle_draw'||type==='tackle_draw')draws.push({...data,t:this.t});
    if(type==='run_pursuit_geometry')pursuit.push({...data,t:this.t});
    return prior?.call(this,type,data);
  };
  World.prototype.step=function(dt,...args){
    // The run executor resolves reach-only contact after World.step returns.
    // Check those opportunities at the following entry, before advancing again.
    for(const o of pending){
      if(this.wraps.length||this.ball.holder?.id!==o.carrier)continue;
      const attempt=this.events.some(e=>e.t>=o.t-1e-8&&e.type==='tackle_contact'&&e.defender_id===o.id);
      if(!attempt)failures.push(label+' unhandled eligible contact '+o.id+' @'+o.t.toFixed(3));
    }
    pending=[];
    const result=original.call(this,dt,...args);world=this;
    const c=this.ball.holder;
    if(c?.id!==carrierId||c.down||this.livePlayEnded||this.wraps.length)return result;
    for(const d of this.players.filter(p=>p.team!==c.team&&!p.down)){
      if(dist(c,d)>c.r+d.r+.12+1e-8)continue;
      if(d.engaged){blocked.add(d.id);continue;}
      if(d.stumble>1e-8)continue;
      if((d.ai.missUntil??0)>this.t+dt+1e-8){cooldownGap.add(d.id);continue;}
      if((d.ai.missUntil??0)>this.t)continue;
      opportunities++;if(blocked.has(d.id))eligibleAfterBlock.add(d.id);
      pending.push({id:d.id,carrier:c.id,t:this.t});
    }
    return result;
  };
  let execution;try{execution=runViewerPlay({concept,side,...setup});}finally{
    World.prototype.step=original;
    if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;
  }
  const {record,run}=execution;
  check(record.diagnostics.scrimmage_kernel===expected,label+' ran on '+record.diagnostics.scrimmage_kernel);
  check(record.status==='complete'&&record.diagnostics.reconciliation.ok,label+' did not reconcile');
  check(!cooldownGap.size,label+' recovered defender still tackle-ineligible at contact: '+[...cooldownGap]);
  const events=run.events, tcs=events.filter(e=>e.type==='tackle_contact'), misses=events.filter(e=>e.type==='broken_tackle');
  contacts=tcs.length;
  const assistsFound=events.filter(e=>e.type==='assist');assists=assistsFound.length;
  const radii=Object.fromEntries(world.players.map(p=>[p.id,p.r]));
  for(const e of [...tcs,...assistsFound]){
    check(e.distance_meters<=radii[e.defender_id]+radii[e.carrier_id]+.12+1e-7,label+' remote tackle/assist');
    // On the ball carrier when it happened: the designed runner, or whoever
    // holds the ball after a turnover (the default inside zone call fumbles
    // to the strong safety since the snap comes from the center's hands).
    const k=Math.max(0,Math.min(run.frames.length-1,Math.round((e.t-run.t0)*run.hz))),ci=run.roster.findIndex(p=>p.id===e.carrier_id);
    check(e.carrier_id===carrierId||ci>=0&&run.frames[k][ci*6+5]>0,label+' wrong ball carrier in tackle');
  }
  for(const d of draws){
    check(d.relative_mps+1e-8>=d.closing_mps&&d.closing_mps>=0&&d.draw>=0&&d.draw<1&&d.chance>0&&d.chance<1&&d.success===(d.draw<d.chance),label+' invalid tackle contest evidence');
  }
  {
    const forced=events.filter(e=>e.type==='fumble');
    check(draws.length+forced.length===contacts,label+' missing contact contest evidence');
    for(const e of misses){
      const next=tcs.find(x=>x.defender_id===e.defender_id&&x.t>e.t+1e-8);
      if(next)check(next.t-e.t>=.24-1e-7,label+' repeated tackle before recovery');
    }
    for(const e of assistsFound){
      check(events.some(x=>x.type==='tackle'&&x.by===e.primary_id&&x.on===e.carrier_id&&x.t<=e.t),label+' assist without a real primary wrap');
      check(e.defender_id!==e.primary_id,label+' duplicate primary as assist');
      if(record.result.event==='tackle')check(record.participants.tacklers.includes(e.defender_id),label+' assist lost in result participants');
    }
  }
  let recoveryFrames=0;
  for(const e of misses){
    const i=run.roster.findIndex(p=>p.id===e.defender_id);
    for(let k=0;k<run.frames.length;k++){
      const t=run.t0+k/run.hz;
      if(t<e.t||t>=e.t+.24-1/run.hz)continue;
      if(run.frames[k][i*6+4]===POSE.STUMBLE){
        recoveryFrames++;
        const pose=sampleReplayPose(run,i,t);
        check(Object.values(pose).flat().every(Number.isFinite),label+' invalid visual recovery pose');
      }
    }
  }
  if(misses.length)check(recoveryFrames>0,label+' broken tackle invisible in replay pose');
  // Renderer consumes packed position frames; verify they match the actual recorded roots.
  for(let i=0;i<run.roster.length;i++){
    const path=run.trajectories[run.roster[i].id];
    for(let k=0;k<run.frames.length;k++){
      check(near(run.frames[k][i*6],path[k].x,1e-4)&&near(run.frames[k][i*6+1],path[k].y,1e-4),label+' replay root diverges from physics');
    }
  }
  const replay=runViewerPlay({concept,side,...setup});
  check(JSON.stringify(replay.record.result)===JSON.stringify(record.result)&&JSON.stringify(replay.run.events)===JSON.stringify(events),label+' nondeterministic replay');
  // The default call stopped showing it when the snap started coming from the
  // center's hands; the added seed 30000 call keeps the requirement.
  if(concept==='jet_sweep'&&side==='right'&&setup.seed==='30000'){
    const nb=pursuit.filter(x=>x.player_id==='D.NB');
    check(nb.length>0&&nb.every(x=>x.phase==='open_field_intercept'),label+' recognized perimeter support still uses fixed gap/leverage');
  }
  summaries.push({label,result:record.result.event,yards:record.result.yards_gained,contacts,misses:misses.length,assists,draws:draws.length,opportunities,blocked:[...blocked],releasedAtContact:[...eligibleAfterBlock],recoveryFrames});
}
execute('power_o');execute('jet_sweep');execute('power_o','left');execute('jet_sweep','left');execute('inside_zone');
// The five original calls above are unchanged. The original Power O call
// (seed 10000) stopped showing a miss and a block release at b448489, the
// stationary-runner repair: it is now tackled at the line on first contact.
// The requirement stays; this added unified call demonstrates it.
execute('jet_sweep','right',{seed:'30000'});
// Jet sweeps now go wide of the blocks, so that call no longer shows it.
// This added inside zone call does.
execute('inside_zone','left',{seed:'30004',shell:'man'});
// On the combined engine (snap from the center's hands, jet landmarks at the new QB
// depth) 30004 no longer shows a miss in the same play as a block release; 30020 does.
execute('inside_zone','left',{seed:'30020',shell:'man'});
// The split executor still runs the fronts unified does not admit.
for(const [concept,seed] of [['power_o','10000'],['jet_sweep','10000'],['jet_sweep','10002']])
  execute(concept,'right',{front:'base_43_over',seed},'split-compatibility');
const unified=summaries.filter(s=>!s.label.includes('base_43')),splitRuns=summaries.filter(s=>s.label.includes('base_43'));
for(const [name,set] of [['unified',unified],['split',splitRuns]]){
  check(set.some(s=>s.misses>0&&s.recoveryFrames>0),name+' missing observed miss and recovery witness');
  check(set.some(s=>s.contacts>0),name+' missing tackle contact witness');
}
check(unified.some(s=>s.misses>0&&s.releasedAtContact.length>0),'unified missing observed miss and block-release witness');
check(unified.some(s=>s.assists>0),'no positive physical assist witness in fixed calls');
// The three parts of that witness, each alone. Staged on the live engine, so
// no lucky draw is needed: a blocked defender in reach may not tackle; the same
// defender, once released, must try; a defender who missed must wait out his
// recovery and then try again.
function staged(concept,seed,kind,side='right'){
  const call=buildViewerCall({concept,seed,side}),carrierId=concept==='jet_sweep'?'O.WR3':'O.RB';
  let pick=null,at=0,missT=null,done=0,release=null;
  const snap=startUnifiedSnap(call,{drive(){},before(W){
    const c=W.players.find(p=>p.id===carrierId);
    if(!c.hasBall||c.down||W.wraps.length)return;
    if(kind==='missed'&&!pick){
      const e=W.events.find(x=>x.type==='broken_tackle');if(!e)return;
      pick=W.players.find(p=>p.id===e.defender_id);missT=at=e.t;
    }else if(!pick){
      const link=W.engagements.find(e=>e.a.team==='O'&&e.b.info.group==='DL'&&!e.b.down&&W.t-e.t0>.1);
      if(!link||W.t<.8)return;
      pick=link.b;at=W.t;
      // In reach while still blocked first, and only then released.
      if(kind==='released')release=W.t+.1;
    }
    if(release!=null&&W.t>=release){release=null;at=W.t;while(pick.engaged)W.disengage(W.engagements.find(e=>e.b===pick));}
    if(W.t>at+.6||W.events.some(e=>e.type==='tackle_contact'&&e.defender_id===pick.id&&e.t>at+1e-8)){done++;return;}
    if(done)return;
    // Held in front of the runner: body to body while he is blocked, so both the
    // body contact and the arm reach rule are used, then in arm's reach.
    const dir=call.situation.offense_direction,gap=c.r+pick.r+(pick.engaged?-.03:.05);
    const dx=c.p.x+dir*gap-pick.p.x,dy=c.p.y-pick.p.y;pick.p.x+=dx;pick.p.y+=dy;
    if(kind!=='missed')for(const e of W.engagements)if(e.b===pick){e.a.p.x+=dx;e.a.p.y+=dy;}
    Object.assign(pick.v,c.v);
  }});
  while(snap.step());
  const record=snap.record(),next=pick&&record.events.find(e=>e.type==='tackle_contact'&&e.defender_id===pick.id&&e.t>at+1e-8);
  return {picked:!!pick&&release==null,at,after:next?next.t-at:null,events:record.events,id:pick?.id,missT};
}
const parts={};
for(const [concept,seed] of [['jet_sweep','30000'],['inside_zone','30004']]){
  const released=staged(concept,seed,'released');
  check(released.picked&&released.after!=null&&released.after<.1,concept+' released defender in reach did not try to tackle: '+released.after);
  const blocked=staged(concept,seed,'blocked');
  // Blocked men can shed in this time; before a release there is no contact.
  const freed=blocked.events.find(e=>e.type==='block_release'&&JSON.stringify(e).includes(blocked.id)&&e.t>=blocked.at)?.t;
  check(blocked.picked&&(blocked.after==null||freed!=null&&blocked.at+blocked.after>=freed-1e-8),concept+' blocked defender tackled through his block');
  parts[concept]={released_s:released.after,blocked_s:blocked.after};
}
// 30004 has no missed tackle on the combined engine, so the missed-defender stage uses 30020.
for(const [concept,seed] of [['jet_sweep','10000'],['inside_zone','30020']]){
  const missed=staged(concept,seed,'missed','left');
  check(missed.picked,concept+' '+seed+' no longer has a missed tackle to stage');if(!missed.picked)continue;
  check(missed.after!=null&&missed.after>=.24-1e-7&&missed.after<.5,concept+' missed defender retry after '+missed.after);
  (parts.missed??={})[concept]=missed.after;
}
// Disjoint control seed and opposite field directions. Do not grade yardage
// or force a tackle; defensive return touchdowns are valid scoring plays.
const controls=[];
for(const concept of ['power_o','jet_sweep'])for(const shell of ['man','zone'])for(const direction of [1,-1]){
  const options={concept,shell,direction,seed:'10001'},a=runViewerPlay(options).record,b=runViewerPlay(options).record;
  const label=JSON.stringify(options);
  check(a.status==='complete'&&a.diagnostics.reconciliation.ok,label+' control failed');
  check(JSON.stringify(a.result)===JSON.stringify(b.result)&&JSON.stringify(a.events)===JSON.stringify(b.events),label+' control replay changed');
  if(a.result?.is_touchdown){
    const goal=(a.result.possession_team==='O'?direction:-direction)===1?100:0;
    check(near(a.result.final_ball_spot.x_yards,goal,1e-6),label+' touchdown on incorrect goal plane');
    check(a.participants.tacklers.length===0,label+' credited completed tackle on touchdown');
  }
  controls.push({options,event:a.result?.event,turnover:a.result?.turnover,yards:a.result?.yards_gained});
}
console.log(JSON.stringify({summaries,controls,parts,failures},null,2));
if(failures.length)throw Error('run contact regressions: '+failures.length);
