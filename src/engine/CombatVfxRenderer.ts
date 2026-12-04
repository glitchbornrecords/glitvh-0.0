/**
 * 100% Custom Painted Dark-Gothic VFX & Pickup Renderer
 * Drives all 9 Core Skills, 6 Active Boosts, Synergy Mutations, Constellation Keystones,
 * Jagged-Edge Incursion Rifts, and Enemy Projectiles from 5 bespoke 2x2 painted VFX sprite plates
 * (20 unique hand-painted sprites, additive-blended with zero basic polygon fallbacks).
 */

import plateCoreUrl from '../assets/images/vfx_plate_core_projectiles_1796167224883.jpg';
import plateMeleeUrl from '../assets/images/vfx_plate_melee_orbits_1796167225811.jpg';
import plateNovasUrl from '../assets/images/vfx_plate_novas_zones_1796167228718.jpg';
import plateKeystonesUrl from '../assets/images/vfx_plate_keystone_evolutions_1796167229094.jpg';
import plateBoostsUrl from '../assets/images/vfx_plate_boosts_rifts_1796167230068.jpg';
import platePickupsUrl from '../assets/images/vfx_plate_pickups_1796169462222.jpg';
import phantomGlaiveUrl from '../assets/images/vfx_phantom_saw_glaive_1796172269217.jpg';
import comicMasterVfxUrl from '../assets/images/vfx_comic_combat_master_1796348277752.jpg';
import { ISO_PITCH } from './PaintedArenaRenderer';

export interface AttackVisualTags {
  // Synergy visual modifiers
  cryo?: boolean;
  corrosive?: boolean;
  bleed?: boolean;
  molten?: boolean;
  wideArc?: boolean;
  whirlwind?: boolean;
  singularity?: boolean;
  split?: boolean;
  echoNova?: boolean;
  mythicCapstone?: boolean;
  // Constellation Keystone visual modifiers
  glitchCascade?: boolean;
  arcRail?: boolean;
  venomEdge?: boolean;
  sanguinePyre?: boolean;
  kineticCleave?: boolean;
  orbitalResonance?: boolean;
  spellblade?: boolean;
  crimsonOverdrive?: boolean;
  momentumStacks?: number;
}

export interface RenderableProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  skillKey: string;
  fromEnemy?: boolean;
  isBlightOrb?: boolean;
  isGlitchBolt?: boolean;
  isSplitShard?: boolean;
  isHomingSpore?: boolean;
  pierce: number;
  life: number;
  vfxTags?: AttackVisualTags;
}

export interface RenderableZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'acid' | 'magma' | 'pylon' | 'emberDelay';
  skillKey?: string;
  vfxTags?: AttackVisualTags;
}

export interface RenderableVfx {
  kind:
    | 'ring'
    | 'line'
    | 'cone'
    | 'slash'
    | 'beam'
    | 'spike'
    | 'burst'
    | 'whip'
    | 'vortex'
    | 'edgeRift';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  angle?: number;
  arc?: number;
  radius?: number;
  color: string;
  life: number;
  maxLife: number;
  width?: number;
  skillKey?: string;
  vfxTags?: AttackVisualTags;
}

export interface RenderablePickup {
  id: number;
  kind: 'xp' | 'mana' | 'hp' | 'chest';
  x: number;
  y: number;
  value?: number;
  xpTier?: 1 | 2 | 3;
  isRngBonus?: boolean;
  magnetized: boolean;
  isBossChest?: boolean;
}

type ToScreenFn = (wx: number, wy: number) => { x: number; y: number };
type PlateKey = 'core' | 'melee' | 'novas' | 'keystones' | 'boosts' | 'pickups';

let vfxWorldToPx = 28;

export function setVfxWorldScale(px: number): void {
  vfxWorldToPx = Math.max(18, Math.min(48, px));
}

const PLATE_URLS: Record<PlateKey, string> = {
  core: plateCoreUrl,
  melee: plateMeleeUrl,
  novas: plateNovasUrl,
  keystones: plateKeystonesUrl,
  boosts: plateBoostsUrl,
  pickups: platePickupsUrl,
};

interface CachedPlateEntry {
  img: HTMLImageElement | null;
  ready: boolean;
  quads: Array<HTMLCanvasElement | null>;
}

const plateCache: Partial<Record<PlateKey, CachedPlateEntry>> = {};

/**
 * Pre-bakes a single quadrant onto a compact 160x160 tile with generous inner crop
 * (stripping any quadrant divider seams) and a smooth radial edge-feather alpha mask so
 * every sprite melts into the battlefield with zero hard edges and minimal GPU RAM.
 */
function bakeFeatheredQuad(
  img: HTMLImageElement,
  quad: 0 | 1 | 2 | 3,
  padFrac: number,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }
  const tileSize = 160;
  const off = document.createElement('canvas');
  off.width = tileSize;
  off.height = tileSize;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const hw = img.naturalWidth * 0.5;
  const hh = img.naturalHeight * 0.5;
  const padX = hw * padFrac;
  const padY = hh * padFrac;
  const sx = (quad % 2 === 1 ? hw : 0) + padX;
  const sy = (quad >= 2 ? hh : 0) + padY;
  const sw = hw - padX * 2;
  const sh = hh - padY * 2;

  octx.drawImage(img, sx, sy, sw, sh, 0, 0, tileSize, tileSize);

  // Crisp Grim Ink-Comic radial edge mask (100% sharp across the comic silhouette, gentle dissolve only at outer border)
  octx.globalCompositeOperation = 'destination-in';
  const mask = octx.createRadialGradient(
    tileSize * 0.5,
    tileSize * 0.5,
    tileSize * 0.40,
    tileSize * 0.5,
    tileSize * 0.5,
    tileSize * 0.498,
  );
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.76, 'rgba(255,255,255,0.98)');
  mask.addColorStop(0.92, 'rgba(255,255,255,0.45)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  octx.fillStyle = mask;
  octx.fillRect(0, 0, tileSize, tileSize);

  return off;
}

function ensurePlatesPreloaded(): void {
  if (typeof Image === 'undefined') return;
  for (const key of Object.keys(PLATE_URLS) as PlateKey[]) {
    if (!plateCache[key]) {
      const img = new Image();
      const entry: CachedPlateEntry = { img, ready: false, quads: [null, null, null, null] };
      const padFrac = key === 'pickups' ? 0.03 : 0.025;
      img.onload = () => {
        entry.quads = [
          bakeFeatheredQuad(img, 0, padFrac),
          bakeFeatheredQuad(img, 1, padFrac),
          bakeFeatheredQuad(img, 2, padFrac),
          bakeFeatheredQuad(img, 3, padFrac),
        ];
        entry.ready = true;
        // Release the full raw source bitmap (~4MB per plate) now that compact quads are baked
        img.onload = null;
        img.onerror = null;
        img.src = '';
        entry.img = null;
      };
      img.onerror = () => {
        img.onload = null;
        img.onerror = null;
        entry.img = null;
      };
      img.src = PLATE_URLS[key];
      plateCache[key] = entry;
    }
  }
}

function getPlateEntry(key: PlateKey): CachedPlateEntry | null {
  ensurePlatesPreloaded();
  const entry = plateCache[key];
  return entry && entry.ready ? entry : null;
}

/**
 * Draws a single pre-feathered quadrant (0=TL, 1=TR, 2=BL, 3=BR) from one of our 6 painted
 * 2x2 dark-background VFX/Pickup atlases using additive ('lighter') blending with zero
 * frame edges, zero box borders, and smooth radial falloff.
 */
function drawSpriteQuad(
  ctx: CanvasRenderingContext2D,
  plate: PlateKey,
  quad: 0 | 1 | 2 | 3,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 0.94,
): boolean {
  const entry = getPlateEntry(plate);
  if (!entry) return false;
  const cachedTile = entry.quads[quad];
  if (!cachedTile) return false;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(cachedTile, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

// Unified Hades x Darkest Dungeon hand-inked comic VFX master plate (white-keyed, preserving crisp #09090D black ink outlines!)
interface ComicMasterCache {
  img: HTMLImageElement | null;
  ready: boolean;
  quads: Array<HTMLCanvasElement | null>;
}

let comicMasterCache: ComicMasterCache | null = null;

function bakeWhiteKeyedComicQuad(
  img: HTMLImageElement,
  quad: 0 | 1 | 2 | 3,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }
  const tileSize = 192;
  const off = document.createElement('canvas');
  off.width = tileSize;
  off.height = tileSize;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return null;

  const hw = img.naturalWidth * 0.5;
  const hh = img.naturalHeight * 0.5;
  // 4.5% inner crop cleanly strips the 50% divider cross and outer margins
  const padX = hw * 0.045;
  const padY = hh * 0.045;
  const sx = (quad % 2 === 1 ? hw : 0) + padX;
  const sy = (quad >= 2 ? hh : 0) + padY;
  const sw = hw - padX * 2;
  const sh = hh - padY * 2;

  octx.drawImage(img, sx, sy, sw, sh, 0, 0, tileSize, tileSize);

  const imgData = octx.getImageData(0, 0, tileSize, tileSize);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) * 0.3333;
    if (lum > 240 && sat < 22) {
      d[i + 3] = 0;
    } else if (lum > 214 && sat < 34) {
      const fade = Math.max(0, Math.min(1, (240 - lum) / 26));
      d[i + 3] = Math.round(d[i + 3] * fade);
    }
  }
  octx.putImageData(imgData, 0, 0);
  return off;
}

function ensureComicMasterPreloaded(): void {
  if (typeof Image === 'undefined' || comicMasterCache) return;
  const img = new Image();
  const entry: ComicMasterCache = { img, ready: false, quads: [null, null, null, null] };
  comicMasterCache = entry;
  img.onload = () => {
    entry.quads = [
      bakeWhiteKeyedComicQuad(img, 0),
      bakeWhiteKeyedComicQuad(img, 1),
      bakeWhiteKeyedComicQuad(img, 2),
      bakeWhiteKeyedComicQuad(img, 3),
    ];
    entry.ready = true;
    img.onload = null;
    img.onerror = null;
    img.src = '';
    entry.img = null;
  };
  img.onerror = () => {
    img.onload = null;
    img.onerror = null;
    entry.img = null;
  };
  img.src = comicMasterVfxUrl;
}

/**
 * Draws a white-keyed Hades x Darkest Dungeon comic ink VFX quad using source-over blending
 * so heavy #09090D black ink contours and vivid cel-shaded energy cores stay razor-sharp.
 * Quads: 0 = Crescent Slash, 1 = Arcane Bolt (points down-left), 2 = Spiked Nova, 3 = Saw-Glaive Vortex.
 */
function drawComicInkQuad(
  ctx: CanvasRenderingContext2D,
  quad: 0 | 1 | 2 | 3,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 0.96,
): boolean {
  ensureComicMasterPreloaded();
  if (!comicMasterCache || !comicMasterCache.ready) return false;
  const tile = comicMasterCache.quads[quad];
  if (!tile) return false;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(tile, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

interface CachedSingleSprite {
  img: HTMLImageElement | null;
  ready: boolean;
  canvas: HTMLCanvasElement | null;
}

let phantomGlaiveCache: CachedSingleSprite | null = null;

function bakeFeatheredFullSprite(img: HTMLImageElement, padFrac = 0.04): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }
  const tileSize = 192;
  const off = document.createElement('canvas');
  off.width = tileSize;
  off.height = tileSize;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const padX = img.naturalWidth * padFrac;
  const padY = img.naturalHeight * padFrac;
  octx.drawImage(
    img,
    padX,
    padY,
    img.naturalWidth - padX * 2,
    img.naturalHeight - padY * 2,
    0,
    0,
    tileSize,
    tileSize,
  );

  octx.globalCompositeOperation = 'destination-in';
  const mask = octx.createRadialGradient(
    tileSize * 0.5,
    tileSize * 0.5,
    tileSize * 0.34,
    tileSize * 0.5,
    tileSize * 0.5,
    tileSize * 0.495,
  );
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.75, 'rgba(255,255,255,0.96)');
  mask.addColorStop(0.92, 'rgba(255,255,255,0.4)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  octx.fillStyle = mask;
  octx.fillRect(0, 0, tileSize, tileSize);

  return off;
}

function ensurePhantomGlaiveLoaded(): CachedSingleSprite | null {
  if (typeof Image === 'undefined') return null;
  if (!phantomGlaiveCache) {
    const img = new Image();
    const entry: CachedSingleSprite = { img, ready: false, canvas: null };
    img.onload = () => {
      entry.canvas = bakeFeatheredFullSprite(img, 0.03);
      entry.ready = true;
      img.onload = null;
      img.onerror = null;
      img.src = '';
      entry.img = null;
    };
    img.onerror = () => {
      img.onload = null;
      img.onerror = null;
      entry.img = null;
    };
    img.src = phantomGlaiveUrl;
    phantomGlaiveCache = entry;
  }
  return phantomGlaiveCache.ready && phantomGlaiveCache.canvas ? phantomGlaiveCache : null;
}

function drawPhantomGlaiveSprite(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 0.98,
): boolean {
  const entry = ensurePhantomGlaiveLoaded();
  if (!entry || !entry.canvas) return false;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(entry.canvas, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

type StampKey =
  | 'shadow_chest'
  | 'shadow_pickup'
  | 'xp_tier1'
  | 'xp_tier2'
  | 'xp_tier3'
  | 'fb_xp_tier1'
  | 'fb_xp_tier2'
  | 'fb_xp_tier3'
  | 'hp_halo'
  | 'fb_hp'
  | 'mana_halo'
  | 'orbit_resonant'
  | 'orbit_teal'
  | 'spike_beam'
  | 'enemy_proj_aura'
  | 'enemy_proj_core';

const stampCache = new Map<StampKey, HTMLCanvasElement>();

function bakeRadialStamp(
  size: number,
  stops: Array<[number, string]>,
  innerRFrac = 0,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const half = size * 0.5;
  const grad = octx.createRadialGradient(half, half, half * innerRFrac, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

function bakeSpikeBeamStamp(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = 64;
  off.height = 4;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const grad = octx.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
  grad.addColorStop(0.35, 'rgba(244, 63, 94, 0.85)');
  grad.addColorStop(0.5, 'rgba(254, 226, 226, 1)');
  grad.addColorStop(0.65, 'rgba(244, 63, 94, 0.85)');
  grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
  octx.fillStyle = grad;
  octx.fillRect(0, 0, 64, 4);
  return off;
}

/**
 * Pre-bakes a high-contrast directional enemy projectile stamp:
 * solid obsidian-black void core ringed by blazing crimson-amber danger fire
 * so enemy shots punch unmistakably through bright additive player spells.
 */
function bakeEnemyProjectileCoreStamp(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = 96;
  const h = 64;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const cx = w * 0.62;
  const cy = h * 0.5;

  // 1. Directional blazing crimson-amber danger wake tail (pointing left / behind velocity)
  const tailGrad = octx.createLinearGradient(6, cy, cx + 18, cy);
  tailGrad.addColorStop(0, 'rgba(225, 29, 72, 0)');
  tailGrad.addColorStop(0.45, 'rgba(225, 29, 72, 0.82)');
  tailGrad.addColorStop(0.8, 'rgba(251, 146, 60, 0.96)');
  tailGrad.addColorStop(1, 'rgba(254, 240, 138, 0.95)');
  octx.fillStyle = tailGrad;
  octx.beginPath();
  octx.moveTo(cx + 22, cy);
  octx.quadraticCurveTo(cx + 4, cy - 22, 6, cy);
  octx.quadraticCurveTo(cx + 4, cy + 22, cx + 22, cy);
  octx.closePath();
  octx.fill();

  // 2. Crisp blazing amber-crimson outer ring
  const rimGrad = octx.createRadialGradient(cx, cy, 8, cx, cy, 20);
  rimGrad.addColorStop(0, '#FEF08A');
  rimGrad.addColorStop(0.45, '#FB923C');
  rimGrad.addColorStop(0.78, '#E11D48');
  rimGrad.addColorStop(1, 'rgba(159, 18, 57, 0)');
  octx.fillStyle = rimGrad;
  octx.beginPath();
  octx.arc(cx, cy, 20, 0, Math.PI * 2);
  octx.fill();

  // 3. Pitch-black obsidian danger core (guarantees readability against any bright VFX)
  octx.fillStyle = '#09030D';
  octx.beginPath();
  octx.arc(cx, cy, 10.5, 0, Math.PI * 2);
  octx.fill();

  // 4. Grim Ink-Comic bold dark outline + razor-sharp hot amber-crimson danger rim stroke
  octx.strokeStyle = '#09090D';
  octx.lineWidth = 4.6;
  octx.beginPath();
  octx.arc(cx, cy, 12.2, 0, Math.PI * 2);
  octx.stroke();

  octx.strokeStyle = '#FDE047';
  octx.lineWidth = 2.4;
  octx.beginPath();
  octx.arc(cx, cy, 11, 0, Math.PI * 2);
  octx.stroke();

  octx.strokeStyle = '#FF2A4B';
  octx.lineWidth = 1.8;
  octx.beginPath();
  octx.arc(cx, cy, 13.8, 0, Math.PI * 2);
  octx.stroke();

  // 5. Tiny hot crimson-white danger eye glint inside the dark core
  octx.fillStyle = '#FFE4E6';
  octx.beginPath();
  octx.arc(cx + 2.2, cy - 1.4, 2.4, 0, Math.PI * 2);
  octx.fill();

  return off;
}

function getOrBakeStamp(key: StampKey): HTMLCanvasElement | null {
  const existing = stampCache.get(key);
  if (existing) return existing;
  let baked: HTMLCanvasElement | null = null;
  switch (key) {
    case 'shadow_chest':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(4, 3, 10, 0.65)'],
        [1, 'rgba(4, 3, 10, 0)'],
      ], 0.12);
      break;
    case 'shadow_pickup':
      baked = bakeRadialStamp(48, [
        [0, 'rgba(4, 3, 9, 0.48)'],
        [1, 'rgba(4, 3, 9, 0)'],
      ], 0.1);
      break;
    case 'xp_tier1':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(56, 189, 248, 0.34)'],
        [0.55, 'rgba(99, 102, 241, 0.14)'],
        [1, 'rgba(56, 189, 248, 0)'],
      ]);
      break;
    case 'xp_tier2':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(192, 132, 252, 0.40)'],
        [0.55, 'rgba(139, 92, 246, 0.18)'],
        [1, 'rgba(139, 92, 246, 0)'],
      ]);
      break;
    case 'xp_tier3':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(251, 191, 36, 0.42)'],
        [0.55, 'rgba(192, 132, 252, 0.22)'],
        [1, 'rgba(192, 132, 252, 0)'],
      ]);
      break;
    case 'fb_xp_tier1':
      baked = bakeRadialStamp(48, [
        [0, '#FFFFFF'],
        [0.45, '#38BDF8'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      break;
    case 'fb_xp_tier2':
      baked = bakeRadialStamp(48, [
        [0, '#FFFFFF'],
        [0.45, '#C084FC'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      break;
    case 'fb_xp_tier3':
      baked = bakeRadialStamp(48, [
        [0, '#FFFFFF'],
        [0.45, '#FBBF24'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      break;
    case 'hp_halo':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(244, 63, 94, 0.44)'],
        [0.55, 'rgba(225, 29, 72, 0.18)'],
        [1, 'rgba(225, 29, 72, 0)'],
      ]);
      break;
    case 'fb_hp':
      baked = bakeRadialStamp(48, [
        [0, '#FFE4E6'],
        [0.5, '#F43F5E'],
        [1, 'rgba(225, 29, 72, 0)'],
      ]);
      break;
    case 'mana_halo':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(56, 189, 248, 0.44)'],
        [0.6, 'rgba(37, 99, 235, 0.16)'],
        [1, 'rgba(37, 99, 235, 0)'],
      ]);
      break;
    case 'orbit_resonant':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(192, 132, 252, 0.42)'],
        [0.6, 'rgba(56, 189, 248, 0.14)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      break;
    case 'orbit_teal':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(45, 212, 191, 0.34)'],
        [0.6, 'rgba(56, 189, 248, 0.14)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      break;
    case 'spike_beam':
      baked = bakeSpikeBeamStamp();
      break;
    case 'enemy_proj_aura':
      baked = bakeRadialStamp(64, [
        [0, 'rgba(255, 42, 75, 0.56)'],
        [0.5, 'rgba(251, 146, 60, 0.24)'],
        [1, 'rgba(225, 29, 72, 0)'],
      ]);
      break;
    case 'enemy_proj_core':
      baked = bakeEnemyProjectileCoreStamp();
      break;
  }
  if (baked) {
    stampCache.set(key, baked);
  }
  return baked;
}

/**
 * Call when starting a combat run so all 6 VFX plates + Floating Runic Saw-Glaive + reusable
 * offscreen glow/projectile stamps bake smoothly on demand (avoiding unused bitmap RAM in Sanctuary).
 */
export function preloadCombatVfx(): void {
  if (typeof window === 'undefined') return;
  ensurePlatesPreloaded();
  ensureComicMasterPreloaded();
  ensurePhantomGlaiveLoaded();
  getOrBakeStamp('shadow_chest');
  getOrBakeStamp('shadow_pickup');
  getOrBakeStamp('xp_tier1');
  getOrBakeStamp('xp_tier2');
  getOrBakeStamp('xp_tier3');
  getOrBakeStamp('hp_halo');
  getOrBakeStamp('mana_halo');
  getOrBakeStamp('enemy_proj_aura');
  getOrBakeStamp('enemy_proj_core');
}

/**
 * Releases all cached VFX quad canvases, phantom glaive canvas, and pre-baked glow/projectile
 * stamps on track switch or combat unmount so GPU/2D canvas memory is reclaimed cleanly.
 */
export function disposeCombatVfx(): void {
  for (const key of Object.keys(plateCache) as PlateKey[]) {
    const entry = plateCache[key];
    if (entry) {
      if (entry.img) {
        entry.img.onload = null;
        entry.img.onerror = null;
        entry.img.src = '';
        entry.img = null;
      }
      for (let i = 0; i < entry.quads.length; i += 1) {
        const q = entry.quads[i];
        if (q) {
          q.width = 0;
          q.height = 0;
          entry.quads[i] = null;
        }
      }
      entry.ready = false;
    }
    delete plateCache[key];
  }

  if (comicMasterCache) {
    if (comicMasterCache.img) {
      comicMasterCache.img.onload = null;
      comicMasterCache.img.onerror = null;
      comicMasterCache.img.src = '';
      comicMasterCache.img = null;
    }
    for (let i = 0; i < comicMasterCache.quads.length; i += 1) {
      const q = comicMasterCache.quads[i];
      if (q) {
        q.width = 0;
        q.height = 0;
        comicMasterCache.quads[i] = null;
      }
    }
    comicMasterCache.ready = false;
    comicMasterCache = null;
  }

  if (phantomGlaiveCache) {
    if (phantomGlaiveCache.img) {
      phantomGlaiveCache.img.onload = null;
      phantomGlaiveCache.img.onerror = null;
      phantomGlaiveCache.img.src = '';
      phantomGlaiveCache.img = null;
    }
    if (phantomGlaiveCache.canvas) {
      phantomGlaiveCache.canvas.width = 0;
      phantomGlaiveCache.canvas.height = 0;
      phantomGlaiveCache.canvas = null;
    }
    phantomGlaiveCache = null;
  }

  for (const canvas of stampCache.values()) {
    canvas.width = 0;
    canvas.height = 0;
  }
  stampCache.clear();
}

/**
 * Bespoke Painted Soft-Glow Pickup Drops:
 * - Tier 1 (1 XP): Sapphire Soul Mote Wisp (quad 0)
 * - Tier 2 (3 XP): Amethyst-Violet Crystal Shard (quad 1)
 * - Tier 3 (5 XP): Radiant Golden-Violet Starlight Prism (quad 2)
 * - Health Essence: Lush Crimson-Ruby Heart-Drop Orb (quad 3)
 * - Mana Essence: Ethereal Cyan-Sapphire Wisp
 * - Vault Chests: Painted 2.5D Relic Chest with soft atmospheric glow
 */
export function drawPickupAnimated(
  ctx: CanvasRenderingContext2D,
  p: RenderablePickup,
  toScreen: ToScreenFn,
  simTime: number,
  chestSpriteCanvas: HTMLCanvasElement | null,
): void {
  const sp = toScreen(p.x, p.y);
  ctx.save();

  if (p.kind === 'chest') {
    const pulse = 1 + Math.sin(simTime * 3.6 + p.id) * 0.06;
    const bob = Math.sin(simTime * 2.8 + p.id) * 2.2;

    // Soft grounded shadow pool beneath the Iron-Bound Reliquary (pre-baked stamp, zero per-frame gradient)
    const shRx = p.isBossChest ? 34 : 28;
    const shRy = p.isBossChest ? 15 : 12;
    const chestShadow = getOrBakeStamp('shadow_chest');
    if (chestShadow) {
      ctx.drawImage(chestShadow, sp.x - shRx, sp.y + 5 - shRy, shRx * 2, shRy * 2);
    }

    // Subtle atmospheric violet/gold aura behind the reliquary seam
    drawSpriteQuad(
      ctx,
      'boosts',
      1,
      sp.x - 36 * pulse,
      sp.y - 28 * pulse + bob,
      72 * pulse,
      58 * pulse,
      p.isBossChest ? 0.44 : 0.28,
    );

    if (chestSpriteCanvas) {
      const drawH = p.isBossChest ? 64 : 52;
      const aspect = chestSpriteCanvas.width / Math.max(1, chestSpriteCanvas.height);
      const drawW = drawH * aspect;
      ctx.drawImage(
        chestSpriteCanvas,
        sp.x - drawW * 0.5,
        sp.y - drawH * 0.82 + bob,
        drawW,
        drawH,
      );
    }

    // Crisp dark-ink outlined reliquary label (zero shadowBlur GPU stall)
    ctx.font = '700 10.5px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    const lbl = p.isBossChest ? 'Boss Reliquary' : 'Cursed Reliquary';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(4, 3, 10, 0.94)';
    ctx.strokeText(lbl, sp.x, sp.y + 22);
    ctx.fillStyle = p.isBossChest ? '#FDE68A' : '#E9D5FF';
    ctx.fillText(lbl, sp.x, sp.y + 22);
    ctx.restore();
    return;
  }

  const bob = Math.sin(simTime * 4.6 + p.id * 1.37) * 3.2;
  const cy = sp.y - 9 + bob;
  const scale = vfxWorldToPx / 29;

  // Soft diffused ground shadow (pre-baked stamp, zero per-frame gradient)
  const shR = 9 * scale;
  const pickupShadow = getOrBakeStamp('shadow_pickup');
  if (pickupShadow) {
    ctx.drawImage(pickupShadow, sp.x - shR, sp.y + 4 - shR * 0.45, shR * 2, shR * 0.9);
  }

  if (p.kind === 'xp') {
    const val = p.value ?? 1;
    const tier: 1 | 2 | 3 = p.xpTier ?? (val >= 5 ? 3 : val >= 3 ? 2 : 1);
    const quad: 0 | 1 | 2 = tier === 3 ? 2 : tier === 2 ? 1 : 0;
    const pulse = 1 + Math.sin(simTime * 5.2 + p.id) * 0.06;
    const baseSize = (tier === 3 ? 42 : tier === 2 ? 34 : 26) * scale * (p.magnetized ? 1.12 : 1) * pulse;

    // Soft atmospheric ambient halo beneath the painted orb (pre-baked radial stamp)
    const haloR = baseSize * 0.62;
    const haloStamp = getOrBakeStamp(tier === 3 ? 'xp_tier3' : tier === 2 ? 'xp_tier2' : 'xp_tier1');
    if (haloStamp) {
      ctx.drawImage(haloStamp, sp.x - haloR, cy - haloR, haloR * 2, haloR * 2);
    }

    // Painted feathered XP sprite from vfx_plate_pickups
    const drew = drawSpriteQuad(
      ctx,
      'pickups',
      quad,
      sp.x - baseSize * 0.5,
      cy - baseSize * 0.5,
      baseSize,
      baseSize,
      0.98,
    );
    if (!drew) {
      // Soft radial-only fallback before image finishes decoding (pre-baked stamp)
      const fbR = baseSize * 0.32;
      const fbStamp = getOrBakeStamp(
        tier === 3 ? 'fb_xp_tier3' : tier === 2 ? 'fb_xp_tier2' : 'fb_xp_tier1',
      );
      if (fbStamp) {
        ctx.drawImage(fbStamp, sp.x - fbR, cy - fbR, fbR * 2, fbR * 2);
      }
    }
  } else if (p.kind === 'hp') {
    const pulse = 1 + Math.sin(simTime * 4.4 + p.id) * 0.07;
    const sz = 36 * scale * pulse;
    const haloR = sz * 0.65;
    const hpHalo = getOrBakeStamp('hp_halo');
    if (hpHalo) {
      ctx.drawImage(hpHalo, sp.x - haloR, cy - haloR, haloR * 2, haloR * 2);
    }

    const drew = drawSpriteQuad(ctx, 'pickups', 3, sp.x - sz * 0.5, cy - sz * 0.5, sz, sz, 0.98);
    if (!drew) {
      const fbR = sz * 0.35;
      const fbHp = getOrBakeStamp('fb_hp');
      if (fbHp) {
        ctx.drawImage(fbHp, sp.x - fbR, cy - fbR, fbR * 2, fbR * 2);
      }
    }
  } else {
    // Mana essence: soft sapphire luminescence (pre-baked stamp)
    const pulse = 1 + Math.sin(simTime * 5.0 + p.id) * 0.07;
    const sz = 28 * scale * pulse;
    const haloR = sz * 0.65;
    const manaHalo = getOrBakeStamp('mana_halo');
    if (manaHalo) {
      ctx.drawImage(manaHalo, sp.x - haloR, cy - haloR, haloR * 2, haloR * 2);
    }

    drawSpriteQuad(ctx, 'pickups', 0, sp.x - sz * 0.5, cy - sz * 0.5, sz, sz, 0.96);
  }

  ctx.restore();
}

/**
 * Painted Animated Ground Zones:
 * - EmberHex Occult Hexagram Seal (evolves with Sanguine Pyre / Supernova Core inferno vortex!)
 * - Molten Magma Fissure (Cinder Crown mythic)
 * - Bubbling Acid Mist Cloud Ring
 * - Tesla Pylon Runic Conduit
 */
export function drawGroundZoneAnimated(
  ctx: CanvasRenderingContext2D,
  z: RenderableZone,
  toScreen: ToScreenFn,
  simTime: number,
): void {
  const sp = toScreen(z.x, z.y);
  const zrx = z.radius * vfxWorldToPx;
  const prog = 1 - Math.max(0, z.life / Math.max(0.01, z.maxLife));
  const tags = z.vfxTags;

  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.scale(1, ISO_PITCH);

  if (z.kind === 'emberDelay') {
    const isRiftEcho = z.skillKey === 'RiftPulse';
    const isSupernova = Boolean(tags?.mythicCapstone || tags?.sanguinePyre);

    if (isRiftEcho) {
      ctx.save();
      ctx.rotate(-simTime * 3.2);
      drawSpriteQuad(ctx, 'keystones', 3, -zrx * 1.15, -zrx * 1.15, zrx * 2.3, zrx * 2.3, 0.55 + prog * 0.42);
      ctx.restore();
    } else {
      // Rotating painted molten-amber occult hexagram ritual seal
      ctx.save();
      ctx.rotate(simTime * (1.6 + prog * 2.4));
      drawSpriteQuad(
        ctx,
        'novas',
        0,
        -zrx * 1.18,
        -zrx * 1.18,
        zrx * 2.36,
        zrx * 2.36,
        0.58 + prog * 0.42,
      );
      ctx.restore();

      // Charging inner detonation bloom
      const chargeR = zrx * (0.28 + prog * 0.86);
      drawSpriteQuad(
        ctx,
        isSupernova ? 'keystones' : 'novas',
        isSupernova ? 2 : 1,
        -chargeR,
        -chargeR,
        chargeR * 2,
        chargeR * 2,
        0.22 + prog * 0.52,
      );

      // Spellblade / Cryo synergy harmonic overlay
      if (tags?.spellblade) {
        ctx.save();
        ctx.rotate(-simTime * 2.2);
        drawSpriteQuad(ctx, 'boosts', 1, -zrx * 1.1, -zrx * 1.1, zrx * 2.2, zrx * 2.2, 0.42);
        ctx.restore();
      }
    }
  } else if (z.kind === 'magma') {
    const fade = Math.min(1, z.life * 1.5);
    ctx.save();
    ctx.rotate(simTime * 0.9);
    drawSpriteQuad(ctx, 'keystones', 2, -zrx * 1.12, -zrx * 1.12, zrx * 2.24, zrx * 2.24, 0.78 * fade);
    ctx.restore();
    ctx.save();
    ctx.rotate(-simTime * 0.55);
    drawSpriteQuad(ctx, 'novas', 0, -zrx * 0.96, -zrx * 0.96, zrx * 1.92, zrx * 1.92, 0.45 * fade);
    ctx.restore();
  } else if (z.kind === 'acid') {
    const fade = Math.min(1, z.life * 1.4);
    const pulse = 1 + Math.sin(simTime * 3.8) * 0.05;
    ctx.save();
    ctx.rotate(simTime * 0.65);
    drawSpriteQuad(
      ctx,
      'novas',
      3,
      -zrx * 1.24 * pulse,
      -zrx * 1.24 * pulse,
      zrx * 2.48 * pulse,
      zrx * 2.48 * pulse,
      0.88 * fade,
    );
    ctx.restore();
    ctx.save();
    ctx.rotate(-simTime * 1.15);
    drawSpriteQuad(ctx, 'core', 3, -zrx * 0.78, -zrx * 0.78, zrx * 1.56, zrx * 1.56, 0.48 * fade);
    ctx.restore();

    // Bubbling dark-comic emerald acid vapor rings inside the corrosive fissure
    ctx.save();
    ctx.globalAlpha = fade * 0.68;
    for (let b = 0; b < 5; b += 1) {
      const bPhase = (simTime * 1.15 + b * 0.21) % 1;
      const bAng = b * 1.37 + Math.floor(simTime * 0.8 + b) * 0.6;
      const dist = zrx * (0.18 + (b % 3) * 0.24);
      const bx = Math.cos(bAng) * dist;
      const by = Math.sin(bAng) * dist - bPhase * 12;
      const br = 2.5 + bPhase * 6.5;
      ctx.strokeStyle = '#86EFAC';
      ctx.lineWidth = 1.6 * (1 - bPhase) + 0.5;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (z.kind === 'pylon') {
    const fade = Math.min(1, z.life * 1.5);
    ctx.save();
    ctx.rotate(simTime * 2.2);
    drawSpriteQuad(ctx, 'boosts', 1, -zrx * 1.05, -zrx * 1.05, zrx * 2.1, zrx * 2.1, 0.75 * fade);
    ctx.restore();
    ctx.save();
    ctx.scale(1, 1 / ISO_PITCH);
    ctx.rotate(-Math.PI * 0.5);
    drawSpriteQuad(ctx, 'core', 2, -4, -22, 68, 44, 0.9 * fade);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * 100% Custom Painted Animated Projectiles for Every Skill + Active Boost + Synergy + Keystone
 */
export function drawProjectileAnimated(
  ctx: CanvasRenderingContext2D,
  p: RenderableProjectile,
  toScreen: ToScreenFn,
  simTime: number,
): void {
  const sp = toScreen(p.x, p.y);
  const ang = Math.atan2(p.vy * ISO_PITCH, p.vx);
  const py = sp.y - 12;
  const tags = p.vfxTags;
  const scale = vfxWorldToPx / 29;

  ctx.save();
  ctx.translate(sp.x, py);

  // Enemy projectile: distinct high-contrast dark-core / hot-crimson-amber danger silhouette
  // (normal source-over blending so the pitch-black core + fiery rim never wash out under player VFX)
  if (p.fromEnemy) {
    ctx.rotate(ang);
    const pulse = 1 + Math.sin(simTime * 16 + p.id) * 0.08;
    const sz = Math.max(22, p.radius * vfxWorldToPx * 2.35) * pulse;
    const auraStamp = getOrBakeStamp('enemy_proj_aura');
    if (auraStamp) {
      const auraR = sz * 0.72;
      ctx.drawImage(auraStamp, -auraR, -auraR, auraR * 2, auraR * 2);
    }
    const coreStamp = getOrBakeStamp('enemy_proj_core');
    if (coreStamp) {
      const dw = sz * 1.45;
      const dh = sz * 0.96;
      ctx.drawImage(coreStamp, -dw * 0.62, -dh * 0.5, dw, dh);
    }
    ctx.restore();
    return;
  }

  // 1. BLIGHT ORB (+ Homing Spore Splinters + Corrosive/Singularity/Mythic Evolutions)
  if (p.isBlightOrb || p.skillKey === 'BlightOrb') {
    if (p.isHomingSpore) {
      const r = 16 * scale;
      ctx.rotate(simTime * 5.5 + p.id);
      drawSpriteQuad(ctx, 'core', 3, -r, -r, r * 2, r * 2, 0.95);
    } else {
      const rad = Math.max(18, p.radius * vfxWorldToPx * 1.08);
      // Base swirling emerald toxic spore orb
      ctx.save();
      ctx.rotate(simTime * 2.6 + p.id);
      drawSpriteQuad(ctx, 'core', 3, -rad * 1.22, -rad * 1.22, rad * 2.44, rad * 2.44, 0.96);
      ctx.restore();

      // Synergy/Mythic evolutions: Corrosive Mist ring + Abyssal Singularity swirl
      if (tags?.corrosive || tags?.mythicCapstone || tags?.venomEdge) {
        ctx.save();
        ctx.rotate(-simTime * 1.9);
        drawSpriteQuad(
          ctx,
          tags?.mythicCapstone ? 'keystones' : 'novas',
          3,
          -rad * 1.32,
          -rad * 1.32,
          rad * 2.64,
          rad * 2.64,
          0.68,
        );
        ctx.restore();
      }
      if (tags?.spellblade) {
        drawSpriteQuad(ctx, 'boosts', 1, -rad * 1.15, -rad * 1.15, rad * 2.3, rad * 2.3, 0.42);
      }
    }
    ctx.restore();
    return;
  }

  // 2. GLITCH BOLT (+ Glitch Cascade / Prismatic Annihilation / Cryo / Corrosive / Spellblade)
  if (p.skillKey === 'GlitchBolt' || p.isGlitchBolt) {
    ctx.rotate(ang);
    const isEvolved = Boolean(tags?.glitchCascade || tags?.mythicCapstone || tags?.arcRail);
    const w = (p.isSplitShard ? 40 : isEvolved ? 64 : 54) * scale;
    const h = (p.isSplitShard ? 26 : isEvolved ? 38 : 34) * scale;

    if (isEvolved && !p.isSplitShard) {
      // Prismatic cyan-magenta spiral rail-spear keystone/mythic form + inked comic bolt core
      drawSpriteQuad(ctx, 'keystones', 0, -w * 0.68, -h * 0.5, w * 1.18, h, 0.88);
      ctx.save();
      ctx.rotate(-Math.PI * 0.75);
      drawComicInkQuad(ctx, 1, -w * 0.56, -w * 0.56, w * 1.12, w * 1.12, 0.96);
      ctx.restore();
    } else {
      ctx.save();
      ctx.rotate(-Math.PI * 0.75);
      const drewComic = drawComicInkQuad(ctx, 1, -w * 0.52, -w * 0.52, w * 1.04, w * 1.04, 0.98);
      ctx.restore();
      if (!drewComic) {
        drawSpriteQuad(ctx, 'core', 0, -w * 0.64, -h * 0.5, w * 1.14, h, 0.98);
      }
    }

    // Synergy elemental overlays
    if (tags?.cryo) {
      drawSpriteQuad(ctx, 'core', 2, -w * 0.62, -h * 0.36, w * 0.95, h * 0.72, 0.48);
    }
    if (tags?.corrosive || tags?.venomEdge) {
      drawSpriteQuad(ctx, 'core', 3, -h * 0.42, -h * 0.42, h * 0.84, h * 0.84, 0.55);
    }
    if (tags?.spellblade) {
      drawSpriteQuad(ctx, 'boosts', 2, -h * 0.38, -h * 0.38, h * 0.76, h * 0.76, 0.52);
    }
    ctx.restore();
    return;
  }

  // 3. RIVET SHOT (+ Arc Railgun Keystone / Executioner Rail Mythic / Venom Edge / Bleed)
  if (p.skillKey === 'RivetShot') {
    ctx.rotate(ang);
    const isRail = Boolean(tags?.arcRail || tags?.mythicCapstone || p.pierce >= 5);
    const w = (p.isSplitShard ? 36 : isRail ? 70 : 56) * scale;
    const h = (p.isSplitShard ? 24 : isRail ? 38 : 32) * scale;

    if (isRail) {
      // Arc Railgun / Mythic Rail evolution: hyper-charged plasma spiral rail-spear + superheated rivet core
      drawSpriteQuad(ctx, 'keystones', 0, -w * 0.72, -h * 0.54, w * 1.24, h * 1.08, 0.98);
      drawSpriteQuad(ctx, 'core', 1, -w * 0.58, -h * 0.4, w * 1.02, h * 0.8, 0.62);
    } else {
      drawSpriteQuad(ctx, 'core', 1, -w * 0.66, -h * 0.5, w * 1.15, h, 0.98);
    }

    // Keystone Venom Edge / Corrosive venom coating
    if (tags?.venomEdge || tags?.corrosive) {
      drawSpriteQuad(ctx, 'novas', 3, -h * 0.58, -h * 0.58, h * 1.16, h * 1.16, 0.58);
    }
    if (tags?.bleed || tags?.crimsonOverdrive) {
      drawSpriteQuad(ctx, 'boosts', 0, -w * 0.48, -h * 0.36, w * 0.88, h * 0.72, 0.44);
    }
    ctx.restore();
    return;
  }

  // 4. CRIMSON BOLT & FEED SHARD ACTIVE BOOSTS
  if (p.skillKey === 'CrimsonBolt' || p.skillKey === 'FeedShard') {
    ctx.rotate(ang);
    const w = 64 * scale;
    const h = 36 * scale;
    drawSpriteQuad(ctx, 'boosts', 0, -w * 0.66, -h * 0.5, w * 1.18, h, 0.98);
    drawSpriteQuad(ctx, 'boosts', 2, -h * 0.3, -h * 0.4, h * 0.75, h * 0.8, 0.42);
    ctx.restore();
    return;
  }

  // 5. PHANTOM ORBIT (Split Floating Runic Saw-Glaive wave)
  if (p.skillKey === 'PhantomOrbit') {
    ctx.rotate(simTime * 14 + p.id);
    const sz = 44 * scale;
    if (!drawPhantomGlaiveSprite(ctx, -sz * 0.5, -sz * 0.5, sz, sz, 0.98)) {
      drawSpriteQuad(ctx, 'melee', 3, -sz * 0.5, -sz * 0.5, sz, sz, 0.96);
    }
    if (tags?.orbitalResonance || tags?.mythicCapstone) {
      drawSpriteQuad(ctx, 'boosts', 1, -sz * 0.52, -sz * 0.52, sz * 1.04, sz * 1.04, 0.44);
    }
    ctx.restore();
    return;
  }

  // 6. ORBITAL SAW (Legendary ejected buzzsaw blade)
  if (p.skillKey === 'OrbitalSaw') {
    ctx.rotate(simTime * 15 + p.id);
    const sz = 48 * scale;
    drawSpriteQuad(ctx, 'melee', 3, -sz * 0.5, -sz * 0.5, sz, sz, 0.98);
    ctx.restore();
    return;
  }

  // 7. PHYSICAL STAB (Reaper Butcher crescent shockwave projectile)
  if (p.skillKey === 'PhysicalStab') {
    ctx.rotate(ang);
    const sz = 56 * scale;
    drawSpriteQuad(ctx, 'melee', 0, -sz * 0.45, -sz * 0.5, sz, sz, 0.98);
    if (tags?.venomEdge) {
      drawSpriteQuad(ctx, 'novas', 3, -sz * 0.4, -sz * 0.4, sz * 0.8, sz * 0.8, 0.46);
    }
    ctx.restore();
    return;
  }

  // 8. EMBER HEX / RIFT PULSE SHRAPNEL & COMPANION HELPER SHARDS (zero raw polygons!)
  ctx.rotate(ang);
  if (p.skillKey === 'EmberHex') {
    const sz = 32 * scale;
    drawSpriteQuad(ctx, 'novas', 1, -sz * 0.5, -sz * 0.5, sz, sz, 0.95);
  } else if (p.skillKey === 'RiftPulse') {
    const sz = 36 * scale;
    drawSpriteQuad(ctx, 'novas', 2, -sz * 0.5, -sz * 0.5, sz, sz, 0.95);
  } else {
    const sz = 34 * scale;
    drawSpriteQuad(ctx, 'core', 0, -sz * 0.6, -sz * 0.4, sz * 1.1, sz * 0.8, 0.92);
  }
  ctx.restore();
}

/**
 * Painted Floating Runic Saw-Glaive Renderer for Phantom Orbit (called directly from GameSimulation)
 */
export function drawPhantomOrbitBlade(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  orbitAngle: number,
  simTime: number,
  tags?: AttackVisualTags,
): void {
  const scale = vfxWorldToPx / 29;
  const isResonant = Boolean(tags?.orbitalResonance || tags?.mythicCapstone);
  const sz = (isResonant ? 54 : 44) * scale;

  ctx.save();
  ctx.translate(screenX, screenY - 12);

  // Soft spectral-teal ambient glow underneath the saw-glaive (pre-baked radial stamp)
  const glowR = sz * 0.58;
  const orbitGlow = getOrBakeStamp(isResonant ? 'orbit_resonant' : 'orbit_teal');
  if (orbitGlow) {
    ctx.drawImage(orbitGlow, -glowR, -glowR, glowR * 2, glowR * 2);
  }

  if (isResonant) {
    ctx.save();
    ctx.rotate(-simTime * 5.2);
    drawSpriteQuad(ctx, 'boosts', 1, -sz * 0.58, -sz * 0.58, sz * 1.16, sz * 1.16, 0.38);
    ctx.restore();
  }
  if (tags?.corrosive || tags?.venomEdge) {
    drawSpriteQuad(ctx, 'core', 3, -sz * 0.44, -sz * 0.44, sz * 0.88, sz * 0.88, 0.4);
  }

  // Crisp high-RPM self-spin + orbital alignment for the Floating Runic Saw-Glaive
  ctx.rotate(orbitAngle + simTime * 9.5);
  if (!drawPhantomGlaiveSprite(ctx, -sz * 0.52, -sz * 0.52, sz * 1.04, sz * 1.04, 0.99)) {
    drawSpriteQuad(ctx, 'melee', 3, -sz * 0.5, -sz * 0.5, sz, sz, 0.96);
  }
  ctx.restore();
}

/**
 * Painted Orbital Saw Runic Buzzsaw Renderer (called directly from GameSimulation)
 */
export function drawOrbitalSawBlade(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  simTime: number,
  isOverdrive = false,
): void {
  const scale = vfxWorldToPx / 29;
  const sz = (isOverdrive ? 58 : 48) * scale;
  ctx.save();
  ctx.translate(screenX, screenY - 10);

  // High-RPM crimson-steel motion blur rim
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = isOverdrive ? '#FDE68A' : '#F43F5E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, sz * 0.46, simTime * 16, simTime * 16 + Math.PI * 1.15);
  ctx.stroke();
  ctx.restore();

  ctx.rotate(simTime * 18);
  const drewComicSaw = drawComicInkQuad(ctx, 3, -sz * 0.54, -sz * 0.54, sz * 1.08, sz * 1.08, 0.98);
  if (!drewComicSaw) {
    drawSpriteQuad(ctx, 'melee', 3, -sz * 0.5, -sz * 0.5, sz, sz, 0.98);
  }
  if (isOverdrive) {
    drawSpriteQuad(ctx, 'keystones', 1, -sz * 0.58, -sz * 0.58, sz * 1.16, sz * 1.16, 0.48);
  }
  ctx.restore();
}

/**
 * 100% Custom Painted Attack VFX:
 * - Sweeping Crimson Blade Cleaves + 360° Scrap Whirlwind / Kinetic Cleave / Crimson Overdrive
 * - Painted Forked Chain Lightning Bolts + Arc Railgun Plasma Beams
 * - Barbed Jade Chain-Whip Lashes + Venom Edge Overlays
 * - Expanding Gravity Rift Vortices + Singularity Pull Spirals
 * - Solar Ember Detonations + Sanguine Pyre Blood-Fire Vortexes
 * - Impaling Obsidian-Ruby Feed Shards + Dark-Comic Crit Starbursts + Jagged-Edge Incursion Rifts
 */
export function drawVfxAnimated(
  ctx: CanvasRenderingContext2D,
  v: RenderableVfx,
  toScreen: ToScreenFn,
  simTime: number,
): void {
  const alpha = Math.max(0, Math.min(1, v.life / Math.max(0.01, v.maxLife)));
  const prog = 1 - alpha;
  const sp = toScreen(v.x, v.y);
  const tags = v.vfxTags;

  ctx.save();

  if (v.kind === 'line' && v.x2 !== undefined && v.y2 !== undefined) {
    // Painted Forked Chain-Lightning / Arc Railgun / Voltaic Tether Sprite
    const sp2 = toScreen(v.x2, v.y2);
    const dx = sp2.x - sp.x;
    const dy = sp2.y - sp.y;
    const distPx = Math.max(24, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const isRail = Boolean(tags?.arcRail || tags?.mythicCapstone || (v.width ?? 0) >= 3.8);
    const isCable = v.skillKey === 'CableLash';
    const thick = (isRail ? 48 : isCable ? 34 : 38) * (vfxWorldToPx / 29);

    ctx.save();
    ctx.translate(sp.x, sp.y - 14);
    ctx.rotate(ang);
    if (isRail) {
      drawSpriteQuad(ctx, 'keystones', 0, -10, -thick * 0.5, distPx + 22, thick, alpha * 0.98);
      drawSpriteQuad(ctx, 'core', 2, -6, -thick * 0.44, distPx + 14, thick * 0.88, alpha * 0.8);
    } else if (isCable) {
      drawSpriteQuad(ctx, 'melee', 1, -8, -thick * 0.5, distPx + 16, thick, alpha * 0.94);
    } else {
      drawSpriteQuad(ctx, 'core', 2, -10, -thick * 0.5, distPx + 20, thick, alpha * 0.98);
    }
    // Crisp jagged high-voltage Grim Ink-Comic lightning core for GlitchArc chains
    if (v.skillKey === 'GlitchArc') {
      ctx.globalAlpha = alpha * 0.96;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const segs = 5;
      for (let s = 1; s < segs; s += 1) {
        const fx = (distPx * s) / segs;
        const fy = Math.sin(simTime * 48 + s * 3.1 + v.x) * 9;
        ctx.lineTo(fx, fy);
      }
      ctx.lineTo(distPx, 0);
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 5.2;
      ctx.stroke();
      ctx.strokeStyle = '#22E5FF';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // Painted starburst shock impact at destination node
    const sparkSz = (isRail ? 46 : 32) * (0.65 + alpha * 0.45);
    drawSpriteQuad(ctx, 'boosts', 2, sp2.x - sparkSz * 0.5, sp2.y - 14 - sparkSz * 0.5, sparkSz, sparkSz, alpha * 0.86);
  } else if (v.kind === 'whip') {
    // CableLash: Sweeping painted barbed jade chain-whip arc (+ Whirlwind / Venom Edge / Kinetic Cleave)
    const rad = (v.radius ?? 3.6) * vfxWorldToPx;
    const baseAngle =
      v.angle !== undefined
        ? v.angle
        : v.x2 !== undefined && v.y2 !== undefined
          ? Math.atan2((v.y2 - v.y) * ISO_PITCH, v.x2 - v.x)
          : 0;
    const isWhirl = Boolean(tags?.whirlwind || (v.arc ?? 0) >= Math.PI * 1.85);
    const momBoost = 1 + (tags?.momentumStacks ?? 0) * 0.06;

    ctx.save();
    ctx.translate(sp.x, sp.y - 12);
    ctx.scale(1, ISO_PITCH + 0.04);

    if (isWhirl) {
      ctx.rotate(prog * 5.2);
      drawSpriteQuad(ctx, 'melee', 1, -rad * 1.18, -rad * 1.18, rad * 2.36, rad * 2.36, alpha * 0.98);
      drawSpriteQuad(ctx, 'keystones', 3, -rad * 1.1, -rad * 1.1, rad * 2.2, rad * 2.2, alpha * 0.64);
    } else {
      const sweepRot = baseAngle + (prog - 0.52) * 0.95;
      ctx.rotate(sweepRot);
      drawSpriteQuad(
        ctx,
        'melee',
        1,
        -rad * 0.32 * momBoost,
        -rad * 1.04 * momBoost,
        rad * 1.56 * momBoost,
        rad * 2.08 * momBoost,
        alpha * 0.98,
      );
      if (tags?.venomEdge || tags?.corrosive) {
        drawSpriteQuad(
          ctx,
          'novas',
          3,
          -rad * 0.15,
          -rad * 0.82,
          rad * 1.35,
          rad * 1.64,
          alpha * 0.52,
        );
      }
      if (tags?.crimsonOverdrive || (tags?.kineticCleave && (tags?.momentumStacks ?? 0) > 0)) {
        drawSpriteQuad(
          ctx,
          'melee',
          0,
          -rad * 0.2,
          -rad * 0.9,
          rad * 1.42,
          rad * 1.8,
          alpha * 0.45,
        );
      }
    }
    ctx.restore();

    // Whip-crack painted impact starburst at outer tip
    const tipAng = baseAngle + (prog - 0.45) * (v.arc ?? Math.PI) * 0.65;
    const tipX = sp.x + Math.cos(tipAng) * rad * 0.94;
    const tipY = sp.y - 12 + Math.sin(tipAng) * rad * ISO_PITCH;
    const flareSz = 30 * (0.6 + alpha * 0.5);
    drawSpriteQuad(ctx, 'boosts', 2, tipX - flareSz * 0.5, tipY - flareSz * 0.5, flareSz, flareSz, alpha * 0.78);
  } else if (v.kind === 'cone' && v.radius && v.angle !== undefined && v.arc !== undefined) {
    // PhysicalStab: Painted Crimson-Obsidian Crescent Blade Slash (+ 360° Scrap Whirlwind / Kinetic / Venom / Overdrive)
    const rad = v.radius * vfxWorldToPx;
    const isWhirl = Boolean(tags?.whirlwind || v.arc >= Math.PI * 1.85);
    const isWide = Boolean(tags?.wideArc || v.arc >= Math.PI * 0.75);
    const momScale = 1 + (tags?.momentumStacks ?? 0) * 0.06;

    ctx.save();
    ctx.translate(sp.x, sp.y - 12);
    ctx.scale(1, ISO_PITCH + 0.04);

    if (isWhirl) {
      // 360-degree blazing crimson-gold Whirlwind Blade Storm keystone/mythic sprite!
      ctx.rotate(prog * 6.0);
      drawSpriteQuad(
        ctx,
        'keystones',
        1,
        -rad * 1.24 * momScale,
        -rad * 1.24 * momScale,
        rad * 2.48 * momScale,
        rad * 2.48 * momScale,
        alpha * 0.98,
      );
      if (tags?.venomEdge) {
        ctx.rotate(-prog * 8.0);
        drawSpriteQuad(ctx, 'novas', 3, -rad * 1.08, -rad * 1.08, rad * 2.16, rad * 2.16, alpha * 0.52);
      }
    } else {
      const headFrac = Math.min(1, prog * 2.0);
      ctx.rotate(v.angle + (headFrac - 0.52) * v.arc * 0.52);
      const slashW = rad * (isWide ? 1.62 : 1.38) * momScale;
      const slashH = rad * (isWide ? 2.12 : 1.78) * momScale;
      const drewComicSlash = drawComicInkQuad(
        ctx,
        0,
        -slashW * 0.34,
        -slashH * 0.52,
        slashW * 1.12,
        slashH * 1.04,
        alpha * 0.98,
      );
      if (!drewComicSlash) {
        drawSpriteQuad(ctx, 'melee', 0, -slashW * 0.22, -slashH * 0.5, slashW, slashH, alpha * 0.98);
      }

      // Kinetic Cleave / Crimson Overdrive fiery double-sweep
      if (tags?.crimsonOverdrive || (tags?.kineticCleave && (tags?.momentumStacks ?? 0) >= 2)) {
        drawSpriteQuad(
          ctx,
          'keystones',
          1,
          -rad * 0.92 * momScale,
          -rad * 0.92 * momScale,
          rad * 1.84 * momScale,
          rad * 1.84 * momScale,
          alpha * 0.55,
        );
      }
      // Venom Edge emerald blight coating on melee slash
      if (tags?.venomEdge || tags?.corrosive) {
        drawSpriteQuad(ctx, 'novas', 3, -slashW * 0.14, -slashH * 0.42, slashW * 0.92, slashH * 0.84, alpha * 0.48);
      }

      // Unified Grim Ink-Comic Crescent Rim Accent on every melee cleave
      ctx.save();
      ctx.globalAlpha = alpha * 0.84;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.94 * momScale, -v.arc * 0.44, v.arc * 0.44);
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = isWide ? 5.0 : 4.0;
      ctx.stroke();
      ctx.strokeStyle = tags?.crimsonOverdrive ? '#FDE68A' : '#FB7185';
      ctx.lineWidth = isWide ? 2.4 : 1.8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (v.kind === 'vortex' && v.radius) {
    // RiftPulse: Painted Gravity-Indigo Void Shockwave Ring (+ Singularity Pull Vortex!)
    const isSingularity = Boolean(tags?.singularity);
    const scaleAnim = isSingularity ? 1.18 - prog * 0.52 : 0.62 + prog * 0.58;
    const rr = v.radius * vfxWorldToPx * scaleAnim;

    ctx.save();
    ctx.translate(sp.x, sp.y - 6);
    ctx.scale(1, ISO_PITCH);
    ctx.rotate((isSingularity ? -prog : prog) * 3.4);
    drawSpriteQuad(
      ctx,
      isSingularity ? 'keystones' : 'novas',
      isSingularity ? 3 : 2,
      -rr * 1.16,
      -rr * 1.16,
      rr * 2.32,
      rr * 2.32,
      alpha * 0.98,
    );
    if (isSingularity || tags?.mythicCapstone || tags?.orbitalResonance) {
      ctx.rotate(prog * 5.2);
      drawSpriteQuad(ctx, 'novas', 2, -rr * 1.05, -rr * 1.05, rr * 2.1, rr * 2.1, alpha * 0.64);
    }
    if (tags?.spellblade) {
      drawSpriteQuad(ctx, 'boosts', 1, -rr * 0.95, -rr * 0.95, rr * 1.9, rr * 1.9, alpha * 0.55);
    }
    // Rotating gothic runic astrolabe ring accent
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = isSingularity ? '#FDE68A' : '#C084FC';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (v.kind === 'ring' && v.radius) {
    // Expanding Painted Novas: EmberHex Detonation, Sanguine Pyre, Overclock Surge, Blight Nova, Echo Nova
    const rr = v.radius * vfxWorldToPx * (0.52 + prog * 0.68);
    ctx.save();
    ctx.translate(sp.x, sp.y - 6);
    ctx.scale(1, ISO_PITCH);

    if (v.skillKey === 'EmberHex' || tags?.sanguinePyre || tags?.molten) {
      ctx.rotate(prog * 1.5);
      drawSpriteQuad(ctx, 'novas', 1, -rr * 1.24, -rr * 1.24, rr * 2.48, rr * 2.48, alpha * 0.98);
      if (tags?.sanguinePyre || tags?.mythicCapstone) {
        ctx.rotate(-prog * 3.8);
        drawSpriteQuad(ctx, 'keystones', 2, -rr * 1.18, -rr * 1.18, rr * 2.36, rr * 2.36, alpha * 0.82);
      }
    } else if (v.skillKey === 'OverclockSurge' || tags?.spellblade) {
      ctx.rotate(prog * 2.2);
      drawSpriteQuad(ctx, 'boosts', 1, -rr * 1.18, -rr * 1.18, rr * 2.36, rr * 2.36, alpha * 0.96);
    } else if (v.skillKey === 'BlightOrb' || tags?.corrosive || tags?.venomEdge) {
      ctx.rotate(prog * 1.8);
      drawSpriteQuad(ctx, 'novas', 3, -rr * 1.18, -rr * 1.18, rr * 2.36, rr * 2.36, alpha * 0.95);
    } else {
      ctx.rotate(prog * 2.0);
      const drewComicNova = drawComicInkQuad(
        ctx,
        2,
        -rr * 1.18,
        -rr * 1.18,
        rr * 2.36,
        rr * 2.36,
        alpha * 0.95,
      );
      if (!drewComicNova) {
        drawSpriteQuad(ctx, 'novas', 2, -rr * 1.14, -rr * 1.14, rr * 2.28, rr * 2.28, alpha * 0.92);
      }
    }

    // Crisp gothic arcane crest ring with 4 cardinal diamond glyphs
    ctx.globalAlpha = alpha * 0.52;
    ctx.strokeStyle = v.color || '#C084FC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (v.kind === 'spike') {
    // FeedShard: Sky-piercing crimson telegraph beam + Descending Painted Obsidian Execution Monolith + Impact Flare
    const dropOffset = (1 - Math.min(1, prog * 3.8)) * 124;
    const scale = vfxWorldToPx / 29;
    const lanceL = 128 * scale;
    const lanceW = 66 * scale;

    // Dramatic vertical execution pillar flash from the sky (pre-baked linear gradient stamp)
    if (prog < 0.52) {
      const beamAlpha = (1 - prog / 0.52) * 0.62;
      const beamW = (22 + (1 - prog) * 14) * scale;
      const beamStamp = getOrBakeStamp('spike_beam');
      if (beamStamp) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, beamAlpha));
        ctx.drawImage(beamStamp, sp.x - beamW * 0.5, sp.y - 240 * scale, beamW, 244 * scale);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(sp.x, sp.y - 16 - dropOffset);
    ctx.rotate(Math.PI * 0.5);
    drawSpriteQuad(ctx, 'boosts', 0, -lanceL * 0.72, -lanceW * 0.5, lanceL, lanceW, alpha * 0.99);
    ctx.restore();

    if (prog > 0.18) {
      const flare = 86 * scale * (0.65 + prog * 0.62);
      drawSpriteQuad(ctx, 'boosts', 2, sp.x - flare * 0.5, sp.y - 10 - flare * 0.5, flare, flare, alpha * 0.94);
      drawSpriteQuad(ctx, 'novas', 1, sp.x - flare * 0.6, sp.y - 10 - flare * 0.5, flare * 1.2, flare, alpha * 0.62);
    }
  } else if (v.kind === 'burst') {
    // Painted High-Contrast Dark-Gothic Critical / Impact Starburst Flare + 4-Point Obsidian-Gold Cross
    const sz = (32 + prog * 30) * (vfxWorldToPx / 29);
    ctx.save();
    ctx.translate(sp.x, sp.y - 12);
    ctx.rotate((v.angle ?? 0) + prog * 0.6);
    drawSpriteQuad(ctx, 'boosts', 2, -sz * 0.5, -sz * 0.5, sz, sz, alpha * 0.96);
    ctx.globalAlpha = alpha * 0.78;
    ctx.fillStyle = '#FEF08A';
    const arm = sz * 0.44;
    const thin = sz * 0.065;
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.lineTo(thin, -thin);
    ctx.lineTo(arm, 0);
    ctx.lineTo(thin, thin);
    ctx.lineTo(0, arm);
    ctx.lineTo(-thin, thin);
    ctx.lineTo(-arm, 0);
    ctx.lineTo(-thin, -thin);
    ctx.closePath();
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'miter';
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  } else if (v.kind === 'edgeRift') {
    // Jagged-Edge Pack Incursion Rift: crackling crimson-violet dimensional tear pulsing at the map edge!
    const pulse = 0.85 + Math.sin(simTime * 11) * 0.14;
    const fadeIn = Math.min(1, prog * 4.5);
    const fadeOut = Math.min(1, alpha * 2.4);
    const rad = (v.radius ?? 2.3) * vfxWorldToPx * pulse;
    ctx.save();
    ctx.translate(sp.x, sp.y - 12);
    ctx.rotate(simTime * 1.3);
    drawSpriteQuad(ctx, 'boosts', 3, -rad * 1.1, -rad * 1.1, rad * 2.2, rad * 2.2, fadeIn * fadeOut * 0.98);
    ctx.rotate(-simTime * 2.4);
    drawSpriteQuad(ctx, 'novas', 2, -rad * 0.82, -rad * 0.82, rad * 1.64, rad * 1.64, fadeIn * fadeOut * 0.52);
    ctx.restore();
  }

  ctx.restore();
}
