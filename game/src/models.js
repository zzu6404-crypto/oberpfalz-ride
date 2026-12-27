// OBERPFALZ RIDE – prozedurale 3D-Modelle: E-Roller, Motorräder (5 Baustile), Fahrer.
// Realistische Materialien: Klarlack, Gummi, Stahl, Chrom, Glas. Keine Leuchteffekte am Fahrzeug.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

const SHARED = {};
function M(key, make) {
  if (!SHARED[key]) SHARED[key] = make();
  return SHARED[key];
}
const matBlack = () => M('black', () => new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.55, metalness: 0.35 }));
const matRubber = () => M('rubber', () => new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.95, metalness: 0.0 }));
const matTire = () => M('tire', () => new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.94, metalness: 0.0 }));
const matMetal = () => M('metal', () => new THREE.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.3, metalness: 1.0 }));
const matDarkMetal = () => M('darkmetal', () => new THREE.MeshStandardMaterial({ color: 0x2e3239, roughness: 0.42, metalness: 0.9 }));
const matChrome = () => M('chrome', () => new THREE.MeshStandardMaterial({ color: 0xe2e6ec, roughness: 0.1, metalness: 1.0 }));
const matDisc = () => M('disc', () => new THREE.MeshStandardMaterial({ color: 0xa9adb3, roughness: 0.36, metalness: 1.0 }));
const matSeat = () => M('seat', () => new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.86, metalness: 0.0 }));
const matGlass = () => M('glass', () => new THREE.MeshStandardMaterial({ color: 0x1b2836, roughness: 0.06, metalness: 0.7, transparent: true, opacity: 0.62 }));
const matVisor = () => M('visor', () => new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: 0.05, metalness: 0.85, envMapIntensity: 1.6 }));
const matHead = () => M('head', () => new THREE.MeshStandardMaterial({ color: 0xf6f1e2, emissive: 0xfff4d6, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.2 }));
const matBeam = () => M('beam', () => new THREE.MeshBasicMaterial({ color: 0xfff1c9, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
const matPool = () => M('pool', () => new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0xffe2a8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
// Scheinwerferkegel: apex am Scheinwerfer, öffnet nach vorn (+Z), leicht nach unten geneigt.
function addHeadlight(parent, x, y, z, len = 8.5, rad = 1.2) {
  const geo = new THREE.ConeGeometry(rad, len, 18, 1, true);
  geo.translate(0, -len / 2, 0);
  const cone = new THREE.Mesh(geo, matBeam());
  cone.position.set(x, y, z + 0.15);
  cone.rotation.x = -Math.PI / 2 + 0.085;
  cone.renderOrder = 4; cone.frustumCulled = false;
  parent.add(cone);
  return cone;
}
// Lichtfleck auf der Fahrbahn vor dem Fahrzeug
function addLightPool(parent, z, r = 2.4) {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, matPool());
  m.position.set(0, 0.048, z); m.scale.set(r * 1.1, 1, r * 2.0); m.renderOrder = 2;
  parent.add(m);
  return m;
}
const matTail = () => M('tail', () => new THREE.MeshStandardMaterial({ color: 0xc41f1f, emissive: 0xd01414, emissiveIntensity: 0.7, roughness: 0.22, metalness: 0.2 }));
const matAmber = () => M('amber', () => new THREE.MeshStandardMaterial({ color: 0xe8961e, emissive: 0xc06a08, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.2 }));
const matPlate = () => M('plate', () => new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.5, metalness: 0.3 }));
const matJacket = () => M('jacket', () => new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.55, metalness: 0.05 }));
const matPants = () => M('pants', () => new THREE.MeshStandardMaterial({ color: 0x232b3a, roughness: 0.85, metalness: 0.0 }));
const matHelmet = () => M('helmet', () => new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.16, metalness: 0.35, envMapIntensity: 1.2 }));
const matBoot = () => M('boot', () => new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.7, metalness: 0.08 }));
const matGlove = () => M('glove', () => new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.75, metalness: 0.05 }));

function limb(a, b, r, material, radial = 10) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const geo = new THREE.CapsuleGeometry(r, Math.max(0.001, len - r * 2), 4, radial);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  mesh.castShadow = true;
  return mesh;
}
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
function ball(r, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

// Rad als Gruppe: Reifen mit Schultern, Felgenring, Speichen, Nabe, Bremsscheibe
function makeWheel(r, w, spokes = 5, disc = true) {
  const g = new THREE.Group();
  const tireMat = matTire();
  // Reifenkörper + abgerundete Schultern (Torus)
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w * 0.8, 28), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  for (const sx of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.TorusGeometry(r - w * 0.17, w * 0.17, 8, 26), tireMat);
    sh.rotation.y = Math.PI / 2;
    sh.position.x = sx * w * 0.4;
    sh.castShadow = true;
    g.add(sh);
  }
  // Felgenbett (dunkel) + Felgenhorn (hell) auf beiden Seiten
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.76, 20), matDarkMetal());
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  for (const sx of [-1, 1]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.64, r * 0.055, 7, 24), matMetal());
    lip.rotation.y = Math.PI / 2;
    lip.position.x = sx * w * 0.45;
    g.add(lip);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.21, r * 0.21, w * 1.08, 12), matMetal());
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  // Speichen (schmal, beidseitig sichtbar)
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, r * 0.64, r * 0.1), matMetal());
    sp.position.set(0, Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.33);
    sp.rotation.x = a;
    sp.castShadow = false;
    g.add(sp);
  }
  if (disc) {
    // Bremsscheibe + Bremszange (dunkler Akzent)
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 1.12, 20), matDisc());
    d.rotation.z = Math.PI / 2;
    g.add(d);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(w * 1.2, r * 0.26, r * 0.2), matAmber());
    cal.position.set(0, r * 0.3, r * 0.28);
    cal.rotation.x = 0.7;
    g.add(cal);
  }
  return g;
}

// ── Fahrer ──────────────────────────────────────────────────────────────
function addRider(lean, accentMat, opts) {
  const { pose, grips, accent } = opts;
  const rider = new THREE.Group();
  let hip, shoulder, head, knees, feet, elbows;
  if (pose === 'stand') {
    hip = [0, 0.92, -0.06];
    shoulder = [0, 1.47, 0.09];
    head = [0, 1.67, 0.13];
    knees = [[-0.095, 0.6, 0.16], [0.095, 0.58, -0.1]];
    feet = [[-0.085, 0.27, 0.18], [0.085, 0.26, -0.16]];
    elbows = [[-0.23, 1.3, 0.26], [0.23, 1.3, 0.26]];
  } else if (pose === 'cruiser') {
    hip = [0, 0.92, -0.28];
    shoulder = [0, 1.4, 0.0];
    head = [0, 1.6, 0.05];
    knees = [[-0.23, 0.66, 0.16], [0.23, 0.66, 0.16]];
    feet = [[-0.23, 0.35, 0.12], [0.23, 0.35, 0.12]];
    elbows = [[-0.32, 1.18, 0.18], [0.32, 1.18, 0.18]];
  } else {
    hip = [0, 0.92, -0.24];
    shoulder = [0, 1.38, 0.06];
    head = [0, 1.58, 0.12];
    knees = [[-0.21, 0.68, 0.14], [0.21, 0.68, 0.14]];
    feet = [[-0.21, 0.34, 0.0], [0.21, 0.34, 0.0]];
    elbows = [[-0.3, 1.14, 0.26], [0.3, 1.14, 0.26]];
  }
  // Beine + Stiefel
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const h = [hip[0] + sx * 0.11, hip[1], hip[2]];
    rider.add(limb(h, knees[i], 0.088, matPants()));
    rider.add(limb(knees[i], feet[i], 0.07, matPants()));
    rider.add(box(0.11, 0.115, 0.27, matBoot(), feet[i][0], feet[i][1] - 0.02, feet[i][2] + 0.05));
  }
  // Rumpf (Jacke)
  rider.add(limb([hip[0], hip[1] + 0.05, hip[2]], shoulder, 0.175, matJacket(), 12));
  // Schulterspiegel + Rückenstreifen (Akzentfarbe, matt)
  for (const sx of [-1, 1]) {
    const sh = box(0.11, 0.03, 0.2, accentMat, sx * 0.15, shoulder[1] + 0.13, shoulder[2]);
    rider.add(sh);
  }
  // Arme + Handschuhe
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const sh = [shoulder[0] + sx * 0.19, shoulder[1] - 0.03, shoulder[2]];
    rider.add(limb(sh, elbows[i], 0.063, matJacket()));
    rider.add(limb(elbows[i], grips[i], 0.053, matJacket()));
    rider.add(ball(0.06, matGlove(), grips[i][0], grips[i][1], grips[i][2]));
  }
  // Hals, Helm, Visier, Kinnbügel
  rider.add(limb([head[0], head[1] - 0.12, head[2] - 0.04], [head[0], head[1] - 0.19, head[2] - 0.05], 0.06, matJacket()));
  rider.add(ball(0.158, matHelmet(), head[0], head[1], head[2]));
  rider.add(box(0.2, 0.09, 0.16, matHelmet(), head[0], head[1] - 0.1, head[2] + 0.09)); // Kinnbügel
  rider.add(ball(0.13, matVisor(), head[0], head[1] + 0.015, head[2] + 0.045, 0.88, 0.5, 0.78));
  const stripe = box(0.05, 0.012, 0.27, accentMat, 0, head[1] + 0.155, head[2] - 0.02);
  stripe.castShadow = false;
  rider.add(stripe);
  void accent;
  lean.add(rider);
  return rider;
}

// ── E-Roller ────────────────────────────────────────────────────────────
function buildScooter(v, lean, extras) {
  const body = new THREE.MeshPhysicalMaterial({ color: v.color, roughness: 0.34, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  const accent = new THREE.MeshStandardMaterial({ color: v.accent, roughness: 0.42, metalness: 0.45, envMapIntensity: 0.9 });
  const tailMat = matTail().clone(), headMat = matHead().clone();
  extras.materials.push(body, accent, tailMat, headMat);

  // Trittbrett mit Grip-Tape
  lean.add(box(0.21, 0.07, 0.92, matDarkMetal(), 0, 0.17, 0.02));
  lean.add(box(0.19, 0.012, 0.66, matRubber(), 0, 0.212, 0.03));
  // Seitenstreifen (Lack)
  lean.add(box(0.014, 0.035, 0.6, accent, 0.108, 0.175, 0.02));
  lean.add(box(0.014, 0.035, 0.6, accent, -0.108, 0.175, 0.02));
  // Akkugehäuse unter dem Trittbrett
  lean.add(box(0.16, 0.05, 0.72, matBlack(), 0, 0.115, 0.02));

  // Heckrad + Schutzblech + Rücklicht + Kennzeichen
  const rear = makeWheel(0.13, 0.085, 5, true);
  rear.position.set(0, 0.13, -0.5);
  lean.add(rear);
  const rearFender = box(0.13, 0.04, 0.34, body, 0, 0.265, -0.51);
  rearFender.rotation.x = -0.18;
  lean.add(rearFender);
  const tail = box(0.075, 0.032, 0.03, tailMat, 0, 0.292, -0.672);
  tail.castShadow = false;
  lean.add(tail);
  lean.add(box(0.1, 0.05, 0.15, matBlack(), 0, 0.24, -0.655));
  const plate = box(0.001, 0.001, 0.001, matPlate(), 0, -10, 0);
  plate.visible = false;
  lean.add(plate);
  // Hintere Federung
  lean.add(limb([0.07, 0.18, -0.38], [0.07, 0.3, -0.55], 0.016, matMetal()));
  lean.add(limb([-0.07, 0.18, -0.38], [-0.07, 0.3, -0.55], 0.016, matMetal()));

  // Lenksäule (Aluminium, gebogen): unterer Teil fest, oberer Teil + Lenker drehen um das Faltgelenk
  lean.add(limb([0, 0.17, 0.5], [0, 0.72, 0.445], 0.034, body));
  lean.add(limb([0, 0.19, 0.512], [0, 0.6, 0.468], 0.02, matDarkMetal())); // Bremszug
  const barPivot = new THREE.Group();
  barPivot.position.set(0, 0.72, 0.445);
  const bars = new THREE.Group();
  bars.position.set(0, -0.72, -0.445);
  barPivot.add(bars); lean.add(barPivot);
  bars.add(limb([0, 0.72, 0.445], [0, 1.07, 0.4], 0.03, matMetal()));
  // Lenker + Griffe + Bremshebel + Display
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.5, 12), matDarkMetal());
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.08, 0.4);
  bar.castShadow = true;
  bars.add(bar);
  bars.add(limb([-0.25, 1.08, 0.4], [-0.16, 1.08, 0.4], 0.026, matRubber()));
  bars.add(limb([0.16, 1.08, 0.4], [0.25, 1.08, 0.4], 0.026, matRubber()));
  bars.add(limb([-0.24, 1.075, 0.42], [-0.15, 1.07, 0.44], 0.008, matMetal()));
  bars.add(limb([0.24, 1.075, 0.42], [0.15, 1.07, 0.44], 0.008, matMetal()));
  bars.add(box(0.13, 0.028, 0.09, matBlack(), 0, 1.095, 0.41));
  bars.add(box(0.1, 0.004, 0.06, matGlass(), 0, 1.112, 0.412));
  // Scheinwerfer + Lichtkegel
  bars.add(box(0.1, 0.085, 0.05, matBlack(), 0, 0.95, 0.418));
  const hl = box(0.075, 0.06, 0.045, headMat, 0, 0.95, 0.444);
  hl.castShadow = false;
  bars.add(hl);
  addHeadlight(bars, 0, 0.95, 0.48, 7, 1.05);
  addLightPool(lean, 3.2, 1.9);
  // Vorderrad in Lenkgruppe
  const steerG = new THREE.Group();
  steerG.position.set(0, 0.13, 0.54);
  const front = makeWheel(0.13, 0.085, 5, true);
  steerG.add(front);
  const fender = box(0.115, 0.04, 0.31, body, 0, 0.15, 0.0);
  steerG.add(fender);
  // Federung vorn
  for (const sx of [-1, 1]) steerG.add(limb([sx * 0.055, 0.02, 0], [sx * 0.055, 0.42, -0.12], 0.016, matDarkMetal()));
  lean.add(steerG);

  // Faltgelenk an der Lenksäule, Lenkkopflager
  lean.add(box(0.085, 0.09, 0.085, matDarkMetal(), 0, 0.37, 0.493));
  lean.add(limb([-0.04, 0.37, 0.493], [0.04, 0.37, 0.493], 0.028, matMetal()));
  lean.add(box(0.06, 0.04, 0.06, matBlack(), 0, 0.41, 0.47));
  // Seitenreflektoren (Bernstein) am Heck und vorn
  for (const sx of [-1, 1]) {
    const r1 = box(0.012, 0.03, 0.07, matAmber(), sx * 0.108, 0.19, -0.32);
    r1.castShadow = false; lean.add(r1);
    const r2 = box(0.012, 0.025, 0.05, matAmber(), sx * 0.07, 0.2, 0.52);
    r2.castShadow = false; lean.add(r2);
  }
  // Kennzeichenhalter mit kleinem Schild + Rückstrahler
  lean.add(box(0.12, 0.03, 0.04, matBlack(), 0, 0.205, -0.7));
  const sp = box(0.15, 0.1, 0.015, matPlate(), 0, 0.14, -0.725);
  sp.rotation.x = 0.22; lean.add(sp);
  lean.add(box(0.09, 0.024, 0.012, tailMat, 0, 0.255, -0.713));
  // Seitenständer
  lean.add(limb([-0.09, 0.15, -0.12], [-0.19, 0.015, -0.2], 0.011, matDarkMetal()));
  // Bremsleitung vorn + Kabelbaum
  lean.add(limb([0.05, 0.3, 0.49], [0.07, 0.7, 0.445], 0.009, matBlack()));
  lean.add(limb([-0.05, 0.3, 0.49], [-0.06, 0.62, 0.45], 0.008, matBlack()));
  // Schutzblech hinten: Verlängerung mit Spritzschutz
  const mud = box(0.15, 0.035, 0.2, matBlack(), 0, 0.3, -0.66);
  mud.rotation.x = -0.5; lean.add(mud);
  // Griffenden (Lenkergewichte)
  for (const sx of [-1, 1]) lean.add(ball(0.024, matMetal(), sx * 0.275, 1.08, 0.4));

  addRider(lean, accent, { pose: 'stand', grips: [[-0.23, 1.08, 0.4], [0.23, 1.08, 0.4]], accent: v.accent });
  return { wheels: [rear, front], frontSteer: steerG, barSteer: barPivot, steerFactor: 0.38, brakeMat: tailMat, headMat, riderY: 0.9 };
}

// ── Motorrad ────────────────────────────────────────────────────────────
function buildMoto(v, lean, extras) {
  const style = v.style;
  const body = new THREE.MeshPhysicalMaterial({ color: v.color, roughness: 0.24, metalness: 0.4, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 1.3 });
  const accent = new THREE.MeshStandardMaterial({ color: v.accent, roughness: 0.4, metalness: 0.45, envMapIntensity: 0.9 });
  const tailMat = matTail().clone(), headMat = matHead().clone();
  extras.materials.push(body, accent, tailMat, headMat);

  const cruiser = style === 'cruiser';
  const touring = style === 'touring';
  const sport = style === 'sport';
  const electric = style === 'electric';
  const R = 0.33;
  const rearZ = cruiser ? -0.82 : touring ? -0.74 : -0.72;
  const frontZ = cruiser ? 0.98 : touring ? 0.82 : 0.8;

  // Rahmen/Federungs-Masse (chassis) – federt ein, die Räder bleiben am Boden
  const chassis = new THREE.Group(); lean.add(chassis);
  // Hinterrad (bleibt am Boden, dreht um die Radachse)
  const rear = makeWheel(R, cruiser ? 0.2 : 0.17, 5, true);
  rear.position.set(0, R, rearZ);
  lean.add(rear);
  // Kennzeichen + Rücklicht + Blinker hinten
  const plate = box(0.2, 0.13, 0.02, matPlate(), 0, 0.62, rearZ - 0.42);
  plate.rotation.x = 0.25;
  chassis.add(plate);
  const tail = box(0.15, 0.045, 0.035, tailMat, 0, 0.9, rearZ - 0.24);
  tail.castShadow = false;
  chassis.add(tail);
  for (const sx of [-1, 1]) chassis.add(box(0.045, 0.03, 0.03, matAmber(), sx * 0.16, 0.86, rearZ - 0.2));

  // Schwinge + Federbein
  for (const sx of [-1, 1]) chassis.add(limb([sx * 0.105, 0.52, -0.12], [sx * 0.105, R, rearZ], 0.036, matMetal()));
  chassis.add(limb([0, 0.52, -0.05], [0, 0.86, -0.42], 0.042, matChrome()));
  // Kette
  chassis.add(limb([0.115, 0.46, -0.2], [0.115, R + 0.03, rearZ + 0.02], 0.014, matDarkMetal()));

  // Motor / Batterie
  if (electric) {
    chassis.add(box(0.36, 0.44, 0.58, matDarkMetal(), 0, 0.55, 0.02));
    for (let i = 0; i < 4; i++) chassis.add(box(0.38, 0.025, 0.5, matMetal(), 0, 0.42 + i * 0.085, 0.02));
    for (const sx of [-1, 1]) chassis.add(box(0.014, 0.3, 0.44, accent, sx * 0.192, 0.56, 0.02));
  } else {
    chassis.add(box(0.42, 0.36, 0.5, matDarkMetal(), 0, 0.53, 0.04));
    for (let i = 0; i < 4; i++) chassis.add(box(0.48, 0.03, 0.58, matMetal(), 0, 0.42 + i * 0.07, 0.06));
    if (cruiser || touring) chassis.add(ball(0.2, matMetal(), 0, 0.68, 0.12, 1.05, 0.8, 1.15));
    // Krümmer
    chassis.add(limb([0.12, 0.42, 0.3], [0.2, 0.34, -0.2], 0.032, matMetal()));
  }

  // Rahmen
  chassis.add(limb([0, 0.95, frontZ - 0.24], [0, 0.6, -0.1], 0.045, matMetal()));
  chassis.add(limb([0, 0.93, frontZ - 0.24], [0, 1.0, 0.2], 0.05, matMetal()));

  // Auspuff
  if (!electric) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.72, 14), cruiser || touring ? matChrome() : matMetal());
    ex.rotation.x = Math.PI / 2 - 0.14;
    ex.position.set(0.2, 0.46, -0.46);
    ex.castShadow = true;
    chassis.add(ex);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 12), matBlack());
    tip.rotation.x = Math.PI / 2 - 0.14;
    tip.position.set(0.2, 0.51, -0.8);
    chassis.add(tip);
    if (sport || !cruiser) {
      const ex2 = ex.clone();
      ex2.position.x = -0.2;
      chassis.add(ex2);
    }
  }

  // Tank / Verkleidung
  if (electric) chassis.add(ball(0.2, body, 0, 0.96, 0.16, 1.08, 0.72, 1.7));
  else if (cruiser) chassis.add(ball(0.2, body, 0, 0.92, 0.22, 1.35, 0.82, 1.85));
  else chassis.add(ball(0.2, body, 0, 0.97, 0.18, 1.12, 0.78, 1.7));
  // Tankstreifen (Lack, kein Leuchten)
  for (const sx of [-1, 1]) {
    const s = box(0.012, 0.055, 0.44, accent, sx * 0.207, 0.99, 0.18);
    s.castShadow = false;
    chassis.add(s);
  }
  // Tankdeckel
  chassis.add(box(0.07, 0.02, 0.07, matMetal(), 0, 1.1, 0.3));
  // Sitzbank + Heck
  chassis.add(box(0.34, 0.1, 0.6, matSeat(), 0, 0.88, -0.28));
  chassis.add(box(0.3, 0.075, 0.3, matSeat(), 0, 0.95, -0.72));
  const tailBody = box(0.26, 0.13, 0.42, body, 0, 0.92, -0.62);
  tailBody.rotation.x = 0.1;
  chassis.add(tailBody);
  // Soziusrasten
  for (const sx of [-1, 1]) chassis.add(limb([sx * 0.21, 0.8, -0.54], [sx * 0.3, 0.72, -0.56], 0.018, matMetal()));

  // ── Vorderbau: EIN Lenkdrehpunkt am Lenkkopf (Steuerkopflager) ──
  // Gabel, Vorderrad, Schutzblech, Gabelbrücken, Lenker, Armaturen, Scheinwerfer, Blinker, Spiegel
  // und Scheibe hängen in `frontSteer` und drehen gemeinsam um die Lenkachse. Das Vorderrad ist
  // ein eigenes Kind (`front`) und dreht sich um seine Radachse (X).
  const rake = sport ? -0.26 : cruiser ? -0.42 : -0.24;
  const neckY = 1.06, neckZ = frontZ + rake;
  const steerRoot = new THREE.Group();
  steerRoot.position.set(0, neckY, neckZ);
  lean.add(steerRoot);
  const bars = new THREE.Group();                 // lokale Koordinaten = Lenkkopf-lokal (Ursprung = Drehpunkt)
  steerRoot.add(bars);
  const axleL = new THREE.Vector3(0, R - neckY, frontZ - neckZ);   // Vorderachse in Lenkkopf-Koordinaten
  const dirF = new THREE.Vector3(0, -neckY, -rake).normalize();    // Gabelrichtung (Rad → Lenkkopf)
  // Vorderrad + Schutzblech + Radachse
  const front = makeWheel(R, 0.15, 5, true);
  front.position.copy(axleL);
  steerRoot.add(front);
  const fender = box(0.17, 0.055, 0.66, body, 0, axleL.y + R + 0.035, axleL.z + 0.01);
  steerRoot.add(fender);
  // Gabel: Standrohre (Chrom) vom Rad bis zum Lenkkopf, Tauchrohre (dunkel) unten, Achsklemmung
  for (const sx of [-1, 1]) {
    steerRoot.add(limb([sx * 0.098, axleL.y, axleL.z], [sx * 0.098, 0.0, 0.0], 0.03, matChrome()));
    const s0 = axleL.clone().addScaledVector(dirF, 0.14); s0.x = sx * 0.098;
    const s1 = axleL.clone().addScaledVector(dirF, 0.46); s1.x = sx * 0.098;
    steerRoot.add(limb([s0.x, s0.y, s0.z], [s1.x, s1.y, s1.z], 0.042, matDarkMetal()));
    steerRoot.add(ball(0.05, matBlack(), sx * 0.098, axleL.y, axleL.z, 1, 1.25, 1));
  }
  // Gabelbrücken + Lenkkopfmutter
  bars.add(box(0.27, 0.045, 0.1, matDarkMetal(), 0, 0.02, 0));
  bars.add(box(0.25, 0.04, 0.09, matDarkMetal(), 0, -0.16, 0));
  bars.add(box(0.1, 0.05, 0.1, matMetal(), 0, 0.075, 0));
  // Bremszange vorn + Bremsschlauch
  steerRoot.add(limb([-0.118, axleL.y + R * 0.78, axleL.z + 0.05], [-0.118, axleL.y + R * 0.4, axleL.z + 0.11], 0.032, matAmber()));
  bars.add(limb([-0.11, 0.0, 0.03], [-0.12, axleL.y + R * 0.55, axleL.z + 0.12], 0.008, matBlack()));

  // Lenker / Frontpartie je Stil – alle Koordinaten sind Lenkkopf-lokal
  let grips;
  if (sport) {
    // Verkleidung + Scheibe bleiben am Rahmen; Scheinwerfer sitzen in der Frontmaske
    chassis.add(ball(0.2, body, 0, 0.86, 0.72, 1.55, 1.7, 2.2));
    const scr = box(0.36, 0.32, 0.03, matGlass(), 0, 1.16, 0.74);
    scr.rotation.x = -0.85;
    chassis.add(scr);
    for (const sx of [-1, 1]) {
      const hl = box(0.075, 0.045, 0.03, headMat, sx * 0.075, 0.9, 0.95);
      hl.castShadow = false;
      chassis.add(hl);
      chassis.add(box(0.12, 0.02, 0.16, body, sx * 0.27, 0.82, 0.78));
      // Stummel-Lenker + Spiegel (drehen mit)
      bars.add(limb([sx * 0.24, -0.06, 0.1], [sx * 0.33, 0.04, 0.04], 0.012, matBlack()));
      bars.add(ball(0.05, matBlack(), sx * 0.34, 0.06, 0.04, 1.3, 0.8, 0.5));
      bars.add(limb([sx * 0.19, -0.08, 0.14], [sx * 0.26, -0.07, 0.04], 0.022, matBlack()));
    }
    addHeadlight(chassis, 0, 0.92, 0.99, 9, 1.1);
    grips = [[-0.26, 0.99, 0.58], [0.26, 0.99, 0.58]];
  } else if (cruiser) {
    bars.add(limb([-0.42, 0.04, -0.04], [0.42, 0.04, -0.04], 0.02, matChrome()));
    bars.add(limb([-0.46, 0.04, -0.04], [-0.34, 0.04, -0.04], 0.03, matRubber()));
    bars.add(limb([0.34, 0.04, -0.04], [0.46, 0.04, -0.04], 0.03, matRubber()));
    bars.add(ball(0.13, matChrome(), 0, -0.12, 0.44, 1.15, 1.0, 0.65));
    const hl = ball(0.11, headMat, 0, -0.12, 0.51, 1.05, 0.9, 0.3);
    hl.castShadow = false;
    bars.add(hl);
    for (const sx of [-1, 1]) {
      bars.add(limb([sx * 0.3, 0.02, -0.04], [sx * 0.4, 0.16, -0.1], 0.012, matChrome()));
      bars.add(ball(0.05, matChrome(), sx * 0.41, 0.18, -0.1, 1.3, 0.8, 0.5));
      bars.add(box(0.05, 0.03, 0.03, matAmber(), sx * 0.2, -0.18, 0.42));
    }
    addHeadlight(bars, 0, -0.12, 0.58, 8, 1.25);
    grips = [[-0.42, 1.1, frontZ - 0.46], [0.42, 1.1, frontZ - 0.46]];
  } else {
    const barY = 0.02, barZ = -0.06;
    bars.add(limb([-0.33, barY, barZ], [0.33, barY, barZ], 0.02, matBlack()));
    bars.add(limb([-0.36, barY, barZ], [-0.25, barY, barZ], 0.03, matRubber()));
    bars.add(limb([0.25, barY, barZ], [0.36, barY, barZ], 0.03, matRubber()));
    bars.add(limb([0, -0.09, -0.04], [0, barY, barZ], 0.035, matMetal()));
    bars.add(ball(0.11, matBlack(), 0, -0.11, 0.22, 1.1, 0.95, 0.75));
    const hl = ball(0.085, headMat, 0, -0.11, 0.28, 1.0, 0.85, 0.35);
    hl.castShadow = false;
    bars.add(hl);
    // Spiegel
    for (const sx of [-1, 1]) {
      bars.add(limb([sx * 0.28, barY + 0.02, barZ], [sx * 0.36, barY + 0.16, barZ - 0.04], 0.011, matBlack()));
      bars.add(ball(0.055, matBlack(), sx * 0.37, barY + 0.19, barZ - 0.04, 1.35, 0.85, 0.45));
      bars.add(box(0.05, 0.03, 0.03, matAmber(), sx * 0.14, -0.16, 0.26));
    }
    addHeadlight(bars, 0, -0.11, 0.36, 8.5, 1.15);
    if (touring) {
      const scr = box(0.62, 0.5, 0.03, matGlass(), 0, 0.3, -0.02);
      scr.rotation.x = -0.32;
      bars.add(scr);
      for (const sx of [-1, 1]) chassis.add(box(0.24, 0.36, 0.52, body, sx * 0.38, 0.76, -0.74));
    }
    grips = [[-0.36, 1.08, frontZ - 0.3], [0.36, 1.08, frontZ - 0.3]];
  }
  // Griffgewichte an den Lenkerenden (lokal)
  const gw = sport ? [0.3, -0.07, 0.04] : cruiser ? [0.475, 0.04, -0.04] : [0.38, 0.02, -0.06];
  bars.add(ball(0.026, matMetal(), -gw[0], gw[1], gw[2]));
  bars.add(ball(0.026, matMetal(), gw[0], gw[1], gw[2]));

  // Lichtfleck auf der Fahrbahn (bleibt am Rahmen)
  addLightPool(lean, frontZ + 3.4, 2.3);
  // ── Zusatzdetails für alle Baustile (Rahmen-Teil = chassis) ──
  // Fußrasten + Rahmendreieck
  for (const sx of [-1, 1]) {
    chassis.add(limb([sx * 0.17, 0.44, 0.06], [sx * 0.3, 0.43, 0.04], 0.02, matDarkMetal()));
    chassis.add(limb([sx * 0.12, 0.86, 0.28], [sx * 0.15, 0.52, 0.06], 0.024, matDarkMetal()));
  }
  // Kühler mit Lamellen (außer Cruiser / Elektro)
  if (!electric && !cruiser) {
    chassis.add(box(0.38, 0.3, 0.07, matDarkMetal(), 0, 0.63, frontZ - 0.3));
    for (let i = 0; i < 5; i++) chassis.add(box(0.34, 0.02, 0.075, matMetal(), 0, 0.53 + i * 0.05, frontZ - 0.3));
  }
  // Heck: Innenfender, kurzes Schutzblech, Kettenblatt, Kettenschutz
  const hug = box(0.21, 0.045, 0.46, matBlack(), 0, R + 0.27, rearZ + 0.14);
  hug.rotation.x = 0.55; chassis.add(hug);
  const rfend = box(0.19, 0.05, 0.4, body, 0, 0.89, rearZ - 0.02);
  rfend.rotation.x = 0.32; chassis.add(rfend);
  chassis.add(limb([0.115, 0.36, rearZ], [0.115, 0.52, rearZ + 0.14], 0.018, matDarkMetal()));
  if (!electric) {
    const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.018, 16), matMetal());
    sprocket.rotation.z = Math.PI / 2; sprocket.position.set(0.112, R, rearZ); sprocket.castShadow = true; chassis.add(sprocket);
    chassis.add(limb([0.125, 0.52, -0.2], [0.125, R + 0.09, rearZ], 0.012, matDarkMetal()));
    const cguard = box(0.03, 0.07, 0.56, matBlack(), 0.15, 0.5, (rearZ - 0.2) / 2);
    cguard.rotation.x = -0.2; chassis.add(cguard);
  }
  // Cockpit / Instrument (dreht mit dem Lenker, außer Sport-Verkleidung)
  if (!sport) {
    const dashY = cruiser ? 0.07 : 0.055, dashZ = cruiser ? -0.08 : -0.09;
    bars.add(ball(0.06, matBlack(), 0, dashY, dashZ, 1.35, 0.7, 0.65));
    const scr = box(0.075, 0.008, 0.05, matGlass(), 0, dashY + 0.042, dashZ + 0.012);
    scr.rotation.x = -0.35; scr.castShadow = false; bars.add(scr);
  }
  // Soziusgriff hinten
  chassis.add(limb([-0.2, 0.86, -0.86], [0.2, 0.86, -0.86], 0.018, matMetal()));
  for (const sx of [-1, 1]) chassis.add(limb([sx * 0.19, 0.86, -0.86], [sx * 0.14, 0.88, -0.74], 0.018, matMetal()));

  // Fahrer sitzt auf dem Rahmen (federt mit), Hände an den Griffen
  const rider = addRider(lean, accent, { pose: cruiser ? 'cruiser' : 'seat', grips, accent: v.accent });
  chassis.add(rider);
  // Rückgabe: frontSteer = Lenkdrehpunkt am Lenkkopf, wheels = [Hinterrad, Vorderrad], chassis = Federungs-Masse
  return { wheels: [rear, front], frontSteer: steerRoot, steerFactor: 0.34, brakeMat: tailMat, headMat, riderY: 1.0, chassis };
}

// ── öffentliche Fabrik ──────────────────────────────────────────────────
export function buildVehicle(v) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const lean = new THREE.Group();
  group.add(lean);
  const extras = { materials: [] };
  const parts = v.type === 'scooter' ? buildScooter(v, lean, extras) : buildMoto(v, lean, extras);
  return { group, lean, ...parts, materials: extras.materials };
}

export function disposeVehicle(model) {
  if (!model) return;
  model.group.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  for (const m of model.materials || []) m.dispose();
}

// Scheinwerferstärke an die Tageszeit anpassen (0 = aus, 1 = Nacht).
export function setHeadlightLevel(level) {
  const l = Math.max(0, Math.min(1, level));
  // Tagsüber fast unsichtbar, abends klar, nachts kräftig
  matBeam().opacity = Math.max(0, l - 0.15) * 0.075;
  matPool().opacity = Math.max(0, l - 0.15) * 0.42;
  const on = l > 0.2; matBeam().visible = on; matPool().visible = on;
}

let _radial = null;
export function radialTexture() {
  if (_radial) return _radial;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  _radial = new THREE.CanvasTexture(c);
  return _radial;
}
