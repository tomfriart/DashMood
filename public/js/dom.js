export const $ = id => document.getElementById(id);
export const $$ = selector => [...document.querySelectorAll(selector)];
export const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Markup names its handler in data-action / data-input / data-change / data-key.
const handlers = {};
export const register = map => Object.assign(handlers, map);
for (const [type, attribute] of [['click', 'action'], ['input', 'input'], ['change', 'change'], ['keydown', 'key']]) {
  document.addEventListener(type, event => {
    const el = event.target.closest?.(`[data-${attribute}]`);
    if (!el) return;
    // A button inside a card must not also follow the card's link.
    if (type === 'click' && el.closest('a.card')) event.preventDefault();
    handlers[el.dataset[attribute]]?.(el, event);
  });
}
document.addEventListener('error', event => {
  const img = event.target;
  if (img.tagName === 'IMG' && img.dataset.fallback) img.parentNode.textContent = img.dataset.fallback;
}, true);

const closeHooks = {};
export const onModalClose = (id, fn) => { closeHooks[id] = fn; };
export const isOpen = id => $(id).classList.contains('open');
export const openModal = id => $(id).classList.add('open');
export function closeModal(id) {
  if (!isOpen(id)) return;
  $(id).classList.remove('open');
  closeHooks[id]?.();
}
export const focusSoon = id => setTimeout(() => $(id).focus(), 80);

export function invalid(id) {
  const el = $(id);
  el.style.borderColor = 'var(--danger)';
  el.focus();
  el.addEventListener('input', () => { el.style.borderColor = ''; }, { once: true });
}

export function download(name, type, content) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

let confirmed = null;
export function showConfirm(title, message, onOk) {
  confirmed = onOk;
  $('confirm-title').textContent = title;
  $('confirm-msg').textContent = message;
  openModal('confirm-modal');
}
register({
  closeModal: el => closeModal(el.dataset.arg),
  confirmOk: () => { const fn = confirmed; closeModal('confirm-modal'); fn?.(); },
  confirmCancel: () => closeModal('confirm-modal'),
});
onModalClose('confirm-modal', () => { confirmed = null; });
