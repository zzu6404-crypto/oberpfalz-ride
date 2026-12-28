# Neumarkt i.d.OPf. – Stadt-Recherche für Oberpfalz Ride

Stand der Recherche: 28.12.2026. Alle Quellen sind frei und ohne Anmeldung zugänglich.
Dieses Dokument sammelt, was über die Stadt bekannt ist, welche Geodaten es gibt und was davon
schon im Spiel steckt. Kurzfassung der Datenintegration: [kartendaten.md](kartendaten.md).

## 1. Stadt in Zahlen (amtlich)

Quelle: Stadt Neumarkt, *Zahlenspiegel 2026/27* (Stand 31.12.2025),
<https://www.neumarkt.de/wp-content/uploads/2026/07/zahlenspiegel-2026_a.pdf>

| Merkmal | Wert |
|---|---|
| Einwohner mit Hauptwohnsitz | 42.007 |
| Einwohner gesamt | 44.027 |
| Fläche | 79,01 km² |
| Einwohner je km² | 557 |
| Straßen | 626 |
| Eigene Geh- und Radwege | 44 km |
| Statistikbezirke | 16 (Altstadt: 1.948 Einwohner) |
| Gemarkungen | 9: Helena, Holzheim, Labersricht, Lippertshofen, Mühlen, Neumarkt, Pelchenhofen, Stauf, Woffenbach |
| Ortsteile | 44 (Kernstadt + 9 Gemarkungen) |
| Schulen | 9 Grund-/Mittelschulen, 2 Mittelschulen, 2 Realschulen, 2 Gymnasien, 1 Berufsschule, 1 FOS/BOS |
| Kitas | 25 |

Quelle Ortsteile: ISEK-Fortschreibungsbericht 2025,
<https://www.neumarkt.de/media/15344/neumarkt_isek_2025_fortschreibungsbericht_komprimiert.pdf>

## 2. Sehenswürdigkeiten und Kultur

Quellen: Tourismus Neumarkt, <https://www.tourismus-neumarkt.de/sehenswuerdigkeiten> und Flyer
„kurz und kompakt“ (26 Ziele), <https://www.tourismus-neumarkt.de/data/docs/flyer/web-pdf-neumarkt-kurz-und-kompakt-100x210_062026.pdf>

- **Altstadt:** Rathaus am Rathausplatz, St.-Georgs-Brunnen, Münster St. Johannes, Synagoge,
  Schreiberhaus, Unteres Tor und Oberes Tor, Schuldturm, Reitstadel, Klostertor, Pulverturm.
- **Kirchen und Schlösser:** Christuskirche, Hofkirche, Pfalzgrafenschloss (mit Schlosspark und
  Schlossweiher), Wallfahrtskirche Maria Hilf, Burgruine Wolfstein.
- **Grün und Freizeit:** Ludwigshain, Schlosspark, Schlossweiher, Ludwig-Donau-Main-Kanal,
  Schlossbad (Ganzjahresbad mit Hallenbad, Freibad und Sauna, Seelstraße 20),
  Hallenbad Mühlstraße 42.
- **Museen (5):** Stadtmuseum (Adolf-Kolping-Str. 4), Museum Lothar Fischer (Weiherstraße 7a),
  Maybach-Museum, Metzgerei- und Weißwurstmuseum, Brauereimuseum.
- **Brunnen und Kunst im öffentlichen Raum:** Die Stadt wirbt als „Stadt der Brunnen“.
  Bekannt sind St.-Georgs-Brunnen, Pfalzgraf-Johann-Brunnen, Gänsebrunnen, Hl.-Geist-Spital-Brunnen,
  Rathausbrunnen („Büsten als Vierergruppe“ von Lothar Fischer), Fischbrunnen, Musikantenbrunnen,
  Neptunbrunnen, Lothar-Fischer-Brunnen, Reiterbrunnen, Trogbrunnen am Viehmarkt.
  Übersicht: <https://www.tourismus-neumarkt.de/kunstimoeffentlichenraum/>
- **Spielplätze:** über 60 Freizeiteinrichtungen laut Stadt; Einzelseiten unter
  <https://www.neumarkt.de/spielplaetze>. Im Spielgebiet hat OSM 8 Spielplätze, 6 davon sind im Spiel gebaut.
- **Bäder, Sport, Radwege:** Schlossbad, Hallenbad, Sportfelder; Radverkehrskonzept und Steckbriefe
  (Dez. 2025) unter <https://www.neumarkt.de/verkehr>, freie Radwege-Shapes beim Bayernnetz für Radler.

## 3. Denkmäler

- **Amtliche Denkmalliste Neumarkt (PDF):**
  <https://geodaten.bayern.de/denkmal_static_data/externe_denkmalliste/pdf/denkmalliste_merge_373147.pdf>
  (Gemeindekennzahl 373147). Im Spiel: 82 Einträge mit Adresse, Aktennummer und Baubeschreibung
  (`game/osm/raw/denkmalliste-neumarkt-2026-12-28.json`).
- **Wikipedia-Listen (mit Koordinaten):**
  <https://de.wikipedia.org/wiki/Liste_der_Baudenkmäler_in_Neumarkt_in_der_Oberpfalz> und
  <https://de.wikipedia.org/wiki/Liste_der_Bodendenkmäler_in_Neumarkt_in_der_Oberpfalz>
- **Commons:** 59 Unterkategorien der Kulturdenkmäler,
  <https://commons.wikimedia.org/wiki/Category:Cultural_heritage_monuments_in_Neumarkt_in_der_Oberpfalz>
- **DenkmalAtlas (BLfD):** Karte <https://geoportal.bayern.de/denkmalatlas/liste.html>;
  WMS `https://geoservices.bayern.de/od/wms/gdi/v1/denkmal` (Layer `einzeldenkmalO`, `bauensembleO`,
  `bodendenkmalO`); inoffizielle JSON-Suche
  `https://geoportal.bayern.de/denkmalatlas/denkmalservice/v1/denkmal/preview/bykoord/{rw}/{hw}?buffer=3000&limit=1000`
  (Neumarkt-Zentrum ungefähr Rechtswert 678700, Hochwert 5460400, EPSG:25832; nicht amtlich zugesichert).
- **Lizenzhinweis:** Die Metadaten des DenkmalAtlas nennen **CC BY-ND** (Namensnennung „© BLfD“,
  keine Bearbeitung). Beschreibungen also nur wörtlich mit Quellenangabe übernehmen, nicht umformulieren.
  Die Gebäude selbst nachzubauen ist davon nicht betroffen (Geometrie kommt aus LoD2, CC BY 4.0).
- **OSM:** 58 Denkmäler/Gedenksteine, 48 weitere `historic`-Objekte und 9 Stadtmauer-Stücke im Spielgebiet.
  Ein Teil davon steht jetzt als 3D-Objekt im Spiel (siehe Abschnitt 6).

## 4. Amtliche Geodaten (Bayern, CC BY 4.0, ohne Login)

Amtlicher Gemeindeschlüssel (AGS) Neumarkt i.d.OPf.: **09373147**. Die Metalinks liefern alle
Kacheln der Gemeinde als Liste; Download z. B. mit `aria2c -V --follow-metalink=mem <URL>`.

| Datensatz | Inhalt | Bezug |
|---|---|---|
| **LoD2 CityGML** | 3D-Gebäude mit Grundriss, Dachform, Höhe, Funktion, Adresse (ohne Texturen) | `https://geodaten.bayern.de/odd/a/lod2/citygml/meta/metalink/09373147.meta4` |
| **DGM1** | Geländehöhen, 1-m-Raster, GeoTIFF/XYZ, EPSG:25832, DHHN2016 | `https://geodaten.bayern.de/odd/a/dgm/dgm1/meta/metalink/09373147.meta4` |
| **DOP20** | Luftbilder 20 cm, RGB/CIR/Graustufen | `https://geodaten.bayern.de/odd/a/dop20/meta/metalink/09373147.meta4` |
| DGM1-Höhendienst | Punktabfragen per REST/JSON, keine Anmeldung | Basis `https://geoservices.bayern.de/bvvapi/od/hoehen`, Doku `https://geodatenonline.bayern.de/geodatenonline/seiten/dienste/rest_hoehe.html` |
| DOP20-WMS | Kartenbilder, Layer `by_dop20c` | `https://geoservices.bayern.de/od/wms/dop/v1/dop20?` |
| Hausumringe | Gebäudegrundrisse (Shape, UTM32), vierteljährlich | `https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=hausumringe` |
| Radwege | Bayernnetz für Radler, Freizeitwege | `https://geodaten.bayern.de/odd/m/2/freizeitwege/bayernnetzradler/shape/bayernnetzradler_shape.zip` |
| OpenData-Katalog | alle bayerischen OpenData-Datensätze als JSON | `https://geodaten.bayern.de/opengeodata/json/opengeodata_datensaetze.json` |

- Lizenz: CC BY 4.0, Namensnennung „Datenquelle: Bayerische Vermessungsverwaltung – geodaten.bayern.de“.
  Keine Nutzungsvereinbarung nötig: <https://www.geodaten.bayern.de/odd/m/3/html/nutzungsbedingungen.html>
- **LoD2** ist bereits die Grundlage der 4.825 Häuser im Spiel. **DOP20** liefert die Dachfarben.
- **DGM1** ist noch nicht eingebaut: Die Spielwelt ist eben. Ein echtes Geländemodell braucht
  Änderungen an Gelände, Häusern, Straßen, Bäumen und Physik; das ist ein eigener, größerer Schritt.
- **WMS statt WCS:** Der WCS-Dienst für DGM1 antwortete bei der Prüfung mit HTTP 401; WMS und
  Metalink funktionieren. Kachel-IDs für LoD2 (2×2 km) liegen bei Neumarkt etwa bei
  E 676–680 km / N 5458–5462 km und sind im Auswahlgitter zu prüfen:
  `https://geoservices.bayern.de/od/wms/grid/v1/opendatagrid?title=Opendata_Auswahl_LoD2&layers=lod2&service=wms`

## 5. Weitere freie Quellen

- **OpenStreetMap (ODbL 1.0):** Vollauszug 28.12.2026 mit 92.104 Elementen
  (`game/osm/raw/neumarkt-full-2026-12-28.json`); die beste Quelle für Straßenmöbel, Läden, Bäume,
  Brunnen, Kunst, Öffnungszeiten, Oberflächen und Radwege.
- **Wikimedia Commons:** 2.600 freie Fotos mit Koordinaten und Lizenz
  (`game/osm/raw/commons-neumarkt-fotos-2026-12-28.json`), Kategorie
  <https://commons.wikimedia.org/wiki/Category:Neumarkt_in_der_Oberpfalz>
- **Wikidata:** Query Service ohne Login, z. B. alle Objekte mit Koordinaten in Neumarkt (Q14887)
  und Baudenkmal in Bayern (Q17297633), inklusive Aktennummer (P4244):
  `SELECT ?item ?itemLabel ?coord ?aktennr WHERE { ?item wdt:P131 wd:Q14887 ; wdt:P625 ?coord . OPTIONAL { ?item wdt:P4244 ?aktennr } SERVICE wikibase:label { bd:serviceParam wikibase:language "de". } }`
- **Portale:** <https://open.bydata.de>, <https://www.govdata.de>, <https://geoportal.bayern.de>,
  <https://www.openstreetmap.org> (Overpass mit User-Agent).
- **Panoramen:** 360°-Rundgang der Altstadt <https://multimaps360.de/vr360/oberpfalz-west/index.html>,
  Webcams <https://www.tourismus-neumarkt.de/webcams/>. Rechte der 360°-Touren sind unklar,
  nicht als Open Data nutzen.

## 6. Was jetzt im Spiel steckt

Neu in Version 5.3.0: **1.053 echte Objekte aus OpenStreetMap** an ihren echten Positionen
(`tools/build-city-props.mjs` → `game/src/city-props.js`, eingebaut in `world.js` und `world-props.js`).

| Art | im Datensatz | 3D im Spiel |
|---|---|---|
| Bänke | 255 | Sitzbank mit Holzlatten und Rückenlehne, zur nächsten Straße gedreht |
| Abfallkörbe | 198 | grüner Korb auf Pfosten |
| Fahrradständer | 99 | Bügel mit 1–3 parkenden Fahrrädern |
| Infotafeln | 69 | Tafel/Stadtplan, Stele oder Wanderwegweiser (Büro und reine Tastmodelle werden ausgelassen) |
| Denkmäler/Gedenksteine | 58 | Stele mit Bronzetafel, Gedenktafel oder Kreuz |
| Kunstwerke | 47 | Sockel mit Statue, Büste oder abstrakter Skulptur (Wandbilder werden ausgelassen) |
| Bushaltestellen | 66 | Haltestellenschild, bei `shelter=yes` zusätzlich Wartehäuschen |
| Hydranten | 25 | roter Hydrant |
| Brunnen | 14 | achteckiges Becken mit Säule (2 Splash-Pads ausgelassen) |
| Briefkästen | 11 | gelber Briefkasten |
| Trinkwasser | 2 | Trinkbrunnen mit Schale und Strahl |

- Echte Objekte stehen nur dort, wo sie nicht auf der Fahrbahn, in einem Haus oder zu dicht an
  einem anderen Objekt liegen (gleiche Prüfung wie für alle Straßenmöbel). Sie ersetzen Zufalls-Objekte
  in der Nähe: keine doppelten Brunnen, Bushaltestellen, Briefkästen, Hydranten oder Fahrradständer.
- Östlich und nördlich des Spielgebiets liegen weitere echte Objekte im Datensatz, werden aber nur
  innerhalb der Weltgrenzen gebaut.
- Noch nicht als echte Positionen eingebaut: 250 Straßenlaternen (bisher Zufallslaternen),
  48 Ampeln und 187 Zebrastreifen (bisher prozedural), 214 Hauseingänge, 140 Denkmal-Beschreibungen.

## 7. Offene Lücken

- Kein eigenes Open-Data-Portal der Stadt; amtliche Brunnen-, Straßen- und Spielplatzlisten mit
  Koordinaten gibt es nicht als Download. OSM füllt diese Lücken.
- Geländehöhen (DGM1) sind noch nicht im Spiel → die Stadt ist topfeben, obwohl Neumarkt Höhenlagen
  um etwa 400–600 m hat.
- Fotos weiterer Straßen (2.600 Commons-Fotos) sind noch nicht als Fassadenvorlage ausgewertet;
  ausgewertet sind nur die 20 Schützenstraße-Fotos.
