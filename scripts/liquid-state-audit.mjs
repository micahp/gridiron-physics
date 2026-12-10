// Research audit primitives. Missing evidence is uninstrumented, never a pass.
export function auditCallbacks(expected, audit) {
  const missing=expected.filter(id=>!audit?.coverage?.[id]);
  return {status: !audit || !audit.ticks ? 'uninstrumented' : missing.length || audit.callbackErrors?.length ? 'failed' : 'verified',missing,errors:audit?.callbackErrors??[]};
}
export function auditReplay(actual, replay, baseline) {
  return {status: !actual || !replay || !baseline ? 'uninstrumented' : actual===replay && actual===baseline ? 'verified' : 'failed'};
}
export function auditTransition(record, allowed) {
  if (!record || record.before == null || record.after == null || !allowed) return {status:'uninstrumented'};
  return {status:allowed.some(([a,b])=>a===record.before&&b===record.after)?'verified':'failed'};
}
export function auditObservation(record, authorizedSources) {
  if (!record || !Number.isFinite(record.decision_time) || !Number.isFinite(record.observed_time) || !Number.isFinite(record.delivered_time) || !record.source || !authorizedSources) return {status:'uninstrumented'};
  const problems=[];
  if(record.observed_time>record.delivered_time||record.delivered_time>record.decision_time)problems.push('premature_reaction');
  if(!authorizedSources.includes(record.source))problems.push('privileged_information');
  return {status:problems.length?'failed':'verified',problems,delivery_latency:record.delivered_time-record.observed_time};
}
