// Playable controller (owner decision 2026-12-12). The human runs the ball
// after the handoff on the autonomous inside-zone play; the autonomous
// executor runs the other 21 players and resolves every interaction. No game
// loop, physics or tackle resolution of its own: it builds the viewer's call
// and steps the executor's own loop (engine/autonomous-run.js startInsideZone).
import { buildViewerCall } from '../autonomous-playbook.js';
import { validatePlayInput } from '../../engine/autonomous/schema.js';
import { scenarioFromCall, unifiedResearchAdmission } from '../../engine/autonomous/simulator.js';
import { startInsideZone, createInsideZoneRoster } from '../../engine/autonomous-run.js';
import { DT, REC_HZ } from '../../engine/constants.js';

export { DT, REC_HZ };
export const PLAYABLE_VERSION = 'gridiron.playable.inside-zone.v1';

/** Same call the autonomous playbook viewer runs for inside zone. */
export function playableCall(setup = {}) {
  return buildViewerCall({ front: 'base_43_over', ...setup, concept: 'inside_zone', personnel: '11' });
}

/**
 * Start one snap. input(t) returns the carrier stick { forward, left } in
 * -1..1 (offense frame), or null for no human input at that tick.
 */
export function startPlayableSnap(setup = {}, input = null) {
  const call = validatePlayInput(playableCall(setup));
  // The viewer runs admitted nickel calls on the unified executor. Only the
  // split run executor is steppable so far: fail closed rather than run a
  // different executor than the viewer for the same call.
  if (unifiedResearchAdmission(call) === null) throw new RangeError('Playable: this call runs on the unified executor, which is not steppable yet');
  const scenario = scenarioFromCall(call);
  if (scenario.kind !== 'run') throw new RangeError('Playable inside zone needs the run executor');
  const rosterInfo = createInsideZoneRoster(scenario.config);
  const play = startInsideZone(scenario.config, input ? { input } : null);
  return { call, rosterInfo, play };
}

/**
 * Wrap a live stick so every value the engine uses is logged with its tick
 * time. replayInput(log) feeds the same values back at the same ticks.
 */
export function recordingInput(read) {
  const log = [];
  let last = null;
  const input = (t) => {
    const s = read();
    const v = s ? { forward: s.forward, left: s.left } : null;
    if (JSON.stringify(v) !== JSON.stringify(last)) { log.push({ t, stick: v }); last = v; }
    return v;
  };
  return { input, log };
}

export function replayInput(log) {
  let i = -1;
  return (t) => {
    while (i + 1 < log.length && log[i + 1].t <= t + 1e-9) i++;
    return i >= 0 ? log[i].stick : null;
  };
}

/** Run a snap to the whistle with a scripted input (tests and replays). */
export function runPlayableSnap(setup = {}, input = null) {
  const snap = startPlayableSnap(setup, input);
  while (snap.play.step());
  return { ...snap, result: snap.play.result() };
}
