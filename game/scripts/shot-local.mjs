// Lokale Screenshot-Hilfe (SwiftShader, ohne Cloud-Browser): node game/scripts/shot-local.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/tmp/pw/');
const { chromium } = require('playwright');

const ROOT = '/workspace/chats/d10361718c120b9c82987fa0/';
const outDir = `${ROOT}shots-eval`;
fs.mkdirSync(outDir, { recursive: true });
const url = process.env.SHOT_URL || 'http://127.0.0.1:3000/?q=high';
const only = process.env.SHOT_ONLY ? process.env.SHOT_ONLY.split(',') : null;

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__game && window.__game.state().frame > 1, null, { timeout: 180000 });
  await page.evaluate(() => { window.__game.renderer.setAnimationLoop(null); });
  const shots = [
    ['01-abend-start', 'abend', 5.5, 3.1, 2.69],
    ['02-altstadt-tag', 'tag', -16, -596, 0.25],
    ['03-nacht-altstadt', 'nacht', -16, -596, 0.25],
  ];
  for (const [name, atmo, x, z, yaw] of shots) {
    if (only && !only.includes(name)) continue;
    const t0 = Date.now();
    await page.evaluate(([atmo, x, z, yaw]) => {
      const g = window.__game;
      if (g.state().mode === 'title') g.start();
      g.setAtmo(atmo);
      g.teleport(x, z, yaw);
      g.step(90);
      const t = document.getElementById('toasts');
      if (t) t.innerHTML = '';
      g.render();
    }, [atmo, x, z, yaw]);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__game.render());
    await page.screenshot({ path: `${outDir}/${name}.png`, timeout: 60000 });
    console.log('shot', name, (Date.now() - t0) + 'ms');
  }
  const info = await page.evaluate(() => {
    const g = window.__game;
    return { lod: g.world.lodStats(), chunks: g.world.streamStats(), info: g.renderer.info.render };
  });
  console.log('info', JSON.stringify(info));
} finally {
  await browser.close();
}
if (errors.length) console.log('errors:', errors.slice(0, 8).join(' | '));
