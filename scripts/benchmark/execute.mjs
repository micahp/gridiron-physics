#!/usr/bin/env node
// Execute one frozen workload on one registered revision through one executor.
//   node --import ./scripts/benchmark/preload.mjs scripts/benchmark/execute.mjs \
//     --rev LABEL --workload NAME --out RUN_DIR [--executor dispatch|split|unified]
//     [--shard I/N] [--repeat] [--limit N]
// BENCH_BARE=1 runs without the World and RNG observers (instrumentation check).
// --probe --limit N executes N scenarios only to record the loaded files
// (arm-probe.json); it writes no execution records.
// Output: RUN_DIR/<workload>/<label>@<executor>/part-*.jsonl.gz plus arm.json.
// Resumable: scenarios already present in a part file are skipped. An
// unsupported execution is recorded as such and never retried elsewhere.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { canonical, sha256, readJsonl, writeJson, revision, treeDir, CACHE } from './lib.mjs';
import { verify } from './snapshot.mjs';
import { pursuitObserver } from './pursuit-observer.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]] : a), []));
const BARE = !!process.env.BENCH_BARE;
const rev = revision(args.rev), root = treeDir(rev.sha), executor = args.executor ?? 'dispatch';
const workload = args.workload, inDir = path.join(CACHE, 'inputs', workload);
const provenance = verify(rev.sha);
const [shardI, shardN] = (args.shard ?? '0/1').split('/').map(Number);
const armDir = path.join(path.resolve(args.out), workload, `${rev.label}@${executor}${BARE ? '@bare' : ''}`);
fs.mkdirSync(armDir, { recursive: true });

const scenariosAll = readJsonl(path.join(inDir, 'scenarios.jsonl.gz'));
const shared = fs.existsSync(path.join(inDir, 'shared.json.gz')) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(inDir, 'shared.json.gz')))) : null;
const sharedSha = shared ? sha256(shared) : null;
const done = new Set(fs.readdirSync(armDir).filter((f) => f.startsWith('part-')).flatMap((f) => readJsonl(path.join(armDir, f)).map((r) => r.id)));
let todo = scenariosAll.filter((_, i) => i % shardN === shardI).filter((s) => args.probe || !done.has(s.id));
if (args.limit) todo = todo.slice(0, Number(args.limit));
if (args.ids) { const want = new Set(String(args.ids).split(',')); todo = todo.filter((s) => want.has(s.id)); }

const imp = (f) => import(pathToFileURL(path.join(root, f)).href);
const has = (f) => fs.existsSync(path.join(root, f));
const { World } = await imp('engine/world.js');
const h8 = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

// World observer: a chained hash of the full physical state after every tick,
// kept every BLOCK ticks. Detail mode (detail.mjs) recomputes single ticks.
function observe(block, scenario) {
  const obs = { ticks: 0, chain: '', digest: [], decisions: 0 };
  if (BARE) return { obs, restore() {} };
  const pursuit = workload==='pursuit-panel-v1' ? pursuitObserver(scenario.input.offense.lineup.QB) : null;
  const step = World.prototype.step;
  World.prototype.step = function (dt, ...rest) {
    const r = step.call(this, dt, ...rest);
    pursuit?.step(this);
    const st = canonical([this.t, this.players.map((p) => [p.id, p.p.x, p.p.y, p.v.x, p.v.y, p.h, p.mode, p.hasBall, p.ai?.runnerState ?? null]),
      [this.ball.state, this.ball.holder?.id ?? null, this.ball.x, this.ball.y, this.ball.z, this.ball.vx, this.ball.vy, this.ball.vz], this.events.length]);
    obs.chain = h8(obs.chain + st); obs.ticks++;
    if (obs.ticks % block === 0) obs.digest.push(obs.chain);
    return r;
  };
  return { obs, restore() { World.prototype.step = step; if (obs.ticks % block) obs.digest.push(obs.chain); if(pursuit)obs.pursuit=pursuit.finish(); } };
}

function rngSummary(buf) {
  const n = buf.length / 2, blocks = [], seeds = new Set();
  let chain = '';
  for (let i = 0; i < n; i++) {
    seeds.add(String(buf[2 * i]));
    chain = h8(chain + buf[2 * i] + ':' + buf[2 * i + 1]);
    if ((i + 1) % 64 === 0 || i === n - 1) blocks.push(chain);
  }
  return { observed: !BARE, draws: n, digest: chain || null, blocks, seeds: [...seeds].slice(0, 20), seed_count: seeds.size };
}

// Adapters: one per execution boundary. Each returns { record, executor_actual }.
const ADAPTERS = {
  async autonomous(input) {
    const sim = await imp('engine/autonomous/simulator.js');
    const fn = { dispatch: 'simulateAutonomousPlay', split: 'simulateSplitScrimmage', unified: 'simulateUnifiedScrimmage' }[executor];
    if (!sim[fn]) return { unsupported: `${fn} is not exported at this revision` };
    let record;
    try { record = sim[fn](input); }
    catch (e) { if (executor === 'unified' && /admission|accepts|unified/i.test(e.message)) return { unsupported: 'unified admission: ' + e.message }; throw e; }
    const kernel = record.diagnostics?.scrimmage_kernel ?? null;
    return { record, executor_actual: kernel ? (/unified/.test(kernel) ? `unified:${kernel}` : `split:${kernel}`) : `split:ordinary(no kernel diagnostic)`, kernel };
  },
  // A captured test call, replayed through the same entry point the test used.
  async entry({ entry, input }) {
    const file = entry === 'simulateAutonomousSpecialTeams' ? 'engine/autonomous/special-teams.js' : 'engine/autonomous/simulator.js';
    if (!has(file)) return { unsupported: `no ${file}` };
    const mod = await imp(file);
    if (typeof mod[entry] !== 'function') return { unsupported: `${entry} is not exported at this revision` };
    let record;
    try { record = mod[entry](input); }
    catch (e) { if (/admission|accepts .* only|not supported|unsupported/i.test(e.message)) return { unsupported: `${entry}: ${e.message}` }; throw e; }
    const kernel = record?.diagnostics?.scrimmage_kernel ?? null;
    return { record, executor_actual: `${entry}:${kernel ?? (entry === 'simulateAutonomousSpecialTeams' ? 'special-teams' : 'ordinary')}`, kernel };
  },
  async special(input) {
    if (!has('engine/autonomous/special-teams.js')) return { unsupported: 'no engine/autonomous/special-teams.js' };
    const st = await imp('engine/autonomous/special-teams.js');
    if (!st.simulateAutonomousSpecialTeams) return { unsupported: 'simulateAutonomousSpecialTeams not exported' };
    return { record: st.simulateAutonomousSpecialTeams(input), executor_actual: 'special-teams' };
  },
  async saturday(input) {
    if (!has('web/saturday/football.js')) return { unsupported: 'no web/saturday/football.js (Saturday Playable absent)' };
    const { scrimmage } = await imp('web/saturday/football.js');
    const { play, control } = scrimmage(structuredClone(input.match), input.teams, input.concept, input.shell, input.side, Number(input.seed), input.human);
    while (play.step()) if (input.target && play.time > input.target_after_s) control.target = input.target;
    const r = play.result();
    return { record: { ...r, events: r.events ?? play.events ?? [], trajectory: { roster: play.roster, frames: play.frames } },
      executor_actual: r.diagnostics?.scrimmage_kernel ? `saturday:${r.diagnostics.scrimmage_kernel}` : 'saturday:split' };
  },
  async film(input) {
    const { simulatePlay } = await imp('engine/play.js');
    const { nextBallY } = await imp('engine/game.js');
    const game = structuredClone(shared.game), scenario = game.plays.find((p) => p.id === input.play_id);
    const r = simulatePlay(game, scenario, { ballY: nextBallY(null, scenario) });
    if (!r) return { unsupported: `engine/play.js simulatePlay returns null for play ${input.play_id} (${scenario.type ?? scenario.play_type ?? 'not a simulated scrimmage play'})` };
    return { record: { status: 'complete', result: { end: r.end, score: r.score }, events: r.events, trajectory: { roster: r.roster, frames: r.frames } }, executor_actual: 'film-room:play.js' };
  },
  async playable_game(input) {
    if (!has('web/playable/full-game.js')) return { unsupported: 'no web/playable/full-game.js (Playable full game absent)' };
    const { createFullGame } = await imp('web/playable/full-game.js');
    const { scrimmage, kick, returnKick } = await imp('web/play/football.js');
    const { executorOf } = await imp('web/play/executors.js');
    const g = createFullGame({ ...input });
    const plays = [];
    for (let n = 0; n < 600 && g.m.break !== 'Final'; n++) {
      if (g.m.break) g.resume();
      g.coin();
      if (g.tick(8)) continue;
      const job = g.prepare(g.choices().default);
      let d;
      if (job.kick) {
        if (['kickoff', 'safety_kick', 'punt'].includes(job.kick) && job.m.side === 1) { const r = returnKick(job.m, job.kick, job.power, job.teams, job.seed); while (r.step()); const o = r.result(); d = { executorId: o.executorId, terminal: o.terminal, failure: o.failure, special: o.special, carrier_id: o.carrier_id }; }
        else { const f = kick(job.m, job.kick, job.power, job.teams, job.seed); d = { executorId: f.executorId, terminal: f.terminal, failure: f.failure, special: f.special, carrier_id: f.carrier_id }; }
      } else {
        const s = scrimmage(job.m, job.teams, job.concept, job.shell, job.side, job.seed);
        if (job.m.side === 0 && s.routes.length) s.control.target = s.routes[0];
        while (s.play.step());
        const r = s.play.result();
        d = { executorId: executorOf(r), terminal: r.terminal, possession_team: r.possession_team, pass: r.throw, failure: r.failure, carrier_id: r.carrier_id };
      }
      const label = g.settle(d);
      plays.push({ q: job.m.q, side: job.m.side, kick: job.kick ?? null, concept: job.kick ? null : job.concept, shell: job.kick ? null : job.shell, executor: d.executorId ?? null, terminal: d.terminal ?? null, failure: d.failure ?? null, label });
    }
    const executors = [...new Set(plays.map((p) => p.executor))];
    return { record: { status: g.m.break === 'Final' ? 'complete' : 'incomplete', result: { score: g.m.score ?? null, final: g.m.break === 'Final', plays: plays.length }, events: plays.map((p, i) => ({ type: 'game_play', i, ...p })) },
      executor_actual: 'playable-full-game:' + executors.join('+') };
  },
};

const DIGEST_BLOCK = { playable_game: 240 };
let part = [], partNo = fs.readdirSync(armDir).filter((f) => f.startsWith('part-')).length, n = 0;
const flush = () => {
  if (!part.length) return;
  const f = path.join(armDir, `part-${String(shardI).padStart(2, '0')}-${String(partNo++).padStart(5, '0')}.jsonl.gz`);
  fs.writeFileSync(f + '.tmp', zlib.gzipSync(part.map((r) => canonical(r)).join('\n') + '\n', { level: 6 }));
  fs.renameSync(f + '.tmp', f); part = [];
};
const started = performance.now();
for (const s of todo) {
  const row = { id: s.id, workload, scenario_sha256: s.scenario_sha256, adapter: s.adapter, revision: rev.label, commit: rev.sha, executor_requested: executor, meta: s.meta };
  if (sha256({ adapter: s.adapter, input: s.input, shared: sharedSha }) !== s.scenario_sha256) row.input_mismatch = true;
  const once = async () => {
    globalThis.__gridironRngTrace.length = 0; globalThis.__benchMathRandom = 0;
    const { obs, restore } = observe(DIGEST_BLOCK[s.adapter] ?? 6, s);
    const t0 = performance.now();
    let out, error = null;
    try { out = await ADAPTERS[s.adapter](structuredClone(s.input)); }
    catch (e) { error = String(e.stack ?? e).split('\n').slice(0, 4).join(' | '); }
    finally { restore(); }
    return { out, error, obs, ms: performance.now() - t0, rng: rngSummary(globalThis.__gridironRngTrace), math_random: globalThis.__benchMathRandom };
  };
  const a = await once();
  row.wall_ms = Math.round(a.ms * 10) / 10;
  if (a.error) { row.status = 'execution_failure'; row.error = a.error; }
  else if (a.out.unsupported) { row.status = 'unsupported'; row.unsupported = a.out.unsupported; }
  else {
    const rec = a.out.record;
    row.status = rec.status ?? 'complete';
    row.executor_actual = a.out.executor_actual; row.kernel = a.out.kernel ?? null;
    row.failure = rec.failure ?? null;
    row.result = rec.result ?? null;
    row.reconciliation = rec.diagnostics?.reconciliation ? { ok: rec.diagnostics.reconciliation.ok, problems: rec.diagnostics.reconciliation.problems ?? null } : null;
    row.events = rec.events ?? [];
    row.events_sha256 = sha256(row.events);
    row.result_sha256 = sha256({ result: rec.result ?? null, events: row.events, status: rec.status ?? null, failure: rec.failure ?? null });
    row.trajectory_sha256 = rec.trajectory?.frames ? sha256({ roster: rec.trajectory.roster, frames: rec.trajectory.frames }) : null;
    row.frames = rec.trajectory?.frames?.length ?? null;
    row.outcome_inputs = rec.diagnostics?.outcome_inputs ? (rec.diagnostics.outcome_inputs.length ?? null) : null;
  }
  row.pursuit = a.obs.pursuit ?? null;
  row.ticks = a.obs.ticks; row.tick_digest = a.obs.digest; row.tick_block = DIGEST_BLOCK[s.adapter] ?? 6;
  row.rng = a.rng; row.math_random_calls = a.math_random;
  if (args.repeat && row.result_sha256) {
    const b = await once();
    const again = b.out?.record ? sha256({ result: b.out.record.result ?? null, events: b.out.record.events ?? [], status: b.out.record.status ?? null, failure: b.out.record.failure ?? null }) : null;
    row.repeat = { identical: again === row.result_sha256 && b.obs.digest.at(-1) === a.obs.digest.at(-1) && b.rng.digest === a.rng.digest, result_identical: again === row.result_sha256 };
  }
  if (!args.probe) part.push(row);
  if (part.length >= 50) flush();
  if (++n % 200 === 0) console.error(`${rev.label}@${executor} ${workload} ${n}/${todo.length}`);
}
flush();
const urls = [...(globalThis.__benchLoadedSync ?? [])];
const files = urls.filter((u) => u.startsWith('file://' + root + '/')).map((u) => {
  const rel = u.slice(('file://' + root + '/').length);
  return { path: rel, sha256: sha256(fs.readFileSync(path.join(root, rel))) };
}).sort((x, y) => x.path.localeCompare(y.path));
const foreign = urls.filter((u) => !u.startsWith('file://' + root + '/'));
const armFile = path.join(armDir, args.probe ? 'arm-probe.json' : `arm-${shardI}.json`);
const prior = fs.existsSync(armFile) ? JSON.parse(fs.readFileSync(armFile, 'utf8')) : null;
writeJson(armFile, { schema: 'gridiron.benchmark-arm.v1', revision: rev, provenance, executor_requested: executor, bare: BARE, workload,
  scenario_digest: JSON.parse(fs.readFileSync(path.join(inDir, 'manifest.json'), 'utf8')).scenario_digest, shard: `${shardI}/${shardN}`,
  runtime: { node: process.version, platform: process.platform, arch: process.arch, cpus: (await import('node:os')).cpus().length },
  executed_this_session: n, wall_ms: Math.round(performance.now() - started), peak_rss_kib: process.resourceUsage().maxRSS,
  loaded_engine_files: files.length ? files : prior?.loaded_engine_files ?? [], loaded_engine_digest: files.length ? sha256(files.map((f) => [f.path, f.sha256])) : prior?.loaded_engine_digest ?? null,
  foreign_modules_loaded: foreign, rng_instrumentation: BARE ? 'bare' : globalThis.__benchRngStatus ?? 'engine/rng.js not loaded' });
console.error(`done ${rev.label}@${executor} ${workload} executed=${n} ms=${Math.round(performance.now() - started)}`);
