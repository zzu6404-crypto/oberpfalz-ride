// Oberpfalz Ride – Mesh-Agent für eine Kachel aus dem festen Raster (tools/tiles/grid.mjs).
// Einziges Dateninput: tiles/<TILE>/extract.json. Feste Bounds und Clip-Hilfen: tools/tiles/grid.mjs.
// Baut pro Gebäude ein geschlossenes Einzel-Mesh, dazu Fahrbahn-, Gehweg- und Collider-Layer.
// Keine Logos/Canvas, keine Props, keine POIs, keine Berge; nichts außerhalb der Bounds.
// Aufruf: node tools/tiles/build-tile-mesh.mjs --tile T0002   (Standard: T0001)
import fs from 'node:fs';
import {
  tileFromArgv, assertFixedBounds, clipPolygonParts, round, polygonArea, insideBounds,
} from './grid.mjs';

const TILE = tileFromArgv();
const B = TILE.bounds;
assertFixedBounds(TILE.tileId, B);

const TILE_DIR = new URL(`../../tiles/${TILE.tileId}/`, import.meta.url);
const EXTRACT_PATH = new URL('extract.json', TILE_DIR);
const STAGING_PATH = new URL('staging/mesh.json', TILE_DIR);
const extract = JSON.parse(fs.readFileSync(EXTRACT_PATH, 'utf8'));
if (extract.tileId !== TILE.tileId) throw new Error(`Extract gehört zu ${extract.tileId}, erwartet ${TILE.tileId}`);
assertFixedBounds(extract.tileId, extract.bounds);

const EPS = 1e-9;
const r3 = (v) => { const r = round(v, 3); return r === 0 || Object.is(r, -0) ? 0 : r; };
const v3 = (x, y, z) => [r3(x), r3(y), r3(z)];

// ── 2D-Triangulierung (Ear Clipping, alle Ringpunkte bleiben erhalten) ──
function cleanRing(points) {
  const ring = [];
  for (const p of points) {
    const q = ring[ring.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7) ring.push([p[0], p[1]]);
  }
  while (ring.length > 1 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) <= 1e-7) ring.pop();
  return ring;
}
function signedArea2(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]);
  return a / 2;
}
function cross2(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
// Punkt in oder auf einem CCW-Dreieck?
function inTriangleInclusive(p, a, b, c, eps = 1e-9) {
  return cross2(a, b, p) >= -eps && cross2(b, c, p) >= -eps && cross2(c, a, p) >= -eps;
}

// Liefert { ring (CCW in x/z), tris: [[i,j,k], ...] } mit i,j,k-Indizes in ring.
// Jedes Dreieck ist in x/z gegen den Uhrzeigersinn (3D-Normale zeigt nach -y).
function triangulatePolygon2D(input) {
  let ring = cleanRing(input);
  if (ring.length < 3) throw new Error('Polygon hat weniger als 3 Punkte');
  if (signedArea2(ring) < 0) ring.reverse();
  const n = ring.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  const tris = [];
  let guard = 0;
  const maxGuard = n * n * 8;

  while (idx.length > 3 && guard < maxGuard) {
    guard++;
    const m = idx.length;
    let found = -1;
    // 1) strikt konvexes Ohr, kein anderer Punkt im oder auf dem Dreieck
    for (let k = 0; k < m; k++) {
      const ia = idx[(k - 1 + m) % m], ib = idx[k], ic = idx[(k + 1) % m];
      const a = ring[ia], b = ring[ib], c = ring[ic];
      if (cross2(a, b, c) <= 1e-10) continue;
      let bad = false;
      for (let q = 0; q < m; q++) {
        const iq = idx[q];
        if (iq === ia || iq === ib || iq === ic) continue;
        if (inTriangleInclusive(ring[iq], a, b, c, 1e-9)) { bad = true; break; }
      }
      if (bad) continue;
      found = k;
      break;
    }
    // 2) Notfall: flachstes konvexes Ohr, das keinen Punkt strikt im Inneren hat (Kollinearität auf der Diagonale)
    if (found < 0) {
      let bestArea = Infinity;
      for (let k = 0; k < m; k++) {
        const ia = idx[(k - 1 + m) % m], ib = idx[k], ic = idx[(k + 1) % m];
        const a = ring[ia], b = ring[ib], c = ring[ic];
        const area2 = cross2(a, b, c);
        if (area2 <= 1e-10) continue;
        let bad = false;
        for (let q = 0; q < m; q++) {
          const iq = idx[q];
          if (iq === ia || iq === ib || iq === ic) continue;
          if (inTriangleInclusive(ring[iq], a, b, c, -1e-9)) {
            // strikt innen?
            const s1 = cross2(a, b, ring[iq]), s2 = cross2(b, c, ring[iq]), s3 = cross2(c, a, ring[iq]);
            if (s1 > 1e-9 && s2 > 1e-9 && s3 > 1e-9) { bad = true; break; }
          }
        }
        if (!bad && area2 < bestArea) { bestArea = area2; found = k; }
      }
    }
    if (found < 0) throw new Error('Polygon nicht triangulierbar (kein gültiges Ohr gefunden)');
    tris.push([idx[(found - 1 + m) % m], idx[found], idx[(found + 1) % m]]);
    idx.splice(found, 1);
  }
  if (idx.length === 3) {
    if (cross2(ring[idx[0]], ring[idx[1]], ring[idx[2]]) <= 1e-10) throw new Error('Rest-Dreieck entartet');
    tris.push([...idx]);
  }
  if (tris.length !== n - 2) throw new Error(`Triangulierung ergab ${tris.length} statt ${n - 2} Dreiecke`);
  return { ring, tris };
}

// ── Gebäude: geschlossenes Prisma (Boden y=0, Dach y=heightM) ───────────
function buildBuildingMesh(b) {
  if (!Array.isArray(b.footprint) || b.footprint.length < 3) throw new Error(`${b.id}: Grundriss fehlt oder ist zu kurz`);
  if (typeof b.heightM !== 'number' || !Number.isFinite(b.heightM) || b.heightM <= 0) {
    throw new Error(`${b.id}: heightM ist null/ungültig – Höhe wird nicht geraten`);
  }
  for (const p of b.footprint) {
    if (!insideBounds(p[0], p[1], B, 1e-6)) throw new Error(`${b.id}: Grundrisspunkt außerhalb der Bounds: ${p}`);
  }
  const { ring, tris } = triangulatePolygon2D(b.footprint);
  const n = ring.length;
  const h = r3(b.heightM);
  const positions = [];
  for (const p of ring) positions.push(...v3(p[0], 0, p[1]));
  for (const p of ring) positions.push(...v3(p[0], h, p[1]));
  const indices = [];
  // Boden: CCW in x/z → Normale -y (nach außen unten)
  for (const [i, j, k] of tris) indices.push(i, j, k);
  // Dach: umgekehrt → Normale +y (nach außen oben)
  for (const [i, j, k] of tris) indices.push(n + i, n + k, n + j);
  // Seitenwände: pro Ringkante i→j (CCW) zwei Dreiecke mit Normale nach außen
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const bi = i, bj = j, ti = n + i, tj = n + j;
    indices.push(bi, tj, bj);
    indices.push(bi, ti, tj);
  }
  const mesh = {
    id: `mesh-${b.id}`,
    buildingId: b.id,
    kind: 'building',
    positions,
    indices,
    vertexCount: positions.length / 3,
    triangleCount: indices.length / 3,
    closed: true,
    heightM: h,
    clipped: !!b.clipped,
    clippedAt: Array.isArray(b.clippedAt) ? [...b.clippedAt] : [],
  };
  checkClosedBuildingMesh(mesh);
  return mesh;
}

function edgeKey(a, b) { return a < b ? `${a}|${b}` : `${b}|${a}`; }
function checkClosedBuildingMesh(mesh) {
  const { positions, indices, vertexCount } = mesh;
  if (positions.length % 3 !== 0 || positions.length / 3 !== vertexCount) throw new Error(`${mesh.id}: Positionslänge stimmt nicht`);
  if (indices.length % 3 !== 0) throw new Error(`${mesh.id}: Indexlänge nicht durch 3 teilbar`);
  if (indices.some((i) => !Number.isInteger(i) || i < 0 || i >= vertexCount)) throw new Error(`${mesh.id}: Index außerhalb des Meshes`);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (![x, y, z].every(Number.isFinite)) throw new Error(`${mesh.id}: ungültige Koordinate`);
    if (!insideBounds(x, z, B, 1e-6)) throw new Error(`${mesh.id}: Vertex außerhalb der Bounds: ${x},${z}`);
    if (y < 0) throw new Error(`${mesh.id}: Vertex unter y=0`);
  }
  const edges = new Map();
  const used = new Set();
  let vol6 = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const ia = indices[t], ib = indices[t + 1], ic = indices[t + 2];
    if (ia === ib || ib === ic || ia === ic) throw new Error(`${mesh.id}: doppelter Index im Dreieck`);
    used.add(ia); used.add(ib); used.add(ic);
    const a = [positions[ia * 3], positions[ia * 3 + 1], positions[ia * 3 + 2]];
    const b = [positions[ib * 3], positions[ib * 3 + 1], positions[ib * 3 + 2]];
    const c = [positions[ic * 3], positions[ic * 3 + 1], positions[ic * 3 + 2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const area = 0.5 * Math.hypot(nx, ny, nz);
    if (area <= 1e-8) throw new Error(`${mesh.id}: entartetes Dreieck (Fläche ${area})`);
    vol6 += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    for (const [p, q] of [[ia, ib], [ib, ic], [ic, ia]]) {
      const k = edgeKey(p, q);
      let e = edges.get(k);
      if (!e) { e = { count: 0, fwd: 0, bwd: 0 }; edges.set(k, e); }
      e.count++;
      if (p < q) e.fwd++; else e.bwd++;
    }
  }
  if (used.size !== vertexCount) throw new Error(`${mesh.id}: ${vertexCount - used.size} ungenutzte Vertices`);
  let open = 0, nonManifold = 0, flipped = 0;
  for (const e of edges.values()) {
    if (e.count === 1) open++;
    else if (e.count > 2) nonManifold++;
    else if (e.fwd !== 1 || e.bwd !== 1) flipped++;
  }
  if (open || nonManifold || flipped) throw new Error(`${mesh.id}: Mesh nicht geschlossen (offen ${open}, nicht-mannigfaltig ${nonManifold}, Orientierung ${flipped})`);
  const F = indices.length / 3, E = edges.size, V = vertexCount;
  if (V - E + F !== 2) throw new Error(`${mesh.id}: Eulerscharakteristik ${V - E + F} statt 2`);
  if (vol6 / 6 <= 0) throw new Error(`${mesh.id}: Volumen nicht positiv (${vol6 / 6})`);
  return vol6 / 6;
}

// ── Straßen-/Gehweg-Bänder ──────────────────────────────────────────────
function mergePolylines(segments) {
  const lines = [];
  for (const seg of segments) {
    const a = [seg[0][0], seg[0][1]], b = [seg[1][0], seg[1][1]];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7) continue;
    const last = lines[lines.length - 1];
    if (last) {
      const end = last[last.length - 1];
      if (Math.hypot(end[0] - a[0], end[1] - a[1]) <= 1e-6) { last.push(b); continue; }
      if (Math.hypot(end[0] - b[0], end[1] - b[1]) <= 1e-6) { last.push(a); continue; }
    }
    lines.push([a, b]);
  }
  return lines;
}

// Band mit Gehrungsschnitt (Miter begrenzt) um einen Linienzug; Rückgabe Polygon [x,z].
function ribbonPolygon(points, halfWidth) {
  const p = [];
  for (const q of points) {
    const prev = p[p.length - 1];
    if (!prev || Math.hypot(q[0] - prev[0], q[1] - prev[1]) > 1e-7) p.push(q);
  }
  if (p.length < 2) throw new Error('Band aus zu kurzem Linienzug');
  const segN = [];
  for (let i = 1; i < p.length; i++) {
    const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1];
    const len = Math.hypot(dx, dz);
    // linke Normale in x/z
    segN.push([-dz / len, dx / len]);
  }
  const left = [], right = [];
  for (let i = 0; i < p.length; i++) {
    let nx, nz, miter = halfWidth;
    if (i === 0) { [nx, nz] = segN[0]; }
    else if (i === p.length - 1) { [nx, nz] = segN[segN.length - 1]; }
    else {
      const n1 = segN[i - 1], n2 = segN[i];
      let bx = n1[0] + n2[0], bz = n1[1] + n2[1];
      const bl = Math.hypot(bx, bz);
      if (bl < 1e-9) { nx = n2[0]; nz = n2[1]; }
      else {
        bx /= bl; bz /= bl;
        const cosHalf = bx * n2[0] + bz * n2[1];
        nx = bx; nz = bz;
        miter = halfWidth / Math.min(1, Math.max(0.35, cosHalf));
      }
    }
    left.push([p[i][0] + nx * miter, p[i][1] + nz * miter]);
    right.push([p[i][0] - nx * miter, p[i][1] - nz * miter]);
  }
  return [...left, ...right.reverse()];
}

// Liefert eine oder mehrere Flächen (ein Band kann an der Kachelkante in mehrere Teile zerfallen).
function buildSurface(id, road, polyline, halfWidth, y) {
  const rawPoly = ribbonPolygon(polyline, halfWidth);
  const parts = clipPolygonParts(rawPoly, B).filter((p) => p.length >= 3 && polygonArea(p) > 0.02);
  if (!parts.length) throw new Error(`${road.id}/${id}: Band außerhalb der Bounds oder leer`);
  return parts.map((clipped, partIdx) => {
    const sid = parts.length > 1 ? `${id}${String.fromCharCode(97 + partIdx)}` : id;
    const { ring, tris } = triangulatePolygon2D(clipped);
    const positions = [];
    for (const p of ring) {
      if (!insideBounds(p[0], p[1], B, 1e-6)) throw new Error(`${road.id}/${sid}: Eckpunkt außerhalb der Bounds: ${p}`);
      positions.push(...v3(p[0], y, p[1]));
    }
    // ring ist CCW in x/z → Dreiecke (i,k,j) zeigen mit der Normale nach +y (oben)
    const indices = [];
    for (const [i, j, k] of tris) indices.push(i, k, j);
    for (let t = 0; t < indices.length; t += 3) {
      const ia = indices[t], ib = indices[t + 1], ic = indices[t + 2];
      const ax = positions[ia * 3], az = positions[ia * 3 + 2];
      const bx = positions[ib * 3], bz = positions[ib * 3 + 2];
      const cx = positions[ic * 3], cz = positions[ic * 3 + 2];
      // 3D-Normale y = (b-a)_z*(c-a)_x - (b-a)_x*(c-a)_z > 0
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      if (ny <= 1e-9) throw new Error(`${road.id}/${sid}: Fläche zeigt nicht nach oben (ny=${ny})`);
    }
    return {
      id: sid,
      roadId: road.id,
      name: road.name ?? null,
      widthM: r3(halfWidth * 2),
      positions,
      indices,
      triangleCount: indices.length / 3,
    };
  });
}

// ── Bauen ───────────────────────────────────────────────────────────────
if (!Array.isArray(extract.buildings) || !Array.isArray(extract.roads)) throw new Error('Extract enthält buildings/roads nicht');
const meshes = extract.buildings.map(buildBuildingMesh);

const SIDEWALK_EDGE_M = 1.8;
const ROAD_Y = 0.04;
const SIDEWALK_Y = 0.02;
const roadSurfaces = [];
const sidewalkSurfaces = [];
for (const road of extract.roads) {
  if (typeof road.widthM !== 'number' || !Number.isFinite(road.widthM) || road.widthM <= 0) {
    throw new Error(`${road.id}: widthM ist null/ungültig – Breite wird nicht geraten`);
  }
  if (!Array.isArray(road.segments) || !road.segments.length) throw new Error(`${road.id}: keine Segmente`);
  const lines = mergePolylines(road.segments);
  if (!lines.length) throw new Error(`${road.id}: keine gültigen Linienzüge`);
  lines.forEach((line, i) => {
    roadSurfaces.push(...buildSurface(`${road.id}-s${i + 1}`, road, line, road.widthM / 2, ROAD_Y));
    const walks = buildSurface(`sidewalk-${road.id.slice(5)}-s${i + 1}`, road, line, road.widthM / 2 + SIDEWALK_EDGE_M, SIDEWALK_Y);
    for (const walk of walks) {
      walk.roadWidthM = r3(road.widthM);
      sidewalkSurfaces.push(walk);
    }
  });
}

const colliders = extract.buildings.map((b) => {
  if (typeof b.heightM !== 'number' || !Number.isFinite(b.heightM) || b.heightM <= 0) {
    throw new Error(`${b.id}: heightM fehlt für Collider`);
  }
  for (const p of b.footprint) if (!insideBounds(p[0], p[1], B, 1e-6)) throw new Error(`${b.id}: Collider außerhalb der Bounds`);
  return {
    id: `col-${b.id}`,
    buildingId: b.id,
    footprint: b.footprint.map((p) => [p[0], p[1]]),
    minY: 0,
    maxY: r3(b.heightM),
  };
});

// ── Abschlussprüfungen gegen Extract ────────────────────────────────────
if (meshes.length !== extract.buildings.length) throw new Error('Mesh-Anzahl weicht von Gebäudeanzahl ab');
if (new Set(meshes.map((m) => m.buildingId)).size !== extract.buildings.length) throw new Error('Nicht genau ein Mesh pro Gebäude');
if (colliders.length !== extract.buildings.length) throw new Error('Collider-Anzahl weicht von Gebäudeanzahl ab');
if (new Set(colliders.map((c) => c.buildingId)).size !== extract.buildings.length) throw new Error('Nicht genau ein Collider pro Gebäude');
for (const b of extract.buildings) {
  const m = meshes.find((x) => x.buildingId === b.id);
  const c = colliders.find((x) => x.buildingId === b.id);
  if (!m || !c) throw new Error(`${b.id}: Mesh oder Collider fehlt`);
  if (m.heightM !== r3(b.heightM) || c.maxY !== r3(b.heightM)) throw new Error(`${b.id}: Höhe weicht vom JSON ab`);
  const srcSide = Array.isArray(b.clippedAt) ? [...b.clippedAt].sort().join(',') : '';
  const outSide = [...m.clippedAt].sort().join(',');
  if (!!b.clipped !== m.clipped || srcSide !== outSide) throw new Error(`${b.id}: Rand-Clip weicht vom JSON ab`);
  if (c.footprint.length !== b.footprint.length || c.footprint.some((p, i) => p[0] !== b.footprint[i][0] || p[1] !== b.footprint[i][1])) {
    throw new Error(`${b.id}: Collider-Grundriss weicht vom JSON ab`);
  }
}
const roadIds = new Set(extract.roads.map((r) => r.id));
for (const r of extract.roads) {
  if (!roadSurfaces.some((s) => s.roadId === r.id)) throw new Error(`${r.id}: keine Fahrbahnfläche`);
  if (!sidewalkSurfaces.some((s) => s.roadId === r.id)) throw new Error(`${r.id}: keine Gehwegfläche`);
}
for (const s of [...roadSurfaces, ...sidewalkSurfaces]) {
  if (!roadIds.has(s.roadId)) throw new Error(`${s.id}: unbekannte roadId ${s.roadId}`);
  if (s.positions.length % 3 !== 0 || s.indices.length % 3 !== 0) throw new Error(`${s.id}: kaputte Puffer`);
  for (let i = 0; i < s.positions.length; i += 3) {
    const x = s.positions[i], y = s.positions[i + 1], z = s.positions[i + 2];
    if (![x, y, z].every(Number.isFinite)) throw new Error(`${s.id}: ungültige Koordinate`);
    if (!insideBounds(x, z, B, 1e-6)) throw new Error(`${s.id}: Vertex außerhalb der Bounds: ${x},${z}`);
    if (y < 0) throw new Error(`${s.id}: Vertex unter y=0`);
  }
  if (s.indices.some((i) => !Number.isInteger(i) || i < 0 || i >= s.positions.length / 3)) throw new Error(`${s.id}: Index ungültig`);
}

const out = {
  schema: 'oberpfalz-tile-mesh/1',
  tileId: TILE.tileId,
  gridId: TILE.gridId,
  tileNo: TILE.tileNo,
  name: TILE.name,
  bounds: { xMin: B.xMin, xMax: B.xMax, zMin: B.zMin, zMax: B.zMax },
  units: 'm',
  meshes,
  layers: {
    road: { y: ROAD_Y, surfaces: roadSurfaces },
    sidewalk: { y: SIDEWALK_Y, edgeM: SIDEWALK_EDGE_M, surfaces: sidewalkSurfaces },
    collider: { type: 'footprint-prism', colliders },
  },
  stats: {
    buildings: extract.buildings.length,
    buildingMeshes: meshes.length,
    roadSurfaces: roadSurfaces.length,
    sidewalkSurfaces: sidewalkSurfaces.length,
    colliders: colliders.length,
  },
};

const outDir = new URL('staging/', TILE_DIR);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(STAGING_PATH, JSON.stringify(out, null, 2) + '\n');
console.log(`Mesh-Agent ${TILE.tileId} → tiles/${TILE.tileId}/staging/mesh.json`);
console.log('Gebäude-Meshes:', meshes.length, '| geschlossen:', meshes.filter((m) => m.closed).length,
  '| alle Kanten doppelt, Eulerscharakteristik 2, Volumen positiv');
console.log('Straßenflächen:', roadSurfaces.length, '| Gehwegflächen:', sidewalkSurfaces.length, '| Collider:', colliders.length);
console.log('Straßen:', [...new Set(roadSurfaces.map((s) => `${s.roadId}(${s.triangleCount} Tris)`))].join(' | '));
