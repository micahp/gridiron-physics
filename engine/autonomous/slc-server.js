import { resolveGameplayProfile } from './gameplay-config.js';
// Long-lived newline-delimited JSON boundary. One response per request.
import { createInterface } from 'node:readline';
import { performance } from 'node:perf_hooks';
import { simulateAutonomousPlay, simulateSplitScrimmage, simulateFrozenUnifiedScrimmage, simulatePhysicalActionScrimmage } from './simulator.js';
import { simulateAutonomousSpecialTeams } from './special-teams.js';
import { exampleAssignments, exampleRunAssignments, examplePowerAssignments, exampleJetAssignments, examplePitchAssignments, withRunCoverage } from './example-assignments.js';

const gameplayProfile=process.env.GRIDIRON_GAMEPLAY_PROFILE??null;
if(gameplayProfile!==null)resolveGameplayProfile(gameplayProfile);
const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of input) {
  let request;
  try {
    request = JSON.parse(line);
    const start = performance.now();
    let value;
    if(gameplayProfile!==null && request.op.startsWith('lab_'))throw new RangeError('ordinary gameplay profile session cannot execute lab operations');
    if (request.op === 'play') {
      if(request.call?.research_playbook_version)throw new RangeError('research playbook unavailable through game play operation; use lab_play');
      value = simulateAutonomousPlay(request.call,{gameplayProfile});
    }
    else if(request.op==='lab_play'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulateAutonomousPlay(request.call);
    else if(request.op==='lab_play_physical_qb'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulatePhysicalActionScrimmage(request.call);
    else if(request.op==='lab_play_unified_v0'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulateFrozenUnifiedScrimmage(request.call);
    else if(request.op==='lab_play_split'&&request.call?.research_playbook_version==='playbook-lab-v1')value=simulateSplitScrimmage(request.call);
    else if (request.op === 'special_teams') value = simulateAutonomousSpecialTeams(request.call);
    else if (request.op === 'example_assignments') {
      if(!['slant_flat','curls','four_verticals'].includes(request.concept)||!['man','zone'].includes(request.coverage))
        throw new RangeError('concept or coverage not admitted to game play');
      value = exampleAssignments(request.concept, request.coverage, request.direction);
    }
    else if(request.op==='lab_example_assignments')value=exampleAssignments(request.concept,request.coverage,request.direction);
    else if (request.op === 'example_run_assignments') {
      if(request.coverage)throw new RangeError('run shell not admitted to game play');
      value=exampleRunAssignments(request.direction);
    }
    else if (request.op === 'lab_example_run_assignments') value = request.coverage ? withRunCoverage(exampleRunAssignments(request.direction),request.coverage,request.direction) : exampleRunAssignments(request.direction);
    else if (request.op === 'lab_example_power_assignments') value = examplePowerAssignments(request.direction);
    else if (request.op === 'lab_example_jet_assignments') value = exampleJetAssignments(request.direction);
    else if (request.op === 'lab_example_pitch_assignments') value = examplePitchAssignments(request.direction);
    else throw new RangeError('unsupported operation');
    const response = { id: request.id ?? null, ok: true, value, engine_ms: performance.now() - start };
    process.stdout.write(JSON.stringify(response, (_key, v) => ArrayBuffer.isView(v) ? Array.from(v) : v) + '\n');
  } catch (error) {
    process.stdout.write(JSON.stringify({ id: request?.id ?? null, ok: false, error: { name: error.name, message: error.message } }) + '\n');
  }
}
