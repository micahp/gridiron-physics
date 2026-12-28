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
    const committed=compileStaffCall({concept:'slant_flat',tag:'base',side},defense).assignments.defense;
    for(const concept of [...catalog.run,...catalog.pass]){
      for(const tag of catalog.tags){
        if(catalog.run.includes(concept)&&tag!=='base')continue;
        if(tag==='flat_first'&&concept!=='slant_flat')continue;
        if(tag==='keep_back'&&['mesh','play_action','four_verticals','flood'].includes(concept))continue;
        const custom=compileStaffCall({concept,side,tag},defense);
        const t=custom.assignments.offense;
        if(custom.family==='pass')assert.deepEqual(custom.assignments.defense,committed);
        else for(const [slot,task] of Object.entries(committed)){
          if(['LEDGE','LDT','RDT','REDGE'].includes(slot))continue;
          assert.deepEqual(custom.assignments.defense[slot].pre_snap,task.kind==='rush'?{kind:'rush'}:task);
        }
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

// Seed 300105 previously oscillated between escape landmarks until the cap.
// Require a legal resolution without prescribing a sack or a throw.
const {clubs}=await import('../web/play/football.js');
const custom=compileStaffCall({concept:'curls',side:'right',tag:'keep_back'},
  {shell:'double',help:'WR3'});
const witness=buildViewerCall({custom,personnel:'11',front:catalog.front,side:'right',
  direction:-1,seed:300105,rb:clubs[0][5],tha:clubs[0][6],ol:clubs[0][7],dl:clubs[1][8]});
Object.assign(witness.situation,{quarter:3,clock_seconds:711,down:1,yards_to_go:10,
  yardline_100:21.880691332385766});
witness.offense.call.cadence='silent';
const resolved=simulateAutonomousPlay(witness);
assert.equal(resolved.status,'complete',JSON.stringify(resolved.failure));
assert.equal(resolved.events.find(e=>e.type==='snap_signal').channel,'visual');
witness.offense.call.cadence='invalid';
assert.throws(()=>validatePlayInput(witness),/unsupported snap cadence/);
witness.offense.call.cadence='verbal';
witness.assignments.defense.MLB={kind:'man',target_slot:'LT'};
assert.throws(()=>validatePlayInput(witness),/eligible receiver/);
