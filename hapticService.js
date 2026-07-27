/**
 * ASCEND — HAPTIC SERVICE
 * Wraps the Vibration API. Automatically disables itself on unsupported
 * devices (e.g. iOS Safari) rather than throwing.
 */

class HapticService {
  constructor() {
    this._enabled = true;
    this._supported = 'vibrate' in navigator;
  }

  setEnabled(enabled) {
    this._enabled = enabled;
  }

  _fire(pattern) {
    if (!this._enabled || !this._supported) return;
    try {
      navigator.vibrate(pattern);
    } catch (err) {
      this._supported = false;
    }
  }

  tap() { this._fire(10); }
  success() { this._fire([12, 40, 18]); }
  warning() { this._fire([20, 30, 20, 30]); }
  levelUp() { this._fire([15, 30, 15, 30, 40]); }
  longPress() { this._fire(25); }
}

export const hapticService = new HapticService();
