import assert from 'node:assert/strict';
import {catalog,compileStaffCall,defensivePlan} from '../engine/autonomous/staff-call.js';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {simulateAutonomousPlay,unifiedResearchAdmission} from '../engine/autonomous/simulator.js';

let count=0, executed=0;
for(const shell of catalog.defense){
  const defense={shell,help:shell==='double'?'WR2':null};
  const fixed=defensivePlan(defense);
  for(const side of ['left','right']){
    for(const concept of [...catalog.run,...catalog.pass]){
      for(const tag of catalog.tags){
        if(catalog.run.includes(concept)&&tag!=='base')continue;
        if(tag==='flat_first'&&concept!=='slant_flat')continue;
        if(tag==='keep_back'&&['mesh','play_action','four_verticals','flood'].includes(concept))continue;
        const custom=compileStaffCall({concept,side,tag},defense);
        const t=custom.assignments.offense;
        if(tag==='keep_back')assert(!t.QB.read_order.includes('RB'));
        if(tag==='flat_first')assert.equal(t.QB.read_order[0],'WR3');
        if(concept==='power_o')assert.equal(t[side==='left'?'RG':'LG'].kind,'pull_block');
        if(shell==='double'&&custom.family==='pass')assert.equal(custom.assignments.defense.FS.target_slot,'WR2');
        for(const direction of [-1,1]){
          const c=buildViewerCall({custom,side,direction,front:catalog.front,personnel:'11'});
          assert.equal(unifiedResearchAdmission(validatePlayInput(c)),null);
          count++;
          if(direction!==1 || (!process.argv.includes('--matrix') &&
              !(side==='left' && tag==='base' && ['power_o','slant_flat'].includes(concept))))continue;
          const r=simulateAutonomousPlay(c);
          assert.equal(r.status,'complete',JSON.stringify([concept,side,tag,defense,r.failure]));
          assert.equal(r.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
          executed++;
        }
      }
    }
  }
  assert.deepEqual(defensivePlan(defense),fixed);
}
assert.throws(()=>compileStaffCall({concept:'power_o',side:'left',tag:'base',gain:10},{shell:'man',help:null}));
assert.throws(()=>defensivePlan({shell:'double',help:null}));
console.log({count,executed});
