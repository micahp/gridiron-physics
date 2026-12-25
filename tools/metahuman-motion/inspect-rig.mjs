import { readFile } from 'node:fs/promises';
import { Vector3, Matrix4, Box3 } from '../../web/vendor/three.module.js';
import { readGlb, loadUntextured } from './glb.mjs';

const asset = process.argv.slice(2).find(arg => arg !== '--full') ?? new URL('../../web/assets/photoreal/mh_player.glb', import.meta.url);
const glb = await readGlb(asset);
const { json } = glb;
const { scene, parser } = await loadUntextured(glb);
scene.updateMatrixWorld(true);
const map = JSON.parse(await readFile(new URL('../../web/animation/metahuman-map.json', import.meta.url)));
const parent = new Map(json.nodes.flatMap((node, i) => (node.children ?? []).map(child => [child, i])));
const bounds = new Box3();
const output = { animations: json.animations?.length ?? 0, skins: [] };
for (const [skinIndex, skin] of json.skins.entries()) {
  const skinned = [];
  scene.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const association = parser.associations.get(node.skeleton.bones[0]);
    if (association?.nodes === skin.joints[0]) skinned.push(node);
  });
  if (!skinned.length) throw new Error('Cannot identify skin ' + skinIndex);
  const influences = new Set();
  const perVertex = [0, 0, 0, 0, 0];
  let importWeightSumMaxError = 0;
  let primitives = 0;
  for (const mesh of skinned) {
    primitives++;
    const { skinIndex: index, skinWeight: weight } = mesh.geometry.attributes;
    for (let i = 0; i < weight.count; i++) {
      let count = 0, sum = 0;
      for (let lane = 0; lane < 4; lane++) {
        const value = weight.getComponent(i, lane);
        sum += value;
        if (value <= 0) continue;
        count++;
        influences.add(index.getComponent(i, lane));
      }
      perVertex[count]++;
      importWeightSumMaxError = Math.max(importWeightSumMaxError, Math.abs(1 - sum));
      bounds.expandByPoint(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld));
    }
  }
  const inverse = skinned[0].skeleton.boneInverses;
  const bindError = skinned[0].skeleton.bones.map((bone, i) => {
    const residual = new Matrix4().multiplyMatrices(bone.matrixWorld, inverse[i]);
    return Math.max(...residual.elements.map((n, j) => Math.abs(n - (j % 5 === 0 ? 1 : 0))));
  });
  const names = new Set([...Object.values(map.joints).map(([, name]) => name), ...map.faceFollowers]);
  const joints = skin.joints.flatMap((index, i) => {
    const node = json.nodes[index];
    if (!process.argv.includes('--full') && !names.has(node.name)) return [];
    const bone = skinned[0].skeleton.bones[i];
    return [{
      index,
      name: node.name,
      parent: json.nodes[parent.get(index)]?.name,
      localTranslation: node.translation ?? [0, 0, 0],
      localRotationXyzw: node.rotation ?? [0, 0, 0, 1],
      localScale: node.scale ?? [1, 1, 1],
      bindWorldPositionM: bone.getWorldPosition(new Vector3()).toArray()
    }];
  });
  const auxiliary = skin.joints.filter(i => /twist|corrective|^ik_/i.test(json.nodes[i].name)).map(i => json.nodes[i].name);
  output.skins.push({
    name: skin.name, jointCount: skin.joints.length, primitives, weightedBones: influences.size,
    perVertexInfluences: perVertex, importWeightSumMaxError, bindErrorMax: Math.max(...bindError), auxiliary, joints
  });
}
output.bindBoundsM = { min: bounds.min.toArray(), max: bounds.max.toArray() };
console.log(JSON.stringify(output, (_, value) => Number.isFinite(value) ? +value.toFixed(7) : value, 2));
