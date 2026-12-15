/**
 * Local one-shot HTTP bridge for Windows Right-Click PDF Context Menu
 * Usage: node pdf-context-bridge.js "<path-to-pdf>" <tiff-multi|jpeg|png>
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const pdfPath = process.argv[2];
const targetFormat = process.argv[3] || 'tiff-multi';

if (!pdfPath || !fs.existsSync(pdfPath)) {
  console.error('PDF file not found:', pdfPath);
  process.exit(1);
}

const ROOT = path.resolve(__dirname, '..');
const pdfDir = path.dirname(pdfPath);
const pdfName = path.basename(pdfPath);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.apk': 'application/vnd.android.package-archive'
};

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, 'http://127.0.0.1');

  if (urlObj.pathname === '/__context_pdf') {
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'X-Context-Filename': encodeURIComponent(pdfName)
    });
    fs.createReadStream(pdfPath).pipe(res);
    return;
  }

  if (urlObj.pathname === '/__context_save' && req.method === 'POST') {
    const outName = path.basename(urlObj.searchParams.get('filename') || 'converted_output');
    const outPath = path.join(pdfDir, outName);
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(outPath, buf);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ saved: outPath }));
      console.log('Saved:', outPath);
      setTimeout(() => process.exit(0), 2500);
    });
    return;
  }

  let relPath = decodeURIComponent(urlObj.pathname).replace(/^\/+/, '');
  if (!relPath) relPath = 'index.html';
  const filePath = path.resolve(ROOT, relPath);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port;
  const targetUrl = `http://127.0.0.1:${port}/index.html?tool=file-color-converter&contextFormat=${encodeURIComponent(targetFormat)}`;
  console.log('Opening:', targetUrl);
  exec(`start "" "${targetUrl}"`);
});
