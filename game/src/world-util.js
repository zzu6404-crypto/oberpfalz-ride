// Oberpfalz Ride – Grundwerte und Geometrie-Hilfen der Stadt Neumarkt.
// Spielgrenze = Korridor Bahnhof – Altstadt – NeuerMarkt (Datenregion tools: x -600..640, z -1010..640)
export const LIMIT = { xMin: -590, xMax: 630, zMin: -1000, zMax: 630 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Abstand von Punkt (px,pz) zur Strecke (ax,az)–(bx,bz).
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-9) return Math.hypot(px - ax, pz - az);
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

// Punkt auf einer Strecke in der Nähe von (px,pz): Anteil t und Abstand.
export function segProject(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  const x = ax + dx * t, z = az + dz * t;
  return { t, x, z, d: Math.hypot(px - x, pz - z) };
}

// ── Stadtplan entpacken (Format aus tools/build-neumarkt.mjs und tools/build-lod2.mjs) ──
const A36 = '0123456789abcdefghijklmnopqrstuvwxyz';
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function unzz(z) { return z & 1 ? -(z + 1) / 2 : z / 2; }
const BK = { h: 'house', b: 'block', w: 'works', g: 'garage', c: 'church', t: 'town', u: 'tower', p: 'public' };
const AK = { p: 'park', f: 'forest', g: 'green', s: 'sport', c: 'cemetery', l: 'field', k: 'parking', w: 'water' };
const PK = { s: 'sehen', e: 'essen', l: 'laden', p: 'park', h: 'hotel', b: 'bahnhof', u: 'bus' };
const WK = { c: 'canal', s: 'stream', r: 'river' };
const STK = { h: 'house', m: 'block', c: 'works', s: 'garage', k: 'church' };
export function decodeCity(raw) {
  let cx = 0, cz = 0;
  const read2 = (s, st) => {
    const ch = s.charCodeAt(st.i);
    if (ch === 64) { const v = (A64.indexOf(s[st.i + 1]) << 6) | A64.indexOf(s[st.i + 2]); st.i += 3; return v; }
    if (ch === 35) { const v = (A64.indexOf(s[st.i + 1]) << 12) | (A64.indexOf(s[st.i + 2]) << 6) | A64.indexOf(s[st.i + 3]); st.i += 4; return v; }
    return A36.indexOf(s[st.i++]);
  };
  const decPoly = (s) => {
    const st = { i: 0 };
    const read = () => {
      const ch = s.charCodeAt(st.i);
      if (ch === 64) { const v = (A64.indexOf(s[st.i + 1]) << 6) | A64.indexOf(s[st.i + 2]); st.i += 3; return v; }
      return A36.indexOf(s[st.i++]);
    };
    cx += unzz(read()); cz += unzz(read());
    const out = [[cx, cz]];
    let x = cx, z = cz;
    while (st.i < s.length) { x += unzz(read()); z += unzz(read()); out.push([x, z]); }
    return out;
  };
  const roads = raw.roads.map((row) => { const r = row.split('~'); return { n: r[0], w: +r[1], c: +r[2], p: decPoly(r[3]) }; });
  // Echte Häuser (LoD2): gemeinsamer Cursor x, y, z in Dezimetern.
  let lx = 0, ly = 0, lz = 0;
  const dec3 = (s) => {
    const st = { i: 0 };
    const rd = () => { const ch = s.charCodeAt(st.i); if (ch === 64) { const v = (A64.indexOf(s[st.i + 1]) << 6) | A64.indexOf(s[st.i + 2]); st.i += 3; return v; } if (ch === 35) { const v = (A64.indexOf(s[st.i + 1]) << 12) | (A64.indexOf(s[st.i + 2]) << 6) | A64.indexOf(s[st.i + 3]); st.i += 4; return v; } return A36.indexOf(s[st.i++]); };
    lx += unzz(rd()); ly += unzz(rd()); lz += unzz(rd());
    const out = [[lx / 10, ly / 10, lz / 10]];
    while (st.i < s.length) { lx += unzz(rd()); ly += unzz(rd()); lz += unzz(rd()); out.push([lx / 10, ly / 10, lz / 10]); }
    return out;
  };
  const decFoot = (s) => {
    const st = { i: 0 };
    const rd = () => { const ch = s.charCodeAt(st.i); if (ch === 64) { const v = (A64.indexOf(s[st.i + 1]) << 6) | A64.indexOf(s[st.i + 2]); st.i += 3; return v; } if (ch === 35) { const v = (A64.indexOf(s[st.i + 1]) << 12) | (A64.indexOf(s[st.i + 2]) << 6) | A64.indexOf(s[st.i + 3]); st.i += 4; return v; } return A36.indexOf(s[st.i++]); };
    lx += unzz(rd()); lz += unzz(rd());
    const out = [[lx / 10, lz / 10]];
    while (st.i < s.length) { lx += unzz(rd()); lz += unzz(rd()); out.push([lx / 10, lz / 10]); }
    return out;
  };
  const blds = raw.lod
    ? raw.lod.map((row) => {
      const r = row.split('~'), code = r[0];
      return {
        st: code[0], col: parseInt(code.slice(1, 7), 16), rcol: parseInt(code.slice(7, 13), 16),
        n: '', a: r[1] || '', walls: r[2].split(';').map(dec3), roofs: r[3].split(';').map(dec3),
        p: decFoot(r[4]), k: STK[code[0]] || 'house',
      };
    })
    : (raw.blds || []).map((row) => { const r = row.split('~'); const b = { p: decPoly(r[0]), h: +r[1], k: BK[r[2]] || 'house' }; if (r[3]) b.n = r[3]; return b; });
  const areas = raw.areas.map((row) => { const r = row.split('~'); const a = { k: AK[r[0]] || 'park', p: decPoly(r[2]) }; if (r[1]) a.n = r[1]; return a; });
  const rails = raw.rails.map(decPoly);
  const waters = raw.waters.map((row) => { const r = row.split('~'); return { k: WK[r[0]] || 'stream', n: r[1], p: decPoly(r[2]) }; });
  const addrs = [];
  for (const [street, list] of Object.entries(raw.addrs)) for (const item of list.split(';')) { const a = item.split(','); addrs.push([+a[0], +a[1], street, a[2]]); }
  const pois = raw.pois.map((row) => { const r = row.split('~'); return { x: +r[0], z: +r[1], k: PK[r[2]] || 'sehen', n: r[3] }; });
  return { lat0: raw.lat0, lon0: raw.lon0, roads, blds, areas, addrs, pois, places: [], rails, waters, landmarks: raw.landmarks || [] };
}
