// Oberpfalz Ride – Himmel, Sonne/Mond, Wolken, Umgebungskarte und die drei Lichtstimmungen.
import * as THREE from 'three';
import { radialTexture } from './models.js';
import { mulberry32 } from './world-util.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, repeat = true, srgb = true, aniso = 4) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

// mats: { lampMat, poolMat, oldMat, modernMat, shopMat, signMat }
export function createAtmosphere(scene, rng) {
  const RADIAL = radialTexture();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3a6aa8) },
      horizonColor: { value: new THREE.Color(0xf2b77a) },
      groundColor: { value: new THREE.Color(0x6a5a4c) },
      sunDir: { value: new THREE.Vector3(-0.62, 0.3, -0.72).normalize() },
      sunColor: { value: new THREE.Color(0xffc27a) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 groundColor;
      uniform vec3 sunDir; uniform vec3 sunColor;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 sky = mix(horizonColor, topColor, pow(h, 0.52));
        vec3 col = mix(sky, groundColor, clamp(-d.y * 5.0, 0.0, 1.0));
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(sd, 700.0) * 4.5 + pow(sd, 24.0) * 0.18 + pow(sd, 4.0) * 0.05);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1700, 32, 18), skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -10;
  scene.add(skyMesh);

  // Sonne / Mond als Sprite
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: RADIAL, color: 0xffd9a0, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
  sunSprite.scale.setScalar(150);
  scene.add(sunSprite);

  // Wolken
  const [clc, clg] = canvas(256, 128);
  {
    const cr = mulberry32(1212);
    for (let i = 0; i < 22; i++) {
      const x = 40 + cr() * 176, y = 46 + cr() * 40, r = 18 + cr() * 30;
      const grd = clg.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.85)');
      grd.addColorStop(0.55, 'rgba(255,255,255,0.4)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      clg.fillStyle = grd;
      clg.beginPath(); clg.arc(x, y, r, 0, Math.PI * 2); clg.fill();
    }
  }
  const cloudTex = tex(clc, false, true, 1);
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.4;
    const r = 520 + rng() * 420;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
    sp.position.set(Math.cos(a) * r, 190 + rng() * 130, Math.sin(a) * r);
    const s = 260 + rng() * 220;
    sp.scale.set(s, s * 0.42, 1);
    sp.userData.base = sp.position.x;
    scene.add(sp);
    clouds.push(sp);
  }

  // Umgebungskarte (Equirect → PMREM) je Lichtstimmung
  let pmrem = null;
  let envRT = null;
  let envTex = null;
  let refsRenderer = null;
  function buildEnv(cfg) {
    if (!pmrem) pmrem = new THREE.PMREMGenerator(refsRenderer);
    const [c, g] = canvas(512, 256);
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, cfg.envTop); grd.addColorStop(0.46, cfg.envHorizon); grd.addColorStop(0.52, cfg.envHorizon); grd.addColorStop(1, cfg.envGround);
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    const sy = 128 - cfg.sunDir.y * 110;
    const sx = ((Math.atan2(cfg.sunDir.x, cfg.sunDir.z) / (Math.PI * 2) + 0.5) % 1) * 512;
    for (const ox of [-512, 0, 512]) {
      const blob = g.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, 70);
      blob.addColorStop(0, cfg.envSun); blob.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = blob; g.fillRect(0, 0, 512, 256);
    }
    if (envTex) envTex.dispose();
    if (envRT) envRT.dispose();
    envTex = tex(c, false, true, 1);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envRT = pmrem.fromEquirectangular(envTex);
    scene.environment = envRT.texture;
  }

  const ATMO = {
    abend: {
      top: 0x2f5f9e, horizon: 0xf0b47c, ground: 0x5c5248, sunColor: 0xffc27a, sunDir: new THREE.Vector3(-0.62, 0.3, -0.72).normalize(),
      sunIntensity: 3.1, hemiSky: 0xffd7b4, hemiGround: 0x6b5a4c, hemiIntensity: 0.75, ambient: 0.08, exposure: 0.92, envInt: 0.5,
      fog: 0xe6bf9c, fogDensity: 0.00105, bloom: 0.1, lamp: 1.0, lampPool: 0.1, win: 0.55, cloud: 0xffd6b4, cloudOp: 0.85, sprite: 0xffd49a, sunScale: 58,
      envTop: '#3a6fb0', envHorizon: '#f4c08a', envGround: '#5a5044', envSun: 'rgba(255,214,150,0.95)', sign: 0.95,
    },
    tag: {
      top: 0x2a6cc4, horizon: 0xbcd6ee, ground: 0x7a8278, sunColor: 0xfff2dc, sunDir: new THREE.Vector3(0.35, 0.82, 0.45).normalize(),
      sunIntensity: 3.4, hemiSky: 0xcfe3ff, hemiGround: 0x8a8578, hemiIntensity: 0.95, ambient: 0.1, exposure: 0.84, envInt: 0.62,
      fog: 0xc6d9ea, fogDensity: 0.0008, bloom: 0.02, lamp: 0.0, lampPool: 0, win: 0.06, cloud: 0xffffff, cloudOp: 0.9, sprite: 0xfff6e0, sunScale: 48,
      envTop: '#2f74cc', envHorizon: '#c4dcf0', envGround: '#7a7a6c', envSun: 'rgba(255,250,235,1)', sign: 0.92,
    },
    nacht: {
      top: 0x0a1428, horizon: 0x22324e, ground: 0x101319, sunColor: 0xbccdf5, sunDir: new THREE.Vector3(-0.4, 0.55, 0.55).normalize(),
      sunIntensity: 0.55, hemiSky: 0x33456e, hemiGround: 0x1a1c24, hemiIntensity: 0.42, ambient: 0.05, exposure: 1.02, envInt: 0.32,
      fog: 0x18233a, fogDensity: 0.0014, bloom: 0.22, lamp: 2.6, lampPool: 0.32, win: 1.15, cloud: 0x323e58, cloudOp: 0.42, sprite: 0xcfdcff, sunScale: 42,
      envTop: '#0c1830', envHorizon: '#243450', envGround: '#12141a', envSun: 'rgba(190,210,255,0.8)', sign: 1.0,
    },
  };

  function set(mode, refs, mats, api) {
    const cfg = ATMO[mode] || ATMO.abend;
    refsRenderer = refs.renderer;
    const sc = refs.scene;
    sc.background = new THREE.Color(cfg.horizon);
    sc.fog = new THREE.FogExp2(cfg.fog, cfg.fogDensity);
    sc.environmentIntensity = cfg.envInt;
    refs.renderer.toneMappingExposure = cfg.exposure;
    // Schatten-Sonne
    refs.sun.color.set(cfg.sunColor);
    refs.sun.intensity = cfg.sunIntensity;
    refs.sun.shadow.camera.left = -95; refs.sun.shadow.camera.right = 95;
    refs.sun.shadow.camera.top = 95; refs.sun.shadow.camera.bottom = -95;
    refs.sun.shadow.camera.far = 420;
    refs.sun.shadow.camera.updateProjectionMatrix();
    refs.hemi.color.set(cfg.hemiSky); refs.hemi.groundColor.set(cfg.hemiGround); refs.hemi.intensity = cfg.hemiIntensity;
    if (refs.ambient) refs.ambient.intensity = cfg.ambient;
    if (refs.bloom) refs.bloom.strength = cfg.bloom;
    if (refs.headLight) refs.headLight.intensity = mode === 'nacht' ? 70 : mode === 'abend' ? 16 : 0;
    // Himmel
    skyMat.uniforms.topColor.value.set(cfg.top);
    skyMat.uniforms.horizonColor.value.set(cfg.horizon);
    skyMat.uniforms.groundColor.value.set(cfg.ground);
    skyMat.uniforms.sunDir.value.copy(cfg.sunDir);
    skyMat.uniforms.sunColor.value.set(cfg.sunColor);
    sunSprite.material.color.set(cfg.sprite);
    sunSprite.scale.setScalar(cfg.sunScale);
    sunSprite.position.copy(cfg.sunDir).multiplyScalar(1400);
    sunSprite.material.opacity = mode === 'nacht' ? 0.4 : 0.72;
    for (const c of clouds) { c.material.color.set(cfg.cloud); c.material.opacity = cfg.cloudOp; }
    // Laternen & Fenster
    mats.lampMat.emissiveIntensity = cfg.lamp;
    mats.poolMat.opacity = cfg.lampPool;
    for (const m of mats.wallMats || [mats.oldMat, mats.modernMat]) if (m && m.emissiveMap) m.emissiveIntensity = cfg.win;
    mats.shopMat.emissiveIntensity = 0.1 + cfg.win * 0.7;
    mats.signMat.color.setScalar(cfg.sign);
    // Umgebung
    buildEnv(cfg);
    api.sunOffset = cfg.sunDir.clone().multiplyScalar(140);
    api.sunDir = cfg.sunDir;
    api.baseBloom = cfg.bloom;
    api.mode = mode;
  }

  function update(dt) {
    for (const c of clouds) {
      c.position.x += dt * 1.6;
      if (c.position.x > 1050) c.position.x = -1050;
    }
  }

  return { set, update };
}
