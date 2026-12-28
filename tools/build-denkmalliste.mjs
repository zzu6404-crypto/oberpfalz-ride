// Oberpfalz Ride – liest die bayerische Denkmalliste (Stadt/Gemeinde Neumarkt i.d.OPf.) als JSON.
// Quelle: Bayerisches Landesamt für Denkmalpflege, Denkmalliste Bayern, Gemeinde 373147 (PDF, Stand des Downloads).
// Aufruf: node tools/build-denkmalliste.mjs [pdf] [ausgabe.json]
// Die Liste ergänzt die Häuser um echte Baubeschreibungen (Walmdach, Fachwerk, Sandstein, Baujahr ...).
import fs from 'node:fs';
import zlib from 'node:zlib';

const PDF = process.argv[2] || 'game/osm/raw/denkmalliste-neumarkt-2026-12-28.pdf';
const OUT = process.argv[3] || 'game/osm/raw/denkmalliste-neumarkt-2026-12-28.json';
const buf = fs.readFileSync(PDF);

// ── Text aus den PDF-Inhaltsströmen holen (FlateDecode, Tj / TJ) ──
function unescapePdf(s) {
  return s.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, e) => {
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8));
    return { n: '\n', r: '\r', t: ' ', b: ' ', f: ' ', '(': '(', ')': ')', '\\': '\\' }[e] || e;
  });
}
const chunks = [];
const bin = buf.toString('latin1');
const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
let m;
while ((m = re.exec(bin))) {
  const raw = Buffer.from(m[1], 'latin1');
  let txt = '';
  try { txt = zlib.inflateSync(raw).toString('latin1'); }
  catch { continue; }
  if (!/\bT[jJ]\b/.test(txt)) continue;
  // Texte in Reihenfolge: (...) Tj  und  [...] TJ
  const out = [];
  const tre = /\((?:\\.|[^\\()])*\)\s*Tj|\[(?:[^\][]|\\.)*\]\s*TJ/g;
  let tm;
  while ((tm = tre.exec(txt))) {
    const part = tm[0].startsWith('[')
      ? [...tm[0].matchAll(/\(((?:\\.|[^\\()])*)\)/g)].map((x) => unescapePdf(x[1])).join('')
      : unescapePdf(tm[0].slice(1, tm[0].lastIndexOf(') Tj') >= 0 ? tm[0].lastIndexOf(') Tj') : tm[0].lastIndexOf(')')));
    out.push(part);
  }
  if (out.length) chunks.push(out.join(' '));
}
let full = chunks.join(' ')
  .replace(/\u00ad/g, '')
  .replace(/[ \t]+/g, ' ')
  .replace(/\s*\n\s*/g, ' ')
  .trim();

// ── Einträge trennen: "D-3-73-147-126 Adresse.  Beschreibung ..." ──
const entries = [];
const idRe = /D-3-73-\d{3}-\d+/g;
const marks = [];
let mm;
while ((mm = idRe.exec(full))) marks.push({ id: mm[0], at: mm.index, end: idRe.lastIndex });
for (let i = 0; i < marks.length; i++) {
  const a = marks[i], b = marks[i + 1];
  let body = full.slice(a.end, b ? b.at : full.length).trim();
  body = body.replace(/\s*nachqualifiziert\s*$/i, '').replace(/\s*S\.\s*\d+\s*$/i, '').trim();
  // Adresse = bis zum ersten Punkt; danach Beschreibung
  const dot = body.indexOf('. ');
  let addr = body, desc = '';
  if (dot > 0) { addr = body.slice(0, dot).trim(); desc = body.slice(dot + 2).trim(); }
  if (addr.length > 90) { desc = body; addr = ''; }
  entries.push({ id: a.id, addr, desc });
}
// Dubletten (z. B. wenn eine Seite doppelt im Text steht) entfernen
const seen = new Set();
const uniq = entries.filter((e) => { const k = e.id + '|' + e.addr; if (seen.has(k)) return false; seen.add(k); return true; });

const out = {
  source: 'Bayerisches Landesamt für Denkmalpflege – Denkmalliste Bayern, Gemeinde Neumarkt i.d.OPf. (373147), PDF',
  url: 'https://geodaten.bayern.de/denkmal_static_data/externe_denkmalliste/pdf/denkmalliste_merge_373147.pdf',
  downloaded: '2026-12-28',
  note: 'Baudenkmäler mit Adresse und amtlicher Kurzbeschreibung (Dachform, Material, Baujahr). Ergänzung zu OSM und LoD2.',
  count: uniq.length,
  entries: uniq,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`Denkmalliste: ${uniq.length} Einträge → ${OUT}`);
for (const e of uniq.slice(0, 3)) console.log(' ', e.id, '|', e.addr, '|', e.desc.slice(0, 90));
