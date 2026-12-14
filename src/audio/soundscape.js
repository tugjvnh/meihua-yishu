/**
 * 纯 Web Audio API 五声古琴 / 编钟清音合成器（零外部音频文件）
 * 音阶：D 宫五声音阶 (D4, E4, F#4, A4, B4, D5, E5, F#5, A5)
 */
const PENTATONIC = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];

class Soundscape {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  }

  _pluck(freq, startOffset = 0, duration = 1.6, gainPeak = 0.08, type = 'triangle') {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + startOffset;

    const osc = ctx.createOscillator();
    const oscHarmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    oscHarmonic.type = 'sine';
    oscHarmonic.frequency.setValueAtTime(freq * 2, t0);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t0);
    filter.frequency.exponentialRampToValueAtTime(420, t0 + duration);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.25;

    osc.connect(filter);
    oscHarmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t0);
    oscHarmonic.start(t0);
    osc.stop(t0 + duration + 0.05);
    oscHarmonic.stop(t0 + duration + 0.05);
  }

  /** 按住蓄力时的柔和启音 */
  playChargeStart() {
    this._pluck(PENTATONIC[0], 0, 1.1, 0.05, 'sine');
    this._pluck(PENTATONIC[3], 0.14, 1.2, 0.04, 'sine');
  }

  /** 流光轮转阶段的五声散音琶音 */
  playVortex() {
    const seq = [0, 2, 3, 5, 4, 6, 7, 8];
    seq.forEach((idx, i) => {
      this._pluck(PENTATONIC[idx], i * 0.16, 1.35, 0.055, 'triangle');
    });
  }

  /** 灵光聚敛 + 动爻破局编钟清音 */
  playConverge() {
    this._pluck(PENTATONIC[0] / 2, 0, 2.6, 0.09, 'sine');
    this._pluck(PENTATONIC[3], 0.06, 2.2, 0.06, 'triangle');
    this._pluck(PENTATONIC[5], 0.22, 2.4, 0.065, 'sine');
    this._pluck(PENTATONIC[8], 0.42, 2.5, 0.05, 'sine');
  }

  /** 三卦现世收尾清韵 */
  playReveal() {
    this._pluck(PENTATONIC[5], 0, 2.4, 0.07, 'sine');
    this._pluck(PENTATONIC[7], 0.09, 2.6, 0.055, 'sine');
    this._pluck(PENTATONIC[8], 0.18, 2.8, 0.045, 'triangle');
  }
}

export const soundscape = new Soundscape();
