import { api } from './api.js';
import { $, h, register, openModal, showConfirm } from './dom.js';
import { state, hooks, save } from './state.js';
import { applyTheme } from './theme.js';
import { syncPublicIP } from './ip.js';

const toggles = {
  'settings-compact-btn': ['compactMode', '☰ ', 'Compact cards'],
  'settings-solid-btn': ['solidHeader', '▬ ', 'Solid header'],
  'settings-hidetags-btn': ['hideTags', '🏷 ', 'Hide tags'],
  'settings-ip-btn': ['showIp', '🌍 ', 'Public IP'],
};
function renderGeneral() {
  for (const [id, [key, glyph, text]] of Object.entries(toggles)) {
    const on = state.data[key];
    const button = $(id);
    button.style.background = on ? 'rgba(91,106,240,.25)' : 'var(--surface2)';
    button.style.borderColor = on ? 'var(--accent)' : 'var(--border)';
    button.style.color = on ? 'var(--accent2)' : 'var(--muted)';
    button.textContent = (on ? '✓ ' : glyph) + text;
    button.setAttribute('aria-pressed', on);
  }
  const select = $('settings-interval-sel');
  const value = String(state.data.statusInterval);
  select.value = [...select.options].some(o => o.value === value) ? value : '20';
}
function toggle(key) {
  state.data[key] = !state.data[key];
  applyTheme();
  syncPublicIP();
  renderGeneral();
  save();
}

// ── Tags ──
const allItems = () => state.data.tabs.flatMap(t => t.columns.flatMap(c => c.items));
function renderTagList() {
  const counts = new Map();
  for (const item of allItems()) for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  $('settings-tag-empty').style.display = counts.size ? 'none' : 'block';
  $('settings-tag-list').innerHTML = [...counts].sort((a, b) => a[0].localeCompare(b[0])).map(([tag, count]) => `
    <div class="tag-mgr-row">
      <span class="tag-mgr-name">#${h(tag)} <span class="tag-mgr-count">(${count})</span></span>
      <span class="tag-mgr-sep">→</span>
      <input type="text" class="tag-mgr-inp" value="${h(tag)}" data-key="renameTagKey" data-arg="${h(tag)}" placeholder="New name…">
      <button class="tag-mgr-rename" data-action="renameTag" data-arg="${h(tag)}">Rename</button>
      <button class="tag-mgr-del" data-action="deleteTag" data-arg="${h(tag)}" title="Delete tag from all items">✕</button>
    </div>`).join('');
}
function retag(from, to) {
  for (const item of allItems()) {
    if (!item.tags.includes(from)) continue;
    item.tags = [...new Set(item.tags.map(t => (t === from ? to : t)).filter(Boolean))];
  }
  save();
  hooks.render();
  renderTagList();
}
function renameTag(from, input) {
  const to = input.value.trim().replace(/\s+/g, '_').toLowerCase();
  if (to && to !== from) retag(from, to);
}

// ── Password ──
const fields = ['settings-pw-cur', 'settings-pw-new', 'settings-pw-confirm'];
function report(text, ok = false) {
  $('settings-pw-error').style.color = ok ? '#50e3a4' : '';
  $('settings-pw-error').textContent = text;
}
async function changePassword() {
  const [current, next, confirmation] = fields.map(id => $(id).value);
  if (!next) return report('New password cannot be empty.');
  if (next !== confirmation) return report('Passwords do not match.');
  try {
    await api.changePassword(current, next);
    for (const id of fields) $(id).value = '';
    $('default-pw-warning').hidden = next !== 'changeme';
    report('✓ Password changed successfully.', true);
  } catch (error) {
    report(error.message || 'Cannot reach the server');
  }
}

function showTab(tab) {
  for (const name of ['general', 'tags', 'password']) {
    $(`settings-pane-${name}`).style.display = name === tab ? '' : 'none';
    $(`stab-${name}`).classList.toggle('active', name === tab);
  }
  if (tab === 'general') renderGeneral();
  if (tab === 'tags') renderTagList();
  if (tab === 'password') {
    for (const id of fields) $(id).value = '';
    report('');
  }
}
export function openSettings(tab) {
  showTab(tab);
  openModal('settings-modal');
}

register({
  switchSettingsTab: el => showTab(el.dataset.arg),
  toggleCompactMode: () => toggle('compactMode'),
  toggleSolidHeader: () => toggle('solidHeader'),
  toggleHideTags: () => toggle('hideTags'),
  toggleShowIp: () => toggle('showIp'),
  setStatusInterval: el => { state.data.statusInterval = Number(el.value) || 20; save(); hooks.render(); },
  renameTag: el => renameTag(el.dataset.arg, el.parentElement.querySelector('input')),
  renameTagKey: (el, event) => {
    if (event.key === 'Enter') { event.preventDefault(); renameTag(el.dataset.arg, el); }
  },
  deleteTag: el => showConfirm('Delete tag', `Remove #${el.dataset.arg} from all items that use it?`, () => retag(el.dataset.arg, '')),
  togglePwVisibility: el => {
    const input = $(el.dataset.arg);
    input.type = input.type === 'password' ? 'text' : 'password';
    el.textContent = input.type === 'password' ? '👁' : '🙈';
  },
  submitSettingsPw: changePassword,
});
