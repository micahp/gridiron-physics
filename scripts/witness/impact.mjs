#!/usr/bin/env node
// Conservative static impact map. It identifies candidate tests; it does not
// replace replaying witnesses on the candidate revision.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, relative, extname, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '../..');
const [base, head = 'HEAD'] = process.argv.slice(2);
if (!base) throw new Error('usage: node scripts/witness/impact.mjs BASE [HEAD]');
const changed = execFileSync('git', ['diff', '--name-only', `${base}...${head}`], { cwd: root, encoding: 'utf8' })
  .trim().split(/\r?\n/).filter(Boolean);
const testFiles = [];
function walk(dir) {
  for (const entry of readdirSync(resolve(root, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(path);
    else if (['.mjs', '.js', '.py', '.sh'].includes(extname(entry.name))) testFiles.push(path);
  }
}
walk('test');
const localImports = /(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g;
function resolveImport(from, specifier) {
  if (!specifier.startsWith('.')) return null;
  const basePath = resolve(root, dirname(from), specifier);
  for (const candidate of [basePath, `${basePath}.js`, `${basePath}.mjs`, `${basePath}.json`, resolve(basePath, 'index.js')])
    if (existsSync(candidate)) return relative(root, candidate);
  return null;
}
function closure(entry, seen = new Set()) {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  if (!existsSync(resolve(root, entry)) || !/\.(?:m?js)$/.test(entry)) return seen;
  const source = readFileSync(resolve(root, entry), 'utf8');
  for (const match of source.matchAll(localImports)) {
    const dep = resolveImport(entry, match[1]);
    if (dep) closure(dep, seen);
  }
  return seen;
}
const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const commands = new Map(testFiles.map((file) => [file, []]));
for (const [name, command] of Object.entries(packageJson.scripts ?? {})) if (name.startsWith('test'))
  for (const file of testFiles) if (command.includes(file)) commands.get(file).push(name);
const impacts = testFiles.map((file) => {
  const deps = closure(file);
  const overlap = [...deps].filter((dep) => changed.includes(dep));
  return overlap.length ? { test: file, changed_dependencies: overlap, test_commands: commands.get(file) } : null;
}).filter(Boolean);
console.log(JSON.stringify({
  schema: 'gridiron.witness-impact.v1', base, head,
  changed_files: changed,
  static_candidates: impacts,
  evaluated_tests: [],
  limitation: 'Static import impact only. No tests or witness seeds were replayed by this report.',
}, null, 2));
