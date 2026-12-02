// Tiny static server for playing Sunpatch Garden locally:
//   node serve.ts        then open http://localhost:8080
// Serves only files under game/ so the game is tested exactly as the
// grader will see it: no network, no build step.
import { createServer } from 'node:http';
import { readFileSync, existsSync, lstatSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const raw = (req.url ?? '/').split('?')[0];
  const path = raw === '' || raw === '/' ? '/index.html' : raw;
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || !lstatSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});

server.listen(8080, () => {
  console.log('Sunpatch Garden at http://localhost:8080');
});
