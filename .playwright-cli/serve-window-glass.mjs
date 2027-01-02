import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = '';
  if (urlPath === '/' || urlPath === '/window-glass-check.html') {
    filePath = path.join(root, '.playwright-cli', 'window-glass-check.html');
  } else if (urlPath === '/window-glass-check.js') {
    filePath = path.join(root, '.playwright-cli', 'window-glass-check.js');
  } else {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});
server.listen(4184, '127.0.0.1', () => console.log('window check server on 4184'));
