import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION } from '../public/js/model.js';
import { CHANGELOG } from '../public/js/changelog.js';

// Releases are cut from package.json, so the three must not drift apart.
test('package, app and version history agree', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(VERSION, pkg.version);
  assert.equal(CHANGELOG[0].ver, pkg.version);
});
