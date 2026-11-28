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
export function sweptBodyBallContact(from,to,player,previousPosition=player.p) {
  const ax=from.x-previousPosition.x,ay=from.y-previousPosition.y;
  const bx=to.x-player.p.x,by=to.y-player.p.y;
  const dx=bx-ax,dy=by-ay,denom=dx*dx+dy*dy;
  const t=denom>1e-12?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/denom)):0;
  const planar=Math.hypot(ax+t*dx,ay+t*dy),z=from.z+t*(to.z-from.z);
  const reach=player.r+.11;
  if(planar>reach||z<0||z>(player.height??player.info?.height??1.85)+.11)return null;
  return {fraction:t,planar_m:planar,reach_m:reach,z,x:from.x+t*(to.x-from.x),y:from.y+t*(to.y-from.y)};
}
