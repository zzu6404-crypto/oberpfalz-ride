// Oberpfalz Ride – Foto-Backofen: rendert jedes echte Haus einmal als Foto in ein Atlas-Bild.
// Tag: Farbe + Licht. Nacht: nur die erleuchteten Fenster (wird im Spiel additiv darüber gelegt).
// Läuft im Entwicklungsbrowser (bake.html) und speichert die Dateien über /__bake/save.
import * as THREE from 'three';
import { RAW } from './city-data.js';
import { decodeCity } from './world-util.js';
import { ensureBuilding, photoFrame } from './building-look.js';
import { makeBuildingGeometry, makeWallMaterial } from './building-model.js';

const PAGE = 2048;
const PPM = 4.5;
const NPPM = 2.25;
const GAP = 2;
const DAY_Q = 0.86;
const NIGHT_Q = 0.8;

const logEl = document.getElementById('log');
function log(msg) { logEl.textContent = msg; console.log(msg); }

const B = decodeCity(RAW).blds;
B.forEach((b, i) => { b.id = i; ensureBuilding(b); });

const glCanvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = true;
renderer.setScissorTest(true);

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
camera.up.set(0, 1, 0);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8d9096, 1.1);
const amb = new THREE.AmbientLight(0xffffff, 0.25);
const sun = new THREE.DirectionalLight(0xfff3e2, 1.7);
scene.add(hemi, amb, sun, sun.target);
const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.25 });
const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

let state = null;

function mustCanvas(w, h, black) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (black) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
  return { c, g };
}

function pack(items) {
  const sorted = items.slice().sort((a, b) => (b.h - a.h) || (a.idx - b.idx));
  const place = new Array(items.length);
  let page = 0, x = GAP, y = GAP, shelfH = 0, used = 0;
  for (const it of sorted) {
    if (x + it.w + GAP > PAGE) { x = GAP; y += shelfH + GAP; shelfH = 0; }
    if (y + it.h + GAP > PAGE) { page++; x = GAP; y = GAP; shelfH = 0; }
    if (x + it.w + GAP > PAGE || it.h + 2 * GAP > PAGE) throw new Error(`Kachel zu groß: ${it.w}x${it.h}`);
    place[it.idx] = { page, x, y, w: it.w, h: it.h };
    x += it.w + GAP; if (it.h > shelfH) shelfH = it.h;
    used++;
  }
  return { place, pages: page + 1, used };
}

function prepare() {
  const dayItems = [], nightItems = [];
  let maxW = 16, maxH = 16, tot = 0, ntot = 0;
  for (let i = 0; i < B.length; i++) {
    const f = photoFrame(B[i], PPM);
    const nf = photoFrame(B[i], NPPM);
    dayItems.push({ idx: i, w: f.wpx, h: f.hpx });
    nightItems.push({ idx: i, w: nf.wpx, h: nf.hpx });
    if (f.wpx > maxW) maxW = f.wpx; if (f.hpx > maxH) maxH = f.hpx;
    tot += f.wpx * f.hpx; ntot += nf.wpx * nf.hpx;
  }
  const dp = pack(dayItems), np = pack(nightItems);
  const dayPages = [], nightPages = [], dayCtx = [], nightCtx = [];
  for (let p = 0; p < dp.pages; p++) { const pc = mustCanvas(PAGE, PAGE, false); dayPages.push(pc.c); dayCtx.push(pc.g); }
  for (let p = 0; p < np.pages; p++) { const pc = mustCanvas(PAGE, PAGE, true); nightPages.push(pc.c); nightCtx.push(pc.g); }
  state = { dayPlace: dp.place, nightPlace: np.place, dayPages, nightPages, dayCtx, nightCtx, rendered: new Set(), ms: 0 };
  renderer.setSize(maxW, maxH, false);
  renderer.setViewport(0, 0, maxW, maxH);
  renderer.setScissor(0, 0, maxW, maxH);
  const res = { count: B.length, dayPages: dp.pages, nightPages: np.pages, ppm: PPM, nppm: NPPM, totalPx: tot, nightPx: ntot, maxTile: [maxW, maxH] };
  log(`Vorbereitet: ${JSON.stringify(res)}`);
  return res;
}

function renderOne(i) {
  const b = B[i];
  const f = photoFrame(b, PPM);
  const nf = photoFrame(b, NPPM);
  const geo = makeBuildingGeometry(b);
  const mat = makeWallMaterial(b, 128, 64, 0.0, 2);
  const walls = new THREE.Mesh(geo.walls, mat);
  const trim = new THREE.Mesh(geo.trim, trimMat);
  const group = new THREE.Group();
  group.add(walls, trim);
  scene.add(group);
  const dpl = state.dayPlace[i], npl = state.nightPlace[i];

  // ── Tag: Farbe, Licht von schräg vorn oben ──
  camera.position.set(f.camX, f.camY, f.camZ);
  camera.lookAt(f.tx, 0, f.tz);
  camera.left = f.left; camera.right = f.right; camera.top = f.top; camera.bottom = f.bottom;
  camera.near = 1; camera.far = 900; camera.updateProjectionMatrix();
  const dhx = f.camX - f.tx, dhz = f.camZ - f.tz, dhl = Math.hypot(dhx, dhz) || 1;
  sun.position.set(f.tx - f.R[0] * 40 - (dhx / dhl) * 55, 85, f.tz - f.R[2] * 40 - (dhz / dhl) * 55);
  sun.target.position.set(f.tx, 3, f.tz); sun.target.updateMatrixWorld();
  renderer.setClearColor(0x000000, 0);
  renderer.setViewport(0, 0, f.wpx, f.hpx); renderer.setScissor(0, 0, f.wpx, f.hpx);
  renderer.render(scene, camera);
  state.dayCtx[dpl.page].drawImage(glCanvas, 0, glCanvas.height - f.hpx, f.wpx, f.hpx, dpl.x, dpl.y, f.wpx, f.hpx);

  // ── Nacht: nur Fenster leuchten ──
  camera.left = nf.left; camera.right = nf.right; camera.top = nf.top; camera.bottom = nf.bottom;
  camera.updateProjectionMatrix();
  mat.color.setRGB(0, 0, 0);
  mat.emissiveIntensity = 1;
  trim.material = blackMat;
  renderer.setClearColor(0x000000, 1);
  renderer.setViewport(0, 0, nf.wpx, nf.hpx); renderer.setScissor(0, 0, nf.wpx, nf.hpx);
  renderer.render(scene, camera);
  state.nightCtx[npl.page].drawImage(glCanvas, 0, glCanvas.height - nf.hpx, nf.wpx, nf.hpx, npl.x, npl.y, nf.wpx, nf.hpx);

  scene.remove(group);
  geo.walls.dispose(); geo.trim.dispose();
  mat.map.dispose(); mat.emissiveMap.dispose(); mat.dispose();
}

function renderRange(start, end) {
  if (!state) throw new Error('erst prepare()');
  const t0 = performance.now();
  let n = 0;
  for (let i = start; i < end; i++) { renderOne(i); state.rendered.add(i); n++; }
  const dt = performance.now() - t0;
  state.ms += dt;
  const res = { start, end, done: state.rendered.size, count: B.length, ms: Math.round(dt), totalMs: Math.round(state.ms) };
  log(`Gerendert ${res.done}/${res.count} · ${res.ms} ms für ${n} Häuser`);
  return res;
}

function renderList(list) {
  if (!state) throw new Error('erst prepare()');
  const t0 = performance.now();
  for (const i of list) { renderOne(i); state.rendered.add(i); }
  const dt = performance.now() - t0;
  state.ms += dt;
  log(`Gerendert ${state.rendered.size}/${B.length} · ${Math.round(dt)} ms für ${list.length} Häuser`);
  return { done: state.rendered.size, count: B.length, ms: Math.round(dt) };
}

function showPreview(indices, scale = 3) {
  const H = indices.length ? photoFrame(B[indices[0]], PPM) : null;
  void H;
  const tiles = indices.map((i) => ({ i, f: photoFrame(B[i], PPM), nf: photoFrame(B[i], NPPM) }));
  const maxRowW = 1500;
  // Zeilen legen
  const rows = []; let row = [], w = 0;
  for (const t of tiles) {
    const tw = Math.max(t.f.wpx * scale, t.nf.wpx * scale) + 8;
    if (row.length && w + tw > maxRowW) { rows.push(row); row = []; w = 0; }
    row.push(t); w += tw;
  }
  if (row.length) rows.push(row);
  let totalH = 8;
  for (const r of rows) {
    let rw = 8, rh = 0;
    for (const t of r) { rw += Math.max(t.f.wpx, t.nf.wpx) * scale + 8; rh = Math.max(rh, t.f.hpx * scale + t.nf.hpx * scale + 14); }
    r.w = rw; r.h = rh; totalH += rh + 8;
  }
  const cv = document.getElementById('montage');
  cv.width = maxRowW; cv.height = totalH;
  const g = cv.getContext('2d');
  g.fillStyle = '#aeb6bc'; g.fillRect(0, 0, cv.width, cv.height);
  let y = 8;
  for (const r of rows) {
    let x = 8;
    for (const t of r) {
      const dp = state.dayPlace[t.i];
      g.imageSmoothingEnabled = true;
      g.drawImage(state.dayPages[dp.page], dp.x, dp.y, dp.w, dp.h, x, y, t.f.wpx * scale, t.f.hpx * scale);
      const np = state.nightPlace[t.i];
      g.fillStyle = '#000';
      g.fillRect(x, y + t.f.hpx * scale + 4, t.nf.wpx * scale, t.nf.hpx * scale);
      g.drawImage(state.nightPages[np.page], np.x, np.y, np.w, np.h, x, y + t.f.hpx * scale + 4, t.nf.wpx * scale, t.nf.hpx * scale);
      x += Math.max(t.f.wpx, t.nf.wpx) * scale + 8;
    }
    y += r.h + 8;
  }
  return { tiles: tiles.length, w: cv.width, h: cv.height };
}

async function post(name, blob) {
  const r = await fetch('/__bake/save?name=' + encodeURIComponent(name), { method: 'POST', body: blob });
  if (!r.ok) throw new Error(`Speichern fehlgeschlagen: ${name} (${r.status})`);
  return r.text();
}

function buildManifest() {
  const rows = [];
  for (let i = 0; i < B.length; i++) {
    const f = photoFrame(B[i], PPM);
    const dp = state.dayPlace[i], np = state.nightPlace[i];
    rows.push([dp.page, dp.x, dp.y, dp.w, dp.h, Math.round(f.ox * 100), Math.round(f.oz * 100), np.page, np.x, np.y, np.w, np.h, Math.round((B[i].maxY + 0.15) * 100)]);
  }
  return '// Oberpfalz Ride – Fotos der echten Häuser (erzeugt von game/src/bake.js, nicht von Hand ändern).\n' +
    '// Pro Haus: [Tag-Seite, x, y, w, h (Atlas-Pixel), Versatz x, z (cm), Nacht-Seite, nx, ny, nw, nh, echte Hoehe (cm)].\n' +
    `export const PPM = ${PPM};\n` +
    `export const NPPM = ${NPPM};\n` +
    `export const IMP = ${JSON.stringify(rows)};\n`;
}

async function finish() {
  if (!state) throw new Error('erst prepare()');
  if (state.rendered.size !== B.length) throw new Error(`noch nicht fertig: ${state.rendered.size}/${B.length}`);
  const files = [];
  const toBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
  for (let p = 0; p < state.dayPages.length; p++) {
    const blob = await toBlob(state.dayPages[p], 'image/webp', DAY_Q);
    const name = `atlas-${String(p).padStart(3, '0')}.webp`;
    await post(name, blob); files.push([name, blob.size]);
  }
  for (let p = 0; p < state.nightPages.length; p++) {
    const blob = await toBlob(state.nightPages[p], 'image/webp', NIGHT_Q);
    const name = `night-${String(p).padStart(3, '0')}.webp`;
    await post(name, blob); files.push([name, blob.size]);
  }
  const man = buildManifest();
  await post('impostor-data.js', new Blob([man], { type: 'text/plain' }));
  files.push(['impostor-data.js', man.length]);
  const res = { files, bytes: files.reduce((s, f) => s + f[1], 0) };
  log('Fertig: ' + JSON.stringify(res));
  return res;
}

window.__bake = {
  count: B.length,
  prepare,
  renderRange,
  renderList,
  showPreview,
  finish,
  info: () => (state ? { done: state.rendered.size, dayPages: state.dayPages.length, nightPages: state.nightPages.length } : null),
  find: (q) => B.map((b, i) => ({ i, n: b.n || b.a || '', st: b.st, h: +b.maxY.toFixed(1), x: Math.round(b.cx), z: Math.round(b.cz) })).filter((r) => r.n.toLowerCase().includes(String(q).toLowerCase())).slice(0, 30),
  log,
};
log(`Bake-Seite bereit: ${B.length} Häuser. Fenster.__bake bereit.`);
