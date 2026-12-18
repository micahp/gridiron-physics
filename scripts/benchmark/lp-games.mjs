#!/usr/bin/env node
// Full games through the LP V1 Complete bridge (research/lp-bridge) on each revision.
//   node scripts/benchmark/lp-games.mjs --out RUN_DIR [--workload W] [--revs L1,L2] [--jobs 1]
// One python process per game; the bridge starts the revision's own
// engine/autonomous/slc-server.js. Records the summary, team and player
// stats, drives and LP's score-quality verdict (recorded, never a stop).
// Full outputs are kept gzipped beside the records, not in git.
// --allow-unverified-snapshot: the snapshots' forecast-evidence flag is not an
// engine property; every game is a research replay.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, execFileSync } from 'node:child_process';
import { REPO, CACHE, gitTreeHash, canonical, sha256, readJsonl, registry, revision, treeDir, writeJson } from './lib.mjs';
import { snapshot } from './snapshot.mjs';
import { freeze } from './freeze.mjs';

const opt = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const W = opt.workload ?? 'lp-bridge-week12-v1', out = path.resolve(opt.out), jobs = Number(opt.jobs ?? 1);
const PY = process.env.LP_PYTHON ?? '/root/envs/lp-py312/bin/python';
const INPUTS = '/root/runs/week-12/v1-complete-inputs-rebuilt-2026-12-16';
// The game hash covers football only: wall time, engine commit and manifest hashes are left out,
// so two engines that play the same game get the same hash.
const NOT_FOOTBALL = new Set(['timing', 'provenance', 'engine_commit', 'gridiron_engine_commit', 'elapsed_wall_seconds', 'engine_ms', 'manifest_sha256']);
const football = (v) => Array.isArray(v) ? v.map(football) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !NOT_FOOTBALL.has(k)).map(([k, x]) => [k, football(x)])) : v;
const gameSha = (r) => sha256(football({ points: r.points, drives: r.drives, stats: r.stats }));
// --rehash: recompute result_sha256 of the stored games without running them again.
if (opt.rehash !== undefined) {
  for (const arm of fs.readdirSync(path.join(out, W))) {
    const bridge = bridgeFor(rev);
  const dir = path.join(out, W, arm);
    for (const f of fs.readdirSync(dir).filter((x) => x.startsWith('part-'))) {
      const row = readJsonl(path.join(dir, f))[0], g = path.join(dir, 'games', row.id.replace(/\W/g, '_') + '.json.gz');
      if (!fs.existsSync(g)) continue;
      row.result_sha256 = gameSha(JSON.parse(zlib.gunzipSync(fs.readFileSync(g))).record ?? {});
      fs.writeFileSync(path.join(dir, f), zlib.gzipSync(canonical(row) + '\n'));
    }
  }
  process.exit(0);
}
await freeze(W);
const scenarios = readJsonl(path.join(CACHE, 'inputs', W, 'scenarios.jsonl.gz'));
const labels = opt.revs ? opt.revs.split(',') : registry().engine_set;
// The bridge loads only engine/ (slc-server.js): identical engine trees run once.
const seen = new Map(), dedupe = [], arms = [];
for (const l of labels) { const p = snapshot(l); if (seen.has(p.trees.engine)) { dedupe.push({ workload: W, executor: 'lp-bridge', label: revision(l).label, runs_as: seen.get(p.trees.engine), shared_tree: p.trees.engine, basis: 'engine tree' }); continue; } seen.set(p.trees.engine, revision(l).label); arms.push(revision(l)); }
const dfile = path.join(out, 'dedupe.json'), prior = fs.existsSync(dfile) ? JSON.parse(fs.readFileSync(dfile, 'utf8')) : [];
writeJson(dfile, [...prior.filter((d) => !(d.workload === W && dedupe.some((x) => x.label === d.label))), ...dedupe]);
const sha = (f) => sha256(fs.readFileSync(f));
// Freeze the caller as well as the engine. Old engines keep the exact original
// benchmark vendor (including its legacy behavior); active runs cannot opt out.
const HISTORICAL_BRIDGE = '6608aa04837a8ce015d9efff841ad4f4fde64f65';
const HISTORICAL_TREE = '0c1422dd1739b72e5303499f38c2f78891d78e7d';
const bridges = new Map();
function bridgeFor(rev) {
  const active = fs.existsSync(path.join(treeDir(rev.sha), 'engine/autonomous/placement-policy.js'));
  const commit = active ? rev.sha : HISTORICAL_BRIDGE;
  if (bridges.has(commit)) return bridges.get(commit);
  const base = path.join(CACHE, 'lp-bridges', commit), cwd = path.join(base, 'research/lp-bridge');
  const tree = active ? execFileSync('git', ['-C', REPO, 'rev-parse', commit + ':research/lp-bridge'], {encoding:'utf8'}).trim() : HISTORICAL_TREE;
  // A detached worktree, not an archive: the bridge records its own commit with `git rev-parse HEAD`.
  if (!fs.existsSync(cwd)) {
    fs.mkdirSync(path.dirname(base), {recursive:true});
    execFileSync('git', ['-C', REPO, 'worktree', 'add', '--detach', base, commit]);
  }
  if (gitTreeHash(cwd) !== tree) throw new Error('LP bridge content mismatch: ' + commit);
  const result = {cwd, commit, tree, mode:active ? 'mandatory_exact' : 'frozen_historical'};
  bridges.set(commit, result);
  return result;
}
const jobsList = arms.flatMap((rev) => scenarios.map((s) => ({ rev, s })));
let i = 0;
async function one({ rev, s }) {
  const bridge = bridgeFor(rev);
  const dir = path.join(out, W, `${rev.label}@lp-bridge`); fs.mkdirSync(path.join(dir, 'games'), { recursive: true });
  const partFile = path.join(dir, `part-${s.id.replace(/\W/g, '_')}.jsonl.gz`);
  if (fs.existsSync(partFile)) {
    const saved = readJsonl(partFile)[0];
    if (saved.bridge_tree === bridge.tree || (!saved.bridge_tree && bridge.mode === 'frozen_historical')) return;
    throw new Error('existing shard has a different caller; use a new output directory: ' + partFile);
  }
  const o = path.join(dir, 'games', s.id.replace(/\W/g, '_') + '.json');
  const args = ['scripts/nfl_sequence/simulate_autonomous_gridiron.py', '--snapshot', path.join(INPUTS, s.input.snapshot), '--game-id', s.input.game_id,
    '--participation-field', path.join(INPUTS, 'participation-field-v4.json'), '--participation-sha256', sha(path.join(INPUTS, 'participation-field-v4.json')),
    '--participation-snap-counts', path.join(INPUTS, 'participation-snap-counts-2026-preweek12.json'), '--participation-snap-counts-sha256', sha(path.join(INPUTS, 'participation-snap-counts-2026-preweek12.json')),
    '--playbook-dir', path.join(INPUTS, 'playbooks'), '--playbook-manifest', path.join(INPUTS, 'playbook-manifest.json'), '--engine-root', treeDir(rev.sha),
    '--rating-profile', path.join(INPUTS, s.input.ratings), '--seed', String(s.input.seed), '--games', '1', '--allow-unverified-snapshot', '--output', o];
  const t0 = Date.now(); let err = '';
  const code = await new Promise((res) => { const c = spawn(PY, args, { cwd: bridge.cwd, env: {...process.env, PYTHONDONTWRITEBYTECODE:'1'} }); c.stdout.on('data', () => {}); c.stderr.on('data', (d) => { err = (err + d).slice(-3000); }); c.on('exit', res); });
  const row = { id: s.id, workload: W, scenario_sha256: s.scenario_sha256, adapter: 'lp_game', revision: rev.label, commit: rev.sha, executor_requested: 'lp-bridge', bridge_commit: bridge.commit, bridge_tree: bridge.tree, placement_policy: bridge.mode, meta: s.meta, wall_ms: Date.now() - t0, exit: code };
  if (fs.existsSync(o)) {
    const d = JSON.parse(fs.readFileSync(o, 'utf8')), r = d.record ?? {};
    row.status = d.summary?.legal_game_complete ? 'complete' : 'incomplete';
    row.executor_actual = `lp-bridge:v1-complete:slc-server@${r.autonomous_input_preflight?.gridiron_engine_commit?.slice(0, 12)}`;
    row.engine_commit_reported = r.autonomous_input_preflight?.gridiron_engine_commit ?? null;
    row.result = { summary: d.summary, accepted: d.accepted, score_quality: d.score_quality, team_stats: r.stats?.team ?? null, drives: (r.drives ?? []).map((x) => ({ team: x.offense_team, plays: x.plays?.length ?? x.plays, points: x.points_scored_on_drive, terminal: x.terminal })), final_quarter: r.final_quarter, overtime: r.overtime };
    row.player_stats = r.stats?.player ?? null;
    row.events = [];
    row.result_sha256 = gameSha(r);
    fs.writeFileSync(o + '.gz', zlib.gzipSync(fs.readFileSync(o))); fs.rmSync(o);
  } else { row.status = 'execution_failure'; row.error = err.split('\n').filter(Boolean).slice(-3).join(' | ').slice(0, 800); }
  fs.writeFileSync(partFile, zlib.gzipSync(canonical(row) + '\n'));
  console.log(`${row.status} ${rev.label} ${s.id} ${Math.round(row.wall_ms / 1000)}s ${row.result?.summary ? `${row.result.summary.away_team} ${row.result.summary.away_points} - ${row.result.summary.home_team} ${row.result.summary.home_points}` : row.error?.slice(0, 200)}`);
}
await Promise.all(Array.from({ length: jobs }, async () => { while (i < jobsList.length) await one(jobsList[i++]); }));
