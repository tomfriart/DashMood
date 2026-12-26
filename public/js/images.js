import { logoHTML } from './board.js';
import { DEFAULT_LOGO } from './model.js';
// Image picker shared by the item dialog and the logo dialog.
import { api } from './api.js';
import { $, $$, h, register, openModal, closeModal, onModalClose, focusSoon, showConfirm } from './dom.js';
import { state, save, hooks } from './state.js';
import { LOGO_EMOJIS } from './constants.js';
import { updateIconPreview } from './items.js';

const EXTENSION = /\.(jpe?g|jfif|pjpeg|pjp|a?png|gif|webp|svg|ico|bmp|avif|tiff?|hei[cf])$/i;
const pickers = {
  item: { browser: 'image-browser', grid: 'image-browser-grid', msg: 'image-browser-msg', row: 'img-upload-row', name: 'img-upload-name', status: 'img-upload-status', input: 'img-upload-input' },
  logo: { browser: 'logo-image-browser', grid: 'logo-browser-grid', msg: 'logo-browser-msg', row: 'logo-upload-row', name: 'logo-upload-name', status: 'logo-upload-status', input: 'logo-upload-input' },
};
const chosen = { item: null, logo: null }; // files waiting for upload
let logoChoice = null;

async function refresh(kind) {
  const ui = pickers[kind];
  const message = text => { $(ui.msg).textContent = text; $(ui.msg).style.display = text ? 'block' : 'none'; };
  message('');
  try {
    const files = await api.images();
    $(ui.grid).innerHTML = files.map(f => `<div class="img-tile">
      <img src="images/${h(f)}" alt="${h(f)}" title="${h(f)}" data-action="pickImage" data-arg="${h(f)}" data-kind="${kind}" data-fallback="❌">
      <button class="img-del-btn" data-action="deleteImage" data-arg="${h(f)}" data-kind="${kind}" title="Delete">✕</button>
    </div>`).join('');
    if (!files.length) message('No images yet — upload one above.');
  } catch {
    $(ui.grid).innerHTML = '';
    message('Could not load images.');
  }
}

function toggle(kind) {
  const browser = $(pickers[kind].browser);
  const open = browser.style.display !== 'block';
  browser.style.display = open ? 'block' : 'none';
  if (open) refresh(kind);
}
export const hideImagePicker = () => { $('image-browser').style.display = 'none'; cancel('item'); };

function cancel(kind) {
  const ui = pickers[kind];
  chosen[kind] = null;
  $(ui.row).style.display = 'none';
  $(ui.status).style.display = 'none';
  $(ui.input).value = '';
}
function selected(kind, input) {
  const file = input.files[0];
  if (!file) return;
  const ui = pickers[kind];
  chosen[kind] = file;
  $(ui.name).value = file.name;
  $(ui.row).style.display = 'flex';
  $(ui.status).style.display = 'none';
  focusSoon(ui.name);
}
async function upload(kind) {
  const ui = pickers[kind];
  const file = chosen[kind];
  let name = $(ui.name).value.trim();
  if (!file || !name) return $(ui.name).focus();
  if (!EXTENSION.test(name)) name += `.${file.name.split('.').pop().toLowerCase()}`;
  const status = $(ui.status);
  const report = (text, color) => { status.style.display = 'block'; status.style.color = color; status.textContent = text; };
  report('Uploading…', 'var(--muted)');
  try {
    await api.upload(name, file);
    cancel(kind);
    refresh(kind);
  } catch (error) {
    report(`⚠ ${error.message}`, '#f87171');
  }
}

// ── Logo ──
function showLogoSelection(path) {
  $('logo-selection-preview').style.display = path ? 'flex' : 'none';
  $('logo-sel-thumb').innerHTML = path ? `<img src="${h(path)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px">` : '';
  $('logo-sel-name').textContent = path ? path.replace('images/', '') : '';
}
const previewLogo = logo => { $('logo-el').innerHTML = logoHTML(logo); };
function openLogoModal() {
  if (!state.editMode) return;
  logoChoice = null;
  const { logo } = state.data;
  $('logo-image-browser').style.display = 'none';
  const own = `<div class="emoji-btn${logo === DEFAULT_LOGO ? ' selected' : ''}" data-action="pickLogoEmoji" data-arg="${DEFAULT_LOGO}" title="DashMood logo"><img src="${DEFAULT_LOGO}" alt="DashMood logo" width="24" height="24"></div>`;
  $('logo-emoji-grid').innerHTML = own + LOGO_EMOJIS.map(e => `<div class="emoji-btn${e === logo ? ' selected' : ''}" data-action="pickLogoEmoji" data-arg="${e}">${e}</div>`).join('');
  showLogoSelection(logo.startsWith('images/') ? logo : null);
  openModal('logo-modal');
}
export function saveLogo() {
  if (logoChoice) state.data.logo = logoChoice;
  closeModal('logo-modal');
  save();
  hooks.render();
}
onModalClose('logo-modal', () => { logoChoice = null; cancel('logo'); previewLogo(state.data.logo); });

const kindOf = el => el.dataset.kind;
register({
  openImageBrowser: () => toggle('item'),
  openLogoBrowser: () => toggle('logo'),
  onImageFileSelected: el => selected('item', el),
  onLogoFileSelected: el => selected('logo', el),
  doUploadImage: () => upload('item'),
  doLogoUpload: () => upload('logo'),
  cancelUpload: () => cancel('item'),
  cancelLogoUpload: () => cancel('logo'),
  pickImage: el => {
    const path = `images/${el.dataset.arg}`;
    if (kindOf(el) === 'item') {
      $('inp-icon').value = path;
      updateIconPreview();
    } else {
      logoChoice = path;
      previewLogo(path);
      showLogoSelection(path);
      for (const button of $$('#logo-emoji-grid .emoji-btn')) button.classList.remove('selected');
    }
    $(pickers[kindOf(el)].browser).style.display = 'none';
  },
  deleteImage: el => showConfirm('Delete image', `Delete "${el.dataset.arg}" from the images folder?`, async () => {
    try {
      await api.deleteImage(el.dataset.arg);
      refresh(kindOf(el));
    } catch (error) {
      alert(`Could not delete: ${error.message}`);
    }
  }),
  openLogoModal,
  closeLogoModal: () => closeModal('logo-modal'),
  saveLogo,
  pickLogoEmoji: el => {
    logoChoice = el.dataset.arg;
    previewLogo(logoChoice);
    showLogoSelection(null);
    for (const button of $$('#logo-emoji-grid .emoji-btn')) button.classList.toggle('selected', button === el);
  },
  clearLogoImageSelection: () => { logoChoice = null; showLogoSelection(null); previewLogo(state.data.logo); },
});
