// Oberpfalz Ride – prozedurale Materialkarten (Material-Maker-Prinzip, offline im Browser erzeugt).
// Jede Karte entsteht wie ein Material-Maker-Graph: Rauschen → Maske → Farb-/Höhenwert.
// Kein externes Bild, kein Download. Muster sind kachelbar (periodisches Rauschen).
import * as THREE from 'three';

function noiseField(n, period, seed) {
  const out = new Float32Array(n * n);
  let s = (seed >>> 0) || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const grid = [];
  for (let i = 0; i < period * period; i++) grid.push(rnd());
  const g = (x, y) => grid[((y % period + period) % period) * period + ((x % period + period) % period)];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * period, fy = (y / n) * period;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g(x0, y0), b = g(x0 + 1, y0), c = g(x0, y0 + 1), d = g(x0 + 1, y0 + 1);
      out[y * n + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}
function fbm(n, basePeriod, octaves, seed) {
  const out = new Float32Array(n * n);
  let amp = 1, sum = 0, p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    const f = noiseField(n, p, seed + o * 131);
    for (let i = 0; i < out.length; i++) out[i] += f[i] * amp;
    sum += amp; amp *= 0.5; p *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
function canvasOf(n, fill) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const img = g.createImageData(n, n);
  fill(img.data, n);
  g.putImageData(img, 0, 0);
  return c;
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Normal Map aus einer Höhenkarte (Sobel-ähnlicher Gradient, kachelbar).
// Tangentenraum: +X nach rechts, +Y nach oben (Three.js-Konvention), Z zeigt aus der Fläche.
function normalFromHeight(heightCanvas, strength = 2.0) {
  const S = heightCanvas.width, H = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, S, H).data;
  const out = document.createElement('canvas'); out.width = S; out.height = H;
  const g = out.getContext('2d');
  const img = g.createImageData(S, H);
  const h = (x, y) => src[((((y % H) + H) % H) * S + (((x % S) + S) % S)) * 4] / 255;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      let nx = -dx, ny = dy, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const o = (y * S + x) * 4;
      img.data[o] = (nx * 0.5 + 0.5) * 255;
      img.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Asphalt: Körnung (Farbe), Pfützen-Maske (Rauheit, 0 = Spiegel), Fugen (Bump), Kanal (AO).
let _asphalt = null;
export function asphaltMaps() { if (!_asphalt) _asphalt = buildAsphaltMaps(512, 7); return _asphalt; }
const _mats = {};
export function sharedMats() {
  if (!_mats.road) {
    const a = asphaltMaps(), p = buildPlasterMaps(256, 31), b = buildBrickMaps(256, 57), g = buildGrassMaps(256, 77);
    _mats.road = a; _mats.plaster = p; _mats.brick = b; _mats.grass = g;
    _mats.paving = buildPavingMaps(256, 13);
    _mats.roof = buildRoofMaps(256, 41);
  }
  return _mats;
}

// Gehweg-Platten: 4 × 4 Platten je Kachel, helle Fuge, leichte Farb-/Höhendifferenz je Platte.
export function buildPavingMaps(size = 256, seed = 13) {
  const S = size, cells = 4, cs = S / cells;
  const grain = fbm(S, 96, 2, seed + 5), blot = fbm(S, 5, 3, seed);
  const slabTone = [];
  for (let i = 0; i < cells * cells; i++) slabTone.push(0.93 + (noiseField(8, 8, seed + i * 17)[i % 64] - 0.5) * 0.07);
  const colC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const cx = Math.floor(x / cs), cy = Math.floor(y / cs);
      const lx = x - cx * cs, ly = y - cy * cs;
      const joint = lx < 3 || ly < 3 ? 1 : 0;
      const edge = Math.min(lx, ly) < 6 ? 0.975 : 1;
      let v = slabTone[cy * cells + cx] * edge + (grain[y * S + x] - 0.5) * 0.05 + (blot[y * S + x] - 0.5) * 0.045;
      if (joint) v *= 0.9;
      v = clamp01(v);
      d[o] = v * 255; d[o + 1] = v * 249; d[o + 2] = v * 238; d[o + 3] = 255;
    }
  });
  const bumpC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const cx = Math.floor(x / cs), cy = Math.floor(y / cs);
      const lx = x - cx * cs, ly = y - cy * cs;
      const joint = lx < 3 || ly < 3;
      const bevel = Math.min(1, Math.min(lx, ly) / 5);
      const v = clamp01((joint ? 0.3 : 0.5 + bevel * 0.32) + (grain[y * S + x] - 0.5) * 0.1) * 255;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: mk(colC, true), bumpMap: mk(bumpC, false), normalMap: normalFromHeight(bumpC, 2.4) };
}

// Dachziegel: Reihen mit versetzten Stößen, helle Grundfarbe (wird vom LoD2-Dachfarbwert eingefärbt).
export function buildRoofMaps(size = 256, seed = 41) {
  const S = size, rows = 10, cols = 14, rh = S / rows, cw = S / cols;
  const tone = fbm(S, 24, 2, seed), blot = fbm(S, 4, 3, seed + 9);
  const tile = (x, y) => {
    const row = Math.floor(y / rh), off = row % 2 ? cw * 0.5 : 0;
    const xx = (x + off) % S;
    return { row, col: Math.floor(xx / cw), lx: xx - Math.floor(xx / cw) * cw, ly: y - row * rh };
  };
  const colC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const t = tile(x, y);
      const h = ((t.row * 7 + t.col * 13) % 9) / 9;
      const gap = t.lx < 2 ? 0.66 : 1;
      const shadow = t.ly < 3 ? 0.72 : t.ly > rh - 2 ? 1.07 : 0.93 + (t.ly / rh) * 0.12;
      let v = (0.8 + h * 0.16 + (tone[y * S + x] - 0.5) * 0.14 + (blot[y * S + x] - 0.5) * 0.1) * gap * shadow;
      v = clamp01(v);
      d[o] = v * 252; d[o + 1] = v * 246; d[o + 2] = v * 240; d[o + 3] = 255;
    }
  });
  const bumpC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const t = tile(x, y);
      const edge = t.lx < 2 || t.ly < 3 ? 0.15 : 0.5;
      const wave = 0.35 * Math.sin((t.ly / rh) * Math.PI) + 0.15;
      const v = clamp01(edge + wave + (tone[y * S + x] - 0.5) * 0.12) * 255;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: mk(colC, true), bumpMap: mk(bumpC, false), normalMap: normalFromHeight(bumpC, 2.2) };
}

// Grasbüschel (Alpha-Karte für gekreuzte Flächen): mehrere Halme mit Farbverlauf.
let _tuft = null;
export function tuftTexture() {
  if (_tuft) return _tuft;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  const rr = (() => { let s = 987654321; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
  for (let i = 0; i < 26; i++) {
    const x0 = 20 + rr() * 88, lean = (rr() - 0.5) * 70, h = 52 + rr() * 70, w = 3 + rr() * 5;
    const grd = g.createLinearGradient(0, 128, 0, 128 - h);
    const hue = 92 + rr() * 28, sat = 46 + rr() * 22, li = 26 + rr() * 22;
    grd.addColorStop(0, `hsl(${hue},${sat}%,${li * 0.72}%)`);
    grd.addColorStop(1, `hsl(${hue - 10},${sat}%,${li + 16}%)`);
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(x0 - w, 128);
    g.quadraticCurveTo(x0 + lean * 0.35 - w * 0.4, 128 - h * 0.6, x0 + lean, 128 - h);
    g.quadraticCurveTo(x0 + lean * 0.45 + w * 0.5, 128 - h * 0.55, x0 + w, 128);
    g.closePath(); g.fill();
  }
  _tuft = new THREE.CanvasTexture(c);
  _tuft.colorSpace = THREE.SRGBColorSpace;
  _tuft.anisotropy = 4;
  return _tuft;
}

// Blüte (weiße Blütenblätter, gelbe Mitte) – Farbe kommt über Instanz-Farbe.
let _flower = null;
export function flowerTexture() {
  if (_flower) return _flower;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = 'rgba(255,255,255,0.98)';
    g.beginPath();
    g.ellipse(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 11, 8, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#ffd23e';
  g.beginPath(); g.arc(32, 32, 6.5, 0, Math.PI * 2); g.fill();
  _flower = new THREE.CanvasTexture(c);
  _flower.colorSpace = THREE.SRGBColorSpace;
  _flower.anisotropy = 4;
  return _flower;
}
export function buildAsphaltMaps(size = 512, seed = 7) {
  const grain = fbm(size, 128, 3, seed);
  const macro = fbm(size, 4, 4, seed + 50);
  const puddle = fbm(size, 3, 3, seed + 90);
  const crack = fbm(size, 8, 3, seed + 200);
  const S = size;
  const colC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, o = i * 4;
      const g = grain[i];
      const speck = g > 0.86 ? (g - 0.86) * 4 : 0;            // helle Steine (dezent)
      const wet = smooth(0.4, 0.25, puddle[i]);               // Pfütze (tiefe Rauschwerte) = etwas dunkler
      const v = 0.47 + (g - 0.5) * 0.05 + (macro[i] - 0.5) * 0.07 + speck * 0.06 - wet * 0.12;
      d[o] = clamp01(v) * 255; d[o + 1] = clamp01(v * 0.99) * 255; d[o + 2] = clamp01(v * 0.96) * 255; d[o + 3] = 255;
    }
  });
  const roughC = canvasOf(S, (d) => {
    for (let i = 0; i < S * S; i++) {
      const o = i * 4;
      // Rauheitskarte: trockener Asphalt rau (0,72–0,9), nasse Stellen fast wie ein Spiegel (0,04–0,12).
      const wet = smooth(0.4, 0.25, puddle[i]);
      let r = 0.84 - (grain[i] - 0.5) * 0.2;
      r = r * (1 - wet) + (0.06 + (grain[i] - 0.5) * 0.05 + wet * 0.07) * wet;
      const v = clamp01(r) * 255;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  });
  const bumpC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, o = i * 4;
      // nur Körnung + weiche Flecken, keine Fugenlinien (die erzeugten das Kachelraster)
      const wet = smooth(0.4, 0.27, puddle[i]);
      const h = clamp01(0.5 + (grain[i] - 0.5) * 0.5 + (crack[i] - 0.5) * 0.35 + (macro[i] - 0.5) * 0.2);
      const v = clamp01(h * (1 - wet * 0.35)) * 255;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  });
  const aoC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, o = i * 4;
      const v = clamp01(0.86 + (crack[i] - 0.5) * 0.2 - smooth(0.42, 0.27, puddle[i]) * 0.06) * 255;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  });
  const mk = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: mk(colC, true), roughnessMap: mk(roughC, false), bumpMap: mk(bumpC, false), aoMap: mk(aoC, false), normalMap: normalFromHeight(bumpC, 2.0) };
}

// Putz / Wand: Flecken, Tropfspuren (Weathering), feine Körnung. Farbe bleibt weiß → Fassadenfarbe kommt aus dem Vertex-Material.
export function buildPlasterMaps(size = 256, seed = 31) {
  const S = size;
  const blot = fbm(S, 4, 4, seed);
  const streak = (() => {
    // senkrechte Tropfspuren: Rauschen nur in x fein, in y lang
    const out = new Float32Array(S * S);
    const colN = noiseField(S, 16, seed + 7);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const a = colN[y * S + x];
      const b = noiseField(S, 32, seed + 9)[((y * 4) % S) * S + ((x * 3) % S)];
      out[y * S + x] = clamp01(a * 0.7 + b * 0.3);
    }
    return out;
  })();
  const grain = fbm(S, 64, 2, seed + 3);
  const colC = canvasOf(S, (d) => {
    for (let i = 0; i < S * S; i++) {
      const o = i * 4;
      const v = clamp01(0.88 + (blot[i] - 0.5) * 0.16 - smooth(0.62, 0.88, streak[i]) * 0.14 + (grain[i] - 0.5) * 0.08);
      d[o] = d[o + 1] = d[o + 2] = v * 255; d[o + 3] = 255;
    }
  });
  const bumpC = canvasOf(S, (d) => {
    for (let i = 0; i < S * S; i++) { const o = i * 4; const v = clamp01(0.5 + (grain[i] - 0.5) * 0.8 + (blot[i] - 0.5) * 0.4) * 255; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255; }
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(colC, true), bumpMap: mk(bumpC, false), normalMap: normalFromHeight(bumpC, 1.3) };
}

// Ziegel: Läuferverband-Maske für Bump und minimale Farbabweichung je Stein.
export function buildBrickMaps(size = 256, seed = 57) {
  const S = size;
  const tone = fbm(S, 16, 2, seed);
  const colC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const row = Math.floor(y / 32), off = row % 2 ? 32 : 0;
      const bx = ((x + off) % 64), by = y % 32;
      const mortar = bx < 4 || by < 4 ? 1 : 0;
      const brick = (tone[(Math.floor(y / 32) * 3 + Math.floor((x + off) / 64)) % 7 * 13 + 5] || 0.5);
      const v = mortar ? 0.62 : clamp01(0.86 + (brick - 0.5) * 0.22 + (tone[y * S + x] - 0.5) * 0.1);
      d[o] = clamp01(v * (mortar ? 1 : 1.02)) * 255; d[o + 1] = clamp01(v * (mortar ? 1 : 0.96)) * 255; d[o + 2] = clamp01(v * (mortar ? 1 : 0.9)) * 255; d[o + 3] = 255;
    }
  });
  const bumpC = canvasOf(S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const row = Math.floor(y / 32), off = row % 2 ? 32 : 0;
      const bx = ((x + off) % 64), by = y % 32;
      const mortar = bx < 4 || by < 4;
      const edge = mortar ? 0.25 : 0.55 + Math.min(1, Math.min(bx - 4, by - 4) / 6) * 0.45 + (tone[y * S + x] - 0.5) * 0.15;
      const v = clamp01(edge) * 255; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { map: mk(colC, true), bumpMap: mk(bumpC, false), normalMap: normalFromHeight(bumpC, 2.6) };
}

// Gras / Boden: Farbflecken + Körnung.
export function buildGrassMaps(size = 256, seed = 77) {
  const S = size;
  const a = fbm(S, 6, 4, seed), b = fbm(S, 48, 2, seed + 11);
  const colC = canvasOf(S, (d) => {
    for (let i = 0; i < S * S; i++) {
      const o = i * 4;
      const v = 0.82 + (a[i] - 0.5) * 0.3 + (b[i] - 0.5) * 0.16;
      d[o] = clamp01(v * 0.96) * 255; d[o + 1] = clamp01(v * 1.02) * 255; d[o + 2] = clamp01(v * 0.84) * 255; d[o + 3] = 255;
    }
  });
  const bumpC = canvasOf(S, (d) => {
    for (let i = 0; i < S * S; i++) { const o = i * 4; const v = clamp01(0.5 + (b[i] - 0.5) * 1.1 + (a[i] - 0.5) * 0.4) * 255; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255; }
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(colC, true), bumpMap: mk(bumpC, false), normalMap: normalFromHeight(bumpC, 1.6) };
}

// Alter Helfer bleibt erhalten (Rampen-Warnstreifen).
export function hazardTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#e0b23a'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#26282b';
  for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 + 64, 64); g.lineTo(i + 64, 64); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Asphalt-Karte für Straßen (Map + Pfützen-Rauheit + Fugen-Bump)
export function asphaltTexture() {
  const m = buildAsphaltMaps(512, 7);
  // bisherige Signatur lieferte nur die Karte; neue Straßen lesen die Maps direkt
  return m.map;
}
