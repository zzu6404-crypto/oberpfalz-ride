// Oberpfalz Ride – Fassaden der echten Häuser (LoD2).
// Eine Kachel zeigt 4 Fensterachsen × 4 Geschosse. Der Putz ist fast weiß,
// damit die Fassadenfarbe je Haus (Vertex-Farbe) durchscheint.
import * as THREE from 'three';
import { mulberry32 } from './world-util.js';
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat, srgb, aniso) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
function facadeTex(kind) {
  const S = 512;
  const [c, g] = canvas(S, S);
  const [e, ge] = canvas(S, S);
  g.fillStyle = '#f1efe9'; g.fillRect(0, 0, S, S);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const rng = mulberry32(kind === 'h' ? 5101 : kind === 'm' ? 5202 : 5303);
  for (let i = 0; i < 9000; i++) {
    const v = 205 + Math.floor(rng() * 40);
    g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.25)`;
    g.fillRect(rng() * S, rng() * S, 2, 2);
  }
  for (let i = 0; i < 42; i++) {
    g.fillStyle = `rgba(120,110,95,${0.02 + rng() * 0.03})`;
    g.fillRect(rng() * S, 0, 2 + rng() * 7, S);
  }
  const cell = S / 4;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const ox = col * cell, oy = r * cell;
      // Stockwerksfuge
      g.fillStyle = 'rgba(90,84,74,0.20)';
      g.fillRect(ox, oy + cell - 3, cell, 3);
      let ww, wh, wx, wy, frame;
      if (kind === 'h') { ww = cell * 0.32; wh = cell * 0.50; wx = ox + (cell - ww) / 2; wy = oy + cell * 0.22; frame = 5; }
      else if (kind === 'm') { ww = cell * 0.60; wh = cell * 0.62; wx = ox + (cell - ww) / 2; wy = oy + cell * 0.16; frame = 4; }
      else { ww = cell * 0.84; wh = cell * 0.44; wx = ox + (cell - ww) / 2; wy = oy + cell * 0.28; frame = 4; }
      g.fillStyle = kind === 'm' ? '#d9dadc' : '#f7f4ee';
      g.fillRect(wx - frame, wy - frame, ww + frame * 2, wh + frame * 2);
      const gr = g.createLinearGradient(wx, wy, wx + ww * 0.5, wy + wh);
      gr.addColorStop(0, kind === 'c' ? '#54687c' : '#4b5c72');
      gr.addColorStop(0.5, '#2c3a4c');
      gr.addColorStop(1, '#1e2836');
      g.fillStyle = gr;
      g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(190,210,230,0.20)';
      g.beginPath(); g.moveTo(wx + 4, wy + wh); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx + ww * 0.8, wy); g.lineTo(wx + 4, wy + wh); g.fill();
      let bars = [];
      if (kind === 'h') bars = [[wx + ww / 2 - 2, wy, 4, wh, '#f4f1ea'], [wx, wy + wh * 0.42 - 2, ww, 4, '#f4f1ea']];
      else if (kind === 'm') bars = [[wx + ww / 2 - 2, wy, 4, wh, '#d5d7da'], [wx, wy + wh * 0.3 - 2, ww, 3, '#d5d7da']];
      else {
        const n = Math.max(2, Math.round(ww / (cell * 0.21)));
        for (let i = 1; i < n; i++) bars.push([wx + (ww * i) / n - 2, wy, 4, wh, '#1b222b']);
      }
      g.fillStyle = '#d6d0c4'; g.fillRect(wx - frame - 4, wy + wh + frame, ww + frame * 2 + 8, 6);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(wx - frame - 4, wy + wh + frame + 6, ww + frame * 2 + 8, 3);
      for (const [bx, by, bw, bh, bc] of bars) { g.fillStyle = bc; g.fillRect(bx, by, bw, bh); }
      if (rng() < (kind === 'c' ? 0.42 : 0.32)) {
        ge.globalAlpha = 0.55 + rng() * 0.4;
        ge.fillStyle = ['#ffd9a2', '#ffe6bd', '#ffcf8a', '#fff0d0'][Math.floor(rng() * 4)];
        ge.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        ge.globalAlpha = 0.6; ge.fillStyle = '#000';
        for (const [bx, by, bw, bh] of bars) ge.fillRect(bx, by, bw, bh);
        ge.globalAlpha = 1;
      }
    }
  }
  return { map: tex(c, true, true, 8), emissive: tex(e, true, true, 4) };
}
// h = Altstadt/Wohnhaus, m = modernes Wohnen/Büro, c = Laden/Gewerbehalle
export function facadeTextures() { return { h: facadeTex('h'), m: facadeTex('m'), c: facadeTex('c') }; }

