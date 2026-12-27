// Oberpfalz Ride – baut game/src/city-data.js aus OpenStreetMap-Daten für Neumarkt i.d.OPf.
// Daten: © OpenStreetMap-Mitwirkende, ODbL 1.0.
// Aufruf: node tools/build-neumarkt.mjs /tmp/osm.json /tmp/osm2.json
// Die OSM-Rohdaten holt man mit Overpass (bbox 49.2698,11.4488,49.2814,11.4677):
//   Straßen, Gebäude, Flächen, Adressen, POIs, Bahn, Wasser, Plätze.
import fs from 'node:fs';

const files = process.argv.slice(2);
if (!files.length) { console.error('Nutzung: node tools/build-neumarkt.mjs osm.json [osm2.json ...]'); process.exit(1); }
const elements = [];
for (const f of files) for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).elements) elements.push(e);

// Nullpunkt: Schützenstraße 8, 92318 Neumarkt i.d.OPf.
const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
const r1 = (v) => Math.round(v);
const r5 = (v) => Math.round(v);
const prj = (lat, lon) => [r1((lon - LON0) * MX), r1(-(lat - LAT0) * MZ)];
// Spielregion (Korridor Bahnhof – Altstadt – NeuerMarkt, breit): Rechteck in lokalen Metern.
// x nach Osten, z nach Süden. Passt in die LoD2-Kachel 678_5460 (E 677991..680009, N 5459988..5462041).
const REGION = { xMin: -600, xMax: 640, zMin: -1010, zMax: 640 };
const inRegion = (x, z, m = 0) => x >= REGION.xMin - m && x <= REGION.xMax + m && z >= REGION.zMin - m && z <= REGION.zMax + m;

// ── Geometrie-Helfer ──
function simplify(pts, tol) {
  if (pts.length < 3) return pts.slice();
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, az] = pts[a], [bx, bz] = pts[b];
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1e-9;
    let best = -1, bd = tol;
    for (let i = a + 1; i < b; i++) {
      const [px, pz] = pts[i];
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
      const d = Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
      if (d > bd) { bd = d; best = i; }
    }
    if (best >= 0) { keep[best] = true; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function clipSeg(ax, az, bx, bz) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const p = [-dx, dx, -dz, dz], q = [ax - REGION.xMin, REGION.xMax - ax, az - REGION.zMin, REGION.zMax - az];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return null; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
    else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [ax + dx * t0, az + dz * t0, ax + dx * t1, az + dz * t1];
}
function clipLine(pts) {
  const out = [];
  let cur = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const c = clipSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (!c) { if (cur.length > 1) out.push(cur); cur = []; continue; }
    const [x1, z1, x2, z2] = c;
    const a = [r1(x1), r1(z1)], b = [r1(x2), r1(z2)];
    if (!cur.length) cur.push(a);
    else {
      const last = cur[cur.length - 1];
      if (Math.hypot(last[0] - a[0], last[1] - a[1]) > 0.6) { if (cur.length > 1) out.push(cur); cur = [a]; }
    }
    cur.push(b);
    if (x2 !== pts[i + 1][0] || z2 !== pts[i + 1][1]) { if (cur.length > 1) out.push(cur); cur = []; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}
const lineLen = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); };
const centroid = (p) => [r1(p.reduce((s, q) => s + q[0], 0) / p.length), r1(p.reduce((s, q) => s + q[1], 0) / p.length)];
const geomPts = (e) => e.geometry.map((g) => prj(g.lat, g.lon));

// ── Straßen ──
const WIDTH = { primary: 13, secondary: 11, tertiary: 9.5, residential: 8, unclassified: 7.5, living_street: 6.5, pedestrian: 6.5, service: 5 };
const CLS = { primary: 1, secondary: 1, tertiary: 1, residential: 2, unclassified: 2, living_street: 2, pedestrian: 3, service: 4 };
const roads = [];
for (const e of elements) {
  if (e.type !== 'way' || !e.tags || !WIDTH[e.tags.highway] || !e.geometry) continue;
  let pts = simplify(geomPts(e), 1.6);
  for (const part of clipLine(pts)) {
    pts = part;
    if (pts.length < 2 || lineLen(pts) < 10) continue;
    roads.push({ n: e.tags.name || '', c: CLS[e.tags.highway], w: WIDTH[e.tags.highway], p: pts.map((q) => [r1(q[0]), r1(q[1])]) });
  }
}

// ── Gebäude ──
function heightOf(t, k) {
  const h = parseFloat(String(t.height || '').replace(',', '.'));
  if (Number.isFinite(h) && h > 2 && h < 60) return r5(h);
  const lv = parseFloat(String(t['building:levels'] || '').replace(',', '.'));
  if (Number.isFinite(lv) && lv > 0 && lv < 18) return r5(lv * 3.1 + (k === 'church' || k === 'town' ? 3 : 1.4));
  return { church: 14, town: 13, tower: 22, garage: 2.8, works: 8, block: 11, house: 7.2, public: 11 }[k] || 8;
}
const blds = [];
for (const e of elements) {
  if (e.type !== 'way' || !e.tags || !e.tags.building || !e.geometry || e.geometry.length < 4) continue;
  const t = e.tags;
  let pts = geomPts(e);
  const first = pts[0], last = pts[pts.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) pts = pts.slice(0, -1);
  if (pts.length < 3) continue;
  pts = simplify(pts.concat([pts[0]]), 1.1).slice(0, -1);
  if (pts.length < 3 || area(pts) < 24) continue;
  const [cx, cz] = centroid(pts);
  if (!inRegion(cx, cz, 8)) continue;
  const b = t.building, am = t.amenity || '';
  let k = 'house';
  if (b === 'church' || b === 'chapel' || am === 'place_of_worship') k = 'church';
  else if (am === 'townhall' || b === 'townhall') k = 'town';
  else if (t.tower || t.historic === 'tower' || t.historic === 'city_gate' || b === 'city_gate') k = 'tower';
  else if (b === 'garage' || b === 'garages' || b === 'carport') k = 'garage';
  else if (['industrial', 'warehouse', 'retail', 'commercial', 'supermarket', 'roof', 'farm_auxiliary', 'service'].includes(b) || am === 'parking') k = 'works';
  else if (['apartments', 'office', 'hotel', 'dormitory', 'public', 'civic', 'school', 'hospital', 'library', 'sports_hall', 'kindergarten', 'community_centre', 'social_facility', 'train_station', 'brewery'].includes(b) || am) k = 'block';
  else if (['detached', 'semidetached_house', 'terrace', 'bungalow', 'house', 'yes'].includes(b)) k = 'house';
  const out = { p: pts.map((q) => [r1(q[0]), r1(q[1])]), h: heightOf(t, k), k };
  if (t.name) out.n = t.name;
  blds.push(out);
}

// ── Flächen (Parks, Wasser, Sport, Friedhof, Parkplätze) ──
const AKIND = {
  park: 'park', garden: 'park', forest: 'forest', wood: 'forest', grass: 'green', meadow: 'green', village_green: 'green',
  recreation_ground: 'green', scrub: 'green', heath: 'green', pitch: 'sport', stadium: 'sport', sports_centre: 'sport',
  cemetery: 'cemetery', farmland: 'field', farmyard: 'field', orchard: 'field', water: 'water', basin: 'water', reservoir: 'water',
  parking: 'parking',
};
const areas = [];
const seenArea = new Set();
const waters = [];
const rails = [];
for (const e of elements) {
  if (e.type !== 'way' || !e.tags || !e.geometry) continue;
  const t = e.tags;
  if (t.railway === 'rail') {
    for (const part of clipLine(simplify(geomPts(e), 2))) if (part.length > 1) rails.push(part.map((q) => [r1(q[0]), r1(q[1])]));
    continue;
  }
  if (t.waterway === 'canal' || t.waterway === 'stream' || t.waterway === 'river') {
    for (const part of clipLine(simplify(geomPts(e), 2))) if (part.length > 1) waters.push({ k: t.waterway, n: t.name || '', p: part.map((q) => [r1(q[0]), r1(q[1])]) });
    continue;
  }
  const raw = t.leisure || t.landuse || t.natural || (t.amenity === 'parking' ? 'parking' : '');
  const k = AKIND[raw];
  if (!k || e.geometry.length < 4) continue;
  let pts = geomPts(e);
  const f = pts[0], l = pts[pts.length - 1];
  if (f[0] === l[0] && f[1] === l[1]) pts = pts.slice(0, -1);
  if (pts.length < 3) continue;
  pts = simplify(pts.concat([pts[0]]), 3).slice(0, -1);
  if (pts.length < 3 || area(pts) < 140) continue;
  const [cx, cz] = centroid(pts);
  if (!inRegion(cx, cz, 20)) continue;
  // Große leere Felder/Waldstücke am Kartenrand weglassen (nur Stadtgrün zeigen)
  if ((k === 'field' || k === 'forest') && area(pts) > 14000 && !inRegion(cx, cz, -60)) continue;
  const aKey = k + '|' + Math.round(cx / 5) + '|' + Math.round(cz / 5) + '|' + pts.length;
  if (seenArea.has(aKey)) continue;
  seenArea.add(aKey);
  const a = { k, p: pts.map((q) => [r1(q[0]), r1(q[1])]) };
  if (t.name) a.n = t.name;
  areas.push(a);
}

// ── Adressen ──
const addrs = [];
for (const e of elements) {
  if (e.type !== 'node' || e.lat == null || !e.tags || !e.tags['addr:housenumber'] || !e.tags['addr:street']) continue;
  const [x, z] = prj(e.lat, e.lon);
  if (!inRegion(x, z, 12)) continue;
  addrs.push([x, z, e.tags['addr:street'], e.tags['addr:housenumber']]);
}

// ── POIs (benannte Punkte) ──
const pois = [];
for (const e of elements) {
  if (!e.tags || !e.tags.name) continue;
  if (e.lat == null) {
    if (e.geometry && e.geometry.length) { const c = centroid(geomPts(e)); pushPoi(e.tags, c[0], c[1]); }
    continue;
  }
  const lat = e.lat, lon = e.lon;
  const [x, z] = prj(lat, lon);
  pushPoi(e.tags, x, z);
}
function pushPoi(t, x, z) {
  if (!inRegion(x, z, 12)) return;
  let k = '';
  if (t.railway === 'station' || t.railway === 'halt') k = 'bahnhof';
  else if (t.amenity === 'bus_station') k = 'bus';
  else if (t.tourism === 'museum' || t.tourism === 'attraction' || t.historic) k = 'sehen';
  else if (['restaurant', 'cafe', 'pub', 'biergarten', 'fast_food', 'ice_cream'].includes(t.amenity)) k = 'essen';
  else if (['fuel', 'pharmacy', 'bank', 'supermarket', 'hospital'].includes(t.amenity)) k = 'laden';
  else if (['park', 'garden', 'playground', 'sports_centre'].includes(t.leisure)) k = 'park';
  else if (t.tourism === 'hotel' || t.tourism === 'guest_house') k = 'hotel';
  if (!k) return;
  pois.push({ n: t.name, k, x, z });
}
// doppelte POIs zusammenfassen
const seenPoi = new Set();
const poisU = pois.filter((p) => { const key = p.n + '|' + Math.round(p.x / 8) + '|' + Math.round(p.z / 8); if (seenPoi.has(key)) return false; seenPoi.add(key); return true; });

// ── Ortsnamen ──
const places = [];
for (const e of elements) {
  if (e.type !== 'node' || !e.tags || !e.tags.place || !e.tags.name || e.lat == null) continue;
  const [x, z] = prj(e.lat, e.lon);
  places.push({ n: e.tags.name, k: e.tags.place, x, z });
}

// ── Kompakte Kodierung ──
const A36 = '0123456789abcdefghijklmnopqrstuvwxyz';
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let curX = 0, curZ = 0;
function encD(d) {
  const z = d >= 0 ? d * 2 : -d * 2 - 1;
  if (z < 36) return A36[z];
  if (z > 4095) throw new Error('Delta zu gross: ' + d);
  return '@' + A64[z >> 6] + A64[z & 63];
}
// Alle Grundrisse teilen sich einen Cursor: erster Punkt relativ zum vorigen, dann Kanten-Deltas.
function encPoly(p) {
  let s = encD(p[0][0] - curX) + encD(p[0][1] - curZ);
  curX = p[0][0]; curZ = p[0][1];
  for (let i = 1; i < p.length; i++) s += encD(p[i][0] - p[i - 1][0]) + encD(p[i][1] - p[i - 1][1]);
  return s;
}
const clean = (v) => String(v || '').replace(/[~@`$\\]/g, ' ');
const BK = { house: 'h', block: 'b', works: 'w', garage: 'g', church: 'c', town: 't', tower: 'u', public: 'p' };
const AK = { park: 'p', forest: 'f', green: 'g', sport: 's', cemetery: 'c', field: 'l', parking: 'k', water: 'w' };
const PK = { sehen: 's', essen: 'e', laden: 'l', park: 'p', hotel: 'h', bahnhof: 'b', bus: 'u' };
const WK = { canal: 'c', stream: 's', river: 'r' };
blds.sort((a, b) => (Math.floor(centroid(a.p)[1] / 80) - Math.floor(centroid(b.p)[1] / 80)) || (Math.floor(centroid(a.p)[0] / 80) - Math.floor(centroid(b.p)[0] / 80)));
const addrByStreet = {};
for (const [x, z, street, num] of addrs) { (addrByStreet[street] ||= []).push(x + ',' + z + ',' + num); }
const roadsOut = roads.filter((r) => r.n || r.c !== 4 || lineLen(r.p) >= 24);
const bldsOut = blds.filter((b) => b.k !== 'garage' || area(b.p) >= 55);
// WICHTIG: Reihenfolge der Delta-Kette = roads, areas, rails, waters.
// Die echten Häuser (LoD2) werden NICHT hier kodiert – sie haben einen eigenen Cursor (tools/build-lod2.mjs).
// Früher lagen die OSM-Gebäude zwischen Straßen und Flächen; dadurch waren alle Flächen gegenüber den Straßen
// verschoben. Diese Reihenfolge ist jetzt korrekt.
const raw = {
  lat0: LAT0, lon0: LON0,
  roads: roadsOut.map((r) => clean(r.n) + '~' + r.w + '~' + r.c + '~' + encPoly(r.p)),
  areas: areas.map((a) => (AK[a.k] || 'p') + '~' + clean(a.n) + '~' + encPoly(a.p)),
  addrs: Object.fromEntries(Object.entries(addrByStreet).map(([st, list]) => [clean(st), list.join(';')])),
  pois: poisU.map((p) => p.x + '~' + p.z + '~' + (PK[p.k] || 's') + '~' + clean(p.n)),
  rails: rails.map(encPoly),
  waters: waters.map((w) => (WK[w.k] || 's') + '~' + clean(w.n) + '~' + encPoly(w.p)),
};
const NL = String.fromCharCode(10);
const head = '// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).\n' +
  '// Erzeugt aus OpenStreetMap-Daten mit tools/build-neumarkt.mjs. Kartendaten © OpenStreetMap-Mitwirkende (ODbL 1.0).\n' +
  '// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.\n' +
  '// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).\n';
// Eine Zeile pro Eintrag in Template-Strings: gut lesbar, leicht zu pruefen.
const tpl = (name, arr) => "export const " + name + " = `" + NL + arr.join(NL) + NL + "`.trim().split(String.fromCharCode(10));" + NL;
const addrsDistinct = (obj) => '{\n' + Object.entries(obj).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}';
const jsRoads = head + tpl('RAW_ROADS', raw.roads);
const jsAreas = head + tpl('RAW_AREAS', raw.areas);
const jsPois = head + tpl('RAW_POIS', raw.pois) + tpl('RAW_RAILS', raw.rails) + tpl('RAW_WATERS', raw.waters);
const jsAddrs = head + 'export const RAW_ADDRS = ' + addrsDistinct(raw.addrs) + ';\n';
// city-blds-*.js (LoD2) und city-data.js werden NICHT von diesem Skript geschrieben:
// die LoD2-Häuser kommen aus tools/build-lod2.mjs, city-data.js bleibt unverändert.
fs.mkdirSync('game/src', { recursive: true });
const outFiles = { 'city-roads.js': jsRoads, 'city-areas.js': jsAreas, 'city-pois.js': jsPois, 'city-addrs.js': jsAddrs };
for (const [f, txt] of Object.entries(outFiles)) { fs.writeFileSync('game/src/' + f, txt); console.log(f, (txt.length / 1024).toFixed(1) + ' KB'); }
const names = [...new Set(roads.map((r) => r.n).filter(Boolean))];
console.log('Region', JSON.stringify(REGION));
console.log('Straßen', roadsOut.length, 'von', roads.length, '(OSM-Gebäude', bldsOut.length, 'nur als Reserve, nicht geschrieben)', 'Flächen', areas.length, 'Adressen', addrs.length, 'POIs', poisU.length, 'Bahn', rails.length, 'Wasser', waters.length);
