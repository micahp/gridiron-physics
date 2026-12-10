import { YD } from '../constants.js';
// A continuous contact is one opportunity. Leaving contact permits a new
// attempt, and other players already in reach must not be starved by the
// nearest player's failed attempt.
export function nextRecoveryAttempt(attempted, candidates) {
  const active = new Set(candidates.map((player) => player.id));
  for (const id of attempted) if (!active.has(id)) attempted.delete(id);
  const candidate = candidates.find((player) => !attempted.has(player.id));
  if (candidate) attempted.add(candidate.id);
  return candidate ?? null;
}


// Conservative body cylinder / ball sphere contact in relative swept planar
// motion. This is physics, not perception or articulated limb geometry.
export function sweptBodyBallContact(from, to, player, previousPosition = player.p) {
  const ax = from.x - previousPosition.x, ay = from.y - previousPosition.y;
  const dx = to.x - player.p.x - ax, dy = to.y - player.p.y - ay;
  const reach = player.r + .11;
  const ceiling = (player.height ?? player.info?.height ?? 1.85) + .11;
  // Intersect the horizontal-contact interval with the vertical-contact
  // interval. Checking height only at closest planar approach misses real
  // contacts earlier or later in the step and misorders simultaneous hits.
  let lo = 0, hi = 1;
  const a = dx * dx + dy * dy;
  const b = 2 * (ax * dx + ay * dy);
  const c = ax * ax + ay * ay - reach * reach;
  if (a <= 1e-12) {
    if (c > 0) return null;
  } else {
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return null;
    const root = Math.sqrt(discriminant);
    lo = Math.max(lo, (-b - root) / (2 * a));
    hi = Math.min(hi, (-b + root) / (2 * a));
  }
  const dz = to.z - from.z;
  if (Math.abs(dz) <= 1e-12) {
    if (from.z < 0 || from.z > ceiling) return null;
  } else {
    const t0 = -from.z / dz, t1 = (ceiling - from.z) / dz;
    lo = Math.max(lo, Math.min(t0, t1));
    hi = Math.min(hi, Math.max(t0, t1));
  }
  if (lo > hi) return null;
  const t = lo, z = from.z + t * dz;
  return { fraction: t, planar_m: Math.hypot(ax + t * dx, ay + t * dy),
    reach_m: reach, z, x: from.x + t * (to.x - from.x), y: from.y + t * (to.y - from.y) };
}

/** Existing forward-pass arm-reach proxy, shared by airborne transfers.
 * Return measured reach evidence only. Eligibility, recognition and possession
 * are decisions of the caller, not of this spatial sensor. */
export function ballCatchGeometry(player,ball){
  if(player.down)return null;
  const planar=Math.hypot(player.p.x-ball.x,player.p.y-ball.y)/YD;
  const reach=1.15+player.r/YD;
  if(planar>reach||ball.z<.35||ball.z>2.75)return null;
  return {planar,reach,ball_z:ball.z};
}
export function receiverAcquisitionChance(player,ballZ,traffic=0){
  const skill=((player.R.CTH??player.R.CAR??70)*.7+(player.R.AWR??60)*.3);
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  return clamp(.9+(skill-70)*.005-traffic*.16-clamp(Math.abs(ballZ-1.6)*.12,0,.2),.35,.97);
}
