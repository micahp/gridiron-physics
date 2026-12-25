import { Vector3, Quaternion, AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../vendor/three.module.js';

const position = bone => bone.getWorldPosition(new Vector3());
const rotation = bone => bone.getWorldQuaternion(new Quaternion());
const vector = values => new Vector3().fromArray(values);
const quaternion = values => new Quaternion().fromArray(values);
const assetName = node => node.userData.name ?? node.name;

function namedUnder(model, name) {
  let found;
  model?.traverse(node => {
    if (assetName(node) !== name) return;
    if (found) throw new Error('Ambiguous MetaHuman node: ' + name);
    found = node;
  });
  return found;
}

function bonesUnder(root) {
  const bones = new Map();
  root.traverse(bone => {
    if (!bone.isBone) return;
    const name = assetName(bone);
    if (bones.has(name)) throw new Error('Duplicate bone under ' + root.name + ': ' + name);
    bones.set(name, bone);
  });
  return bones;
}

export function metaHumanRig(model, map) {
  const bodyRoot = namedUnder(namedUnder(model, map.body), map.bodyRoot);
  const faceRoot = namedUnder(namedUnder(model, map.face), map.faceRoot);
  if (!bodyRoot || !faceRoot) throw new Error('Expected separate MetaHuman body and face roots');
  const body = bonesUnder(bodyRoot);
  const face = bonesUnder(faceRoot);
  const required = (bones, name) => {
    const bone = bones.get(name);
    if (!bone) throw new Error('Missing MetaHuman bone: ' + name);
    return bone;
  };
  const joints = Object.fromEntries(Object.entries(map.joints).map(([joint, [, name]]) => [joint, required(body, name)]));
  const followers = map.faceFollowers.map(name => [required(body, name), required(face, name)]);
  const driven = [...Object.values(joints), ...followers.map(([, bone]) => bone)];
  model.updateWorldMatrix(true, false);
  model.updateMatrixWorld(true);
  const scale = bodyRoot.getWorldScale(new Vector3());
  if (Math.min(scale.x, scale.y, scale.z) <= 0 || Math.max(scale.x, scale.y, scale.z) - Math.min(scale.x, scale.y, scale.z) > 1e-6) {
    throw new Error('Character requires uniform positive scale');
  }
  const pelvis = joints.hips;
  const bindPosition = pelvis.position.clone();
  const bindRoot = position(pelvis);
  const bind = new Map(driven.map(bone => [bone, bone.quaternion.clone()]));
  const worldBind = new Map(driven.map(bone => [bone, rotation(bone)]));
  const frame = rotation(bodyRoot);
  const inverseFrame = frame.clone().invert();
  const torsoScale = position(joints.leftUpperLeg).distanceTo(position(joints.leftLowerLeg)) +
    position(joints.leftLowerLeg).distanceTo(position(joints.leftFoot));
  const followerOffset = followers.map(([from, to]) => rotation(from).invert().multiply(rotation(to)));

  function calibration(clip) {
    const result = new Map(Object.values(joints).map(bone => [bone, inverseFrame.clone().multiply(worldBind.get(bone))]));
    for (const side of ['left', 'right']) {
      for (const chain of [['UpperArm', 'LowerArm', 'Hand'], ['UpperLeg', 'LowerLeg', 'Foot']]) {
        let swing = new Quaternion();
        for (let i = 0; i < 2; i++) {
          const joint = side + chain[i];
          const bone = joints[joint], child = joints[side + chain[i + 1]];
          const current = position(child).sub(position(bone)).normalize().applyQuaternion(inverseFrame).applyQuaternion(swing);
          const correction = new Quaternion().setFromUnitVectors(current, vector(clip.restDirections[joint]));
          swing.premultiply(correction);
          result.get(bone).premultiply(swing);
        }
        // Carry the forearm calibration to the hand. Foot calibration stays sole-aligned.
        if (chain[2] === 'Hand') result.get(joints[side + 'Hand']).premultiply(swing);
      }
    }
    return result;
  }

  function reset() {
    for (const [bone, q] of bind) bone.quaternion.copy(q);
    pelvis.position.copy(bindPosition);
    face.get('pelvis').position.copy(faceBindPosition);
    model.updateMatrixWorld(true);
  }
  const faceBindPosition = face.get('pelvis').position.clone();
  const referenceBind = new Map(Object.values(joints).map(bone => [bone, position(bone)]));
  // Calibration is pure with respect to animation time. Reset before calling it.
  function solve(clip, { groundedOffset = 0 } = {}) {
    reset();
    const target = calibration(clip);
    const facePelvis = face.get('pelvis');
    const faceBindRoot = position(facePelvis);
    return (sample, inPlace = false) => {
      const offset = vector(sample.root).multiplyScalar(torsoScale);
      if (inPlace) offset.set(0, offset.y, 0);
      offset.y += clip.initialHeight * torsoScale + groundedOffset;
      offset.applyQuaternion(frame);
      pelvis.position.copy(pelvis.parent.worldToLocal(bindRoot.clone().add(offset)));
      facePelvis.position.copy(facePelvis.parent.worldToLocal(faceBindRoot.clone().add(offset)));
      for (const [joint, bone] of Object.entries(joints)) {
        const desired = frame.clone().multiply(quaternion(sample.rotations[joint])).multiply(target.get(bone));
        bone.quaternion.copy(rotation(bone.parent).invert().multiply(desired)).normalize();
      }
      for (const [i, [from, to]] of followers.entries()) {
        to.quaternion.copy(rotation(to.parent).invert().multiply(rotation(from)).multiply(followerOffset[i])).normalize();
      }
      model.updateMatrixWorld(true);
    };
  }

  function bake(clip, options = {}) {
    const apply = solve(clip, options);
    const times = clip.pose.map((_, i) => i / clip.hz);
    const channels = new Map(driven.map(bone => [bone, []]));
    const translations = new Map([[pelvis, []], [face.get('pelvis'), []]]);
    for (const [index, sample] of clip.pose.entries()) {
      apply(sample, options.inPlace);
      options.correct?.(index);
      for (const [bone, values] of channels) values.push(...bone.quaternion.toArray());
      for (const [bone, values] of translations) values.push(...bone.position.toArray());
    }
    reset();
    return new AnimationClip(clip.id + (options.inPlace ? '.in-place' : '.root-motion'), times.at(-1), [
      ...Array.from(channels, ([bone, values]) => new QuaternionKeyframeTrack(bone.uuid + '.quaternion', times, values)),
      ...Array.from(translations, ([bone, values]) => new VectorKeyframeTrack(bone.uuid + '.position', times, values))
    ]);
  }

  return { joints, followers, referenceBind, legLength: torsoScale, solve, bake, reset };
}
