const ids = ['K', ...Array.from({ length: 10 }, (_, i) => `C${i}`), 'R',
  ...Array.from({ length: 10 }, (_, i) => `B${i}`)];

export function specialCall({ kind = 'punt', seed = 42, cth = 78, kpw = 70, kac = 70, awr = 70, spd = 76,
  rush = 70, protect = 70, ratingOverrides = {} } = {}) {
  const profiles = Object.fromEntries(ids.map((id) => {
    const unit = id === 'R' ? 'returner' : id.startsWith('C') ? 'coverage'
      : id.startsWith('B') ? 'blocker' : 'specialist';
    const ratings = { SPD: id === 'R' ? spd : 76, ACC: 75, AGI: 75, STR: 68,
      AWR: id === 'R' ? awr : 70, PUR: 75, TAK: 70,
      BSH: id.startsWith('B') || id === 'R' ? rush : 70,
      RBK: 70, IBL: id.startsWith('C') ? protect : 70, CTH: id === 'R' ? cth : 78,
      CAR: 78, BCV: 75, ELU: 75, TRK: 65, PRC: 70,
      KPW: id === 'K' ? kpw : 70, KAC: id === 'K' ? kac : 70 };
    Object.assign(ratings, ratingOverrides[unit] ?? {});
    return [id, { ratings, physics: {} }];
  }));
  return {
    schema_version: 'gridiron.autonomous-special-teams.v1', kind, seed,
    kicking_team: 'A', receiving_team: 'B',
    yardline_100: kind === 'punt' ? 45 : kind === 'field_goal' ? 35 : 65,
    ball_lateral_yards: 26.67,
    lineups: {
      kicking: { [kind === 'punt' ? 'punter' : 'kicker']: 'K', coverage: ids.slice(1, 11) },
      receiving: { returner: 'R', blockers: ids.slice(12) },
    },
    player_profiles: profiles,
  };
}
