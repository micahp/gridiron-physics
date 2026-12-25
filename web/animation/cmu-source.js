import { Vector3, Quaternion, Matrix4 } from '../vendor/three.module.js';
import { parseBvh } from '../cmu-bvh.js';

const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const up = axes[1];

export function sourceMotion(text) {
  const { joints, frames } = parseBvh(text);
  const index = new Map(joints.map((joint, i) => [joint.name, i]));
  const fk = frame => {
    const p = [], q = [];
    for (const joint of joints) {
      const position = new Vector3(...joint.offset);
      const rotation = new Quaternion();
      joint.channels.forEach((channel, i) => {
        const axis = 'XYZ'.indexOf(channel[0]);
        const value = frame[joint.start + i];
        if (channel.endsWith('position')) position.setComponent(axis, position.getComponent(axis) + value);
        else rotation.multiply(new Quaternion().setFromAxisAngle(axes[axis], value * Math.PI / 180));
      });
      if (joint.parent >= 0) {
        position.applyQuaternion(q[joint.parent]).add(p[joint.parent]);
        rotation.premultiply(q[joint.parent]);
      }
      p.push(position);
      q.push(rotation);
    }
    return { p, q };
  };
  return { index, frames: frames.map(fk) };
}

// Anatomical body heading, independent of BVH root Euler conventions.
export function heading({ p }, index) {
  const side = p[index.get('LeftUpLeg')].clone().sub(p[index.get('RightUpLeg')]);
  side.y = 0;
  side.normalize();
  const forward = side.clone().cross(up);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(side, up, forward));
}

export function legLength({ p }, index) {
  const points = ['LeftUpLeg', 'LeftLeg', 'LeftFoot'].map(name => p[index.get(name)]);
  return points[0].distanceTo(points[1]) + points[1].distanceTo(points[2]);
}

export function canonicalClip(source, map, { id, start, end, hz, loop = false, mirror = false, phaseOrigin = start }) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end >= source.frames.length || start >= end || !(hz > 0)) {
    throw new Error('Invalid capture window: ' + id);
  }
  if (!Number.isInteger(phaseOrigin) || phaseOrigin < 1 || phaseOrigin > start) throw new Error('Invalid phase origin: ' + id);
  const { index, frames } = source;
  const calibrate = frames[0];
  const startHeading = heading(frames[phaseOrigin], index);
  const alignment = startHeading.clone().invert();
  const restHeading = heading(calibrate, index);
  const origin = frames[phaseOrigin].p[0];
  const scale = legLength(calibrate, index);
  const restDirections = {};
  for (const side of ['left', 'right']) {
    for (const [joint, child] of [['UpperArm', 'LowerArm'], ['LowerArm', 'Hand'], ['UpperLeg', 'LowerLeg'], ['LowerLeg', 'Foot']]) {
      const point = name => calibrate.p[index.get(map.joints[side + name][0])];
      restDirections[side + joint] = point(child).clone().sub(point(joint)).normalize()
        .applyQuaternion(restHeading.clone().invert()).toArray();
    }
  }
  const inverse = Object.fromEntries(Object.entries(map.joints).map(([joint, [name]]) => {
    if (!index.has(name)) throw new Error('Missing source joint: ' + name);
    return [joint, calibrate.q[index.get(name)].clone().invert().multiply(restHeading)];
  }));
  const pose = frames.slice(start, end + 1).map(frame => ({
    root: frame.p[0].clone().sub(origin).applyQuaternion(alignment).divideScalar(scale).toArray(),
    rotations: Object.fromEntries(Object.entries(map.joints).map(([joint, [name]]) => [
      joint, alignment.clone().multiply(frame.q[index.get(name)]).multiply(inverse[joint]).normalize().toArray()
    ]))
  }));
  if (loop) {
    const first = pose[0], last = pose.at(-1);
    const keys = Object.keys(map.joints);
    const seamSamples = Math.min(Math.round(.17 * hz), pose.length - 1);
    for (let i = pose.length - 1 - seamSamples; i < pose.length; i++) {
      const sample = pose[i];
      const t = (i - (pose.length - 1 - seamSamples)) / seamSamples;
      const weight = t * t * (3 - 2 * t);
      sample.root[1] += (first.root[1] - last.root[1]) * weight;
      for (const key of keys) {
        const correction = new Quaternion().fromArray(first.rotations[key])
          .multiply(new Quaternion().fromArray(last.rotations[key]).invert());
        sample.rotations[key] = new Quaternion().slerp(correction, weight)
          .multiply(new Quaternion().fromArray(sample.rotations[key])).normalize().toArray();
      }
    }
  }
  if (mirror) {
    const reflect = key => key.startsWith('left') ? 'right' + key.slice(4) : key.startsWith('right') ? 'left' + key.slice(5) : key;
    for (const sample of pose) {
      sample.root[0] *= -1;
      sample.rotations = Object.fromEntries(Object.keys(map.joints).map(key => {
        const [x, y, z, w] = sample.rotations[reflect(key)];
        return [key, [x, -y, -z, w]];
      }));
    }
    for (const key of Object.keys(restDirections)) {
      if (!key.startsWith('left')) continue;
      const other = reflect(key);
      const [x, y, z] = restDirections[key];
      const [a, b, c] = restDirections[other];
      restDirections[key] = [-a, b, c];
      restDirections[other] = [-x, y, z];
    }
  }
  const initialHeight = (origin.y - calibrate.p[0].y) / scale;
  return { version: 1, id, hz, loop, restDirections, initialHeight, pose };
}
