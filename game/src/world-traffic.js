// Oberpfalz Ride – Verkehr: 30 Autos auf den echten Straßen von Neumarkt.
// Jedes Auto fährt auf der rechten Spur seiner Straßenlinie. Blockierte Abschnitte (Unfall,
// liegengebliebenes Auto, NavMesh-Umfahrung) werden über eine Recast-Route gefahren, wenn der
// Welt-NavMesh bereit ist. Der Verkehr hält am Spieler nicht an – er weicht nur Trümmern aus.
//
// Fahrzeugmodelle: vier stilisierte Karosserietypen (Limousine, Kleinwagen, SUV, Van) aus
// extrudierten Seitenprofilen mit Rundung, dunklen Fenstern, Zierleisten, Spiegeln, Kennzeichen,
// Scheinwerfern/Rücklichtern und Rädern mit Felgen. Alles läuft über wenige InstancedMeshes.
import * as THREE from 'three';

const TRAFFIC_COLORS = [
  0xd94f3d, 0x3d7fd9, 0xf2c14e, 0x4fbf8a, 0xeceae4, 0x2e3238, 0xe07a3c, 0x7a5cd6,
  0x35b6c9, 0xc4c8cc, 0x8e2222, 0x27406b, 0xf7f7f4, 0x1c1f24, 0xf2e8d0, 0x5a6b4a,
  0xff7a2f, 0x2a9d8f,
];
export { TRAFFIC_COLORS };

const GLASS_HEX = 0x0f1924;
const CAR_TYPES = ['sedan', 'hatch', 'suv', 'van'];
const TYPE_WEIGHT = { sedan: 0.36, hatch: 0.27, suv: 0.2, van: 0.17 };

// ── Kleiner Geometrie-Sammler: Farb-Puffer für Zierleisten, Lichter, Felgen ──
class MB {
  constructor() { this.pos = []; this.nrm = []; this.col = []; }
  // Viereck mit Normal + Farbe (Windung wird automatisch passend zur Normal gedreht)
  quad(pts, n, hex) {
    const [a, b, c, d] = pts;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const arr = flip ? [a, d, c, b] : [a, b, c, d];
    const col = new THREE.Color(hex);
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const nx = n[0] / len, ny = n[1] / len, nz = n[2] / len;
    for (const p of arr) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(nx, ny, nz);
      this.col.push(col.r, col.g, col.b);
    }
  }
  // BufferGeometry (mit position + normal) einfärben und anhängen
  addGeo(geo, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position, nn = g.attributes.normal;
    const col = new THREE.Color(hex);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nrm.push(nn.getX(i), nn.getY(i), nn.getZ(i));
      this.col.push(col.r, col.g, col.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  // Quader, optional gedreht (rx, ry, rz)
  box(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    this.addGeo(g, hex);
  }
  cyl(rTop, rBot, h, seg, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, seg);
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    this.addGeo(g, hex);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// ── Karosserietypen (Seitenprofil in (z, y), Front zeigt nach +Z) ──
// sx = äußere halbe Breite der Karosserie (inkl. Rundung). Fenster sitzen knapp darüber.
const SPECS = {
  sedan: {
    W: 1.82, bevel: 0.07, sx: 0.98,
    prof: [
      [-2.18, 0.36], [2.1, 0.36], [2.3, 0.56], [2.27, 0.78], [2.12, 0.86], [1.16, 0.9], [0.98, 0.96],
      [0.46, 1.4], [0.32, 1.45], [-0.78, 1.48], [-1.0, 1.43], [-1.62, 0.99], [-2.14, 0.94], [-2.26, 0.66],
    ],
    sides: [
      [[0.86, 0.995], [0.44, 1.375], [-0.18, 1.42], [-0.22, 0.995]],
      [[-0.33, 0.995], [-0.29, 1.42], [-0.8, 1.435], [-1.3, 1.0]],
    ],
    front: { base: [0.98, 0.96], top: [0.46, 1.4], halfW: 0.76, t0: 0.12, t1: 0.92 },
    rear: { base: [-1.62, 0.99], top: [-1.0, 1.43], halfW: 0.72, t0: 0.1, t1: 0.9 },
    wheels: { r: 0.32, w: 0.24, zF: 1.38, zR: -1.38, x: 0.93 },
    trim: { frontZ: 2.3, rearZ: -2.26, bumperY: 0.33, headY: 0.77, headX: 0.6, headW: 0.34, tailY: 0.86, tailX: 0.6, tailW: 0.38, tailBar: 0.5, plateY: 0.47, mirrorY: 1.03, mirrorZ: 0.7, skirtZ: -0.02, skirtLen: 2.2, grilleY: 0.58, grilleW: 0.78 },
  },
  hatch: {
    W: 1.72, bevel: 0.065, sx: 0.925,
    prof: [
      [-1.86, 0.36], [1.9, 0.36], [2.05, 0.52], [2.06, 0.74], [1.92, 0.87], [1.04, 0.93],
      [0.86, 1.0], [0.42, 1.4], [0.26, 1.47], [-0.92, 1.54], [-1.52, 1.46], [-1.82, 1.22], [-1.9, 1.0], [-1.98, 0.62],
    ],
    sides: [
      [[0.74, 1.02], [0.36, 1.385], [-0.2, 1.43], [-0.24, 1.02]],
      [[-0.35, 1.02], [-0.31, 1.44], [-0.86, 1.485], [-1.38, 1.06]],
    ],
    front: { base: [0.86, 1.0], top: [0.42, 1.4], halfW: 0.71, t0: 0.12, t1: 0.92 },
    rear: { base: [-1.86, 1.11], top: [-1.5, 1.46], halfW: 0.67, t0: 0.08, t1: 0.9 },
    wheels: { r: 0.3, w: 0.22, zF: 1.22, zR: -1.24, x: 0.9 },
    trim: { frontZ: 2.06, rearZ: -1.98, bumperY: 0.32, headY: 0.77, headX: 0.55, headW: 0.3, tailY: 0.98, tailX: 0.6, tailW: 0.26, tailBar: 0, plateY: 0.46, mirrorY: 1.06, mirrorZ: 0.66, skirtZ: -0.02, skirtLen: 2.0, grilleY: 0.6, grilleW: 0.7 },
  },
  suv: {
    W: 1.9, bevel: 0.075, sx: 1.025,
    prof: [
      [-2.2, 0.42], [2.12, 0.42], [2.3, 0.6], [2.32, 0.86], [2.2, 1.02], [1.22, 1.06], [1.02, 1.1],
      [0.52, 1.56], [0.34, 1.62], [-0.9, 1.68], [-1.2, 1.64], [-1.78, 1.24], [-2.16, 1.14], [-2.32, 0.86], [-2.28, 0.58],
    ],
    sides: [
      [[0.88, 1.13], [0.5, 1.5], [-0.2, 1.56], [-0.24, 1.13]],
      [[-0.37, 1.13], [-0.33, 1.57], [-0.88, 1.615], [-1.42, 1.27], [-1.36, 1.13]],
    ],
    front: { base: [1.02, 1.1], top: [0.52, 1.56], halfW: 0.79, t0: 0.12, t1: 0.92 },
    rear: { base: [-1.74, 1.27], top: [-1.26, 1.62], halfW: 0.74, t0: 0.1, t1: 0.9 },
    wheels: { r: 0.37, w: 0.26, zF: 1.44, zR: -1.4, x: 0.94 },
    trim: { frontZ: 2.32, rearZ: -2.32, bumperY: 0.42, headY: 0.9, headX: 0.62, headW: 0.36, tailY: 1.08, tailX: 0.66, tailW: 0.34, tailBar: 0.55, plateY: 0.56, mirrorY: 1.2, mirrorZ: 0.76, skirtZ: -0.02, skirtLen: 2.3, grilleY: 0.72, grilleW: 0.86, rails: true, railsY: 1.7 },
  },
  van: {
    W: 1.95, bevel: 0.075, sx: 1.05,
    prof: [
      [-2.45, 0.4], [2.3, 0.4], [2.48, 0.58], [2.5, 0.9], [2.36, 1.06], [1.5, 1.12], [1.34, 1.18],
      [0.92, 1.86], [0.74, 1.94], [-1.9, 1.98], [-2.3, 1.86], [-2.44, 1.2], [-2.5, 0.8],
    ],
    sides: [
      [[1.24, 1.2], [0.88, 1.83], [0.18, 1.89], [0.14, 1.2]],
      [[-0.04, 1.22], [-0.08, 1.89], [-1.3, 1.91], [-1.3, 1.22]],
    ],
    front: { base: [1.34, 1.18], top: [0.92, 1.86], halfW: 0.82, t0: 0.06, t1: 0.94 },
    rear: { base: [-2.44, 1.2], top: [-2.3, 1.86], halfW: 0.78, t0: 0.1, t1: 0.9 },
    wheels: { r: 0.35, w: 0.25, zF: 1.55, zR: -1.55, x: 0.96 },
    trim: { frontZ: 2.5, rearZ: -2.5, bumperY: 0.42, headY: 0.95, headX: 0.66, headW: 0.36, tailY: 1.08, tailX: 0.74, tailW: 0.22, tailBar: 0, plateY: 0.56, mirrorY: 1.32, mirrorZ: 1.14, skirtZ: -0.02, skirtLen: 2.8, grilleY: 0.76, grilleW: 0.9, bigMirror: true, doorRail: true },
  },
};

// Fenster hinten an der Schräge (base = unterer Punkt, top = oberer Punkt im Profil)
function addSlopeWindow(mb, base, top, halfW, t0, t1, off, face, x0 = 0) {
  const dz = top[0] - base[0], dy = top[1] - base[1];
  let nx, ny;
  if (face === 'front') { nx = dy; ny = -dz; } else { nx = -dy; ny = dz; }
  const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
  const P = (t, sgn) => [x0 + sgn * halfW, base[1] + dy * t + ny * off, base[0] + dz * t + nx * off];
  mb.quad([P(t0, -1), P(t0, 1), P(t1, 1), P(t1, -1)], [0, ny, nx], GLASS_HEX);
}

// Ein Karosserietyp: { body, glass, dark, lights, wheelGeo, wheels[], dims }
function buildCarBundle(type) {
  const s = SPECS[type] || SPECS.sedan;
  // 1) Karosserie: Profil extrudieren und rundum mit Bevel versehen
  const shape = new THREE.Shape();
  shape.moveTo(s.prof[0][0], s.prof[0][1]);
  for (let i = 1; i < s.prof.length; i++) shape.lineTo(s.prof[i][0], s.prof[i][1]);
  shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, { depth: s.W, bevelEnabled: true, bevelThickness: s.bevel, bevelSize: s.bevel, bevelSegments: 3, steps: 1, curveSegments: 6 });
  body.translate(0, 0, -s.W / 2);
  body.rotateY(-Math.PI / 2);
  body.computeVertexNormals();

  // 2) Fenster: Seitenfenster, Frontscheibe, Heckscheibe (knapp über der Karosserie)
  const win = new MB();
  const wx = s.sx + 0.008;
  for (const sx of [1, -1]) {
    for (const poly of s.sides) {
      // Polygone mit 4 oder 5 Punkten als Fächer triangulieren (konvex)
      const pts = poly.map(([z, y]) => [sx * wx, y, z]);
      for (let i = 1; i < pts.length - 1; i++) {
        const tri = [pts[0], pts[i], pts[i + 1]];
        // als entartetes Viereck anhängen (letzter Punkt doppelt)
        win.quad([tri[0], tri[1], tri[2], tri[2]], [sx, 0, 0], GLASS_HEX);
      }
    }
  }
  addSlopeWindow(win, s.front.base, s.front.top, s.front.halfW, s.front.t0, s.front.t1, 0.035, 'front');
  addSlopeWindow(win, s.rear.base, s.rear.top, s.rear.halfW, s.rear.t0, s.rear.t1, 0.04, 'rear');
  const glassOnly = new THREE.BufferGeometry();
  glassOnly.setAttribute('position', new THREE.Float32BufferAttribute(win.pos, 3));
  glassOnly.setAttribute('normal', new THREE.Float32BufferAttribute(win.nrm, 3));
  glassOnly.computeBoundingSphere();

  // 3) Dunkle Anbauteile: Grill, Schürzen, Schweller, Spiegel, Kennzeichen, Windlauf
  const t = s.trim;
  const dark = new MB();
  dark.pos.push(...win.pos); dark.nrm.push(...win.nrm); dark.col.push(...win.col); // Fenster (dunkles Glas)
  const sx = s.sx;
  // Kühlergrill + Lufteinlässe (ragen leicht aus der gerundeten Karosserie heraus)
  dark.box(t.grilleW, 0.14, 0.08, 0, t.grilleY, t.frontZ + 0.055, 0x14161b);
  dark.box(s.W * 0.66, 0.13, 0.09, 0, t.bumperY, t.frontZ + 0.05, 0x1a1d22);
  dark.box(s.W * 0.68, 0.13, 0.09, 0, t.bumperY, t.rearZ - 0.05, 0x1a1d22);
  // Kühlergrill-Lamellen (helle Akzente)
  for (let i = -1; i <= 1; i++) dark.box(t.grilleW * 0.9, 0.018, 0.085, 0, t.grilleY + i * 0.045, t.frontZ + 0.058, 0x3a3f47);
  // Seitenschweller
  for (const sd of [-1, 1]) {
    dark.box(0.07, 0.1, t.skirtLen, sd * (sx + 0.005), t.bumperY + 0.03, t.skirtZ, 0x1b1e23);
    // Radlauf-Verbreiterungen (dunkle Bögen über den Rädern)
    for (const wz of [s.wheels.zF, s.wheels.zR]) dark.box(0.05, 0.12, s.wheels.r * 2.5, sd * (sx + 0.012), s.wheels.r * 2 + 0.06, wz, 0x1c1f24);
    // Außenspiegel: Arm + Gehäuse
    const my = t.mirrorY, mz = t.mirrorZ;
    dark.box(0.12, 0.035, 0.06, sd * (sx + 0.04), my - 0.05, mz, 0x1b1e23);
    if (t.bigMirror) dark.box(0.2, 0.17, 0.1, sd * (sx + 0.13), my, mz, 0x1e2128);
    else dark.box(0.16, 0.09, 0.1, sd * (sx + 0.1), my, mz, 0x1e2128);
  }
  // Kennzeichen vorn + hinten
  dark.box(0.5, 0.11, 0.03, 0, t.plateY, t.frontZ + 0.1, 0xe9e9e4);
  dark.box(0.5, 0.11, 0.03, 0, t.plateY + 0.1, t.rearZ - 0.085, 0xe9e9e4);
  // Scheibenwischer-Andeutung vorn (dunkler Streifen am Windlauf)
  dark.box(s.W * 0.72, 0.03, 0.07, 0, s.front.base[1] + 0.015, s.front.base[0] + 0.06, 0x15171b);
  if (t.rails) { // Dachreling beim SUV
    for (const sd of [-1, 1]) dark.box(0.06, 0.055, 2.0, sd * (s.W * 0.42), t.railsY, -0.28, 0x23272d);
  }
  if (t.doorRail) { // Schiebetür-Schiene beim Van
    for (const sd of [-1, 1]) dark.box(0.03, 0.03, 1.9, sd * (sx + 0.015), 1.16, -1.25, 0x23272d);
    // Heckklappen-Fuge
    dark.box(0.03, 1.25, 0.02, 0, 1.28, t.rearZ - 0.075, 0x2a2e34);
  }

  // 4) Lichter: Scheinwerfer + Tagfahrlicht + Blinker vorn, Rückleuchten + Blinker hinten
  const L = new MB();
  const fz = t.frontZ, rz = t.rearZ;
  for (const sd of [-1, 1]) {
    // Scheinwerfer
    L.box(t.headW, 0.1, 0.07, sd * t.headX, t.headY, fz + 0.06, 0xfff3d2);
    L.box(t.headW * 0.82, 0.032, 0.075, sd * t.headX, t.headY - 0.08, fz + 0.065, 0xffe2a0);
    // Blinker vorn
    L.box(0.08, 0.055, 0.07, sd * (sx - 0.14), t.headY - 0.06, fz - 0.02, 0xffa326);
    // Rückleuchten
    L.box(t.tailW, 0.1, 0.07, sd * t.tailX, t.tailY, rz - 0.06, 0xff2a1a);
    L.box(t.tailW * 0.9, 0.035, 0.075, sd * t.tailX, t.tailY - 0.065, rz - 0.062, 0xff4a30);
    // Blinker hinten
    L.box(0.08, 0.055, 0.07, sd * (sx - 0.14), t.tailY - 0.02, rz + 0.03, 0xffa326);
  }
  if (t.tailBar) L.box(t.tailBar, 0.045, 0.07, 0, t.tailY + 0.005, rz - 0.062, 0xff3b2a);

  // 5) Rad mit Felge, Speichen, Nabe und Bremsscheibe (Achse X, Ursprung Radmitte)
  const wr = s.wheels.r, ww = s.wheels.w;
  const wheel = new MB();
  wheel.cyl(wr, wr, ww, 18, 0, 0, 0, 0x111214, 0, 0, Math.PI / 2);                 // Reifen
  wheel.cyl(wr * 0.99, wr * 0.99, ww * 0.72, 18, 0, 0, 0, 0x191b1e, 0, 0, Math.PI / 2); // Lauffläche innen
  wheel.cyl(wr * 0.66, wr * 0.66, ww * 0.9, 16, 0, 0, 0, 0x2a2e35, 0, 0, Math.PI / 2);  // Felgenbett dunkel
  wheel.cyl(wr * 0.62, wr * 0.62, ww * 1.03, 16, 0, 0, 0, 0xc3c9d1, 0, 0, Math.PI / 2); // Felge silber
  wheel.cyl(wr * 0.22, wr * 0.22, ww * 1.14, 12, 0, 0, 0, 0x8f96a0, 0, 0, Math.PI / 2); // Nabe
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    wheel.box(ww * 1.06, wr * 0.56, wr * 0.14, 0, Math.cos(a) * wr * 0.32, Math.sin(a) * wr * 0.32, 0xd5dae1, a, 0, 0);
  }
  const wheelGeo = wheel.build();

  return {
    body, glass: glassOnly,
    dark: dark.build(), lights: L.build(), wheelGeo,
    wheels: [[-s.wheels.x, wr, s.wheels.zF], [s.wheels.x, wr, s.wheels.zF], [-s.wheels.x, wr, s.wheels.zR], [s.wheels.x, wr, s.wheels.zR]],
    dims: s,
  };
}

const BUNDLES = new Map();
function getBundle(type) {
  const key = SPECS[type] ? type : 'sedan';
  if (!BUNDLES.has(key)) BUNDLES.set(key, buildCarBundle(key));
  return BUNDLES.get(key);
}

// Standardaufruf ohne Argument (world.js, parkende Autos): Limousine, { body, glass }.
// Kompatibel: Front +Z, Räder stehen auf y = 0, Radpositionen wie in world.js (x ±0.86, z ±1.38, r 0.32).
export function makeCarGeos(type = 'sedan') {
  const b = getBundle(type);
  return { body: b.body, glass: b.glass };
}

// routes: [{ pts: [[x,z]...], cum: [0, ...], len, w }]
// nav: { ready, path(fx,fz,tx,tz) } aus nav.js (Recast) oder null
// phys: Jolt-Modul (physics.js) oder null – getroffene Autos liefert Jolt
export function createTraffic(scene, routes, rng, nav = null, phys = null) {
  const CAR_COUNT = 30;

  // Typverteilung vorab, damit jedes InstancedMesh genau die richtige Kapazität bekommt
  const typeOf = [], countByType = {}, idxInType = [];
  for (let i = 0; i < CAR_COUNT; i++) {
    const r = rng(); let acc = 0, ty = 'sedan';
    for (const k of CAR_TYPES) { acc += TYPE_WEIGHT[k]; if (r <= acc) { ty = k; break; } }
    typeOf.push(ty);
    idxInType.push(countByType[ty] || 0);
    countByType[ty] = (countByType[ty] || 0) + 1;
  }

  const bodiesMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 1.05 });
  const darkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.28, envMapIntensity: 0.85 });
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35, envMapIntensity: 0.6 });

  // Pro Typ ein InstancedMesh-Satz (Karosserie, dunkle Teile + Fenster, Lichter, Räder)
  const sets = {};
  const traffic = [];
  for (const ty of CAR_TYPES) {
    const n = countByType[ty] || 0;
    if (!n) continue;
    const b = getBundle(ty);
    const bodies = new THREE.InstancedMesh(b.body, bodiesMat, n);
    bodies.castShadow = true;
    const dark = new THREE.InstancedMesh(b.dark, darkMat, n);
    dark.castShadow = true;
    const lights = new THREE.InstancedMesh(b.lights, lightMat, n);
    const wheels = new THREE.InstancedMesh(b.wheelGeo, wheelMat, n * 4);
    wheels.castShadow = true;
    sets[ty] = { b, n, bodies, dark, lights, wheels };
    traffic.push(bodies, dark, lights, wheels);
  }
  for (const m of traffic) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }

  const cars = [];
  const usable = routes.filter((r) => r.len > 90);
  const color = new THREE.Color();
  for (let i = 0; i < CAR_COUNT; i++) {
    if (!usable.length) break;
    const ty = typeOf[i];
    const route = usable[Math.floor(rng() * usable.length)];
    const dir = rng() < 0.5 ? 1 : -1;
    const car = { route, dir, s: rng() * route.len, speed: 7.5 + rng() * 6.0, x: 0, z: 0, yaw: 0, type: ty, ti: idxInType[i] };
    cars.push(car);
    const set = sets[ty];
    if (set) {
      set.bodies.setColorAt(car.ti, color.setHex(TRAFFIC_COLORS[Math.floor(rng() * TRAFFIC_COLORS.length)]));
      if (set.bodies.instanceColor) set.bodies.instanceColor.needsUpdate = true;
    }
  }
  const carDummy = new THREE.Object3D();
  const bodyOut = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, yaw: 0 };
  const wPos = new THREE.Vector3();

  function placeCar(car, detour = null) {
    if (detour) {
      // NavMesh-Umfahrung: ein Zwischenziel auf dem Straßennetz anfahren
      const dx = detour.x - car.x, dz = detour.z - car.z, l = Math.hypot(dx, dz) || 1;
      car.yaw = Math.atan2(dx / l, dz / l);
      return;
    }
    const r = car.route;
    const s = Math.max(0, Math.min(r.len - 0.01, car.s));
    let i = 0;
    while (i < r.cum.length - 2 && r.cum[i + 1] < s) i++;
    const ax = r.pts[i][0], az = r.pts[i][1], bx = r.pts[i + 1][0], bz = r.pts[i + 1][1];
    const sl = r.cum[i + 1] - r.cum[i] || 1;
    const t = (s - r.cum[i]) / sl;
    const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
    const fx = ((bx - ax) / sl) * car.dir, fz = ((bz - az) / sl) * car.dir;
    const yaw = Math.atan2(fx, fz);
    // rechte Spur: rechts der Fahrtrichtung
    const rx = fz, rz = -fx;
    car.x = px + rx * 2.3;
    car.z = pz + rz * 2.3;
    car.yaw = yaw;
  }

  // Ausweichen: NavMesh-Pfad vom Auto zum 22 m vorausliegenden Routenpunkt. Ist der direkte Weg
  // kürzer als der NavMesh-Weg, ist die Straße frei. Sonst fährt das Auto den NavMesh-Weg.
  let navTick = 0;
  function navDetour(car) {
    if (!nav || !nav.ready || navTick++ % 24 !== 0) return null;
    const ahead = car.s + car.dir * 22;
    const r = car.route;
    const s2 = Math.max(0, Math.min(r.len - 0.01, ahead));
    let i = 0;
    while (i < r.cum.length - 2 && r.cum[i + 1] < s2) i++;
    const sl = r.cum[i + 1] - r.cum[i] || 1, t = (s2 - r.cum[i]) / sl;
    const tx = r.pts[i][0] + (r.pts[i + 1][0] - r.pts[i][0]) * t, tz = r.pts[i][1] + (r.pts[i + 1][1] - r.pts[i][1]) * t;
    const path = nav.path(car.x, car.z, tx, tz);
    if (!path || path.length < 2) return null;
    let plen = 0; for (let k = 1; k < path.length; k++) plen += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]);
    const direct = Math.hypot(tx - car.x, tz - car.z);
    if (plen > direct + 25) {
      // Umweg über das Straßennetz: nächsten NavMesh-Punkt ansteuern
      for (let k = 0; k < path.length; k++) {
        const d = Math.hypot(path[k][0] - car.x, path[k][1] - car.z);
        if (d > 6) return { x: path[k][0], z: path[k][1], px: path[k - 1][0], pz: path[k - 1][1] };
      }
      return null;
    }
    return null;
  }
  const detourState = new Map();   // Auto -> { x, z, px, pz, ttl }

  function updateTraffic(dt) {
    const simDt = Math.min(dt, 0.05);
    if (phys && phys.ready) phys.syncCars(cars, simDt, cars[0] ? cars[0].x : 0, cars[0] ? cars[0].z : 0);
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const set = sets[car.type];
      if (!set) continue;
      const thrown = phys && phys.ready && phys.carBody(car, bodyOut);
      if (!thrown) {
        let det = null;
        const st = detourState.get(car);
        if (st && st.ttl > 0) {
          st.ttl -= simDt;
          det = st;
          const dx = st.x - car.x, dz = st.z - car.z, d = Math.hypot(dx, dz);
          if (d < 2.2) { detourState.delete(car); det = null; }
          else { car.x += (dx / d) * Math.min(car.speed, 6.5) * simDt; car.z += (dz / d) * Math.min(car.speed, 6.5) * simDt; car.yaw = Math.atan2(dx / d, dz / d); }
        }
        if (!det) {
          car.s += car.speed * car.dir * simDt;
          if (car.s > car.route.len) car.s -= car.route.len;
          if (car.s < 0) car.s += car.route.len;
          placeCar(car);
          const nd = navDetour(car);
          if (nd) detourState.set(car, { ...nd, ttl: 2.2 });
        }
        carDummy.position.set(car.x, 0, car.z);
        carDummy.rotation.set(0, car.yaw, 0);
        carDummy.scale.set(1, 1, 1);
        carDummy.updateMatrix();
      } else {
        // Vom Spieler getroffen: Position und Drehung kommen aus Jolt
        car.jsYaw = bodyOut.yaw;
        carDummy.position.set(bodyOut.x, bodyOut.y, bodyOut.z);
        carDummy.quaternion.set(bodyOut.qx, bodyOut.qy, bodyOut.qz, bodyOut.qw);
        carDummy.scale.set(1, 1, 1);
        carDummy.updateMatrix();
      }
      set.bodies.setMatrixAt(car.ti, carDummy.matrix);
      set.dark.setMatrixAt(car.ti, carDummy.matrix);
      set.lights.setMatrixAt(car.ti, carDummy.matrix);
      if (!thrown) {
        for (let w = 0; w < 4; w++) {
          const [ox, oy, oz] = set.b.wheels[w];
          carDummy.position.set(car.x + ox * Math.cos(car.yaw) + oz * Math.sin(car.yaw), oy, car.z - ox * Math.sin(car.yaw) + oz * Math.cos(car.yaw));
          carDummy.rotation.set(0, car.yaw, 0);
          carDummy.updateMatrix();
          set.wheels.setMatrixAt(car.ti * 4 + w, carDummy.matrix);
        }
      } else {
        carDummy.quaternion.set(bodyOut.qx, bodyOut.qy, bodyOut.qz, bodyOut.qw);
        for (let w = 0; w < 4; w++) {
          const [ox, oy, oz] = set.b.wheels[w];
          wPos.set(ox, oy, oz).applyQuaternion(carDummy.quaternion);
          carDummy.position.set(bodyOut.x + wPos.x, bodyOut.y + wPos.y, bodyOut.z + wPos.z);
          carDummy.updateMatrix();
          set.wheels.setMatrixAt(car.ti * 4 + w, carDummy.matrix);
        }
      }
    }
    for (const m of traffic) m.instanceMatrix.needsUpdate = true;
    for (const ty of CAR_TYPES) { const s = sets[ty]; if (s && s.bodies.instanceColor) s.bodies.instanceColor.needsUpdate = true; }
  }
  updateTraffic(0);
  return { cars, updateTraffic };
}
