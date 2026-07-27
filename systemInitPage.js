/**
 * ASCEND — SYSTEM INITIALIZATION (DAILY)
 * A premium, original cinematic sequence shown once per calendar day for
 * a returning, onboarded player — distinct from the one-time onboarding
 * System Activation screen. Every visual (3D core, holographic scanner,
 * volumetric rays, particle field, glass console, typewriter) is built
 * from ASCEND's own design tokens and keyframes — no copied assets, text,
 * sounds, or animations from any anime, game, or other property.
 */

import { h, delay } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { getTodayMissions } from '../engines/questEngine.js';
import { getTodayWorkout } from '../engines/workoutEngine.js';

const SYSINIT_LOG_LINES = [
  'SYSTEM INITIALIZING...',
  'Verifying User Identity...',
  'Loading Daily Missions...',
  'Syncing Progress...',
  'AI Coach Online...',
  'Discipline Protocol Activated.',
  "Today's Mission Ready.",
];

const LINE_HOLD_MS = 90;
const HEADLINE_GAP_MS = 450;
const SUBHEADLINE_GAP_MS = 420;
const SKIP_UNLOCK_MS = 2000;
const FLASH_MS = 420;
const LEAVE_MS = 420;

function raceDelay(ms, skipPromise) {
  return Promise.race([delay(ms), skipPromise]);
}

/**
 * Rough, non-invasive performance tier so the cinematic stays smooth on
 * entry-level Android hardware. Only used to cut the most GPU-expensive
 * layer (the large blurred volumetric ray gradient) and reduce particle
 * count — every remaining effect is transform/opacity only, which stays
 * compositor-cheap regardless of tier.
 */
function detectPerfTier(reducedMotion) {
  if (reducedMotion) return 'reduced';
  const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null;
  const isLow = (mem !== null && mem <= 3) || (cores !== null && cores <= 4);
  return isLow ? 'low' : 'high';
}

function particleCountForTier(tier) {
  if (tier === 'reduced') return 0;
  if (tier === 'low') return 10;
  return 20;
}

function buildParticles(count) {
  return Array.from({ length: count }, () => {
    const size = 2 + Math.random() * 3;
    const startX = Math.random() * 100;
    const startY = 35 + Math.random() * 55;
    const driftX = Math.round((Math.random() - 0.5) * 90);
    const driftY = -Math.round(120 + Math.random() * 170);
    const depth = 0.3 + Math.random() * 0.7; // simulated z-depth for a light parallax/physics feel
    const dur = (4 + Math.random() * 3).toFixed(2);
    const startDelay = (Math.random() * 3).toFixed(2);
    return h('div', {
      class: 'sysinit__particle',
      style: `width:${(size * depth).toFixed(1)}px; height:${(size * depth).toFixed(1)}px; `
        + `left:${startX}%; top:${startY}%; opacity:${depth.toFixed(2)}; `
        + `filter: blur(${(1.2 * (1 - depth)).toFixed(1)}px); `
        + `--drift-x:${driftX}px; --drift-y:${driftY}px; `
        + `animation-duration:${dur}s; animation-delay:${startDelay}s;`,
    });
  });
}

/** Spawns one expanding "energy pulse" ring from the core, auto-removed when its animation ends. */
function spawnPulseRing(scene) {
  const ring = h('div', { class: 'sysinit__pulse-ring' });
  ring.addEventListener('animationend', () => ring.remove());
  scene.appendChild(ring);
}

async function typeLine(panel, scene, text, stepIndex, totalSteps, reducedMotion, skipPromise, isSkipped) {
  const textSpan = h('span', {});
  const caret = h('span', { class: 'sysinit__caret' });
  const lineEl = h('div', { class: 'sysinit__line is-active' }, [
    h('span', { class: 'sysinit__line-dot' }),
    textSpan,
    caret,
  ]);
  panel.appendChild(lineEl);

  if (reducedMotion) {
    textSpan.textContent = text;
  } else {
    // Pitch rises slightly across steps — a subtle "charging up" cue.
    soundService.systemBlip(stepIndex / Math.max(1, totalSteps - 1));
    const charDelay = Math.max(8, Math.min(22, 380 / text.length));
    for (let i = 0; i < text.length; i += 1) {
      if (isSkipped()) { textSpan.textContent = text; break; }
      textSpan.textContent += text[i];
      // eslint-disable-next-line no-await-in-loop
      await raceDelay(charDelay, skipPromise);
    }
  }

  caret.remove();
  lineEl.classList.remove('is-active');
  lineEl.classList.add('is-done');

  // Progressive glow intensity + cinematic camera push-in, both tied to
  // real completed-step progress rather than a fixed timer.
  const progress = (stepIndex + 1) / totalSteps;
  scene.style.setProperty('--core-intensity', progress.toFixed(3));
  scene.style.setProperty('--sysinit-zoom', (0.92 + progress * 0.1).toFixed(3));

  if (!reducedMotion) spawnPulseRing(scene);
  hapticService.tap(); // haptic feedback after each completed initialization step

  await raceDelay(reducedMotion ? 30 : LINE_HOLD_MS, skipPromise);
}

export async function renderSystemInit(container) {
  soundService.unlock();

  // Preload the Dashboard's real data dependencies in the background while
  // the cinematic plays, so the Dashboard renders instantly once BEGIN is
  // pressed — a genuine prefetch, not a fake loading animation.
  const dashboardPreload = Promise.all([
    getTodayMissions(),
    getTodayWorkout(appState.profile),
  ]).catch(() => {});

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const perfTier = detectPerfTier(reducedMotion);
  const particleCount = particleCountForTier(perfTier);

  let skipped = false;
  let resolveSkip;
  const skipPromise = new Promise((resolve) => { resolveSkip = resolve; });
  const isSkipped = () => skipped;

  const panel = h('div', { class: 'sysinit__panel' });
  const stage = h('div', { class: 'stack', style: 'align-items:center; gap: var(--space-m);' });
  const flash = h('div', { class: 'sysinit__flash' });

  const scene = h('div', { class: 'sysinit__scene', style: '--core-intensity:0.15; --sysinit-zoom:0.92;' }, [
    perfTier === 'low' || perfTier === 'reduced' ? null : h('div', { class: 'sysinit__rays' }),
    h('div', { class: 'sysinit__scanner' }, [
      reducedMotion ? null : h('div', { class: 'sysinit__scanner-sweep' }),
      h('div', { class: 'sysinit__scanner-ring' }),
      h('div', { class: 'sysinit__scanner-ring sysinit__scanner-ring--2' }),
    ]),
    h('div', { class: 'sysinit__core3d' }, [
      h('div', { class: 'sysinit__orbit sysinit__orbit--1' }),
      h('div', { class: 'sysinit__orbit sysinit__orbit--2' }),
      h('div', { class: 'sysinit__orbit sysinit__orbit--3' }),
      h('div', { class: 'sysinit__core-sphere' }, [
        h('div', { class: 'sysinit__core-glyph' }, 'A'),
      ]),
    ]),
  ]);

  const skipBtn = h('button', {
    class: 'sysinit__skip',
    onClick: () => {
      if (skipped) return;
      skipped = true;
      soundService.click();
      hapticService.tap();
      skipBtn.disabled = true;
      skipBtn.classList.remove('is-visible');
      resolveSkip();
    },
  }, 'Skip');

  const el = h('div', { class: `sysinit ${perfTier === 'low' ? 'sysinit--low-tier' : ''}` }, [
    ...buildParticles(particleCount),
    h('div', { class: 'sysinit__scanlines' }),
    reducedMotion ? null : h('div', { class: 'sysinit__sweep' }),
    flash,
    skipBtn,
    scene,
    panel,
    stage,
  ]);

  container.appendChild(el);

  delay(SKIP_UNLOCK_MS).then(() => {
    if (!skipped) skipBtn.classList.add('is-visible');
  });

  soundService.systemOnline();
  hapticService.tap();

  // --- Boot log (typewriter, driving progressive glow + camera zoom) ---
  for (let i = 0; i < SYSINIT_LOG_LINES.length; i += 1) {
    if (skipped) break;
    // eslint-disable-next-line no-await-in-loop
    await typeLine(panel, scene, SYSINIT_LOG_LINES[i], i, SYSINIT_LOG_LINES.length, reducedMotion, skipPromise, isSkipped);
  }

  if (skipped) {
    // Ensure every line is shown in its completed state regardless of
    // exactly where the typewriter was interrupted, and jump the core
    // straight to full activation.
    panel.innerHTML = '';
    SYSINIT_LOG_LINES.forEach((text) => {
      panel.appendChild(h('div', { class: 'sysinit__line is-done' }, [
        h('span', { class: 'sysinit__line-dot' }),
        h('span', {}, text),
      ]));
    });
    scene.style.setProperty('--core-intensity', '1');
    scene.style.setProperty('--sysinit-zoom', '1.02');
  }

  await raceDelay(reducedMotion ? 40 : 260, skipPromise);

  // --- Headline reveal ---
  hapticService.success();
  stage.appendChild(h('div', { class: 'sysinit__headline' }, 'WELCOME BACK'));
  soundService.notification();
  await raceDelay(reducedMotion ? 60 : HEADLINE_GAP_MS, skipPromise);

  stage.appendChild(h('div', { class: 'sysinit__subheadline' }, 'READY TO ASCEND?'));
  scene.style.setProperty('--sysinit-zoom', '1.05');
  await raceDelay(reducedMotion ? 60 : SUBHEADLINE_GAP_MS, skipPromise);

  // --- BEGIN — full core activation ---
  scene.style.setProperty('--core-intensity', '1');
  soundService.systemReady();
  hapticService.levelUp();
  skipBtn.classList.remove('is-visible');

  const beginBtn = h('button', {
    class: 'sysinit__begin',
    onClick: async () => {
      beginBtn.disabled = true;
      soundService.click();
      hapticService.tap();
      await appState.markDailyInitDone();

      // Ultra-smooth "portal" transition: a bright flash beat, then the
      // whole scene fades/scales out together, before the Dashboard
      // (already preloaded) mounts underneath.
      if (!reducedMotion) {
        flash.classList.add('is-active');
        await delay(FLASH_MS * 0.4);
      }
      el.classList.add('is-leaving');
      await delay(reducedMotion ? 60 : LEAVE_MS);
      router.replace('/dashboard');
    },
  }, 'BEGIN');
  stage.appendChild(beginBtn);

  await dashboardPreload;
}
