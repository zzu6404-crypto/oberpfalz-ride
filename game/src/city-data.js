// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).
// Erzeugt aus OpenStreetMap-Daten mit tools/build-neumarkt.mjs. Kartendaten © OpenStreetMap-Mitwirkende (ODbL 1.0).
// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.
// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).
import { RAW_ROADS } from './city-roads.js';
import { RAW_AREAS } from './city-areas.js';
import { RAW_POIS, RAW_RAILS, RAW_WATERS } from './city-pois.js';
import { RAW_ADDRS } from './city-addrs.js';
import { RAW_BLDS_A } from './city-blds-a.js';
import { RAW_BLDS_B } from './city-blds-b.js';
// Reihenfolge der Grundrisse (Delta-Kette): roads, blds (A, B), areas, rails, waters.
export const RAW = {
  lat0: 49.2755789, lon0: 11.4582471,
  roads: RAW_ROADS,
  blds: RAW_BLDS_A.concat(RAW_BLDS_B),
  areas: RAW_AREAS,
  addrs: RAW_ADDRS,
  pois: RAW_POIS,
  rails: RAW_RAILS,
  waters: RAW_WATERS,
};
