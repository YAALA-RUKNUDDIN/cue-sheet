import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { readFileSync } from 'node:fs';

const { config, name } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
const port = Number(process.env.PORT || config.port);
const origin = `http://127.0.0.1:${port}`;
const directory = new URL('./public/', import.meta.url);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.jpg': 'image/jpeg'
};

createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') return response.writeHead(405).end();
  const url = new URL(request.url, origin);
  const route = url.pathname === '/' ? '/index.html' : url.pathname;
  const type = types[extname(route)];
  if (!/^\/[\w.-]+$/.test(route) || !type) return response.writeHead(404).end();
  try {
    const file = await readFile(new URL(route.slice(1), directory));
    response.writeHead(200, {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'"
    });
    response.end(request.method === 'HEAD' ? undefined : file);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`${name} • ${origin}`));
