import { $, h, register, openModal, closeModal, focusSoon } from './dom.js';
import { state, findItem, save } from './state.js';

let openId = null;

const linkStyle = 'color:var(--accent2)';
export function renderMarkdown(source) {
  if (!source) return '<span style="color:var(--muted);font-style:italic">Nothing to preview.</span>';
  const inline = h(source)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code style="background:var(--surface2);padding:1px 4px;border-radius:3px;font-family:\'IBM Plex Mono\',monospace;font-size:12px">$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, text, url) =>
      `<a href="${/^(https?:|mailto:)/i.test(url) ? url : '#'}" target="_blank" rel="noopener" style="${linkStyle}">${text}</a>`);
  const out = [];
  let paragraph = false;
  const endParagraph = () => { if (paragraph) out.push('</p>'); paragraph = false; };
  for (const line of inline.split('\n')) {
    const text = line.trim();
    const heading = /^(#{1,3}) (.+)$/.exec(text);
    const bullet = !heading && /^[-*] (.+)$/.exec(text);
    if (!text) endParagraph();
    else if (heading) {
      endParagraph();
      const level = heading[1].length;
      out.push(`<h${level} style="margin:${level < 3 ? '10px' : '8px'} 0 4px;font-size:${16 - level}px">${heading[2]}</h${level}>`);
    } else if (bullet) {
      endParagraph();
      out.push(`<li style="margin-left:16px;list-style:disc">${bullet[1]}</li>`);
    } else {
      out.push(paragraph ? '<br>' : '<p style="margin:6px 0">', line);
      paragraph = true;
    }
  }
  endParagraph();
  return out.join('');
}

// Keeps the dot and the view button on the card in step without a re-render.
function markCard(item) {
  const card = document.querySelector(`#cw-${item.id} .card`);
  if (!card) return;
  const has = !!item.note.trim();
  const dot = card.querySelector('.note-dot');
  if (has && !dot) card.insertAdjacentHTML('beforeend', '<div class="note-dot"></div>');
  if (!has) dot?.remove();
}

function store(text) {
  const found = findItem(openId);
  if (!found || !state.editMode || found.item.note === text) return;
  found.item.note = text;
  save();
  markCard(found.item);
}

export function toggleNote(id, anchor) {
  const found = findItem(id);
  if (!found) return;
  const popup = $('global-notes-popup');
  if (popup.classList.contains('open') && openId === id) return closeNotes();
  closeNotes();
  openId = id;
  const edit = state.editMode;
  const mobile = window.innerWidth <= 700;
  const ta = $(mobile ? 'mobile-note-ta' : 'global-notes-ta');
  $(mobile ? 'mnp-item-name' : 'gnp-item-name').textContent = found.item.name;
  $(mobile ? 'mnp-title' : 'gnp-label').childNodes[0].textContent = edit ? '✏️ Edit note — ' : '👁 Note — ';
  ta.value = found.item.note;
  ta.readOnly = !edit;
  ta.style.opacity = edit ? '1' : '0.7';
  ta.placeholder = edit ? 'Add a note…' : 'No note added yet.';
  if (mobile) {
    $('mnp-save-btn').style.display = edit ? '' : 'none';
    openModal('mobile-note-modal');
  } else {
    const rect = ($(`cw-${id}`) || anchor).getBoundingClientRect();
    const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
    const height = 175;
    const below = (rect.bottom + 3) / zoom;
    popup.style.top = `${below + height > window.innerHeight / zoom - 8 ? rect.top / zoom - height - 3 : below}px`;
    popup.style.left = `${rect.left / zoom}px`;
    popup.style.width = `${rect.width / zoom}px`;
    popup.classList.add('open');
  }
  if (edit) focusSoon(ta.id);
}

export function closeNotes() {
  const popup = $('global-notes-popup');
  if (popup.classList.contains('open')) {
    store($('global-notes-ta').value);
    popup.classList.remove('open');
  }
}

$('global-notes-ta').addEventListener('input', event => store(event.target.value));
document.addEventListener('mousedown', event => {
  const popup = $('global-notes-popup');
  if (popup.classList.contains('open') && !popup.contains(event.target) && !event.target.closest('.card-note-btn')) closeNotes();
});
register({
  toggleNote: (el, event) => { event.stopPropagation(); toggleNote(Number(el.dataset.arg), el); },
  closeGlobalNote: closeNotes,
  closeMobileNote: () => closeModal('mobile-note-modal'),
  saveMobileNote: () => { store($('mobile-note-ta').value); closeModal('mobile-note-modal'); },
});
