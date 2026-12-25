import { readFile } from 'node:fs/promises';
import { GLTFLoader } from '../../web/vendor/GLTFLoader.js';

export async function readGlb(path) {
  const bytes = await readFile(path);
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) {
    throw new Error('Expected a glTF 2.0 binary file');
  }
  const binAt = 20 + bytes.readUInt32LE(12);
  if (binAt + 8 > bytes.length || bytes.toString('ascii', 16, 20) !== 'JSON' ||
      bytes.toString('ascii', binAt + 4, binAt + 8) !== 'BIN\0' ||
      bytes.readUInt32LE(binAt) !== bytes.length - binAt - 8) {
    throw new Error('Expected one GLB JSON chunk and one embedded BIN chunk');
  }
  const json = JSON.parse(bytes.toString('utf8', 20, binAt));
  return { bytes, json, bin: bytes.subarray(binAt + 8) };
}

// Uses the same Three.js loader, skin weights, buffers and bind matrices as the viewer.
export async function loadUntextured({ json: original, bin }) {
  const json = structuredClone(original);
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  delete json.materials;
  delete json.images;
  delete json.textures;
  const encoded = Buffer.from(JSON.stringify(json));
  const jsonSize = Math.ceil(encoded.length / 4) * 4;
  const rebuilt = Buffer.alloc(28 + jsonSize + bin.length, 0x20);
  rebuilt.write('glTF');
  rebuilt.writeUInt32LE(2, 4);
  rebuilt.writeUInt32LE(rebuilt.length, 8);
  rebuilt.writeUInt32LE(jsonSize, 12);
  rebuilt.write('JSON', 16);
  encoded.copy(rebuilt, 20);
  rebuilt.writeUInt32LE(bin.length, 20 + jsonSize);
  rebuilt.write('BIN\0', 24 + jsonSize);
  bin.copy(rebuilt, 28 + jsonSize);
  return new GLTFLoader().parseAsync(rebuilt.buffer, '');
}
