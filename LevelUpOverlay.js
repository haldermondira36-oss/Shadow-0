/**
 * ASCEND — LEVEL UP OVERLAY
 * A full-screen celebration shown whenever the XP Engine reports a level
 * gain, regardless of which page triggered it (PART 3A — LEVEL UP).
 */

import { h, delay } from '../utils/dom.js';
import { eventBus } from '../core/eventBus.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { rankProgress } from '../engines/rankEngine.js';
import { appState } from '../core/state.js';

export function installLevelUpOverlay() {
  eventBus.on('player:levelUp', async (xpResult) => {
    soundService.levelUp();
    hapticService.levelUp();

    const { current: rank } = rankProgress(appState.profile);

    const overlay = h('div', { class: 'levelup-overlay' }, [
      h('div', { class: 'levelup-overlay__badge' }, String(xpResult.level)),
      h('div', { class: 'levelup-overlay__title' }, 'LEVEL UP'),
      h('div', { class: 'text-secondary' }, `Your power has increased. Rank: ${rank.label}`),
    ]);

    document.body.appendChild(overlay);
    await delay(2000);
    overlay.style.animation = 'fadeIn 260ms ease-in reverse';
    await delay(240);
    overlay.remove();
  });

  eventBus.on('rank:up', async (rank) => {
    soundService.rankUp();
    hapticService.levelUp();
  });
}
