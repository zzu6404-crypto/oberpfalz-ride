// Holt die Systembibliotheken für den Headless-Browser nach /tmp/syslibs (ohne root, ohne apt install).
const { execSync, spawnSync } = require('child_process');
const zlib = require('zlib');
const fs = require('fs');
const readline = require('readline');

const CHROME = '/workspace/homes/d10361718c120b9c82987fa0/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const ROOT = '/tmp/syslibs/root';
const DEBS = '/tmp/syslibs/debs';
const OPT = '-o Dir::State::Lists=/tmp/apt/lists -o Dir::State::status=/tmp/apt/status/status -o Dir::Cache=/tmp/apt/cache -o Dir::Cache::archives=/tmp/apt/cache/archives';
const LD = `${ROOT}/usr/lib/x86_64-linux-gnu:${ROOT}/lib/x86_64-linux-gnu:${ROOT}/usr/lib:${ROOT}/usr/lib/x86_64-linux-gnu/pulseaudio`;

const missingLibs = () => {
  const r = spawnSync('ldd', [CHROME], { env: { ...process.env, LD_LIBRARY_PATH: LD }, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  return [...new Set(out.split('\n').filter((l) => l.includes('not found')).map((l) => l.trim().split(/\s+/)[0].replace(/^\/.*\//, '')))];
};

(async () => {
  const index = new Map();
  let want = new Set(missingLibs());
  console.log('Runde 0 fehlt:', [...want].join(' '));
  const rl = readline.createInterface({ input: fs.createReadStream('/tmp/apt/Contents-noble.gz').pipe(zlib.createGunzip()) });
  for await (const line of rl) {
    if (!line.startsWith('usr/lib/x86_64-linux-gnu/') && !line.startsWith('lib/x86_64-linux-gnu/')) continue;
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const base = line.slice(0, tab).split('/').pop();
    if (!/\.so(\.|$)/.test(base)) continue;
    const pkgs = line.slice(tab).trim().replace(/^[^/]+\//, '').split(/[,\s]+/).filter(Boolean);
    if (pkgs.length && !index.has(base)) index.set(base, pkgs);
  }
  console.log('Index Einträge:', index.size);
  const done = new Set();
  for (let round = 0; round < 10; round++) {
    const need = missingLibs();
    if (!need.length) { console.log('Fertig: keine fehlenden Bibliotheken mehr.'); break; }
    const pkgs = new Set();
    for (const lib of need) {
      if (done.has(lib)) continue;
      done.add(lib);
      const p = index.get(lib);
      if (!p) { console.log('  kein Paket gefunden für', lib); continue; }
      for (const q of p) pkgs.add(q);
    }
    if (!pkgs.size) { console.log('Nichts mehr zu holen, es fehlt:', need.join(' ')); break; }
    for (const pkg of pkgs) {
      if (fs.readdirSync(DEBS).some((f) => f.startsWith(pkg + '_'))) continue;
      const r = spawnSync('bash', ['-c', `cd ${DEBS} && apt-get ${OPT} download ${pkg} 2>&1 | tail -1`], { encoding: 'utf8' });
      console.log('  hole', pkg, '→', (r.stdout || '').trim().slice(0, 80));
    }
    for (const f of fs.readdirSync(DEBS)) {
      if (!f.endsWith('.deb')) continue;
      const r = spawnSync('dpkg-deb', ['-x', `${DEBS}/${f}`, ROOT], { encoding: 'utf8' });
      if (r.status !== 0) console.log('  entpacken fehlgeschlagen', f, (r.stderr || '').slice(0, 100));
      fs.renameSync(`${DEBS}/${f}`, `${DEBS}/${f}.done`);
    }
  }
  console.log('Noch offen:', missingLibs().join(' ') || '(keine)');
})();
