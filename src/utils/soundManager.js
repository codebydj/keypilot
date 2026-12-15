/**
 * Lightweight Web Audio API sound synthesizer.
 * Zero external audio files required, zero per-keystroke Audio objects,
 * and initializes lazily only after user interaction.
 */
class SoundManager {
  constructor() {
    this.ctx = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, duration = 0.045, type = 'sine', gain = 0.08 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      vol.gain.setValueAtTime(Math.max(0.001, gain), ctx.currentTime);
      vol.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors
    }
  }

  playKey(isCorrect, settings) {
    if (!settings?.enabled || settings?.muted) return;
    const vol = (settings.masterVolume ?? 0.7) * (settings.keyboardVolume ?? 0.5) * 0.14;
    if (vol <= 0.001) return;
    if (isCorrect) {
      this.playTone({ freq: 520, duration: 0.035, type: 'sine', gain: vol });
    } else {
      this.playTone({ freq: 210, duration: 0.07, type: 'triangle', gain: vol * 1.15 });
    }
  }

  playUI(settings) {
    if (!settings?.enabled || settings?.muted) return;
    const vol = (settings.masterVolume ?? 0.7) * (settings.uiVolume ?? 0.6) * 0.12;
    if (vol <= 0.001) return;
    this.playTone({ freq: 620, duration: 0.04, type: 'sine', gain: vol });
  }

  playReward(settings) {
    if (!settings?.enabled || settings?.muted) return;
    const vol = (settings.masterVolume ?? 0.7) * (settings.rewardVolume ?? 0.8) * 0.16;
    if (vol <= 0.001) return;
    this.playTone({ freq: 523.25, duration: 0.1, type: 'sine', gain: vol });
    setTimeout(() => this.playTone({ freq: 659.25, duration: 0.12, type: 'sine', gain: vol }), 80);
    setTimeout(() => this.playTone({ freq: 783.99, duration: 0.18, type: 'sine', gain: vol }), 160);
  }
}

export const soundManager = new SoundManager();
