// Playable controller (owner decision 2026-12-12). The human runs the ball
// after the handoff on the autonomous inside-zone play; the autonomous
// executor runs the other 21 players and resolves every interaction. No game
// loop, physics or tackle resolution of its own: it builds the viewer's call
// and steps the executor's own loop (engine/autonomous-run.js startInsideZone).
import { buildViewerCall } from '../autonomous-playbook.js';
import { validatePlayInput } from '../../engine/autonomous/schema.js';
import { scenarioFromCall, unifiedResearchAdmission, startUnifiedSnap } from '../../engine/autonomous/simulator.js';
import { startInsideZone, createInsideZoneRoster } from '../../engine/autonomous-run.js';
import { createPassRoster } from '../../engine/autonomous/passing.js';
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
  const request = playableCall(setup);
  const call = validatePlayInput(request);
  if (unifiedResearchAdmission(call) === null) {
    let human = null;
    const control = {
      before() {},
      drive(p, world, carrier) {
        if (p.id !== 'O.RB' || carrier !== p || world.ball.holder !== p || world.ball.state !== 'held' || p.down) return;
        const stick = input?.(world.t);
        if (!stick) return;
        const magnitude = Math.hypot(stick.forward, stick.left);
        const scale = magnitude ? Math.min(1, magnitude) / magnitude : 0;
        const dir = call.situation.offense_direction;
        p.dv = { x: dir * stick.forward * scale * p.vmax, y: dir * stick.left * scale * p.vmax };
        if (magnitude > 0.05) p.face = Math.atan2(p.dv.y, p.dv.x);
        if (!human) {
          human = { player_id: p.id, role: p.roleKey, since: world.t };
          world.event('human_control', { player_id: p.id, role: p.roleKey });
        }
      },
    };
    const play = startUnifiedSnap(request, control);
    const result = play.result.bind(play);
    play.result = () => { const r = result(); if (r && human) r.human_control = human; return r; };
    return { call, rosterInfo: createPassRoster(play.config), play, kernel: 'unified-local-possession-v1' };
  }
  const scenario = scenarioFromCall(call);
  if (scenario.kind !== 'run') throw new RangeError('Playable inside zone needs the run executor');
  const rosterInfo = createInsideZoneRoster(scenario.config);
  const play = startInsideZone(scenario.config, input ? { input } : null);
  return { call, rosterInfo, play, kernel: 'split-compatibility' };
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
