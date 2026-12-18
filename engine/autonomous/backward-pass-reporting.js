// NFL Guide for Statisticians, Laterals and Aborted Plays. A grounded
// backward pass or one caught by an opponent is a statistical fumble
// charged to the passer. Its legal ball status remains a backward pass.
// These reporting helpers never modify possession, physics or RNG.
import { serializeReturnGeometry } from './field-geometry.js';

export function recordPitchStatFumble(world, passerId, release, spot, trigger) {
  if (world.events.some(e => e.type === 'fumble' && e.ball_status === 'backward_pass')) return;
  if (trigger === 'ground_contact') world.event('pitch_ground_contact', {passer_id: passerId, spot: {x: spot.x, y: spot.y}});
  world.event('fumble', {
    fumbler_id: passerId, forced_by_id: null, ball_status: 'backward_pass',
    statistical_only: true, trigger, ball_spot: {x: spot.x, y: spot.y},
    release_spot: {x: release.x, y: release.y},
  });
}

export function recordPitchStatRecovery(world, passerId, recovery) {
  if (!world.events.some(e => e.type === 'fumble' && e.ball_status === 'backward_pass')) return;
  world.event('fumble_recovery', {
    fumbler_id: passerId, recoverer_id: recovery.player_id, team: recovery.team,
    recovery_spot: recovery.spot, ball_status: 'backward_pass', statistical_only: true,
  });
}

// A later physical fumble may coexist with this earlier statistical fumble;
// preserve this fact under backward_pass even when the legacy singular
// fumble field names the later physical event.
export function pitchStatFumble(events, recovery, terminal, carrierId, direction, possession) {
  const event = events.find(e => e.type === 'fumble' && e.ball_status === 'backward_pass');
  if (!event) return null;
  const laterFumble = events.some(e => e.type === 'fumble' && !e.statistical_only && e.t >= event.t);
  return {
    fumbler_id: event.fumbler_id, forced_by_id: null,
    ball_status: 'backward_pass', statistical_only: true,
    trigger: event.trigger, time: event.t, fumble_spot: event.release_spot,
    detection_spot: event.ball_spot,
    recovery_team: recovery?.team ?? null, recoverer_id: recovery?.player_id ?? null,
    lost: recovery ? recovery.team === 'D' : possession === 'D',
    returner_id: recovery?.player_id ?? null, recovery_spot: recovery?.spot ?? null,
    dead_ball_spot: terminal?.spot ?? null,
    ...(terminal && recovery && !laterFumble && carrierId === recovery.player_id
      ? serializeReturnGeometry({ recoveryX: recovery.spot.x, deadBallX: terminal.spot.x,
        direction, carrierTeam: recovery.team })
      : { return_yards: null, return_displacement_yards: null }),
  };
}
