import {match,settle,tickBetween,timeout,liveClock} from '../web/play/rules.js';
import {scrimmage} from '../web/play/football.js';
const RUN='gridiron.autonomous-inside-zone.v1',ST='gridiron.autonomous-special-teams.v1';
function checkRules() {
  let count=0;
  function eq(a,b,msg){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg+": "+JSON.stringify(a)+" != "+JSON.stringify(b));count++;}
  const sr=(kind,result,more={})=>({executorId:ST,special:{kind,status:'complete',result:{result,clock_runoff_seconds:0,...more}}});
  const snap=(reason,spot,team='O',time=2)=>({executorId:RUN,terminal:{reason,spot:{x:spot},time},possession_team:team});
  let m=match(45,true);
  eq([m.side,m.x,m.pending,m.dir],[1,35,'kickoff',-1],"opening kickoff");
  settle(m,sr('kickoff','return',{possession_after:'receiving_team',dead_ball_at:{x:72.5},clock_runoff_seconds:3}));
  eq([m.side,m.x,m.pending,m.clock],[0,27.5,null,42],"kick return spot");
  settle(m,snap('touchdown',100));
  eq([m.score,m.side,m.pending,m.x],[[6,0],0,'xp',85],"touchdown");
  settle(m,sr('field_goal','missed'));
  eq([m.score,m.pending,m.x],[[6,0],'kickoff',35],"missed extra point");
  settle(m,sr('kickoff','touchback',{receiving_restart_yardline_100:35}));
  eq([m.side,m.x,m.pending],[1,35,null],"post-score kickoff");
  m=match(15);m.q=4;m.dir=1;m.clock=1;settle(m,snap('touchdown',100));
  eq([m.q,m.clock,m.break,m.pending],[4,0,'','xp'],"untimed try");
  settle(m,sr('field_goal','made'));
  eq([m.score,m.break,m.pending],[[7,0],'Final',null],"final after extra point");
  m=match(15);m.q=2;m.dir=-1;m.clock=1;settle(m,snap('touchdown',0));settle(m,sr('field_goal','made'));
  eq([m.score,m.q,m.break,m.pending,m.side,m.x],[[7,0],3,'Halftime','kickoff',0,35],"halftime after try");
  m=match();settle(m,snap('safety',0));
  eq([m.score,m.side,m.pending,m.x],[[0,2],0,'safety_kick',20],"safety free kick");
  settle(m,sr('kickoff','return',{possession_after:'receiving_team',dead_ball_at:{x:68.1}}));
  eq([m.side,Math.round(m.x*10),m.pending],[1,319,null],"safety kick return");
  m=match();m.down=4;settle(m,sr('field_goal','blocked',{possession_after:'kicking_team',dead_ball_at:{x:22}}));
  eq([m.side,m.x,m.down],[1,78,1],"blocked kick turnover on downs");
  m=match();m.x=50;m.line=60;settle(m,sr('field_goal','made',{scoring:'field_goal'}));
  eq([m.score,m.side,m.pending],[[3,0],0,'kickoff'],"field goal kickoff");
  m=match();settle(m,snap('tackle',56,'D'));
  eq([m.side,m.x,m.down],[1,44,1],"turnover spot");
  m=match();settle(m,snap('tackle',36));
  eq([m.side,m.x,m.down,m.stats[0].firsts],[0,36,1,1],"first down");
  m=match();m.down=4;settle(m,snap('incomplete',25));
  eq([m.side,m.x,m.down],[1,75,1],"turnover on downs");
  m=match();const before=JSON.stringify(m);settle(m,{executorId:RUN,failure:{reason:'live_play_no_progress'},terminal:{reason:'simulation_failure'}});
  eq(JSON.stringify(m),before,"failed snap no state mutation");
  m=match(15,true);const beforeKick=JSON.stringify(m);settle(m,{executorId:ST,special:{kind:'kickoff',status:'failed'}});
  eq(JSON.stringify(m),beforeKick,"failed kickoff no state mutation");
  m=match(90);settle(m,snap('tackle',30,'O',4));
  eq([m.clock,m.clockRunning,m.playClock],[86,true,40],"no fictional runoff");
  tickBetween(m,6);eq([m.clock,m.playClock],[80,34],"both clocks advance between downs");
  timeout(m,0);tickBetween(m,4);eq([m.clock,m.playClock,m.timeouts],[80,21,[2,3]],"timeout stops game clock only");
  m=match(90);settle(m,snap('incomplete',25));tickBetween(m,10);
  eq([m.clock,m.clockRunning,m.playClock],[88,false,15],"incomplete stops game clock");
  m=match(90);settle(m,snap('out_of_bounds',30));tickBetween(m,7);
  eq([m.clock,m.clockRunning],[88,false],"sideline stops clock");
  m=match(90);settle(m,snap('tackle',30,'D'));tickBetween(m,5);
  eq([m.clock,m.clockRunning],[88,false],"turnover stops clock");
  m=match(90);eq(tickBetween(m,25),'delay',"delay penalty");
  eq([m.clock,m.x,m.down,m.line,m.playClock],[90,20,1,35,25],"delay moves spot not down");
  m=match(15);settle(m,snap('tackle',29,'O',10));eq(tickBetween(m,6),'period',"quarter expires without snap");
  eq([m.q,m.clock,m.break],[2,15,'Quarter 2'],"quarter resets");
  m=match(15);m.q=4;m.clock=1;settle(m,snap('incomplete',25));
  eq([m.q,m.clock,m.break,m.pending],[5,15,'Overtime','kickoff'],"tied regulation enters overtime");
  m.pending=null;m.break='';m.clock=1;settle(m,snap('incomplete',35));
  eq([m.break,m.clock],['Final',0],"timed overtime ends");
  m=match(45);eq(liveClock(m,3),42,"live snap clock");
  eq(liveClock(m,3,'xp'),45,"untimed extra point");
  eq(liveClock(m,2,'kickoff',{start:3,runoff:5}),45,"kickoff flight before legal touch");
  eq(liveClock(m,6,'kickoff',{start:3,runoff:5}),42,"kickoff return clock");
  return count;
}
// The game's own scrimmage request, both field directions: m.x is yards from
// the offense's own goal, the engine places the ball, and a no-gain result
// settles back to the same m.x. Before 2026-12-12 a drive attacking +x started
// from the mirrored spot (own 25 placed at the opponent 25).
function checkPlacement() {
  let count = 0;
  for (const dir of [1, -1]) {
    const m = match(900); m.pending = null; m.side = 0; m.x = 25; m.line = 35; m.down = 1; m.dir = dir;
    const { play } = scrimmage(m, [0, 1], 'inside_zone', 'man', 'right', '1', false);
    const ballX = play.frames[0][play.roster.length * 6];
    const fromOwnGoal = dir > 0 ? ballX : 100 - ballX;
    if (Math.abs(fromOwnGoal - 25) > 0.01) throw Error(`direction ${dir}: own 25 placed ${fromOwnGoal.toFixed(1)} yd from own goal`);
    settle(m, { executorId: RUN, terminal: { reason: 'tackle', spot: { x: ballX }, time: 3 }, possession_team: 'O' });
    if (Math.abs(m.x - 25) > 0.01 || m.down !== 2) throw Error(`direction ${dir}: a no-gain tackle settled at ${m.x}, down ${m.down}`);
    count += 2;
  }
  return count;
}
console.log(checkRules()+checkPlacement()+' exhibition state assertions passed');
