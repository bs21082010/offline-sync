const fs = require('fs');
const path = require('path');
const http = require('http');

const PORT = Number(process.env.PORT) || 5500;
const ROOT = path.resolve(__dirname);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
};

http.createServer((req, res) => {
  const rawUrl = (req.url || '/').split('?')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(rawUrl);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }

  const relPath = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const filePath = path.resolve(ROOT, relPath);

  // Prevent path traversal outside ROOT
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = path.basename(filePath) === 'manifest.json'
    ? 'application/manifest+json; charset=utf-8'
    : (MIME[ext] || 'application/octet-stream');

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Server running at http://127.0.0.1:${PORT}`);
});
