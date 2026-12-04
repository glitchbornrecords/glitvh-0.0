export class AudioConductor {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private bpm = 140;
  private durationSec = 98;
  private fallbackTime = 0;
  private lastAudioTime = -1;
  private audioStallSec = 0;
  private playing = false;

  public startTrack(url: string, bpm: number, durationSec: number): void {
    this.stop();
    this.bpm = bpm;
    this.durationSec = Math.max(1, durationSec);
    this.fallbackTime = 0;
    this.lastAudioTime = -1;
    this.audioStallSec = 0;
    this.playing = true;

    try {
      const el = new Audio(url);
      el.loop = true;
      el.volume = 0.65;
      el.play().catch(() => {
        // Autoplay policy fallback — fallbackTime keeps BPM clock running cleanly
      });
      this.audioEl = el;
    } catch {
      this.audioEl = null;
    }
  }

  public tick(dt: number): void {
    if (!this.playing) return;
    const el = this.audioEl;
    if (
      el &&
      !el.paused &&
      el.readyState >= 2 &&
      Number.isFinite(el.currentTime) &&
      el.currentTime > 0.01
    ) {
      if (Math.abs(el.currentTime - this.lastAudioTime) > 1e-4) {
        this.lastAudioTime = el.currentTime;
        this.audioStallSec = 0;
        this.fallbackTime = el.currentTime;
        return;
      }
      this.audioStallSec += dt;
      if (this.audioStallSec < 0.25) {
        this.fallbackTime += dt;
        return;
      }
    }
    this.fallbackTime += dt;
  }

  public getTime(): number {
    return this.fallbackTime;
  }

  public getProgress(): number {
    return Math.max(0, Math.min(1, this.fallbackTime / this.durationSec));
  }

  /** 0..1 smooth pulse peaking cleanly on each musical downbeat */
  public getBeatWave(): number {
    const beats = (this.fallbackTime * this.bpm) / 60;
    const frac = beats - Math.floor(beats);
    return Math.pow(1 - frac, 2.2);
  }

  /** True when within the tight on-beat window for +25% Boost bonus */
  public isOnBeat(): boolean {
    const beats = (this.fallbackTime * this.bpm) / 60;
    const frac = beats - Math.floor(beats);
    return frac < 0.22 || frac > 0.82;
  }

  public playSfx(kind: 'hit' | 'slash' | 'boost' | 'pickup' | 'boss' | 'extract'): void {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => undefined);
      }
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      if (kind === 'hit') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.07);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (kind === 'slash') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (kind === 'boost') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (kind === 'pickup') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(560, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.07);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (kind === 'boss') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.45);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.25);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // ignore WebAudio limits
    }
  }

  public setPaused(paused: boolean): void {
    this.playing = !paused;
    if (!this.audioEl) return;
    if (paused) {
      this.audioEl.pause();
    } else {
      this.audioEl.play().catch(() => undefined);
    }
  }

  public stop(): void {
    this.playing = false;
    this.lastAudioTime = -1;
    this.audioStallSec = 0;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
  }
}
