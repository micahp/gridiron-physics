// Full-length research exhibition. GP supplies physical outcomes and existing
// exhibition rules. The same external caller interface runs both arms.
import {createInterface} from 'node:readline';
import {match, settle, tickBetween, timeout, chooseTry, resolveToss} from '../web/play/rules.js';
import {kick, clubs} from '../web/play/football.js';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {simulateAutonomousPlay,unifiedResearchAdmission} from '../engine/autonomous/simulator.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {compileStaffCall,catalog} from '../engine/autonomous/staff-call.js';

const teams=['RSU','CTU'];
const state=match(900,true,{winner:0,choice:'receive'});
state.cpu=null;
let index=0;
const seed=Number(process.argv[2]??300001);
const send=x=>console.log(JSON.stringify(x));
function snapshot(){
  const m=state;
  return {index,team:teams[m.side],opponent:teams[1-m.side],score:m.score,
    margin:m.score[m.side]-m.score[1-m.side],quarter:m.q,clock:Math.ceil(m.clock),
    down:m.down,togo:Math.ceil(m.line-m.x),yl:Math.ceil(100-m.x),pending:m.pending,
    timeouts:m.timeouts,running:m.clockRunning,period:m.break};
}
function execute(decision){
  const m=state;
  const id=seed+index;
  const a=clubs[m.side], b=clubs[1-m.side];
  if(m.pending==='xp')chooseTry(m,decision.kind==='two'?'two':'kick');
  let raw, seen={},kind=decision.kind;
  if(['kickoff','safety_kick','fg','punt','xp'].includes(kind)){
    raw=kick(m,kind,0.90,[0,1],id);
  }else{
    const {attack,defense}=decision;
    // Match the ordinary unified LP bridge's two original assignment requests.
    const compiled=decision.ordinary
      ? kind==='run'
        ? {family:'run',concept:'inside_zone',assignments:withRunCoverage(exampleRunAssignments('right'),'man','right')}
        : {family:'pass',concept:'assigned',assignments:exampleAssignments('slant_flat','man','right')}
      : compileStaffCall(attack,defense);
    const c=buildViewerCall({custom:compiled,personnel:'11',front:catalog.front,
      side:attack.side,direction:m.dir,seed:id,rb:a[5],tha:a[6],ol:a[7],dl:b[8]});
    if(!decision.ordinary)c.offense.call.cadence=decision.cadence;
    Object.assign(c.situation,{quarter:m.q,period_type:m.q===5?'overtime':'regulation',
      clock_seconds:Math.ceil(m.clock),down:m.down,yards_to_go:m.line-m.x,
      yardline_100:m.dir>0?m.x:100-m.x});
    const why=unifiedResearchAdmission(validatePlayInput(c));
    if(why)throw Error(why);
    const result=simulateAutonomousPlay(c,{inspect:x=>{raw=x;}});
    if(result.status!=='complete')throw Error(JSON.stringify(result.failure));
    raw.executorId=raw.schema_version;
    const pass=raw.events.find(e=>e.type==='throw');
    const run=raw.events.find(e=>['handoff','pitch_release'].includes(e.type));
    const signal=raw.events.find(e=>e.type==='snap_signal');
    seen={...(signal?{signal}:{}),target:pass?.target_id?.replace(/^O\./,'')??null,
      pressure:pass?pass.pressure_yards<2:raw.terminal.reason==='sack',
      action:pass?'pass':run?'run':raw.terminal.reason==='sack'?'pass':'unknown',
      possession_changed:raw.possession_team==='D',interception:!!raw.interception_id,
      snapped:raw.events.some(e=>e.type==='snap'),yards:result.result.yards_gained};
  }
  if(raw.failure||!raw.terminal)throw Error(JSON.stringify(raw.failure));
  const reason=raw.terminal.reason;
  const label=settle(m,raw);
  if(label.includes('stopped ·'))throw Error(label);
  index++;
  const score=[...m.score];
  let stop=null;
  if(m.break!=='Final'){
    if(m.tossPending)resolveToss(m,1,'receive');
    m.break='';
    if(m.clockRunning&&m.q>=4&&m.clock<=95&&m.score[0]!==m.score[1]){
      const loser=m.score[0]<m.score[1]?0:1;
      if(m.timeouts[loser]&&timeout(m,loser))stop=teams[loser];
    }
    if(m.clockRunning){
      const hurry=m.q>=4&&m.clock<=120&&m.score[m.side]<m.score[1-m.side];
      tickBetween(m,Math.min(hurry?10:31,(m.playClock??40)-1));
    }
    if(m.tossPending)resolveToss(m,1,'receive');
    if(m.break!=='Final')m.break='';
  }
  return {reason,label,score,stop,...seen};
}
send({state:snapshot(),catalog,teams});
for await(const line of createInterface({input:process.stdin})){
  const outcome=execute(JSON.parse(line));
  send({state:snapshot(),outcome});
  if(state.break==='Final')break;
  if(index>=450)throw Error('nonterminal game');
}
