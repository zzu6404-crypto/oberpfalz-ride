// Oberpfalz Ride – Querprüfung an den Kachelgrenzen.
// Prüft für alle exportierten Nachbar-Kacheln, ob Gebäude-Hälften und Straßen an der gemeinsamen
// Kante exakt zusammenpassen (gleiche Quelle, gleiche Höhe, gleiche Schnittabschnitte).
// Ein Haus darf in einer Kachel aus mehreren Teilen bestehen (bld-007a, bld-007b): Die Teile
// werden je LoD2-Quelle zusammengefasst und ihre Randabschnitte vereinigt.
// Aufruf: node tools/tiles/check-seams.mjs   → Exit 0 = alles passt, Exit 1 = Abweichung.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { TILES, pointInPolygon } from './grid.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TOL = 1e-3; // 1 mm

const exported = new Map();
for (const tile of Object.values(TILES)) {
  const dir = path.join(ROOT, 'tiles', tile.tileId, 'export');
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) continue;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!manifest.passed) continue;
  const extract = JSON.parse(fs.readFileSync(path.join(dir, 'extract.json'), 'utf8'));
  exported.set(tile.tileId, { tile, extract });
}

// Alle Punkte, an denen der Polygonrand die Linie (Achse = value) berührt oder kreuzt.
function edgeEvents(points, axis, value) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    const da = a[axis] - value, db = b[axis] - value;
    if (Math.abs(da) <= TOL) out.push(a[1 - axis]);
    if (Math.abs(db) <= TOL) out.push(b[1 - axis]);
    if (da * db < 0) {
      const t = -da / (db - da);
      out.push(a[1 - axis] + (b[1 - axis] - a[1 - axis]) * t);
    }
  }
  return out;
}

// Abschnitte auf der Kante, die wirklich im Polygon liegen. Dazu wird zwischen je zwei
// Randereignissen die Mitte genommen und knapp innerhalb der Kachel (sideDir) getestet.
function lineIntervals(points, axis, value, sideDir) {
  const pts = edgeEvents(points, axis, value).sort((a, b) => a - b);
  const uniq = [];
  for (const v of pts) if (!uniq.length || v - uniq[uniq.length - 1] > 1e-6) uniq.push(v);
  const out = [];
  for (let i = 0; i + 1 < uniq.length; i++) {
    const lo = uniq[i], hi = uniq[i + 1];
    if (hi - lo <= TOL) continue;
    const probe = [0, 0];
    probe[axis] = value + sideDir * 1e-3;
    probe[1 - axis] = (lo + hi) / 2;
    if (pointInPolygon(probe[0], probe[1], points)) out.push([lo, hi]);
  }
  return out;
}

function mergeIntervals(list) {
  const s = [...list].sort((p, q) => p[0] - q[0]);
  const out = [];
  for (const iv of s) {
    const last = out[out.length - 1];
    if (last && iv[0] <= last[1] + TOL) last[1] = Math.max(last[1], iv[1]);
    else out.push([iv[0], iv[1]]);
  }
  return out;
}

function sameIntervals(a, b) {
  if (a.length !== b.length) return false;
  return a.every((iv, i) => Math.abs(iv[0] - b[i][0]) <= TOL && Math.abs(iv[1] - b[i][1]) <= TOL);
}

// Gebäude einer Kachel, die die Kante berühren – gruppiert nach LoD2-Quelle (sourceIndex).
function touchingGroups(extract, axis, value, sideDir) {
  const groups = new Map();
  for (const b of extract.buildings) {
    if (!edgeEvents(b.footprint, axis, value).length) continue;
    let g = groups.get(b.sourceIndex);
    if (!g) {
      g = { ids: [], intervals: [], heightM: b.heightM, eaveHeightM: b.eaveHeightM, roofRiseM: b.roofRiseM };
      groups.set(b.sourceIndex, g);
    }
    g.ids.push(b.id);
    g.intervals.push(...lineIntervals(b.footprint, axis, value, sideDir));
  }
  for (const g of groups.values()) { g.intervals = mergeIntervals(g.intervals); g.ids = g.ids.join('+'); }
  return groups;
}

// Randpunkte der Straßen auf der Kante (Endpunkte auf der Kante und Schnitte mitten im Segment).
function roadEdgePoints(road, axis, value) {
  const pts = [];
  for (const seg of road.segments) {
    const [a, b] = seg;
    for (const p of seg) if (Math.abs(p[axis] - value) <= TOL) pts.push({ v: p[1 - axis], w: road.widthM });
    const da = a[axis] - value, db = b[axis] - value;
    if (da * db < 0) {
      const t = -da / (db - da);
      pts.push({ v: a[1 - axis] + (b[1 - axis] - a[1 - axis]) * t, w: road.widthM });
    }
  }
  return pts;
}

const problems = [];
let pairs = 0, sourcePairsChecked = 0, roadsChecked = 0;
const seenSourcePairs = [];

for (const [idA, A] of exported) {
  for (const [idB, B] of exported) {
    if (idA >= idB) continue;
    const ta = A.tile, tb = B.tile;
    let axis = null, value = null;
    if (ta.grid.row === tb.grid.row && tb.grid.col === ta.grid.col + 1) {
      axis = 0; value = ta.bounds.xMax; // A links (xMax), B rechts (xMin)
    } else if (ta.grid.col === tb.grid.col && tb.grid.row === ta.grid.row + 1) {
      axis = 1; value = ta.bounds.zMax; // A oben (zMax), B unten (zMin)
    } else continue;
    pairs++;

    // ── Gebäude ──────────────────────────────────────────────────────────
    const gA = touchingGroups(A.extract, axis, value, -1); // Kachelinneres von A: kleinere Koordinate
    const gB = touchingGroups(B.extract, axis, value, +1); // Kachelinneres von B: größere Koordinate
    const keys = new Set([...gA.keys(), ...gB.keys()]);
    for (const key of keys) {
      const a = gA.get(key), b = gB.get(key);
      const lenA = a ? a.intervals.reduce((s, iv) => s + iv[1] - iv[0], 0) : 0;
      const lenB = b ? b.intervals.reduce((s, iv) => s + iv[1] - iv[0], 0) : 0;
      if (!a || !b) {
        // Kein Gegenstück: nur erlaubt, wenn die Berührung punktförmig (Länge 0) ist
        if (Math.max(lenA, lenB) > TOL) {
          const side = a ? `${idA}/${a.ids}` : `${idB}/${b.ids}`;
          problems.push(`${side} (Quelle ${key}) berührt die Kante auf ${Math.max(lenA, lenB).toFixed(2)} m, aber die Nachbarkachel hat kein Gegenstück`);
        }
        continue;
      }
      sourcePairsChecked++;
      seenSourcePairs.push(`${a.ids} ↔ ${b.ids}`);
      if (!sameIntervals(a.intervals, b.intervals)) {
        problems.push(`${idA}/${a.ids} vs ${idB}/${b.ids}: Randabschnitte verschieden ${JSON.stringify(a.intervals)} vs ${JSON.stringify(b.intervals)}`);
      }
      for (const f of ['heightM', 'eaveHeightM', 'roofRiseM']) {
        if (a[f] !== b[f]) problems.push(`${idA}/${a.ids} vs ${idB}/${b.ids}: ${f} ${a[f]} vs ${b[f]}`);
      }
    }

    // ── Straßen ──────────────────────────────────────────────────────────
    for (const [id, X, other] of [[idA, A, B], [idB, B, A]]) {
      for (const r of X.extract.roads) {
        for (const p of roadEdgePoints(r, axis, value)) {
          const match = other.extract.roads.some((q) => Math.abs(q.widthM - p.w) <= TOL
            && roadEdgePoints(q, axis, value).some((pq) => Math.abs(pq.v - p.v) <= TOL && Math.abs(pq.w - p.w) <= TOL));
          roadsChecked++;
          if (!match) problems.push(`${id}/${r.id} (${r.name ?? 'ohne Namen'}, Breite ${p.w}) trifft Kante bei ${p.v.toFixed(3)}, aber kein Gegenstück in der Nachbarkachel`);
        }
      }
    }
  }
}

if (!exported.size) console.log('Keine exportierten Kacheln gefunden.');
console.log(`Kachelgrenzen geprüft: ${pairs} Nachbarpaar(e), ${sourcePairsChecked} Gebäude-Hälften (${seenSourcePairs.join('; ')}), ${roadsChecked} Straßen-Randpunkte.`);
if (problems.length) {
  console.log(`ABWEICHUNGEN: ${problems.length}`);
  for (const p of problems) console.log(' - ' + p);
  process.exit(1);
}
console.log('Kachelgrenzen: alles passt (Toleranz 1 mm).');
