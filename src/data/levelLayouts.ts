import { SpriteKey } from '../core/SpriteAtlas';

export interface RiskShrineSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  interactRadius: number;
}

export interface SolidCircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface SolidRectCollider {
  id: string;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

export interface BiomeLayoutSpec {
  trackId: string;
  spawnPos: { x: number; z: number };
  shrine: RiskShrineSpec;
  circleColliders: SolidCircleCollider[];
  rectColliders: SolidRectCollider[];
  walkableCheck: (x: number, z: number) => boolean;
  spawnPool: Array<{ x: number; z: number }>;
  bridgeWaypoints?: { northZ: number; southZ: number; riverThreshold: number };
  miniBossSpawn: { x: number; z: number };
  mainBossSpawn: { x: number; z: number };
  foeSprites: [SpriteKey, SpriteKey, SpriteKey, SpriteKey];
}

export const FEED_KING_SHRINE: RiskShrineSpec = {
  id: 'fk_blood_obsidian_shrine',
  name: 'Blood-Obsidian Risk Shrine',
  x: 24.5,
  z: -1.0,
  interactRadius: 4.8,
};

const BIOME_LAYOUTS: Record<string, BiomeLayoutSpec> = {
  /**
   * 1. FEED KING — Expanded Sunken Ossuary & Black-Water Causeway (~82 x 48)
   * West Wing x [-37, -5.5] | East Wing x [5.5, 36.5] | Bridges z [-13.2,-7.8] & [7.8,13.2]
   */
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    spawnPos: { x: -16.5, z: 10.5 },
    shrine: FEED_KING_SHRINE,
    circleColliders: [
      { id: 'fk_well', x: -21.5, z: 0.5, radius: 2.5 },
      { id: 'fk_shrine', x: FEED_KING_SHRINE.x, z: FEED_KING_SHRINE.z, radius: 1.9 },
      { id: 'fk_forge', x: -31.0, z: 12.5, radius: 1.7 },
      { id: 'fk_belfry_north', x: 30.5, z: -5.5, radius: 1.35 },
      { id: 'fk_belfry_south', x: 31.0, z: 10.5, radius: 1.35 },
    ],
    rectColliders: [],
    walkableCheck: (x, z) => {
      const curve = Math.sin(z * 0.18) * 1.1;
      // Asymmetric 18-vertex clifftop envelope (tapers cleanly at corners)
      const zLimitWest = Math.abs(x) > 35.0 ? 13.5 : 18.5;
      const zLimitEast = Math.abs(x) > 33.5 ? 14.0 : 19.5;
      const inWest = x >= -38.5 && x <= -5.4 + curve && z >= -zLimitWest && z <= zLimitWest;
      const inEast = x >= 5.4 + curve && x <= 37.5 && z >= -zLimitEast && z <= 17.5;
      const onNorthBridge = x >= -7.8 && x <= 7.8 && z >= -13.4 && z <= -7.6;
      const onSouthBridge = x >= -7.8 && x <= 7.8 && z >= 7.6 && z <= 13.4;
      return inWest || inEast || onNorthBridge || onSouthBridge;
    },
    bridgeWaypoints: { northZ: -10.5, southZ: 10.5, riverThreshold: 4.5 },
    spawnPool: [
      { x: -32, z: -14 },
      { x: -33, z: 2 },
      { x: -12, z: -15 },
      { x: 14, z: -15 },
      { x: 28, z: -12 },
      { x: 30, z: 11 },
      { x: 14, z: 13 },
    ],
    miniBossSpawn: { x: 15.0, z: -10.5 },
    mainBossSpawn: { x: 22.0, z: -15.5 },
    foeSprites: ['doomscroll_drone', 'botfarm_caster', 'moderation_brute', 'glitch_imp'],
  },

  /**
   * 2. FATEFUL — Fractured Midnight Trauma Ward (~78 x 48)
   * Hospital floorplan with octagonal Nurses' Station, collapsed MRI Pit, interior partition walls & wide doorways
   */
  track_02_fateful: {
    trackId: 'track_02_fateful',
    spawnPos: { x: -22.0, z: 10.0 },
    shrine: {
      id: 'fa_blood_obsidian_shrine',
      name: 'Trauma Ward Risk Shrine',
      x: 24.0,
      z: -11.0,
      interactRadius: 4.8,
    },
    circleColliders: [
      { id: 'fa_nurses_desk', x: 0, z: 0, radius: 4.2 },
      { id: 'fa_mri_pit', x: -18.5, z: -9.5, radius: 3.6 },
      { id: 'fa_shrine', x: 24.0, z: -11.0, radius: 1.9 },
    ],
    // Interior triage partition walls with generous North & South doorways
    rectColliders: [
      { id: 'fa_wall_w_top', xMin: -11.5, xMax: -9.5, zMin: -20.5, zMax: -7.2 },
      { id: 'fa_wall_w_bot', xMin: -11.5, xMax: -9.5, zMin: 7.2, zMax: 20.5 },
      { id: 'fa_wall_e_top', xMin: 9.5, xMax: 11.5, zMin: -20.5, zMax: -7.2 },
      { id: 'fa_wall_e_bot', xMin: 9.5, xMax: 11.5, zMin: 7.2, zMax: 20.5 },
    ],
    walkableCheck: (x, z) => x >= -34.5 && x <= 34.5 && z >= -19.5 && z <= 19.5,
    spawnPool: [
      { x: -30, z: 14 },
      { x: -28, z: -16 },
      { x: 0, z: -16 },
      { x: 0, z: 16 },
      { x: 26, z: 14 },
      { x: 28, z: -2 },
    ],
    miniBossSpawn: { x: 18.0, z: 10.0 },
    mainBossSpawn: { x: 0, z: -15.5 },
    foeSprites: ['botfarm_caster', 'doomscroll_drone', 'moderation_brute', 'botfarm_caster'],
  },

  /**
   * 3. CURSERY RHYMEZ — Possessed Dollhouse & Nursery (~80 x 48)
   * Asymmetric Nursery wings with central Music-Box Crib Dais + Clockwork Gear Crater + Toy Blocks
   */
  track_03_cursery_rhymez: {
    trackId: 'track_03_cursery_rhymez',
    spawnPos: { x: -20.0, z: 11.0 },
    shrine: {
      id: 'cr_blood_obsidian_shrine',
      name: 'Dollhouse Risk Shrine',
      x: 23.0,
      z: 9.5,
      interactRadius: 4.8,
    },
    circleColliders: [
      { id: 'cr_music_crib', x: -16.0, z: -6.0, radius: 3.4 },
      { id: 'cr_gear_crater', x: 16.0, z: -4.0, radius: 4.0 },
      { id: 'cr_shrine', x: 23.0, z: 9.5, radius: 1.9 },
    ],
    rectColliders: [
      { id: 'cr_toy_blocks_1', xMin: -3.5, xMax: 3.5, zMin: -17.5, zMax: -12.0 },
      { id: 'cr_toy_blocks_2', xMin: -3.5, xMax: 3.5, zMin: 12.0, zMax: 17.5 },
    ],
    walkableCheck: (x, z) => {
      const inWest = x >= -35.5 && x <= -4.5 && z >= -18.5 && z <= 18.5;
      const inEast = x >= 4.5 && x <= 35.5 && z >= -18.5 && z <= 18.5;
      const inHall = x >= -7.0 && x <= 7.0 && z >= -10.5 && z <= 10.5;
      return inWest || inEast || inHall;
    },
    spawnPool: [
      { x: -30, z: -14 },
      { x: -30, z: 14 },
      { x: 0, z: 0 },
      { x: 28, z: -14 },
      { x: 30, z: 2 },
    ],
    miniBossSpawn: { x: 12.0, z: 8.0 },
    mainBossSpawn: { x: 24.0, z: -13.0 },
    foeSprites: ['glitch_imp', 'doomscroll_drone', 'botfarm_caster', 'moderation_brute'],
  },

  /**
   * 4. STEEL AND FLESH — Cyber-Forge & Broadcast Voice Spire (~84 x 50)
   * Dual Foundry Wings separated by sunken molten Dragon-Core Chasm + Twin Steel Catwalks
   */
  track_04_steel_and_flesh: {
    trackId: 'track_04_steel_and_flesh',
    spawnPos: { x: -24.0, z: 0 },
    shrine: {
      id: 'sf_blood_obsidian_shrine',
      name: 'Cyber-Core Risk Shrine',
      x: -24.0,
      z: -13.0,
      interactRadius: 4.8,
    },
    circleColliders: [
      { id: 'sf_reactor_pit', x: 0, z: 0, radius: 5.5 },
      { id: 'sf_shrine', x: -24.0, z: -13.0, radius: 1.9 },
    ],
    rectColliders: [
      { id: 'sf_server_nw', xMin: -18.5, xMax: -14.5, zMin: -16.5, zMax: -12.0 },
      { id: 'sf_server_se', xMin: 14.5, xMax: 18.5, zMin: 12.0, zMax: 16.5 },
    ],
    walkableCheck: (x, z) => {
      const inWest = x >= -37.5 && x <= -7.2 && z >= -19.5 && z <= 19.5;
      const inEast = x >= 7.2 && x <= 37.5 && z >= -19.5 && z <= 19.5;
      const catwalkN = x >= -9.0 && x <= 9.0 && z >= -14.5 && z <= -8.5;
      const catwalkS = x >= -9.0 && x <= 9.0 && z >= 8.5 && z <= 14.5;
      return inWest || inEast || catwalkN || catwalkS;
    },
    bridgeWaypoints: { northZ: -11.5, southZ: 11.5, riverThreshold: 6.8 },
    spawnPool: [
      { x: -32, z: -15 },
      { x: -32, z: 15 },
      { x: 18, z: -14 },
      { x: 30, z: 0 },
      { x: 22, z: 15 },
    ],
    miniBossSpawn: { x: 20.0, z: 0 },
    mainBossSpawn: { x: 28.0, z: -12.0 },
    foeSprites: ['moderation_brute', 'glitch_imp', 'doomscroll_drone', 'botfarm_caster'],
  },
};

export function getBiomeLayout(trackId: string): BiomeLayoutSpec {
  return BIOME_LAYOUTS[trackId] ?? BIOME_LAYOUTS.track_01_feed_king;
}

export function isWalkableForTrack(trackId: string, x: number, z: number): boolean {
  const layout = getBiomeLayout(trackId);
  if (!layout.walkableCheck(x, z)) return false;

  for (const c of layout.circleColliders) {
    if (Math.hypot(x - c.x, z - c.z) < c.radius) return false;
  }
  for (const r of layout.rectColliders) {
    if (x >= r.xMin && x <= r.xMax && z >= r.zMin && z <= r.zMax) return false;
  }
  return true;
}

export function resolveWorldPositionForTrack(
  trackId: string,
  targetX: number,
  targetZ: number,
  prevX: number,
  prevZ: number,
): { x: number; z: number } {
  if (isWalkableForTrack(trackId, targetX, targetZ)) {
    return { x: targetX, z: targetZ };
  }
  if (isWalkableForTrack(trackId, targetX, prevZ)) {
    return { x: targetX, z: prevZ };
  }
  if (isWalkableForTrack(trackId, prevX, targetZ)) {
    return { x: prevX, z: targetZ };
  }
  return { x: prevX, z: prevZ };
}

export function pickSafeEnemySpawnForTrack(
  trackId: string,
  heroX: number,
  heroZ: number,
): { x: number; z: number } {
  const layout = getBiomeLayout(trackId);
  const candidates = layout.spawnPool.filter((pt) => Math.hypot(pt.x - heroX, pt.z - heroZ) >= 9.0);
  if (candidates.length > 0) {
    const base = candidates[Math.floor(Math.random() * candidates.length)];
    const jitterX = base.x + (Math.random() - 0.5) * 4.5;
    const jitterZ = base.z + (Math.random() - 0.5) * 4.5;
    if (isWalkableForTrack(trackId, jitterX, jitterZ)) {
      return { x: jitterX, z: jitterZ };
    }
    return base;
  }
  return layout.spawnPool[0];
}
