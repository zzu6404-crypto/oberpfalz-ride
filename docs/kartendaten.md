# Mehr echte Kartendaten für Neumarkt (Stand 28.12.2026, Version 5.2.0)

Ziel: Die Stadt soll nicht nur gut aussehen, sondern die echten Daten ihrer Straßen und Häuser bekommen.
Alle Quellen sind frei und mit Quellenangabe nutzbar. Die Rohdaten liegen in `game/osm/raw/`.

## 1. Was jetzt neu im Projekt liegt

| Datei | Inhalt | Quelle / Lizenz |
|---|---|---|
| `game/osm/raw/neumarkt-full-2026-12-28.json` (42,8 MB) | **Kompletter OSM-Auszug** für 49.265–49.287 N, 11.436–11.480 O: 92.104 Elemente (77.108 Knoten, 14.684 Wege, 312 Relationen), alle Tags und Geometrien. | Overpass API, Stand 28.12.2026 02:07 UTC; © OpenStreetMap-Mitwirkende, ODbL 1.0 |
| `game/osm/raw/denkmalliste-neumarkt-2026-12-28.pdf` (212 KB) | Amtliche Denkmalliste der Stadt/Gemeinde Neumarkt i.d.OPf., 2 Seiten mit allen Baudenkmälern (Adresse, ID, Bauform, Material, Baujahr). | Bayerisches Landesamt für Denkmalpflege, Denkmalliste Bayern (Gemeinde 373147) |
| `game/osm/raw/denkmalliste-neumarkt-2026-12-28.json` | Dieselbe Liste maschinenlesbar: **82 Einträge** mit `id`, `addr`, `desc`. | erzeugt mit `tools/build-denkmalliste.mjs` |
| `game/osm/raw/commons-neumarkt-fotos-2026-12-28.json` (1,8 MB) | **2.600 freie Fotos** aus Wikimedia Commons rund um Neumarkt, mit Koordinaten, Abstand, Bild-URL, Lizenz und Urheber. Darunter alle 20 Schützenstraße-Fotos. | Wikimedia Commons API (Geosuche in 24 Kreisen + Bildangaben); Fotos unter CC BY-SA 4.0 (2.558), CC BY-SA 3.0, CC BY 2.0, CC0 u. a.; nur Vorlage, keine Textur |
| `game/src/city-trees.js` (53 KB) | **2.820 echte Bäume** im Spielgebiet (OSM `natural=tree`), kompakt `x~z~Art~Größe`. | erzeugt mit `tools/build-city-trees.mjs` aus dem Voll-Auszug |

Neue Werkzeuge: `tools/fetch-commons-fotos.mjs`, `tools/build-denkmalliste.mjs`, `tools/build-city-trees.mjs`.

## 2. Was im Voll-Auszug steckt (Spielgebiet x −590…630, z −1000…630)

| Objekt | Anzahl | Bisher im Spiel? |
|---|---|---|
| Gebäude (OSM) | 2.085 | nur teilweise (LoD2 hat 4.825 Häuser) |
| Adressen | 1.065 | ja, aus altem Rohbestand |
| Hauseingänge (`entrance`) | 214 | teilweise (47 im alten Bestand) |
| **Bäume (`natural=tree`)** | **2.820** | **neu: jetzt im Spiel platziert** |
| Straßenlaternen | 250 | nein, bisher nur Zufalls-Laternen |
| Bänke | 256 | nein, bisher nur Zufalls-Bänke in Parks |
| Abfallkörbe | 198 | nein |
| Fahrradständer | 99 | nein |
| Bushaltestellen | 66 | teilweise als POI |
| Ampeln | 48 | nein, bisher nur Zufalls-Ampeln an Kreuzungen |
| Zebrastreifen | 187 | teilweise (zufällig an Kreuzungen) |
| Bordsteine (`barrier=kerb`) | 371 | nein |
| Hydranten | 25 | nein |
| Denkmäler (`historic`/`heritage`) | 140 | teilweise (Landmarken) |
| Kunstwerke | 48 | nein |
| Infotafeln | 69 | nein |
| Parkplätze | 190 | teilweise (POIs) |
| Geschäfte | 221 | Läden im Korridor ja |

Dazu kommen alle Straßen-Tags (Tempo, Oberfläche, Gehweg, Radweg, Einbahn, Breite …), 3.675
Oberflächenangaben und 1.258 Beleuchtungsangaben im ganzen Auszug.

**Wichtig zur Ehrlichkeit:** OSM ist bei Gebäude-Details dünn. Im Spielgebiet haben nur 72 OSM-Gebäude
`building:levels`, 120 `roof:shape`, 89 `building:colour`. Deshalb bleiben LoD2 (Dachform, Höhe für alle
Häuser) und DOP20 (Dachfarbe für alle Häuser) die Hauptquelle für Häuser; OSM liefert die Objekte
*um* die Häuser (Bäume, Möbel, Wege, Läden, Eingänge).

## 3. Was davon schon im Spiel ist (Version 5.3.0)

- **Echte Bäume:** `world.js` liest `city-trees.js` und setzt 2.820 Bäume an ihre echten OSM-Positionen
  (2.042 Straßenbäume, 775 große Laubbäume, 3 Nadelbäume). Zufallsbäume werden in der Nähe echter
  Bäume (5–6 m) ausgelassen, damit nichts doppelt steht.
- **Echte Straßenmöbel, Brunnen, Kunst und Denkmäler (neu in 5.3.0):** `tools/build-city-props.mjs`
  erzeugt aus dem OSM-Vollauszug `game/src/city-props.js` mit 1.053 Objekten im Spielgebiet:
  255 Bänke, 198 Abfallkörbe, 99 Fahrradständer, 69 Infotafeln, 58 Denkmäler/Gedenksteine,
  47 Kunstwerke, 66 Bushaltestellen, 25 Hydranten, 14 Brunnen, 11 Briefkästen, 2 Trinkbrunnen
  (dazu 250 Laternen als Datensatz, noch nicht eingebaut). `world.js` lädt sie je Kachel,
  `world-props.js` baut sie als 3D-Objekte an die echte Position (Blickrichtung zur nächsten Straße).
  Zufalls-Objekte weichen in der Nähe echter Objekte aus (Brunnen, Bushaltestellen, Briefkästen,
  Hydranten, Fahrradständer), damit nichts doppelt steht. Wandbilder, Büro-Infopoints und Splash-Pads
  werden nicht als freistehende Objekte gebaut.
- Geprüft: `npm run build` ok, `tools/check-city.mjs` bestanden, Browser: 53–54 Kacheln, 0 Verstöße
  in `layoutAudit`, echte Objekte in den Kacheln (Start: 39 Bänke, 29 Abfallkörbe, 13 Infotafeln,
  5 Denkmäler, 10 Bushaltestellen).
- Die Art ist bei fast allen OSM-Bäumen nur `leaf_type=broadleaved` (keine Artangabe). Die Aufteilung
  groß/Straßenbaum ist deshalb aus der Position abgeleitet (etwa jeder dritte große Laubbaum), keine
  echte Artenangabe.
- **Stadt-Recherche:** Zahlen, Sehenswürdigkeiten, Denkmalquellen und amtliche Geodaten stehen in
  [stadt-recherche.md](stadt-recherche.md).

## 4. Noch nicht eingebaut (liegt als Datensatz bereit)

1. **Straßenlaternen:** 250 echte Laternen mit den bisherigen Zufallslaternen abgleichen.
2. **Ampeln und Zebrastreifen:** 48 Ampeln und 187 Zebrastreifen als echte Positionen (bisher prozedural).
3. **Hauseingänge:** 214 echte Eingänge für Türen nutzen.
4. **Denkmäler:** 82 Denkmal-Einträge (Dachform, Fachwerk, Sandstein, Baujahr) für Fassaden und
   Schilder verwenden; 140 Denkmäler/Historic-Objekte aus OSM (58 sind jetzt als Objekt gebaut).
5. **Fotos:** 2.600 Commons-Fotos (2.232 im Spielgebiet) als Vorlage für weitere Straßen; bisher
   sind nur die 20 Schützenstraße-Fotos ausgewertet.
6. **Weitere amtliche Daten:** DGM1 (Geländehöhen, CC BY 4.0, Höhendienst/WMS), Hausumringe
   (ALKIS, CC BY 4.0), DOP20-Luftbilder (schon für Dachfarben genutzt). Ein Geländemodell braucht
   Änderungen an Welt und Physik und ist noch nicht gebaut.
7. **LoD2-Höhendaten:** optional als eigene Terrainstufe; die Metalinks stehen in
   [stadt-recherche.md](stadt-recherche.md).

## 5. Quellen und Lizenzen

- OpenStreetMap-Mitwirkende, ODbL 1.0 – `openstreetmap.org`
- Bayerische Vermessungsverwaltung: LoD2 und DOP20, CC BY 4.0 – `geodaten.bayern.de`
- Bayerisches Landesamt für Denkmalpflege: Denkmalliste – `geodaten.bayern.de/denkmal_static_data`
- Wikimedia Commons: Fotos unter ihren jeweiligen freien Lizenzen, Urheber je Bild in der JSON-Datei
