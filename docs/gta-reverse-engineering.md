# GTA 5 / GTA 6 – Reverse Engineering der Optik (öffentliche Quellen)

Stand: 27.12.2026. Zweck: Verstehen, wie GTA V und GTA VI aussehen und warum, und daraus die Optik
von Oberpfalz Ride neu aufbauen – mit eigenem Code, ohne Inhalte oder Dateien der Spiele.

## 1. Umfang und ehrliche Grenzen

- **Kein Binary-Reverse-Engineering.** Es wurden keine GTA-Dateien, Konsolen, Discs oder Binaries
  untersucht, ausgeführt oder entpackt. Es gibt keine Freigabe und kein Artefakt dafür im Arbeitsordner.
- **GTA VI hat keinen PC-Build** (Release 19.11.2026 nur für PS5 und Xbox Series X|S). Die Aussagen zu
  GTA VI stammen aus offiziellen Rockstar-Texten, Trailern und Fachanalysen (v. a. Digital Foundry).
- **Keine Assets übernommen.** Keine Modelle, Texturen, Sounds, Musik, Logos oder Shader-Codes.
  Alle Effekte in Oberpfalz Ride sind selbst in three.js/GLSL geschrieben.
- Jede Aussage unten hat eine Quelle und eine Einordnung (Belegart, Sicherheit). Unsichere Punkte
  stehen ausdrücklich als Vermutung oder offen markiert.

## 2. Befunde GTA V (RAGE-Engine, PC)

| # | Befund | Beleg | Sicherheit |
|---|---|---|---|
| V1 | **Deferred-Pipeline in HDR.** Pro Frame u. a.: Umgebungs-Cubemap (6 × 128 px, nur Szenerie, ohne Autos/Figuren) → G-Buffer (5 Ziele, ~1.900 Draw-Calls) → Schatten (4 CSM-Kaskaden in 1024×4096) → Planar-Reflexion (240×120) → SSAO (halbe Auflösung) → Lighting → SSS (nur Haut) → Wasser → Light-Shafts → Nebel → Himmel → Wolken → Transparentes → Post. | [Courrèges, Graphics Study Teil 1–3](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/); [Goodvibes, rendering-and-visual-settings](https://github.com/Goodvibes74/gta5-under-the-hood/blob/main/docs/rendering/rendering-and-visual-settings.md) | statisch (RenderDoc-Capture), hoch |
| V2 | **Timecycle:** Pro Wetter eine Datei mit 423 Variablen, 2 Regionen (GLOBAL, URBAN) und 13 Stützstellen über den Tag; dazwischen wird interpoliert, dann zwischen vorherigem und nächstem Wetter geblendet. 17 Wettertypen; Verteilung: CLEAR 32 %, SMOG 27 %, EXTRASUNNY 23 %, CLOUDS 7 %, OVERCAST 6 %, Rest Regen/Gewitter/Nebel. | [Goodvibes, timecycle-and-post-effects](https://github.com/Goodvibes74/gta5-under-the-hood/blob/main/docs/rendering/timecycle-and-post-effects.md); [time-and-weather](https://github.com/Goodvibes74/gta5-under-the-hood/blob/main/docs/world/time-and-weather.md) | Datamining-Doku, mittel–hoch |
| V3 | **Tonwertkurve:** Uncharted-2-/Hable-Filmic-Kurve statt Reinhard (erhält Schwarzsättigung besser), Gamma in derselben Stufe. Auto-Exposure über mittlere Leuchtdichte (1×1-Textur), langsam über die Zeit, dunkel→hell schneller als hell→dunkel. Bloom-Schwelle hängt an der Belichtung, Mip-Kette bis 1/16. | [Courrèges Teil 1](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/) | statisch, hoch |
| V4 | **Himmel, Dunst, Wolken:** Light-Shaft-Map (halbe Auflösung, Raymarch gegen Sonnenschatten), danach Nebel (verdeckt Low-Poly-Fernwirkung), Himmelskuppel in einem Draw-Call, Wolkenring mit 2048×512 Dichte-/Normal-Karte. Nebelparameter (`fog_start`, `fog_density`, `fog_falloff`, Haze-Farbe, `fog_hdr`) sind zentrale „Look“-Schrauben. | Courrèges Teil 1; Goodvibes timecycle | statisch, hoch |
| V5 | **Sonne und Licht im Post:** Lensflare = bildbasiert (Blau-Halo aus dem Bright-Pass) plus Sprite-System nur für die Sonne: 12 rotierte Quads für Strahlen, 70 Sprites entlang der Achse Sonne→Bildmitte; Größe hängt an der Blende. Anamorphe blaue Streifen nur auf sehr hellen Quellen (Scheinwerfer) nachts. Verzerrung + chromatische Aberration zum Rand (Rot stärker) im selben Pixel-Shader. | [Courrèges Teil 3](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-3/) | statisch, hoch |
| V6 | **Reflexionen:** Cubemap nur der Szenerie (Autos/Figuren fehlen darin) für Lack und Glas; Planar-Reflexion (240×120) für Wasser, Pfützen, nasse Straßen, Spiegel; G-Buffer-Diffuse enthält Nässe-Einfluss. | Courrèges Teil 1–2; [Engine Wiki G-Buffer](https://kalmarv.github.io/engine-wiki/engines/rage/shaders/deferred-shading) | statisch, hoch |
| V7 | **Fahrzeuglack:** Spekular + Fresnel + Umgebungsreflexion; kein dokumentierter Clearcoat-Lobe in den Paint-Shadern („klarer Lack“ entsteht aus Glanz, Fresnel und Cubemap). | [Sollumz Vehicle-Shader](https://docs.sollumz.org/documentation/fragments.yft/vehicle-shaders) | Doku, mittel; Gegenbeleg möglich |
| V8 | **Nacht:** zehntausende instanzierte Licht-Quads + Coronas + Bloom; Straßenlaternen und Fenster tragen den Nacht-Look. | Courrèges Teil 2; Goodvibes rendering | statisch, hoch |
| V9 | **Post-Qualität:** Bloom, Motion Blur, Lensflare, DoF und Lichtstrahlen hängen an der Post-FX-Stufe; ohne „Ultra Post“ wirkt die Ferne „zu schlicht“ (DF). Motion Blur ist ein Hybrid aus kamerarotativem Blur, Spielerpixel per Stencil ausgenommen. | [NVIDIA PC-Guide](https://www.nvidia.com/en-us/geforce/news/grand-theft-auto-v-pc-graphics-and-performance-guide); [DF PC-Face-off](https://www.digitalfoundry.net/articles/digitalfoundry-2015-grand-theft-auto-5-pc-face-off); Courrèges Teil 3 | Presse/statisch, mittel |

Nicht bestätigt: exakte Werte der meisten Timecycle-Variablen (nur wenige öffentliche XML-Kopien,
teils modifiziert); ob Körnung/Vignette/CA im Normalbetrieb immer aktiv sind.

## 3. Befunde GTA VI (Stand Dezember 2026)

| # | Befund | Beleg | Sicherheit |
|---|---|---|---|
| VI1 | **Release 19.11.2026**, nur PS5 / PS5 Pro / Xbox Series X\|S, kein PC-Build angekündigt; 30 fps als Ziel; RT-Global-Illumination und RT-Reflexionen auf allen Konsolen, RT-Schatten nur auf PS5 Pro; Basis: hochauflösende Schattenkarten mit variabler Penumbra. | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/39akk424a9oo53/grand-theft-auto-vi-now-available); [DF-Review 18.11.2026](https://www.digitalfoundry.net/reviews/grand-theft-auto-6-a-landmark-achievement-that-redefines-a-console-generation); [Wccftech-Q&A](https://wccftech.com/grand-theft-auto-vi-amd-fsr-4-xbox-series-s-ray-tracing) | offiziell + Presse, hoch |
| VI2 | **Render-Ziele laut Rockstar:** HDR/SDR von Anfang an, Lichtquellen „nach realen physikalischen Eigenschaften“ kalibriert, neue physikalisch basierte Materialbibliothek, danach eine „Bild-Pipeline nach Vorbild echter Kino-Kameras und Filmbehandlung“. | Wccftech-Q&A (Rockstar-Tech-Leads), 18.11.2026 | offiziell, hoch |
| VI3 | **Wolken/Wetter:** physikalisch basierter Himmel und prozedurales volumetrisches Wolkenmodell (aus RDR2 weiterentwickelt), lokale, dynamische Wettersysteme, Wind, anhaltende Pfützen nach Regen, Regenbögen; Straßenlaternen gehen allmählich an, Fenster leuchten mit der Dämmerung auf. | [DF-Review](https://www.digitalfoundry.net/reviews/grand-theft-auto-6-a-landmark-achievement-that-redefines-a-console-generation); [Game Informer](https://gameinformer.com/exclusive/2026/09/29/exclusive-grand-theft-auto-vi-features-tropical-storms-and-hurricanes); [80.lv](http://80.lv/articles/behind-the-incredible-new-tech-and-systems-rockstar-built-to-make-gta-6-feel-alive) | offiziell/Presse, hoch |
| VI4 | **Post-Look:** Ein Rockstar-Programmierer nennt Belichtung, Lensflare, Bloom, DoF, lokalen Nebel, Aerial Perspective und Licht „so wichtig für den Vice-City-Nachtleben-Look“; Vignette ist eine künstlerische Entscheidung ohne Schalter. | [Feed4Gamers-Zusammenfassung der Entwicklerposts](http://feed4gamers.com/article/334838/gta-vi-developers-reveal-how-the-game-s-graphics-were-created-from-water-and-weather-to-lighting.htm); Wccftech | Presse, mittel–hoch |
| VI5 | **Farbstimmung der Trailer:** türkis/pink/orange/gold, Sonnenuntergangs-Gegenlicht, feuchter Dunst, Neon-Spüllicht, kräftige Silhouetten, nasse Pfützen mit Spiegelungen. Hinweis: Der Launch-Trailer hatte simulierte Linsen-/Bloom-Effekte, die im fertigen Spiel laut DF weitgehend entfernt wurden; die AgX-Tonwertung ist eine Vermutung von Spezialisten, nicht bestätigt. | [Creative Bloq](https://www.creativebloq.com/news/the-new-gta-vi-trailer-looks-too-good-to-be-real-but-graphics-arent-its-biggest-achievement); [DF 27.11.2026](https://www.digitalfoundry.net/features/how-gta-6s-graphics-evolved-from-pre-release-trailers-to-the-final-game); [DF 16.10.2026](https://www.digitalfoundry.net/features/gta-6-launch-trailer-analysis-has-a-long-standing-tech-issue-been-fixed) | Presse, mittel; AgX ausdrücklich unsicher |
| VI6 | **Dichte:** Verkehr, Passanten und Straßenlaternen bis zum Horizont, kaum sichtbare LOD-Wechsel; HAAR als Strandsystem, Schweiß-/Regen-Systeme. | DF-Review; [Ars Technica](https://arstechnica.com/gaming/2026/11/grand-theft-auto-vi-the-ars-technica-review/) | Presse, hoch |

## 4. Was wir daraus gebaut haben (Oberpfalz Ride 5.0.0)

| GTA-Befund | Umsetzung | Datei |
|---|---|---|
| V2 Timecycle mit 13 Stützstellen + Wetter-Blend | 13 Stützstellen über 24 h (Nacht, Morgengrauen, Morgen, Vormittag, Mittag, Nachmittag, Goldene Stunde, Sonnenuntergang, Blaue Stunde, Nacht), Wettervarianten **smog** und **overcast** (Regen) werden gewichtet gemischt; 4 Stimmungen (Abend, Tag, Nacht, Regen) mit weicher Überblendung über 2,6 s (Taste N). | `game/src/timecycle.js` (neu), `game/src/world-atmo.js` (umgebaut) |
| V3 Hable-Filmic + Auto-Exposure + Bloom | Final-Pass mit Hable/Uncharted-2-Kurve, sRGB, Auto-Exposure aus 1×1-Leuchtdichte (48×27 → 1×1 → Augenanpassung, dunkel→hell schneller), Bloom bleibt HDR vor der Kurve. | `game/src/post-gta.js` (neu) |
| V5 Sonnen-Lensflare, anamorphe Streifen, Objektiv | Halo-Ring, 12 Strahlen in Polarform, 6 Geister entlang Sonne→Mitte; Sichtbarkeit über die HDR-Leuchtdichte an der Sonnenposition (hinter Häusern kein Flare). Blaue horizontale Streifen aus dem Bloom-Bild (`renderTargetsHorizontal[0]`). Tonnenverzerrung + chromatische Aberration (Rot stärker). | `game/src/post-gta.js` |
| V4/V6 Aerial Perspective, Dunst, nasse Straße | Himmel mit In-Scattering am Horizont zur Sonne hin, Dunstsaum, HDR-Sonnenscheibe; Nebelfarbe = Horizontfarbe; Dunst-Wetter erhöht Dichte und wärmt die Ferne. Regen: `uWetness` senkt Rauheit/Diffuse der Fahrbahn, verstärkt Planar-Reflexion, 700 Regenlinien um die Kamera. | `game/src/world-atmo.js`, `game/src/planar-reflect.js`, `game/src/timecycle.js` |
| V1/V6 Umgebungs-Cubemap ohne Fahrzeug | Dynamische 96-px-Cubemap an der Spielerposition (Fahrzeug und Hilfsobjekte ausgeblendet), PMREM-Umwandlung, alle ~60 Frames bzw. nach 6 m Fahrt; Lack, Chrom, Glas und nasse Pfützen spiegeln die echte Umgebung. | `game/src/env-capture.js` (neu), `game/src/main.js` |
| V8 Nacht-Look | Fenster, Laternen, Schaufenster und Scheinwerfer über den Timecycle; Bloom, anamorphe Streifen und Vignette verstärken den Nacht-Look; Scheinwerferkegel am Fahrer etwas dezenter. | `game/src/timecycle.js`, `game/src/main.js` |
| VI3/VI4 Regen, Pfützen, warme Fenster in der Dämmerung | Stimmung „Regen“ (18:15 Uhr, bedeckt): nasse Straßen, Regen, Laternen und Fenster an, kühlere Farben; Pfützen bleiben in jeder Stimmung. | `game/src/timecycle.js` |

## 5. Was wir bewusst nicht übernommen haben

- **Keine GTA-Inhalte:** keine Modelle, Texturen, Sounds, Musik, Marken, Karten oder Schriftarten aus GTA.
- **Keine echte Global Illumination / kein Raytracing:** Der Browser-Renderer (WebGL2/three.js) bleibt
  bei Rasterisierung mit SSAO, Planar-Reflexion und Cubemap. RTGI, RT-Reflexionen und RT-Schatten aus GTA VI
  sind hier nicht umsetzbar.
- **Keine volumetrischen Wolken und kein Light-Shaft-Raymarch:** Der Himmel ist ein prozeduraler Shader
  mit zweischichtigen Wolken; die Sonnenstrahlen entstehen als Lensflare im Post.
- **Keine automatische Tageszeit:** Die vier Stimmungen werden mit N gewechselt und weich überblendet;
  ein voller 24-h-Lauf wäre möglich (Daten liegen vor), ist aber nicht eingeschaltet.
- **Kein KI-Verkehr, keine Passanten, keine Polizei:** Das Spiel hat seit 4.6 bewusst keinen KI-Verkehr.
  Die Dichte aus GTA V/VI ist damit nicht erreicht.
- **Keine 4 CSM-Kaskaden:** eine Schattenkarte (2048 px) mit weichem PCF.
- **Kein Clearcoat-Anspruch:** Fahrzeuglack nutzt weiter MeshPhysicalMaterial mit Clearcoat-Anteil und
  jetzt dynamischer Umgebungsreflexion; das ist eine eigene Design-Entscheidung, kein GTA-Beleg.

## 6. Prüfung

- `npm run build` in `game/` läuft durch (Vite 8.4.6, three 0.187).
- Cloud-Browser (Software-WebGL/SwiftShader, `?q=mid`): Titelbild, Stimmung Abend/Tag/Nacht/Regen,
  Blick zur Sonne (Lährer Weg), Fahrt mit 56 km/h und Qualitätsstufe „niedrig“ gerendert; Konsole nur
  GPU-Warnungen („GPU stall due to ReadPixels“), keine Fehler.
- Taste N: vier Wechsel Abend→Tag→Nacht→Regen→Abend mit Zwischenwerten während der Überblendung geprüft.
- **Nicht geprüft:** echte Bildrate auf einem Gerät mit GPU (nur Software-WebGL), Android-APK,
  Speicherverbrauch, Verhalten bei sehr großen Auflösungen. Die dynamische Cubemap kostet alle ~60 Frames
  sechs zusätzliche Szenen-Draws (96 px) plus PMREM; auf schwachen Geräten kann das ruckeln.

## 7. Quellen

1. Adrian Courrèges: GTA V – Graphics Study, Teil 1–3 (02.11.2015). https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/
2. Goodvibes74: gta5-under-the-hood – Timecycle, Wetter, Rendering, Streaming (GitHub).
3. Kalmarv Engine Wiki: RAGE Deferred Shading / G-Buffer. https://kalmarv.github.io/engine-wiki/engines/rage/shaders/deferred-shading
4. Sollumz-Dokumentation: Vehicle-Shader. https://docs.sollumz.org/documentation/fragments.yft/vehicle-shaders
5. NVIDIA: GTA V PC Graphics & Performance Guide. https://www.nvidia.com/en-us/geforce/news/grand-theft-auto-v-pc-graphics-and-performance-guide/
6. Digital Foundry: GTA V PC Face-off (2015), GTA V RT (2025), GTA VI Trailer-Analysen (2023–2026), Review und Konsolen-Vergleich (Nov. 2026).
7. Rockstar Newswire: GTA VI – verfügbar ab 19.11.2026; Preload/Technik; GTA V Enhanced RT (2025).
8. Wccftech: GTA VI Q&A zu Technik/FSR/RT (18.11.2026), Review (18.11.2026).
9. Game Informer: GTA VI Wetter (29.09.2026); 80.lv: Tech-Systeme (18.11.2026); Feed4Gamers: Entwicklerposts zu Wasser, Wetter, Licht (23.11.2026); Creative Bloq: Launch-Trailer (15.10.2026).
