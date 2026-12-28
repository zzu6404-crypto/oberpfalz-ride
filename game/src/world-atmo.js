// Oberpfalz Ride – Himmel, Sonne/Mond, Wolken, Regen, Umgebungskarte und Lichtstimmungen.
// Die Werte kommen aus timecycle.js (13 Stützstellen über den Tag + Wettervarianten Dunst/Bedeckt).
// Ein Stimmungswechsel (Taste N) blendet weich über ~2,6 s über – wie GTA Wetter und Tageszeit überblendet.
import * as THREE from 'three';
import { radialTexture } from './models.js';
import { mulberry32 } from './world-util.js';
import { sampleAtmo, lerpCfg } from './timecycle.js';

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
const _tc = new THREE.Color();
// Farbe als CSS-String in sRGB (für die Umgebungskarte auf Canvas)
function css(col, a = 1) {
  _tc.copy(col);
  const n = parseInt(_tc.getHexString(), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}

const BLEND_TIME = 2.6;

// mats: { lampMat, poolMat, lampGlowMat, lampConeMat, wallMats, photoMats, nightMats, shopMat, signMat, roadMat }
export function createAtmosphere(scene, rng) {
  const RADIAL = radialTexture();

  // ── Prozeduraler Himmel ─────────────────────────────────────────────
  // Verlauf Horizont → Mitte → Zenit, Dunstsaum, In-Scattering zur Sonne (warme Dunstwand),
  // Sonnenscheibe + Hof in HDR, zweischichtige Wolken (Cumulus mit Licht/Schatten-Kanten + Schleier), Sterne.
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
      glowAmt: { value: 0.3 },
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
      uniform vec3 cloudShade; uniform float cloudAmt; uniform float starAmt; uniform float uTime; uniform float glowAmt;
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
        vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        sky = mix(sky, topColor, smoothstep(0.14, 0.8, h));
        // Dunstsaum direkt über dem Horizont
        sky = mix(sky, hazeColor, pow(1.0 - h, 10.0) * 0.55);
        vec3 col = mix(sky, groundColor, clamp(-d.y * 6.0, 0.0, 1.0));
        vec3 sd3 = normalize(sunDir);
        float sd = max(dot(d, sd3), 0.0);
        float toward = sd * 0.5 + 0.5;
        // In-Scattering: warme Dunstwand am Horizont, am stärksten zur Sonne hin (Aerial Perspective)
        float hz = pow(1.0 - h, 3.2);
        col += sunColor * hz * glowAmt * (0.35 + 0.65 * pow(toward, 3.0)) * pow(toward, 1.3);
        // Sonnenscheibe + mehrstufiger Hof (HDR, damit Bloom und Lens Flare greifen)
        float disc = smoothstep(0.99955, 0.99985, sd);
        col += sunColor * (disc * 14.0 + pow(sd, 1400.0) * 5.5 + pow(sd, 90.0) * 0.55 + pow(sd, 16.0) * 0.17 + pow(sd, 3.0) * 0.055);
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
          // Silberrand in Sonnennähe + warmes Licht an den Wolkenunterseiten
          cbase += sunColor * pow(sd, 6.0) * 0.5 * (1.0 - c * 0.4);
          cbase += cloudCol * 0.12 * lit;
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

  // Weiche Wolkenschleier als Sprites (bodennahe Wolkenbänder, ergänzen den Shader)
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

  // ── Regen (GPU-Linien um die Kamera; nur bei Regen sichtbar) ─────────
  const RAIN_N = 700, RAIN_BOX = 34, RAIN_H = 22;
  const rBase = new Float32Array(RAIN_N * 2 * 3);
  const rEnd = new Float32Array(RAIN_N * 2);
  const rPos = new Float32Array(RAIN_N * 2 * 3);
  {
    const rr = mulberry32(4242);
    for (let i = 0; i < RAIN_N; i++) {
      const bx = rr(), by = rr(), bz = rr();
      for (let k = 0; k < 2; k++) {
        const o = i * 2 + k;
        rBase[o * 3] = bx; rBase[o * 3 + 1] = by; rBase[o * 3 + 2] = bz; rEnd[o] = k;
        rPos[o * 3 + 1] = -999;
      }
    }
  }
  const rainMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xcfe0f4) }, uBox: { value: RAIN_BOX }, uH: { value: RAIN_H },
    },
    vertexShader: `
      attribute vec3 aBase; attribute float aEnd;
      uniform float uTime, uBox, uH; uniform vec3 uCenter;
      varying float vA;
      void main() {
        float speed = 15.0 + 6.0 * fract(aBase.x * 7.31 + aBase.z * 3.7);
        float y = mod(aBase.y * uH - uTime * speed, uH);
        float fall = y / uH;
        vec3 p;
        p.x = (aBase.x - 0.5) * uBox * 1.7 + fall * 1.6;
        p.y = y + 0.1;
        p.z = (aBase.z - 0.5) * uBox * 1.7 + fall * 0.9;
        p += uCenter;
        p.y += (1.0 - aEnd) * (0.45 + 0.2 * fract(aBase.x * 13.0));
        p.x += (1.0 - aEnd) * 0.045;
        vA = 1.0 - smoothstep(uH * 0.75, uH, y) * 0.8;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uOpacity; uniform vec3 uColor; varying float vA;
      void main() { gl_FragColor = vec4(uColor, uOpacity * vA * 0.5); }`,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  });
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  rainGeo.setAttribute('aBase', new THREE.BufferAttribute(rBase, 3));
  rainGeo.setAttribute('aEnd', new THREE.BufferAttribute(rEnd, 1));
  const rainMesh = new THREE.LineSegments(rainGeo, rainMat);
  rainMesh.frustumCulled = false; rainMesh.renderOrder = 5; rainMesh.visible = false;
  scene.add(rainMesh);

  // ── Umgebungskarte (Equirect → PMREM) ───────────────────────────────
  // Wird beim Stimmungswechsel neu gebaut; im laufenden Spiel ersetzt die dynamische
  // Cubemap-Aufnahme (env-capture.js) diese Karte, damit Lack und Glas die echte Umgebung spiegeln.
  let pmrem = null;
  let envRT = null;
  let envTex = null;
  let refsRenderer = null;
  function buildEnv(cfg) {
    if (!pmrem) pmrem = new THREE.PMREMGenerator(refsRenderer);
    const [c, g] = canvas(512, 256);
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, css(cfg.envTop));
    grd.addColorStop(0.34, css(cfg.envMid));
    grd.addColorStop(0.47, css(cfg.envHorizon));
    grd.addColorStop(0.53, css(cfg.envHorizon));
    grd.addColorStop(1, css(cfg.envGround));
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    // weiche Wolkenbänder in der Umgebungskarte (helle Reflexe auf Lack und Glas)
    const cr = mulberry32(77);
    for (let i = 0; i < 16; i++) {
      const cx = cr() * 512, cy = 40 + cr() * 60, rw = 30 + cr() * 60, rh = 8 + cr() * 14;
      const bl = g.createRadialGradient(cx, cy, 0, cx, cy, rw);
      bl.addColorStop(0, css(cfg.envCloud, 0.5));
      bl.addColorStop(1, css(cfg.envCloud, 0));
      g.save(); g.translate(cx, cy); g.scale(1, rh / rw); g.translate(-cx, -cy);
      g.fillStyle = bl; g.fillRect(cx - rw, cy - rw, rw * 2, rw * 2); g.restore();
    }
    const sy = 128 - cfg.sunDir.y * 110;
    const sx = ((Math.atan2(cfg.sunDir.x, cfg.sunDir.z) / (Math.PI * 2) + 0.5) % 1) * 512;
    for (const ox of [-512, 0, 512]) {
      const blob = g.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, 74);
      blob.addColorStop(0, css(cfg.envSun, 0.95)); blob.addColorStop(1, css(cfg.envSun, 0));
      g.fillStyle = blob; g.fillRect(0, 0, 512, 256);
    }
    if (envTex) envTex.dispose();
    if (envRT) envRT.dispose();
    envTex = tex(c, false, true, 1);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envRT = pmrem.fromEquirectangular(envTex);
    scene.environment = envRT.texture;
  }

  // ── Zustand & Überblendung ──────────────────────────────────────────
  let refs = null, mats = null, api = null;
  let cur = null, from = null, to = null, blendT = 1, blending = false;
  let appliedMode = null, appliedLook = null;
  let envDirty = true, envTimer = 0;

  function applyCfg(cfg) {
    if (!refs) return;
    const sc = refs.scene;
    sc.background = cfg.horizon.clone();
    if (!sc.fog || !sc.fog.isFogExp2) sc.fog = new THREE.FogExp2(0x000000, 0.001);
    sc.fog.color.copy(cfg.fog);
    sc.fog.density = cfg.fogDensity;
    if (envDirty) { buildEnv(cfg); envDirty = false; }
    sc.environmentIntensity = cfg.envInt;
    refs.renderer.toneMappingExposure = cfg.exposure; // für den Direkt-Renderpfad (niedrige Qualität)
    // Schatten-Sonne / Mond
    refs.sun.color.copy(cfg.sunColor);
    refs.sun.intensity = cfg.sunIntensity;
    const sh = cfg.shadow;
    refs.sun.shadow.camera.left = -sh; refs.sun.shadow.camera.right = sh;
    refs.sun.shadow.camera.top = sh; refs.sun.shadow.camera.bottom = -sh;
    refs.sun.shadow.camera.far = 450;
    refs.sun.shadow.camera.updateProjectionMatrix();
    if (refs.sun.shadow) refs.sun.shadow.radius = cfg.shadowRadius;
    refs.hemi.color.copy(cfg.hemiSky); refs.hemi.groundColor.copy(cfg.hemiGround); refs.hemi.intensity = cfg.hemiIntensity;
    if (refs.ambient) refs.ambient.intensity = cfg.ambient;
    if (refs.fill) { refs.fill.color.copy(cfg.fill); refs.fill.intensity = cfg.fillInt; }
    if (refs.bloom) { refs.bloom.strength = cfg.bloom; refs.bloom.threshold = cfg.bloomThr; refs.bloom.radius = cfg.bloomRad; }
    if (refs.gtao) refs.gtao.blendIntensity = 0.68 + 0.04 * Math.min(1.5, cfg.sunIntensity);
    if (refs.headLight) refs.headLight.intensity = cfg.headLight;
    // Himmel
    super_copySky(cfg);
    sunCore.material.color.copy(cfg.sprite);
    sunCore.scale.setScalar(cfg.sunScale);
    sunCore.position.copy(cfg.sunDir).multiplyScalar(1480);
    sunCore.material.opacity = cfg.sunOp;
    sunHalo.material.color.copy(cfg.halo);
    sunHalo.scale.setScalar(cfg.sunScale * 6.5);
    sunHalo.position.copy(cfg.sunDir).multiplyScalar(1470);
    sunHalo.material.opacity = cfg.haloOp;
    for (const c of clouds) { c.material.color.copy(cfg.cloud); c.material.opacity = cfg.cloudAmt * 0.42; }
    // Laternen, Fenster, Ladenfronten
    if (mats) {
      mats.lampMat.emissiveIntensity = cfg.lamp;
      mats.poolMat.opacity = cfg.lampPool;
      if (mats.lampGlowMat) mats.lampGlowMat.opacity = cfg.glow;
      if (mats.lampConeMat) mats.lampConeMat.uniforms.uOpacity.value = cfg.lampCone || 0;
      for (const m of mats.wallMats || [mats.oldMat, mats.modernMat]) if (m && m.emissiveMap) m.emissiveIntensity = cfg.win;
      mats.shopMat.emissiveIntensity = 0.1 + cfg.win * 0.7;
      mats.signMat.color.setScalar(cfg.sign);
      mats.win = cfg.win; mats.photo = '#' + cfg.photo.getHexString(); mats.nightGlow = cfg.nightGlow;
      for (const m of mats.photoMats || []) m.color.copy(cfg.photo);
      for (const m of mats.nightMats || []) { m.opacity = cfg.nightGlow; m.visible = cfg.nightGlow > 0.01; }
    }
    // Regen
    if (rainMat) {
      rainMat.uniforms.uOpacity.value = cfg.rain;
      rainMat.uniforms.uColor.value.copy(cfg.haze).lerp(_tc.set(0xffffff), 0.45);
      rainMesh.visible = cfg.rain > 0.02;
    }
    // Werte für Post-Pipeline & Steuerung
    api.sunOffset = cfg.sunDir.clone().multiplyScalar(140);
    api.sunDir = cfg.sunDir.clone().normalize();
    api.baseBloom = cfg.bloom;
    api.grade = {
      sat: cfg.sat, con: cfg.con, vig: cfg.vig, grain: cfg.grain, sharp: cfg.sharp,
      warm: cfg.warm, temp: cfg.temp, lift: cfg.lift, gamma: cfg.gamma,
    };
    api.cycle = cfg;
    api.blending = blending;
  }

  function super_copySky(cfg) {
    const u = skyMat.uniforms;
    u.topColor.value.copy(cfg.top);
    u.midColor.value.copy(cfg.mid);
    u.horizonColor.value.copy(cfg.horizon);
    u.hazeColor.value.copy(cfg.haze);
    u.groundColor.value.copy(cfg.ground);
    u.sunDir.value.copy(cfg.sunDir);
    u.sunColor.value.copy(cfg.sunColor);
    u.cloudCol.value.copy(cfg.cloud);
    u.cloudShade.value.copy(cfg.cloudShade);
    u.cloudAmt.value = cfg.cloudAmt;
    u.glowAmt.value = cfg.glowAmt;
    u.starAmt.value = cfg.starAmt;
  }

  function set(mode, r, m, a, look) {
    refs = r; mats = m; api = a;
    refsRenderer = r.renderer;
    const lk = look === 'echt' ? 'echt' : 'gta';
    const target = sampleAtmo(mode, lk);
    api.mode = mode; api.look = lk;
    if (!cur) {
      cur = target; to = target; from = target; blending = false; blendT = 1;
      appliedMode = mode; appliedLook = lk; envDirty = true;
      applyCfg(cur);
      return;
    }
    if (!blending && appliedMode === mode && appliedLook === lk) return;
    from = cur; to = target; blendT = 0; blending = true; appliedMode = mode; appliedLook = lk;
    envDirty = true; envTimer = 0.2;
    applyCfg(cur);
  }

  function update(dt, camera) {
    skyMat.uniforms.uTime.value += dt;
    for (const c of clouds) {
      c.position.x += dt * 1.6;
      if (c.position.x > 1050) c.position.x = -1050;
    }
    if (rainMesh.visible) {
      rainMat.uniforms.uTime.value += dt;
      if (camera) rainMat.uniforms.uCenter.value.set(camera.position.x, 0, camera.position.z);
    }
    if (blending) {
      blendT = Math.min(1, blendT + dt / BLEND_TIME);
      const k = blendT * blendT * (3 - 2 * blendT);
      cur = lerpCfg(from, to, k);
      envTimer -= dt;
      if (envTimer <= 0) { envDirty = true; envTimer = 0.2; }
      if (blendT >= 1) { cur = to; blending = false; envDirty = true; }
      applyCfg(cur);
    }
  }

  return { set, update, get cfg() { return cur; }, get blending() { return blending; } };
}
