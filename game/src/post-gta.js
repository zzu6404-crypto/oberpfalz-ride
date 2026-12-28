// Oberpfalz Ride – GTA-inspirierte Post-Pipeline.
// Nach öffentlichen RAGE-/GTA-V-/GTA-VI-Analysen (siehe docs/gta-reverse-engineering.md):
//   • Belichtung + Augenanpassung (Auto-Exposure aus 1×1-Leuchtdichte, dunkel→hell schneller)
//   • Hable/Uncharted-2-Filmic-Tonwertkurve (GTA V) statt ACES, danach sRGB
//   • Farbstimmung: Weißabgleich, Lift/Gamma, Vibrance, Kontrast, Split-Toning
//   • Objektiv: leichte Verzerrung + chromatische Aberration zum Bildrand (Rot stärker)
//   • Sonnen-Lensflare (Halo, Strahlen, Geister entlang der Sonne→Mitte-Achse, verdeckt hinter Häusern)
//   • Anamorphe blaue Lichtstreifen auf hellen Lichtquellen (Nacht)
//   • Vignette + Filmkörnung, radialer Motion Blur ab Tempo, SSAO-Multiplikation
// Bloom kommt aus UnrealBloomPass (HDR, vor der Tonwertkurve); dessen reines Bloom-Bild
// (renderTargetsHorizontal[0]) liefert die Quelle für die anamorphen Streifen.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// ── Auto-Exposure: HDR → 48×27 Luminanz → 1×1 → Augenanpassung (1×1, Ping-Pong) ──
class AutoExposurePass extends Pass {
  constructor() {
    super();
    this.needsSwap = false;
    this.enabled = true;
    const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.lumRT = new THREE.WebGLRenderTarget(48, 27, opt);
    this.lumRT.texture.generateMipmaps = false;
    this.lum1RT = new THREE.WebGLRenderTarget(1, 1, opt);
    this.lum1RT.texture.generateMipmaps = false;
    this.adaptRT = [new THREE.WebGLRenderTarget(1, 1, opt), new THREE.WebGLRenderTarget(1, 1, opt)];
    for (const rt of this.adaptRT) { rt.texture.generateMipmaps = false; rt.texture.minFilter = THREE.NearestFilter; rt.texture.magFilter = THREE.NearestFilter; }
    this.idx = 0;
    this.key = 0.2;

    this.downMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: VS,
      fragmentShader: `
        uniform sampler2D tDiffuse; varying vec2 vUv;
        void main() {
          vec2 px = 0.5 / vec2(48.0, 27.0);
          vec3 c = texture2D(tDiffuse, vUv + px * vec2(-0.5, -0.5)).rgb + texture2D(tDiffuse, vUv + px * vec2(0.5, -0.5)).rgb
                 + texture2D(tDiffuse, vUv + px * vec2(-0.5, 0.5)).rgb + texture2D(tDiffuse, vUv + px * vec2(0.5, 0.5)).rgb;
          c *= 0.25;
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          gl_FragColor = vec4(min(l, 40.0), 0.0, 0.0, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.reduceMat = new THREE.ShaderMaterial({
      uniforms: { tLum: { value: null } },
      vertexShader: VS,
      fragmentShader: `
        uniform sampler2D tLum; varying vec2 vUv;
        void main() {
          float s = 0.0;
          for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) s += texture2D(tLum, (vec2(float(x), float(y)) + 0.5) / 8.0).r;
          s /= 64.0;
          gl_FragColor = vec4(s, 0.0, 0.0, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.adaptMat = new THREE.ShaderMaterial({
      uniforms: { tPrev: { value: null }, tCur: { value: null }, uDt: { value: 0.016 }, uUp: { value: 2.4 }, uDown: { value: 1.0 } },
      vertexShader: VS,
      fragmentShader: `
        uniform sampler2D tPrev, tCur; uniform float uDt, uUp, uDown; varying vec2 vUv;
        void main() {
          float prev = max(texture2D(tPrev, vec2(0.5)).r, 1e-4);
          float cur = max(texture2D(tCur, vec2(0.5)).r, 1e-4);
          // Auge: dunkel → hell schneller als hell → dunkel (GTA V)
          float rate = cur > prev ? uUp : uDown;
          float outL = prev + (cur - prev) * (1.0 - exp(-rate * min(uDt, 0.1)));
          gl_FragColor = vec4(outL, 0.0, 0.0, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.fsq = new FullScreenQuad(this.downMat);
    this._init = false;
    this._clearCol = new THREE.Color();
    this._prevTarget = null;
    this.texture = this.adaptRT[0].texture;
  }

  _initAdapt(renderer) {
    this._init = true;
    const prevT = renderer.getRenderTarget();
    const prevC = renderer.getClearColor(this._clearCol).clone();
    const prevA = renderer.getClearAlpha();
    renderer.setClearColor(new THREE.Color(this.key, this.key, this.key), 1);
    for (const rt of this.adaptRT) { renderer.setRenderTarget(rt); renderer.clear(true, false, false); }
    renderer.setClearColor(prevC, prevA);
    renderer.setRenderTarget(prevT);
  }

  render(renderer, writeBuffer, readBuffer, deltaTime) {
    if (!this.enabled) return;
    if (!this._init) this._initAdapt(renderer);
    const prevT = renderer.getRenderTarget();
    // 1) HDR → 48×27
    this.fsq.material = this.downMat; this.downMat.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.lumRT); this.fsq.render(renderer);
    // 2) 48×27 → 1×1
    this.fsq.material = this.reduceMat; this.reduceMat.uniforms.tLum.value = this.lumRT.texture;
    renderer.setRenderTarget(this.lum1RT); this.fsq.render(renderer);
    // 3) Augenanpassung (Ping-Pong)
    const prev = this.adaptRT[this.idx], next = this.adaptRT[1 - this.idx];
    this.fsq.material = this.adaptMat;
    this.adaptMat.uniforms.tPrev.value = prev.texture;
    this.adaptMat.uniforms.tCur.value = this.lum1RT.texture;
    this.adaptMat.uniforms.uDt.value = Math.max(0.001, Math.min(deltaTime || 0.016, 0.1));
    renderer.setRenderTarget(next); this.fsq.render(renderer);
    this.idx = 1 - this.idx;
    this.texture = this.adaptRT[this.idx].texture;
    renderer.setRenderTarget(prevT);
  }
}

const FINAL_FRAG = `
  uniform sampler2D tDiffuse, tAO, tExp, tBloomSrc;
  uniform vec2 uTexel, uAOInv;
  uniform float uAspect, uTime;
  uniform float uExposure, uAutoStr, uAutoKey, uAutoMin, uAutoMax, uAOMul, uWhite;
  uniform float uSat, uCon, uVig, uGrain, uSharp, uWarm, uTemp, uLift, uGamma, uSpeed, uCA, uDist, uFlare, uStreak;
  uniform vec3 uSun, uSunColor;
  varying vec2 vUv;

  float hash12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 hable(vec3 x) {
    const float A = 0.15, B = 0.50, C = 0.10, D = 0.20, E = 0.02, F = 0.30;
    return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F;
  }
  vec3 toSRGB(vec3 c) {
    c = max(c, vec3(0.0));
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  }
  vec3 sceneTap(vec2 uv, vec2 ca) {
    return vec3(
      texture2D(tDiffuse, clamp(uv + ca, vec2(0.001), vec2(0.999))).r,
      texture2D(tDiffuse, clamp(uv, vec2(0.001), vec2(0.999))).g,
      texture2D(tDiffuse, clamp(uv - ca, vec2(0.001), vec2(0.999))).b);
  }

  void main() {
    vec2 q = vUv - 0.5;
    float r2 = dot(q, q);
    // Objektiv: leichte tonnenförmige Verzerrung + chromatische Aberration (Rot stärker) zum Bildrand
    vec2 duv = 0.5 + q * (1.0 + uDist * r2 * 0.035);
    vec2 dca = q * r2 * uCA * 0.014;
    vec2 uvG = clamp(duv, vec2(0.001), vec2(0.999));

    vec3 c;
    if (uSpeed > 0.001) {
      // Motion Blur: radialer Verwisch ab Tempo, Bildmitte bleibt scharf
      vec2 md = q * (0.032 * uSpeed);
      vec3 acc = vec3(0.0); float wsum = 0.0;
      for (int i = 0; i < 7; i++) {
        float f = float(i) / 6.0;
        float w = 1.0 - f * 0.62;
        acc += sceneTap(duv - md * f, dca) * w; wsum += w;
      }
      c = acc / wsum;
    } else {
      c = sceneTap(duv, dca);
    }

    // Ambient Occlusion (SSAO-Textur, weich über 8 Tapfen)
    if (uAOMul > 0.001) {
      vec2 px = uAOInv;
      float ao = texture2D(tAO, uvG + px * vec2(1.6, 0.4)).r + texture2D(tAO, uvG + px * vec2(-1.6, -0.4)).r
               + texture2D(tAO, uvG + px * vec2(-0.4, 1.6)).r + texture2D(tAO, uvG + px * vec2(0.4, -1.6)).r
               + texture2D(tAO, uvG + px * vec2(3.2, -0.6)).r + texture2D(tAO, uvG + px * vec2(-3.2, 0.6)).r
               + texture2D(tAO, uvG + px * vec2(0.6, 3.2)).r + texture2D(tAO, uvG + px * vec2(-0.6, -3.2)).r;
      c *= mix(1.0, ao * 0.125, uAOMul);
    }

    // Schärfe (Unsharp Mask im linearen HDR-Bild)
    vec3 nb = texture2D(tDiffuse, uvG + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, uvG - vec2(uTexel.x, 0.0)).rgb
            + texture2D(tDiffuse, uvG + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, uvG - vec2(0.0, uTexel.y)).rgb;
    c = max(c + (c - nb * 0.25) * uSharp * 0.6, vec3(0.0));

    // Belichtung: Timecycle-Exposure + Augenanpassung (Auto-Exposure aus 1×1-Leuchtdichte)
    float autoMul = mix(1.0, clamp(uAutoKey / max(texture2D(tExp, vec2(0.5)).r, 1e-4), uAutoMin, uAutoMax), uAutoStr);
    c *= uExposure * autoMul;

    // Tonwertkurve: Hable / Uncharted-2-Filmic (GTA V) + sRGB
    vec3 tm = hable(c * 2.0) / hable(vec3(uWhite));
    vec3 col = toSRGB(clamp(tm, 0.0, 1.0));

    // Weißabgleich (Temperatur)
    col *= mix(vec3(1.0), vec3(1.09, 1.0, 0.89), clamp(uTemp, 0.0, 1.0));
    col *= mix(vec3(1.0), vec3(0.90, 1.0, 1.10), clamp(-uTemp, 0.0, 1.0));
    // Lift / Gamma
    col = col * (1.0 - uLift) + uLift;
    col = pow(max(col, vec3(0.0)), vec3(uGamma));
    // Vibrance + Kontrast
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float mx = max(col.r, max(col.g, col.b)); float mn = min(col.r, min(col.g, col.b));
    float vs = uSat + (1.0 - uSat) * smoothstep(0.35, 0.85, mx - mn) * 0.55;
    col = mix(vec3(l), col, vs);
    col = (col - 0.46) * uCon + 0.46;
    // Split-Toning: warme Lichter, kühle Schatten
    float l2 = smoothstep(0.12, 0.82, dot(col, vec3(0.2126, 0.7152, 0.0722)));
    vec3 warmHi = vec3(1.0 + uWarm * 0.10, 1.0 + uWarm * 0.035, 1.0 - uWarm * 0.085);
    vec3 coolLo = vec3(1.0 - uWarm * 0.05, 1.0 - uWarm * 0.01, 1.0 + uWarm * 0.09);
    col *= mix(coolLo, warmHi, l2);

    // ── Sonnen-Lensflare (Halo, Strahlen, Geister entlang der Sonne→Mitte-Achse; verdeckt hinter Häusern)
    if (uFlare > 0.001 && uSun.z > 0.5) {
      vec2 su = clamp(uSun.xy, vec2(0.002), vec2(0.998));
      float sunLum = dot(texture2D(tDiffuse, su).rgb, vec3(0.2126, 0.7152, 0.0722));
      float vis = smoothstep(2.4, 6.2, sunLum);
      vec2 over = abs(uSun.xy - 0.5) - 0.5;
      vis *= 1.0 - smoothstep(-0.14, 0.05, max(over.x, over.y));
      if (vis > 0.002) {
        vec2 dp = (vUv - uSun.xy) * vec2(uAspect, 1.0);
        float ds = length(dp);
        vec3 fl = vec3(0.0);
        fl += uSunColor * exp(-ds * 7.0) * 0.42;
        fl += mix(uSunColor, vec3(1.0, 0.84, 0.72), 0.45) * smoothstep(0.026, 0.0, abs(ds - 0.135)) * 0.16;
        fl += vec3(0.55, 0.85, 1.0) * smoothstep(0.018, 0.0, abs(ds - 0.095)) * 0.09;
        float ang = atan(dp.y, dp.x);
        float rays = pow(abs(cos(ang * 6.0 + 0.35)), 56.0) + 0.65 * pow(abs(cos(ang * 6.0 + 1.2)), 90.0)
                   + 0.35 * pow(abs(cos(ang * 12.0 + 0.2)), 130.0);
        rays *= exp(-ds * 5.2) * smoothstep(0.0, 0.03, ds);
        fl += uSunColor * rays * 0.85;
        for (int i = 0; i < 6; i++) {
          float fi = float(i);
          float k = 0.42 + fi * 0.36;
          vec2 gp = uSun.xy + (vec2(0.5) - uSun.xy) * k;
          float gr = 0.020 + 0.015 * mod(fi, 2.0) + 0.012 * fi;
          float gd = length((vUv - gp) * vec2(uAspect, 1.0));
          vec3 gc = mod(fi, 3.0) < 0.5 ? vec3(1.0, 0.72, 0.42) : (mod(fi, 3.0) < 1.5 ? vec3(0.55, 0.85, 0.95) : vec3(0.92, 0.55, 0.78));
          fl += gc * smoothstep(gr, gr * 0.35, gd) * 0.055;
        }
        col += fl * vis * uFlare;
      }
    }

    // ── Anamorphe Lichtstreifen (blaue horizontale Linien auf hellen Lichtquellen, Nacht-Look)
    if (uStreak > 0.001) {
      vec3 st = vec3(0.0); float wsum = 0.0;
      for (int i = -9; i <= 9; i++) {
        float fi = float(i);
        float w = exp(-fi * fi * 0.04);
        vec2 ss = vec2(clamp(duv.x + fi * 0.0085, 0.002, 0.998), uvG.y);
        st += min(texture2D(tBloomSrc, ss).rgb, vec3(3.0)) * w; wsum += w;
      }
      st /= wsum;
      col += st * vec3(0.48, 0.68, 1.0) * uStreak * 0.42;
    }

    // Vignette + feine Körnung
    float v = 1.0 - smoothstep(0.3, 0.95, length(q) * 1.28);
    col *= mix(1.0, v, uVig);
    col += (hash12(vUv * 811.0 + fract(uTime) * 61.0) - 0.5) * uGrain;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export function createGTAPost({ renderer, gtao, bloom, width = 1280, height = 720 }) {
  const exposurePass = new AutoExposurePass();
  const gradePass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, tAO: { value: null }, tExp: { value: null }, tBloomSrc: { value: null },
      uTexel: { value: new THREE.Vector2(1 / width, 1 / height) }, uAOInv: { value: new THREE.Vector2(1 / 512, 1 / 512) },
      uAspect: { value: width / height }, uTime: { value: 0 },
      uExposure: { value: 0.9 }, uAutoStr: { value: 0.3 }, uAutoKey: { value: 0.2 }, uAutoMin: { value: 0.75 }, uAutoMax: { value: 1.25 }, uAOMul: { value: 0.8 },
      uWhite: { value: 6.4 },
      uSat: { value: 1.15 }, uCon: { value: 1.1 }, uVig: { value: 0.36 }, uGrain: { value: 0.014 }, uSharp: { value: 0.24 },
      uWarm: { value: 0.1 }, uTemp: { value: 0.0 }, uLift: { value: 0.0 }, uGamma: { value: 1.0 }, uSpeed: { value: 0.0 },
      uCA: { value: 0.55 }, uDist: { value: 0.5 }, uFlare: { value: 0.8 }, uStreak: { value: 0.2 },
      uSun: { value: new THREE.Vector3(0.5, 0.5, 0) }, uSunColor: { value: new THREE.Color(0xffe2b8) },
    },
    vertexShader: VS,
    fragmentShader: FINAL_FRAG,
  });
  gradePass.material.toneMapped = false;

  const size = new THREE.Vector2();
  const _sun = new THREE.Vector3();
  const _ndc = new THREE.Vector3();
  const _dir = new THREE.Vector3();

  // Wird nach der Kamera-Aktualisierung und vor dem Rendern aufgerufen
  function update({ cfg, camera, dt = 0.016, time = 0, sunDir, kmh = 0 }) {
    const u = gradePass.uniforms;
    // Zeiger auf aktuelle Texturen
    u.tExp.value = exposurePass.texture;
    u.tBloomSrc.value = bloom && bloom.renderTargetsHorizontal && bloom.renderTargetsHorizontal[0]
      ? bloom.renderTargetsHorizontal[0].texture : null;
    if (gtao) {
      u.tAO.value = gtao.texture;
      u.uAOInv.value.copy(gtao.invSize);
      u.uAOMul.value = gtao.enabled ? gtao.blendIntensity : 0;
    } else u.uAOMul.value = 0;
    if (cfg) {
      u.uExposure.value = cfg.exposure;
      u.uAutoStr.value = cfg.autoExp;
      u.uAutoMin.value = cfg.expMin;
      u.uAutoMax.value = cfg.expMax;
      u.uSat.value = cfg.sat; u.uCon.value = cfg.con; u.uVig.value = cfg.vig; u.uGrain.value = cfg.grain; u.uSharp.value = cfg.sharp;
      u.uWarm.value = cfg.warm; u.uTemp.value = cfg.temp; u.uLift.value = cfg.lift; u.uGamma.value = cfg.gamma;
      u.uFlare.value = cfg.flare; u.uStreak.value = cfg.streak;
      u.uCA.value = cfg.ca != null ? cfg.ca : 0.55; u.uDist.value = cfg.dist != null ? cfg.dist : 0.5;
      u.uSunColor.value.copy(cfg.sprite).lerp(new THREE.Color(0xffe6c4), 0.5);
    }
    u.uTime.value = time;
    // Motion Blur erst über ~25 km/h, bei ~110 km/h voll
    u.uSpeed.value = Math.min(1, Math.max(0, (Math.abs(kmh) - 25) / 85));
    // Auflösung / Seitenverhältnis: aktuelle Zeichenpuffergröße (folgt Qualitätsstufe und Fenstergröße)
    if (renderer) {
      renderer.getDrawingBufferSize(size);
      u.uTexel.value.set(1 / Math.max(1, size.x), 1 / Math.max(1, size.y));
      u.uAspect.value = size.x / Math.max(1, size.y);
    }
    // Sonne auf dem Bildschirm (für Lensflare): Projektion + Sichtbarkeit vor der Kamera
    if (camera && sunDir) {
      camera.updateMatrixWorld();
      _dir.copy(sunDir).transformDirection(camera.matrixWorldInverse);
      const front = _dir.z < -0.05;
      _sun.copy(camera.position).addScaledVector(sunDir, 1000);
      _ndc.copy(_sun).project(camera);
      const sx = _ndc.x * 0.5 + 0.5, sy = _ndc.y * 0.5 + 0.5;
      const on = front && sx > -0.6 && sx < 1.6 && sy > -0.5 && sy < 1.5 ? 1 : 0;
      u.uSun.value.set(sx, sy, on);
    } else u.uSun.value.z = 0;
  }

  // Von main.js nach Größenänderung aufgerufen (Zeiger auf die Bloom-Textur bleibt gültig)
  function setSize(w, h, pixelRatio = 1) {
    const W = Math.max(2, Math.floor(w * pixelRatio)), H = Math.max(2, Math.floor(h * pixelRatio));
    gradePass.uniforms.uTexel.value.set(1 / W, 1 / H);
    gradePass.uniforms.uAspect.value = W / H;
  }

  return { exposurePass, gradePass, update, setSize, get size() { return size; } };
}
