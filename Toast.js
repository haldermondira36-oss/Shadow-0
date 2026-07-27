/**
 * ASCEND — TOAST COMPONENT
 * Usage: import { showToast } from '.../Toast.js'; showToast('Saved', 'success');
 */

import { h } from '../utils/dom.js';

let stackEl = null;

function ensureStack() {
  if (stackEl && document.body.contains(stackEl)) return stackEl;
  stackEl = h('div', { class: 'toast-stack', role: 'status', 'aria-live': 'polite' });
  document.body.appendChild(stackEl);
  return stackEl;
}

const ICONS = {
  info: 'ℹ',
  success: '✓',
  warning: '!',
  danger: '✕',
};

export function showToast(message, variant = 'info', duration = 3200) {
  const stack = ensureStack();
  const toast = h('div', { class: `toast toast--${variant}` }, [
    h('span', { class: 'badge', style: 'padding:0.25rem 0.5rem;' }, ICONS[variant] || ICONS.info),
    h('span', {}, message),
  ]);

  stack.appendChild(toast);

  const remove = () => {
    toast.classList.add('toast--exit');
    setTimeout(() => toast.remove(), 260);
  };

  setTimeout(remove, duration);
  toast.addEventListener('click', remove);
  return remove;
}
