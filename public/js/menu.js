// Right-click / long-press menu on a card: open the normal or the local address.
import { $, register } from './dom.js';
import { findItem } from './state.js';
import { safeHref, localHref } from './model.js';

const menu = () => $('card-menu');
let urls = { url: '', local: '' };
let pressTimer = null;
let pressStart = null;
let swallowClick = false;

export const hideMenu = () => { menu().hidden = true; };

function show(card, x, y) {
  const found = findItem(card.dataset.itemId);
  if (!found) return false;
  urls = { url: safeHref(found.item.url), local: localHref(found.item.localUrl) };
  $('menu-open').disabled = !urls.url;
  $('menu-open-local').disabled = !urls.local;
  $('menu-local-hint').textContent = found.item.localUrl || 'not set';
  const el = menu();
  el.hidden = false;
  const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
  const { width, height } = el.getBoundingClientRect();
  el.style.left = `${Math.max(4, Math.min(x, window.innerWidth - width - 4)) / zoom}px`;
  el.style.top = `${Math.max(4, Math.min(y, window.innerHeight - height - 4)) / zoom}px`;
  (urls.url ? $('menu-open') : $('menu-open-local')).focus({ preventScroll: true });
  return true;
}

const cardOf = event => event.target.closest?.('a.card[data-item-id]');
document.addEventListener('contextmenu', event => {
  const card = cardOf(event);
  if (!card) return hideMenu();
  const rect = card.getBoundingClientRect();
  const keyboard = event.clientX === 0 && event.clientY === 0;
  if (show(card, keyboard ? rect.left + 20 : event.clientX, keyboard ? rect.bottom : event.clientY)) event.preventDefault();
});

// iOS Safari sends no contextmenu event for a long press.
const cancelPress = () => clearTimeout(pressTimer);
document.addEventListener('touchstart', event => {
  swallowClick = false;
  const card = cardOf(event);
  if (!card || event.touches.length > 1) return cancelPress();
  const { clientX, clientY } = event.touches[0];
  pressStart = { clientX, clientY };
  pressTimer = setTimeout(() => { swallowClick = show(card, clientX, clientY); }, 550);
}, { passive: true });
document.addEventListener('touchmove', event => {
  const t = event.touches[0];
  if (pressStart && Math.hypot(t.clientX - pressStart.clientX, t.clientY - pressStart.clientY) > 10) cancelPress();
}, { passive: true });
document.addEventListener('touchend', cancelPress, { passive: true });
document.addEventListener('touchcancel', cancelPress, { passive: true });
document.addEventListener('click', event => {
  if (swallowClick && cardOf(event)) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  swallowClick = false;
}, true);

document.addEventListener('pointerdown', event => { if (!menu().contains(event.target)) hideMenu(); });
document.addEventListener('keydown', event => {
  if (menu().hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    hideMenu();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    (document.activeElement === $('menu-open') ? $('menu-open-local') : $('menu-open')).focus();
  }
}, true);
window.addEventListener('scroll', hideMenu, { passive: true });
window.addEventListener('resize', hideMenu, { passive: true });
window.addEventListener('blur', hideMenu);

register({
  openFromMenu: el => {
    const url = urls[el.dataset.arg];
    hideMenu();
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  },
});
