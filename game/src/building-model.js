// Oberpfalz Ride – 3D-Modell jedes einzelnen Hauses.
// Wände (echte LoD2-Flächen) mit eigener Fassadentextur je Wand (Atlas aus facade-layout.js),
// Dach (echte LoD2-Flächen mit Ziegel-UVs, Traufe/Rinne, First, Ortgang) und 3D-Details
// (Fensterrahmen, Sprossen, Fensterbänke, Läden, Blumenkästen, Geländer, Türen, Markisen, Balkon,
// Schornstein, Gesims). Wird für das nahe 3D-Modell und das ferne Foto aus derselben Quelle gebaut.
import * as THREE from 'three';
import { ensureBuilding, makeFacadeCanvases, photoFrame } from './building-look.js';

export { photoFrame };

const _c = new THREE.Color();
function rgbOf(hex) { _c.setHex(hex); return [_c.r, _c.g, _c.b]; }
const WHITE = [1, 1, 1];

function newBuf(uv, col) { return { p: [], n: [], u: uv ? [] : null, c: col ? [] : null }; }
function pushTri(B, a, b, c, nx, ny, nz, ua, ub, uc, rgb) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  let B2 = b, C = c, UB = ub, UC = uc;
  if (cx * nx + cy * ny + cz * nz < 0) { B2 = c; C = b; UB = uc; UC = ub; }
  for (const [q, uu] of [[a, ua], [B2, UB], [C, UC]]) {
    B.p.push(q[0], q[1], q[2]); B.n.push(nx, ny, nz);
    if (B.u) { B.u.push(uu ? uu[0] : 0.5, uu ? uu[1] : 0.5); }
    if (B.c) { const r = rgb || WHITE; B.c.push(r[0], r[1], r[2]); }
  }
}
function pushQuad(B, a, b, c, d, nx, ny, nz, uva, uvb, uvc, uvd, rgb) {
  pushTri(B, a, b, c, nx, ny, nz, uva, uvb, uvc, rgb);
  pushTri(B, a, c, d, nx, ny, nz, uva, uvc, uvd, rgb);
}
// Quaderförmiger Block in beliebiger Ausrichtung (Schornstein, Balkon, Sims, Rinne).
function addBlock(B, cx, cz, ux, uz, nx, nz, w, d, y0, y1, hex, topHex) {
  const rgb = rgbOf(hex), trgb = rgbOf(topHex == null ? hex : topHex);
  const ax = ux * w / 2, az = uz * w / 2, bx = nx * d / 2, bz = nz * d / 2;
  const c1 = [cx - ax - bx, cz - az - bz], c2 = [cx + ax - bx, cz + az - bz], c3 = [cx + ax + bx, cz + az + bz], c4 = [cx - ax + bx, cz - az + bz];
  const side = (p, q, snx, snz) => pushQuad(B,
    [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], snx, 0, snz, null, null, null, null, rgb);
  side(c3, c4, nx, nz);
  side(c1, c2, -nx, -nz);
  side(c2, c3, ux, uz);
  side(c4, c1, -ux, -uz);
  pushQuad(B, [c1[0], y1, c1[1]], [c2[0], y1, c2[1]], [c3[0], y1, c3[1]], [c4[0], y1, c4[1]], 0, 1, 0, null, null, null, null, trgb);
}
// Schräger Balken entlang einer 3D-Strecke (Traufe, First, Ortgang).
function addBeam3(B, p0, p1, nx, nz, depth, thick, hex) {
  const rgb = rgbOf(hex), drgb = [rgb[0] * 0.62, rgb[1] * 0.62, rgb[2] * 0.62];
  const C = [];
  for (let e = 0; e < 2; e++) {
    const P = e ? p1 : p0;
    for (const sn of [-1, 1]) for (const st of [-1, 1]) C.push([P[0] + nx * depth / 2 * sn, P[1] + thick / 2 * st, P[2] + nz * depth / 2 * sn]);
  }
  const at = (e, sn, st) => e * 4 + (sn > 0 ? 2 : 0) + (st > 0 ? 1 : 0);
  pushQuad(B, C[at(0, -1, 1)], C[at(0, 1, 1)], C[at(1, 1, 1)], C[at(1, -1, 1)], 0, 1, 0, null, null, null, null, rgb);
  pushQuad(B, C[at(0, -1, -1)], C[at(0, 1, -1)], C[at(1, 1, -1)], C[at(1, -1, -1)], 0, -1, 0, null, null, null, null, drgb);
  pushQuad(B, C[at(0, 1, -1)], C[at(0, 1, 1)], C[at(1, 1, 1)], C[at(1, 1, -1)], nx, 0, nz, null, null, null, null, rgb);
  pushQuad(B, C[at(0, -1, -1)], C[at(0, -1, 1)], C[at(1, -1, 1)], C[at(1, -1, -1)], -nx, 0, -nz, null, null, null, null, rgb);
  const ex = p1[0] - p0[0], ey = p1[1] - p0[1], ez = p1[2] - p0[2], el = Math.hypot(ex, ey, ez) || 1;
  pushQuad(B, C[at(0, -1, -1)], C[at(0, 1, -1)], C[at(0, 1, 1)], C[at(0, -1, 1)], -ex / el, -ey / el, -ez / el, null, null, null, null, rgb);
  pushQuad(B, C[at(1, -1, -1)], C[at(1, 1, -1)], C[at(1, 1, 1)], C[at(1, -1, 1)], ex / el, ey / el, ez / el, null, null, null, null, rgb);
}

function shadeInt(hex, k) {
  const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
  return (cl(((hex >> 16) & 255) * k) << 16) | (cl(((hex >> 8) & 255) * k) << 8) | cl((hex & 255) * k);
}
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
function cssHex(c) {
  if (typeof c === 'number') return c;
  const str = String(c == null ? '' : c).trim();
  let m = /^#([0-9a-f]{6})$/i.exec(str);
  if (m) return parseInt(m[1], 16);
  m = /^#([0-9a-f]{3})$/i.exec(str);
  if (m) { const h = m[1]; return parseInt(h[0] + h[0] + h[1] + h[1] + h[2] + h[2], 16); }
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(str);
  if (m) return (clamp255(+m[1]) << 16) | (clamp255(+m[2]) << 8) | clamp255(+m[3]);
  return 0xd8d2c6;
}

// ── Wände mit Atlas-UVs ───────────────────────────────────────────────
function addWallGeom(W, poly, b, wg, L) {
  if (!poly || poly.length < 3) return;
  const m = poly.length;
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < m; i++) {
    const a = poly[i], c = poly[(i + 1) % m];
    nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  let mx = 0, mz = 0;
  for (const p of poly) { mx += p[0]; mz += p[2]; }
  mx /= m; mz /= m;
  if (nx * (mx - b.cx) + nz * (mz - b.cz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
  let tris = [];
  let uvOf;
  if (wg) {
    const k = L.k, base = wg.base, H = wg.H, ax = wg.ax, ay = wg.ay;
    const contour = poly.map((p) => new THREE.Vector2((p[0] - wg.px) * wg.dx + (p[2] - wg.pz) * wg.dz, p[1]));
    try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
    uvOf = (p) => {
      const s = (p[0] - wg.px) * wg.dx + (p[2] - wg.pz) * wg.dz;
      const yy = p[1] - base;
      return [(ax + s * k) / 512, 1 - (ay + (H - yy) * k) / 512];
    };
  } else {
    const pl = L.plain, cx = (pl.x + pl.s * 0.5) / 512, cy = 1 - (pl.y + pl.s * 0.5) / 512;
    uvOf = () => [cx, cy];
    if (Math.abs(ny) > 0.85) {
      const contour = poly.map((p) => new THREE.Vector2(p[0], p[2]));
      try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
    } else {
      const hl = Math.hypot(nx, nz) || 1, hnx = nx / hl, hnz = nz / hl, ux = hnz, uz = -hnx;
      const contour = poly.map((p) => new THREE.Vector2(p[0] * ux + p[2] * uz, p[1]));
      try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
    }
  }
  const uvs = poly.map(uvOf);
  for (const [i, j, k2] of tris) pushTri(W, poly[i], poly[j], poly[k2], nx, ny, nz, uvs[i], uvs[j], uvs[k2], null);
}

// ── Dächer mit Ziegel-UVs entlang der Dachneigung ─────────────────────
function addRoof(T, pts, rgb) {
  if (!pts || pts.length < 3) return;
  const m = pts.length;
  const [x0, y0, z0] = pts[0];
  let nx = 0, ny = 0, nz = 0;
  for (let i = 1; i + 1 < m; i++) {
    const ux = pts[i][0] - x0, uy = pts[i][1] - y0, uz = pts[i][2] - z0;
    const vx = pts[i + 1][0] - x0, vy = pts[i + 1][1] - y0, vz = pts[i + 1][2] - z0;
    nx += uy * vz - uz * vy; ny += uz * vx - ux * vz; nz += ux * vy - uy * vx;
  }
  const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
  if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const contour = pts.map((p) => new THREE.Vector2(p[0], p[2]));
  let tris;
  try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
  const TILE = 2.4;
  let uv;
  if (Math.abs(ny) > 0.94) {
    uv = (p) => [(p[0] * 0.8 + p[2] * 0.6) / TILE, (-p[0] * 0.6 + p[2] * 0.8) / TILE];
  } else {
    // Falllinie (hangabwärts) in der Dachfläche, dazu die waagrechte Traufrichtung
    let dx = nx * ny, dy = -(1 - ny * ny), dz = nz * ny;
    const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    let ux = ny * dz - nz * dy, uy = nz * dx - nx * dz, uz = nx * dy - ny * dx;
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    uv = (p) => [(p[0] * ux + p[1] * uy + p[2] * uz) / TILE, (p[0] * dx + p[1] * dy + p[2] * dz) / TILE];
  }
  const uvs = pts.map(uv);
  for (const [i, j, k] of tris) pushTri(T, pts[i], pts[j], pts[k], nx, ny, nz, uvs[i], uvs[j], uvs[k], rgb);
}

// Schornstein auf dem höchsten Dachbereich
function addChimney(T, b, look) {
  if (!look.chimney || !b.roofs.length) return;
  let ty = -1e9;
  for (const r of b.roofs) for (const p of r) if (p[1] > ty) ty = p[1];
  let sx = 0, sz = 0, cnt = 0;
  for (const r of b.roofs) for (const p of r) if (p[1] > ty - 0.35) { sx += p[0]; sz += p[2]; cnt++; }
  if (!cnt) return;
  const cx = sx / cnt, cz = sz / cnt, w = look.chimW;
  addBlock(T, cx, cz, 1, 0, 0, 1, w, w, Math.max(0, ty - 1.2), ty + look.chimH, look.chimCol, look.chimCol);
  addBlock(T, cx, cz, 1, 0, 0, 1, w + 0.22, w + 0.22, ty + look.chimH, ty + look.chimH + 0.13, look.chimCapCol, look.chimCapCol);
}

// Traufen/Rinnen, Firstziegel und Ortgangbretter – damit das Dach als Dach lesbar ist
function addRoofTrims(T, b, look) {
  const seen = new Set();
  const paintHex = (b.paintRoof != null ? b.paintRoof : b.rcol) >>> 0;
  const ridgeHex = shadeInt(paintHex, 0.72);
  for (const r of b.roofs) {
    if (!r || r.length < 3) continue;
    const [x0, y0, z0] = r[0];
    let nx = 0, ny = 0, nz = 0;
    for (let i = 1; i + 1 < r.length; i++) {
      const ux = r[i][0] - x0, uy = r[i][1] - y0, uz = r[i][2] - z0;
      const vx = r[i + 1][0] - x0, vy = r[i + 1][1] - y0, vz = r[i + 1][2] - z0;
      nx += uy * vz - uz * vy; ny += uz * vx - ux * vz; nz += ux * vy - uy * vx;
    }
    const nl = Math.hypot(nx, ny, nz) || 1; ny /= nl;
    if (Math.abs(ny) > 0.93) continue;
    let minY = 1e9, maxY = -1e9;
    for (const p of r) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    if (maxY - minY < 0.5) continue;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length];
      const ex = c[0] - a[0], ez = c[2] - a[2], el = Math.hypot(ex, ez);
      if (el < 0.9) continue;
      const ux = ex / el, uz = ez / el;
      let enx = uz, enz = -ux;
      const mx = (a[0] + c[0]) / 2, mz = (a[2] + c[2]) / 2;
      if (enx * (mx - b.cx) + enz * (mz - b.cz) < 0) { enx = -enx; enz = -enz; }
      const dy = c[1] - a[1], midY = (a[1] + c[1]) / 2;
      const key = Math.round(mx * 4) + '_' + Math.round(midY * 4) + '_' + Math.round(mz * 4);
      const isHoriz = Math.abs(dy) < 0.22;
      if (isHoriz && midY <= minY + 0.28) {
        if (seen.has('g' + key)) continue; seen.add('g' + key);
        addBeam3(T, [a[0] + enx * 0.07, a[1] - 0.04, a[2] + enz * 0.07], [c[0] + enx * 0.07, c[1] - 0.04, c[2] + enz * 0.07], enx, enz, 0.16, 0.16, look.gutterCol);
      } else if (isHoriz && midY >= maxY - 0.30) {
        if (seen.has('r' + key)) continue; seen.add('r' + key);
        addBeam3(T, [a[0], a[1] + 0.04, a[2]], [c[0], c[1] + 0.04, c[2]], enx, enz, 0.26, 0.12, ridgeHex);
      } else if (!isHoriz) {
        if (seen.has('b' + key)) continue; seen.add('b' + key);
        addBeam3(T, [a[0] + enx * 0.05, a[1] + 0.02, a[2] + enz * 0.05], [c[0] + enx * 0.05, c[1] + 0.02, c[2] + enz * 0.05], enx, enz, 0.15, 0.2, look.bargeCol);
      }
    }
  }
}

// ══════════════════════════════════════════════════════════════════════
// 3D-Fassadendetails (ein Vertex-Farb-Puffer je Haus)
// ══════════════════════════════════════════════════════════════════════
let _detailMat = null;
function detailMat() {
  if (!_detailMat) _detailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.06, envMapIntensity: 0.34 });
  return _detailMat;
}
// Punkt auf der Wandebene: s = Abstand entlang der Wand, o = Abstand nach außen
function wpt(wg, s, o) { return [wg.px + wg.dx * s + wg.nx * o, wg.pz + wg.dz * s + wg.nz * o]; }
function part(D, wg, s, o, y0, y1, w, d, hex) {
  if (y1 - y0 < 0.004 || w < 0.004) return;
  const [cx, cz] = wpt(wg, s, o + d / 2);
  addBlock(D, cx, cz, wg.dx, wg.dz, wg.nx, wg.nz, w, d, y0, y1, hex, hex);
}

function windowDetails(D, wg, win, look, st) {
  const yBot = win.y0, yTop = win.y1, winW = win.w;
  if (wg.topAt(win.s - winW / 2 - 0.05) < yTop + 0.14 || wg.topAt(win.s + winW / 2 + 0.05) < yTop + 0.14) return;
  const h = yTop - yBot;
  if (h < 0.4 || winW < 0.32) return;
  const tC = win.s;
  const fw = st === 'm' ? 0.07 : 0.085;
  const frameHex = cssHex(look.frameCol);
  const sillHex = st === 'h' ? 0xd6d0c4 : st === 'c' ? 0x9aa0a5 : 0xc9ccd0;
  part(D, wg, tC - winW / 2 - fw / 2, 0, yBot - 0.02, yTop + 0.02, fw, 0.11, frameHex);
  part(D, wg, tC + winW / 2 + fw / 2, 0, yBot - 0.02, yTop + 0.02, fw, 0.11, frameHex);
  part(D, wg, tC, 0, yTop, yTop + 0.12, winW + fw * 2 + 0.1, 0.13, frameHex);
  part(D, wg, tC, 0, yBot - 0.085, yBot, winW + fw * 2 + 0.28, 0.24, sillHex);
  if (win.kind === 'win') {
    if (win.balconyDoor) {
      part(D, wg, tC, 0, yBot, yTop, 0.055, 0.075, frameHex);
      part(D, wg, tC, 0, yBot + h * 0.3, yBot + h * 0.3 + 0.045, winW, 0.07, frameHex);
    } else if (st === 'h' || st === 'm' || st === 's' || win.gable) {
      part(D, wg, tC, 0, yBot, yTop, 0.055, 0.075, frameHex);
      if (winW > 0.7) part(D, wg, tC, 0, yTop - h * 0.40, yTop - h * 0.40 + 0.045, winW, 0.07, frameHex);
    } else if (st === 'c') {
      for (const f of [-0.25, 0, 0.25]) part(D, wg, tC + winW * f, 0, yBot, yTop, 0.045, 0.07, frameHex);
    }
  } else if (st === 'k') {
    part(D, wg, tC, 0, yBot, yTop, 0.07, 0.08, frameHex);
    part(D, wg, tC, 0, yBot + h * 0.45, yBot + h * 0.45 + 0.06, winW, 0.075, frameHex);
  }
  if (win.shutters) {
    const sw = Math.min(winW * 0.42, 0.62), shex = cssHex(look.shutterCol);
    for (const sg of [-1, 1]) {
      const ts = tC + sg * (winW / 2 + fw + 0.045 + sw / 2);
      part(D, wg, ts, 0, yBot - 0.01, yTop + 0.01, sw, 0.055, shex);
      const dark = shadeInt(shex, 0.72);
      for (let k = 1; k <= 3; k++) part(D, wg, ts, 0.055, yBot + h * (k / 4) - 0.015, yBot + h * (k / 4) + 0.015, sw * 0.86, 0.012, dark);
    }
  }
  if (win.flowers) {
    const bw = winW + 0.16, yb = yBot - 0.34;
    part(D, wg, tC, 0.02, yb, yb + 0.17, bw, 0.22, 0x6a4a30);
    part(D, wg, tC, 0.2, yb + 0.02, yb + 0.1, bw * 0.9, 0.05, 0x4f7a3a);
    const cols = [0xe04a4a, 0xf2a03c, 0xf2d24a, 0xe87ab0, 0xf5f1e6, 0xd93b6a];
    const n = 5;
    for (let k = 0; k < n; k++) {
      const tt = tC - bw / 2 + (k + 0.5) * (bw / n);
      const c = cols[(k * 7 + ((win.seed || 0) % 5) + k) % cols.length];
      part(D, wg, tt, 0.12, yb + 0.2 + ((k % 2) * 0.05), yb + 0.33 + ((k % 2) * 0.05), 0.15, 0.16, c);
      part(D, wg, tt, 0.14, yb + 0.17, yb + 0.25, 0.19, 0.12, 0x4f8a3a);
    }
  }
  if (win.juliet) {
    const railHex = 0x2f3438, ry0 = yBot + 0.04, ry1 = yBot + h * 0.62, o = 0.08;
    part(D, wg, tC, o, ry0, ry0 + 0.05, winW + 0.12, 0.05, railHex);
    part(D, wg, tC, o, ry1 - 0.045, ry1, winW + 0.12, 0.06, railHex);
    for (let k = 0; k <= 5; k++) part(D, wg, tC - winW / 2 + (k / 5) * winW, o, ry0, ry1, 0.032, 0.035, railHex);
  }
}

function archDetails(D, wg, win, look) {
  const yBot = win.y0, yTop = win.y1, winW = win.w, tC = win.s;
  if (wg.topAt(tC - winW / 2 - 0.1) < yTop + 0.16 || wg.topAt(tC + winW / 2 + 0.1) < yTop + 0.16) return;
  const frameHex = cssHex(look.frameCol);
  part(D, wg, tC - winW / 2 - 0.1, 0, yBot - 0.02, yTop + 0.04, 0.2, 0.14, frameHex);
  part(D, wg, tC + winW / 2 + 0.1, 0, yBot - 0.02, yTop + 0.04, 0.2, 0.14, frameHex);
  part(D, wg, tC, 0, yBot - 0.1, yBot + 0.02, winW + 0.5, 0.3, 0xcfc5b0);
  // keilförmiger Schlussstein-Andeutung
  part(D, wg, tC, 0, yTop - 0.12, yTop + 0.22, winW * 0.22, 0.17, frameHex);
}

function doorDetails(D, wg, door, look, st) {
  const yBot = door.y0, yTop = door.y1, doorW = door.w, tC = door.s;
  const fw = door.kind === 'archdoor' ? 0.2 : 0.1;
  const frameHex = cssHex(look.frameCol);
  part(D, wg, tC - doorW / 2 - fw / 2, 0, yBot, yTop + (door.kind === 'archdoor' ? 0.3 : 0.03), fw, 0.13, frameHex);
  part(D, wg, tC + doorW / 2 + fw / 2, 0, yBot, yTop + (door.kind === 'archdoor' ? 0.3 : 0.03), fw, 0.13, frameHex);
  if (door.kind !== 'archdoor') part(D, wg, tC, 0, yTop, yTop + 0.14, doorW + fw * 2 + 0.14, 0.16, frameHex);
  // Eingangsstufe
  part(D, wg, tC, 0, 0, 0.15, doorW + fw * 2 + 0.5, 0.46, 0x98938a);
  // kleine Überdachung bei Holztüren im Altstadtstil
  if (st === 'h' && door.kind === 'wooddoor') {
    part(D, wg, tC, 0.02, yTop + 0.3, yTop + 0.38, doorW + 0.5, 0.42, look.doorCol2 ? cssHex(look.doorCol2) : 0x4a3222);
  }
}

function awning(D, wg, tC, yWall, w, depth, drop, hex, stripeHex, striped) {
  const A = (s, y, o) => { const q = wpt(wg, s, o); return [q[0], y, q[1]]; };
  const rgb = rgbOf(hex), srgb = rgbOf(stripeHex);
  const p0 = A(tC - w / 2, yWall, 0.1), p1 = A(tC + w / 2, yWall, 0.1), p2 = A(tC + w / 2, yWall - drop, 0.1 + depth), p3 = A(tC - w / 2, yWall - drop, 0.1 + depth);
  pushQuad(D, p0, p1, p2, p3, wg.nx, 0.85, wg.nz, null, null, null, null, rgb);
  pushQuad(D, p0, p1, p2, p3, -wg.nx, -0.6, -wg.nz, null, null, null, null, [rgb[0] * 0.58, rgb[1] * 0.58, rgb[2] * 0.58]);
  const yb = yWall - drop;
  pushQuad(D, A(tC - w / 2, yb, 0.1 + depth), A(tC + w / 2, yb, 0.1 + depth), A(tC + w / 2, yb - 0.22, 0.1 + depth), A(tC - w / 2, yb - 0.22, 0.1 + depth), wg.nx, 0.1, wg.nz, null, null, null, null, srgb);
  pushQuad(D, A(tC - w / 2, yb, 0.1 + depth), A(tC + w / 2, yb, 0.1 + depth), A(tC + w / 2, yb - 0.22, 0.1 + depth), A(tC - w / 2, yb - 0.22, 0.1 + depth), -wg.nx, -0.1, -wg.nz, null, null, null, null, srgb);
  if (striped) {
    const n = Math.max(3, Math.round(w / 0.55));
    for (let i = 0; i < n; i += 2) {
      const s0 = tC - w / 2 + (i / n) * w, s1 = tC - w / 2 + ((i + 0.92) / n) * w;
      pushQuad(D, A(s0, yWall, 0.105), A(s1, yWall, 0.105), A(s1, yWall - drop - 0.005, 0.105 + depth), A(s0, yWall - drop - 0.005, 0.105 + depth), wg.nx, 0.85, wg.nz, null, null, null, null, srgb);
    }
  }
}

function balconyDetails(D, wg, look) {
  const bl = wg.balcony;
  if (!bl) return;
  const W = bl.w, dep = bl.depth, s = bl.s;
  for (let f = 0; f < bl.floors; f++) {
    const y = bl.y + f * wg.grid.fH;
    if (y + 1.0 > wg.eave) break;
    const [mx, mz] = wpt(wg, s, dep / 2);
    addBlock(D, mx, mz, wg.dx, wg.dz, wg.nx, wg.nz, W, dep, y - 0.16, y, bl.slabCol, bl.slabCol);
    const ry1 = y + 1.0;
    const [fx, fz] = wpt(wg, s, dep - 0.055);
    if (bl.glass) {
      addBlock(D, fx, fz, wg.dx, wg.dz, wg.nx, wg.nz, W, 0.045, y + 0.03, ry1 - 0.05, 0x9fb6c4, 0x9fb6c4);
      addBlock(D, fx, fz, wg.dx, wg.dz, wg.nx, wg.nz, W + 0.06, 0.09, ry1 - 0.055, ry1 + 0.015, bl.railCol, bl.railCol);
      for (const sg of [-1, 0, 1]) part(D, wg, s + sg * (W / 2 - 0.04), dep - 0.07, y, ry1, 0.055, 0.055, bl.railCol);
    } else {
      const nBars = Math.max(5, Math.round(W / 0.17));
      for (let i = 0; i <= nBars; i++) {
        const ss = s - W / 2 + 0.03 + (i / nBars) * (W - 0.06);
        part(D, wg, ss, dep - 0.06, y, ry1, 0.026, 0.026, bl.railCol);
      }
      addBlock(D, fx, fz, wg.dx, wg.dz, wg.nx, wg.nz, W + 0.04, 0.06, ry1 - 0.045, ry1 + 0.01, bl.railCol, bl.railCol);
      addBlock(D, fx, fz, wg.dx, wg.dz, wg.nx, wg.nz, W + 0.04, 0.05, y + 0.06, y + 0.11, bl.railCol, bl.railCol);
    }
    for (const sg of [-1, 1]) {
      const [sx, sz] = wpt(wg, s + sg * (W / 2 - 0.03), dep / 2 + 0.01);
      addBlock(D, sx, sz, wg.dx, wg.dz, wg.nx, wg.nz, 0.055, dep, y, ry1, bl.railCol, bl.railCol);
    }
  }
}

// ── Echte Dach-Extras der Schützenstraße (Gauben, Solar, Sat-Schüssel) ──
// Liegen im Detail-Puffer (Vertex-Farben, ohne Dachtextur), damit Blau/Grau sauber bleibt.
function addRoofExtras(D, b, look) {
  if (!look || (!look.solar && !look.dish && !look.dormers)) return;
  const faces = [];
  for (const r of b.roofs) {
    if (!r || r.length < 3) continue;
    const [x0, y0, z0] = r[0];
    let nx = 0, ny = 0, nz = 0;
    for (let i = 1; i + 1 < r.length; i++) {
      const ux = r[i][0] - x0, uy = r[i][1] - y0, uz = r[i][2] - z0;
      const vx = r[i + 1][0] - x0, vy = r[i + 1][1] - y0, vz = r[i + 1][2] - z0;
      nx += uy * vz - uz * vy; ny += uz * vx - ux * vz; nz += ux * vy - uy * vx;
    }
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    if (ny < 0.16 || ny > 0.92) continue;
    let area = 0, cx = 0, cy = 0, cz = 0;
    for (let i = 1; i + 1 < r.length; i++) {
      const ux = r[i][0] - x0, uy = r[i][1] - y0, uz = r[i][2] - z0;
      const vx = r[i + 1][0] - x0, vy = r[i + 1][1] - y0, vz = r[i + 1][2] - z0;
      area += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    }
    if (area < 6) continue;
    for (const p of r) { cx += p[0]; cy += p[1]; cz += p[2]; }
    cx /= r.length; cy /= r.length; cz /= r.length;
    let dx = nx * ny, dy = -(1 - ny * ny), dz = nz * ny;
    const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    let ux = ny * dz - nz * dy, uy = nz * dx - nx * dz, uz = nx * dy - ny * dx;
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    let minU = 1e9, maxU = -1e9, minD = 1e9, maxD = -1e9;
    for (const p of r) {
      const rx = p[0] - cx, ry = p[1] - cy, rz = p[2] - cz;
      const a = rx * ux + ry * uy + rz * uz, bb = rx * dx + ry * dy + rz * dz;
      if (a < minU) minU = a; if (a > maxU) maxU = a; if (bb < minD) minD = bb; if (bb > maxD) maxD = bb;
    }
    faces.push({ nx, ny, nz, dx, dy, dz, ux, uy, uz, cx, cy, cz, area, minU, maxU, minD, maxD });
  }
  if (!faces.length) return;
  faces.sort((a, c) => c.area - a.area);
  const main = faces[0];
  const put = (f, a, bb, lift) => [f.cx + f.ux * a + f.dx * bb + f.nx * lift, f.cy + f.uy * a + f.dy * bb + f.ny * lift, f.cz + f.uz * a + f.dz * bb + f.nz * lift];
  const wallRgb = rgbOf(look.dormerWall != null ? look.dormerWall : (b.paintCol != null ? b.paintCol : 0xd8d2c6));
  const roofRgb = rgbOf(look.dormerRoof != null ? look.dormerRoof : (b.paintRoof != null ? b.paintRoof : b.rcol));
  // Gauben
  if (look.dormers > 0) {
    const n = Math.max(1, Math.min(4, look.dormers | 0));
    const step = 2.35;
    const midB = Math.max(main.minD + 0.55, Math.min(main.maxD - 0.55, main.minD + (main.maxD - main.minD) * 0.38));
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * step;
      if (a < main.minU + 0.72 || a > main.maxU - 0.72) continue;
      if (main.maxU - main.minU < 3.4) continue;
      const p = put(main, a, midB, 0);
      const w = 1.15, d = 0.9;
      const yb = p[1] - 0.22, yt = p[1] + 1.0;
      const gx = p[0] + main.dx * 0.12, gz = p[2] + main.dz * 0.12;
      addBlock(D, gx, gz, main.ux, main.uz, main.dx, main.dz, w, d, yb, yt, cssHex(wallRgb), cssHex(roofRgb));
      // dunkle Fensterfront vorn (hangabwärts)
      const fx = gx + main.dx * (d / 2 + 0.012), fz = gz + main.dz * (d / 2 + 0.012);
      const ax = main.ux * (w * 0.33), az = main.uz * (w * 0.33);
      pushQuad(D, [fx - ax, yb + 0.22, fz - az], [fx + ax, yb + 0.22, fz + az], [fx + ax, yt - 0.14, fz + az], [fx - ax, yt - 0.14, fz - az], main.dx, 0.12, main.dz, null, null, null, null, rgbOf(0x1c2a38));
    }
  }
  // Solaranlage: 2 Reihen × 3 Module, dunkelblau mit hellem Rahmen
  if (look.solar) {
    const rows = 2, cols = 3, pw = 0.98, pl = 1.62, gap = 0.06;
    const totalU = cols * pw + (cols - 1) * gap, totalD = rows * pl + (rows - 1) * gap;
    const availU = main.maxU - main.minU, availD = main.maxD - main.minD;
    const sc = Math.min(1, (availU * 0.58) / totalU, (availD * 0.6) / totalD);
    if (sc > 0.35) {
      const wP = pw * sc, lP = pl * sc, g = gap * sc;
      const blockU = cols * wP + (cols - 1) * g, blockD = rows * lP + (rows - 1) * g;
      const u0 = -blockU / 2;
      const centre = (main.minD + main.maxD) / 2 + (look.dormers ? blockD * 0.42 : 0);
      const d0 = Math.max(main.minD + 0.3, Math.min(main.maxD - 0.3 - blockD, centre - blockD / 2));
      const edge = rgbOf(0x9aa0a6), panel = rgbOf(0x18273f);
      for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
        const a0 = u0 + c2 * (wP + g), a1 = a0 + wP, b0 = d0 + r * (lP + g), b1 = b0 + lP;
        pushQuad(D, put(main, a0, b0, 0.07), put(main, a1, b0, 0.07), put(main, a1, b1, 0.07), put(main, a0, b1, 0.07), main.nx, main.ny, main.nz, null, null, null, null, edge);
        const e = 0.035 * sc;
        pushQuad(D, put(main, a0 + e, b0 + e, 0.09), put(main, a1 - e, b0 + e, 0.09), put(main, a1 - e, b1 - e, 0.09), put(main, a0 + e, b1 - e, 0.09), main.nx, main.ny, main.nz, null, null, null, null, panel);
      }
    }
  }
  // Sat-Schüssel: Mast + hellgraue Schüssel auf dem Dach
  if (look.dish) {
    const a = Math.max(main.minU + 0.45, main.maxU - 1.1), bb = Math.max(main.minD + 0.25, main.maxD - 0.35);
    const p = put(main, a, bb, 0.02);
    addBlock(D, p[0], p[2], 1, 0, 0, 1, 0.07, 0.07, p[1] - 0.1, p[1] + 0.8, 0x6d7175, 0x6d7175);
    const cx = p[0], cy = p[1] + 0.92, cz = p[2];
    const nl = Math.hypot(0.72, 0.2, 0.66);
    const nx = -0.72 / nl, ny = 0.2 / nl, nz = -0.66 / nl;
    let rx = 0.66, rz = -0.72; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;
    const uy = 1, ux = -0.1, uz = 0.09; // leicht geneigte Schüssel
    const q = (sx, sy) => [cx + rx * 0.34 * sx + ux * 0.34 * sy, cy + uy * 0.34 * sy, cz + rz * 0.34 * sx + uz * 0.34 * sy];
    const dish = rgbOf(0xd2d6da), back = rgbOf(0x9da2a8);
    pushQuad(D, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), nx, ny, nz, null, null, null, null, dish);
    pushQuad(D, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), -nx, -ny, -nz, null, null, null, null, back);
  }
}

// Baut alle 3D-Fassadendetails eines Hauses als EIN Geometrie-Puffer (Vertex-Farben).
export function makeFacadeDetails(b) {
  ensureBuilding(b);
  const look = b._look, L = b._layout;
  const D = newBuf(false, true);
  if (!L || !L.detail.length) { addRoofExtras(D, b, look); return geomTrim(D); }
  const st = look.st;
  for (const wg of L.detail) {
    if (wg.wins.length > 700) wg.wins.length = 700;
    if (wg.cornice && wg.eave - wg.base > 2.2) {
      part(D, wg, wg.W / 2, 0, wg.eave - 0.27, wg.eave + 0.03, wg.W + 0.08, 0.14, look.corniceCol);
      part(D, wg, wg.W / 2, 0, wg.eave - 0.35, wg.eave - 0.27, wg.W + 0.12, 0.07, shadeInt(look.corniceCol, 0.68));
    }
    if (wg.shop && L.sign) {
      const sg = L.sign;
      part(D, wg, sg.s, 0, sg.y0 - 0.04, sg.y1 + 0.04, sg.w + 0.1, 0.12, 0x24262a);
    }
    for (const win of wg.wins.slice(0, 700)) {
      if (win.kind === 'win') windowDetails(D, wg, win, look, st);
      else if (win.kind === 'arch' && st === 'k') archDetails(D, wg, win, look);
      else if (win.kind === 'shop') {
        if (win.awning) awning(D, wg, win.s, win.y1 + 0.2, win.w + 0.34, 0.95, 0.32, look.awnCol, look.awnStripe ? 0xf4efe2 : look.awnCol, look.awnStripe);
      }
    }
    for (const door of wg.doors) doorDetails(D, wg, door, look, st);
    if (wg.balcony) balconyDetails(D, wg, look);
  }
  addRoofExtras(D, b, look);
  return geomTrim(D);
}

// ── Echte Ladenschilder (Canvas-Text mit Markenfarbe, Namen aus OSM) ──
function signStyle(name, cat, seed) {
  const n = name.toLowerCase();
  if (n.includes('apotheke')) return { bg: '#c8202a', bgTop: '#e02a34', fg: '#ffffff' };
  if (n.includes('sparkasse')) return { bg: '#d8101f', bgTop: '#ee1c2c', fg: '#ffffff' };
  if (n.includes('raiffeisen') || n.includes('volksbank')) return { bg: '#f2c200', bgTop: '#ffd826', fg: '#141414' };
  if (n.includes('hypo') || n.includes('bank')) return { bg: '#0c2a5a', bgTop: '#123a78', fg: '#ffffff' };
  if (/^dm[- ]/.test(n) || n.includes('dm-drogerie')) return { bg: '#0a3d91', bgTop: '#124fae', fg: '#f7c600' };
  if (cat === 'hotel') return { bg: '#1f3a2e', bgTop: '#2a4a3a', fg: '#f2dc9a', serif: true, border: '#c9a24a' };
  if (n.includes('eiscafe') || n.includes('café') || n.includes('cafe')) return { bg: '#fff1d8', bgTop: '#fff8ea', fg: '#9a2f2f', serif: true, border: '#d9a066' };
  if (cat === 'essen') return { bg: '#2a1f1a', bgTop: '#3a2a22', fg: '#ffe6b0', serif: true, border: '#8a6a3a' };
  const pal = [['#1f3f7a', '#2a55a0', '#ffffff'], ['#7a1f2a', '#96283a', '#ffffff'], ['#1f5a45', '#2a7a5c', '#ffffff'], ['#30363e', '#454e59', '#ffffff'], ['#5a2d6e', '#723a8a', '#ffffff']];
  const p = pal[(seed >>> 3) % pal.length];
  return { bg: p[0], bgTop: p[1], fg: p[2] };
}
// Logo nach Vorbild (nur für dieses private Projekt): Markenzeichen als Rundzeichen links neben dem Namen.
// Keine Original-Grafiken – Farbe, Zeichen und Initialen sind aus Code gezeichnet (keine Wikimedia-Dateien nötig).
function signMark(name, cat, st) {
  const n = name.toLowerCase();
  if (n.includes('sparkasse')) return { glyph: 'S', bg: '#ffffff', fg: '#d8101f', ring: '#ffffff' };
  if (n.includes('apotheke')) return { glyph: 'A', bg: '#ffffff', fg: '#c8202a', ring: '#ffffff' };
  if (n.includes('raiffeisen') || n.includes('volksbank')) return { glyph: 'VR', bg: '#e87722', fg: '#ffffff', ring: '#ffffff' };
  if (n.includes('hypo')) return { glyph: 'H', bg: '#ffffff', fg: '#0c2a5a', ring: '#ffffff' };
  if (n.includes('bank') || n.includes('postbank')) return { glyph: 'B', bg: '#ffffff', fg: '#0c2a5a', ring: '#ffffff' };
  if (/^dm[- ]/.test(n) || n.includes('dm-drogerie')) return { glyph: 'dm', bg: '#f7c600', fg: '#0a3d91', ring: '#f7c600' };
  if (n.includes('müller') || n.includes('mueller')) return { glyph: 'M', bg: '#ffffff', fg: '#e2001a', ring: '#ffffff' };
  if (n.includes('rossmann')) return { glyph: 'R', bg: '#ffffff', fg: '#c8102e', ring: '#ffffff' };
  if (n.includes('edeka')) return { glyph: 'E', bg: '#ffffff', fg: '#1d4f91', ring: '#ffd100' };
  if (n.includes('rewe')) return { glyph: 'R', bg: '#ffffff', fg: '#cc071e', ring: '#ffffff' };
  if (cat === 'hotel' || cat === 'essen' || st.serif) return null;
  const words = name.split(/[\s&+.,-]+/).filter(Boolean);
  const glyph = (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
  return { glyph, bg: '#ffffff', fg: st.bg, ring: 'rgba(255,255,255,0.4)' };
}
function signTexture(name, cat, seed) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  const st = signStyle(name, cat, seed);
  const mark = signMark(name, cat, st);
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, st.bgTop); grd.addColorStop(1, st.bg);
  g.fillStyle = grd; g.fillRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 0, 512, 36);
  if (st.border) { g.strokeStyle = st.border; g.lineWidth = 10; g.strokeRect(6, 6, 500, 116); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const fam = st.serif ? 'Georgia, "Times New Roman", serif' : '"Arial Black", "Segoe UI", Arial, sans-serif';
  if (mark) {
    g.beginPath(); g.arc(76, 64, 42, 0, 6.2832);
    g.fillStyle = mark.bg; g.fill();
    g.lineWidth = 5; g.strokeStyle = mark.ring; g.stroke();
    g.fillStyle = mark.fg;
    g.font = `900 ${mark.glyph.length > 2 ? 30 : mark.glyph.length > 1 ? 38 : 56}px ${fam}`;
    g.fillText(mark.glyph, 76, 67);
  }
  const cx = mark ? 318 : 256, maxW = mark ? 348 : 456;
  let size = mark ? 66 : 74;
  do { g.font = `${st.serif ? '700' : '900'} ${size}px ${fam}`; size -= 4; } while (g.measureText(name).width > maxW && size > 18);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillText(name, cx + 2, 68);
  g.fillStyle = st.fg; g.fillText(name, cx, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function makeShopSign(b, look, sg) {
  const wg = sg.wg;
  const tex = signTexture(look.shopName, look.shopCat, b.seed);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.05, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3, side: THREE.DoubleSide });
  const A = (s, y, off) => { const q = wpt(wg, s, off); return [q[0], y, q[1]]; };
  const o = 0.15;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...A(sg.s - sg.w / 2, sg.y0, o), ...A(sg.s + sg.w / 2, sg.y0, o), ...A(sg.s + sg.w / 2, sg.y1, o), ...A(sg.s - sg.w / 2, sg.y1, o)], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = false; mesh.receiveShadow = false;
  return { mesh, mat, tex, geo: g };
}

function geomWalls(B) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
  g.computeBoundingSphere();
  return g;
}
function geomTrim(B) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  if (B.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  g.computeBoundingSphere();
  return g;
}

// Baut die Geometrie eines Hauses (Wände mit Fassaden-UVs, Dach + Details mit Farben).
export function makeBuildingGeometry(b) {
  ensureBuilding(b);
  const look = b._look, L = b._layout;
  const W = newBuf(true, false), T = newBuf(true, true);
  b.walls.forEach((poly, i) => addWallGeom(W, poly, b, L.polyWall[i], L));
  const rrgb = rgbOf(b.paintRoof != null ? b.paintRoof : b.rcol);
  for (const poly of b.roofs) addRoof(T, poly, rrgb);
  addChimney(T, b, look);
  addRoofTrims(T, b, look);
  return { walls: geomWalls(W), trim: geomTrim(T) };
}

// Eigenes Fassadenmaterial für ein Haus (Farbe + Nachtlicht).
export function makeWallMaterial(b, SMap = 256, SEm = 128, win = 0.55, aniso = 8) {
  const { map, emissive } = makeFacadeCanvases(b, SMap, SEm);
  const mapTex = new THREE.CanvasTexture(map);
  mapTex.wrapS = mapTex.wrapT = THREE.ClampToEdgeWrapping;
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = aniso;
  const emTex = new THREE.CanvasTexture(emissive);
  emTex.wrapS = emTex.wrapT = THREE.ClampToEdgeWrapping;
  emTex.colorSpace = THREE.SRGBColorSpace;
  emTex.anisotropy = Math.min(4, aniso);
  // DoubleSide: keine durchsichtigen Wände, auch wenn eine LoD2-Wandfläche konkav oder falsch gewickelt ist.
  // three.js dreht die Normale auf der Rückseite um, dadurch bleibt die Beleuchtung korrekt.
  const mat = new THREE.MeshStandardMaterial({
    map: mapTex, emissiveMap: emTex, emissive: 0xffffff, emissiveIntensity: win,
    roughness: 0.9, metalness: 0.0, envMapIntensity: 0.22, side: THREE.DoubleSide,
  });
  mat.userData.own = [mapTex, emTex];
  return mat;
}

// Wechselt die Texturauflösung eines Hauses (fern: 256, nah: 512).
export function setWallDetail(mat, b, SMap, SEm) {
  const { map, emissive } = makeFacadeCanvases(b, SMap, SEm);
  const old = mat.userData.own || [];
  const mapTex = new THREE.CanvasTexture(map);
  mapTex.wrapS = mapTex.wrapT = THREE.ClampToEdgeWrapping;
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = mat.map ? mat.map.anisotropy : 8;
  const emTex = new THREE.CanvasTexture(emissive);
  emTex.wrapS = emTex.wrapT = THREE.ClampToEdgeWrapping;
  emTex.colorSpace = THREE.SRGBColorSpace;
  emTex.anisotropy = Math.min(4, mapTex.anisotropy);
  mat.map = mapTex; mat.emissiveMap = emTex;
  mat.userData.own = [mapTex, emTex];
  mat.needsUpdate = true;
  for (const t of old) if (t && t !== mapTex && t !== emTex) t.dispose();
}

export function makeNearModel(b, roofMat, SMap = 256, SEm = 128, win = 0.55) {
  const geo = makeBuildingGeometry(b);
  const mat = makeWallMaterial(b, SMap, SEm, win, 8);
  const walls = new THREE.Mesh(geo.walls, mat);
  const trim = new THREE.Mesh(geo.trim, roofMat);
  walls.castShadow = true; walls.receiveShadow = true;
  trim.castShadow = true; trim.receiveShadow = true;
  const group = new THREE.Group();
  group.add(walls, trim);
  // 3D-Fassadendetails (ein gemeinsames Mesh mit Vertex-Farben)
  let details = null;
  try {
    const dgeo = makeFacadeDetails(b);
    if (dgeo.attributes.position.count > 0) {
      details = new THREE.Mesh(dgeo, detailMat());
      details.castShadow = true; details.receiveShadow = true;
      group.add(details);
    } else dgeo.dispose();
  } catch (err) { if (typeof console !== 'undefined') console.warn('Fassadendetails fehlgeschlagen', b && b.id, err); }
  // Echtes Ladenschild (Text + Markenfarbe) an der Ladenwand
  const signs = [];
  try {
    const look = b._look, L = b._layout;
    if (look && look.shopName && L && L.sign) {
      const sg = makeShopSign(b, look, L.sign);
      group.add(sg.mesh); signs.push(sg);
    }
  } catch (err) { if (typeof console !== 'undefined') console.warn('Ladenschild fehlgeschlagen', b && b.id, err); }
  group.matrixAutoUpdate = false;
  return { group, walls, trim, details, signs, mat, tier: SMap >= 512 ? 1 : 0 };
}

export function disposeNearModel(m) {
  if (!m) return;
  if (m.group && m.group.parent) m.group.parent.remove(m.group);
  m.walls?.geometry.dispose();
  m.trim?.geometry.dispose();
  m.details?.geometry.dispose();
  for (const sg of m.signs || []) { try { sg.geo.dispose(); sg.mat.dispose(); sg.tex.dispose(); } catch (e) { /* egal */ } }
  if (m.mat) {
    for (const t of m.mat.userData.own || []) t.dispose();
    m.mat.dispose();
  }
}
