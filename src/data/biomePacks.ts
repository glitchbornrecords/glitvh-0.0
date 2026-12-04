/**
 * ============================================================================
 * GLITCHBORN — DATA-DRIVEN BIOME VISUAL ENGINE (`BiomeRenderPack`)
 * ============================================================================
 * Master Visual Formula:
 *   Hades (clean readable silhouettes, calm floors, punchy focal accents)
 *   x Darkest Dungeon (heavy #09090D ink shadows, moody corner vignette, warm/cold light pools)
 *   x GlitchBorn (R-rated dark humour + cursed VHS scanline/chromatic glitch hits)
 *
 * Adding any new unique world/tape across Acts I-III or the Open Season World
 * requires only registering a BiomeRenderPack entry here + its 5-plate art kit.
 * ============================================================================
 */

export type BiomeWeatherKind =
  | 'ash_embers'
  | 'storm_rain'
  | 'nursery_mist'
  | 'emerald_lightning';

export interface BiomeRenderPack {
  trackId: string;
  biomeName: string;
  /** Hades-style calm floor readability wash so ink silhouettes & neon attacks pop */
  floorReadabilityWash: string;
  /** Darkest Dungeon heavy-ink corner shadow vignette strength (0..0.65) */
  inkVignetteStrength: number;
  /** Deep shadow tint for the outer ink vignette */
  inkVignetteColor: string;
  /** Atmospheric warm or eerie focal rim glow color */
  accentGlowColor: string;
  /** Secondary GlitchBorn chromatic glitch accent */
  glitchAccentColor: string;
  /** Animated weather / atmospheric particle preset */
  weatherKind: BiomeWeatherKind;
  /** Primary & secondary weather particle colors */
  weatherPrimary: string;
  weatherSecondary: string;
  /** Particle count (kept light for 60 FPS mobile canvas) */
  weatherCount: number;
  /** Beat-synced ambient floor pulse alpha (0..0.12) */
  beatPulseAlpha: number;
}

export const BIOME_RENDER_PACKS: Record<string, BiomeRenderPack> = {
  track_01_feed_king: {
    trackId: 'track_01_feed_king',
    biomeName: 'Chasm Clifftop Courtyard',
    floorReadabilityWash: 'rgba(10, 8, 22, 0.14)',
    inkVignetteStrength: 0.44,
    inkVignetteColor: 'rgba(5, 4, 12, 0.92)',
    accentGlowColor: '#B347FF',
    glitchAccentColor: '#22E5FF',
    weatherKind: 'ash_embers',
    weatherPrimary: '#F59E0B',
    weatherSecondary: '#C084FC',
    weatherCount: 22,
    beatPulseAlpha: 0.06,
  },
  track_02_fateful: {
    trackId: 'track_02_fateful',
    biomeName: 'Midnight Trauma Ward',
    floorReadabilityWash: 'rgba(7, 16, 26, 0.22)',
    inkVignetteStrength: 0.54,
    inkVignetteColor: 'rgba(4, 9, 16, 0.95)',
    accentGlowColor: '#38BDF8',
    glitchAccentColor: '#FF8A2B',
    weatherKind: 'storm_rain',
    weatherPrimary: 'rgba(186, 230, 253, 0.42)',
    weatherSecondary: 'rgba(56, 189, 248, 0.22)',
    weatherCount: 34,
    beatPulseAlpha: 0.05,
  },
  track_03_cursery_rhymez: {
    trackId: 'track_03_cursery_rhymez',
    biomeName: 'Possessed Dollhouse & Nursery',
    floorReadabilityWash: 'rgba(22, 10, 32, 0.24)',
    inkVignetteStrength: 0.52,
    inkVignetteColor: 'rgba(10, 5, 16, 0.94)',
    accentGlowColor: '#A855F7',
    glitchAccentColor: '#84CC16',
    weatherKind: 'nursery_mist',
    weatherPrimary: 'rgba(132, 204, 22, 0.16)',
    weatherSecondary: 'rgba(168, 85, 247, 0.18)',
    weatherCount: 16,
    beatPulseAlpha: 0.07,
  },
  track_04_steel_and_flesh: {
    trackId: 'track_04_steel_and_flesh',
    biomeName: 'Cyber-Forge & Broadcast Spire',
    floorReadabilityWash: 'rgba(6, 20, 12, 0.24)',
    inkVignetteStrength: 0.50,
    inkVignetteColor: 'rgba(3, 10, 6, 0.94)',
    accentGlowColor: '#22C55E',
    glitchAccentColor: '#EF4444',
    weatherKind: 'emerald_lightning',
    weatherPrimary: '#4ADE80',
    weatherSecondary: '#EF4444',
    weatherCount: 20,
    beatPulseAlpha: 0.08,
  },
};

export function getBiomeRenderPack(trackId: string): BiomeRenderPack {
  return BIOME_RENDER_PACKS[trackId] ?? BIOME_RENDER_PACKS.track_01_feed_king;
}
