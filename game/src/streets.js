// Oberpfalz Ride – Straßennamen und Hausnummern für HUD, Minimap und Stadtkarte.
// Senkrechte Straßen laufen Nord–Süd bei x = roadCoord(i), waagerechte West–Ost bei z = roadCoord(j).
import { ROAD_CENTERS } from './world-util.js';

export const STREETS_V = [
  'Donaustaufer Weg', 'Wutzlhofener Straße', 'Prüfeninger Straße', 'Kumpfmühler Straße', 'Von-der-Tann-Straße',
  'Ludwigstraße', 'Maximilianstraße', 'Schützenstraße', 'Ostengasse', 'Landshuter Straße',
  'Isarstraße', 'Innstraße', 'Weidener Straße', 'Amberger Straße', 'Hafenstraße',
];
export const STREETS_H = [
  'Erhardigasse', 'St.-Peters-Weg', 'Wahlenstraße', 'Gesandtenstraße', 'Residenzstraße',
  'Domplatz', 'Schwanenplatz', 'Marktplatz', 'Neupfarrplatz', 'Dachauplatz',
  'Straubinger Straße', 'Passauer Straße', 'Deggendorfer Straße', 'Kelheimer Straße', 'Uferstraße',
];

function nearestIndex(v) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < ROAD_CENTERS.length; i++) {
    const d = Math.abs(v - ROAD_CENTERS[i]);
    if (d < bd) { bd = d; best = i; }
  }
  return [best, bd];
}

// Nächste Straße zu einem Punkt.
export function streetAt(x, z) {
  const [iv, dv] = nearestIndex(x);
  const [ih, dh] = nearestIndex(z);
  if (dv <= dh) return { axis: 'v', index: iv, name: STREETS_V[iv], lat: x - ROAD_CENTERS[iv], dist: dv, along: z };
  return { axis: 'h', index: ih, name: STREETS_H[ih], lat: z - ROAD_CENTERS[ih], dist: dh, along: x };
}

// Hausnummer wächst von der Stadtmitte nach außen. Eine Straßenseite hat gerade, die andere ungerade Nummern.
export function houseNumberAt(along, lat) {
  const base = 2 * (1 + Math.floor(Math.abs(along) / 20));
  return lat >= 0 ? base : base - 1;
}

// Aktuelle Adresse: Straße + Hausnummer, z. B. "Schützenstraße 8".
export function addressAt(x, z) {
  const st = streetAt(x, z);
  return { name: st.name, num: houseNumberAt(st.along, st.lat), axis: st.axis, index: st.index, dist: st.dist };
}
