// Prüfung Insel + Meer + Karten-Teleport (headless, Software-WebGL): node game/scripts/shot-insel.mjs
// SHOT_ONLY=30-insel-west,32-meer wählt einzelne Bilder. SHOT_URL überschreibt die Adresse.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/tmp/pw/');
const { chromium } = require('playwright');
const ROOT = '/workspace/chats/d10361718c120b9c82987fa0/';
const outDir = `${ROOT}shots-eval`;
fs.mkdirSync(outDir, { recursive: true });
const url = process.env.SHOT_URL || 'http://127.0.0.1:3000/?q=mid&look=echt';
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
  await page.evaluate(() => { const g = window.__game; if (g.state().mode === 'title') g.start(); g.setAtmo('tag'); });

  // 1) Küste von innen: Westrand und Südrand, Blick nach draußen
  if (!only || only.includes('30-insel-west')) { await place(-584, -200, -1.5708); await shot('30-insel-west'); }
  if (!only || only.includes('31-strand')) {
    await place(-600, -200, -1.5708); await page.evaluate(() => { const g = window.__game; g.setCam ? g.setCam(0) : 0; }); await shot('31-strand');
  }

  if (!only || only.includes('32-insel-ost')) { await place(624, -100, 1.5708); await shot('32-insel-ost'); }

  // 2) Im Meer (hinter dem Strand) und Fahrt gegen die unsichtbare Wand
  if (!only || only.includes('33-meer')) {
    await place(-648, -200, -1.5708); await shot('33-meer');
    const coast = await page.evaluate(() => {
      const g = window.__game;
      g.teleport(-596, -200, -1.5708); g.step(5);
      g.press('KeyW'); g.step(240); g.release('KeyW');
      const s = g.state();
      return { x: +s.x.toFixed(1), z: +s.z.toFixed(1), y: +s.y.toFixed(2), grounded: s.grounded };
    });
    console.log('fahrt-ins-meer', JSON.stringify(coast));
    const drive = await page.evaluate(() => {
      const g = window.__game;
      g.teleport(-640, -200, -1.5708); g.step(5);
      g.press('KeyW'); g.step(1500); g.release('KeyW');
      const s = g.state();
      return { x: +s.x.toFixed(1), z: +s.z.toFixed(1), y: +s.y.toFixed(2), grounded: s.grounded, crashes: s.crashes };
    });
    console.log('fahrt-west', JSON.stringify(drive));
    await page.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; });
    await shot('34-meer-wand');
  }

  // 3) Kartenklick: Müller (172, -232) auf der großen Karte anklicken
  if (!only || only.includes('35-karte') || only.includes('36-teleport')) {
    await place(0, 0, 2.69);
    const r = await page.evaluate(() => {
      const g = window.__game; g.openMap();
      const c = document.getElementById('mapCanvas'); const b = c.getBoundingClientRect();
      return { left: b.left, top: b.top, w: b.width, h: b.height };
    });
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__game.render());
    if (!only || only.includes('35-karte')) await shot('35-karte');
    const u = (172 + 640) / 1280, v = (-232 + 640) / 1280;
    await page.mouse.click(r.left + u * r.w, r.top + v * r.h);
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => { const g = window.__game; g.step(30); const s = g.state(); const t = document.getElementById('toasts'); const toastText = t ? t.innerText.trim() : ''; if (t) t.innerHTML = ''; return { x: +s.x.toFixed(1), z: +s.z.toFixed(1), y: +s.y.toFixed(2), mapOpen: s.mapOpen, mode: s.mode, address: s.address, toast: toastText }; });
    console.log('teleport', JSON.stringify(st));
    if (!only || only.includes('36-teleport')) await shot('36-teleport');
  }

  // 4) Klick auf den Kartenrand (Meer-Ecke) → wird auf die Wand begrenzt
  if (!only || only.includes('37-klick-rand')) {
    const r = await page.evaluate(() => { const g = window.__game; g.teleport(0, 0, 2.69); g.step(5); g.openMap(); const c = document.getElementById('mapCanvas'); const b = c.getBoundingClientRect(); return { left: b.left, top: b.top, w: b.width, h: b.height }; });
    await page.waitForTimeout(400);
    await page.mouse.click(r.left + 0.999 * r.w, r.top + 0.999 * r.h);
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => { const g = window.__game; g.step(20); const s = g.state(); return { x: +s.x.toFixed(1), z: +s.z.toFixed(1), y: +s.y.toFixed(2), mapOpen: s.mapOpen }; });
    console.log('klick-rand', JSON.stringify(st));
  }
} finally { await browser.close(); }
if (errors.length) console.log('errors:', errors.slice(0, 8).join(' | '));
