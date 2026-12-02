/**
 * Unified Painted-Ink Gothic Arena & Depth Prop Renderer
 *
 * Streams bespoke hand-painted dark-comic gothic arena illustrations style-matched
 * to the Startup Splash and Clifftop Sanctuary, slices & white-keys matching Y-sorted
 * painted-ink depth props (broken stone planters & hospital gurneys), and composites
 * live atmospheric lighting + pixel-locked architectural extraction portals strictly
 * masked inside each level's real painted stone archway / EXIT double doors.
 *
 * Memory Discipline:
 * - Only ONE arena map bitmap is held at a time (active track only).
 * - Previous arena bitmap is immediately released on run stop / track switch.
 * - Raw prop sheet image is released immediately after quadrant extraction.
 */

import {
  ExtractionArchSpec,
  HandcraftedLevelLayout,
  LevelObstacleSpec,
} from '../data/levelLayouts';
import { extractKeyedSpriteCell } from './SpriteKeyer';

import feedKingArenaUrl from '../assets/images/arena_feed_king_clifftop_1796244382064.jpg';
import fatefulArenaUrl from '../assets/images/arena_fateful_hospital_1796244381817.jpg';
import depthPropsSheetUrl from '../assets/images/arena_depth_props_sheet_1796244382500.jpg';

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

const propSprites: Partial<Record<PaintedPropKey, HTMLCanvasElement>> = {};
let propsLoading = false;
let propsReady = false;

/**
 * Applies a subtle biome ambient grade to a sliced prop canvas so its shadows
 * and highlights sit naturally inside the painted battleground lighting.
 */
function harmonizePropToBiome(
  canvas: HTMLCanvasElement,
  kind: 'planter' | 'gurney',
): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  if (kind === 'planter') {
    // Cool moonlit twilight cast from above + warm hearthstone edge balance matching Feed King
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, 'rgba(130, 148, 212, 0.14)');
    grad.addColorStop(0.55, 'rgba(30, 26, 56, 0.10)');
    grad.addColorStop(1, 'rgba(12, 10, 24, 0.24)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    // Cold clinical slate-teal overhead cast + moody crimson-noir shadow depth matching Fateful
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, 'rgba(104, 176, 198, 0.16)');
    grad.addColorStop(0.55, 'rgba(18, 34, 46, 0.14)');
    grad.addColorStop(1, 'rgba(10, 14, 24, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.restore();
  return canvas;
}

function ensureDepthPropsLoaded(): void {
  if (propsReady || propsLoading || typeof Image === 'undefined') return;
  propsLoading = true;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const specs: Array<{ key: PaintedPropKey; col: number; row: number; kind: 'planter' | 'gurney' }> = [
      { key: 'broken_planter_0', col: 0, row: 0, kind: 'planter' },
      { key: 'broken_planter_1', col: 1, row: 0, kind: 'planter' },
      { key: 'hospital_bed_0', col: 0, row: 1, kind: 'gurney' },
      { key: 'hospital_bed_1', col: 1, row: 1, kind: 'gurney' },
    ];
    for (const s of specs) {
      const sliced = extractKeyedSpriteCell(
        img,
        2,
        2,
        s.col,
        s.row,
        228,
        false,
        360,
        'white',
        'all',
      );
      if (sliced) {
        propSprites[s.key] = harmonizePropToBiome(sliced, s.kind);
      }
    }
    propsReady = true;
    propsLoading = false;
    // Release raw source image immediately after slicing to keep heap lean
    img.onload = null;
    img.onerror = null;
    img.src = '';
  };
  img.onerror = () => {
    propsLoading = false;
    img.onload = null;
    img.onerror = null;
  };
  img.src = depthPropsSheetUrl;
}

/**
 * Loads ONLY the active track's painted-ink arena illustration and prepares depth props.
 * Automatically disposes any previously loaded track arena map.
 */
export function preparePaintedArena(layout: HandcraftedLevelLayout): void {
  ensureDepthPropsLoaded();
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
 * Releases the active painted arena bitmap on run exit so returning to Sanctuary stays lean.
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
  const g = ctx.createRadialGradient(
    rect.x + rect.w * 0.5,
    rect.y + rect.h * 0.5,
    rect.w * 0.06,
    rect.x + rect.w * 0.5,
    rect.y + rect.h * 0.5,
    rect.w * 0.58,
  );
  g.addColorStop(0, layout.abyssInnerColor);
  g.addColorStop(1, layout.abyssOuterColor);
  ctx.fillStyle = g;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
}

/**
 * Live painted-ink atmospheric lighting overlay anchored strictly to features in each painting:
 * - Feed King: 4 flickering wrought-iron corner braziers with drifting embers + subtle etched floor seal pulse
 * - Fateful: 6 crimson ER wall sconces + ambulance bay red/blue strobe + distant storm lightning in cracked windows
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
    // 1. Etched purple arcane courtyard centerpiece subtle breathing pulse
    const seal = uv(0.5, 0.525);
    const sealR = rect.w * 0.088;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sealGrad = ctx.createRadialGradient(seal.x, seal.y, sealR * 0.08, seal.x, seal.y, sealR);
    sealGrad.addColorStop(0, `rgba(192, 132, 252, ${(0.08 + beatWave * 0.06).toFixed(3)})`);
    sealGrad.addColorStop(0.65, `rgba(124, 58, 237, ${(0.05 + beatWave * 0.04).toFixed(3)})`);
    sealGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.ellipse(seal.x, seal.y, sealR, sealR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Four painted corner fire braziers: warm flickering torchlight pools + rising sparks
    const braziers: Array<[number, number, number]> = [
      [0.289, 0.303, 0.0],
      [0.722, 0.303, 1.9],
      [0.234, 0.724, 3.7],
      [0.772, 0.728, 5.1],
    ];
    for (const [bu, bv, phase] of braziers) {
      const bp = uv(bu, bv);
      const flick = 0.88 + 0.12 * Math.sin(simTime * 11.4 + phase) * Math.cos(simTime * 6.3 + phase);
      const glowR = rect.w * 0.068 * flick;
      const fg = ctx.createRadialGradient(bp.x, bp.y, 2, bp.x, bp.y, glowR);
      fg.addColorStop(0, 'rgba(254, 215, 110, 0.34)');
      fg.addColorStop(0.42, 'rgba(249, 115, 22, 0.14)');
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Tiny drifting embers rising off each brazier
      for (let e = 0; e < 3; e += 1) {
        const t = (simTime * 0.62 + phase + e * 0.33) % 1;
        const ex = bp.x + Math.sin(t * 7 + phase + e) * (rect.w * 0.008);
        const ey = bp.y - t * (rect.h * 0.048);
        ctx.fillStyle = `rgba(253, 186, 116, ${((1 - t) * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(1.1, rect.w * 0.0014 * (1 - t * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // FATEFUL — STORMY NIGHT EMERGENCY ROOM WARD
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Six painted crimson ER wall sconces subtle warm pulse
  const sconces: Array<[number, number, number]> = [
    [0.384, 0.168, 0.4],
    [0.616, 0.168, 1.8],
    [0.242, 0.258, 3.1],
    [0.758, 0.258, 4.5],
    [0.181, 0.544, 2.2],
    [0.802, 0.480, 5.4],
  ];
  for (const [su, sv, ph] of sconces) {
    const sp = uv(su, sv);
    const pulse = 0.85 + 0.15 * Math.sin(simTime * 4.2 + ph);
    const sr = rect.w * 0.048 * pulse;
    const sg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sr);
    sg.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
    sg.addColorStop(0.55, 'rgba(225, 29, 72, 0.08)');
    sg.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Ambulance bay red/blue strobe bleed at bottom-right painted ambulance corner
  const ambRed = Math.sin(simTime * 7.2) > 0;
  const ambPos = uv(0.955, 0.905);
  const ambR = rect.w * 0.13;
  const ambGrad = ctx.createRadialGradient(ambPos.x, ambPos.y, 4, ambPos.x, ambPos.y, ambR);
  ambGrad.addColorStop(0, ambRed ? 'rgba(244, 63, 94, 0.28)' : 'rgba(56, 189, 248, 0.30)');
  ambGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ambGrad;
  ctx.beginPath();
  ctx.arc(ambPos.x, ambPos.y, ambR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Occasional distant midnight thunderstorm lightning flash in upper storm windows
  const stormWave = Math.sin(simTime * 0.85) * Math.sin(simTime * 3.7) * Math.sin(simTime * 11.3);
  if (stormWave > 0.72) {
    const boltAlpha = Math.min(0.24, (stormWave - 0.72) * 0.85);
    const winPos = Math.sin(simTime * 0.4) >= 0 ? uv(0.92, 0.12) : uv(0.08, 0.12);
    const lg = ctx.createRadialGradient(winPos.x, winPos.y, 8, winPos.x, winPos.y, rect.w * 0.22);
    lg.addColorStop(0, `rgba(216, 180, 254, ${boltAlpha.toFixed(3)})`);
    lg.addColorStop(0.55, `rgba(129, 140, 248, ${(boltAlpha * 0.45).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(winPos.x, winPos.y, rect.w * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Subtle central fluorescent overhead light pool synced lightly with track tempo
  const centerPool = uv(0.5, 0.56);
  const poolR = rect.w * 0.22;
  const cg = ctx.createRadialGradient(centerPool.x, centerPool.y, 12, centerPool.x, centerPool.y, poolR);
  cg.addColorStop(0, `rgba(165, 243, 252, ${(0.045 + beatWave * 0.025).toFixed(3)})`);
  cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(centerPool.x, centerPool.y, poolR, poolR * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a Y-sorted painted-ink depth obstacle (broken mossy stone planter or weathered ER gurney bed)
 * directly from the white-keyed painted prop sheet with a grounded ambient contact shadow.
 */
export function drawPaintedDepthObstacle(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
): void {
  ensureDepthPropsLoaded();
  const base = toScreen(ob.x, ob.y);
  const footRx = ob.halfW * worldPx * 1.08;
  const footRy = ob.halfH * worldPx * 0.82 * 1.12;

  ctx.save();

  // 1. Grounded elliptical contact shadow so the prop sits physically on the painted floor
  const shadowGrad = ctx.createRadialGradient(
    base.x,
    base.y + footRy * 0.16,
    footRx * 0.18,
    base.x,
    base.y + footRy * 0.16,
    footRx * 1.16,
  );
  shadowGrad.addColorStop(0, 'rgba(4, 4, 12, 0.64)');
  shadowGrad.addColorStop(0.68, 'rgba(4, 4, 12, 0.30)');
  shadowGrad.addColorStop(1, 'rgba(4, 4, 12, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y + footRy * 0.16, footRx * 1.16, footRy * 1.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Painted-ink depth prop sprite
  const variant: 0 | 1 = ob.variant ?? 0;
  const key: PaintedPropKey =
    ob.kind === 'broken_planter'
      ? variant === 0
        ? 'broken_planter_0'
        : 'broken_planter_1'
      : variant === 0
        ? 'hospital_bed_0'
        : 'hospital_bed_1';

  const sprite = propSprites[key];
  if (sprite && sprite.width > 0 && sprite.height > 0) {
    const aspect = sprite.width / sprite.height;
    // Scale cleanly to match the exact collision footprint + isometric height proportion
    const targetW =
      ob.kind === 'broken_planter' ? ob.halfW * 2.28 * worldPx : ob.halfW * 2.38 * worldPx;
    const drawW = Math.round(targetW);
    const drawH = Math.round(drawW / aspect);
    // Anchor bottom-center of the isometric prop cleanly onto its ground footprint
    const anchorOffsetY = ob.kind === 'broken_planter' ? drawH * 0.72 : drawH * 0.76;

    ctx.translate(base.x, base.y);
    if (ob.flipX) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -drawW * 0.5, -anchorOffsetY, drawW, drawH);
  } else {
    // Minimal dark-ink placeholder silhouette only during the brief initial decode
    ctx.fillStyle = ob.kind === 'broken_planter' ? 'rgba(34, 38, 52, 0.85)' : 'rgba(28, 44, 54, 0.85)';
    ctx.strokeStyle = '#090A12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(
      base.x - ob.halfW * worldPx,
      base.y - ob.halfH * worldPx * 0.82,
      ob.halfW * 2 * worldPx,
      ob.halfH * 2 * worldPx * 0.82,
      8,
    );
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Pixel-locked Architectural Extraction Portal Renderer
 *
 * Strictly masks the active 50% extraction vortex INSIDE the exact painted architectural opening:
 * - Feed King ('stone_arch'): clipped to a pointed gothic arch path matching the painted stone jambs
 * - Fateful ('er_doors'): clipped to the recessed steel-and-wired-glass double EXIT doors with
 *   subtle illuminated door-seam mullions and emerald-cyan floor spill onto the checkered tiles.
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
  const primaryHex = isStoneArch ? '#C084FC' : '#4ADE80';
  const secondaryHex = '#38BDF8';

  const traceAperturePath = () => {
    ctx.beginPath();
    if (isStoneArch) {
      // Pointed gothic stone archway clip matching arena_feed_king_clifftop_1796244382064.jpg
      const springY = topY + openH * 0.44;
      ctx.moveTo(leftX, botY);
      ctx.lineTo(leftX, springY);
      ctx.quadraticCurveTo(leftX + openW * 0.04, topY + openH * 0.14, centerX, topY);
      ctx.quadraticCurveTo(rightX - openW * 0.04, topY + openH * 0.14, rightX, springY);
      ctx.lineTo(rightX, botY);
      ctx.closePath();
    } else {
      // Recessed double emergency doors clip matching arena_fateful_hospital_1796244381817.jpg
      ctx.rect(leftX, topY, openW, openH);
    }
  };

  // Dormant state before 50% milestone: whisper-subtle architectural shimmer only (no distracting ring)
  if (!active) {
    ctx.save();
    traceAperturePath();
    ctx.clip();
    const dormantG = ctx.createLinearGradient(centerX, topY, centerX, botY);
    dormantG.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dormantG.addColorStop(
      0.7,
      isStoneArch ? 'rgba(139, 92, 246, 0.07)' : 'rgba(56, 189, 248, 0.06)',
    );
    dormantG.addColorStop(
      1,
      isStoneArch ? 'rgba(192, 132, 252, 0.12)' : 'rgba(74, 222, 128, 0.11)',
    );
    ctx.fillStyle = dormantG;
    ctx.fillRect(leftX, topY, openW, openH);
    ctx.restore();
    return;
  }

  // ACTIVE 50% EXTRACTION RIFT — STRICTLY MASKED INSIDE THE REAL PAINTED ARCHWAY / EXIT DOORS
  ctx.save();

  // 1. Threshold light spill cast forward onto the courtyard flagstones / checkered ER floor
  const spillW = openW * 1.65;
  const spillH = openH * 0.62;
  const floorSpill = ctx.createRadialGradient(
    centerX,
    botY + spillH * 0.18,
    4,
    centerX,
    botY + spillH * 0.25,
    spillW * 0.65,
  );
  if (isStoneArch) {
    floorSpill.addColorStop(0, `rgba(192, 132, 252, ${(0.34 + beatWave * 0.12).toFixed(2)})`);
    floorSpill.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
    floorSpill.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    floorSpill.addColorStop(0, `rgba(74, 222, 128, ${(0.36 + beatWave * 0.12).toFixed(2)})`);
    floorSpill.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
    floorSpill.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = floorSpill;
  ctx.beginPath();
  ctx.ellipse(centerX, botY + spillH * 0.26, spillW * 0.65, spillH * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Masked Swirling Energy Rift strictly inside the stone arch / double doors
  ctx.save();
  traceAperturePath();
  ctx.clip();

  // Deep arcane abyss core fill
  const coreG = ctx.createRadialGradient(
    centerX,
    centerY,
    openW * 0.06,
    centerX,
    centerY,
    Math.max(openW, openH) * 0.72,
  );
  if (isStoneArch) {
    coreG.addColorStop(0, 'rgba(245, 232, 255, 0.96)');
    coreG.addColorStop(0.28, 'rgba(192, 132, 252, 0.90)');
    coreG.addColorStop(0.62, 'rgba(88, 28, 135, 0.86)');
    coreG.addColorStop(1, 'rgba(15, 10, 32, 0.95)');
  } else {
    coreG.addColorStop(0, 'rgba(236, 253, 245, 0.94)');
    coreG.addColorStop(0.28, 'rgba(74, 222, 128, 0.88)');
    coreG.addColorStop(0.62, 'rgba(14, 116, 144, 0.84)');
    coreG.addColorStop(1, 'rgba(7, 22, 32, 0.94)');
  }
  ctx.fillStyle = coreG;
  ctx.fillRect(leftX, topY, openW, openH);

  // Rotating concentric spiral energy ribbons strictly inside the aperture
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.globalCompositeOperation = 'lighter';
  const maxR = Math.max(openW, openH) * 0.58;
  for (let i = 0; i < 4; i += 1) {
    const rot = simTime * (1.8 + i * 0.55) * (i % 2 === 0 ? 1 : -1) + i * 1.4;
    const rx = maxR * (0.28 + i * 0.17);
    const ry = rx * (isStoneArch ? 1.38 : 1.05);
    ctx.strokeStyle =
      i % 2 === 0
        ? isStoneArch
          ? 'rgba(233, 213, 255, 0.55)'
          : 'rgba(187, 247, 208, 0.55)'
        : 'rgba(56, 189, 248, 0.52)';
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
    ctx.fillStyle = `rgba(255, 255, 255, ${((1 - Math.abs(t - 0.5) * 2) * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(1.2, openW * 0.022), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // For Fateful EXIT double doors: subtle dark steel center mullion & transom bar silhouette so the breach radiates THROUGH the real doors
  if (!isStoneArch) {
    ctx.strokeStyle = 'rgba(10, 16, 24, 0.72)';
    ctx.lineWidth = Math.max(2, openW * 0.032);
    ctx.beginPath();
    ctx.moveTo(centerX, topY);
    ctx.lineTo(centerX, botY);
    ctx.moveTo(leftX, topY + openH * 0.52);
    ctx.lineTo(rightX, topY + openH * 0.52);
    ctx.stroke();
  }

  // Inner luminous rim edge hugging the stone jamb / door frame
  traceAperturePath();
  ctx.strokeStyle = isStoneArch ? 'rgba(233, 213, 255, 0.78)' : 'rgba(167, 243, 208, 0.80)';
  ctx.lineWidth = Math.max(2, openW * 0.038);
  ctx.stroke();
  ctx.restore();

  // 3. Walkable Threshold Extraction Channel Pad directly in front of the archway / doors
  const trig = toScreen(arch.triggerX, arch.triggerY);
  const padRx = 2.65 * worldPx;
  const padRy = padRx * 0.58;

  ctx.save();
  const padGlow = ctx.createRadialGradient(trig.x, trig.y, 4, trig.x, trig.y, padRx);
  padGlow.addColorStop(
    0,
    isStoneArch
      ? `rgba(192, 132, 252, ${(0.28 + charge * 0.35).toFixed(2)})`
      : `rgba(74, 222, 128, ${(0.28 + charge * 0.35).toFixed(2)})`,
  );
  padGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = padGlow;
  ctx.beginPath();
  ctx.ellipse(trig.x, trig.y, padRx, padRy, 0, 0, Math.PI * 2);
  ctx.fill();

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
  ctx.fillStyle = charge > 0.01 ? '#FEF08A' : isStoneArch ? '#F5D0FE' : '#BBF7D0';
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
