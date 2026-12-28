// Oberpfalz Ride – Extractor-Agent für eine Kachel aus dem festen Raster (tools/tiles/grid.mjs).
// Quelle: LoD2 Bayern (Häuser, Höhen), OpenStreetMap (Straßen, POIs, Adressen), Projekt-Straßenindex.
// Fehlende Details bleiben null. Nichts wird geraten oder erfunden.
// Aufruf: node tools/tiles/extract-tile.mjs --tile T0002   (Standard: T0001)
import fs from 'node:fs';
import { RAW } from '../../game/src/city-data.js';
import { decodeCity } from '../../game/src/world-util.js';
import {
  tileFromArgv, assertFixedBounds, clipPolygonParts, clipSegment, clippedSides,
  polygonArea, pointInPolygon, insideBounds, round,
} from './grid.mjs';

const TILE = tileFromArgv();
const B = TILE.bounds;
assertFixedBounds(TILE.tileId, B);

const C = decodeCity(RAW);
const LAT0 = RAW.lat0, LON0 = RAW.lon0;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const prj = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
const asText = (v) => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s ? s : null;
};
const asNumber = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const asInt = (v) => {
  const n = asNumber(v);
  return n !== null && Number.isInteger(n) ? n : null;
};
const r3 = (p) => [round(p[0], 3), round(p[1], 3)];

const rawNodes = JSON.parse(fs.readFileSync(new URL('../../game/osm/raw/osm-nodes.json', import.meta.url), 'utf8')).elements;
const rawWays = JSON.parse(fs.readFileSync(new URL('../../game/osm/raw/osm-ways.json', import.meta.url), 'utf8')).elements;
const nodeXZ = (n) => (n && Number.isFinite(n.lat) && Number.isFinite(n.lon) ? prj(n.lat, n.lon) : null);
const wayXZ = (w) => (w && Array.isArray(w.geometry) && w.geometry.length
  ? w.geometry.map((g) => prj(g.lat, g.lon))
  : null);

// ── 1) Gebäude aus LoD2 (nur Grundriss-Teile in dieser Kachel) ──────────
// OSM-Hilfsdaten für Adressen und Namen (nur echte, eindeutige Treffer).
const osmAddrNodes = rawNodes
  .filter((n) => n.tags && asText(n.tags['addr:street']) && asText(n.tags['addr:housenumber']) && nodeXZ(n))
  .map((n) => ({
    street: asText(n.tags['addr:street']),
    number: asText(n.tags['addr:housenumber']),
    text: `${asText(n.tags['addr:street'])} ${asText(n.tags['addr:housenumber'])}`,
    xz: nodeXZ(n),
  }));
const osmBuildingWays = rawWays
  .filter((w) => w.tags && (w.tags.building || w.tags['building:part']) && wayXZ(w) && wayXZ(w).length >= 3)
  .map((w) => {
    const pts = wayXZ(w);
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return { tags: w.tags, pts, cx, cz };
  });

function uniqueOrNull(values) {
  const set = [...new Set(values.filter((v) => v !== null && v !== undefined))];
  return set.length === 1 ? set[0] : null;
}

const buildings = [];
C.blds.forEach((b, index) => {
  // Grundriss zuschneiden. Zerfällt ein Haus an der Kachelkante in mehrere Teile, entsteht je Teil
  // eine eigene Zeile mit Suffix (bld-007a, bld-007b) und partIndex/partCount.
  const parts = clipPolygonParts(b.p, B)
    .map((poly) => ({ poly, area: polygonArea(poly) }))
    .filter((p) => p.poly.length >= 3 && p.area > 0.05);
  if (!parts.length) return;

  // Höhen aus LoD2. Wände enthalten auch Giebelwände, deshalb ist der höchste Wandpunkt
  // NICHT die Traufe. Traufe = niedrigster Dachpunkt (b.roofs), Dachoberkante = höchster Punkt.
  const wallY = b.walls.flat().map((p) => p[1]).filter(Number.isFinite);
  const roofY = b.roofs.flat().map((p) => p[1]).filter(Number.isFinite);
  const eaveRaw = roofY.length ? Math.min(...roofY) : null;
  const topRaw = [...wallY, ...roofY].length ? Math.max(...wallY, ...roofY) : null;
  const heightM = topRaw === null ? null : round(topRaw, 2);
  const eaveHeightM = eaveRaw === null ? null : round(eaveRaw, 2);
  const roofRiseM = heightM === null || eaveHeightM === null ? null : round(heightM - eaveHeightM, 2);

  // Adresse: zuerst LoD2-Adresse, sonst genau ein OSM-Adressknoten im echten Grundriss.
  let address = asText(b.a);
  if (address === null) {
    const found = osmAddrNodes.filter((a) => pointInPolygon(a.xz[0], a.xz[1], b.p));
    const uniq = [...new Set(found.map((a) => a.text))];
    address = uniq.length === 1 ? uniq[0] : null;
  }

  // OSM-Gebäudewege, deren Mittelpunkt im LoD2-Grundriss liegt.
  const matched = osmBuildingWays.filter((w) => pointInPolygon(w.cx, w.cz, b.p));
  let name = null;
  if (matched.length > 0) {
    const allNamed = matched.every((w) => asText(w.tags.name || w.tags.loc_name));
    if (allNamed) name = uniqueOrNull(matched.map((w) => asText(w.tags.name || w.tags.loc_name)));
  }
  let roofShape = null;
  if (matched.length > 0) {
    const allRoof = matched.every((w) => asText(w.tags['roof:shape']));
    if (allRoof) roofShape = uniqueOrNull(matched.map((w) => asText(w.tags['roof:shape'])));
  }
  let floors = null;
  if (matched.length > 0) {
    const lv = matched.map((w) => asInt(w.tags['building:levels']));
    if (lv.every((v) => v !== null) && new Set(lv).size === 1) floors = lv[0];
  }

  parts.forEach(({ poly }, partIndex) => {
    const footprint = poly.map(r3);
    // Nach Rundung noch einmal prüfen (Rand bleibt exakt auf der Kante).
    for (const p of footprint) if (!insideBounds(p[0], p[1], B, 1e-9)) {
      throw new Error(`bld ${index}: Grundrisspunkt außerhalb der Bounds: ${p}`);
    }
    const sides = clippedSides(footprint, B, 1e-4);
    buildings.push({
      _idx: index,
      _part: partIndex,
      _parts: parts.length,
      footprint,
      clipped: sides.length > 0,
      clippedAt: sides,
      heightM,
      eaveHeightM,
      roofRiseM,
      address,
      name,
      kind: b.k || null,
      style: b.st || null,
      roofShape,
      floors,
      source: 'lod2-bayern',
      sourceIndex: index,
    });
  });
});
buildings.sort((a, b) => a._idx - b._idx || a._part - b._part);
let bldNo = 0;
const buildingRows = buildings.map((b) => {
  const { _idx, _part, _parts, ...rest } = b;
  if (_part === 0) bldNo++;
  const id = `bld-${String(bldNo).padStart(3, '0')}${_parts > 1 ? String.fromCharCode(97 + _part) : ''}`;
  return _parts > 1 ? { id, ...rest, partIndex: _part + 1, partCount: _parts } : { id, ...rest };
});

// ── 2) Straßen aus dem Projekt-Straßenindex, an die Bounds geclippt ─────
const rawHighways = rawWays
  .filter((w) => w.tags && w.tags.highway && wayXZ(w) && wayXZ(w).length >= 2)
  .map((w) => ({ name: asText(w.tags.name), tags: w.tags, pts: wayXZ(w) }));

function ptSegDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-9) return Math.hypot(px - a[0], pz - a[1]);
  let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}
function geomNear(roadPts, rawPts, tol = 14) {
  for (const p of roadPts) for (let i = 1; i < rawPts.length; i++) {
    if (ptSegDist(p[0], p[1], rawPts[i - 1], rawPts[i]) <= tol) return true;
  }
  for (const p of rawPts) for (let i = 1; i < roadPts.length; i++) {
    if (ptSegDist(p[0], p[1], roadPts[i - 1], roadPts[i]) <= tol) return true;
  }
  return false;
}

const roads = [];
C.roads.forEach((r, index) => {
  const name = asText(r.n);
  const segments = [];
  for (let i = 1; i < r.p.length; i++) {
    const c = clipSegment(r.p[i - 1], r.p[i], B);
    if (!c) continue;
    const a = r3(c[0]), b = r3(c[1]);
    if (!insideBounds(a[0], a[1], B, 1e-9) || !insideBounds(b[0], b[1], B, 1e-9)) {
      throw new Error(`road ${index}: Segment außerhalb der Bounds`);
    }
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) continue;
    segments.push([a, b]);
  }
  if (!segments.length) return;

  // highway/surface/lanes/maxspeed nur aus passenden OSM-Wegen mit gleichem Namen.
  let highway = null, surface = null, lanes = null, maxspeed = null;
  if (name !== null) {
    const matched = rawHighways.filter((w) => w.name === name && geomNear(r.p, w.pts));
    if (matched.length) {
      const pickAll = (key) => {
        const vals = matched.map((w) => asText(w.tags[key]));
        return vals.every((v) => v !== null) ? uniqueOrNull(vals) : null;
      };
      highway = pickAll('highway');
      surface = pickAll('surface');
      maxspeed = pickAll('maxspeed');
      const lv = matched.map((w) => asInt(w.tags.lanes));
      if (lv.every((v) => v !== null) && new Set(lv).size === 1) lanes = lv[0];
    }
  }
  roads.push({
    _idx: index,
    name,
    widthM: Number.isFinite(r.w) ? r.w : null,
    class: Number.isFinite(r.c) ? r.c : null,
    highway,
    surface,
    lanes,
    maxspeed,
    segments,
    source: 'openstreetmap',
  });
});
roads.sort((a, b) => a._idx - b._idx);
const roadRows = roads.map((r, i) => {
  const { _idx, ...rest } = r;
  return { id: `road-${String(i + 1).padStart(3, '0')}`, ...rest };
});

// ── 3) POIs aus OpenStreetMap (nur innerhalb der Bounds) ───────────────
const POI_KEYS = ['shop', 'amenity', 'tourism', 'office', 'healthcare', 'craft', 'leisure', 'historic'];
const NON_POI_AMENITIES = new Set([
  'bench', 'waste_basket', 'parking', 'bicycle_parking', 'recycling',
  'vending_machine', 'toilets', 'shelter', 'drinking_water',
]);
function categoryOf(t) {
  for (const key of POI_KEYS) {
    const val = asText(t[key]);
    if (!val) continue;
    if (key === 'amenity' && NON_POI_AMENITIES.has(val)) return null;
    return `${key}:${val}`;
  }
  return null;
}
function poiFromTags(t, x, z, osmType, osmId) {
  const name = asText(t.name);
  if (!name) return null;
  const category = categoryOf(t);
  if (!category) return null;
  const street = asText(t['addr:street']);
  const hn = asText(t['addr:housenumber']);
  return {
    name,
    category,
    x: round(x, 3),
    z: round(z, 3),
    address: street && hn ? `${street} ${hn}` : null,
    openingHours: asText(t.opening_hours),
    website: asText(t.website) || asText(t['contact:website']),
    phone: asText(t.phone) || asText(t['contact:phone']),
    source: 'openstreetmap',
    osmType,
    osmId,
  };
}
function wayCentroid(pts) {
  const closed = pts.length >= 4 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6;
  if (closed) {
    const ring = pts.slice(0, -1);
    let a = 0, cx = 0, cz = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
      a += f; cx += (ring[j][0] + ring[i][0]) * f; cz += (ring[j][1] + ring[i][1]) * f;
    }
    if (Math.abs(a) > 1e-9) return [cx / (3 * a), cz / (3 * a)];
  }
  return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
}

const candidates = [];
for (const n of rawNodes) {
  const xz = nodeXZ(n);
  if (!xz || !n.tags || !insideBounds(xz[0], xz[1], B, 1e-6)) continue;
  const poi = poiFromTags(n.tags, xz[0], xz[1], 'node', n.id);
  if (poi) candidates.push(poi);
}
for (const w of rawWays) {
  const pts = wayXZ(w);
  if (!pts || !w.tags) continue;
  const c = wayCentroid(pts);
  if (!insideBounds(c[0], c[1], B, 1e-6)) continue;
  const poi = poiFromTags(w.tags, c[0], c[1], 'way', w.id);
  if (poi) candidates.push(poi);
}
candidates.sort((a, b) => (a.osmType === b.osmType ? a.osmId - b.osmId : a.osmType === 'node' ? -1 : 1));
const deduped = [];
for (const p of candidates) {
  const dup = deduped.find((q) => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) <= 3);
  if (!dup) deduped.push(p);
}
deduped.sort((a, b) => a.name.localeCompare(b.name, 'de') || a.osmId - b.osmId);
const pois = deduped.map((p, i) => ({ id: `poi-${String(i + 1).padStart(3, '0')}`, ...p }));

// ── 4) Abschlussprüfungen + Schreiben ───────────────────────────────────
function checkNoEmptyStrings(v, path = '') {
  if (v === undefined) throw new Error(`undefined bei ${path}`);
  if (v === null) return;
  if (typeof v === 'string') {
    if (v === '') throw new Error(`leerer String bei ${path}`);
    return;
  }
  if (Array.isArray(v)) { v.forEach((x, i) => checkNoEmptyStrings(x, `${path}[${i}]`)); return; }
  if (typeof v === 'object') { for (const [k, x] of Object.entries(v)) checkNoEmptyStrings(x, `${path}.${k}`); }
}
for (const b of buildingRows) {
  if (b.footprint.some((p) => !insideBounds(p[0], p[1], B, 1e-9))) throw new Error(`${b.id}: außerhalb der Bounds`);
  if (b.clipped !== (b.clippedAt.length > 0)) throw new Error(`${b.id}: clipped/clippedAt widersprüchlich`);
  if (b.heightM === null) throw new Error(`${b.id}: Höhe fehlt`);
}
for (const r of roadRows) {
  if (!r.segments.length) throw new Error(`${r.id}: keine Segmente`);
  for (const s of r.segments) for (const p of s) if (!insideBounds(p[0], p[1], B, 1e-9)) throw new Error(`${r.id}: außerhalb der Bounds`);
}
for (const p of pois) if (!insideBounds(p.x, p.z, B, 1e-6)) throw new Error(`${p.id}: außerhalb der Bounds`);

const out = {
  schema: 'oberpfalz-tile-extract/1',
  tileId: TILE.tileId,
  gridId: TILE.gridId,
  tileNo: TILE.tileNo,
  name: TILE.name,
  grid: { col: TILE.grid.col, row: TILE.grid.row, sizeM: TILE.grid.sizeM },
  bounds: { xMin: B.xMin, xMax: B.xMax, zMin: B.zMin, zMax: B.zMax },
  units: 'm',
  axes: 'x nach Osten, y nach oben, z nach Süden',
  sources: [
    'LoD2 Bayern (© Bayerische Vermessungsverwaltung, CC BY 4.0) – game/src/city-blds-*.js (Grundrisse, Höhen)',
    'OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0) – game/osm/raw/osm-nodes.json, osm-ways.json (POIs, Adressen, Straßen-Tags)',
    'Projekt-Straßenindex (aus OpenStreetMap) – game/src/city-roads.js (Straßenmittelachsen, Breiten)',
  ],
  buildings: buildingRows,
  roads: roadRows,
  pois,
  summary: {
    buildings: buildingRows.length,
    clippedBuildings: buildingRows.filter((b) => b.clipped).length,
    roads: roadRows.length,
    roadSegments: roadRows.reduce((s, r) => s + r.segments.length, 0),
    pois: pois.length,
  },
};
checkNoEmptyStrings(out);

const tileDirUrl = new URL(`../../tiles/${TILE.tileId}/`, import.meta.url);
const outPath = new URL('extract.json', tileDirUrl);
fs.mkdirSync(tileDirUrl, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
console.log(`Extractor ${TILE.tileId} (${TILE.name}):`, JSON.stringify(out.summary));
console.log(`Bounds: x ${B.xMin}..${B.xMax}, z ${B.zMin}..${B.zMax}`);
console.log('Höhen:', buildingRows.filter((b) => b.heightM !== null).length, '/', buildingRows.length,
  '| Namen:', buildingRows.filter((b) => b.name !== null).length,
  '| Adressen:', buildingRows.filter((b) => b.address !== null).length,
  '| Rand-Clip:', buildingRows.filter((b) => b.clipped).map((b) => `${b.id}(${b.clippedAt.join('+')})`).join(', '));
console.log('Straßen:', roadRows.map((r) => `${r.id} ${r.name ?? 'null'} ${r.segments.length} Seg.`).join(' | '));
console.log('POIs:', pois.map((p) => `${p.name} [${p.category}]`).join(' | '));
