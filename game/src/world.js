// OBERPFALZ RIDE – Welt: Neumarkt in der Oberpfalz rund um die Schützenstraße 8.
// Der Stadtplan kommt aus game/src/city-data.js (OpenStreetMap, ODbL 1.0).
// Häuser, Straßen, Parks und Laternen werden in 80-m-Kacheln gebaut. Nur Kacheln rund um den Spieler
// liegen in der Szene (Streaming). Weit entfernte Kacheln fliegen aus der Szene, alte werden entsorgt.
import * as THREE from 'three';
import { RAW } from './city-data.js';
import { RAW_TREES } from './city-trees.js';
import { RAW_PROPS } from './city-props.js';
import { RAW_SIGNALS, RAW_PRIORITY } from './city-traffic.js';
import { mulberry32, LIMIT, segDist, segProject, decodeCity } from './world-util.js';
import { radialTexture } from './models.js';
import { sharedMats, hazardTexture, tuftTexture, flowerTexture } from './world-tex.js';
import { createPhysics } from './physics.js';
import { createAtmosphere } from './world-atmo.js';
import { makeCarGeos } from './world-traffic.js';
import { createPlaygrounds, PG_SITES } from './playgrounds.js';
import { createCorridor } from './corridor.js';
import { addStreetProps } from './world-props.js';
import { makeRoadIndex, plazaSites, auditProps } from './street-rules.js';
import { ensureBuilding } from './building-look.js';
import { makeNearModel, setWallDetail, disposeNearModel } from './building-model.js';
import { LIMIT as WORLD_LIMIT } from './world-util.js';
import { PPM, IMP } from './impostor-data.js';

// Ferne Fotos: Atlas-Seiten (Tag) und Nachtlicht-Seiten, die Vite als Datei-URLs einbindet.
const DAY_MODS = import.meta.glob('./impostors/atlas-*.webp', { eager: true, query: '?url', import: 'default' });
const NIGHT_MODS = import.meta.glob('./impostors/night-*.webp', { eager: true, query: '?url', import: 'default' });
const DAY_URLS = Object.keys(DAY_MODS).sort().map((k) => DAY_MODS[k]);
const NIGHT_URLS = Object.keys(NIGHT_MODS).sort().map((k) => NIGHT_MODS[k]);
const ATLAS_PX = 2048;
// Haus-LOD: bis NEAR_ON volle 3D-Häuser, erst danach das ferne Foto (Billboard).
// Vorher lag die Grenze bei 96 m – Häuser am Straßenende waren dadurch große, unscharfe Fotos.
// Zwischen HI_ON und HI_OFF wechselt die Fassadentextur zwischen 512 (nah) und 256 (fern), damit
// viele 3D-Häuser gleichzeitig wenig Grafikspeicher brauchen.
const NEAR_ON = 160, NEAR_OFF = 195, HI_ON = 60, HI_OFF = 80, MODEL_CACHE_MAX = 450;

export { LIMIT };
export const CITY = decodeCity(RAW);
export const GEO = { lat0: CITY.lat0, lon0: CITY.lon0, mx: 111320 * Math.cos((CITY.lat0 * Math.PI) / 180), mz: 110540 };

// ── Insel und Meer ──
// Land = Datenregion (LIMIT + 12 m Uferrand). Rundherum liegt Meer bis zum Horizont.
// Die unsichtbare Wand (ROAM) steht im Meer: Man kann ein Stück ins Wasser fahren, aber nicht wegschwimmen.
export const ISLAND = { x0: LIMIT.xMin - 12, x1: LIMIT.xMax + 12, z0: LIMIT.zMin - 12, z1: LIMIT.zMax + 12 };
export const SEA_Y = -0.14;
export const ROAM = { xMin: LIMIT.xMin - 70, xMax: LIMIT.xMax + 70, zMin: LIMIT.zMin - 70, zMax: LIMIT.zMax + 70 };
// Abstand eines Punktes zur Insel (0 = auf dem Land)
export function islandDist(x, z) {
  const dx = Math.max(ISLAND.x0 - x, 0, x - ISLAND.x1), dz = Math.max(ISLAND.z0 - z, 0, z - ISLAND.z1);
  return Math.hypot(dx, dz);
}
// Bodenhöhe für das Fahrzeug: 0 auf der Insel, im Meer sinkt es sanft ab (Räder unter Wasser).
export function seaBedAt(x, z) {
  const d = islandDist(x, z);
  return -0.72 * Math.min(1, Math.max(0, (d - 1.0) / 5.0));
}
// Echte Koordinaten (Breite, Länge) zu einer Weltposition.
export function geoAt(x, z) {
  return { lat: GEO.lat0 - z / GEO.mz, lon: GEO.lon0 + x / GEO.mx };
}

const CH = 80;        // Kantenlänge einer Kachel in Metern
const VIEW = 280;     // so weit reicht das Streaming
const CACHE_MAX = 72; // so viele Kacheln bleiben höchstens im Speicher
const ck = (i, j) => i + ',' + j;

export function districtOf(x, z) {
  if (z < -300 && Math.abs(x) < 330) return 'Neumarkt Altstadt';
  if (x > 330) return 'Holzheim';
  if (x < -330) return 'Woffenbach';
  if (z > 290) return 'Südviertel';
  return 'Bahnhofsviertel';
}

const AREA_COL = {
  park: 0x4f6f40, forest: 0x43603a, green: 0x567a46, sport: 0x55724a, cemetery: 0x53634a,
  field: 0x687750, parking: 0x55585e, water: 0x3a6a86,
};
const FAMOUS_NAMES = new Set([
  'Rathaus', 'Münster St. Johannes', 'Hofkirche', 'Reitstadel', 'Pfalzgrafenschloß', 'Pulverturm',
  'Stadtmuseum', 'Museum für historische Maybach-Fahrzeuge', 'Klostertor', 'Finanzamt Neumarkt',
  'St. Jobst', 'Christuskirche', 'Neumarkter Brauereimuseum', 'Stadtbibliothek Neumarkt', 'Stadtpark',
]);

// ── Geometrie-Puffer ──────────────────────────────────────────────────
function newBuf() { return { p: [], n: [], u: [], c: [], ao: null }; }
const _col = new THREE.Color();
function hexRgb(hex) { _col.setHex(hex); return [_col.r, _col.g, _col.b]; }
function addTri(B, a, b, c, nx, ny, nz, uvs, rgb) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  let A = a, B2 = b, C = c, U0 = uvs[0], U1 = uvs[1], U2 = uvs[2];
  if (cx * nx + cy * ny + cz * nz < 0) { B2 = c; C = b; U1 = uvs[2]; U2 = uvs[1]; }
  for (const [q, u] of [[A, U0], [B2, U1], [C, U2]]) {
    B.p.push(q[0], q[1], q[2]); B.n.push(nx, ny, nz); B.u.push(u[0], u[1]); B.c.push(rgb[0], rgb[1], rgb[2]);
  }
}
function addQuad(B, a, b, c, d, nx, ny, nz, uvs, rgb) {
  addTri(B, a, b, c, nx, ny, nz, [uvs[0], uvs[1], uvs[2]], rgb);
  addTri(B, a, c, d, nx, ny, nz, [uvs[0], uvs[2], uvs[3]], rgb);
}
function addBox(B, cx, cy, cz, w, h, d, hex) {
  const rgb = hexRgb(hex);
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  addQuad(B, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, uv, rgb);
  addQuad(B, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, uv, rgb);
  addQuad(B, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, uv, rgb);
  addQuad(B, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, uv, rgb);
  addQuad(B, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], 0, 1, 0, uv, rgb);
}
function geomFromBuf(B) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  if (B.ao) g.setAttribute('uv1', new THREE.Float32BufferAttribute(B.ao, 2));
  g.computeBoundingSphere();
  return g;
}
function polyArea(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return a / 2; }
function pointInPoly(x, z, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}

// ── Welt bauen ────────────────────────────────────────────────────────
// phys: Jolt-Modul aus physics.js (main.js erzeugt es und reicht es weiter)
export function createWorld(scene, phys = null) {
  const rng = mulberry32(20261226);
  // Straßenindex + feste Brunnenplätze (street-rules.js): Grundlage für jede Möbelplatzierung
  const roadIndex = makeRoadIndex(CITY.roads);
  const plazas = plazaSites(CITY.roads);
  const propAudit = [];
  const buckets = { b: new Map(), r: new Map(), j: new Map(), a: new Map(), l: new Map(), m: new Map() };
  const propStats = { ampeln: 0, vorfahrt: 0, schilder: 0, poller: 0, fahrradstaender: 0, fahrraeder: 0, bushaltestellen: 0, litfasssaeulen: 0, brunnen: 0, pflanzkuebel: 0, briefkaesten: 0, hydranten: 0, hecken: 0, baeume: 0, koniferen: 0, blumenbeete: 0, baenke: 0, abfallkoerbe: 0, infotafeln: 0, kunstwerke: 0, denkmaeler: 0, trinkbrunnen: 0 };
  const push = (map, key, val) => { let arr = map.get(key); if (!arr) { arr = []; map.set(key, arr); } arr.push(val); };
  const cellKey = (x, z) => ck(Math.floor(x / CH), Math.floor(z / CH));

  // ── Echte Bäume aus OpenStreetMap (natural=tree), nach Kacheln ──
  const realTrees = new Map();
  for (const line of RAW_TREES.split('\n')) {
    const p = line.split('~');
    if (p.length < 4) continue;
    const t = { x: +p[0], z: +p[1], sp: p[2] === 'o' ? 'oak' : p[2] === 'c' ? 'conifer' : 'street', s: +p[3] / 100 };
    push(realTrees, cellKey(t.x, t.z), t);
  }
  function realTreeNear(x, z, margin) {
    const ci0 = Math.floor(x / CH), cj0 = Math.floor(z / CH);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const arr = realTrees.get(ck(ci0 + di, cj0 + dj)); if (!arr) continue;
      for (const t of arr) if (Math.hypot(t.x - x, t.z - z) < margin) return true;
    }
    return false;
  }

  // ── Echte Straßenmöbel, Brunnen, Kunst und Denkmäler aus OpenStreetMap (city-props.js), nach Kacheln ──
  const realProps = new Map();
  for (const line of RAW_PROPS.split('\n')) {
    const p = line.split('~');
    if (p.length < 5) continue;
    const rp = { x: +p[0], z: +p[1], kind: p[2], yaw: +p[3] || 0, detail: p[4] || '', name: p[5] || '' };
    if (!Number.isFinite(rp.x) || !Number.isFinite(rp.z)) continue;
    push(realProps, cellKey(rp.x, rp.z), rp);
  }

  // ── Echte Ampeln und Vorfahrt-Schilder aus OpenStreetMap (city-traffic.js), nach Kacheln ──
  const realSignals = new Map(), realPriority = new Map();
  for (const line of RAW_SIGNALS.split('\n')) {
    const p = line.split('~'); if (p.length < 3) continue;
    const s = { x: +p[0], z: +p[1], dir: +p[2] || 0, name: p[3] || '' };
    if (Number.isFinite(s.x) && Number.isFinite(s.z)) push(realSignals, cellKey(s.x, s.z), s);
  }
  for (const line of RAW_PRIORITY.split('\n')) {
    const p = line.split('~'); if (p.length < 4) continue;
    const s = { x: +p[0], z: +p[1], kind: p[2], dir: +p[3] || 0 };
    if (Number.isFinite(s.x) && Number.isFinite(s.z)) push(realPriority, cellKey(s.x, s.z), s);
  }
  // Ampeln/Schilder können knapp in der Nachbarkachel stehen (Mast am Fahrbahnrand) → 3×3 Kacheln einsammeln.
  const gatherCells = (map, ci, cj) => {
    const out = [];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const a = map.get(ck(ci + di, cj + dj)); if (a) for (const v of a) out.push(v); }
    return out;
  };

  // ── Gebäude vorbereiten ──
  const blds = CITY.blds.map((b, i) => {
    b.id = i; b.n = b.n || ''; b._imp = IMP[i] || null;
    ensureBuilding(b);
    return b;
  });
  const colMap = new Map();
  for (const b of blds) {
    push(buckets.b, cellKey(b.cx, b.cz), b);
    push(colMap, cellKey(b.cx, b.cz), { minX: b.minX + 0.15, maxX: b.maxX - 0.15, minZ: b.minZ + 0.15, maxZ: b.maxZ - 0.15 });
  }
  // Benannte Gebäude aus OpenStreetMap dem nächsten echten Haus zuordnen (Name, Kartensymbol)
  for (const L of CITY.landmarks || []) {
    let best = null, bs = -1e9;
    for (const b of blds) {
      const d = Math.hypot(b.cx - L.x, b.cz - L.z);
      if (d > 60) continue;
      let inside = 0;
      for (const pt of L.pts) if (pointInPoly(pt[0], pt[1], b.p)) inside++;
      const score = (inside / L.pts.length) * 1000 - d;
      if (score > bs) { bs = score; best = b; }
    }
    if (best && bs > -25) { best.n = L.n; best.k = L.k; }
  }
  const famous = blds.filter((b) => b.n && FAMOUS_NAMES.has(b.n));

  // ── Straßen: Kacheln, Kreuzungen, Laternen, Tempolimit-Netz ──
  const segGrid = new Map();
  const roadTiles = new Map();
  const nodeTiles = new Map();
  const endSegs = new Map();
  const lampSpots = [];
  // Straßen kommen aus dem Straßenindex (street-rules.js): gleiche Strecken wie für die Möbelprüfung
  for (const sg of roadIndex.segs) {
    const { ax, az, bx, bz, len, w, c } = sg;
    push(buckets.r, cellKey((ax + bx) / 2, (az + bz) / 2), sg);
    push(endSegs, Math.round(ax * 2) + '_' + Math.round(az * 2), sg);
    push(endSegs, Math.round(bx * 2) + '_' + Math.round(bz * 2), sg);
    const gseg = { ax, az, bx, bz, half: w / 2 + 2.6 };
    const i0 = Math.floor((Math.min(ax, bx) - gseg.half) / CH), i1 = Math.floor((Math.max(ax, bx) + gseg.half) / CH);
    const j0 = Math.floor((Math.min(az, bz) - gseg.half) / CH), j1 = Math.floor((Math.max(az, bz) + gseg.half) / CH);
    for (let ci = i0; ci <= i1; ci++) for (let cj = j0; cj <= j1; cj++) push(segGrid, ck(ci, cj), gseg);
    // Laternen an Auto-Straßen: nur auf freiem Gehweg (nicht in Kreuzungen, nicht an Häusern, nicht doppelt)
    if (sg.car && w >= 5.6) {
      let side = 1;
      for (let t = Math.min(len * 0.5, 11); t < len - 6; t += 34) {
        const dx = (bx - ax) / len, dz = (bz - az) / len;
        const off = w / 2 + 1.4;
        const lx = ax + dx * t - dz * off * side, lz = az + dz * t + dx * off * side;
        const hx = ax + dx * t - dz * (off - 2.1) * side, hz = az + dz * t + dx * (off - 2.1) * side;
        side = -side;
        if (roadIndex.edge(lx, lz) < 0.9 || nearHouse(lx, lz, 0.35)) continue;
        if (lampSpots.some((p) => Math.hypot(p.sx - lx, p.sz - lz) < 12)) continue;
        push(buckets.l, cellKey(lx, lz), { x: lx, z: lz, hx, hz });
        lampSpots.push({ x: hx, z: hz, sx: lx, sz: lz });
        propAudit.push({ k: 'laterne', x: lx, z: lz });
      }
    }
  }
  void c;
  // Kreuzungspunkte (Straßenecken) für saubere Asphaltflächen – aus dem Index, damit nichts fehlt
  for (const nd of roadIndex.nodes.values()) {
    nodeTiles.set(nd.k, nd);
    push(buckets.j, cellKey(nd.x, nd.z), nd);
  }
  // Zebrastreifen: nur an Auto-Zufahrten, hinter dem Kreuzungskasten (halbe Breite + 2,8 m)
  let crossCount = 0;
  for (const [nk, nd] of nodeTiles) {
    const arr = endSegs.get(nk);
    if (!arr || arr.length < 3) continue;
    const used = new Set();
    const nr = Math.max(...arr.map((q) => q.w / 2));
    for (const sg of arr) {
      if (!sg.car || sg.w < 6.4 || sg.len < 18 || used.has(sg)) continue;
      let ux, uz;
      if (Math.abs(sg.ax - nd.x) < 0.9 && Math.abs(sg.az - nd.z) < 0.9) { ux = (sg.bx - sg.ax) / sg.len; uz = (sg.bz - sg.az) / sg.len; }
      else if (Math.abs(sg.bx - nd.x) < 0.9 && Math.abs(sg.bz - nd.z) < 0.9) { ux = (sg.ax - sg.bx) / sg.len; uz = (sg.az - sg.bz) / sg.len; }
      else continue;
      used.add(sg);
      const d = nr + 2.8;
      if (d + 2.4 > sg.len) continue;
      const cx = nd.x + ux * d, cz = nd.z + uz * d;
      if (Math.abs(cx) > 640 || Math.abs(cz) > 640) continue;
      push(buckets.m, cellKey(cx, cz), { x: cx, z: cz, ux, uz, w: sg.w });
      crossCount++;
    }
  }

  // ── Flächen: Parks, Wasser, Sport, Parkplätze ──
  const areas = [];
  const waterPolys = [];
  for (const a of CITY.areas) {
    let sx = 0, sz = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of a.p) { sx += x; sz += z; if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
    const cx = sx / a.p.length, cz = sz / a.p.length;
    const d = { p: a.p, k: a.k, n: a.n || '', cx, cz, minX, maxX, minZ, maxZ, area: Math.abs(polyArea(a.p)) };
    areas.push(d);
    if (a.k === 'water') waterPolys.push(d);
    else push(buckets.a, cellKey(cx, cz), d);
  }

  // ── Materialien & Texturen ──
  // Wände und Dächer bekommt jedes Haus einzeln (building-model.js); hier bleiben die gemeinsamen Materialien.
  // Materialkarten (Material-Maker-Prinzip): Asphalt mit Pfützen-Rauheit + Fugen-Bump, Gras, Putz, Ziegel
  const SM = sharedMats();
  // Dächer: Ziegeltextur (Material-Maker-Prinzip) + LoD2-Dachfarbe über Vertex-Farben
  // Regel „Normal Maps": Flächenstruktur als echte Normal Map (statt nur Bump), dazu Rauheit je Material.
  const roofMat = new THREE.MeshStandardMaterial({ map: SM.roof.map, normalMap: SM.roof.normalMap, normalScale: new THREE.Vector2(1.0, 1.0), vertexColors: true, roughness: 0.8, metalness: 0.03, envMapIntensity: 0.42 });
  // Gehweg: Plattenpflaster, Fugen als Normal Map; nasse Platten etwas glatter
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: SM.paving.map, normalMap: SM.paving.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), vertexColors: true, roughness: 0.8, metalness: 0.02, envMapIntensity: 0.5 });
  // Straßen: Asphalt + Normal Map (Fugen/Körnung), Rauheitskarte (nasse Stellen = Spiegelflächen), AO.
  // Die Planar-Reflexion (Himmel, Häuser, Leuchten im nassen Asphalt) hängt main.js per onBeforeCompile an (userData.wet).
  const roadMat = new THREE.MeshStandardMaterial({
    map: SM.road.map, roughnessMap: SM.road.roughnessMap, normalMap: SM.road.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), aoMap: SM.road.aoMap, aoMapIntensity: 0.42,
    vertexColors: true, roughness: 1.0, metalness: 0.06, envMapIntensity: 0.9,
  });
  roadMat.userData.wet = true;
  // Gehwege + Flächen: Gras-Bodenkarte mit Normal Map
  const groundMat = new THREE.MeshStandardMaterial({ map: SM.grass.map, normalMap: SM.grass.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), vertexColors: true, roughness: 0.93, metalness: 0, envMapIntensity: 0.3 });
  const markMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.02, envMapIntensity: 0.7 });
  // Laternen + Pfosten: Metall/Putz mit Normal Map
  const propMat = new THREE.MeshStandardMaterial({ map: SM.plaster.map, normalMap: SM.plaster.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), vertexColors: true, roughness: 0.6, metalness: 0.34, envMapIntensity: 0.65 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffdc9e, emissiveIntensity: 0.2, roughness: 0.4, metalness: 0.1 });
  const signalMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.95 });
  const treeLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0, flatShading: true, envMapIntensity: 0.22 });
  // Grasbüschel + Blüten (Instanced, Alpha-Karten)
  const tuftMat = new THREE.MeshStandardMaterial({ map: tuftTexture(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9, metalness: 0, envMapIntensity: 0.2 });
  const flowerMat = new THREE.MeshStandardMaterial({ map: flowerTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 });
  const parkedBodyMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 0.95 });
  const parkedGlassMat = new THREE.MeshStandardMaterial({ color: 0x0c131c, roughness: 0.22, metalness: 0.2, envMapIntensity: 0.8 });
  const parkedWheelMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 });
  const carGeos = makeCarGeos();
  const parkedWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14); parkedWheelGeo.rotateZ(Math.PI / 2);
  const CAR_WHEELOFF = [[-0.92, 0.32, 1.40], [0.92, 0.32, 1.40], [-0.92, 0.32, -1.40], [0.92, 0.32, -1.40]];
  // Parkende Autos in echten Straßenfarben (Schwarz, Anthrazit, Silber, Weiß, Dunkelblau, Dunkelrot) – keine Bonbonfarben.
  const PARKED_COLORS = [0x17191c, 0x24272b, 0x33373c, 0x4a4f55, 0x6e7378, 0x9a9ea1, 0xbfc2c4, 0xdedcd8, 0x1f2d45, 0x5a2024, 0x2b3a33, 0x3c3a36];
  const FLOWER_COLS = [0xff5a5a, 0xffd23e, 0xffffff, 0xff8ad0, 0xff9f3d, 0xb48cff];
  // Foliage-Wind: Blätter wiegen leicht (Vertex-Verschiebung nach Höhe, ohne Extra-Uniformen)
  treeLeafMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = { value: 0 };
    treeLeafMat.userData.sh = sh;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      float sway = sin(uWind * 1.3 + wp.x * 0.35 + wp.z * 0.27) * 0.09 + sin(uWind * 2.9 + wp.x * 0.9) * 0.03;
      transformed.x += sway * max(0.0, position.y + 0.6);
      transformed.z += sway * 0.6 * max(0.0, position.y + 0.6);`);
    // Regel „Subsurface Scattering": Blätter lassen Gegenlicht durchscheinen (warmes Aufleuchten, wenn die Sonne dahinter steht)
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec3 sssV = normalize(vViewPosition);
        vec3 sssL = directionalLights[0].direction;
        float sssBack = pow(clamp(-dot(sssV, sssL), 0.0, 1.0), 2.0);
        float sssWrap = clamp(0.5 + 0.5 * dot(normal, sssL), 0.0, 1.0);
        outgoingLight += diffuseColor.rgb * directionalLights[0].color * (sssBack * 0.9 + sssWrap * 0.10);
      }
      #include <opaque_fragment>`);
  };
  treeLeafMat.userData.wind = true;
  tuftMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = { value: 0 };
    tuftMat.userData.sh = sh;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 twp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        float tsway = sin(uWind * 1.9 + twp.x * 0.55 + twp.z * 0.45) * 0.11 + sin(uWind * 3.7 + twp.x * 1.3) * 0.045;
        transformed.x += tsway * position.y * 2.0;
        transformed.z += tsway * 0.7 * position.y * 2.0;
      #endif`);
  };
  tuftMat.userData.wind = true;
  const treeTrunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 4.2, 8); treeTrunkGeo.translate(0, 2.1, 0);
  const treeLeafGeo = new THREE.IcosahedronGeometry(1, 1);
  // Baumkronen: Eiche (groß, 7 Blobs), Straßenbaum (schmal, 4 Blobs), Konifere (3 Kegel)
  const CANOPY = [
    [0, 4.9, 0, 1.95, 1.5, 1.95],
    [1.25, 4.0, 0.35, 1.35, 1.05, 1.35],
    [-1.15, 4.15, -0.4, 1.3, 1.0, 1.3],
    [0.2, 3.45, -1.05, 1.1, 0.85, 1.1],
    [-0.35, 3.55, 1.0, 1.05, 0.8, 1.05],
    [0.95, 5.75, -0.5, 1.15, 0.95, 1.15],
    [-0.95, 5.55, 0.65, 1.1, 0.9, 1.1],
  ];
  const CANOPY_STREET = [
    [0, 4.35, 0, 1.5, 1.75, 1.5],
    [0.35, 5.55, 0.15, 1.1, 1.25, 1.1],
    [-0.45, 3.6, -0.2, 1.15, 1.1, 1.15],
    [0.15, 4.6, 0.75, 1.05, 1.05, 1.05],
  ];
  // Natürliche Laubgrüntöne (etwas dunkler und grüner als vorher – die alten wirkten im Echt-Licht gelb-grün wie Neon).
  const TREE_GREENS = [0x4e7a3a, 0x588642, 0x487236, 0x5f8d47, 0x446e3c, 0x67964c];
  const TREE_GREENS_S = [0x56843f, 0x5f8d46, 0x68984c, 0x6fa153];
  const CONIFER_GREENS = [0x2f5a3a, 0x376844, 0x2a5034, 0x3d7248];
  const coniferGeo = (() => { const g = new THREE.ConeGeometry(1, 1, 8); g.translate(0, 0.5, 0); return g; })();
  // Gekreuzte Flächen für Grasbüschel (Einheitsgröße 1 m, Ursprung unten)
  const tuftGeo = (() => {
    const pos = [], uv = [], nrm = [], idx = [];
    const add = (ax, az, bx, bz) => {
      const o = pos.length / 3;
      pos.push(ax, 0, az, bx, 0, bz, bx, 1, bz, ax, 1, az);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) nrm.push(0, 1, 0);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    add(-0.5, 0, 0.5, 0); add(0, -0.5, 0, 0.5);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setIndex(idx);
    return g;
  })();
  const flowerGeo = new THREE.PlaneGeometry(1, 1); flowerGeo.translate(0, 0.5, 0);

  // ── Statischer Untergrund: Insel (Land) mit Strand, Meer bis zum Horizont, Wasser, Bahn ──
  // Keine Zufalls-Berge mehr: Rund um die Stadt liegt nur Meer, wie eine Insel.
  const landW = ISLAND.x1 - ISLAND.x0, landH = ISLAND.z1 - ISLAND.z0;
  const landCx = (ISLAND.x0 + ISLAND.x1) / 2, landCz = (ISLAND.z0 + ISLAND.z1) / 2;
  const land = new THREE.Mesh(new THREE.PlaneGeometry(landW, landH), new THREE.MeshStandardMaterial({ map: SM.grass.map, color: 0x9aa37e, roughness: 1 }));
  land.material.map.repeat.set(landW / 37.14, landH / 37.14);
  land.rotation.x = -Math.PI / 2; land.position.set(landCx, -0.06, landCz); land.receiveShadow = true; scene.add(land);
  {
    // Stadtboden (grau) im selben Bereich wie vorher, aber auf die Insel begrenzt
    const fh = ISLAND.z1 + 700, fcz = (ISLAND.z1 - 700) / 2;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(landW, fh), new THREE.MeshStandardMaterial({ map: SM.road.map, color: 0x8a8883, roughness: 1 }));
    floor.material.map.repeat.set(landW / 11.67, fh / 11.67);
    floor.rotation.x = -Math.PI / 2; floor.position.set(landCx, -0.03, fcz); floor.receiveShadow = true; scene.add(floor);
  }
  {
    // Sandstrand: Ring um die Insel, fällt von der Landkante (y -0.06) ins Wasser ab (y -0.20)
    const Bs = newBuf(); const sandRgb = hexRgb(0xcbb78f); const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const SAND = 10, yIn = -0.06, yOut = -0.20;
    const I = [[ISLAND.x0, ISLAND.z0], [ISLAND.x1, ISLAND.z0], [ISLAND.x1, ISLAND.z1], [ISLAND.x0, ISLAND.z1]];
    const O = [[ISLAND.x0 - SAND, ISLAND.z0 - SAND], [ISLAND.x1 + SAND, ISLAND.z0 - SAND], [ISLAND.x1 + SAND, ISLAND.z1 + SAND], [ISLAND.x0 - SAND, ISLAND.z1 + SAND]];
    for (let k = 0; k < 4; k++) {
      const a = I[k], b = I[(k + 1) % 4], c = O[(k + 1) % 4], d = O[k];
      addQuad(Bs, [a[0], yIn, a[1]], [b[0], yIn, b[1]], [c[0], yOut, c[1]], [d[0], yOut, d[1]], 0, 1, 0, uv, sandRgb);
    }
    const sand = new THREE.Mesh(geomFromBuf(Bs), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    sand.receiveShadow = true; scene.add(sand);
  }
  {
    // Meer: helles Flachwasser (Lagune) vor der Insel, dahinter tiefes Wasser bis zum Horizont.
    // Beide sind Rechteckringe (in der Mitte offen), damit nichts mit dem Land flackert.
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; const white = hexRgb(0xffffff);
    const ring = (B, a, b, y) => { // Ring von innen a bis außen b
      addQuad(B, [b.x0, y, b.z0], [b.x1, y, b.z0], [b.x1, y, a.z0], [a.x0, y, a.z0], 0, 1, 0, uv, white);
      addQuad(B, [b.x0, y, b.z1], [b.x1, y, b.z1], [b.x1, y, a.z1], [a.x0, y, a.z1], 0, 1, 0, uv, white);
      addQuad(B, [b.x0, y, a.z0], [a.x0, y, a.z0], [a.x0, y, a.z1], [b.x0, y, a.z1], 0, 1, 0, uv, white);
      addQuad(B, [a.x1, y, a.z0], [b.x1, y, a.z0], [b.x1, y, a.z1], [a.x1, y, a.z1], 0, 1, 0, uv, white);
    };
    const grow = (r, m) => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m });
    const LAG = 36; // Breite des Flachwasser-Rings in Metern
    const Bsh = newBuf(); ring(Bsh, ISLAND, grow(ISLAND, LAG), SEA_Y + 0.008);
    const shallow = new THREE.Mesh(geomFromBuf(Bsh), new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x63b6c8, roughness: 0.14, metalness: 0.0, envMapIntensity: 0.7 }));
    scene.add(shallow);
    const FAR = 6000;
    const Bdp = newBuf(); ring(Bdp, grow(ISLAND, LAG), { x0: -FAR, x1: FAR, z0: -FAR, z1: FAR }, SEA_Y);
    const deep = new THREE.Mesh(geomFromBuf(Bdp), new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x2f82b4, roughness: 0.12, metalness: 0.0, envMapIntensity: 0.7 }));
    scene.add(deep);
  }
  // Wasser (Donau-Main-Kanal, Weiher) und Bahnlinien: einmal gebaut, immer sichtbar
  {
    const Bw = newBuf();
    const waterRgb = hexRgb(0x2d5570);
    for (const a of waterPolys) {
      const contour = a.p.map(([x, z]) => new THREE.Vector2(x, z));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      for (const [i, j, k] of tris) addTri(Bw, [a.p[i][0], 0.018, a.p[i][1]], [a.p[j][0], 0.018, a.p[j][1]], [a.p[k][0], 0.018, a.p[k][1]], 0, 1, 0, [[0, 0], [0, 0], [0, 0]], waterRgb);
    }
    const ribbonFlat = (p, width, y, rgb) => {
      for (let i = 1; i < p.length; i++) {
        const [ax, az] = p[i - 1], [bx, bz] = p[i];
        const len = Math.hypot(bx - ax, bz - az); if (len < 0.5) continue;
        const nx = (-(bz - az) / len) * width / 2, nz = ((bx - ax) / len) * width / 2;
        addQuad(Bw, [ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz], 0, 1, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], rgb);
      }
    };
    for (const w of CITY.waters) ribbonFlat(w.p, w.k === 'canal' ? 11 : w.k === 'river' ? 16 : 4, 0.016, waterRgb);
    const waterMesh = new THREE.Mesh(geomFromBuf(Bw), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.25 }));
    waterMesh.receiveShadow = true; scene.add(waterMesh);
    const Br = newBuf();
    const railRgb = hexRgb(0x2a2c2f);
    for (const rp of CITY.rails) ribbonFlat(rp, 3.0, 0.02, railRgb);
    const railMesh = new THREE.Mesh(geomFromBuf(Br), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.3 }));
    railMesh.receiveShadow = true; scene.add(railMesh);
  }
  // Lichtkegel der Laternen (nachts sichtbar)
  const poolMat = new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0xffd49a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  {
    const poolGeo = new THREE.PlaneGeometry(1, 1); poolGeo.rotateX(-Math.PI / 2);
    const pools = new THREE.InstancedMesh(poolGeo, poolMat, Math.max(1, lampSpots.length));
    const d = new THREE.Object3D();
    lampSpots.forEach((p, i) => { d.position.set(p.x, 0.07, p.z); d.scale.set(16, 1, 16); d.updateMatrix(); pools.setMatrixAt(i, d.matrix); });
    pools.instanceMatrix.needsUpdate = true;
    pools.frustumCulled = false;
    scene.add(pools);
  }
  // Leuchten-Glühen (Halo um jede Laterne, nachts sichtbar)
  const lampGlowMat = new THREE.PointsMaterial({ map: radialTexture(), color: 0xffd9a2, size: 3.2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false });
  {
    const pos = new Float32Array(lampSpots.length * 3);
    lampSpots.forEach((p, i) => { pos[i * 3] = p.x; pos[i * 3 + 1] = 8.35; pos[i * 3 + 2] = p.z; });
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const glow = new THREE.Points(gg, lampGlowMat);
    glow.frustumCulled = false;
    scene.add(glow);
  }
  // Regel „Volumetric Light": sichtbare Lichtkegel unter den Laternen (Abend/Nacht), weiche Kanten, nach unten verwehend
  const lampConeMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xffc98a) }, uOpacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);
        float fall = smoothstep(0.02, 0.8, vUv.y) * (0.35 + 0.65 * vUv.y);
        float haze = 0.85 + 0.15 * sin(vUv.x * 19.0 + vUv.y * 7.0);
        float a = edge * fall * haze * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  {
    const coneGeo = new THREE.CylinderGeometry(0.24, 3.5, 8.2, 20, 1, true);
    const cones = new THREE.InstancedMesh(coneGeo, lampConeMat, Math.max(1, lampSpots.length));
    const d = new THREE.Object3D();
    lampSpots.forEach((p, i) => { d.position.set(p.x, 4.15, p.z); d.scale.set(1, 1, 1); d.updateMatrix(); cones.setMatrixAt(i, d.matrix); });
    cones.instanceMatrix.needsUpdate = true;
    cones.frustumCulled = false;
    cones.renderOrder = 3;
    scene.add(cones);
  }
  const atmo = createAtmosphere(scene, rng);
  // ── Jedes Haus einzeln: eigene Fassade nah, eigenes Foto fern ──
  const wallMatSet = new Set();
  const photoMats = [], nightMatList = [];
  const photoGroup = new THREE.Group();
  photoGroup.name = 'haus-fotos';
  scene.add(photoGroup);
  const dayMats = [], nightMats = [], dayState = [], nightState = [];
  const dayPageMeshes = [], nightPageMeshes = [];
  const mats = {
    lampMat, poolMat, lampGlowMat, lampConeMat, roadMat, wallMats: wallMatSet, photoMats, nightMats: nightMatList, roofMat,
    shopMat: new THREE.MeshStandardMaterial(), signMat: new THREE.MeshBasicMaterial(),
    win: 0.55, photo: 0xffffff, nightGlow: 0,
  };
  {
    const texLoader = new THREE.TextureLoader();
    const onTex = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = 4;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    };
    for (let p = 0; p < DAY_URLS.length; p++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaTest: 0.32, side: THREE.DoubleSide, fog: true });
      dayMats[p] = mat; photoMats.push(mat); dayState[p] = 0; dayPageMeshes[p] = [];
      texLoader.load(DAY_URLS[p], (tex) => {
        mat.map = onTex(tex); mat.needsUpdate = true; dayState[p] = 1;
        for (const m of dayPageMeshes[p]) m.visible = true;
      }, undefined, () => { dayState[p] = -1; });
    }
    for (let p = 0; p < NIGHT_URLS.length; p++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      nightMats[p] = mat; nightMatList.push(mat); nightState[p] = 0; nightPageMeshes[p] = [];
      texLoader.load(NIGHT_URLS[p], (tex) => {
        mat.map = onTex(tex); mat.needsUpdate = true; nightState[p] = 1;
        for (const m of nightPageMeshes[p]) m.visible = true;
      }, undefined, () => { nightState[p] = -1; });
    }
  }

  // ── Kacheln: Straßen, Flächen, Laternen, Bäume. Die Häuser stehen einzeln (Haus-LOD). ──
  function addRibbon(B, ax, az, bx, bz, width, y, hex, uvPlanar, tile = 8) {
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (-(bz - az) / len) * width / 2, nz = ((bx - ax) / len) * width / 2;
    const c1 = [ax + nx, y, az + nz], c2 = [bx + nx, y, bz + nz], c3 = [bx - nx, y, bz - nz], c4 = [ax - nx, y, az - nz];
    const uvs = uvPlanar ? [[c1[0] / tile, c1[2] / tile], [c2[0] / tile, c2[2] / tile], [c3[0] / tile, c3[2] / tile], [c4[0] / tile, c4[2] / tile]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
    addQuad(B, c1, c2, c3, c4, 0, 1, 0, uvs, hexRgb(hex));
    // uv1 (AO-Kanal) = gleiche planare UV wie der Belag
    if (B.ao && B.aoOn && uvPlanar) { const p = B.p, a = B.ao; const n0 = p.length - 18; for (let k = n0; k < p.length; k += 3) a.push(p[k] / tile, p[k + 2] / tile); }
  }
  function addDisk(B, x, z, rad, y, hex) {
    const rgb = hexRgb(hex), N = 12;
    void rad;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * rad, y, z + Math.sin(a0) * rad], p1 = [x + Math.cos(a1) * rad, y, z + Math.sin(a1) * rad];
      addTri(B, [x, y, z], p0, p1, 0, 1, 0, [[x / 8, z / 8], [p0[0] / 8, p0[2] / 8], [p1[0] / 8, p1[2] / 8]], rgb);
    }
  }

  // Haus in der Nähe? (Bounding-Boxes aus colMap, mit Rand)
  function nearHouse(x, z, margin) {
    const ci = Math.floor(x / CH), cj = Math.floor(z / CH);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const arr = colMap.get(ck(ci + di, cj + dj)); if (!arr) continue;
      for (const c of arr) if (x > c.minX - margin && x < c.maxX + margin && z > c.minZ - margin && z < c.maxZ + margin) return true;
    }
    return false;
  }
  // Gedrehter Quader (Bänke, Mülleimer) in einen Farb-Puffer
  function addRotBox(B, x, y, z, w, h, d, yaw, hex) {
    const rgb = hexRgb(hex), c = Math.cos(yaw), s = Math.sin(yaw);
    const ux = c, uz = s, vx = -s, vz = c;
    const hx = w / 2, hz = d / 2;
    const P = (lx, ly, lz) => [x + ux * lx + vx * lz, y + ly, z + uz * lx + vz * lz];
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    addQuad(B, P(-hx, 0, hz), P(hx, 0, hz), P(hx, h, hz), P(-hx, h, hz), vx, 0, vz, uv, rgb);
    addQuad(B, P(hx, 0, -hz), P(-hx, 0, -hz), P(-hx, h, -hz), P(hx, h, -hz), -vx, 0, -vz, uv, rgb);
    addQuad(B, P(hx, 0, hz), P(hx, 0, -hz), P(hx, h, -hz), P(hx, h, hz), ux, 0, uz, uv, rgb);
    addQuad(B, P(-hx, 0, -hz), P(-hx, 0, hz), P(-hx, h, hz), P(-hx, h, -hz), -ux, 0, -uz, uv, rgb);
    addQuad(B, P(-hx, h, -hz), P(-hx, h, hz), P(hx, h, hz), P(hx, h, -hz), 0, 1, 0, uv, rgb);
  }

  function buildChunk(ci, cj) {
    const key = ck(ci, cj);
    const Bd = newBuf(), Bs = newBuf(), Bk = newBuf(), Bp = newBuf(), Bl = newBuf(), Bw = newBuf(), Bt = newBuf();
    const trng = mulberry32(((ci + 512) * 73856093) ^ ((cj + 512) * 19349663));
    const roadSegs = buckets.r.get(key) || [];
    // Straßen + Gehwege (Plattenpflaster)
    for (const sg of roadSegs) {
      addRibbon(Bw, sg.ax, sg.az, sg.bx, sg.bz, sg.w + 3.6, 0.02, 0xffffff, true, 2.4);
      addRibbon(Bs, sg.ax, sg.az, sg.bx, sg.bz, sg.w, 0.026, 0xffffff, true, 9);
      const ux = (sg.bx - sg.ax) / sg.len, uz = (sg.bz - sg.az) / sg.len;
      const nx = uz, nz = -ux; // rechts der Fahrtrichtung
      const trimEnd = sg.len > 13 ? 6.2 : 0; // Kreuzungsfläche frei halten
      const m0 = trimEnd, m1 = sg.len - trimEnd;
      // Bordsteinkante: heller Randstreifen zwischen Fahrbahn und Gehweg (nicht in Kreuzungen)
      if (m1 - m0 > 2) {
        const off = sg.w / 2 + 0.15;
        for (const sd of [-1, 1]) {
          addRibbon(Bk, sg.ax + ux * m0 + nx * off * sd, sg.az + uz * m0 + nz * off * sd, sg.ax + ux * m1 + nx * off * sd, sg.az + uz * m1 + nz * off * sd, 0.3, 0.0295, 0xc9c5ba, false, 1);
        }
      }
      // Mittellinie nur auf Durchgangsstraßen (Klasse 1: primary/secondary/tertiary). Wohnstraßen wie die Schützenstraße haben keine Markierung.
      if (sg.c === 1 && sg.w >= 7 && m1 - m0 > 4) {
        // gestrichelte Mittellinie
        for (let t = m0 + 1.2; t + 3.2 < m1 - 0.5; t += 9) {
          const cx = sg.ax + ux * (t + 1.6), cz = sg.az + uz * (t + 1.6);
          const hx = ux * 1.6, hz = uz * 1.6, px = nx * 0.1, pz = nz * 0.1;
          addQuad(Bk, [cx - hx + px, 0.034, cz - hz + pz], [cx + hx + px, 0.034, cz + hz + pz], [cx + hx - px, 0.034, cz + hz - pz], [cx - hx - px, 0.034, cz - hz - pz], 0, 1, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], hexRgb(0xe6e2d6));
        }
        // durchgezogene Seitenlinien
        if (m1 - m0 > 6) {
          for (const sd of [-1, 1]) {
            const off = sd * (sg.w / 2 - 0.45);
            addRibbon(Bk, sg.ax + ux * m0 + nx * off, sg.az + uz * m0 + nz * off, sg.ax + ux * m1 + nx * off, sg.az + uz * m1 + nz * off, 0.14, 0.033, 0xdcd8cc, false, 1);
          }
        }
      }
    }
    // Zebrastreifen an Kreuzungen
    for (const cw of buckets.m.get(key) || []) {
      const { x, z, ux, uz, w } = cw;
      const nx = uz, nz = -ux;
      const half = w / 2 - 0.85;
      for (let o = -half; o <= half; o += 1.05) {
        const bx = x + nx * o, bz = z + nz * o;
        const hx = ux * 1.35, hz = uz * 1.35, px = nx * 0.27, pz = nz * 0.27;
        addQuad(Bk, [bx - hx + px, 0.036, bz - hz + pz], [bx + hx + px, 0.036, bz + hz + pz], [bx + hx - px, 0.036, bz + hz - pz], [bx - hx - px, 0.036, bz - hz - pz], 0, 1, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], hexRgb(0xf4f1e8));
      }
    }
    for (const nd of buckets.j.get(key) || []) addDisk(Bs, nd.x, nd.z, nd.w / 2 + 0.35, 0.03, 0xffffff);

    // ── Grünflächen: Bäume, Büsche, Grasbüschel, Blüten, Bänke ──
    const treeSpots = [], bushSpots = [], hedgeSpots = [], tufts = [], flowers = [], benches = [];
    // Echte OSM-Bäume dieser Kachel (Straßenbäume, Parkbäume, Vorgärten)
    for (const t of realTrees.get(key) || []) {
      if (nearHouse(t.x, t.z, 0.8)) continue;
      treeSpots.push({ x: t.x, z: t.z, s: t.s, sp: t.sp, real: true });
    }
    for (const a of buckets.a.get(key) || []) {
      const rgb = hexRgb(AREA_COL[a.k] || 0x486338);
      const contour = a.p.map(([x, z]) => new THREE.Vector2(x, z));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      for (const [i, j, k] of tris) addTri(Bd, [a.p[i][0], 0.014, a.p[i][1]], [a.p[j][0], 0.014, a.p[j][1]], [a.p[k][0], 0.014, a.p[k][1]], 0, 1, 0, [[a.p[i][0] / 12, a.p[i][1] / 12], [a.p[j][0] / 12, a.p[j][1] / 12], [a.p[k][0] / 12, a.p[k][1] / 12]], rgb);
      const green = a.k === 'park' || a.k === 'forest' || a.k === 'green' || a.k === 'field' || a.k === 'cemetery';
      if (!green) continue;
      const count = Math.min(34, Math.max(2, Math.round(a.area / 95)));
      for (let n = 0, tries = 0; n < count && tries < count * 9; tries++) {
        const x = a.minX + trng() * (a.maxX - a.minX), z = a.minZ + trng() * (a.maxZ - a.minZ);
        if (!pointInPoly(x, z, a.p) || nearHouse(x, z, 1.5) || realTreeNear(x, z, 5)) continue;
        const rsp = trng();
        const sp = rsp < 0.58 ? 'oak' : rsp < 0.8 ? 'street' : 'conifer';
        treeSpots.push({ x, z, s: sp === 'oak' ? 0.85 + trng() * 0.5 : sp === 'street' ? 0.8 + trng() * 0.45 : 0.8 + trng() * 0.5, sp });
        n++;
      }
      // Hecken: entlang eines Teils des Polygons (nur Park / Grünfläche)
      if ((a.k === 'park' || a.k === 'green') && a.p.length >= 4 && a.area > 700) {
        for (let e = 0; e < a.p.length; e++) {
          if (trng() < 0.62) continue;
          const [x0, z0] = a.p[e], [x1, z1] = a.p[(e + 1) % a.p.length];
          const el = Math.hypot(x1 - x0, z1 - z0);
          if (el < 9) continue;
          const ex = (x1 - x0) / el, ez = (z1 - z0) / el;
          let inx = -ez, inz = ex;
          const emx = (x0 + x1) / 2, emz = (z0 + z1) / 2;
          if (!pointInPoly(emx + inx * 1.2, emz + inz * 1.2, a.p)) { inx = -inx; inz = -inz; }
          const t0 = el * 0.1, t1 = el * (0.35 + trng() * 0.4);
          for (let t = t0; t < t1; t += 1.0) {
            const hx = x0 + ex * t + inx * 0.75, hz = z0 + ez * t + inz * 0.75;
            if (nearHouse(hx, hz, 0.6)) continue;
            hedgeSpots.push({ x: hx, z: hz, yaw: Math.atan2(ez, ex), s: 0.9 + trng() * 0.22 });
          }
        }
      }
      const nb = Math.min(9, Math.round(a.area / 320));
      for (let n = 0, tries = 0; n < nb && tries < nb * 9; tries++) {
        const x = a.minX + trng() * (a.maxX - a.minX), z = a.minZ + trng() * (a.maxZ - a.minZ);
        if (!pointInPoly(x, z, a.p) || nearHouse(x, z, 1.0)) continue;
        bushSpots.push({ x, z, s: 0.55 + trng() * 0.5 });
        n++;
      }
      if (a.k === 'park' || a.k === 'green' || a.k === 'field' || a.k === 'cemetery') {
        const nt = Math.min(320, Math.max(5, Math.round(a.area / 11)));
        for (let n = 0, tries = 0; n < nt && tries < nt * 6; tries++) {
          const x = a.minX + trng() * (a.maxX - a.minX), z = a.minZ + trng() * (a.maxZ - a.minZ);
          if (!pointInPoly(x, z, a.p) || nearHouse(x, z, 0.8)) continue;
          tufts.push({ x, z, s: 0.6 + trng() * 0.65, rot: trng() * 6.28, c: 0.82 + trng() * 0.3, w: trng() });
          n++;
        }
        if (a.k === 'park' || a.k === 'green' || a.k === 'field') {
          const nf = Math.min(130, Math.max(4, Math.round(a.area / 19)));
          for (let n = 0, tries = 0; n < nf && tries < nf * 7; tries++) {
            const x = a.minX + trng() * (a.maxX - a.minX), z = a.minZ + trng() * (a.maxZ - a.minZ);
            if (!pointInPoly(x, z, a.p) || nearHouse(x, z, 0.8)) continue;
            flowers.push({ x, z, s: 0.28 + trng() * 0.26, rot: trng() * 6.28, col: FLOWER_COLS[Math.floor(trng() * FLOWER_COLS.length)], y: 0.16 + trng() * 0.18 });
            n++;
          }
          // Blumenbeete: dichte Gruppen aus Blüten auf dunklem Beet
          const nbeds = Math.min(3, Math.max(1, Math.round(a.area / 900)));
          for (let bn = 0, bt = 0; bn < nbeds && bt < nbeds * 10; bt++) {
            const bx0 = a.minX + trng() * (a.maxX - a.minX), bz0 = a.minZ + trng() * (a.maxZ - a.minZ);
            if (!pointInPoly(bx0, bz0, a.p) || nearHouse(bx0, bz0, 1.8)) continue;
            addDisk(Bd, bx0, bz0, 1.55, 0.022, 0x4d5a33);
            const bc = FLOWER_COLS[Math.floor(trng() * FLOWER_COLS.length)];
            const nfl = 10 + Math.floor(trng() * 8);
            for (let k = 0; k < nfl; k++) {
              const ang = trng() * 6.28, r = Math.sqrt(trng()) * 1.35;
              flowers.push({ x: bx0 + Math.cos(ang) * r * 1.25, z: bz0 + Math.sin(ang) * r * 0.85, s: 0.32 + trng() * 0.24, rot: trng() * 6.28, col: trng() < 0.7 ? bc : FLOWER_COLS[Math.floor(trng() * FLOWER_COLS.length)], y: 0.2 + trng() * 0.18 });
            }
            for (let k = 0; k < 14; k++) {
              const ang = trng() * 6.28, r = Math.sqrt(trng()) * 1.7;
              tufts.push({ x: bx0 + Math.cos(ang) * r * 1.2, z: bz0 + Math.sin(ang) * r * 0.8, s: 0.35 + trng() * 0.35, rot: trng() * 6.28, c: 0.85 + trng() * 0.25, w: trng() });
            }
            bn++; propStats.blumenbeete++;
          }
        }
        if (a.k === 'park') {
          const nbench = Math.min(3, Math.round(a.area / 1400));
          for (let n = 0, tries = 0; n < nbench && tries < nbench * 12; tries++) {
            const x = a.minX + trng() * (a.maxX - a.minX), z = a.minZ + trng() * (a.maxZ - a.minZ);
            if (!pointInPoly(x, z, a.p) || nearHouse(x, z, 2.5)) continue;
            benches.push({ x, z, yaw: trng() * 6.28 });
            n++;
          }
        }
      }
    }
    // Straßenbäume an Wohnstraßen (nicht vor Häusern)
    for (const sg of roadSegs) {
      if (sg.c > 2 || sg.len < 18) continue;
      const ux = (sg.bx - sg.ax) / sg.len, uz = (sg.bz - sg.az) / sg.len;
      const nx = uz, nz = -ux;
      for (let t = 12 + trng() * 8; t < sg.len - 10; t += 24 + trng() * 14) {
        if (trng() > 0.62) continue;
        const sd = trng() < 0.5 ? 1 : -1;
        const off = sd * (sg.w / 2 + 2.0);
        const x = sg.ax + ux * t + nx * off, z = sg.az + uz * t + nz * off;
        if (x < LIMIT.xMin + 8 || x > LIMIT.xMax - 8 || z < LIMIT.zMin + 8 || z > LIMIT.zMax - 8 || nearHouse(x, z, 2.0) || realTreeNear(x, z, 6)) continue;
        if (roadIndex.edge(x, z) < 1.2) continue; // nicht in Kreuzungen oder auf andere Fahrbahnen
        treeSpots.push({ x, z, s: 0.72 + trng() * 0.4, sp: trng() < 0.72 ? 'street' : 'oak' });
        propAudit.push({ k: 'baum', x, z });
        // kleines Beet (dunkle Erde) um den Straßenbaum
        addQuad(Bd, [x - 0.65, 0.028, z - 0.65], [x + 0.65, 0.028, z - 0.65], [x + 0.65, 0.028, z + 0.65], [x - 0.65, 0.028, z + 0.65], 0, 1, 0, [[x / 1.6, z / 1.6], [x / 1.6 + 0.8, z / 1.6], [x / 1.6 + 0.8, z / 1.6 + 0.8], [x / 1.6, z / 1.6 + 0.8]], hexRgb(0x55452f));
      }
    }
    // Gras und Blumen rund um jeden Baum (Beet bzw. Wurzelbereich)
    for (const t of treeSpots) {
      const k = 3 + Math.floor(trng() * 3);
      for (let j = 0; j < k; j++) {
        const ang = trng() * 6.28, r = 0.3 + trng() * 0.85;
        const x = t.x + Math.cos(ang) * r, z = t.z + Math.sin(ang) * r;
        if (nearHouse(x, z, 0.2)) continue;
        tufts.push({ x, z, s: 0.38 + trng() * 0.32, rot: trng() * 6.28, c: 0.85 + trng() * 0.28, w: trng() });
      }
      if (trng() < 0.6) for (let j = 0; j < 2; j++) {
        const ang = trng() * 6.28, r = 0.4 + trng() * 0.6;
        flowers.push({ x: t.x + Math.cos(ang) * r, z: t.z + Math.sin(ang) * r, s: 0.24 + trng() * 0.16, rot: trng() * 6.28, col: FLOWER_COLS[Math.floor(trng() * FLOWER_COLS.length)], y: 0.14 + trng() * 0.1 });
      }
    }
    // Bänke + Mülleimer in den Park
    for (const b of benches) {
      const cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
      addRotBox(Bp, b.x, 0.42, b.z, 1.7, 0.08, 0.5, b.yaw, 0xa06b3c);
      addRotBox(Bp, b.x + 0.24 * sn, 0.44, b.z - 0.24 * cs, 1.7, 0.46, 0.07, b.yaw, 0x9a6638);
      addRotBox(Bp, b.x - cs * 0.7, 0.0, b.z - sn * 0.7, 0.08, 0.42, 0.46, b.yaw, 0x2f3338);
      addRotBox(Bp, b.x + cs * 0.7, 0.0, b.z + sn * 0.7, 0.08, 0.42, 0.46, b.yaw, 0x2f3338);
      if (trng() < 0.6) addRotBox(Bp, b.x + cs * 1.25 - sn * 0.2, 0.0, b.z + sn * 1.25 + cs * 0.2, 0.42, 0.82, 0.42, b.yaw, 0x35513f);
    }
    // Laternen
    for (const l of buckets.l.get(key) || []) {
      addBox(Bp, l.x, 4.3, l.z, 0.22, 8.6, 0.22, 0x34383d);
      addBox(Bp, (l.x + l.hx) / 2, 8.56, (l.z + l.hz) / 2, 0.16, 0.14, 0.16, 0x34383d);
      const ax = Math.abs(l.hx - l.x), az = Math.abs(l.hz - l.z);
      addBox(Bp, (l.x + l.hx) / 2, 8.56, (l.z + l.hz) / 2, Math.max(0.18, ax), 0.14, Math.max(0.18, az), 0x34383d);
      addBox(Bl, l.hx, 8.42, l.hz, 0.55, 0.18, 0.55, 0xffffff);
    }
    // Parkende Autos am Fahrbahnrand
    const parked = [];
    for (const sg of roadSegs) {
      if (sg.c > 2 || sg.w < 5.6 || sg.w > 9.5 || sg.len < 22) continue;
      const ux = (sg.bx - sg.ax) / sg.len, uz = (sg.bz - sg.az) / sg.len;
      const nx = uz, nz = -ux;
      for (let t = 11 + trng() * 9; t < sg.len - 11 && parked.length < 6; t += 16 + trng() * 16) {
        if (trng() > 0.62) continue;
        const side = trng() < 0.5 ? 1 : -1;
        const off = side * (sg.w / 2 - 1.1);
        const x = sg.ax + ux * t + nx * off, z = sg.az + uz * t + nz * off;
        if (x < LIMIT.xMin + 12 || x > LIMIT.xMax - 12 || z < LIMIT.zMin + 12 || z > LIMIT.zMax - 12) continue;
        if (Math.hypot(x + 16, z + 596) < 10) continue; // Startplatz freihalten
        // nicht in Kreuzungen abstellen und nicht auf andere Fahrbahnen ragen (Fahrzeuglänge ~4,4 m)
        if (roadIndex.nodeClear(x, z) < 4.2) continue;
        if (roadIndex.edge(x, z, { skip: sg.id, carOnly: true }) < 1.0) continue;
        if (roadIndex.edge(x + ux * 2.2, z + uz * 2.2, { skip: sg.id, carOnly: true }) < 0.6) continue;
        if (roadIndex.edge(x - ux * 2.2, z - uz * 2.2, { skip: sg.id, carOnly: true }) < 0.6) continue;
        parked.push({ x, z, yaw: Math.atan2(ux, uz) + (side < 0 ? Math.PI : 0), col: PARKED_COLORS[Math.floor(trng() * PARKED_COLORS.length)] });
        propAudit.push({ k: 'auto', x, z, skip: sg.id });
      }
    }

    // Straßenmöbel (Ampeln, Schilder, Poller, Fahrräder, Buswartehäuschen, Litfaßsäulen, Brunnen, Pflanzkübel)
    addStreetProps({ ci, cj, Bp, Bt, Bl, roadSegs, nodes: buckets.j.get(key) || [], endSegs, trng, nearHouse, flowers, tufts, stats: propStats, roadIndex, plazaSites: plazas, audit: propAudit, realProps: realProps.get(key) || [], realSignals: gatherCells(realSignals, ci, cj), realPriority: gatherCells(realPriority, ci, cj), cell: { x0: ci * CH, x1: (ci + 1) * CH, z0: cj * CH, z1: (cj + 1) * CH } });

    const group = new THREE.Group();
    const addMesh = (B, mat, cast) => {
      if (!B.p.length) return;
      const m = new THREE.Mesh(geomFromBuf(B), mat);
      m.castShadow = !!cast; m.receiveShadow = true;
      group.add(m);
    };
    addMesh(Bw, sidewalkMat, false);
    addMesh(Bd, groundMat, false);
    if (Bs.p.length) { Bs.ao = []; for (let k = 0; k < Bs.p.length; k += 3) Bs.ao.push(Bs.p[k] / 9, Bs.p[k + 2] / 9); }
    addMesh(Bs, roadMat, false);
    addMesh(Bk, markMat, false);
    addMesh(Bp, propMat, true);
    addMesh(Bl, lampMat, false);
    addMesh(Bt, signalMat, false);

    if (treeSpots.length || bushSpots.length || hedgeSpots.length) {
      const broad = treeSpots.filter((t) => t.sp !== 'conifer');
      const conifers = treeSpots.filter((t) => t.sp === 'conifer');
      const trunks = new THREE.InstancedMesh(treeTrunkGeo, treeTrunkMat, Math.max(1, treeSpots.length));
      if (!treeSpots.length) trunks.count = 0;
      let nLeaf = hedgeSpots.length + bushSpots.length + conifers.length * 3;
      for (const t of broad) nLeaf += t.sp === 'oak' ? CANOPY.length : CANOPY_STREET.length;
      const leaves = new THREE.InstancedMesh(treeLeafGeo, treeLeafMat, Math.max(1, nLeaf));
      if (!nLeaf) leaves.count = 0;
      const cones = new THREE.InstancedMesh(coniferGeo, treeLeafMat, Math.max(1, conifers.length * 3));
      if (!conifers.length) cones.count = 0;
      const d = new THREE.Object3D(); const c = new THREE.Color();
      let li = 0, ci2 = 0;
      treeSpots.forEach((t, i) => {
        const oak = t.sp === 'oak', con = t.sp === 'conifer';
        const tr = con ? 0.72 : oak ? 1.18 : 0.82;
        d.position.set(t.x, 0.02, t.z); d.rotation.set(0, trng() * 6.28, 0); d.scale.set(t.s * tr, t.s * (con ? 0.9 : 0.95 + trng() * 0.2), t.s * tr); d.updateMatrix();
        trunks.setMatrixAt(i, d.matrix);
        if (con) {
          const base = CONIFER_GREENS[Math.floor(trng() * CONIFER_GREENS.length)];
          const tiers = [[1.45, 2.5, 1.95], [3.2, 2.3, 1.55], [4.85, 2.2, 1.1]];
          for (const [y0, th, rr] of tiers) {
            d.position.set(t.x, y0 * t.s, t.z); d.rotation.set(0, t.x * 0.7 + y0, 0); d.scale.set(rr * t.s, th * t.s, rr * t.s); d.updateMatrix();
            cones.setMatrixAt(ci2, d.matrix);
            c.setHex(base).offsetHSL(0, 0, (y0 - 3) * 0.02); cones.setColorAt(ci2, c); ci2++;
          }
          return;
        }
        const geo = oak ? CANOPY : CANOPY_STREET;
        const pal = oak ? TREE_GREENS : TREE_GREENS_S;
        const base = pal[Math.floor(trng() * pal.length)];
        for (let b = 0; b < geo.length; b++) {
          const [ox, oy, oz, sx, sy, sz] = geo[b];
          d.position.set(t.x + ox * t.s, oy * t.s, t.z + oz * t.s); d.rotation.set(0, t.x * 0.7 + b * 1.3, 0); d.scale.set(sx * t.s, sy * t.s, sz * t.s); d.updateMatrix();
          leaves.setMatrixAt(li, d.matrix);
          c.setHex(base).offsetHSL((b - 2) * 0.008, 0, (b - 2) * 0.03 + 0.02);
          leaves.setColorAt(li, c); li++;
        }
      });
      for (const b of bushSpots) {
        d.position.set(b.x, 0.28 * b.s, b.z); d.rotation.set(0, trng() * 6.28, 0); d.scale.set(b.s * 1.9, b.s * 1.05, b.s * 1.9); d.updateMatrix();
        leaves.setMatrixAt(li, d.matrix);
        c.setHex(TREE_GREENS[Math.floor(trng() * TREE_GREENS.length)]).offsetHSL(0, 0, -0.035);
        leaves.setColorAt(li, c); li++;
      }
      for (const h of hedgeSpots) {
        d.position.set(h.x, 0.2, h.z); d.rotation.set(0, Math.PI / 2 - h.yaw, 0); d.scale.set(0.5 * h.s, 0.52 * h.s, 1.25 * h.s); d.updateMatrix();
        leaves.setMatrixAt(li, d.matrix);
        c.setHex(0x4c8a3c).offsetHSL(trng() * 0.02, 0, (trng() - 0.5) * 0.07);
        leaves.setColorAt(li, c); li++;
      }
      trunks.computeBoundingSphere(); leaves.computeBoundingSphere(); cones.computeBoundingSphere();
      if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
      if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
      const tileDist = Math.hypot((ci + 0.5) * CH - curCi * CH - CH * 0.5, (cj + 0.5) * CH - curCj * CH - CH * 0.5);
      trunks.castShadow = tileDist < 190; leaves.castShadow = tileDist < 150; cones.castShadow = tileDist < 150;
      group.add(trunks, leaves);
      if (conifers.length) group.add(cones);
      propStats.baeume += broad.length; propStats.koniferen += conifers.length; propStats.hecken += hedgeSpots.length;
    }
    if (tufts.length) {
      const tm = new THREE.InstancedMesh(tuftGeo, tuftMat, tufts.length);
      const d = new THREE.Object3D(); const c = new THREE.Color();
      tufts.forEach((t, i) => {
        const w = 0.8 + t.s * 0.7;
        d.position.set(t.x, 0.02, t.z); d.rotation.set(0, t.rot, 0); d.scale.set(w, t.s * 1.1, w); d.updateMatrix();
        tm.setMatrixAt(i, d.matrix);
        // Gras in natürlichem Olivgrün (nicht neongrün)
        c.setRGB(t.c * (0.58 + t.w * 0.10), t.c * (0.64 + t.w * 0.04), t.c * 0.46); tm.setColorAt(i, c);
      });
      tm.computeBoundingSphere(); tm.castShadow = false; tm.receiveShadow = false;
      if (tm.instanceColor) tm.instanceColor.needsUpdate = true;
      group.add(tm);
    }
    if (flowers.length) {
      const fm = new THREE.InstancedMesh(flowerGeo, flowerMat, flowers.length);
      const d = new THREE.Object3D(); const c = new THREE.Color();
      flowers.forEach((f, i) => {
        d.position.set(f.x, f.y, f.z); d.rotation.set(0, f.rot, 0); d.scale.set(f.s, f.s, 1); d.updateMatrix();
        fm.setMatrixAt(i, d.matrix); fm.setColorAt(i, c.setHex(f.col));
      });
      fm.computeBoundingSphere();
      if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
      group.add(fm);
    }
    if (parked.length) {
      const pb = new THREE.InstancedMesh(carGeos.body, parkedBodyMat, parked.length);
      const pg = new THREE.InstancedMesh(carGeos.glass, parkedGlassMat, parked.length);
      const pw = new THREE.InstancedMesh(parkedWheelGeo, parkedWheelMat, parked.length * 4);
      pb.castShadow = true;
      const d = new THREE.Object3D(); const cc = new THREE.Color();
      parked.forEach((p, i) => {
        d.position.set(p.x, 0.012, p.z); d.rotation.set(0, p.yaw, 0); d.scale.set(1, 1, 1); d.updateMatrix();
        pb.setMatrixAt(i, d.matrix); pg.setMatrixAt(i, d.matrix); pb.setColorAt(i, cc.setHex(p.col));
        for (let w = 0; w < 4; w++) {
          const [ox, oy, oz] = CAR_WHEELOFF[w];
          d.position.set(p.x + ox * Math.cos(p.yaw) + oz * Math.sin(p.yaw), oy + 0.012, p.z - ox * Math.sin(p.yaw) + oz * Math.cos(p.yaw));
          d.rotation.set(0, p.yaw, 0); d.updateMatrix();
          pw.setMatrixAt(i * 4 + w, d.matrix);
        }
      });
      pb.computeBoundingSphere(); pg.computeBoundingSphere(); pw.computeBoundingSphere();
      if (pb.instanceColor) pb.instanceColor.needsUpdate = true;
      group.add(pb, pg, pw);
    }
    return group;
  }

  // Baumkronen: Wind-Animation + Schatten-Auslauf (Instancing bleibt pro Kachel)
  const leafTint = new THREE.Color(0.9, 0.92, 0.86);
  void leafTint;
  // ── Haus-LOD: nahes 3D-Modell, fernes Foto (Billboard aus dem Atlas) ──
  const models = new Map();       // Haus-ID -> { group, mat, tier, used, b }
  const nearSet = new Set();      // Häuser, deren 3D-Modell gerade sichtbar ist
  const buildQueue = [];          // Häuser, deren 3D-Modell als Nächstes gebaut wird
  let activeB = [];
  let activeBSet = new Set();
  let dayBatches = [], nightBatches = [];
  let photoBatchDirty = true;
  let lodFrame = 0;

  function bboxDist2(b, x, z) {
    const dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0;
    const dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0;
    return dx * dx + dz * dz;
  }
  function queueNear(b) { if (b._near || b._queued || b._bad) return; b._queued = true; buildQueue.push(b); }
  function setFar(b) {
    if (!b._near) return;
    b._near = false; nearSet.delete(b);
    const m = models.get(b.id); if (m) m.group.visible = false;
  }
  function createModel(b, hi) {
    const m = makeNearModel(b, roofMat, hi ? 512 : 256, hi ? 256 : 128, mats.win ?? 0.55);
    m.b = b; m.used = lodFrame;
    m.group.visible = false;
    models.set(b.id, m); wallMatSet.add(m.mat);
    scene.add(m.group);
    return m;
  }
  function upgradeModel(m, b) { if (m.tier === 0) { setWallDetail(m.mat, b, 512, 256); m.tier = 1; } }
  function downgradeModel(m, b) { if (m.tier === 1) { setWallDetail(m.mat, b, 256, 128); m.tier = 0; } }
  function evictModels() {
    if (models.size <= MODEL_CACHE_MAX) return;
    const idle = [...models.values()].filter((m) => !m.b._near).sort((a, b) => a.used - b.used);
    let n = models.size - MODEL_CACHE_MAX;
    for (const m of idle) {
      if (n-- <= 0) break;
      wallMatSet.delete(m.mat); models.delete(m.b.id); disposeNearModel(m);
    }
  }
  function makeBatch(page, arr, night) {
    const n = arr.length;
    const pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = new Uint16Array(n * 6);
    for (let k = 0; k < n; k++) {
      const e = arr[k]._imp;
      const x = night ? e[8] : e[1], y = night ? e[9] : e[2], w = night ? e[10] : e[3], h = night ? e[11] : e[4];
      const u0 = x / ATLAS_PX, u1 = (x + w) / ATLAS_PX, vTop = 1 - y / ATLAS_PX, vBot = 1 - (y + h) / ATLAS_PX;
      const o = k * 8;
      uv[o] = u0; uv[o + 1] = vBot; uv[o + 2] = u1; uv[o + 3] = vBot; uv[o + 4] = u1; uv[o + 5] = vTop; uv[o + 6] = u0; uv[o + 7] = vTop;
      const oi = k * 6, v = k * 4;
      idx[oi] = v; idx[oi + 1] = v + 1; idx[oi + 2] = v + 2; idx[oi + 3] = v; idx[oi + 4] = v + 2; idx[oi + 5] = v + 3;
    }
    const geo = new THREE.BufferGeometry();
    const pa = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', pa);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(geo, night ? nightMats[page] : dayMats[page]);
    mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    mesh.renderOrder = night ? 3 : 2;
    mesh.visible = night ? nightState[page] === 1 : dayState[page] === 1;
    photoGroup.add(mesh);
    (night ? nightPageMeshes : dayPageMeshes)[page].push(mesh);
    return { page, arr, geo, mesh, pos, night };
  }
  function rebuildPhotoBatch() {
    for (const bt of dayBatches.concat(nightBatches)) { photoGroup.remove(bt.mesh); bt.geo.dispose(); }
    for (const p of dayPageMeshes) if (p) p.length = 0;
    for (const p of nightPageMeshes) if (p) p.length = 0;
    dayBatches = []; nightBatches = [];
    const byDay = new Map(), byNight = new Map();
    for (const b of activeB) {
      const e = b._imp; if (!e) continue;
      let a = byDay.get(e[0]); if (!a) { a = []; byDay.set(e[0], a); } a.push(b);
      if (e[7] >= 0 && nightMats[e[7]]) { let c = byNight.get(e[7]); if (!c) { c = []; byNight.set(e[7], c); } c.push(b); }
    }
    for (const [page, arr] of byDay) if (dayMats[page]) dayBatches.push(makeBatch(page, arr, false));
    for (const [page, arr] of byNight) if (nightMats[page]) nightBatches.push(makeBatch(page, arr, true));
    photoBatchDirty = false;
  }
  function refreshActiveB() {
    activeB = [];
    for (const key of active) { const arr = buckets.b.get(key); if (arr) for (const b of arr) activeB.push(b); }
    activeBSet = new Set(activeB);
    for (const b of [...nearSet]) if (!activeBSet.has(b)) setFar(b);
    for (let i = buildQueue.length - 1; i >= 0; i--) if (!activeBSet.has(buildQueue[i])) { buildQueue[i]._queued = false; buildQueue.splice(i, 1); }
    rebuildPhotoBatch();
  }
  // Foto-Billboards drehen sich um die Hochachse zur Kamera.
  function updateQuads(cx, cz) {
    for (const night of [false, true]) {
      for (const bt of night ? nightBatches : dayBatches) {
        const arr = bt.arr, pos = bt.pos;
        for (let k = 0; k < arr.length; k++) {
          const b = arr[k], o = k * 12;
          const nm = b._near ? models.get(b.id) : null;
          if (nm && nm.group.visible && nm.group.parent) { for (let j = 0; j < 12; j++) pos[o + j] = 0; continue; }
          const e = b._imp;
          const dx = cx - (b.cx + e[5] * 0.01), dz = cz - (b.cz + e[6] * 0.01);
          const l = Math.hypot(dx, dz);
          const nx = l > 1e-4 ? dx / l : 0, nz = l > 1e-4 ? dz / l : 1;
          const shift = night ? 0.12 : 0;
          const px = b.cx + e[5] * 0.01 + nx * shift, pz = b.cz + e[6] * 0.01 + nz * shift;
          const rx = nz, rz = -nx;
          const hw = (e[3] / PPM) * 0.5, h = e[12] * 0.01;
          const x0 = px - rx * hw, z0 = pz - rz * hw, x1 = px + rx * hw, z1 = pz + rz * hw;
          pos[o] = x0; pos[o + 1] = 0; pos[o + 2] = z0;
          pos[o + 3] = x1; pos[o + 4] = 0; pos[o + 5] = z1;
          pos[o + 6] = x1; pos[o + 7] = h; pos[o + 8] = z1;
          pos[o + 9] = x0; pos[o + 10] = h; pos[o + 11] = z0;
        }
        bt.geo.attributes.position.needsUpdate = true;
      }
    }
  }
  function lodUpdate(cx, cz) {
    lodFrame++;
    if (photoBatchDirty) rebuildPhotoBatch();
    for (const b of activeB) {
      const d2 = bboxDist2(b, cx, cz);
      if (b._near) {
        const m = models.get(b.id);
        if (!m || !m.group.parent) { setFar(b); continue; } // Sicherheitsnetz: nie ein Haus ohne Ersatz ausblenden
        m.used = lodFrame;
        if (d2 > NEAR_OFF * NEAR_OFF) setFar(b);
        else if (d2 < HI_ON * HI_ON) upgradeModel(m, b);
        else if (d2 > HI_OFF * HI_OFF) downgradeModel(m, b);
      } else if (!b._queued) {
        const e = b._imp;
        const noPhoto = !e || dayState[e[0]] === -1;
        if (d2 < NEAR_ON * NEAR_ON || (noPhoto && d2 < (VIEW + 40) * (VIEW + 40))) queueNear(b);
      }
    }
    // Warteschlange: nächstgelegene Häuser bauen, max. 2 pro Bild und höchstens 6 ms Rechenzeit
    // (verhindert Ruckler beim Fahren). Jedes Haus wird einmal in voller Detailstufe gebaut;
    // ein Fehler bei einem Haus lässt das Foto stehen und bricht die Schleife nicht ab.
    let built = 0; const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
    while (buildQueue.length && built < 2 && (built === 0 || (typeof performance !== 'undefined' ? performance.now() : 0) - t0 < 6)) {
      let bi = 0, bd = Infinity;
      for (let i = 0; i < buildQueue.length; i++) { const d = bboxDist2(buildQueue[i], cx, cz); if (d < bd) { bd = d; bi = i; } }
      const b = buildQueue.splice(bi, 1)[0];
      b._queued = false;
      if (!activeBSet.has(b) || bd > NEAR_OFF * NEAR_OFF) continue;
      let m = models.get(b.id);
      try {
        if (!m) m = createModel(b, bd < HI_ON * HI_ON);
        m.used = lodFrame; m.group.visible = true;
        if (!b._near) { b._near = true; nearSet.add(b); }
      } catch (err) {
        b._bad = true; b._near = false; nearSet.delete(b);
        if (m) { try { scene.remove(m.group); } catch (e) { /* egal */ } models.delete(b.id); }
        if (typeof console !== 'undefined') console.warn('Haus-Modell fehlgeschlagen, Foto bleibt:', b && b.id, err);
      }
      built++;
    }
    if (models.size > MODEL_CACHE_MAX) evictModels();
  }
  function lodStats() {
    let near = 0, far = 0, waiting = 0;
    for (const b of activeB) { if (b._near) near++; else far++; if (b._queued) waiting++; }
    return {
      active: activeB.length, near, far, queue: buildQueue.length, waiting, models: models.size,
      dayPages: dayMats.length, dayReady: dayState.filter((s) => s === 1).length,
      nightReady: nightState.filter((s) => s === 1).length, heights: nearSet.size + models.size,
    };
  }

  const hasContent = (key) => buckets.b.has(key) || buckets.r.has(key) || buckets.j.has(key) || buckets.a.has(key) || buckets.l.has(key) || realTrees.has(key) || realProps.has(key);

  // ── Streaming ──
  const chunks = new Map();
  const active = new Set();
  let curCi = 1e9, curCj = 1e9;
  function stream(px, pz, force = false) {
    const ci = Math.floor(px / CH), cj = Math.floor(pz / CH);
    if (!force && ci === curCi && cj === curCj) return;
    curCi = ci; curCj = cj;
    const want = [];
    const R = Math.ceil((VIEW + CH) / CH);
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const key = ck(ci + di, cj + dj);
      if (!hasContent(key)) continue;
      const cx = (ci + di + 0.5) * CH, cz = (cj + dj + 0.5) * CH;
      if (Math.hypot(cx - px, cz - pz) > VIEW + CH * 0.6) continue;
      want.push(key);
    }
    const wantSet = new Set(want);
    let tilesChanged = false;
    for (const key of [...active]) {
      if (wantSet.has(key)) continue;
      const c = chunks.get(key);
      if (c && c.group) scene.remove(c.group);
      active.delete(key);
      tilesChanged = true;
    }
    for (const key of want) {
      if (active.has(key)) continue;
      let c = chunks.get(key);
      if (!c) {
        const [a, b] = key.split(',').map(Number);
        c = { ci: a, cj: b, group: buildChunk(a, b) };
        chunks.set(key, c);
      }
      if (c.group) { scene.add(c.group); active.add(key); tilesChanged = true; }
    }
    if (tilesChanged) refreshActiveB();
    // Speicher begrenzen: die am weitesten entfernten, nicht sichtbaren Kacheln entsorgen
    if (chunks.size > CACHE_MAX) {
      const idle = [...chunks.entries()].filter(([key]) => !active.has(key))
        .sort((a, b) => Math.hypot((b[1].ci + 0.5) * CH - px, (b[1].cj + 0.5) * CH - pz) - Math.hypot((a[1].ci + 0.5) * CH - px, (a[1].cj + 0.5) * CH - pz));
      let n = chunks.size - CACHE_MAX;
      for (const [key, c] of idle) {
        if (n-- <= 0) break;
        if (c.group) {
          scene.remove(c.group);
          c.group.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.isInstancedMesh) o.dispose();
          });
        }
        chunks.delete(key);
      }
    }
  }
  const streamStats = () => ({ loaded: active.size, cached: chunks.size });

  // ── Kollision ──
  function getColliders(x, z) {
    const out = [];
    const ci = Math.floor(x / CH), cj = Math.floor(z / CH);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const arr = colMap.get(ck(ci + di, cj + dj));
      if (arr) for (const c of arr) out.push(c);
    }
    return out;
  }
  function getBoxColliders() { return []; }
  // Kollision Fahrer (Kreis) gegen echte Hausgrundrisse. Schiebt den Fahrer aus dem Haus
  // und nimmt ihm die Geschwindigkeit in die Wand. vel = { vx, vz, impact }.
  function resolveCollision(px, pz, r, vel) {
    let x = px, z = pz;
    const ci = Math.floor(x / CH), cj = Math.floor(z / CH);
    const checked = new Set();
    for (let pass = 0; pass < 2; pass++) {
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const arr = buckets.b.get(ck(ci + di, cj + dj));
        if (!arr) continue;
        for (const b of arr) {
          if (checked.has(b)) continue;
          if (x < b.minX - r - 4 || x > b.maxX + r + 4 || z < b.minZ - r - 4 || z > b.maxZ + r + 4) continue;
          const pts = b.p;
          const A = polyArea(pts);
          // Punkt im Haus?
          let inside = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
            if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) inside = !inside;
          }
          // nächste Kante
          let minD = Infinity, qx = 0, qz = 0, nx = 0, nz = 0;
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i], c = pts[(i + 1) % pts.length];
            const dx = c[0] - a[0], dz = c[1] - a[1];
            const l2 = dx * dx + dz * dz;
            if (l2 < 1e-6) continue;
            let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const px2 = a[0] + dx * t, pz2 = a[1] + dz * t;
            const d2 = (x - px2) * (x - px2) + (z - pz2) * (z - pz2);
            if (d2 < minD) {
              minD = d2; qx = px2; qz = pz2;
              const l = Math.sqrt(l2);
              // Außennormale der Kante
              nx = A > 0 ? dz / l : -dz / l;
              nz = A > 0 ? -dx / l : dx / l;
            }
          }
          const d = Math.sqrt(minD);
          let pushNx, pushNz, push;
          if (inside) { pushNx = nx; pushNz = nz; push = d + r * 0.9; }
          else if (d < r) {
            const inv = d > 1e-5 ? 1 / d : 0;
            pushNx = (x - qx) * inv; pushNz = (z - qz) * inv; push = r - d;
          } else continue;
          x += pushNx * push; z += pushNz * push;
          const vn = vel.vx * pushNx + vel.vz * pushNz;
          if (vn < 0) {
            if (-vn > vel.impact) vel.impact = -vn;
            vel.vx -= pushNx * vn * 1.2;
            vel.vz -= pushNz * vn * 1.2;
          }
        }
      }
    }
    void checked;
    return { x, z };
  }
  function isOnRoad(x, z) {
    const ci = Math.floor(x / CH), cj = Math.floor(z / CH);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const arr = segGrid.get(ck(ci + di, cj + dj));
      if (!arr) continue;
      for (const s of arr) if (segDist(x, z, s.ax, s.az, s.bx, s.bz) <= s.half) return true;
    }
    return false;
  }

  // ── Straßenpunkte, Auftragsorte, Lieferziele ──
  function nearestRoadPoint(x, z) {
    let best = null;
    for (const rd of CITY.roads) {
      if (rd.c === 4) continue;
      for (let i = 1; i < rd.p.length; i++) {
        const a = rd.p[i - 1], b = rd.p[i];
        const pr = segProject(x, z, a[0], a[1], b[0], b[1]);
        if (!best || pr.d < best.d) {
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          best = { x: pr.x, z: pr.z, d: pr.d, name: rd.n || '', dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, w: rd.w };
        }
      }
    }
    return { x: Math.round(best.x * 10) / 10, z: Math.round(best.z * 10) / 10, name: best.name, dx: best.dx, dz: best.dz };
  }
  const SPOT_POS = [
    ['m1', 'courier', -4, -506, 'Rathaus'],
    ['m2', 'race', -114, 249, 'Bahnhof'],
    ['m3', 'speed', 219, -97, 'Ingolstädter Straße'],
    ['m4', 'courier', 143, 234, 'Maybach-Museum'],
    ['m5', 'race', 149, -598, 'Reitstadel'],
    ['m6', 'speed', 312, 185, 'St. Jobst'],
  ];
  const missionSpots = SPOT_POS.map(([id, type, x, z, label]) => {
    const p = nearestRoadPoint(x, z);
    return { id, type, x: p.x, z: p.z, label, street: p.name };
  });
  const DELIV = [[-109, -330], [-150, -470], [-340, -250], [180, 120], [-260, 140], [60, -120], [350, -100], [-350, -420], [100, 400], [-200, 420]];
  const deliveryPoints = DELIV.map(([x, z]) => { const p = nearestRoadPoint(x, z); return { x: p.x, z: p.z }; });

  // Kreuzungen für Zeitrennen: Ecken der benannten Straßen
  const intersections = [];
  {
    const seen = new Set();
    for (const rd of CITY.roads) {
      if (!rd.n || rd.c > 2) continue;
      for (const [x, z] of rd.p) {
        const k = Math.round(x / 7) + '_' + Math.round(z / 7);
        if (seen.has(k)) continue;
        seen.add(k);
        intersections.push({ x, z });
      }
    }
  }

  // ── Energiezellen an den Straßen ──
  const pickups = [];
  {
    const named = CITY.roads.filter((r) => r.n && r.c <= 2);
    const prng = mulberry32(42);
    let guard = 0;
    while (pickups.length < 42 && guard++ < 1200) {
      const rd = named[Math.floor(prng() * named.length)];
      const i = 1 + Math.floor(prng() * (rd.p.length - 1));
      const a = rd.p[i - 1], b = rd.p[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 14) continue;
      const t = 0.15 + prng() * 0.7;
      const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      const off = (rd.w / 2 - 2.2) * (prng() < 0.5 ? -1 : 1);
      const x = a[0] + dx * len * t - dz * off, z = a[1] + dz * len * t + dx * off;
      if (Math.abs(x) > 600 || Math.abs(z) > 600) continue;
      if (Math.hypot(x - 5.5, z - 3.1) < 32) continue; // nicht direkt am Start
      if (pickups.some((p) => Math.hypot(p.x - x, p.z - z) < 38)) continue;
      pickups.push({ x, z });
    }
    const pickupGeo = new THREE.OctahedronGeometry(0.32, 0);
    const pickupMat = new THREE.MeshStandardMaterial({ color: 0xf0a93a, emissive: 0xd88a1a, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 });
    const ringGeo = new THREE.TorusGeometry(0.6, 0.035, 6, 22);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xc98a2a, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.4 });
    pickups.forEach((p, i) => {
      const grp = new THREE.Group();
      const core = new THREE.Mesh(pickupGeo, pickupMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      grp.add(core, ring);
      grp.position.set(p.x, 1.05, p.z);
      scene.add(grp);
      p.id = i; p.mesh = grp; p.collected = false; p.phase = prng() * Math.PI * 2;
    });
  }

  // ── Sprungrampen auf langen Geraden ──
  const ramps = [];
  {
    const RAMP_ROADS = ['Kapuzinerstraße', 'Untere Marktstraße', 'Bockwirtsgasse', 'Viehmarkt', 'Bräugasse', 'Fischergasse'];
    const hazard = hazardTexture();
    const rampMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.6, metalness: 0.3 });
    const rampEdge = new THREE.MeshStandardMaterial({ color: 0xe0b23a, roughness: 0.5, metalness: 0.4 });
    const supMat = new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.6, metalness: 0.5 });
    const L = 13, W = 6.2, H = 3.3;
    for (const nm of RAMP_ROADS) {
      let best = null;
      for (const rd of CITY.roads) {
        if (rd.n !== nm) continue;
        for (let i = 1; i < rd.p.length; i++) {
          const a = rd.p[i - 1], b = rd.p[i];
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (l >= 18 && (!best || l > best.l)) best = { a, b, l };
        }
      }
      if (!best) continue;
      const ux = (best.b[0] - best.a[0]) / best.l, uz = (best.b[1] - best.a[1]) / best.l;
      const yaw = Math.atan2(ux, uz);
      const x = best.a[0] + ux * best.l * 0.5, z = best.a[1] + uz * best.l * 0.5;
      ramps.push({ x, z, yaw, L, W, H });
      const grp = new THREE.Group();
      grp.position.set(x, 0.03, z); grp.rotation.y = yaw;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.32, L + 0.4), rampMat);
      slab.rotation.x = -Math.atan2(H, L); slab.position.set(0, H / 2, L / 2); slab.castShadow = true; slab.receiveShadow = true;
      grp.add(slab);
      const sup = new THREE.Mesh(new THREE.BoxGeometry(W, H - 0.3, 0.6), supMat);
      sup.position.set(0, (H - 0.3) / 2, L - 0.35); sup.castShadow = true; grp.add(sup);
      for (const sx of [-1, 1]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, L + 0.2), rampEdge);
        edge.rotation.x = -Math.atan2(H, L); edge.position.set(sx * (W / 2 - 0.06), H / 2 + 0.16, L / 2);
        grp.add(edge);
      }
      scene.add(grp);
    }
  }

  // ── Kein KI-Verkehr und keine NPCs (Version 4.6): die Straßen gehören dem Spieler. ──
  // Die Autos aus world-traffic.js werden nur noch als parkende Karosserien (makeCarGeos) gebaut.
  const cars = [];
  // NavMesh-Stub: bleibt für die Debug-Anzeige vorhanden, Recast läuft nicht mehr (spart Startzeit und Speicher).
  const nav = { ready: false, error: null, stats: () => ({ tris: 0 }), destroy: () => {} };

  // ── Echte 3D-Spielplätze (OSM leisure=playground) ──
  // Jedes Gerät und jeder Zaunabschnitt wird gegen Fahrbahn und Häuser geprüft; was kollidiert, wird nicht gebaut.
  const pgAudit = [];
  const inWorld = (x, z) => x > LIMIT.xMin + 4 && x < LIMIT.xMax - 4 && z > LIMIT.zMin + 4 && z < LIMIT.zMax - 4;
  const pgOk = (x, z, r) => inWorld(x, z) && roadIndex.carEdge(x, z) >= 0.9 && roadIndex.edge(x, z) >= 0.35 && !nearHouse(x, z, 0.4 + r * 0.2);
  const pgFenceOk = (x, z) => inWorld(x, z) && roadIndex.carEdge(x, z) >= 0.25 && roadIndex.edge(x, z) >= 0.05 && !nearHouse(x, z, 0.15);
  const playgrounds = createPlaygrounds(scene, {
    ok: pgOk, okFence: pgFenceOk,
    audit: (it) => { propAudit.push(it); pgAudit.push(it); },
  });
  const pgStats = playgrounds.userData.stats;

  // ── Korridor Schützenstraße 8 → NORMA: echte Ladenfronten, Straßenschilder, NORMA-Werbeturm ──
  const corridorStats = createCorridor(scene, {});
  if (phys) { phys.setHouses(blds); }

  function update(dt, time, px = 0, pz = 0, camera = null) {
    stream(px, pz);
    atmo.update(dt, camera);
    if (treeLeafMat.userData.sh) treeLeafMat.userData.sh.uniforms.uWind.value = time;
    if (tuftMat.userData.sh) tuftMat.userData.sh.uniforms.uWind.value = time;
    for (const p of pickups) {
      if (p.collected) continue;
      p.mesh.position.y = 1.05 + Math.sin(time * 2.0 + p.phase) * 0.16;
      p.mesh.rotation.y = time * 1.5 + p.phase;
    }
    // Haus-LOD rechnet ab der Kamera: nah = 3D-Modell, fern = Foto
    const cx = camera ? camera.position.x : px, cz = camera ? camera.position.z : pz;
    lodUpdate(cx, cz);
    updateQuads(cx, cz);
  }
  function setAtmosphere(mode, refs, look) { atmo.set(mode, refs, mats, api, look); }

  const api = {
    getColliders, getBoxColliders, resolveCollision, isOnRoad, nearestRoadPoint, stream, streamStats, lodStats,
    cars, pickups, ramps, missionSpots, deliveryPoints, intersections, landmarks: famous,
    blds, areas, roads: CITY.roads, pois: CITY.pois, waters: CITY.waters, rails: CITY.rails, mats,
    update, setAtmosphere, districtOf, geoAt, nav, phys, playgrounds: PG_SITES, playgroundStats: pgStats, corridorStats, propStats,
    roadIndex, plazaSites: plazas,
    // Prüfung: alle gesetzten Möbel und Spielgeräte gegen die Fahrbahnkanten (muss 0 Verstöße liefern)
    layoutAudit: () => ({ props: propAudit.length, violations: auditProps(roadIndex, propAudit), fountains: plazas, crosswalks: crossCount, playgrounds: pgStats }),
    // Prüfung der Spielplätze: kein Gerät und kein Zaun auf Fahrbahn oder im Haus (muss 0 Verstöße liefern)
    playgroundAudit: () => ({ stats: pgStats, violations: auditProps(roadIndex, pgAudit) }),
    limit: WORLD_LIMIT,
    // Entsorgung: Häuser-Modelle freigeben (Degradations-Check)
    dispose: () => { for (const m of models.values()) disposeNearModel(m); models.clear(); },
    sunOffset: new THREE.Vector3(0, 140, 0), sunDir: new THREE.Vector3(0, 1, 0), baseBloom: 0.1, mode: 'abend',
  };
  return api;
}
