import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readGlb, loadUntextured } from './glb.mjs';
import { metaHumanRig } from '../../web/animation/metahuman.js';
import { prepareMotion, soles } from '../../web/animation/contacts.js';

const [destination, assetPath, mapPath] = process.argv.slice(2);
if (!destination) throw new Error('Usage: node tools/metahuman-motion/export-tracks.mjs <output> [target GLB] [target map]');
const asset = assetPath ?? new URL('../../web/assets/photoreal/mh_player.glb', import.meta.url);
const mapFile = mapPath ?? new URL('../../web/animation/metahuman-map.json', import.meta.url);
const dir = new URL('../../web/assets/animation/', import.meta.url);
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const { scene } = await loadUntextured(await readGlb(asset));
const map = await read(mapFile);
const manifest = await read(new URL('manifest.json', dir));
const rig = metaHumanRig(scene, map);
const sampleSoles = soles(scene, rig);
const facial = new Set(rig.followers.map(([, bone]) => bone));
const clips = new Map();
for (const item of manifest.clips) clips.set(item.id, await read(new URL(item.file, dir)));
await mkdir(destination, { recursive: true });

for (const item of manifest.clips) {
  const clip = clips.get(item.id);
  const anchor = item.id === 'jump' ? clips.get('land') : clip;
  const options = prepareMotion(clip, rig, sampleSoles, { anchor });
  for (const inPlace of [false, true]) {
    const animation = rig.bake(clip, { ...options, inPlace });
    const tracks = animation.tracks.map(track => {
      const [uuid, property] = track.name.split('.');
      const bone = scene.getObjectByProperty('uuid', uuid);
      return {
        armature: facial.has(bone) ? 'face' : 'body',
        joint: bone.userData.name ?? bone.name,
        property,
        values: Array.from(track.values)
      };
    });
    const result = {
      version: 1, id: animation.name, coordinateSystem: map.coordinateSystem,
      localTranslationUnits: 'target GLB parent-local units', quaternionOrder: 'xyzw',
      interpolation: { position: 'linear', quaternion: 'shortest-path slerp' },
      hz: clip.hz, frames: clip.pose.length, durationS: animation.duration, loop: clip.loop,
      attribution: manifest.provenance.attribution,
      tracks
    };
    await writeFile(join(destination, animation.name + '.json'), JSON.stringify(result) + '\n');
  }
}
console.log('Exported ' + clips.size * 2 + ' target-bound track sets');
