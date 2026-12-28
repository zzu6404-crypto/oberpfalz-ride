// Oberpfalz Ride – echte Ampeln und Vorfahrt-Schilder aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0).
// Liest game/osm/raw/neumarkt-full-2026-12-28.json und schreibt game/src/city-traffic.js.
// Format je Zeile: x~z~art~winkel(~Richtung der Fahrt in Grad, 0 = Osten, 90 = Süden)~name
//   RAW_SIGNALS : highway=traffic_signals (Ampel). Nur hier stehen im Spiel Ampeln.
//   RAW_PRIORITY: highway=give_way (v = Vorfahrt gewähren) und highway=stop (s = Stopp).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN = path.join(ROOT, 'game/osm/raw/neumarkt-full-2026-12-28.json');
const OUT = path.join(ROOT, 'game/src/city-traffic.js');

const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const LIMIT = { xMin: -590, xMax: 630, zMin: -1000, zMax: 630 };
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
const inside = (x, z) => x >= LIMIT.xMin && x <= LIMIT.xMax && z >= LIMIT.zMin && z <= LIMIT.zMax;

const j = JSON.parse(fs.readFileSync(IN, 'utf8'));
const els = j.elements || j;

// ── Fahrbare Straßen (Wege mit Knotenfolge und Geometrie) ──
const DRIVABLE = new Set([
  'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'road',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link',
]);
const CLASS = { motorway: 6, trunk: 6, primary: 5, primary_link: 5, trunk_link: 5, secondary: 4, secondary_link: 4, tertiary: 3, tertiary_link: 3, residential: 2, unclassified: 2, living_street: 2, service: 1, road: 2 };
const ways = new Map(); // id -> { hw, cls, nodes, geo }
const nodeWays = new Map(); // node id -> [{ way, idx }]
for (const e of els) {
  if (e.type !== 'way' || !e.tags || !e.geometry || !e.nodes) continue;
  const hw = e.tags.highway;
  if (!DRIVABLE.has(hw)) continue;
  const w = { hw, cls: CLASS[hw] || 1, nodes: e.nodes, geo: e.geometry, oneway: e.tags.oneway || '' };
  ways.set(e.id, w);
  for (let i = 0; i < e.nodes.length; i++) {
    const id = e.nodes[i];
    let a = nodeWays.get(id); if (!a) { a = []; nodeWays.set(id, a); }
    a.push({ w, idx: i });
  }
}

// Fahrtrichtung an einem Knoten: Wegrichtung (prev → next) bzw. umgekehrt; Winkel in Grad (0 = +x Osten, 90 = +z Süden)
function travelAngle(way, idx, dir) {
  const g = way.geo;
  const a = g[Math.max(0, idx - 1)], b = g[Math.min(g.length - 1, idx + 1)];
  let [ax, az] = toXZ(a.lat, a.lon), [bx, bz] = toXZ(b.lat, b.lon);
  let tx = bx - ax, tz = bz - az;
  const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  const back = dir === 'backward' || (dir == null && way.oneway === '-1');
  if (back) { tx = -tx; tz = -tz; }
  return { tx, tz, deg: (Math.atan2(tz, tx) * 180) / Math.PI };
}

function bestWay(nodeId) {
  const refs = nodeWays.get(nodeId);
  if (!refs || !refs.length) return null;
  return refs.slice().sort((p, q) => q.w.cls - p.w.cls)[0];
}

const cleanName = (s) => String(s || '').replace(/[~\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48);

const signals = [], priority = [];
let skip = 0;
for (const e of els) {
  if (e.type !== 'node' || !e.tags || e.lat == null) continue;
  const t = e.tags;
  const kind = t.highway === 'traffic_signals' ? 'signal' : t.highway === 'give_way' ? 'v' : t.highway === 'stop' ? 's' : null;
  if (!kind) continue;
  const [x, z] = toXZ(e.lat, e.lon);
  if (!inside(x, z)) continue;
  const ref = bestWay(e.id);
  if (!ref) { skip++; continue; }
  const dir = t['traffic_signals:direction'] || t.direction || null;
  const { deg } = travelAngle(ref.w, ref.idx, dir);
  if (kind === 'signal') {
    // Ampeln stehen oft doppelt an einer Zufahrt (ein Knoten je Fahrtrichtung). Gleiche Stelle + gleiche Richtung nur einmal.
    const dup = signals.some((s) => Math.hypot(s.x - x, s.z - z) < 2.0 && Math.abs(((s.deg - deg + 540) % 360) - 180) < 30);
    if (!dup) signals.push({ x, z, deg: Math.round(deg), name: cleanName(t.name || t.ref) });
  } else {
    const dup = priority.some((s) => Math.hypot(s.x - x, s.z - z) < 1.5 && Math.abs(((s.deg - deg + 540) % 360) - 180) < 30);
    if (!dup) priority.push({ x, z, kind, deg: Math.round(deg) });
  }
}

signals.sort((a, b) => a.x - b.x || a.z - b.z);
priority.sort((a, b) => a.x - b.x || a.z - b.z);
const sigLines = signals.map((s) => `${s.x.toFixed(1)}~${s.z.toFixed(1)}~${s.deg}~${s.name}`);
const priLines = priority.map((s) => `${s.x.toFixed(1)}~${s.z.toFixed(1)}~${s.kind}~${s.deg}`);
const js = `// Oberpfalz Ride – echte Ampeln und Vorfahrt-Schilder aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0).
// Erzeugt von tools/build-city-traffic.mjs aus game/osm/raw/neumarkt-full-2026-12-28.json – nicht von Hand ändern.
// Format: x~z~... (Meter ab Schützenstraße 8, x Ost, z Süd). Winkel = Fahrtrichtung der Autos, die das Zeichen sehen (0° Ost, 90° Süd).
// RAW_SIGNALS: highway=traffic_signals · RAW_PRIORITY: v = Vorfahrt gewähren, s = Stopp (highway=give_way / stop)
export const RAW_SIGNALS = ${JSON.stringify(sigLines.join('\n'))};
export const RAW_PRIORITY = ${JSON.stringify(priLines.join('\n'))};
`;
fs.writeFileSync(OUT, js);
console.log(`city-traffic.js: ${signals.length} Ampeln, ${priority.length} Vorfahrt-Schilder (davon Stopp ${priority.filter((p) => p.kind === 's').length}), übersprungen ohne Straße: ${skip} (${(js.length / 1024).toFixed(1)} KB)`);
