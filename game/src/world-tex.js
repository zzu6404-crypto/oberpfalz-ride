// Oberpfalz Ride – prozedurale Texturen und Dach-Geometrie (Canvas, kein externes Material).
import * as THREE from 'three';
import { mulberry32 } from './world-util.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, repeat = true, srgb = true, aniso = 4) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function asphaltTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#3a3d42';
  g.fillRect(0, 0, 256, 256);
  const rng = mulberry32(77);
  for (let i = 0; i < 5200; i++) {
    const v = 40 + Math.floor(rng() * 50);
    g.fillStyle = `rgba(${v},${v + 2},${v + 6},${0.18 + rng() * 0.3})`;
    g.fillRect(rng() * 256, rng() * 256, 1 + rng() * 1.6, 1 + rng() * 1.6);
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(22,24,28,0.12)';
    g.fillRect(rng() * 256, rng() * 256, 30 + rng() * 60, 4 + rng() * 8);
  }
  return tex(c, true, true, 8);
}

export function pavementTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#a6a198';
  g.fillRect(0, 0, 256, 256);
  const rng = mulberry32(911);
  const s = 32;
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 9; col++) {
      const x = col * s - (r % 2 ? s / 2 : 0);
      const v = 158 + Math.floor(rng() * 18);
      g.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
      g.fillRect(x + 1, r * s + 1, s - 2, s - 2);
    }
  }
  g.strokeStyle = 'rgba(96,92,86,0.55)';
  g.lineWidth = 1.4;
  for (let r = 0; r <= 8; r++) { g.beginPath(); g.moveTo(0, r * s); g.lineTo(256, r * s); g.stroke(); }
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = `rgba(60,58,54,${0.05 + rng() * 0.1})`;
    g.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  return tex(c, true, true, 8);
}

export function cobbleTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#7c766c';
  g.fillRect(0, 0, 256, 256);
  const rng = mulberry32(313);
  const s = 16;
  for (let r = 0; r < 16; r++) {
    for (let col = 0; col < 17; col++) {
      const x = col * s - (r % 2 ? s / 2 : 0);
      const v = 128 + Math.floor(rng() * 30);
      g.fillStyle = `rgb(${v + 6},${v},${v - 12})`;
      g.fillRect(x + 1, r * s + 1, s - 2, s - 2);
    }
  }
  return tex(c, true, true, 8);
}

export function grassTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#5f7d42';
  g.fillRect(0, 0, 256, 256);
  const rng = mulberry32(515);
  for (let i = 0; i < 9000; i++) {
    const v = 70 + Math.floor(rng() * 50);
    g.fillStyle = `rgba(${v - 18},${v + 22},${v - 34},${0.25 + rng() * 0.3})`;
    g.fillRect(rng() * 256, rng() * 256, 1.5, 2.5);
  }
  return tex(c, true, true, 8);
}

// Alte Fassaden: Putz + Sprossenfenster (2×2 pro Kachel = ca. 6,4 m)
export function oldTownTextures() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#efede8';
  g.fillRect(0, 0, 256, 256);
  const [e, ge] = canvas(256, 256);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, 256, 256);
  const rng = mulberry32(4242);
  for (let i = 0; i < 2600; i++) {
    const v = 205 + Math.floor(rng() * 40);
    g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.25)`;
    g.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      const cx0 = col * 128 + 64, cy0 = r * 128 + 62;
      const w = 54, h = 78;
      const x = cx0 - w / 2, y = cy0 - h / 2;
      g.fillStyle = '#f7f5f0';
      g.fillRect(x - 5, y - 5, w + 10, h + 10);
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, '#4b5c72'); gr.addColorStop(0.45, '#2c3a4c'); gr.addColorStop(1, '#1e2836');
      g.fillStyle = gr;
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(190,210,230,0.22)';
      g.beginPath(); g.moveTo(x + 4, y + h); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.8, y); g.lineTo(x + 4, y + h); g.fill();
      g.fillStyle = '#f4f1ea';
      g.fillRect(x + w / 2 - 2, y, 4, h);
      g.fillRect(x, y + h * 0.42 - 2, w, 4);
      g.fillStyle = '#d6d0c4';
      g.fillRect(x - 9, y + h + 5, w + 18, 7);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x - 9, y + h + 12, w + 18, 3);
      if (rng() < 0.36) {
        ge.globalAlpha = 0.65 + rng() * 0.3;
        ge.fillStyle = ['#ffd9a2', '#ffe6bd', '#ffcf8a', '#fff0d0'][Math.floor(rng() * 4)];
        ge.fillRect(x + 2, y + 2, w - 4, h - 4);
        ge.globalAlpha = 0.55;
        ge.fillStyle = '#000';
        ge.fillRect(x + w / 2 - 2, y, 4, h);
        ge.fillRect(x, y + h * 0.42 - 2, w, 4);
        ge.globalAlpha = 1;
      }
    }
  }
  return { map: tex(c, true, true, 8), emissive: tex(e, true, true, 4) };
}

// Moderne Fassaden: helle Platten + große Fenster (2×2 pro Kachel = ca. 7,2 m)
export function modernTextures() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#e9ebee';
  g.fillRect(0, 0, 256, 256);
  const [e, ge] = canvas(256, 256);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, 256, 256);
  const rng = mulberry32(8080);
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      const x = col * 128 + 14, y = r * 128 + 16;
      const w = 100, h = 88;
      g.fillStyle = '#b9bfc7';
      g.fillRect(x - 3, y - 3, w + 6, h + 6);
      const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
      gr.addColorStop(0, '#6f88a6'); gr.addColorStop(0.5, '#3f5670'); gr.addColorStop(1, '#27374b');
      g.fillStyle = gr;
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(200,220,240,0.18)';
      g.beginPath(); g.moveTo(x + 6, y + h); g.lineTo(x + w * 0.6, y); g.lineTo(x + w * 0.85, y); g.lineTo(x + 6, y + h); g.fill();
      g.fillStyle = '#c9ced5';
      g.fillRect(x + w / 2 - 2, y, 4, h);
      g.fillStyle = '#f2f3f5';
      g.fillRect(x - 6, y + h + 4, w + 12, 6);
      if (rng() < 0.34) {
        ge.globalAlpha = 0.55 + rng() * 0.35;
        ge.fillStyle = rng() < 0.75 ? '#ffe3b0' : '#dfeaff';
        ge.fillRect(x + 2, y + 2, w - 4, h - 4);
        ge.globalAlpha = 0.6;
        ge.fillStyle = '#000';
        ge.fillRect(x + w / 2 - 2, y, 4, h);
        ge.globalAlpha = 1;
      }
    }
  }
  return { map: tex(c, true, true, 8), emissive: tex(e, true, true, 4) };
}

// Schaufenster-Streifen für Erdgeschosse
export function shopTexture() {
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#14181e';
  g.fillRect(0, 0, 256, 64);
  const rng = mulberry32(606);
  for (let i = 0; i < 6; i++) {
    const x = 6 + i * 42;
    const gr = g.createLinearGradient(x, 8, x + 34, 56);
    gr.addColorStop(0, '#5d7388'); gr.addColorStop(0.5, '#2c3c4c'); gr.addColorStop(1, '#1a242e');
    g.fillStyle = gr;
    g.fillRect(x, 8, 34, 50);
    if (rng() < 0.6) { g.fillStyle = 'rgba(255,214,150,0.42)'; g.fillRect(x + 3, 14, 28, 38); }
    g.fillStyle = '#0d1014'; g.fillRect(x + 34, 0, 8, 64);
  }
  return tex(c, true, true, 4);
}

const SIGN_TEXTS = [
  ['Bäckerei', '#5b3a24', '#f6ead2'], ['Metzgerei', '#7e1d1d', '#fff0dd'], ['Zoiglstube', '#3a2718', '#f0bf5c'], ['Apotheke', '#a81c22', '#ffffff'],
  ['Sparkasse', '#c1121f', '#ffffff'], ['Edeka', '#1d4b9b', '#ffe14d'], ['Friseur', '#26282c', '#f0e3c8'], ['Café Central', '#3c2a1e', '#f2e2c4'],
  ['Buchhandlung', '#1d3b2a', '#efe6cf'], ['Eiscafé', '#b85c7c', '#fff5f0'], ['Autohaus', '#1d2b44', '#e8edf5'], ['Brauhaus', '#4a3418', '#f3d28c'],
  ['Hotel Löwe', '#5a1e1e', '#f5e9cd'], ['Bürgerbüro', '#2f4658', '#eef2f5'], ['Optik', '#20242b', '#e6e9ee'], ['Blumen', '#3b5e3a', '#f3efe2'],
  ['Bahnhof', '#2a3f6b', '#ffffff'], ['Post', '#f2c200', '#1a1a1a'], ['Schreibwaren', '#3a4a7a', '#f2f2f2'], ['Rathaus', '#6a5a48', '#f5efe0'],
  ['Pizzeria', '#7a1f1f', '#f8e8c8'], ['Döner', '#8a2b1a', '#ffe7c4'], ['Tankstelle', '#1d5a3c', '#ffe14d'], ['Kiosk', '#a8322a', '#fff3e0'],
  ['Werkstatt', '#2c3038', '#f2b233'], ['Bank', '#1d3557', '#f1f5f9'], ['Café', '#4e3426', '#f4e4c8'], ['Mode', '#3b2b3f', '#f2e9f2'],
  ['Arena', '#23262c', '#f0b23a'], ['Museum', '#55402c', '#efe5c8'], ['Bücherei', '#27423b', '#efe8d0'], ['Molkerei', '#2c5a7a', '#f4f7fa'],
];

export function createSignAtlas() {
  const COLS = 4, ROWS = 8, CW = 512, CH = 128;
  const [c, g] = canvas(COLS * CW, ROWS * CH);
  g.fillStyle = '#1a1b1d';
  g.fillRect(0, 0, c.width, c.height);
  const cells = [];
  SIGN_TEXTS.forEach(([text, bg, fg], idx) => {
    const col = idx % COLS, row = Math.floor(idx / COLS);
    const x = col * CW, y = row * CH;
    g.fillStyle = bg;
    g.fillRect(x + 6, y + 6, CW - 12, CH - 12);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(x + 6, y + 6, CW - 12, 8);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(x + 6, y + 10, CW - 12, 3);
    g.font = `700 ${text.length > 9 ? 58 : text.length > 7 ? 66 : 84}px "Segoe UI", Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillText(text, x + CW / 2 + 3, y + CH / 2 + 9);
    g.fillStyle = fg;
    g.fillText(text, x + CW / 2, y + CH / 2 + 6);
    cells.push({ u0: col / COLS, u1: (col + 1) / COLS, v0: 1 - (row + 1) / ROWS, v1: 1 - row / ROWS });
  });
  return { texture: tex(c, false, true, 8), cells };
}

export function hazardTexture() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#e0a61e';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#1c1d20';
  for (let i = -128; i < 256; i += 48) {
    g.beginPath();
    g.moveTo(i, 0); g.lineTo(i + 24, 0); g.lineTo(i + 24 + 128, 128); g.lineTo(i + 128, 128);
    g.closePath(); g.fill();
  }
  return tex(c, true, true, 4);
}

export function minecraftSignTexture() {
  const [c, g] = canvas(512, 128);
  g.fillStyle = '#6b5230';
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? '#5c4629' : '#755a36';
    g.fillRect(0, i * 32, 512, 30);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, i * 32 + 30, 512, 2);
  }
  g.imageSmoothingEnabled = false;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let fs = 54;
  g.font = `700 ${fs}px "Courier New", monospace`;
  const tw = g.measureText('MINECRAFT OBERPFALZ').width;
  if (tw > 486) { fs = Math.floor(fs * 486 / tw); g.font = `700 ${fs}px "Courier New", monospace`; }
  g.fillStyle = '#1d1408';
  g.fillText('MINECRAFT OBERPFALZ', 258, 52);
  g.fillStyle = '#f4f0e0';
  g.fillText('MINECRAFT OBERPFALZ', 256, 48);
  g.font = '700 24px "Courier New", monospace';
  g.fillStyle = '#e9dfc0';
  g.fillText('Block für Block', 256, 98);
  return tex(c, false, true, 4);
}

export function clockTexture() {
  const [c, g] = canvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#1c1e22';
  g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f0e9d6';
  g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#22242a';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.lineWidth = i % 3 === 0 ? 6 : 3;
    g.beginPath();
    g.moveTo(64 + Math.sin(a) * 40, 64 - Math.cos(a) * 40);
    g.lineTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48);
    g.stroke();
  }
  g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(92, 72); g.stroke();
  return tex(c, false, true, 4);
}

// Grasboden für das Minecraft-Viertel (16×16 Pixel, Nearest Filter)
export function grassPixelTexture() {
  const [gc, gg] = canvas(16, 16);
  const grng = mulberry32(2026);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const v = grng();
      gg.fillStyle = v < 0.25 ? '#5d9c3d' : v < 0.6 ? '#6cae47' : v < 0.85 ? '#79bb50' : '#86c65a';
      gg.fillRect(x, y, 1, 1);
    }
  }
  const t = tex(gc, true, true, 1);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.repeat.set(24, 24);
  return t;
}

// Satteldach: Grundfläche across × along, Firsthöhe rh. Liegt auf y=0, First entlang z.
export function gableGeo(across, along, rh) {
  const hw = across / 2, hd = along / 2;
  const A = [-hw, 0, -hd], B = [hw, 0, -hd], C = [hw, 0, hd], D = [-hw, 0, hd], R1 = [0, rh, -hd], R2 = [0, rh, hd];
  const pos = [];
  const tri = (p1, p2, p3) => pos.push(...p1, ...p2, ...p3);
  tri(B, R1, R2); tri(B, R2, C);
  tri(D, R2, R1); tri(D, R1, A);
  tri(D, C, R2);
  tri(B, A, R1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
