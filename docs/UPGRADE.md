# Oberpfalz Ride 4.0 – Upgrade-Notizen

Kein Neubau. Bestehende Struktur bleibt: App-Aufbau (Vite + three.js, game/src), HUD, Minimap, Koordinaten, Tempo bis 230 km/h und Steuerung. Neu bzw. überarbeitet sind Grafik, Welt-Streaming, Physik, Verkehr und Effekte.

## Ordner-Plan

| Bereich | Datei | Status |
|---|---|---|
| Fahrwerk, Kamera, HUD, Minimap, Auftraege | game/src/main.js, ui.js, map-draw.js, streets.js, vehicles.js, models.js | bleibt, kleine Ergaenzungen (Kamera-Roll, Partikel, Minimap-Verkehr, F1-Overlay) |
| Welt | game/src/world.js | ueberarbeitet (Texturen, Wind, Schatten-LOD, Dispose, NavMesh/Jolt-Anbindung) |
| Texturen | game/src/world-tex.js | neu geschrieben (Asphalt, Putz, Ziegel, Gras, Hazard) |
| Atmosphaere | game/src/world-atmo.js | bleibt (Abend / Tag / Nacht) |
| Verkehr | game/src/world-traffic.js | ueberarbeitet (Jolt-Karosse, NavMesh-Umfahrung) |
| Physik | game/src/physics.js | neu (Jolt WASM) |
| NavMesh | game/src/nav.js | neu (Recast) |
| Haus-LOD | game/src/impostors/*.webp, impostor-data.js, bake.js, bake.html | neu (Foto-Atlas fuer Haeuser in mittlerer Entfernung) |
| Doku | docs/UPGRADE.md | neu |

## 27 Bereiche

ja = eingebaut und geprueft, teil = eingebaut, nur teilweise geprueft, Konzept = nur Vorlage, nein = bewusst nicht uebernommen.

### Block A
1. Renderer-Setup: three.js 0.187, PCFSoftShadowMap, Qualitaetsstufe ?q=high. ja
2. PBR-Materialien & Shader: MeshStandardMaterial mit Map/Roughness/Bump/AO fuer Asphalt, Putz, Ziegel, Gras; Pfuetzen ueber Roughness; Wind-Shader fuer Blaetter. ja, Optik nicht gesichtet
3. Lighting, Schatten & IBL: weiche Schatten, Baumschatten nach Kachel-Entfernung, Umgebungskarte bleibt. ja
4. Atmosphaere, Fog & Post: drei Stimmungen, Nebel; kein Post-Stack (Bloom/ACES nur Konzept). teil
5. Texturen & Kompression: prozedurale Canvas-Maps, Haus-Foto-Atlas WebP (ca. 4,5 MB), Budget 5 GB eingehalten. ja
6. Prozedurale Architektur: LoD2-Haeuser bleiben (echte Grundrisse, Hoehen, Dachformen, Dachfarben DOP20); Fassaden prozedural, nicht eins zu eins. teil
7. Weathering & Decals: Pfuetzen-Roughness, Schmutz-AO; keine Reifenspur-Decals. teil
8. Vegetation & Foliage: Wind, Schatten nur bis mittlere Entfernung. ja
9. Geometrie & Instancing: Strassen, Laternen, Baeume, Autos, Truemmer als InstancedMesh; dispose beim Entladen. ja
10. Chunk-Streaming & LOD: 80-m-Kacheln, 280 m Radius, Cache max. 72; Haeuser nah Detailmodell, mittel Foto-Atlas, fern weg. ja
11. Asset-Pipeline & Build: alles aus Code + LoD2/DOP20/OSM; Bundle ca. 6,4 MB inkl. Jolt WASM. ja
12. Frame-Time & Visual QA: F1-Overlay (FPS, Jolt, NavMesh, LOD); neue Optik nicht per Screenshot geprueft. teil

### Block B
13. Vehicle Controller: eigenes Raycast-Fahrwerk bleibt (230 km/h, Drift, Boost). ja
14. Fixed-Timestep & Physik: Fahrwerk 120 Hz; Jolt-Schritt pro Frame, Haus-Collider, Auto-Boxen, Truemmer (max. 40), Boden 900x900 m. ja (Node + Init im Browser)
15. Kollisions-Meshes & Raycasting: Jolt-Hausboxen, Rechtecktest phys.carHit statt Kreis, Auto-Boxen. teil (Crash im Browser nicht durchgespielt)
16. Kamera & Damping: Kamera neigt sich mit der Schraeglage. ja
17. Animation & Clips: keine Aenderung. nein
18. Game-Feel & Juice: Funkenstaub, Reifenspray, Truemmer physikalisch, Crash-Ton mit Panning. teil (Kontakt-Funken ungeprueft)
19. 3D-Audio & Mixing: crashAt mit Stereo-Pan. ja
20. HUD & UI: HUD und Minimap bleiben; Verkehr auf Minimap; F1-Leistungsanzeige. ja

### Block C
21. Wicked Engine: nur Referenz. Konzept
22. Jolt Physics: nativ (jolt-physics 1.1.2, WASM): Haus-Collider, dynamische Auto-Boxen, Truemmer-Boxen, Karacho-Rechtecktest. teil
23. Effekseer: Workflow als Vorlage, eigene Partikel in three.js, Effekseer selbst nicht eingebunden. teil
24. Terrain3D: Konzept (Stadt flach, keine Hoehen/Boschungen noetig). Konzept
25. Voxel Tools: Konzept; umgesetzt sind nur Jolt-Truemmerboxen. teil
26. Material Maker: Vorlage; Asphalt-/Putz-/Ziegel-Maps prozedural per Canvas. teil
27. Recast Navigation: nativ (recast-navigation 0.44): NavMesh aus allen 699 Strassen (cs 2/ch 1, 2672 Dreiecke), Autos fragen path() ab, Umfahrung wenn NavMesh-Weg > direkt + 25 m. ja (Node + Init im Browser)

## Nativ oder Referenz

| Quelle | Nutzung | Lizenz |
|---|---|---|
| jrouwe/JoltPhysics (npm jolt-physics) | nativ | MIT |
| Recast Navigation / isaac-mason/recast-navigation-js 0.44 | nativ | Zlib / MIT |
| turanszkij/wickedengine | Referenz | MIT |
| effekseer/Effekseer | Referenz | MIT |
| TokisanGames/Terrain3D | Referenz, nicht noetig | MIT |
| Zylann/godot_voxel | Referenz, nicht eingebaut | MIT |
| RodZill4/material-maker | Referenz | MIT |
| CloudAI-X/threejs-skills, gamedev-skills/awesome-gamedev-agent-skills, freshtechbro/claudedesignskills | Skills als Leitlinien, Kopien teils unter skills/ | siehe jeweiliges Repo |

## Reel (Instagram DhiEZmkPY1J)

Zehn Stichworte im Video: High-poly models, PBR textures, Emissive maps, Image-based lighting, Soft shadows, Planar reflection, Roughness map, Atmospheric fog, GPU particles, Bloom + ACES. Uebernommen: PBR-Texturen mit Roughness-Map, weiche Schatten, Nebel, eigene Partikel. Nicht umgesetzt: High-poly-Modelle, Emissive-Maps, Planar-Reflexion, Bloom + ACES.

## Geprueft / nicht geprueft

- npm run build laeuft durch (Chunk ca. 6,4 MB).
- Node: Jolt-Init, 86 Haus-Collider, NavMesh aus 699 Strassen ready, Pfad Start -> Altstadt (13 Punkte).
- Browser (Preview, ?q=high): keine Seitenfehler, Jolt ready (91 Koerper), NavMesh ready.
- Nicht geprueft: Fahrgefuehl, Crash mit Auto, Funken, FPS auf echter Hardware, neue Optik per Screenshot, Android-APK.
