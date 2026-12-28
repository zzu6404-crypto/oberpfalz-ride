// Oberpfalz Ride – Fassaden-Layout je Haus (echte LoD2-Wandflächen).
// Die amtlichen LoD2-Daten liefern jede Wand als eigene Fläche – oft in viele Stücke zerlegt
// (Erker, Vorbauten, Giebel, Staffelgeschosse). Hier werden koplanare Stücke zu einer
// logischen Wand zusammengefasst und daraus ein sauberes Raster berechnet:
//   Grundrisslänge + Traufhöhe (LoD2) + Geschosse (OSM building:levels oder aus der Höhe)
//   → gleiche Fensterachsen über alle Geschosse, Tür im Erdgeschoss, Giebel ohne Fensterreihen.
// Reine Mathematik (keine Three.js-Abhängigkeit) – wird von Fassadentextur, UVs und 3D-Details genutzt.

export function hash2(seed, a, b) {
  let h = (seed ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return h >>> 0;
}
export const f01 = (seed, a, b) => hash2(seed, a, b) / 4294967296;

// Stilwerte: bayT = Abstand der Fensterachsen (m), wFac = Fensterbreite/Bay, hFac = Fensterhöhe/Geschoss,
// head = Abstand Fensteroberkante zur Decke, guess = Geschosshöhe für die Schätzung.
export const STYLE = {
  h: { bayT: 2.45, wFac: 0.46, wMax: 1.28, hFac: 0.54, hMax: 1.55, head: 0.20, guess: 2.95, lit: 0.34 },
  m: { bayT: 2.85, wFac: 0.50, wMax: 1.50, hFac: 0.50, hMax: 1.50, head: 0.22, guess: 2.9, lit: 0.28 }, // Wohnhäuser (Reihen-/Doppelhaus, 1950er–70er): normale Zimmerfenster, keine Riesenscheiben
  c: { bayT: 3.60, wFac: 0.70, wMax: 2.90, hFac: 0.34, hMax: 1.40, head: 0.28, guess: 3.25, lit: 0.22 },
  k: { bayT: 3.10, wFac: 0.30, wMax: 1.10, hFac: 0.72, hMax: 3.40, head: 0.14, guess: 4.40, lit: 0.50 },
  s: { bayT: 3.20, wFac: 0.38, wMax: 1.10, hFac: 0.42, hMax: 1.10, head: 0.26, guess: 2.70, lit: 0.06 },
};

function newell(pts) {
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
function polyArea3(pts) {
  const [x0, y0, z0] = pts[0];
  let ax = 0, ay = 0, az = 0;
  for (let i = 1; i + 1 < pts.length; i++) {
    const ux = pts[i][0] - x0, uy = pts[i][1] - y0, uz = pts[i][2] - z0;
    const vx = pts[i + 1][0] - x0, vy = pts[i + 1][1] - y0, vz = pts[i + 1][2] - z0;
    ax += uy * vz - uz * vy; ay += uz * vx - ux * vz; az += ux * vy - uy * vx;
  }
  return 0.5 * Math.hypot(ax, ay, az);
}

const REF = 512;       // Bezugsgröße des Fassadenatlas in Pixeln
const PAD = 2;
const MAX_DETAIL_WALLS = 26;

export function buildLayout(b, look) {
  const st = look.st;
  const P = STYLE[st] || STYLE.h;
  const seed = b.seed;

  // ── 1. Wandflächen auswerten ─────────────────────────────────────────
  const defs = [];
  for (let i = 0; i < b.walls.length; i++) {
    const pts = b.walls[i];
    if (!pts || pts.length < 3) continue;
    const n = newell(pts);
    let cx = 0, cy = 0, cz = 0;
    for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
    cx /= pts.length; cy /= pts.length; cz /= pts.length;
    let nx = n[0], ny = n[1], nz = n[2];
    if (nx * (cx - b.cx) + nz * (cz - b.cz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const hl = Math.hypot(nx, nz);
    if (hl < 0.08 || Math.abs(ny) > 0.85) { defs.push({ i, pts, plain: true, di: defs.length, area: 0 }); continue; }
    const hnx = nx / hl, hnz = nz / hl;
    let minY = 1e9, maxY = -1e9;
    for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    defs.push({
      i, pts, plain: false, di: defs.length, area: polyArea3(pts), hnx, hnz,
      c: cx * hnx + cz * hnz, minY, maxY, nx, ny, nz, cx, cy, cz,
    });
  }

  // ── 2. Koplanare Wandstücke zu einer Wand gruppieren ─────────────────
  const parent = defs.map((_, k) => k);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a, c) => { a = find(a); c = find(c); if (a !== c) parent[c] = a; };
  const solid = defs.filter((d) => !d.plain);
  for (let a = 0; a < solid.length; a++) {
    const A = solid[a];
    for (let k = a + 1; k < solid.length; k++) {
      const B = solid[k];
      if (A.hnx * B.hnx + A.hnz * B.hnz < 0.985) continue;
      if (Math.abs(A.c - B.c) > 0.3) continue;
      const dx = A.hnz, dz = -A.hnx;
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const p of A.pts) { const t = p[0] * dx + p[2] * dz; if (t < a0) a0 = t; if (t > a1) a1 = t; }
      for (const p of B.pts) { const t = p[0] * dx + p[2] * dz; if (t < b0) b0 = t; if (t > b1) b1 = t; }
      if (Math.max(a0 - b1, b0 - a1) > 1.0) continue;
      union(A.di, B.di);
    }
  }
  const gmap = new Map();
  for (const d of solid) {
    const root = find(d.di);
    let g = gmap.get(root);
    if (!g) { g = { defs: [] }; gmap.set(root, g); }
    g.defs.push(d);
  }

  // ── 3. Wände (Wandgruppen) anlegen: Ebene, Länge, Traufe, Giebel ─────
  const walls = [];
  let wi = 0;
  for (const g of gmap.values()) {
    g.defs.sort((a, c) => c.area - a.area);
    const base = g.defs[0];
    const nx = base.hnx, nz = base.hnz, dx = nz, dz = -nx;
    const O = base.pts[0];
    let tMin = 1e9, tMax = -1e9, yMin = 1e9, yMax = -1e9;
    for (const d of g.defs) {
      d.ts = d.pts.map((p) => (p[0] - O[0]) * dx + (p[2] - O[2]) * dz);
      for (const t of d.ts) { if (t < tMin) tMin = t; if (t > tMax) tMax = t; }
      for (const p of d.pts) { if (p[1] < yMin) yMin = p[1]; if (p[1] > yMax) yMax = p[1]; }
    }
    const W = Math.max(0.1, tMax - tMin);
    const px = O[0] + dx * tMin, pz = O[2] + dz * tMin;
    for (const d of g.defs) d.sv = d.ts.map((t) => t - tMin);
    const edges = [];
    for (const d of g.defs) {
      for (let k = 0; k < d.pts.length; k++) {
        const k2 = (k + 1) % d.pts.length;
        edges.push([d.sv[k], d.pts[k][1], d.sv[k2], d.pts[k2][1]]);
      }
    }
    const spanAt = (s) => {
      let lo = 1e9, hi = -1e9;
      for (const [sa, ya, sc, yc] of edges) {
        if (Math.abs(sc - sa) < 1e-4) {
          if (Math.abs(s - sa) < 0.08) { if (ya < lo) lo = ya; if (ya > hi) hi = ya; if (yc < lo) lo = yc; if (yc > hi) hi = yc; }
          continue;
        }
        const mn = sa < sc ? sa : sc, mx = sa < sc ? sc : sa;
        if (s < mn - 1e-4 || s > mx + 1e-4) continue;
        let tt = (s - sa) / (sc - sa); tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const y = ya + (yc - ya) * tt;
        if (y < lo) lo = y; if (y > hi) hi = y;
      }
      return hi > lo - 1e-6 ? [lo, hi] : null;
    };
    const NS = 32;
    const tops = [];
    for (let q = 0; q <= NS; q++) {
      const s = (q / NS) * W;
      const sp = spanAt(Math.min(W - 0.02, Math.max(0.02, s)));
      tops.push(sp ? sp[1] : 0);
    }
    const topAt = (s) => {
      const f = Math.min(NS - 1e-6, Math.max(0, (s / W) * NS));
      const i0 = Math.floor(f), t = f - i0;
      return tops[i0] * (1 - t) + tops[i0 + 1] * t;
    };
    const yBase = yMin < 0.45 ? 0 : Math.round(yMin * 10) / 10;
    let top = Math.max(topAt(W / 2), yMax);
    const topsPos = tops.filter((v) => v > 0.5);
    let eave = topsPos.length ? Math.min(...topsPos) : top;
    if (!isFinite(eave)) eave = top;
    if (top - eave < 0.75) { eave = top; }
    if (eave < yBase + 0.5) eave = yBase + 0.5;
    const wg = {
      idx: wi++, defs: g.defs, dx, dz, nx, nz, px, pz, W, base: yBase, eave, top: Math.max(top, eave),
      H: Math.max(0.6, Math.max(top, eave) - yBase), rise: Math.max(0, top - eave),
      ground: yBase < 0.45, isGable: top - eave > 0.75, topAt,
      ax: 0, ay: 0, aw: 0, ah: 0, grid: null, wins: [], doors: [], balcony: null, cornice: false, shop: false, gableWins: 0,
    };
    wg.area = wg.W * wg.H;
    walls.push(wg);
  }
  walls.sort((a, c) => a.idx - c.idx);
  walls.forEach((w, k) => { w.idx = k; });

  // ── 4. Geschosshöhe und Geschosszahl fürs ganze Haus ─────────────────
  let eaveMain = 0;
  for (const w of walls) if (w.base <= 0.45 && w.W >= 1.4 && w.top >= 2.4 && w.eave > eaveMain) eaveMain = w.eave;
  if (eaveMain <= 0) eaveMain = Math.max(2.6, b.wallTop || 3);
  const osmLevels = b.osm && b.osm.levels ? b.osm.levels : 0;
  let floors = osmLevels ? Math.max(1, Math.min(12, Math.round(osmLevels))) : Math.max(1, Math.round(eaveMain / P.guess));
  floors = Math.max(1, Math.min(12, floors));
  let storey = eaveMain / floors;
  if (storey < 2.35) { storey = 2.35; floors = Math.max(1, Math.min(12, Math.round(eaveMain / storey))); storey = eaveMain / floors; }
  if (storey > 5.4) { storey = 5.4; floors = Math.max(1, Math.min(12, Math.round(eaveMain / storey))); storey = eaveMain / floors; }

  // ── 5. Ladenwand (POI) suchen ────────────────────────────────────────
  let shopWg = null, shopS = 0, shopBay = 0;
  if (look.shop && b.shopInfo) {
    let bd = 9.5;
    for (const w of walls) {
      if (w.base > 0.45 || w.W < 1.9 || w.eave - w.base < 2.3) continue;
      const rx = b.shopInfo.x - w.px, rz = b.shopInfo.z - w.pz;
      const o = rx * w.nx + rz * w.nz, s = rx * w.dx + rz * w.dz;
      if (o < -2.5 || o > 14) continue;
      const overs = s < 0 ? -s : s > w.W ? s - w.W : 0;
      const d = Math.hypot(overs, Math.max(0, o)) + (o < 0 ? 2 : 0);
      if (d < bd) { bd = d; shopWg = w; shopS = Math.max(0.5, Math.min(w.W - 0.5, s)); }
    }
    if (!shopWg) { look.shop = false; look.shopName = null; }
  }

  // ── 6. Raster je Wand (Achsen, Geschosse, Fenster) ───────────────────
  const bayVar = 0.94 + (hash2(seed, 3, 41) % 13) * 0.01;
  for (const w of walls) {
    if (w.W < 0.85) continue;
    const usableH = w.eave - w.base;
    if (usableH < 1.55) continue;
    let nF = Math.max(1, Math.round(usableH / storey));
    if (usableH / nF < 1.7) nF = Math.max(1, nF - 1);
    let fH = usableH / nF;
    if (fH < 1.55) { if (usableH < 2.5) continue; nF = 1; fH = usableH; }
    const margin = w.W < 1.9 ? Math.max(0.1, w.W * 0.14) : Math.min(1.05, Math.max(0.5, w.W * 0.055));
    const usable = w.W - 2 * margin;
    if (usable < 0.45) continue;
    let nB = Math.max(1, Math.round(usable / (P.bayT * bayVar)));
    nB = Math.min(nB, 14);
    const bayW = usable / nB;
    let winW = Math.min(bayW * P.wFac, P.wMax);
    if (winW > bayW - 0.22) winW = Math.max(0.3, bayW - 0.22);
    if (winW < 0.32) continue;
    w.grid = {
      margin, usable, nB, bayW, winW, nF, fH, ground: w.ground,
      sCol: (k) => margin + (k + 0.5) * bayW,
    };
  }

  // ── 7. Echte Hauseingänge (OSM) den Wänden zuordnen ──────────────────
  const ent = (b.osm && b.osm.ent) || [];
  const doorCols = new Map();  // wg -> Map(col -> kind)
  const addDoorCol = (w, col, kind) => {
    if (!w.grid) return false;
    const m = doorCols.get(w) || new Map();
    if (m.size >= 3) return false;
    if (!m.has(col)) m.set(col, kind);
    doorCols.set(w, m);
    return true;
  };
  const doorKind = look.doorKind || (st === 'k' ? 'archdoor' : st === 'm' ? 'glassdoor' : st === 's' ? 'wooddoor' : 'wooddoor');
  const grounds = walls.filter((w) => w.grid && w.grid.ground);
  const mainWg = shopWg || grounds.slice().sort((a, c) => (c.W - a.W) || (a.idx - c.idx))[0] || null;

  // OSM-Eingänge: je Wand die Spalte in der Nähe des Eingangs
  for (const e of ent) {
    let best = null, bs = 1e9, bestS = 0;
    for (const w of grounds) {
      if (w.W < 1.1) continue;
      const rx = e[0] - w.px, rz = e[1] - w.pz;
      const o = rx * w.nx + rz * w.nz, s = rx * w.dx + rz * w.dz;
      if (o < -1.2 || o > 2.2 || s < 0.2 || s > w.W - 0.2) continue;
      const sc = Math.abs(o) - (e[2] ? 0.4 : 0);
      if (sc < bs) { bs = sc; best = w; bestS = s; }
    }
    if (best) {
      const G = best.grid;
      const col = Math.max(0, Math.min(G.nB - 1, Math.floor((bestS - G.margin) / G.bayW)));
      addDoorCol(best, col, e[2] ? 'shopdoor' : doorKind);
    }
  }
  // Haupteingang: wenn kein Eingang bekannt, auf die Ladenwand bzw. größte Erdgeschosswand
  if (mainWg && mainWg.grid) {
    const m = doorCols.get(mainWg);
    if (!m || m.size === 0) {
      const G = mainWg.grid;
      let col;
      if (mainWg === shopWg) col = Math.max(0, Math.min(G.nB - 1, Math.floor((shopS - G.margin) / G.bayW)));
      else if (G.nB <= 1) col = 0;
      else if (G.nB === 2) col = hash2(seed, mainWg.idx + 1, 777) % 2;
      else col = 1 + (hash2(seed, mainWg.idx + 1, 777) % (G.nB - 2));
      addDoorCol(mainWg, col, mainWg === shopWg ? 'shopdoor' : doorKind);
    }
  }
  // Jede Erdgeschosswand bekommt eine Haustür (nicht nur die größte Wand). Sonst stehen viele Häuser
  // mit der Tür zur Hofseite da und die Straßenseite hat nur Fenster. Breite Wohnblöcke (m) bekommen 2 Eingänge.
  if (st !== 's') {
    for (const w of grounds) {
      if (w === shopWg) continue;
      const G = w.grid;
      if (G.nB < 2 || w.W < 4.2) continue;
      const m = doorCols.get(w);
      if (m && m.size > 0) continue;
      const c1 = hash2(seed, w.idx * 7 + 3, 913) % G.nB;
      addDoorCol(w, c1, doorKind);
      if (st === 'm' && w.W >= 11 && G.nB >= 4) {
        // zweiter Eingang: Spalte mit größtem Abstand zur ersten
        let c2 = 0, bd = -1;
        for (let k = 0; k < G.nB; k++) { const d = Math.abs(k - c1); if (d > bd) { bd = d; c2 = k; } }
        if (c2 !== c1) addDoorCol(w, c2, doorKind);
      }
    }
  }

  // ── 8. Fenster und Türen je Wand ─────────────────────────────────────
  const fitTop = (w, s, halfW, y1) => (w.topAt(s - halfW) >= y1 + 0.2 && w.topAt(s + halfW) >= y1 + 0.2);
  for (const w of walls) {
    const G = w.grid;
    if (!G) continue;
    const dcols = doorCols.get(w) || new Map();
    const isShop = w === shopWg;
    const litRate = P.lit * (0.85 + (hash2(seed, w.idx + 5, 9) % 31) * 0.01);
    const addWin = (win) => { win.id = 'w' + w.wins.length; w.wins.push(win); };

    // Erdgeschoss (nur echte Erdgeschosswände)
    if (G.ground) {
      const yb = w.base, yt = w.base + G.fH;
      // Ladenfront: Schaufenster + Faschenband
      if (isShop) {
        w.shop = true;
        const fasciaH = Math.min(G.fH * 0.24, 0.95);
        w.fasciaY = yt - fasciaH;
        w.displayTop = yt - fasciaH - 0.12;
        w.displayBot = yb + 0.48;
        const dW = Math.min(G.bayW * 0.80, 3.4, w.W - 2 * G.margin);
        const dH = w.displayTop - w.displayBot;
        for (let k = 0; k < G.nB; k++) {
          const sC = G.sCol(k);
          if (dcols.has(k)) {
            const dc = dcols.get(k);
            const dw = Math.min(G.bayW * 0.44, 1.32, G.bayW - 0.16);
            const dh = Math.min(G.fH * 0.74, 2.5);
            w.doors.push({
              s: sC, y0: yb, y1: yb + dh, w: dw, col: k, kind: dc, lit: true,
              seed: hash2(seed, w.idx * 31 + k, 51),
            });
            continue;
          }
          if (dH < 1.0 || dW < 0.6) continue;
          const hsh = hash2(seed, w.idx * 31 + k, 52);
          const rolled = (look.roller && (hsh % 100) < 38) || (st === 's' && (hsh % 100) < 70);
          if (rolled) {
            addWin({
              s: sC, y0: yb + 0.12, y1: w.displayTop, w: Math.min(G.bayW * 0.70, 3.2), kind: 'roller', col: k, floor: 0,
              lit: false, seed: hsh, shop: true,
            });
          } else {
            addWin({
              s: sC, y0: w.displayBot, y1: w.displayTop, w: dW, kind: 'shop', col: k, floor: 0,
              lit: true, soft: true, mull: 2, seed: hsh, awning: !!look.awning, shop: true,
            });
          }
        }
      } else {
        for (let k = 0; k < G.nB; k++) {
          const sC = G.sCol(k);
          const hsh = hash2(seed, w.idx * 31 + k, 61);
          if (dcols.has(k)) {
            const kind = dcols.get(k);
            const dw = Math.min(G.bayW * (st === 'k' ? 0.5 : 0.44), st === 'k' ? 1.7 : 1.25, G.bayW - 0.16);
            const dh = Math.min(G.fH * (st === 'k' ? 0.7 : 0.76), st === 'k' ? 2.9 : 2.35);
            w.doors.push({ s: sC, y0: yb, y1: yb + dh, w: dw, col: k, kind, lit: (hsh % 100) < 40, seed: hsh });
            continue;
          }
          if (!w.ground || w.base > 0.45) continue;
          if (st === 's') { if ((hsh % 100) < 28) addGroundWin(w, G, P, st, k, sC, hsh, litRate, addWin, yb, yt, false); continue; }
          if (st === 'k') {
            const wh = Math.min(G.fH * 0.68, P.hMax), ww = Math.min(G.bayW * 0.40, P.wMax);
            const top = yt - G.fH * 0.16, bot = Math.max(yb + 0.35, top - wh);
            if (fitTop(w, sC, ww / 2 + 0.12, top)) addWin({ s: sC, y0: bot, y1: top, w: ww, kind: 'arch', col: k, floor: 0, lit: (hsh % 1000) < litRate * 1000, seed: hsh });
            else addGroundWin(w, G, P, st, k, sC, hsh, litRate, addWin, yb, yt, false);
            continue;
          }
          addGroundWin(w, G, P, st, k, sC, hsh, litRate, addWin, yb, yt, st === 'h' && !!look.shutters);
        }
      }
    }

    // Obergeschosse (auch reine Oberwandflächen ohne Erdgeschoss)
    const first = G.ground ? 1 : 0;
    for (let f = first; f < G.nF; f++) {
      const yb = w.base + f * G.fH, yt = yb + G.fH;
      let head = G.fH * P.head;
      let winH = Math.min(G.fH * P.hFac, P.hMax);
      if (winH > G.fH - head - 0.45) winH = Math.max(0.7, G.fH - head - 0.5);
      if (winH < 0.65) continue;
      const top = yt - head, bot = top - winH;
      for (let k = 0; k < G.nB; k++) {
        const sC = G.sCol(k);
        const hsh = hash2(seed, w.idx * 131 + f * 17 + k, 71);
        if (st === 's' && (hsh % 100) >= 36) continue;
        if (!fitTop(w, sC, G.winW / 2 + 0.08, top)) continue;
        if (w.base + 0.3 > bot) continue;
        const win = {
          s: sC, y0: bot, y1: top, w: G.winW, col: k, floor: f,
          kind: st === 'k' ? 'arch' : 'win', lit: (hsh % 1000) < litRate * 1000,
          seed: hsh, grid: true,
        };
        if (st === 'h') {
          win.shutters = !!look.shutters;
          win.flowers = !!(look.flowers && f <= 2 && (hash2(seed, f * 29 + k, 73) % 3) === 0);
        } else if (st === 'm') {
          win.juliet = !!(look.juliet && f === 1);
        }
        addWin(win);
      }
    }

    // Giebel / Dachzone: keine Fensterreihen, nur einzeln gesetzte, mittige Giebelfenster
    if (w.rise > 0.85) {
      const eave = w.eave, rise = w.rise;
      if (st === 'k') {
        const size = Math.min(1.8, rise * 0.46, w.W * 0.3);
        const sC = w.W / 2, yC = eave + rise * 0.44;
        if (size >= 0.7 && fitTop(w, sC, size / 2 + 0.1, yC + size / 2)) {
          addWin({ s: sC, y0: yC - size / 2, y1: yC + size / 2, w: size, kind: 'rose', col: -1, floor: 90, lit: true, seed: hash2(seed, w.idx, 81), gable: true });
          w.gableWins++;
        } else {
          const ww = Math.min(w.W * 0.14, 0.9), wh = Math.min(rise * 0.28, 1.5);
          const top = Math.min(eave + rise * 0.42, w.topAt(w.W / 2) - 0.35), bot = Math.max(eave + 0.45, top - wh);
          if (ww >= 0.5 && wh >= 0.8 && fitTop(w, sC, ww / 2 + 0.1, top) && w.topAt(sC) > eave + 0.6) {
            addWin({ s: sC, y0: bot, y1: top, w: ww, kind: 'arch', col: -1, floor: 90, lit: (hash2(seed, w.idx, 82) % 100) < 45, seed: hash2(seed, w.idx, 82), gable: true });
            w.gableWins++;
          }
        }
      } else if (w.W >= 1.1) {
        let nG = 1;
        if (w.W >= 6 && rise >= 1.8) nG = 2;
        if (w.W >= 10 && rise >= 2.7 && st !== 's') nG = 3;
        const spacing = Math.min(2.6, w.W * 0.24);
        const ww = st === 'h' ? 0.95 : st === 'm' ? 1.15 : st === 'c' ? 1.35 : 0.8;
        const wh = st === 'h' ? 1.15 : st === 'm' ? 1.25 : st === 'c' ? 1.05 : 0.8;
        for (let g = 0; g < nG; g++) {
          const sC = w.W / 2 + (g - (nG - 1) / 2) * spacing;
          if (sC - ww / 2 < 0.35 || sC + ww / 2 > w.W - 0.35) continue;
          let y0 = eave + Math.max(0.65, rise * 0.22);
          let y1 = y0 + wh;
          if (!fitTop(w, sC, ww / 2 + 0.08, y1)) { y0 = eave + 0.5; y1 = y0 + wh; }
          if (!fitTop(w, sC, ww / 2 + 0.08, y1)) {
            const ww2 = Math.min(ww, 0.75), wh2 = Math.min(wh, 0.75);
            if (!fitTop(w, sC, ww2 / 2 + 0.08, y0 + wh2)) continue;
            addWin({ s: sC, y0, y1: y0 + wh2, w: ww2, kind: 'win', col: g, floor: 90, lit: (hash2(seed, w.idx * 13 + g, 83) % 100) < litRate * 900, seed: hash2(seed, w.idx * 13 + g, 83), gable: true, grid: true });
            w.gableWins++;
            continue;
          }
          addWin({ s: sC, y0, y1, w: ww, kind: 'win', col: g, floor: 90, lit: (hash2(seed, w.idx * 13 + g, 83) % 100) < litRate * 900, seed: hash2(seed, w.idx * 13 + g, 83), gable: true, grid: true, mull: true });
          w.gableWins++;
        }
      }
    }
  }

  // ── 9. Balkon: an einem echten Fenster (nicht aufs Geratewohl an die Traufe) ──
  if (look.balcony) {
    const cands = [];
    for (const w of walls) {
      const G = w.grid;
      if (!G || G.nF < 2 || G.nB < 2) continue;
      const f = G.nF >= 3 && (hash2(seed, w.idx, 91) % 2) ? 2 : 1;
      if (f >= G.nF || (G.ground && f === 0)) continue;
      for (const win of w.wins) {
        if (win.floor !== f || win.col < 0 || win.col >= G.nB || win.kind !== 'win') continue;
        if (win.col === 0 || win.col === G.nB - 1) continue;
        cands.push({ w, win, f, score: hash2(seed, w.idx * 7 + win.col, 92) });
      }
    }
    if (cands.length) {
      cands.sort((a, c) => (c.w.W - a.w.W) || (a.score - c.score));
      const c0 = cands[0];
      const w = c0.w, G = w.grid, f = c0.f;
      const floorsB = (look.balcFloors >= 2 && f + 1 < G.nF) ? 2 : 1;
      const yb = w.base + f * G.fH;
      const bw = Math.min(G.winW + 0.7, G.bayW - 0.15);
      const dep = st === 'm' ? 0.95 + (hash2(seed, 93, 1) % 16) * 0.01 : 0.72 + (hash2(seed, 93, 2) % 14) * 0.01;
      w.balcony = {
        s: G.sCol(c0.win.col), y: yb, w: bw, depth: dep, floors: floorsB,
        slabCol: look.balcSlabCol, railCol: look.balcRailCol, glass: st === 'm',
      };
      for (let fb = 0; fb < floorsB; fb++) {
        for (const win of w.wins) {
          if (win.col === c0.win.col && win.floor === f + fb && win.kind === 'win') {
            const y0 = w.base + (f + fb) * G.fH + 0.05;
            if (y0 > win.y0 - 0.05) { win.y0 = Math.max(y0, w.base + 0.3); win.balconyDoor = true; win.juliet = false; }
          }
        }
      }
    }
  }

  // ── 10. Kranzgesims / Traufband (3D) für alle größeren Wände ──────────
  for (const w of walls) {
    w.cornice = w.W >= 1.6 && w.eave - w.base >= 2.3 && st !== 's' && st !== 'k';
  }

  // ── 11. Atlas packen: jede Wand bekommt eine eigene Kachel ────────────
  const detail = walls.filter((w) => w.W >= 0.7 && w.H >= 1.0).sort((a, c) => (c.area - a.area) || (a.idx - c.idx)).slice(0, MAX_DETAIL_WALLS);
  let k = 1, placed = true;
  const packWalls = (list) => {
    let sumA = 0;
    for (const w of list) sumA += Math.max(0.5, w.W) * Math.max(0.5, w.H);
    k = Math.sqrt((REF * REF * 0.74) / Math.max(0.5, sumA));
    k = Math.max(5.2, Math.min(46, k));
    for (let iter = 0; iter < 22; iter++) {
      const items = list.map((w) => ({ w, aw: Math.max(4, Math.ceil(w.W * k)), ah: Math.max(4, Math.ceil(w.H * k)) }));
      items.sort((a, c) => (c.ah - a.ah) || (a.w.idx - c.w.idx));
      let x = PAD, y = PAD, shelfH = 0, ok = true;
      for (const it of items) {
        if (it.aw + 2 * PAD > REF) { ok = false; break; }
        if (x + it.aw + PAD > REF) { x = PAD; y += shelfH + PAD; shelfH = 0; }
        if (y + it.ah + PAD > REF) { ok = false; break; }
        it.w.ax = x; it.w.ay = y; it.w.aw = it.aw; it.w.ah = it.ah;
        x += it.aw + PAD; if (it.ah > shelfH) shelfH = it.ah;
      }
      if (ok) return true;
      if (k > 5.2) k = Math.max(5.2, k * 0.88);
      else {
        // immer noch zu groß: kleinste Wand in die einfarbige Kachel verschieben
        if (list.length <= 1) return false;
        list.pop();
      }
    }
    return false;
  };
  placed = packWalls(detail);
  if (!placed) { detail.length = 0; }
  const detailSet = new Set(detail);
  const plain = { x: 5, y: 5, s: 12 };

  // ── 12. Ladenschild ───────────────────────────────────────────────────
  let sign = null;
  if (shopWg && look.shopName && shopWg.grid) {
    const G = shopWg.grid;
    const fH = G.fH;
    const sw = Math.min(G.bayW * 2.3, 3.7, shopWg.W - 0.8);
    const sh = Math.min(fH * 0.125, 0.58);
    const m = doorCols.get(shopWg);
    let colS = shopS;
    if (m && m.size === 1) colS = G.sCol([...m.keys()][0]);
    const s = Math.max(0.35 + sw / 2, Math.min(shopWg.W - 0.35 - sw / 2, colS));
    const yTop = Math.min(shopWg.base + fH - fH * 0.05, shopWg.top - 0.3);
    sign = { wg: shopWg, s, y0: yTop - sh, y1: yTop, w: sw, h: sh };
  }

  const L = {
    k, walls, detail, plain, sign, storey, floors, eaveMain,
    shop: shopWg ? { wg: shopWg, s: shopS } : null,
    polyWall: new Array(b.walls.length).fill(null),
    EV: 0.1,
  };
  for (const w of walls) for (const d of w.defs) L.polyWall[d.i] = detailSet.has(w) ? w : null;
  for (const d of defs) if (d.plain) L.polyWall[d.i] = null;
  // Wände ohne eigene Kachel (zu klein oder Atlas voll) bleiben einfarbig
  L.paintOnly = new Set(walls.filter((w) => !detailSet.has(w)));
  return L;
}

// Erdgeschossfenster für Nicht-Laden-Wände (etwas niedriger als die Obergeschosse)
function addGroundWin(w, G, P, st, k, sC, hsh, litRate, addWin, yb, yt, shut) {
  const fH = G.fH;
  const ww = Math.min(G.bayW * P.wFac * (st === 'm' ? 0.94 : st === 'c' ? 1.0 : 0.92), P.wMax);
  const wh = Math.min(fH * Math.min(P.hFac * 0.92, 0.56), P.hMax);
  const top = yt - fH * (st === 'c' ? 0.22 : 0.19);
  const bot = Math.max(yb + 0.35, top - wh);
  if (ww < 0.34 || top - bot < 0.55) return;
  addWin({
    s: sC, y0: bot, y1: top, w: ww, col: k, floor: 0, kind: 'win',
    lit: (hsh % 1000) < litRate * 1000, seed: hsh, inGrid: true, groundWin: true,
    shutters: !!shut,
  });
}
