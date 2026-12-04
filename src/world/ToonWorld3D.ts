import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import floorStoneUrl from '../assets/art/arena_feed_king_floor_v2.jpg';
import t1TerrainSheetUrl from '../assets/art/t1_feed_king_terrain_v2.jpg';
import { SpriteKey } from '../core/SpriteAtlas';
import {
  AbyssMonolithSpec,
  ArcanePulseTrapSpec,
  BridgeSpanSpec,
  ChokeGateSpec,
  ElevationZoneSpec,
  EmberGrateSpec,
  GlitchFissureSpec,
  GothicSetpieceSpec,
  HandcraftedLevelLayout,
  LevelObstacleSpec,
  LevelPoint,
  MistVentZoneSpec,
  RibArchSpec,
  StairRampSpec,
  getElevationAtWorld,
  getLevelLayout,
  getRampHalfWidthAtT,
  getStairRampAtWorld,
  getTrackCombatMeta,
  isPointInsidePolygon,
} from '../data/levelLayouts';
import { CharacterRig, createCharacterRig } from './CharacterRigs3D';
import { CombatVfx3D, VfxRenderDescriptor } from './CombatVfx3D';

export interface RenderUnit {
  id: number;
  x: number;
  y?: number;
  z: number;
  spriteKey: SpriteKey;
  facingYaw: number;
  speedNorm: number;
  attackAnim: number;
  hitFlash: number;
  slowActive: boolean;
}

interface BrazierGlow {
  glowMesh: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  flame: THREE.Mesh;
  phase: number;
}

interface EmberGrateVisual {
  coreMat: THREE.MeshBasicMaterial;
  flareMesh: THREE.Mesh;
  flareMat: THREE.MeshBasicMaterial;
  cycleSec: number;
  phaseOffset: number;
}

interface ArcaneTrapVisual {
  waveMesh: THREE.Mesh;
  waveMat: THREE.MeshBasicMaterial;
  crystalMesh: THREE.Mesh;
  crystalBaseY: number;
  periodBeats: number;
  phaseOffset: number;
  radius: number;
}

const INK_HEX = 0x09090d;

interface BiomeThemePalette {
  bgHex: number;
  bgClimaxHex: number;
  fogHex: number;
  cliffHex: number;
  trimHex: number;
  wireAccent: number;
  secondaryAccent: number;
  floorTint: number;
  waterColor: number;
}

const BIOME_PALETTES: Record<string, BiomeThemePalette> = {
  track_01_feed_king: {
    bgHex: 0x130e24,
    bgClimaxHex: 0x2b0c36,
    fogHex: 0x17102c,
    cliffHex: 0x2f354d,
    trimHex: 0x727e9c,
    wireAccent: 0xb347ff,
    secondaryAccent: 0x22e5ff,
    floorTint: 0xd4daf0,
    waterColor: 0x0b1122,
  },
  track_02_fateful: {
    bgHex: 0x0d1624,
    bgClimaxHex: 0x241028,
    fogHex: 0x101c2e,
    cliffHex: 0x2b394e,
    trimHex: 0x6b829e,
    wireAccent: 0x38bdf8,
    secondaryAccent: 0xf43f5e,
    floorTint: 0xc2d8ec,
    waterColor: 0x0c1a2e,
  },
  track_03_cursery_rhymez: {
    bgHex: 0x180f26,
    bgClimaxHex: 0x2a1438,
    fogHex: 0x1c122e,
    cliffHex: 0x3c2c4a,
    trimHex: 0x826c94,
    wireAccent: 0xa855f7,
    secondaryAccent: 0x84cc16,
    floorTint: 0xd9cceb,
    waterColor: 0x140d24,
  },
  track_04_steel_and_flesh: {
    bgHex: 0x0d1a16,
    bgClimaxHex: 0x2b1215,
    fogHex: 0x10211b,
    cliffHex: 0x263532,
    trimHex: 0x5c756d,
    wireAccent: 0x22c55e,
    secondaryAccent: 0xf59e0b,
    floorTint: 0xc5dfd6,
    waterColor: 0x1c1208,
  },
};

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /SwiftShader|llvmpipe|Software|Basic Render Driver/i.test(name);
  } catch {
    return false;
  }
}

function createToonGradientMap(): THREE.DataTexture {
  const bands = new Uint8Array([95, 95, 95, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

// Module-scoped painted terrain texture cache (built once at 512x512, never disposed on biome switches)
interface PaintedTerrainCache {
  floorDiffuse: THREE.CanvasTexture;
  bridgeDiffuse: THREE.CanvasTexture;
  trimDiffuse: THREE.CanvasTexture;
}

let paintedTerrainCache: PaintedTerrainCache | null = null;
let paintedTerrainLoading = false;
const paintedTerrainWaiters: Array<(cache: PaintedTerrainCache) => void> = [];

function createPaintedQuadTexture(
  img: HTMLImageElement,
  quad: 0 | 1 | 2 | 3,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const hw = (img.naturalWidth || 512) * 0.5;
  const hh = (img.naturalHeight || 512) * 0.5;
  const padX = hw * 0.018;
  const padY = hh * 0.018;
  const sx = (quad % 2 === 1 ? hw : 0) + padX;
  const sy = (quad >= 2 ? hh : 0) + padY;
  ctx.drawImage(img, sx, sy, hw - padX * 2, hh - padY * 2, 0, 0, size, size);

  // Layer 4x sculpted gothic stonework chisel veins & organic basalt grain over painted plate
  ctx.save();
  ctx.strokeStyle = 'rgba(9, 9, 13, 0.24)';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 42; i += 1) {
    const gx = ((i * 197 + quad * 83) % 960) + 32;
    const gy = ((i * 313 + quad * 127) % 960) + 32;
    const len = 44 + (i % 5) * 26;
    const ang = ((i * 47) % 360) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(
      gx + Math.cos(ang + 0.35) * len * 0.5,
      gy + Math.sin(ang + 0.35) * len * 0.5,
      gx + Math.cos(ang) * len,
      gy + Math.sin(ang) * len,
    );
    ctx.stroke();
  }
  // Subtle specular moonlight highlights along stone bevel edges
  ctx.strokeStyle = 'rgba(196, 212, 255, 0.11)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 28; i += 1) {
    const gx = ((i * 251 + quad * 61) % 940) + 42;
    const gy = ((i * 179 + quad * 97) % 940) + 42;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 34 + (i % 4) * 14, gy - 12 + (i % 3) * 10);
    ctx.stroke();
  }
  ctx.restore();

  const diffuse = new THREE.CanvasTexture(c);
  diffuse.wrapS = THREE.RepeatWrapping;
  diffuse.wrapT = THREE.RepeatWrapping;
  diffuse.repeat.set(repeatX, repeatY);
  diffuse.anisotropy = 8;
  diffuse.colorSpace = THREE.SRGBColorSpace;
  return diffuse;
}

function loadCachedPaintedTerrainTextures(cb: (cache: PaintedTerrainCache) => void): void {
  if (paintedTerrainCache) {
    cb(paintedTerrainCache);
    return;
  }
  paintedTerrainWaiters.push(cb);
  if (paintedTerrainLoading) return;
  paintedTerrainLoading = true;

  const terrainImg = new Image();
  terrainImg.onload = () => {
    paintedTerrainCache = {
      floorDiffuse: createPaintedQuadTexture(terrainImg, 0, 0.08, 0.08),
      bridgeDiffuse: createPaintedQuadTexture(terrainImg, 2, 2.2, 1.0),
      trimDiffuse: createPaintedQuadTexture(terrainImg, 1, 1.8, 1.8),
    };
    paintedTerrainLoading = false;
    const waiters = paintedTerrainWaiters.splice(0, paintedTerrainWaiters.length);
    for (const fn of waiters) fn(paintedTerrainCache);
  };
  terrainImg.onerror = () => {
    paintedTerrainLoading = false;
    paintedTerrainWaiters.length = 0;
  };
  terrainImg.src = t1TerrainSheetUrl;
}

// Module-scoped 256x256 glowing rune decal cache (shared across tracks, never disposed on clearWorld)
const zoneDecalCache = new Map<string, THREE.CanvasTexture>();

function getCachedZoneDecalTexture(
  primaryHex: number,
  ringHex: number,
  spokeCount = 8,
): THREE.CanvasTexture {
  const key = `${primaryHex}_${ringHex}_${spokeCount}`;
  const existing = zoneDecalCache.get(key);
  if (existing) return existing;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const pStr = `#${primaryHex.toString(16).padStart(6, '0')}`;
  const rStr = `#${ringHex.toString(16).padStart(6, '0')}`;

  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 124);
  grad.addColorStop(0, `${pStr}58`);
  grad.addColorStop(0.55, `${rStr}26`);
  grad.addColorStop(1, '#00000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = `${rStr}88`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 103, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${pStr}66`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 76, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < spokeCount; i += 1) {
    const a = (i / spokeCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72);
    ctx.lineTo(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  zoneDecalCache.set(key, tex);
  return tex;
}

// Module-scoped soft radial additive glow halo texture for braziers & well
let cachedSoftGlowTex: THREE.CanvasTexture | null = null;
function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedSoftGlowTex) return cachedSoftGlowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.48)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSoftGlowTex = tex;
  return tex;
}

function createLiquidTexture(accentHex: number, highDetail = false): THREE.CanvasTexture {
  const size = highDetail ? 1024 : 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, size, size);
  bgGrad.addColorStop(0, '#091020');
  bgGrad.addColorStop(0.5, '#0f1c36');
  bgGrad.addColorStop(1, '#0a1224');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;
  const streamCount = highDetail ? 140 : 64;
  for (let i = 0; i < streamCount; i += 1) {
    const x = ((i * 137) % (size - 40)) + 20;
    const y = (i * 193) % size;
    const segH = highDetail ? 96 : 62;
    ctx.strokeStyle =
      i % 5 === 0
        ? 'rgba(224, 248, 255, 0.52)'
        : i % 2 === 0
          ? `${hexStr}82`
          : '#b347ff66';
    ctx.lineWidth = i % 5 === 0 ? 4.4 : highDetail ? 3.8 : 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 34, y + segH * 0.3, x - 34, y + segH * 0.65, x + 8, y + segH);
    ctx.stroke();
  }

  if (highDetail) {
    // Rushing whitewater rapids chevrons & foaming vortex eddies
    for (let i = 0; i < 68; i += 1) {
      const rx = ((i * 223) % (size - 64)) + 32;
      const ry = ((i * 157) % (size - 64)) + 32;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(240, 252, 255, 0.64)' : `${hexStr}55`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rx - 18, ry - 12);
      ctx.quadraticCurveTo(rx, ry + 14, rx + 18, ry - 12);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(highDetail ? 0.055 : 0.065, highDetail ? 0.055 : 0.065);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShoreFoamTexture(accentHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;

  // Cross-channel gradient: bright frothy crest at outer bank (y=0), dissolving into water (y=128)
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, 'rgba(235, 252, 255, 0.92)');
  g.addColorStop(0.28, `${hexStr}99`);
  g.addColorStop(0.68, `${hexStr}32`);
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  // Scalloped bubbly whitewater foam scallops repeating seamlessly horizontally
  ctx.fillStyle = 'rgba(248, 254, 255, 0.85)';
  for (let i = 0; i < 48; i += 1) {
    const fx = (i / 48) * 512;
    const fy = 10 + Math.sin(i * 1.7) * 14 + (i % 3) * 8;
    const fr = 6 + (i % 4) * 4.5;
    ctx.beginPath();
    ctx.ellipse(fx, fy, fr * 1.6, fr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a 2D Shape for ExtrudeGeometry rotated by +Math.PI/2 around X:
 * rotateX(+PI/2) maps (x, y, z) -> (x, -z, +y), so passing (p.x, +p.y) places
 * the extruded geometry at exact world (p.x, topY .. topY-depth, p.y) with +Y top normal.
 */
function makeExtrudeDownShape(pts: LevelPoint[], holes?: LevelPoint[][]): THREE.Shape {
  const outerVecs = pts.map((p) => new THREE.Vector2(p.x, p.y));
  const outerIsCw = THREE.ShapeUtils.isClockWise(outerVecs);
  const shape = new THREE.Shape(outerVecs);
  if (holes && holes.length > 0) {
    for (const hPts of holes) {
      if (hPts.length < 3) continue;
      const holeVecs = hPts.map((p) => new THREE.Vector2(p.x, p.y));
      // Enforce opposite winding for holes so ExtrudeGeometry triangulation is always clean
      if (THREE.ShapeUtils.isClockWise(holeVecs) === outerIsCw) {
        holeVecs.reverse();
      }
      shape.holes.push(new THREE.Path(holeVecs));
    }
  }
  return shape;
}

/**
 * Builds a 2D Shape for flat ShapeGeometry rotated by -Math.PI/2 around X:
 * rotateX(-PI/2) maps (x, y, 0) -> (x, 0, -y) and normal (0, 0, +1) -> (0, +1, 0),
 * so passing (p.x, -p.y) places an upward-facing surface at exact world (p.x, Y, p.y).
 */
function makeFlatUpShape(pts: LevelPoint[]): THREE.Shape {
  const vecs = pts.map((p) => new THREE.Vector2(p.x, -p.y));
  return new THREE.Shape(vecs);
}

// Helper to compose a local/world transform matrix cleanly
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();

function composeMat4(
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
  parent?: THREE.Matrix4,
): THREE.Matrix4 {
  _pos.set(x, y, z);
  _euler.set(rx, ry, rz, 'XYZ');
  _quat.setFromEuler(_euler);
  _scale.set(sx, sy, sz);
  const m = new THREE.Matrix4().compose(_pos, _quat, _scale);
  if (parent) m.premultiply(parent);
  return m;
}

const INK_SCALE_MAT = new THREE.Matrix4().makeScale(1.003, 1.003, 1.003);
const ACCENT_SCALE_MAT = new THREE.Matrix4().makeScale(1.006, 1.006, 1.006);

interface BatchBucket {
  mat: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  geoms: THREE.BufferGeometry[];
}

interface BatchAddOptions {
  castShadow?: boolean;
  receiveShadow?: boolean;
  ink?: boolean;
  inkThreshold?: number;
  accentHex?: number;
}

/**
 * Merges hundreds of static 4x-detail architectural meshes and comic ink/accent
 * outlines into ~15-20 batched WebGL draw calls with zero loss of polygon detail.
 */
class StaticWorldBatcher {
  private buckets = new Map<string, BatchBucket>();
  private inkPositions: number[] = [];
  private accentPositions = new Map<number, number[]>();
  private edgesCache = new Map<THREE.BufferGeometry, Map<number, Float32Array>>();
  private tmpMat = new THREE.Matrix4();
  private tmpVec = new THREE.Vector3();

  private getEdgeArray(rawGeom: THREE.BufferGeometry, threshold: number): Float32Array {
    let byThresh = this.edgesCache.get(rawGeom);
    if (!byThresh) {
      byThresh = new Map<number, Float32Array>();
      this.edgesCache.set(rawGeom, byThresh);
    }
    let arr = byThresh.get(threshold);
    if (!arr) {
      const edges = new THREE.EdgesGeometry(rawGeom, threshold);
      const pos = edges.getAttribute('position') as THREE.BufferAttribute | undefined;
      arr = pos ? new Float32Array(pos.array as Float32Array) : new Float32Array(0);
      edges.dispose();
      byThresh.set(threshold, arr);
    }
    return arr;
  }

  public addEdgesOnly(
    rawGeom: THREE.BufferGeometry,
    matrix: THREE.Matrix4,
    accentHex?: number,
    inkThreshold = 18,
  ): void {
    const arr = this.getEdgeArray(rawGeom, inkThreshold);
    if (arr.length === 0) return;

    this.tmpMat.multiplyMatrices(matrix, INK_SCALE_MAT);
    for (let i = 0; i < arr.length; i += 3) {
      this.tmpVec.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(this.tmpMat);
      this.inkPositions.push(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
    }

    if (accentHex !== undefined) {
      let accentArr = this.accentPositions.get(accentHex);
      if (!accentArr) {
        accentArr = [];
        this.accentPositions.set(accentHex, accentArr);
      }
      this.tmpMat.multiplyMatrices(matrix, ACCENT_SCALE_MAT);
      for (let i = 0; i < arr.length; i += 3) {
        this.tmpVec.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(this.tmpMat);
        accentArr.push(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
      }
    }
  }

  public add(
    rawGeom: THREE.BufferGeometry,
    mat: THREE.Material,
    matrix: THREE.Matrix4,
    opts: BatchAddOptions = {},
  ): void {
    const castShadow = Boolean(opts.castShadow);
    const receiveShadow = Boolean(opts.receiveShadow);
    const key = `${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { mat, castShadow, receiveShadow, geoms: [] };
      this.buckets.set(key, bucket);
    }

    // Normalize geometry to non-indexed with exact { position, normal, uv } attributes
    const g = rawGeom.index ? rawGeom.toNonIndexed() : rawGeom.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attrName of Object.keys(g.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        g.deleteAttribute(attrName);
      }
    }
    g.applyMatrix4(matrix);
    bucket.geoms.push(g);

    if (opts.ink !== false) {
      this.addEdgesOnly(rawGeom, matrix, opts.accentHex, opts.inkThreshold ?? 18);
    }
  }

  public flush(
    worldGroup: THREE.Group,
    disposables: {
      geoms: THREE.BufferGeometry[];
      mats: THREE.Material[];
    },
    outAccentLines?: THREE.LineSegments[],
  ): void {
    for (const bucket of this.buckets.values()) {
      if (bucket.geoms.length === 0) continue;
      const merged = mergeGeometries(bucket.geoms, false);
      for (const g of bucket.geoms) g.dispose();
      bucket.geoms.length = 0;
      if (!merged) continue;
      disposables.geoms.push(merged);
      const mesh = new THREE.Mesh(merged, bucket.mat);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      worldGroup.add(mesh);
    }

    if (this.inkPositions.length > 0) {
      const inkGeom = new THREE.BufferGeometry();
      inkGeom.setAttribute('position', new THREE.Float32BufferAttribute(this.inkPositions, 3));
      const inkMat = new THREE.LineBasicMaterial({ color: INK_HEX });
      disposables.geoms.push(inkGeom);
      disposables.mats.push(inkMat);
      worldGroup.add(new THREE.LineSegments(inkGeom, inkMat));
    }

    for (const [hex, positions] of this.accentPositions.entries()) {
      if (positions.length === 0) continue;
      const aGeom = new THREE.BufferGeometry();
      aGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const aMat = new THREE.LineBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.5,
      });
      disposables.geoms.push(aGeom);
      disposables.mats.push(aMat);
      const lineSegs = new THREE.LineSegments(aGeom, aMat);
      worldGroup.add(lineSegs);
      if (outAccentLines) outAccentLines.push(lineSegs);
    }

    this.buckets.clear();
    this.edgesCache.clear();
    this.inkPositions.length = 0;
    this.accentPositions.clear();
  }
}

export class ToonWorld3D {
  private hostEl: HTMLElement | null = null;
  private ownsCanvas = false;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl = false;
  private contextLost = false;
  private contextLossTimer: number | null = null;
  private onFatalError?: (msg: string) => void;
  private disposed = false;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.5, 340);
  private worldGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();

  private bgColor = new THREE.Color(0x130e24);
  private fog = new THREE.FogExp2(0x17102c, 0.0024);
  private tmpColor = new THREE.Color();
  private climaxColor = new THREE.Color();
  private activePalette: BiomeThemePalette = BIOME_PALETTES.track_01_feed_king;
  private activeTrackId = '';

  private toonGrad!: THREE.DataTexture;
  private dirLight!: THREE.DirectionalLight;
  private riverTex: THREE.CanvasTexture | null = null;
  private foamTex: THREE.CanvasTexture | null = null;
  private portalSwirl: THREE.Mesh | null = null;
  private shrineCrystal: THREE.Mesh | null = null;
  private shrineBaseY = 2.65;
  private shrineLight: THREE.PointLight | null = null;
  private animatedSpinners: THREE.Mesh[] = [];
  private braziers: BrazierGlow[] = [];
  private emberGrateVisuals: EmberGrateVisual[] = [];
  private arcaneTrapVisuals: ArcaneTrapVisual[] = [];
  private emberPoints: THREE.Points | null = null;
  private emberTotalCount = 0;
  private accentLines: THREE.LineSegments[] = [];

  // Invisible 4-tier adaptive 60 FPS quality governor (0=ULTRA, 1=HIGH, 2=BALANCED, 3=FAST)
  private qualityTier: 0 | 1 | 2 | 3 = 1;
  private frameTimeEmaMs = 16.6;
  private lastRenderTs = 0;
  private lastQualitySwitchTs = 0;

  private rigs = new Map<number, { rig: CharacterRig; shadow: THREE.Mesh; scale: number }>();
  private vfx3d: CombatVfx3D;

  private shadowGeom = new THREE.CircleGeometry(0.68, 16);
  private shadowMat = new THREE.MeshBasicMaterial({
    color: 0x040308,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  private worldDisposables = {
    geoms: [] as THREE.BufferGeometry[],
    mats: [] as THREE.Material[],
    texs: [] as THREE.Texture[],
  };
  private lastW = 0;
  private lastH = 0;

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    if (this.contextLossTimer !== null) window.clearTimeout(this.contextLossTimer);
    this.contextLossTimer = window.setTimeout(() => {
      if (this.contextLost && !this.disposed) {
        this.onFatalError?.('WebGL graphics context was lost. Click Retry to reload the arena.');
      }
    }, 2500);
  };

  private onContextRestored = () => {
    if (this.contextLossTimer !== null) {
      window.clearTimeout(this.contextLossTimer);
      this.contextLossTimer = null;
    }
    this.contextLost = false;
    this.lastW = 0;
    this.lastH = 0;
    if (this.activeTrackId && !this.disposed) {
      this.loadBiome(this.activeTrackId);
    }
  };

  constructor(mountTarget: HTMLElement, onFatalError?: (msg: string) => void) {
    this.onFatalError = onFatalError;
    const isCanvas =
      typeof HTMLCanvasElement !== 'undefined' && mountTarget instanceof HTMLCanvasElement;

    if (isCanvas) {
      this.canvas = mountTarget;
      this.ownsCanvas = false;
    } else {
      this.hostEl = mountTarget;
      this.ownsCanvas = true;
      const freshCanvas = document.createElement('canvas');
      freshCanvas.className = 'block h-full w-full touch-none';
      freshCanvas.style.display = 'block';
      freshCanvas.style.width = '100%';
      freshCanvas.style.height = '100%';
      while (mountTarget.firstChild) {
        mountTarget.removeChild(mountTarget.firstChild);
      }
      mountTarget.appendChild(freshCanvas);
      this.canvas = freshCanvas;
    }

    this.canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    this.isSoftwareGl = detectSoftwareWebGL(this.renderer);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.qualityTier = this.isSoftwareGl ? 3 : 1;
    this.applyQualityTier(this.qualityTier, true);

    this.scene.background = this.bgColor;
    this.scene.fog = this.fog;
    this.scene.add(this.worldGroup, this.entityGroup, this.vfxGroup);

    this.toonGrad = createToonGradientMap();
    this.vfx3d = new CombatVfx3D(this.vfxGroup);
    // Defer initial loadBiome() to GameEngine.startRun() so startup never builds the world twice!
  }

  private applyQualityTier(tier: 0 | 1 | 2 | 3, force = false): void {
    if (!force && tier === this.qualityTier) return;
    this.qualityTier = tier;

    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetDpr =
      tier === 0
        ? Math.min(nativeDpr, 1.5)
        : tier === 1
          ? Math.min(nativeDpr, 1.15)
          : tier === 2
            ? Math.min(nativeDpr, 0.88)
            : 0.72;
    if (Math.abs(this.renderer.getPixelRatio() - targetDpr) > 0.02) {
      this.renderer.setPixelRatio(targetDpr);
      this.lastW = 0;
      this.lastH = 0;
    }

    const enableShadows = !this.isSoftwareGl && tier <= 2;
    if (this.renderer.shadowMap.enabled !== enableShadows) {
      this.renderer.shadowMap.enabled = enableShadows;
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (this.dirLight) {
      this.dirLight.castShadow = enableShadows;
    }

    const showAccents = tier <= 1;
    for (let i = 0; i < this.accentLines.length; i += 1) {
      this.accentLines[i].visible = showAccents;
    }

    if (this.emberPoints && this.emberTotalCount > 0) {
      const ratio = tier === 0 ? 1.0 : tier === 1 ? 0.8 : tier === 2 ? 0.5 : 0.3;
      this.emberPoints.geometry.setDrawRange(
        0,
        Math.max(16, Math.floor(this.emberTotalCount * ratio)),
      );
    }
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Schedules the next simulation/render frame.
   * Uses native requestAnimationFrame on hardware GPUs and WebGL2 fenceSync GPU-drain
   * pacing on software WebGL (SwiftShader/llvmpipe) so the compositor queue never backs up.
   */
  public scheduleNextFrame(cb: (ts: number) => void): () => void {
    if (!this.isSoftwareGl) {
      const id = window.requestAnimationFrame(cb);
      return () => window.cancelAnimationFrame(id);
    }

    let cancelled = false;
    let timerId: number | null = null;
    const gl = this.renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

    if (!isWebGL2 || this.contextLost) {
      timerId = window.setTimeout(() => {
        if (!cancelled) cb(performance.now());
      }, 33);
      return () => {
        cancelled = true;
        if (timerId !== null) window.clearTimeout(timerId);
      };
    }

    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const startWait = performance.now();
    let syncDeleted = false;

    const cleanupSync = () => {
      if (sync && !syncDeleted) {
        syncDeleted = true;
        try {
          gl.deleteSync(sync);
        } catch {
          // ignore if context was lost
        }
      }
    };

    const poll = () => {
      if (cancelled) {
        cleanupSync();
        return;
      }
      let done = true;
      if (sync && !this.contextLost) {
        try {
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          done = status !== gl.UNSIGNALED || performance.now() - startWait > 100;
        } catch {
          done = true;
        }
      }
      if (!done) {
        timerId = window.setTimeout(poll, 5);
        return;
      }
      cleanupSync();
      timerId = window.setTimeout(() => {
        if (!cancelled) cb(performance.now());
      }, 45);
    };

    timerId = window.setTimeout(poll, 5);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      cleanupSync();
    };
  }

  private clearWorld(): void {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    for (const g of this.worldDisposables.geoms) g.dispose();
    for (const m of this.worldDisposables.mats) m.dispose();
    for (const t of this.worldDisposables.texs) t.dispose();
    this.worldDisposables = { geoms: [], mats: [], texs: [] };
    this.braziers = [];
    this.animatedSpinners = [];
    this.emberGrateVisuals = [];
    this.arcaneTrapVisuals = [];
    this.portalSwirl = null;
    this.shrineCrystal = null;
    this.shrineLight = null;
    this.emberPoints = null;
    this.emberTotalCount = 0;
    this.accentLines = [];
    this.riverTex = null;
    this.foamTex = null;
  }

  private addInkWireframe(mesh: THREE.Mesh, accentHex?: number, threshold = 16): void {
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
    const inkMat = new THREE.LineBasicMaterial({ color: INK_HEX });
    this.worldDisposables.geoms.push(edges);
    this.worldDisposables.mats.push(inkMat);
    const lines = new THREE.LineSegments(edges, inkMat);
    lines.scale.setScalar(1.003);
    mesh.add(lines);

    if (accentHex !== undefined) {
      const aMat = new THREE.LineBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.5,
      });
      this.worldDisposables.mats.push(aMat);
      const aLines = new THREE.LineSegments(edges, aMat);
      aLines.scale.setScalar(1.006);
      mesh.add(aLines);
    }
  }

  private addHandcraftedPlateau(
    batcher: StaticWorldBatcher,
    pts: LevelPoint[],
    topMat: THREE.Material,
    cliffMat: THREE.Material,
    wireAccent: number,
    topY = 0,
    depth = 6.2,
    holes?: LevelPoint[][],
    organicMode = false,
    highDetailOrganic = false,
  ): void {
    if (pts.length < 3) return;
    const shape = makeExtrudeDownShape(pts, holes);

    const bevel = highDetailOrganic
      ? Math.min(0.48, depth * 0.3)
      : organicMode
        ? Math.min(0.42, depth * 0.28)
        : Math.min(0.32, depth * 0.22);
    const bevelSize = highDetailOrganic
      ? holes && holes.length > 0
        ? 0.26
        : 0.42
      : organicMode
        ? holes && holes.length > 0
          ? 0.22
          : 0.34
        : holes && holes.length > 0
          ? 0.14
          : 0.2;
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize,
      bevelSegments: highDetailOrganic ? 3 : organicMode ? 3 : 2,
      curveSegments: 12,
    });
    geom.rotateX(Math.PI * 0.5);
    if (organicMode || highDetailOrganic) {
      geom.computeVertexNormals();
    }
    this.worldDisposables.geoms.push(geom);

    const mesh = new THREE.Mesh(geom, [topMat, cliffMat]);
    mesh.position.y = topY - bevel;
    mesh.receiveShadow = true;
    mesh.castShadow = topY > 0.05;
    // Higher crease threshold in organicMode keeps smooth curved edges clean for future shaders
    batcher.addEdgesOnly(
      geom,
      composeMat4(0, topY - bevel, 0),
      wireAccent,
      highDetailOrganic ? 48 : organicMode ? 46 : 34,
    );
    this.worldGroup.add(mesh);

    // Lightweight outer-only sculpted basalt cliff strata beneath main plateau (zero hidden underground river-hole extrusion)
    if (highDetailOrganic && topY === 0) {
      const strata: Array<{ y: number; d: number; bThick: number; bSize: number; ink: boolean }> = [
        { y: -depth + 0.4, d: 3.6, bThick: 0.34, bSize: 0.72, ink: true },
        { y: -depth - 3.4, d: 5.4, bThick: 0.42, bSize: 1.48, ink: false },
      ];
      for (const st of strata) {
        const sShape = makeExtrudeDownShape(pts);
        const sGeom = new THREE.ExtrudeGeometry(sShape, {
          depth: st.d,
          bevelEnabled: true,
          bevelThickness: st.bThick,
          bevelSize: st.bSize,
          bevelSegments: 1,
          curveSegments: 8,
        });
        sGeom.rotateX(Math.PI * 0.5);
        sGeom.computeVertexNormals();
        batcher.add(sGeom, cliffMat, composeMat4(0, st.y, 0), {
          ink: st.ink,
          inkThreshold: 52,
        });
        sGeom.dispose();
      }
    } else if (organicMode && topY === 0) {
      const deepShape = makeExtrudeDownShape(pts);
      const deepGeom = new THREE.ExtrudeGeometry(deepShape, {
        depth: 5.4,
        bevelEnabled: true,
        bevelThickness: 0.38,
        bevelSize: 0.92,
        bevelSegments: 1,
        curveSegments: 8,
      });
      deepGeom.rotateX(Math.PI * 0.5);
      deepGeom.computeVertexNormals();
      batcher.add(deepGeom, cliffMat, composeMat4(0, -depth + 0.4, 0), {
        inkThreshold: 52,
      });
      deepGeom.dispose();
    } else if ((organicMode || highDetailOrganic) && topY > 0.05) {
      // Single clean tapered stone plinth blending each elevated spire cleanly into the tier below
      const baseShape = makeExtrudeDownShape(pts);
      const baseGeom = new THREE.ExtrudeGeometry(baseShape, {
        depth: Math.max(0.45, depth * 0.48),
        bevelEnabled: true,
        bevelThickness: 0.24,
        bevelSize: highDetailOrganic ? 0.56 : 0.42,
        bevelSegments: 2,
        curveSegments: 10,
      });
      baseGeom.rotateX(Math.PI * 0.5);
      baseGeom.computeVertexNormals();
      batcher.add(baseGeom, cliffMat, composeMat4(0, topY - depth * 0.58, 0), {
        receiveShadow: true,
        inkThreshold: 50,
      });
      baseGeom.dispose();
    } else if (topY === 0 && (!holes || holes.length === 0 || pts.length >= 16)) {
      const skirtShape = makeExtrudeDownShape(pts);
      const skirtGeom = new THREE.ExtrudeGeometry(skirtShape, {
        depth: 4.4,
        bevelEnabled: true,
        bevelThickness: 0.3,
        bevelSize: 0.62,
        bevelSegments: 1,
        curveSegments: 8,
      });
      skirtGeom.rotateX(Math.PI * 0.5);
      batcher.add(skirtGeom, cliffMat, composeMat4(0, -depth + 0.6, 0), {
        inkThreshold: 38,
      });
      skirtGeom.dispose();
    }

    const rimPts = pts.map((p) => new THREE.Vector3(p.x, topY + 0.045, p.y));
    const rimGeom = new THREE.BufferGeometry().setFromPoints(rimPts);
    const rimMat = new THREE.LineBasicMaterial({
      color: wireAccent,
      transparent: true,
      opacity: organicMode ? (topY > 0.05 ? 0.78 : 0.64) : topY > 0.05 ? 0.94 : 0.8,
    });
    this.worldDisposables.geoms.push(rimGeom);
    this.worldDisposables.mats.push(rimMat);
    this.worldGroup.add(new THREE.LineLoop(rimGeom, rimMat));
  }

  private buildElevationTerrace(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    zone: ElevationZoneSpec,
    terraceMat: THREE.Material,
    cliffMat: THREE.Material,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    wireAccent: number,
    ramps: StairRampSpec[] = [],
    organicMode = false,
    highDetailOrganic = false,
  ): void {
    const isTier2 = zone.elevation >= 1.75;
    const accent = isTier2 ? 0xfacc15 : wireAccent;
    const extrudeDepth = isTier2 ? 1.65 : zone.elevation + 0.45;

    this.addHandcraftedPlateau(
      batcher,
      zone.polygon,
      terraceMat,
      cliffMat,
      accent,
      zone.elevation,
      extrudeDepth,
      undefined,
      organicMode,
      highDetailOrganic,
    );

    // Non-organic legacy tracks keep rim buttress piers; organicMode keeps clean sculpted stone ledges
    if (!organicMode) {
      const buttressH = isTier2 ? 1.35 : zone.elevation + 0.3;
      const buttressGeom = new THREE.CylinderGeometry(0.58, 0.84, buttressH, 8);
      const finialBaseGeom = new THREE.CylinderGeometry(0.42, 0.62, 0.75, 8);
      const finialTipGeom = new THREE.ConeGeometry(0.38, 1.35, 8);
      const crystalMat = getBasicMat(isTier2 ? 0xd946ef : wireAccent);

      const isNearRamp = (px: number, py: number): boolean => {
        for (const r of ramps) {
          const mx = (r.x1 + r.x2) * 0.5;
          const my = (r.y1 + r.y2) * 0.5;
          if (
            Math.hypot(px - r.x1, py - r.y1) < r.halfWidth + 2.4 ||
            Math.hypot(px - r.x2, py - r.y2) < r.halfWidth + 2.4 ||
            Math.hypot(px - mx, py - my) < r.halfWidth + 2.4
          ) {
            return true;
          }
        }
        return false;
      };

      const stride = Math.max(2, Math.floor(zone.polygon.length / 8));
      for (let i = 0; i < zone.polygon.length; i += stride) {
        const pt = zone.polygon[i];
        if (isNearRamp(pt.x, pt.y)) continue;

        batcher.add(
          buttressGeom,
          trimMat,
          composeMat4(pt.x, zone.elevation - buttressH * 0.5 + 0.08, pt.y),
          { castShadow: true, accentHex: accent, inkThreshold: 20 },
        );

        if (isTier2) {
          batcher.add(
            finialBaseGeom,
            darkIronMat,
            composeMat4(pt.x, zone.elevation + 0.38, pt.y),
            { accentHex: 0xd946ef, inkThreshold: 20 },
          );
          batcher.add(
            finialTipGeom,
            crystalMat,
            composeMat4(pt.x, zone.elevation + 1.4, pt.y),
            { accentHex: 0xfacc15, inkThreshold: 22 },
          );
        }
      }

      buttressGeom.dispose();
      finialBaseGeom.dispose();
      finialTipGeom.dispose();
    }

    // Center radiant rune decal on Tier +2 spire crown decks
    if (isTier2 && zone.polygon.length >= 3) {
      let cx = 0;
      let cy = 0;
      for (const p of zone.polygon) {
        cx += p.x;
        cy += p.y;
      }
      cx /= zone.polygon.length;
      cy /= zone.polygon.length;
      const crownTex = getCachedZoneDecalTexture(0xd946ef, 0xfacc15, 12);
      const crownGeom = new THREE.CircleGeometry(organicMode ? 3.8 : 4.6, 36);
      const crownMat = new THREE.MeshBasicMaterial({
        map: crownTex,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      this.worldDisposables.geoms.push(crownGeom);
      this.worldDisposables.mats.push(crownMat);
      const crownMesh = new THREE.Mesh(crownGeom, crownMat);
      crownMesh.rotation.x = -Math.PI * 0.5;
      crownMesh.position.set(cx, zone.elevation + 0.035, cy);
      this.worldGroup.add(crownMesh);
    }
  }

  /**
   * Builds a high-polygon custom lofted organic flared stone ramp blended flush
   * into the upper terrace lip with chamfered tapered treads, low curved organic
   * stone curbs, and continuous smooth vertex normals ready for custom shaders.
   */
  private buildFlaredStairRamp(
    batcher: StaticWorldBatcher,
    ramp: StairRampSpec,
    terraceMat: THREE.Material,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    wireAccent: number,
  ): void {
    const dx = ramp.x2 - ramp.x1;
    const dy = ramp.y2 - ramp.y1;
    const len = Math.max(0.5, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const accent = ramp.toElevation >= 1.75 ? 0xfacc15 : wireAccent;
    const minBase = Math.max(-0.2, Math.min(ramp.fromElevation, ramp.toElevation) - 0.25);
    const lipBlend = ramp.lipBlend ?? 1.05;
    const totalLen = len + lipBlend;

    // 1. CONTINUOUS LOFTED FLARED STONE RAMP BODY + FLUSH UPPER TERRACE APRON
    // 18 longitudinal slices smoothly curving from wide flared lower foot into flush upper terrace stone
    const bodySlices = 18;
    const bodyPos: number[] = [];
    const bodyUvs: number[] = [];
    const bodyIdx: number[] = [];

    const sampleBodySlice = (sIdx: number) => {
      const f = sIdx / bodySlices;
      const dist = -0.25 + f * (totalLen + 0.25);
      const t = dist / len;
      const tClamped = Math.max(0, Math.min(1, t));
      const baseHalfW = getRampHalfWidthAtT(ramp, tClamped);
      // Slight gentle flare at apron entry into upper terrace so lip melts organically into plateau
      const apronExtra = t > 1.0 ? Math.sin(Math.min(1, (dist - len) / lipBlend) * Math.PI) * 0.35 : 0;
      const halfW = baseHalfW + 0.12 + apronExtra;
      // Smooth S-eased micro-curve at very top/bottom transitions while staying true to physics slope
      const hSlope = ramp.fromElevation + (ramp.toElevation - ramp.fromElevation) * tClamped;
      const topY = t > 1.0 ? ramp.toElevation + 0.014 : hSlope - 0.02;
      const cx = ramp.x1 + ux * dist;
      const cz = ramp.y1 + uy * dist;
      return { cx, cz, halfW, topY, dist };
    };

    // 4-point cross-section per slice: [0]=left-bottom, [1]=left-top, [2]=right-top, [3]=right-bottom
    for (let s = 0; s <= bodySlices; s += 1) {
      const sl = sampleBodySlice(s);
      const lx = sl.cx - nx * sl.halfW;
      const lz = sl.cz - ny * sl.halfW;
      const rx = sl.cx + nx * sl.halfW;
      const rz = sl.cz + ny * sl.halfW;
      // Gently sloped rock skirt flares 0.35u wider at bottom base for organic grounding
      const lxB = sl.cx - nx * (sl.halfW + 0.32);
      const lzB = sl.cz - ny * (sl.halfW + 0.32);
      const rxB = sl.cx + nx * (sl.halfW + 0.32);
      const rzB = sl.cz + ny * (sl.halfW + 0.32);
      const vCoord = sl.dist * 0.22;

      bodyPos.push(
        lxB, minBase, lzB,
        lx, sl.topY, lz,
        rx, sl.topY, rz,
        rxB, minBase, rzB,
      );
      bodyUvs.push(
        0, vCoord,
        0.18, vCoord,
        0.82, vCoord,
        1, vCoord,
      );
    }

    for (let s = 0; s < bodySlices; s += 1) {
      const a = s * 4;
      const b = (s + 1) * 4;
      // Top walkable deck (upward +Y normal)
      bodyIdx.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
      // Left sloped rock flank
      bodyIdx.push(a + 0, a + 1, b + 1, a + 0, b + 1, b + 0);
      // Right sloped rock flank
      bodyIdx.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
    }
    // Front & back end caps
    bodyIdx.push(0, 3, 2, 0, 2, 1);
    const last = bodySlices * 4;
    bodyIdx.push(last + 0, last + 1, last + 2, last + 0, last + 2, last + 3);

    const bodyGeom = new THREE.BufferGeometry();
    bodyGeom.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
    bodyGeom.setAttribute('uv', new THREE.Float32BufferAttribute(bodyUvs, 2));
    bodyGeom.setIndex(bodyIdx);
    bodyGeom.computeVertexNormals();
    batcher.add(bodyGeom, terraceMat, composeMat4(0, 0, 0), {
      castShadow: true,
      receiveShadow: true,
      accentHex: accent,
      inkThreshold: 44,
    });
    bodyGeom.dispose();

    // 2. SCULPTED FLARED TRAPEZOIDAL STONE TREADS WITH CHAMFERED BULLNOSE LIPS
    const steps = Math.max(7, Math.min(12, ramp.stepCount || 9));
    const treadPos: number[] = [];
    const treadUvs: number[] = [];
    const treadIdx: number[] = [];
    let tVertBase = 0;

    for (let i = 0; i < steps; i += 1) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const tNose = t0 + (t1 - t0) * 0.16;
      const tBack = Math.min(1.03, t1 + 0.025);
      const hStep = ramp.fromElevation + (ramp.toElevation - ramp.fromElevation) * ((t0 + t1) * 0.5);
      const hLow = Math.max(minBase, hStep - (ramp.toElevation - ramp.fromElevation) / steps - 0.04);
      const w0 = getRampHalfWidthAtT(ramp, t0) - 0.06;
      const wN = getRampHalfWidthAtT(ramp, tNose) - 0.06;
      const w1 = getRampHalfWidthAtT(ramp, Math.min(1, tBack)) - 0.06;

      const p0x = ramp.x1 + dx * t0;
      const p0z = ramp.y1 + dy * t0;
      const pNx = ramp.x1 + dx * tNose;
      const pNz = ramp.y1 + dy * tNose;
      const p1x = ramp.x1 + dx * tBack;
      const p1z = ramp.y1 + dy * tBack;

      // 6 vertices: front-low L/R, chamfer-top L/R, back-top L/R
      treadPos.push(
        p0x - nx * w0, hLow, p0z - ny * w0,
        p0x + nx * w0, hLow, p0z + ny * w0,
        pNx - nx * wN, hStep + 0.025, pNz - ny * wN,
        pNx + nx * wN, hStep + 0.025, pNz + ny * wN,
        p1x - nx * w1, hStep + 0.02, p1z - ny * w1,
        p1x + nx * w1, hStep + 0.02, p1z + ny * w1,
      );
      treadUvs.push(
        0, 0,
        1, 0,
        0, 0.25,
        1, 0.25,
        0, 1,
        1, 1,
      );
      // Front chamfered riser + flat tread top
      treadIdx.push(
        tVertBase + 0, tVertBase + 1, tVertBase + 3,
        tVertBase + 0, tVertBase + 3, tVertBase + 2,
        tVertBase + 2, tVertBase + 3, tVertBase + 5,
        tVertBase + 2, tVertBase + 5, tVertBase + 4,
      );
      tVertBase += 6;
    }

    const treadGeom = new THREE.BufferGeometry();
    treadGeom.setAttribute('position', new THREE.Float32BufferAttribute(treadPos, 3));
    treadGeom.setAttribute('uv', new THREE.Float32BufferAttribute(treadUvs, 2));
    treadGeom.setIndex(treadIdx);
    treadGeom.computeVertexNormals();
    batcher.add(treadGeom, trimMat, composeMat4(0, 0, 0), {
      receiveShadow: true,
      accentHex: accent,
      inkThreshold: 40,
    });
    treadGeom.dispose();

    // 3. LOW, SWEEPING CURVED ORGANIC STONE CURBS (Replaces tall boxy walls & cluttered posts!)
    const curbSlices = 14;
    const curbPos: number[] = [];
    const curbUvs: number[] = [];
    const curbIdx: number[] = [];
    let cVertBase = 0;

    for (const side of [-1, 1]) {
      for (let s = 0; s <= curbSlices; s += 1) {
        const f = s / curbSlices;
        const dist = -0.15 + f * (len + lipBlend * 0.65);
        const t = Math.max(0, Math.min(1, dist / len));
        const halfW = getRampHalfWidthAtT(ramp, t);
        const slopeY = ramp.fromElevation + (ramp.toElevation - ramp.fromElevation) * t;
        // Smooth organic arch height profile: tapers flush into ground at ends, rises gently 0.30u mid-flight
        const archEnv = Math.sin(f * Math.PI);
        const curbTopY = slopeY + 0.05 + archEnv * 0.28;
        const curbBaseY = Math.max(minBase, slopeY - 0.38);

        const innerOff = side * (halfW - 0.02);
        const crestOff = side * (halfW + 0.24);
        const outerOff = side * (halfW + 0.56);
        const cx = ramp.x1 + ux * dist;
        const cz = ramp.y1 + uy * dist;

        // 4 rounded cross-section vertices per slice
        curbPos.push(
          cx + nx * innerOff, curbBaseY, cz + ny * innerOff,
          cx + nx * innerOff, curbTopY - 0.04, cz + ny * innerOff,
          cx + nx * crestOff, curbTopY, cz + ny * crestOff,
          cx + nx * outerOff, curbBaseY, cz + ny * outerOff,
        );
        const vCoord = f * 3.0;
        curbUvs.push(0, vCoord, 0.33, vCoord, 0.67, vCoord, 1, vCoord);
      }

      for (let s = 0; s < curbSlices; s += 1) {
        const a = cVertBase + s * 4;
        const b = cVertBase + (s + 1) * 4;
        if (side > 0) {
          curbIdx.push(
            a + 0, a + 1, b + 1, a + 0, b + 1, b + 0,
            a + 1, a + 2, b + 2, a + 1, b + 2, b + 1,
            a + 2, a + 3, b + 3, a + 2, b + 3, b + 2,
          );
        } else {
          curbIdx.push(
            a + 1, a + 0, b + 0, a + 1, b + 0, b + 1,
            a + 2, a + 1, b + 1, a + 2, b + 1, b + 2,
            a + 3, a + 2, b + 2, a + 3, b + 2, b + 3,
          );
        }
      }
      cVertBase += (curbSlices + 1) * 4;
    }

    const curbGeom = new THREE.BufferGeometry();
    curbGeom.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    curbGeom.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
    curbGeom.setIndex(curbIdx);
    curbGeom.computeVertexNormals();
    batcher.add(curbGeom, darkIronMat, composeMat4(0, 0, 0), {
      castShadow: true,
      receiveShadow: true,
      accentHex: accent,
      inkThreshold: 44,
    });
    curbGeom.dispose();
  }

  private buildStairRamp(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    ramp: StairRampSpec,
    terraceMat: THREE.Material,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    wireAccent: number,
  ): void {
    if (ramp.organicFlared) {
      this.buildFlaredStairRamp(batcher, ramp, terraceMat, trimMat, darkIronMat, wireAccent);
      return;
    }

    const dx = ramp.x2 - ramp.x1;
    const dy = ramp.y2 - ramp.y1;
    const len = Math.max(0.5, Math.hypot(dx, dy));
    const yaw = Math.atan2(dx, dy);
    const steps = Math.max(5, Math.min(12, ramp.stepCount || 7));
    const stepLen = len / steps;
    const width = ramp.halfWidth * 2;
    const accent = ramp.toElevation >= 1.75 ? 0xfacc15 : wireAccent;
    const minBase = Math.max(0, Math.min(ramp.fromElevation, ramp.toElevation) - 0.15);

    const treadGeom = new THREE.BoxGeometry(width + 0.14, 0.1, stepLen * 1.12);
    for (let i = 0; i < steps; i += 1) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const tMid = (t0 + t1) * 0.5;
      const h = ramp.fromElevation + (ramp.toElevation - ramp.fromElevation) * tMid;
      const boxH = Math.max(0.2, h - minBase + 0.08);
      const stepGeom = new THREE.BoxGeometry(width, boxH, stepLen * 1.12);

      const sx = ramp.x1 + dx * tMid;
      const sz = ramp.y1 + dy * tMid;

      batcher.add(
        stepGeom,
        trimMat,
        composeMat4(sx, minBase + boxH * 0.5 - 0.04, sz, 0, yaw, 0),
        { castShadow: true, receiveShadow: true, accentHex: accent, inkThreshold: 20 },
      );
      stepGeom.dispose();

      batcher.add(
        treadGeom,
        darkIronMat,
        composeMat4(sx, h + 0.02, sz, 0, yaw, 0),
        { receiveShadow: true, accentHex: accent, inkThreshold: 20 },
      );
    }
    treadGeom.dispose();

    const nx = -dy / len;
    const nz = dx / len;
    const midX = (ramp.x1 + ramp.x2) * 0.5;
    const midZ = (ramp.y1 + ramp.y2) * 0.5;
    const maxElev = Math.max(ramp.fromElevation, ramp.toElevation);
    const railH = maxElev - minBase + 0.52;
    const railGeom = new THREE.BoxGeometry(0.48, railH, len + 0.4);
    const postGeom = new THREE.CylinderGeometry(0.36, 0.48, 0.92, 12);
    const capGeom = new THREE.OctahedronGeometry(0.24, 0);
    const capMat = getBasicMat(accent);

    for (const side of [-1, 1]) {
      const sideOff = side * (ramp.halfWidth + 0.26);
      batcher.add(
        railGeom,
        darkIronMat,
        composeMat4(midX + nx * sideOff, minBase + railH * 0.5 - 0.05, midZ + nz * sideOff, 0, yaw, 0),
        { accentHex: accent, inkThreshold: 18 },
      );

      for (const end of [
        { x: ramp.x1, z: ramp.y1, elev: ramp.fromElevation },
        { x: ramp.x2, z: ramp.y2, elev: ramp.toElevation },
      ]) {
        batcher.add(
          postGeom,
          trimMat,
          composeMat4(end.x + nx * sideOff, end.elev + 0.45, end.z + nz * sideOff),
          { accentHex: accent, inkThreshold: 20 },
        );
        batcher.add(
          capGeom,
          capMat,
          composeMat4(end.x + nx * sideOff, end.elev + 1.08, end.z + nz * sideOff),
          { ink: false },
        );
      }
    }

    railGeom.dispose();
    postGeom.dispose();
    capGeom.dispose();
  }

  private buildBridgeFromSpec(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    bridge: BridgeSpanSpec,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    wireAccent: number,
  ): void {
    const isOriented =
      typeof bridge.angleRad === 'number' &&
      typeof bridge.cx === 'number' &&
      typeof bridge.cy === 'number' &&
      typeof bridge.length === 'number' &&
      typeof bridge.width === 'number';

    const cx = isOriented ? bridge.cx! : (bridge.xMin + bridge.xMax) * 0.5;
    const cz = isOriented ? bridge.cy! : (bridge.yMin + bridge.yMax) * 0.5;
    const spanX = Math.max(2, bridge.xMax - bridge.xMin);
    const spanZ = Math.max(2, bridge.yMax - bridge.yMin);
    const isNS = !isOriented && spanZ > spanX;
    const length = isOriented ? bridge.length! : Math.max(spanX, spanZ);
    const width = isOriented ? bridge.width! : Math.min(spanX, spanZ);
    // In Three.js Y-up, rotateY(-angleRad) maps local +X -> (cos(angle), 0, +sin(angle)) matching 2D physics 1:1
    const rotY = isOriented ? -bridge.angleRad! : isNS ? Math.PI * 0.5 : 0;

    const parentMat = composeMat4(cx, 0, cz, 0, rotY, 0);
    const parapetHalfH = isOriented ? 0.68 : 0.65;
    const parapetOffset = width * 0.5 + parapetHalfH;
    const totalDeckWidth = width + parapetHalfH * 4;

    // High-detail beveled stone deck + dark-iron under-deck crossbeams spanning full parapet width
    const deckGeom = new THREE.BoxGeometry(length, 0.58, totalDeckWidth);
    const trimUnderGeom = new THREE.BoxGeometry(length - 0.4, 0.36, totalDeckWidth + 0.42);

    batcher.add(deckGeom, deckMat, composeMat4(0, -0.24, 0, 0, 0, 0, 1, 1, 1, parentMat), {
      castShadow: true,
      receiveShadow: true,
      accentHex: wireAccent,
      inkThreshold: 18,
    });
    batcher.add(trimUnderGeom, darkIronMat, composeMat4(0, -0.64, 0, 0, 0, 0, 1, 1, 1, parentMat), {
      inkThreshold: 22,
    });
    deckGeom.dispose();
    trimUnderGeom.dispose();

    if (bridge.multiArch) {
      // Multi-Arch Stone Viaduct: twin vaulted masonry arches + 3 canyon-floor tapered stone piers with cutwater noses!
      const twinOffset = length * 0.235;
      const archRadius = Math.min(length * 0.22, 4.3);
      const archRibGeom = new THREE.TorusGeometry(archRadius, 0.46, 14, 34, Math.PI);
      const voussoirGeom = new THREE.BoxGeometry(0.62, 0.96, 0.76);

      for (const ax of [-twinOffset, twinOffset]) {
        for (const rz of [-parapetOffset, parapetOffset]) {
          batcher.add(
            archRibGeom,
            trimMat,
            composeMat4(ax, -archRadius * 0.86 - 0.15, rz, 0, 0, 0, 1, 1, 1, parentMat),
            { accentHex: wireAccent, inkThreshold: 24 },
          );
          for (let v = 0; v < 5; v += 1) {
            const theta = Math.PI * 0.16 + (v / 4) * Math.PI * 0.68;
            const vx = ax + Math.cos(theta) * archRadius;
            const vy = -archRadius * 0.86 - 0.15 + Math.sin(theta) * archRadius;
            batcher.add(
              voussoirGeom,
              v === 2 ? darkIronMat : trimMat,
              composeMat4(vx, vy, rz, 0, 0, theta - Math.PI * 0.5, 1, 1, 1, parentMat),
              { accentHex: wireAccent, inkThreshold: 20 },
            );
          }
        }
      }
      archRibGeom.dispose();
      voussoirGeom.dispose();

      // Center canyon pier + twin bank abutment piers descending to canyon floor (y = -6.2)
      const pierCoreGeom = new THREE.BoxGeometry(1.75, 6.0, totalDeckWidth + 0.55);
      const cutwaterGeom = new THREE.CylinderGeometry(0.62, 0.95, 5.8, 6);
      const pierCapGeom = new THREE.BoxGeometry(2.15, 0.42, totalDeckWidth + 0.85);
      for (const px of [-length * 0.45, 0, length * 0.45]) {
        batcher.add(pierCoreGeom, trimMat, composeMat4(px, -3.55, 0, 0, 0, 0, 1, 1, 1, parentMat), {
          castShadow: true,
          inkThreshold: 24,
        });
        batcher.add(pierCapGeom, darkIronMat, composeMat4(px, -0.78, 0, 0, 0, 0, 1, 1, 1, parentMat), {
          accentHex: wireAccent,
          inkThreshold: 20,
        });
        if (px === 0) {
          for (const czSide of [-(totalDeckWidth * 0.5 + 0.45), totalDeckWidth * 0.5 + 0.45]) {
            batcher.add(
              cutwaterGeom,
              darkIronMat,
              composeMat4(px, -3.65, czSide, 0, Math.PI / 6, 0, 1, 1, 1, parentMat),
              { accentHex: wireAccent, inkThreshold: 24 },
            );
          }
        }
      }
      pierCoreGeom.dispose();
      cutwaterGeom.dispose();
      pierCapGeom.dispose();
    } else {
      // Standard Single-Arch Bridge
      const archRadius = Math.min(length * 0.36, 5.2);
      const archRibGeom = new THREE.TorusGeometry(archRadius, 0.44, 14, 36, Math.PI);
      const voussoirGeom = new THREE.BoxGeometry(0.68, 1.05, 0.74);

      for (const rz of [-parapetOffset, parapetOffset]) {
        batcher.add(
          archRibGeom,
          trimMat,
          composeMat4(0, -archRadius * 0.84, rz, 0, 0, 0, 1, 1, 1, parentMat),
          { accentHex: wireAccent, inkThreshold: 22 },
        );

        for (let v = 0; v < 7; v += 1) {
          const theta = Math.PI * 0.14 + (v / 6) * Math.PI * 0.72;
          const vx = Math.cos(theta) * archRadius;
          const vy = -archRadius * 0.84 + Math.sin(theta) * archRadius;
          batcher.add(
            voussoirGeom,
            v === 3 ? darkIronMat : trimMat,
            composeMat4(vx, vy, rz, 0, 0, theta - Math.PI * 0.5, 1, 1, 1, parentMat),
            { accentHex: wireAccent, inkThreshold: 20 },
          );
        }
      }
      archRibGeom.dispose();
      voussoirGeom.dispose();
    }

    // Crenellated gothic parapets matching exact parapet collider footprint
    const paraGeom = new THREE.BoxGeometry(length - 0.6, 0.94, parapetHalfH * 1.9);
    const copingGeom = new THREE.BoxGeometry(length - 0.4, 0.18, parapetHalfH * 2.08);
    const merlonGeom = new THREE.BoxGeometry(1.12, 0.54, 0.98);

    const merlonCount = Math.max(4, Math.floor(length / 2.6));
    for (const sz of [-parapetOffset, parapetOffset]) {
      batcher.add(paraGeom, trimMat, composeMat4(0, 0.48, sz, 0, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        accentHex: wireAccent,
        inkThreshold: 18,
      });
      batcher.add(copingGeom, darkIronMat, composeMat4(0, 0.99, sz, 0, 0, 0, 1, 1, 1, parentMat), {
        accentHex: wireAccent,
        inkThreshold: 18,
      });

      for (let m = 0; m < merlonCount; m += 1) {
        const mx = -length * 0.38 + (m / Math.max(1, merlonCount - 1)) * (length * 0.76);
        batcher.add(merlonGeom, trimMat, composeMat4(mx, 1.3, sz, 0, 0, 0, 1, 1, 1, parentMat), {
          castShadow: true,
          accentHex: wireAccent,
          inkThreshold: 18,
        });
      }
    }
    paraGeom.dispose();
    copingGeom.dispose();
    merlonGeom.dispose();

    // 4 Ornate 16-segment octagonal gate towers matching exact corner pillar colliders
    const plinthGeom = new THREE.BoxGeometry(1.86, 0.54, 1.86);
    const postGeom = new THREE.CylinderGeometry(0.64, 0.82, 1.9, 16);
    const capitalGeom = new THREE.CylinderGeometry(0.96, 0.68, 0.4, 12);
    const cageGeom = new THREE.OctahedronGeometry(0.58, 0);
    const lanternGeom = new THREE.OctahedronGeometry(0.38, 1);
    const lanternMat = getBasicMat(wireAccent);

    const towerX = Math.max(1.0, length * 0.5 - (isOriented ? 0.65 : 0.5));
    for (const px of [-towerX, towerX]) {
      for (const pz of [-parapetOffset, parapetOffset]) {
        batcher.add(
          plinthGeom,
          darkIronMat,
          composeMat4(px, 0.27, pz, 0, 0, 0, 1, 1, 1, parentMat),
          { accentHex: wireAccent, inkThreshold: 16 },
        );
        batcher.add(
          postGeom,
          trimMat,
          composeMat4(px, 1.4, pz, 0, 0, 0, 1, 1, 1, parentMat),
          { castShadow: true, accentHex: wireAccent, inkThreshold: 24 },
        );
        batcher.add(
          capitalGeom,
          darkIronMat,
          composeMat4(px, 2.5, pz, 0, 0, 0, 1, 1, 1, parentMat),
          { accentHex: wireAccent, inkThreshold: 16 },
        );
        batcher.add(
          cageGeom,
          darkIronMat,
          composeMat4(px, 3.12, pz, 0, 0, 0, 1.0, 1.25, 1.0, parentMat),
          { accentHex: wireAccent, inkThreshold: 12 },
        );
        batcher.add(
          lanternGeom,
          lanternMat,
          composeMat4(px, 3.12, pz, 0, 0, 0, 1, 1, 1, parentMat),
          { ink: false },
        );
      }
    }
    plinthGeom.dispose();
    postGeom.dispose();
    capitalGeom.dispose();
    cageGeom.dispose();
    lanternGeom.dispose();
  }

  /**
   * Builds a towering curved gothic Bone-Cathedral Rib-Vault Arch framing major vistas.
   */
  private buildBoneRibArch(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    arch: RibArchSpec,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    wireAccent: number,
  ): void {
    const baseY = arch.elevation ?? 0;
    const parentMat = composeMat4(arch.x, baseY, arch.y, 0, -arch.angleRad, 0);
    const halfSpan = arch.span * 0.5;
    const h = arch.height;

    const plinthGeom = new THREE.CylinderGeometry(1.15, 1.45, 1.35, 10);
    const collarGeom = new THREE.CylinderGeometry(0.95, 1.12, 0.55, 10);
    const spineNodeGeom = new THREE.OctahedronGeometry(0.46, 0);
    const runeMat = getBasicMat(wireAccent);

    for (const side of [-1, 1]) {
      const fx = side * halfSpan;
      batcher.add(plinthGeom, darkIronMat, composeMat4(fx, 0.65, 0, 0, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        accentHex: wireAccent,
        inkThreshold: 22,
      });
      batcher.add(collarGeom, trimMat, composeMat4(fx, 1.5, 0, 0, 0, 0, 1, 1, 1, parentMat), {
        accentHex: wireAccent,
        inkThreshold: 24,
      });

      // Curved bone-rib spline sweeping upward and inward toward Gothic ogee apex
      const endFrac = arch.brokenTip && side > 0 ? 0.72 : 1.0;
      const curvePts = [
        new THREE.Vector3(fx, 1.2, 0),
        new THREE.Vector3(fx * 0.94, h * 0.36, side * 0.35),
        new THREE.Vector3(fx * 0.68, h * 0.74, side * 0.15),
        new THREE.Vector3(fx * (1 - endFrac) * 0.9, h * (0.94 * endFrac + 0.06), 0),
      ];
      if (!arch.brokenTip || side < 0) {
        curvePts.push(new THREE.Vector3(0, h + 0.65, 0));
      }
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const ribGeom = new THREE.TubeGeometry(curve, 14, 0.56, 7, false);
      batcher.add(ribGeom, trimMat, parentMat, {
        castShadow: true,
        accentHex: wireAccent,
        inkThreshold: 38,
      });
      ribGeom.dispose();

      // Secondary inner iron flying-buttress brace
      const innerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx * 0.97, 1.4, 0),
        new THREE.Vector3(fx * 0.8, h * 0.42, 0),
        new THREE.Vector3(fx * 0.46, h * 0.72, 0),
      ]);
      const innerGeom = new THREE.TubeGeometry(innerCurve, 10, 0.24, 6, false);
      batcher.add(innerGeom, darkIronMat, parentMat, {
        accentHex: wireAccent,
        inkThreshold: 38,
      });
      innerGeom.dispose();

      // Dorsal bone-rib ridge nodes along outer curve
      for (let k = 1; k <= 3; k += 1) {
        const pt = curve.getPoint(k * 0.22);
        batcher.add(
          spineNodeGeom,
          k === 2 ? runeMat : darkIronMat,
          composeMat4(pt.x, pt.y + 0.36, pt.z, 0, 0, side * 0.35, 0.85, 1.25, 0.85, parentMat),
          { ink: k !== 2, inkThreshold: 22 },
        );
      }
    }

    if (!arch.brokenTip) {
      const keystoneGeom = new THREE.OctahedronGeometry(0.95, 0);
      batcher.add(
        keystoneGeom,
        runeMat,
        composeMat4(0, h + 0.72, 0, 0, Math.PI * 0.25, 0, 0.9, 1.35, 0.9, parentMat),
        { ink: false },
      );
      keystoneGeom.dispose();
    }

    plinthGeom.dispose();
    collarGeom.dispose();
    spineNodeGeom.dispose();
  }

  /**
   * Builds bespoke sculpted 3D landmark setpieces:
   * - 'forge_foundry': Crucible molten cauldron, glowing magma pool, iron anvil & twin smelter chimneys
   * - 'ruined_belltower': Cracked gothic stone bell-arch, lathe-sculpted hanging iron bell & shattered spire
   */
  private buildGothicSetpiece(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    spec: GothicSetpieceSpec,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    pal: BiomeThemePalette,
  ): void {
    const sc = spec.scale ?? 1.0;
    const parentMat = composeMat4(spec.x, spec.elevation, spec.y, 0, -spec.angleRad, 0, sc, sc, sc);

    if (spec.kind === 'forge_foundry') {
      const lavaMat = getBasicMat(0xff6a1a);
      const emberCoreMat = getBasicMat(0xfacc15);

      // Stepped octagonal basalt foundry hearth base + rim
      const baseGeom = new THREE.CylinderGeometry(3.65, 4.25, 1.35, 12);
      const rimGeom = new THREE.TorusGeometry(3.15, 0.48, 10, 24);
      const lavaGeom = new THREE.CylinderGeometry(2.85, 2.85, 0.18, 24);
      const centerGlowGeom = new THREE.CylinderGeometry(1.55, 1.55, 0.22, 18);
      batcher.add(baseGeom, darkIronMat, composeMat4(0, 0.65, 0, 0, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        receiveShadow: true,
        accentHex: 0xf97316,
        inkThreshold: 22,
      });
      batcher.add(rimGeom, trimMat, composeMat4(0, 1.48, 0, Math.PI * 0.5, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        accentHex: 0xf97316,
        inkThreshold: 26,
      });
      batcher.add(lavaGeom, lavaMat, composeMat4(0, 1.34, 0, 0, 0, 0, 1, 1, 1, parentMat), { ink: false });
      batcher.add(centerGlowGeom, emberCoreMat, composeMat4(0, 1.38, 0, 0, 0, 0, 1, 1, 1, parentMat), { ink: false });
      baseGeom.dispose();
      rimGeom.dispose();
      lavaGeom.dispose();
      centerGlowGeom.dispose();

      // Twin towering dark-iron smelter chimney flues with glowing ember vents
      const chimConfigs = [
        { x: -2.4, z: -2.2, h: 8.4, rTop: 0.72, rBot: 1.15 },
        { x: 2.2, z: -2.4, h: 6.9, rTop: 0.64, rBot: 1.02 },
      ];
      for (const ch of chimConfigs) {
        const shaftGeom = new THREE.CylinderGeometry(ch.rTop, ch.rBot, ch.h, 12);
        const bandGeom = new THREE.TorusGeometry(ch.rBot * 0.88, 0.16, 8, 16);
        const ventGeom = new THREE.CylinderGeometry(ch.rTop * 0.78, ch.rTop * 0.78, 0.28, 12);
        batcher.add(shaftGeom, darkIronMat, composeMat4(ch.x, ch.h * 0.5 + 0.4, ch.z, 0, 0, 0, 1, 1, 1, parentMat), {
          castShadow: true,
          accentHex: 0xf97316,
          inkThreshold: 26,
        });
        batcher.add(
          bandGeom,
          trimMat,
          composeMat4(ch.x, ch.h * 0.52, ch.z, Math.PI * 0.5, 0, 0, 1, 1, 1, parentMat),
          { accentHex: 0xf97316, inkThreshold: 22 },
        );
        batcher.add(ventGeom, lavaMat, composeMat4(ch.x, ch.h + 0.36, ch.z, 0, 0, 0, 1, 1, 1, parentMat), {
          ink: false,
        });
        shaftGeom.dispose();
        bandGeom.dispose();
        ventGeom.dispose();
      }

      // Sculpted dark-iron Forge Anvil on front stone apron
      const anvilBaseGeom = new THREE.BoxGeometry(1.5, 0.9, 1.0);
      const anvilTopGeom = new THREE.BoxGeometry(2.1, 0.55, 0.95);
      const anvilHornGeom = new THREE.ConeGeometry(0.42, 1.15, 8);
      batcher.add(anvilBaseGeom, trimMat, composeMat4(0, 0.45, 3.65, 0, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        inkThreshold: 18,
      });
      batcher.add(anvilTopGeom, darkIronMat, composeMat4(0, 1.18, 3.65, 0, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        accentHex: 0xf97316,
        inkThreshold: 18,
      });
      batcher.add(anvilHornGeom, darkIronMat, composeMat4(1.42, 1.2, 3.65, 0, 0, -Math.PI * 0.5, 1, 1, 1, parentMat), {
        inkThreshold: 22,
      });
      anvilBaseGeom.dispose();
      anvilTopGeom.dispose();
      anvilHornGeom.dispose();

      // Soft radial molten glow halo hovering above foundry cauldron
      const haloMat = new THREE.MeshBasicMaterial({
        map: getSoftGlowTexture(),
        color: 0xff6a1a,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloGeom = new THREE.PlaneGeometry(11.5 * sc, 11.5 * sc);
      haloGeom.rotateX(-Math.PI * 0.5);
      this.worldDisposables.geoms.push(haloGeom);
      this.worldDisposables.mats.push(haloMat);
      const halo = new THREE.Mesh(haloGeom, haloMat);
      halo.position.set(spec.x, spec.elevation + 1.68 * sc, spec.y);
      this.worldGroup.add(halo);
      return;
    }

    if (spec.kind === 'ruined_belltower') {
      // Cracked 4-pier Gothic Stone Bell-Arch + Suspended Lathe Iron Bell + Shattered Spire Crown
      const daisGeom = new THREE.CylinderGeometry(3.15, 3.55, 0.72, 10);
      batcher.add(daisGeom, darkIronMat, composeMat4(0, 0.34, 0, 0, 0, 0, 1, 1, 1, parentMat), {
        castShadow: true,
        receiveShadow: true,
        accentHex: pal.wireAccent,
        inkThreshold: 22,
      });
      daisGeom.dispose();

      const pierGeom = new THREE.CylinderGeometry(0.54, 0.72, 8.6, 10);
      const pierCapGeom = new THREE.BoxGeometry(1.45, 0.52, 1.45);
      const pierOffsets: Array<[number, number]> = [
        [-1.95, -1.65],
        [1.95, -1.65],
        [-1.95, 1.65],
        [1.95, 1.65],
      ];
      for (const [px, pz] of pierOffsets) {
        batcher.add(pierGeom, trimMat, composeMat4(px, 4.7, pz, 0, 0, 0, 1, 1, 1, parentMat), {
          castShadow: true,
          accentHex: pal.wireAccent,
          inkThreshold: 24,
        });
        batcher.add(pierCapGeom, darkIronMat, composeMat4(px, 9.1, pz, 0, 0, 0, 1, 1, 1, parentMat), {
          accentHex: pal.wireAccent,
          inkThreshold: 18,
        });
      }
      pierGeom.dispose();
      pierCapGeom.dispose();

      // Vaulted stone belfry arches & timber-iron yoke beam
      const archXGeom = new THREE.TorusGeometry(1.95, 0.36, 10, 24, Math.PI);
      const yokeGeom = new THREE.BoxGeometry(4.6, 0.52, 0.68);
      for (const pz of [-1.65, 1.65]) {
        batcher.add(archXGeom, trimMat, composeMat4(0, 9.0, pz, 0, 0, 0, 1, 1, 1, parentMat), {
          castShadow: true,
          accentHex: pal.wireAccent,
          inkThreshold: 24,
        });
      }
      batcher.add(yokeGeom, darkIronMat, composeMat4(0, 8.45, 0, 0, 0, 0, 1, 1, 1, parentMat), {
        accentHex: 0xfacc15,
        inkThreshold: 18,
      });
      archXGeom.dispose();
      yokeGeom.dispose();

      // Lathe-sculpted hanging gothic dark-iron bell with glowing fracture rune band
      const bellProfile = [
        new THREE.Vector2(0.05, 2.35),
        new THREE.Vector2(0.55, 2.25),
        new THREE.Vector2(0.75, 1.75),
        new THREE.Vector2(0.88, 1.05),
        new THREE.Vector2(1.18, 0.45),
        new THREE.Vector2(1.42, 0.08),
        new THREE.Vector2(1.26, 0.0),
      ];
      const bellGeom = new THREE.LatheGeometry(bellProfile, 20);
      const bellRuneGeom = new THREE.TorusGeometry(1.12, 0.08, 8, 20);
      const clapperGeom = new THREE.SphereGeometry(0.32, 10, 8);
      const runeMat = getBasicMat(0xfacc15);
      batcher.add(bellGeom, darkIronMat, composeMat4(0, 5.55, 0, 0, 0, 0.12, 1, 1, 1, parentMat), {
        castShadow: true,
        accentHex: 0xfacc15,
        inkThreshold: 28,
      });
      batcher.add(bellRuneGeom, runeMat, composeMat4(0.06, 6.08, 0, Math.PI * 0.5, 0, 0.12, 1, 1, 1, parentMat), {
        ink: false,
      });
      batcher.add(clapperGeom, runeMat, composeMat4(0.18, 5.45, 0, 0, 0, 0, 1, 1, 1, parentMat), {
        ink: false,
      });
      bellGeom.dispose();
      bellRuneGeom.dispose();
      clapperGeom.dispose();

      // Jagged shattered gothic spire crown on roof + fallen masonry rubble blocks
      const spireGeom = new THREE.ConeGeometry(2.05, 4.4, 6);
      batcher.add(spireGeom, trimMat, composeMat4(-0.35, 11.4, -0.2, 0.14, 0.4, -0.18, 1, 1, 1, parentMat), {
        castShadow: true,
        accentHex: pal.wireAccent,
        inkThreshold: 22,
      });
      spireGeom.dispose();

      const rubbleGeom = new THREE.DodecahedronGeometry(0.78, 0);
      batcher.add(rubbleGeom, trimMat, composeMat4(-2.7, 0.45, 2.2, 0.4, 0.7, 0.2, 1.2, 0.7, 1.0, parentMat), {
        inkThreshold: 24,
      });
      batcher.add(rubbleGeom, darkIronMat, composeMat4(2.8, 0.42, -1.9, 0.8, 0.3, 0.5, 1.0, 0.65, 1.15, parentMat), {
        inkThreshold: 24,
      });
      rubbleGeom.dispose();
    }
  }

  /**
   * Builds a terrain-hugging glowing GlitchBorn fracture fissure ribbon across stone decks & terraces.
   */
  private buildGlitchFissure(fissure: GlitchFissureSpec, layout: HandcraftedLevelLayout): void {
    if (fissure.points.length < 2) return;
    const curvePts = fissure.points.map(
      (p) => new THREE.Vector3(p.x, getElevationAtWorld(p.x, p.y, layout), p.y),
    );
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const samples = Math.max(24, fissure.points.length * 10);

    const buildRibbon = (halfW: number, yLift: number, mat: THREE.Material) => {
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= samples; i += 1) {
        const u = i / samples;
        const p = curve.getPoint(u);
        const tan = curve.getTangent(u);
        const len = Math.hypot(tan.x, tan.z) || 1;
        const nx = -tan.z / len;
        const nz = tan.x / len;
        // Organic taper at ends + micro tectonic zig-zag width pulse
        const taper = Math.sin(u * Math.PI);
        const jag = 0.78 + 0.32 * Math.sin(i * 2.3 + fissure.id.length);
        const w = Math.max(0.06, halfW * taper * jag);
        const jitter = Math.sin(i * 3.7) * 0.22 * taper;
        const cx = p.x + nx * jitter;
        const cz = p.z + nz * jitter;
        const elev = getElevationAtWorld(cx, cz, layout) + yLift;
        pos.push(cx - nx * w, elev, cz - nz * w, cx + nx * w, elev, cz + nz * w);
      }
      for (let i = 0; i < samples; i += 1) {
        const a = i * 2;
        idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      this.worldDisposables.geoms.push(g);
      this.worldGroup.add(new THREE.Mesh(g, mat));
    };

    const crackMat = new THREE.MeshBasicMaterial({
      color: 0x09090d,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(fissure.color),
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.worldDisposables.mats.push(crackMat, glowMat);

    buildRibbon(fissure.width * 1.15, 0.045, crackMat);
    buildRibbon(fissure.width * 0.48, 0.062, glowMat);
  }

  /**
   * Builds a floating fractured obsidian monolith hovering outside the outer perimeter cliffs,
   * tethered back to its cliff headland anchor by a drooping 3D catenary iron chain.
   */
  private buildFloatingAbyssMonolith(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    mono: AbyssMonolithSpec,
    cliffMat: THREE.Material,
    darkIronMat: THREE.Material,
    pal: BiomeThemePalette,
  ): void {
    const accentHex = mono.accentColor ? new THREE.Color(mono.accentColor).getHex() : pal.wireAccent;
    const runeMat = getBasicMat(accentHex);

    // Inverted crystalline basalt root + faceted upper rock crown + glowing vertical rune vein
    const rootGeom = new THREE.ConeGeometry(mono.radius, mono.height * 0.76, 7);
    const crownGeom = new THREE.CylinderGeometry(mono.radius * 0.68, mono.radius * 1.02, mono.height * 0.28, 7);
    const spireTipGeom = new THREE.ConeGeometry(mono.radius * 0.42, mono.height * 0.24, 6);
    const runeBandGeom = new THREE.TorusGeometry(mono.radius * 0.82, 0.14, 8, 16);

    const rotSeed = (mono.x * 0.13 + mono.y * 0.07) % (Math.PI * 2);
    batcher.add(
      rootGeom,
      cliffMat,
      composeMat4(mono.x, mono.elevationY - mono.height * 0.36, mono.y, Math.PI, rotSeed, 0),
      { accentHex, inkThreshold: 26 },
    );
    batcher.add(
      crownGeom,
      darkIronMat,
      composeMat4(mono.x, mono.elevationY + mono.height * 0.12, mono.y, 0, rotSeed, 0),
      { accentHex, inkThreshold: 24 },
    );
    batcher.add(
      spireTipGeom,
      cliffMat,
      composeMat4(mono.x, mono.elevationY + mono.height * 0.36, mono.y, 0.08, rotSeed + 0.5, -0.06),
      { accentHex, inkThreshold: 26 },
    );
    batcher.add(
      runeBandGeom,
      runeMat,
      composeMat4(mono.x, mono.elevationY + 0.65, mono.y, Math.PI * 0.5, 0, 0),
      { ink: false },
    );
    rootGeom.dispose();
    crownGeom.dispose();
    spireTipGeom.dispose();
    runeBandGeom.dispose();

    // Heavy iron anchor bollard bolted to outer cliff headland
    const bollardGeom = new THREE.CylinderGeometry(0.68, 0.92, 1.65, 8);
    batcher.add(bollardGeom, darkIronMat, composeMat4(mono.anchorX, 0.72, mono.anchorY), {
      accentHex,
      inkThreshold: 20,
    });
    bollardGeom.dispose();

    // 3D Catenary Iron Chain linking cliff headland bollard to floating monolith collar
    const pStart = new THREE.Vector3(mono.anchorX, 1.05, mono.anchorY);
    const pEnd = new THREE.Vector3(mono.x, mono.elevationY + 0.55, mono.y);
    const spanDist = pStart.distanceTo(pEnd);
    const sag = Math.min(7.5, spanDist * 0.22);
    const catPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i += 1) {
      const u = i / 8;
      const p = new THREE.Vector3().lerpVectors(pStart, pEnd, u);
      p.y -= Math.sin(u * Math.PI) * sag;
      catPts.push(p);
    }
    const chainCurve = new THREE.CatmullRomCurve3(catPts);
    const chainCoreGeom = new THREE.TubeGeometry(chainCurve, 12, 0.16, 5, false);
    batcher.add(chainCoreGeom, darkIronMat, composeMat4(0, 0, 0), { ink: false });
    chainCoreGeom.dispose();

    // Spaced heavy 3D iron chain links along the catenary curve
    const linkGeom = new THREE.TorusGeometry(0.42, 0.13, 5, 8);
    const linkCount = Math.max(6, Math.floor(spanDist / 3.0));
    for (let i = 1; i < linkCount; i += 1) {
      const u = i / linkCount;
      const pt = chainCurve.getPoint(u);
      const tan = chainCurve.getTangent(u);
      const yaw = Math.atan2(tan.x, tan.z);
      const pitch = -Math.asin(Math.max(-0.98, Math.min(0.98, tan.y)));
      const roll = i % 2 === 0 ? 0 : Math.PI * 0.5;
      batcher.add(
        linkGeom,
        darkIronMat,
        composeMat4(pt.x, pt.y, pt.z, pitch, yaw, roll),
        { ink: false },
      );
    }
    linkGeom.dispose();
  }

  /**
   * Builds a flowing additive whitewater shoreline foam ribbon hugging the inner canyon bank edge.
   */
  private buildRiverShoreFoam(riverPoly: LevelPoint[], waterY: number): void {
    if (!this.foamTex || riverPoly.length < 6) return;
    const n = riverPoly.length;
    // Compute signed area to orient inward bank normal consistently
    let signedArea = 0;
    for (let i = 0; i < n; i += 1) {
      const a = riverPoly[i];
      const b = riverPoly[(i + 1) % n];
      signedArea += a.x * b.y - b.x * a.y;
    }
    const inwardSign = signedArea > 0 ? 1 : -1;
    const foamW = 1.65;

    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    let accumDist = 0;

    for (let i = 0; i <= n; i += 1) {
      const prev = riverPoly[(i - 1 + n) % n];
      const curr = riverPoly[i % n];
      const next = riverPoly[(i + 1) % n];
      if (i > 0) accumDist += Math.hypot(curr.x - prev.x, curr.y - prev.y);
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const tLen = Math.hypot(tx, ty) || 1;
      const inX = (-ty / tLen) * inwardSign;
      const inY = (tx / tLen) * inwardSign;

      const uCoord = accumDist * 0.14;
      pos.push(
        curr.x, waterY + 0.04, curr.y,
        curr.x + inX * foamW, waterY + 0.04, curr.y + inY * foamW,
      );
      uvs.push(uCoord, 0, uCoord, 1);
    }

    for (let i = 0; i < n; i += 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }

    const foamGeom = new THREE.BufferGeometry();
    foamGeom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    foamGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    foamGeom.setIndex(idx);
    foamGeom.computeVertexNormals();

    const foamMat = new THREE.MeshBasicMaterial({
      map: this.foamTex,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.worldDisposables.geoms.push(foamGeom);
    this.worldDisposables.mats.push(foamMat);
    this.worldGroup.add(new THREE.Mesh(foamGeom, foamMat));
  }

  private buildChokeGate(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    gate: ChokeGateSpec,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    pal: BiomeThemePalette,
  ): void {
    const parentMat = composeMat4(
      gate.x,
      gate.elevation,
      gate.y,
      0,
      gate.orientation === 'vertical' ? Math.PI * 0.5 : 0,
      0,
    );

    const pillarH = Math.min(5.4, gate.archHeight);
    const plinthGeom = new THREE.BoxGeometry(1.75, 0.72, 1.85);
    const pGeom = new THREE.CylinderGeometry(0.68, 0.84, pillarH, 16);
    const capGeom = new THREE.BoxGeometry(1.65, 0.55, 1.75);
    const archGeom = new THREE.TorusGeometry(gate.halfSpan, 0.44, 12, 32, Math.PI);
    const crestGeom = new THREE.OctahedronGeometry(0.68, 0);
    const crestMat = getBasicMat(pal.wireAccent);

    for (const side of [-1, 1]) {
      const px = side * gate.halfSpan;
      batcher.add(
        plinthGeom,
        darkIronMat,
        composeMat4(px, 0.36, 0, 0, 0, 0, 1, 1, 1, parentMat),
        { accentHex: pal.secondaryAccent, inkThreshold: 16 },
      );
      batcher.add(
        pGeom,
        trimMat,
        composeMat4(px, pillarH * 0.5 + 0.35, 0, 0, 0, 0, 1, 1, 1, parentMat),
        { castShadow: true, accentHex: pal.secondaryAccent, inkThreshold: 24 },
      );
      batcher.add(
        capGeom,
        darkIronMat,
        composeMat4(px, pillarH + 0.55, 0, 0, 0, 0, 1, 1, 1, parentMat),
        { accentHex: pal.wireAccent, inkThreshold: 16 },
      );
    }

    batcher.add(
      archGeom,
      darkIronMat,
      composeMat4(0, pillarH + 0.35, 0, 0, 0, 0, 1, 1, 1, parentMat),
      { castShadow: true, accentHex: pal.wireAccent, inkThreshold: 20 },
    );
    batcher.add(
      crestGeom,
      crestMat,
      composeMat4(0, pillarH + gate.halfSpan + 0.42, 0, 0, 0, 0, 1, 1, 1, parentMat),
      { accentHex: pal.secondaryAccent, inkThreshold: 16 },
    );

    plinthGeom.dispose();
    pGeom.dispose();
    capGeom.dispose();
    archGeom.dispose();
    crestGeom.dispose();
  }

  private buildObstacleProp(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    obs: LevelObstacleSpec,
    layout: HandcraftedLevelLayout,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    pal: BiomeThemePalette,
  ): void {
    // Skip physics-only bridge parapet & bridge corner tower colliders (rendered by buildBridgeFromSpec)
    if (
      obs.visualHidden ||
      obs.role === 'bridge_parapet' ||
      obs.id.includes('_parapet') ||
      obs.id.includes('_bridge_pillar_')
    ) {
      return;
    }

    const baseY = getElevationAtWorld(obs.x, obs.y, layout);
    const role = obs.role;

    // 4x Detail Ossuary Stone Well with 32-segment masonry, double torus rim & wrought-iron winch arch
    if (role === 'well' || obs.kind === 'well') {
      const rad = obs.radius ?? Math.max(obs.halfW, 2.6);
      const stepGeom = new THREE.CylinderGeometry(rad * 1.12, rad * 1.24, 0.42, 24);
      const wellGeom = new THREE.CylinderGeometry(rad * 0.92, rad * 1.04, 1.72, 32);
      const rimGeom = new THREE.TorusGeometry(rad * 0.94, 0.24, 12, 36);
      const waterGeom = new THREE.CircleGeometry(rad * 0.84, 32);
      const gantryArchGeom = new THREE.TorusGeometry(rad * 0.96, 0.16, 10, 28, Math.PI);
      const winchDrumGeom = new THREE.CylinderGeometry(0.24, 0.24, rad * 1.6, 12);
      const waterMat = getBasicMat(0x22d3ee);

      batcher.add(stepGeom, darkIronMat, composeMat4(obs.x, baseY + 0.21, obs.y), {
        accentHex: pal.secondaryAccent,
        inkThreshold: 24,
      });
      batcher.add(wellGeom, trimMat, composeMat4(obs.x, baseY + 0.98, obs.y), {
        castShadow: true,
        accentHex: pal.wireAccent,
        inkThreshold: 26,
      });
      batcher.add(rimGeom, darkIronMat, composeMat4(obs.x, baseY + 1.84, obs.y, Math.PI * 0.5, 0, 0), {
        accentHex: pal.secondaryAccent,
        inkThreshold: 24,
      });
      batcher.add(waterGeom, waterMat, composeMat4(obs.x, baseY + 1.86, obs.y, -Math.PI * 0.5, 0, 0), {
        ink: false,
      });
      batcher.add(gantryArchGeom, darkIronMat, composeMat4(obs.x, baseY + 1.84, obs.y), {
        accentHex: pal.secondaryAccent,
        inkThreshold: 20,
      });
      batcher.add(
        winchDrumGeom,
        trimMat,
        composeMat4(obs.x, baseY + 1.84 + rad * 0.62, obs.y, 0, 0, Math.PI * 0.5),
        { accentHex: pal.wireAccent, inkThreshold: 22 },
      );

      stepGeom.dispose();
      wellGeom.dispose();
      rimGeom.dispose();
      waterGeom.dispose();
      gantryArchGeom.dispose();
      winchDrumGeom.dispose();

      // Glowing arcane well rune decal + additive glow halo (replaces expensive PointLight)
      const decalTex = getCachedZoneDecalTexture(0x22d3ee, pal.wireAccent, 12);
      const decalGeom = new THREE.CircleGeometry(rad * 1.75, 32);
      const decalMat = new THREE.MeshBasicMaterial({
        map: decalTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const haloGeom = new THREE.CircleGeometry(rad * 2.4, 24);
      const haloMat = new THREE.MeshBasicMaterial({
        map: getSoftGlowTexture(),
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.worldDisposables.geoms.push(decalGeom, haloGeom);
      this.worldDisposables.mats.push(decalMat, haloMat);

      const decal = new THREE.Mesh(decalGeom, decalMat);
      decal.rotation.x = -Math.PI * 0.5;
      decal.position.set(obs.x, baseY + 0.04, obs.y);

      const halo = new THREE.Mesh(haloGeom, haloMat);
      halo.rotation.x = -Math.PI * 0.5;
      halo.position.set(obs.x, baseY + 1.92, obs.y);
      this.worldGroup.add(decal, halo);
      return;
    }

    if (
      role === 'pit' ||
      obs.kind === 'mri_pit' ||
      obs.kind === 'gear_crater' ||
      obs.kind === 'dragon_core_pit'
    ) {
      const pitMat = getBasicMat(0x05030a);
      if (obs.polygon && obs.polygon.length >= 3) {
        const pShape = makeFlatUpShape(obs.polygon);
        const pitGeom = new THREE.ShapeGeometry(pShape, 16);
        pitGeom.rotateX(-Math.PI * 0.5);
        batcher.add(pitGeom, pitMat, composeMat4(0, baseY + 0.05, 0), { ink: false });
        pitGeom.dispose();

        const rimPts = obs.polygon.map((p) => new THREE.Vector3(p.x, baseY + 0.14, p.y));
        const rimGeom = new THREE.BufferGeometry().setFromPoints(rimPts);
        const rimMat = new THREE.LineBasicMaterial({ color: pal.secondaryAccent });
        this.worldDisposables.geoms.push(rimGeom);
        this.worldDisposables.mats.push(rimMat);
        this.worldGroup.add(new THREE.LineLoop(rimGeom, rimMat));
      } else {
        const r = obs.radius ?? Math.max(obs.halfW, 2.2);
        const pitGeom = new THREE.CircleGeometry(r, 32);
        batcher.add(pitGeom, pitMat, composeMat4(obs.x, baseY + 0.05, obs.y, -Math.PI * 0.5, 0, 0), {
          ink: false,
        });
        pitGeom.dispose();
      }

      const innerR = Math.min(obs.halfW, obs.halfH) * 0.78;
      if (obs.kind === 'gear_crater' || obs.kind === 'dragon_core_pit') {
        const ringGeom = new THREE.TorusGeometry(Math.max(1.2, innerR), 0.24, 12, 36);
        const ringMat = getBasicMat(pal.secondaryAccent);
        this.worldDisposables.geoms.push(ringGeom);
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(obs.x, baseY + 0.14, obs.y);
        this.animatedSpinners.push(ring);
        this.worldGroup.add(ring);
      }
      return;
    }

    const propHeight = Math.max(
      1.2,
      Math.min(
        5.2,
        obs.heightUnits ||
          (role === 'ruin_pillar' ? 4.6 : role === 'wall' ? 2.8 : role === 'desk' ? 1.7 : 2.1),
      ),
    );

    const isMetalProp = obs.spriteKey?.startsWith('sf_') || role === 'stretcher';
    const mat = isMetalProp ? darkIronMat : trimMat;
    const accent = role === 'ruin_pillar' || isMetalProp ? pal.secondaryAccent : pal.wireAccent;

    // 4x Detail Fluted Ruined Gothic Column (stepped plinth + torus molding + 24-seg shaft + cracked capital)
    if (obs.shape === 'circle' && obs.radius) {
      const r = obs.radius;
      const plinthGeom = new THREE.BoxGeometry(r * 2.15, 0.62, r * 2.15);
      const moldingGeom = new THREE.TorusGeometry(r * 0.96, 0.22, 10, 24);
      const shaftGeom = new THREE.CylinderGeometry(r * 0.78, r * 0.92, propHeight - 0.85, 24);
      const capGeom = new THREE.CylinderGeometry(r * 1.08, r * 0.8, 0.58, 12);

      batcher.add(plinthGeom, darkIronMat, composeMat4(obs.x, baseY + 0.31, obs.y), {
        castShadow: true,
        receiveShadow: true,
        accentHex: accent,
        inkThreshold: 18,
      });
      batcher.add(
        moldingGeom,
        darkIronMat,
        composeMat4(obs.x, baseY + 0.68, obs.y, Math.PI * 0.5, 0, 0),
        { ink: false },
      );
      batcher.add(
        shaftGeom,
        mat,
        composeMat4(obs.x, baseY + 0.62 + (propHeight - 0.85) * 0.5, obs.y),
        {
          castShadow: true,
          receiveShadow: true,
          accentHex: accent,
          inkThreshold: 24,
        },
      );
      batcher.add(
        capGeom,
        darkIronMat,
        composeMat4(obs.x, baseY + propHeight - 0.05, obs.y, 0, 0, 0.07),
        {
          castShadow: true,
          accentHex: pal.wireAccent,
          inkThreshold: 20,
        },
      );

      plinthGeom.dispose();
      moldingGeom.dispose();
      shaftGeom.dispose();
      capGeom.dispose();
      return;
    }

    if (obs.shape === 'polygon' && obs.polygon && obs.polygon.length >= 3) {
      const shape = makeExtrudeDownShape(obs.polygon);
      const geom = new THREE.ExtrudeGeometry(shape, {
        depth: propHeight,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.08,
        bevelSegments: 3,
      });
      geom.rotateX(Math.PI * 0.5);
      batcher.add(geom, mat, composeMat4(0, baseY + propHeight, 0), {
        castShadow: true,
        receiveShadow: true,
        accentHex: accent,
        inkThreshold: 20,
      });
      geom.dispose();
      return;
    }

    // Rect or OBB
    const w = Math.max(0.8, obs.halfW * 2);
    const d = Math.max(0.8, obs.halfH * 2);
    const geom = new THREE.BoxGeometry(w, propHeight, d);
    batcher.add(
      geom,
      mat,
      composeMat4(obs.x, baseY + propHeight * 0.5, obs.y, 0, obs.angleRad ? -obs.angleRad : 0, 0),
      {
        castShadow: true,
        receiveShadow: true,
        accentHex: accent,
        inkThreshold: 18,
      },
    );
    geom.dispose();
  }

  private buildEmberGrate(
    batcher: StaticWorldBatcher,
    grate: EmberGrateSpec,
    baseY: number,
    darkIronMat: THREE.Material,
  ): void {
    const w = grate.halfW * 2;
    const d = grate.halfH * 2;

    const frameGeom = new THREE.BoxGeometry(w + 0.55, 0.24, d + 0.55);
    const barXGeom = new THREE.BoxGeometry(w, 0.14, 0.18);
    const barZGeom = new THREE.BoxGeometry(0.18, 0.14, d);

    batcher.add(frameGeom, darkIronMat, composeMat4(grate.x, baseY + 0.08, grate.y), {
      accentHex: 0xf97316,
      inkThreshold: 18,
    });
    for (let i = -2; i <= 2; i += 1) {
      batcher.add(
        barXGeom,
        darkIronMat,
        composeMat4(grate.x, baseY + 0.26, grate.y + (i / 2.4) * grate.halfH),
        { ink: false },
      );
      batcher.add(
        barZGeom,
        darkIronMat,
        composeMat4(grate.x + (i / 2.4) * grate.halfW, baseY + 0.26, grate.y),
        { ink: false },
      );
    }
    frameGeom.dispose();
    barXGeom.dispose();
    barZGeom.dispose();

    // Animated glowing ember bed & heat flare
    const coreGeom = new THREE.PlaneGeometry(w - 0.1, d - 0.1);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x9a3412 });
    const flareGeom = new THREE.CircleGeometry(Math.max(grate.halfW, grate.halfH) * 1.15, 24);
    const flareMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.worldDisposables.geoms.push(coreGeom, flareGeom);
    this.worldDisposables.mats.push(coreMat, flareMat);

    const core = new THREE.Mesh(coreGeom, coreMat);
    core.rotation.x = -Math.PI * 0.5;
    core.position.set(grate.x, baseY + 0.21, grate.y);

    const flareMesh = new THREE.Mesh(flareGeom, flareMat);
    flareMesh.rotation.x = -Math.PI * 0.5;
    flareMesh.position.set(grate.x, baseY + 0.34, grate.y);

    this.worldGroup.add(core, flareMesh);
    this.emberGrateVisuals.push({
      coreMat,
      flareMesh,
      flareMat,
      cycleSec: grate.cycleSec,
      phaseOffset: grate.phaseOffset,
    });
  }

  private buildMistVent(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    mv: MistVentZoneSpec,
    baseY: number,
    darkIronMat: THREE.Material,
  ): void {
    const collarGeom = new THREE.CylinderGeometry(1.15, 1.5, 0.34, 12);
    const grilleGeom = new THREE.CircleGeometry(0.95, 16);
    const grilleMat = getBasicMat(0x84cc16);

    batcher.add(collarGeom, darkIronMat, composeMat4(mv.x, baseY + 0.17, mv.y), {
      accentHex: 0x84cc16,
      inkThreshold: 20,
    });
    batcher.add(grilleGeom, grilleMat, composeMat4(mv.x, baseY + 0.35, mv.y, -Math.PI * 0.5, 0, 0), {
      ink: false,
    });
    collarGeom.dispose();
    grilleGeom.dispose();

    const ventTex = getCachedZoneDecalTexture(0x84cc16, 0xa855f7, 8);
    const ventGeom = new THREE.CircleGeometry(mv.radius, 32);
    const ventMat = new THREE.MeshBasicMaterial({
      map: ventTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.worldDisposables.geoms.push(ventGeom);
    this.worldDisposables.mats.push(ventMat);

    const mistMesh = new THREE.Mesh(ventGeom, ventMat);
    mistMesh.rotation.x = -Math.PI * 0.5;
    mistMesh.position.set(mv.x, baseY + 0.05, mv.y);
    this.animatedSpinners.push(mistMesh);
    this.worldGroup.add(mistMesh);
  }

  private buildArcanePulseTrap(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    trap: ArcanePulseTrapSpec,
    baseY: number,
    darkIronMat: THREE.Material,
  ): void {
    const outerRingGeom = new THREE.TorusGeometry(trap.radius * 0.94, 0.15, 10, 36);
    const spireGeom = new THREE.CylinderGeometry(0.42, 0.74, 0.48, 12);
    const outerMat = getBasicMat(0x22e5ff);

    batcher.add(
      outerRingGeom,
      outerMat,
      composeMat4(trap.x, baseY + 0.14, trap.y, Math.PI * 0.5, 0, 0),
      { ink: false },
    );
    batcher.add(spireGeom, darkIronMat, composeMat4(trap.x, baseY + 0.24, trap.y), {
      accentHex: 0x22e5ff,
      inkThreshold: 20,
    });
    outerRingGeom.dispose();
    spireGeom.dispose();

    const crystalGeom = new THREE.OctahedronGeometry(0.46, 0);
    const waveGeom = new THREE.RingGeometry(0.76, 1.0, 36);
    const crystalMat = getBasicMat(0xd946ef);
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x22e5ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const decalTex = getCachedZoneDecalTexture(0x22e5ff, 0xa855f7, 8);
    const decalGeom = new THREE.CircleGeometry(trap.radius, 32);
    const decalMat = new THREE.MeshBasicMaterial({
      map: decalTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.worldDisposables.geoms.push(crystalGeom, waveGeom, decalGeom);
    this.worldDisposables.mats.push(waveMat, decalMat);

    const decal = new THREE.Mesh(decalGeom, decalMat);
    decal.rotation.x = -Math.PI * 0.5;
    decal.position.set(trap.x, baseY + 0.05, trap.y);

    const crystalBaseY = baseY + 0.96;
    const crystalMesh = new THREE.Mesh(crystalGeom, crystalMat);
    crystalMesh.position.set(trap.x, crystalBaseY, trap.y);
    this.addInkWireframe(crystalMesh, 0x22e5ff);

    const waveMesh = new THREE.Mesh(waveGeom, waveMat);
    waveMesh.rotation.x = -Math.PI * 0.5;
    waveMesh.position.set(trap.x, baseY + 0.18, trap.y);

    this.worldGroup.add(decal, crystalMesh, waveMesh);
    this.arcaneTrapVisuals.push({
      waveMesh,
      waveMat,
      crystalMesh,
      crystalBaseY,
      periodBeats: trap.periodBeats,
      phaseOffset: trap.phaseOffset,
      radius: trap.radius,
    });
  }

  private buildBackgroundHorizon(
    batcher: StaticWorldBatcher,
    pal: BiomeThemePalette,
    biomeId: string,
    worldW: number,
    worldH: number,
  ): void {
    const horizonMat = new THREE.MeshToonMaterial({
      color: pal.cliffHex,
      emissive: pal.wireAccent,
      emissiveIntensity: 0.16,
      gradientMap: this.toonGrad,
    });
    this.worldDisposables.mats.push(horizonMat);

    const mesaGeom = new THREE.CylinderGeometry(5.8, 8.2, 20, 12);
    const plinthGeom = new THREE.CylinderGeometry(4.2, 5.8, 6.8, 12);
    const spireGeom = new THREE.ConeGeometry(2.8, 14.5, 10);

    const baseRx = Math.max(72, worldW * 0.5 + 18);
    const baseRz = Math.max(54, worldH * 0.5 + 18);
    const count = 20;

    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2;
      const isSouthCameraSide = Math.sin(ang) > 0.3;
      const extra = isSouthCameraSide ? 14 : i % 2 === 0 ? 4 : 12;
      const hx = Math.cos(ang) * (baseRx + extra);
      const hz = Math.sin(ang) * (baseRz + extra * 0.85);

      batcher.add(
        mesaGeom,
        horizonMat,
        composeMat4(hx, isSouthCameraSide ? -16.5 : -6.2 + (i % 3) * 1.5, hz, 0, ang, 0),
        { accentHex: pal.secondaryAccent, inkThreshold: 20 },
      );

      if (!isSouthCameraSide && biomeId !== 'track_02_fateful' && i % 2 === 0) {
        batcher.add(
          plinthGeom,
          horizonMat,
          composeMat4(hx, 3.6 + (i % 3) * 1.3, hz, 0, ang + 0.35, 0),
          { accentHex: pal.secondaryAccent, inkThreshold: 20 },
        );
        batcher.add(
          spireGeom,
          horizonMat,
          composeMat4(hx, 11.4 + (i % 3) * 1.6, hz),
          { accentHex: pal.wireAccent, inkThreshold: 20 },
        );
      }
    }

    mesaGeom.dispose();
    plinthGeom.dispose();
    spireGeom.dispose();

    const abyssSize = Math.max(420, worldW * 3.2);
    const abyssGeom = new THREE.PlaneGeometry(abyssSize, abyssSize);
    const abyssMat = new THREE.MeshBasicMaterial({ color: pal.bgHex });
    this.worldDisposables.geoms.push(abyssGeom);
    this.worldDisposables.mats.push(abyssMat);
    const abyss = new THREE.Mesh(abyssGeom, abyssMat);
    abyss.rotation.x = -Math.PI * 0.5;
    abyss.position.y = -8.5;
    this.worldGroup.add(abyss);
  }

  private placeRiskShrineAndArch(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    shrineX: number,
    shrineZ: number,
    shrineY: number,
    archX: number,
    archZ: number,
    archY: number,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    pal: BiomeThemePalette,
  ): void {
    // 1. 4x Detail Blood-Obsidian Risk Shrine (2-tier 16-seg dais + orbiting halo rings)
    const daisGeom = new THREE.CylinderGeometry(2.45, 2.85, 0.52, 16);
    const pedGeom = new THREE.CylinderGeometry(1.5, 1.92, 1.55, 12);
    const ringGeom = new THREE.TorusGeometry(3.8, 0.14, 10, 36);
    const ringMat = getBasicMat(pal.wireAccent);

    batcher.add(daisGeom, trimMat, composeMat4(shrineX, shrineY + 0.26, shrineZ), {
      accentHex: pal.wireAccent,
      inkThreshold: 22,
    });
    batcher.add(pedGeom, darkIronMat, composeMat4(shrineX, shrineY + 1.08, shrineZ), {
      castShadow: true,
      accentHex: pal.secondaryAccent,
      inkThreshold: 20,
    });
    batcher.add(ringGeom, ringMat, composeMat4(shrineX, shrineY + 0.1, shrineZ, Math.PI * 0.5, 0, 0), {
      ink: false,
    });
    daisGeom.dispose();
    pedGeom.dispose();
    ringGeom.dispose();

    const crystalGeom = new THREE.OctahedronGeometry(0.95, 1);
    const haloGeom = new THREE.TorusGeometry(1.65, 0.09, 10, 32);
    const shrineMat = new THREE.MeshToonMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.98,
      gradientMap: this.toonGrad,
    });
    this.worldDisposables.geoms.push(crystalGeom, haloGeom);
    this.worldDisposables.mats.push(shrineMat);

    this.shrineBaseY = shrineY + 3.05;
    this.shrineCrystal = new THREE.Mesh(crystalGeom, shrineMat);
    this.shrineCrystal.position.set(shrineX, this.shrineBaseY, shrineZ);
    this.addInkWireframe(this.shrineCrystal);

    const halo = new THREE.Mesh(haloGeom, ringMat);
    halo.position.set(shrineX, this.shrineBaseY, shrineZ);
    halo.rotation.x = Math.PI * 0.38;
    this.animatedSpinners.push(halo);

    // Fixed PointLight #1: Risk Shrine
    this.shrineLight = new THREE.PointLight(0xf43f5e, 26, 28, 1.45);
    this.shrineLight.position.set(shrineX, shrineY + 3.4, shrineZ);
    this.worldGroup.add(this.shrineCrystal, halo, this.shrineLight);

    // 2. 4x Detail Gothic Extraction Rift Archway
    const pPlinthGeom = new THREE.BoxGeometry(1.75, 0.72, 1.85);
    const pGeom = new THREE.CylinderGeometry(0.68, 0.84, 5.2, 16);
    const archSpanGeom = new THREE.TorusGeometry(2.75, 0.42, 12, 36, Math.PI);

    for (const sx of [-2.75, 2.75]) {
      batcher.add(pPlinthGeom, darkIronMat, composeMat4(archX + sx, archY + 0.36, archZ), {
        accentHex: pal.secondaryAccent,
        inkThreshold: 16,
      });
      batcher.add(pGeom, trimMat, composeMat4(archX + sx, archY + 2.9, archZ), {
        castShadow: true,
        accentHex: pal.secondaryAccent,
        inkThreshold: 24,
      });
    }
    batcher.add(archSpanGeom, darkIronMat, composeMat4(archX, archY + 5.25, archZ), {
      accentHex: pal.wireAccent,
      inkThreshold: 20,
    });
    pPlinthGeom.dispose();
    pGeom.dispose();
    archSpanGeom.dispose();

    const swirlGeom = new THREE.TorusGeometry(2.35, 0.22, 12, 36);
    const discGeom = new THREE.CircleGeometry(2.28, 32);
    const portalMat = new THREE.MeshBasicMaterial({
      color: pal.wireAccent,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    this.worldDisposables.geoms.push(swirlGeom, discGeom);
    this.worldDisposables.mats.push(portalMat);

    const disc = new THREE.Mesh(discGeom, portalMat);
    disc.position.set(archX, archY + 2.9, archZ);
    this.portalSwirl = new THREE.Mesh(swirlGeom, portalMat);
    this.portalSwirl.position.set(archX, archY + 2.9, archZ + 0.14);

    // Fixed PointLight #2: Extraction Rift Arch
    const portalLight = new THREE.PointLight(pal.wireAccent, 30, 32, 1.45);
    portalLight.position.set(archX, archY + 3.6, archZ + 1.3);
    this.worldGroup.add(disc, this.portalSwirl, portalLight);
  }

  private addBrazier(
    batcher: StaticWorldBatcher,
    getBasicMat: (hex: number) => THREE.MeshBasicMaterial,
    bx: number,
    by: number,
    bz: number,
    darkIronMat: THREE.Material,
    colorHex = 0xff922e,
    i = 0,
  ): void {
    const baseGeom = new THREE.CylinderGeometry(0.68, 0.92, 0.42, 12);
    const bowlGeom = new THREE.CylinderGeometry(0.95, 0.56, 1.35, 16);
    const collarGeom = new THREE.TorusGeometry(0.96, 0.12, 8, 20);

    batcher.add(baseGeom, darkIronMat, composeMat4(bx, by + 0.21, bz), { inkThreshold: 20 });
    batcher.add(bowlGeom, darkIronMat, composeMat4(bx, by + 0.98, bz), {
      castShadow: true,
      accentHex: colorHex,
      inkThreshold: 24,
    });
    batcher.add(collarGeom, darkIronMat, composeMat4(bx, by + 1.62, bz, Math.PI * 0.5, 0, 0), {
      ink: false,
    });
    baseGeom.dispose();
    bowlGeom.dispose();
    collarGeom.dispose();

    const flameGeom = new THREE.ConeGeometry(0.55, 1.4, 12);
    const flameMat = getBasicMat(colorHex);
    const glowGeom = new THREE.CircleGeometry(3.8, 20);
    const glowMat = new THREE.MeshBasicMaterial({
      map: getSoftGlowTexture(),
      color: colorHex,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.worldDisposables.geoms.push(flameGeom, glowGeom);
    this.worldDisposables.mats.push(glowMat);

    const flame = new THREE.Mesh(flameGeom, flameMat);
    flame.position.set(bx, by + 2.25, bz);

    const glowMesh = new THREE.Mesh(glowGeom, glowMat);
    glowMesh.rotation.x = -Math.PI * 0.5;
    glowMesh.position.set(bx, by + 0.08, bz);

    this.worldGroup.add(flame, glowMesh);
    this.braziers.push({ glowMesh, glowMat, flame, phase: i * 1.4 });
  }

  public loadBiome(trackId: string): void {
    this.clearWorld();
    this.activeTrackId = trackId;
    const pal = BIOME_PALETTES[trackId] ?? BIOME_PALETTES.track_01_feed_king;
    this.activePalette = pal;
    this.bgColor.setHex(pal.bgHex);
    this.fog.color.setHex(pal.fogHex);

    const layout = getLevelLayout(trackId);
    const meta = getTrackCombatMeta(trackId);
    const loader = new THREE.TextureLoader();
    const blendedStoneTex = loader.load(floorStoneUrl);
    blendedStoneTex.wrapS = THREE.RepeatWrapping;
    blendedStoneTex.wrapT = THREE.RepeatWrapping;
    blendedStoneTex.repeat.set(0.08, 0.08);
    blendedStoneTex.colorSpace = THREE.SRGBColorSpace;

    const isHighDetail = Boolean(layout.highDetailOrganic);
    this.riverTex = createLiquidTexture(pal.secondaryAccent, isHighDetail);
    this.worldDisposables.texs.push(blendedStoneTex, this.riverTex);
    if (isHighDetail) {
      this.foamTex = createShoreFoamTexture(pal.secondaryAccent);
      this.worldDisposables.texs.push(this.foamTex);
    }

    // Fixed low-cost world lighting rig: 1 Hemisphere + 1 Directional (1024 shadow map) + 2 fixed PointLights
    const hemi = new THREE.HemisphereLight(0xd4e2ff, 0x2c2246, 1.75);
    this.worldGroup.add(hemi);
    this.dirLight = new THREE.DirectionalLight(0xf0f4ff, 1.92);
    if (layout.landscapeWorldW > 200) {
      this.dirLight.position.set(-64, 112, -52);
    } else {
      this.dirLight.position.set(-42, 76, -34);
    }
    if (!this.isSoftwareGl) {
      const shadowHalfW = Math.max(64, layout.landscapeWorldW * 0.54);
      const shadowHalfH = Math.max(48, layout.landscapeWorldH * 0.56);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.dirLight.shadow.camera.near = 5;
      this.dirLight.shadow.camera.far = layout.landscapeWorldW > 200 ? 340 : 230;
      this.dirLight.shadow.camera.left = -shadowHalfW;
      this.dirLight.shadow.camera.right = shadowHalfW;
      this.dirLight.shadow.camera.top = shadowHalfH;
      this.dirLight.shadow.camera.bottom = -shadowHalfH;
      this.dirLight.shadow.bias = -0.0008;
    }
    this.worldGroup.add(this.dirLight);

    const groundMat = new THREE.MeshStandardMaterial({
      map: blendedStoneTex,
      bumpMap: blendedStoneTex,
      bumpScale: 0.34,
      color: pal.floorTint,
      roughness: 0.8,
      metalness: 0.12,
    });
    const terraceMat = new THREE.MeshStandardMaterial({
      map: blendedStoneTex,
      bumpMap: blendedStoneTex,
      bumpScale: 0.36,
      color: 0xbec9e8,
      roughness: 0.74,
      metalness: 0.16,
    });
    const cliffMat = new THREE.MeshToonMaterial({
      color: pal.cliffHex,
      gradientMap: this.toonGrad,
    });
    const bridgeMat = new THREE.MeshStandardMaterial({
      map: blendedStoneTex,
      bumpMap: blendedStoneTex,
      bumpScale: 0.28,
      color: 0xb4c2e0,
      roughness: 0.72,
    });
    const trimMat = new THREE.MeshToonMaterial({
      map: blendedStoneTex,
      color: pal.trimHex,
      gradientMap: this.toonGrad,
    });
    const darkIronMat = new THREE.MeshToonMaterial({
      color: 0x332e48,
      gradientMap: this.toonGrad,
    });
    this.worldDisposables.mats.push(
      groundMat,
      terraceMat,
      cliffMat,
      bridgeMat,
      trimMat,
      darkIronMat,
    );

    // Apply cached 512x512 painted terrain textures (reusing diffuse luminance on GPU for bumpMap — zero CPU getImageData stall)
    loadCachedPaintedTerrainTextures((cache) => {
      if (this.disposed || this.activeTrackId !== trackId) return;
      if (trackId === 'track_01_feed_king') {
        groundMat.map = cache.floorDiffuse;
        terraceMat.map = cache.floorDiffuse;
        groundMat.bumpMap = cache.floorDiffuse;
        terraceMat.bumpMap = cache.floorDiffuse;
        groundMat.bumpScale = 0.42;
        groundMat.needsUpdate = true;
        terraceMat.needsUpdate = true;
      }
      bridgeMat.map = cache.bridgeDiffuse;
      bridgeMat.bumpMap = cache.bridgeDiffuse;
      bridgeMat.needsUpdate = true;
      trimMat.map = cache.trimDiffuse;
      trimMat.needsUpdate = true;
    });

    // Share solid emissive/accent materials per hex so StaticWorldBatcher merges them into 1 draw call per color
    const basicMatCache = new Map<number, THREE.MeshBasicMaterial>();
    const getBasicMat = (hex: number): THREE.MeshBasicMaterial => {
      let m = basicMatCache.get(hex);
      if (!m) {
        m = new THREE.MeshBasicMaterial({ color: hex });
        basicMatCache.set(hex, m);
        this.worldDisposables.mats.push(m);
      }
      return m;
    };

    const batcher = new StaticWorldBatcher();

    this.buildBackgroundHorizon(batcher, pal, trackId, layout.landscapeWorldW, layout.landscapeWorldH);

    // 1. Primary Handcrafted Walkable Plateau(s) — Carve true 3D river canyon on Feed King
    const carveRiverCanyon =
      trackId === 'track_01_feed_king' &&
      !layout.islandPolygons?.length &&
      layout.riverZones.length > 0;
    if (layout.islandPolygons && layout.islandPolygons.length > 0) {
      layout.islandPolygons.forEach((poly, idx) => {
        this.addHandcraftedPlateau(
          batcher,
          poly,
          groundMat,
          cliffMat,
          idx === 0 ? pal.secondaryAccent : pal.wireAccent,
          0,
          6.2,
        );
      });
    } else {
      this.addHandcraftedPlateau(
        batcher,
        layout.boundaryPolygon,
        groundMat,
        cliffMat,
        pal.wireAccent,
        0,
        6.2,
        carveRiverCanyon ? layout.riverZones.map((rv) => rv.polygon) : undefined,
        Boolean(layout.organicMode),
        isHighDetail,
      );
    }

    // 2. River Chasm Polygons (upward-facing rushing rapids liquid + layered shoreline foam ribbons)
    const sunkenWater = Boolean(layout.islandPolygons?.length || carveRiverCanyon);
    for (const river of layout.riverZones) {
      if (river.polygon.length < 3) continue;
      const rShape = makeFlatUpShape(river.polygon);
      const rGeom = new THREE.ShapeGeometry(rShape, 12);
      rGeom.rotateX(-Math.PI * 0.5);
      const rMat = new THREE.MeshBasicMaterial({
        map: this.riverTex,
        color: 0xd8f3ff,
      });
      this.worldDisposables.geoms.push(rGeom);
      this.worldDisposables.mats.push(rMat);
      const waterY = sunkenWater ? -1.35 : 0.03;
      const rMesh = new THREE.Mesh(rGeom, rMat);
      rMesh.position.y = waterY;
      this.worldGroup.add(rMesh);

      if (isHighDetail) {
        this.buildRiverShoreFoam(river.polygon, waterY);
      }

      const bankPts = river.polygon.map(
        (p) => new THREE.Vector3(p.x, sunkenWater ? -1.26 : 0.07, p.y),
      );
      const bankGeom = new THREE.BufferGeometry().setFromPoints(bankPts);
      const bankMat = new THREE.LineBasicMaterial({
        color: pal.secondaryAccent,
        transparent: true,
        opacity: 0.92,
      });
      this.worldDisposables.geoms.push(bankGeom);
      this.worldDisposables.mats.push(bankMat);
      this.worldGroup.add(new THREE.LineLoop(bankGeom, bankMat));

      if (carveRiverCanyon) {
        const rimPts = river.polygon.map((p) => new THREE.Vector3(p.x, 0.06, p.y));
        const rimGeom = new THREE.BufferGeometry().setFromPoints(rimPts);
        const rimMat = new THREE.LineBasicMaterial({
          color: pal.secondaryAccent,
          transparent: true,
          opacity: 0.72,
        });
        this.worldDisposables.geoms.push(rimGeom);
        this.worldDisposables.mats.push(rimMat);
        this.worldGroup.add(new THREE.LineLoop(rimGeom, rimMat));
      }
    }

    // 3. Crossable Ornate Stone Arch & Angled Multi-Arch Viaduct Bridges
    for (const bridge of layout.bridgeSpans) {
      this.buildBridgeFromSpec(
        batcher,
        getBasicMat,
        bridge,
        bridgeMat,
        trimMat,
        darkIronMat,
        pal.secondaryAccent,
      );
    }

    // 4. Multi-Tiered Climbable Spire Plateaus (Tier +1 Bastions & Tier +2 Summit Decks)
    if (layout.elevationZones) {
      const sortedZones = [...layout.elevationZones].sort((a, b) => a.elevation - b.elevation);
      for (const ez of sortedZones) {
        this.buildElevationTerrace(
          batcher,
          getBasicMat,
          ez,
          terraceMat,
          cliffMat,
          trimMat,
          darkIronMat,
          pal.secondaryAccent,
          layout.stairRamps ?? [],
          Boolean(layout.organicMode),
          isHighDetail,
        );
      }
    }

    // 5. Walkable Stair Ramps (flared sculpted organic ramps on organic tracks, stepped stone on legacy tracks)
    if (layout.stairRamps) {
      for (const ramp of layout.stairRamps) {
        this.buildStairRamp(
          batcher,
          getBasicMat,
          ramp,
          terraceMat,
          trimMat,
          darkIronMat,
          pal.secondaryAccent,
        );
      }
    }

    // 6. Gothic Choke Gate Archways, Sculpted Bone-Cathedral Rib Arches, Setpieces, Fissures & Chained Abyss Monoliths
    if (layout.chokeGates) {
      for (const gate of layout.chokeGates) {
        this.buildChokeGate(batcher, getBasicMat, gate, trimMat, darkIronMat, pal);
      }
    }
    if (layout.ribArches) {
      for (const arch of layout.ribArches) {
        this.buildBoneRibArch(batcher, getBasicMat, arch, trimMat, darkIronMat, pal.wireAccent);
      }
    }
    if (layout.setpieces) {
      for (const sp of layout.setpieces) {
        this.buildGothicSetpiece(batcher, getBasicMat, sp, trimMat, darkIronMat, pal);
      }
    }
    if (layout.glitchFissures) {
      for (const gf of layout.glitchFissures) {
        this.buildGlitchFissure(gf, layout);
      }
    }
    if (layout.abyssMonoliths) {
      for (const mono of layout.abyssMonoliths) {
        this.buildFloatingAbyssMonolith(batcher, getBasicMat, mono, cliffMat, darkIronMat, pal);
      }
    }

    // 7. Handcrafted Standalone Obstacles (1:1 collision props)
    for (const obs of layout.obstacles) {
      this.buildObstacleProp(batcher, getBasicMat, obs, layout, trimMat, darkIronMat, pal);
    }

    // 8. Biome-Specific Interactive Hazards
    if (layout.emberGrates) {
      for (const grate of layout.emberGrates) {
        this.buildEmberGrate(batcher, grate, getElevationAtWorld(grate.x, grate.y, layout), darkIronMat);
      }
    }
    if (layout.mistVents) {
      for (const mv of layout.mistVents) {
        this.buildMistVent(batcher, getBasicMat, mv, getElevationAtWorld(mv.x, mv.y, layout), darkIronMat);
      }
    }
    if (layout.arcanePulseTraps) {
      for (const trap of layout.arcanePulseTraps) {
        this.buildArcanePulseTrap(
          batcher,
          getBasicMat,
          trap,
          getElevationAtWorld(trap.x, trap.y, layout),
          darkIronMat,
        );
      }
    }
    if (layout.circuitConduits) {
      for (const cc of layout.circuitConduits) {
        const dx = cc.x2 - cc.x1;
        const dz = cc.y2 - cc.y1;
        const len = Math.max(0.5, Math.hypot(dx, dz));
        const stripGeom = new THREE.PlaneGeometry(cc.halfWidth * 2, len);
        stripGeom.rotateX(-Math.PI * 0.5);
        const stripMat = new THREE.MeshBasicMaterial({
          color: cc.phaseOffset % 2 === 0 ? 0x22c55e : 0xf59e0b,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        });
        this.worldDisposables.geoms.push(stripGeom);
        this.worldDisposables.mats.push(stripMat);
        const strip = new THREE.Mesh(stripGeom, stripMat);
        const mx = (cc.x1 + cc.x2) * 0.5;
        const mz = (cc.y1 + cc.y2) * 0.5;
        strip.position.set(mx, getElevationAtWorld(mx, mz, layout) + 0.06, mz);
        strip.rotation.y = Math.atan2(dx, dz);
        this.worldGroup.add(strip);
      }
    }
    if (layout.gravityWells) {
      for (const gw of layout.gravityWells) {
        const gTex = getCachedZoneDecalTexture(0x22c55e, 0xf59e0b, 10);
        const gGeom = new THREE.CircleGeometry(gw.radius, 32);
        const gMat = new THREE.MeshBasicMaterial({
          map: gTex,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        });
        this.worldDisposables.geoms.push(gGeom);
        this.worldDisposables.mats.push(gMat);
        const m = new THREE.Mesh(gGeom, gMat);
        m.rotation.x = -Math.PI * 0.5;
        m.position.set(gw.x, getElevationAtWorld(gw.x, gw.y, layout) + 0.06, gw.y);
        this.animatedSpinners.push(m);
        this.worldGroup.add(m);
      }
    }

    // 9. Risk Shrine, Extraction Rift Arch & Layered Landmark Zone Decals
    const shrineY = getElevationAtWorld(meta.shrine.x, meta.shrine.z, layout);
    const archY = getElevationAtWorld(layout.extractionArch.anchorX, layout.extractionArch.anchorY, layout);
    this.placeRiskShrineAndArch(
      batcher,
      getBasicMat,
      meta.shrine.x,
      meta.shrine.z,
      shrineY,
      layout.extractionArch.anchorX,
      layout.extractionArch.anchorY,
      archY,
      trimMat,
      darkIronMat,
      pal,
    );

    const decals: Array<{
      x: number;
      z: number;
      y: number;
      r: number;
      c1: number;
      c2: number;
      spokes: number;
    }> = [
      { x: meta.shrine.x, z: meta.shrine.z, y: shrineY, r: 5.6, c1: 0xf43f5e, c2: 0xbe123c, spokes: 6 },
      {
        x: layout.extractionArch.triggerX,
        z: layout.extractionArch.triggerY,
        y: getElevationAtWorld(layout.extractionArch.triggerX, layout.extractionArch.triggerY, layout),
        r: 6.2,
        c1: pal.wireAccent,
        c2: pal.secondaryAccent,
        spokes: 12,
      },
    ];
    for (const dc of decals) {
      const dTex = getCachedZoneDecalTexture(dc.c1, dc.c2, dc.spokes);
      const dGeom = new THREE.CircleGeometry(dc.r, 32);
      const dMat = new THREE.MeshBasicMaterial({
        map: dTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      this.worldDisposables.geoms.push(dGeom);
      this.worldDisposables.mats.push(dMat);
      const dMesh = new THREE.Mesh(dGeom, dMat);
      dMesh.rotation.x = -Math.PI * 0.5;
      dMesh.position.set(dc.x, dc.y + 0.05, dc.z);
      this.worldGroup.add(dMesh);
    }

    // Purposefully authored ceremonial braziers (organic tracks) or clear room anchors (legacy tracks)
    if (layout.ceremonialBraziers && layout.ceremonialBraziers.length > 0) {
      for (let i = 0; i < layout.ceremonialBraziers.length; i += 1) {
        const b = layout.ceremonialBraziers[i];
        const by = getElevationAtWorld(b.x, b.y, layout);
        this.addBrazier(batcher, getBasicMat, b.x, by, b.y, darkIronMat, pal.secondaryAccent, i);
      }
    } else {
      let placedBraziers = 0;
      for (let i = 0; i < layout.rooms.length && placedBraziers < 6; i += 1) {
        const rm = layout.rooms[i];
        const bx = rm.cx + (placedBraziers % 2 === 0 ? -2.6 : 2.6);
        const bz = rm.cy + (placedBraziers < 3 ? -2.4 : 2.4);
        if (!isPointInsidePolygon(bx, bz, layout.boundaryPolygon)) continue;
        if (layout.riverZones.some((rv) => isPointInsidePolygon(bx, bz, rv.polygon))) continue;
        if (getStairRampAtWorld(bx, bz, layout)) continue;
        const nearObs = layout.obstacles.some(
          (ob) => Math.hypot(bx - ob.x, bz - ob.y) < Math.max(ob.halfW, ob.halfH, ob.radius ?? 0) + 1.8,
        );
        if (nearObs) continue;
        const by = getElevationAtWorld(bx, bz, layout);
        this.addBrazier(batcher, getBasicMat, bx, by, bz, darkIronMat, pal.secondaryAccent, placedBraziers);
        placedBraziers += 1;
      }
    }

    // Flush ALL static meshes & comic ink/accent edges into merged draw calls!
    batcher.flush(this.worldGroup, this.worldDisposables, this.accentLines);

    // Floating Embers & Static Spores scaled across full expanded world span
    const count = this.isSoftwareGl ? 60 : 120;
    this.emberTotalCount = count;
    const positions = new Float32Array(count * 3);
    const spanW = layout.landscapeWorldW * 0.88;
    const spanH = layout.landscapeWorldH * 0.88;
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * spanW;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spanH;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: pal.wireAccent,
      size: 0.42,
      transparent: true,
      opacity: 0.74,
    });
    this.worldDisposables.geoms.push(pGeom);
    this.worldDisposables.mats.push(pMat);
    this.emberPoints = new THREE.Points(pGeom, pMat);
    this.worldGroup.add(this.emberPoints);

    // Apply current adaptive quality tier (shadows, accent lines, ember draw range)
    this.applyQualityTier(this.qualityTier, true);
  }

  public syncEntities(
    units: RenderUnit[],
    vfxDescriptors: VfxRenderDescriptor[],
    simTime: number,
    shrineIgnited: boolean,
  ): void {
    const aliveIds = new Set<number>();
    for (const u of units) {
      aliveIds.add(u.id);
      let entry = this.rigs.get(u.id);
      if (!entry) {
        const rig = createCharacterRig(u.spriteKey, this.toonGrad);
        const shadow = new THREE.Mesh(this.shadowGeom, this.shadowMat);
        shadow.rotation.x = -Math.PI * 0.5;
        shadow.position.y = 0.04;
        this.entityGroup.add(shadow, rig.group);
        const sc =
          u.spriteKey.includes('sovereign') || u.spriteKey === 'feed_king'
            ? 1.22
            : u.spriteKey === 'proxy_hound'
              ? 1.15
              : 1.08;
        entry = { rig, shadow, scale: sc };
        this.rigs.set(u.id, entry);
      }

      const groundY = u.y ?? 0;
      entry.rig.group.position.set(u.x, groundY, u.z);
      entry.rig.group.rotation.y = u.facingYaw;
      entry.rig.group.scale.setScalar(entry.scale);
      entry.rig.update(simTime, u.speedNorm, u.attackAnim, u.hitFlash, u.slowActive);

      entry.shadow.position.set(u.x, groundY + 0.05, u.z);
      entry.shadow.scale.setScalar(entry.scale * 1.15);
    }

    for (const [id, entry] of this.rigs.entries()) {
      if (!aliveIds.has(id)) {
        this.entityGroup.remove(entry.shadow, entry.rig.group);
        entry.rig.dispose();
        this.rigs.delete(id);
      }
    }

    this.vfx3d.sync(vfxDescriptors, simTime);
    if (this.shrineLight) {
      this.shrineLight.color.setHex(shrineIgnited ? 0xd946ef : 0xf43f5e);
      this.shrineLight.intensity = shrineIgnited ? 34 : 24;
    }
  }

  public renderFrame(
    canvas: HTMLCanvasElement,
    camX: number,
    camZ: number,
    shakeMag: number,
    simTime: number,
    beatWave: number,
    songProgress: number,
    bossActive: boolean,
    camY = 0,
    songTime = simTime,
    bpm = 128,
  ): void {
    if (this.contextLost || this.disposed) return;

    const w = Math.max(1, canvas.clientWidth || window.innerWidth || 1280);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight || 720);
    if (this.lastW !== w || this.lastH !== h) {
      this.renderer.setSize(w, h, false);
      this.lastW = w;
      this.lastH = h;
    }

    const isPortrait = h > w;
    const zoomUnits = (isPortrait ? 13.5 : 17.5) * (bossActive ? 1.08 : 1.0);
    const aspect = w / h;
    const halfW = isPortrait ? zoomUnits : zoomUnits * aspect;
    const halfH = isPortrait ? zoomUnits / aspect : zoomUnits;
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();

    const sx = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag : 0;
    const sz = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag : 0;
    const lookX = camX + sx;
    const lookZ = camZ + sz;

    const pitch = 0.66;
    const dist = 86;
    this.camera.position.set(lookX, camY + dist * pitch, lookZ + dist * Math.sqrt(1 - pitch * pitch));
    this.camera.lookAt(lookX, camY, lookZ);

    const mix = Math.max(0, Math.min(1, songProgress * 0.65 + (bossActive ? 0.35 : 0)));
    this.climaxColor.setHex(this.activePalette.bgClimaxHex);
    this.tmpColor.setHex(this.activePalette.bgHex).lerp(this.climaxColor, mix);
    this.bgColor.copy(this.tmpColor);
    this.tmpColor.setHex(this.activePalette.fogHex).lerp(this.climaxColor, mix);
    this.fog.color.copy(this.tmpColor);
    this.fog.density = 0.0022 + mix * 0.0014 + beatWave * 0.00035;

    if (this.riverTex) {
      this.riverTex.offset.y = (simTime * 0.19) % 1;
      this.riverTex.offset.x = Math.sin(simTime * 0.45) * 0.025;
    }
    if (this.foamTex) {
      this.foamTex.offset.x = (simTime * 0.36) % 1;
    }
    if (this.portalSwirl) {
      this.portalSwirl.rotation.z = simTime * 1.6;
      this.portalSwirl.scale.setScalar(0.94 + beatWave * 0.12);
    }
    if (this.shrineCrystal) {
      this.shrineCrystal.rotation.y = simTime * 2.1;
      this.shrineCrystal.position.y = this.shrineBaseY + Math.sin(simTime * 3.2) * 0.18;
    }
    for (const sp of this.animatedSpinners) {
      sp.rotation.z = simTime * 0.9;
    }

    // Animate periodic molten Ember Grates
    for (const eg of this.emberGrateVisuals) {
      const cyclePos = (simTime + eg.phaseOffset) % eg.cycleSec;
      const eruptWindow = eg.cycleSec * 0.36;
      const isErupting = cyclePos < eruptWindow;
      if (isErupting) {
        const pulse = 0.72 + 0.28 * Math.sin(simTime * 22);
        eg.coreMat.color.setHex(0xff6b1a);
        eg.flareMat.opacity = 0.48 * pulse;
        eg.flareMesh.scale.setScalar(0.92 + pulse * 0.24);
      } else {
        const warnT = Math.max(0, (cyclePos - eg.cycleSec * 0.78) / (eg.cycleSec * 0.22));
        eg.coreMat.color.setHex(warnT > 0 ? 0xc2410c : 0x451a03);
        eg.flareMat.opacity = 0.08 + warnT * 0.22;
        eg.flareMesh.scale.setScalar(0.6 + warnT * 0.3);
      }
    }

    // Animate beat-synced Arcane Pulse Traps
    const exactBeat = (songTime * bpm) / 60;
    for (const ap of this.arcaneTrapVisuals) {
      const phaseFrac = ((exactBeat + ap.phaseOffset) % ap.periodBeats) / ap.periodBeats;
      const isBurst = phaseFrac < 0.18;
      if (isBurst) {
        const burstT = phaseFrac / 0.18;
        ap.waveMesh.scale.setScalar(Math.max(0.25, ap.radius * (0.25 + burstT * 0.85)));
        ap.waveMat.opacity = (1 - burstT) * 0.9;
      } else {
        const chargeT = (phaseFrac - 0.18) / 0.82;
        ap.waveMesh.scale.setScalar(Math.max(0.2, ap.radius * (0.18 + chargeT * 0.72)));
        ap.waveMat.opacity = 0.16 + chargeT * 0.34;
      }
      ap.crystalMesh.rotation.y = simTime * 2.4 + ap.phaseOffset;
      ap.crystalMesh.position.y = ap.crystalBaseY + Math.sin(simTime * 4.0 + ap.phaseOffset) * 0.14;
    }

    // Animate brazier flames & additive glow halos (zero PointLight shader overhead)
    for (const b of this.braziers) {
      const flick = 0.85 + 0.15 * Math.sin(simTime * 8.2 + b.phase);
      const glowStrength = (0.34 + beatWave * 0.16 + (bossActive ? 0.14 : 0)) * flick;
      b.glowMat.opacity = Math.min(0.72, glowStrength);
      b.glowMesh.scale.setScalar(0.92 + beatWave * 0.16 + flick * 0.12);
      b.flame.rotation.y = simTime * 3.0 + b.phase;
      b.flame.scale.set(0.92 + beatWave * 0.2, 0.88 + flick * 0.25, 0.92 + beatWave * 0.2);
    }

    if (this.emberPoints) {
      const posAttr = this.emberPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const activeCount = Math.min(
        posAttr.count,
        Number.isFinite(this.emberPoints.geometry.drawRange.count)
          ? this.emberPoints.geometry.drawRange.count
          : posAttr.count,
      );
      for (let i = 0; i < activeCount; i += 1) {
        let y = posAttr.getY(i) + 0.032;
        if (y > 14) y = 0.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);

    // Invisible rolling frame-time monitor -> auto-scales DPR, shadows & accents to hold smooth 60 FPS
    const nowTs = performance.now();
    if (this.lastRenderTs > 0) {
      const dtMs = Math.max(4, Math.min(80, nowTs - this.lastRenderTs));
      this.frameTimeEmaMs = this.frameTimeEmaMs * 0.9 + dtMs * 0.1;
      if (nowTs - this.lastQualitySwitchTs > 1600) {
        if (this.frameTimeEmaMs > 21.5 && this.qualityTier < 3) {
          this.applyQualityTier((this.qualityTier + 1) as 0 | 1 | 2 | 3);
          this.lastQualitySwitchTs = nowTs;
        } else if (!this.isSoftwareGl && this.frameTimeEmaMs < 13.8 && this.qualityTier > 0) {
          this.applyQualityTier((this.qualityTier - 1) as 0 | 1 | 2 | 3);
          this.lastQualitySwitchTs = nowTs;
        }
      }
    }
    this.lastRenderTs = nowTs;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.contextLossTimer !== null) {
      window.clearTimeout(this.contextLossTimer);
      this.contextLossTimer = null;
    }
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost, false);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored, false);
    this.vfx3d.dispose();
    this.toonGrad.dispose();
    this.shadowGeom.dispose();
    this.shadowMat.dispose();
    this.clearWorld();
    for (const entry of this.rigs.values()) entry.rig.dispose();
    this.rigs.clear();
    this.renderer.dispose();
    if (this.ownsCanvas && this.hostEl && this.canvas.parentElement === this.hostEl) {
      this.hostEl.removeChild(this.canvas);
    }
  }

  public getLoadedTrackId(): string {
    return this.activeTrackId;
  }
}
