// Oberpfalz Ride – zeichnet die große Stadtkarte von Neumarkt i.d.OPf. in Draufsicht (Canvas 2D).
// Grundlage: world.roads, world.blds, world.areas, world.pois (OpenStreetMap, ODbL 1.0).
export const MAP_SPOT_COL = { courier: '#e0a23a', race: '#8fb8ff', speed: '#e07a63' };
const AREA_FILL = {
  park: '#2f4a2a', forest: '#294222', green: '#33502c', sport: '#3d5236', cemetery: '#3a4536',
  field: '#38432f', parking: '#31363c', water: '#223d57',
};
const SHORT_NAME = {
  'Museum für historische Maybach-Fahrzeuge': 'Maybach-Museum',
  'Altstadtpassage/ Rathaus III': 'Rathaus III',
  'Neumarkter Brauereimuseum': 'Brauereimuseum',
  'Stadtbibliothek Neumarkt': 'Stadtbibliothek',
  'Finanzamt Neumarkt': 'Finanzamt',
};

export function drawCityMap(g, W, H, world, player, spawn) {
  const EXT = 640;
  const s = W / (EXT * 2);
  const X = (x) => (x + EXT) * s;
  const Z = (z) => (z + EXT) * s;
  const poly = (p) => { g.beginPath(); for (let i = 0; i < p.length; i++) { const x = X(p[i][0]), y = Z(p[i][1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
  const line = (p) => { g.beginPath(); for (let i = 0; i < p.length; i++) { const x = X(p[i][0]), y = Z(p[i][1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } };
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  // Land
  g.fillStyle = '#151b16';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#1e2420';
  g.fillRect(X(-630), Z(-630), 1260 * s, 1260 * s);
  // Parks, Wasser, Sport, Parkplätze
  for (const a of world.areas) {
    g.fillStyle = AREA_FILL[a.k] || '#33502c';
    poly(a.p); g.fill();
  }
  // Wasserlinien (Kanal, Bäche)
  g.lineCap = 'round';
  g.strokeStyle = '#223d57';
  for (const w of world.waters) {
    g.lineWidth = Math.max(2, (w.k === 'canal' ? 11 : w.k === 'river' ? 16 : 4) * s);
    line(w.p); g.stroke();
  }
  // Bahnlinien
  g.strokeStyle = '#3d4147';
  g.lineWidth = Math.max(1.5, 3 * s);
  for (const r of world.rails) { line(r); g.stroke(); }
  // Häuser
  for (const b of world.blds) {
    const special = b.k === 'church' || b.k === 'tower' || b.k === 'town';
    const fam = world.landmarks.includes(b);
    g.fillStyle = b.k === 'town' ? '#e0a23a' : special ? '#a8874f' : fam ? '#c99a4a' : '#4b525c';
    poly(b.p); g.fill();
  }
  // Straßen: erst dunkler Rand, dann Belag
  g.lineCap = 'round';
  for (const pass of [0, 1]) {
    for (const rd of world.roads) {
      if (pass === 0) {
        if (rd.c > 2) continue;
        g.strokeStyle = '#14181c';
        g.lineWidth = (rd.w + 2.6) * s;
      } else {
        g.strokeStyle = rd.c === 1 ? '#8b949f' : rd.c === 2 ? '#757d88' : rd.c === 3 ? '#6a655a' : '#4f565f';
        g.lineWidth = Math.max(1.2, rd.w * s);
      }
      line(rd.p); g.stroke();
    }
  }
  // Straßennamen: die längsten Straßen der Stadt
  {
    const byName = new Map();
    for (const rd of world.roads) {
      if (!rd.n) continue;
      let total = 0, best = null;
      for (let i = 1; i < rd.p.length; i++) {
        const a = rd.p[i - 1], b = rd.p[i];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        total += l;
        if (!best || l > best.l) best = { l, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
      }
      const cur = byName.get(rd.n);
      if (!cur) byName.set(rd.n, { total, best, c: rd.c });
      else { cur.total += total; if (best && best.l > cur.best.l) cur.best = best; if (rd.c < cur.c) cur.c = rd.c; }
    }
    const list = [...byName.entries()].map(([n, v]) => ({ n, ...v })).sort((a, b) => b.total - a.total).slice(0, 26);
    g.font = '600 17px system-ui, sans-serif';
    for (const r of list) {
      let ang = r.best.ang;
      if (ang > Math.PI / 2) ang -= Math.PI;
      if (ang < -Math.PI / 2) ang += Math.PI;
      g.save();
      g.translate(X(r.best.x), Z(r.best.z));
      g.rotate(ang);
      g.lineWidth = 5; g.strokeStyle = 'rgba(15,19,22,0.92)';
      g.strokeText(r.n, 0, 0);
      g.fillStyle = '#e8e6df';
      g.fillText(r.n, 0, 0);
      g.restore();
    }
  }
  // Viertel
  g.font = '800 30px system-ui, sans-serif';
  g.fillStyle = 'rgba(236,235,231,0.20)';
  g.fillText('ALTSTADT', X(-250), Z(-470));
  g.fillText('BAHNHOFSVIERTEL', X(-40), Z(140));
  g.fillText('HOLZHEIM', X(455), Z(40));
  g.fillText('WOFFENBACH', X(-470), Z(40));
  g.fillText('SÜDVIERTEL', X(0), Z(490));
  // Wiedererkennungspunkte
  g.font = '700 17px system-ui, sans-serif';
  const labeled = new Set();
  for (const b of world.landmarks) {
    const label = SHORT_NAME[b.n] || b.n;
    if (labeled.has(label)) continue;
    labeled.add(label);
    const tx = X(b.cx), ty = Z(b.cz) - 22;
    g.lineWidth = 5; g.strokeStyle = 'rgba(12,15,17,0.92)';
    g.strokeText(label, tx, ty);
    g.fillStyle = '#f2c97a';
    g.fillText(label, tx, ty);
  }
  for (const p of world.pois) {
    if (p.k !== 'bahnhof') continue;
    const tx = X(p.x), ty = Z(p.z) + 22;
    g.lineWidth = 5; g.strokeStyle = 'rgba(12,15,17,0.92)';
    g.strokeText('Bahnhof Neumarkt (Oberpf)', tx, ty);
    g.fillStyle = '#bcd3ea';
    g.fillText('Bahnhof Neumarkt (Oberpf)', tx, ty);
  }
  // Energiezellen
  g.fillStyle = '#f2c97a';
  for (const p of world.pickups) {
    if (p.collected) continue;
    g.beginPath(); g.arc(X(p.x), Z(p.z), 4.2, 0, Math.PI * 2); g.fill();
  }
  // Auftragsorte
  for (const sp of world.missionSpots) {
    const col = MAP_SPOT_COL[sp.type] || '#e0a23a';
    g.strokeStyle = col;
    g.lineWidth = 4;
    g.beginPath(); g.arc(X(sp.x), Z(sp.z), 11, 0, Math.PI * 2); g.stroke();
    g.fillStyle = col;
    g.beginPath(); g.arc(X(sp.x), Z(sp.z), 3.8, 0, Math.PI * 2); g.fill();
  }
  // Start: Schützenstraße 8
  g.strokeStyle = 'rgba(242,201,122,0.95)';
  g.lineWidth = 3;
  g.setLineDash([6, 5]);
  g.beginPath(); g.arc(X(spawn.x), Z(spawn.z), 20, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.font = '700 19px system-ui, sans-serif';
  const startLabel = 'Start: Schützenstraße 8';
  const tw = g.measureText(startLabel).width;
  const sx = X(spawn.x) + 26, sz = Z(spawn.z) + 2;
  g.textAlign = 'left';
  g.fillStyle = 'rgba(17,18,20,0.9)';
  g.fillRect(sx - 8, sz - 18, tw + 16, 36);
  g.strokeStyle = 'rgba(224,162,58,0.7)';
  g.lineWidth = 1.5;
  g.strokeRect(sx - 8, sz - 18, tw + 16, 36);
  g.fillStyle = '#f2c97a';
  g.fillText(startLabel, sx, sz + 1);
  g.textAlign = 'center';
  // Spieler
  g.save();
  g.translate(X(player.x), Z(player.z));
  g.rotate(Math.PI - player.yaw);
  g.fillStyle = 'rgba(17,18,20,0.65)';
  g.beginPath(); g.arc(0, 0, 19, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.6)';
  g.lineWidth = 2.5;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(0, -14); g.lineTo(9.5, 10); g.lineTo(0, 5.5); g.lineTo(-9.5, 10); g.closePath(); g.fill();
  g.restore();
  // Nordpfeil
  g.fillStyle = 'rgba(17,18,20,0.85)';
  g.fillRect(W - 72, 18, 50, 78);
  g.fillStyle = '#ecebe7';
  g.font = '800 26px system-ui, sans-serif';
  g.fillText('N', W - 47, 40);
  g.beginPath();
  g.moveTo(W - 47, 56); g.lineTo(W - 36, 80); g.lineTo(W - 58, 80);
  g.closePath(); g.fill();
  // Maßstab
  g.fillStyle = 'rgba(236,235,231,0.9)';
  g.font = '700 18px system-ui, sans-serif';
  g.fillText('200 m', 20 + 100 * s, H - 38);
  g.fillRect(20, H - 30, 200 * s, 4);
}
