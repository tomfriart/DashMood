// Edit mode: drop a link on a column, or paste one, to start a new item from it.
import { $ } from './dom.js';
import { state, activeTab } from './state.js';
import { openItemModal } from './items.js';
import { linkDraft } from './model.js';

const busy = () => !state.editMode || document.querySelector('.overlay.open');
const isLink = transfer => ['text/uri-list', 'text/x-moz-url'].some(type => transfer.types.includes(type));
let dragging = false; // a drag that started on this page is a reorder, not a new link

function start(columnId, draft) {
  openItemModal(columnId);
  $('inp-name').value = draft.name;
  $('inp-url').value = draft.url;
}

function mark(column) {
  for (const el of document.querySelectorAll('.col-wrap.link-over')) if (el !== column) el.classList.remove('link-over');
  column?.classList.add('link-over');
}

function linkTitle(transfer) {
  const moz = transfer.getData('text/x-moz-url').split('\n')[1];
  if (moz) return moz;
  const html = transfer.getData('text/html');
  return (html && new DOMParser().parseFromString(html, 'text/html').querySelector('a')?.textContent) || '';
}

document.addEventListener('dragstart', () => { dragging = true; });
document.addEventListener('dragend', () => { dragging = false; });
document.addEventListener('dragover', event => {
  if (dragging || busy() || !isLink(event.dataTransfer)) return;
  const column = event.target.closest?.('.col-wrap');
  mark(column);
  if (!column) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});
document.addEventListener('dragleave', event => { if (!event.relatedTarget) mark(null); });
document.addEventListener('drop', event => {
  mark(null);
  const column = event.target.closest?.('.col-wrap');
  if (dragging || busy() || !column || !isLink(event.dataTransfer)) return;
  event.preventDefault();
  const data = event.dataTransfer;
  const draft = linkDraft(data.getData('text/uri-list') || data.getData('text/x-moz-url').split('\n')[0], linkTitle(data));
  if (draft) start(column.dataset.colid, draft);
});

// Pasting goes to the column under the pointer, otherwise the first one.
document.addEventListener('paste', event => {
  if (busy() || event.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const draft = linkDraft(event.clipboardData.getData('text/plain'));
  const columnId = document.querySelector('.col-wrap:hover')?.dataset.colid ?? activeTab().columns[0]?.id;
  if (!draft || !columnId) return;
  event.preventDefault();
  start(columnId, draft);
});
