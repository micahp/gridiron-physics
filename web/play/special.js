import { simulateAutonomousSpecialTeams, specialTeamsTicks } from '../../engine/autonomous/special-teams.js';

// The existing engine owns snap, kick flight, coverage, return, contact and rulings.
// The meter maps to effective kick execution ratings, not permanent player ratings.
export function specialCall(m, clubs, teams, type, power, seed) {
  const kind = type === 'xp' || type === 'fg' ? 'field_goal' : type === 'punt' ? 'punt' : 'kickoff';
  const a=clubs[teams[m.side]], b=clubs[teams[1-m.side]];
  const K='O.K', R='D.R', coverage=Array.from({length:10},(_,i)=>'O.C'+i),
    blockers=Array.from({length:10},(_,i)=>'D.B'+i);
  const profiles={};
  const p=Math.max(0,Math.min(1,Number.isFinite(power)?power:0));
  for(const id of [K,...coverage,R,...blockers]){
    const kicking=id.startsWith('O.'), club=kicking?a:b, specialist=id===K;
    profiles[id]={ratings:{SPD:club[5],ACC:75,AGI:75,STR:club[7],AWR:70,PUR:75,TAK:club[8],
      BSH:club[8],RBK:club[7],IBL:club[7],CTH:78,CAR:78,BCV:75,ELU:75,TRK:65,PRC:70,
      KPW:specialist?Math.max(1,Math.round(99*(.25+.75*p))):70,
      KAC:specialist?Math.max(1,Math.round(85*(.35+.65*p))):70},physics:{}};
  }
  return {schema_version:'gridiron.autonomous-special-teams.v1',kind,seed,
    kicking_team:a[2],receiving_team:b[2],yardline_100:100-m.x,ball_lateral_yards:26.67,
    legal_placement_version:'exact-legal-placement-v1',
    lineups:{kicking:{[kind==='punt'?'punter':'kicker']:K,coverage},receiving:{returner:R,blockers}},
    player_profiles:profiles};
}

export function simulateKick(m, clubs, teams, type, power, seed) {
  const call=specialCall(m,clubs,teams,type,power,seed);
  return packKick(m,type,call,simulateAutonomousSpecialTeams(call));
}

const mirror=(m,n,frame)=>{
  const f=Float32Array.from(frame);
  if(m.dir<0){
    for(let i=0;i<n;i++){f[6*i]=100-f[6*i];f[6*i+1]=53.333333-f[6*i+1];f[6*i+2]+=Math.PI;}
    const i=n*6;f[i]=100-f[i];f[i+1]=53.333333-f[i+1];
  }
  return f;
};

const kickInfo=roster=>roster.map((p,i)=>({id:p.id,name:p.id,jersey:String(i+1),pos:p.id.split('.')[1],team:p.team}));

function packKick(m,type,call,out){
  const t=out.trajectory;
  if(!t?.frames?.length) throw Error(out.failure?.reason??'Special teams produced no frames');
  const roster=t.roster.map(p=>({...p,team:p.team==='K'?'O':'D'}));
  const info=kickInfo(roster);
  const frames=t.frames.map(frame=>mirror(m,roster.length,frame));
  const r=out.result, failure=out.status==='complete'?null:(out.failure??{reason:'special_teams_failed'});
  const terminal=out.status==='complete'?{
    reason:r.scoring==='touchdown'||r.scoring==='safety'?r.scoring:
      r.result==='made'?(type==='xp'?'extra_point':'field_goal'):
      r.result==='missed'?'miss':call.kind==='punt'?'punt':r.result,
    time:r.elapsed_seconds,
    spot:{x:frames.at(-1)[132],y:frames.at(-1)[133]}
  }:null;
  return {executorId:out.schema_version,roster,info,frames,hz:t.hz,terminal,failure,carrier_id:out.carrier_id,events:out.events??[],
    special:{kind:call.kind,status:out.status,result:r,failure},diagnostics:out.diagnostics};
}

// A kickoff or punt the human receives, stepped live by the same executor.
// The stick only replaces the desired velocity of the receiving team's ball
// player (the returner until someone catches it, then the carrier). Catching,
// muffs, blocks, tackles, fair-catch rulings and the spot stay with the engine.
// camDir is the camera's look direction relative to m.dir: -1 when the view
// is turned around to face the return.
export function liveKick(m, clubs, teams, type, power, seed, camDir=-1) {
  const call=specialCall(m,clubs,teams,type,power,seed);
  const control={x:0,y:0,sprint:false,fairCatch:false,steered:null,
    drive(p,W,carrier,returner){
      const own=carrier?carrier.team==='R'?carrier:null:returner;
      if(p!==own||p.down)return false;
      const n=Math.hypot(this.x,this.y);
      if(n<.07)return false;
      const speed=p.vmax*(this.sprint||n>.88?1:.81)/Math.max(1,n);
      // Engine space always kicks toward +x; the view mirrors with m.dir, so
      // only the camera turn changes the mapping.
      p.dv={x:camDir*this.y*speed,y:camDir*this.x*speed};
      p.face=Math.atan2(p.dv.y,p.dv.x);this.steered=p.id;
      return true;
    }};
  const ticks=specialTeamsTicks(call,control);
  let cursor=ticks.next(),packed=null,n=0;
  const finish=()=>packed??=packKick(m,type,call,cursor.value);
  if(cursor.done)finish();
  const session={control,
    get done(){return cursor.done;},
    get world(){return cursor.done?null:cursor.value.world;},
    // Kickoff clock starts on the receiving team's first legal touch.
    get clockStart(){return cursor.done?finish().special.result?.clock_started_at??null:cursor.value.clockStartedAt;},
    get time(){return cursor.done?finish().terminal?.time??0:cursor.value.time;},
    get roster(){return cursor.done?finish().roster:cursor.value.world.players.map(p=>({id:p.id,team:p.team==='K'?'O':'D'}));},
    step(){if(cursor.done)return false;cursor=ticks.next();if(cursor.done)finish();return !cursor.done;},
    // Frames recorded since index `from`, in view coordinates.
    frames(from){
      if(cursor.done)return finish().frames.slice(from);
      const raw=cursor.value.frames;n=n||cursor.value.world.players.length;
      return raw.slice(from).map(f=>mirror(m,n,f));
    },
    // The engine's rulings so far (the view pairs a return tackle from them).
    events(){return cursor.done?finish().events:cursor.value.world.events;},
    result(){return cursor.done?finish():null;}};
  return session;
}

// The kick unit as it lines up, before anyone moves: the engine's own first
// frame of this kick, in view coordinates. play.html shows it while a kickoff
// is being called, so the field never shows the last play's formation.
export function kickLineup(m, clubs, teams, type) {
  const session=liveKick(m,clubs,teams,type,1,0);
  while(!session.frames(0).length&&session.step());
  const frame=session.frames(0)[0];
  if(!frame) throw Error('Special teams produced no lineup');
  const roster=session.roster;
  return {roster,info:kickInfo(roster),frame,hz:30};
}
