import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = '';
  if (urlPath === '/' || urlPath === '/normal-compare.html') {
    filePath = path.join(root, '.playwright-cli', 'normal-compare.html');
  } else if (urlPath.startsWith('/three/')) {
    filePath = path.join(root, 'node_modules', 'three', 'build', path.basename(urlPath));
  } else if (urlPath.startsWith('/tex/')) {
    filePath = path.join(root, '.playwright-cli', 'tex', path.basename(urlPath));
  } else {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Missing');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(4179, '127.0.0.1', () => {
  console.log('compare server listening on http://127.0.0.1:4179');
});
