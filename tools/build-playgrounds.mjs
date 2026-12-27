// Oberpfalz Ride – Spielplatz-Grundrisse aus OpenStreetMap (leisure=playground, ODbL 1.0).
// Liest game/osm/raw/osm-ways.json + osm-nodes.json und schreibt game/src/playgrounds-data.js.
// Aufruf: node tools/build-playgrounds.mjs
//
// Die drei Fokus-Spielplätze sind über ihre echten OSM-Koordinaten zugeordnet:
//   Ringstraße 1 (49.27747, 11.45650)              → way/1115526859  "Spielplatz Ringstraße"
//   Residenzplatz / Mühlstraße (49.28189, 11.46018) → way/1099693245  "Spielplatz Residenzplatz"
//   Kapuzinerstraße / Ludwigshain (49.27834, 11.46281) → way/18796194 "Spielplatz Kapuzinerstraße / Ludwigshain"
// Nicht öffentliche (access=private/no) und Indoor-Spielplätze (indoor=yes) werden weggelassen.
import fs from 'node:fs';

const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
const r1 = (v) => Math.round(v * 10) / 10;

const FOCUS = {
  1115526859: { name: 'Spielplatz Ringstraße', kind: 'ring', surface: 'sand' },
  1099693245: { name: 'Spielplatz Residenzplatz', kind: 'residenz', surface: 'sand' },
  18796194: { name: 'Spielplatz Kapuzinerstraße / Ludwigshain', kind: 'ludwigshain', surface: 'kies' },
};

const ways = JSON.parse(fs.readFileSync('game/osm/raw/osm-ways.json', 'utf8')).elements;
const nodes = JSON.parse(fs.readFileSync('game/osm/raw/osm-nodes.json', 'utf8')).elements;

function signedArea2(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}
function centroid(poly) {
  // Flächenschwerpunkt eines einfachen Polygons (Fallback: Mittel der Punkte)
  let a = 0, cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], cr = p[0] * q[1] - q[0] * p[1];
    a += cr; cx += (p[0] + q[0]) * cr; cz += (p[1] + q[1]) * cr;
  }
  if (Math.abs(a) < 1e-6) { let sx = 0, sz = 0; for (const p of poly) { sx += p[0]; sz += p[1]; } return [sx / poly.length, sz / poly.length]; }
  return [cx / (3 * a), cz / (3 * a)];
}
function inRegion(x, z) { return Math.abs(x) < 600 && z > -1005 && z < 80; }

const sites = [];
for (const w of ways) {
  const t = w.tags || {};
  if (t.leisure !== 'playground' || !w.geometry || w.geometry.length < 4) continue;
  if (t.indoor === 'yes' || t.access === 'private' || t.access === 'no') continue;
  let pts = w.geometry.map((g) => toXZ(g.lat, g.lon));
  if (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05) pts.pop();
  if (pts.length < 3) continue;
  const area = Math.abs(signedArea2(pts));
  const [cx, cz] = centroid(pts);
  if (!inRegion(cx, cz) || area < 80) continue;
  // Einheitliche Windung (in x/z gegen den Uhrzeigersinn bei positiver Fläche)
  if (signedArea2(pts) < 0) pts = pts.slice().reverse();
  const f = FOCUS[w.id];
  // Doppelte Wege (gleicher Schwerpunkt, z. B. Multipolygon-Teile) zusammenfassen
  if (sites.some((s) => Math.hypot(s.x - cx, s.z - cz) < 6 && s.area < area * 1.5)) continue;
  const x = r1(cx), z = r1(cz);
  sites.push({
    id: 'way/' + w.id,
    name: f ? f.name : (t.name || 'Spielplatz'),
    kind: f ? f.kind : 'small',
    hero: !!f,
    surface: f ? f.surface : (t.surface || 'sand'),
    x, z,
    area: Math.round(area),
    poly: pts.map((p) => [r1(p[0] - x), r1(p[1] - z)]),
  });
}
// Wasserspielplatz (Knoten im Stadtpark) – kleiner Platz mit Wasserpumpe
for (const n of nodes) {
  const t = n.tags || {};
  if (t.leisure !== 'playground' || n.lat == null) continue;
  const [x, z] = toXZ(n.lat, n.lon);
  if (!inRegion(x, z)) continue;
  if (sites.some((s) => Math.hypot(s.x - x, s.z - z) < 30)) continue;
  const X = r1(x), Z = r1(z), hw = 6, hd = 4.5;
  sites.push({
    id: 'node/' + n.id,
    name: t.name || 'Wasserspielplatz',
    kind: t.playground === 'water' || /wasser/i.test(t.name || '') ? 'water' : 'small',
    hero: false,
    surface: 'sand',
    x: X, z: Z, area: Math.round(hw * hd * 4),
    poly: [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]],
  });
}

// Fokus-Spielplätze zuerst, danach große vor kleinen
const order = { ring: 0, residenz: 1, ludwigshain: 2, water: 3, small: 9 };
sites.sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || b.area - a.area);

const head = '// Oberpfalz Ride – Spielplätze aus OpenStreetMap (leisure=playground).\n' +
  '// Erzeugt mit tools/build-playgrounds.mjs aus game/osm/raw/osm-*.json.\n' +
  '// Daten © OpenStreetMap-Mitwirkende, ODbL 1.0. x/z = Mitte des echten Grundrisses (Meter),\n' +
  '// poly = echter OSM-Grundriss relativ zu (x, z). Indoor- und Privatspielplätze sind entfernt.\n';
const out = head + 'export const PG_SITES = [\n' + sites.map((s) => '  ' + JSON.stringify(s)).join(',\n') + ',\n];\n';
fs.writeFileSync('game/src/playgrounds-data.js', out);

let total = 0;
for (const s of sites) { total += s.area; console.log(`${s.kind.padEnd(11)} ${String(s.area).padStart(5)} m²  @ ${s.x.toFixed(1)},${s.z.toFixed(1)}  ${s.name}  (${s.id}, ${s.poly.length} Punkte)`); }
const focus = sites.filter((s) => s.hero).length;
console.log(`\n${sites.length} Spielplätze, ${total} m², ${focus} Fokus-Spielplätze → game/src/playgrounds-data.js (${out.length} Bytes)`);
if (focus !== 3) { console.log('FEHLER: Es müssen genau 3 Fokus-Spielplätze sein.'); process.exit(1); }
