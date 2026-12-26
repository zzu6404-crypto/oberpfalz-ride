// Oberpfalz Ride – zeichnet die große Stadtkarte in Draufsicht (Canvas 2D).
// Zeigt Blöcke, Straßen mit Namen, Viertel, Wahrzeichen, Aufträge, Energiezellen und den Start.
export const MAP_SPOT_COL = { courier: '#e0a23a', race: '#8fb8ff', speed: '#e07a63' };

export function drawCityMap(g, W, H, world, player, spawn, streetsV, streetsH) {
  const EXT = 690;
  const s = W / (EXT * 2);
  const X = (x) => (x + EXT) * s;
  const Z = (z) => (z + EXT) * s;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  // Land
  g.fillStyle = '#161c17';
  g.fillRect(0, 0, W, H);
  // Donau
  g.fillStyle = '#223d57';
  g.fillRect(0, Z(639), W, H - Z(639));
  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 4; i++) g.fillRect(0, Z(647 + i * 10), W, 1.5);
  // Stadtblöcke
  const FILL = { old: '#4a3f30', city: '#333a44', naab: '#353c31', weiden: '#2c3d4c', harbor: '#3b424b', park: '#2f4a2a', mc: '#356030', plaza: '#5a4a30' };
  const bw = 70 * s;
  for (const b of world.blocks) {
    g.fillStyle = FILL[b.kind] || '#333a44';
    g.fillRect(X(b.cx - 35), Z(b.cz - 35), bw, bw);
    if (b.kind === 'mc') {
      g.fillStyle = 'rgba(255,255,255,0.10)';
      for (let k = 0; k < 7; k++) {
        const ox = ((k * 37 + b.bi * 19) % 48) - 24, oz = ((k * 53 + b.bj * 23) % 48) - 24;
        g.fillRect(X(b.cx + ox) - 4, Z(b.cz + oz) - 4, 8, 8);
      }
    }
    if (b.kind === 'plaza') {
      g.strokeStyle = '#e0a23a';
      g.lineWidth = 4;
      g.beginPath(); g.arc(X(b.cx), Z(b.cz), 14, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e0a23a';
      g.beginPath(); g.arc(X(b.cx), Z(b.cz), 5, 0, Math.PI * 2); g.fill();
    }
  }
  // Straßen
  const rw = 18 * s;
  g.fillStyle = '#59616c';
  for (const rc of world.roadCenters) {
    g.fillRect(X(rc) - rw / 2, Z(-639), rw, Z(639) - Z(-639));
    g.fillRect(X(-639), Z(rc) - rw / 2, X(639) - X(-639), rw);
  }
  g.strokeStyle = 'rgba(236,235,231,0.22)';
  g.lineWidth = 1;
  g.setLineDash([6, 7]);
  for (const rc of world.roadCenters) {
    g.beginPath(); g.moveTo(X(rc), Z(-639)); g.lineTo(X(rc), Z(639)); g.stroke();
    g.beginPath(); g.moveTo(X(-639), Z(rc)); g.lineTo(X(639), Z(rc)); g.stroke();
  }
  g.setLineDash([]);
  // Straßennamen
  g.font = '700 22px system-ui, sans-serif';
  for (let i = 0; i < streetsV.length; i++) {
    g.save();
    g.translate(X(world.roadCenters[i]), Z(-420));
    g.rotate(-Math.PI / 2);
    g.strokeStyle = 'rgba(15,18,16,0.9)'; g.lineWidth = 6; g.strokeText(streetsV[i], 0, 0);
    g.fillStyle = '#f0eee8'; g.fillText(streetsV[i], 0, 0);
    g.restore();
  }
  for (let j = 0; j < streetsH.length; j++) {
    g.strokeStyle = 'rgba(15,18,16,0.9)'; g.lineWidth = 6; g.strokeText(streetsH[j], X(-430), Z(world.roadCenters[j]));
    g.fillStyle = '#f0eee8'; g.fillText(streetsH[j], X(-430), Z(world.roadCenters[j]));
  }
  // Viertel
  g.font = '800 30px system-ui, sans-serif';
  g.fillStyle = 'rgba(236,235,231,0.22)';
  g.fillText('REGENSBURG ALTSTADT', X(0), Z(0));
  g.fillText('WEIDEN', X(450), Z(-360));
  g.fillText('AMBERG', X(-450), Z(-360));
  g.fillText('NAABPARK', X(450), Z(60));
  g.fillText('DONAU-HAFEN', X(0), Z(405));
  g.fillText('STADTVIERTEL', X(-450), Z(60));
  g.font = '600 24px system-ui, sans-serif';
  g.fillStyle = 'rgba(190,214,238,0.8)';
  g.fillText('Donau', X(0), Z(664));
  // Wahrzeichen
  g.font = '700 21px system-ui, sans-serif';
  for (const b of world.blocks) {
    if (b.kind === 'plaza') { g.fillStyle = '#f2c97a'; g.fillText('Dom', X(b.cx), Z(b.cz - 52)); }
    else if (b.kind === 'mc') { g.fillStyle = '#b6e0a6'; g.fillText('Minecraft', X(b.cx), Z(b.cz - 48)); }
  }
  // Energiezellen
  g.fillStyle = '#f2c97a';
  for (const p of world.pickups) {
    if (p.collected) continue;
    g.beginPath(); g.arc(X(p.x), Z(p.z), 4.4, 0, Math.PI * 2); g.fill();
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
  g.font = '700 20px system-ui, sans-serif';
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
