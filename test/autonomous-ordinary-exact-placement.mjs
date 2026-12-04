import assert from 'node:assert/strict';
import { YD } from '../engine/constants.js';
import { establishedOffenseDeadBallRuling } from '../engine/autonomous/carrier-rulings.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { validatePlayInput } from '../engine/autonomous/schema.js';
for (const direction of [1,-1]) {
  const own = direction === 1 ? 0 : 100*YD;
  const beyond = {x:own-direction*.25*YD,y:3};
  assert.equal(establishedOffenseDeadBallRuling('tackle',beyond,direction).reason,'safety');
  assert.equal(establishedOffenseDeadBallRuling('sack',beyond,direction).spot.x,own);
  assert.equal(establishedOffenseDeadBallRuling('tackle',{x:own+direction*.25*YD,y:3},direction).reason,'tackle');
  for (const family of ['run','pass']) {
    for (const los of [.5,99.5]) {
      const call=buildSampleCall(family==='run'?{}:{family:'pass',concept:'slant_flat',snap_type:'shotgun'});
      Object.assign(call.situation,{yardline_100:los,yards_to_go:.25,offense_direction:direction,legal_placement_version:'exact-legal-placement-v1'});
      const result=simulateAutonomousPlay(call);
      assert.equal(result.situation.yardline_100,los);
      assert.equal(result.situation.legal_placement_version,'exact-legal-placement-v1');
      assert.ok(result.events.some(e=>e.type==='snap'));
      delete call.situation.legal_placement_version;
      assert.throws(()=>validatePlayInput(call),/yardline_100|yards_to_go/);
    }
  }
}
console.log('ordinary run/pass sub-yard transport and dead-ball rule checks passed');
