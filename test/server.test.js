import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';

const publicDir = fileURLToPath(new URL('../public', import.meta.url));
let dir, server, base, cookie;

const start = async dataDir => {
  const s = await createApp({ dataDir, publicDir, initialPassword: 'changeme' });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return [s, `http://127.0.0.1:${s.address().port}`];
};
const call = (path, { method = 'GET', body, auth = true, headers = {}, raw } = {}) => fetch(base + path, {
  method,
  headers: { 'X-Requested-With': 'fetch', ...(body ? { 'Content-Type': 'application/json' } : {}), ...(auth && cookie ? { Cookie: cookie } : {}), ...headers },
  body: raw ?? (body ? JSON.stringify(body) : undefined),
});
const rawGet = path => new Promise((resolve, reject) => {
  http.get({ host: '127.0.0.1', port: server.address().port, path }, res => { res.resume(); resolve(res.statusCode); }).on('error', reject);
});

before(async () => { dir = await mkdtemp(join(tmpdir(), 'dm-')); [server, base] = await start(dir); });
after(async () => { server.close(); await rm(dir, { recursive: true, force: true }); });

test('fresh install is an empty dashboard, readable without password', async () => {
  const res = await call('/api/data', { auth: false });
  const { data } = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(data.tabs[0].columns, []);
  assert.equal(data.password, undefined);
});
test('changes need a session', async () => {
  for (const [path, method] of [['/api/data', 'PUT'], ['/api/password', 'POST'], ['/api/images/a.png', 'PUT'], ['/api/images/a.png', 'DELETE']]) {
    assert.equal((await call(path, { method, auth: false, body: {} })).status, 401, `${method} ${path}`);
  }
});
test('wrong password refused, right one gives a session', async () => {
  assert.equal((await call('/api/login', { method: 'POST', body: { password: 'nope' } })).status, 401);
  const res = await call('/api/login', { method: 'POST', body: { password: 'changeme' } });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, defaultPassword: true });
  const header = res.headers.get('set-cookie');
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Strict/);
  cookie = header.split(';')[0];
});
test('writes without the request header are refused', async () => {
  const res = await fetch(`${base}/api/data`, { method: 'PUT', headers: { Cookie: cookie }, body: '{}' });
  assert.equal(res.status, 403);
});
test('save bumps the revision; a stale save is refused', async () => {
  const { data, revision } = await (await call('/api/data')).json();
  data.title = 'Mine';
  data.password = 'leak';
  const ok = await call('/api/data', { method: 'PUT', body: { data, revision } });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).revision, revision + 1);
  data.title = 'Stale';
  assert.equal((await call('/api/data', { method: 'PUT', body: { data, revision } })).status, 409);
  const now = await (await call('/api/data')).json();
  assert.equal(now.data.title, 'Mine');
  assert.doesNotMatch(await readFile(join(dir, 'data.json'), 'utf8'), /leak/);
  assert.equal((await call('/api/data', { method: 'PUT', body: { data: {}, revision: now.revision } })).status, 400);
});
test('images: safe names only, no html, served sandboxed', async () => {
  const put = name => call(`/api/images/${name}`, { method: 'PUT', raw: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  assert.equal((await put('evil.html')).status, 400);
  assert.equal((await put('..%2Fx.svg')).status, 400);
  assert.equal((await (await put('my%20logo.svg')).json()).filename, 'my_logo.svg');
  assert.equal((await (await put('my%20logo.svg')).json()).filename, 'my_logo_1.svg');
  const res = await call('/images/my_logo.svg', { auth: false });
  assert.match(res.headers.get('content-security-policy'), /sandbox/);
  assert.equal(res.headers.get('content-type'), 'image/svg+xml');
  assert.equal((await call('/api/images/my_logo_1.svg', { method: 'DELETE' })).status, 200);
  assert.deepEqual(await (await call('/api/images')).json(), ['my_logo.svg']);
});
test('no path traversal, private files not served', async () => {
  for (const path of ['/../server/app.js', '/%2e%2e/package.json', '/images/..%2fauth.json', '/auth.json', '/data.json', '/%E0%A4%A']) {
    assert.ok([400, 404].includes(await rawGet(path)), path);
  }
});
test('status only checks saved items', async () => {
  const target = http.createServer((q, s) => s.writeHead(204).end());
  await new Promise(r => target.listen(0, '127.0.0.1', r));
  const { data, revision } = await (await call('/api/data')).json();
  data.tabs[0].columns = [{ id: 'c1', title: 'c', items: [{ id: 7, name: 't', url: `http://127.0.0.1:${target.address().port}` }, { id: 8, name: 'f', url: 'file:///etc/passwd' }] }];
  await call('/api/data', { method: 'PUT', body: { data, revision } });
  assert.deepEqual(await (await call('/api/status/7', { auth: false })).json(), { up: true, status: 204 });
  assert.deepEqual(await (await call('/api/status/8')).json(), { up: false });
  assert.equal((await call('/api/status/999')).status, 404);
  target.close();
});
test('password change ends other sessions and survives restart', async () => {
  assert.equal((await call('/api/password', { method: 'POST', body: { current: 'x', next: 'n3w' } })).status, 401);
  assert.equal((await call('/api/password', { method: 'POST', body: { current: 'changeme', next: '' } })).status, 400);
  assert.equal((await call('/api/password', { method: 'POST', body: { current: 'changeme', next: 'n3w' } })).status, 200);
  assert.doesNotMatch(await readFile(join(dir, 'auth.json'), 'utf8'), /n3w/);
  server.close();
  [server, base] = await start(dir);
  cookie = undefined;
  assert.equal((await call('/api/login', { method: 'POST', body: { password: 'changeme' } })).status, 401);
  assert.equal((await call('/api/login', { method: 'POST', body: { password: 'n3w' } })).status, 200);
});
test('old data.json is read, corrupt one is kept aside', async () => {
  const d = await mkdtemp(join(tmpdir(), 'dm-'));
  await writeFile(join(d, 'data.json'), JSON.stringify({ title: 'Old', password: '$2y$10$abc', tabs: [{ id: 't', label: 'T', columns: [] }] }));
  let [s, url] = await start(d);
  let { data } = await (await fetch(`${url}/api/data`)).json();
  assert.equal(data.title, 'Old');
  assert.equal(data.password, undefined);
  s.close();
  await writeFile(join(d, 'data.json'), '{broken');
  [s, url] = await start(d);
  ({ data } = await (await fetch(`${url}/api/data`)).json());
  assert.equal(data.title, 'Dashboard');
  const kept = (await readdir(d)).find(f => f.startsWith('data.json.corrupt-'));
  assert.equal(await readFile(join(d, kept), 'utf8'), '{broken');
  s.close();
  await rm(d, { recursive: true, force: true });
});
test('health and security headers', async () => {
  assert.equal((await call('/healthz')).status, 200);
  assert.match((await call('/api/data')).headers.get('cache-control'), /no-store/);
});
