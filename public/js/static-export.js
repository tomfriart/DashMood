// Builds a standalone, read-only HTML copy of selected tabs.
import { safeHref, localHref, isColor, DEFAULT_LOGO, isLogoImage } from './model.js';
import { SVG_ICONS } from './constants.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (key, size) => `<span style="display:inline-flex;width:${size};height:${size};flex-shrink:0">${SVG_ICONS[key] || ''}</span>`;
const glyph = (icon, fallback, size) => (icon?.startsWith('svg:') ? svg(icon.slice(4), size) : `<span>${esc(icon || fallback)}</span>`);

const css = data => `*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{--bg:${data.bgColor};--surface:#1a1d27;--surface2:#22263a;--border:#2e3248;--text:#e8eaf6;--muted:#7b7f99;--card-hover:#1e2235;--note-color:${data.gradient.to};--card-bg:${isColor(data.cardBg) ? data.cardBg : '#1a1d27'}}
html,body{min-height:100%}
body{font-family:'IBM Plex Sans',sans-serif;background:var(--bg);color:var(--text);zoom:1.08}
header{background:linear-gradient(135deg,${data.gradient.from} 0%,${data.gradient.mid} 55%,${data.gradient.to} 100%);padding:14px 28px;display:flex;flex-wrap:wrap;align-items:center;gap:12px;box-shadow:0 4px 24px rgba(0,0,0,.4)}
.logo{width:42px;height:42px;background:rgba(255,255,255,.15);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:22px;overflow:hidden}
.logo img{width:100%;height:100%;object-fit:cover}
.logo.logo-own{background:none}
.header-title{display:flex;flex-direction:column;line-height:1.2;flex:1;min-width:0}
.subtitle{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:.7;color:#c5caf9}
.title{font-size:24px;font-weight:600;color:#fff}
.search{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-radius:8px;color:#fff;font-size:13px;padding:7px 12px;outline:none;width:260px;max-width:100%}
.search::placeholder{color:rgba(255,255,255,.45)}
nav{display:flex;background:rgba(0,0,0,.25);padding:0 12px;overflow-x:auto;border-bottom:1px solid rgba(255,255,255,.08)}
.tab-btn{display:flex;align-items:center;gap:6px;padding:14px 16px;background:none;border:none;border-bottom:2px solid transparent;color:rgba(255,255,255,.55);cursor:pointer;font-size:13px;font-weight:500;white-space:nowrap}
.tab-btn.active{border-bottom-color:#fff;color:#fff}
svg{width:100%;height:100%;stroke:currentColor;fill:none}
main{padding:28px;display:grid;gap:24px;max-width:1600px;margin:0 auto}
@media(max-width:700px){body{zoom:1}main{padding:12px;gap:14px;grid-template-columns:minmax(0,1fr)!important}}
.column-header{display:flex;align-items:center;gap:6px;margin-bottom:10px;cursor:pointer;user-select:none;background:none;border:none;width:100%;color:var(--muted);text-align:left}
.column-title{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1.5px;flex:1}
.chevron{transition:transform .2s}
.is-collapsed .chevron{transform:rotate(-90deg)}
.is-collapsed .card-list{display:none}
.hint{display:none;font-size:11px;color:var(--muted);font-family:'IBM Plex Mono',monospace}
.is-collapsed .hint{display:block}
.card-list{display:flex;flex-direction:column;gap:4px}
.card{background:var(--card-bg);border:1px solid var(--border);border-radius:10px;padding:11px 12px;display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--text);transition:all .18s;-webkit-touch-callout:none}
.card:hover{background:var(--card-hover);border-color:var(--note-color);transform:translateX(3px)}
.card.hidden{display:none}
.card-icon{width:38px;height:38px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:19px;flex-shrink:0;overflow:hidden;background:var(--surface2)}
.card-icon img{width:100%;height:100%;object-fit:cover}
.card-info{flex:1;min-width:0}
.card-name{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card-desc{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag{display:inline-block;background:rgba(91,106,240,.18);color:#7c8ff7;border-radius:4px;font-size:10px;padding:1px 6px;margin:4px 3px 0 0;font-family:'IBM Plex Mono',monospace}
#menu{position:fixed;z-index:10;min-width:170px;padding:4px;background:var(--surface2);border:1px solid var(--border);border-radius:9px}
#menu[hidden]{display:none}
#menu button{display:block;width:100%;padding:8px 10px;background:none;border:none;border-radius:6px;color:var(--text);font-size:13px;text-align:left;cursor:pointer}
#menu button:hover:not(:disabled){background:rgba(91,106,240,.22)}
#menu button:disabled{opacity:.5;cursor:default}`;

// Runs inside the downloaded file.
const script = `
var menu=document.getElementById('menu'),card=null,timer=null,swallow=false;
function search(){var q=document.getElementById('q').value.trim().toLowerCase();document.querySelectorAll('.card').forEach(function(c){c.classList.toggle('hidden',!!q&&c.dataset.search.toLowerCase().indexOf(q)<0)})}
document.getElementById('q').addEventListener('input',search);
function show(c,x,y){card=c;var z=parseFloat(getComputedStyle(document.body).zoom)||1;document.getElementById('m-url').disabled=c.getAttribute('href')==='#';document.getElementById('m-local').disabled=!c.dataset.local;menu.hidden=false;menu.style.left=Math.min(x,innerWidth-200)/z+'px';menu.style.top=Math.min(y,innerHeight-100)/z+'px'}
document.addEventListener('contextmenu',function(e){var c=e.target.closest('a.card');if(!c){menu.hidden=true;return}e.preventDefault();show(c,e.clientX,e.clientY)});
document.addEventListener('touchstart',function(e){swallow=false;var c=e.target.closest('a.card');clearTimeout(timer);if(c){var t=e.touches[0];timer=setTimeout(function(){swallow=true;show(c,t.clientX,t.clientY)},550)}},{passive:true});
['touchmove','touchend','touchcancel'].forEach(function(n){document.addEventListener(n,function(){clearTimeout(timer)},{passive:true})});
document.addEventListener('pointerdown',function(e){if(!menu.contains(e.target))menu.hidden=true});
document.addEventListener('keydown',function(e){if(e.key==='Escape')menu.hidden=true});
document.addEventListener('click',function(e){
var c=e.target.closest('a.card');if(c&&(swallow||c.getAttribute('href')==='#'))e.preventDefault();swallow=false;
var b=e.target.closest('#menu button');if(b){menu.hidden=true;window.open(b.id==='m-local'?card.dataset.local:card.href,'_blank','noopener,noreferrer')}
var h=e.target.closest('.column-header');if(h)h.parentElement.classList.toggle('is-collapsed');
var t=e.target.closest('.tab-btn');if(t){document.querySelectorAll('.tab-btn').forEach(function(x){x.classList.toggle('active',x===t)});document.querySelectorAll('main').forEach(function(m){m.style.display=m.dataset.tab===t.dataset.tab?'grid':'none'})}
});`;

export function buildStaticHTML(data, tabs, images) {
  const img = src => `<img src="${esc(src)}" alt="" loading="lazy">`;
  const icon = value => {
    if (value.startsWith('images/')) return images[value] ? img(images[value]) : '🌐';
    if (/^https?:\/\//i.test(value)) return img(value);
    return value.startsWith('svg:') ? svg(value.slice(4), '22px') : esc(value);
  };
  const logo = isLogoImage(data.logo) ? (images[data.logo] ? img(images[data.logo]) : '🔗') : esc(data.logo);
  const favicon = isLogoImage(data.logo) && images[data.logo]
    ? images[data.logo]
    : `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="85" x="50%" text-anchor="middle">${esc(isLogoImage(data.logo) ? '🔗' : data.logo)}</text></svg>`)}`;

  const card = item => `<a class="card" href="${esc(safeHref(item.url) || '#')}" target="_blank" rel="noopener noreferrer" data-local="${esc(localHref(item.localUrl))}" data-search="${esc(`${item.name}|${item.desc}|${item.tags.join(' ')}`)}"${item.accent ? ` style="border-left:3px solid ${item.accent}"` : ''}>
<div class="card-icon">${icon(item.icon)}</div><div class="card-info"><div class="card-name">${esc(item.name)}</div>${item.desc ? `<div class="card-desc">${esc(item.desc)}</div>` : ''}${item.tags.map(t => `<span class="tag">#${esc(t)}</span>`).join('')}</div></a>`;
  const column = col => `<div class="${col.collapsed ? 'is-collapsed' : ''}">
<button class="column-header"><span class="chevron">▾</span>${glyph(col.icon, '≡', '13px')}<span class="column-title">${esc(col.title)}</span></button>
<div class="card-list">${col.items.map(card).join('\n')}</div>
<div class="hint">${col.items.length} item${col.items.length !== 1 ? 's' : ''} hidden</div></div>`;

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${esc(data.subtitle)} • ${esc(data.title)}</title>
<link rel="icon" href="${esc(favicon)}">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
<style>${css(data)}</style></head><body>
<header><div class="logo${data.logo === DEFAULT_LOGO ? ' logo-own' : ''}">${logo}</div><div class="header-title"><span class="subtitle">${esc(data.subtitle)}</span><span class="title">${esc(data.title)}</span></div>
<input class="search" id="q" type="search" placeholder="Search…" autocomplete="off"></header>
${tabs.length > 1 ? `<nav>${tabs.map((t, i) => `<button class="tab-btn${i ? '' : ' active'}" data-tab="${esc(t.id)}">${glyph(t.icon, '🏠', '15px')}${esc(t.label)}</button>`).join('')}</nav>` : ''}
${tabs.map((t, i) => `<main data-tab="${esc(t.id)}" style="grid-template-columns:repeat(${t.colCount},minmax(0,1fr));display:${i ? 'none' : 'grid'}">${t.columns.map(column).join('\n')}</main>`).join('\n')}
<div id="menu" hidden><button type="button" id="m-url">↗ Open</button><button type="button" id="m-local">⌂ Open local</button></div>
<script>${script}</` + `script></body></html>`;
}
