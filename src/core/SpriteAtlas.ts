import heroLilbotUrl from '../assets/art/hero_lilbot_canon_v2.jpg';
import foesT1Url from '../assets/art/t1_feed_king_foes_canon_v2.jpg';
import bossesT1Url from '../assets/art/t1_feed_king_bosses_canon_v2.jpg';
import vfxUrl from '../assets/art/vfx_icons_skills_v2.jpg';
import pickupsUrl from '../assets/art/ui_items_pickups_v2.jpg';
import propsPortalShrineUrl from '../assets/art/props_portal_shrine_v3.jpg';
import propsSpiresBraziersUrl from '../assets/art/props_spires_braziers_v3.jpg';
import propsArchWellUrl from '../assets/art/props_arch_well_v3.jpg';
import propsForgeAltarUrl from '../assets/art/props_forge_altar_v3.jpg';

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
  | 'vfx_spark'
  | 'vfx_ember'
  | 'vfx_blight'
  | 'vfx_rift'
  | 'vfx_slash'
  | 'vfx_orbit'
  | 'vfx_rivet'
  | 'vfx_lash'
  | 'vfx_starburst'
  | 'pickup_xp'
  | 'pickup_shard'
  | 'prop_extraction_arch'
  | 'prop_risk_shrine'
  | 'prop_ossuary_well'
  | 'prop_ruined_arch'
  | 'prop_gargoyle'
  | 'prop_ruin_column'
  | 'prop_brazier'
  | 'prop_forge_anvil';

interface AtlasCellSpec {
  url: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
  keyMode: 'white' | 'black' | 'obsidian';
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

  vfx_bolt: { url: vfxUrl, cols: 3, rows: 2, col: 0, row: 0, keyMode: 'black' },
  vfx_spark: { url: vfxUrl, cols: 3, rows: 2, col: 1, row: 0, keyMode: 'black' },
  vfx_ember: { url: vfxUrl, cols: 3, rows: 2, col: 2, row: 0, keyMode: 'black' },
  vfx_blight: { url: vfxUrl, cols: 3, rows: 2, col: 0, row: 1, keyMode: 'black' },
  vfx_rift: { url: vfxUrl, cols: 3, rows: 2, col: 1, row: 1, keyMode: 'black' },
  vfx_slash: { url: vfxUrl, cols: 3, rows: 2, col: 2, row: 1, keyMode: 'black' },
  vfx_orbit: { url: vfxUrl, cols: 3, rows: 2, col: 1, row: 1, keyMode: 'black' },
  vfx_rivet: { url: vfxUrl, cols: 3, rows: 2, col: 0, row: 0, keyMode: 'black' },
  vfx_lash: { url: vfxUrl, cols: 3, rows: 2, col: 2, row: 1, keyMode: 'black' },
  vfx_starburst: { url: vfxUrl, cols: 3, rows: 2, col: 2, row: 0, keyMode: 'black' },

  pickup_xp: { url: pickupsUrl, cols: 4, rows: 2, col: 0, row: 0, keyMode: 'obsidian' },
  pickup_shard: { url: pickupsUrl, cols: 4, rows: 2, col: 1, row: 0, keyMode: 'obsidian' },

  prop_extraction_arch: { url: propsPortalShrineUrl, cols: 3, rows: 2, col: 0, row: 0, keyMode: 'white' },
  prop_risk_shrine: { url: propsPortalShrineUrl, cols: 3, rows: 2, col: 2, row: 0, keyMode: 'white' },
  prop_ossuary_well: { url: propsArchWellUrl, cols: 2, rows: 2, col: 1, row: 0, keyMode: 'white' },
  prop_ruined_arch: { url: propsArchWellUrl, cols: 2, rows: 2, col: 0, row: 0, keyMode: 'white' },
  prop_gargoyle: { url: propsSpiresBraziersUrl, cols: 2, rows: 2, col: 1, row: 0, keyMode: 'white' },
  prop_ruin_column: { url: propsSpiresBraziersUrl, cols: 2, rows: 2, col: 0, row: 1, keyMode: 'white' },
  prop_brazier: { url: propsSpiresBraziersUrl, cols: 2, rows: 2, col: 1, row: 1, keyMode: 'white' },
  prop_forge_anvil: { url: propsForgeAltarUrl, cols: 2, rows: 2, col: 0, row: 1, keyMode: 'white' },
};

// Module-scoped shared caches so StrictMode mounts & restarts never re-download or re-slice portraits
const sharedImages = new Map<string, HTMLImageElement>();
const pendingImageUrls = new Set<string>();
const sharedDataUrls = new Map<SpriteKey, string>();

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
    return r >= 228 && g >= 228 && b >= 228 && Math.max(r, g, b) - Math.min(r, g, b) <= 24;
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

  ctx.putImageData(img, 0, 0);
}

function keyDarkAlpha(canvas: HTMLCanvasElement, cutoff: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const ramp = 44;
  for (let p = 0; p < d.length; p += 4) {
    const lum = Math.max(d[p], d[p + 1], d[p + 2]);
    if (lum <= cutoff) {
      d[p + 3] = 0;
    } else if (lum < cutoff + ramp) {
      d[p + 3] = Math.round(((lum - cutoff) / ramp) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function slicePortraitDataUrl(key: SpriteKey, img: HTMLImageElement): string | null {
  const spec = ATLAS_SPECS[key];
  if (!spec || !img.naturalWidth || !img.naturalHeight) return null;

  const cw = Math.floor(img.naturalWidth / spec.cols);
  const ch = Math.floor(img.naturalHeight / spec.rows);
  const padX = Math.floor(cw * 0.02);
  const padY = Math.floor(ch * 0.02);
  const targetW = 192;
  const targetH = Math.max(128, Math.round(targetW * (ch / Math.max(1, cw))));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(
    img,
    spec.col * cw + padX,
    spec.row * ch + padY,
    cw - padX * 2,
    ch - padY * 2,
    0,
    0,
    targetW,
    targetH,
  );
  if (spec.keyMode === 'white') {
    keyWhiteEdgeFlood(canvas);
  } else if (spec.keyMode === 'black') {
    keyDarkAlpha(canvas, 14);
  } else {
    keyDarkAlpha(canvas, 22);
  }

  const url = canvas.toDataURL('image/png');
  sharedDataUrls.set(key, url);
  return url;
}

/**
 * Lightweight, lazy UI portrait atlas.
 * Only preloads Lilbot's sheet eagerly; all bestiary/menu portraits slice on demand
 * at 192px so startup & gameplay never experience main-thread PNG-encoding stalls.
 */
export class SpriteAtlas {
  private disposed = false;

  public preloadAll(onReady?: () => void): void {
    const cachedLilbot = sharedDataUrls.get('lilbot');
    if (cachedLilbot) {
      onReady?.();
      return;
    }

    const ensureSheet = (url: string, cb?: () => void) => {
      if (sharedImages.has(url)) {
        cb?.();
        return;
      }
      if (pendingImageUrls.has(url)) {
        if (cb) {
          const check = () => {
            if (this.disposed) return;
            if (sharedImages.has(url)) cb();
            else if (pendingImageUrls.has(url)) window.setTimeout(check, 60);
          };
          window.setTimeout(check, 60);
        }
        return;
      }
      pendingImageUrls.add(url);
      const img = new Image();
      img.onload = () => {
        pendingImageUrls.delete(url);
        sharedImages.set(url, img);
        if (!this.disposed) cb?.();
      };
      img.onerror = () => {
        pendingImageUrls.delete(url);
      };
      img.src = url;
    };

    // Load only the compact hero/Lilbot sheet eagerly for HUD heckles & wakeup modal
    ensureSheet(heroLilbotUrl, () => {
      const img = sharedImages.get(heroLilbotUrl);
      if (img && !sharedDataUrls.has('lilbot')) {
        slicePortraitDataUrl('lilbot', img);
      }
      onReady?.();
    });

    // Warm enemy/boss portrait sheets quietly in background without blocking or slicing until opened
    window.setTimeout(() => {
      if (this.disposed) return;
      ensureSheet(foesT1Url);
      ensureSheet(bossesT1Url);
    }, 1500);
  }

  public getDataUrl(key: SpriteKey): string | null {
    const cached = sharedDataUrls.get(key);
    if (cached) return cached;

    const spec = ATLAS_SPECS[key];
    if (!spec) return null;
    const img = sharedImages.get(spec.url);
    if (img && img.naturalWidth > 0) {
      return slicePortraitDataUrl(key, img);
    }

    // Trigger lazy sheet download if user opened a menu before background warm completed
    if (!pendingImageUrls.has(spec.url)) {
      pendingImageUrls.add(spec.url);
      const nextImg = new Image();
      nextImg.onload = () => {
        pendingImageUrls.delete(spec.url);
        sharedImages.set(spec.url, nextImg);
      };
      nextImg.onerror = () => {
        pendingImageUrls.delete(spec.url);
      };
      nextImg.src = spec.url;
    }
    return null;
  }

  public dispose(): void {
    this.disposed = true;
  }
}
