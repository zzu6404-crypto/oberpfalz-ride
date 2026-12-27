// Oberpfalz Ride – Recast-Navigation (Recast-Navigation-Konzept, Block C #27).
// Aus den echten Straßenflächen wird ein NavMesh gebaut. Autos fragen die Route ab
// (computePath) statt nur einer linearen Straßenlinie zu folgen; blockierte Abschnitte
// (Unfall, Spieler, Trümmer) bekommen eine Umfahrung über die NavMesh-Punkte.
// recast-navigation 0.44 (MIT, isaac-mason/recast-navigation-js – JS/WASM-Port von Recast & Detour).
import { init, NavMeshQuery } from 'recast-navigation';
import { generateSoloNavMesh } from '@recast-navigation/generators';

// routes: [{ pts: [[x,z]...], w: Straßenbreite }] – alle Straßen der Stadt
// Gibt { ready, path(fx,fz,tx,tz), nearest(x, z), stats(), error, destroy() } zurück.
// Geprüft (Node, recast-navigation 0.44): cs 2 / ch 1, indoor-Einstellungen (walkableRadius 2,
// walkableHeight 1, walkableClimb 0.5) – andere Werte liefern im WASM-Build "Failed to create
// Detour navmesh data" oder Memory-Fehler. Die Dreiecks-Wicklung muss (v, v+1, v+2 / v, v+2, v+3)
// sein, sonst wird kein einziger Straßenstreifen als begehbarer erkannt.
export function createNav(routes) {
  const api = { ready: false, error: null, path: null, nearest: null, stats: () => ({ ready: false }), destroy: () => {} };
  const positions = [], indices = [];
  let v = 0, used = 0;
  for (const r of routes) {
    const pts = r.pts, w = Math.max(4, r.w || 8);
    let any = false;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 4) continue;
      const nx = (-(bz - az) / len) * (w / 2 + 0.4), nz = ((bx - ax) / len) * (w / 2 + 0.4);
      const y = 0.05;
      positions.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz);
      indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
      v += 4; any = true;
    }
    if (any) used++;
  }
  if (v === 0) { api.error = 'keine Straßen'; return api; }
  init().then(() => {
    let res = null;
    try {
      res = generateSoloNavMesh(positions, indices, { cs: 2, ch: 1, tileSize: 0 });
    } catch (e) { api.error = 'NavMesh: ' + (e && e.message ? e.message : e); return; }
    if (!res || !res.success || !res.navMesh) { api.error = (res && res.error) || 'NavMesh fehlgeschlagen'; return; }
    const navMesh = res.navMesh;
    const query = new NavMeshQuery(navMesh);
    const half = { x: 6, y: 3, z: 6 };
    const poly = (x, z) => {
      const r = query.findNearestPoly({ x, y: 0.05, z }, half);
      return r.success && r.nearestRef ? r : null;
    };
    api.ready = true;
    api.nearest = (x, z) => { const r = poly(x, z); return r && r.nearestPoint ? { x: r.nearestPoint.x, z: r.nearestPoint.z } : null; };
    // Kürzester Weg auf dem Straßennetz: von (fx,fz) nach (tx,tz). Gibt [[x,z]...] oder null.
    api.path = (fx, fz, tx, tz) => {
      const a = poly(fx, fz), b = poly(tx, tz);
      if (!a || !b) return null;
      const r = query.computePath(a.nearestPoint, b.nearestPoint, { halfExtents: half });
      if (!r.success || !r.path || r.path.length < 2) return null;
      return r.path.map((p) => [p.x, p.z]);
    };
    api.stats = () => ({ ready: true, verts: v, tris: v / 2, roads: used });
    api.destroy = () => { try { query.destroy(); navMesh.destroy(); } catch { /* schon entsorgt */ } };
  }).catch((e) => { api.error = String(e && e.message ? e.message : e); });
  return api;
}
