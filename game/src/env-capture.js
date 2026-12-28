// Oberpfalz Ride – Dynamische Umgebungskarte (GTA-V-Prinzip: „Environment Cubemap“).
// GTA V rendert vor jedem Frame eine kleine Cubemap (128 px je Seite) der Szenerie – ohne Autos und
// Figuren. Lack, Chrom und Glas spiegeln so die echte Umgebung (Häuser, Himmel, Laternen).
// Hier: 96-px-Cubemap an der Spielerposition, alle ~60 Frames bzw. nach ~6 m Fahrt neu aufgenommen,
// danach PMREM-Umwandlung für PBR-Materialien. Der Aufwand bleibt klein, weil nur bei Bewegung neu gerendert wird.
import * as THREE from 'three';

export function createEnvCapture(renderer, scene, { size = 96, interval = 60, far = 2700 } = {}) {
  const cubeRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cubeCam = new THREE.CubeCamera(0.4, far, cubeRT);
  cubeCam.name = 'env-capture-cam';
  const pmrem = new THREE.PMREMGenerator(renderer);
  let outRT = null;
  let frames = interval;
  let force = true;
  const last = new THREE.Vector3(1e9, 0, 1e9);
  const stats = { captures: 0, lastMs: 0 };

  function invalidate() { force = true; }

  function update(px, py, pz, hide = []) {
    frames++;
    const dx = px - last.x, dz = pz - last.z;
    const moved = dx * dx + dz * dz > 36; // 6 m
    if (!(force || (moved && frames > 12) || frames >= interval)) return;
    const t0 = performance.now();
    frames = 0; force = false;
    last.set(px, 0, pz);
    // Fahrzeug & Hilfsobjekte ausblenden (GTA lässt Autos und Figuren aus der Cubemap weg)
    const vis = hide.map((o) => (o ? o.visible : false));
    for (const o of hide) if (o) o.visible = false;
    const prevTarget = renderer.getRenderTarget();
    const prevAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    cubeCam.position.set(px, Math.max(1.5, py + 1.6), pz);
    cubeCam.update(renderer, scene);
    renderer.shadowMap.autoUpdate = prevAuto;
    renderer.setRenderTarget(prevTarget);
    hide.forEach((o, i) => { if (o) o.visible = vis[i]; });
    // Cubemap → PMREM (Prefilter für Rauheit) und als Umgebung setzen
    const next = pmrem.fromCubemap(cubeRT.texture);
    scene.environment = next.texture;
    if (outRT && outRT !== next) outRT.dispose();
    outRT = next;
    stats.captures++;
    stats.lastMs = performance.now() - t0;
  }

  function dispose() {
    if (outRT) outRT.dispose();
    cubeRT.dispose();
    pmrem.dispose();
  }

  return { update, invalidate, dispose, stats, cubeRT, cubeCam, get texture() { return outRT ? outRT.texture : null; } };
}
