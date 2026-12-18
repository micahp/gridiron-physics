// Hands on the ball the quarterback holds. On a play-action fake the engine
// moves the ball out to the back's belly while the quarterback keeps holding it
// (passing.js paRidePose, never past his .45 m reach). These put the arms where
// the ball is: the quarterback's palms on either side of it, and the back's
// arms closed over it, top and bottom, while it sits in his belly.
// All positions are metres; place is { x, z, yaw, scale, ground } as in
// contact.js, ball is the ball centre in world metres [x, height, z].
import { fk } from '../stack/skeleton.js';
import { solveArm, palmPoint } from './ik.js';

const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// The engine holds the quarterback's ball .19 m in front of him at 1.05 m
// (world.js syncHeldBall) and rides it out to at most .45 m on a fake; the
// authored hold pose (game-meshes.js QB_HOLD) puts his hands higher and
// farther out than that. So his palms go to wherever the ball is while he holds
// it in front of him, fading out above FADE_FROM_M..MAX_HEIGHT_M (world
// metres), where the throw's windup and release run, and behind him (windup).
// RIDE_OUT_M marks a ball out past the chest hold, i.e. a play-action ride.
export const RIDE = { FADE_FROM_M: 1.2, MAX_HEIGHT_M: 1.3, FRONT_M: 0.05, RIDE_OUT_M: 0.32, PALM_SPREAD: 0.07, POCKET: 0.09, BELLY: 0.32, INWARD: 5 };

/** World point -> body space of a placed player (inverse of contact.js capsules()). */
export function toBody(place, w) {
  const c = Math.cos(place.yaw), s = Math.sin(place.yaw), k = place.scale || 1, g = place.ground || 0;
  const rx = w[0] - place.x, rz = w[2] - place.z;
  return [(rx * c + rz * s) / k, w[1] / k - g, (-rx * s + rz * c) / k];
}

/** Body point -> world (same as contact.js capsules()). */
export function toWorld(place, b) {
  const c = Math.cos(place.yaw), s = Math.sin(place.yaw), k = place.scale || 1, g = place.ground || 0;
  return [place.x + k * (b[0] * c - b[2] * s), k * (b[1] + g), place.z + k * (b[0] * s + b[2] * c)];
}

function solveBoth(pose, targets, w) {
  const out = { ...pose };
  for (const side of ['R', 'L']) {
    const sol = solveArm(pose, side, { target: targets[side], palmW: w }, 12);
    out['sh' + side] = sol['sh' + side]; out['el' + side] = sol['el' + side];
  }
  return out;
}

/**
 * The holding quarterback's arms: a palm on each side of the ball wherever the
 * engine holds it in front of him (chest hold, play-action ride). Unchanged for
 * a ball above shoulder height (throw) or behind him (windup).
 */
export function qbRideArms(pose, place, ball) {
  const b = toBody(place, ball), h = Math.hypot(b[0], b[2]);
  const w = smooth(b[0] / RIDE.FRONT_M) * smooth((RIDE.MAX_HEIGHT_M - ball[1]) / (RIDE.MAX_HEIGHT_M - RIDE.FADE_FROM_M));
  if (w <= 0 || h < 1e-6) return { pose, weight: 0 };
  // across his body line to the ball
  const ux = b[0] / h, uz = b[2] / h, sp = RIDE.PALM_SPREAD;
  const targets = { R: [b[0] - uz * sp, b[1], b[2] + ux * sp], L: [b[0] + uz * sp, b[1], b[2] - ux * sp] };
  return { pose: { ...solveBoth(pose, targets, w), gripR: 0.6, gripL: 0.6 }, weight: w, targets };
}

/**
 * The back's arms closed over the ball while it rides in his belly (he never
 * holds it): left arm over the top, right arm under it, as in handoffTake.
 */
export function backPocketArms(pose, place, ball) {
  const b = toBody(place, ball), h = Math.hypot(b[0], b[2]);
  if (ball[1] > RIDE.MAX_HEIGHT_M || h > RIDE.BELLY) return { pose, weight: 0 };
  // A ball at his hip, a few cm behind his body line, is still in the pocket;
  // the arms let go over the next 10 cm behind him instead of all at once.
  const w = (1 - smooth((h - (RIDE.BELLY - 0.08)) / 0.08)) * smooth((b[0] + 0.15) / 0.10);
  if (w <= 0) return { pose, weight: 0 };
  // The lower palm sits under the ball and in against his belly: down and
  // toward his body axis (RIDE.INWARD per metre off the axis), still
  // RIDE.POCKET from the ball. Straight under a ball at his hip is past the
  // reach of the arm.
  const k = RIDE.INWARD, n = Math.hypot(k * b[0], 1, k * b[2]), u = [-k * b[0] / n, -1 / n, -k * b[2] / n];
  const targets = { L: [b[0], b[1] + RIDE.POCKET, b[2]], R: [b[0] + u[0] * RIDE.POCKET, b[1] + u[1] * RIDE.POCKET, b[2] + u[2] * RIDE.POCKET] };
  return { pose: { ...solveBoth(pose, targets, w), gripR: 0.2, gripL: 0.2 }, weight: w, targets };
}

/** Palm centres in world metres for a placed pose (for checks). */
export function palmsWorld(pose, place) {
  const J = fk(pose);
  return { R: toWorld(place, palmPoint(J, 'R')), L: toWorld(place, palmPoint(J, 'L')) };
}
