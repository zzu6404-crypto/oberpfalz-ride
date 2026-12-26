<p align="center"><img src="docs/banner.svg" width="100%" alt="Oberpfalz Ride Banner"></p>

<h1 align="center">Oberpfalz Ride</h1>

<p align="center"><b>Open-World-Fahrspiel für E-Roller und Motorräder in Neumarkt in der Oberpfalz.</b><br>Kein Konto, keine Werbung, kein Netz nötig.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Plattform-Android%20%2B%20Browser-e0a23a?style=for-the-badge" alt="Plattform">
  <img src="https://img.shields.io/badge/Sprache-JavaScript-2b2d31?style=for-the-badge" alt="Sprache">
  <img src="https://img.shields.io/badge/three.js-0.187-2b2d31?style=for-the-badge" alt="three.js">
  <img src="https://img.shields.io/badge/Preis-0%20%E2%82%AC-2b2d31?style=for-the-badge" alt="Preis">
  <img src="https://img.shields.io/badge/Lizenz-MIT-2b2d31?style=for-the-badge" alt="Lizenz">
</p>

<p align="center"><a href="../../releases/latest"><img src="https://img.shields.io/badge/APK%20herunterladen-Releases-e0a23a?style=for-the-badge&logo=android&logoColor=white" alt="APK herunterladen"></a></p>

---

## Über das Spiel

Oberpfalz Ride ist ein 3D-Open-World-Spiel für den Browser und für Android. Du fährst mit E-Rollern und Motorrädern durch Neumarkt in der Oberpfalz. Die Stadt kommt aus echten OpenStreetMap-Daten: Schützenstraße 8 als Start, Altstadt mit Rathaus und Münster St. Johannes, Bahnhofsviertel, Bahnhof, Maybach-Museum, Reitstadel, Hofkirche, Ludwig-Donau-Main-Kanal, Nebenstraßen, Kreuzungen und Innenhöfe.

Das Spielgebiet ist 1,3 km breit und enthält rund 1.700 echte Gebäude und 98 benannte Straßen. 45 Fahrzeuge stehen in der Garage: 20 echte E-Roller und 25 Motorräder, jedes mit eigenen Fahrwerten. Kurierfahrten, Zeitrennen, ein Tempoblitz, 42 Energiezellen und 6 Sprungrampen bringen Guthaben und Ruf. Das HUD zeigt Straße und Hausnummer, die Minimap die nächsten Straßen und Häuser.

Alles ist aus Code erzeugt: Modelle, Texturen, Himmel, Licht und Ton. Es gibt keine externen Dateien und keine CDNs. Der Stadtplan steckt als kompakte Datei im Build. Das Spiel ist ein Prototyp, kein fertiges GTA: Fußgänger, Polizei und Mehrspieler fehlen.

---

## Funktionen

| | |
|---|---|
| **Fahrzeuge** | 20 E-Roller von Xiaomi, Ninebot, NIU, Apollo, Dualtron, Kaabo, Teverun, NAMI und Vsett. 25 Motorräder von BMW, Kawasaki, Ducati, Suzuki, Honda, Yamaha, Harley-Davidson, KTM, Triumph, Aprilia, Energica und LiveWire. |
| **Stadt** | Neumarkt in der Oberpfalz aus OpenStreetMap: rund 1.700 Gebäude mit echten Grundrissen, 98 benannte Straßen, Altstadt mit Rathaus, Münster St. Johannes, Hofkirche und Reitstadel, Bahnhofsviertel mit Bahnhof, Maybach-Museum, Ludwig-Donau-Main-Kanal, Parks, Sportplätze, Parkplätze und Bahnlinie. Viertel: Neumarkt Altstadt, Bahnhofsviertel, Holzheim, Woffenbach, Südviertel. |
| **Streaming** | Häuser, Straßen, Parks und Laternen werden in 80-m-Kacheln gebaut. Nur Kacheln im Umkreis von 280 m um den Fahrer liegen in der Szene. Der Cache hält höchstens 72 Kacheln, ältere werden entsorgt. |
| **Licht** | Drei Stimmungen mit Taste <kbd>N</kbd>: Abend (Goldene Stunde), Mittag, Nacht. Eigener Himmel, Wolken, Sonne, Schatten, Umgebungskarte und Laternenlicht. |
| **Karte** | Stadtkarte mit <kbd>K</kbd> oder <kbd>Tab</kbd>: ganz Neumarkt mit Straßennamen, Gebäuden, Rathaus, Kirchen, Parks, Kanal, Bahnlinie, Aufträgen, Energiezellen und dem Start an der Schützenstraße 8. Die Minimap zeigt echte Straßen, Häuser, Parks, die aktuelle Straße und eine Linie zum Ziel. Das HUD nennt Straße und Hausnummer aus OpenStreetMap, zum Beispiel „Schützenstraße 8“. |
| **Aufträge** | Kurierfahrt, Zeitrennen mit 4 Checkpoints, Tempoblitz. 6 Auftragsorte an echten Punkten: Rathaus, Bahnhof, Ingolstädter Straße, Maybach-Museum, Reitstadel, St. Jobst. 42 Energiezellen, 6 Rampen mit Sprungbonus. Jede Rufstufe bringt 12 % mehr Guthaben für Aufträge, Zellen und Sprünge. |
| **Garage** | 45 Fahrzeuge ansehen, kaufen und wählen. Guthaben und Rufstufe steigen mit Aufträgen, Zellen und Sprüngen. Ein Hinweis im HUD zeigt das nächste fehlende Fahrzeug und wie viel Guthaben noch fehlt. |
| **Fahren** | Arcade-Physik mit 120 Schritten pro Sekunde: Drift mit <kbd>Leertaste</kbd>, Boost mit <kbd>Shift</kbd>, Schräglage, Sprünge, Kollision mit Häusern (echte Grundrisse aus OpenStreetMap) und Verkehr. Die Bremse bringt den Wagen zuerst zum Stand; rückwärts geht es erst nach kurzem Halten. Gras und Gehwege bremsen stärker als Asphalt. |
| **Touch** | Touch-Steuerung für Handy und APK: links zwei Pfeile zum Lenken, rechts Gas, Bremse, Boost und Drift, unten Auftrag, Garage, Kamera und Karte. Der Auftragsknopf im HUD startet einen Auftrag per Tipp. |
| **Ton** | Motor, Wind, Hupe, Crash und Musik aus der Web Audio API. |
| **Speichern** | Guthaben, Garage und Zellen bleiben im localStorage erhalten. |
| **Android** | Die APK baut GitHub Actions bei jedem Release mit Capacitor 7. |

---

## Screenshots

<table>
  <tr><td><img src="docs/01-abend-schuetzenstrasse.jpg" width="720" alt="Abendlicht auf der Schützenstraße 8 in Neumarkt"></td></tr>
  <tr><td><img src="docs/02-altstadt-tag.jpg" width="720" alt="Altstadt von Neumarkt bei Tag mit Ziegeldächern"></td></tr>
  <tr><td><img src="docs/03-nacht-altstadt.jpg" width="720" alt="Nacht in der Altstadt mit Laternenlicht und Scheinwerfer"></td></tr>
</table>

---

## Download

Die APK liegt nur unter [Releases](../../releases/latest).

**Android:** APK herunterladen, auf dem Handy öffnen und die Installation aus unbekannten Quellen erlauben. Die Datei ist eine Debug-APK aus dem Workflow und läuft ab Android 8.

**Browser:** `cd game`, dann `npm install`, dann `npm run dev`. Öffne http://localhost:3000.

---

## Technik

- three.js 0.187, Vite 8, JavaScript ohne Framework, keine externen Assets.
- Welt: echte OpenStreetMap-Daten von Neumarkt (Ausschnitt 49,2698–49,2814° N, 11,4488–11,4677° O), Nullpunkt Schützenstraße 8. Erzeugt mit `tools/build-neumarkt.mjs`.
- Streaming: 80-m-Kacheln, Ladekreis 280 m, Cache höchstens 72 Kacheln, gemergte Geometrien je Kachel, Instanced Meshes für Bäume und Autos.
- Build-Größe: rund 1,0 MB in `dist/` (gzip ca. 0,3 MB), davon 78 KB komprimierte Stadtplandaten. Das gesamte Projekt bleibt mit Abstand unter dem Budget von 5 GB.
- Himmel: eigener Shader, PMREM-Umgebungskarte, ACES-Tonemapping, dezenter Bloom, PCF-Schatten.
- Debug-Schnittstelle für Tests: `window.__game` mit `state()`, `press()`, `release()`, `step()`, `render()`, `teleport()`, `equip()`, `startMissionForTest()`, `openMap()`, `setAtmo()`, `setQuality()`.
- Android: Capacitor 7, gebaut in `.github/workflows/android.yml` mit `gradlew assembleDebug`.

<details>
<summary>Build und Projektbaum</summary>

```bash
cd game
npm install
npm run dev      # http://localhost:3000
npm run build    # dist/
```

```
game/
  index.html            Oberfläche: Titel, HUD, Garage, Pause, Hilfe, Karte
  src/main.js           Schleife, Physik, Kamera, Aufträge, HUD
  src/ui.js             Titel, Garage, Pause, Hilfe, Einstellungen
  src/world.js          Neumarkt-Welt: Kacheln, Streaming, Kollision, Auftragsorte
  src/city-roads.js     Stadtplan Neumarkt: Straßen (erzeugt)
  src/city-blds-a.js    Stadtplan Neumarkt: Gebäude 1–835 (erzeugt)
  src/city-blds-b.js    Stadtplan Neumarkt: Gebäude 836–1669 (erzeugt)
  src/city-areas.js     Stadtplan Neumarkt: Parks, Sport, Friedhof, Parkplätze (erzeugt)
  src/city-addrs.js     Stadtplan Neumarkt: Hausnummern (erzeugt)
  src/city-pois.js      Stadtplan Neumarkt: POIs, Bahnlinie, Gewässer (erzeugt)
  src/city-data.js      Fügt die Stadtplan-Teile zu RAW zusammen (erzeugt)
  src/world-util.js     Grenzen, Zufall, Geometrie-Hilfen, decodeCity
  src/streets.js        Straßennamen und Hausnummern
  src/map-draw.js       Zeichnet die Stadtkarte
  src/world-tex.js      Texturen (Canvas) und Dach-Geometrie
  src/world-atmo.js     Himmel, Wolken, Lichtstimmungen
  src/world-traffic.js  Verkehr auf den Straßen
  src/models.js         Fahrzeuge und Fahrer aus Grundkörpern
  src/vehicles.js       45 Fahrzeuge mit Werten
  src/audio.js          Motor, Hupe, Musik
  src/style.css         Oberfläche
  capacitor.config.json Android-Hülle
docs/                   Banner und Screenshots
.github/workflows/      APK-Build und Release
tools/build-neumarkt.mjs Baut city-*.js aus OpenStreetMap-Rohdaten
```

</details>

---

## Hinweis

- Das Spiel ist ein Prototyp. Fußgänger, Polizei, Missionen mit Story und Mehrspieler fehlen.
- Die Fahrzeugmodelle sind stilisierte Nachbauten aus Grundkörpern, keine CAD-Daten. Markennamen und technische Daten dienen nur zur Beschreibung.
- Der Stadtplan ist ein vereinfachter Nachbau von Neumarkt aus OpenStreetMap-Daten (© OpenStreetMap-Mitwirkende, ODbL 1.0). Nicht jede Straße und jedes Haus ist enthalten; Dächer und Höhen sind stilisiert.
- Die APK ist nicht im Play Store. Sie ist eine Debug-Version ohne eigene Signatur.
- Touch-Steuerung ist eingebaut und wurde im Browser mit simulierten Touch-Events geprüft. Auf einem echten Handy wurden Ton, echte Bildrate und Touch-Steuerung nicht geprüft.
