# Playtest – Oberpfalz Ride v2

Geprüft im Cloud-Browser (Playwright, Software-WebGL), Dev-Server Port 3000.

| Prüfung | Ergebnis |
|---|---|
| Laden `?q=low` und `?q=mid`, keine Konsolenfehler | ok |
| Frischer Spielstand: 800 ¢, Yamaha MT-09, Stimmung „Abend" | ok |
| Sichtprüfung Abend: Dom, Giebelhäuser, Bäume, Schatten, HUD | ok (Bild `final-01-abend.png`) |
| Sichtprüfung Tag: blaues Himmel, Wolken, Schatten | ok (Bild `final-02-tag.png`) |
| Sichtprüfung Nacht: Fenster beleuchtet, Laternenkegel, Scheinwerfer | ok (Bild `final-03-nacht.png`) |
| Sichtprüfung Weiden: Flachdachblöcke, Zebrastreifen, Rampe, Hügel | ok (`35-weiden.png`) |
| Sichtprüfung Donau-Hafen: Backsteinhallen, Container, Auto | ok (`36-hafen.png`) |
| Sichtprüfung Minecraft-Viertel: Blockhäuser, Bäume, Schild | ok (`34-minecraft.png`, Schildtext nach Korrektur vollständig) |
| Fahren mit W (150 Schritte) | 133 km/h, x=0, z 128 → 97 |
| Auftrag m1: Prompt, E, Kurierfahrt, Ziel erreicht | +331 ¢, +58 Ruf, Mission beendet |
| Garage öffnen mit V, 45 Karten, schließen mit V | ok |
| Licht mit N: Abend → Mittag → Nacht → Abend | ok |
| Build `npm run build` | ok |

## Frühere Prüfungen (v1, gleiche Spiellogik)
- Zeitrennen 4 Checkpoints, Tempoblitz, Energiezelle, Rampe (7,5 m, +92 ¢), Drift, Kauf in der Garage, zu teurer Kauf, Speichern über Neuladen, Spielstand löschen, Pause, Hilfe, Kamera C, Hupe H, Reset R.

## Nicht geprüft
- Ton mit echten Ohren (lautlos im Testbrowser).
- Bildrate auf echter Grafikkarte; Software-Rendering ist langsam.
- Android-APK auf einem Gerät (nur CI-Build und Release-Download geprüft).
- Touch-Bedienung (nicht eingebaut).
