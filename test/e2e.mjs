// Browser test. Needs the `playwright` package and a running, fresh server: BASE=http://host:port node test/e2e.mjs
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const BASE = process.env.BASE || 'http://127.0.0.1:8080';
const problems = [];
const watch = page => {
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    // Fonts, favicons and the public IP lookup need the internet and are not part of the test.
    if (m.type() === 'error' && !/Failed to load resource|wtfismyip|fonts\./.test(m.text())) problems.push(`console: ${m.text()}`);
  });
};
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.fulfill({ status: 200, contentType: 'text/plain', body: '' }));
const page = await context.newPage();
watch(page);
const step = name => console.log('ok', name);
const saved = async () => (await (await fetch(`${BASE}/api/data`)).json()).data;
// Waits for the server to hold what the test expects, however long the save takes.
const until = async check => {
  const deadline = Date.now() + 10_000;
  let data = await saved();
  while (!check(data)) {
    if (Date.now() > deadline) throw new Error(`not saved in time; 409s: ${conflicts}; status: ${await page.locator('#save-status').textContent()}`);
    await page.waitForTimeout(100);
    data = await saved();
  }
  return data;
};
let conflicts = 0;
page.on('response', r => { if (r.status() === 409) conflicts += 1; });
const settle = () => page.waitForTimeout(900);

await page.goto(BASE);
await page.locator('.empty-tab').waitFor();
assert.equal(await page.locator('a.card').count(), 0);
step('empty start');

await page.keyboard.press('e');
await page.fill('#pw-unlock-inp', 'wrong');
await page.keyboard.press('Enter');
await page.locator('#pw-unlock-error', { hasText: 'Incorrect' }).waitFor();
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await page.locator('body.edit-mode').waitFor();
await page.locator('#default-pw-warning').waitFor();
step('unlock');

await page.click('.ghost-col');
await page.fill('#inp-col-name', 'Media');
await page.keyboard.press('Enter');
await page.click('.ghost-item');
await page.fill('#inp-name', 'Plex <b>');
await page.fill('#inp-url', `${BASE}/healthz`);
await page.fill('#inp-local-url', '127.0.0.1:8080/healthz?local');
await page.fill('#tag-raw', 'tv');
await page.keyboard.press('Enter');
assert.equal(await page.locator('#item-modal.open').count(), 1, 'Enter in tag field must not close the dialog');
await page.fill('#inp-note', 'line');
await page.locator('#inp-note').press('Enter');
assert.equal(await page.locator('#item-modal.open').count(), 1, 'Enter in note must not close the dialog');
await page.check('#inp-status');
await page.click('#item-save-btn');
await settle();
let data = await saved();
assert.equal(data.tabs[0].columns[0].items[0].localUrl, '127.0.0.1:8080/healthz?local');
assert.deepEqual(data.tabs[0].columns[0].items[0].tags, ['tv']);
assert.equal(await page.locator('.card-name').first().textContent(), 'Plex <b>');
await page.locator('.card-icon-wrap.up').waitFor({ timeout: 8000 });
step('add column and item, status check');

const open = async (button) => {
  const [popup] = await Promise.all([context.waitForEvent('page'), button()]);
  await popup.waitForLoadState();
  const url = popup.url();
  await popup.close();
  return url;
};
await page.click('[data-action="toggleEditMode"]');
await page.locator('body:not(.edit-mode)').waitFor();
assert.equal(await open(() => page.click('a.card')), `${BASE}/healthz`);
await page.click('a.card', { button: 'right' });
await page.locator('#card-menu:not([hidden])').waitFor();
assert.equal(await open(() => page.click('#menu-open-local')), 'http://127.0.0.1:8080/healthz?local');
await page.click('a.card', { button: 'right' });
assert.equal(await open(() => page.click('#menu-open')), `${BASE}/healthz`);
step('left click and both context menu entries');

await page.keyboard.press('/');
await page.fill('#search-inp', 'plex');
await page.locator('#search-results-overlay a.card').click({ button: 'right' });
assert.equal(await page.locator('#menu-open-local').isEnabled(), true);
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
step('search results have the menu');

assert.equal(await page.locator('.gradient-btn').isVisible(), false);
assert.equal(await page.locator('.export-btn').isVisible(), false);
await page.keyboard.press('e');
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await page.locator('body.edit-mode').waitFor();
await page.click('.gradient-btn');
await page.locator('#gradient-modal.open').waitFor();
await page.locator('.preset-card').nth(3).click();
await page.click('#gradient-modal [data-action="closeGradientModal"]');
assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--h-from')), '#2d35a0');
await page.click('.gradient-btn');
await page.click('#skin-btn-win11');
await page.click('#skin-btn-m3');
await page.waitForFunction(() => getComputedStyle(document.querySelector('.card-icon')).borderRadius === '16px');
await page.click('#skin-btn-default');
await page.locator('.preset-card').nth(1).click();
await page.click('[data-action="applyGradient"]');
await settle();
assert.equal((await saved()).gradient.from, '#0a4d7a');
step('theme preview, cancel, apply');

await page.click('.export-btn');
await page.click('#ep-tab-import');
const old = { version: '1.19.5', exported: '2026-01-01T00:00:00Z', tabs: [{ id: 'tab-old', label: 'Old', icon: 'svg:server', colCount: 3, columns: [
  { id: 'c-old', icon: '★', title: 'Legacy', collapsed: false, items: [
    { id: 1, name: 'Router', desc: 'd', url: 'https://example.com', icon: 'images/missing.png', note: '**n**', tags: ['net'], accent: '#f06060', statusCheck: false },
    { id: 2, name: 'Bad', desc: '', url: 'javascript:alert(1)', icon: '<img src=x onerror=alert(1)>', note: '', tags: [], accent: '', statusCheck: false }] }] }] };
await page.fill('#import-ta', '{not json');
await page.click('[data-action="doImport"]');
await page.locator('#import-msg', { hasText: 'Error' }).waitFor();
await page.fill('#import-ta', JSON.stringify(old));
await page.click('[data-action="doImport"]');
await page.locator('#import-msg', { hasText: '1 added' }).waitFor();
await page.click('#export-modal [data-action="closeModal"]');
data = await until(d => d.tabs.length === 2);
const ids = data.tabs.flatMap(t => t.columns.flatMap(c => c.items.map(i => i.id)));
assert.equal(new Set(ids).size, ids.length);
await page.locator('.tab-link', { hasText: 'Old' }).click();
assert.equal(await page.locator('a.card', { hasText: 'Bad' }).getAttribute('href'), '#');
step('import of a 1.19.5 export');

// Tabs, settings, tags, images, logo, delete and undo.
await page.click('.add-tab-btn');
await page.fill('#inp-tab-name', 'Third');
await page.keyboard.press('Enter');
await page.locator('[data-action="duplicateTab"]').last().click();
await page.locator('[data-action="openTabSettings"]').last().click();
await page.click('#col-count-row button:nth-child(2)');
await page.click('[data-action="closeTabSettings"]');
await page.locator('[data-action="deleteTab"]').last().click();
await page.click('#confirm-ok-btn');
await page.keyboard.press('Control+z');
await page.locator('.tab-wrap').last().locator('.tab-link').click();
await page.locator('[data-action="openTabIconModal"]').last().click();
await page.locator('#tab-svg-icon-grid .emoji-btn').first().click();
await page.click('[data-action="saveTabIcon"]');
await page.click('[data-action="openSettings"]');
await page.click('#settings-compact-btn');
await page.click('#settings-compact-btn');
await page.click('#stab-tags');
const row = page.locator('.tag-mgr-row', { hasText: '#tv' });
await row.locator('input').fill('television');
await row.locator('.tag-mgr-rename').click();
await page.locator('.tag-mgr-row', { hasText: '#television' }).waitFor();
await page.keyboard.press('Escape');
await page.click('#logo-el');
await page.click('#logo-modal [data-action="openLogoBrowser"]');
await page.setInputFiles('#logo-upload-input', { name: 'dot.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><circle cx="4" cy="4" r="4" fill="red"/></svg>') });
await page.click('[data-action="doLogoUpload"]');
await page.locator('#logo-browser-grid img').first().click();
await page.click('#logo-modal [data-action="saveLogo"]');
await settle();
data = await saved();
assert.equal(data.logo, 'images/dot.svg');
assert.equal(data.tabs.length, 4);
assert.ok(data.tabs.at(-1).icon.startsWith('svg:'));
assert.equal(data.tabs.at(-1).colCount, 2);
step('tabs, undo, settings, tags, logo upload');

// Columns, move, duplicate, notes, drag.
await page.locator('.tab-link').first().click();
await page.locator('.card').first().hover();
await page.locator('[data-action="dupeItem"]').first().click();
await page.click('.ghost-col');
await page.fill('#inp-col-name', 'Second');
await page.keyboard.press('Enter');
await page.locator('a.card').first().dragTo(page.locator('.card-list').nth(1));
await settle();
assert.equal((await saved()).tabs[0].columns[1].items.length, 1);
// As before, the note button shows outside edit mode; notes are edited in the item dialog.
await page.locator('.card').first().hover();
await page.locator('[data-action="editItem"]').first().click();
await page.fill('#inp-note', 'hello **note**');
await page.click('#item-save-btn');
await settle();
await page.click('[data-action="toggleEditMode"]');
await page.locator('.card-wrap', { has: page.locator('.note-dot') }).first().hover();
await page.locator('.card-note-btn:visible').first().click();
assert.equal(await page.inputValue('#global-notes-ta'), 'hello **note**');
await page.locator('[data-action="closeGlobalNote"]').click();
await page.keyboard.press('e');
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await page.locator('body.edit-mode').waitFor();
step('duplicate, drag, note');

await page.click('.export-btn');
assert.ok(JSON.parse(await page.inputValue('#export-ta')).tabs.length === 4);
await page.click('#ep-tab-static');
const [file] = await Promise.all([page.waitForEvent('download'), page.click('#static-dl-btn')]);
const html = await readFile(await file.path(), 'utf8');
await page.click('#export-modal [data-action="closeModal"]');
const still = await context.newPage();
watch(still);
await still.setContent(html);
await still.locator('a.card').first().click({ button: 'right' });
assert.equal(await still.locator('#m-local').isEnabled(), true);
await still.locator('#q').fill('zzz');
assert.equal(await still.locator('a.card:visible').count(), 0);
await still.close();
step('export and static file');

await page.click('.version-badge');
await page.locator('.changelog-entry').first().waitFor();
await page.keyboard.press('Escape');

assert.equal(conflicts, 0, 'no save may be refused while only one window edits');

// A save from a stale window is refused and the newer data is shown.
const current = await (await fetch(`${BASE}/api/data`)).json();
const login = await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'X-Requested-With': 'test' }, body: JSON.stringify({ password: 'changeme' }) });
current.data.title = 'From elsewhere';
await fetch(`${BASE}/api/data`, { method: 'PUT', headers: { 'X-Requested-With': 'test', Cookie: login.headers.get('set-cookie').split(';')[0] }, body: JSON.stringify(current) });
await page.fill('#inp-subtitle', 'stale edit');
await page.locator('#save-status', { hasText: 'Changed elsewhere' }).waitFor();
assert.equal(await page.inputValue('#inp-title'), 'From elsewhere');
assert.equal((await saved()).title, 'From elsewhere');
step('stale window cannot overwrite');

// An expired session asks for the password again and then saves the pending change.
await context.clearCookies();
await page.fill('#inp-subtitle', 'kept');
await page.locator('#pw-unlock-modal.open').waitFor();
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await settle();
assert.equal((await saved()).subtitle, 'kept');
step('expired session keeps the change');

// A long name must not widen its column, with or without the hover button.
const widths = () => page.$$eval('.col-wrap', cols => cols.map(c => Math.round(c.getBoundingClientRect().width)));
await page.locator('.card').first().hover();
await page.locator('[data-action="editItem"]').first().click();
await page.fill('#inp-name', 'A very long item name that cannot fit inside one column '.repeat(3));
await page.click('#item-save-btn');
await page.click('[data-action="toggleEditMode"]');
await page.locator('body:not(.edit-mode)').waitFor();
const before = await widths();
assert.equal(new Set(before).size, 1, `unequal columns: ${before}`);
await page.locator('.card').first().hover();
await page.locator('.card-note-btn:visible').first().waitFor();
assert.deepEqual(await widths(), before);
await page.keyboard.press('e');
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await page.locator('body.edit-mode').waitFor();
step('long names keep columns equal');

// The header of a fresh dashboard is checked by the tests above; here the logo can be chosen again.
await page.click('#logo-el');
await page.locator('#logo-emoji-grid [data-arg="logo.svg"]').click();
await page.click('#logo-modal [data-action="saveLogo"]');
await settle();
assert.equal((await saved()).logo, 'logo.svg');
await page.waitForFunction(() => document.querySelector('#logo-el img')?.naturalWidth > 0);
assert.equal(await page.getAttribute('link[rel="icon"]', 'href'), 'logo.svg');
await page.click('[data-action="openExportModal"]');
await page.click('[data-action="showStaticPanel"]');
const [exported] = await Promise.all([page.waitForEvent('download'), page.click('#static-dl-btn')]);
assert.match(await readFile(await exported.path(), 'utf8'), /<div class="logo logo-own"><img src="data:image\/svg\+xml;base64,/);
await page.keyboard.press('Escape');
await page.screenshot({ path: '/shots/logo.png', clip: { x: 0, y: 0, width: 600, height: 90 } });
step('DashMood logo, favicon and static export');

// Switching the public IP off hides it and stops the outside request, also after a reload.
await page.click('[data-action="openSettings"]');
await page.click('#settings-ip-btn');
await page.click('#settings-modal .modal-foot-compact button');
await settle();
assert.equal((await saved()).showIp, false);
assert.equal(await page.locator('#ip-chip').isVisible(), false);
let asked = 0;
const count = request => { if (request.url().includes('wtfismyip')) asked++; };
page.on('request', count);
await page.reload();
await page.locator('a.card').first().waitFor();
await page.waitForTimeout(800);
assert.equal(asked, 0);
assert.equal(await page.locator('#ip-chip').isVisible(), false);
page.off('request', count);
await page.keyboard.press('e');
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await page.locator('body.edit-mode').waitFor();
assert.equal((await page.request.get(new URL('manifest.webmanifest', page.url()).href)).headers()['content-type'], 'application/manifest+json');
step('public IP switch and home-screen manifest');

// A dropped link and a pasted address open the Add item dialog already filled in.
const send = (type, selector, data) => page.evaluate(([type, selector, data]) => {
  const transfer = new DataTransfer();
  for (const [key, value] of Object.entries(data)) transfer.setData(key, value);
  const target = document.querySelector(selector);
  if (type === 'paste') return target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }));
  for (const name of ['dragover', 'drop']) target.dispatchEvent(new DragEvent(name, { dataTransfer: transfer, bubbles: true, cancelable: true }));
}, [type, selector, data]);
const items = () => page.locator('.col-wrap').first().locator('a.card').count();
const had = await items();
await send('drop', '.col-wrap', { 'text/uri-list': 'https://docs.example.com/start', 'text/html': '<a href="https://docs.example.com/start">Team docs</a>' });
assert.equal(await page.inputValue('#inp-name'), 'Team docs');
assert.equal(await page.inputValue('#inp-url'), 'https://docs.example.com/start');
await page.click('#item-save-btn');
assert.equal(await items(), had + 1);
await send('paste', 'body', { 'text/plain': '192.168.1.10:8096' });
assert.equal(await page.inputValue('#inp-url'), 'http://192.168.1.10:8096');
await page.keyboard.press('Escape');
await send('paste', 'body', { 'text/plain': 'just some words' });
assert.equal(await page.locator('#item-modal.open').count(), 0);
step('drop and paste a link');

// Only the selected tab shows edit buttons, and the others can still be opened.
assert.equal(await page.locator('.tab-edit-row:visible').count(), 1);
if (await page.locator('.tab-wrap').count() < 2) {
  await page.click('.add-tab-btn');
  await page.fill('#inp-tab-name', 'Second');
  await page.keyboard.press('Enter');
}
await page.locator('.tab-wrap:not(.current) .tab-link').first().click();
assert.equal(await page.locator('.tab-edit-row:visible').count(), 1);
const order = () => page.$$eval('.tab-wrap', tabs => tabs.map(t => t.dataset.tabid));
const was = await order();
await page.locator('.tab-wrap:not(.current) .tab-link').first().dragTo(page.locator('.tab-wrap.current'));
assert.notDeepEqual(await order(), was, 'an unselected tab can still be dragged');
step('edit buttons on the selected tab only');

// Screenshots of the Material 3 skin, viewing and theme dialog.
await page.click('.gradient-btn');
await page.click('#skin-btn-m3');
await page.locator('.preset-card').nth(2).click();
await page.click('[data-action="applyGradient"]');
await until(d => d.uiSkin === 'm3');
await page.click('[data-action="toggleEditMode"]');
await page.locator('body:not(.edit-mode)').waitFor();
await page.locator('[data-action="openTab"]').first().click();
await page.locator('a.card').first().hover();
await page.waitForTimeout(900);
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('dash', 'm3') });
await page.click('a.card', { button: 'right' });
await page.waitForTimeout(700);
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('dash', 'm3-menu') });
await page.keyboard.press('Escape');
await page.keyboard.press('e');
await page.fill('#pw-unlock-inp', 'changeme');
await page.keyboard.press('Enter');
await page.locator('body.edit-mode').waitFor();
await page.click('.gradient-btn');
await page.waitForTimeout(700);
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('dash', 'm3-dialog') });
await page.click('#gradient-modal [data-action="closeGradientModal"]');
step('material 3 skin');

// Long press on a phone opens the menu and does not follow the link.
const phone = await browser.newContext({ ...devices['iPhone 13'] });
await phone.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.fulfill({ status: 200, body: '' }));
const mobile = await phone.newPage();
watch(mobile);
await mobile.goto(BASE);
await mobile.locator('a.card').first().waitFor();
await mobile.evaluate(async () => {
  const card = document.querySelector('a.card');
  const box = card.getBoundingClientRect();
  const touch = new Touch({ identifier: 1, target: card, clientX: box.x + 30, clientY: box.y + 20 });
  card.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch], changedTouches: [touch] }));
  await new Promise(r => setTimeout(r, 700));
  card.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [touch] }));
  card.click();
});
await mobile.locator('#card-menu:not([hidden])').waitFor();
assert.equal(phone.pages().length, 1);
step('long press');

await page.screenshot({ path: process.env.SHOT || '/tmp/dashmood.png' });
await browser.close();
assert.deepEqual(problems, []);
console.log('ALL PASSED');
