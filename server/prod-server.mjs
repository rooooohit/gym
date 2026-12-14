import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { handleApiRequest } from './apiHandler.mjs';
import { getDb } from './db.mjs';

const PORT = Number(process.env.PORT || 5173);
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

getDb();

const server = http.createServer(async (req, res) => {
  const handled = await handleApiRequest(req, res);
  if (handled !== false) return;

  const reqPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.statusCode = 404;
    res.end('Not built yet. Run npm run build first.');
    return;
  }

  const ext = path.extname(filePath);
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  if (reqPath.startsWith('/scroll-frames/')) {
    res.setHeader('Cache-Control', 'public, max-age=86400');
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`IRON FORCE FITNESS CLUB server listening on http://localhost:${PORT}`);
});
