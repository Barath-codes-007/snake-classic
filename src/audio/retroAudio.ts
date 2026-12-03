/**
 * Original retro monophonic square-wave synthesizer built on Web Audio API.
 * Emulates classic handheld piezo tones without copying any proprietary audio.
 */
export type SoundEffect =
  | 'menu'
  | 'food'
  | 'bonus_spawn'
  | 'bonus_eat'
  | 'pause'
  | 'collision'
  | 'game_over'
  | 'victory'
  | 'speed_up';

interface ToneStep {
  readonly freqHz: number;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly type?: OscillatorType;
}

const SOUND_PATTERNS: Record<SoundEffect, readonly ToneStep[]> = {
  menu: [{ freqHz: 1180, durationSec: 0.035, delaySec: 0 }],
  food: [
    { freqHz: 880, durationSec: 0.045, delaySec: 0 },
    { freqHz: 1320, durationSec: 0.055, delaySec: 0.045 },
  ],
  bonus_spawn: [
    { freqHz: 740, durationSec: 0.04, delaySec: 0 },
    { freqHz: 988, durationSec: 0.04, delaySec: 0.045 },
    { freqHz: 1480, durationSec: 0.055, delaySec: 0.09 },
  ],
  bonus_eat: [
    { freqHz: 1046, durationSec: 0.045, delaySec: 0 },
    { freqHz: 1318, durationSec: 0.045, delaySec: 0.045 },
    { freqHz: 1568, durationSec: 0.045, delaySec: 0.09 },
    { freqHz: 2093, durationSec: 0.09, delaySec: 0.135 },
  ],
  pause: [
    { freqHz: 660, durationSec: 0.05, delaySec: 0 },
    { freqHz: 520, durationSec: 0.06, delaySec: 0.055 },
  ],
  collision: [
    { freqHz: 240, durationSec: 0.08, delaySec: 0, type: 'sawtooth' },
    { freqHz: 165, durationSec: 0.12, delaySec: 0.08, type: 'square' },
  ],
  game_over: [
    { freqHz: 523, durationSec: 0.09, delaySec: 0 },
    { freqHz: 440, durationSec: 0.09, delaySec: 0.1 },
    { freqHz: 349, durationSec: 0.09, delaySec: 0.2 },
    { freqHz: 262, durationSec: 0.22, delaySec: 0.3 },
  ],
  victory: [
    { freqHz: 523, durationSec: 0.07, delaySec: 0 },
    { freqHz: 659, durationSec: 0.07, delaySec: 0.075 },
    { freqHz: 784, durationSec: 0.07, delaySec: 0.15 },
    { freqHz: 1046, durationSec: 0.18, delaySec: 0.225 },
  ],
  speed_up: [
    { freqHz: 988, durationSec: 0.04, delaySec: 0 },
    { freqHz: 1480, durationSec: 0.07, delaySec: 0.045 },
  ],
};

export class RetroAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.45;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  unlock(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  play(effect: SoundEffect): void {
    if (!this.enabled || this.volume <= 0.001) {
      return;
    }
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') {
      return;
    }

    const now = this.ctx.currentTime;
    const steps = SOUND_PATTERNS[effect];
    const peakGain = 0.18 * this.volume;

    for (const step of steps) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = step.type ?? 'square';
      osc.frequency.setValueAtTime(step.freqHz, now + step.delaySec);

      const start = now + step.delaySec;
      const end = start + step.durationSec;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(end + 0.005);
    }
  }
}
