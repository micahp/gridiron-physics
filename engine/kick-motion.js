// One right-footed place-kick leg motion, shared by the field-goal executor
// and the procedural viewer body (web/render.js, web/replay-pose.js). The
// engine finds foot contact with the same leg the viewer draws, so the drawn
// foot is on the ball at the contact time.

// Procedural body leg, metres at a 1.88 m body (render.js buildPlayer).
// Body-local axes: x forward, y up, z toward the player's right.
export const LEG = Object.freeze({ hipY: 0.93, hipSide: 0.11, thigh: 0.46, footX: 0.05, footY: -0.45,
  footHalfL: 0.11, footHalfH: 0.03, footHalfW: 0.05 });
export const BODY_HEIGHT = 1.88;
export const bodyScale = (height) => (height || BODY_HEIGHT) / BODY_HEIGHT;
export const bodyBulk = (mass) => 0.82 + ((mass || 100) - 85) / 260;

/** Swing time from the cocked leg to foot contact. */
export const KICK_SWING_SECONDS = 0.1;
/** Plant (left) leg [hip, knee] through the swing and follow-through. */
export const KICK_PLANT_LEG = Object.freeze([0.15, 0.3]);
// Kicking (right) leg [seconds from contact, hip, knee, lean]. A positive hip
// angle swings the leg forward. Cocked leg, then the foot meets the ball on the
// hold with the knee nearly straight, then the leg rises to about 65 degrees and
// comes back down to run.
const KICK_KEYS = [[-KICK_SWING_SECONDS, -0.55, 1.8, -0.1], [0, 0.6, 0.4, -0.15],
  [0.15, 1.15, 0.35, -0.2], [0.35, 0.45, 1.0, 0], [0.5, 0.1, 0.6, 0.1]];

/** Kicking leg [hip, knee, lean] at `age` seconds from foot contact. */
export function kickLeg(age) {
  if (age <= KICK_KEYS[0][0]) return KICK_KEYS[0].slice(1);
  for (let j = 1; j < KICK_KEYS.length; j++) if (age <= KICK_KEYS[j][0]) {
    const a = KICK_KEYS[j - 1], b = KICK_KEYS[j], u = (age - a[0]) / (b[0] - a[0]);
    // The leg keeps its speed through contact; the follow-through eases.
    const w = a[0] < 0.15 ? u : u * u * (3 - 2 * u);
    return [1, 2, 3].map(c => a[c] + (b[c] - a[c]) * w);
  }
  return KICK_KEYS[KICK_KEYS.length - 1].slice(1);
}

/** Foot box center relative to the hip, in body-local unscaled metres. */
export function footFromHip(hip, knee) {
  const angle = hip - knee, c = Math.cos(angle), s = Math.sin(angle);
  return { x: LEG.thigh * Math.sin(hip) + LEG.footX * c - LEG.footY * s,
    y: -LEG.thigh * Math.cos(hip) + LEG.footX * s + LEG.footY * c };
}

/** Lowest point of a shoe above the body origin, unscaled metres. */
export function shoeBottom(hip, knee) {
  const angle = hip - knee, c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  return LEG.hipY + footFromHip(hip, knee).y - LEG.footHalfL * s - LEG.footHalfH * c;
}

/**
 * Kicking-foot center at `age` seconds from contact, in metres relative to the
 * player's ground position: forward along the heading, up, and to the right.
 * Matches render.js: the body is scaled by height, the hip is set out by bulk,
 * and applyReplayPose lifts the body so the lower shoe is on the turf. That lift
 * is applied in the unscaled field-yard parent, hence the YD factor.
 */
export function kickFootLocal(age, { height, mass } = {}, yd = 0.9144) {
  const [hip, knee] = kickLeg(age);
  const s = bodyScale(height);
  const lift = -Math.min(shoeBottom(hip, knee), shoeBottom(...KICK_PLANT_LEG));
  const f = footFromHip(hip, knee);
  return { forward: s * f.x, up: lift * yd + s * (LEG.hipY + f.y), right: s * LEG.hipSide * bodyBulk(mass) };
}
