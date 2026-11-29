// Simulation-time deadlines, independent of CPU wall time and callback count.
// No catch-up captures at fictitious past positions: at most one real sample
// per tick, advancing the deadline to the next future nominal slot.
export function periodicDue(clock,now,interval){
 if(!Number.isFinite(now)||!Number.isFinite(interval)||interval<=0)throw new RangeError('invalid cognition clock');
 const due=clock.next??now;
 if(now+1e-9<due)return false;
 clock.next=due+(Math.max(0,Math.floor((now-due+1e-9)/interval))+1)*interval;
 return true;
}
export function localDecisionDue(player,now,interval){
 const ai=player.ai;
 ai.localDecisionClock??={};
 if(!periodicDue(ai.localDecisionClock,now,interval))return false;
 ai.lastPhase='local-cadence';
 ai.nextDecision=ai.localDecisionClock.next;
 ai.tickCount=(ai.tickCount??0)+1;
 ai.interruptCount??=0;
 return true;
}
export function elapsedSince(clock,now){
 const elapsed=clock.last==null?0:Math.max(0,now-clock.last);
 clock.last=now;
 return elapsed;
}
