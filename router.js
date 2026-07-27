/**
 * ASCEND — ROUTER
 * Lightweight hash-based router. No external dependencies so the app stays
 * compatible with static hosting, offline caching and WebView packaging.
 *
 * Navigation uses a monotonically increasing token instead of a blocking
 * "is navigating" flag. This matters because several pages (splash,
 * activation) call router.replace() as the very last step of their own
 * render() — i.e. while the router is still technically "inside" the
 * render that triggered it. A blocking flag would silently drop that call.
 * The token lets a newer navigation always win, while a stale render that
 * finishes late is simply discarded instead of corrupting router state.
 */

import { eventBus } from './eventBus.js';

class Router {
  constructor() {
    this.routes = new Map();
    this.guards = [];
    this.root = null;
    this.current = null;
    this._navToken = 0;
  }

  init(rootEl) {
    this.root = rootEl;
    window.addEventListener('hashchange', () => this._handleChange());
  }

  /** Register a page renderer. render(container, params) -> optional cleanup fn */
  register(path, render, options = {}) {
    this.routes.set(path, { render, options });
  }

  /** Guards run before every navigation. Return a redirect path string to block, or null to allow. */
  addGuard(fn) {
    this.guards.push(fn);
  }

  start(fallback = '/splash') {
    if (!location.hash) {
      location.hash = `#${fallback}`;
    } else {
      this._handleChange();
    }
  }

  navigate(path, params = {}) {
    const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
    location.hash = `#${path}${query}`;
  }

  replace(path, params = {}) {
    const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
    history.replaceState(null, '', `#${path}${query}`);
    this._handleChange();
  }

  async _handleChange() {
    const token = ++this._navToken;

    const raw = location.hash.replace('#', '');
    const [path, queryString] = raw.split('?');
    const params = Object.fromEntries(new URLSearchParams(queryString || ''));

    for (const guard of this.guards) {
      const redirect = await guard(path, params);
      if (token !== this._navToken) return; // superseded while the guard was running
      if (redirect) {
        this.replace(redirect);
        return;
      }
    }

    const route = this.routes.get(path) || this.routes.get('/404');
    if (!route) return;

    await this._render(route, path, params, token);
  }

  async _render(route, path, params, token) {
    // Only the render that owns the *current* token may touch shared DOM/state.
    if (token !== this._navToken) return;

    if (this.current?.cleanup) {
      try { this.current.cleanup(); } catch (err) { console.error(err); }
    }

    const outgoing = this.root.firstElementChild;
    if (outgoing && !route.options.skipTransition) {
      outgoing.classList.add('page-exit');
      await new Promise((r) => setTimeout(r, 180));
      if (token !== this._navToken) return; // superseded during exit animation
    }

    this.root.innerHTML = '';
    const container = document.createElement('div');
    container.className = 'page-enter';
    this.root.appendChild(container);

    const cleanup = await route.render(container, params);

    // The render function may itself have triggered a newer navigation
    // (e.g. splash -> activation) while it was running. If so, a later
    // call to _render has already taken ownership of the DOM — discard
    // this stale result instead of overwriting router state.
    if (token !== this._navToken) return;

    this.current = { path, cleanup };
    eventBus.emit('route:changed', { path, params });
    window.scrollTo(0, 0);
  }
}

export const router = new Router();
