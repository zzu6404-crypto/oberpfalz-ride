// Oberpfalz Ride – Planar-Reflexion (Regel „Planar Reflection“).
// Spiegelt die Szene an der Fahrbahnebene (y = planeY) in eine Halb-Auflösungs-Textur.
// Der nasse Asphalt (roadMat, userData.wet) mischt sie über seine Rauheitskarte ein:
// Pfützen (Rauheit ≈ 0,05) spiegeln fast wie Glas, trockener Asphalt gar nicht.
import * as THREE from 'three';

export function createPlanarReflection(renderer, scene, camera, { planeY = 0.045, scale = 0.5 } = {}) {
  const rt = new THREE.WebGLRenderTarget(2, 2, {
    type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
  });
  rt.texture.generateMipmaps = false;

  const virtualCamera = new THREE.PerspectiveCamera();
  // scope: Spiegelebene (lokale XY-Ebene, lokales +Z = Welt-Normalenrichtung +Y)
  const scope = new THREE.Object3D();
  scope.position.set(0, planeY, 0);
  scope.rotation.x = -Math.PI / 2;
  scope.updateMatrixWorld(true);

  const normal = new THREE.Vector3();
  const reflectorWorldPosition = new THREE.Vector3();
  const cameraWorldPosition = new THREE.Vector3();
  const rotationMatrix = new THREE.Matrix4();
  const lookAtPosition = new THREE.Vector3(0, 0, -1);
  const clipPlane = new THREE.Vector4();
  const view = new THREE.Vector3();
  const target = new THREE.Vector3();
  const q = new THREE.Vector4();
  const plane = new THREE.Plane();
  const clipBias = 0.003;

  const uniforms = {
    tRefl: { value: rt.texture },
    uReflMatrix: { value: new THREE.Matrix4() }, // Weltposition → Spiegel-Texturkoordinate
    uReflStrength: { value: 0 },
    uWetness: { value: 0 },                      // 0 = trocken (nur Pfützen), 1 = Regen (ganze Fahrbahn nass)
  };

  let enabled = true;
  let ready = false;

  function setSize(width, height) {
    const w = Math.max(2, Math.floor(width * scale)), h = Math.max(2, Math.floor(height * scale));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
  }

  // Hängt den Reflexions-Shader an ein MeshStandardMaterial mit Rauheitskarte (nasse Stellen).
  function attach(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tRefl = uniforms.tRefl;
      sh.uniforms.uReflMatrix = uniforms.uReflMatrix;
      sh.uniforms.uReflStrength = uniforms.uReflStrength;
      sh.uniforms.uWetness = uniforms.uWetness;
      sh.vertexShader = 'uniform mat4 uReflMatrix;\nvarying vec4 vReflUv;\n' + sh.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  vReflUv = uReflMatrix * (modelMatrix * vec4(transformed, 1.0));'
      );
      sh.fragmentShader = 'uniform sampler2D tRefl;\nuniform float uReflStrength;\nuniform float uWetness;\nvarying vec4 vReflUv;\n' + sh.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          // GTA-Prinzip „nasse Fahrbahn“: Regen macht den ganzen Belag dunkler und glatter (Rauheit sinkt),
          // Pfützen bleiben Spiegel. Ausgangsrauheit merken für die Nässe-Maske der Reflexion.
          float gtaR0 = roughnessFactor;
          roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.42, uWetness);
          diffuseColor.rgb *= mix(1.0, 0.72, uWetness);`
        )
        .replace(
        '#include <opaque_fragment>',
        `{
          // Nässe-Maske aus der Rauheitskarte: Pfützen spiegeln fast wie Glas, trockener Asphalt nicht.
          // Bei Regen (uWetness) spiegelt auch der feuchte Belag schwach.
          float wetMask = clamp((1.0 - smoothstep(0.16, 0.52, gtaR0)) * 1.15
                              + uWetness * 0.5 * (1.0 - smoothstep(0.3, 0.95, gtaR0)), 0.0, 1.0);
          vec2 ruv = vReflUv.xy / max(vReflUv.w, 1e-4);
          vec2 wob = normal.xy * mix(0.022, 0.012, uWetness); // kleine Wellen in der Spiegelung
          vec3 refl = texture2D(tRefl, clamp(ruv + wob, 0.002, 0.998)).rgb;
          refl = min(refl, vec3(6.0));
          vec3 vd = normalize(vViewPosition);
          float ndv = clamp(dot(vd, normalize(normal)), 0.0, 1.0);
          float fres = mix(0.24, 1.0, pow(1.0 - ndv, 5.0));
          float k = wetMask * uReflStrength;
          outgoingLight = outgoingLight * (1.0 - k * 0.38) + refl * k * fres * mix(0.72, 0.86, uWetness);
        }
        #include <opaque_fragment>`
        );
    };
    mat.customProgramCacheKey = () => 'wet-planar-refl-v2';
    mat.needsUpdate = true;
  }

  function setEnabled(v) { enabled = !!v; }

  function update() {
    if (!enabled) { uniforms.uReflStrength.value = 0; return; }
    camera.updateMatrixWorld();
    reflectorWorldPosition.setFromMatrixPosition(scope.matrixWorld);
    cameraWorldPosition.setFromMatrixPosition(camera.matrixWorld);
    rotationMatrix.extractRotation(scope.matrixWorld);
    normal.set(0, 0, 1).applyMatrix4(rotationMatrix);
    view.subVectors(reflectorWorldPosition, cameraWorldPosition);
    if (view.dot(normal) > 0) { uniforms.uReflStrength.value = 0; return; }
    view.reflect(normal).negate().add(reflectorWorldPosition);
    rotationMatrix.extractRotation(camera.matrixWorld);
    lookAtPosition.set(0, 0, -1).applyMatrix4(rotationMatrix).add(cameraWorldPosition);
    target.subVectors(reflectorWorldPosition, lookAtPosition).reflect(normal).negate().add(reflectorWorldPosition);
    virtualCamera.position.copy(view);
    virtualCamera.up.set(0, 1, 0).applyMatrix4(rotationMatrix).reflect(normal);
    virtualCamera.lookAt(target);
    virtualCamera.near = camera.near; virtualCamera.far = camera.far;
    virtualCamera.updateMatrixWorld();
    virtualCamera.projectionMatrix.copy(camera.projectionMatrix);
    // Texturmatrix: UV = 0,5 + 0,5 · Clipraum der Spiegelkamera
    const m = uniforms.uReflMatrix.value;
    m.set(0.5, 0.0, 0.0, 0.5, 0.0, 0.5, 0.0, 0.5, 0.0, 0.0, 0.5, 0.5, 0.0, 0.0, 0.0, 1.0);
    m.multiply(virtualCamera.projectionMatrix);
    m.multiply(virtualCamera.matrixWorldInverse);
    m.multiply(scope.matrixWorld);
    // Schräge Near-Ebene: schneidet alles unter der Spiegelebene ab (keine Hausunterseiten in der Spiegelung)
    plane.setFromNormalAndCoplanarPoint(normal, reflectorWorldPosition);
    plane.applyMatrix4(virtualCamera.matrixWorldInverse);
    clipPlane.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = virtualCamera.projectionMatrix;
    q.x = (Math.sign(clipPlane.x) + pm.elements[8]) / pm.elements[0];
    q.y = (Math.sign(clipPlane.y) + pm.elements[9]) / pm.elements[5];
    q.z = -1.0;
    q.w = (1.0 + pm.elements[10]) / pm.elements[14];
    clipPlane.multiplyScalar(2.0 / clipPlane.dot(q));
    pm.elements[2] = clipPlane.x;
    pm.elements[6] = clipPlane.y;
    pm.elements[10] = clipPlane.z + 1.0 - clipBias;
    pm.elements[14] = clipPlane.w;
    virtualCamera.projectionMatrixInverse.copy(pm).invert();
    // Spiegelbild rendern (ohne Schatten-Neuberechnung – die macht der Haupt-Render)
    const prevTarget = renderer.getRenderTarget();
    const prevAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    // Während des Spiegel-Renders darf der nasse Asphalt die Spiegeltextur nicht sampeln (Feedback-Schleife)
    uniforms.tRefl.value = null;
    renderer.setRenderTarget(rt);
    renderer.render(scene, virtualCamera);
    renderer.setRenderTarget(prevTarget);
    uniforms.tRefl.value = rt.texture;
    renderer.shadowMap.autoUpdate = prevAuto;
    uniforms.uReflStrength.value = 1;
    ready = true;
  }

  function dispose() { rt.dispose(); }

  return { uniforms, attach, update, setSize, setEnabled, dispose, get ready() { return ready; }, target: rt };
}
