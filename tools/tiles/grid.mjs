// Oberpfalz Ride – festes 100-m-Kachelraster.
// Nullpunkt (0,0) ist Schützenstraße 8. x zeigt nach Osten, z nach Süden.
// Jede Kachel ist 100 x 100 m groß und hat feste Bounds. Die Grid-ID steht im Register.
// Kachel 1 (T0001, Schützenstraße) ist die Zelle um den Startpunkt: x -50..50, z -50..50.

export const TILE_SIZE_M = 100;
export const GRID_MIN_X = -50; // linke Kante von Zelle 0
export const GRID_MIN_Z = -50; // obere Kante von Zelle 0

const freezeBounds = (b) => Object.freeze({ xMin: b.xMin, xMax: b.xMax, zMin: b.zMin, zMax: b.zMax });

// Feste Bounds aus Spalte/Zeile. Nicht aus Daten ableiten.
export function boundsForCell(col, row) {
  const xMin = GRID_MIN_X + col * TILE_SIZE_M;
  const zMin = GRID_MIN_Z + row * TILE_SIZE_M;
  return freezeBounds({ xMin, xMax: xMin + TILE_SIZE_M, zMin, zMax: zMin + TILE_SIZE_M });
}

// Kachel 1 liegt bewusst um den Startpunkt (0,0), damit Schützenstraße 8 nicht auf einer Kante liegt.
const TILE_DEFS = [
  { tileId: 'T0001', gridId: 'T0001', tileNo: 1, name: 'Schützenstraße', col: 0, row: 0 },
  // Kachel 2: direkt östlich von Kachel 1. Hauptstraße in der Zelle ist die Hallstraße.
  { tileId: 'T0002', gridId: 'T0002', tileNo: 2, name: 'Hallstraße', col: 1, row: 0 },
  // Kachel 3: direkt östlich von Kachel 2. Hauptstraße in der Zelle ist die Ingolstädter Straße.
  { tileId: 'T0003', gridId: 'T0003', tileNo: 3, name: 'Ingolstädter Straße', col: 2, row: 0 },
  // Kachel 4: direkt östlich von Kachel 3. Längste Straße in der Zelle ist die Feldstraße.
  { tileId: 'T0004', gridId: 'T0004', tileNo: 4, name: 'Feldstraße', col: 3, row: 0 },
];

export const TILES = Object.freeze(Object.fromEntries(TILE_DEFS.map((def) => {
  const bounds = boundsForCell(def.col, def.row);
  return [def.tileId, Object.freeze({
    ...def,
    tileSizeM: TILE_SIZE_M,
    bounds,
    grid: Object.freeze({ col: def.col, row: def.row, sizeM: TILE_SIZE_M }),
  })];
})));

export function getTile(idOrNumber = 'T0001') {
  const key = typeof idOrNumber === 'number'
    ? (TILE_DEFS.find((t) => t.tileNo === idOrNumber) || {}).tileId
    : String(idOrNumber);
  const tile = TILES[key];
  if (!tile) throw new Error(`Unbekannte Kachel: ${idOrNumber}`);
  return tile;
}

// Kachel aus der Kommandozeile: --tile T0002 (Standard: T0001).
export function tileFromArgv(argv = process.argv.slice(2), fallback = 'T0001') {
  const i = argv.indexOf('--tile');
  const v = i >= 0 ? argv[i + 1] : null;
  return getTile(v || fallback);
}

export function assertFixedBounds(tileId, bounds) {
  const tile = getTile(tileId);
  const keys = ['xMin', 'xMax', 'zMin', 'zMax'];
  if (!bounds || keys.some((k) => typeof bounds[k] !== 'number')) {
    throw new Error(`${tileId}: Bounds fehlen oder sind keine Zahlen`);
  }
  for (const k of keys) {
    if (bounds[k] !== tile.bounds[k]) {
      throw new Error(`${tileId}: Bounds ${k}=${bounds[k]} weicht von fest ${tile.bounds[k]} ab`);
    }
  }
  return true;
}

// ── Geometrie-Hilfen (2D, x/z in Metern) ────────────────────────────────
export function round(v, digits = 3) {
  const f = 10 ** digits;
  return Math.round((v + Number.EPSILON) * f) / f;
}

export function polygonArea(points) {
  let a = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    a += (points[j][0] + points[i][0]) * (points[j][1] - points[i][1]);
  }
  return Math.abs(a / 2);
}

export function pointInPolygon(x, z, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i][0], zi = points[i][1], xj = points[j][0], zj = points[j][1];
    if (((zi > z) !== (zj > z)) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function insideBounds(x, z, bounds, eps = 1e-6) {
  return x >= bounds.xMin - eps && x <= bounds.xMax + eps && z >= bounds.zMin - eps && z <= bounds.zMax + eps;
}

// Schneidet ein Segment an die festen Kachel-Bounds (Liang-Barsky).
// Rückgabe: [[x1,z1],[x2,z2]] oder null.
export function clipSegment(a, b, bounds) {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const p = [-dx, dx, -dz, dz];
  const q = [a[0] - bounds.xMin, bounds.xMax - a[0], a[1] - bounds.zMin, bounds.zMax - a[1]];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null;
      continue;
    }
    const r = q[i] / p[i];
    if (p[i] < 0) {
      if (r > t1) return null;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return null;
      if (r < t1) t1 = r;
    }
  }
  const p1 = [a[0] + dx * t0, a[1] + dz * t0];
  const p2 = [a[0] + dx * t1, a[1] + dz * t1];
  if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < 1e-9) return null;
  return [p1, p2];
}

// Schneidet ein Polygon (Liste [x,z], ohne doppelten Schlusspunkt) an die Kachel-Bounds.
// Sutherland-Hodgman, Ausgabe ohne doppelten Schlusspunkt; kann leer sein.
export function clipPolygon(points, bounds) {
  const edges = [
    { inside: (p) => p[0] >= bounds.xMin, cut: (a, b) => { const t = (bounds.xMin - a[0]) / (b[0] - a[0]); return [bounds.xMin, a[1] + (b[1] - a[1]) * t]; } },
    { inside: (p) => p[0] <= bounds.xMax, cut: (a, b) => { const t = (bounds.xMax - a[0]) / (b[0] - a[0]); return [bounds.xMax, a[1] + (b[1] - a[1]) * t]; } },
    { inside: (p) => p[1] >= bounds.zMin, cut: (a, b) => { const t = (bounds.zMin - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, bounds.zMin]; } },
    { inside: (p) => p[1] <= bounds.zMax, cut: (a, b) => { const t = (bounds.zMax - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, bounds.zMax]; } },
  ];
  let out = points.map((p) => [p[0], p[1]]);
  for (const edge of edges) {
    if (!out.length) break;
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const curIn = edge.inside(cur);
      const prevIn = edge.inside(prev);
      if (curIn) {
        if (!prevIn) out.push(edge.cut(prev, cur));
        out.push(cur);
      } else if (prevIn) {
        out.push(edge.cut(prev, cur));
      }
    }
    // fast doppelte Punkte entfernen
    const cleaned = [];
    for (const p of out) {
      const q = cleaned[cleaned.length - 1];
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7) cleaned.push(p);
    }
    if (cleaned.length > 1) {
      const a = cleaned[0], b = cleaned[cleaned.length - 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1e-7) cleaned.pop();
    }
    out = cleaned;
  }
  return out;
}

function signedArea2(points) {
  let a = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) a += points[j][0] * points[i][1] - points[i][0] * points[j][1];
  return a / 2;
}

// Sutherland-Hodgman liefert bei nicht-konvexen Grundrissen, die an der Kachelkante in mehrere
// Teile zerfallen, einen Ring mit Scheinkanten entlang der Kante. Diese Funktion teilt Kanten an
// Zwischenpunkten, hebt entgegengesetzte Kantenpaare auf und liefert die einfachen Teil-Ringe.
export function splitClippedRing(ring) {
  const cleaned = [];
  for (const p of ring) {
    const q = cleaned[cleaned.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9) cleaned.push([p[0], p[1]]);
  }
  while (cleaned.length > 1 && Math.hypot(cleaned[0][0] - cleaned[cleaned.length - 1][0], cleaned[0][1] - cleaned[cleaned.length - 1][1]) <= 1e-9) cleaned.pop();
  const n = cleaned.length;
  if (n < 3) return [];

  const verts = [];
  const keyOf = (x, z) => {
    let k = verts.findIndex((v) => Math.hypot(v[0] - x, v[1] - z) <= 1e-6);
    if (k < 0) { verts.push([x, z]); k = verts.length - 1; }
    return k;
  };
  const edges = new Map();
  const addEdge = (a, b) => { if (a === b) return; const k = `${a}>${b}`; edges.set(k, (edges.get(k) || 0) + 1); };

  // 1) Jede Ringkante an Zwischenpunkten (T-Stößen) teilen.
  for (let i = 0; i < n; i++) {
    const a = cleaned[i], b = cleaned[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    if (l2 < 1e-18) continue;
    const mids = [];
    for (let j = 0; j < n; j++) {
      if (j === i || j === (i + 1) % n) continue;
      const p = cleaned[j];
      const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2;
      if (t <= 1e-9 || t >= 1 - 1e-9) continue;
      if (Math.hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dz * t)) <= 1e-6) mids.push([t, p]);
    }
    mids.sort((u, v) => u[0] - v[0]);
    let cur = a;
    for (const [, p] of mids) { addEdge(keyOf(cur[0], cur[1]), keyOf(p[0], p[1])); cur = p; }
    addEdge(keyOf(cur[0], cur[1]), keyOf(b[0], b[1]));
  }

  // 2) Entgegengesetzte Kantenpaare (Scheinkanten) aufheben.
  for (const k of [...edges.keys()]) {
    const [a, b] = k.split('>').map(Number);
    const rev = `${b}>${a}`;
    const c1 = edges.get(k) || 0, c2 = edges.get(rev) || 0;
    if (!c1 || !c2) continue;
    const c = Math.min(c1, c2);
    edges.set(k, c1 - c); edges.set(rev, c2 - c);
  }

  // 3) Ringe aus den übrigen gerichteten Kanten ziehen (gegen den Uhrzeigersinn).
  const out = new Map();
  for (const [k, c] of edges) {
    if (c <= 0) continue;
    const [a, b] = k.split('>').map(Number);
    if (!out.has(a)) out.set(a, []);
    for (let i = 0; i < c; i++) out.get(a).push(b);
  }
  const rings = [];
  for (const start of [...out.keys()]) {
    while ((out.get(start) || []).length) {
      const r = [];
      let cur = start, guard = 0;
      while (guard++ < 100000) {
        const list = out.get(cur);
        if (!list || !list.length) break;
        const nxt = list.shift();
        r.push(verts[cur]);
        cur = nxt;
        if (cur === start) break;
      }
      if (r.length >= 3 && Math.abs(signedArea2(r)) > 1e-9) rings.push(signedArea2(r) < 0 ? r.reverse() : r);
    }
  }
  return rings.length ? rings : [cleaned];
}

// Polygon an die Kachel-Bounds schneiden und in einfache Teil-Ringe zerlegen (kann 0, 1 oder mehr sein).
export function clipPolygonParts(points, bounds) {
  const ring = clipPolygon(points, bounds);
  if (ring.length < 3) return [];
  return splitClippedRing(ring);
}

// Welche Kachel-Kanten berührt das Polygon (Toleranz in Metern)?
export function clippedSides(points, bounds, tol = 1e-4) {
  const sides = [];
  if (points.some((p) => Math.abs(p[0] - bounds.xMin) <= tol)) sides.push('xMin');
  if (points.some((p) => Math.abs(p[0] - bounds.xMax) <= tol)) sides.push('xMax');
  if (points.some((p) => Math.abs(p[1] - bounds.zMin) <= tol)) sides.push('zMin');
  if (points.some((p) => Math.abs(p[1] - bounds.zMax) <= tol)) sides.push('zMax');
  return sides;
}
