/**
 * ASCEND — SOUND SERVICE
 * Premium UI sounds synthesized in real time via the Web Audio API.
 * This keeps the app fully offline-capable with zero binary audio assets
 * to download, cache or go stale — every sound is generated on demand.
 */

class SoundService {
  constructor() {
    this._ctx = null;
    this._enabled = true;
    this._unlocked = false;
  }

  setEnabled(enabled) {
    this._enabled = enabled;
  }

  _ensureContext() {
    if (this._ctx) return this._ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    this._ctx = new AudioCtx();
    return this._ctx;
  }

  /** Must be called from a user gesture (first tap) to satisfy autoplay policies. */
  unlock() {
    const ctx = this._ensureContext();
    if (!ctx || this._unlocked) return;
    if (ctx.state === 'suspended') ctx.resume();
    this._unlocked = true;
  }

  _tone({ freq = 440, duration = 0.12, type = 'sine', gain = 0.08, delay = 0, glideTo = null }) {
    if (!this._enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    if (glideTo) {
      osc.frequency.exponentialRampToValueAtTime(glideTo, ctx.currentTime + delay + duration);
    }

    gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);

    osc.connect(gainNode).connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
  }

  click() {
    this._tone({ freq: 620, duration: 0.05, type: 'sine', gain: 0.05 });
  }

  cardOpen() {
    this._tone({ freq: 300, duration: 0.14, type: 'sine', gain: 0.05, glideTo: 500 });
  }

  missionAccepted() {
    this._tone({ freq: 440, duration: 0.09, gain: 0.06 });
    this._tone({ freq: 660, duration: 0.12, gain: 0.06, delay: 0.08 });
  }

  missionCompleted() {
    this._tone({ freq: 523, duration: 0.1, gain: 0.07 });
    this._tone({ freq: 659, duration: 0.1, gain: 0.07, delay: 0.09 });
    this._tone({ freq: 784, duration: 0.18, gain: 0.08, delay: 0.18 });
  }

  workoutStart() {
    this._tone({ freq: 220, duration: 0.2, type: 'sawtooth', gain: 0.04, glideTo: 440 });
  }

  achievement() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone({ freq: f, duration: 0.16, gain: 0.07, delay: i * 0.09 });
    });
  }

  levelUp() {
    [392, 523, 659, 784, 987].forEach((f, i) => {
      this._tone({ freq: f, duration: 0.22, gain: 0.08, delay: i * 0.07, type: 'triangle' });
    });
  }

  rankUp() {
    [261.6, 329.6, 392, 523.25, 659.25, 784].forEach((f, i) => {
      this._tone({ freq: f, duration: 0.28, gain: 0.09, delay: i * 0.06, type: 'sine' });
    });
  }

  warning() {
    this._tone({ freq: 300, duration: 0.16, type: 'square', gain: 0.045 });
    this._tone({ freq: 220, duration: 0.16, type: 'square', gain: 0.045, delay: 0.18 });
  }

  error() {
    this._tone({ freq: 200, duration: 0.22, type: 'sawtooth', gain: 0.05, glideTo: 120 });
  }

  notification() {
    this._tone({ freq: 880, duration: 0.08, gain: 0.05 });
    this._tone({ freq: 1108, duration: 0.1, gain: 0.05, delay: 0.09 });
  }

  systemOnline() {
    [220, 330, 440, 660].forEach((f, i) => {
      this._tone({ freq: f, duration: 0.2, gain: 0.06, delay: i * 0.12, type: 'triangle' });
    });
  }

  /** Distinct rising chime for the daily System Initialization "BEGIN" reveal. */
  systemReady() {
    [261.6, 311.1, 392, 466.2, 587.3].forEach((f, i) => {
      this._tone({ freq: f, duration: 0.24, gain: 0.065, delay: i * 0.075, type: 'sine' });
    });
  }

  /** Soft, quick blip for each typewriter line in System Initialization. ratio (0-1) raises pitch across steps. */
  systemBlip(ratio = 0) {
    const freq = 620 + Math.max(0, Math.min(1, ratio)) * 360;
    this._tone({ freq, duration: 0.045, gain: 0.035, type: 'sine' });
  }
}

export const soundService = new SoundService();
