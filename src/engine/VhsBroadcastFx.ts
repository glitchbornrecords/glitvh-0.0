import { getVhsProfileForTrack, VhsBroadcastProfile } from '../data/episodes';
import { VhsFxMode } from '../data/types';

export type VhsBurstKind = 'boss' | 'boost' | 'shrine' | 'crit' | 'damage' | 'tape';

/**
 * Zero-GC Canvas2D Cursed VHS Broadcast FX Engine.
 *
 * Preserves crisp Grim Ink-Comic linework and zero idle eye strain while layering:
 *   1. Offscreen-cached horizontal scanline pattern (2-4% whisper-subtle opacity in 'full', 1.5% in 'reduced', 0 in 'off').
 *   2. Offscreen-cached per-tape atmospheric edge vignette/tint driven by VhsBroadcastProfile.
 *   3. Timed reactive Glitch Bursts (120-260ms): crisp RGB chromatic-split edge bands, 2-4 thin horizontal
 *      tracking-tear bars, and brief static snow flecks ONLY during active burst windows.
 */
export class VhsBroadcastFx {
  private mode: VhsFxMode = 'full';
  private trackId = 'track_01_feed_king';
  private profile: VhsBroadcastProfile = getVhsProfileForTrack('track_01_feed_king');

  // Active burst state (scalar fields only — zero per-frame allocations)
  private burstTimer = 0;
  private burstDuration = 0.2;
  private burstPeakIntensity = 0;
  private burstKind: VhsBurstKind = 'tape';
  private burstSeed = 1;

  // Offscreen-cached assets (allocated lazily once, reused every frame)
  private scanlineCanvas: HTMLCanvasElement | null = null;
  private scanlinePattern: CanvasPattern | null = null;
  private scanlinePatternCtx: CanvasRenderingContext2D | null = null;
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private vignetteTrackId: string | null = null;

  public setMode(mode: VhsFxMode): void {
    this.mode = mode;
    if (mode === 'off') {
      this.burstTimer = 0;
      this.burstPeakIntensity = 0;
    }
  }

  public getMode(): VhsFxMode {
    return this.mode;
  }

  public setTrack(trackId: string): void {
    if (this.trackId === trackId && this.vignetteTrackId === trackId) return;
    this.trackId = trackId;
    this.profile = getVhsProfileForTrack(trackId);
    this.vignetteTrackId = null;
  }

  public reset(): void {
    this.burstTimer = 0;
    this.burstDuration = 0.2;
    this.burstPeakIntensity = 0;
    this.burstKind = 'tape';
  }

  public triggerBurst(
    intensity: number,
    durationSec: number,
    kind: VhsBurstKind = 'tape',
  ): void {
    if (this.mode === 'off') return;

    const clampedIntensity = Math.max(0.1, Math.min(1, intensity));
    const baseDur = Math.max(0.12, Math.min(0.28, durationSec));
    const effectiveDur = this.mode === 'reduced' ? baseDur * 0.5 : baseDur;
    const effectiveIntensity =
      this.mode === 'reduced' ? clampedIntensity * 0.5 : clampedIntensity;

    // Preserve stronger active bursts while refreshing duration cleanly
    const currentStrength = this.getBurstIntensity();
    if (effectiveIntensity >= currentStrength * 0.85 || this.burstTimer <= 0.04) {
      this.burstPeakIntensity = Math.max(effectiveIntensity, currentStrength);
      this.burstDuration = effectiveDur;
      this.burstTimer = effectiveDur;
      this.burstKind = kind;
      this.burstSeed = (this.burstSeed * 1664525 + 1013904223) >>> 0;
    }
  }

  public update(dt: number): void {
    if (this.burstTimer > 0) {
      this.burstTimer = Math.max(0, this.burstTimer - dt);
      if (this.burstTimer <= 0) {
        this.burstPeakIntensity = 0;
      }
    }
  }

  public getBurstIntensity(): number {
    if (this.mode === 'off' || this.burstTimer <= 0 || this.burstDuration <= 0) {
      return 0;
    }
    const frac = Math.max(0, Math.min(1, this.burstTimer / this.burstDuration));
    // Fast-attack, crisp ease-out decay
    return this.burstPeakIntensity * frac * frac;
  }

  private ensureScanlinePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.scanlinePattern && this.scanlinePatternCtx === ctx) {
      return this.scanlinePattern;
    }
    if (typeof document === 'undefined') return null;

    if (!this.scanlineCanvas) {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      const g = c.getContext('2d');
      if (g) {
        g.clearRect(0, 0, 4, 4);
        // 1px dark scanline every 4px + ultra-faint phosphor line for clean CRT texture
        g.fillStyle = '#04030A';
        g.fillRect(0, 0, 4, 1);
        g.fillStyle = 'rgba(255, 255, 255, 0.14)';
        g.fillRect(0, 2, 4, 1);
      }
      this.scanlineCanvas = c;
    }

    this.scanlinePattern = ctx.createPattern(this.scanlineCanvas, 'repeat');
    this.scanlinePatternCtx = ctx;
    return this.scanlinePattern;
  }

  private ensureVignetteCanvas(): HTMLCanvasElement | null {
    if (this.vignetteCanvas && this.vignetteTrackId === this.trackId) {
      return this.vignetteCanvas;
    }
    if (typeof document === 'undefined') return null;

    if (!this.vignetteCanvas) {
      this.vignetteCanvas = document.createElement('canvas');
      this.vignetteCanvas.width = 256;
      this.vignetteCanvas.height = 256;
    }

    const g = this.vignetteCanvas.getContext('2d');
    if (g) {
      g.clearRect(0, 0, 256, 256);
      const grad = g.createRadialGradient(128, 128, 62, 128, 128, 136);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.68, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, this.profile.tintOverlay);
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
    }

    this.vignetteTrackId = this.trackId;
    return this.vignetteCanvas;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    simTime: number,
  ): void {
    if (this.mode === 'off' || width <= 0 || height <= 0) return;

    const isReduced = this.mode === 'reduced';
    const burst = this.getBurstIntensity();

    ctx.save();

    // 1. Offscreen-cached per-tape atmospheric edge vignette (zero per-frame gradient allocations)
    const vig = this.ensureVignetteCanvas();
    if (vig) {
      ctx.globalAlpha = isReduced ? 0.32 : 0.58;
      ctx.drawImage(vig, 0, 0, width, height);
    }

    // 2. Whisper-subtle cached horizontal scanlines (2-4% in 'full', 1.5% in 'reduced')
    const pat = this.ensureScanlinePattern(ctx);
    if (pat) {
      const baseScanAlpha = isReduced
        ? 0.015
        : Math.max(0.02, Math.min(0.04, this.profile.scanlineAlpha * 0.18));
      ctx.globalAlpha = baseScanAlpha + burst * (isReduced ? 0.015 : 0.035);
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, width, height);
    }

    // 3. Timed reactive Glitch Bursts ONLY during active burst windows (120-260ms)
    if (burst > 0.01) {
      const primary =
        this.burstKind === 'damage' ? '#FF2A55' : this.profile.rgbSplitPrimary;
      const secondary =
        this.burstKind === 'boost' ? '#FDE047' : this.profile.rgbSplitSecondary;
      const tearColor =
        this.burstKind === 'damage' ? '#FB7185' : this.profile.trackingBurstColor;

      // 3a. Crisp horizontal RGB chromatic-split edge bands (left/right vertical frames + top/bottom micro-bleed)
      const edgeBandW = Math.max(3, Math.round((isReduced ? 5 : 9) * burst));
      const edgeAlpha = (isReduced ? 0.14 : 0.24) * burst;

      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = edgeAlpha;
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, edgeBandW, height);
      ctx.fillRect(width - Math.max(2, edgeBandW * 0.45), 0, Math.max(2, edgeBandW * 0.45), height);

      ctx.fillStyle = secondary;
      ctx.fillRect(width - edgeBandW, 0, edgeBandW, height);
      ctx.fillRect(0, 0, Math.max(2, edgeBandW * 0.45), height);

      // 3b. 2-4 thin horizontal tracking-tear bars (deterministic, zero allocation)
      const barCount = isReduced ? 2 : burst > 0.55 ? 4 : 3;
      const frameStep = Math.floor(simTime * 36);
      for (let i = 0; i < barCount; i += 1) {
        const h1 = ((this.burstSeed ^ ((frameStep + i * 31) * 2654435761)) >>> 0) / 4294967295;
        const h2 = ((this.burstSeed ^ ((frameStep + i * 73 + 17) * 2246822519)) >>> 0) / 4294967295;
        const barY = Math.floor(height * (0.08 + h1 * 0.84));
        const barH = i === 0 ? 3 : 2;
        const shiftPx = (h2 - 0.5) * 14 * burst;

        ctx.globalAlpha = (isReduced ? 0.16 : 0.28) * burst;
        ctx.fillStyle = i % 2 === 0 ? tearColor : primary;
        ctx.fillRect(Math.max(0, shiftPx), barY, width - Math.abs(shiftPx), barH);

        // Paired thin cyan/secondary chromatic echo offset by 2px
        ctx.globalAlpha = (isReduced ? 0.1 : 0.2) * burst;
        ctx.fillStyle = secondary;
        ctx.fillRect(Math.max(0, -shiftPx), barY + 2, width - Math.abs(shiftPx), 1);
      }

      // 3c. Brief VHS static snow flecks ONLY in 'full' mode during bursts
      if (!isReduced) {
        const fleckCount = Math.min(28, Math.max(10, Math.round(24 * burst)));
        ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < fleckCount; i += 1) {
          const hx = ((this.burstSeed + (frameStep * 97 + i * 193) * 1664525) >>> 0) / 4294967295;
          const hy = ((this.burstSeed + (frameStep * 53 + i * 389) * 2246822519) >>> 0) / 4294967295;
          const fx = Math.floor(hx * width);
          const fy = Math.floor(hy * height);
          const fw = (i & 3) === 0 ? 4 : 2;
          ctx.globalAlpha = (0.14 + (i % 3) * 0.06) * burst;
          ctx.fillStyle = i % 4 === 0 ? secondary : '#F1F5F9';
          ctx.fillRect(fx, fy, fw, 1);
        }
      }
    }

    ctx.restore();
  }
}
