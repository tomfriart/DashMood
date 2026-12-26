// Data model shared by the browser and the server.
export const VERSION = '2.4.0';
export const DEFAULT_LOGO = 'logo.svg';
export const isLogoImage = logo => logo === DEFAULT_LOGO || logo.startsWith('images/');
export const ACCENT_COLORS = ['#5b6af0', '#f06060', '#50e3a4', '#ffb432', '#f472b6', '#38bdf8', '#a78bfa', '#fb923c', '#34d399'];
export const DEFAULT_GRADIENT = { from: '#2d35a0', mid: '#3d47cc', to: '#5b6af0' };
export const DEFAULT_BG = '#0f1117';

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, fallback = '') => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : fallback);
const list = v => (Array.isArray(v) ? v.filter(isObject) : []);
export const isColor = v => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v);
const color = (v, fallback) => (isColor(v) ? v : fallback);
const gradient = (g, fallback) => ({
  from: color(g?.from, fallback.from), mid: color(g?.mid, fallback.mid), to: color(g?.to, fallback.to),
});

export function safeHref(url) {
  const value = str(url).trim();
  // Browsers ignore control characters and whitespace inside a scheme.
  const compact = value.replace(/[\u0000-\u0020]/g, '').toLowerCase();
  if (!compact || compact === '#' || /^(javascript|data|vbscript):/.test(compact)) return '';
  return value;
}

export function localHref(localUrl) {
  const value = str(localUrl).trim();
  if (!value) return '';
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? safeHref(value) : `http://${value}`;
}

export function emptyDashboard() {
  return {
    title: 'Dashboard', subtitle: 'DashMood', logo: DEFAULT_LOGO,
    gradient: { ...DEFAULT_GRADIENT }, bgColor: DEFAULT_BG, cardBg: '', customGradient: null, showIp: true,
    tabs: [{ id: 'tab-1', label: 'Dashboard', icon: '🏠', colCount: 4, columns: [] }],
  };
}

export const randomId = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function nextItemId(data) {
  let max = 0;
  for (const tab of data.tabs) for (const col of tab.columns) for (const item of col.items) {
    if (Number.isSafeInteger(item.id) && item.id > max) max = item.id;
  }
  return max + 1;
}

// Earlier Unraid presets were lighter; saved copies of them follow the preset.
function darkerUnraid(g, bg) {
  const is = (from, mid, to) => g.from === from && g.mid === mid && g.to === to;
  if (!is('#e22828', '#f15a2c', '#ff8c2f') && !is('#c02222', '#cd4d25', '#d97728')) return { gradient: g, bgColor: bg };
  return { gradient: { from: '#c02222', mid: '#cd4d25', to: '#d97728' }, bgColor: bg === '#1c1b1b' ? '#191818' : bg };
}

// Returns a clean copy. Unknown fields are kept so newer exports survive a round trip.
export function normalize(input) {
  const source = isObject(input) ? input : {};
  const base = emptyDashboard();
  const seen = new Set();
  const uniqueId = (id, prefix) => {
    let value = typeof id === 'string' && /^[\w.-]+$/.test(id) ? id : randomId(prefix);
    while (seen.has(value)) value = randomId(prefix);
    seen.add(value);
    return value;
  };

  let tabs = list(source.tabs).map(tab => ({
    ...tab,
    id: uniqueId(tab.id, 'tab'),
    label: str(tab.label, 'Tab'),
    icon: str(tab.icon) || '🏠',
    colCount: Math.min(6, Math.max(1, parseInt(tab.colCount, 10) || 4)),
    columns: list(tab.columns).map(col => ({
      ...col,
      id: uniqueId(col.id, 'c'),
      icon: str(col.icon) || '≡',
      title: str(col.title, 'Column'),
      collapsed: !!col.collapsed,
      items: list(col.items).map(item => ({
        ...item,
        name: str(item.name),
        desc: str(item.desc),
        url: str(item.url) || '#',
        localUrl: str(item.localUrl).trim(),
        icon: str(item.icon) || '🌐',
        note: str(item.note),
        tags: Array.isArray(item.tags) ? [...new Set(item.tags.filter(t => typeof t === 'string' && t))] : [],
        accent: color(item.accent, ''),
        statusCheck: !!item.statusCheck,
      })),
    })),
  }));
  if (!tabs.length) tabs = base.tabs;

  // Item ids: keep the first use of each, renumber missing and repeated ones.
  let next = nextItemId({ tabs });
  const itemIds = new Set();
  for (const tab of tabs) for (const col of tab.columns) for (const item of col.items) {
    if (!Number.isSafeInteger(item.id) || itemIds.has(item.id)) item.id = next++;
    itemIds.add(item.id);
  }

  const palette = Array.isArray(source.accentPalette) ? source.accentPalette.filter(isColor) : [];
  const data = {
    ...source,
    title: str(source.title) || base.title,
    subtitle: str(source.subtitle) || base.subtitle,
    // The robot was the default before DashMood had a logo of its own.
    logo: (source.logo !== '🤖' && str(source.logo)) || base.logo,
    gradient: gradient(source.gradient, DEFAULT_GRADIENT),
    customGradient: isObject(source.customGradient) ? gradient(source.customGradient, DEFAULT_GRADIENT) : null,
    bgColor: color(source.bgColor, DEFAULT_BG),
    cardBg: color(source.cardBg, ''),
    compactMode: !!source.compactMode,
    solidHeader: !!source.solidHeader,
    hideTags: !!source.hideTags,
    showIp: source.showIp !== false,
    statusInterval: Math.min(3600, Math.max(10, parseInt(source.statusInterval, 10) || 20)),
    accentPalette: palette.length ? palette : [...ACCENT_COLORS],
    uiSkin: ['win11', 'macos', 'm3'].includes(source.uiSkin) ? source.uiSkin : '',
    tabs,
  };
  Object.assign(data, darkerUnraid(data.gradient, data.bgColor));
  delete data.password;
  delete data.activeTab;
  return data;
}

// What picking a colour preset changes. A card colour that came from a preset is
// undone by the next preset; one chosen by hand is left alone.
export function presetPatch(preset, cardBg, presets) {
  const patch = { gradient: { from: preset.from, mid: preset.mid, to: preset.to } };
  if (preset.bg) patch.bgColor = preset.bg;
  if (preset.card) patch.cardBg = preset.card;
  else if (cardBg && presets.some(p => p.card === cardBg)) patch.cardBg = '';
  return patch;
}

export function parseImport(text) {
  const parsed = JSON.parse(text);
  const tabs = Array.isArray(parsed) ? parsed : parsed?.tabs;
  if (!Array.isArray(tabs) || !tabs.length || !tabs.every(isObject)) throw new Error('Expected an array of tabs');
  return tabs;
}

export function mergeTabs(current, incoming, mode) {
  if (mode === 'replace') return [...incoming];
  const result = [...current];
  for (const tab of incoming) {
    const index = result.findIndex(t => t.id === tab.id);
    if (tab.id && index >= 0) result[index] = tab;
    else result.push(tab);
  }
  return result;
}

// A dropped or pasted link, ready for the Add item dialog; null if it is not a web link.
export function linkDraft(text, label = '') {
  const line = String(text).split(/\r?\n/).map(l => l.trim()).find(l => l && !l.startsWith('#')) ?? '';
  if (!line || /\s/.test(line)) return null;
  const bare = /^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?([/?#].*)?$/i.test(line) || /^[\w-]+:\d+([/?#].*)?$/.test(line);
  const url = bare ? `http://${line}` : line;
  let target;
  try { target = new URL(url); } catch { return null; }
  if (!['http:', 'https:'].includes(target.protocol)) return null;
  const host = target.hostname.replace(/^www\./, '');
  const short = /^[\d.]+$|^\[/.test(host) ? target.host : host.split('.')[0].replace(/^./, c => c.toUpperCase());
  const title = label.trim();
  return { url, name: title && !title.includes('://') && title !== line ? title.slice(0, 80) : short };
}
