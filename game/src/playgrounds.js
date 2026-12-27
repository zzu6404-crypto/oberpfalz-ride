// Oberpfalz Ride – echte 3D-Spielplätze an OSM-Spielplatzstandorten (leisure=playground).
// Daten: Overpass/OpenStreetMap (ODbL), gespeichert in game/osm/playgrounds.json.
// Ausstattung: Schaukel, Rutschenturm, Klettergerüst, Sandkasten, Wippe, Federtiere, Bänke, Zaun.
// Die drei Wunsch-Spielplätze (Ringstraße, Kapuzinerstraße/Ludwigshain) haben die größte Ausstattung.
import * as THREE from 'three';

export const PG_SITES = [{"name": "Wasserspielplatz", "kind": "small", "x": 268.3, "z": -652.9, "surface": "", "hero": false}, {"name": "Spielplatz", "kind": "small", "x": 310.6, "z": -294.3, "surface": "", "hero": false}, {"name": "Spielplatz", "kind": "small", "x": 107.2, "z": -698.4, "surface": "", "hero": false}, {"name": "Spielplatz Kapuzinerstraße / Ludwigshain", "kind": "kapuziner", "x": 292.6, "z": -242.9, "surface": "", "hero": true}, {"name": "Spielplatz Ringstraße", "kind": "ring", "x": -129.0, "z": -208.4, "surface": "", "hero": true}, {"name": "Spielplatz", "kind": "small", "x": 151.5, "z": -687.6, "surface": "grass", "hero": false}, {"name": "Spielplatz", "kind": "small", "x": -101.2, "z": -871.2, "surface": "", "hero": false}, {"name": "Spielplatz", "kind": "small", "x": -157.0, "z": -524.5, "surface": "sand", "hero": false}];

const MATS = new Map();
function mat(hex, rough = 0.55, metal = 0.1, emissive = 0) {
  const key = hex + '|' + rough + '|' + metal + '|' + emissive;
  let m = MATS.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, emissive: emissive ? hex : 0x000000, emissiveIntensity: emissive, envMapIntensity: 0.5 }); MATS.set(key, m); }
  return m;
}
const geoCache = new Map();
function boxGeo(w, h, d) { const k = 'b' + w + ',' + h + ',' + d; let g = geoCache.get(k); if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); } return g; }
function cylGeo(rt, rb, h, seg = 10) { const k = 'c' + rt + ',' + rb + ',' + h + ',' + seg; let g = geoCache.get(k); if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); geoCache.set(k, g); } return g; }
function sphereGeo(r, seg = 10) { const k = 's' + r + ',' + seg; let g = geoCache.get(k); if (!g) { g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)); geoCache.set(k, g); } return g; }

// Quader an Position (x, y = Unterkante, z), optional um y gedreht
function bx(g, col, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, rough = 0.55, metal = 0.1) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat(col, rough, metal));
  m.position.set(x, y + h / 2, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
// Zylinder: Achse standardmäßig Y, (x, y = Mitte, z)
function cy(g, col, x, y, z, r, len, rx = 0, rz = 0, ry = 0, rough = 0.45, metal = 0.35, seg = 10) {
  const m = new THREE.Mesh(cylGeo(r, r, len, seg), mat(col, rough, metal));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function sp(g, col, x, y, z, r, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(sphereGeo(r), mat(col, 0.4, 0.15));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
}
// Untergrund (Fallschutz): runde Fläche aus Sand oder Gummigranulat
function surface(g, x, z, rx, rz, hex, rot = 0) {
  const geo = new THREE.CircleGeometry(1, 40); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(hex, 0.95, 0));
  m.position.set(x, 0.045, z); m.scale.set(rx, 1, rz); m.rotation.y = rot; m.receiveShadow = true; g.add(m);
}

function swing(g, x, z, ry, frameCol, seats = 2, span = 3.2) {
  const s = new THREE.Group();
  const H = 2.5, half = span / 2;
  for (const sx of [-half, half]) {
    cy(s, frameCol, sx, H / 2, 0.42, 0.07, H * 1.08, 0.34, 0, 0, 0.4, 0.5);
    cy(s, frameCol, sx, H / 2, -0.42, 0.07, H * 1.08, -0.34, 0, 0, 0.4, 0.5);
    cy(s, frameCol, sx, 0.06, 0, 0.07, 1.15, 0, Math.PI / 2, 0, 0.4, 0.5);
  }
  cy(s, frameCol, 0, H + 0.05, 0, 0.06, span + 0.5, 0, 0, Math.PI / 2, 0.4, 0.5);
  const seatCols = [0xff5a3c, 0x2f7de0, 0xffd23e, 0x3fbf7a];
  for (let i = 0; i < seats; i++) {
    const sx = seats === 1 ? 0 : (i - (seats - 1) / 2) * (span / (seats + 0.2)) + (i - (seats - 1) / 2) * 0.05;
    const len = 0.95;
    bx(s, 0x3a3f45, sx - 0.28, 0.5, 0, 0.025, H - 0.95, 0.025, 0, 0, 0, 0.4, 0.7);
    bx(s, 0x3a3f45, sx + 0.28, 0.5, 0, 0.025, H - 0.95, 0.025, 0, 0, 0, 0.4, 0.7);
    bx(s, i % 2 ? 0x2b2f36 : 0xff5a3c, sx, 0.46, 0, 0.62, 0.06, 0.24, 0, 0, 0, 0.6, 0.2);
    bx(s, seatCols[i % seatCols.length], sx, 0.42, -0.14, 0.62, 0.24, 0.05, 0, 0.25, 0, 0.5, 0.2);
  }
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

// Nest-Schaukel (Korbschaukel)
function nestSwing(g, x, z, ry, frameCol, basketCol = 0xffb23e) {
  const s = new THREE.Group(); const H = 2.7, half = 1.45;
  for (const sx of [-half, half]) for (const sz of [-0.7, 0.7]) cy(s, frameCol, sx, H / 2, sz, 0.065, H * 1.07, 0.27 * Math.sign(sz), 0, 0, 0.4, 0.5);
  cy(s, frameCol, 0, H + 0.05, 0, 0.06, half * 2 + 0.5, 0, 0, Math.PI / 2, 0.4, 0.5);
  cy(s, 0x3a3f45, -0.34, 1.62, 0, 0.02, 1.9, 0.16, 0, 0, 0.4, 0.7);
  cy(s, 0x3a3f45, 0.34, 1.62, 0, 0.02, 1.9, -0.16, 0, 0, 0.4, 0.7);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 20), mat(0x2f7de0, 0.4, 0.5));
  ring.position.set(0, 0.72, 0); ring.rotation.x = Math.PI / 2; ring.castShadow = true; s.add(ring);
  bx(s, basketCol, 0, 0.66, 0, 1.02, 0.06, 1.02, 0, 0, 0, 0.7, 0.05);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

// Rutschenturm mit Dach, Leiter und Rutsche
function slideTower(g, x, z, ry, H, roofCol, slideCol) {
  const s = new THREE.Group();
  const P = 1.25, deckY = H;
  for (const sx of [-P, P]) for (const sz of [-P, P]) bx(s, 0x8a5a34, sx, 0, sz, 0.14, H, 0.14, 0, 0, 0, 0.8, 0.05);
  bx(s, 0xb4bcc4, 0, deckY, 0, P * 2 + 0.2, 0.12, P * 2 + 0.2, 0, 0, 0, 0.5, 0.5);
  // Geländer
  for (const [sx, sz, w, d] of [[0, P, P * 2, 0.06], [P, 0, 0.06, P * 2], [-P, 0, 0.06, P * 2]]) for (const yy of [0.55, 1.0]) bx(s, 0x2f7de0, sx, deckY + yy, sz, w, 0.06, d, 0, 0, 0, 0.5, 0.3);
  // Dach (Pyramide)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(P * 1.75, 1.15, 4), mat(roofCol, 0.5, 0.15, 0.05));
  roof.position.set(0, H + 1.9, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true; s.add(roof);
  for (const sx of [-P, P]) for (const sz of [-P, P]) bx(s, 0x8a5a34, sx, H + 0.12, sz, 0.1, 0.85, 0.1, 0, 0, 0, 0.8, 0.05);
  // Leiter an der Rückseite (z = -P)
  const zL = -P - 0.34;
  bx(s, 0x9aa3ab, -0.38, 0, zL, 0.07, H + 0.15, 0.07, 0, 0.18, 0, 0.4, 0.6);
  bx(s, 0x9aa3ab, 0.38, 0, zL, 0.07, H + 0.15, 0.07, 0, 0.18, 0, 0.4, 0.6);
  for (let i = 1; i <= 6; i++) bx(s, 0x9aa3ab, 0, (H * i) / 7, zL + 0.3 * (1 - i / 7), 0.76, 0.05, 0.06, 0, 0, 0, 0.4, 0.6);
  // Rutsche nach vorn (+z): schräge Platte mit Seitenwangen
  const len = H * 1.9 + 1.2, ang = Math.atan2(H - 0.25, len * 0.82);
  for (const sx of [-0.32, 0.32]) bx(s, slideCol, sx, H / 2 - 0.12 + 0.02, P + len * 0.4, 0.07, 0.22, len * 0.84, 0, -ang, 0, 0.35, 0.2);
  bx(s, slideCol, 0, H / 2 - 0.05 - 0.11, P + len * 0.4, 0.64, 0.07, len * 0.84, 0, -ang, 0, 0.32, 0.15);
  bx(s, 0x8a5a34, 0, 0, P + len * 0.8, 0.6, 0.35, 0.14, 0, 0, 0, 0.8, 0.05);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

// Klettergerüst: Seilpyramide
function climbingPyramid(g, x, z, ry, h = 2.4, col = 0xffb23e) {
  const s = new THREE.Group(); const r = 1.7;
  const corners = [[-r, -r], [r, -r], [r, r], [-r, r]];
  for (const [cx, cz] of corners) {
    const dx = -cx, dz = -cz, dy = h, L = Math.hypot(dx, dy, dz);
    const m = cy(s, col, cx / 2, h / 2, cz / 2, 0.045, L, 0, 0, 0, 0.4, 0.5, 8);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
  }
  sp(s, 0x2f7de0, 0, h + 0.06, 0, 0.16);
  // Seilnetz: Rauten aus dünnen Stäben auf 2 Seiten
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4.5, rr = r * (1 - t);
    for (const [ax, az, w, d] of [[0, rr, rr * 2, 0.035], [0, -rr, rr * 2, 0.035], [rr, 0, 0.035, rr * 2], [-rr, 0, 0.035, rr * 2]]) bx(s, 0xe8e2d2, ax, h * t, az, w, 0.035, d, 0, 0, 0, 0.8, 0.05);
  }
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

function sandbox(g, x, z, w, d, ry = 0) {
  const s = new THREE.Group();
  bx(s, 0xe6c98a, 0, 0.045, 0, w, 0.05, d, 0, 0, 0, 1, 0);
  bx(s, 0x9a6a3c, 0, 0.05, d / 2, w + 0.3, 0.26, 0.16, 0, 0, 0, 0.85, 0.02);
  bx(s, 0x9a6a3c, 0, 0.05, -d / 2, w + 0.3, 0.26, 0.16, 0, 0, 0, 0.85, 0.02);
  bx(s, 0x9a6a3c, w / 2, 0.05, 0, 0.16, 0.26, d + 0.3, 0, 0, 0, 0.85, 0.02);
  bx(s, 0x9a6a3c, -w / 2, 0.05, 0, 0.16, 0.26, d + 0.3, 0, 0, 0, 0.85, 0.02);
  // Förmchen/Eimer
  cy(s, 0x2f7de0, w * 0.2, 0.16, d * 0.1, 0.11, 0.2, 0, 0, 0, 0.5, 0.05);
  cy(s, 0xff5a3c, -w * 0.22, 0.14, -d * 0.12, 0.09, 0.16, 0, 0, 0, 0.5, 0.05);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

function seesaw(g, x, z, ry, col = 0xff5a3c) {
  const s = new THREE.Group();
  bx(s, 0x3a3f45, 0, 0, 0, 0.3, 0.42, 0.5, 0, 0, 0, 0.5, 0.4);
  cy(s, 0x2f7de0, 0, 0.52, 0, 0.06, 0.5, 0, Math.PI / 2, 0, 0.4, 0.5);
  bx(s, col, -0.9, 0.6, 0, 1.1, 0.09, 0.28, 0, 0, 0.32, 0.4, 0.2);
  bx(s, 0xf2c14e, 0.9, 0.0, 0, 1.1, 0.09, 0.28, 0, 0, 0.32, 0.4, 0.2);
  cy(s, 0x2b2f36, -1.25, 0.95, 0, 0.03, 0.34, 0, 0, 0, 0.4, 0.6);
  cy(s, 0x2b2f36, 1.25, 0.42, 0, 0.03, 0.34, 0, 0, 0, 0.4, 0.6);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

function springRider(g, x, z, ry, col = 0xff5a3c) {
  const s = new THREE.Group();
  cy(s, 0x9aa3ab, 0, 0.22, 0, 0.07, 0.44, 0, 0, 0, 0.4, 0.7);
  bx(s, col, 0, 0.42, 0, 0.9, 0.26, 0.3, 0, 0, 0, 0.45, 0.15);
  sp(s, col, 0.55, 0.66, 0, 0.2, 1.1, 1, 1);
  bx(s, 0x2b2f36, 0.44, 0.8, 0.1, 0.05, 0.26, 0.05, 0, 0, 0, 0.4, 0.6);
  bx(s, 0x2b2f36, 0.44, 0.8, -0.1, 0.05, 0.26, 0.05, 0, 0, 0, 0.4, 0.6);
  bx(s, 0x2b2f36, 0.44, 1.04, 0, 0.05, 0.05, 0.3, 0, 0, 0, 0.4, 0.6);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}

function bench(g, x, z, ry, col = 0xa06b3c) {
  const s = new THREE.Group();
  bx(s, col, 0, 0.42, 0, 1.7, 0.08, 0.5, 0, 0, 0, 0.8, 0.05);
  bx(s, col, 0, 0.46, -0.24, 1.7, 0.46, 0.07, 0, 0, 0, 0.8, 0.05);
  bx(s, 0x2f3338, -0.7, 0, 0, 0.08, 0.42, 0.46, 0, 0, 0, 0.5, 0.4);
  bx(s, 0x2f3338, 0.7, 0, 0, 0.08, 0.42, 0.46, 0, 0, 0, 0.5, 0.4);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}
function bin(g, x, z, ry = 0, col = 0x35513f) {
  const s = new THREE.Group();
  bx(s, col, 0, 0, 0, 0.42, 0.82, 0.42, 0, 0, 0, 0.6, 0.25);
  bx(s, 0x22262b, 0, 0.82, 0, 0.46, 0.06, 0.46, 0, 0, 0, 0.6, 0.3);
  s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s;
}
// Zaun um ein Rechteck (Öffnung an der Vorderseite)
function fence(g, w, d, col = 0x3f7f5a, gap = 1.6) {
  const h = 0.95, posts = [];
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 6) { posts.push([x, -d / 2]); }
  for (let z = -d / 2; z <= d / 2 + 0.01; z += d / 5) { posts.push([-w / 2, z]); posts.push([w / 2, z]); }
  const half = (w - gap) / 2;
  for (let x = -w / 2; x <= -gap / 2 + 0.01; x += half / 3) posts.push([x, d / 2]);
  for (let x = gap / 2; x <= w / 2 + 0.01; x += half / 3) posts.push([x, d / 2]);
  for (const [px, pz] of posts) cy(g, col, px, h / 2, pz, 0.045, h, 0, 0, 0, 0.5, 0.3, 8);
  for (const yy of [0.35, 0.72]) {
    bx(g, col, 0, yy, -d / 2, w, 0.05, 0.04, 0, 0, 0, 0.5, 0.3);
    bx(g, col, -w / 2, yy, 0, 0.04, 0.05, d, 0, 0, 0, 0.5, 0.3);
    bx(g, col, w / 2, yy, 0, 0.04, 0.05, d, 0, 0, 0, 0.5, 0.3);
    bx(g, col, -w / 2 + (w - gap) / 4, yy, d / 2, (w - gap) / 2, 0.05, 0.04, 0, 0, 0, 0.5, 0.3);
    bx(g, col, w / 2 - (w - gap) / 4, yy, d / 2, (w - gap) / 2, 0.05, 0.04, 0, 0, 0, 0.5, 0.3);
  }
}

function buildSite(site) {
  const g = new THREE.Group();
  g.name = 'spielplatz:' + site.name;
  g.position.set(site.x, 0, site.z);
  if (site.kind === 'kapuziner') {
    // Großer Spielplatz Ludwigshain/Kapuzinerstraße: Sandfläche + viele Geräte
    surface(g, 0, 0, 13.5, 10, 0xe4cf9a, 0.04);
    slideTower(g, -5.5, -1.5, 0.5, 2.2, 0xd93b2f, 0xf2b632);
    swing(g, 4.6, -2.8, 0.08, 0xd93b2f, 2, 3.4);
    nestSwing(g, 0.2, 3.6, 0.12, 0x2f7de0, 0xffb23e);
    climbingPyramid(g, -6.2, 4.2, 0.3, 2.3, 0xffb23e);
    sandbox(g, 3.4, 4.6, 3.2, 2.6, 0.08);
    seesaw(g, -1.2, -5.4, 0.2, 0xff5a3c);
    springRider(g, 7.4, 2.4, -1.2, 0xff5a3c);
    springRider(g, 8.6, 0.8, -1.6, 0x3fbf7a);
    springRider(g, -9.2, 0.6, 1.4, 0x2f7de0);
    bench(g, 0.6, 5.9, Math.PI, 0xa06b3c); bench(g, 5.8, -5.6, 0.1, 0xa06b3c);
    bin(g, 2.0, 6.2, 0.3);
    fence(g, 28, 21, 0x2f8f5a, 3.0);
  } else if (site.kind === 'ring') {
    // Spielplatz Ringstraße: Gummigranulat, Rutschenturm, Schaukel, Kletterbogen
    surface(g, 0, 0, 11, 8.2, 0xc8553a, 0.02);
    slideTower(g, -4.4, -1.2, 0.4, 1.9, 0x2f7de0, 0xffd23e);
    swing(g, 3.6, -2.6, 0.1, 0x3fbf7a, 2, 3.0);
    climbingPyramid(g, -5.4, 3.6, 0.35, 1.8, 0xffb23e);
    sandbox(g, 2.4, 3.4, 2.8, 2.2, 0.06);
    seesaw(g, -0.4, 5.6, 0.1, 0x2f7de0);
    springRider(g, 6.2, 1.6, -1.3, 0xffd23e);
    springRider(g, 7.0, 0.2, -1.6, 0xff5a3c);
    bench(g, 0.2, -5.6, 0, 0xa06b3c); bench(g, 6.6, 4.4, -0.6, 0xa06b3c);
    bin(g, 1.6, -5.7, 0.2);
    fence(g, 23, 17, 0xe8e2d2, 2.8);
  } else {
    surface(g, 0, 0, 6.6, 5.2, 0xe4cf9a, 0.03);
    swing(g, -2.2, -1.6, 0.08, 0x2f7de0, 1, 2.4);
    slideTower(g, 2.0, -0.9, -0.5, 1.6, 0xffb23e, 0x2f7de0);
    sandbox(g, 0.6, 2.4, 2.2, 1.8, 0.05);
    springRider(g, -3.6, 2.0, 1.1, 0xff5a3c);
    bench(g, 4.6, 2.8, -1.2, 0xa06b3c);
    bin(g, 5.2, -0.4, 0.2);
    fence(g, 14.5, 11.5, 0x3f7f5a, 2.4);
  }
  return g;
}

export function createPlaygrounds(scene) {
  const root = new THREE.Group(); root.name = 'spielplaetze';
  for (const s of PG_SITES) root.add(buildSite(s));
  scene.add(root);
  return root;
}
