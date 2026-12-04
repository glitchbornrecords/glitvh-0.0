/**
 * Unified 36-Chunk (6x6) Sanctuary-Standard 2.5D Dark-Comic Arena Renderer
 *
 * Rebuilt from a single clean-slate 6-plate Sanctuary asset batch so every surface,
 * continuous stone wall, rounded/interlocked corner pier, bridge assembly, landmark,
 * summoning rune circle, and outer cliff/storm surround belongs to one cohesive
 * hand-inked Sanctuary art style:
 *   - Feed King (`track_01_feed_king`): Bright Sanctuary Clifftop slate (#566278-#727E94),
 *     olive cliff moss, amber fire pyres, midnight-indigo river, dual straight N-S
 *     cobble stone bridges nested inside 4 gargoyle corner posts, and twin identical
 *     8.2u flat purple Sanctuary Star of David summoning circles.
 *   - The Faithful (`track_02_fateful`): Stormy Sanctuary twilight slate (#3F495E-#5A667E),
 *     wet flagstones, recessed frost-cyan Gothic arched storm windows, warm doorway
 *     sconces, carved stone/iron octagonal desk, sunken MRI crater, and storm-swept
 *     cliffside terrace surround.
 */

import {
  ARENA_CHUNK_COLS,
  ARENA_CHUNK_H,
  ARENA_CHUNK_ROWS,
  ARENA_CHUNK_W,
  ArenaChunkCell,
  ArenaPieceSpriteKey,
  BridgeSpanSpec,
  CircuitConduitSpec,
  ExtractionArchSpec,
  GravityWellZoneSpec,
  HandcraftedLevelLayout,
  LevelObstacleSpec,
  LevelPoint,
  MistVentZoneSpec,
  RiverZoneSpec,
  isPointInsidePolygon,
} from '../data/levelLayouts';
import { getVhsProfileForTrack } from '../data/episodes';
import { getBiomeRenderPack } from '../data/biomePacks';
import { extractKeyedSpriteCell } from './SpriteKeyer';

import freshSurfacesV5Url from '../assets/images/fresh_sanctuary_surfaces_v5_1796270057268.jpg';
import freshMasonryDecalsV5Url from '../assets/images/fresh_sanctuary_masonry_decals_v5_1796270058316.jpg';
import freshFkBridgesSpiresV5Url from '../assets/images/fresh_fk_bridges_spires_v5_1796270059834.jpg';
import freshFkLandmarksRuneV5Url from '../assets/images/fresh_fk_landmarks_rune_v5_1796270061888.jpg';
import freshFatefulLandmarksV5Url from '../assets/images/fresh_fateful_landmarks_v5_1796270062281.jpg';
import freshFatefulPropsCliffsV5Url from '../assets/images/fresh_fateful_props_cliffs_v5_1796270063883.jpg';
import freshDollhouseSurfacesV5Url from '../assets/images/fresh_dollhouse_surfaces_v5.jpg';
import freshDollhouseLandmarksV5Url from '../assets/images/fresh_dollhouse_landmarks_v5.jpg';
import freshDollhousePropsV5Url from '../assets/images/fresh_dollhouse_props_v5.jpg';
import freshSteelfleshSurfacesV5Url from '../assets/images/fresh_steelflesh_surfaces_v5.jpg';
import freshSteelfleshLandmarksV5Url from '../assets/images/fresh_steelflesh_landmarks_v5.jpg';
import freshSteelfleshPropsV5Url from '../assets/images/fresh_steelflesh_props_v5.jpg';

export const ISO_PITCH = 0.78;
const CHUNK_PX_PER_UNIT = 24;
const CHUNK_CANVAS_W = Math.round(ARENA_CHUNK_W * CHUNK_PX_PER_UNIT); // 432
const CHUNK_CANVAS_H = Math.round(ARENA_CHUNK_H * CHUNK_PX_PER_UNIT * ISO_PITCH); // ~225

export interface ArenaDrawRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type PropKey =
  | Exclude<
      ArenaPieceSpriteKey,
      | 'fk_wall_masonry'
      | 'fateful_wall_masonry'
      | 'dh_wall_wainscot'
      | 'dh_gear_crater'
      | 'sf_wall_bulkhead'
    >
  | 'fk_stone_arch'
  | 'fk_brazier'
  | 'fk_cliff_pine'
  | 'fk_cliff_shelf'
  | 'fk_twisted_tree'
  | 'fk_rune_medallion'
  | 'fateful_exit_doors'
  | 'fateful_sw_arch_doorway'
  | 'fateful_crash_cart'
  | 'decal_puddle'
  | 'decal_hospital_clutter'
  | 'decal_stone_debris'
  | 'dh_toybox_arch'
  | 'dh_humpty_arch'
  | 'dh_chalk_sigil'
  | 'sf_broadcast_spire_arch'
  | 'sf_frequency_sigil';

type SurfaceTexKey =
  | 'tex_fk_floor'
  | 'tex_fateful_floor'
  | 'tex_fk_river'
  | 'tex_cliff_rock'
  | 'tex_wall_masonry'
  | 'tex_wall_masonry_stormy'
  | 'tex_dh_wood_floor'
  | 'tex_dh_porcelain_tile'
  | 'tex_dh_wallpaper_wall'
  | 'tex_dh_toxic_mist'
  | 'tex_sf_steel_floor'
  | 'tex_sf_lab_deck'
  | 'tex_sf_bulkhead_wall'
  | 'tex_sf_plasma_chasm';

interface PropCellSpec {
  url: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
  maxDim: number;
  insetFrac: number;
  whiteHoles: false | 'lower' | 'all';
  affectsChunkBake?: boolean;
}

interface SurfaceCellSpec {
  url: string;
  cols: number;
  rows: number;
  col: number;
  row: number;
  cropX0: number;
  cropY0: number;
  cropX1: number;
  cropY1: number;
  wrapX: number;
  wrapY: number;
  outW: number;
  outH: number;
  grade:
    | 'sanctuary_floor'
    | 'sanctuary_floor_cool'
    | 'sanctuary_river'
    | 'sanctuary_cliff'
    | 'sanctuary_wall'
    | 'dollhouse_wood'
    | 'dollhouse_tile'
    | 'dollhouse_wall'
    | 'dollhouse_mist'
    | 'sf_steel'
    | 'sf_lab'
    | 'sf_bulkhead'
    | 'sf_chasm';
}

const PROP_ATLAS: Record<PropKey, PropCellSpec> = {
  decal_puddle: {
    url: freshMasonryDecalsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 300,
    insetFrac: 0.038,
    whiteHoles: false,
    affectsChunkBake: true,
  },
  decal_stone_debris: {
    url: freshMasonryDecalsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 290,
    insetFrac: 0.038,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  decal_hospital_clutter: {
    url: freshMasonryDecalsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 290,
    insetFrac: 0.038,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  fk_gargoyle_post: {
    url: freshFkBridgesSpiresV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 340,
    insetFrac: 0.035,
    whiteHoles: 'all',
  },
  fk_ruin_pillar: {
    url: freshFkBridgesSpiresV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 340,
    insetFrac: 0.035,
    whiteHoles: 'all',
  },
  fk_brazier: {
    url: freshFkBridgesSpiresV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 280,
    insetFrac: 0.035,
    whiteHoles: 'all',
  },
  fk_stone_arch: {
    url: freshFkLandmarksRuneV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 460,
    insetFrac: 0.025,
    whiteHoles: 'all',
  },
  fk_stone_well: {
    url: freshFkLandmarksRuneV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 340,
    insetFrac: 0.028,
    whiteHoles: false,
  },
  fk_rune_medallion: {
    url: freshFkLandmarksRuneV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 400,
    insetFrac: 0.026,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  fk_cliff_shelf: {
    url: freshFkLandmarksRuneV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 400,
    insetFrac: 0.015,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  fateful_exit_doors: {
    url: freshFatefulLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 460,
    insetFrac: 0.028,
    whiteHoles: false,
  },
  fateful_desk: {
    url: freshFatefulLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 460,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  fateful_sw_arch_doorway: {
    url: freshFatefulLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 430,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  fateful_mri_pit: {
    url: freshFatefulLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 440,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  fateful_stretcher: {
    url: freshFatefulPropsCliffsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 330,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  fateful_crash_cart: {
    url: freshFatefulPropsCliffsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 310,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  fk_twisted_tree: {
    url: freshFatefulPropsCliffsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 360,
    insetFrac: 0.026,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  fk_cliff_pine: {
    url: freshFatefulPropsCliffsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 360,
    insetFrac: 0.026,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  // === Tape 03: Cursery Rhymez Painted Dollhouse Landmarks & Props ===
  dh_toybox_arch: {
    url: freshDollhouseLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 460,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  dh_music_box_crib: {
    url: freshDollhouseLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 420,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  dh_cuckoo_clock: {
    url: freshDollhouseLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 420,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  dh_humpty_arch: {
    url: freshDollhouseLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 420,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  dh_toy_blocks: {
    url: freshDollhousePropsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 320,
    insetFrac: 0.03,
    whiteHoles: 'all',
  },
  dh_pumpkin_cage: {
    url: freshDollhousePropsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 320,
    insetFrac: 0.03,
    whiteHoles: 'all',
  },
  dh_marionette_pillar: {
    url: freshDollhousePropsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 350,
    insetFrac: 0.03,
    whiteHoles: 'all',
  },
  dh_chalk_sigil: {
    url: freshDollhousePropsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 360,
    insetFrac: 0.026,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
  // === Tape 04: Steel & Flesh Painted Cyber-Forge Landmarks & Props ===
  sf_broadcast_spire_arch: {
    url: freshSteelfleshLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 460,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  sf_containment_cage: {
    url: freshSteelfleshLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 400,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  sf_psychonaut_console: {
    url: freshSteelfleshLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 420,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  sf_dragon_core_pit: {
    url: freshSteelfleshLandmarksV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 430,
    insetFrac: 0.028,
    whiteHoles: 'all',
  },
  sf_server_monolith: {
    url: freshSteelfleshPropsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    maxDim: 350,
    insetFrac: 0.03,
    whiteHoles: 'all',
  },
  sf_armor_barricade: {
    url: freshSteelfleshPropsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    maxDim: 330,
    insetFrac: 0.03,
    whiteHoles: 'all',
  },
  sf_cable_pylon: {
    url: freshSteelfleshPropsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    maxDim: 330,
    insetFrac: 0.03,
    whiteHoles: 'all',
  },
  sf_frequency_sigil: {
    url: freshSteelfleshPropsV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    maxDim: 360,
    insetFrac: 0.026,
    whiteHoles: 'all',
    affectsChunkBake: true,
  },
};

const SURFACE_ATLAS: Record<Exclude<SurfaceTexKey, 'tex_wall_masonry_stormy'>, SurfaceCellSpec> = {
  tex_fk_floor: {
    url: freshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.08,
    wrapY: 0.08,
    outW: 256,
    outH: 256,
    grade: 'sanctuary_floor',
  },
  tex_fateful_floor: {
    url: freshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.08,
    wrapY: 0.08,
    outW: 224,
    outH: 224,
    grade: 'sanctuary_floor_cool',
  },
  tex_fk_river: {
    url: freshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 256,
    outH: 256,
    grade: 'sanctuary_river',
  },
  tex_cliff_rock: {
    url: freshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.08,
    wrapY: 0.08,
    outW: 256,
    outH: 256,
    grade: 'sanctuary_cliff',
  },
  tex_wall_masonry: {
    url: freshMasonryDecalsV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    cropX0: 0.03,
    cropY0: 0.03,
    cropX1: 0.97,
    cropY1: 0.97,
    wrapX: 0.08,
    wrapY: 0.08,
    outW: 256,
    outH: 256,
    grade: 'sanctuary_wall',
  },
  tex_dh_wood_floor: {
    url: freshDollhouseSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 256,
    outH: 256,
    grade: 'dollhouse_wood',
  },
  tex_dh_porcelain_tile: {
    url: freshDollhouseSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 240,
    outH: 240,
    grade: 'dollhouse_tile',
  },
  tex_dh_wallpaper_wall: {
    url: freshDollhouseSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 256,
    outH: 256,
    grade: 'dollhouse_wall',
  },
  tex_dh_toxic_mist: {
    url: freshDollhouseSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.12,
    wrapY: 0.12,
    outW: 256,
    outH: 256,
    grade: 'dollhouse_mist',
  },
  tex_sf_steel_floor: {
    url: freshSteelfleshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 0,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 256,
    outH: 256,
    grade: 'sf_steel',
  },
  tex_sf_lab_deck: {
    url: freshSteelfleshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 0,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 256,
    outH: 256,
    grade: 'sf_lab',
  },
  tex_sf_bulkhead_wall: {
    url: freshSteelfleshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 0,
    row: 1,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.1,
    wrapY: 0.1,
    outW: 256,
    outH: 256,
    grade: 'sf_bulkhead',
  },
  tex_sf_plasma_chasm: {
    url: freshSteelfleshSurfacesV5Url,
    cols: 2,
    rows: 2,
    col: 1,
    row: 1,
    cropX0: 0.02,
    cropY0: 0.02,
    cropX1: 0.98,
    cropY1: 0.98,
    wrapX: 0.12,
    wrapY: 0.12,
    outW: 256,
    outH: 256,
    grade: 'sf_chasm',
  },
};

let activeLayoutId: string | null = null;
let chunkCanvases: Array<HTMLCanvasElement | null> = [];
let chunkBakedVersions: number[] = [];
let pendingBakeQueue: number[] = [];
let bakedDecalVersion = 0;
let currentDecalAssetVersion = 0;
let propPlatesStarted = false;
const MAX_OFFSCREEN_CHUNKS_PER_FRAME = 2;
const propSprites = new Map<PropKey, HTMLCanvasElement>();
const surfaceTextures = new Map<SurfaceTexKey, HTMLCanvasElement>();
const surfacePatterns = new Map<string, CanvasPattern>();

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

const GLOW_LANTERN_AMBER: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(253, 224, 140, 0.92)'],
  [0.36, 'rgba(245, 158, 11, 0.44)'],
  [0.74, 'rgba(180, 83, 9, 0.14)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_ARCANE_PURPLE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(216, 180, 254, 0.85)'],
  [0.45, 'rgba(147, 51, 234, 0.42)'],
  [0.8, 'rgba(88, 28, 135, 0.12)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_MRI_CYAN_VIOLET: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(165, 243, 252, 0.82)'],
  [0.38, 'rgba(91, 139, 166, 0.42)'],
  [0.72, 'rgba(167, 139, 250, 0.22)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_MOONLIGHT_SLATE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(186, 230, 253, 0.72)'],
  [0.48, 'rgba(125, 175, 212, 0.3)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

const GLOW_PORTAL_CORE_PURPLE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(250, 240, 255, 0.96)'],
  [0.28, 'rgba(192, 132, 252, 0.9)'],
  [0.62, 'rgba(88, 28, 135, 0.86)'],
  [1, 'rgba(15, 12, 28, 0.94)'],
];

const GLOW_PORTAL_SPILL_PURPLE: ReadonlyArray<readonly [number, string]> = [
  [0, 'rgba(192, 132, 252, 0.78)'],
  [0.52, 'rgba(109, 98, 214, 0.3)'],
  [1, 'rgba(0, 0, 0, 0)'],
];

function hash2D(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Traces a deterministic hand-inked organic polyline between two screen points so stone
 * edges, parapets, and bridges have genuine graphic-novel brushwork instead of straight CAD lines.
 */
function traceHandInkedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: number,
  ampPx: number,
  stepPx = 14,
  moveToFirst = false,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    if (moveToFirst) ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    return;
  }
  const steps = Math.max(2, Math.min(28, Math.round(dist / Math.max(6, stepPx))));
  const nx = -dy / dist;
  const ny = dx / dist;
  if (moveToFirst) ctx.moveTo(x0, y0);
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const envelope = Math.sin(t * Math.PI);
    const n1 = hash2D(i * 17, Math.round(seed * 31), 7) * 2 - 1;
    const n2 = hash2D(i * 29, Math.round(seed * 13), 19) * 2 - 1;
    const jitter = (n1 * 0.65 + n2 * 0.35) * ampPx * (0.28 + 0.72 * envelope);
    const px = x0 + dx * t + nx * jitter;
    const py = y0 + dy * t + ny * jitter;
    ctx.lineTo(px, py);
  }
}

/**
 * Draws deterministic comic-book diagonal ink crosshatching inside a clipped stone shadow region.
 */
function drawComicCrosshatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing = 8,
  alpha = 0.28,
): void {
  if (w < 4 || h < 4) return;
  ctx.save();
  ctx.strokeStyle = `rgba(9, 9, 13, ${alpha.toFixed(2)})`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let d = -h; d < w + h; d += spacing) {
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h * 0.65, y + h);
  }
  ctx.stroke();
  ctx.restore();
}


function buildSeamlessSurfaceTile(
  img: HTMLImageElement,
  spec: SurfaceCellSpec,
): HTMLCanvasElement | null {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw === 0 || ih === 0) return null;

  const cellW = iw / spec.cols;
  const cellH = ih / spec.rows;
  const sx = Math.floor(spec.col * cellW + cellW * spec.cropX0);
  const sy = Math.floor(spec.row * cellH + cellH * spec.cropY0);
  const sw = Math.max(16, Math.floor(cellW * (spec.cropX1 - spec.cropX0)));
  const sh = Math.max(16, Math.floor(cellH * (spec.cropY1 - spec.cropY0)));

  const wrapPxX = Math.floor(sw * spec.wrapX);
  const wrapPxY = Math.floor(sh * spec.wrapY);
  const tileW = Math.max(16, sw - wrapPxX);
  const tileH = Math.max(16, sh - wrapPxY);

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = sw;
  srcCanvas.height = sh;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return null;
  sctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const srcData = sctx.getImageData(0, 0, sw, sh).data;

  const hBuf = new Uint8ClampedArray(tileW * sh * 4);
  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < tileW; x += 1) {
      const dstO = (y * tileW + x) * 4;
      const oMain = (y * sw + x) * 4;
      if (wrapPxX > 0 && x < wrapPxX) {
        const w = 0.5 - 0.5 * Math.cos((Math.PI * x) / wrapPxX);
        const oWrap = (y * sw + (x + tileW)) * 4;
        hBuf[dstO] = Math.round(srcData[oWrap] * (1 - w) + srcData[oMain] * w);
        hBuf[dstO + 1] = Math.round(srcData[oWrap + 1] * (1 - w) + srcData[oMain + 1] * w);
        hBuf[dstO + 2] = Math.round(srcData[oWrap + 2] * (1 - w) + srcData[oMain + 2] * w);
        hBuf[dstO + 3] = 255;
      } else {
        hBuf[dstO] = srcData[oMain];
        hBuf[dstO + 1] = srcData[oMain + 1];
        hBuf[dstO + 2] = srcData[oMain + 2];
        hBuf[dstO + 3] = 255;
      }
    }
  }

  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = tileW;
  tileCanvas.height = tileH;
  const tctx = tileCanvas.getContext('2d', { willReadFrequently: true });
  if (!tctx) return null;
  const outImg = tctx.createImageData(tileW, tileH);
  const outD = outImg.data;

  for (let y = 0; y < tileH; y += 1) {
    for (let x = 0; x < tileW; x += 1) {
      const dstO = (y * tileW + x) * 4;
      let r = hBuf[dstO];
      let g = hBuf[dstO + 1];
      let b = hBuf[dstO + 2];
      if (wrapPxY > 0 && y < wrapPxY) {
        const wy = 0.5 - 0.5 * Math.cos((Math.PI * y) / wrapPxY);
        const oWrap = ((y + tileH) * tileW + x) * 4;
        r = Math.round(hBuf[oWrap] * (1 - wy) + r * wy);
        g = Math.round(hBuf[oWrap + 1] * (1 - wy) + g * wy);
        b = Math.round(hBuf[oWrap + 2] * (1 - wy) + b * wy);
      }

      // Gentle Sanctuary tonal balance while keeping bright clifftop vs stormy hospital clearly distinct
      const maxC = Math.max(r, g, b);
      if (maxC >= 22) {
        if (spec.grade === 'sanctuary_floor') {
          r = Math.round(r * 0.86 + 6);
          g = Math.round(g * 0.88 + 8);
          b = Math.round(b * 0.92 + 12);
        } else if (spec.grade === 'sanctuary_floor_cool') {
          r = Math.round(r * 0.8 + 4);
          g = Math.round(g * 0.84 + 7);
          b = Math.round(b * 0.91 + 13);
        } else if (spec.grade === 'sanctuary_river') {
          r = Math.round(r * 0.84 + 2);
          g = Math.round(g * 0.88 + 4);
          b = Math.round(b * 0.95 + 8);
        } else if (spec.grade === 'sanctuary_cliff') {
          r = Math.round(r * 0.84 + 4);
          g = Math.round(g * 0.86 + 6);
          b = Math.round(b * 0.92 + 10);
        } else if (spec.grade === 'sanctuary_wall') {
          r = Math.round(r * 0.88 + 6);
          g = Math.round(g * 0.9 + 8);
          b = Math.round(b * 0.94 + 11);
        } else if (spec.grade === 'dollhouse_wood') {
          r = Math.round(r * 0.86 + 8);
          g = Math.round(g * 0.8 + 4);
          b = Math.round(b * 0.9 + 12);
        } else if (spec.grade === 'dollhouse_tile') {
          r = Math.round(r * 0.82 + 8);
          g = Math.round(g * 0.8 + 6);
          b = Math.round(b * 0.9 + 14);
        } else if (spec.grade === 'dollhouse_wall') {
          r = Math.round(r * 0.88 + 8);
          g = Math.round(g * 0.84 + 4);
          b = Math.round(b * 0.94 + 12);
        } else if (spec.grade === 'dollhouse_mist') {
          r = Math.round(r * 0.82 + 4);
          g = Math.round(g * 0.88 + 6);
          b = Math.round(b * 0.86 + 6);
        } else if (spec.grade === 'sf_steel') {
          r = Math.round(r * 0.9 + 5);
          g = Math.round(g * 0.94 + 8);
          b = Math.round(b * 0.9 + 6);
        } else if (spec.grade === 'sf_lab') {
          r = Math.round(r * 0.86 + 4);
          g = Math.round(g * 0.95 + 7);
          b = Math.round(b * 0.88 + 5);
        } else if (spec.grade === 'sf_bulkhead') {
          r = Math.round(r * 0.92 + 6);
          g = Math.round(g * 0.95 + 8);
          b = Math.round(b * 0.94 + 8);
        } else if (spec.grade === 'sf_chasm') {
          r = Math.round(r * 0.8 + 2);
          g = Math.round(g * 0.92 + 6);
          b = Math.round(b * 0.84 + 4);
        }
      }

      outD[dstO] = r;
      outD[dstO + 1] = g;
      outD[dstO + 2] = b;
      outD[dstO + 3] = 255;
    }
  }
  tctx.putImageData(outImg, 0, 0);

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = spec.outW;
  finalCanvas.height = spec.outH;
  const fctx = finalCanvas.getContext('2d');
  if (!fctx) return tileCanvas;
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = 'high';
  fctx.drawImage(tileCanvas, 0, 0, tileW, tileH, 0, 0, spec.outW, spec.outH);

  srcCanvas.width = 0;
  srcCanvas.height = 0;
  tileCanvas.width = 0;
  tileCanvas.height = 0;
  return finalCanvas;
}

function buildStormyWallTile(baseWall: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = baseWall.width;
  c.height = baseWall.height;
  const ctx = c.getContext('2d');
  if (!ctx) return baseWall;
  ctx.drawImage(baseWall, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.max(0, Math.round(d[i] * 0.78 - 4));
    d[i + 1] = Math.max(0, Math.round(d[i + 1] * 0.84 - 1));
    d[i + 2] = Math.min(255, Math.round(d[i + 2] * 0.94 + 8));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function ensurePropPlatesLoaded(): void {
  if (propPlatesStarted || typeof Image === 'undefined') return;
  propPlatesStarted = true;

  const byUrl = new Map<
    string,
    {
      props: Array<[PropKey, PropCellSpec]>;
      surfaces: Array<[Exclude<SurfaceTexKey, 'tex_wall_masonry_stormy'>, SurfaceCellSpec]>;
    }
  >();

  for (const [k, spec] of Object.entries(PROP_ATLAS) as Array<[PropKey, PropCellSpec]>) {
    let bucket = byUrl.get(spec.url);
    if (!bucket) {
      bucket = { props: [], surfaces: [] };
      byUrl.set(spec.url, bucket);
    }
    bucket.props.push([k, spec]);
  }

  for (const [k, spec] of Object.entries(SURFACE_ATLAS) as Array<
    [Exclude<SurfaceTexKey, 'tex_wall_masonry_stormy'>, SurfaceCellSpec]
  >) {
    let bucket = byUrl.get(spec.url);
    if (!bucket) {
      bucket = { props: [], surfaces: [] };
      byUrl.set(spec.url, bucket);
    }
    bucket.surfaces.push([k, spec]);
  }

  for (const [url, bucket] of byUrl.entries()) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let bakedDirty = false;
      for (const [pKey, pSpec] of bucket.props) {
        const extracted = extractKeyedSpriteCell(
          img,
          pSpec.cols,
          pSpec.rows,
          pSpec.col,
          pSpec.row,
          228,
          false,
          pSpec.maxDim,
          'white',
          pSpec.whiteHoles,
          pSpec.insetFrac,
        );
        if (extracted) {
          propSprites.set(pKey, extracted);
          if (pSpec.affectsChunkBake) bakedDirty = true;
        }
      }
      for (const [sKey, sSpec] of bucket.surfaces) {
        const tile = buildSeamlessSurfaceTile(img, sSpec);
        if (tile) {
          surfaceTextures.set(sKey, tile);
          if (sKey === 'tex_wall_masonry') {
            surfaceTextures.set('tex_wall_masonry_stormy', buildStormyWallTile(tile));
          }
          bakedDirty = true;
        }
      }
      if (bakedDirty) {
        surfacePatterns.clear();
        currentDecalAssetVersion += 1;
      }
      img.src = '';
    };
    img.src = url;
  }
}

function getProp(key: PropKey): HTMLCanvasElement | null {
  return propSprites.get(key) ?? null;
}

function getSurfaceTex(key: SurfaceTexKey): HTMLCanvasElement | null {
  return surfaceTextures.get(key) ?? null;
}

function getPatternForCtx(
  ctx: CanvasRenderingContext2D,
  key: SurfaceTexKey,
  cachePrefix: string,
): CanvasPattern | null {
  const tex = getSurfaceTex(key);
  if (!tex) return null;
  const fullKey = `${cachePrefix}_${key}`;
  const cached = surfacePatterns.get(fullKey);
  if (cached) return cached;
  const pat = ctx.createPattern(tex, 'repeat');
  if (pat) surfacePatterns.set(fullKey, pat);
  return pat;
}

function expandPolygonOutward(poly: LevelPoint[], offsetUnits: number): LevelPoint[] {
  if (poly.length < 3 || Math.abs(offsetUnits) < 0.01) return poly;
  let cx = 0;
  let cy = 0;
  for (const p of poly) {
    cx += p.x;
    cy += p.y;
  }
  cx /= poly.length;
  cy /= poly.length;

  return poly.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    return {
      x: p.x + (dx / d) * offsetUnits,
      y: p.y + (dy / d) * offsetUnits,
    };
  });
}

function tracePolyWorldToChunk(
  ctx: CanvasRenderingContext2D,
  poly: LevelPoint[],
  chunk: ArenaChunkCell,
  pxPerUnit: number,
  yOffsetPx = 0,
): void {
  if (poly.length === 0) return;
  ctx.beginPath();
  for (let i = 0; i < poly.length; i += 1) {
    const sx = (poly[i].x - chunk.xMin) * pxPerUnit;
    const sy = (poly[i].y - chunk.yMin) * pxPerUnit * ISO_PITCH + yOffsetPx;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
}

function drawChunkSpriteCentered(
  ctx: CanvasRenderingContext2D,
  chunk: ArenaChunkCell,
  pxU: number,
  sprite: HTMLCanvasElement | null,
  wx: number,
  wy: number,
  worldW: number,
  worldH: number,
  alpha = 1,
  rotation = 0,
  flipX = false,
): void {
  if (!sprite) return;
  const cx = (wx - chunk.xMin) * pxU;
  const cy = (wy - chunk.yMin) * pxU * ISO_PITCH;
  const dw = worldW * pxU;
  const dh = worldH * pxU * ISO_PITCH;
  if (
    cx + dw < -36 ||
    cx - dw > CHUNK_CANVAS_W + 36 ||
    cy + dh < -36 ||
    cy - dh > CHUNK_CANVAS_H + 36
  ) {
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  if (rotation !== 0) ctx.rotate(rotation);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(sprite, -dw * 0.5, -dh * 0.5, dw, dh);
  ctx.restore();
}

/**
 * Draws the richly filled-in outer Sanctuary landscape around the arena polygon
 * (stratified cliff faces, mossy/stormy rock ledges, distant cathedral ridges,
 * pine groves, and drifting chasm mist) so the continuous walls nest convincingly
 * into the world rather than floating over empty void.
 */
function drawOuterAbyssDecorForChunk(
  ctx: CanvasRenderingContext2D,
  layout: HandcraftedLevelLayout,
  chunk: ArenaChunkCell,
  pxU: number,
): void {
  const isHospital = layout.renderMode === 'painted_hospital';
  const isDollhouse = layout.renderMode === 'painted_dollhouse';
  const isSteelFlesh = layout.renderMode === 'painted_steel_and_flesh';
  const cw = CHUNK_CANVAS_W;
  const ch = CHUNK_CANVAS_H;
  const globalOffX = chunk.col * cw;
  const globalOffY = chunk.row * ch;

  // 1. Atmospheric twilight dusk / stormy sky / moonlit dollhouse attic / cosmic cyber-forge void
  const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
  if (isSteelFlesh) {
    if (chunk.row <= 1) {
      skyGrad.addColorStop(0, '#071E12');
      skyGrad.addColorStop(1, '#04120B');
    } else if (chunk.row <= 3) {
      skyGrad.addColorStop(0, '#05150D');
      skyGrad.addColorStop(1, '#030B07');
    } else {
      skyGrad.addColorStop(0, '#040F09');
      skyGrad.addColorStop(1, '#020604');
    }
  } else if (isDollhouse) {
    if (chunk.row <= 1) {
      skyGrad.addColorStop(0, '#27143B');
      skyGrad.addColorStop(1, '#180B26');
    } else if (chunk.row <= 3) {
      skyGrad.addColorStop(0, '#1B0E2B');
      skyGrad.addColorStop(1, '#10081B');
    } else {
      skyGrad.addColorStop(0, '#130A20');
      skyGrad.addColorStop(1, '#090512');
    }
  } else if (!isHospital) {
    if (chunk.row <= 1) {
      skyGrad.addColorStop(0, '#242E48');
      skyGrad.addColorStop(1, '#182035');
    } else if (chunk.row <= 3) {
      skyGrad.addColorStop(0, '#1A2237');
      skyGrad.addColorStop(1, '#121828');
    } else {
      skyGrad.addColorStop(0, '#141B2D');
      skyGrad.addColorStop(1, '#0B0F1A');
    }
  } else {
    if (chunk.row <= 1) {
      skyGrad.addColorStop(0, '#1E273D');
      skyGrad.addColorStop(1, '#141A2C');
    } else {
      skyGrad.addColorStop(0, '#151B2E');
      skyGrad.addColorStop(1, '#090D18');
    }
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, cw, ch);

  if (isSteelFlesh) {
    const chasmTex = getSurfaceTex('tex_sf_plasma_chasm');
    const outerRimPoly = expandPolygonOutward(layout.boundaryPolygon, 2.2);

    // Crackling emerald-and-obsidian plasma circuit chasm surrounding the Broadcast Spire
    if (chasmTex) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(chasmTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX, globalOffY, cw, ch);
      }
      ctx.restore();
    }

    // Towering cyber-forge transmitter silhouettes & red/emerald broadcast beacons on north horizon chunks
    if (chunk.row === 0 && (chunk.col === 0 || chunk.col === 5)) {
      const sx = chunk.col === 0 ? cw * 0.34 : cw * 0.66;
      ctx.save();
      ctx.fillStyle = '#0B1612';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx - 56, ch);
      ctx.lineTo(sx - 44, ch * 0.36);
      ctx.lineTo(sx - 18, ch * 0.36);
      ctx.lineTo(sx - 10, ch * 0.08);
      ctx.lineTo(sx + 10, ch * 0.08);
      ctx.lineTo(sx + 18, ch * 0.36);
      ctx.lineTo(sx + 48, ch * 0.28);
      ctx.lineTo(sx + 60, ch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(34, 197, 94, 0.85)';
      ctx.fillRect(sx - 4, ch * 0.14, 8, 22);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.82)';
      ctx.fillRect(sx + 26, ch * 0.38, 10, 8);
      ctx.restore();
    }

    // Extruded forged-obsidian armor hull drop skirt beneath the Broadcast Spire deck
    for (const stepU of [11.5, 4.8]) {
      const dropPx = pxU * ISO_PITCH * stepU;
      ctx.save();
      tracePolyWorldToChunk(ctx, outerRimPoly, chunk, pxU, dropPx);
      ctx.fillStyle = stepU > 8 ? '#09110E' : '#16241E';
      ctx.fill();
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
    }

    // Outer riveted chrome-iron containment lip with glowing emerald circuit edge
    ctx.save();
    tracePolyWorldToChunk(ctx, outerRimPoly, chunk, pxU, pxU * ISO_PITCH * 0.4);
    ctx.fillStyle = '#25352E';
    ctx.fill();
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 3.0;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isDollhouse) {
    const mistTex = getSurfaceTex('tex_dh_toxic_mist');
    const outerRimPoly = expandPolygonOutward(layout.boundaryPolygon, 2.2);

    // Swirling toxic nursery mist & broken toy-pit abyss texture around dollhouse exterior
    if (mistTex) {
      ctx.save();
      ctx.globalAlpha = 0.56;
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(mistTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX, globalOffY, cw, ch);
      }
      ctx.restore();
    }

    // Moonlit Victorian gable roof silhouettes & glowing red attic windows on north chunks
    if (chunk.row === 0 && (chunk.col === 0 || chunk.col === 5)) {
      const sx = chunk.col === 0 ? cw * 0.34 : cw * 0.66;
      ctx.save();
      ctx.fillStyle = '#190E27';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx - 66, ch);
      ctx.lineTo(sx - 60, ch * 0.42);
      ctx.lineTo(sx - 20, ch * 0.1);
      ctx.lineTo(sx + 22, ch * 0.42);
      ctx.lineTo(sx + 58, ch * 0.32);
      ctx.lineTo(sx + 72, ch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.fillRect(sx - 28, ch * 0.34, 10, 14);
      ctx.fillStyle = 'rgba(132, 204, 22, 0.62)';
      ctx.fillRect(sx + 30, ch * 0.48, 8, 12);
      ctx.restore();
    }

    // Moonlit crescent glow on north-east attic sky
    if (chunk.row === 0 && chunk.col === 4) {
      ctx.save();
      ctx.fillStyle = 'rgba(233, 213, 255, 0.82)';
      ctx.beginPath();
      ctx.arc(cw * 0.72, ch * 0.24, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E1030';
      ctx.beginPath();
      ctx.arc(cw * 0.72 + 5, ch * 0.24 - 2, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Extruded dark gothic Victorian dollhouse cellar-timber drop skirt beneath foundation
    for (const stepU of [11.5, 5.0]) {
      const dropPx = pxU * ISO_PITCH * stepU;
      ctx.save();
      tracePolyWorldToChunk(ctx, outerRimPoly, chunk, pxU, dropPx);
      ctx.fillStyle = stepU > 8 ? '#130B1E' : '#241736';
      ctx.fill();
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    // Outer Victorian carved wood molding trim directly hugging dollhouse walls
    ctx.save();
    tracePolyWorldToChunk(ctx, outerRimPoly, chunk, pxU, pxU * ISO_PITCH * 0.4);
    ctx.fillStyle = '#3B2846';
    ctx.fill();
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
    return;
  }

  const cliffTex = getSurfaceTex('tex_cliff_rock');
  const outerRimPoly = expandPolygonOutward(layout.boundaryPolygon, isHospital ? 2.1 : 2.3);

  // 2. Distant horizon ridges, cliff promontories & Sanctuary cathedral silhouettes
  if (chunk.row <= 2) {
    ctx.save();
    ctx.fillStyle = isHospital ? '#161D30' : '#1A2237';
    ctx.strokeStyle = '#0D111C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const baseY = chunk.row === 0 ? ch * 0.72 : ch * 0.92;
    ctx.moveTo(-4, ch + 4);
    ctx.lineTo(-4, baseY);
    for (let i = 0; i <= 6; i += 1) {
      const px = (i / 6) * (cw + 8) - 4;
      const jag = (hash2D(chunk.col * 7 + i, chunk.row, 11) - 0.5) * ch * 0.34;
      ctx.lineTo(px, baseY - Math.abs(jag));
    }
    ctx.lineTo(cw + 4, ch + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Distant cliff cathedral spire silhouettes on flanking north chunks (matching Sanctuary Zero!)
    if (chunk.row === 0 && (chunk.col === 0 || chunk.col === 5)) {
      const sx = chunk.col === 0 ? cw * 0.3 : cw * 0.7;
      ctx.fillStyle = isHospital ? '#182034' : '#212A42';
      ctx.strokeStyle = '#0E121E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 56, ch);
      ctx.lineTo(sx - 52, ch * 0.44);
      ctx.lineTo(sx - 34, ch * 0.14);
      ctx.lineTo(sx - 18, ch * 0.44);
      ctx.lineTo(sx + 2, ch * 0.44);
      ctx.lineTo(sx + 16, ch * 0.19);
      ctx.lineTo(sx + 30, ch * 0.44);
      ctx.lineTo(sx + 52, ch * 0.48);
      ctx.lineTo(sx + 56, ch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny glowing window pinholes on distant cathedral
      ctx.fillStyle = isHospital ? 'rgba(125, 211, 252, 0.55)' : 'rgba(245, 158, 11, 0.55)';
      ctx.fillRect(sx - 36, ch * 0.46, 4, 8);
      ctx.fillRect(sx + 14, ch * 0.48, 4, 8);
    }

    if (!isHospital && chunk.row === 0 && chunk.col === 4) {
      ctx.fillStyle = 'rgba(226, 232, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(cw * 0.72, ch * 0.22, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E273D';
      ctx.beginPath();
      ctx.arc(cw * 0.72 + 4.5, ch * 0.22 - 2, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Flanking Canyon Rock Walls on Far West/East Chunks (fills peripheral viewport cleanly)
  if (cliffTex) {
    const drawCanyonWallBand = (bandX: number, bandW: number, alpha: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(bandX, 0, bandW, ch);
      ctx.clip();
      ctx.globalAlpha = alpha;
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(cliffTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX + bandX, globalOffY, bandW, ch);
      }
      ctx.restore();
    };

    if (chunk.col === 0) drawCanyonWallBand(0, cw * 0.62, isHospital ? 0.45 : 0.62);
    if (chunk.col === 5) drawCanyonWallBand(cw * 0.38, cw * 0.62, isHospital ? 0.45 : 0.62);
    if (chunk.row >= 4) {
      drawCanyonWallBand(0, cw, isHospital ? 0.34 : 0.44);
    }
  }

  // 4. Rolling Chasm Mist Layer
  const mistGrad = ctx.createLinearGradient(0, 0, 0, ch);
  mistGrad.addColorStop(0, 'rgba(130, 152, 196, 0.08)');
  mistGrad.addColorStop(0.5, 'rgba(94, 114, 158, 0.14)');
  mistGrad.addColorStop(1, 'rgba(16, 22, 38, 0.06)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, 0, cw, ch);

  // 5. Grounded Expanded Stratified Cliff Skirt Beneath & Around Arena Walls
  // Extrude cliff drop directly down from the expanded outer footing polygon so every wall rests on rock!
  const dropSteps = isHospital ? [9.5, 4.5] : [15.5, 7.5];
  for (const stepU of dropSteps) {
    const dropPx = pxU * ISO_PITCH * stepU;
    ctx.save();
    tracePolyWorldToChunk(ctx, outerRimPoly, chunk, pxU, dropPx);
    ctx.clip();
    if (cliffTex) {
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(cliffTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX, globalOffY, cw, ch);
      }
      ctx.translate(globalOffX, globalOffY);
      const cliffShade = ctx.createLinearGradient(0, 0, 0, ch);
      cliffShade.addColorStop(0, isHospital ? 'rgba(16, 22, 38, 0.36)' : 'rgba(14, 19, 32, 0.18)');
      cliffShade.addColorStop(1, isHospital ? 'rgba(9, 13, 24, 0.72)' : 'rgba(8, 12, 22, 0.64)');
      ctx.fillStyle = cliffShade;
      ctx.fillRect(0, 0, cw, ch);
    } else {
      ctx.fillStyle = isHospital ? '#1A2133' : '#232B3F';
      ctx.fillRect(0, 0, cw, ch);
    }
    ctx.restore();
  }

  // Outer foundation plateau ledge directly hugging outside of perimeter walls
  ctx.save();
  tracePolyWorldToChunk(ctx, outerRimPoly, chunk, pxU, pxU * ISO_PITCH * 0.45);
  ctx.fillStyle = isHospital ? '#283145' : '#3C4A3A';
  ctx.fill();
  ctx.strokeStyle = '#12151F';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // 6. World Surround Foliage, Mossy Cliff Shelves & Stormy Pine Silhouettes Framing the Perimeter
  const shelfSprite = getProp('fk_cliff_shelf');
  const pineSprite = getProp('fk_cliff_pine');
  const treeSprite = getProp('fk_twisted_tree');

  if (!isHospital) {
    const rimShelves: ReadonlyArray<readonly [number, number, number, number, boolean]> = [
      [-45.0, 9.5, 11.2, 6.4, false],
      [45.0, 9.5, 11.2, 6.4, true],
      [-37.0, 20.5, 11.4, 6.4, false],
      [37.0, 20.5, 11.4, 6.4, true],
      [-23.5, 25.0, 11.2, 6.2, false],
      [23.5, 25.0, 11.2, 6.2, true],
      [-11.5, 29.8, 10.6, 6.0, false],
      [11.5, 29.8, 10.6, 6.0, true],
      [0.0, 32.2, 12.2, 6.6, false],
      [-35.0, -13.2, 10.2, 5.8, false],
      [35.0, -13.2, 10.2, 5.8, true],
    ];
    for (const [ox, oy, ow, oh, fl] of rimShelves) {
      drawChunkSpriteCentered(ctx, chunk, pxU, shelfSprite, ox, oy, ow, oh, 0.96, 0, fl);
    }

    const outerPines: ReadonlyArray<readonly [number, number, number, boolean]> = [
      [-49.5, -13.0, 9.2, false],
      [49.5, -13.0, 9.2, true],
      [-49.0, 14.5, 9.6, true],
      [49.0, 14.5, 9.6, false],
      [-35.0, 27.5, 9.4, false],
      [35.0, 27.5, 9.4, true],
      [-20.5, -24.5, 8.6, false],
      [20.5, -24.5, 8.6, true],
    ];
    for (const [tx, ty, size, fl] of outerPines) {
      drawChunkSpriteCentered(ctx, chunk, pxU, pineSprite, tx, ty, size, size * 1.15, 0.92, 0, fl);
    }

    const cliffTrees: ReadonlyArray<readonly [number, number, number, boolean]> = [
      [-46.8, -6.5, 7.6, false],
      [46.8, -6.5, 7.6, true],
      [-28.0, -19.0, 7.2, false],
      [28.0, -19.0, 7.2, true],
      [-16.5, 28.5, 6.8, true],
      [16.5, 28.5, 6.8, false],
    ];
    for (const [tx, ty, size, fl] of cliffTrees) {
      drawChunkSpriteCentered(ctx, chunk, pxU, treeSprite, tx, ty, size, size * 1.2, 0.9, 0, fl);
    }
  } else {
    // Stormy hospital terrace framing: rain-lashed pines & twisted dead trees around exterior stone ledge
    const outerStormTrees: ReadonlyArray<readonly [number, number, number, boolean]> = [
      [-49.5, -18.0, 9.2, false],
      [49.5, -18.0, 9.2, true],
      [-49.5, 12.0, 9.4, true],
      [49.5, 10.0, 9.4, false],
      [34.0, 22.5, 9.0, false],
      [-32.0, -26.5, 8.4, false],
      [32.0, -26.5, 8.4, true],
    ];
    for (const [tx, ty, size, fl] of outerStormTrees) {
      drawChunkSpriteCentered(ctx, chunk, pxU, pineSprite, tx, ty, size, size * 1.15, 0.78, 0, fl);
    }

    const stormBareTrees: ReadonlyArray<readonly [number, number, number, boolean]> = [
      [-47.5, 28.5, 7.4, false],
      [16.5, 22.0, 7.0, true],
    ];
    for (const [tx, ty, size, fl] of stormBareTrees) {
      drawChunkSpriteCentered(ctx, chunk, pxU, treeSprite, tx, ty, size, size * 1.2, 0.82, 0, fl);
    }

    // Wind-driven diagonal storm rain streaks across outer grounds
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 16; r += 1) {
      const rx = hash2D(chunk.col, chunk.row, r + 40) * cw;
      const ry = hash2D(chunk.row, chunk.col, r + 80) * ch;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 26);
      ctx.stroke();
    }
  }
}

function drawHandInkedStormDrain(
  ctx: CanvasRenderingContext2D,
  chunk: ArenaChunkCell,
  pxU: number,
  wx: number,
  wy: number,
  rot = 0,
): void {
  const cx = (wx - chunk.xMin) * pxU;
  const cy = (wy - chunk.yMin) * pxU * ISO_PITCH;
  const w = 1.75 * pxU;
  const h = 1.35 * pxU * ISO_PITCH;
  if (cx + w < -8 || cx - w > CHUNK_CANVAS_W + 8 || cy + h < -8 || cy - h > CHUNK_CANVAS_H + 8) {
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  if (rot !== 0) ctx.rotate(rot);
  ctx.fillStyle = '#1E2536';
  ctx.strokeStyle = '#12151F';
  ctx.lineWidth = 2;
  ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);

  ctx.fillStyle = '#0D111A';
  const bars = 4;
  for (let i = 0; i < bars; i += 1) {
    const bx = -w * 0.36 + (i / (bars - 1)) * (w * 0.72) - 2;
    ctx.fillRect(bx, -h * 0.34, 4, h * 0.68);
  }
  ctx.restore();
}

function buildSingleChunkCanvas(
  layout: HandcraftedLevelLayout,
  chunk: ArenaChunkCell,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CHUNK_CANVAS_W;
  canvas.height = CHUNK_CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isHospital = layout.renderMode === 'painted_hospital';
  const isDollhouse = layout.renderMode === 'painted_dollhouse';
  const isSteelFlesh = layout.renderMode === 'painted_steel_and_flesh';
  const cw = canvas.width;
  const ch = canvas.height;
  const pxU = CHUNK_PX_PER_UNIT;
  const globalOffX = chunk.col * cw;
  const globalOffY = chunk.row * ch;
  const toC = (wx: number, wy: number) => ({
    x: (wx - chunk.xMin) * pxU,
    y: (wy - chunk.yMin) * pxU * ISO_PITCH,
  });

  // 1. Richly Filled-In Sanctuary Twilight Cliff / Storm / Dollhouse / Cyber-Forge Void Surround
  drawOuterAbyssDecorForChunk(ctx, layout, chunk, pxU);

  // 2. Clipped Interior Floor Geometry (1:1 locked to layout.boundaryPolygon)
  ctx.save();
  tracePolyWorldToChunk(ctx, layout.boundaryPolygon, chunk, pxU);
  ctx.clip();

  if (isSteelFlesh) {
    // Base riveted dark-iron industrial steel floor grating ("click-clack, boots on steel floor")
    const steelTex = getSurfaceTex('tex_sf_steel_floor');
    if (steelTex) {
      ctx.save();
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(steelTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX, globalOffY, cw, ch);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#1E2724';
      ctx.fillRect(0, 0, cw, ch);
    }

    // Cracked neon-circuit lab deck plating in West Primate Containment Wing, East Psychonaut Rift Wing & North Spire Alcove
    const labTex = getSurfaceTex('tex_sf_lab_deck');
    const drawInlaidLabZone = (x0: number, y0: number, x1: number, y1: number) => {
      const p0 = toC(x0, y0);
      const p1 = toC(x1, y1);
      if (p1.x < 0 || p0.x > cw || p1.y < 0 || p0.y > ch) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      ctx.clip();
      if (labTex) {
        ctx.translate(-globalOffX, -globalOffY);
        const pat = ctx.createPattern(labTex, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(globalOffX, globalOffY, cw, ch);
        }
      } else {
        ctx.fillStyle = '#14241B';
        ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      }
      ctx.restore();

      // Hand-inked steel plate seam with glowing toxic-emerald circuit trim
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 4.4;
      ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p0.x + 2, p0.y + 2, p1.x - p0.x - 4, p1.y - p0.y - 4);
    };

    drawInlaidLabZone(-45.5, -20.5, -18.8, 24.5);
    drawInlaidLabZone(18.8, -20.5, 45.5, 24.5);
    drawInlaidLabZone(-15.0, -25.2, 15.0, -18.2);
  } else if (isDollhouse) {
    // Base warped miniature Victorian dollhouse hardwood floorboards across main atrium & east attic
    const woodTex = getSurfaceTex('tex_dh_wood_floor');
    if (woodTex) {
      ctx.save();
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(woodTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX, globalOffY, cw, ch);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#342636';
      ctx.fillRect(0, 0, cw, ch);
    }

    // Cracked antique porcelain nursery tile inlaid in West Humpty Wing (x < -19.5) and North Toybox Alcove (y < -18.5)
    const tileTex = getSurfaceTex('tex_dh_porcelain_tile');
    const drawInlaidTileZone = (x0: number, y0: number, x1: number, y1: number) => {
      const p0 = toC(x0, y0);
      const p1 = toC(x1, y1);
      if (p1.x < 0 || p0.x > cw || p1.y < 0 || p0.y > ch) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      ctx.clip();
      if (tileTex) {
        ctx.translate(-globalOffX, -globalOffY);
        const pat = ctx.createPattern(tileTex, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(globalOffX, globalOffY, cw, ch);
        }
      } else {
        ctx.fillStyle = '#4A435C';
        ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      }
      ctx.restore();

      // Hand-inked brass/wood transition molding seam between floorboards and porcelain nursery tiles
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 4.2;
      ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p0.x + 2, p0.y + 2, p1.x - p0.x - 4, p1.y - p0.y - 4);
    };

    drawInlaidTileZone(-45.0, -22.0, -19.5, 26.0);
    drawInlaidTileZone(-14.5, -25.0, 14.5, -18.2);
  } else {
    const floorTex = getSurfaceTex(isHospital ? 'tex_fateful_floor' : 'tex_fk_floor');
    if (floorTex) {
      ctx.save();
      ctx.translate(-globalOffX, -globalOffY);
      const pat = ctx.createPattern(floorTex, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(globalOffX, globalOffY, cw, ch);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = isHospital ? '#3A4458' : '#566278';
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  // 3. Ground Decals & Twin Identical Summoning Circles
  if (isSteelFlesh) {
    // Glowing emerald-crimson Broadcast Frequency Sigils flanking the central Dragon-Core Conduit Pit
    const freqSigil = getProp('sf_frequency_sigil');
    if (freqSigil) {
      drawChunkSpriteCentered(ctx, chunk, pxU, freqSigil, 0.0, -13.2, 8.2, 8.2, 0.9, 0);
      drawChunkSpriteCentered(ctx, chunk, pxU, freqSigil, 0.0, 16.2, 8.2, 8.2, 0.9, 0);
    }

    // Concentric Broadcast Spire hazard & kiting floor ring around the central Dragon-Core Pit
    const coreCenter = toC(0.0, 0.6);
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.32)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([24, 14]);
    ctx.beginPath();
    ctx.ellipse(coreCenter.x, coreCenter.y, 10.6 * pxU, 10.6 * pxU * ISO_PITCH, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 18]);
    ctx.beginPath();
    ctx.ellipse(coreCenter.x, coreCenter.y, 7.2 * pxU, 7.2 * pxU * ISO_PITCH, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Hand-inked dragon-claw scorch scratches & cracked containment glass glints on steel floor
    ctx.save();
    for (let k = 0; k < 5; k += 1) {
      const fx = hash2D(chunk.col, chunk.row, 710 + k) * cw;
      const fy = hash2D(chunk.row, chunk.col, 810 + k) * ch;
      const ang = hash2D(chunk.col + k, chunk.row, 911) * Math.PI * 2;
      const len = 16 + hash2D(chunk.col, chunk.row + k, 991) * 26;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(9, 9, 13, 0.62)' : 'rgba(34, 197, 94, 0.22)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * len * 0.55, fy + Math.sin(ang) * len * 0.55 + 2);
      ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();
  } else if (isDollhouse) {
    // Glowing chalk nursery-rhyme summoning sigil circles flanking Music-Box Crib Island
    const chalkSigil = getProp('dh_chalk_sigil');
    if (chalkSigil) {
      drawChunkSpriteCentered(ctx, chunk, pxU, chalkSigil, 0.0, -13.2, 8.2, 8.2, 0.88, 0);
      drawChunkSpriteCentered(ctx, chunk, pxU, chalkSigil, 0.0, 15.5, 8.2, 8.2, 0.88, 0);
    }

    // Ring-Around-the-Rosie faded chalk kiting track around the central Music-Box Crib Island
    const cribCenter = toC(0.0, 0.5);
    ctx.save();
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.28)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([22, 16]);
    ctx.beginPath();
    ctx.ellipse(cribCenter.x, cribCenter.y, 10.2 * pxU, 10.2 * pxU * ISO_PITCH, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Subtle hand-inked splinter cracks & moonlit dust cobwebs on floorboards
    ctx.save();
    for (let k = 0; k < 6; k += 1) {
      const fx = hash2D(chunk.col, chunk.row, 320 + k) * cw;
      const fy = hash2D(chunk.row, chunk.col, 420 + k) * ch;
      const ang = hash2D(chunk.col + k, chunk.row, 521) * Math.PI * 2;
      const len = 14 + hash2D(chunk.col, chunk.row + k, 623) * 24;
      ctx.strokeStyle = 'rgba(9, 9, 13, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * len * 0.5, fy + Math.sin(ang) * len * 0.5 + 3);
      ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();
  } else if (isHospital) {
    const gurneyRingCenter = toC(0.0, -1.5);
    for (let ri = 0; ri < 2; ri += 1) {
      const rx = (ri === 0 ? 10.6 : 13.8) * pxU;
      const ry = rx * ISO_PITCH;
      ctx.save();
      ctx.strokeStyle = 'rgba(12, 16, 26, 0.28)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([34, 22]);
      ctx.beginPath();
      ctx.ellipse(gurneyRingCenter.x, gurneyRingCenter.y, rx, ry, 0.1 * ri, 0.2, Math.PI * 1.85);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const puddleSprite = getProp('decal_puddle');
    const clutterSprite = getProp('decal_hospital_clutter');

    const puddleSpots: ReadonlyArray<readonly [number, number, number, number]> = [
      [-28.5, 22.0, 5.4, 0.12],
      [-29.5, 15.6, 4.0, -0.2],
      [-14.5, 20.5, 4.2, -0.35],
      [-31.5, -16.5, 4.6, 0.18],
      [33.5, -16.5, 4.4, -0.18],
      [31.5, 7.5, 4.0, 0.32],
    ];
    for (const [pxW, pyW, sz, rot] of puddleSpots) {
      drawChunkSpriteCentered(ctx, chunk, pxU, puddleSprite, pxW, pyW, sz, sz * 0.84, 0.78, rot);
    }

    const clutterSpots: ReadonlyArray<readonly [number, number, number, number]> = [
      [-18.5, -15.5, 4.0, 0.25],
      [-22.5, 16.5, 3.8, -0.3],
      [29.0, -7.5, 4.0, 0.15],
      [35.5, 10.5, 3.8, -0.4],
      [-9.5, 8.5, 3.4, 0.4],
      [11.5, -9.5, 3.2, -0.3],
    ];
    for (const [dx, dy, sz, rot] of clutterSpots) {
      drawChunkSpriteCentered(ctx, chunk, pxU, clutterSprite, dx, dy, sz, sz, 0.86, rot);
    }

    drawHandInkedStormDrain(ctx, chunk, pxU, -8.5, 16.5);
    drawHandInkedStormDrain(ctx, chunk, pxU, 8.5, 10.5);
    drawHandInkedStormDrain(ctx, chunk, pxU, -35.0, 18.0);
  } else {
    // IDENTICAL SIZE (8.2u), ZERO ROTATION, AND IDENTICAL FLAT ISO_PITCH ASPECT FOR BOTH CIRCLES
    const runeSeal = getProp('fk_rune_medallion');
    if (runeSeal) {
      drawChunkSpriteCentered(ctx, chunk, pxU, runeSeal, 0.0, -14.2, 8.2, 8.2, 0.86, 0);
      drawChunkSpriteCentered(ctx, chunk, pxU, runeSeal, 0.0, 17.5, 8.2, 8.2, 0.86, 0);
    }

    const debrisSprite = getProp('decal_stone_debris');
    const puddleSprite = getProp('decal_puddle');

    const rubbleSpots: ReadonlyArray<readonly [number, number, number, number]> = [
      [35.5, -9.0, 4.2, 0.2],
      [35.0, 15.0, 4.0, -0.35],
      [-29.0, 14.0, 3.8, 0.3],
      [27.5, 13.0, 3.8, -0.4],
      [-15.5, -14.5, 3.5, 0.7],
      [16.0, -14.5, 3.5, -0.6],
      [-32.5, -6.5, 3.5, -0.2],
    ];
    for (const [dx, dy, sz, rot] of rubbleSpots) {
      drawChunkSpriteCentered(ctx, chunk, pxU, debrisSprite, dx, dy, sz, sz, 0.86, rot);
    }
    drawChunkSpriteCentered(ctx, chunk, pxU, puddleSprite, -31.0, 8.0, 3.6, 3.1, 0.56, 0.2);
    drawHandInkedStormDrain(ctx, chunk, pxU, -10.5, 15.0);
    drawHandInkedStormDrain(ctx, chunk, pxU, 10.5, 15.0);
  }

  // 4. Hand-Inked Organic Flagstone Cracks, Moss Tufts & Rim Crosshatch Shadow (Feed King)
  if (!isHospital && !isDollhouse) {
    ctx.save();
    for (let k = 0; k < 7; k += 1) {
      const fx = hash2D(chunk.col, chunk.row, 300 + k) * cw;
      const fy = hash2D(chunk.row, chunk.col, 400 + k) * ch;
      const ang = hash2D(chunk.col + k, chunk.row, 511) * Math.PI * 2;
      const len = 14 + hash2D(chunk.col, chunk.row + k, 613) * 26;
      const mx = fx + Math.cos(ang) * len * 0.52 + (hash2D(k, chunk.index, 701) - 0.5) * 9;
      const my = fy + Math.sin(ang) * len * 0.52 + (hash2D(k, chunk.index, 709) - 0.5) * 9;
      const ex = fx + Math.cos(ang) * len;
      const ey = fy + Math.sin(ang) * len;
      ctx.strokeStyle = 'rgba(9, 9, 13, 0.55)';
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Occasional branching fracture + small mossy tuft tucked into stone seam
      if (k % 2 === 0) {
        const bAng = ang + (k % 4 === 0 ? 0.85 : -0.85);
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(bAng) * len * 0.36, my + Math.sin(bAng) * len * 0.36);
        ctx.stroke();

        ctx.fillStyle = 'rgba(79, 102, 58, 0.52)';
        ctx.beginPath();
        ctx.ellipse(mx, my, 5.5, 3.2, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Seamless 3D Directional Perimeter Shading:
  // 1) Cast bottom-right ambient-occlusion wall shadow inward onto the playable floor
  // 2) Top-left directional key-light 3D stone/wood/steel rim bevel
  // 3) Crisp #09090D heavy comic contour locking the walkable plateau to its 3D drop skirt
  ctx.save();
  ctx.translate(pxU * 0.35, pxU * 0.42);
  tracePolyWorldToChunk(ctx, layout.boundaryPolygon, chunk, pxU);
  ctx.strokeStyle = 'rgba(9, 9, 13, 0.56)';
  ctx.lineWidth = pxU * 1.45;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.save();
  tracePolyWorldToChunk(ctx, layout.boundaryPolygon, chunk, pxU);
  ctx.strokeStyle = isSteelFlesh
    ? 'rgba(74, 222, 128, 0.28)'
    : isDollhouse
      ? 'rgba(216, 180, 254, 0.28)'
      : isHospital
        ? 'rgba(147, 197, 253, 0.26)'
        : 'rgba(203, 213, 245, 0.28)';
  ctx.lineWidth = pxU * 0.32;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return canvas;
}

function getSpawnChunkCoords(layout: HandcraftedLevelLayout): { col: number; row: number } {
  const sp = layout.spawnPoint;
  for (const chunk of layout.chunks) {
    if (sp.x >= chunk.xMin && sp.x <= chunk.xMax && sp.y >= chunk.yMin && sp.y <= chunk.yMax) {
      return { col: chunk.col, row: chunk.row };
    }
  }
  return {
    col: Math.floor(ARENA_CHUNK_COLS * 0.5),
    row: Math.floor(ARENA_CHUNK_ROWS * 0.5),
  };
}

function buildPrioritizedChunkOrder(layout: HandcraftedLevelLayout): number[] {
  const { col: spawnCol, row: spawnRow } = getSpawnChunkCoords(layout);
  const indices = layout.chunks.map((_, idx) => idx);
  indices.sort((a, b) => {
    const ca = layout.chunks[a];
    const cb = layout.chunks[b];
    const da = Math.hypot(ca.col - spawnCol, ca.row - spawnRow);
    const db = Math.hypot(cb.col - spawnCol, cb.row - spawnRow);
    return da - db;
  });
  return indices;
}

function bakeChunkAtIndex(
  layout: HandcraftedLevelLayout,
  idx: number,
): HTMLCanvasElement | null {
  const chunk = layout.chunks[idx];
  if (!chunk) return null;
  const prev = chunkCanvases[idx];
  if (prev) {
    prev.width = 0;
    prev.height = 0;
  }
  const baked = buildSingleChunkCanvas(layout, chunk);
  chunkCanvases[idx] = baked;
  chunkBakedVersions[idx] = currentDecalAssetVersion;
  return baked;
}

export function preparePaintedArena(layout: HandcraftedLevelLayout): void {
  ensurePropPlatesLoaded();
  const totalChunks = layout.chunks.length;
  if (
    activeLayoutId === layout.trackId &&
    chunkCanvases.length === totalChunks &&
    bakedDecalVersion === currentDecalAssetVersion
  ) {
    return;
  }
  if (typeof document === 'undefined') return;

  // Same layout but decals/surface textures finished streaming in:
  // keep existing chunk canvases visible and progressively re-bake via priority queue (zero hitch!)
  if (activeLayoutId === layout.trackId && chunkCanvases.length === totalChunks) {
    bakedDecalVersion = currentDecalAssetVersion;
    pendingBakeQueue = buildPrioritizedChunkOrder(layout);
    return;
  }

  disposePaintedArenaAssets();
  activeLayoutId = layout.trackId;
  bakedDecalVersion = currentDecalAssetVersion;
  chunkCanvases = new Array<HTMLCanvasElement | null>(totalChunks).fill(null);
  chunkBakedVersions = new Array<number>(totalChunks).fill(-1);

  // Immediately bake ONLY the 9 chunks (3x3 neighborhood) around spawn;
  // queue the remaining off-screen chunks for progressive idle baking (max 2/frame).
  const { col: spawnCol, row: spawnRow } = getSpawnChunkCoords(layout);
  const prioritized = buildPrioritizedChunkOrder(layout);
  const remaining: number[] = [];

  for (const idx of prioritized) {
    const c = layout.chunks[idx];
    const isNearSpawn = Math.abs(c.col - spawnCol) <= 1 && Math.abs(c.row - spawnRow) <= 1;
    if (isNearSpawn) {
      bakeChunkAtIndex(layout, idx);
    } else {
      remaining.push(idx);
    }
  }
  pendingBakeQueue = remaining;
}

export function disposePaintedArenaAssets(): void {
  for (const c of chunkCanvases) {
    if (!c) continue;
    c.width = 0;
    c.height = 0;
  }
  chunkCanvases = [];
  chunkBakedVersions = [];
  pendingBakeQueue = [];
  activeLayoutId = null;
  radialGlowCache.clear();
  surfacePatterns.clear();
}

/**
 * Draws ONLY the visible subset of the 36 cached floor chunks (6x6 grid) using viewport culling.
 * Visible chunks bake immediately on demand; off-screen chunks bake progressively (max 2/frame).
 */
export function drawPaintedArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: HandcraftedLevelLayout,
  arenaRect: ArenaDrawRect,
): void {
  const totalChunks = layout.chunks.length;
  if (
    activeLayoutId !== layout.trackId ||
    chunkCanvases.length !== totalChunks ||
    bakedDecalVersion !== currentDecalAssetVersion
  ) {
    preparePaintedArena(layout);
  }
  if (chunkCanvases.length !== totalChunks) return;

  const cw = arenaRect.w / ARENA_CHUNK_COLS;
  const ch = arenaRect.h / ARENA_CHUNK_ROWS;
  const viewW = ctx.canvas.width;
  const viewH = ctx.canvas.height;

  const colStart = Math.max(0, Math.floor((0 - arenaRect.x) / cw));
  const colEnd = Math.min(ARENA_CHUNK_COLS - 1, Math.floor((viewW - arenaRect.x) / cw));
  const rowStart = Math.max(0, Math.floor((0 - arenaRect.y) / ch));
  const rowEnd = Math.min(ARENA_CHUNK_ROWS - 1, Math.floor((viewH - arenaRect.y) / ch));

  for (let row = rowStart; row <= rowEnd; row += 1) {
    for (let col = colStart; col <= colEnd; col += 1) {
      const idx = row * ARENA_CHUNK_COLS + col;
      let chunkCanvas = chunkCanvases[idx];
      if (!chunkCanvas || chunkBakedVersions[idx] !== currentDecalAssetVersion) {
        chunkCanvas = bakeChunkAtIndex(layout, idx);
      }
      if (!chunkCanvas) continue;
      const dx = Math.floor(arenaRect.x + col * cw);
      const dy = Math.floor(arenaRect.y + row * ch);
      const dw = Math.ceil(arenaRect.x + (col + 1) * cw) - dx;
      const dh = Math.ceil(arenaRect.y + (row + 1) * ch) - dy;
      ctx.drawImage(chunkCanvas, dx, dy, dw, dh);
    }
  }

  // Progressively bake up to 2 off-screen chunks per animation frame so mobile never hitches
  let offscreenBaked = 0;
  while (pendingBakeQueue.length > 0 && offscreenBaked < MAX_OFFSCREEN_CHUNKS_PER_FRAME) {
    const nextIdx = pendingBakeQueue.shift()!;
    if (!chunkCanvases[nextIdx] || chunkBakedVersions[nextIdx] !== currentDecalAssetVersion) {
      bakeChunkAtIndex(layout, nextIdx);
      offscreenBaked += 1;
    }
  }
}

/**
 * Renders standalone flowing River channels, aligned straight Stepped Stone Bridges, and sunken MRI Crater Pit.
 */
export function drawStandaloneGroundLayers(
  ctx: CanvasRenderingContext2D,
  layout: HandcraftedLevelLayout,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  simTime: number,
  beatWave: number,
): void {
  const unitY = worldPx * ISO_PITCH;

  for (const river of layout.riverZones) {
    drawStandaloneRiver(ctx, river, toScreen, worldPx, unitY, simTime, beatWave);
  }

  for (const bridge of layout.bridgeSpans) {
    drawStandaloneBridgeDeck(ctx, bridge, toScreen, worldPx, unitY, simTime);
  }

  if (layout.mistVents && layout.mistVents.length > 0) {
    for (const vent of layout.mistVents) {
      drawToxicMistVent(ctx, vent, toScreen, worldPx, unitY, simTime, beatWave);
    }
  }

  if (layout.circuitConduits && layout.circuitConduits.length > 0) {
    for (const conduit of layout.circuitConduits) {
      drawLiveCircuitConduit(ctx, conduit, toScreen, worldPx, unitY, simTime, beatWave);
    }
  }

  if (layout.gravityWells && layout.gravityWells.length > 0) {
    for (const well of layout.gravityWells) {
      drawPsychonautGravityWell(ctx, well, toScreen, worldPx, unitY, simTime, beatWave);
    }
  }

  for (const ob of layout.obstacles) {
    if (ob.role === 'pit') {
      if (ob.kind === 'gear_crater') {
        drawStandaloneGearCrater(ctx, ob, toScreen, worldPx, unitY, simTime, beatWave);
      } else if (ob.kind === 'dragon_core_pit') {
        drawStandaloneDragonCorePit(ctx, ob, toScreen, worldPx, unitY, simTime, beatWave);
      } else {
        drawStandaloneMriPit(ctx, ob, toScreen, worldPx, unitY, simTime, beatWave);
      }
    }
  }
}

function drawStandaloneRiver(
  ctx: CanvasRenderingContext2D,
  river: RiverZoneSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  if (river.polygon.length < 3) return;
  const pts = river.polygon.map((p) => toScreen(p.x, p.y));

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#566278';
  ctx.lineWidth = Math.max(5.5, river.shoreCurbWidth * worldPx * 1.25);
  ctx.stroke();

  ctx.strokeStyle = '#12151F';
  ctx.lineWidth = Math.max(2.6, river.shoreCurbWidth * worldPx * 0.45);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();

  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y));
  const minX = Math.min(...pts.map((p) => p.x));
  const maxX = Math.max(...pts.map((p) => p.x));

  const riverPat = getPatternForCtx(ctx, 'tex_fk_river', 'runtime');
  if (riverPat) {
    const flowOrigin = toScreen(simTime * 1.25, Math.sin(simTime * 0.4) * 0.25);
    ctx.save();
    ctx.translate(flowOrigin.x, flowOrigin.y);
    ctx.scale(worldPx / 28, unitY / 28);
    ctx.fillStyle = riverPat;
    const invSx = 28 / Math.max(1, worldPx);
    const invSy = 28 / Math.max(1, unitY);
    ctx.fillRect(
      (minX - flowOrigin.x - 12) * invSx,
      (minY - flowOrigin.y - 12) * invSy,
      (maxX - minX + 24) * invSx,
      (maxY - minY + 24) * invSy,
    );
    ctx.restore();
  } else {
    ctx.fillStyle = '#101626';
    ctx.fillRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8);
  }

  ctx.strokeStyle = 'rgba(14, 18, 30, 0.84)';
  ctx.lineWidth = unitY * 1.15;
  ctx.beginPath();
  for (let i = 0; i < Math.ceil(pts.length * 0.5); i += 1) {
    const p = pts[i];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let r = 0; r < 14; r += 1) {
    const t = (simTime * 0.14 + r * 0.071) % 1;
    const rx = -34 + t * 68;
    const waveY = Math.cos((rx / 34) * Math.PI * 0.5) * 4.5 - 1.0 + ((r % 3) - 1) * 1.2;
    const p1 = toScreen(rx - 2.5, waveY);
    const p2 = toScreen(rx + 2.5, waveY + 0.15);
    const alpha = Math.sin(t * Math.PI) * (0.12 + beatWave * 0.06);
    ctx.strokeStyle = `rgba(147, 197, 253, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, worldPx * 0.055);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo((p1.x + p2.x) * 0.5, p1.y - unitY * 0.22, p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.strokeStyle = '#12151F';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws each gnarled, hand-inked Gothic Stone Arch Bridge over Feed King's chaotic river
 * with gently bowed stone approaches, weathered uneven cobble risers, crumbled multi-height
 * stone parapets, comic crosshatching, and foaming moonlit river eddies.
 */
function drawStandaloneBridgeDeck(
  ctx: CanvasRenderingContext2D,
  bridge: BridgeSpanSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
): void {
  const tl = toScreen(bridge.xMin, bridge.yMin);
  const br = toScreen(bridge.xMax, bridge.yMax);
  const bw = br.x - tl.x;
  const bh = br.y - tl.y;
  const midX = (tl.x + br.x) * 0.5;
  const midY = (tl.y + br.y) * 0.5;
  const railW = bridge.leftParapet.halfW * 2 * worldPx;
  const outerL = tl.x - railW;
  const outerR = br.x + railW;
  const outerW = outerR - outerL;
  const archDrop = unitY * 1.15;
  const seed = Math.round(bridge.xMin * 7 + bridge.yMin * 13);
  const waistBow = Math.min(worldPx * 0.34, bw * 0.06);

  // Helper returning gentle arched/bowed X edge at normalized Y t in [0..1]
  const leftEdgeAt = (t: number, inset = 0) =>
    tl.x + inset + Math.sin(t * Math.PI) * waistBow + (hash2D(Math.round(t * 20), seed, 1) - 0.5) * 2.2;
  const rightEdgeAt = (t: number, inset = 0) =>
    br.x - inset - Math.sin(t * Math.PI) * waistBow + (hash2D(Math.round(t * 20), seed, 2) - 0.5) * 2.2;

  ctx.save();

  // 1. Irregular inked cast shadow onto black water beneath the stone bridge arch
  ctx.fillStyle = 'rgba(7, 9, 16, 0.68)';
  ctx.beginPath();
  ctx.ellipse(
    midX + worldPx * 0.28,
    midY + unitY * 0.58,
    outerW * 0.58,
    bh * 0.52,
    0.04,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // 2. Submerged weathered stone arch abutments & piers jutting into river
  for (const pierFrac of [0.24, 0.76]) {
    const py = tl.y + bh * pierFrac;
    for (const side of [-1, 1]) {
      const px = side < 0 ? outerL - worldPx * 0.25 : outerR + worldPx * 0.25;
      ctx.fillStyle = '#313B4F';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - side * worldPx * 0.2, py - unitY * 0.7);
      ctx.lineTo(px + side * worldPx * 0.55, py - unitY * 0.25);
      ctx.lineTo(px + side * worldPx * 0.45, py + unitY * 0.55);
      ctx.lineTo(px - side * worldPx * 0.2, py + unitY * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Walkable hand-inked arched cobblestone bridge deck
  const deckPat = getPatternForCtx(ctx, 'tex_fk_floor', 'runtime');
  const traceDeckPath = (expandPx = 0) => {
    const steps = 10;
    ctx.beginPath();
    ctx.moveTo(leftEdgeAt(0, -expandPx), tl.y);
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      ctx.lineTo(leftEdgeAt(t, -expandPx), tl.y + bh * t);
    }
    traceHandInkedLine(ctx, leftEdgeAt(1, -expandPx), br.y, rightEdgeAt(1, -expandPx), br.y, seed + 4, 2.5, 16);
    for (let i = steps - 1; i >= 0; i -= 1) {
      const t = i / steps;
      ctx.lineTo(rightEdgeAt(t, -expandPx), tl.y + bh * t);
    }
    traceHandInkedLine(ctx, rightEdgeAt(0, -expandPx), tl.y, leftEdgeAt(0, -expandPx), tl.y, seed + 8, 2.5, 16);
    ctx.closePath();
  };

  ctx.save();
  traceDeckPath(2);
  ctx.clip();
  if (deckPat) {
    const patOrigin = toScreen(0, 0);
    const scale = worldPx / CHUNK_PX_PER_UNIT;
    ctx.save();
    ctx.translate(patOrigin.x, patOrigin.y);
    ctx.scale(scale, scale * ISO_PITCH);
    ctx.fillStyle = deckPat;
    ctx.fillRect(
      (tl.x - patOrigin.x) / scale - 10,
      (tl.y - patOrigin.y) / (scale * ISO_PITCH) - 10,
      bw / scale + 20,
      bh / (scale * ISO_PITCH) + 20,
    );
    ctx.restore();
  } else {
    ctx.fillStyle = '#5B677E';
    ctx.fillRect(tl.x - 4, tl.y, bw + 8, bh);
  }

  // Subtle center arch crown highlight & approach shading so bridge reads gently humped in 2.5D
  const crownGrad = ctx.createLinearGradient(0, tl.y, 0, br.y);
  crownGrad.addColorStop(0, 'rgba(12, 16, 28, 0.24)');
  crownGrad.addColorStop(0.45, 'rgba(203, 213, 225, 0.12)');
  crownGrad.addColorStop(0.55, 'rgba(203, 213, 225, 0.1)');
  crownGrad.addColorStop(1, 'rgba(12, 16, 28, 0.28)');
  ctx.fillStyle = crownGrad;
  ctx.fillRect(tl.x - 6, tl.y, bw + 12, bh);

  // Hand-inked uneven weathered stone step risers at North & South approaches
  const stepCount = 3;
  const stepH = unitY * 0.62;
  for (let s = 0; s < stepCount; s += 1) {
    const ny = tl.y + (s + 1) * stepH;
    const sy = br.y - (s + 1) * stepH;
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    traceHandInkedLine(ctx, tl.x, ny, br.x, ny, seed + 20 + s, 2.2, 14, true);
    ctx.stroke();
    ctx.beginPath();
    traceHandInkedLine(ctx, tl.x, sy, br.x, sy, seed + 40 + s, 2.2, 14, true);
    ctx.stroke();

    // Small chipped cobble cracks on bridge surface
    const cx = tl.x + bw * (0.25 + s * 0.26);
    ctx.strokeStyle = 'rgba(9, 9, 13, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, ny - stepH * 0.4);
    ctx.lineTo(cx + 6, ny);
    ctx.moveTo(br.x - (cx - tl.x), sy);
    ctx.lineTo(br.x - (cx - tl.x) - 5, sy + stepH * 0.45);
    ctx.stroke();
  }

  // Mossy tufts tucked along bridge curb edges
  ctx.fillStyle = 'rgba(84, 108, 62, 0.72)';
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 1.3;
  for (let m = 0; m < 4; m += 1) {
    const t = 0.2 + m * 0.2;
    const my = tl.y + bh * t;
    const mx = m % 2 === 0 ? leftEdgeAt(t, 4) : rightEdgeAt(t, 4);
    ctx.beginPath();
    ctx.ellipse(mx, my, worldPx * 0.28, unitY * 0.18, 0.25 * (m - 1), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Heavy #09090D hand-inked curb borders along deck sides
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.4;
  traceDeckPath(0);
  ctx.stroke();

  // 4. Crumbled, Irregular Stone Parapet Walls Spanning Between Corner Gargoyle Posts
  const wallPat = getPatternForCtx(ctx, 'tex_wall_masonry', 'runtime');
  const railHeightPx = unitY * 1.25;
  const railTopY = tl.y + unitY * 0.48 - railHeightPx;
  const railBotY = br.y - unitY * 0.48;
  const railSpanH = Math.max(12, railBotY - railTopY);

  const drawOrganicBridgeParapet = (isLeft: boolean) => {
    const blocks = 6;
    const blockH = railSpanH / blocks;
    const baseSeed = seed + (isLeft ? 101 : 202);
    for (let b = 0; b < blocks; b += 1) {
      const t0 = b / blocks;
      const t1 = (b + 1) / blocks;
      const tm = (t0 + t1) * 0.5;
      const y0 = railTopY + b * blockH;
      const y1 = y0 + blockH;
      // Vary stone block height & chipped width so parapet looks authentically hand-built & ruined
      const crumbleLift = (hash2D(b, baseSeed, 3) - 0.45) * unitY * 0.36;
      const extraW = (hash2D(b, baseSeed, 7) - 0.4) * 3.5;
      const edgeX = isLeft ? leftEdgeAt(tm, 0) - railW : rightEdgeAt(tm, 0);
      const bx0 = edgeX - (isLeft ? extraW : 0);
      const bx1 = edgeX + railW + (isLeft ? 0 : extraW);
      const by0 = y0 + crumbleLift;
      const by1 = y1 + (b < blocks - 1 ? (hash2D(b + 1, baseSeed, 3) - 0.45) * unitY * 0.2 : 0);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      traceHandInkedLine(ctx, bx0, by0, bx1, by0, baseSeed + b * 5, 1.8, 10);
      traceHandInkedLine(ctx, bx1, by0, bx1, by1, baseSeed + b * 5 + 1, 2.0, 12);
      traceHandInkedLine(ctx, bx1, by1, bx0, by1, baseSeed + b * 5 + 2, 1.8, 10);
      traceHandInkedLine(ctx, bx0, by1, bx0, by0, baseSeed + b * 5 + 3, 2.0, 12);
      ctx.closePath();

      ctx.save();
      ctx.clip();
      if (wallPat) {
        const origin = toScreen(0, 0);
        const scale = worldPx / CHUNK_PX_PER_UNIT;
        ctx.save();
        ctx.translate(origin.x, origin.y);
        ctx.scale(scale, scale * ISO_PITCH);
        ctx.fillStyle = wallPat;
        ctx.fillRect(
          (bx0 - origin.x) / scale - 8,
          (by0 - origin.y) / (scale * ISO_PITCH) - 8,
          (bx1 - bx0) / scale + 16,
          (by1 - by0) / (scale * ISO_PITCH) + 16,
        );
        ctx.restore();
      } else {
        ctx.fillStyle = b % 2 === 0 ? '#65728A' : '#58647B';
        ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
      }

      // Comic bevel highlight & crosshatch right shadow
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.fillRect(bx0 + 1, by0 + 1, (bx1 - bx0) * 0.42, by1 - by0 - 2);
      drawComicCrosshatch(ctx, bx0 + (bx1 - bx0) * 0.55, by0, (bx1 - bx0) * 0.45, by1 - by0, 6, 0.34);
      ctx.restore();

      // Heavy #09090D hand-inked comic block outline
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Occasional mossy cap hanging over broken parapet block
      if ((b + (isLeft ? 0 : 1)) % 3 === 1) {
        ctx.fillStyle = '#556B41';
        ctx.strokeStyle = '#09090D';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          (bx0 + bx1) * 0.5,
          by0 + (by1 - by0) * 0.35,
          railW * 0.45,
          unitY * 0.24,
          isLeft ? 0.3 : -0.3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  drawOrganicBridgeParapet(true);
  drawOrganicBridgeParapet(false);

  // 5. Animated moonlit + subtle violet-cyan swirling river eddies lapping the bridge piers
  const foamPulse = 0.55 + 0.45 * Math.sin(simTime * 3.1 + bridge.xMin);
  ctx.strokeStyle = `rgba(186, 230, 253, ${(0.28 * foamPulse).toFixed(2)})`;
  ctx.lineWidth = Math.max(1.5, worldPx * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(outerL - worldPx * 0.45, midY + archDrop - unitY * 0.25);
  ctx.quadraticCurveTo(
    outerL - worldPx * 0.85,
    midY + archDrop + unitY * 0.15,
    outerL - worldPx * 0.2,
    midY + archDrop + unitY * 0.48,
  );
  ctx.moveTo(outerR + worldPx * 0.45, midY + archDrop - unitY * 0.2);
  ctx.quadraticCurveTo(
    outerR + worldPx * 0.85,
    midY + archDrop + unitY * 0.2,
    outerR + worldPx * 0.25,
    midY + archDrop + unitY * 0.52,
  );
  ctx.stroke();

  ctx.restore();
}

function drawStandaloneMriPit(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  const poly = ob.polygon ?? [];
  if (poly.length < 3) return;
  const pts = poly.map((p) => toScreen(p.x, p.y));
  const center = toScreen(ob.x, ob.y);
  const pitSprite = getProp('fateful_mri_pit');

  ctx.save();

  ctx.strokeStyle = 'rgba(18, 21, 31, 0.85)';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const dx = p.x - center.x;
    const dy = p.y - center.y;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + dx * (i % 2 === 0 ? 0.22 : 0.12), p.y + dy * (i % 2 === 0 ? 0.2 : 0.12));
    ctx.stroke();
  }

  if (pitSprite) {
    const drawW = ob.halfW * 2.18 * worldPx;
    const drawH = ob.halfH * 2.22 * unitY;
    ctx.drawImage(pitSprite, center.x - drawW * 0.5, center.y - drawH * 0.52, drawW, drawH);
  }

  const pulse = 0.78 + 0.22 * Math.sin(simTime * 4.4);
  drawCachedGlow(
    ctx,
    'mri_cyan_violet',
    GLOW_MRI_CYAN_VIOLET,
    center.x,
    center.y + unitY * 0.35,
    ob.halfW * worldPx * 0.7,
    ob.halfH * unitY * 0.7,
    0.34 * pulse + beatWave * 0.08,
  );

  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let s = 0; s < 3; s += 1) {
    const wave = Math.sin(simTime * 12.5 + s * 2.1) * Math.cos(simTime * 5.2 + s);
    if (wave > 0.15) {
      const a1 = toScreen(ob.x - 3.0 + s * 1.3, ob.y - 1.1 + s * 0.8);
      const a2 = toScreen(ob.x + 1.8 - s * 0.7, ob.y + 1.3 - s * 0.7);
      const midX = (a1.x + a2.x) * 0.5 + Math.sin(simTime * 29 + s) * worldPx * 0.4;
      const midY = (a1.y + a2.y) * 0.5 + Math.cos(simTime * 24 + s) * unitY * 0.4;
      ctx.strokeStyle =
        s === 2
          ? `rgba(192, 132, 252, ${(wave * 0.7).toFixed(2)})`
          : `rgba(147, 197, 253, ${(wave * 0.74).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.5, worldPx * 0.055);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(midX, midY);
      ctx.lineTo(a2.x, a2.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws a Cursery Rhymez Snapping Wind-Up Gear Crater: splintered gothic floorboards opening onto
 * interlocking spinning brass clockwork cogs and swirling toxic lime mist.
 */
function drawStandaloneGearCrater(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  const poly = ob.polygon ?? [];
  if (poly.length < 3) return;
  const pts = poly.map((p) => toScreen(p.x, p.y));
  const center = toScreen(ob.x, ob.y);
  const rx = ob.halfW * worldPx;
  const ry = ob.halfH * unitY;

  ctx.save();
  // Splintered wood fracture lines radiating from crater rim
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const dx = p.x - center.x;
    const dy = p.y - center.y;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + dx * (i % 2 === 0 ? 0.24 : 0.13), p.y + dy * (i % 2 === 0 ? 0.22 : 0.13));
    ctx.stroke();
  }

  // Deep pit fill clipped to jagged crater polygon
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = '#0A0612';
  ctx.fill();
  ctx.clip();

  // Toxic mist texture glow inside chasm depth
  const mistPat = getPatternForCtx(ctx, 'tex_dh_toxic_mist', 'runtime');
  if (mistPat) {
    ctx.save();
    ctx.globalAlpha = 0.44;
    ctx.translate(center.x - rx, center.y - ry);
    ctx.fillStyle = mistPat;
    ctx.fillRect(0, 0, rx * 2, ry * 2);
    ctx.restore();
  }

  // Interlocking animated brass wind-up gears inside the floor pit
  const drawGear = (gx: number, gy: number, gr: number, teeth: number, rot: number, fill: string) => {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(1, ISO_PITCH);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let t = 0; t < teeth * 2; t += 1) {
      const a = (t / (teeth * 2)) * Math.PI * 2;
      const rad = t % 2 === 0 ? gr : gr * 0.76;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0A0612';
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawGear(center.x - rx * 0.26, center.y + ry * 0.06, rx * 0.42, 10, simTime * 1.15, '#92672A');
  drawGear(center.x + rx * 0.28, center.y - ry * 0.04, rx * 0.32, 8, -simTime * 1.55 + 0.3, '#B48336');
  drawGear(center.x + rx * 0.04, center.y + ry * 0.32, rx * 0.22, 6, simTime * 2.1, '#785020');

  // Inner toxic lime rim shadow & VHS spark flash
  ctx.strokeStyle = `rgba(132, 204, 22, ${(0.38 + beatWave * 0.24).toFixed(2)})`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Heavy hand-inked splintered wood lip around pit border
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.strokeStyle = '#573B28';
  ctx.lineWidth = 4.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a walkable Cursery Rhymez Toxic Nursery Mist Vent grate pulsing lime spores & arcane wisps.
 */
function drawToxicMistVent(
  ctx: CanvasRenderingContext2D,
  vent: MistVentZoneSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  const sp = toScreen(vent.x, vent.y);
  const rx = vent.radius * worldPx;
  const ry = vent.radius * unitY;
  const pulse = 0.8 + 0.2 * Math.sin(simTime * 3.8 + vent.x * 0.3);

  ctx.save();
  // Recessed dark iron nursery grate beneath the swirling mist
  ctx.fillStyle = 'rgba(11, 16, 14, 0.72)';
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(sp.x, sp.y, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Iron grate bars
  ctx.strokeStyle = '#33413B';
  ctx.lineWidth = 2.0;
  for (let b = -2; b <= 2; b += 1) {
    const bx = sp.x + b * rx * 0.18;
    ctx.beginPath();
    ctx.moveTo(bx, sp.y - ry * 0.46);
    ctx.lineTo(bx, sp.y + ry * 0.46);
    ctx.stroke();
  }

  // Swirling toxic lime mist aura & expanding spore ring
  drawCachedGlow(
    ctx,
    'dh_toxic_lime',
    [
      [0, 'rgba(132, 204, 22, 0.68)'],
      [0.52, 'rgba(168, 85, 247, 0.26)'],
      [1, 'rgba(132, 204, 22, 0)'],
    ],
    sp.x,
    sp.y,
    rx * 1.12 * pulse,
    ry * 1.12 * pulse,
    0.42 + beatWave * 0.14,
  );

  // Dashed hand-inked hazard boundary ring so players clearly read kiting zone radius
  ctx.strokeStyle = `rgba(132, 204, 22, ${(0.44 + beatWave * 0.22).toFixed(2)})`;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -simTime * 18;
  ctx.beginPath();
  ctx.ellipse(sp.x, sp.y, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Drifting toxic spore droplets
  for (let p = 0; p < 4; p += 1) {
    const phase = (simTime * 0.55 + p * 0.25 + vent.y * 0.1) % 1;
    const ang = simTime * 1.1 + p * 1.57;
    const px = sp.x + Math.cos(ang) * rx * (0.25 + phase * 0.55);
    const py = sp.y + Math.sin(ang) * ry * 0.45 - phase * unitY * 1.3;
    ctx.fillStyle = `rgba(163, 230, 53, ${(Math.sin(phase * Math.PI) * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.8, worldPx * 0.08 * (1 - phase * 0.4)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws the Steel & Flesh central Molten Dragon-Core Conduit Pit using the bespoke
 * sunken reactor sprite plus crimson-emerald molten dragon embers & VHS lightning arcs.
 */
function drawStandaloneDragonCorePit(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  const poly = ob.polygon ?? [];
  if (poly.length < 3) return;
  const pts = poly.map((p) => toScreen(p.x, p.y));
  const center = toScreen(ob.x, ob.y);
  const pitSprite = getProp('sf_dragon_core_pit');

  ctx.save();
  // Scorched steel radial fracture lines around reactor rim
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const dx = p.x - center.x;
    const dy = p.y - center.y;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + dx * (i % 2 === 0 ? 0.25 : 0.14), p.y + dy * (i % 2 === 0 ? 0.22 : 0.14));
    ctx.stroke();
  }

  if (pitSprite) {
    const drawW = ob.halfW * 2.26 * worldPx;
    const drawH = ob.halfH * 2.34 * unitY;
    ctx.drawImage(pitSprite, center.x - drawW * 0.5, center.y - drawH * 0.52, drawW, drawH);
  } else {
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = '#2A0B0E';
    ctx.fill();
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Pulsing crimson-emerald Dragon-Core glow synced to the 136 BPM track beat
  const pulse = 0.8 + 0.2 * Math.sin(simTime * 5.2);
  drawCachedGlow(
    ctx,
    'sf_dragon_core_glow',
    [
      [0, 'rgba(74, 222, 128, 0.82)'],
      [0.45, 'rgba(239, 68, 68, 0.54)'],
      [0.82, 'rgba(153, 27, 27, 0.18)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ],
    center.x,
    center.y + unitY * 0.15,
    ob.halfW * worldPx * 0.95 * pulse,
    ob.halfH * unitY * 0.92 * pulse,
    0.42 + beatWave * 0.16,
  );

  // Crackling emerald-crimson voltage arcs & rising molten dragon embers
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let s = 0; s < 3; s += 1) {
    const wave = Math.sin(simTime * 13.5 + s * 2.3) * Math.cos(simTime * 5.8 + s);
    if (wave > 0.1) {
      const a1 = toScreen(ob.x - 2.6 + s * 1.1, ob.y - 1.0 + s * 0.7);
      const a2 = toScreen(ob.x + 2.2 - s * 0.8, ob.y + 1.1 - s * 0.6);
      const midX = (a1.x + a2.x) * 0.5 + Math.sin(simTime * 31 + s) * worldPx * 0.42;
      const midY = (a1.y + a2.y) * 0.5 + Math.cos(simTime * 27 + s) * unitY * 0.36;
      ctx.strokeStyle =
        s === 1
          ? `rgba(239, 68, 68, ${(wave * 0.78).toFixed(2)})`
          : `rgba(74, 222, 128, ${(wave * 0.82).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.6, worldPx * 0.06);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(midX, midY);
      ctx.lineTo(a2.x, a2.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws a Tape 04 Live Circuit Conduit voltage strip inlaid into the steel floor grating.
 * Alternates charge/surge live on the 136 BPM rhythm so players can read and kite enemies onto active rails.
 */
function drawLiveCircuitConduit(
  ctx: CanvasRenderingContext2D,
  conduit: CircuitConduitSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  const p1 = toScreen(conduit.x1, conduit.y1);
  const p2 = toScreen(conduit.x2, conduit.y2);
  // 136 BPM = 2.2667 beats/sec; alternate every 4 beats (~1.76s half-cycle) for clear tactical timing
  const beatCycle = Math.floor(simTime * (136 / 60) * 0.25 + conduit.phaseOffset);
  const isLive = beatCycle % 2 === 0;
  const subFrac = (simTime * (136 / 60) * 0.25 + conduit.phaseOffset) % 1;
  const isTelegraph = !isLive && subFrac > 0.72;
  const stripW = conduit.halfWidth * 2 * worldPx * 0.78;

  ctx.save();
  ctx.lineCap = 'butt';
  // Recessed dark steel conduit channel with heavy #09090D border
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = stripW + 6;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  ctx.strokeStyle = isLive ? '#102A1D' : '#141B19';
  ctx.lineWidth = stripW;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Inner conductor copper/emerald rails
  ctx.strokeStyle = isLive
    ? `rgba(74, 222, 128, ${(0.72 + beatWave * 0.26).toFixed(2)})`
    : isTelegraph
      ? `rgba(239, 68, 68, ${(0.5 + beatWave * 0.35).toFixed(2)})`
      : 'rgba(34, 197, 94, 0.22)';
  ctx.lineWidth = Math.max(2.4, stripW * 0.24);
  ctx.setLineDash(isLive ? [] : [14, 10]);
  ctx.lineDashOffset = -simTime * (isLive ? 48 : 18);
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Jagged neon emerald lightning bolt crackling down live conduit
  if (isLive) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(134, 239, 172, ${(0.78 + beatWave * 0.2).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.8, worldPx * 0.07);
    ctx.beginPath();
    const segs = 10;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const jitter =
        i === 0 || i === segs
          ? 0
          : Math.sin(simTime * 36 + i * 3.7 + conduit.phaseOffset) * stripW * 0.34;
      const bx = p1.x + dx * t + nx * jitter;
      const by = p1.y + dy * t + ny * jitter;
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();
  }

  // Riveted end-caps on both ends of the conduit strip
  for (const pt of [p1, p2]) {
    ctx.fillStyle = isLive ? '#22C55E' : isTelegraph ? '#EF4444' : '#33413B';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, stripW * 0.38, Math.max(5, unitY * 0.34), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a Tape 04 Psychonaut Gravity Well: concentric warping emerald cosmic rings
 * slowing & pulling entities slightly inward toward a black-hole eye.
 */
function drawPsychonautGravityWell(
  ctx: CanvasRenderingContext2D,
  well: GravityWellZoneSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
  beatWave: number,
): void {
  const sp = toScreen(well.x, well.y);
  const rx = well.radius * worldPx;
  const ry = well.radius * unitY;
  const pulse = 0.88 + 0.12 * Math.sin(simTime * 4.2 + well.x * 0.25);

  ctx.save();
  // Dark cosmic gravity core eye
  drawCachedGlow(
    ctx,
    'sf_grav_well_emerald',
    [
      [0, 'rgba(3, 12, 8, 0.86)'],
      [0.34, 'rgba(34, 197, 94, 0.44)'],
      [0.72, 'rgba(74, 222, 128, 0.16)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ],
    sp.x,
    sp.y,
    rx * 1.08 * pulse,
    ry * 1.08 * pulse,
    0.72 + beatWave * 0.14,
  );

  // Orbiting concentric neon-emerald frequency warp rings
  for (let r = 0; r < 3; r += 1) {
    const phase = (1 - ((simTime * 0.52 + r * 0.33) % 1));
    const crx = rx * (0.24 + phase * 0.72);
    const cry = ry * (0.24 + phase * 0.72);
    const alpha = Math.sin(phase * Math.PI) * (0.64 + beatWave * 0.2);
    ctx.strokeStyle = `rgba(74, 222, 128, ${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(1.5, worldPx * 0.055);
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, crx, cry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dashed outer gravity boundary ring
  ctx.strokeStyle = `rgba(34, 197, 94, ${(0.5 + beatWave * 0.22).toFixed(2)})`;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = simTime * 22;
  ctx.beginPath();
  ctx.ellipse(sp.x, sp.y, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export interface DecorativeDepthProp {
  kind: 'brazier' | 'crash_cart' | 'sw_arch_doorway' | 'twisted_tree' | 'humpty_arch_doorway';
  x: number;
  y: number;
  phase: number;
  scale?: number;
  flipX?: boolean;
}

const FEED_KING_DECOR_PROPS: ReadonlyArray<DecorativeDepthProp> = [
  { kind: 'brazier', x: -8.2, y: -22.2, phase: 0.0 },
  { kind: 'brazier', x: 8.2, y: -22.2, phase: 1.4 },
  { kind: 'brazier', x: -41.2, y: -4.5, phase: 2.7 },
  { kind: 'brazier', x: 41.2, y: 4.5, phase: 4.1 },
  { kind: 'brazier', x: -7.2, y: 26.8, phase: 5.2 },
  { kind: 'brazier', x: 7.2, y: 26.8, phase: 3.3 },
  // Gnarled bare Sanctuary cliffside trees framing the outer bastions
  { kind: 'twisted_tree', x: -46.2, y: -11.0, phase: 0, scale: 0.96 },
  { kind: 'twisted_tree', x: 46.2, y: -11.0, phase: 0, scale: 0.96, flipX: true },
];

const FATEFUL_DECOR_PROPS: ReadonlyArray<DecorativeDepthProp> = [
  { kind: 'crash_cart', x: -40.5, y: 26.2, phase: 0 },
  { kind: 'crash_cart', x: 40.5, y: 12.6, phase: 0, flipX: true },
  // Orthogonal 0-degree Sanctuary Ward Archway seated flush inside the 8u SW opening
  { kind: 'sw_arch_doorway', x: -29.5, y: 12.5, phase: 0, scale: 1.0 },
];

const DOLLHOUSE_DECOR_PROPS: ReadonlyArray<DecorativeDepthProp> = [
  // Humpty's Cracked Brick Nursery Wall Archway seated cleanly inside the wide West Nursery opening
  { kind: 'humpty_arch_doorway', x: -19.5, y: 0.8, phase: 0, scale: 0.96 },
];

const STEELFLESH_DECOR_PROPS: ReadonlyArray<DecorativeDepthProp> = [];

export function getDecorativeDepthProps(
  layout: HandcraftedLevelLayout,
): ReadonlyArray<DecorativeDepthProp> {
  if (layout.renderMode === 'painted_steel_and_flesh') return STEELFLESH_DECOR_PROPS;
  if (layout.renderMode === 'painted_dollhouse') return DOLLHOUSE_DECOR_PROPS;
  return layout.renderMode === 'painted_clifftop'
    ? FEED_KING_DECOR_PROPS
    : FATEFUL_DECOR_PROPS;
}

export function drawDecorativeDepthProp(
  ctx: CanvasRenderingContext2D,
  prop: DecorativeDepthProp,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  heroPos: { x: number; y: number },
  simTime: number,
): void {
  const unitY = worldPx * ISO_PITCH;
  const sp = toScreen(prop.x, prop.y);
  const sMult = prop.scale ?? 1.0;

  const occludeDist =
    prop.kind === 'sw_arch_doorway' || prop.kind === 'humpty_arch_doorway' ? 3.8 : 2.2;
  const occludeWidth =
    prop.kind === 'sw_arch_doorway' || prop.kind === 'humpty_arch_doorway' ? 5.2 : 1.8;

  const occlude =
    heroPos.y < prop.y &&
    prop.y - heroPos.y < occludeDist &&
    Math.abs(heroPos.x - prop.x) < occludeWidth
      ? 0.5
      : 1.0;

  ctx.save();
  ctx.globalAlpha *= occlude;

  if (prop.kind === 'brazier') {
    const brazierSprite = getProp('fk_brazier');
    if (brazierSprite) {
      const bw = worldPx * 2.15;
      const bh = bw * (brazierSprite.height / Math.max(1, brazierSprite.width));
      ctx.fillStyle = 'rgba(10, 12, 20, 0.52)';
      ctx.beginPath();
      ctx.ellipse(sp.x + worldPx * 0.14, sp.y + unitY * 0.12, bw * 0.36, bw * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(brazierSprite, sp.x - bw * 0.5, sp.y - bh * 0.82, bw, bh);
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let em = 0; em < 3; em += 1) {
      const eLife = (simTime * 0.85 + prop.phase * 0.3 + em * 0.33) % 1;
      const ex = sp.x + Math.sin(simTime * 4 + em * 2 + prop.phase) * worldPx * 0.36;
      const ey = sp.y - unitY * (0.9 + eLife * 2.0);
      const ea = Math.sin(eLife * Math.PI) * 0.82;
      ctx.fillStyle = `rgba(253, 186, 116, ${ea.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1.2, worldPx * 0.052 * (1 - eLife * 0.5)), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'crash_cart') {
    const cartSprite = getProp('fateful_crash_cart');
    if (cartSprite) {
      const cw = worldPx * 2.8;
      const ch = cw * (cartSprite.height / Math.max(1, cartSprite.width));
      ctx.fillStyle = 'rgba(10, 12, 20, 0.48)';
      ctx.beginPath();
      ctx.ellipse(sp.x + worldPx * 0.14, sp.y + unitY * 0.12, cw * 0.42, cw * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(sp.x, sp.y);
      if (prop.flipX) ctx.scale(-1, 1);
      ctx.drawImage(cartSprite, -cw * 0.5, -ch * 0.82, cw, ch);
      ctx.restore();
    }
  } else if (prop.kind === 'sw_arch_doorway') {
    const swArchSprite = getProp('fateful_sw_arch_doorway');
    if (swArchSprite) {
      const aw = worldPx * 9.2 * sMult;
      const ah = aw * (swArchSprite.height / Math.max(1, swArchSprite.width));
      ctx.fillStyle = 'rgba(10, 12, 20, 0.48)';
      ctx.beginPath();
      ctx.ellipse(sp.x + worldPx * 0.16, sp.y + unitY * 0.35, aw * 0.46, unitY * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(swArchSprite, sp.x - aw * 0.5, sp.y - ah * 0.8, aw, ah);
    }
  } else if (prop.kind === 'humpty_arch_doorway') {
    const humptySprite = getProp('dh_humpty_arch');
    if (humptySprite) {
      const aw = worldPx * 7.8 * sMult;
      const ah = aw * (humptySprite.height / Math.max(1, humptySprite.width));
      ctx.fillStyle = 'rgba(10, 8, 18, 0.54)';
      ctx.beginPath();
      ctx.ellipse(sp.x + worldPx * 0.16, sp.y + unitY * 0.3, aw * 0.44, unitY * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(humptySprite, sp.x - aw * 0.5, sp.y - ah * 0.78, aw, ah);
    }
  } else if (prop.kind === 'twisted_tree') {
    const treeSprite = getProp('fk_twisted_tree');
    if (treeSprite) {
      const tw = worldPx * 7.8 * sMult;
      const th = tw * (treeSprite.height / Math.max(1, treeSprite.width));
      ctx.save();
      ctx.translate(sp.x, sp.y);
      if (prop.flipX) ctx.scale(-1, 1);
      ctx.drawImage(treeSprite, -tw * 0.5, -th * 0.86, tw, th);
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Live Sanctuary-calibrated warm lantern light pools, storm window glow, dollhouse moonlit mist & beat-pulses.
 */
export function drawPaintedArenaDynamicOverlay(
  ctx: CanvasRenderingContext2D,
  layout: HandcraftedLevelLayout,
  simTime: number,
  beatWave: number,
  toScreen?: (wx: number, wy: number) => { x: number; y: number },
  worldPx = 38,
): void {
  if (!toScreen) return;
  const unitY = worldPx * ISO_PITCH;
  ctx.save();

  if (layout.renderMode === 'painted_steel_and_flesh') {
    // 1. Beat-synced (136 BPM) emerald circuit floor pulses around Server Monoliths & Psychonaut Console
    const circuitNodes: ReadonlyArray<readonly [number, number, number]> = [
      [-10.8, -7.8, 0.0],
      [10.8, -7.8, 1.5],
      [-10.8, 9.2, 3.0],
      [10.8, 9.2, 4.5],
      [33.0, -0.5, 2.2],
      [-35.2, -6.8, 0.8],
      [0.0, -17.8, 1.1],
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [nx, ny, ph] of circuitNodes) {
      const np = toScreen(nx, ny);
      const flick = 0.82 + 0.18 * Math.sin(simTime * 9.0 + ph);
      drawCachedGlow(
        ctx,
        'sf_emerald_pulse',
        [
          [0, 'rgba(74, 222, 128, 0.68)'],
          [0.5, 'rgba(34, 197, 94, 0.24)'],
          [1, 'rgba(0, 0, 0, 0)'],
        ],
        np.x,
        np.y,
        worldPx * 4.6 * flick,
        unitY * 3.4 * flick,
        0.18 * flick + beatWave * 0.12,
      );
    }

    // 2. Crackling emerald VHS lightning arcs snapping across central Server Monoliths on beat peaks
    if (beatWave > 0.62) {
      const arcPairs: ReadonlyArray<readonly [number, number, number, number]> = [
        [-10.8, -7.8, 10.8, -7.8],
        [-10.8, 9.2, 10.8, 9.2],
        [-10.8, -7.8, 0.0, 0.6],
        [10.8, -7.8, 0.0, 0.6],
      ];
      const idx = Math.floor(simTime * 4.5) % arcPairs.length;
      const [ax1, ay1, ax2, ay2] = arcPairs[idx];
      const s1 = toScreen(ax1, ay1);
      const s2 = toScreen(ax2, ay2);
      ctx.strokeStyle = `rgba(74, 222, 128, ${((beatWave - 0.5) * 0.85).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.5, worldPx * 0.055);
      ctx.beginPath();
      for (let k = 0; k <= 7; k += 1) {
        const t = k / 7;
        const jx = k === 0 || k === 7 ? 0 : Math.sin(simTime * 41 + k * 5.2) * worldPx * 0.32;
        const jy = k === 0 || k === 7 ? 0 : Math.cos(simTime * 37 + k * 4.1) * unitY * 0.28;
        const px = s1.x + (s2.x - s1.x) * t + jx;
        const py = s1.y + (s2.y - s1.y) * t + jy;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // 3. Rising crimson dragon embers drifting upward across the Cyber-Forge Spire
    for (let e = 0; e < 10; e += 1) {
      const life = (simTime * (0.32 + (e % 3) * 0.08) + e * 0.13) % 1;
      const exW = -36 + ((e * 17.3) % 72) + Math.sin(simTime * 1.4 + e) * 2.4;
      const eyW = 20 - life * 40;
      const ep = toScreen(exW, eyW);
      const ea = Math.sin(life * Math.PI) * (0.65 + beatWave * 0.25);
      ctx.fillStyle =
        e % 3 === 0
          ? `rgba(74, 222, 128, ${ea.toFixed(2)})`
          : `rgba(239, 68, 68, ${ea.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, Math.max(1.6, worldPx * 0.062 * (1 - life * 0.35)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (layout.renderMode === 'painted_dollhouse') {
    // 1. Purple moonlight shafts pouring from northern attic windows
    const atticWindows: ReadonlyArray<readonly [number, number]> = [
      [-32.0, -18.5],
      [-21.0, -18.5],
      [21.0, -18.5],
      [33.0, -18.5],
      [-19.5, 0.5],
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [wx, wy] of atticWindows) {
      const sp = toScreen(wx, wy);
      drawCachedGlow(
        ctx,
        'arcane_purple',
        GLOW_ARCANE_PURPLE,
        sp.x,
        sp.y,
        worldPx * 5.2,
        unitY * 3.8,
        0.18 + beatWave * 0.08,
      );
    }

    // 2. Eerie lime & amber lantern glows around the Pumpkin Cages and Music-Box Crib
    const dollGlows: ReadonlyArray<readonly [number, number, number]> = [
      [-24.5, -15.5, 0.4],
      [37.5, 9.0, 2.2],
      [0.0, 0.5, 1.1],
    ];
    for (const [gx, gy, ph] of dollGlows) {
      const gp = toScreen(gx, gy);
      const flick = 0.86 + 0.14 * Math.sin(simTime * 8.4 + ph);
      drawCachedGlow(
        ctx,
        'dh_lime_aura',
        [
          [0, 'rgba(132, 204, 22, 0.62)'],
          [0.5, 'rgba(168, 85, 247, 0.24)'],
          [1, 'rgba(0, 0, 0, 0)'],
        ],
        gp.x,
        gp.y,
        worldPx * 4.5 * flick,
        unitY * 3.6 * flick,
        0.22 * flick + beatWave * 0.06,
      );
    }
    ctx.restore();

    // 3. Sweeping ticking clockwork shadow hand radiating gently from the East Cuckoo Clock Tower
    const clockCenter = toScreen(31.5, -3.5);
    const tickStep = Math.floor(simTime * 2.2) * (Math.PI / 6);
    ctx.save();
    ctx.strokeStyle = 'rgba(9, 9, 13, 0.34)';
    ctx.lineWidth = Math.max(3, worldPx * 0.18);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(clockCenter.x, clockCenter.y);
    ctx.lineTo(
      clockCenter.x + Math.cos(tickStep) * worldPx * 9.5,
      clockCenter.y + Math.sin(tickStep) * unitY * 8.2,
    );
    ctx.stroke();
    ctx.restore();

    // 4. Drifting translucent lime nursery mist tendrils across the floorboards
    ctx.save();
    for (let m = 0; m < 5; m += 1) {
      const driftX = ((simTime * (1.2 + m * 0.25) + m * 21) % 86) - 43;
      const driftY = -14 + m * 8 + Math.sin(simTime * 0.7 + m) * 2.2;
      const mp = toScreen(driftX, driftY);
      drawCachedGlow(
        ctx,
        'dh_mist_cloud',
        [
          [0, 'rgba(132, 204, 22, 0.16)'],
          [0.6, 'rgba(168, 85, 247, 0.08)'],
          [1, 'rgba(0, 0, 0, 0)'],
        ],
        mp.x,
        mp.y,
        worldPx * 6.8,
        unitY * 3.2,
        0.55 + beatWave * 0.16,
      );
    }
    ctx.restore();
  } else if (layout.renderMode === 'painted_clifftop') {
    for (const torch of FEED_KING_DECOR_PROPS) {
      if (torch.kind !== 'brazier') continue;
      const tp = toScreen(torch.x, torch.y);
      const flick =
        0.88 + 0.12 * Math.sin(simTime * 11.4 + torch.phase) * Math.cos(simTime * 6.3 + torch.phase);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const r = worldPx * 4.8 * flick;
      drawCachedGlow(ctx, 'lantern_amber', GLOW_LANTERN_AMBER, tp.x, tp.y, r, r * 0.72, 0.28 * flick);
      ctx.restore();
    }

    const archPos = toScreen(layout.extractionArch.triggerX, layout.extractionArch.triggerY);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawCachedGlow(
      ctx,
      'arcane_purple',
      GLOW_ARCANE_PURPLE,
      archPos.x,
      archPos.y,
      worldPx * 6.0,
      unitY * 4.8,
      0.18 + beatWave * 0.08,
    );
    ctx.restore();
  } else {
    const wallLanterns: ReadonlyArray<readonly [number, number, number]> = [
      [-13.5, -14.9, 0.5],
      [13.5, -14.9, 2.3],
      [-25.5, 12.5, 1.2],
      [18.5, -5.5, 3.6],
      [18.5, 3.5, 4.4],
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [sx, sy, ph] of wallLanterns) {
      const sp = toScreen(sx, sy);
      const flick = 0.88 + 0.12 * Math.sin(simTime * 9.8 + ph) * Math.cos(simTime * 5.1 + ph);
      drawCachedGlow(
        ctx,
        'lantern_amber',
        GLOW_LANTERN_AMBER,
        sp.x,
        sp.y,
        worldPx * 4.4 * flick,
        unitY * 3.5 * flick,
        0.24 * flick,
      );
    }

    const stormShafts: ReadonlyArray<readonly [number, number]> = [
      [-34.0, -18.5],
      [-20.0, -18.5],
      [20.0, -18.5],
      [34.0, -18.5],
      [-29.5, 14.5],
    ];
    for (const [wx, wy] of stormShafts) {
      const sp = toScreen(wx, wy);
      drawCachedGlow(
        ctx,
        'moonlight_slate',
        GLOW_MOONLIGHT_SLATE,
        sp.x,
        sp.y,
        worldPx * 4.8,
        unitY * 3.6,
        0.16 + beatWave * 0.05,
      );
    }
    ctx.restore();

    const rippleCoords: ReadonlyArray<readonly [number, number, number]> = [
      [-28.5, 22.0, 0.0],
      [-26.2, 21.3, 0.35],
      [-14.5, 20.5, 0.65],
      [-31.5, -16.5, 0.2],
      [33.5, -16.5, 0.8],
      [31.5, 7.5, 0.5],
    ];
    for (const [rx, ry, off] of rippleCoords) {
      const rp = toScreen(rx, ry);
      const t = (simTime * 1.35 + off) % 1;
      const rad = (0.22 + t * 0.82) * worldPx;
      ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - t) * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rad, rad * ISO_PITCH * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Whisper-subtle per-tape analog color grade / atmosphere (preserves crisp hand-inked Grim Ink-Comic linework)
  const vhsProfile = getVhsProfileForTrack(layout.trackId);
  const viewW = ctx.canvas.width;
  const viewH = ctx.canvas.height;
  if (viewW > 0 && viewH > 0) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = vhsProfile.tintOverlay;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle analog cassette-accent atmosphere pulse near the arena horizon
    ctx.globalCompositeOperation = 'screen';
    const accentGlowKey = `vhs_tape_grade_${layout.trackId}`;
    drawCachedGlow(
      ctx,
      accentGlowKey,
      [
        [0, `${vhsProfile.cassetteAccent}36`],
        [0.55, `${vhsProfile.rgbSplitSecondary}14`],
        [1, 'rgba(0, 0, 0, 0)'],
      ],
      viewW * 0.5,
      viewH * 0.14,
      viewW * 0.62,
      viewH * 0.34,
      0.16 + beatWave * 0.04,
    );
    ctx.restore();
  }

  ctx.restore();
}

export function getStandaloneObjectDepthY(ob: LevelObstacleSpec): number {
  if (ob.role === 'desk') return ob.y + ob.halfH * 0.45;
  if (ob.role === 'stretcher') return ob.y + 0.35;
  if (ob.role === 'well' || ob.role === 'ruin_pillar') return ob.y + (ob.radius ?? ob.halfH) * 0.45;
  return ob.y + ob.halfH * 0.85;
}

export function drawPaintedDepthObstacle(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  heroPos?: { x: number; y: number },
  simTime = 0,
): void {
  if (ob.role === 'pit' || ob.visualHidden) return;

  const unitY = worldPx * ISO_PITCH;
  const hPx = ob.heightUnits * unitY;

  let occludeFade = 1.0;
  if (
    heroPos &&
    (ob.role === 'wall' || ob.role === 'ruin_pillar') &&
    heroPos.y < ob.y + ob.halfH * 0.5 &&
    ob.y - heroPos.y < ob.heightUnits * 1.35 + 1.8 &&
    Math.abs(heroPos.x - ob.x) < ob.halfW + 1.4
  ) {
    occludeFade = 0.5;
  }

  ctx.save();
  ctx.globalAlpha *= occludeFade;

  if (ob.role === 'desk') {
    drawStandaloneNursesDesk(ctx, ob, toScreen, worldPx, unitY, hPx, simTime);
    ctx.restore();
    return;
  }

  if (ob.role === 'stretcher') {
    drawStandaloneStretcher(ctx, ob, toScreen, worldPx, unitY);
    ctx.restore();
    return;
  }

  if (ob.role === 'well') {
    drawStandaloneStoneWell(ctx, ob, toScreen, worldPx, unitY, hPx);
    ctx.restore();
    return;
  }

  if (ob.role === 'ruin_pillar') {
    drawStandalonePillar(ctx, ob, toScreen, worldPx, unitY, hPx);
    ctx.restore();
    return;
  }

  drawContinuousMasonryWall(ctx, ob, toScreen, worldPx, unitY, hPx, simTime);
  ctx.restore();
}

/**
 * Draws a gnarled, chipped hand-inked Gothic ruin buttress / corner bastion at a wall vertex
 * (replacing sterile smooth geometric cylinders with authentic Grim Ink-Comic masonry).
 */
function drawRoundedCornerPier(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  radiusUnits: number,
  heightPx: number,
  isHospital: boolean,
  hasSconce: boolean,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  simTime: number,
): void {
  const sp = toScreen(wx, wy);
  const seed = Math.round(wx * 19 + wy * 37);
  const hJitter = isHospital ? 1.0 : 0.88 + hash2D(seed, 5, 11) * 0.32;
  const rx = radiusUnits * worldPx * (isHospital ? 1.0 : 1.04 + (hash2D(seed, 2, 3) - 0.5) * 0.16);
  const ry = radiusUnits * unitY * 0.88;
  const pierH = heightPx * hJitter + unitY * 0.24;
  const topY = sp.y - pierH;
  const texKey: SurfaceTexKey = isHospital ? 'tex_wall_masonry_stormy' : 'tex_wall_masonry';
  const wallPat = getPatternForCtx(ctx, texKey, 'runtime');

  // Build chipped 7-sided irregular stone crown ring (no smooth CAD ellipse!)
  const ringPts = (cy: number, scale = 1.0): Array<{ x: number; y: number }> => {
    const out: Array<{ x: number; y: number }> = [];
    const sides = 8;
    for (let i = 0; i < sides; i += 1) {
      const ang = (i / sides) * Math.PI * 2 + 0.18;
      const chip = isHospital
        ? 0.96 + hash2D(seed + i, 13, 1) * 0.08
        : 0.86 + hash2D(seed + i, 17, 4) * 0.26;
      out.push({
        x: sp.x + Math.cos(ang) * rx * scale * chip,
        y: cy + Math.sin(ang) * ry * scale * chip,
      });
    }
    return out;
  };

  const baseRing = ringPts(sp.y, 1.08);
  const topRing = ringPts(topY, 1.02);

  ctx.save();

  // Organic inked contact shadow
  ctx.fillStyle = 'rgba(8, 10, 18, 0.48)';
  ctx.beginPath();
  baseRing.forEach((p, idx) => {
    const sx = p.x + worldPx * 0.18;
    const sy = p.y + unitY * 0.18;
    if (idx === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  ctx.fill();

  // Faceted weathered stone turret drum
  const leftIdx = 4;
  const rightIdx = 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(topRing[leftIdx].x, topRing[leftIdx].y);
  traceHandInkedLine(ctx, topRing[leftIdx].x, topRing[leftIdx].y, baseRing[leftIdx].x, baseRing[leftIdx].y, seed + 1, 2.2, 12);
  for (let i = leftIdx - 1; i >= rightIdx; i -= 1) {
    ctx.lineTo(baseRing[i].x, baseRing[i].y);
  }
  traceHandInkedLine(ctx, baseRing[rightIdx].x, baseRing[rightIdx].y, topRing[rightIdx].x, topRing[rightIdx].y, seed + 2, 2.2, 12);
  ctx.closePath();
  ctx.clip();

  if (wallPat) {
    const patOrigin = toScreen(0, 0);
    const scale = worldPx / (CHUNK_PX_PER_UNIT * 0.9);
    ctx.save();
    ctx.translate(patOrigin.x, patOrigin.y);
    ctx.scale(scale, scale * ISO_PITCH);
    ctx.fillStyle = wallPat;
    ctx.fillRect(
      (sp.x - rx * 1.3 - patOrigin.x) / scale - 8,
      (topY - ry - patOrigin.y) / (scale * ISO_PITCH) - 8,
      (rx * 2.6) / scale + 16,
      (pierH + ry * 2.4) / (scale * ISO_PITCH) + 16,
    );
    ctx.restore();
  } else {
    ctx.fillStyle = isHospital ? '#445066' : '#5F6C82';
    ctx.fillRect(sp.x - rx * 1.3, topY - ry, rx * 2.6, pierH + ry * 2.4);
  }

  // Stark cel-shaded right shadow block + comic crosshatching
  const cylShade = ctx.createLinearGradient(sp.x - rx, 0, sp.x + rx, 0);
  cylShade.addColorStop(0, 'rgba(226, 232, 240, 0.14)');
  cylShade.addColorStop(0.52, 'rgba(15, 23, 42, 0.08)');
  cylShade.addColorStop(1, 'rgba(9, 9, 13, 0.56)');
  ctx.fillStyle = cylShade;
  ctx.fillRect(sp.x - rx * 1.3, topY - ry, rx * 2.6, pierH + ry * 2.4);
  drawComicCrosshatch(ctx, sp.x, topY, rx * 1.3, pierH + ry, 7, 0.32);

  // Horizontal chipped stone course lines + vertical crack
  ctx.strokeStyle = 'rgba(9, 9, 13, 0.72)';
  ctx.lineWidth = 1.6;
  const courses = 3;
  for (let c = 1; c <= courses; c += 1) {
    const cy = topY + (pierH * c) / (courses + 0.4);
    ctx.beginPath();
    traceHandInkedLine(ctx, sp.x - rx * 1.1, cy, sp.x + rx * 1.1, cy + ry * 0.18, seed + c * 9, 2.0, 10, true);
    ctx.stroke();
  }
  ctx.restore();

  // Heavy #09090D hand-inked drum contour
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(topRing[leftIdx].x, topRing[leftIdx].y);
  traceHandInkedLine(ctx, topRing[leftIdx].x, topRing[leftIdx].y, baseRing[leftIdx].x, baseRing[leftIdx].y, seed + 1, 2.2, 12);
  for (let i = leftIdx - 1; i >= rightIdx; i -= 1) {
    ctx.lineTo(baseRing[i].x, baseRing[i].y);
  }
  traceHandInkedLine(ctx, baseRing[rightIdx].x, baseRing[rightIdx].y, topRing[rightIdx].x, topRing[rightIdx].y, seed + 2, 2.2, 12);
  ctx.stroke();

  // Chipped weathered stone capstone polygon
  ctx.fillStyle = isHospital ? '#4F5B73' : '#6D7A92';
  ctx.beginPath();
  topRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Jagged stone fracture across capstone
  ctx.strokeStyle = 'rgba(9, 9, 13, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(topRing[1].x, topRing[1].y);
  ctx.lineTo(sp.x - rx * 0.12, topY + ry * 0.08);
  ctx.lineTo(topRing[5].x, topRing[5].y);
  ctx.stroke();

  // Moss overhang + occasional jagged broken battlement tooth on Feed King bastions
  if (!isHospital) {
    if (hash2D(seed, 31, 7) > 0.35) {
      ctx.fillStyle = '#52683E';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sp.x - rx * 0.24, topY + ry * 0.18, rx * 0.52, ry * 0.38, 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (hash2D(seed, 47, 9) > 0.52) {
      // Broken protruding ruin merlon stone jutting above turret crown
      const mw = rx * 0.58;
      const mh = unitY * 0.65;
      ctx.fillStyle = '#6A778E';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sp.x - mw * 0.5, topY - ry * 0.15);
      ctx.lineTo(sp.x - mw * 0.6, topY - mh);
      ctx.lineTo(sp.x + mw * 0.35, topY - mh * 0.82);
      ctx.lineTo(sp.x + mw * 0.55, topY - ry * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Warm iron wall sconce lantern on interior hospital doorway jambs
  if (hasSconce && isHospital) {
    const sy = topY + pierH * 0.45;
    const flick = 0.85 + 0.15 * Math.sin(simTime * 8.4 + wx + wy);
    ctx.fillStyle = '#1F2433';
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 1.8;
    ctx.fillRect(sp.x - 4, sy - 6, 8, 11);
    ctx.strokeRect(sp.x - 4, sy - 6, 8, 11);
    ctx.fillStyle = `rgba(253, 224, 140, ${(0.92 * flick).toFixed(2)})`;
    ctx.fillRect(sp.x - 2.2, sy - 4, 4.4, 7);
  }

  ctx.restore();
}

/**
 * Renders any wall segment as hand-inked, crumbling Grim Ink-Comic Gothic stone masonry
 * with irregular broken battlement rooflines, chipped ashlar blocks, comic crosshatch
 * shadows, hanging cliff moss, base rubble boulders, and gnarled bastion corner piers.
 */
function drawContinuousMasonryWall(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  hPx: number,
  simTime: number,
): void {
  const pA = ob.wallStart ?? { x: ob.x - ob.halfW, y: ob.y };
  const pB = ob.wallEnd ?? { x: ob.x + ob.halfW, y: ob.y };
  const thickness = ob.wallThickness ?? Math.min(ob.halfW, ob.halfH) * 2;
  const isHospital = ob.wallStyle === 'hospital';
  const isDollhouse = ob.wallStyle === 'dollhouse';
  const isSteelFlesh = ob.wallStyle === 'steel_and_flesh';
  const wallSeed = Math.round(pA.x * 13 + pA.y * 29 + pB.x * 7 + pB.y * 17);

  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (thickness * 0.5);
  const ny = (dx / len) * (thickness * 0.5);

  const gWorld: [LevelPoint, LevelPoint, LevelPoint, LevelPoint] = [
    { x: pA.x + nx, y: pA.y + ny },
    { x: pB.x + nx, y: pB.y + ny },
    { x: pB.x - nx, y: pB.y - ny },
    { x: pA.x - nx, y: pA.y - ny },
  ];

  const gScr = gWorld.map((pt) => toScreen(pt.x, pt.y));
  const tScr = gScr.map((pt) => ({ x: pt.x, y: pt.y - hPx }));

  const texKey: SurfaceTexKey = isSteelFlesh
    ? 'tex_sf_bulkhead_wall'
    : isDollhouse
      ? 'tex_dh_wallpaper_wall'
      : isHospital
        ? 'tex_wall_masonry_stormy'
        : 'tex_wall_masonry';
  const wallPat = getPatternForCtx(ctx, texKey, 'runtime');
  const patOrigin = toScreen(0, 0);
  const texScale = worldPx / (CHUNK_PX_PER_UNIT * 0.92);

  // Build deterministic irregular crumbled skyline heights along wall span
  const spanSegs = Math.max(3, Math.min(12, Math.round(len / 2.6)));
  const crestLift: number[] = [];
  for (let s = 0; s <= spanSegs; s += 1) {
    if (s === 0 || s === spanSegs) {
      crestLift.push(0);
    } else if (isSteelFlesh) {
      // Heavy riveted industrial cyber-forge bulkhead with notched armored steel plates
      crestLift.push(s % 2 === 0 ? -hPx * 0.05 : hPx * 0.04);
    } else if (isHospital) {
      crestLift.push((hash2D(wallSeed, s, 41) - 0.5) * hPx * 0.08);
    } else if (isDollhouse) {
      // Warped antique Victorian wainscoting & peeling cornice trim with cracked gaps
      const roll = hash2D(wallSeed, s, 41);
      crestLift.push(roll < 0.2 ? hPx * 0.14 : (roll - 0.5) * hPx * 0.12);
    } else {
      // Stepped ruined Gothic battlements & collapsed gaps matching gl_sanctuary_clifftop!
      const roll = hash2D(wallSeed, s, 41);
      const lift =
        roll < 0.28
          ? hPx * (0.14 + roll * 0.3) // Crumbled dip where top stone fell away
          : roll > 0.68
            ? -hPx * (0.16 + (roll - 0.68) * 0.42) // Raised jagged merlon tooth
            : (roll - 0.5) * hPx * 0.14;
      crestLift.push(lift);
    }
  }

  ctx.save();

  // 1. Organic ground contact shadow along wall centerline
  const sa = toScreen(pA.x, pA.y);
  const sb = toScreen(pB.x, pB.y);
  ctx.strokeStyle = 'rgba(8, 10, 18, 0.56)';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(8, thickness * worldPx * 1.2);
  ctx.beginPath();
  traceHandInkedLine(ctx, sa.x + worldPx * 0.14, sa.y + unitY * 0.24, sb.x + worldPx * 0.14, sb.y + unitY * 0.24, wallSeed + 3, 2.8, 18, true);
  ctx.stroke();

  // 2. Visible vertical stone masonry side faces (sorted back-to-front by mid ground Y)
  const cxGround = (gScr[0].x + gScr[1].x + gScr[2].x + gScr[3].x) * 0.25;
  const cyGround = (gScr[0].y + gScr[1].y + gScr[2].y + gScr[3].y) * 0.25;

  const faces: Array<{ i0: number; i1: number; midY: number; isSouth: boolean; isLong: boolean }> = [];
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    const mx = (gScr[i].x + gScr[j].x) * 0.5;
    const my = (gScr[i].y + gScr[j].y) * 0.5;
    const outX = mx - cxGround;
    const outY = my - cyGround;
    const isLong = i === 0 || i === 2;
    if (outY > -0.5 || Math.abs(outX) > 0.5) {
      faces.push({ i0: i, i1: j, midY: my, isSouth: outY > 0.1, isLong });
    }
  }
  faces.sort((a, b) => a.midY - b.midY);

  const traceFaceContour = (
    b0: { x: number; y: number },
    b1: { x: number; y: number },
    u0: { x: number; y: number },
    u1: { x: number; y: number },
    isLong: boolean,
    reverseCrest: boolean,
    faceSeed: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(b0.x, b0.y);
    traceHandInkedLine(ctx, b0.x, b0.y, b1.x, b1.y, faceSeed + 1, isHospital ? 1.5 : 3.0, 16);
    traceHandInkedLine(ctx, b1.x, b1.y, u1.x, u1.y, faceSeed + 2, 1.8, 14);
    if (isLong) {
      for (let s = spanSegs - 1; s >= 0; s -= 1) {
        const f = s / spanSegs;
        const liftIdx = reverseCrest ? spanSegs - s : s;
        const px = u0.x + (u1.x - u0.x) * f;
        const py = u0.y + (u1.y - u0.y) * f + crestLift[liftIdx];
        ctx.lineTo(px, py);
      }
    } else {
      traceHandInkedLine(ctx, u1.x, u1.y, u0.x, u0.y, faceSeed + 3, 2.0, 12);
    }
    traceHandInkedLine(ctx, u0.x, u0.y, b0.x, b0.y, faceSeed + 4, 1.8, 14);
    ctx.closePath();
  };

  for (const f of faces) {
    const b0 = gScr[f.i0];
    const b1 = gScr[f.i1];
    const u1 = tScr[f.i1];
    const u0 = tScr[f.i0];
    const faceSpan = Math.hypot(b1.x - b0.x, b1.y - b0.y);
    if (faceSpan < 1) continue;
    const faceSeed = wallSeed + f.i0 * 19;
    const reverseCrest = f.i0 === 2;

    ctx.save();
    traceFaceContour(b0, b1, u0, u1, f.isLong, reverseCrest, faceSeed);
    ctx.clip();

    const minFx = Math.min(b0.x, b1.x, u0.x, u1.x) - 6;
    const maxFx = Math.max(b0.x, b1.x, u0.x, u1.x) + 6;
    const minFy = Math.min(b0.y, b1.y, u0.y, u1.y) - hPx * 0.35;
    const maxFy = Math.max(b0.y, b1.y, u0.y, u1.y) + 6;

    if (wallPat) {
      ctx.save();
      ctx.translate(patOrigin.x, patOrigin.y);
      ctx.scale(texScale, texScale);
      ctx.fillStyle = wallPat;
      ctx.fillRect(
        (minFx - patOrigin.x) / texScale - 8,
        (minFy - patOrigin.y) / texScale - 8,
        (maxFx - minFx) / texScale + 16,
        (maxFy - minFy) / texScale + 16,
      );
      ctx.restore();
    } else {
      ctx.fillStyle = isHospital ? '#46526A' : '#606D84';
      ctx.fill();
    }

    // Cel-shaded directional depth + comic crosshatch shadow along lower wall plinth
    ctx.fillStyle = f.isSouth ? 'rgba(14, 19, 32, 0.16)' : 'rgba(9, 11, 20, 0.42)';
    ctx.fillRect(minFx, minFy, maxFx - minFx, maxFy - minFy);
    drawComicCrosshatch(
      ctx,
      minFx,
      maxFy - hPx * 0.46,
      maxFx - minFx,
      hPx * 0.52,
      f.isSouth ? 9 : 7,
      f.isSouth ? 0.24 : 0.38,
    );

    // Hand-inked Gothic ruin details on Feed King long wall faces (chipped cracks, gothic blind arches, moss drapes)
    if (!isHospital && f.isLong && faceSpan > worldPx * 3.5) {
      const archCount = Math.max(1, Math.floor(len / 7.5));
      for (let a = 0; a < archCount; a += 1) {
        const t = (a + 0.5) / archCount;
        const ax = b0.x + (b1.x - b0.x) * t;
        const ayBot = b0.y + (b1.y - b0.y) * t - hPx * 0.14;
        const aw = Math.min(worldPx * 1.85, (faceSpan / archCount) * 0.46);
        const ah = hPx * 0.52;
        if (hash2D(faceSeed, a, 71) > 0.38) {
          // Pointed recessed Gothic blind-arch niche
          ctx.fillStyle = 'rgba(12, 14, 24, 0.44)';
          ctx.strokeStyle = '#09090D';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(ax - aw * 0.5, ayBot);
          ctx.lineTo(ax - aw * 0.5, ayBot - ah * 0.55);
          ctx.quadraticCurveTo(ax - aw * 0.38, ayBot - ah * 0.92, ax, ayBot - ah);
          ctx.quadraticCurveTo(ax + aw * 0.38, ayBot - ah * 0.92, ax + aw * 0.5, ayBot - ah * 0.55);
          ctx.lineTo(ax + aw * 0.5, ayBot);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Jagged hand-inked stone masonry fracture crack
          ctx.strokeStyle = '#09090D';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(ax - aw * 0.2, ayBot - ah * 1.15);
          ctx.lineTo(ax + aw * 0.08, ayBot - ah * 0.62);
          ctx.lineTo(ax - aw * 0.14, ayBot - ah * 0.22);
          ctx.lineTo(ax + aw * 0.05, ayBot + hPx * 0.08);
          ctx.stroke();
        }
      }
    }

    // Base plinth dark ink skirt along bottom mortar line
    ctx.strokeStyle = 'rgba(9, 9, 13, 0.72)';
    ctx.lineWidth = Math.max(4.5, hPx * 0.2);
    ctx.beginPath();
    traceHandInkedLine(ctx, b0.x, b0.y, b1.x, b1.y, faceSeed + 5, 2.2, 16, true);
    ctx.stroke();

    // Recessed Gothic arched stormlight windows on Faithful's northern walls
    if (ob.wallFeature === 'storm_windows' && f.isSouth && faceSpan > worldPx * 6) {
      const winCount = Math.max(1, Math.floor(len / 9.5));
      const winW = worldPx * 2.1;
      const winH = hPx * 0.56;
      for (let w = 0; w < winCount; w += 1) {
        const t = (w + 0.5) / winCount;
        const wx = b0.x + (b1.x - b0.x) * t;
        const wyBot = b0.y + (b1.y - b0.y) * t - hPx * 0.18;
        const wyTop = wyBot - winH;

        ctx.fillStyle = '#202739';
        ctx.strokeStyle = '#09090D';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(wx - winW * 0.5, wyBot);
        ctx.lineTo(wx - winW * 0.5, wyTop + winH * 0.42);
        ctx.quadraticCurveTo(wx - winW * 0.4, wyTop + winH * 0.08, wx, wyTop);
        ctx.quadraticCurveTo(wx + winW * 0.4, wyTop + winH * 0.08, wx + winW * 0.5, wyTop + winH * 0.42);
        ctx.lineTo(wx + winW * 0.5, wyBot);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const winGrad = ctx.createLinearGradient(0, wyTop, 0, wyBot);
        winGrad.addColorStop(0, 'rgba(125, 211, 252, 0.76)');
        winGrad.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
        ctx.fillStyle = winGrad;
        ctx.beginPath();
        ctx.moveTo(wx - winW * 0.34, wyBot - 3);
        ctx.lineTo(wx - winW * 0.34, wyTop + winH * 0.44);
        ctx.quadraticCurveTo(wx - winW * 0.28, wyTop + winH * 0.16, wx, wyTop + 4);
        ctx.quadraticCurveTo(wx + winW * 0.28, wyTop + winH * 0.16, wx + winW * 0.34, wyTop + winH * 0.44);
        ctx.lineTo(wx + winW * 0.34, wyBot - 3);
        ctx.closePath();
        ctx.fill();

        // Leaded mullion crossbars
        ctx.strokeStyle = '#09090D';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(wx, wyTop + 4);
        ctx.lineTo(wx, wyBot - 3);
        ctx.moveTo(wx - winW * 0.34, wyBot - winH * 0.38);
        ctx.lineTo(wx + winW * 0.34, wyBot - winH * 0.38);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Heavy #09090D hand-inked comic outline around organic stone wall face
    ctx.strokeStyle = '#09090D';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    traceFaceContour(b0, b1, u0, u1, f.isLong, reverseCrest, faceSeed);
    ctx.stroke();
  }

  // 3. Organic Crumbled Stone Coping Cap (matching jagged battlement heights & mossy seams)
  const traceCopingPath = () => {
    ctx.beginPath();
    ctx.moveTo(tScr[0].x, tScr[0].y + crestLift[0]);
    for (let s = 1; s <= spanSegs; s += 1) {
      const f = s / spanSegs;
      const wobble = (hash2D(wallSeed, s, 83) - 0.5) * (isHospital ? 1.4 : 3.2);
      ctx.lineTo(
        tScr[0].x + (tScr[1].x - tScr[0].x) * f + wobble,
        tScr[0].y + (tScr[1].y - tScr[0].y) * f + crestLift[s],
      );
    }
    ctx.lineTo(tScr[2].x, tScr[2].y + crestLift[spanSegs]);
    for (let s = spanSegs - 1; s >= 0; s -= 1) {
      const f = s / spanSegs;
      const wobble = (hash2D(wallSeed, s, 97) - 0.5) * (isHospital ? 1.4 : 3.2);
      ctx.lineTo(
        tScr[3].x + (tScr[2].x - tScr[3].x) * f + wobble,
        tScr[3].y + (tScr[2].y - tScr[3].y) * f + crestLift[s],
      );
    }
    ctx.closePath();
  };

  ctx.save();
  traceCopingPath();
  ctx.clip();

  if (wallPat) {
    ctx.save();
    ctx.translate(patOrigin.x, patOrigin.y);
    ctx.scale(texScale, texScale * ISO_PITCH);
    ctx.fillStyle = wallPat;
    const minTx = Math.min(tScr[0].x, tScr[1].x, tScr[2].x, tScr[3].x) - 8;
    const maxTx = Math.max(tScr[0].x, tScr[1].x, tScr[2].x, tScr[3].x) + 8;
    const minTy = Math.min(tScr[0].y, tScr[1].y, tScr[2].y, tScr[3].y) - hPx * 0.35;
    const maxTy = Math.max(tScr[0].y, tScr[1].y, tScr[2].y, tScr[3].y) + hPx * 0.35;
    ctx.fillRect(
      (minTx - patOrigin.x) / texScale - 8,
      (minTy - patOrigin.y) / (texScale * ISO_PITCH) - 8,
      (maxTx - minTx) / texScale + 16,
      (maxTy - minTy) / (texScale * ISO_PITCH) + 16,
    );
    ctx.restore();
    ctx.fillStyle = isHospital ? 'rgba(92, 108, 138, 0.25)' : 'rgba(130, 148, 178, 0.24)';
    ctx.fill();
  } else {
    ctx.fillStyle = isHospital ? '#4C5870' : '#6A778F';
    ctx.fill();
  }

  // Hand-inked crooked stone coping joints + overhanging olive moss clumps on Feed King
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 1.9;
  for (let s = 1; s < spanSegs; s += 1) {
    const f = s / spanSegs;
    const lift = crestLift[s];
    const sx0 = tScr[0].x + (tScr[1].x - tScr[0].x) * f;
    const sy0 = tScr[0].y + (tScr[1].y - tScr[0].y) * f + lift;
    const sx1 = tScr[3].x + (tScr[2].x - tScr[3].x) * f;
    const sy1 = tScr[3].y + (tScr[2].y - tScr[3].y) * f + lift;
    ctx.beginPath();
    traceHandInkedLine(ctx, sx0, sy0, sx1, sy1, wallSeed + s * 11, 2.0, 10, true);
    ctx.stroke();

    if (!isHospital && hash2D(wallSeed, s, 107) > 0.44) {
      ctx.fillStyle = '#536A40';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        (sx0 + sx1) * 0.5,
        (sy0 + sy1) * 0.5 + 2,
        worldPx * (0.34 + hash2D(wallSeed, s, 113) * 0.22),
        unitY * 0.26,
        (hash2D(wallSeed, s, 127) - 0.5) * 0.8,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Heavy #09090D comic ink border around crumbled coping crown + subtle moonlit edge catchlight
  ctx.strokeStyle = '#09090D';
  ctx.lineWidth = 2.7;
  ctx.lineJoin = 'round';
  traceCopingPath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 228, 244, 0.26)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tScr[3].x, tScr[3].y + crestLift[0] + 1.8);
  for (let s = 1; s <= spanSegs; s += 1) {
    const f = s / spanSegs;
    ctx.lineTo(
      tScr[3].x + (tScr[2].x - tScr[3].x) * f,
      tScr[3].y + (tScr[2].y - tScr[3].y) * f + crestLift[s] + 1.8,
    );
  }
  ctx.stroke();

  // 4. Scattered hand-inked fallen stone rubble clusters along Feed King wall bases (breaks straight floor seam!)
  if (!isHospital && len >= 6) {
    const rubbleCount = Math.min(3, Math.floor(len / 5.5));
    for (let r = 0; r < rubbleCount; r += 1) {
      const f = (r + 0.35 + hash2D(wallSeed, r, 151) * 0.3) / rubbleCount;
      const rx = sa.x + (sb.x - sa.x) * f + (hash2D(wallSeed, r, 157) - 0.5) * worldPx * 0.8;
      const ry = sa.y + (sb.y - sa.y) * f + unitY * (0.55 + hash2D(wallSeed, r, 163) * 0.35);
      const rw = worldPx * (0.28 + hash2D(wallSeed, r, 167) * 0.24);
      const rh = unitY * (0.2 + hash2D(wallSeed, r, 173) * 0.16);
      ctx.fillStyle = '#58647A';
      ctx.strokeStyle = '#09090D';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx - rw, ry + rh * 0.3);
      ctx.lineTo(rx - rw * 0.5, ry - rh);
      ctx.lineTo(rx + rw * 0.65, ry - rh * 0.7);
      ctx.lineTo(rx + rw, ry + rh * 0.45);
      ctx.lineTo(rx - rw * 0.2, ry + rh * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 5. Gnarled Hand-Inked Stone Ruin Buttress Piers at both wall ends
  const pierR = thickness * 0.62;
  const hasSconces = ob.wallFeature === 'sconces';
  drawRoundedCornerPier(ctx, pA.x, pA.y, pierR, hPx, isHospital, hasSconces, toScreen, worldPx, unitY, simTime);
  drawRoundedCornerPier(ctx, pB.x, pB.y, pierR, hPx, isHospital, hasSconces, toScreen, worldPx, unitY, simTime);

  ctx.restore();
}

function drawStandaloneNursesDesk(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  hPx: number,
  simTime: number,
): void {
  const poly = ob.polygon ?? [];
  if (poly.length < 4) return;
  const basePts = poly.map((p) => toScreen(p.x, p.y));
  const center = toScreen(ob.x, ob.y);
  const spriteKey: PropKey =
    ob.spriteKey === 'sf_psychonaut_console'
      ? 'sf_psychonaut_console'
      : ob.spriteKey === 'dh_music_box_crib'
        ? 'dh_music_box_crib'
        : ob.spriteKey === 'dh_cuckoo_clock'
          ? 'dh_cuckoo_clock'
          : 'fateful_desk';
  const deskSprite = getProp(spriteKey);

  ctx.fillStyle = 'rgba(10, 12, 20, 0.56)';
  ctx.beginPath();
  basePts.forEach((p, idx) => {
    const sx = p.x + hPx * 0.34;
    const sy = p.y + hPx * 0.22;
    if (idx === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  ctx.fill();

  if (deskSprite) {
    const scaleW =
      spriteKey === 'sf_psychonaut_console'
        ? 2.35
        : spriteKey === 'dh_cuckoo_clock'
          ? 2.25
          : spriteKey === 'dh_music_box_crib'
            ? 2.18
            : 2.1;
    const drawW = ob.halfW * scaleW * worldPx;
    const drawH = drawW * (deskSprite.height / Math.max(1, deskSprite.width));
    const hoverBob =
      spriteKey === 'sf_psychonaut_console' ? Math.sin(simTime * 3.1) * unitY * 0.22 : 0;
    const anchorFrac =
      spriteKey === 'sf_psychonaut_console'
        ? 0.72
        : spriteKey === 'dh_cuckoo_clock'
          ? 0.72
          : 0.56;
    ctx.drawImage(
      deskSprite,
      center.x - drawW * 0.5,
      center.y - drawH * anchorFrac + hoverBob,
      drawW,
      drawH,
    );

    const pulse = 0.85 + 0.15 * Math.sin(simTime * 5.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (spriteKey === 'sf_psychonaut_console') {
      drawCachedGlow(
        ctx,
        'sf_console_emerald',
        [
          [0, 'rgba(74, 222, 128, 0.88)'],
          [0.48, 'rgba(34, 197, 94, 0.32)'],
          [1, 'rgba(0, 0, 0, 0)'],
        ],
        center.x,
        center.y - drawH * 0.26 + hoverBob,
        worldPx * 4.2 * pulse,
        unitY * 3.2 * pulse,
        0.3 * pulse,
      );
    } else if (spriteKey === 'dh_music_box_crib') {
      drawCachedGlow(
        ctx,
        'arcane_purple',
        GLOW_ARCANE_PURPLE,
        center.x,
        center.y - hPx * 0.22,
        worldPx * 4.4 * pulse,
        unitY * 3.1 * pulse,
        0.24 * pulse,
      );
    } else if (spriteKey === 'dh_cuckoo_clock') {
      drawCachedGlow(
        ctx,
        'dh_clock_red',
        [
          [0, 'rgba(239, 68, 68, 0.85)'],
          [0.5, 'rgba(168, 85, 247, 0.22)'],
          [1, 'rgba(0, 0, 0, 0)'],
        ],
        center.x,
        center.y - drawH * 0.48,
        worldPx * 2.2 * pulse,
        unitY * 1.9 * pulse,
        0.28 * pulse,
      );
    } else {
      // Subtle warm brass oil lamp pools matching Sanctuary lantern lighting
      for (const [dx, dy] of [
        [-3.1, -1.8],
        [3.1, -1.8],
      ]) {
        const mp = toScreen(ob.x + dx, ob.y + dy);
        drawCachedGlow(
          ctx,
          'lantern_amber',
          GLOW_LANTERN_AMBER,
          mp.x,
          mp.y - hPx * 0.55,
          worldPx * 2.2,
          unitY * 1.8,
          0.2 * pulse,
        );
      }
    }
    ctx.restore();
  }
}

function drawStandaloneStretcher(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
): void {
  const sp = toScreen(ob.x, ob.y);
  const wPx = ob.halfW * 2 * worldPx;
  const hPx = ob.halfH * 2 * unitY;
  const isToyBlocks = ob.spriteKey === 'dh_toy_blocks';
  const isArmorBarricade = ob.spriteKey === 'sf_armor_barricade';
  const stretcherSprite = getProp(
    isArmorBarricade
      ? 'sf_armor_barricade'
      : isToyBlocks
        ? 'dh_toy_blocks'
        : 'fateful_stretcher',
  );

  ctx.save();
  ctx.translate(sp.x, sp.y);

  ctx.save();
  if (!isToyBlocks && !isArmorBarricade) ctx.rotate(ob.angleRad ?? -0.45);
  ctx.fillStyle = 'rgba(10, 12, 20, 0.54)';
  ctx.beginPath();
  ctx.ellipse(worldPx * 0.18, unitY * 0.24, wPx * 0.52, hPx * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (stretcherSprite && stretcherSprite.width > 0) {
    if (ob.flipX) ctx.scale(-1, 1);
    const drawW = isArmorBarricade
      ? Math.max(wPx * 1.15, worldPx * 5.2)
      : isToyBlocks
        ? Math.max(wPx * 1.18, worldPx * 4.8)
        : Math.max(wPx * 1.08, worldPx * 4.7);
    const drawH = drawW * (stretcherSprite.height / Math.max(1, stretcherSprite.width));
    ctx.drawImage(
      stretcherSprite,
      -drawW * 0.5,
      -drawH * (isArmorBarricade ? 0.72 : isToyBlocks ? 0.68 : 0.64),
      drawW,
      drawH,
    );
  }

  ctx.restore();
}

function drawStandaloneStoneWell(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  hPx: number,
): void {
  const sp = toScreen(ob.x, ob.y);
  const r = ob.radius ?? 2.75;
  const rx = r * worldPx;
  const ry = r * unitY;
  const isPumpkinCage = ob.spriteKey === 'dh_pumpkin_cage';
  const isContainmentCage = ob.spriteKey === 'sf_containment_cage';
  const isCablePylon = ob.spriteKey === 'sf_cable_pylon';
  const wellSprite = getProp(
    isContainmentCage
      ? 'sf_containment_cage'
      : isCablePylon
        ? 'sf_cable_pylon'
        : isPumpkinCage
          ? 'dh_pumpkin_cage'
          : 'fk_stone_well',
  );

  ctx.fillStyle = 'rgba(10, 12, 20, 0.54)';
  ctx.beginPath();
  ctx.ellipse(sp.x + hPx * 0.34, sp.y + hPx * 0.2, rx * 1.05, ry * 1.02, 0, 0, Math.PI * 2);
  ctx.fill();

  if (wellSprite) {
    const drawW = rx * (isContainmentCage ? 2.25 : isCablePylon ? 2.55 : isPumpkinCage ? 2.45 : 2.18);
    const drawH = drawW * (wellSprite.height / Math.max(1, wellSprite.width));
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (ob.flipX) ctx.scale(-1, 1);
    ctx.drawImage(
      wellSprite,
      -drawW * 0.5,
      -drawH * (isContainmentCage ? 0.76 : isCablePylon ? 0.74 : isPumpkinCage ? 0.78 : 0.72),
      drawW,
      drawH,
    );
    ctx.restore();
  }
}

function drawStandalonePillar(
  ctx: CanvasRenderingContext2D,
  ob: LevelObstacleSpec,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
  unitY: number,
  hPx: number,
): void {
  const sp = toScreen(ob.x, ob.y);
  const isServerMonolith = ob.spriteKey === 'sf_server_monolith';
  const isMarionette = ob.spriteKey === 'dh_marionette_pillar';
  const isBridgePost = ob.id.includes('bridge_pillar');
  const sprite = getProp(
    isServerMonolith
      ? 'sf_server_monolith'
      : isMarionette
        ? 'dh_marionette_pillar'
        : isBridgePost
          ? 'fk_gargoyle_post'
          : 'fk_ruin_pillar',
  );
  const pw = (ob.radius ?? ob.halfW) * 1.85 * worldPx;
  const pd = (ob.radius ?? ob.halfH) * 1.35 * unitY;

  ctx.fillStyle = 'rgba(10, 12, 20, 0.52)';
  ctx.beginPath();
  ctx.ellipse(sp.x + hPx * 0.28, sp.y + hPx * 0.16, pw * 0.58, pd * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprite) {
    const drawW = pw * (isServerMonolith ? 1.88 : isMarionette ? 1.85 : isBridgePost ? 1.48 : 1.34);
    const drawH = drawW * (sprite.height / Math.max(1, sprite.width));
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (ob.flipX) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.84, drawW, drawH);
    ctx.restore();
  }
}

/**
 * World-locked Sanctuary-harmonized Architectural Extraction Portal Renderer
 */
export function drawArchitecturalExtractionPortal(
  ctx: CanvasRenderingContext2D,
  arch: ExtractionArchSpec,
  active: boolean,
  charge: number,
  simTime: number,
  beatWave: number,
  toScreen: (wx: number, wy: number) => { x: number; y: number },
  worldPx: number,
): void {
  const unitY = worldPx * ISO_PITCH;
  const centerBase = toScreen(arch.anchorX, arch.anchorY);
  const openW = arch.apertureW * worldPx;
  const openH = arch.apertureH * unitY * 0.72;
  const leftX = centerBase.x - openW * 0.5;
  const botY = centerBase.y;
  const topY = botY - openH;
  const centerX = centerBase.x;
  const centerY = (topY + botY) * 0.5;

  const isStoneArch = arch.kind === 'stone_arch';
  const isToyboxArch = arch.kind === 'toybox_arch';
  const isBroadcastSpire = arch.kind === 'broadcast_spire';
  const archSprite = getProp(
    isBroadcastSpire
      ? 'sf_broadcast_spire_arch'
      : isToyboxArch
        ? 'dh_toybox_arch'
        : isStoneArch
          ? 'fk_stone_arch'
          : 'fateful_exit_doors',
  );
  const primaryHex = isBroadcastSpire ? '#22C55E' : isToyboxArch ? '#A855F7' : '#C084FC';
  const secondaryHex = isBroadcastSpire ? '#EF4444' : isToyboxArch ? '#84CC16' : '#38BDF8';

  if (archSprite) {
    const frameW = openW * (isBroadcastSpire ? 1.28 : isToyboxArch ? 1.26 : isStoneArch ? 1.24 : 1.22);
    const frameH = frameW * (archSprite.height / Math.max(1, archSprite.width));
    ctx.save();
    ctx.fillStyle = 'rgba(10, 12, 20, 0.54)';
    ctx.beginPath();
    ctx.ellipse(centerX + worldPx * 0.16, botY + unitY * 0.18, frameW * 0.44, unitY * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(archSprite, centerX - frameW * 0.5, botY - frameH * 0.88, frameW, frameH);
    ctx.restore();
  }

  const traceAperturePath = () => {
    const apW = openW * 0.62;
    const apL = centerX - apW * 0.5;
    const apR = centerX + apW * 0.5;
    const apT = botY - openH * 0.82;
    ctx.beginPath();
    if (isStoneArch || isToyboxArch || isBroadcastSpire) {
      const springY = apT + openH * 0.34;
      ctx.moveTo(apL, botY - (isToyboxArch ? openH * 0.16 : 0));
      ctx.lineTo(apL, springY);
      ctx.quadraticCurveTo(apL + apW * 0.06, apT + openH * 0.08, centerX, apT);
      ctx.quadraticCurveTo(apR - apW * 0.06, apT + openH * 0.08, apR, springY);
      ctx.lineTo(apR, botY - (isToyboxArch ? openH * 0.16 : 0));
      ctx.closePath();
    } else {
      ctx.rect(apL, apT, apW, openH * 0.8);
    }
  };

  if (!active) {
    ctx.save();
    drawCachedGlow(
      ctx,
      'arcane_purple',
      GLOW_ARCANE_PURPLE,
      centerX,
      botY - openH * 0.25,
      openW * 0.62,
      openH * 0.52,
      0.16 + beatWave * 0.06,
    );
    ctx.restore();
    return;
  }

  ctx.save();
  const spillW = openW * 1.55;
  const spillH = openH * 0.6;
  drawCachedGlow(
    ctx,
    'portal_spill_purple',
    GLOW_PORTAL_SPILL_PURPLE,
    centerX,
    botY + spillH * 0.24,
    spillW * 0.65,
    spillH * 0.58,
    0.44 + beatWave * 0.14,
  );

  ctx.save();
  traceAperturePath();
  ctx.clip();

  ctx.fillStyle = 'rgba(15, 12, 28, 0.86)';
  ctx.fillRect(leftX, topY, openW, openH);
  const coreR = Math.max(openW, openH) * 0.64;
  drawCachedGlow(ctx, 'portal_core_purple', GLOW_PORTAL_CORE_PURPLE, centerX, centerY, coreR, coreR, 0.94);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.globalCompositeOperation = 'lighter';
  const maxR = Math.max(openW, openH) * 0.44;
  for (let i = 0; i < 4; i += 1) {
    const rot = simTime * (1.8 + i * 0.55) * (i % 2 === 0 ? 1 : -1) + i * 1.4;
    const rx = maxR * (0.28 + i * 0.16);
    const ry = rx * (isStoneArch ? 1.32 : 1.05);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(233, 213, 255, 0.65)' : 'rgba(168, 85, 247, 0.6)';
    ctx.lineWidth = Math.max(1.5, openW * 0.032);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, rot * 0.15, rot, rot + Math.PI * 1.25);
    ctx.stroke();
  }
  ctx.restore();

  traceAperturePath();
  ctx.strokeStyle = 'rgba(233, 213, 255, 0.82)';
  ctx.lineWidth = Math.max(2, openW * 0.034);
  ctx.stroke();
  ctx.restore();

  const trig = toScreen(arch.triggerX, arch.triggerY);
  const padRx = 2.65 * worldPx;
  const padRy = padRx * 0.58;

  ctx.save();
  drawCachedGlow(ctx, 'arcane_purple', GLOW_ARCANE_PURPLE, trig.x, trig.y, padRx, padRy, 0.34 + charge * 0.42);
  ctx.strokeStyle = charge > 0.02 ? '#FEF08A' : primaryHex;
  ctx.lineWidth = charge > 0.02 ? 2.8 : 1.8;
  ctx.setLineDash([9, 6]);
  ctx.lineDashOffset = -simTime * 28;
  ctx.beginPath();
  ctx.ellipse(trig.x, trig.y, padRx * 0.86, padRy * 0.86, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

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

  ctx.font = '700 11px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(4, 3, 10, 0.96)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = charge > 0.01 ? '#FEF08A' : '#F5D0FE';
  ctx.fillText(
    charge > 0.01 ? `EXTRACTING · ${Math.round(charge * 100)}%` : `${arch.label.toUpperCase()} OPEN`,
    trig.x,
    trig.y + padRy + 15,
  );
  ctx.restore();
  ctx.restore();
}

export function isPointInsideAnyBarrier(
  x: number,
  y: number,
  layout: HandcraftedLevelLayout,
): boolean {
  if (!isPointInsidePolygon(x, y, layout.boundaryPolygon)) return true;
  for (const rv of layout.riverZones) {
    if (isPointInsidePolygon(x, y, rv.polygon)) {
      const onBridge = layout.bridgeSpans.some(
        (b) => x >= b.xMin && x <= b.xMax && y >= b.yMin && y <= b.yMax,
      );
      if (!onBridge) return true;
    }
  }
  return false;
}

/**
 * Data-driven Hades Readability Wash + Beat-Synced VHS Horizon Glow + GlitchBorn Weather
 * (100% powered by `BiomeRenderPack` — zero hardcoded per-track switches).
 */
export function drawBiomeReadabilityAndWeather(
  ctx: CanvasRenderingContext2D,
  trackId: string,
  width: number,
  height: number,
  simTime: number,
  beatWave: number,
  beatPulseStrength: number,
): void {
  const pack = getBiomeRenderPack(trackId);
  ctx.save();

  // 1. Hades Readability Wash: calm floor contrast so heavy-ink characters & neon attacks pop
  ctx.fillStyle = pack.floorReadabilityWash;
  ctx.fillRect(0, 0, width, height);

  // 2. Beat-Synced VHS Horizon Glow driven by pack.accentGlowColor + pack.beatPulseAlpha
  const pulseIntensity = Math.max(0.18, beatPulseStrength);
  const pulseAlpha = Math.min(0.14, pack.beatPulseAlpha * (0.45 + 0.55 * beatWave) * pulseIntensity);
  if (pulseAlpha > 0.004) {
    const mistDrift = Math.sin(simTime * 0.42) * 30;
    const pulseR = Math.max(width, height) * 0.58;
    const pulseGrad = ctx.createRadialGradient(
      width * 0.5 + mistDrift,
      height * 0.55,
      pulseR * 0.1,
      width * 0.5 + mistDrift,
      height * 0.55,
      pulseR,
    );
    ctx.globalAlpha = pulseAlpha;
    pulseGrad.addColorStop(0, pack.accentGlowColor);
    pulseGrad.addColorStop(0.65, pack.glitchAccentColor);
    pulseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pulseGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }

  // 3. Data-Driven GlitchBorn Weather Preset
  const count = pack.weatherCount;
  if (pack.weatherKind === 'storm_rain') {
    const flicker = Math.sin(simTime * 19.3) * Math.sin(simTime * 7.1) > 0.87 ? 0.036 : 0;
    if (flicker > 0) {
      ctx.fillStyle = `rgba(186, 230, 253, ${flicker})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.strokeStyle = pack.weatherPrimary;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const seed = i * 137.5;
      const rx = ((seed * 19.3 + simTime * 115) % (width + 120)) - 60;
      const ry = ((seed * 27.1 + simTime * 470) % (height + 90)) - 45;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();
  } else if (pack.weatherKind === 'ash_embers') {
    for (let i = 0; i < count; i += 1) {
      const seed = i * 97.3;
      const px = ((seed * 31.7 + Math.sin(simTime * 0.9 + i) * 26 + simTime * 14) % (width + 40)) - 20;
      const py = height - (((seed * 41.1 + simTime * (26 + (i % 4) * 9)) % (height + 40)) - 20);
      const rad = 1.4 + (i % 3) * 0.7;
      ctx.globalAlpha = 0.28 + 0.34 * Math.sin(simTime * 3.2 + i);
      ctx.fillStyle = i % 3 === 0 ? pack.weatherSecondary : pack.weatherPrimary;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pack.weatherKind === 'nursery_mist') {
    for (let i = 0; i < count; i += 1) {
      const seed = i * 113.1;
      const mx = ((seed * 29.1 + simTime * (12 + (i % 3) * 6)) % (width + 160)) - 80;
      const my = ((seed * 19.7 + Math.sin(simTime * 0.65 + i) * 18) % height + height) % height;
      const rx = 44 + (i % 4) * 18;
      const ry = rx * 0.42;
      ctx.globalAlpha = 0.36 + 0.2 * Math.sin(simTime * 1.4 + i);
      ctx.fillStyle = i % 2 === 0 ? pack.weatherPrimary : pack.weatherSecondary;
      ctx.beginPath();
      ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pack.weatherKind === 'emerald_lightning') {
    // Rising forge embers & crackling neon-emerald static sparks
    for (let i = 0; i < count; i += 1) {
      const seed = i * 83.7;
      const sx = ((seed * 37.3 + Math.sin(simTime * 1.8 + i) * 18) % (width + 40)) - 20;
      const sy = height - (((seed * 29.9 + simTime * (34 + (i % 4) * 12)) % (height + 40)) - 20);
      const isCrimson = i % 3 === 0;
      ctx.globalAlpha = 0.34 + 0.36 * Math.abs(Math.sin(simTime * 5.2 + i));
      ctx.fillStyle = isCrimson ? pack.weatherSecondary : pack.weatherPrimary;
      if (i % 5 === 0) {
        ctx.fillRect(sx, sy, 8, 1.5);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5 + (i % 2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (beatWave > 0.94 && Math.sin(simTime * 23.1) > 0.78) {
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = pack.weatherPrimary;
      ctx.fillRect(0, 0, width, height);
    }
  }

  ctx.restore();
}

/**
 * Data-driven Darkest Dungeon Heavy-Ink Outer Vignette
 * Keeps the central combat arena 100% legible while grounding edges in deep #09090D shadow.
 */
export function drawBiomeInkVignette(
  ctx: CanvasRenderingContext2D,
  trackId: string,
  width: number,
  height: number,
): void {
  const pack = getBiomeRenderPack(trackId);
  ctx.save();
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.35,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78,
  );
  vig.addColorStop(0, 'rgba(9, 9, 13, 0)');
  vig.addColorStop(0.7, `rgba(9, 9, 13, ${(pack.inkVignetteStrength * 0.36).toFixed(3)})`);
  ctx.globalAlpha = pack.inkVignetteStrength;
  vig.addColorStop(1, pack.inkVignetteColor);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
