#!/usr/bin/env node
// Fixed-corpus differential replay for the documented center-exchange witness
// change. Existing seeds and assertions are inputs; this tool never selects.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';

const [beforeRootArg, afterRootArg, outputArg] = process.argv.slice(2);
if (!beforeRootArg || !afterRootArg || !outputArg) throw new Error('usage: node scripts/witness/compare-runner-state.mjs BEFORE_ROOT AFTER_ROOT NEW_OUTPUT_DIR');
const roots = { before: resolve(beforeRootArg), after: resolve(afterRootArg) };
const output = resolve(outputArg); mkdirSync(output, { recursive: false });
const corpusDefinition = JSON.parse(readFileSync(new URL('./corpora/runner-state-v1.json', import.meta.url), 'utf8'));
const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const heads = Object.fromEntries(await Promise.all(Object.entries(roots).map(async ([key, root]) => {
  try { return [key, execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()]; }
  catch { return [key, corpusDefinition.historical_change[key]]; }
})));
const head = (root) => heads[Object.keys(roots).find((key) => roots[key] === root)];
const importAt = (root, path) => import(pathToFileURL(resolve(root, path)).href);
const seeds = corpusDefinition.fixed_seeds.map((row) => row.seed);
const gaps = corpusDefinition.scenario_dimensions.run_gap;
const started = performance.now();

async function execute(root, revision, seed, gap) {
  const [{ World }, { exampleRunAssignments }, { simulateAutonomousPlay }, { buildSampleCall }] = await Promise.all([
    importAt(root, 'engine/world.js'), importAt(root, 'engine/autonomous/example-assignments.js'),
    importAt(root, 'engine/autonomous/simulator.js'), importAt(root, 'test/autonomous-fixtures.mjs'),
  ]);
  const call = buildSampleCall({ family: 'run', concept: 'inside_zone', direction: 'right' });
  call.seed = seed; call.assignments = exampleRunAssignments('right'); call.assignments.offense.RB.aiming_gap = gap;
  const callHash = sha(call), tickRows = [], decisionAudit = [];
  const originalStep = World.prototype.step, originalAudit = World.prototype.auditDecision;
  World.prototype.auditDecision = function(type, data) {
    decisionAudit.push({ type, t: this.t, data });
    return originalAudit?.call(this, type, data);
  };
  World.prototype.step = function(dt, ...args) {
    const beforeEvents = this.events.length;
    const result = originalStep.call(this, dt, ...args);
    const state = {
      t: this.t,
      players: this.players.map((p) => [p.id, p.p.x, p.p.y, p.v.x, p.v.y, p.h, p.mode, p.hasBall, p.ai?.runnerState]),
      ball: [this.ball.state, this.ball.holder?.id ?? null, this.ball.x, this.ball.y, this.ball.z, this.ball.vx, this.ball.vy, this.ball.vz],
      events: this.events.slice(beforeEvents),
    };
    tickRows.push({ index: tickRows.length, t: this.t, hash: sha(state), state });
    return result;
  };
  let result;
  const rngStart = globalThis.__gridironRngTrace?.length ?? 0;
  try { result = simulateAutonomousPlay(call); }
  finally { World.prototype.step = originalStep; if (originalAudit === undefined) delete World.prototype.auditDecision; else World.prototype.auditDecision = originalAudit; }
  const transition = result.events.find((e) => e.type === 'runner_state' && e.state === 'open_field');
  const decision = transition && result.events.find((e) => e.type === 'decision' && e.t >= transition.t && e.assignment === 'run in open field');
  const frame = Math.round(.8 * result.trajectory.hz), rb = result.trajectory.roster.findIndex((p) => p.roleKey === 'O.RB');
  const rbYAt08 = Number.isFinite(rb) ? result.trajectory.frames[frame][rb * 6 + 1] : null;
  const summary = {
    revision, seed, gap, call_sha256: callHash,
    scenario: call,
    assertions: {
      eligible_open_field_transition: !!transition,
      runner_y_at_0_8s: rbYAt08,
      open_field_decision_follows_transition: !!decision,
      reconciliation_ok: result.diagnostics.reconciliation.ok === true,
      outcome_inputs_empty: JSON.stringify(result.diagnostics.outcome_inputs) === '[]',
    },
    result: result.result,
    events: result.events,
    event_sha256: sha(result.events),
    rng_draws: (globalThis.__gridironRngTrace ?? []).slice(rngStart),
    rng_draw_sha256: sha((globalThis.__gridironRngTrace ?? []).slice(rngStart)),
    trajectory_sha256: sha({ hz: result.trajectory.hz, roster: result.trajectory.roster, frames: result.trajectory.frames }),
    trajectory: { hz: result.trajectory.hz, roster: result.trajectory.roster, frames: result.trajectory.frames },
    ticks: tickRows,
    decision_audit: decisionAudit,
  };
  // The test's paired-gap assertion is evaluated later for each seed/revision.
  return summary;
}

const executions = [];
for (const [label, root] of Object.entries(roots))
  for (const seed of seeds) for (const gap of gaps) executions.push(await execute(root, head(root), seed, gap));
if (head(roots.before) !== corpusDefinition.historical_change.before || head(roots.after) !== corpusDefinition.historical_change.after)
  throw new Error('checkout revisions do not match the pinned corpus comparison');

const pairs = [];
for (const seed of seeds) {
  for (const revision of ['before', 'after']) {
    const a = executions.find((x) => x.revision === head(roots[revision]) && x.seed === seed && x.gap === gaps[0]);
    const b = executions.find((x) => x.revision === head(roots[revision]) && x.seed === seed && x.gap === gaps[1]);
    const rosterCount = a.scenario.offense?.lineup ? 22 : 0;
    // Keep the original test's exact frame/trajectory assertion explicit.
    const positionDifferenceAt08 = a.assertions.runner_y_at_0_8s !== b.assertions.runner_y_at_0_8s;
    const eligible = a.assertions.eligible_open_field_transition;
    pairs.push({ seed, revision, eligible, gap_changes_trajectory: positionDifferenceAt08,
      test_assertions_pass: eligible && positionDifferenceAt08 && a.assertions.open_field_decision_follows_transition
        && a.assertions.reconciliation_ok && a.assertions.outcome_inputs_empty,
      roster_count: rosterCount });
  }
}

const comparisons = [];
for (const seed of seeds) {
  const before = executions.filter((x) => x.revision === head(roots.before) && x.seed === seed);
  const after = executions.filter((x) => x.revision === head(roots.after) && x.seed === seed);
  for (const gap of gaps) {
    const a = before.find((x) => x.gap === gap), b = after.find((x) => x.gap === gap);
    let firstTick = null;
    const n = Math.min(a.ticks.length, b.ticks.length);
    for (let i = 0; i < n; i++) if (a.ticks[i].hash !== b.ticks[i].hash) { firstTick = { index: i, before_t: a.ticks[i].t, after_t: b.ticks[i].t }; break; }
    const firstEventDifference = (() => {
      const m = Math.min(a.events.length, b.events.length);
      for (let i = 0; i < m; i++) if (sha(a.events[i]) !== sha(b.events[i])) return { index: i, before: a.events[i], after: b.events[i] };
      return a.events.length === b.events.length ? null : { index: m, before: a.events[m] ?? null, after: b.events[m] ?? null };
    })();
    const stateDiff = firstTick && (() => {
      const x = a.ticks[firstTick.index].state, y = b.ticks[firstTick.index].state;
      const players = [];
      for (let i = 0; i < Math.min(x.players.length, y.players.length); i++)
        if (sha(x.players[i]) !== sha(y.players[i])) players.push({ id: x.players[i][0], before: x.players[i], after: y.players[i] });
      return { ball_changed: sha(x.ball) !== sha(y.ball), changed_player_count: players.length,
        first_changed_players: players.slice(0, 3), before_new_event_types: x.events.map((e) => e.type), after_new_event_types: y.events.map((e) => e.type) };
    })();
    const counts = (events) => Object.fromEntries([...new Set(events.map((e) => e.type))].map((type) => [type, events.filter((e) => e.type === type).length]));
    const beforeRandom = a.rng_draws, afterRandom = b.rng_draws;
    const beforeDraws = beforeRandom.map((x) => x.value), afterDraws = afterRandom.map((x) => x.value);
    let firstRandomDivergence = null;
    for (let i = 0; i < Math.min(beforeDraws.length, afterDraws.length); i++)
      if (beforeDraws[i] !== afterDraws[i] || beforeRandom[i].seed !== afterRandom[i].seed) { firstRandomDivergence = { index: i, before: beforeRandom[i], after: afterRandom[i] }; break; }
    if (!firstRandomDivergence && beforeDraws.length !== afterDraws.length)
      firstRandomDivergence = { index: Math.min(beforeDraws.length, afterDraws.length), before: beforeDraws[beforeDraws.length] ?? null, after: afterDraws[afterDraws.length] ?? null };
    const afterPair = pairs.find((x) => x.seed === seed && x.revision === 'after');
    comparisons.push({ seed, gap, before_call_sha256: a.call_sha256, after_call_sha256: b.call_sha256,
      matched_scenario_configuration: a.call_sha256 === b.call_sha256,
      before_event_sha256: a.event_sha256, after_event_sha256: b.event_sha256,
      before_trajectory_sha256: a.trajectory_sha256, after_trajectory_sha256: b.trajectory_sha256,
      first_observed_tick_divergence: firstTick, first_tick_changed_state: stateDiff,
      first_event_divergence: firstEventDifference, event_counts_before: counts(a.events), event_counts_after: counts(b.events),
      before_rng_fingerprint: a.rng_draw_sha256, after_rng_fingerprint: b.rng_draw_sha256,
      before_rng_stream: beforeRandom, after_rng_stream: afterRandom,
      random_draw_count_before: beforeDraws.length, random_draw_count_after: afterDraws.length,
      first_random_stream_divergence: firstRandomDivergence,
      behavior_status: !afterPair.eligible ? 'condition-unexercised-after-change'
        : a.trajectory_sha256 !== b.trajectory_sha256 || a.event_sha256 !== b.event_sha256
          ? 'condition-remains-exercised-behavior-changed' : 'unchanged-on-this-corpus-row' });
  }
}

const report = {
  schema: 'gridiron.behavioral-differential.v1',
  corpus: { id: corpusDefinition.id, seeds, gaps, complete_scenario_configs: true,
    definition_sha256: sha(corpusDefinition), source_test: corpusDefinition.source_test },
  revisions: { before: head(roots.before), after: head(roots.after) },
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  execution_count: executions.length, simulation_count: executions.length, wall_ms: performance.now() - started,
  coverage_frequency_within_fixed_corpus: Object.fromEntries(['before', 'after'].map((revision) => {
    const revisionHead = head(roots[revision]);
    const rows = pairs.filter((row) => row.revision === revision);
    return [revision, { eligible: rows.filter((row) => row.eligible).length, corpus_size: rows.length,
      frequency: `${rows.filter((row) => row.eligible).length}/${rows.length}`, seed_scope: seeds,
      classified_as_selected_historical_corpus_only: true }];
  })),
  pairs, comparisons,
  random_consumption_scope: 'decision audit only; engine RNG calls are not globally instrumented',
};
writeFileSync(resolve(output, 'behavioral-index.json'), JSON.stringify(report, null, 2) + '\n');
const configs = new Map(executions.map((x) => [x.call_sha256, { call_sha256: x.call_sha256, scenario: x.scenario }]));
writeFileSync(resolve(output, 'corpus-configs.json'), JSON.stringify({ schema: 'gridiron.behavior-corpus.v1', configs: [...configs.values()] }, null, 2) + '\n');
writeFileSync(resolve(output, 'execution-traces.jsonl.gz'), gzipSync(executions.map((x) => JSON.stringify(x)).join('\n') + '\n', { level: 9 }));
console.log(JSON.stringify({ ...report, comparisons: comparisons.map((x) => ({ seed: x.seed, gap: x.gap, first_observed_tick_divergence: x.first_observed_tick_divergence, event_changed: x.before_event_sha256 !== x.after_event_sha256, trajectory_changed: x.before_trajectory_sha256 !== x.after_trajectory_sha256 })) }, null, 2));
