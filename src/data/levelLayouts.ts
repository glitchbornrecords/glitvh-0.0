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

import { BiomeVisualTheme } from '../engine/GothicUnitSprites';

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
  leftParapet: LevelObstacleSpec;
  rightParapet: LevelObstacleSpec;
  pillars: LevelObstacleSpec[];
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
  rooms: LevelRoomNode[];
  /** Standalone Y-sorted walls, dead zones (desk, MRI pit, well, crib, clock, cages, reactor), and props */
  obstacles: LevelObstacleSpec[];
  /** Standalone river / water hazard objects with definitive shoreline borders */
  riverZones: RiverZoneSpec[];
  /** Standalone walkable stone bridges spanning over rivers with side parapet borders */
  bridgeSpans: BridgeSpanSpec[];
  /** Optional walkable floor hazard vents (e.g. Cursery Rhymez Toxic Nursery Mist vents) */
  mistVents?: MistVentZoneSpec[];
  /** Optional beat-synced Live Circuit Conduits (Steel & Flesh voltage strips) */
  circuitConduits?: CircuitConduitSpec[];
  /** Optional Psychonaut Gravity Wells (Steel & Flesh warping cosmic rings) */
  gravityWells?: GravityWellZoneSpec[];
  /** Pre-indexed 6 x 6 (36-chunk) spatial grid */
  chunks: ArenaChunkCell[];
  extractionArch: ExtractionArchSpec;
  shrinePads: LevelPoint[];
  chestAlcoves: Array<LevelPoint & { isBossChest?: boolean }>;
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
    ['nw', leftCenter, yMin + 0.4],
    ['ne', rightCenter, yMin + 0.4],
    ['sw', leftCenter, yMax - 0.4],
    ['se', rightCenter, yMax - 0.4],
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
    })),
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
): ArenaChunkCell[] {
  const chunks: ArenaChunkCell[] = [];
  const halfW = ARENA_WORLD_W * 0.5;
  const halfH = ARENA_WORLD_H * 0.5;

  for (let row = 0; row < ARENA_CHUNK_ROWS; row += 1) {
    for (let col = 0; col < ARENA_CHUNK_COLS; col += 1) {
      const index = row * ARENA_CHUNK_COLS + col;
      const xMin = -halfW + col * ARENA_CHUNK_W;
      const xMax = xMin + ARENA_CHUNK_W;
      const yMin = -halfH + row * ARENA_CHUNK_H;
      const yMax = yMin + ARENA_CHUNK_H;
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
// BUILD TRACK 01 (FEED KING) STANDALONE OBJECTS
// =========================================================================
const FEED_KING_BOUNDARY: LevelPoint[] = [
  { x: -11.5, y: -23.5 },
  { x: 11.5, y: -23.5 },
  { x: 22.5, y: -17.5 },
  { x: 29.5, y: -10.5 },
  { x: 40.5, y: -9.5 },
  { x: 45.0, y: 0.0 },
  { x: 41.5, y: 12.5 },
  { x: 29.0, y: 21.5 },
  { x: 13.0, y: 23.5 },
  { x: 10.0, y: 28.5 },
  { x: -10.0, y: 28.5 },
  { x: -13.0, y: 23.5 },
  { x: -29.0, y: 21.5 },
  { x: -41.5, y: 12.5 },
  { x: -45.0, y: 0.0 },
  { x: -40.5, y: -9.5 },
  { x: -29.5, y: -10.5 },
  { x: -22.5, y: -17.5 },
];

const FEED_KING_RIVER: RiverZoneSpec = {
  id: 'fk_black_water_river',
  label: 'Black-Water Causeway River',
  shoreCurbWidth: 0.85,
  flowDirX: 1,
  flowDirY: 0.12,
  polygon: [
    // North shoreline flowing left-to-right across the causeway
    { x: -33.5, y: -12.5 },
    { x: -25.5, y: -5.5 },
    { x: -12.0, y: -2.0 },
    { x: 0.0, y: -0.5 },
    { x: 12.5, y: -2.0 },
    { x: 25.5, y: -5.5 },
    { x: 33.5, y: -12.5 },
    // East chasm turn-back
    { x: 36.5, y: -7.5 },
    { x: 27.5, y: 1.5 },
    { x: 13.5, y: 5.5 },
    { x: 0.0, y: 7.2 },
    { x: -13.5, y: 5.5 },
    { x: -27.5, y: 1.5 },
    { x: -36.5, y: -7.5 },
  ],
};

const FEED_KING_WEST_BRIDGE = makeBridgeSpec(
  'fk_west_bridge',
  'West Stone Arch Bridge',
  -18.5,
  -7.5,
  9.5,
  8.0,
);

const FEED_KING_EAST_BRIDGE = makeBridgeSpec(
  'fk_east_bridge',
  'East Stone Arch Bridge',
  19.5,
  -7.5,
  9.5,
  8.0,
);

const FEED_KING_BRIDGES: BridgeSpanSpec[] = [FEED_KING_WEST_BRIDGE, FEED_KING_EAST_BRIDGE];

const FEED_KING_OBSTACLES: LevelObstacleSpec[] = [
  // Continuous Sanctuary Clifftop Stone Parapet Ring (uniform masonry course & rounded/interlocked corner piers)
  makeWallSegment('fk_wall_n_left', -11.5, -24.2, -4.6, -24.2, 1.8, 2.8, 'Sanctum Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  // Physics-only northern archway threshold cap so hero/enemies never clip through the top gap
  {
    id: 'fk_wall_n_arch_threshold',
    kind: 'wall',
    role: 'wall',
    shape: 'rect',
    x: 0.0,
    y: -24.2,
    halfW: 5.0,
    halfH: 1.05,
    heightUnits: 2.8,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Archway Threshold',
    visualHidden: true,
  },
  makeWallSegment('fk_wall_n_right', 4.6, -24.2, 11.5, -24.2, 1.8, 2.8, 'Sanctum Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_nw_diag', -22.8, -18.0, -11.5, -24.2, 1.75, 2.75, 'North Bastion Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_nw_corner_45', -29.8, -11.0, -22.8, -18.0, 1.75, 2.7, 'Northwest Bastion Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_ne_diag', 11.5, -24.2, 22.8, -18.0, 1.75, 2.75, 'North Bastion Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_ne_corner_45', 22.8, -18.0, 29.8, -11.0, 1.75, 2.7, 'Northeast Bastion Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_w_upper', -41.2, -10.0, -29.8, -11.0, 1.75, 2.65, 'Ossuary Ruin Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_e_upper_shelf', 29.8, -11.0, 41.2, -10.0, 1.75, 2.65, 'Belfry North Shelf', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_w_outer', -45.8, 0.0, -41.2, -10.0, 1.8, 2.65, 'West Ossuary Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_w_lower', -45.8, 0.0, -42.2, 13.0, 1.8, 2.55, 'West Ossuary Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_sw_diag', -42.2, 13.0, -29.2, 22.2, 1.75, 2.4, 'South Cliff Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_s_left', -29.2, 22.2, -13.0, 24.2, 1.75, 2.35, 'South Cliff Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_s_step_l', -13.0, 24.2, -10.0, 29.2, 1.75, 2.35, 'South Gate Wing', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_s_center', -10.0, 29.2, 10.0, 29.2, 1.8, 2.35, 'South Gate Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_s_step_r', 10.0, 29.2, 13.0, 24.2, 1.75, 2.35, 'South Gate Wing', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_s_right', 13.0, 24.2, 29.2, 22.2, 1.75, 2.35, 'South Cliff Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_se_diag', 29.2, 22.2, 42.2, 13.0, 1.75, 2.4, 'East Cliff Parapet', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_e_lower', 42.2, 13.0, 45.8, 0.0, 1.8, 2.55, 'Belfry Cliff Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),
  makeWallSegment('fk_wall_e_upper', 45.8, 0.0, 41.2, -10.0, 1.8, 2.65, 'Belfry Cliff Wall', {
    spriteKey: 'fk_wall_masonry',
    wallStyle: 'clifftop',
  }),

  // Standalone Bridge Parapets (physics-only rails) & Corner Gargoyle Pillars
  FEED_KING_WEST_BRIDGE.leftParapet,
  FEED_KING_WEST_BRIDGE.rightParapet,
  ...FEED_KING_WEST_BRIDGE.pillars,
  FEED_KING_EAST_BRIDGE.leftParapet,
  FEED_KING_EAST_BRIDGE.rightParapet,
  ...FEED_KING_EAST_BRIDGE.pillars,

  // Standalone West Ossuary Stone Well (Dead Zone)
  {
    id: 'fk_ossuary_well',
    kind: 'well',
    role: 'well',
    shape: 'circle',
    x: -36.5,
    y: 2.0,
    halfW: 2.8,
    halfH: 2.5,
    radius: 2.75,
    heightUnits: 1.55,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: false,
    label: 'Ossuary Stone Well',
    spriteKey: 'fk_stone_well',
  },

  // Standalone Ruined Belfry Columns in East Alcove (wide walk-through openings)
  {
    id: 'fk_belfry_pillar_north',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 36.0,
    y: -4.2,
    halfW: 1.35,
    halfH: 1.35,
    radius: 1.35,
    heightUnits: 3.1,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Ruined Belfry Arch',
    spriteKey: 'fk_ruin_pillar',
  },
  {
    id: 'fk_belfry_pillar_south',
    kind: 'wall',
    role: 'ruin_pillar',
    shape: 'circle',
    x: 36.5,
    y: 12.2,
    halfW: 1.35,
    halfH: 1.35,
    radius: 1.35,
    heightUnits: 2.9,
    blocksMovement: true,
    blocksProjectiles: true,
    blocksAllProjectiles: true,
    label: 'Ruined Belfry Column',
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
  // ARCHIVE 01: FEED KING — SUNKEN OSSUARY & BLACK-WATER CAUSEWAY
  // =========================================================================
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    arenaName: 'Sunken Ossuary & Black-Water Causeway',
    renderMode: 'painted_clifftop',
    biomeTheme: 'feed_king',
    maxRadius: 48,
    spawnPoint: { x: 0.0, y: 19.5 },
    landscapeWorldW: ARENA_WORLD_W,
    landscapeWorldH: ARENA_WORLD_H,
    boundaryPolygon: FEED_KING_BOUNDARY,
    rooms: [
      {
        id: 'south_courtyard',
        name: 'South Ossuary Courtyard',
        cx: 0.0,
        cy: 17.5,
        safeRadius: 9.0,
        neighbors: ['west_bridge_south', 'east_bridge_south', 'west_ossuary_south', 'east_belfry_south'],
      },
      {
        id: 'west_ossuary_south',
        name: 'West Ossuary Lobe',
        cx: -29.0,
        cy: 11.5,
        safeRadius: 7.0,
        neighbors: ['south_courtyard', 'west_bridge_south', 'west_well_north'],
      },
      {
        id: 'west_well_north',
        name: 'Ossuary Well Court',
        cx: -35.5,
        cy: -6.0,
        safeRadius: 5.5,
        neighbors: ['west_ossuary_south', 'west_bridge_south'],
      },
      {
        id: 'west_bridge_south',
        name: 'West Bridge South Approach',
        cx: -18.5,
        cy: 10.5,
        safeRadius: 4.5,
        neighbors: ['south_courtyard', 'west_ossuary_south', 'west_well_north', 'west_bridge_north'],
      },
      {
        id: 'west_bridge_north',
        name: 'West Bridge North Landing',
        cx: -18.5,
        cy: -8.5,
        safeRadius: 4.5,
        neighbors: ['west_bridge_south', 'north_sanctum'],
      },
      {
        id: 'east_bridge_south',
        name: 'East Bridge South Approach',
        cx: 19.5,
        cy: 10.5,
        safeRadius: 4.5,
        neighbors: ['south_courtyard', 'east_belfry_south', 'east_bridge_north'],
      },
      {
        id: 'east_bridge_north',
        name: 'East Bridge North Landing',
        cx: 19.5,
        cy: -8.5,
        safeRadius: 4.5,
        neighbors: ['east_bridge_south', 'north_sanctum'],
      },
      {
        id: 'east_belfry_south',
        name: 'East Belfry Approach',
        cx: 31.5,
        cy: 11.0,
        safeRadius: 6.5,
        neighbors: ['south_courtyard', 'east_bridge_south', 'east_belfry_inner'],
      },
      {
        id: 'east_belfry_inner',
        name: 'East Belfry Alcove',
        cx: 37.5,
        cy: 2.0,
        safeRadius: 5.5,
        neighbors: ['east_belfry_south'],
      },
      {
        id: 'north_sanctum',
        name: 'Northern Archway Sanctum',
        cx: 0.0,
        cy: -14.5,
        safeRadius: 8.5,
        neighbors: ['west_bridge_north', 'east_bridge_north'],
      },
    ],
    obstacles: FEED_KING_OBSTACLES,
    riverZones: [FEED_KING_RIVER],
    bridgeSpans: FEED_KING_BRIDGES,
    chunks: buildArenaChunks(FEED_KING_OBSTACLES, [FEED_KING_RIVER], FEED_KING_BRIDGES),
    extractionArch: {
      kind: 'stone_arch',
      anchorX: 0.0,
      anchorY: -23.5,
      apertureW: 9.2,
      apertureH: 10.5,
      triggerX: 0.0,
      triggerY: -19.2,
      label: 'Archway Extraction',
    },
    shrinePads: [
      { x: -34.5, y: 11.5 },
      { x: 35.5, y: 7.5 },
      { x: 0.0, y: -13.5 },
    ],
    chestAlcoves: [
      { x: 0.0, y: 23.0, isBossChest: true },
      { x: -40.5, y: -2.5 },
      { x: 40.0, y: -1.5 },
      { x: -11.5, y: -16.5 },
      { x: 11.5, y: -16.5 },
    ],
    abyssInnerColor: '#1E253A',
    abyssOuterColor: '#0D111C',
    cliffRimGlow: 'rgba(167, 139, 250, 0.28)',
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

  return { x: cx, y: cy, collided };
}

/**
 * Full level collision solver using the 6 x 6 chunk broadphase + iterative boundary relaxation.
 */
export function resolveAllLevelGeometry(
  x: number,
  y: number,
  entityRadius: number,
  wallMargin: number,
  layout: HandcraftedLevelLayout,
  options?: { forProjectile?: boolean; playerProjectile?: boolean },
): { x: number; y: number; collided: boolean } {
  const northExtra =
    layout.renderMode === 'painted_clifftop'
      ? 0.85
      : layout.renderMode === 'painted_dollhouse' ||
          layout.renderMode === 'painted_steel_and_flesh'
        ? 0.65
        : 0.45;
  let pos = resolvePolygonBoundaryCollision(
    x,
    y,
    wallMargin,
    layout.boundaryPolygon,
    northExtra,
  );
  let anyCollided = pos.collided;

  // Test all standalone level obstacles directly so chunk-seam boundaries (e.g. y = -24 north wall) never miss a wall
  const candidateObs = layout.obstacles;

  for (let iter = 0; iter < 3; iter += 1) {
    const obRes = resolveObstacleCollision(pos.x, pos.y, entityRadius, candidateObs, {
      riverZones: layout.riverZones,
      bridgeSpans: layout.bridgeSpans,
      forProjectile: options?.forProjectile,
      playerProjectile: options?.playerProjectile,
    });
    if (obRes.collided) {
      anyCollided = true;
      pos = resolvePolygonBoundaryCollision(
        obRes.x,
        obRes.y,
        wallMargin,
        layout.boundaryPolygon,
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
  if (doesSegmentCrossPolygonEdge(ax, ay, bx, by, layout.boundaryPolygon)) {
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
