/**
 * Unified Glitchverse 2.5D Interactive Arena Layouts (36-Chunk Grid & Standalone Objects)
 *
 * Both arenas partition a 108 x 72 world space into a 6 x 6 (36-chunk) spatial grid
 * (each chunk = 18 x 12 world units) with standalone, Y-sorted 2.5D architectural objects:
 *   - Track 01 (Feed King): "Sunken Ossuary & Black-Water Causeway" —
 *     Standalone cliff parapet walls, ruined belfry columns, circular West Ossuary stone well,
 *     a standalone winding Black-Water River object with definitive shoreline borders,
 *     and two standalone crossable Stone Arch Bridges with solid side parapets.
 *   - Track 02 (The Faithful): "Fractured Midnight Trauma Ward" —
 *     Individually retraced outer & interior hospital walls with enlarged navigable doorways,
 *     SW Ambulance Bay arch & breach openings, standalone octagonal Nurses' Station desk (dead zone),
 *     standalone collapsed MRI ground hole (dead zone), and standalone angled East Triage stretcher
 *     with full 360-degree walk-through corner clearance.
 */

import { SpriteKey } from '../core/SpriteAtlas';

export type BiomeVisualTheme = 'raw' | 'feed_king' | 'fateful' | 'dollhouse' | 'steel_and_flesh';

export const ARENA_WORLD_W = 108;
export const ARENA_WORLD_H = 72;
export const ARENA_CHUNK_COLS = 6;
export const ARENA_CHUNK_ROWS = 6;
export const ARENA_CHUNK_W = ARENA_WORLD_W / ARENA_CHUNK_COLS; // 18
export const ARENA_CHUNK_H = ARENA_WORLD_H / ARENA_CHUNK_ROWS; // 12

export interface LevelPoint {
  x: number;
  y: number;
}

export interface LevelRoomNode {
  id: string;
  name: string;
  cx: number;
  cy: number;
  safeRadius: number;
  neighbors: string[];
}

export type StandaloneObjectRole =
  | 'wall'
  | 'desk'
  | 'pit'
  | 'stretcher'
  | 'well'
  | 'ruin_pillar'
  | 'bridge_parapet';

export type ObstacleShape = 'rect' | 'obb' | 'polygon' | 'circle';

export type ArenaPieceSpriteKey =
  | 'fk_wall_masonry'
  | 'fk_ruin_pillar'
  | 'fk_gargoyle_post'
  | 'fk_stone_well'
  | 'fateful_wall_masonry'
  | 'fateful_desk'
  | 'fateful_mri_pit'
  | 'fateful_stretcher'
  | 'dh_wall_wainscot'
  | 'dh_music_box_crib'
  | 'dh_cuckoo_clock'
  | 'dh_toy_blocks'
  | 'dh_pumpkin_cage'
  | 'dh_marionette_pillar'
  | 'dh_gear_crater'
  | 'sf_wall_bulkhead'
  | 'sf_containment_cage'
  | 'sf_psychonaut_console'
  | 'sf_dragon_core_pit'
  | 'sf_cable_pylon'
  | 'sf_server_monolith'
  | 'sf_armor_barricade';

export interface LevelObstacleSpec {
  id: string;
  kind: 'wall' | 'well' | 'desk' | 'mri_pit' | 'stretcher' | 'gear_crater' | 'dragon_core_pit';
  role: StandaloneObjectRole;
  shape: ObstacleShape;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  /** Optional rotation in radians for oriented boxes (e.g., angled corner stretcher) */
  angleRad?: number;
  /** Optional radius for circular colliders (e.g., stone well, ruin pillar) */
  radius?: number;
  /** Optional explicit world-space polygon for exact rim / octagonal / angled wall geometry */
  polygon?: LevelPoint[];
  /** Visual 2.5D vertical extrusion height in world units */
  heightUnits: number;
  /** Whether ground entities (hero, enemies, bot) are blocked */
  blocksMovement: boolean;
  /** Whether enemy projectiles are blocked */
  blocksProjectiles: boolean;
  /** Whether player projectiles are also blocked (true for solid masonry walls) */
  blocksAllProjectiles?: boolean;
  /** Human-readable landmark label */
  label?: string;
  /** Dedicated camera-aligned 2.5D sprite piece key */
  spriteKey?: ArenaPieceSpriteKey;
  /** Optional horizontal mirroring for symmetric opposite corners/walls */
  flipX?: boolean;
  /** Number of tiled bay sprites along elongated perimeter wall spans */
  repeatCount?: number;
  /** Exact world-space start/end centerline endpoints for continuous Sanctuary masonry walls */
  wallStart?: LevelPoint;
  wallEnd?: LevelPoint;
  wallThickness?: number;
  wallStyle?: 'clifftop' | 'hospital' | 'dollhouse' | 'steel_and_flesh';
  wallFeature?: 'none' | 'storm_windows' | 'sconces';
  /** Physics-only collider omitted from visual draw list (e.g. bridge railings built into bridge deck) */
  visualHidden?: boolean;
}

export interface RiverZoneSpec {
  id: string;
  label: string;
  polygon: LevelPoint[];
  shoreCurbWidth: number;
  flowDirX: number;
  flowDirY: number;
}

export interface BridgeSpanSpec {
  id: string;
  label: string;
  deckPolygon: LevelPoint[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  /** Optional oriented viaduct center, dimensions & angle (radians in world XZ plane) */
  cx?: number;
  cy?: number;
  length?: number;
  width?: number;
  angleRad?: number;
  multiArch?: boolean;
  leftParapet: LevelObstacleSpec;
  rightParapet: LevelObstacleSpec;
  pillars: LevelObstacleSpec[];
}

export interface GlitchFissureSpec {
  id: string;
  points: LevelPoint[];
  width: number;
  color: string;
}

export interface RibArchSpec {
  id: string;
  x: number;
  y: number;
  span: number;
  height: number;
  angleRad: number;
  elevation?: number;
  brokenTip?: boolean;
}

export interface GothicSetpieceSpec {
  id: string;
  kind: 'forge_foundry' | 'ruined_belltower';
  x: number;
  y: number;
  elevation: number;
  angleRad: number;
  scale?: number;
}

export interface AbyssMonolithSpec {
  id: string;
  x: number;
  y: number;
  elevationY: number;
  radius: number;
  height: number;
  anchorX: number;
  anchorY: number;
  accentColor?: string;
}

export interface ArenaChunkCell {
  index: number; // 0..35
  col: number; // 0..5
  row: number; // 0..5
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  cx: number;
  cy: number;
  seed: number;
  obstacleIndices: number[];
  riverIndices: number[];
  bridgeIndices: number[];
}

export interface MistVentZoneSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

export interface CircuitConduitSpec {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  halfWidth: number;
  /** Beat phase offset (0 or 1) so alternating strips surge rhythmically to the 136 BPM beat */
  phaseOffset: number;
}

export interface GravityWellZoneSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  pullStrength: number;
}

export interface EmberGrateSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  cycleSec: number;
  phaseOffset: number;
}

export interface ArcanePulseTrapSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  periodBeats: number;
  phaseOffset: number;
}

export interface ExtractionArchSpec {
  kind: 'stone_arch' | 'er_doors' | 'toybox_arch' | 'broadcast_spire';
  anchorX: number;
  anchorY: number;
  apertureW: number;
  apertureH: number;
  triggerX: number;
  triggerY: number;
  label: string;
}

export interface ElevationZoneSpec {
  id: string;
  label: string;
  polygon: LevelPoint[];
  elevation: number;
}

export interface StairRampSpec {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  halfWidth: number;
  /** Flared wider half-width at the lower floor entry (t = 0) */
  bottomHalfWidth?: number;
  /** Clean tapered half-width at the upper terrace lip (t = 1) */
  topHalfWidth?: number;
  /** Flush upper stone apron overlap extending into the upper terrace at topElevation */
  lipBlend?: number;
  /** Render as a high-poly lofted organic flared ramp with smooth shader-ready normals */
  organicFlared?: boolean;
  fromElevation: number;
  toElevation: number;
  stepCount: number;
}

export interface ChokeGateSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  halfSpan: number;
  orientation: 'horizontal' | 'vertical';
  elevation: number;
  archHeight: number;
}

export interface HandcraftedLevelLayout {
  trackId: string;
  arenaName: string;
  renderMode:
    | 'painted_clifftop'
    | 'painted_hospital'
    | 'painted_dollhouse'
    | 'painted_steel_and_flesh';
  biomeTheme: Exclude<BiomeVisualTheme, 'raw'>;
  maxRadius: number;
  spawnPoint: LevelPoint;
  landscapeWorldW: number;
  landscapeWorldH: number;
  boundaryPolygon: LevelPoint[];
  /** Optional split island landmasses (e.g., Feed King West & East wings separated by N-S river canyon) */
  islandPolygons?: LevelPoint[][];
  rooms: LevelRoomNode[];
  /** Standalone Y-sorted walls, dead zones (desk, MRI pit, well, crib, clock, cages, reactor), and props */
  obstacles: LevelObstacleSpec[];
  /** Standalone river / water hazard objects with definitive shoreline borders */
  riverZones: RiverZoneSpec[];
  /** Standalone walkable stone bridges spanning over rivers with side parapet borders */
  bridgeSpans: BridgeSpanSpec[];
  /** Optional multi-tiered stone plateau zones with world Y-up elevation */
  elevationZones?: ElevationZoneSpec[];
  /** Optional walkable stairways/ramps connecting elevation tiers */
  stairRamps?: StairRampSpec[];
  /** Optional framed stone choke arches marking tactical bottlenecks */
  chokeGates?: ChokeGateSpec[];
  /** Optional walkable floor hazard vents (e.g. Cursery Rhymez Toxic Nursery Mist vents) */
  mistVents?: MistVentZoneSpec[];
  /** Optional beat-synced Live Circuit Conduits (Steel & Flesh voltage strips) */
  circuitConduits?: CircuitConduitSpec[];
  /** Optional Psychonaut Gravity Wells (Steel & Flesh warping cosmic rings) */
  gravityWells?: GravityWellZoneSpec[];
  /** Optional periodic burning iron floor ember grates */
  emberGrates?: EmberGrateSpec[];
  /** Optional beat-synced arcane pulse shockwave rune traps */
  arcanePulseTraps?: ArcanePulseTrapSpec[];
  /** Pre-indexed 6 x 6 (36-chunk) spatial grid */
  chunks: ArenaChunkCell[];
  extractionArch: ExtractionArchSpec;
  shrinePads: LevelPoint[];
  chestAlcoves: Array<LevelPoint & { isBossChest?: boolean }>;
  /** Enables 4x organic rounded bevels, 3-tier sculpted basalt cliff strata, and clean shader-ready edges */
  organicMode?: boolean;
  /** Enables flagship 4x sculpted 10-segment bevels, 4-tier basalt cliff relief, and rapids shoreline foam */
  highDetailOrganic?: boolean;
  /** Purposefully authored ceremonial brazier placements (replaces automatic per-room scatter) */
  ceremonialBraziers?: LevelPoint[];
  /** Glowing neon GlitchBorn fracture fissures tracing across terrain & terraces */
  glitchFissures?: GlitchFissureSpec[];
  /** Towering curved gothic Bone-Cathedral rib-vault arches */
  ribArches?: RibArchSpec[];
  /** Bespoke sculpted 3D landmark setpieces (Crucible Forge Foundry, Ruined Belfry Belltower) */
  setpieces?: GothicSetpieceSpec[];
  /** Floating fractured obsidian monoliths hovering in the abyss tethered by 3D catenary chains */
  abyssMonoliths?: AbyssMonolithSpec[];
  abyssInnerColor: string;
  abyssOuterColor: string;
  cliffRimGlow: string;
  runeAccent: string;
}

function makeWallSegment(
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  heightUnits: number,
  label: string,
  opts?: {
    spriteKey?: ArenaPieceSpriteKey;
    flipX?: boolean;
    repeatCount?: number;
    wallStyle?: 'clifftop' | 'hospital' | 'dollhouse' | 'steel_and_flesh';
    wallFeature?: 'none' | 'storm_windows' | 'sconces';
  },
): LevelObstacleSpec {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const angleRad = Math.atan2(dy, dx);
  const isAxisAligned = Math.abs(dy) < 0.05 || Math.abs(dx) < 0.05;
  return {
    id,
    kind: 'wall',
    role: 'wall',
    shape: isAxisAligned ? 'rect' : 'obb',
    x: Number(mx.toFixed(2)),
    y: Number(my.toFixed(2)),
    halfW: isAxisAligned
      ? Number((Math.abs(dy) < 0.05 ? len * 0.5 : thickness * 0.5).toFixed(2))
      : Number((len * 0.5).toFixed(2)),
    halfH: isAxisAligned
      ? Number((Math.abs(dy) < 0.05 ? thickness * 0.5 : len * 0.5).toFixed(2))
      : Number((thickness * 0.5).toFixed(2)),
    angleRad: isAxisAligned ? 0 : angleRad,
    heightUnits,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label,
    spriteKey: opts?.spriteKey,
    flipX: opts?.flipX,
    repeatCount: opts?.repeatCount,
    wallStart: { x: x1, y: y1 },
    wallEnd: { x: x2, y: y2 },
    wallThickness: thickness,
    wallStyle: opts?.wallStyle ?? 'clifftop',
    wallFeature: opts?.wallFeature ?? 'none',
  };
}

function makeOctagonPolygon(
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  cut: number,
): LevelPoint[] {
  return [
    { x: cx - halfW + cut, y: cy - halfH },
    { x: cx + halfW - cut, y: cy - halfH },
    { x: cx + halfW, y: cy - halfH + cut },
    { x: cx + halfW, y: cy + halfH - cut },
    { x: cx + halfW - cut, y: cy + halfH },
    { x: cx - halfW + cut, y: cy + halfH },
    { x: cx - halfW, y: cy + halfH - cut },
    { x: cx - halfW, y: cy - halfH + cut },
  ];
}

function makeJaggedEllipsePolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points = 14,
): LevelPoint[] {
  const out: LevelPoint[] = [];
  for (let i = 0; i < points; i += 1) {
    const ang = (i / points) * Math.PI * 2;
    const jag = 1 + Math.sin(i * 2.7 + 0.6) * 0.065 + Math.cos(i * 4.1) * 0.035;
    out.push({
      x: Number((cx + Math.cos(ang) * rx * jag).toFixed(2)),
      y: Number((cy + Math.sin(ang) * ry * jag).toFixed(2)),
    });
  }
  return out;
}

function makeSculptedEllipsePolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segments = 24,
  ridgeAmp = 0.02,
): LevelPoint[] {
  const out: LevelPoint[] = [];
  for (let i = 0; i < segments; i += 1) {
    const ang = (i / segments) * Math.PI * 2;
    const mod = 1 + Math.cos(ang * 4) * ridgeAmp;
    out.push({
      x: Number((cx + Math.cos(ang) * rx * mod).toFixed(2)),
      y: Number((cy + Math.sin(ang) * ry * mod).toFixed(2)),
    });
  }
  return out;
}

function makeThreeQuarterFanRiverPolygon(
  cx: number,
  cy: number,
  innerRx: number,
  innerRy: number,
  outerRx: number,
  outerRy: number,
  startDeg: number,
  endDeg: number,
  arcSteps = 32,
): LevelPoint[] {
  const out: LevelPoint[] = [];
  const startRad = (startDeg * Math.PI) / 180;
  const endRad = (endDeg * Math.PI) / 180;
  for (let i = 0; i <= arcSteps; i += 1) {
    const t = i / arcSteps;
    const ang = startRad + (endRad - startRad) * t;
    const wave = 1 + Math.sin(t * Math.PI * 6) * 0.015;
    out.push({
      x: Number((cx + Math.cos(ang) * outerRx * wave).toFixed(2)),
      y: Number((cy + Math.sin(ang) * outerRy * wave).toFixed(2)),
    });
  }
  for (let i = arcSteps; i >= 0; i -= 1) {
    const t = i / arcSteps;
    const ang = startRad + (endRad - startRad) * t;
    const wave = 1 - Math.sin(t * Math.PI * 6) * 0.015;
    out.push({
      x: Number((cx + Math.cos(ang) * innerRx * wave).toFixed(2)),
      y: Number((cy + Math.sin(ang) * innerRy * wave).toFixed(2)),
    });
  }
  return out;
}

/**
 * Centripetal Catmull-Rom interpolation (alpha = 0.5) for guaranteed cusp-free,
 * loop-free 4x high-polygon organic gothic contours and crescent terraces.
 */
function evalCentripetalCatmullRom(
  p0: LevelPoint,
  p1: LevelPoint,
  p2: LevelPoint,
  p3: LevelPoint,
  u: number,
): LevelPoint {
  const distPow = (a: LevelPoint, b: LevelPoint): number => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return Math.pow(Math.max(1e-4, d), 0.5);
  };
  const t0 = 0;
  const t1 = t0 + distPow(p0, p1);
  const t2 = t1 + distPow(p1, p2);
  const t3 = t2 + distPow(p2, p3);
  const t = t1 + (t2 - t1) * u;

  const lerpPt = (a: LevelPoint, b: LevelPoint, ta: number, tb: number): LevelPoint => {
    const denom = Math.max(1e-5, tb - ta);
    const w0 = (tb - t) / denom;
    const w1 = (t - ta) / denom;
    return { x: a.x * w0 + b.x * w1, y: a.y * w0 + b.y * w1 };
  };

  const a1 = lerpPt(p0, p1, t0, t1);
  const a2 = lerpPt(p1, p2, t1, t2);
  const a3 = lerpPt(p2, p3, t2, t3);
  const b1 = lerpPt(a1, a2, t0, t2);
  const b2 = lerpPt(a2, a3, t1, t3);
  return lerpPt(b1, b2, t1, t2);
}

/**
 * Reusable 4x organic closed-contour builder from artistic control points.
 */
export function makeCatmullRomContour(
  controlPts: LevelPoint[],
  subdivisionsPerSeg = 6,
): LevelPoint[] {
  const n = controlPts.length;
  if (n < 3) return controlPts.slice();
  const out: LevelPoint[] = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = controlPts[(i - 1 + n) % n];
    const p1 = controlPts[i];
    const p2 = controlPts[(i + 1) % n];
    const p3 = controlPts[(i + 2) % n];
    for (let s = 0; s < subdivisionsPerSeg; s += 1) {
      const pt = evalCentripetalCatmullRom(p0, p1, p2, p3, s / subdivisionsPerSeg);
      out.push({ x: Number(pt.x.toFixed(2)), y: Number(pt.y.toFixed(2)) });
    }
  }
  return out;
}

/**
 * Reusable 4x organic winding river canyon polygon builder with variable cove widths
 * and smooth rounded canyon mouths (zero self-intersections, 1:1 3D & collision match).
 */
export function makeOrganicRiverRibbon(
  samples: Array<{ x: number; y: number; halfW: number }>,
  subdivisionsPerSeg = 6,
  capSteps = 6,
): LevelPoint[] {
  const n = samples.length;
  if (n < 2) return [];

  const dense: Array<{ x: number; y: number; halfW: number }> = [];
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = samples[Math.max(0, i - 1)];
    const p1 = samples[i];
    const p2 = samples[i + 1];
    const p3 = samples[Math.min(n - 1, i + 2)];
    // Extrapolate virtual endpoints for smooth open-spline end tangents
    const ep0 = i === 0 ? { x: p1.x * 2 - p2.x, y: p1.y * 2 - p2.y } : p0;
    const ep3 = i === n - 2 ? { x: p2.x * 2 - p1.x, y: p2.y * 2 - p1.y } : p3;
    const steps = i === n - 2 ? subdivisionsPerSeg : subdivisionsPerSeg - 1;
    for (let s = 0; s <= steps; s += 1) {
      const u = s / subdivisionsPerSeg;
      const pt = evalCentripetalCatmullRom(ep0, p1, p2, ep3, u);
      // Cosine-smoothed half-width interpolation for natural river coves & bridge throats
      const wEase = 0.5 - 0.5 * Math.cos(u * Math.PI);
      const halfW = p1.halfW + (p2.halfW - p1.halfW) * wEase;
      dense.push({ x: pt.x, y: pt.y, halfW });
    }
  }

  const m = dense.length;
  const leftBank: LevelPoint[] = [];
  const rightBank: LevelPoint[] = [];
  const tangents: LevelPoint[] = [];

  for (let i = 0; i < m; i += 1) {
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(m - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty) || 1;
    const ux = tx / tLen;
    const uy = ty / tLen;
    tangents.push({ x: ux, y: uy });
    const nx = -uy;
    const ny = ux;
    leftBank.push({
      x: Number((dense[i].x + nx * dense[i].halfW).toFixed(2)),
      y: Number((dense[i].y + ny * dense[i].halfW).toFixed(2)),
    });
    rightBank.push({
      x: Number((dense[i].x - nx * dense[i].halfW).toFixed(2)),
      y: Number((dense[i].y - ny * dense[i].halfW).toFixed(2)),
    });
  }

  const out: LevelPoint[] = [...leftBank];

  // Rounded end-cap at river tail (from +normal around +tangent to -normal)
  const endPt = dense[m - 1];
  const endT = tangents[m - 1];
  const endNx = -endT.y;
  const endNy = endT.x;
  for (let c = 1; c < capSteps; c += 1) {
    const ang = (c / capSteps) * Math.PI;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    out.push({
      x: Number((endPt.x + (endNx * ca + endT.x * sa) * endPt.halfW).toFixed(2)),
      y: Number((endPt.y + (endNy * ca + endT.y * sa) * endPt.halfW).toFixed(2)),
    });
  }

  for (let i = m - 1; i >= 0; i -= 1) {
    out.push(rightBank[i]);
  }

  // Rounded start-cap at river head (from -normal around -tangent to +normal)
  const startPt = dense[0];
  const startT = tangents[0];
  const startNx = -startT.y;
  const startNy = startT.x;
  for (let c = 1; c < capSteps; c += 1) {
    const ang = (c / capSteps) * Math.PI;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    out.push({
      x: Number((startPt.x + (-startNx * ca - startT.x * sa) * startPt.halfW).toFixed(2)),
      y: Number((startPt.y + (-startNy * ca - startT.y * sa) * startPt.halfW).toFixed(2)),
    });
  }

  return out;
}

/**
 * Evaluates exact organic flared half-width along a stair ramp at progress t in [0, 1].
 * Shared 1:1 by the lofted 3D ramp builder, physics curb containment, and arena minimap.
 */
export function getRampHalfWidthAtT(r: StairRampSpec, t: number): number {
  const u = Math.max(0, Math.min(1, t));
  const topW = r.topHalfWidth ?? r.halfWidth;
  const botW = r.bottomHalfWidth ?? r.halfWidth;
  if (Math.abs(botW - topW) < 1e-4) return topW;
  const flare = Math.pow(1 - u, 1.65);
  return topW + (botW - topW) * flare;
}

function makeBridgeSpec(
  id: string,
  label: string,
  centerX: number,
  yMin: number,
  yMax: number,
  walkableWidth: number,
): BridgeSpanSpec {
  const halfDeck = walkableWidth * 0.5;
  const parapetHalfW = 0.65;
  const bridgeLen = yMax - yMin;
  const cy = (yMin + yMax) * 0.5;
  const leftCenter = centerX - halfDeck - parapetHalfW;
  const rightCenter = centerX + halfDeck + parapetHalfW;

  const makeParapet = (side: 'left' | 'right', px: number): LevelObstacleSpec => ({
    id: `${id}_${side}_parapet`,
    kind: 'wall',
    role: 'bridge_parapet',
    shape: 'rect',
    x: Number(px.toFixed(2)),
    y: Number(cy.toFixed(2)),
    halfW: parapetHalfW,
    halfH: Number((bridgeLen * 0.5).toFixed(2)),
    heightUnits: 1.45,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: `${label} Parapet`,
    visualHidden: true,
  });

  const pillarOffsets: Array<[string, number, number]> = [
    ['nw', leftCenter, yMin + 0.5],
    ['ne', rightCenter, yMin + 0.5],
    ['sw', leftCenter, yMax - 0.5],
    ['se', rightCenter, yMax - 0.5],
  ];

  return {
    id,
    label,
    xMin: centerX - halfDeck,
    xMax: centerX + halfDeck,
    yMin,
    yMax,
    deckPolygon: [
      { x: centerX - halfDeck - 0.25, y: yMin },
      { x: centerX + halfDeck + 0.25, y: yMin },
      { x: centerX + halfDeck + 0.25, y: yMax },
      { x: centerX - halfDeck - 0.25, y: yMax },
    ],
    leftParapet: makeParapet('left', leftCenter),
    rightParapet: makeParapet('right', rightCenter),
    pillars: pillarOffsets.map(([tag, px, py]) => ({
      id: `${id}_pillar_${tag}`,
      kind: 'wall',
      role: 'ruin_pillar',
      shape: 'rect',
      x: Number(px.toFixed(2)),
      y: Number(py.toFixed(2)),
      halfW: 0.9,
      halfH: 0.9,
      heightUnits: 2.6,
      blocksMovement: true,
      blocksProjectiles: true,
      blocksAllProjectiles: false,
      label: 'Bridge Pillar',
      spriteKey: 'fk_gargoyle_post',
      visualHidden: true,
    })),
  };
}

function makeEastWestBridgeSpec(
  id: string,
  label: string,
  centerY: number,
  xMin: number,
  xMax: number,
  walkableWidth: number,
): BridgeSpanSpec {
  const halfDeck = walkableWidth * 0.5;
  const parapetHalfH = 0.65;
  const bridgeLen = xMax - xMin;
  const cx = (xMin + xMax) * 0.5;
  const northCenter = centerY - halfDeck - parapetHalfH;
  const southCenter = centerY + halfDeck + parapetHalfH;

  const makeParapet = (side: 'north' | 'south', py: number): LevelObstacleSpec => ({
    id: `${id}_${side}_parapet`,
    kind: 'wall',
    role: 'bridge_parapet',
    shape: 'rect',
    x: Number(cx.toFixed(2)),
    y: Number(py.toFixed(2)),
    halfW: Number((bridgeLen * 0.5).toFixed(2)),
    halfH: parapetHalfH,
    heightUnits: 1.45,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: `${label} Parapet`,
    visualHidden: true,
  });

  const pillarOffsets: Array<[string, number, number]> = [
    ['nw', xMin + 0.5, northCenter],
    ['sw', xMin + 0.5, southCenter],
    ['ne', xMax - 0.5, northCenter],
    ['se', xMax - 0.5, southCenter],
  ];

  return {
    id,
    label,
    xMin,
    xMax,
    yMin: centerY - halfDeck,
    yMax: centerY + halfDeck,
    deckPolygon: [
      { x: xMin, y: centerY - halfDeck - 0.25 },
      { x: xMax, y: centerY - halfDeck - 0.25 },
      { x: xMax, y: centerY + halfDeck + 0.25 },
      { x: xMin, y: centerY + halfDeck + 0.25 },
    ],
    leftParapet: makeParapet('north', northCenter),
    rightParapet: makeParapet('south', southCenter),
    pillars: pillarOffsets.map(([tag, px, py]) => ({
      id: `${id}_pillar_${tag}`,
      kind: 'wall',
      role: 'ruin_pillar',
      shape: 'rect',
      x: Number(px.toFixed(2)),
      y: Number(py.toFixed(2)),
      halfW: 0.9,
      halfH: 0.9,
      heightUnits: 2.6,
      blocksMovement: true,
      blocksProjectiles: true,
      blocksAllProjectiles: false,
      label: 'Bridge Pillar',
      spriteKey: 'fk_gargoyle_post',
      visualHidden: true,
    })),
  };
}

/**
 * Builds an arbitrarily angled multi-arch stone viaduct bridge with exact rotated
 * deck polygon, rotated OBB parapet colliders, and 4 rotated corner lantern gate posts.
 */
function makeAngledBridgeSpec(
  id: string,
  label: string,
  cx: number,
  cy: number,
  length: number,
  walkableWidth: number,
  angleRad: number,
  multiArch = true,
): BridgeSpanSpec {
  const halfLen = length * 0.5;
  const halfDeck = walkableWidth * 0.5;
  const parapetHalfH = 0.68;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const toWorld = (lx: number, ly: number): LevelPoint => ({
    x: Number((cx + lx * c - ly * s).toFixed(2)),
    y: Number((cy + lx * s + ly * c).toFixed(2)),
  });

  const deckPolygon: LevelPoint[] = [
    toWorld(-halfLen, -halfDeck - 0.25),
    toWorld(halfLen, -halfDeck - 0.25),
    toWorld(halfLen, halfDeck + 0.25),
    toWorld(-halfLen, halfDeck + 0.25),
  ];
  const aabb = computePolygonAabb(deckPolygon);

  const parapetOffset = halfDeck + parapetHalfH;
  const leftPos = toWorld(0, -parapetOffset);
  const rightPos = toWorld(0, parapetOffset);

  const makeParapet = (side: 'left' | 'right', pos: LevelPoint): LevelObstacleSpec => ({
    id: `${id}_${side}_parapet`,
    kind: 'wall',
    role: 'bridge_parapet',
    shape: 'obb',
    x: pos.x,
    y: pos.y,
    halfW: Number(halfLen.toFixed(2)),
    halfH: parapetHalfH,
    angleRad,
    heightUnits: 1.55,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: `${label} Parapet`,
    visualHidden: true,
  });

  const pillarLocalOffsets: Array<[string, number, number]> = [
    ['nw', -halfLen + 0.65, -parapetOffset],
    ['sw', -halfLen + 0.65, parapetOffset],
    ['ne', halfLen - 0.65, -parapetOffset],
    ['se', halfLen - 0.65, parapetOffset],
  ];

  return {
    id,
    label,
    cx,
    cy,
    length,
    width: walkableWidth,
    angleRad,
    multiArch,
    xMin: aabb.minX,
    xMax: aabb.maxX,
    yMin: aabb.minY,
    yMax: aabb.maxY,
    deckPolygon,
    leftParapet: makeParapet('left', leftPos),
    rightParapet: makeParapet('right', rightPos),
    pillars: pillarLocalOffsets.map(([tag, lx, ly]) => {
      const pt = toWorld(lx, ly);
      return {
        id: `${id}_pillar_${tag}`,
        kind: 'wall',
        role: 'ruin_pillar',
        shape: 'circle',
        x: pt.x,
        y: pt.y,
        halfW: 0.96,
        halfH: 0.96,
        radius: 0.96,
        heightUnits: 2.85,
        blocksMovement: true,
        blocksProjectiles: true,
        blocksAllProjectiles: false,
        label: 'Viaduct Gate Tower',
        spriteKey: 'fk_gargoyle_post',
        visualHidden: true,
      };
    }),
  };
}

function computePolygonAabb(pts: LevelPoint[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

function getObstacleAabb(ob: LevelObstacleSpec): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  if (ob.shape === 'polygon' && ob.polygon && ob.polygon.length > 0) {
    return computePolygonAabb(ob.polygon);
  }
  if (ob.shape === 'circle') {
    const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
    return { minX: ob.x - r, maxX: ob.x + r, minY: ob.y - r, maxY: ob.y + r };
  }
  if (ob.shape === 'obb' && ob.angleRad) {
    const c = Math.abs(Math.cos(ob.angleRad));
    const s = Math.abs(Math.sin(ob.angleRad));
    const rx = ob.halfW * c + ob.halfH * s;
    const ry = ob.halfW * s + ob.halfH * c;
    return { minX: ob.x - rx, maxX: ob.x + rx, minY: ob.y - ry, maxY: ob.y + ry };
  }
  return {
    minX: ob.x - ob.halfW,
    maxX: ob.x + ob.halfW,
    minY: ob.y - ob.halfH,
    maxY: ob.y + ob.halfH,
  };
}

function aabbOverlapsChunk(
  aabb: { minX: number; maxX: number; minY: number; maxY: number },
  chunk: ArenaChunkCell,
  pad = 1.6,
): boolean {
  return (
    aabb.maxX + pad >= chunk.xMin &&
    aabb.minX - pad <= chunk.xMax &&
    aabb.maxY + pad >= chunk.yMin &&
    aabb.minY - pad <= chunk.yMax
  );
}

function buildArenaChunks(
  obstacles: LevelObstacleSpec[],
  riverZones: RiverZoneSpec[],
  bridgeSpans: BridgeSpanSpec[],
  worldW = ARENA_WORLD_W,
  worldH = ARENA_WORLD_H,
): ArenaChunkCell[] {
  const chunks: ArenaChunkCell[] = [];
  const halfW = worldW * 0.5;
  const halfH = worldH * 0.5;
  const chunkW = worldW / ARENA_CHUNK_COLS;
  const chunkH = worldH / ARENA_CHUNK_ROWS;

  for (let row = 0; row < ARENA_CHUNK_ROWS; row += 1) {
    for (let col = 0; col < ARENA_CHUNK_COLS; col += 1) {
      const index = row * ARENA_CHUNK_COLS + col;
      const xMin = -halfW + col * chunkW;
      const xMax = xMin + chunkW;
      const yMin = -halfH + row * chunkH;
      const yMax = yMin + chunkH;
      const cell: ArenaChunkCell = {
        index,
        col,
        row,
        xMin,
        xMax,
        yMin,
        yMax,
        cx: (xMin + xMax) * 0.5,
        cy: (yMin + yMax) * 0.5,
        seed: (col * 73856093) ^ (row * 19349663),
        obstacleIndices: [],
        riverIndices: [],
        bridgeIndices: [],
      };

      for (let i = 0; i < obstacles.length; i += 1) {
        if (aabbOverlapsChunk(getObstacleAabb(obstacles[i]), cell, 2.0)) {
          cell.obstacleIndices.push(i);
        }
      }
      for (let i = 0; i < riverZones.length; i += 1) {
        if (aabbOverlapsChunk(computePolygonAabb(riverZones[i].polygon), cell, 2.2)) {
          cell.riverIndices.push(i);
        }
      }
      for (let i = 0; i < bridgeSpans.length; i += 1) {
        const b = bridgeSpans[i];
        if (
          aabbOverlapsChunk(
            { minX: b.xMin - 1.5, maxX: b.xMax + 1.5, minY: b.yMin - 1, maxY: b.yMax + 1 },
            cell,
            2.0,
          )
        ) {
          cell.bridgeIndices.push(i);
        }
      }

      chunks.push(cell);
    }
  }
  return chunks;
}

export function getChunkIndexAtWorld(
  wx: number,
  wy: number,
  worldW = ARENA_WORLD_W,
  worldH = ARENA_WORLD_H,
): number {
  const u = (wx + worldW * 0.5) / worldW;
  const v = (wy + worldH * 0.5) / worldH;
  const col = Math.max(0, Math.min(ARENA_CHUNK_COLS - 1, Math.floor(u * ARENA_CHUNK_COLS)));
  const row = Math.max(0, Math.min(ARENA_CHUNK_ROWS - 1, Math.floor(v * ARENA_CHUNK_ROWS)));
  return row * ARENA_CHUNK_COLS + col;
}

// =========================================================================
// BUILD TRACK 01 (FEED KING) — SHATTERED BONE-CATHEDRAL CLIFFS (276 x 198)
// 1.5x Larger Scale · 4x Higher Polygon Density (~608 Cliff Verts, ~590 Canyon Verts)
// Completely Non-Symmetrical Silhouette + Crooked 270° Rapids Gorge
// + 3 Angled Multi-Arch Stone Viaducts (-20°, +78°, +24°) with 19-30u Plazas
// + 3 Staggered Asymmetric Spires + 11 High-Poly Flared Sculpted Ramps
// + Sculpted Rib Arches, Crucible Forge Foundry, Ruined Belltower,
//   Glowing Glitch-Fissure Veins & Chained Floating Abyss Monoliths
// =========================================================================
const FEED_KING_WORLD_W = 276;
const FEED_KING_WORLD_H = 198;

// 32 non-symmetrical Shattered Bone-Cathedral headland control points x 6 subdivisions = 192 smooth vertices (shader-ready & 60 FPS)
const FEED_KING_BOUNDARY: LevelPoint[] = makeCatmullRomContour(
  [
    // NNW Crucible Forge Cove (Shifted west around x = -16 for broken symmetry)
    { x: -16.0, y: -89.0 },
    { x: -1.5, y: -87.5 },
    { x: 14.0, y: -81.0 },
    { x: 31.5, y: -72.5 },
    { x: 52.0, y: -70.0 },
    // High NE Shattered Belfry Acropolis Headland (Juts dramatically NE to +126, -40)
    { x: 76.0, y: -73.0 },
    { x: 100.0, y: -68.0 },
    { x: 118.0, y: -56.0 },
    { x: 126.0, y: -40.0 },
    { x: 124.0, y: -18.0 },
    { x: 116.0, y: -1.0 },
    // SE Bone-Spine Causeway & Arcane Ritual Cove
    { x: 121.0, y: 18.0 },
    { x: 115.0, y: 39.0 },
    { x: 98.0, y: 57.0 },
    { x: 76.0, y: 68.0 },
    { x: 52.0, y: 74.0 },
    { x: 28.0, y: 82.0 },
    // Grand South Bone-Spine Hero Causeway (Offset slightly east around x = +4)
    { x: 4.0, y: 86.5 },
    { x: -21.0, y: 83.0 },
    { x: -45.0, y: 76.0 },
    { x: -67.0, y: 73.0 },
    // Deep SW Sunken Ossuary Hook (Bulges deep SW to -125, +29)
    { x: -92.0, y: 68.0 },
    { x: -113.0, y: 52.0 },
    { x: -125.0, y: 29.0 },
    { x: -125.0, y: 6.0 },
    { x: -117.0, y: -14.0 },
    // Outer NW Ossuary Bone-Spur & Forge Rim
    { x: -123.0, y: -34.0 },
    { x: -114.0, y: -52.0 },
    { x: -95.0, y: -62.0 },
    { x: -72.0, y: -62.5 },
    { x: -54.0, y: -71.0 },
    { x: -36.0, y: -83.0 },
  ],
  6,
);

// 3 Staggered Asymmetric Multi-Tier Spires (ZERO mirror symmetry, 48-78 smooth verts each, 9.5-19u walk-around clearance!)
const FEED_KING_ELEVATION_ZONES: ElevationZoneSpec[] = [
  // 1. OFFSET RIB-VAULT CITADEL (Central Island, 19.7-24.2u clear of ALL 3 angled viaducts!)
  {
    id: 'fk_central_spire_t1',
    label: 'Offset Rib-Vault Citadel Nave (+1)',
    elevation: 1.25,
    polygon: makeCatmullRomContour(
      [
        { x: -6.0, y: -16.0 },
        { x: 6.5, y: -15.5 },
        { x: 16.5, y: -11.0 },
        { x: 21.0, y: -2.0 },
        { x: 20.5, y: 9.0 },
        { x: 17.0, y: 19.5 },
        { x: 7.5, y: 25.0 },
        { x: -2.0, y: 26.0 },
        { x: -13.0, y: 24.5 },
        { x: -21.5, y: 17.5 },
        { x: -24.0, y: 6.5 },
        { x: -23.5, y: -4.5 },
        { x: -17.0, y: -12.8 },
      ],
      6,
    ),
  },
  {
    id: 'fk_central_spire_t2',
    label: 'Rib-Vault Crown Dais (+2)',
    elevation: 2.6,
    polygon: makeCatmullRomContour(
      [
        { x: 1.5, y: -6.5 },
        { x: 8.2, y: -5.2 },
        { x: 11.5, y: -0.2 },
        { x: 10.2, y: 5.0 },
        { x: 4.5, y: 7.0 },
        { x: -2.8, y: 6.8 },
        { x: -7.5, y: 3.2 },
        { x: -7.2, y: -2.5 },
        { x: -3.5, y: -5.8 },
      ],
      6,
    ),
  },

  // 2. DEEP SW/W SUNKEN OSSUARY PROMONTORY (Hooked bone-cliff spire, 30u clear of SW Viaduct!)
  {
    id: 'fk_west_spire_t1',
    label: 'Sunken Ossuary Hook Terrace (+1)',
    elevation: 1.2,
    polygon: makeCatmullRomContour(
      [
        { x: -95.0, y: -35.0 },
        { x: -85.0, y: -31.5 },
        { x: -80.2, y: -22.0 },
        { x: -80.0, y: -11.0 },
        { x: -82.5, y: -1.5 },
        { x: -89.5, y: 4.0 },
        { x: -99.5, y: 3.5 },
        { x: -108.5, y: -2.5 },
        { x: -112.0, y: -12.5 },
        { x: -111.5, y: -23.5 },
        { x: -105.5, y: -32.0 },
      ],
      6,
    ),
  },
  {
    id: 'fk_west_spire_t2',
    label: 'Ossuary Reliquary Summit (+2)',
    elevation: 2.45,
    polygon: makeCatmullRomContour(
      [
        { x: -100.5, y: -26.5 },
        { x: -94.5, y: -24.5 },
        { x: -92.5, y: -18.5 },
        { x: -94.2, y: -12.8 },
        { x: -100.2, y: -11.5 },
        { x: -106.0, y: -14.5 },
        { x: -107.5, y: -20.5 },
        { x: -105.0, y: -25.2 },
      ],
      6,
    ),
  },

  // 3. HIGH NE SHATTERED BELFRY ACROPOLIS (Elongated double-lobe apse, 25u clear of ESE Viaduct!)
  {
    id: 'fk_east_spire_t1',
    label: 'Shattered Belfry Acropolis Forecourt (+1)',
    elevation: 1.3,
    polygon: makeCatmullRomContour(
      [
        { x: 92.0, y: -49.0 },
        { x: 103.5, y: -46.5 },
        { x: 111.5, y: -38.5 },
        { x: 113.0, y: -26.5 },
        { x: 109.0, y: -14.5 },
        { x: 100.0, y: -7.5 },
        { x: 89.5, y: -6.0 },
        { x: 80.0, y: -9.5 },
        { x: 75.5, y: -18.5 },
        { x: 76.0, y: -31.0 },
        { x: 81.5, y: -43.0 },
      ],
      6,
    ),
  },
  {
    id: 'fk_east_spire_t2',
    label: 'Ruined Belfry Shrine Crown (+2)',
    elevation: 2.7,
    polygon: makeCatmullRomContour(
      [
        { x: 98.0, y: -41.5 },
        { x: 104.8, y: -39.0 },
        { x: 107.5, y: -32.2 },
        { x: 105.0, y: -25.8 },
        { x: 98.2, y: -23.5 },
        { x: 91.5, y: -25.8 },
        { x: 89.5, y: -32.5 },
        { x: 92.2, y: -39.2 },
      ],
      6,
    ),
  },
];

// 11 High-Poly Flared Sculpted Stone Ramps blended flush into staggered terraced ledges
// Every ramp sits >= 22u clear of angled bridge plazas and leaves 9.5-19u walk-around promenades!
const FEED_KING_STAIR_RAMPS: StairRampSpec[] = [
  // Offset Rib-Vault Citadel — 3 Wide-Spaced Flared Ground->T1 Approaches + 2 Southern-Flank T1->T2 Crown Ascents
  {
    id: 'fk_ramp_central_s',
    label: 'Grand Bone-Nave South Ascent',
    x1: -2.0,
    y1: 35.0,
    x2: -2.0,
    y2: 24.8,
    halfWidth: 3.6,
    bottomHalfWidth: 5.4,
    topHalfWidth: 3.6,
    lipBlend: 1.4,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.25,
    stepCount: 12,
  },
  {
    id: 'fk_ramp_central_w',
    label: 'Citadel WNW Flank Ascent',
    x1: -32.0,
    y1: -5.5,
    x2: -22.2,
    y2: -1.5,
    halfWidth: 3.0,
    bottomHalfWidth: 4.4,
    topHalfWidth: 3.0,
    lipBlend: 1.25,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.25,
    stepCount: 11,
  },
  {
    id: 'fk_ramp_central_ne',
    label: 'Citadel NE Flank Ascent',
    x1: 27.5,
    y1: -14.5,
    x2: 16.8,
    y2: -8.3,
    halfWidth: 3.0,
    bottomHalfWidth: 4.4,
    topHalfWidth: 3.0,
    lipBlend: 1.25,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.25,
    stepCount: 11,
  },
  {
    id: 'fk_ramp_central_t2_sw',
    label: 'Crown Dais SW Flared Steps',
    x1: -9.8,
    y1: 14.5,
    x2: -4.2,
    y2: 5.6,
    halfWidth: 2.35,
    bottomHalfWidth: 3.4,
    topHalfWidth: 2.35,
    lipBlend: 1.15,
    organicFlared: true,
    fromElevation: 1.25,
    toElevation: 2.6,
    stepCount: 10,
  },
  {
    id: 'fk_ramp_central_t2_se',
    label: 'Crown Dais SE Flared Steps',
    x1: 12.6,
    y1: 13.6,
    x2: 7.4,
    y2: 5.0,
    halfWidth: 2.35,
    bottomHalfWidth: 3.4,
    topHalfWidth: 2.35,
    lipBlend: 1.15,
    organicFlared: true,
    fromElevation: 1.25,
    toElevation: 2.6,
    stepCount: 10,
  },

  // West Wing: Sunken Ossuary Promontory — 2 Wide Flank Approaches (30u clear of SW Viaduct!) + 1 Reliquary Summit Ascent
  {
    id: 'fk_ramp_west_s',
    label: 'Ossuary Basin South Ramp',
    x1: -93.0,
    y1: 12.8,
    x2: -93.0,
    y2: 2.8,
    halfWidth: 3.2,
    bottomHalfWidth: 4.6,
    topHalfWidth: 3.2,
    lipBlend: 1.3,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.2,
    stepCount: 11,
  },
  {
    id: 'fk_ramp_west_n',
    label: 'Ossuary North Ridge Ramp',
    x1: -95.0,
    y1: -44.0,
    x2: -95.0,
    y2: -33.8,
    halfWidth: 3.2,
    bottomHalfWidth: 4.6,
    topHalfWidth: 3.2,
    lipBlend: 1.3,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.2,
    stepCount: 11,
  },
  {
    id: 'fk_ramp_west_t2',
    label: 'Reliquary Summit Flared Steps',
    x1: -85.2,
    y1: -7.5,
    x2: -94.8,
    y2: -14.8,
    halfWidth: 2.35,
    bottomHalfWidth: 3.3,
    topHalfWidth: 2.35,
    lipBlend: 1.1,
    organicFlared: true,
    fromElevation: 1.2,
    toElevation: 2.45,
    stepCount: 10,
  },

  // High NE Shattered Belfry Acropolis — 2 Wide Flank Approaches (25u clear of ESE Viaduct!) + 1 Belltower Shrine Ascent
  {
    id: 'fk_ramp_east_s',
    label: 'Belfry Court South Ramp',
    x1: 91.0,
    y1: 3.0,
    x2: 91.0,
    y2: -7.0,
    halfWidth: 3.2,
    bottomHalfWidth: 4.7,
    topHalfWidth: 3.2,
    lipBlend: 1.3,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.3,
    stepCount: 11,
  },
  {
    id: 'fk_ramp_east_n',
    label: 'Belfry North Ridge Ramp',
    x1: 92.0,
    y1: -58.0,
    x2: 92.0,
    y2: -47.8,
    halfWidth: 3.2,
    bottomHalfWidth: 4.7,
    topHalfWidth: 3.2,
    lipBlend: 1.3,
    organicFlared: true,
    fromElevation: 0.0,
    toElevation: 1.3,
    stepCount: 11,
  },
  {
    id: 'fk_ramp_east_t2',
    label: 'Belfry Shrine Summit Flared Steps',
    x1: 83.2,
    y1: -17.2,
    x2: 92.6,
    y2: -26.2,
    halfWidth: 2.4,
    bottomHalfWidth: 3.4,
    topHalfWidth: 2.4,
    lipBlend: 1.15,
    organicFlared: true,
    fromElevation: 1.3,
    toElevation: 2.7,
    stepCount: 11,
  },
];

// Single purposeful Crucible Forge Choke Arch framing the NNW Extraction Cove (8u clear of NNW Forge Viaduct!)
const FEED_KING_CHOKE_GATES: ChokeGateSpec[] = [
  {
    id: 'fk_gate_north_forge',
    label: 'Crucible Forge Throat Arch',
    x: -16.0,
    y: -62.5,
    halfSpan: 6.2,
    orientation: 'horizontal',
    elevation: 0.0,
    archHeight: 6.8,
  },
];

// Crooked S-Curving 270° Rapids Canyon Gorge with wide roaring rapids coves (7.4-9.2u halfW)
// and perpendicular narrowed viaduct throats (4.5u halfW) -> ~166 smooth spline vertices (shader-ready & 60 FPS)
const FEED_KING_RIVER: RiverZoneSpec = {
  id: 'fk_black_water_river',
  label: 'Crooked 270° Rapids Canyon Gorge',
  shoreCurbWidth: 1.1,
  flowDirX: 0.65,
  flowDirY: 0.76,
  polygon: makeOrganicRiverRibbon(
    [
      { x: -46.0, y: 42.0, halfW: 6.8 },
      { x: -50.5, y: 26.0, halfW: 7.4 },
      { x: -54.0, y: 16.0, halfW: 4.5 }, // SW Bone-Rib Viaduct throat (-20° bridge)
      { x: -57.5, y: 6.0, halfW: 7.8 },
      { x: -61.0, y: -14.0, halfW: 9.2 }, // NW roaring rapids cove
      { x: -50.0, y: -33.0, halfW: 8.4 },
      { x: -30.0, y: -41.5, halfW: 7.2 },
      { x: -14.0, y: -45.0, halfW: 4.5 }, // NNW Forge Viaduct throat (+78° bridge)
      { x: 2.0, y: -48.5, halfW: 7.6 },
      { x: 27.0, y: -44.5, halfW: 9.0 }, // NE wide canyon basin
      { x: 49.5, y: -31.5, halfW: 8.6 },
      { x: 57.8, y: -6.7, halfW: 7.4 },
      { x: 53.0, y: 4.0, halfW: 4.5 }, // ESE Belfry Viaduct throat (+24° bridge)
      { x: 48.2, y: 14.7, halfW: 7.4 },
      { x: 48.0, y: 32.0, halfW: 8.2 },
      { x: 42.0, y: 46.0, halfW: 6.4 },
    ],
    5,
    6,
  ),
};

// Three Angled Multi-Arch Stone Viaducts breaking mirror symmetry with 19-30u open landing plazas on BOTH banks!
const FEED_KING_WEST_BRIDGE = makeAngledBridgeSpec(
  'fk_west_bridge',
  'SW Bone-Rib Viaduct',
  -54.0,
  16.0,
  19.0,
  8.4,
  -0.35, // -20 deg
  true,
);

const FEED_KING_NORTH_BRIDGE = makeAngledBridgeSpec(
  'fk_north_bridge',
  'NNW Crucible Forge Viaduct',
  -14.0,
  -45.0,
  19.0,
  8.6,
  1.36, // +78 deg
  true,
);

const FEED_KING_EAST_BRIDGE = makeAngledBridgeSpec(
  'fk_east_bridge',
  'ESE Shattered Belfry Viaduct',
  53.0,
  4.0,
  19.0,
  8.4,
  0.42, // +24 deg
  true,
);

const FEED_KING_BRIDGES: BridgeSpanSpec[] = [
  FEED_KING_WEST_BRIDGE,
  FEED_KING_NORTH_BRIDGE,
  FEED_KING_EAST_BRIDGE,
];

// PURPOSEFUL THEMATIC ZONE HAZARDS (Zero random scatter!)
// Zone A — THE CRUCIBLE FORGE (NNW Forge Cove & Smelter Flanks): 4 Rhythmic Ember Grates
const FEED_KING_EMBER_GRATES: EmberGrateSpec[] = [
  { id: 'fk_forge_grate_nw', label: 'Crucible West Foundry Grate', x: -37.0, y: -62.5, halfW: 3.6, halfH: 3.6, cycleSec: 4.6, phaseOffset: 0.0 },
  { id: 'fk_forge_grate_ne', label: 'Crucible East Foundry Grate', x: 7.0, y: -64.5, halfW: 3.6, halfH: 3.6, cycleSec: 4.6, phaseOffset: 2.3 },
  { id: 'fk_forge_grate_w', label: 'West Forge Rim Hearth', x: -58.0, y: -54.0, halfW: 3.4, halfH: 3.4, cycleSec: 4.8, phaseOffset: 1.2 },
  { id: 'fk_forge_grate_e', label: 'East Forge Rim Hearth', x: 35.0, y: -61.5, halfW: 3.4, halfH: 3.4, cycleSec: 4.8, phaseOffset: 3.5 },
];

// Zone B — THE SUNKEN OSSUARY (Deep SW Well Basin): 3 Catacomb Mist Vents
const FEED_KING_MIST_VENTS: MistVentZoneSpec[] = [
  { id: 'fk_ossuary_mist_w', label: 'Ossuary Deep West Vent', x: -94.0, y: 39.0, radius: 5.0 },
  { id: 'fk_ossuary_mist_e', label: 'Ossuary Inner Seep Vent', x: -68.0, y: 31.0, radius: 4.6 },
  { id: 'fk_ossuary_mist_s', label: 'Ossuary Basin South Vent', x: -78.0, y: 54.0, radius: 5.0 },
];

// Zone C — THE SHATTERED BELFRY (SE Arcane Ritual Court & Cliff Overlook): 4 Arcane Pulse Sigils
const FEED_KING_ARCANE_TRAPS: ArcanePulseTrapSpec[] = [
  { id: 'fk_belfry_pulse_w', label: 'Belfry West Ritual Sigil', x: 69.0, y: 31.0, radius: 5.0, periodBeats: 4, phaseOffset: 0 },
  { id: 'fk_belfry_pulse_e', label: 'Belfry East Ritual Sigil', x: 96.0, y: 26.0, radius: 5.0, periodBeats: 4, phaseOffset: 2 },
  { id: 'fk_belfry_pulse_s', label: 'Belfry South Altar Sigil', x: 75.0, y: 51.0, radius: 5.0, periodBeats: 4, phaseOffset: 1 },
  { id: 'fk_belfry_pulse_n', label: 'Belfry North Watch Sigil', x: 67.0, y: -54.0, radius: 4.8, periodBeats: 4, phaseOffset: 3 },
];

// Authored ceremonial braziers framing hero ascents & thematic zone centerpieces
const FEED_KING_CEREMONIAL_BRAZIERS: LevelPoint[] = [
  { x: -9.5, y: 36.0 }, // Grand Bone-Nave South Ascent West Flame
  { x: 5.5, y: 36.0 }, // Grand Bone-Nave South Ascent East Flame
  { x: -24.5, y: -76.5 }, // Crucible Forge Extraction West Brazier
  { x: -7.5, y: -76.5 }, // Crucible Forge Extraction East Brazier
  { x: -71.5, y: 42.5 }, // Sunken Ossuary Well Sentinel Brazier
  { x: 87.0, y: -33.0 }, // Shattered Belfry Acropolis Sentinel Brazier
  { x: -8.0, y: 63.0 }, // Grand South Entry West Flame
  { x: 16.0, y: 63.0 }, // Grand South Entry East Flame
];

// 5 Towering Curved Bone-Cathedral Rib-Vault Arches framing major vistas
const FEED_KING_RIB_ARCHES: RibArchSpec[] = [
  { id: 'fk_rib_south_outer', x: 2.5, y: 55.0, span: 17.5, height: 12.4, angleRad: 0.08, elevation: 0.0 },
  { id: 'fk_rib_south_inner', x: -0.5, y: 43.0, span: 16.5, height: 13.0, angleRad: -0.07, elevation: 0.0, brokenTip: true },
  { id: 'fk_rib_citadel_crown', x: 1.5, y: 0.5, span: 23.0, height: 13.8, angleRad: 0.24, elevation: 1.25 },
  { id: 'fk_rib_ossuary_hook', x: -96.0, y: 24.0, span: 16.0, height: 11.4, angleRad: -0.52, elevation: 0.0 },
  { id: 'fk_rib_belfry_court', x: 85.0, y: 36.0, span: 16.5, height: 11.8, angleRad: 0.46, elevation: 0.0, brokenTip: true },
];

// 2 Sculpted 3D Landmark Setpieces: Crucible Forge Foundry & Ruined Belfry Belltower
const FEED_KING_SETPIECES: GothicSetpieceSpec[] = [
  {
    id: 'fk_setpiece_forge_foundry',
    kind: 'forge_foundry',
    x: -28.0,
    y: -70.5,
    elevation: 0.0,
    angleRad: 0.32,
    scale: 1.12,
  },
  {
    id: 'fk_setpiece_ruined_belltower',
    kind: 'ruined_belltower',
    x: 102.5,
    y: -36.0,
    elevation: 2.7,
    angleRad: -0.45,
    scale: 1.1,
  },
];

// 6 Branching Glowing Glitch-Fissure Veins fracturing stone decks & terraces
const FEED_KING_GLITCH_FISSURES: GlitchFissureSpec[] = [
  {
    id: 'fk_fissure_south_spine',
    width: 0.85,
    color: '#A855F7',
    points: [
      { x: 14.0, y: 74.0 },
      { x: 8.5, y: 61.0 },
      { x: 13.5, y: 48.0 },
      { x: 24.5, y: 34.0 },
      { x: 31.0, y: 23.0 },
    ],
  },
  {
    id: 'fk_fissure_citadel_rift',
    width: 0.72,
    color: '#E879F9',
    points: [
      { x: -18.5, y: 18.0 },
      { x: -13.0, y: 7.0 },
      { x: -10.5, y: -4.5 },
      { x: -2.0, y: -11.5 },
      { x: 10.5, y: -11.0 },
    ],
  },
  {
    id: 'fk_fissure_forge_lava',
    width: 0.9,
    color: '#F97316',
    points: [
      { x: -42.0, y: -60.0 },
      { x: -31.0, y: -66.0 },
      { x: -21.0, y: -74.5 },
      { x: -9.5, y: -73.0 },
      { x: 4.0, y: -67.5 },
    ],
  },
  {
    id: 'fk_fissure_ossuary_basin',
    width: 0.82,
    color: '#38BDF8',
    points: [
      { x: -110.0, y: 40.0 },
      { x: -95.0, y: 32.0 },
      { x: -82.0, y: 42.0 },
      { x: -67.0, y: 50.0 },
      { x: -53.0, y: 60.0 },
    ],
  },
  {
    id: 'fk_fissure_ossuary_ridge',
    width: 0.68,
    color: '#A855F7',
    points: [
      { x: -116.0, y: -14.0 },
      { x: -107.0, y: -19.5 },
      { x: -99.0, y: -23.0 },
      { x: -87.0, y: -26.0 },
    ],
  },
  {
    id: 'fk_fissure_belfry_fault',
    width: 0.82,
    color: '#C084FC',
    points: [
      { x: 64.0, y: 52.0 },
      { x: 80.0, y: 40.0 },
      { x: 94.0, y: 19.0 },
      { x: 103.5, y: -2.0 },
      { x: 101.0, y: -18.0 },
      { x: 96.5, y: -30.0 },
    ],
  },
];

// 10 Floating Fractured Obsidian Monoliths tethered to outer cliff headlands by 3D catenary iron chains
const FEED_KING_ABYSS_MONOLITHS: AbyssMonolithSpec[] = [
  { id: 'fk_mono_nnw', x: -38.0, y: -106.0, elevationY: 3.2, radius: 5.4, height: 19.5, anchorX: -26.0, anchorY: -86.5, accentColor: '#F97316' },
  { id: 'fk_mono_nne', x: 34.0, y: -96.0, elevationY: 4.5, radius: 6.2, height: 22.0, anchorX: 28.0, anchorY: -73.0, accentColor: '#A855F7' },
  { id: 'fk_mono_ne_high', x: 138.0, y: -74.0, elevationY: 6.2, radius: 6.8, height: 25.0, anchorX: 117.0, anchorY: -55.0, accentColor: '#C084FC' },
  { id: 'fk_mono_e_belfry', x: 146.0, y: -16.0, elevationY: 3.8, radius: 5.8, height: 21.0, anchorX: 123.5, anchorY: -18.0, accentColor: '#38BDF8' },
  { id: 'fk_mono_se_spire', x: 135.0, y: 54.0, elevationY: 2.6, radius: 6.4, height: 20.5, anchorX: 112.0, anchorY: 42.0, accentColor: '#A855F7' },
  { id: 'fk_mono_s_east', x: 56.0, y: 98.0, elevationY: 1.8, radius: 5.5, height: 18.5, anchorX: 46.0, anchorY: 75.5, accentColor: '#E879F9' },
  { id: 'fk_mono_s_west', x: -52.0, y: 98.0, elevationY: 2.2, radius: 5.6, height: 19.0, anchorX: -48.0, anchorY: 75.0, accentColor: '#38BDF8' },
  { id: 'fk_mono_sw_hook', x: -144.0, y: 52.0, elevationY: 4.8, radius: 6.8, height: 24.5, anchorX: -120.0, anchorY: 36.0, accentColor: '#A855F7' },
  { id: 'fk_mono_w_ossuary', x: -146.0, y: -12.0, elevationY: 3.5, radius: 5.8, height: 21.5, anchorX: -119.5, anchorY: -12.0, accentColor: '#C084FC' },
  { id: 'fk_mono_nw_forge', x: -124.0, y: -76.0, elevationY: 5.4, radius: 6.5, height: 23.0, anchorX: -102.0, anchorY: -58.5, accentColor: '#F97316' },
];

function makeChokeGatePillars(gates: ChokeGateSpec[]): LevelObstacleSpec[] {
  const out: LevelObstacleSpec[] = [];
  for (const g of gates) {
    for (const side of [-1, 1]) {
      const px = g.orientation === 'horizontal' ? g.x + side * g.halfSpan : g.x;
      const py = g.orientation === 'vertical' ? g.y + side * g.halfSpan : g.y;
      out.push({
        id: `${g.id}_post_${side < 0 ? 'a' : 'b'}`,
        kind: 'wall',
        role: 'ruin_pillar',
        shape: 'circle',
        x: Number(px.toFixed(2)),
        y: Number(py.toFixed(2)),
        halfW: 1.05,
        halfH: 1.05,
        radius: 1.05,
        heightUnits: g.archHeight,
        blocksMovement: true,
        blocksProjectiles: true,
        blocksAllProjectiles: false,
        label: `${g.label} Pillar`,
        visualHidden: true,
      });
    }
  }
  return out;
}

function makeRibArchFootings(arches: RibArchSpec[]): LevelObstacleSpec[] {
  const out: LevelObstacleSpec[] = [];
  for (const a of arches) {
    const c = Math.cos(a.angleRad);
    const s = Math.sin(a.angleRad);
    const halfSpan = a.span * 0.5;
    for (const side of [-1, 1]) {
      const px = a.x + side * halfSpan * c;
      const py = a.y + side * halfSpan * s;
      out.push({
        id: `${a.id}_foot_${side < 0 ? 'l' : 'r'}`,
        kind: 'wall',
        role: 'ruin_pillar',
        shape: 'circle',
        x: Number(px.toFixed(2)),
        y: Number(py.toFixed(2)),
        halfW: 1.35,
        halfH: 1.35,
        radius: 1.35,
        heightUnits: 4.5,
        blocksMovement: true,
        blocksProjectiles: true,
        blocksAllProjectiles: true,
        label: 'Bone-Cathedral Rib Footing',
        visualHidden: true,
      });
    }
  }
  return out;
}

const FEED_KING_OBSTACLES: LevelObstacleSpec[] = [
  // Angled Viaduct Parapets & Corner Gate Tower Colliders for all 3 Viaducts + Crucible Choke Arch + Rib Arch Footings
  FEED_KING_WEST_BRIDGE.leftParapet,
  FEED_KING_WEST_BRIDGE.rightParapet,
  ...FEED_KING_WEST_BRIDGE.pillars,
  FEED_KING_NORTH_BRIDGE.leftParapet,
  FEED_KING_NORTH_BRIDGE.rightParapet,
  ...FEED_KING_NORTH_BRIDGE.pillars,
  FEED_KING_EAST_BRIDGE.leftParapet,
  FEED_KING_EAST_BRIDGE.rightParapet,
  ...FEED_KING_EAST_BRIDGE.pillars,
  ...makeChokeGatePillars(FEED_KING_CHOKE_GATES),
  ...makeRibArchFootings(FEED_KING_RIB_ARCHES),

  // ZONE A — THE CRUCIBLE FORGE: Sculpted Forge Foundry Basin Collider & Opposing Anvil Monolith
  {
    id: 'fk_forge_foundry_collider',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -28.0,
    y: -70.5,
    halfW: 4.2,
    halfH: 4.2,
    radius: 4.2,
    heightUnits: 5.5,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Crucible Forge Foundry',
    visualHidden: true,
  },
  {
    id: 'fk_pillar_forge_anvil_e',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -2.0,
    y: -71.0,
    halfW: 1.9,
    halfH: 1.9,
    radius: 1.9,
    heightUnits: 5.4,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Crucible East Anvil Monolith',
    spriteKey: 'fk_ruin_pillar',
  },

  // ZONE B — THE SUNKEN OSSUARY: Stone Well Centerpiece & Cliffside Bone-Vault Colonnade
  {
    id: 'fk_ossuary_well',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: -80.0,
    y: 41.0,
    halfW: 3.4,
    halfH: 3.4,
    radius: 3.4,
    heightUnits: 2.0,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Sunken Ossuary Stone Well',
    spriteKey: 'fk_stone_well',
  },
  {
    id: 'fk_pillar_ossuary_cliff_w',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -112.0,
    y: 26.0,
    halfW: 1.9,
    halfH: 1.9,
    radius: 1.9,
    heightUnits: 5.2,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Ossuary West Vault Column',
    spriteKey: 'fk_ruin_pillar',
  },
  {
    id: 'fk_pillar_ossuary_cliff_sw',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -99.0,
    y: 52.0,
    halfW: 1.9,
    halfH: 1.9,
    radius: 1.9,
    heightUnits: 4.8,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Ossuary SW Vault Column',
    spriteKey: 'fk_ruin_pillar',
  },
  {
    id: 'fk_pillar_ossuary_cliff_s',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -64.0,
    y: 61.0,
    halfW: 1.85,
    halfH: 1.85,
    radius: 1.85,
    heightUnits: 4.6,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Ossuary Basin Sentinel Column',
    spriteKey: 'fk_ruin_pillar',
  },

  // ZONE C — THE SHATTERED BELFRY: Ruined Belltower Base Collider & SE Ritual Overlook Colonnade
  {
    id: 'fk_belfry_belltower_collider',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 102.5,
    y: -36.0,
    halfW: 3.1,
    halfH: 3.1,
    radius: 3.1,
    heightUnits: 12.0,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Ruined Belfry Belltower',
    visualHidden: true,
  },
  {
    id: 'fk_pillar_belfry_cliff_e',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 109.0,
    y: 22.0,
    halfW: 1.9,
    halfH: 1.9,
    radius: 1.9,
    heightUnits: 5.2,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Belfry East Sentinel Column',
    spriteKey: 'fk_ruin_pillar',
  },
  {
    id: 'fk_pillar_belfry_cliff_se',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 96.0,
    y: 47.0,
    halfW: 1.9,
    halfH: 1.9,
    radius: 1.9,
    heightUnits: 4.8,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Belfry SE Sentinel Column',
    spriteKey: 'fk_ruin_pillar',
  },
  {
    id: 'fk_pillar_belfry_cliff_s',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 63.0,
    y: 61.5,
    halfW: 1.85,
    halfH: 1.85,
    radius: 1.85,
    heightUnits: 4.6,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Belfry Court Watch Column',
    spriteKey: 'fk_ruin_pillar',
  },
];

// =========================================================================
// BUILD TRACK 02 (THE FAITHFUL) STANDALONE OBJECTS
// =========================================================================
const FATEFUL_BOUNDARY: LevelPoint[] = [
  { x: -44.0, y: -21.5 },
  { x: -7.0, y: -21.5 },
  { x: -7.0, y: -23.0 },
  { x: 7.0, y: -23.0 },
  { x: 7.0, y: -21.5 },
  { x: 44.0, y: -21.5 },
  { x: 44.0, y: 15.5 },
  { x: 10.0, y: 15.5 },
  { x: 10.0, y: 29.5 },
  { x: -44.0, y: 29.5 },
];

const FATEFUL_OBSTACLES: LevelObstacleSpec[] = [
  // Continuous Stormy Sanctuary Stone Hospital Outer Walls (with arched storm windows & rounded corner piers)
  makeWallSegment('er_wall_n_left', -44.8, -22.4, -5.8, -22.4, 1.9, 3.25, 'North Trauma Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'storm_windows',
  }),
  makeWallSegment('er_wall_n_right', 5.8, -22.4, 44.8, -22.4, 1.9, 3.25, 'North Trauma Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'storm_windows',
  }),
  makeWallSegment('er_wall_west', -44.9, -22.4, -44.9, 30.4, 1.9, 3.1, 'West Ward Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
  }),
  makeWallSegment('er_wall_east', 44.9, -22.4, 44.9, 16.4, 1.9, 3.1, 'East Triage Outer Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
  }),
  makeWallSegment('er_wall_s_east', 10.8, 16.4, 44.9, 16.4, 1.9, 2.55, 'South Trauma Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
  }),
  makeWallSegment('er_wall_s_step', 10.8, 16.4, 10.8, 30.4, 1.9, 2.55, 'Ambulance Bay Step Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
  }),
  makeWallSegment('er_wall_s_bay', -44.9, 30.4, 10.8, 30.4, 1.9, 2.5, 'Ambulance Bay South Wall', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
  }),

  // Standalone EXIT Alcove Flanking Vertical Wing Walls
  makeWallSegment('er_exit_wing_left', -13.5, -21.5, -13.5, -14.9, 2.0, 2.95, 'Exit Alcove Left Pillar', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'sconces',
  }),
  makeWallSegment('er_exit_wing_right', 13.5, -21.5, 13.5, -14.9, 2.0, 2.95, 'Exit Alcove Right Pillar', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'sconces',
  }),

  // Standalone SW Ambulance Bay Divider Wall flanking Orthogonal Gothic Archway (8u) & East Breach
  makeWallSegment('er_sw_arch_wall_west', -44.0, 12.5, -33.5, 12.5, 2.0, 2.7, 'Ward Arch Wall West', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'sconces',
  }),
  makeWallSegment('er_sw_arch_wall_mid', -25.5, 12.5, -18.5, 12.5, 2.0, 2.7, 'Breached Arch Pillar', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'sconces',
  }),

  // Standalone East Triage Divider Walls with 3 Enlarged Doorways (Upper 7u, Central 9u, Lower 6u)
  makeWallSegment('er_east_divider_north', 18.5, -14.5, 18.5, -5.5, 2.0, 2.85, 'Triage Divider North', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'sconces',
  }),
  makeWallSegment('er_east_divider_south', 18.5, 3.5, 18.5, 9.5, 2.0, 2.85, 'Triage Divider South', {
    spriteKey: 'fateful_wall_masonry',
    wallStyle: 'hospital',
    wallFeature: 'sconces',
  }),

  // Standalone Octagonal Nurses' Station Desk (Dead Zone: blocks movement & enemy shots)
  {
    id: 'er_nurses_station',
    kind: 'desk',
    role: 'desk',
    shape: 'polygon',
    x: 0.0,
    y: -1.5,
    halfW: 6.8,
    halfH: 5.2,
    polygon: makeOctagonPolygon(0.0, -1.5, 6.8, 5.2, 2.1),
    heightUnits: 1.75,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: "Nurses' Station Desk",
    spriteKey: 'fateful_desk',
  },

  // Standalone Collapsed MRI Hole (Ground Dead Zone: impassable chasm rim, shots fly over)
  {
    id: 'er_mri_pit',
    kind: 'mri_pit',
    role: 'pit',
    shape: 'polygon',
    x: -29.0,
    y: -5.5,
    halfW: 7.0,
    halfH: 5.0,
    polygon: makeJaggedEllipsePolygon(-29.0, -5.5, 7.0, 5.0, 14),
    heightUnits: 0.25,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: 'Collapsed MRI Crater',
    spriteKey: 'fateful_mri_pit',
  },

  // Standalone Wrecked Corner Stretcher (compact angled gurney with 360-degree walk-through space)
  {
    id: 'er_triage_barricade',
    kind: 'stretcher',
    role: 'stretcher',
    shape: 'obb',
    x: 30.0,
    y: 1.0,
    halfW: 2.35,
    halfH: 1.05,
    angleRad: -0.45,
    heightUnits: 1.2,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: 'Triage Stretcher',
    spriteKey: 'fateful_stretcher',
  },
];

// =========================================================================
// TRACK 03: CURSERY RHYMEZ — POSSESSED DOLLHOUSE & ATTIC NURSERY (108 x 72)
// =========================================================================
const DOLLHOUSE_BOUNDARY: LevelPoint[] = [
  { x: -14.0, y: -24.0 },
  { x: 14.0, y: -24.0 },
  { x: 14.0, y: -20.5 },
  { x: 42.5, y: -20.5 },
  { x: 44.0, y: -14.0 },
  { x: 44.0, y: 17.5 },
  { x: 38.0, y: 24.0 },
  { x: 14.5, y: 24.0 },
  { x: 11.0, y: 26.5 },
  { x: -11.0, y: 26.5 },
  { x: -14.5, y: 24.0 },
  { x: -38.0, y: 24.0 },
  { x: -44.0, y: 17.5 },
  { x: -44.0, y: -14.0 },
  { x: -42.5, y: -20.5 },
  { x: -14.0, y: -20.5 },
];

const DOLLHOUSE_MIST_VENTS: MistVentZoneSpec[] = [
  { id: 'dh_mist_nw', label: 'Toxic Nursery Mist Vent', x: -29.5, y: -13.5, radius: 3.4 },
  { id: 'dh_mist_sw', label: 'Toxic Nursery Mist Vent', x: -14.0, y: 14.5, radius: 3.2 },
  { id: 'dh_mist_se', label: 'Toxic Nursery Mist Vent', x: 32.5, y: 14.5, radius: 3.5 },
];

const DOLLHOUSE_OBSTACLES: LevelObstacleSpec[] = [
  // Outer Dollhouse Wainscoting & Peeling Wallpaper Perimeter Walls
  makeWallSegment('dh_wall_n_alcove_left', -14.4, -24.5, -5.2, -24.5, 2.0, 3.05, 'Toybox Alcove North Left', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_n_alcove_right', 5.2, -24.5, 14.4, -24.5, 2.0, 3.05, 'Toybox Alcove North Right', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  // Physics-only threshold behind Toybox Extraction Archway so hero cannot clip north
  {
    id: 'dh_wall_n_arch_threshold',
    kind: 'wall',
    role: 'wall',
    shape: 'rect',
    x: 0.0,
    y: -24.5,
    halfW: 5.4,
    halfH: 1.05,
    heightUnits: 3.0,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Toybox Extraction Threshold',
    visualHidden: true,
  },
  makeWallSegment('dh_wall_n_west', -43.0, -21.0, -14.0, -21.0, 2.0, 2.95, 'West Attic North Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'storm_windows',
  }),
  makeWallSegment('dh_wall_n_east', 14.0, -21.0, 43.0, -21.0, 2.0, 2.95, 'East Attic North Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'storm_windows',
  }),
  makeWallSegment('dh_wall_alcove_left', -14.4, -24.5, -14.4, -17.2, 2.0, 2.95, 'Toybox Alcove Left Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'sconces',
  }),
  makeWallSegment('dh_wall_alcove_right', 14.4, -24.5, 14.4, -17.2, 2.0, 2.95, 'Toybox Alcove Right Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'sconces',
  }),
  makeWallSegment('dh_wall_west_main', -44.6, -14.5, -44.6, 17.8, 2.0, 2.8, 'West Dollhouse Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_east_main', 44.6, -14.5, 44.6, 17.8, 2.0, 2.8, 'East Dollhouse Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_sw_diag', -44.6, 17.8, -38.0, 24.5, 2.0, 2.6, 'SW Corner Bevel Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_se_diag', 44.6, 17.8, 38.0, 24.5, 2.0, 2.6, 'SE Corner Bevel Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_s_west', -38.0, 24.5, -14.5, 24.5, 2.0, 2.5, 'South Nursery Wall West', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_s_center', -11.5, 27.0, 11.5, 27.0, 2.0, 2.5, 'South Entry Landing Wall', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),
  makeWallSegment('dh_wall_s_east', 14.5, 24.5, 38.0, 24.5, 2.0, 2.5, 'South Nursery Wall East', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
  }),

  // West Interior Divider: Humpty's Cracked Brick Nursery Wall (flanks a wide 9.5u center arch + huge N/S passages)
  makeWallSegment('dh_humpty_wall_north', -19.5, -12.0, -19.5, -4.5, 2.0, 2.85, "Humpty's Cracked Wall North", {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'sconces',
  }),
  makeWallSegment('dh_humpty_wall_south', -19.5, 6.0, -19.5, 13.5, 2.0, 2.85, "Humpty's Cracked Wall South", {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'sconces',
  }),

  // East Interior Divider: Attic Clockwork Gallery Partition (wide N, Center, and S doorways for fluid kiting)
  makeWallSegment('dh_east_partition_north', 18.5, -12.5, 18.5, -5.0, 2.0, 2.85, 'Clockwork Partition North', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'sconces',
  }),
  makeWallSegment('dh_east_partition_south', 18.5, 4.5, 18.5, 12.0, 2.0, 2.85, 'Clockwork Partition South', {
    spriteKey: 'dh_wall_wainscot',
    wallStyle: 'dollhouse',
    wallFeature: 'sconces',
  }),

  // Central Dead-Zone Landmark: Music-Box Crib Island (clean 360-degree kiting loop!)
  {
    id: 'dh_music_box_crib',
    kind: 'desk',
    role: 'desk',
    shape: 'polygon',
    x: 0.0,
    y: 0.5,
    halfW: 5.2,
    halfH: 3.9,
    polygon: makeOctagonPolygon(0.0, 0.5, 5.2, 3.9, 1.5),
    heightUnits: 2.0,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Music-Box Crib Island',
    spriteKey: 'dh_music_box_crib',
  },

  // East Wing Landmark: Giant Cracked Cuckoo Clock Tower & Attic Staircase Landing
  {
    id: 'dh_cuckoo_clock',
    kind: 'desk',
    role: 'desk',
    shape: 'polygon',
    x: 31.5,
    y: -3.5,
    halfW: 4.2,
    halfH: 3.6,
    polygon: makeOctagonPolygon(31.5, -3.5, 4.2, 3.6, 1.2),
    heightUnits: 3.4,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Giant Cuckoo Clock Tower',
    spriteKey: 'dh_cuckoo_clock',
  },

  // Unique Tape 03 Pit Hazards: Snapping Wind-Up Gear Craters (impassable dead-zones + rim GEAR SNAP! trap)
  {
    id: 'dh_gear_crater_west',
    kind: 'gear_crater',
    role: 'pit',
    shape: 'polygon',
    x: -32.0,
    y: 0.5,
    halfW: 4.4,
    halfH: 3.3,
    polygon: makeJaggedEllipsePolygon(-32.0, 0.5, 4.4, 3.3, 12),
    heightUnits: 0.25,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: 'Snapping Wind-Up Gear Crater',
    spriteKey: 'dh_gear_crater',
  },
  {
    id: 'dh_gear_crater_east',
    kind: 'gear_crater',
    role: 'pit',
    shape: 'polygon',
    x: 26.5,
    y: 12.0,
    halfW: 3.6,
    halfH: 2.7,
    polygon: makeJaggedEllipsePolygon(26.5, 12.0, 3.6, 2.7, 12),
    heightUnits: 0.25,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: 'Snapping Wind-Up Gear Crater',
    spriteKey: 'dh_gear_crater',
  },

  // Dollhouse Tactile Props: Overturned Wooden Toy Blocks & Rusted Pumpkin Wind-Up Cages
  {
    id: 'dh_toy_blocks_sw',
    kind: 'stretcher',
    role: 'stretcher',
    shape: 'circle',
    x: -33.0,
    y: 13.0,
    halfW: 2.3,
    halfH: 2.1,
    radius: 2.2,
    heightUnits: 1.65,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Overturned Occult Toy Blocks',
    spriteKey: 'dh_toy_blocks',
  },
  {
    id: 'dh_toy_blocks_ne',
    kind: 'stretcher',
    role: 'stretcher',
    shape: 'circle',
    x: 24.5,
    y: -14.0,
    halfW: 2.1,
    halfH: 1.9,
    radius: 2.0,
    heightUnits: 1.55,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Overturned Occult Toy Blocks',
    spriteKey: 'dh_toy_blocks',
    flipX: true,
  },
  {
    id: 'dh_pumpkin_cage_nw',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: -24.5,
    y: -15.5,
    halfW: 1.75,
    halfH: 1.75,
    radius: 1.75,
    heightUnits: 2.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Wind-Up Pumpkin Cage',
    spriteKey: 'dh_pumpkin_cage',
  },
  {
    id: 'dh_pumpkin_cage_se',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: 37.5,
    y: 9.0,
    halfW: 1.75,
    halfH: 1.75,
    radius: 1.75,
    heightUnits: 2.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Wind-Up Pumpkin Cage',
    spriteKey: 'dh_pumpkin_cage',
    flipX: true,
  },

  // Tangled Marionette String Pillars framing the Central Nursery Ring
  {
    id: 'dh_marionette_nw',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -10.5,
    y: -10.5,
    halfW: 1.25,
    halfH: 1.25,
    radius: 1.2,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Marionette String Pillar',
    spriteKey: 'dh_marionette_pillar',
  },
  {
    id: 'dh_marionette_ne',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 10.5,
    y: -10.5,
    halfW: 1.25,
    halfH: 1.25,
    radius: 1.2,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Marionette String Pillar',
    spriteKey: 'dh_marionette_pillar',
    flipX: true,
  },
  {
    id: 'dh_marionette_sw',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -10.5,
    y: 12.5,
    halfW: 1.25,
    halfH: 1.25,
    radius: 1.2,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Marionette String Pillar',
    spriteKey: 'dh_marionette_pillar',
  },
  {
    id: 'dh_marionette_se',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 10.5,
    y: 12.5,
    halfW: 1.25,
    halfH: 1.25,
    radius: 1.2,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Marionette String Pillar',
    spriteKey: 'dh_marionette_pillar',
    flipX: true,
  },
];

// =========================================================================
// ARCHIVE 04: STEEL AND FLESH — CYBER-FORGE & COSMIC BROADCAST SPIRE (36-CHUNK)
// =========================================================================
const STEELFLESH_BOUNDARY: LevelPoint[] = [
  { x: -14.8, y: -25.0 },
  { x: 14.8, y: -25.0 },
  { x: 14.8, y: -19.8 },
  { x: 38.5, y: -19.8 },
  { x: 45.2, y: -13.2 },
  { x: 45.2, y: 15.6 },
  { x: 37.8, y: 23.8 },
  { x: 14.2, y: 23.8 },
  { x: 11.2, y: 26.8 },
  { x: -11.2, y: 26.8 },
  { x: -14.2, y: 23.8 },
  { x: -37.8, y: 23.8 },
  { x: -45.2, y: 15.6 },
  { x: -45.2, y: -13.2 },
  { x: -38.5, y: -19.8 },
  { x: -14.8, y: -19.8 },
];

const STEELFLESH_CIRCUIT_CONDUITS: CircuitConduitSpec[] = [
  {
    id: 'sf_conduit_west_catwalk',
    label: 'West Containment Conduit',
    x1: -26.5,
    y1: -11.5,
    x2: -26.5,
    y2: 11.5,
    halfWidth: 1.55,
    phaseOffset: 0,
  },
  {
    id: 'sf_conduit_east_rift',
    label: 'East Frequency Conduit',
    x1: 23.5,
    y1: -11.5,
    x2: 23.5,
    y2: 11.5,
    halfWidth: 1.55,
    phaseOffset: 1,
  },
  {
    id: 'sf_conduit_south_bus',
    label: 'South Broadcast Bus',
    x1: -12.5,
    y1: 14.5,
    x2: 12.5,
    y2: 14.5,
    halfWidth: 1.45,
    phaseOffset: 0,
  },
  {
    id: 'sf_conduit_north_bus',
    label: 'North Spire Bus',
    x1: -11.5,
    y1: -12.2,
    x2: 11.5,
    y2: -12.2,
    halfWidth: 1.45,
    phaseOffset: 1,
  },
];

const STEELFLESH_GRAVITY_WELLS: GravityWellZoneSpec[] = [
  {
    id: 'sf_grav_east_rift_n',
    label: 'Psychonaut Gravity Well',
    x: 34.5,
    y: -12.5,
    radius: 4.1,
    pullStrength: 1.55,
  },
  {
    id: 'sf_grav_east_rift_s',
    label: 'Psychonaut Gravity Well',
    x: 33.5,
    y: 12.2,
    radius: 4.2,
    pullStrength: 1.55,
  },
  {
    id: 'sf_grav_west_lab',
    label: 'Containment Singularity Ring',
    x: -34.0,
    y: 12.8,
    radius: 3.9,
    pullStrength: 1.45,
  },
];

const STEELFLESH_OBSTACLES: LevelObstacleSpec[] = [
  // Outer Cyber-Forge Bulkhead Perimeter Walls framing the Broadcast Voice Spire Extraction Gate
  makeWallSegment('sf_wall_n_alcove_left', -14.8, -25.0, -5.6, -25.0, 2.0, 3.15, 'Spire Alcove North Left', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_n_alcove_right', 5.6, -25.0, 14.8, -25.0, 2.0, 3.15, 'Spire Alcove North Right', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  // Physics-only threshold behind Broadcast Voice Spire Extraction Archway so hero cannot clip north
  {
    id: 'sf_wall_n_arch_threshold',
    kind: 'wall',
    role: 'wall',
    shape: 'rect',
    x: 0.0,
    y: -25.0,
    halfW: 5.8,
    halfH: 1.05,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Broadcast Spire Extraction Threshold',
    visualHidden: true,
  },
  makeWallSegment('sf_wall_n_west', -38.5, -19.8, -14.8, -19.8, 2.0, 3.0, 'West Lab North Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'storm_windows',
  }),
  makeWallSegment('sf_wall_n_east', 14.8, -19.8, 38.5, -19.8, 2.0, 3.0, 'East Rift North Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'storm_windows',
  }),
  makeWallSegment('sf_wall_nw_diag', -45.2, -13.2, -38.5, -19.8, 2.0, 2.95, 'NW Forge Chamfer Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_ne_diag', 38.5, -19.8, 45.2, -13.2, 2.0, 2.95, 'NE Rift Chamfer Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_alcove_left', -14.8, -25.0, -14.8, -17.6, 2.0, 3.0, 'Spire Alcove Left Wall', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'sconces',
  }),
  makeWallSegment('sf_wall_alcove_right', 14.8, -25.0, 14.8, -17.6, 2.0, 3.0, 'Spire Alcove Right Wall', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'sconces',
  }),
  makeWallSegment('sf_wall_west_main', -45.2, -13.2, -45.2, 15.6, 2.0, 2.85, 'West Containment Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_east_main', 45.2, -13.2, 45.2, 15.6, 2.0, 2.85, 'East Psychonaut Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_sw_diag', -45.2, 15.6, -37.8, 23.8, 2.0, 2.65, 'SW Catwalk Bevel Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_se_diag', 45.2, 15.6, 37.8, 23.8, 2.0, 2.65, 'SE Rift Bevel Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_s_west', -37.8, 23.8, -14.2, 23.8, 2.0, 2.55, 'South Containment Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_s_center', -11.2, 26.8, 11.2, 26.8, 2.0, 2.55, 'South Drop-Deck Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),
  makeWallSegment('sf_wall_s_east', 14.2, 23.8, 37.8, 23.8, 2.0, 2.55, 'South Broadcast Bulkhead', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
  }),

  // Interior Cyber-Forge Bulkhead Dividers (wide 10u center catwalks + open north/south bypass lanes)
  makeWallSegment('sf_west_divider_n', -18.8, -11.8, -18.8, -5.0, 2.0, 2.9, 'Containment Wing Bulkhead N', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'sconces',
  }),
  makeWallSegment('sf_west_divider_s', -18.8, 5.2, -18.8, 12.2, 2.0, 2.9, 'Containment Wing Bulkhead S', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'sconces',
  }),
  makeWallSegment('sf_east_divider_n', 18.8, -11.8, 18.8, -5.0, 2.0, 2.9, 'Psychonaut Wing Bulkhead N', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'sconces',
  }),
  makeWallSegment('sf_east_divider_s', 18.8, 5.2, 18.8, 12.2, 2.0, 2.9, 'Psychonaut Wing Bulkhead S', {
    spriteKey: 'sf_wall_bulkhead',
    wallStyle: 'steel_and_flesh',
    wallFeature: 'sconces',
  }),

  // Central Spire Core Landmark: Molten Dragon-Core Conduit Pit (impassable pit with full 360-degree kiting loop!)
  {
    id: 'sf_dragon_core_pit',
    kind: 'dragon_core_pit',
    role: 'pit',
    shape: 'polygon',
    x: 0.0,
    y: 0.6,
    halfW: 4.8,
    halfH: 3.6,
    polygon: makeJaggedEllipsePolygon(0.0, 0.6, 4.8, 3.6, 12),
    heightUnits: 0.3,
    blocksMovement: true,
    blocksProjectiles: false,
    blocksAllProjectiles: false,
    label: 'Molten Dragon-Core Conduit Pit',
    spriteKey: 'sf_dragon_core_pit',
  },

  // West Wing Landmarks: Twin Shattered Primate Containment Cages ("No more cages, no more strings")
  {
    id: 'sf_primate_cage_nw',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: -35.2,
    y: -6.8,
    halfW: 2.8,
    halfH: 2.8,
    radius: 2.75,
    heightUnits: 2.85,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Shattered Primate Containment Cage',
    spriteKey: 'sf_containment_cage',
  },
  {
    id: 'sf_primate_cage_sw',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: -35.5,
    y: 3.6,
    halfW: 2.6,
    halfH: 2.6,
    radius: 2.55,
    heightUnits: 2.7,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Shattered Primate Containment Cage',
    spriteKey: 'sf_containment_cage',
    flipX: true,
  },

  // East Wing Landmark: Da Brig's Psychonaut Hover-Console & Rift Obelisk
  {
    id: 'sf_psychonaut_console',
    kind: 'desk',
    role: 'desk',
    shape: 'polygon',
    x: 33.0,
    y: -0.5,
    halfW: 3.8,
    halfH: 3.2,
    polygon: makeOctagonPolygon(33.0, -0.5, 3.8, 3.2, 1.1),
    heightUnits: 3.6,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: "Da Brig's Psychonaut Hover-Console",
    spriteKey: 'sf_psychonaut_console',
  },

  // Cyber-Forge Tactical Cover: 4 Sparking Neon Server Monoliths framing the Central Broadcast Core
  {
    id: 'sf_server_nw',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -10.8,
    y: -7.8,
    halfW: 1.45,
    halfH: 1.45,
    radius: 1.4,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Shattered Neon Server Monolith',
    spriteKey: 'sf_server_monolith',
  },
  {
    id: 'sf_server_ne',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 10.8,
    y: -7.8,
    halfW: 1.45,
    halfH: 1.45,
    radius: 1.4,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Shattered Neon Server Monolith',
    spriteKey: 'sf_server_monolith',
    flipX: true,
  },
  {
    id: 'sf_server_sw',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: -10.8,
    y: 9.2,
    halfW: 1.45,
    halfH: 1.45,
    radius: 1.4,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Shattered Neon Server Monolith',
    spriteKey: 'sf_server_monolith',
  },
  {
    id: 'sf_server_se',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 10.8,
    y: 9.2,
    halfW: 1.45,
    halfH: 1.45,
    radius: 1.4,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Shattered Neon Server Monolith',
    spriteKey: 'sf_server_monolith',
    flipX: true,
  },

  // Dragon-Claw Scorched Armor Barricades & Snapped Cybernetic Cable Pylons across the outer lanes
  {
    id: 'sf_barricade_sw',
    kind: 'stretcher',
    role: 'stretcher',
    shape: 'obb',
    x: -24.0,
    y: 17.5,
    halfW: 2.6,
    halfH: 1.25,
    angleRad: -0.24,
    heightUnits: 1.8,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Dragon-Claw Armor Barricade',
    spriteKey: 'sf_armor_barricade',
  },
  {
    id: 'sf_barricade_ne',
    kind: 'stretcher',
    role: 'stretcher',
    shape: 'obb',
    x: 24.5,
    y: -15.2,
    halfW: 2.6,
    halfH: 1.25,
    angleRad: 0.24,
    heightUnits: 1.8,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Dragon-Claw Armor Barricade',
    spriteKey: 'sf_armor_barricade',
    flipX: true,
  },
  {
    id: 'sf_cable_pylon_nw',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: -24.5,
    y: -15.0,
    halfW: 1.85,
    halfH: 1.85,
    radius: 1.8,
    heightUnits: 2.0,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Snapped Cybernetic Cable Pylon',
    spriteKey: 'sf_cable_pylon',
  },
  {
    id: 'sf_cable_pylon_se',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: 25.0,
    y: 17.8,
    halfW: 1.85,
    halfH: 1.85,
    radius: 1.8,
    heightUnits: 2.0,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Snapped Cybernetic Cable Pylon',
    spriteKey: 'sf_cable_pylon',
    flipX: true,
  },
];

export const HANDCRAFTED_LEVELS: Record<string, HandcraftedLevelLayout> = {
  // =========================================================================
  // ARCHIVE 01: FEED KING — SHATTERED BONE-CATHEDRAL CLIFFS (276 x 198)
  // =========================================================================
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    arenaName: 'Shattered Bone-Cathedral & Rapids Gorge',
    renderMode: 'painted_clifftop',
    biomeTheme: 'feed_king',
    maxRadius: 132,
    spawnPoint: { x: 4.0, y: 66.0 },
    landscapeWorldW: FEED_KING_WORLD_W,
    landscapeWorldH: FEED_KING_WORLD_H,
    boundaryPolygon: FEED_KING_BOUNDARY,
    rooms: [
      {
        id: 'south_causeway',
        name: 'Grand Bone-Spine Causeway',
        cx: 4.0,
        cy: 64.0,
        safeRadius: 13.0,
        neighbors: ['inner_south_court', 'sw_outer_plaza', 'se_outer_plaza'],
      },
      {
        id: 'inner_south_court',
        name: 'Rib-Vault South Forecourt',
        cx: -2.0,
        cy: 40.0,
        safeRadius: 10.5,
        neighbors: ['south_causeway', 'central_spire_t1', 'inner_west_flank', 'inner_east_flank'],
      },
      {
        id: 'inner_west_flank',
        name: 'SW Viaduct Inner Plaza',
        cx: -35.5,
        cy: 11.0,
        safeRadius: 9.5,
        neighbors: ['inner_south_court', 'west_crossing', 'central_spire_t1', 'inner_north_court'],
      },
      {
        id: 'inner_east_flank',
        name: 'ESE Viaduct Inner Plaza',
        cx: 33.0,
        cy: 0.0,
        safeRadius: 9.5,
        neighbors: ['inner_south_court', 'east_crossing', 'central_spire_t1', 'inner_north_court'],
      },
      {
        id: 'inner_north_court',
        name: 'NNW Viaduct Inner Plaza',
        cx: -10.5,
        cy: -26.0,
        safeRadius: 9.5,
        neighbors: ['inner_west_flank', 'inner_east_flank', 'central_spire_t1', 'north_crossing'],
      },
      {
        id: 'central_spire_t1',
        name: 'Offset Rib-Vault Citadel (+1)',
        cx: -2.0,
        cy: 17.5,
        safeRadius: 7.5,
        neighbors: ['inner_south_court', 'inner_north_court', 'inner_west_flank', 'inner_east_flank', 'central_spire_t2'],
      },
      {
        id: 'central_spire_t2',
        name: 'Rib-Vault Crown Dais (+2)',
        cx: 1.5,
        cy: 0.5,
        safeRadius: 6.5,
        neighbors: ['central_spire_t1'],
      },
      {
        id: 'west_crossing',
        name: 'SW Bone-Rib Viaduct',
        cx: -54.0,
        cy: 16.0,
        safeRadius: 4.5,
        neighbors: ['inner_west_flank', 'west_outer_landing'],
      },
      {
        id: 'north_crossing',
        name: 'NNW Crucible Forge Viaduct',
        cx: -14.0,
        cy: -45.0,
        safeRadius: 4.5,
        neighbors: ['inner_north_court', 'north_promenade'],
      },
      {
        id: 'east_crossing',
        name: 'ESE Shattered Belfry Viaduct',
        cx: 53.0,
        cy: 4.0,
        safeRadius: 4.5,
        neighbors: ['inner_east_flank', 'east_outer_landing'],
      },
      {
        id: 'west_outer_landing',
        name: 'SW Ossuary Viaduct Plaza',
        cx: -73.0,
        cy: 22.0,
        safeRadius: 10.5,
        neighbors: ['west_crossing', 'west_spire_t1', 'sw_outer_plaza', 'nw_crescent'],
      },
      {
        id: 'west_spire_t1',
        name: 'Sunken Ossuary Hook (+1)',
        cx: -91.0,
        cy: -5.0,
        safeRadius: 7.0,
        neighbors: ['west_outer_landing', 'sw_outer_plaza', 'nw_crescent', 'west_spire_t2'],
      },
      {
        id: 'west_spire_t2',
        name: 'Ossuary Reliquary Summit (+2)',
        cx: -100.0,
        cy: -19.0,
        safeRadius: 6.2,
        neighbors: ['west_spire_t1'],
      },
      {
        id: 'sw_outer_plaza',
        name: 'Sunken Ossuary Well Basin',
        cx: -79.0,
        cy: 52.0,
        safeRadius: 11.0,
        neighbors: ['south_causeway', 'west_outer_landing', 'west_spire_t1'],
      },
      {
        id: 'nw_crescent',
        name: 'NW Crucible Forge Ridge',
        cx: -66.0,
        cy: -50.0,
        safeRadius: 11.0,
        neighbors: ['west_outer_landing', 'west_spire_t1', 'north_promenade'],
      },
      {
        id: 'north_promenade',
        name: 'Crucible Forge Foundry Cove',
        cx: -16.0,
        cy: -70.0,
        safeRadius: 11.0,
        neighbors: ['north_crossing', 'nw_crescent', 'ne_crescent'],
      },
      {
        id: 'ne_crescent',
        name: 'NE Forge-Belfry Saddle',
        cx: 50.0,
        cy: -56.0,
        safeRadius: 11.0,
        neighbors: ['north_promenade', 'east_outer_landing', 'east_spire_t1'],
      },
      {
        id: 'east_outer_landing',
        name: 'ESE Belfry Viaduct Plaza',
        cx: 73.0,
        cy: 12.5,
        safeRadius: 10.5,
        neighbors: ['east_crossing', 'east_spire_t1', 'se_outer_plaza', 'ne_crescent'],
      },
      {
        id: 'east_spire_t1',
        name: 'Shattered Belfry Forecourt (+1)',
        cx: 91.0,
        cy: -14.0,
        safeRadius: 7.2,
        neighbors: ['east_outer_landing', 'se_outer_plaza', 'ne_crescent', 'east_spire_t2'],
      },
      {
        id: 'east_spire_t2',
        name: 'Ruined Belfry Shrine Crown (+2)',
        cx: 96.5,
        cy: -30.5,
        safeRadius: 6.2,
        neighbors: ['east_spire_t1'],
      },
      {
        id: 'se_outer_plaza',
        name: 'Belfry Arcane Ritual Court',
        cx: 81.0,
        cy: 45.0,
        safeRadius: 11.0,
        neighbors: ['south_causeway', 'east_outer_landing', 'east_spire_t1'],
      },
    ],
    obstacles: FEED_KING_OBSTACLES,
    riverZones: [FEED_KING_RIVER],
    bridgeSpans: FEED_KING_BRIDGES,
    elevationZones: FEED_KING_ELEVATION_ZONES,
    stairRamps: FEED_KING_STAIR_RAMPS,
    chokeGates: FEED_KING_CHOKE_GATES,
    mistVents: FEED_KING_MIST_VENTS,
    emberGrates: FEED_KING_EMBER_GRATES,
    arcanePulseTraps: FEED_KING_ARCANE_TRAPS,
    chunks: buildArenaChunks(
      FEED_KING_OBSTACLES,
      [FEED_KING_RIVER],
      FEED_KING_BRIDGES,
      FEED_KING_WORLD_W,
      FEED_KING_WORLD_H,
    ),
    extractionArch: {
      kind: 'stone_arch',
      anchorX: -16.0,
      anchorY: -82.5,
      apertureW: 13.0,
      apertureH: 14.0,
      triggerX: -16.0,
      triggerY: -76.5,
      label: 'Crucible Forge Extraction Arch',
    },
    shrinePads: [
      { x: 96.0, y: -30.5 },
      { x: -100.0, y: -19.0 },
    ],
    chestAlcoves: [
      { x: -100.0, y: -19.0 },
      { x: 1.5, y: 0.5 },
      { x: -16.0, y: -74.5, isBossChest: true },
    ],
    organicMode: true,
    highDetailOrganic: true,
    ceremonialBraziers: FEED_KING_CEREMONIAL_BRAZIERS,
    glitchFissures: FEED_KING_GLITCH_FISSURES,
    ribArches: FEED_KING_RIB_ARCHES,
    setpieces: FEED_KING_SETPIECES,
    abyssMonoliths: FEED_KING_ABYSS_MONOLITHS,
    abyssInnerColor: '#1E253A',
    abyssOuterColor: '#0D111C',
    cliffRimGlow: 'rgba(167, 139, 250, 0.34)',
    runeAccent: '#C084FC',
  },

  // =========================================================================
  // ARCHIVE 02: FATEFUL — FRACTURED MIDNIGHT TRAUMA WARD
  // =========================================================================
  track_02_fateful: {
    trackId: 'track_02_fateful',
    arenaName: 'Fractured Midnight Trauma Ward',
    renderMode: 'painted_hospital',
    biomeTheme: 'fateful',
    maxRadius: 52,
    spawnPoint: { x: -2.0, y: 21.5 },
    landscapeWorldW: ARENA_WORLD_W,
    landscapeWorldH: ARENA_WORLD_H,
    boundaryPolygon: FATEFUL_BOUNDARY,
    rooms: [
      {
        id: 'south_trauma_hall',
        name: 'South Trauma Hall',
        cx: -1.5,
        cy: 21.5,
        safeRadius: 8.5,
        neighbors: ['sw_ambulance_bay', 'south_central_corridor', 'east_lower_door'],
      },
      {
        id: 'sw_ambulance_bay',
        name: 'Breached Ambulance Bay',
        cx: -29.5,
        cy: 21.5,
        safeRadius: 7.5,
        neighbors: ['sw_arch_door', 'sw_breach', 'south_trauma_hall'],
      },
      {
        id: 'sw_arch_door',
        name: 'Ward Arch Doorway',
        cx: -29.5,
        cy: 12.5,
        safeRadius: 4.0,
        neighbors: ['sw_ambulance_bay', 'west_mri_south'],
      },
      {
        id: 'sw_breach',
        name: 'Shattered Bay Breach',
        cx: -13.5,
        cy: 12.5,
        safeRadius: 4.5,
        neighbors: ['sw_ambulance_bay', 'south_central_corridor', 'west_mri_south'],
      },
      {
        id: 'west_mri_south',
        name: 'South MRI Approach',
        cx: -29.0,
        cy: 5.5,
        safeRadius: 5.5,
        neighbors: ['sw_arch_door', 'sw_breach', 'west_mri_aisle', 'west_desk_aisle'],
      },
      {
        id: 'west_mri_aisle',
        name: 'West Storm Corridor',
        cx: -39.5,
        cy: -5.5,
        safeRadius: 4.5,
        neighbors: ['west_mri_south', 'nw_window_corner'],
      },
      {
        id: 'nw_window_corner',
        name: 'NW Window Alcove',
        cx: -30.0,
        cy: -16.5,
        safeRadius: 5.5,
        neighbors: ['west_mri_aisle', 'north_exit_corridor'],
      },
      {
        id: 'north_exit_corridor',
        name: 'Gothic Exit Threshold',
        cx: 0.0,
        cy: -15.5,
        safeRadius: 6.5,
        neighbors: ['nw_window_corner', 'west_desk_aisle', 'east_desk_aisle', 'ne_upper_door'],
      },
      {
        id: 'west_desk_aisle',
        name: 'West Nurses Station Aisle',
        cx: -13.0,
        cy: -1.5,
        safeRadius: 5.0,
        neighbors: ['north_exit_corridor', 'south_central_corridor', 'west_mri_south'],
      },
      {
        id: 'south_central_corridor',
        name: 'Central Trauma Crossing',
        cx: 0.0,
        cy: 9.5,
        safeRadius: 5.5,
        neighbors: ['south_trauma_hall', 'sw_breach', 'west_desk_aisle', 'east_desk_aisle'],
      },
      {
        id: 'east_desk_aisle',
        name: 'East Nurses Station Aisle',
        cx: 12.5,
        cy: -1.5,
        safeRadius: 5.0,
        neighbors: ['north_exit_corridor', 'south_central_corridor', 'east_mid_door', 'east_lower_door'],
      },
      {
        id: 'ne_upper_door',
        name: 'Upper East Corridor Door',
        cx: 18.5,
        cy: -18.0,
        safeRadius: 3.5,
        neighbors: ['north_exit_corridor', 'ne_corner_aisle'],
      },
      {
        id: 'ne_corner_aisle',
        name: 'NE Triage Gallery',
        cx: 35.0,
        cy: -16.5,
        safeRadius: 5.0,
        neighbors: ['ne_upper_door', 'east_triage_room'],
      },
      {
        id: 'east_mid_door',
        name: 'Central Triage Doorway',
        cx: 18.5,
        cy: -1.0,
        safeRadius: 4.0,
        neighbors: ['east_desk_aisle', 'east_triage_room'],
      },
      {
        id: 'east_lower_door',
        name: 'Lower Triage Doorway',
        cx: 18.5,
        cy: 12.5,
        safeRadius: 3.5,
        neighbors: ['east_desk_aisle', 'south_trauma_hall', 'east_triage_room'],
      },
      {
        id: 'east_triage_room',
        name: 'East Triage Stretcher Bay',
        cx: 30.0,
        cy: 8.5,
        safeRadius: 5.5,
        neighbors: ['east_mid_door', 'east_lower_door', 'ne_corner_aisle'],
      },
    ],
    obstacles: FATEFUL_OBSTACLES,
    riverZones: [],
    bridgeSpans: [],
    chunks: buildArenaChunks(FATEFUL_OBSTACLES, [], []),
    extractionArch: {
      kind: 'er_doors',
      anchorX: 0.0,
      anchorY: -22.5,
      apertureW: 11.6,
      apertureH: 10.2,
      triggerX: 0.0,
      triggerY: -17.8,
      label: 'Gothic Exit Doors',
    },
    shrinePads: [
      { x: -17.5, y: 1.5 },
      { x: 35.5, y: 8.0 },
      { x: -29.0, y: 21.5 },
    ],
    chestAlcoves: [
      { x: 0.0, y: 23.8, isBossChest: true },
      { x: -38.5, y: 4.5 },
      { x: 38.5, y: -16.5 },
      { x: -34.0, y: -17.0 },
      { x: 25.5, y: 11.0 },
    ],
    abyssInnerColor: '#1A2236',
    abyssOuterColor: '#0B0F1A',
    cliffRimGlow: 'rgba(147, 197, 253, 0.28)',
    runeAccent: '#C084FC',
  },

  // =========================================================================
  // ARCHIVE 03: CURSERY RHYMEZ — POSSESSED DOLLHOUSE & ATTIC NURSERY
  // =========================================================================
  track_03_cursery_rhymez: {
    trackId: 'track_03_cursery_rhymez',
    arenaName: 'Possessed Dollhouse & Nursery Attic',
    renderMode: 'painted_dollhouse',
    biomeTheme: 'dollhouse',
    maxRadius: 52,
    spawnPoint: { x: 0.0, y: 19.5 },
    landscapeWorldW: ARENA_WORLD_W,
    landscapeWorldH: ARENA_WORLD_H,
    boundaryPolygon: DOLLHOUSE_BOUNDARY,
    rooms: [
      {
        id: 'south_nursery_landing',
        name: 'South Attic Landing',
        cx: 0.0,
        cy: 19.5,
        safeRadius: 7.5,
        neighbors: ['crib_south_loop', 'sw_toy_corner', 'se_mist_gallery'],
      },
      {
        id: 'crib_south_loop',
        name: 'Music-Box South Ring',
        cx: 0.0,
        cy: 9.5,
        safeRadius: 5.5,
        neighbors: ['south_nursery_landing', 'crib_west_aisle', 'crib_east_aisle'],
      },
      {
        id: 'crib_west_aisle',
        name: 'Music-Box West Ring',
        cx: -11.0,
        cy: 0.5,
        safeRadius: 5.0,
        neighbors: ['crib_south_loop', 'crib_north_loop', 'humpty_arch_crossing'],
      },
      {
        id: 'crib_east_aisle',
        name: 'Music-Box East Ring',
        cx: 11.0,
        cy: 0.5,
        safeRadius: 5.0,
        neighbors: ['crib_south_loop', 'crib_north_loop', 'clockwork_center_door'],
      },
      {
        id: 'crib_north_loop',
        name: 'Music-Box North Ring',
        cx: 0.0,
        cy: -9.0,
        safeRadius: 5.5,
        neighbors: ['crib_west_aisle', 'crib_east_aisle', 'toybox_alcove', 'nw_nursery_passage', 'ne_attic_passage'],
      },
      {
        id: 'toybox_alcove',
        name: 'Glowing Toybox Rift',
        cx: 0.0,
        cy: -17.5,
        safeRadius: 5.5,
        neighbors: ['crib_north_loop'],
      },
      {
        id: 'humpty_arch_crossing',
        name: "Humpty's Brick Archway",
        cx: -19.5,
        cy: 0.5,
        safeRadius: 4.5,
        neighbors: ['crib_west_aisle', 'west_gear_hall'],
      },
      {
        id: 'nw_nursery_passage',
        name: 'NW Dollhouse Loft',
        cx: -29.0,
        cy: -14.0,
        safeRadius: 5.5,
        neighbors: ['crib_north_loop', 'west_gear_hall'],
      },
      {
        id: 'west_gear_hall',
        name: "Humpty's Nursery Wing",
        cx: -38.5,
        cy: 0.5,
        safeRadius: 4.5,
        neighbors: ['humpty_arch_crossing', 'nw_nursery_passage', 'sw_toy_corner'],
      },
      {
        id: 'sw_toy_corner',
        name: 'SW Alphabet Block Fort',
        cx: -25.5,
        cy: 17.5,
        safeRadius: 6.0,
        neighbors: ['south_nursery_landing', 'west_gear_hall'],
      },
      {
        id: 'clockwork_center_door',
        name: 'Clockwork Threshold',
        cx: 18.5,
        cy: -0.5,
        safeRadius: 4.5,
        neighbors: ['crib_east_aisle', 'cuckoo_west_aisle'],
      },
      {
        id: 'ne_attic_passage',
        name: 'NE Attic Stairwell',
        cx: 31.5,
        cy: -14.5,
        safeRadius: 5.5,
        neighbors: ['crib_north_loop', 'cuckoo_east_aisle'],
      },
      {
        id: 'cuckoo_west_aisle',
        name: 'Cuckoo Clock Atrium',
        cx: 23.0,
        cy: -3.5,
        safeRadius: 4.2,
        neighbors: ['clockwork_center_door', 'ne_attic_passage', 'se_mist_gallery'],
      },
      {
        id: 'cuckoo_east_aisle',
        name: 'East Attic Promenade',
        cx: 39.0,
        cy: -2.0,
        safeRadius: 4.2,
        neighbors: ['ne_attic_passage', 'se_mist_gallery'],
      },
      {
        id: 'se_mist_gallery',
        name: 'SE Nursery Mist Gallery',
        cx: 28.0,
        cy: 18.5,
        safeRadius: 5.8,
        neighbors: ['south_nursery_landing', 'cuckoo_west_aisle', 'cuckoo_east_aisle'],
      },
    ],
    obstacles: DOLLHOUSE_OBSTACLES,
    riverZones: [],
    bridgeSpans: [],
    mistVents: DOLLHOUSE_MIST_VENTS,
    chunks: buildArenaChunks(DOLLHOUSE_OBSTACLES, [], []),
    extractionArch: {
      kind: 'toybox_arch',
      anchorX: 0.0,
      anchorY: -22.6,
      apertureW: 11.4,
      apertureH: 10.6,
      triggerX: 0.0,
      triggerY: -17.6,
      label: 'Toybox Rift Arch',
    },
    shrinePads: [
      { x: -38.5, y: -11.0 },
      { x: 38.0, y: -12.5 },
      { x: -24.5, y: 18.5 },
    ],
    chestAlcoves: [
      { x: 0.0, y: 23.2, isBossChest: true },
      { x: -38.5, y: 14.5 },
      { x: 38.5, y: 16.5 },
      { x: -10.5, y: -16.0 },
      { x: 10.5, y: -16.0 },
    ],
    abyssInnerColor: '#1B1028',
    abyssOuterColor: '#0A0610',
    cliffRimGlow: 'rgba(168, 85, 247, 0.34)',
    runeAccent: '#84CC16',
  },

  // =========================================================================
  // ARCHIVE 04: STEEL AND FLESH — CYBER-FORGE & COSMIC BROADCAST SPIRE
  // =========================================================================
  track_04_steel_and_flesh: {
    trackId: 'track_04_steel_and_flesh',
    arenaName: 'Cyber-Forge & Cosmic Broadcast Spire',
    renderMode: 'painted_steel_and_flesh',
    biomeTheme: 'steel_and_flesh',
    maxRadius: 52,
    spawnPoint: { x: 0.0, y: 19.8 },
    landscapeWorldW: ARENA_WORLD_W,
    landscapeWorldH: ARENA_WORLD_H,
    boundaryPolygon: STEELFLESH_BOUNDARY,
    rooms: [
      {
        id: 'sf_south_drop_deck',
        name: 'South Steel Drop-Deck',
        cx: 0.0,
        cy: 19.8,
        safeRadius: 7.5,
        neighbors: ['sf_core_south_ring', 'sf_sw_containment_bay', 'sf_se_broadcast_bay'],
      },
      {
        id: 'sf_core_south_ring',
        name: 'Dragon-Core South Lane',
        cx: 0.0,
        cy: 9.2,
        safeRadius: 5.4,
        neighbors: ['sf_south_drop_deck', 'sf_core_west_lane', 'sf_core_east_lane'],
      },
      {
        id: 'sf_core_west_lane',
        name: 'Dragon-Core West Ring',
        cx: -10.8,
        cy: 0.5,
        safeRadius: 5.0,
        neighbors: ['sf_core_south_ring', 'sf_core_north_ring', 'sf_west_catwalk_gate'],
      },
      {
        id: 'sf_core_east_lane',
        name: 'Dragon-Core East Ring',
        cx: 10.8,
        cy: 0.5,
        safeRadius: 5.0,
        neighbors: ['sf_core_south_ring', 'sf_core_north_ring', 'sf_east_rift_gate'],
      },
      {
        id: 'sf_core_north_ring',
        name: 'Dragon-Core North Lane',
        cx: 0.0,
        cy: -8.2,
        safeRadius: 5.4,
        neighbors: [
          'sf_core_west_lane',
          'sf_core_east_lane',
          'sf_spire_extraction_alcove',
          'sf_nw_lab_catwalk',
          'sf_ne_rift_catwalk',
        ],
      },
      {
        id: 'sf_spire_extraction_alcove',
        name: 'Broadcast Voice Spire Gate',
        cx: 0.0,
        cy: -17.8,
        safeRadius: 5.6,
        neighbors: ['sf_core_north_ring'],
      },
      {
        id: 'sf_west_catwalk_gate',
        name: 'West Containment Catwalk',
        cx: -19.0,
        cy: 0.2,
        safeRadius: 4.5,
        neighbors: ['sf_core_west_lane', 'sf_west_cage_hall'],
      },
      {
        id: 'sf_nw_lab_catwalk',
        name: 'NW Primate Lab Deck',
        cx: -29.0,
        cy: -13.8,
        safeRadius: 5.2,
        neighbors: ['sf_core_north_ring', 'sf_west_cage_hall'],
      },
      {
        id: 'sf_west_cage_hall',
        name: 'Shattered Containment Bay',
        cx: -39.5,
        cy: -1.5,
        safeRadius: 4.4,
        neighbors: ['sf_west_catwalk_gate', 'sf_nw_lab_catwalk', 'sf_sw_containment_bay'],
      },
      {
        id: 'sf_sw_containment_bay',
        name: 'SW Steel Grating Yard',
        cx: -26.5,
        cy: 17.5,
        safeRadius: 5.8,
        neighbors: ['sf_south_drop_deck', 'sf_west_cage_hall'],
      },
      {
        id: 'sf_east_rift_gate',
        name: 'East Frequency Threshold',
        cx: 19.0,
        cy: 0.2,
        safeRadius: 4.5,
        neighbors: ['sf_core_east_lane', 'sf_psychonaut_west_aisle'],
      },
      {
        id: 'sf_ne_rift_catwalk',
        name: 'NE Cosmic Rift Deck',
        cx: 30.5,
        cy: -13.5,
        safeRadius: 5.2,
        neighbors: ['sf_core_north_ring', 'sf_psychonaut_east_aisle'],
      },
      {
        id: 'sf_psychonaut_west_aisle',
        name: 'Psychonaut Console West',
        cx: 24.5,
        cy: -0.5,
        safeRadius: 4.2,
        neighbors: ['sf_east_rift_gate', 'sf_ne_rift_catwalk', 'sf_se_broadcast_bay'],
      },
      {
        id: 'sf_psychonaut_east_aisle',
        name: 'Psychonaut Rift Promenade',
        cx: 40.5,
        cy: -0.5,
        safeRadius: 4.2,
        neighbors: ['sf_ne_rift_catwalk', 'sf_se_broadcast_bay'],
      },
      {
        id: 'sf_se_broadcast_bay',
        name: 'SE Singularity Deck',
        cx: 29.0,
        cy: 17.5,
        safeRadius: 5.8,
        neighbors: ['sf_south_drop_deck', 'sf_psychonaut_west_aisle', 'sf_psychonaut_east_aisle'],
      },
    ],
    obstacles: STEELFLESH_OBSTACLES,
    riverZones: [],
    bridgeSpans: [],
    circuitConduits: STEELFLESH_CIRCUIT_CONDUITS,
    gravityWells: STEELFLESH_GRAVITY_WELLS,
    chunks: buildArenaChunks(STEELFLESH_OBSTACLES, [], []),
    extractionArch: {
      kind: 'broadcast_spire',
      anchorX: 0.0,
      anchorY: -22.9,
      apertureW: 11.8,
      apertureH: 10.8,
      triggerX: 0.0,
      triggerY: -17.8,
      label: 'Broadcast Voice Spire',
    },
    shrinePads: [
      { x: -39.5, y: -11.5 },
      { x: 39.0, y: -11.5 },
      { x: -24.0, y: 12.2 },
    ],
    chestAlcoves: [
      { x: 0.0, y: 23.4, isBossChest: true },
      { x: -39.5, y: 12.5 },
      { x: 39.5, y: 13.5 },
      { x: -10.5, y: -16.2 },
      { x: 10.5, y: -16.2 },
    ],
    abyssInnerColor: '#08180F',
    abyssOuterColor: '#030806',
    cliffRimGlow: 'rgba(34, 197, 94, 0.38)',
    runeAccent: '#22C55E',
  },
};

export function getLevelLayout(trackId: string): HandcraftedLevelLayout {
  return HANDCRAFTED_LEVELS[trackId] ?? HANDCRAFTED_LEVELS.track_01_feed_king;
}

/**
 * Exact ray-casting point-in-polygon test supporting arbitrary concave polygons.
 */
export function isPointInsidePolygon(
  x: number,
  y: number,
  poly: LevelPoint[],
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Closest point on line segment AB to point P.
 */
export function closestPointOnSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): { x: number; y: number; distSq: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-9) {
    const dx = px - ax;
    const dy = py - ay;
    return { x: ax, y: ay, distSq: dx * dx + dy * dy };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return { x: cx, y: cy, distSq: dx * dx + dy * dy };
}

/**
 * Exact concave polygon boundary collision solver:
 * Guarantees smooth wall-sliding and 1:1 edge precision right up to the cliff rim or room wall.
 */
export function resolvePolygonBoundaryCollision(
  x: number,
  y: number,
  margin: number,
  poly: LevelPoint[],
  northWallExtra = 0.0,
): { x: number; y: number; collided: boolean } {
  const n = poly.length;
  if (n < 3) return { x, y, collided: false };

  let cx = x;
  let cy = y;
  let collided = false;

  if (!isPointInsidePolygon(cx, cy, poly)) {
    let bestDistSq = Infinity;
    let bestPt = { x: 0, y: 0 };
    let bestInwardNx = 0;
    let bestInwardNy = 0;

    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
      if (cp.distSq < bestDistSq) {
        bestDistSq = cp.distSq;
        bestPt = { x: cp.x, y: cp.y };
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const elen = Math.hypot(ex, ey) || 1;
        let nx = -ey / elen;
        let ny = ex / elen;
        if (!isPointInsidePolygon(cp.x + nx * 0.25, cp.y + ny * 0.25, poly)) {
          nx = -nx;
          ny = -ny;
        }
        bestInwardNx = nx;
        bestInwardNy = ny;
      }
    }
    cx = bestPt.x + bestInwardNx * (margin + 0.04);
    cy = bestPt.y + bestInwardNy * (margin + 0.04);
    collided = true;
  }

  for (let pass = 0; pass < 3; pass += 1) {
    let pushed = false;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const elen = Math.hypot(ex, ey) || 1;
      const isNorthWall = Math.abs(ex) > Math.abs(ey) * 1.1 && cp.y < cy;
      const effMargin = isNorthWall ? margin + northWallExtra : margin;

      if (cp.distSq < effMargin * effMargin) {
        const d = Math.sqrt(cp.distSq);
        let nx = 0;
        let ny = 0;
        if (d > 1e-4) {
          nx = (cx - cp.x) / d;
          ny = (cy - cp.y) / d;
        } else {
          nx = -ey / elen;
          ny = ex / elen;
          if (!isPointInsidePolygon(cp.x + nx * 0.25, cp.y + ny * 0.25, poly)) {
            nx = -nx;
            ny = -ny;
          }
        }
        const push = effMargin - d;
        cx += nx * push;
        cy += ny * push;
        collided = true;
        pushed = true;
      }
    }
    if (!pushed) break;
  }

  if (!isPointInsidePolygon(cx, cy, poly)) {
    let bestDistSq = Infinity;
    let bestPt = { x: cx, y: cy };
    let bestInwardNx = 0;
    let bestInwardNy = 1;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
      if (cp.distSq < bestDistSq) {
        bestDistSq = cp.distSq;
        bestPt = { x: cp.x, y: cp.y };
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const elen = Math.hypot(ex, ey) || 1;
        let nx = -ey / elen;
        let ny = ex / elen;
        if (!isPointInsidePolygon(cp.x + nx * 0.25, cp.y + ny * 0.25, poly)) {
          nx = -nx;
          ny = -ny;
        }
        bestInwardNx = nx;
        bestInwardNy = ny;
      }
    }
    cx = bestPt.x + bestInwardNx * (margin + 0.08);
    cy = bestPt.y + bestInwardNy * (margin + 0.08);
    collided = true;
  }

  return { x: cx, y: cy, collided };
}

export function getWalkableRegions(layout: HandcraftedLevelLayout): LevelPoint[][] {
  if (layout.islandPolygons && layout.islandPolygons.length > 0) {
    return [...layout.islandPolygons, ...layout.bridgeSpans.map((b) => b.deckPolygon)];
  }
  return [layout.boundaryPolygon];
}

export function isPointInsideWalkableRegion(
  x: number,
  y: number,
  layout: HandcraftedLevelLayout,
  bridgePad = 0.2,
): boolean {
  if (layout.islandPolygons && layout.islandPolygons.length > 0) {
    if (isOnBridgeDeck(x, y, layout.bridgeSpans, bridgePad)) return true;
    return layout.islandPolygons.some((poly) => isPointInsidePolygon(x, y, poly));
  }
  return isPointInsidePolygon(x, y, layout.boundaryPolygon);
}

const FLAG_SAFE_INSIDE_BOUNDARY = 1;
const FLAG_SAFE_OUTSIDE_RIVER = 2;
const FLAG_NEAR_RAMP = 4;
const FLAG_NEAR_ELEV_EDGE = 8;

interface CachedDropEdge {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  outNx: number;
  outNy: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface CachedElevationZone {
  zone: ElevationZoneSpec;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  interiorDropEdges: CachedDropEdge[];
}

interface CachedRamp {
  ramp: StairRampSpec;
  dx: number;
  dy: number;
  len: number;
  lenSq: number;
  ux: number;
  uy: number;
  nx: number;
  ny: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface LevelSpatialCache {
  minX: number;
  minY: number;
  cols: number;
  rows: number;
  elevGrid: Float32Array;
  cellFlags: Uint8Array;
  elevationZones: CachedElevationZone[];
  ramps: CachedRamp[];
  chunkObstacles: LevelObstacleSpec[][];
}

const levelSpatialCacheMap = new WeakMap<HandcraftedLevelLayout, LevelSpatialCache>();

function fillPolygonScanline(
  poly: LevelPoint[],
  minX: number,
  minY: number,
  cols: number,
  rows: number,
  onCell: (idx: number) => void,
): void {
  const n = poly.length;
  if (n < 3) return;
  let polyMinY = Infinity;
  let polyMaxY = -Infinity;
  for (let i = 0; i < n; i += 1) {
    const py = poly[i].y;
    if (py < polyMinY) polyMinY = py;
    if (py > polyMaxY) polyMaxY = py;
  }
  const rStart = Math.max(0, Math.floor(polyMinY - minY));
  const rEnd = Math.min(rows - 1, Math.ceil(polyMaxY - minY));
  const xs: number[] = [];

  for (let r = rStart; r <= rEnd; r += 1) {
    const cy = minY + r + 0.5;
    xs.length = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = poly[i];
      const b = poly[j];
      if ((a.y > cy) !== (b.y > cy)) {
        xs.push(a.x + ((cy - a.y) * (b.x - a.x)) / (b.y - a.y));
      }
    }
    if (xs.length < 2) continue;
    xs.sort((u, v) => u - v);
    const rowOff = r * cols;
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const cStart = Math.max(0, Math.ceil(xs[k] - minX - 0.5));
      const cEnd = Math.min(cols - 1, Math.floor(xs[k + 1] - minX - 0.5));
      for (let c = cStart; c <= cEnd; c += 1) {
        onCell(rowOff + c);
      }
    }
  }
}

function rasterizeEdgeBandOnGrid(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  radius: number,
  minX: number,
  minY: number,
  cols: number,
  rows: number,
  cellFlags: Uint8Array,
  clearMask: number,
  setMask: number,
): void {
  const rSq = radius * radius;
  const c0 = Math.max(0, Math.floor(Math.min(ax, bx) - radius - minX));
  const c1 = Math.min(cols - 1, Math.ceil(Math.max(ax, bx) + radius - minX));
  const r0 = Math.max(0, Math.floor(Math.min(ay, by) - radius - minY));
  const r1 = Math.min(rows - 1, Math.ceil(Math.max(ay, by) + radius - minY));
  for (let r = r0; r <= r1; r += 1) {
    const cy = minY + r + 0.5;
    const rowOff = r * cols;
    for (let c = c0; c <= c1; c += 1) {
      const cx = minX + c + 0.5;
      if (closestPointOnSegment(cx, cy, ax, ay, bx, by).distSq <= rSq) {
        const idx = rowOff + c;
        if (clearMask) cellFlags[idx] &= ~clearMask;
        if (setMask) cellFlags[idx] |= setMask;
      }
    }
  }
}

function getLevelSpatialCache(layout: HandcraftedLevelLayout): LevelSpatialCache {
  let cache = levelSpatialCacheMap.get(layout);
  if (cache) return cache;

  let bxMin = Infinity;
  let bxMax = -Infinity;
  let byMin = Infinity;
  let byMax = -Infinity;
  const expandPoly = (poly: LevelPoint[]) => {
    for (const p of poly) {
      if (p.x < bxMin) bxMin = p.x;
      if (p.x > bxMax) bxMax = p.x;
      if (p.y < byMin) byMin = p.y;
      if (p.y > byMax) byMax = p.y;
    }
  };
  expandPoly(layout.boundaryPolygon);
  if (layout.islandPolygons) {
    for (const ip of layout.islandPolygons) expandPoly(ip);
  }
  if (!Number.isFinite(bxMin)) {
    bxMin = -layout.landscapeWorldW * 0.5;
    bxMax = layout.landscapeWorldW * 0.5;
    byMin = -layout.landscapeWorldH * 0.5;
    byMax = layout.landscapeWorldH * 0.5;
  }

  const minX = Math.floor(bxMin) - 6;
  const minY = Math.floor(byMin) - 6;
  const cols = Math.max(16, Math.ceil(bxMax) - minX + 7);
  const rows = Math.max(16, Math.ceil(byMax) - minY + 7);
  const totalCells = cols * rows;
  const elevGrid = new Float32Array(totalCells);
  const cellFlags = new Uint8Array(totalCells);

  // Start every cell marked safe outside rivers
  cellFlags.fill(FLAG_SAFE_OUTSIDE_RIVER);

  // 1. Safe interior mask for single-boundary arenas (band = 4.0u > max wallMargin + cell half-diag)
  if (!layout.islandPolygons || layout.islandPolygons.length === 0) {
    const bp = layout.boundaryPolygon;
    fillPolygonScanline(bp, minX, minY, cols, rows, (idx) => {
      cellFlags[idx] |= FLAG_SAFE_INSIDE_BOUNDARY;
    });
    for (let i = 0; i < bp.length; i += 1) {
      const a = bp[i];
      const b = bp[(i + 1) % bp.length];
      rasterizeEdgeBandOnGrid(
        a.x,
        a.y,
        b.x,
        b.y,
        4.0,
        minX,
        minY,
        cols,
        rows,
        cellFlags,
        FLAG_SAFE_INSIDE_BOUNDARY,
        0,
      );
    }
  }

  // 2. River exterior safety mask (band = 4.0u > max entityRadius + shoreCurbWidth + cell half-diag)
  for (const rv of layout.riverZones) {
    const rp = rv.polygon;
    fillPolygonScanline(rp, minX, minY, cols, rows, (idx) => {
      cellFlags[idx] &= ~FLAG_SAFE_OUTSIDE_RIVER;
    });
    for (let i = 0; i < rp.length; i += 1) {
      const a = rp[i];
      const b = rp[(i + 1) % rp.length];
      rasterizeEdgeBandOnGrid(
        a.x,
        a.y,
        b.x,
        b.y,
        4.0,
        minX,
        minY,
        cols,
        rows,
        cellFlags,
        FLAG_SAFE_OUTSIDE_RIVER,
        0,
      );
    }
  }

  // 3. Pre-baked Elevation Zones + static interior drop-off edges + 1-unit elevation grid
  const elevationZones: CachedElevationZone[] = [];
  if (layout.elevationZones && layout.elevationZones.length > 0) {
    const sorted = [...layout.elevationZones].sort((a, b) => a.elevation - b.elevation);
    for (const zone of sorted) {
      const poly = zone.polygon;
      const n = poly.length;
      if (n < 3) continue;
      let zMinX = Infinity;
      let zMaxX = -Infinity;
      let zMinY = Infinity;
      let zMaxY = -Infinity;
      for (let i = 0; i < n; i += 1) {
        const p = poly[i];
        if (p.x < zMinX) zMinX = p.x;
        if (p.x > zMaxX) zMaxX = p.x;
        if (p.y < zMinY) zMinY = p.y;
        if (p.y > zMaxY) zMaxY = p.y;
      }

      fillPolygonScanline(poly, minX, minY, cols, rows, (idx) => {
        if (zone.elevation > elevGrid[idx]) elevGrid[idx] = zone.elevation;
      });

      const interiorDropEdges: CachedDropEdge[] = [];
      for (let i = 0; i < n; i += 1) {
        const a = poly[i];
        const b = poly[(i + 1) % n];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const elen = Math.hypot(ex, ey) || 1;
        let outNx = -ey / elen;
        let outNy = ex / elen;
        if (isPointInsidePolygon(mx + outNx * 0.25, my + outNy * 0.25, poly)) {
          outNx = -outNx;
          outNy = -outNy;
        }
        if (isPointInsideWalkableRegion(mx + outNx * 1.6, my + outNy * 1.6, layout, 0.25)) {
          interiorDropEdges.push({
            ax: a.x,
            ay: a.y,
            bx: b.x,
            by: b.y,
            outNx,
            outNy,
            minX: Math.min(a.x, b.x),
            maxX: Math.max(a.x, b.x),
            minY: Math.min(a.y, b.y),
            maxY: Math.max(a.y, b.y),
          });
          rasterizeEdgeBandOnGrid(
            a.x,
            a.y,
            b.x,
            b.y,
            4.0,
            minX,
            minY,
            cols,
            rows,
            cellFlags,
            0,
            FLAG_NEAR_ELEV_EDGE,
          );
        }
      }

      elevationZones.push({
        zone,
        minX: zMinX,
        maxX: zMaxX,
        minY: zMinY,
        maxY: zMaxY,
        interiorDropEdges,
      });
    }
  }

  // 4. Precomputed Stair Ramp vectors & padded AABBs
  const ramps: CachedRamp[] = [];
  if (layout.stairRamps && layout.stairRamps.length > 0) {
    for (const r of layout.stairRamps) {
      const dx = r.x2 - r.x1;
      const dy = r.y2 - r.y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-6) continue;
      const len = Math.sqrt(lenSq);
      const ux = dx / len;
      const uy = dy / len;
      const maxHW =
        Math.max(r.halfWidth, r.bottomHalfWidth ?? r.halfWidth, r.topHalfWidth ?? r.halfWidth) +
        2.5;
      const rMinX = Math.min(r.x1, r.x2) - maxHW;
      const rMaxX = Math.max(r.x1, r.x2) + maxHW;
      const rMinY = Math.min(r.y1, r.y2) - maxHW;
      const rMaxY = Math.max(r.y1, r.y2) + maxHW;
      ramps.push({
        ramp: r,
        dx,
        dy,
        len,
        lenSq,
        ux,
        uy,
        nx: -uy,
        ny: ux,
        minX: rMinX,
        maxX: rMaxX,
        minY: rMinY,
        maxY: rMaxY,
      });

      const c0 = Math.max(0, Math.floor(rMinX - minX));
      const c1 = Math.min(cols - 1, Math.ceil(rMaxX - minX));
      const row0 = Math.max(0, Math.floor(rMinY - minY));
      const row1 = Math.min(rows - 1, Math.ceil(rMaxY - minY));
      for (let row = row0; row <= row1; row += 1) {
        const rowOff = row * cols;
        for (let col = c0; col <= c1; col += 1) {
          cellFlags[rowOff + col] |= FLAG_NEAR_RAMP;
        }
      }
    }
  }

  // 5. Direct obstacle slices per spatial chunk for O(1) broadphase lookup
  const chunkObstacles: LevelObstacleSpec[][] = layout.chunks.map((ch) =>
    ch.obstacleIndices.map((idx) => layout.obstacles[idx]).filter(Boolean),
  );

  cache = {
    minX,
    minY,
    cols,
    rows,
    elevGrid,
    cellFlags,
    elevationZones,
    ramps,
    chunkObstacles,
  };
  levelSpatialCacheMap.set(layout, cache);
  return cache;
}

function sampleCacheCellIndex(cache: LevelSpatialCache, x: number, y: number): number {
  const col = Math.floor(x - cache.minX);
  const row = Math.floor(y - cache.minY);
  if (col < 0 || col >= cache.cols || row < 0 || row >= cache.rows) return -1;
  return row * cache.cols + col;
}

/**
 * Resolves containment across single or multi-island + bridge deck unions with internal seam tolerance.
 */
export function resolveLayoutBoundaryCollision(
  x: number,
  y: number,
  margin: number,
  layout: HandcraftedLevelLayout,
  northWallExtra = 0.0,
): { x: number; y: number; collided: boolean } {
  const islands = layout.islandPolygons;
  if (!islands || islands.length === 0) {
    if (margin + northWallExtra <= 3.1) {
      const cache = getLevelSpatialCache(layout);
      const cellIdx = sampleCacheCellIndex(cache, x, y);
      if (cellIdx >= 0 && (cache.cellFlags[cellIdx] & FLAG_SAFE_INSIDE_BOUNDARY) !== 0) {
        return { x, y, collided: false };
      }
    }
    return resolvePolygonBoundaryCollision(x, y, margin, layout.boundaryPolygon, northWallExtra);
  }

  const regions = [...islands, ...layout.bridgeSpans.map((b) => b.deckPolygon)];
  let cx = x;
  let cy = y;
  let collided = false;

  const isInOtherRegion = (tx: number, ty: number, skipIdx: number): boolean => {
    for (let r = 0; r < regions.length; r += 1) {
      if (r === skipIdx) continue;
      if (isPointInsidePolygon(tx, ty, regions[r])) return true;
    }
    return false;
  };

  const snapInsideNearestRegion = () => {
    let bestDistSq = Infinity;
    let bestPt = { x: cx, y: cy };
    let bestNx = 0;
    let bestNy = 0;
    for (let r = 0; r < regions.length; r += 1) {
      const poly = regions[r];
      for (let i = 0; i < poly.length; i += 1) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
        if (cp.distSq < bestDistSq) {
          bestDistSq = cp.distSq;
          bestPt = { x: cp.x, y: cp.y };
          const ex = b.x - a.x;
          const ey = b.y - a.y;
          const elen = Math.hypot(ex, ey) || 1;
          let nx = -ey / elen;
          let ny = ex / elen;
          if (!isPointInsidePolygon(cp.x + nx * 0.25, cp.y + ny * 0.25, poly)) {
            nx = -nx;
            ny = -ny;
          }
          bestNx = nx;
          bestNy = ny;
        }
      }
    }
    cx = bestPt.x + bestNx * (margin + 0.05);
    cy = bestPt.y + bestNy * (margin + 0.05);
    collided = true;
  };

  if (!regions.some((poly) => isPointInsidePolygon(cx, cy, poly))) {
    snapInsideNearestRegion();
  }

  for (let pass = 0; pass < 3; pass += 1) {
    let pushed = false;
    for (let r = 0; r < regions.length; r += 1) {
      const poly = regions[r];
      const insideThis = isPointInsidePolygon(cx, cy, poly);
      if (!insideThis) continue;
      const isBridgePoly = r >= islands.length;

      for (let i = 0; i < poly.length; i += 1) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const elen = Math.hypot(ex, ey) || 1;
        const isNorthWall = !isBridgePoly && Math.abs(ex) > Math.abs(ey) * 1.1 && cp.y < cy;
        const effMargin = isNorthWall ? margin + northWallExtra : margin;
        if (cp.distSq >= effMargin * effMargin) continue;

        let inNx = -ey / elen;
        let inNy = ex / elen;
        if (!isPointInsidePolygon(cp.x + inNx * 0.25, cp.y + inNy * 0.25, poly)) {
          inNx = -inNx;
          inNy = -inNy;
        }

        // Skip internal seam edges leading directly onto a bridge deck or island wing
        if (isInOtherRegion(cp.x - inNx * (effMargin + 0.45), cp.y - inNy * (effMargin + 0.45), r)) {
          continue;
        }

        const d = Math.sqrt(cp.distSq);
        const push = effMargin - d;
        const nx = d > 1e-4 ? (cx - cp.x) / d : inNx;
        const ny = d > 1e-4 ? (cy - cp.y) / d : inNy;
        cx += nx * push;
        cy += ny * push;
        collided = true;
        pushed = true;
      }
    }
    if (!pushed) break;
  }

  if (!regions.some((poly) => isPointInsidePolygon(cx, cy, poly))) {
    snapInsideNearestRegion();
  }

  return { x: cx, y: cy, collided };
}

/**
 * Push a circle out of an exterior solid polygon (e.g. desk, MRI crater, river polygon).
 */
export function resolveOutsidePolygonCollision(
  x: number,
  y: number,
  entityRadius: number,
  poly: LevelPoint[],
): { x: number; y: number; collided: boolean } {
  const n = poly.length;
  if (n < 3) return { x, y, collided: false };

  let cx = x;
  let cy = y;
  let collided = false;
  const inside = isPointInsidePolygon(cx, cy, poly);

  if (inside) {
    let bestDistSq = Infinity;
    let bestPt = { x: cx, y: cy };
    let bestOutNx = 0;
    let bestOutNy = -1;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
      if (cp.distSq < bestDistSq) {
        bestDistSq = cp.distSq;
        bestPt = { x: cp.x, y: cp.y };
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const elen = Math.hypot(ex, ey) || 1;
        let nx = -ey / elen;
        let ny = ex / elen;
        if (isPointInsidePolygon(cp.x + nx * 0.2, cp.y + ny * 0.2, poly)) {
          nx = -nx;
          ny = -ny;
        }
        bestOutNx = nx;
        bestOutNy = ny;
      }
    }
    cx = bestPt.x + bestOutNx * (entityRadius + 0.05);
    cy = bestPt.y + bestOutNy * (entityRadius + 0.05);
    collided = true;
  }

  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const cp = closestPointOnSegment(cx, cy, a.x, a.y, b.x, b.y);
    if (cp.distSq < entityRadius * entityRadius) {
      const d = Math.sqrt(cp.distSq);
      let nx = 0;
      let ny = 0;
      if (d > 1e-4) {
        nx = (cx - cp.x) / d;
        ny = (cy - cp.y) / d;
      } else {
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const elen = Math.hypot(ex, ey) || 1;
        nx = -ey / elen;
        ny = ex / elen;
        if (isPointInsidePolygon(cp.x + nx * 0.2, cp.y + ny * 0.2, poly)) {
          nx = -nx;
          ny = -ny;
        }
      }
      const push = entityRadius - d;
      cx += nx * push;
      cy += ny * push;
      collided = true;
    }
  }

  return { x: cx, y: cy, collided };
}

function resolveSingleObstacle(
  x: number,
  y: number,
  entityRadius: number,
  ob: LevelObstacleSpec,
): { x: number; y: number; collided: boolean } {
  if (ob.shape === 'polygon' && ob.polygon && ob.polygon.length >= 3) {
    return resolveOutsidePolygonCollision(x, y, entityRadius, ob.polygon);
  }

  if (ob.shape === 'circle') {
    const r = (ob.radius ?? Math.max(ob.halfW, ob.halfH)) + entityRadius;
    const dx = x - ob.x;
    const dy = y - ob.y;
    const dSq = dx * dx + dy * dy;
    if (dSq >= r * r) return { x, y, collided: false };
    const d = Math.sqrt(dSq);
    if (d > 1e-4) {
      return {
        x: ob.x + (dx / d) * r,
        y: ob.y + (dy / d) * r,
        collided: true,
      };
    }
    return { x: ob.x + r, y: ob.y, collided: true };
  }

  if (ob.shape === 'obb' && ob.angleRad) {
    const cos = Math.cos(-ob.angleRad);
    const sin = Math.sin(-ob.angleRad);
    const relX = x - ob.x;
    const relY = y - ob.y;
    const lx = relX * cos - relY * sin;
    const ly = relX * sin + relY * cos;

    const closestX = Math.max(-ob.halfW, Math.min(ob.halfW, lx));
    const closestY = Math.max(-ob.halfH, Math.min(ob.halfH, ly));
    const dx = lx - closestX;
    const dy = ly - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq >= entityRadius * entityRadius) return { x, y, collided: false };

    let nlx = lx;
    let nly = ly;
    if (distSq > 1e-6) {
      const d = Math.sqrt(distSq);
      const push = entityRadius - d;
      nlx += (dx / d) * push;
      nly += (dy / d) * push;
    } else {
      const penL = Math.abs(lx + ob.halfW);
      const penR = Math.abs(ob.halfW - lx);
      const penT = Math.abs(ly + ob.halfH);
      const penB = Math.abs(ob.halfH - ly);
      const m = Math.min(penL, penR, penT, penB);
      if (m === penL) nlx = -ob.halfW - entityRadius;
      else if (m === penR) nlx = ob.halfW + entityRadius;
      else if (m === penT) nly = -ob.halfH - entityRadius;
      else nly = ob.halfH + entityRadius;
    }

    const rCos = Math.cos(ob.angleRad);
    const rSin = Math.sin(ob.angleRad);
    return {
      x: ob.x + nlx * rCos - nly * rSin,
      y: ob.y + nlx * rSin + nly * rCos,
      collided: true,
    };
  }

  // Axis-aligned rectangle
  const minX = ob.x - ob.halfW;
  const maxX = ob.x + ob.halfW;
  const minY = ob.y - ob.halfH;
  const maxY = ob.y + ob.halfH;
  const closestX = Math.max(minX, Math.min(maxX, x));
  const closestY = Math.max(minY, Math.min(maxY, y));
  const dx = x - closestX;
  const dy = y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= entityRadius * entityRadius) return { x, y, collided: false };

  let cx = x;
  let cy = y;
  if (distSq > 1e-6) {
    const d = Math.sqrt(distSq);
    const push = entityRadius - d;
    cx += (dx / d) * push;
    cy += (dy / d) * push;
  } else {
    const penLeft = Math.abs(cx - minX);
    const penRight = Math.abs(maxX - cx);
    const penTop = Math.abs(cy - minY);
    const penBottom = Math.abs(maxY - cy);
    const minPen = Math.min(penLeft, penRight, penTop, penBottom);
    if (minPen === penLeft) cx = minX - entityRadius;
    else if (minPen === penRight) cx = maxX + entityRadius;
    else if (minPen === penTop) cy = minY - entityRadius;
    else cy = maxY + entityRadius;
  }
  return { x: cx, y: cy, collided: true };
}

/**
 * Checks whether (x, y) stands inside any walkable stone bridge deck polygon.
 */
export function isOnBridgeDeck(
  x: number,
  y: number,
  bridges: BridgeSpanSpec[],
  pad = 0.2,
): BridgeSpanSpec | null {
  for (const b of bridges) {
    if (
      typeof b.angleRad === 'number' &&
      typeof b.cx === 'number' &&
      typeof b.cy === 'number' &&
      typeof b.length === 'number' &&
      typeof b.width === 'number'
    ) {
      const dx = x - b.cx;
      const dy = y - b.cy;
      const c = Math.cos(-b.angleRad);
      const s = Math.sin(-b.angleRad);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.length * 0.5 + pad && Math.abs(ly) <= b.width * 0.5 + pad) {
        return b;
      }
      continue;
    }
    if (x >= b.xMin - pad && x <= b.xMax + pad && y >= b.yMin - pad && y <= b.yMax + pad) {
      return b;
    }
  }
  return null;
}

/**
 * Smooth obstacle solver across standalone walls, dead zones, props, and river borders.
 */
export function resolveObstacleCollision(
  x: number,
  y: number,
  entityRadius: number,
  obstacles: LevelObstacleSpec[],
  options?: {
    riverZones?: RiverZoneSpec[];
    bridgeSpans?: BridgeSpanSpec[];
    forProjectile?: boolean;
    playerProjectile?: boolean;
    layout?: HandcraftedLevelLayout;
  },
): { x: number; y: number; collided: boolean } {
  let cx = x;
  let cy = y;
  let collided = false;
  const forProj = Boolean(options?.forProjectile);
  const playerProj = Boolean(options?.playerProjectile);

  for (const ob of obstacles) {
    if (forProj) {
      if (!ob.blocksProjectiles) continue;
      if (playerProj && !ob.blocksAllProjectiles) continue;
    } else if (!ob.blocksMovement) {
      continue;
    }

    const res = resolveSingleObstacle(cx, cy, entityRadius, ob);
    if (res.collided) {
      cx = res.x;
      cy = res.y;
      collided = true;
    }
  }

  // Standalone River Hazard vs. Walkable Bridge Deck override (ground entities only)
  if (!forProj && options?.riverZones && options.riverZones.length > 0) {
    let skipRiverCheck = false;
    if (options.layout && entityRadius <= 2.4) {
      const cache = getLevelSpatialCache(options.layout);
      const cellIdx = sampleCacheCellIndex(cache, cx, cy);
      if (cellIdx >= 0 && (cache.cellFlags[cellIdx] & FLAG_SAFE_OUTSIDE_RIVER) !== 0) {
        skipRiverCheck = true;
      }
    }

    if (!skipRiverCheck) {
      const bridges = options.bridgeSpans ?? [];
      const activeBridge = isOnBridgeDeck(cx, cy, bridges, entityRadius * 0.2);
      if (!activeBridge) {
        for (const rv of options.riverZones) {
          const shorePad = entityRadius + rv.shoreCurbWidth * 0.35;
          const rRes = resolveOutsidePolygonCollision(cx, cy, shorePad, rv.polygon);
          if (rRes.collided) {
            // If pushed near a bridge mouth, allow smoothly stepping onto the bridge deck instead of snapping sideways
            const nearBridge = isOnBridgeDeck(rRes.x, rRes.y, bridges, 0.35);
            if (!nearBridge) {
              cx = rRes.x;
              cy = rRes.y;
              collided = true;
            }
          }
        }
      }
    }
  }

  return { x: cx, y: cy, collided };
}

/**
 * Evaluates exact stair/ramp match if (wx, wy) is inside any ramp corridor.
 */
export function getStairRampAtWorld(
  wx: number,
  wy: number,
  layout?: HandcraftedLevelLayout | null,
): { ramp: StairRampSpec; t: number; elevation: number; perpDist: number } | null {
  if (!layout?.stairRamps || layout.stairRamps.length === 0) return null;
  const cache = getLevelSpatialCache(layout);
  const cellIdx = sampleCacheCellIndex(cache, wx, wy);
  if (cellIdx >= 0 && (cache.cellFlags[cellIdx] & FLAG_NEAR_RAMP) === 0) {
    return null;
  }

  for (const cr of cache.ramps) {
    if (wx < cr.minX || wx > cr.maxX || wy < cr.minY || wy > cr.maxY) continue;
    const r = cr.ramp;
    const tRaw = ((wx - r.x1) * cr.dx + (wy - r.y1) * cr.dy) / cr.lenSq;
    if (tRaw < -0.08 || tRaw > 1.08) continue;
    const projX = r.x1 + cr.dx * tRaw;
    const projY = r.y1 + cr.dy * tRaw;
    const perpDist = Math.hypot(wx - projX, wy - projY);
    const halfWAtT = getRampHalfWidthAtT(r, tRaw);
    if (perpDist <= halfWAtT + 0.12) {
      const t = Math.max(0, Math.min(1, tRaw));
      const elevation = r.fromElevation + (r.toElevation - r.fromElevation) * t;
      return { ramp: r, t, elevation, perpDist };
    }
  }
  return null;
}

/**
 * Returns the ground Y-up world elevation at (wx, wy), interpolating smoothly across stairs/ramps.
 * Runs in O(1) via the pre-baked 1-unit spatial grid away from cliff rims and ramps.
 */
export function getElevationAtWorld(
  wx: number,
  wy: number,
  layout?: HandcraftedLevelLayout | null,
): number {
  if (!layout) return 0;
  const hasZones = Boolean(layout.elevationZones && layout.elevationZones.length > 0);
  const hasRamps = Boolean(layout.stairRamps && layout.stairRamps.length > 0);
  if (!hasZones && !hasRamps) return 0;

  const cache = getLevelSpatialCache(layout);
  const cellIdx = sampleCacheCellIndex(cache, wx, wy);
  if (cellIdx >= 0) {
    const flags = cache.cellFlags[cellIdx];
    if ((flags & (FLAG_NEAR_RAMP | FLAG_NEAR_ELEV_EDGE)) === 0) {
      return cache.elevGrid[cellIdx];
    }
    if ((flags & FLAG_NEAR_RAMP) !== 0) {
      const rampHit = getStairRampAtWorld(wx, wy, layout);
      if (rampHit) return rampHit.elevation;
    }
    if ((flags & FLAG_NEAR_ELEV_EDGE) === 0) {
      return cache.elevGrid[cellIdx];
    }
  } else if (hasRamps) {
    const rampHit = getStairRampAtWorld(wx, wy, layout);
    if (rampHit) return rampHit.elevation;
  }

  let highest = 0;
  for (const cz of cache.elevationZones) {
    if (wx < cz.minX || wx > cz.maxX || wy < cz.minY || wy > cz.maxY) continue;
    if (cz.zone.elevation > highest && isPointInsidePolygon(wx, wy, cz.zone.polygon)) {
      highest = cz.zone.elevation;
    }
  }
  return highest;
}

function isPointInsideConnectingRamp(
  px: number,
  py: number,
  zoneElev: number,
  cache: LevelSpatialCache,
  pad = 0.2,
): boolean {
  const ramps = cache.ramps;
  if (ramps.length === 0) return false;
  for (const cr of ramps) {
    const r = cr.ramp;
    const touchesZone =
      Math.abs(r.toElevation - zoneElev) < 0.25 || Math.abs(r.fromElevation - zoneElev) < 0.25;
    if (!touchesZone) continue;
    if (px < cr.minX - 2.0 || px > cr.maxX + 2.0 || py < cr.minY - 2.0 || py > cr.maxY + 2.0) {
      continue;
    }
    const t = ((px - r.x1) * cr.dx + (py - r.y1) * cr.dy) / cr.lenSq;
    if (t < -0.18 || t > 1.32) continue;
    const projX = r.x1 + cr.dx * t;
    const projY = r.y1 + cr.dy * t;
    const perpDist = Math.hypot(px - projX, py - projY);
    const halfWAtT = getRampHalfWidthAtT(r, t);
    if (perpDist <= Math.max(0.4, halfWAtT - pad)) {
      return true;
    }
  }
  return false;
}

function resolveElevationDropoffCollision(
  x: number,
  y: number,
  entityRadius: number,
  layout: HandcraftedLevelLayout,
  prevX?: number,
  prevY?: number,
): { x: number; y: number; collided: boolean } {
  const zones = layout.elevationZones;
  if (!zones || zones.length === 0) return { x, y, collided: false };

  const cache = getLevelSpatialCache(layout);
  const curIdx = sampleCacheCellIndex(cache, x, y);
  const curFlags = curIdx >= 0 ? cache.cellFlags[curIdx] : FLAG_NEAR_RAMP | FLAG_NEAR_ELEV_EDGE;
  let prevFlags = curFlags;
  if (typeof prevX === 'number' && typeof prevY === 'number') {
    const pIdx = sampleCacheCellIndex(cache, prevX, prevY);
    prevFlags = pIdx >= 0 ? cache.cellFlags[pIdx] : FLAG_NEAR_RAMP | FLAG_NEAR_ELEV_EDGE;
  }

  // O(1) early exit when neither current nor previous position is near a stair ramp or cliff rim
  if (((curFlags | prevFlags) & (FLAG_NEAR_RAMP | FLAG_NEAR_ELEV_EDGE)) === 0) {
    return { x, y, collided: false };
  }

  let cx = x;
  let cy = y;
  let collided = false;

  // Enforce tapered stone curbs along the left/right edges of active flared stair ramps
  if (((curFlags | prevFlags) & FLAG_NEAR_RAMP) !== 0 && cache.ramps.length > 0) {
    for (const cr of cache.ramps) {
      if (cx < cr.minX || cx > cr.maxX || cy < cr.minY || cy > cr.maxY) continue;
      const r = cr.ramp;
      const tCur = ((cx - r.x1) * cr.dx + (cy - r.y1) * cr.dy) / cr.lenSq;
      if (tCur < 0.05 || tCur > 0.95) continue;

      const halfWAtT = getRampHalfWidthAtT(r, tCur);
      const signedPerp = (cx - r.x1) * cr.nx + (cy - r.y1) * cr.ny;
      const railHalfThick = r.organicFlared ? 0.24 : 0.28;
      const railCenter = halfWAtT + railHalfThick;
      const innerLimit = halfWAtT - Math.min(0.4, entityRadius * 0.45);
      const outerLimit = railCenter + railHalfThick + entityRadius;

      if (Math.abs(signedPerp) > innerLimit && Math.abs(signedPerp) < outerLimit) {
        const prevPerp =
          typeof prevX === 'number' && typeof prevY === 'number'
            ? (prevX - r.x1) * cr.nx + (prevY - r.y1) * cr.ny
            : signedPerp;
        const sideSign = signedPerp >= 0 ? 1 : -1;
        const targetPerp = Math.abs(prevPerp) <= railCenter ? sideSign * innerLimit : sideSign * outerLimit;
        const delta = targetPerp - signedPerp;
        cx += cr.nx * delta;
        cy += cr.ny * delta;
        collided = true;
      }
    }
  }

  if (((curFlags | prevFlags) & FLAG_NEAR_ELEV_EDGE) === 0) {
    return { x: cx, y: cy, collided };
  }

  const aabbMargin = entityRadius + 2.5;
  const rSq = entityRadius * entityRadius;

  for (const cz of cache.elevationZones) {
    const edges = cz.interiorDropEdges;
    if (edges.length === 0) continue;

    // AABB reject when both current and previous positions are clearly outside the zone's bounding box
    const curOutAabb =
      cx < cz.minX - aabbMargin ||
      cx > cz.maxX + aabbMargin ||
      cy < cz.minY - aabbMargin ||
      cy > cz.maxY + aabbMargin;
    const prevOutAabb =
      typeof prevX !== 'number' ||
      typeof prevY !== 'number' ||
      prevX < cz.minX - aabbMargin ||
      prevX > cz.maxX + aabbMargin ||
      prevY < cz.minY - aabbMargin ||
      prevY > cz.maxY + aabbMargin;
    if (curOutAabb && prevOutAabb) continue;

    const poly = cz.zone.polygon;
    const curInside = !curOutAabb && isPointInsidePolygon(cx, cy, poly);
    const prevInside =
      typeof prevX === 'number' && typeof prevY === 'number'
        ? !prevOutAabb && isPointInsidePolygon(prevX, prevY, poly)
        : curInside;

    // Crossed sheer cliff edge in one step without using a stair ramp -> snap back to previous tier side
    if (
      typeof prevX === 'number' &&
      typeof prevY === 'number' &&
      prevInside !== curInside &&
      !isPointInsideConnectingRamp((prevX + cx) * 0.5, (prevY + cy) * 0.5, cz.zone.elevation, cache, 0.05) &&
      !isPointInsideConnectingRamp(cx, cy, cz.zone.elevation, cache, 0.05)
    ) {
      let bestDistSq = Infinity;
      let bestPtX = cx;
      let bestPtY = cy;
      let bestNx = 0;
      let bestNy = 1;
      let foundDropEdge = false;
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        const cp = closestPointOnSegment(cx, cy, e.ax, e.ay, e.bx, e.by);
        if (cp.distSq < bestDistSq) {
          foundDropEdge = true;
          bestDistSq = cp.distSq;
          bestPtX = cp.x;
          bestPtY = cp.y;
          // outNx/outNy points outward; if prevInside was true, push inward (-outN)
          bestNx = prevInside ? -e.outNx : e.outNx;
          bestNy = prevInside ? -e.outNy : e.outNy;
        }
      }
      if (foundDropEdge) {
        cx = bestPtX + bestNx * (entityRadius + 0.08);
        cy = bestPtY + bestNy * (entityRadius + 0.08);
        collided = true;
      }
    }

    const insideNow = isPointInsidePolygon(cx, cy, poly);
    for (let i = 0; i < edges.length; i += 1) {
      const e = edges[i];
      if (
        cx < e.minX - entityRadius ||
        cx > e.maxX + entityRadius ||
        cy < e.minY - entityRadius ||
        cy > e.maxY + entityRadius
      ) {
        continue;
      }
      const cp = closestPointOnSegment(cx, cy, e.ax, e.ay, e.bx, e.by);
      if (cp.distSq >= rSq) continue;

      if (isPointInsideConnectingRamp(cp.x, cp.y, cz.zone.elevation, cache, 0.18)) {
        continue;
      }

      const d = Math.sqrt(cp.distSq);
      const nx = insideNow ? -e.outNx : e.outNx;
      const ny = insideNow ? -e.outNy : e.outNy;
      const push = entityRadius - d;
      cx += nx * push;
      cy += ny * push;
      collided = true;
    }
  }

  return { x: cx, y: cy, collided };
}

/**
 * Full level collision solver using O(1) spatial grid acceleration + 6 x 6 chunk broadphase.
 */
export function resolveAllLevelGeometry(
  x: number,
  y: number,
  entityRadius: number,
  wallMargin: number,
  layout: HandcraftedLevelLayout,
  options?: { forProjectile?: boolean; playerProjectile?: boolean; prevX?: number; prevY?: number },
): { x: number; y: number; collided: boolean } {
  const northExtra = 0.2;
  let pos = resolveLayoutBoundaryCollision(
    x,
    y,
    wallMargin,
    layout,
    northExtra,
  );
  let anyCollided = pos.collided;

  const cache = getLevelSpatialCache(layout);
  const useChunkBroadphase = entityRadius <= 1.8 && cache.chunkObstacles.length > 0;

  for (let iter = 0; iter < 3; iter += 1) {
    const candidateObs = useChunkBroadphase
      ? cache.chunkObstacles[
          getChunkIndexAtWorld(pos.x, pos.y, layout.landscapeWorldW, layout.landscapeWorldH)
        ] ?? layout.obstacles
      : layout.obstacles;

    const obRes = resolveObstacleCollision(pos.x, pos.y, entityRadius, candidateObs, {
      riverZones: layout.riverZones,
      bridgeSpans: layout.bridgeSpans,
      forProjectile: options?.forProjectile,
      playerProjectile: options?.playerProjectile,
      layout,
    });
    const cliffRes =
      !options?.forProjectile && layout.elevationZones && layout.elevationZones.length > 0
        ? resolveElevationDropoffCollision(
            obRes.x,
            obRes.y,
            entityRadius,
            layout,
            options?.prevX,
            options?.prevY,
          )
        : { x: obRes.x, y: obRes.y, collided: false };

    if (obRes.collided || cliffRes.collided) {
      anyCollided = true;
      pos = resolveLayoutBoundaryCollision(
        cliffRes.x,
        cliffRes.y,
        wallMargin,
        layout,
        northExtra,
      );
    } else {
      break;
    }
  }

  return { x: pos.x, y: pos.y, collided: anyCollided };
}

/**
 * Tangential steering around interior obstacles, walls, dead zones, and river shorelines.
 */
export function applyObstacleAvoidance(
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  entityRadius: number,
  obstacles: LevelObstacleSpec[],
  riverZones?: RiverZoneSpec[],
  bridgeSpans?: BridgeSpanSpec[],
): { dirX: number; dirY: number } {
  if (obstacles.length === 0 && (!riverZones || riverZones.length === 0)) {
    return { dirX, dirY };
  }
  let sx = dirX;
  let sy = dirY;
  const probeDist = entityRadius + 1.65;
  const probeX = x + dirX * probeDist;
  const probeY = y + dirY * probeDist;

  for (const ob of obstacles) {
    if (!ob.blocksMovement) continue;
    const padX = ob.halfW + entityRadius + 0.65;
    const padY = ob.halfH + entityRadius + 0.65;
    if (Math.abs(probeX - ob.x) < padX && Math.abs(probeY - ob.y) < padY) {
      const rx = x - ob.x;
      const ry = y - ob.y;
      if (Math.abs(ry) >= ob.halfH * 0.65) {
        sx += (rx >= 0 ? 1 : -1) * 0.95;
      } else {
        sy += (ry >= 0 ? 1 : -1) * 0.95;
      }
    }
  }

  if (riverZones && riverZones.length > 0 && !isOnBridgeDeck(probeX, probeY, bridgeSpans ?? [], 0.25)) {
    for (const rv of riverZones) {
      if (isPointInsidePolygon(probeX, probeY, rv.polygon)) {
        // Steer toward nearest bridge deck entrance
        const bridges = bridgeSpans ?? [];
        if (bridges.length > 0) {
          let bestBx = bridges[0].xMin * 0.5 + bridges[0].xMax * 0.5;
          let bestDist = Infinity;
          for (const b of bridges) {
            const bx = (b.xMin + b.xMax) * 0.5;
            const d = Math.abs(x - bx);
            if (d < bestDist) {
              bestDist = d;
              bestBx = bx;
            }
          }
          sx += (bestBx >= x ? 1 : -1) * 1.1;
        }
      }
    }
  }

  return { dirX: sx, dirY: sy };
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

export function doesSegmentCrossPolygonEdge(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  poly: LevelPoint[],
): boolean {
  const n = poly.length;
  for (let i = 0; i < n; i += 1) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % n];
    if (segmentsIntersect(ax, ay, bx, by, p1.x, p1.y, p2.x, p2.y)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether direct straight-line movement between (ax, ay) and (bx, by)
 * is obstructed by the outer perimeter, interior walls, desk, or river (unless on bridge).
 */
export function doesSegmentCrossAnyBarrier(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  layout: HandcraftedLevelLayout,
): boolean {
  if (layout.islandPolygons && layout.islandPolygons.length > 0) {
    for (const stepFrac of [0.25, 0.5, 0.75]) {
      const sx = ax + (bx - ax) * stepFrac;
      const sy = ay + (by - ay) * stepFrac;
      if (!isPointInsideWalkableRegion(sx, sy, layout, 0.25)) {
        return true;
      }
    }
  } else if (doesSegmentCrossPolygonEdge(ax, ay, bx, by, layout.boundaryPolygon)) {
    return true;
  }

  for (const ob of layout.obstacles) {
    if (!ob.blocksMovement) continue;
    if (ob.role !== 'wall' && ob.role !== 'desk' && ob.role !== 'pit') continue;
    if (ob.polygon && ob.polygon.length >= 3) {
      if (doesSegmentCrossPolygonEdge(ax, ay, bx, by, ob.polygon)) return true;
    } else {
      const box: LevelPoint[] = [
        { x: ob.x - ob.halfW, y: ob.y - ob.halfH },
        { x: ob.x + ob.halfW, y: ob.y - ob.halfH },
        { x: ob.x + ob.halfW, y: ob.y + ob.halfH },
        { x: ob.x - ob.halfW, y: ob.y + ob.halfH },
      ];
      if (doesSegmentCrossPolygonEdge(ax, ay, bx, by, box)) return true;
    }
  }

  if (layout.riverZones.length > 0) {
    const midX = (ax + bx) * 0.5;
    const midY = (ay + by) * 0.5;
    for (const rv of layout.riverZones) {
      if (
        (doesSegmentCrossPolygonEdge(ax, ay, bx, by, rv.polygon) ||
          isPointInsidePolygon(midX, midY, rv.polygon)) &&
        !isOnBridgeDeck(midX, midY, layout.bridgeSpans, 0.25)
      ) {
        return true;
      }
    }
  }

  if (layout.elevationZones && layout.elevationZones.length > 0) {
    const cache = getLevelSpatialCache(layout);
    for (const z of layout.elevationZones) {
      if (doesSegmentCrossPolygonEdge(ax, ay, bx, by, z.polygon)) {
        const midX = (ax + bx) * 0.5;
        const midY = (ay + by) * 0.5;
        if (!isPointInsideConnectingRamp(midX, midY, z.elevation, cache, 0.15)) {
          return true;
        }
      }
    }
  }

  return false;
}

export function findNearestRoom(x: number, y: number, rooms: LevelRoomNode[]): LevelRoomNode | null {
  if (rooms.length === 0) return null;
  let best = rooms[0];
  let bestD = Infinity;
  for (const r of rooms) {
    const d = Math.hypot(x - r.cx, y - r.cy);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

export function getNextRoomWaypoint(
  fromRoomId: string,
  toRoomId: string,
  rooms: LevelRoomNode[],
): LevelRoomNode | null {
  if (fromRoomId === toRoomId) return null;
  const map = new Map<string, LevelRoomNode>();
  for (const r of rooms) map.set(r.id, r);
  const visited = new Set<string>([fromRoomId]);
  const queue: Array<{ id: string; firstStep: string | null }> = [
    { id: fromRoomId, firstStep: null },
  ];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const node = map.get(cur.id);
    if (!node) continue;
    for (const nb of node.neighbors) {
      if (visited.has(nb)) continue;
      const nextFirst = cur.firstStep ?? nb;
      if (nb === toRoomId) {
        return map.get(nextFirst) ?? null;
      }
      visited.add(nb);
      queue.push({ id: nb, firstStep: nextFirst });
    }
  }
  return null;
}

export function pickJaggedEdgeIncursionPoint(
  poly: LevelPoint[],
  heroX: number,
  heroY: number,
): { edgeX: number; edgeY: number; spawnX: number; spawnY: number; inwardAngle: number } {
  const n = poly.length;
  if (n < 3) {
    const a = Math.random() * Math.PI * 2;
    return {
      edgeX: heroX + Math.cos(a) * 14,
      edgeY: heroY + Math.sin(a) * 14,
      spawnX: heroX + Math.cos(a) * 12,
      spawnY: heroY + Math.sin(a) * 12,
      inwardAngle: a + Math.PI,
    };
  }

  interface EdgeSample {
    x: number;
    y: number;
    nx: number;
    ny: number;
    d: number;
  }

  const allSamples: EdgeSample[] = [];
  const idealCandidates: EdgeSample[] = [];

  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const edgeLen = Math.hypot(ex, ey);
    if (edgeLen < 1e-3) continue;

    let nx = -ey / edgeLen;
    let ny = ex / edgeLen;
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    if (!isPointInsidePolygon(midX + nx * 0.35, midY + ny * 0.35, poly)) {
      nx = -nx;
      ny = -ny;
    }

    const steps = Math.max(1, Math.ceil(edgeLen / 5.0));
    for (let s = 0; s < steps; s += 1) {
      const t = (s + 0.15 + Math.random() * 0.7) / steps;
      const sx = a.x + ex * t;
      const sy = a.y + ey * t;
      const d = Math.hypot(sx - heroX, sy - heroY);
      const sample: EdgeSample = { x: sx, y: sy, nx, ny, d };
      allSamples.push(sample);
      if (d >= 9.0 && d <= 22.0) {
        idealCandidates.push(sample);
      }
    }
  }

  const chosen =
    idealCandidates.length > 0
      ? idealCandidates[Math.floor(Math.random() * idealCandidates.length)]
      : allSamples.reduce((best, cur) => {
          const dBest = Math.abs(best.d - 14.5);
          const dCur = Math.abs(cur.d - 14.5);
          return dCur < dBest ? cur : best;
        }, allSamples[0] ?? { x: poly[0].x, y: poly[0].y, nx: 0, ny: 1, d: 14 });

  const inwardAngle = Math.atan2(heroY - chosen.y, heroX - chosen.x);
  const pulled = resolvePolygonBoundaryCollision(
    chosen.x + chosen.nx * 1.8,
    chosen.y + chosen.ny * 1.8,
    1.35,
    poly,
  );
  return {
    edgeX: chosen.x,
    edgeY: chosen.y,
    spawnX: pulled.x,
    spawnY: pulled.y,
    inwardAngle,
  };
}

export function pickJaggedEdgeIncursionPointForLayout(
  layout: HandcraftedLevelLayout,
  heroX: number,
  heroY: number,
): { edgeX: number; edgeY: number; spawnX: number; spawnY: number; inwardAngle: number } {
  const islands =
    layout.islandPolygons && layout.islandPolygons.length > 0
      ? layout.islandPolygons
      : [layout.boundaryPolygon];

  interface EdgeSample {
    x: number;
    y: number;
    nx: number;
    ny: number;
    d: number;
  }

  const allSamples: EdgeSample[] = [];
  const idealCandidates: EdgeSample[] = [];

  for (const poly of islands) {
    const n = poly.length;
    if (n < 3) continue;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const edgeLen = Math.hypot(ex, ey);
      if (edgeLen < 1e-3) continue;

      let nx = -ey / edgeLen;
      let ny = ex / edgeLen;
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      if (!isPointInsidePolygon(midX + nx * 0.35, midY + ny * 0.35, poly)) {
        nx = -nx;
        ny = -ny;
      }

      // Skip internal river shoreline faces and bridge deck openings
      const onRiverFace = layout.riverZones.some((rv) =>
        isPointInsidePolygon(midX - nx * 1.5, midY - ny * 1.5, rv.polygon),
      );
      if (onRiverFace || isOnBridgeDeck(midX, midY, layout.bridgeSpans, 2.2)) {
        continue;
      }

      const steps = Math.max(1, Math.ceil(edgeLen / 5.0));
      for (let s = 0; s < steps; s += 1) {
        const t = (s + 0.15 + Math.random() * 0.7) / steps;
        const sx = a.x + ex * t;
        const sy = a.y + ey * t;
        if (isOnBridgeDeck(sx, sy, layout.bridgeSpans, 2.0)) continue;
        const d = Math.hypot(sx - heroX, sy - heroY);
        const sample: EdgeSample = { x: sx, y: sy, nx, ny, d };
        allSamples.push(sample);
        if (d >= 9.0 && d <= 22.0) {
          idealCandidates.push(sample);
        }
      }
    }
  }

  if (allSamples.length === 0) {
    return pickJaggedEdgeIncursionPoint(layout.boundaryPolygon, heroX, heroY);
  }

  const chosen =
    idealCandidates.length > 0
      ? idealCandidates[Math.floor(Math.random() * idealCandidates.length)]
      : allSamples.reduce((best, cur) => {
          const dBest = Math.abs(best.d - 14.5);
          const dCur = Math.abs(cur.d - 14.5);
          return dCur < dBest ? cur : best;
        }, allSamples[0]);

  const inwardAngle = Math.atan2(heroY - chosen.y, heroX - chosen.x);
  const pulled = resolveAllLevelGeometry(
    chosen.x + chosen.nx * 2.1,
    chosen.y + chosen.ny * 2.1,
    0.85,
    1.35,
    layout,
  );
  return {
    edgeX: chosen.x,
    edgeY: chosen.y,
    spawnX: pulled.x,
    spawnY: pulled.y,
    inwardAngle,
  };
}


// =========================================================================
// 3D ENGINE & COMBAT ADAPTERS (Powered by Handcrafted glitchv0.1 Layouts)
// =========================================================================

export interface RiskShrineSpec {
  x: number;
  z: number;
  interactRadius: number;
}

export interface TrackCombatMeta {
  trackId: string;
  spawnPos: { x: number; z: number };
  shrine: RiskShrineSpec;
  extractionPos: { x: number; z: number };
  miniBossSpawn: { x: number; z: number };
  mainBossSpawn: { x: number; z: number };
  foeSprites: [SpriteKey, SpriteKey, SpriteKey, SpriteKey];
}

const TRACK_FOE_SPRITES: Record<string, [SpriteKey, SpriteKey, SpriteKey, SpriteKey]> = {
  track_01_feed_king: ['doomscroll_drone', 'botfarm_caster', 'moderation_brute', 'glitch_imp'],
  track_02_fateful: ['botfarm_caster', 'doomscroll_drone', 'moderation_brute', 'glitch_imp'],
  track_03_cursery_rhymez: ['glitch_imp', 'doomscroll_drone', 'botfarm_caster', 'moderation_brute'],
  track_04_steel_and_flesh: ['moderation_brute', 'doomscroll_drone', 'glitch_imp', 'botfarm_caster'],
};

export function getTrackCombatMeta(trackId: string): TrackCombatMeta {
  const layout = getLevelLayout(trackId);
  const shrinePad = layout.shrinePads[0] ?? { x: 24.5, y: 0 };
  const rooms = layout.rooms;
  const midRoom = rooms[Math.floor(rooms.length * 0.5)] ?? { cx: 0, cy: 0 };
  const farRoom =
    rooms.reduce(
      (best, r) => {
        const d = Math.hypot(r.cx - layout.spawnPoint.x, r.cy - layout.spawnPoint.y);
        return d > best.dist ? { dist: d, room: r } : best;
      },
      { dist: -1, room: rooms[rooms.length - 1] ?? midRoom },
    ).room;

  return {
    trackId: layout.trackId,
    spawnPos: { x: layout.spawnPoint.x, z: layout.spawnPoint.y },
    shrine: { x: shrinePad.x, z: shrinePad.y, interactRadius: 4.8 },
    extractionPos: {
      x: layout.extractionArch.triggerX,
      z: layout.extractionArch.triggerY,
    },
    miniBossSpawn: { x: midRoom.cx, z: midRoom.cy },
    mainBossSpawn: { x: farRoom.cx, z: farRoom.cy },
    foeSprites: TRACK_FOE_SPRITES[layout.trackId] ?? TRACK_FOE_SPRITES.track_01_feed_king,
  };
}

export function resolveWorldPositionForTrack(
  trackId: string,
  nextX: number,
  nextZ: number,
  prevX: number,
  prevZ: number,
  radius = 0.72,
): { x: number; z: number; elevation: number } {
  const layout = getLevelLayout(trackId);
  const res = resolveAllLevelGeometry(nextX, nextZ, radius, radius * 1.15, layout, {
    prevX,
    prevY: prevZ,
  });
  return {
    x: res.x,
    z: res.y,
    elevation: getElevationAtWorld(res.x, res.y, layout),
  };
}

export function getElevationForTrack(trackId: string, x: number, z: number): number {
  return getElevationAtWorld(x, z, getLevelLayout(trackId));
}

export function pickSafeEnemySpawnForTrack(
  trackId: string,
  heroX: number,
  heroZ: number,
): { x: number; z: number } {
  const layout = getLevelLayout(trackId);
  const picked = pickJaggedEdgeIncursionPointForLayout(layout, heroX, heroZ);
  const resolved = resolveAllLevelGeometry(picked.spawnX, picked.spawnY, 0.9, 1.0, layout, {
    prevX: picked.spawnX,
    prevY: picked.spawnY,
  });
  return { x: resolved.x, z: resolved.y };
}
