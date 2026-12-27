# Oberpfalz Ride 4.0 – Upgrade-Notizen

Kein Neubau. Bestehende Struktur bleibt: App-Aufbau (Vite + three.js, `game/src`), HUD, Minimap,
Koordinaten (echte Straßen/Hausnummern), Tempo bis 230 km/h und die Steuerung.
Neu bzw. überarbeitet sind Grafik, Welt-Streaming, Physik, Verkehr und Effekte.

## Nachtrag 4.1 – Grafik-Patch (Fortnite-Richtung, Zwischenstand)

Ziel: weg von der flachen Low-Poly-Optik, hin zu einem kräftigen, sauberen, stilisierten 3D-Look.
Alles Folgende ist eingebaut, gebaut und im Browser (Stufe `high`) gesichtet.

- **Himmel** (`world-atmo.js`): neuer Shader mit Verlauf, Sonnenglühen, driftenden Wolken (fbm-Rauschen), Sternen in der Nacht und feineren Wolkenschleier-Sprites. Drei Stimmungen (Abend / Mittag / Nacht) kräftiger abgestimmt,+ Fülllicht von der Gegenseite.
- **Licht & Schatten** (`main.js`, `ui.js`): zusätzliches kühles Fülllicht, Schattenkarte bis 4096 px (hoch), Schattenbereich je Stimmung, 4-fach-MSAA im Composer, Bloom neu abgestimmt, Farb-Grading-Pass (Sättigung, Kontrast, Vignette, feine Körnung).
- **Dächer** (`world-tex.js`, `building-model.js`, `building-look.js`): echte Ziegeldach-Textur mit Bump und planaren Dach-UVs, Dachfarben aus DOP20 kräftiger (`paintRoof`). Bugfix: Fassadenfarbe war als Text übergeben und wurde schwarz → jetzt echter Farbwert; Häuser zeigen Pastellfarben.
- **Gehwege & Straßen** (`world.js`, `world-tex.js`): Plattenpflaster-Belag auf Gehwegen, weiße Seitenlinien, Zebrastreifen an Kreuzungen, Asphalt-Körnung dezenter.
- **Grün** (`world.js`): Bäume mit 5-Blob-Krone, Straßenbäume an Wohnstraßen (mit Beet), Büsche, Grasbüschel und Blüten als Instanced-Karten mit Wind, Bänke und Mülleimer in Grünflächen.
- **Verkehr** (`world-traffic.js`, `world.js`): neue Auto-Silhouette (extrudiertes Profil mit Rundung, Fensterflächen, Klarlack-Lack), bunte Farbpalette, Scheinwerfer/Rücklichter; parkende Autos am Fahrbahnrand.
- **Laternen**: Halo-Glühen als Additive-Punkte, Lichtkegel bleiben.
- **Physik** (`physics.js`): Jolt-Fehler behoben (Box-Form, Body-ID, cm-Schwerkraft, Callback-Wrapper, `RemoveBody` vor `DestroyBody`). Im Browser geprüft: Fahren, Crash mit 9 Trümmerteilen, 145 Körper, kein Fehler.

Ehrliche Einordnung: Das ist deutlich besser als der Ausgangsstand (etwa 2–3/10), aber noch **kein Fortnite-Niveau**. Es fehlen u. a. echte 3D-Fenster und Türen, aufwändigere Fahrzeug- und Spielermodelle, Vegetation mit Blattwerken, Ambient Occlusion, weichere Beleuchtung und mehr Details im Straßenraum.

Testbilder: `shots-eval/v11-abend-start.png` (Abend), `shots-eval/v8-tag-start.png` (Mittag), `shots-eval/v8-nacht-start.png` (Nacht), `shots-eval/v9-cemetery.png` (Grünfläche).

## Nachtrag 4.2 – Spielplätze & LOD-Sicherheit

- **3D-Spielplätze** (`game/src/playgrounds.js`): Geräte aus OSM-Spielplatzstandorten (`leisure=playground`, Overpass, gespeichert in `game/osm/playgrounds.json`). Ausstattung: Rutschenturm mit Dach und Leiter, Schaukel, Korbschaukel, Kletterpyramide, Sandkasten, Wippe, Federtiere, Bänke, Mülleimer, Zaun, Fallschutzfläche. Im aktuellen Kartenbereich liegen 4 Spielplätze; „Kapuzinerstraße/Ludwigshain“ (28×21 m) und „Ringstraße“ (23×17 m) sind voll ausgebaut, zwei kleine Spielplätze haben Basis-Ausstattung. Im Browser gesichtet (`shots-eval/v12-spielplatz-kapuziner.png`).
- **LOD-Fehler behoben** (`world.js`): Ein Foto-Billboard wird nur noch ausgeblendet, wenn das 3D-Hausmodell wirklich sichtbar in der Szene hängt. Fehlt das Modell, erscheint das Foto wieder. Häuser werden nur noch einmal in voller Detailstufe gebaut (kein Textur-Neubau im Standbild → keine Ruckler, kein Verschwinden). Bau-Loop mit Zeitbudget (max. 2 Häuser bzw. 6 ms pro Bild) und `try/catch`: ein fehlerhaftes Haus lässt sein Foto stehen und bricht nichts ab. Cache auf 260 Modelle erhöht.
- **Offen:** Der Kartenausschnitt reicht nur rund ±600 m um die Schützenstraße. Residenzplatz (~1,7 km nördlich) und der Korridor Bahnhof–NeuerMarkt liegen außerhalb. Dafür müssen die Stadtdaten (OSM/LoD2) für den größeren Korridor neu erzeugt werden. Echte Fassadenfarben, Fensterachsen, Türen und Ladennamen je Gebäude sind noch nicht umgesetzt.

## Nachtrag 4.3 – Großer Ausbau (Korridor, Fassaden, Szene, Fahrzeuge, Licht)

- **Karte** (`tools/build-neumarkt.mjs`, `city-*.js`, `world-util.js`): Neubau aus frischen OSM-Daten. Neuer Bereich x −590…630, z −1000…630 (≈ 2,05 km²): Bahnhof → Altstadt → NeuerMarkt/Stadtpark. 929 Straßen, 4825 Häuser (davon 118 neue im Norden ohne Foto-Atlas → reine 3D-Modelle), 371 Flächen, 334 Adressen, 216 POIs, 103 Landmarks. Bugfix: Flächen/Bahn/Wasser lagen vorher bis ~1 km verschoben (Delta-Ketten-Reihenfolge) – jetzt korrekt (Stadtfriedhof, Ludwigshain, Stadtpark, Eichelgarten). LIMIT angepasst; Straßenbäume/parkende Autos nutzen jetzt LIMIT statt ±616.
- **Fassaden** (`building-look.js`, `building-model.js`): 3D-Fensterrahmen, Sprossen, Fensterbänke, Läden mit Lamellen, Blumenkästen, Juliet-Geländer, Türrahmen mit Stufe, Rolltor-Rahmen, 3D-Markisen; echte Ladennamen aus OSM-POIs als Schild (145 Häuser), Farbe je Kategorie. Ein Detail-Mesh pro Haus (≈ 3700 Vertices im Schnitt, max. 15 660). Bestehende Exporte unverändert.
- **Straßenmöbel & Vegetation** (`world-props.js`, `world.js`, `world-tex.js`): Ampeln, Schilder, Poller, Fahrradbügel mit Fahrrädern, Buswartehäuschen, Litfaßsäulen, Brunnen, Pflanzkübel, Briefkästen, Hydranten; 3 Baumarten (Eiche, Straßenbaum, Konifere), Hecken, mehr Gras/Blumen, Blumenbeete. Zähler in `world.propStats`.
- **Fahrzeuge** (`world-traffic.js`, `models.js`): 4 Autotypen (Limousine, Kleinwagen, SUV, Van) mit Rundungen, Grill, Spiegeln, Kennzeichen, Felgen, Lichtern/Blinkern; Motorrad und Roller detaillierter. `makeCarGeos(type='sedan')` bleibt kompatibel; parkende Autos nutzen weiter die Limousine.
- **Licht & Post** (`world-atmo.js`, `main.js`, `ui.js`): neuer Himmel (mehrschichtige Wolken, Sonnenscheibe, Sterne), 3 Stimmungen neu, GTAO in Stufe `high` (abschaltbar mit `?gtao=0` oder `setGtao(false)`), Bloom + Grade stimmungsabhängig (Schärfe, Vibrance, Split-Toning, Vignette).
- **Spielplätze**: 8 OSM-Spielplätze in der neuen Karte; Ringstraße und Kapuzinerstraße/Ludwigshain voll ausgebaut. Residenzplatz (z ≈ −1714) liegt weiter außerhalb.
- **Geprüft**: Build ok; Browser (Stufe `high`, Abend/Tag): keine Konsolenfehler, Jolt bereit, LOD-Warteschlange läuft leer, Screenshots `shots-eval/v14-abend-high.png`, `v14-tag-high.png`, `v14-dammstrasse.png`, `v14-spielplatz.png`. **Nicht geprüft**: Nacht-Stimmung nach dem Umbau, lange Fahrt, Handy, Sichtbarkeit der Ladenschilder im Detail.

## Nachtrag 4.4 – Fassaden nach echtem Wandraster & Dächer (Haus-Überarbeitung)

Ausgangsproblem: Die LoD2-Wandraster sind in viele kleine Flächen zerlegt (Erker, Vorbauten, Giebel,
Staffelgeschosse; bei großen Gebäuden bis über 100 Stück). Die alte Fassade hat auf **jede** dieser
Flächen eine 4×4-Kachel geklebt und sie nach Wandhöhe wiederholt. Ergebnis: Reihen kleiner Zufallsfenster,
Fenster mitten im Giebel/Dachbereich, Türen an wechselnden Stellen, keine gemeinsame Achse. Die Dächer
hatten nur eine grobe Planar-UV und keine Traufe/First-Kante – von vorn wirkte die Giebelfläche wie eine Wand.

Was jetzt anders ist:

- **Echte Wandgruppen statt Flächen-Flickenteppich** (`game/src/facade-layout.js`, neu): Koplanare Wandstücke
  werden zu einer logischen Wand zusammengefasst (gleiche Außenrichtung, gleiche Ebene, Lücke ≤ 1 m).
  Jede Wand bekommt eine eigene Kachel in einem 512er-Fassadenatlas je Haus (Kachelgröße aus Grundrisslänge
  × Wandhöhe, 5,2–46 px/m, die 26 größten Wände eines Hauses; der Rest bleibt einfarbig).
- **Ein Raster je Haus, nicht je Fläche**: Traufhöhe aus LoD2, Geschosszahl aus OSM `building:levels`
  (92 Häuser) oder aus der Traufhöhe geschätzt; **alle** Wände des Hauses teilen dieselbe Geschosshöhe.
  Je Wand: gleichmäßige Fensterachsen (Abstand nach Stil 2,4 m Altstadt / 3,05 m Wohnblock / 3,6 m Gewerbe /
  3,1 m Kirche), Fenster über alle Geschosse exakt in derselben Spalte, gleiche Größe, Abstand zur Traufe.
  Kein Fenster kann über die echte Wandfläche hinausragen (Fit-Prüfung gegen das LoD2-Polygon).
- **Giebel bleiben Giebel**: Über der Traufe wird nur Wandfarbe gezeichnet, dazu 1–3 mittig sitzende
  Giebelfenster (nur wenn sie in die Dreiecksfläche passen) – bei Kirchen ein Rosenfenster bzw. ein
  schmales Spitzbogenfenster. Keine Fensterreihen mehr im Dachbereich.
- **Türen**: echte OSM-Hauseingänge (Knoten mit `entrance`/`door`) werden der nächsten Erdgeschosswand
  und der passenden Fensterachse zugeordnet (13 Häuser im Korridor). Wo kein Eingang gemappt ist, sitzt
  eine Tür im Erdgeschoss der Ladenwand bzw. der größten Erdgeschosswand – nie doppelt pro Wandphase.
- **Läden**: Die Wand zum OSM-POI wird zur Ladenwand: Schaufenster mit Auslage, Glas- oder Rolltor,
  Faschenband, 3D-Markise, echtes Namensschild (101 Häuser mit Schild). Obergeschosse darüber normal.
- **Stile**: Altstadthaus (Sprossenfenster, Läden, Blumenkästen, Gesims), Wohnblock (große Fenster,
  Juliet-Geländer), Gewerbe (breite Fenster/Rolltore), Kirche (Spitzbogenfenster mit Maßwerk, Rosenfenster,
  Architekturportal), Schuppen/Garage (fast geschlossen). Balkone sitzen jetzt an einem echten Fenster
  (Tür wird zur Balkontür) statt an einer zufälligen Grundrisskante.
- **Dächer** (`game/src/building-model.js`): Ziegel-UVs laufen jetzt entlang der Dachneigung (Falllinie und
  Traufrichtung, 2,4 m je Kachel), nicht mehr planar von oben. Dazu 3D-Traufen/Rinnen, Firstziegel und
  Ortgangbretter aus den echten Dachkanten, Kranzgesims an der Traufe, Schornstein wie vorher. Flachdächer
  bekommen ein Attika-/Gesimsband. Damit ist die Dachfläche als Ziegel-/Schindeldach lesbar und die
  Giebelwand bleibt Wand.
- **3D-Details** (Fensterrahmen, Sprossen, Bänke, Läden, Blumenkästen, Juliet-Geländer, Türrahmen mit Stufe,
  Markisen, Balkon, Gesims, Schildträger) werden aus demselben Layout erzeugt wie die Textur – sie sitzen
  exakt auf den gezeichneten Fenstern. Ein Detail-Mesh je Haus (im Schnitt ≈ 2.600 Vertices, größte Häuser
  bis ≈ 29.000). Nachtkarte (Emissive) nutzt dieselben Fensterkoordinaten; Fenster leuchten nur, wo sie
  auch gezeichnet sind.
- **Echte Hausangaben** (`tools/build-osm-details.mjs` → `game/src/city-osm.js`, neu): OSM-Gebäude werden
  über Grundriss/Überlappung den LoD2-Häusern zugeordnet. Übernommen: 92× Geschosse, 149× Dachform,
  83× Fassadenfarbe, 12× Dachfarbe, 103× Name, 695× Adresse, 13 Häuser mit echten Eingängen
  (© OpenStreetMap-Mitwirkende, ODbL).
- **Dateien**: `game/src/facade-layout.js` (neu), `game/src/city-osm.js` (neu), `tools/build-osm-details.mjs` (neu),
  `game/src/building-look.js` und `game/src/building-model.js` neu geschrieben; Exporte (`ensureBuilding`,
  `makeFacadeCanvases`, `photoFrame`, `cellHash`, `makeBuildingGeometry`, `makeWallMaterial`, `setWallDetail`,
  `makeNearModel`, `disposeNearModel`, `makeFacadeDetails`) bleiben gleich. `package.json` → 4.2.0.

**Ehrliche Einordnung / Grenzen:** Freie Karten (OSM) und das amtliche LoD2-Modell enthalten **keine**
Fenster- oder Türpositionen je Fassade. Echt sind: Grundriss, Wandflächen, Trauf-/Firsthöhe, Dachform und
Dachfarbe (LoD2/DOP20) sowie Geschosse, Farben, Namen und Eingänge, wo OSM sie hat. Die Zahl und Lage der
Fenster wird daraus regelmäßig berechnet (eine Achse je ~2,4–3,6 m, ein Fenster je Achse und Geschoss) –
sauber und plausibel, aber **nicht** fotografisch exakt. Fassadenfotos (Mapillary, Wikimedia) wurden nicht
ausgewertet. Die fernen Foto-Billboards (6 Tag- + 2 Nachtseiten, `impostors/*.webp`) wurden **nicht** neu
gebacken: ab ca. 96 m Entfernung zeigen sie noch den alten Back-Stand, näher heran (3D-Modell) den neuen.

**Geprüft:** `npm run build` ok (Chunk ≈ 6,6 MB). Node über alle 4825 Häuser: Layout + Geometrie ohne Fehler
(0 Ausnahmen, im Schnitt 27 Fenster je Haus, max. 446 bei einem großen Gebäude). Browser (Stufe `high/low`,
Abend/Tag/Nacht): keine Fehler/Warnungen der Hausbuilder in der Konsole, LOD-Warteschlange läuft leer;
Screenshots: `shots-eval/v16-laden.png` (Laden mit Schild/Markise, Obergeschosse), `shots-eval/v16-abend.png`
(Altstadtstraße), `shots-eval/v15-rathaus-nw.png` (Altstadt mit Giebelhäusern, Kirche), `shots-eval/v15-luft-nah.png`
(Luftbild: Dächer, Giebel, Kirche), `shots-eval/v15-nacht.png` (Nacht mit leuchtenden Fenstern),
`shots-eval/v15-muehlstrasse.png` (Flachdach-Gebäude). Fahrprobe in Stufe `high` (1080 Schritte ≈ 18 s,
~3,7 ms je Schritt ohne Bild): Warteschlange blieb 0, keine Physik-/Modellfehler.
**Nicht geprüft:** FPS auf echter Hardware/Handy, lange Fahrt durch den ganzen Korridor, jedes einzelne der
4825 Häuser von Hand, ferne Foto-Billboards (alter Stand), Fenster auf Rückseiten/Fassaden ohne OSM-Angaben.

## Nachtrag 4.5 – Steuerung anpassbar & echte Hausfarben (Version 4.3.0)

**Steuerung** (`game/src/controls.js` neu; `ui.js`, `main.js`, `index.html`, `style.css` angepasst):

- **Tastenbelegung frei änderbar**: 15 Aktionen (Gas, Bremse/Rückwärts, Links, Rechts, Drift, Boost, Auftrag, Garage, Kamera, Karte, Licht, Hupe, Reset, Ton, Pause).
  In *Pause → Steuerung, Tasten & Gamepad → Anpassen* (auch über *Titel → Steuerung → Tasten & Lenkung anpassen*) steht jede Aktion mit ihren Tasten.
  **Ändern** nimmt die nächste gedrückte Taste auf (Esc bricht ab), **Weg** entfernt die Taste ganz, **Tasten auf Standard** stellt alles zurück.
  Ist eine Taste schon belegt, wird sie der anderen Aktion weggenommen (keine Doppelbelegung). Esc bleibt fest für Pause/Menü, Tab fest für die Karte, F1 fest für die Messung.
  Die Hilfe-Tabelle zeigt immer die aktuelle Belegung. Gespeichert wird in `localStorage` unter `oberpfalzride.controls.v1` (getrennt vom Spielstand, „Spielstand löschen“ lässt die Steuerung in Ruhe).
- **Gamepad** (Gamepad-API, Standardbelegung): linker Stick oder Steuerkreuz lenkt analog, RT Gas, LT Bremse (B/Kreis bremst auch), A/Kreuz Drift, X/Quadrat oder RB Boost, Y/Dreieck Auftrag, LB Kamera, Steuerkreuz hoch Garage, Zurück-Taste Karte, Steuerkreuz runter Licht, R3 Hupe, L3 Reset, Start Pause. Im Titel startet A oder Start das Spiel, in der Pause geht es mit Start weiter. Verbinden trennt der Browser selbst (USB/Bluetooth); im Steuerungs-Menü steht der Name des Controllers, beim Verbinden kommt ein Hinweis.
- **Lenkung umschaltbar** (drei Modi, gilt für Tastatur, Touch und Gamepad zusammen):
  - **Knöpfe**: wie bisher links/rechts mit Tasten, Touch-Knöpfen oder Gamepad-Stick.
  - **Handy neigen**: `deviceorientation` (auf iOS mit Erlaubnisabfrage). Beim Umschalten wird die jetzige Haltung als Nullpunkt genommen, ±22° sind Vollausschlag, kleiner Totbereich, weich nachgeführt. Schalter **Neigung umkehren**; klare Meldung, wenn kein Sensor da ist oder der Browser nicht erlaubt.
  - **Lenkrad**: eigenes 3D-Widget unten links (über der Minimap). Mit Finger oder Maus drehen, max. ±117°, lässt man los, dreht es sich in die Mitte zurück. Im Neige- und Lenkradmodus werden die Links/Rechts-Touchknöpfe ausgeblendet.
- **Touch-Knöpfe anpassbar**: Editor *Touch-Knöpfe anpassen* mit Spielfeld: jeden Knopf mit dem Finger ziehen (Position wird als Anteil gespeichert), in der Liste per Chip an- und ausschalten (alle 15 Aktionen, z. B. Bremse, Hupe, Pause, Licht dazuholen oder wegnehmen). Standard: 10 Knöpfe an (links/rechts, Gas, Bremse, Boost, Drift, Auftrag, Garage, Kamera, Karte). „Alles auf Standard“ setzt zurück. Die Knöpfe im Spiel werden aus derselben Liste gebaut, funktionieren also auch nach dem Umbelegen der Tastatur.

**Hausfarben** (`game/src/house-colors.js` neu, `building-look.js` angepasst):

- **Schützenstraße 8 ist jetzt rosa** (`0xe6a0ae`) – wie vom Bewohner gemeldet. Die alte gelbe Farbe kam aus der Zufallspalette.
- **Ehrliche Grenze:** Freie Daten haben **keine** Fassadenfarben für alle Häuser. Das amtliche LoD2-Modell kennt keine Farben, das Luftbild DOP20 zeigt nur Dächer (daraus kommen die echten Dachfarben). OpenStreetMap hat im Kartenbereich nur bei 104 Gebäuden ein `building:colour` (83 davon sind LoD2-Häusern zugeordnet, z. B. weiß, gelb, grau, rot, braun, orange, blau, beige) – diese 83 Häuser tragen ihre echte Farbe. Die übrigen rund 4700 Häuser haben weiter eine Farbe aus der Palette je Hausart, also **nicht** die echte Farbe. Für alle Häuser bräuchte man Straßenfotos (z. B. Mapillary, kostenloser Schlüssel nötig) oder Angaben von Anwohnern. Gemeldete Farben können in `house-colors.js` als `'Straße Nr': 0xRRGGBB` eingetragen werden; das ist die einzige derzeit mögliche Quelle für „alle Häuser echt“.

**Geprüft:** Build ok (Chunk ≈ 6,7 MB). Browser (Stufe low, 1024×653):
- Standardtasten fahren wie vorher (W → 10,3 m/s nach 1 s); nach Umbelegen von Gas auf I fährt W nicht mehr, I schon; Bremse auf „Weg“ → S bremst nicht mehr; Zurücksetzen stellt Standard wieder her.
- Lenkrad: Ziehen um 90° → `steer` 0,75, Spieler lenkt 0,77, Rad dreht sichtbar, Loslassen → 0. Neigung: mit synthetischen `deviceorientation`-Ereignissen (gamma 20 → Nullpunkt, gamma 35 → 0,68; Umkehren → −0,68; zurück → 0).
- Gamepad: mit simulierten Gamepad-Daten (Xbox/PlayStation-Standard): Erkennung + Name, RT Gas (7,1 m/s), Stick 0,7 → Lenkung 0,57, Start pausiert/weiter, Y startet im Titel, Trennen setzt Gas zurück.
- Touch: Knopf halten beschleunigt, Loslassen stoppt, Karte-Knopf öffnet/schließt; Editor: Ziehen verschiebt (0,60/0,50 gespeichert), Chips schalten Bremse aus / Licht an, Standard setzt zurück; Layout im HUD sichtbar (10 Knöpfe).
- Hilfe-Tabelle mit 17 Zeilen aus der aktuellen Belegung; Esc schließt Steuerung → Hilfe → Pause in der richtigen Reihenfolge. Keine Fehler in der Konsole (nur GL-Performance-Hinweise).
- Screenshots: `shots-eval/v18-steuerung.png`, `v18-touch-editor.png`, `v18-touch.png`, `v18-lenkrad.png`, `v18-schuetzen8-rosa.png`.
**Nicht geprüft:** echtes Gamepad, echtes Handy-Neigen (nur synthetische Ereignisse), Touch-Bedienung auf einem echten Handy/APK, FPS auf echter Hardware, Gamepad-Tastenbelegung abweichend vom Standard-Layout.

## Nachtrag 4.6 – Neuer Startbildschirm & Autoradio (Version 4.4.0)

**Startbildschirm** (`game/index.html`, `game/src/style.css`, `game/src/main.js`, Schrift `game/src/fonts/`):

- Neues Layout über der Abend-Szene: Marken-Zeile als Pill, große Überschrift in der schmalen Schrift **Barlow Condensed** (SIL OFL, eingebettet, kein CDN), kurzer Einleitungssatz, klare Knöpfe (amberfarbenes „Losfahren“ mit Pfeil, „Garage“, „Steuerung“).
- Fakten-Leiste mit aktuellen Zahlen: 4.825 echte Häuser, 45 Fahrzeuge, 6 Aufträge, 42 Energiezellen, 6 Rampen (vorher standen dort veraltete Zahlen wie 1.700 Gebäude).
- **Radio-Karte** auf dem Titelbild: Sender, Frequenz, Titel, Interpret, Fortschrittsbalken, Zurück/Abspielen/Weiter, Senderwechsel und Musik-Credit. Die kleinen Equalizer-Balken bewegen sich nur, wenn Ton läuft.
- Ladehinweis „Stadt wird geladen …“ oben rechts, verschwindet nach dem ersten gerenderten Bild.
- Handy: eigene Regeln für schmale und flache Bildschirme (Radio-Karte volle Breite, kompaktere Abstände).

**Autoradio** (`game/src/radio.js` neu; `audio.js`, `ui.js`, `main.js` angepasst):

- Der alte, selbst erzeugte Synthwave-Loop aus WebAudio-Oszillatoren ist komplett entfernt. Die Musik kommt jetzt als echte MP3-Dateien von **Kevin MacLeod** (incompetech.com) unter **CC BY 4.0** – menschlich komponiert, keine KI-Musik, keine Kürzungen.
- Drei Sender mit je drei Titeln: **Radio Oberpfalz** (Rock: Big Rock, Twisted, Exhilarate), **Nachtfahrt** (Synthwave/Electro: Brain Dance, Cloud Dancer, Newer Wave), **Altstadtfunk** (Funk/Jazz: Funky Chunk, Rocket Power, Apero Hour).
- Die Dateien liegen in `game/public/radio/` (9 MP3, 96 kbit/s, zusammen ca. 22 MB, auf −15 LUFS angeglichen). Ein Titel läuft nach dem Ende automatisch weiter; fehlende oder kaputte Dateien werden übersprungen (höchstens eine Runde, dann Radio aus).
- Bedienung: Titelbild (Abspielen/Pause, Titel zurück/weiter, Sender wechseln); im Spiel HUD-Knopf **Radio** oben rechts (nächster Sender, mit Einblendung); Pause: Radio An/Aus und Sender zurück/weiter. Zustand (an/aus, Sender, Titel) wird in `localStorage` unter `oberpfalzride.radio.v1` gespeichert.
- Der Ton läuft über den Musik-Bus der WebAudio-API; der Ton-Schalter (M) schaltet auch das Radio stumm. Motor, Wind, Hupe und Crash bleiben synthetisch aus WebAudio.
- Wegen der Browser-Regel startet Ton erst nach einer Nutzer-Geste. „Losfahren“, „Garage“, „Steuerung“ und die Radio-Knöpfe auf dem Titelbild starten das Radio automatisch, wenn es an ist.
- Credits und Lizenz: `docs/RADIO-CREDITS.md`; der Kurz-Credit steht auf dem Titelbild und in der Hilfe.
- **Ehrlich:** Es ist Instrumentalmusik (Rock, Electro, Funk/Jazz) von einem menschlichen Komponisten, kein Radiosong mit Gesang aus einem echten Sender. Die Titel sind vollständig und lizenzkonform eingebunden.

**Geprüft:** Build ok (Chunk 6,7 MB; `dist/` mit Radio und Schrift 34 MB). Browser (Stufe `low`, Cloud-Browser, 1024×659):
- Titelbild: alle Angaben und Buttons sichtbar, kein Scrollen; Barlow Condensed geladen; Ladehinweis nach dem ersten Bild weg; keine Konsolenfehler.
- Radio: Play-Knopf am Titelbild startet die Wiedergabe (echter Klick); am Musik-Bus der WebAudio-API lag ein Signal mit Spitze 0,45 an, `currentTime` lief, Kontext `running`. Auch nach einem Neuladen startet „Losfahren“ das Radio (Titel und Sender aus dem Speicher: Radio Oberpfalz, Twisted).
- Titelende simuliert (letzte 0,3 s): automatisch weiter von Big Rock auf Twisted, Wiedergabe läuft weiter. Titel zurück/weiter, Senderwechsel (Titelbild, HUD-Knopf mit Einblendung, Pause ‹ ›) und An/Aus in der Pause geprüft; Ton-Schalter setzt den Master auf 0. Zustand bleibt nach Neuladen erhalten (Sender, Titel, an/aus).
- Layout ohne Überlauf (Höhe/Breite geprüft): 1280×800, 1024×659, 844×390 (zweispaltig), 667×375, 568×320 (kompakt), 390×844.
- Screenshots: `shots-new/title-44-desktop.png`, `title-44-landscape.png`, `title-44-compact.png`, `title-44-portrait.png`, `v22-hud-radio.png`, `v22-pause-radio.png`.

**Nicht geprüft:** Klang und Lautstärke mit eigenen Ohren (der Cloud-Browser hat keinen hörbaren Ausgang; gemessen wurde nur das Signal), Radio auf einem echten Handy / in der APK, Wiedergabe über alle neun Titel hintereinander, Verhalten bei fehlender MP3 (Code blättert weiter, nicht provoziert).

## Ordner-Plan (was bleibt, was dazukommt)

| Bereich | Datei | Status |
|---|---|---|
| Fahrwerk, Kamera, HUD, Minimap, Aufträge | `game/src/main.js`, `ui.js`, `map-draw.js`, `streets.js`, `vehicles.js`, `models.js` | bleibt, kleine Ergänzungen (Kamera-Roll, Partikel, Minimap-Verkehr, F1-Overlay) |
| Welt | `game/src/world.js` | überarbeitet (Texturen, Wind, Schatten-LOD, Dispose, NavMesh/Jolt-Anbindung) |
| Texturen | `game/src/world-tex.js` | neu geschrieben (Asphalt, Putz, Ziegel, Gras, Hazard) |
| Atmosphäre | `game/src/world-atmo.js` | bleibt (Abend / Tag / Nacht) |
| Verkehr | `game/src/world-traffic.js` | überarbeitet (Jolt-Karosse, NavMesh-Umfahrung) |
| Physik | `game/src/physics.js` | neu (Jolt WASM) |
| NavMesh | `game/src/nav.js` | neu (Recast) |
| Haus-LOD | `game/src/impostors/*.webp`, `impostor-data.js`, `bake.js`, `bake.html` | neu (Foto-Atlas für Häuser in mittlerer Entfernung) |
| Doku | `docs/UPGRADE.md` | neu |
| Steuerung | `game/src/controls.js`, `game/src/house-colors.js` | neu (Tastenbelegung, Touch-Knöpfe, Lenkung, Gamepad; gemeldete Hausfarben) |

## 27 Bereiche (Block A + C-Optik, danach Block B + Physik/Verkehr/Effekte)

Status: **ja** = eingebaut und im Build/Node/Browser geprüft, **teil** = eingebaut, nur teilweise geprüft,
**Konzept** = nicht eingebaut, nur als Vorlage dokumentiert, **nein** = bewusst nicht übernommen.

### Block A – 3D-Optik, Welt & Performance

1. **Renderer-Setup** – three.js 0.187, `PCFSoftShadowMap`, Tone-Mapping bleibt, Qualitätsstufe über `?q=high`. *ja*
2. **PBR-Materialien & Shader** – `MeshStandardMaterial` mit Map/Roughness/Bump/AO für Asphalt, Putz, Ziegel, Gras; Pfützen über Roughness-Map; Blätter mit Wind-Shader-Hook (`onBeforeCompile`). *ja, Optik im Browser nicht gesichtet*
3. **Lighting, Schatten & IBL** – Sonne mit weichen Schatten, Schattenradius der Bäume nach Kachel-Entfernung; Umgebungskarte bleibt. *ja*
4. **Atmosphäre, Fog & Post** – drei Stimmungen (N), Nebel und Lichter bleiben; kein neuer Post-Stack (Bloom/ACES aus dem Video nur als Konzept, three.js-Standard-Tonemapping bleibt). *teil*
5. **Texturen & Kompression** – prozedurale Canvas-Maps statt Flachfarben; Haus-Foto-Atlas als WebP (ca. 4,5 MB); gesamt deutlich unter dem 5-GB-Budget. *ja*
6. **Prozedurale Architektur** – LoD2-Häuser (Grundrisse, Höhen, Dachformen, Dachfarben aus DOP20) bleiben; Fassaden/Fenster weiter prozedural – nicht eins zu eins. *teil*
7. **Weathering & Decals** – Pfützen-Roughness, Schmutz-AO in den Map-Generatoren; keine Reifenspuren als Decals. *teil*
8. **Vegetation & Foliage** – Blattmaterial mit Wind, Schatten nur bis mittlere Entfernung. *ja*
9. **Geometrie-Optimierung & Instancing** – Straßen, Laternen, Bäume, Autos, Trümmer als `InstancedMesh`; `dispose()` beim Entladen von Kacheln. *ja*
10. **Chunk-Streaming & LOD/Culling** – 80-m-Kacheln, 280 m Radius, Cache ≤ 72; Häuser: echtes Modell nah, Foto-Atlas mittel, Weg weit. *ja*
11. **Asset-Pipeline & Build-Größe** – alles aus Code + LoD2/DOP20/OSM; Build-Bundle ca. 6,4 MB (inkl. Jolt WASM, eingebettet). *ja*
12. **Frame-Time-Profiling & Visual QA** – F1-Overlay (FPS, Jolt, NavMesh, LOD); Visual QA: Screenshots nur älter vorhanden, neue Optik nicht gesichtet. *teil*

### Block B – Bewegung, Physik & Game-Feel

13. **Vehicle Controller** – eigenes Raycast-Fahrwerk bleibt (230 km/h, Drift, Boost). *ja*
14. **Fixed-Timestep & Physics-Integration** – Fahrwerk 120 Schritte/s; Jolt-Schritt pro Frame (`phys.step`), 86 Haus-Collider + Auto-Boxen + Trümmer (max. 40) auf 900×900 m Boden. *ja (Node/Init im Browser)*
15. **Kollisions-Meshes & Raycasting** – Haus-Kollision jetzt über Jolt-Boxen (achtreue Rechteckprüfung `phys.carHit` statt Kreis), Autos als Jolt-Boxen. *teil – Crash mit Auto in der Fahr-Szene nicht durchgespielt*
16. **Kamera & Damping** – Kamera neigt sich mit der Schräglage (Roll). *ja*
17. **Animation & Clip-Blending** – keine Änderung (Fahrer/Modell bleibt). *nein*
18. **Game-Feel & Juice** – Funkenstaub bei Kontakt, Reifenspray, Trümmerteile fliegen physikalisch, Crash-Ton mit Panning. *teil – Kontakt-Funken ungeprüft, OnContactAdded feuerte im Node-Test nicht*
19. **3D-Audio & Mixing** – `crashAt` mit Stereo-Pan je nach Richtung; Motorton bleibt. *ja*
20. **HUD & UI/UX** – HUD/Minimap bleiben; Minimap zeigt Verkehrspunkte; F1-Leistungsanzeige. *ja*

### Block C – Video-Bausteine (1-%-Regel)

21. **Wicked Engine** – nur Referenz (Atmosphäre/Raytracing-Ideen aus dem Video), nichts übernommen. *Konzept*
22. **Jolt Physics** – nativ eingebunden (`jolt-physics` 1.1.2, WASM, cm-Skala): Statik-Collider der Häuser, dynamische Auto-Boxen, Trümmer-Boxen, Karacho-Rechtecktest. *teil (s. 14/15)*
23. **Effekseer** – Workflow als Vorlage für Partikel (Reifenspray, Funken, Staub); umgesetzt mit eigenen Partikeln in three.js, Effekseer selbst nicht eingebunden. *teil*
24. **Terrain3D** – Konzept: Neumarkt ist flach (LoD2 auf Bodenhöhe), keine Höhen/Böschungen nötig. Nicht eingebaut. *Konzept*
25. **Voxel Tools** – Konzept: lokale Trümmerzertellung; umgesetzt sind nur Jolt-Trümmerboxen, keine Voxel-Deformation. *teil*
26. **Material Maker** – Pipeline als Vorlage; Asphalt-/Putz-/Ziegel-Maps werden prozedural per Canvas erzeugt (keine Material-Maker-Dateien). *teil*
27. **Recast Navigation** – nativ eingebunden (`recast-navigation` 0.44): NavMesh aus allen 699 Straßen (cs 2/ch 1, 2.672 Dreiecke), Autos fragen `path()` ab und umfahren Hindernisse, wenn der NavMesh-Weg > direkt + 25 m ist. *ja (Node + Init im Browser, ready: true)*

## Nativ oder nur Referenz (Quellen)

| Quelle | Nutzung | Lizenz |
|---|---|---|
| `jrouwe/JoltPhysics` (über `jolt-physics` npm) | **nativ** – Physik-Engine | MIT |
| Recast Navigation / `isaac-mason/recast-navigation-js` 0.44 | **nativ** – NavMesh + Pfade | Zlib (Recast/Detour) / MIT (JS-Port) |
| `turaszkij/wickedengine` | Referenz (Atmosphäre, Licht) | MIT |
| `effekseer/Effekseer` | Referenz (Partikel-Workflow) | MIT |
| `TokisanGames/Terrain3D` | Referenz (Höhen) – nicht nötig, Stadt ist flach | MIT |
| `Zylann/godot_voxel` | Referenz (Voxel-Trümmer) – nicht eingebaut | MIT |
| `RodZill4/material-maker` | Referenz (prozedurale Maps) | MIT |
| CloudAI-X/threejs-skills, gamedev-skills/awesome-gamedev-agent-skills, freshtechbro/claudedesignskills | Skills als Leitlinien für Setup, Materialien, Performance, Kamera, Audio, UI; Kopien teils unter `skills/` | siehe jeweiliges Repo |

## Reel (Instagram DhiEZmkPY1J)

Das Video zeigt eine Nacht-Neon-Motorradszene mit zehn Stichworten: High-poly models, PBR textures,
Emissive maps, Image-based lighting, Soft shadows, Planar reflection, Roughness map, Atmospheric fog,
GPU particles, Bloom + ACES. Davon sind übernommen: PBR-Texturen mit Roughness-Map, weiche Schatten,
Nebel, eigene Partikel. High-poly-Modelle, Emissive-Maps, Planar-Reflexion und Bloom + ACES sind
nicht umgesetzt (Fahrzeuge bleiben stilisierte Grundkörper, kein Post-Stack).

## Geprüft / nicht geprüft

- `npm run build` läuft durch (Chunk ~6,4 MB).
- Node-Tests: Jolt-Init, 86 Haus-Collider, NavMesh aus 699 Straßen – `ready: true`, Pfad Start → Altstadt (13 Punkte).
- Browser (Preview, `?q=high`): keine Seitenfehler, Jolt `ready: true` (91 Körper), NavMesh `ready: true`.
- **Nicht geprüft:** tatsächliches Fahrgefühl, Crash mit Auto, Funken, FPS auf echter Hardware, neue Optik
  per Screenshot (Browser-Steuerung war zeitweise nicht erreichbar), Android-APK.

## Nachtrag 4.7 – Straßen, Kollisionen, Fahrzeuge (Version 4.5.0)

**Straßen und Möbel.** `game/src/street-rules.js` baut aus den OSM-Straßen einen räumlichen Index
(Abstand zur Fahrbahnkante, Kreuzungsradius). `world-props.js` setzt Ampeln, Poller, Schilder,
Pflanzkübel, Fahrradbügel, Briefkästen, Hydranten und Litfaßsäulen nur noch, wenn der Abstand zur
eigenen und zu jeder anderen Fahrbahn groß genug ist. Brunnen kommen ausschließlich aus
`plazaSites()`: Fußgängerplätze (Straßenklasse 3, kein Autoverkehr am Knoten, mindestens 6 m von
jeder Autofahrbahn). Laternen, Straßenbäume und parkende Autos prüfen im `world.js` dasselbe
(keine Kreuzungen, keine fremden Fahrbahnen). Zebrastreifen liegen bei Kreuzungsradius + 2,8 m.
`world.layoutAudit()` prüft alle gesetzten Möbel und meldet 0 Verstöße (Browser-Test, 1026 Möbel).
`node tools/check-city.mjs` prüft die Brunnenplätze und alle 4825 Häuser (Wände/Dächer vorhanden)
als statischen Test.

**Optik.** Asphalt-Textur ohne Fugenraster (das erzeugte die Kacheloptik), dunklerer Asphalt,
hellerer Gehweg, Bordsteinkante, weniger gesättigte Grünflächen. Hauswände mit `DoubleSide`, weil
10,4 % der LoD2-Wandflächen nach innen zeigen (Zählung in `check-city.mjs`) und bisher von außen
unsichtbar waren.

**Fahrzeuge.** Eigenes Bremslicht-Material je Fahrzeug, Lenker/Bordcomputer/Spiegel/Scheinwerfer
drehen um den Lenkkopf (`barSteer`), Scheinwerferkegel + Lichtfleck auf der Fahrbahn (Tageszeit
über `setHeadlightLevel`), optisches Einnicken beim Bremsen. Verkehrs- und Parkautos hatten
bereits Karosserieprofil, Fenster, Lichter und Räder und blieben unverändert.

**Geprüft.** `npm run build`; `node tools/check-city.mjs`; Browser (Cloud-Browser, `?q=low`, Software-WebGL):
keine Seitenfehler; `layoutAudit` 0 Verstöße; Fahrzeug fährt (45 km/h) und bremst (36 km/h nach
5 Schritten); Screenshots Schützenstraße (Tag), Hallertorstraße (Tag), Rathausplatz (Tag),
Schützenstraße (Nacht, Scheinwerfer/Bremslicht). **Nicht geprüft:** FPS auf echter Hardware
(Cloud-Browser ohne GPU: 0,5 fps), Fahren mit dem Finger auf dem Handy, APK auf einem echten Gerät,
Sichtprüfung der Kirche Münster aus der Nähe, Sichtprüfung des schmaleren Lichtkegels nach der
letzten Anpassung (nur noch einmal gebaut, nicht erneut aufgenommen).

## Nachtrag 4.8 – Stadt-Update: echte Spielplätze, kein KI-Verkehr, neues Motorrad (Version 4.6.0)

**Spielplätze aus echten OSM-Flächen.** `tools/build-playgrounds.mjs` liest die Rohdaten
(`game/osm/raw/osm-ways.json`, Korridor Bahnhof–NeuerMarkt) und erzeugt `game/src/playgrounds-data.js`
mit 6 öffentlichen Spielplätzen: 3 Fokus-Plätze, Wasserspielplatz und zwei kleine Plätze. Zwei Treffer
sind ausgeschlossen: ein Indoor-Platz (way/1206203715) und ein privater Platz (way/1241463232).
Fokus-Flächen: Ringstraße 1 (way/1115526859, 1.643 m²), Residenzplatz nahe Sparkasse (way/1099693245,
1.045 m²), Kapuzinerstraße/Ludwigshain (way/18796194, 1.166 m²). Die alte Kapuziner-Fläche lag falsch
und ist ersetzt. Am Residenzplatz gibt es aus OSM einen Rutsche-Knoten (49.28183, 11.46025).

**Aufstellung nur in der Fläche.** `game/src/playground-layout.js` (neu, reine Rechnung ohne three.js)
setzt die Geräte per Gitter-Suche in das echte Polygon: Rand- vor Innenplätzen, kein Überlapp
(Mindestabstand), zwei Tore auf den zwei längsten eingezogenen Kanten, Zaun entlang des eingezogenen
Polygons. `game/src/playgrounds.js` ist neu geschrieben (Schaukel, Korbschaukel, Rutschturm,
Kletterpyramide, Sandkasten, Wippe, Federtier, Karussell, Trampolin, Tipi, Pergola, Ufo, Spielhügel,
Grotte, Wasserspiel; Bänke, Mülleimer, Zäune) und bündelt jedes Gerät in 1–2 Meshes mit Vertexfarben
(12 Zeichenaufrufe für alle 6 Plätze). `world.js` filtert jedes Teil und jedes Zaunstück zusätzlich
gegen Fahrbahn, Gehweg, Häuser und Weltgrenze (`pgOk` / `pgFenceOk`). Geräte entstehen nur in den
echten Spielplatz-Polygonen; auf normalen Wiesen steht nichts.

**Kein KI-Verkehr, keine NPCs.** NavMesh und Fahrzeug-Verkehr sind aus `world.js` und `main.js` entfernt;
`world-traffic.js` enthält nur noch die Karosserie-Geometrie für parkende Autos. `world.cars` ist leer,
die Leistungsanzeige meldet „KI-Verkehr: aus (keine NPCs)“. Parkende Autos, Ampeln und Straßenmöbel bleiben.

**Motorrad neu aufgebaut** (`game/src/models.js`): `lean` → `chassis` (gefederte Masse mit Rahmen, Tank,
Sitz, Auspuff, Fahrer; taucht beim Bremsen ein und nickt) und `frontSteer` am Lenkkopf (Gabel, Vorderrad,
Schutzblech, Gabelbrücken, Lenker, Armaturen, Scheinwerfer, Spiegel). Das Vorderrad ist ein eigenes Kind
mit Drehpunkt an der Radachse, das Hinterrad bleibt am Rahmen. Dazu Bremslicht-Material, Scheinwerferkegel,
Soziusgriff, Kettenrad, Kettenschutz, Rasten und Cockpit. E-Roller bleiben unverändert. Ladenschilder
(`building-model.js`) tragen links eine in Code gezeichnete Logo-Runde (Sparkasse S, Apotheke A, VR, dm …)
und rechts den echten OSM-Namen; keine Originalgrafiken.

**Prüfungen.** `node tools/check-city.mjs` (erweitert): 4.825 Häuser, 40.697 gültige Wandflächen,
11.804 Dachflächen, 0 Häuser ohne gültige Wand, 0 schwebende Hüllen; 92 LoD2-Nullflächen (davon 77
vierpunktige Streifen mit nur zwei verschiedenen Punkten) werden übersprungen. Spielplätze: alle 6 Plätze
mit 0 fehlenden Geräten, 0 Überlappungen, allen Teilen innerhalb der Fläche und mit Abstand zu
Fahrbahn/Gehweg/Haus. Motorrad-Rig für naked, sport, touring, cruiser und electric: Lenkkopf, Vorderrad,
Lenk-Bogen und Radmittelpunkt geprüft. Ergebnis „Alle statischen Prüfungen bestanden“. Build:
`npm run build` ok (Chunk 6,64 MB). Node-Test der Spielplätze: 61 Geräte, 65 Zaunstücke, 12 Meshes,
235 ms, 0 übersprungen. Browser (Cloud-Browser, `?q=low`, Software-WebGL, Tag und Nacht): keine
Seitenfehler (nur WebGL-Warnungen zur Bildrate), `layoutAudit()` 0 Verstöße, `playgroundAudit()`
0 Verstöße, `cars` 0, NavMesh aus; Fahrprobe: 0 → 111,6 km/h in 2 s, Vorderrad-Lenkung 0,33 rad,
Räder drehen (61,5 → 87,9 rad), Rahmen taucht beim Bremsen 0,055 m ein und nickt 0,033 rad,
Schräglage 0,49; Screenshots `docs/04-spielplatz-ringstrasse.jpg`,
`docs/05-spielplatz-residenzplatz.jpg`, `docs/06-spielplatz-ludwigshain.jpg`,
`docs/07-ringstrasse-nacht.jpg` (Scheinwerferkegel und Bremslicht sichtbar).

**Ehrlich offen.** Die Kamera fährt in engen Straßen manchmal in eine Hauswand (beim Sichten am
Residenzplatz passiert; keine Kamerakollision). Die Geräte sind generische, stilisierte Bauten; außer
dem Rutsche-Knoten am Residenzplatz sind keine einzelnen Geräte-Standorte aus OSM bekannt. Fassadenfarben
und Fenster bleiben prozedural, Logos sind Näherungen aus Code (keine Mapillary-/Wikimedia-Dateien
geladen), die Logo-Runden wurden nicht aus der Nähe geprüft. LoD2 hat 37 nicht-ebene Wandflächen und
10,5 % nach innen zeigende Normalen (durch DoubleSide abgedeckt). Echte Bildrate auf Handy/GPU, APK
auf echtem Gerät und Touch-Steuerung wurden nicht geprüft.

## Nachtrag 4.9 – Korridor Schützenstraße 8 → NORMA (Version 4.7.0)

**Auftrag.** Die Strecke von der Schützenstraße 8 bis zum NORMA in der Stadt (Obere Marktstraße 8) sollte zuerst und so gut wie möglich fertig werden; der Rest der Stadt kommt später.

**Route.** Schützenstraße → Bahnhofstraße → Badstraße → Obere Marktstraße bis Haus 8. Als Linie in `game/src/corridor-data.js` (route) abgelegt, Länge rund 380 m.

**Läden.** `tools/build-corridor.mjs` liest die OpenStreetMap-Rohdaten (`game/osm/raw/`), sucht alle Geschäfte, Gaststätten, Banken, Apotheken und Optiker im Umkreis von 21 m um die Route (hinter NORMA, z < −300, nichts mehr) und ordnet jeden Laden einem echten LoD2-Haus zu. Dort wird die Wand gewählt, die zur Straße zeigt (Außennormale, Abstand zur Route). Der Laden bekommt ein Stück dieser Wand: Breite je Art (Supermarkt bis 10 m, Mode 7 m, Bäckerei 5 m, Café 4,6 m, Optiker 4,4 m …), mindestens 2,6 m, auf 0,35 m Abstand zu den Wandecken begrenzt. Überlappungen auf derselben Wand werden durch Verschieben oder Auslassen verhindert. Ergebnis: 31 Läden an 34 Wandstücken, 13 Arten, 0 ausgelassen (Hotelgasthof Dietmayr und O2 hatten keine freie Wand). C&A sitzt an der 8,6 m breiten Wand des Hauses Obere Marktstraße 6/7 (LoD2-Haus 2068), weil das LoD2-Haus dort die OSM-Grundrisse 6 und 7 zusammenfasst.

**NORMA.** Haus 1827 (Obere Marktstraße 8) hat eine gebogene Straßenfront aus vier kurzen Wandstücken. Alle vier bekommen eine NORMA-Front: das 6,2-m-Stück an der Straßenseite und das 9,3-m-Stück zum Vorplatz mit großem rotem Schild, die zwei kleinen Stücke (2,9 m, 3,7 m) als Schaufenster mit rotem Band. Dazu steht ein 3,5 m hoher Werbeturm (1,55 × 1,95 m Schild, zwei Seiten) an der Oberen Marktstraße bei (115,5, −258,5); die Prüfung stellt sicher, dass er weder auf der Fahrbahn noch im Haus steht.

**Darstellung.** `game/src/corridor.js` zeichnet je Laden ein Schaufenster (0,17–2,43 m) und ein Schild (2,52–3,12 m) auf einer eigenen `PlaneGeometry` 7 cm vor der Wand, mit `MeshBasicMaterial` (leuchtet auch bei Nacht, ohne Beleuchtungskosten). Schaufenster: zehn selbst gezeichnete Innenräume (Supermarktregale, Kleiderständer mit Puppe, Backwaren, Café-Tresen, Menütafel, Bank mit Automat, Apotheken-„A“, Brillen, Handys, Drogerie, Friseurspiegel, Reisebüro, Hotel-Rezeption), 512 × 256 px, als gemeinsame Textur je Art geteilt. Schilder: eigene Canvas je Laden (160 px/m, max. 1280 px breit), Farbe und Logo-Runde je Marke (NORMA rot/weiß mit N, C&A weiß/blau mit Doppelstrich, Deutsche Bank blau, Apollo-Optik rot, Klosterapotheke weiß/rot mit A, Telekom magenta, O2 blau, KiK rot …), sonst aus einer festen Palette nach Namenhash. 9 Markisen (Bäckereien, Cafés, Gastro) als schräge, gestreifte Flächen. Straßenschilder: blaue Tafeln mit weißer Schrift an grauen Stangen (Schützenstraße/Bahnhofstraße, Bahnhofstraße/Badstraße, Obere Marktstraße). Alles sind eigene Zeichnungen nach Vorbild, keine kopierten Logos.

**Prüfung.** `tools/check-city.mjs` prüft neu: jede Front liegt auf einer echten Grundrisskante ihres Hauses, Abschnitt innerhalb der Wand, Breite ≥ 2,5 m, Normale nach außen, innerhalb der Welt, keine Überlappung auf derselben Wand; Straßenschilder und Werbeturm stehen neben der Fahrbahn und außerhalb der Häuser. Ergebnis: „31 Läden an 34 Wandstücken (5 große Schilder, 13 Arten), 3 Straßenschilder, NORMA-Turm: ja …“, alle statischen Prüfungen bestanden. Browser (Cloud-Browser, Software-WebGL, `?q=low`): `world.corridorStats` 34 Fronten, 0 übersprungen, 9 Markisen, 3 Schilder, 1 Turm, 80 Flächen; `layoutAudit` 1273 Möbel / 0 Verstöße; `playgroundAudit` 0 Verstöße; keine Seitenfehler (nur WebGL-Warnungen der Software-Renderung). Screenshots: `docs/08` (Obere Marktstraße mit Läden), `docs/09` (NORMA + C&A), `docs/10` (Nacht). Build: Chunk 6,66 MB.

**Grenzen.** Die Läden sitzen an LoD2-Wänden; wo LoD2 und OSM leicht versetzt sind, kann ein Schild ein paar Dezimeter neben dem echten Eingang sitzen. Art und Anzahl der Schaufenster sind je Ladentyp gleich (keine Fotos); die Innenräume sind stilisiert. NORMA und C&A haben keine echten Grundriss-Daten für Verkaufsfläche oder Eingang; die Fronten sind aus der Straßenwand abgeleitet. Hotelgasthof Dietmayr und O2 fehlen als Front. Die Straßenschilder sind angenommene Standorte. Nicht geprüft: echte Bildrate auf Handy/PC, APK auf einem echten Gerät, Blick aus der Nähe auf jede einzelne Front.

## Nachtrag 4.10 – Korridor bis Kochlöffel, große Marken-Logos (Version 4.8.0)

**Auftrag.** Den Korridor von NORMA bis zum Kochlöffel weiterbauen. Die Schilder sollten größere Logos bekommen, damit man den Laden erkennt, und zwar in den Originalfarben (NORMA ist nicht nur rot).

**Route und Läden.** `tools/build-corridor.mjs`: Route um die Obere Marktstraße bis zum Kochlöffel verlängert (34 Routenpunkte, rund 560 m). Bis z < −296 gilt ein Band von 21 m, danach 25 m (damit Müller, Obere Marktstraße 51, und die Ostseite mitkommt) und auf dem breiten Platz vor dem Rathaus 27 m; Schluss bei z < −450 (hinter dem Kochlöffel). Neu: pro Laden werden alle zur Route schauenden Wände des Hauses der Reihe nach versucht; ist der Platz belegt, wird die Front schmaler (bis 2,6 m). Ergebnis: 61 Läden an 64 Wandstücken, 14 Arten, 1 ausgelassen (O2, Wand zu kurz); Hotelgasthof Dietmayr und Obst und Gemüse Nießlbeck sind jetzt dabei. Kochlöffel und Eilles sind große Schilder (5,6 m bzw. 5,0 m, Eilles als Café mit Markise). 5 Straßenschilder (neu: Obere Marktstraße/Bockwirtsgasse bei (51,5, −397,5), Obere Marktstraße am Rathausplatz bei (32, −442)).

**Darstellung.** `game/src/corridor.js`: Schild jetzt 0,70 m hoch (2,40–3,10 m; niedrigstes Erdgeschoss im Korridor 3,1 m), Schaufenster bis 2,36 m, Markisen ab 2,38 m. Canvas 200 px/m, Höhe 140 px, max. 1280 px breit. Marken-Logos als Emblem + Wortmarke, groß und mittig in Originalfarben (Farben nach öffentlich bekannten Markenfarben, Formen selbst gezeichnet): NORMA rot #D60F19, gelbe Bänder #FFCC00, orange Linien #FF6600, weißes NORMA; Müller orange Blüte #F16426 mit schwarzem M #282526; Kochlöffel taillengrün #00949E mit weißem Löffel; C&A rote Blütenranke #C31532 mit Serifenschrift; Tchibo gold #F0C674 auf blau #0B3D7A; Apollo-Optik blau #004E9E mit weißen und orangen Punkten #F49800; freenet blau #55ACEE / grün #B3DB7B; KiK Silberrahmen mit rotem KiK; Telekom magenta mit T aus Quadraten; O2 blau mit Luftblasen; Deutsche Bank blau mit Quadrat und Schrägstrich; Commerzbank gelb mit schwarzem Bogen; Vodafone rot mit weißem Komma-Kreis; Eiscafés mit Eisbecher und italienischer Trikolore; Apotheken mit rotem A im Ring; Eilles gold auf braun; H&M und Takko rote Wortmarke. Übrige Läden: rundes Zeichen mit 0,58 m Durchmesser und Name bis 0,52 m Schrifthöhe. Der NORMA-Werbeturm hat jetzt gelbe Bänder, weißen NORMA-Schriftzug, gelbe Adresse und ein weißes Angebotsfeld.

**Prüfung.** `node tools/check-city.mjs`: „Korridor Schützenstraße 8 → NORMA → Kochlöffel: 61 Läden an 64 Wandstücken (7 große Schilder, 14 Arten), 5 Straßenschilder, NORMA-Turm: ja …“, alle statischen Prüfungen bestanden. Browser (Cloud-Browser, Software-WebGL, `?q=low`, Bundle `index-s1LyvUFJ.js`): `world.corridorStats` 64 Fronten, 0 übersprungen, 17 Markisen, 5 Schilder, 1 Turm, 146 Flächen, keine schlechten Fronten; `layoutAudit` 964 Möbel / 0 Verstöße; `playgroundAudit` 0 Verstöße; keine Seitenfehler. Angesehen: NORMA-Front und Turm, C&A, Müller, H&M, Rathaus-Apotheke/Wittl, Eiscafe Lorenzo/Vodafone/Kochlöffel/Eiscafe Veneto bei Tag und Nacht, Obere Marktstraße mit Feihl/Änderungsschneiderei. Screenshots `docs/08`–`docs/14`.

**Grenzen.** Logos sind Näherungen, keine Originaldateien; auf sehr breiten Schildern steht das Logo mittig und füllt nicht die ganze Breite. Nicht geprüft: jede einzelne Front aus der Nähe, Ostseite des Platzes im Detail, echte Bildrate, APK auf echtem Gerät.
