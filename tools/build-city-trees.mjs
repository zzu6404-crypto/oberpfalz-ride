// Oberpfalz Ride – echte Straßen- und Parkbäume aus OpenStreetMap (natural=tree).
// Quelle: game/osm/raw/neumarkt-full-2026-12-28.json (Overpass, © OpenStreetMap-Mitwirkende, ODbL 1.0).
// Aufruf: node tools/build-city-trees.mjs
// Ergebnis: game/src/city-trees.js – kompakte Liste "x~z~sp~s" (Meter, Art o=groß/Laub, s=Straßenbaum, c=Nadelbaum, Größe).
import fs from 'node:fs';

const RAW_FILE = 'game/osm/raw/neumarkt-full-2026-12-28.json';
const OUT = 'game/src/city-trees.js';
const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const LIMIT = { xMin: -590, xMax: 630, zMin: -1000, zMax: 630 };

const raw = JSON.parse(fs.readFileSync(RAW_FILE, 'utf8')).elements;
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Art bestimmen: Nadelholz, großer Laubbaum (Eiche, Linde, Kastanie, Buche, Platane …), sonst Straßenbaum
const NEEDLE_GEN = /^(Pinus|Picea|Abies|Larix|Taxus|Thuja|Cupressus|Juniperus|Pseudotsuga|Tsuga|Cedrus|Metasequoia|Chamaecyparis|Sequoiadendron|Cryptomeria|Ginkgo)$/i;
const BIG_GEN = /^(Quercus|Aesculus|Tilia|Platanus|Fagus|Robinia|Populus|Ulmus|Castanea|Juglans|Salix)$/i;
const NEEDLE_TXT = /fichte|tanne|kiefer|lärche|larche|thuja|zypresse|mammutbaum|wacholder|zeder|douglasie|spruce|pine|fir|larch|cypress|juniper|cedar|redwood/i;
const BIG_TXT = /eiche|buche|kastanie|linde|platane|ulme|pappel|walnuss|oak|beech|chestnut|linden|lime|plane|poplar|elm|walnut/i;

const trees = [];
let total = 0, skipped = 0;
for (const e of raw) {
  const t = e.tags;
  if (!t || t.natural !== 'tree') continue;
  if (e.lat == null || e.lon == null) continue;
  total++;
  const x = (e.lon - LON0) * MX, z = -(e.lat - LAT0) * MZ;
  if (x < LIMIT.xMin || x > LIMIT.xMax || z < LIMIT.zMin || z > LIMIT.zMax) { skipped++; continue; }
  const txt = `${t.genus || ''} ${t.species || ''} ${t['species:de'] || ''} ${t['species:en'] || ''} ${t.name || ''}`;
  let sp = 's';
  if (t.leaf_type === 'needleleaved' || NEEDLE_GEN.test(t.genus || '') || NEEDLE_TXT.test(txt)) sp = 'c';
  else if (BIG_GEN.test(t.genus || '') || BIG_TXT.test(txt)) sp = 'o';
  // Größe: aus height (Meter), sonst aus Umfang oder Krone, sonst fest aus der Position
  let s = null;
  const h = parseFloat(t.height);
  if (isFinite(h) && h >= 2 && h <= 40) s = clamp(h / 8.5, 0.55, 1.7);
  const circ = parseFloat(t.circumference);
  if (s == null && isFinite(circ) && circ > 0.2 && circ < 8) s = clamp(0.7 + circ * 0.11, 0.65, 1.6);
  const crown = parseFloat(t.diameter_crown);
  if (s == null && isFinite(crown) && crown > 1 && crown < 30) s = clamp(crown / 5.5, 0.6, 1.7);
  const r = hash(Math.round(x * 3.1), Math.round(z * 2.7));
  // Ohne Artangabe (fast alle Bäume in OSM): rund jeder dritte Laubbaum wird als großer Baum gezeichnet
  if (sp === 's' && r < 0.3) sp = 'o';
  if (s == null) s = sp === 'o' ? 0.9 + r * 0.4 : sp === 'c' ? 0.8 + r * 0.45 : 0.8 + r * 0.34;
  const spOut = sp === 'o' ? 'o' : sp === 'c' ? 'c' : 's';
  trees.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, spOut, Math.round(s * 100)]);
}
trees.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const lines = trees.map((t) => `${t[0]}~${t[1]}~${t[2]}~${t[3]}`).join('\n');
const js = `// Oberpfalz Ride – echte Bäume aus OpenStreetMap (natural=tree), Spielgebiet Neumarkt i.d.OPf.
// Quelle: game/osm/raw/neumarkt-full-2026-12-28.json (Overpass API, 28.12.2026), © OpenStreetMap-Mitwirkende, ODbL 1.0.
// Erzeugt mit tools/build-city-trees.mjs. Format je Zeile: x~z~Art~Größe
// Art: o = großer Laubbaum, s = Straßenbaum/kleiner Laubbaum, c = Nadelbaum. x/z in Metern (0,0 = Schützenstraße 8).
export const RAW_TREES = ${JSON.stringify(lines)};
`;
fs.writeFileSync(OUT, js);
const cnt = { o: 0, s: 0, c: 0 };
for (const t of trees) cnt[t[2]]++;
console.log(`Bäume in OSM: ${total}, im Spielgebiet: ${trees.length} (übersprungen außerhalb: ${skipped}) – Laub groß ${cnt.o}, Straße ${cnt.s}, Nadel ${cnt.c}`);
console.log(`Geschrieben: ${OUT} (${(js.length / 1024).toFixed(1)} KB)`);
