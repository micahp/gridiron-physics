// Photoreal player experiment viewer. Standalone: shares nothing with the
// week7/autonomous renderer. Loads GLB equipment meshes, reports mesh stats.
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const UNIT = 'm'; // 1 scene unit = 1 meter

const viewport = document.getElementById('viewport');
const dropZone = document.getElementById('drop');
const statsEl = document.getElementById('stats');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101418);

const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);
camera.position.set(0.8, 0.6, 1.6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.25, 0);
controls.enableDamping = true;

// Lighting: key + fill + rim, PBR-friendly.
const key = new THREE.DirectionalLight(0xffffff, 3.0);
key.position.set(2, 3, 2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.1;
key.shadow.camera.far = 20;
key.shadow.camera.left = -2; key.shadow.camera.right = 2;
key.shadow.camera.top = 2; key.shadow.camera.bottom = -2;
key.shadow.bias = -0.0004;
scene.add(key);
scene.add(new THREE.HemisphereLight(0x9db4c8, 0x2a2622, 0.9));
const rim = new THREE.DirectionalLight(0xbfd8ff, 1.2);
rim.position.set(-2, 1.5, -2.5);
scene.add(rim);

// Ground.
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1a2129, roughness: 0.95 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(5, 64), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(10, 50, 0x33414f, 0x212b34);
scene.add(grid);

// --- Mesh stats -------------------------------------------------------------
const REAL_TARGETS = { helmet: 0.18, cleat: 0.30 }; // rough real-world max dimension (m)

function countGeometry(root) {
  let tris = 0, verts = 0, meshes = 0;
  root.traverse((o) => {
    if (o.isMesh && o.geometry) {
      meshes += 1;
      const g = o.geometry;
      verts += g.attributes.position ? g.attributes.position.count : 0;
      tris += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
    }
  });
  return { tris: Math.round(tris), verts, meshes };
}

// Non-manifold heuristic: edges shared by != 2 triangles (indexed geometry only).
function nonManifoldCount(root) {
  let flagged = 0, checked = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.index) return;
    checked += 1;
    const g = o.geometry, idx = g.index.array, pos = g.attributes.position;
    const edges = new Map();
    const key = (a, b) => a < b ? a + '_' + b : b + '_' + a;
    for (let i = 0; i < idx.length; i += 3) {
      const t = [idx[i], idx[i + 1], idx[i + 2]];
      for (let e = 0; e < 3; e++) {
        const k = key(t[e], t[(e + 1) % 3]);
        edges.set(k, (edges.get(k) || 0) + 1);
      }
    }
    let bad = 0;
    for (const c of edges.values()) if (c !== 2) bad += 1;
    // Duplicated-position vertices (welded seams) inflate this; report raw count.
    flagged += bad;
  });
  return { flagged, checked };
}

function fmtBox(box) {
  const s = new THREE.Vector3(); box.getSize(s);
  return `${s.x.toFixed(3)} × ${s.y.toFixed(3)} × ${s.z.toFixed(3)} ${UNIT}`;
}

function scaleVerdict(name, box) {
  const s = new THREE.Vector3(); box.getSize(s);
  const maxDim = Math.max(s.x, s.y, s.z);
  const target = REAL_TARGETS[name.toLowerCase()] || null;
  if (!target) return '';
  const ratio = maxDim / target;
  if (ratio > 3 || ratio < 0.33) {
    return `<div class="warn">Scale: max dim ${maxDim.toFixed(3)} ${UNIT} vs ~${target} ${UNIT} expected — scale is off by ~${ratio.toFixed(1)}×</div>`;
  }
  return `<div class="ok">Scale: max dim ${maxDim.toFixed(3)} ${UNIT} vs ~${target} ${UNIT} expected</div>`;
}

const loadedFiles = [];

function addStatsCard(name, root) {
  const c = countGeometry(root);
  const nm = nonManifoldCount(root);
  const box = new THREE.Box3().setFromObject(root);
  const card = document.createElement('div');
  card.className = 'file-card';
  card.innerHTML = `
    <div class="name">${name}</div>
    <table>
      <tr><td>triangles</td><td>${c.tris.toLocaleString()}</td></tr>
      <tr><td>vertices</td><td>${c.verts.toLocaleString()}</td></tr>
      <tr><td>meshes</td><td>${c.meshes}</td></tr>
      <tr><td>bounds (X·Y·Z)</td><td>${fmtBox(box)}</td></tr>
    </table>
    ${scaleVerdict(name, box)}
    ${c.tris > 150000 ? `<div class="warn">Triangle budget: ${c.tris.toLocaleString()} — 22 animated players × this is ${(c.tris * 22 / 1e6).toFixed(1)}M tris, will need LOD/decimation</div>` : ''}
    ${nm.checked ? `<div class="${nm.flagged > 0 ? 'warn' : 'ok'}">Non-manifold edges: ${nm.flagged.toLocaleString()} across ${nm.checked} indexed mesh(es)</div>` : '<div class="warn">Geometry is non-indexed; manifold check skipped</div>'}
  `;
  statsEl.appendChild(card);
}

// --- Loading ----------------------------------------------------------------
const root = new THREE.Group();
scene.add(root);

function fitCamera() {
  const box = new THREE.Box3().setFromObject(root);
  // Skinned meshes report their *bind-pose* geometry bounds (tiny, near the
  // origin); expand the box with the live skeleton bone positions instead.
  root.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton) {
      const p = new THREE.Vector3();
      o.skeleton.bones.forEach((b) => { b.getWorldPosition(p); box.expandByPoint(p); });
    }
  });
  if (box.isEmpty()) return;
  const center = new THREE.Vector3(); box.getCenter(center);
  const size = new THREE.Vector3(); box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.1);
  const dist = maxDim / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.6;
  controls.target.copy(center);
  camera.position.set(center.x + dist * 0.7, center.y + dist * 0.4, center.z + dist * 0.7);
}

function wireframe(rootObj, on) {
  rootObj.traverse((o) => {
    if (o.isMesh) {
      o.material.wireframe = on;
    }
  });
}

function backfaces(rootObj, on) {
  rootObj.traverse((o) => {
    if (o.isMesh) o.material.side = on ? THREE.DoubleSide : THREE.FrontSide;
  });
}

function loadGLB(buffer, name) {
  new GLTFLoader().parse(buffer, '', (gltf) => {
    const obj = gltf.scene;
    obj.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    root.add(obj);
    loadedFiles.push({ name, obj });
    document.querySelector('#drop .hint').style.display = 'none';
    const placeholder = 'Nothing loaded. Drop a GLB or open files.';
    if (statsEl.innerHTML.includes(placeholder)) statsEl.innerHTML = '';
    addStatsCard(name, obj);
    fitCamera();
  }, (err) => {
    statsEl.insertAdjacentHTML('afterbegin', `<div class="file-card"><div class="name bad">${name}</div><div class="bad">Failed to parse: ${err && err.message ? err.message : err}</div></div>`);
  });
}

function handleFiles(files) {
  for (const f of files) {
    if (!/\.(glb|gltf)$/i.test(f.name)) continue;
    f.arrayBuffer().then((buf) => loadGLB(buf, f.name));
  }
}

// Drag and drop.
for (const ev of ['dragenter', 'dragover']) {
  viewport.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add('active'); });
}
for (const ev of ['dragleave', 'drop']) {
  viewport.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove('active'); });
}
viewport.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));

// File input.
const fileInput = document.getElementById('file-input');
document.getElementById('btn-files').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => { handleFiles(fileInput.files); fileInput.value = ''; });
document.getElementById('btn-clear').addEventListener('click', () => {
  while (root.children.length) root.remove(root.children[0]);
  statsEl.innerHTML = 'Nothing loaded. Drop a GLB or open files.';
  document.querySelector('#drop .hint').style.display = '';
});

// Toggle handlers.
document.getElementById('chk-grid').addEventListener('change', (e) => { grid.visible = e.target.checked; });
document.getElementById('chk-shadow').addEventListener('change', (e) => { renderer.shadowMap.enabled = e.target.checked; key.castShadow = e.target.checked; loadedFiles.forEach(f => f.obj.traverse(o => { if (o.isMesh) o.material.needsUpdate = true; })); });
document.getElementById('chk-wire').addEventListener('change', (e) => loadedFiles.forEach(f => wireframe(f.obj, e.target.checked)));
document.getElementById('chk-hollow').addEventListener('change', (e) => loadedFiles.forEach(f => backfaces(f.obj, e.target.checked)));

// Resize + loop.
function resize() {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
