import { api } from './api.js';
import { $, register, openModal, closeModal, focusSoon, invalid } from './dom.js';
import { state, hooks, load, save, flush, hideToast, hasUnsaved } from './state.js';
import { closeNotes } from './notes.js';

function setEditMode(on) {
  state.editMode = on;
  document.body.classList.toggle('edit-mode', on);
  for (const id of ['inp-title', 'inp-subtitle']) {
    $(id).readOnly = !on;
    $(id).style.cursor = on ? 'text' : 'default';
  }
  hooks.render();
}

function askPassword() {
  $('pw-unlock-inp').value = '';
  $('pw-unlock-error').textContent = '';
  openModal('pw-unlock-modal');
  focusSoon('pw-unlock-inp');
}

export async function exitEditMode() {
  closeNotes();
  await flush();
  // Leaving now would lose a change the server has not accepted.
  if (hasUnsaved()) return;
  hideToast();
  setEditMode(false);
  await api.logout().catch(() => {});
}
export const toggleEditMode = () => (state.editMode ? exitEditMode() : askPassword());

async function submit() {
  try {
    const { defaultPassword } = await api.login($('pw-unlock-inp').value);
    closeModal('pw-unlock-modal');
    $('default-pw-warning').hidden = !defaultPassword;
    if (state.editMode) {
      // Session expired mid-edit: keep the unsaved changes and retry.
      save();
    } else {
      await load();
      setEditMode(true);
    }
  } catch (error) {
    $('pw-unlock-error').textContent = error.status ? error.message : 'Cannot reach the server';
    $('pw-unlock-inp').value = '';
    invalid('pw-unlock-inp');
  }
}

hooks.sessionExpired = () => askPassword();
register({
  closePwUnlockModal: () => closeModal('pw-unlock-modal'),
  submitPwUnlock: submit,
  onPwUnlockKey: (el, event) => {
    if (event.key === 'Enter') { event.preventDefault(); submit(); }
  },
});
