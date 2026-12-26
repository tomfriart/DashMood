import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyDashboard, normalize, safeHref, localHref, parseImport, mergeTabs } from '../public/js/model.js';

const oldExport = JSON.stringify({ version: '1.19.5', exported: '2026-01-01T00:00:00Z', tabs: [
  { id: 'tab-1', label: 'A', icon: 'svg:server', columns: [{ id: 'c1', title: 'Col', items: [
    { id: 1, name: 'x', desc: '', url: 'https://example.com', icon: 'images/x.png', tags: ['a'] },
    { id: 1, name: 'y', url: '#', icon: '🌐' } ] }] } ] });

test('local URL gets http:// unless a scheme is typed', () => {
  assert.equal(localHref('192.168.1.10:8080'), 'http://192.168.1.10:8080');
  assert.equal(localHref(' 192.168.1.10:8080/ui '), 'http://192.168.1.10:8080/ui');
  assert.equal(localHref('https://nas:5001/x'), 'https://nas:5001/x');
  assert.equal(localHref(''), '');
});
test('script URLs are never clickable', () => {
  for (const u of [' JavaScript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,x', 'vbscript:x', '#', '']) assert.equal(safeHref(u), '');
  assert.equal(safeHref('ssh://host'), 'ssh://host');
  assert.equal(safeHref('example.com/a'), 'example.com/a');
});
test('old export imports with unique ids and new fields', () => {
  const d = normalize({ ...emptyDashboard(), tabs: parseImport(oldExport) });
  const items = d.tabs[0].columns[0].items;
  assert.notEqual(items[0].id, items[1].id);
  assert.equal(items[0].icon, 'images/x.png');
  assert.equal(items[0].localUrl, '');
  assert.equal(items[1].desc, '');
  assert.equal(d.tabs[0].icon, 'svg:server');
});
test('hostile or broken input is rejected or neutralised', () => {
  assert.throws(() => parseImport('{'));
  assert.throws(() => parseImport('{"a":1}'));
  assert.throws(() => parseImport('[1,2]'));
  const d = normalize({ password: 'p', gradient: { from: 'red;}x' }, tabs: [{ id: '"><img>', columns: [{ items: [{ accent: 'url(x)' }, null] }] }] });
  assert.equal(d.password, undefined);
  assert.match(d.gradient.from, /^#/);
  assert.match(d.tabs[0].id, /^[\w-]+$/);
  assert.equal(d.tabs[0].columns[0].items.length, 1);
  assert.equal(d.tabs[0].columns[0].items[0].accent, '');
});
test('empty dashboard has one tab and no columns', () => {
  const d = normalize(emptyDashboard());
  assert.equal(d.tabs.length, 1);
  assert.deepEqual(d.tabs[0].columns, []);
  assert.equal(normalize({ tabs: [] }).tabs.length, 1);
});
test('merge replaces matching tabs, replace drops the rest', () => {
  const cur = [{ id: 'a', label: 'old' }, { id: 'b' }];
  assert.deepEqual(mergeTabs(cur, [{ id: 'a', label: 'new' }, { id: 'c' }], 'merge').map(t => t.label ?? t.id), ['new', 'b', 'c']);
  assert.deepEqual(mergeTabs(cur, [{ id: 'c' }], 'replace'), [{ id: 'c' }]);
});
test('each shipped skin survives a save, unknown ones do not', () => {
  for (const uiSkin of ['win11', 'macos', 'm3']) assert.equal(normalize({ uiSkin }).uiSkin, uiSkin);
  assert.equal(normalize({ uiSkin: 'x" onload="' }).uiSkin, '');
});
