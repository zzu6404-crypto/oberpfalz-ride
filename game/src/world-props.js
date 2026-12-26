// Oberpfalz Ride – Außenland, Laternen, Lichtkegel, Fahrbahnmarkierungen, Bäume, Rampen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Außenland, Straßenbelag, Donau, Hügel
export function buildBase(scene, grassTex, asphaltTex, rng) {
  const outerGrass = grassTex.clone();
  outerGrass.repeat.set(420, 420); outerGrass.needsUpdate = true;
  const outer = new THREE.Mesh(
    new THREE.PlaneGeometry(5200, 5200),
    new THREE.MeshStandardMaterial({ map: outerGrass, color: 0xa8b48c, roughness: 1, metalness: 0 })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.08;
  outer.receiveShadow = true;
  scene.add(outer);

  asphaltTex.repeat.set(160, 160);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0xffffff, roughness: 0.93, metalness: 0.02, envMapIntensity: 0.35 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 900),
    new THREE.MeshStandardMaterial({ color: 0x3d6079, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.25 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.3, 640 + 450);
  scene.add(water);
  const quay = new THREE.Mesh(
    new THREE.BoxGeometry(2400, 1.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x8d8b86, roughness: 0.9 })
  );
  quay.position.set(0, 0.18, 639);
  quay.receiveShadow = true;
  scene.add(quay);

  const hillGeo = new THREE.SphereGeometry(1, 16, 10);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const N = 26;
  const hills = new THREE.InstancedMesh(hillGeo, hillMat, N);
  const d = new THREE.Object3D();
  const cols = [0x4f6a44, 0x5b764c, 0x48603e, 0x647e55];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + rng() * 0.18;
    const r = 880 + rng() * 420;
    d.position.set(Math.cos(a) * r, -10, Math.sin(a) * r);
    d.scale.set(220 + rng() * 200, 50 + rng() * 80, 200 + rng() * 180);
    d.rotation.set(0, rng() * 3, 0);
    d.updateMatrix();
    hills.setMatrixAt(i, d.matrix);
    hills.setColorAt(i, new THREE.Color(cols[i % cols.length]));
  }
  hills.instanceMatrix.needsUpdate = true;
  if (hills.instanceColor) hills.instanceColor.needsUpdate = true;
  hills.frustumCulled = false;
  scene.add(hills);
}

// Laternen: Mast + Ausleger in propGeos, Leuchtkopf in lampGeos
export function addLamps(GRID, roadCoord, addBox, propGeos, lampGeos, lampSpots) {
  for (let i = 0; i < GRID.N; i++) {
    for (let j = 0; j < GRID.N; j++) {
      if ((i + j) % 2 !== 0) continue;
      if (i === 0 || j === 0 || i === GRID.N - 1 || j === GRID.N - 1) continue;
      const x = roadCoord(i), z = roadCoord(j);
      for (const [sx, sz] of [[1, 1], [-1, -1]]) {
        const px = x + sx * 10.4, pz = z + sz * 10.4;
        addBox(propGeos, 0.24, 8.6, 0.24, px, 4.3, pz, 0x34383d);
        addBox(propGeos, Math.abs(sx) * 2.2 + 0.2, 0.16, Math.abs(sz) * 2.2 + 0.2, px - sx * 1.2, 8.55, pz - sz * 1.2, 0x34383d);
        addBox(lampGeos, 1.0, 0.16, 0.42, px - sx * 2.1, 8.4, pz - sz * 2.1, 0xffffff);
        lampSpots.push({ x: px - sx * 2.1, z: pz - sz * 2.1 });
      }
    }
  }
}

// Lichtkegel der Laternen auf der Fahrbahn (nachts sichtbar)
export function buildPools(scene, lampSpots, RADIAL) {
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshBasicMaterial({ map: RADIAL, color: 0xffd49a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, lampSpots.length);
  const d = new THREE.Object3D();
  lampSpots.forEach((p, i) => {
    d.position.set(p.x, 0.07, p.z);
    d.rotation.set(0, 0, 0);
    d.scale.set(19, 1, 19);
    d.updateMatrix();
    pools.setMatrixAt(i, d.matrix);
  });
  pools.instanceMatrix.needsUpdate = true;
  pools.frustumCulled = false;
  scene.add(pools);
  return poolMat;
}

// Mittellinien, Randlinien, Zebrastreifen
export function buildMarkings(scene, GRID, ROAD_CENTERS, roadCoord) {
  const markGeos = [];
  const mark = (w, d, x, z) => {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate(x, 0.045, z);
    markGeos.push(g);
  };
  for (const rc of ROAD_CENTERS) {
    for (let t = -622; t <= 622; t += 9) {
      if (Math.abs(t - Math.round(t / GRID.PITCH) * GRID.PITCH) < 14) continue;
      mark(0.2, 3.2, rc, t);
      mark(3.2, 0.2, t, rc);
    }
    for (let s = 0; s < GRID.N - 1; s++) {
      const a = roadCoord(s) + 14, b = roadCoord(s + 1) - 14;
      const len = b - a, mid = (a + b) / 2;
      for (const off of [-7.6, 7.6]) {
        mark(0.14, len, rc + off, mid);
        mark(len, 0.14, mid, rc + off);
      }
    }
  }
  for (const rx of ROAD_CENTERS) {
    for (const rz of ROAD_CENTERS) {
      for (const s of [-1, 1]) {
        const zc = rz + s * 13.2;
        for (let k = 0; k < 15; k++) {
          const x = rx - 7.7 + k * 1.1;
          mark(0.55, 3.0, x, zc);
        }
        const xc = rx + s * 13.2;
        for (let k = 0; k < 15; k++) {
          const z = rz - 7.7 + k * 1.1;
          mark(3.0, 0.55, xc, z);
        }
      }
    }
  }
  const markMat = new THREE.MeshStandardMaterial({ color: 0xdedcd4, roughness: 0.85, metalness: 0, envMapIntensity: 0.2 });
  const marks = new THREE.Mesh(mergeGeometries(markGeos, false), markMat);
  marks.receiveShadow = true;
  scene.add(marks);
  for (const g of markGeos) g.dispose();
}

// Bäume: Stamm + 5 Laubkugeln pro Baum
export function buildTrees(scene, treeSpots, rng, TREE_GREENS) {
  if (!treeSpots.length) return;
  const trunkGeo = new THREE.CylinderGeometry(0.13, 0.24, 3.6, 8);
  trunkGeo.translate(0, 1.8, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 0.95 });
  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0.2 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeSpots.length * 5);
  trunks.castShadow = true; leaves.castShadow = true;
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  treeSpots.forEach((t, i) => {
    d.position.set(t.x, 0.02, t.z); d.rotation.set(0, 0, 0); d.scale.set(t.s, t.s, t.s); d.updateMatrix();
    trunks.setMatrixAt(i, d.matrix);
    const base = TREE_GREENS[Math.floor(rng() * TREE_GREENS.length)];
    const blobs = [[0, 4.6, 0, 1.7, 1.25, 1.7], [1.0, 3.7, 0.4, 1.1, 0.85, 1.1], [-0.9, 3.9, -0.5, 1.05, 0.8, 1.05], [0.2, 3.1, -0.9, 1.0, 0.8, 1.0], [-0.3, 5.3, 0.2, 0.95, 0.8, 0.95]];
    for (let b = 0; b < 5; b++) {
      const [ox, oy, oz, sx, sy, sz] = blobs[b];
      d.position.set(t.x + ox * t.s, oy * t.s, t.z + oz * t.s);
      d.rotation.set(0, t.x + b, 0);
      d.scale.set(sx * t.s, sy * t.s, sz * t.s);
      d.updateMatrix();
      leaves.setMatrixAt(i * 5 + b, d.matrix);
      c.setHex(base).offsetHSL(-0.01 + rng() * 0.02, -0.04 + rng() * 0.06, (b - 2) * 0.015);
      leaves.setColorAt(i * 5 + b, c);
    }
  });
  trunks.frustumCulled = false; leaves.frustumCulled = false;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  scene.add(trunks, leaves);
}

// Sprungrampen an sechs Kreuzungen
export function buildRamps(scene, hazard, rampDefs, roadCoord) {
  const rampSpecs = [
    { bx: roadCoord(10), bz: 20, yaw: Math.PI },
    { bx: roadCoord(4), bz: 0, yaw: 0 },
    { bx: 0, bz: roadCoord(11), yaw: Math.PI / 2 },
    { bx: roadCoord(11), bz: roadCoord(3), yaw: Math.PI / 2 },
    { bx: roadCoord(3), bz: -120, yaw: Math.PI },
    { bx: roadCoord(2), bz: roadCoord(12), yaw: 0 },
  ];
  const rampMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.6, metalness: 0.3 });
  const rampEdge = new THREE.MeshStandardMaterial({ color: 0xe0b23a, roughness: 0.5, metalness: 0.4 });
  const RAMP_L = 13, RAMP_W = 6.2, RAMP_H = 3.3;
  for (const s of rampSpecs) {
    const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);
    const x = s.bx + rx * 6.4, z = s.bz + rz * 6.4;
    rampDefs.push({ x, z, yaw: s.yaw, L: RAMP_L, W: RAMP_W, H: RAMP_H });
    const grp = new THREE.Group();
    grp.position.set(x, 0.03, z);
    grp.rotation.y = s.yaw;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(RAMP_W, 0.32, RAMP_L + 0.4), rampMat);
    slab.rotation.x = -Math.atan2(RAMP_H, RAMP_L);
    slab.position.set(0, RAMP_H / 2, RAMP_L / 2);
    slab.castShadow = true; slab.receiveShadow = true;
    grp.add(slab);
    const supMat = new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.6, metalness: 0.5 });
    const sup = new THREE.Mesh(new THREE.BoxGeometry(RAMP_W, RAMP_H - 0.3, 0.6), supMat);
    sup.position.set(0, (RAMP_H - 0.3) / 2, RAMP_L - 0.35);
    sup.castShadow = true;
    grp.add(sup);
    for (const sx of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, RAMP_L + 0.2), rampEdge);
      edge.rotation.x = -Math.atan2(RAMP_H, RAMP_L);
      edge.position.set(sx * (RAMP_W / 2 - 0.06), RAMP_H / 2 + 0.16, RAMP_L / 2);
      grp.add(edge);
    }
    scene.add(grp);
  }
}
