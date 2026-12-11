// Controlled protection witness (2026-12-11). LABEL: controlled, not a
// playbook call. No existing admitted scenario holds the ball long, so the
// defensive call is changed, never the QB logic: four verticals (existing
// example routes, RB and five OL block) against man coverage with WR1, WR2
// and WR3 each covered by two defenders, MLB on the TE, and a four-man rush.
// Routed to the split executor (unified admission is unchanged).
import { exampleAssignments } from '../../../engine/autonomous/example-assignments.js';
import { panelCall } from './panel-call.mjs';

export function protectionWitnessCall(dir = 1, side = 'right', seed = '7') {
  const call = panelCall(['slant_flat', 'man', dir, side, seed]);
  call.assignments = exampleAssignments('four_verticals', 'man', side);
  Object.assign(call.assignments.defense, { MLB: { kind: 'man', target_slot: 'TE' }, WLB: { kind: 'man', target_slot: 'WR3' },
    SS: { kind: 'man', target_slot: 'WR2' }, FS: { kind: 'man', target_slot: 'WR1' } });
  call.play_id = `protection_witness:four_verticals_double_man:${dir}:${seed}`;
  call.research_label = 'controlled_protection_witness';
  return call;
}
