# Schützenstraße – echte Häuser und Optik-Modus (Version 5.1.0)

Datum: 28.12.2026
Umsetzung: `game/src/house-looks.js` (Daten), `game/src/building-look.js` (Fassaden zeichnen),
`game/src/building-model.js` (Dach-Extras), `game/src/facade-layout.js` (Türen),
`game/src/timecycle.js`, `world-atmo.js`, `world.js`, `post-gta.js`, `main.js`, `ui.js`, `controls.js` (Optik).

## Vorlage (frei, mit Quellenangabe)

Alle 20 Fotos „Schützenstraße – Neumarkt 001–020“ von **DALIBRI**, Lizenz **CC BY-SA 4.0**,
aufgenommen am **26.04.2020**, liegen in `fotos/ref/schuetzenstrasse-commons/001.jpg` bis `020.jpg`.
Die Fotos sind **nur Vorlage**. Kein Foto wird als Textur benutzt; alle Fassaden werden weiter in
Code gezeichnet. Grundriss, Höhen und Dachformen kommen aus LoD2 Bayern (unverändert).

Blickrichtung der Fotos: Südwest (Ecke Stephanstraße) → Nordost (Richtung Bahnhofstraße).

## Häuser, Farben und was belegt ist

„Nummer lesbar“ = die Hausnummer ist auf dem Foto an Tür oder Wand zu sehen.
„vermutlich“ = Nummer nicht lesbar, Zuordnung über die Reihenfolge der Fotos und den Grundriss.

| Adresse | Foto(s) | Wand / Dach | Besonderheiten in Code | Beleg |
|---|---|---|---|---|
| Schützenstraße 22 (Ecke Stephanstraße 19) | 002 | rosa / rotbraun | gelbe Holztür, heller Sockel | Nummer an Tür lesbar |
| Schützenstraße 21 | 001, 002 | taupe-graubraun / rot | helle Tür, rote Ziegel | vermutlich |
| Schützenstraße 20 | 002, 003 | hellblau-weiß / anthrazit | grau-blaue Bänder, dunkle Tür, Solar (2×3 Module), Sat-Schüssel | Nummer im Foto lesbar |
| Schützenstraße 19 | 004 | dunkelbrauner Klinker / dunkelbraun | ganze Wand Klinker, Klinkersockel, Balkon, helle Rahmen | Nummer im Foto lesbar |
| Schützenstraße 18 | 004, 005 | ocker / rotbraun | brauner Klinkersockel, weiße Rahmen | Nummer im Foto lesbar |
| Schützenstraße 17 | 005 | creme / rotbraun | Klinkersockel, graue Tür | Nummer im Foto lesbar |
| Schützenstraße 16 | 006 | rosa / dunkelbraun | gelb-orange Klinkerzone im Erdgeschoss, graue Tür | Nummer an Tür lesbar |
| Schützenstraße 15 | 006 | hellblau-weiß / rot | gelb-orange Klinkerzone, braune Türen, Sat-Schüssel | vermutlich (Reihe) |
| Schützenstraße 14 | 006, 007 | creme-gelb / rotbraun | grüne Haustür | Nummer lesbar |
| Schützenstraße 13 | 007, 008 | weiß / grau | graue Fenster und Tür, helle Rollos | Nummer lesbar |
| Schützenstraße 12, 12a | 009 | helllila-rosa / braun | dunkelbraune Fenster, grün-weiß gestreifte Rollos, graue Glastür, Sat-Schüssel | Nummer lesbar |
| Schützenstraße 11 | 011 | orange-rot / dunkelgrau | Sandstein-Sockel, Holztür | Nummer lesbar |
| Schützenstraße 9 | 016 | helllila-grau / rot | weißer Fliesen-Sockel (1,2 m), dunkelbraune Holztür, eine Gaube | Nummer an Tür lesbar |
| Schützenstraße 8 | 012, 016, 018 | hellrosa / rot | helle Rollos, dunkelbraune Holztür, eine Gaube | vermutlich (Startbild) |
| Schützenstraße 6 | 017 | weiß-grau / rotbraun | weiße Tür mit Glas | vermutlich |
| Schützenstraße 5 | 017, 018 | weiß / rotbraun | weiße Tür mit Glas | vermutlich |
| Schützenstraße 4 | 019 | hellblau-grau / graubraun | grüne Rollos | vermutlich |
| Schützenstraße 3 | 019 | weiß / rotbraun | grüne Rollos, graue Tür | vermutlich |
| Schützenstraße 2 | 019, 020 | creme-beige / anthrazit | helle Rollos, dunkelbraune Tür | vermutlich |
| Schützenstraße 29 (Ostseite) | 013 | orange-rot / rot | drei weiße Gauben, grauer Sockel | vermutlich |
| Gartenstraße 12 (Ecke) | 014 | cremebeige / rotes Walmdach | braune Fenster, rauer Putz | vermutlich |

**Nicht belegt / bewusst offen:**

- Häuser der Schützenstraße, die auf keinem der 20 Fotos sicher zu sehen sind (z. B. Lücken oder
  Rückseiten), behalten ihre bisherige Farbe aus `house-colors.js` bzw. Luftbild/LoD2. Die Liste
  oben umfasst die 20 Adressen der Schützenstraße sowie Gartenstraße 12; alle anderen Häuser der
  Stadt sind unverändert.
- Fensteranzahl, Fensterlage und Geschosszahl kommen weiter aus dem Fassadenraster
  (`facade-layout.js`), nicht aus den Fotos. Die Fotos bestimmen Farbe, Rahmen, Rollo, Tür,
  Sockel, Bänder und Extras.
- Die Zuordnung Foto → Hausnummer ist bei den mit „vermutlich“ markierten Häusern über die
  Reihenfolge erschlossen, nicht an einer lesbaren Nummer abgelesen.
- Schornsteine und Dachrinnen zeichnet weiter der bestehende Code; sie sind nicht Foto für Foto
  nachgebaut.
- Balkon gibt es nur bei Nummer 19 (Foto zeigt Kugelleuchten, in Code ein einfacher Balkon).

## Optik-Modi „Echt“ und „GTA-Stil“

- Umschalten: **Taste G** oder im **Pause-Menü** die Zeile „Optik (Echt / GTA-Stil)“.
- Die **N-Taste** schaltet in beiden Modi Tag → Abend → Nacht → Regen (Reihenfolge: Abend, Mittag,
  Nacht, Regen wie bisher, Start Abend).
- **Echt:** Sättigung 1,0, Kontrast 1,02, keine Vignette, kein Filmkorn, kein Farbstich, keine
  chromatische Aberration, keine Linsenverzerrung, kein Flare, keine Lichtstreifen, kein Bloom.
  Klarer blauer Himmel bei Tag, Abend und Nacht; Straße trocken (Nässe 0). Nur bei **Regen**:
  bedeckter grau-blauer Himmel, nasse Straße, Regenfälle, Planar-Spiegelung an.
- **GTA-Stil:** unverändert der bisherige Look (Sättigung, Vignette, Korn, Flare, Streifen,
  chromatische Aberration, Bloom, Pfützen).
- Gespeichert in `localStorage` (`oberpfalzride.look.v1`); `?look=echt` oder `?look=gta` setzt den
  Modus beim Start.
- Alte Tastenbelegung: War G früher zusammen mit V die Garage, wird beim Laden eines alten
  Spielstands G automatisch zur Optik-Taste, V bleibt Garage.

## Prüfung

- `npm run build` – erfolgreich (Vite 8.4.6).
- `node tools/check-city.mjs` – alle statischen Prüfungen bestanden.
- Node-Test: alle 21 Foto-Adressen bekommen ihre Spec (`streetSpec` ja), Werte für Echt-Tag:
  sat 1, con 1,02, vig/grain/ca/dist/flare/streak 0, wet 0, photo weiß; Echt-Regen: wet 0,85,
  rain 1, grau-blauer Himmel; Echt-Nacht: Lampen und Fenster an, kein Korn.
- Browser (Cloud-Browser, Software-WebGL, `?q=mid`): Taste G schaltet um, Pause-Zeile zeigt
  „Echt“ / „GTA-Stil“, N-Taste bleibt, Echt-Tag, Echt-Regen und GTA-Abend als Screenshot geprüft.
- **Nicht geprüft:** kein Vergleich Haus für Haus im Browser gegen die Fotos; kein Test auf einem
  echten Android-Gerät; Bildrate nicht gemessen; andere Straßen unverändert.

## Screenshots

- `fotos/echt-tag-01.png` – Modus Echt, Tag, Stephanstraße/Ecke Schützenstraße 22.
- `fotos/echt-regen-01.png` – Modus Echt, Regen.
- `fotos/gta-08-start-neu.png` – GTA-Stil, Abend (gleiche Stelle zum Vergleich).
- `fotos/echt-tag-01.png` und `gta-08-start-neu.png` zeigen dieselbe Position.
