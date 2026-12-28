// Prüft das Titelbild aus Blender (Desktop + Handy) und den Start ins Spiel.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/tmp/pw/');
const { chromium } = require('playwright');
const ROOT = '/workspace/chats/d10361718c120b9c82987fa0/';
const outDir = `${ROOT}fotos`;
fs.mkdirSync(outDir, { recursive: true });
const url = process.env.SHOT_URL || 'http://127.0.0.1:3000/?q=mid';
const LD = '/tmp/syslibs/root/usr/lib/x86_64-linux-gnu:/tmp/syslibs/root/lib/x86_64-linux-gnu:/tmp/syslibs/root/usr/lib';
const browser = await chromium.launch({
  env: { ...process.env, LD_LIBRARY_PATH: LD, FONTCONFIG_FILE: '/tmp/syslibs/fonts.conf' },
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'],
});
const errors = [];
try {
  for (const [name, w, h] of [['5.6.0-titel-desktop', 1280, 720], ['5.6.0-titel-handy', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
    await page.waitForFunction(() => window.__game && window.__game.state().frame > 1, null, { timeout: 300000, polling: 1000 });
    await page.waitForFunction(() => document.getElementById('titleLoading')?.classList.contains('hidden'), null, { timeout: 120000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__game.render());
    const bg = await page.evaluate(() => {
      const t = document.getElementById('title');
      const img = getComputedStyle(t).backgroundImage;
      return { hasTitel: img.includes('titel'), layers: img.split('url(').length - 1 };
    });
    console.log('titel', name, JSON.stringify(bg));
    await page.screenshot({ path: `${outDir}/${name}.png`, timeout: 90000 });
    if (name === '5.6.0-titel-desktop') {
      await page.click('#btnStart');
      await page.evaluate(() => { const g = window.__game; g.step(90); g.render(); });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${outDir}/5.6.0-nach-start.png`, timeout: 90000 });
      console.log('state', JSON.stringify(await page.evaluate(() => {
        const s = window.__game.state();
        const t = document.getElementById('title');
        return { mode: s.mode, address: s.address, frame: s.frame, titleHidden: t.classList.contains('hidden') || getComputedStyle(t).display === 'none' };
      })));
    }
    await page.close();
  }
} finally { await browser.close(); }
console.log('errors:', errors.slice(0, 8).join(' | ') || 'none');
