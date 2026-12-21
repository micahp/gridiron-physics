// Generic matched scrimmage impact, independent of dispatch and registry pairs.
// No statistical target or automatic adverse-outcome verdict.
export function footballImpact(db) {
  const rows = db.prepare(`SELECT c.workload,c.executor,c.base,c.head,c.id,c.status,c.first_tick_range,c.first_rng_block,
    c.assertions_regressed,eb.meta,eb.metrics bm,eh.metrics hm
    FROM comparisons c
    JOIN executions eb ON eb.workload=c.workload AND eb.label=c.base AND eb.executor=c.executor AND eb.id=c.id AND eb.bare=0
    JOIN executions eh ON eh.workload=c.workload AND eh.label=c.head AND eh.executor=c.executor AND eh.id=c.id AND eh.bare=0
    WHERE c.executor NOT LIKE '%~%' AND eb.status='complete' AND eh.status='complete'
    AND c.status IN ('UNCHANGED','BEHAVIOR_CHANGED')`).all();
  const groups=new Map();
  for(const r of rows) {
    const b=JSON.parse(r.bm),h=JSON.parse(r.hm),meta=JSON.parse(r.meta)??{};
    if(!Number.isFinite(b.yards)||!Number.isFinite(h.yards)) continue;
    const concept=meta.concept??'unknown';
    const key=JSON.stringify([r.workload,r.executor,r.base,r.head,concept]);
    if(!groups.has(key)) groups.set(key,{workload:r.workload,executor:r.executor,base:r.base,head:r.head,concept,pairs:[]});
    groups.get(key).pairs.push({id:r.id,seed:meta.seed??null,b,h,status:r.status,first_tick_range:JSON.parse(r.first_tick_range),first_rng_block:r.first_rng_block,assertions_regressed:JSON.parse(r.assertions_regressed)??[]});
  }
  const metrics=['yards','orbit_episodes','eligible_reach_ticks','offense_td','turnover','tackle_contacts','tackle_attempts','broken_tackles','tackles','blocks_engaged','first_contact_s','fumbles','sack','catch_opportunities','catches','time_to_throw_s'];
  return [...groups.values()].map(({pairs,...g})=>{
    const values=Object.fromEntries(metrics.map(k=>{
      const valid=pairs.filter(p=>[p.b[k],p.h[k]].every(v=>typeof v==='boolean'||Number.isFinite(v)));
      const sum=a=>valid.reduce((s,p)=>s+Number(p[a][k]),0);
      const isMean=['yards','first_contact_s','time_to_throw_s'].includes(k);
      return [k,{n:valid.length,base:valid.length?sum('b')/(isMean?valid.length:1):null,head:valid.length?sum('h')/(isMean?valid.length:1):null}];
    }));
    const witnesses=pairs.filter(p=>p.status==='BEHAVIOR_CHANGED').sort((a,b)=>
      Number(b.b.offense_td!==b.h.offense_td)-Number(a.b.offense_td!==a.h.offense_td)||
      Math.abs(b.h.yards-b.b.yards)-Math.abs(a.h.yards-a.b.yards)||a.id.localeCompare(b.id)).slice(0,3)
      .map(p=>({id:p.id,seed:p.seed,yards:[p.b.yards,p.h.yards],td:[p.b.offense_td,p.h.offense_td],first_contact_role:[p.b.first_contact_role,p.h.first_contact_role],first_tick_range:p.first_tick_range,first_rng_block:p.first_rng_block,assertions_regressed:p.assertions_regressed}));
    return {...g,n:pairs.length,changed:pairs.filter(p=>p.status==='BEHAVIOR_CHANGED').length,metrics:values,witnesses};
  });
}
