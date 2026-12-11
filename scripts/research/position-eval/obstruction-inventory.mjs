// Read-only obstruction inventory (2026-12-11). Runs the existing full-snap
// panel (duplicate split executions removed) and lists player-player contact
// episodes. Contact pairs come from a shadow copy of World.collide on cloned
// bodies; each tick the shadow's final positions and velocities must match
// the real World, else that tick is reported as unverified. No engine change.
// Usage: node obstruction-inventory.mjs OUT.jsonl [PLAY_FILTER | protection_witness]
// PLAY_FILTER (substring of the play id) runs only matching panel plays on
// both runners and skips the controls; each pushing side then also lists
// its controller intents and decision reasons during the episode.
// Controls: the jet sweep NB/WR2 witness (fresher-view arm must show a
// sustained pin with repeated steering into WR2; the baseline must not).
import { writeFileSync } from 'node:fs';
import { World } from '../../../engine/world.js';
import { RoleMemory, observationVisibility } from '../../../engine/autonomous/perception.js';
import { simulateAutonomousPlay, simulateSplitScrimmage } from '../../../engine/autonomous/simulator.js';
import { buildSampleCall } from '../../../test/autonomous-fixtures.mjs';
import { exampleAssignments, exampleRunAssignments, withRunCoverage } from '../../../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../../../engine/autonomous/formation-alignment.js';
import { buildViewerCall } from '../../../web/autonomous-playbook.js';
import { tracePlay } from '../../liquid-state-native-trace.mjs';

// Diagnostic definitions, not football thresholds.
const SUSTAINED_S = 0.25, GAP_TICKS = 2, INTO_COS = 0.5, MIN_CMD = 1.0, RECOVER_S = 0.5, RECOVER_FRACTION = 0.8;
const FOV = 190 * Math.PI / 180, MEMORY_FRESH_S = 0.6;
const r3 = v => +v.toFixed(3);
const unit = v => { const m = Math.hypot(v.x, v.y); return m > 1e-9 ? { x: v.x / m, y: v.y / m } : null; };

function panelCall([concept, shell, dir, side, seed]) {
  const run = concept === 'inside_zone';
  const call = buildSampleCall({ family: run ? 'run' : 'pass', concept: run ? 'inside_zone' : 'assigned', direction: side,
    snap_type: run ? 'under_center' : 'shotgun', coverage: shell.startsWith('man') ? 'cover_1' : 'cover_3' });
  call.seed = seed; call.play_id = [concept, shell, dir, seed].join(':');
  call.situation = { ...call.situation, offense_direction: dir, yardline_100: dir === 1 ? 45 : 55, legal_placement_version: 'exact-legal-placement-v1' };
  call.research_playbook_version = 'playbook-lab-v1'; call.player_evaluation_mode = 'shared_snapshot'; call.output_mode = 'result_only';
  call.assignments = run ? withRunCoverage(exampleRunAssignments(side), shell, side) : exampleAssignments(concept, shell, side);
  for (const [slot, id] of Object.entries(call.offense.lineup)) call.player_profiles[id].personnel_position = personnelPosition(call.offense.formation, slot);
  return call;
}

// Same pair loop and projection passes as World.collide, on clones.
function shadowCollide(world) {
  const P = world.players.map(p => ({ id: p.id, team: p.team, p: { ...p.p }, v: { ...p.v }, m: p.m, r: p.r, down: p.down, engaged: p.engaged?.id ?? null }));
  const pairs = new Map();
  const add = (a, b, phase) => { const k = [a.id, b.id].sort().join('|'); if (!pairs.has(k)) pairs.set(k, { a: a.id, b: b.id, phase, blocking: a.engaged === b.id || b.engaged === a.id }); };
  for (let i = 0; i < P.length; i++) {
    const a = P[i]; if (a.down) continue;
    for (let j = i + 1; j < P.length; j++) {
      const b = P[j]; if (b.down) continue;
      const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, R = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= R * R) continue;
      add(a, b, 'sweep');
      const d = Math.sqrt(d2), rvx = b.v.x - a.v.x, rvy = b.v.y - a.v.y, rel = Math.hypot(rvx, rvy);
      const h = world.players[i].h;
      const nx = d > 1e-9 ? dx / d : rel > 1e-9 ? -rvx / rel : Math.cos(h), ny = d > 1e-9 ? dy / d : rel > 1e-9 ? -rvy / rel : Math.sin(h);
      const over = R - d, im = 1 / a.m + 1 / b.m;
      a.p.x -= nx * over * (1 / a.m) / im; a.p.y -= ny * over * (1 / a.m) / im;
      b.p.x += nx * over * (1 / b.m) / im; b.p.y += ny * over * (1 / b.m) / im;
      const vn = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny;
      if (vn < 0) { const j2 = -(1 + 0.12) * vn / im; a.v.x -= j2 * nx / a.m; a.v.y -= j2 * ny / a.m; b.v.x += j2 * nx / b.m; b.v.y += j2 * ny / b.m; }
    }
  }
  for (let pass = 0; pass < 8; pass++) {
    let worst = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i]; if (a.down) continue;
      for (let j = i + 1; j < P.length; j++) {
        const b = P[j]; if (b.down) continue;
        const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, d = Math.hypot(dx, dy), depth = a.r + b.r - d;
        if (depth <= .005) continue;
        add(a, b, 'projection'); worst = Math.max(worst, depth);
        const h = world.players[i].h;
        const nx = d > 1e-9 ? dx / d : Math.cos(h), ny = d > 1e-9 ? dy / d : Math.sin(h);
        const sA = b.m / (a.m + b.m), sB = a.m / (a.m + b.m);
        a.p.x -= nx * depth * sA; a.p.y -= ny * depth * sA; b.p.x += nx * depth * sB; b.p.y += ny * depth * sB;
      }
    }
    if (worst <= .005) break;
  }
  return { P, pairs };
}

function run(call, runner, { label, patch = null } = {}) {
  const slots = new Map(['offense', 'defense'].flatMap(team => Object.entries(call[team].lineup).map(([slot, id]) => [id, { team, slot, task: call.assignments?.[team]?.[slot]?.kind ?? null }])));
  const original = World.prototype.collide, readOriginal = RoleMemory.prototype.read, memories = new Set();
  const tickPairs = [], verify = { ticks: 0, unverified: 0 };
  let pending = null;
  World.prototype.collide = function () {
    const shadow = shadowCollide(this);
    const info = [...shadow.pairs.values()].map(x => {
      const A = this.players.find(p => p.id === x.a), B = this.players.find(p => p.id === x.b);
      const wrap = this.wraps.some(w => (w.tackler === A && w.carrier === B) || (w.tackler === B && w.carrier === A));
      const vis = (s, o) => observationVisibility(s, o, this.players, { heading: s.h, fieldOfView: FOV }).visible;
      const known = (s, o) => [...memories].some(m => [...(m.observers.get(s.id)?.values() ?? [])].some(e => {
        const seen = e.memory.lastSeen.get(o.id); return seen && this.t - seen.observedAt <= MEMORY_FRESH_S; }));
      return { ...x, wrap, holder: this.ball.holder?.id ?? null, a_engaged: A.engaged?.id ?? null, b_engaged: B.engaged?.id ?? null,
        a_sees_b: vis(A, B), b_sees_a: vis(B, A), a_knows_b: known(A, B), b_knows_a: known(B, A) };
    });
    const out = original.call(this);
    verify.ticks++;
    const same = shadow.P.every((s, i) => { const p = this.players[i]; return Math.abs(s.p.x - p.p.x) < 1e-9 && Math.abs(s.p.y - p.p.y) < 1e-9 && Math.abs(s.v.x - p.v.x) < 1e-9 && Math.abs(s.v.y - p.v.y) < 1e-9; });
    if (!same) verify.unverified++;
    pending = { verified: same, pairs: info };
    return out;
  };
  RoleMemory.prototype.read = function (observer, target, channel, options) {
    memories.add(this);
    return (patch ?? readOriginal).call(this, observer, target, channel, options, readOriginal);
  };
  const ticks = [];
  let traced;
  try {
    traced = tracePlay(structuredClone(call), runner, { retainTicks: false, compactMemory: true, onTick(row) {
      const t = row.after_physics.time_s;
      const players = Object.fromEntries(row.after_physics.players.map(p => {
        const d = row.decisions.find(x => x.id === p.id);
        const why = d ? row.reasons.slice(d.reason_start, d.reason_end).filter(r => r.player_id === p.id && r.type !== 'role_observation').map(r => r.type) : [];
        return [p.id, { pos: p.position_m, vel: p.velocity_mps, cmd: d?.after.desired_velocity_mps ?? p.desired_velocity_mps,
          strategic: !!d?.strategic_evaluation, down: p.down, ball: p.has_ball, intent: d?.after.ai.assignment ?? null, why,
          engaged: p.engaged_with?.player_ref ?? p.engaged_with ?? null }];
      }));
      ticks.push({ t, before_t: row.before.time_s, contacts: pending?.pairs ?? [], verified: pending?.verified ?? true, players });
      pending = null;
    } });
  } finally { World.prototype.collide = original; RoleMemory.prototype.read = readOriginal; }
  const plain = runner(structuredClone(call));
  const unchanged = JSON.stringify([traced.record.result, traced.record.events]) === JSON.stringify([plain.result, plain.events]);
  return { label, executor: traced.record.diagnostics.scrimmage_kernel ?? 'split', slots, ticks, verify, unchanged, events: traced.record.events };
}

function episodes(execution) {
  const { ticks, slots, events } = execution;
  const dt = ticks.length > 1 ? ticks[1].t - ticks[0].t : 1 / 120;
  const open = new Map(), done = [];
  ticks.forEach((tick, i) => {
    if (tick.before_t < 0) return;
    for (const c of tick.contacts) {
      const k = [c.a, c.b].sort().join('|');
      let e = open.get(k);
      if (e && i - e.last > GAP_TICKS + 1) { done.push(e); e = null; }
      if (!e) { e = { a: c.a, b: c.b, first: i, last: i, n: 0, blocking: false, wrap: false, carrier: false, phases: new Set(), unverified: 0, start: c }; open.set(k, e); }
      e.last = i; e.n++; e.phases.add(c.phase); if (!tick.verified) e.unverified++;
      e.blocking ||= c.blocking; e.wrap ||= c.wrap;
      e.carrier ||= (c.holder === c.a || c.holder === c.b) && slots.get(c.a)?.team !== slots.get(c.b)?.team;
    }
  });
  done.push(...open.values());
  return done.map(e => {
    const t0 = ticks[e.first].before_t, t1 = ticks[e.last].t, duration = t1 - t0;
    // A grip or wrap between the pair inside the episode, or within 0.2 s of its start.
    const engagedSoon = events.some(v => v.type === 'block_engage' && [v.blocker_id, v.defender_id, v.a, v.b].includes(e.a) && [v.blocker_id, v.defender_id, v.a, v.b].includes(e.b) && v.t >= t0 - .05 && v.t <= t1 + .2);
    const tackleEvent = events.some(v => /tackle|sack/.test(v.type) && [v.defender_id, v.carrier_id, v.quarterback_id].includes(e.a) && [v.defender_id, v.carrier_id, v.quarterback_id].includes(e.b) && v.t >= t0 - .05 && v.t <= t1 + .05);
    const kind = e.blocking || engagedSoon ? 'blocking_contact' : e.wrap || e.carrier || tackleEvent ? 'tackling_contact'
      : duration >= SUSTAINED_S ? 'sustained_unengaged' : 'incidental';
    const side = (me, other) => {
      const span = ticks.slice(e.first, e.last + 1), pre = ticks[e.first - 1]?.players[me];
      const into = span.map(tk => { const p = tk.players[me], o = tk.players[other], u = unit({ x: o.pos.x - p.pos.x, y: o.pos.y - p.pos.y }), c = Math.hypot(p.cmd.x, p.cmd.y);
        return { strategic: p.strategic, into: !!u && c > MIN_CMD && (p.cmd.x * u.x + p.cmd.y * u.y) / c > INTO_COS, cmd: c, speed: Math.hypot(p.vel.x, p.vel.y),
          along: c > 1e-9 ? (p.vel.x * p.cmd.x + p.vel.y * p.cmd.y) / c : 0 }; });
      const preSpeed = pre ? Math.hypot(pre.vel.x, pre.vel.y) : null, minSpeed = Math.min(...into.map(x => x.speed));
      const after = ticks.slice(e.last + 1).filter(tk => tk.t - t1 <= RECOVER_S);
      const recovered = preSpeed == null || preSpeed < 1 ? null : after.some(tk => Math.hypot(tk.players[me].vel.x, tk.players[me].vel.y) >= RECOVER_FRACTION * preSpeed);
      const lastInto = [...into].reverse().find(x => x.strategic);
      const steeredAway = into.some(x => x.strategic) && lastInto && !lastInto.into;
      const startA = e.start.a === me;
      const tally = xs => Object.entries(xs.reduce((o, x) => (o[x] = (o[x] ?? 0) + 1, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const own = ticks.slice(e.first, e.last + 1).map(tk => tk.players[me]);
      return { id: me, slot: slots.get(me)?.slot ?? me, team: slots.get(me)?.team ?? null, task: slots.get(me)?.task ?? null,
        into_ticks_share: r3(into.filter(x => x.into).length / into.length), into_strategic: into.filter(x => x.strategic && x.into).length,
        strategic: into.filter(x => x.strategic).length, mean_cmd: r3(into.reduce((s, x) => s + x.cmd, 0) / into.length),
        mean_speed: r3(into.reduce((s, x) => s + x.speed, 0) / into.length), mean_along_cmd: r3(into.reduce((s, x) => s + x.along, 0) / into.length),
        pre_speed: preSpeed == null ? null : r3(preSpeed), speed_loss: preSpeed == null ? null : r3(preSpeed - minSpeed),
        sees_other_at_start: startA ? e.start.a_sees_b : e.start.b_sees_a, knows_other_at_start: startA ? e.start.a_knows_b : e.start.b_knows_a,
        engaged_with_at_start: startA ? e.start.a_engaged : e.start.b_engaged,
        outcome: after.length === 0 ? 'contact_until_end' : recovered === null ? 'slow_before' : recovered ? 'separated_recovered' : 'separated_not_recovered',
        steered_away_before_separation: !!steeredAway,
        intents: tally(own.map(x => x.intent ?? 'none')), reasons: tally(own.flatMap(x => x.why)),
        engaged_elsewhere_share: r3(own.filter(x => x.engaged && x.engaged !== other).length / own.length) };
    };
    const sides = [side(e.a, e.b), side(e.b, e.a)];
    const pusher = sides.filter(s => s.into_ticks_share >= 0.5);
    return { executor: execution.executor, play: execution.label, t0: r3(t0), t1: r3(t1), duration_s: r3(duration), ticks: e.n, kind,
      repeated_steering_into: kind === 'sustained_unengaged' && pusher.some(s => s.into_strategic >= 2),
      pair: [e.a, e.b], phases: [...e.phases], unverified_ticks: e.unverified, sides };
  });
}

const panel = [
  ['inside_zone', 'man', 1, 'right', '10000'], ['inside_zone', 'zone', -1, 'left', '7'],
  ['slant_flat', 'man', 1, 'right', '10000'], ['slant_flat', 'zone_blitz', -1, 'left', '7'],
  ['rb_screen', 'man', 1, 'right', '6000'], ['flood', 'man', 1, 'right', '6001'],
];
const filter = process.argv[3] ?? null;
const executions = [];
// Opt-in controlled protection witness (not part of the panel).
if (filter === 'protection_witness') { const { protectionWitnessCall } = await import('./protection-witness.mjs'); const w = protectionWitnessCall(); executions.push(run(w, simulateSplitScrimmage, { label: w.play_id })); }
for (const c of panel.filter(c => filter !== 'protection_witness' && (!filter || [c[0], c[1], c[2], c[4]].join(':').includes(filter)))) {
  const call = panelCall(c);
  executions.push(run(call, simulateSplitScrimmage, { label: call.play_id }));
  // rb_screen and flood route to split-compatibility on the default runner:
  // identical split executions, so they are run once.
  if (['inside_zone', 'slant_flat'].includes(c[0])) executions.push(run(call, simulateAutonomousPlay, { label: call.play_id }));
}
// Witness controls: jet sweep 1800 right, baseline and fresher NB views from 2.40 s.
const jet = buildViewerCall({ concept: 'jet_sweep', side: 'right', direction: 1, shell: 'man', seed: '1800' });
const NB = jet.defense.lineup.NB;
const fresher = function (observer, target, channel, options = {}, base) {
  if (observer.id === NB && channel.startsWith('run-possession') && this.world.t >= 2.4 - 1e-9) {
    const entry = this.entryFor(observer, channel, options); entry.memory.reactionDelaySeconds = 0;
    for (const o of entry.memory.pending) o.availableAt = o.observedAt;
  }
  return base.call(this, observer, target, channel, options);
};
const controls = filter ? [] : [run(jet, simulateAutonomousPlay, { label: 'jet_sweep:1800:baseline' }), run(jet, simulateAutonomousPlay, { label: 'jet_sweep:1800:fresher', patch: fresher })];

const rows = [], summary = { executions: [], controls: [] };
for (const [list, key] of [[executions, 'executions'], [controls, 'controls']]) for (const x of list) {
  const eps = episodes(x);
  for (const e of eps) rows.push({ set: key, ...e });
  summary[key].push({ play: x.label, executor: x.executor, collide_ticks: x.verify.ticks, unverified_ticks: x.verify.unverified, output_unchanged: x.unchanged,
    episodes: Object.fromEntries(['incidental', 'blocking_contact', 'tackling_contact', 'sustained_unengaged'].map(k => [k, eps.filter(e => e.kind === k).length])),
    repeated_steering_into: eps.filter(e => e.repeated_steering_into).length });
}
writeFileSync(process.argv[2], rows.map(r => JSON.stringify(r)).join('\n') + '\n');
console.log('OBSTRUCTION_SUMMARY ' + JSON.stringify(summary));
