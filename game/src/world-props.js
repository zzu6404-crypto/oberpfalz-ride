// Oberpfalz Ride – Straßenmöbel für jede Kachel (Buffer-Geometrie, pro Kachel zusammengelegt).
// Alles prozedural: Ampeln, Schilder, Poller, Fahrradbügel + Fahrräder, Buswartehäuschen,
// Litfaßsäulen, Brunnen, Pflanzkübel, Briefkästen, Hydranten.
// Schreibt in die Puffer des Aufrufers: Bp (Straßenmöbel, vertexColors), Bt (Leuchten/Ampellampen,
// MeshBasicMaterial toneMapped false), Bl (emittierende Lampen). Keine eigenen Meshes, keine Downloads.
import * as THREE from 'three';

const _c = new THREE.Color();
function rgb(hex) { _c.setHex(hex); return [_c.r, _c.g, _c.b]; }
const UV4 = [[0, 0], [1, 0], [1, 1], [0, 1]];

function tri(B, a, b, c, nx, ny, nz, uvs, rgbv) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  let A = a, B2 = b, C = c, U0 = uvs[0], U1 = uvs[1], U2 = uvs[2];
  if (cx * nx + cy * ny + cz * nz < 0) { B2 = c; C = b; U1 = uvs[2]; U2 = uvs[1]; }
  for (const [q, u] of [[A, U0], [B2, U1], [C, U2]]) {
    B.p.push(q[0], q[1], q[2]); B.n.push(nx, ny, nz); B.u.push(u[0], u[1]); B.c.push(rgbv[0], rgbv[1], rgbv[2]);
  }
}
function quad(B, a, b, c, d, nx, ny, nz, uvs, rgbv) {
  tri(B, a, b, c, nx, ny, nz, [uvs[0], uvs[1], uvs[2]], rgbv);
  tri(B, a, c, d, nx, ny, nz, [uvs[0], uvs[2], uvs[3]], rgbv);
}
// Achsenparalleler Quader, (cx, cy, cz) = Mitte
function box(B, cx, cy, cz, w, h, d, hex) {
  const rgbv = rgb(hex);
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  quad(B, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, UV4, rgbv);
  quad(B, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, UV4, rgbv);
  quad(B, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, UV4, rgbv);
  quad(B, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, UV4, rgbv);
  quad(B, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], 0, 1, 0, UV4, rgbv);
  quad(B, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, UV4, rgbv);
}
// Gedrehter Quader: (x, y, z) = Mitte der Grundfläche, lokale X-Achse = (cos yaw, sin yaw)
function rotBox(B, x, y, z, w, h, d, yaw, hex) {
  const rgbv = rgb(hex), c = Math.cos(yaw), s = Math.sin(yaw);
  const ux = c, uz = s, vx = -s, vz = c, hx = w / 2, hz = d / 2;
  const P = (lx, ly, lz) => [x + ux * lx + vx * lz, y + ly, z + uz * lx + vz * lz];
  quad(B, P(-hx, 0, hz), P(hx, 0, hz), P(hx, h, hz), P(-hx, h, hz), vx, 0, vz, UV4, rgbv);
  quad(B, P(hx, 0, -hz), P(-hx, 0, -hz), P(-hx, h, -hz), P(hx, h, -hz), -vx, 0, -vz, UV4, rgbv);
  quad(B, P(hx, 0, hz), P(hx, 0, -hz), P(hx, h, -hz), P(hx, h, hz), ux, 0, uz, UV4, rgbv);
  quad(B, P(-hx, 0, -hz), P(-hx, 0, hz), P(-hx, h, hz), P(-hx, h, -hz), -ux, 0, -uz, UV4, rgbv);
  quad(B, P(-hx, h, -hz), P(-hx, h, hz), P(hx, h, hz), P(hx, h, -hz), 0, 1, 0, UV4, rgbv);
}
// Senkrechter Zylinder/Prisma, (x, y, z) = Mitte unten
function cyl(B, x, y, z, rTop, rBot, h, hex, seg = 10) {
  const rgbv = rgb(hex);
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const nx = (c0 + c1) / 2, nz = (s0 + s1) / 2, nl = Math.hypot(nx, nz) || 1;
    quad(B, [x + c0 * rBot, y, z + s0 * rBot], [x + c1 * rBot, y, z + s1 * rBot], [x + c1 * rTop, y + h, z + s1 * rTop], [x + c0 * rTop, y + h, z + s0 * rTop], nx / nl, 0, nz / nl, UV4, rgbv);
    if (rTop > 0.01) tri(B, [x, y + h, z], [x + c0 * rTop, y + h, z + s0 * rTop], [x + c1 * rTop, y + h, z + s1 * rTop], 0, 1, 0, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], rgbv);
  }
}
// Waagerechter Zylinder (Achse in lokaler X-Richtung, Rad): (x, y, z) = Mitte
function cylAxisX(B, x, y, z, r, len, yaw, hex, seg = 12) {
  const rgbv = rgb(hex), c = Math.cos(yaw), s = Math.sin(yaw), h = len / 2;
  const pts = [];
  for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const P = (lx, lz, ly) => [x + c * lx - s * lz, y + ly, z + s * lx + c * lz];
  for (const [lx, nx] of [[h, 1], [-h, -1]]) {
    const wnx = nx * c, wnz = nx * s;
    for (let i = 0; i < seg; i++) {
      const [z0, y0] = pts[i], [z1, y1] = pts[(i + 1) % seg];
      tri(B, P(lx, 0, 0), P(lx, z0, y0), P(lx, z1, y1), wnx, 0, wnz, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], rgbv);
    }
  }
  for (let i = 0; i < seg; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[(i + 1) % seg];
    const nz = z0 + z1, ny = y0 + y1, nl = Math.hypot(nz, ny) || 1;
    const nz2 = nz / nl, ny2 = ny / nl;
    quad(B, P(-h, z0, y0), P(h, z0, y0), P(h, z1, y1), P(-h, z1, y1), -s * nz2, ny2, c * nz2, UV4, rgbv);
  }
}
function discFlat(B, x, y, z, r, hex, seg = 14) {
  const rgbv = rgb(hex);
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    tri(B, [x, y, z], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], 0, 1, 0, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], rgbv);
  }
}

// ── Einzelne Möbelstücke ──────────────────────────────────────────────

// Ampel: Mast am Fahrbahnrand, Arm über die Fahrspur, Kopf mit 3 Lampen (eine leuchtet)
function trafficLight(Bp, Bt, x, z, armYaw, armLen, state = 0) {
  // armYaw: lokale X-Achse zeigt vom Mast über die Straße; Kopf hängt am Armende und schaut zurück (lokal -X)
  const c = Math.cos(armYaw), s = Math.sin(armYaw);
  cyl(Bp, x, 0.05, z, 0.09, 0.11, 5.4, 0x33373c, 8);
  cyl(Bp, x, 0.05, z, 0.2, 0.24, 0.28, 0x2b2f34, 8);
  // Arm
  rotBox(Bp, x + c * (armLen / 2), 5.25, z + s * (armLen / 2), armLen, 0.11, 0.11, armYaw, 0x33373c);
  const hx = x + c * armLen, hz = z + s * armLen;
  // Kopf (lokal Y = hoch, X = zurück zum Mast, Z = quer)
  const yawH = armYaw + Math.PI / 2; // lokale X-Achse = quer zur Straße → Kopfbreite quer
  const headY = 4.55;
  rotBox(Bp, hx, headY, hz, 0.42, 1.12, 0.3, yawH, 0x1f2327);
  rotBox(Bp, hx, headY + 1.12, hz, 0.48, 0.08, 0.36, yawH, 0x14171a);
  // Lampen auf der Seite, die zur Straße zeigt (Richtung -c, -s in Welt = lokal -X von armYaw)
  const lampCols = state === 0
    ? [[0x4a1512, 0x4a3512, 0x3cff7a], [0xff3b2f, 0x4a3512, 0x123f1e]]
    : [[0xff3b2f, 0x4a3512, 0x123f1e], [0x4a1512, 0x4a3512, 0x3cff7a]];
  // Lampenfront: Ebene senkrecht zu (-c,-s), leicht vor dem Kopf
  const fx = hx - c * 0.17, fz = hz - s * 0.17;
  const cols = lampCols[state === 1 ? 1 : 0];
  for (let i = 0; i < 3; i++) {
    const ly = headY + 0.86 - i * 0.33;
    // kleine Leuchtfläche (Quad in Bt, Blickrichtung -c/-s)
    const rgbv = rgb(cols[i]);
    const px = -s, pz = c; // quer
    const w = 0.15;
    quad(Bt,
      [fx - c * 0.02 - px * w, ly - 0.11, fz - s * 0.02 - pz * w],
      [fx - c * 0.02 + px * w, ly - 0.11, fz - s * 0.02 + pz * w],
      [fx - c * 0.02 + px * w, ly + 0.11, fz - s * 0.02 + pz * w],
      [fx - c * 0.02 - px * w, ly + 0.11, fz - s * 0.02 - pz * w], -c, 0, -s, UV4, rgbv);
    // Schirm (kleines Dach über der Lampe)
    rotBox(Bp, fx - c * 0.05, ly + 0.13, fz - s * 0.05, 0.3, 0.03, 0.14, yawH, 0x14171a);
  }
  // Fußgängerampel am Mast (kleiner Kasten auf 2,4 m)
  rotBox(Bp, x + c * 0.2, 2.35, z + s * 0.2, 0.3, 0.52, 0.22, yawH, 0x1f2327);
  rotBox(Bt, x + c * 0.2 - s * 0.0, 2.43, z + s * 0.2, 0.2, 0.3, 0.25, yawH, 0x2fbf6a);
}

// Schildertypen: 0 = Parkplatz (blau/weiß), 1 = Tempo 30 (weiß/rot), 2 = Straßenschild (blau)
function signPost(Bp, x, z, yaw, kind = 0) {
  cyl(Bp, x, 0.02, z, 0.035, 0.045, 2.55, 0x7d848b, 6);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Schildplatte steht quer zur Blickrichtung: lokale X-Achse = (c, s)
  if (kind === 0) {
    rotBox(Bp, x, 2.15, z, 0.55, 0.55, 0.045, yaw, 0x1f5fbf);
    rotBox(Bp, x + (-s) * 0.0 + c * 0.0, 2.25, z, 0.4, 0.35, 0.06, yaw, 0xf4f6f8);
    rotBox(Bp, x, 2.27, z, 0.07, 0.24, 0.075, yaw, 0x1f5fbf);
    rotBox(Bp, x + c * 0.09, 2.43, z + s * 0.09, 0.16, 0.06, 0.075, yaw, 0x1f5fbf);
  } else if (kind === 1) {
    // Tempo-30-Schild: rote Scheibe mit weißem Innenkreis und dunkler "30"-Andeutung
    const cy = 2.4, R = 0.36, seg = 16;
    const rgbR = rgb(0xd93b2f), rgbW = rgb(0xf6f4ee), rgbK = rgb(0x22262b);
    const p = (a, r, off) => [x + (-s) * Math.cos(a) * r + c * off, cy + Math.sin(a) * r, z + c * Math.cos(a) * r + s * off];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, am = (a0 + a1) / 2;
      // Randfläche mit echter Radialnormale
      const rnx = -s * Math.cos(am), rny = Math.sin(am), rnz = c * Math.cos(am);
      quad(Bp, p(a0, R, 0.03), p(a1, R, 0.03), p(a1, R, -0.03), p(a0, R, -0.03), rnx, rny, rnz, UV4, rgbR);
      tri(Bp, p(0, 0, 0.045), p(a0, R, 0.045), p(a1, R, 0.045), c, 0, s, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], rgbR);
      tri(Bp, p(0, 0, 0.05), p(a0, R * 0.74, 0.05), p(a1, R * 0.74, 0.05), c, 0, s, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], rgbW);
      tri(Bp, p(0, 0, -0.05), p(a1, R, -0.05), p(a0, R, -0.05), -c, 0, -s, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], rgbR);
    }
    // "30"-Andeutung vorne und hinten (außerhalb der Scheibenfläche)
    for (const sd of [1, -1]) {
      rotBox(Bp, x + c * sd * 0.07, cy - 0.02, z + s * sd * 0.07, 0.3, 0.06, 0.025, yaw + Math.PI / 2, 0x22262b);
      rotBox(Bp, x + c * sd * 0.07, cy - 0.11, z + s * sd * 0.07, 0.2, 0.05, 0.025, yaw + Math.PI / 2, 0x22262b);
    }
    void rgbK;
  } else {
    rotBox(Bp, x, 2.3, z, 0.85, 0.24, 0.045, yaw, 0x1f4f9e);
    rotBox(Bp, x, 2.37, z, 0.62, 0.035, 0.06, yaw, 0xf4f6f8);
    rotBox(Bp, x, 2.29, z, 0.48, 0.035, 0.06, yaw, 0xf4f6f8);
  }
}

function bollard(Bp, x, z) {
  cyl(Bp, x, 0.02, z, 0.085, 0.1, 0.95, 0x3a3f45, 8);
  cyl(Bp, x, 0.66, z, 0.095, 0.095, 0.14, 0xe6e3dc, 8);
  cyl(Bp, x, 0.97, z, 0.06, 0.085, 0.08, 0x3a3f45, 8);
}

// Fahrradbügel + parkendes Fahrrad
function bikeRack(Bp, x, z, yaw, nBikes, trng) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Bügel: 2 Pfosten + Querrohr, 1,6 m breit
  for (const lx of [-0.8, 0.8]) cyl(Bp, x + c * lx, 0.02, z + s * lx, 0.035, 0.04, 0.82, 0x4e555d, 6);
  rotBox(Bp, x, 0.8, z, 1.64, 0.06, 0.06, yaw, 0x4e555d);
  const cols = [0xd94f3d, 0x3d7fd9, 0x3fbf7a, 0xf2c14e, 0x7a5cd6, 0x2e3238];
  for (let i = 0; i < nBikes; i++) {
    const bx = x + c * (i === 0 ? 0.4 : -0.42), bz = z + s * (i === 0 ? 0.4 : -0.42);
    const byaw = yaw + Math.PI / 2 + (trng() - 0.5) * 0.25 + (i ? Math.PI : 0);
    const col = cols[Math.floor(trng() * cols.length)];
    const bc = Math.cos(byaw), bs = Math.sin(byaw);
    const P = (lx, lz) => [bx + bc * lx - bs * lz, bz + bs * lx + bc * lz];
    // Räder (Achse quer zum Rad → Rad rollt in Richtung byaw)
    for (const lx of [-0.52, 0.52]) { const [wx, wz] = P(lx, 0); cylAxisX(Bp, wx, 0.34, wz, 0.33, 0.045, byaw + Math.PI / 2, 0x1b1e22, 12); }
    // Rahmen, Gabel, Lenker, Sattel
    { const [fx, fz] = P(-0.05, 0); rotBox(Bp, fx, 0.72, fz, 0.78, 0.05, 0.05, byaw + 0.22, col); }
    { const [fx, fz] = P(-0.22, 0); rotBox(Bp, fx, 0.36, fz, 0.62, 0.05, 0.05, byaw - 0.95, col); }
    { const [fx, fz] = P(0.24, 0); rotBox(Bp, fx, 0.5, fz, 0.66, 0.05, 0.05, byaw + 0.85, col); }
    { const [fx, fz] = P(0.36, 0); rotBox(Bp, fx, 0.58, fz, 0.05, 0.52, 0.05, byaw, col); }
    { const [fx, fz] = P(0.34, 0); rotBox(Bp, fx, 0.95, fz, 0.56, 0.045, 0.045, byaw + Math.PI / 2, 0x2b2f36); }
    { const [fx, fz] = P(-0.32, 0); rotBox(Bp, fx, 0.86, fz, 0.26, 0.07, 0.15, byaw, 0x1b1e22); }
  }
}

// Buswartehäuschen an der Gehwegkante (lokal X = entlang der Straße, lokal Z = quer; Rückwand außen)
function busShelter(Bp, Bt, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (lx, lz) => [x + c * lx - s * lz, z + s * lx + c * lz];
  // Dach
  rotBox(Bp, x, 2.5, z, 3.6, 0.12, 1.75, yaw, 0x2f353c);
  rotBox(Bp, x, 2.62, z, 3.3, 0.06, 1.45, yaw, 0x3d434a);
  // 4 Pfosten
  for (const [lx, lz] of [[-1.65, -0.72], [1.65, -0.72], [-1.65, 0.72], [1.65, 0.72]]) { const [px, pz] = P(lx, lz); cyl(Bp, px, 0.02, pz, 0.05, 0.055, 2.5, 0x3a4047, 6); }
  // Rückwand + Seitenwände (Glas, hellblau)
  for (const [lx, lz, w, d] of [[0, -0.74, 3.3, 0.05], [-1.67, 0, 0.05, 1.44], [1.67, 0, 0.05, 1.44]]) {
    const [px, pz] = P(lx, lz); rotBox(Bp, px, 0.35, pz, w, 1.75, d, yaw, 0x9fc6d8);
  }
  // Werbetafel an der linken Seite, beleuchtet
  { const [px, pz] = P(-1.72, 0); rotBox(Bp, px, 0.45, pz, 1.2, 1.75, 0.1, yaw, 0xe9dcc0); }
  { const [px, pz] = P(-1.78, 0); rotBox(Bt, px, 0.55, pz, 1.02, 1.55, 0.06, yaw, 0xf6e7c4); }
  // Bank innen
  { const [px, pz] = P(0.2, -0.42); rotBox(Bp, px, 0.42, pz, 2.2, 0.07, 0.42, yaw, 0xa06b3c); }
  for (const lx of [-0.6, 0.9]) { const [px, pz] = P(lx, -0.42); rotBox(Bp, px, 0.02, pz, 0.07, 0.42, 0.4, yaw, 0x2f3338); }
  // Haltestellenschild (grün mit gelbem H) neben dem Dach
  { const [px, pz] = P(2.0, 0.5); cyl(Bp, px, 0.02, pz, 0.04, 0.045, 2.9, 0x7d848b, 6); rotBox(Bp, px, 2.55, pz, 0.62, 0.62, 0.05, yaw, 0x1d8a4e); rotBox(Bp, px, 2.68, pz, 0.34, 0.12, 0.07, yaw, 0xf2c94a); rotBox(Bp, px, 2.53, pz, 0.12, 0.34, 0.07, yaw, 0xf2c94a); }
}

// Litfaßsäule
function adColumn(Bp, x, z, trng) {
  cyl(Bp, x, 0.02, z, 0.78, 0.86, 0.32, 0x4a4f55, 12);
  cyl(Bp, x, 0.34, z, 0.58, 0.62, 2.3, 0xd8c9a8, 14);
  const poster = [0xf2e4c8, 0xe8b84a, 0x9fc0dd, 0xd96a4a, 0xf4f2ea, 0x6fa86a];
  for (let i = 0; i < 4; i++) {
    const a = trng() * 6.28, y = 0.55 + i * 0.52;
    // Plakat als kleiner Bogen: 3 Quads um die Säule
    const px = -Math.sin(a), pz = Math.cos(a), tx = Math.cos(a), tz = Math.sin(a);
    const cl = rgb(poster[Math.floor(trng() * poster.length)]);
    const w = 0.42, h = 0.42, R = 0.6;
    for (let k = -1; k <= 1; k++) {
      const ox = tx * k * 0.2, oz = tz * k * 0.2;
      const n = [Math.cos(a) + tx * k * 0.28, 0, Math.sin(a) + tz * k * 0.28];
      quad(Bp, [x + ox - tx * 0.1 + n[0] * 0.02, y, z + oz - tz * 0.1 + n[2] * 0.02], [x + ox + tx * 0.1 + n[0] * 0.02, y, z + oz + tz * 0.1 + n[2] * 0.02],
        [x + ox + tx * 0.1 + n[0] * 0.02, y + h, z + oz + tz * 0.1 + n[2] * 0.02], [x + ox - tx * 0.1 + n[0] * 0.02, y + h, z + oz - tz * 0.1 + n[2] * 0.02], n[0], 0, n[2], UV4, cl);
    }
    void px; void pz; void w;
  }
  cyl(Bp, x, 2.64, z, 0.72, 0.64, 0.16, 0x3d434a, 12);
  cyl(Bp, x, 2.8, z, 0.2, 0.72, 0.22, 0x3d434a, 12);
  cyl(Bp, x, 3.02, z, 0.03, 0.08, 0.3, 0x2f3439, 6);
}

// Brunnen (achteckiges Becken, Wasser, Säule mit Schale)
function fountain(Bp, x, z) {
  cyl(Bp, x, 0.02, z, 2.25, 2.35, 0.52, 0xb9b3a6, 8);
  cyl(Bp, x, 0.52, z, 2.45, 2.45, 0.1, 0xc9c3b6, 8);
  discFlat(Bp, x, 0.56, z, 2.05, 0x3f93c9, 16);
  discFlat(Bp, x, 0.575, z, 1.6, 0x5fb2e0, 14);
  cyl(Bp, x, 0.5, z, 0.28, 0.4, 1.5, 0xa8a294, 10);
  cyl(Bp, x, 1.95, z, 0.85, 0.25, 0.28, 0xb9b3a6, 12);
  discFlat(Bp, x, 2.19, z, 0.7, 0x5fb2e0, 12);
  cyl(Bp, x, 2.1, z, 0.09, 0.12, 0.75, 0xbfd9ea, 6);
  cyl(Bp, x, 2.8, z, 0.02, 0.1, 0.35, 0xd9ecf6, 6);
}

// Pflanzkübel mit Blumen (Blüten kommen in die Blumen-Instanzen der Kachel)
function planter(Bp, x, z, yaw, flowers, tufts, trng) {
  rotBox(Bp, x, 0.02, z, 1.35, 0.52, 0.6, yaw, 0xb5b0a5);
  rotBox(Bp, x, 0.52, z, 1.25, 0.05, 0.5, yaw, 0x4a3a2a);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const cols = [0xff5a5a, 0xffd23e, 0xffffff, 0xff8ad0, 0xff9f3d, 0xb48cff];
  for (let i = 0; i < 5; i++) {
    const lx = (trng() - 0.5) * 1.0, lz = (trng() - 0.5) * 0.3;
    flowers.push({ x: x + c * lx - s * lz, z: z + s * lx + c * lz, s: 0.2 + trng() * 0.12, rot: trng() * 6.28, col: cols[Math.floor(trng() * cols.length)], y: 0.62 + trng() * 0.1 });
  }
  for (let i = 0; i < 4; i++) {
    const lx = (trng() - 0.5) * 1.1, lz = (trng() - 0.5) * 0.36;
    tufts.push({ x: x + c * lx - s * lz, z: z + s * lx + c * lz, s: 0.26 + trng() * 0.14, rot: trng() * 6.28, c: 0.95 + trng() * 0.2, w: trng() });
  }
}

function postBox(Bp, x, z, yaw) {
  cyl(Bp, x, 0.02, z, 0.05, 0.06, 0.95, 0x5a6066, 6);
  rotBox(Bp, x, 0.95, z, 0.5, 0.62, 0.42, yaw, 0xf2c218);
  rotBox(Bp, x, 1.5, z, 0.54, 0.07, 0.46, yaw, 0xd9a90e);
  rotBox(Bp, x, 1.18, z, 0.34, 0.05, 0.46, yaw, 0x2b2f34);
}
function hydrant(Bp, x, z) {
  cyl(Bp, x, 0.02, z, 0.11, 0.13, 0.62, 0xc7342c, 8);
  cyl(Bp, x, 0.62, z, 0.14, 0.14, 0.07, 0xc7342c, 8);
  cyl(Bp, x, 0.69, z, 0.06, 0.1, 0.1, 0xe8e2d6, 8);
  for (const sd of [-1, 1]) cylAxisX(Bp, x + sd * 0.17, 0.46, z, 0.055, 0.14, 0, 0xc7342c, 8);
}

// ── Hauptfunktion: verteilt alle Möbel auf einer Kachel ───────────────
// ctx: { ci, cj, Bp, Bt, Bl, roadSegs, nodes, endSegs, trng, nearHouse, flowers, tufts, stats,
//        roadIndex, plazaSites, audit }
// ok(): kein Möbel auf einer Fahrbahn (carEdge = Abstand zur Auto-Fahrbahnkante, edge = zu jeder Straße),
// nicht in einem Gebäude und nicht außerhalb der Welt.
export function addStreetProps(ctx) {
  const { Bp, Bt, roadSegs, nodes, endSegs, trng, nearHouse, flowers, tufts, stats, roadIndex, plazaSites, audit } = ctx;
  const ok = (x, z, houseMargin = 0.5, minEdge = 0.45, minAny = minEdge) =>
    Math.abs(x) < 612 && Math.abs(z) < 612 && roadIndex.carEdge(x, z) >= minEdge && roadIndex.edge(x, z) >= minAny && !nearHouse(x, z, houseMargin);
  const note = (k, x, z) => { if (audit) audit.push({ k, x, z }); };
  const inc = (k, n = 1) => { if (stats) stats[k] = (stats[k] || 0) + n; };

  // 1) Ampeln + Poller nur an Kreuzungen mit Auto-Zufahrten, außerhalb des Kreuzungskastens
  for (const nd of nodes) {
    if (!nd.car) continue;
    const arr = endSegs.get(Math.round(nd.x * 2) + '_' + Math.round(nd.z * 2));
    if (!arr || arr.length < 3) continue;
    const mains = arr.filter((sg) => sg.car && sg.w >= 6.4 && sg.len > 15);
    if (mains.length < 2) continue;
    const nr = Math.max(...arr.map((sg) => sg.w / 2)); // halbe Breite der breitesten Zufahrt
    let built = 0, first = null;
    for (const sg of mains) {
      if (built >= 2) break;
      let ux, uz;
      if (Math.abs(sg.ax - nd.x) < 0.9 && Math.abs(sg.az - nd.z) < 0.9) { ux = (sg.bx - sg.ax) / sg.len; uz = (sg.bz - sg.az) / sg.len; }
      else if (Math.abs(sg.bx - nd.x) < 0.9 && Math.abs(sg.bz - nd.z) < 0.9) { ux = (sg.ax - sg.bx) / sg.len; uz = (sg.az - sg.bz) / sg.len; }
      else continue;
      const perpX = uz, perpZ = -ux; // rechts, wenn man von der Kreuzung wegschaut
      const mx = nd.x + ux * (nr + 0.7) - perpX * (sg.w / 2 + 0.95), mz = nd.z + uz * (nr + 0.7) - perpZ * (sg.w / 2 + 0.95);
      if (!ok(mx, mz, 0.3, 0.8)) continue;
      // Arm zeigt zur Fahrbahnmitte (+perp)
      const armYaw = Math.atan2(perpZ, perpX);
      const state = (built + Math.floor(trng() * 2)) % 2;
      trafficLight(Bp, Bt, mx, mz, armYaw, Math.max(2.2, sg.w / 2 - 1.0), state);
      note('ampel', mx, mz); inc('ampeln'); built++;
      if (!first) first = { sg, ux, uz, perpX, perpZ };
    }
    // Poller am Gehweg vor dem Zebrastreifen (nur wenn dort keine andere Fahrbahn ist)
    if (built > 0 && first) {
      const { sg, ux, uz, perpX, perpZ } = first;
      for (const sd of [-1, 1]) {
        const bx = nd.x + ux * (nr + 0.55) + perpX * sd * (sg.w / 2 + 0.55);
        const bz = nd.z + uz * (nr + 0.55) + perpZ * sd * (sg.w / 2 + 0.55);
        if (!ok(bx, bz, 0.25, 0.4)) continue;
        bollard(Bp, bx, bz); note('poller', bx, bz); inc('poller');
      }
    }
  }

  // 2) Straßenmöbel entlang der Straßen: Abstand zur eigenen UND zu jeder anderen Fahrbahn
  for (const sg of roadSegs) {
    const ux = (sg.bx - sg.ax) / sg.len, uz = (sg.bz - sg.az) / sg.len;
    const nx = uz, nz = -ux; // rechts der Fahrtrichtung
    const yawAlong = Math.atan2(uz, ux);
    const pos = (t, sd, off) => [sg.ax + ux * t + nx * off * sd, sg.az + uz * t + nz * off * sd];

    // Schilder: Hauptstraßen alle ~42 m, Nebenstraßen alle ~70 m (am Fahrbahnrand)
    if (sg.w >= 5.6 && sg.len > 16) {
      const step = sg.c <= 2 ? 42 : 70;
      for (let t = 9 + trng() * 12; t < sg.len - 8; t += step + trng() * 14) {
        const sd = trng() < 0.5 ? 1 : -1;
        const [x, z] = pos(t, sd, sg.w / 2 + 1.0);
        if (!ok(x, z, 0.4, 0.6)) continue;
        const kind = Math.floor(trng() * 3);
        signPost(Bp, x, z, (trng() < 0.5 ? yawAlong : yawAlong + Math.PI) + Math.PI / 2, kind);
        note('schild', x, z); inc('schilder');
      }
    }

    // Pflanzkübel + Poller nur an Auto-Straßen (Gehweg zur Straße hin)
    if (sg.car && sg.w >= 6.4 && sg.len > 24) {
      for (let t = 16 + trng() * 10; t < sg.len - 14; t += 26 + trng() * 16) {
        if (trng() < 0.45) {
          const sd = trng() < 0.5 ? 1 : -1;
          const [x, z] = pos(t, sd, sg.w / 2 + 2.9);
          if (ok(x, z, 0.6, 1.0)) { planter(Bp, x, z, yawAlong, flowers, tufts, trng); note('kuebel', x, z); inc('pflanzkuebel'); }
        } else if (trng() < 0.35) {
          const sd = trng() < 0.5 ? 1 : -1;
          const [x, z] = pos(t, sd, sg.w / 2 + 0.62);
          if (ok(x, z, 0.3, 0.45)) { bollard(Bp, x, z); note('poller', x, z); inc('poller'); }
        }
      }
    }

    // Buswartehäuschen an Wohnstraßen (c === 2)
    if (sg.c === 2 && sg.w >= 7 && sg.len > 34 && trng() < 0.3) {
      const t = 16 + trng() * (sg.len - 32);
      const sd = trng() < 0.5 ? 1 : -1;
      const [x, z] = pos(t, sd, sg.w / 2 + 2.55);
      if (ok(x, z, 1.8, 1.6)) { busShelter(Bp, Bt, x, z, yawAlong + (sd > 0 ? 0 : Math.PI)); note('wartehaus', x, z); inc('bushaltestellen'); }
    }

    // Fahrradbügel mit parkenden Fahrrädern an Straßenrändern
    if (sg.w >= 5.6 && sg.len > 22 && trng() < 0.34) {
      const t = 12 + trng() * (sg.len - 24);
      const sd = trng() < 0.5 ? 1 : -1;
      const [x, z] = pos(t, sd, sg.w / 2 + 2.3);
      if (ok(x, z, 1.0, 1.3)) { bikeRack(Bp, x, z, yawAlong, 1 + Math.floor(trng() * 2), trng); note('fahrrad', x, z); inc('fahrradstaender'); inc('fahrraeder', 1); }
    }

    // Briefkasten / Hydrant am Gehwegrand (selten)
    if (sg.car && sg.w >= 5.6 && sg.len > 18 && trng() < 0.22) {
      const t = 8 + trng() * (sg.len - 16);
      const sd = trng() < 0.5 ? 1 : -1;
      const [x, z] = pos(t, sd, sg.w / 2 + 0.95);
      if (ok(x, z, 0.4, 0.55)) {
        if (trng() < 0.55) { postBox(Bp, x, z, yawAlong); note('briefkasten', x, z); inc('briefkaesten'); }
        else { hydrant(Bp, x, z); note('hydrant', x, z); inc('hydranten'); }
      }
    }
  }

  // 3) Litfaßsäulen an Auto-Kreuzungsecken: Winkel zwischen den Zufahrten suchen, Abstand halten
  for (const nd of nodes) {
    if (!nd.car || nd.w < 6) continue;
    const h = (Math.abs(Math.sin(nd.x * 12.9898 + nd.z * 78.233) * 43758.5453) % 1);
    if (h > 0.12) continue;
    for (let k = 0; k < 8; k++) {
      const a = h * 9.7 + k * 0.785 + 0.39, d = nd.w / 2 + 3.5;
      const x = nd.x + Math.cos(a) * d, z = nd.z + Math.sin(a) * d;
      if (!ok(x, z, 1.1, 1.5)) continue;
      adColumn(Bp, x, z, trng); note('litfass', x, z); inc('litfasssaeulen'); break;
    }
  }

  // 4) Brunnen nur auf den festen Fußgängerplätzen aus street-rules.js (nie an Auto-Kreuzungen,
  //    mindestens 4 m von jeder Autofahrbahn und 3,4 m von jedem Haus entfernt)
  for (const site of plazaSites || []) {
    if (Math.floor(site.x / 80) !== ctx.ci || Math.floor(site.z / 80) !== ctx.cj) continue;
    if (!ok(site.x, site.z, 3.4, 4.0, -100)) continue;
    fountain(Bp, site.x, site.z);
    note('brunnen', site.x, site.z);
    inc('brunnen');
  }
  return ctx.stats;
}
