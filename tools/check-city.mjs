// Oberpfalz Ride – statische Prüfung (Node, ohne Browser):
//  1) Straßenregeln: Brunnenplätze nur auf Fußgängerplätzen, mind. 6 m von Autofahrbahnen.
//  2) Gebäudehüllen: jedes Haus hat Wände + Dächer, keine leeren Hüllen, Wände nicht schwebend,
//     keine entarteten Flächen. Meldet auch Wandnormalen nach innen (deshalb DoubleSide).
//  3) Echte Spielplätze: Grundrisse aus OSM, nur 3 Fokus-Spielplätze, jedes Gerät vollständig im
//     Grundriss, kein Gerät/Zaun auf Fahrbahn oder im Haus, keine Überlappungen.
//  4) Motorrad: Lenkdrehpunkt am Lenkkopf, Vorderrad dreht um den Lenkkopf, Räder drehen um die
//     Radachse, Rahmen (chassis) federt getrennt von den Rädern.
// Aufruf: node tools/check-city.mjs
import { RAW } from '../game/src/city-data.js';
import { decodeCity, LIMIT, segDist } from '../game/src/world-util.js';
import { makeRoadIndex, plazaSites } from '../game/src/street-rules.js';
import { PG_SITES } from '../game/src/playgrounds-data.js';
import { CORRIDOR } from '../game/src/corridor-data.js';
import { layoutPlayground, polyArea, signedDist, pointInPoly } from '../game/src/playground-layout.js';
import * as THREE from '../game/node_modules/three/build/three.module.js';

const C = decodeCity(RAW);
const idx = makeRoadIndex(C.roads);
let fail = 0;
const bad = (msg) => { fail++; console.log('FEHLER: ' + msg); };

// 1) Brunnenplätze
const plazas = plazaSites(C.roads);
console.log('Brunnenplätze (fest):', plazas.map((p) => `${p.name} @ ${p.x.toFixed(0)},${p.z.toFixed(0)}`).join(' | '));
if (!plazas.length) bad('keine Brunnenplätze gefunden');
for (const p of plazas) {
  const ce = idx.carEdge(p.x, p.z);
  const nd = idx.nodes.get(Math.round(p.x * 2) + '_' + Math.round(p.z * 2));
  if (!nd || nd.c !== 3 || nd.car) bad(`Brunnen ${p.name} liegt nicht auf einem Fußgängerplatz`);
  if (ce < 6) bad(`Brunnen ${p.name} nur ${ce.toFixed(1)} m von einer Autofahrbahn`);
}

// 2) Gebäude
let houses = 0, walls = 0, roofs = 0, empty = 0, triFail = 0, inward = 0, nonPlanar = 0, floating = 0, sliver = 0, noValidWall = 0;
for (const b of C.blds) {
  houses++;
  if (!b.walls || !b.walls.length || !b.roofs || !b.roofs.length) { empty++; continue; }
  let cx = 0, cz = 0;
  for (const p of b.p) { cx += p[0]; cz += p[1]; }
  cx /= b.p.length; cz /= b.p.length;
  let minWallY = 1e9, validWalls = 0;
  for (const poly of b.walls) {
    if (!poly || poly.length < 3) { sliver++; continue; }
    walls++;
    let nx = 0, ny = 0, nz = 0, mx = 0, mz = 0;
    const uniq = new Set();
    let finite = true;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length];
      nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
      mx += a[0]; mz += a[2];
      if (!Number.isFinite(a[0] + a[1] + a[2])) finite = false;
      uniq.add(a[0].toFixed(2) + ',' + a[1].toFixed(2) + ',' + a[2].toFixed(2));
      if (a[1] < minWallY) minWallY = a[1];
    }
    // LoD2 liefert 77 nullflächige Wand-Streifen (4 Punkte, nur 2 verschiedene, Fläche 0): nicht sichtbar, werden beim Bau übersprungen
    if (!finite) bad(`Haus ${b.a || b.id || '?'}: Wandfläche mit ungültigen Zahlen`);
    if (uniq.size < 3) { sliver++; continue; }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; mx /= poly.length; mz /= poly.length;
    if (Math.hypot(nx, ny, nz) < 1e-6) { sliver++; continue; }
    validWalls++;
    // Fläche > 0? (projizierte Fläche, sonst ist die Wand nicht sichtbar)
    if (Math.hypot(nx, nz) > 0.25 && nx * (mx - cx) + nz * (mz - cz) < 0) inward++;
    let dev = 0;
    for (const p of poly) { const d = Math.abs((p[0] - mx) * nx + (p[1] - poly[0][1]) * ny + (p[2] - mz) * nz); if (d > dev) dev = d; }
    if (dev > 0.3) nonPlanar++;
  }
  for (const r of b.roofs) {
    if (!r || r.length < 3) { triFail++; continue; }
    let ax = 0, ay = 0, az = 0;
    for (let i = 1; i + 1 < r.length; i++) {
      const u = [r[i][0] - r[0][0], r[i][1] - r[0][1], r[i][2] - r[0][2]];
      const v = [r[i + 1][0] - r[0][0], r[i + 1][1] - r[0][1], r[i + 1][2] - r[0][2]];
      ax += u[1] * v[2] - u[2] * v[1]; ay += u[2] * v[0] - u[0] * v[2]; az += u[0] * v[1] - u[1] * v[0];
    }
    if (Math.hypot(ax, ay, az) < 1e-4) { triFail++; continue; }
    roofs++;
  }
  // Wandhülle sitzt auf dem Boden (LoD2-Geländehöhe 0): unterste Wandfläche darf nicht schweben
  if (validWalls === 0) noValidWall++; else if (minWallY > 0.6) floating++;
}
if (empty) bad(`${empty} Häuser ohne Wände oder Dächer`);
if (triFail) bad(`${triFail} Dachflächen mit weniger als 3 Punkten oder ohne Fläche`);
if (noValidWall) bad(`${noValidWall} Häuser ohne gültige Wandfläche`);
if (floating) bad(`${floating} Häuser mit schwebender Wandhülle (unterste Wand über 0,6 m)`);
console.log(`Häuser: ${houses}, Wandflächen: ${walls - sliver} gültig (+${sliver} LoD2-Minifrächen mit 0 m², nicht sichtbar), Dachflächen: ${roofs}`);
console.log(`Wandnormalen nach innen (durch DoubleSide abgedeckt): ${inward} (${((inward / Math.max(1, walls - sliver)) * 100).toFixed(1)} %), nicht-ebene Wände: ${nonPlanar}, schwebende Hüllen: ${floating}, 0-m²-Flächen: ${sliver}`);

const lm = (RAW.landmarks || []).length;
console.log(`Landmarken aus OSM: ${lm}`);
const roadKinds = {};
for (const r of C.roads) roadKinds[r.c] = (roadKinds[r.c] || 0) + 1;
console.log('Straßen nach Klasse:', JSON.stringify(roadKinds), '– Segmente:', idx.segs.length, '– Knoten:', idx.nodes.size);

// 3) Spielplätze
function nearHouse(x, z, margin) {
  for (const b of C.blds) if (x > b.minX + 0.15 - margin && x < b.maxX - 0.15 + margin && z > b.minZ + 0.15 - margin && z < b.maxZ - 0.15 + margin) return true;
  return false;
}
const inWorld = (x, z) => x > LIMIT.xMin + 4 && x < LIMIT.xMax - 4 && z > LIMIT.zMin + 4 && z < LIMIT.zMax - 4;
let pgPieces = 0, pgFences = 0;
const focusSeen = { ring: 0, residenz: 0, ludwigshain: 0 };
for (const site of PG_SITES) {
  const L = layoutPlayground(site);
  if (L.missing.length) bad(`${site.name}: ${L.missing.length} Geräte finden keinen Platz (${L.missing.map((m) => m.t).join(', ')})`);
  if (polyArea(site.poly) < 80) bad(`${site.name}: Grundriss zu klein (${polyArea(site.poly).toFixed(0)} m²)`);
  if (site.hero) focusSeen[site.kind]++;
  if (site.hero && L.pieces.length < 12) bad(`${site.name}: Fokus-Spielplatz hat nur ${L.pieces.length} Geräte`);
  for (let i = 0; i < L.pieces.length; i++) {
    const p = L.pieces[i], wx = site.x + p.x, wz = site.z + p.z;
    pgPieces++;
    const sd = signedDist(p.x, p.z, site.poly);
    if (sd < p.r + 0.35) bad(`${site.name}: Gerät ${p.t} ragt über den OSM-Grundriss (Randabstand ${sd.toFixed(2)} < ${(p.r + 0.35).toFixed(2)})`);
    if (!inWorld(wx, wz)) bad(`${site.name}: Gerät ${p.t} außerhalb der Welt`);
    const ce = idx.carEdge(wx, wz), ed = idx.edge(wx, wz);
    if (ce < 0.9 - 0.02) bad(`${site.name}: Gerät ${p.t} @ ${wx.toFixed(1)},${wz.toFixed(1)} nur ${ce.toFixed(2)} m von der Fahrbahn`);
    if (ed < 0.35 - 0.02) bad(`${site.name}: Gerät ${p.t} @ ${wx.toFixed(1)},${wz.toFixed(1)} steht auf einem Weg (Rand ${ed.toFixed(2)} m)`);
    if (nearHouse(wx, wz, 0.4 + p.r * 0.2)) bad(`${site.name}: Gerät ${p.t} @ ${wx.toFixed(1)},${wz.toFixed(1)} im/am Haus`);
    for (let j = 0; j < i; j++) {
      const q = L.pieces[j];
      if (Math.hypot(p.x - q.x, p.z - q.z) < p.r + q.r + 0.45) bad(`${site.name}: Geräte ${p.t} und ${q.t} überlappen sich`);
    }
  }
  for (const seg of L.fence) {
    const mx = site.x + (seg.a[0] + seg.b[0]) / 2, mz = site.z + (seg.a[1] + seg.b[1]) / 2;
    pgFences++;
    if (signedDist(seg.a[0], seg.a[1], site.poly) < 0.3 || signedDist(seg.b[0], seg.b[1], site.poly) < 0.3) bad(`${site.name}: Zaunpunkt außerhalb des Grundrisses`);
    if (!inWorld(mx, mz)) bad(`${site.name}: Zaun außerhalb der Welt`);
    if (idx.carEdge(mx, mz) < 0.25 - 0.02) bad(`${site.name}: Zaun @ ${mx.toFixed(1)},${mz.toFixed(1)} nur ${idx.carEdge(mx, mz).toFixed(2)} m von der Fahrbahn`);
    if (idx.edge(mx, mz) < 0.05 - 0.02) bad(`${site.name}: Zaun steht auf einem Weg`);
    if (nearHouse(mx, mz, 0.15)) bad(`${site.name}: Zaun @ ${mx.toFixed(1)},${mz.toFixed(1)} im/am Haus`);
  }
  console.log(`Spielplatz ${site.hero ? '★ ' : '  '}${site.name} [${site.kind}]: ${polyArea(site.poly).toFixed(0)} m², ${L.pieces.length} Geräte, ${L.fence.length} Zaunstücke, ${L.gates.length} Tore, 0 fehlend`);
}
for (const k of Object.keys(focusSeen)) if (focusSeen[k] !== 1) bad(`Fokus-Spielplatz ${k} fehlt oder ist doppelt (${focusSeen[k]})`);
if (PG_SITES.some((s) => s.kind === 'indoor')) bad('Indoor-Spielplatz in den Daten');
console.log(`Spielplätze gesamt: ${PG_SITES.length} (davon ${PG_SITES.filter((s) => s.hero).length} Fokus), Geräte: ${pgPieces}, Zaunstücke: ${pgFences}`);

// 4) Motorrad-Pivots (echte Three.js-Hierarchie, ohne Renderer)
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, set fillStyle(v) {} }) }) };
const { buildVehicle } = await import('../game/src/models.js');
const R = 0.33, TH = 0.4;
const MOTO_CASES = [
  ['naked', -0.72, 0.80, -0.24], ['sport', -0.72, 0.80, -0.26], ['touring', -0.74, 0.82, -0.24],
  ['cruiser', -0.82, 0.98, -0.42], ['electric', -0.72, 0.80, -0.24],
];
for (const [style, rearZ, frontZ, rake] of MOTO_CASES) {
  const m = buildVehicle({ type: 'moto', style, color: 0x2b3038, accent: 0x9ca3ad });
  const fs = m.frontSteer, chassis = m.chassis, front = m.wheels[1], rear = m.wheels[0];
  if (!fs || !chassis || !front || !rear) { bad(`Motorrad ${style}: Bauteile fehlen (frontSteer/chassis/wheels)`); continue; }
  const neck = new THREE.Vector3(0, 1.06, frontZ + rake);
  const P = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  fs.rotation.y = 0; m.group.updateMatrixWorld(true);
  if (fs.position.distanceTo(neck) > 1e-6) bad(`Motorrad ${style}: Lenkdrehpunkt ${fs.position.toArray()} statt ${neck.toArray()}`);
  const rest = P(front);
  if (Math.hypot(rest.x - 0, rest.y - R, rest.z - frontZ) > 1e-3) bad(`Motorrad ${style}: Vorderrad steht bei ${rest.toArray().map((v) => v.toFixed(2))} statt (0, ${R}, ${frontZ})`);
  if (rear.parent !== m.lean) bad(`Motorrad ${style}: Hinterrad hängt nicht direkt am Fahrwerk`);
  if (front.parent !== fs) bad(`Motorrad ${style}: Vorderrad hängt nicht im Lenkdrehpunkt`);
  for (let p = rear.parent; p; p = p.parent) if (p === chassis) { bad(`Motorrad ${style}: Hinterrad hängt am federnden Rahmen (soll am Boden bleiben)`); break; }
  // Lenken: Vorderrad schwenkt auf einem Kreis um den Lenkkopf, Höhe bleibt gleich
  fs.rotation.y = TH; m.group.updateMatrixWorld(true);
  const turn = P(front);
  const r0 = Math.hypot(rest.x - neck.x, rest.z - neck.z), r1 = Math.hypot(turn.x - neck.x, turn.z - neck.z);
  if (Math.abs(r0 - r1) > 1e-3) bad(`Motorrad ${style}: Vorderrad schwenkt nicht um den Lenkkopf (Radius ${r0.toFixed(3)} → ${r1.toFixed(3)})`);
  if (Math.abs(turn.y - rest.y) > 1e-4) bad(`Motorrad ${style}: Vorderrad hebt/senkt sich beim Lenken`);
  const ex = neck.x + (rest.x - neck.x) * Math.cos(TH) + (rest.z - neck.z) * Math.sin(TH);
  const ez = neck.z - (rest.x - neck.x) * Math.sin(TH) + (rest.z - neck.z) * Math.cos(TH);
  if (Math.hypot(ex - turn.x, ez - turn.z) > 1e-3) bad(`Motorrad ${style}: Lenkwinkel falsch (Drehpunkt nicht am Lenkkopf)`);
  // Rad dreht um die eigene Achse: Mittelpunkt bleibt an derselben Stelle
  fs.rotation.y = 0; m.group.updateMatrixWorld(true);
  const c0 = P(front); front.rotation.x = 1.3; m.group.updateMatrixWorld(true);
  if (c0.distanceTo(P(front)) > 1e-6) bad(`Motorrad ${style}: Vorderrad eiert beim Drehen`);
  // Federung: chassis ist eigenes Kind von lean und trägt den Fahrer, nicht die Räder
  if (chassis.parent !== m.lean) bad(`Motorrad ${style}: chassis hängt nicht am lean`);
  if (chassis.children.length < 20) bad(`Motorrad ${style}: chassis enthält zu wenig Aufbau (${chassis.children.length})`);
  const arc = Math.hypot(turn.x - rest.x, turn.z - rest.z);
  console.log(`Motorrad ${style.padEnd(8)}: Lenkkopf (0, 1.06, ${neck.z.toFixed(2)}) · Vorderrad (0, ${R}, ${frontZ}) · ${arc.toFixed(2)} m Bogen bei ${TH} rad Lenkung · chassis ${chassis.children.length} Teile · OK`);
}


// ── Korridor Schützenstraße 8 → NORMA: Ladenfronten, Schilder, Werbeturm ──
{
  const C = decodeCity(RAW);
  const B = C.blds;
  const inRing = (x, z, ring) => {
    let ins = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
    }
    return ins;
  };
  const distRing = (x, z, ring) => { let d = 1e9; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) d = Math.min(d, segDist(x, z, ring[j][0], ring[j][1], ring[i][0], ring[i][1])); return d; };
  const free = (x, z) => idx.carEdge(x, z) >= 0.4 && idx.edge(x, z) >= 0.2 && !B.some((b) => inRing(x, z, b.p) || distRing(x, z, b.p) < 0.3);
  const edges = new Map();
  let nHero = 0, nAwning = 0, nKinds = 0;
  const kinds = new Set();
  for (const sh of CORRIDOR.shops) {
    const tag = `Ladenfront ${sh.n}`;
    const b = B[sh.bld];
    if (!b) { bad(`${tag}: Haus ${sh.bld} fehlt`); continue; }
    const vals = [sh.a[0], sh.a[1], sh.b[0], sh.b[1], sh.nx, sh.nz, sh.t0, sh.t1, sh.x, sh.z];
    if (!vals.every(Number.isFinite)) { bad(`${tag}: ungültige Zahl`); continue; }
    const len = Math.hypot(sh.b[0] - sh.a[0], sh.b[1] - sh.a[1]);
    if (Math.abs(Math.hypot(sh.nx, sh.nz) - 1) > 0.02) bad(`${tag}: Normale nicht normiert`);
    // Kante muss eine Grundrisskante des Hauses sein (Richtung egal)
    let onEdge = false, ei = -1;
    for (let i = 0; i < b.p.length; i++) {
      const p = b.p[i], q = b.p[(i + 1) % b.p.length];
      const d1 = Math.hypot(p[0] - sh.a[0], p[1] - sh.a[1]) + Math.hypot(q[0] - sh.b[0], q[1] - sh.b[1]);
      const d2 = Math.hypot(q[0] - sh.a[0], q[1] - sh.a[1]) + Math.hypot(p[0] - sh.b[0], p[1] - sh.b[1]);
      if (Math.min(d1, d2) < 0.08) { onEdge = true; ei = i; break; }
    }
    if (!onEdge) bad(`${tag}: Kante passt zu keinem Haus ${sh.bld}`);
    if (sh.t0 < 0 || sh.t1 > len + 0.02 || sh.t1 - sh.t0 < 2.5) bad(`${tag}: Abschnitt ${sh.t0}–${sh.t1} liegt nicht sauber auf der ${len.toFixed(1)}-m-Wand`);
    // Normale zeigt nach außen
    let cx = 0, cz = 0; for (const q of b.p) { cx += q[0]; cz += q[1]; } cx /= b.p.length; cz /= b.p.length;
    const mx = sh.a[0] + (sh.b[0] - sh.a[0]) * (sh.t0 + sh.t1) / 2 / len, mz = sh.a[1] + (sh.b[1] - sh.a[1]) * (sh.t0 + sh.t1) / 2 / len;
    if (sh.nx * (mx - cx) + sh.nz * (mz - cz) < 0) bad(`${tag}: Normale zeigt nach innen`);
    if (mx < LIMIT.xMin || mx > LIMIT.xMax || mz < LIMIT.zMin || mz > LIMIT.zMax) bad(`${tag}: außerhalb der Welt`);
    // Überlappung auf derselben Wand
    const key = sh.bld + ':' + ei;
    if (!edges.has(key)) edges.set(key, []);
    for (const [u0, u1, other] of edges.get(key)) if (sh.t0 < u1 - 0.02 && sh.t1 > u0 + 0.02) bad(`${tag}: überlappt ${other} auf Haus ${sh.bld}`);
    edges.get(key).push([sh.t0, sh.t1, sh.n]);
    if (sh.hero) nHero++;
    kinds.add(sh.kind);
  }
  if (kinds.size !== nKinds) nKinds = kinds.size;
  for (const s of CORRIDOR.signs) if (!free(s.x, s.z)) bad(`Straßenschild ${s.names.join(' / ')} steht auf Fahrbahn, Gehwegkante oder im Haus (${s.x},${s.z})`);
  if (CORRIDOR.pylon && !free(CORRIDOR.pylon.x, CORRIDOR.pylon.z)) bad(`NORMA-Turm steht auf Fahrbahn oder im Haus (${CORRIDOR.pylon.x},${CORRIDOR.pylon.z})`);
  const names = new Set(CORRIDOR.shops.map((s) => s.n));
  console.log(`Korridor Schützenstraße 8 → NORMA → Kochlöffel: ${names.size} Läden an ${CORRIDOR.shops.length} Wandstücken (${nHero} große Schilder, ${nKinds} Arten), ${CORRIDOR.signs.length} Straßenschilder, NORMA-Turm: ${CORRIDOR.pylon ? 'ja' : 'nein'} – alle Fronten auf echten Hauswänden, keine Überlappung, Schilder und Turm neben der Fahrbahn`);
}

if (fail) { console.log(`\n${fail} Prüfung(en) FEHLGESCHLAGEN`); process.exit(1); }
console.log('\nAlle statischen Prüfungen bestanden.');
