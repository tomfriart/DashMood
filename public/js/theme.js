// Theme colours, skins and display options.
import { $, register, openModal, closeModal, onModalClose, h } from './dom.js';
import { state, save } from './state.js';
import { GRADIENT_PRESETS } from './constants.js';
import { ACCENT_COLORS, DEFAULT_BG, presetPatch } from './model.js';

const CARD_FALLBACK = '#1a1d27';
let draft = null; // colours being previewed in the dialog

export const gradientCSS = g => `linear-gradient(135deg,${g.from} 0%,${g.mid} 55%,${g.to} 100%)`;

function paint({ gradient, bgColor, cardBg }) {
  const style = document.documentElement.style;
  style.setProperty('--h-from', gradient.from);
  style.setProperty('--h-mid', gradient.mid);
  style.setProperty('--h-to', gradient.to);
  style.setProperty('--note-color', gradient.to);
  style.setProperty('--bg-custom', bgColor);
  style.setProperty('--bg', bgColor);
  style.setProperty('--card-bg', cardBg || 'var(--surface)');
  // Unraid also recolours accents and surfaces; the other skins bring their own.
  const unraid = GRADIENT_PRESETS.find(p => p.name === 'Unraid');
  const isUnraid = !state.data.uiSkin && ['from', 'mid', 'to'].every(k => gradient[k] === unraid[k]);
  document.body.classList.toggle('palette-unraid', isUnraid);
  // Set only when customised, so a skin can tell a chosen colour from the default.
  if (cardBg) style.setProperty('--user-card-bg', cardBg);
  else style.removeProperty('--user-card-bg');
  if (bgColor !== DEFAULT_BG) style.setProperty('--user-bg', bgColor);
  else style.removeProperty('--user-bg');
}
export function applyTheme() {
  const { data } = state;
  paint(draft ?? data);
  const body = document.body.classList;
  body.toggle('compact-mode', data.compactMode);
  body.toggle('solid-header', data.solidHeader);
  body.toggle('hide-tags', data.hideTags);
  body.toggle('skin-win11', data.uiSkin === 'win11');
  body.toggle('skin-macos', data.uiSkin === 'macos');
  body.toggle('skin-m3', data.uiSkin === 'm3');
}

const presets = () => [
  ...GRADIENT_PRESETS,
  ...(state.data.customGradient ? [{ name: 'My custom', ...state.data.customGradient, custom: true }] : []),
];
function renderPresets() {
  let html = '';
  let group = null;
  presets().forEach((p, i) => {
    const name = p.group || 'Classic';
    if (name !== group) {
      html += `${group === null ? '' : '</div>'}<div style="font-size:10px;text-transform:uppercase;letter-spacing:.8px;color:var(--muted);font-family:'IBM Plex Mono',monospace;margin:${group === null ? '0' : '10px'} 0 5px">${h(name)}</div><div class="preset-grid" style="margin-top:0">`;
      group = name;
    }
    const selected = p.from === draft.gradient.from && p.to === draft.gradient.to;
    html += `<div class="preset-card${selected ? ' selected' : ''}" style="background:${gradientCSS(p)}" data-action="pickPreset" data-arg="${i}" title="${h(p.name)}"><span>${h(p.name)}</span>
      ${p.custom ? '<div id="custom-saved-badge" class="saved-badge" style="display:none">saved</div>' : ''}</div>`;
  });
  $('preset-grid').innerHTML = `${html}</div>`;
}
// Shows the draft colours in the inputs, the preview strip and the page.
function refresh() {
  const { gradient, bgColor, cardBg } = draft;
  for (const key of ['from', 'mid', 'to']) {
    $(`col-${key}`).value = gradient[key];
    $(`swatch-${key}-bg`).style.background = gradient[key];
  }
  $('grad-preview').style.background = gradientCSS(gradient);
  $('col-bg').value = bgColor;
  $('swatch-bg-bg').style.background = bgColor;
  $('card-bg-input').value = cardBg || CARD_FALLBACK;
  $('card-bg-swatch').style.background = cardBg || CARD_FALLBACK;
  paint(draft);
  renderPresets();
}
function renderSkins() {
  for (const skin of ['default', 'win11', 'macos', 'm3']) {
    const active = (state.data.uiSkin || 'default') === skin;
    const style = $(`skin-btn-${skin}`).style;
    style.borderColor = active ? 'var(--accent2)' : 'var(--border)';
    style.boxShadow = active ? '0 0 0 2px rgba(91,106,240,.35)' : 'none';
    style.opacity = active ? '1' : '.75';
  }
}
function renderPalette() {
  $('accent-palette-editor').innerHTML = state.data.accentPalette.map((c, i) => `
    <div style="position:relative;display:inline-flex" title="${c}">
      <input type="color" value="${c}" data-change="editAccent" data-arg="${i}" aria-label="Accent colour ${i + 1}" style="width:28px;height:28px;border-radius:6px;border:2px solid rgba(255,255,255,.15);background:${c};cursor:pointer;padding:0">
      <button data-action="removeAccent" data-arg="${i}" title="Remove colour" style="position:absolute;top:-5px;right:-5px;width:14px;height:14px;border-radius:50%;background:#f06060;border:none;cursor:pointer;color:#fff;font-size:9px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0">✕</button>
    </div>`).join('');
}
function setPalette(colors) {
  state.data.accentPalette = colors.length ? colors : [...ACCENT_COLORS];
  save();
  renderPalette();
}

function open() {
  const { gradient, bgColor, cardBg } = state.data;
  draft = { gradient: { ...gradient }, bgColor, cardBg };
  refresh();
  renderSkins();
  renderPalette();
  openModal('gradient-modal');
}
export function applyGradient() {
  Object.assign(state.data, draft);
  save();
  closeModal('gradient-modal');
}
// Closing by any route drops an unapplied preview.
onModalClose('gradient-modal', () => { draft = null; applyTheme(); });

const change = patch => { Object.assign(draft, patch); refresh(); };
register({
  openGradientModal: open,
  closeGradientModal: () => closeModal('gradient-modal'),
  applyGradient,
  liveGradient: () => change({ gradient: { from: $('col-from').value, mid: $('col-mid').value, to: $('col-to').value } }),
  liveBg: () => change({ bgColor: $('col-bg').value }),
  resetBg: () => change({ bgColor: DEFAULT_BG }),
  liveCardBg: el => change({ cardBg: el.value }),
  resetCardBg: () => change({ cardBg: '' }),
  pickPreset: el => {
    const all = presets();
    change(presetPatch(all[Number(el.dataset.arg)], draft.cardBg, all));
  },
  saveCustomPreset: () => {
    state.data.customGradient = { ...draft.gradient };
    save();
    renderPresets();
    const badge = $('custom-saved-badge');
    badge.style.display = 'block';
    setTimeout(() => { badge.style.display = 'none'; }, 2000);
  },
  setSkin: el => {
    state.data.uiSkin = el.dataset.arg ?? '';
    save();
    applyTheme();
    renderSkins();
  },
  addAccentPaletteColor: () => {
    const color = $('accent-palette-new-color').value;
    if (!state.data.accentPalette.includes(color)) setPalette([...state.data.accentPalette, color]);
  },
  removeAccent: el => setPalette(state.data.accentPalette.filter((c, i) => i !== Number(el.dataset.arg))),
  editAccent: el => setPalette(state.data.accentPalette.map((c, i) => (i === Number(el.dataset.arg) ? el.value : c))),
  resetAccentPalette: () => setPalette([...ACCENT_COLORS]),
});
