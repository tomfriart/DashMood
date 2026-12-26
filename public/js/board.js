// Header, tab bar, columns and cards.
import { $, $$, h, register, openModal, closeModal, onModalClose, focusSoon, invalid, showConfirm } from './dom.js';
import { state, hooks, activeTab, findItem, findColumn, save, pushUndo } from './state.js';
import { TAB_ICONS, COL_ICONS, SVG_ICONS } from './constants.js';
import { safeHref, randomId, nextItemId, isLogoImage } from './model.js';
import { itemIcon, tabIcon, colIcon } from './icons.js';
import { statusOf, startStatusChecks } from './status.js';
import { toggleEditMode } from './session.js';
import { openSettings } from './settings.js';
import { applyTheme } from './theme.js';
import { syncPublicIP } from './ip.js';
import { openItemModal, openMoveItemModal } from './items.js';
import { closeSearch } from './search.js';

// ── Header ──
export function logoHTML(logo) {
  return isLogoImage(logo) ? `<img src="${h(logo)}" alt="logo">` : h(logo);
}
function renderHeader() {
  const { data } = state;
  if (document.activeElement !== $('inp-title')) $('inp-title').value = data.title;
  if (document.activeElement !== $('inp-subtitle')) $('inp-subtitle').value = data.subtitle;
  $('logo-el').innerHTML = logoHTML(data.logo);
  syncPublicIP();
  document.title = `${data.subtitle} • ${data.title}`;
  const icon = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='85' x='50%' text-anchor='middle'>${h(data.logo)}</text></svg>`;
  document.querySelector("link[rel='icon']").href = isLogoImage(data.logo) ? data.logo : `data:image/svg+xml,${encodeURIComponent(icon)}`;
}

// ── Cards and columns ──
function cardHTML(col, item) {
  const id = item.id;
  const hasNote = !!item.note.trim();
  const accent = item.accent ? `border-left:3px solid ${item.accent};padding-left:10px` : '';
  const tags = item.tags.length ? `<div class="card-tags">${item.tags.map(t => `<span class="card-tag">#${h(t)}</span>`).join('')}</div>` : '';
  let icon = `<div class="card-icon">${itemIcon(item.icon)}</div>`;
  if (item.statusCheck) {
    const { className, title } = statusOf(item);
    icon = `<div class="card-icon-wrap ${className}" data-status-id="${id}" title="${h(title)}">${icon}</div>`;
  }
  const button = (cls, action, title, glyph) => `<button class="${cls}" data-action="${action}" data-arg="${id}" title="${title}">${glyph}</button>`;
  return `<div class="card-wrap" id="cw-${id}">
    <a class="card" href="${h(safeHref(item.url) || '#')}" target="_blank" rel="noopener noreferrer"
      draggable="${state.editMode}" data-item-id="${id}" data-col-id="${h(col.id)}" style="${accent}">
      <span class="drag-handle">⠿</span>
      ${icon}
      <div class="card-info">
        <div class="card-name">${h(item.name)}</div>
        <div class="card-desc">${h(item.desc)}</div>
        ${tags}
      </div>
      <div class="card-actions">
        ${button('card-edit', 'editItem', 'Edit', '✎')}
        ${button('card-dupe', 'dupeItem', 'Duplicate', '⧉')}
        ${button('card-move', 'moveItem', 'Move to tab', '↗')}
        ${button('card-delete', 'deleteItem', 'Remove', '✕')}
      </div>
      ${hasNote ? '<div class="note-dot"></div>' : ''}
      ${state.editMode || hasNote ? button('card-note-btn', 'toggleNote', state.editMode ? 'Edit note' : 'View note', state.editMode ? '✏️' : '👁') : ''}
    </a>
  </div>`;
}

function columnHTML(col) {
  const id = h(col.id);
  const hidden = `${col.items.length} item${col.items.length !== 1 ? 's' : ''} hidden`;
  return `<div class="col-wrap${col.collapsed ? ' is-collapsed' : ''}" data-colid="${id}">
    <div class="column-header">
      <button class="col-collapse-btn" data-action="toggleCollapse" data-arg="${id}" title="${col.collapsed ? 'Expand' : 'Collapse'}">▾</button>
      <span class="col-drag-handle" title="Drag to reorder">⠿</span>
      <div class="column-title-wrap">
        <span class="col-icon">${colIcon(col.icon)}</span>
        <input class="col-icon-input" value="${h(col.icon)}" maxlength="4" title="Type an emoji/symbol" data-change="setColIconText" data-arg="${id}">
        <button class="col-icon-pick-btn" data-action="openColIconModal" data-arg="${id}" title="Choose icon">▾</button>
        <span class="column-title-text">${h(col.title)}</span>
        <input class="column-title-input" value="${h(col.title)}" data-input="renameColumn" data-arg="${id}" placeholder="Column name">
      </div>
      <div class="col-actions">
        <button class="move-col-btn" data-action="openMoveColModal" data-arg="${id}" title="Move to tab">↗</button>
        <button class="del-col-btn" data-action="deleteColumn" data-arg="${id}" title="Delete column">✕</button>
      </div>
    </div>
    <div class="col-collapsed-hint">${hidden}</div>
    <div class="card-list" data-colid="${id}">
      ${col.items.map(item => cardHTML(col, item)).join('')}
      <div class="ghost-item" data-action="addItem" data-arg="${id}"><span style="font-size:15px;opacity:.5">＋</span> Add item</div>
    </div>
  </div>`;
}

export function renderGrid() {
  const tab = activeTab();
  const grid = $('main-grid');
  grid.style.gridTemplateColumns = `repeat(${tab.colCount},minmax(0,1fr))`;
  if (!tab.columns.length) {
    grid.innerHTML = state.editMode
      ? '<div class="empty-tab ghost-col" style="grid-column:1/-1" data-action="openColModal"><div class="ghost-icon">＋</div><div>Add a column to get started.</div></div>'
      : '<div class="empty-tab"><div class="empty-tab-icon">＋</div><div>This tab is empty.</div></div>';
  } else {
    grid.innerHTML = tab.columns.map(columnHTML).join('')
      + '<div class="ghost-col" data-action="openColModal"><div class="ghost-icon">＋</div><div>Add column</div></div>';
  }
  startStatusChecks();
}

// ── Tab bar ──
function tabHTML(tab) {
  const id = h(tab.id);
  const button = (action, title, glyph, cls = 'tab-icon-btn', style = '') =>
    `<button class="${cls}" data-action="${action}" data-arg="${id}" title="${title}"${style ? ` style="${style}" data-hov` : ''}>${glyph}</button>`;
  const tint = (rgb, text) => `background:rgba(${rgb},.35);color:${text};border-color:rgba(${rgb},.3)`;
  return `<div class="tab-wrap${tab.id === activeTab().id ? ' current' : ''}" data-tabid="${id}" draggable="${state.editMode}">
    <span class="tab-drag-handle">⠿</span>
    <a href="#" class="tab-link${tab.id === activeTab().id ? ' active' : ''}" data-action="openTab" data-arg="${id}" draggable="false">
      <span class="tab-icon-display">${tabIcon(tab.icon, '15px')}</span>${h(tab.label)}</a>
    <div class="tab-edit-row">
      ${button('openTabIconModal', 'Change icon', tabIcon(tab.icon, '15px'))}
      ${button('switchTab', 'Click to switch tab', h(tab.label), 'tab-rename-btn')}
      ${button('renameTab', 'Rename tab', '✎', 'tab-icon-btn', tint('91,106,240', 'var(--accent2)'))}
      ${button('duplicateTab', 'Duplicate tab', '⧉', 'tab-icon-btn', tint('80,227,164', '#50e3a4'))}
      ${button('openTabSettings', 'Column count', '⊞', 'tab-icon-btn', tint('167,139,250', '#a78bfa'))}
      ${button('deleteTab', 'Delete tab', '✕', 'tab-del')}
    </div>
  </div>`;
}

export function renderNav() {
  $('main-nav').innerHTML = `${state.data.tabs.map(tabHTML).join('')}
    <div class="spacer"></div>
    <button class="add-tab-btn" data-action="openTabModal">＋ Add tab</button>
    ${state.editMode ? '<button class="settings-btn" data-action="openSettings" style="background:rgba(255,180,50,.1);border-color:rgba(255,180,50,.35);color:rgba(255,180,50,.85);font-size:12px">⚙ Settings</button>' : ''}
    <span id="save-status" role="status" style="font-family:'IBM Plex Mono',monospace;font-size:9px;opacity:0;transition:opacity .4s;white-space:nowrap;flex-shrink:0;letter-spacing:.3px"></span>
    <button class="settings-btn${state.editMode ? ' active' : ''}" data-action="toggleEditMode" title="${state.editMode ? 'Exit edit mode' : 'Enter edit mode'}"><span class="gear">⚙</span></button>`;
  setTimeout(checkNavOverflow, 0);
}
export function checkNavOverflow() {
  const nav = $('main-nav');
  $('nav-wrap').classList.toggle('overflows', nav.scrollWidth > nav.clientWidth + 4);
}

export function render() {
  applyTheme();
  renderHeader();
  renderNav();
  renderGrid();
  closeSearch();
}
hooks.render = render;

const changed = () => { save(); render(); };
export function activateTab(id) {
  state.activeTabId = id;
  renderNav();
  renderGrid();
  closeSearch();
}

// ── Items ──
function dupeItem(id) {
  const { col, item } = findItem(id);
  col.items.splice(col.items.indexOf(item) + 1, 0, { ...structuredClone(item), id: nextItemId(state.data), name: `${item.name} (copy)` });
  changed();
}
function deleteItem(id) {
  const { col, item } = findItem(id);
  showConfirm('Remove item', `Remove "${item.name}"?`, () => {
    pushUndo(`"${item.name}" removed`);
    col.items = col.items.filter(i => i.id !== id);
    changed();
  });
}

// ── Columns ──
let movingColumn = null;
let iconColumn = null;
let pickedColIcon = '';

function toggleCollapse(id) {
  const col = findColumn(id);
  col.collapsed = !col.collapsed;
  save(); // a visitor's collapse is not stored
  renderGrid();
}
function openColModal() {
  $('inp-col-name').value = '';
  openModal('col-modal');
  focusSoon('inp-col-name');
}
export function addColumn() {
  const title = $('inp-col-name').value.trim();
  if (!title) return invalid('inp-col-name');
  activeTab().columns.push({ id: randomId('c'), icon: '≡', title, collapsed: false, items: [] });
  closeModal('col-modal');
  changed();
}
function deleteColumn(id) {
  const tab = activeTab();
  const col = findColumn(id);
  const n = col.items.length;
  showConfirm('Delete column', `Delete "${col.title}"${n ? ` and its ${n} item${n !== 1 ? 's' : ''}` : ' (empty)'}?`, () => {
    pushUndo(`Column "${col.title}" deleted (${n} item${n !== 1 ? 's' : ''})`);
    tab.columns = tab.columns.filter(c => c.id !== id);
    changed();
  });
}
function openMoveColModal(id) {
  const others = state.data.tabs.filter(t => t.id !== activeTab().id);
  if (!others.length) return alert('No other tabs available.');
  movingColumn = id;
  $('move-col-tab-sel').innerHTML = others.map(t => `<option value="${h(t.id)}">${t.icon.startsWith('svg:') ? '' : h(t.icon)} ${h(t.label)}</option>`).join('');
  openModal('move-col-modal');
}
function confirmMoveColumn() {
  const source = activeTab();
  const target = state.data.tabs.find(t => t.id === $('move-col-tab-sel').value);
  const index = source.columns.findIndex(c => c.id === movingColumn);
  if (!target || index < 0) return;
  target.columns.push(...source.columns.splice(index, 1));
  closeModal('move-col-modal');
  changed();
}

// ── Icon pickers ──
const emojiButtons = (icons, current, action) => icons.map(e =>
  `<div class="emoji-btn${e === current ? ' selected' : ''}" data-action="${action}" data-arg="${h(e)}">${h(e)}</div>`).join('');
const svgButtons = (current, action) => Object.entries(SVG_ICONS).map(([key, markup]) =>
  `<div class="emoji-btn${current === `svg:${key}` ? ' selected' : ''}" data-action="${action}" data-arg="svg:${h(key)}" title="${h(key)}" style="display:flex;align-items:center;justify-content:center;padding:6px;color:var(--text)">${markup}</div>`).join('');
const markSelected = (root, value) => {
  for (const el of $$(`#${root} .emoji-btn`)) el.classList.toggle('selected', el.dataset.arg === value);
};

function openColIconModal(id) {
  iconColumn = id;
  const current = findColumn(id).icon;
  pickedColIcon = current;
  $('inp-col-icon-custom').value = current.startsWith('svg:') ? '' : current;
  $('col-icon-preview-el').innerHTML = tabIcon(current, '28px');
  $('col-icon-grid').innerHTML = emojiButtons(COL_ICONS, current, 'pickColIcon');
  $('col-svg-icon-grid').innerHTML = svgButtons(current, 'pickColIcon');
  openModal('col-icon-modal');
}
function pickColIcon(value) {
  pickedColIcon = value;
  $('inp-col-icon-custom').value = value.startsWith('svg:') ? '' : value;
  $('col-icon-preview-el').innerHTML = tabIcon(value, '28px');
  markSelected('col-icon-modal', value);
}
export function saveColIcon() {
  const col = findColumn(iconColumn);
  if (col) col.icon = $('inp-col-icon-custom').value.trim() || pickedColIcon || '≡';
  closeModal('col-icon-modal');
  changed();
}

let iconTab = null;
let pickedTabIcon = '';
function openTabIconModal(id) {
  iconTab = id;
  const current = state.data.tabs.find(t => t.id === id).icon;
  pickedTabIcon = current;
  $('inp-tab-icon-custom').value = current.startsWith('svg:') ? '' : current;
  $('tab-icon-preview-el').innerHTML = tabIcon(current, '28px');
  $('tab-icon-grid').innerHTML = emojiButtons(TAB_ICONS, current, 'pickTabIcon');
  $('tab-svg-icon-grid').innerHTML = svgButtons(current, 'pickTabIcon');
  openModal('tab-icon-modal');
}
function pickTabIcon(value) {
  pickedTabIcon = value;
  $('inp-tab-icon-custom').value = value.startsWith('svg:') ? '' : value;
  $('tab-icon-preview-el').innerHTML = tabIcon(value, '28px');
  markSelected('tab-icon-modal', value);
}
export function saveTabIcon() {
  const tab = state.data.tabs.find(t => t.id === iconTab);
  if (tab) tab.icon = $('inp-tab-icon-custom').value.trim() || pickedTabIcon || '🏠';
  closeModal('tab-icon-modal');
  changed();
}

// ── Tabs ──
let newTabIcon = '🏠';
function openTabModal() {
  newTabIcon = '🏠';
  $('inp-tab-name').value = '';
  $('new-tab-icon-grid').innerHTML = emojiButtons(TAB_ICONS, newTabIcon, 'pickNewTabIcon')
    + '<div style="grid-column:1/-1;font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:var(--muted);font-family:\'IBM Plex Mono\',monospace;margin:8px 0 4px">SVG Icons</div>'
    + svgButtons('', 'pickNewTabIcon');
  openModal('tab-modal');
  focusSoon('inp-tab-name');
}
export function addTab() {
  const label = $('inp-tab-name').value.trim();
  if (!label) return invalid('inp-tab-name');
  const id = randomId('tab');
  state.data.tabs.push({ id, label, icon: newTabIcon, colCount: 4, columns: [] });
  state.activeTabId = id;
  closeModal('tab-modal');
  changed();
}
function deleteTab(id) {
  if (state.data.tabs.length <= 1) return;
  const tab = state.data.tabs.find(t => t.id === id);
  showConfirm('Delete tab', `Delete "${tab.label}" and all its columns?`, () => {
    pushUndo(`Tab "${tab.label}" deleted`);
    state.data.tabs = state.data.tabs.filter(t => t.id !== id);
    if (state.activeTabId === id) state.activeTabId = state.data.tabs[0].id;
    changed();
  });
}
function duplicateTab(id) {
  const index = state.data.tabs.findIndex(t => t.id === id);
  const clone = structuredClone(state.data.tabs[index]);
  clone.id = randomId('tab');
  clone.label += ' (copy)';
  let next = nextItemId(state.data);
  for (const col of clone.columns) {
    col.id = randomId('c');
    for (const item of col.items) item.id = next++;
  }
  state.data.tabs.splice(index + 1, 0, clone);
  state.activeTabId = clone.id;
  changed();
}
function renameTab(el, id) {
  const tab = state.data.tabs.find(t => t.id === id);
  const wrap = el.closest('.tab-wrap');
  const input = document.createElement('input');
  input.value = tab.label;
  input.setAttribute('aria-label', 'Tab name');
  input.style.cssText = 'font-size:12px;padding:2px 7px;border-radius:6px;border:1px solid var(--accent);background:var(--bg);color:var(--text);outline:none;width:90px;height:26px';
  wrap.draggable = false; // otherwise text cannot be selected
  let done = false;
  const finish = keep => {
    if (done) return;
    done = true;
    if (keep && input.value.trim()) tab.label = input.value.trim();
    save();
    renderNav();
  };
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    finish(event.key === 'Enter');
  });
  wrap.querySelector('.tab-rename-btn').replaceWith(input);
  input.focus();
  input.select();
}

let settingsTab = null;
function paintColCount(current) {
  $('col-count-row').innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<button data-action="setColCount" data-arg="${n}" aria-pressed="${n === current}"
    style="flex:1;padding:8px 4px;background:${n === current ? 'rgba(91,106,240,.25)' : 'var(--surface2)'};border:1px solid ${n === current ? 'var(--accent)' : 'var(--border)'};border-radius:7px;color:${n === current ? 'var(--accent2)' : 'var(--muted)'};cursor:pointer;font-family:'IBM Plex Mono',monospace;font-size:13px">${n}</button>`).join('');
}
function openTabSettings(id) {
  settingsTab = id;
  paintColCount(state.data.tabs.find(t => t.id === id).colCount);
  openModal('tab-settings-modal');
}
function setColCount(n) {
  const tab = state.data.tabs.find(t => t.id === settingsTab);
  if (!tab) return;
  tab.colCount = n;
  paintColCount(n);
  save();
  renderGrid();
}
onModalClose('tab-settings-modal', () => { settingsTab = null; });

// ── Drag and drop (edit mode) ──
let drag = null; // { type: 'tab'|'col'|'item', id }
const target = event => {
  if (!drag) return null;
  if (drag.type === 'tab') return event.target.closest('.tab-wrap');
  if (drag.type === 'col') return event.target.closest('.col-wrap');
  return event.target.closest('a.card[data-item-id]') || event.target.closest('.card-list');
};
const clearMarks = () => {
  for (const cls of ['tab-drag-over', 'col-drag-over', 'drag-over', 'drop-active']) {
    for (const el of $$(`.${cls}`)) el.classList.remove(cls);
  }
};
function move(array, from, to) {
  if (from < 0 || to < 0 || from === to) return;
  array.splice(to, 0, ...array.splice(from, 1));
}
function moveItemTo(id, colId, beforeId) {
  const source = findItem(id);
  const col = findColumn(colId);
  if (!source || !col || beforeId === id) return;
  // Dropping on the empty part of the item's own column does nothing.
  if (beforeId === null && source.col === col) return;
  source.col.items.splice(source.col.items.indexOf(source.item), 1);
  const index = beforeId === null ? col.items.length : col.items.findIndex(i => i.id === beforeId);
  col.items.splice(index, 0, source.item);
}

document.addEventListener('mousedown', event => {
  const column = event.target.closest('.col-wrap');
  if (column) column.draggable = state.editMode && !!event.target.closest('.col-drag-handle');
});
document.addEventListener('dragstart', event => {
  if (!state.editMode || !event.target.closest) return;
  const card = event.target.closest('a.card[data-item-id]');
  const col = event.target.closest('.col-wrap');
  const tab = event.target.closest('.tab-wrap');
  if (card) drag = { type: 'item', id: Number(card.dataset.itemId), el: card, cls: 'dragging' };
  else if (tab) drag = { type: 'tab', id: tab.dataset.tabid, el: tab, cls: 'tab-dragging' };
  else if (col) drag = { type: 'col', id: col.dataset.colid, el: col, cls: 'col-dragging' };
  else return;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', drag.type);
  const { el, cls } = drag;
  setTimeout(() => el.classList.add(cls), 0);
});
document.addEventListener('dragover', event => {
  const over = target(event);
  if (!over) return;
  event.preventDefault();
  clearMarks();
  if (over !== drag.el) {
    over.classList.add(drag.type === 'tab' ? 'tab-drag-over' : drag.type === 'col' ? 'col-drag-over' : over.matches('.card-list') ? 'drop-active' : 'drag-over');
  }
});
document.addEventListener('drop', event => {
  const over = target(event);
  if (!over) return;
  event.preventDefault();
  const { type, id } = drag;
  if (type === 'tab') {
    const tabs = state.data.tabs;
    move(tabs, tabs.findIndex(t => t.id === id), tabs.findIndex(t => t.id === over.dataset.tabid));
  } else if (type === 'col') {
    const cols = activeTab().columns;
    move(cols, cols.findIndex(c => c.id === id), cols.findIndex(c => c.id === over.dataset.colid));
  } else if (over.matches('.card-list')) {
    moveItemTo(id, over.dataset.colid, null);
  } else {
    moveItemTo(id, over.dataset.colId, Number(over.dataset.itemId));
  }
  drag = null;
  clearMarks();
  changed();
});
document.addEventListener('dragend', () => {
  drag?.el.classList.remove(drag.cls);
  drag = null;
  clearMarks();
});

// Cards open their link only outside edit mode and only when they have one.
document.addEventListener('click', event => {
  const card = event.target.closest('a.card');
  if (card && (state.editMode || card.getAttribute('href') === '#')) event.preventDefault();
});

const arg = el => el.dataset.arg;
register({
  toggleEditMode,
  onTitleInput: el => { state.data.title = el.value || 'Dashboard'; save(); },
  onSubtitleInput: el => { state.data.subtitle = el.value || 'DashMood'; save(); },
  openTab: (el, event) => { event.preventDefault(); activateTab(arg(el)); },
  switchTab: el => activateTab(arg(el)),
  navScroll: el => $('main-nav').scrollBy({ left: Number(arg(el)) * 200, behavior: 'smooth' }),
  openSettings: () => openSettings('general'),
  addItem: el => openItemModal(arg(el)),
  editItem: el => { const { col, item } = findItem(arg(el)); openItemModal(col.id, item.id); },
  dupeItem: el => dupeItem(Number(arg(el))),
  deleteItem: el => deleteItem(Number(arg(el))),
  moveItem: el => openMoveItemModal(Number(arg(el))),
  toggleCollapse: el => toggleCollapse(arg(el)),
  renameColumn: el => {
    const col = findColumn(arg(el));
    if (!col || !el.value.trim()) return;
    col.title = el.value.trim();
    save();
  },
  setColIconText: el => { findColumn(arg(el)).icon = el.value.trim() || '≡'; changed(); },
  openColModal,
  closeColModal: () => closeModal('col-modal'), addColumn,
  deleteColumn: el => deleteColumn(arg(el)),
  openMoveColModal: el => openMoveColModal(arg(el)),
  closeMoveColModal: () => closeModal('move-col-modal'), confirmMoveColumn,
  openColIconModal: el => openColIconModal(arg(el)),
  pickColIcon: el => pickColIcon(arg(el)),
  updateColIconPreview: el => { $('col-icon-preview-el').textContent = el.value || '?'; },
  closeColIconModal: () => closeModal('col-icon-modal'), saveColIcon,
  openTabIconModal: el => openTabIconModal(arg(el)),
  pickTabIcon: el => pickTabIcon(arg(el)),
  updateTabIconPreview: el => { $('tab-icon-preview-el').textContent = el.value || '?'; },
  closeTabIconModal: () => closeModal('tab-icon-modal'), saveTabIcon,
  openTabModal, addTab,
  pickNewTabIcon: el => { newTabIcon = arg(el); markSelected('new-tab-icon-grid', newTabIcon); },
  closeTabModal: () => closeModal('tab-modal'),
  deleteTab: el => deleteTab(arg(el)),
  duplicateTab: el => duplicateTab(arg(el)),
  renameTab: el => renameTab(el, arg(el)),
  openTabSettings: el => openTabSettings(arg(el)),
  setColCount: el => setColCount(Number(arg(el))),
  closeTabSettings: () => closeModal('tab-settings-modal'),
});
