import { api } from './api.js';
import { $$ } from './dom.js';
import { state, findItem } from './state.js';

const results = new Map(); // item id -> { url, up, status }
const timers = new Map(); // item id -> { url, interval, handle }

const label = result => (!result ? 'Checking…' : result.up ? '✓ Reachable' : `✗ Unreachable${result.status ? ` (${result.status})` : ''}`);

export function statusOf(item) {
  const result = results.get(item.id);
  const current = result?.url === item.url ? result : null;
  return { className: current ? (current.up ? 'up' : 'down') : 'checking', title: label(current) };
}

function paint(id) {
  const found = findItem(id);
  if (!found) return;
  const { className, title } = statusOf(found.item);
  for (const el of $$(`[data-status-id="${id}"]`)) {
    el.className = `card-icon-wrap ${className}`;
    el.title = title;
  }
}

async function check(id, retry = true) {
  const found = findItem(id);
  if (!found) return;
  const { url } = found.item;
  try {
    results.set(id, { url, ...(await api.status(id)) });
  } catch (error) {
    // A new item is unknown to the server until its save has landed.
    if (error.status === 404 && retry) return void setTimeout(() => check(id, false), 1500);
    results.set(id, { url, up: false });
  }
  paint(id);
}

// One timer per visible status item, restarted when its address or the interval changes.
export function startStatusChecks() {
  const visible = new Set($$('[data-status-id]').map(el => Number(el.dataset.statusId)));
  for (const [id, timer] of timers) {
    const item = findItem(id)?.item;
    if (!visible.has(id) || item?.url !== timer.url || timer.interval !== state.data.statusInterval) {
      clearInterval(timer.handle);
      timers.delete(id);
    }
  }
  let index = 0;
  for (const id of visible) {
    const item = findItem(id)?.item;
    if (!item || timers.has(id) || !item.url || item.url === '#') continue;
    setTimeout(() => check(id), 600 + index++ * 300);
    const interval = state.data.statusInterval;
    timers.set(id, { url: item.url, interval, handle: setInterval(() => check(id), interval * 1000) });
  }
}
