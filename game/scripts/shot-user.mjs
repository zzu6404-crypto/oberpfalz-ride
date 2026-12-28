// Screenshots für den Nutzer: Schützenstraße 8, Neuer Markt, Müller (headless, Software-WebGL).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/tmp/pw/');
const { chromium } = require('playwright');
const ROOT = '/workspace/chats/d10361718c120b9c82987fa0/';
const outDir = `${ROOT}shots-eval`;
fs.mkdirSync(outDir, { recursive: true });
const url = process.env.SHOT_URL || 'http://127.0.0.1:3000/?q=mid';
const only = process.env.SHOT_ONLY ? process.env.SHOT_ONLY.split(',') : null;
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
  const shot = async (name) => { await page.waitForTimeout(300); await page.evaluate(() => window.__game.render()); await page.screenshot({ path: `${outDir}/${name}.png`, timeout: 90000 }); console.log('shot', name); };
  const place = async (x, z, yaw) => { await page.evaluate(([x, z, yaw]) => { const g = window.__game; g.teleport(x, z, yaw); g.step(60); const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }, [x, z, yaw]); };
  // Blickrichtung: vorwärts = (sin yaw, -cos yaw); 0 = Norden, π = Süden, +π/2 = Osten, -π/2 = Westen
  const shots = [
    ['20-schuetzenstrasse8', 'tag', 5.5, 3.1, 2.69],       // Startblick vor dem rosa Haus Schützenstraße 8
    ['21-neuer-markt-a', 'tag', -14, -790, 1.0],           // Neuer Markt, Blick nach Ost-Nordost
    ['22-neuer-markt-b', 'tag', -24, -780, 1.35],          // Neuer Markt, Blick vom Westrand nach Osten
    ['23-neuer-markt-c', 'tag', -6, -787, -1.35],          // Neuer Markt, Blick nach West-Südwest
    ['24-mueller-nah', 'tag', 152, -233, 1.45],            // Müller, Obere Marktstraße 51
  ];
  await page.evaluate(() => { const g = window.__game; if (g.state().mode === 'title') g.start(); });
  for (const [name, atmo, x, z, yaw] of shots) {
    if (only && !only.includes(name)) continue;
    await page.evaluate((m) => window.__game.setAtmo(m), atmo);
    await place(x, z, yaw);
    await shot(name);
  }
  const st = await page.evaluate(() => { const s = window.__game.state(); return { address: s.address, district: s.district, atmo: s.atmo, look: s.look }; });
  console.log('info', JSON.stringify(st));
} finally { await browser.close(); }
if (errors.length) console.log('errors:', errors.slice(0, 8).join(' | '));
