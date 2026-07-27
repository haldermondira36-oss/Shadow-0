/**
 * ASCEND — TOP BAR
 * Reused at the top of every authenticated page: profile picture, level,
 * a compact XP bar, notifications, and settings (PART 3A — NAVIGATION).
 */

import { h } from '../utils/dom.js';
import { router } from '../core/router.js';
import { levelProgress } from '../engines/xpEngine.js';
import { createXpBar } from './ProgressBar.js';
import { icon } from '../utils/icons.js';
import { soundService } from '../services/soundService.js';

export function createTopBar(profile, { title = null } = {}) {
  const initials = (profile.name || 'P').trim().slice(0, 1).toUpperCase();
  const xpBar = createXpBar(levelProgress(profile));
  xpBar.style.height = '6px';
  xpBar.style.width = '84px';

  return h('div', { class: 'topbar' }, [
    h('button', {
      class: 'topbar__avatar',
      'aria-label': 'Profile',
      onClick: () => { soundService.click(); router.navigate('/profile'); },
    }, initials),

    h('div', { class: 'topbar__mid' }, [
      title ? h('div', { class: 'topbar__title' }, title) : h('div', { class: 'topbar__level' }, `LEVEL ${profile.level}`),
      title ? null : xpBar,
    ]),

    h('button', {
      class: 'topbar__icon-btn',
      'aria-label': 'Settings',
      onClick: () => { soundService.click(); router.navigate('/profile'); },
    }, [icon('settings')]),
  ]);
}
