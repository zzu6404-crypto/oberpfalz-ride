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

## Version 5.6.0 – Titelbild aus Blender, Neumarkt als 3D-Modell

Neumarkt steht jetzt auch als echte Blender-Szene da: 4.825 LoD2-Häuser mit Wänden und Dächern, das Luftbild DOP20 als Boden, 2.820 Bäume und alle Straßen aus OpenStreetMap. Daraus entstanden sechs Render-Bilder (Altstadt, Münster, Residenz, Schützenstraße, Gesamtstadt, Marktplatz) im Ordner [blender/](blender/README.md). Das Luftbild der Altstadt ist jetzt das Titelbild des Spiels. Für die Stadt selbst bringt Blender keine neuen Daten – das Spiel baut dieselben Häuser schon in 3D; die Render dienen als Vorlage und für Videos. Details in [STATUS.md](STATUS.md).

## Version 5.5.0 – Insel mit Meer, Teleport per Kartenklick

Neumarkt ist jetzt eine Insel. Die erfundenen Berge am Kartenrand sind weg; rund um die Stadt liegt ein Sandstrand, helles Flachwasser und dahinter blaues Meer bis zum Horizont. Man kann ein Stück ins Wasser fahren, aber nicht wegschwimmen: Eine unsichtbare Wand im Meer bremst sanft. In der großen Stadtkarte (`K`) reicht ein Klick auf die Karte, um sich dorthin zu teleportieren. Details in [STATUS.md](STATUS.md).

## Version 5.4.0 – echte Ampeln, Vorfahrt-Schilder, Luftbild-Karte

Ampeln stehen jetzt nur noch dort, wo es in Neumarkt wirklich welche gibt. Bisher setzte das Spiel an jede große Kreuzung eine erfundene Ampel – auch an die Kreuzung neben der Schützenstraße, wo rechts vor links gilt. Die echten Ampeln (48 aus OpenStreetMap) haben einen Mast am Fahrbahnrand, einen Arm über die Straße und einen Ampelkopf für die ankommenden Autos. Vor Kreuzungen ohne Ampel stehen echte Schilder „Vorfahrt gewähren“ oder „Stopp“. Minimap und Stadtkarte zeigen jetzt das amtliche Luftbild von Neumarkt (DOP20, CC BY 4.0) statt einer gezeichneten Karte. Die Bäume sind etwas natürlicher grün. Details in [STATUS.md](STATUS.md).

## Version 5.3.1 – alle Foto-Häuser stehen wieder als 3D-Häuser

Die Häuser der Schützenstraße und Gartenstraße 12 sahen im Modus Echt auf der linken Straßenseite aus wie unscharfe, schmutzige Fotos. Die Ursache war ein Fehler beim Zeichnen der Haustür: Die echten Foto-Häuser geben ihre Türfarbe als Zahl an, der Fassadenmaler erwartete aber einen Farbtext. Dadurch brach der Bau des 3D-Hauses ab, und das Spiel zeigte das alte, unscharfe Foto als Ersatz. Der Fehler ist behoben; alle 21 Foto-Häuser (Schützenstraße 1–29, Gartenstraße 12) sind jetzt saubere 3D-Häuser mit Fenstern, Türen und Fassadendetails. Außerdem stehen Häuser jetzt bis 160 m Entfernung als 3D-Modell da (vorher 96 m); erst weiter hinten greift das ferne Foto. Die Fassadentextur ist nah (unter 60 m) 512 Pixel breit und fern 256 Pixel, damit viele 3D-Häuser wenig Grafikspeicher brauchen. Details in [STATUS.md](STATUS.md).

## Version 5.3 – echte Straßenmöbel, plastisches Echt-Licht, Skills aus dem Reel

In Neumarkt stehen jetzt 1.053 echte Dinge aus OpenStreetMap an ihren echten Positionen: 255 Bänke, 198 Abfallkörbe, 99 Fahrradständer, 69 Infotafeln, 58 Denkmäler, 47 Kunstwerke, 66 Bushaltestellen, 25 Hydranten, 14 Brunnen, 11 Briefkästen und 2 Trinkbrunnen. Zufällige Möbel weichen ihnen aus. Der Modus **Echt** hat neues Licht: schräge, warme Nachmittagssonne statt hoher Mittagssonne, weniger flaches Streulicht, mehr Kontrast und ein blauer Himmel mit warmem Horizont – die Häuser wirken dadurch plastischer statt blass und flach. Der GTA-Stil bleibt wie er war. Dazu kommt die Stadt-Recherche mit amtlichen Zahlen, Sehenswürdigkeiten und kostenlosen Geodaten in [docs/stadt-recherche.md](docs/stadt-recherche.md). Die fünf Plugins aus dem Instagram-Reel sind heruntergeladen (`skills/`) und als Konto-Skills eingerichtet. Details in [STATUS.md](STATUS.md).

## Version 5.2 – mehr echte Kartendaten, 2.820 echte Bäume

Die Stadt bekommt jetzt deutlich mehr echte Kartendaten. Ein kompletter OpenStreetMap-Auszug für Neumarkt (42,8 MB, 92.104 Elemente mit allen Tags und Geometrien) liegt im Projekt und wird laufend ausgewertet. Als erste sichtbare Neuerung stehen **2.820 echte Bäume** aus OpenStreetMap an ihren richtigen Straßen und in den Parks; Zufallsbäume weichen ihnen aus. Dazu kommen die amtliche Denkmalliste mit 82 Baudenkmälern (Adresse, Bauform, Baujahr) und 2.600 freie Fotos von Wikimedia Commons mit Koordinaten, Lizenz und Urheber als Vorlage für weitere Straßen. Noch nicht eingebaut sind die echten Positionen von Laternen, Bänken, Abfallkörben, Ampeln, Zebrastreifen, Hydranten und Infotafeln. Alles Weitere steht in [docs/kartendaten.md](docs/kartendaten.md).

## Version 5.1 – Schützenstraße: echte Häuser, Optik Echt und GTA-Stil

Die Häuser der Schützenstraße tragen jetzt ihre echten Farben und Details nach 20 Fotos von Wikimedia Commons (DALIBRI, CC BY-SA 4.0): Wand- und Dachfarbe, Fensterrahmen, Haustüren, Rollos (auch grün-weiß gestreift), Sockel in Klinker, Fliesen, Sandstein oder Putz, Friesbänder, Klinkerfassade, Gauben, Solaranlage, Sat-Schüssel und Balkon. Die Fotos sind nur Vorlage; alle Fassaden werden weiter in Code gezeichnet, Grundriss und Dachform bleiben aus LoD2. Neu ist der Modus **Echt**: natürliche Farben, klarer blauer Himmel, trockene Straße, kein Filmkorn, keine Vignette, kein Bloom. Die Taste **N** schaltet weiter Tag, Abend, Nacht und Regen; nur Regen bringt grauen Himmel und nasse Straße. Umschalten zwischen „Echt“ und „GTA-Stil“ mit Taste **G** oder im Pause-Menü. Welche Häuser belegt und welche nur vermutet sind, steht in [docs/schuetzenstrasse-haeuser.md](docs/schuetzenstrasse-haeuser.md). Straße, Gehwege, Laternen, Autos, Gärten und Schild kommen in der nächsten Runde.

## Version 5.0 – GTA-Optik: Timecycle, Hable-Filmic, Lensflare, dynamische Umgebung

Die Optik ist nach dem Vorbild von GTA V und GTA VI neu aufgebaut. Grundlage ist eine öffentliche Quellenanalyse (keine Spieldateien, kein PC-Build von GTA VI vorhanden): [docs/gta-reverse-engineering.md](docs/gta-reverse-engineering.md). Neu sind: ein Timecycle mit 13 Stützstellen über den Tag und den Wettervarianten klar, Dunst und bedeckt/Regen (`game/src/timecycle.js`); vier Stimmungen mit weicher Überblendung über 2,6 s (Taste **N**: Abend, Mittag, Nacht, Regen); eine neue Post-Pipeline (`game/src/post-gta.js`) mit Hable-Filmic-Kurve statt ACES, Augenanpassung (Auto-Exposure), Sonnen-Lensflare mit Halo, Strahlen und Geistern (hinter Häusern verdeckt), anamorphen blauen Lichtstreifen, chromatischer Aberration zum Bildrand und Filmkörnung; eine dynamische 96-px-Umgebungskarte der Szenerie ohne Fahrzeug (`game/src/env-capture.js`), damit Lack, Chrom und Glas Häuser, Himmel und Laternen spiegeln; nasse Fahrbahnen bei Regen mit Regen-Partikeln und stärkerer Planar-Reflexion (`game/src/planar-reflect.js`). Neues Testfoto der Sonne: `fotos/gta-05-sonne.png`. GTA-Inhalte, Marken oder Assets wurden nicht übernommen. Offene Punkte: keine echte Bildrate gemessen (nur Software-WebGL im Cloud-Browser), keine automatische Tageszeit, kein KI-Verkehr.

## Version 4.8 – Korridor bis Kochlöffel, große Marken-Logos

Der Korridor geht jetzt weiter: von NORMA die Obere Marktstraße hinunter bis zum Kochlöffel. Dazu kommen 30 weitere Läden, darunter Müller, H&M, Takko Fashion, Ernsting's family, Fielmann, eyes+more, Eilles, Vodafone, Street One, Hunkemöller, Witt Weiden, Eiscafe Lorenzo, Eiscafe Veneto, Rathaus-Apotheke, Bäckerei Wittl, Hotel Lehmeier und Juwelier Schlierf. Insgesamt stehen jetzt 61 Läden an 64 Wandstücken. Die Schilder sind neu gestaltet: jede Marke trägt ihr großes Logo in Originalfarben, selbst gezeichnet. NORMA hat ein rotes Feld mit gelben Bändern und orangen Linien, Müller eine orangerote Blüte mit schwarzem M und orangem Schriftzug, Kochlöffel ist taillengrün mit weißem Löffel, C&A zeigt die rote Blütenranke, Tchibo ist gold auf blau, Apollo blau mit orangen Punkten, freenet blau-grün, KiK in Silber und Rot, Telekom magenta, O2 blau, Vodafone rot-weiß, Deutsche Bank und Commerzbank in ihren Farben. Die Schilder sind 0,70 m hoch, die Logos füllen sie fast ganz; Schaufenster und Markisen sind mitgewachsen. Dazu kommen zwei neue Straßenschilder. Details, Zahlen und offene Punkte stehen in [STATUS.md](STATUS.md) und [docs/UPGRADE.md](docs/UPGRADE.md).

## Version 4.7 – Korridor Schützenstraße 8 bis NORMA

Der erste Teil der Stadt ist jetzt ausgebaut: die Strecke von der Schützenstraße 8 über Bahnhofstraße und Badstraße die Obere Marktstraße hinunter bis zum NORMA an der Oberen Marktstraße 8. An 31 echten Läden hängen Schaufenster und Namensschilder: Bäckereien, Cafés, Restaurants, Banken, Apotheke, Optiker, Mode, Friseure und mehr, alle aus OpenStreetMap und jeweils an der passenden Hauswand. NORMA ist Schwerpunkt: vier Schaufenster-Felder mit rotem Schild auf der ganzen Straßenfront des Hauses Nummer 8 und ein Werbeturm davor; daneben C&A mit großer weiß-blauer Front. Dazu drei blaue Straßenschilder an den Kreuzungen. Schilder und Logos sind selbst gezeichnete Annäherungen, keine kopierten Markenbilder. Details, Zahlen und offene Punkte stehen in [STATUS.md](STATUS.md) und [docs/UPGRADE.md](docs/UPGRADE.md).

## Version 4.6 – echte Spielplätze, ruhige Straßen, neues Motorrad

Die drei Fokus-Spielplätze stehen jetzt auf ihren echten OpenStreetMap-Flächen: Ringstraße 1 (1.643 m²), Residenzplatz nahe Sparkasse (1.045 m²) und Kapuzinerstraße/Ludwigshain (1.166 m²). Dazu kommen der Wasserspielplatz und zwei kleine Plätze. Geräte und Zäune werden nur innerhalb der echten Platzfläche aufgestellt und gegen Fahrbahn, Gehweg und Häuser geprüft; auf normalen Wiesen steht kein Gerät. KI-Verkehr und NavMesh sind entfernt, es gibt keine NPCs mehr; parkende Autos bleiben. Das Motorrad hat einen neuen Aufbau: Rahmen und Fahrer federn als eigene Masse ein, Gabel, Vorderrad, Lenker, Scheinwerfer und Spiegel drehen gemeinsam um den Lenkkopf, die Räder haben eigene Drehpunkte, dazu Bremslicht und Scheinwerferkegel. Ladenschilder tragen eine in Code gezeichnete Logo-Runde nach Vorbild. Prüfungen, offene Punkte und die nächsten Schritte stehen in [STATUS.md](STATUS.md), Details in [docs/UPGRADE.md](docs/UPGRADE.md).

## Version 4.5 – saubere Straßen, dichte Wände, bessere Fahrzeuge

Die Fahrbahn ist jetzt wieder eine Fahrbahn: Der Asphalt hat keine Kachel-Fugen mehr, ist dunkler als der Gehweg und bekommt eine helle Bordsteinkante. Zebrastreifen liegen nur noch hinter dem Kreuzungskasten und nur an Auto-Straßen. Ein neuer Straßenindex (`game/src/street-rules.js`) prüft vor jedem Möbel den Abstand zur Fahrbahn: Brunnen stehen nur noch auf festen Fußgängerplätzen (Münsterplatz, Hofplan, …), Laternen, Schilder, Poller, Parkbänke und parkende Autos nicht mehr in Kreuzungen oder auf fremden Fahrbahnen. Die Prüfung `world.layoutAudit()` meldet 0 Verstöße.

Hauswände sind jetzt zweiseitig gerendert (keine durchsichtigen Wände bei konkaven oder falsch gewickelten LoD2-Flächen, z. B. an Rathaus, Kirchen oder in der Hallertorstraße). Die Fahrzeugmodelle haben einen Lenker mit eigenem Drehpunkt am Lenkkopf, ein eigenes Bremslicht (heller beim Bremsen), einen Scheinwerferkegel mit Lichtfleck auf der Fahrbahn (abends und nachts sichtbar) und ein optisches Einnicken beim Bremsen. Details, Prüfungen und offene Punkte stehen in [docs/UPGRADE.md](docs/UPGRADE.md).

## Version 4.4 – neuer Startbildschirm & Autoradio

Der Startbildschirm ist neu gestaltet: große Überschrift in der schmalen Schrift Barlow Condensed, kurzer Einleitungstext, klare Knöpfe, aktuelle Zahlen (4.825 echte Häuser) und ein eingebautes Radio mit Play/Pause, Titelwahl und Senderwechsel. Der alte, selbst erzeugte Synthwave-Loop ist entfernt. Stattdessen spielt ein **Autoradio** mit drei Sendern echte, frei lizenzierte Musik von Kevin MacLeod (CC BY 4.0): *Radio Oberpfalz* (Rock), *Nachtfahrt* (Synthwave & Electro) und *Altstadtfunk* (Funk & Jazz). Titel, Lizenz und Quellen stehen in [docs/RADIO-CREDITS.md](docs/RADIO-CREDITS.md), Details in [docs/UPGRADE.md](docs/UPGRADE.md).

## Grafik-Patch 4.1–4.3 (Zwischenstand)

Der Grafik-Patch bringt: prozeduralen Himmel mit Wolken und Sternen, Ziegeldach-Texturen, Pastellfassaden, Plattenpflaster, Zebrastreifen, Bäume mit mehrstufiger Krone, Gras und Blumen, parkende Autos mit neuer Karosserie, Laternen-Glühen, Fülllicht, MSAA und Farb-Grading. Seit Patch 4.2 haben die Häuser ein echtes Fassadenraster je Wand: gleichmäßige Fensterachsen über alle Geschosse, eine Tür im Erdgeschoss (echte OSM-Eingänge, wo gemappt), ruhige Giebel mit einzelnen Giebelfenstern statt Fensterreihen im Dach, richtige Ziegeldächer mit Traufe, First und Ortgang. Seit Patch 4.3 ist die Steuerung anpassbar: Gamepad anschließen, Tasten neu belegen oder entfernen, Lenkung wählen (Knöpfe, Handy neigen, Lenkrad) und Touch-Knöpfe verschieben oder ausblenden. Details und ehrliche Einordnung stehen in [docs/UPGRADE.md](docs/UPGRADE.md).

## Über das Spiel

Oberpfalz Ride ist ein 3D-Open-World-Spiel für den Browser und für Android. Du fährst mit E-Rollern und Motorrädern durch Neumarkt in der Oberpfalz. Der Stadtplan kommt aus OpenStreetMap, die Häuser kommen aus dem amtlichen 3D-Gebäudemodell Bayern (LoD2). Start ist die Schützenstraße 8, Altstadt mit Rathaus und Münster St. Johannes, Bahnhofsviertel, Bahnhof, Maybach-Museum, Reitstadel, Hofkirche, Ludwig-Donau-Main-Kanal, Nebenstraßen, Kreuzungen und Innenhöfe.

Das Spielgebiet ist 1,3 km breit und enthält rund 4.700 echte Häuser und 98 benannte Straßen. Jedes Haus hat seine echte Größe, seinen echten Grundriss, seine echte Dachform und seine echte Dachfarbe aus dem Luftbild. 45 Fahrzeuge stehen in der Garage: 20 echte E-Roller und 25 Motorräder, jedes mit eigenen Fahrwerten. Kurierfahrten, Zeitrennen, ein Tempoblitz, 42 Energiezellen und 6 Sprungrampen bringen Guthaben und Ruf. Das HUD zeigt Straße und Hausnummer, die Minimap die nächsten Straßen und Häuser.

Modelle, Texturen, Himmel, Licht und die Fahrgeräusche sind aus Code erzeugt. Dazu kommen die Musikdateien im Radio (neun MP3, zusammen ca. 22 MB) und die eingebettete Schrift Barlow Condensed (SIL OFL). Alles liegt im Build, es gibt keine CDNs und keinen Netzbedarf. Der Stadtplan und die Häuser stecken als kompakte Dateien im Build. Das Spiel ist ein Prototyp, kein fertiges GTA: KI-Verkehr, Fußgänger, Polizei und Mehrspieler fehlen.

---

## Funktionen

| | |
|---|---|
| **Fahrzeuge** | 20 E-Roller von Xiaomi, Ninebot, NIU, Apollo, Dualtron, Kaabo, Teverun, NAMI und Vsett. 25 Motorräder von BMW, Kawasaki, Ducati, Suzuki, Honda, Yamaha, Harley-Davidson, KTM, Triumph, Aprilia, Energica und LiveWire. |
| **Stadt** | Neumarkt in der Oberpfalz mit rund 4.700 echten Häusern aus dem amtlichen 3D-Gebäudemodell LoD2 Bayern: echte Grundrisse, Höhen, Dachformen (Sattel-, Walm-, Pult-, Flachdach) und Dachfarben aus dem Luftbild DOP20. Je nach Hausart eigene Fassaden mit Fenstern, in der Altstadt Putzfarben, in Gewerbegebieten Hallenfronten. Dazu 98 benannte Straßen, Altstadt mit Rathaus, Münster St. Johannes (68,9 m), Hofkirche (51,5 m) und Reitstadel, Bahnhofsviertel mit Bahnhof, Maybach-Museum, Ludwig-Donau-Main-Kanal, Parks, Sportplätze, Parkplätze und Bahnlinie. Viertel: Neumarkt Altstadt, Bahnhofsviertel, Holzheim, Woffenbach, Südviertel. |
| **Streaming** | Häuser, Straßen, Parks und Laternen werden in 80-m-Kacheln gebaut. Nur Kacheln im Umkreis von 280 m um den Fahrer liegen in der Szene. Der Cache hält höchstens 72 Kacheln, ältere werden entsorgt. |
| **Licht** | Drei Stimmungen mit Taste <kbd>N</kbd>: Abend (Goldene Stunde), Mittag, Nacht. Eigener Himmel, Wolken, Sonne, Schatten, Umgebungskarte und Laternenlicht. |
| **Karte** | Stadtkarte mit <kbd>K</kbd> oder <kbd>Tab</kbd>: ganz Neumarkt mit Straßennamen, Gebäuden, Rathaus, Kirchen, Parks, Kanal, Bahnlinie, Aufträgen, Energiezellen und dem Start an der Schützenstraße 8. Die Minimap zeigt echte Straßen, Häuser, Parks, die aktuelle Straße und eine Linie zum Ziel. Das HUD nennt Straße und Hausnummer aus OpenStreetMap, zum Beispiel „Schützenstraße 8“. |
| **Aufträge** | Kurierfahrt, Zeitrennen mit 4 Checkpoints, Tempoblitz. 6 Auftragsorte an echten Punkten: Rathaus, Bahnhof, Ingolstädter Straße, Maybach-Museum, Reitstadel, St. Jobst. 42 Energiezellen, 6 Rampen mit Sprungbonus. Jede Rufstufe bringt 12 % mehr Guthaben für Aufträge, Zellen und Sprünge. |
| **Garage** | 45 Fahrzeuge ansehen, kaufen und wählen. Guthaben und Rufstufe steigen mit Aufträgen, Zellen und Sprüngen. Ein Hinweis im HUD zeigt das nächste fehlende Fahrzeug und wie viel Guthaben noch fehlt. |
| **Fahren** | Arcade-Physik mit 120 Schritten pro Sekunde: Drift mit <kbd>Leertaste</kbd>, Boost mit <kbd>Shift</kbd>, Schräglage, Sprünge, Kollision mit Häusern (echte LoD2-Grundrisse). Kein KI-Verkehr und keine NPCs. Die Bremse bringt den Wagen zuerst zum Stand; rückwärts geht es erst nach kurzem Halten. Gras und Gehwege bremsen stärker als Asphalt. |
| **Steuerung** | Tasten frei belegbar (ändern, entfernen, zurücksetzen), Gamepad per USB/Bluetooth (linker Stick lenkt, RT Gas, LT Bremse), Lenkung wählbar: Knöpfe, Handy neigen oder Bildschirm-Lenkrad. Touch-Knöpfe für Handy und APK lassen sich verschieben, ausblenden oder dazuholen (z. B. Bremse, Hupe, Pause). Alles wird automatisch gespeichert. |
| **Ton** | Motor, Wind, Hupe und Crash aus der Web Audio API. Dazu ein **Autoradio** mit drei Sendern und echter, frei lizenzierter Musik von Kevin MacLeod (CC BY 4.0): Radio Oberpfalz (Rock), Nachtfahrt (Synthwave & Electro), Altstadtfunk (Funk & Jazz). Senderwechsel auf dem Titelbild, im HUD-Knopf „Radio“ oder in der Pause; Radio an/aus in der Pause. [Credits](docs/RADIO-CREDITS.md) |
| **Speichern** | Guthaben, Garage und Zellen bleiben im localStorage erhalten. |
| **Android** | Die APK baut GitHub Actions bei jedem Release mit Capacitor 7. |

---

## Screenshots

<table>
  <tr><td><img src="docs/01-abend-schuetzenstrasse.jpg" width="720" alt="Abendlicht auf der Schützenstraße 8 in Neumarkt"></td></tr>
  <tr><td><img src="docs/02-altstadt-tag.jpg" width="720" alt="Altstadt von Neumarkt bei Tag mit Ziegeldächern"></td></tr>
  <tr><td><img src="docs/03-nacht-altstadt.jpg" width="720" alt="Nacht in der Altstadt mit Laternenlicht und Scheinwerfer"></td></tr>
  <tr><td><img src="docs/04-spielplatz-ringstrasse.jpg" width="720" alt="Spielplatz Ringstraße mit Türmen, Schaukeln und Zaun"></td></tr>
  <tr><td><img src="docs/05-spielplatz-residenzplatz.jpg" width="720" alt="Spielplatz Residenzplatz mit Tipi, Korbschaukel und Trampolin"></td></tr>
  <tr><td><img src="docs/06-spielplatz-ludwigshain.jpg" width="720" alt="Spielplatz Kapuzinerstraße/Ludwigshain mit Korbschaukel, Karussell und Rutschenturm"></td></tr>
  <tr><td><img src="docs/07-ringstrasse-nacht.jpg" width="720" alt="Spielplatz Ringstraße bei Nacht mit Scheinwerferkegel und Bremslicht"></td></tr>
  <tr><td><img src="docs/08-obere-marktstrasse-laeden.jpg" width="720" alt="Obere Marktstraße mit Läden: Der Bäcker Feihl, Änderungsschneiderei Walter, MATT Optik, links Ekler's Döner & Pizza"></td></tr>
  <tr><td><img src="docs/09-norma-ca.jpg" width="720" alt="C&A mit rotem C&A-Schild in Blütenranke, rechts NORMA mit roten Schildern und gelben Bändern"></td></tr>
  <tr><td><img src="docs/10-norma-nacht.jpg" width="720" alt="NORMA bei Nacht: rote Schilder mit gelben Bändern, Schaufenster und Werbeturm leuchten, links C&A"></td></tr>
  <tr><td><img src="docs/11-mueller.jpg" width="720" alt="Müller mit oranger Blüte und orangem Müller-Schriftzug an der Oberen Marktstraße"></td></tr>
  <tr><td><img src="docs/12-kochloeffel-platz.jpg" width="720" alt="Platz vor dem Rathaus mit Eiscafe Lorenzo, Vodafone, Kochlöffel in Taillengrün und Eiscafe Veneto"></td></tr>
  <tr><td><img src="docs/13-kochloeffel-nacht.jpg" width="720" alt="Ladenreihe an der Oberen Marktstraße bei Nacht: Eiscafe Lorenzo, Vodafone und Kochlöffel leuchten"></td></tr>
  <tr><td><img src="docs/14-hm.jpg" width="720" alt="H&M mit rotem Schild, links Nails - Fuß und mehr, rechts Juwelier Schlierf"></td></tr>
  <tr><td><img src="docs/15-blender-altstadt.jpg" width="720" alt="Neumarkt in Blender: Altstadt mit Münster, echten LoD2-Dächern und Luftbild-Boden"></td></tr>
  <tr><td><img src="docs/16-titelbild.jpg" width="720" alt="Startbildschirm von Oberpfalz Ride mit dem Blender-Titelbild der Altstadt"></td></tr>
</table>

---

## Download

Die APK liegt nur unter [Releases](../../releases/latest).

**Android:** APK herunterladen, auf dem Handy öffnen und die Installation aus unbekannten Quellen erlauben. Die Datei ist eine Debug-APK aus dem Workflow und läuft ab Android 8.

**Browser:** `cd game`, dann `npm install`, dann `npm run dev`. Öffne http://localhost:3000.

---

## Technik

- three.js 0.187, Vite 8, JavaScript ohne Framework. Keine CDNs; eingebettet sind die Radio-Musik (`game/public/radio/`, 9 MP3, ca. 22 MB) und die Schrift Barlow Condensed (SIL OFL, 2 WOFF2 in `game/src/fonts/`).
- Welt: Straßen, Flächen und POIs aus OpenStreetMap, Häuser aus LoD2 Bayern (Kachel 678_5460, 4.707 Gebäude im Umkreis von 920 m), Dachfarben aus DOP20. Nullpunkt Schützenstraße 8. Erzeugt mit `tools/build-neumarkt.mjs` und `tools/build-lod2.mjs`. Der Workflow `city-data.yml` lädt LoD2 und DOP20 und baut die Häuserdateien neu.
- Fassaden: drei prozedurale Fassadentypen (Altstadthaus, modernes Wohnen/Büro, Laden/Gewerbe) plus schmucklose Wände für Garagen und Schuppen. Fenster sind 4 Achsen × 4 Geschosse je Textur; die Fassadenfarbe kommt je Haus aus einer Palette nach Gebäudeart. Fassadenfarben, Fenster und Türen sind also nicht eins zu eins.
- Streaming: 80-m-Kacheln, Ladekreis 280 m, Cache höchstens 72 Kacheln, gemergte Geometrien je Kachel, Instanced Meshes für Bäume und Autos.
- Build-Größe: JavaScript-Bundle ca. 6,6 MB (gzip ca. 2,2 MB), dazu Radio-Musik (ca. 22 MB) und Haus-Bildatlas. Das gesamte Projekt bleibt mit Abstand unter dem Budget von 5 GB.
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
  src/city-data.js      Stadtplan Neumarkt: Straßen, Flächen, Adressen, POIs, Häuser (erzeugt)
  src/city-blds-a..f.js Echte Häuser aus LoD2: Grundriss, Wände, Dächer, Farben, Adressen (erzeugt)
  src/city-landmarks.js Benannte Gebäude aus OpenStreetMap (Name, Kartensymbol)
  src/city-roads.js, city-areas.js, city-pois.js, city-addrs.js  OpenStreetMap-Daten (erzeugt)
  src/world-util.js     Grenzen, Zufall, Geometrie-Hilfen
  src/streets.js        Straßennamen und Hausnummern
  src/map-draw.js       Zeichnet die Stadtkarte
  src/world-tex.js      Texturen (Canvas): Fassaden, Asphalt, Schilder
  src/world-atmo.js     Himmel, Wolken, Lichtstimmungen
  src/playgrounds.js    Spielplätze: Geräte, Zäune, gebündeltes Zeichnen
  src/playground-layout.js  Aufstellung nur in der echten OSM-Fläche
  src/playgrounds-data.js   Echte Spielplatz-Flächen aus OpenStreetMap (erzeugt)
  src/corridor.js       Korridor Schützenstraße 8 → NORMA → Kochlöffel: Ladenfronten, Marken-Logos, Werbeturm
  src/corridor-data.js  Echte Läden, Wände, Straßenschilder im Korridor (erzeugt)
  src/world-traffic.js  Karosserie für parkende Autos (kein KI-Verkehr)
  src/models.js         Fahrzeuge und Fahrer aus Grundkörpern
  src/vehicles.js       45 Fahrzeuge mit Werten
  src/audio.js          Motor, Wind, Hupe, Crash (WebAudio)
  src/radio.js          Autoradio: drei Sender, echte Musik (Kevin MacLeod, CC BY 4.0)
  public/radio/         Musikdateien (MP3, 96 kbit/s)
  src/fonts/            Barlow Condensed (SIL OFL) für die Überschrift
  src/style.css         Oberfläche
  capacitor.config.json Android-Hülle
docs/                   Banner, Screenshots und Upgrade-Notizen
STATUS.md               Stand, offene Bugs, nächste Schritte
.github/workflows/      APK-Build, Screenshots, Häuserdaten aus LoD2/DOP20
tools/build-neumarkt.mjs Baut Straßen, Flächen, Adressen, POIs aus OpenStreetMap
tools/build-lod2.mjs    Baut die Häuser aus LoD2 Bayern und die Dachfarben aus DOP20
tools/build-playgrounds.mjs  Baut die Spielplatz-Flächen aus OpenStreetMap
tools/build-corridor.mjs  Baut Ladenfronten, Schilder und NORMA-Turm für den Korridor bis Kochlöffel
tools/check-city.mjs    Statische Prüfung: Häuser, Brunnen, Spielplätze, Korridor, Motorrad-Rig
```

</details>


---

## Upgrade 4.0

- **Physik:** Jolt Physics (WASM) für Haus-Collider, Autos und Trümmer; die Fahrphysik selbst bleibt das bestehende 120-Hz-Fahrwerk mit 230 km/h.
- **Verkehr:** Recast-Navigation-NavMesh aus allen Straßen; Autos fahren Umfahrungen über NavMesh-Punkte.
- **Optik:** prozedurale PBR-Maps (Asphalt mit Pflastersteinen, Putz, Ziegel, Gras), Wind in Bäumen, Haus-Foto-Atlas (WebP) für mittlere Entfernung, Kamera-Roll in Schräglage, Reifenspray und Funken, Crash-Ton mit Panning, Verkehr auf der Minimap, F1-Leistungsanzeige.
- Details, Ordner-Plan, 27 Bereiche und Quellen: [docs/UPGRADE.md](docs/UPGRADE.md).

---

## Datenquellen

- **Häuser:** 3D-Gebäudemodelle LoD2 Bayern, © Bayerische Vermessungsverwaltung, CC BY 4.0, https://geodaten.bayern.de/opengeodata/. Enthalten sind Grundriss, Wände, Dächer, Höhen, Dachform, Gebäudeart und Adressen.
- **Dachfarben:** Digitales Orthophoto DOP20 (Farbe), © Bayerische Vermessungsverwaltung, CC BY 4.0, https://geodaten.bayern.de/opengeodata/. Je Dach wurde die Farbe aus dem Luftbild gemessen und für die 3D-Beleuchtung angepasst.
- **Straßen, Flächen, Adressen, POIs, benannte Gebäude:** © OpenStreetMap-Mitwirkende, ODbL 1.0, https://www.openstreetmap.org/copyright.
- **Blender-Modell (Ordner `blender/`):** nutzt dieselben Quellen (LoD2 Bayern, DOP20, OpenStreetMap, CC BY 4.0 / ODbL 1.0) und dient als Vorlage und für Render-Bilder; siehe [blender/README.md](blender/README.md).
- **Nicht amtlich:** Fassadenfarben, Fenster, Türen und Fassadentexturen sind aus Code erzeugt.
- **Musik:** Kevin MacLeod (incompetech.com), CC BY 4.0. Titel, Quellen und Änderungen (Neukodierung 96 kbit/s, Lautheit auf −15 LUFS angeglichen): [docs/RADIO-CREDITS.md](docs/RADIO-CREDITS.md).
- **Schrift:** Barlow Condensed, The Barlow Project Authors, SIL Open Font License 1.1 ([docs/Barlow-OFL.txt](docs/Barlow-OFL.txt)).

---

## Hinweis

- Das Spiel ist ein Prototyp. Fußgänger, Polizei, Missionen mit Story und Mehrspieler fehlen.
- Die Fahrzeugmodelle sind stilisierte Nachbauten aus Grundkörpern, keine CAD-Daten. Markennamen und technische Daten dienen nur der Beschreibung.
- Die Häuser sind ein Nachbau von Neumarkt aus dem amtlichen 3D-Gebäudemodell LoD2 Bayern (© Bayerische Vermessungsverwaltung, CC BY 4.0). Grundrisse, Höhen, Dachformen und Dächer sind echt, die Dachfarben aus dem Luftbild DOP20 gemessen. Fassadenfarben, Fenster, Türen und Ladeneinbauten sind aus Code erzeugt und nach Gebäudeart gewählt, also nicht eins zu eins. Straßen und Flächen: © OpenStreetMap-Mitwirkende, ODbL 1.0. Nicht jede Straße und jedes Haus ist enthalten.
- Die APK ist nicht im Play Store. Sie ist eine Debug-Version mit festem, offenem Debug-Schlüssel (game/debug.keystore), damit neue Versionen über alte installiert werden können.
- Das Radio wurde im Browser geprüft (Wiedergabe, Titel- und Senderwechsel, An/Aus, Merken im localStorage). Auf einem echten Handy wurden Radio, Lautstärke und Klang nicht angehört.
- Touch-Steuerung ist eingebaut und wurde im Browser mit simulierten Touch-Events geprüft. Auf einem echten Handy wurden Ton, echte Bildrate und Touch-Steuerung nicht geprüft.
