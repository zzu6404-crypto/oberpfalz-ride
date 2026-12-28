// Oberpfalz Ride – jedes Haus bekommt sein eigenes Aussehen.
// Grundriss, Wandflächen, Trauf-/Firsthöhe und Dachform kommen aus LoD2 (amtlich),
// dazu echte Angaben aus OpenStreetMap (Geschosse, Farben, Name, Hauseingänge), wo vorhanden.
// Die Fassade wird als eigenes Atlasbild je Haus gezeichnet: jede Wand hat ihre Kachel mit
// regelmäßigem Fensterraster, Tür im Erdgeschoss und ruhigem Giebel (siehe facade-layout.js).
import { mulberry32 } from './world-util.js';
import { RAW } from './city-data.js';
import { OSM_DETAILS } from './city-osm.js';
import { HOUSE_COLORS } from './house-colors.js';
import { houseLook, applyHouseLook } from './house-looks.js';
import { buildLayout, hash2, f01, STYLE } from './facade-layout.js';

// Echte Ladennamen aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL) – nur Essen/Läden/Hotels.
let _shopPois = null;
function shopPois() {
  if (_shopPois) return _shopPois;
  _shopPois = [];
  for (const row of (RAW.pois || [])) {
    const r = String(row).split('~');
    if (r.length < 4) continue;
    const k = r[2];
    if (k !== 'e' && k !== 'l' && k !== 'h') continue;
    const name = r.slice(3).join('~').trim();
    if (!name) continue;
    _shopPois.push({ x: +r[0], z: +r[1], k, n: name });
  }
  return _shopPois;
}
export function cellHash(seed, floor, col, salt) { return f01(seed, floor * 4 + col + 1, salt); }

const WARM = ['#ffd9a2', '#ffe6bd', '#ffcf8a', '#fff0d0', '#ffd294'];
const FRAME_COLORS = {
  h: ['#f1eee8', '#e9e4d9', '#dcd6c8', '#f5f3ee', '#cfc8b8', '#e4dfd3'],
  m: ['#f2f1ee', '#e6e5e1', '#d5d5d2', '#c9c9c6', '#b98d5a', '#8b8f93', '#eceae4'],
  c: ['#282c31', '#3f464e', '#585f66', '#8b9197', '#e8eaec'],
  k: ['#d7cebb', '#c6bba5', '#e1d9c9', '#bdb19a'],
  s: ['#585c60', '#74787b', '#3e4246'],
};
const SHUTTER = ['#3d5640', '#5f4933', '#76332d', '#46545d', '#7c6e52', '#2e453c', '#5a4a32'];
const DOORS = ['#4a3222', '#5a3c26', '#3d2a1d', '#33424a', '#5e2b26', '#2f3f33', '#6b4a2c'];
const FASCIA = ['#5b2a26', '#2f4636', '#2b3a55', '#6b5132', '#4c3a2d', '#3a3a3c'];
const ROLLER = ['#8b9095', '#6f757b', '#a3a7ab', '#4e5a63', '#7d6f5e'];
const AWNING_COLS = [0xd94f3d, 0x2f7de0, 0x2f8f6a, 0xe0a23a, 0x8a4fb5, 0xc23b52, 0x2a8f9a];

// Putzfarben nach echten Fotos aus Neumarkt (Schützenstraße/Bahnhofsviertel und Altstadt):
// gedeckte Töne – Creme, Ocker, Sand, Altrosa, Hellblau-Grau, Taupe, Weiß. Kein Bonbon-Pastell.
const PAINT = {
  h: ['#efe7d6', '#ecd9b0', '#e8c98c', '#e3bd7e', '#f2ead9', '#e6cfa6', '#d9b98a', '#f0dcc0', '#e8b6a6', '#d8c3a8', '#cfc9b4', '#c9d2cf', '#e3d3b8', '#eadfc8', '#d6b281', '#e0a98c'],
  m: ['#b9b0ac', '#cfc7c0', '#d9d3c9', '#c7c9cc', '#bfcbd6', '#d9c9c6', '#e3b9bc', '#e9dcc8', '#d8c49c', '#c9b28e', '#d6d2c8', '#e6e2da', '#c2b8ae', '#cdbfa8', '#dcd0c0', '#b7bfc4'],
  c: ['#d2cfc9', '#c6c9cc', '#c2bbaf', '#d9d5cd', '#b4aea3', '#cdc3b0', '#c4c4c0', '#c9bea8', '#aeb2b4', '#b09a80'],
  k: ['#d8ccb4', '#cfc2a6', '#e0d6c0', '#c9bca2'],
  s: ['#b8b2a6', '#a8a298', '#c4beb0', '#9a948a'],
};
function hexToRgb(hex) { return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]; }
function rgbToHex(r, g, b) { return (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255); }
// Farbe etwas kräftiger und heller machen (DOP20-Dachfarben sind oft grau/braun).
function vivid(hex, sat = 1.35, light = 0.06) {
  let [r, g, b] = hexToRgb(hex); r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l0 = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d > 1e-6) {
    s = l0 > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (mx === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  s = clamp(s * sat + 0.06, 0, 0.82);
  const l = clamp(Math.max(l0 + light, 0.2), 0.14, 0.7);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const hue = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return rgbToHex(hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255);
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function hexRgb(hex) { return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]; }
function css(rgb, a = 1) {
  const f = (v) => clamp(Math.round(v), 0, 255);
  return a >= 1 ? `rgb(${f(rgb[0])},${f(rgb[1])},${f(rgb[2])})` : `rgba(${f(rgb[0])},${f(rgb[1])},${f(rgb[2])},${a})`;
}
function shadeHex(hex, k) { return rgbToHex(((hex >> 16) & 255) * k, ((hex >> 8) & 255) * k, (hex & 255) * k); }

// ── OSM-Angaben zum Haus (Index = Haus-ID) ───────────────────────────
function getOsmDetail(id) {
  const row = id != null ? OSM_DETAILS[id] : null;
  if (!row) return null;
  const d = { ent: [] };
  for (const part of row.split('|')) {
    const tag = part[0], val = part.slice(1);
    if (tag === 'L') d.levels = parseFloat(val) || 0;
    else if (tag === 'S') d.roofShape = val;
    else if (tag === 'B') d.bcol = parseInt(val, 16);
    else if (tag === 'R') d.rcol = parseInt(val, 16);
    else if (tag === 'N') d.name = val;
    else if (tag === 'A') d.addr = val;
    else if (tag === 'E') for (const e of val.split(';')) { const q = e.split(',').map(Number); if (q.length >= 2 && isFinite(q[0]) && isFinite(q[1])) d.ent.push([q[0], q[1], q[2] || 0]); }
  }
  return d;
}

// ── Haus vorbereiten: Maße, Schwerpunkt, Aussehen, Fassaden-Layout ────
export function ensureBuilding(b) {
  if (b._look) return b;
  let sx = 0, sz = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const [x, z] of b.p) { sx += x; sz += z; if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
  b.cx = sx / b.p.length; b.cz = sz / b.p.length;
  b.minX = minX; b.maxX = maxX; b.minZ = minZ; b.maxZ = maxZ;
  let area = 0;
  for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) area += (b.p[j][0] + b.p[i][0]) * (b.p[j][1] - b.p[i][1]);
  b.area = Math.abs(area / 2);
  let maxY = 0, minY = 1e9, wallTop = 0;
  for (const w of b.walls) for (const p of w) { if (p[1] > wallTop) wallTop = p[1]; if (p[1] < minY) minY = p[1]; }
  for (const r of b.roofs) for (const p of r) { if (p[1] > maxY) maxY = p[1]; if (p[1] < minY) minY = p[1]; }
  b.wallTop = wallTop; b.maxY = Math.max(maxY, wallTop); b.minY = minY === 1e9 ? 0 : minY;
  const addr = b.a != null ? b.a : (b.n || '');
  const hs = hashStr(`${addr}|${b.n || ''}|${b.st}`);
  let seed = ((Math.round(b.cx * 7) * 73856093) ^ (Math.round(b.cz * 5) * 19349663) ^ hs) >>> 0;
  seed ^= seed >>> 16; seed = Math.imul(seed, 0x7feb352d); seed ^= seed >>> 15; seed = Math.imul(seed, 0x846ca68b); seed ^= seed >>> 16;
  b.seed = seed >>> 0;
  b.osm = b.id != null ? getOsmDetail(b.id) : null;
  const pal = PAINT[b.st] || PAINT.h;
  const prnd = mulberry32((b.seed ^ 0x51ed270b) >>> 0);
  // Fassadenfarbe je Hausart aus der gedeckten Putzpalette (siehe PAINT); echte OSM-Farben und gemeldete Farben unten schlagen durch.
  b.paintCol = parseInt(pal[Math.floor(prnd() * pal.length) % pal.length].slice(1), 16);
  if (b.osm && b.osm.bcol != null) b.paintCol = b.osm.bcol;
  // Vom Bewohner gemeldete echte Hausfarbe (siehe house-colors.js)
  if (HOUSE_COLORS[addr] != null) b.paintCol = HOUSE_COLORS[addr];
  // Dachfarbe: aus dem Luftbild DOP20 (schon einmal abgestimmt). Nur ganz leicht nachziehen, nicht künstlich aufsättigen.
  b.paintRoof = vivid(b.osm && b.osm.rcol != null ? b.osm.rcol : b.rcol, 1.05, 0.0);
  // Echte Schützenstraße (Fotos, siehe house-looks.js): Wand- und Dachfarbe schlagen alles andere.
  const spec = houseLook(addr);
  if (spec) {
    if (spec.wall != null) b.paintCol = spec.wall;
    if (spec.roof != null) b.paintRoof = spec.roof;
  }
  // Nächster Laden / Restaurant / Hotel (OSM-POI) am oder im Haus → echtes Namensschild
  b.shopInfo = null;
  if (b.st !== 'k' && b.st !== 's') {
    let best = null, bd = 36; // max. 6 m Abstand zur Grundriss-Box
    for (const p of shopPois()) {
      const dx = p.x < minX ? minX - p.x : p.x > maxX ? p.x - maxX : 0;
      const dz = p.z < minZ ? minZ - p.z : p.z > maxZ ? p.z - maxZ : 0;
      const d2 = dx * dx + dz * dz;
      if (d2 < bd) { bd = d2; best = p; }
    }
    if (best) b.shopInfo = { n: best.n, k: best.k, x: best.x, z: best.z };
  }
  b._look = makeLook(b, b.seed);
  if (spec) applyHouseLook(b._look, spec);
  b._layout = buildLayout(b, b._look);
  b._look.storey = b._layout.storey;
  b._look.floors = b._layout.floors;
  b._look.bay = b._layout.detail[0] && b._layout.detail[0].grid ? b._layout.detail[0].grid.bayW : b._look.bay;
  return b;
}

function roofIsPitched(b) {
  for (const r of b.roofs) {
    if (r.length < 3) continue;
    const [x0, y0, z0] = r[0];
    let nx = 0, ny = 0, nz = 0;
    for (let i = 1; i + 1 < r.length; i++) {
      const ux = r[i][0] - x0, uy = r[i][1] - y0, uz = r[i][2] - z0;
      const vx = r[i + 1][0] - x0, vy = r[i + 1][1] - y0, vz = r[i + 1][2] - z0;
      nx += uy * vz - uz * vy; ny += uz * vx - ux * vz; nz += ux * vy - uy * vx;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    if (Math.abs(ny / l) < 0.93) return true;
  }
  return false;
}

function makeLook(b, seed) {
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const st = b.st || 'h';
  const P = STYLE[st] || STYLE.h;
  const bay = P.bayT * (0.94 + rng() * 0.12);
  const storey = P.guess * (0.96 + rng() * 0.08);

  // Hauptfassade = längste Grundrisskante; von dort aus leicht schräg fotografieren (nur für alte Fotos)
  let best = -1, nx = 0, nz = 1, mx = 0, mz = 0;
  for (let i = 0; i < b.p.length; i++) {
    const a = b.p[i], c = b.p[(i + 1) % b.p.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz;
    if (l2 > best) { best = l2; const l = Math.sqrt(l2) || 1; nx = dz / l; nz = -dx / l; mx = (a[0] + c[0]) / 2; mz = (a[1] + c[1]) / 2; }
  }
  if (nx * (mx - b.cx) + nz * (mz - b.cz) < 0) { nx = -nx; nz = -nz; }
  const photoAz = Math.atan2(nx, nz) + (rng() * 2 - 1) * 0.4;
  const photoEl = 17 + rng() * 4;

  const shopInfo = b.shopInfo || null;
  const rShop = rng();
  const shop = shopInfo ? (st !== 'k' && st !== 's') : ((st === 'h' && b.area > 50 && rShop < 0.5) || (st === 'm' && rShop < 0.4) || st === 'c');
  const pitched = roofIsPitched(b);
  const look = {
    st, seed, bay, storey,
    frameCol: pick(rng, FRAME_COLORS[st] || FRAME_COLORS.h),
    shutters: st === 'h' && rng() < 0.3,
    shutterCol: pick(rng, SHUTTER),
    // Rolladen: bei Wohnhäusern (m) Standard, bei Altstadthäusern (h) manchmal – Kasten über dem Fenster, oft halb heruntergelassen
    rollerWin: st === 'm' ? rng() < 0.8 : st === 'h' ? rng() < 0.3 : false,
    rollerDrop: 0.25 + rng() * 0.45,
    rollerTone: pick(rng, ['#e9e8e3', '#dbdad5', '#f1f0ec', '#cfcfca', '#e3e0d8']),
    shop, shopName: shopInfo && shop ? shopInfo.n : null, shopCat: shopInfo && shop ? shopInfo.k : null,
    awning: shop ? (shopInfo ? true : rng() < 0.78) : false,
    awnCol: AWNING_COLS[Math.floor(rng() * AWNING_COLS.length) % AWNING_COLS.length],
    awnStripe: rng() < 0.35,
    fasciaCol: pick(rng, FASCIA),
    doorCol2: pick(rng, DOORS),
    roller: (st === 's' && rng() < 0.7) || (st === 'c' && rng() < (shopInfo ? 0.15 : 0.45)),
    rollerCol: pick(rng, ROLLER),
    panels: st === 'm' && rng() < 0.35,
    juliet: st === 'm' && rng() < 0.35,
    flowers: st === 'h' && rng() < 0.35,
    litRate: P.lit,
    photoAz, photoEl,
    balcony: 0, balcFloors: 1,
    balcSlabCol: st === 'm' ? pick(rng, [0xc9c5bc, 0xbab5ab, 0xd2cec6]) : pick(rng, [0xb7b1a4, 0xa39a8b, 0xc4beb2]),
    balcRailCol: st === 'm' ? pick(rng, [0x3e444b, 0x6e7f8c, 0x2f3439]) : pick(rng, [0x4a3a2a, 0x34383d, 0x5a4632]),
    corniceCol: st === 'h' ? shadeHex(b.paintCol, 0.86) : st === 'k' ? 0xcfc5b0 : 0xb9b5ad,
    gutterCol: pick(rng, [0x4d5156, 0x5a5f64, 0x8a6a4a]),
    ridgeCol: shadeHex(b.paintRoof, 0.74),
    bargeCol: st === 'h' ? 0x5a4636 : st === 'k' ? 0x8a7a62 : 0x4a4642,
    chimney: false, chimH: 1.5, chimW: 0.55, chimCol: 0x8a4b38, chimCapCol: 0x4a4d52,
  };
  // Balkon: nur bei modernen Häusern und manchen Altstadthäusern (wird im Layout an ein Fenster gesetzt)
  if ((st === 'm' && b.area > 45 && rng() < 0.4) || (st === 'h' && b.area > 40 && rng() < 0.28)) {
    look.balcony = 1;
    look.balcFloors = rng() < 0.4 ? 2 : 1;
  }
  // Schornstein auf geneigten Dächern
  if (pitched && st !== 'k' && st !== 's' && rng() < 0.72) {
    look.chimney = true;
    look.chimH = 1.1 + rng() * 0.8;
    look.chimW = 0.45 + rng() * 0.25;
    look.chimCol = pick(rng, [0x8a4b38, 0x9b5a42, 0x7d4433, 0xb0a698, 0x565b60]);
    look.chimCapCol = pick(rng, [0x3f4247, 0x4d4a45, 0x5a3a30]);
  }
  return look;
}

// ── Fotografie-Rahmen für das ferne Foto (orthografische Kamera) ─────
export function photoFrame(b, ppm) {
  ensureBuilding(b);
  const look = b._look;
  const el = (look.photoEl * Math.PI) / 180, az = look.photoAz;
  const Dx = Math.sin(az), Dz = Math.cos(az);
  const ce = Math.cos(el), se = Math.sin(el);
  const F = [-Dx * ce, -se, -Dz * ce];
  const R = [Dz, 0, -Dx];
  const U = [-Dx * se, ce, -Dz * se];
  const cx = b.cx, cz = b.cz;
  let minU = 1e9, maxU = -1e9, minV = 1e9, maxV = -1e9;
  const scan = (x, y, z) => {
    const dx = x - cx, dz = z - cz;
    const u = dx * R[0] + dz * R[2];
    const v = dx * U[0] + y * U[1] + dz * U[2];
    if (u < minU) minU = u; if (u > maxU) maxU = u;
    if (v < minV) minV = v; if (v > maxV) maxV = v;
  };
  for (const w of b.walls) for (const p of w) scan(p[0], p[1], p[2]);
  for (const r of b.roofs) for (const p of r) scan(p[0], p[1], p[2]);
  for (const p of b.p) scan(p[0], 0, p[1]);
  const margin = 0.45;
  const wpx = Math.max(8, Math.ceil((maxU - minU + margin * 2) * ppm));
  const hpx = Math.max(8, Math.ceil((maxV - minV + margin * 2) * ppm));
  const left = minU - margin, bottom = minV - margin;
  const right = left + wpx / ppm, top = bottom + hpx / ppm;
  const uc = (left + right) / 2;
  const dist = 320;
  return {
    wpx, hpx, left, right, bottom, top, uc, R, U, F, az, el,
    camX: cx - F[0] * dist, camY: -F[1] * dist, camZ: cz - F[2] * dist,
    tx: cx, tz: cz,
    ox: R[0] * uc, oz: R[2] * uc,
    widthM: wpx / ppm, heightM: hpx / ppm,
  };
}

// ══════════════════════════════════════════════════════════════════════
// Fassaden-Atlas zeichnen (jede Wand = eigene Kachel im 512er-Raster)
// ══════════════════════════════════════════════════════════════════════
function docCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function wrect(wg, k, it) {
  return [wg.ax + (it.s - it.w / 2) * k, wg.ay + (wg.H - (it.y1 - wg.base)) * k, it.w * k, (it.y1 - it.y0) * k];
}
function glassFill(g, x, y, w, h, cool) {
  const gr = g.createLinearGradient(x, y, x + w * 0.7, y + h);
  if (cool) { gr.addColorStop(0, '#3a5472'); gr.addColorStop(0.55, '#1f3247'); gr.addColorStop(1, '#101c2a'); }
  else { gr.addColorStop(0, '#3a4a5e'); gr.addColorStop(0.55, '#1e2a38'); gr.addColorStop(1, '#0f1722'); }
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = 'rgba(204,226,246,0.20)';
  g.beginPath(); g.moveTo(x + w * 0.02, y + h); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.78, y); g.lineTo(x + w * 0.28, y + h); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.09)';
  g.beginPath(); g.moveTo(x + w * 0.64, y + h); g.lineTo(x + w * 0.96, y); g.lineTo(x + w * 1.08, y); g.lineTo(x + w * 0.78, y + h); g.closePath(); g.fill();
  // Sturzschatten oben
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, w, Math.max(1, h * 0.07));
  g.restore();
}
function litFill(P, x, y, w, h, warm, curtain) {
  const ge = P.ge;
  ge.fillStyle = warm || WARM[0]; ge.fillRect(x, y, w, h);
  const gr = ge.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, 'rgba(0,0,0,0.30)'); gr.addColorStop(0.28, 'rgba(0,0,0,0)');
  gr.addColorStop(0.76, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.32)');
  ge.fillStyle = gr; ge.fillRect(x, y, w, h);
  if (curtain) {
    ge.fillStyle = 'rgba(0,0,0,0.42)'; ge.fillRect(x, y, w * 0.17, h); ge.fillRect(x + w * 0.83, y, w * 0.17, h);
    ge.fillStyle = 'rgba(0,0,0,0.24)'; ge.fillRect(x, y + h * 0.7, w, h * 0.3);
  }
}
function archPath(g, x, y, w, h) {
  const r = w / 2;
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + r * 1.02);
  g.quadraticCurveTo(x, y, x + w / 2, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r * 1.02);
  g.lineTo(x + w, y + h);
  g.closePath();
}

// Stilgerechter Wandgrund (Putz, Platten, Stein, Blech) + Sockel
function drawWallBase(P, wg) {
  const { g, k, lookBase, seed, st, rng } = P;
  const x0 = wg.ax, y0 = wg.ay, w = wg.aw, h = wg.ah;
  const Y = (y) => wg.ay + (wg.H - (y - wg.base)) * k;
  g.fillStyle = css(lookBase); g.fillRect(x0, y0, w, h);
  // feine Putzflecken
  const nb = Math.min(70, Math.max(10, Math.round((w * h) / 650)));
  for (let i = 0; i < nb; i++) {
    const bx = x0 + rng() * w, by = y0 + rng() * h, bw = (0.05 + rng() * 0.12) * w, bh = (0.03 + rng() * 0.07) * h;
    g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.035)';
    g.beginPath(); g.ellipse(bx, by, bw, bh, 0, 0, 6.283); g.fill();
  }
  const G = wg.grid;
  const lk = P.lk;
  // Klinkerfassade über die ganze Wand (z. B. Schützenstraße 19)
  if (lk && lk.wallKlinker && st !== 'k') {
    const ch = Math.max(2.2, k * 0.075), cw = Math.max(5, k * 0.235);
    g.fillStyle = 'rgba(0,0,0,0.20)';
    for (let yy = y0 + ch; yy < y0 + h - 0.5; yy += ch) g.fillRect(x0, yy, w, Math.max(0.7, k * 0.018));
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let yy = y0, row = 0; yy < y0 + h - 0.5; yy += ch, row++) {
      for (let xx = x0 + ((row % 2) ? cw * 0.5 : 0); xx < x0 + w; xx += cw) g.fillRect(xx, yy, Math.max(0.7, k * 0.018), ch);
    }
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let yy = y0 + ch; yy < y0 + h - 0.5; yy += ch) g.fillRect(x0, yy + Math.max(0.7, k * 0.018), w, Math.max(0.5, k * 0.01));
  }
  if (st === 'h') {
    for (let i = 0; i < Math.min(14, Math.max(3, Math.round(w / 22))); i++) {
      g.fillStyle = 'rgba(60,45,30,0.035)';
      g.fillRect(x0 + rng() * w, y0, Math.max(1, k * (0.06 + rng() * 0.1)), h);
    }
  } else if (st === 'c') {
    // Betonplatten-Fugen
    g.fillStyle = 'rgba(0,0,0,0.16)';
    for (let xx = x0 + k * 1.8; xx < x0 + w - 2; xx += k * 1.8) g.fillRect(xx, y0, Math.max(1, k * 0.035), h);
  } else if (st === 's') {
    g.fillStyle = 'rgba(0,0,0,0.10)';
    const step = Math.max(2, k * 0.28);
    for (let xx = x0; xx < x0 + w; xx += step) g.fillRect(xx, y0, Math.max(1, step * 0.32), h);
  } else if (st === 'k') {
    // Steinquadern
    const ch = Math.max(3, k * 0.55), cw = Math.max(6, k * 1.15);
    g.fillStyle = 'rgba(70,60,45,0.16)';
    for (let yy = y0 + ch, row = 0; yy < y0 + h - 1; yy += ch, row++) g.fillRect(x0, yy, w, Math.max(0.8, k * 0.03));
    g.fillStyle = 'rgba(70,60,45,0.10)';
    for (let yy = y0, row = 0; yy < y0 + h - 1; yy += ch, row++) {
      for (let xx = x0 + ((row % 2) ? cw * 0.5 : 0); xx < x0 + w; xx += cw) g.fillRect(xx, yy, Math.max(0.8, k * 0.03), ch);
    }
  }
  // Geschossfugen (dezent) + Sockel
  if (G) {
    const fH = G.fH;
    for (let f = 1; f < G.nF; f++) {
      const yy = Y(wg.base + f * fH);
      g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x0, yy - 0.5, w, Math.max(1, k * 0.025));
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x0, yy + Math.max(0.6, k * 0.025), w, Math.max(0.8, k * 0.02));
    }
  }
  // Fries-/Stockwerkband (z. B. grau-blaue Bänder bei Schützenstraße 20)
  if (lk && lk.bandCol != null && G) {
    const bhh = Math.max(0.18, Math.min(0.32, G.fH * 0.1));
    for (let f = 1; f < G.nF; f++) {
      const yy = Y(wg.base + f * G.fH);
      g.fillStyle = css(hexRgb(lk.bandCol));
      g.fillRect(x0, yy - bhh * k * 0.5, w, bhh * k);
      g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x0, yy + bhh * k * 0.5, w, Math.max(1, k * 0.03));
      g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(x0, yy - bhh * k * 0.5, w, Math.max(1, k * 0.03));
    }
  }
  if (wg.base <= 0.45) {
    const bh = lk && lk.baseCol != null ? Math.max(0.25, Math.min(1.4, lk.baseH || 0.42)) : 0.42;
    const py = Y(wg.base + bh);
    if (lk && lk.baseCol != null) {
      const style = lk.baseStyle || 'plaster';
      g.fillStyle = css(hexRgb(lk.baseCol)); g.fillRect(x0, py, w, y0 + h - py);
      if (style === 'klinker') {
        const jh = Math.max(1.9, k * 0.075), jw = Math.max(4.5, k * 0.235);
        g.fillStyle = 'rgba(255,255,255,0.24)';
        for (let yy = py + jh; yy < y0 + h - 0.5; yy += jh) g.fillRect(x0, yy, w, Math.max(0.7, k * 0.02));
        g.fillStyle = 'rgba(255,255,255,0.16)';
        for (let yy = py, row = 0; yy < y0 + h - 0.5; yy += jh, row++) {
          for (let xx = x0 + ((row % 2) ? jw * 0.5 : 0); xx < x0 + w; xx += jw) g.fillRect(xx, yy, Math.max(0.7, k * 0.02), jh);
        }
        g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x0, y0 + h - Math.max(1.5, k * 0.05), w, Math.max(1.5, k * 0.05));
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0, py, w, Math.max(1, k * 0.035));
      } else if (style === 'tiles') {
        // weiß geflieste Sockelzone (z. B. Schützenstraße 9, rund 1,2 m hoch)
        const jh = Math.max(2.4, k * 0.16), jw = Math.max(2.4, k * 0.16);
        g.fillStyle = 'rgba(120,116,108,0.32)';
        for (let yy = py + jh; yy < y0 + h - 0.5; yy += jh) g.fillRect(x0, yy, w, Math.max(0.6, k * 0.02));
        for (let xx = x0 + jw * 0.5; xx < x0 + w - 0.5; xx += jw) g.fillRect(xx, py, Math.max(0.6, k * 0.02), y0 + h - py);
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x0, py, w, Math.max(1, k * 0.035));
        g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x0, py, w, Math.max(1, k * 0.02));
      } else if (style === 'stone') {
        const jh = Math.max(3, k * 0.42), jw = Math.max(6, k * 0.9);
        g.fillStyle = 'rgba(70,62,52,0.26)';
        for (let yy = py + jh; yy < y0 + h - 0.5; yy += jh) g.fillRect(x0, yy, w, Math.max(0.8, k * 0.03));
        for (let yy = py, row = 0; yy < y0 + h - 0.5; yy += jh, row++) {
          for (let xx = x0 + ((row % 2) ? jw * 0.5 : 0); xx < x0 + w; xx += jw) g.fillRect(xx, yy, Math.max(0.8, k * 0.03), jh);
        }
        g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x0, py, w, Math.max(1, k * 0.04));
      } else {
        const gd2 = g.createLinearGradient(0, py, 0, y0 + h);
        gd2.addColorStop(0, 'rgba(255,255,255,0.10)'); gd2.addColorStop(0.2, 'rgba(255,255,255,0)'); gd2.addColorStop(1, 'rgba(0,0,0,0.22)');
        g.fillStyle = gd2; g.fillRect(x0, py, w, y0 + h - py);
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0, py, w, Math.max(1, k * 0.035));
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0, py, w, Math.max(0.8, k * 0.02));
      }
    } else {
      const gd = g.createLinearGradient(0, py, 0, y0 + h);
      gd.addColorStop(0, 'rgba(52,46,40,0.42)'); gd.addColorStop(1, 'rgba(34,30,26,0.55)');
      g.fillStyle = gd; g.fillRect(x0, py, w, y0 + h - py);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x0, py, w, Math.max(1, k * 0.04));
    }
  }
  // Traufschatten bei gerader Wand (kein Giebel)
  if (!wg.isGable) {
    const ey = Y(wg.eave);
    const gs = g.createLinearGradient(0, ey, 0, ey + Math.max(4, k * 0.4));
    gs.addColorStop(0, 'rgba(15,12,10,0.28)'); gs.addColorStop(1, 'rgba(15,12,10,0)');
    g.fillStyle = gs; g.fillRect(x0, ey, w, Math.max(4, k * 0.4));
  }
}

function drawRectWin(P, wg, it) {
  const { g, ge, k, lk, st } = P;
  const [x, y, w, h] = wrect(wg, k, it);
  if (w < 1.6 || h < 1.6) return;
  const lw = Math.max(0.8, Math.min(1.8, k * 0.04));
  const fw = Math.max(1.0, Math.min(st === 'm' ? 2.8 : 3.4, k * (st === 'm' ? 0.048 : 0.062)));
  const frame = lk.frameCol;
  // Schattenfuge + Rahmen
  g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x - fw - lw, y - fw - lw, w + 2 * fw + 2 * lw, h + 2 * fw + 2 * lw);
  g.fillStyle = frame; g.fillRect(x - fw, y - fw, w + 2 * fw, h + 2 * fw);
  g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(x - fw, y - fw, w + 2 * fw, Math.max(1, lw * 0.8));
  g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x - fw, y + h, w + 2 * fw, Math.max(1, lw));
  glassFill(g, x, y, w, h, st === 'm');
  const hsh = it.seed || 0;
  // Rollo halb heruntergelassen / Gardine (nur Farbkarte)
  if (st === 'h' || st === 's') {
    if ((hsh % 9) === 0) { g.fillStyle = 'rgba(236,228,212,0.8)'; g.fillRect(x, y, w, h * (0.30 + ((hsh >>> 3) % 35) * 0.01)); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y + h * 0.29, w, Math.max(1, lw)); }
    else if ((hsh % 11) === 2) { g.fillStyle = 'rgba(224,216,198,0.55)'; g.fillRect(x, y, w * 0.18, h); g.fillRect(x + w * 0.82, y, w * 0.18, h); }
  }
  if (it.lit) litFill(P, x, y, w, h, WARM[(hsh >>> 4) % WARM.length], (hsh % 5) === 0);
  // Sprossen (Farbe + Nachtkarte schwarz)
  const bar = (bx, by, bw, bh) => {
    g.fillStyle = frame; g.fillRect(bx, by, bw, bh);
    if (it.lit) { ge.fillStyle = '#000'; ge.fillRect(bx, by, bw, bh); }
  };
  const bw = Math.max(1, k * 0.045);
  if (it.balconyDoor) { bar(x + w / 2 - bw / 2, y, bw, h); if (h > 20) bar(x, y + h * 0.30, w, bw); }
  else if ((st === 'h' && !lk.rollerWin) || it.gable) { bar(x + w / 2 - bw / 2, y, bw, h); if (w > 9) bar(x, y + h * 0.38, w, bw); }
  else if (st === 'm') { if ((hsh % 3) === 0) bar(x, y + h * 0.26, w, bw); } // meist einteilige Fenster, nur Lüftungsflügel oben
  else if (st === 'c') { bar(x + w * 0.25 - bw / 2, y, bw, h); bar(x + w / 2 - bw / 2, y, bw, h); bar(x + w * 0.75 - bw / 2, y, bw, h); }
  else if (w > 7) bar(x + w / 2 - bw / 2, y, bw, h);
  // Fensterbank
  const sillH = Math.max(1.2, Math.min(3.6, k * 0.085));
  g.fillStyle = st === 'h' ? '#ddd6c8' : st === 'c' ? '#8f959a' : st === 'k' ? '#cfc6b4' : '#c8cbce';
  g.fillRect(x - fw * 1.7, y + h + fw, w + fw * 3.4, sillH);
  g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x - fw * 1.7, y + h + fw + sillH, w + fw * 3.4, Math.max(1, lw * 0.8));
  // Rolladen (in Neumarkter Wohnstraßen üblich): Kasten über dem Fenster, bei manchen Fenstern halb heruntergelassen
  if (lk.rollerWin) {
    const boxH = Math.max(1.8, k * 0.17);
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - fw - lw, y - fw - boxH - lw, w + 2 * fw + 2 * lw, boxH + lw);
    g.fillStyle = lk.rollerTone; g.fillRect(x - fw, y - fw - boxH * 0.86, w + 2 * fw, boxH * 0.86);
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x - fw, y - fw - boxH * 0.14, w + 2 * fw, Math.max(1, boxH * 0.14));
    const q = (hsh >>> 2) % 5;
    const drop = (q === 0 ? 0 : q === 1 ? 0.2 : q === 2 ? 0.52 : q === 3 ? 0.36 : 0.86) * (0.55 + lk.rollerDrop * 0.8);
    if (drop > 0.05) {
      const dh = Math.min(0.92, drop) * h;
      if (lk.rollerStripe && lk.rollerStripe.length >= 2) {
        // gestreifter Rollladen (Schützenstraße 12: grün-weiß)
        const nS = Math.max(4, Math.round(w / Math.max(2.4, k * 0.13)));
        for (let q = 0; q < nS; q++) { g.fillStyle = lk.rollerStripe[q % 2]; g.fillRect(x + (w * q) / nS, y, w / nS + 0.6, dh); }
      } else {
        g.fillStyle = lk.rollerTone; g.fillRect(x, y, w, dh);
      }
      const sl = Math.max(1.4, k * 0.055);
      for (let yy = y + sl; yy < y + dh; yy += sl) {
        g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x, yy, w, Math.max(0.8, sl * 0.3));
        g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(x, yy - Math.max(0.8, sl * 0.3), w, Math.max(0.6, sl * 0.2));
      }
      g.fillStyle = 'rgba(0,0,0,0.34)'; g.fillRect(x, y + dh - Math.max(1.2, sl * 0.5), w, Math.max(1.2, sl * 0.5));
      if (it.lit) { ge.fillStyle = '#000'; ge.fillRect(x, y, w, dh); }
    }
  }
  // Fensterläden
  if (it.shutters) {
    const sw = Math.min(w * 0.42, k * 0.64);
    for (const sx of [x - fw - sw - lw, x + w + fw + lw]) {
      g.fillStyle = lk.shutterCol; g.fillRect(sx, y - fw, sw, h + 2 * fw);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(sx, y - fw, sw, Math.max(1, lw));
      g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(sx, y + h + fw - Math.max(1, lw), sw, Math.max(1, lw));
      g.fillStyle = 'rgba(0,0,0,0.22)';
      for (let q = 1; q < 7; q++) g.fillRect(sx + lw, y - fw + ((h + 2 * fw) * q) / 7, sw - 2 * lw, Math.max(1, lw * 0.8));
      g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(sx, y - fw, Math.max(1, lw), h + 2 * fw);
    }
  }
  // Blumenkasten
  if (it.flowers) {
    const fy = y + h + fw + sillH + 1;
    const bh = Math.max(2.2, k * 0.2), bwid = w + fw * 2;
    g.fillStyle = '#5d3f28'; g.fillRect(x - fw, fy, bwid, bh);
    g.fillStyle = '#40682f'; g.fillRect(x - fw + 1, fy, bwid - 2, Math.max(1.5, bh * 0.45));
    const cols = ['#e04a4a', '#f2a03c', '#f2d24a', '#e87ab0', '#f5f1e6', '#d93b6a'];
    const nF = Math.max(3, Math.min(9, Math.round(w / 5)));
    for (let q = 0; q < nF; q++) {
      g.fillStyle = cols[(q * 7 + ((it.seed || 0) % 5)) % cols.length];
      g.beginPath(); g.arc(x - fw + ((q + 0.5) / nF) * bwid, fy + bh * 0.15, Math.max(0.9, Math.min(2.6, k * 0.1)), 0, 6.283); g.fill();
    }
  }
  // Juliet-Geländer
  if (it.juliet) {
    const ry0 = y + h * 0.42, ry1 = y + h + fw;
    g.fillStyle = '#2c3136';
    g.fillRect(x - fw * 1.4, ry0, w + fw * 2.8, Math.max(1.2, lw * 1.4));
    const nR = Math.max(4, Math.min(16, Math.round(w / Math.max(3, k * 0.12))));
    for (let q = 0; q <= nR; q++) g.fillRect(x + (w * q) / nR - lw * 0.5, ry0, Math.max(1, lw * 0.8), ry1 - ry0);
  }
}

function drawArchWin(P, wg, it) {
  const { g, ge, k, lk } = P;
  const [x, y, w, h] = wrect(wg, k, it);
  if (w < 2 || h < 3) return;
  const fw = Math.max(1.2, Math.min(4.4, k * 0.14));
  const lw = Math.max(0.8, Math.min(1.8, k * 0.04));
  const stone = lk.frameCol;
  // Steinrahmen (spitzbogig)
  g.fillStyle = 'rgba(0,0,0,0.22)';
  archPath(g, x - fw - lw, y - fw - lw, w + 2 * fw + 2 * lw, h + fw + 2 * lw); g.fill();
  g.fillStyle = stone;
  archPath(g, x - fw, y - fw, w + 2 * fw, h + fw); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(x - fw, y + h - 1, w + 2 * fw, Math.max(1, lw));
  // Glas
  g.save(); archPath(g, x, y, w, h); g.clip();
  glassFill(g, x, y, w, h, false);
  g.restore();
  const hsh = it.seed || 0;
  if (it.lit) {
    ge.save(); archPath(ge, x, y, w, h); ge.clip(); litFill(P, x, y, w, h, WARM[(hsh >>> 4) % WARM.length], false); ge.restore();
  }
  // gotisches Maßwerk
  const bw = Math.max(1.2, Math.min(3, k * 0.075));
  const bar = (bx, by, bwd, bht, pathFn) => {
    g.fillStyle = stone;
    if (pathFn) { pathFn(g); g.fill(); } else g.fillRect(bx, by, bwd, bht);
    if (it.lit) { ge.fillStyle = '#000'; if (pathFn) { pathFn(ge); ge.fill(); } else ge.fillRect(bx, by, bwd, bht); }
  };
  bar(x + w / 2 - bw / 2, y + w * 0.1, bw, h - w * 0.1);
  if (h > w * 1.5) bar(x, y + h * 0.42, w, bw);
  if (w > 12) {
    // zwei kleine Spitzbögen im Kopf
    const r = w * 0.3;
    for (const sx of [x + w * 0.08, x + w * 0.62]) bar(0, 0, 0, 0, (ctx) => { ctx.beginPath(); ctx.arc(sx + r / 2, y + r * 1.15, r / 2, 0, 6.283); });
  }
  // Sohlbank
  g.fillStyle = '#cfc5b0'; g.fillRect(x - fw * 1.5, y + h, w + fw * 3, Math.max(1.5, k * 0.1));
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - fw * 1.5, y + h + Math.max(1.5, k * 0.1), w + fw * 3, Math.max(1, lw));
}

function drawRoseWin(P, wg, it) {
  const { g, ge, k, lk } = P;
  const [x, y, w, h] = wrect(wg, k, it);
  const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2;
  if (r < 3) return;
  const fw = Math.max(1.4, Math.min(4.5, k * 0.13));
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.arc(cx, cy + lwPx(k), r + fw + 1, 0, 6.283); g.fill();
  g.fillStyle = lk.frameCol; g.beginPath(); g.arc(cx, cy, r + fw, 0, 6.283); g.fill();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  gr.addColorStop(0, '#4c6482'); gr.addColorStop(1, '#1a2534');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
  if (it.lit) { ge.fillStyle = WARM[((it.seed || 0) >>> 4) % WARM.length]; ge.beginPath(); ge.arc(cx, cy, r, 0, 6.283); ge.fill(); }
  const bw = Math.max(1, k * 0.07);
  const spoke = (ang, r0, r1) => {
    const x0 = cx + Math.cos(ang) * r0, y0 = cy + Math.sin(ang) * r0, x1 = cx + Math.cos(ang) * r1, y1 = cy + Math.sin(ang) * r1;
    g.strokeStyle = lk.frameCol; g.lineWidth = bw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    if (it.lit) { ge.strokeStyle = '#000'; ge.lineWidth = bw; ge.beginPath(); ge.moveTo(x0, y0); ge.lineTo(x1, y1); ge.stroke(); }
  };
  for (let i = 0; i < 8; i++) spoke((i / 8) * 6.283, r * 0.28, r);
  g.strokeStyle = lk.frameCol; g.lineWidth = bw; g.beginPath(); g.arc(cx, cy, r * 0.3, 0, 6.283); g.stroke();
  if (it.lit) { ge.strokeStyle = '#000'; ge.lineWidth = bw; ge.beginPath(); ge.arc(cx, cy, r * 0.3, 0, 6.283); ge.stroke(); }
}
function lwPx(k) { return Math.max(0.8, Math.min(1.8, k * 0.04)); }

function drawShopWin(P, wg, it) {
  const { g, ge, k, lk, st } = P;
  const [xx, y, w, h] = wrect(wg, k, it);
  if (w < 2 || h < 2) return;
  const x = xx;
  const lw = Math.max(0.8, Math.min(1.8, k * 0.04));
  const fw = Math.max(1.4, Math.min(4.2, k * 0.085));
  const frame = lk.frameCol;
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - fw - lw, y - fw - lw, w + 2 * fw + 2 * lw, h + fw + 2 * lw);
  g.fillStyle = frame; g.fillRect(x - fw, y - fw, w + 2 * fw, h + fw);
  g.fillStyle = 'rgba(255,255,255,0.26)'; g.fillRect(x - fw, y - fw, w + 2 * fw, Math.max(1, lw));
  glassFill(g, x, y, w, h, true);
  // Auslage: helle Innenbeleuchtung + Warensilhouetten
  const hsh = it.seed || 0;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const gl = g.createLinearGradient(0, y, 0, y + h);
  gl.addColorStop(0, 'rgba(255,236,200,0.30)'); gl.addColorStop(0.6, 'rgba(255,220,170,0.16)'); gl.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = gl; g.fillRect(x, y, w, h);
  const shelfY = y + h * 0.72;
  g.fillStyle = 'rgba(40,30,22,0.35)'; g.fillRect(x, shelfY, w, Math.max(1, lw));
  const colsW = ['#c94a3a', '#e0b04a', '#4a8a6a', '#cfe0ea', '#7a4a8a', '#e8e0d0', '#3a6aa0', '#d97a4a'];
  const nIt = Math.max(3, Math.round(w / 7));
  for (let i = 0; i < nIt; i++) {
    const bw = w / nIt * (0.45 + ((hsh >> (i % 5)) & 3) * 0.1), bh = h * (0.12 + (((hsh >> (i + 2)) % 5)) * 0.035);
    const bx = x + (i + 0.2) * (w / nIt);
    g.fillStyle = colsW[(i + (hsh % 7)) % colsW.length]; g.globalAlpha = 0.55;
    g.fillRect(bx, shelfY - bh, bw, bh); g.globalAlpha = 1;
  }
  g.restore();
  // Schaufenster-Tür (Sockel)
  g.fillStyle = st === 'c' ? '#565c62' : '#4c4844';
  g.fillRect(x, y + h - Math.max(2, k * 0.3), w, Math.max(2, k * 0.3));
  // Nachtkarte: warmes Schaufensterlicht
  ge.save(); ge.beginPath(); ge.rect(x, y, w, h); ge.clip();
  ge.fillStyle = '#ffcf8e'; ge.globalAlpha = 0.78; ge.fillRect(x, y, w, h);
  ge.globalAlpha = 0.45; ge.fillStyle = '#000'; ge.fillRect(x, shelfY, w, h - (shelfY - y));
  ge.globalAlpha = 0.35; ge.fillStyle = '#000';
  for (let i = 0; i < nIt; i++) {
    const bw = w / nIt * (0.45 + ((hsh >> (i % 5)) & 3) * 0.1), bh = h * (0.12 + (((hsh >> (i + 2)) % 5)) * 0.035);
    ge.fillRect(x + (i + 0.2) * (w / nIt), shelfY - bh, bw, bh);
  }
  ge.globalAlpha = 1; ge.restore();
  // Pfosten
  const bw = Math.max(1.2, Math.min(3.2, k * 0.075));
  const nBar = it.mull == null ? 2 : it.mull;
  for (let i = 1; i <= nBar; i++) {
    const bx = x + (w * i) / (nBar + 1) - bw / 2;
    g.fillStyle = frame; g.fillRect(bx, y, bw, h);
    ge.fillStyle = '#000'; ge.fillRect(bx, y, bw, h);
  }
  g.fillStyle = frame; g.fillRect(x, y + h * 0.16, w, bw * 0.8);
  ge.fillStyle = '#000'; ge.fillRect(x, y + h * 0.16, w, bw * 0.8);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x - fw, y + h - 1, w + 2 * fw, Math.max(1, lw));
  // Sockel-/Fensterbank
  g.fillStyle = '#5a564f'; g.fillRect(x - fw * 1.5, y + h + fw * 0.5, w + fw * 3, Math.max(1.5, k * 0.1));
  // Markise als Schattenkante oben (3D-Markise liegt davor)
  if (it.awning) {
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - fw, y - fw - Math.max(2, k * 0.3), w + 2 * fw, Math.max(2, k * 0.14));
  }
}

function drawRollerPx(P, wg, it) {
  const { g, k, lk } = P;
  const [x, y, w, h] = wrect(wg, k, it);
  if (w < 2 || h < 2) return;
  const fw = Math.max(1.4, Math.min(3.6, k * 0.08));
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - fw - 1, y - fw - 1, w + 2 * fw + 2, h + fw + 2);
  g.fillStyle = css(hexRgb(typeof lk.rollerCol === 'number' ? lk.rollerCol : 0x8b9095)); g.fillRect(x, y, w, h);
  g.fillStyle = lk.frameCol; g.fillRect(x - fw, y - fw, fw, h + fw); g.fillRect(x + w, y - fw, fw, h + fw); g.fillRect(x - fw, y - fw, w + 2 * fw, fw);
  const step = Math.max(2, k * 0.12);
  g.fillStyle = 'rgba(0,0,0,0.20)';
  for (let yy = y + step; yy < y + h; yy += step) g.fillRect(x, yy, w, Math.max(1, k * 0.025));
  g.fillStyle = 'rgba(255,255,255,0.12)';
  for (let yy = y + step + Math.max(1, k * 0.025); yy < y + h; yy += step) g.fillRect(x, yy, w, Math.max(0.8, k * 0.02));
  g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x, y + h - Math.max(2, k * 0.12), w, Math.max(2, k * 0.12));
  // Griff
  g.fillStyle = '#d5d8db'; g.fillRect(x + w * 0.44, y + h - Math.max(3, k * 0.17), w * 0.1, Math.max(1.5, k * 0.045));
}

function drawDoorPx(P, wg, it) {
  const { g, ge, k, lk, st } = P;
  const [x, y, w, h] = wrect(wg, k, it);
  if (w < 2 || h < 3) return;
  const lw = Math.max(0.8, Math.min(1.8, k * 0.04));
  const fw = Math.max(1.4, Math.min(4, k * 0.085));
  const kind = it.kind;
  const frame = lk.frameCol;
  const bottom = y + h;
  if (kind === 'archdoor') {
    const stone = frame;
    g.fillStyle = 'rgba(0,0,0,0.24)'; archPath(g, x - fw - lw, y - fw - lw, w + 2 * fw + 2 * lw, h + fw + 2 * lw); g.fill();
    g.fillStyle = stone; archPath(g, x - fw, y - fw, w + 2 * fw, h + fw); g.fill();
    g.save(); archPath(g, x, y, w, h); g.clip();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3a281c'); gr.addColorStop(1, '#221710');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    // Torflügel
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w / 2 - Math.max(1, lw), y, Math.max(2, lw * 2), h);
    for (let i = 1; i < 4; i++) g.fillRect(x, y + (h * i) / 4, w, Math.max(1, lw));
    for (let i = 1; i < 3; i++) g.fillRect(x + (w * i) / 3, y + h * 0.2, Math.max(1, lw * 0.8), h * 0.8);
    if (it.lit) { ge.fillStyle = '#ffcf8a'; ge.globalAlpha = 0.4; ge.fillRect(x, y, w, h * 0.22); ge.globalAlpha = 1; ge.fillStyle = '#000'; ge.fillRect(x, y + h * 0.22, w, h * 0.78); }
    g.restore();
    g.fillStyle = '#c9b27a'; g.beginPath(); g.arc(x + w * 0.32, y + h * 0.55, Math.max(0.8, k * 0.05), 0, 6.283); g.fill();
    g.beginPath(); g.arc(x + w * 0.68, y + h * 0.55, Math.max(0.8, k * 0.05), 0, 6.283); g.fill();
    // Stufe
    g.fillStyle = '#b9b2a4'; g.fillRect(x - fw * 1.6, bottom - Math.max(1, k * 0.07), w + fw * 3.2, Math.max(1.5, k * 0.09));
    return;
  }
  // Rechteckiger Rahmen mit Schattenfuge
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - fw - lw, y - fw - lw, w + 2 * fw + 2 * lw, h + fw + 2 * lw);
  g.fillStyle = frame; g.fillRect(x - fw, y - fw, w + 2 * fw, h + fw);
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x - fw, y - fw, w + 2 * fw, Math.max(1, lw));
  if (kind === 'glassdoor' || kind === 'shopdoor') {
    glassFill(g, x, y, w, h, true);
    if (it.lit) litFill(P, x, y, w, h, '#ffd89c', false);
    const bw = Math.max(1.2, k * 0.06);
    g.fillStyle = frame; g.fillRect(x + w / 2 - bw / 2, y, bw, h);
    if (it.lit) { ge.fillStyle = '#000'; ge.fillRect(x + w / 2 - bw / 2, y, bw, h); }
    g.fillStyle = frame; g.fillRect(x, y + h * 0.16, w, bw);
    if (it.lit) { ge.fillStyle = '#000'; ge.fillRect(x, y + h * 0.16, w, bw); }
    // Griffstange
    g.fillStyle = '#d5d8db'; g.fillRect(x + w * 0.56, y + h * 0.42, Math.max(1.2, k * 0.05), Math.max(4, h * 0.26));
    // Stoßleiste unten
    const kick = Math.max(1.5, k * 0.16);
    g.fillStyle = st === 'c' ? '#4c5258' : '#3c3a38'; g.fillRect(x, y + h - kick, w, kick);
    if (it.lit) { ge.fillStyle = '#000'; ge.fillRect(x, y + h - kick, w, kick); }
  } else {
    // Holztür
    // Türfarbe kann ein CSS-String (Zufallspalette) oder eine Hex-Zahl (echte Foto-Häuser) sein.
    const dcRaw = lk.doorCol2 != null ? lk.doorCol2 : '#4a3222';
    const dc = typeof dcRaw === 'number' ? '#' + (dcRaw & 0xffffff).toString(16).padStart(6, '0') : dcRaw;
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, dc); gr.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = dc; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x + w * 0.07, y + h * 0.06, w * 0.86, h * 0.40); g.fillStyle = dc; g.fillRect(x + w * 0.12, y + h * 0.1, w * 0.76, h * 0.32);
    g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x + w * 0.07, y + h * 0.52, w * 0.86, h * 0.40); g.fillStyle = dc; g.fillRect(x + w * 0.12, y + h * 0.56, w * 0.76, h * 0.32);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, w, Math.max(1, lw));
    // Oberlicht (Glas) bei hohen Türen
    if (h > k * 2.35) {
      const th = Math.min(h * 0.14, k * 0.32);
      glassFill(g, x + w * 0.1, y + 1, w * 0.8, th, false);
      if (it.lit) { ge.fillStyle = WARM[((it.seed || 0) >>> 4) % WARM.length]; ge.fillRect(x + w * 0.1, y + 1, w * 0.8, th); }
      g.fillStyle = frame; g.fillRect(x, y + th + 1, w, Math.max(1, lw * 1.2));
    }
    g.fillStyle = '#c9b27a'; g.beginPath(); g.arc(x + w * 0.8, y + h * 0.52, Math.max(0.9, k * 0.055), 0, 6.283); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w * 0.72, y + h * 0.52, Math.max(1, lw * 2.4), Math.max(1, k * 0.06));
  }
  // Schwelle
  g.fillStyle = '#9d978c'; g.fillRect(x - fw, bottom - Math.max(1, k * 0.05), w + 2 * fw, Math.max(1.5, k * 0.08));
}

// Eine Wandkachel zeichnen (alles in Bezugs-Pixeln 512)
function drawWallTile(P, wg) {
  const { g, k, lk, lookBase } = P;
  drawWallBase(P, wg);
  // Laden-Faschenband
  if (wg.shop && wg.fasciaY != null) {
    const fy = wg.ay + (wg.H - (wg.fasciaY - wg.base)) * k;
    const fh = (wg.base + wg.grid.fH - wg.fasciaY) * k;
    const gr = g.createLinearGradient(0, fy, 0, fy + fh);
    const fc = lk.fasciaCol;
    gr.addColorStop(0, fc); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = fc; g.fillRect(wg.ax, fy, wg.aw, fh);
    g.fillStyle = gr; g.fillRect(wg.ax, fy, wg.aw, fh);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(wg.ax, fy, wg.aw, Math.max(1, k * 0.04));
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(wg.ax, fy + fh - Math.max(1, k * 0.05), wg.aw, Math.max(1, k * 0.05));
  }
  const all = wg.wins.slice().sort((a, b) => a.floor - b.floor || a.s - b.s);
  for (const win of all) {
    if (win.kind === 'shop') drawShopWin(P, wg, win);
    else if (win.kind === 'roller') drawRollerPx(P, wg, win);
    else if (win.kind === 'arch') drawArchWin(P, wg, win);
    else if (win.kind === 'rose') drawRoseWin(P, wg, win);
    else drawRectWin(P, wg, win);
  }
  for (const door of wg.doors) drawDoorPx(P, wg, door);
}

// Liefert die beiden Canvas-Bilder einer Fassade (Farbe + Nachtlicht).
export function makeFacadeCanvases(b, S = 256, SE = Math.max(48, Math.round(S / 2))) {
  ensureBuilding(b);
  const L = b._layout, look = b._look, k = L.k;
  const map = docCanvas(S, S), em = docCanvas(SE, SE);
  const g = map.getContext('2d'), ge = em.getContext('2d');
  const baseRgb = hexToRgb(b.paintCol);
  g.fillStyle = css(baseRgb); g.fillRect(0, 0, S, S);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, SE, SE);
  const f = S / 512, fe = SE / 512;
  for (const wg of L.detail) {
    const P = {
      g, ge, k, lookBase: baseRgb, st: look.st, lk: look, seed: b.seed,
      rng: mulberry32((b.seed ^ Math.imul(wg.idx + 7, 2654435761) ^ 0x9e3779b9) >>> 0),
    };
    g.save(); g.setTransform(f, 0, 0, f, 0, 0);
    g.beginPath(); g.rect(wg.ax, wg.ay, wg.aw, wg.ah); g.clip();
    ge.save(); ge.setTransform(fe, 0, 0, fe, 0, 0);
    ge.beginPath(); ge.rect(wg.ax, wg.ay, wg.aw, wg.ah); ge.clip();
    drawWallTile(P, wg);
    g.restore(); ge.restore();
  }
  // einfarbige Kachel für kleine / nicht gepackte Wände
  const pl = L.plain;
  g.fillStyle = css(baseRgb); g.fillRect(pl.x * f, pl.y * f, pl.s * f, pl.s * f);
  return { map, emissive: em };
}
