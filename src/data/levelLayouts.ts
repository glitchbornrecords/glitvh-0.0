/**
 * Unified Glitchverse 2.5D Interactive Arena Layouts
 *
 * Every level pairs a bespoke hand-painted dark-comic gothic battleground painting
 * (with baked-in environmental obstacles) with a 1:1 UV-calibrated collision polygon,
 * baked-in solid environmental boundaries, and a pixel-locked extraction doorway mask:
 *   - Feed King ('painted_clifftop'): "Sunken Ossuary & Black-Water Causeway" —
 *     irregular hourglass bastion + west ossuary lobe + east belfry alcove, bisected
 *     by an uncrossable black-water creek spanned by two walkable stone arch bridges,
 *     baked-in west stone well, and grand northern gothic extraction archway.
 *   - Fateful ('painted_hospital'): "Fractured Midnight Trauma Ward" —
 *     irregular dogleg hospital ward + SW shattered ambulance bay + east triage wing,
 *     baked-in central octagonal nurses' station island, west collapsed cyan/purple MRI
 *     hazard crater, east wrecked stretcher barricade, and rebuilt gothic EXIT double doors.
 */

import { BiomeVisualTheme } from '../engine/GothicUnitSprites';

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

export interface LevelObstacleSpec {
  id: string;
  kind:
    | 'broken_planter'
    | 'hospital_bed'
    | 'baked_creek'
    | 'baked_well'
    | 'baked_desk'
    | 'baked_mri_pit'
    | 'baked_barricade'
    | 'baked_wall';
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  /** Human-readable landmark label for baked environmental obstacles */
  label?: string;
  /** Legacy visual variant selector kept for compatibility */
  variant?: 0 | 1;
  flipX?: boolean;
}

export interface ExtractionArchSpec {
  /** 'stone_arch' clips strictly inside the painted gothic pointed arch; 'er_doors' clips strictly inside the painted EXIT double doors */
  kind: 'stone_arch' | 'er_doors';
  /** Base center of the architectural opening in world units */
  anchorX: number;
  anchorY: number;
  /** Inner opening width in world units */
  apertureW: number;
  /** Inner opening height in world units */
  apertureH: number;
  /** Exact normalized image UV bounds [0..1] of the painted architectural opening for pixel-locked portal clipping */
  uMin: number;
  uMax: number;
  vTop: number;
  vBottom: number;
  /** Walkable floor threshold coordinate directly in front of the doorway where extraction channels */
  triggerX: number;
  triggerY: number;
  label: string;
}

export interface BoundaryBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface HandcraftedLevelLayout {
  trackId: string;
  arenaName: string;
  renderMode: 'painted_clifftop' | 'painted_hospital';
  biomeTheme: Exclude<BiomeVisualTheme, 'raw'>;
  maxRadius: number;
  spawnPoint: LevelPoint;
  /** Total arena world width (paired with 0.82 iso factor for exact 16:9 painting aspect match) */
  landscapeWorldW: number;
  /** Total arena world height */
  landscapeWorldH: number;
  /** Exact walkable floor / cliff perimeter polygon calibrated 1:1 to the painted backdrop */
  boundaryPolygon: LevelPoint[];
  /** Interconnected zone waypoints for smooth room-to-room enemy navigation */
  rooms: LevelRoomNode[];
  /** Y-sorted painted-ink depth props (broken gothic stone planters / weathered hospital gurneys) */
  obstacles: LevelObstacleSpec[];
  /** Real painted architectural doorway housing the 50% extraction portal */
  extractionArch: ExtractionArchSpec;
  /** Permanent Risk Shrine altar coordinates */
  shrinePads: LevelPoint[];
  /** Permanent Vault Chest alcove coordinates */
  chestAlcoves: Array<LevelPoint & { isBossChest?: boolean }>;
  abyssInnerColor: string;
  abyssOuterColor: string;
  cliffRimGlow: string;
  runeAccent: string;
}

const ARENA_WORLD_W = 112;
const ARENA_WORLD_H = 76.8;

function uvToWorld(
  u: number,
  v: number,
  worldW = ARENA_WORLD_W,
  worldH = ARENA_WORLD_H,
): LevelPoint {
  return {
    x: Number(((u - 0.5) * worldW).toFixed(2)),
    y: Number(((v - 0.5) * worldH).toFixed(2)),
  };
}

function uvPolyToWorld(
  uvs: ReadonlyArray<readonly [number, number]>,
  worldW = ARENA_WORLD_W,
  worldH = ARENA_WORLD_H,
): LevelPoint[] {
  return uvs.map(([u, v]) => uvToWorld(u, v, worldW, worldH));
}

function uvBoxToObstacle(
  id: string,
  kind: LevelObstacleSpec['kind'],
  uMin: number,
  uMax: number,
  vMin: number,
  vMax: number,
  label: string,
  worldW = ARENA_WORLD_W,
  worldH = ARENA_WORLD_H,
): LevelObstacleSpec {
  return {
    id,
    kind,
    label,
    x: Number((((uMin + uMax) * 0.5 - 0.5) * worldW).toFixed(2)),
    y: Number((((vMin + vMax) * 0.5 - 0.5) * worldH).toFixed(2)),
    halfW: Number((((uMax - uMin) * 0.5) * worldW).toFixed(2)),
    halfH: Number((((vMax - vMin) * 0.5) * worldH).toFixed(2)),
  };
}

export const HANDCRAFTED_LEVELS: Record<string, HandcraftedLevelLayout> = {
  // =========================================================================
  // ARCHIVE 01: FEED KING — SUNKEN OSSUARY & BLACK-WATER CAUSEWAY (v2)
  // 1:1 UV-calibrated to arena_feed_king_clifftop_v2.jpg:
  //   wx = (u - 0.5) * 112,  wy = (v - 0.5) * 76.8
  // Irregular hourglass bastion + west ossuary lobe + east belfry alcove,
  // bisected by an uncrossable black-water creek spanned by two walkable
  // stone arch bridges (u≈0.30..0.38 & u≈0.63..0.72), baked-in west stone well,
  // and grand northern gothic extraction archway.
  // =========================================================================
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    arenaName: 'Sunken Ossuary & Black-Water Causeway',
    renderMode: 'painted_clifftop',
    biomeTheme: 'feed_king',
    maxRadius: 48,
    spawnPoint: uvToWorld(0.5, 0.76),
    landscapeWorldW: ARENA_WORLD_W,
    landscapeWorldH: ARENA_WORLD_H,
    // Irregular outer floor polygon traced 1:1 to arena_feed_king_clifftop_v2.jpg
    // Dead rubble corners on NW well & NE belfry trimmed cleanly; both alcoves hold Risk Shrines & Reliquary Chests
    boundaryPolygon: uvPolyToWorld([
      [0.4, 0.21],
      [0.6, 0.21],
      [0.68, 0.27],
      [0.74, 0.46],
      [0.86, 0.54],
      [0.9, 0.6],
      [0.86, 0.71],
      [0.79, 0.78],
      [0.65, 0.81],
      [0.6, 0.89],
      [0.4, 0.89],
      [0.35, 0.81],
      [0.17, 0.78],
      [0.1, 0.62],
      [0.09, 0.5],
      [0.12, 0.42],
      [0.21, 0.4],
      [0.28, 0.31],
      [0.35, 0.23],
    ]),
    rooms: [
      {
        id: 'south_courtyard',
        name: 'South Ossuary Courtyard',
        ...(() => {
          const p = uvToWorld(0.5, 0.76);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 9.5,
        neighbors: ['west_bridge', 'east_bridge', 'west_ossuary', 'east_belfry'],
      },
      {
        id: 'north_sanctum',
        name: 'Northern Archway Sanctum',
        ...(() => {
          const p = uvToWorld(0.5, 0.34);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 8.0,
        neighbors: ['west_bridge', 'east_bridge'],
      },
      {
        id: 'west_bridge',
        name: 'West Causeway Bridge',
        ...(() => {
          const p = uvToWorld(0.345, 0.5);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 5.5,
        neighbors: ['south_courtyard', 'north_sanctum', 'west_ossuary'],
      },
      {
        id: 'east_bridge',
        name: 'East Causeway Bridge',
        ...(() => {
          const p = uvToWorld(0.67, 0.5);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 5.5,
        neighbors: ['south_courtyard', 'north_sanctum', 'east_belfry'],
      },
      {
        id: 'west_ossuary',
        name: 'West Ossuary Lobe',
        ...(() => {
          const p = uvToWorld(0.21, 0.64);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 7.0,
        neighbors: ['south_courtyard', 'west_bridge'],
      },
      {
        id: 'east_belfry',
        name: 'East Belfry Alcove',
        ...(() => {
          const p = uvToWorld(0.81, 0.6);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 7.0,
        neighbors: ['south_courtyard', 'east_bridge'],
      },
    ],
    // Baked-in impassable environmental boundaries (both bridges u≈0.30..0.38 & u≈0.63..0.72 cleanly walkable)
    obstacles: [
      uvBoxToObstacle(
        'fk_center_creek',
        'baked_creek',
        0.39,
        0.63,
        0.48,
        0.61,
        'Black-Water Creek',
      ),
      uvBoxToObstacle(
        'fk_west_creek_bend',
        'baked_creek',
        0.23,
        0.3,
        0.33,
        0.46,
        'Creek Chasm',
      ),
      uvBoxToObstacle(
        'fk_east_creek_bend',
        'baked_creek',
        0.71,
        0.78,
        0.33,
        0.46,
        'Creek Chasm',
      ),
      uvBoxToObstacle(
        'fk_ossuary_well',
        'baked_well',
        0.135,
        0.195,
        0.445,
        0.525,
        'Ossuary Well',
      ),
    ],
    // Pixel-locked to the grand northern gothic archway in arena_feed_king_clifftop_v2.jpg
    extractionArch: {
      kind: 'stone_arch',
      anchorX: 0.0,
      anchorY: Number(((0.208 - 0.5) * ARENA_WORLD_H).toFixed(2)),
      apertureW: Number((0.08 * ARENA_WORLD_W).toFixed(2)),
      apertureH: Number((0.145 * ARENA_WORLD_H).toFixed(2)),
      uMin: 0.46,
      uMax: 0.54,
      vTop: 0.063,
      vBottom: 0.208,
      triggerX: 0.0,
      triggerY: Number(((0.255 - 0.5) * ARENA_WORLD_H).toFixed(2)),
      label: 'Archway Extraction',
    },
    shrinePads: [
      uvToWorld(0.19, 0.56),
      uvToWorld(0.82, 0.6),
      uvToWorld(0.5, 0.34),
    ],
    chestAlcoves: [
      { ...uvToWorld(0.5, 0.82), isBossChest: true },
      uvToWorld(0.15, 0.58),
      uvToWorld(0.84, 0.63),
      uvToWorld(0.37, 0.29),
      uvToWorld(0.63, 0.29),
    ],
    abyssInnerColor: '#160E28',
    abyssOuterColor: '#05040A',
    cliffRimGlow: 'rgba(168, 85, 247, 0.32)',
    runeAccent: '#C084FC',
  },

  // =========================================================================
  // ARCHIVE 02: FATEFUL — FRACTURED MIDNIGHT TRAUMA WARD (v2)
  // 1:1 UV-calibrated to arena_fateful_hospital_v2.jpg:
  //   wx = (u - 0.5) * 112,  wy = (v - 0.5) * 76.8
  // Irregular dogleg hospital ward + SW shattered ambulance bay + east triage wing,
  // baked-in central octagonal nurses' station island, west collapsed MRI crater,
  // east wrecked stretcher barricade, and rebuilt gothic steel-and-stone EXIT doors.
  // =========================================================================
  track_02_fateful: {
    trackId: 'track_02_fateful',
    arenaName: 'Fractured Midnight Trauma Ward',
    renderMode: 'painted_hospital',
    biomeTheme: 'fateful',
    maxRadius: 52,
    spawnPoint: uvToWorld(0.5, 0.76),
    landscapeWorldW: ARENA_WORLD_W,
    landscapeWorldH: ARENA_WORLD_H,
    // Irregular dogleg outer floor polygon traced 1:1 to arena_fateful_hospital_v2.jpg
    // SW bay east wall blown open into a wide walkable breach for continuous grand-loop kiting;
    // east triage wing tuned as a playable choke-point loop around the wrecked stretcher
    boundaryPolygon: uvPolyToWorld([
      [0.11, 0.27],
      [0.36, 0.27],
      [0.64, 0.27],
      [0.87, 0.27],
      [0.91, 0.46],
      [0.92, 0.67],
      [0.61, 0.68],
      [0.61, 0.9],
      [0.1, 0.9],
      [0.12, 0.68],
      [0.06, 0.61],
      [0.08, 0.4],
    ]),
    rooms: [
      {
        id: 'south_trauma_hall',
        name: 'South Trauma Hall',
        ...(() => {
          const p = uvToWorld(0.49, 0.78);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 9.5,
        neighbors: ['west_aisle', 'east_aisle', 'sw_ambulance_bay'],
      },
      {
        id: 'north_exit_corridor',
        name: 'Gothic Exit Threshold',
        ...(() => {
          const p = uvToWorld(0.5, 0.325);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 6.5,
        neighbors: ['west_aisle', 'east_aisle'],
      },
      {
        id: 'west_aisle',
        name: 'West MRI Corridor',
        ...(() => {
          const p = uvToWorld(0.355, 0.5);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 6.5,
        neighbors: ['south_trauma_hall', 'north_exit_corridor', 'sw_ambulance_bay'],
      },
      {
        id: 'sw_ambulance_bay',
        name: 'Breached Ambulance Bay',
        ...(() => {
          const p = uvToWorld(0.22, 0.8);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 7.5,
        neighbors: ['west_aisle', 'south_trauma_hall'],
      },
      {
        id: 'east_aisle',
        name: 'East Station Corridor',
        ...(() => {
          const p = uvToWorld(0.64, 0.52);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 6.5,
        neighbors: ['south_trauma_hall', 'north_exit_corridor', 'east_triage_wing'],
      },
      {
        id: 'east_triage_wing',
        name: 'East Triage Choke Wing',
        ...(() => {
          const p = uvToWorld(0.81, 0.58);
          return { cx: p.x, cy: p.y };
        })(),
        safeRadius: 7.5,
        neighbors: ['east_aisle', 'north_exit_corridor'],
      },
    ],
    // Baked-in impassable environmental boundaries leaving wide continuous kiting loops & playable choke points
    obstacles: [
      uvBoxToObstacle(
        'er_nurses_station',
        'baked_desk',
        0.415,
        0.59,
        0.38,
        0.615,
        'Nurses Station',
      ),
      uvBoxToObstacle(
        'er_mri_pit',
        'baked_mri_pit',
        0.135,
        0.295,
        0.35,
        0.54,
        'Collapsed MRI Pit',
      ),
      uvBoxToObstacle(
        'er_triage_barricade',
        'baked_barricade',
        0.72,
        0.825,
        0.4,
        0.485,
        'Triage Barricade',
      ),
      uvBoxToObstacle(
        'er_sw_arch_wall_left',
        'baked_wall',
        0.115,
        0.195,
        0.615,
        0.675,
        'Ward Arch Wall',
      ),
      uvBoxToObstacle(
        'er_sw_arch_wall_right',
        'baked_wall',
        0.275,
        0.325,
        0.615,
        0.675,
        'Breached Arch Pillar',
      ),
    ],
    // Pixel-locked to the rebuilt gothic steel-and-stone EXIT double doors in arena_fateful_hospital_v2.jpg
    extractionArch: {
      kind: 'er_doors',
      anchorX: 0.0,
      anchorY: Number(((0.268 - 0.5) * ARENA_WORLD_H).toFixed(2)),
      apertureW: Number((0.114 * ARENA_WORLD_W).toFixed(2)),
      apertureH: Number((0.14 * ARENA_WORLD_H).toFixed(2)),
      uMin: 0.444,
      uMax: 0.558,
      vTop: 0.128,
      vBottom: 0.268,
      triggerX: 0.0,
      triggerY: Number(((0.325 - 0.5) * ARENA_WORLD_H).toFixed(2)),
      label: 'Gothic Exit Doors',
    },
    shrinePads: [
      uvToWorld(0.355, 0.5),
      uvToWorld(0.81, 0.58),
      uvToWorld(0.49, 0.78),
    ],
    chestAlcoves: [
      { ...uvToWorld(0.48, 0.84), isBossChest: true },
      uvToWorld(0.18, 0.59),
      uvToWorld(0.84, 0.6),
      uvToWorld(0.22, 0.31),
      uvToWorld(0.78, 0.32),
    ],
    abyssInnerColor: '#0B1620',
    abyssOuterColor: '#04060B',
    cliffRimGlow: 'rgba(168, 85, 247, 0.32)',
    runeAccent: '#C084FC',
  },
};

export function getLevelLayout(trackId: string): HandcraftedLevelLayout {
  return HANDCRAFTED_LEVELS[trackId] ?? HANDCRAFTED_LEVELS.track_01_feed_king;
}

export function getBoundaryBounds(poly: LevelPoint[]): BoundaryBounds {
  if (poly.length === 0) {
    return { minX: -36, maxX: 36, minY: -30, maxY: 30, width: 72, height: 60 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of poly) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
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
 * Guarantees smooth wall-sliding and 1:1 edge precision right up to the cliff rim or room wall!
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
    const pull = 0.06;
    cx *= 1 - pull;
    cy *= 1 - pull;
    collided = true;
  }

  return { x: cx, y: cy, collided };
}

/**
 * Smooth AABB-vs-circle solid obstacle resolver for built-in broken planters & ER hospital beds.
 */
export function resolveObstacleCollision(
  x: number,
  y: number,
  entityRadius: number,
  obstacles: LevelObstacleSpec[],
): { x: number; y: number; collided: boolean } {
  if (obstacles.length === 0) return { x, y, collided: false };
  let cx = x;
  let cy = y;
  let collided = false;

  for (const ob of obstacles) {
    const minX = ob.x - ob.halfW;
    const maxX = ob.x + ob.halfW;
    const minY = ob.y - ob.halfH;
    const maxY = ob.y + ob.halfH;

    const closestX = Math.max(minX, Math.min(maxX, cx));
    const closestY = Math.max(minY, Math.min(maxY, cy));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < entityRadius * entityRadius) {
      collided = true;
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
    }
  }

  return { x: cx, y: cy, collided };
}

/**
 * Subtle tangential steering around interior obstacles (ER beds & intact planter wings)
 * so trained enemy hordes flow naturally around beds & through crumbled planter gaps.
 */
export function applyObstacleAvoidance(
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  entityRadius: number,
  obstacles: LevelObstacleSpec[],
): { dirX: number; dirY: number } {
  if (obstacles.length === 0) return { dirX, dirY };
  let sx = dirX;
  let sy = dirY;
  const probeDist = entityRadius + 1.5;
  const probeX = x + dirX * probeDist;
  const probeY = y + dirY * probeDist;

  for (const ob of obstacles) {
    const padX = ob.halfW + entityRadius + 0.55;
    const padY = ob.halfH + entityRadius + 0.55;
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

export function getPolygonRadiusAtAngle(theta: number, poly: LevelPoint[]): number {
  const n = poly.length;
  if (n < 3) return 32;
  const ca = Math.cos(theta);
  const sa = Math.sin(theta);
  let bestR = 100;
  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const denom = ca * dy - sa * dx;
    if (Math.abs(denom) < 1e-6) continue;
    const t = (a.x * dy - a.y * dx) / denom;
    const u = (a.x * sa - a.y * ca) / denom;
    if (t > 0 && u >= -0.001 && u <= 1.001 && t < bestR) {
      bestR = t;
    }
  }
  return bestR < 99 ? bestR : 28;
}

/**
 * Picks a perimeter edge point at an engaging mid-range distance from the hero
 * by sampling along EVERY polygon edge (not just vertices!) so Edge Incursion packs
 * visibly erupt naturally around the full irregular cliff rim or ward perimeter.
 */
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

    // Compute inward-pointing unit normal for this perimeter segment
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
      if (d >= 9.0 && d <= 23.5) {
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

  // Pull spawn point cleanly inside the polygon along the edge's inward normal
  const inwardAngle = Math.atan2(heroY - chosen.y, heroX - chosen.x);
  const pulled = resolvePolygonBoundaryCollision(
    chosen.x + chosen.nx * 1.6,
    chosen.y + chosen.ny * 1.6,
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
