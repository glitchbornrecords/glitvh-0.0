import { useEffect, useState } from 'react';
import { EnemyArchetype } from '../data/types';
import {
  extractKeyedSpriteCell,
  floodFillKeyBlackBackground,
  SpriteKeyMode,
  WhiteHoleMode,
} from './SpriteKeyer';

import heroObsidianBaseUrl from '../assets/images/cg_hero_obsidian_base_1796230588163.jpg';
import heroesPlateUrl from '../assets/images/cartoon_gothic_cast_plate_1796229124271.jpg';
import castComedyPlateUrl from '../assets/images/gl_cast_comedy_plate_1796234367138.jpg';
import enemiesTrack1PlateUrl from '../assets/images/cartoon_gothic_enemies_t1_plate_1796229124440.jpg';
import hospitalEnemiesPlateUrl from '../assets/images/gl_hospital_enemies_plate_1796234368452.jpg';
import bossesTrack1PlateUrl from '../assets/images/cartoon_gothic_bosses_t1_plate_1796229131079.jpg';
import hospitalBossesPlateUrl from '../assets/images/gl_hospital_bosses_plate_1796234371808.jpg';
import worldPropsPlateUrl from '../assets/images/cg_world_props_plate_1796230588546.jpg';
import emblemsPlateUrl from '../assets/images/cg_emblems_plate_1796230590682.jpg';
import littleBotCanonUrl from '../assets/images/gl_little_bot_canon_1796237940373.jpg';
import arenaPropsSheetUrl from '../assets/images/gl_arena_props_sheet_1796237945351.jpg';

export type BiomeVisualTheme = 'raw' | 'sanctuary' | 'feed_king' | 'fateful';

export type GothicUnitKey =
  | 'hero_hooded'
  | 'skin_reaper_hood'
  | 'skin_horned_lager'
  | 'lilbot'
  | 'lager_bot'
  | 'lexicon_keeper'
  | 'vault_chest'
  | 'shrine_blood_altar'
  | 'camp_constellation'
  | 'camp_satchel'
  | 'camp_bestiary'
  | 'emblem_satchel'
  | 'emblem_astrolabe'
  | 'emblem_forge'
  | 'emblem_grimoire'
  | 'emblem_portal'
  | 'emblem_crest'
  | 'prop_forge_hearth'
  | 'prop_runic_plinth'
  | EnemyArchetype;

interface PlateCellSpec {
  plateUrl: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
  threshold?: number;
  adaptiveNeutralBg?: boolean;
  keyMode?: SpriteKeyMode;
  whiteHoles?: WhiteHoleMode;
  isSingle?: boolean;
  maxCellDim?: number;
}

export const SANCTUARY_PLATE_URLS: string[] = [
  heroObsidianBaseUrl,
  littleBotCanonUrl,
  castComedyPlateUrl,
  worldPropsPlateUrl,
  emblemsPlateUrl,
  arenaPropsSheetUrl,
];

const UNIT_ATLAS: Record<GothicUnitKey, PlateCellSpec> = {
  // Base Obsidian-Armored Backwards-Hat Cartoon-Gothic Hero (1x1 on pure #FFFFFF — 100% color fidelity!)
  hero_hooded: {
    plateUrl: heroObsidianBaseUrl,
    cols: 1,
    rows: 1,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    isSingle: true,
  },

  // Alternate Skins (3x2 on dark bg — strict threshold, adaptiveNeutralBg OFF so dark colors never drop out!)
  skin_reaper_hood: {
    plateUrl: heroesPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 22,
    adaptiveNeutralBg: false,
  },
  skin_horned_lager: {
    plateUrl: heroesPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 0,
    threshold: 22,
    adaptiveNeutralBg: false,
  },

  // Clean Dark-Inked Comedy Cast (2x2 on pure #FFFFFF — ZERO flashy rim glow!)
  lager_bot: {
    plateUrl: castComedyPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
  },
  // Canon Stylized Little Bot (weathered teal-patina, copper chestplate + triangle, amber eye + silver X eye)
  lilbot: {
    plateUrl: littleBotCanonUrl,
    cols: 1,
    rows: 1,
    col: 0,
    row: 0,
    threshold: 228,
    keyMode: 'white',
    whiteHoles: 'all',
    isSingle: true,
    maxCellDim: 260,
  },
  lexicon_keeper: {
    plateUrl: castComedyPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
  },

  // Unified Cartoon-Gothic World Props & Sanctuary Landmarks (3x2 on pure #FFFFFF)
  vault_chest: {
    plateUrl: worldPropsPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 240,
  },
  shrine_blood_altar: {
    plateUrl: worldPropsPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 280,
  },
  camp_constellation: {
    plateUrl: worldPropsPlateUrl,
    cols: 3,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 280,
  },
  camp_satchel: {
    plateUrl: worldPropsPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 240,
  },
  camp_bestiary: {
    plateUrl: worldPropsPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 260,
  },

  // Unified Cartoon-Gothic Sanctuary Dock & HUD Emblems (3x2 on pure #FFFFFF)
  emblem_satchel: {
    plateUrl: emblemsPlateUrl,
    cols: 3,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 140,
  },
  emblem_astrolabe: {
    plateUrl: emblemsPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 140,
  },
  emblem_forge: {
    plateUrl: emblemsPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 140,
  },
  emblem_grimoire: {
    plateUrl: emblemsPlateUrl,
    cols: 3,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 140,
  },
  emblem_portal: {
    plateUrl: emblemsPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 140,
  },
  emblem_crest: {
    plateUrl: emblemsPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 140,
  },

  // Grounded 2.5D Sanctuary Props (2x2 on pure #FFFFFF)
  prop_forge_hearth: {
    plateUrl: arenaPropsSheetUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 290,
  },
  prop_runic_plinth: {
    plateUrl: arenaPropsSheetUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 270,
  },

  // Track 1 Cartoon-Gothic Standard Enemies (Doomscroll Drone & Bot-Farm Caster kept; goofy Moderation Brute from comedy plate)
  DoomscrollDrone: { plateUrl: enemiesTrack1PlateUrl, cols: 2, rows: 2, col: 0, row: 0, threshold: 24 },
  BotFarmCaster: { plateUrl: enemiesTrack1PlateUrl, cols: 2, rows: 2, col: 1, row: 0, threshold: 24 },
  ModerationBrute: {
    plateUrl: castComedyPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
  },

  // Track 2 Glitched Midnight Hospital Standard Enemies (2x2 on pure #FFFFFF — whiteHoles OFF so white coats stay solid!)
  FlatlineWisp: {
    plateUrl: hospitalEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
  },
  FluorescentShade: {
    plateUrl: hospitalEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
  },
  IvDripPhantom: {
    plateUrl: hospitalEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
  },
  CodeBlueWarden: {
    plateUrl: hospitalEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
  },

  // Track 1 Cartoon-Gothic Bosses (3x1 — Proxy Hound & Feed King kept!)
  ProxyHoundMiniBoss: { plateUrl: bossesTrack1PlateUrl, cols: 3, rows: 1, col: 0, row: 0, threshold: 24 },
  FeedKingMainBoss: { plateUrl: bossesTrack1PlateUrl, cols: 3, rows: 1, col: 1, row: 0, threshold: 24 },
  OverclockedSovereignBoss: { plateUrl: bossesTrack1PlateUrl, cols: 3, rows: 1, col: 2, row: 0, threshold: 24 },

  // Track 2 Glitched Midnight Hospital Bosses (3x1 on pure #FFFFFF — whiteHoles OFF so doctor/nurse garments stay intact!)
  CodeBlackMiniBoss: {
    plateUrl: hospitalBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 300,
  },
  WaitingRoomReaperBoss: {
    plateUrl: hospitalBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 300,
  },
  ShatteredHeartMonsterBoss: {
    plateUrl: hospitalBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 300,
  },
};

// Track which plate URLs have already been sliced into unitCanvasCache so we NEVER retain raw 4MB HTMLImageElements!
const loadedPlateUrls = new Set<string>();
const plateWaiters = new Map<string, Array<() => void>>();
const unitCanvasCache = new Map<GothicUnitKey, HTMLCanvasElement>();
const harmonizedCanvasCache = new Map<string, HTMLCanvasElement>();
const unitDataUrlCache = new Map<GothicUnitKey, string>();

interface BiomeGradeProfile {
  tintR: number;
  tintG: number;
  tintB: number;
  tintStrength: number;
  satScale: number;
  brightScale: number;
  highlightCeil: number;
  inkR: number;
  inkG: number;
  inkB: number;
  maxUnitDim: number;
  maxLargeDim: number;
}

const BIOME_GRADE_PROFILES: Record<Exclude<BiomeVisualTheme, 'raw'>, BiomeGradeProfile> = {
  // Clifftop Sanctuary: midnight lavender-slate moonlight & soft warm-cool balance
  sanctuary: {
    tintR: 138,
    tintG: 130,
    tintB: 186,
    tintStrength: 0.16,
    satScale: 0.88,
    brightScale: 0.9,
    highlightCeil: 218,
    inkR: 14,
    inkG: 12,
    inkB: 24,
    maxUnitDim: 220,
    maxLargeDim: 270,
  },
  // Feed King Procedural Clifftop: weathered gothic charcoal-lavender moonlight matching procedural flagstones
  feed_king: {
    tintR: 132,
    tintG: 124,
    tintB: 176,
    tintStrength: 0.17,
    satScale: 0.89,
    brightScale: 0.91,
    highlightCeil: 220,
    inkR: 13,
    inkG: 11,
    inkB: 21,
    maxUnitDim: 216,
    maxLargeDim: 276,
  },
  // Fateful Midnight ER: cool wet stormy blue-teal fluorescent lighting matching ER floor & walls
  fateful: {
    tintR: 96,
    tintG: 148,
    tintB: 164,
    tintStrength: 0.25,
    satScale: 0.82,
    brightScale: 0.87,
    highlightCeil: 204,
    inkR: 10,
    inkG: 18,
    inkB: 24,
    maxUnitDim: 208,
    maxLargeDim: 268,
  },
};

function isLargeAssetKey(key: GothicUnitKey): boolean {
  return (
    key.includes('Boss') ||
    key === 'prop_forge_hearth' ||
    key === 'prop_runic_plinth' ||
    key === 'shrine_blood_altar' ||
    key === 'camp_constellation'
  );
}

/**
 * Produces a cached, scene-harmonized offscreen sprite whose pixel density, ink tone,
 * highlight ceiling, and ambient color wash match the active environment seamlessly.
 */
function buildHarmonizedCanvas(
  key: GothicUnitKey,
  base: HTMLCanvasElement,
  theme: Exclude<BiomeVisualTheme, 'raw'>,
): HTMLCanvasElement {
  const profile = BIOME_GRADE_PROFILES[theme];
  const targetMax = isLargeAssetKey(key) ? profile.maxLargeDim : profile.maxUnitDim;
  const scale = Math.min(1, targetMax / Math.max(base.width, base.height));
  const w = Math.max(1, Math.round(base.width * scale));
  const h = Math.max(1, Math.round(base.height * scale));

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return base;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(base, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const px = imgData.data;
  const {
    tintR,
    tintG,
    tintB,
    tintStrength,
    satScale,
    brightScale,
    highlightCeil,
    inkR,
    inkG,
    inkB,
  } = profile;

  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a < 8) continue;

    let r = px[i];
    let g = px[i + 1];
    let b = px[i + 2];

    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;

    // 1. Soften pitch-black cartoon outlines into deep biome ink matching background linework
    if (lum < 34 && chroma < 22) {
      const inkMix = 1 - lum / 34;
      r = r * (1 - inkMix * 0.65) + inkR * (inkMix * 0.65);
      g = g * (1 - inkMix * 0.65) + inkG * (inkMix * 0.65);
      b = b * (1 - inkMix * 0.65) + inkB * (inkMix * 0.65);
    } else {
      // 2. Preserve vivid emissive highlights (eyes, neon skull accents) slightly while calming flats
      const emissiveKeep = chroma > 95 && lum > 90 ? 0.45 : 1.0;
      const effSat = 1 - (1 - satScale) * emissiveKeep;
      r = lum + (r - lum) * effSat;
      g = lum + (g - lum) * effSat;
      b = lum + (b - lum) * effSat;

      // 3. Apply atmospheric biome wash & luminance balance
      const effTint = tintStrength * emissiveKeep;
      r = (r * (1 - effTint) + tintR * effTint) * brightScale;
      g = (g * (1 - effTint) + tintG * effTint) * brightScale;
      b = (b * (1 - effTint) + tintB * effTint) * brightScale;

      // 4. Gently compress blown-out studio white highlights (e.g. bed sheets / lab coats)
      const postLum = r * 0.299 + g * 0.587 + b * 0.114;
      if (postLum > highlightCeil) {
        const excess = (postLum - highlightCeil) * 0.62;
        const compress = Math.max(0.76, (postLum - excess) / Math.max(1, postLum));
        r *= compress;
        g *= compress;
        b *= compress;
      }
    }

    px[i] = Math.max(0, Math.min(255, Math.round(r)));
    px[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    px[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

function buildUnitCanvas(key: GothicUnitKey, img: HTMLImageElement): HTMLCanvasElement | null {
  const cached = unitCanvasCache.get(key);
  if (cached) return cached;
  const spec = UNIT_ATLAS[key];
  if (!spec) return null;
  const keyMode = spec.keyMode ?? 'black';
  const whiteHoles = spec.whiteHoles ?? false;
  const canvas = spec.isSingle
    ? floodFillKeyBlackBackground(
        img,
        spec.threshold ?? (keyMode === 'white' ? 226 : 24),
        Boolean(spec.adaptiveNeutralBg),
        keyMode,
        whiteHoles,
        spec.maxCellDim ?? 320,
      )
    : extractKeyedSpriteCell(
        img,
        spec.cols,
        spec.rows,
        spec.col,
        spec.row,
        spec.threshold ?? (keyMode === 'white' ? 226 : 24),
        Boolean(spec.adaptiveNeutralBg),
        spec.maxCellDim ?? (key.includes('Boss') ? 300 : 240),
        keyMode,
        whiteHoles,
      );
  if (canvas) {
    unitCanvasCache.set(key, canvas);
  }
  return canvas;
}

/**
 * Loads a plate image once, immediately slices ALL unit keys belonging to that plate into
 * compact offscreen canvases, and releases the raw decoded HTMLImageElement so multi-MB
 * source bitmaps are never held in GPU/RAM permanently.
 */
function ensurePlateSliced(url: string, onDone: () => void): void {
  if (loadedPlateUrls.has(url)) {
    onDone();
    return;
  }
  const waiters = plateWaiters.get(url);
  if (waiters) {
    waiters.push(onDone);
    return;
  }

  plateWaiters.set(url, [onDone]);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const keys = Object.keys(UNIT_ATLAS) as GothicUnitKey[];
    for (const k of keys) {
      if (UNIT_ATLAS[k].plateUrl === url && !unitCanvasCache.has(k)) {
        buildUnitCanvas(k, img);
      }
    }
    loadedPlateUrls.add(url);
    // Explicitly release the full decoded source bitmap from memory
    img.onload = null;
    img.onerror = null;
    img.src = '';

    const list = plateWaiters.get(url) ?? [];
    plateWaiters.delete(url);
    for (const cb of list) cb();
  };
  img.onerror = () => {
    img.onload = null;
    img.onerror = null;
    plateWaiters.delete(url);
  };
  img.src = url;
}

export function getGothicUnitSprite(
  key: GothicUnitKey,
  theme: BiomeVisualTheme = 'raw',
): HTMLCanvasElement | null {
  const base = unitCanvasCache.get(key);
  if (!base) return null;
  if (theme === 'raw') return base;
  const cacheKey = `${key}::${theme}`;
  const existing = harmonizedCanvasCache.get(cacheKey);
  if (existing) return existing;
  const graded = buildHarmonizedCanvas(key, base, theme);
  harmonizedCanvasCache.set(cacheKey, graded);
  return graded;
}

export function loadGothicUnitSprite(
  key: GothicUnitKey,
  onReady?: (canvas: HTMLCanvasElement) => void,
): HTMLCanvasElement | null {
  const cached = unitCanvasCache.get(key);
  if (cached) {
    if (onReady) onReady(cached);
    return cached;
  }
  const spec = UNIT_ATLAS[key];
  if (!spec) return null;
  ensurePlateSliced(spec.plateUrl, () => {
    const canvas = unitCanvasCache.get(key);
    if (canvas && onReady) onReady(canvas);
  });
  return null;
}

const SANCTUARY_UNIT_KEYS: GothicUnitKey[] = [
  'hero_hooded',
  'lilbot',
  'lager_bot',
  'lexicon_keeper',
  'camp_constellation',
  'camp_satchel',
  'camp_bestiary',
  'prop_forge_hearth',
  'prop_runic_plinth',
  'emblem_satchel',
  'emblem_astrolabe',
  'emblem_forge',
  'emblem_grimoire',
  'emblem_portal',
  'emblem_crest',
];

const TRACK_1_UNIT_KEYS: GothicUnitKey[] = [
  'hero_hooded',
  'lilbot',
  'vault_chest',
  'shrine_blood_altar',
  'DoomscrollDrone',
  'BotFarmCaster',
  'ModerationBrute',
  'ProxyHoundMiniBoss',
  'FeedKingMainBoss',
  'OverclockedSovereignBoss',
];

const TRACK_2_UNIT_KEYS: GothicUnitKey[] = [
  'hero_hooded',
  'lilbot',
  'vault_chest',
  'shrine_blood_altar',
  'FlatlineWisp',
  'FluorescentShade',
  'IvDripPhantom',
  'CodeBlueWarden',
  'CodeBlackMiniBoss',
  'WaitingRoomReaperBoss',
  'ShatteredHeartMonsterBoss',
];

const TRACK_1_EXCLUSIVE_KEYS: GothicUnitKey[] = [
  'DoomscrollDrone',
  'BotFarmCaster',
  'ModerationBrute',
  'ProxyHoundMiniBoss',
  'FeedKingMainBoss',
  'OverclockedSovereignBoss',
];

const TRACK_2_EXCLUSIVE_KEYS: GothicUnitKey[] = [
  'FlatlineWisp',
  'FluorescentShade',
  'IvDripPhantom',
  'CodeBlueWarden',
  'CodeBlackMiniBoss',
  'WaitingRoomReaperBoss',
  'ShatteredHeartMonsterBoss',
];

export function evictInactiveBiomeSprites(activeTheme: Exclude<BiomeVisualTheme, 'raw'>): void {
  const dropSuffix =
    activeTheme === 'fateful'
      ? '::feed_king'
      : activeTheme === 'feed_king'
        ? '::fateful'
        : null;
  if (!dropSuffix) return;

  for (const [k, canvas] of harmonizedCanvasCache.entries()) {
    if (k.endsWith(dropSuffix)) {
      canvas.width = 0;
      canvas.height = 0;
      harmonizedCanvasCache.delete(k);
    }
  }

  // Also evict inactive track's raw unit canvases & cached thumbnail data URLs so GPU/RAM don't accumulate across track switches
  const inactiveKeys =
    activeTheme === 'fateful' ? TRACK_1_EXCLUSIVE_KEYS : TRACK_2_EXCLUSIVE_KEYS;
  const affectedPlates = new Set<string>();

  for (const key of inactiveKeys) {
    const rawCanvas = unitCanvasCache.get(key);
    if (rawCanvas) {
      rawCanvas.width = 0;
      rawCanvas.height = 0;
      unitCanvasCache.delete(key);
    }
    unitDataUrlCache.delete(key);

    const spec = UNIT_ATLAS[key];
    if (spec) {
      affectedPlates.add(spec.plateUrl);
    }

    // Clear any remaining harmonized variants for this evicted unit key
    const prefix = `${key}::`;
    for (const [hk, hCanvas] of harmonizedCanvasCache.entries()) {
      if (hk.startsWith(prefix)) {
        hCanvas.width = 0;
        hCanvas.height = 0;
        harmonizedCanvasCache.delete(hk);
      }
    }
  }

  // Mark affected plates as needing re-slice if the player switches back to the evicted track later
  for (const url of affectedPlates) {
    loadedPlateUrls.delete(url);
  }
}

export function preloadSanctuaryUnitSprites(): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(SANCTUARY_UNIT_KEYS.map((k) => UNIT_ATLAS[k].plateUrl)),
  );
  return Promise.all(
    uniqueUrls.map(
      (url) =>
        new Promise<void>((resolve) => {
          ensurePlateSliced(url, resolve);
        }),
    ),
  ).then(() => undefined);
}

export function preloadTrackUnitSprites(trackId: string): void {
  const isFateful = trackId === 'track_02_fateful';
  const theme: Exclude<BiomeVisualTheme, 'raw'> = isFateful ? 'fateful' : 'feed_king';
  evictInactiveBiomeSprites(theme);
  const keys = isFateful ? TRACK_2_UNIT_KEYS : TRACK_1_UNIT_KEYS;

  // Group track keys by plate URL so each plate pre-warms its harmonized canvases immediately upon slicing
  const keysByPlate = new Map<string, GothicUnitKey[]>();
  for (const k of keys) {
    const url = UNIT_ATLAS[k].plateUrl;
    const list = keysByPlate.get(url);
    if (list) {
      list.push(k);
    } else {
      keysByPlate.set(url, [k]);
    }
  }

  keysByPlate.forEach((plateKeys, url) => {
    ensurePlateSliced(url, () => {
      for (const k of plateKeys) {
        getGothicUnitSprite(k, theme);
      }
    });
  });
}

function exportCompactThumbDataUrl(canvas: HTMLCanvasElement, maxDim = 144): string | null {
  try {
    const cw = canvas.width;
    const ch = canvas.height;
    if (cw <= 0 || ch <= 0) return null;
    if (cw <= maxDim && ch <= maxDim) {
      return canvas.toDataURL('image/png');
    }
    const scale = maxDim / Math.max(cw, ch);
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(cw * scale));
    tmp.height = Math.max(1, Math.round(ch * scale));
    const tctx = tmp.getContext('2d');
    if (!tctx) return canvas.toDataURL('image/png');
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
    const dataUrl = tmp.toDataURL('image/png');
    tmp.width = 0;
    tmp.height = 0;
    return dataUrl;
  } catch {
    return null;
  }
}

export function getGothicUnitThumbUrl(key: GothicUnitKey): string | null {
  const existing = unitDataUrlCache.get(key);
  if (existing) return existing;
  const canvas = unitCanvasCache.get(key);
  if (!canvas) return null;
  const dataUrl = exportCompactThumbDataUrl(canvas, 144);
  if (dataUrl) {
    unitDataUrlCache.set(key, dataUrl);
  }
  return dataUrl;
}

export function useGothicUnitThumb(key: GothicUnitKey): string | null {
  const [src, setSrc] = useState<string | null>(() => getGothicUnitThumbUrl(key));
  useEffect(() => {
    const ready = getGothicUnitThumbUrl(key);
    if (ready) {
      setSrc(ready);
      return;
    }
    let alive = true;
    loadGothicUnitSprite(key, (canvas) => {
      if (!alive) return;
      const url = exportCompactThumbDataUrl(canvas, 144);
      if (url) {
        unitDataUrlCache.set(key, url);
        setSrc(url);
      }
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return src;
}
