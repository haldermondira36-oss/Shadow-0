/**
 * ASCEND — GENERAL HELPERS
 */

export function formatNumber(n) {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function nowISO() {
  return new Date().toISOString();
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function debounce(fn, wait = 200) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function throttle(fn, wait = 200) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= wait) {
      last = now;
      fn(...args);
    }
  };
}

/** Deep-ish clone safe for plain JSON-like state objects. */
export function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function greetingForHour(hour = new Date().getHours()) {
  if (hour < 5) return 'Late Night';
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  if (hour < 21) return 'Good Evening';
  return 'Good Night';
}
