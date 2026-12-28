// Echte Häuser der Schützenstraße in Neumarkt i.d.OPf. – Vorlage: 20 Fotos von Wikimedia Commons
// („Schützenstraße – Neumarkt 001–020“, DALIBRI, CC BY-SA 4.0, 26.04.2020; siehe fotos/ref/schuetzenstrasse-commons).
// Die Fotos sind nur Vorlage: jede Fassade wird weiter in Code gezeichnet (building-look.js).
// Wo eine Hausnummer im Foto lesbar ist, steht sie in der Quelle; sonst ist die Zuordnung über die
// Reihenfolge erschlossen und unten mit „vermutlich“ vermerkt.
//
// Felder: wall = Wandfarbe, roof = Dachfarbe, frame = Fensterrahmen, door = Haustür,
// roller = Rollladenfarbe (null = keine), rollerStripe = [Farbe A, Farbe B] für gestreifte Rollos,
// shutters = Fensterläden-Farbe (meist null, Rollläden sind üblich), base/baseStyle/baseH = Sockel,
// band = Friesband-Farbe, wallKlinker = ganze Wand Klinker, doorKind = 'glassdoor' | 'wooddoor',
// balcony = 1 erlaubt einen Balkon (0 = keiner), shop = false (keine Ladenfront), solar/dish/dormers = Extras.

const css = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');

export const HOUSE_LOOKS = {
  // ── Westseite, von Südwest (Stephanstraße) nach Nordost (Bahnhofstraße) ──
  // 22: Foto 002 – rosafarbenes Haus mit gelber Holztür „22“ (Nummer an der Tür lesbar).
  'Schützenstraße 22 Stephanstraße 19': {
    wall: 0xe7a9ad, roof: 0x9c4a34, frame: '#f4f2ec', door: 0xc8932e, base: 0x9d9a94,
    roller: '#efede7', rollerDrop: 0.35, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 22 als Kurzform (falls Adresse ohne Stephanstraße-Zusatz kommt)
  'Schützenstraße 22': {
    wall: 0xe7a9ad, roof: 0x9c4a34, frame: '#f4f2ec', door: 0xc8932e, base: 0x9d9a94,
    roller: '#efede7', rollerDrop: 0.35, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 21: Foto 001/002 – vermutlich das taupe/graubraune Haus neben dem Eckhaus, rote Ziegel, weiße Tür.
  'Schützenstraße 21': {
    wall: 0xc9b9a4, roof: 0x9a4a34, frame: '#f2f0eb', door: 0xf0eee8, base: 0x9d9a94,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 20: Fotos 002/003 – hellblau-weißes Haus „20“ mit Solar und Sat-Schüssel, grau-blaue Bänder,
  // anthrazitfarbene Tür, Holzfenster, Rollläden (Nummer im Foto lesbar).
  'Schützenstraße 20': {
    wall: 0xd6e4ec, roof: 0x4a4642, frame: '#7a5a3a', door: 0x3a3f45, base: 0x9aa3a8, baseH: 0.5,
    band: 0x8fa1ad, roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false,
    solar: true, dish: true, chim: 0x757a80,
  },
  // 19: Foto 004 – dunkelbraunes Klinkerhaus mit Giebel, Balkon mit Kugelleuchten, brauner Klinkersockel.
  'Schützenstraße 19': {
    wall: 0x6a5346, roof: 0x4e403a, frame: '#ece8e0', door: 0x3d2a1d, base: 0x53413a, baseStyle: 'klinker', baseH: 0.8,
    roller: '#e6e2d8', rollerDrop: 0.35, balcony: 1, shop: false, wallKlinker: true, chim: 0x5c4a40,
  },
  // 18: Fotos 004/005 – ockerfarbenes Haus mit braun gefliestem Erdgeschoss, weiße Fenster, Giebel.
  'Schützenstraße 18': {
    wall: 0xd7a64f, roof: 0x8f4b38, frame: '#f2f0eb', door: 0x5a3c26, base: 0x7a5136, baseStyle: 'klinker', baseH: 0.8,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 17: Foto 005 – cremefarbenes Giebelhaus „17“, weiße Fenster und Rollos, graue Tür, Klinkersockel (Nummer lesbar).
  'Schützenstraße 17': {
    wall: 0xefe4cc, roof: 0x8a4a38, frame: '#f2f0eb', door: 0x7d8287, base: 0x8a5a3e, baseStyle: 'klinker', baseH: 0.7,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 16: Foto 006 – rosafarbenes Giebelhaus „16“ mit gelb-orange Klinker-Erdgeschoss, graue Tür (Nummer an der Tür).
  'Schützenstraße 16': {
    wall: 0xecc7c2, roof: 0x5c4a42, frame: '#f2f0eb', door: 0x878b8e, base: 0xc9834a, baseStyle: 'klinker', baseH: 0.85,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 15: Foto 006 – hellblau-weißes Längshaus, weiße Fenster und Rollos, braune Holztüren,
  // gelb-orange Klinkersockel, rotes Dach mit Sat-Schüssel.
  'Schützenstraße 15': {
    wall: 0xd3e2e6, roof: 0xa04e36, frame: '#f2f0eb', door: 0x5a3c26, base: 0xc9834a, baseStyle: 'klinker', baseH: 0.75,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, dish: true, chim: 0x8a7f74,
  },
  // 14: Fotos 006/007 – creme-gelbes Haus mit grüner Haustür, weiße Fenster und Rollos.
  'Schützenstraße 14': {
    wall: 0xefe6c4, roof: 0x8f4b38, frame: '#f2f0ea', door: 0x3f5f3a, base: 0xc9c2b2, baseH: 0.45,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 13: Fotos 007/008 – weißes Haus „13“ mit grauen Fenstern und grauer Tür, helle Rollos (Nummer lesbar).
  'Schützenstraße 13': {
    wall: 0xf1efea, roof: 0x5a5652, frame: '#8b9197', door: 0x7c8287, base: 0x9d9b96, baseH: 0.45,
    roller: '#dcdad4', rollerDrop: 0.35, balcony: 0, shop: false, chim: 0x8a8378,
  },
  // 12/12a: Foto 009 – helllila/rosa Haus „12“, dunkelbraune Fenster, grün-weiß gestreifte Rollos,
  // graue Doppel-Glastür, braunes Dach mit Sat-Schüssel (Nummer lesbar).
  'Schützenstraße 12,12a': {
    wall: 0xdccbd6, roof: 0x5f4636, frame: '#4a3528', door: 0x8d9094, base: 0x9d9a94, baseH: 0.45,
    roller: '#e6e6e0', rollerStripe: ['#5c8a56', '#eef0e8'], rollerDrop: 0.3, doorKind: 'glassdoor',
    balcony: 0, shop: false, dish: true, chim: 0x7a6a5c,
  },
  // 11: Foto 011 – großes orange-rotes Altgebäude in Sanierung, Sandstein-Sockel, weiße Fenster, Holztür.
  'Schützenstraße 11': {
    wall: 0xc8603d, roof: 0x4a423e, frame: '#f2f0eb', door: 0x6b4a2c, base: 0xa9a293, baseStyle: 'stone', baseH: 0.9,
    roller: '#e6e2d8', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 9: Foto 016 – langes Reihenhaus „9“, helllila/rosa-grau, weißer Fliesen-Sockel, weiße Fenster mit
  // hellgrauen Rollos, dunkelbraune Holztür, rotes Dach mit dunkler Gaube (Nummer an der Tür).
  'Schützenstraße 9': {
    wall: 0xd8ccd2, roof: 0x9a4a34, frame: '#f2f0eb', door: 0x3d2a1d, base: 0xeae8e2, baseStyle: 'tiles', baseH: 1.2,
    roller: '#e9e8e3', rollerDrop: 0.35, balcony: 0, shop: false, dormers: 1, chim: 0x8a7f74,
  },
  // 8: Fotos 012/016/018 – hellrosa-weißes Haus, weiße Rollos, rotes Dach, dunkelbraune Holztür.
  'Schützenstraße 8': {
    wall: 0xe9b9bd, roof: 0x9a4a35, frame: '#f2f0eb', door: 0x3d2a1d, base: 0xe6e2da, baseH: 0.45,
    roller: '#eceae4', rollerDrop: 0.35, balcony: 0, shop: false, dormers: 1, chim: 0x8a7f74,
  },
  // 6: Foto 017 – weißes/hellgraues Reihenhaus mit rotbraunem Ziegeldach, weißen Fenstern und Rollos,
  // weißer Tür mit Glas, Eingangsstufen.
  'Schützenstraße 6': {
    wall: 0xeceae4, roof: 0x8a4a38, frame: '#f2f0ea', door: 0xe6e3dc, base: 0x9c9a94, baseH: 0.45,
    roller: '#e9e8e3', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 5: Foto 017/018 – weißes Reihenhaus mit rotbraunem Dach, weiße Tür mit Glas (vermutlich).
  'Schützenstraße 5': {
    wall: 0xefede7, roof: 0x8f4c39, frame: '#f4f2ec', door: 0xe2dfd8, base: 0x9c9a95, baseH: 0.45,
    roller: '#e9e8e3', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a7f74,
  },
  // 4: Foto 019 – hellblau-graues Haus mit grünem Rollo, weiße Fenster.
  'Schützenstraße 4': {
    wall: 0xc2ccce, roof: 0x5a4c46, frame: '#f1efe9', door: 0x7a7f83, base: 0x9a9892, baseH: 0.45,
    roller: '#54734f', rollerDrop: 0.4, balcony: 0, shop: false, chim: 0x8a8378,
  },
  // 3: Foto 019 – weißes Haus mit grünen Rollos, graue Fenster und Tür.
  'Schützenstraße 3': {
    wall: 0xf0eee7, roof: 0x8a4a38, frame: '#f4f2ee', door: 0x5a5f63, base: 0x9c9a94, baseH: 0.45,
    roller: '#4f6b4a', rollerDrop: 0.3, balcony: 0, shop: false, chim: 0x8a8378,
  },
  // 2: Foto 019/020 – creme-beiges Haus mit weißen Rollos und dunkelbrauner Tür.
  'Schützenstraße 2': {
    wall: 0xe7d9b9, roof: 0x4a4642, frame: '#efede6', door: 0x3d2a1d, base: 0x9a968e, baseH: 0.45,
    roller: '#eeece6', rollerDrop: 0.35, balcony: 0, shop: false, chim: 0x8a8378,
  },
  // ── Ostseite ──
  // 29: Foto 013 – großes orange-rotes Haus mit drei weißen Gauben, weiße Rollos, grauer Sockel.
  'Schützenstraße 29': {
    wall: 0xc8643f, roof: 0x8a4a38, frame: '#f2f0eb', door: 0x5a3c26, base: 0x9a9892, baseStyle: 'plaster', baseH: 0.9,
    roller: '#efede7', rollerDrop: 0.3, balcony: 0, shop: false, dormers: 3, chim: 0x8a7f74,
  },
  // ── Ecken Gartenstraße / Schützenstraße ──
  // Gartenstraße 12: Foto 014 – cremebeige, rauer Putz, rotes Walmdach, braune Fenster, blaue Straßenschilder.
  'Gartenstraße 12': {
    wall: 0xeadfc4, roof: 0x9a4a34, frame: '#6b4a2c', door: 0x5a3c26, base: 0xb3aa98, baseH: 0.55,
    roller: null, balcony: 0, shop: false, chim: 0x8a7f74,
  },
};

// Adresse → Regel. Probiert die volle Adresse und dann schrittweise kürzere Formen
// (z. B. „Schützenstraße 22 Stephanstraße 19“ → „Schützenstraße 22“).
export function houseLook(addr) {
  if (addr == null) return null;
  const full = String(addr).trim().replace(/\s+/g, ' ');
  if (HOUSE_LOOKS[full]) return HOUSE_LOOKS[full];
  // „12/12a“ → „12,12a“ und umgekehrt
  const swapped = full.replace(/(\d+)\/(\d+[a-z]?)$/i, '$1,$2').replace(/(\d+),(\d+[a-z]?)$/i, '$1/$2');
  if (HOUSE_LOOKS[swapped]) return HOUSE_LOOKS[swapped];
  // Zweite Adresse abschneiden (z. B. „… 22 Stephanstraße 19“)
  const m = /^([A-ZÄÖÜ][a-zäöüß]+straße\s+\d+[a-z]?(?:,\s*\d+[a-z]?)?)\s+[A-ZÄÖÜ]/.exec(full);
  if (m && HOUSE_LOOKS[m[1]]) return HOUSE_LOOKS[m[1]];
  return null;
}

// Überträgt die Foto-Angaben auf das Look-Objekt (siehe building-look.js / building-model.js / facade-layout.js).
export function applyHouseLook(look, spec) {
  if (!look || !spec) return look;
  if (spec.frame != null) look.frameCol = spec.frame;
  if (spec.door != null) look.doorCol2 = spec.door;
  if (spec.doorKind) look.doorKind = spec.doorKind;
  if (spec.shutters === null) look.shutters = false;
  else if (typeof spec.shutters === 'string') { look.shutters = true; look.shutterCol = spec.shutters; }
  if (spec.roller === null) look.rollerWin = false;
  else if (spec.roller != null) { look.rollerWin = true; look.rollerTone = spec.roller; }
  if (spec.rollerStripe) look.rollerStripe = spec.rollerStripe;
  if (spec.rollerDrop != null) look.rollerDrop = spec.rollerDrop;
  if (spec.balcony != null) { look.balcony = spec.balcony; look.balcFloors = 1; }
  if (spec.shop === false) { look.shop = false; look.awning = false; look.shopName = null; look.shopCat = null; }
  if (spec.chim === null) look.chimney = false;
  else if (spec.chim != null) { look.chimney = true; look.chimCol = spec.chim; }
  look.baseCol = spec.base != null ? spec.base : null;
  look.baseStyle = spec.baseStyle || 'plaster';
  look.baseH = spec.baseH != null ? spec.baseH : 0.42;
  look.bandCol = spec.band != null ? spec.band : null;
  look.wallKlinker = !!spec.wallKlinker;
  look.solar = !!spec.solar;
  look.dish = !!spec.dish;
  look.dormers = spec.dormers || 0;
  look.dormerWall = spec.dormerWall != null ? spec.dormerWall : null;
  look.streetSpec = true;
  return look;
}

export { css as cssColor };
