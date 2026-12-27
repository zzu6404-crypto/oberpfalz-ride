# Oberpfalz Ride – Status (Version 4.8.0, 27.12.2026)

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
