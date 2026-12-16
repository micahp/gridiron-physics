#!/usr/bin/env node
// Differential controls for modes not routed through the runner-state adapter.
// Film Room is expected to be unaffected by the Autonomous center-exchange fix;
// Saturday Playable shares the Autonomous executor and is expected to change.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { performance } from 'node:perf_hooks';

const [beforeArg, afterArg, outputArg] = process.argv.slice(2);
if (!beforeArg || !afterArg || !outputArg) throw new Error('usage: node scripts/witness/compare-mode-controls.mjs BEFORE_ROOT AFTER_ROOT NEW_OUTPUT_DIR');
const roots = { before: resolve(beforeArg), after: resolve(afterArg) }, out = resolve(outputArg); mkdirSync(out, { recursive: false });
const sha = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const pinned = { before:'ed9b6728bb9cbd643c00f016989a84a1f65e7dd9', after:'e4aacf92717bcf2e1ff29c975c019633a1db767b' };
const heads = Object.fromEntries(await Promise.all(Object.entries(roots).map(async ([key,r])=>{
  try{return [key,execFileSync('git',['-C',r,'rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()];}
  catch{return [key,pinned[key]];}
})));
const head = (r) => heads[Object.keys(roots).find(key=>roots[key]===r)];
const imp = (r, p) => import(pathToFileURL(resolve(r, p)).href);
const started = performance.now(), runs = [];

async function playRun(root, revision, seed) {
  const [{ World }, { scrimmage }, { match, clubs }] = await Promise.all([
    imp(root, 'engine/world.js'), imp(root, 'web/saturday/football.js'), imp(roots.before, 'web/saturday/football.js'),
  ]);
  const original = World.prototype.step, priorAudit = World.prototype.auditDecision, ticks = [], audit = [];
  World.prototype.auditDecision = function(type, data) { audit.push({ type, t: this.t, data }); return priorAudit?.call(this, type, data); };
  World.prototype.step = function(dt, ...args) {
    const n = this.events.length, r = original.call(this, dt, ...args);
    ticks.push({ t: this.t, state: { players: this.players.map(p => [p.id,p.p.x,p.p.y,p.v.x,p.v.y,p.h,p.mode,p.hasBall]),
      ball: [this.ball.state,this.ball.holder?.id??null,this.ball.x,this.ball.y,this.ball.z,this.ball.vx,this.ball.vy,this.ball.vz],
      events: this.events.slice(n) } });
    return r;
  };
  let play, control, result;
  const matchConfig = match();
  const scenario={match:structuredClone(matchConfig),clubs,teams:[0,1],concept:'slant_flat',shell:'man',side:'right',human:true,target:'O.WR1',target_after_s:.74};
  const rngStart = globalThis.__gridironRngTrace?.length ?? 0;
  try {
    ({ play, control } = scrimmage(matchConfig, [0, 1], 'slant_flat', 'man', 'right', Number(seed), true));
    while (play.step()) if (play.time > .74) control.target = 'O.WR1';
    result = play.result();
  } finally { World.prototype.step = original; if (priorAudit === undefined) delete World.prototype.auditDecision; else World.prototype.auditDecision = priorAudit; }
  const frames = play.frames, events = result.events ?? play.events ?? [];
  const rngDraws = (globalThis.__gridironRngTrace ?? []).slice(rngStart);
  return { mode: 'playable-saturday', revision, seed, scenario, scenario_sha256:sha(scenario),
    result: result.result ?? result, events, event_sha256: sha(events), trajectory_sha256: sha({ roster:play.roster,frames }),
    rng_draw_count:rngDraws.length,rng_draw_sha256:sha(rngDraws),rng_draws:rngDraws,
    tick_hashes: ticks.map(x => sha(x.state)), ticks, audit };
}

async function filmRun(root, revision, fixtureRoot) {
  const [{ World }, { simulatePlay }, { nextBallY }] = await Promise.all([
    imp(root, 'engine/world.js'), imp(root, 'engine/play.js'), imp(root, 'engine/game.js'),
  ]);
  const game = JSON.parse(readFileSync(resolve(fixtureRoot, 'web/data/game.json'), 'utf8'));
  const scenario = game.plays.find(p => p.id === '4018729951469');
  if (!scenario) throw new Error('Film Room direct-snap control play missing from pinned fixture');
  const context={ballY:nextBallY(null,scenario)};
  const original = World.prototype.step, ticks = [];
  World.prototype.step = function(dt, ...args) {
    const n=this.events.length,r=original.call(this,dt,...args);
    ticks.push({t:this.t,state:{players:this.players.map(p=>[p.id,p.p.x,p.p.y,p.v.x,p.v.y,p.h,p.mode,p.hasBall]),ball:[this.ball.state,this.ball.holder?.id??null,this.ball.x,this.ball.y,this.ball.z],events:this.events.slice(n)}});
    return r;
  };
  let result;const rngStart=globalThis.__gridironRngTrace?.length??0;
  try { result = simulatePlay(game, scenario, context); }
  finally { World.prototype.step = original; }
  const rngDraws=(globalThis.__gridironRngTrace??[]).slice(rngStart);
  return { mode:'film-room',revision,scenario_id:scenario.id,scenario,context,scenario_sha256:sha({scenario,context}),fixture_sha256:sha(game),events:result.events,
    result:{end:result.end,score:result.score},event_sha256:sha(result.events),trajectory_sha256:sha({roster:result.roster,frames:result.frames}),
    rng_draw_count:rngDraws.length,rng_draw_sha256:sha(rngDraws),rng_draws:rngDraws,
    tick_hashes:ticks.map(x=>sha(x.state)),ticks };
}

for (const [revision, root] of Object.entries(roots)) {
  for (const seed of ['29','49']) runs.push(await playRun(root, revision, seed));
  runs.push(await filmRun(root, revision, roots.before)); // same historical fixture on both revisions
}
const comparisons=[];
for(const mode of ['playable-saturday','film-room'])for(const key of (mode==='playable-saturday'?['29','49']:['4018729951469'])){
  const a=runs.find(x=>x.mode===mode&&x.revision==='before'&&(mode==='film-room'?x.scenario_id===key:x.seed===key));
  const b=runs.find(x=>x.mode===mode&&x.revision==='after'&&(mode==='film-room'?x.scenario_id===key:x.seed===key));
  const n=Math.min(a.tick_hashes.length,b.tick_hashes.length);let first=null;
  for(let i=0;i<n;i++)if(a.tick_hashes[i]!==b.tick_hashes[i]){first={index:i,before_t:a.ticks[i].t,after_t:b.ticks[i].t};break;}
  const stateDiff=first&&(()=>{const x=a.ticks[first.index].state,y=b.ticks[first.index].state,players=[];
    for(let i=0;i<Math.min(x.players.length,y.players.length);i++)if(sha(x.players[i])!==sha(y.players[i]))players.push({id:x.players[i][0],before:x.players[i],after:y.players[i]});
    return {ball_changed:sha(x.ball)!==sha(y.ball),changed_player_count:players.length,first_changed_players:players.slice(0,3)};})();
  const eventDiff=(()=>{const m=Math.min(a.events.length,b.events.length);for(let i=0;i<m;i++)if(sha(a.events[i])!==sha(b.events[i]))return {index:i,before:a.events[i],after:b.events[i]};
    return a.events.length===b.events.length?null:{index:m,before:a.events[m]??null,after:b.events[m]??null};})();
  const counts=events=>Object.fromEntries([...new Set(events.map(e=>e.type))].map(type=>[type,events.filter(e=>e.type===type).length]));
  const ca=counts(a.events),cb=counts(b.events);
  comparisons.push({mode,key,first_observed_tick_divergence:first,events_changed:a.event_sha256!==b.event_sha256,
    first_tick_changed_state:stateDiff,first_event_divergence:eventDiff,event_counts_before:ca,event_counts_after:cb,
    newly_appearing_event_types:Object.keys(cb).filter(x=>!ca[x]),disappearing_event_types:Object.keys(ca).filter(x=>!cb[x]),
    trajectories_changed:a.trajectory_sha256!==b.trajectory_sha256,
    rng_draw_count_before:a.rng_draw_count,rng_draw_count_after:b.rng_draw_count,
    rng_fingerprint_changed:a.rng_draw_sha256!==b.rng_draw_sha256,
    classification:mode==='film-room'&&a.event_sha256===b.event_sha256&&a.trajectory_sha256===b.trajectory_sha256?'unchanged-negative-control':'behavior-changed'});
}
const report={schema:'gridiron.execution-mode-differential.v1',revisions:{before:head(roots.before),after:head(roots.after)},
  runtime:{node:process.version,platform:process.platform,arch:process.arch},execution_count:runs.length,simulation_count:runs.length,
  wall_ms:performance.now()-started,comparisons,fixture_policy:'Film Room uses the exact same game.json from the before revision on both engines.',
  scope:'Playable is represented by Saturday interactive scrimmage; Film Room by the named historical direct-snap play.'};
writeFileSync(resolve(out,'mode-index.json'),JSON.stringify(report,null,2)+'\n');
writeFileSync(resolve(out,'mode-traces.jsonl.gz'),gzipSync(runs.map(x=>JSON.stringify(x)).join('\n')+'\n',{level:9}));
console.log(JSON.stringify(report,null,2));
