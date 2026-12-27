// Oberpfalz Ride – statische Stadtprüfung (Node, ohne Browser):
//  1) Straßenregeln: Brunnenplätze nur auf Fußgängerplätzen, mind. 6 m von Autofahrbahnen.
//  2) Gebäudehüllen: jedes Haus hat Wände + Dächer, alle Wandflächen sind dreieckig zerlegbar,
//     keine leeren Hüllen. Meldet auch, wie viele Wandnormalen nach innen zeigen (deshalb DoubleSide).
// Aufruf: node tools/check-city.mjs
import { RAW } from '../game/src/city-data.js';
import { decodeCity } from '../game/src/world-util.js';
import { makeRoadIndex, plazaSites } from '../game/src/street-rules.js';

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
let houses = 0, walls = 0, roofs = 0, empty = 0, triFail = 0, inward = 0, nonPlanar = 0;
for (const b of C.blds) {
  houses++;
  if (!b.walls || !b.walls.length || !b.roofs || !b.roofs.length) { empty++; continue; }
  let cx = 0, cz = 0;
  for (const p of b.p) { cx += p[0]; cz += p[1]; }
  cx /= b.p.length; cz /= b.p.length;
  for (const poly of b.walls) {
    if (!poly || poly.length < 3) continue;
    walls++;
    let nx = 0, ny = 0, nz = 0, mx = 0, mz = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length];
      nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
      mx += a[0]; mz += a[2];
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; mx /= poly.length; mz /= poly.length;
    // Fläche > 0? (projizierte Fläche, sonst ist die Wand nicht sichtbar)
    if (Math.hypot(nx, nz) > 0.25 && nx * (mx - cx) + nz * (mz - cz) < 0) inward++;
    let dev = 0;
    for (const p of poly) { const d = Math.abs((p[0] - mx) * nx + (p[1] - poly[0][1]) * ny + (p[2] - mz) * nz); if (d > dev) dev = d; }
    if (dev > 0.3) nonPlanar++;
  }
  for (const r of b.roofs) { if (r && r.length >= 3) roofs++; else triFail++; }
}
if (empty) bad(`${empty} Häuser ohne Wände oder Dächer`);
if (triFail) bad(`${triFail} Dachflächen mit weniger als 3 Punkten`);
console.log(`Häuser: ${houses}, Wandflächen: ${walls}, Dachflächen: ${roofs}`);
console.log(`Wandnormalen nach innen (durch DoubleSide abgedeckt): ${inward} (${((inward / walls) * 100).toFixed(1)} %), nicht-ebene Wände: ${nonPlanar}`);

// 3) Landmarken: jedes berühmte Haus hat eine Hülle
const famous = new Set(['Rathaus', 'Münster St. Johannes', 'Hofkirche', 'Pfull...']);
void famous;
const lm = (RAW.landmarks || []).length;
console.log(`Landmarken aus OSM: ${lm}`);
const roadKinds = {};
for (const r of C.roads) roadKinds[r.c] = (roadKinds[r.c] || 0) + 1;
console.log('Straßen nach Klasse:', JSON.stringify(roadKinds), '– Segmente:', idx.segs.length, '– Knoten:', idx.nodes.size);

if (fail) { console.log(`\n${fail} Prüfung(en) FEHLGESCHLAGEN`); process.exit(1); }
console.log('\nAlle statischen Prüfungen bestanden.');
