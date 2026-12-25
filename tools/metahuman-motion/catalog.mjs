import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { canonicalClip, sourceMotion } from '../../web/animation/cmu-source.js';

const pin = '09a07f54f3bbb58797325f009282d0b2048a2871';
const upstream = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/' + pin;
const map = JSON.parse(await readFile(new URL('../../web/animation/metahuman-map.json', import.meta.url)));
const library = new URL('../../web/assets/animation/', import.meta.url);
const cache = process.argv[2];
if (!cache) throw new Error('Usage: node tools/metahuman-motion/catalog.mjs <cache directory> [--download] [--check]');
const download = process.argv.includes('--download');
const check = process.argv.includes('--check');
const manifest = JSON.parse(await readFile(new URL('manifest.json', library)));
const expected = new Map();

async function source(path, sha256) {
  const file = resolve(cache, path.split('/').at(-1));
  let bytes;
  try {
    bytes = await readFile(file);
  } catch (error) {
    if (error.code !== 'ENOENT' || !download) throw error;
    const response = await fetch(upstream + '/' + path);
    if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + path);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error('Unexpected source bytes: ' + path);
  if (download) {
    await mkdir(cache, { recursive: true });
    await writeFile(file, bytes);
  }
  return bytes.toString('utf8');
}

const index = await source('cmu-mocap-index-text.txt', manifest.catalogSha256);
const catalog = Array.from(index.matchAll(/^(\d+)_(\d+)\s+([^\r\n]+)$/gm), ([id, subject, take, description]) => ({
  id: subject + '_' + take,
  description: description.trim(),
  path: 'data/' + subject.padStart(3, '0') + '/' + subject + '_' + take + '.bvh'
}));
expected.set('cmu-catalog.json', JSON.stringify({ upstream, trials: catalog }) + '\n');

for (const entry of manifest.clips) {
  const trial = catalog.find(row => row.id === entry.trial);
  if (!trial) throw new Error('Unknown catalog trial: ' + entry.trial);
  const clip = canonicalClip(sourceMotion(await source(trial.path, entry.sha256)), map, entry);
  // The independent exchange data contains no nodenames, meshes, textures or armature transforms.
  const data = JSON.stringify(clip, (_, value) => Number.isFinite(value) ? +value.toFixed(6) : value);
  expected.set(entry.file, data + '\n');
}

if (!check) await mkdir(library, { recursive: true });
for (const [name, data] of expected) {
  const file = new URL(name, library);
  if (check) {
    const checkedOut = (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
    if (checkedOut !== data) throw new Error('Generated content differs: ' + name);
  } else await writeFile(file, data);
}
console.log((check ? 'Verified ' : 'Wrote ') + manifest.clips.length + ' clip files and ' + catalog.length + ' catalog entries');
