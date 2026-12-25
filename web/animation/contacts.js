import { Vector3, Quaternion } from '../vendor/three.module.js';

const sides = ['left', 'right'];
const ends = ['heel', 'toe'];
const UP = new Vector3(0, 1, 0);

export function soles(model, rig) {
  const hips = rig.joints.hips;
  let mesh;
  model.traverse(node => {
    if (node.isSkinnedMesh && node.skeleton.bones.includes(hips)) mesh = node;
  });
  if (!mesh) throw new Error('Missing body skin');
  mesh.updateWorldMatrix(true, true);
  const groups = {};
  const vertices = mesh.geometry.attributes.position.count;
  for (const side of sides) {
    const foot = rig.referenceBind.get(rig.joints[side + 'Foot']);
    const toe = rig.referenceBind.get(rig.joints[side + 'Toes']);
    const forward = toe.clone().sub(foot).projectOnPlane(UP).normalize();
    for (const end of ends) groups[side + end] = [];
    for (let i = 0; i < vertices; i++) {
      const point = mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
      const relative = point.clone().sub(foot);
      const along = relative.dot(forward);
      const lateral = relative.clone().projectOnPlane(UP).addScaledVector(forward, -along).length();
      if (point.y > toe.y + .028 || lateral > .065 || along < -.11 || along > .25) continue;
      if (along < .026) groups[side + 'heel'].push(i);
      if (along > .112) groups[side + 'toe'].push(i);
    }
  }
  if (Object.values(groups).some(group => group.length === 0)) throw new Error('Sole vertex selection failed');
  return () => Object.fromEntries(Object.entries(groups).map(([name, indices]) => {
    let lowest = Infinity;
    const center = new Vector3();
    for (const i of indices) {
      const vertex = mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
      center.add(vertex);
      lowest = Math.min(lowest, vertex.y);
    }
    center.divideScalar(indices.length);
    center.y = lowest;
    return [name, center];
  }));
}

export function measurements(clip, rig, sampleSoles, options = {}) {
  const apply = rig.solve(clip, options);
  const rows = [];
  for (const [index, sample] of clip.pose.entries()) {
    apply(sample, options.inPlace);
    options.correct?.(index);
    const joints = Object.fromEntries(Object.entries(rig.joints).map(([name, bone]) => [name, bone.getWorldPosition(new Vector3())]));
    const local = Object.fromEntries(Object.entries(rig.joints).map(([name, bone]) => [name, bone.quaternion.clone()]));
    const seamM = Math.max(...rig.followers.map(([body, face]) =>
      body.getWorldPosition(new Vector3()).distanceTo(face.getWorldPosition(new Vector3()))));
    rows.push({ joints, local, soles: sampleSoles(), seamM });
  }
  rig.reset();
  return rows;
}

export function groundOffset(clip, rig, sampleSoles) {
  const rows = measurements(clip, rig, sampleSoles);
  const sorted = rows.map(row => Math.min(...Object.values(row.soles).map(p => p.y))).sort((a, b) => a - b);
  // One fixed registration offset per capture window. A low percentile excludes flight.
  return -sorted[Math.floor(sorted.length * .1)];
}

const MAX_SHIFT_M = .035;
const MAX_SWING_RAD = 12 * Math.PI / 180;
const worldPoint = bone => bone.getWorldPosition(new Vector3());
const worldRotation = bone => bone.getWorldQuaternion(new Quaternion());

function aim(bone, current, desired) {
  const swing = new Quaternion().setFromUnitVectors(current.normalize(), desired.normalize());
  if (swing.angleTo(new Quaternion()) > MAX_SWING_RAD) return false;
  const world = worldRotation(bone).premultiply(swing);
  bone.quaternion.copy(worldRotation(bone.parent).invert().multiply(world));
  return true;
}

function adjustLeg(upper, lower, foot, delta) {
  if (delta.lengthSq() < 1e-8) return;
  const hip = worldPoint(upper), knee = worldPoint(lower), ankle = worldPoint(foot);
  const rawUpper = upper.quaternion.clone(), rawLower = lower.quaternion.clone();
  const footRotation = worldRotation(foot);
  const thigh = knee.distanceTo(hip), calf = ankle.distanceTo(knee);
  const axis = ankle.clone().add(delta).sub(hip);
  const reach = Math.max(Math.abs(thigh - calf) + .001, Math.min(thigh + calf - .001, axis.length()));
  axis.normalize();
  const pole = knee.clone().sub(hip);
  pole.addScaledVector(axis, -pole.dot(axis));
  if (pole.lengthSq() < 1e-7) return;
  const along = (thigh * thigh + reach * reach - calf * calf) / (2 * reach);
  const desiredKnee = hip.clone().addScaledVector(axis, along)
    .addScaledVector(pole.normalize(), Math.sqrt(Math.max(0, thigh * thigh - along * along)));
  const desiredAnkle = hip.clone().addScaledVector(axis, reach);
  if (desiredAnkle.distanceTo(ankle) > MAX_SHIFT_M + 1e-6) return;
  if (!aim(upper, knee.clone().sub(hip), desiredKnee.clone().sub(hip))) return;
  if (!aim(lower, worldPoint(foot).sub(desiredKnee), desiredAnkle.sub(desiredKnee))) {
    upper.quaternion.copy(rawUpper);
    lower.quaternion.copy(rawLower);
    return;
  }
  foot.quaternion.copy(worldRotation(foot.parent).invert().multiply(footRotation));
  upper.updateWorldMatrix(false, true);
}

// Use low, slow skin samples as contact candidates. The ankle correction
// keeps the recorded foot orientation and uses the observed knee as the pole.
function contactOffsets(trace, side, hz) {
  const best = trace.map(() => ({ weight: 0, delta: new Vector3() }));
  const ramp = Math.max(1, Math.round(.045 * hz));
  for (const end of ends) {
    const points = trace.map(row => row.soles[side + end]);
    const speed = points.map((point, i) => {
      const from = Math.max(0, i - 2), to = Math.min(points.length - 1, i + 2);
      return points[to].clone().sub(points[from]).projectOnPlane(UP).length() * hz / (to - from);
    });
    let first = 0;
    while (first < points.length) {
      if (points[first].y > .022 || speed[first] > .55) {
        first++;
        continue;
      }
      let stop = first + 1;
      while (stop < points.length && points[stop].y <= .022 && speed[stop] <= .55) stop++;
      if (stop - first >= ramp) {
        const anchor = points[first + Math.floor((stop - first) / 2)];
        for (let i = first; i < stop; i++) {
          const weight = Math.min(1, (i - first + 1) / ramp, (stop - i) / ramp);
          if (weight <= best[i].weight) continue;
          const delta = anchor.clone().sub(points[i]);
          delta.y = 0;
          best[i] = { weight, delta: delta.multiplyScalar(weight) };
        }
      }
      first = stop;
    }
  }
  return best.map(({ delta }, i) => {
    const height = Math.min(trace[i].soles[side + 'heel'].y, trace[i].soles[side + 'toe'].y);
    delta.y = Math.max(0, -height);
    return delta.clampLength(0, MAX_SHIFT_M);
  });
}

export function prepareMotion(clip, rig, sampleSoles, { inPlace = false, anchor = clip } = {}) {
  const groundedOffset = groundOffset(anchor, rig, sampleSoles);
  const trace = measurements(clip, rig, sampleSoles, { groundedOffset });
  const left = contactOffsets(trace, 'left', clip.hz);
  const right = contactOffsets(trace, 'right', clip.hz);
  const correct = index => {
    const edge = clip.loop ? Math.min(1, index / (.04 * clip.hz), (clip.pose.length - 1 - index) / (.04 * clip.hz)) : 1;
    for (const [side, offset] of [['left', left[index]], ['right', right[index]]]) {
      adjustLeg(rig.joints[side + 'UpperLeg'], rig.joints[side + 'LowerLeg'], rig.joints[side + 'Foot'], offset.clone().multiplyScalar(edge));
    }
  };
  return { inPlace, groundedOffset, trace, correct };
}
