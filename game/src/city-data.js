// Oberpfalz Ride – Stadtplan Neumarkt i.d.OPf. rund um die Schützenstraße 8 (Start).
// Straßen, Flächen, Adressen und POIs: OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL 1.0), tools/build-neumarkt.mjs.
// Häuser: amtliches 3D-Gebäudemodell LoD2 Bayern, Dachfarben aus DOP20 (© Bayerische Vermessungsverwaltung, CC BY 4.0), tools/build-lod2.mjs.
// Nullpunkt (0,0) = Schützenstraße 8. x zeigt nach Osten, z nach Süden. Einheit: Meter.
// Kompaktformat: Zeilen mit ~ getrennt, Grundrisse als Delta-Kette. Entpackt wird in world-util.js (decodeCity).
import { RAW_ROADS } from './city-roads.js';
import { RAW_AREAS } from './city-areas.js';
import { RAW_POIS, RAW_RAILS, RAW_WATERS } from './city-pois.js';
import { RAW_ADDRS } from './city-addrs.js';
import { RAW_LOD_A } from './city-blds-a.js';
import { RAW_LOD_B } from './city-blds-b.js';
import { RAW_LOD_C } from './city-blds-c.js';
import { RAW_LOD_D } from './city-blds-d.js';
import { RAW_LOD_E } from './city-blds-e.js';
import { RAW_LOD_F } from './city-blds-f.js';
import { LANDMARKS } from './city-landmarks.js';
// Reihenfolge der Grundrisse (Delta-Kette): roads, Häuser (A–F), areas, rails, waters.
export const RAW = {
  lat0: 49.2755789, lon0: 11.4582471,
  roads: RAW_ROADS,
  lod: RAW_LOD_A.concat(RAW_LOD_B, RAW_LOD_C, RAW_LOD_D, RAW_LOD_E, RAW_LOD_F),
  areas: RAW_AREAS,
  addrs: RAW_ADDRS,
  pois: RAW_POIS,
  rails: RAW_RAILS,
  waters: RAW_WATERS,
  landmarks: LANDMARKS,
};
