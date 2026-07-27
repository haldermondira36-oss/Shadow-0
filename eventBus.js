/**
 * ASCEND — EVENT BUS
 * Minimal pub/sub so engines, pages and components stay decoupled.
 * Example: eventBus.emit('xp:gained', { amount: 20 })
 */

class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  on(event, handler) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  once(event, handler) {
    const off = this.on(event, (...args) => {
      off();
      handler(...args);
    });
    return off;
  }

  off(event, handler) {
    if (this._listeners.has(event)) {
      this._listeners.get(event).delete(handler);
    }
  }

  emit(event, payload) {
    if (!this._listeners.has(event)) return;
    // Copy to array so a handler unsubscribing mid-emit can't break iteration.
    [...this._listeners.get(event)].forEach((handler) => {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[ASCEND] event handler error for "${event}"`, err);
      }
    });
  }
}

export const eventBus = new EventBus();
