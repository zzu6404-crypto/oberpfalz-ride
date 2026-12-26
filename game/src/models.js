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
const matHead = () => M('head', () => new THREE.MeshStandardMaterial({ color: 0xf6f1e2, emissive: 0xfff4d6, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2 }));
const matTail = () => M('tail', () => new THREE.MeshStandardMaterial({ color: 0xa81e1e, emissive: 0x8a1212, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.2 }));
const matAmber = () => M('amber', () => new THREE.MeshStandardMaterial({ color: 0xd98a1e, emissive: 0x8a4a08, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.2 }));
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

// Rad als Gruppe: Reifen, Felge, Speichen, Bremsscheibe
function makeWheel(r, w, spokes = 5, disc = true) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 24), matTire());
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.68, w * 1.01, 18), matDarkMetal());
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, w * 1.12, 10), matMetal());
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  for (let i = 0; i < spokes; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, r * 0.92, r * 0.11), matMetal());
    sp.rotation.x = (i / spokes) * Math.PI * 2;
    g.add(sp);
  }
  if (disc) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w * 1.18, 18), matDisc());
    d.rotation.z = Math.PI / 2;
    g.add(d);
  }
  return g;
}

// ── Fahrer ──────────────────────────────────────────────────────────────
function addRider(lean, accentMat, opts) {
  const { pose, grips } = opts;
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
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const h = [hip[0] + sx * 0.11, hip[1], hip[2]];
    rider.add(limb(h, knees[i], 0.088, matPants()));
    rider.add(limb(knees[i], feet[i], 0.07, matPants()));
    rider.add(box(0.11, 0.115, 0.27, matBoot(), feet[i][0], feet[i][1] - 0.02, feet[i][2] + 0.05));
  }
  rider.add(limb([hip[0], hip[1] + 0.05, hip[2]], shoulder, 0.175, matJacket(), 12));
  for (const sx of [-1, 1]) {
    const sh = box(0.11, 0.03, 0.2, accentMat, sx * 0.15, shoulder[1] + 0.13, shoulder[2]);
    rider.add(sh);
  }
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const sh = [shoulder[0] + sx * 0.19, shoulder[1] - 0.03, shoulder[2]];
    rider.add(limb(sh, elbows[i], 0.063, matJacket()));
    rider.add(limb(elbows[i], grips[i], 0.053, matJacket()));
    rider.add(ball(0.06, matGlove(), grips[i][0], grips[i][1], grips[i][2]));
  }
  rider.add(limb([head[0], head[1] - 0.12, head[2] - 0.04], [head[0], head[1] - 0.19, head[2] - 0.05], 0.06, matJacket()));
  rider.add(ball(0.158, matHelmet(), head[0], head[1], head[2]));
  rider.add(box(0.2, 0.09, 0.16, matHelmet(), head[0], head[1] - 0.1, head[2] + 0.09));
  rider.add(ball(0.13, matVisor(), head[0], head[1] + 0.015, head[2] + 0.045, 0.88, 0.5, 0.78));
  const stripe = box(0.05, 0.012, 0.27, accentMat, 0, head[1] + 0.155, head[2] - 0.02);
  stripe.castShadow = false;
  rider.add(stripe);
  lean.add(rider);
  return rider;
}

// ── E-Roller ────────────────────────────────────────────────────────────
function buildScooter(v, lean, extras) {
  const body = new THREE.MeshPhysicalMaterial({ color: v.color, roughness: 0.34, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  const accent = new THREE.MeshStandardMaterial({ color: v.accent, roughness: 0.42, metalness: 0.45, envMapIntensity: 0.9 });
  extras.materials.push(body, accent);

  lean.add(box(0.21, 0.07, 0.92, matDarkMetal(), 0, 0.17, 0.02));
  lean.add(box(0.19, 0.012, 0.66, matRubber(), 0, 0.212, 0.03));
  lean.add(box(0.014, 0.035, 0.6, accent, 0.108, 0.175, 0.02));
  lean.add(box(0.014, 0.035, 0.6, accent, -0.108, 0.175, 0.02));
  lean.add(box(0.16, 0.05, 0.72, matBlack(), 0, 0.115, 0.02));

  const rear = makeWheel(0.13, 0.085, 5, true);
  rear.position.set(0, 0.13, -0.5);
  lean.add(rear);
  const rearFender = box(0.13, 0.04, 0.34, body, 0, 0.265, -0.51);
  rearFender.rotation.x = -0.18;
  lean.add(rearFender);
  const tail = box(0.075, 0.032, 0.03, matTail(), 0, 0.292, -0.672);
  tail.castShadow = false;
  lean.add(tail);
  lean.add(box(0.1, 0.05, 0.15, matBlack(), 0, 0.24, -0.655));
  lean.add(limb([0.07, 0.18, -0.38], [0.07, 0.3, -0.55], 0.016, matMetal()));
  lean.add(limb([-0.07, 0.18, -0.38], [-0.07, 0.3, -0.55], 0.016, matMetal()));

  lean.add(limb([0, 0.17, 0.5], [0, 0.72, 0.445], 0.034, body));
  lean.add(limb([0, 0.72, 0.445], [0, 1.07, 0.4], 0.03, matMetal()));
  lean.add(limb([0, 0.19, 0.512], [0, 0.6, 0.468], 0.02, matDarkMetal()));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.5, 12), matDarkMetal());
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.08, 0.4);
  bar.castShadow = true;
  lean.add(bar);
  lean.add(limb([-0.25, 1.08, 0.4], [-0.16, 1.08, 0.4], 0.026, matRubber()));
  lean.add(limb([0.16, 1.08, 0.4], [0.25, 1.08, 0.4], 0.026, matRubber()));
  lean.add(limb([-0.24, 1.075, 0.42], [-0.15, 1.07, 0.44], 0.008, matMetal()));
  lean.add(limb([0.24, 1.075, 0.42], [0.15, 1.07, 0.44], 0.008, matMetal()));
  lean.add(box(0.13, 0.028, 0.09, matBlack(), 0, 1.095, 0.41));
  lean.add(box(0.1, 0.004, 0.06, matGlass(), 0, 1.112, 0.412));
  lean.add(box(0.1, 0.085, 0.05, matBlack(), 0, 0.95, 0.418));
  const hl = box(0.075, 0.06, 0.045, matHead(), 0, 0.95, 0.444);
  hl.castShadow = false;
  lean.add(hl);
  const steerG = new THREE.Group();
  steerG.position.set(0, 0.13, 0.54);
  const front = makeWheel(0.13, 0.085, 5, true);
  steerG.add(front);
  const fender = box(0.115, 0.04, 0.31, body, 0, 0.15, 0.0);
  steerG.add(fender);
  for (const sx of [-1, 1]) steerG.add(limb([sx * 0.055, 0.02, 0], [sx * 0.055, 0.42, -0.12], 0.016, matDarkMetal()));
  lean.add(steerG);

  addRider(lean, accent, { pose: 'stand', grips: [[-0.23, 1.08, 0.4], [0.23, 1.08, 0.4]], accent: v.accent });
  return { wheels: [rear, front], frontSteer: steerG, steerFactor: 0.38, riderY: 0.9 };
}

// ── Motorrad ────────────────────────────────────────────────────────────
function buildMoto(v, lean, extras) {
  const style = v.style;
  const body = new THREE.MeshPhysicalMaterial({ color: v.color, roughness: 0.24, metalness: 0.4, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 1.3 });
  const accent = new THREE.MeshStandardMaterial({ color: v.accent, roughness: 0.4, metalness: 0.45, envMapIntensity: 0.9 });
  extras.materials.push(body, accent);

  const cruiser = style === 'cruiser';
  const touring = style === 'touring';
  const sport = style === 'sport';
  const electric = style === 'electric';
  const R = 0.33;
  const rearZ = cruiser ? -0.82 : touring ? -0.74 : -0.72;
  const frontZ = cruiser ? 0.98 : touring ? 0.82 : 0.8;

  const rear = makeWheel(R, cruiser ? 0.2 : 0.17, 5, true);
  rear.position.set(0, R, rearZ);
  lean.add(rear);
  const plate = box(0.2, 0.13, 0.02, matPlate(), 0, 0.62, rearZ - 0.42);
  plate.rotation.x = 0.25;
  lean.add(plate);
  const tail = box(0.15, 0.045, 0.035, matTail(), 0, 0.9, rearZ - 0.24);
  tail.castShadow = false;
  lean.add(tail);
  for (const sx of [-1, 1]) lean.add(box(0.045, 0.03, 0.03, matAmber(), sx * 0.16, 0.86, rearZ - 0.2));

  for (const sx of [-1, 1]) lean.add(limb([sx * 0.105, 0.52, -0.12], [sx * 0.105, R, rearZ], 0.036, matMetal()));
  lean.add(limb([0, 0.52, -0.05], [0, 0.86, -0.42], 0.042, matChrome()));
  lean.add(limb([0.115, 0.46, -0.2], [0.115, R + 0.03, rearZ + 0.02], 0.014, matDarkMetal()));

  if (electric) {
    lean.add(box(0.36, 0.44, 0.58, matDarkMetal(), 0, 0.55, 0.02));
    for (let i = 0; i < 4; i++) lean.add(box(0.38, 0.025, 0.5, matMetal(), 0, 0.42 + i * 0.085, 0.02));
    for (const sx of [-1, 1]) lean.add(box(0.014, 0.3, 0.44, accent, sx * 0.192, 0.56, 0.02));
  } else {
    lean.add(box(0.42, 0.36, 0.5, matDarkMetal(), 0, 0.53, 0.04));
    for (let i = 0; i < 4; i++) lean.add(box(0.48, 0.03, 0.58, matMetal(), 0, 0.42 + i * 0.07, 0.06));
    if (cruiser || touring) lean.add(ball(0.2, matMetal(), 0, 0.68, 0.12, 1.05, 0.8, 1.15));
    lean.add(limb([0.12, 0.42, 0.3], [0.2, 0.34, -0.2], 0.032, matMetal()));
  }

  lean.add(limb([0, 0.95, frontZ - 0.24], [0, 0.6, -0.1], 0.045, matMetal()));
  lean.add(limb([0, 0.93, frontZ - 0.24], [0, 1.0, 0.2], 0.05, matMetal()));

  if (!electric) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.72, 14), cruiser || touring ? matChrome() : matMetal());
    ex.rotation.x = Math.PI / 2 - 0.14;
    ex.position.set(0.2, 0.46, -0.46);
    ex.castShadow = true;
    lean.add(ex);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 12), matBlack());
    tip.rotation.x = Math.PI / 2 - 0.14;
    tip.position.set(0.2, 0.51, -0.8);
    lean.add(tip);
    if (sport || !cruiser) {
      const ex2 = ex.clone();
      ex2.position.x = -0.2;
      lean.add(ex2);
    }
  }

  if (electric) lean.add(ball(0.2, body, 0, 0.96, 0.16, 1.08, 0.72, 1.7));
  else if (cruiser) lean.add(ball(0.2, body, 0, 0.92, 0.22, 1.35, 0.82, 1.85));
  else lean.add(ball(0.2, body, 0, 0.97, 0.18, 1.12, 0.78, 1.7));
  for (const sx of [-1, 1]) {
    const s = box(0.012, 0.055, 0.44, accent, sx * 0.207, 0.99, 0.18);
    s.castShadow = false;
    lean.add(s);
  }
  lean.add(box(0.07, 0.02, 0.07, matMetal(), 0, 1.1, 0.3));
  lean.add(box(0.34, 0.1, 0.6, matSeat(), 0, 0.88, -0.28));
  lean.add(box(0.3, 0.075, 0.3, matSeat(), 0, 0.95, -0.72));
  const tailBody = box(0.26, 0.13, 0.42, body, 0, 0.92, -0.62);
  tailBody.rotation.x = 0.1;
  lean.add(tailBody);
  for (const sx of [-1, 1]) lean.add(limb([sx * 0.21, 0.8, -0.54], [sx * 0.3, 0.72, -0.56], 0.018, matMetal()));

  const steerG = new THREE.Group();
  steerG.position.set(0, R, frontZ);
  const front = makeWheel(R, 0.15, 5, true);
  steerG.add(front);
  const fender = box(0.17, 0.055, 0.64, body, 0, R + 0.035, 0.01);
  steerG.add(fender);
  const rake = sport ? -0.26 : cruiser ? -0.42 : -0.24;
  for (const sx of [-1, 1]) {
    steerG.add(limb([sx * 0.098, 0.0, 0], [sx * 0.098, 0.72, rake], 0.032, matChrome()));
    steerG.add(limb([sx * 0.098, 0.16, -0.04], [sx * 0.098, 0.5, rake * 0.8], 0.038, matDarkMetal()));
  }
  steerG.add(limb([-0.115, R * 0.9, 0.02], [-0.115, R * 0.45, 0.1], 0.03, matAmber()));

  let grips;
  if (sport) {
    const fairing = ball(0.2, body, 0, 0.86, 0.72, 1.55, 1.7, 2.2);
    lean.add(fairing);
    const scr = box(0.36, 0.32, 0.03, matGlass(), 0, 1.16, 0.74);
    scr.rotation.x = -0.85;
    lean.add(scr);
    for (const sx of [-1, 1]) {
      const hl = box(0.075, 0.045, 0.03, matHead(), sx * 0.075, 0.9, 0.95);
      hl.castShadow = false;
      lean.add(hl);
      lean.add(box(0.12, 0.02, 0.16, body, sx * 0.27, 0.82, 0.78));
      lean.add(limb([sx * 0.24, 1.0, 0.66], [sx * 0.33, 1.1, 0.6], 0.012, matBlack()));
      lean.add(ball(0.05, matBlack(), sx * 0.34, 1.12, 0.6, 1.3, 0.8, 0.5));
      lean.add(limb([sx * 0.19, 0.98, 0.7], [sx * 0.26, 0.99, 0.6], 0.022, matBlack()));
    }
    grips = [[-0.26, 0.99, 0.58], [0.26, 0.99, 0.58]];
  } else if (cruiser) {
    lean.add(limb([-0.42, 1.1, frontZ - 0.46], [0.42, 1.1, frontZ - 0.46], 0.02, matChrome()));
    lean.add(limb([-0.46, 1.1, frontZ - 0.46], [-0.34, 1.1, frontZ - 0.46], 0.03, matRubber()));
    lean.add(limb([0.34, 1.1, frontZ - 0.46], [0.46, 1.1, frontZ - 0.46], 0.03, matRubber()));
    lean.add(ball(0.13, matChrome(), 0, 0.94, frontZ + 0.02, 1.15, 1.0, 0.65));
    const hl = ball(0.11, matHead(), 0, 0.94, frontZ + 0.09, 1.05, 0.9, 0.3);
    hl.castShadow = false;
    lean.add(hl);
    for (const sx of [-1, 1]) {
      lean.add(limb([sx * 0.3, 1.08, frontZ - 0.46], [sx * 0.4, 1.22, frontZ - 0.52], 0.012, matChrome()));
      lean.add(ball(0.05, matChrome(), sx * 0.41, 1.24, frontZ - 0.52, 1.3, 0.8, 0.5));
    }
    grips = [[-0.42, 1.1, frontZ - 0.46], [0.42, 1.1, frontZ - 0.46]];
  } else {
    const barY = 1.08;
    const barZ = frontZ - 0.3;
    lean.add(limb([-0.33, barY, barZ], [0.33, barY, barZ], 0.02, matBlack()));
    lean.add(limb([-0.36, barY, barZ], [-0.25, barY, barZ], 0.03, matRubber()));
    lean.add(limb([0.25, barY, barZ], [0.36, barY, barZ], 0.03, matRubber()));
    lean.add(limb([0, 0.97, frontZ - 0.28], [0, barY, barZ], 0.035, matMetal()));
    lean.add(ball(0.11, matBlack(), 0, 0.95, frontZ - 0.02, 1.1, 0.95, 0.75));
    const hl = ball(0.085, matHead(), 0, 0.95, frontZ + 0.04, 1.0, 0.85, 0.35);
    hl.castShadow = false;
    lean.add(hl);
    for (const sx of [-1, 1]) {
      lean.add(limb([sx * 0.28, barY + 0.02, barZ], [sx * 0.36, barY + 0.16, barZ - 0.04], 0.011, matBlack()));
      lean.add(ball(0.055, matBlack(), sx * 0.37, barY + 0.19, barZ - 0.04, 1.35, 0.85, 0.45));
    }
    for (const sx of [-1, 1]) lean.add(box(0.05, 0.03, 0.03, matAmber(), sx * 0.14, 0.9, frontZ + 0.02));
    if (touring) {
      const scr = box(0.62, 0.5, 0.03, matGlass(), 0, 1.36, frontZ - 0.26);
      scr.rotation.x = -0.32;
      lean.add(scr);
      for (const sx of [-1, 1]) {
        lean.add(box(0.24, 0.36, 0.52, body, sx * 0.38, 0.76, -0.74));
      }
    }
    grips = [[-0.36, barY, barZ], [0.36, barY, barZ]];
  }

  addRider(lean, accent, { pose: cruiser ? 'cruiser' : 'seat', grips, accent: v.accent });
  return { wheels: [rear, front], frontSteer: steerG, steerFactor: 0.34, riderY: 1.0 };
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
