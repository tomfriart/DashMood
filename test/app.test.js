import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptyDashboard, normalize } from '../public/js/model.js';

const read = path => readFileSync(new URL(`../public/${path}`, import.meta.url));

test('the public IP is shown unless switched off', () => {
  assert.equal(emptyDashboard().showIp, true);
  assert.equal(normalize({}).showIp, true);
  assert.equal(normalize({ showIp: false }).showIp, false);
});
test('home-screen icons exist at the sizes the manifest promises', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  const sizes = [...manifest.icons.map(i => [i.src, i.sizes]), ['apple-touch-icon.png', '180x180']];
  for (const [src, size] of sizes) {
    const png = read(src);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, size, src);
  }
  const html = read('index.html').toString();
  assert.match(html, /rel="manifest" href="manifest.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon" href="apple-touch-icon.png"/);
});
