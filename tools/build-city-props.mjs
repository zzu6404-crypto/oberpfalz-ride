// Oberpfalz Ride – echte Straßenmöbel und Kunst aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0).
// Liest game/osm/raw/neumarkt-full-2026-12-28.json und schreibt game/src/city-props.js.
// Format je Zeile: x~z~art~yaw(°)~detail~name (x nach Osten, z nach Süden, Meter ab Nullpunkt Schützenstraße 8).
// Arten: f Brunnen · a Kunstwerk · i Infotafel · m Denkmal/Gedenkstein · b Bank · w Abfallkorb ·
//        r Fahrradständer · s Bushaltestelle · h Hydrant · p Briefkasten · d Trinkwasser · l Laterne
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN = path.join(ROOT, 'game/osm/raw/neumarkt-full-2026-12-28.json');
const OUT = path.join(ROOT, 'game/src/city-props.js');

const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const LIMIT = { xMin: -590, xMax: 630, zMin: -1000, zMax: 630 };
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
const inside = (x, z) => x >= LIMIT.xMin && x <= LIMIT.xMax && z >= LIMIT.zMin && z <= LIMIT.zMax;

const j = JSON.parse(fs.readFileSync(IN, 'utf8'));
const els = j.elements || j;

// ── Straßenstücke (für Blickrichtung von Bänken/Schildern zur nächsten Straße) ──
const GRID = 60;
const roadGrid = new Map();
const keyCell = (i, k) => i + ',' + k;
function addRoadSeg(ax, az, bx, bz) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.5) return;
  const seg = { ax, az, bx, bz, tx: (bx - ax) / len, tz: (bz - az) / len, len };
  const i0 = Math.floor(Math.min(ax, bx) / GRID), i1 = Math.floor(Math.max(ax, bx) / GRID);
  const k0 = Math.floor(Math.min(az, bz) / GRID), k1 = Math.floor(Math.max(az, bz) / GRID);
  for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
    const kk = keyCell(i, k); let arr = roadGrid.get(kk); if (!arr) { arr = []; roadGrid.set(kk, arr); } arr.push(seg);
  }
}
const SKIP_HW = new Set(['proposed', 'construction', 'bus_stop', 'crossing', 'traffic_signals', 'street_lamp', 'platform', 'elevator']);
for (const e of els) {
  if (e.type !== 'way' || !e.tags || !e.geometry) continue;
  const hw = e.tags.highway;
  if (!hw || SKIP_HW.has(hw)) continue;
  const g = e.geometry;
  for (let i = 0; i + 1 < g.length; i++) {
    const [ax, az] = toXZ(g[i].lat, g[i].lon), [bx, bz] = toXZ(g[i + 1].lat, g[i + 1].lon);
    if (inside(ax, az) || inside(bx, bz)) addRoadSeg(ax, az, bx, bz);
  }
}
// Nächster Straßenpunkt: Abstand, Richtung von der Bank zur Straße (dx, dz), Straßenrichtung (tx, tz)
function nearestRoad(x, z) {
  let best = null, bd = 1e9;
  const ci = Math.floor(x / GRID), ck = Math.floor(z / GRID);
  for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) {
    const arr = roadGrid.get(keyCell(ci + di, ck + dk)); if (!arr) continue;
    for (const s of arr) {
      const ux = x - s.ax, uz = z - s.az;
      const t = Math.max(0, Math.min(s.len, ux * s.tx + uz * s.tz));
      const px = s.ax + s.tx * t, pz = s.az + s.tz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = { d, px, pz, tx: s.tx, tz: s.tz }; }
    }
  }
  if (!best || best.d > 80) return null;
  const dx = (best.px - x) / (best.d || 1), dz = (best.pz - z) / (best.d || 1);
  return { dx, dz, tx: best.tx, tz: best.tz, d: best.d };
}

const cleanName = (s) => String(s || '').replace(/[~\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 64);
const cleanDetail = (s) => cleanName(s).toLowerCase().replace(/[^a-z0-9_ -]/g, '').slice(0, 24) || '';

const out = [];
const seen = [];
const push = (x, z, kind, yaw, detail, name) => {
  if (!inside(x, z)) return;
  const minD = kind === 'f' ? 6 : 1.5;
  for (const s of seen) if (s.k === kind && Math.hypot(s.x - x, s.z - z) < minD) return;
  seen.push({ k: kind, x, z });
  out.push({ x, z, kind, yaw: Math.round(yaw), detail: cleanDetail(detail), name: cleanName(name) });
};
const centerOf = (e) => {
  if (e.type === 'node' && e.lat != null) return toXZ(e.lat, e.lon);
  if (e.bounds) return toXZ((e.bounds.minlat + e.bounds.maxlat) / 2, (e.bounds.minlon + e.bounds.maxlon) / 2);
  if (e.center) return toXZ(e.center.lat, e.center.lon);
  return null;
};

let nFountain = 0, nArt = 0, nInfo = 0, nMem = 0, nBench = 0, nWaste = 0, nBike = 0, nBus = 0, nHyd = 0, nPost = 0, nDrink = 0, nLamp = 0;
for (const e of els) {
  const t = e.tags; if (!t) continue;
  const p = centerOf(e); if (!p) continue;
  const [x, z] = p; if (!inside(x, z)) continue;
  const nr = nearestRoad(x, z);
  // Blick zur Straße (für Bänke, Tafeln, Denkmäler, Briefkästen): lokale +Z-Richtung = (-sin yaw, cos yaw)
  const faceYaw = nr ? (Math.atan2(-nr.dx, nr.dz) * 180) / Math.PI : 0;
  // Entlang der Straße (für Fahrradbügel): lokale X-Richtung = (cos yaw, sin yaw)
  const alongYaw = nr ? (Math.atan2(nr.tz, nr.tx) * 180) / Math.PI : 0;

  const isFountain = t.amenity === 'fountain' || t.man_made === 'fountain';
  const isDrink = t.amenity === 'drinking_water' || t.man_made === 'water_tap';
  if (isFountain) { push(x, z, 'f', 0, t.fountain || 'basin', t.name); nFountain++; continue; }
  if (isDrink) { push(x, z, 'd', faceYaw, '', t.name); nDrink++; continue; }
  if (t.tourism === 'artwork') { push(x, z, 'a', faceYaw, t.artwork_type || 'sculpture', t.name || t.artist_name); nArt++; continue; }
  if (t.tourism === 'information') { push(x, z, 'i', faceYaw, t.information || 'board', t.name); nInfo++; continue; }
  if (t.historic === 'memorial' || t.tourism === 'memorial') { push(x, z, 'm', faceYaw, t.memorial || 'memorial', t.name); nMem++; continue; }
  if (t.amenity === 'bench') { push(x, z, 'b', faceYaw, t.backrest === 'no' ? 'noback' : 'backrest', t.name); nBench++; continue; }
  if (t.amenity === 'waste_basket') { push(x, z, 'w', 0, '', ''); nWaste++; continue; }
  if (t.amenity === 'bicycle_parking') { push(x, z, 'r', alongYaw, t.bicycle_parking || t.capacity || 'rack', t.name); nBike++; continue; }
  if (t.highway === 'bus_stop') { push(x, z, 's', faceYaw, t.shelter === 'yes' ? 'shelter' : 'stop', t.name); nBus++; continue; }
  if (t.man_made === 'hydrant' || t.emergency === 'fire_hydrant') { push(x, z, 'h', 0, '', ''); nHyd++; continue; }
  if (t.amenity === 'post_box') { push(x, z, 'p', faceYaw, t.operator || '', ''); nPost++; continue; }
  if (t.highway === 'street_lamp') { push(x, z, 'l', 0, t.lamp_type || '', ''); nLamp++; continue; }
}

out.sort((a, b) => a.kind.localeCompare(b.kind) || a.x - b.x || a.z - b.z);
const lines = out.map((o) => `${o.x.toFixed(1)}~${o.z.toFixed(1)}~${o.kind}~${o.yaw}~${o.detail}~${o.name}`);
const js = `// Oberpfalz Ride – echte Straßenmöbel, Brunnen, Kunst und Denkmäler aus OpenStreetMap.
// Quelle: game/osm/raw/neumarkt-full-2026-12-28.json (© OpenStreetMap-Mitwirkende, ODbL 1.0),
// erzeugt von tools/build-city-props.mjs – nicht von Hand ändern.
// Format je Zeile: x~z~art~yaw(°)~detail~name (Meter ab Schützenstraße 8, x Ost, z Süd).
// Arten: f Brunnen · a Kunstwerk · i Infotafel · m Denkmal · b Bank · w Abfallkorb · r Fahrradständer ·
//        s Bushaltestelle · h Hydrant · p Briefkasten · d Trinkwasser · l Laterne
export const RAW_PROPS = ${JSON.stringify(lines.join('\n'))};
`;
fs.writeFileSync(OUT, js);
console.log(`city-props.js: ${out.length} Objekte (${(js.length / 1024).toFixed(1)} KB)`);
console.log(`Brunnen ${nFountain}, Kunst ${nArt}, Infotafeln ${nInfo}, Denkmäler ${nMem}, Bänke ${nBench}, Abfallkörbe ${nWaste}, Fahrradständer ${nBike}, Bushaltestellen ${nBus}, Hydranten ${nHyd}, Briefkästen ${nPost}, Trinkwasser ${nDrink}, Laternen ${nLamp}`);
console.log('Beispiele:', out.filter((o) => ['f', 'a', 'i', 'm', 's'].includes(o.kind) && o.name).slice(0, 10).map((o) => `${o.kind}:${o.name}`).join(' | '));
