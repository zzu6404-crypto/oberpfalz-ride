// Oberpfalz Ride – Ambient Occlusion (Regel „Ambient Occlusion“).
// Eigene SSAO-Stufe in Halb-Auflösung, die ohne Tiefentextur-Sampler auskommt:
//   1. G-Buffer: Szene mit Ersatzmaterial rendern → Ansichtsnormale (RGB) + Tiefe in Metern (A) in eine Farbtextur.
//   2. SSAO: 12 Halbkugel-Proben je Pixel, Tiefenvergleich in der Farbtextur.
//   3. Mischen: AO multiplikativ auf das Bild (in ShaderPass, vor Bloom).
// Vorteil gegenüber GTAOPass: die Tiefe liegt als normale Farbtextur vor (kein Depth-Stencil-Sampler,
// der in WebGL2/ANGLE „Mismatch between texture format and sampler type“ auslöst).
import * as THREE from 'three';

const GBUF_VERT = `
  varying vec3 vN;
  varying float vD;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vD = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

const GBUF_FRAG = `
  varying vec3 vN;
  varying float vD;
  void main() {
    gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, vD);
  }`;

const AO_FRAG = `
  uniform sampler2D tG;
  uniform vec2 uRes;
  uniform vec2 uProj;      // P[0], P[5]
  uniform float uRadius;
  uniform float uBias;
  uniform float uIntensity;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec4 g = texture2D(tG, vUv);
    float d = g.a;
    if (d < 0.05) { gl_FragColor = vec4(1.0); return; }
    vec3 N = normalize(g.rgb * 2.0 - 1.0);
    vec2 p = vUv * 2.0 - 1.0;
    vec3 P = vec3(p.x * d / uProj.x, p.y * d / uProj.y, -d);
    vec2 cell = floor(vUv * uRes);
    float ang = hash(cell) * 6.2831853;
    float ang2 = hash(cell + 17.0) * 6.2831853;
    float occ = 0.0;
    for (int i = 0; i < 20; i++) {
      float fi = float(i);
      // Goldener Winkel: gleichmäßig verteilte Richtungen auf der Halbkugel
      float a = ang + fi * 2.39996323;
      float z = 0.16 + 0.8 * (fi + 0.5) / 20.0;
      float r = sqrt(max(0.0, 1.0 - z * z));
      vec3 dir = vec3(cos(a) * r, sin(a) * r, z);
      // Basis um die Normale drehen
      float ra = ang2 + fi * 0.7;
      vec3 rv = vec3(cos(ra), sin(ra), 0.0);
      vec3 T = normalize(rv - N * dot(rv, N));
      vec3 B = cross(N, T);
      vec3 S = P + (T * dir.x + B * dir.y + N * dir.z) * uRadius * (0.3 + 0.7 * (fi + 0.5) / 20.0);
      if (S.z > -0.05) continue;
      vec2 suv = vec2(S.x * uProj.x, S.y * uProj.y) / (-S.z) * 0.5 + 0.5;
      if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
      float sd = texture2D(tG, suv).a;
      if (sd < 0.05) continue;
      float dz = (-S.z) - sd;              // > 0: Probe liegt hinter der sichtbaren Fläche → verdeckt
      if (dz > uBias) occ += smoothstep(uRadius * 2.6, 0.0, dz);
    }
    float ao = clamp(1.0 - occ / 20.0 * uIntensity, 0.0, 1.0);
    gl_FragColor = vec4(ao, ao, ao, 1.0);
  }`;

export function createAO(renderer, scene, camera, { scale = 0.5, radius = 0.8, bias = 0.05, intensity = 1.6 } = {}) {
  const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const gRT = new THREE.WebGLRenderTarget(2, 2, { ...rtOpts, depthBuffer: true });
  gRT.texture.generateMipmaps = false;
  const aoRT = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  aoRT.texture.generateMipmaps = false;

  const gMat = new THREE.ShaderMaterial({ vertexShader: GBUF_VERT, fragmentShader: GBUF_FRAG, side: THREE.DoubleSide });
  const aoMat = new THREE.ShaderMaterial({
    uniforms: {
      tG: { value: gRT.texture }, uRes: { value: new THREE.Vector2(2, 2) }, uProj: { value: new THREE.Vector2(1, 1) },
      uRadius: { value: radius }, uBias: { value: bias }, uIntensity: { value: intensity },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: AO_FRAG,
    depthTest: false, depthWrite: false,
  });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), aoMat);
  quad.frustumCulled = false;
  quadScene.add(quad);

  // Die AO-Textur wird im Grade-Shader (main.js) weich auf das Bild multipliziert (linear, vor Bloom).
  const state = {
    enabled: true, blendIntensity: 0.8, radius, bias, intensity, scale,
    texture: aoRT.texture, invSize: new THREE.Vector2(1 / 512, 1 / 512),
    setSize, update,
  };
  const size = new THREE.Vector2();
  const bg = new THREE.Color();
  const hidden = [];
  const prevClear = new THREE.Color();
  let prevClearAlpha = 1;

  function setSize(w, h) {
    const W = Math.max(2, Math.floor(w * scale)), H = Math.max(2, Math.floor(h * scale));
    if (gRT.width === W && gRT.height === H) return;
    gRT.setSize(W, H); aoRT.setSize(W, H);
    aoMat.uniforms.uRes.value.set(W, H);
    state.invSize.set(1 / W, 1 / H);
  }

  function hideNonOpaque() {
    hidden.length = 0;
    scene.traverse((o) => {
      if (!o.visible) return;
      if (o.isPoints || o.isLine || o.isSprite) { hidden.push(o); o.visible = false; return; }
      if (!o.isMesh || o === quad) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m) return;
      if (m.transparent || m.depthWrite === false || m.alphaTest > 0 || m.blending === THREE.AdditiveBlending || m.side === THREE.BackSide) {
        hidden.push(o); o.visible = false;
      }
    });
  }

  function update() {
    if (!state.enabled) return;
    aoMat.uniforms.uRadius.value = state.radius;
    aoMat.uniforms.uBias.value = state.bias;
    aoMat.uniforms.uIntensity.value = state.intensity;

    camera.updateMatrixWorld();
    renderer.getDrawingBufferSize(size);
    setSize(size.x, size.y);

    // 1) G-Buffer (nur undurchsichtige Meshes)
    hideNonOpaque();
    const prevOverride = scene.overrideMaterial;
    const prevBg = scene.background;
    const prevAuto = renderer.shadowMap.autoUpdate;
    const prevTarget = renderer.getRenderTarget();
    renderer.getClearColor(prevClear); prevClearAlpha = renderer.getClearAlpha();
    scene.overrideMaterial = gMat;
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(gRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, true);
    renderer.render(scene, camera);
    // 2) SSAO
    aoMat.uniforms.uProj.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
    renderer.setRenderTarget(aoRT);
    renderer.clear(true, false, false);
    renderer.render(quadScene, quadCam);
    // 3) Zustand wiederherstellen
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevClearAlpha);
    renderer.shadowMap.autoUpdate = prevAuto;
    scene.background = prevBg;
    scene.overrideMaterial = prevOverride;
    for (const o of hidden) o.visible = true;
  }

  return state;
}
