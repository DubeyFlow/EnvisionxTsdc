// Development only. Static, read-only server confined to this project directory.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.wasm':'application/wasm', '.ktx2':'image/ktx2' };
const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.resolve(root, `.${pathname}`), relative = path.relative(root, file);
    const parts=relative.split(path.sep);
    if (relative.startsWith('..') || path.isAbsolute(relative) || parts.some(p => p.startsWith('.')) || ['backups', 'assets-source'].includes(parts[0]) || parts[0]==='district-zero-assets'&&parts[1]==='originals') { res.writeHead(403); return res.end(); }
    const data = await fs.readFile(file); res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : data);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(Number(process.env.ENVISION_PORT || 8000), '127.0.0.1', () => console.log('ENVISION city: http://127.0.0.1:8000/'));
