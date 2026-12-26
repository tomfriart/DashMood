// The add/edit item dialog and moving items between columns.
import { $, $$, h, register, openModal, closeModal, onModalClose, focusSoon, invalid } from './dom.js';
import { state, hooks, activeTab, findItem, findColumn, save } from './state.js';
import { QUICK_ICONS } from './constants.js';
import { localHref, nextItemId } from './model.js';
import { isImageRef, itemIcon } from './icons.js';
import { renderMarkdown } from './notes.js';
import { hideImagePicker } from './images.js';

let columnId = null;
let itemId = null;
let tags = [];
let accent = '';
let movingId = null;

export function updateIconPreview() {
  const value = $('inp-icon').value.trim();
  $('icon-preview').innerHTML = isImageRef(value)
    ? `<img src="${h(value)}" alt="" style="width:34px;height:34px;border-radius:6px;object-fit:cover" data-fallback="❌">`
    : itemIcon(value);
  for (const el of $$('#quick-icons .icon-opt')) el.classList.toggle('selected', el.dataset.arg === value);
}
function renderTags() {
  for (const pill of $$('#tag-input-wrap .tag-pill')) pill.remove();
  $('tag-raw').insertAdjacentHTML('beforebegin', tags.map((tag, i) =>
    `<div class="tag-pill">#${h(tag)}<button class="tag-pill-x" data-action="removeTag" data-arg="${i}" title="Remove tag">✕</button></div>`).join(''));
}
function commitTag() {
  const tag = $('tag-raw').value.replace(/,/g, '').trim().toLowerCase().replace(/^#/, '');
  if (tag && !tags.includes(tag)) tags.push(tag);
  $('tag-raw').value = '';
  renderTags();
}
function renderSwatches() {
  $('accent-swatches').innerHTML = `<div class="accent-dot none-dot${accent === '' ? ' selected' : ''}" data-action="pickAccent" data-arg="" title="None">✕</div>`
    + state.data.accentPalette.map(c => `<div class="accent-dot${accent === c ? ' selected' : ''}" style="background:${c}" data-action="pickAccent" data-arg="${c}" title="${c}"></div>`).join('');
}
function switchNoteTab(tab) {
  const preview = tab === 'preview';
  $('note-preview-pane').innerHTML = renderMarkdown($('inp-note').value);
  $('note-preview-pane').style.display = preview ? 'block' : 'none';
  $('inp-note').style.display = preview ? 'none' : 'block';
  for (const [id, active] of [['note-tab-write', !preview], ['note-tab-preview', preview]]) {
    $(id).style.background = active ? 'var(--surface)' : 'var(--surface2)';
    $(id).style.color = active ? 'var(--accent2)' : 'var(--muted)';
  }
}

export function openItemModal(colId, id = null) {
  columnId = colId;
  itemId = id;
  const item = id === null ? null : findItem(id).item;
  tags = [...(item?.tags ?? [])];
  accent = item?.accent ?? '';
  $('item-modal-title').textContent = item ? '✎ Edit Item' : '➕ Add Item';
  $('item-save-btn').textContent = item ? 'Save Changes' : 'Add Item';
  $('inp-name').value = item?.name ?? '';
  $('inp-desc').value = item?.desc ?? '';
  $('inp-url').value = item && item.url !== '#' ? item.url : '';
  $('inp-local-url').value = item?.localUrl ?? '';
  $('inp-icon').value = item?.icon ?? '';
  $('inp-note').value = item?.note ?? '';
  $('inp-status').checked = !!item?.statusCheck;
  $('tag-raw').value = '';
  $('quick-icons').innerHTML = QUICK_ICONS.map(e => `<div class="icon-opt" data-action="selectIcon" data-arg="${e}">${e}</div>`).join('');
  switchNoteTab('write');
  updateIconPreview();
  renderSwatches();
  renderTags();
  openModal('item-modal');
  focusSoon('inp-name');
}

export function saveItem() {
  const name = $('inp-name').value.trim();
  if (!name) return invalid('inp-name');
  const col = findColumn(columnId);
  if (!col) return;
  commitTag();
  const fields = {
    name,
    desc: $('inp-desc').value.trim(),
    url: $('inp-url').value.trim() || '#',
    localUrl: $('inp-local-url').value.trim(),
    icon: $('inp-icon').value.trim() || '🌐',
    note: $('inp-note').value,
    statusCheck: $('inp-status').checked,
    tags: [...tags],
    accent,
  };
  const existing = col.items.find(i => i.id === itemId);
  if (existing) Object.assign(existing, fields);
  else col.items.push({ id: nextItemId(state.data), ...fields });
  closeModal('item-modal');
  save();
  hooks.render();
}

function fetchFavicon() {
  const address = $('inp-url').value.trim() || localHref($('inp-local-url').value);
  try {
    const { protocol, origin } = new URL(address);
    if (!protocol.startsWith('http')) throw new Error();
    $('inp-icon').value = `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(origin)}`;
    updateIconPreview();
  } catch {
    alert('Enter a valid URL first.');
  }
}

// ── Move item ──
function fillColumns() {
  const tab = state.data.tabs.find(t => t.id === $('move-item-tab-sel').value);
  const current = findItem(movingId)?.col.id;
  $('move-item-col-sel').innerHTML = tab?.columns.length
    ? tab.columns.map(c => `<option value="${h(c.id)}"${c.id === current ? ' selected' : ''}>${h(c.title)}</option>`).join('')
    : '<option value="">— no columns —</option>';
}
export function openMoveItemModal(id) {
  movingId = id;
  $('move-item-tab-sel').innerHTML = state.data.tabs.map(t =>
    `<option value="${h(t.id)}"${t.id === activeTab().id ? ' selected' : ''}>${t.icon.startsWith('svg:') ? '' : h(t.icon)} ${h(t.label)}</option>`).join('');
  fillColumns();
  openModal('move-item-modal');
}
function confirmMove() {
  const tab = state.data.tabs.find(t => t.id === $('move-item-tab-sel').value);
  const target = tab?.columns.find(c => c.id === $('move-item-col-sel').value);
  const source = findItem(movingId);
  if (!target || !source) return;
  source.col.items.splice(source.col.items.indexOf(source.item), 1);
  target.items.push(source.item);
  closeModal('move-item-modal');
  save();
  hooks.render();
}

onModalClose('item-modal', () => { hideImagePicker(); columnId = itemId = null; });
register({
  closeItemModal: () => closeModal('item-modal'),
  saveItem,
  autoFavicon: fetchFavicon,
  updateIconPreview,
  selectIcon: el => { $('inp-icon').value = el.dataset.arg; updateIconPreview(); },
  focusTagInput: (el, event) => { if (event.target === el) $('tag-raw').focus(); },
  removeTag: el => { tags.splice(Number(el.dataset.arg), 1); renderTags(); },
  onTagKey: (el, event) => {
    if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); commitTag(); }
    else if (event.key === 'Backspace' && !el.value && tags.length) { tags.pop(); renderTags(); }
  },
  onTagType: el => { if (el.value.endsWith(',')) commitTag(); },
  pickAccent: el => { accent = el.dataset.arg; renderSwatches(); },
  switchNoteTab: el => { switchNoteTab(el.dataset.arg); if (el.dataset.arg === 'write') $('inp-note').focus(); },
  liveNotePreview: () => { $('note-preview-pane').innerHTML = renderMarkdown($('inp-note').value); },
  populateMoveItemCols: fillColumns,
  closeMoveItemModal: () => closeModal('move-item-modal'),
  confirmMoveItem: confirmMove,
});
