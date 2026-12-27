// Oberpfalz Ride – echte 3D-Spielplätze auf den OSM-Spielplatzflächen (leisure=playground, ODbL 1.0).
// Daten: game/src/playgrounds-data.js (tools/build-playgrounds.mjs). Layout: playground-layout.js.
//   · Jedes Gerät steht im echten Grundriss und wird vor dem Bau gegen Fahrbahn und Häuser geprüft
//     (ok/okFence aus world.js) – was kollidiert, wird nicht gebaut.
//   · Die drei Fokus-Spielplätze Ringstraße, Residenzplatz und Kapuzinerstraße/Ludwigshain sind
//     nach den Angaben der Stadt Neumarkt ausgestattet (Rutschenhaus mit Rampe, Rollstuhl-Karussell,
//     Sechsfach-Schaukel, drei Trampoline, Science-Fiction-Gondeln, Spielhügel, Grotte …).
//   · Auf normalen Wiesen steht kein Gerät: gebaut wird nur in echten OSM-Spielplatzflächen.
//   · Am Ende wird jede Fläche pro Material zusammengelegt (wenige Draw-Calls statt hunderter Meshes).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PG_SITES } from './playgrounds-data.js';
import { layoutPlayground } from './playground-layout.js';

export { PG_SITES };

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

// Quader: (x, y = Unterkante, z), optional um y gedreht
function bx(g, col, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, rough = 0.55, metal = 0.1) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat(col, rough, metal));
  m.position.set(x, y + h / 2, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
// Quader um die Mitte (x, y, z = Mitte) – für schräge Rampen und Rutschen
function mbox(g, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, rough = 0.55, metal = 0.1) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat(col, rough, metal));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
// Zylinder: Achse Y, (x, y = Mitte, z)
function cy(g, col, x, y, z, r, len, rx = 0, rz = 0, ry = 0, rough = 0.45, metal = 0.35, seg = 10) {
  const m = new THREE.Mesh(cylGeo(r, r, len, seg), mat(col, rough, metal));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function sp(g, col, x, y, z, r, sx = 1, sy = 1, sz = 1, rough = 0.4, metal = 0.15) {
  const m = new THREE.Mesh(sphereGeo(r), mat(col, rough, metal));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
}
// Stab/Zylinder zwischen zwei Punkten
function rod(g, col, a, b, r, rough = 0.45, metal = 0.4, seg = 8) {
  const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va), len = dir.length() || 0.001;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat(col, rough, metal));
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; g.add(m); return m;
}
// Ring (Torus) liegend (rx = π/2) oder stehend
function torus(g, col, R, tube, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, rough = 0.4, metal = 0.35, seg = 22) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 8, seg), mat(col, rough, metal));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m;
}
function disc(g, col, x, y, z, r, rough = 0.85, metal = 0.03, seg = 24) {
  const geo = new THREE.CircleGeometry(r, seg); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(col, rough, metal));
  m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
}
// Fallschutzfläche exakt als OSM-Polygon
function surfacePoly(g, poly, hex) {
  const shape = new THREE.Shape();
  poly.forEach((p, i) => { if (i === 0) shape.moveTo(p[0], -p[1]); else shape.lineTo(p[0], -p[1]); });
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(hex, 0.95, 0));
  m.position.y = 0.045; m.receiveShadow = true; m.castShadow = false; g.add(m);
}
function group(g, x, z, ry) { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s; }

// ── Geräte ────────────────────────────────────────────────────────────
// Schaukel (1-, 2- oder 6-fach) mit A-Stützen
function swing(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const H = 2.5, span = o.span ?? 3.2, seats = o.seats ?? 2, col = o.frame ?? 0x2f7de0, half = span / 2;
  for (const sx of [-half, half]) {
    rod(s, col, [sx, 0.02, 0.8], [sx, H, 0.02], 0.065, 0.4, 0.5);
    rod(s, col, [sx, 0.02, -0.8], [sx, H, -0.02], 0.065, 0.4, 0.5);
    rod(s, col, [sx, 0.07, -0.72], [sx, 0.07, 0.72], 0.055, 0.4, 0.5);
  }
  rod(s, col, [-half - 0.28, H + 0.04, 0], [half + 0.28, H + 0.04, 0], 0.07, 0.4, 0.5, 10);
  const seatCols = [0xff5a3c, 0x2f7de0, 0xffd23e, 0x3fbf7a];
  for (let i = 0; i < seats; i++) {
    const sx = seats === 1 ? 0 : (i - (seats - 1) / 2) * (span / (seats + 0.15));
    const sc = seats >= 5 ? (i % 2 ? 0x2f7de0 : 0xff5a3c) : seatCols[i % seatCols.length];
    for (const dx of [-0.26, 0.26]) rod(s, 0x3a3f45, [sx + dx, H, 0], [sx + dx, 0.53, 0], 0.013, 0.4, 0.7);
    bx(s, 0x24272c, sx, 0.47, 0, 0.62, 0.055, 0.25, 0, 0, 0, 0.7, 0.2);
    bx(s, sc, sx, 0.44, -0.14, 0.62, 0.25, 0.05, 0, 0.28, 0, 0.5, 0.2);
  }
}
// Vogelnest- / Hängesitzschaukel
function nestSwing(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const H = 2.75, half = 1.45, col = o.frame ?? 0x2f7de0, basket = o.basket ?? 0xffb23e;
  for (const sx of [-half, half]) for (const sz of [-0.82, 0.82]) rod(s, col, [sx, 0.02, sz], [sx, H, 0], 0.065, 0.4, 0.5);
  rod(s, col, [-half - 0.25, H + 0.04, 0], [half + 0.25, H + 0.04, 0], 0.065, 0.4, 0.5, 10);
  rod(s, 0x3a3f45, [-0.36, H, 0], [-0.36, 0.8, 0], 0.016, 0.4, 0.7);
  rod(s, 0x3a3f45, [0.36, H, 0], [0.36, 0.8, 0], 0.016, 0.4, 0.7);
  torus(s, col, 0.58, 0.06, 0, 0.78, 0, Math.PI / 2, 0, 0, 0.4, 0.5);
  disc(s, basket, 0, 0.68, 0, 0.54, 0.75, 0.05, 20);
  torus(s, basket, 0.5, 0.055, 0, 0.72, 0, Math.PI / 2, 0, 0, 0.6, 0.1, 18);
}
// Rutschenhaus mit Dach, Leiter, Rutsche; optional Rampe (Barrierefreiheit) und Kletterwand
function slideTower(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const H = o.h ?? 2.0, P = 1.2, roofCol = o.roof ?? 0xd93b2f, slideCol = o.slide ?? 0xf2b632;
  for (const sx of [-P, P]) for (const sz of [-P, P]) bx(s, 0x8a5a34, sx, 0, sz, 0.14, H, 0.14, 0, 0, 0, 0.8, 0.05);
  bx(s, 0xb4bcc4, 0, H, 0, P * 2 + 0.25, 0.12, P * 2 + 0.25, 0, 0, 0, 0.5, 0.5);
  // Geländer (Rutsche +z, Leiter -z, Rampe -x, Kletterwand +x bleiben offen)
  for (const yy of [0.55, 1.0]) {
    bx(s, 0x2f7de0, -P * 0.5, H + yy, -P, P, 0.06, 0.06, 0, 0, 0, 0.5, 0.3);
    bx(s, 0x2f7de0, P * 0.5, H + yy, -P, P, 0.06, 0.06, 0, 0, 0, 0.5, 0.3);
    bx(s, 0x2f7de0, -P, H + yy, -P * 0.5, 0.06, 0.06, P * 0.6, 0, 0, 0, 0.5, 0.3);
    bx(s, 0x2f7de0, P, H + yy, -P * 0.5, 0.06, 0.06, P * 0.6, 0, 0, 0, 0.5, 0.3);
    bx(s, 0x2f7de0, 0, H + yy, P, P * 2 + 0.1, 0.06, 0.06, 0, 0, 0, 0.5, 0.3);
  }
  // Dach (Pyramide) auf vier Pfosten
  const roof = new THREE.Mesh(new THREE.ConeGeometry(P * 1.75, 1.15, 4), mat(roofCol, 0.5, 0.15, 0.05));
  roof.position.set(0, H + 1.88, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true; s.add(roof);
  for (const sx of [-P, P]) for (const sz of [-P, P]) bx(s, 0x8a5a34, sx, H + 0.12, sz, 0.1, 0.9, 0.1, 0, 0, 0, 0.8, 0.05);
  // Leiter an der Rückseite (z = -P)
  const zL = -P - 0.36;
  for (const sx of [-0.36, 0.36]) rod(s, 0x9aa3ab, [sx, 0.05, zL - 0.28], [sx, H + 0.2, zL + 0.12], 0.035, 0.4, 0.6);
  for (let i = 1; i <= 6; i++) { const t = i / 7; rod(s, 0x9aa3ab, [-0.36, H * t, zL - 0.28 + 0.4 * t], [0.36, H * t, zL - 0.28 + 0.4 * t], 0.026, 0.4, 0.6); }
  // Rutsche nach vorn (+z)
  const mul = o.longSlide ? 1.6 : 1;
  const len = (H * 1.9 + 1.2) * mul, ang = Math.atan2(H - 0.25, len * 0.82);
  for (const sx of [-0.33, 0.33]) bx(s, slideCol, sx, H / 2 - 0.1, P + len * 0.4, 0.07, 0.24, len * 0.84, 0, -ang, 0, 0.35, 0.2);
  mbox(s, slideCol, 0, H / 2 - 0.13, P + len * 0.4, 0.66, 0.07, len * 0.84, -ang, 0, 0, 0.32, 0.15);
  bx(s, 0x8a5a34, 0, 0, P + len * 0.8, 0.62, 0.34, 0.14, 0, 0, 0, 0.8, 0.05);
  if (mul > 1) { const mz = P + len * 0.55; bx(s, 0x8a5a34, 0, 0, mz, 0.09, H * 0.42, 0.09, 0, 0, 0, 0.8, 0.05); bx(s, 0x8a5a34, 0, 0, P + len * 0.3, 0.09, H * 0.72, 0.09, 0, 0, 0, 0.8, 0.05); }
  // Rampe auf der linken Seite (-x): flacher Aufgang aufs Podest
  if (o.ramp) {
    const Lr = H * 2.15 + 0.9, ar = Math.atan2(H, Lr), cx = -P - Lr / 2;
    mbx0(s, 0x9a6a3c, cx, H / 2 + 0.02, 0, Lr, 0.08, 0.86, 0, ar, 0.82, 0.05);
    for (const sz of [-0.47, 0.47]) mbx0(s, 0x8a5a34, cx, H / 2 + 0.16, sz, Lr, 0.2, 0.07, 0, ar, 0.8, 0.05);
    bx(s, 0x8a5a34, -P - Lr + 0.12, 0, 0, 0.12, 0.12, 0.95, 0, 0, 0, 0.8, 0.05);
    bx(s, 0x8a5a34, cx, 0, 0, 0.1, H / 2, 0.9, 0, 0, 0, 0.8, 0.05);
    for (let i = 1; i <= 6; i++) { const t = i / 7; bx(s, 0x6a4a2c, -P - Lr + Lr * t, H * t - 0.0, 0, 0.06, 0.035, 0.8, 0, 0, 0, 0.85, 0.02); }
  }
  // Kletterwand auf der rechten Seite (+x)
  if (o.climbWall) {
    bx(s, 0x4f7f9a, P + 0.1, 0.05, 0, 0.07, H - 0.1, P * 1.5, 0, 0, 0, 0.6, 0.1);
    bx(s, 0x8a5a34, P + 0.1, H - 0.08, 0, 0.12, 0.08, P * 1.6, 0, 0, 0, 0.7, 0.05);
    const holds = [[0.25, -0.6, 0xffd23e], [0.5, 0.1, 0xd93b2f], [0.85, -0.35, 0x3fbf7a], [1.1, 0.5, 0xffd23e], [1.45, -0.1, 0x2f7de0], [0.65, 0.65, 0xff5a3c], [1.8, 0.55, 0x3fbf7a], [1.25, -0.75, 0xffd23e]];
    for (const [hy, hz, hc] of holds) if (hy < H - 0.15) sp(s, hc, P + 0.15, hy, hz, 0.06, 0.7, 1, 1.1, 0.5, 0.1);
  }
}
// wie mbox, aber mit (rx, rz) in der Reihenfolge für schräge Rampen: Signatur (rx, ry, rz) = (0, ry, rz)
function mbx0(g, col, x, y, z, w, h, d, ry, rz, rough, metal) { return mbox(g, col, x, y, z, w, h, d, 0, ry, rz, rough, metal); }

// Kletterpyramide mit Seilnetz
function climbingPyramid(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const h = o.h ?? 2.4, col = o.col ?? 0xffb23e, r = 1.7;
  for (const [cx, cz] of [[-r, -r], [r, -r], [r, r], [-r, r]]) rod(s, col, [cx, 0.02, cz], [0, h, 0], 0.05, 0.4, 0.5);
  sp(s, 0x2f7de0, 0, h + 0.06, 0, 0.17);
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4.5, rr = r * (1 - t);
    for (const [ax, az, w, d] of [[0, rr, rr * 2, 0.04], [0, -rr, rr * 2, 0.04], [rr, 0, 0.04, rr * 2], [-rr, 0, 0.04, rr * 2]]) bx(s, 0xe8e2d2, ax, h * t, az, w, 0.04, d, 0, 0, 0, 0.8, 0.05);
  }
}

function sandbox(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const w = o.w ?? 3.0, d = o.d ?? 2.4;
  bx(s, 0xe6c98a, 0, 0.05, 0, w, 0.06, d, 0, 0, 0, 1, 0);
  bx(s, 0x9a6a3c, 0, 0.06, d / 2, w + 0.3, 0.28, 0.16, 0, 0, 0, 0.85, 0.02);
  bx(s, 0x9a6a3c, 0, 0.06, -d / 2, w + 0.3, 0.28, 0.16, 0, 0, 0, 0.85, 0.02);
  bx(s, 0x9a6a3c, w / 2, 0.06, 0, 0.16, 0.28, d + 0.3, 0, 0, 0, 0.85, 0.02);
  bx(s, 0x9a6a3c, -w / 2, 0.06, 0, 0.16, 0.28, d + 0.3, 0, 0, 0, 0.85, 0.02);
  cy(s, 0x2f7de0, w * 0.22, 0.17, d * 0.12, 0.11, 0.2, 0, 0, 0, 0.5, 0.05);
  cy(s, 0xff5a3c, -w * 0.22, 0.15, -d * 0.14, 0.09, 0.16, 0, 0, 0, 0.5, 0.05);
  cy(s, 0xffd23e, w * 0.05, 0.16, -d * 0.2, 0.1, 0.14, 0, 0, 0, 0.5, 0.05);
  if (o.toddlerSlide) {
    // Kleinkindrutsche an der linken Schmalseite
    const L = 1.9, ang = Math.atan2(1.05, L);
    mbx0(s, 0xff5a3c, -w / 2 - L / 2 + 0.15, 0.6, 0, L, 0.07, 0.5, 0, ang, 0.4, 0.2);
    for (const sz of [-0.28, 0.28]) mbx0(s, 0xffd23e, -w / 2 - L / 2 + 0.15, 0.7, sz, L, 0.16, 0.05, 0, ang, 0.4, 0.2);
    for (const sx of [-0.24, 0.24]) bx(s, 0x8a5a34, -w / 2 + 0.25 + sx, 0.05, -d / 2 + 0.3, 0.07, 1.0, 0.07, 0, 0, 0, 0.8, 0.05);
  }
}
function seesaw(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const col = o.col ?? 0xff5a3c;
  bx(s, 0x3a3f45, 0, 0, 0, 0.3, 0.42, 0.5, 0, 0, 0, 0.5, 0.4);
  cy(s, 0x2f7de0, 0, 0.52, 0, 0.07, 0.56, 0, Math.PI / 2, 0, 0.4, 0.5);
  mbox(s, col, -0.78, 0.62, 0, 1.15, 0.09, 0.3, 0, 0, 0.3, 0.4, 0.2);
  mbox(s, 0xf2c14e, 0.78, 0.38, 0, 1.15, 0.09, 0.3, 0, 0, 0.3, 0.4, 0.2);
  rod(s, 0x2b2f36, [-1.25, 0.85, 0.13], [-1.25, 1.2, 0.13], 0.032, 0.4, 0.6);
  rod(s, 0x2b2f36, [-1.25, 0.85, -0.13], [-1.25, 1.2, -0.13], 0.032, 0.4, 0.6);
  rod(s, 0x2b2f36, [-1.25, 1.2, -0.13], [-1.25, 1.2, 0.13], 0.032, 0.4, 0.6);
  rod(s, 0x2b2f36, [1.25, 0.6, 0.13], [1.25, 0.95, 0.13], 0.032, 0.4, 0.6);
  rod(s, 0x2b2f36, [1.25, 0.6, -0.13], [1.25, 0.95, -0.13], 0.032, 0.4, 0.6);
  rod(s, 0x2b2f36, [1.25, 0.95, -0.13], [1.25, 0.95, 0.13], 0.032, 0.4, 0.6);
}
function springRider(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const col = o.col ?? 0xff5a3c;
  cy(s, 0x9aa3ab, 0, 0.24, 0, 0.07, 0.46, 0, 0, 0, 0.4, 0.7);
  bx(s, col, 0, 0.44, 0, 0.9, 0.26, 0.3, 0, 0, 0, 0.45, 0.15);
  sp(s, col, 0.55, 0.68, 0, 0.2, 1.1, 1, 1);
  for (const dz of [-0.1, 0.1]) bx(s, 0x2b2f36, 0.44, 0.82, dz, 0.05, 0.26, 0.05, 0, 0, 0, 0.4, 0.6);
  bx(s, 0x2b2f36, 0.44, 1.06, 0, 0.05, 0.05, 0.3, 0, 0, 0, 0.4, 0.6);
  sp(s, 0x2b2f36, 0.44, 1.0, 0.06, 0.03);
}
function bench(g, x, z, ry, col = 0xa06b3c) {
  const s = group(g, x, z, ry);
  bx(s, col, 0, 0.44, 0, 1.7, 0.08, 0.5, 0, 0, 0, 0.8, 0.05);
  bx(s, col, 0, 0.5, -0.25, 1.7, 0.46, 0.07, 0, 0, 0, 0.8, 0.05);
  for (const sx of [-0.7, 0.7]) { bx(s, 0x2f3338, sx, 0, 0, 0.08, 0.44, 0.46, 0, 0, 0, 0.5, 0.4); bx(s, 0x2f3338, sx, 0.44, -0.25, 0.08, 0.52, 0.06, 0, 0, 0, 0.5, 0.4); }
}
function bin(g, x, z, ry = 0, col = 0x35513f) {
  const s = group(g, x, z, ry);
  cy(s, col, 0, 0.42, 0, 0.21, 0.84, 0, 0, 0, 0.6, 0.25, 12);
  cy(s, 0x22262b, 0, 0.87, 0, 0.24, 0.06, 0, 0, 0, 0.6, 0.3, 12);
}

// Karussell / Drehscheibe (Rollstuhl-Karussell: flache Scheibe mit Rampe)
function carousel(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const col = o.col ?? 0x2f7de0, acc = o.acc ?? 0xffd23e;
  cy(s, 0x5a6066, 0, 0.085, 0, 1.55, 0.17, 0, 0, 0, 0.65, 0.35, 24);
  cy(s, acc, 0, 0.19, 0, 1.28, 0.09, 0, 0, 0, 0.5, 0.2, 24);
  cy(s, 0x9aa3ab, 0, 1.05, 0, 0.1, 1.75, 0, 0, 0, 0.35, 0.85, 12);
  sp(s, col, 0, 1.98, 0, 0.17);
  torus(s, acc, 1.05, 0.045, 0, 1.36, 0, Math.PI / 2, 0, 0, 0.4, 0.6, 26);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; rod(s, acc, [Math.cos(a) * 1.05, 0.22, Math.sin(a) * 1.05], [Math.cos(a) * 1.05, 1.36, Math.sin(a) * 1.05], 0.035, 0.4, 0.6); }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.55, px = Math.cos(a) * 0.8, pz = Math.sin(a) * 0.8;
    bx(s, col, px, 0.24, pz, 0.56, 0.3, 0.3, -(a + Math.PI / 2), 0, 0, 0.55, 0.15);
    bx(s, 0xf2c14e, px, 0.54, pz, 0.56, 0.08, 0.36, -(a + Math.PI / 2), 0, 0, 0.6, 0.1);
  }
  if (o.inclusive) {
    // Rampe für Rollstuhl/Kinderwagen an der Vorderseite (+z) – flach, 1,4 m breit
    mbx0(s, 0x8a9099, 0, 0.1, 1.72, 1.45, 0.06, 0.95, 0, -0.1, 0.5, 0.5);
    for (const sx of [-0.75, 0.75]) mbx0(s, acc, sx, 0.15, 1.72, 0.07, 0.1, 0.95, 0, -0.1, 0.5, 0.4);
  }
}
// Trampolin (rund, mit Federrand und sechs Beinen)
function trampoline(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const col = o.col ?? 0xffb23e, R = 1.15;
  torus(s, col, R, 0.17, 0, 0.4, 0, Math.PI / 2, 0, 0, 0.55, 0.05, 28);
  disc(s, 0x1d2126, 0, 0.41, 0, R - 0.13, 0.92, 0.0, 28);
  torus(s, 0x2f3338, R - 0.13, 0.03, 0, 0.42, 0, Math.PI / 2, 0, 0, 0.6, 0.3, 28);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; rod(s, 0xb8bec6, [Math.cos(a) * (R - 0.03), 0.3, Math.sin(a) * (R - 0.03)], [Math.cos(a) * (R - 0.2), 0.4, Math.sin(a) * (R - 0.2)], 0.022, 0.4, 0.8, 6); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; rod(s, 0x8a9099, [Math.cos(a) * R * 0.95, 0.02, Math.sin(a) * R * 0.95], [Math.cos(a) * R * 0.82, 0.34, Math.sin(a) * R * 0.82], 0.035, 0.4, 0.7); }
}
// Tipi aus Holzstangen mit Segeltuch
function tipi(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const col = o.col ?? 0xd9b06b, H = 2.6, R = 1.15;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    rod(s, 0x8a5a34, [Math.cos(a) * R, 0.04, Math.sin(a) * R], [Math.cos(a) * 0.14, H, Math.sin(a) * 0.14], 0.04, 0.8, 0.05);
  }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(R * 0.98, 2.05, 10, 1, true), mat(col, 0.85, 0.02));
  cone.material.side = THREE.DoubleSide;
  cone.position.set(0, 1.08, 0); cone.castShadow = true; s.add(cone);
  disc(s, 0x7a5a3a, 0, 0.06, 0, R * 0.85, 0.95, 0, 18);
}
// Pergola mit Sitzbänken und Rankpflanzen
function pergola(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const w = o.w ?? 4.4, d = o.d ?? 2.2, wood = 0x9a7648, H = 2.55;
  for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) bx(s, 0x8a6a46, sx, 0, sz, 0.14, H, 0.14, 0, 0, 0, 0.8, 0.05);
  for (const sz of [-d / 2, d / 2]) bx(s, wood, 0, H, sz, w + 0.6, 0.16, 0.14, 0, 0, 0, 0.8, 0.05);
  for (let i = 0; i < 7; i++) { const px = -w / 2 + (w * i) / 6; bx(s, wood, px, H + 0.14, 0, 0.09, 0.09, d + 0.5, 0, 0, 0, 0.8, 0.05); }
  bench(s, 0, -d / 2 + 0.5, 0, 0xa06b3c);
  bench(s, 0, d / 2 - 0.5, Math.PI, 0xa06b3c);
  for (const [px, pz, r] of [[-w / 2 + 0.15, -d / 2 + 0.1, 0.36], [-w * 0.15, d / 2 - 0.05, 0.3], [w * 0.2, -d / 2 + 0.05, 0.34], [w / 2 - 0.1, d / 2 - 0.15, 0.32], [w * 0.42, d / 2 - 0.02, 0.24]]) sp(s, 0x4f8f4a, px, H + 0.24, pz, r, 1, 0.62, 1, 0.85, 0.02);
  sp(s, 0xe86a8a, w * 0.2, H + 0.42, -d / 2 + 0.05, 0.07);
  sp(s, 0xffd23e, -w / 2 + 0.15, H + 0.5, -d / 2 + 0.1, 0.06);
}
// Science-Fiction-Anlage Ludwigshain: vier grüne Gondeln (Ufos) an einer Mittelachse
function ufo(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const col = o.col ?? 0x4f9a5c, light = 0x86c98a, metal = 0x9aa3ab;
  cy(s, metal, 0, 1.3, 0, 0.11, 2.6, 0, 0, 0, 0.35, 0.85, 12);
  sp(s, col, 0, 2.68, 0, 0.17);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; rod(s, metal, [Math.cos(a) * 1.0, 0.04, Math.sin(a) * 1.0], [0, 1.5, 0], 0.055, 0.4, 0.7); }
  // Leiter
  for (const sx of [-0.19, 0.19]) rod(s, metal, [sx, 0.05, 0.32], [sx, 1.45, 0.1], 0.03, 0.4, 0.7);
  for (let i = 1; i <= 4; i++) { const t = i / 5; rod(s, metal, [-0.19, 0.05 + 1.4 * t, 0.32 - 0.22 * t], [0.19, 0.05 + 1.4 * t, 0.32 - 0.22 * t], 0.022, 0.4, 0.7, 6); }
  const pods = [[0.55, 1.45], [2.1, 1.75], [3.7, 2.05], [5.25, 1.6]];
  for (const [a, py] of pods) {
    const cx = Math.cos(a) * 1.9, cz = Math.sin(a) * 1.9;
    rod(s, metal, [0, py + 0.3, 0], [cx * 0.82, py - 0.05, cz * 0.82], 0.05, 0.4, 0.75);
    const p = new THREE.Group(); p.position.set(cx, py, cz); s.add(p);
    sp(p, col, 0, 0, 0, 0.56, 1.12, 0.62, 1.12, 0.45, 0.2);
    cy(p, 0x1b2a2e, 0, 0.0, 0, 0.6, 0.16, 0, 0, 0, 0.25, 0.5, 18);
    torus(p, light, 0.63, 0.07, 0, -0.13, 0, Math.PI / 2, 0, 0, 0.45, 0.25, 22);
    sp(p, light, 0, 0.36, 0, 0.13);
    // Sitzfläche in der Gondel
    disc(p, 0x2c3a3f, 0, 0.06, 0, 0.42, 0.8, 0.1, 16);
  }
}
// Spielhügel (bunte Kunststoffkuppel)
function playHill(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const h = o.h ?? 1.2, col = o.col ?? 0x3fbf7a;
  const m = new THREE.Mesh(sphereGeo(1, 22), mat(col, 0.5, 0.05));
  m.scale.set(2.2, h, 2.2); m.position.set(0, -0.05, 0); m.castShadow = true; m.receiveShadow = true; s.add(m);
  // Klettergriffe oben
  for (const [dx, dz, c] of [[0, 0, 0xffd23e], [0.5, 0.3, 0xff5a3c], [-0.45, 0.35, 0x2f7de0], [0.1, -0.5, 0xf2c14e]]) sp(s, c, dx, Math.sqrt(Math.max(0.1, 1 - (dx * dx + dz * dz) / (2.2 * 2.2))) * h - 0.02, dz, 0.055);
  torus(s, 0x8a9099, 0.12, 0.02, 0, h - 0.04, 0, 0, 0, 0, 0.4, 0.7, 10);
}
// Grotte aus Feldsteinen mit dunklem Zugang
function grotto(g, x, z, ry, o = {}) {
  void o;
  const s = group(g, x, z, ry);
  const rocks = [
    [-1.25, 0.38, 0.0, 0.72, 1.0, 0.95, 0.95, 0x8d8a82], [-1.18, 1.05, 0.0, 0.62, 1.0, 0.82, 1.0, 0x9a968e], [-0.82, 1.62, 0.0, 0.6, 1.2, 0.62, 1.05, 0x84817a],
    [1.25, 0.38, 0.0, 0.72, 1.0, 0.95, 0.95, 0x8a877f], [1.18, 1.05, 0.0, 0.62, 1.0, 0.82, 1.0, 0x96928a], [0.82, 1.62, 0.0, 0.6, 1.2, 0.62, 1.05, 0x86837b],
    [0.0, 1.92, 0.0, 0.72, 1.75, 0.5, 1.05, 0x928e86], [-1.62, 0.72, 0.25, 0.42, 0.85, 0.9, 0.8, 0x7d7a72], [1.62, 0.72, 0.25, 0.42, 0.85, 0.9, 0.8, 0x7d7a72],
  ];
  for (const [px, py, pz, r, sx, sy, sz, c] of rocks) sp(s, c, px, py, pz, r, sx, sy, sz, 0.92, 0.02);
  sp(s, 0x16181b, 0, 0.78, 0.18, 0.6, 0.88, 1.05, 0.55, 1, 0);
  disc(s, 0x8a867e, 0, 0.055, 0.5, 1.5, 0.95, 0, 18);
}
// Wasserpumpe mit Holztrog, Matschbecken und Holzdeck
function waterPlay(g, x, z, ry, o = {}) {
  const s = group(g, x, z, ry);
  const pump = o.pump ?? 0x2f7de0, wood = 0x9a6a3c;
  // Trog (hinten) mit Wasser
  bx(s, wood, 0.15, 0.22, 0.88, 2.3, 0.46, 0.74, 0, 0, 0, 0.8, 0.03);
  bx(s, 0x3f93c9, 0.15, 0.66, 0.88, 1.96, 0.04, 0.5, 0, 0, 0, 0.15, 0.2);
  for (const sx of [-0.85, 1.1]) bx(s, 0x6a4a2c, sx, 0, 0.88, 0.12, 0.24, 0.66, 0, 0, 0, 0.85, 0.03);
  // Matschbecken (rund) mit Pfütze
  disc(s, 0xcbb98f, 0.42, 0.058, -0.12, 0.95, 0.95, 0, 24);
  disc(s, 0x4f9fc9, 0.46, 0.064, -0.1, 0.58, 0.12, 0.25, 22);
  // Handpumpe (vorn links)
  cy(s, 0x5a6066, -0.82, 0.08, 0.0, 0.22, 0.16, 0, 0, 0, 0.6, 0.4, 12);
  cy(s, pump, -0.82, 0.62, 0.0, 0.085, 1.1, 0, 0, 0, 0.4, 0.55, 12);
  rod(s, pump, [-0.82, 1.06, 0.0], [-0.28, 0.98, 0.3], 0.06, 0.4, 0.55);
  cy(s, pump, -0.27, 0.95, 0.31, 0.075, 0.12, 0.5, 0, 0, 0.4, 0.55, 10);
  rod(s, 0x2b3036, [-0.82, 1.14, 0.0], [-0.98, 1.38, 0.0], 0.03, 0.4, 0.6);
  rod(s, 0x2b3036, [-0.98, 1.38, 0.0], [-0.86, 1.4, 0.0], 0.035, 0.45, 0.2);
  // Holzdeck (Planken) vor der Pumpe
  for (let i = 0; i < 3; i++) bx(s, wood, -0.62 + i * 0.0, 0.075, -0.62 - i * 0.17, 1.3, 0.07, 0.14, 0, 0, 0, 0.85, 0.02);
  // Eimer
  cy(s, 0xff5a3c, -0.2, 0.16, -0.42, 0.1, 0.18, 0, 0, 0, 0.5, 0.05, 10);
}

const BUILDERS = {
  swing, nestSwing, slideTower, climbingPyramid, sandbox, seesaw, springRider, bench, bin: (g, x, z, ry) => bin(g, x, z, ry),
  carousel, trampoline, tipi, pergola, ufo, playHill, grotto, waterPlay,
};

// ── Zaun entlang des eingerückten OSM-Grundrisses ─────────────────────
function fenceSegment(g, a, b, col) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  if (len < 0.3) return;
  const grp = new THREE.Group();
  grp.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
  grp.rotation.y = Math.atan2(-dz, dx);
  g.add(grp);
  const n = Math.max(1, Math.round(len / 2.2));
  for (let i = 0; i <= n; i++) cy(grp, col, -len / 2 + (len * i) / n, 0.48, 0, 0.05, 0.96, 0, 0, 0, 0.5, 0.3, 8);
  bx(grp, col, 0, 0.32, 0, len, 0.075, 0.05, 0, 0, 0, 0.55, 0.2);
  bx(grp, col, 0, 0.74, 0, len, 0.075, 0.05, 0, 0, 0, 0.55, 0.2);
}

// Zwei Materialien für alle gebackenen Spielplätze: matt (Holz, Sand, Gummi) und glänzend (Kunststoff, Metall).
// Die Farbe jedes Teil-Meshes wandert in die Vertexfarben – so wird jede Spielplatzfläche zu 1–2 Draw-Calls.
const BAKE_MATS = [
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05, envMapIntensity: 0.45 }),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.7 }),
];
function bakeGroup(group, name) {
  group.updateMatrixWorld(true);
  const buckets = [[], []];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const col = o.material.color;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    const glossy = (o.material.metalness || 0) >= 0.25 || (o.material.roughness ?? 1) <= 0.5;
    buckets[glossy ? 1 : 0].push(g);
  });
  const out = new THREE.Group(); out.name = name;
  for (let b = 0; b < 2; b++) {
    const geos = buckets[b]; if (!geos.length) continue;
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) { for (const g of geos) g.dispose(); continue; }
    const mesh = new THREE.Mesh(merged, BAKE_MATS[b]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    out.add(mesh);
    if (geos.length > 1) for (const g of geos) g.dispose();
  }
  return out;
}

const SURFACE_HEX = { sand: 0xe4cf9a, kies: 0xd8ccb4, grass: 0x6f8f4f, asphalt: 0x77797e };
const FENCE_COL = { ring: 0xf2c14e, residenz: 0x3f7f5a, ludwigshain: 0x2f8f5a };

// opts: { ok(x,z,r,type,site), okFence(x,z,halfLen,site), audit(item) }
//   ok/okFence prüfen außerhalb dieser Datei gegen Fahrbahn und Häuser (world.js, check-city.mjs).
export function createPlaygrounds(scene, opts = {}) {
  const ok = opts.ok || (() => true);
  const okFence = opts.okFence || (() => true);
  const audit = opts.audit || null;
  const root = new THREE.Group(); root.name = 'spielplaetze';
  const stats = { sites: 0, equipment: 0, skipped: 0, fences: 0, skippedFence: 0, drawMeshes: 0, missing: [], skippedItems: [] };
  for (const site of PG_SITES) {
    const L = layoutPlayground(site);
    const raw = new THREE.Group(); raw.position.set(site.x, 0, site.z);
    surfacePoly(raw, site.poly, SURFACE_HEX[site.surface] || SURFACE_HEX.sand);
    for (const p of L.pieces) {
      const wx = site.x + p.x, wz = site.z + p.z;
      if (!ok(wx, wz, p.r, p.t, site)) { stats.skipped++; stats.skippedItems.push({ site: site.id, t: p.t, x: +wx.toFixed(1), z: +wz.toFixed(1) }); continue; }
      (BUILDERS[p.t] || BUILDERS.bench)(raw, p.x, p.z, p.ry, p.opts);
      stats.equipment++;
      if (audit) audit({ k: 'spielgeraet', x: wx, z: wz });
    }
    if (site.kind !== 'water') {
      const col = FENCE_COL[site.kind] || 0x8a6a4a;
      for (const seg of L.fence) {
        const ax = site.x + seg.a[0], az = site.z + seg.a[1], bxw = site.x + seg.b[0], bz = site.z + seg.b[1];
        const mx = (ax + bxw) / 2, mz = (az + bz) / 2, half = Math.hypot(bxw - ax, bz - az) / 2;
        if (!okFence(mx, mz, half, site)) { stats.skippedFence++; continue; }
        fenceSegment(raw, seg.a, seg.b, col);
        stats.fences++;
        if (audit) audit({ k: 'spielplatzrand', x: mx, z: mz });
      }
    }
    stats.missing.push(...L.missing);
    stats.sites++;
    const baked = bakeGroup(raw, 'spielplatz:' + site.name);
    stats.drawMeshes += baked.children.length;
    root.add(baked);
  }
  scene.add(root);
  root.userData.stats = stats;
  return root;
}
