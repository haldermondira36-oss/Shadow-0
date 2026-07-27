/**
 * ASCEND — SPLASH SCREEN PAGE
 * Shown once per cold start. Duration ~2.5s per UI/UX spec, then routes to
 * System Activation (first launch ever), Onboarding, the once-per-day
 * System Initialization sequence, or straight into the Dashboard.
 */

import { h, delay } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';

const APP_VERSION = '1.0.0';

export async function renderSplash(container) {
  const particles = Array.from({ length: 10 }, (_, i) => h('div', {
    class: 'splash__particle',
    style: `top:${10 + Math.random() * 80}%; left:${10 + Math.random() * 80}%; animation-delay:${(i * 0.4).toFixed(2)}s;`,
  }));

  const loaderFill = h('div', { class: 'splash__loader-fill' });

  const el = h('div', { class: 'splash' }, [
    ...particles,
    h('div', { class: 'splash__mark' }, [
      h('div', { class: 'splash__ring splash__ring--outer' }),
      h('div', { class: 'splash__ring' }),
      h('div', { class: 'splash__glyph' }, 'A'),
    ]),
    h('div', { class: 'splash__wordmark' }, 'ASCEND'),
    h('div', { class: 'splash__tagline' }, 'Level Up Your Life'),
    h('div', { class: 'splash__loader' }, [loaderFill]),
    h('div', { class: 'splash__version' }, `v${APP_VERSION}`),
  ]);

  container.appendChild(el);

  requestAnimationFrame(() => {
    loaderFill.style.transition = 'width 2000ms cubic-bezier(0.16,1,0.3,1)';
    requestAnimationFrame(() => { loaderFill.style.width = '100%'; });
  });

  await appState.hydrate();
  await delay(2200);

  el.classList.add('is-leaving');
  await delay(420);

  if (!appState.hasActivated()) {
    router.replace('/activation');
  } else if (!appState.isOnboarded()) {
    router.replace('/onboarding');
  } else if (!appState.isDailyInitDoneToday()) {
    router.replace('/system-init');
  } else {
    router.replace('/dashboard');
  }
}
