// Oberpfalz Ride – baut die echten Häuser von Neumarkt i.d.OPf. aus amtlichen Daten.
// Quellen:
//   LoD2 Bayern (3D-Gebäudemodelle, © Bayerische Vermessungsverwaltung, CC BY 4.0)
//   DOP20 Bayern (Orthophotos, © Bayerische Vermessungsverwaltung, CC BY 4.0) nur zur Dachfarbe
// Aufruf: node tools/build-lod2.mjs            (lädt LoD2-Kachel + Luftbild selbst)
//         node tools/build-lod2.mjs --gml /tmp/678_5460.gml --dop /tmp/dop.png  (lokale Dateien)
import fs from 'node:fs';
import zlib from 'node:zlib';

const LAT0 = 49.2755789, LON0 = 11.4582471;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180), MZ = 110540;
// Spielregion (Korridor Bahnhof – Altstadt – NeuerMarkt): Rechteck in lokalen Metern.
// Muss innerhalb der LoD2-Kachel 678_5460 liegen (E 677991..680009, N 5459988..5462041).
const REGION = { xMin: -600, xMax: 640, zMin: -1010, zMax: 640 };
const inRegion = (x, z, m = 0) => x >= REGION.xMin - m && x <= REGION.xMax + m && z >= REGION.zMin - m && z <= REGION.zMax + m;
const TILE = 'https://download1.bayernwolke.de/a/lod2/citygml/678_5460.gml';
const DOP_WMS = 'https://geoservices.bayern.de/od/wms/dop/v1/dop20';
const UA = 'oberpfalz-ride-builder/3.0 (Open-Source-Spiel Neumarkt)';

// ── UTM32 (EPSG:25832) ↔ WGS84 ───────────────────────────────────────
function utmForward(lat, lon) {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), k0 = 0.9996;
  const phi = (lat * Math.PI) / 180, lam = ((lon - 9) * Math.PI) / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2), T = Math.tan(phi) ** 2;
  const C = (e2 / (1 - e2)) * Math.cos(phi) ** 2, A = Math.cos(phi) * lam, e4 = e2 * e2;
  const M = a * ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e4 * e2) / 256) * phi
    - ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e4 * e2) / 1024) * Math.sin(2 * phi)
    + ((15 * e4) / 256 + (45 * e4 * e2) / 1024) * Math.sin(4 * phi)
    - ((35 * e4 * e2) / 3072) * Math.sin(6 * phi));
  const E = 500000 + k0 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * e2 / (1 - e2)) * A ** 5) / 120);
  const Nn = k0 * (M + N * Math.tan(phi) * (A * A / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 + ((61 - 58 * T + T * T + 600 * C - 330 * e2 / (1 - e2)) * A ** 6) / 720));
  return [E, Nn];
}
function utmInverse(E, Nn) {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep2 = e2 / (1 - e2), k0 = 0.9996;
  const x = E - 500000, y = Nn, M = y / k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 ** 3) / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const phi1 = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 * e1) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu)
    + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) + ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);
  const sin1 = Math.sin(phi1), cos1 = Math.cos(phi1), t1 = Math.tan(phi1) ** 2, C1 = ep2 * cos1 * cos1;
  const N1 = a / Math.sqrt(1 - e2 * sin1 * sin1), R1 = (a * (1 - e2)) / (1 - e2 * sin1 * sin1) ** 1.5, T1 = t1 * t1;
  const D = x / (N1 * k0);
  const lat = phi1 - ((N1 * Math.tan(phi1)) / R1) * (D * D / 2 - ((5 + 3 * t1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4) / 24 + ((61 + 90 * t1 + 298 * C1 + 45 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6) / 720);
  const lon = (D - ((1 + 2 * t1 + C1) * D ** 3) / 6 + ((5 - 2 * C1 + 28 * t1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1) * D ** 5) / 120) / cos1;
  return [(lat * 180) / Math.PI, 9 + (lon * 180) / Math.PI];
}
const [E0, N0] = utmForward(LAT0, LON0);
function toLocal(E, Nn) {
  const [lat, lon] = utmInverse(E, Nn);
  return [(lon - LON0) * MX, -(lat - LAT0) * MZ];
}

// ── PNG lesen (nur 8 Bit, nicht interlaced) ─────────────────────────
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('kein PNG');
  let p = 8, w = 0, h = 0, ct = 0, bd = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bd = data[8]; ct = data[9]; if (data[12]) throw new Error('interlaced PNG'); }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  if (bd !== 8) throw new Error('PNG-Bittiefe ' + bd);
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 4 ? 2 : ct === 0 ? 1 : 0;
  if (!bpp) throw new Error('PNG-Farbtyp ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(w * h * bpp);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), cur = out.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255;
    }
    prev = cur;
  }
  return { w, h, bpp, data: out };
}

// ── Argumente ────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const arg = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const debug = args.includes('--debug');

async function load(url, tmp) {
  if (fs.existsSync(tmp)) return fs.readFileSync(tmp);
  console.log('lade', url);
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
  const b = Buffer.from(await r.arrayBuffer());
  fs.mkdirSync(tmp.substring(0, tmp.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(tmp, b);
  return b;
}

// ── Luftbild holen (DOP20, 0,5 m je Bildpunkt) ───────────────────────
let dop = null;
{
  const g = arg('gml'), d = arg('dop');
  let png;
  if (d) png = fs.readFileSync(d);
  else {
    const W = Math.round((REGION.xMax - REGION.xMin) * 2), H = Math.round((REGION.zMax - REGION.zMin) * 2);
    const E1 = (E0 + REGION.xMin).toFixed(2), E2 = (E0 + REGION.xMax).toFixed(2);
    const N1 = (N0 - REGION.zMax).toFixed(2), N2 = (N0 - REGION.zMin).toFixed(2);
    const url = `${DOP_WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=by_dop20c&STYLES=&CRS=EPSG:25832&BBOX=${E1},${N1},${E2},${N2}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/png`;
    png = await load(url, '/tmp/oberpfalz-dop-v2.png');
  }
  dop = decodePng(png);
  dop.e0 = E0 + REGION.xMin; dop.n0 = N0 - REGION.zMax;
  dop.sizeW = REGION.xMax - REGION.xMin; dop.sizeH = REGION.zMax - REGION.zMin;
  console.log('Luftbild', dop.w, 'x', dop.h, 'Kanal', dop.bpp);
}
function dopPixel(x, z) {
  // lokale Meter → Bildpunkt. x nach Osten, z nach Süden.
  const E = E0 + x, Nn = N0 - z;
  const px = Math.floor(((E - dop.e0) / dop.sizeW) * dop.w), py = Math.floor(((dop.n0 + dop.sizeH - Nn) / dop.sizeH) * dop.h);
  if (px < 0 || py < 0 || px >= dop.w || py >= dop.h) return null;
  const i = (py * dop.w + px) * dop.bpp;
  return [dop.data[i], dop.data[i + 1], dop.data[i + 2]];
}

// ── LoD2 lesen ───────────────────────────────────────────────────────
const gmlFile = arg('gml') || '/tmp/oberpfalz-lod2.gml';
const xml = (arg('gml') ? fs.readFileSync(gmlFile) : await load(TILE, gmlFile)).toString('utf8');
console.log('LoD2', (xml.length / 1048576).toFixed(0), 'MB');

const r1 = (v) => Math.round(v * 10) / 10;
function clean(s) { return String(s || '').replace(/[~;@#`$\r\n]/g, ' ').replace(/\s+/g, ' ').trim(); }
function horArea(ring) { let a = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][2] - ring[i][2]); return Math.abs(a / 2); }
function area3(ring) {
  let ax = 0, ay = 0, az = 0;
  const [x0, y0, z0] = ring[0];
  for (let i = 1; i + 1 < ring.length; i++) {
    const ux = ring[i][0] - x0, uy = ring[i][1] - y0, uz = ring[i][2] - z0;
    const vx = ring[i + 1][0] - x0, vy = ring[i + 1][1] - y0, vz = ring[i + 1][2] - z0;
    ax += uy * vz - uz * vy; ay += uz * vx - ux * vz; az += ux * vy - uy * vx;
  }
  return 0.5 * Math.hypot(ax, ay, az);
}
function pointInPoly(x, z, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
function centroidOf(ring) { let sx = 0, sz = 0; for (const q of ring) { sx += q[0]; sz += q[2]; } return [sx / ring.length, sz / ring.length]; }
function simplifyRing(ring, tol) {
  // Kollineare Punkte und fast doppelte Punkte entfernen (Toleranz in Metern)
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], prev = out[out.length - 1];
    if (prev && Math.hypot(prev[0] - p[0], prev[2] - p[2]) < 0.02 && Math.abs(prev[1] - p[1]) < 0.02) continue;
    out.push(p);
  }
  if (out.length > 1) { const a = out[0], b = out[out.length - 1]; if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.02 && Math.abs(a[1] - b[1]) < 0.02) out.pop(); }
  let changed = true;
  while (changed && out.length > 3) {
    changed = false;
    for (let i = 0; i < out.length; i++) {
      const a = out[(i - 1 + out.length) % out.length], b = out[i], c = out[(i + 1) % out.length];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const area2 = Math.hypot(cx, cy, cz); // doppelte Dreiecksfläche
      const base = Math.hypot(vx, vy, vz);
      if (base > 0 && area2 / base < tol) {
        // Abstand des Punktes b zur Geraden a–c
        out.splice(i, 1); changed = true; break;
      }
    }
  }
  return out;
}

const A36 = '0123456789abcdefghijklmnopqrstuvwxyz';
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let curX = 0, curY = 0, curZ = 0;
function encD(d) {
  const z = d >= 0 ? d * 2 : -d * 2 - 1;
  if (z < 36) return A36[z];
  if (z < 4096) return '@' + A64[z >> 6] + A64[z & 63];
  if (z < 262144) return '#' + A64[(z >> 12) & 63] + A64[(z >> 6) & 63] + A64[z & 63];
  throw new Error('Delta zu gross: ' + d);
}
function encPoly3(ring) {
  // ring: [[x,y,z], ...] in Metern (y schon relativ zur Gebäude-Basis); Kodierung in Dezimetern
  let s = '';
  for (const p of ring) {
    const x = Math.round(p[0] * 10), z = Math.round(p[2] * 10), y = Math.round(p[1] * 10);
    s += encD(x - curX) + encD(y - curY) + encD(z - curZ);
    curX = x; curY = y; curZ = z;
  }
  return s;
}
function encPoly2(ring) {
  let s = '';
  for (const p of ring) {
    const x = Math.round(p[0] * 10), z = Math.round(p[1] * 10);
    s += encD(x - curX) + encD(z - curZ);
    curX = x; curZ = z;
  }
  return s;
}

// ── Farbpaletten ─────────────────────────────────────────────────────
const FACADES = {
  house: [0xf0e4cc, 0xe8d3aa, 0xe6c58c, 0xefdfbe, 0xe3bd8e, 0xdbb98f, 0xf2ead9, 0xe7d0ae, 0xd3ab77, 0xecd9b8, 0xd89a6e, 0xe4c3a2, 0xefdeb9, 0xd2bfa0, 0xdc9f6c, 0xf1e2c4, 0xe9dfc4, 0xdcb784, 0xf3e8cf, 0xe0c59a, 0xe8cba6, 0xd4c8b0, 0xdba9a0, 0xc9b39a, 0xc2c2a6, 0xb9c0c4, 0xd9b78e, 0xe9cfa9],
  modern: [0xe4e0d6, 0xd6d0c4, 0xcdd0d3, 0xdfd6c6, 0xc7bfb0, 0xd3c9b8, 0xe6e0d3, 0xbfb6a6, 0xd0c5b3, 0xece8de, 0xbcab92, 0xd9d4c8, 0xbdbeb9, 0xdccdb4, 0xb2a892],
  commercial: [0xd4d1ca, 0xc7cbcf, 0xc0b9ac, 0xdcd8cf, 0xb3ada1, 0xcfc5b2, 0xc2c2be, 0xcabfa9, 0xaeb2b4, 0x9c5d42, 0xc2a780, 0xb9b0a0],
  shed: [0xb3b1ab, 0xa3a19b, 0xbfbcb4, 0x94928c, 0x888680, 0xab9f88, 0x978d7c],
  church: [0xe8dcc0, 0xdccfae, 0xcfc3a6, 0xe2d6ba, 0xd9cdb2, 0xe6dcc4],
};
const ROOF_FALLBACK = {
  1000: [0x6f7276, 0x7d807f, 0x8a857c, 0x5e6165, 0x74736d],
  3100: [0x9a4a34, 0x8a4030, 0xa35a3e, 0x7c3a2c, 0x6e5648],
  3200: [0x8a4532, 0x7a3a2a, 0x96553c, 0x5d5148],
  2100: [0x7a7c80, 0x8a4a34, 0x6d6a66],
  3300: [0x8a4030, 0x7c3a2c, 0x9a5a40],
  3400: [0x6d625c, 0x7c4a38],
  3500: [0x5f5450, 0x6b5a52],
};
const DEFAULT_ROOF = [0x8a4a38, 0x7a4030, 0x6f7174, 0x8f8578];
function hashOf(x, z, salt = 0) {
  let h = (Math.imul(Math.round(x * 13) + 17, 73856093) ^ Math.imul(Math.round(z * 11) + 31, 19349663) ^ salt) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return h >>> 0;
}
const hex = (n) => n.toString(16).padStart(6, '0');
function pick(list, h) { return list[h % list.length]; }

// ── Benannte Gebäude aus OpenStreetMap (nur für Name und Stil) ───────
let LANDMARKS = [];
try { ({ LANDMARKS } = await import('../game/src/city-landmarks.js')); } catch (e) { console.log('ohne landmarks'); }

// ── Bauwerke einsammeln ──────────────────────────────────────────────
const buildings = [];
const blocks = xml.split('<bldg:Building ');
let skipped = 0;
for (let bi = 1; bi < blocks.length; bi++) {
  let blk = blocks[bi];
  const end = blk.indexOf('</bldg:Building>');
  if (end >= 0) blk = blk.slice(0, end);
  if (!blk.includes('<bldg:boundedBy>')) { skipped++; continue; }
  const fn = (blk.match(/<bldg:function>([^<]*)<\/bldg:function>/) || [])[1] || '';
  const roofType = (blk.match(/<bldg:roofType>([^<]*)<\/bldg:roofType>/) || [])[1] || '';
  const mh = parseFloat((blk.match(/<bldg:measuredHeight[^>]*>([^<]*)<\/bldg:measuredHeight>/) || [])[1] || '0');
  const addr = clean((blk.match(/<xAL:ThoroughfareName>([^<]*)<\/xAL:ThoroughfareName>/) || [])[1] || '');
  const attr = (name) => parseFloat((blk.match(new RegExp('name="' + name + '"[^>]*>\\s*<gen:value>([^<]*)<')) || [])[1] || 'NaN');

  // Flächen einsammeln
  const surf = (tag) => {
    const out = [];
    const re = new RegExp('<' + tag + '[ >][\\s\\S]*?</' + tag + '>', 'g');
    let m;
    while ((m = re.exec(blk))) {
      const s = m[0], pl = /<gml:posList[^>]*>([^<]+)<\/gml:posList>/g;
      let pm;
      while ((pm = pl.exec(s))) {
        const nums = pm[1].trim().split(/\s+/).map(Number);
        const ring = [];
        for (let i = 0; i + 2 < nums.length; i += 3) {
          const [x, z] = toLocal(nums[i], nums[i + 1]);
          ring.push([x, nums[i + 2], z]);
        }
        if (ring.length >= 3) out.push(ring);
      }
    }
    return out;
  };
  const grounds = surf('bldg:GroundSurface');
  const walls = surf('bldg:WallSurface');
  const roofs = surf('bldg:RoofSurface');
  if (!grounds.length || !roofs.length || !walls.length) { skipped++; continue; }
  // Größter Grundriss als Footprint
  grounds.sort((a, b) => horArea(b) - horArea(a));
  const g0 = grounds[0];
  const [cx, cz] = centroidOf(g0);
  if (!inRegion(cx, cz, 12)) continue;
  // Basis = mittlere Geländehöhe des Grundrisses
  const base = g0.reduce((s, p) => s + p[1], 0) / g0.length;
  // Senkrechte Flächen nach unten auf 0 klemmen, Dachflächen ebenso (keine negativen Höhen)
  const clampY = (ring) => ring.map((p) => [p[0], Math.max(0, p[1] - base), p[2]]);
  const wallRings = [], roofRings = [];
  for (const w of walls) {
    const r = clampY(w);
    if (area3(r) < 0.3) continue; // Mini-Flächen weglassen
    const s = simplifyRing(r, 0.006);
    if (s.length >= 3 && area3(s) >= 0.3) wallRings.push(s);
  }
  for (const w of roofs) {
    const r = clampY(w);
    if (area3(r) < 0.3) continue;
    const s = simplifyRing(r, 0.004);
    if (s.length >= 3) roofRings.push(s);
  }
  const foot = simplifyRing(g0.map((p) => [p[0], 0, p[2]]), 0.01).map((p) => [p[0], p[2]]);
  if (foot.length < 3) { skipped++; continue; }
  const area = Math.abs(foot.reduce((a, p, i) => { const q = foot[(i + 1) % foot.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0)) / 2;
  if (area < 4) { skipped++; continue; }
  buildings.push({ cx, cz, fn, roofType, mh, addr, area, base, foot, wallRings, roofRings, attr });
}
console.log('Gebäude im Gebiet:', buildings.length, '(übersprungen', skipped + ')');

// ── Stil, Fassadenfarbe, Dachfarbe ───────────────────────────────────
function sampleRoofColor(b) {
  const pts = [];
  // Schwerpunkt der größten Dachfläche und Punkte darin
  let best = null, bestA = 0;
  for (const ring of b.roofRings) { const a = horArea(ring); if (a > bestA) { bestA = a; best = ring; } }
  if (!best) return null;
  const ring2 = best.map((p) => [p[0], p[2]]);
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const [x, z] of ring2) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
  // Raster über die Dachfläche (mindestens 0,6 m Abstand zum Rand)
  const inside = (x, z) => {
    let ins = false; let dmin = 1e9;
    for (let i = 0, j = ring2.length - 1; i < ring2.length; j = i++) {
      const xi = ring2[i][0], zi = ring2[i][1], xj = ring2[j][0], zj = ring2[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
      const dx = xj - xi, dz = zj - zi, l2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / l2));
      dmin = Math.min(dmin, Math.hypot(x - (xi + dx * t), z - (zi + dz * t)));
    }
    return ins ? dmin : -1;
  };
  const [ccx, ccz] = centroidOf(best);
  const step = 0.8;
  for (let z = minZ + 0.35; z <= maxZ - 0.35; z += step) for (let x = minX + 0.35; x <= maxX - 0.35; x += step) {
    const d = inside(x, z);
    if (d >= 0.45) pts.push([x, z]);
  }
  // Auch Punkte auf allen Dachflächen, falls die größte sehr schmal ist
  if (pts.length < 3) {
    for (let z = minZ + 0.25; z <= maxZ; z += 0.5) for (let x = minX + 0.25; x <= maxX; x += 0.5) if (inside(x, z) >= 0.2) pts.push([x, z]);
  }
  pts.sort((a, b2) => Math.hypot(a[0] - ccx, a[1] - ccz) - Math.hypot(b2[0] - ccx, b2[1] - ccz));
  const rs = [], gs = [], bs = [];
  for (const [x, z] of pts.slice(0, 80)) {
    const p = dopPixel(x, z);
    if (!p) continue;
    const [r, g, bl] = p;
    if (r + g + bl < 45) continue;                         // Schatten / Pech
    if (r + g + bl > 720) continue;                        // Spiegelung / Dachfenster
    if (g > r + 10 && g > bl + 10) continue;               // Bäume / Gras
    if (bl > r + 25 && bl > g + 8) continue;               // Wasser / Himmel
    rs.push(r); gs.push(g); bs.push(bl);
  }
  if (rs.length < 3) return null;
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  let r = med(rs), g = med(gs), bl = med(bs);
  // Zu dunkle/farblose Dächer etwas anheben
  const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
  if (lum < 48) { const k = 48 / Math.max(1, lum); r *= k; g *= k; bl *= k; }
  return [Math.min(255, r), Math.min(255, g), Math.min(255, bl)];
}

const rows = [];
for (const b of buildings) {
  const fn = b.fn, isRes = fn.startsWith('31001');
  const rt = b.roofType;
  const inOldTown = b.cz < -270 && Math.abs(b.cx) < 330;
  let lm = null, lms = -1e9;
  for (const L of LANDMARKS) {
    if (L.k !== 'church' && L.k !== 'tower' && L.k !== 'town') continue;
    const d = Math.hypot(L.x - b.cx, L.z - b.cz);
    if (d > 60) continue;
    let inside = 0;
    for (const pt of L.pts) if (pointInPoly(pt[0], pt[1], b.foot)) inside++;
    const sc = (inside / L.pts.length) * 1000 - d;
    if (sc > lms) { lms = sc; lm = L; }
  }
  if (lm && lms <= -25) lm = null;
  const CHURCH_FN = new Set(['31001_3012', '31001_3020', '31001_3030', '31001_3041']);
  const isChurch = CHURCH_FN.has(fn) || !!lm || rt === '3900' || rt === '4000';
  let st;
  if (b.mh <= 4.3 && rt === '1000' && b.area <= 150) st = 's';
  else if (isChurch) st = 'k';
  else if (isRes) {
    if (inOldTown && rt !== '1000' && b.mh <= 15 && b.area <= 900) st = 'h';
    else if (rt === '1000' && b.mh > 7.5) st = 'm';
    else if (b.mh > 14.5 || b.area > 700) st = 'm';
    else if (rt === '3100' || rt === '3200' || rt === '3300' || rt === '3400' || rt === '3500') st = 'h';
    else st = b.mh > 10 ? 'm' : 'h';
  } else {
    if (b.mh <= 9 && b.area >= 80) st = 'c';
    else if (b.mh <= 9 && rt !== '1000') st = inOldTown ? 'h' : 'm';
    else st = 'm';
  }
  if (b.area < 30 && !isChurch) st = 's';
  const hsh = hashOf(b.cx, b.cz, 1);
  let fcol;
  if (st === 'h') fcol = pick(FACADES.house, hsh);
  else if (st === 'm') fcol = pick(FACADES.modern, hsh);
  else if (st === 'c') fcol = pick(FACADES.commercial, hsh);
  else if (st === 'k') fcol = pick(FACADES.church, hsh);
  else fcol = pick(FACADES.shed, hsh);
  // Leichte Helligkeitsvariation, damit keine zwei Häuser exakt gleich aussehen
  {
    const k = 1 + (((hsh >>> 8) % 11) - 5) * 0.014;
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k * 0.94)));
    fcol = (ch((fcol >> 16) & 255) << 16) | (ch((fcol >> 8) & 255) << 8) | ch(fcol & 255);
  }
  const rc = sampleRoofColor(b);
  let rcol;
  if (rc) {
    // DOP zeigt Dächer im Sonnenlicht. Für die 3D-Beleuchtung etwas dunkler und satter ablegen.
    const lum = 0.299 * rc[0] + 0.587 * rc[1] + 0.114 * rc[2];
    const dim = 0.74, sat = 1.32;
    const cv = (v) => Math.max(0, Math.min(255, Math.round((lum + (v - lum) * sat) * dim)));
    rcol = (cv(rc[0]) << 16) | (cv(rc[1]) << 8) | cv(rc[2]);
  } else rcol = pick(ROOF_FALLBACK[rt] || DEFAULT_ROOF, hsh);
  rows.push({
    cx: b.cx, cz: b.cz, st, fcol: hex(fcol), rcol: hex(rcol), addr: b.addr, base: b.base,
    foot: b.foot, walls: b.wallRings, roofs: b.roofRings, mh: b.mh, fn, rt, hasDop: !!rc,
  });
}

if (debug) {
  const tall = rows.slice().sort((a, b) => b.mh - a.mh).slice(0, 22);
  for (const t of tall) console.log('hoch', t.mh.toFixed(1), t.fn, t.rt, t.st, JSON.stringify(t.addr), Math.round(t.cx), Math.round(t.cz), t.walls.length + '/' + t.roofs.length);
  const cnt = {}; for (const r of rows) cnt[r.st] = (cnt[r.st] || 0) + 1;
  console.log('Stile', cnt, 'DOP-Farbe', rows.filter((r) => r.hasDop).length, '/', rows.length);
  const fns = {}; for (const r of rows) fns[r.fn] = (fns[r.fn] || 0) + 1;
  console.log('Funktionen', Object.entries(fns).sort((a, b) => b[1] - a[1]).slice(0, 12));
}

// ── Bestehende Häuser (Foto-Atlas) erhalten ihren Index ──────────────
// impostor-data.js (IMP) ist nach der Reihenfolge der LoD2-Zeilen gebaut. Damit die Fotos weiter
// zum richtigen Haus gehören, werden die bisherigen Zeilen unverändert als Präfix übernommen;
// nur neue Häuser (z. B. nördlich der alten Grenze) kommen hinten dran (ohne Foto, dafür 3D-Modell).
function readOldRows() {
  if (args.includes('--no-keep-old')) return [];
  const names = ['A', 'B', 'C', 'D', 'E', 'F'];
  const rows = [];
  for (const n of names) {
    const f = `game/src/city-blds-${n.toLowerCase()}.js`;
    if (!fs.existsSync(f)) continue;
    const txt = fs.readFileSync(f, 'utf8');
    const m = txt.match(/`\r?\n([\s\S]*?)\r?\n`\.trim\(\)/);
    if (!m) continue;
    for (const line of m[1].split(/\r?\n/)) if (line.trim()) rows.push(line.trim());
  }
  return rows;
}
// Dekodiert die alten Zeilen (gleiche Delta-Kette wie world-util.js decodeCity) und liefert
// Schwerpunkte der Grundrisse + Endstand des gemeinsamen Cursors (lx, ly, lz).
function oldFootCentroids(oldRows) {
  const A36 = '0123456789abcdefghijklmnopqrstuvwxyz', A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const unzz = (z) => (z & 1 ? -(z + 1) / 2 : z / 2);
  const rd = (s, st) => { const ch = s.charCodeAt(st.i); if (ch === 64) { const v = (A64.indexOf(s[st.i + 1]) << 6) | A64.indexOf(s[st.i + 2]); st.i += 3; return v; } if (ch === 35) { const v = (A64.indexOf(s[st.i + 1]) << 12) | (A64.indexOf(s[st.i + 2]) << 6) | A64.indexOf(s[st.i + 3]); st.i += 4; return v; } return A36.indexOf(s[st.i++]); };
  let lx = 0, ly = 0, lz = 0;
  const dec3 = (s) => { const st = { i: 0 }; lx += unzz(rd(s, st)); ly += unzz(rd(s, st)); lz += unzz(rd(s, st)); while (st.i < s.length) { lx += unzz(rd(s, st)); ly += unzz(rd(s, st)); lz += unzz(rd(s, st)); } };
  const decFoot = (s) => { const st = { i: 0 }; lx += unzz(rd(s, st)); lz += unzz(rd(s, st)); const out = [[lx / 10, lz / 10]]; while (st.i < s.length) { lx += unzz(rd(s, st)); lz += unzz(rd(s, st)); out.push([lx / 10, lz / 10]); } return out; };
  const cents = oldRows.map((row) => {
    const r = row.split('~');
    if (!r[4]) return null;
    r[2].split(';').forEach(dec3); r[3].split(';').forEach(dec3);
    const foot = decFoot(r[4]);
    // Mittelpunkt der Grundriss-Bounding-Box: unabhängig von der Punktdichte der Vereinfachung
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const q of foot) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; }
    return [(x0 + x1) / 2, (z0 + z1) / 2];
  });
  return { cents, end: { lx, ly, lz } };
}
const oldRows = readOldRows();

// ── Sortieren nach Kacheln (80 m) ────────────────────────────────────
rows.sort((a, b) => (Math.floor(a.cz / 80) - Math.floor(b.cz / 80)) || (Math.floor(a.cx / 80) - Math.floor(b.cx / 80)));

// Neue Häuser, die schon als altes Foto-Haus existieren, nicht doppelt anhängen
let keepIdx = rows.map((_, i) => i);
let oldEnd = { lx: 0, ly: 0, lz: 0 };
if (oldRows.length) {
  const oc = oldFootCentroids(oldRows);
  oldEnd = oc.end;
  const cell = new Map();
  const key = (x, z) => Math.round(x / 8) + '_' + Math.round(z / 8);
  const rowCenter = (r) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of r.foot) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; } return [(x0 + x1) / 2, (z0 + z1) / 2]; };
  const rc = rows.map(rowCenter);
  for (let i = 0; i < rows.length; i++) { const k = key(rc[i][0], rc[i][1]); let a = cell.get(k); if (!a) { a = []; cell.set(k, a); } a.push(i); }
  const drop = new Set();
  let matched = 0;
  for (const [ox, oz] of oc.cents) {
    if (!ox && !oz) continue;
    let best = -1, bd = 9; // max. 3 m Abstand (Bounding-Box-Mitte ist bei gleicher Geometrie exakt gleich)
    const cx0 = Math.round(ox / 8), cz0 = Math.round(oz / 8);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const a = cell.get((cx0 + dx) + '_' + (cz0 + dz)); if (!a) continue;
      for (const i of a) { if (drop.has(i)) continue; const d = (rc[i][0] - ox) ** 2 + (rc[i][1] - oz) ** 2; if (d < bd) { bd = d; best = i; } }
    }
    if (best >= 0) { drop.add(best); matched++; }
  }
  keepIdx = keepIdx.filter((i) => !drop.has(i));
  console.log('Alte Foto-Häuser:', oldRows.length, '| davon in neuer Region wiedererkannt:', matched, '| neue Häuser zusätzlich:', keepIdx.length);
}

// ── Kodieren: Cursor startet dort, wo die alten Zeilen beim Dekodieren enden ──
// (die Delta-Kette läuft über alle Häuser gemeinsam weiter – wie in world-util.js decodeCity)
curX = oldEnd.lx; curY = oldEnd.ly; curZ = oldEnd.lz;
const newEnc = [];
let verts = 0, polys = 0;
for (const i of keepIdx) {
  const r = rows[i];
  const wparts = r.walls.map((ring) => encPoly3(ring));
  const rparts = r.roofs.map((ring) => encPoly3(ring));
  const fenc = encPoly2(r.foot);
  verts += r.walls.reduce((s, x) => s + x.length, 0) + r.roofs.reduce((s, x) => s + x.length, 0);
  polys += r.walls.length + r.roofs.length;
  newEnc.push(`${r.st}${r.fcol}${r.rcol}~${r.addr}~${wparts.join(';')}~${rparts.join(';')}~${fenc}`);
}
const finalRows = oldRows.concat(newEnc);

const head = '// Oberpfalz Ride – echte Häuser von Neumarkt i.d.OPf. (LoD2 Bayern, © Bayerische Vermessungsverwaltung, CC BY 4.0).\n' +
  '// Dachfarben aus DOP20 (© Bayerische Vermessungsverwaltung, CC BY 4.0). Erzeugt mit tools/build-lod2.mjs.\n' +
  '// Nullpunkt (0,0) = Schützenstraße 8. x nach Osten, z nach Süden, Einheit Dezimeter (Grundriss, Höhen).\n' +
  '// Zeile: Stil+Fassadenfarbe+Dachfarbe ~ Adresse ~ Wände ~ Dächer ~ Grundriss (Delta-Ketten, siehe world-util.js).\n' +
  '// Die ersten Zeilen sind die alten Foto-Häuser (Index = IMP in impostor-data.js), danach neue Häuser der erweiterten Region.\n';
const PARTS = 6;
const per = Math.ceil(finalRows.length / PARTS);
const names = ['A', 'B', 'C', 'D', 'E', 'F'];
fs.mkdirSync('game/src', { recursive: true });
let total = 0;
for (let i = 0; i < PARTS; i++) {
  const chunk = finalRows.slice(i * per, (i + 1) * per);
  const txt = head + `export const RAW_LOD_${names[i]} = \`\n` + chunk.join('\n') + `\n\`.trim().split(String.fromCharCode(10));\n`;
  fs.writeFileSync(`game/src/city-blds-${names[i].toLowerCase()}.js`, txt);
  total += txt.length;
  console.log(`city-blds-${names[i].toLowerCase()}.js`, (txt.length / 1024).toFixed(1), 'KB', chunk.length, 'Häuser');
}
fs.writeFileSync('game/src/city-meta.js', '// Oberpfalz Ride – Kennzahlen der echten Häuser (LoD2 Bayern / DOP20, © Bayerische Vermessungsverwaltung, CC BY 4.0).\n' +
  `export const LOD_META = { count: ${finalRows.length}, tiles: ${PARTS}, built: '${new Date().toISOString().slice(0, 10)}' };\n`);
console.log('Häuser gesamt', finalRows.length, '(neu erzeugt', rows.length, ', zusätzlich', newEnc.length, ') Flächen', polys, 'Ecken', verts, 'Dateien gesamt', (total / 1024).toFixed(0), 'KB');
console.log('DOP-Dachfarbe', rows.filter((r) => r.hasDop).length, 'von', rows.length);
