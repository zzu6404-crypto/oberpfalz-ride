// OBERPFALZ RIDE – Hauptschleife: Renderer, Physik, Kamera, Aufträge, HUD, Garage.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { VEHICLES, VEHICLE_BY_ID, CLASS_LABEL, STYLE_LABEL, physicsOf, displayKmh } from './vehicles.js';
import { createWorld, LIMIT, geoAt } from './world.js';
import { createPhysics } from './physics.js';
import { addressAt, formatAddress } from './streets.js';
import { drawCityMap } from './map-draw.js';
import { buildVehicle, disposeVehicle, radialTexture, setHeadlightLevel } from './models.js';
import { GameAudio } from './audio.js';
import { Radio } from './radio.js';
import { createUI } from './ui.js';
import { createControls } from './controls.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

// ── Renderer ──────────────────────────────────────────────────────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0b47c);
scene.fog = new THREE.FogExp2(0xe6bf9c, 0.00105);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.15, 2600);

// Himmel, Sonne, Wolken und Umgebungskarte baut world.js (setAtmosphere).

// ── Licht ─────────────────────────────────────────────────────────────
const hemi = new THREE.HemisphereLight(0xffd7b4, 0x6b5a4c, 0.75);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xffffff, 0.08);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffc27a, 3.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 2.2;
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 420;
sun.shadow.camera.left = -95; sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95; sun.shadow.camera.bottom = -95;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
scene.add(sun);
scene.add(sun.target);
// Fülllicht von der Gegenseite: hebt Schatten an und gibt ihnen einen kühlen Ton
const fill = new THREE.DirectionalLight(0xa9c9ff, 0.55);
fill.position.set(90, 70, 60);
scene.add(fill);
scene.add(fill.target);
// Scheinwerfer des Fahrers
const headLight = new THREE.SpotLight(0xfff2dd, 16, 70, 0.5, 0.65, 1.4);
headLight.castShadow = false;
scene.add(headLight);
scene.add(headLight.target);

// ── Post-Processing: MSAA + GTAO + Bloom + ACES + Farb-Grading ────────
// 4-fach MSAA im Composer (Kantenglättung auch mit Post-Effekten)
const rtSize = renderer.getDrawingBufferSize(new THREE.Vector2());
const composerRT = new THREE.WebGLRenderTarget(Math.max(2, rtSize.x), Math.max(2, rtSize.y), { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, composerRT);
composer.addPass(new RenderPass(scene, camera));
// Bodennahmen-Schatten (GTAO, echte Umgebungsverdeckung): nur auf Stufe „hoch“, per ?gtao=0 abschaltbar
const gtao = new GTAOPass(scene, camera, Math.max(2, Math.floor(rtSize.x)), Math.max(2, Math.floor(rtSize.y)), undefined,
  { radius: 1.05, distanceExponent: 1.5, thickness: 0.9, scale: 1.1, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false },
  { lumaPhi: 10, depthPhi: 2.2, normalPhi: 3.2, radius: 6, radiusExponent: 1, rings: 2, samples: 12 });
gtao.output = GTAOPass.OUTPUT.Default;
gtao.blendIntensity = 0.78;
gtao.enabled = false;
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.12, 0.64, 0.8);
composer.addPass(bloom);
composer.addPass(new OutputPass());
// Farb-Grading: Schärfe, Vibrance, Kontrast, Split-Toning, Vignette, feine Körnung (stilisierter, knackiger Look)
const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uSat: { value: 1.2 }, uCon: { value: 1.09 }, uVig: { value: 0.32 }, uGrain: { value: 0.014 }, uSharp: { value: 0.24 }, uWarm: { value: 0.12 }, uLift: { value: 0.0 }, uGamma: { value: 1.0 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uTexel;
    uniform float uSat, uCon, uVig, uGrain, uSharp, uWarm, uLift, uGamma;
    varying vec2 vUv;
    float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // Schärfe (Unsharp Mask, 4 Nachbarn)
      vec3 blur = (texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb
                 + texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb) * 0.25;
      c = clamp(c + (c - blur) * uSharp, 0.0, 1.0);
      // Lift / Gamma
      c = c * (1.0 - uLift) + uLift;
      c = pow(max(c, vec3(0.0)), vec3(uGamma));
      // Vibrance: gedeckte Farben bekommen mehr Sättigung als schon bunte
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
      float sat0 = mx - mn;
      float vs = uSat + (1.0 - uSat) * smoothstep(0.35, 0.85, sat0) * 0.55;
      c = mix(vec3(l), c, vs);
      // Kontrast um 0.46
      c = (c - 0.46) * uCon + 0.46;
      // Split-Toning: warme Lichter, kühle Schatten
      float l2 = smoothstep(0.12, 0.82, dot(c, vec3(0.2126, 0.7152, 0.0722)));
      vec3 warmHi = vec3(1.0 + uWarm * 0.1, 1.0 + uWarm * 0.035, 1.0 - uWarm * 0.085);
      vec3 coolLo = vec3(1.0 - uWarm * 0.05, 1.0 - uWarm * 0.01, 1.0 + uWarm * 0.09);
      c *= mix(coolLo, warmHi, l2);
      // Vignette
      vec2 q = vUv - 0.5;
      float v = 1.0 - smoothstep(0.3, 0.92, length(q) * 1.28);
      c *= mix(1.0, v, uVig);
      // feine Körnung gegen Banding
      c += (rnd(vUv * 811.0 + fract(uGrain * 1000.0)) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
});
composer.addPass(grade);

// ── Welt ──────────────────────────────────────────────────────────────
// Jolt-Physik (WASM) vorbereiten; world bekommt das Modul für Collider, Verkehr und Trümmer
const phys = createPhysics();
const world = createWorld(scene, phys);
phys.init();
const atmoRefs = { scene, renderer, sun, hemi, bloom, ambient, headLight, fill, gtao, grade, camera };
const ATMO_MODES = ['abend', 'tag', 'nacht'];
const ATMO_LABEL = { abend: 'Abend', tag: 'Mittag', nacht: 'Nacht' };
let atmoIndex = Math.max(0, ATMO_MODES.indexOf(params.get('atmo') || 'abend'));
world.setAtmosphere(ATMO_MODES[atmoIndex], atmoRefs);

// ── Audio ─────────────────────────────────────────────────────────────
const audio = new GameAudio();
const radio = new Radio();

// ── Spielstand ────────────────────────────────────────────────────────
const SAVE_KEY = 'oberpfalzride.save.v1';
const DEFAULT_SAVE = { credits: 800, xp: 0, owned: ['xiaomi-4-pro', 'yamaha-mt-09'], selected: 'yamaha-mt-09', collected: [] };
let save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const s = JSON.parse(raw);
    const merged = { ...structuredClone(DEFAULT_SAVE), ...s };
    if (!Array.isArray(merged.owned) || !merged.owned.length) merged.owned = [...DEFAULT_SAVE.owned];
    merged.owned = merged.owned.filter((id) => VEHICLE_BY_ID[id]);
    for (const id of DEFAULT_SAVE.owned) if (!merged.owned.includes(id)) merged.owned.push(id);
    if (!merged.owned.includes(merged.selected)) merged.selected = merged.owned[0];
    if (!Array.isArray(merged.collected)) merged.collected = [];
    return merged;
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Speicher voll/gesperrt */ }
}
for (const p of world.pickups) if (save.collected.includes(p.id)) { p.collected = true; p.mesh.visible = false; }

const levelOf = (xp) => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 150));
// Rufstufe bringt mehr Guthaben: +12 % je Stufe
const rewardMult = () => 1 + 0.12 * (levelOf(save.xp) - 1);

// ── Spielerzustand ────────────────────────────────────────────────────
// Start: Schützenstraße 8 in Neumarkt i.d.OPf. (Hausnummer aus OpenStreetMap, Fahrbahn direkt davor)
// Blick nach Norden zur Altstadt, entlang der Schützenstraße.
const SPAWN_ROAD = world.nearestRoadPoint(0, 0);
const SPAWN_DIR = SPAWN_ROAD.dz > 0 ? [-SPAWN_ROAD.dx, -SPAWN_ROAD.dz] : [SPAWN_ROAD.dx, SPAWN_ROAD.dz];
const SPAWN = { x: SPAWN_ROAD.x, z: SPAWN_ROAD.z, yaw: Math.atan2(SPAWN_DIR[0], SPAWN_DIR[1]) };
const player = {
  x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, vx: 0, vz: 0, y: 0, vy: 0,
  steer: 0, lean: 0, pitch: 0, grounded: true, airTime: 0,
  energy: 100, trauma: 0, slip: 0, vLong: 0, vLat: 0, speed: 0, boosting: false, brakeHold: 0,
};

let mode = 'title';
let current = null;
let model = null;
let camMode = 0;
let hitstopT = 0;
let crashCooldown = 0;
let time = 0;
let frameCount = 0;
let lastDistrict = '';
let lastAddress = '';
let boostWasActive = false;
const cooldownUntil = new Map();

const CAM_MODES = [
  { name: 'Nah', dist: 5.9, height: 2.15, lookUp: 1.2, lookAhead: 4.5 },
  { name: 'Weit', dist: 9.6, height: 4.0, lookUp: 1.3, lookAhead: 5.5 },
  { name: 'Helm', dist: 0, height: 1.66, lookUp: 1.45, lookAhead: 12 },
];
const camState = { x: SPAWN.x, y: 2.4, z: SPAWN.z + 6.5, lx: SPAWN.x, ly: 1.2, lz: SPAWN.z, fov: 62, roll: 0 };

// Kontaktschatten unter dem Fahrzeug (auch ohne Echtzeitschatten)
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.renderOrder = 1;
scene.add(contactShadow);

// ── Trümmer (Jolt-Bodys → InstancedMesh) ──────────────────────────────
const DEBRIS_MAX = 40;
const debrisMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.55, envMapIntensity: 0.9 }), DEBRIS_MAX);
debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
debrisMesh.frustumCulled = false; debrisMesh.castShadow = true; debrisMesh.receiveShadow = true;
debrisMesh.count = 0;
scene.add(debrisMesh);
const debrisOut = Array.from({ length: DEBRIS_MAX }, () => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, s: 0.1 }));
const debDummy = new THREE.Object3D();
const DEB_COLS = [0x55595f, 0x3a3d42, 0x8a6a3a, 0x2c2f33];
let debrisCount = 0;
function syncDebrisMesh() {
  const n = phys.readDebris(debrisOut);
  debrisCount = n;
  for (let i = 0; i < n; i++) {
    const d = debrisOut[i];
    debDummy.position.set(d.x, d.y, d.z);
    debDummy.quaternion.set(d.qx, d.qy, d.qz, d.qw);
    const sg = d.s * 1.25;
    debDummy.scale.set(sg * 0.9, sg * 0.6, sg * 1.25);
    debDummy.updateMatrix();
    debrisMesh.setMatrixAt(i, debDummy.matrix);
  }
  if (!debrisMesh.userData.colored) {
    for (let i = 0; i < DEBRIS_MAX; i++) debrisMesh.setColorAt(i, tmpColor.setHex(DEB_COLS[i % DEB_COLS.length]));
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
    debrisMesh.userData.colored = true;
  }
  debrisMesh.count = n;
  debrisMesh.instanceMatrix.needsUpdate = true;
}
// Jolt-Kontakte: Trümmer schlagen auf → Funken (gelb/orange) + Staub (grau), Positional-Sound
let emitContact = 0;
phys.onContact = (x, y, z, speed) => {
  if (ui.reduceFx) return;
  const p = Math.min(1, speed / 12);
  const sparks = Math.round(2 + p * 6);
  for (let i = 0; i < sparks; i++) {
    spawnParticle(x, Math.max(0.06, y), z, (Math.random() - 0.5) * (3 + p * 6), 0.6 + Math.random() * (2 + p * 4), (Math.random() - 0.5) * (3 + p * 6), 0.18 + Math.random() * 0.22, Math.random() < 0.6 ? 0xffc45a : 0xffe2a0, 9);
  }
  if (speed > 4 && emitContact <= 0) { emitContact = 0.09; for (let i = 0; i < 3; i++) spawnParticle(x, 0.2, z, (Math.random() - 0.5) * 1.5, 0.4 + Math.random() * 0.8, (Math.random() - 0.5) * 1.5, 0.5 + Math.random() * 0.4, 0x8d8a84, 0.6); if (audio.ctx) audio.noise(0.08, 900 + Math.random() * 600, 1.2, 0.08 + p * 0.08, 0, 'bandpass'); }
};
phys.onCarHit = (car, impact) => { /* Funken kommen über Physik-Kontakte; Auto-Klang über onCrash (Horn) */ void car; void impact; };

// ── Fahrzeug ausrüsten ────────────────────────────────────────────────
function equipVehicle(id, silent = false) {
  const v = VEHICLE_BY_ID[id];
  if (!v) return;
  if (model) { scene.remove(model.group); disposeVehicle(model); }
  model = buildVehicle(v);
  scene.add(model.group);
  current = v;
  save.selected = id;
  persist();
  audio.setEngineKind(v.type === 'scooter' ? 'scooter' : v.style === 'electric' ? 'electric' : 'moto');
  $('vehLabel').textContent = `${v.brand} ${v.name.replace(v.brand + ' ', '')}`;
  updateModel(0);
  if (!silent) toast(`${v.name} bereit`, '', 1600);
}
equipVehicle(save.selected, true);

// ── Partikel ──────────────────────────────────────────────────────────
const MAXP = 520;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(MAXP * 3);
const pCol = new Float32Array(MAXP * 3);
for (let i = 0; i < MAXP; i++) pPos[i * 3 + 1] = -999;
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pMat = new THREE.PointsMaterial({
  size: 0.32, map: radialTexture(), vertexColors: true, transparent: true, opacity: 0.8,
  blending: THREE.NormalBlending, depthWrite: false, sizeAttenuation: true, toneMapped: true,
});
const pPoints = new THREE.Points(pGeo, pMat);
pPoints.frustumCulled = false;
scene.add(pPoints);
const parts = Array.from({ length: MAXP }, () => ({ life: 0, max: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, drag: 0.6, grav: 4 }));
let pCursor = 0;
const tmpColor = new THREE.Color();
function spawnParticle(x, y, z, vx, vy, vz, life, colorHex, grav = 5) {
  const p = parts[pCursor];
  pCursor = (pCursor + 1) % MAXP;
  tmpColor.setHex(colorHex);
  p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
  p.life = life; p.max = life; p.r = tmpColor.r; p.g = tmpColor.g; p.b = tmpColor.b; p.grav = grav;
}
function spawnBurst(x, y, z, colorHex, count, power = 6) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const up = Math.random() * power * 0.9 + 0.5;
    const sp = power * (0.35 + Math.random() * 0.75);
    spawnParticle(x, y, z, Math.cos(a) * sp, up, Math.sin(a) * sp, 0.45 + Math.random() * 0.45, colorHex, 7);
  }
}
function updateParticles(dt) {
  let alive = 0;
  for (let i = 0; i < MAXP; i++) {
    const p = parts[i];
    if (p.life <= 0) { pPos[i * 3 + 1] = -999; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; }
    alive++;
    p.life -= dt;
    p.vy -= p.grav * dt;
    p.vx *= 1 - 1.6 * dt; p.vz *= 1 - 1.6 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.35; }
    const a = Math.max(0, p.life / p.max);
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
    pCol[i * 3] = p.r * a; pCol[i * 3 + 1] = p.g * a; pCol[i * 3 + 2] = p.b * a;
  }
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.color.needsUpdate = true;
  return alive;
}

// ── Auftrags-Markierungen in der Welt ─────────────────────────────────
function makeRingMarker(radius, color, opacity = 0.8) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.82, radius, 44),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.09;
  return m;
}
for (const sp of world.missionSpots) {
  sp.mesh = new THREE.Group();
  sp.mesh.add(makeRingMarker(5.2, 0xe0a23a, 0.7));
  const inner = makeRingMarker(2.2, 0xf2c97a, 0.5);
  sp.mesh.add(inner);
  sp.mesh.position.set(sp.x, 0.02, sp.z);
  scene.add(sp.mesh);
}
const beacon = new THREE.Group();
const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.55, 0.55, 90, 14, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xf2b24a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
);
beam.position.y = 45;
beacon.add(beam);
const beaconRing = makeRingMarker(4.6, 0xf2c97a, 0.95);
beacon.add(beaconRing);
beacon.visible = false;
scene.add(beacon);
function updateBeacon() {
  const m = mission.active;
  if (m && m.x != null) {
    beacon.visible = true;
    beacon.position.set(m.x, 0.02, m.z);
    beam.material.color.setHex(m.kind === 'race' ? 0x9fc3ff : 0xf2b24a);
    beaconRing.material.color.setHex(m.kind === 'race' ? 0x9fc3ff : 0xf2c97a);
  } else {
    beacon.visible = false;
  }
}

// ── Aufträge ──────────────────────────────────────────────────────────
const mission = { active: null };
const SPOT_LABEL = { courier: 'Kurierfahrt', race: 'Zeitrennen', speed: 'Tempoblitz' };

function startMission(spot) {
  const px = player.x, pz = player.z;
  if (spot.type === 'courier') {
    const cands = world.deliveryPoints.filter((p) => {
      const d = Math.hypot(p.x - px, p.z - pz);
      return d > 190 && d < 760;
    });
    const dest = cands[Math.floor(Math.random() * cands.length)] || world.deliveryPoints[0];
    const dist = Math.hypot(dest.x - px, dest.z - pz);
    const tl = dist / 13 + 17;
    mission.active = {
      spotId: spot.id, kind: 'courier', title: 'Kurierfahrt', obj: 'Paket zum markierten Ziel bringen',
      x: dest.x, z: dest.z, timeLeft: tl, timeTotal: tl,
      reward: Math.round(160 + dist * 0.38), xp: Math.round(35 + dist * 0.05),
    };
  } else if (spot.type === 'race') {
    const pts = [];
    let cx = px, cz = pz;
    let guard = 0;
    while (pts.length < 4 && guard++ < 400) {
      const cand = world.intersections[Math.floor(Math.random() * world.intersections.length)];
      const d = Math.hypot(cand.x - cx, cand.z - cz);
      if (d < 110 || d > 330) continue;
      if (pts.some((p) => Math.hypot(p.x - cand.x, p.z - cand.z) < 95)) continue;
      pts.push(cand); cx = cand.x; cz = cand.z;
    }
    let total = 0; let ax = px, az = pz;
    for (const p of pts) { total += Math.hypot(p.x - ax, p.z - az); ax = p.x; az = p.z; }
    const tl = total / 15.5 + 13;
    mission.active = {
      spotId: spot.id, kind: 'race', title: 'Zeitrennen', obj: 'Checkpoint 1/4', points: pts, idx: 0,
      x: pts[0].x, z: pts[0].z, timeLeft: tl, timeTotal: tl,
      reward: Math.round(260 + total * 0.34), xp: Math.round(55 + total * 0.04),
    };
  } else {
    const target = Math.max(45, Math.round(current.kmh * 0.62));
    mission.active = {
      spotId: spot.id, kind: 'speed', title: 'Tempoblitz', obj: `Halte ${target} km/h für 3 Sekunden`,
      x: null, z: null, speedTarget: target, holdT: 0, timeLeft: 34, timeTotal: 34, reward: 240, xp: 60,
    };
  }
  audio.click();
  updateBeacon();
  toast(`${mission.active.title} gestartet`, 'gold');
  $('mission').classList.remove('hidden');
  updateMissionHud();
}
function completeMission() {
  const m = mission.active;
  if (!m) return;
  const reward = Math.round(m.reward * rewardMult());
  save.credits += reward;
  const before = levelOf(save.xp);
  save.xp += m.xp;
  const after = levelOf(save.xp);
  persist();
  cooldownUntil.set(m.spotId, time + 22);
  spawnBurst(player.x, 1.2, player.z, 0xffd166, 40, 9);
  audio.success();
  toast(`${m.title} geschafft · +${reward} ¢ · +${m.xp} Ruf`, 'gold', 3200);
  if (after > before) {
    save.credits += 200;
    persist();
    audio.levelUp();
    toast(`Rufstufe ${after} erreicht · Bonus +200 ¢`, 'gold', 3600);
  }
  mission.active = null;
  updateBeacon();
  $('mission').classList.add('hidden');
  updateStats();
}
function failMission() {
  const m = mission.active;
  if (!m) return;
  cooldownUntil.set(m.spotId, time + 14);
  audio.fail();
  toast(`${m.title} gescheitert – Zeit abgelaufen`, 'warn', 3000);
  mission.active = null;
  updateBeacon();
  $('mission').classList.add('hidden');
}
function updateMissions(dt) {
  const m = mission.active;
  if (!m) {
    // Prompt an der nächsten Auftragsstelle
    let near = null, best = 8.5;
    for (const sp of world.missionSpots) {
      if ((cooldownUntil.get(sp.id) || 0) > time) continue;
      const d = Math.hypot(sp.x - player.x, sp.z - player.z);
      if (d < best) { best = d; near = sp; }
    }
    pendingSpot = near;
    return;
  }
  pendingSpot = null;
  m.timeLeft -= dt;
  if (m.timeLeft <= 0) { failMission(); return; }
  if (m.kind === 'courier' || m.kind === 'race') {
    const d = Math.hypot(player.x - m.x, player.z - m.z);
    const radius = m.kind === 'courier' ? 5.8 : 8.8;
    if (d < radius) {
      if (m.kind === 'courier') {
        completeMission();
      } else {
        spawnBurst(m.x, 1.2, m.z, 0x9fc3ff, 24, 8);
        m.idx++;
        if (m.idx >= m.points.length) {
          completeMission();
        } else {
          m.x = m.points[m.idx].x; m.z = m.points[m.idx].z;
          m.obj = `Checkpoint ${m.idx + 1}/${m.points.length}`;
          audio.pickup();
          toast(`Checkpoint ${m.idx}/${m.points.length}`, 'good', 1400);
          updateBeacon();
        }
      }
    }
  } else if (m.kind === 'speed') {
    const kmh = displayKmh(player.speed);
    if (kmh >= m.speedTarget && player.grounded) {
      m.holdT += dt;
      if (m.holdT >= 3) completeMission();
    } else {
      m.holdT = Math.max(0, m.holdT - dt * 2);
    }
  }
}
function updateMissionHud() {
  const m = mission.active;
  if (!m) return;
  $('mTitle').textContent = m.title;
  let obj = m.obj;
  if (m.kind === 'speed') {
    obj = `${m.obj} (${displayKmh(player.speed).toFixed(0)} / ${m.speedTarget} km/h · ${Math.max(0, 3 - m.holdT).toFixed(1)} s)`;
  }
  $('mObj').textContent = obj;
  const tl = Math.max(0, m.timeLeft);
  $('mTime').textContent = `${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, '0')}`;
  $('mTimeBar').style.width = `${Math.max(0, Math.min(100, (m.timeLeft / m.timeTotal) * 100))}%`;
  if (m.x != null) {
    const d = Math.round(Math.hypot(player.x - m.x, player.z - m.z));
    $('mDist').textContent = `Entfernung: ${d} m`;
  } else {
    $('mDist').textContent = `Belohnung: ${m.reward} ¢`;
  }
}
let pendingSpot = null;

// ── Eingabe: Tasten, Touch-Knöpfe, Lenkung, Gamepad (Logik in controls.js) ──
const keys = new Set();
const controls = createControls({
  keys,
  onAction: (id) => performAction(id),
  onStatus: () => { try { ui.syncControlsUi(); } catch { /* UI noch nicht bereit */ } },
  onToast: (msg) => toast(msg, '', 2800),
});
function performAction(act) {
  // Gamepad und Tipp-Knöpfe bedienen auch die Menüs (Starten, Weiterfahren, Karte/Garage schließen)
  if (mode === 'title') {
    if (act === 'interact' || act === 'pause') ui.startGame();
    return;
  }
  if (mode === 'paused') {
    if (act === 'interact' || act === 'pause') ui.resumeGame();
    return;
  }
  if (mode === 'map') {
    if (act === 'map') closeMap();
    return;
  }
  if (mode === 'garage') {
    if (act === 'garage') ui.closeGarage();
    return;
  }
  if (mode !== 'playing') return;
  if (act === 'interact') tryInteract();
  else if (act === 'garage') ui.openGarage('playing');
  else if (act === 'camera') {
    camMode = (camMode + 1) % CAM_MODES.length;
    toast(`Kamera: ${CAM_MODES[camMode].name}`, '', 1200);
  } else if (act === 'map') openMap();
  else if (act === 'light') {
    atmoIndex = (atmoIndex + 1) % ATMO_MODES.length;
    world.setAtmosphere(ATMO_MODES[atmoIndex], atmoRefs);
    toast(`Licht: ${ATMO_LABEL[ATMO_MODES[atmoIndex]]}`, '', 1400);
  } else if (act === 'reset') resetToRoad();
  else if (act === 'horn') audio.horn();
  else if (act === 'mute') ui.setMuted(!audio.muted);
  else if (act === 'pause') ui.openPause();
}
function handleKeyPress(code) {
  if (code === 'Escape') {
    if (mapOpen) closeMap();
    else if (!garageEl.classList.contains('hidden')) ui.closeGarage();
    else if (!controlsEl.classList.contains('hidden')) ui.closeControls();
    else if (!touchEditEl.classList.contains('hidden')) ui.closeTouchEdit();
    else if (!helpEl.classList.contains('hidden')) ui.closeHelp();
    else if (!pauseEl.classList.contains('hidden')) ui.resumeGame();
    else if (mode === 'playing') ui.openPause();
    return;
  }
  const act = controls.actionForCode(code);
  if (mode === 'title') {
    if (code === 'Enter' || code === 'Space') ui.startGame();
    return;
  }
  if (mapOpen) {
    if (act === 'map' || code === 'Tab') closeMap();
    return;
  }
  if (!helpEl.classList.contains('hidden') || !controlsEl.classList.contains('hidden') || !touchEditEl.classList.contains('hidden')) return;
  if (!garageEl.classList.contains('hidden')) {
    if (act === 'garage') ui.closeGarage();
    return;
  }
  if (mode !== 'playing') {
    if (mode === 'paused' && code === 'Enter') ui.resumeGame();
    return;
  }
  if (code === 'Tab') {
    openMap();
    return;
  }
  if (act) performAction(act);
}
window.addEventListener('keydown', (e) => {
  if (controls.isCapturing()) return; // Tastenänderung: controls.js fängt die Taste selbst ab
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(code);
  handleKeyPress(code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); controls.clearHolds(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); controls.clearHolds(); } });

// ── Touch-Steuerung (Handy / APK): Knöpfe baut ui.js aus der gespeicherten Belegung ──
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
  document.documentElement.classList.add('is-touch');
}
const prPrompt = $('prompt');
if (prPrompt) prPrompt.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'playing') controls.tap('interact'); });

function tryInteract() {
  if (pendingSpot) startMission(pendingSpot);
}
function resetToRoad() {
  const p = world.nearestRoadPoint(player.x, player.z);
  player.x = p.x; player.z = p.z;
  player.vx = player.vz = 0; player.y = 0; player.vy = 0; player.grounded = true;
  player.energy = Math.max(player.energy, 35);
  toast('Zurück auf die Straße', '', 1200);
}

// ── Physik (fester Schritt 1/120) ─────────────────────────────────────
function onCrash(impact, isCar = false, hx = player.x, hz = player.z) {
  if (crashCooldown > 0) return;
  crashCooldown = 0.28;
  const power = Math.min(1, impact / 18);
  // Jolt: Trümmer von der Unfallstelle; Funken/Staub kommen über den Kontakt-Listener (phys.onContact)
  phys.spawnDebris(hx, hz, player.vx, player.vz, power);
  audio.crashAt(hx, hz, { x: player.x, z: player.z, yaw: player.yaw }, 0.5 + power);
  if (ui.reduceFx) { /* Effekte reduziert: keine zusätzlichen Funken */ }
  player.trauma = Math.min(1, player.trauma + 0.35 + power * 0.4);
  hitstopT = Math.max(hitstopT, 0.035 + power * 0.04);
  audio.crash(0.5 + power * 0.6);
  if (isCar) audio.horn();
  for (let i = 0; i < 10 + power * 18; i++) {
    spawnParticle(player.x, player.y + 0.6, player.z, (Math.random() - 0.5) * 9, Math.random() * 5, (Math.random() - 0.5) * 9, 0.35 + Math.random() * 0.3, 0xffb347, 9);
  }
}
function onLand(impact, airTime) {
  if (impact > 2.2) {
    player.trauma = Math.min(1, player.trauma + 0.22);
    audio.land();
    for (let i = 0; i < 12; i++) {
      spawnParticle(player.x, 0.15, player.z, (Math.random() - 0.5) * 4, Math.random() * 1.6, (Math.random() - 0.5) * 4, 0.4 + Math.random() * 0.3, 0xbfb3a0, 2);
    }
  }
  if (airTime > 0.45) {
    const reward = Math.round((40 + airTime * 35) * rewardMult());
    save.credits += reward; save.xp += 20; persist();
    audio.pickup();
    toast(`Sprung · ${airTime.toFixed(1)} s · +${reward} ¢`, 'gold', 2400);
    updateStats();
  }
}

function stepPhysics(dt) {
  const ph = physicsOf(current);
  const throttleIn = controls.isDown('gas');
  const brakeIn = controls.isDown('brake');
  const steerIn = controls.steer();
  const hand = controls.isDown('drift');
  const wantBoost = controls.isDown('boost') && player.energy > 1;

  const sRate = Math.abs(steerIn) > Math.abs(player.steer) ? 8 : 11;
  player.steer += (steerIn - player.steer) * Math.min(1, sRate * dt);

  let fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  let rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
  let vLong = player.vx * fx + player.vz * fz;
  let vLat = player.vx * rx + player.vz * rz;

  // Boost
  let boosting = false;
  if (wantBoost && throttleIn && vLong > -0.5) {
    boosting = true;
    player.energy = Math.max(0, player.energy - 26 * dt);
  } else {
    player.energy = Math.min(100, player.energy + 7 * dt);
  }
  if (boosting && !boostWasActive) { audio.boost(); player.trauma = Math.min(1, player.trauma + 0.08); }
  boostWasActive = boosting;

  const top = ph.top * (boosting ? 1.13 : 1);
  const accel = ph.accel * (boosting ? 1.5 : 1);

  const offRoad = !world.isOnRoad(player.x, player.z);
  if (player.grounded) {
    if (throttleIn) {
      const ratio = Math.max(0, vLong) / top;
      if (vLong < top) {
        const curve = Math.max(0.1, 1 - Math.pow(Math.min(ratio, 1), 1.9));
        vLong += accel * curve * (offRoad ? 0.7 : 1) * dt;
      }
    } else {
      vLong -= vLong * 0.45 * dt;
    }
    // Gras und Gehwege bremsen: Asphalt ist die schnelle Linie
    if (offRoad && !hand) vLong -= vLong * 0.8 * dt;
    // Bremsen bis zum Stand, erst nach kurzem Halten geht es rückwärts
    if (brakeIn) {
      if (vLong > 0.3) vLong -= ph.brake * dt;
      else if (vLong > 0) vLong = Math.max(0, vLong - 6.0 * dt);
      if (vLong <= 0.3) player.brakeHold += dt; else player.brakeHold = 0;
      if (vLong <= 0 && player.brakeHold > 0.35) vLong -= 5.0 * dt;
    } else {
      player.brakeHold = 0;
    }
    if (hand) vLong -= Math.sign(vLong) * Math.min(Math.abs(vLong), 4.5 * dt);
    if (vLong > top) vLong += (top - vLong) * Math.min(1, 2.4 * dt);
    if (vLong < -6.5) vLong = -6.5;

    const speedAbs = Math.abs(vLong);
    const dir = vLong >= 0 ? 1 : -1;
    const steerRef = Math.min(5.5, ph.top * 0.85);
    const yawRate = player.steer * ph.steer * Math.min(1, speedAbs / steerRef) * (1 - 0.5 * Math.min(1, speedAbs / ph.top)) * dir;
    player.yaw -= yawRate * dt;

    let grip = ph.grip;
    if (hand) grip *= 0.14;
    vLat *= Math.exp(-grip * dt);
    if (hand && speedAbs > 3.5) {
      // Heck bricht aus: Schräglauf nach außen
      vLat += -player.steer * speedAbs * 1.8 * dt;
    }
    player.slip = Math.abs(vLat);
  } else {
    vLong -= vLong * 0.02 * dt;
    player.yaw -= player.steer * ph.steer * 0.35 * dt;
    vLat *= Math.exp(-0.6 * dt);
    player.slip = 0;
  }

  fx = Math.sin(player.yaw); fz = Math.cos(player.yaw);
  rx = Math.cos(player.yaw); rz = -Math.sin(player.yaw);
  player.vx = fx * vLong + rx * vLat;
  player.vz = fz * vLong + rz * vLat;

  let nx = player.x + player.vx * dt;
  let nz = player.z + player.vz * dt;
  const r = 0.64;

  // Weltgrenzen
  if (nx < LIMIT.xMin) { nx = LIMIT.xMin; if (player.vx < 0) player.vx *= -0.2; onCrash(8); }
  if (nx > LIMIT.xMax) { nx = LIMIT.xMax; if (player.vx > 0) player.vx *= -0.2; onCrash(8); }
  if (nz < LIMIT.zMin) { nz = LIMIT.zMin; if (player.vz < 0) player.vz *= -0.2; onCrash(8); }
  if (nz > LIMIT.zMax) { nz = LIMIT.zMax; if (player.vz > 0) player.vz *= -0.2; onCrash(8); }

  // Kollision mit Häusern: echte Grundrisse aus OpenStreetMap (Kreis gegen Vieleck)
  {
    const vel = { vx: player.vx, vz: player.vz, impact: 0 };
    const res = world.resolveCollision(nx, nz, r, vel);
    nx = res.x; nz = res.z;
    player.vx = vel.vx; player.vz = vel.vz;
    if (vel.impact > 3.2) onCrash(vel.impact);
  }

  // Kollision mit Verkehr: enge Rechteck-Prüfung (yaw-genau) – das getroffene Auto wird in Jolt zum
  // torkelnden Körper (phys.carHit), der Fahrer prallt entlang der Trennachse zurück
  {
    const hit = phys.carHit(nx, nz, player.vx, player.vz, world.cars);
    if (hit) {
      nx = hit.x; nz = hit.z;
      const vn = player.vx * hit.ox + player.vz * hit.oz;
      if (vn < 0) {
        player.vx -= hit.ox * vn * 1.3; player.vz -= hit.oz * vn * 1.3;
        if (hit.impact > 2.5) onCrash(hit.impact, true, hit.car.x - hit.ox * 1.2, hit.car.z - hit.oz * 1.2);
      }
    }
  }
  player.x = nx; player.z = nz;

  fx = Math.sin(player.yaw); fz = Math.cos(player.yaw);
  vLong = player.vx * fx + player.vz * fz;
  vLat = player.vx * rx + player.vz * rz;

  // Rampen & Sprung
  let groundY = 0;
  if (player.grounded) {
    for (const rp of world.ramps) {
      const dx = player.x - rp.x, dz = player.z - rp.z;
      if (dx * dx + dz * dz > 40 * 40) continue;
      const aligned = Math.cos(player.yaw - rp.yaw) > 0.72;
      const lz = dx * Math.sin(rp.yaw) + dz * Math.cos(rp.yaw);
      const lx = dx * Math.cos(rp.yaw) - dz * Math.sin(rp.yaw);
      if (aligned && Math.abs(lx) < rp.W / 2 && lz > -0.3 && lz < rp.L + 0.4) {
        groundY = rp.H * Math.max(0, Math.min(1, lz / rp.L));
        if (lz >= rp.L - 0.25 && vLong > 6) {
          player.grounded = false;
          player.vy = (rp.H / rp.L) * vLong * 1.5 + 0.8;
          player.y += 0.04;
          player.airTime = 0;
          audio.jump();
          break;
        }
      }
    }
  }
  if (player.grounded) {
    if (groundY > player.y) player.y = Math.min(groundY, player.y + Math.max(4, Math.abs(vLong) * (groundY - player.y) / 1.6 + 3) * dt);
    else player.y += (groundY - player.y) * Math.min(1, 16 * dt);
    if (Math.abs(groundY - player.y) < 0.015) player.y = groundY;
  } else {
    player.vy -= 21 * dt;
    player.y += player.vy * dt;
    player.airTime += dt;
    if (player.y <= 0) {
      const impact = -player.vy;
      player.y = 0; player.vy = 0; player.grounded = true;
      onLand(impact, player.airTime);
    }
  }

  // Schräglage & Nicken (nur Optik)
  const speedAbs = Math.abs(vLong);
  const targetLean = player.steer * ph.lean * Math.min(1, speedAbs / 7) * (player.grounded ? 1 : 0.45);
  player.lean += (targetLean - player.lean) * Math.min(1, 9 * dt);
  let targetPitch = 0;
  if (!player.grounded) targetPitch = Math.max(-0.5, Math.min(0.4, Math.atan2(player.vy, Math.max(8, speedAbs)) * 0.9));
  player.pitch += (targetPitch - player.pitch) * Math.min(1, 6 * dt);

  player.vLong = vLong; player.vLat = vLat;
  player.speed = Math.hypot(player.vx, player.vz);
  player.boosting = boosting;
  if (crashCooldown > 0) crashCooldown -= dt;

  // Energiezellen einsammeln
  if (player.y < 2.6) {
    for (const p of world.pickups) {
      if (p.collected) continue;
      const dx = p.x - player.x, dz = p.z - player.z;
      if (dx * dx + dz * dz < 2.6 * 2.6) collectPickup(p);
    }
  }
}

function collectPickup(p) {
  p.collected = true;
  p.mesh.visible = false;
  if (!save.collected.includes(p.id)) save.collected.push(p.id);
  const gain = Math.round(15 * rewardMult());
  save.credits += gain; save.xp += 5;
  persist();
  player.energy = Math.min(100, player.energy + 35);
  audio.pickup();
  spawnBurst(p.x, 1.2, p.z, 0xf2b24a, 22, 7);
  toast(`Energiezelle · +${gain} ¢ · Boost aufgeladen`, 'good', 1500);
  updateStats();
}

// ── Modell an Zustand koppeln ─────────────────────────────────────────
function updateModel(dt) {
  if (!model) return;
  model.group.position.set(player.x, player.y, player.z);
  model.group.rotation.y = player.yaw;
  model.group.rotation.x = -player.pitch;
  model.lean.rotation.z = player.lean;
  const ph = physicsOf(current);
  const spin = (player.vLong / ph.wheelR) * dt;
  for (const w of model.wheels) w.rotation.x += spin;
  const steerAngle = -player.steer * model.steerFactor;
  if (model.frontSteer) model.frontSteer.rotation.y = steerAngle;
  if (model.barSteer) model.barSteer.rotation.y = steerAngle;
  // Federung (optisch): Nicken beim Bremsen/Gasgeben, Bremslicht heller, Scheinwerfer nach Tageszeit
  // dt === 0 beim Ausrüsten vor dem ersten Bild: dann gibt es noch keine Steuerung
  const braking = dt > 0 && controls.isDown('brake') && player.vLong > 0.6;
  const gas = dt > 0 && controls.isDown('gas') && player.grounded && !braking;
  const targetDive = braking ? 0.034 : gas ? -0.012 : 0;
  model.dive = (model.dive || 0) + (targetDive - (model.dive || 0)) * Math.min(1, 7 * dt);
  model.lean.position.y = -Math.abs(model.dive) * 2.2;
  model.lean.rotation.x = model.dive;
  if (model.brakeMat) model.brakeMat.emissiveIntensity = braking ? 3.6 : 0.85;
  setHeadlightLevel(world.mode === 'nacht' ? 1 : world.mode === 'abend' ? 0.55 : 0.2);
  // Kontaktschatten folgt dem Fahrzeug, in der Luft blendet er aus
  const sc = current.type === 'moto' ? [3.4, 4.4] : [1.5, 2.4];
  contactShadow.scale.set(sc[0], sc[1], 1);
  contactShadow.position.set(player.x, 0.06, player.z);
  contactShadow.rotation.set(-Math.PI / 2, 0, player.yaw);
  contactShadow.visible = player.y < 0.8;
}

// ── Kamera ────────────────────────────────────────────────────────────
function updateCamera(dt, realDt) {
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  if (mode === 'title') {
    // Blick die Schützenstraße entlang: hinten erhöht, leicht seitlich versetzt
    const side = Math.sin(time * 0.22) * 1.3;
    camera.position.set(player.x - fx * 8.5 + fz * side, 2.9 + Math.sin(time * 0.3) * 0.2, player.z - fz * 8.5 - fx * side);
    camera.lookAt(player.x + fx * 18, 1.35, player.z + fz * 18);
    if (Math.abs(camera.fov - 52) > 0.1) { camera.fov = 52; camera.updateProjectionMatrix(); }
    return;
  }
  const ph = physicsOf(current);
  const m = CAM_MODES[camMode];
  const speedRatio = Math.min(1.25, player.speed / (ph.top || 1));
  const fovTarget = (camMode === 2 ? 68 : 58) + (ui.reduceFx ? 0 : Math.min(12, speedRatio * 10)) + (player.boosting ? 3 : 0);
  camState.fov += (fovTarget - camState.fov) * Math.min(1, 4 * dt);
  // Kamera neigt sich mit der Schräglage (Lean-Angle) – ein Viertel der Bike-Schräglage, weich gefedert
  camState.roll = (camState.roll || 0) + ((player.lean * 0.28) - (camState.roll || 0)) * Math.min(1, 6 * dt);

  if (camMode === 2) {
    camera.position.set(player.x + fx * 0.2, player.y + 1.66, player.z + fz * 0.2);
    camera.lookAt(player.x + fx * 12, player.y + 1.42 + player.pitch * 4, player.z + fz * 12);
    camState.x = camera.position.x; camState.y = camera.position.y; camState.z = camera.position.z;
    camState.lx = player.x + fx * m.lookAhead; camState.ly = player.y + m.lookUp; camState.lz = player.z + fz * m.lookAhead;
  } else {
    const dist = m.dist + speedRatio * 1.0;
    const tx = player.x - fx * dist;
    const ty = player.y + m.height + (1 - Math.min(1, speedRatio)) * 0.2;
    const tz = player.z - fz * dist;
    const k = 1 - Math.exp(-(mode === 'playing' ? 7.5 : 3.5) * dt);
    camState.x += (tx - camState.x) * k;
    camState.y += (ty - camState.y) * k;
    camState.z += (tz - camState.z) * k;
    const lxT = player.x + fx * m.lookAhead, lyT = player.y + m.lookUp, lzT = player.z + fz * m.lookAhead;
    const kl = 1 - Math.exp(-11 * dt);
    camState.lx += (lxT - camState.lx) * kl;
    camState.ly += (lyT - camState.ly) * kl;
    camState.lz += (lzT - camState.lz) * kl;
    camera.position.set(camState.x, camState.y, camState.z);
    // Unity-Feel: bei Tempo leicht nach vorn schauen (Look-Ahead), Federung dämpft das Einfedern
    camera.lookAt(camState.lx, camState.ly, camState.lz);
  }
  camera.rotation.z += camState.roll || 0;
  // Screenshake über Trauma (echte Zeit)
  if (player.trauma > 0) {
    player.trauma = Math.max(0, player.trauma - 1.5 * realDt);
    const s = player.trauma * player.trauma * (ui.reduceFx ? 0.15 : 1);
    const t = time * 31;
    camera.position.x += Math.sin(t * 1.7) * 0.6 * s;
    camera.position.y += Math.sin(t * 2.3) * 0.45 * s;
    camera.position.z += Math.cos(t * 1.9) * 0.6 * s;
    camera.rotation.z += Math.sin(t * 1.1) * 0.04 * s;
  }
  if (Math.abs(camera.fov - camState.fov) > 0.05) { camera.fov = camState.fov; camera.updateProjectionMatrix(); }
}

// ── Effekte (Boost, Drift, Funken) ────────────────────────────────────
let emitBoost = 0, emitDrift = 0;
function updateEffects(dt) {
  emitBoost -= dt; emitDrift -= dt;
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  if (player.boosting && emitBoost <= 0) {
    emitBoost = 0.022;
    const off = current.type === 'moto' ? 0.8 : 0.55;
    spawnParticle(
      player.x - fx * off + (Math.random() - 0.5) * 0.4, player.y + 0.42, player.z - fz * off + (Math.random() - 0.5) * 0.4,
      -fx * 3 + (Math.random() - 0.5) * 2.6, 0.8 + Math.random() * 1.6, -fz * 3 + (Math.random() - 0.5) * 2.6,
      0.34 + Math.random() * 0.2, Math.random() < 0.5 ? 0xe8e2d4 : 0xf2a94a, 2
    );
  }
  if (player.grounded && player.slip > 2.0 && player.speed > 5 && emitDrift <= 0) {
    emitDrift = 0.035;
    const off = current.type === 'moto' ? 0.72 : 0.5;
    spawnParticle(
      player.x - fx * off + (Math.random() - 0.5) * 0.3, player.y + 0.22, player.z - fz * off + (Math.random() - 0.5) * 0.3,
      (Math.random() - 0.5) * 1.5 - fx * 0.6, 0.7 + Math.random() * 0.9, (Math.random() - 0.5) * 1.5 - fz * 0.6,
      0.42 + Math.random() * 0.3, 0xc9c4b8, 1.2
    );
  }
  // Reifenspray vom Asphalt bei Tempo (nasse Fahrbahn, Effekseer-Workflow: Reifenrauch/Spray)
  if (player.grounded && player.speed > 9 && emitDrift <= -0.03) {
    emitDrift = 0.05;
    const off = current.type === 'moto' ? 0.75 : 0.5;
    spawnParticle(player.x - fx * off + (Math.random() - 0.5) * 0.25, player.y + 0.12, player.z - fz * off + (Math.random() - 0.5) * 0.25,
      (Math.random() - 0.5) * 0.9, 0.35 + Math.random() * 0.6, (Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 0.2, 0x8f8c86, 0.9);
  }
  updateParticles(dt);
}

// ── HUD ───────────────────────────────────────────────────────────────
const mm = $('minimap');
const mg = mm.getContext('2d');
const MM_RANGE = 150;
// ── Minimap: echte Straßen und Häuser rund um den Spieler ─────────────
const MM_AREA_COL = { park: '#2c4427', forest: '#263c22', green: '#2f4629', sport: '#36492f', cemetery: '#333d30', field: '#333d2b', parking: '#272b30' };
const MM_SPOT_COL = { courier: '#e0a23a', race: '#8fb8ff', speed: '#e07a63' };
function drawMinimap() {
  const W = mm.width, H = mm.height;
  const s = W / (MM_RANGE * 2);
  const TX = (x) => W / 2 + (x - player.x) * s;
  const TZ = (z) => H / 2 + (z - player.z) * s;
  const near = (x, z, m = 40) => Math.abs(x - player.x) < MM_RANGE + m && Math.abs(z - player.z) < MM_RANGE + m;
  const pathPoly = (p) => {
    mg.beginPath();
    for (let i = 0; i < p.length; i++) { const x = TX(p[i][0]), y = TZ(p[i][1]); if (i) mg.lineTo(x, y); else mg.moveTo(x, y); }
    mg.closePath();
  };
  // Grund
  mg.fillStyle = '#1b1f1c';
  mg.fillRect(0, 0, W, H);
  mg.lineCap = 'round';
  mg.lineJoin = 'round';
  // Parks und Grünflächen
  for (const a of world.areas) {
    if (!near(a.cx, a.cz, 95)) continue;
    mg.fillStyle = MM_AREA_COL[a.k] || '#2c4427';
    pathPoly(a.p); mg.fill();
  }
  // Wasserlinien (Kanal, Bäche)
  mg.strokeStyle = '#213c57';
  for (const w of world.waters) {
    mg.lineWidth = Math.max(2, (w.k === 'canal' ? 11 : w.k === 'river' ? 16 : 4) * s);
    mg.beginPath();
    for (let i = 0; i < w.p.length; i++) { const x = TX(w.p[i][0]), y = TZ(w.p[i][1]); if (i) mg.lineTo(x, y); else mg.moveTo(x, y); }
    mg.stroke();
  }
  // Häuser
  mg.fillStyle = '#2c3138';
  for (const b of world.blds) {
    if (!near(b.cx, b.cz, 48)) continue;
    pathPoly(b.p); mg.fill();
  }
  // Straßen: erst dunkler Rand, dann Belag
  const RC = { 1: '#8b949f', 2: '#737b86', 3: '#6a655a', 4: '#4c535b' };
  for (const pass of [0, 1]) {
    for (const rd of world.roads) {
      if (pass === 0) {
        if (rd.c > 2) continue;
        mg.strokeStyle = '#15191d';
        mg.lineWidth = (rd.w + 2.4) * s;
      } else {
        mg.strokeStyle = RC[rd.c] || '#737b86';
        mg.lineWidth = rd.w * s;
      }
      mg.beginPath();
      let started = false;
      for (const [x0, z0] of rd.p) {
        if (!near(x0, z0, 70)) { started = false; continue; }
        const x = TX(x0), y = TZ(z0);
        if (!started) { mg.moveTo(x, y); started = true; } else mg.lineTo(x, y);
      }
      mg.stroke();
    }
  }
  // Auftragsorte
  for (const sp of world.missionSpots) {
    const x = TX(sp.x), y = TZ(sp.z);
    if (x < -16 || x > W + 16 || y < -16 || y > H + 16) continue;
    const ready = time >= (cooldownUntil.get(sp.id) || 0);
    mg.strokeStyle = ready ? (MM_SPOT_COL[sp.type] || '#e0a23a') : '#5a5f66';
    mg.lineWidth = 4;
    mg.beginPath(); mg.arc(x, y, 11, 0, Math.PI * 2); mg.stroke();
    if (ready) { mg.fillStyle = mg.strokeStyle; mg.beginPath(); mg.arc(x, y, 3.4, 0, Math.PI * 2); mg.fill(); }
  }
  // Energiezellen
  mg.fillStyle = '#f2c97a';
  for (const p of world.pickups) {
    if (p.collected) continue;
    const x = TX(p.x), y = TZ(p.z);
    if (x < 6 || x > W - 6 || y < 6 || y > H - 6) continue;
    mg.beginPath(); mg.arc(x, y, 4.2, 0, Math.PI * 2); mg.fill();
  }
  // Aktives Ziel: Linie und Ring am Rand festgehalten
  const m = mission.active;
  if (m && m.x != null) {
    const x = TX(m.x), y = TZ(m.z);
    const cx = Math.max(18, Math.min(W - 18, x));
    const cy = Math.max(18, Math.min(H - 18, y));
    mg.strokeStyle = m.kind === 'race' ? '#8fb8ff' : '#f2c97a';
    mg.lineWidth = 2;
    mg.setLineDash([5, 6]);
    mg.beginPath(); mg.moveTo(W / 2, H / 2); mg.lineTo(cx, cy); mg.stroke();
    mg.setLineDash([]);
    mg.lineWidth = 4.5;
    mg.beginPath(); mg.arc(cx, cy, 13, 0, Math.PI * 2); mg.stroke();
    mg.fillStyle = mg.strokeStyle;
    mg.beginPath(); mg.arc(cx, cy, 4.5, 0, Math.PI * 2); mg.fill();
  }
  // Verkehr (graue Punkte) – die Autos melden sich über Jolt/NavMesh, sichtbar als leichte Bewegung
  mg.fillStyle = '#c9cdd2';
  for (const car of world.cars) {
    if (!near(car.x, car.z, 6)) continue;
    const x = TX(car.x), y = TZ(car.z);
    if (x < 4 || x > W - 4 || y < 4 || y > H - 4) continue;
    mg.fillRect(x - 2.2, y - 2.2, 4.4, 4.4);
  }
  // Spielerpfeil
  mg.save();
  mg.translate(W / 2, H / 2);
  mg.rotate(Math.PI - player.yaw);
  mg.fillStyle = 'rgba(17,18,20,0.6)';
  mg.beginPath(); mg.arc(0, 0, 21, 0, Math.PI * 2); mg.fill();
  mg.strokeStyle = 'rgba(255,255,255,0.4)';
  mg.lineWidth = 2;
  mg.stroke();
  mg.fillStyle = '#ffffff';
  mg.beginPath();
  mg.moveTo(0, -15); mg.lineTo(9, 11); mg.lineTo(0, 5); mg.lineTo(-9, 11);
  mg.closePath(); mg.fill();
  mg.restore();
}

// ── Stadtkarte (Taste K) ─────────────────────────────────────────────
const mapCanvas = $('mapCanvas');
const mapg = mapCanvas ? mapCanvas.getContext('2d') : null;
let mapOpen = false;
function openMap() {
  if (mode !== 'playing' || !mapg) return;
  keys.clear();
  mode = 'map';
  mapOpen = true;
  drawFullMap();
  mapEl.classList.remove('hidden');
  audio.click();
}
function closeMap() {
  if (!mapOpen) return;
  mapOpen = false;
  mapEl.classList.add('hidden');
  mode = 'playing';
  keys.clear();
}
function drawFullMap() {
  if (!mapg) return;
  drawCityMap(mapg, mapCanvas.width, mapCanvas.height, world, player, SPAWN);
}

function updateStats() {
  $('credits').textContent = `${Math.round(save.credits).toLocaleString('de-DE')} ¢`;
  $('level').textContent = `Stufe ${levelOf(save.xp)} · +${Math.round((rewardMult() - 1) * 100)} %`;
  $('garageCredits').textContent = `${Math.round(save.credits).toLocaleString('de-DE')} ¢`;
  // Nächstes Ziel: das günstigste Fahrzeug, das noch fehlt
  const goal = $('nextGoal');
  if (goal) {
    const next = VEHICLES.filter((v) => !save.owned.includes(v.id)).sort((a, b) => a.price - b.price)[0];
    if (!next) {
      goal.textContent = 'Alle 45 Fahrzeuge gehören dir.';
      goal.classList.add('ready');
    } else if (save.credits >= next.price) {
      goal.textContent = `Jetzt kaufbar: ${next.name} · Garage mit V`;
      goal.classList.add('ready');
    } else {
      goal.textContent = `Nächstes Fahrzeug: ${next.name} · noch ${Math.round(next.price - save.credits).toLocaleString('de-DE')} ¢`;
      goal.classList.remove('ready');
    }
  }
}
function toast(msg, kind = '', ms = 2400) {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  $('toasts').appendChild(el);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
}
let hudTick = 0;
function updateHud(realDt) {
  if (mode !== 'playing') return;
  // Geschwindigkeit
  const kmh = Math.round(displayKmh(player.speed));
  $('speedNum').textContent = String(kmh);
  const boostBar = $('boostBar');
  boostBar.style.width = `${player.energy.toFixed(0)}%`;
  boostBar.parentElement.classList.toggle('low', player.energy < 25);
  // Viertel & Koordinaten
  const d = world.districtOf(player.x, player.z);
  if (d !== lastDistrict) {
    lastDistrict = d;
    $('district').textContent = d;
  }
  // Adresse: Straße und Hausnummer aus dem Neumarkt-Stadtplan (OpenStreetMap)
  const ad = addressAt(player.x, player.z);
  const adText = formatAddress(ad);
  if (adText !== lastAddress) {
    lastAddress = adText;
    $('address').textContent = adText;
    $('mmStreet').textContent = ad.name;
  }
  const coordsEl = $('coords');
  if (coordsEl) {
    const g = geoAt(player.x, player.z);
    coordsEl.textContent = `${g.lat.toFixed(5)}° N · ${g.lon.toFixed(5)}° O`;
  }
  // Prompt
  const promptEl = $('prompt');
  if (pendingSpot && !mission.active) {
    promptEl.classList.remove('hidden');
    $('promptText').textContent = `${SPOT_LABEL[pendingSpot.type]} starten`;
  } else {
    promptEl.classList.add('hidden');
  }
  // Missionsanzeige (gedrosselt)
  hudTick += realDt;
  if (mission.active && hudTick > 0.08) {
    hudTick = 0;
    updateMissionHud();
  }
  drawMinimap();
}

// ── Oberfläche: Garage, Pause, Hilfe, Einstellungen ──────────────────
const titleEl = $('title'), hudEl = $('hud'), garageEl = $('garage'), pauseEl = $('pause'), helpEl = $('help'), mapEl = $('map');
const controlsEl = $('controls'), touchEditEl = $('touchedit');
// GTAO nur auf Stufe „hoch“; ?gtao=0 schaltet es global aus (z. B. für schwache Grafikkarten)
const gtaoParam = params.get('gtao');
let gtaoWanted = gtaoParam === null ? true : !(gtaoParam === '0' || gtaoParam === 'off' || gtaoParam === 'false');
const ui = createUI({
  audio, radio, player, world, keys, controls, camera, renderer, composer, scene, sun, fill, bloom, grade, gtao, gtaoWanted: () => gtaoWanted, params, SAVE_KEY, DEFAULT_SAVE,
  titleEl, hudEl, garageEl, pauseEl, helpEl, equipVehicle, updateStats, toast,
  getSave: () => save, setSave: (s) => { save = s; }, persist,
  getMode: () => mode, setMode: (m) => { mode = m; },
  clearCooldowns: () => cooldownUntil.clear(),
});
$('mapClose')?.addEventListener('click', () => closeMap());
mapEl?.addEventListener('click', (e) => { if (e.target === mapEl) closeMap(); });

// ── Frame-Time-Profiling (Taste F1): Zeiten, Jolt, NavMesh, Draw-Calls ──
const perfEl = document.createElement('div');
perfEl.id = 'perf';
perfEl.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99;display:none;padding:6px 9px;background:rgba(28,30,32,0.82);color:#e9e4d8;font:11px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre;pointer-events:none;border-left:2px solid #e0a23a';
document.body.appendChild(perfEl);
const perf = { on: params.get('perf') === '1', frames: 0, t: 0, msSum: 0, msMax: 0, work: 0, workSum: 0, last: 0 };
window.addEventListener('keydown', (e) => { if (e.code === 'F1') { perf.on = !perf.on; perfEl.style.display = perf.on ? 'block' : 'none'; e.preventDefault(); } });
function perfNow() { return performance.now(); }
function updatePerf(realDt) {
  if (!perf.on) return;
  perf.frames++; perf.t += realDt;
  if (perf.frames > 1 && perf.last) { const d = perfNow() - perf.last; perf.msSum += d; if (d > perf.msMax) perf.msMax = d; }
  perf.last = perfNow();
  if (perf.t < 0.5) return;
  const avg = perf.msSum / Math.max(1, perf.frames - 1);
  perfEl.textContent = [
    `FPS ${Math.round(perf.frames / perf.t)}  ·  ${avg.toFixed(1)} ms (max ${perf.msMax.toFixed(0)})`,
    `Tick ${(perf.workSum / perf.frames).toFixed(1)} ms  ·  draw ${renderer.info.render.calls}  ·  tris ${(renderer.info.render.triangles / 1000).toFixed(0)}k`,
    `Jolt ${phys.ready ? 'an' : (phys.error ? 'Fehler: ' + phys.error : 'lädt')}  ·  Körper ${phys.stats().bodies}  ·  Häuser ${phys.stats().houses}  ·  Trümmer ${phys.stats().debris}`,
    `NavMesh ${world.nav.ready ? 'an (' + world.nav.stats().tris + ' Dreiecke)' : (world.nav.error || 'lädt')}  ·  Häuser-LOD ${JSON.stringify(world.lodStats())}`,
    `F1 = Messung an/aus`,
  ].join('\n');
  perf.msSum = 0; perf.msMax = 0; perf.frames = 0; perf.t = 0; perf.workSum = 0;
}
// Tick-Zeit messen
const _tickOrig = tick;
function tickMeasure(dt, realDt) { const t0 = perfNow(); _tickOrig(dt, realDt); perf.workSum += perfNow() - t0; }

// ── Schleife ──────────────────────────────────────────────────────────
const timer = new THREE.Timer();
timer.connect(document);
const FIXED = 1 / 120;
let acc = 0;

function tick(dt, realDt) {
  time += realDt;
  frameCount++;
  controls.update(realDt);
  const worldDt = mode === 'playing' ? dt : mode === 'title' ? dt * 0.4 : dt * 0.15;
  world.update(worldDt, time, player.x, player.z, camera);

  if (mode === 'playing') {
    if (hitstopT > 0) {
      hitstopT -= realDt;
    } else {
      acc += dt;
      let steps = 0;
      while (acc >= FIXED && steps < 10) { stepPhysics(FIXED); acc -= FIXED; steps++; }
      if (acc > FIXED * 10) acc = 0;
      updateMissions(dt);
    }
    // Jolt: fester 1/120-Takt, Autos auf Kurs, Trümmer auslesen, Funken/Staub aus Kontakten
    emitContact -= dt;
    phys.step(dt, player.x, player.z);
    syncDebrisMesh();
    updateEffects(dt);
  } else {
    updateParticles(dt); // Partikel ausklingen lassen
    // Lenkung zurück in die Mitte, wenn Menü
    player.speed = Math.hypot(player.vx, player.vz);
  }

  updateModel(dt);

  // Licht & Schatten folgen dem Spieler
  const so = world.sunOffset;
  sun.position.set(player.x + so.x, so.y, player.z + so.z);
  sun.target.position.set(player.x, 0, player.z);
  sun.target.updateMatrixWorld();
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  headLight.position.set(player.x + fx * 0.9, player.y + 1.0, player.z + fz * 0.9);
  headLight.target.position.set(player.x + fx * 24, 0.15, player.z + fz * 24);
  headLight.target.updateMatrixWorld();

  // Markierungen pulsieren
  const pulse = 0.72 + Math.sin(time * 3.2) * 0.2;
  for (const sp of world.missionSpots) {
    sp.mesh.scale.setScalar(0.94 + Math.sin(time * 2.4 + sp.x) * 0.08);
    sp.mesh.children[0].material.opacity = time >= (cooldownUntil.get(sp.id) || 0) ? pulse : 0.14;
  }
  if (beacon.visible) {
    beaconRing.scale.setScalar(1 + Math.sin(time * 4) * 0.08);
    beam.material.opacity = 0.22 + Math.sin(time * 3.5) * 0.08;
  }

  if (mode !== 'garage' && mode !== 'help' && mode !== 'map' && mode !== 'title') updateCamera(dt, realDt);
  else if (mode === 'title') updateCamera(dt, realDt);

  // Audio
  if (mode === 'playing' && audio.ctx) {
    const ph = physicsOf(current);
    const throttle = controls.isDown('gas') ? 1 : 0;
    audio.updateEngine(player.speed / (ph.top || 1), throttle, player.boosting ? 1 : 0, player.grounded);
  } else if (audio.ctx) {
    audio.silenceEngine();
  }

  updateHud(realDt);
  updatePerf(realDt);

  bloom.strength = ui.reduceFx ? 0 : (world.baseBloom ?? 0.1);
  // Grading je Lichtstimmung (Werte kommen aus world-atmo.js): Vibrance, Kontrast, Toning, Vignette, Schärfe
  const gr = world.grade || GRADE_DEFAULT;
  const gu = grade.uniforms;
  gu.uSat.value = gr.sat; gu.uCon.value = gr.con; gu.uVig.value = gr.vig; gu.uGrain.value = gr.grain;
  gu.uSharp.value = gr.sharp; gu.uWarm.value = gr.warm; gu.uLift.value = gr.lift; gu.uGamma.value = gr.gamma;
  renderer.getDrawingBufferSize(gradeSize);
  gu.uTexel.value.set(1 / Math.max(1, gradeSize.x), 1 / Math.max(1, gradeSize.y));
  if (!skipRender) {
    renderNow();
    if (!titleReady) {
      titleReady = true;
      $('titleLoading')?.classList.add('hidden');
    }
  }
}
let skipRender = false;
let titleReady = false;
const gradeSize = new THREE.Vector2(1280, 720);
const GRADE_DEFAULT = { sat: 1.2, con: 1.09, vig: 0.32, grain: 0.014, sharp: 0.24, warm: 0.12, lift: 0, gamma: 1 };
function renderNow() {
  if (ui.qualityLevel === 'low' || ui.reduceFx) renderer.render(scene, camera);
  else composer.render();
}

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(Math.max(timer.getDelta(), 0), 0.05);
  tickMeasure(dt, dt);
});

ui.applyQuality();
updateStats();
ui.syncSettingsUi();
$('mission').classList.add('hidden');

// Test- und Debug-Schnittstelle (wird von Playwright/Prüfskripten benutzt)
window.__game = {
  THREE, renderer, scene, camera, world, player, mission, save: () => save, keys, controls, audio, radio,
  state: () => ({
    mode, x: player.x, z: player.z, y: player.y, yaw: player.yaw, speed: player.speed,
    kmh: displayKmh(player.speed), energy: player.energy, credits: save.credits, xp: save.xp,
    level: levelOf(save.xp), vehicle: current.id, vehicleType: current.type, grounded: player.grounded,
    mission: mission.active ? { kind: mission.active.kind, obj: mission.active.obj, x: mission.active.x, z: mission.active.z } : null,
    picks: world.pickups.filter((p) => p.collected).length, pendingSpot: pendingSpot ? pendingSpot.id : null,
    camMode, atmo: ATMO_MODES[atmoIndex], frame: frameCount, mapOpen, steerMode: controls.steerMode,
    address: formatAddress(addressAt(player.x, player.z)),
    district: world.districtOf(player.x, player.z),
    chunks: world.streamStats(),
  }),
  press: (code) => { keys.add(code); handleKeyPress(code); },
  release: (code) => keys.delete(code),
  step: (n = 60, dt = 1 / 60) => {
    skipRender = true;
    try { for (let i = 0; i < n; i++) tick(dt, dt); } finally { skipRender = false; }
  },
  render: () => { renderNow(); },
  phys, nav: world.nav,
  perf: { toggle: (v) => { perf.on = v === undefined ? !perf.on : !!v; perfEl.style.display = perf.on ? 'block' : 'none'; return perf.on; }, text: () => perfEl.textContent },
  crash: (power = 1) => onCrash(8 + power * 12), debInfo: () => ({ count: debrisCount, stats: phys.stats(), nav: world.nav.stats(), navErr: world.nav.error }),
  start: () => ui.startGame(), equip: equipVehicle, buy: (id) => ui.buyOrSelect(VEHICLE_BY_ID[id]), openMap, closeMap,
  startMissionForTest: (spot) => startMission(spot),
  teleport: (x, z, yaw = player.yaw) => { player.x = x; player.z = z; player.yaw = yaw; player.vx = player.vz = 0; },
  setQuality: (q) => ui.setQuality(q),
  setAtmo: (m) => { atmoIndex = Math.max(0, ATMO_MODES.indexOf(m)); world.setAtmosphere(ATMO_MODES[atmoIndex], atmoRefs); },
  gtao,
  setGtao: (b) => { gtaoWanted = !!b; ui.applyQuality(); return { wanted: gtaoWanted, enabled: gtao.enabled }; },
  quality: () => ui.qualityLevel,
};
