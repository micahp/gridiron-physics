// Gate A: the only shared executors allowed to decide a play.html outcome.
// Each executor stamps its own result with schema_version; play.html reads
// that stamp as the play's executorId and never assigns one itself.
export const SHARED_EXECUTORS = Object.freeze({
  scrimmage: Object.freeze(['gridiron.autonomous-inside-zone.v1', 'gridiron.autonomous-pass.v1']),
  special: Object.freeze(['gridiron.autonomous-special-teams.v1'])
});

export const executorOf = result => result?.schema_version ?? null;

// A result without a shared executor's stamp is not football this game may
// settle. Throwing makes play.html show its error panel instead of guessing.
export function requireSharedExecutor(r) {
  const kind = r?.special ? 'special' : 'scrimmage';
  if (!SHARED_EXECUTORS[kind].includes(r?.executorId))
    throw Error(`No shared ${kind} executor produced this result (executorId ${JSON.stringify(r?.executorId ?? null)})`);
  return r.executorId;
}
