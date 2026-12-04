import { getResolvedThumbstickMetrics, ThumbstickSize } from '../data/types';

export type ThumbstickAnchorMode = 'fixed' | 'dynamic';

export interface TouchStickMetrics {
  outerSize: number;
  knobSize: number;
  maxRadius: number;
}

function wrapPi(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * ZERO-RENDER ANDROID THUMBSTICK CONTROLLER
 * - Drives outer halo & inner orb strictly via GPU compositor `transform: translate3d(...)`
 *   so 60-120Hz Android touch events trigger ZERO React re-renders.
 * - Stationary Tap-Anchor (`'fixed'`, default) locks the stick origin at the tap point without
 *   drifting; optional `'dynamic'` follow mode glides behind your thumb past `maxRadius`.
 * - Steady-Pace Full-Speed Plateau: 10% deadzone, smooth ramp 10% -> 35%, locked 1.0 full run
 *   speed from 35% outward.
 * - Polar smoothing (`smoothMag` + `smoothAngle`) prevents speed dips on 90°/180° reversals.
 */
export class TouchStickController {
  private pointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  private knobX = 0;
  private knobY = 0;
  private targetMag = 0;
  private targetAngle = 0;
  private smoothMag = 0;
  private smoothAngle = 0;
  private smoothVecX = 0;
  private smoothVecY = 0;
  private downX = 0;
  private downY = 0;
  private downTs = 0;
  private active = false;

  private anchorMode: ThumbstickAnchorMode = 'fixed';
  private metrics: TouchStickMetrics = getResolvedThumbstickMetrics('large', 1.0);
  private baseEl: HTMLDivElement | null = null;
  private knobEl: HTMLDivElement | null = null;

  public bindElements(baseEl: HTMLDivElement | null, knobEl: HTMLDivElement | null): void {
    this.baseEl = baseEl;
    this.knobEl = knobEl;
    this.syncSizeDom();
    this.syncDom();
  }

  public setAnchorMode(mode: ThumbstickAnchorMode): void {
    this.anchorMode = mode;
  }

  public getAnchorMode(): ThumbstickAnchorMode {
    return this.anchorMode;
  }

  public setConfig(size?: ThumbstickSize, scale?: number, mode?: ThumbstickAnchorMode): void {
    this.metrics = getResolvedThumbstickMetrics(size ?? 'large', scale ?? 1.0);
    if (mode !== undefined) {
      this.anchorMode = mode;
    }
    this.syncSizeDom();
    this.syncDom();
  }

  public getMetrics(): TouchStickMetrics {
    return this.metrics;
  }

  public isActive(): boolean {
    return this.active;
  }

  public isFullSpeed(): boolean {
    return this.active && this.targetMag >= 0.99;
  }

  public handlePointerDown(
    e: React.PointerEvent<HTMLCanvasElement>,
    bounds: DOMRect,
  ): void {
    if (this.pointerId !== null) return;
    const lx = e.clientX - bounds.left;
    const ly = e.clientY - bounds.top;

    // Clamp tap anchor inside viewport padding so the visual ring stays cleanly on screen
    const halfOuter = this.metrics.outerSize * 0.5 + 4;
    const padX = Math.min(bounds.width * 0.48, Math.max(24, halfOuter));
    const padY = Math.min(bounds.height * 0.48, Math.max(24, halfOuter));
    const anchoredX = Math.max(padX, Math.min(bounds.width - padX, lx));
    const anchoredY = Math.max(padY, Math.min(bounds.height - padY, ly));

    this.pointerId = e.pointerId;
    this.originX = anchoredX;
    this.originY = anchoredY;
    this.downX = lx;
    this.downY = ly;
    this.downTs = performance.now();
    this.knobX = 0;
    this.knobY = 0;
    this.targetMag = 0;
    this.active = true;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Some strict mobile webviews disallow pointer capture; ignore safely
    }
    this.syncDom();
  }

  public handlePointerMove(
    e: React.PointerEvent<HTMLCanvasElement>,
    bounds: DOMRect,
  ): void {
    if (this.pointerId !== e.pointerId) return;
    const lx = e.clientX - bounds.left;
    const ly = e.clientY - bounds.top;
    const maxR = Math.max(28, this.metrics.maxRadius);

    let dx = lx - this.originX;
    let dy = ly - this.originY;
    let dist = Math.hypot(dx, dy);

    // Dynamic-follow anchor: only pull stick center when explicitly in 'dynamic' mode
    if (this.anchorMode === 'dynamic' && dist > maxR) {
      const overshoot = dist - maxR;
      const nx = dx / dist;
      const ny = dy / dist;
      const pad = Math.min(48, this.metrics.outerSize * 0.34);
      const nextOriginX = this.originX + nx * overshoot * 0.72;
      const nextOriginY = this.originY + ny * overshoot * 0.72;
      this.originX = Math.max(pad, Math.min(bounds.width - pad, nextOriginX));
      this.originY = Math.max(pad, Math.min(bounds.height - pad, nextOriginY));
      dx = lx - this.originX;
      dy = ly - this.originY;
      dist = Math.hypot(dx, dy);
    }

    const clamped = Math.min(maxR, dist);
    const invDist = dist > 0.0001 ? 1 / dist : 0;
    const ux = dx * invDist;
    const uy = dy * invDist;

    this.knobX = ux * clamped;
    this.knobY = uy * clamped;

    // Steady-Pace Full-Speed Plateau: 10% deadzone, smooth ramp 10%..35%, locked 1.0 from 35% outward
    const deadzone = maxR * 0.1;
    const plateauStart = maxR * 0.35;
    if (dist <= deadzone) {
      this.targetMag = 0;
    } else {
      let mag: number;
      if (dist >= plateauStart) {
        mag = 1.0;
      } else {
        const t = (dist - deadzone) / Math.max(1, plateauStart - deadzone);
        mag = t * t * (3 - 2 * t);
      }
      this.targetMag = mag;
      this.targetAngle = Math.atan2(uy, ux);
    }

    this.syncDom();
  }

  public handlePointerUp(
    e: React.PointerEvent<HTMLCanvasElement>,
    bounds: DOMRect,
  ): { wasTap: boolean; tapX: number; tapY: number } {
    if (this.pointerId !== e.pointerId) {
      return { wasTap: false, tapX: 0, tapY: 0 };
    }
    const lx = e.clientX - bounds.left;
    const ly = e.clientY - bounds.top;
    const moved = Math.hypot(lx - this.downX, ly - this.downY);
    const wasTap = moved < 16 && performance.now() - this.downTs < 340;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore safely
    }

    this.reset(true);
    return { wasTap, tapX: lx, tapY: ly };
  }

  public handlePointerCancel(e?: React.PointerEvent<HTMLCanvasElement>): void {
    if (e && this.pointerId !== null && this.pointerId !== e.pointerId) {
      return;
    }
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore safely
      }
    }
    this.reset(true);
  }

  public reset(immediate = true): void {
    this.pointerId = null;
    this.active = false;
    this.knobX = 0;
    this.knobY = 0;
    this.targetMag = 0;
    if (immediate) {
      this.smoothMag = 0;
      this.smoothVecX = 0;
      this.smoothVecY = 0;
    }
    this.syncDom();
  }

  /**
   * Call once per animation frame (`dt` in seconds) for steady-pace movement input.
   * Smooths speed magnitude and direction angle separately so 90°/180° turns pivot
   * cleanly at full pace without braking through (0, 0).
   */
  public sampleSmoothed(dt: number): { x: number; y: number } {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const magRate = this.active ? 28 : 26;
    const magAlpha = 1 - Math.exp(-magRate * safeDt);
    const goalMag = this.active ? this.targetMag : 0;

    if (this.active && this.targetMag > 0.05) {
      if (this.smoothMag < 0.15) {
        this.smoothAngle = this.targetAngle;
      } else {
        const angleAlpha = 1 - Math.exp(-34 * safeDt);
        const delta = wrapPi(this.targetAngle - this.smoothAngle);
        this.smoothAngle = wrapPi(this.smoothAngle + delta * angleAlpha);
      }
    }

    this.smoothMag += (goalMag - this.smoothMag) * magAlpha;

    if (!this.active && this.smoothMag < 0.015) {
      this.smoothMag = 0;
      this.smoothVecX = 0;
      this.smoothVecY = 0;
      return { x: 0, y: 0 };
    }

    this.smoothVecX = Math.cos(this.smoothAngle) * this.smoothMag;
    this.smoothVecY = Math.sin(this.smoothAngle) * this.smoothMag;
    return { x: this.smoothVecX, y: this.smoothVecY };
  }

  private syncSizeDom(): void {
    const base = this.baseEl;
    const knob = this.knobEl;
    if (!base || !knob) return;

    const { outerSize, knobSize } = this.metrics;
    base.style.width = `${outerSize}px`;
    base.style.height = `${outerSize}px`;
    knob.style.width = `${knobSize}px`;
    knob.style.height = `${knobSize}px`;
  }

  private syncDom(): void {
    const base = this.baseEl;
    const knob = this.knobEl;
    if (!base || !knob) return;

    if (!this.active) {
      base.style.opacity = '0';
      base.dataset.fullSpeed = '0';
      return;
    }

    const { outerSize, knobSize } = this.metrics;
    const bx = this.originX - outerSize * 0.5;
    const by = this.originY - outerSize * 0.5;
    const kx = outerSize * 0.5 + this.knobX - knobSize * 0.5;
    const ky = outerSize * 0.5 + this.knobY - knobSize * 0.5;

    base.style.opacity = '1';
    base.dataset.fullSpeed = this.isFullSpeed() ? '1' : '0';
    base.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
    knob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
  }
}
