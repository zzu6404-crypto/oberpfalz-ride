// Oberpfalz Ride – echte Hausangaben aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL).
// Ordnet OSM-Gebäude den echten LoD2-Häusern zu und übernimmt:
//   Geschosszahl (building:levels), Dachform (roof:shape), Farben (building:colour / roof:colour),
//   Name und echte Hauseingänge (Knoten mit entrance/door).
// Aufruf: node tools/build-osm-details.mjs   (nach tools/build-lod2.mjs ausführen, Index = Haus-ID)
import fs from 'node:fs';
import { RAW } from '../game/src/city-data.js';
import { decodeCity } from '../game/src/world-util.js';

const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];

const ways = JSON.parse(fs.readFileSync('game/osm/raw/osm-ways.json', 'utf8')).elements;
const nodes = JSON.parse(fs.readFileSync('game/osm/raw/osm-nodes.json', 'utf8')).elements;
const C = decodeCity(RAW);
const B = C.blds;

// ── Namensfarben → Hex ────────────────────────────────────────────────
const NAMED = {
  white: 0xf2f0ea, weiss: 0xf2f0ea, 'weiß': 0xf2f0ea, black: 0x2b2c2e, schwarz: 0x2b2c2e, grey: 0x9a9a98, gray: 0x9a9a98, grau: 0x9a9a98,
  silver: 0xc4c6c8, silber: 0xc4c6c8, red: 0xa63a32, rot: 0xa63a32, darkred: 0x7a2a24, green: 0x5a7a4a, gruen: 0x5a7a4a, 'grün': 0x5a7a4a,
  darkgreen: 0x3e5a3a, blue: 0x5a7896, blau: 0x5a7896, lightblue: 0x9ab4c8, yellow: 0xd9b84a, gelb: 0xd9b84a, orange: 0xd08a4a,
  brown: 0x8a5a3a, braun: 0x8a5a3a, darkbrown: 0x6a4228, beige: 0xd8c8a8, cream: 0xefe4c8, creme: 0xefe4c8, ivory: 0xefe8d8, elfenbein: 0xefe8d8,
  sand: 0xdccaa0, tan: 0xc8a878, pink: 0xd9a0a0, rosa: 0xd9a0a0, rose: 0xd9a0a0, maroon: 0x7a3030, purple: 0x7a5a8a, lila: 0x7a5a8a,
  terracotta: 0xb0553a, brick: 0xa04a36, ochre: 0xd0a040, ocker: 0xd0a040, gold: 0xc8a040, lightgrey: 0xc0c0be, lightgray: 0xc0c0be,
  darkgrey: 0x6a6c6e, darkgray: 0x6a6c6e, anthracite: 0x3a3c40, anthrazit: 0x3a3c40, concrete: 0xb0aca4, beton: 0xb0aca4, stone: 0xb8b0a0,
  plaster: 0xe4dcc8, putz: 0xe4dcc8, plaster_white: 0xece8dc, plaster_yellow: 0xe8d49a, plaster_pink: 0xdcb0a0, plaster_tan: 0xd8c090,
  copper: 0x6a9a8a, kupfer: 0x6a9a8a, zinc: 0x8a8e90, zink: 0x8a8e90, tin: 0x8a8e90, slate: 0x5a5e66, schiefer: 0x5a5e66,
  clay: 0xa04a34, ton: 0xa04a34, roof_default: 0x8a4a38, wood: 0x8a6a4a, holz: 0x8a6a4a, timber: 0x8a6a4a, straw: 0xc8a850, glass: 0x8aa0b0,
};
function parseColor(str) {
  if (!str) return null;
  let s = String(str).trim().toLowerCase().replace(/\s+/g, '');
  if (/^#[0-9a-f]{6}$/.test(s)) return parseInt(s.slice(1), 16);
  if (/^#[0-9a-f]{3}$/.test(s)) return parseInt(s[1] + s[1] + s[2] + s[2] + s[3] + s[3], 16);
  if (NAMED[s] != null) return NAMED[s];
  // "brown_brick", "dark_grey" usw.: Teile probieren
  for (const part of s.split(/[_;:\-]/)) if (NAMED[part] != null) return NAMED[part];
  return null;
}

// ── Hilfsfunktionen Geometrie ─────────────────────────────────────────
function pointInPoly(x, z, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
function distToPoly(x, z, ring) {
  let dmin = 1e9;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1], bx = ring[i][0], bz = ring[i][1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    dmin = Math.min(dmin, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return dmin;
}
const bboxOf = (ring) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of ring) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; } return [x0, z0, x1, z1]; };
const bboxGap = (a, b) => Math.max(0, a[0] - b[2], b[0] - a[2]) + Math.max(0, a[1] - b[3], b[1] - a[3]);
const bboxCent = (a) => [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2];

// ── LoD2-Häuser indexieren (bbox + Footprint) ─────────────────────────
const bInfo = B.map((b, i) => {
  const bb = bboxOf(b.p);
  return { i, bb, p: b.p, cx: b.cx ?? bInfoCx(b), cz: b.cz ?? bInfoCz(b), addr: b.a || '', rec: null };
});
function bInfoCx(b) { let s = 0; for (const q of b.p) s += q[0]; return s / b.p.length; }
function bInfoCz(b) { let s = 0; for (const q of b.p) s += q[1]; return s / b.p.length; }
const grid = new Map();
const gk = (x, z) => Math.floor(x / 32) + '_' + Math.floor(z / 32);
for (const bi of bInfo) {
  const m = bboxCent(bi.bb);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const k = gk(m[0] + dx * 32, m[1] + dz * 32);
    let a = grid.get(k); if (!a) { a = []; grid.set(k, a); } a.push(bi);
  }
}
function matchBuilding(ring, preferAddr) {
  const bb = bboxOf(ring);
  const c = bboxCent(bb);
  const cand = new Set();
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const a = grid.get(gk(c[0] + dx * 32, c[1] + dz * 32)); if (a) for (const x of a) cand.add(x);
  }
  let best = null, bs = 1e9;
  for (const bi of cand) {
    const gap = bboxGap(bb, bi.bb);
    if (gap > 9) continue;
    const bc = bboxCent(bi.bb);
    let d = Math.hypot(bc[0] - c[0], bc[1] - c[1]);
    let inside = false;
    for (let k = 0; k < ring.length; k += Math.max(1, Math.floor(ring.length / 6))) if (pointInPoly(ring[k][0], ring[k][1], bi.p)) { inside = true; break; }
    const cin = pointInPoly(c[0], c[1], bi.p);
    const cc = pointInPoly(bc[0], bc[1], ring);
    if (!inside && !cin && !cc && d > 4.5) continue;
    let score = d + gap * 2;
    if (inside || cin) score -= 3.5;
    if (cc) score -= 1.5;
    if (preferAddr && preferAddr.length > 3 && bi.addr && bi.addr.includes(preferAddr.split(' ')[0])) score -= 1.5;
    if (score < bs) { bs = score; best = bi; }
  }
  return best && bs < 10 ? best : null;
}

// ── OSM-Gebäude auswerten ─────────────────────────────────────────────
let matched = 0;
const stat = { levels: 0, roof: 0, bcol: 0, rcol: 0, name: 0, addr: 0 };
for (const w of ways) {
  if (w.type !== 'way' || !w.tags || !w.geometry || w.geometry.length < 4) continue;
  const t = w.tags;
  if (!t.building && !t['building:part']) continue;
  if (t.building === 'roof' || t.building === 'carport') continue;
  const ring = w.geometry.map((g) => toXZ(g.lat, g.lon));
  const head = ring[ring.length - 1];
  if (Math.hypot(head[0] - ring[0][0], head[1] - ring[0][1]) < 0.05) ring.pop();
  if (ring.length < 3) continue;
  const fullAddr = t['addr:street'] && t['addr:housenumber'] ? `${t['addr:street']} ${t['addr:housenumber']}` : '';
  const bi = matchBuilding(ring, fullAddr);
  if (!bi) continue;
  matched++;
  const r = bi.rec || (bi.rec = { ent: [] });
  const lv = parseFloat(t['building:levels'] || t['building:levels:aboveground'] || '');
  if (lv >= 1 && lv <= 14) { r.levels = Math.round(lv * 10) / 10; stat.levels++; }
  if (t['roof:shape']) { r.roofShape = t['roof:shape']; stat.roof++; }
  const bc = parseColor(t['building:colour'] || t['building:color']);
  if (bc != null) { r.bcol = bc; stat.bcol++; }
  const rc = parseColor(t['roof:colour'] || t['roof:color']);
  if (rc != null) { r.rcol = rc; stat.rcol++; }
  if (t.name && t.name.length <= 42) { r.name = t.name; stat.name++; }
  if (fullAddr && fullAddr.length <= 48) { r.addr = fullAddr; stat.addr++; }
  if (t['roof:levels']) r.roofLevels = parseFloat(t['roof:levels']) || 0;
}

// ── Echte Hauseingänge (Knoten) ───────────────────────────────────────
let entN = 0;
for (const n of nodes) {
  if (n.type !== 'node' || !n.tags || n.lat == null) continue;
  const t = n.tags;
  if (!(t.entrance || t['building:entrance'] || t.barrier === 'entrance' || t.barrier === 'door' || t.door)) continue;
  const [x, z] = toXZ(n.lat, n.lon);
  const bi = matchBuilding([[x - 0.02, z - 0.02], [x + 0.02, z - 0.02], [x + 0.02, z + 0.02], [x - 0.02, z + 0.02]]);
  if (!bi) continue;
  const r = bi.rec || (bi.rec = { ent: [] });
  r.ent.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, t.entrance === 'shop' ? 1 : 0]);
  entN++;
}

// ── Ausgabe ───────────────────────────────────────────────────────────
const out = {};
for (const bi of bInfo) {
  if (!bi.rec) continue;
  const r = bi.rec;
  const parts = [];
  if (r.levels) parts.push('L' + r.levels);
  if (r.roofShape) parts.push('S' + r.roofShape);
  if (r.bcol != null) parts.push('B' + r.bcol.toString(16).padStart(6, '0'));
  if (r.rcol != null) parts.push('R' + r.rcol.toString(16).padStart(6, '0'));
  if (r.roofLevels) parts.push('l' + r.roofLevels);
  if (r.name) parts.push('N' + r.name.replace(/[|~]/g, ' '));
  if (r.addr) parts.push('A' + r.addr.replace(/[|~]/g, ' '));
  if (r.ent.length) parts.push('E' + r.ent.slice(0, 8).map((e) => e.join(',')).join(';'));
  if (parts.length) out[bi.i] = parts.join('|');
}
const head = '// Oberpfalz Ride – echte Hausangaben aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL).\n' +
  '// Erzeugt mit tools/build-osm-details.mjs. Schlüssel = Haus-ID (Reihenfolge city-blds).\n' +
  '// L = Geschosse, S = Dachform, B/R = Fassaden-/Dachfarbe (Hex), N = Name, A = Adresse, E = Eingänge (x,z,shop).\n';
const txt = head + 'export const OSM_DETAILS = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync('game/src/city-osm.js', txt);
console.log('OSM-Gebäude zugeordnet:', matched, '| Häuser mit Angaben:', Object.keys(out).length, '| Eingänge:', entN);
console.log('Angaben:', stat);
