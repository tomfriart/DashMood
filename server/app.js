import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { openStore } from './store.js';
import { openAuth } from './auth.js';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, isSafeName, listImages, saveImage, deleteImage } from './images.js';
import { checkStatus } from './status.js';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};
const APP_CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com', 'img-src * data: blob:', "connect-src 'self' https://wtfismyip.com",
  "object-src 'none'", "base-uri 'none'", "frame-ancestors 'self'",
].join('; ');
const IMAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox";
const MAX_JSON_BYTES = 8 * 1024 * 1024;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}

async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'Too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  try {
    return JSON.parse((await readBody(req, MAX_JSON_BYTES)).toString('utf8')) ?? {};
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Invalid JSON');
  }
}

async function sendFile(req, res, root, relative, headers) {
  const path = resolve(root, `.${sep}${relative}`);
  if (!path.startsWith(resolve(root) + sep)) throw new HttpError(404, 'Not found');
  const info = await stat(path).catch(() => null);
  if (!info?.isFile()) throw new HttpError(404, 'Not found');
  const etag = `"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
  const all = { 'Cache-Control': 'no-cache', ETag: etag, ...headers };
  if (req.headers['if-none-match'] === etag) return res.writeHead(304, all).end();
  res.writeHead(200, { ...all, 'Content-Length': info.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(path).on('error', () => res.destroy()).pipe(res);
}

export async function createApp({ dataDir, publicDir, initialPassword }) {
  const store = await openStore(dataDir);
  const auth = await openAuth(dataDir, initialPassword);
  const imageDir = join(dataDir, 'images');

  const requireSession = req => {
    if (!auth.isAuthed(req)) throw new HttpError(401, 'Password required');
  };

  async function api(req, res, path) {
    const { method } = req;
    // Cross-site forms cannot set this header, so it blocks CSRF alongside SameSite.
    if (method !== 'GET' && !req.headers['x-requested-with']) throw new HttpError(403, 'Forbidden');

    if (path === '/api/data' && method === 'GET') return send(res, 200, store.read());
    if (path === '/api/data' && method === 'PUT') {
      requireSession(req);
      const body = await readJson(req);
      if (!Array.isArray(body.data?.tabs)) throw new HttpError(400, 'Payload missing tabs array');
      const revision = await store.save(body.data, body.revision);
      if (revision === null) return send(res, 409, { error: 'Changed elsewhere' });
      return send(res, 200, { revision });
    }
    if (path === '/api/session' && method === 'GET') return send(res, 200, { authed: auth.isAuthed(req) });
    if (path === '/api/login' && method === 'POST') {
      const result = await auth.login(req, String((await readJson(req)).password ?? ''));
      if (result.locked) throw new HttpError(429, 'Too many attempts — wait a minute');
      if (!result.ok) throw new HttpError(401, 'Incorrect password');
      return send(res, 200, { ok: true, defaultPassword: result.defaultPassword }, { 'Set-Cookie': result.cookie });
    }
    if (path === '/api/logout' && method === 'POST') return send(res, 200, { ok: true }, { 'Set-Cookie': auth.logout(req) });
    if (path === '/api/password' && method === 'POST') {
      requireSession(req);
      const { current, next } = await readJson(req);
      if (typeof next !== 'string' || !next) throw new HttpError(400, 'New password cannot be empty');
      const cookie = await auth.change(current, next);
      if (!cookie) throw new HttpError(401, 'Current password is incorrect');
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie });
    }
    if (path === '/api/images' && method === 'GET') return send(res, 200, await listImages(imageDir));

    const image = /^\/api\/images\/([^/]+)$/.exec(path);
    if (image && (method === 'PUT' || method === 'DELETE')) {
      requireSession(req);
      const name = decodeURIComponent(image[1]);
      if (!isSafeName(name)) throw new HttpError(400, 'File name or type not allowed');
      if (method === 'DELETE') {
        if (!(await deleteImage(imageDir, name))) throw new HttpError(404, 'File not found');
        return send(res, 200, { ok: true });
      }
      const filename = await saveImage(imageDir, name, await readBody(req, MAX_IMAGE_BYTES));
      if (!filename) throw new HttpError(400, 'Could not save file');
      return send(res, 200, { filename });
    }

    const status = /^\/api\/status\/(\d+)$/.exec(path);
    if (status && method === 'GET') {
      const item = store.findItem(Number(status[1]));
      if (!item) throw new HttpError(404, 'Unknown item');
      return send(res, 200, await checkStatus(item.url));
    }
    throw new HttpError(404, 'Not found');
  }

  async function handle(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const path = req.url.split('?')[0];
    if (path === '/healthz') return send(res, 200, { ok: true });
    if (path.startsWith('/api/')) return api(req, res, path);
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed');
    if (path.startsWith('/images/')) {
      const name = decodeURIComponent(path.slice('/images/'.length));
      if (!isSafeName(name)) throw new HttpError(404, 'Not found');
      return sendFile(req, res, imageDir, name, {
        'Content-Type': IMAGE_TYPES[extname(name).toLowerCase()], 'Content-Security-Policy': IMAGE_CSP,
      });
    }
    const relative = path === '/' ? 'index.html' : decodeURIComponent(path.slice(1));
    const type = TYPES[extname(relative)];
    if (!type) throw new HttpError(404, 'Not found');
    return sendFile(req, res, publicDir, relative, { 'Content-Type': type, 'Content-Security-Policy': APP_CSP });
  }

  return http.createServer((req, res) => {
    handle(req, res).catch(error => {
      const status = error instanceof URIError ? 400 : error.status ?? 500;
      if (status === 500) console.error(error);
      if (res.headersSent) return res.destroy();
      send(res, status, { error: status === 500 ? 'Server error' : error.message });
    });
  });
}
