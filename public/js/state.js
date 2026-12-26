import { api } from './api.js';
import { emptyDashboard, normalize } from './model.js';
import { $ } from './dom.js';

export const state = { data: normalize(emptyDashboard()), revision: 0, editMode: false, activeTabId: null };
// Filled in by main.js so this module does not depend on the views.
export const hooks = { render: () => {}, sessionExpired: () => {} };

export const activeTab = () => state.data.tabs.find(t => t.id === state.activeTabId) ?? state.data.tabs[0];
export function findItem(id) {
  for (const tab of state.data.tabs) for (const col of tab.columns) {
    const item = col.items.find(i => i.id === Number(id));
    if (item) return { tab, col, item };
  }
  return null;
}
export const findColumn = id => activeTab().columns.find(c => c.id === id);

function keepActiveTabValid() {
  if (!state.data.tabs.some(t => t.id === state.activeTabId)) state.activeTabId = state.data.tabs[0].id;
}
export function replaceData(data) {
  state.data = normalize(data);
  keepActiveTabValid();
}
export async function load() {
  const { data, revision } = await api.load();
  state.revision = revision;
  replaceData(data);
}

let dirty = false;
let timer = null;
let running = null;

function indicate(text, color, sticky) {
  const el = $('save-status');
  if (!el) return;
  el.textContent = text;
  el.title = text;
  el.style.color = color;
  el.style.opacity = '1';
  clearTimeout(el.hideTimer);
  if (!sticky) el.hideTimer = setTimeout(() => { el.style.opacity = '0'; }, 3000);
}

async function write() {
  while (dirty) {
    dirty = false;
    indicate('↑ Saving…', 'var(--muted)', true);
    try {
      const { revision } = await api.save(state.data, state.revision);
      state.revision = revision;
      indicate('✓ Saved', '#50e3a4');
    } catch (error) {
      if (error.status === 409) {
        await load();
        hooks.render();
        indicate('⚠ Changed elsewhere — reloaded, redo your last edit', '#ffb432');
        return;
      }
      dirty = true;
      indicate(`⚠ ${error.message || 'Network error'}`, '#f06060', true);
      if (error.status === 401) hooks.sessionExpired();
      return;
    }
  }
}

export function flush() {
  clearTimeout(timer);
  timer = null;
  running ??= write().finally(() => { running = null; });
  return running;
}
export function save() {
  if (!state.editMode) return;
  dirty = true;
  clearTimeout(timer);
  timer = setTimeout(flush, 400);
}
export const hasUnsaved = () => dirty;
window.addEventListener('beforeunload', event => {
  if (!dirty && !running) return;
  flush();
  event.preventDefault();
});

// ── Undo ──
const undoStack = [];
let toastTimer = null;
function toast(message) {
  $('undo-toast-msg').textContent = message;
  $('undo-toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 5000);
}
export const hideToast = () => $('undo-toast').classList.remove('visible');
export function pushUndo(message) {
  undoStack.push({ snapshot: structuredClone(state.data), message });
  if (undoStack.length > 5) undoStack.shift();
  toast(message);
}
export function undo() {
  if (!state.editMode || !undoStack.length) return;
  state.data = undoStack.pop().snapshot;
  keepActiveTabValid();
  hideToast();
  save();
  hooks.render();
  if (undoStack.length) toast(`${undoStack.at(-1).message} — undo again: Ctrl+Z`);
}
