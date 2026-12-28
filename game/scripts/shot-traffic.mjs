// Prüf-Shots für echte Ampeln, Luftbild-Minimap und Karte: node game/scripts/shot-traffic.mjs
// SHOT_ONLY=12-ampel-echt,15-ring-ampel wählt einzelne Bilder. SHOT_URL überschreibt die Adresse.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/tmp/pw/');
const { chromium } = require('playwright');
const ROOT = '/workspace/chats/d10361718c120b9c82987fa0/';
const outDir = `${ROOT}shots-eval`;
fs.mkdirSync(outDir, { recursive: true });
const url = process.env.SHOT_URL || 'http://127.0.0.1:3000/?q=mid';
const only = process.env.SHOT_ONLY ? process.env.SHOT_ONLY.split(',') : null;

// Systembibliotheken des Browsers liegen (ohne root) in /tmp/syslibs (tools/fetch-chromium-libs.cjs)
const LD = '/tmp/syslibs/root/usr/lib/x86_64-linux-gnu:/tmp/syslibs/root/lib/x86_64-linux-gnu:/tmp/syslibs/root/usr/lib';
const browser = await chromium.launch({ env: { ...process.env, LD_LIBRARY_PATH: LD, FONTCONFIG_FILE: '/tmp/syslibs/fonts.conf' }, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__game && window.__game.state().frame > 1, null, { timeout: 240000, polling: 1000 });
  await page.evaluate(() => { window.__game.renderer.setAnimationLoop(null); });
  const shot = async (name) => { await page.waitForTimeout(300); await page.evaluate(() => window.__game.render()); await page.screenshot({ path: `${outDir}/${name}.png`, timeout: 60000 }); console.log('shot', name); };
  const place = async (x, z, yaw) => { await page.evaluate(([x, z, yaw]) => { const g = window.__game; g.teleport(x, z, yaw); g.step(60); const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }, [x, z, yaw]); };
  // [Name, Atmo, x, z, Spieler-Blick, Extra]
  const shots = [
    ['10-minimap-luftbild', 'tag', 0, 0, 2.69, null],
    ['11-stadtkarte-luftbild', 'tag', 0, 0, 2.69, 'map'],
    // Blickrichtung: vorwärts = (sin yaw, -cos yaw); yaw 0 = Norden, -π/2 = Westen, +π/2 = Osten
    ['12-ampel-echt', 'tag', -57.3, -134.0, 0.0, null],            // Gartenstraße Richtung Norden (OSM-Ampel)
    ['13-ampel-nah', 'tag', -57.6, -141.5, 0.05, null],
    ['14-vorfahrt', 'tag', 12.2, 135.5, -1.10, null],              // Vorfahrt gewähren (OSM give_way an der Schützenstraße)
    ['15-ring-ampel', 'tag', -34, -158.6, -1.5708, null],          // Ringstraße Richtung Westen zur Kreuzung
    ['16-ring-ampel-nah', 'tag', -80.0, -160.5, 1.5708, null],     // Ringstraße Richtung Osten zur Kreuzung
  ];
  await page.evaluate(() => { const g = window.__game; if (g.state().mode === 'title') g.start(); g.setAtmo('tag'); });
  for (const [name, atmo, x, z, yaw, extra] of shots) {
    if (only && !only.includes(name)) continue;
    await page.evaluate((m) => window.__game.setAtmo(m), atmo);
    await place(x, z, yaw);
    if (extra === 'map') { await page.evaluate(() => window.__game.openMap()); await page.waitForTimeout(700); await shot(name); await page.evaluate(() => window.__game.closeMap()); continue; }
    await shot(name);
  }
  const info = await page.evaluate(() => { const g = window.__game; const a = g.world.layoutAudit(); return { state: g.state().mode, ampeln: g.world.propStats.ampeln, vorfahrt: g.world.propStats.vorfahrt, violations: a.violations.length }; });
  console.log('info', JSON.stringify(info));
} finally { await browser.close(); }
if (errors.length) console.log('errors:', errors.slice(0, 8).join(' | '));
