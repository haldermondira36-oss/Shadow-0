/**
 * ASCEND — SYSTEM ACTIVATION PAGE
 * A one-time holographic boot sequence that frames the app as a "System"
 * the player has just been granted access to, per PART 3B spec.
 */

import { h, delay } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { createButton } from '../components/Button.js';

const LOG_LINES = [
  'WELCOME PLAYER',
  'INITIALIZING SYSTEM...',
  'CHECKING USER...',
  'CALIBRATING STAT ENGINE...',
  'SYNCHRONIZATION COMPLETE...',
  'SYSTEM ACTIVATED.',
];

export async function renderActivation(container) {
  soundService.unlock();

  const log = h('div', { class: 'activation__log' });
  const footer = h('div', { class: 'activation__continue' });

  const el = h('div', { class: 'activation' }, [
    h('div', { class: 'activation__core' }, [
      h('div', { class: 'activation__core-ring' }),
      h('div', { class: 'activation__core-ring' }),
      h('div', { class: 'activation__core-ring' }),
      h('div', { class: 'activation__core-glyph' }, 'A'),
    ]),
    h('div', { class: 'activation__title' }, 'SYSTEM ACTIVATION'),
    h('div', { class: 'activation__subtitle' }, 'Your journey begins now.'),
    log,
    footer,
  ]);

  container.appendChild(el);
  soundService.systemOnline();
  hapticService.tap();

  for (let i = 0; i < LOG_LINES.length; i += 1) {
    const line = h('div', { class: 'activation__log-line is-active' }, [
      h('span', { class: 'activation__log-dot' }),
      h('span', {}, LOG_LINES[i]),
    ]);
    log.appendChild(line);
    soundService.notification();
    await delay(i === LOG_LINES.length - 1 ? 480 : 420);
    line.classList.remove('is-active');
    line.classList.add('is-done');
  }

  hapticService.success();
  soundService.missionCompleted();

  const continueBtn = createButton({
    label: 'ENTER THE SYSTEM',
    variant: 'primary',
    block: true,
    onClick: async () => {
      await appState.updateMeta({ hasActivated: true, firstLaunchDate: new Date().toISOString() });
      router.replace('/onboarding');
    },
  });
  footer.appendChild(continueBtn);
}
