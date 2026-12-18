#!/usr/bin/env node
// Extract registered revisions into immutable source trees and record their
// provenance. Usage: node scripts/benchmark/snapshot.mjs LABEL_OR_SHA...
// Trees: $BENCH_CACHE/trees/<sha>/ (engine, web, test, scripts, top-level html/json), data/ links to a
// shared extraction keyed by the data tree hash. .bench-provenance.json holds
// git tree hashes so a copied tree is verified by content, never by its name.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { REPO, CACHE, gitTreeHash, revision, treeDir, writeJson } from './lib.mjs';

const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const SOURCE_DIRS = ['engine', 'web', 'test', 'scripts'];

export function snapshot(ref) {
  const rev = revision(ref), sha = rev.sha, dir = treeDir(sha);
  if (git('rev-parse', `${sha}^{commit}`) !== sha) throw new Error(`cannot resolve ${sha}`);
  if (fs.existsSync(path.join(dir, '.bench-provenance.json'))) return verify(sha);
  const tmp = dir + '.partial';
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const top = git('ls-tree', '--name-only', sha).split('\n').filter((f) => SOURCE_DIRS.includes(f) || /\.(html|json)$/.test(f));
  execFileSync('bash', ['-c', `git -C "$1" archive "$2" -- "\${@:4}" | tar -x -C "$3"`, '_', REPO, sha, tmp, ...top]);
  const dataTree = git('rev-parse', `${sha}:data`);
  const dataDir = path.join(CACHE, 'data', dataTree);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir + '.partial', { recursive: true });
    execFileSync('bash', ['-c', `git -C "$1" archive "$2" data | tar -x -C "$3" --strip-components=1`, '_', REPO, sha, dataDir + '.partial']);
    fs.renameSync(dataDir + '.partial', dataDir);
  }
  fs.symlinkSync(path.relative(tmp, dataDir), path.join(tmp, 'data'));
  const prov = { schema: 'gridiron.benchmark-tree.v1', label: rev.label, commit: sha, commit_date: git('log', '-1', '--format=%cI', sha),
    subject: git('log', '-1', '--format=%s', sha), root_tree: git('rev-parse', `${sha}^{tree}`), data_tree: dataTree,
    trees: Object.fromEntries(SOURCE_DIRS.map((d) => [d, git('rev-parse', `${sha}:${d}`)])) };
  writeJson(path.join(tmp, '.bench-provenance.json'), prov);
  fs.renameSync(tmp, dir);
  return verify(sha);
}

/** Recompute git tree hashes of the extracted source. Throws on any mismatch. */
export function verify(sha, dir = treeDir(sha)) {
  const prov = JSON.parse(fs.readFileSync(path.join(dir, '.bench-provenance.json'), 'utf8'));
  if (prov.commit !== sha) throw new Error(`tree ${dir} records commit ${prov.commit}, expected ${sha}`);
  // Portable package trees hold a subset of web/ and test/: engine/ must match its git tree hash
  // and every packaged file must match its git blob hash (files.json from git ls-tree).
  const listed = path.join(dir, 'files.json');
  if (fs.existsSync(listed)) {
    if (gitTreeHash(path.join(dir, 'engine')) !== prov.trees.engine) throw new Error(`${dir}/engine: tree hash mismatch`);
    for (const [rel, blob] of Object.entries(JSON.parse(fs.readFileSync(listed, 'utf8')))) {
      const body = fs.readFileSync(path.join(dir, rel));
      const got = createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
      if (got !== blob) throw new Error(`${dir}/${rel}: blob ${got} != ${blob}`);
    }
    return { ...prov, verified: 'package: engine tree hash and file blob hashes' };
  }
  for (const [d, want] of Object.entries(prov.trees)) {
    const got = gitTreeHash(path.join(dir, d));
    if (got !== want) throw new Error(`${dir}/${d}: tree hash ${got} != ${want}`);
  }
  return prov;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const ref of process.argv.slice(2)) { const p = snapshot(ref); console.log(`${p.label} ${p.commit} engine=${p.trees.engine} verified`); }
}
