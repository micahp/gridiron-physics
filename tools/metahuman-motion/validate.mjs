import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { AnimationMixer, Vector3 } from '../../web/vendor/three.module.js';
import { readGlb, loadUntextured } from './glb.mjs';
import { metaHumanRig } from '../../web/animation/metahuman.js';
import { soles, prepareMotion, measurements } from '../../web/animation/contacts.js';

const root = new URL('../../', import.meta.url);
const source = new URL('web/assets/photoreal/mh_player.glb', root);
const data = new URL('web/assets/animation/', root);
const json = async url => JSON.parse(await readFile(url, 'utf8'));
const map = await json(new URL('web/animation/metahuman-map.json', root));
const glb = await readGlb(source);
const { scene } = await loadUntextured(glb);
const manifest = await json(new URL('manifest.json', data));
const rig = metaHumanRig(scene, map);
const sampleSoles = soles(scene, rig);
const report = {
  sourceSha256: createHash('sha256').update(glb.bytes).digest('hex'),
  sourceAnimations: glb.json.animations?.length ?? 0,
  targetLegLengthM: rig.legLength,
  clips: {}
};
assert.equal(report.sourceSha256, '624f7065bddc8aff3a43a99e1443726c16408b3df8ca6cdd6172016d9e17d20d', 'Source GLB changed');
assert.equal(report.sourceAnimations, 0);
const flat = vector => vector.clone().setY(0);
const degrees = radians => radians * 180 / Math.PI;
const yaw = vector => degrees(Math.atan2(vector.x, vector.z));
const facing = joints => yaw(joints.leftUpperLeg.clone().sub(joints.rightUpperLeg).cross(new Vector3(0, 1, 0)));
const wrap = angle => ((angle + 540) % 360) - 180;

function bend(joints, a, b, c) {
  const first = joints[a].clone().sub(joints[b]);
  const second = joints[c].clone().sub(joints[b]);
  return 180 - degrees(first.angleTo(second));
}

const clips = new Map();
const preview = new Map();
for (const entry of manifest.clips) clips.set(entry.id, await json(new URL(entry.file, data)));
for (const entry of manifest.clips) {
  const clip = clips.get(entry.id);
  const anchor = entry.id === 'jump' ? clips.get('land') : clip;
  const options = prepareMotion(clip, rig, sampleSoles, { anchor });
  const trace = measurements(clip, rig, sampleSoles, options);
  assert.equal(clip.pose.length, entry.end - entry.start + 1);
  for (const row of trace) {
    assert(Object.values(row.joints).every(joint => joint.toArray().every(Number.isFinite)));
    assert(Object.values(row.local).every(q => Math.abs(q.lengthSq() - 1) < .00001));
  }
  if (entry.id === 'walk' || entry.id === 'jog') preview.set(entry.id, rig.bake(clip, { ...options, inPlace: true }));
  const poseDelta = trace.at(-1).joints.hips.clone().sub(trace[0].joints.hips);
  const terminalSpeed = (a, b) => flat(trace[b].joints.hips.clone().sub(trace[a].joints.hips)).length() * clip.hz / (b - a);
  const n = trace.length;
  const measures = {
    samples: n,
    durationS: (n - 1) / clip.hz,
    groundOffsetM: options.groundedOffset,
    displacementM: poseDelta.toArray(),
    meanPlanarSpeedMps: flat(poseDelta).length() * clip.hz / (n - 1),
    averagePathSpeedMps: trace.slice(1).reduce((sum, row, i) =>
      sum + flat(row.joints.hips.clone().sub(trace[i].joints.hips)).length(), 0) * clip.hz / (n - 1),
    peak100MsSpeedMps: Math.max(...trace.slice(12).map((_, i) => terminalSpeed(i, i + 12))),
    incomingTravelHeadingDeg: yaw(trace[12].joints.hips.clone().sub(trace[0].joints.hips)),
    outgoingTravelHeadingDeg: yaw(trace.at(-1).joints.hips.clone().sub(trace.at(-13).joints.hips)),
    bodyHeadingChangeDeg: wrap(facing(trace.at(-1).joints) - facing(trace[0].joints)),
    loopStrideM: entry.loop && ['walk', 'jog'].includes(entry.id) ? flat(poseDelta).length() : null,
    deepestSoleM: Math.min(...trace.map(row => Math.min(...Object.values(row.soles).map(p => p.y)))),
    preCorrectionDeepestSoleM: Math.min(...options.trace.map(row => Math.min(...Object.values(row.soles).map(p => p.y)))),
    maxAnkleCorrectionM: Math.max(...trace.flatMap((row, i) => ['leftFoot', 'rightFoot'].map(joint =>
      row.joints[joint].distanceTo(options.trace[i].joints[joint])))),
    maxFaceFollowerGapM: Math.max(...trace.map(row => row.seamM)),
    poseSeamMaxDeg: Math.max(...Object.keys(trace[0].local).map(name => degrees(trace[0].local[name].angleTo(trace.at(-1).local[name])))),
    side: {}
  };
  for (const side of ['left', 'right']) {
    const angles = (names) => {
      const values = trace.map(row => bend(row.joints, ...names.map(name => side + name)));
      return [Math.min(...values), Math.max(...values)];
    };
    const contacts = { heel: [], toe: [] };
    for (const end of ['heel', 'toe']) {
      let start = null;
      for (let i = 0; i < n; i++) {
        const point = trace[i].soles[side + end];
        if (point.y <= .022) {
          if (start === null) start = i;
        } else if (start !== null) {
          if (i - start >= 5) contacts[end].push([start, i - 1]);
          start = null;
        }
      }
      if (start !== null && n - start >= 5) contacts[end].push([start, n - 1]);
    }
    function drift(end) {
      const key = side + end;
      const distances = contacts[end].flatMap(([first, last]) => trace.slice(first, last + 1).map(row =>
        flat(row.soles[key].clone().sub(trace[first].soles[key])).length()));
      return distances.length ? Math.max(...distances) : null;
    }
    const range = joint => Math.max(...trace.map(row => degrees(row.local[side + joint].angleTo(trace[0].local[side + joint]))));
    const step = joint => Math.max(...trace.slice(1).map((row, i) => degrees(row.local[side + joint].angleTo(trace[i].local[side + joint]))));
    const firstHeel = contacts.heel[0]?.[0] ?? null;
    const firstToe = contacts.toe[0]?.[0] ?? null;
    const world = rig.referenceBind.get(rig.joints[side + 'Foot']);
    const kneeBehindHip = trace.filter(({ joints }) => {
      const direction = joints.leftUpperLeg.clone().sub(joints.rightUpperLeg).cross(new Vector3(0, 1, 0)).normalize();
      return joints[side + 'LowerLeg'].clone().sub(joints[side + 'UpperLeg']).dot(direction) < -.03;
    }).length;
    measures.side[side] = {
      kneeFlexionDeg: angles(['UpperLeg', 'LowerLeg', 'Foot']),
      elbowFlexionDeg: angles(['UpperArm', 'LowerArm', 'Hand']),
      shoulderRangeDeg: range('UpperArm'),
      wristMaxSampleStepDeg: step('Hand'),
      kneeBehindHipFramesInHipHeading: kneeBehindHip,
      bindAnkleY: world.y,
      contactWindows: contacts,
      heelToToeFirstContactS: firstHeel === null || firstToe === null ? null : (firstToe - firstHeel) / clip.hz,
      maxHeelDriftM: drift('heel'),
      maxToeDriftM: drift('toe')
    };
  }
  measures.headMaxSampleStepDeg = Math.max(...trace.slice(1).map((row, i) => degrees(row.local.head.angleTo(trace[i].local.head))));
  measures.chestLocalRangeDeg = Math.max(...trace.map(row => degrees(row.local.chest.angleTo(trace[0].local.chest))));
  assert(measures.maxAnkleCorrectionM <= .03501, entry.id + ' exceeded contact correction cap');
  assert(measures.maxFaceFollowerGapM < .002, entry.id + ' face followers separated');
  if (entry.loop) assert(measures.poseSeamMaxDeg < .01, entry.id + ' loop endpoint pose mismatch');
  report.clips[entry.id] = measures;
}
const jumpEnd = clips.get('jump').pose.at(-1);
const landingStart = clips.get('land').pose[0];
if (JSON.stringify(jumpEnd) !== JSON.stringify(landingStart)) throw new Error('Jump and landing must meet at the same capture frame');
report.sharedJumpLandingSourceFrame = manifest.clips.find(entry => entry.id === 'land').start;
function auditFade({ from, to, outgoingStartS, incomingStartS, durationS }) {
  const mixer = new AnimationMixer(scene);
  const walk = mixer.clipAction(preview.get(from)).play();
  const jog = mixer.clipAction(preview.get(to)).play();
  let previous;
  let largestStep = 0, lowest = Infinity, highest = -Infinity;
  const steps = Math.round(durationS * 120);
  for (let i = 0; i <= steps; i++) {
    walk.time = outgoingStartS + i / 120;
    jog.time = incomingStartS + i / 120;
    walk.setEffectiveWeight(1 - i / steps);
    jog.setEffectiveWeight(i / steps);
    mixer.update(0);
    scene.updateMatrixWorld(true);
    const pose = Object.values(rig.joints).map(bone => bone.quaternion.clone());
    if (previous) largestStep = Math.max(largestStep, ...pose.map((q, j) => degrees(q.angleTo(previous[j]))));
    previous = pose;
    const floor = Math.min(...Object.values(sampleSoles()).map(value => value.y));
    lowest = Math.min(lowest, floor);
    highest = Math.max(highest, floor);
  }
  mixer.stopAllAction();
  rig.reset();
  return { durationS, outgoingStartS, incomingStartS, samples: steps + 1, maxJointStepDeg: largestStep, deepestSoleM: lowest, maxLowestSoleM: highest };
}
const phaseMatch = manifest.transitions[0];
report.walkToJogInPlaceCrossfade = {
  unmatched: auditFade({ ...phaseMatch, outgoingStartS: .57, incomingStartS: 0 }),
  phaseMatched: auditFade(phaseMatch)
};
assert(report.walkToJogInPlaceCrossfade.phaseMatched.deepestSoleM >= -.001);
const result = JSON.stringify(report, (_, value) => Number.isFinite(value) ? +value.toFixed(5) : value, 2) + '\n';
if (process.argv[2]) await writeFile(process.argv[2], result);
else process.stdout.write(result);
