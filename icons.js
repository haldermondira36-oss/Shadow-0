/**
 * ASCEND — ICON SET
 * A single, consistent outline icon language. Never mix icon packs.
 * Each function returns an inline <svg> string sized via currentColor.
 */

const base = (paths, viewBox = '0 0 24 24') => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

export const icons = {
  bolt: base('<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>'),
  chevronLeft: base('<path d="M15 18 9 12l6-6"/>'),
  chevronRight: base('<path d="M9 18l6-6-6-6"/>'),
  check: base('<path d="M20 6 9 17l-5-5"/>'),
  flame: base('<path d="M12 2c1 4-4 5-4 9a4 4 0 0 0 8 0c0-2-1-3-1-5 2 1 3 3 3 6a6 6 0 1 1-12 0c0-5 3-7 6-10Z"/>'),
  drop: base('<path d="M12 2s7 8 7 13a7 7 0 1 1-14 0c0-5 7-13 7-13Z"/>'),
  dumbbell: base('<path d="M4 9v6M2 10v4M20 9v6M22 10v4M7 12h10"/>'),
  book: base('<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M20 19H6.5a2.5 2.5 0 0 0 0 5"/>'),
  moon: base('<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>'),
  target: base('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
  trophy: base('<path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M7 5H4a3 3 0 0 0 3 5M17 5h3a3 3 0 0 1-3 5"/>'),
  star: base('<path d="m12 2 3.1 6.3 6.9 1-5 4.9L18.2 21 12 17.8 5.8 21 7 14.2 2 9.3l6.9-1L12 2Z"/>'),
  brain: base('<path d="M9 2a3 3 0 0 0-3 3v.5A2.5 2.5 0 0 0 4.5 8 2.5 2.5 0 0 0 3 10.3 2.7 2.7 0 0 0 4.6 15 3 3 0 0 0 7 19.5 3 3 0 0 0 12 21V5a3 3 0 0 0-3-3Z"/><path d="M15 2a3 3 0 0 1 3 3v.5A2.5 2.5 0 0 1 19.5 8 2.5 2.5 0 0 1 21 10.3 2.7 2.7 0 0 1 19.4 15 3 3 0 0 1 17 19.5 3 3 0 0 1 12 21"/>'),
  settings: base('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1Z"/>'),
  bell: base('<path d="M6 8a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M9.5 19a2.5 2.5 0 0 0 5 0"/>'),
  user: base('<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>'),
  scale: base('<path d="M12 3v18M6 7h12M3 7l3 6a3 3 0 0 0 6 0L9 7M15 7l3 6a3 3 0 0 0 6 0l-3-6"/>'),
  ruler: base('<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v3M15 8v3M19 8v3"/>'),
  home: base('<path d="M4 11 12 4l8 7"/><path d="M6 10v10h5v-6h2v6h5V10"/>'),
  clock: base('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
  shield: base('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/>'),
  lock: base('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  map: base('<path d="M9 3 3 5v16l6-2 6 2 6-2V3l-6 2-6-2Z"/><path d="M9 3v16M15 5v16"/>'),
  mic: base('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/>'),
  image: base('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5-9 9"/>'),
  send: base('<path d="m3 11 18-8-8 18-2-8-8-2Z"/>'),
};

export function icon(name, extraClass = '') {
  const span = document.createElement('span');
  span.className = `icon ${extraClass}`.trim();
  span.innerHTML = icons[name] || icons.star;
  return span;
}
