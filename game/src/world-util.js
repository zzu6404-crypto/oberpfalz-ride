// Oberpfalz Ride – Grundwerte und Hilfsfunktionen der Stadt.
export const GRID = { N: 15, PITCH: 90, ROAD_HALF: 9, BLOCK_HALF: 36 };
export const WORLD_HALF = ((GRID.N - 1) / 2) * GRID.PITCH + GRID.ROAD_HALF; // 639
export const LIMIT = { xMin: -632, xMax: 632, zMin: -632, zMax: 624 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const roadCoord = (i) => (i - (GRID.N - 1) / 2) * GRID.PITCH;
export const blockCenter = (b) => (b - (GRID.N - 1) / 2 + 0.5) * GRID.PITCH;
export const ROAD_CENTERS = Array.from({ length: GRID.N }, (_, i) => roadCoord(i));

// Liegt der Punkt auf Asphalt? (Straßen laufen als Band um jede Rasterlinie)
export function isOnRoad(x, z) {
  const half = GRID.ROAD_HALF + 0.8;
  for (const rc of ROAD_CENTERS) {
    if (Math.abs(x - rc) <= half || Math.abs(z - rc) <= half) return true;
  }
  return false;
}

export function districtOf(x, z) {
  if (z > 270) return 'Donau-Hafen';
  if (x > 180 && z < -150) return 'Weiden';
  if (x < -180 && z < -150) return 'Amberg';
  if (x > 150 && z > -150 && z <= 270) return 'Naabpark';
  if (Math.abs(x) <= 180 && Math.abs(z) <= 200) return 'Regensburg Altstadt';
  return 'Stadtviertel';
}
