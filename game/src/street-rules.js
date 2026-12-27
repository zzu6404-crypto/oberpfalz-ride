// Oberpfalz Ride – Straßenregeln (rein geometrisch, ohne three.js).
// Aus den OSM-Straßen wird ein räumlicher Index gebaut. Jedes Möbel fragt ihn,
// bevor es gesetzt wird: Abstand zur Fahrbahnkante, nicht in Kreuzungen, nicht auf Plätzen
// mit Autoverkehr. So landet kein Brunnen, Pfosten oder Schild mehr auf einer Fahrbahn.
import { segDist } from './world-util.js';

const CELL = 48;

export function makeRoadIndex(roads) {
  const segs = [];
  const nodes = new Map();
  let sid = 0;
  const addNode = (x, z, rd, car) => {
    const k = Math.round(x * 2) + '_' + Math.round(z * 2);
    let nd = nodes.get(k);
    if (!nd) { nd = { k, x, z, w: rd.w, c: rd.c, car: false, names: new Set() }; nodes.set(k, nd); }
    nd.w = Math.max(nd.w, rd.w);
    nd.c = Math.min(nd.c, rd.c);
    if (car) nd.car = true;
    if (rd.n) nd.names.add(rd.n);
  };
  for (const rd of roads) {
    const car = rd.c <= 2;
    for (let i = 1; i < rd.p.length; i++) {
      const [ax, az] = rd.p[i - 1], [bx, bz] = rd.p[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.4) continue;
      segs.push({ id: sid++, ax, az, bx, bz, len, half: rd.w / 2, w: rd.w, c: rd.c, car, n: rd.n || '' });
    }
    for (const [x, z] of rd.p) addNode(x, z, rd, car);
  }
  // Räumliches Gitter: jede Strecke liegt in allen Zellen, die sie mit Rand berührt.
  const grid = new Map();
  for (const s of segs) {
    const pad = s.half + 10;
    const i0 = Math.floor((Math.min(s.ax, s.bx) - pad) / CELL), i1 = Math.floor((Math.max(s.ax, s.bx) + pad) / CELL);
    const j0 = Math.floor((Math.min(s.az, s.bz) - pad) / CELL), j1 = Math.floor((Math.max(s.az, s.bz) + pad) / CELL);
    for (let ci = i0; ci <= i1; ci++) for (let cj = j0; cj <= j1; cj++) {
      const key = ci + ',' + cj; let arr = grid.get(key);
      if (!arr) { arr = []; grid.set(key, arr); }
      arr.push(s);
    }
  }
  const seen = new Set();
  function forNear(x, z, fn) {
    seen.clear();
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const arr = grid.get((ci + di) + ',' + (cj + dj));
      if (!arr) continue;
      for (const s of arr) { if (seen.has(s.id)) continue; seen.add(s.id); fn(s); }
    }
  }
  // Abstand zur Fahrbahnkante: negativ = auf der Fahrbahn, positiv = daneben (Kappe bei 30 m).
  // opts.carOnly prüft nur Auto fahrende Straßen (c <= 2), opts.skip überspringt eine Strecke.
  function edge(x, z, opts) {
    const carOnly = !!(opts && opts.carOnly), skip = opts && opts.skip;
    let m = 30;
    forNear(x, z, (s) => {
      if (carOnly && !s.car) return;
      if (skip != null && s.id === skip) return;
      const d = segDist(x, z, s.ax, s.az, s.bx, s.bz) - s.half;
      if (d < m) m = d;
    });
    return m;
  }
  function carEdge(x, z, opts) { return edge(x, z, { carOnly: true, skip: opts && opts.skip }); }
  // Abstand zum Rand der nächsten Kreuzung (negativ = im Kreuzungsbereich).
  function nodeClear(x, z) {
    let m = 60;
    for (const nd of nodes.values()) {
      const d = Math.hypot(x - nd.x, z - nd.z) - nd.w / 2;
      if (d < m) m = d;
    }
    return m;
  }
  return { segs, nodes, edge, carEdge, nodeClear, forNear };
}

// Brunnen-Plätze: nur auf echten Fußgängerplätzen (Straßenklasse 3, kein Autoverkehr am Knoten),
// mindestens 6 m von jeder Autofahrbahn weg, mit Abstand zueinander. Deterministisch.
const SQUARE_WEIGHT = [
  ['Rathausplatz', 40], ['Münsterplatz', 34], ['Viehmarkt', 30], ['Hofplan', 26], ['Weißenfeldplatz', 20],
];
export function plazaSites(roads, max = 5) {
  const idx = makeRoadIndex(roads);
  const cand = [];
  for (const nd of idx.nodes.values()) {
    if (nd.c !== 3 || nd.car) continue;
    const ce = idx.carEdge(nd.x, nd.z);
    if (ce < 6) continue;
    let w = 10 + Math.min(20, ce * 0.3);
    for (const [nm, pts] of SQUARE_WEIGHT) if (nd.names.has(nm)) w += pts;
    cand.push({ x: nd.x, z: nd.z, name: [...nd.names][0] || 'Platz', w, ce });
  }
  cand.sort((a, b) => b.w - a.w);
  const out = [];
  for (const c of cand) {
    if (out.length >= max) break;
    if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 95)) continue;
    out.push({ x: c.x, z: c.z, name: c.name });
  }
  return out;
}

// Prüft eine Liste von Straßenmöbeln gegen die Fahrbahn. Gibt die Verstöße zurück.
export function auditProps(idx, items) {
  const bad = [];
  for (const it of items) {
    const ce = idx.carEdge(it.x, it.z, it.skip != null ? { skip: it.skip } : undefined);
    const min = it.k === 'brunnen' ? 3.5 : it.k === 'spielgeraet' ? 0.85 : it.k === 'spielplatzrand' ? 0.2
      : it.k === 'auto' ? 0.6 : it.k === 'laterne' ? 0.8 : it.k === 'baum' ? 0.8 : 0.3;
    if (ce < min - 0.02) bad.push({ k: it.k, x: +it.x.toFixed(1), z: +it.z.toFixed(1), ce: +ce.toFixed(2), min });
  }
  return bad;
}
