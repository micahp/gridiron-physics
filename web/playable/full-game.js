// Playable full game (owner request 2026-12-16). Kickoff through the fourth
// quarter and overtime on the Playable page. No rules or football of its own:
// the rules state is play.html's (web/play/rules.js), the CPU's calls are
// play.html's (web/play/cpu.js), and every play is run by play.html's worker
// (web/play/live.js) on the shared executors. This module only decides which
// play comes next, builds the worker's job, and settles what comes back.
// No DOM, so the same flow runs headless in test/playable-full-game.mjs.
import { match, settle, tickBetween, resolveToss, chooseTry, cpuTry, cpuTimeout, CPU_TEAM } from '../play/rules.js';
import { OFFENSE, DEFENSE, FORMATIONS, offenseCall } from '../play/playbook.js';
import { cpuOffense, cpuDefense, cpuFourthDown, offenseShares, defenseShares, coachPicks, offenseKind, defenseKind, visibleOffense, kickDistance } from '../play/cpu.js';

export const HUMAN = 0;
export const KICK_NAME = { kickoff: 'Kickoff', safety_kick: 'Safety free kick', xp: 'Extra point', two: 'Two-point try', fg: 'Field goal', punt: 'Punt' };
const RETURNS = ['kickoff', 'safety_kick', 'punt'];
const FRONT = { nickel_over: 'Nickel', base_43_over: '4-3' };

/** True when the player's team receives this kick (the returner takes the stick). */
export const humanReturns = (job) => !!job?.kick && RETURNS.includes(job.kick) && job.m.side === CPU_TEAM;

export function createFullGame({ teams = [0, 1], length = 240, seed = null } = {}) {
  let sequence = (seed ?? Math.floor(Math.random() * 4294967296)) >>> 0;
  // play.html's seeded generator (Game.random), so a seed replays the same calls.
  const rand = () => { sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0; return sequence / 4294967296; };
  const g = {
    m: match(length, 'toss'), teams, rand,
    cpuCalls: { offense: [], defense: [] }, humanCalls: [], observed: [], cpuAttack: null, job: null, plays: [],

    /** The coin toss, when one is due. The player's side calls it; the CPU defers at the opening and receives in overtime, as in play.html. */
    coin() {
      const m = g.m;
      if (!m.tossPending) return null;
      const ot = m.q === 5, won = rand() < 0.5;
      if (won) resolveToss(m, HUMAN, 'receive');
      else resolveToss(m, CPU_TEAM, ot ? 'receive' : 'kick');
      return (ot ? 'Overtime toss: ' : 'Coin toss: ') + (won ? 'you won and receive' : ot ? 'CPU won and receives' : 'CPU won and defers, you receive');
    },

    /** Clears a quarter, halftime or two-minute break so play goes on. */
    resume() { if (g.m.break && g.m.break !== 'Final') g.m.break = ''; },

    /** Dead-ball time between plays (rules.js tickBetween). */
    tick(dt) { return tickBetween(g.m, dt); },

    /** The CPU's offensive call for this snap, picked once from the situation alone. */
    attack() { return offenseCall(g.cpuAttack ??= cpuOffense({ m: g.m, recent: g.cpuCalls.offense }, rand)); },

    /** What the player can call now. id strings: 'kick:<kind>', 'try:two', 'off:<call>', 'def:<call>'. */
    choices() {
      const m = g.m, human = m.side === HUMAN;
      if (m.tossPending || (m.break === 'Final')) return { side: 'none', items: [], default: null, title: m.break || 'Coin toss' };
      if (m.pending === 'xp') {
        const items = human ? [{ id: 'kick:xp', label: 'Extra point' }, { id: 'try:two', label: 'Go for two' }] : [{ id: 'kick:xp', label: 'CPU extra point' }];
        return { side: human ? 'kick' : 'watch', items, default: 'kick:xp', title: KICK_NAME.xp };
      }
      if (m.pending && m.pending !== 'two') {
        const label = human ? KICK_NAME[m.pending] : 'Return the ' + KICK_NAME[m.pending].toLowerCase();
        return { side: human ? 'kick' : 'return', items: [{ id: 'kick:' + m.pending, label }], default: 'kick:' + m.pending, title: KICK_NAME[m.pending] };
      }
      if (!human && m.down === 4 && !m.pending) {
        const k = cpuFourthDown(m, CPU_TEAM);
        if (k !== 'go') return { side: k === 'punt' ? 'return' : 'watch', items: [{ id: 'kick:' + k, label: (k === 'punt' ? 'Return the punt' : 'CPU field goal') }], default: 'kick:' + k, title: KICK_NAME[k] };
      }
      const two = m.pending === 'two' ? 'Two-point try · ' : '';
      if (!human) {
        // The player sees the CPU's personnel at the line, as play.html's defense does.
        const attack = g.attack();
        const picks = coachPicks(defenseShares({ m, personnel: visibleOffense(attack).personnel, observed: [], recent: [] }), defenseKind);
        const items = [...picks.map((id) => ({ id, group: 'Coach picks' })), ...DEFENSE.filter((d) => !picks.includes(d.id)).map((d) => ({ id: d.id, group: FRONT[d.front] }))]
          .map(({ id, group }) => { const d = DEFENSE.find((c) => c.id === id); return { id: 'def:' + id, label: d.name + ' (' + FRONT[d.front] + ')', group }; });
        return { side: 'defense', items, default: items[0].id, title: two + 'Defense · CPU in ' + FORMATIONS[attack.formation] + ', ' + attack.personnel + ' personnel' };
      }
      const picks = coachPicks(offenseShares({ m, recent: g.humanCalls }), offenseKind);
      const label = (c) => c.name + ' (' + FORMATIONS[c.formation] + ')';
      const items = [
        ...picks.map((id) => ({ id: 'off:' + id, label: label(offenseCall(id)), group: 'Coach picks' })),
        ...OFFENSE.filter((c) => !picks.includes(c.id)).map((c) => ({ id: 'off:' + c.id, label: label(c), group: c.family === 'run' || c.tag === 'option' ? 'Run' : 'Pass' })),
      ];
      if (!m.pending) items.push({ id: 'kick:punt', label: 'Punt', group: 'Special teams' });
      if (!m.pending && m.x >= 53) items.push({ id: 'kick:fg', label: 'Field goal · ' + kickDistance(m) + ' yd', group: 'Special teams' });
      return { side: 'offense', items, default: items[0].id, title: two + 'Offense' };
    },

    /** Builds live.js's 'prepare' job for a choice (a snapshot of the match goes with it). */
    prepare(choice) {
      const m = g.m;
      if (choice === 'try:two') { chooseTry(m, 'two'); return g.prepare(g.choices().default); }
      const [kind, id] = choice.split(':');
      let concept = 'inside_zone', shell = 'man', side = 'right', kick = null;
      if (kind === 'kick') kick = id;
      else if (kind === 'off') {
        const off = offenseCall(id);
        concept = id; side = off.side;
        shell = cpuDefense({ m, personnel: visibleOffense(off).personnel, observed: g.observed, recent: g.cpuCalls.defense }, rand);
      } else if (kind === 'def') {
        const attack = g.attack();
        concept = attack.id; side = attack.side; shell = id;
      } else throw Error('Unknown call ' + choice);
      // Kick power: play.html's CPU band (.9 to 1) for both teams; no meter here yet.
      const power = 0.9 + rand() * 0.1;
      g.job = { type: 'prepare', m: { ...m }, teams, concept, shell, side, kick, seed: Math.floor(rand() * 4294967296), power, choice };
      return g.job;
    },

    /** Settles live.js's 'end' message (play.html Game.end). Returns the result line. */
    settle(d) {
      const job = g.job, m = g.m;
      if (!job) throw Error('No play to settle');
      g.plays.push({ executorId: d.executorId ?? null, kick: job.kick, concept: job.kick ? null : job.concept, defense: job.kick ? null : job.shell, offense: job.m.side, q: job.m.q, reason: d.terminal?.reason ?? d.failure?.reason ?? null });
      if (!job.kick && job.m.side === HUMAN) { g.observed.push(d.pass ? 'pass' : 'run'); g.humanCalls.push(job.concept); g.cpuCalls.defense.push(job.shell); }
      if (!job.kick && job.m.side === CPU_TEAM) g.cpuCalls.offense.push(job.concept);
      if (!job.kick) g.cpuAttack = null;
      let label = settle(m, d);
      if (m.pending === 'xp' && m.side === CPU_TEAM && !m.break) { chooseTry(m, cpuTry(m)); if (m.pending === 'two') label += ' · CPU goes for two'; }
      else if (cpuTimeout(m)) label += ' · CPU timeout';
      g.job = null;
      return label;
    },
  };
  return g;
}
