// Oberpfalz Ride – Bilder einer Kachel aus dem freigegebenen Export.
// Kleiner Software-Rasterizer (kein Browser, kein GPU): perspektivische Kamera, Z-Puffer, flache Farben.
// Quelle: tiles/<TILE>/export/extract.json + tiles/<TILE>/export/mesh.json (nur wenn das Gate bestanden hat).
// Aufruf: node tools/tiles/render-tile.mjs --tile T0002   → tiles/T0002/bilder/*.png   (Standard: T0001)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { tileFromArgv, assertFixedBounds } from './grid.mjs';

const ARGV = process.argv.slice(2);
const ONLY = ARGV.filter((a, i) => a !== '--tile' && ARGV[i - 1] !== '--tile');
const TILE = tileFromArgv(ARGV);
const B = TILE.bounds;
assertFixedBounds(TILE.tileId, B);

const EXPORT_DIR = new URL(`../../tiles/${TILE.tileId}/export/`, import.meta.url);
const OUT_DIR = new URL(`../../tiles/${TILE.tileId}/bilder/`, import.meta.url);
const gate = JSON.parse(fs.readFileSync(new URL('gate-report.json', EXPORT_DIR), 'utf8'));
if (!gate.passed || !gate.exported) throw new Error('Diff-Gate hat den Export nicht freigegeben – keine Bilder.');
const extract = JSON.parse(fs.readFileSync(new URL('extract.json', EXPORT_DIR), 'utf8'));
const mesh = JSON.parse(fs.readFileSync(new URL('mesh.json', EXPORT_DIR), 'utf8'));

// ── Farben (flach, von oben beleuchtet) ─────────────────────────────────
// Sonne: schräg von Südosten (x+, z+), damit die Schützenstraße von der Kamera her gut Licht hat.
const LIGHT = norm([-0.35, 0.78, 0.52]);
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function hex(h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }
const STYLE_COL = {
  h: hex(0xd9c7a3), // Wohnhaus-Lod2-Stil: heller Putz
  m: hex(0xc9c6bd), // moderner Block
  c: hex(0xbfc3c6), // Gewerbe
  k: hex(0xe3d7bd), // Kirche
  s: hex(0x9a9a94), // Schuppen / Garage
};
const GROUND = hex(0x7d8a5a); // Boden der Kachel (Grün)
const ROAD = hex(0x55585c);
const SIDEWALK = hex(0xb3aea3);
const BORDER = [0.1, 0.1, 0.1];

// ── PNG schreiben ───────────────────────────────────────────────────────
function crc32(buf) {
  let c, table = crc32.table;
  if (!table) { table = crc32.table = new Int32Array(256); for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c; } }
  c = -1; for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function writePng(path, w, h, rgb) {
  const stride = w * 3, raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (stride + 1)] = 0; rgb.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(path, png);
}

// ── Kamera + Rasterizer ─────────────────────────────────────────────────
function camera(eye, target, fovDeg, W, H) {
  const f = norm([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const r = norm([f[2] * 0 - f[1] * 0 + (f[2] * 0), f[2] * 0 + f[0] * 0, 0].map(() => 0)); // Platzhalter, unten richtig
  const right = norm([-(f[2]), 0, f[0]]); // rechts (x/z-Ebene)
  // up = right × f (rechtshändig: r × f)
  const up = norm([right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]]);
  void r;
  const focal = (H / 2) / Math.tan((fovDeg * Math.PI / 180) / 2);
  return { eye, f, right, up, focal, W, H, near: 0.3 };
}
function project(cam, p) {
  const dx = p[0] - cam.eye[0], dy = p[1] - cam.eye[1], dz = p[2] - cam.eye[2];
  const zc = dx * cam.f[0] + dy * cam.f[1] + dz * cam.f[2];
  const xc = dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2];
  const yc = dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2];
  return { xc, yc, zc };
}

function render(cam, triangles, skyTop, skyBot) {
  const { W, H } = cam;
  const rgb = Buffer.alloc(W * H * 3), zbuf = new Float32Array(W * H).fill(Infinity);
  // Himmel
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1), c = [skyTop[0] + (skyBot[0] - skyTop[0]) * t, skyTop[1] + (skyBot[1] - skyTop[1]) * t, skyTop[2] + (skyBot[2] - skyTop[2]) * t];
    const r8 = Math.round(c[0] * 255), g8 = Math.round(c[1] * 255), b8 = Math.round(c[2] * 255);
    for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; rgb[i] = r8; rgb[i + 1] = g8; rgb[i + 2] = b8; }
  }
  for (const tri of triangles) {
    // Clip gegen near-Ebene (zc > near)
    let poly = tri.v.map((p) => ({ ...project(cam, p), col: tri.col }));
    const clipped = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const ain = a.zc > cam.near, bin = b.zc > cam.near;
      if (ain) clipped.push(a);
      if (ain !== bin) {
        const t = (cam.near - a.zc) / (b.zc - a.zc);
        clipped.push({ xc: a.xc + (b.xc - a.xc) * t, yc: a.yc + (b.yc - a.yc) * t, zc: cam.near, col: a.col });
      }
    }
    if (clipped.length < 3) continue;
    const scr = clipped.map((p) => ({ x: W / 2 + (p.xc / p.zc) * cam.focal, y: H / 2 - (p.yc / p.zc) * cam.focal, z: p.zc }));
    // Backface: Fläche zeigt von der Kamera weg? Über die Bildschirm-Orientierung prüfen.
    const area2 = (scr[1].x - scr[0].x) * (scr[2].y - scr[0].y) - (scr[2].x - scr[0].x) * (scr[1].y - scr[0].y);
    if (Math.abs(area2) < 1e-9) continue;
    // Licht: Flächennormale aus den Weltpunkten
    const a0 = tri.v[0], a1 = tri.v[1], a2 = tri.v[2];
    const u = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], v = [a2[0] - a0[0], a2[1] - a0[1], a2[2] - a0[2]];
    let n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    // Falls die Normale von der Kamera wegzeigt (Rückseite), umdrehen – die Layermeshes haben ihre eigene Orientierung
    const toCam = [cam.eye[0] - a0[0], cam.eye[1] - a0[1], cam.eye[2] - a0[2]];
    if (n[0] * toCam[0] + n[1] * toCam[1] + n[2] * toCam[2] < 0) n = [-n[0], -n[1], -n[2]];
    const lam = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const shade = 0.42 + 0.58 * lam;
    const col = [Math.min(1, tri.col[0] * shade), Math.min(1, tri.col[1] * shade), Math.min(1, tri.col[2] * shade)];
    for (let k = 1; k + 1 < scr.length; k++) rasterTri(scr[0], scr[k], scr[k + 1], col, rgb, zbuf, W, H);
  }
  return rgb;
}
function rasterTri(p0, p1, p2, col, rgb, zbuf, W, H) {
  const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x))), maxX = Math.min(W - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x)));
  const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y))), maxY = Math.min(H - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)));
  const den = (p1.y - p2.y) * (p0.x - p2.x) + (p2.x - p1.x) * (p0.y - p2.y);
  if (Math.abs(den) < 1e-12) return;
  const r8 = Math.round(col[0] * 255), g8 = Math.round(col[1] * 255), b8 = Math.round(col[2] * 255);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((p1.y - p2.y) * (px - p2.x) + (p2.x - p1.x) * (py - p2.y)) / den;
      const w1 = ((p2.y - p0.y) * (px - p2.x) + (p0.x - p2.x) * (py - p2.y)) / den;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-9 || w1 < -1e-9 || w2 < -1e-9) continue;
      const z = 1 / (w0 / p0.z + w1 / p1.z + w2 / p2.z);
      const i = y * W + x;
      if (z >= zbuf[i]) continue;
      zbuf[i] = z;
      rgb[i * 3] = r8; rgb[i * 3 + 1] = g8; rgb[i * 3 + 2] = b8;
    }
  }
}

// ── Szene aus dem Export bauen ──────────────────────────────────────────
const triangles = [];
const styleBld = new Map();
for (const b of extract.buildings) styleBld.set(b.id, b);

// Boden: Kachel-Grundfläche (100 x 100 m)
function quadXZ(x0, z0, x1, z1, y, col) {
  return [
    { v: [[x0, y, z0], [x1, y, z0], [x1, y, z1]], col }, { v: [[x0, y, z0], [x1, y, z1], [x0, y, z1]], col },
  ];
}
triangles.push(...quadXZ(B.xMin, B.zMin, B.xMax, B.zMax, 0, GROUND));

// Fahrbahn- und Gehweg-Layer (Dreiecke, y aus dem Mesh)
for (const surf of mesh.layers.sidewalk.surfaces) for (let t = 0; t < surf.indices.length; t += 3) {
  const v = [0, 1, 2].map((k) => { const i = surf.indices[t + k] * 3; return [surf.positions[i], surf.positions[i + 1], surf.positions[i + 2]]; });
  triangles.push({ v, col: SIDEWALK });
}
for (const surf of mesh.layers.road.surfaces) for (let t = 0; t < surf.indices.length; t += 3) {
  const v = [0, 1, 2].map((k) => { const i = surf.indices[t + k] * 3; return [surf.positions[i], surf.positions[i + 1], surf.positions[i + 2]]; });
  triangles.push({ v, col: ROAD });
}
// Gebäude: Einzel-Meshes. Seiten und Dach aus der Grundfarbe des Stils (flache Farbe, keine Textur).
for (const m of mesh.meshes) {
  const b = styleBld.get(m.buildingId);
  const base = STYLE_COL[b.style] || STYLE_COL.h;
  for (let t = 0; t < m.indices.length; t += 3) {
    const v = [0, 1, 2].map((k) => { const i = m.indices[t + k] * 3; return [m.positions[i], m.positions[i + 1], m.positions[i + 2]]; });
    const cy = (v[0][1] + v[1][1] + v[2][1]) / 3;
    if (cy < 0.05) continue; // Bodenfläche unsichtbar
    const isRoof = Math.abs(cy - m.heightM) < 0.05;
    triangles.push({ v, col: isRoof ? base.map((c) => c * 0.82) : base });
  }
}
// Kachel-Rahmen (dünne Linien als Flächen auf dem Boden)
const frameCol = BORDER;
for (const [ax, az, bx, bz] of [[B.xMin, B.zMin, B.xMax, B.zMin], [B.xMax, B.zMin, B.xMax, B.zMax], [B.xMax, B.zMax, B.xMin, B.zMax], [B.xMin, B.zMax, B.xMin, B.zMin]]) {
  const t = 0.25, y = 0.06, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = -dz / l * t, nz = dx / l * t;
  triangles.push({ v: [[ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz]], col: frameCol }, { v: [[ax + nx, y, az + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz]], col: frameCol });
}

// ── Kameras ─────────────────────────────────────────────────────────────
// Schützenstraße läuft von (−20, 50) nach (27, −34): Richtung (0,55, −0,83).
// Kameras stehen auf der Straße, schauen entlang oder quer.
const STD_SHOTS = [
  { file: '01-schuetzenstrasse-von-sued.png', eye: [31, 1.75, -42], target: [5, 4.0, 4], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
  { file: '02-schuetzenstrasse-zurueck.png', eye: [-14, 1.75, 44], target: [8, 3.5, -8], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
  { file: '03-draufsicht.png', eye: [0, 150, 70], target: [0, 0, 0], fov: 42, sky: ['#dfe7ec', '#dfe7ec'] },
];
// Zusatzansichten von schräg oben auf die Schützenstraße (nur mit --mehr).
// Mitte der Straße bei (17, −20); Kamera-Westseite x−, Ostseite x+.
const MORE_SHOTS = [
  { file: '04-schuetzenstrasse-schraeg-von-ost.png', eye: [-8, 44, 70], target: [8, 0, -8], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
  { file: '05-schuetzenstrasse-schraeg-von-west.png', eye: [-70, 44, -30], target: [12, 0, -4], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
];

const TILE_SHOTS = {
  T0001: { std: STD_SHOTS, more: MORE_SHOTS },
  T0002: {
    // Hallstraße läuft von (96, 50) über (105, 34) und (131, −9) nach (150, −47).
    // Kameras stehen auf der Straßenmitte (halbe Breite 4 m), nicht am Fahrbahnrand.
    std: [
      { file: '01-hallstrasse-von-sued.png', eye: [99.6, 1.75, 44], target: [117, 4.5, 15], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '02-hallstrasse-zurueck.png', eye: [138.5, 1.75, -24], target: [112, 4.0, 18], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '03-draufsicht.png', eye: [100, 160, 55], target: [100, 0, 0], fov: 42, sky: ['#dfe7ec', '#dfe7ec'] },
    ],
    more: [
      { file: '04-hallstrasse-schraeg-von-ost.png', eye: [158, 46, 50], target: [112, 0, 2], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
      { file: '05-hallstrasse-schraeg-von-west.png', eye: [42, 46, -34], target: [116, 0, 6], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
      { file: '06-hallgasse-zur-hallstrasse.png', eye: [101, 1.75, -25], target: [125, 4.0, -6], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
    ],
  },
  T0003: {
    // Ingolstädter Straße (Westseite, N-S), Regensburger Straße (SW-NO) und Weinberger Straße treffen sich.
    std: [
      { file: '01-ingolstaedter-von-sued.png', eye: [184, 1.75, 40], target: [187, 4.5, 4], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '02-ingolstaedter-zurueck.png', eye: [188.5, 1.75, -30], target: [182, 4.0, 12], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '03-draufsicht.png', eye: [200, 175, 75], target: [200, 0, -2], fov: 42, sky: ['#dfe7ec', '#dfe7ec'] },
    ],
    more: [
      { file: '04-regensburger-zur-kreuzung.png', eye: [228, 1.75, 9], target: [204, 4.0, -24], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '05-weinberger-schraeg.png', eye: [246, 42, -74], target: [206, 0, -28], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
      { file: '06-ingolstaedter-schraeg-von-ost.png', eye: [262, 46, 58], target: [200, 0, -12], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
    ],
  },
  T0004: {
    // Feldstraße (273,50 → 333,−45), Weinberger Straße (250,−34 → 350,7), Lährer Weg (333,50 → 299,22).
    std: [
      { file: '01-feldstrasse-von-sued.png', eye: [279.8, 1.75, 44], target: [305, 4.5, 14], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '02-feldstrasse-zurueck.png', eye: [322, 1.75, -13], target: [300, 4.0, 18], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '03-draufsicht.png', eye: [300, 165, 65], target: [300, 0, 0], fov: 42, sky: ['#dfe7ec', '#dfe7ec'] },
    ],
    more: [
      { file: '04-weinberger-von-ost.png', eye: [335, 1.75, -2], target: [300, 4.0, -15], fov: 62, sky: ['#9fc4e8', '#e9eef2'] },
      { file: '05-feldstrasse-schraeg-von-ost.png', eye: [368, 46, 42], target: [305, 0, 0], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
      { file: '06-feldstrasse-schraeg-von-west.png', eye: [238, 46, -26], target: [305, 0, 6], fov: 44, sky: ['#cfe0ef', '#eef1f2'] },
    ],
  },
};
const SHOT_SET = TILE_SHOTS[TILE.tileId];
if (!SHOT_SET) throw new Error(`Keine Kamerapositionen für ${TILE.tileId} in render-tile.mjs hinterlegt`);

fs.mkdirSync(OUT_DIR, { recursive: true });
const W = 1280, H = 720;
const ALL_SHOTS = [...SHOT_SET.std, ...SHOT_SET.more];
const filters = ONLY.filter((a) => !a.startsWith('--'));
const pick = ONLY.includes('--mehr') || filters.length ? ALL_SHOTS : STD_SHOTS;
const SHOTS = pick.filter((s) => !filters.length || filters.some((a) => s.file.startsWith(a)));
for (const s of SHOTS) {
  const skyTop = [parseInt(s.sky[0].slice(1, 3), 16) / 255, parseInt(s.sky[0].slice(3, 5), 16) / 255, parseInt(s.sky[0].slice(5, 7), 16) / 255];
  const skyBot = [parseInt(s.sky[1].slice(1, 3), 16) / 255, parseInt(s.sky[1].slice(3, 5), 16) / 255, parseInt(s.sky[1].slice(5, 7), 16) / 255];
  const cam = camera(s.eye, s.target, s.fov, W, H);
  const img = render(cam, triangles, skyTop, skyBot);
  writePng(new URL(s.file, OUT_DIR), W, H, img);
  console.log('Bild', s.file);
}
console.log('Fertig:', SHOTS.length, `Bilder in tiles/${TILE.tileId}/bilder/`);
if (!ONLY.includes('--mehr')) console.log(`Weitere Ansichten: node tools/tiles/render-tile.mjs --tile ${TILE.tileId} --mehr`);
