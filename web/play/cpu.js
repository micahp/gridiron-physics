// CPU play calling for play.html (spec: CPU play calling). Every function here
// takes only what the CPU could see on the field: the match state, the CPU's
// own call history, what it has watched the opponent run on earlier snaps,
// and the opponent's personnel once it is on the field. None of them takes
// the opponent's current call, so the CPU cannot read it.
import { OFFENSE, DEFENSE } from './playbook.js';
import { FG_LAUNCH, FG_BAR_CLEAR, fieldGoalHeightAtPosts } from '../../engine/autonomous/special-teams.js';
import { YD } from '../../engine/constants.js';

// What each offensive call is for. 'quick' and 'normal' are both ordinary
// passes; 'shot' is a deep call; 'pa' is play-action, which shares the shot
// bucket as the spec's shot/play-action share. The read option is called as
// a run.
export const OFFENSE_ROLE = {
  ace_iz: 'run', ace_power_l: 'run', single_toss: 'run', single_jet: 'run', i_power_r: 'run', goal_power: 'run', dbl_option: 'run',
  ace_oz: 'run', ace_duo: 'run', ace_counter_l: 'run', single_trap: 'run', i_iso: 'run',
  ace_slants: 'quick', trips_stick: 'quick', dbl_spacing: 'quick',
  ace_curls: 'normal', trips_mesh: 'normal', trips_flood: 'normal', dbl_dagger: 'normal', dbl_drive: 'normal', dbl_smash: 'normal',
  ace_verts: 'shot', trips_verts: 'shot', i_te_corner: 'shot', goal_fade: 'shot',
  dbl_hoss: 'quick', dbl_mills: 'normal', ace_outs: 'normal', trips_shallow: 'normal',
  trips_screen: 'screen', ace_pa_cross: 'pa', goal_pa_flat: 'pa'
};

// Spec weights by down and distance: [run, pass, shot, screen]. The spec's
// shot/play-action share is the shot bucket, which holds both. Where it
// splits a share for draws, this playbook has no draw yet, so that share
// goes to the other buckets in proportion rather than to a call that does
// not exist.
const POLICY = [
  { when: (d, y) => d === 1, w: { run: 45, pass: 50, shot: 5 } },
  { when: (d, y) => d === 2 && y <= 3, w: { run: 45, pass: 30, shot: 25 } }, // shot/PA
  { when: (d, y) => d === 2 && y >= 7, w: { run: 25, pass: 65, screen: 10 } }, // 10 screen/draw: screen only, no draw yet
  { when: (d, y) => d === 2, w: { run: 45, pass: 50, shot: 5 } },
  { when: (d, y) => d >= 3 && y <= 2, w: { run: 55, quick: 40, shot: 5 } },
  { when: (d, y) => d >= 3 && y <= 6, w: { run: 15, pass: 70, quick: 15 } },  // 15 pressure-beater: quick game
  { when: (d, y) => d >= 3, w: { run: 5, pass: 85, screen: 10 } }
];
export function offenseWeights(down, toGo) {
  return POLICY.find(p => p.when(down, toGo)).w;
}

const goalToGo = m => 100 - m.x;
// Goal-line package only near the goal or on 3rd/4th and inches; the
// doubles and trips sets are left out inside the 3, where they would not fit.
function eligible(call, m) {
  const left = goalToGo(m), toGo = m.line - m.x;
  if (call.formation === 'goal') return left <= 5 || (m.down >= 3 && toGo <= 1);
  if (call.tag === 'pass' && OFFENSE_ROLE[call.id] === 'shot' && left < 12) return false;
  return true;
}

// Each recent use of a call cuts its weight, so a long game does not lean on
// one play. Memory length follows the difficulty table (Pro: last 6).
export function repeatFactor(id, recent, memory = 6) {
  let f = 1;
  for (const r of recent.slice(-memory)) if (r === id) f *= .35;
  return f;
}

function weighted(items, rand) {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) { if ((r -= w) <= 0) return v; }
  return items.at(-1)[0];
}

// A bucket in the policy and the calls that fill it.
const IN_BUCKET = { run: ['run'], pass: ['quick', 'normal'], quick: ['quick'], shot: ['shot', 'pa'], screen: ['screen'] };

// state: {m, recent} where recent lists the CPU's own earlier offensive calls.
// Each policy bucket's share is split evenly over its eligible calls.
export function offenseShares({ m, recent = [] }) {
  const toGo = Math.max(1, Math.ceil(m.line - m.x));
  const w = offenseWeights(Math.min(m.down, 4), toGo);
  const share = new Map();
  for (const [bucket, weight] of Object.entries(w)) {
    const calls = OFFENSE.filter(c => eligible(c, m) && IN_BUCKET[bucket].includes(OFFENSE_ROLE[c.id]));
    for (const c of calls) share.set(c.id, (share.get(c.id) ?? 0) + weight / calls.length);
  }
  return [...share].map(([id, v]) => [id, v * repeatFactor(id, recent)]);
}
export function cpuOffense(state, rand) { return weighted(offenseShares(state), rand); }

// The defense sees the offense's personnel at the line, the down and distance,
// and what that offense has run on earlier snaps (observed, not chosen).
export function visibleOffense(call) { return { personnel: call.personnel }; }

export function defenseShares({ m, personnel, observed = [], recent = [] }) {
  const front = personnel === '10' || personnel === '11' ? 'nickel_over' : 'base_43_over';
  const toGo = Math.max(1, Math.ceil(m.line - m.x));
  let mix = m.down >= 3 && toGo >= 7 ? { man: 35, zone: 40, blitz: 25 }
    : m.down >= 3 && toGo <= 2 ? { man: 40, zone: 30, blitz: 30 }
    : m.down === 1 ? { man: 30, zone: 55, blitz: 15 }
    : { man: 30, zone: 50, blitz: 20 };
  // Runs the CPU has actually seen push it toward pressure and man.
  const seen = observed.slice(-6);
  if (seen.length >= 3) {
    const runShare = seen.filter(o => o === 'run').length / seen.length;
    mix = { man: mix.man * (1 + runShare / 2), zone: mix.zone * (1 - runShare / 2), blitz: mix.blitz * (1 + runShare) };
  }
  const calls = DEFENSE.filter(d => d.front === front);
  return calls.map(d => [d.id, mix[d.group] / calls.filter(c => c.group === d.group).length * repeatFactor(d.id, recent)]);
}
export function cpuDefense(state, rand) { return weighted(defenseShares(state), rand); }

// The coach's six suggestions for this down and distance. Seats go to each
// kind of call (run, pass, shot; or man, zone, blitz) in proportion to the
// policy's weight on it, best-weighted calls first, so 1st and 10 shows a mix.
export function coachPicks(shares, kindOf, count = 6) {
  const groups = new Map();
  for (const [id, w] of shares) { const k = kindOf(id); if (!groups.has(k)) groups.set(k, []); groups.get(k).push([id, w]); }
  const order = [...groups].map(([k, list]) => ({ list: list.sort((a, b) => b[1] - a[1]), total: list.reduce((s, [, w]) => s + w, 0), taken: 0 }));
  const sum = order.reduce((s, g) => s + g.total, 0), picks = [];
  while (picks.length < Math.min(count, shares.length)) {
    // The group furthest below its fair number of seats takes the next one.
    const g = order.filter(g => g.taken < g.list.length).sort((a, b) => a.taken / (a.total / sum) - b.taken / (b.total / sum) || b.total - a.total)[0];
    picks.push(g.list[g.taken++][0]);
  }
  return picks;
}
export const offenseKind = id => OFFENSE_ROLE[id] === 'run' ? 'run' : OFFENSE_ROLE[id] === 'shot' ? 'shot' : 'pass';
export const defenseKind = id => DEFENSE.find(d => d.id === id).group;

// Longest kick, in yards from the spot of the kick to the posts, that this kicker's average
// launch clears the crossbar by a yard, from the engine's own launch model.
// The CPU kicks at the bottom of its meter band (power .9), so it never
// counts on a better swing than it is sure to get.
export function fieldGoalRange(power = .9) {
  const kpw = Math.max(1, Math.round(99 * (.25 + .75 * power)));
  const speed = FG_LAUNCH.speedAt25 + FG_LAUNCH.speedPerPoint * (kpw - 25);
  let best = 0;
  for (let d = 18; d <= 80; d++)
    if (fieldGoalHeightAtPosts({ x: 0, y: 0, z: .55 }, d * YD, speed, FG_LAUNCH.angleMeanDeg) >= FG_BAR_CLEAR + YD) best = d;
  return best;
}
export const CPU_RANGE = fieldGoalRange();
export const kickDistance = m => Math.round(117 - m.x);

// Spec 4th-down policy: punt unless the go-for-it rules or the kick range say otherwise.
export function cpuFourthDown(m, team = 1) {
  const toGo = m.line - m.x, left = 100 - m.x;
  const diff = m.score[team] - m.score[1 - team];
  const secondHalf = m.q >= 3;
  const late = m.q >= 4 && m.clock <= 300;
  if (m.x > 50 && toGo <= 2 && diff < 0 && secondHalf) return 'go';
  if (left <= 5 && late && diff < 0 && diff >= -8 && !(diff >= -3 && kickDistance(m) <= CPU_RANGE)) return 'go';
  if (kickDistance(m) <= CPU_RANGE) return 'fg';
  return 'punt';
}
