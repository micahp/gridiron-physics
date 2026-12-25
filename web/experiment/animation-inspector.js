import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { metaHumanRig } from '../animation/metahuman.js';
import { soles, prepareMotion, groundOffset } from '../animation/contacts.js';

const el = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const capture = query.has('capture');
const raw = query.has('raw');
const width = 1200, height = 560;
const stage = el('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: capture });
renderer.setPixelRatio(1);
renderer.setScissorTest(true);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
stage.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x273945);
scene.fog = new THREE.Fog(0x273945, 6, 19);
scene.add(new THREE.HemisphereLight(0xdbe9ff, 0x6b6760, 2.0));
const key = new THREE.DirectionalLight(0xfff4e5, 3);
key.position.set(3, 7, 4);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.normalBias = .012;
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, far: 25 });
scene.add(key);
const fill = new THREE.DirectionalLight(0xb5d8ff, 1.1);
fill.position.set(-3, 2, -3);
scene.add(fill);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: 0x33444d }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(100, 200, 0x718592, 0x465964);
grid.position.y = .001;
scene.add(grid);
const shots = [
  ['Front', new THREE.Vector3(0, 0, 4)],
  ['Side', new THREE.Vector3(4, 0, 0)],
  ['Rear', new THREE.Vector3(0, 0, -4)]
];
const camera = new THREE.OrthographicCamera();
const overlay = document.createElement('canvas');
const context = overlay.getContext('2d');
const base = new URL('../assets/animation/', import.meta.url);
const get = async url => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Loading ' + url + ' returned HTTP ' + response.status);
  return response.json();
};

async function init() {
  const [asset, map, manifest] = await Promise.all([
    new GLTFLoader().loadAsync(new URL('../assets/photoreal/mh_player.glb', import.meta.url).href),
    get(new URL('../animation/metahuman-map.json', import.meta.url)),
    get(new URL('manifest.json', base))
  ]);
  const model = asset.scene;
  scene.add(model);
  model.traverse(node => {
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
      node.castShadow = true;
    }
  });
  const rig = metaHumanRig(model, map);
  const sampleSoles = soles(model, rig);
  const mixer = new THREE.AnimationMixer(model);
  const cache = new Map();
  const baked = new Map();
  const clips = manifest.clips;
  const transition = manifest.transitions[0];
  const entryFor = id => {
    const entry = clips.find(item => item.id === id);
    if (!entry) throw new Error('Unknown clip: ' + id);
    return entry;
  };
  async function fetchClip(id) {
    if (!cache.has(id)) cache.set(id, get(new URL(entryFor(id).file, base)));
    return cache.get(id);
  }
  async function animation(id, mode) {
    const key = id + '/' + mode;
    if (!baked.has(key)) {
      baked.set(key, (async () => {
        const clip = await fetchClip(id);
        const anchor = id === 'jump' ? await fetchClip('land') : clip;
        const inPlace = mode === 'inPlace';
        const options = raw ? { inPlace, groundedOffset: groundOffset(anchor, rig, sampleSoles) } :
          prepareMotion(clip, rig, sampleSoles, { inPlace, anchor });
        return rig.bake(clip, options);
      })());
    }
    return baked.get(key);
  }
  const select = el('clip');
  clips.forEach(entry => select.add(new Option(entry.label, entry.id)));
  let active, current, elapsed = 0, rate = 1, playing = !capture, change = 0;
  async function choose(id, mode = 'root', blend = false) {
    const token = ++change;
    const entry = entryFor(id);
    const previous = active;
    const next = mixer.clipAction(await animation(id, mode));
    if (token !== change) return;
    if (next !== previous) {
      next.reset().setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
      next.play();
      if (blend && previous) {
        const matched = current.id === transition.from && id === transition.to && mode === transition.variant;
        if (matched) {
          previous.time = transition.outgoingStartS;
          next.time = transition.incomingStartS;
        }
        next.crossFadeFrom(previous, transition.durationS, false);
      }
      else previous?.stop();
    } else next.reset().play();
    current = entry;
    active = next;
    select.value = id;
    elapsed = next.time;
    el('seek').max = next.getClip().duration;
    el('status').textContent = 'CMU ' + entry.trial + ' · ' + (entry.note ?? entry.status);
  }
  function pose(seconds) {
    const duration = active.getClip().duration;
    const time = Math.max(0, Math.min(duration, seconds));
    active.paused = false;
    active.time = time;
    mixer.update(0);
    el('seek').value = time;
    el('time').value = time.toFixed(2) + ' / ' + duration.toFixed(2) + ' s';
  }
  function draw(view = el('view').value) {
    const w = capture ? width : Math.max(1, stage.clientWidth);
    const h = capture ? height : Math.max(1, stage.clientHeight);
    const names = view === 'All' ? shots : shots.filter(([name]) => name === view);
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
    const hip = rig.joints.hips.getWorldPosition(new THREE.Vector3());
    const target = new THREE.Vector3(hip.x, .89 + Math.max(0, hip.y - 1.02) * .65, hip.z);
    key.position.set(hip.x + 3, 7, hip.z + 4);
    key.target.position.set(hip.x, 0, hip.z);
    key.target.updateMatrixWorld();
    names.forEach(([, offset], i) => {
      const start = Math.floor(i * w / names.length), stop = Math.floor((i + 1) * w / names.length);
      const aspect = (stop - start) / h;
      const halfHeight = Math.max(1.18, .52 / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.near = .01;
      camera.far = 40;
      camera.updateProjectionMatrix();
      camera.position.copy(target).add(offset).add(new THREE.Vector3(0, .55, 0));
      camera.lookAt(target);
      renderer.setViewport(start, 0, stop - start, h);
      renderer.setScissor(start, 0, stop - start, h);
      renderer.render(scene, camera);
    });
  }
  const onChange = () => {
    const blend = el('blend').checked;
    if (blend) el('mode').value = 'inPlace';
    choose(select.value, el('mode').value, blend).catch(reportError);
  };
  select.addEventListener('change', onChange);
  el('mode').addEventListener('change', onChange);
  el('rate').addEventListener('change', event => { rate = +event.target.value; });
  el('play').addEventListener('click', () => {
    playing = !playing;
    el('play').textContent = playing ? 'Pause' : 'Play';
    if (playing && elapsed >= active.getClip().duration) pose(elapsed = 0);
  });
  el('seek').addEventListener('input', event => pose(elapsed = +event.target.value));
  await choose('walk');
  pose(0);
  select.disabled = el('play').disabled = false;

  if (capture) {
    overlay.width = width;
    overlay.height = height;
    function still(label, time, caption) {
        draw('All');
        context.drawImage(renderer.domElement, 0, 0);
        context.font = '600 20px Segoe UI, sans-serif';
        context.fillStyle = '#e8f3fa';
        shots.forEach(([label], i) => context.fillText(label, i * width / 3 + 18, 32));
        context.fillStyle = '#182832';
        context.fillRect(0, height - 44, width, 44);
        context.fillStyle = '#e8f3fa';
        context.fillText(label + '  /  ' + time.toFixed(2) + ' s  ' + caption, 18, height - 15);
        return overlay.toDataURL('image/jpeg', .89).split(',')[1];
    }
    let outgoing, incoming;
    window.motionCapture = {
      choose,
      frame(time, caption = '') {
        pose(time);
        return still(current.label + '  /  CMU ' + current.trial, time, caption + (raw ? '  •  Pre-IK' : ''));
      },
      async prepareTransition() {
        mixer.stopAllAction();
        outgoing = mixer.clipAction(await animation('walk', 'inPlace')).reset().play();
        incoming = mixer.clipAction(await animation('jog', 'inPlace')).reset().play();
      },
      transition(time) {
        const fadeStart = .35;
        const weight = THREE.MathUtils.clamp((time - fadeStart) / transition.durationS, 0, 1);
        outgoing.time = transition.outgoingStartS + time - fadeStart;
        incoming.time = (transition.incomingStartS + Math.max(0, time - fadeStart)) % incoming.getClip().duration;
        outgoing.setEffectiveWeight(1 - weight);
        incoming.setEffectiveWeight(weight);
        mixer.update(0);
        return still('Walk to jog  /  In-place crossfade', time, '• 200 ms fade');
      },
      duration: () => active.getClip().duration
    };
  } else {
    let prevTime;
    renderer.setAnimationLoop(ms => {
      const delta = Math.min(.1, (ms - (prevTime ?? ms)) / 1000) * rate;
      prevTime = ms;
      if (playing && elapsed < active.getClip().duration) {
        mixer.update(delta);
        elapsed = active.time;
        el('seek').value = elapsed;
        el('time').value = elapsed.toFixed(2) + ' / ' + active.getClip().duration.toFixed(2) + ' s';
      } else if (playing && current.loop) pose(elapsed = 0);
      draw();
    });
  }
}

function reportError(error) {
  window.motionError = error.message;
  el('status').textContent = error.message;
  console.error(error);
}
init().catch(reportError);
