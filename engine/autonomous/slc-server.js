// Long-lived newline-delimited JSON boundary. One response per request.
import {compileStaffCall,catalog} from './staff-call.js';
import { createInterface } from 'node:readline';
import { performance } from 'node:perf_hooks';
import { simulateAutonomousPlay, simulateLocalPossessionScrimmage, simulateSplitScrimmage, simulateFrozenUnifiedScrimmage, simulatePhysicalActionScrimmage } from './simulator.js';
import { simulateAutonomousSpecialTeams } from './special-teams.js';
import { withFrontCombination, exampleAssignments, exampleRunAssignments, examplePowerAssignments, exampleJetAssignments, examplePitchAssignments, withRunCoverage } from './example-assignments.js';

const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of input) {
  let request;
  try {
    request = JSON.parse(line);
    const start = performance.now();
    let value;
    // One play entry point; lab_play remains an alias for existing clients.
    // The engine validates capabilities and reconciles results, not the transport.
    if (request.op === 'play' || request.op === 'lab_play') {
      if (request.executor == null || request.executor === 'auto') value = simulateAutonomousPlay(request.call);
      else if (request.executor === 'unified') value = simulateLocalPossessionScrimmage(request.call);
      else throw new RangeError('unsupported scrimmage executor');
    }
    else if(request.op==='staff_catalog')value=catalog;
    else if(request.op==='staff_assignments')value=compileStaffCall(request.attack,request.defense);
    else if(request.op==='lab_play_physical_qb'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulatePhysicalActionScrimmage(request.call);
    else if(request.op==='lab_play_unified_v0'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulateFrozenUnifiedScrimmage(request.call);
    else if(request.op==='lab_play_split'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulateSplitScrimmage(request.call);
    else if (request.op === 'special_teams') value = simulateAutonomousSpecialTeams(request.call);
    else if (request.op === 'example_assignments' || request.op === 'lab_example_assignments') value = exampleAssignments(request.concept,request.coverage,request.direction);
    else if (/^(lab_)?example_(run|power|jet|pitch)_assignments$/.test(request.op)) {
      const concept=request.op.replace(/^lab_/,'').split('_')[1];
      const make={run:exampleRunAssignments,power:examplePowerAssignments,
        jet:exampleJetAssignments,pitch:examplePitchAssignments}[concept];
      // Single blocks, unless the caller asks for a double team on its front.
      if(request.double_team&&concept!=='run')throw new RangeError('double team is an inside zone call');
      const plain=make(request.direction);
      const assignments=request.double_team?withFrontCombination(plain,request.front,request.direction):plain;
      value=request.coverage ? withRunCoverage(assignments,request.coverage,request.direction) : assignments;
    }
    else throw new RangeError('unsupported operation');
    const response = { id: request.id ?? null, ok: true, value, engine_ms: performance.now() - start };
    process.stdout.write(JSON.stringify(response, (_key, v) => ArrayBuffer.isView(v) ? Array.from(v) : v) + '\n');
  } catch (error) {
    process.stdout.write(JSON.stringify({ id: request?.id ?? null, ok: false, error: { name: error.name, message: error.message } }) + '\n');
  }
}
