# Oberpfalz Ride – Arbeitsnotizen

## Version 2: Realistische Oberpfalz statt Neon
- **Anlass:** Nutzer sagte, das Neon aussehen wirke „wie KI". Das Spiel wurde komplett umgebaut.
- **Neue Welt:** Regensburger Altstadt (Giebelhäuser, Putz, Sprossenfenster, Ziegeldächer, Schaufenster, Ladenschilder mit deutschen Namen), Regensburger Dom mit zwei Türmen, Turmuhren und Spitzdächern, Weiden mit modernen Flachdachblöcken, Amberg, Donau-Hafen mit Backsteinhallen und Containern, Naabpark mit Bäumen und Teichen, Stadtviertel mit Wohnhäusern.
- **Minecraft-Oberpfalz:** Eigenes Viertel auf Block (9, 6), Mitte (225, -45), direkt am Naabpark. Dorf aus 3-m-Blöcken: Häuser, Kirche, Bäume, Teich, Schild „Minecraft Oberpfalz – Block für Block". Kein bekanntes Projekt dieses Namens gefunden; als Hommage an Build the Earth Germany / Voxel-Nachbau der Oberpfalz umgesetzt.
- **Straßen:** Asphalt-Textur, Randlinien, gestrichelte Mittellinie, Zebrastreifen an allen 225 Kreuzungen, Gehwegplatten, Kopfsteinpflaster, Grasflächen, Hügel am Horizont.
- **Licht:** Shader-Himmel, Sonne/Mond-Sprite, Wolken, PMREM-Umgebungskarte pro Stimmung, ACES, dezenter Bloom, PCF-Schatten. Stimmungen: `abend` (Standard), `tag`, `nacht` mit Taste N.
- **Laternen:** Laternenköpfe mit Lichtkegeln auf der Fahrbahn (nachts).
- **Fahrzeuge:** Klarlack, Reifen mit Felge/Speichen/Bremsscheibe, Spiegel, Blinker, Kennzeichen, Auspuff, Fahrer mit Helm, Visier, Kinnbügel, Handschuhen, Stiefeln. Keine Unterboden-Leuchten, keine Neonstreifen. Akzentfarben der 45 Fahrzeuge auf realistische Töne umgestellt.
- **Oberfläche:** Graphit, eine Akzentfarbe Amber, Systemschrift, keine Leuchteffekte, keine Emojis, keine Ausrufezeichen. Neue Koordinatenzeile im HUD.
- **Speicher:** Neuer Schlüssel `oberpfalzride.save.v1`, Standard 800 ¢, Xiaomi 4 Pro und Yamaha MT-09.
- **GitHub:** Repo `zzu6404-crypto/oberpfalz-ride`, README nach Skill `github-projektseite`, Banner `docs/banner.svg`, 3 Screenshots in `docs/` aus dem CI-Lauf, APK über GitHub Actions + Release.

## Offene Punkte
- Touch-Steuerung für Android fehlt (die App läuft nur mit Tastatur).
- Ton und Bildrate auf echter Hardware nicht geprüft.
- Die Fahrzeugmodelle bleiben Nachbauten aus Grundkörpern.
