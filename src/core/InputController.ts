/**
 * Stationary Tap-Anchor Thumbstick + Keyboard Input Controller
 * - Touch anchors where your thumb lands; >= 35% drag hits full 1.0 speed plateau
 * - Zero speed dip on rapid direction reversals
 */
export class InputController {
  private keys = new Set<string>();
  private pointerId: number | null = null;
  private anchorX = 0;
  private anchorY = 0;
  private curX = 0;
  private curY = 0;
  private readonly maxRadius = 56;
  private readonly fullSpeedFrac = 0.35;
  private onBoostCallback: (() => void) | null = null;

  public attach(onBoost: () => void): () => void {
    this.onBoostCallback = onBoost;
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
      } else if (k === ' ' || k === 'shift') {
        e.preventDefault();
        this.onBoostCallback?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    if (this.pointerId !== null) return;
    this.pointerId = pointerId;
    this.anchorX = x;
    this.anchorY = y;
    this.curX = x;
    this.curY = y;
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.pointerId !== pointerId) return;
    this.curX = x;
    this.curY = y;
  }

  public onPointerUp(pointerId: number): void {
    if (this.pointerId !== pointerId) return;
    this.pointerId = null;
  }

  public getStickVisual(): { active: boolean; ax: number; ay: number; kx: number; ky: number } {
    if (this.pointerId === null) return { active: false, ax: 0, ay: 0, kx: 0, ky: 0 };
    const dx = this.curX - this.anchorX;
    const dy = this.curY - this.anchorY;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, this.maxRadius);
    const scale = d > 0.001 ? clamped / d : 0;
    return {
      active: true,
      ax: this.anchorX,
      ay: this.anchorY,
      kx: this.anchorX + dx * scale,
      ky: this.anchorY + dy * scale,
    };
  }

  public getMoveVector(): { x: number; z: number } {
    let x = 0;
    let z = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) z -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) z += 1;

    if (x !== 0 || z !== 0) {
      const len = Math.hypot(x, z);
      return { x: x / len, z: z / len };
    }

    if (this.pointerId !== null) {
      const dx = this.curX - this.anchorX;
      const dy = this.curY - this.anchorY;
      const d = Math.hypot(dx, dy);
      if (d > 5) {
        const frac = Math.min(1, d / (this.maxRadius * this.fullSpeedFrac));
        return { x: (dx / d) * frac, z: (dy / d) * frac };
      }
    }
    return { x: 0, z: 0 };
  }
}
