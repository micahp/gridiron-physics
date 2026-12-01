import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { YD } from '../engine/constants.js';
import { evaluatePassingWindow, QB_DECISION_PROFILES, profileForQuarterback, QB_IDENTITY_REGISTRY, selectQbRead } from '../engine/autonomous/qb-decision-attributes.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { exampleAssignments, exampleRunAssignments } from '../engine/autonomous/example-assignments.js';

const v=(x,y,vx=0,vy=0)=>({position:{x:x*YD,y:y*YD},velocity:{x:vx*YD,y:vy*YD},confidence:1,uncertaintyMeters:.1,down:false});
const defender=(id,...args)=>({id,estimate:v(...args)});
const input={from:{x:0,y:0,z:1.45},aim:{x:10*YD,y:0},flight:.8,receiver:v(10,0)};
const risk=(defenders,mode='flight')=>evaluatePassingWindow({...input,defenders,mode}).risk;
assert.equal(risk([defender('clear',5,8)]),0);
assert.ok(risk([defender('nearest',5,0)],'static')>0,'nearest defender cannot disappear from the lane');
assert.ok(risk([defender('nearest',5,0)])>0,'ball-height-aware lane detects body interception');
assert.ok(risk([defender('closing',10,4,0,-5)])>risk([defender('trailing',10,4,0,5)]),'same separation, different movement');
assert.ok(risk([])>0,'unknown coverage is not declared safe');
assert.equal(risk([defender('behind',-5,0)]),0);
assert.equal(profileForQuarterback(QB_IDENTITY_REGISTRY,'00-0041562'),'anticipatory');
assert.equal(profileForQuarterback(QB_IDENTITY_REGISTRY,'00-0033537'),'progression');
assert.throws(()=>profileForQuarterback(QB_IDENTITY_REGISTRY,'unreviewed'),/unmapped quarterback/);
const opts=[{receiver:{slot:'WR2',id:'2'},utility:.2},{receiver:{slot:'WR3',id:'3'},utility:.9}];
assert.equal(selectQbRead(opts,['WR2','WR3'],QB_DECISION_PROFILES.progression,.62).receiver.slot,'WR3');
opts[0].utility=.8;
assert.equal(selectQbRead(opts,['WR2','WR3'],QB_DECISION_PROFILES.progression,.62).receiver.slot,'WR2');
assert.equal(selectQbRead(opts,['WR2','WR3'],QB_DECISION_PROFILES.anticipatory,.62).receiver.slot,'WR3');

const counts={};
let witnesses=0;
let called=0;
const cases=[];
for(const coverage of ['man','zone'])for(const direction of ['left','right'])for(const field of [1,-1])for(const seed of [300025,300026]){
  const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:coverage==='man'?'cover_1':'cover_3',direction});
  call.seed=String(seed);call.situation.yardline_100=50;call.situation.offense_direction=field;
  call.assignments=exampleAssignments('slant_flat',coverage,direction);call.output_mode='result_only';cases.push(call);
}
for(const name of ['control',...Object.keys(QB_DECISION_PROFILES)]){
  const out=counts[name]={attempts:0,complete:0,throws:0,catches:0,interceptions:0,td:0,window_decisions:0,targets:{}};
  for(const call of cases){
    const qb=call.offense.lineup.QB;
    const registry=name==='control'?null:{[qb]:{profile:name}};
    let trace;
    const result=simulateAutonomousPlay(call,{qbRegistry:registry,inspect:r=>trace=r});
    out.attempts++;out.complete+=Number(result.status==='complete'&&result.diagnostics.reconciliation.ok);
    const throws=result.events.filter(e=>e.type==='throw');
    out.throws+=throws.length;out.catches+=result.events.filter(e=>e.type==='catch').length;out.interceptions+=result.events.filter(e=>e.type==='interception').length;out.td+=Number(!!result.result?.is_touchdown);
    for(const t of throws){const slot=Object.keys(call.offense.lineup).find(k=>call.offense.lineup[k]===t.target_id);out.targets[slot]=(out.targets[slot]??0)+1;}
    if(registry){
      assert.equal(result.diagnostics.qb_decision_attributes.profile,name);
      const decisions=result.events.filter(e=>e.type==='qb_window_evaluation');
      out.window_decisions+=decisions.length;
      for(const t of throws){
        assert.ok(decisions.some(e=>e.selected_id===t.target_id&&e.t<=t.t),'actual throw follows a recorded window decision');
        witnesses++;
      }
      for(const d of decisions)for(const c of d.candidates)assert.ok(Number.isFinite(c.lane_risk)&&c.lane_risk>=0);
      assert.ok(trace.diagnostics.qb_perception.reaction_delay_seconds===.18);
      called+=decisions.length;
    }
  }
}
assert.ok(witnesses>0&&called>0,'actual engine decisions and passes required');
const call=structuredClone(cases[0]);
const old=call.offense.lineup.QB;
const id='00-0041562';
call.offense.lineup.QB=id;call.player_profiles[id]=call.player_profiles[old];delete call.player_profiles[old];
const direct=simulateAutonomousPlay(call,{qbRegistry:QB_IDENTITY_REGISTRY});
const repeat=simulateAutonomousPlay(call,{qbRegistry:QB_IDENTITY_REGISTRY});
assert.deepEqual(repeat,direct,'deterministic');
assert.throws(()=>simulateAutonomousPlay(cases[0],{qbRegistry:QB_IDENTITY_REGISTRY}),/unmapped quarterback/);
const cli=spawnSync(process.execPath,['engine/autonomous/slc-cli.js'],{input:JSON.stringify(call),encoding:'utf8',env:{...process.env,GRIDIRON_QB_ATTRIBUTES:'qb-attributes-v1'}});
assert.equal(cli.status,0,cli.stderr);
const cliResult=JSON.parse(cli.stdout);
assert.deepEqual(cliResult,JSON.parse(JSON.stringify(direct)));
const server=spawnSync(process.execPath,['engine/autonomous/slc-server.js'],{input:JSON.stringify({id:1,op:'play',call})+'\n'+JSON.stringify({id:2,op:'play',call:cases[0]})+'\n',encoding:'utf8',env:{...process.env,GRIDIRON_QB_ATTRIBUTES:'qb-attributes-v1'}});
assert.equal(server.status,0,server.stderr);
const [ok,missing]=server.stdout.trim().split('\n').map(JSON.parse);
assert.equal(ok.ok,true);assert.deepEqual(ok.value,cliResult);assert.equal(missing.ok,false);assert.match(missing.error.message,/unmapped quarterback/);
const run=buildSampleCall({family:'run',concept:'inside_zone',snap_type:'under_center'});
run.assignments=exampleRunAssignments('right');run.output_mode='result_only';
assert.deepEqual(simulateAutonomousPlay(run,{qbRegistry:QB_IDENTITY_REGISTRY}),simulateAutonomousPlay(run));
console.log(JSON.stringify({counts,throw_witnesses:witnesses,decision_events:called,cli:true,server:true,unmapped_rejected:true,run_parity:true}));
