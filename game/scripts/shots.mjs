// Erzeugt die README-Screenshots aus dem echten Spiel (headless Chromium, SwiftShader).
// Läuft in GitHub Actions nach `npm run build`.
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';

const ROOT = new URL('../../', import.meta.url).pathname;
fs.mkdirSync(`${ROOT}game/test-shots`, { recursive: true });
fs.mkdirSync(`${ROOT}docs`, { recursive: true });

const srv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  cwd: `${ROOT}game`, stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 2500));

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:4173/?q=high', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__game && window.__game.state().frame > 2, null, { timeout: 120000 });
  // Echte Orte in Neumarkt: Start an der Schützenstraße 8, Altstadt an der Unteren Marktstraße
  const shots = [
    ['01-abend-schuetzenstrasse', 'abend', 5.5, 3.1, 2.69],
    ['02-altstadt-tag', 'tag', -16, -596, 0.25],
    ['03-nacht-altstadt', 'nacht', -16, -596, 0.25],
  ];
  for (const [name, atmo, x, z, yaw] of shots) {
    await page.evaluate(([atmo, x, z, yaw]) => {
      const g = window.__game;
      if (g.state().mode === 'title') g.start();
      g.setAtmo(atmo);
      g.teleport(x, z, yaw);
      g.step(90);
      // Kurzlebige Hinweise (Toasts) nicht mit aufs Bild nehmen
      const t = document.getElementById('toasts');
      if (t) t.innerHTML = '';
      g.render();
    }, [atmo, x, z, yaw]);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${ROOT}game/test-shots/${name}.png` });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${ROOT}game/test-shots/${name}.png`,
      '-vf', 'scale=720:-2', '-q:v', '10', `${ROOT}docs/${name}.jpg`]);
    console.log('shot', name);
  }
} finally {
  await browser.close();
  srv.kill();
}
if (errors.length) console.log('errors:', errors.slice(0, 5).join(' | '));
