// play.html exhibition state (the consumer game, not Saturday/PR #37).
// The live engine owns play outcomes; settle() refuses any result that a
// shared executor did not produce. This module owns only the rules state:
// coin toss, periods, game and play clocks, downs, scoring, tries, kicks,
// timeouts, the two-minute warning and overtime (NFL regular-season baseline
// with the spec's mobile deviations: short quarters, no replay, no penalties
// beyond delay of game yet, ties allowed after overtime).
import { requireSharedExecutor } from './executors.js';
import { CPU_RANGE, kickDistance } from './cpu.js';
import { enforcementFor } from '../../engine/officiating.js';

const TWO_MINUTES = 120, LATE_SECOND_HALF = 300;
export const CPU_TEAM = 1; // play.html: team 0 is the player, team 1 the CPU

function direction(m) { return (m.side ? -1 : 1) * ([1,4,5].includes(m.q) ? 1 : -1); }

// Overtime is one regular-season period: 10:00 against 15:00 quarters,
// so two thirds of the chosen quarter length.
function overtimeLength(length) { return Math.max(1, Math.round(length * 2 / 3)); }

function series(m, side, x) {
  if (!Number.isFinite(x)) throw Error('Missing legal restart spot');
  m.side=side; m.x=Math.max(.01,Math.min(99.99,x)); m.line=Math.min(100,m.x+10); m.down=1; m.dir=direction(m);
}

function setKick(m, kind, team) {
  series(m, team, kind==='xp'?85:kind==='safety_kick'?20:35);
  m.pending=kind; m.clockRunning=false; m.playClock=kind==='xp'?25:null; m.tryPenalty=0; m.tryFrom=null;
}

function match(length=45, openingKick=false, toss={winner:0,choice:'receive'}) {
  const m={length,clock:length,q:1,side:0,x:25,line:35,down:1,score:[0,0],
    stats:[0,1].map(()=>({snaps:0,yards:0,takeaways:0,firsts:0,sacks:0})),dir:1,pending:null,break:'',clockRunning:false,playClock:25,timeouts:[3,3],
    // Opening and second-half receivers: whoever receives first, kicks in Q3.
    receivers:{1:0,3:1},toss:null,tossPending:false,warned:{},ot:null,scoring:[],cpu:CPU_TEAM};
  // 'toss' leaves the opening toss to the player; true settles it now.
  if(openingKick==='toss'){m.tossPending=true;m.playClock=null;}
  else if(openingKick) resolveToss(m,toss.winner,toss.choice);
  return m;
}

// The opening toss is taken before kickoff and the overtime toss when the
// overtime period begins. choice is 'receive' or 'kick' (defer).
function resolveToss(m, winner, choice) {
  if(![0,1].includes(winner)||!['receive','kick'].includes(choice)) throw Error('Invalid coin toss');
  const receiver=choice==='receive'?winner:1-winner;
  m.toss={q:m.q,winner,choice,receiver};m.tossPending=false;
  if(m.q===5) m.ot={first:null,second:null,stage:'first'};
  else m.receivers={1:receiver,3:1-receiver};
  m.break='';setKick(m,'kickoff',1-receiver);
}

function final(m) { m.break='Final';m.pending=null;m.playClock=null;m.clockRunning=false; }

function period(m) {
  if(m.break==='Final' || m.clock>0 || m.untimedDown || m.pending==='xp' || m.pending==='two') return;
  m.clockRunning=false;
  if(m.q===5 || (m.q===4 && m.score[0]!==m.score[1])){ final(m); return; }
  m.q++;m.clock=m.q===5?overtimeLength(m.length):m.length;
  m.break=m.q===3?'Halftime':m.q===5?'Overtime':'Quarter '+m.q;
  if(m.q===3){m.timeouts=[3,3];setKick(m,'kickoff',1-m.receivers[3]);}
  else if(m.q===5){m.timeouts=[2,2];m.pending=null;m.playClock=null;m.tossPending=true;}
  else m.playClock=m.pending?(m.pending==='xp'?25:null):25;
  m.dir=direction(m);
}

// Late-game timing windows: the last two minutes of the first half, the last
// five of the second half, and overtime. Out of bounds stops the clock there.
function lateWindow(m) {
  return (m.q===2&&m.clock<=TWO_MINUTES)||(m.q>=4&&m.clock<=LATE_SECOND_HALF);
}

function warningDue(m, before) {
  return [2,4,5].includes(m.q)&&!m.warned[m.q]&&before>TWO_MINUTES&&m.clock<=TWO_MINUTES&&m.clock>0;
}
function warn(m) {
  m.warned[m.q]=true;m.clockRunning=false;
  if(!m.pending)m.playClock=25;
  if(!m.break)m.break='Two-minute warning';
}

// CPU clock management (REQ-RULE-005). It spends only the CPU's own
// timeouts and never reads the player's call.
function fgTimeoutArmed(m) {
  const t=m.cpu; if(t==null) return false;
  const diff=m.score[t]-m.score[1-t];
  return m.clockRunning&&!m.break&&!m.pending&&m.timeouts[t]>0&&[2,4,5].includes(m.q)
    &&m.side===t&&kickDistance(m)<=CPU_RANGE&&(m.q===2||(diff<=0&&diff>=-3));
}
function cpuTimeout(m) {
  const t=m.cpu;
  if(t==null||m.break||m.pending||m.tossPending||!m.clockRunning||!m.timeouts[t]||![2,4,5].includes(m.q)||m.clock<=0) return false;
  const trailing=m.score[t]<m.score[1-t];
  const lastKick=fgTimeoutArmed(m)&&m.clock<=5;
  if(!lastKick&&!(trailing&&m.clock<110)) return false;
  return timeout(m,t);
}

// Only dead-ball time is advanced here. Live time comes from the engine.
function tickBetween(m,dt) {
  if(!Number.isFinite(dt)||dt<0)throw Error('Invalid clock delta');
  if(m.break||m.tossPending)return null;
  const untilPeriod=m.clockRunning?m.clock:Infinity;
  const untilDelay=m.playClock??Infinity;
  const untilWarning=m.clockRunning&&[2,4,5].includes(m.q)&&!m.warned[m.q]&&m.clock>TWO_MINUTES?m.clock-TWO_MINUTES:Infinity;
  const untilKick=fgTimeoutArmed(m)&&m.clock>5?m.clock-5:Infinity;
  const step=Math.min(dt,untilPeriod,untilDelay,untilWarning,untilKick);
  const before=m.clock;
  if(m.clockRunning)m.clock=Math.max(0,m.clock-step);
  if(m.playClock!==null)m.playClock=Math.max(0,m.playClock-step);
  if(m.clockRunning&&m.clock<=0){period(m);return 'period';}
  if(m.clockRunning&&warningDue(m,before)){warn(m);return 'warning';}
  if(step===untilKick&&cpuTimeout(m))return 'cpu_timeout';
  if(m.playClock===0){
    // Offensive delay of game, half the distance inside the own 10.
    m.x-=Math.min(5,m.x/2);
    m.clockRunning=false;m.playClock=25;
    // A try penalty survives a later switch of try type (Rule 11): remember
    // it so chooseTry re-enforces the yardage from the new try spot.
    if(m.pending==='xp'||m.pending==='two')m.tryPenalty=(m.tryPenalty??0)+5;
    return 'delay';
  }
  return null;
}
function timeout(m,team) {
  if(m.break||m.pending||m.tossPending||!m.timeouts[team])return false;
  m.timeouts[team]--;m.clockRunning=false;m.playClock=25;return true;
}
function kickRunoff(result) {
  if(!Number.isFinite(result.clock_runoff_seconds))throw Error('Missing special-teams clock');
  return Math.max(0,result.live_elapsed_seconds??result.elapsed_seconds??result.clock_runoff_seconds);
}
function liveClock(m,elapsed,kind=null,timing=null) {
  if(kind==='xp'||m.pending==='two')return m.clock;
  if(kind&& !timing)return m.clock;
  const runoff=kind?Math.min(timing.runoff,Math.max(0,elapsed-(timing.start??0))):elapsed;
  return Math.max(0,m.clock-runoff);
}

// Every point is logged with the engine ruling that earned it.
function award(m,team,points,cause) {
  m.score[team]+=points;
  const entry={q:m.q,clock:Math.ceil(m.clock),team,points,cause};
  m.scoring.push(entry);return entry;
}
function score(m,team,points,cause) {
  const scored=award(m,team,points,cause);
  if(points===6) setKick(m,'xp',team);
  else if(points===2) setKick(m,'safety_kick',1-team);
  else setKick(m,'kickoff',team);
  return scored;
}

// The try after a touchdown: a kick (one point) or a scrimmage play from the
// two (two points). Both are untimed. A penalty enforced on the try keeps its
// yardage when the offense changes the try type (Rule 11).
//
// Switching try type after an enforced DPI (Rule 11-3-3, approved ruling 11.13):
// the kick is spotted half the distance from the alternate try spot. The
// alternate try spot is the opponent's 15 (progress 85), so the kick goes to the
// opponent's 7.5 (progress 92.5). A two-point replay stays at the enforced spot.
function chooseTry(m,kind) {
  if(m.pending!=='xp'&&m.pending!=='two') throw Error('No try pending');
  const penalty=Math.min(15,Math.max(0,m.tryPenalty??0));
  const enforcedDpi=m.tryFrom!=null;
  const from=m.tryFrom??98;
  const kickSpot=enforcedDpi?(85+100)/2:85;
  if(kind==='two'){m.pending='two';m.x=from-penalty;m.line=100;}
  else if(kind==='kick'){m.pending='xp';m.x=kickSpot-penalty;m.line=95;}
  else throw Error('Unknown try '+kind);
  m.down=1;m.playClock=25;m.dir=direction(m);
}
// CPU chart, fourth quarter and overtime: margins after the touchdown, before
// the try, where two points change what the next score has to be.
function cpuTry(m) {
  const t=m.side,diff=m.score[t]-m.score[1-t];
  return m.q>=4&&[-2,-5,-9,-10,-12,1,4,5,12].includes(diff)?'two':'kick';
}

function nextPossessor(m) { return m.pending==='kickoff'||m.pending==='safety_kick'?1-m.side:m.side; }

// Regular-season overtime: both teams get a possession unless the defense
// scores on the first one; after that the next score wins. A tie stands when
// the period ends. A score that ends the game ends it at once, with no try.
function overtime(m,scored) {
  const ot=m.ot;
  if(m.q!==5||!ot||m.break==='Final') return;
  const lead=m.score[0]===m.score[1]?null:m.score[0]>m.score[1]?0:1;
  const tryPending=m.pending==='xp'||m.pending==='two';
  if(ot.stage==='sudden'){if(scored)final(m);return;}
  if(ot.stage==='first'){
    if(scored&&scored.team!==ot.first){final(m);return;}
    if(!tryPending&&nextPossessor(m)!==ot.first){ot.stage='second';ot.second=1-ot.first;}
    return;
  }
  const s=ot.second;
  if(scored&&(lead===s||scored.team!==s)){final(m);return;}
  if(tryPending) return;
  if(nextPossessor(m)!==s){if(lead!==null)final(m);else ot.stage='sudden';}
}

function advance(m,side,spot) {
  if(spot>=m.line){m.stats[side].firsts++;series(m,side,spot);return ' · First down';}
  if(m.down===4){series(m,1-side,100-spot);return ' · On downs';}
  m.x=spot;m.down++;return '';
}

function settleSpecial(m,s) {
  if(s.status!=='complete' || !s.result) return 'Special teams stopped · retry kick';
  const r=s.result, a=m.side,b=1-a, kind=s.kind, pending=m.pending;
  if(pending==='two'||(pending==='xp'&&kind!=='field_goal') || (['kickoff','safety_kick'].includes(pending)&&kind!=='kickoff') || (!pending&&kind==='kickoff')) throw Error('Special teams phase mismatch');
  if(m.q===5&&m.ot&&m.ot.first===null) m.ot.first=['kickoff','safety_kick'].includes(pending)?b:a;
  m.untimedDown=false;
  m.break='';m.pending=null;
  const team=r.scoring_team==='receiving_team'?b:a;
  let label=r.result.replaceAll('_',' '),scored=null;
  if(pending==='xp'){
    if(r.result==='made'){scored=award(m,a,1,'extra_point');label='Extra point good';}
    else if(r.scoring==='touchdown'&&team===b){scored=award(m,b,2,'defensive_two_point_return');label='Defensive two-point return';}
    else label='Extra point no good';
    setKick(m,'kickoff',a);overtime(m,scored);period(m);return label;
  }
  const before=m.clock;
  m.clock=Math.max(0,m.clock-kickRunoff(r));
  if(kind!=='kickoff') m.stats[a].snaps++;
  if(r.scoring==='touchdown'){scored=score(m,team,6,kind+'_return_touchdown');label='Return touchdown';}
  else if(r.scoring==='safety'){scored=score(m,team,2,'safety');label='Safety';}
  else if(kind==='field_goal'&&r.result==='made'){scored=score(m,a,3,'field_goal');label='Field goal good';}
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
  if(warningDue(m,before))warn(m);
  overtime(m,scored);period(m);return label;
}

function settleTwo(m,r) {
  const a=m.side,t=r.terminal,ret=r.possession_team==='D';
  // Shared officiating: accepted pass interference on a try negates whatever
  // the try produced, including a defensive two-point return or a safety, and
  // replays the attempt from the enforced spot. A good try stands (declined).
  const enforcement=enforcementFor({fouls:r.fouls,events:r.events,terminal:t,
    possession_team:r.possession_team,dir:m.dir,previous:m.x,down:m.down,line:m.line});
  let label='Two-point try no good',scored=null;
  m.break='';m.stats[a].snaps++;
  if(enforcement){
    m.pending='two';m.tryFrom=enforcement.spot;m.tryPenalty=0;
    m.x=enforcement.spot;m.line=100;m.down=1;m.playClock=25;m.dir=direction(m);
    return enforcement.label+' · Replay the try';
  }
  if(!ret&&t.reason==='touchdown'){scored=award(m,a,2,'two_point_conversion');label='Two-point conversion good';}
  else if(ret&&t.reason==='touchdown'){scored=award(m,1-a,2,'defensive_two_point_return');label='Defensive two-point return';}
  else if(ret&&t.reason==='safety'){
    // A one-point safety (Rule 11-3-3): the defense takes the ball on the
    // try and is downed in its own end zone; the scoring team gets one point.
    scored=award(m,a,1,'one_point_safety');label='One-point safety';
  }
  setKick(m,'kickoff',a);overtime(m,scored);period(m);return label;
}

// A result settles whole or not at all: a throw anywhere restores the match
// as it stood, so a malformed result never leaves half a down awarded.
function settle(m,r) {
  const before=structuredClone(m);
  try{return settleScrimmage(m,r);}
  catch(error){for(const k of Object.keys(m))delete m[k];Object.assign(m,before);throw error;}
}

function settleScrimmage(m,r) {
  requireSharedExecutor(r);
  if(r.special) return settleSpecial(m,r.special);
  const t=r.terminal;
  if(!t||r.failure||['simulation_failure','live_play_no_progress'].includes(t.reason)) return 'Engine stopped · repeat down';
  if(m.pending==='two') return settleTwo(m,r);
  if(m.pending) throw Error('Scrimmage cannot settle during a pending kick');
  if(m.q===5&&m.ot&&m.ot.first===null) m.ot.first=m.side;
  const a=m.side,b=1-a,ret=r.possession_team==='D',owner=ret?b:a;
  // Shared officiating: the accepted-foul enforcement replaces the ordinary
  // dead-ball result. Declined or absent fouls settle the ordinary way.
  const enforcement=enforcementFor({fouls:r.fouls,events:r.events,terminal:t,
    possession_team:r.possession_team,dir:m.dir,previous:m.x,down:m.down,line:m.line});
  let label=t.reason.replaceAll('_',' '),spot=m.dir===1?t.spot.x:100-t.spot.x,scored=null;
  m.break='';m.stats[a].snaps++;
  // An accepted penalty nullifies the play: a turnover, sack or yardage it
  // produced is not recorded.
  if(ret&&!enforcement)m.stats[b].takeaways++;
  if(t.reason==='sack'&&!enforcement)m.stats[b].sacks++;
  if(t.reason==='incomplete')spot=m.x;
  if(enforcement)label=enforcement.label;
  else if(!ret){
    const gain=Math.min(100,Math.max(0,spot))-m.x;m.stats[a].yards+=gain;
    if(t.reason!=='incomplete')label+='  '+(gain>=0?'+':'')+gain.toFixed(1)+' yd';
  }else label='Turnover · '+label;
  if(!Number.isFinite(t.time)||t.time<0)throw Error('Missing live play duration');
  // The clock runs before scoring so a score is logged at the time it happened.
  const before=m.clock;
  // Rule 4-8-2 Article 2: an accepted live-ball defensive foul on a down during
  // which time in any period expires, or on an untimed down, earns another
  // untimed down. The offense's election is taken automatically by policy (see
  // docs/research/OFFICIATING-ENFORCEMENT-POLICY-2026-12-19.md).
  m.untimedDown=false;
  m.clock=Math.max(0,m.clock-t.time);
  if(enforcement&&m.clock===0) m.untimedDown=true;
  // Precedence: an accepted foul supersedes every dead-ball outcome, including
  // a defensive touchdown, a safety and a touchback.
  if(enforcement){
    // Accepted pass interference (Rule 8-5): first down at the enforced spot.
    m.stats[a].firsts++;series(m,a,enforcement.spot);label+=' · First down';
  }
  else if(t.reason==='touchdown')scored=score(m,owner,6,ret?'defensive_touchdown':'touchdown');
  else if(t.reason==='safety')scored=score(m,1-owner,2,'safety');
  else if(t.reason==='touchback')series(m,b,20);
  else if(ret)series(m,b,100-spot);
  else label+=advance(m,a,Math.max(.01,Math.min(99.99,spot)));
  const inBounds=['tackle','sack','down','slide','kneel'].includes(t.reason)||(t.reason==='out_of_bounds'&&!lateWindow(m));
  // An accepted penalty stops the clock.
  m.clockRunning=!m.pending&&m.side===a&&!ret&&inBounds&&!enforcement;
  // Rule 4-6: the play clock after an incompletion is 40 even though the game
  // clock stays stopped — a stopped clock is not an administrative stoppage.
  // An accepted penalty is administrative: 25.
  m.playClock=m.pending?(m.pending==='xp'?25:null)
    :enforcement?25:m.clockRunning||t.reason==='incomplete'?40:25;
  if(warningDue(m,before))warn(m);
  overtime(m,scored);period(m);return label;
}

export { match, settle, tickBetween, timeout, liveClock, kickRunoff, resolveToss, chooseTry, cpuTry, cpuTimeout, lateWindow, overtimeLength, nextPossessor };
