#!/usr/bin/env node
// Static inventory for seed and witness coverage. This deliberately reports
// candidates instead of claiming that a text match proves a test is random.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '../..');
function walk(dir) {
  return readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return walk(path);
    return ['.mjs', '.js', '.py', '.sh'].includes(extname(entry.name)) ? [path] : [];
  });
}
const tracked = walk('test').sort();
const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const commandRefs = new Map(tracked.map((file) => [file, []]));
for (const [name, command] of Object.entries(packageJson.scripts ?? {})) {
  if (!name.startsWith('test')) continue;
  for (const file of tracked) if (command.includes(file.replaceAll('\\', '/'))) commandRefs.get(file).push(name);
}

const rows = tracked.map((file) => {
  const source = readFileSync(resolve(root, file), 'utf8');
  const seedLines = [];
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    if (/\bseed\b|\.seed\b|seed=|FIND_SEEDS/i.test(line)) seedLines.push({ line: index + 1, text: line.trim().slice(0, 240) });
  }
  const rngApi = /Math\.random|randomInt|\bcreateRng\b|from\s+['"][^'"]*\/rng(?:\.js)?['"]/.test(source);
  const seedAssigned = /(?:\.seed\s*=|\bseed\s*[:=])/.test(source);
  const seedValues = [...source.matchAll(/\bseed\s*[:=]\s*['"]?([A-Za-z0-9_-]+)/gi)]
    .map((match) => match[1]).filter((value) => !['seed', 'undefined', 'null'].includes(value));
  const engineImports = [...source.matchAll(/from\s+['"]([^'"]*engine\/[^'"]+)['"]/g)].map((m) => m[1]);
  const executors = [];
  if (/startUnifiedSnap|unified-local-possession|unified/i.test(source)) executors.push('unified');
  if (/startInsideZone|split-compatibility|inside-zone|simulateAutonomousPlay/i.test(source)) executors.push('autonomous-or-split');
  if (/runViewerPlay|film-room|simulatePlay/i.test(source)) executors.push('film-room-or-viewer');
  if (/playable/i.test(file + source.slice(0, 2000))) executors.push('playable');
  const seedStatus = rngApi || seedAssigned ? 'likely-seed-dependent' : seedLines.length ? 'seed-reference-review' : 'no-seed-reference-found';
  const history = seedStatus === 'no-seed-reference-found' ? [] : execFileSync('git',
    ['log', '--all', '-n', '8', '--format=%H%x09%s', '--', file], { cwd: root, encoding: 'utf8' })
    .trim().split(/\r?\n/).filter(Boolean).map((line) => {
      const [commit, ...subject] = line.split('\t');
      return { commit, subject: subject.join('\t') };
    });
  return {
    path: file,
    seed_status: seedStatus,
    seed_reference_count: seedLines.length,
    seed_references: seedLines,
    candidate_seed_values: [...new Set(seedValues)],
    recent_revision_history: history,
    direct_rng_api: rngApi,
    imports_engine_code: engineImports.length > 0,
    engine_imports: [...new Set(engineImports)].sort(),
    executor_candidates: [...new Set(executors)],
    test_commands: commandRefs.get(file),
    manual_metadata_required: seedStatus !== 'no-seed-reference-found',
    metadata_gaps: seedStatus === 'no-seed-reference-found' ? [] : [
      'mechanism', 'required_conditions', 'expected_assertions', 'current_witness_seeds',
      'alternative_witness_seeds', 'formation_play_personnel', 'mechanism_dependencies',
      'historical_revision_results',
    ],
  };
});

const report = {
  schema: 'gridiron.witness-inventory.v1',
  source_commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  tracked_test_files: rows.length,
  totals: {
    likely_seed_dependent: rows.filter((r) => r.seed_status === 'likely-seed-dependent').length,
    seed_reference_review: rows.filter((r) => r.seed_status === 'seed-reference-review').length,
    no_seed_reference_found: rows.filter((r) => r.seed_status === 'no-seed-reference-found').length,
    directly_listed_by_test_command: rows.filter((r) => r.test_commands.length).length,
    unlisted_from_package_test_commands: rows.filter((r) => !r.test_commands.length).length,
  },
  classification_note: 'Static candidates only. Review each row; absence of a text match does not prove determinism.',
  tests: rows,
};

const format = process.argv.includes('--markdown') ? 'markdown' : 'json';
if (format === 'json') console.log(JSON.stringify(report, null, 2));
else {
  console.log(`# Witness inventory (${report.source_commit.slice(0, 8)})\n`);
  console.log(`Tracked test files: ${report.tracked_test_files}`);
  for (const [key, value] of Object.entries(report.totals)) console.log(`- ${key.replaceAll('_', ' ')}: ${value}`);
  console.log('\n| Test | Seed classification | Executor candidates | Test commands |');
  console.log('|---|---|---|---|');
  for (const row of rows) console.log(`| \`${row.path}\` | ${row.seed_status} | ${row.executor_candidates.join(', ') || 'unknown'} | ${row.test_commands.join(', ') || 'unlisted'} |`);
}
