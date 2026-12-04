import * as THREE from 'three';
import heroLilbotUrl from '../assets/art/hero_lilbot_v1.jpg';
import foesT1Url from '../assets/art/t1_feed_king_foes_v1.jpg';
import bossesT1Url from '../assets/art/t1_feed_king_bosses_v1.jpg';
import vfxUrl from '../assets/art/combat_vfx_v1.jpg';

export type SpriteKey =
  | 'hero'
  | 'lilbot'
  | 'doomscroll_drone'
  | 'botfarm_caster'
  | 'moderation_brute'
  | 'glitch_imp'
  | 'proxy_hound'
  | 'feed_king'
  | 'overclocked_sovereign'
  | 'vfx_bolt'
  | 'vfx_slash'
  | 'vfx_spark'
  | 'vfx_starburst';

interface AtlasCellSpec {
  url: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
  keyMode: 'white' | 'black';
}

const ATLAS_SPECS: Record<SpriteKey, AtlasCellSpec> = {
  hero: { url: heroLilbotUrl, cols: 2, rows: 1, col: 0, row: 0, keyMode: 'white' },
  lilbot: { url: heroLilbotUrl, cols: 2, rows: 1, col: 1, row: 0, keyMode: 'white' },
  doomscroll_drone: { url: foesT1Url, cols: 2, rows: 2, col: 0, row: 0, keyMode: 'white' },
  botfarm_caster: { url: foesT1Url, cols: 2, rows: 2, col: 1, row: 0, keyMode: 'white' },
  moderation_brute: { url: foesT1Url, cols: 2, rows: 2, col: 0, row: 1, keyMode: 'white' },
  glitch_imp: { url: foesT1Url, cols: 2, rows: 2, col: 1, row: 1, keyMode: 'white' },
  proxy_hound: { url: bossesT1Url, cols: 3, rows: 1, col: 0, row: 0, keyMode: 'white' },
  feed_king: { url: bossesT1Url, cols: 3, rows: 1, col: 1, row: 0, keyMode: 'white' },
  overclocked_sovereign: { url: bossesT1Url, cols: 3, rows: 1, col: 2, row: 0, keyMode: 'white' },
  vfx_bolt: { url: vfxUrl, cols: 2, rows: 2, col: 0, row: 0, keyMode: 'black' },
  vfx_slash: { url: vfxUrl, cols: 2, rows: 2, col: 1, row: 0, keyMode: 'black' },
  vfx_spark: { url: vfxUrl, cols: 2, rows: 2, col: 0, row: 1, keyMode: 'black' },
  vfx_starburst: { url: vfxUrl, cols: 2, rows: 2, col: 1, row: 1, keyMode: 'black' },
};

function keyWhiteEdgeFlood(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const visited = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBg = (i: number) => {
    const p = i * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    return r >= 232 && g >= 232 && b >= 232 && Math.max(r, g, b) - Math.min(r, g, b) <= 22;
  };

  const push = (idx: number) => {
    if (visited[idx]) return;
    if (!isBg(idx)) return;
    visited[idx] = 1;
    q[tail++] = idx;
  };

  for (let x = 0; x < w; x += 1) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    push(y * w);
    push(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = q[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx / w) | 0;
    if (x > 0) push(idx - 1);
    if (x < w - 1) push(idx + 1);
    if (y > 0) push(idx - w);
    if (y < h - 1) push(idx + w);
  }

  // Soft 1px fringe cleanup on pixels touching transparent void
  for (let i = 0; i < w * h; i += 1) {
    if (visited[i]) continue;
    const p = i * 4;
    const minC = Math.min(d[p], d[p + 1], d[p + 2]);
    if (minC > 215 && Math.max(d[p], d[p + 1], d[p + 2]) - minC < 20) {
      d[p + 3] = Math.round(d[p + 3] * 0.45);
    }
  }

  ctx.putImageData(img, 0, 0);
}

function keyBlackAlpha(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const lum = Math.max(d[p], d[p + 1], d[p + 2]);
    if (lum <= 14) {
      d[p + 3] = 0;
    } else if (lum < 56) {
      d[p + 3] = Math.round(((lum - 14) / 42) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function createProceduralFallback(key: SpriteKey): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.fillStyle = key.startsWith('vfx') ? '#b347ff' : '#22e5ff';
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  return c;
}

export class SpriteAtlas {
  private textures = new Map<SpriteKey, THREE.CanvasTexture>();
  private dataUrls = new Map<SpriteKey, string>();
  private loadedImages = new Map<string, HTMLImageElement>();
  private loadingStarted = false;

  public preloadAll(onReady?: () => void): void {
    if (this.loadingStarted) {
      onReady?.();
      return;
    }
    this.loadingStarted = true;

    const urls = Array.from(new Set(Object.values(ATLAS_SPECS).map((s) => s.url)));
    let remaining = urls.length;

    const finishOne = () => {
      remaining -= 1;
      if (remaining <= 0) {
        this.sliceAll();
        onReady?.();
      }
    };

    for (const url of urls) {
      const img = new Image();
      img.onload = () => {
        this.loadedImages.set(url, img);
        finishOne();
      };
      img.onerror = finishOne;
      img.src = url;
    }
  }

  private sliceAll(): void {
    (Object.keys(ATLAS_SPECS) as SpriteKey[]).forEach((key) => {
      const spec = ATLAS_SPECS[key];
      const img = this.loadedImages.get(spec.url);
      let canvas: HTMLCanvasElement;
      if (img && img.naturalWidth > 0) {
        const cw = Math.floor(img.naturalWidth / spec.cols);
        const ch = Math.floor(img.naturalHeight / spec.rows);
        const padX = Math.floor(cw * 0.03);
        const padY = Math.floor(ch * 0.03);
        canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = Math.max(192, Math.round(256 * (ch / cw)));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(
            img,
            spec.col * cw + padX,
            spec.row * ch + padY,
            cw - padX * 2,
            ch - padY * 2,
            0,
            0,
            canvas.width,
            canvas.height,
          );
          if (spec.keyMode === 'white') {
            keyWhiteEdgeFlood(canvas);
          } else {
            keyBlackAlpha(canvas);
          }
        }
      } else {
        canvas = createProceduralFallback(key);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      this.textures.set(key, tex);

      if (key === 'lilbot' || key === 'hero') {
        this.dataUrls.set(key, canvas.toDataURL('image/png'));
      }
    });
  }

  public getTexture(key: SpriteKey): THREE.CanvasTexture | null {
    return this.textures.get(key) ?? null;
  }

  public getDataUrl(key: SpriteKey): string | null {
    return this.dataUrls.get(key) ?? null;
  }

  public dispose(): void {
    for (const tex of this.textures.values()) tex.dispose();
    this.textures.clear();
  }
}
