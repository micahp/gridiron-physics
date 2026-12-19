// Gridiron Saturday exhibition state. The live engine owns play outcomes.
import { enforcementFor } from '../../engine/officiating.js';

function direction(m) { return (m.side ? -1 : 1) * ([1,4,5].includes(m.q) ? 1 : -1); }

function series(m, side, x) {
  if (!Number.isFinite(x)) throw Error('Missing legal restart spot');
  m.side=side; m.x=Math.max(.01,Math.min(99.99,x)); m.line=Math.min(100,m.x+10); m.down=1; m.dir=direction(m);
}

function setKick(m, kind, team) {
  series(m, team, kind==='xp'?85:kind==='safety_kick'?20:35);
  m.pending=kind; m.clockRunning=false; m.playClock=kind==='xp'?25:null;
}

// A full game is four quarters from the opening kickoff. Quick play is one
// quarter that starts with the user's first down at their 25. Both go to
// overtime when tied at the end of regulation.
function match(length=45, openingKick=false, quarters=4) {
  if(![1,4].includes(quarters))throw Error('Unsupported game length');
  const m={length,clock:length,q:1,last:quarters,side:0,x:25,line:35,down:1,score:[0,0],
    stats:[0,1].map(()=>({snaps:0,yards:0,takeaways:0,firsts:0,sacks:0})),dir:1,pending:null,break:'',clockRunning:false,playClock:25,timeouts:[3,3]};
  if(openingKick) setKick(m,'kickoff',1);
  return m;
}

function period(m) {
  if(m.clock>0 || m.untimedDown || m.pending==='xp') return;
  m.clockRunning=false;
  const last=m.last??4,overtime=last+1;
  if(m.q===overtime || (m.q===last && m.score[0]!==m.score[1])){
    m.break='Final';m.pending=null;m.playClock=null;return;
  }
  m.q++;m.clock=m.length;
  const half=last===4&&m.q===3;
  m.break=half?'Halftime':m.q===overtime?'Overtime':'Quarter '+m.q;
  if(half){m.timeouts=[3,3];setKick(m,'kickoff',0);}
  else if(m.q===overtime){m.timeouts=[2,2];setKick(m,'kickoff',1);}
  else m.playClock=m.pending?(m.pending==='xp'?25:null):25;
  m.dir=direction(m);
}

// Only dead-ball time is advanced here. Live time comes from the engine.
function tickBetween(m,dt) {
  if(!Number.isFinite(dt)||dt<0)throw Error('Invalid clock delta');
  if(m.break)return null;
  const untilPeriod=m.clockRunning?m.clock:Infinity;
  const untilDelay=m.playClock??Infinity;
  const step=Math.min(dt,untilPeriod,untilDelay);
  if(m.clockRunning)m.clock=Math.max(0,m.clock-step);
  if(m.playClock!==null)m.playClock=Math.max(0,m.playClock-step);
  if(m.clockRunning&&m.clock<=0){period(m);return 'period';}
  if(m.playClock===0){
    // Offensive delay of game, half the distance inside the own 10.
    m.x-=Math.min(5,m.x/2);
    m.clockRunning=false;m.playClock=25;
    return 'delay';
  }
  return null;
}
function timeout(m,team) {
  if(m.break||m.pending||!m.timeouts[team])return false;
  m.timeouts[team]--;m.clockRunning=false;m.playClock=25;return true;
}
function kickRunoff(result) {
  if(!Number.isFinite(result.clock_runoff_seconds))throw Error('Missing special-teams clock');
  return Math.max(0,result.live_elapsed_seconds??result.elapsed_seconds??result.clock_runoff_seconds);
}
function liveClock(m,elapsed,kind=null,timing=null) {
  if(kind==='xp')return m.clock;
  if(kind&& !timing)return m.clock;
  const runoff=kind?Math.min(timing.runoff,Math.max(0,elapsed-(timing.start??0))):elapsed;
  return Math.max(0,m.clock-runoff);
}
function score(m,team,points) {
  m.score[team]+=points;
  if(points===6) setKick(m,'xp',team);
  else if(points===2) setKick(m,'safety_kick',1-team);
  else setKick(m,'kickoff',team);
}

function advance(m,side,spot) {
  if(spot>=m.line){m.stats[side].firsts++;series(m,side,spot);return ' · First down';}
  if(m.down===4){series(m,1-side,100-spot);return ' · On downs';}
  m.x=spot;m.down++;return '';
}

function settleSpecial(m,s) {
  if(s.status!=='complete' || !s.result) return 'Special teams stopped · retry kick';
  const r=s.result, a=m.side,b=1-a, kind=s.kind, pending=m.pending;
  if((pending==='xp'&&kind!=='field_goal') || (['kickoff','safety_kick'].includes(pending)&&kind!=='kickoff') || (!pending&&kind==='kickoff')) throw Error('Special teams phase mismatch');
  m.break='';m.pending=null;
  const team=r.scoring_team==='receiving_team'?b:a;
  let label=r.result.replaceAll('_',' ');
  if(pending==='xp'){
    if(r.result==='made'){m.score[a]++;label='Extra point good';}
    else if(r.scoring==='touchdown'&&team===b){m.score[b]+=2;label='Defensive two-point return';}
    else label='Extra point no good';
    setKick(m,'kickoff',a);period(m);return label;
  }
  m.clock=Math.max(0,m.clock-kickRunoff(r));
  if(kind!=='kickoff') m.stats[a].snaps++;
  if(r.scoring==='touchdown'){score(m,team,6);label='Return touchdown';}
  else if(r.scoring==='safety'){score(m,team,2);label='Safety';}
  else if(kind==='field_goal'&&r.result==='made'){score(m,a,3);label='Field goal good';}
  else if(kind==='field_goal'&&r.result==='missed'){series(m,b,Math.max(20,107-m.x));label='Field goal missed';}
  else if(r.result==='touchback'||r.touchback){series(m,b,r.receiving_restart_yardline_100??(kind==='punt'?20:r.dead_ball_yardline_100));}
  else if(kind==='kickoff'&&(r.result==='short_of_landing_zone'||r.kickoff_oob_cause==='kicking_team_out_of_bounds')){
    // Simplified exhibition enforcement for a short or illegal free kick.
    series(m,b,Math.max(40,75-m.x));
  } else {
    const x=r.dead_ball_at?.x??(100-r.dead_ball_yardline_100);
    if(r.possession_after==='kicking_team'){
      if(kind==='field_goal'&&r.result==='blocked'&&!r.receiving_team_touched_beyond_line){
        label+=advance(m,a,Math.max(.01,Math.min(99.99,x)));
      }else series(m,a,x);
    }else series(m,b,100-x);
  }
  m.clockRunning=false;m.playClock=m.pending?(m.pending==='xp'?25:null):25;
  period(m);return label;
}

// A result settles whole or not at all: a throw anywhere restores the match
// as it stood, so a malformed result never leaves half a score awarded.
function settle(m,r) {
  const before=structuredClone(m);
  try{return settleScrimmage(m,r);}
  catch(error){for(const k of Object.keys(m))delete m[k];Object.assign(m,before);throw error;}
}

function settleScrimmage(m,r) {
  if(r.special) return settleSpecial(m,r.special);
  const t=r.terminal;
  if(!t||r.failure||['simulation_failure','live_play_no_progress'].includes(t.reason)) return 'Engine stopped · repeat down';
  if(m.pending) throw Error('Scrimmage cannot settle during a pending kick');
  const a=m.side,b=1-a,ret=r.possession_team==='D',owner=ret?b:a;
  // Shared officiating: the accepted-foul enforcement replaces the ordinary
  // dead-ball result. Declined or absent fouls settle the ordinary way.
  const enforcement=enforcementFor({fouls:r.fouls,events:r.events,terminal:t,
    possession_team:r.possession_team,dir:m.dir,previous:m.x,down:m.down,line:m.line});
  let label=t.reason.replaceAll('_',' '),spot=m.dir===1?t.spot.x:100-t.spot.x;
  m.break='';m.stats[a].snaps++;
  // An accepted penalty nullifies the play: no takeaway, sack or yardage.
  if(ret&&!enforcement)m.stats[b].takeaways++;
  if(t.reason==='sack'&&!enforcement)m.stats[b].sacks++;
  if(t.reason==='incomplete')spot=m.x;
  if(enforcement)label=enforcement.label;
  else if(!ret){
    const gain=Math.min(100,Math.max(0,spot))-m.x;m.stats[a].yards+=gain;
    if(t.reason!=='incomplete')label+='  '+(gain>=0?'+':'')+gain.toFixed(1)+' yd';
  }else label='Turnover · '+label;
  // Precedence: an accepted foul supersedes every dead-ball outcome, including
  // a defensive touchdown, a safety and a touchback.
  if(enforcement){
    // Accepted pass interference (Rule 8-5): first down at the enforced spot.
    m.stats[a].firsts++;series(m,a,enforcement.spot);label+=' · First down';
  }
  else if(t.reason==='touchdown')score(m,owner,6);
  else if(t.reason==='safety')score(m,1-owner,2);
  else if(t.reason==='touchback')series(m,b,20);
  else if(ret)series(m,b,100-spot);
  else label+=advance(m,a,Math.max(.01,Math.min(99.99,spot)));
  if(!Number.isFinite(t.time)||t.time<0)throw Error('Missing live play duration');
  // Rule 4-8-2: untimed down after an accepted foul expires the final period's
  // clock (see web/play/rules.js). The untimed down itself earns no extension.
  const before=m.clock;
  const untimedDown=m.untimedDown===true;
  m.untimedDown=false;
  m.clock=Math.max(0,m.clock-t.time);
  if(enforcement&&!untimedDown&&before>0&&m.clock===0&&m.q===(m.last??4)&&!m.pending) m.untimedDown=true;
  m.clockRunning=!m.pending&&m.side===a&&!ret&&!enforcement&&['tackle','sack','down','slide','kneel'].includes(t.reason);
  // Rule 4-6: the play clock after an incompletion is 40 even though the game
  // clock stays stopped. An accepted penalty is administrative: 25.
  m.playClock=m.pending?(m.pending==='xp'?25:null)
    :enforcement?25:m.clockRunning||t.reason==='incomplete'?40:25;
  period(m);return label;
}

// Overtime is reported as quarter 5 to the engine whatever the game length.
const overtime=m=>m.q>(m.last??4);
const engineQuarter=m=>overtime(m)?5:m.q;

export { match, settle, tickBetween, timeout, liveClock, kickRunoff, overtime, engineQuarter };
