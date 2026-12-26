// Startup, global shortcuts and the small header widgets.
import { $, h, register, isOpen, openModal, closeModal } from './dom.js';
import { state, load, undo, hideToast } from './state.js';
import { CHANGELOG } from './changelog.js';
import { VERSION } from './model.js';
import { render, activateTab, checkNavOverflow, addColumn, addTab, saveTabIcon, saveColIcon } from './board.js';
import { toggleEditMode } from './session.js';
import { saveItem } from './items.js';
import { saveLogo } from './images.js';
import { applyGradient } from './theme.js';
import { closeNotes } from './notes.js';
import { focusSearch, hideSearch } from './search.js';
import './menu.js';
import './transfer.js';

const submitOnEnter = {
  'item-modal': saveItem, 'col-modal': addColumn, 'tab-modal': addTab, 'logo-modal': saveLogo,
  'tab-icon-modal': saveTabIcon, 'col-icon-modal': saveColIcon, 'gradient-modal': applyGradient,
};
const openOverlays = () => [...document.querySelectorAll('.overlay.open')].map(el => el.id);

for (const overlay of document.querySelectorAll('.overlay')) {
  overlay.addEventListener('click', event => { if (event.target === overlay) closeModal(overlay.id); });
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  const tag = document.activeElement.tagName;
  if (event.key === 'Escape') {
    openOverlays().forEach(closeModal);
    closeNotes();
    hideToast();
    hideSearch();
    return;
  }
  // Text areas and buttons keep their own Enter behaviour.
  if (event.key === 'Enter' && !event.shiftKey && !['TEXTAREA', 'BUTTON', 'SELECT'].includes(tag)) {
    const id = Object.keys(submitOnEnter).find(isOpen);
    if (id) { event.preventDefault(); submitOnEnter[id](); }
    return;
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || openOverlays().length) return;
  if (event.key === '/') { event.preventDefault(); focusSearch(); }
  else if (event.key === 'e' && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); toggleEditMode(); }
  else if (event.key === 'z' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); undo(); }
});

// Swipe between tabs on touch screens.
let start = null;
$('main-grid').addEventListener('touchstart', event => { start = event.touches[0]; }, { passive: true });
$('main-grid').addEventListener('touchend', event => {
  if (state.editMode || !start || !$('card-menu').hidden) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)) return;
  const index = state.data.tabs.findIndex(t => t.id === state.activeTabId);
  const next = state.data.tabs[index + (dx < 0 ? 1 : -1)];
  if (next) activateTab(next.id);
}, { passive: true });
window.addEventListener('resize', checkNavOverflow, { passive: true });

async function showPublicIP() {
  const dot = document.querySelector('.ip-dot');
  try {
    const response = await fetch('https://wtfismyip.com/text');
    $('ip-val').textContent = (await response.text()).trim();
    dot.style.background = '#50e3a4';
  } catch {
    $('ip-val').textContent = '—';
    dot.style.background = '#f06060';
    dot.style.animation = 'none';
  }
}

register({
  undoDelete: undo,
  toggleIpDisplay: el => { if (window.innerWidth <= 700) el.classList.toggle('ip-revealed'); },
  openChangelog: () => {
    $('changelog-body').innerHTML = CHANGELOG.map(entry => `<div class="changelog-entry">
      <div class="changelog-ver">v${h(entry.ver)}</div>
      <div class="changelog-date">${h(entry.date)}</div>
      <ul class="changelog-items">${entry.items.map(i => `<li>${h(i)}</li>`).join('')}</ul>
    </div>`).join('');
    openModal('changelog-modal');
  },
});

async function init() {
  const label = document.querySelector('.loader-label');
  try {
    await load();
  } catch {
    // Never show an editable empty board when the data could not be read.
    label.textContent = 'Cannot reach the server — reload to retry';
    return;
  }
  state.activeTabId = state.data.tabs[0].id;
  $('version-badge').textContent = `v${VERSION}`;
  render();
  $('app-shell').style.display = '';
  checkNavOverflow();
  $('app-loader').classList.add('hidden');
  setTimeout(() => $('app-loader').remove(), 350);
  showPublicIP();
}
init();
