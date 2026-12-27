# Oberpfalz Ride – Status (Version 4.7.0, 27.12.2026)

**Schwerpunkt dieser Version:** der Korridor Schützenstraße 8 → NORMA (Obere Marktstraße 8). Der Rest der Stadt bleibt wie in 4.6 und kommt später dran.

## 1. Was steht

- **Korridor ausgebaut:** Route Schützenstraße → Bahnhofstraße → Badstraße → Obere Marktstraße bis Haus 8 (rund 380 m).
- **31 echte Läden an 34 Wandstücken** (13 Arten), alle aus OpenStreetMap und an der passenden LoD2-Hauswand:
  Schaufenster (selbst gezeichneter Innenraum je Art) und Namensschild (Markenfarbe + Logo-Runde).
  Darunter Bäckereien (Feihl, Plank, Sipl, Gschneidinger, Vortag), Gastro (CAN's Lokanta, Ekler's, Hans Krauß,
  Tchibo, Eiscafé Marino), Banken (Deutsche Bank), Klosterapotheke, Optiker (Apollo, MATT, Niedermayer),
  Mode (C&A, KiK, liberty woman, mister*lady, Kürzinger, Mode Frenzel …), Friseure, Telekom, freenet, Müller …
- **NORMA:** ganze Straßenfront von Haus Obere Marktstraße 8 (4 Wandstücke: 6,2 m + 9,3 m mit großem rotem
  Schild, 2,9 m + 3,7 m als Schaufenster) plus 3,5 m hoher NORMA-Werbeturm an der Straße. Daneben C&A mit
  großer weiß-blauer Front (8,6 m).
- **Straßenschilder:** 3 blaue Schilder (Schützenstraße/Bahnhofstraße, Bahnhofstraße/Badstraße, Obere Marktstraße).
- **Markisen:** 9 gestreifte Markisen an Bäckereien, Cafés und Gastro.
- **Alles bleibt bei Nacht sichtbar** (Schilder und Schaufenster leuchten, ohne Beleuchtungskosten).
- **Prüfung:** `node tools/check-city.mjs` bestanden, neu darin: Korridor-Prüfung (jede Front auf echter Hauswand,
  Abschnitt in der Wand, Breite ≥ 2,5 m, Normale nach außen, keine Überlappung; Schilder und Turm neben der Fahrbahn
  und außerhalb der Häuser). Browser (Cloud-Browser, Software-WebGL): 34 Fronten, 0 übersprungen, 9 Markisen,
  3 Schilder, 1 Turm, 0 Verstöße bei Möbeln und Spielplätzen, keine Seitenfehler.
- **Screenshots:** `docs/08-obere-marktstrasse-laeden.jpg`, `docs/09-norma-ca.jpg`, `docs/10-norma-nacht.jpg`.
- **Version 4.7.0**, Build ok (Chunk 6,66 MB). APK und Release siehe Releases.

## 2. Offene Bugs

1. **Kamera:** fährt in engen Gassen und an Hauswänden manchmal durch die Wand (keine Kamerakollision).
2. **Ladenfronten:** sitzen an LoD2-Wänden; wo LoD2 und OSM leicht versetzt sind, kann ein Schild ein paar
   Dezimeter neben dem echten Eingang sitzen. Schaufenster sind je Ladentyp gleich (stilisiert, keine Fotos).
   Hotelgasthof Dietmayr und O2 haben keine Front (keine freie Wand erwischt).
3. **NORMA/C&A:** keine echten Daten zu Verkaufsfläche oder Eingang; Fronten aus der Straßenwand abgeleitet.
   C&A sitzt am LoD2-Haus 2068 (OSM-Grundrisse 6 und 7 sind dort ein Haus).
4. **Rest der Stadt:** nur die 31 Läden im Korridor haben Ladenfronten; alle anderen Straßen (NeuerMarkt,
   Untere Marktstraße, Klostergasse …) haben weiter nur Fassaden ohne Schilder.
5. **Spielplätze:** generische Geräte; echte Geräte-Standorte fehlen (außer Rutsche am Residenzplatz).
6. **LoD2-Restfehler:** 37 nicht-ebene Wandflächen, 10,5 % der Wandnormalen nach innen (durch `DoubleSide` sichtbar),
   92 Nullflächen werden übersprungen.
7. **Fassaden:** Farben, Fenster und Türen prozedural. Schilder/Logos sind eigene Annäherungen, nicht aus der Nähe geprüft.
8. **Performance/APK:** echte Bildrate nicht gemessen; APK nicht auf einem echten Android-Gerät getestet.
9. **Kosmetik:** ungenutzte Auto-Funktionen in `physics.js`; `world-traffic.js` heißt weiter „traffic“.

## 3. Nächste 3 Schritte

1. **Nächster Streckenabschnitt:** Obere Marktstraße ab NORMA bis Rathaus/NeuerMarkt, dann Untere Marktstraße und
   Klostergasse mit demselben Generator (`tools/build-corridor.mjs`: Route verlängern, neu erzeugen, prüfen, Bilder).
2. **Kamera-Kollision:** Strahl- oder Kugeltest gegen die Haus-Collider; Kamera bei Wandkontakt nach vorn ziehen.
3. **Feinschliff Korridor:** echte Eingänge (OSM `entrance`) für Türen nutzen, große Marken-Schaufenster je Laden
   unterscheiden, Schilder aus der Nähe auf Lesbarkeit prüfen; danach Gerätetest der APK (Touch, Ton, Bildrate).
