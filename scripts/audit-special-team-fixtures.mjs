// Run every historical special-teams call independently. Discovery is bounded
// and reports actual outcomes, not frequency estimates or acceptance.
import fs from 'node:fs';
import {simulateAutonomousSpecialTeams as simulate} from '../engine/autonomous/special-teams.js';
import {specialCall as call} from '../test/autonomous-special-fixtures.mjs';
const cases = [
  ['saved_block',JSON.parse(fs.readFileSync(new URL('../test/fixtures/blocked-field-goal-seed-300027.json',import.meta.url),'utf8'))],
  ['saved_muff',JSON.parse(fs.readFileSync(new URL('../test/fixtures/muffed-kick-endline-seed-300021.json',import.meta.url),'utf8'))],
  ['punt',call({kind:'punt',seed:42})],['punt_touchback',{...call({kind:'punt',seed:0}),yardline_100:15}],
  ['kickoff',call({kind:'kickoff',seed:42})],['fg',call({kind:'field_goal',seed:42})],
  ['original_block',call({kind:'field_goal',seed:0,kpw:1,kac:1,rush:99,protect:1})],
  ['prior_block',call({kind:'field_goal',seed:27,kpw:1,kac:1,rush:99,protect:1})],
  ['poor_hands',call({kind:'kickoff',seed:2,cth:1})],['sure_hands',call({kind:'kickoff',seed:2,cth:99})],
  ['kicking_muff',call({kind:'punt',seed:0,cth:1,awr:1})],['near_goal_muff',call({kind:'kickoff',seed:5,cth:1})],
  ['low_awr',call({kind:'punt',seed:2,awr:1})],['high_awr',call({kind:'punt',seed:2,awr:99})],
  ['fair',call({kind:'punt',seed:0,cth:99,awr:99,spd:99})],['prior_fair',call({kind:'punt',seed:1,cth:99,awr:99,spd:99})],
  ['long_return',call({kind:'kickoff',seed:29})],['kickback',call({kind:'kickoff',seed:12})],
  ['midfield',{...call({kind:'kickoff',seed:12}),yardline_100:50}],['safety',{...call({kind:'kickoff',seed:12}),yardline_100:80}],
];
const elite={returner:{SPD:99,ACC:99,AGI:99,STR:90,AWR:99,BSH:99,CTH:99,CAR:99,BCV:99,ELU:99,TRK:99,PRC:99},coverage:{SPD:50,ACC:50,AGI:50,STR:45,PUR:50,TAK:45,BSH:45},blocker:{SPD:88,ACC:88,AGI:88,STR:99,BSH:99,RBK:99,IBL:99}};
for(const seed of [2,4,5])cases.push(['elite'+seed,call({kind:'kickoff',seed,ratingOverrides:elite})]);
function report(name,input,r){console.log('SPECIAL_FIXTURE '+JSON.stringify({name,seed:input.seed,status:r.status,result:r.result??r.failure,observed:r.events.find(e=>e.type==='kick_observed'),counts:r.diagnostics?.decision_counts,types:[...new Set(r.events.map(e=>e.type))]}))}
for(const [name,input] of cases){try{report(name,input,simulate(input))}catch(e){console.log('SPECIAL_EXCEPTION '+JSON.stringify({name,message:e.message}))}}
const searches=[
  ['block',s=>call({kind:'field_goal',seed:s,kpw:1,kac:1,rush:99,protect:1}),r=>r.result?.result==='blocked'&&r.result?.recoverer_id,64],
  ['order_block',s=>({...call({kind:'field_goal',seed:s,kpw:1,kac:1,rush:99,protect:1}),player_evaluation_mode:'shared_snapshot'}),r=>r.result?.result==='blocked'&&r.result?.recoverer_id,64],
  ['long_block',s=>call({kind:'field_goal',seed:s,kpw:1,kac:1,rush:99,protect:1,ratingOverrides:{coverage:{SPD:50,ACC:50,TAK:20},blocker:{SPD:99,ACC:99,AGI:99,BSH:99,STR:90},returner:{SPD:99,ACC:99,AGI:99,BSH:99,STR:90}}}),r=>r.result?.result==='blocked'&&r.result?.elapsed_seconds>7,96],
  ['fair',s=>call({kind:'punt',seed:s,cth:99,awr:99,spd:99}),r=>r.result?.result==='fair_catch',32],
  ['negative',s=>call({kind:'punt',seed:s,cth:99,awr:99,spd:99}),r=>r.result?.return_yards<0,64],
  ['long_return',s=>call({kind:'kickoff',seed:s}),r=>r.result?.return_yards>50&&r.result?.elapsed_seconds>18,96],
  ['kicking_muff',s=>call({kind:'punt',seed:s,cth:1,awr:1}),r=>r.result?.result==='muff'&&r.result?.recovery_team==='kicking_team',64],
  ['near_goal_muff',s=>call({kind:'kickoff',seed:s,cth:1}),r=>r.result?.result==='muff'&&r.result?.recovery_at?.x>95&&r.result?.recovery_at?.x<100,64],
  ['elite_td',s=>call({kind:'kickoff',seed:s,ratingOverrides:elite}),r=>r.result?.result==='return'&&r.result?.scoring==='touchdown',64],
  ['elite_muff_td',s=>call({kind:'kickoff',seed:s,ratingOverrides:elite}),r=>r.result?.result==='muff'&&r.result?.scoring==='touchdown',64],
];
for(const [name,make,match,limit] of searches){let found=false;for(let seed=0;seed<limit;seed++){const input=make(seed);const r=simulate(input);if(r.status==='complete'&&match(r)){report('DISCOVERY_'+name,input,r);found=true;break}}if(!found)console.log('SPECIAL_MISSING '+name)}
