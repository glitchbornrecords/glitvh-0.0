/**
 * Unified Glitchverse 2.5D Interactive Arena Layouts
 *
 * Every level pairs a bespoke hand-painted dark-comic gothic battleground painting
 * with a 1:1 calibrated collision polygon, Y-sorted painted depth props, and an
 * exact pixel-locked extraction doorway mask:
 *   - Feed King ('painted_clifftop'): Painted-ink gothic clifftop courtyard over a
 *     misty twilight chasm — walk flush up to the stone cliff parapet, kite around
 *     Y-sorted broken mossy stone planters, and extract strictly inside the painted
 *     Northern Ruined Gothic Stone Archway.
 *   - Fateful ('painted_hospital'): Painted-ink gothic-noir stormy midnight Emergency
 *     Room ward framed by dark corridors & lightning-lit storm windows — walk flush
 *     to the tiled baseboards, weave around Y-sorted weathered hospital gurney beds,
 *     and extract strictly inside the painted Northern EXIT double doors.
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
  kind: 'broken_planter' | 'hospital_bed';
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  /** Selects visual variant (0 or 1) from the unified painted-ink depth prop sheet */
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

export const HANDCRAFTED_LEVELS: Record<string, HandcraftedLevelLayout> = {
  // =========================================================================
  // ARCHIVE 01: FEED KING — PAINTED-INK GOTHIC CLIFFTOP COURTYARD
  // 1:1 calibrated to arena_feed_king_clifftop painting:
  //   wx = (u - 0.5) * 112,  wy = (v - 0.5) * 76.8
  // Walk flush up to every stone cliff parapet edge, kite around painted-ink
  // broken stone planters, and extract strictly inside the northern stone arch.
  // =========================================================================
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    arenaName: 'Chasm Clifftop Courtyard',
    renderMode: 'painted_clifftop',
    biomeTheme: 'feed_king',
    maxRadius: 42,
    spawnPoint: { x: 0.0, y: 2.0 },
    landscapeWorldW: 112,
    landscapeWorldH: 76.8,
    // Traced 1:1 along the painted inner stone parapet border & northern archway threshold
    boundaryPolygon: [
      { x: -26.0, y: -15.4 },
      { x: -5.8, y: -15.4 },
      { x: -3.4, y: -16.7 },
      { x: 3.4, y: -16.7 },
      { x: 5.8, y: -15.4 },
      { x: 26.3, y: -15.4 },
      { x: 34.2, y: 20.6 },
      { x: -34.2, y: 20.6 },
    ],
    rooms: [
      {
        id: 'central_plaza',
        name: 'Grand Rune Courtyard',
        cx: 0.0,
        cy: 2.0,
        safeRadius: 10.5,
        neighbors: ['north_archway', 'west_overlook', 'east_overlook', 'south_precipice'],
      },
      {
        id: 'north_archway',
        name: 'Northern Stone Archway',
        cx: 0.0,
        cy: -11.5,
        safeRadius: 7.5,
        neighbors: ['central_plaza', 'west_overlook', 'east_overlook'],
      },
      {
        id: 'west_overlook',
        name: 'West Chasm Parapet',
        cx: -23.5,
        cy: 2.5,
        safeRadius: 7.5,
        neighbors: ['central_plaza', 'north_archway', 'south_precipice'],
      },
      {
        id: 'east_overlook',
        name: 'East Chasm Parapet',
        cx: 23.5,
        cy: 2.5,
        safeRadius: 7.5,
        neighbors: ['central_plaza', 'north_archway', 'south_precipice'],
      },
      {
        id: 'south_precipice',
        name: 'South Cliff Overlook',
        cx: 0.0,
        cy: 15.5,
        safeRadius: 8.5,
        neighbors: ['central_plaza', 'west_overlook', 'east_overlook'],
      },
    ],
    // Four Y-sorted painted-ink broken gothic stone planters leaving generous kiting lanes
    obstacles: [
      {
        id: 'fk_planter_nw',
        kind: 'broken_planter',
        x: -14.2,
        y: -5.4,
        halfW: 3.1,
        halfH: 1.75,
        variant: 0,
      },
      {
        id: 'fk_planter_ne',
        kind: 'broken_planter',
        x: 14.2,
        y: -5.4,
        halfW: 3.1,
        halfH: 1.75,
        variant: 1,
        flipX: true,
      },
      {
        id: 'fk_planter_sw',
        kind: 'broken_planter',
        x: -16.2,
        y: 9.8,
        halfW: 3.1,
        halfH: 1.75,
        variant: 1,
      },
      {
        id: 'fk_planter_se',
        kind: 'broken_planter',
        x: 16.2,
        y: 9.8,
        halfW: 3.1,
        halfH: 1.75,
        variant: 0,
        flipX: true,
      },
    ],
    // Pixel-locked to the painted Northern Ruined Gothic Stone Archway opening
    extractionArch: {
      kind: 'stone_arch',
      anchorX: 0.0,
      anchorY: -15.05,
      apertureW: 6.9,
      apertureH: 16.6,
      uMin: 0.469,
      uMax: 0.531,
      vTop: 0.088,
      vBottom: 0.304,
      triggerX: 0.0,
      triggerY: -12.6,
      label: 'Archway Extraction',
    },
    shrinePads: [
      { x: -24.5, y: 2.5 },
      { x: 24.5, y: 2.5 },
    ],
    chestAlcoves: [
      { x: 0.0, y: 16.4, isBossChest: true },
      { x: -25.8, y: 15.2 },
      { x: -21.8, y: -11.4 },
      { x: 25.8, y: 15.2 },
      { x: 21.8, y: -11.4 },
    ],
    abyssInnerColor: '#160E28',
    abyssOuterColor: '#05040A',
    cliffRimGlow: 'rgba(168, 85, 247, 0.32)',
    runeAccent: '#C084FC',
  },

  // =========================================================================
  // ARCHIVE 02: FATEFUL — PAINTED-INK STORMY NIGHT EMERGENCY ROOM WARD
  // 1:1 calibrated to arena_fateful_hospital painting:
  //   wx = (u - 0.5) * 112,  wy = (v - 0.5) * 76.8
  // Walk flush up to the tiled ward baseboards, weave around painted-ink
  // hospital gurney beds & IV poles, and extract strictly inside the EXIT doors.
  // =========================================================================
  track_02_fateful: {
    trackId: 'track_02_fateful',
    arenaName: 'Stormy Emergency Room Ward',
    renderMode: 'painted_hospital',
    biomeTheme: 'fateful',
    maxRadius: 46,
    spawnPoint: { x: 0.0, y: 6.5 },
    landscapeWorldW: 112,
    landscapeWorldH: 76.8,
    // Traced 1:1 along the painted checkered-tile interior baseboards & south entry alcove
    boundaryPolygon: [
      { x: -26.0, y: -14.4 },
      { x: -9.4, y: -14.4 },
      { x: -5.8, y: -15.0 },
      { x: 5.8, y: -15.0 },
      { x: 9.4, y: -14.4 },
      { x: 26.0, y: -14.4 },
      { x: 37.6, y: 27.5 },
      { x: 8.1, y: 27.5 },
      { x: 7.8, y: 30.1 },
      { x: -7.8, y: 30.1 },
      { x: -8.1, y: 27.5 },
      { x: -37.6, y: 27.5 },
    ],
    rooms: [
      {
        id: 'er_central_aisle',
        name: 'Central Trauma Atrium',
        cx: 0.0,
        cy: 6.5,
        safeRadius: 11.5,
        neighbors: ['emergency_bay', 'west_ward', 'east_ward', 'south_corridor'],
      },
      {
        id: 'emergency_bay',
        name: 'Emergency Exit Threshold',
        cx: 0.0,
        cy: -10.5,
        safeRadius: 7.5,
        neighbors: ['er_central_aisle', 'west_ward', 'east_ward'],
      },
      {
        id: 'west_ward',
        name: 'West Triage Wing',
        cx: -24.5,
        cy: 6.5,
        safeRadius: 8.0,
        neighbors: ['er_central_aisle', 'emergency_bay', 'south_corridor'],
      },
      {
        id: 'east_ward',
        name: 'East Sconce Wing',
        cx: 24.5,
        cy: 6.5,
        safeRadius: 8.0,
        neighbors: ['er_central_aisle', 'emergency_bay', 'south_corridor'],
      },
      {
        id: 'south_corridor',
        name: 'Southern Entry Alcove',
        cx: 0.0,
        cy: 22.5,
        safeRadius: 8.5,
        neighbors: ['er_central_aisle', 'west_ward', 'east_ward'],
      },
    ],
    // Four Y-sorted painted-ink weathered gothic hospital gurney beds & IV stands
    obstacles: [
      {
        id: 'er_bed_nw',
        kind: 'hospital_bed',
        x: -14.2,
        y: -3.2,
        halfW: 3.0,
        halfH: 1.7,
        variant: 1,
      },
      {
        id: 'er_bed_ne',
        kind: 'hospital_bed',
        x: 14.2,
        y: -3.2,
        halfW: 3.0,
        halfH: 1.7,
        variant: 0,
        flipX: true,
      },
      {
        id: 'er_bed_sw',
        kind: 'hospital_bed',
        x: -17.5,
        y: 14.5,
        halfW: 3.0,
        halfH: 1.7,
        variant: 0,
      },
      {
        id: 'er_bed_se',
        kind: 'hospital_bed',
        x: 17.5,
        y: 14.5,
        halfW: 3.0,
        halfH: 1.7,
        variant: 1,
        flipX: true,
      },
    ],
    // Pixel-locked to the painted Northern EXIT steel-and-wired-glass double doors
    extractionArch: {
      kind: 'er_doors',
      anchorX: 0.0,
      anchorY: -14.75,
      apertureW: 10.5,
      apertureH: 12.1,
      uMin: 0.453,
      uMax: 0.547,
      vTop: 0.151,
      vBottom: 0.308,
      triggerX: 0.0,
      triggerY: -11.2,
      label: 'Emergency Exit',
    },
    shrinePads: [
      { x: -24.8, y: 6.5 },
      { x: 24.8, y: 6.5 },
    ],
    chestAlcoves: [
      { x: 0.0, y: 23.2, isBossChest: true },
      { x: -28.5, y: 21.8 },
      { x: 28.5, y: 21.8 },
      { x: -21.2, y: -10.2 },
      { x: 21.2, y: -10.2 },
    ],
    abyssInnerColor: '#0B1620',
    abyssOuterColor: '#04060B',
    cliffRimGlow: 'rgba(74, 222, 128, 0.32)',
    runeAccent: '#4ADE80',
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
 * so Edge Incursion packs visibly erupt from the cliff rim or ward walls!
 */
export function pickJaggedEdgeIncursionPoint(
  poly: LevelPoint[],
  heroX: number,
  heroY: number,
): { edgeX: number; edgeY: number; spawnX: number; spawnY: number; inwardAngle: number } {
  if (poly.length < 3) {
    const a = Math.random() * Math.PI * 2;
    return {
      edgeX: heroX + Math.cos(a) * 14,
      edgeY: heroY + Math.sin(a) * 14,
      spawnX: heroX + Math.cos(a) * 12,
      spawnY: heroY + Math.sin(a) * 12,
      inwardAngle: a + Math.PI,
    };
  }

  const candidates: Array<{ pt: LevelPoint; d: number }> = [];
  for (const pt of poly) {
    const d = Math.hypot(pt.x - heroX, pt.y - heroY);
    if (d >= 8.5 && d <= 20.5) {
      candidates.push({ pt, d });
    }
  }

  const chosen =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)].pt
      : poly.reduce((best, pt) => {
          const dBest = Math.abs(Math.hypot(best.x - heroX, best.y - heroY) - 13);
          const dCur = Math.abs(Math.hypot(pt.x - heroX, pt.y - heroY) - 13);
          return dCur < dBest ? pt : best;
        }, poly[0]);

  const inwardAngle = Math.atan2(heroY - chosen.y, heroX - chosen.x);
  const pulled = resolvePolygonBoundaryCollision(
    chosen.x + Math.cos(inwardAngle) * 1.4,
    chosen.y + Math.sin(inwardAngle) * 1.4,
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
