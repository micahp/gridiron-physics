// Bounded positive-fixture discovery, not a frequency estimate. Retain and
// report each original seed separately. Pin a witness only after actual CI.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { simulateAutonomousSpecialTeams, sweptKickBodyContact } from '../engine/autonomous/special-teams.js';
import { exampleAssignments,exampleRunAssignments } from '../engine/autonomous/example-assignments.js';
import { buildSampleCall } from '../test/autonomous-fixtures.mjs';
import { World } from '../engine/world.js';
const ids = ['K', ...Array.from({ length: 10 }, (_, i) => `C${i}`), 'R',
  ...Array.from({ length: 10 }, (_, i) => `B${i}`)];
function call({ kind = 'punt', seed = 42, cth = 78, kpw = 70, kac = 70, awr = 70, spd = 76,
  rush = 70, protect = 70, ratingOverrides = {} } = {}) {
  const profiles = Object.fromEntries(ids.map((id) => {
    const unit = id === 'R' ? 'returner' : id.startsWith('C') ? 'coverage'
      : id.startsWith('B') ? 'blocker' : 'specialist';
    const ratings = { SPD: id === 'R' ? spd : 76, ACC: 75, AGI: 75, STR: 68,
      AWR: id === 'R' ? awr : 70, PUR: 75, TAK: 70,
      BSH: id.startsWith('B') || id === 'R' ? rush : 70,
      RBK: 70, IBL: id.startsWith('C') ? protect : 70, CTH: id === 'R' ? cth : 78,
      CAR: 78, BCV: 75, ELU: 75, TRK: 65, PRC: 70,
      KPW: id === 'K' ? kpw : 70, KAC: id === 'K' ? kac : 70 };
    Object.assign(ratings, ratingOverrides[unit] ?? {});
    return [id, { ratings, physics: {} }];
  }));
  return {
    schema_version: 'gridiron.autonomous-special-teams.v1', kind, seed,
    kicking_team: 'A', receiving_team: 'B',
    yardline_100: kind === 'punt' ? 45 : kind === 'field_goal' ? 35 : 65,
    ball_lateral_yards: 26.67,
    lineups: {
      kicking: { [kind === 'punt' ? 'punter' : 'kicker']: 'K', coverage: ids.slice(1, 11) },
      receiving: { returner: 'R', blockers: ids.slice(12) },
    },
    player_profiles: profiles,
  };
}


const pass=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_3'});
pass.assignments=exampleAssignments('slant_flat','zone');pass.player_evaluation_mode='shared_snapshot';pass.output_mode='result_only';
const interception=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_1'});
interception.assignments=exampleAssignments('four_verticals','man');interception.player_evaluation_mode='shared_snapshot';interception.output_mode='result_only';
for(const [id,profile] of Object.entries(interception.player_profiles)){
  if(id.startsWith('chi-'))Object.assign(profile.ratings,{CTH:99,PRC:99,SPD:99});else profile.ratings.CTH=1;
}
const run=buildSampleCall({family:'run',direction:'right',front:'nickel_over'});
run.situation.yardline_100=40;run.assignments=exampleRunAssignments('right');run.player_evaluation_mode='shared_snapshot';run.output_mode='result_only';
run.player_profiles['ne-rb'].ratings.CAR=1;
for(const id of Object.values(run.defense.lineup))Object.assign(run.player_profiles[id].ratings,{TAK:99,STR:99,PRC:99});
export const specs=[
  {name:'catch',input:pass,original:0,limit:64,runner:simulateAutonomousPlay,match:r=>r.events.some(e=>e.type==='catch')},
  {name:'interception',input:interception,original:83,limit:128,runner:simulateAutonomousPlay,match:r=>r.events.some(e=>e.type==='interception')},
  {name:'run_fumble_recovery',input:run,original:19,limit:128,runner:simulateAutonomousPlay,match:r=>r.events.some(e=>e.type==='fumble_recovery'&&e.team==='D')},
  {name:'blocked_kick',input:call({kind:'field_goal',kpw:1,kac:1,rush:99,protect:1}),original:0,limit:48,runner:simulateAutonomousSpecialTeams,match:r=>r.result?.result==='blocked'},
  {name:'fair_catch',input:call({kind:'punt',cth:99,awr:99,spd:99}),original:0,limit:32,runner:simulateAutonomousSpecialTeams,match:r=>r.result?.result==='fair_catch'},
  {name:'muff_recovery',input:call({kind:'kickoff',cth:1}),original:2,limit:48,runner:simulateAutonomousSpecialTeams,match:r=>r.result?.result==='muff'}
];
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
const missing=[],failures=[];
for(const spec of specs){
  const orig={...spec.input,seed:String(spec.original)},prior=spec.runner(orig);
  let witness=null,used=0;
  for(let seed=0;seed<spec.limit;seed++){
    used++;
    const input={...spec.input,seed:String(seed)},r=spec.runner(input);
    if(r.status==='complete'&&spec.match(r)){witness={seed,input,r};break;}
  }
  console.log('ROLE_WITNESS '+JSON.stringify({name:spec.name,original_seed:spec.original,original_status:prior.status,
    original_result:prior.result??prior.failure,attempted:used,seed:witness?.seed??null,result:witness?.r.result??null}));
  if(!witness){missing.push(spec.name);continue;}
  try{
    const {input,r}=witness;
    const originalStep=World.prototype.step;
    if(input.player_evaluation_mode==='shared_snapshot'){
      World.prototype.step=function(dt,brain,afterBrains){
        const pending=[];
        return originalStep.call(this,dt,p=>{pending.push(p);if(pending.length===this.players.length)for(const q of pending.reverse())brain(q)},afterBrains);
      };
      try{const reverse=spec.runner(input);assert.deepEqual(reverse.result,r.result,spec.name+': order result');assert.deepEqual(reverse.events,r.events,spec.name+': order events');}
      finally{World.prototype.step=originalStep;}
    }
    const acquisition=r.events.find(e=>['catch','interception','fumble_recovery'].includes(e.type));
    if(acquisition&&input.offense){
      assert.ok(r.diagnostics.reconciliation.ok,r.diagnostics.reconciliation.problems.join('; '));
      const after=r.events.filter(e=>e.type==='decision'&&e.t>=acquisition.t);
      assert.ok(!after.some(e=>/^run .* route$/.test(e.assignment)),'no old receiving routes after possession');
      assert.ok(after.some(e=>/locate|shed|escort|pursue|run after|return the|advance/.test(e.assignment)),'positive possession role transition');
    }
    if(spec.name==='blocked_kick'){
      const block=r.events.find(e=>e.type==='kick_blocked'),launch=r.events.find(e=>e.type==='field_goal_kick');
      assert.ok(launch&&block&&launch.t<=block.t);
    }
    if(spec.name==='fair_catch'){
      const fair=r.events.find(e=>e.type==='fair_catch'),signal=r.events.find(e=>e.type==='fair_catch_signal');
      assert.ok(fair&&signal&&signal.t<fair.t);
    }
  }catch(e){failures.push({name:spec.name,message:e.message.slice(0,300)});}
}
const body={p:{x:1,y:0},r:.3,height:1.8};
assert.ok(sweptKickBodyContact({x:0,y:0,z:1},{x:2,y:0,z:1},body));
assert.equal(sweptKickBodyContact({x:0,y:0,z:2.5},{x:2,y:0,z:2.5},body),null);
assert.equal(sweptKickBodyContact({x:0,y:1,z:1},{x:2,y:1,z:1},body),null);
console.log('ROLE_WITNESS_GATES '+JSON.stringify({missing,failures}));
assert.deepEqual({missing,failures},{missing:[],failures:[]},'positive witnesses and invariants required');

}
