class ThaiChiptuneAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private noteIdx = 0;
  public muted = false;

  private readonly thaiScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  public startBgm() {
    if (this.bgmTimer || this.muted) return;
    const pattern = [0, 2, 3, 4, 3, 2, 1, 0, 2, 3, 5, 4, 3, 2, 4, 3];
    this.bgmTimer = window.setInterval(() => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const freq = this.thaiScale[pattern[this.noteIdx % pattern.length]];
      this.playTone(ctx, freq, 'triangle', 0.14, 0.045);
      if (this.noteIdx % 2 === 0) {
        this.playTone(ctx, 2600, 'square', 0.04, 0.012);
      }
      if (this.noteIdx % 4 === 0) {
        this.playDrum(ctx, 110, 0.16, 0.08);
      }
      this.noteIdx++;
    }, 260);
  }

  public stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public sfxAttack() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 240, 'sawtooth', 0.09, 0.06, 90);
  }

  public sfxParry() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 1480, 'square', 0.16, 0.08, 1980);
  }

  public sfxKhongKuen() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playDrum(ctx, 85, 0.45, 0.18);
    this.playTone(ctx, 523.25, 'sawtooth', 0.35, 0.09, 1046.5);
  }

  public sfxSiamSiShake() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    for (let i = 0; i < 4; i++) {
      window.setTimeout(() => this.playTone(ctx, 320 + i * 70, 'square', 0.06, 0.04), i * 80);
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    endFreq?: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  private playDrum(ctx: AudioContext, startFreq: number, duration: number, volume: number) {
    this.playTone(ctx, startFreq, 'sine', duration, volume, 38);
  }
}

export const thaiAudio = new ThaiChiptuneAudioEngine();
