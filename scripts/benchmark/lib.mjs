// Shared helpers for the engine benchmark: canonical JSON, content hashes,
// git tree hashes of extracted source, and gzip JSONL shards.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const REPO = fileURLToPath(new URL('../../', import.meta.url));
export const CACHE = process.env.BENCH_CACHE ?? '/root/runs/gridiron-benchmark';

/** JSON with object keys sorted at every depth. Typed arrays become plain arrays. */
export function canonical(value) {
  return JSON.stringify(value, function (k, v) {
    if (ArrayBuffer.isView(v)) return Array.from(v);
    if (v && typeof v === 'object' && !Array.isArray(v))
      return Object.fromEntries(Object.keys(v).sort().map((key) => [key, v[key]]));
    return v;
  });
}
export const sha256 = (x) => createHash('sha256').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : canonical(x)).digest('hex');

/** Git's own hash of a directory (sha1 tree object), so extracted source proves which commit tree it is. */
export function gitTreeHash(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.name !== '.git' && e.name !== '.bench-provenance.json');
  const rows = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isSymbolicLink()) continue; // the shared data link is not part of the extracted source
    if (e.isDirectory()) {
      const h = gitTreeHash(full);
      if (h) rows.push({ sort: e.name + '/', mode: '40000', name: e.name, hash: h });
    } else {
      const body = fs.readFileSync(full), st = fs.statSync(full);
      const h = createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
      rows.push({ sort: e.name, mode: st.mode & 0o111 ? '100755' : '100644', name: e.name, hash: h });
    }
  }
  if (!rows.length) return null;
  rows.sort((a, b) => (a.sort < b.sort ? -1 : a.sort > b.sort ? 1 : 0));
  const body = Buffer.concat(rows.map((r) => Buffer.concat([Buffer.from(`${r.mode} ${r.name}\0`), Buffer.from(r.hash, 'hex')])));
  return createHash('sha1').update(`tree ${body.length}\0`).update(body).digest('hex');
}

export function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  const raw = file.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(file)).toString('utf8') : fs.readFileSync(file, 'utf8');
  return raw.split('\n').filter(Boolean).map((l) => JSON.parse(l));
}
export function writeJsonlGz(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, zlib.gzipSync(rows.map((r) => canonical(r)).join('\n') + '\n', { level: 9 }));
}
export const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export function writeJson(f, v) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n'); }

export function registry() { return readJson(path.join(REPO, 'scripts/benchmark/registry.json')); }
/** Label, sha prefix or any git ref -> revision row. Unregistered refs get the label rev-<sha12>. */
export function revision(ref) {
  const reg = registry();
  const r = reg.revisions.find((x) => x.label === ref || x.sha.startsWith(ref)) ?? reg.revisions.find((x) => `rev-${x.sha.slice(0, 12)}` === ref);
  if (r) return r;
  if (/^rev-[0-9a-f]{12}$/.test(ref)) ref = ref.slice(4);
  let sha = null;
  try { sha = execFileSync('git', ['-C', REPO, 'rev-parse', '--verify', '-q', `${ref}^{commit}`], { encoding: 'utf8' }).trim(); } catch { /* not a git checkout (portable package) */ }
  if (!sha) {
    const known = fs.existsSync(path.join(CACHE, 'trees')) ? fs.readdirSync(path.join(CACHE, 'trees')).find((d) => d.startsWith(ref)) : null;
    if (!known) throw new Error(`unknown revision ${ref}`);
    sha = known;
  }
  const again = reg.revisions.find((x) => x.sha === sha);
  return again ?? { label: `rev-${sha.slice(0, 12)}`, sha, role: `ad hoc revision ${ref}` };
}
export const treeDir = (sha) => path.join(CACHE, 'trees', sha);
