/**
 * Unified Painted-Ink Gothic Arena Renderer (v2 Baked-Obstacle Maps)
 *
 * Streams bespoke hand-painted dark-comic gothic 16:9 arena illustrations with
 * environmental obstacles baked natively into the floor art (zero floating planter
 * or gurney sprites), composites subtle grounded atmospheric FX using offscreen-cached
 * radial glow sprites (zero per-frame createRadialGradient allocations), and renders
 * pixel-locked swirling purple extraction rifts masked strictly inside each level's
 * painted northern gothic archway / rebuilt gothic EXIT double doors.
 *
 * Memory Discipline:
 * - Only ONE arena map bitmap is held at a time (active track only).
 * - Previous arena bitmap and cached glow sprites are cleanly released on run exit / track switch.
 */

import {
  ExtractionArchSpec,
  HandcraftedLevelLayout,
  LevelObstacleSpec,
} from '../data/levelLayouts';

import feedKingArenaUrl from '../assets/images/arena_feed_king_clifftop_v2.jpg';
import fatefulArenaUrl from '../assets/images/arena_fateful_hospital_v2.jpg';

export type PaintedPropKey =
  | 'broken_planter_0'
  | 'broken_planter_1'
  | 'hospital_bed_0'
  | 'hospital_bed_1';

export interface ArenaDrawRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ARENA_URLS: Record<HandcraftedLevelLayout['renderMode'], string> = {
  painted_clifftop: feedKingArenaUrl,
  painted_hospital: fatefulArenaUrl,
};

let activeArenaMode: HandcraftedLevelLayout['renderMode'] | null = null;
let activeArenaImage: HTMLImageElement | null = null;
let activeArenaLoaded = false;

/**
 * Offscreen-cached 128x128 radial glow sprite bank.
 * Eliminates repeated ctx.createRadialGradient(...) allocations on every render frame.
 */
const GLOW_SPRITE_SIZE = 128;
const radialGlowCache = new Map<string, HTMLCanvasElement>();

function getCachedRadialGlow(
  key: string,
  stops: ReadonlyArray<readonly [number, string]>,
): HTMLCanvasElement | null {
  const existing = radialGlowCache.get(key);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = GLOW_SPRITE_SIZE;
  canvas.height = GLOW_SPRITE_SIZE;
  const gctx = canvas.getContext('2d');
  if (!gctx) return null;

  const half = GLOW_SPRITE_SIZE * 0.5;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);

  radialGlowCache.set(key, canvas);
  return canvas;
}

function drawCachedGlow(
  ctx: CanvasRenderingContext2D,
  key: string,
  stops: ReadonlyArray<readonly [number, string]>,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 1,
): void {
  if (alpha <= 0.002 || rx <= 0.5 || ry <= 0.5) return;
  const sprite = getCachedRadialGlow(key, stops);
  if (!sprite) return;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * alpha;
  ctx.drawImage(sprite, cx - rx, cy - ry, rx * 2, ry * 2);
  ctx.globalAlpha = prevAlpha;
}

// Reusable glow stop profiles (created once offscreen, drawn via drawImage every frame)
const GLOW_TORCH_AMBER: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(254, 215, 110, 0.92)'],
  [0.38, 'rgba(249, 115, 22, 0.42)'],
  [0.75, 'rgba(194, 65, 12, 0.12)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_SCONCE_BLOOD_AMBER: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(253, 186, 116, 0.88)'],
  [0.36, 'rgba(234, 88, 12, 0.44)'],
  [0.72, 'rgba(185, 28, 28, 0.16)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_ARCANE_PURPLE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(216, 180, 254, 0.85)'],
  [0.45, 'rgba(147, 51, 234, 0.42)'],
  [0.8, 'rgba(88, 28, 135, 0.12)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_MRI_CYAN_VIOLET: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(165, 243, 252, 0.85)'],
  [0.38, 'rgba(56, 189, 248, 0.46)'],
  [0.7, 'rgba(168, 85, 247, 0.24)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_COOL_CYAN: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(165, 243, 252, 0.85)'],
  [0.48, 'rgba(56, 189, 248, 0.34)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_STORM_LIGHTNING: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(224, 231, 255, 0.92)'],
  [0.45, 'rgba(165, 180, 252, 0.44)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_PORTAL_CORE_PURPLE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(250, 240, 255, 0.98)'],
  [0.28, 'rgba(192, 132, 252, 0.92)'],
  [0.62, 'rgba(88, 28, 135, 0.88)'],
  [1, 'rgba(15, 10, 32, 0.96)'],
];

const GLOW_PORTAL_SPILL_PURPLE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(192, 132, 252, 0.82)'],
  [0.52, 'rgba(99, 102, 241, 0.34)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

/**
 * Loads ONLY the active track's painted-ink arena illustration.
 * Automatically disposes any previously loaded track arena map.
 */
export function preparePaintedArena(layout: HandcraftedLevelLayout): void {
  if (activeArenaMode === layout.renderMode && activeArenaImage) {
    return;
  }
  disposePaintedArenaAssets();
  if (typeof Image === 'undefined') return;

  const mode = layout.renderMode;
  activeArenaMode = mode;
  activeArenaLoaded = false;

  const img = new Image();
  img.onload = () => {
    if (activeArenaMode !== mode) {
      img.src = '';
      return;
    }
    activeArenaLoaded = true;
  };
  img.onerror = () => {
    if (activeArenaMode === mode) {
      activeArenaLoaded = false;
    }
  };
  img.src = ARENA_URLS[mode];
  activeArenaImage = img;
}

/**
 * Releases the active painted arena bitmap and cached offscreen glow sprites on run exit
 * so returning to Sanctuary stays lean.
 */
export function disposePaintedArenaAssets(): void {
  if (activeArenaImage) {
    activeArenaImage.onload = null;
    activeArenaImage.onerror = null;
    activeArenaImage.src = '';
  }
  activeArenaImage = null;
  activeArenaMode = null;
  activeArenaLoaded = false;
  radialGlowCache.clear();
}

/**
 * Draws the full-bleed painted-ink gothic battleground painting.
 * Falls back cleanly to a subtle dark gothic floor wash during the brief initial decode.
 */
export function drawPaintedArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: HandcraftedLevelLayout,
  rect: ArenaDrawRect,
): void {
  if (activeArenaMode !== layout.renderMode) {
    preparePaintedArena(layout);
  }
  if (activeArenaImage && activeArenaLoaded && activeArenaImage.naturalWidth > 0) {
    ctx.drawImage(activeArenaImage, rect.x, rect.y, rect.w, rect.h);
    return;
  }

  // Smooth obsidian fallback while painting decodes (first ~40ms only)
  ctx.fillStyle = layout.abyssOuterColor;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  drawCachedGlow(
    ctx,
    `fallback_${layout.renderMode}`,
    [
      [0, layout.abyssInnerColor],
      [1, 'rgba(0, 0, 0, 0)'],
    ],
    rect.x + rect.w * 0.5,
    rect.y + rect.h * 0.5,
    rect.w * 0.52,
    rect.h * 0.52,
    0.9,
  );
}

/**
 * Live grounded atmospheric lighting & environmental FX anchored strictly to painted v2 features:
 * - Feed King (Sunken Ossuary & Black-Water Causeway):
 *     Subtle dark water shimmer along the black-water creek + 6 painted torches with embers + archway aura
 * - Fateful (Fractured Midnight Trauma Ward):
 *     Faint cyan/violet static crack shimmer over the collapsed MRI pit + blood-amber EXIT sconces +
 *     nurses' station CRT glow + distant storm window lightning + SW ambulance bay rain sheen
 */
export function drawPaintedArenaDynamicOverlay(
  ctx: CanvasRenderingContext2D,
  layout: HandcraftedLevelLayout,
  rect: ArenaDrawRect,
  simTime: number,
  beatWave: number,
): void {
  const uv = (u: number, v: number) => ({
    x: rect.x + u * rect.w,
    y: rect.y + v * rect.h,
  });

  if (layout.renderMode === 'painted_clifftop') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Subtle dark water shimmer along the baked-in Black-Water Creek (center + west/east bends)
    ctx.lineCap = 'round';
    const creekRipples: ReadonlyArray<readonly [number, number, number, number]> = [
      [0.42, 0.535, 0.045, 0.0],
      [0.48, 0.555, 0.055, 1.3],
      [0.55, 0.575, 0.052, 2.5],
      [0.6, 0.545, 0.038, 3.8],
      [0.268, 0.395, 0.028, 1.9],
      [0.742, 0.402, 0.028, 4.4],
    ];
    for (const [ru, rv, rLen, phase] of creekRipples) {
      const wave = 0.5 + 0.5 * Math.sin(simTime * 2.1 + phase);
      const driftX = Math.sin(simTime * 0.9 + phase) * rect.w * 0.006;
      const driftY = Math.cos(simTime * 1.15 + phase) * rect.h * 0.003;
      const rp = uv(ru, rv);
      const halfSpan = rect.w * rLen * 0.5;
      ctx.strokeStyle = `rgba(165, 180, 252, ${(0.055 + wave * 0.085).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.1, rect.w * 0.0014);
      ctx.beginPath();
      ctx.moveTo(rp.x - halfSpan + driftX, rp.y + driftY);
      ctx.quadraticCurveTo(
        rp.x + driftX,
        rp.y - rect.h * 0.004 + driftY,
        rp.x + halfSpan + driftX,
        rp.y + driftY,
      );
      ctx.stroke();
    }

    // Soft moonlit arcane sheen over the center creek trough
    const creekMid = uv(0.51, 0.55);
    drawCachedGlow(
      ctx,
      'arcane_purple',
      GLOW_ARCANE_PURPLE,
      creekMid.x,
      creekMid.y,
      rect.w * 0.11,
      rect.h * 0.055,
      0.08 + beatWave * 0.04,
    );

    // 2. Subtle purple ambient threshold aura spilling from the northern gothic archway
    const archAura = uv(0.5, 0.215);
    drawCachedGlow(
      ctx,
      'arcane_purple',
      GLOW_ARCANE_PURPLE,
      archAura.x,
      archAura.y,
      rect.w * 0.072,
      rect.h * 0.055,
      0.16 + beatWave * 0.08,
    );

    // 3. Six painted v2 wall & parapet torches with flickering warm pools + drifting embers
    const torches: ReadonlyArray<readonly [number, number, number]> = [
      [0.37, 0.172, 0.0],
      [0.629, 0.172, 1.4],
      [0.098, 0.402, 2.7],
      [0.884, 0.422, 4.1],
      [0.39, 0.865, 5.2],
      [0.608, 0.865, 3.3],
    ];
    for (const [tu, tv, phase] of torches) {
      const tp = uv(tu, tv);
      const flick =
        0.88 + 0.12 * Math.sin(simTime * 11.4 + phase) * Math.cos(simTime * 6.3 + phase);
      const glowR = rect.w * 0.052 * flick;
      drawCachedGlow(ctx, 'torch_amber', GLOW_TORCH_AMBER, tp.x, tp.y, glowR, glowR, 0.36 * flick);

      // Tiny rising embers off each torch
      for (let e = 0; e < 2; e += 1) {
        const t = (simTime * 0.58 + phase + e * 0.47) % 1;
        const ex = tp.x + Math.sin(t * 7.2 + phase + e) * (rect.w * 0.006);
        const ey = tp.y - t * (rect.h * 0.04);
        ctx.fillStyle = `rgba(253, 186, 116, ${((1 - t) * 0.62).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(1.0, rect.w * 0.0013 * (1 - t * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return;
  }

  // FATEFUL — FRACTURED MIDNIGHT TRAUMA WARD (v2)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Faint cyan/violet static crack shimmer over the West Collapsed MRI Hazard Crater
  const mriCenter = uv(0.215, 0.445);
  const mriPulse = 0.72 + 0.28 * Math.sin(simTime * 4.8) * Math.cos(simTime * 2.1);
  drawCachedGlow(
    ctx,
    'mri_cyan_violet',
    GLOW_MRI_CYAN_VIOLET,
    mriCenter.x,
    mriCenter.y,
    rect.w * 0.072 * (0.94 + 0.06 * mriPulse),
    rect.h * 0.076 * (0.94 + 0.06 * mriPulse),
    0.24 * mriPulse + beatWave * 0.07,
  );

  // Subtle animated cyan/violet static arcs tracing the fractured MRI crater fissures
  ctx.lineCap = 'round';
  const staticSparks: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [0.185, 0.435, 0.222, 0.452, 0.0],
    [0.212, 0.468, 0.248, 0.442, 1.7],
    [0.195, 0.415, 0.232, 0.428, 3.4],
  ];
  for (const [u1, v1, u2, v2, phase] of staticSparks) {
    const sparkWave = Math.sin(simTime * 13.5 + phase) * Math.cos(simTime * 5.7 + phase * 1.9);
    if (sparkWave > 0.22) {
      const p1 = uv(u1, v1);
      const p2 = uv(u2, v2);
      const midX = (p1.x + p2.x) * 0.5 + Math.sin(simTime * 31 + phase) * rect.w * 0.004;
      const midY = (p1.y + p2.y) * 0.5 + Math.cos(simTime * 27 + phase) * rect.h * 0.005;
      const sparkAlpha = Math.min(0.55, (sparkWave - 0.22) * 0.72);
      ctx.strokeStyle =
        phase > 2.5
          ? `rgba(192, 132, 252, ${sparkAlpha.toFixed(3)})`
          : `rgba(125, 211, 252, ${sparkAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.1, rect.w * 0.0014);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(midX, midY);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  }

  // 2. Two blood-amber gothic EXIT doorway sconces flanking the rebuilt double doors
  const sconces: ReadonlyArray<readonly [number, number, number]> = [
    [0.405, 0.155, 0.5],
    [0.607, 0.155, 2.3],
  ];
  for (const [su, sv, ph] of sconces) {
    const sp = uv(su, sv);
    const flick = 0.88 + 0.12 * Math.sin(simTime * 9.8 + ph) * Math.cos(simTime * 5.1 + ph);
    const sr = rect.w * 0.056 * flick;
    drawCachedGlow(
      ctx,
      'sconce_blood_amber',
      GLOW_SCONCE_BLOOD_AMBER,
      sp.x,
      sp.y,
      sr,
      sr,
      0.34 * flick,
    );
  }

  // 3. Central Octagonal Nurses' Station subtle cyan monitor glow
  const monitors: ReadonlyArray<readonly [number, number, number]> = [
    [0.454, 0.405, 0.8],
    [0.548, 0.405, 2.6],
  ];
  for (const [mu, mv, ph] of monitors) {
    const mp = uv(mu, mv);
    const hum = 0.85 + 0.15 * Math.sin(simTime * 6.4 + ph);
    drawCachedGlow(
      ctx,
      'cool_cyan',
      GLOW_COOL_CYAN,
      mp.x,
      mp.y,
      rect.w * 0.032,
      rect.h * 0.034,
      0.16 * hum,
    );
  }

  // 4. Subtle cool rain-puddle shimmer in the SW shattered ambulance bay
  const bayPool = uv(0.225, 0.785);
  drawCachedGlow(
    ctx,
    'cool_cyan',
    GLOW_COOL_CYAN,
    bayPool.x,
    bayPool.y,
    rect.w * 0.095,
    rect.h * 0.068,
    0.09 + beatWave * 0.04,
  );

  // 5. Occasional distant midnight thunderstorm lightning flash in upper storm windows
  const stormWave =
    Math.sin(simTime * 0.85) * Math.sin(simTime * 3.7) * Math.sin(simTime * 11.3);
  if (stormWave > 0.72) {
    const boltAlpha = Math.min(0.28, (stormWave - 0.72) * 0.92);
    const winPos = Math.sin(simTime * 0.4) >= 0 ? uv(0.816, 0.185) : uv(0.188, 0.185);
    drawCachedGlow(
      ctx,
      'storm_lightning',
      GLOW_STORM_LIGHTNING,
      winPos.x,
      winPos.y,
      rect.w * 0.18,
      rect.h * 0.18,
      boltAlpha,
    );
  }

  ctx.restore();
}

/**
 * Compatibility hook for Y-sorted obstacle rendering.
 *
 * In v2 bespoke arenas, all environmental obstacles (black-water creek, stone well,
 * octagonal nurses' station, collapsed MRI pit, triage barricade, SW bay walls) are
 * baked directly into the painted floor art with native boundary intersections.
 * Intentionally a no-op so zero floating planter/gurney sprites or shadows are drawn on top.
 */
export function drawPaintedDepthObstacle(
  _ctx: CanvasRenderingContext2D,
  _ob: LevelObstacleSpec,
  _toScreen: (wx: number, wy: number) => { x: number; y: number },
  _worldPx: number,
): void {
  // Baked-in environmental obstacles require no secondary floating prop layer.
}

/**
 * Pixel-locked Architectural Extraction Portal Renderer
 *
 * Strictly masks the active 50% swirling purple extraction rift INSIDE each v2 painting's
 * real architectural opening:
 * - Feed King ('stone_arch'): pointed gothic archway clip matching arena_feed_king_clifftop_v2.jpg
 * - Fateful ('er_doors'): rebuilt gothic steel-and-stone EXIT double doors clip with subtle
 *   dark door-seam & iron strap silhouette matching arena_fateful_hospital_v2.jpg
 */
export function drawArchitecturalExtractionPortal(
  ctx: CanvasRenderingContext2D,
  arch: ExtractionArchSpec,
  arenaRect: ArenaDrawRect,
  active: boolean,
  charge: number,
  simTime: number,
  beatWave: number,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
): void {
  const leftX = arenaRect.x + arch.uMin * arenaRect.w;
  const rightX = arenaRect.x + arch.uMax * arenaRect.w;
  const topY = arenaRect.y + arch.vTop * arenaRect.h;
  const botY = arenaRect.y + arch.vBottom * arenaRect.h;
  const openW = rightX - leftX;
  const openH = botY - topY;
  const centerX = (leftX + rightX) * 0.5;
  const centerY = (topY + botY) * 0.5;

  const isStoneArch = arch.kind === 'stone_arch';
  const primaryHex = '#C084FC';
  const secondaryHex = '#38BDF8';

  const traceAperturePath = () => {
    ctx.beginPath();
    if (isStoneArch) {
      // Pointed gothic stone archway clip matching arena_feed_king_clifftop_v2.jpg
      const springY = topY + openH * 0.44;
      ctx.moveTo(leftX, botY);
      ctx.lineTo(leftX, springY);
      ctx.quadraticCurveTo(leftX + openW * 0.05, topY + openH * 0.12, centerX, topY);
      ctx.quadraticCurveTo(rightX - openW * 0.05, topY + openH * 0.12, rightX, springY);
      ctx.lineTo(rightX, botY);
      ctx.closePath();
    } else {
      // Rebuilt gothic steel-and-stone double EXIT doors clip matching arena_fateful_hospital_v2.jpg
      ctx.rect(leftX, topY, openW, openH);
    }
  };

  // Dormant state before 50% milestone: whisper-subtle architectural shimmer only
  if (!active) {
    ctx.save();
    traceAperturePath();
    ctx.clip();
    drawCachedGlow(
      ctx,
      'arcane_purple',
      GLOW_ARCANE_PURPLE,
      centerX,
      botY - openH * 0.25,
      openW * 0.72,
      openH * 0.62,
      0.16 + beatWave * 0.05,
    );
    ctx.restore();
    return;
  }

  // ACTIVE 50% SWIRLING PURPLE EXTRACTION RIFT — STRICTLY MASKED INSIDE THE PAINTED OPENING
  ctx.save();

  // 1. Threshold purple-violet light spill cast forward onto the courtyard flagstones / ward tiles
  const spillW = openW * 1.65;
  const spillH = openH * 0.62;
  drawCachedGlow(
    ctx,
    'portal_spill_purple',
    GLOW_PORTAL_SPILL_PURPLE,
    centerX,
    botY + spillH * 0.24,
    spillW * 0.65,
    spillH * 0.58,
    0.46 + beatWave * 0.15,
  );

  // 2. Masked Swirling Purple Energy Rift strictly inside the archway / gothic double doors
  ctx.save();
  traceAperturePath();
  ctx.clip();

  // Deep arcane abyss core fill (cached offscreen radial glow)
  ctx.fillStyle = 'rgba(15, 10, 32, 0.94)';
  ctx.fillRect(leftX, topY, openW, openH);
  const coreR = Math.max(openW, openH) * 0.74;
  drawCachedGlow(
    ctx,
    'portal_core_purple',
    GLOW_PORTAL_CORE_PURPLE,
    centerX,
    centerY,
    coreR,
    coreR,
    0.96,
  );

  // Rotating concentric spiral purple-violet & cyan energy ribbons strictly inside the aperture
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.globalCompositeOperation = 'lighter';
  const maxR = Math.max(openW, openH) * 0.58;
  for (let i = 0; i < 4; i += 1) {
    const rot = simTime * (1.8 + i * 0.55) * (i % 2 === 0 ? 1 : -1) + i * 1.4;
    const rx = maxR * (0.28 + i * 0.17);
    const ry = rx * (isStoneArch ? 1.38 : 1.05);
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(233, 213, 255, 0.62)' : 'rgba(168, 85, 247, 0.58)';
    ctx.lineWidth = Math.max(1.5, openW * 0.032);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, rot * 0.15, rot, rot + Math.PI * 1.25);
    ctx.stroke();
  }

  // Rising luminous motes trapped inside the portal plane
  for (let m = 0; m < 10; m += 1) {
    const t = (simTime * 0.55 + m * 0.19) % 1;
    const mx = Math.sin(m * 2.3 + simTime * 2.2) * openW * 0.34;
    const my = openH * 0.48 - t * openH * 0.96;
    ctx.fillStyle = `rgba(245, 232, 255, ${((1 - Math.abs(t - 0.5) * 2) * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(1.2, openW * 0.022), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // For Fateful rebuilt gothic double doors: subtle dark wrought-iron center seam & crossbars
  // so the swirling purple breach radiates naturally THROUGH the real painted doors
  if (!isStoneArch) {
    ctx.strokeStyle = 'rgba(10, 12, 22, 0.72)';
    ctx.lineWidth = Math.max(2, openW * 0.03);
    ctx.beginPath();
    ctx.moveTo(centerX, topY);
    ctx.lineTo(centerX, botY);
    ctx.moveTo(leftX, topY + openH * 0.36);
    ctx.lineTo(rightX, topY + openH * 0.36);
    ctx.moveTo(leftX, topY + openH * 0.68);
    ctx.lineTo(rightX, topY + openH * 0.68);
    ctx.stroke();
  }

  // Inner luminous rim edge hugging the gothic stone jamb / steel door frame
  traceAperturePath();
  ctx.strokeStyle = 'rgba(233, 213, 255, 0.80)';
  ctx.lineWidth = Math.max(2, openW * 0.036);
  ctx.stroke();
  ctx.restore();

  // 3. Walkable Threshold Extraction Channel Pad directly in front of the archway / doors
  const trig = toScreen(arch.triggerX, arch.triggerY);
  const padRx = 2.65 * worldPx;
  const padRy = padRx * 0.58;

  ctx.save();
  drawCachedGlow(
    ctx,
    'arcane_purple',
    GLOW_ARCANE_PURPLE,
    trig.x,
    trig.y,
    padRx,
    padRy,
    0.34 + charge * 0.42,
  );

  // Rotating dashed threshold sigil
  ctx.strokeStyle = charge > 0.02 ? '#FEF08A' : primaryHex;
  ctx.lineWidth = charge > 0.02 ? 2.8 : 1.8;
  ctx.setLineDash([9, 6]);
  ctx.lineDashOffset = -simTime * 28;
  ctx.beginPath();
  ctx.ellipse(trig.x, trig.y, padRx * 0.86, padRy * 0.86, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Active stand-to-extract progress arc
  if (charge > 0.01) {
    ctx.beginPath();
    ctx.ellipse(
      trig.x,
      trig.y,
      padRx * 0.78,
      padRy * 0.78,
      0,
      -Math.PI / 2,
      -Math.PI / 2 + Math.min(1, charge) * Math.PI * 2,
    );
    ctx.strokeStyle = secondaryHex;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Crisp Cinzel threshold cue
  ctx.font = '700 11px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(4, 3, 10, 0.96)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = charge > 0.01 ? '#FEF08A' : '#F5D0FE';
  ctx.fillText(
    charge > 0.01
      ? `EXTRACTING · ${Math.round(charge * 100)}%`
      : `${arch.label.toUpperCase()} OPEN`,
    trig.x,
    trig.y + padRy + 15,
  );
  ctx.restore();

  ctx.restore();
}
