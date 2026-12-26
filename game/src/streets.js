// Oberpfalz Ride – Straßennamen und Hausnummern aus dem Neumarkt-Stadtplan.
// Quelle: OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0), siehe city-data.js.
import { CITY } from './world.js';
import { segDist } from './world-util.js';

const SEGS = [];
for (const r of CITY.roads) {
  if (!r.n) continue;
  for (let i = 1; i < r.p.length; i++) SEGS.push([r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1], r.n]);
}

// Nächste benannte Straße zu einem Punkt.
export function streetAt(x, z) {
  let name = 'Schützenstraße', bd = Infinity;
  for (const s of SEGS) {
    const d = segDist(x, z, s[0], s[1], s[2], s[3]);
    if (d < bd) { bd = d; name = s[4]; }
  }
  return { name, dist: bd };
}

// Aktuelle Adresse: nächster Hauseingang aus OSM, sonst nur der Straßenname.
export function addressAt(x, z) {
  let best = null, bd = 26;
  for (const a of CITY.addrs) {
    const d = Math.hypot(a[0] - x, a[1] - z);
    if (d < bd) { bd = d; best = a; }
  }
  if (best) return { name: best[2], num: best[3], exact: true };
  const st = streetAt(x, z);
  return { name: st.name, num: '', exact: false };
}

export function formatAddress(ad) {
  return ad.num ? `${ad.name} ${ad.num}` : ad.name;
}
