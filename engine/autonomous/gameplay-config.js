// Named, immutable ordinary scrimmage research profiles. No outcome controls.
export const DEFAULT_GAMEPLAY_PROFILE = 'gameplay-v1-observed-full-lead';
export const GAMEPLAY_PROFILES = Object.freeze({
  'gameplay-v1-ordinal-control': Object.freeze({qbReadPolicy:'ordinal',qbLeadFraction:.75}),
  'gameplay-v1-observed-short-lead': Object.freeze({qbReadPolicy:'observed',qbLeadFraction:.75}),
  [DEFAULT_GAMEPLAY_PROFILE]: Object.freeze({qbReadPolicy:'observed',qbLeadFraction:1}),
});
export function resolveGameplayProfile(id = DEFAULT_GAMEPLAY_PROFILE) {
  if(typeof id !== 'string' || !Object.hasOwn(GAMEPLAY_PROFILES,id))
    throw new RangeError('unsupported gameplay profile: '+String(id));
  return GAMEPLAY_PROFILES[id];
}
