// Research-only, explicitly authored identity attributes. Never infer from AWR,
// overall rating, team, past simulated results, or the final score of a game.
import { YD } from '../constants.js';
import { AERO, flyStep, solveLaunch } from '../ball.js';

export const QB_ATTRIBUTE_VERSION = 'qb-attributes-v1';
const frozen = p => Object.freeze(p);
export const QB_DECISION_PROFILES = frozen({
  reactive: frozen({ window: 'static', order: 'utility', lead: .75, adaptive_scan: false }),
  progression: frozen({ window: 'static', order: 'called', lead: .75, adaptive_scan: false }),
  coverage_aware: frozen({ window: 'arrival', order: 'called', lead: .75, adaptive_scan: false }),
  anticipatory: frozen({ window: 'flight', order: 'utility', lead: 1, adaptive_scan: false }),
  field_general: frozen({ window: 'flight', order: 'utility', lead: 1, adaptive_scan: true }),
});

// Initial scoped LV-CLE experiment only. These are provisional film/scouting
// hypotheses, not official player grades. Do not extrapolate to unreviewed QBs.
export const QB_IDENTITY_REGISTRY = frozen({
  '00-0041562': frozen({ name: 'Fernando Mendoza', profile: 'anticipatory',
    evidence: '2026 pre-draft scouting: recognition of leverage and anticipatory placement',
    source: 'https://www.pff.com/news/draft-pff-2026-nfl-draft-guide-fernando-mendoza-indiana',
    status: 'provisional' }),
  '00-0033537': frozen({ name: 'Deshaun Watson', profile: 'progression',
    evidence: '2026 pre-Week-12 analysis: rhythm passing and inconsistent anticipation',
    source: 'https://www.brownsfilmbreakdown.com/p/the-opening-drive-922-the-blueprint',
    status: 'provisional' }),
});

export function resolveQbProfile(name) {
  if (typeof name !== 'string' || !Object.hasOwn(QB_DECISION_PROFILES, name))
    throw new RangeError('unknown QB decision profile: ' + name);
  return QB_DECISION_PROFILES[name];
}
export function registryForExperiment(name) {
  if (name == null) return null;
  if (name !== QB_ATTRIBUTE_VERSION) throw new RangeError('unknown QB attribute experiment: ' + name);
  return QB_IDENTITY_REGISTRY;
}
export function profileForQuarterback(registry, id) {
  if (!registry || !Object.hasOwn(registry, id)) throw new RangeError('unmapped quarterback: ' + id);
  const row = registry[id];
  resolveQbProfile(row?.profile);
  return row.profile;
}

const clamp = (x,a,b) => Math.max(a, Math.min(b,x));
// A positional model, not a probability of an interception. Inputs consist
// exclusively of delivered observations and the quarterback's intended throw.
// Unknown defenders remain unknown. No defensive assignment or current live
// position is consulted. Nominal trajectory has no randomized throw error.
export function evaluatePassingWindow({ from, aim, flight, receiver, defenders, mode }) {
  if (!['static','arrival','flight'].includes(mode)) throw new RangeError('unknown passing window mode');
  const valid = defenders.filter(d => d.estimate && !d.estimate.down && d.estimate.confidence > .08);
  if (!valid.length) return { risk: .45, threats: [], observed_defenders: 0 };
  const target = { x: aim.x, y: aim.y, z: 1.5 };
  const receiverUncertainty = Math.max(0, receiver.uncertaintyMeters ?? 0);
  const threats = [];
  const dx = target.x-from.x, dy=target.y-from.y, len = Math.hypot(dx,dy) || 1e-9;
  // The receiver's own marker is NOT excluded from the lane.
  for (const { id, estimate: e } of valid) {
    const ux=e.position.x-from.x, uy=e.position.y-from.y;
    const along=(ux*dx+uy*dy)/len, perp=Math.abs(ux*dy-uy*dx)/len;
    const radius=YD+receiverUncertainty+e.uncertaintyMeters;
    const staticRisk=along>0.4 && along<len && perp<radius ? (1-perp/radius)*e.confidence : 0;
    threats.push({ id, static_risk:staticRisk, projected_risk:0, closest_m:null, time_s:null });
  }
  const inspect = (ball,t,catchable) => {
    for (let i=0;i<valid.length;i++) {
      const e=valid[i].estimate;
      const row=threats[i];
      // Same generic reach envelope as the live catch geometry, not the
      // defender's hidden rating or future path. Body-tip reach is smaller.
      const reach=(catchable?1.5*YD:.45)+receiverUncertainty+e.uncertaintyMeters;
      const px=e.position.x+e.velocity.x*t, py=e.position.y+e.velocity.y*t;
      const distance=Math.hypot(px-ball.x,py-ball.y);
      const risk=2.4*clamp(1-distance/reach,0,1)*e.confidence;
      if(risk>row.projected_risk){row.projected_risk=risk;row.closest_m=distance;row.time_s=t;}
    }
  };
  if(mode==='arrival') inspect(target,flight,true);
  if(mode==='flight') {
    const velocity=solveLaunch(from,target,flight,AERO.spiral);
    const ball={...from,...velocity};
    const count=Math.max(1,Math.ceil(flight*30)),dt=flight/count;
    for(let i=1;i<=count;i++){
      flyStep(ball,dt,velocity.k);
      // Acquisition is possible on a descending, catch-height ball; early
      // body impacts remain possible, but a high ball is not a planar threat.
      const catchable=ball.vz<=0&&ball.z>=.35&&ball.z<=2.75;
      if(catchable||(ball.z>=0&&ball.z<=1.96))inspect(ball,i*dt,catchable);
    }
  }
  const risk=threats.reduce((sum,t)=>sum+(mode==='static'?t.static_risk:
    mode==='arrival'?Math.max(t.static_risk,t.projected_risk):t.projected_risk),0);
  return { risk, threats, observed_defenders:valid.length };
}

// Called priority is a preference among viable windows, not a forced target.
export function selectQbRead(options, order, profile, threshold) {
  const sorted=[...options].sort((a,b)=>
    (profile.order==='called'?(order.indexOf(a.receiver.slot)-order.indexOf(b.receiver.slot)):0)
    || b.utility-a.utility || order.indexOf(a.receiver.slot)-order.indexOf(b.receiver.slot)
    || a.receiver.id.localeCompare(b.receiver.id));
  return sorted.find(o=>o.utility>threshold)??sorted[0]??null;
}
