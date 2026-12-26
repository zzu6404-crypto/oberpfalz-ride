// OBERPFALZ RIDE – offene Welt: Rasterstadt mit 15×15 Straßen, Viertel nach Oberpfälzer Vorbild,
// Regensburger Dom, Donau-Hafen, Naabpark, Minecraft-Oberpfalz-Viertel, Verkehr, Energiezellen, Rampen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { radialTexture } from './models.js';
import { GRID, WORLD_HALF, LIMIT, mulberry32, roadCoord, blockCenter, ROAD_CENTERS, districtOf } from './world-util.js';
import {
  asphaltTexture, pavementTexture, cobbleTexture, grassTexture, oldTownTextures, modernTextures,
  shopTexture, createSignAtlas, hazardTexture, gableGeo,
} from './world-tex.js';
import { buildDom, buildMinecraftQuarter } from './world-special.js';
import { createAtmosphere } from './world-atmo.js';
import { createTraffic } from './world-traffic.js';
import { buildBase, addLamps, buildPools, buildMarkings, buildTrees, buildRamps } from './world-props.js';

export { GRID, WORLD_HALF, LIMIT, mulberry32, roadCoord, blockCenter, districtOf };

// ── Welt bauen ──────────────────────────────────────────────────────────
export function createWorld(scene, opts = {}) {
  const rng = mulberry32(20261226);
  const colliders = new Map();
  const oldGeos = [];      // Altstadt-Fassaden
  const modernGeos = [];   // moderne Fassaden
  const roofGeos = [];     // Dächer (Ziegel, Schiefer, Flachdach)
  const shopGeos = [];     // Schaufenster
  const propGeos = [];     // Laternen, Poller, Container, Schornsteine
  const lampGeos = [];     // Laternenköpfe (leuchten nachts)
  const padPave = [], padGrass = [], padCobble = [];
  const signGeos = [];
  const treeSpots = [];
  const lampSpots = [];
  const pickups = [];
  const rampDefs = [];
  const boxColliders = [];
  const landmarks = { dom: null };
  const blocks = [];
  const keyOf = (bi, bj) => `${bi},${bj}`;

  function addCollider(bi, bj, minX, maxX, minZ, maxZ) {
    const k = keyOf(bi, bj);
    if (!colliders.has(k)) colliders.set(k, []);
    colliders.get(k).push({ minX, maxX, minZ, maxZ });
  }
  function getColliders(x, z) {
    const bi = Math.round((x + 585) / 90);
    const bj = Math.round((z + 585) / 90);
    const list = [];
    for (let i = bi - 1; i <= bi + 1; i++) {
      for (let j = bj - 1; j <= bj + 1; j++) {
        const arr = colliders.get(keyOf(i, j));
        if (arr) for (const c of arr) list.push(c);
      }
    }
    return list;
  }
  function getBoxColliders(x, z, r) {
    const out = [];
    for (const c of boxColliders) {
      if (x > c.minX - r - 6 && x < c.maxX + r + 6 && z > c.minZ - r - 6 && z < c.maxZ + r + 6) out.push(c);
    }
    return out;
  }
  function colored(geo, hex) {
    const col = new THREE.Color(hex);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  }
  function addBox(list, w, h, d, x, y, z, hex, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    colored(g, hex);
    list.push(g);
    return g;
  }
  function addRoofGable(x, y, z, w, d, rh, hex, ry = 0) {
    const across = w >= d ? d : w, along = w >= d ? w : d;
    const g = gableGeo(across, along, rh);
    colored(g, hex);
    if (w >= d) g.rotateY(Math.PI / 2);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    roofGeos.push(g);
  }

  // ── Texturen & Materialien ──
  const asphaltTex = asphaltTexture();
  const pavementTex = pavementTexture();
  const cobbleTex = cobbleTexture();
  const grassTex = grassTexture();
  const winOld = oldTownTextures();
  const winModern = modernTextures();
  const shopTex = shopTexture();
  const atlas = createSignAtlas();
  const hazard = hazardTexture();

  // Außenland, Straßenbelag, Donau, Hügel
  buildBase(scene, grassTex, asphaltTex, rng);

  // ── Schilder-Helfer ──
  function applyCellUV(plane, cell) {
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      uv.setXY(i, cell.u0 + u * (cell.u1 - cell.u0), cell.v0 + v * (cell.v1 - cell.v0));
    }
  }
  function addSignPlane(cx, cz, horiz, sign, faceHalf, along, y, sw, sh, cellIdx) {
    const cell = atlas.cells[cellIdx % atlas.cells.length];
    const plane = new THREE.PlaneGeometry(sw, sh);
    applyCellUV(plane, cell);
    if (horiz) plane.rotateY(sign > 0 ? Math.PI / 2 : -Math.PI / 2);
    else plane.rotateY(sign > 0 ? 0 : Math.PI);
    const ox = cx + (horiz ? sign * (faceHalf + 0.16) : along);
    const oz = cz + (horiz ? along : sign * (faceHalf + 0.16));
    plane.translate(ox, y, oz);
    signGeos.push(plane);
  }
  // Fassade mit Schaufenster + Schild an der Straßenseite
  function dressFacade(bi, bj, bx, bz, w, h, d, blockCx, blockCz, groundH = 3.2) {
    const dx = bx - blockCx, dz = bz - blockCz;
    const horiz = Math.abs(dx) >= Math.abs(dz);
    const sign = horiz ? (dx >= 0 ? 1 : -1) : (dz >= 0 ? 1 : -1);
    const faceHalf = horiz ? w / 2 : d / 2;
    const faceWidth = horiz ? d : w;
    // Schaufensterband
    const bandW = Math.min(faceWidth - 2, 16);
    const bandH = groundH - 0.5;
    const band = new THREE.BoxGeometry(horiz ? 0.22 : bandW, bandH, horiz ? bandW : 0.22);
    const uv = band.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (bandW / 6), uv.getY(i));
    const ox = bx + (horiz ? sign * (w / 2 + 0.06) : 0);
    const oz = bz + (horiz ? 0 : sign * (d / 2 + 0.06));
    band.translate(ox, 0.4 + bandH / 2, oz);
    colored(band, 0xffffff);
    shopGeos.push(band);
    // Schild über dem Schaufenster
    const sw = Math.min(faceWidth - 3, 8.5);
    if (sw > 4) {
      const sh = sw / 4;
      addSignPlane(bx, bz, horiz, sign, faceHalf + 0.05, 0, Math.min(h - 1.4, groundH + 0.55 + sh / 2), sw, sh, Math.floor(rng() * atlas.cells.length));
    }
    void bi; void bj;
  }

  // ── Blöcke ──
  const PLASTER = [0xe8dcc6, 0xf0e6d2, 0xe3cfae, 0xd9c2a0, 0xefd9c4, 0xe6d3b3, 0xf2ead9, 0xdcc9b6, 0xe9d7b0];
  const MODERN_COL = [0xd6dbe1, 0xc3cbd3, 0xe6e2da, 0xb7c0c9, 0xd0d4d8, 0xc9beb0, 0xdfe3e6];
  const ROOF_COL = [0x9a4a34, 0x8a4030, 0xa35a3e, 0x7c3a2c, 0x5f5450, 0x6d4a3a, 0x8f5038];
  const CONTAINER_COLORS = [0xa8382c, 0x2a5c94, 0xd09a2c, 0x2f7a52, 0xb04a26, 0x6a4a86, 0x2f7f80];

  const domCtx = { scene, oldGeos, roofGeos, treeSpots, landmarks, addCollider, addBox, addRoofGable, colored };
  const mcCtx = { scene, propGeos, boxColliders, addBox };

  for (let bj = 0; bj < GRID.N - 1; bj++) {
    for (let bi = 0; bi < GRID.N - 1; bi++) {
      const cx = blockCenter(bi), cz = blockCenter(bj);
      const district = districtOf(cx, cz);
      const isHarbor = district === 'Donau-Hafen';
      const isPlaza = bi === 6 && bj === 6;
      const isMc = bi === 9 && bj === 6; // Minecraft-Oberpfalz-Viertel
      const isWeiden = district === 'Weiden';
      const isPark = !isHarbor && !isPlaza && !isMc && (district === 'Naabpark' ? rng() < 0.6 : rng() < 0.05);
      const kind = isMc ? 'mc' : isPlaza ? 'plaza' : isPark ? 'park' : isHarbor ? 'harbor' : isWeiden ? 'weiden'
        : (district === 'Regensburg Altstadt' || district === 'Amberg') ? 'old' : district === 'Naabpark' ? 'naab' : 'city';
      blocks.push({ bi, bj, cx, cz, kind });

      // Bodenplatte
      const padGeo = new THREE.BoxGeometry(72, 0.1, 72);
      padGeo.translate(cx, -0.03, cz);
      const pad = colored(padGeo, 0xffffff);
      if (isPark || isMc) padGrass.push(pad);
      else if (district === 'Regensburg Altstadt' || district === 'Amberg' || isPlaza) padCobble.push(pad);
      else padPave.push(pad);

      if (isMc) { buildMinecraftQuarter(mcCtx, bi, bj, cx, cz); continue; }
      if (isPlaza) { buildDom(domCtx, bi, bj, cx, cz); continue; }

      if (isPark) {
        const n = 8 + Math.floor(rng() * 5);
        for (let k = 0; k < n; k++) {
          const tx = cx + (rng() - 0.5) * 56, tz = cz + (rng() - 0.5) * 56;
          treeSpots.push({ x: tx, z: tz, s: 1.0 + rng() * 0.5 });
        }
        if (rng() < 0.6) {
          const pond = new THREE.Mesh(
            new THREE.CircleGeometry(8 + rng() * 5, 28),
            new THREE.MeshStandardMaterial({ color: 0x3b5f74, roughness: 0.07, metalness: 0.5, envMapIntensity: 1.2 })
          );
          pond.rotation.x = -Math.PI / 2;
          pond.position.set(cx + 12 - rng() * 24, 0.04, cz + 10 - rng() * 20);
          scene.add(pond);
        }
        continue;
      }

      if (isHarbor) {
        // Lagerhalle aus rotem Backstein mit Satteldach
        const w = 48 + rng() * 10, d = 40 + rng() * 8, h = 9 + rng() * 4;
        const bx = cx, bz = cz;
        const g = new THREE.BoxGeometry(w, h, d);
        g.translate(bx, h / 2, bz);
        const rep = Math.max(1, Math.round(w / 3.2)), vrep = Math.max(1, Math.round(h / 3.2));
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * vrep);
        colored(g, 0xb5765f);
        oldGeos.push(g);
        addRoofGable(bx, h, bz, w + 1.2, d + 1.2, 4 + rng() * 2.5, 0x5a5350);
        addCollider(bi, bj, bx - w / 2, bx + w / 2, bz - d / 2, bz + d / 2);
        // Container am Blockrand
        const stacks = 4 + Math.floor(rng() * 3);
        for (let k = 0; k < stacks; k++) {
          const side = rng() < 0.5 ? -1 : 1;
          const ccx = cx + side * (29 + rng() * 2) + (rng() - 0.5) * 3;
          const ccz = cz + (rng() - 0.5) * 52;
          const cc = CONTAINER_COLORS[Math.floor(rng() * CONTAINER_COLORS.length)];
          const cw = 7, chh = 2.6, cd = 2.8;
          const levels = 1 + Math.floor(rng() * 2);
          for (let lv = 0; lv < levels; lv++) {
            addBox(propGeos, cw, chh, cd, ccx, 1.32 + lv * (chh + 0.04), ccz, cc);
          }
          boxColliders.push({ minX: ccx - cw / 2, maxX: ccx + cw / 2, minZ: ccz - cd / 2, maxZ: ccz + cd / 2 });
        }
        continue;
      }

      const slots = [[-17, -17], [17, -17], [-17, 17], [17, 17]];
      for (let i = slots.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [slots[i], slots[j]] = [slots[j], slots[i]];
      }

      if (isWeiden) {
        // Moderne Stadt: 2–3 Büro- und Wohnblöcke mit Flachdach
        const count = 2 + Math.floor(rng() * 2);
        for (let s = 0; s < count; s++) {
          const [ox, oz] = slots[s];
          const w = 20 + rng() * 9, d = 20 + rng() * 9;
          const h = 15 + rng() * 26;
          const bx = cx + ox * 0.92, bz = cz + oz * 0.92;
          const col = MODERN_COL[Math.floor(rng() * MODERN_COL.length)];
          const g = new THREE.BoxGeometry(w, h, d);
          const rep = Math.max(1, Math.round(w / 7.2)), vrep = Math.max(1, Math.round(h / 7.2));
          const uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * vrep);
          g.translate(bx, h / 2, bz);
          colored(g, col);
          modernGeos.push(g);
          // Attika + Dachtechnik
          addBox(roofGeos, w + 0.5, 0.7, d + 0.5, bx, h + 0.3, bz, 0x8d9298);
          addBox(roofGeos, w * 0.34, 2.2, d * 0.3, bx + w * 0.14, h + 1.5, bz - d * 0.12, 0x9aa0a6);
          if (h > 26 && rng() < 0.6) addBox(roofGeos, w * 0.5, 3 + rng() * 3, d * 0.5, bx - w * 0.05, h + 2 + rng(), bz, col);
          addCollider(bi, bj, bx - w / 2, bx + w / 2, bz - d / 2, bz + d / 2);
          if (s < 2 && rng() < 0.9) dressFacade(bi, bj, bx, bz, w, h, d, cx, cz, 3.4);
        }
        continue;
      }

      // Altstadt, Amberg, Naabpark-Wohnhäuser, Stadtviertel: Giebelhäuser
      const oldTown = district === 'Regensburg Altstadt' || district === 'Amberg';
      const count = 3 + Math.floor(rng() * 2);
      for (let s = 0; s < Math.min(count, 4); s++) {
        const [ox, oz] = slots[s];
        const w = (oldTown ? 15 : 16) + rng() * 7;
        const d = (oldTown ? 15 : 16) + rng() * 7;
        const h = oldTown ? 9.5 + rng() * 7 : 8.5 + rng() * 6.5;
        const bx = cx + ox, bz = cz + oz;
        const col = PLASTER[Math.floor(rng() * PLASTER.length)];
        const g = new THREE.BoxGeometry(w, h, d);
        const rep = Math.max(1, Math.round(w / 6.4)), vrep = Math.max(1, Math.round(h / 6.4));
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * vrep);
        g.translate(bx, h / 2, bz);
        colored(g, col);
        oldGeos.push(g);
        // Satteldach
        const rh = 2.6 + rng() * 2.4;
        const roofCol = ROOF_COL[Math.floor(rng() * ROOF_COL.length)];
        addRoofGable(bx, h, bz, w + 0.9, d + 0.9, rh, roofCol, rng() < 0.5 ? 0 : Math.PI / 2);
        // Schornstein
        if (rng() < 0.6) addBox(roofGeos, 0.7, 1.6, 0.7, bx + (rng() - 0.5) * w * 0.4, h + rh * 0.75, bz + (rng() - 0.5) * d * 0.4, 0x8a6a58);
        addCollider(bi, bj, bx - w / 2, bx + w / 2, bz - d / 2, bz + d / 2);
        if (s < 3 && rng() < 0.85) dressFacade(bi, bj, bx, bz, w, h, d, cx, cz, 3.1);
      }
    }
  }

  // ── Meshes bauen ──
  const oldMat = new THREE.MeshStandardMaterial({
    map: winOld.map, emissiveMap: winOld.emissive, emissive: 0xffffff, emissiveIntensity: 0.5,
    vertexColors: true, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.25,
  });
  const oldMesh = new THREE.Mesh(mergeGeometries(oldGeos, false), oldMat);
  oldMesh.castShadow = true; oldMesh.receiveShadow = true;
  scene.add(oldMesh);
  for (const g of oldGeos) g.dispose();

  const modernMat = new THREE.MeshStandardMaterial({
    map: winModern.map, emissiveMap: winModern.emissive, emissive: 0xffffff, emissiveIntensity: 0.5,
    vertexColors: true, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.65,
  });
  const modernMesh = new THREE.Mesh(mergeGeometries(modernGeos, false), modernMat);
  modernMesh.castShadow = true; modernMesh.receiveShadow = true;
  scene.add(modernMesh);
  for (const g of modernGeos) g.dispose();

  const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.03, envMapIntensity: 0.3 });
  // Satteldächer sind nicht-indiziert, Kästen und Spitzen schon → erst angleichen, dann mischen.
  const roofMerged = mergeGeometries(roofGeos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  const roofMesh = new THREE.Mesh(roofMerged, roofMat);
  roofMesh.castShadow = true; roofMesh.receiveShadow = true;
  scene.add(roofMesh);
  for (const g of roofGeos) g.dispose();

  shopTex.repeat.set(1, 1);
  const shopMat = new THREE.MeshStandardMaterial({
    map: shopTex, color: 0xffffff, emissive: 0xffd9a0, emissiveMap: shopTex, emissiveIntensity: 0.35,
    roughness: 0.25, metalness: 0.25, envMapIntensity: 0.9, vertexColors: true,
  });
  const shopMesh = new THREE.Mesh(mergeGeometries(shopGeos, false), shopMat);
  scene.add(shopMesh);
  for (const g of shopGeos) g.dispose();

  // ── Straßenlaternen + Lichtkegel ──
  addLamps(GRID, roadCoord, addBox, propGeos, lampGeos, lampSpots);

  const props = new THREE.Mesh(mergeGeometries(propGeos, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45, envMapIntensity: 0.6 }));
  props.castShadow = true; props.receiveShadow = true;
  scene.add(props);
  for (const g of propGeos) g.dispose();

  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffdc9e, emissiveIntensity: 0.2, roughness: 0.4, metalness: 0.1 });
  const lampHeads = new THREE.Mesh(mergeGeometries(lampGeos, false), lampMat);
  scene.add(lampHeads);
  for (const g of lampGeos) g.dispose();

  const poolMat = buildPools(scene, lampSpots, radialTexture());

  // ── Bodenplatten ──
  pavementTex.repeat.set(18, 18);
  const paveMat = new THREE.MeshStandardMaterial({ map: pavementTex, color: 0xffffff, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.3 });
  const paveMesh = new THREE.Mesh(mergeGeometries(padPave, false), paveMat);
  paveMesh.receiveShadow = true; scene.add(paveMesh);
  for (const g of padPave) g.dispose();

  cobbleTex.repeat.set(20, 20);
  const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, color: 0xffffff, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.3 });
  const cobbleMesh = new THREE.Mesh(mergeGeometries(padCobble, false), cobbleMat);
  cobbleMesh.receiveShadow = true; scene.add(cobbleMesh);
  for (const g of padCobble) g.dispose();

  const parkGrass = grassTex.clone();
  parkGrass.repeat.set(16, 16); parkGrass.needsUpdate = true;
  const parkMat = new THREE.MeshStandardMaterial({ map: parkGrass, color: 0xffffff, roughness: 1, metalness: 0 });
  const parkMesh = new THREE.Mesh(mergeGeometries(padGrass, false), parkMat);
  parkMesh.receiveShadow = true; scene.add(parkMesh);
  for (const g of padGrass) g.dispose();

  // ── Fahrbahnmarkierungen ──
  buildMarkings(scene, GRID, ROAD_CENTERS, roadCoord);

  // ── Schilder ──
  const signMat = new THREE.MeshBasicMaterial({ map: atlas.texture, side: THREE.DoubleSide });
  const signs = new THREE.Mesh(mergeGeometries(signGeos, false), signMat);
  scene.add(signs);
  for (const g of signGeos) g.dispose();

  // ── Bäume ──
  buildTrees(scene, treeSpots, rng, [0x4f6b3a, 0x5c7a44, 0x47603a, 0x667f4c]);

  // ── Energiezellen (amberfarbene Marker) ──
  const pickupGeo = new THREE.OctahedronGeometry(0.32, 0);
  const pickupMat = new THREE.MeshStandardMaterial({ color: 0xf0a93a, emissive: 0xd88a1a, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 });
  const ringGeo = new THREE.TorusGeometry(0.6, 0.035, 6, 22);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xc98a2a, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.4 });
  const pickupPositions = [];
  let guard = 0;
  while (pickupPositions.length < 42 && guard++ < 600) {
    const axis = rng() < 0.5 ? 'x' : 'z';
    const road = ROAD_CENTERS[Math.floor(rng() * ROAD_CENTERS.length)];
    const t = (rng() - 0.5) * 1180;
    const off = (rng() < 0.5 ? -1 : 1) * (5.4 + rng() * 2);
    const x = axis === 'x' ? t : road + off;
    const z = axis === 'x' ? road + off : t;
    if (Math.abs(x) > 610 || Math.abs(z) > 600) continue;
    if (Math.hypot(x - 8.5, z - 62) < 30) continue; // nicht direkt am Start (Schützenstraße 8)
    if (pickupPositions.some((p) => Math.hypot(p.x - x, p.z - z) < 40)) continue;
    pickupPositions.push({ x, z });
  }
  pickupPositions.forEach((p, i) => {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(pickupGeo, pickupMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    grp.add(core, ring);
    grp.position.set(p.x, 1.05, p.z);
    scene.add(grp);
    pickups.push({ id: i, x: p.x, z: p.z, mesh: grp, collected: false, phase: rng() * Math.PI * 2 });
  });

  // ── Sprungrampen ──
  buildRamps(scene, hazard, rampDefs, roadCoord);

  // ── Verkehr ──
  const { cars, updateTraffic } = createTraffic(scene, ROAD_CENTERS, rng);

  // ── Auftragsorte, Lieferziele, Kreuzungen ──
  const intersections = [];
  for (const x of ROAD_CENTERS) for (const z of ROAD_CENTERS) intersections.push({ x, z });
  const missionSpots = [
    { id: 'm1', x: roadCoord(9), z: roadCoord(8), type: 'courier' },
    { id: 'm2', x: roadCoord(3), z: roadCoord(4), type: 'race' },
    { id: 'm3', x: roadCoord(11), z: roadCoord(2), type: 'speed' },
    { id: 'm4', x: roadCoord(12), z: roadCoord(12), type: 'courier' },
    { id: 'm5', x: roadCoord(5), z: roadCoord(9), type: 'race' },
    { id: 'm6', x: roadCoord(1), z: roadCoord(8), type: 'speed' },
  ];
  const deliveryPoints = [
    { x: roadCoord(2), z: roadCoord(2) }, { x: roadCoord(12), z: roadCoord(4) },
    { x: roadCoord(4), z: roadCoord(12) }, { x: roadCoord(11), z: roadCoord(8) },
    { x: roadCoord(6), z: roadCoord(1) }, { x: roadCoord(1), z: roadCoord(11) },
    { x: roadCoord(13), z: roadCoord(7) }, { x: roadCoord(8), z: roadCoord(13) },
    { x: roadCoord(3), z: roadCoord(7) }, { x: roadCoord(10), z: roadCoord(11) },
  ];

  // ── Himmel, Wolken, Sonne, Umgebung ──
  const atmo = createAtmosphere(scene, rng);
  const mats = { lampMat, poolMat, oldMat, modernMat, shopMat, signMat };

  function setAtmosphere(mode, refs) {
    atmo.set(mode, refs, mats, api);
  }

  function update(dt, time) {
    updateTraffic(dt);
    atmo.update(dt);
    for (const p of pickups) {
      if (p.collected) continue;
      p.mesh.position.y = 1.05 + Math.sin(time * 2.0 + p.phase) * 0.16;
      p.mesh.rotation.y = time * 1.5 + p.phase;
    }
  }

  const api = {
    colliders, getColliders, getBoxColliders, cars, pickups, ramps: rampDefs,
    missionSpots, deliveryPoints, intersections, landmarks, blocks,
    roadCenters: ROAD_CENTERS, update, setAtmosphere, districtOf,
    sunOffset: new THREE.Vector3(0, 140, 0), sunDir: new THREE.Vector3(0, 1, 0), baseBloom: 0.1, mode: 'abend',
  };
  return api;
}
