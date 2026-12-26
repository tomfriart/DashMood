import { $, h, register } from './dom.js';
import { state } from './state.js';
import { safeHref } from './model.js';
import { itemIcon, tabIcon } from './icons.js';

const scope = { name: true, desc: true, tags: true };
let visible = false;

const query = () => $('search-inp').value.trim().toLowerCase();
function highlight(text, q) {
  const i = text.toLowerCase().indexOf(q);
  return i < 0 ? h(text) : `${h(text.slice(0, i))}<mark>${h(text.slice(i, i + q.length))}</mark>${h(text.slice(i + q.length))}`;
}
const card = (item, q) => `<a class="card" href="${h(safeHref(item.url) || '#')}" target="_blank" rel="noopener noreferrer" data-item-id="${item.id}" style="${item.accent ? `border-left:3px solid ${item.accent};padding-left:10px` : ''}">
  <div class="card-icon">${itemIcon(item.icon)}</div>
  <div class="card-info">
    <div class="card-name">${highlight(item.name, q)}</div>
    <div class="card-desc">${highlight(item.desc, q)}</div>
    ${!state.data.hideTags && item.tags.length ? `<div class="card-tags">${item.tags.map(t => `<span class="card-tag">#${h(t)}</span>`).join('')}</div>` : ''}
  </div>
</a>`;
const plural = n => `${n} result${n !== 1 ? 's' : ''}`;

function removeResults() {
  $('search-results-overlay')?.remove();
  $('main-grid').style.display = '';
  $('search-count').textContent = '';
}
function run() {
  const q = query();
  $('search-clear').classList.toggle('visible', !!q);
  if (!q) return removeResults();
  const matches = item => (scope.name && item.name.toLowerCase().includes(q))
    || (scope.desc && item.desc.toLowerCase().includes(q))
    || (scope.tags && item.tags.some(t => t.toLowerCase().includes(q)));
  let total = 0;
  const groups = state.data.tabs.map(tab => {
    const cols = tab.columns.map(col => ({ col, hits: col.items.filter(matches) })).filter(g => g.hits.length);
    const count = cols.reduce((sum, g) => sum + g.hits.length, 0);
    total += count;
    return { tab, cols, count };
  }).filter(g => g.count);

  if (!$('search-results-overlay')) {
    $('main-grid').insertAdjacentHTML('afterend', '<div id="search-results-overlay" style="padding:var(--gap)"></div>');
    $('main-grid').style.display = 'none';
  }
  $('search-results-overlay').innerHTML = total === 0
    ? `<div style="text-align:center;padding:64px 0;color:var(--muted);font-family:'IBM Plex Mono',monospace;font-size:13px">No results for "<strong style="color:var(--text)">${h(q)}</strong>"</div>`
    : groups.map(({ tab, cols, count }) => `<div style="margin-bottom:28px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;padding-bottom:8px;border-bottom:2px solid var(--border)">
        ${tabIcon(tab.icon, '18px', 'var(--accent2)')}
        <span style="font-size:13px;font-weight:600;color:var(--text);font-family:'IBM Plex Mono',monospace;letter-spacing:.5px">${h(tab.label)}</span>
        <span style="font-size:11px;color:var(--muted);margin-left:4px">${plural(count)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:20px">
        ${cols.map(({ col, hits }) => `<div style="display:flex;flex-direction:column;gap:4px;min-width:0">
          <div style="font-size:10px;font-family:'IBM Plex Mono',monospace;color:var(--muted);letter-spacing:.8px;text-transform:uppercase;padding:0 2px 4px;border-bottom:1px solid var(--border);margin-bottom:2px">${h(col.title)}</div>
          ${hits.map(item => card(item, q)).join('')}
        </div>`).join('')}
      </div>
    </div>`).join('');
  $('search-count').textContent = `${plural(total)} across ${groups.length} tab${groups.length !== 1 ? 's' : ''}`;
}

function clear() {
  $('search-inp').value = '';
  $('search-clear').classList.remove('visible');
  removeResults();
}
function show(on) {
  visible = on;
  $('header-search-wrap').classList.toggle('visible', on);
  $('search-toggle-btn').classList.toggle('active', on);
  $('search-scope-row').classList.toggle('hidden', !on);
  if (on) setTimeout(() => $('search-inp').focus(), 60);
  else clear();
}
export function focusSearch() {
  if (visible) $('search-inp').focus();
  else show(true);
}
export function hideSearch() { if (visible) show(false); }
// Called whenever the dashboard changes so results never go stale.
export function closeSearch() { if (query()) clear(); }

register({
  toggleSearch: () => show(!visible),
  onSearch: run,
  clearSearch: clear,
  toggleScope: el => {
    scope[el.dataset.arg] = !scope[el.dataset.arg];
    el.classList.toggle('on', scope[el.dataset.arg]);
    run();
  },
});
