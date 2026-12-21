#!/usr/bin/env node
// First-divergence detail for one matched pair, at single-tick resolution.
//   node --import ./scripts/benchmark/preload.mjs scripts/benchmark/detail.mjs \
//     --workload W --base LABEL --head LABEL --id SCENARIO_ID [--executor dispatch] [--out FILE]
// Replays the frozen input on both trees with full per-tick state and reports
// the first differing tick, the players and state fields that differ there,
// the events of that tick, and the first differing RNG draw. The first
// divergence is an observation, not a cause: use intermediate revisions or
// ablations to attribute it.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { readJsonl, revision, treeDir, CACHE, writeJson } from './lib.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const executor = args.executor ?? 'dispatch';
const sc = readJsonl(path.join(CACHE, 'inputs', args.workload, 'scenarios.jsonl.gz')).find((s) => s.id === args.id);
if (!sc) throw new Error(`no scenario ${args.id} in ${args.workload}`);
const sharedFile = path.join(CACHE, 'inputs', args.workload, 'shared.json.gz');
const shared = fs.existsSync(sharedFile) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(sharedFile))) : null;
const FIELDS = ['x', 'y', 'vx', 'vy', 'heading', 'mode', 'hasBall', 'runnerState', 'ai_mode', 'assignment', 'desired_vx', 'desired_vy', 'miss_until', 'engaged'];

async function trace(label) {
  const root = treeDir(revision(label).sha), imp = (f) => import(pathToFileURL(path.join(root, f)).href);
  const { World } = await imp('engine/world.js');
  const ticks = [], audit = [], step = World.prototype.step, oldAudit = World.prototype.auditDecision;
  World.prototype.auditDecision = function(kind, data) { if(/tackle_draw|catch|recovery|contest/.test(kind)) audit.push({t:this.t,kind,...structuredClone(data)}); oldAudit?.call(this,kind,data); };
  World.prototype.step = function (dt, ...rest) {
    const n = this.events.length, r = step.call(this, dt, ...rest);
    ticks.push({ t: this.t, players: Object.fromEntries(this.players.map((p) => [p.id, [p.p.x, p.p.y, p.v.x, p.v.y, p.h, p.mode, p.hasBall, p.ai?.runnerState ?? null, p.ai?.mode ?? null, p.ai?.assignment ?? p.task?.kind ?? null,p.dv?.x??null,p.dv?.y??null,p.ai?.missUntil??null,p.engaged?.id??null]])),
      ball: [this.ball.state, this.ball.holder?.id ?? null, this.ball.x, this.ball.y, this.ball.z], events: this.events.slice(n).map((e) => ({ type: e.type, t: e.t })) });
    return r;
  };
  globalThis.__gridironRngTrace.length = 0;
  let record;
  try {
    const input = structuredClone(sc.input);
    if (sc.adapter === 'autonomous') record = (await imp('engine/autonomous/simulator.js'))[{ dispatch: 'simulateAutonomousPlay', split: 'simulateSplitScrimmage', unified: 'simulateUnifiedScrimmage' }[executor]](input);
    else if (sc.adapter === 'special') record = (await imp('engine/autonomous/special-teams.js')).simulateAutonomousSpecialTeams(input);
    else if (sc.adapter === 'entry') record = (await imp(input.entry === 'simulateAutonomousSpecialTeams' ? 'engine/autonomous/special-teams.js' : 'engine/autonomous/simulator.js'))[input.entry](input.input);
    else if (sc.adapter === 'saturday') {
      const { play, control } = (await imp('web/saturday/football.js')).scrimmage(input.match, input.teams, input.concept, input.shell, input.side, Number(input.seed), input.human);
      while (play.step()) if (input.target && play.time > input.target_after_s) control.target = input.target;
      record = play.result();
    } else if (sc.adapter === 'film') {
      const game = structuredClone(shared.game), p = game.plays.find((x) => x.id === input.play_id);
      record = (await imp('engine/play.js')).simulatePlay(game, p, { ballY: (await imp('engine/game.js')).nextBallY(null, p) });
    } else throw new Error(`detail does not support adapter ${sc.adapter}`);
  } finally { World.prototype.step = step; if(oldAudit) World.prototype.auditDecision=oldAudit; else delete World.prototype.auditDecision; }
  const rng = [];
  for (let i = 0; i < globalThis.__gridironRngTrace.length; i += 2) rng.push([String(globalThis.__gridironRngTrace[i]), globalThis.__gridironRngTrace[i + 1]]);
  return { ticks, rng, audit, events: record?.events ?? [], result: record?.result ?? null };
}

const a = await trace(revision(args.base).label), b = await trace(revision(args.head).label);
const report = { workload: args.workload, id: args.id, executor, base: args.base, head: args.head, ticks: [a.ticks.length, b.ticks.length], scenario_meta: sc.meta };
const physical = x => x && {...x,players:Object.fromEntries(Object.entries(x.players).map(([id,p])=>[id,p.slice(0,10)]))};
const ti = a.ticks.findIndex((x, i) => JSON.stringify(physical(x)) !== JSON.stringify(physical(b.ticks[i] ?? null)));
if (ti >= 0) {
  const x = a.ticks[ti], y = b.ticks[ti] ?? { players: {}, ball: null, events: [] };
  const players = [];
  for (const id of new Set([...Object.keys(x.players), ...Object.keys(y.players)])) {
    const p = x.players[id], q = y.players[id];
    if (JSON.stringify(p) === JSON.stringify(q)) continue;
    const fields = FIELDS.filter((_, k) => JSON.stringify(p?.[k]) !== JSON.stringify(q?.[k])).map((f) => ({ field: f, base: p?.[FIELDS.indexOf(f)] ?? null, head: q?.[FIELDS.indexOf(f)] ?? null }));
    players.push({ id, fields });
  }
  players.sort((m, n) => (m.fields.some((f) => /mode|assignment|runnerState|hasBall/.test(f.field)) ? -1 : 0) - (n.fields.some((f) => /mode|assignment|runnerState|hasBall/.test(f.field)) ? -1 : 0));
  report.first_differing_tick = { index: ti, t: [x.t, y.t ?? null], players_changed: players.length, first_players: players.slice(0, 6), ball: JSON.stringify(x.ball) !== JSON.stringify(y.ball) ? { base: x.ball, head: y.ball } : null,
    events_this_tick: { base: x.events, head: y.events } };
} else report.first_differing_tick = null;
const ri = a.rng.findIndex((d, i) => JSON.stringify(d) !== JSON.stringify(b.rng[i] ?? null));
report.first_differing_rng = ri >= 0 ? { index: ri, base: a.rng[ri] ?? null, head: b.rng[ri] ?? null, draws: [a.rng.length, b.rng.length] } : (a.rng.length === b.rng.length ? null : { index: Math.min(a.rng.length, b.rng.length), draws: [a.rng.length, b.rng.length] });
const ei = a.events.findIndex((e, i) => JSON.stringify(e) !== JSON.stringify(b.events[i] ?? null));
report.first_differing_event = ei >= 0 ? { index: ei, base: a.events[ei] ?? null, head: b.events[ei] ?? null } : null;
const di = a.events.findIndex((e, i) => e.type === 'decision' && JSON.stringify(e) !== JSON.stringify(b.events[i] ?? null));
report.first_differing_decision = di >= 0 ? { index: di, base: a.events[di], head: b.events[di] ?? null } : null;
report.final = { base: a.result, head: b.result };
if(args.at && args.players) {
  const ids=args.players.split(',');
  const times=args.at.split(',').map(Number);
  const checkpoint=(trace,t)=>{
    const tick=trace.ticks.find(x=>x.t>=t-1e-8);
    return tick ? {t:tick.t,players:Object.fromEntries(ids.filter(id=>tick.players[id]).map(id=>[id,Object.fromEntries(FIELDS.map((f,i)=>[f,tick.players[id][i]]))]))} : null;
  };
  report.checkpoints=times.map(t=>({requested_t:t,base:checkpoint(a,t),head:checkpoint(b,t)}));
}

// Preserve relevant opportunity and resolution evidence, not just positional
// divergence or an event-list index (which can shift when an event is inserted).
const relevant = e => /tackle|broken_tackle|block_engage|block_release|pull_complete|touchdown|fumble|sack|catch|throw/.test(e.type);
report.interaction_events = {base:a.events.filter(relevant),head:b.events.filter(relevant)};
report.resolution_audit = {base:a.audit.filter(e=>/tackle_draw|catch|recovery|contest/.test(e.kind)),head:b.audit.filter(e=>/tackle_draw|catch|recovery|contest/.test(e.kind))};

if (args.out) writeJson(args.out, report); else console.log(JSON.stringify(report, null, 2));
