// Oberpfalz Ride – Korridor Schützenstraße 8 → NORMA → Kochlöffel (Obere Marktstraße hinunter).
// Baut echte Ladenfronten (Schaufenster + großes Markenschild) an die Häuser, dazu Straßenschilder und den NORMA-Werbeturm.
// Alle Läden, Namen und Hausnummern: OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0).
// Schilder und Logos sind selbst gezeichnete Annäherungen in den Originalfarben, keine kopierten Markenbilder.
import * as THREE from 'three';
import { CORRIDOR } from './corridor-data.js';

// ── Farben und Schaufenster-Art je Ladentyp ───────────────────────────────
const KIND = {
  markt:     { bg: '#2f7a3a', fg: '#ffffff', glass: 'markt', awn: 0 },
  kleidung:  { bg: '#22355f', fg: '#ffffff', glass: 'kleidung', awn: 0 },
  baeckerei: { bg: '#5a3620', fg: '#ffe6b0', glass: 'baeckerei', awn: 1 },
  cafe:      { bg: '#4b2a20', fg: '#ffe9c8', glass: 'cafe', awn: 2 },
  gastro:    { bg: '#7a1e1e', fg: '#fff3d6', glass: 'gastro', awn: 3 },
  bank:      { bg: '#0b2a6b', fg: '#ffffff', glass: 'bank', awn: 0 },
  apotheke:  { bg: '#f7f7f4', fg: '#b3121b', glass: 'apotheke', awn: 0 },
  optik:     { bg: '#13233f', fg: '#ffffff', glass: 'optik', awn: 0 },
  telefon:   { bg: '#111827', fg: '#ffffff', glass: 'telefon', awn: 0 },
  drogerie:  { bg: '#f2f2ee', fg: '#20305a', glass: 'drogerie', awn: 0 },
  friseur:   { bg: '#2a2a2e', fg: '#f0e6d2', glass: 'friseur', awn: 0 },
  reise:     { bg: '#0e4f8a', fg: '#ffffff', glass: 'reise', awn: 0 },
  hotel:     { bg: '#2f3a22', fg: '#f0e2b8', glass: 'hotel', awn: 1 },
  laden:     { bg: '#3a3f4a', fg: '#ffffff', glass: 'markt', awn: 0 },
};
// Marken: Originalfarben und Logo-Art (art). art = volles Marken-Logo, sonst großes rundes Zeichen + Name.
// Farben nach öffentlich bekannten Markenfarben: NORMA rot #D60F19 / gelb #FFCC00 / orange #FF6600,
// Müller orange #F16426 / schwarz #282526, Tchibo gold #F0C674 auf blau, Kochlöffel taillengrün #00949E,
// Apollo blau #004E9E / orange #F49800, freenet blau #55ACEE / grün #B3DB7B, C&A rot #C31532.
const SERIF = 'Georgia, "Times New Roman", serif';
const BRAND = {
  'NORMA': { bg: '#D60F19', fg: '#ffffff', art: 'norma' },
  'C&A': { bg: '#ffffff', fg: '#C31532', art: 'ca', font: SERIF, weight: '700' },
  'Müller': { bg: '#ffffff', fg: '#F16426', art: 'mueller' },
  'Tchibo': { bg: '#0B3D7A', fg: '#F0C674', art: 'tchibo', font: SERIF, italic: true },
  'KiK': { bg: '#f1f1f1', fg: '#E2001A', art: 'kik' },
  'Kochlöffel': { bg: '#00949E', fg: '#ffffff', art: 'kochloeffel' },
  'Telekom Shop': { bg: '#E20074', fg: '#ffffff', art: 'telekom' },
  'O2': { bg: '#0A2F9E', fg: '#ffffff', art: 'o2' },
  'Apollo-Optik': { bg: '#004E9E', fg: '#ffffff', art: 'apollo' },
  'freenet': { bg: '#ffffff', fg: '#1F55B0', art: 'freenet' },
  'Deutsche Bank': { bg: '#001C64', fg: '#ffffff', art: 'db' },
  'Commerzbank': { bg: '#FFCC00', fg: '#1a1a1a', art: 'commerzbank' },
  'Klosterapotheke': { bg: '#ffffff', fg: '#C8102E', art: 'apo' },
  'Rathaus-Apotheke': { bg: '#ffffff', fg: '#C8102E', art: 'apo' },
  'Vodafone': { bg: '#E60000', fg: '#ffffff', art: 'vodafone' },
  'H&M': { bg: '#E50010', fg: '#ffffff', art: 'word', italic: true },
  'Takko Fashion': { bg: '#E2001A', fg: '#ffffff', art: 'word', italic: true },
  'Eilles': { bg: '#3A2410', fg: '#F7C948', art: 'word', font: SERIF },
  'Eiscafe Lorenzo': { bg: '#fff6e6', fg: '#1E7A3C', art: 'ice' },
  'Eiscafe Veneto': { bg: '#fff6e6', fg: '#A01C2A', art: 'ice' },
  'Eiscafe Marino': { bg: '#fff6e6', fg: '#7A2A3A', art: 'ice' },
  'MATT Optik': { bg: '#16233d', fg: '#ffffff', logo: 'M' },
  'Der Bäcker Feihl': { bg: '#4a2a18', fg: '#ffe0a0', logo: 'F' },
  'Gervintea': { bg: '#1f4a3a', fg: '#f0e6c8', logo: 'G' },
  "CAN's Lokanta": { bg: '#a81c1c', fg: '#ffe9a8', logo: 'C' },
  'Hans Krauß Bratwursthaus': { bg: '#5a1f14', fg: '#ffe9c0', logo: 'H' },
  "Ekler's Döner & Pizza": { bg: '#c81e1e', fg: '#ffffff', logo: 'E' },
  'Kürzinger': { bg: '#3b2f5c', fg: '#ffffff', logo: 'K' },
  'Mode Frenzel': { bg: '#6a2a3a', fg: '#ffffff', logo: 'F' },
  'liberty woman': { bg: '#141414', fg: '#ffffff', logo: 'L' },
  'mister*lady': { bg: '#141414', fg: '#ffffff', logo: 'm' },
  'CB Parfümerie': { bg: '#f2e6ea', fg: '#5a1a3a', logo: 'CB' },
  'Plank': { bg: '#3a2a1e', fg: '#ffe9c0', logo: 'P' },
  'Sipl': { bg: '#7a4a1e', fg: '#ffffff', logo: 'S' },
  'Gschneidinger': { bg: '#5a3a22', fg: '#ffe9b0', logo: 'G' },
  'WM Reisen': { bg: '#0e4f8a', fg: '#ffffff', logo: 'W' },
  'Obst Gemüse Feinkost Schmidt': { bg: '#2f6b2f', fg: '#ffffff', logo: 'S' },
  'Niedermayer': { bg: '#24262b', fg: '#ffffff', logo: 'N' },
  'Vortag': { bg: '#6b4a2a', fg: '#fff1d0', logo: 'V' },
  'HypoVereinsbank': { bg: '#0a2f6b', fg: '#ffffff', logo: 'H' },
  // Läden auf dem Weg von NORMA bis Kochlöffel
  'Cave Barber Club': { bg: '#17171a', fg: '#e8c87a', logo: 'C' },
  'eyes+more': { bg: '#00519e', fg: '#ffffff', logo: 'e+m', logoBg: '#ffffff', logoFg: '#00519e' },
  'Juwelier Schlierf': { bg: '#1a1a22', fg: '#e8d49a', logo: 'S' },
  'Hotel Lehmeier': { bg: '#3a2a1e', fg: '#f0e2b8', logo: 'L' },
  'On point': { bg: '#2a2f38', fg: '#ffffff', logo: 'O' },
  'Wittl': { bg: '#7a3f1d', fg: '#fff0cc', logo: 'W' },
  "Ernsting's family": { bg: '#c8102e', fg: '#ffffff', logo: 'E' },
  'NaturHautNah': { bg: '#f4ece4', fg: '#7a4a5a', logo: 'N' },
  'DER Reisebüro': { bg: '#0e4f8a', fg: '#ffffff', logo: 'D' },
  'Bögerl': { bg: '#7a1e1e', fg: '#ffe9c0', logo: 'B' },
  'Anton Peter': { bg: '#22355f', fg: '#ffffff', logo: 'A' },
  'Fielmann': { bg: '#003a8c', fg: '#ffffff', logo: 'F' },
  'Hunkemöller': { bg: '#141414', fg: '#ffffff', logo: 'H', logoBg: '#e6007e', logoFg: '#ffffff' },
  'Street One': { bg: '#ffffff', fg: '#141414', logo: 'S1', logoBg: '#141414', logoFg: '#ffffff' },
  'Mittendrin': { bg: '#6a2a3a', fg: '#ffffff', logo: 'M' },
  'Witt Weiden': { bg: '#c8102e', fg: '#ffffff', logo: 'W' },
  'Nails - Fuß und mehr': { bg: '#f0d9e6', fg: '#6a2a5a', logo: 'N' },
};
const FALLBACK = [['#7a2a2a', '#fff'], ['#1f4a3a', '#fff'], ['#2a3f6a', '#fff'], ['#5a3a22', '#ffe9b0'], ['#3a3a40', '#fff'], ['#8a1f2a', '#fff'], ['#e9e2d0', '#26324a'], ['#2f6b4a', '#fff']];

function specFor(shop) {
  const k = KIND[shop.kind] || KIND.laden;
  const b = BRAND[shop.n] || BRAND[shop.brand] || null;
  if (b) return Object.assign({}, k, b);
  let h = 0; for (let i = 0; i < shop.n.length; i++) h = (h * 31 + shop.n.charCodeAt(i)) >>> 0;
  const f = FALLBACK[h % FALLBACK.length];
  return Object.assign({}, k, { bg: f[0], fg: f[1], logo: shop.n.trim()[0].toUpperCase() });
}

// ── Canvas-Helfer ────────────────────────────────────────────────────────
const FONT = 'Arial, "Helvetica Neue", Helvetica, sans-serif';
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function fitFont(g, text, maxW, maxPx, weight = '900') {
  let px = maxPx; g.font = `${weight} ${px}px ${FONT}`;
  while (px > 12 && g.measureText(text).width > maxW) { px -= 2; g.font = `${weight} ${px}px ${FONT}`; }
  return px;
}
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function logoDisc(g, cx, cy, r, spec) {
  if (!spec.logo) return;
  g.fillStyle = spec.logoBg || spec.fg;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = Math.max(1.5, r * 0.07); g.stroke();
  const label = String(spec.logo);
  g.fillStyle = spec.logoFg || spec.bg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = Math.round(label.length > 2 ? r * 0.82 : label.length > 1 ? r * 0.98 : r * 1.28);
  g.font = `900 ${fs}px ${FONT}`;
  g.fillText(label, cx, cy + r * 0.06);
}

// ── Marken-Logos: Embleme (mittig in einem Quadrat der Größe s) ──────────
// Alle Formen sind selbst gezeichnete Annäherungen an die bekannten Marken, in den Originalfarben.
const EMBLEM = {
  ca(g, cx, cy, s) {
    // rote Blütenranke um weißes Oval, darin rotes „C&A“ in Serifenschrift
    const rx = s * 0.50, ry = s * 0.42, n = 18;
    g.fillStyle = '#C31532';
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * rx * 0.84, cy + Math.sin(a) * ry * 0.84, s * 0.105, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, rx * 0.74, ry * 0.74, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#C31532'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.round(s * 0.38)}px ${SERIF}`; g.fillText('C&A', cx, cy + s * 0.03);
  },
  mueller(g, cx, cy, s) {
    // orange Blüte (8 Blätter), weiße Mitte, schwarzes M
    g.fillStyle = '#F16426';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * s * 0.33, cy + Math.sin(a) * s * 0.33, s * 0.17, s * 0.115, a, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, s * 0.30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#282526'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.round(s * 0.42)}px ${FONT}`; g.fillText('M', cx, cy + s * 0.04);
  },
  tchibo(g, cx, cy, s) {
    // goldene Kaffeebohne mit geschwungener Naht
    g.save(); g.translate(cx, cy); g.rotate(-0.5);
    g.fillStyle = '#F0C674'; g.beginPath(); g.ellipse(0, 0, s * 0.34, s * 0.46, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0B3D7A'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(0, -s * 0.36); g.bezierCurveTo(s * 0.16, -s * 0.12, -s * 0.16, s * 0.12, 0, s * 0.36); g.stroke();
    g.restore();
  },
  kochloeffel(g, cx, cy, s) {
    // weißer Löffel im weißen Ring auf Taillengrün
    g.fillStyle = '#00949E'; g.beginPath(); g.arc(cx, cy, s * 0.46, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = s * 0.07; g.beginPath(); g.arc(cx, cy, s * 0.42, 0, Math.PI * 2); g.stroke();
    g.save(); g.translate(cx, cy); g.rotate(-0.78); g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(0, -s * 0.14, s * 0.15, s * 0.21, 0, 0, Math.PI * 2); g.fill();
    rr(g, -s * 0.045, s * 0.04, s * 0.09, s * 0.36, s * 0.04); g.fill();
    g.restore();
  },
  telekom(g, cx, cy, s) {
    // weißes „T“ aus Quadraten
    const q = s * 0.19, gp = s * 0.05;
    g.fillStyle = '#ffffff';
    for (let i = -1; i <= 1; i++) { rr(g, cx + i * (q + gp) - q / 2, cy - s * 0.34, q, q, q * 0.16); g.fill(); }
    for (let j = 1; j <= 2; j++) { rr(g, cx - q / 2, cy - s * 0.34 + j * (q + gp), q, q, q * 0.16); g.fill(); }
  },
  apollo(g, cx, cy, s) {
    // Punktkreis: weiße Punkte außen, orange innen
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = s * 0.03; g.beginPath(); g.arc(cx, cy, s * 0.42, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * s * 0.42, cy + Math.sin(a) * s * 0.42, s * 0.05, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#F49800';
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * s * 0.18, cy + Math.sin(a) * s * 0.18, s * 0.07, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(cx, cy + s * 0.04, s * 0.075, 0, Math.PI * 2); g.fill();
  },
  freenet(g, cx, cy, s) {
    // blaue und grüne Luftblasen
    g.fillStyle = '#55ACEE'; g.beginPath(); g.arc(cx - s * 0.16, cy + s * 0.10, s * 0.30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#B3DB7B'; g.beginPath(); g.arc(cx + s * 0.20, cy - s * 0.10, s * 0.22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222222'; g.beginPath(); g.arc(cx + s * 0.20, cy + s * 0.24, s * 0.10, 0, Math.PI * 2); g.fill();
  },
  db(g, cx, cy, s) {
    // weißes Quadrat mit Schrägstrich
    g.strokeStyle = '#ffffff'; g.lineWidth = s * 0.08; g.strokeRect(cx - s * 0.40, cy - s * 0.40, s * 0.80, s * 0.80);
    g.lineWidth = s * 0.11; g.beginPath(); g.moveTo(cx - s * 0.26, cy + s * 0.26); g.lineTo(cx + s * 0.26, cy - s * 0.26); g.stroke();
  },
  commerzbank(g, cx, cy, s) {
    // schwarzer Bogen mit Pfeilspitze
    g.strokeStyle = '#1a1a1a'; g.lineWidth = s * 0.11; g.beginPath(); g.arc(cx - s * 0.04, cy, s * 0.36, 0.6, Math.PI * 2 - 0.3); g.stroke();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(cx + s * 0.18, cy - s * 0.36); g.lineTo(cx + s * 0.46, cy - s * 0.40); g.lineTo(cx + s * 0.40, cy - s * 0.12); g.closePath(); g.fill();
  },
  apo(g, cx, cy, s, spec) {
    // rotes Apotheken-„A“ im Ring
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, s * 0.46, 0, Math.PI * 2); g.fill();
    g.strokeStyle = spec.fg || '#C8102E'; g.lineWidth = s * 0.075; g.beginPath(); g.arc(cx, cy, s * 0.42, 0, Math.PI * 2); g.stroke();
    g.fillStyle = spec.fg || '#C8102E'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.round(s * 0.60)}px ${FONT}`; g.fillText('A', cx, cy + s * 0.04);
  },
  vodafone(g, cx, cy, s) {
    // weißer Kreis mit rotem Komma
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, s * 0.44, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#E60000'; g.lineWidth = s * 0.10; g.beginPath(); g.arc(cx, cy, s * 0.30, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#E60000'; g.beginPath(); g.arc(cx - s * 0.02, cy - s * 0.04, s * 0.11, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx - s * 0.04, cy - s * 0.04); g.lineTo(cx + s * 0.10, cy + s * 0.14); g.lineTo(cx - s * 0.12, cy + s * 0.10); g.closePath(); g.fill();
  },
  ice(g, cx, cy, s) {
    // Eisbecher: Waffel unten, drei Kugeln
    g.fillStyle = '#d9a25a'; g.beginPath(); g.moveTo(cx - s * 0.22, cy + s * 0.04); g.lineTo(cx + s * 0.22, cy + s * 0.04); g.lineTo(cx, cy + s * 0.48); g.closePath(); g.fill();
    g.fillStyle = '#E85A8A'; g.beginPath(); g.arc(cx - s * 0.17, cy - s * 0.10, s * 0.20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFF1C8'; g.beginPath(); g.arc(cx + s * 0.17, cy - s * 0.10, s * 0.20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6FC08A'; g.beginPath(); g.arc(cx, cy - s * 0.28, s * 0.20, 0, Math.PI * 2); g.fill();
  },
};

// NORMA: rotes Feld mit gelben Bändern oben und unten, orangen Trennlinien, weißem NORMA.
function normaBands(g, W, H) {
  const band = Math.round(H * 0.095), line = Math.max(2, Math.round(H * 0.028));
  g.fillStyle = '#D60F19'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#FFCC00'; g.fillRect(0, 0, W, band); g.fillRect(0, H - band, W, band);
  g.fillStyle = '#FF6600'; g.fillRect(0, band, W, line); g.fillRect(0, H - band - line, W, line);
}
function drawNorma(g, W, H, text) {
  normaBands(g, W, H);
  const pad = Math.round(H * 0.095) + Math.round(H * 0.028);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitFont(g, text, W - H * 0.45, Math.round((H - 2 * pad) * 1.05), '900');
  g.fillText(text, W / 2, H / 2 + H * 0.03);
}
function drawKik(g, W, H) {
  // silberner Rahmen, weißes Feld, rotes KiK
  g.fillStyle = '#ececec'; g.fillRect(0, 0, W, H);
  const s = Math.round(H * 0.88), x = (W - s) / 2, y = (H - s) / 2, r = s * 0.14;
  const gr = g.createLinearGradient(x, y, x + s, y + s);
  gr.addColorStop(0, '#fbfbfb'); gr.addColorStop(0.45, '#9fa3a8'); gr.addColorStop(0.55, '#e2e5e8'); gr.addColorStop(1, '#7d8186');
  g.fillStyle = gr; rr(g, x, y, s, s, r); g.fill();
  g.fillStyle = '#ffffff'; rr(g, x + s * 0.085, y + s * 0.085, s * 0.83, s * 0.83, r * 0.6); g.fill();
  g.fillStyle = '#E2001A'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `italic 900 ${Math.round(s * 0.50)}px ${FONT}`; g.fillText('KiK', W / 2, H / 2 + s * 0.03);
}
function drawO2(g, W, H) {
  // blaues Feld, weiße Luftblasen, großes weißes O2
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#123bb0'); gr.addColorStop(1, '#001A6E');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  for (const [fx, fy, fr] of [[0.08, 0.3, 0.18], [0.15, 0.74, 0.10], [0.90, 0.28, 0.14], [0.84, 0.74, 0.09]]) { g.beginPath(); g.arc(W * fx, H * fy, H * fr, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitFont(g, 'O2', W * 0.45, Math.round(H * 0.78), '900');
  g.fillText('O2', W / 2, H / 2 + H * 0.03);
}

// ── Schild (Fassade über dem Schaufenster), 2,40–3,10 m ──────────────────
// Höhe 0,70 m: bleibt unter dem ersten Stock (niedrigstes Erdgeschoss im Korridor: 3,1 m).
const FASCIA_H = 0.70;
const FASCIA_Y0 = 2.40;
const PX_PER_M = 200;
function fasciaTex(w, text, spec) {
  const W = Math.max(320, Math.min(1280, Math.round(w * PX_PER_M))), H = Math.round(FASCIA_H * PX_PER_M);
  const c = mkCanvas(W, H), g = c.getContext('2d');
  const art = spec.art || null;
  if (art === 'norma') drawNorma(g, W, H, text);
  else if (art === 'kik') drawKik(g, W, H);
  else if (art === 'o2') drawO2(g, W, H);
  else if (art === 'word') {
    // reine Wortmarke, groß und mittig
    g.fillStyle = spec.bg; g.fillRect(0, 0, W, H);
    const fontOf = (px) => `${spec.italic ? 'italic ' : ''}${spec.weight || '900'} ${px}px ${spec.font || FONT}`;
    let px = Math.round(H * 0.80); g.font = fontOf(px);
    while (px > 16 && g.measureText(text).width > W - 24) { px -= 2; g.font = fontOf(px); }
    g.fillStyle = spec.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + H * 0.03);
  } else if (art && EMBLEM[art]) {
    // Emblem + Name, zusammen mittig, in Originalfarben
    g.fillStyle = spec.bg; g.fillRect(0, 0, W, H);
    if (art === 'ice') {
      const bh = Math.round(H * 0.11);
      g.fillStyle = '#0F8A4A'; g.fillRect(0, H - bh, W / 3, bh);
      g.fillStyle = '#ffffff'; g.fillRect(W / 3, H - bh, W / 3, bh);
      g.fillStyle = '#C8102E'; g.fillRect((2 * W) / 3, H - bh, W / 3, bh);
    }
    const s = Math.round(H * 0.92), gap = Math.round(H * 0.10), margin = 10;
    const cy = H / 2 - (art === 'ice' ? H * 0.055 : 0);
    const fontOf = (px) => `${spec.italic ? 'italic ' : ''}${spec.weight || '900'} ${px}px ${spec.font || FONT}`;
    let px = Math.round(H * 0.76); g.font = fontOf(px);
    while (px > 18 && g.measureText(text).width > W - 2 * margin - s - gap) { px -= 2; g.font = fontOf(px); }
    const tw = g.measureText(text).width, total = s + gap + tw;
    const x0 = Math.max(margin, (W - total) / 2);
    EMBLEM[art](g, x0 + s / 2, cy, s, spec);
    g.fillStyle = spec.fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = fontOf(px);
    g.fillText(text, x0 + s + gap, cy + H * 0.035);
  } else {
    // große runde Marke + großer Name
    g.fillStyle = spec.bg; g.fillRect(0, 0, W, H);
    const r = H * 0.42, margin = 12, gap = 12;
    logoDisc(g, margin + r, H / 2, r, spec);
    g.fillStyle = spec.fg; g.textBaseline = 'middle'; g.textAlign = 'left';
    fitFont(g, text, W - (margin + 2 * r + gap) - margin, Math.round(H * 0.74), '900');
    g.fillText(text, margin + 2 * r + gap, H / 2 + H * 0.04);
  }
  // Lichtreflex und Rahmen über allem
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.32, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
  return toTex(c);
}

// ── Schaufenster: gemeinsame Innenraum-Bilder je Art ─────────────────────
const GW = 512, GH = 256;
function interior(kind, seed) {
  const c = mkCanvas(GW, GH), g = c.getContext('2d'), rnd = rng(seed);
  const grad = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, GH); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, GW, GH); };
  const poster = (x, y, w, h, bg, fg, lines) => {
    g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => { const fs = Math.round(h * (ln.big ? 0.34 : 0.2)); g.font = `${ln.big ? 900 : 700} ${fs}px ${FONT}`; g.fillText(ln.t, x + w / 2, y + h * (0.3 + i * 0.28)); });
  };
  const shelf = (x0, y0, x1, h, pal, wMin = 7, wMax = 15) => {
    g.fillStyle = '#3a3029'; g.fillRect(x0, y0, x1 - x0, 4);
    let x = x0 + 3;
    while (x < x1 - wMax) {
      const ww = wMin + rnd() * (wMax - wMin), bh = h * (0.45 + rnd() * 0.5);
      g.fillStyle = pal[Math.floor(rnd() * pal.length)]; rr(g, x, y0 - bh, ww, bh, 2); g.fill();
      x += ww + 2 + rnd() * 3;
    }
  };
  const frames = (panels, doorPanel) => {
    g.fillStyle = '#2a2d32';
    for (let i = 0; i <= panels; i++) { const x = Math.round((GW * i) / panels) - (i === 0 ? 0 : 5); g.fillRect(x, 0, i === 0 ? 8 : 10, GH); }
    g.fillRect(0, 0, GW, 10); g.fillRect(0, GH - 8, GW, 8);
    // Tür: Rahmen und Griff in einem Feld
    if (doorPanel != null) {
      const x0 = (GW * doorPanel) / panels + 12, x1 = (GW * (doorPanel + 1)) / panels - 12;
      g.strokeStyle = '#1e2126'; g.lineWidth = 6; g.strokeRect(x0, 16, x1 - x0, GH - 26);
      g.fillStyle = '#d8dde3'; rr(g, x1 - 26, GH * 0.46, 7, 46, 3); g.fill();
    }
    // Glasreflexe
    g.fillStyle = 'rgba(255,255,255,0.10)';
    for (const [x, w] of [[0.12, 34], [0.2, 12], [0.62, 44], [0.71, 14]]) { g.beginPath(); g.moveTo(GW * x, 10); g.lineTo(GW * x + w, 10); g.lineTo(GW * x + w - 70, GH - 8); g.lineTo(GW * x - 70, GH - 8); g.closePath(); g.fill(); }
  };
  const lights = (n, col = '#ffd98a') => {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) { const x = GW * (i + 0.5) / n; g.beginPath(); g.arc(x, 34, 7, 0, Math.PI * 2); g.fill(); const gr = g.createRadialGradient(x, 34, 2, x, 34, 40); gr.addColorStop(0, 'rgba(255,220,140,0.45)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gr; g.fillRect(x - 40, 0, 80, 80); g.fillStyle = col; }
  };

  switch (kind) {
    case 'markt': {
      grad('#f6efdd', '#d8c9ac');
      lights(3, '#fff1cf');
      const pal = ['#d8232a', '#f2b632', '#3f8f3f', '#2f6fb5', '#e86a2a', '#f4e9d0', '#8a4f9a'];
      for (const y of [92, 140, 188]) shelf(12, y, GW - 12, 34, pal);
      for (let i = 0; i < 26; i++) { g.fillStyle = ['#e23b2e', '#f2a53a', '#5aa83a', '#f4d03f'][i % 4]; g.beginPath(); g.arc(24 + i * 18, 226 + (i % 2) * 5, 8, 0, Math.PI * 2); g.fill(); }
      poster(30, 22, 150, 62, '#d8232a', '#ffffff', [{ t: 'ANGEBOTE', big: true }, { t: 'JEDE WOCHE NEU', big: false }]);
      poster(352, 22, 128, 62, '#f6c623', '#b3121b', [{ t: 'FRISCH', big: true }, { t: '& GÜNSTIG', big: false }]);
      frames(4, 1);
      break;
    }
    case 'kleidung': {
      grad('#efeae2', '#cfc6b8'); g.fillStyle = '#a8967c'; g.fillRect(0, GH - 26, GW, 26);
      lights(4, '#fff3da');
      const pal = ['#c23a3a', '#2f5a8a', '#e0b84a', '#3a7a5a', '#e8e2d6', '#8a4a8a', '#2b2f38', '#d87a3a'];
      for (const [x0, x1] of [[26, 250], [278, 486]]) {
        g.fillStyle = '#4a4f57'; g.fillRect(x0, 108, x1 - x0, 5);
        for (let x = x0 + 8; x < x1 - 18; x += 22) { const hh = 66 + rnd() * 26; g.fillStyle = pal[Math.floor(rnd() * pal.length)]; rr(g, x, 112, 18, hh, 4); g.fill(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + 8, 112, 2, hh - 6); }
      }
      // Schaufensterpuppe
      g.fillStyle = '#d9d2c6'; g.beginPath(); g.arc(240, 172, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a5a8a'; rr(g, 222, 184, 36, 50, 8); g.fill();
      poster(340, 20, 140, 70, '#141414', '#ffffff', [{ t: 'SALE', big: true }, { t: 'NEUE KOLLEKTION', big: false }]);
      frames(4, 2);
      break;
    }
    case 'baeckerei': {
      grad('#f8e6bd', '#e0c086'); lights(3, '#ffe2a0');
      const pal = ['#b9732f', '#d99a4a', '#8a4f22', '#e6b35a', '#a8642a', '#f0cf8a'];
      for (const y of [96, 146, 196]) shelf(14, y, GW - 14, 38, pal, 18, 32);
      g.fillStyle = '#6a4526'; g.fillRect(24, 216, 220, 40); g.fillStyle = '#f3e0b8'; g.fillRect(24, 208, 220, 10);
      poster(320, 20, 160, 76, '#4a2a18', '#ffe6b0', [{ t: 'FRISCH', big: true }, { t: 'BROT & BRÖTCHEN', big: false }]);
      frames(4, 0);
      break;
    }
    case 'cafe': {
      grad('#5a3527', '#2c1811'); lights(4, '#ffd27a');
      g.fillStyle = '#3a241a'; g.fillRect(40, 190, GW - 80, 44); g.fillStyle = '#7a5a3e'; g.fillRect(40, 184, GW - 80, 8);
      g.fillStyle = '#cfe6ee'; g.fillRect(80, 150, 120, 36); g.strokeStyle = '#e8e8e8'; g.lineWidth = 3; g.strokeRect(80, 150, 120, 36);
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#f2c14e', '#e8a0a8', '#8a5a3a', '#fff1d0', '#d8673a'][i]; g.beginPath(); g.arc(98 + i * 22, 176, 9, 0, Math.PI * 2); g.fill(); }
      for (const x of [280, 380, 466]) { g.fillStyle = '#d8cbb8'; g.beginPath(); g.arc(x, 214, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(x, 210, 9, 0, Math.PI * 2); g.fill(); }
      poster(300, 18, 180, 70, '#1f2d24', '#f2ead8', [{ t: 'KAFFEE & KUCHEN', big: true }, { t: 'HAUSGEMACHT', big: false }]);
      frames(4, 2);
      break;
    }
    case 'gastro': {
      grad('#5e261d', '#2a110d'); lights(3, '#ffcf7a');
      g.fillStyle = '#3a1f16'; g.fillRect(30, 186, GW - 60, 48); g.fillStyle = '#c9a25a'; g.fillRect(30, 180, GW - 60, 7);
      g.fillStyle = '#d9d2c4'; for (const x of [70, 150, 232]) { rr(g, x, 140, 54, 40, 5); g.fill(); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 156, 54, 3); g.fillStyle = '#d9d2c4'; }
      poster(340, 18, 150, 76, '#f2c14e', '#5a1a14', [{ t: 'MENÜ', big: true }, { t: 'TÄGLICH FRISCH', big: false }]);
      poster(20, 20, 90, 50, '#2a1a14', '#ffe9c0', [{ t: 'ÖFFNUNG', big: false }, { t: 'TÄGLICH', big: true }]);
      frames(4, 0);
      break;
    }
    case 'bank': {
      grad('#dfe8f4', '#b6c5da'); lights(2, '#eaf2ff');
      g.fillStyle = '#0b2a6b'; g.fillRect(30, 40, 120, 170);
      g.fillStyle = '#ffffff'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.fillText('€', 90, 110);
      g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 4; i++) g.fillRect(46, 136 + i * 16, 88 - (i % 2) * 22, 5);
      g.fillStyle = '#1f2b3a'; rr(g, 330, 96, 96, 130, 8); g.fill(); g.fillStyle = '#3d8fd6'; g.fillRect(344, 112, 68, 46); g.fillStyle = '#c9d2dc'; g.fillRect(354, 172, 12, 30); g.fillRect(370, 172, 12, 30); g.fillRect(386, 172, 12, 30); g.fillStyle = '#8fb6e8'; g.fillRect(344, 208, 68, 6);
      poster(170, 30, 130, 80, '#0b2a6b', '#ffffff', [{ t: 'BERATUNG', big: true }, { t: 'KONTO & KARTE', big: false }]);
      frames(4, 1);
      break;
    }
    case 'apotheke': {
      grad('#f8fbf8', '#dbe8df'); lights(2, '#ffffff');
      const pal = ['#ffffff', '#3f8f3f', '#d8232a', '#2f6fb5', '#f2d27a', '#b9d9c4'];
      for (const y of [100, 150, 200]) shelf(230, y, GW - 14, 34, pal, 9, 18);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(106, 112, 58, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#b3121b'; g.lineWidth = 8; g.stroke();
      g.fillStyle = '#b3121b'; g.font = `900 84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 106, 118);
      poster(28, 186, 156, 42, '#1f7a4a', '#ffffff', [{ t: 'APOTHEKE', big: true }]);
      g.fillStyle = '#b3121b'; g.fillRect(286, 26, 18, 46); g.fillRect(272, 40, 46, 18);
      frames(4, 2);
      break;
    }
    case 'optik': {
      grad('#f4f7fb', '#d3dae4'); lights(4, '#ffffff');
      const glasses = (x, y, col) => { g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x - 20, y, 15, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(x + 20, y, 15, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 35, y - 4); g.lineTo(x - 46, y - 12); g.moveTo(x + 35, y - 4); g.lineTo(x + 46, y - 12); g.stroke(); };
      for (let i = 0; i < 3; i++) { const x = 80 + i * 86; g.fillStyle = '#e4e8ee'; g.fillRect(x - 44, 206, 88, 40); glasses(x, 168 - (i % 2) * 12, ['#1c1c1c', '#8a3a2a', '#2a4a8a'][i]); }
      glasses(388, 128, '#1c1c1c');
      poster(320, 22, 164, 70, '#13233f', '#ffffff', [{ t: 'SEHTEST', big: true }, { t: 'BRILLEN & KONTAKTLINSEN', big: false }]);
      frames(4, 1);
      break;
    }
    case 'telefon': {
      grad('#f0f3f8', '#c8d0dc'); lights(3, '#ffffff');
      const phone = (x, y, scr) => { g.fillStyle = '#15181d'; rr(g, x, y, 36, 66, 6); g.fill(); g.fillStyle = scr; rr(g, x + 4, y + 6, 28, 48, 3); g.fill(); };
      for (let i = 0; i < 4; i++) { g.fillStyle = '#dfe4ea'; g.fillRect(38 + i * 62, 196, 50, 44); phone(45 + i * 62, 134, ['#3d8fd6', '#e23b2e', '#3fa86a', '#f2b632'][i]); }
      poster(300, 24, 180, 78, '#0050ff', '#ffffff', [{ t: 'SMARTPHONES', big: true }, { t: 'TARIFE & ZUBEHÖR', big: false }]);
      frames(4, 2);
      break;
    }
    case 'drogerie': {
      grad('#f8f1f3', '#e4d5da'); lights(4, '#fff5f7');
      const pal = ['#e85a8a', '#f3c4d2', '#ffffff', '#7ac4d8', '#f2d27a', '#b48ad8', '#3f8f8f'];
      for (const y of [96, 146, 196]) shelf(14, y, GW - 14, 36, pal, 8, 16);
      poster(330, 20, 150, 66, '#e85a8a', '#ffffff', [{ t: 'PFLEGE', big: true }, { t: '& KOSMETIK', big: false }]);
      frames(4, 1);
      break;
    }
    case 'friseur': {
      grad('#efe9df', '#cdc3b3'); lights(3, '#fff3da');
      for (const x of [40, 210]) { g.fillStyle = '#8a8273'; g.fillRect(x, 50, 120, 150); g.fillStyle = '#c9dbe4'; g.fillRect(x + 8, 58, 104, 134); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x + 30, 58); g.lineTo(x + 62, 58); g.lineTo(x + 30, 192); g.lineTo(x + 8, 192); g.closePath(); g.fill(); }
      g.fillStyle = '#2a2a2e'; rr(g, 378, 150, 60, 70, 10); g.fill(); g.fillStyle = '#3a3a40'; g.fillRect(396, 216, 24, 26);
      poster(360, 22, 130, 74, '#2a2a2e', '#f0e6d2', [{ t: 'FRISEUR', big: true }, { t: 'TERMIN & WALK-IN', big: false }]);
      frames(4, 1);
      break;
    }
    case 'reise': {
      grad('#e9f1fa', '#c2d5e9'); lights(3, '#ffffff');
      poster(28, 26, 150, 150, '#1f9ad6', '#ffffff', [{ t: 'URLAUB', big: true }, { t: 'FLÜGE · HOTELS', big: false }, { t: 'BERATUNG', big: false }]);
      g.fillStyle = '#f6c623'; g.beginPath(); g.arc(380, 74, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2f8fbf'; g.fillRect(310, 150, 170, 80); g.fillStyle = '#f3e6c4'; g.fillRect(310, 186, 170, 44);
      poster(210, 30, 100, 70, '#0e4f8a', '#ffffff', [{ t: 'REISEN', big: true }]);
      frames(4, 2);
      break;
    }
    case 'hotel': {
      grad('#3e3024', '#1d1611');
      g.fillStyle = '#5a3c22'; rr(g, 30, 66, 150, 180, 6); g.fill(); g.fillStyle = '#2b1c10'; rr(g, 42, 78, 126, 156, 4); g.fill();
      g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(200, 96, 12, 0, Math.PI * 2); g.fill(); g.fillStyle = '#e9dcc0'; g.fillRect(100, 120, 26, 6);
      g.fillStyle = '#7a5a3a'; g.fillRect(300, 198, 120, 42); g.fillStyle = '#3f7a4a'; g.beginPath(); g.arc(360, 168, 32, 0, Math.PI * 2); g.fill(); g.fillStyle = '#7a4a2a'; g.fillRect(354, 196, 12, 40);
      poster(300, 24, 170, 66, '#c9a25a', '#2a1a0c', [{ t: 'REZEPTION', big: true }, { t: 'ZIMMER FREI', big: false }]);
      frames(4, 1);
      break;
    }
    default: {
      grad('#efe8da', '#cfc3ae'); lights(3, '#fff1cf');
      const pal = ['#c23a3a', '#2f6fb5', '#3f8f3f', '#e0b84a', '#f4e9d0', '#8a4f9a'];
      for (const y of [104, 160]) shelf(14, y, GW - 14, 40, pal, 12, 24);
      poster(320, 20, 160, 70, '#3a3f4a', '#ffffff', [{ t: 'ANGEBOTE', big: true }, { t: 'IM LADEN', big: false }]);
      frames(4, 1);
    }
  }
  return c;
}

// ── Markisen ─────────────────────────────────────────────────────────────
const AWN = [['#a82a2a', '#f3ead8'], ['#2f5a3a', '#f3ead8'], ['#c8862a', '#5a2a1a'], ['#e9e2d2', '#7a2a2a']];
const awnTexCache = [];
function awningTex(i) {
  if (awnTexCache[i]) return awnTexCache[i];
  const [a, b] = AWN[i % AWN.length];
  const c = mkCanvas(64, 16), g = c.getContext('2d');
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? a : b; g.fillRect(k * 8, 0, 8, 16); }
  const t = toTex(c); t.wrapS = THREE.RepeatWrapping;
  awnTexCache[i] = t; return t;
}
function addAwning(group, cx, cz, yaw, w, nx, nz, idx, shade) {
  // Schräge Markise: oben an der Wand (y = 2.38, unter dem Schild), außen 0,92 m vor der Wand, 0,34 m tiefer.
  const hx = w / 2, depth = 0.92, y0 = 2.38, y1 = 2.04;
  // lokale X-Achse der Fassade = (-nz, nx) … gemäß Mesh-Drehung yaw = atan2(nx,nz)
  const lx = -nz, lz = nx;
  const P = (s, d, y) => [cx + lx * s * hx + nx * d, y, cz + lz * s * hx + nz * d];
  const a = P(-1, 0.05, y0), b = P(1, 0.05, y0), c = P(1, depth, y1), d = P(-1, depth, y1);
  const geo = new THREE.BufferGeometry();
  const u0 = 0, u1 = w / 0.42, v0 = 0, v1 = 1;
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  geo.computeVertexNormals();
  const tex = awningTex(idx).clone(); tex.needsUpdate = true; tex.repeat.set(u1, 1); tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, color: shade });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = true; group.add(m);
}

// ── Straßenschild ─────────────────────────────────────────────────────────
function streetSignTex(text) {
  const W = 512, H = 104, c = mkCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#1d4e9e'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitFont(g, text, W - 60, 64, '700');
  g.fillText(text, W / 2, H / 2 + 4);
  return toTex(c);
}

// ── NORMA-Werbeturm ───────────────────────────────────────────────────────
function pylonTex() {
  const W = 384, H = 480, c = mkCanvas(W, H), g = c.getContext('2d');
  normaBands(g, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  fitFont(g, 'NORMA', W - 36, 112, '900'); g.fillText('NORMA', W / 2, H * 0.185);
  g.fillStyle = '#FFCC00'; fitFont(g, 'Obere Marktstraße 8', W - 70, 34, '700'); g.fillText('Obere Marktstraße 8', W / 2, H * 0.315);
  g.fillStyle = '#ffffff'; g.font = `700 28px ${FONT}`; g.fillText('Mo–Sa  8–20 Uhr', W / 2, H * 0.395);
  // weißes Angebotsfeld mit rotem ANGEBOTE und gelbem Band
  g.fillStyle = '#ffffff'; rr(g, 34, H * 0.47, W - 68, H * 0.34, 14); g.fill();
  g.fillStyle = '#D60F19'; fitFont(g, 'ANGEBOTE', W - 100, 64, '900'); g.fillText('ANGEBOTE', W / 2, H * 0.585);
  g.fillStyle = '#FFCC00'; rr(g, 64, H * 0.66, W - 128, 44, 22); g.fill();
  g.fillStyle = '#5a1010'; fitFont(g, 'JEDE WOCHE NEU', W - 150, 26, '900'); g.fillText('JEDE WOCHE NEU', W / 2, H * 0.66 + 22);
  g.fillStyle = '#FF6600'; g.fillRect(60, H * 0.855, W - 120, 6);
  return toTex(c);
}

// ── Hauptfunktion ─────────────────────────────────────────────────────────
export function createCorridor(scene, opts = {}) {
  const group = new THREE.Group(); group.name = 'korridor-schuetzenstrasse-kochloeffel';
  const stats = { shops: 0, skipped: 0, awnings: 0, signs: 0, pylons: 0, planes: 0, kinds: {}, bad: [] };
  const glassMats = new Map();
  const fasciaMats = new Map();
  const bandMats = new Map();
  const geoCache = new Map();
  const planeGeo = (w, h) => { const k = w.toFixed(2) + 'x' + h.toFixed(2); if (!geoCache.has(k)) geoCache.set(k, new THREE.PlaneGeometry(w, h)); return geoCache.get(k); };
  const glassMat = (kind) => {
    const k = KIND[kind] ? KIND[kind].glass : 'markt';
    if (!glassMats.has(k)) { const mat = new THREE.MeshBasicMaterial({ map: toTex(interior(k, hashStr(k) & 0xffff)), toneMapped: false }); mat.userData.kind = k; glassMats.set(k, mat); }
    return glassMats.get(k);
  };

  for (const shop of CORRIDOR.shops) {
    const len = Math.hypot(shop.b[0] - shop.a[0], shop.b[1] - shop.a[1]);
    const ux = (shop.b[0] - shop.a[0]) / len, uz = (shop.b[1] - shop.a[1]) / len;
    const t0 = Math.max(0, shop.t0), t1 = Math.min(len, shop.t1), w = t1 - t0;
    const spec = specFor(shop);
    const hero = shop.fx === 1;
    if (!(w > 1.8) || ![shop.nx, shop.nz, t0, t1, len].every(Number.isFinite)) { stats.skipped++; stats.bad.push(shop.n + ': Maße'); continue; }
    const mx = shop.a[0] + ux * (t0 + t1) / 2, mz = shop.a[1] + uz * (t0 + t1) / 2;
    const off = 0.07;
    const cx = mx + shop.nx * off, cz = mz + shop.nz * off;
    const yaw = Math.atan2(shop.nx, shop.nz);
    // Schaufenster
    const gh = hero ? 2.19 : 2.17, gy = 0.17 + gh / 2;
    const glass = new THREE.Mesh(planeGeo(w, gh), glassMat(shop.kind));
    glass.position.set(cx, gy, cz); glass.rotation.y = yaw; glass.name = 'laden:' + shop.n; group.add(glass);
    // Schild
    let fm;
    if (shop.fx === 2) {
      const key = 'band:' + shop.n;
      if (!bandMats.has(key)) bandMats.set(key, new THREE.MeshBasicMaterial({ map: fasciaTex(w, shop.n, spec), toneMapped: false }));
      fm = bandMats.get(key);
    } else {
      const key = shop.n + '|' + w.toFixed(1) + '|' + spec.bg;
      if (!fasciaMats.has(key)) fasciaMats.set(key, new THREE.MeshBasicMaterial({ map: fasciaTex(w, shop.n, spec), toneMapped: false }));
      fm = fasciaMats.get(key);
    }
    const fy = FASCIA_Y0 + FASCIA_H / 2;
    const fascia = new THREE.Mesh(planeGeo(w, FASCIA_H), fm);
    fascia.position.set(cx, fy, cz); fascia.rotation.y = yaw; fascia.name = 'schild:' + shop.n; group.add(fascia);
    stats.planes += 2;
    // Markise bei Bäckerei, Café, Gastro, Hotel
    if (spec.awn && !hero && w >= 3.2 && w <= 7.0) {
      addAwning(group, cx, cz, yaw, w - 0.2, shop.nx, shop.nz, spec.awn - 1, 0xffffff);
      stats.awnings++;
    }
    stats.shops++; stats.kinds[spec.glass] = (stats.kinds[spec.glass] || 0) + 1;
  }

  // Straßenschilder
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x4a4f56, roughness: 0.6, metalness: 0.4 });
  const poleGeo = new THREE.CylinderGeometry(0.035, 0.045, 2.95, 8);
  const backMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 0.4 });
  for (const s of CORRIDOR.signs) {
    if (![s.x, s.z, s.yaw].every(Number.isFinite)) continue;
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z);
    const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.y = 1.475; g.add(pole);
    s.names.forEach((nm, i) => {
      const len = Math.max(1.15, Math.round((0.092 * nm.length + 0.42) * 20) / 20), h = 0.26;
      const y = 2.66 - i * 0.31;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshBasicMaterial({ map: streetSignTex(nm), toneMapped: false }));
      // Schild quer zur Blickachse: Es hängt an der Stange und zeigt in Richtung Straße (yaw), leicht versetzt
      const sx = (i % 2 ? 0.10 : -0.05);
      face.position.set(sx, y, 0.05); g.add(face);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(len, h), backMat); back.position.set(sx, y, 0.035); back.rotation.y = Math.PI; g.add(back);
      stats.planes += 2;
    });
    g.rotation.y = s.yaw; g.name = 'strassenschild:' + s.names[0];
    group.add(g); stats.signs++;
  }

  // NORMA-Werbeturm
  if (CORRIDOR.pylon && [CORRIDOR.pylon.x, CORRIDOR.pylon.z, CORRIDOR.pylon.yaw].every(Number.isFinite)) {
    const p = CORRIDOR.pylon, g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw;
    const panelMat = new THREE.MeshBasicMaterial({ map: pylonTex(), toneMapped: false });
    const pw = 1.55, ph = 1.95, py = 2.55;
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), panelMat); f1.position.set(0, py, 0.10); g.add(f1);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), panelMat); f2.position.set(0, py, -0.10); f2.rotation.y = Math.PI; g.add(f2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e6, roughness: 0.5, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.18), bodyMat); body.position.y = py; g.add(body);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 0.18), poleMat); post.position.y = 0.85; g.add(post);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.55), new THREE.MeshStandardMaterial({ color: 0x8d9196, roughness: 0.8 })); base.position.y = 0.09; g.add(base);
    g.name = 'norma-turm'; group.add(g); stats.pylons++; stats.planes += 2;
  }

  scene.add(group);
  stats.group = group;
  return stats;
}
