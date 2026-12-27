import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

// Nur im Entwicklungsserver: Nimmt die vom Foto-Backofen (bake.html) erzeugten Atlanten an.
function bakeSaver() {
  return {
    name: 'bake-saver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__bake/save', (req, res, next) => {
        if (req.method !== 'POST') return next();
        const name = new URL(req.url, 'http://localhost').searchParams.get('name') || '';
        if (!/^[a-zA-Z0-9._-]+$/.test(name)) { res.statusCode = 400; res.end('bad name'); return; }
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          try {
            const buf = Buffer.concat(chunks);
            const dir = path.join(ROOT, 'src', 'impostors');
            fs.mkdirSync(dir, { recursive: true });
            if (name === 'impostor-data.js') fs.writeFileSync(path.join(ROOT, 'src', 'impostor-data.js'), buf);
            else fs.writeFileSync(path.join(dir, name), buf);
            res.setHeader('content-type', 'text/plain');
            res.end('ok ' + buf.length);
          } catch (e) {
            res.statusCode = 500; res.end(String(e));
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [bakeSaver()],
  server: { host: '0.0.0.0', port: 3000, strictPort: true },
  preview: { host: '0.0.0.0', port: 3000, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1800 },
});
