import { TrackLevelDef } from '../data/types';

export type SfxKind =
  | 'hit'
  | 'crit'
  | 'bolt'
  | 'lightning'
  | 'blast'
  | 'shrine'
  | 'chest'
  | 'levelup'
  | 'boost'
  | 'merge'
  | 'boss'
  | 'hurt'
  | 'extract'
  | 'xp'
  | 'telegraph'
  | 'incursion'
  | 'click';

// Soft minor-pentatonic bell intervals (D minor gothic harmony — never pierces over music)
const XP_BELL_HZ = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46];

/**
 * Song-synced Audio & Sculpted Dark-Gothic SFX Conductor.
 * Plays the real Feed King & Fateful MP3 tracks cleanly up front, while routing all
 * combat SFX through a warm low-pass filter + dynamics limiter using soft sub-thumps,
 * filtered air-whooshes, and muted harmonic chimes so SFX feel punchy yet never harsh.
 */
export class AudioConductor {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterVol = 0.85;
  private musicVol = 0.78;
  private sfxVol = 0.65;
  private currentTrack: TrackLevelDef | null = null;
  private fallbackClock = 0;
  private isPaused = false;
  private autoplayBlocked = false;
  private audioLoadFailed = false;
  private gestureUnlockHandler: (() => void) | null = null;
  private lastSfxTime: Record<string, number> = {};
  private xpChainIndex = 0;
  private lastXpMs = 0;

  setVolumes(master: number, music: number, sfx: number): void {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    if (this.audioEl) {
      this.audioEl.volume = Math.max(0, Math.min(1, this.masterVol * this.musicVol));
    }
    if (this.masterBus && this.ctx) {
      this.masterBus.gain.setTargetAtTime(
        Math.max(0, Math.min(1, this.masterVol * this.sfxVol * 0.72)),
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  private ensureContext(): { ctx: AudioContext; bus: GainNode } | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // Master SFX chain: bus -> warm lowpass (removes digital harshness) -> limiter -> speakers
      const bus = this.ctx.createGain();
      bus.gain.value = Math.max(0, Math.min(1, this.masterVol * this.sfxVol * 0.72));

      const warmth = this.ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 3400;
      warmth.Q.value = 0.7;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.12;

      bus.connect(warmth);
      warmth.connect(comp);
      comp.connect(this.ctx.destination);
      this.masterBus = bus;

      // Pre-bake 0.6s soft pink-ish noise buffer for organic whooshes, slashes, and booms
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i += 1) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.4));
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterBus) return null;
    return { ctx: this.ctx, bus: this.masterBus };
  }

  private playFilteredNoise(
    ctx: AudioContext,
    bus: GainNode,
    now: number,
    opts: {
      dur: number;
      filterType: BiquadFilterType;
      freqStart: number;
      freqEnd: number;
      q?: number;
      vol: number;
      attack?: number;
    },
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.value = opts.q ?? 1.2;
    filter.frequency.setValueAtTime(opts.freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + opts.dur);

    const g = ctx.createGain();
    const atk = opts.attack ?? 0.008;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(opts.vol, now + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, now + opts.dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(bus);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        g.disconnect();
      } catch {
        // already disconnected
      }
    };
    src.start(now);
    src.stop(now + opts.dur + 0.02);
  }

  private playTone(
    ctx: AudioContext,
    bus: GainNode,
    now: number,
    opts: {
      type: OscillatorType;
      fStart: number;
      fEnd: number;
      dur: number;
      vol: number;
      attack?: number;
      delay?: number;
      lpfHz?: number;
    },
  ): void {
    const t0 = now + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.fStart, t0);
    if (Math.abs(opts.fEnd - opts.fStart) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.fEnd), t0 + opts.dur);
    }

    const g = ctx.createGain();
    const atk = opts.attack ?? 0.006;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(opts.vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + opts.dur);

    let filterNode: BiquadFilterNode | null = null;
    if (opts.lpfHz) {
      filterNode = ctx.createBiquadFilter();
      filterNode.type = 'lowpass';
      filterNode.frequency.value = opts.lpfHz;
      osc.connect(filterNode);
      filterNode.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(bus);
    osc.onended = () => {
      try {
        osc.disconnect();
        if (filterNode) filterNode.disconnect();
        g.disconnect();
      } catch {
        // already disconnected
      }
    };
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.02);
  }

  private attachGestureUnlock(): void {
    if (typeof window === 'undefined' || this.gestureUnlockHandler) return;
    const handler = () => {
      this.retryBlockedPlayback();
    };
    this.gestureUnlockHandler = handler;
    window.addEventListener('pointerdown', handler, { passive: true });
    window.addEventListener('touchstart', handler, { passive: true });
    window.addEventListener('keydown', handler, { passive: true });
  }

  private detachGestureUnlock(): void {
    if (typeof window === 'undefined' || !this.gestureUnlockHandler) return;
    window.removeEventListener('pointerdown', this.gestureUnlockHandler);
    window.removeEventListener('touchstart', this.gestureUnlockHandler);
    window.removeEventListener('keydown', this.gestureUnlockHandler);
    this.gestureUnlockHandler = null;
  }

  public retryBlockedPlayback(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.autoplayBlocked || this.isPaused || this.audioLoadFailed || !this.audioEl) {
      if (!this.autoplayBlocked) this.detachGestureUnlock();
      return;
    }
    const el = this.audioEl;
    if (el.paused) {
      // Align playhead to fallbackClock when unblocking mid-track so beat sync stays tight
      const dur =
        Number.isFinite(el.duration) && el.duration > 10
          ? el.duration
          : this.currentTrack?.durationSec ?? 98;
      if (this.fallbackClock > 0.25 && el.readyState >= 1) {
        try {
          el.currentTime = this.fallbackClock % dur;
        } catch {
          // Ignore seek errors before metadata is ready
        }
      }
      el.play()
        .then(() => {
          this.autoplayBlocked = false;
          this.detachGestureUnlock();
        })
        .catch(() => {
          // Still blocked; keep gesture listener attached for next interaction
        });
    } else {
      this.autoplayBlocked = false;
      this.detachGestureUnlock();
    }
  }

  startTrack(track: TrackLevelDef): void {
    this.stopTrack();
    this.currentTrack = track;
    this.fallbackClock = 0;
    this.isPaused = false;
    this.autoplayBlocked = false;
    this.audioLoadFailed = false;

    const el = new Audio(track.audioUrl);
    el.loop = true;
    el.preload = 'auto';
    el.volume = Math.max(0, Math.min(1, this.masterVol * this.musicVol));
    el.onerror = () => {
      // Fail safe to deterministic fallback clock without unhandled media errors
      if (this.audioEl === el) {
        this.audioLoadFailed = true;
        this.autoplayBlocked = false;
        this.detachGestureUnlock();
      }
    };
    this.audioEl = el;
    el.play()
      .then(() => {
        if (this.audioEl === el) {
          this.autoplayBlocked = false;
          this.detachGestureUnlock();
        }
      })
      .catch(() => {
        // Browser autoplay restriction; fallback clock continues cleanly and retries on next user gesture
        if (this.audioEl === el && !this.audioLoadFailed) {
          this.autoplayBlocked = true;
          this.attachGestureUnlock();
        }
      });
  }

  pauseTrack(): void {
    this.isPaused = true;
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
  }

  resumeTrack(): void {
    this.isPaused = false;
    if (this.audioEl && !this.audioLoadFailed && this.audioEl.paused) {
      this.audioEl
        .play()
        .then(() => {
          this.autoplayBlocked = false;
          this.detachGestureUnlock();
        })
        .catch(() => {
          this.autoplayBlocked = true;
          this.attachGestureUnlock();
        });
    }
  }

  restartForEncore(): void {
    this.isPaused = false;
    this.fallbackClock = 0;
    if (this.audioEl && !this.audioLoadFailed) {
      try {
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore seek error if metadata not ready
      }
      this.audioEl
        .play()
        .then(() => {
          this.autoplayBlocked = false;
          this.detachGestureUnlock();
        })
        .catch(() => {
          this.autoplayBlocked = true;
          this.attachGestureUnlock();
        });
    }
  }

  stopTrack(): void {
    this.detachGestureUnlock();
    this.autoplayBlocked = false;
    this.audioLoadFailed = false;
    if (this.audioEl) {
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    this.currentTrack = null;
    this.fallbackClock = 0;
  }

  dispose(): void {
    this.stopTrack();
    if (this.masterBus) {
      try {
        this.masterBus.disconnect();
      } catch {
        // ignore
      }
      this.masterBus = null;
    }
    this.noiseBuffer = null;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  advanceFallback(dt: number): void {
    if (!this.isPaused) {
      this.fallbackClock += dt;
    }
  }

  getTrackTime(): { time: number; duration: number } {
    const duration =
      this.audioEl && !this.audioLoadFailed && Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 10
        ? this.audioEl.duration
        : this.currentTrack?.durationSec ?? 98;

    if (
      this.audioEl &&
      !this.audioLoadFailed &&
      !this.audioEl.paused &&
      (this.audioEl.readyState >= 2 || this.audioEl.currentTime > 0.05)
    ) {
      this.fallbackClock = this.audioEl.currentTime;
      return { time: this.audioEl.currentTime, duration };
    }
    return { time: this.fallbackClock % duration, duration };
  }

  playSfx(kind: SfxKind): void {
    if (this.masterVol * this.sfxVol <= 0.01) return;

    const nowMs = performance.now();
    const throttleMs =
      kind === 'hit' || kind === 'bolt'
        ? 95
        : kind === 'xp'
          ? 75
          : kind === 'crit'
            ? 120
            : kind === 'lightning'
              ? 130
              : kind === 'telegraph'
                ? 260
                : kind === 'incursion'
                  ? 420
                  : 60;
    if (nowMs - (this.lastSfxTime[kind] ?? 0) < throttleMs) return;
    this.lastSfxTime[kind] = nowMs;

    const engine = this.ensureContext();
    if (!engine) return;
    const { ctx, bus } = engine;
    const now = ctx.currentTime;
    // Slight organic pitch variance so rapid hits never sound robotic
    const jitter = 0.94 + Math.random() * 0.12;

    switch (kind) {
      case 'xp': {
        // Gentle muted crystal bell chime (warm sine harmonic, zero shrill buzz)
        if (nowMs - this.lastXpMs > 950) {
          this.xpChainIndex = 0;
        } else {
          this.xpChainIndex = Math.min(XP_BELL_HZ.length - 1, this.xpChainIndex + 1);
        }
        this.lastXpMs = nowMs;
        const hz = XP_BELL_HZ[this.xpChainIndex];
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: hz,
          fEnd: hz * 1.01,
          dur: 0.11,
          vol: 0.055,
          attack: 0.005,
        });
        this.playTone(ctx, bus, now, {
          type: 'triangle',
          fStart: hz * 2,
          fEnd: hz * 2,
          dur: 0.06,
          vol: 0.018,
          lpfHz: 1800,
        });
        break;
      }

      case 'click': {
        // Subtle matte stone tap
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 190 * jitter,
          fEnd: 92,
          dur: 0.042,
          vol: 0.065,
        });
        break;
      }

      case 'bolt': {
        // Soft ethereal arcane air-whoosh + warm sine pulse (replaces harsh beep!)
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.075,
          filterType: 'bandpass',
          freqStart: 1450 * jitter,
          freqEnd: 480,
          q: 2.2,
          vol: 0.06,
        });
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 360 * jitter,
          fEnd: 165,
          dur: 0.068,
          vol: 0.055,
        });
        break;
      }

      case 'hit': {
        // Weighty muted melee thud + short blade-air swish
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 135 * jitter,
          fEnd: 52,
          dur: 0.08,
          vol: 0.11,
          attack: 0.004,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.065,
          filterType: 'bandpass',
          freqStart: 950 * jitter,
          freqEnd: 280,
          q: 1.4,
          vol: 0.075,
        });
        break;
      }

      case 'crit': {
        // Deep bass impact + crisp dark-steel shimmer
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 165 * jitter,
          fEnd: 46,
          dur: 0.14,
          vol: 0.15,
        });
        this.playTone(ctx, bus, now, {
          type: 'triangle',
          fStart: 587 * jitter,
          fEnd: 440,
          dur: 0.11,
          vol: 0.065,
          lpfHz: 2100,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.09,
          filterType: 'highpass',
          freqStart: 1800,
          freqEnd: 900,
          vol: 0.05,
        });
        break;
      }

      case 'lightning': {
        // Filtered electric crackle burst (soft noise + subtle low-pass snap, zero ear-piercing sawtooth)
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.13,
          filterType: 'bandpass',
          freqStart: 2400 * jitter,
          freqEnd: 620,
          q: 2.8,
          vol: 0.11,
        });
        this.playTone(ctx, bus, now, {
          type: 'triangle',
          fStart: 320 * jitter,
          fEnd: 110,
          dur: 0.12,
          vol: 0.07,
          lpfHz: 1100,
        });
        break;
      }

      case 'blast': {
        // Deep cinematic sub-bass boom + muffled cinder rumble
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 118 * jitter,
          fEnd: 34,
          dur: 0.28,
          vol: 0.2,
          attack: 0.008,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.26,
          filterType: 'lowpass',
          freqStart: 780,
          freqEnd: 140,
          q: 0.9,
          vol: 0.14,
          attack: 0.01,
        });
        break;
      }

      case 'incursion': {
        // Atmospheric abyssal edge rift swell when an enemy pack tears out of the perimeter
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 72,
          fEnd: 44,
          dur: 0.42,
          vol: 0.18,
          attack: 0.06,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.36,
          filterType: 'bandpass',
          freqStart: 320,
          freqEnd: 920,
          q: 1.8,
          vol: 0.1,
          attack: 0.08,
        });
        break;
      }

      case 'telegraph': {
        // Low ominous warning pulse (never shrill)
        this.playTone(ctx, bus, now, {
          type: 'triangle',
          fStart: 220,
          fEnd: 294,
          dur: 0.13,
          vol: 0.065,
          lpfHz: 950,
        });
        break;
      }

      case 'boost': {
        // Warm rising arcane surge chord + soft sub punch
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 146.8,
          fEnd: 293.6,
          dur: 0.3,
          vol: 0.14,
          attack: 0.02,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.28,
          filterType: 'bandpass',
          freqStart: 420,
          freqEnd: 1650,
          q: 1.6,
          vol: 0.09,
          attack: 0.03,
        });
        break;
      }

      case 'shrine': {
        // Resonant obsidian monolith bell chord
        const chord = [293.66, 440.0, 587.33];
        chord.forEach((hz, idx) => {
          this.playTone(ctx, bus, now, {
            type: 'sine',
            fStart: hz,
            fEnd: hz,
            dur: 0.42,
            vol: 0.08 - idx * 0.015,
            attack: 0.02,
            delay: idx * 0.045,
          });
        });
        break;
      }

      case 'chest':
      case 'merge': {
        // Warm harmonic reliquary arpeggio
        const notes = [349.23, 440.0, 587.33, 698.46];
        notes.forEach((hz, idx) => {
          this.playTone(ctx, bus, now, {
            type: 'sine',
            fStart: hz,
            fEnd: hz * 1.005,
            dur: 0.22,
            vol: 0.085,
            attack: 0.01,
            delay: idx * 0.065,
          });
        });
        break;
      }

      case 'levelup':
      case 'extract': {
        // Noble dark-fantasy harmonic swell
        const notes = [293.66, 392.0, 440.0, 587.33];
        notes.forEach((hz, idx) => {
          this.playTone(ctx, bus, now, {
            type: 'triangle',
            fStart: hz,
            fEnd: hz,
            dur: 0.32,
            vol: 0.09,
            attack: 0.015,
            delay: idx * 0.07,
            lpfHz: 1900,
          });
        });
        break;
      }

      case 'boss': {
        // Deep ominous brass-like sub drop
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 92,
          fEnd: 36,
          dur: 0.55,
          vol: 0.24,
          attack: 0.02,
        });
        this.playTone(ctx, bus, now, {
          type: 'triangle',
          fStart: 138,
          fEnd: 54,
          dur: 0.48,
          vol: 0.1,
          lpfHz: 420,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.42,
          filterType: 'lowpass',
          freqStart: 480,
          freqEnd: 95,
          vol: 0.12,
          attack: 0.02,
        });
        break;
      }

      case 'hurt': {
        // Low muted chest thump when player takes damage
        this.playTone(ctx, bus, now, {
          type: 'sine',
          fStart: 112,
          fEnd: 44,
          dur: 0.16,
          vol: 0.17,
          attack: 0.005,
        });
        this.playFilteredNoise(ctx, bus, now, {
          dur: 0.11,
          filterType: 'lowpass',
          freqStart: 420,
          freqEnd: 120,
          vol: 0.09,
        });
        break;
      }
    }
  }
}
