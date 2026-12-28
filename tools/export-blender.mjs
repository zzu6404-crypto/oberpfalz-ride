// Exportiert die echte Neumarkter Stadt (LoD2-Häuser, Straßen, Flächen, Gewässer, Bahn, Bäume)
// als JSON für Blender. Grundlage: dieselben Daten wie im Spiel (OpenStreetMap ODbL 1.0,
// LoD2 Bayern / DOP20 © Bayerische Vermessungsverwaltung CC BY 4.0).
// Aufruf: node tools/export-blender.mjs /tmp/neumarkt-blender/city.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const { decodeCity } = await load('game/src/world-util.js');
const { RAW } = await load('game/src/city-data.js');
const { RAW_TREES } = await load('game/src/city-trees.js');

const outPath = process.argv[2] || '/tmp/neumarkt-blender/city.json';
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const hex = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255];
const city = decodeCity(RAW);

const data = {
  source: 'OpenStreetMap (ODbL 1.0) + LoD2/DOP20 Bayern (CC BY 4.0)',
  // Luftbild-Rechteck in Spiel-Koordinaten (x Ost, z Süd), aus game/src/map-draw.js
  aerial: { x0: -593.44, x1: 593.57, z0: -1730.94, z1: 643.06 },
  buildings: city.blds.map((b) => ({
    c: hex(b.col), rc: hex(b.rcol), k: b.k,
    w: b.walls.map((poly) => poly.map((p) => [r2(p[0]), r2(p[1]), r2(p[2])])),
    r: b.roofs.map((poly) => poly.map((p) => [r2(p[0]), r2(p[1]), r2(p[2])])),
  })),
  roads: city.roads.map((rd) => ({ n: rd.n, w: rd.w, c: rd.c, p: rd.p.map((p) => [r1(p[0]), r1(p[1])]) })),
  areas: city.areas.map((a) => ({ k: a.k, p: a.p.map((p) => [r1(p[0]), r1(p[1])]) })),
  waters: city.waters.map((w) => ({ k: w.k, p: w.p.map((p) => [r1(p[0]), r1(p[1])]) })),
  rails: city.rails.map((rl) => rl.map((p) => [r1(p[0]), r1(p[1])])),
  landmarks: city.landmarks.map((l) => ({ n: l.n, k: l.k, x: l.x, z: l.z })),
  trees: [],
};
for (const line of RAW_TREES.split('\n')) {
  const p = line.split('~');
  if (p.length < 4) continue;
  data.trees.push([r1(+p[0]), r1(+p[1]), p[2] === 'o' ? 'oak' : p[2] === 'c' ? 'conifer' : 'street', Math.round(+p[3])]);
}

let wallPolys = 0, roofPolys = 0, wallVerts = 0, roofVerts = 0;
for (const b of data.buildings) {
  for (const poly of b.w) { wallPolys++; wallVerts += poly.length; }
  for (const poly of b.r) { roofPolys++; roofVerts += poly.length; }
}
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(data));
console.log(JSON.stringify({
  out: outPath, bytes: fs.statSync(outPath).size,
  buildings: data.buildings.length, wallPolys, roofPolys, wallVerts, roofVerts,
  roads: data.roads.length, areas: data.areas.length, waters: data.waters.length, rails: data.rails.length, trees: data.trees.length,
}));
