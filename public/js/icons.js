import { SVG_ICONS } from './constants.js';
import { h } from './dom.js';

export const isImageRef = value => /^(https?:\/\/|images\/)/i.test(value || '');
const IMAGE_STYLE = 'width:100%;height:100%;object-fit:cover;border-radius:9px';

const svg = (key, size, color) =>
  `<span style="display:inline-flex;width:${size};height:${size};flex-shrink:0;color:${color}" title="${h(key)}">${SVG_ICONS[key] || ''}</span>`;

export function itemIcon(icon) {
  if (isImageRef(icon)) return `<img src="${h(icon)}" loading="lazy" alt="" style="${IMAGE_STYLE}" data-fallback="🌐">`;
  if (icon?.startsWith('svg:')) return svg(icon.slice(4), '22px', 'currentColor');
  return h(icon || '🌐');
}
export const tabIcon = (icon, size = '16px', color = 'currentColor') =>
  icon?.startsWith('svg:') ? svg(icon.slice(4), size, color) : `<span style="font-size:${size};line-height:1">${h(icon || '🏠')}</span>`;
export const colIcon = icon => (icon?.startsWith('svg:') ? svg(icon.slice(4), '13px', 'currentColor') : h(icon || '≡'));
