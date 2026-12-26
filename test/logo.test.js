import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { emptyDashboard, normalize } from '../public/js/model.js';

const file = path => new URL(`../${path}`, import.meta.url);

test('new dashboards and the old robot default show the DashMood logo', () => {
  assert.equal(emptyDashboard().logo, 'logo.svg');
  assert.equal(normalize({ logo: '🤖' }).logo, 'logo.svg');
  assert.equal(normalize({ logo: '🏠' }).logo, '🏠');
  assert.equal(normalize({ logo: 'images/mine.png' }).logo, 'images/mine.png');
});
test('logo files are shipped and referenced', () => {
  for (const path of ['public/logo.svg', 'public/icon.png']) assert.ok(existsSync(file(path)), path);
  const read = path => readFileSync(file(path), 'utf8');
  assert.match(read('public/index.html'), /rel="icon" href="logo.svg"/);
  assert.match(read('unraid/dashmood.xml'), /<Icon>https:\/\/raw\.githubusercontent\.com\/tomfriart\/DashMood\/main\/public\/icon\.png<\/Icon>/);
  assert.match(read('README.md'), /src="public\/icon\.png"/);
});
