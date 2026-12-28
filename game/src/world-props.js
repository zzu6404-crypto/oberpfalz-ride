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

// Ampel: Mast am rechten Fahrbahnrand, Arm quer über die Zufahrt, Kopf über der Fahrspur.
// travelYaw = Fahrtrichtung der Autos, die die Ampel sehen (lokale X = (cos, sin)); die Lampen schauen ihnen entgegen.
function trafficLight(Bp, Bt, x, z, travelYaw, armLen, state = 0) {
  const tx = Math.cos(travelYaw), tz = Math.sin(travelYaw); // Fahrtrichtung der Autos
  const lx = tz, lz = -tx;                                   // links davon = Arm-Richtung über die Straße
  const leftYaw = Math.atan2(lz, lx);
  cyl(Bp, x, 0.05, z, 0.09, 0.11, 5.4, 0x33373c, 8);
  cyl(Bp, x, 0.05, z, 0.2, 0.24, 0.28, 0x2b2f34, 8);
  // Arm über die Fahrspur
  rotBox(Bp, x + lx * (armLen / 2), 5.25, z + lz * (armLen / 2), armLen, 0.11, 0.11, leftYaw, 0x33373c);
  const reach = Math.max(1.3, armLen - 0.15);
  const hx = x + lx * reach, hz = z + lz * reach;
  // Kopf: 0,3 m tief längs der Fahrt, 0,46 m breit quer, 1,12 m hoch (rotBox-y = Unterkante)
  const headY = 4.02;
  rotBox(Bp, hx, headY, hz, 0.3, 1.12, 0.46, travelYaw, 0x1f2327);
  rotBox(Bp, hx, headY + 1.12, hz, 0.36, 0.07, 0.52, travelYaw, 0x14171a);
  // Lampen auf der Seite, die zum ankommenden Verkehr zeigt (Blickrichtung -travel)
  const fx = hx - tx * 0.17, fz = hz - tz * 0.17;
  const cols = state === 1 ? [0xff3b2f, 0x4a3512, 0x123f1e] : [0x4a1512, 0x4a3512, 0x3cff7a];
  for (let i = 0; i < 3; i++) {
    const ly = headY + 0.88 - i * 0.33;
    const rgbv = rgb(cols[i]);
    const w = 0.15;
    quad(Bt,
      [fx - lx * w, ly - 0.11, fz - lz * w],
      [fx + lx * w, ly - 0.11, fz + lz * w],
      [fx + lx * w, ly + 0.11, fz + lz * w],
      [fx - lx * w, ly + 0.11, fz - lz * w], -tx, 0, -tz, UV4, rgbv);
    // Schirm über der Lampe
    rotBox(Bp, fx - tx * 0.05, ly + 0.14, fz - tz * 0.05, 0.32, 0.03, 0.3, travelYaw, 0x14171a);
  }
  // Fußgängerampel am Mast (kleiner Kasten auf 2,3 m, quer zur Fahrtrichtung)
  const mYaw = travelYaw + Math.PI / 2;
  rotBox(Bp, x + tx * 0.22, 2.3, z + tz * 0.22, 0.2, 0.52, 0.3, mYaw, 0x1f2327);
  rotBox(Bt, x + tx * 0.22, 2.38, z + tz * 0.22, 0.16, 0.3, 0.34, mYaw, state === 1 ? 0x3cff6a : 0xff3b2f);
}

// Vorfahrt gewähren (weißes Dreieck mit rotem Rand, Spitze nach unten) oder Stopp (rotes Achteck mit weißem Balken).
// travelYaw = Fahrtrichtung der Autos, die das Schild sehen; das Schild steht rechts und schaut ihnen entgegen.
function prioritySign(Bp, x, z, travelYaw, stop) {
  cyl(Bp, x, 0.02, z, 0.035, 0.045, 2.45, 0x7d848b, 6);
  const tx = Math.cos(travelYaw), tz = Math.sin(travelYaw);
  const fx = -tx, fz = -tz;   // Blickrichtung des Schildes (entgegen der Fahrt)
  const rx = -fz, rz = fx;    // quer dazu = Schildbreite
  const cx = x + fx * 0.05, cz = z + fz * 0.05, cy = 2.02;
  const P = (a, b, front = 0) => [cx + rx * a + fx * front, cy + b, cz + rz * a + fz * front];
  const red = rgb(0xc81e1e), white = rgb(0xf2f0ec);
  if (stop) {
    // Achteck (rot) mit weißem Balken in der Mitte
    const R = 0.36, n = 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + Math.PI / 8, a1 = ((i + 1) / n) * Math.PI * 2 + Math.PI / 8;
      tri(Bp, P(0, 0), P(Math.cos(a0) * R, Math.sin(a0) * R), P(Math.cos(a1) * R, Math.sin(a1) * R), fx, 0, fz, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], red);
    }
    quad(Bp, P(-0.24, 0.075, 0.012), P(0.24, 0.075, 0.012), P(0.24, -0.075, 0.012), P(-0.24, -0.075, 0.012), fx, 0, fz, UV4, white);
  } else {
    // Dreieck mit Spitze nach unten: roter Rand, weißer Kern
    const triAt = (s, front, col) => {
      tri(Bp, P(-0.37 * s, 0.30 * s + 0.02, front), P(0.37 * s, 0.30 * s + 0.02, front), P(0, -0.36 * s + 0.02, front), fx, 0, fz, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], col);
    };
    triAt(1.0, 0, red);
    triAt(0.66, 0.012, white);
  }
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

// Brunnen (achteckiges Becken, Wasser, Säule mit Schale); s = Größenfaktor (echte OSM-Brunnen sind oft kleiner)
function fountain(Bp, x, z, s = 1) {
  cyl(Bp, x, 0.02, z, 2.25 * s, 2.35 * s, 0.52 * s, 0xb9b3a6, 8);
  cyl(Bp, x, 0.52 * s, z, 2.45 * s, 2.45 * s, 0.1 * s, 0xc9c3b6, 8);
  discFlat(Bp, x, 0.56 * s, z, 2.05 * s, 0x3f93c9, 16);
  discFlat(Bp, x, 0.575 * s, z, 1.6 * s, 0x5fb2e0, 14);
  cyl(Bp, x, 0.5 * s, z, 0.28 * s, 0.4 * s, 1.5 * s, 0xa8a294, 10);
  cyl(Bp, x, 1.95 * s, z, 0.85 * s, 0.25 * s, 0.28 * s, 0xb9b3a6, 12);
  discFlat(Bp, x, 2.19 * s, z, 0.7 * s, 0x5fb2e0, 12);
  cyl(Bp, x, 2.1 * s, z, 0.09 * s, 0.12 * s, 0.75 * s, 0xbfd9ea, 6);
  cyl(Bp, x, 2.8 * s, z, 0.02 * s, 0.1 * s, 0.35 * s, 0xd9ecf6, 6);
}

// ── Echte Straßenmöbel aus OpenStreetMap (city-props.js) ────────────────
const localPt = (x, z, yaw, lx, lz) => [x + Math.cos(yaw) * lx - Math.sin(yaw) * lz, z + Math.sin(yaw) * lx + Math.cos(yaw) * lz];

// Bank: Sitzfläche 1,8 m entlang lokaler X, Rückenlehne bei lokal -Z, Sitzende schauen nach lokal +Z
function bench(Bp, x, z, yaw, backrest = true) {
  const wood = 0x8a5a34, wood2 = 0x9c6b42, metal = 0x2f3439;
  for (let i = 0; i < 3; i++) {
    const [px, pz] = localPt(x, z, yaw, 0, -0.16 + i * 0.16);
    rotBox(Bp, px, 0.43, pz, 1.8, 0.045, 0.13, yaw, i % 2 ? wood2 : wood);
  }
  for (const lx of [-0.72, 0.72]) { const [px, pz] = localPt(x, z, yaw, lx, 0); rotBox(Bp, px, 0.02, pz, 0.07, 0.42, 0.44, yaw, metal); }
  if (backrest) {
    for (let i = 0; i < 2; i++) {
      const [px, pz] = localPt(x, z, yaw, 0, -0.25);
      rotBox(Bp, px, 0.56 + i * 0.19, pz, 1.8, 0.13, 0.045, yaw, i % 2 ? wood : wood2);
    }
    for (const lx of [-0.72, 0.72]) { const [px, pz] = localPt(x, z, yaw, lx, -0.25); rotBox(Bp, px, 0.45, pz, 0.06, 0.5, 0.06, yaw, metal); }
  }
}

// Abfallkorb: runder grüner Korb auf Pfosten
function wasteBin(Bp, x, z) {
  cyl(Bp, x, 0.02, z, 0.05, 0.06, 0.6, 0x3a4047, 6);
  cyl(Bp, x, 0.55, z, 0.24, 0.2, 0.52, 0x2f5a3a, 10);
  cyl(Bp, x, 1.07, z, 0.27, 0.26, 0.06, 0x22262b, 10);
}

// Infotafel / Wanderwegweiser / Stele (detail: board, map, guidepost, stele, tactile_model)
function infoBoard(Bp, x, z, yaw, detail) {
  if (detail === 'guidepost') {
    cyl(Bp, x, 0.02, z, 0.045, 0.055, 2.7, 0x5c6268, 6);
    const cols = [0xd8b23a, 0x3d8a55, 0x3a6ea8];
    for (let i = 0; i < 3; i++) {
      const a = yaw + i * 2.2;
      rotBox(Bp, x + Math.cos(a) * 0.42, 2.02 + i * 0.2, z + Math.sin(a) * 0.42, 0.84, 0.15, 0.035, a, cols[i]);
    }
    return;
  }
  if (detail === 'stele' || detail === 'tactile_model') {
    rotBox(Bp, x, 0.02, z, 0.72, 0.9, 0.34, yaw, 0x6f6a62);
    rotBox(Bp, x, 0.92, z, 0.9, 0.72, 0.1, yaw, 0x3d4a3f);
    const [fx, fz] = localPt(x, z, yaw, 0, 0.06);
    rotBox(Bp, fx, 1.02, fz, 0.78, 0.5, 0.04, yaw, 0xd8cfae);
    return;
  }
  const hw = detail === 'map' ? 1.15 : 0.95, hh = detail === 'map' ? 0.85 : 0.65;
  for (const lx of [-hw * 0.38, hw * 0.38]) { const [px, pz] = localPt(x, z, yaw, lx, 0); cyl(Bp, px, 0.02, pz, 0.04, 0.05, 1.55, 0x4e555d, 6); }
  rotBox(Bp, x, 1.12, z, hw, hh, 0.07, yaw, 0x2f4a3f);
  const [fx, fz] = localPt(x, z, yaw, 0, 0.045);
  rotBox(Bp, fx, 1.17, fz, hw - 0.12, hh - 0.12, 0.03, yaw, 0xe8e2cf);
  rotBox(Bp, x, 1.12 + hh, z, hw + 0.1, 0.06, 0.22, yaw, 0x26332c);
}

// Kunstwerk im öffentlichen Raum: Sockel + Statue, Büste oder abstrakte Skulptur
function artwork(Bp, x, z, yaw, detail) {
  rotBox(Bp, x, 0.02, z, 0.85, 0.55, 0.85, yaw, 0x8f8b82);
  rotBox(Bp, x, 0.57, z, 0.95, 0.08, 0.95, yaw, 0x9c988e);
  if (detail === 'bust') {
    rotBox(Bp, x, 0.65, z, 0.5, 0.2, 0.4, yaw, 0x6b5a48);
    cyl(Bp, x, 0.85, z, 0.2, 0.26, 0.35, 0x6b5a48, 8);
    cyl(Bp, x, 1.2, z, 0.14, 0.16, 0.3, 0x7a6852, 8);
    return;
  }
  if (detail === 'statue') {
    cyl(Bp, x, 0.65, z, 0.16, 0.24, 0.75, 0x5f6a62, 8);
    cyl(Bp, x, 1.4, z, 0.24, 0.2, 0.9, 0x5f6a62, 8);
    cyl(Bp, x, 2.3, z, 0.13, 0.15, 0.34, 0x6b756c, 8);
    for (const sd of [-1, 1]) cylAxisX(Bp, x + Math.cos(yaw) * sd * 0.12, 1.35, z + Math.sin(yaw) * sd * 0.12, 0.055, 0.5, yaw + Math.PI / 2 + sd * 0.4, 0x5f6a62, 6);
    return;
  }
  rotBox(Bp, x, 0.65, z, 0.42, 0.9, 0.42, yaw + 0.6, 0x6f7f8c);
  rotBox(Bp, x, 1.55, z, 0.7, 0.18, 0.3, yaw - 0.4, 0xb4a48a);
  cylAxisX(Bp, x, 1.95, z, 0.34, 0.16, yaw + 1.1, 0x8a9aa6, 12);
  cyl(Bp, x, 1.72, z, 0.05, 0.08, 0.55, 0x4e555d, 6);
}

// Denkmal / Gedenkstein / Gedenktafel
function memorial(Bp, x, z, yaw, detail) {
  if (detail === 'plaque') {
    cyl(Bp, x, 0.02, z, 0.04, 0.05, 1.3, 0x3a3f45, 6);
    const [fx, fz] = localPt(x, z, yaw, 0, 0.05);
    rotBox(Bp, fx, 0.7, fz, 0.6, 0.45, 0.06, yaw, 0x4a4034);
    const [gx, gz] = localPt(x, z, yaw, 0, 0.085);
    rotBox(Bp, gx, 0.75, gz, 0.5, 0.3, 0.03, yaw, 0xb89a5a);
    return;
  }
  rotBox(Bp, x, 0.02, z, 0.9, 0.22, 0.7, yaw, 0x7d786f);
  rotBox(Bp, x, 0.24, z, 0.64, 1.05, 0.42, yaw, 0x8f8a80);
  const [fx, fz] = localPt(x, z, yaw, 0, 0.22);
  rotBox(Bp, fx, 0.72, fz, 0.38, 0.3, 0.03, yaw, 0xb0a074);
  if (detail.includes('statue')) {
    rotBox(Bp, x, 1.3, z, 0.12, 0.55, 0.12, yaw, 0x6e6a62);
    rotBox(Bp, x, 1.55, z, 0.34, 0.1, 0.1, yaw, 0x6e6a62);
  }
}

// Trinkbrunnen: Säule mit Schale und Wasserstrahl
function drinkingFountain(Bp, x, z, yaw) {
  cyl(Bp, x, 0.02, z, 0.26, 0.3, 0.75, 0x8d9096, 10);
  const [bx, bz] = localPt(x, z, yaw, 0, 0.3);
  cyl(Bp, bx, 0.72, bz, 0.36, 0.3, 0.18, 0x9a9da2, 12);
  discFlat(Bp, bx, 0.86, bz, 0.29, 0x6fb6de, 12);
  cyl(Bp, bx, 0.9, bz, 0.035, 0.04, 0.3, 0x7a6a52, 6);
  const [tx, tz] = localPt(x, z, yaw, 0, 0.52);
  rotBox(Bp, tx, 1.1, tz, 0.05, 0.05, 0.22, yaw, 0x7a6a52);
}

// Haltestellenschild (grün mit gelbem H), wenn kein Wartehäuschen Platz hat
function busStopSign(Bp, x, z, yaw) {
  cyl(Bp, x, 0.02, z, 0.04, 0.045, 2.9, 0x7d848b, 6);
  rotBox(Bp, x, 2.45, z, 0.62, 0.62, 0.05, yaw, 0x1d8a4e);
  const [fx, fz] = localPt(x, z, yaw, 0, 0.035);
  rotBox(Bp, fx, 2.58, fz, 0.34, 0.12, 0.03, yaw, 0xf2c94a);
  rotBox(Bp, fx, 2.43, fz, 0.12, 0.34, 0.03, yaw, 0xf2c94a);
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
  const realProps = ctx.realProps || [];
  const realNear = (kind, x, z, r) => realProps.some((p) => p.kind === kind && Math.hypot(p.x - x, p.z - z) < r);
  const ok = (x, z, houseMargin = 0.5, minEdge = 0.45, minAny = minEdge) =>
    Math.abs(x) < 612 && Math.abs(z) < 612 && roadIndex.carEdge(x, z) >= minEdge && roadIndex.edge(x, z) >= minAny && !nearHouse(x, z, houseMargin);
  const note = (k, x, z) => { if (audit) audit.push({ k, x, z }); };
  const inc = (k, n = 1) => { if (stats) stats[k] = (stats[k] || 0) + n; };

  // 1) Echte Ampeln und Vorfahrt-Schilder aus OpenStreetMap (city-traffic.js).
  //    Ampeln stehen nur dort, wo OSM welche kennt (highway=traffic_signals). Alle anderen Kreuzungen
  //    haben keine Ampel (z. B. rechts vor links) – vorher stand an jeder großen Kreuzung eine erfundene.
  const realSignals = ctx.realSignals || [];
  const realPriority = ctx.realPriority || [];
  const cell = ctx.cell || null; // { x0, x1, z0, z1 }: jedes Schild gehört genau einer Kachel
  const inCell = (x, z) => !cell || (x >= cell.x0 && x < cell.x1 && z >= cell.z0 && z < cell.z1);
  // Mast am rechten Fahrbahnrand suchen: von der Fahrspurmitte nach rechts, bis der Platz frei ist
  // (neben der Fahrbahn, nicht auf einer anderen Straße, nicht im Haus). Die Suche hängt nicht von der
  // Kachel ab, damit jedes Schild in derselben Kachel landet und nur einmal gebaut wird.
  const findMast = (sg, yaw, d0, d1) => {
    const tx = Math.cos(yaw), tz = Math.sin(yaw);
    const rx = -tz, rz = tx; // rechte Straßenseite aus Sicht der ankommenden Autos
    for (let d = d0; d <= d1 + 0.01; d += 0.3) {
      const mx = sg.x + rx * d, mz = sg.z + rz * d;
      if (Math.abs(mx) >= 612 || Math.abs(mz) >= 612) continue;
      if (roadIndex.carEdge(mx, mz) < 0.35 || roadIndex.edge(mx, mz) < 0.2 || nearHouse(mx, mz, 0.2)) continue;
      return { mx, mz, d };
    }
    return null;
  };
  for (let si = 0; si < realSignals.length; si++) {
    const sg = realSignals[si];
    const yaw = (sg.dir * Math.PI) / 180;
    const m = findMast(sg, yaw, 1.6, 9.0);
    if (!m || !inCell(m.mx, m.mz)) continue;
    trafficLight(Bp, Bt, m.mx, m.mz, yaw, Math.min(6.2, Math.max(2.0, m.d - 0.2)), si % 2);
    note('ampel', m.mx, m.mz); inc('ampeln');
  }
  for (const sg of realPriority) {
    const yaw = (sg.dir * Math.PI) / 180;
    const m = findMast(sg, yaw, 1.4, 8.0);
    if (!m || !inCell(m.mx, m.mz)) continue;
    prioritySign(Bp, m.mx, m.mz, yaw, sg.kind === 's');
    note('vorfahrt', m.mx, m.mz); inc('vorfahrt');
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

    // Buswartehäuschen an Wohnstraßen (c === 2) – nicht dort, wo eine echte Haltestelle aus OSM steht
    if (sg.c === 2 && sg.w >= 7 && sg.len > 34 && trng() < 0.3) {
      const t = 16 + trng() * (sg.len - 32);
      const sd = trng() < 0.5 ? 1 : -1;
      const [x, z] = pos(t, sd, sg.w / 2 + 2.55);
      if (ok(x, z, 1.8, 1.6) && !realNear('s', x, z, 16)) { busShelter(Bp, Bt, x, z, yawAlong + (sd > 0 ? 0 : Math.PI)); note('wartehaus', x, z); inc('bushaltestellen'); }
    }

    // Fahrradbügel mit parkenden Fahrrädern an Straßenrändern (nicht neben echten OSM-Ständern)
    if (sg.w >= 5.6 && sg.len > 22 && trng() < 0.34) {
      const t = 12 + trng() * (sg.len - 24);
      const sd = trng() < 0.5 ? 1 : -1;
      const [x, z] = pos(t, sd, sg.w / 2 + 2.3);
      if (ok(x, z, 1.0, 1.3) && !realNear('r', x, z, 9)) { bikeRack(Bp, x, z, yawAlong, 1 + Math.floor(trng() * 2), trng); note('fahrrad', x, z); inc('fahrradstaender'); inc('fahrraeder', 1); }
    }

    // Briefkasten / Hydrant am Gehwegrand (selten) – echte OSM-Standorte haben Vorrang
    if (sg.car && sg.w >= 5.6 && sg.len > 18 && trng() < 0.22) {
      const t = 8 + trng() * (sg.len - 16);
      const sd = trng() < 0.5 ? 1 : -1;
      const [x, z] = pos(t, sd, sg.w / 2 + 0.95);
      if (ok(x, z, 0.4, 0.55)) {
        if (trng() < 0.55) { if (!realNear('p', x, z, 7)) { postBox(Bp, x, z, yawAlong); note('briefkasten', x, z); inc('briefkaesten'); } }
        else if (!realNear('h', x, z, 7)) { hydrant(Bp, x, z); note('hydrant', x, z); inc('hydranten'); }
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
    if (realNear('f', site.x, site.z, 16)) continue; // dort steht schon ein echter OSM-Brunnen
    fountain(Bp, site.x, site.z);
    note('brunnen', site.x, site.z);
    inc('brunnen');
  }

  // 5) Echte Straßenmöbel, Brunnen, Kunst und Denkmäler aus OpenStreetMap (city-props.js)
  for (const rp of realProps) {
    const { x, z, kind, detail } = rp;
    const yaw = (rp.yaw * Math.PI) / 180;
    if (kind === 'f') {
      if (detail === 'splash_pad' || detail === 'splashpad') continue;
      if (ok(x, z, 1.2, 3.6)) { fountain(Bp, x, z, 0.7); note('brunnen', x, z); inc('brunnen'); }
    } else if (kind === 'b') {
      if (ok(x, z, 0.35, 0.55)) { bench(Bp, x, z, yaw, detail !== 'noback'); note('bank', x, z); inc('baenke'); }
    } else if (kind === 'w') {
      if (ok(x, z, 0.3, 0.5)) { wasteBin(Bp, x, z); note('abfallkorb', x, z); inc('abfallkoerbe'); }
    } else if (kind === 'i') {
      if (detail === 'office') continue;
      if (ok(x, z, 0.4, 0.6)) { infoBoard(Bp, x, z, yaw, detail); note('tafel', x, z); inc('infotafeln'); }
    } else if (kind === 'a') {
      if (detail === 'graffiti' || detail === 'mural' || detail === 'relief') continue; // Wandkunst, kein freistehendes Objekt
      if (ok(x, z, 0.6, 0.8)) { artwork(Bp, x, z, yaw, detail); note('kunst', x, z); inc('kunstwerke'); }
    } else if (kind === 'm') {
      if (ok(x, z, 0.6, 0.8)) { memorial(Bp, x, z, yaw, detail); note('denkmal', x, z); inc('denkmaeler'); }
    } else if (kind === 'r') {
      if (ok(x, z, 1.0, 1.3)) { bikeRack(Bp, x, z, yaw, 1 + Math.floor(trng() * 3), trng); note('fahrrad', x, z); inc('fahrradstaender'); inc('fahrraeder'); }
    } else if (kind === 's') {
      if (ok(x, z, 1.5, 0.9)) {
        busStopSign(Bp, x, z, yaw + Math.PI); note('haltestelle', x, z); inc('bushaltestellen');
        const [sx, sz] = localPt(x, z, yaw, 2.6, 0);
        if (detail === 'shelter' && ok(sx, sz, 1.9, 1.6)) { busShelter(Bp, Bt, sx, sz, yaw + Math.PI / 2); note('wartehaus', sx, sz); }
      }
    } else if (kind === 'h') {
      if (ok(x, z, 0.35, 0.5)) { hydrant(Bp, x, z); note('hydrant', x, z); inc('hydranten'); }
    } else if (kind === 'p') {
      if (ok(x, z, 0.35, 0.55)) { postBox(Bp, x, z, yaw); note('briefkasten', x, z); inc('briefkaesten'); }
    } else if (kind === 'd') {
      if (ok(x, z, 0.4, 0.9)) { drinkingFountain(Bp, x, z, yaw); note('trinkbrunnen', x, z); inc('trinkbrunnen'); }
    }
  }
  return ctx.stats;
}
