// Oberpfalz Ride – Timecycle nach dem Vorbild der GTA-V-/GTA-VI-Wettersteuerung.
// Grundlage (öffentliche Analysen, siehe docs/gta-reverse-engineering.md):
//   • GTA V blendet pro Wetter eine Kurve mit 13 Stützstellen über den Tag (w_<wetter>.xml, 423 Variablen).
//   • Das Aussehen kommt aus dem Zusammenspiel von Sonne, Himmel, Dunst (aerial perspective),
//     Belichtung, Bloom und Farbstimmung – nicht aus einer festen Farbkurve.
//   • Gehzeit ist dunstig (SMOG ~27 %), klar (~32 %), sonnig (~23 %), bedeckt/Regen selten.
// Hier: 13 Stützstellen über 24 h für klares Wetter; Dunst (smog) und Bedeckt/Regen (overcast)
// werden als Wettervariante darübergelegt und gewichtet gemischt. Vier Stimmungen (MOODS) wählen
// Uhrzeit + Wettergewicht. Alle Farben/Vektoren sind THREE-Objekte, damit sich zwei Zustände
// weich überblenden lassen (setAtmo im Spiel).
import * as THREE from 'three';

const COLOR_KEYS = new Set([
  'sunColor', 'top', 'mid', 'horizon', 'haze', 'ground', 'fog', 'hemiSky', 'hemiGround', 'fill',
  'cloud', 'cloudShade', 'sprite', 'halo', 'envTop', 'envMid', 'envHorizon', 'envGround', 'envSun', 'envCloud', 'photo',
]);

// ── Nacht (0, 2, 4, 22, 24 Uhr) – Mondlicht, Laternen, Fenster ──────────
const NIGHT = {
  h: 0,
  sunDir: [0.38, 0.5, 0.58], sunColor: 0xb8ccff, sunIntensity: 0.72,
  top: 0x03060f, mid: 0x0b1630, horizon: 0x1a2b58, haze: 0x2a4272, ground: 0x070a12,
  fog: 0x0f1b38, fogDensity: 0.00125, glowAmt: 0.16,
  hemiSky: 0x3e5a9e, hemiGround: 0x141a2c, hemiIntensity: 0.6, ambient: 0.05,
  fill: 0x5878c8, fillInt: 0.36, exposure: 1.0, envInt: 0.5,
  bloom: 0.42, bloomThr: 0.7, bloomRad: 0.72,
  lamp: 3.2, lampPool: 0.42, glow: 1.0, lampCone: 0.34, win: 1.5, sign: 1.0, nightGlow: 0.95, headLight: 78,
  cloud: 0x9fb2e2, cloudShade: 0x141c36, cloudAmt: 0.55, starAmt: 1.0,
  sprite: 0xe8f0ff, halo: 0x6f8fdc, sunScale: 40, sunOp: 0.9, haloOp: 0.3,
  envTop: 0x050b1a, envMid: 0x0c1832, envHorizon: 0x1e2e58, envGround: 0x0c0e16, envSun: 0xbed2ff, envCloud: 0x788cc8,
  shadow: 90, shadowRadius: 2.8, photo: 0x5c6a94,
  flare: 0.25, streak: 0.85, autoExp: 0.3, expMin: 0.85, expMax: 1.15, wetness: 0.25, rain: 0,
  sat: 1.16, con: 1.14, vig: 0.46, grain: 0.02, sharp: 0.26, warm: 0.08, temp: -0.18, lift: 0.004, gamma: 1.0,
};

// ── 13 Stützstellen über den Tag (klares Wetter) ────────────────────────
const RAW_KEYS = [
  { ...NIGHT, h: 0 },
  { ...NIGHT, h: 2 },
  { ...NIGHT, h: 4 },
  {
    // 6 Uhr – Morgengrauen, Sonne knapp unter dem Horizont
    h: 6, sunDir: [0.86, 0.05, -0.32], sunColor: 0xffb78a, sunIntensity: 0.55,
    top: 0x0a1834, mid: 0x1f3768, horizon: 0xd07f6a, haze: 0xcf8f82, ground: 0x0c1018,
    fog: 0x6a6578, fogDensity: 0.0013, glowAmt: 0.5,
    hemiSky: 0x52669a, hemiGround: 0x2c2832, hemiIntensity: 0.64, ambient: 0.055,
    fill: 0x6a7ab8, fillInt: 0.42, exposure: 0.98, envInt: 0.6,
    bloom: 0.3, bloomThr: 0.75, bloomRad: 0.7,
    lamp: 1.9, lampPool: 0.26, glow: 0.75, lampCone: 0.2, win: 1.15, sign: 1.0, nightGlow: 0.7, headLight: 40,
    cloud: 0xa898bc, cloudShade: 0x2e2e4e, cloudAmt: 0.7, starAmt: 0.35,
    sprite: 0xffc9a0, halo: 0xd98a7a, sunScale: 58, sunOp: 0.7, haloOp: 0.3,
    envTop: 0x0b1836, envMid: 0x243a6a, envHorizon: 0xd28a76, envGround: 0x10121a, envSun: 0xffcfae, envCloud: 0x8c84ac,
    shadow: 100, shadowRadius: 2.7, photo: 0xa9a2ba,
    flare: 0.4, streak: 0.6, autoExp: 0.4, expMin: 0.8, expMax: 1.2, wetness: 0.35, rain: 0,
    sat: 1.14, con: 1.12, vig: 0.44, grain: 0.018, sharp: 0.26, warm: 0.16, temp: -0.05, lift: 0.002, gamma: 1.0,
  },
  {
    // 8 Uhr – Morgen, klare Luft, flache warme Sonne
    h: 8, sunDir: [0.78, 0.36, -0.5], sunColor: 0xffe0b8, sunIntensity: 3.0,
    top: 0x1c4f9c, mid: 0x5f8fc9, horizon: 0xf0c9a4, haze: 0xf2d6ba, ground: 0x6a6a66,
    fog: 0xd9cdbb, fogDensity: 0.00095, glowAmt: 0.36,
    hemiSky: 0xcfe0f2, hemiGround: 0x8a8276, hemiIntensity: 0.78, ambient: 0.06,
    fill: 0xa9c2e8, fillInt: 0.55, exposure: 0.9, envInt: 0.85,
    bloom: 0.07, bloomThr: 0.86, bloomRad: 0.6,
    lamp: 0, lampPool: 0, glow: 0, lampCone: 0, win: 0.06, sign: 0.92, nightGlow: 0, headLight: 0,
    cloud: 0xfff1dc, cloudShade: 0x9aabc6, cloudAmt: 0.74, starAmt: 0,
    sprite: 0xfff0d8, halo: 0xf2d2b0, sunScale: 52, sunOp: 0.85, haloOp: 0.24,
    envTop: 0x2a5aa8, envMid: 0x6392cc, envHorizon: 0xf0cdae, envGround: 0x77736a, envSun: 0xffe6c4, envCloud: 0xfff0e0,
    shadow: 110, shadowRadius: 2.2, photo: 0xf6efe6,
    flare: 0.7, streak: 0.08, autoExp: 0.3, expMin: 0.75, expMax: 1.25, wetness: 0.2, rain: 0,
    sat: 1.14, con: 1.1, vig: 0.34, grain: 0.012, sharp: 0.26, warm: 0.08, temp: 0.02, lift: -0.004, gamma: 1.0,
  },
  {
    // 10 Uhr – Vormittag
    h: 10, sunDir: [0.5, 0.66, -0.56], sunColor: 0xfff2dc, sunIntensity: 3.8,
    top: 0x1550b0, mid: 0x4a8fdf, horizon: 0xa8d4f2, haze: 0xc6e0f2, ground: 0x667a8a,
    fog: 0xbdd8ee, fogDensity: 0.00072, glowAmt: 0.22,
    hemiSky: 0xc4e0ff, hemiGround: 0x9a9486, hemiIntensity: 0.86, ambient: 0.065,
    fill: 0xa9c9ff, fillInt: 0.7, exposure: 0.86, envInt: 0.9,
    bloom: 0.045, bloomThr: 0.88, bloomRad: 0.6,
    lamp: 0, lampPool: 0, glow: 0, lampCone: 0, win: 0.04, sign: 0.92, nightGlow: 0, headLight: 0,
    cloud: 0xffffff, cloudShade: 0x93accd, cloudAmt: 0.78, starAmt: 0,
    sprite: 0xfff8e8, halo: 0xbfe0ff, sunScale: 50, sunOp: 0.85, haloOp: 0.24,
    envTop: 0x1a60cc, envMid: 0x5298e6, envHorizon: 0xb4dcfa, envGround: 0x7a7a6c, envSun: 0xfff8ea, envCloud: 0xffffff,
    shadow: 112, shadowRadius: 2.2, photo: 0xffffff,
    flare: 0.65, streak: 0.06, autoExp: 0.32, expMin: 0.75, expMax: 1.25, wetness: 0.15, rain: 0,
    sat: 1.14, con: 1.09, vig: 0.3, grain: 0.01, sharp: 0.26, warm: 0.03, temp: 0.0, lift: -0.005, gamma: 1.0,
  },
  {
    // 12 Uhr – Mittag, Sonne hoch im Süden
    h: 12, sunDir: [0.12, 0.88, -0.42], sunColor: 0xfff6e8, sunIntensity: 4.3,
    top: 0x0f5ccc, mid: 0x3f8de8, horizon: 0x9fd2ff, haze: 0xcfe6ff, ground: 0x6c8094,
    fog: 0xb9d9f5, fogDensity: 0.00062, glowAmt: 0.18,
    hemiSky: 0xc8e2ff, hemiGround: 0xa19a8a, hemiIntensity: 0.92, ambient: 0.07,
    fill: 0xa9c9ff, fillInt: 0.76, exposure: 0.84, envInt: 0.95,
    bloom: 0.04, bloomThr: 0.9, bloomRad: 0.58,
    lamp: 0, lampPool: 0, glow: 0, lampCone: 0, win: 0.03, sign: 0.9, nightGlow: 0, headLight: 0,
    cloud: 0xffffff, cloudShade: 0x98afd0, cloudAmt: 0.78, starAmt: 0,
    sprite: 0xfffaf0, halo: 0xc8e6ff, sunScale: 46, sunOp: 0.85, haloOp: 0.22,
    envTop: 0x1462d2, envMid: 0x4a95e8, envHorizon: 0xa8d8ff, envGround: 0x7d7d6e, envSun: 0xfffbf0, envCloud: 0xffffff,
    shadow: 115, shadowRadius: 2.1, photo: 0xffffff,
    flare: 0.6, streak: 0.05, autoExp: 0.34, expMin: 0.75, expMax: 1.25, wetness: 0.12, rain: 0,
    sat: 1.13, con: 1.08, vig: 0.28, grain: 0.01, sharp: 0.26, warm: 0.0, temp: 0.02, lift: -0.005, gamma: 1.0,
  },
  {
    // 14 Uhr – Nachmittag
    h: 14, sunDir: [-0.4, 0.72, -0.6], sunColor: 0xffedd2, sunIntensity: 4.0,
    top: 0x1254bc, mid: 0x4a8ed8, horizon: 0xb8d4ec, haze: 0xdcd6c8, ground: 0x6c7a86,
    fog: 0xd2d0c2, fogDensity: 0.00075, glowAmt: 0.26,
    hemiSky: 0xc9dcf4, hemiGround: 0x9c9382, hemiIntensity: 0.86, ambient: 0.065,
    fill: 0xabc7f2, fillInt: 0.7, exposure: 0.86, envInt: 0.9,
    bloom: 0.05, bloomThr: 0.86, bloomRad: 0.6,
    lamp: 0, lampPool: 0, glow: 0, lampCone: 0, win: 0.04, sign: 0.92, nightGlow: 0, headLight: 0,
    cloud: 0xfff8ec, cloudShade: 0x93a3c2, cloudAmt: 0.74, starAmt: 0,
    sprite: 0xfff4e0, halo: 0xffd9b0, sunScale: 52, sunOp: 0.85, haloOp: 0.24,
    envTop: 0x1c58b8, envMid: 0x5a92d2, envHorizon: 0xc6d6e2, envGround: 0x7a7468, envSun: 0xfff3e0, envCloud: 0xfffaf0,
    shadow: 112, shadowRadius: 2.2, photo: 0xfff8ee,
    flare: 0.7, streak: 0.06, autoExp: 0.32, expMin: 0.75, expMax: 1.25, wetness: 0.14, rain: 0,
    sat: 1.13, con: 1.09, vig: 0.3, grain: 0.011, sharp: 0.26, warm: 0.06, temp: 0.05, lift: -0.004, gamma: 1.0,
  },
  {
    // 16 Uhr – Goldene Stunde, flache warme Sonne im Westen
    h: 16, sunDir: [-0.76, 0.34, -0.55], sunColor: 0xffc98a, sunIntensity: 3.4,
    top: 0x1a4aa8, mid: 0x6278cc, horizon: 0xff9a52, haze: 0xffbe82, ground: 0x54463c,
    fog: 0xeaae80, fogDensity: 0.00088, glowAmt: 0.55,
    hemiSky: 0xffd7b8, hemiGround: 0x7d6c5f, hemiIntensity: 0.86, ambient: 0.075,
    fill: 0x91a6f2, fillInt: 0.62, exposure: 0.92, envInt: 0.8,
    bloom: 0.14, bloomThr: 0.8, bloomRad: 0.68,
    lamp: 0.25, lampPool: 0.02, glow: 0.06, lampCone: 0, win: 0.3, sign: 0.96, nightGlow: 0.12, headLight: 8,
    cloud: 0xffcfa6, cloudShade: 0x5f4c86, cloudAmt: 0.68, starAmt: 0.03,
    sprite: 0xffd49a, halo: 0xff9f5e, sunScale: 66, sunOp: 0.85, haloOp: 0.36,
    envTop: 0x22489f, envMid: 0x7272be, envHorizon: 0xffb072, envGround: 0x5a4a3e, envSun: 0xffcd8c, envCloud: 0xffdcbe,
    shadow: 108, shadowRadius: 2.6, photo: 0xffeedd,
    flare: 0.95, streak: 0.12, autoExp: 0.28, expMin: 0.78, expMax: 1.22, wetness: 0.18, rain: 0,
    sat: 1.2, con: 1.12, vig: 0.38, grain: 0.015, sharp: 0.26, warm: 0.2, temp: 0.1, lift: -0.004, gamma: 0.99,
  },
  {
    // 18 Uhr – Sonnenuntergang, dunstige rosa-orange Luft
    h: 18, sunDir: [-0.86, 0.09, -0.5], sunColor: 0xff9a58, sunIntensity: 2.4,
    top: 0x1c3a8a, mid: 0x7e5fa8, horizon: 0xff7d40, haze: 0xffa468, ground: 0x3c3230,
    fog: 0xde8f66, fogDensity: 0.001, glowAmt: 0.68,
    hemiSky: 0xf2b394, hemiGround: 0x5f5450, hemiIntensity: 0.78, ambient: 0.07,
    fill: 0x7f8ce0, fillInt: 0.58, exposure: 0.96, envInt: 0.72,
    bloom: 0.22, bloomThr: 0.76, bloomRad: 0.7,
    lamp: 1.2, lampPool: 0.14, glow: 0.5, lampCone: 0.06, win: 0.85, sign: 1.0, nightGlow: 0.45, headLight: 45,
    cloud: 0xffb381, cloudShade: 0x55467a, cloudAmt: 0.62, starAmt: 0.12,
    sprite: 0xffb070, halo: 0xff7f4a, sunScale: 78, sunOp: 0.8, haloOp: 0.38,
    envTop: 0x22307f, envMid: 0x6a5596, envHorizon: 0xff9258, envGround: 0x463834, envSun: 0xffb078, envCloud: 0xffc4a0,
    shadow: 102, shadowRadius: 2.7, photo: 0xf2cdb8,
    flare: 1.1, streak: 0.25, autoExp: 0.3, expMin: 0.78, expMax: 1.22, wetness: 0.2, rain: 0,
    sat: 1.22, con: 1.12, vig: 0.42, grain: 0.017, sharp: 0.26, warm: 0.26, temp: 0.12, lift: -0.002, gamma: 0.98,
  },
  {
    // 20 Uhr – Blaue Stunde, Laternen und Fenster gehen an
    h: 20, sunDir: [0.4, 0.42, 0.52], sunColor: 0xa9b8ee, sunIntensity: 0.55,
    top: 0x07112e, mid: 0x152c5e, horizon: 0x6a4f7e, haze: 0x6f5a88, ground: 0x0b0d16,
    fog: 0x2a3358, fogDensity: 0.0013, glowAmt: 0.3,
    hemiSky: 0x4c5f9e, hemiGround: 0x1e1c2a, hemiIntensity: 0.6, ambient: 0.055,
    fill: 0x6d7cc0, fillInt: 0.4, exposure: 1.0, envInt: 0.5,
    bloom: 0.38, bloomThr: 0.72, bloomRad: 0.72,
    lamp: 2.8, lampPool: 0.36, glow: 0.95, lampCone: 0.28, win: 1.35, sign: 1.0, nightGlow: 0.85, headLight: 70,
    cloud: 0x7a78a8, cloudShade: 0x161c38, cloudAmt: 0.66, starAmt: 0.65,
    sprite: 0xc8d4ff, halo: 0x7f86d8, sunScale: 42, sunOp: 0.85, haloOp: 0.26,
    envTop: 0x060d22, envMid: 0x13234a, envHorizon: 0x3a355e, envGround: 0x0c0e16, envSun: 0xb6c4ff, envCloud: 0x6c6c9c,
    shadow: 94, shadowRadius: 2.8, photo: 0x8c93b8,
    flare: 0.3, streak: 0.75, autoExp: 0.35, expMin: 0.82, expMax: 1.18, wetness: 0.28, rain: 0,
    sat: 1.18, con: 1.14, vig: 0.44, grain: 0.018, sharp: 0.26, warm: 0.06, temp: -0.08, lift: 0.003, gamma: 1.0,
  },
  { ...NIGHT, h: 22 },
  { ...NIGHT, h: 24 },
];

// ── Typisierte Fassung (Farben / Vektoren) ──────────────────────────────
function makeCfg(raw) {
  const o = {};
  for (const k of Object.keys(raw)) {
    const val = raw[k];
    if (COLOR_KEYS.has(k)) o[k] = new THREE.Color(val);
    else if (k === 'sunDir') o.sunDir = new THREE.Vector3(val[0], val[1], val[2]).normalize();
    else o[k] = val;
  }
  return o;
}
const KEYS = RAW_KEYS.map(makeCfg);

export function cloneCfg(o) {
  if (o && o.isColor) return o.clone();
  if (o && o.isVector3) return o.clone();
  if (o && typeof o === 'object') {
    const r = {};
    for (const k of Object.keys(o)) r[k] = cloneCfg(o[k]);
    return r;
  }
  return o;
}

// Weiches Überblenden zweier Zustände (Zahlen, Farben, Vektoren, verschachtelte Objekte)
export function lerpCfg(a, b, t) {
  if (typeof a === 'number') return a + (b - a) * t;
  if (a && a.isColor) return a.clone().lerp(b, t);
  if (a && a.isVector3) return a.clone().lerp(b, t).normalize();
  if (a && typeof a === 'object') {
    const r = {};
    for (const k of Object.keys(a)) r[k] = lerpCfg(a[k], b[k], t);
    return r;
  }
  return t < 0.5 ? a : b;
}

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Klare Kurve bei Stunde h (0 … 24): zwischen den beiden Nachbar-Stützstellen interpolieren
function sampleClear(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const span = Math.max(1e-4, b.h - a.h);
  const k = smooth(0, 1, (h - a.h) / span);
  return lerpCfg(a, b, k);
}

const _tc = new THREE.Color();
function mixCol(col, hex, amount) { if (amount > 0) col.lerp(_tc.set(hex), Math.min(1, amount)); }

// Wettervarianten (nach GTA-V-Muster: Dunst/SMOG ist häufig, Regen selten und kurz)
function weatherCfg(base, type, amt) {
  const o = cloneCfg(base);
  if (type === 'smog') {
    const a = amt;
    // Aerial perspective: dichterer, warm-grauer Dunst, Sonne etwas matter, mehr Bloom
    o.fogDensity *= 1 + 1.2 * a;
    mixCol(o.fog, 0xe4b88c, 0.32 * a);
    mixCol(o.haze, 0xffc88e, 0.3 * a);
    mixCol(o.horizon, 0xffb078, 0.2 * a);
    mixCol(o.cloud, 0xffdcb8, 0.25 * a);
    mixCol(o.envHorizon, 0xffb684, 0.25 * a);
    mixCol(o.envCloud, 0xffd8b4, 0.25 * a);
    o.sunIntensity *= 1 - 0.14 * a;
    o.hemiIntensity *= 1 + 0.06 * a;
    o.cloudAmt = Math.min(1, o.cloudAmt + 0.07 * a);
    o.bloom += 0.03 * a; o.bloomThr -= 0.03 * a;
    o.sat -= 0.04 * a; o.con -= 0.012 * a; o.temp += 0.05 * a;
    o.flare *= 1 - 0.35 * a;
    o.glowAmt *= 1 + 0.25 * a;
    o.streak += 0.04 * a;
  } else if (type === 'overcast') {
    const a = amt;
    // Bedeckt / Regen: grau-blaue Decke, flaches Licht, nasse Straßen, Laternen an
    mixCol(o.top, 0x36445a, 0.62 * a); mixCol(o.mid, 0x56647a, 0.62 * a);
    mixCol(o.horizon, 0x8d99a8, 0.66 * a); mixCol(o.haze, 0x99a3b0, 0.6 * a); mixCol(o.ground, 0x4a5058, 0.6 * a);
    mixCol(o.fog, 0x8a94a2, 0.7 * a);
    mixCol(o.cloud, 0xb6c0cd, 0.8 * a); mixCol(o.cloudShade, 0x55606f, 0.8 * a);
    mixCol(o.envTop, 0x36445a, 0.6 * a); mixCol(o.envMid, 0x56647a, 0.6 * a);
    mixCol(o.envHorizon, 0x8d99a8, 0.6 * a); mixCol(o.envGround, 0x565c64, 0.6 * a);
    mixCol(o.sunColor, 0xc8d0dc, 0.7 * a);
    o.sunIntensity *= 1 - 0.8 * a;
    o.hemiIntensity *= 1 + 0.12 * a; o.fillInt *= 1 - 0.3 * a;
    o.cloudAmt = o.cloudAmt + (1.0 - o.cloudAmt) * a;
    o.fogDensity *= 1 + 0.75 * a;
    o.exposure *= 1 + 0.05 * a;
    o.bloom += 0.025 * a; o.bloomThr -= 0.05 * a;
    o.sat *= 1 - 0.2 * a; o.con *= 1 - 0.04 * a; o.temp -= 0.06 * a;
    o.flare *= 1 - 0.9 * a; o.streak += 0.35 * a;
    o.wetness = Math.min(1, Math.max(o.wetness, 0.95 * a)); o.rain = Math.min(1, Math.max(o.rain, a));
    o.sunOp *= 1 - 0.8 * a; o.haloOp *= 1 - 0.6 * a; o.starAmt *= 1 - 0.85 * a;
    o.lamp = Math.max(o.lamp, 1.0 * a); o.win = Math.max(o.win, 0.95 * a); o.nightGlow = Math.max(o.nightGlow, 0.6 * a);
    o.lampPool = Math.max(o.lampPool, 0.2 * a); o.lampCone = Math.max(o.lampCone, 0.12 * a); o.glow = Math.max(o.glow, 0.5 * a);
    o.headLight = Math.max(o.headLight, 55 * a);
    o.shadowRadius += 0.8 * a; o.shadow *= 1 - 0.2 * a;
    o.glowAmt *= 1 - 0.6 * a;
  }
  return o;
}

// Vier Stimmungen: Uhrzeit + Gewichte der Wettervarianten (Summe 1)
export const MOODS = {
  abend: { hour: 17.0, weather: [['clear', 0.42], ['smog', 0.58]] },
  tag: { hour: 12.5, weather: [['clear', 0.78], ['smog', 0.22]] },
  nacht: { hour: 22.0, weather: [['clear', 0.88], ['smog', 0.12]] },
  regen: { hour: 18.25, weather: [['clear', 0.04], ['overcast', 0.96]] },
};

// Kalibrierung auf die Hable-Kurve in post-gta.js (Weißpunkt 6.4): etwas mehr Sättigung/Kontrast,
// tiefere Schwärzen, Schärfe und eine sanfte Augenanpassung. Einmal hier, damit alle Stimmungen gleich reagieren.
const CAL = { satMul: 1.08, satAdd: 0.06, conMul: 1.05, conAdd: 0.035, liftSub: 0.014, sharpAdd: 0.05, autoMul: 0.55, expMinFloor: 0.95 };
function calibrate(o) {
  o.sat = o.sat * CAL.satMul + CAL.satAdd;
  o.con = o.con * CAL.conMul + CAL.conAdd;
  o.lift -= CAL.liftSub;
  o.sharp += CAL.sharpAdd;
  o.autoExp *= CAL.autoMul;
  o.expMin = Math.max(o.expMin, CAL.expMinFloor);
  return o;
}
export const MOOD_NAMES = Object.keys(MOODS);

// ── Modus „Echt“: natürliche Tagesfarben ohne GTA-Grading, ohne Lila-Himmel, ohne Pfützen, ohne Filmkorn ──
// Die N-Taste schaltet weiter Tag / Abend / Nacht / Regen. Regen bleibt Regen (nasse Straße, Regenfälle),
// alle anderen Zeiten sind trocken. Kein Bloom, keine Vignette, keine Streifen, kein Farbstich.
const ECHT_BASE = {
  tag: {
    // Schräge, warme Nachmittagssonne (wie im alten GTA-Abendlicht, aber mit blauem, natürlichem Himmel):
    // Wände bekommen eine helle Sonnenseite und eine kühle Schattenseite, die Farben bleiben kräftig.
    // Hohe Mittagssonne + viel Hemi/Fill/Dunst hatten die Häuser vorher flach und blass aussehen lassen.
    top: 0x1c54ac, mid: 0x6a95d6, horizon: 0xf0c296, haze: 0xf2d0ac, ground: 0x74675c, fog: 0xd9c2ac, fogDensity: 0.00042, glowAmt: 0.4,
    sunDir: [-0.78, 0.28, -0.55], sunColor: 0xffc47e, sunIntensity: 4.3,
    hemiSky: 0xe8d8d2, hemiGround: 0x7d6c5c, hemiIntensity: 0.62, ambient: 0.04, fill: 0x9db6ec, fillInt: 0.4, exposure: 1.0, envInt: 0.62,
    bloom: 0, bloomThr: 1.2, bloomRad: 0.5, lamp: 0, lampPool: 0, glow: 0, lampCone: 0, win: 0.02, sign: 0.85, nightGlow: 0, headLight: 0,
    cloud: 0xffd9b6, cloudShade: 0x8f86b4, cloudAmt: 0.58, starAmt: 0, sprite: 0xffd8a8, halo: 0xffb070, sunScale: 62, sunOp: 0.9, haloOp: 0.22,
    envTop: 0x2a5cb0, envMid: 0x7498d0, envHorizon: 0xf2c69c, envGround: 0x7c6e60, envSun: 0xffcf96, envCloud: 0xffdfc2,
    shadow: 120, shadowRadius: 2.3, photo: 0xffeedd, wetness: 0, rain: 0,
  },
  abend: {
    top: 0x2f62ae, mid: 0x7e9bca, horizon: 0xf0c196, haze: 0xf0d0b0, ground: 0x766d64, fog: 0xd6c5b8, fogDensity: 0.00045, glowAmt: 0.34,
    sunDir: [-0.7, 0.3, -0.55], sunColor: 0xffd0a0, sunIntensity: 3.5,
    hemiSky: 0xd6dfee, hemiGround: 0x8c7f72, hemiIntensity: 0.68, ambient: 0.055, fill: 0xa8b8e0, fillInt: 0.36, exposure: 1.0, envInt: 0.66,
    bloom: 0, bloomThr: 1.2, bloomRad: 0.5, lamp: 0.35, lampPool: 0.03, glow: 0.12, lampCone: 0, win: 0.42, sign: 0.9, nightGlow: 0.12, headLight: 10,
    cloud: 0xffe8d2, cloudShade: 0xaab0ca, cloudAmt: 0.55, starAmt: 0, sprite: 0xffdcae, halo: 0xffc08e, sunScale: 56, sunOp: 0.88, haloOp: 0.18,
    envTop: 0x406eb4, envMid: 0x8aa4ca, envHorizon: 0xf0c6a0, envGround: 0x857a6e, envSun: 0xffd8ac, envCloud: 0xffe8d4,
    shadow: 108, shadowRadius: 2.4, photo: 0xfff4e8, wetness: 0, rain: 0,
  },
  nacht: {
    top: 0x0a1528, mid: 0x17253f, horizon: 0x2c3c58, haze: 0x33435c, ground: 0x0c0f15, fog: 0x1a2638, fogDensity: 0.0009, glowAmt: 0.05,
    sunDir: [0.38, 0.5, 0.58], sunColor: 0xbccce8, sunIntensity: 0.52,
    hemiSky: 0x4c6088, hemiGround: 0x1c2028, hemiIntensity: 0.55, ambient: 0.05, fill: 0x5c709c, fillInt: 0.3, exposure: 1.05, envInt: 0.45,
    bloom: 0.05, bloomThr: 1.1, bloomRad: 0.6, lamp: 2.5, lampPool: 0.33, glow: 0.85, lampCone: 0.26, win: 1.25, sign: 0.95, nightGlow: 0.85, headLight: 70,
    cloud: 0x7e8ba6, cloudShade: 0x1a2238, cloudAmt: 0.5, starAmt: 0.9, sprite: 0xe6eeff, halo: 0x8c9fd0, sunScale: 34, sunOp: 0.85, haloOp: 0.22,
    envTop: 0x0a1528, envMid: 0x17253f, envHorizon: 0x2c3c58, envGround: 0x101318, envSun: 0xc8d8ff, envCloud: 0x7e8ba6,
    shadow: 90, shadowRadius: 2.4, photo: 0x8a94ac, wetness: 0, rain: 0,
  },
};
const ECHT_REGEN = {
  // neutraler grau-blauer Regenhimmel, kein Abend-Lila
  top: 0x56606c, mid: 0x77818c, horizon: 0xa3abb5, haze: 0xacb3bc, ground: 0x585d64, fog: 0x9fa6af,
  envTop: 0x56606c, envMid: 0x77818c, envHorizon: 0xa3abb5, envGround: 0x666b71, envSun: 0xc8ced6, envCloud: 0xaab2bb,
  cloud: 0xc4cad1, cloudShade: 0x88919b, photo: 0xffffff, hemiSky: 0xbfc8d2, hemiGround: 0x6d6c68,
  fill: 0xaeb9c6, sunColor: 0xd4dae2, sprite: 0xdde4ec, halo: 0xb0bac6, glowAmt: 0.06,
};
const ECHT_MOODS = {
  tag: { hour: 12.5, kind: 'clear' },
  abend: { hour: 17.0, kind: 'clear' },
  nacht: { hour: 22.0, kind: 'clear' },
  regen: { hour: 18.25, kind: 'overcast' },
};
// Grading für den Modus „Echt“ (natürlich, aber nicht flach): Sättigung, Kontrast, leichte Vignette, Wärme
const ECHT_GRADE = {
  tag:   { sat: 1.22, con: 1.15, vig: 0.2, warm: 0.16, temp: 0.05, lift: -0.005, sharp: 0.24 },
  abend: { sat: 1.15, con: 1.12, vig: 0.15, warm: 0.15, temp: 0.05, lift: -0.004, sharp: 0.2 },
  nacht: { sat: 1.1, con: 1.14, vig: 0.2, warm: 0.05, temp: -0.05, lift: 0.0, sharp: 0.22 },
  regen: { sat: 1.04, con: 1.08, vig: 0.06, warm: 0.0, temp: -0.02, lift: 0.0, sharp: 0.16 },
};
function echtAtmo(mode) {
  const m = ECHT_MOODS[mode] || ECHT_MOODS.tag;
  const base = sampleClear(m.hour);
  let o;
  if (m.kind === 'overcast') {
    o = weatherCfg(base, 'overcast', 1); // bedeckter Himmel, Regen
    o.wetness = 0.85; o.rain = Math.max(o.rain, 1.0);
    o.bloom = 0; o.bloomThr = 1.2;
    for (const k of Object.keys(ECHT_REGEN)) {
      const v = ECHT_REGEN[k];
      if (o[k] && o[k].isColor) o[k].set(v);
      else o[k] = v;
    }
  } else {
    o = cloneCfg(base);
    const b = ECHT_BASE[mode] || ECHT_BASE.tag;
    for (const k of Object.keys(b)) {
      const v = b[k];
      if (o[k] && o[k].isColor) o[k].set(v);
      else if (o[k] && o[k].isVector3) o[k].set(v[0], v[1], v[2]).normalize();
      else o[k] = v;
    }
  }
  // Natürliche Farben, aber mit Kontrast und etwas Tiefe: kein Korn, keine Streifen/Flare, keine Verzerrung,
  // nur eine leichte, natürliche Vignette und eine milde warme Stimmung. So bleiben die Fassaden plastisch.
  const g = ECHT_GRADE[m.kind === 'overcast' ? 'regen' : mode] || ECHT_GRADE.tag;
  o.sat = g.sat; o.con = g.con; o.vig = g.vig; o.grain = 0; o.sharp = g.sharp;
  o.warm = g.warm; o.temp = g.temp; o.lift = g.lift; o.gamma = 1.0;
  o.flare = 0; o.streak = 0; o.ca = 0; o.dist = 0;
  o.hour = m.hour;
  return o;
}
export const LOOK_NAMES = ['gta', 'echt'];

// Ergibt den vollständigen Zustand für eine Stimmung (look: 'gta' = bisheriger Look, 'echt' = natürliche Farben)
export function sampleAtmo(mode, look = 'gta') {
  if (look === 'echt') return echtAtmo(mode);
  const m = MOODS[mode] || MOODS.abend;
  const base = sampleClear(m.hour);
  let acc = null, sum = 0;
  for (const [type, weight] of m.weather) {
    if (weight <= 0) continue;
    const variant = type === 'clear' ? base : weatherCfg(base, type, 1);
    sum += weight;
    acc = acc === null ? variant : lerpCfg(acc, variant, weight / sum);
  }
  acc = acc || base;
  acc.hour = m.hour;
  calibrate(acc);
  // Chromatische Aberration und Linsenverzerrung (GTA-Look) – im Echt-Modus auf 0
  acc.ca = 0.55; acc.dist = 0.5;
  return acc;
}
