// Compact post-integration diagnostic, matching trace-defender-orbit.mjs.
// Thresholds characterize geometric episodes, not tackle rules.
export function pursuitObserver(qb) {
  const active=new Map();
  const stats={orbit_episodes:0,eligible_reach_ticks:0};
  const finish=(key)=>{
    const r=active.get(key);
    if(r&&r.last-r.start>.4&&Math.abs(r.angle)>Math.PI/2) stats.orbit_episodes++;
    active.delete(key);
  };
  return {
    step(w) {
      const h=w.ball.holder, seen=new Set();
      if(!w.livePlayEnded&&w.ball.state==='held'&&h?.hasBall&&h.id!==qb&&!w.wraps?.length) {
        for(const d of w.players) {
          if(d.team===h.team||d.down||d.engaged||d.stumble>1e-9||(d.ai.missUntil??0)>w.t+1e-8) continue;
          const dx=d.p.x-h.p.x,dy=d.p.y-h.p.y,dist=Math.hypot(dx,dy);
          if(dist>2)continue;
          const key=JSON.stringify([d.id,h.id]),theta=Math.atan2(dy,dx);
          seen.add(key);
          if(dist<=d.r+h.r+.12)stats.eligible_reach_ticks++;
          const prev=active.get(key);
          if(prev&&w.t-prev.last<=.02) {
            prev.angle+=Math.atan2(Math.sin(theta-prev.theta),Math.cos(theta-prev.theta));
            prev.theta=theta;prev.last=w.t;
          }else{finish(key);active.set(key,{start:w.t,last:w.t,theta,angle:0});}
        }
      }
      for(const key of active.keys()) if(!seen.has(key))finish(key);
    },
    finish(){for(const key of active.keys())finish(key);return {...stats};}
  };
}
