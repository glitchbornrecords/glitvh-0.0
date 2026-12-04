import { useEffect, useState } from 'react';
import { EnemyArchetype } from '../data/types';
import {
  extractKeyedSpriteCell,
  SpriteKeyMode,
  WhiteHoleMode,
} from './SpriteKeyer';
import heroObsidianBaseUrl from '../assets/images/cg_hero_obsidian_base_1796230588163.jpg';
import heroesPlateUrl from '../assets/images/cartoon_gothic_cast_plate_1796229124271.jpg';
import castComedyPlateUrl from '../assets/images/gl_cast_comedy_plate_1796234367138.jpg';
import skinsPlateUrl from '../assets/images/gl_skins_plate_v1.jpg';
import enemiesTrack1PlateUrl from '../assets/images/t1_feed_king_enemies_clean_1796343496872.jpg';
import hospitalEnemiesPlateUrl from '../assets/images/gl_hospital_enemies_plate_1796234368452.jpg';
import bossesTrack1PlateUrl from '../assets/images/t1_feed_king_bosses_clean_1796343497898.jpg';
import hospitalBossesPlateUrl from '../assets/images/gl_hospital_bosses_plate_1796234371808.jpg';
import dollhouseEnemiesPlateUrl from '../assets/images/dollhouse_enemies_t3_plate.jpg';
import dollhouseBossesPlateUrl from '../assets/images/dollhouse_bosses_t3_plate.jpg';
import steelfleshEnemiesPlateUrl from '../assets/images/steelflesh_enemies_t4_plate.jpg';
import steelfleshBossesPlateUrl from '../assets/images/steelflesh_bosses_t4_plate.jpg';
import worldPropsPlateUrl from '../assets/images/cg_world_props_plate_1796230588546.jpg';
import emblemsPlateUrl from '../assets/images/cg_emblems_plate_1796230590682.jpg';
import littleBotCanonUrl from '../assets/images/gl_little_bot_canon_1796237940373.jpg';
import arenaPropsSheetUrl from '../assets/images/gl_arena_props_sheet_1796237945351.jpg';

export type BiomeVisualTheme =
  | 'raw'
  | 'sanctuary'
  | 'feed_king'
  | 'fateful'
  | 'dollhouse'
  | 'steel_and_flesh';

export type GothicUnitKey =
  | 'hero_hooded'
  | 'skin_reaper_hood'
  | 'skin_horned_lager'
  | 'skin_diaper_menace'
  | 'skin_island_castaway'
  | 'skin_reaper_shroud'
  | 'skin_chaos_experiment'
  | 'skin_mini_lager_horn'
  | 'skin_crt_skull'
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
  variantHueShift?: 'cyan' | 'emerald' | 'crimson' | 'amber' | 'violet' | 'tropical' | 'chaos';
  flipX?: boolean;
}

export const SANCTUARY_PLATE_URLS: string[] = [
  heroObsidianBaseUrl,
  littleBotCanonUrl,
  castComedyPlateUrl,
  skinsPlateUrl,
  worldPropsPlateUrl,
  emblemsPlateUrl,
  arenaPropsSheetUrl,
];

const UNIT_ATLAS: Record<GothicUnitKey, PlateCellSpec> = {
  // Base Obsidian-Armored Backwards-Hat Grim Ink-Comic Hero (1x1 on pure #FFFFFF)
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
    maxCellDim: 300,
  },
  // Alternate Legacy Skins (3x2 on dark bg — explicit keyMode: 'black')
  skin_reaper_hood: {
    plateUrl: heroesPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 22,
    keyMode: 'black',
    adaptiveNeutralBg: false,
  },
  skin_horned_lager: {
    plateUrl: heroesPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 0,
    threshold: 22,
    keyMode: 'black',
    adaptiveNeutralBg: false,
  },
  // Unlockable Hero & Companion Skins Plate (3x2 on pure #FFFFFF)
  skin_diaper_menace: {
    plateUrl: skinsPlateUrl,
    cols: 3,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 300,
  },
  skin_island_castaway: {
    plateUrl: skinsPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 300,
  },
  skin_reaper_shroud: {
    plateUrl: skinsPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 300,
  },
  skin_chaos_experiment: {
    plateUrl: skinsPlateUrl,
    cols: 3,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 260,
  },
  skin_mini_lager_horn: {
    plateUrl: skinsPlateUrl,
    cols: 3,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 260,
  },
  skin_crt_skull: {
    plateUrl: skinsPlateUrl,
    cols: 3,
    rows: 2,
    col: 2,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 260,
  },
  // Grim Ink-Comic Comedy Cast (2x2 on pure #FFFFFF)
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
  // Canon Weathered Teal-Copper Little Bot (1x1 on pure #FFFFFF)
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
  // Unified Grim Ink-Comic World Props & Sanctuary Landmarks (3x2 on pure #FFFFFF)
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
  // Unified Grim Ink-Comic Sanctuary Dock & HUD Emblems (3x2 on pure #FFFFFF)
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

  // === TAPE 01: FEED KING ROSTER (Unified Pure-White Grim Ink-Comic Plates) ===
  DoomscrollDrone: {
    plateUrl: enemiesTrack1PlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 240,
  },
  BotFarmCaster: {
    plateUrl: enemiesTrack1PlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 245,
  },
  ModerationBrute: {
    plateUrl: enemiesTrack1PlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'all',
    maxCellDim: 255,
  },
  ProxyHoundMiniBoss: {
    plateUrl: bossesTrack1PlateUrl,
    cols: 3,
    rows: 1,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 305,
  },
  FeedKingMainBoss: {
    plateUrl: bossesTrack1PlateUrl,
    cols: 3,
    rows: 1,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 325,
  },
  OverclockedSovereignBoss: {
    plateUrl: bossesTrack1PlateUrl,
    cols: 3,
    rows: 1,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 325,
  },

  // === TAPE 02: FATEFUL HAUNTED HOSPITAL ROSTER (pure #FFFFFF — whiteHoles OFF for medical coats) ===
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
    maxCellDim: 315,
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
    maxCellDim: 325,
  },

  // === TAPE 03: CURSERY RHYMEZ POSSESSED DOLLHOUSE ROSTER (Dedicated Grim Ink-Comic Plates) ===
  PorcelainStalker: {
    plateUrl: dollhouseEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 240,
  },
  WindUpSoldier: {
    plateUrl: dollhouseEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 240,
  },
  JackInBoxMimic: {
    plateUrl: dollhouseEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 245,
  },
  StitchedPlushHorror: {
    plateUrl: dollhouseEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 245,
  },
  ClockworkMatronMiniBoss: {
    plateUrl: dollhouseBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 310,
  },
  PorcelainMatriarchBoss: {
    plateUrl: dollhouseBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 320,
  },
  GrandDollhouseMawEncoreBoss: {
    plateUrl: dollhouseBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 330,
  },

  // === TAPE 04: STEEL AND FLESH CYBER-FORGE ROSTER (Dedicated Grim Ink-Comic Plates) ===
  CyberLabMonkey: {
    plateUrl: steelfleshEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 240,
  },
  SuitEnforcerApe: {
    plateUrl: steelfleshEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 250,
  },
  PsychonautScout: {
    plateUrl: steelfleshEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 240,
  },
  EmberCircuitDrake: {
    plateUrl: steelfleshEnemiesPlateUrl,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 245,
  },
  SuitedSilverbackMiniBoss: {
    plateUrl: steelfleshBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 0,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 320,
  },
  DaBrigPsychonautBoss: {
    plateUrl: steelfleshBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 1,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: false,
    maxCellDim: 325,
  },
  DragonDeepWithinEncoreBoss: {
    plateUrl: steelfleshBossesPlateUrl,
    cols: 3,
    rows: 1,
    col: 2,
    row: 0,
    threshold: 226,
    keyMode: 'white',
    whiteHoles: 'lower',
    maxCellDim: 335,
  },
};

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
  sanctuary: {
    tintR: 138,
    tintG: 130,
    tintB: 186,
    tintStrength: 0.14,
    satScale: 0.94,
    brightScale: 0.94,
    highlightCeil: 226,
    inkR: 9,
    inkG: 9,
    inkB: 13,
    maxUnitDim: 228,
    maxLargeDim: 280,
  },
  feed_king: {
    tintR: 126,
    tintG: 122,
    tintB: 174,
    tintStrength: 0.16,
    satScale: 0.94,
    brightScale: 0.94,
    highlightCeil: 224,
    inkR: 9,
    inkG: 9,
    inkB: 13,
    maxUnitDim: 228,
    maxLargeDim: 290,
  },
  fateful: {
    tintR: 88,
    tintG: 132,
    tintB: 172,
    tintStrength: 0.18,
    satScale: 0.9,
    brightScale: 0.92,
    highlightCeil: 218,
    inkR: 9,
    inkG: 9,
    inkB: 13,
    maxUnitDim: 228,
    maxLargeDim: 290,
  },
  dollhouse: {
    tintR: 146,
    tintG: 108,
    tintB: 184,
    tintStrength: 0.17,
    satScale: 0.94,
    brightScale: 0.93,
    highlightCeil: 220,
    inkR: 9,
    inkG: 9,
    inkB: 13,
    maxUnitDim: 228,
    maxLargeDim: 296,
  },
  steel_and_flesh: {
    tintR: 72,
    tintG: 158,
    tintB: 112,
    tintStrength: 0.16,
    satScale: 0.96,
    brightScale: 0.94,
    highlightCeil: 224,
    inkR: 9,
    inkG: 9,
    inkB: 13,
    maxUnitDim: 230,
    maxLargeDim: 300,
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

function applyVariantTreatment(
  src: HTMLCanvasElement,
  spec: PlateCellSpec,
): HTMLCanvasElement {
  if (!spec.flipX && !spec.variantHueShift) return src;
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return src;

  ctx.save();
  if (spec.flipX) {
    ctx.translate(out.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, 0, 0);
  ctx.restore();

  if (spec.variantHueShift) {
    const id = ctx.getImageData(0, 0, out.width, out.height);
    const px = id.data;
    const tintMap: Record<NonNullable<PlateCellSpec['variantHueShift']>, [number, number, number, number]> = {
      cyan: [56, 220, 255, 0.22],
      emerald: [74, 222, 128, 0.24],
      crimson: [244, 63, 94, 0.24],
      amber: [245, 158, 11, 0.22],
      violet: [179, 71, 255, 0.22],
      tropical: [251, 146, 60, 0.26],
      chaos: [232, 121, 249, 0.28],
    };
    const [tr, tg, tb, strength] = tintMap[spec.variantHueShift];
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 12) continue;
      const lum = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      if (lum < 32) continue; // preserve heavy #09090D comic ink contours!
      px[i] = Math.min(255, Math.round(px[i] * (1 - strength) + tr * strength));
      px[i + 1] = Math.min(255, Math.round(px[i + 1] * (1 - strength) + tg * strength));
      px[i + 2] = Math.min(255, Math.round(px[i + 2] * (1 - strength) + tb * strength));
    }
    ctx.putImageData(id, 0, 0);
  }
  return out;
}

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

    if (lum < 34 && chroma < 22) {
      const inkMix = 1 - lum / 34;
      r = r * (1 - inkMix * 0.65) + inkR * (inkMix * 0.65);
      g = g * (1 - inkMix * 0.65) + inkG * (inkMix * 0.65);
      b = b * (1 - inkMix * 0.65) + inkB * (inkMix * 0.65);
    } else {
      const emissiveKeep = chroma > 95 && lum > 90 ? 0.42 : 1.0;
      const effSat = 1 - (1 - satScale) * emissiveKeep;
      r = lum + (r - lum) * effSat;
      g = lum + (g - lum) * effSat;
      b = lum + (b - lum) * effSat;

      const effTint = tintStrength * emissiveKeep;
      r = (r * (1 - effTint) + tintR * effTint) * brightScale;
      g = (g * (1 - effTint) + tintG * effTint) * brightScale;
      b = (b * (1 - effTint) + tintB * effTint) * brightScale;

      const postLum = r * 0.299 + g * 0.587 + b * 0.114;
      if (postLum > highlightCeil) {
        const excess = (postLum - highlightCeil) * 0.58;
        const compress = Math.max(0.78, (postLum - excess) / Math.max(1, postLum));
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
  if (!spec || !spec.plateUrl) return null;
  const keyMode = spec.keyMode ?? 'black';
  const whiteHoles = spec.whiteHoles ?? false;
  const raw = extractKeyedSpriteCell(
    img,
    spec.cols,
    spec.rows,
    spec.col,
    spec.row,
    spec.threshold ?? (keyMode === 'white' ? 226 : 24),
    Boolean(spec.adaptiveNeutralBg),
    spec.maxCellDim ?? (key.includes('Boss') ? 310 : 240),
    keyMode,
    whiteHoles,
  );
  if (!raw) return null;
  const finalCanvas = applyVariantTreatment(raw, spec);
  unitCanvasCache.set(key, finalCanvas);
  return finalCanvas;
}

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
  if (!spec || !spec.plateUrl) return null;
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
  'skin_diaper_menace',
  'skin_island_castaway',
  'skin_reaper_shroud',
  'skin_chaos_experiment',
  'skin_mini_lager_horn',
  'skin_crt_skull',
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

const TRACK_3_UNIT_KEYS: GothicUnitKey[] = [
  'hero_hooded',
  'lilbot',
  'vault_chest',
  'shrine_blood_altar',
  'PorcelainStalker',
  'WindUpSoldier',
  'JackInBoxMimic',
  'StitchedPlushHorror',
  'ClockworkMatronMiniBoss',
  'PorcelainMatriarchBoss',
  'GrandDollhouseMawEncoreBoss',
];

const TRACK_4_UNIT_KEYS: GothicUnitKey[] = [
  'hero_hooded',
  'lilbot',
  'vault_chest',
  'shrine_blood_altar',
  'CyberLabMonkey',
  'SuitEnforcerApe',
  'PsychonautScout',
  'EmberCircuitDrake',
  'SuitedSilverbackMiniBoss',
  'DaBrigPsychonautBoss',
  'DragonDeepWithinEncoreBoss',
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

const TRACK_3_EXCLUSIVE_KEYS: GothicUnitKey[] = [
  'PorcelainStalker',
  'WindUpSoldier',
  'JackInBoxMimic',
  'StitchedPlushHorror',
  'ClockworkMatronMiniBoss',
  'PorcelainMatriarchBoss',
  'GrandDollhouseMawEncoreBoss',
];

const TRACK_4_EXCLUSIVE_KEYS: GothicUnitKey[] = [
  'CyberLabMonkey',
  'SuitEnforcerApe',
  'PsychonautScout',
  'EmberCircuitDrake',
  'SuitedSilverbackMiniBoss',
  'DaBrigPsychonautBoss',
  'DragonDeepWithinEncoreBoss',
];

export function evictInactiveBiomeSprites(activeTheme: Exclude<BiomeVisualTheme, 'raw'>): void {
  if (activeTheme === 'sanctuary') return;

  const dropSuffixes: string[] = [];
  const inactiveKeys: GothicUnitKey[] = [];
  if (activeTheme !== 'feed_king') {
    dropSuffixes.push('::feed_king');
    inactiveKeys.push(...TRACK_1_EXCLUSIVE_KEYS);
  }
  if (activeTheme !== 'fateful') {
    dropSuffixes.push('::fateful');
    inactiveKeys.push(...TRACK_2_EXCLUSIVE_KEYS);
  }
  if (activeTheme !== 'dollhouse') {
    dropSuffixes.push('::dollhouse');
    inactiveKeys.push(...TRACK_3_EXCLUSIVE_KEYS);
  }
  if (activeTheme !== 'steel_and_flesh') {
    dropSuffixes.push('::steel_and_flesh');
    inactiveKeys.push(...TRACK_4_EXCLUSIVE_KEYS);
  }

  for (const [k, canvas] of harmonizedCanvasCache.entries()) {
    if (dropSuffixes.some((suf) => k.endsWith(suf))) {
      canvas.width = 0;
      canvas.height = 0;
      harmonizedCanvasCache.delete(k);
    }
  }

  for (const key of inactiveKeys) {
    const prefix = `${key}::`;
    for (const [hk, hCanvas] of harmonizedCanvasCache.entries()) {
      if (hk.startsWith(prefix)) {
        hCanvas.width = 0;
        hCanvas.height = 0;
        harmonizedCanvasCache.delete(hk);
      }
    }
  }
}

export function preloadSanctuaryUnitSprites(): Promise<void> {
  const uniqueUrls = new Set<string>();
  for (const k of SANCTUARY_UNIT_KEYS) {
    const spec = UNIT_ATLAS[k];
    if (spec?.plateUrl) {
      uniqueUrls.add(spec.plateUrl);
    }
  }
  return Promise.all(
    Array.from(uniqueUrls).map(
      (url) =>
        new Promise<void>((resolve) => {
          ensurePlateSliced(url, resolve);
        }),
    ),
  ).then(() => undefined);
}

const TRACK_UNIT_KEYS_BY_ID: Record<
  string,
  { theme: Exclude<BiomeVisualTheme, 'raw'>; keys: GothicUnitKey[] }
> = {
  track_01_feed_king: { theme: 'feed_king', keys: TRACK_1_UNIT_KEYS },
  track_02_fateful: { theme: 'fateful', keys: TRACK_2_UNIT_KEYS },
  track_03_cursery_rhymez: { theme: 'dollhouse', keys: TRACK_3_UNIT_KEYS },
  track_04_steel_and_flesh: { theme: 'steel_and_flesh', keys: TRACK_4_UNIT_KEYS },
};

export function preloadTrackUnitSprites(trackId: string): void {
  const entry = TRACK_UNIT_KEYS_BY_ID[trackId] ?? TRACK_UNIT_KEYS_BY_ID.track_01_feed_king;
  const { theme, keys } = entry;
  evictInactiveBiomeSprites(theme);

  const keysByPlate = new Map<string, GothicUnitKey[]>();
  for (const k of keys) {
    const spec = UNIT_ATLAS[k];
    const url = spec?.plateUrl;
    if (!url) continue;
    const list = keysByPlate.get(url);
    if (list) list.push(k);
    else keysByPlate.set(url, [k]);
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
