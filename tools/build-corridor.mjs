// Oberpfalz Ride – baut game/src/corridor-data.js für den Korridor Schützenstraße 8 → NORMA → Kochlöffel.
// Quelle der Läden: OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0). Häuser: LoD2 Bayern.
// Aufruf: node tools/build-corridor.mjs
// Ergebnis: echte Läden entlang der Route, jeweils an der passenden Hauswand (Grundrisskante des LoD2-Hauses),
//           dazu Straßenschilder und der NORMA-Werbeturm.
import fs from 'node:fs';
import { RAW } from '../game/src/city-data.js';
import { decodeCity, segDist, segProject } from '../game/src/world-util.js';
import { makeRoadIndex } from '../game/src/street-rules.js';

const C = decodeCity(RAW);
const roadIndex = makeRoadIndex(C.roads);
const B = C.blds;

const LAT0 = RAW.lat0, LON0 = RAW.lon0;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];

const ways = JSON.parse(fs.readFileSync('game/osm/raw/osm-ways.json', 'utf8')).elements;
const nodes = JSON.parse(fs.readFileSync('game/osm/raw/osm-nodes.json', 'utf8')).elements;

// ── Route: Schützenstraße 8 → Schützenstraße → Bahnhofstraße → Badstraße → Obere Marktstraße → NORMA → Kochlöffel ──
const ROUTE = [
  [6, 3], [21, -26], [34, -39], [46, -42], [54, -44], [58, -43], [66, -42], [76, -38], [84, -34],
  [95, -54], [107, -77], [114, -91], [125, -112], [135, -123], [135, -138],
  [140, -147], [153, -159], [169, -169],
  [163, -192], [155, -209], [146, -228], [141, -237], [128, -260], [110, -290],
  // weiter die Obere Marktstraße hinunter bis zum Kochlöffel
  [102, -303], [87, -332], [80, -346], [70, -367], [66, -377], [58, -396], [52, -415], [47, -425], [42, -440], [40, -445],
];
const END_Z = -450; // hinter dem Kochlöffel (Rathausplatz) endet dieser Korridor
const RLEN = [0];
for (let i = 1; i < ROUTE.length; i++) RLEN.push(RLEN[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
const routeInfo = (x, z) => {
  let bd = 1e9, bs = 0, bc = ROUTE[0];
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1], b = ROUTE[i];
    const pr = segProject(x, z, a[0], a[1], b[0], b[1]);
    if (pr.d < bd) { bd = pr.d; bs = RLEN[i - 1] + pr.t; bc = [pr.x, pr.z]; }
  }
  return { d: bd, s: bs, q: bc };
};

// ── Läden aus OSM einsammeln ──────────────────────────────────────────────
const SHOP = new Set(['supermarket', 'clothes', 'bakery', 'optician', 'chemist', 'perfumery', 'mobile_phone', 'telecommunication', 'coffee',
  'greengrocer', 'tailor', 'travel_agency', 'hairdresser', 'beauty', 'shoes', 'books', 'florist', 'jewelry', 'gift', 'stationery',
  'electronics', 'bicycle', 'sports', 'toys', 'hearing_aids', 'butcher', 'confectionery', 'variety_store', 'department_store', 'general', 'pet', 'photo', 'cosmetics']);
const AMEN = new Set(['restaurant', 'fast_food', 'cafe', 'ice_cream', 'bank', 'pharmacy']);
const norm = (cat) => {
  if (['supermarket', 'greengrocer', 'general', 'convenience', 'variety_store', 'department_store', 'butcher', 'florist'].includes(cat)) return 'markt';
  if (['clothes', 'shoes', 'tailor', 'jewelry', 'sports', 'toys', 'books', 'stationery', 'gift'].includes(cat)) return 'kleidung';
  if (['bakery', 'confectionery'].includes(cat)) return 'baeckerei';
  if (['cafe', 'ice_cream'].includes(cat)) return 'cafe';
  if (['restaurant', 'fast_food'].includes(cat)) return 'gastro';
  if (['pharmacy'].includes(cat)) return 'apotheke';
  if (['optician', 'hearing_aids'].includes(cat)) return 'optik';
  if (['mobile_phone', 'telecommunication', 'electronics'].includes(cat)) return 'telefon';
  if (['chemist', 'cosmetics', 'perfumery'].includes(cat)) return 'drogerie';
  if (['hairdresser', 'beauty'].includes(cat)) return 'friseur';
  if (['travel_agency'].includes(cat)) return 'reise';
  if (cat === 'bank') return 'bank';
  return 'laden';
};

const rawPois = [];
const seen = new Set();
const addPoi = (e, x, z) => {
  const t = e.tags || {};
  const cat = t.shop || t.amenity || '';
  const isShop = t.shop && SHOP.has(t.shop);
  const isAmen = t.amenity && AMEN.has(t.amenity);
  const isHotel = t.tourism === 'hotel';
  if (!isShop && !isAmen && !isHotel) return;
  const name = t.name || t.brand || '';
  if (!name) return;
  if (z < END_Z) return; // hinter dem Kochlöffel ist nicht mehr Teil dieses Korridors
  const ri = routeInfo(x, z);
  // Bis zur Badstraße reicht ein Band von 21 m. Die Obere Marktstraße ist breiter: 25 m ab Hausnummern-Bereich
  // (damit auch Müller, Obere Marktstraße 51, mitkommt), und der Platz vor dem Rathaus 27 m.
  if (ri.d > (z < -296 ? 27 : z < -195 ? 25 : 21)) return;
  const key = name + '|' + Math.round(x / 6) + '|' + Math.round(z / 6);
  if (seen.has(key)) return;
  seen.add(key);
  rawPois.push({
    n: name, brand: t.brand || '', cat: isHotel ? 'hotel' : cat, kind: isHotel ? 'hotel' : norm(cat),
    x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, addr: [t['addr:street'] || '', t['addr:housenumber'] || ''].join(' ').trim(),
    open: t.opening_hours || '', s: ri.s, d: ri.d,
  });
};
for (const e of ways.concat(nodes)) {
  if (!e.tags) continue;
  if (e.lat != null) { const [x, z] = toXZ(e.lat, e.lon); addPoi(e, x, z); }
  else if (e.geometry && e.geometry.length) {
    let x = 0, z = 0; for (const q of e.geometry) { const [qx, qz] = toXZ(q.lat, q.lon); x += qx; z += qz; }
    addPoi(e, x / e.geometry.length, z / e.geometry.length);
  }
}
rawPois.sort((a, b) => a.s - b.s);

// ── Haus und Wand finden ──────────────────────────────────────────────────
function distToPoly(x, z, ring) {
  let d = 1e9;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) d = Math.min(d, segDist(x, z, ring[j][0], ring[j][1], ring[i][0], ring[i][1]));
  return d;
}
function inPoly(x, z, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
const footprintDist = (x, z, b) => (inPoly(x, z, b.p) ? 0 : distToPoly(x, z, b.p));
function findBuilding(x, z) {
  let best = -1, bd = 15;
  for (let i = 0; i < B.length; i++) {
    const b = B[i];
    if (b.st === 's' || b.st === 'k') continue; // Garagen und Kirchen bekommen keine Ladenfront
    if (x < b.minX - 15 || x > b.maxX + 15 || z < b.minZ - 15 || z > b.maxZ + 15) continue;
    const d = footprintDist(x, z, b);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
function edgeList(b) {
  let cx = 0, cz = 0; for (const q of b.p) { cx += q[0]; cz += q[1]; } cx /= b.p.length; cz /= b.p.length;
  const out = [];
  for (let i = 0; i < b.p.length; i++) {
    const a = b.p[i], c = b.p[(i + 1) % b.p.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 2.4) continue;
    const ux = dx / len, uz = dz / len;
    let nx = uz, nz = -ux;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
    out.push({ i, a, b: c, len, ux, uz, nx, nz, mx, mz });
  }
  return out;
}
function pickEdges(b, x, z) {
  // alle Wände des Hauses, die zur Route schauen, beste zuerst
  const out = [];
  for (const e of edgeList(b)) {
    const ri = routeInfo(e.mx, e.mz);
    if (ri.d < 0.5) continue;
    const fx = (ri.q[0] - e.mx) / ri.d, fz = (ri.q[1] - e.mz) / ri.d;
    const facing = e.nx * fx + e.nz * fz;
    if (facing < 0.35) continue;
    const di = segDist(x, z, e.a[0], e.a[1], e.b[0], e.b[1]);
    out.push({ e, sc: ri.d + 0.55 * di + 5 * (1 - facing) });
  }
  out.sort((p, q) => p.sc - q.sc);
  return out.map((o) => o.e);
}

// ── Breiten je Art, Sonderfälle ───────────────────────────────────────────
const WIDTH = { markt: 9.5, kleidung: 7.0, baeckerei: 5.0, cafe: 4.6, gastro: 4.8, bank: 6.2, apotheke: 4.8, optik: 4.4, telefon: 4.0, drogerie: 5.8, friseur: 3.8, reise: 3.8, hotel: 5.4, laden: 4.0 };
const HERO = { 'C&A': { kind: 'kleidung', w: 8.6 }, 'Kochlöffel': { kind: 'gastro', w: 5.6 }, 'Eilles': { kind: 'cafe', w: 5.0 } };
// NORMA bekommt die ganze Straßenfront des Hauses Obere Marktstraße 8 (mehrere Wandstücke) und den Werbeturm.
const SKIP = new Set(['NORMA', 'Gervintea']);

const slots = new Map(); // "bld:edge" → [[t0,t1], …]
function placeInterval(bld, edgeIdx, len, want, w) {
  const key = bld + ':' + edgeIdx;
  const used = slots.get(key) || [];
  const lo = w / 2 + 0.35, hi = len - w / 2 - 0.35;
  if (hi < lo) return null;
  const c0 = Math.max(lo, Math.min(hi, want));
  const fits = (c) => c >= lo - 1e-6 && c <= hi + 1e-6 && used.every(([a, b]) => c + w / 2 + 0.25 <= a || c - w / 2 - 0.25 >= b);
  if (fits(c0)) { used.push([c0 - w / 2, c0 + w / 2]); slots.set(key, used); return c0 - w / 2; }
  let bestC = null, bd = 1e9;
  for (const [a, b] of used) {
    for (const c of [a - 0.25 - w / 2, b + 0.25 + w / 2]) if (fits(c) && Math.abs(c - c0) < bd) { bd = Math.abs(c - c0); bestC = c; }
  }
  if (bestC == null) { if (fits(lo)) bestC = lo; else if (fits(hi)) bestC = hi; }
  if (bestC == null) return null;
  used.push([bestC - w / 2, bestC + w / 2]); slots.set(key, used);
  return bestC - w / 2;
}

const shops = [], skipped = [];
for (const p of rawPois) {
  if (SKIP.has(p.n)) continue;
  const hero = HERO[p.n] || null;
  const kind = hero ? hero.kind : p.kind;
  const bi = findBuilding(p.x, p.z);
  if (bi < 0) { skipped.push({ n: p.n, why: 'kein Haus in der Nähe' }); continue; }
  const cands = pickEdges(B[bi], p.x, p.z);
  if (!cands.length) { skipped.push({ n: p.n, why: 'keine Wand zur Straße' }); continue; }
  const maxW = hero ? hero.w : WIDTH[kind] || 4.0;
  // Wand der Reihe nach versuchen; ist der Platz belegt, wird die Front schmaler (bis 2,6 m).
  let placed = null, why = 'Wand zu kurz';
  outer: for (const e of cands) {
    const baseW = Math.min(maxW, e.len - 0.7);
    if (baseW < 2.6) continue;
    const pr = segProject(p.x, p.z, e.a[0], e.a[1], e.b[0], e.b[1]);
    for (const wf of [1, 0.8, 0.65, 0.5, 0.4]) {
      const w = Math.round(Math.max(2.6, baseW * wf) * 10) / 10;
      if (w > baseW + 1e-6) continue;
      const t0 = placeInterval(bi, e.i, e.len, pr.t, w);
      if (t0 != null) { placed = { e, w, t0 }; break outer; }
      why = 'Wand belegt';
    }
  }
  if (!placed) { skipped.push({ n: p.n, why }); continue; }
  const { e, w, t0 } = placed;
  const r1 = (v) => Math.round(v * 100) / 100;
  shops.push({
    n: p.n, brand: p.brand, cat: p.cat, kind, x: p.x, z: p.z, addr: p.addr, open: p.open, s: Math.round(p.s),
    bld: bi, a: [r1(e.a[0]), r1(e.a[1])], b: [r1(e.b[0]), r1(e.b[1])], nx: r1(e.nx), nz: r1(e.nz),
    t0: r1(t0), t1: r1(t0 + w), hero: hero ? 1 : 0,
  });
}

// ── NORMA: alle Wandstücke der Straßenfront von Haus 1827 (Obere Marktstraße 8) ──
{
  const bi = 1827, b = B[bi];
  let cx = 0, cz = 0; for (const q of b.p) { cx += q[0]; cz += q[1]; } cx /= b.p.length; cz /= b.p.length;
  const r1 = (v) => Math.round(v * 100) / 100;
  // Kanten e14 (Hauptschild, Straßenseite), e12 + e10 (Schaufenster), e15 (zweites Schild zum Vorplatz)
  const bays = [
    { i: 14, fx: 1, wMax: 6.2, edge: [109.2, -260.5, 112.7, -254.6] },
    { i: 12, fx: 2, wMax: 2.9, edge: [108.2, -264.1, 110.1, -261] },
    { i: 10, fx: 2, wMax: 3.7, edge: [105, -267.3, 107.3, -263.6] },
    { i: 15, fx: 1, wMax: 9.3, edge: [112.7, -254.6, 103.9, -249.6] },
  ];
  for (const by of bays) {
    const a = b.p[by.i], c = b.p[(by.i + 1) % b.p.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (Math.abs(a[0] - by.edge[0]) > 0.7 || Math.abs(a[1] - by.edge[1]) > 0.7) { console.log('NORMA-Bucht verschoben: Kante', by.i, a, c); continue; }
    let nx = (c[1] - a[1]) / len, nz = -(c[0] - a[0]) / len;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
    const w = Math.min(by.wMax, len - 0.6), t0 = (len - w) / 2;
    shops.push({
      n: 'NORMA', brand: 'NORMA', cat: 'supermarket', kind: 'markt', x: 104, z: -262.5, addr: 'Obere Marktstraße 8',
      open: 'Mo-Fr 08:00-20:00; Sa 08:00-20:00', s: 372, bld: bi, a: [r1(a[0]), r1(a[1])], b: [r1(c[0]), r1(c[1])],
      nx: r1(nx), nz: r1(nz), t0: r1(t0), t1: r1(t0 + w), hero: 1, fx: by.fx,
    });
  }
}

// ── Straßenschilder und NORMA-Werbeturm (geprüft: nicht auf der Fahrbahn, nicht im Haus) ──
const cleanSpot = (x, z, r = 0.35) => roadIndex.carEdge(x, z) >= 0.6 && roadIndex.edge(x, z) >= 0.25 && !B.some((b) => footprintDist(x, z, b) < r + 0.3);
const signs = [];
const signDefs = [
  { names: ['Schützenstraße', 'Bahnhofstraße'], at: [80, -34], off: [-3.5, 9.5] },
  { names: ['Bahnhofstraße', 'Badstraße'], at: [136, -133], off: [8.5, 4.5] },
  { names: ['Badstraße', 'Obere Marktstraße'], at: [168, -171], off: [7.5, -6.5] },
  { names: ['Obere Marktstraße'], at: [141, -237], off: [-10.5, -4.5] },
  { names: ['Obere Marktstraße', 'Bockwirtsgasse'], at: [56, -402], off: [-4.5, 4.5] },
  { names: ['Obere Marktstraße'], at: [27, -437], off: [5.0, -5.0] },
];
for (const s of signDefs) {
  let x = s.at[0] + s.off[0], z = s.at[1] + s.off[1];
  let ok = false;
  for (let k = 0; k < 6 && !ok; k++) {
    if (cleanSpot(x, z)) { ok = true; break; }
    const ang = k * 1.05 + 0.5, r = 1.2 + k * 0.8; x += Math.cos(ang) * r; z += Math.sin(ang) * r;
  }
  if (!ok) { console.log('Schild ausgelassen:', s.names.join(' / '), 'bei', Math.round(x), Math.round(z)); continue; }
  // Schild zeigt zur Straße (Normale = nächster Straßenpunkt)
  let bx = 0, bz = 0, bd = 1e9;
  for (let i = 1; i < ROUTE.length; i++) {
    const pr = segProject(x, z, ROUTE[i - 1][0], ROUTE[i - 1][1], ROUTE[i][0], ROUTE[i][1]);
    if (pr.d < bd) { bd = pr.d; bx = pr.x; bz = pr.z; }
  }
  const yaw = Math.atan2(bx - x, bz - z);
  signs.push({ names: s.names, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, yaw: Math.round(yaw * 1000) / 1000 });
}

// NORMA-Werbeturm vor dem Laden an der Obere Marktstraße
let pylon = null;
for (const [x, z] of [[115.5, -258.5], [116.5, -257], [114.5, -260], [118, -256], [117, -261]]) {
  if (!cleanSpot(x, z, 0.6)) continue;
  // Blickachse: entlang der Obere Marktstraße in Richtung Nordosten (Anfahrt aus der Stadt)
  pylon = { name: 'NORMA', x, z, yaw: Math.round(Math.atan2(-0.49, -0.87) * 1000) / 1000 };
  break;
}
if (!pylon) console.log('NORMA-Turm: kein freier Platz gefunden');

const r2 = (v) => Math.round(v * 100) / 100;
const routeOut = ROUTE.map(([x, z]) => [x, z]);
const out = { route: routeOut, shops, signs, pylon };
const head = '// Oberpfalz Ride – Ladenfronten, Straßenschilder und NORMA-Turm im Korridor Schützenstraße 8 → NORMA → Kochlöffel.\n' +
  '// Läden: OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0). Wände: LoD2 Bayern (© Bayerische Vermessungsverwaltung, CC BY 4.0).\n' +
  '// Erzeugt mit tools/build-corridor.mjs. Einheit: Meter, x nach Osten, z nach Süden.\n' +
  '// a/b = Anfang und Ende der Hauswand, n = Außennormale, t0/t1 = Abschnitt entlang der Wand ab a.\n';
fs.writeFileSync('game/src/corridor-data.js', head + 'export const CORRIDOR = ' + JSON.stringify(out) + ';\n');
console.log('Läden:', shops.length, '| ausgelassen:', skipped.length, '| Schilder:', signs.length, '| NORMA-Turm:', pylon ? 'ja' : 'nein');
for (const s of skipped) console.log('   ausgelassen:', s.n, '–', s.why);
const kinds = {}; for (const s of shops) kinds[s.kind] = (kinds[s.kind] || 0) + 1;
console.log('Arten:', JSON.stringify(kinds));
for (const s of shops) console.log('  ', String(s.s).padStart(4), s.n.padEnd(28), s.kind.padEnd(10), '#' + s.bld, 'Wand', (s.t1 - s.t0).toFixed(1) + 'm', 'bei', s.x + ',' + s.z, s.hero ? 'HERO' : '');
