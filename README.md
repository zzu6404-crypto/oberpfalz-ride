<p align="center"><img src="docs/banner.svg" width="100%" alt="Oberpfalz Ride Banner"></p>

<h1 align="center">Oberpfalz Ride</h1>

<p align="center"><b>Open-World-Fahrspiel für E-Roller und Motorräder in einer Stadt nach Oberpfälzer Vorbild.</b><br>Kein Konto, keine Werbung, kein Netz nötig.</p>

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

Oberpfalz Ride ist ein 3D-Open-World-Spiel für den Browser und für Android. Du fährst mit E-Rollern und Motorrädern durch eine offene Stadt nach Oberpfälzer Vorbild: Regensburger Altstadt mit Dom, Weiden mit modernen Büroblöcken, Amberg, Donau-Hafen, Naabpark und ein Dorf aus Minecraft-Blöcken.

Die Stadt ist 1,36 km breit und hat 15×15 Straßen mit Namen, Zebrastreifen, Gehwegen, Giebelhäusern, Laternen und Verkehr. 45 Fahrzeuge stehen in der Garage: 20 echte E-Roller und 25 Motorräder, jedes mit eigenen Fahrwerten. Kurierfahrten, Zeitrennen, ein Tempoblitz, 42 Energiezellen und 6 Sprungrampen bringen Guthaben und Ruf. Du startest in der Schützenstraße 8 in der Regensburger Altstadt.

Alles ist aus Code erzeugt: Modelle, Texturen, Himmel, Licht und Ton. Es gibt keine externen Dateien und keine CDNs. Das Spiel ist ein Prototyp, kein fertiges GTA: Fußgänger, Polizei und Mehrspieler fehlen.

---

## Funktionen

| | |
|---|---|
| **Fahrzeuge** | 20 E-Roller von Xiaomi, Ninebot, NIU, Apollo, Dualtron, Kaabo, Teverun, NAMI und Vsett. 25 Motorräder von BMW, Kawasaki, Ducati, Suzuki, Honda, Yamaha, Harley-Davidson, KTM, Triumph, Aprilia, Energica und LiveWire. |
| **Stadt** | 5 Viertel: Regensburg Altstadt, Weiden, Amberg, Naabpark, Donau-Hafen, dazu das Stadtviertel. Regensburger Dom mit zwei Türmen und Turmuhren, Brücken, Hügel am Horizont. |
| **Minecraft-Oberpfalz** | Ein ganzes Dorf aus Blöcken im Osten der Altstadt: Häuser aus Holz und Bruchstein, Kirche mit Turm, Block-Bäume, Teich und Schild. Als eigene Hommage, ohne Verbindung zu Mojang oder Build the Earth. |
| **Licht** | Drei Stimmungen mit Taste <kbd>N</kbd>: Abend (Goldene Stunde), Mittag, Nacht. Eigener Himmel, Wolken, Sonne, Schatten, Umgebungskarte und Laternenlicht. |
| **Karte** | Stadtkarte mit <kbd>K</kbd> oder <kbd>Tab</kbd>: ganze Stadt mit 30 Straßennamen, Vierteln, Dom, Minecraft, Donau, Aufträgen, Energiezellen und dem Start an der Schützenstraße 8. Die Minimap zeigt Stadtblöcke, Parks, Donau, die aktuelle Straße und eine Linie zum Ziel. Das HUD nennt immer Straße und Hausnummer, zum Beispiel „Schützenstraße 8“. |
| **Aufträge** | Kurierfahrt, Zeitrennen mit 4 Checkpoints, Tempoblitz. 6 Auftragsorte an Kreuzungen, 42 Energiezellen, 6 Rampen mit Sprungbonus. Jede Rufstufe bringt 12 % mehr Guthaben für Aufträge, Zellen und Sprünge. |
| **Garage** | 45 Fahrzeuge ansehen, kaufen und wählen. Guthaben und Rufstufe steigen mit Aufträgen, Zellen und Sprüngen. Ein Hinweis im HUD zeigt das nächste fehlende Fahrzeug und wie viel Guthaben noch fehlt. |
| **Fahren** | Arcade-Physik mit 120 Schritten pro Sekunde: Drift mit <kbd>Leertaste</kbd>, Boost mit <kbd>Shift</kbd>, Schräglage, Sprünge, Kollision mit Gebäuden und Verkehr. Die Bremse bringt den Wagen zuerst zum Stand; rückwärts geht es erst nach kurzem Halten. Gras und Gehwege bremsen stärker als Asphalt. |
| **Touch** | Touch-Steuerung für Handy und APK: links zwei Pfeile zum Lenken, rechts Gas, Bremse, Boost und Drift, unten Auftrag, Garage und Kamera. Der Auftragsknopf im HUD startet einen Auftrag per Tipp. |
| **Ton** | Motor, Wind, Hupe, Crash und Musik aus der Web Audio API. |
| **Speichern** | Guthaben, Garage und Zellen bleiben im localStorage erhalten. |
| **Android** | Die APK baut GitHub Actions bei jedem Release mit Capacitor 7. |

---

## Screenshots

<table>
  <tr><td><img src="docs/01-abend-altstadt.jpg" width="720" alt="Abendlicht in der Regensburger Altstadt mit dem Dom"></td></tr>
  <tr><td><img src="docs/02-minecraft-tag.jpg" width="720" alt="Minecraft-Oberpfalz-Viertel am Tag"></td></tr>
  <tr><td><img src="docs/03-nacht-dom.jpg" width="720" alt="Nacht am Dom mit Laternenlicht und Scheinwerfer"></td></tr>
</table>

---

## Download

Die APK liegt nur unter [Releases](../../releases/latest).

**Android:** APK herunterladen, auf dem Handy öffnen und die Installation aus unbekannten Quellen erlauben. Die Datei ist eine Debug-APK aus dem Workflow und läuft ab Android 8.

**Browser:** `cd game`, dann `npm install`, dann `npm run dev`. Öffne http://localhost:3000.

---

## Technik

- three.js 0.187, Vite 8, JavaScript ohne Framework, keine externen Assets.
- Welt: 15×15 Straßen mit Namen und Hausnummern, gemergte Geometrien, Instanced Meshes für Bäume, Laternen, Autos und Räder.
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
  src/world.js          Städtebau, Schilder, Energiezellen, Auftragsorte
  src/world-util.js     Raster, Zufall, Viertel
  src/streets.js        Straßennamen und Hausnummern
  src/map-draw.js       Zeichnet die Stadtkarte
  src/world-tex.js      Texturen (Canvas) und Dach-Geometrie
  src/world-special.js  Regensburger Dom, Minecraft-Viertel
  src/world-atmo.js     Himmel, Wolken, Lichtstimmungen
  src/world-props.js    Außenland, Laternen, Markierungen, Bäume, Rampen
  src/world-traffic.js  Verkehr
  src/models.js         Fahrzeuge und Fahrer aus Grundkörpern
  src/vehicles.js       45 Fahrzeuge mit Werten
  src/audio.js          Motor, Hupe, Musik
  src/style.css         Oberfläche
  capacitor.config.json Android-Hülle
docs/                   Banner und Screenshots
.github/workflows/      APK-Build und Release
```

</details>

---

## Hinweis

- Das Spiel ist ein Prototyp. Fußgänger, Polizei, Missionen mit Story und Mehrspieler fehlen.
- Die Fahrzeugmodelle sind stilisierte Nachbauten aus Grundkörpern, keine CAD-Daten. Markennamen und technische Daten dienen nur der Beschreibung.
- „Minecraft-Oberpfalz" ist ein eigenes Voxel-Viertel als Hommage. Es steht in keiner Verbindung zu Mojang, Microsoft oder dem Projekt Build the Earth.
- Die APK ist nicht im Play Store. Sie ist eine Debug-Version ohne eigene Signatur.
- Touch-Steuerung ist eingebaut und wurde im Browser mit simulierten Touch-Events geprüft. Auf einem echten Handy wurden Ton, echte Bildrate und Touch-Steuerung nicht geprüft.
