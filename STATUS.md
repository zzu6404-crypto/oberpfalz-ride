# Oberpfalz Ride – Status (Version 5.6.0, 28.12.2026)

**Schwerpunkt 5.6.0:** Neumarkt steht als echte Blender-Szene da (4.825 LoD2-Häuser, Luftbild DOP20, 2.820 Bäume); sechs Render-Bilder in `blender/renders/`, Render 01 ist jetzt das Titelbild des Spiels.

**Schwerpunkt 5.5.0:** Neumarkt ist jetzt eine Insel: rundherum Meer bis zum Horizont, keine Zufalls-Berge mehr, Sandstrand und helles Flachwasser vor der Küste, unsichtbare Wand im Wasser. Klick auf die Stadtkarte teleportiert dorthin.

**Schwerpunkt 5.4.0:** Ampeln nur noch dort, wo es wirklich welche gibt (OpenStreetMap), Vorfahrt-Schilder, echtes Luftbild in Minimap und Stadtkarte, natürlichere Baumfarben (siehe unten).

**Schwerpunkt 5.3.1:** Fehler bei den echten Foto-Häusern behoben und Haus-LOD erweitert.

**Schwerpunkt 5.3.0:** echte Straßenmöbel, Brunnen, Kunst und Denkmäler aus OpenStreetMap (1.053 Objekte an echten Positionen), ein plastischeres Licht im Modus **Echt** (schräge warme Nachmittagssonne, weniger flaches Streulicht, mehr Kontrast) und die fünf Plugins/Skills aus dem Instagram-Reel DglFHf3hBou (heruntergeladen in `skills/` und als Konto-Skills registriert). Die Stadt-Recherche (Zahlen, Sehenswürdigkeiten, amtliche Geodaten) steht in [docs/stadt-recherche.md](docs/stadt-recherche.md).

## Version 5.6.0 – Blender-Modell der Stadt, Titelbild

- **Blender-Szene:** `blender/neumarkt.blend` (18,8 MB, Luftbild eingepackt) baut Neumarkt aus denselben echten Daten wie das Spiel: 4.825 LoD2-Häuser (40.789 Wandflächen, 11.804 Dachflächen), Luftbild DOP20 als Boden (1187 × 2374 m), 2.820 Bäume, 929 Straßen, 371 Flächen, 27 Gewässer, 56 Bahnlinien. Gebaut von `blender/build_neumarkt.py` mit Daten aus `tools/export-blender.mjs`; gerendert mit Cycles auf der CPU (24 Proben, 1600 × 900, 23–52 s je Bild). Kein gekauftes Plugin; Blender 4.2.3 LTS lief headless in der Cloud.
- **Sechs Render-Bilder** in `blender/renders/`: 01 Altstadt-Luftbild, 02 Münster/Rathaus, 03 Residenz/Altstadt, 04 Schützenstraße, 05 Gesamtstadt, 06 Marktplatz. Beschreibung, Kameras, Grenzen und Lizenzen in [blender/README.md](blender/README.md).
- **Titelbild im Spiel:** Render 01 (als `game/src/titel.jpg`, 284 KB) liegt jetzt hinter dem Startbildschirm (`game/src/style.css`: dritte Hintergrund-Ebene auf `.title-screen`, auch in den Handy- und Quer-Regeln). Text, Radio und Knöpfe bleiben gleich; die dunklen Verläufe halten den Text lesbar. Die Live-3D-Szene läuft weiter im Hintergrund, wird aber vom Bild verdeckt.
- **Was es nicht bringt:** Die Szene liefert keine neuen Stadtdaten – das Spiel baut dieselben LoD2-Häuser, Dächer, Bäume und dasselbe Luftbild schon selbst. Fassaden in Blender sind einfarbig (keine Fenster/Türen), Bäume Kugeln; außerhalb des Luftbilds ist der Boden grün. Beim Abgleich fiel kein falsches Haus und kein fehlendes Dach auf; die Render dienen als Vorlage für Bilder und Videos.
- **Prüfung:** `npx vite build` ok (Titelbild als Asset `dist/assets/titel-*.jpg`), `node tools/check-city.mjs` bestanden; Browser (Software-WebGL, `?q=mid`, `game/scripts/shot-title.mjs`): Startbildschirm zeigt das Blender-Bild auf Desktop 1280 × 720 und Handy 390 × 844, Klick auf „Losfahren“ startet das Spiel (Modus `playing`, Schützenstraße 8, Startbildschirm weg), 0 Konsolenfehler. Screenshots `fotos/5.6.0-titel-desktop.png`, `fotos/5.6.0-titel-handy.png`, `fotos/5.6.0-nach-start.png`. Die Render-Bilder wurden angesehen, aber nicht in der APK auf einem echten Handy geprüft.
- **Offen:** Keine Flugkamera im Spiel; die Blender-Szene ist nicht mit dem Spiel verbunden. Bäume, Fassaden und der Rand außerhalb des Luftbilds sind einfach. Keine Bildrate auf echter Hardware gemessen.
- **Version 5.6.0**, Build ok.

## Version 5.5.0 – Insel mit Meer, Teleport per Kartenklick

- **Insel statt Zufalls-Berge:** Die 24 erfundenen Hügel rund um die Stadt (`world.js`) sind entfernt. Land ist jetzt genau die Datenregion plus 12 m Uferrand (`ISLAND`: x −602…642, z −1012…642). Darunter liegt die Wiese, im Stadtbereich der graue Boden (beides auf die Insel begrenzt). Rund um die Insel: ein 10 m breiter Sandstrand, der von y −0,06 auf −0,20 ins Wasser abfällt, dann 36 m helles Flachwasser (Lagune) und dahinter tiefes blaues Meer bis 6000 m (Rechteckringe, in der Mitte offen, damit nichts mit dem Land flackert). Wasserhöhe `SEA_Y = −0,14`.
- **Unsichtbare Wand im Meer:** Neue Spielgrenze `ROAM` = Datenregion ± 70 m, also etwa 58 m vor der Küste im Wasser. Dort bremst die Wand sanft (Geschwindigkeit auf 0, kein Unfall, kein Ruckeln). Im Wasser sinkt das Fahrzeug bis auf −0,72 m ab (Räder unter Wasser), das Wasser bremst stark (etwa 11 km/h), man kann also hineinfahren, aber nicht wegschwimmen. Auf Land bleibt alles wie vorher.
- **Teleport per Kartenklick:** In der großen Stadtkarte (`K`) teleportiert ein Klick auf die Karte den Spieler an diese Stelle (`teleportToPoint` in `main.js`). Der Punkt wird auf `ROAM` begrenzt; liegt er in einem Haus, schiebt die Kollision den Spieler direkt daneben. Kamera springt mit, Karte schließt sich, ein Hinweis nennt die Adresse (z. B. „Teleport: Obere Marktstraße 51“). Die Karte zeigt den Hinweis „Klick auf die Karte: dorthin teleportieren“ und hat ein Fadenkreuz als Mauszeiger.
- **Minimap:** zeigt jetzt zuerst Meer (blau) und Land, darüber wie bisher das Luftbild.
- **Prüfung:** `npx vite build` ok, `node tools/check-city.mjs` bestanden; Browser (Software-WebGL, Tag, `?q=mid`, `game/scripts/shot-insel.mjs`): West-, Ost- und Südrand zeigen Strand und blaues Meer ohne Berge; Fahrt vom Land ins Meer (x −596 → −609, y −0,72, kein Unfall); Fahrt gegen die Wand endet exakt bei x −660; Kartenklick auf Müller (172, −232) setzt den Spieler vor den Laden (165,5, −230, Adresse „Obere Marktstraße 51“, Karte zu); Klick in die Karten-Ecke (640, 640) landet bei (635,5, 635,6); 0 Konsolenfehler. Screenshots `fotos/5.5.0-meer-west.png`, `fotos/5.5.0-strand.png`, `fotos/5.5.0-im-meer.png`, `fotos/5.5.0-stadtkarte-klick.png`, `fotos/5.5.0-teleport-mueller.png`.
- **Offen:** Das Meer ist eine glatte Fläche ohne Wellen und ohne Spiegelung der Stadt; die Küste ist ein gerades Rechteck (kein natürlicher Verlauf). Die Karte reicht nur bis ±640 m, der äußerste Meeresrand ist darauf nicht sichtbar. Keine Bildrate auf echter Hardware gemessen.
- **Version 5.5.0**, Build ok.

## Version 5.4.0 – echte Ampeln, Vorfahrt-Schilder, Luftbild-Karte

- **Ampeln nur noch echt:** `world-props.js` setzte bisher an jede große Kreuzung erfundene Ampeln (auch dorthin, wo rechts vor links gilt). Dieser Code ist entfernt. Ampeln kommen jetzt aus `game/src/city-traffic.js` (erzeugt von `tools/build-city-traffic.mjs` aus `game/osm/raw/neumarkt-full-2026-12-28.json`): 48 OSM-Ampeln (`highway=traffic_signals`) mit Fahrtrichtung. Rund um die Schützenstraße (Haus des Nutzers) steht innerhalb von 150 m keine Ampel. Jede Ampel hat einen Mast am rechten Fahrbahnrand, einen Arm über die Zufahrt und einen Kopf mit drei Lampen, die den ankommenden Autos entgegenschauen. Jedes Zeichen wird genau einmal gebaut (Kachel-Zuordnung `inCell`); der Mastplatz wird über `roadIndex` gesucht (neben der Fahrbahn, nicht auf einer anderen Straße, nicht im Haus).
- **Vorfahrt-Schilder:** 45 OSM-Zeichen (`highway=give_way` 38, `highway=stop` 7) als Dreieck „Vorfahrt gewähren“ (roter Rand, weiße Mitte) oder rotes Achteck mit weißem Balken, am rechten Fahrbahnrand.
- **Luftbild in Minimap und Stadtkarte:** `game/src/luftbild.jpg` (DOP20, 2048 × 4096 px, 1187 × 2374 m, aus `drive-karte/neumarkt-luftbild-2048.jpg`, Bayerische Vermessungsverwaltung, CC BY 4.0) liegt jetzt hinter Minimap und großer Karte (`map-draw.js`: `drawLuftbild`). Darüber dünne helle Straßenlinien, Straßennamen, Aufträge, Energiezellen, Rathaus und Kirchen. Ohne Bild fällt die Karte auf die gezeichnete Version zurück. Die Karten-Legende in `index.html` nennt die Bildquellen.
- **Bäume:** Laubgrün etwas dunkler und grüner (die alten Töne wirkten im Echt-Licht gelb-grün wie Neon).
- **Prüfung:** `npm run build` ok, `node tools/check-city.mjs` bestanden; Browser (Software-WebGL, Tag, `?q=mid`): Minimap und Stadtkarte mit Luftbild, echte Ampeln an der Kreuzung Gartenstraße/Ringstraße (Mast, Arm, rote und grüne Lampen), Vorfahrt-Schild an der Bahnhofstraße; `layoutAudit` 0 Verstöße, 0 Konsolenfehler. Screenshots `fotos/5.4.0-ampel-kreuzung.png`, `fotos/5.4.0-ampel-nah.png`, `fotos/5.4.0-minimap-luftbild.png`, `fotos/5.4.0-stadtkarte-luftbild.png`.
- **Offen:** Ampelphasen sind fest (je Standort abwechselnd rot/grün), keine echte Verkehrssteuerung. Nur Ampeln/Schilder innerhalb ±612 m (Grenze der Straßenmöbel) werden gebaut, und nur die in geladenen Kacheln (26 von 48 Ampeln liegen im Fenster). Manche Zeichen stehen hinter Bäumen oder parkenden Autos. Keine Bildrate auf echter Hardware gemessen.
- **Version 5.4.0**, Build ok.

## Version 5.3.1 – Foto-Häuser wieder in 3D, Häuser bis 160 m als 3D-Modell

- **Ursache der „verschimmelten“ linken Seite:** Die 21 Häuser mit echtem Foto-Aussehen (`game/src/house-looks.js`: Schützenstraße 1–29, Gartenstraße 12) speichern ihre Türfarbe als Hex-Zahl (z. B. `0x5a3c26`). `drawDoorPx` in `game/src/building-look.js` übergab diese Zahl an `addColorStop`, was einen `SyntaxError` auslöste. `makeNearModel` brach ab, `lodUpdate` markierte das Haus als `_bad` und zeigte dauerhaft das unscharfe Foto-Billboard (4,5 px/m) – genau auf der linken Straßenseite des Startblicks. Die rechte Seite (Pinkhaus, ohne Foto-Regel) wurde normal als 3D-Haus gebaut und sah deshalb sauber aus. Fix: Türfarbe wird jetzt in einen CSS-Farbtext umgewandelt (`#rrggbb`), egal ob Zahl oder Text.
- **Geprüft:** Alle 4.825 Häuser bauen ihr 3D-Modell jetzt ohne Fehler (vorher 21 `_bad`).
- **Haus-LOD erweitert:** 3D-Häuser bis 160 m (vorher 96 m), Foto-Billboard erst danach; Fassadentextur 512 px unter 60 m, 256 px darüber (Hysterese 80 m), Modell-Cache 450 (vorher 260). Damit sind auch die Häuser am Straßenende und in der Altstadt scharf statt unscharfer Fotos.
- **Prüfung:** `npm run build` ok, `node tools/check-city.mjs` bestanden; Browser (Echt, Tag): Startblick, Schützenstraße 14 und Untere Marktstraße angesehen; `layoutAudit` 0 Verstöße. Screenshots `fotos/echt-tag-start-5.3.1.png`, `fotos/echt-schuetzen14-5.3.1.png`, `fotos/echt-altstadt-5.3.1.png`.
- **Offen:** Keine Bildrate auf echter Hardware gemessen (nur Software-WebGL); ferne Foto-Billboards ab 160 m bleiben bewusst Fotos in 4,5 px/m.
- **Version 5.3.1**, Build ok.

## Version 5.3 – echte Straßenmöbel, plastischeres Echt-Licht, Skills aus dem Reel

- **1.053 echte OSM-Objekte:** `tools/build-city-props.mjs` → `game/src/city-props.js` (28,8 KB): 255 Bänke, 198 Abfallkörbe, 99 Fahrradständer, 69 Infotafeln, 58 Denkmäler, 47 Kunstwerke, 66 Bushaltestellen, 25 Hydranten, 14 Brunnen, 11 Briefkästen, 2 Trinkbrunnen. `world-props.js` baut sie als 3D-Objekte (Bank, Korb, Tafel/Wegweiser, Skulptur/Statue, Gedenkstein, Brunnen, Haltestellenschild/Wartehaus, Hydrant, Briefkasten, Trinkbrunnen); `world.js` lädt sie je Kachel und lässt Zufalls-Objekte in der Nähe ausweichen.
- **Licht im Modus Echt behoben:** Vorher stand die Sonne fast senkrecht (Mittag) und Hemi/Fill/Umgebung/Dunst waren hoch – Wände hatten kaum helle und dunkle Seiten und wirkten blass und flach. Jetzt: schräge warme Nachmittagssonne (`sunDir [-0.78, 0.28, -0.55]`), mehr Sonnenlicht, deutlich weniger Hemi/Fill/Umgebungslicht, dünnerer Dunst, kräftigere natürliche Farben (Sat 1,22, Kontrast 1,15, leichte Vignette), blauer Himmel mit warmem Horizont. GTA-Stil bleibt unverändert.
- **Skills heruntergeladen** nach `skills/` (5 Repos, MIT/Apache-2.0): Claude Code Game Studios, Godogen, Sprite Gen, Unity MCP, Godot MCP; zusätzlich als Konto-Skills `claude-code-game-studios`, `godogen`, `sprite-gen`, `unity-mcp`, `godot-mcp` registriert (liegen in jedem Chat bereit, klonen das Repo bei Bedarf nach). Unity MCP und Godot MCP brauchen Unity bzw. Godot und laufen in dieser Cloud nicht; Sprite Gen braucht einen Provider-Login/API-Key. Siehe `skills/README.md`.
- **Stadt-Recherche:** [docs/stadt-recherche.md](docs/stadt-recherche.md) mit amtlichen Zahlen (42.007 Einwohner, 626 Straßen, 9 Gemarkungen, 44 Ortsteile), Sehenswürdigkeiten, Brunnen, Museen, Denkmalquellen und Metalinks für LoD2, DGM1, DOP20 (CC BY 4.0, ohne Login).
- **Prüfung:** `npm run build` ok, `tools/check-city.mjs` bestanden; Browser: Echt-Tag, Echt-Abend und Altstadt geprüft, `layoutAudit` 0 Verstöße. Screenshots `fotos/echt-tag-neu-03.png`, `fotos/echt-tag-mitte-neu.png`, `fotos/echt-abend-neu.png`, `fotos/echt-altstadt-props3.png`; Vergleich GTA `fotos/vergleich-gta-jetzt.png`.
- **Offen:** echte Laternen/Ampeln/Zebrastreifen/Eingänge, DGM1-Gelände, Haus-für-Haus-Abgleich der Fassadenfarben im Echt-Licht, Skill-Laufzeit in Unity/Godot nicht testbar.
- **Version 5.3.0**, Build ok.

## Version 5.2 – mehr echte Kartendaten, 2.820 echte Bäume

- **OSM-Vollauszug** `game/osm/raw/neumarkt-full-2026-12-28.json`: 92.104 Elemente mit allen Tags und Geometrien (Overpass, ODbL). Enthält im Spielgebiet u. a. 2.820 Bäume, 250 Laternen, 256 Bänke, 198 Abfallkörbe, 99 Fahrradständer, 214 Eingänge, 187 Zebrastreifen, 140 Denkmäler.
- **Echte Bäume im Spiel:** `game/src/city-trees.js` + `world.js` setzen 2.820 OSM-Bäume an ihre echten Stellen (2.042 Straßenbäume, 775 große Laubbäume, 3 Nadelbäume). Zufallsbäume werden in der Nähe echter Bäume ausgelassen. Art bei fast allen nur „broadleaved“; Aufteilung groß/Straße aus der Position abgeleitet.
- **Denkmalliste:** 82 Einträge mit Adresse, ID und Baubeschreibung (`tools/build-denkmalliste.mjs`).
- **Commons-Fotos:** 2.600 freie Fotos mit Koordinaten, Lizenz und Urheber (`tools/fetch-commons-fotos.mjs`), davon 2.232 im Spielgebiet und alle 20 Schützenstraße-Fotos. Nur Vorlage, keine Textur.
- **Prüfung:** `npm run build` ok, `tools/check-city.mjs` bestanden, Browser: 53 Kacheln, 728 Bäume, 0 Verstöße; Screenshot `fotos/echt-tag-03-baeume.png`.
- **Noch nicht eingebaut:** Laternen, Bänke, Abfallkörbe, Ampeln, Zebrastreifen, Hydranten, Infotafeln, Kunstwerke als echte Positionen; Denkmal-Details für Fassaden; weitere Fotos; Geländehöhen (DGM1).
- **Version 5.2.0**, Build ok.

## Version 5.1 – Schützenstraße: echte Häuser, Optik Echt / GTA

**Schwerpunkt:** die echten Häuser der Schützenstraße (Farben, Dächer, Sockel, Türen, Rollos, Extras) nach 20 Commons-Fotos von DALIBRI (CC BY-SA 4.0), dazu die Optik-Modi **Echt** und **GTA-Stil** mit Taste **G** und Schalter im Pause-Menü. Details, Quellen und die Liste belegt/vermutlich stehen in [docs/schuetzenstrasse-haeuser.md](docs/schuetzenstrasse-haeuser.md).

## Version 5.1 – Schützenstraße: echte Häuser, Optik Echt / GTA

- **21 Adressen mit Foto-Regel** (`game/src/house-looks.js`): Schützenstraße 2–22 (Westseite), 29 (Ostseite), Gartenstraße 12 (Ecke) und 12/12a. Je Haus echte Wand- und Dachfarbe, Fensterrahmen, Haustür, Rollo (auch grün-weiß gestreift bei 12), Sockel (Klinker, Fliesen, Sandstein, Putz) und Bänder.
- **Extras in Code:** Gauben (8, 9, 29), Solaranlage und Sat-Schüssel (20), Sat-Schüssel (12, 15), Balkon (19), Klinkerfassade (19).
- **Modus Echt:** natürliche Tagesfarben, klarer blauer Himmel, trockene Straße, kein Filmkorn, keine Vignette, kein Bloom, kein Lila. N-Taste schaltet weiter Tag/Abend/Nacht/Regen; nur Regen bringt bedeckten grau-blauen Himmel, nasse Straße und Regenfälle. **GTA-Stil** bleibt der bisherige Look.
- **Umschalten:** Taste G oder Pause-Menü „Optik (Echt / GTA-Stil)“. Alte Spielstände mit G als Garage werden automatisch umgestellt (V bleibt Garage).
- **Prüfung:** `npm run build` ok, `node tools/check-city.mjs` bestanden. Browser (Software-WebGL): Taste G, Pause-Zeile, Echt-Tag, Echt-Regen, GTA-Abend geprüft; Screenshots `fotos/echt-tag-01.png`, `fotos/echt-regen-01.png`, `fotos/gta-08-start-neu.png`.
- **Offen:** kein Haus-für-Haus-Vergleich im Browser gegen die Fotos; Zuordnung mehrerer Häuser nur vermutet (siehe Doku); Straße/Gehwege/Laternen/Autos/Gärten/Schild noch nicht gebaut; kein Gerätetest, keine Bildrate gemessen.
- **Version 5.1.0**, Build ok.

## Version 4.8 – Korridor Schützenstraße 8 → NORMA → Kochlöffel

**Schwerpunkt dieser Version:** der Korridor Schützenstraße 8 → NORMA → Kochlöffel. Die Läden tragen jetzt große Marken-Logos in Originalfarben. Der Rest der Stadt bleibt wie in 4.6 und kommt abschnittsweise dran.

## 1. Was steht

- **Korridor ausgebaut bis Kochlöffel:** Route Schützenstraße → Bahnhofstraße → Badstraße → Obere Marktstraße bis zum Kochlöffel (Obere Marktstraße 19), rund 560 m.
- **61 echte Läden an 64 Wandstücken** (14 Arten), alle aus OpenStreetMap und an der passenden LoD2-Hauswand:
  Schaufenster (selbst gezeichneter Innenraum je Art) und großes Schild.
  Neu im Abschnitt NORMA → Kochlöffel (30 Fronten): Müller, H&M, Takko Fashion, Ernsting's family, Fielmann, eyes+more,
  Eilles, Vodafone, Street One, Hunkemöller, Mittendrin, Witt Weiden, Anton Peter, On point, NaturHautNah, Bögerl,
  Obst und Gemüse Nießlbeck, DER Reisebüro, Juwelier Schlierf, Cave Barber Club, Nails - Fuß und mehr, Ten-Doori,
  Hotel Lehmeier, Rathaus-Apotheke, Bäckerei Wittl, Eiscafe Lorenzo, Eiscafe Veneto, Kochlöffel.
  Dazu sind Hotelgasthof Dietmayr und O2 dazugekommen; nur O2 fehlt weiter (Wand zu kurz).
- **Große Marken-Logos in Originalfarben** (selbst gezeichnet, keine kopierten Markenbilder):
  NORMA (rotes Feld, gelbe Bänder, orange Linien, weißes NORMA), Müller (orange Blüte, schwarzes M, oranger Schriftzug),
  Kochlöffel (taillengrün, weißer Löffel), C&A (rote Blütenranke, rote Serifenschrift), Tchibo (gold auf blau),
  Apollo-Optik (blau, weiße und orange Punkte), freenet (blau-grün), KiK (Silberrahmen, rot), Telekom (magenta, T aus Quadraten),
  O2 (blau mit Luftblasen), Deutsche Bank (blau, Quadrat mit Schrägstrich), Commerzbank (gelb, schwarzer Bogen),
  Vodafone (rot, weißer Kreis mit Komma), Eiscafés (Eisbecher, italienische Trikolore), Apotheken (rotes A im Ring),
  Eilles (gold auf braun), H&M und Takko (rote Wortmarke). Alle anderen Läden: großes rundes Zeichen und großer Name.
- **Schildgröße:** 0,70 m hoch (vorher 0,60 m), Schaufenster bis 2,36 m, Markisen tiefer gesetzt. Bleibt unter dem
  ersten Stock (niedrigstes Erdgeschoss im Korridor: 3,1 m).
- **NORMA:** ganze Straßenfront von Haus Obere Marktstraße 8 (4 Wandstücke) plus 3,5 m hoher Werbeturm in Rot-Gelb.
- **Straßenschilder:** 5 blaue Schilder (Schützenstraße/Bahnhofstraße, Bahnhofstraße/Badstraße, Obere Marktstraße,
  Obere Marktstraße/Bockwirtsgasse, Obere Marktstraße am Rathausplatz).
- **Markisen:** 17 gestreifte Markisen an Bäckereien, Cafés, Gastro und Hotel.
- **Alles bleibt bei Nacht sichtbar** (Schilder und Schaufenster leuchten, ohne Beleuchtungskosten).
- **Prüfung:** `node tools/check-city.mjs` bestanden, Korridor-Prüfung: 61 Läden an 64 Wandstücken (7 große Schilder,
  14 Arten), 5 Straßenschilder, NORMA-Turm ja; jede Front auf echter Hauswand, keine Überlappung, Schilder und Turm
  neben der Fahrbahn. Browser (Cloud-Browser, Software-WebGL, `?q=low`): 64 Fronten, 0 übersprungen, 17 Markisen,
  5 Schilder, 1 Turm, 146 Flächen, 0 Verstöße bei Möbeln und Spielplätzen, keine Seitenfehler.
- **Screenshots:** `docs/08-obere-marktstrasse-laeden.jpg`, `docs/09-norma-ca.jpg`, `docs/10-norma-nacht.jpg`,
  `docs/11-mueller.jpg`, `docs/12-kochloeffel-platz.jpg`, `docs/13-kochloeffel-nacht.jpg`, `docs/14-hm.jpg`.
- **Version 4.8.0**, Build ok. APK und Release siehe Releases.

## 2. Offene Bugs

1. **Kamera:** fährt in engen Gassen und an Hauswänden manchmal durch die Wand (keine Kamerakollision).
2. **Ladenfronten:** sitzen an LoD2-Wänden; wo LoD2 und OSM leicht versetzt sind, kann ein Schild ein paar Dezimeter
   neben dem echten Eingang sitzen. Schaufenster sind je Ladentyp gleich (stilisiert, keine Fotos).
   O2 hat weiter keine Front (Wand zu kurz).
3. **Logos:** selbst gezeichnete Annäherungen an die bekannten Marken, keine Originaldateien. Farben nach öffentlich
   bekannten Markenfarben, Formen vereinfacht (z. B. C&A-Blütenranke, Müller-Blüte, Kochlöffel-Löffel).
   Auf sehr breiten Schildern steht das Logo mittig und füllt nicht die ganze Breite.
4. **Schilderhöhe:** 0,70 m, Obergrenze 3,10 m wegen des niedrigsten Erdgeschosses (3,1 m). Höher geht nur mit
   Anpassung je Haus.
5. **Rest der Stadt:** nur die 61 Läden im Korridor haben Ladenfronten; ab Rathausplatz (Untere Marktstraße,
   Klostergasse, NeuerMarkt …) gibt es weiter nur Fassaden ohne Schilder.
6. **Spielplätze:** generische Geräte; echte Geräte-Standorte fehlen (außer Rutsche am Residenzplatz).
7. **LoD2-Restfehler:** 37 nicht-ebene Wandflächen, 10,5 % der Wandnormalen nach innen (durch `DoubleSide` sichtbar),
   92 Nullflächen werden übersprungen.
8. **Fassaden:** Farben, Fenster und Türen prozedural. Schilder/Logos sind nicht auf jedem Screen aus der Nähe geprüft.
9. **Performance/APK:** echte Bildrate nicht gemessen; APK nicht auf einem echten Android-Gerät getestet.
10. **Kosmetik:** ungenutzte Auto-Funktionen in `physics.js`; `world-traffic.js` heißt weiter „traffic“.

## 3. Nächste 3 Schritte

1. **Nächster Streckenabschnitt:** ab Kochlöffel weiter über den Rathausplatz, Untere Marktstraße und Klostergasse
   mit demselben Generator (`tools/build-corridor.mjs`: Route verlängern, neu erzeugen, prüfen, Bilder).
2. **Kamera-Kollision:** Strahl- oder Kugeltest gegen die Haus-Collider; Kamera bei Wandkontakt nach vorn ziehen.
3. **Feinschliff Schilder:** Logo-Größe je Schildbreite prüfen (breite Schilder), echte Eingänge (OSM `entrance`)
   für Türen nutzen; danach Gerätetest der APK (Touch, Ton, Bildrate).
