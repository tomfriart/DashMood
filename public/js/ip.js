import { $ } from './dom.js';
import { state } from './state.js';

let asked = false;

async function fetchIP() {
  const dot = document.querySelector('.ip-dot');
  try {
    const response = await fetch('https://wtfismyip.com/text');
    $('ip-val').textContent = (await response.text()).trim();
    dot.style.background = '#50e3a4';
  } catch {
    $('ip-val').textContent = '—';
    dot.style.background = '#f06060';
    dot.style.animation = 'none';
  }
}

// The outside service is only contacted while the setting is on.
export function syncPublicIP() {
  $('ip-chip').hidden = !state.data.showIp;
  if (state.data.showIp && !asked) {
    asked = true;
    fetchIP();
  }
}
