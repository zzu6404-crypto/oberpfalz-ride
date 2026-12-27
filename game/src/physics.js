// Oberpfalz Ride – Jolt Physics (Jolt-Physics-Prinzipien, Block C #22).
// Jolt läuft als WASM (jolt-physics 1.1.2, MIT, jrouwe/JoltPhysics).
// Aufgabe in dieser Patch-Version:
//   · Statische Collider für Häuser rund um den Spieler (echte Grundrisse, Höhe bis First)
//   · Ein dynamischer Quader je Verkehrsauto: das Auto folgt seiner Straßenlinie (Fahr-Logik bleibt),
//     Jolt bewegt es – Trümmer werden von Autos weggeschleudert, und nach einem Unfall torkelt das getroffene Auto
//   · Trümmer-Quader an der Unfallstelle: Schwerkraft, Aufprall, Liegenbleiben
//   · Kontakt-Listener (OnContactAdded) → Funken und Staub (Effekseer-Workflow, Block C #23)
// Das Motorrad bleibt der bestehende eigene Fahr-Controller (Tempo bis 230 km/h unverändert).
// Jolt rechnet in cm (1 m = 100 Einheiten); diese Datei rechnet in Metern und wandelt an der Grenze um.
//
// Wichtig für JoltPhysics.js (wasm-compat) – diese Punkte waren Fehlerquellen:
//   · BoxShape erwartet einen Vec3 als halbe Ausdehnung (nicht drei Zahlen).
//   · Body anlegen mit CreateBody → GetID → AddBody. CreateAndAddBody liefert hier unbrauchbare BodyIDs.
//   · Schwerkraft gilt in Einheiten/s² → im cm-System auf −981 setzen.
//   · Alles, was mit new Jolt.XXX entsteht und nicht referenzgezählt ist (Vec3, RVec3, Quat,
//     BodyCreationSettings), muss mit Jolt.destroy freigegeben werden, sonst läuft der WASM-Speicher voll.
//   · In Kontakt-Rückrufen sind die Körper gesperrt: nur Body-Methoden nutzen, nie das BodyInterface.
//   · Zeiger aus Rückrufen (Body, ContactManifold) erst mit J.wrapPointer in Objekte verwandeln.
import Jolt from 'jolt-physics/wasm-compat';

const FIXED = 1 / 120;
const K = 100;
const HOUSE_R = 115, HOUSE_R_OFF = 150, HOUSE_MAX = 160;
const DEBRIS_MAX = 36, DEBRIS_TTL = 9;
const G_STATIC = 0, G_CAR = 1, G_DEBRIS = 2, G_PLAYER = 3;

export function createPhysics() {
  const P = { ready: false, error: null };
  let J = null, jolt = null, ps = null, bi = null;
  let listener = null;              // muss am Leben bleiben, sonst verliert Jolt die JS-Rückrufe
  let tq = null, tr = null, tv = null; // wiederverwendete Temporärwerte (kein WASM-Speicherleck)
  let acc = 0, lastHouseCheck = 0;
  let houseList = null, lastCX = 1e9, lastCZ = 1e9;
  const houseIds = new Map(), housePos = new Map();
  const cars = new Map();          // Auto -> { id, thrown, rest }
  const debris = [];               // { id, ttl, s }
  let contacts = [];
  P.onContact = null;              // (x, y, z, speed) => {}   Trümmer schlagen auf
  P.onCarHit = null;               // (car, impact) => {}      Fahrer hat ein Auto getroffen

  const setQ = (yaw) => { tq.Set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)); return tq; };
  const setR = (x, y, z) => { tr.Set(x * K, y * K, z * K); return tr; };
  const setV = (x, y, z) => { tv.Set(x, y, z); return tv; };
  const yawOf = (q) => Math.atan2(2 * (q.GetW() * q.GetY() + q.GetX() * q.GetZ()), 1 - 2 * (q.GetY() * q.GetY() + q.GetX() * q.GetX()));
  const bodyKey = (id) => (id && id.GetIndexAndSequenceNumber ? id.GetIndexAndSequenceNumber() : -1);

  // Box-Shape aus halben Ausdehnungen in Metern. Der Vec3 wird sofort freigegeben (BoxShape kopiert ihn).
  function boxShape(hx, hy, hz) {
    const v = new J.Vec3(hx * K, hy * K, hz * K);
    const sh = new J.BoxShape(v, 0.05, null);
    J.destroy(v);
    return sh;
  }
  // Body anlegen wie im Jolt-Beispiel: CreateBody → GetID → AddBody; Einstellungen danach freigeben.
  // Die Shape bleibt am Leben, weil der Body eine Referenz hält (RefTarget).
  // Körper erst entfernen, dann zerstören (DestroyBody allein beschädigt den WASM-Speicher, wenn Kontakte bestehen).
  function killBody(id) { bi.RemoveBody(id); bi.DestroyBody(id); }
  function makeBody(bcs, act) {
    const body = bi.CreateBody(bcs);
    const id = body.GetID();
    bi.AddBody(id, act);
    J.destroy(bcs);
    return id;
  }

  // ── Häuser (statisch) ──
  function addHouse(h) {
    const hw = Math.max(1, (h.maxX - h.minX) / 2), hd = Math.max(1, (h.maxZ - h.minZ) / 2);
    const hh = Math.max(3, h._h || 10);
    const bcs = new J.BodyCreationSettings(boxShape(hw, hh * 0.5, hd), new J.RVec3(h.cx * K, hh * K * 0.5, h.cz * K), new J.Quat(0, 0, 0, 1), J.EMotionType_Static, G_STATIC);
    const id = makeBody(bcs, J.EActivation_DontActivate);
    houseIds.set(h.id, id); housePos.set(id, { x: h.cx, z: h.cz });
  }
  function updateHouses(cx, cz, force = false) {
    if (!houseList || !bi) return;
    if (!force && cx === lastCX && cz === lastCZ) return;
    lastCX = cx; lastCZ = cz;
    for (const h of houseList) {
      if (houseIds.has(h.id) || houseIds.size >= HOUSE_MAX) continue;
      const dx = h.cx - cx, dz = h.cz - cz;
      if (dx * dx + dz * dz > HOUSE_R * HOUSE_R) continue;
      addHouse(h);
    }
    for (const [hid, id] of [...houseIds]) {
      const p = housePos.get(id); if (!p) continue;
      const dx = p.x - cx, dz = p.z - cz;
      if (dx * dx + dz * dz > HOUSE_R_OFF * HOUSE_R_OFF) { killBody(id); houseIds.delete(hid); housePos.delete(id); }
    }
  }

  // ── Verkehrsautos: dynamische Quader (Jolt), geführt auf der Straßenlinie ──
  // Solange kein Unfall passiert: Position/Jaw werden auf die Fahrlinie gesetzt (Jolt-Transform),
  // die Längsgeschwindigkeit steht als Velocity am Körper (so treffen Trümmer-Aufpralle mit echter Wucht).
  // Nach einem Treffer (thrown) läuft das Auto frei in Jolt: es schiebt, dreht sich und kommt zur Ruhe.
  const CAR_Y = 0.95;     // Mitte des Auto-Quadern (Unterkante 0,33 m)
  function addCar(car) {
    const bcs = new J.BodyCreationSettings(boxShape(0.92, 0.62, 2.2), new J.RVec3(car.x * K, CAR_Y * K, car.z * K), new J.Quat(0, 0, 0, 1), J.EMotionType_Dynamic, G_CAR);
    bcs.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; bcs.mMassPropertiesOverride.mMass = 900;
    bcs.mGravityFactor = 0; bcs.mLinearDamping = 0.6; bcs.mAngularDamping = 2.5; bcs.mFriction = 0.5; bcs.mRestitution = 0.1;
    const id = makeBody(bcs, J.EActivation_Activate);
    cars.set(car, { id, thrown: 0, rest: 0 });
  }
  P.syncCars = (list, dt, px, pz) => {
    if (!P.ready) return;
    for (const car of list) {
      let c = cars.get(car);
      if (!c) {
        if (Math.abs(car.x - px) < 230 && Math.abs(car.z - pz) < 230) { addCar(car); c = cars.get(car); } else continue;
        if (!c) continue;
      }
      if (c.thrown > 0) {
        c.thrown -= dt; c.rest += dt;
        if (c.rest > 2.6) {
          // Auto wieder auf die Fahrlinie setzen
          c.thrown = 0; c.rest = 0;
          bi.SetPositionAndRotation(c.id, setR(car.x, CAR_Y, car.z), setQ(car.yaw), J.EActivation_Activate);
          bi.SetLinearVelocity(c.id, setV(0, 0, 0)); bi.SetAngularVelocity(c.id, setV(0, 0, 0));
        }
        continue;
      }
      c.rest = 0;
      // normaler Autoverkehr: Position + Jaw aus der Fahrlogik, Längstempo als Velocity am Körper
      bi.SetPositionAndRotation(c.id, setR(car.x, CAR_Y, car.z), setQ(car.yaw), J.EActivation_Activate);
      const f = car.speed * (car.dir >= 0 ? 1 : -1);
      bi.SetLinearVelocity(c.id, setV(Math.sin(car.yaw) * f * K, 0, Math.cos(car.yaw) * f * K));
      bi.SetAngularVelocity(c.id, setV(0, 0, 0));
    }
  };

  // Fahrer fährt gegen ein Auto (enge Rechteck-Prüfung, yaw-genau). Gibt { x, z, impact, car } zurück.
  P.carHit = (nx, nz, pvx, pvz, carsRef) => {
    let best = null;
    for (const car of carsRef) {
      const dx = nx - car.x, dz = nz - car.z;
      if (Math.abs(dx) > 4.2 || Math.abs(dz) > 4.2) continue;
      const c = Math.cos(car.yaw), s = Math.sin(car.yaw);
      const lf = dx * s + dz * c, lr = dx * c - dz * s;
      const HF = 2.45, HR = 1.15;
      const pf = HF - Math.abs(lf), pr = HR - Math.abs(lr);
      if (pf <= 0 || pr <= 0) continue;
      let ox, oz, push;
      if (pf < pr) { const sg = lf >= 0 ? 1 : -1; ox = s * sg; oz = c * sg; push = pf; }
      else { const sg = lr >= 0 ? 1 : -1; ox = c * sg; oz = -s * sg; push = pr; }
      const vn = pvx * ox + pvz * oz;
      if (!best || push > best.push) best = { push, ox, oz, vn, car };
    }
    if (!best) return null;
    const res = { x: nx + best.ox * best.push, z: nz + best.oz * best.push, impact: best.vn < 0 ? -best.vn : 0, ox: best.ox, oz: best.oz, car: best.car };
    if (P.ready) {
      const c = cars.get(best.car);
      if (c && c.thrown <= 0) {
        const impact = best.vn < 0 ? -best.vn : 0.6;
        c.thrown = 3.2; c.rest = 0;
        // Stoß: Auto fliegt in Fahrtrichtung des Bikes weiter, kippt und dreht sich
        const m = 900;
        bi.SetLinearVelocity(c.id, setV((pvx * 0.75 + best.ox * 1.5), 0, (pvz * 0.75 + best.oz * 1.5)));
        bi.AddImpulse(c.id, setV(pvx * 90, 180 + impact * 22, pvz * 90));
        const arm = 1.6;
        bi.AddAngularImpulse(c.id, setV(-best.oz * impact * m * 0.9 * arm, (Math.random() - 0.5) * impact * 120, best.ox * impact * m * 0.9 * arm));
        if (P.onCarHit) P.onCarHit(best.car, impact);
      }
    }
    return res;
  };
  // Getroffenes Auto für die Grafik (Position + Quaternion aus Jolt) oder false
  P.carBody = (car, out) => {
    const c = cars.get(car);
    if (!c || c.thrown <= 0) return false;
    const p = bi.GetPosition(c.id), q = bi.GetRotation(c.id);
    out.x = p.GetX() / K; out.y = p.GetY() / K - CAR_Y; out.z = p.GetZ() / K;
    out.qx = q.GetX(); out.qy = q.GetY(); out.qz = q.GetZ(); out.qw = q.GetW();
    out.yaw = yawOf(q);
    return true;
  };
  P.carThrown = (car) => { const c = cars.get(car); return !!(c && c.thrown > 0); };

  // ── Trümmer ──
  P.spawnDebris = (x, z, vx, vz, power) => {
    if (!P.ready) return 0;
    const n = Math.min(10, 3 + Math.round(power * 6));
    let made = 0;
    for (let i = 0; i < n && debris.length < DEBRIS_MAX; i++) {
      const r = 0.08 + Math.random() * 0.14;
      const px = x + (Math.random() - 0.5) * 0.9, pz = z + (Math.random() - 0.5) * 0.9, py = 0.35 + Math.random() * 0.8;
      const bcs = new J.BodyCreationSettings(boxShape(r, r * 0.6, r * 1.25), new J.RVec3(px * K, py * K, pz * K), new J.Quat(0, 0, 0, 1), J.EMotionType_Dynamic, G_DEBRIS);
      bcs.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; bcs.mMassPropertiesOverride.mMass = 0.5 + Math.random();
      bcs.mRestitution = 0.3; bcs.mFriction = 0.65; bcs.mLinearDamping = 0.2; bcs.mAngularDamping = 0.5;
      const id = makeBody(bcs, J.EActivation_Activate);
      const sp = 2.5 + power * 8;
      bi.SetLinearVelocity(id, setV((vx * 0.5 + (Math.random() - 0.5) * sp), (1.8 + Math.random() * sp * 0.8), (vz * 0.5 + (Math.random() - 0.5) * sp)));
      bi.SetAngularVelocity(id, setV((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16));
      debris.push({ id, ttl: DEBRIS_TTL, s: r });
      made++;
    }
    return made;
  };
  P.readDebris = (out) => {
    if (!P.ready) return 0;
    const n = Math.min(out.length, debris.length);
    for (let i = 0; i < n; i++) {
      const d = debris[i], id = d.id;
      const p = bi.GetPosition(id), q = bi.GetRotation(id);
      const o = out[i];
      o.x = p.GetX() / K; o.y = p.GetY() / K; o.z = p.GetZ() / K;
      o.qx = q.GetX(); o.qy = q.GetY(); o.qz = q.GetZ(); o.qw = q.GetW(); o.s = d.s;
    }
    return n;
  };
  P.clearDebris = () => { if (!P.ready) return; for (const d of debris) killBody(d.id); debris.length = 0; };

  // ── Takt ──
  P.step = (dt, px, pz) => {
    if (!P.ready) return;
    acc += dt;
    let steps = 0;
    while (acc >= FIXED && steps < 4) { jolt.Step(FIXED, 1); acc -= FIXED; steps++; }
    if (acc > FIXED * 4) acc = 0;
    if (contacts.length) {
      const list = contacts; contacts = [];
      for (const c of list) if (P.onContact) P.onContact(c.x, c.y, c.z, c.speed);
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.ttl -= dt;
      const p = bi.GetPosition(d.id);
      if (d.ttl <= 0 || p.GetY() < -4 * K) { killBody(d.id); debris.splice(i, 1); }
    }
    lastHouseCheck += dt;
    if (lastHouseCheck > 0.4 && houseList) {
      lastHouseCheck = 0;
      updateHouses(Math.floor(px / 80) * 80 + 40, Math.floor(pz / 80) * 80 + 40);
    }
  };
  P.refreshHouses = (x, z, force = true) => { if (P.ready) updateHouses(Math.floor(x / 80) * 80 + 40, Math.floor(z / 80) * 80 + 40, force); };
  P.setHouses = (list) => { houseList = list; };
  P.stats = () => ({ ready: P.ready, error: P.error, houses: houseIds.size, debris: debris.length, cars: cars.size, bodies: ps ? ps.GetNumBodies() : 0 });
  P.freeMem = () => (ready() ? J.JoltInterface.prototype.sGetFreeMemory() : -1);
  function ready() { return !!J; }

  P.init = () => Jolt().then((mod) => {
    J = mod;
    tq = new J.Quat(0, 0, 0, 1); tr = new J.RVec3(0, 0, 0); tv = new J.Vec3(0, 0, 0);
    const s = new J.JoltSettings();
    s.mMaxBodies = 520; s.mNumBodyMutexes = 0; s.mMaxBodyPairs = 4096; s.mMaxContactConstraints = 2048;
    const n = 5;
    const olp = new J.ObjectLayerPairFilterTable(n);
    for (let a = 0; a < n; a++) for (let b = a; b < n; b++) olp.EnableCollision(a, b);
    const bp = new J.BroadPhaseLayerInterfaceTable(n, n);
    for (let i = 0; i < n; i++) { const bl = new J.BroadPhaseLayer(i); bp.MapObjectToBroadPhaseLayer(i, bl); J.destroy(bl); }
    s.mObjectLayerPairFilter = olp; s.mBroadPhaseLayerInterface = bp;
    s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, n, olp, n);
    jolt = new J.JoltInterface(s);
    J.destroy(s);
    ps = jolt.GetPhysicsSystem();
    bi = ps.GetBodyInterface();
    // Jolt rechnet mit 9,81 Einheiten/s². Diese Datei arbeitet in cm (1 m = 100 Einheiten) → 981 cm/s².
    ps.SetGravity(setV(0, -9.81 * K, 0));
    // Boden (statisch)
    {
      const bcs = new J.BodyCreationSettings(boxShape(900, 0.5, 900), new J.RVec3(0, -0.5 * K, 0), new J.Quat(0, 0, 0, 1), J.EMotionType_Static, G_STATIC);
      makeBody(bcs, J.EActivation_DontActivate);
    }
    // Kontakt-Listener: jeder starke Kontakt von Trümmern (Boden, Auto, anderem Trümmer) wird zu einem Funken-Ereignis
    const cl = new J.ContactListenerJS();
    listener = cl;
    cl.OnContactValidate = () => J.ValidateResult_AcceptAllContactsForThisBodyPair;
    cl.OnContactAdded = (b1, b2, m) => {
      if (contacts.length > 24) return;
      const body1 = J.wrapPointer(b1, J.Body), body2 = J.wrapPointer(b2, J.Body);
      const k1 = bodyKey(body1.GetID()), k2 = bodyKey(body2.GetID());
      const d1 = debris.find((q) => bodyKey(q.id) === k1);
      const d = d1 || debris.find((q) => bodyKey(q.id) === k2);
      if (!d) return;
      // In Kontakt-Rückrufen sind alle Körper gesperrt: nur Body-Methoden nutzen (kein BodyInterface).
      const bd = d1 ? body1 : body2;
      const lv = bd.GetLinearVelocity();
      const speed = Math.hypot(lv.GetX(), lv.GetY(), lv.GetZ()) / K;
      if (speed < 2.4) return;
      let x = 0, y = 0.2, z = 0;
      try { const man = J.wrapPointer(m, J.ContactManifold); const p = man.GetWorldSpaceContactPointOn1(0); x = p.GetX() / K; y = p.GetY() / K; z = p.GetZ() / K; } catch { /* ohne Punkt: nur Tempo */ }
      contacts.push({ x, y, z, speed });
    };
    cl.OnContactPersisted = () => {};
    cl.OnContactRemoved = () => {};
    ps.SetContactListener(cl);
    P.ready = true;
    ps.OptimizeBroadPhase();
    if (houseList) updateHouses(lastCX === 1e9 ? 0 : lastCX, lastCZ === 1e9 ? 0 : lastCZ, true);
  }).catch((e) => { P.error = String(e && e.message ? e.message : e); });
  return P;
}
