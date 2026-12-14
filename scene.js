import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { updateFinancialDashboard } from './finance.js';

const wrap = document.getElementById('canvas-wrap');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe5f0);
scene.fog = new THREE.FogExp2(0xdbe5f0, 0.00075);

const camera = new THREE.PerspectiveCamera(44, innerWidth / innerHeight, 0.25, 1600);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
wrap.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.rotateSpeed = 0.72;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 2.5;
controls.maxDistance = 520;
controls.autoRotateSpeed = 0.85;

scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 1.05));
const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
sun.position.set(95, 155, 75);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 480;
sun.shadow.camera.left = -150; sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150;
scene.add(sun);

function makeTex(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Bright German Industrial Epoxy Concrete Floor
const floorTex = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#d3dce6'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(100,116,139,0.22)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(10, 10, w - 20, h - 20);
}, 18, 26);

// White Insulated Sandwich Wall Panels
const wallTex = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#cbd5e1';
  for (let x = 0; x < w; x += 24) ctx.fillRect(x, 0, 3, h);
  ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, h - 18, w, 18);
}, 14, 2);

const boxTex = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c89b6e'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, w/2 - 5, h/2 - 5); ctx.strokeRect(w/2 + 2, 3, w/2 - 5, h/2 - 5);
  ctx.strokeRect(3, h/2 + 2, w/2 - 5, h/2 - 5); ctx.strokeRect(w/2 + 2, h/2 + 2, w/2 - 5, h/2 - 5);
  ctx.fillStyle = '#efe0c4'; ctx.fillRect(w/4 - 6, 0, 12, h); ctx.fillRect(3*w/4 - 6, 0, 12, h);
  for (const [lx, ly] of [[18,20],[146,20],[18,148],[146,148]]) {
    ctx.fillStyle = '#fff'; ctx.fillRect(lx, ly, 42, 28);
    ctx.fillStyle = '#111'; for (let x = lx + 4; x < lx + 36; x += 4) ctx.fillRect(x, ly + 10, 2, 13);
  }
});

const palletTex = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#7c552e'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#b48554'; for (let y = 4; y < h; y += 22) ctx.fillRect(0, y, w, 15);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(8, 52, 26, 16);
});

function makeFloorSign(text, bgHex) {
  const tex = makeTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = bgHex; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2 + 2);
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });
}

const matBox = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.48, metalness: 0.08 });
const matPallet = new THREE.MeshStandardMaterial({ map: palletTex, roughness: 0.85 });
const matWall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.5, metalness: 0.2 });
const matUpright = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.3, metalness: 0.75 });
const matBeam = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.5 });
const matAlum = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 });
const matGlass = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.1, transmission: 0.55, transparent: true, opacity: 0.62 });
const matLED = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 2.3 });
const matLaser = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32 });

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const sphereGeo = new THREE.SphereGeometry(0.5, 14, 12);
const whGroup = new THREE.Group(), shellGroup = new THREE.Group();
scene.add(whGroup, shellGroup);

let state = { area: 1500, height: 10, autoStore: true, autoScale: true, packers: 4, pickers: 4, forklifts: 3, speed: 1, showShell: true, paused: false, walkMode: false };
let dims = { W: 30, L: 50, H: 10 }, asCenter = new THREE.Vector3(24, 4, 38), vasCenter = new THREE.Vector3(6, 2, 16);
let animFL = [], animAGV = [], animP = [], animPick = [], animRobots = [], animLKWs = [], animHumans = [], beacons = [];
let palletsMoved = 0, asPicks = 0;

function addWorkerLabel(par, txt, bg = '#0f172a') {
  const cv = document.createElement('canvas'); cv.width = 290; cv.height = 64;
  const x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(4, 8, 282, 48);
  x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(4, 8, 282, 48);
  x.fillStyle = '#fff'; x.font = 'bold 23px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 145, 33);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(2.1, 0.46, 1); s.position.set(0, 2.25, 0); par.add(s);
}

function addMesh(p, geo, mat, sx, sy, sz, x, y, z, sh = true) {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = sh; m.receiveShadow = true; p.add(m); return m;
}
function addColBox(p, w, h, d, x, y, z, col, r = 0.55, mt = 0.2, sh = true) {
  return addMesh(p, boxGeo, new THREE.MeshStandardMaterial({ color: col, roughness: r, metalness: mt }), w, h, d, x, y, z, sh);
}

function makeWorker(col, label = '', labelBg = '#0f172a', walking = false) {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const vestMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  const legL = new THREE.Group(); legL.position.set(-0.10, 0.78, 0);
  addMesh(legL, cylGeo, pantsMat, 0.14, 0.68, 0.15, 0, -0.34, 0);
  addMesh(legL, boxGeo, bootMat, 0.15, 0.12, 0.24, 0, -0.72, 0.04);
  const legR = new THREE.Group(); legR.position.set(0.10, 0.78, 0);
  addMesh(legR, cylGeo, pantsMat, 0.14, 0.68, 0.15, 0, -0.34, 0);
  addMesh(legR, boxGeo, bootMat, 0.15, 0.12, 0.24, 0, -0.72, 0.04);
  g.add(legL, legR);

  addMesh(g, boxGeo, vestMat, 0.40, 0.56, 0.22, 0, 1.07, 0);
  addColBox(g, 0.42, 0.05, 0.24, 0, 0.95, 0, 0xf1f5f9, 0.2, 0.8, false);
  addColBox(g, 0.42, 0.05, 0.24, 0, 1.15, 0, 0xf1f5f9, 0.2, 0.8, false);

  const armL = new THREE.Group(); armL.position.set(-0.26, 1.30, 0);
  addMesh(armL, cylGeo, sleeveMat, 0.11, 0.48, 0.11, 0, -0.24, 0);
  addMesh(armL, sphereGeo, skinMat, 0.10, 0.10, 0.10, 0, -0.50, 0);
  const armR = new THREE.Group(); armR.position.set(0.26, 1.30, 0);
  addMesh(armR, cylGeo, sleeveMat, 0.11, 0.48, 0.11, 0, -0.24, 0);
  addMesh(armR, sphereGeo, skinMat, 0.10, 0.10, 0.10, 0, -0.50, 0);
  g.add(armL, armR);

  addMesh(g, cylGeo, skinMat, 0.10, 0.10, 0.10, 0, 1.39, 0);
  addMesh(g, sphereGeo, skinMat, 0.22, 0.24, 0.22, 0, 1.53, 0);
  addMesh(g, sphereGeo, vestMat, 0.25, 0.18, 0.25, 0, 1.61, 0);
  addMesh(g, cylGeo, vestMat, 0.29, 0.03, 0.32, 0, 1.58, 0.03);

  if (label) addWorkerLabel(g, label, labelBg);
  animHumans.push({ g, legL, legR, armL, armR, walking, phase: Math.random() * 6.28 });
  return g;
}

// Jungheinrich EKS 215a Autonomous High-Bay AGV (Yellow + Anthracite + Blue Laser Scanner)
function makeJungheinrichAGV(label = 'AGV EKS 215a') {
  const g = new THREE.Group();
  addColBox(g, 1.12, 0.82, 1.65, 0, 0.56, -0.1, 0xfacc15, 0.25, 0.35); // Jungheinrich Yellow
  addColBox(g, 1.14, 0.28, 1.70, 0, 0.22, -0.1, 0x334155, 0.5, 0.6);   // Anthracite skirt
  addColBox(g, 0.14, 4.8, 0.16, -0.36, 2.55, 0.72, 0x1e293b, 0.3, 0.85); // High-reach mast L
  addColBox(g, 0.14, 4.8, 0.16,  0.36, 2.55, 0.72, 0x1e293b, 0.3, 0.85); // High-reach mast R
  // Top Laser Navigation Head + Blue Safety Beacon
  addMesh(g, cylGeo, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }), 0.26, 0.24, 0.26, 0, 5.05, 0.72);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.9 });
  addMesh(g, cylGeo, bMat, 0.16, 0.18, 0.16, 0, 1.08, -0.75, false); beacons.push(bMat);
  // Blue floor safety projection cone
  addMesh(g, boxGeo, matLaser, 1.35, 0.02, 1.6, 0, 0.02, 1.55, false);
  addWorkerLabel(g, label, '#0284c7');

  // Elevating Fork Carriage + Pallet
  const lift = new THREE.Group();
  addColBox(lift, 0.12, 0.05, 1.18, -0.28, 0.16, 1.35, 0x475569, 0.25, 0.85);
  addColBox(lift, 0.12, 0.05, 1.18,  0.28, 0.16, 1.35, 0x475569, 0.25, 0.85);
  addMesh(lift, boxGeo, matPallet, 1.0, 0.14, 1.2, 0, 0.26, 1.38);
  addMesh(lift, boxGeo, matBox, 0.94, 1.02, 1.14, 0, 0.84, 1.38);
  g.add(lift); g.userData.lift = lift;
  return g;
}

// Manual Electric Forklift with Seated Driver
function makeManualForklift(driverLabel = '') {
  const g = new THREE.Group();
  addColBox(g, 1.18, 0.68, 1.85, 0, 0.58, -0.05, 0xf59e0b, 0.28, 0.35);
  addColBox(g, 1.16, 0.78, 0.52, 0, 0.65, -0.92, 0x1e293b, 0.45, 0.6);
  for (const gx of [-0.52, 0.52]) for (const gz of [-0.62, 0.48]) addColBox(g, 0.06, 1.25, 0.06, gx, 1.52, gz, 0x1e293b, 0.35, 0.75);
  addColBox(g, 1.12, 0.06, 1.18, 0, 2.15, -0.07, 0x1e293b, 0.35, 0.75);
  const bMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
  addMesh(g, cylGeo, bMat, 0.14, 0.16, 0.14, 0, 2.26, -0.45, false); beacons.push(bMat);
  addColBox(g, 0.11, 2.75, 0.14, -0.38, 1.48, 0.98, 0x0f172a, 0.3, 0.85);
  addColBox(g, 0.11, 2.75, 0.14,  0.38, 1.48, 0.98, 0x0f172a, 0.3, 0.85);
  addColBox(g, 0.13, 0.05, 1.18, -0.30, 0.16, 1.65, 0x475569, 0.25, 0.85);
  addColBox(g, 0.13, 0.05, 1.18,  0.30, 0.16, 1.65, 0x475569, 0.25, 0.85);
  const drv = new THREE.Group();
  addColBox(drv, 0.38, 0.48, 0.22, 0, 1.38, -0.22, 0xf97316, 0.45, 0.05);
  addMesh(drv, sphereGeo, new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.7 }), 0.22, 0.22, 0.22, 0, 1.74, -0.22);
  addMesh(drv, sphereGeo, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }), 0.25, 0.16, 0.25, 0, 1.82, -0.22);
  if (driverLabel) addWorkerLabel(drv, driverLabel, '#c2410c');
  g.add(drv);
  const cargo = new THREE.Group();
  addMesh(cargo, boxGeo, matPallet, 1.0, 0.14, 1.2, 0, 0.26, 1.65);
  addMesh(cargo, boxGeo, matBox, 0.94, 1.02, 1.14, 0, 0.84, 1.65);
  g.add(cargo); g.userData.cargo = cargo; return g;
}

function makePackStation(x, z, workerCol, label) {
  const g = new THREE.Group();
  addColBox(g, 0.85, 0.02, 1.35, -1.0, 0.01, 0, 0x1e293b, 0.9, 0.05, false);
  for (const lx of [-0.55, 0.55]) for (const lz of [-0.75, 0.75]) addColBox(g, 0.06, 0.88, 0.06, lx, 0.44, lz, 0x334155, 0.3, 0.8);
  addColBox(g, 1.25, 0.06, 1.65, 0, 0.90, 0, 0xd6b07c, 0.55, 0.05);
  addColBox(g, 0.05, 1.15, 0.05, 0.55, 1.48, -0.75, 0x334155, 0.3, 0.8);
  addColBox(g, 0.05, 1.15, 0.05, 0.55, 1.48,  0.75, 0x334155, 0.3, 0.8);
  addColBox(g, 0.42, 0.04, 1.55, 0.42, 1.75, 0, 0x64748b, 0.4, 0.6);
  addColBox(g, 0.04, 0.32, 0.48, 0.38, 1.26, -0.32, 0x0f172a, 0.2, 0.6);
  addColBox(g, 0.04, 0.32, 0.48, 0.38, 1.26,  0.24, 0x0f172a, 0.2, 0.6);
  addMesh(g, boxGeo, matBox, 0.42, 0.34, 0.44, -0.15, 1.10, 0.05);
  if (label) {
    const w = makeWorker(workerCol, label, '#15803d', false);
    w.position.set(-1.0, 0, 0); g.add(w);
  }
  g.position.set(x, 0, z); return g;
}

// Konfektionierung Shrink-Wrap Tunnel Machine (Einschrumpfen)
function makeShrinkTunnel(x, z) {
  const g = new THREE.Group();
  addColBox(g, 3.6, 0.85, 0.95, 0, 0.425, 0, 0x334155, 0.4, 0.7);
  addColBox(g, 1.5, 0.88, 1.12, 0, 1.25, 0, 0x0284c7, 0.3, 0.5); // Blue heat tunnel hood
  addColBox(g, 0.4, 0.55, 0.25, 0.95, 1.15, 0.45, 0x0f172a, 0.3, 0.5); // Control panel
  addMesh(g, boxGeo, matBox, 0.42, 0.30, 0.42, -1.2, 1.0, 0);
  addMesh(g, boxGeo, matBox, 0.42, 0.30, 0.42,  1.2, 1.0, 0);
  g.position.set(x, 0, z); return g;
}

function makeCarrierLKW(x, dockZ, brandCol, activeCycle, phase) {
  const root = new THREE.Group();
  addColBox(root, 3.0, 3.6, 0.24, x, 1.8, dockZ + 0.08, 0x334155, 0.5, 0.5, false);
  addColBox(root, 2.7, 3.3, 0.12, x, 1.65, dockZ + 0.12, 0x0f172a, 0.8, 0.2, false);
  addMesh(root, cylGeo, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }), 0.16, 1.1, 0.16, x - 1.65, 0.55, dockZ + 0.5);
  addMesh(root, cylGeo, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }), 0.16, 1.1, 0.16, x + 1.65, 0.55, dockZ + 0.5);
  addColBox(root, 0.12, 3.2, 0.12, x + 1.85, 1.6, dockZ - 0.6, 0x1e293b, 0.4, 0.7);
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });
  const grnMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.1 });
  addMesh(root, cylGeo, redMat, 0.18, 0.08, 0.18, x + 1.85, 3.28, dockZ - 0.46, false);
  addMesh(root, cylGeo, grnMat, 0.18, 0.08, 0.18, x + 1.85, 2.92, dockZ - 0.46, false);

  const truck = new THREE.Group();
  addColBox(truck, 2.55, 0.16, 11.4, 0, 1.22, -5.8, 0x334155, 0.6, 0.4);
  addColBox(truck, 2.55, 0.12, 11.4, 0, 3.92, -5.8, 0xf8fafc, 0.35, 0.2);
  addColBox(truck, 0.10, 2.65, 11.4, -1.24, 2.58, -5.8, 0xf8fafc, 0.35, 0.2);
  addColBox(truck, 0.10, 2.65, 11.4,  1.24, 2.58, -5.8, 0xf8fafc, 0.35, 0.2);
  addColBox(truck, 2.58, 0.55, 11.42, 0, 2.8, -5.8, brandCol, 0.35, 0.3);
  addColBox(truck, 2.45, 2.35, 2.8, 0, 1.85, -13.1, 0x1e293b, 0.3, 0.4);
  const loadPallets = [];
  for (let i = 0; i < 4; i++) loadPallets.push(addMesh(truck, boxGeo, matBox, 1.9, 1.25, 2.1, 0, 1.95, -9.5 + i * 2.4));
  truck.position.set(x, 0, dockZ - 0.3);
  root.add(truck); whGroup.add(root);
  animLKWs.push({ truck, redMat, grnMat, loadPallets, dockZ: dockZ - 0.3, active: activeCycle, t: phase, sp: 0.045 });
}

function buildAutoStore(x0, z0, cols, rows, tiers) {
  const g = new THREE.Group(), cW = 0.95, cD = 1.15, tH = 0.48;
  const totW = cols * cW, totD = rows * cD, totH = tiers * tH;
  asCenter.set(x0 + totW / 2, totH / 2, z0 + totD / 2);

  const bins = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.4, metalness: 0.25 }), cols * rows * tiers);
  const d = new THREE.Object3D(); let idx = 0;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) for (let t = 0; t < tiers; t++) {
    d.scale.set(cW - 0.10, tH - 0.06, cD - 0.10);
    d.position.set(x0 + c * cW + cW / 2, t * tH + tH / 2 + 0.05, z0 + r * cD + cD / 2);
    d.updateMatrix(); bins.setMatrixAt(idx++, d.matrix);
  }
  g.add(bins);

  for (let c = 0; c <= cols; c++) addMesh(g, boxGeo, matAlum, 0.06, 0.10, totD, x0 + c * cW, totH + 0.09, z0 + totD / 2, false);
  for (let r = 0; r <= rows; r++) addMesh(g, boxGeo, matAlum, totW, 0.10, 0.06, x0 + totW / 2, totH + 0.09, z0 + r * cD, false);

  for (let p = 0; p < 2; p++) {
    const px = x0 + totW * (0.3 + p * 0.4), pz = z0 - 0.55;
    addColBox(g, 1.5, 1.05, 0.9, px, 0.525, pz, 0x334155, 0.4, 0.6);
    addColBox(g, 1.1, 0.08, 0.7, px, 1.08, pz, 0x0f172a, 0.3, 0.5);
    addColBox(g, 0.55, 0.38, 0.05, px, 1.65, pz + 0.3, 0x38bdf8, 0.2, 0.4, false);
  }

  const nBots = Math.max(4, Math.min(16, Math.round((cols * rows) / 14)));
  for (let i = 0; i < nBots; i++) {
    const bot = new THREE.Group();
    addColBox(bot, 0.85, 0.40, 0.95, 0, 0.25, 0, 0xdc2626, 0.25, 0.35);
    addColBox(bot, 0.78, 0.14, 0.88, 0, 0.50, 0, 0xffffff, 0.2, 0.2);
    g.add(bot);
    const alongX = i % 2 === 0;
    animRobots.push({
      mesh: bot, y: totH + 0.14, alongX,
      fixed: alongX ? (z0 + ((i % rows) + 0.5) * cD) : (x0 + ((i % cols) + 0.5) * cW),
      min: alongX ? x0 + 0.5 : z0 + 0.5, max: alongX ? x0 + totW - 0.5 : z0 + totD - 0.5,
      t: i / nBots, dir: i % 3 ? 1 : -1, sp: 0.16 + (i % 4) * 0.03
    });
  }
  whGroup.add(g); return cols * rows * tiers;
}

function syncSliders() {
  document.getElementById('in-pack').value = state.packers;
  document.getElementById('val-pack').textContent = state.packers;
  document.getElementById('in-pick').value = state.pickers;
  document.getElementById('val-pick').textContent = state.pickers;
  document.getElementById('in-fl').value = state.forklifts;
  document.getElementById('val-fl').textContent = state.forklifts;
}

function rebuild() {
  whGroup.clear(); shellGroup.clear();
  animFL = []; animAGV = []; animP = []; animPick = []; animRobots = []; animLKWs = []; animHumans = []; beacons = [];

  const A = state.area, H = state.height;
  const W = Math.max(30, Math.round(Math.sqrt(A / 1.66) / 2) * 2);
  const L = Math.round(A / W); dims = { W, L, H };
  const lvls = Math.max(4, Math.floor((H - 1.5) / 1.6));
  const dz = Math.min(14, Math.max(10, L * 0.18));
  const pw = Math.min(20, Math.max(11, W * 0.28));
  const maxX = W - pw - 2.5, recW = W * 0.35;

  const targetLKWs = Math.min(20, Math.max(4, Math.round(3 + (A / 1000) * 1.1)));
  addColBox(whGroup, W + 28, 0.18, 30, W / 2, -0.14, -15, 0x334155, 0.92, 0.05, false);

  const offTarget = Math.max(60, Math.round(A * 0.06));
  const offD = Math.min(dz - 1.6, Math.max(7.5, Math.sqrt(offTarget * 0.7)));
  const offW = Math.min(W * 0.26, Math.max(7.5, offTarget / offD));
  const actualOff = Math.round(offW * offD), offH = A >= 6000 ? 6.2 : 3.3;

  const carrierCols = [0xfacc15, 0xdc2626, 0x78350f, 0x1d4ed8];
  const leftSlots = Math.floor(targetLKWs / 2), rightSlots = targetLKWs - leftSlots;
  const leftSpan = (W / 2 - offW / 2) - 2.5, rightStart = W / 2 + offW / 2 + 2.5;
  let lkwCount = 0;
  for (let i = 0; i < leftSlots; i++) {
    const lx = 2.5 + (i + 0.5) * (leftSpan / Math.max(1, leftSlots));
    if (lx < W / 2 - offW / 2 - 1.2) { makeCarrierLKW(lx, 0, carrierCols[lkwCount % 4], lkwCount < 5, (lkwCount * 0.21) % 1); lkwCount++; }
  }
  for (let i = 0; i < rightSlots; i++) {
    const lx = rightStart + (i + 0.5) * (leftSpan / Math.max(1, rightSlots));
    if (lx < W - 2.0) { makeCarrierLKW(lx, 0, carrierCols[lkwCount % 4], lkwCount < 5, (lkwCount * 0.21) % 1); lkwCount++; }
  }
  document.getElementById('live-lkw').textContent = `${lkwCount} DOCKS`;

  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.36, metalness: 0.14 });
  addMesh(whGroup, boxGeo, floorMat, W, 0.2, L, W / 2, -0.1, L / 2, false);
  addColBox(whGroup, recW, 0.02, dz - 1, recW / 2 + 0.5, 0.01, dz / 2, 0x3b82f6, 0.7, 0.05, false);
  addColBox(whGroup, recW, 0.02, dz - 1, W - recW / 2 - 0.5, 0.01, dz / 2, 0x10b981, 0.7, 0.05, false);
  addColBox(whGroup, pw, 0.02, (L - dz) * 0.44, W - pw / 2 - 1.2, 0.01, dz + (L - dz) * 0.24, 0xf59e0b, 0.7, 0.05, false);
  addColBox(whGroup, 1.2, 0.03, L - 2, 0.8, 0.015, L / 2, 0x16a34a, 0.7, 0.05, false);
  addColBox(whGroup, 1.2, 0.03, L - 2, W - 0.8, 0.015, L / 2, 0x16a34a, 0.7, 0.05, false);

  addMesh(whGroup, boxGeo, makeFloorSign('1. WARENEINGANG', '#1d4ed8'), 5.4, 0.03, 1.2, recW / 2, 0.02, dz - 1.4, false);
  addMesh(whGroup, boxGeo, makeFloorSign('5. WARENAUSGANG', '#047857'), 5.4, 0.03, 1.2, W - recW / 2, 0.02, dz - 1.4, false);
  addMesh(whGroup, boxGeo, makeFloorSign('4. PACKLINIE', '#b45309'), 5.2, 0.03, 1.2, W - pw / 2 - 1, 0.02, dz + 1.1, false);

  // 3. Konfektionierung (Co-Packing + Shrink Tunnel) & Retouren / QC
  const vasZ0 = dz + 2.0, vasD = 12.0, vasW = 9.2;
  vasCenter.set(2.0 + vasW / 2, 2.0, vasZ0 + vasD / 2);
  addColBox(whGroup, vasW, 0.025, vasD, 2.0 + vasW / 2, 0.012, vasZ0 + vasD / 2, 0x7c3aed, 0.65, 0.05, false);
  addMesh(whGroup, boxGeo, makeFloorSign('KONFEKTIONIERUNG', '#6d28d9'), 5.6, 0.03, 1.1, 2.0 + vasW / 2, 0.025, vasZ0 + 0.8, false);
  whGroup.add(makeShrinkTunnel(5.6, vasZ0 + 3.4));
  addColBox(whGroup, 3.2, 0.88, 1.1, 5.6, 0.44, vasZ0 + 6.4, 0xe2e8f0, 0.4, 0.2);
  addColBox(whGroup, 4.4, 0.03, 3.2, 5.6, 0.018, vasZ0 + 9.8, 0x0ea5e9, 0.65, 0.05, false);
  addMesh(whGroup, boxGeo, makeFloorSign('RETOUREN / QC', '#0369a1'), 4.0, 0.03, 0.9, 5.6, 0.025, vasZ0 + 8.6, false);
  addColBox(whGroup, 2.6, 0.88, 1.0, 5.6, 0.44, vasZ0 + 10.2, 0xf1f5f9, 0.4, 0.2);

  // 4. Blocklagerfläche (Floor-Stacked Euro-Pallets)
  const blZ0 = vasZ0 + vasD + 1.8;
  if (blZ0 + 8 < L - 3) {
    addColBox(whGroup, 8.8, 0.02, 7.6, 6.2, 0.012, blZ0 + 3.8, 0x475569, 0.8, 0.05, false);
    addMesh(whGroup, boxGeo, makeFloorSign('BLOCKLAGER', '#334155'), 4.6, 0.03, 1.0, 6.2, 0.025, blZ0 + 0.7, false);
    for (let bx = 2.8; bx <= 9.2; bx += 1.6) {
      for (let bz = blZ0 + 2.2; bz <= blZ0 + 6.2; bz += 1.6) {
        addMesh(whGroup, boxGeo, matPallet, 1.0, 0.14, 1.2, bx, 0.08, bz);
        addMesh(whGroup, boxGeo, matBox, 0.94, 1.0, 1.14, bx, 0.65, bz);
        if ((Math.round(bx + bz) % 2) === 0) {
          addMesh(whGroup, boxGeo, matPallet, 1.0, 0.14, 1.2, bx, 1.22, bz);
          addMesh(whGroup, boxGeo, matBox, 0.94, 1.0, 1.14, bx, 1.79, bz);
        }
      }
    }
  }

  // 5. Glass Office
  addColBox(whGroup, offW, 0.18, offD, W / 2, 0.09, offD / 2 + 0.4, 0xf1f5f9, 0.5, 0.1);
  addColBox(whGroup, offW, 0.22, offD, W / 2, offH, offD / 2 + 0.4, 0x1e293b, 0.4, 0.5);
  addMesh(whGroup, boxGeo, matGlass, offW, offH - 0.2, 0.1, W / 2, offH / 2, offD + 0.4, false);
  addMesh(whGroup, boxGeo, matGlass, 0.1, offH - 0.2, offD, W / 2 - offW / 2, offH / 2, offD / 2 + 0.4, false);
  addMesh(whGroup, boxGeo, matGlass, 0.1, offH - 0.2, offD, W / 2 + offW / 2, offH / 2, offD / 2 + 0.4, false);

  // 6. 5-Level High-Bay Pallet Racks
  const rXs = [], bZs = [], aisleXs = [];
  for (let x = 3; x < maxX; x += 5.8) {
    rXs.push(x); if (x + 1.25 < maxX) rXs.push(x + 1.25);
    if (x + 3.5 < maxX) aisleXs.push(x + 3.55);
  }
  for (let z = dz + 4; z < L - 3; z += 2.8) bZs.push(z);
  const validBays = [];
  for (const rx of rXs) for (const rz of bZs) {
    if (rx < 12.2 && rz < blZ0 + 8.5) continue;
    validBays.push([rx, rz]);
  }
  const totBays = validBays.length, totPal = totBays * lvls * 2;
  const uM = new THREE.InstancedMesh(boxGeo, matUpright, totBays * 2);
  const bM = new THREE.InstancedMesh(boxGeo, matBeam, totBays * lvls);
  const pM = new THREE.InstancedMesh(boxGeo, matPallet, totPal);
  const cM = new THREE.InstancedMesh(boxGeo, matBox, totPal);
  cM.castShadow = true; cM.receiveShadow = true;
  const d = new THREE.Object3D(), rH = lvls * 1.6 + 0.3;
  let ui = 0, bi = 0, pi = 0;

  for (const [rx, rz] of validBays) {
    d.scale.set(1.05, rH, 0.12);
    d.position.set(rx, rH / 2, rz - 1.3); d.updateMatrix(); uM.setMatrixAt(ui++, d.matrix);
    d.position.set(rx, rH / 2, rz + 1.3); d.updateMatrix(); uM.setMatrixAt(ui++, d.matrix);
    for (let lv = 0; lv < lvls; lv++) {
      const by = 0.15 + lv * 1.6;
      d.scale.set(1.05, 0.12, 2.7); d.position.set(rx, by, rz); d.updateMatrix(); bM.setMatrixAt(bi++, d.matrix);
      for (const po of [-0.65, 0.65]) {
        const ok = ((Math.sin(rx * 12.9 + rz * 78.2 + lv * 37.7 + po) * 43758.5) % 1 + 1) % 1 < 0.86;
        if (ok) {
          d.scale.set(1.0, 0.14, 1.2); d.position.set(rx, by + 0.13, rz + po); d.updateMatrix(); pM.setMatrixAt(pi, d.matrix);
          d.scale.set(0.94, 1.02, 1.14); d.position.set(rx, by + 0.71, rz + po); d.updateMatrix(); cM.setMatrixAt(pi, d.matrix);
        } else { d.scale.set(0, 0, 0); d.updateMatrix(); pM.setMatrixAt(pi, d.matrix); cM.setMatrixAt(pi, d.matrix); }
        pi++;
      }
    }
  }
  whGroup.add(uM, bM, pM, cM);

  // 7. AutoStore Cube + Packing Line (Packer 1 & Packer 2)
  let asBins = 0;
  if (state.autoStore) {
    const asCols = Math.max(6, Math.min(16, Math.floor((pw - 2.2) / 0.95)));
    const asRows = Math.max(8, Math.min(20, Math.floor(((L - dz) * 0.42) / 1.15)));
    const asTiers = Math.max(8, Math.min(16, Math.floor((H - 2.2) / 0.48)));
    asBins = buildAutoStore(W - pw - 0.6, dz + (L - dz) * 0.50, asCols, asRows, asTiers);
  }
  const nSt = state.packers, cx = W - 2.6, cLen = Math.max(16, (L - dz) * 0.44), cZ = dz + 2.2;
  addColBox(whGroup, 0.9, 0.85, cLen, cx, 0.425, cZ + cLen / 2, 0x334155, 0.4, 0.7);
  addColBox(whGroup, 0.78, 0.06, cLen - 0.2, cx, 0.88, cZ + cLen / 2, 0xe2e8f0, 0.25, 0.8);
  const perSide = Math.ceil(nSt / 2);
  for (let i = 0; i < nSt; i++) {
    const col2 = i >= perSide, idx = col2 ? i - perSide : i;
    const sz = cZ + 1.4 + (idx * (cLen - 2.8)) / Math.max(1, perSide - 1);
    const sx = col2 ? cx - 6.0 : cx - 2.4;
    whGroup.add(makePackStation(sx, sz, col2 ? 0x0ea5e9 : 0x22c55e, i < 2 ? `Packer ${i + 1}` : ''));
  }
  for (let i = 0; i < 10; i++) {
    const p = addMesh(whGroup, boxGeo, matBox, 0.48, 0.36, 0.48, cx, 1.08, cZ);
    animP.push({ mesh: p, t: i / 10, sZ: cZ + cLen - 0.8, eZ: cZ + 0.8 });
  }

  // 8. Jungheinrich EKS 215a AGVs + All 10 Labeled Staff
  const safeLanes = aisleXs.filter(x => x > 12.2);
  if (!safeLanes.length) safeLanes.push(maxX - 1.5);
  for (let i = 0; i < 2; i++) {
    const agv = makeJungheinrichAGV(`AGV EKS 215a #${i + 1}`); whGroup.add(agv);
    animAGV.push({ mesh: agv, x: safeLanes[i % safeLanes.length], z1: dz + 3.0, z2: L - 5.5, t: i * 0.5, dir: i % 2 ? 1 : -1, sp: 0.048 });
  }
  const fl = makeManualForklift('Forklift 1'); whGroup.add(fl);
  animFL.push({ mesh: fl, x: safeLanes[safeLanes.length - 1], z1: dz + 2.5, z2: L - 5.5, t: 0.25, dir: 1, sp: 0.06 });

  for (let i = 0; i < 2; i++) {
    const pk = makeWorker(0x3b82f6, `Picker ${i + 1}`, '#1d4ed8', true); whGroup.add(pk);
    const ax = aisleXs.length ? aisleXs[i % aisleXs.length] : W / 2;
    animPick.push({ mesh: pk, x: ax + 0.85, z1: blZ0 + 2, z2: L - 5, t: i * 0.45, dir: i % 2 ? 1 : -1, sp: 0.072 });
  }
  const sRec = makeWorker(0xf97316, 'Wareneingang', '#c2410c', false); sRec.position.set(4.5, 0, 4.5); whGroup.add(sRec);
  const sVas = makeWorker(0xa855f7, 'Konfektionierung', '#6d28d9', false); sVas.position.set(5.6, 0, vasZ0 + 4.8); whGroup.add(sVas);
  const sRet = makeWorker(0x0ea5e9, 'Retouren / QC', '#0369a1', false); sRet.position.set(5.6, 0, vasZ0 + 11.4); whGroup.add(sRet);
  const sAs = makeWorker(0xdc2626, state.autoStore ? 'AutoStore Port' : 'Warenausgang', '#b91c1c', false);
  sAs.position.set(state.autoStore ? asCenter.x : W - 5.0, 0, state.autoStore ? (dz + (L - dz) * 0.50 - 1.5) : 4.5); whGroup.add(sAs);
  const sSup = makeWorker(0xeab308, 'Schichtleiter', '#a16207', false); sSup.position.set(W / 2, 0, dz + 1.8); whGroup.add(sSup);

  // 9. Insulated Sandwich Walls, Steel Roof Trusses & High-Bay LEDs
  addMesh(shellGroup, boxGeo, matWall, W, H, 0.3, W / 2, H / 2, L + 0.15, false);
  addMesh(shellGroup, boxGeo, matWall, 0.3, H, L, -0.15, H / 2, L / 2, false);
  addMesh(shellGroup, boxGeo, matWall, 0.3, H, L, W + 0.15, H / 2, L / 2, false);
  for (let z = 6; z < L; z += 8) {
    addColBox(shellGroup, W, 0.25, 0.25, W / 2, H - 0.35, z, 0x334155, 0.4, 0.8, false);
    for (let x = 6; x < W - 4; x += 10) addMesh(shellGroup, boxGeo, matLED, 1.4, 0.12, 0.5, x, H - 0.55, z, false);
  }
  shellGroup.visible = state.showShell;

  updateFinancialDashboard({
    area: A, dims, officeArea: actualOff, pallets: Math.round(totPal * 0.86),
    autoStoreBins: asBins, autoStoreOn: state.autoStore,
    packers: state.packers, pickers: state.pickers, forklifts: state.forklifts
  });
}

function setCam(m) {
  const { W, L } = dims, d = Math.max(W, L) * 1.15;
  state.walkMode = (m === 'walk');
  document.getElementById('walk-pad').style.display = state.walkMode ? 'block' : 'none';
  controls.maxDistance = state.walkMode ? 6 : d * 3.5;
  if (m === 'iso')  { camera.position.set(W + d * .55, d * .62, -d * .48); controls.target.set(W / 2, 2, L / 2); }
  if (m === 'top')  { camera.position.set(W / 2, d * 1.25, L / 2 + 0.1); controls.target.set(W / 2, 0, L / 2); }
  if (m === 'as')   { camera.position.set(asCenter.x + 14, asCenter.y + 10, asCenter.z - 14); controls.target.copy(asCenter); }
  if (m === 'vas')  { camera.position.set(vasCenter.x + 12, 9, vasCenter.z - 12); controls.target.copy(vasCenter); }
  if (m === 'walk') { camera.position.set(W / 2, 1.7, 10); controls.target.set(W / 2, 1.7, 14); }
  controls.update();
}

const keys = {};
addEventListener('keydown', e => keys[e.code] = true);
addEventListener('keyup', e => keys[e.code] = false);
function bindWalkBtn(id, code) {
  const b = document.getElementById(id); if (!b) return;
  b.onpointerdown = () => keys[code] = true;
  b.onpointerup = b.onpointerleave = () => keys[code] = false;
}
bindWalkBtn('w-fwd', 'KeyW'); bindWalkBtn('w-back', 'KeyS');
bindWalkBtn('w-left', 'KeyA'); bindWalkBtn('w-right', 'KeyD');
if (document.getElementById('cam-walk')) document.getElementById('cam-walk').onclick = () => setCam('walk');
if (document.getElementById('w-exit')) document.getElementById('w-exit').onclick = () => setCam('iso');

document.getElementById('in-area').oninput = e => {
  state.area = +e.target.value;
  document.getElementById('val-area').textContent = state.area.toLocaleString() + ' m²';
  if (state.autoScale) {
    const sc = state.area / 1500;
    state.packers = Math.min(28, Math.max(4, Math.round((4 * Math.pow(sc, 0.7)) / 2) * 2));
    state.pickers = Math.min(24, Math.max(2, Math.round(4 * Math.pow(sc, 0.7))));
    state.forklifts = Math.min(16, Math.max(3, Math.round(3 * Math.pow(sc, 0.65))));
    syncSliders();
  }
  rebuild(); setCam('iso');
};
document.getElementById('in-height').oninput = e => { state.height = +e.target.value; document.getElementById('val-height').textContent = `${state.height} m (${Math.floor((state.height-1.5)/1.6)} lvls)`; rebuild(); };
document.getElementById('in-autostore').onchange = e => { state.autoStore = e.target.checked; rebuild(); };
document.getElementById('in-autoscale').onchange = e => { state.autoScale = e.target.checked; };
document.getElementById('in-pack').oninput = e => { state.packers = +e.target.value; document.getElementById('val-pack').textContent = state.packers; rebuild(); };
document.getElementById('in-pick').oninput = e => { state.pickers = +e.target.value; document.getElementById('val-pick').textContent = state.pickers; rebuild(); };
document.getElementById('in-fl').oninput = e => { state.forklifts = +e.target.value; document.getElementById('val-fl').textContent = state.forklifts; rebuild(); };
document.getElementById('in-speed').oninput = e => { state.speed = +e.target.value; document.getElementById('val-speed').textContent = state.speed.toFixed(1) + 'x'; };
document.getElementById('cam-iso').onclick = () => setCam('iso');
document.getElementById('cam-top').onclick = () => setCam('top');
document.getElementById('cam-as').onclick = () => setCam('as');
document.getElementById('cam-vas').onclick = () => setCam('vas');
document.getElementById('btn-reset').onclick = () => { controls.autoRotate = false; document.getElementById('btn-orbit').classList.remove('active'); setCam('iso'); };
document.getElementById('btn-orbit').onclick = e => { controls.autoRotate = !controls.autoRotate; e.target.classList.toggle('active', controls.autoRotate); };
document.getElementById('btn-shell').onclick = e => { state.showShell = !state.showShell; shellGroup.visible = state.showShell; e.target.textContent = state.showShell ? 'Hide Shell' : 'Show Shell'; };
document.getElementById('btn-shell').textContent = 'Hide Shell';
document.getElementById('btn-play').onclick = e => {
  state.paused = !state.paused; e.target.textContent = state.paused ? 'Resume Sim' : 'Pause Sim';
  document.getElementById('live-status').textContent = state.paused ? 'AI OPS PAUSED' : 'AI OPS LIVE';
  document.getElementById('live-dot').style.background = state.paused ? '#f59e0b' : '#10b981';
};
document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn[data-tab]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const t = btn.dataset.tab;
    ['fin', 'bills', 'clients'].forEach(id => document.getElementById('panel-' + id).classList.toggle('open', t === id));
  };
});
document.getElementById('toggle-ctrl').onclick = () => document.getElementById('controls').classList.toggle('collapsed');

rebuild(); setCam('iso');
const clock = new THREE.Clock(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
(function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.1), el = clock.elapsedTime;
  const flash = (Math.sin(el * 10) + 1) * 1.1;
  for (const b of beacons) b.emissiveIntensity = state.paused ? 0.2 : flash;

  if (state.walkMode) {
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    side.crossVectors(fwd, camera.up).normalize();
    const step = dt * 8.5;
    if (keys.KeyW || keys.ArrowUp)    { camera.position.addScaledVector(fwd, step); controls.target.addScaledVector(fwd, step); }
    if (keys.KeyS || keys.ArrowDown)  { camera.position.addScaledVector(fwd, -step); controls.target.addScaledVector(fwd, -step); }
    if (keys.KeyA || keys.ArrowLeft)  { camera.position.addScaledVector(side, -step); controls.target.addScaledVector(side, -step); }
    if (keys.KeyD || keys.ArrowRight) { camera.position.addScaledVector(side, step); controls.target.addScaledVector(side, step); }
    camera.position.y = 1.7;
  }

  if (!state.paused && state.speed > 0) {
    for (const h of animHumans) {
      if (h.walking) {
        const sw = Math.sin(el * 6.5 * state.speed + h.phase) * 0.55;
        h.legL.rotation.x = sw; h.legR.rotation.x = -sw;
        h.armL.rotation.x = -sw * 0.8; h.armR.rotation.x = sw * 0.8;
      } else {
        const wk = Math.sin(el * 3.2 * state.speed + h.phase) * 0.22;
        h.armL.rotation.x = -0.55 + wk; h.armR.rotation.x = -0.55 - wk;
      }
    }
    for (const p of animP) {
      p.t = (p.t + dt * 0.14 * state.speed) % 1;
      p.mesh.position.z = THREE.MathUtils.lerp(p.sZ, p.eZ, p.t);
    }
    for (const pk of animPick) {
      pk.t += dt * pk.sp * state.speed * pk.dir;
      if (pk.t >= 1) { pk.t = 1; pk.dir = -1; } if (pk.t <= 0) { pk.t = 0; pk.dir = 1; }
      pk.mesh.position.set(pk.x, 0, THREE.MathUtils.lerp(pk.z1, pk.z2, pk.t));
      pk.mesh.rotation.y = pk.dir > 0 ? 0 : Math.PI;
    }
    for (const r of animRobots) {
      r.t += dt * r.sp * state.speed * r.dir;
      if (r.t >= 1) { r.t = 1; r.dir = -1; asPicks++; document.getElementById('live-as').textContent = asPicks.toLocaleString(); }
      if (r.t <= 0) { r.t = 0; r.dir = 1; asPicks++; document.getElementById('live-as').textContent = asPicks.toLocaleString(); }
      const v = THREE.MathUtils.lerp(r.min, r.max, r.t);
      r.mesh.position.set(r.alongX ? v : r.fixed, r.y, r.alongX ? r.fixed : v);
    }
    for (const f of animFL) {
      f.t += dt * f.sp * state.speed * f.dir;
      if (f.t >= 1.15) { f.t = 1.15; f.dir = -1; palletsMoved++; document.getElementById('live-pal').textContent = palletsMoved.toLocaleString(); }
      if (f.t <= -0.15) { f.t = -0.15; f.dir = 1; }
      const u = THREE.MathUtils.clamp(f.t, 0, 1);
      const smooth = u * u * (3 - 2 * u);
      f.mesh.position.set(f.x, 0, THREE.MathUtils.lerp(f.z1, f.z2, smooth));
      f.mesh.rotation.y = f.dir > 0 ? 0 : Math.PI;
      f.mesh.userData.cargo.visible = f.dir > 0;
    }
    for (const a of animAGV) {
      a.t += dt * a.sp * state.speed * a.dir;
      if (a.t >= 1.25) { a.t = 1.25; a.dir = -1; palletsMoved++; document.getElementById('live-pal').textContent = palletsMoved.toLocaleString(); }
      if (a.t <= -0.25) { a.t = -0.25; a.dir = 1; }
      const u = THREE.MathUtils.clamp(a.t, 0, 1);
      const smooth = u * u * (3 - 2 * u);
      a.mesh.position.set(a.x, 0, THREE.MathUtils.lerp(a.z1, a.z2, smooth));
      a.mesh.rotation.y = a.dir > 0 ? 0 : Math.PI;
      a.mesh.userData.lift.position.y = a.t > 1.0 ? Math.sin(((a.t - 1.0) / 0.25) * Math.PI) * 3.2 : 0.1;
    }
    for (const lkw of animLKWs) {
      if (!lkw.active) continue;
      lkw.t = (lkw.t + dt * lkw.sp * state.speed) % 1;
      if (lkw.t < 0.62) {
        lkw.truck.position.z = lkw.dockZ;
        lkw.redMat.emissiveIntensity = 2.0; lkw.grnMat.emissiveIntensity = 0.08;
        const filled = Math.floor((lkw.t / 0.62) * 5);
        lkw.loadPallets.forEach((p, idx) => p.visible = idx < filled);
      } else {
        lkw.redMat.emissiveIntensity = 0.08; lkw.grnMat.emissiveIntensity = 2.2;
        const p = (lkw.t - 0.62) / 0.38;
        lkw.truck.position.z = lkw.dockZ - Math.sin(p * Math.PI) * 14.0;
        if (p > 0.52) lkw.loadPallets.forEach(p => p.visible = false);
      }
    }
  }
  controls.update(); renderer.render(scene, camera);
})();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
