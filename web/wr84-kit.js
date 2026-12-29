// WR84 uses separate front/back projections. The printed 84 is confined to
// x=142..288, y=234..363 in both 430x1024 maps. Replace it before tinting.
import * as THREE from './vendor/three.module.js';

const bases = new WeakMap();
const gloves = new WeakMap();
function colorBytes(hex) {
  const value = new THREE.Color(hex).getHex();
  return [value >> 16, (value >> 8) & 255, value & 255];
}

function tint(source, color, stripe) {
  const image = source.image;
  let variants = bases.get(image);
  if (!variants) bases.set(image, variants = new Map());
  const key = [color, stripe].join('/');
  if (variants.has(key)) return variants.get(key);
  const canvas = document.createElement('canvas');
  const w = canvas.width = image.width, h = canvas.height = image.height;
  const g = canvas.getContext('2d');
  g.drawImage(image, 0, 0);
  const pixels = g.getImageData(0, 0, w, h), data = pixels.data, original = data.slice();
  const base = colorBytes(color), trim = stripe && colorBytes(stripe);
  for (let y = 0; y < h; ++y) {
    for (let x = 0; x < w; ++x) {
      const i = (y * w + x) * 4;
      const band = trim && data[i + 1] > 150;
      let shade = data[i] / 150;
      if (!trim && y >= 229 && y <= 368 && x >= 137 && x <= 293) {
        const row = y * w * 4, t = (x - 136) / 158;
        shade = ((1 - t) * original[row + 136 * 4] + t * original[row + 294 * 4]) / 150;
      }
      const rgb = band ? trim : base;
      for (let j = 0; j < 3; ++j) data[i + j] = rgb[j] * (band ? 1 : Math.max(.48, Math.min(1.12, shade)));
    }
  }
  g.putImageData(pixels, 0, 0);
  variants.set(key, canvas);
  return canvas;
}

function numberMap(source, kit, number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 512;
  const g = canvas.getContext('2d');
  g.drawImage(tint(source, kit.jersey), 0, 0, 256, 512);
  const text = String(number ?? '').trim();
  if (text) {
    g.font = '900 79px "Arial Narrow", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.lineJoin = 'round';
    g.strokeStyle = kit.trim; g.fillStyle = kit.number;
    g.strokeText(text, 128, 153, 86); g.fillText(text, 128, 153, 86);
  }
  return texture(canvas);
}

function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.userData.riggedPlayerOwned = true;
  return map;
}

export function wr84Material(source, kit, number) {
  const name = source.name;
  if (!['shirtfront','shirtrear','sleeve','pantsfront','pantsrear','sock','Ice','Studs','Grip','Steel','skin'].includes(name)) return null;
  const mat = source.clone();
  mat.userData.riggedPlayerOwned = true;
  if (name.startsWith('shirt') || name === 'sleeve') {
    if (typeof document !== 'undefined' && source.map?.image) {
      mat.map = name === 'sleeve'
        ? texture(tint(source.map, kit.jersey, kit.trim || kit.number))
        : numberMap(source.map, kit, number);
    } else {
      mat.map = null;
      mat.color.set(kit.jersey);
    }
  } else if (name.startsWith('pants')) mat.color.set(kit.pants);
  else if (name === 'sock') { mat.map = null; mat.color.set(kit.sock ?? kit.pants); }
  else if (name === 'Steel') mat.color.set(kit.mask ?? '#62656a');
  else if (name === 'Ice' || name === 'Studs') mat.color.set(kit.cleat ?? kit.trim);
  else if (name === 'Grip') mat.color.set(kit.glove ?? kit.trim);
  else if (name === 'skin' && typeof document !== 'undefined' && source.map?.image) {
    // The white glove islands share this atlas with the arms and calves.
    const image = source.map.image;
    const color = kit.glove ?? kit.trim;
    let variants = gloves.get(image);
    if (!variants) gloves.set(image, variants = new Map());
    if (variants.has(color)) {
      mat.map = variants.get(color);
      return mat;
    }
    const canvas = document.createElement('canvas');
    canvas.width = image.width; canvas.height = image.height;
    const g = canvas.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = kit.glove ?? kit.trim;
    g.fillRect(0, 413, 590, 339);
    mat.map = texture(canvas);
    mat.map.userData.sharedKitAtlas = true;
    variants.set(color, mat.map);
  }
  return mat;
}
