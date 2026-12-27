// Oberpfalz Ride – Spielplatz-Layout (reine Geometrie, ohne three.js).
// Setzt Spielgeräte deterministisch in den echten OSM-Grundriss jedes Spielplatzes:
//   · jedes Gerät liegt vollständig im Grundriss (Abstand zum Rand ≥ Radius + 0,4 m)
//   · Geräte überlappen sich nicht (Mittelpunkt-Abstand ≥ r1 + r2 + 0,5 m)
//   · Zaun und Tore folgen dem um 0,8 m eingerückten Grundriss, die zwei längsten Kanten bekommen ein Tor
// Die Prüfung gegen Fahrbahn und Häuser macht world.js (ok/okFence) und tools/check-city.mjs.
import { PG_SITES } from './playgrounds-data.js';

export function polyArea2(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}
export const polyArea = (poly) => Math.abs(polyArea2(poly));

export function pointInPoly(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
export function distToPoly(x, z, poly) {
  let dmin = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0], az = poly[j][1], bx = poly[i][0], bz = poly[i][1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < dmin) dmin = d;
  }
  return dmin;
}
// positiv = innen, negativ = außen
export function signedDist(x, z, poly) {
  const d = distToPoly(x, z, poly);
  return pointInPoly(x, z, poly) ? d : -d;
}
export function polyCentroid(poly) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], cr = p[0] * q[1] - q[0] * p[1];
    a += cr; cx += (p[0] + q[0]) * cr; cz += (p[1] + q[1]) * cr;
  }
  if (Math.abs(a) < 1e-6) { let sx = 0, sz = 0; for (const p of poly) { sx += p[0]; sz += p[1]; } return [sx / poly.length, sz / poly.length]; }
  return [cx / (3 * a), cz / (3 * a)];
}
// Polygon um d Meter nach innen versetzen (Schnitt der versetzten Kantengeraden)
export function insetPoly(poly, d) {
  const n = poly.length, sg = polyArea2(poly) >= 0 ? 1 : -1;
  const L = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * sg, nz = (dx / l) * sg;
    L.push({ px: a[0] + nx * d, pz: a[1] + nz * d, dx, dz });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = L[(i - 1 + n) % n], b = L[i];
    const den = a.dx * b.dz - a.dz * b.dx;
    if (Math.abs(den) < 1e-7) { out.push([b.px, b.pz]); continue; }
    const t = ((b.px - a.px) * b.dz - (b.pz - a.pz) * b.dx) / den;
    out.push([a.px + a.dx * t, a.pz + a.dz * t]);
  }
  return out;
}

const hash01 = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const seedOf = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296 * 100; };

// ── Ausstattung der drei Fokus-Spielplätze (nach Angaben der Stadt Neumarkt) ──
// edge: 0 = innen (größter Abstand zum Rand), 1 = am Rand (Bänke, Sandkasten, Wasser …)
const GEAR = {
  // Ringstraße: große Sandfläche mit Wasserspielbereich, Rutschenhaus mit Rampe und Kletterwand,
  // Rollstuhl-Karussell, Vogelnestschaukel, 2-fach-Schaukel, Kletterpyramide, Wippe, Sandkasten.
  ring: [
    { t: 'carousel', r: 2.3, edge: 0, opts: { col: 0xd93b2f, acc: 0xffd23e, inclusive: true } },
    { t: 'slideTower', r: 2.9, edge: 0, opts: { h: 2.3, roof: 0xd93b2f, slide: 0xf2b632, ramp: true, climbWall: true } },
    { t: 'nestSwing', r: 2.3, edge: 0, opts: { frame: 0x2f7de0, basket: 0xffb23e } },
    { t: 'swing', r: 2.5, edge: 0, opts: { seats: 2, span: 3.2, frame: 0x3fbf7a } },
    { t: 'waterPlay', r: 2.2, edge: 1, opts: { pump: 0x2f7de0 } },
    { t: 'climbingPyramid', r: 2.1, edge: 0, opts: { h: 2.2, col: 0xffb23e } },
    { t: 'seesaw', r: 1.8, edge: 0, opts: { col: 0xff5a3c } },
    { t: 'sandbox', r: 2.1, edge: 1, opts: { w: 3.2, d: 2.4 } },
    { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0xffd23e } },
    { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0x2f7de0 } },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bin', r: 0.4, edge: 1, opts: {} },
    { t: 'bin', r: 0.4, edge: 1, opts: {} },
  ],
  // Residenzplatz: Sechsfach-Schaukel, Drehscheibe, Klettergerät, drei Trampoline, Wippe, Tipi,
  // Sandspiel mit Kleinkindrutsche, Rutsche, Pergola mit Bänken, Wasserpumpe.
  residenz: [
    { t: 'swing', r: 3.1, edge: 0, opts: { seats: 6, span: 5.4, frame: 0xd93b2f } },
    { t: 'carousel', r: 2.3, edge: 0, opts: { col: 0x2f7de0, acc: 0xffd23e } },
    { t: 'climbingPyramid', r: 2.1, edge: 0, opts: { h: 2.3, col: 0x2f7de0 } },
    { t: 'trampoline', r: 1.45, edge: 0, opts: { col: 0xffb23e } },
    { t: 'trampoline', r: 1.45, edge: 0, opts: { col: 0x3fbf7a } },
    { t: 'trampoline', r: 1.45, edge: 0, opts: { col: 0x2f7de0 } },
    { t: 'seesaw', r: 1.8, edge: 0, opts: { col: 0xff5a3c } },
    { t: 'tipi', r: 1.6, edge: 1, opts: { col: 0xd9b06b } },
    { t: 'waterPlay', r: 2.2, edge: 1, opts: { pump: 0x8a5a34 } },
    { t: 'sandbox', r: 2.1, edge: 1, opts: { w: 3.2, d: 2.4, toddlerSlide: true } },
    { t: 'pergola', r: 2.5, edge: 1, opts: { w: 4.4, d: 2.2 } },
    { t: 'slideTower', r: 2.6, edge: 0, opts: { h: 1.7, roof: 0x2f7de0, slide: 0xffd23e } },
    { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0xff5a3c } },
    { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0x3fbf7a } },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bin', r: 0.4, edge: 1, opts: {} },
  ],
  // Kapuzinerstraße / Ludwigshain: Science-Fiction-Anlage mit vier grünen Gondeln, Drehscheibe,
  // Hangrutsche, Hängesitzschaukel, 2-fach-Schaukel, Spielhügel, Grotte, Sandkasten, Wippe, Federwipper.
  ludwigshain: [
    { t: 'ufo', r: 3.0, edge: 0, opts: { col: 0x4f9a5c } },
    { t: 'slideTower', r: 2.8, edge: 0, opts: { h: 2.5, roof: 0x2f8f5a, slide: 0xffd23e, longSlide: true } },
    { t: 'carousel', r: 2.3, edge: 0, opts: { col: 0x2f8f5a, acc: 0xffd23e } },
    { t: 'nestSwing', r: 2.2, edge: 0, opts: { frame: 0x3fbf7a, basket: 0x2f7de0 } },
    { t: 'swing', r: 2.4, edge: 0, opts: { seats: 2, span: 3.2, frame: 0x2f7de0 } },
    { t: 'playHill', r: 2.4, edge: 0, opts: { h: 1.3, col: 0x3fbf7a } },
    { t: 'playHill', r: 2.4, edge: 0, opts: { h: 1.1, col: 0xffb23e } },
    { t: 'grotto', r: 1.9, edge: 1, opts: {} },
    { t: 'sandbox', r: 2.0, edge: 1, opts: { w: 3.0, d: 2.2 } },
    { t: 'seesaw', r: 1.8, edge: 0, opts: { col: 0x3fbf7a } },
    { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0xff5a3c } },
    { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0xffd23e } },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bench', r: 1.0, edge: 1, opts: {} },
    { t: 'bin', r: 0.4, edge: 1, opts: {} },
    { t: 'bin', r: 0.4, edge: 1, opts: {} },
  ],
};
const SMALL_FULL = [
  { t: 'swing', r: 1.9, edge: 0, opts: { seats: 1, span: 2.2, frame: 0x2f7de0 } },
  { t: 'slideTower', r: 2.3, edge: 0, opts: { h: 1.5, roof: 0xffb23e, slide: 0x2f7de0 } },
  { t: 'sandbox', r: 1.9, edge: 1, opts: { w: 2.4, d: 2.0 } },
  { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0xff5a3c } },
  { t: 'bench', r: 1.0, edge: 1, opts: {} },
  { t: 'bin', r: 0.4, edge: 1, opts: {} },
];
const SMALL_BASE = [
  { t: 'sandbox', r: 1.7, edge: 1, opts: { w: 2.2, d: 1.8 } },
  { t: 'springRider', r: 0.9, edge: 1, opts: { col: 0xffb23e } },
  { t: 'bench', r: 1.0, edge: 1, opts: {} },
  { t: 'bin', r: 0.4, edge: 1, opts: {} },
];
// Wasserspielplatz: Wasserpumpe mit Trog, Bank, Mülleimer (keine weiteren Geräte)
const WATER = [
  { t: 'waterPlay', r: 2.2, edge: 1, opts: { pump: 0x2f7de0, basin: 16 } },
  { t: 'bench', r: 1.0, edge: 1, opts: {} },
  { t: 'bin', r: 0.4, edge: 1, opts: {} },
];

export function gearFor(site) {
  if (site.kind === 'ring' || site.kind === 'residenz' || site.kind === 'ludwigshain') return GEAR[site.kind];
  if (site.kind === 'water') return WATER;
  return site.area >= 260 ? SMALL_FULL : SMALL_BASE;
}

// Zaunverlauf (relativ zu x/z) und Tore: Einrückung 0.8 m, Torbreite 3.0 m auf den zwei längsten Kanten.
export function fenceLayout(site) {
  const poly = site.poly;
  const inset = insetPoly(poly, 0.8);
  const n = inset.length;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = inset[i], b = inset[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    edges.push({ i, a, b, len, gate: null });
  }
  const gateW = 3.0;
  const cand = edges.filter((e) => e.len > gateW + 1.6).sort((x, y) => y.len - x.len);
  const gates = [];
  for (const e of cand) {
    if (gates.length >= 2) break;
    // Tore nicht direkt nebeneinander
    if (gates.some((g) => Math.hypot(g.x - (e.a[0] + e.b[0]) / 2, g.z - (e.a[1] + e.b[1]) / 2) < 7)) continue;
    e.gate = { s0: e.len / 2 - gateW / 2, s1: e.len / 2 + gateW / 2 };
    gates.push({ x: (e.a[0] + e.b[0]) / 2, z: (e.a[1] + e.b[1]) / 2, wx: (e.b[0] - e.a[0]) / e.len, wz: (e.b[1] - e.a[1]) / e.len, w: gateW });
  }
  const fence = [];
  for (const e of edges) {
    const ux = (e.b[0] - e.a[0]) / (e.len || 1), uz = (e.b[1] - e.a[1]) / (e.len || 1);
    const P = (s) => [e.a[0] + ux * s, e.a[1] + uz * s];
    if (!e.gate) { fence.push({ a: e.a, b: e.b, edge: e.i }); continue; }
    if (e.gate.s0 > 0.2) fence.push({ a: e.a, b: P(e.gate.s0), edge: e.i });
    if (e.len - e.gate.s1 > 0.2) fence.push({ a: P(e.gate.s1), b: e.b, edge: e.i });
  }
  return { inset, fence, gates };
}

// Setzt alle Geräte in den Grundriss. Gibt relative Positionen (zu site.x/site.z) zurück.
export function layoutPlayground(site) {
  const poly = site.poly, gear = gearFor(site);
  const c = polyCentroid(poly);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const seed = seedOf(site.id);
  const pieces = [], missing = [];
  const STEP = 0.7;
  gear.forEach((it, gi) => {
    let best = null;
    for (let x = x0; x <= x1 + 1e-6; x += STEP) {
      for (let z = z0; z <= z1 + 1e-6; z += STEP) {
        const sd = signedDist(x, z, poly);
        if (sd < it.r + 0.4) continue;
        let ok = true;
        for (const q of pieces) if (Math.hypot(x - q.x, z - q.z) < it.r + q.r + 0.5) { ok = false; break; }
        if (!ok) continue;
        let base;
        if (it.edge) base = -Math.abs(sd - (it.r + 0.9));
        else base = sd;
        // leichte, deterministische Streuung, damit nichts im Raster steht
        const noise = hash01(x * 1.31 + gi * 17.3, z * 1.73, seed) * (it.edge ? 1.3 : 0.8);
        const score = base + noise;
        if (!best || score > best.score) best = { x, z, score };
      }
    }
    if (!best) { missing.push({ site: site.id, t: it.t }); return; }
    const x = Math.round(best.x * 100) / 100, z = Math.round(best.z * 100) / 100;
    const ry = it.t === 'carousel' || it.t === 'trampoline' || it.t === 'playHill' ? 0 : Math.atan2(c[0] - x, c[1] - z);
    pieces.push({ t: it.t, x, z, ry: Math.round(ry * 1000) / 1000, r: it.r, opts: it.opts || {}, edge: it.edge });
  });
  const fl = site.kind === 'water' ? { inset: [], fence: [], gates: [] } : fenceLayout(site);
  return { site: site.id, pieces, fence: fl.fence, gates: fl.gates, inset: fl.inset, missing };
}

// Alle Layouts einmal berechnen (gleiche Reihenfolge wie PG_SITES)
export function layoutAll() {
  const out = new Map();
  for (const s of PG_SITES) out.set(s.id, layoutPlayground(s));
  return out;
}
