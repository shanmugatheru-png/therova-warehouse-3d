import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { updateFinancialDashboard } from './finance.js';

const wrap = document.getElementById('canvas-wrap');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe7f3);
scene.fog = new THREE.FogExp2(0xdbe7f3, 0.0009);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.4, 1600);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
wrap.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.rotateSpeed = 0.72;
controls.maxPolarAngle = Math.PI / 2 - 0.025;
controls.minDistance = 5;
controls.maxDistance = 500;
controls.autoRotateSpeed = 1.0;

scene.add(new THREE.HemisphereLight(0xf8fafc, 0x64748b, 0.92));
const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
sun.position.set(90, 150, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 450;
sun.shadow.camera.left = -140; sun.shadow.camera.right = 140;
sun.shadow.camera.top = 140; sun.shadow.camera.bottom = -140;
scene.add(sun);

function makeTex(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const floorTex = makeTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#cfd8e3'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(100,116,139,0.28)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, w - 12, h - 12);
}, 14, 22);

const stackedBoxTex = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c89b6e'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, w / 2 - 5, h / 2 - 5); ctx.strokeRect(w / 2 + 2, 3, w / 2 - 5, h / 2 - 5);
  ctx.strokeRect(3, h / 2 + 2, w / 2 - 5, h / 2 - 5); ctx.strokeRect(w / 2 + 2, h / 2 + 2, w / 2 - 5, h / 2 - 5);
  ctx.fillStyle = '#efe0c4'; ctx.fillRect(w / 4 - 6, 0, 12, h); ctx.fillRect(3 * w / 4 - 6, 0, 12, h);
  for (const [lx, ly] of [[18, 20], [146, 20], [18, 148], [146, 148]]) {
    ctx.fillStyle = '#fff'; ctx.fillRect(lx, ly, 44, 30);
    ctx.fillStyle = '#111'; for (let x = lx + 4; x < lx + 38; x += 4) ctx.fillRect(x, ly + 12, 2, 14);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(w, 120); ctx.lineTo(w, 165); ctx.lineTo(0, 85); ctx.fill();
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
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2 + 2);
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });
}

const matBox = new THREE.MeshStandardMaterial({ map: stackedBoxTex, roughness: 0.48, metalness: 0.08 });
const matPallet = new THREE.MeshStandardMaterial({ map: palletTex, roughness: 0.85 });
const matUpright = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.75 });
const matBeam = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.5 });
const matAlum = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 });
const matGlass = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.1, transmission: 0.55, transparent: true, opacity: 0.65 });

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const sphereGeo = new THREE.SphereGeometry(0.5, 14, 12);
const whGroup = new THREE.Group(), shellGroup = new THREE.Group();
scene.add(whGroup, shellGroup);

let state = { area: 1500, height: 8, autoStore: true, autoScale: true, packers: 4, pickers: 4, forklifts: 3, speed: 1, showShell: false, paused: false };
let dims = { W: 30, L: 50, H: 8 }, asCenter = new THREE.Vector3(24, 4, 38), vasCenter = new THREE.Vector3(6, 2, 16);
let animFL = [], animP = [], animPick = [], animRobots = [], animLKWs = [], animHumans = [], beacons = [], wrapArms = [];
let palletsMoved = 0, asPicks = 0;

function addWorkerLabel(par, txt, bg='#0f172a') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(4,8,248,48);
  x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(4,8,248,48);
  x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 128, 33);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(1.9, 0.48, 1); s.position.set(0, 2.15, 0); par.add(s);
}
function addMesh(p, geo, mat, sx, sy, sz, x, y, z, sh = true) {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = sh; m.receiveShadow = true; p.add(m); return m;
}
function addColBox(p, w, h, d, x, y, z, col, r = 0.55, mt = 0.2, sh = true) {
  return addMesh(p, boxGeo, new THREE.MeshStandardMaterial({ color: col, roughness: r, metalness: mt }), w, h, d, x, y, z, sh);
}

// 1. REALISTIC PACKING WORKSTATION (Steel legs, overhead shelf, dual monitors, printer, mat)
function makeRealisticPackStation(x, z, workerCol, label='') {
  const g = new THREE.Group();
  // Anti-fatigue black rubber floor mat
  addColBox(g, 0.85, 0.02, 1.35, -1.0, 0.01, 0, 0x1e293b, 0.9, 0.05, false);
  // 4 Steel table legs + bottom carton shelf
  for (const lx of [-0.55, 0.55]) for (const lz of [-0.75, 0.75]) addColBox(g, 0.06, 0.88, 0.06, lx, 0.44, lz, 0x334155, 0.3, 0.8);
  addColBox(g, 1.15, 0.04, 1.5, 0, 0.22, 0, 0x475569, 0.5, 0.5);
  addMesh(g, boxGeo, matBox, 0.45, 0.32, 0.55, 0, 0.40, -0.35); // Flat cartons underneath
  // Ergonomic Beechwood Tabletop
  addColBox(g, 1.25, 0.06, 1.65, 0, 0.90, 0, 0xd6b07c, 0.55, 0.05);
  // Overhead Gantry Frame + Carton Divider Shelf + LED Task Light
  addColBox(g, 0.05, 1.15, 0.05, 0.55, 1.48, -0.75, 0x334155, 0.3, 0.8);
  addColBox(g, 0.05, 1.15, 0.05, 0.55, 1.48, 0.75, 0x334155, 0.3, 0.8);
  addColBox(g, 0.42, 0.04, 1.55, 0.42, 1.75, 0, 0x64748b, 0.4, 0.6);
  addColBox(g, 0.12, 0.05, 1.4, 0.35, 2.02, 0, 0xf8fafc, 0.2, 0.2, false);
  // Dual Monitors + Thermal Label Printer + Parcel being packed
  addColBox(g, 0.04, 0.32, 0.48, 0.38, 1.26, -0.32, 0x0f172a, 0.2, 0.6);
  addColBox(g, 0.04, 0.32, 0.48, 0.38, 1.26, 0.24, 0x0f172a, 0.2, 0.6);
  addColBox(g, 0.26, 0.22, 0.22, 0.25, 1.04, 0.62, 0x1e293b, 0.4, 0.4); // Label printer
  addMesh(g, boxGeo, matBox, 0.42, 0.34, 0.44, -0.15, 1.10, 0.05);
  // Packer standing on mat
  const w = makeWorker(workerCol, false); w.position.set(-1.0, 0, 0); if(label) addWorkerLabel(w, label, '#15803d'); g.add(w);
  g.position.set(x, 0, z); return g;
}

// 2. REALISTIC HAND PALLET JACK (Handhubwagen) for VAS Production & C2C Movers
function makeHandPalletJack(x, z, yaw = 0, withLoad = true) {
  const g = new THREE.Group();
  // Twin yellow forks + load rollers
  addColBox(g, 0.16, 0.07, 1.15, -0.22, 0.09, 0.35, 0xfacc15, 0.35, 0.5);
  addColBox(g, 0.16, 0.07, 1.15, 0.22, 0.09, 0.35, 0xfacc15, 0.35, 0.5);
  // Hydraulic pump housing + steering column + handle
  addColBox(g, 0.52, 0.38, 0.24, 0, 0.26, -0.32, 0xea580c, 0.35, 0.6);
  const shaft = addColBox(g, 0.05, 0.95, 0.05, 0, 0.85, -0.46, 0x1e293b, 0.3, 0.8);
  shaft.rotation.x = -0.25;
  addColBox(g, 0.34, 0.05, 0.05, 0, 1.28, -0.58, 0x1e293b, 0.4, 0.6);
  if (withLoad) {
    addMesh(g, boxGeo, matPallet, 0.85, 0.13, 1.15, 0, 0.19, 0.35);
    addMesh(g, boxGeo, matBox, 0.80, 0.85, 1.05, 0, 0.68, 0.35);
  }
  g.position.set(x, 0, z); g.rotation.y = yaw; return g;
}

// 3. INDUSTRIAL MÜLL / WASTE STATION (Baler + Recycling Dumpsters)
function makeMuellStation(x, z) {
  const g = new THREE.Group();
  // Green Cardboard Baler Machine
  addColBox(g, 1.65, 2.35, 1.45, -2.2, 1.18, 0, 0x15803d, 0.35, 0.5);
  addColBox(g, 1.1, 0.85, 0.12, -2.2, 1.05, 0.74, 0x0f172a, 0.4, 0.6);
  // Blue Paper, Yellow Plastic/Foil, Grey Residual Waste Dumpsters
  const cols = [0x2563eb, 0xeab308, 0x475569];
  cols.forEach((c, idx) => {
    const dx = 0.0 + idx * 1.55;
    addColBox(g, 1.25, 1.15, 1.1, dx, 0.62, 0, c, 0.45, 0.2);
    addColBox(g, 1.32, 0.12, 1.16, dx, 1.22, 0, 0x0f172a, 0.5, 0.3); // Lid
  });
  g.position.set(x, 0, z); return g;
}

// 4. AUTOMATED LKW (Open-Rear Trailer Filling + Red/Green Traffic Light)
function makeAnimatedLKW(x, dockZ, brandCol, activeCycle, phase) {
  const root = new THREE.Group();
  // Traffic Light Pole next to Dock
  addColBox(root, 0.12, 3.2, 0.12, x + 1.85, 1.6, dockZ - 0.6, 0x1e293b, 0.4, 0.7);
  addColBox(root, 0.32, 0.75, 0.25, x + 1.85, 3.1, dockZ - 0.6, 0x0f172a, 0.4, 0.5);
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });
  const grnMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.1 });
  addMesh(root, cylGeo, redMat, 0.18, 0.08, 0.18, x + 1.85, 3.28, dockZ - 0.46, false);
  addMesh(root, cylGeo, grnMat, 0.18, 0.08, 0.18, x + 1.85, 2.92, dockZ - 0.46, false);

  // Truck Group (moves in/out along Z)
  const truck = new THREE.Group();
  // Trailer Floor, Roof, Left & Right Walls (Open Rear so you see pallets filling!)
  addColBox(truck, 2.55, 0.16, 11.4, 0, 1.22, -5.8, 0x334155, 0.6, 0.4);
  addColBox(truck, 2.55, 0.12, 11.4, 0, 3.92, -5.8, 0xf8fafc, 0.35, 0.2);
  addColBox(truck, 0.10, 2.65, 11.4, -1.24, 2.58, -5.8, 0xf8fafc, 0.35, 0.2);
  addColBox(truck, 0.10, 2.65, 11.4, 1.24, 2.58, -5.8, 0xf8fafc, 0.35, 0.2);
  addColBox(truck, 2.58, 0.42, 11.42, 0, 2.8, -5.8, brandCol, 0.35, 0.3);
  // Tractor Cab
  addColBox(truck, 2.45, 2.35, 2.8, 0, 1.85, -13.1, 0x1e293b, 0.3, 0.4);
  addColBox(truck, 2.2, 0.85, 0.12, 0, 2.25, -14.5, 0x38bdf8, 0.1, 0.3);
  const tM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  for (const wx of [-1.2, 1.2]) for (const wz of [-2.2, -3.5, -11.4, -13.7]) {
    const t = new THREE.Mesh(cylGeo, tM); t.rotation.z = Math.PI / 2;
    t.scale.set(1.0, 0.35, 1.0); t.position.set(wx, 0.52, wz); truck.add(t);
  }
  // 4 Visible Pallet Slots inside Trailer (fill up 1-by-1 while RED light is on)
  const loadPallets = [];
  for (let i = 0; i < 4; i++) {
    const p = addMesh(truck, boxGeo, matBox, 1.9, 1.25, 2.1, 0, 1.95, -9.5 + i * 2.4);
    loadPallets.push(p);
  }
  truck.position.set(x, 0, dockZ - 0.3);
  root.add(truck);
  whGroup.add(root);

  animLKWs.push({ truck, redMat, grnMat, loadPallets, dockZ: dockZ - 0.3, active: activeCycle, t: phase, sp: 0.045 });
}

function makeDetailedForklift() {
  const g = new THREE.Group();
  addColBox(g, 1.18, 0.68, 1.85, 0, 0.58, -0.05, 0xf59e0b, 0.28, 0.35);
  addColBox(g, 1.16, 0.78, 0.52, 0, 0.65, -0.92, 0x1e293b, 0.45, 0.6);
  addColBox(g, 0.55, 0.55, 0.50, 0, 1.15, -0.25, 0x0f172a, 0.8, 0.1);
  for (const gx of [-0.52, 0.52]) for (const gz of [-0.62, 0.48]) addColBox(g, 0.06, 1.25, 0.06, gx, 1.52, gz, 0x1e293b, 0.35, 0.75);
  addColBox(g, 1.12, 0.06, 1.18, 0, 2.15, -0.07, 0x1e293b, 0.35, 0.75);
  const bMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
  addMesh(g, cylGeo, bMat, 0.14, 0.16, 0.14, 0, 2.26, -0.45, false); beacons.push(bMat);
  addColBox(g, 0.11, 2.75, 0.14, -0.38, 1.48, 0.98, 0x0f172a, 0.3, 0.85);
  addColBox(g, 0.11, 2.75, 0.14, 0.38, 1.48, 0.98, 0x0f172a, 0.3, 0.85);
  addColBox(g, 0.08, 2.4, 0.08, 0, 1.35, 0.92, 0xe2e8f0, 0.15, 0.95);
  addColBox(g, 0.98, 0.75, 0.06, 0, 0.62, 1.08, 0x1e293b, 0.35, 0.75);
  addColBox(g, 0.13, 0.05, 1.18, -0.30, 0.16, 1.65, 0x475569, 0.25, 0.85);
  addColBox(g, 0.13, 0.05, 1.18, 0.30, 0.16, 1.65, 0x475569, 0.25, 0.85);
  const tM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const rM = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.5 });
  for (const wx of [-0.60, 0.60]) for (const wz of [-0.68, 0.58]) {
    const t = new THREE.Mesh(cylGeo, tM); t.rotation.z = Math.PI / 2; t.scale.set(0.48, 0.22, 0.48); t.position.set(wx, 0.24, wz); g.add(t);
    const r = new THREE.Mesh(cylGeo, rM); r.rotation.z = Math.PI / 2; r.scale.set(0.24, 0.24, 0.24); r.position.set(wx, 0.24, wz); g.add(r);
  }
  const cargo = new THREE.Group();
  addMesh(cargo, boxGeo, matPallet, 1.0, 0.14, 1.2, 0, 0.26, 1.65);
  addMesh(cargo, boxGeo, matBox, 0.94, 1.02, 1.14, 0, 0.84, 1.65);
  g.add(cargo); g.userData.cargo = cargo; return g;
}

function makeWorker(col, isAMR = false) {
  const g = new THREE.Group();
  if (isAMR) {
    addColBox(g, 0.85, 0.26, 1.05, 0, 0.18, 0, 0x0f172a, 0.3, 0.6);
    addMesh(g, boxGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.4 }), 0.88, 0.06, 0.2, 0, 0.22, 0.45, false);
    addMesh(g, boxGeo, matBox, 0.72, 0.58, 0.82, 0, 0.60, 0); return g;
  }
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const vestMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  // Articulated Legs (pivoted at hips)
  const legL = new THREE.Group(); legL.position.set(-0.10, 0.78, 0);
  addMesh(legL, cylGeo, pantsMat, 0.14, 0.68, 0.15, 0, -0.34, 0);
  addMesh(legL, boxGeo, bootMat, 0.15, 0.12, 0.24, 0, -0.72, 0.04);
  const legR = new THREE.Group(); legR.position.set(0.10, 0.78, 0);
  addMesh(legR, cylGeo, pantsMat, 0.14, 0.68, 0.15, 0, -0.34, 0);
  addMesh(legR, boxGeo, bootMat, 0.15, 0.12, 0.24, 0, -0.72, 0.04);
  g.add(legL, legR);

  // Torso + High-Vis Vest + Reflective Stripes
  addMesh(g, boxGeo, vestMat, 0.40, 0.56, 0.22, 0, 1.07, 0);
  addColBox(g, 0.42, 0.05, 0.24, 0, 0.95, 0, 0xf1f5f9, 0.2, 0.8, false);
  addColBox(g, 0.42, 0.05, 0.24, 0, 1.15, 0, 0xf1f5f9, 0.2, 0.8, false);

  // Articulated Arms (pivoted at shoulders)
  const armL = new THREE.Group(); armL.position.set(-0.26, 1.30, 0);
  addMesh(armL, cylGeo, sleeveMat, 0.11, 0.48, 0.11, 0, -0.24, 0);
  addMesh(armL, sphereGeo, skinMat, 0.10, 0.10, 0.10, 0, -0.50, 0);
  const armR = new THREE.Group(); armR.position.set(0.26, 1.30, 0);
  addMesh(armR, cylGeo, sleeveMat, 0.11, 0.48, 0.11, 0, -0.24, 0);
  addMesh(armR, sphereGeo, skinMat, 0.10, 0.10, 0.10, 0, -0.50, 0);
  g.add(armL, armR);

  // Neck, Rounded Head & Hard Hat with Brim
  addMesh(g, cylGeo, skinMat, 0.10, 0.10, 0.10, 0, 1.39, 0);
  addMesh(g, sphereGeo, skinMat, 0.22, 0.24, 0.22, 0, 1.53, 0);
  addMesh(g, sphereGeo, vestMat, 0.25, 0.18, 0.25, 0, 1.61, 0);
  addMesh(g, cylGeo, vestMat, 0.29, 0.03, 0.32, 0, 1.58, 0.03);

  const rig = { g, legL, legR, armL, armR, walking: false, phase: Math.random() * 6.28 };
  g.userData.rig = rig;
  animHumans.push(rig);
  return g;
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
  for (const cx of [x0, x0 + totW]) for (const cz of [z0, z0 + totD]) addMesh(g, boxGeo, matAlum, 0.16, totH + 0.25, 0.16, cx, totH / 2, cz);
  addColBox(g, 2.2, 1.35, 1.4, x0 + totW / 2, 0.68, z0 - 0.7, 0x0f172a, 0.4, 0.5);
  const nBots = Math.max(4, Math.min(18, Math.round((cols * rows) / 14)));
  for (let i = 0; i < nBots; i++) {
    const bot = new THREE.Group();
    addColBox(bot, 0.85, 0.40, 0.95, 0, 0.25, 0, 0xdc2626, 0.25, 0.35);
    addColBox(bot, 0.78, 0.14, 0.88, 0, 0.50, 0, 0xffffff, 0.2, 0.2);
    addMesh(bot, boxGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5 }), 0.86, 0.05, 0.12, 0, 0.42, 0.44, false);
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
  animFL = []; animP = []; animPick = []; animRobots = []; animLKWs = []; animHumans = []; beacons = []; wrapArms = [];

  const A = state.area, H = state.height;
  const W = Math.max(30, Math.round(Math.sqrt(A / 1.66) / 2) * 2);
  const L = Math.round(A / W); dims = { W, L, H };
  const lvls = Math.floor((H - 1.5) / 1.6);
  const dz = Math.min(14, Math.max(10, L * 0.18));
  const pw = Math.min(20, Math.max(11, W * 0.28));
  const maxX = W - pw - 2.5, recW = W * 0.35;

  // 1. Dynamic LKW Yard (Scales 4–6 LKWs at 1.5-2k m² up to 15–20 LKWs at 10-20k m²)
  const targetLKWs = Math.min(20, Math.max(4, Math.round(3 + (A / 1000) * 1.1)));
  addColBox(whGroup, W + 28, 0.18, 30, W / 2, -0.14, -15, 0x334155, 0.92, 0.05, false);

  const offTarget = Math.max(60, Math.round(A * 0.06));
  const offD = Math.min(dz - 1.6, Math.max(7.5, Math.sqrt(offTarget * 0.7)));
  const offW = Math.min(W * 0.26, Math.max(7.5, offTarget / offD));
  const actualOff = Math.round(offW * offD), offH = A >= 6000 ? 6.2 : 3.3;

  // Place LKW docks on both sides of the Office along South wall
  const leftSlots = Math.floor(targetLKWs / 2), rightSlots = targetLKWs - leftSlots;
  const leftSpan = (W / 2 - offW / 2) - 2.5, rightStart = W / 2 + offW / 2 + 2.5;
  let lkwCount = 0;
  for (let i = 0; i < leftSlots; i++) {
    const lx = 2.5 + (i + 0.5) * (leftSpan / Math.max(1, leftSlots));
    if (lx < W / 2 - offW / 2 - 1.2) {
      makeAnimatedLKW(lx, 0, 0x2563eb, lkwCount < 5, (lkwCount * 0.21) % 1);
      lkwCount++;
    }
  }
  for (let i = 0; i < rightSlots; i++) {
    const lx = rightStart + (i + 0.5) * (leftSpan / Math.max(1, rightSlots));
    if (lx < W - 2.0) {
      makeAnimatedLKW(lx, 0, i % 2 ? 0xf59e0b : 0x10b981, lkwCount < 5, (lkwCount * 0.21) % 1);
      lkwCount++;
    }
  }
  document.getElementById('live-lkw').textContent = `${lkwCount} DOCKS (4-5 ACTIVE)`;

  // 2. Polished Epoxy Floor, Color Zones & Painted Signage
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.12 });
  addMesh(whGroup, boxGeo, floorMat, W, 0.2, L, W / 2, -0.1, L / 2, false);
  addColBox(whGroup, recW, 0.02, dz - 1, recW / 2 + 0.5, 0.01, dz / 2, 0x3b82f6, 0.7, 0.05, false);
  addColBox(whGroup, recW, 0.02, dz - 1, W - recW / 2 - 0.5, 0.01, dz / 2, 0x10b981, 0.7, 0.05, false);
  addColBox(whGroup, pw, 0.02, (L - dz) * 0.44, W - pw / 2 - 1.2, 0.01, dz + (L - dz) * 0.24, 0xf59e0b, 0.7, 0.05, false);
  addColBox(whGroup, 1.2, 0.03, L - 2, 0.8, 0.015, L / 2, 0x16a34a, 0.7, 0.05, false);
  addColBox(whGroup, 1.2, 0.03, L - 2, W - 0.8, 0.015, L / 2, 0x16a34a, 0.7, 0.05, false);

  addMesh(whGroup, boxGeo, makeFloorSign('B2B RECEIVING', '#1d4ed8'), 5.4, 0.03, 1.25, recW / 2, 0.02, dz - 1.4, false);
  addMesh(whGroup, boxGeo, makeFloorSign('LKW DISPATCH', '#047857'), 5.4, 0.03, 1.25, W - recW / 2, 0.02, dz - 1.4, false);
  addMesh(whGroup, boxGeo, makeFloorSign('B2C & B2B PACK', '#b45309'), 5.6, 0.03, 1.25, W - pw / 2 - 1, 0.02, dz + 1.1, false);

  // Rotary Pallet Stretch-Wrapper Machine in Dispatch
  const swX = W - recW + 2.2, swZ = dz - 3.6;
  addColBox(whGroup, 2.0, 0.14, 2.0, swX, 0.07, swZ, 0x1e293b, 0.4, 0.7);
  addColBox(whGroup, 0.26, 2.6, 0.26, swX - 1.05, 1.3, swZ, 0xf59e0b, 0.35, 0.5);
  const arm = addColBox(whGroup, 0.2, 0.55, 0.3, swX - 0.9, 1.2, swZ, 0x38bdf8, 0.2, 0.6);
  wrapArms.push({ mesh: arm, baseY: 1.2 });
  addMesh(whGroup, boxGeo, matBox, 0.95, 1.1, 1.15, swX, 0.7, swZ);

  // 3. DISPLAY & VAS PRODUCTION + C2C MOVERS + CARTON STORAGE + MÜLL STATION (West Zone)
  const vasZ0 = dz + 2.0, vasD = 12.5, vasW = 9.6;
  vasCenter.set(2.0 + vasW / 2, 2.0, vasZ0 + vasD / 2);
  addColBox(whGroup, vasW, 0.025, vasD, 2.0 + vasW / 2, 0.012, vasZ0 + vasD / 2, 0x7c3aed, 0.65, 0.05, false);
  addMesh(whGroup, boxGeo, makeFloorSign('DISPLAY & VAS PROD', '#6d28d9'), 6.0, 0.03, 1.2, 2.0 + vasW / 2, 0.025, vasZ0 + 0.85, false);
  // 2 Display-Making & Stickering Benches + Hand Pallet Jacks (Handhubwagen)
  for (let i = 0; i < 2; i++) {
    const tz = vasZ0 + 2.6 + i * 2.5;
    addColBox(whGroup, 3.0, 0.88, 1.05, 4.0, 0.44, tz, 0xe2e8f0, 0.4, 0.2);
    addColBox(whGroup, 0.42, 0.32, 0.38, 2.9, 1.04, tz, 0x0f172a, 0.3, 0.5);
    addColBox(whGroup, 0.40, 0.36, 0.40, 4.3, 1.06, tz, i === 0 ? 0xec4899 : 0x38bdf8, 0.4, 0.1);
    const op = makeWorker(0xa855f7); op.position.set(5.9, 0, tz); whGroup.add(op);
  }
  whGroup.add(makeHandPalletJack(7.6, vasZ0 + 3.2, Math.PI / 2, true));
  whGroup.add(makeHandPalletJack(7.6, vasZ0 + 5.6, -Math.PI / 2, false));

  // C2C Movers (Client-to-Client Crating) + Carton Storage + Müll/Waste Station
  addColBox(whGroup, 4.6, 0.028, 4.6, 4.4, 0.015, vasZ0 + 9.6, 0x0284c7, 0.65, 0.05, false);
  addMesh(whGroup, boxGeo, makeFloorSign('C2C MOVERS', '#0369a1'), 4.0, 0.03, 1.0, 4.4, 0.028, vasZ0 + 7.9, false);
  addMesh(whGroup, boxGeo, matPallet, 1.2, 0.14, 1.4, 3.4, 0.08, vasZ0 + 10.2);
  addMesh(whGroup, boxGeo, matBox, 1.1, 1.15, 1.3, 3.4, 0.72, vasZ0 + 10.2); // C2C Moving Crate
  whGroup.add(makeHandPalletJack(5.6, vasZ0 + 10.2, 0, true));

  // Flat-Pack Carton Storage + Müll / Waste Station (Baler + 3 Dumpsters)
  addColBox(whGroup, 1.5, 1.2, 1.6, 9.8, 0.6, vasZ0 + 3.0, 0xb48554, 0.8, 0.05);
  addColBox(whGroup, 1.5, 1.4, 1.6, 9.8, 0.7, vasZ0 + 5.2, 0xc89b6e, 0.8, 0.05);
  addMesh(whGroup, boxGeo, makeFloorSign('MUELL / WASTE', '#15803d'), 4.4, 0.03, 1.0, 9.2, 0.025, vasZ0 + 8.0, false);
  whGroup.add(makeMuellStation(9.6, vasZ0 + 10.5));

  // 4. Scaled Glass Office & Welfare (~6% of warehouse area)
  addColBox(whGroup, offW, 0.18, offD, W / 2, 0.09, offD / 2 + 0.4, 0xf1f5f9, 0.5, 0.1);
  addColBox(whGroup, offW, 0.22, offD, W / 2, offH, offD / 2 + 0.4, 0x1e293b, 0.4, 0.5);
  addMesh(whGroup, boxGeo, matGlass, offW, offH - 0.2, 0.1, W / 2, offH / 2, offD + 0.4, false);
  addMesh(whGroup, boxGeo, matGlass, 0.1, offH - 0.2, offD, W / 2 - offW / 2, offH / 2, offD / 2 + 0.4, false);
  addMesh(whGroup, boxGeo, matGlass, 0.1, offH - 0.2, offD, W / 2 + offW / 2, offH / 2, offD / 2 + 0.4, false);
  for (let dx = -offW / 2 + 1.8; dx < offW / 2 - 1.2; dx += 2.6) {
    addColBox(whGroup, 1.5, 0.74, 0.75, W / 2 + dx, 0.45, offD * 0.55, 0xffffff, 0.4, 0.1);
    addColBox(whGroup, 0.55, 0.35, 0.05, W / 2 + dx, 1.0, offD * 0.55 - 0.2, 0x0f172a, 0.2, 0.6);
  }

  // 5. B2B Bulk Pallet Racks (Avoids VAS, C2C & Müll footprint)
  const rXs = [], bZs = [], aisleXs = [];
  for (let x = 3; x < maxX; x += 5.8) {
    rXs.push(x);
    if (x + 1.25 < maxX) rXs.push(x + 1.25);
    if (x + 3.5 < maxX) aisleXs.push(x + 3.55); // Dedicated collision-free aisle centers
  }
  for (let z = dz + 4; z < L - 3; z += 2.8) bZs.push(z);
  const validBays = [];
  for (const rx of rXs) for (const rz of bZs) {
    if (rx < 12.6 && rz < vasZ0 + vasD + 1.8) continue;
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

  // 6. Swisslog / AutoStore Cube
  let asBins = 0;
  if (state.autoStore) {
    const asCols = Math.max(6, Math.min(16, Math.floor((pw - 2.2) / 0.95)));
    const asRows = Math.max(8, Math.min(20, Math.floor(((L - dz) * 0.42) / 1.15)));
    const asTiers = Math.max(8, Math.min(16, Math.floor((H - 2.2) / 0.48)));
    asBins = buildAutoStore(W - pw - 0.6, dz + (L - dz) * 0.50, asCols, asRows, asTiers);
  }

  // 7. Realistic B2C & B2B Packing Stations + Conveyor
  const nSt = state.packers, cx = W - 2.6, cLen = Math.max(16, (L - dz) * 0.44), cZ = dz + 2.2;
  addColBox(whGroup, 0.9, 0.85, cLen, cx, 0.425, cZ + cLen / 2, 0x334155, 0.4, 0.7);
  addColBox(whGroup, 0.78, 0.06, cLen - 0.2, cx, 0.88, cZ + cLen / 2, 0xe2e8f0, 0.25, 0.8);
  const perSide = Math.ceil(nSt / 2);
  for (let i = 0; i < nSt; i++) {
    const col2 = i >= perSide, idx = col2 ? i - perSide : i;
    const sz = cZ + 1.4 + (idx * (cLen - 2.8)) / Math.max(1, perSide - 1);
    const sx = col2 ? cx - 6.0 : cx - 2.4;
    whGroup.add(makeRealisticPackStation(sx, sz, col2 ? 0x0ea5e9 : 0x22c55e, `Packer ${i+1}`)); // Blue=B2B, Green=B2C
  }
  const nP = Math.max(6, Math.min(20, nSt + 3));
  for (let i = 0; i < nP; i++) {
    const p = addMesh(whGroup, boxGeo, matBox, 0.48, 0.36, 0.48, cx, 1.08, cZ);
    animP.push({ mesh: p, t: i / nP, sZ: cZ + cLen - 0.8, eZ: cZ + 0.8 });
  }

  // 8. Collision-Free Forklifts (Each locked to its own dedicated aisle lane) & Pickers/AMRs
  const safeLanes = aisleXs.filter(x => x > 12.6);
  if (!safeLanes.length) safeLanes.push(maxX - 1.5);
  for (let i = 0; i < state.forklifts; i++) {
    const fl = makeDetailedForklift(); whGroup.add(fl);
    const laneX = safeLanes[i % safeLanes.length];
    const zMin = dz + 2.0 + (i % 2) * 1.5, zMax = L - 5.5;
    animFL.push({ mesh: fl, x: laneX, z1: zMin, z2: zMax, t: (i / state.forklifts), dir: i % 2 ? 1 : -1, sp: 0.06 + (i % 3) * 0.01 });
  }
  for (let i = 0; i < state.pickers; i++) {
    const pk = makeWorker(0x3b82f6, i % 2 === 1); if (pk.userData.rig) pk.userData.rig.walking = true; addWorkerLabel(pk, `Picker ${Math.floor(i/2)+1}`, '#1d4ed8'); whGroup.add(pk);
    const ax = aisleXs.length ? aisleXs[i % aisleXs.length] : W / 2;
    animPick.push({ mesh: pk, x: ax + 0.85, z1: vasZ0 + vasD + 2, z2: L - 5, t: i / state.pickers, dir: i % 2 ? 1 : -1, sp: 0.075 + (i % 3) * 0.012 });
  }

  // 8B. Labeled Mitarbeiter, Supervisors & Visitors
  let m = 1;
  const nDW = Math.max(2, Math.min(8, Math.round(A / 2500) + 1));
  for (let i = 0; i < nDW; i++) {
    const rw = makeWorker(0xf97316); rw.position.set(2.5 + i*2.6, 0, 3.2 + (i%2)*2.2); addWorkerLabel(rw, `Mitarbeiter ${m++}`, '#c2410c'); whGroup.add(rw);
    const dw = makeWorker(0xf97316); dw.position.set(W - 3.0 - i*2.6, 0, 3.2 + (i%2)*2.2); addWorkerLabel(dw, `Mitarbeiter ${m++}`, '#c2410c'); whGroup.add(dw);
  }
  const s1 = makeWorker(0xeab308); s1.position.set(W/2, 0, dz + 1.8); addWorkerLabel(s1, 'Supervisor 1', '#a16207'); whGroup.add(s1);
  const s2 = makeWorker(0xeab308); s2.position.set(W - pw - 2.2, 0, dz + 5.0); addWorkerLabel(s2, 'Supervisor 2', '#a16207'); whGroup.add(s2);
  const v1 = makeWorker(0xf8fafc); v1.position.set(W/2 - offW/2 - 1.4, 0, offD + 1.4); addWorkerLabel(v1, 'Visitor 1', '#475569'); whGroup.add(v1);
  const v2 = makeWorker(0xf8fafc); v2.position.set(W/2 - offW/2 - 2.6, 0, offD + 2.2); addWorkerLabel(v2, 'Visitor 2', '#475569'); whGroup.add(v2);

  // 9. Exterior Shell
  addColBox(shellGroup, W, H, 0.3, W / 2, H / 2, L + 0.15, 0xf1f5f9, 0.6, 0.15, false);
  addColBox(shellGroup, W, H, 0.3, W / 2, H / 2, -0.15, 0xf1f5f9, 0.6, 0.15, false);
  addColBox(shellGroup, 0.3, H, L, -0.15, H / 2, L / 2, 0xf1f5f9, 0.6, 0.15, false);
  addColBox(shellGroup, 0.3, H, L, W + 0.15, H / 2, L / 2, 0xf1f5f9, 0.6, 0.15, false);
  addColBox(shellGroup, W + 0.6, 0.3, L + 0.6, W / 2, H + 0.15, L / 2, 0xcbd5e1, 0.5, 0.3, false);
  shellGroup.visible = state.showShell;

  updateFinancialDashboard({
    area: A, dims, officeArea: actualOff, pallets: Math.round(totPal * 0.86),
    autoStoreBins: asBins, autoStoreOn: state.autoStore,
    packers: state.packers, pickers: state.pickers, forklifts: state.forklifts
  });
}

function setCam(m) {
  const { W, L } = dims, d = Math.max(W, L) * 1.15;
  controls.maxDistance = d * 3.5;
  if (m === 'iso') { camera.position.set(W + d * .55, d * .62, -d * .48); controls.target.set(W / 2, 2, L / 2); }
  if (m === 'top') { camera.position.set(W / 2, d * 1.25, L / 2 + 0.1); controls.target.set(W / 2, 0, L / 2); }
  if (m === 'as')  { camera.position.set(asCenter.x + 14, asCenter.y + 10, asCenter.z - 14); controls.target.copy(asCenter); }
  if (m === 'vas') { camera.position.set(vasCenter.x + 12, 9, vasCenter.z - 12); controls.target.copy(vasCenter); }
  controls.update();
}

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
const clock = new THREE.Clock();
(function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.1), el = clock.elapsedTime;
  const flash = (Math.sin(el * 10) + 1) * 1.1;
  for (const b of beacons) b.emissiveIntensity = state.paused ? 0.2 : flash;
  for (const w of wrapArms) w.mesh.position.y = w.baseY + Math.sin(el * 2.5) * 0.65;

  if (!state.paused && state.speed > 0) {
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
    // Smooth Articulated Human Walking & Working Animations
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
    // Smooth Ease-In/Out Forklifts with Brief Loading Pauses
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
    // Automated LKWs: Fill Pallets on RED Light -> Turn GREEN -> Drive Out & Return
    for (const lkw of animLKWs) {
      if (!lkw.active) continue;
      lkw.t = (lkw.t + dt * lkw.sp * state.speed) % 1;
      if (lkw.t < 0.62) {
        // Docked & Filling (RED Light ON)
        lkw.truck.position.z = lkw.dockZ;
        lkw.redMat.emissiveIntensity = 2.0; lkw.grnMat.emissiveIntensity = 0.08;
        const filled = Math.floor((lkw.t / 0.62) * 5);
        lkw.loadPallets.forEach((p, idx) => p.visible = idx < filled);
      } else {
        // Full -> GREEN Light ON -> Leaves & New Empty Truck Backs In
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
