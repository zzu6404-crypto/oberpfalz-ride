// OBERPFALZ RIDE – Welt: Neumarkt in der Oberpfalz rund um die Schützenstraße 8.
// Der Stadtplan kommt aus game/src/city-data.js (OpenStreetMap, ODbL 1.0).
// Häuser, Straßen, Parks und Laternen werden in 80-m-Kacheln gebaut. Nur Kacheln rund um den Spieler
// liegen in der Szene (Streaming). Weit entfernte Kacheln fliegen aus der Szene, alte werden entsorgt.
import * as THREE from 'three';
import { RAW } from './city-data.js';
import { mulberry32, LIMIT, segDist, segProject, decodeCity } from './world-util.js';
import { radialTexture } from './models.js';
import { asphaltTexture, hazardTexture } from './world-tex.js';
import { facadeTextures } from './facades.js';
import { createAtmosphere } from './world-atmo.js';
import { createTraffic } from './world-traffic.js';

export { LIMIT };
export const CITY = decodeCity(RAW);
export const GEO = { lat0: CITY.lat0, lon0: CITY.lon0, mx: 111320 * Math.cos((CITY.lat0 * Math.PI) / 180), mz: 110540 };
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
  park: 0x3f5d33, forest: 0x35502c, green: 0x486338, sport: 0x4d6a44, cemetery: 0x4b5b40,
  field: 0x5d6a44, parking: 0x4a4e54, water: 0x2d5570,
};
const FAMOUS_NAMES = new Set([
  'Rathaus', 'Münster St. Johannes', 'Hofkirche', 'Reitstadel', 'Pfalzgrafenschloß', 'Pulverturm',
  'Stadtmuseum', 'Museum für historische Maybach-Fahrzeuge', 'Klostertor', 'Finanzamt Neumarkt',
  'St. Jobst', 'Christuskirche', 'Neumarkter Brauereimuseum', 'Stadtbibliothek Neumarkt', 'Stadtpark',
]);

// ── Geometrie-Puffer ──────────────────────────────────────────────────
function newBuf() { return { p: [], n: [], u: [], c: [] }; }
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
export function createWorld(scene) {
  const rng = mulberry32(20261226);
  const buckets = { b: new Map(), r: new Map(), j: new Map(), a: new Map(), l: new Map() };
  const push = (map, key, val) => { let arr = map.get(key); if (!arr) { arr = []; map.set(key, arr); } arr.push(val); };
  const cellKey = (x, z) => ck(Math.floor(x / CH), Math.floor(z / CH));

  // ── Gebäude vorbereiten ──
  const blds = CITY.blds.map((b) => {
    let sx = 0, sz = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of b.p) { sx += x; sz += z; if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
    return { ...b, n: b.n || '', cx: sx / b.p.length, cz: sz / b.p.length, minX, maxX, minZ, maxZ, area: Math.abs(polyArea(b.p)) };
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
  const lampSpots = [];
  for (const rd of CITY.roads) {
    for (let i = 1; i < rd.p.length; i++) {
      const [ax, az] = rd.p[i - 1], [bx, bz] = rd.p[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.4) continue;
      const seg = { ax, az, bx, bz, w: rd.w, c: rd.c, n: rd.n, len };
      push(buckets.r, cellKey((ax + bx) / 2, (az + bz) / 2), seg);
      const gseg = { ax, az, bx, bz, half: rd.w / 2 + 2.6 };
      const i0 = Math.floor((Math.min(ax, bx) - gseg.half) / CH), i1 = Math.floor((Math.max(ax, bx) + gseg.half) / CH);
      const j0 = Math.floor((Math.min(az, bz) - gseg.half) / CH), j1 = Math.floor((Math.max(az, bz) + gseg.half) / CH);
      for (let ci = i0; ci <= i1; ci++) for (let cj = j0; cj <= j1; cj++) push(segGrid, ck(ci, cj), gseg);
      // Laternen an Haupt- und Wohnstraßen
      if (rd.c <= 2) {
        let side = 1;
        for (let t = Math.min(len * 0.5, 11); t < len - 3; t += 34) {
          const dx = (bx - ax) / len, dz = (bz - az) / len;
          const px = ax + dx * t, pz = az + dz * t;
          const off = rd.w / 2 + 1.4;
          const lx = px - dz * off * side, lz = pz + dx * off * side;
          const hx = px - dz * (off - 2.1) * side, hz = pz + dx * (off - 2.1) * side;
          push(buckets.l, cellKey(lx, lz), { x: lx, z: lz, hx, hz });
          lampSpots.push({ x: hx, z: hz });
          side = -side;
        }
      }
    }
    // Kreuzungspunkte (Straßenecken) für saubere Asphaltflächen
    for (const [x, z] of rd.p) {
      const nk = Math.round(x * 2) + '_' + Math.round(z * 2);
      const prev = nodeTiles.get(nk);
      if (prev) { prev.w = Math.max(prev.w, rd.w); continue; }
      const nd = { x, z, w: rd.w };
      nodeTiles.set(nk, nd);
      push(buckets.j, cellKey(x, z), nd);
    }
  }
  void roadTiles;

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
  const FT = facadeTextures();
  const facadeMat = (t) => new THREE.MeshStandardMaterial({
    map: t.map, emissiveMap: t.emissive, emissive: 0xffffff, emissiveIntensity: 0.5,
    vertexColors: true, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.22,
  });
  const wallH = facadeMat(FT.h), wallM = facadeMat(FT.m), wallC = facadeMat(FT.c);
  const wallPlain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.15 });
  const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.03, envMapIntensity: 0.3 });
  const asphaltTex = asphaltTexture();
  const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, vertexColors: true, roughness: 0.93, metalness: 0.02, envMapIntensity: 0.35 });
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const markMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45, envMapIntensity: 0.6 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffdc9e, emissiveIntensity: 0.2, roughness: 0.4, metalness: 0.1 });
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 0.95 });
  const treeLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0.2 });
  const treeTrunkGeo = new THREE.CylinderGeometry(0.14, 0.25, 3.6, 7); treeTrunkGeo.translate(0, 1.8, 0);
  const treeLeafGeo = new THREE.IcosahedronGeometry(1, 1);
  const TREE_GREENS = [0x4f6b3a, 0x5c7a44, 0x47603a, 0x667f4c];

  // ── Statischer Untergrund: Außenland, Stadtboden, Hügel, Wasser, Bahn ──
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200), new THREE.MeshStandardMaterial({ color: 0x7f8a66, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.09; outer.receiveShadow = true; scene.add(outer);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x3d3f3b, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.03; floor.receiveShadow = true; scene.add(floor);
  {
    const hillGeo = new THREE.SphereGeometry(1, 16, 10);
    const hillMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const N = 24;
    const hills = new THREE.InstancedMesh(hillGeo, hillMat, N);
    const d = new THREE.Object3D();
    const cols = [0x4f6a44, 0x5b764c, 0x48603e, 0x647e55];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + rng() * 0.18, r = 880 + rng() * 420;
      d.position.set(Math.cos(a) * r, -10, Math.sin(a) * r);
      d.scale.set(220 + rng() * 200, 50 + rng() * 80, 200 + rng() * 180);
      d.rotation.set(0, rng() * 3, 0); d.updateMatrix();
      hills.setMatrixAt(i, d.matrix);
      hills.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    hills.instanceMatrix.needsUpdate = true;
    if (hills.instanceColor) hills.instanceColor.needsUpdate = true;
    hills.frustumCulled = false;
    scene.add(hills);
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
  const atmo = createAtmosphere(scene, rng);
  const mats = { lampMat, poolMat, oldMat: wallH, modernMat: wallM, wallMats: [wallH, wallM, wallC], shopMat: new THREE.MeshStandardMaterial(), signMat: new THREE.MeshBasicMaterial() };

  // ── Kachel bauen ──
  // ── Echte Häuser (LoD2 Bayern): Wände mit Fassadentextur, Dächer mit der Farbe aus dem Luftbild ──
  const BAY = { h: 2.6, k: 2.9, m: 3.2, c: 4.0, s: 3.2 };
  const STOREY = { h: 3.0, k: 3.3, m: 3.05, c: 3.6, s: 3.0 };
  function wallNormal(pts) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], c = pts[(i + 1) % pts.length];
      nx += (a[1] - c[1]) * (a[2] + c[2]);
      ny += (a[2] - c[2]) * (a[0] + c[0]);
      nz += (a[0] - c[0]) * (a[1] + c[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  }
  function addWall(B, pts, bx, bz, rgb, st, uOff) {
    const n = wallNormal(pts);
    let mx = 0, mz = 0;
    for (const p of pts) { mx += p[0]; mz += p[2]; }
    mx /= pts.length; mz /= pts.length;
    let nx = n[0], ny = n[1], nz = n[2];
    if (nx * (mx - bx) + nz * (mz - bz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const plain = st === 's';
    // Waagrechte Richtung entlang der Wand (für die Fensterachsen)
    let dirX = 1, dirZ = 0, best = 0;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[j][0] - pts[i][0], dz = pts[j][2] - pts[i][2], l2 = dx * dx + dz * dz;
      if (l2 > best) { best = l2; const l = Math.sqrt(l2); dirX = dx / l; dirZ = dz / l; }
    }
    let p0 = 1e9;
    for (const p of pts) { const t = p[0] * dirX + p[2] * dirZ; if (t < p0) p0 = t; }
    const bay = BAY[st] || 3.0, stH = STOREY[st] || 3.0;
    const uvh = pts.map((p) => {
      const u = p[0] * dirX + p[2] * dirZ - p0, v = p[1];
      return [u, v, plain ? 0 : (u / bay + uOff) / 4, plain ? 0 : v / (stH * 4)];
    });
    const contour = uvh.map((q) => new THREE.Vector2(q[0], q[1]));
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
    for (const [i, j, k] of tris) {
      const a = pts[i], b = pts[j], c = pts[k];
      addTri(B, [a[0], a[1], a[2]], [b[0], b[1], b[2]], [c[0], c[1], c[2]], nx, ny, nz,
        [[uvh[i][2], uvh[i][3]], [uvh[j][2], uvh[j][3]], [uvh[k][2], uvh[k][3]]], rgb);
    }
  }
  function addRoof(B, pts, rgb) {
    let nx = 0, ny = 0, nz = 0;
    const [x0, y0, z0] = pts[0];
    for (let i = 1; i + 1 < pts.length; i++) {
      const ux = pts[i][0] - x0, uy = pts[i][1] - y0, uz = pts[i][2] - z0;
      const vx = pts[i + 1][0] - x0, vy = pts[i + 1][1] - y0, vz = pts[i + 1][2] - z0;
      nx += uy * vz - uz * vy; ny += uz * vx - ux * vz; nz += ux * vy - uy * vx;
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const contour = pts.map((p) => new THREE.Vector2(p[0], p[2]));
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
    for (const [i, j, k] of tris) {
      const a = pts[i], b = pts[j], c = pts[k];
      addTri(B, [a[0], a[1], a[2]], [b[0], b[1], b[2]], [c[0], c[1], c[2]], nx, ny, nz, [[0, 0], [0, 0], [0, 0]], rgb);
    }
  }
  function addBuilding(b, bufs) {
    const st = b.st || 'h';
    const rgb = hexRgb(b.col);
    const B = st === 'h' || st === 'k' ? bufs.wH : st === 'm' ? bufs.wM : st === 'c' ? bufs.wC : bufs.wS;
    const hh = ((Math.round(b.cx * 7) * 73856093) ^ (Math.round(b.cz * 5) * 19349663)) >>> 0;
    const uOff = hh % 4;
    for (const poly of b.walls) addWall(B, poly, b.cx, b.cz, rgb, st, uOff);
    const rrgb = hexRgb(b.rcol);
    for (const poly of b.roofs) addRoof(bufs.r, poly, rrgb);
  }
  function addRibbon(B, ax, az, bx, bz, width, y, hex, uvPlanar) {
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (-(bz - az) / len) * width / 2, nz = ((bx - ax) / len) * width / 2;
    const c1 = [ax + nx, y, az + nz], c2 = [bx + nx, y, bz + nz], c3 = [bx - nx, y, bz - nz], c4 = [ax - nx, y, az - nz];
    const uvs = uvPlanar ? [[c1[0] / 8, c1[2] / 8], [c2[0] / 8, c2[2] / 8], [c3[0] / 8, c3[2] / 8], [c4[0] / 8, c4[2] / 8]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
    addQuad(B, c1, c2, c3, c4, 0, 1, 0, uvs, hexRgb(hex));
  }
  function addDisk(B, x, z, rad, y, hex) {
    const rgb = hexRgb(hex), N = 12;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * rad, y, z + Math.sin(a0) * rad], p1 = [x + Math.cos(a1) * rad, y, z + Math.sin(a1) * rad];
      addTri(B, [x, y, z], p0, p1, 0, 1, 0, [[x / 8, z / 8], [p0[0] / 8, p0[2] / 8], [p1[0] / 8, p1[2] / 8]], rgb);
    }
  }

  function buildChunk(ci, cj) {
    const key = ck(ci, cj);
    const bufs = { wH: newBuf(), wM: newBuf(), wC: newBuf(), wS: newBuf(), r: newBuf() };
    const Br = bufs.r, Bd = newBuf(), Bs = newBuf(), Bk = newBuf(), Bp = newBuf(), Bl = newBuf();
    // Häuser
    for (const b of buckets.b.get(key) || []) addBuilding(b, bufs);
    // Straßen
    for (const sg of buckets.r.get(key) || []) {
      addRibbon(Bd, sg.ax, sg.az, sg.bx, sg.bz, sg.w + 3.2, 0.012, 0x6d6a63, false);
      addRibbon(Bs, sg.ax, sg.az, sg.bx, sg.bz, sg.w, 0.026, 0xffffff, true);
      if (sg.c <= 2 && sg.w >= 7 && sg.len > 10) {
        const ux = (sg.bx - sg.ax) / sg.len, uz = (sg.bz - sg.az) / sg.len;
        for (let t = 5; t + 3.2 < sg.len - 4; t += 9) {
          const cx = sg.ax + ux * (t + 1.6), cz = sg.az + uz * (t + 1.6);
          const hx = ux * 1.6, hz = uz * 1.6, px = -uz * 0.09, pz = ux * 0.09;
          const rgb = hexRgb(0xd6d3ca);
          addQuad(Bk, [cx - hx + px, 0.034, cz - hz + pz], [cx + hx + px, 0.034, cz + hz + pz], [cx + hx - px, 0.034, cz + hz - pz], [cx - hx - px, 0.034, cz - hz - pz], 0, 1, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], rgb);
        }
      }
    }
    for (const nd of buckets.j.get(key) || []) addDisk(Bs, nd.x, nd.z, nd.w / 2 + 0.35, 0.03, 0xffffff);
    // Flächen (Parks, Sport, Parkplätze, Friedhof) + Bäume
    const treeSpots = [];
    const trng = mulberry32(((ci + 512) * 73856093) ^ ((cj + 512) * 19349663));
    for (const a of buckets.a.get(key) || []) {
      const rgb = hexRgb(AREA_COL[a.k] || 0x486338);
      const contour = a.p.map(([x, z]) => new THREE.Vector2(x, z));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      for (const [i, j, k] of tris) addTri(Bd, [a.p[i][0], 0.014, a.p[i][1]], [a.p[j][0], 0.014, a.p[j][1]], [a.p[k][0], 0.014, a.p[k][1]], 0, 1, 0, [[0, 0], [0, 0], [0, 0]], rgb);
      if (a.k === 'park' || a.k === 'forest' || a.k === 'green' || a.k === 'field' || a.k === 'cemetery') {
        const count = Math.min(18, Math.max(2, Math.round(a.area / 170)));
        for (let n = 0, tries = 0; n < count && tries < count * 8; tries++) {
          const x = a.minX + trng() * (a.maxX - a.minX), z = a.minZ + trng() * (a.maxZ - a.minZ);
          if (!pointInPoly(x, z, a.p)) continue;
          treeSpots.push({ x, z, s: 0.8 + trng() * 0.7 });
          n++;
        }
      }
    }
    // Laternen
    for (const l of buckets.l.get(key) || []) {
      addBox(Bp, l.x, 4.3, l.z, 0.22, 8.6, 0.22, 0x34383d);
      addBox(Bp, (l.x + l.hx) / 2, 8.56, (l.z + l.hz) / 2, 0.16, 0.14, 0.16, 0x34383d);
      const ax = Math.abs(l.hx - l.x), az = Math.abs(l.hz - l.z);
      addBox(Bp, (l.x + l.hx) / 2, 8.56, (l.z + l.hz) / 2, Math.max(0.18, ax), 0.14, Math.max(0.18, az), 0x34383d);
      addBox(Bl, l.hx, 8.42, l.hz, 0.55, 0.18, 0.55, 0xffffff);
    }
    const group = new THREE.Group();
    const addMesh = (B, mat, cast) => {
      if (!B.p.length) return;
      const m = new THREE.Mesh(geomFromBuf(B), mat);
      m.castShadow = !!cast; m.receiveShadow = true;
      group.add(m);
    };
    addMesh(bufs.wH, wallH, true);
    addMesh(bufs.wM, wallM, true);
    addMesh(bufs.wC, wallC, true);
    addMesh(bufs.wS, wallPlain, true);
    addMesh(Br, roofMat, true);
    addMesh(Bd, groundMat, false);
    addMesh(Bs, roadMat, false);
    addMesh(Bk, markMat, false);
    addMesh(Bp, propMat, true);
    addMesh(Bl, lampMat, false);
    if (treeSpots.length) {
      const trunks = new THREE.InstancedMesh(treeTrunkGeo, treeTrunkMat, treeSpots.length);
      const leaves = new THREE.InstancedMesh(treeLeafGeo, treeLeafMat, treeSpots.length * 3);
      trunks.castShadow = true; leaves.castShadow = true;
      const d = new THREE.Object3D(); const c = new THREE.Color();
      treeSpots.forEach((t, i) => {
        d.position.set(t.x, 0.02, t.z); d.rotation.set(0, 0, 0); d.scale.set(t.s, t.s, t.s); d.updateMatrix();
        trunks.setMatrixAt(i, d.matrix);
        const base = TREE_GREENS[Math.floor(trng() * TREE_GREENS.length)];
        const blobs = [[0, 4.7, 0, 1.8, 1.35, 1.8], [1.0, 3.8, 0.5, 1.15, 0.9, 1.15], [-0.9, 4.0, -0.5, 1.1, 0.85, 1.1]];
        for (let b = 0; b < 3; b++) {
          const [ox, oy, oz, sx, sy, sz] = blobs[b];
          d.position.set(t.x + ox * t.s, oy * t.s, t.z + oz * t.s); d.rotation.set(0, t.x + b, 0); d.scale.set(sx * t.s, sy * t.s, sz * t.s); d.updateMatrix();
          leaves.setMatrixAt(i * 3 + b, d.matrix);
          c.setHex(base).offsetHSL(0, 0, (b - 1) * 0.02);
          leaves.setColorAt(i * 3 + b, c);
        }
      });
      trunks.computeBoundingSphere(); leaves.computeBoundingSphere();
      if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
      group.add(trunks, leaves);
    }
    return group;
  }

  const hasContent = (key) => buckets.b.has(key) || buckets.r.has(key) || buckets.j.has(key) || buckets.a.has(key) || buckets.l.has(key);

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
    for (const key of [...active]) {
      if (wantSet.has(key)) continue;
      const c = chunks.get(key);
      if (c && c.group) scene.remove(c.group);
      active.delete(key);
    }
    for (const key of want) {
      if (active.has(key)) continue;
      let c = chunks.get(key);
      if (!c) {
        const [a, b] = key.split(',').map(Number);
        c = { ci: a, cj: b, group: buildChunk(a, b) };
        chunks.set(key, c);
      }
      if (c.group) { scene.add(c.group); active.add(key); }
    }
    // Speicher begrenzen: die am weitesten entfernten, nicht sichtbaren Kacheln entsorgen
    if (chunks.size > CACHE_MAX) {
      const idle = [...chunks.entries()].filter(([key]) => !active.has(key))
        .sort((a, b) => Math.hypot((b[1].ci + 0.5) * CH - px, (b[1].cj + 0.5) * CH - pz) - Math.hypot((a[1].ci + 0.5) * CH - px, (a[1].cj + 0.5) * CH - pz));
      let n = chunks.size - CACHE_MAX;
      for (const [key, c] of idle) {
        if (n-- <= 0) break;
        if (c.group) { scene.remove(c.group); c.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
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

  // ── Verkehr ──
  const routes = [];
  for (const rd of CITY.roads) {
    if (!rd.n || rd.c > 2 || rd.p.length < 2) continue;
    const cum = [0]; let len = 0;
    for (let i = 1; i < rd.p.length; i++) { len += Math.hypot(rd.p[i][0] - rd.p[i - 1][0], rd.p[i][1] - rd.p[i - 1][1]); cum.push(len); }
    if (len > 110) routes.push({ pts: rd.p, cum, len });
  }
  const { cars, updateTraffic } = createTraffic(scene, routes, mulberry32(77));

  function update(dt, time, px = 0, pz = 0) {
    stream(px, pz);
    updateTraffic(dt);
    atmo.update(dt);
    for (const p of pickups) {
      if (p.collected) continue;
      p.mesh.position.y = 1.05 + Math.sin(time * 2.0 + p.phase) * 0.16;
      p.mesh.rotation.y = time * 1.5 + p.phase;
    }
  }
  function setAtmosphere(mode, refs) { atmo.set(mode, refs, mats, api); }

  const api = {
    getColliders, getBoxColliders, resolveCollision, isOnRoad, nearestRoadPoint, stream, streamStats,
    cars, pickups, ramps, missionSpots, deliveryPoints, intersections, landmarks: famous,
    blds, areas, roads: CITY.roads, pois: CITY.pois, waters: CITY.waters, rails: CITY.rails,
    update, setAtmosphere, districtOf, geoAt,
    sunOffset: new THREE.Vector3(0, 140, 0), sunDir: new THREE.Vector3(0, 1, 0), baseBloom: 0.1, mode: 'abend',
  };
  return api;
}
