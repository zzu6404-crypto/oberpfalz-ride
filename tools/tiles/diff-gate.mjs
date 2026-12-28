// Oberpfalz Ride – Diff-Gate-Agent für eine Kachel aus dem festen Raster (tools/tiles/grid.mjs).
// Vergleicht den Mesh-Staging-Output gegen das Extract-JSON und die festen Kachel-Bounds.
// Besteht alles: Export freigeben (extract.json, mesh.json, gate-report.json, manifest.json).
// Fehler: Export blockieren/entfernen und NUR die 3 wichtigsten Fixes nennen.
// Aufruf: node tools/tiles/diff-gate.mjs [--tile T0002] [--extract p] [--mesh p] [--export-dir d] [--report p]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getTile, assertFixedBounds, polygonArea, clippedSides, insideBounds } from './grid.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)).replace(/[\\/]+$/, '');
const EPS = 1e-6;
const Y_TOL = 2e-3;
const PT_TOL = 2e-3;

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`Unerwartetes Argument: ${a}`);
    const key = a.slice(2);
    const val = argv[++i];
    if (val === undefined) throw new Error(`Wert fehlt für --${key}`);
    out[key] = val;
  }
  return out;
}

let args;
try { args = parseArgs(process.argv.slice(2)); } catch (e) {
  console.error('Diff-Gate: ' + e.message);
  process.exit(2);
}
let TILE;
try { TILE = getTile(args.tile || 'T0001'); } catch (e) {
  console.error('Diff-Gate: ' + e.message);
  process.exit(2);
}
const B = TILE.bounds;

const tileDir = path.join(ROOT, 'tiles', TILE.tileId);
const extractPath = path.resolve(args.extract || path.join(tileDir, 'extract.json'));
const meshPath = path.resolve(args.mesh || path.join(tileDir, 'staging', 'mesh.json'));
const exportDir = path.resolve(args['export-dir'] || path.join(tileDir, 'export'));
const reportPath = path.resolve(args.report || path.join(tileDir, 'gate-report.json'));

const rel = (p) => {
  const r = path.relative(ROOT, p);
  return r && !r.startsWith('..') && !path.isAbsolute(r) ? r.split(path.sep).join('/') : p;
};
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;
const short = (v) => { try { const s = JSON.stringify(v); return s === undefined ? 'undefined' : (s.length > 80 ? s.slice(0, 77) + '…' : s); } catch { return String(v); } };

// ── Fehler nach Kategorien (für die Top-3-Fixes) ────────────────────────
const issues = new Map();
const FIX_ORDER = ['io', 'grid', 'bounds', 'count', 'mesh', 'footprint', 'forbidden', 'layers', 'collider', 'nulls', 'stats'];
function add(cat, example) {
  let it = issues.get(cat);
  if (!it) { it = { count: 0, examples: [] }; issues.set(cat, it); }
  it.count++;
  if (it.examples.length < 3) it.examples.push(example);
}
function makeFix(cat, it) {
  const ex = it.examples;
  const e2 = ex.slice(0, 2).join('; ');
  switch (cat) {
    case 'io': return `Extract-/Mesh-Datei bereitstellen: ${ex.join('; ')}.`;
    case 'grid': return `Grid und feste Bounds prüfen (${it.count}): ${e2}. Extract und Mesh müssen zu ${TILE.tileId} mit xMin ${B.xMin}, xMax ${B.xMax}, zMin ${B.zMin}, zMax ${B.zMax} passen.`;
    case 'bounds': return `Rand-Clip korrigieren (${it.count}): ${e2}. Alle Grundriss-, Layer- und Collider-Punkte in den festen Bounds ${B.xMin}..${B.xMax} / ${B.zMin}..${B.zMax} halten; clipped/clippedAt an die tatsächliche Kantenberührung anpassen.`;
    case 'count': return `Gebäudeanzahl und Zuordnung angleichen (${it.count}): ${e2}. Jedes Extract-Gebäude braucht genau ein building-Mesh und genau einen Collider.`;
    case 'mesh': return `Offene Gebäude-Meshes schließen (${it.count}): ${e2}. Jede Kante muss genau zweimal in Gegenrichtung vorkommen (0 offene Kanten, Eulerscharakteristik 2, positives Volumen).`;
    case 'footprint': return `Mesh-Geometrie an Extract-JSON angleichen (${it.count}): ${e2}. Footprint-Ringe, Höhe, Deckel und Volumen müssen zum JSON passen.`;
    case 'forbidden': return `Verbotene Inhalte entfernen (${it.count}): ${e2}. Keine Props, Canvas-/Markenlogos, POI-Meshes, Terrain/Berge, Zufallsdaten oder fremden Layer.`;
    case 'layers': return `Fahrbahn-/Gehweg-Layer reparieren (${it.count}): ${e2}. Jede Straße braucht eine Fläche je Layer; alle Punkte in den Bounds, Dreiecke nach oben, keine leeren Pflicht-Layer.`;
    case 'collider': return `Collider-Layer an Extract angleichen (${it.count}): ${e2}. Ein Collider pro Gebäude, Footprint identisch, minY 0, maxY = heightM.`;
    case 'nulls': return `Fehlende Details als null führen (${it.count}): ${e2}. Keine leeren Strings; für Geometrie nötige Höhen/Breiten dürfen nicht null sein und nicht geraten werden.`;
    case 'stats': return `Mesh-Statistik an tatsächliche Anzahlen anpassen (${it.count}): ${e2}.`;
    default: return `${cat}: ${e2}.`;
  }
}

// ── Lesen ───────────────────────────────────────────────────────────────
function readJsonDoc(p, label) {
  try {
    if (!fs.existsSync(p)) { add('io', `${label} fehlt (${rel(p)})`); return null; }
    const buf = fs.readFileSync(p);
    return { doc: JSON.parse(buf.toString('utf8')), buf };
  } catch (e) {
    add('io', `${label} nicht lesbar (${e.message})`);
    return null;
  }
}
const exRead = readJsonDoc(extractPath, 'Extract-JSON');
const meRead = readJsonDoc(meshPath, 'Mesh-JSON');
const ex = exRead ? exRead.doc : null;
const me = meRead ? meRead.doc : null;

// ── Zähler für den Report ───────────────────────────────────────────────
let openEdges = 0, nonManifoldEdges = 0, orientationErrors = 0;
let boundaryViolations = 0, forbiddenKeys = 0;
const exBuildings = ex && Array.isArray(ex.buildings) ? ex.buildings : [];
const exRoads = ex && Array.isArray(ex.roads) ? ex.roads : [];
const allMeshes = me && Array.isArray(me.meshes) ? me.meshes : [];
const buildingMeshes = allMeshes.filter((m) => m && m.kind === 'building');
const layers = me && me.layers && typeof me.layers === 'object' && !Array.isArray(me.layers) ? me.layers : {};
const roadSurfaces = layers.road && Array.isArray(layers.road.surfaces) ? layers.road.surfaces : [];
const sidewalkSurfaces = layers.sidewalk && Array.isArray(layers.sidewalk.surfaces) ? layers.sidewalk.surfaces : [];
const colliders = layers.collider && Array.isArray(layers.collider.colliders) ? layers.collider.colliders : [];

// ── Helpers ─────────────────────────────────────────────────────────────
function checkMeta(doc, label, expectedSchema) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) { add('grid', `${label} ist kein JSON-Objekt`); return; }
  if (doc.schema !== expectedSchema) add('grid', `${label}.schema=${short(doc.schema)} statt ${expectedSchema}`);
  for (const key of ['tileId', 'gridId']) if (doc[key] !== TILE[key]) add('grid', `${label}.${key}=${short(doc[key])} statt ${short(TILE[key])}`);
  if (doc.tileNo !== TILE.tileNo) add('grid', `${label}.tileNo=${short(doc.tileNo)} statt ${TILE.tileNo}`);
  if (doc.units !== 'm') add('grid', `${label}.units=${short(doc.units)} statt "m"`);
  try { assertFixedBounds(TILE.tileId, doc.bounds); } catch (e) { add('grid', `${label}.bounds weicht von festen Bounds ab: ${e.message}`); }
}

const FORBIDDEN_WORDS = new Set(['prop', 'props', 'terrain', 'hill', 'hills', 'mountain', 'mountains', 'random', 'decoration', 'decorations']);
function isForbiddenKey(key) {
  const s = String(key).toLowerCase();
  if (s.includes('logo') || s.includes('canvas')) return true;
  return s.split(/[^a-z0-9]+/).some((tok) => FORBIDDEN_WORDS.has(tok));
}
function scanContent(value, docPath, hits, empties, scanValues) {
  if (Array.isArray(value)) {
    value.forEach((v, i) => scanContent(v, `${docPath}[${i}]`, hits, empties, scanValues));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      const p = `${docPath}.${k}`;
      if (isForbiddenKey(k)) hits.push(p);
      scanContent(v, p, hits, empties, scanValues);
    }
    return;
  }
  if (typeof value === 'string') {
    if (value === '') empties.push(docPath);
    else if (scanValues && /canvas|data:image/i.test(value)) hits.push(`${docPath} (Wert enthält canvas/data:image)`);
  }
}

function pointSetsMatch(actual, expected, tol) {
  if (actual.length !== expected.length) return false;
  const used = new Array(actual.length).fill(false);
  for (const e of expected) {
    let ok = false;
    for (let i = 0; i < actual.length; i++) {
      if (!used[i] && Math.hypot(actual[i][0] - e[0], actual[i][1] - e[1]) <= tol) { used[i] = true; ok = true; break; }
    }
    if (!ok) return false;
  }
  return true;
}
const sorted = (arr) => [...arr].sort();
const sameStringSet = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

// ── Prüfungen ───────────────────────────────────────────────────────────
function runChecks() {
  checkMeta(ex, 'extract', 'oberpfalz-tile-extract/1');
  checkMeta(me, 'mesh', 'oberpfalz-tile-mesh/1');

  // Verbotene Schlüssel/Werte + leere Strings (Extract und Mesh)
  const keyHits = [], emptyHits = [];
  scanContent(ex, 'extract', keyHits, emptyHits, false);
  scanContent(me, 'mesh', keyHits, emptyHits, true);
  forbiddenKeys = keyHits.length;
  for (const k of keyHits) add('forbidden', `verbotener Schlüssel/Wert ${k}`);
  for (const p of emptyHits) add('nulls', `leerer String bei ${p}`);

  // Erlaubte Layer
  if (!me || typeof me !== 'object') { add('layers', 'Mesh-Objekt fehlt'); }
  else {
    for (const k of Object.keys(layers)) if (!['road', 'sidewalk', 'collider'].includes(k)) add('forbidden', `Layer "${k}" ist nicht erlaubt (nur road, sidewalk, collider)`);
    if (!layers.road || typeof layers.road !== 'object') add('layers', 'layers.road fehlt');
    if (!layers.sidewalk || typeof layers.sidewalk !== 'object') add('layers', 'layers.sidewalk fehlt');
    if (!layers.collider || typeof layers.collider !== 'object') add('layers', 'layers.collider fehlt');
    if (layers.sidewalk && !(isNum(layers.sidewalk.edgeM) && layers.sidewalk.edgeM > 0)) add('layers', `layers.sidewalk.edgeM=${short(layers.sidewalk.edgeM)} ungültig`);
    if (layers.road && !Array.isArray(layers.road.surfaces)) add('layers', 'layers.road.surfaces ist kein Array');
    if (layers.sidewalk && !Array.isArray(layers.sidewalk.surfaces)) add('layers', 'layers.sidewalk.surfaces ist kein Array');
    if (layers.collider && !Array.isArray(layers.collider.colliders)) add('layers', 'layers.collider.colliders ist kein Array');
  }

  // Extract-Gebäude und Straßen prüfen
  const exById = new Map();
  let clippedBuildings = 0;
  if (!Array.isArray(ex.buildings)) add('count', 'extract.buildings ist kein Array');
  for (const b of exBuildings) {
    if (!b || !isStr(b.id)) { add('count', 'Gebäude ohne gültige ID im Extract'); continue; }
    if (exById.has(b.id)) add('count', `doppelte Gebäude-ID ${b.id} im Extract`);
    exById.set(b.id, b);
    if (b.clipped === true) clippedBuildings++;
    if (!Array.isArray(b.footprint) || b.footprint.length < 3 || b.footprint.some((p) => !Array.isArray(p) || !isNum(p[0]) || !isNum(p[1]))) {
      add('footprint', `${b.id}: Extract-Footprint fehlt oder ist ungültig`);
      continue;
    }
    if (b.footprint.some((p) => !insideBounds(p[0], p[1], B, EPS))) {
      boundaryViolations++;
      add('bounds', `${b.id}: Extract-Footprint liegt außerhalb der festen Bounds`);
    }
    if (polygonArea(b.footprint) <= 1e-6) add('footprint', `${b.id}: Extract-Footprint hat Fläche 0`);
    if (!(isNum(b.heightM) && b.heightM > 0)) add('nulls', `${b.id}: heightM=${short(b.heightM)} – Höhe darf nicht null sein oder geraten werden`);
    const sides = clippedSides(b.footprint, B, 1e-4);
    const declaredSides = Array.isArray(b.clippedAt) ? b.clippedAt : null;
    if (typeof b.clipped !== 'boolean') add('bounds', `${b.id}: clipped=${short(b.clipped)} ist kein Boolean`);
    if (b.clipped !== (sides.length > 0)) add('bounds', `${b.id}: clipped=${short(b.clipped)}, tatsächliche Kantenberührung=${sides.length > 0} (${sides.join('+') || 'keine'})`);
    if (!declaredSides || !sameStringSet(declaredSides, sides)) add('bounds', `${b.id}: clippedAt=${short(b.clippedAt)} statt ${short(sides)} laut Grenzpunkten`);
  }

  const roadIds = new Set();
  if (!Array.isArray(ex.roads)) add('layers', 'extract.roads ist kein Array');
  for (const r of exRoads) {
    if (!r || !isStr(r.id)) { add('layers', 'Straße ohne gültige ID im Extract'); continue; }
    if (roadIds.has(r.id)) add('layers', `doppelte Straßen-ID ${r.id} im Extract`);
    roadIds.add(r.id);
    if (!(isNum(r.widthM) && r.widthM > 0)) add('nulls', `${r.id}: widthM=${short(r.widthM)} – Breite darf nicht null sein oder geraten werden`);
    if (!Array.isArray(r.segments) || !r.segments.length) add('layers', `${r.id}: keine Segmente im Extract`);
  }

  // Meshes: nur building, genau eines pro Gebäude
  for (const m of allMeshes) {
    if (!m || m.kind !== 'building') add('forbidden', `Mesh ${short(m && m.id)} hat Art ${short(m && m.kind)} (nur building erlaubt; keine Props/POIs/Logos/Berge)`);
  }
  const meshById = new Map();
  for (const m of buildingMeshes) {
    if (!isStr(m.buildingId)) { add('count', 'Gebäude-Mesh ohne buildingId'); continue; }
    if (meshById.has(m.buildingId)) { add('count', `doppeltes Mesh für ${m.buildingId}`); continue; }
    meshById.set(m.buildingId, m);
  }
  for (const b of exBuildings) if (b && isStr(b.id) && !meshById.has(b.id)) add('count', `Mesh fehlt für ${b.id}`);
  for (const bid of meshById.keys()) if (!exById.has(bid)) add('count', `Mesh für unbekanntes Gebäude ${bid}`);

  // Collider-Zuordnung
  const colById = new Map();
  for (const c of colliders) {
    if (!c || !isStr(c.buildingId)) { add('count', 'Collider ohne buildingId'); continue; }
    if (colById.has(c.buildingId)) add('count', `doppelter Collider für ${c.buildingId}`);
    else colById.set(c.buildingId, c);
    if (!exById.has(c.buildingId)) add('count', `Collider für unbekanntes Gebäude ${c.buildingId}`);
  }
  for (const b of exBuildings) if (b && isStr(b.id) && !colById.has(b.id)) add('count', `Collider fehlt für ${b.id}`);
  if (exBuildings.length !== buildingMeshes.length || buildingMeshes.length !== colliders.length) {
    add('count', `Gebäudeanzahl ungleich: JSON ${exBuildings.length}, Meshes ${buildingMeshes.length}, Collider ${colliders.length}`);
  }

  // Gebäude-Meshes: Geschlossenheit + Geometrie gegen Extract
  for (const b of exBuildings) {
    if (!b || !isStr(b.id)) continue;
    const m = meshById.get(b.id);
    if (m) checkBuildingMesh(b, m);
    const c = colById.get(b.id);
    if (c) checkCollider(b, c);
  }

  // Layer: Fahrbahn und Gehweg
  checkSurfaceLayer('road', roadSurfaces, roadIds);
  checkSurfaceLayer('sidewalk', sidewalkSurfaces, roadIds);

  // Statistiken
  const actual = {
    buildings: exBuildings.length,
    buildingMeshes: buildingMeshes.length,
    roadSurfaces: roadSurfaces.length,
    sidewalkSurfaces: sidewalkSurfaces.length,
    colliders: colliders.length,
  };
  const st = me && me.stats && typeof me.stats === 'object' ? me.stats : {};
  for (const [k, v] of Object.entries(actual)) {
    if (st[k] !== v) add('stats', `mesh.stats.${k}=${short(st[k])} statt ${v}`);
  }
  return { clippedBuildings };
}

function checkBuildingMesh(b, m) {
  const mid = isStr(m.id) ? m.id : b.id;
  const pos = m.positions, idx = m.indices;
  if (!Array.isArray(pos) || pos.length === 0 || pos.length % 3 !== 0) { add('mesh', `${mid}: positions fehlt/ungültig`); return; }
  if (!Array.isArray(idx) || idx.length === 0 || idx.length % 3 !== 0) { add('mesh', `${mid}: indices fehlt/ungültig (leer oder nicht durch 3)`); return; }
  if (pos.some((v) => !isNum(v))) { add('mesh', `${mid}: nicht-finite Koordinate in positions`); return; }
  const vc = pos.length / 3;
  const tc = idx.length / 3;
  if (m.vertexCount !== vc) add('mesh', `${mid}: vertexCount=${short(m.vertexCount)} statt ${vc}`);
  if (m.triangleCount !== tc) add('mesh', `${mid}: triangleCount=${short(m.triangleCount)} statt ${tc}`);

  // Bounds / y >= 0
  let outside = 0, below = 0, exOut = '';
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (!insideBounds(x, z, B, EPS)) {
      outside++; boundaryViolations++;
      if (!exOut) exOut = `${mid} @ (${x.toFixed(2)}, ${z.toFixed(2)})`;
    }
    if (y < -1e-9) below++;
  }
  if (outside) add('bounds', `${mid}: ${outside} Vertex/vertices außerhalb der festen Bounds (${exOut})`);
  if (below) { boundaryViolations += below; add('bounds', `${mid}: ${below} Vertex/vertices unter y=0`); }

  // Indizes
  if (idx.some((i) => !Number.isInteger(i) || i < 0 || i >= vc)) { add('mesh', `${mid}: Index außerhalb 0..${vc - 1}`); return; }

  // Kanten, Eulerscharakteristik, Volumen, entartete Dreiecke
  const edges = new Map();
  const used = new Set();
  let degenerate = 0, vol6 = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2];
    if (ia === ib || ib === ic || ia === ic) { degenerate++; add('mesh', `${mid}: Dreieck mit doppeltem Index`); continue; }
    used.add(ia); used.add(ib); used.add(ic);
    const ax = pos[ia * 3], ay = pos[ia * 3 + 1], az = pos[ia * 3 + 2];
    const bx = pos[ib * 3], by = pos[ib * 3 + 1], bz = pos[ib * 3 + 2];
    const cx = pos[ic * 3], cy = pos[ic * 3 + 1], cz = pos[ic * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const area = 0.5 * Math.hypot(nx, ny, nz);
    if (area <= 1e-8) { degenerate++; add('mesh', `${mid}: entartetes Dreieck (Fläche ${area.toExponential(1)})`); }
    vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    for (const [p, q] of [[ia, ib], [ib, ic], [ic, ia]]) {
      const key = p < q ? `${p}|${q}` : `${q}|${p}`;
      let e = edges.get(key);
      if (!e) { e = { count: 0, fwd: 0, bwd: 0 }; edges.set(key, e); }
      e.count++;
      if (p < q) e.fwd++; else e.bwd++;
    }
  }
  if (used.size !== vc) add('mesh', `${mid}: ${vc - used.size} ungenutzte Vertices`);
  let open = 0, nonManifold = 0, flipped = 0;
  for (const e of edges.values()) {
    if (e.count === 1) open++;
    else if (e.count > 2) nonManifold++;
    else if (e.fwd !== 1 || e.bwd !== 1) flipped++;
  }
  openEdges += open; nonManifoldEdges += nonManifold; orientationErrors += flipped;
  if (open) add('mesh', `${mid}: ${open} offene Kante(n) (Loch/offenes Mesh)`);
  if (nonManifold) add('mesh', `${mid}: ${nonManifold} Nicht-Mannigfaltigkeits-Kante(n)`);
  if (flipped) add('mesh', `${mid}: ${flipped} Kante(n) mit falscher Orientierung`);
  const F = tc, E = edges.size, V = vc;
  if (V - E + F !== 2) add('mesh', `${mid}: Eulerscharakteristik ${V - E + F} statt 2 (Loch/Überlappung)`);
  const volume = vol6 / 6;
  if (!(volume > 1e-6)) add('mesh', `${mid}: Volumen ${volume.toFixed(3)} nicht positiv`);

  // Gegen Extract: Höhe, Ringe, Volumen
  const h = b.heightM;
  if (!(isNum(h) && h > 0)) return;
  if (!(isNum(m.heightM) && Math.abs(m.heightM - h) <= 0.001)) add('footprint', `${mid}: heightM=${short(m.heightM)} statt ${h} aus JSON`);
  let minY = Infinity, maxY = -Infinity;
  const bottom = [], top = [];
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (Math.abs(y) <= Y_TOL) bottom.push([x, z]);
    else if (Math.abs(y - h) <= Y_TOL) top.push([x, z]);
  }
  if (Math.abs(maxY - h) > 0.002) add('footprint', `${mid}: max. y=${maxY.toFixed(3)} statt heightM=${h}`);
  if (Math.abs(minY) > 0.002) add('footprint', `${mid}: min. y=${minY.toFixed(3)} statt 0`);
  if (Array.isArray(b.footprint) && b.footprint.length >= 3) {
    if (!pointSetsMatch(bottom, b.footprint, PT_TOL)) add('footprint', `${mid}: unterer Ring (y=0) entspricht nicht dem Extract-Footprint`);
    if (!pointSetsMatch(top, b.footprint, PT_TOL)) add('footprint', `${mid}: oberer Ring (y=${h}) entspricht nicht dem Extract-Footprint`);
    const expVol = polygonArea(b.footprint) * h;
    if (Math.abs(volume - expVol) > Math.max(0.01, expVol * 0.01)) add('footprint', `${mid}: Volumen ${volume.toFixed(2)} statt ${expVol.toFixed(2)} (Fläche×Höhe)`);
    const sides = clippedSides(b.footprint, B, 1e-4);
    if (m.clipped !== b.clipped) add('bounds', `${mid}: mesh.clipped=${short(m.clipped)} statt extract.clipped=${short(b.clipped)}`);
    const mSides = Array.isArray(m.clippedAt) ? m.clippedAt : [];
    if (!sameStringSet(mSides, sides)) add('bounds', `${mid}: mesh.clippedAt=${short(m.clippedAt)} passt nicht zu ${short(sides)}`);
  }
}

function checkCollider(b, c) {
  const cid = isStr(c.id) ? c.id : `col-${b.id}`;
  if (!Array.isArray(c.footprint) || !Array.isArray(b.footprint)) { add('collider', `${cid}: Footprint fehlt`); return; }
  const same = c.footprint.length === b.footprint.length && c.footprint.every((p, i) => Array.isArray(p) && Array.isArray(b.footprint[i]) && isNum(p[0]) && isNum(p[1]) && Math.abs(p[0] - b.footprint[i][0]) <= EPS && Math.abs(p[1] - b.footprint[i][1]) <= EPS);
  if (!same) add('collider', `${cid}: Footprint weicht vom Extract-Footprint ab`);
  if (c.minY !== 0) add('collider', `${cid}: minY=${short(c.minY)} statt 0`);
  if (!(isNum(c.maxY) && isNum(b.heightM) && Math.abs(c.maxY - b.heightM) <= 0.001)) add('collider', `${cid}: maxY=${short(c.maxY)} statt heightM=${short(b.heightM)}`);
  let out = 0;
  for (const p of c.footprint) {
    if (!Array.isArray(p) || !isNum(p[0]) || !isNum(p[1])) { add('collider', `${cid}: ungültiger Footprint-Punkt`); break; }
    if (!insideBounds(p[0], p[1], B, EPS)) out++;
  }
  if (out) { boundaryViolations += out; add('bounds', `${cid}: ${out} Collider-Punkt(e) außerhalb der festen Bounds`); }
}

function checkSurfaceLayer(layerName, surfaces, knownRoadIds) {
  if (!surfaces.length) { add('layers', `${layerName}: keine Flächen vorhanden`); return; }
  const covered = new Set();
  for (const s of surfaces) {
    const sid = s && isStr(s.id) ? s.id : `(ohne ID)`;
    const label = `${layerName}:${sid}`;
    if (!s || typeof s !== 'object') { add('layers', `${label}: Fläche ist kein Objekt`); continue; }
    if (!isStr(s.roadId) || !knownRoadIds.has(s.roadId)) add('layers', `${label}: unbekannte oder fehlende roadId ${short(s.roadId)}`);
    else covered.add(s.roadId);
    const pos = s.positions, idx = s.indices;
    if (!Array.isArray(pos) || pos.length === 0 || pos.length % 3 !== 0) { add('layers', `${label}: positions fehlt/ungültig`); continue; }
    if (!Array.isArray(idx) || idx.length === 0 || idx.length % 3 !== 0) { add('layers', `${label}: indices fehlt/ungültig`); continue; }
    if (pos.some((v) => !isNum(v))) { add('layers', `${label}: nicht-finite Koordinate`); continue; }
    const vc = pos.length / 3, tc = idx.length / 3;
    if (s.triangleCount !== tc) add('layers', `${label}: triangleCount=${short(s.triangleCount)} statt ${tc}`);
    let out = 0, below = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      if (!insideBounds(x, z, B, EPS)) out++;
      if (y < -1e-9) below++;
    }
    if (out) { boundaryViolations += out; add('bounds', `${label}: ${out} Vertex/vertices außerhalb der festen Bounds`); }
    if (below) { boundaryViolations += below; add('bounds', `${label}: ${below} Vertex/vertices unter y=0`); }
    if (idx.some((i) => !Number.isInteger(i) || i < 0 || i >= vc)) { add('layers', `${label}: Index außerhalb 0..${vc - 1}`); continue; }
    const used = new Set();
    let degenerate = 0, down = 0;
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2];
      used.add(ia); used.add(ib); used.add(ic);
      const ax = pos[ia * 3], ay = pos[ia * 3 + 1], az = pos[ia * 3 + 2];
      const bx = pos[ib * 3], by = pos[ib * 3 + 1], bz = pos[ib * 3 + 2];
      const cx = pos[ic * 3], cy = pos[ic * 3 + 1], cz = pos[ic * 3 + 2];
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (0.5 * Math.hypot(nx, ny, nz) <= 1e-8) { degenerate++; continue; }
      if (!(ny > 1e-9)) down++;
    }
    if (used.size !== vc) add('layers', `${label}: ${vc - used.size} ungenutzte Vertices`);
    if (degenerate) add('layers', `${label}: ${degenerate} entartete(s) Dreieck(e)`);
    if (down) add('layers', `${label}: ${down} Dreieck(e) zeigen nicht nach oben`);
  }
  for (const rid of knownRoadIds) if (!covered.has(rid)) add('layers', `${layerName}: keine Fläche für Straße ${rid}`);
}

// ── Ausführen ───────────────────────────────────────────────────────────
let clippedBuildings = 0;
if (ex && me) {
  try { ({ clippedBuildings } = runChecks()); }
  catch (e) { add('io', `Prüfung abgebrochen: ${e.message}`); }
}

const topFixes = [];
if (issues.size) {
  const ordered = [...issues.entries()].sort((a, b) => {
    const ia = FIX_ORDER.indexOf(a[0]), ib = FIX_ORDER.indexOf(b[0]);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
  for (const [cat, it] of ordered) {
    if (topFixes.length >= 3) break;
    topFixes.push(makeFix(cat, it));
  }
}
const errorCount = [...issues.values()].reduce((s, it) => s + it.count, 0);
const passed = errorCount === 0 && !!ex && !!me;

const extractSha = exRead ? sha256(exRead.buf) : null;
const meshSha = meRead ? sha256(meRead.buf) : null;

const summary = {
  buildings: exBuildings.length,
  clippedBuildings,
  buildingMeshes: buildingMeshes.length,
  openEdges,
  nonManifoldEdges,
  orientationErrors,
  boundaryViolations,
  roadSurfaces: roadSurfaces.length,
  sidewalkSurfaces: sidewalkSurfaces.length,
  colliders: colliders.length,
  forbiddenKeys,
};

const report = {
  schema: 'oberpfalz-tile-gate/1',
  tileId: TILE.tileId,
  gridId: TILE.gridId,
  tileNo: TILE.tileNo,
  name: TILE.name,
  bounds: { xMin: B.xMin, xMax: B.xMax, zMin: B.zMin, zMax: B.zMax },
  passed,
  exported: passed,
  errorCount,
  topFixes: passed ? [] : topFixes,
  summary,
  files: {
    extract: rel(extractPath),
    mesh: rel(meshPath),
    extractSha256: extractSha,
    meshSha256: meshSha,
    exportDir: null,
    manifest: null,
  },
};

function writeReportFile(target, text) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
}

if (passed) {
  // Exportordner neu anlegen, Dateien kopieren
  fs.rmSync(exportDir, { recursive: true, force: true });
  fs.mkdirSync(exportDir, { recursive: true });
  const outExtract = path.join(exportDir, 'extract.json');
  const outMesh = path.join(exportDir, 'mesh.json');
  const outReport = path.join(exportDir, 'gate-report.json');
  const outManifest = path.join(exportDir, 'manifest.json');
  fs.copyFileSync(extractPath, outExtract);
  fs.copyFileSync(meshPath, outMesh);
  report.files.exportDir = rel(exportDir);
  report.files.manifest = rel(outManifest);
  const reportText = JSON.stringify(report, null, 2) + '\n';
  writeReportFile(reportPath, reportText);
  fs.writeFileSync(outReport, reportText);
  const manifest = {
    schema: 'oberpfalz-tile-export/1',
    tileId: TILE.tileId,
    gridId: TILE.gridId,
    tileNo: TILE.tileNo,
    name: TILE.name,
    bounds: { xMin: B.xMin, xMax: B.xMax, zMin: B.zMin, zMax: B.zMax },
    passed: true,
    files: ['extract.json', 'mesh.json', 'gate-report.json'],
    sha256: {
      'extract.json': sha256(fs.readFileSync(outExtract)),
      'mesh.json': sha256(fs.readFileSync(outMesh)),
      'gate-report.json': sha256(fs.readFileSync(outReport)),
    },
    counts: {
      buildings: summary.buildings,
      clippedBuildings: summary.clippedBuildings,
      buildingMeshes: summary.buildingMeshes,
      roadSurfaces: summary.roadSurfaces,
      sidewalkSurfaces: summary.sidewalkSurfaces,
      colliders: summary.colliders,
    },
  };
  fs.writeFileSync(outManifest, JSON.stringify(manifest, null, 2) + '\n');

  console.log(`Diff-Gate ${TILE.tileId}: BESTANDEN – Export freigegeben.`);
  console.log(`Gebäude ${summary.buildings} (${summary.clippedBuildings} mit Rand-Clip), Meshes ${summary.buildingMeshes}, offene Kanten ${summary.openEdges}, Nicht-Mannigfaltig ${summary.nonManifoldEdges}, Grenzverstöße ${summary.boundaryViolations}.`);
  console.log(`Layer: Fahrbahn ${summary.roadSurfaces}, Gehweg ${summary.sidewalkSurfaces}, Collider ${summary.colliders}; verbotene Schlüssel ${summary.forbiddenKeys}.`);
  console.log(`Export: ${rel(exportDir)} (extract.json, mesh.json, gate-report.json, manifest.json)`);
  process.exit(0);
} else {
  // Export blockieren: vorhandenen Exportordner entfernen, nichts exportieren.
  fs.rmSync(exportDir, { recursive: true, force: true });
  report.files.exportDir = null;
  report.files.manifest = null;
  writeReportFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  console.log(`Diff-Gate ${TILE.tileId}: BLOCKIERT – Export nicht freigegeben.`);
  console.log('Wichtigste Fixes (max. 3):');
  topFixes.forEach((f, i) => console.log(`${i + 1}. ${f}`));
  process.exit(1);
}
