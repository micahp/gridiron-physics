import {match,settle,tickBetween,timeout,liveClock,resolveToss,chooseTry,cpuTry,cpuTimeout} from '../web/play/rules.js';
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
  eq([m.clock,m.clockRunning,m.playClock],[88,false,30],"incomplete stops game clock (play clock 40 per Rule 4-6, not administrative 25)");
  m=match(90);settle(m,snap('out_of_bounds',30));tickBetween(m,7);
  eq([m.clock,m.clockRunning],[81,true],"sideline keeps clock running early");
  m=match(900);m.q=4;m.clock=290;settle(m,snap('out_of_bounds',30));tickBetween(m,7);
  eq([m.clock,m.clockRunning],[288,false],"sideline stops clock late in the second half");
  m=match(90);settle(m,snap('tackle',30,'D'));tickBetween(m,5);
  eq([m.clock,m.clockRunning],[88,false],"turnover stops clock");
  m=match(90);eq(tickBetween(m,25),'delay',"delay penalty");
  eq([m.clock,m.x,m.down,m.line,m.playClock],[90,20,1,35,25],"delay moves spot not down");
  m=match(15);settle(m,snap('tackle',29,'O',10));eq(tickBetween(m,6),'period',"quarter expires without snap");
  eq([m.q,m.clock,m.break],[2,15,'Quarter 2'],"quarter resets");
  m=match(15);m.q=4;m.clock=1;settle(m,snap('incomplete',25));
  eq([m.q,m.clock,m.break,m.pending,m.tossPending,m.timeouts],[5,10,'Overtime',null,true,[2,2]],"tied regulation enters overtime toss");
  m.pending=null;m.break='';m.clock=1;settle(m,snap('incomplete',35));
  eq([m.break,m.clock],['Final',0],"timed overtime ends");
  m=match(45);eq(liveClock(m,3),42,"live snap clock");
  eq(liveClock(m,3,'xp'),45,"untimed extra point");
  eq(liveClock(m,2,'kickoff',{start:3,runoff:5}),45,"kickoff flight before legal touch");
  eq(liveClock(m,6,'kickoff',{start:3,runoff:5}),42,"kickoff return clock");
  // A score is logged at the clock after the play that earned it.
  m=match(45);m.x=80;m.line=90;settle(m,snap('touchdown',100,'O',4));
  eq([m.clock,m.scoring.at(-1).clock],[41,41],"touchdown logged after its live play");
  // A malformed result throws and leaves the match exactly as it was.
  const malformed=[
    ['scrimmage without a duration',{executorId:RUN,terminal:{reason:'touchdown',spot:{x:100}},possession_team:'O'}],
    ['turnover without a restart spot',{executorId:RUN,terminal:{reason:'interception',spot:{x:NaN},time:3},possession_team:'D'}],
    ['punt without a clock',{executorId:ST,special:{kind:'punt',status:'complete',result:{result:'return',possession_after:'receiving_team',dead_ball_at:{x:70}}}}]
  ];
  for(const [name,result] of malformed){
    m=match(45);m.x=80;m.line=90;m.q=5;m.ot={stage:'first',first:null};
    const prior=JSON.stringify(m);
    let threw=false;try{settle(m,result);}catch{threw=true;}
    eq([threw,JSON.stringify(m)],[true,prior],name+" settles nothing");
  }
  count+=checkLifecycle(eq,sr,snap);
  return count;
}
// Package B: toss, tries, two-minute warning, overtime and CPU clock use.
function checkLifecycle(eq,sr,snap) {
  let n=0;const ok=(a,b,msg)=>{eq(a,b,msg);n++;};
  let m=match(900,'toss');
  ok([m.tossPending,m.pending,m.playClock],[true,null,null],"game opens at the coin toss");
  ok(tickBetween(m,60),null,"no clock runs during the toss");
  resolveToss(m,1,'kick');
  ok([m.receivers,m.side,m.pending,m.toss.receiver],[{1:0,3:1},1,'kickoff',0],"CPU wins and defers");
  m=match(900,'toss');resolveToss(m,0,'kick');
  ok([m.receivers,m.side,m.pending],[{1:1,3:0},0,'kickoff'],"player defers, receives the second half");
  m.q=2;m.clock=1;m.pending=null;settle(m,snap('incomplete',40));
  ok([m.q,m.break,m.side,m.pending],[3,'Halftime',1,'kickoff'],"deferring team receives in the third quarter");
  // Two-point tries.
  m=match(900);settle(m,snap('touchdown',100));chooseTry(m,'two');
  ok([m.pending,m.x,m.line,m.down],['two',98,100,1],"two-point try spot");
  ok(liveClock(m,4),900-2,"two-point try is untimed");
  settle(m,snap('touchdown',100,'O',4));
  ok([m.score,m.pending,m.side,m.clock],[[8,0],'kickoff',0,898],"two-point conversion");
  m=match(900);settle(m,snap('touchdown',100));chooseTry(m,'two');settle(m,snap('tackle',99));
  ok([m.score,m.pending],[[6,0],'kickoff'],"failed two-point try");
  m=match(900);settle(m,snap('touchdown',100));chooseTry(m,'two');settle(m,snap('touchdown',0,'D'));
  ok([m.score,m.scoring.at(-1).cause,m.pending,m.side],[[6,2],'defensive_two_point_return','kickoff',0],"defensive two-point return");
  m=match(900);m.q=4;m.score=[14,0];m.side=1;m.pending='xp';
  ok(cpuTry(m),'kick',"CPU kicks down 14 after the touchdown");
  m.score=[14,12];ok(cpuTry(m),'two',"CPU goes for two down 2");
  m.q=2;ok(cpuTry(m),'kick',"CPU kicks before the fourth quarter");
  // Two-minute warning, after a play and between plays.
  m=match(900);m.q=2;m.clock=124;settle(m,snap('tackle',30,'O',6));
  ok([m.clock,m.break,m.clockRunning,m.warned[2]],[118,'Two-minute warning',false,true],"warning after a play");
  m=match(900);m.q=4;m.clock=130;settle(m,snap('tackle',30,'O',4));
  ok([tickBetween(m,30),m.clock,m.break],['warning',120,'Two-minute warning'],"warning between plays");
  m.break='';m.clock=125;m.clockRunning=true;tickBetween(m,10);
  ok(m.break,'',"warning only once a half");
  m=match(900);m.q=1;m.clock=124;settle(m,snap('tackle',30,'O',6));
  ok(m.break,'',"no warning in the first quarter");
  // CPU timeouts.
  m=match(900);m.q=4;m.clock=100;m.score=[10,3];m.side=0;settle(m,snap('tackle',30,'O',4));
  ok([cpuTimeout(m),m.timeouts,m.clockRunning],[true,[3,2],false],"trailing CPU stops the clock late");
  m=match(900);m.q=4;m.clock=100;m.score=[3,10];settle(m,snap('tackle',30,'O',4));
  ok([cpuTimeout(m),m.timeouts],[false,[3,3]],"leading CPU lets the clock run");
  m=match(900);m.q=4;m.clock=20;m.score=[10,7];m.side=1;m.dir=-1;m.x=60;m.line=70;settle(m,snap('tackle',38,'O',4));
  m.break='';ok([m.clockRunning,tickBetween(m,30),m.clock,m.timeouts[1]],[true,'cpu_timeout',5,2],"CPU stops the clock for a last kick");
  // Overtime.
  const ot=(first)=>{const g=match(600);g.q=5;g.clock=400;g.score=[10,10];g.tossPending=true;resolveToss(g,first,'receive');
    settle(g,sr('kickoff','touchback',{receiving_restart_yardline_100:35}));return g;};
  m=ot(0);ok([m.side,m.ot.first,m.ot.stage],[0,0,'first'],"overtime receiver has the first possession");
  settle(m,sr('field_goal','made'));
  ok([m.break,m.ot.stage,m.score],['','second',[13,10]],"first-possession field goal does not end it");
  settle(m,sr('kickoff','touchback',{receiving_restart_yardline_100:35}));settle(m,snap('touchdown',0));
  ok([m.break,m.score,m.pending],['Final',[13,16],null],"second team wins with a touchdown, no try");
  m=ot(0);settle(m,snap('touchdown',100));
  ok([m.break,m.pending],['','xp'],"first-possession touchdown still gives a try");
  settle(m,sr('field_goal','made'));ok([m.ot.stage,m.score],['second',[17,10]],"then the other team gets the ball");
  settle(m,sr('kickoff','touchback',{receiving_restart_yardline_100:35}));m.down=4;settle(m,snap('incomplete',30));
  ok([m.break,m.score],['Final',[17,10]],"second team stopped on downs loses");
  m=ot(1);settle(m,snap('tackle',50,'D'));
  ok([m.ot.stage,m.ot.second,m.side],['second',0,0],"turnover ends the first possession");
  settle(m,snap('safety',0));ok([m.break,m.score],['Final',[10,12]],"defensive score on the second possession ends it");
  m=ot(0);settle(m,sr('field_goal','made'));settle(m,sr('kickoff','touchback',{receiving_restart_yardline_100:35}));settle(m,sr('field_goal','made'));
  ok([m.break,m.ot.stage,m.score],['','sudden',[13,13]],"matching field goal goes to sudden death");
  settle(m,sr('kickoff','touchback',{receiving_restart_yardline_100:35}));settle(m,snap('safety',0));
  ok([m.break,m.score],['Final',[13,15]],"any sudden-death score wins");
  m=ot(0);settle(m,snap('tackle',0,'D'));
  ok(m.break,'',"defensive tackle with no score continues");
  m=ot(0);settle(m,snap('touchdown',0,'D'));
  ok([m.break,m.score],['Final',[10,16]],"defensive touchdown on the first possession ends it");
  m=ot(0);m.clock=1;settle(m,snap('incomplete',40));
  ok([m.break,m.score],['Final',[10,10]],"overtime can end tied");
  return n;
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
