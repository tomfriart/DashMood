import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkDraft } from '../public/js/model.js';

test('a web address becomes a URL with a readable name', () => {
  assert.deepEqual(linkDraft('https://www.plex.example.com/web'), { url: 'https://www.plex.example.com/web', name: 'Plex' });
  assert.deepEqual(linkDraft('  192.168.1.10:8080 '), { url: 'http://192.168.1.10:8080', name: '192.168.1.10:8080' });
  assert.equal(linkDraft('nas.local/admin').url, 'http://nas.local/admin');
});
test('the link text wins over the host unless it is just the address', () => {
  assert.equal(linkDraft('https://example.com/a', ' My Docs ').name, 'My Docs');
  assert.equal(linkDraft('https://example.com/a', 'https://example.com/a').name, 'Example');
});
test('a dropped list uses its first address', () => {
  assert.equal(linkDraft('# comment\r\nhttps://a.example.com/\r\nhttps://b.example.com/').url, 'https://a.example.com/');
});
test('anything that is not a web link is ignored', () => {
  for (const text of ['', 'hello', 'two words.com', 'javascript:alert(1)', 'file:///etc/passwd', 'ftp://example.com']) {
    assert.equal(linkDraft(text), null, text);
  }
});
