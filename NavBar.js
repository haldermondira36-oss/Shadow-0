/**
 * ASCEND — BOTTOM NAVIGATION
 * Persistent across all authenticated screens. Mounted once by app.js into
 * a sibling container of #view-root (outside the router's swap target) so
 * it survives page transitions, per PART 3A — NAVIGATION.
 */

import { h } from '../utils/dom.js';
import { router } from '../core/router.js';
import { eventBus } from '../core/eventBus.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';

const ITEMS = [
  { path: '/dashboard', label: 'Home', icon: 'home' },
  { path: '/quests', label: 'Quests', icon: 'target' },
  { path: '/workout', label: 'Workout', icon: 'dumbbell' },
  { path: '/progress', label: 'Progress', icon: 'trophy' },
  { path: '/profile', label: 'Profile', icon: 'user' },
];

const VISIBLE_ON = new Set(ITEMS.map((i) => i.path));

export function mountNavBar(container) {
  const nav = h('nav', { class: 'nav-bottom', role: 'navigation', 'aria-label': 'Primary' });

  const buttons = ITEMS.map((item) => {
    const btn = h('button', {
      type: 'button',
      class: 'nav-bottom__item',
      dataset: { path: item.path },
      onClick: () => {
        soundService.click();
        hapticService.tap();
        router.navigate(item.path);
      },
    }, [
      icon(item.icon, 'nav-bottom__icon'),
      h('span', { class: 'nav-bottom__label' }, item.label),
    ]);
    nav.appendChild(btn);
    return btn;
  });

  function setActive(path) {
    const isVisible = VISIBLE_ON.has(path);
    nav.classList.toggle('nav-bottom--hidden', !isVisible);
    buttons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.path === path);
    });
  }

  eventBus.on('route:changed', ({ path }) => setActive(path));
  container.appendChild(nav);
  return nav;
}
