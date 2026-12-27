# Oberpfalz Ride – Status (Version 4.6.0, 27.12.2026)

## 1. Was steht

- **Echte Daten:** OpenStreetMap (Straßen, Flächen, Adressen, POIs, Spielplätze) und LoD2 Bayern
  (4.825 Häuser mit Grundriss, Höhe, Dachform, Dachfarbe aus DOP20). Rohdaten in `game/osm/raw/`,
  Generatoren in `tools/build-neumarkt.mjs`, `tools/build-lod2.mjs`, `tools/build-playgrounds.mjs`.
- **Drei Fokus-Spielplätze auf echten Flächen:** Ringstraße 1 (way/1115526859, 1.643 m²),
  Residenzplatz nahe Sparkasse (way/1099693245, 1.045 m²), Kapuzinerstraße/Ludwigshain
  (way/18796194, 1.166 m²). Dazu Wasserspielplatz und zwei kleine Plätze. 61 Geräte, 65 Zaunstücke,
  12 Zeichenaufrufe. Kein Gerät außerhalb einer echten Spielplatzfläche, keins auf normaler Wiese.
- **Saubere Geometrie:** Geräte nur mit Abstand zur Fahrbahn (≥ 0,9 m), zum Gehweg (≥ 0,35 m) und
  zu Häusern; Zäune mit ≥ 0,25 m / 0,05 m; keine Überlappung. 0 Verstöße in `tools/check-city.mjs`
  und im Browser (`world.layoutAudit()`, `world.playgroundAudit()`).
- **Straßenpriorität:** Straßenmöbel, Brunnen, Laternen, Straßenbäume und parkende Autos stehen nur
  mit Abstand zur Fahrbahn; Zebrastreifen nur an Auto-Straßen. 0 Verstöße.
- **Kein KI-Verkehr, keine NPCs:** NavMesh und Verkehr sind entfernt (`world.cars` = 0). Parkende Autos bleiben.
- **Motorrad:** neues Rig mit gefederter Masse (`chassis` mit Rahmen und Fahrer), Lenkdrehpunkt am
  Lenkkopf (`frontSteer` mit Gabel, Vorderrad, Lenker, Scheinwerfer, Spiegeln), getrennten Rädern mit
  eigenem Drehpunkt, Eintauchen und Nicken, Bremslicht und Scheinwerferkegel. Im Node-Test für
  5 Stile und im Browser geprüft (Lenkung, Rad-Drehung, Federung, Licht bei Nacht).
- **Ladenschilder:** echte OSM-Namen plus in Code gezeichnete Logo-Runde (Sparkasse, Apotheke, VR, dm …),
  keine Originalgrafiken.
- **Build & Prüfung:** `node tools/check-city.mjs` bestanden; `npm run build` ok (Chunk 6,64 MB);
  Browser (Cloud-Browser, `?q=low`, Software-WebGL, Tag und Nacht): 0 Verstöße, 0 Seitenfehler,
  Screenshots der drei Fokus-Spielplätze und ein Nachtbild (`docs/04`–`docs/07`).
- **APK:** Release v4.6.0, Datei `Oberpfalz-Ride-v4.6.0.apk` (siehe Releases).

## 2. Offene Bugs

1. **Kamera:** Sie fährt in engen Gassen und an Hauswänden manchmal durch die Wand (beim Sichten am
   Residenzplatz aufgetreten). Es gibt keine Kamerakollision.
2. **Spielplatz-Geräte:** Generische, stilisierte Bauten; echte Geräte-Standorte fehlen (außer dem
   Rutsche-Knoten am Residenzplatz). Art und Anzahl stimmen nicht 1:1 mit dem echten Platz überein.
3. **LoD2-Restfehler:** 37 nicht-ebene Wandflächen, 10,5 % der Wandnormalen zeigen nach innen
   (durch `DoubleSide` sichtbar, aber nicht korrigiert), 92 Nullflächen (0 m²) werden übersprungen.
4. **Schilder/Logos:** Annäherungen aus Code; keine Mapillary-/Wikimedia-Dateien, keine echten Fotos.
   Die Logo-Runden wurden nicht aus der Nähe geprüft.
5. **Fassaden:** Farben, Fenster und Türen sind prozedural, nicht 1:1.
6. **Performance:** Echte Bildrate auf Handy oder PC-Grafikkarte nicht gemessen. Der Cloud-Browser
   hat Software-WebGL (nur wenige Bilder pro Sekunde).
7. **APK:** Auf einem echten Android-Gerät nicht installiert oder getestet (Touch, Ton, Radio, Leistung).
8. **Kosmetik:** `game/src/physics.js` enthält noch ungenutzte Auto-Funktionen. `game/src/world-traffic.js`
   heißt weiter „traffic“, liefert aber nur Karosserien für parkende Autos. Der lokale Ordner `docs/`
   hat andere alte Bilder (`01-abend-altstadt.jpg` …) als das GitHub-Repo.

## 3. Nächste 3 Schritte

1. **Kamerakollision:** Strahl- oder Kugeltest gegen die Haus-Collider; Kamera bei Wandkontakt nach
   vorn ziehen, damit sie nicht mehr in Gebäuden steckt.
2. **Mehr echte Details:** Spielgeräte aus OSM-Knoten (`playground=*`) übernehmen, Schilder und Logos
   mit frei lizenzierten Wikimedia-Dateien belegen (mit Quellenangabe), Fassadenfarben je Haus aus
   Fotos oder Befund ableiten.
3. **Gerätetest und Feinschliff:** APK auf Zahers Handy installieren und Bildrate, Touch-Steuerung,
   Ton/Radio sowie Nachtmodus messen; LoD2-Wandnormalen und nicht-ebene Wände beim Erzeugen geradeziehen.
