// Export, import and the static HTML download.
import { $, $$, h, register, openModal, download } from './dom.js';
import { state, hooks, save, replaceData, pushUndo } from './state.js';
import { VERSION, parseImport, mergeTabs, isLogoImage } from './model.js';
import { tabIcon } from './icons.js';
import { buildStaticHTML } from './static-export.js';

let exportText = '';
const today = () => new Date().toISOString().slice(0, 10);
const checkedTabs = container => {
  const ids = new Set($$(`#${container} input:checked`).map(box => box.dataset.tabid));
  return state.data.tabs.filter(t => ids.has(t.id));
};

function showPanel(name) {
  for (const panel of ['export', 'import', 'static']) {
    $(`${panel}-panel`).style.display = panel === name ? 'block' : 'none';
    $(`ep-tab-${panel}`).classList.toggle('active', panel === name);
  }
}
function tabChecks(container, change) {
  $(container).innerHTML = state.data.tabs.map(t => `
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;color:var(--text)">
      <input type="checkbox" checked data-tabid="${h(t.id)}" ${change ? `data-change="${change}"` : ''} style="accent-color:var(--accent);width:14px;height:14px">
      <span style="display:inline-flex;align-items:center;gap:6px">${tabIcon(t.icon, '15px', 'var(--text)')} ${h(t.label)}</span>
    </label>`).join('');
}
function preview() {
  exportText = JSON.stringify({ version: VERSION, exported: new Date().toISOString(), tabs: checkedTabs('export-tab-checks') }, null, 2);
  $('export-ta').value = exportText;
}
function showExport() {
  showPanel('export');
  tabChecks('export-tab-checks', 'refreshExportPreview');
  preview();
}
function showImport() {
  showPanel('import');
  $('import-ta').value = '';
  $('import-msg').textContent = '';
}

function report(text, ok) {
  $('import-msg').style.color = ok ? '#50e3a4' : '#f06060';
  $('import-msg').textContent = text;
}
function runImport() {
  const mode = document.querySelector('input[name="import-mode"]:checked').value;
  let tabs;
  try {
    tabs = parseImport($('import-ta').value.trim());
  } catch (error) {
    return report(`❌ Error: ${error.message}`, false);
  }
  const before = new Set(state.data.tabs.map(t => t.id));
  const replaced = tabs.filter(t => before.has(t.id)).length;
  pushUndo(mode === 'replace' ? 'All tabs replaced by import' : 'Tabs merged by import');
  if (mode === 'replace') download(`dashmood-backup-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`, 'application/json', JSON.stringify(state.data, null, 2));
  replaceData({ ...state.data, tabs: mergeTabs(state.data.tabs, tabs, mode) });
  save();
  hooks.render();
  report(mode === 'replace'
    ? `✅ Replaced all tabs with ${tabs.length} imported tab(s). Backup downloaded.`
    : `✅ Merged ${tabs.length} tab(s): ${tabs.length - replaced} added, ${replaced} replaced.`, true);
}

async function dataURL(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
async function downloadStatic() {
  const button = $('static-dl-btn');
  const status = $('static-img-status');
  const say = text => { status.style.display = 'block'; status.textContent = text; };
  const tabs = checkedTabs('static-tab-checks');
  if (!tabs.length) return say('⚠ Select at least one tab.');
  button.disabled = true;
  say('Embedding images…');
  const paths = new Set([state.data.logo, ...tabs.flatMap(t => t.columns.flatMap(c => c.items.map(i => i.icon)))].filter(p => isLogoImage(p)));
  const images = {};
  for (const path of paths) images[path] = await dataURL(path);
  download(`${state.data.subtitle}-dashboard-static-${today()}.html`, 'text/html', buildStaticHTML(state.data, tabs, images));
  say('✓ Downloaded');
  button.disabled = false;
}

register({
  openExportModal: () => { $('import-msg').textContent = ''; showExport(); openModal('export-modal'); },
  showExportPanel: showExport,
  showImportPanel: showImport,
  showStaticPanel: () => { showPanel('static'); tabChecks('static-tab-checks'); $('static-img-status').style.display = 'none'; },
  exportSelectAll: el => { for (const box of $$('#export-tab-checks input')) box.checked = el.dataset.arg !== 'false'; preview(); },
  staticSelectAll: el => { for (const box of $$('#static-tab-checks input')) box.checked = el.dataset.arg !== 'false'; },
  refreshExportPreview: preview,
  copyExport: async () => {
    try {
      await navigator.clipboard.writeText(exportText);
    } catch {
      // Clipboard API needs HTTPS; fall back on plain HTTP.
      $('export-ta').select();
      document.execCommand('copy');
    }
    $('copy-export-btn').textContent = '✅ Copied!';
    setTimeout(() => { $('copy-export-btn').textContent = '📋 Copy'; }, 2000);
  },
  downloadExport: () => download(`dashmood-dashboard-${today()}.json`, 'application/json', exportText),
  pickImportFile: () => $('import-file-inp').click(),
  loadImportFile: async el => {
    if (el.files[0]) $('import-ta').value = await el.files[0].text();
    el.value = '';
  },
  updateImportModeUI: () => {
    $('import-replace-warn').style.display = document.querySelector('input[name="import-mode"]:checked').value === 'replace' ? 'block' : 'none';
  },
  doImport: runImport,
  downloadStaticExport: downloadStatic,
});
