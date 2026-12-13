// Zone blocking through the human-controlled path: the Playable controller
// steps the same split executor while a stick drives the runner.
import assert from 'node:assert/strict';
import {playableCall,runPlayableSnap} from '../web/playable/session.js';
import {fixture,LIMIT_S,withTargetAudit,heldTargetSeconds} from './zone-blocking-helpers.mjs';

const stick=t=>t<0.6?null:{forward:1,left:0.35};
for(const w of fixture.playable){
  const {value:{result},audit}=withTargetAudit(()=>runPlayableSnap(w.setup,stick));
  assert.ok(result.resolved&&!result.failure,`${w.name}: playable snap did not resolve`);
  assert.ok(result.human_control,`${w.name}: no human control recorded`);
  const held=heldTargetSeconds({assignments:playableCall(w.setup).assignments,events:result.events,end:result.terminal.time,audit});
  for(const [id,seconds] of Object.entries(held))assert.ok(seconds<=LIMIT_S,`${w.name}: ${id} held-target ${seconds}s`);
}
console.log('zone blocking through Playable passed');
