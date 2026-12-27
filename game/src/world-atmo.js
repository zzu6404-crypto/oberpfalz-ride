// Oberpfalz Ride – Himmel, Sonne/Mond, Wolken, Umgebungskarte und die drei Lichtstimmungen.
// Fortnite-Richtung: kräftige, klare Farben, plastisches Licht, weiche Wolken, Sternenhimmel.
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

// mats: { lampMat, poolMat, lampGlowMat, wallMats, photoMats, nightMats, shopMat, signMat }
export function createAtmosphere(scene, rng) {
  const RADIAL = radialTexture();
  // ── Prozeduraler Himmel ─────────────────────────────────────────────
  // Dreistufiger Verlauf (Horizont → Mitte → Zenit), Dunstsaum, Sonnenscheibe + Glühen,
  // zweischichtige Wolken (Cumulus mit Licht/Schatten-Kanten + hohe Schleier), Sterne.
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1459d2) },
      midColor: { value: new THREE.Color(0x4f93e8) },
      horizonColor: { value: new THREE.Color(0xa9dcff) },
      hazeColor: { value: new THREE.Color(0xd6eeff) },
      groundColor: { value: new THREE.Color(0x63788c) },
      sunDir: { value: new THREE.Vector3(-0.62, 0.3, -0.72).normalize() },
      sunColor: { value: new THREE.Color(0xffb466) },
      cloudCol: { value: new THREE.Color(0xffffff) },
      cloudShade: { value: new THREE.Color(0x9db4d2) },
      cloudAmt: { value: 0.9 },
      starAmt: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 hazeColor;
      uniform vec3 groundColor; uniform vec3 sunDir; uniform vec3 sunColor; uniform vec3 cloudCol;
      uniform vec3 cloudShade; uniform float cloudAmt; uniform float starAmt; uniform float uTime;
      varying vec3 vDir;
      float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
        return v;
      }
      float fbm3(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 3; i++) { v += a * vnoise(p); p = p * 2.07 + vec2(7.7, 3.1); a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        // Verlauf: Horizont → Mitte → Zenit
        vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.26, h));
        sky = mix(sky, topColor, smoothstep(0.16, 0.82, h));
        // Dunstsaum direkt über dem Horizont
        sky = mix(sky, hazeColor, pow(1.0 - h, 9.0) * 0.55);
        vec3 col = mix(sky, groundColor, clamp(-d.y * 6.0, 0.0, 1.0));
        vec3 sd3 = normalize(sunDir);
        float sd = max(dot(d, sd3), 0.0);
        // Warmes Glühen am Horizont Richtung Sonne
        float hz = pow(1.0 - h, 3.0);
        col += sunColor * hz * 0.26 * pow(sd * 0.5 + 0.5, 2.2);
        // Sonnenscheibe + mehrstufiger Hof
        float disc = smoothstep(0.99955, 0.99985, sd);
        col += sunColor * (disc * 9.0 + pow(sd, 1400.0) * 4.0 + pow(sd, 48.0) * 0.34 + pow(sd, 8.0) * 0.11 + pow(sd, 2.5) * 0.04);
        // ── Wolken ──
        if (d.y > 0.008 && cloudAmt > 0.01) {
          vec2 wind = vec2(uTime * 0.011, uTime * 0.0045);
          // hohe Schleierwolken (gestreckt)
          vec2 cuv = d.xz / (d.y + 0.3) * vec2(0.42, 1.25) + wind * 1.7;
          float cirrus = smoothstep(0.52, 0.86, fbm3(cuv * 1.1 + 3.7));
          cirrus *= smoothstep(0.01, 0.2, d.y) * smoothstep(0.06, 0.5, d.y) * cloudAmt * 0.32;
          col = mix(col, mix(cloudCol, horizonColor, 0.35), cirrus);
          // Cumulus: Projektion auf das Himmelsgewölbe
          vec2 uv = d.xz / (d.y + 0.2) * 0.5 + wind;
          float n = fbm(uv * 1.45);
          float det = fbm3(uv * 4.3 - wind * 2.3);
          float shape = n * 0.76 + det * 0.24;
          float thr = mix(0.7, 0.42, clamp(cloudAmt, 0.0, 1.0));
          float c = smoothstep(thr, thr + 0.16, shape);
          // Licht von der Sonnenseite: Versatz in Sonnenrichtung abtasten
          vec2 sOff = normalize(sd3.xz + vec2(1e-4)) * 0.09;
          float nLit = fbm((uv + sOff) * 1.45);
          float lit = clamp((n - nLit) * 4.5 + 0.52, 0.0, 1.0);
          lit = max(lit, smoothstep(0.5, 0.95, pow(sd, 5.0) + det * 0.25));
          vec3 cbase = mix(cloudShade, cloudCol, lit);
          // Silberrand in Sonnennähe + Sonnenuntergangs-Rosa an den Wolkenunterseiten
          cbase += sunColor * pow(sd, 6.0) * 0.42 * (1.0 - c * 0.4);
          cbase = mix(cbase, cbase * 0.82, (1.0 - smoothstep(0.0, 0.25, d.y)) * 0.5);
          float fadeH = smoothstep(0.008, 0.15, d.y);
          float fadeTop = 1.0 - smoothstep(0.72, 1.0, d.y) * 0.35;
          float a = clamp(c * fadeH * fadeTop * (0.35 + 0.65 * cloudAmt), 0.0, 0.96);
          col = mix(col, cbase, a);
        }
        // ── Sterne (zwei Größen, funkeln) ──
        if (starAmt > 0.01 && d.y > 0.015) {
          vec2 sp = d.xz / (d.y + 0.4) * 150.0;
          vec2 ip = floor(sp);
          float s1 = hash21(ip);
          float tw = 0.65 + 0.35 * sin(uTime * 2.6 + s1 * 70.0);
          float big = smoothstep(0.9962, 1.0, s1) * tw;
          vec2 sp2 = sp * 2.7 + 11.3;
          float s2 = hash21(floor(sp2));
          float small = smoothstep(0.9975, 1.0, s2) * 0.55;
          float starMask = smoothstep(0.015, 0.22, d.y) * starAmt;
          vec3 starCol = mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.92, 0.8), hash21(ip + 3.1));
          col += starCol * (big * 2.2 + small * 1.1) * starMask;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1750, 40, 22), skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -10;
  scene.add(skyMesh);

  // Sonne / Mond: heller Kern + großer weicher Hof
  const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: RADIAL, color: 0xffd9a0, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
  sunCore.scale.setScalar(150);
  scene.add(sunCore);
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: RADIAL, color: 0xffb066, transparent: true, opacity: 0.32, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  sunHalo.scale.setScalar(460);
  scene.add(sunHalo);

  // Weiche Wolkenschleier als Sprites (Bodennahe Wolkenbänder, ergänzen den Shader)
  const [clc, clg] = canvas(256, 128);
  {
    const cr = mulberry32(1212);
    for (let i = 0; i < 26; i++) {
      const x = 36 + cr() * 184, y = 48 + cr() * 36, r = 16 + cr() * 30;
      const grd = clg.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.8)');
      grd.addColorStop(0.55, 'rgba(255,255,255,0.36)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      clg.fillStyle = grd;
      clg.beginPath(); clg.arc(x, y, r, 0, Math.PI * 2); clg.fill();
    }
  }
  const cloudTex = tex(clc, false, true, 1);
  const clouds = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rng() * 0.4;
    const r = 560 + rng() * 420;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
    sp.position.set(Math.cos(a) * r, 215 + rng() * 130, Math.sin(a) * r);
    const s = 240 + rng() * 200;
    sp.scale.set(s, s * 0.4, 1);
    sp.userData.base = sp.position.x;
    scene.add(sp);
    clouds.push(sp);
  }

  // Umgebungskarte (Equirect → PMREM) je Lichtstimmung – mit Wolkenbändern für weiche Reflexe
  let pmrem = null;
  let envRT = null;
  let envTex = null;
  let refsRenderer = null;
  function buildEnv(cfg) {
    if (!pmrem) pmrem = new THREE.PMREMGenerator(refsRenderer);
    const [c, g] = canvas(512, 256);
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, cfg.envTop); grd.addColorStop(0.34, cfg.envMid || cfg.envTop); grd.addColorStop(0.47, cfg.envHorizon); grd.addColorStop(0.53, cfg.envHorizon); grd.addColorStop(1, cfg.envGround);
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    // weiche Wolkenbänder in der Umgebungskarte (helle Reflexe auf Lack und Glas)
    const cr = mulberry32(77);
    for (let i = 0; i < 16; i++) {
      const cx = cr() * 512, cy = 40 + cr() * 60, rw = 30 + cr() * 60, rh = 8 + cr() * 14;
      const bl = g.createRadialGradient(cx, cy, 0, cx, cy, rw);
      bl.addColorStop(0, cfg.envCloud || 'rgba(255,255,255,0.35)');
      bl.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); g.translate(cx, cy); g.scale(1, rh / rw); g.translate(-cx, -cy);
      g.fillStyle = bl; g.fillRect(cx - rw, cy - rw, rw * 2, rw * 2); g.restore();
    }
    const sy = 128 - cfg.sunDir.y * 110;
    const sx = ((Math.atan2(cfg.sunDir.x, cfg.sunDir.z) / (Math.PI * 2) + 0.5) % 1) * 512;
    for (const ox of [-512, 0, 512]) {
      const blob = g.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, 74);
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

  // Farbwelt: kräftig, lebendig, klare Kontraste (stilisierter Fortnite-Look)
  const ATMO = {
    abend: {
      top: 0x1d4ab5, mid: 0x7d7fd0, horizon: 0xffa257, haze: 0xffcc92, ground: 0x4a4038,
      sunColor: 0xffb066, sunDir: new THREE.Vector3(-0.62, 0.28, -0.72).normalize(),
      sunIntensity: 3.7, hemiSky: 0xffd7bd, hemiGround: 0x7a6a60, hemiIntensity: 1.05, ambient: 0.1, exposure: 1.04, envInt: 0.75,
      fog: 0xe9b48c, fogDensity: 0.00088, bloom: 0.15, bloomThr: 0.78, bloomRad: 0.66, lamp: 1.3, lampPool: 0.14, glow: 0.55, win: 0.7,
      cloud: 0xffe0c2, cloudShade: 0x7f5a86, cloudAmt: 0.92, starAmt: 0.06, sprite: 0xffd49a, halo: 0xff9f5e, sunScale: 66, sunOp: 0.8, haloOp: 0.34,
      fill: 0x8fa8ff, fillInt: 0.72, shadow: 105, shadowRadius: 2.6,
      envTop: '#22489f', envMid: '#6d76c4', envHorizon: '#ffb072', envGround: '#5a4a3e', envCloud: 'rgba(255,220,190,0.5)', envSun: 'rgba(255,205,140,0.95)',
      sign: 0.95, photo: 0xf7ead9, nightGlow: 0.5,
      grade: { sat: 1.2, con: 1.1, vig: 0.34, grain: 0.016, sharp: 0.22, warm: 0.22, lift: -0.004, gamma: 0.98 },
    },
    tag: {
      top: 0x1459d2, mid: 0x4f93e8, horizon: 0xa9dcff, haze: 0xd8efff, ground: 0x63788c,
      sunColor: 0xfff4e0, sunDir: new THREE.Vector3(0.35, 0.82, 0.45).normalize(),
      sunIntensity: 3.9, hemiSky: 0xc4e0ff, hemiGround: 0x9a9486, hemiIntensity: 1.05, ambient: 0.08, exposure: 0.95, envInt: 0.85,
      fog: 0xc0dcf4, fogDensity: 0.00055, bloom: 0.045, bloomThr: 0.86, bloomRad: 0.6, lamp: 0.0, lampPool: 0, glow: 0, win: 0.04,
      cloud: 0xffffff, cloudShade: 0x9db4d2, cloudAmt: 0.9, starAmt: 0, sprite: 0xfff8e8, halo: 0xbfe0ff, sunScale: 52, sunOp: 0.85, haloOp: 0.26,
      fill: 0xa9c9ff, fillInt: 0.78, shadow: 115, shadowRadius: 2.2,
      envTop: '#1a60cc', envMid: '#5298e6', envHorizon: '#b4dcfa', envGround: '#7a7a6c', envCloud: 'rgba(255,255,255,0.55)', envSun: 'rgba(255,250,235,1)',
      sign: 0.92, photo: 0xffffff, nightGlow: 0,
      grade: { sat: 1.2, con: 1.09, vig: 0.3, grain: 0.012, sharp: 0.25, warm: 0.04, lift: 0.0, gamma: 1.0 },
    },
    nacht: {
      top: 0x03060f, mid: 0x0b1630, horizon: 0x1a2b58, haze: 0x2a4272, ground: 0x070a12,
      sunColor: 0xb8ccff, sunDir: new THREE.Vector3(-0.4, 0.5, 0.55).normalize(),
      sunIntensity: 0.75, hemiSky: 0x3e5a9e, hemiGround: 0x141a2c, hemiIntensity: 0.66, ambient: 0.05, exposure: 1.08, envInt: 0.45,
      fog: 0x0f1b38, fogDensity: 0.0012, bloom: 0.34, bloomThr: 0.72, bloomRad: 0.72, lamp: 3.2, lampPool: 0.42, glow: 1.0, win: 1.45,
      cloud: 0x9fb2e2, cloudShade: 0x141c36, cloudAmt: 0.62, starAmt: 1, sprite: 0xe8f0ff, halo: 0x6f8fdc, sunScale: 40, sunOp: 0.9, haloOp: 0.3,
      fill: 0x5878c8, fillInt: 0.38, shadow: 90, shadowRadius: 2.8,
      envTop: '#050b1a', envMid: '#0c1832', envHorizon: '#1e2e58', envGround: '#0c0e16', envCloud: 'rgba(120,140,200,0.3)', envSun: 'rgba(190,210,255,0.8)',
      sign: 1.0, photo: 0x5c6a94, nightGlow: 0.95,
      grade: { sat: 1.14, con: 1.1, vig: 0.4, grain: 0.018, sharp: 0.26, warm: 0.1, lift: 0.004, gamma: 1.0 },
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
    const sh = cfg.shadow;
    refs.sun.shadow.camera.left = -sh; refs.sun.shadow.camera.right = sh;
    refs.sun.shadow.camera.top = sh; refs.sun.shadow.camera.bottom = -sh;
    refs.sun.shadow.camera.far = 450;
    refs.sun.shadow.camera.updateProjectionMatrix();
    if (refs.sun.shadow) refs.sun.shadow.radius = cfg.shadowRadius;
    refs.hemi.color.set(cfg.hemiSky); refs.hemi.groundColor.set(cfg.hemiGround); refs.hemi.intensity = cfg.hemiIntensity;
    if (refs.ambient) refs.ambient.intensity = cfg.ambient;
    if (refs.fill) { refs.fill.color.set(cfg.fill); refs.fill.intensity = cfg.fillInt; }
    if (refs.bloom) { refs.bloom.strength = cfg.bloom; refs.bloom.threshold = cfg.bloomThr; refs.bloom.radius = cfg.bloomRad; }
    if (refs.gtao) refs.gtao.blendIntensity = mode === 'nacht' ? 0.7 : mode === 'tag' ? 0.82 : 0.8;
    if (refs.headLight) refs.headLight.intensity = mode === 'nacht' ? 78 : mode === 'abend' ? 16 : 0;
    // Himmel
    skyMat.uniforms.topColor.value.set(cfg.top);
    skyMat.uniforms.midColor.value.set(cfg.mid);
    skyMat.uniforms.horizonColor.value.set(cfg.horizon);
    skyMat.uniforms.hazeColor.value.set(cfg.haze);
    skyMat.uniforms.groundColor.value.set(cfg.ground);
    skyMat.uniforms.sunDir.value.copy(cfg.sunDir);
    skyMat.uniforms.sunColor.value.set(cfg.sunColor);
    skyMat.uniforms.cloudCol.value.set(cfg.cloud);
    skyMat.uniforms.cloudShade.value.set(cfg.cloudShade);
    skyMat.uniforms.cloudAmt.value = cfg.cloudAmt;
    skyMat.uniforms.starAmt.value = cfg.starAmt;
    sunCore.material.color.set(cfg.sprite);
    sunCore.scale.setScalar(cfg.sunScale);
    sunCore.position.copy(cfg.sunDir).multiplyScalar(1480);
    sunCore.material.opacity = cfg.sunOp;
    sunHalo.material.color.set(cfg.halo);
    sunHalo.scale.setScalar(cfg.sunScale * 6.5);
    sunHalo.position.copy(cfg.sunDir).multiplyScalar(1470);
    sunHalo.material.opacity = cfg.haloOp;
    for (const c of clouds) { c.material.color.set(cfg.cloud); c.material.opacity = cfg.cloudAmt * 0.42; }
    // Laternen & Fenster
    mats.lampMat.emissiveIntensity = cfg.lamp;
    mats.poolMat.opacity = cfg.lampPool;
    if (mats.lampGlowMat) mats.lampGlowMat.opacity = cfg.glow;
    for (const m of mats.wallMats || [mats.oldMat, mats.modernMat]) if (m && m.emissiveMap) m.emissiveIntensity = cfg.win;
    mats.shopMat.emissiveIntensity = 0.1 + cfg.win * 0.7;
    mats.signMat.color.setScalar(cfg.sign);
    // Ferne Haus-Fotos: Tagesfarbe je Lichtstimmung, Fensterlichter nur in der Nacht
    mats.win = cfg.win; mats.photo = cfg.photo; mats.nightGlow = cfg.nightGlow;
    for (const m of mats.photoMats || []) m.color.set(cfg.photo);
    for (const m of mats.nightMats || []) { m.opacity = cfg.nightGlow; m.visible = cfg.nightGlow > 0.01; }
    // Umgebung
    buildEnv(cfg);
    api.sunOffset = cfg.sunDir.clone().multiplyScalar(140);
    api.sunDir = cfg.sunDir;
    api.baseBloom = cfg.bloom;
    api.mode = mode;
    api.grade = cfg.grade;
  }

  function update(dt) {
    skyMat.uniforms.uTime.value += dt;
    for (const c of clouds) {
      c.position.x += dt * 1.6;
      if (c.position.x > 1050) c.position.x = -1050;
    }
  }

  return { set, update };
}
