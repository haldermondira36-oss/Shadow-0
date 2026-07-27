/**
 * ASCEND — BUTTON COMPONENT
 * Every tappable primary action should be created through this factory so
 * sound, haptics and press animation stay consistent across the app.
 */

import { h } from '../utils/dom.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';

export function createButton({
  label,
  variant = 'primary',
  block = false,
  disabled = false,
  icon = null,
  size = '',
  onClick = () => {},
  silent = false,
}) {
  const classes = ['btn', `btn--${variant}`];
  if (block) classes.push('btn--block');
  if (size) classes.push(`btn--${size}`);

  const children = [];
  if (icon) children.push(icon);
  if (label) children.push(h('span', {}, label));

  const btn = h('button', {
    class: classes.join(' '),
    type: 'button',
    disabled,
    onClick: (e) => {
      if (!silent) {
        soundService.unlock();
        soundService.click();
        hapticService.tap();
      }
      onClick(e);
    },
  }, children);

  return btn;
}
