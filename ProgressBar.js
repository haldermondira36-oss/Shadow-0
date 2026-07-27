/**
 * ASCEND — PROGRESS BAR COMPONENT
 * Two variants: xpBar() for the golden XP fill, bar() for generic progress
 * (e.g. onboarding step, mission completion).
 */

import { h } from '../utils/dom.js';

export function createXpBar(progress = 0) {
  const fill = h('div', { class: 'xp-bar__fill' });
  const el = h('div', { class: 'xp-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, [fill]);
  setXpBarProgress(el, progress);
  return el;
}

export function setXpBarProgress(el, progress) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  const fill = el.querySelector('.xp-bar__fill');
  requestAnimationFrame(() => { fill.style.width = `${pct}%`; });
  el.setAttribute('aria-valuenow', Math.round(pct));
}

export function createBar(progress = 0) {
  const fill = h('div', { class: 'bar__fill' });
  const el = h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, [fill]);
  setBarProgress(el, progress);
  return el;
}

export function setBarProgress(el, progress) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  const fill = el.querySelector('.bar__fill');
  requestAnimationFrame(() => { fill.style.width = `${pct}%`; });
  el.setAttribute('aria-valuenow', Math.round(pct));
}
