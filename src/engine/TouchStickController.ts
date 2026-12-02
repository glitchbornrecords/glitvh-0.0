import { getResolvedThumbstickMetrics, ThumbstickSize } from '../data/types';

export interface TouchStickMetrics {
  outerSize: number;
  knobSize: number;
  maxRadius: number;
}

/**
 * ZERO-RENDER DYNAMIC-FOLLOW ANDROID THUMBSTICK CONTROLLER
 * - Drives outer halo & inner orb strictly via GPU compositor `transform: translate3d(...)`
 *   so 60-120Hz Android touch events trigger ZERO React re-renders.
 * - Soft 8% inner deadzone + smooth response curve (`norm^1.35`) eliminates twitchiness.
 * - Dynamic-follow anchor glides behind your thumb once pulled past `maxRadius` so
 *   sudden 180-degree dodges reverse immediately without dragging across the screen.
 */
export class TouchStickController {
  private pointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  private knobX = 0;
  private knobY = 0;
  private targetVecX = 0;
  private targetVecY = 0;
  private smoothVecX = 0;
  private smoothVecY = 0;
  private downX = 0;
  private downY = 0;
  private downTs = 0;
  private active = false;

  private metrics: TouchStickMetrics = getResolvedThumbstickMetrics('large', 1.0);
  private baseEl: HTMLDivElement | null = null;
  private knobEl: HTMLDivElement | null = null;

  public bindElements(baseEl: HTMLDivElement | null, knobEl: HTMLDivElement | null): void {
    this.baseEl = baseEl;
    this.knobEl = knobEl;
    this.syncSizeDom();
    this.syncDom();
  }

  public setConfig(size?: ThumbstickSize, scale?: number): void {
    this.metrics = getResolvedThumbstickMetrics(size ?? 'large', scale ?? 1.0);
    this.syncSizeDom();
    this.syncDom();
  }

  public getMetrics(): TouchStickMetrics {
    return this.metrics;
  }

  public isActive(): boolean {
    return this.active;
  }

  public handlePointerDown(
    e: React.PointerEvent<HTMLCanvasElement>,
    bounds: DOMRect,
  ): void {
    if (this.pointerId !== null) return;
    const lx = e.clientX - bounds.left;
    const ly = e.clientY - bounds.top;

    this.pointerId = e.pointerId;
    this.originX = lx;
    this.originY = ly;
    this.downX = lx;
    this.downY = ly;
    this.downTs = performance.now();
    this.knobX = 0;
    this.knobY = 0;
    this.targetVecX = 0;
    this.targetVecY = 0;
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

    // Dynamic-follow anchor: gently pull stick center behind your thumb once past maxRadius
    if (dist > maxR) {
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

    const deadzone = maxR * 0.08;
    if (dist <= deadzone) {
      this.targetVecX = 0;
      this.targetVecY = 0;
    } else {
      const rawNorm = Math.min(1, (dist - deadzone) / Math.max(1, maxR - deadzone));
      // Smooth progressive curve: precise micro-dodges near center, full 100% speed at rim
      const curved = Math.pow(rawNorm, 1.32);
      this.targetVecX = ux * curved;
      this.targetVecY = uy * curved;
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
    this.targetVecX = 0;
    this.targetVecY = 0;
    if (immediate) {
      this.smoothVecX = 0;
      this.smoothVecY = 0;
    }
    this.syncDom();
  }

  /**
   * Call once per animation frame (`dt` in seconds) for velvety smoothed movement input.
   */
  public sampleSmoothed(dt: number): { x: number; y: number } {
    const rate = this.active ? 22 : 26;
    const alpha = 1 - Math.exp(-rate * Math.min(0.05, Math.max(0.001, dt)));
    this.smoothVecX += (this.targetVecX - this.smoothVecX) * alpha;
    this.smoothVecY += (this.targetVecY - this.smoothVecY) * alpha;
    if (!this.active && Math.hypot(this.smoothVecX, this.smoothVecY) < 0.015) {
      this.smoothVecX = 0;
      this.smoothVecY = 0;
    }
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
      return;
    }

    const { outerSize, knobSize } = this.metrics;
    const bx = this.originX - outerSize * 0.5;
    const by = this.originY - outerSize * 0.5;
    const kx = outerSize * 0.5 + this.knobX - knobSize * 0.5;
    const ky = outerSize * 0.5 + this.knobY - knobSize * 0.5;

    base.style.opacity = '1';
    base.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
    knob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
  }
}
