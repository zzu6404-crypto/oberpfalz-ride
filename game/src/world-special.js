// Oberpfalz Ride – Wahrzeichen: Regensburger Dom und Minecraft-Oberpfalz-Viertel.
import * as THREE from 'three';
import { clockTexture, minecraftSignTexture, grassPixelTexture } from './world-tex.js';

// ctx: { scene, oldGeos, roofGeos, treeSpots, landmarks, addCollider, addBox, addRoofGable, colored }
export function buildDom(ctx, bi, bj, cx, cz) {
  const { scene, oldGeos, roofGeos, treeSpots, landmarks, addCollider, addRoofGable, colored } = ctx;
  const stone = 0xe3dac8, nz = cz - 8;
  // Langhaus
  {
    const g = new THREE.BoxGeometry(20, 22, 44);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 3);
    g.translate(cx, 11, nz);
    colored(g, stone);
    oldGeos.push(g);
    addRoofGable(cx, 22, nz, 21, 45, 9.5, 0x5c6e66);
    addCollider(bi, bj, cx - 10, cx + 10, nz - 22, nz + 22);
  }
  // Zwei Türme mit Spitzen
  for (const sx of [-1, 1]) {
    const tx = cx + sx * 12.5, tz = cz + 21;
    const g = new THREE.BoxGeometry(10.5, 46, 10.5);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 6);
    g.translate(tx, 23, tz);
    colored(g, stone);
    oldGeos.push(g);
    const spire = new THREE.ConeGeometry(8.2, 18, 4);
    spire.rotateY(Math.PI / 4);
    spire.translate(tx, 55, tz);
    colored(spire, 0x5c7e70);
    roofGeos.push(spire);
    addCollider(bi, bj, tx - 5.25, tx + 5.25, tz - 5.25, tz + 5.25);
  }
  // Turmuhren
  const clockMat = new THREE.MeshStandardMaterial({ map: clockTexture(), transparent: true, roughness: 0.7, metalness: 0.1 });
  for (const sx of [-1, 1]) {
    const clock = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), clockMat);
    clock.position.set(cx + sx * 12.5, 40, cz + 26.32);
    scene.add(clock);
  }
  landmarks.dom = { x: cx, z: cz + 10, h: 64 };
  for (let k = 0; k < 4; k++) treeSpots.push({ x: cx - 27 + k * 18, z: cz + 31, s: 0.9 + (k % 2) * 0.2 });
}

// ctx: { scene, propGeos, boxColliders, addBox }
export function buildMinecraftQuarter(ctx, bi, bj, cx, cz) {
  const { scene, propGeos, boxColliders, addBox } = ctx;
  const mcGeos = [];
  const B = 3;
  const vox = (ix, iy, iz, sx, sy, sz, hex) => {
    addBox(mcGeos, sx * B, sy * B, sz * B, cx + ix * B, 0.06 + (iy + sy / 2) * B, cz + iz * B, hex);
  };
  const P = { cobble: 0x8a8a8c, plank: 0xb08a56, beam: 0x5f4526, roof: 0xa63c2e, roof2: 0x8c3226, door: 0x4d3520, glass: 0x9fcbe0, trunk: 0x6b4a2a, leaf: 0x4c8b34, leaf2: 0x3f7a2c, water: 0x3f76c8, path: 0x9a9486, gold: 0xe0b23a };

  for (let ix = -11; ix <= 11; ix++) vox(ix, 0, 0, 1, 0.12, 1, P.path);
  for (let iz = -11; iz <= 11; iz++) vox(0, 0, iz, 1, 0.12, 1, P.path);

  const houses = [
    [-9, -8, 4, 4, 3], [4, -9, 4, 3, 3], [-10, 4, 4, 4, 3], [5, 4, 4, 4, 4],
    [-6, 8, 3, 3, 2], [9, -4, 3, 4, 3], [-9, -3, 3, 3, 2], [3, 9, 4, 3, 3],
  ];
  for (const [ox, oz, w, d, h] of houses) {
    vox(ox + w / 2 - 0.5, 0, oz + d / 2 - 0.5, w + 0.4, 1, d + 0.4, P.cobble);
    for (let y = 1; y < h; y++) vox(ox + w / 2 - 0.5, y, oz + d / 2 - 0.5, w, 1, d, P.plank);
    for (const ex of [ox, ox + w - 1]) for (const ez of [oz, oz + d - 1]) vox(ex, 1, ez, 1, h - 1, 1, P.beam);
    vox(ox + w / 2 - 0.5, 2, oz - 0.04, 1, 1, 0.1, P.glass);
    vox(ox + w / 2 - 0.5, 2, oz + d - 0.06, 1, 1, 0.1, P.glass);
    vox(ox + w / 2 - 0.5, 1, oz + d - 0.1, 1, 1.6, 0.2, P.door);
    let lv = 0;
    for (let rw = w + 1, rd = d + 1; rw > 0 && rd > 0; rw -= 2, rd -= 2, lv++) {
      vox(ox + w / 2 - 0.5, h + lv, oz + d / 2 - 0.5, rw, 1, rd, lv === 0 ? P.roof : P.roof2);
    }
    boxColliders.push({ minX: cx + ox * B - 0.6, maxX: cx + (ox + w) * B, minZ: cz + oz * B - 0.6, maxZ: cz + (oz + d) * B });
  }

  // Kleine Kirche mit Turm
  {
    const ox = 3, oz = -10;
    vox(ox + 1.5, 0, oz + 2.5, 4.6, 1, 6.4, P.cobble);
    vox(ox + 1.5, 1, oz + 2.5, 4, 4, 6, P.cobble);
    vox(ox + 1.5, 5, oz + 2.5, 5, 1, 7, P.roof);
    vox(ox + 1.5, 6, oz + 2.5, 3, 1, 5, P.roof2);
    vox(ox + 1.5, 7, oz + 2.5, 1, 1, 3, P.roof2);
    vox(ox + 1.5, 0, oz, 3, 10, 3, P.cobble);
    vox(ox + 1.5, 10, oz, 3, 1, 3, P.roof);
    vox(ox + 1.5, 11, oz, 1, 2, 1, P.gold);
    boxColliders.push({ minX: cx + ox * B, maxX: cx + (ox + 4) * B, minZ: cz + oz * B, maxZ: cz + (oz + 6) * B });
  }

  // Block-Bäume
  for (const [tx, tz] of [[-12, 9], [10, 9], [11, -10], [-12, -10], [-4, -11], [11, 1], [-11, 1], [1, 11], [8, -12], [-5, 11]]) {
    vox(tx, 0, tz, 1, 4, 1, P.trunk);
    vox(tx, 4, tz, 3, 2, 3, P.leaf);
    vox(tx, 6, tz, 1, 1, 1, P.leaf2);
    vox(tx - 1, 8, tz, 2, 1, 2, P.leaf);
    boxColliders.push({ minX: cx + tx * B - 0.2, maxX: cx + (tx + 1) * B + 0.2, minZ: cz + tz * B - 0.2, maxZ: cz + (tz + 1) * B + 0.2 });
  }

  // Teich
  vox(-3, 0.2, 4, 4, 0.2, 3, P.water);

  const mcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.25 });
  const mc = new THREE.Mesh(mergeMc(mcGeos), mcMat);
  mc.castShadow = true; mc.receiveShadow = true;
  scene.add(mc);
  for (const g of mcGeos) g.dispose();

  const mcPad = new THREE.Mesh(new THREE.PlaneGeometry(72, 72), new THREE.MeshStandardMaterial({ map: grassPixelTexture(), roughness: 1 }));
  mcPad.rotation.x = -Math.PI / 2;
  mcPad.position.set(cx, 0.07, cz);
  mcPad.receiveShadow = true;
  scene.add(mcPad);

  // Schild links am Blockrand, damit das Dorf frei sichtbar bleibt
  const sgx = cx - 21;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 6),
    new THREE.MeshBasicMaterial({ map: minecraftSignTexture(), side: THREE.DoubleSide })
  );
  sign.position.set(sgx, 6.4, cz + 34.5);
  scene.add(sign);
  addBox(propGeos, 0.5, 4, 0.5, sgx - 9, 2, cz + 34.7, 0x5f4526);
  addBox(propGeos, 0.5, 4, 0.5, sgx + 9, 2, cz + 34.7, 0x5f4526);
  boxColliders.push({ minX: sgx - 9.6, maxX: sgx - 8.4, minZ: cz + 34.2, maxZ: cz + 35.2 });
  boxColliders.push({ minX: sgx + 8.4, maxX: sgx + 9.6, minZ: cz + 34.2, maxZ: cz + 35.2 });
  void bi; void bj;
}

// Die mcGeos sind alle Boxen mit denselben Attributen; hier direkt verschmelzen.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function mergeMc(list) {
  return mergeGeometries(list, false);
}
