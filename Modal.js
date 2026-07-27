/**
 * ASCEND — MODAL COMPONENT
 * Usage:
 *   openModal({
 *     title: 'Reset Progress',
 *     body: 'This cannot be undone.',
 *     confirmLabel: 'Reset',
 *     danger: true,
 *     onConfirm: async () => { ... }
 *   });
 */

import { h } from '../utils/dom.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';

export function openModal({
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm = null,
  onCancel = null,
}) {
  const overlay = h('div', { class: 'modal-overlay', role: 'dialog', 'aria-modal': 'true' });

  const close = (cb) => {
    overlay.style.animation = 'fadeIn 160ms ease-in reverse';
    setTimeout(() => {
      overlay.remove();
      if (cb) cb();
    }, 140);
  };

  const modal = h('div', { class: 'modal' }, [
    h('div', { class: 'modal__handle' }),
    h('h3', { class: 'modal__title' }, title),
    h('p', { class: 'modal__body' }, body),
    h('div', { class: 'modal__actions' }, [
      h('button', {
        class: 'btn btn--secondary',
        onClick: () => { soundService.click(); close(onCancel); },
      }, cancelLabel),
      h('button', {
        class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`,
        onClick: async () => {
          hapticService.tap();
          soundService.click();
          close();
          if (onConfirm) await onConfirm();
        },
      }, confirmLabel),
    ]),
  ]);

  overlay.appendChild(modal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close(onCancel);
  });

  document.body.appendChild(overlay);
  return () => close();
}
