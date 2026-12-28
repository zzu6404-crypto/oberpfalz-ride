# Neumarkt in Blender – echtes 3D-Stadtmodell

Neumarkt i.d.OPf. als echte Szene in Blender 4.2: **4.825 Häuser** mit Wänden und Dächern aus dem amtlichen 3D-Gebäudemodell LoD2 Bayern, das **Luftbild DOP20** als Boden, **2.820 Bäume**, Straßen, Flächen, Gewässer und Bahnlinien aus OpenStreetMap.

## Dateien

| Datei | Inhalt |
|---|---|
| `neumarkt.blend` | fertige Szene (19 MB, Luftbild eingepackt): Häuser, Boden, Bäume, Sonne, sechs Kameras |
| `build_neumarkt.py` | Blender-Skript, das die Szene aus `city.json` baut und die Bilder rendert |
| `renders/01-altstadt-luftbild.png` | Altstadt mit Münster St. Johannes aus der Luft (1600 × 900) – auch Titelbild des Spiels (`game/src/titel.jpg`) |
| `renders/02-muenster-rathaus.png` | Münster und Rathaus näher |
| `renders/03-residenz-und-altstadt.png` | Residenz und Altstadt von Osten |
| `renders/04-schuetzenstrasse.png` | Schützenstraße Richtung Altstadt |
| `renders/05-gesamtstadt.png` | ganze Stadt aus der Vogelperspektive |
| `renders/06-marktplatz.png` | Marktplatz mit Münster und Rathaus |

Die Daten für die Szene erzeugt `tools/export-blender.mjs` aus denselben Spieldateien (`game/src/city-*`). Die JSON-Zwischendatei liegt nur in `/tmp` und ist nicht im Projekt nötig.

## Neu bauen

```bash
# 1. Daten aus dem Spiel exportieren
node tools/export-blender.mjs /tmp/neumarkt-blender/city.json

# 2. Szene bauen und Bilder rendern (Blender 4.2 oder neuer, headless)
blender -b --python-exit-code 1 -P blender/build_neumarkt.py -- \
  /tmp/neumarkt-blender/city.json blender/neumarkt.blend blender/renders 24 1600 900
```

Ohne Blender-Installation geht es in dieser Cloud so: Blender 4.2.3 LTS nach `/tmp/blender` entpacken, die X11-Bibliotheken (`libx11-6`, `libxrender1`, `libxxf86vm1`, `libxfixes3`, `libxi6`, `libxkbcommon0`, `libsm6`, `libice6`, `libxext6`, `libgl1`, `libglx0`, `libglvnd0`, `libegl1`, `libgomp1`) ohne root per `apt-get download` + `dpkg-deb -x` nach `/tmp/syslibs/root` holen und `LD_LIBRARY_PATH=/tmp/syslibs/root/usr/lib/x86_64-linux-gnu:/tmp/syslibs/root/lib/x86_64-linux-gnu:/tmp/syslibs/root/usr/lib` setzen. Gerendert wird mit Cycles auf der CPU (24 Proben, Denoise, AgX); ein Bild braucht etwa 30–60 Sekunden.

Nur einzelne Kameras rendern: Umgebungsvariable `ONLY` setzen, z. B. `ONLY=01-altstadt-luftbild,06-marktplatz`. Das Skript speichert die `.blend` immer mit.

## Kameras (Spiel-Koordinaten: x nach Osten, z nach Süden)

| Bild | Kamera (x, z, Höhe) | Blick auf (x, z, Höhe) | Brennweite |
|---|---|---|---|
| 01 Altstadt-Luftbild | 215, −300, 150 m | −15, −515, 12 m | 35 mm |
| 02 Münster/Rathaus | −178, −352, 78 m | −22, −498, 20 m | 38 mm |
| 03 Residenz/Altstadt | 330, −380, 105 m | 55, −560, 12 m | 40 mm |
| 04 Schützenstraße | −35, 50, 30 m | 15, −150, 8 m | 35 mm |
| 05 Gesamtstadt | 360, −40, 300 m | −40, −420, 0 m | 30 mm |
| 06 Marktplatz | 78, −425, 42 m | −18, −502, 14 m | 35 mm |

## Was die Szene kann – und was nicht

- **Echt:** Grundrisse, Wandhöhen, Dachformen und Dächer der Häuser (LoD2, cm-genau), Boden als Luftbild DOP20, Baumstandorte, Straßen, Flächen, Gewässer, Bahnlinien, Sonnenstand und Schatten.
- **Nicht echt:** Fassaden sind einfarbig (nur die gemessene Wandfarbe, keine Fenster, Türen oder Schilder); Bäume sind einfache Kugeln; außerhalb des Luftbilds (x > 593 m, z > 643 m) ist der Boden eine grüne Fläche; das Meer und die Insel aus dem Spiel sind nicht enthalten.
- **Im Spiel:** Das Spiel baut dieselben LoD2-Häuser selbst in 3D. Die Blender-Szene ist deshalb keine neue Datenquelle, sondern eine unabhängige Ansicht und Vorlage. Genutzt wird sie als Titelbild (Render 01) und als Quelle für Bilder und Videos.

## Quellen und Lizenzen

- Häuser: 3D-Gebäudemodelle LoD2 Bayern, © Bayerische Vermessungsverwaltung, CC BY 4.0, https://geodaten.bayern.de/opengeodata/
- Luftbild und Dachfarben: Digitales Orthophoto DOP20, © Bayerische Vermessungsverwaltung, CC BY 4.0
- Straßen, Flächen, Gewässer, Bäume: © OpenStreetMap-Mitwirkende, ODbL 1.0, https://www.openstreetmap.org/copyright

Das ist kein Plugin von Concept Studio. Die Szene ist mit Blender-Bordmitteln und den eigenen Spieldaten gebaut.
