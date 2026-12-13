// Panel fixture shared by the position-eval research scripts.
import { buildSampleCall } from '../../../test/autonomous-fixtures.mjs';
import { exampleAssignments, exampleRunAssignments, withRunCoverage } from '../../../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../../../engine/autonomous/formation-alignment.js';

// Same fixture as obstruction-inventory.mjs panelCall.
export function panelCall([concept, shell, dir, side, seed]) {
  const run = concept === 'inside_zone';
  const call = buildSampleCall({ family: run ? 'run' : 'pass', concept: run ? 'inside_zone' : 'assigned', direction: side,
    snap_type: run ? 'under_center' : 'shotgun', coverage: shell.startsWith('man') ? 'cover_1' : 'cover_3' });
  call.seed = seed; call.play_id = [concept, shell, dir, seed].join(':');
  call.situation = { ...call.situation, offense_direction: dir, yardline_100: dir === 1 ? 45 : 55, legal_placement_version: 'exact-legal-placement-v1' };
  call.research_playbook_version = 'playbook-lab-v1'; call.player_evaluation_mode = 'shared_snapshot'; call.output_mode = 'result_only';
  call.assignments = run ? withRunCoverage(exampleRunAssignments(side), shell, side) : exampleAssignments(concept, shell, side);
  for (const [slot, id] of Object.entries(call.offense.lineup)) call.player_profiles[id].personnel_position = personnelPosition(call.offense.formation, slot);
  return call;
}
