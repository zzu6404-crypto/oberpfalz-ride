// Oberpfalz Ride – Verkehr: 30 Autos fahren auf den echten Straßen von Neumarkt.
// Jedes Auto folgt einer Straßenlinie (Route) auf der rechten Spur und startet am Ende neu.
import * as THREE from 'three';

const TRAFFIC_COLORS = [0xc4c8cc, 0xeceded, 0x2e3238, 0x707886, 0x8e2222, 0x27406b, 0xd9d5cc, 0x4f5c50, 0xc9a83e, 0x9ca2aa, 0x1f2328, 0x5a6a7c];

// routes: [{ pts: [[x,z]...], cum: [0, ...], len }]
export function createTraffic(scene, routes, rng) {
  const CAR_COUNT = 30;
  const bodiesGeo = new THREE.BoxGeometry(1.84, 0.62, 4.4); bodiesGeo.translate(0, 0.66, 0);
  const bodiesMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.6, envMapIntensity: 1.1 });
  const bodies = new THREE.InstancedMesh(bodiesGeo, bodiesMat, CAR_COUNT);
  bodies.castShadow = true;
  const cabinGeo = new THREE.BoxGeometry(1.64, 0.52, 2.1); cabinGeo.translate(0, 1.2, -0.18);
  const cabinsMat = new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.1, metalness: 0.7, envMapIntensity: 1.2 });
  const cabins = new THREE.InstancedMesh(cabinGeo, cabinsMat, CAR_COUNT);
  const tailGeo = new THREE.BoxGeometry(1.56, 0.11, 0.05); tailGeo.translate(0, 0.74, -2.22);
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xc22a2a });
  const tails = new THREE.InstancedMesh(tailGeo, tailMat, CAR_COUNT);
  const headGeo = new THREE.BoxGeometry(1.5, 0.11, 0.05); headGeo.translate(0, 0.7, 2.22);
  const headMat = new THREE.MeshBasicMaterial({ color: 0xf2ecd8 });
  const heads = new THREE.InstancedMesh(headGeo, headMat, CAR_COUNT);
  const wheelGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.22, 12); wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9 });
  const wheels = new THREE.InstancedMesh(wheelGeo, wheelMat, CAR_COUNT * 4);
  wheels.castShadow = true;
  const traffic = [bodies, cabins, tails, heads, wheels];
  for (const m of traffic) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  const cars = [];
  const usable = routes.filter((r) => r.len > 90);
  for (let i = 0; i < CAR_COUNT; i++) {
    if (!usable.length) break;
    const route = usable[Math.floor(rng() * usable.length)];
    const dir = rng() < 0.5 ? 1 : -1;
    cars.push({ route, dir, s: rng() * route.len, speed: 7.5 + rng() * 6.0, x: 0, z: 0, yaw: 0 });
    bodies.setColorAt(i, new THREE.Color(TRAFFIC_COLORS[Math.floor(rng() * TRAFFIC_COLORS.length)]));
  }
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  const carDummy = new THREE.Object3D();
  const wheelOff = [[-0.86, 0.31, 1.38], [0.86, 0.31, 1.38], [-0.86, 0.31, -1.38], [0.86, 0.31, -1.38]];

  function placeCar(car) {
    const r = car.route;
    const s = Math.max(0, Math.min(r.len - 0.01, car.s));
    let i = 0;
    while (i < r.cum.length - 2 && r.cum[i + 1] < s) i++;
    const ax = r.pts[i][0], az = r.pts[i][1], bx = r.pts[i + 1][0], bz = r.pts[i + 1][1];
    const sl = r.cum[i + 1] - r.cum[i] || 1;
    const t = (s - r.cum[i]) / sl;
    const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
    const fx = ((bx - ax) / sl) * car.dir, fz = ((bz - az) / sl) * car.dir;
    const yaw = Math.atan2(fx, fz);
    // rechte Spur: rechts der Fahrtrichtung
    const rx = fz, rz = -fx;
    car.x = px + rx * 2.3;
    car.z = pz + rz * 2.3;
    car.yaw = yaw;
  }
  function updateTraffic(dt) {
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      car.s += car.speed * car.dir * dt;
      if (car.s > car.route.len) car.s -= car.route.len;
      if (car.s < 0) car.s += car.route.len;
      placeCar(car);
      carDummy.position.set(car.x, 0, car.z);
      carDummy.rotation.set(0, car.yaw, 0);
      carDummy.scale.set(1, 1, 1);
      carDummy.updateMatrix();
      bodies.setMatrixAt(i, carDummy.matrix);
      cabins.setMatrixAt(i, carDummy.matrix);
      tails.setMatrixAt(i, carDummy.matrix);
      heads.setMatrixAt(i, carDummy.matrix);
      for (let w = 0; w < 4; w++) {
        const [ox, oy, oz] = wheelOff[w];
        carDummy.position.set(car.x + ox * Math.cos(car.yaw) + oz * Math.sin(car.yaw), oy, car.z - ox * Math.sin(car.yaw) + oz * Math.cos(car.yaw));
        carDummy.rotation.set(0, car.yaw, 0);
        carDummy.updateMatrix();
        wheels.setMatrixAt(i * 4 + w, carDummy.matrix);
      }
    }
    for (const m of traffic) m.instanceMatrix.needsUpdate = true;
  }
  updateTraffic(0);
  return { cars, updateTraffic };
}
