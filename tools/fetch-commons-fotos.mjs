// Oberpfalz Ride – sammelt freie Fotos aus Wikimedia Commons rund um Neumarkt i.d.OPf.
// Quelle: Wikimedia Commons (API), Fotos unter freien Lizenzen (CC BY, CC BY-SA, CC0, gemeinfrei).
// Die Fotos sind nur Vorlage für Fassaden; es wird nichts als Textur übernommen.
// Aufruf: node tools/fetch-commons-fotos.mjs [ausgabe.json]
// Ausgabe: game/osm/raw/commons-neumarkt-fotos-2026-12-28.json
import fs from 'node:fs';

const OUT = process.argv[2] || 'game/osm/raw/commons-neumarkt-fotos-2026-12-28.json';
const UA = 'oberpfalz-ride-builder/5.1 (open-source game; contact: local)';
const API = 'https://commons.wikimedia.org/w/api.php';
// Spielregion mit Rand: 49.265..49.287 N, 11.436..11.480 O
const LAT0 = 49.265, LAT1 = 49.287, LON0 = 11.436, LON1 = 11.480;
const STEP_LAT = 0.005, STEP_LON = 0.008, RADIUS = 430;
// Abstand zum Spiel-Nullpunkt (Schützenstraße 8) für die Ausgabe
const C_LAT = 49.2755789, C_LON = 11.4582471, MX = 111320 * Math.cos((C_LAT * Math.PI) / 180), MZ = 110540;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(params) {
  const body = new URLSearchParams({ ...params, format: 'json', formatversion: '2', maxlag: '5' });
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      if (res.status === 429 || res.status >= 500) {
        const ra = parseInt(res.headers.get('retry-after') || '0', 10);
        await sleep(Math.max(ra * 1000, 2500 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const d = await res.json();
      if (d.error?.code === 'maxlag') { await sleep(3000); continue; }
      return d;
    } catch (e) {
      if (attempt === 7) throw e;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw new Error('Commons API nicht erreichbar');
}

// 1) Geosuche in einem Raster aus Kreisen (je Kreis höchstens 500 Treffer)
const found = new Map();
let calls = 0;
for (let lat = LAT0 + STEP_LAT / 2; lat < LAT1; lat += STEP_LAT) {
  for (let lon = LON0 + STEP_LON / 2; lon < LON1; lon += STEP_LON) {
    const d = await api({ action: 'query', list: 'geosearch', gscoord: `${lat.toFixed(5)}|${lon.toFixed(5)}`, gsradius: String(RADIUS), gslimit: '500', gsnamespace: '6' });
    calls++;
    for (const g of d.query?.geosearch || []) {
      const prev = found.get(g.title);
      if (!prev || g.dist < prev.dist) found.set(g.title, { title: g.title, lat: g.lat, lon: g.lon, dist: Math.round(g.dist) });
    }
    await sleep(450);
  }
}
console.log(`Geosuche: ${calls} Kreise, ${found.size} verschiedene Dateien`);

// 2) Bildangaben (URL, Größe, Lizenz, Urheber) in 50er-Blöcken
const titles = [...found.keys()];
const out = [];
const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
for (let i = 0; i < titles.length; i += 50) {
  const chunk = titles.slice(i, i + 50);
  const d = await api({ action: 'query', prop: 'imageinfo', titles: chunk.join('|'), iiprop: 'url|size|mime|extmetadata', iiurlwidth: '480' });
  for (const p of d.query?.pages || []) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    if (!/^image\/(jpeg|png|webp)$/.test(ii.mime || '')) continue;
    const g = found.get(p.title);
    const em = ii.extmetadata || {};
    out.push({
      title: p.title,
      lat: g ? +g.lat.toFixed(6) : null, lon: g ? +g.lon.toFixed(6) : null, dist: g ? g.dist : null,
      url: ii.url, thumb: ii.thumburl || null, w: ii.width, h: ii.height, mime: ii.mime,
      license: strip(em.LicenseShortName?.value) || null,
      artist: strip(em.Artist?.value).slice(0, 80) || null,
      date: strip(em.DateTimeOriginal?.value).slice(0, 24) || null,
      desc: strip(em.ImageDescription?.value).slice(0, 160) || null,
    });
  }
  if (i % 500 === 0) console.log(`Bildangaben: ${Math.min(i + 50, titles.length)}/${titles.length}`);
  await sleep(350);
}
for (const f of out) if (f.lat != null) f.dist = Math.round(Math.hypot((f.lon - C_LON) * MX, -(f.lat - C_LAT) * MZ));
out.sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9));
fs.writeFileSync(OUT, JSON.stringify({
  source: 'Wikimedia Commons API (geosearch + imageinfo), abgerufen am 2026-12-28',
  licenseNote: 'Fotos stehen unter ihren jeweiligen freien Lizenzen (siehe license/artist je Bild). Nur Vorlage, keine Textur.',
  bbox: { lat0: LAT0, lat1: LAT1, lon0: LON0, lon1: LON1 }, radius: RADIUS,
  count: out.length, files: out,
}));
console.log(`Gespeichert: ${OUT} (${out.length} Fotos)`);
