/**
 * ============================================================================
 * GLITCHBORN — REAL-TIME 3D WEBGL 2.5D CARTOONY TOON WORLD RENDERER
 * ============================================================================
 * Renders all 4 standalone Act I levels as cohesive, hand-inked 3D toon-shaded
 * worlds underneath the 2D painted sprite & VFX layer:
 * - Crisp #09090D comic ink outlines (`THREE.EdgesGeometry` + `LineBasicMaterial`)
 *   on ALL 3D walls, arches, bridges, props, and lyric-driven landmarks
 * - Sculpted beveled 3D terrain islands built 1:1 from `layout.boundaryPolygon`
 *   and exact collision-matched obstacle geometry (`polygon`, `wallStart/End`,
 *   `angleRad`, `riverZones`, `bridgeSpans`, `mistVents`, `circuitConduits`,
 *   `gravityWells`)
 * - Shifting beat- & songProgress-driven 3D atmosphere, particle curtains,
 *   dynamic flickering PointLights, and storm lightning flashes
 * - Software WebGL safe fallback guard (disables antialias/shadowMap & caps DPR
 *   on SwiftShader/llvmpipe while preserving full geometry & lighting)
 * ============================================================================
 */

import * as THREE from 'three';
import {
  BridgeSpanSpec,
  HandcraftedLevelLayout,
  LevelObstacleSpec,
  RiverZoneSpec,
} from '../data/levelLayouts';
import { ISO_PITCH } from './PaintedArenaRenderer';
import t1TerrainSheetUrl from '../assets/images/t1_feed_king_terrain_v2_1796348279583.jpg';

let t1TerrainImg: HTMLImageElement | null = null;
let t1TerrainLoaded = false;
const t1TerrainListeners: Array<(img: HTMLImageElement) => void> = [];

function withT1TerrainSheet(cb: (img: HTMLImageElement) => void): void {
  if (typeof Image === 'undefined') return;
  if (t1TerrainImg && t1TerrainLoaded && t1TerrainImg.naturalWidth > 0) {
    cb(t1TerrainImg);
    return;
  }
  t1TerrainListeners.push(cb);
  if (!t1TerrainImg) {
    const img = new Image();
    t1TerrainImg = img;
    img.onload = () => {
      t1TerrainLoaded = true;
      const pending = t1TerrainListeners.splice(0, t1TerrainListeners.length);
      for (const fn of pending) fn(img);
    };
    img.onerror = () => {
      t1TerrainListeners.length = 0;
    };
    img.src = t1TerrainSheetUrl;
  }
}

function paintTerrainQuad(
  img: HTMLImageElement,
  quad: 0 | 1 | 2 | 3,
  ctx: CanvasRenderingContext2D,
  size: number,
  padFrac = 0.014,
): void {
  const hw = img.naturalWidth * 0.5;
  const hh = img.naturalHeight * 0.5;
  const px = hw * padFrac;
  const py = hh * padFrac;
  const sx = (quad % 2 === 1 ? hw : 0) + px;
  const sy = (quad >= 2 ? hh : 0) + py;
  ctx.drawImage(img, sx, sy, hw - px * 2, hh - py * 2, 0, 0, size, size);
}

function bakeBumpFromDiffuse(diffCanvas: HTMLCanvasElement, bumpCanvas: HTMLCanvasElement): void {
  const w = diffCanvas.width;
  const h = diffCanvas.height;
  const dctx = diffCanvas.getContext('2d', { willReadFrequently: true });
  const bctx = bumpCanvas.getContext('2d');
  if (!dctx || !bctx) return;
  const src = dctx.getImageData(0, 0, w, h);
  const dst = bctx.createImageData(w, h);
  const sd = src.data;
  const dd = dst.data;
  for (let i = 0; i < sd.length; i += 4) {
    const lum = sd[i] * 0.299 + sd[i + 1] * 0.587 + sd[i + 2] * 0.114;
    const boosted = Math.max(0, Math.min(255, Math.round((lum - 48) * 1.85 + 90)));
    dd[i] = boosted;
    dd[i + 1] = boosted;
    dd[i + 2] = boosted;
    dd[i + 3] = 255;
  }
  bctx.putImageData(dst, 0, 0);
}

interface AnimatedMeshHook {
  update: (
    simTime: number,
    beatWave: number,
    atmosMix: number,
    bossActive: boolean,
    portalActive: boolean,
    portalCharge: number,
  ) => void;
}

interface DynamicLightHook {
  light: THREE.PointLight;
  baseIntensity: number;
  phase: number;
  beatBoost: number;
  strobeHz?: number;
  strobeOffset?: number;
}

interface BiomePalette3D {
  bgHex: number;
  bgClimaxHex: number;
  fogHex: number;
  fogClimaxHex: number;
  floorBase: string;
  floorAccent: string;
  inkLine: string;
  cliffHex: number;
  wallHex: number;
  trimHex: number;
  accentHex: number;
  secondaryHex: number;
  keyLightHex: number;
  keyClimaxHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  surfaceKind: 'flagstone' | 'hospital' | 'dollhouse' | 'steel';
}

const INK_COLOR_HEX = 0x09090d;

const BIOME_3D_PALETTES: Record<string, BiomePalette3D> = {
  track_01_feed_king: {
    bgHex: 0x07060f,
    bgClimaxHex: 0x1a0824,
    fogHex: 0x090716,
    fogClimaxHex: 0x240b30,
    floorBase: '#424b60',
    floorAccent: '#56627a',
    inkLine: '#09090d',
    cliffHex: 0x242a3a,
    wallHex: 0x3b4458,
    trimHex: 0x5c6782,
    accentHex: 0xb347ff,
    secondaryHex: 0xff8a2b,
    keyLightHex: 0xcbd5ff,
    keyClimaxHex: 0xf0abfc,
    hemiSkyHex: 0x7c8db8,
    hemiGroundHex: 0x161224,
    surfaceKind: 'flagstone',
  },
  track_02_fateful: {
    bgHex: 0x050a12,
    bgClimaxHex: 0x1a0910,
    fogHex: 0x07101c,
    fogClimaxHex: 0x260c14,
    floorBase: '#334152',
    floorAccent: '#485a6f',
    inkLine: '#09090d',
    cliffHex: 0x1b2432,
    wallHex: 0x334154,
    trimHex: 0x51657e,
    accentHex: 0x38bdf8,
    secondaryHex: 0xef4444,
    keyLightHex: 0x93c5fd,
    keyClimaxHex: 0xfca5a5,
    hemiSkyHex: 0x6488a8,
    hemiGroundHex: 0x0d1520,
    surfaceKind: 'hospital',
  },
  track_03_cursery_rhymez: {
    bgHex: 0x0d0616,
    bgClimaxHex: 0x131f0a,
    fogHex: 0x130820,
    fogClimaxHex: 0x1c280e,
    floorBase: '#4a3530',
    floorAccent: '#5e433c',
    inkLine: '#09090d',
    cliffHex: 0x2a1c28,
    wallHex: 0x4d3456,
    trimHex: 0x714d7c,
    accentHex: 0xa855f7,
    secondaryHex: 0x84cc16,
    keyLightHex: 0xd8b4fe,
    keyClimaxHex: 0xbef264,
    hemiSkyHex: 0x9b6bcc,
    hemiGroundHex: 0x1a1114,
    surfaceKind: 'dollhouse',
  },
  track_04_steel_and_flesh: {
    bgHex: 0x030c07,
    bgClimaxHex: 0x21080a,
    fogHex: 0x05140c,
    fogClimaxHex: 0x2c0c10,
    floorBase: '#273531',
    floorAccent: '#364943',
    inkLine: '#09090d',
    cliffHex: 0x131f1b,
    wallHex: 0x2a3935,
    trimHex: 0x435b54,
    accentHex: 0x22c55e,
    secondaryHex: 0xef4444,
    keyLightHex: 0x86efac,
    keyClimaxHex: 0xf87171,
    hemiSkyHex: 0x4ade80,
    hemiGroundHex: 0x07120c,
    surfaceKind: 'steel',
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createToonGradientMap(): THREE.DataTexture {
  // Crisp 3-band Hades x Darkest Dungeon cel-shading ramp
  const bands = new Uint8Array([84, 84, 84, 255, 176, 176, 176, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function createProceduralSurfaceTextures(
  palette: BiomePalette3D,
  maxAnisotropy: number,
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dctx = diffCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  dctx.fillStyle = palette.floorBase;
  dctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  if (palette.surfaceKind === 'hospital') {
    const tile = 32;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        const alt = ((x / tile + y / tile) & 1) === 0;
        dctx.fillStyle = alt ? palette.floorBase : palette.floorAccent;
        dctx.fillRect(x, y, tile, tile);
        dctx.strokeStyle = palette.inkLine;
        dctx.lineWidth = 2.2;
        dctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
        // Subtle comic grit cracks on select tiles
        if (((x * 7 + y * 13) & 31) === 0) {
          dctx.strokeStyle = 'rgba(9,9,13,0.65)';
          dctx.lineWidth = 1.4;
          dctx.beginPath();
          dctx.moveTo(x + 5, y + 6);
          dctx.lineTo(x + 16, y + 15);
          dctx.lineTo(x + 25, y + 27);
          dctx.stroke();
        }
        bctx.fillStyle = alt ? '#9a9a9a' : '#787878';
        bctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        bctx.strokeStyle = '#181818';
        bctx.lineWidth = 2.2;
        bctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
  } else if (palette.surfaceKind === 'dollhouse') {
    const plankH = 24;
    for (let y = 0; y < size; y += plankH) {
      dctx.fillStyle = (y / plankH) % 2 === 0 ? palette.floorBase : palette.floorAccent;
      dctx.fillRect(0, y, size, plankH);
      dctx.strokeStyle = palette.inkLine;
      dctx.lineWidth = 2.6;
      dctx.beginPath();
      dctx.moveTo(0, y);
      dctx.lineTo(size, y);
      const jointX = ((y * 5) % (size - 40)) + 20;
      dctx.moveTo(jointX, y);
      dctx.lineTo(jointX, y + plankH);
      dctx.stroke();

      dctx.strokeStyle = 'rgba(9,9,13,0.34)';
      dctx.lineWidth = 1.2;
      dctx.beginPath();
      dctx.moveTo(8, y + plankH * 0.45);
      dctx.lineTo(size - 12, y + plankH * 0.58);
      dctx.stroke();

      bctx.fillStyle = '#929292';
      bctx.fillRect(0, y + 2, size, plankH - 4);
      bctx.strokeStyle = '#141414';
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(size, y);
      bctx.stroke();
    }
  } else if (palette.surfaceKind === 'steel') {
    const cell = 64;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        dctx.fillStyle = ((x + y) / cell) % 2 === 0 ? palette.floorBase : palette.floorAccent;
        dctx.fillRect(x, y, cell, cell);
        dctx.strokeStyle = palette.inkLine;
        dctx.lineWidth = 3.2;
        dctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
        // Rivets + crosshatch grit
        dctx.fillStyle = '#0f1614';
        for (const [rx, ry] of [
          [x + 9, y + 9],
          [x + cell - 9, y + 9],
          [x + 9, y + cell - 9],
          [x + cell - 9, y + cell - 9],
        ]) {
          dctx.beginPath();
          dctx.arc(rx, ry, 2.7, 0, Math.PI * 2);
          dctx.fill();
        }
        if (((x + y) / cell) % 2 === 0) {
          dctx.strokeStyle = 'rgba(34, 197, 94, 0.36)';
          dctx.lineWidth = 1.8;
          dctx.beginPath();
          dctx.moveTo(x + 12, y + cell * 0.5);
          dctx.lineTo(x + cell - 12, y + cell * 0.5);
          dctx.stroke();
        }
        bctx.fillStyle = '#969696';
        bctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
        bctx.strokeStyle = '#121212';
        bctx.lineWidth = 3.2;
        bctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
      }
    }
  } else {
    // Gothic clifftop flagstones (Feed King)
    const rowH = 32;
    for (let row = 0; row < size / rowH; row += 1) {
      const y = row * rowH;
      const offset = (row % 2) * 32;
      for (let x = -32; x < size + 32; x += 64) {
        const bx = x + offset;
        dctx.fillStyle =
          (row + Math.floor(x / 64)) % 2 === 0 ? palette.floorBase : palette.floorAccent;
        dctx.fillRect(bx, y, 64, rowH);
        dctx.strokeStyle = palette.inkLine;
        dctx.lineWidth = 2.8;
        dctx.strokeRect(bx + 1, y + 1, 62, rowH - 2);

        // Dark crosshatch corner grit
        dctx.strokeStyle = 'rgba(9,9,13,0.34)';
        dctx.lineWidth = 1.2;
        dctx.beginPath();
        dctx.moveTo(bx + 6, y + rowH - 6);
        dctx.lineTo(bx + 16, y + rowH - 12);
        dctx.stroke();

        bctx.fillStyle = '#969696';
        bctx.fillRect(bx + 2, y + 2, 60, rowH - 4);
        bctx.strokeStyle = '#141414';
        bctx.lineWidth = 2.8;
        bctx.strokeRect(bx + 1, y + 1, 62, rowH - 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.11, 0.11);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(0.11, 0.11);

  return { map, bumpMap };
}

function createRiverTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0c0b1e';
  ctx.fillRect(0, 0, size, size);

  // Hand-inked dark chasm river current streaks + subtle VHS violet/cyan glints
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 37) % size;
    const y = (i * 53) % size;
    const len = 34 + (i % 4) * 16;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(179,71,255,0.45)' : 'rgba(34,229,255,0.35)';
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 2.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 8, y + len * 0.35, x - 8, y + len * 0.7, x + 2, y + len);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(9,9,13,0.7)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 41 + 12) % size;
    const y = (i * 29) % size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y + 36);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.12, 0.12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAlphabetBlockTexture(letter: string, faceBg: string, borderHex: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Heavy inked toy-block wood face
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  ctx.fillStyle = faceBg;
  ctx.fillRect(16, 16, size - 32, size - 32);
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  // Scratches & comic ink grain
  ctx.strokeStyle = 'rgba(9,9,13,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 26);
  ctx.lineTo(42, 34);
  ctx.moveTo(size - 24, size - 28);
  ctx.lineTo(size - 48, size - 22);
  ctx.stroke();

  // Bold inked comic letter
  ctx.font = '900 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#09090d';
  ctx.strokeText(letter, size * 0.5, size * 0.54);
  ctx.fillStyle = '#fef08a';
  ctx.fillText(letter, size * 0.5, size * 0.54);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClockFaceTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1a1122';
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#f3e8d2';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#09090d';
  ctx.stroke();

  // Hour tick marks
  ctx.strokeStyle = '#09090d';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    ctx.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    ctx.stroke();
  }
  // Eerie red crack across the dial
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(36, 26);
  ctx.lineTo(64, 62);
  ctx.lineTo(94, 88);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ThreeWorldRenderer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private isSoftwareGl = false;
  private contextLost = false;
  private maxAnisotropy = 4;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private worldGroup: THREE.Group;
  private activeTrackId = '';
  private activePalette: BiomePalette3D = BIOME_3D_PALETTES.track_01_feed_king;
  private dirLight: THREE.DirectionalLight | null = null;
  private heroLight: THREE.PointLight | null = null;
  private fogRef: THREE.FogExp2 | null = null;
  private bgColorRef: THREE.Color = new THREE.Color(0x07060f);
  private tmpColorA: THREE.Color = new THREE.Color();
  private tmpColorB: THREE.Color = new THREE.Color();
  private lightningColor: THREE.Color = new THREE.Color(0xe0f2fe);
  private inkLineMat: THREE.LineBasicMaterial | null = null;
  private animatedHooks: AnimatedMeshHook[] = [];
  private dynamicLights: DynamicLightHook[] = [];
  private disposableTextures: THREE.Texture[] = [];
  private disposableGeoms: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];
  private worldGeneration = 0;
  private ready = false;
  private lastW = 0;
  private lastH = 0;

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private readonly handleContextRestored = () => {
    this.contextLost = false;
    this.activeTrackId = '';
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.camera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.5, 340);
    this.isSoftwareGl = detectSoftwareWebGL();

    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !this.isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75),
      );
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      if (!this.isSoftwareGl) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      this.maxAnisotropy = renderer.capabilities.getMaxAnisotropy?.() ?? 4;
      this.renderer = renderer;
      this.ready = true;
    } catch {
      this.renderer = null;
      this.ready = false;
    }
  }

  public isReady(): boolean {
    return this.ready && !this.contextLost && this.renderer !== null;
  }

  private trackGeom<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeoms.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private trackTex<T extends THREE.Texture>(t: T): T {
    this.disposableTextures.push(t);
    return t;
  }

  /** Attaches crisp #09090D comic-ink edge lines to any 3D mesh so geometry harmonizes with 2D sprites */
  private addInkOutline(mesh: THREE.Mesh, geom: THREE.BufferGeometry, thresholdAngle = 22): void {
    if (!this.inkLineMat) return;
    const edges = this.trackGeom(new THREE.EdgesGeometry(geom, thresholdAngle));
    const lines = new THREE.LineSegments(edges, this.inkLineMat);
    lines.scale.setScalar(1.003);
    mesh.add(lines);
  }

  private clearWorld(): void {
    this.worldGeneration += 1;
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    for (const g of this.disposableGeoms) g.dispose();
    for (const m of this.disposableMats) m.dispose();
    for (const t of this.disposableTextures) t.dispose();
    this.disposableGeoms = [];
    this.disposableMats = [];
    this.disposableTextures = [];
    this.inkLineMat = null;
    this.dirLight = null;
    this.heroLight = null;
    this.animatedHooks = [];
    this.dynamicLights = [];
  }

  public syncLayout(layout: HandcraftedLevelLayout, trackId: string): void {
    if (!this.isReady() || this.activeTrackId === trackId) return;
    this.activeTrackId = trackId;
    this.clearWorld();

    const palette = BIOME_3D_PALETTES[trackId] ?? BIOME_3D_PALETTES.track_01_feed_king;
    this.activePalette = palette;
    this.bgColorRef = new THREE.Color(palette.bgHex);
    this.scene.background = this.bgColorRef;
    this.fogRef = new THREE.FogExp2(palette.fogHex, 0.005);
    this.scene.fog = this.fogRef;

    this.inkLineMat = this.trackMat(
      new THREE.LineBasicMaterial({
        color: INK_COLOR_HEX,
        transparent: true,
        opacity: 0.94,
      }),
    );

    const toonGrad = this.trackTex(createToonGradientMap());

    // 1. REAL-TIME 3D LIGHTING RIG (Darkest Dungeon moody key + Hades readable rim)
    const hemi = new THREE.HemisphereLight(palette.hemiSkyHex, palette.hemiGroundHex, 0.96);
    this.worldGroup.add(hemi);

    const dirLight = new THREE.DirectionalLight(palette.keyLightHex, 1.48);
    dirLight.position.set(-28, 52, -24);
    dirLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      dirLight.shadow.camera.near = 5;
      dirLight.shadow.camera.far = 160;
      dirLight.shadow.camera.left = -58;
      dirLight.shadow.camera.right = 58;
      dirLight.shadow.camera.top = 46;
      dirLight.shadow.camera.bottom = -46;
      dirLight.shadow.bias = -0.0008;
    }
    this.dirLight = dirLight;
    this.worldGroup.add(dirLight);

    // Live player-following warm/biome rim lantern light so nearby walls & setpieces gleam as you move
    const heroLight = new THREE.PointLight(palette.keyLightHex, 20, 24, 1.5);
    heroLight.position.set(layout.spawnPoint.x, 4.2, layout.spawnPoint.y);
    this.heroLight = heroLight;
    this.worldGroup.add(heroLight);

    // 2. DEEP CHASM / ABYSS FLOOR PLANE BELOW THE ISLAND
    const abyssMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: palette.bgHex,
        emissive: palette.accentHex,
        emissiveIntensity: 0.09,
        gradientMap: toonGrad,
      }),
    );
    const abyssMesh = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(250, 210)), abyssMat);
    abyssMesh.rotation.x = -Math.PI * 0.5;
    abyssMesh.position.y = -6.5;
    this.worldGroup.add(abyssMesh);

    // 3. SCULPTED BEVELED 3D TERRAIN ISLAND (built 1:1 from layout.boundaryPolygon!)
    const gen = this.worldGeneration;
    const isTape01 = trackId === 'track_01_feed_king';
    const { map, bumpMap } = createProceduralSurfaceTextures(palette, this.maxAnisotropy);
    this.trackTex(map);
    this.trackTex(bumpMap);

    let cliffTex: THREE.CanvasTexture | null = null;
    if (isTape01) {
      // Upgrade Tape 01 floor to 512x512 hand-inked mossy obsidian flagstones (Quadrant 0 TL)
      map.repeat.set(0.068, 0.068);
      bumpMap.repeat.set(0.068, 0.068);

      const cliffCanvas = document.createElement('canvas');
      cliffCanvas.width = 512;
      cliffCanvas.height = 512;
      const cctx = cliffCanvas.getContext('2d')!;
      cctx.fillStyle = '#242a3a';
      cctx.fillRect(0, 0, 512, 512);
      cliffTex = this.trackTex(new THREE.CanvasTexture(cliffCanvas));
      cliffTex.wrapS = THREE.RepeatWrapping;
      cliffTex.wrapT = THREE.RepeatWrapping;
      cliffTex.repeat.set(0.11, 0.11);
      cliffTex.colorSpace = THREE.SRGBColorSpace;
      cliffTex.anisotropy = Math.min(8, this.maxAnisotropy);

      const localCliffTex = cliffTex;
      withT1TerrainSheet((img) => {
        if (this.worldGeneration !== gen) return;
        const diffCanvas = map.image as HTMLCanvasElement;
        const bumpCanvas = bumpMap.image as HTMLCanvasElement;
        diffCanvas.width = 512;
        diffCanvas.height = 512;
        bumpCanvas.width = 512;
        bumpCanvas.height = 512;
        const dctx = diffCanvas.getContext('2d');
        if (dctx) {
          paintTerrainQuad(img, 0, dctx, 512, 0.015);
          bakeBumpFromDiffuse(diffCanvas, bumpCanvas);
          map.needsUpdate = true;
          bumpMap.needsUpdate = true;
        }
        paintTerrainQuad(img, 2, cctx, 512, 0.015);
        localCliffTex.needsUpdate = true;
      });
    }

    const floorMat = this.trackMat(
      new THREE.MeshToonMaterial({
        map,
        bumpMap,
        bumpScale: isTape01 ? 0.34 : 0.28,
        gradientMap: toonGrad,
      }),
    );
    const cliffMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: isTape01 ? 0xd2d8ec : palette.cliffHex,
        map: cliffTex ?? undefined,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );

    const poly = layout.boundaryPolygon;
    if (poly.length >= 3) {
      const shape = new THREE.Shape();
      shape.moveTo(poly[0].x, -poly[0].y);
      for (let i = 1; i < poly.length; i += 1) {
        shape.lineTo(poly[i].x, -poly[i].y);
      }
      shape.closePath();

      const extrudeGeom = this.trackGeom(
        new THREE.ExtrudeGeometry(shape, {
          depth: 4.8,
          bevelEnabled: true,
          bevelThickness: 0.95,
          bevelSize: 0.85,
          bevelSegments: 2,
          curveSegments: 6,
        }),
      );
      extrudeGeom.rotateX(Math.PI * 0.5);
      const islandMesh = new THREE.Mesh(extrudeGeom, [floorMat, cliffMat]);
      islandMesh.position.y = 0;
      islandMesh.receiveShadow = !this.isSoftwareGl;
      this.worldGroup.add(islandMesh);

      // Crisp #09090D ink cliff perimeter + glowing biome rim
      const rimPoints = poly.map((pt) => new THREE.Vector3(pt.x, 0.08, pt.y));
      rimPoints.push(new THREE.Vector3(poly[0].x, 0.08, poly[0].y));
      const rimGeom = this.trackGeom(new THREE.BufferGeometry().setFromPoints(rimPoints));
      this.worldGroup.add(new THREE.Line(rimGeom, this.inkLineMat));

      const glowRimPoints = poly.map((pt) => new THREE.Vector3(pt.x, 0.14, pt.y));
      glowRimPoints.push(new THREE.Vector3(poly[0].x, 0.14, poly[0].y));
      const glowRimGeom = this.trackGeom(new THREE.BufferGeometry().setFromPoints(glowRimPoints));
      const glowRimMat = this.trackMat(
        new THREE.LineBasicMaterial({
          color: palette.accentHex,
          transparent: true,
          opacity: 0.48,
        }),
      );
      this.worldGroup.add(new THREE.Line(glowRimGeom, glowRimMat));
    }

    // Shared toon materials with polygonOffset so #09090D comic edge outlines never z-fight
    const wallMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: isTape01 ? 0xe0e6f8 : palette.wallHex,
        map: cliffTex ?? undefined,
        bumpMap,
        bumpScale: 0.22,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    const trimMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: palette.trimHex,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    const darkIronMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0x1e242d,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    const goldBrassMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    const accentEmissiveMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: palette.accentHex,
        emissive: palette.accentHex,
        emissiveIntensity: 0.9,
        gradientMap: toonGrad,
      }),
    );
    const secondaryEmissiveMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: palette.secondaryHex,
        emissive: palette.secondaryHex,
        emissiveIntensity: 0.92,
        gradientMap: toonGrad,
      }),
    );

    // 4. RIVERS & ARCHED STONE BRIDGES (e.g. Tape 01 Black-Water Causeway)
    for (const river of layout.riverZones) {
      this.buildRiverZone3D(river, darkIronMat, isTape01, gen);
    }
    for (const bridge of layout.bridgeSpans) {
      this.buildArchedBridge3D(bridge, wallMat, trimMat, darkIronMat, toonGrad);
    }

    // 5. FLOOR HAZARDS: MIST VENTS, BEAT-SYNCED CIRCUIT CONDUITS, GRAVITY WELLS
    if (layout.mistVents) {
      this.buildMistVents3D(layout.mistVents, toonGrad);
    }
    if (layout.circuitConduits) {
      this.buildCircuitConduits3D(layout.circuitConduits, toonGrad);
    }
    if (layout.gravityWells) {
      this.buildGravityWells3D(layout.gravityWells, toonGrad);
    }

    // 6. REAL 3D EXTRUDED OBSTACLES, WALLS & LANDMARKS (1:1 collision match + #09090D ink outlines!)
    for (const ob of layout.obstacles) {
      if (ob.visualHidden) continue;
      this.buildObstacleMesh3D(
        ob,
        trackId,
        wallMat,
        trimMat,
        darkIronMat,
        goldBrassMat,
        accentEmissiveMat,
        secondaryEmissiveMat,
        toonGrad,
      );
    }

    // 7. EXTRACTION ARCHWAY (Inked Glowing 3D Portal Gate at exact trigger position)
    this.buildExtractionArch3D(
      layout,
      trackId,
      palette,
      wallMat,
      trimMat,
      accentEmissiveMat,
      secondaryEmissiveMat,
      toonGrad,
    );

    // 8. LYRIC-DRIVEN 3D BIOME SETPIECES, SHRINE RINGS, DYNAMIC LIGHTS & SHIFTING PARTICLES
    this.buildBiomeSetpieces3D(
      trackId,
      layout,
      palette,
      wallMat,
      trimMat,
      darkIronMat,
      goldBrassMat,
      accentEmissiveMat,
      secondaryEmissiveMat,
      toonGrad,
    );
  }

  private addDynamicLight(
    x: number,
    y: number,
    z: number,
    color: number,
    intensity: number,
    distance: number,
    phase: number,
    beatBoost = 6,
    strobeHz?: number,
    strobeOffset?: number,
  ): void {
    const light = new THREE.PointLight(color, intensity, distance, 1.6);
    light.position.set(x, y, z);
    this.worldGroup.add(light);
    this.dynamicLights.push({
      light,
      baseIntensity: intensity,
      phase,
      beatBoost,
      strobeHz,
      strobeOffset,
    });
  }

  private addBrazier3D(
    x: number,
    baseY: number,
    z: number,
    ironMat: THREE.Material,
    toonGrad: THREE.DataTexture,
    flameHex: number,
    phase: number,
    lightDist = 18,
  ): void {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);

    const bowlGeom = this.trackGeom(new THREE.CylinderGeometry(0.72, 0.42, 0.58, 7));
    const bowl = new THREE.Mesh(bowlGeom, ironMat);
    bowl.position.y = 0.29;
    this.addInkOutline(bowl, bowlGeom, 24);

    const outerFlameMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: flameHex,
        emissive: flameHex,
        emissiveIntensity: 1.05,
        gradientMap: toonGrad,
      }),
    );
    const innerFlameMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0xfef08a,
        emissive: 0xfef08a,
        emissiveIntensity: 1.2,
        gradientMap: toonGrad,
      }),
    );

    const outerFlame = new THREE.Mesh(
      this.trackGeom(new THREE.ConeGeometry(0.46, 1.35, 6)),
      outerFlameMat,
    );
    outerFlame.position.y = 1.1;
    const innerFlame = new THREE.Mesh(
      this.trackGeom(new THREE.ConeGeometry(0.24, 0.85, 5)),
      innerFlameMat,
    );
    innerFlame.position.y = 0.92;

    g.add(bowl, outerFlame, innerFlame);
    this.worldGroup.add(g);
    this.addDynamicLight(x, baseY + 1.9, z, flameHex, 15, lightDist, phase, 7);

    this.animatedHooks.push({
      update: (t, beat) => {
        const sY = 0.88 + Math.sin(t * 11.5 + phase) * 0.2 + beat * 0.22;
        const sXZ = 0.92 + Math.cos(t * 9.2 + phase) * 0.1;
        outerFlame.scale.set(sXZ, sY, sXZ);
        outerFlame.rotation.y = t * 2.1 + phase;
        innerFlame.scale.set(sXZ * 0.9, sY * 1.08, sXZ * 0.9);
      },
    });
  }

  private buildRiverZone3D(
    river: RiverZoneSpec,
    curbMat: THREE.Material,
    isTape01 = false,
    gen = 0,
  ): void {
    if (river.polygon.length < 3) return;
    const shape = new THREE.Shape();
    shape.moveTo(river.polygon[0].x, -river.polygon[0].y);
    for (let i = 1; i < river.polygon.length; i += 1) {
      shape.lineTo(river.polygon[i].x, -river.polygon[i].y);
    }
    shape.closePath();

    const riverTex = this.trackTex(createRiverTexture());
    if (isTape01) {
      riverTex.repeat.set(0.072, 0.072);
      riverTex.anisotropy = Math.min(8, this.maxAnisotropy);
      withT1TerrainSheet((img) => {
        if (this.worldGeneration !== gen) return;
        const rCanvas = riverTex.image as HTMLCanvasElement;
        rCanvas.width = 512;
        rCanvas.height = 512;
        const rctx = rCanvas.getContext('2d');
        if (rctx) {
          paintTerrainQuad(img, 1, rctx, 512, 0.015);
          riverTex.needsUpdate = true;
        }
      });
    }
    const riverMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: riverTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );

    const riverGeom = this.trackGeom(new THREE.ShapeGeometry(shape, 8));
    riverGeom.rotateX(-Math.PI * 0.5);
    const riverMesh = new THREE.Mesh(riverGeom, riverMat);
    riverMesh.position.y = 0.05;
    this.worldGroup.add(riverMesh);

    // Inked shoreline border & glowing violet-cyan water seam
    const shorePts = river.polygon.map((p) => new THREE.Vector3(p.x, 0.12, p.y));
    shorePts.push(new THREE.Vector3(river.polygon[0].x, 0.12, river.polygon[0].y));
    const shoreGeom = this.trackGeom(new THREE.BufferGeometry().setFromPoints(shorePts));
    if (this.inkLineMat) {
      this.worldGroup.add(new THREE.Line(shoreGeom, this.inkLineMat));
    }

    // Subtle raised stone curb strip flanking the chasm river
    const curbGeom = this.trackGeom(
      new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false }),
    );
    curbGeom.rotateX(Math.PI * 0.5);
    const curbMesh = new THREE.Mesh(curbGeom, curbMat);
    curbMesh.position.y = 0.03;
    this.worldGroup.add(curbMesh);

    const fx = river.flowDirX * 0.14;
    const fy = river.flowDirY * 0.14;
    this.animatedHooks.push({
      update: (t) => {
        riverTex.offset.set((t * fx) % 1, (t * fy) % 1);
      },
    });
  }

  private buildArchedBridge3D(
    bridge: BridgeSpanSpec,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    ironMat: THREE.Material,
    toonGrad: THREE.DataTexture,
  ): void {
    const cx = (bridge.xMin + bridge.xMax) * 0.5;
    const cy = (bridge.yMin + bridge.yMax) * 0.5;
    const w = Math.max(2, bridge.xMax - bridge.xMin);
    const d = Math.max(2, bridge.yMax - bridge.yMin);

    // Multi-segment gently arched stone bridge deck over the river
    const segments = 5;
    const segW = w / segments;
    for (let i = 0; i < segments; i += 1) {
      const frac = (i + 0.5) / segments;
      const archLift = Math.sin(frac * Math.PI) * 0.52;
      const sx = bridge.xMin + segW * (i + 0.5);
      const slabGeom = this.trackGeom(new THREE.BoxGeometry(segW + 0.14, 0.55 + archLift, d));
      const slab = new THREE.Mesh(slabGeom, i % 2 === 0 ? trimMat : wallMat);
      slab.position.set(sx, (0.55 + archLift) * 0.5 - 0.1, cy);
      slab.receiveShadow = !this.isSoftwareGl;
      slab.castShadow = !this.isSoftwareGl;
      this.addInkOutline(slab, slabGeom, 24);
      this.worldGroup.add(slab);
    }

    // Inked stone bridge parapets (north & south railings)
    for (const para of [bridge.leftParapet, bridge.rightParapet]) {
      const pw = Math.max(1.2, para.halfW * 2);
      const pd = Math.max(0.6, para.halfH * 2);
      const ph = 1.45;
      const paraGeom = this.trackGeom(new THREE.BoxGeometry(pw, ph, pd));
      const paraMesh = new THREE.Mesh(paraGeom, wallMat);
      paraMesh.position.set(para.x, ph * 0.5 + 0.25, para.y);
      paraMesh.castShadow = !this.isSoftwareGl;
      this.addInkOutline(paraMesh, paraGeom, 24);
      this.worldGroup.add(paraMesh);
    }

    // Bridge corner pillars + flickering gothic braziers
    for (let i = 0; i < bridge.pillars.length; i += 1) {
      const pil = bridge.pillars[i];
      const r = pil.radius ?? Math.max(pil.halfW, pil.halfH, 0.7);
      const pilGeom = this.trackGeom(new THREE.BoxGeometry(r * 1.85, 2.5, r * 1.85));
      const pilMesh = new THREE.Mesh(pilGeom, trimMat);
      pilMesh.position.set(pil.x, 1.25, pil.y);
      pilMesh.castShadow = !this.isSoftwareGl;
      this.addInkOutline(pilMesh, pilGeom, 24);
      this.worldGroup.add(pilMesh);

      if (i % 2 === 0) {
        this.addBrazier3D(pil.x, 2.52, pil.y, ironMat, toonGrad, 0xff8a2b, i * 1.7 + cx * 0.1, 16);
      }
    }
  }

  private buildMistVents3D(
    vents: NonNullable<HandcraftedLevelLayout['mistVents']>,
    toonGrad: THREE.DataTexture,
  ): void {
    const ventMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0x84cc16,
        emissive: 0x65a30d,
        emissiveIntensity: 0.78,
        transparent: true,
        opacity: 0.55,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const rimMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.42,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    vents.forEach((vent, idx) => {
      const inner = new THREE.Mesh(
        this.trackGeom(new THREE.CircleGeometry(vent.radius * 0.72, 20)),
        ventMat,
      );
      inner.rotation.x = -Math.PI * 0.5;
      inner.position.set(vent.x, 0.08, vent.y);

      const outer = new THREE.Mesh(
        this.trackGeom(new THREE.RingGeometry(vent.radius * 0.66, vent.radius, 24)),
        rimMat,
      );
      outer.rotation.x = -Math.PI * 0.5;
      outer.position.set(vent.x, 0.06, vent.y);

      this.worldGroup.add(inner, outer);
      this.addDynamicLight(vent.x, 1.4, vent.y, 0x84cc16, 12, 14, idx * 2.1, 6);

      this.animatedHooks.push({
        update: (t, beat, atmosMix) => {
          const pulse = 0.9 + Math.sin(t * 2.6 + idx * 1.4) * 0.12 + beat * 0.08 + atmosMix * 0.14;
          inner.scale.setScalar(pulse);
          outer.rotation.z = t * 0.65 * (idx % 2 === 0 ? 1 : -1);
          outer.scale.setScalar(0.95 + Math.cos(t * 2.1 + idx) * 0.08 + atmosMix * 0.12);
        },
      });
    });
  }

  private buildCircuitConduits3D(
    conduits: NonNullable<HandcraftedLevelLayout['circuitConduits']>,
    toonGrad: THREE.DataTexture,
  ): void {
    const baseChannelMat = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0x111a17,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    conduits.forEach((cond, idx) => {
      const dx = cond.x2 - cond.x1;
      const dy = cond.y2 - cond.y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const mx = (cond.x1 + cond.x2) * 0.5;
      const my = (cond.y1 + cond.y2) * 0.5;
      const ang = Math.atan2(dy, dx);

      const frameGeom = this.trackGeom(new THREE.BoxGeometry(len, 0.16, cond.halfWidth * 2));
      const frame = new THREE.Mesh(frameGeom, baseChannelMat);
      frame.position.set(mx, 0.04, my);
      frame.rotation.y = -ang;
      this.addInkOutline(frame, frameGeom, 24);

      const neonMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x22c55e,
          transparent: true,
          opacity: 0.72,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      const strip = new THREE.Mesh(
        this.trackGeom(new THREE.PlaneGeometry(len - 0.5, Math.max(0.55, cond.halfWidth * 1.15))),
        neonMat,
      );
      strip.rotation.x = -Math.PI * 0.5;
      strip.rotation.z = ang;
      strip.position.set(mx, 0.13, my);

      this.worldGroup.add(frame, strip);

      this.animatedHooks.push({
        update: (t, beat, atmosMix) => {
          // 136 BPM = 2.2667 beats/sec alternating conduit voltage surge
          const beatPhase = Math.sin(t * (136 / 60) * Math.PI + cond.phaseOffset * Math.PI);
          const surge = Math.max(0, beatPhase) * 0.65 + beat * 0.35;
          neonMat.opacity = 0.34 + surge * 0.62;
          if (atmosMix > 0.65 && idx % 2 === 1) {
            neonMat.color.setHex(surge > 0.55 ? 0xef4444 : 0x4ade80);
          } else {
            neonMat.color.setHex(surge > 0.55 ? 0x4ade80 : 0x16a34a);
          }
        },
      });
    });
  }

  private buildGravityWells3D(
    wells: NonNullable<HandcraftedLevelLayout['gravityWells']>,
    toonGrad: THREE.DataTexture,
  ): void {
    const ringMatA = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.72,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const ringMatB = this.trackMat(
      new THREE.MeshToonMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.6,
        gradientMap: toonGrad,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );

    wells.forEach((well, idx) => {
      const outer = new THREE.Mesh(
        this.trackGeom(new THREE.TorusGeometry(well.radius * 0.85, 0.16, 8, 26)),
        ringMatA,
      );
      outer.rotation.x = Math.PI * 0.5;
      outer.position.set(well.x, 0.18, well.y);

      const inner = new THREE.Mesh(
        this.trackGeom(new THREE.TorusGeometry(well.radius * 0.48, 0.14, 8, 22)),
        ringMatB,
      );
      inner.rotation.x = Math.PI * 0.5;
      inner.position.set(well.x, 0.34, well.y);

      this.worldGroup.add(outer, inner);
      this.addDynamicLight(well.x, 1.8, well.y, 0x22c55e, 14, 16, idx * 2.3, 8);

      this.animatedHooks.push({
        update: (t, beat) => {
          outer.rotation.z = t * 1.15 + idx;
          inner.rotation.z = -t * 1.9 - idx;
          const s = 0.92 + Math.sin(t * 3.4 + idx) * 0.1 + beat * 0.08;
          inner.scale.setScalar(s);
          inner.position.y = 0.28 + Math.sin(t * 2.8 + idx) * 0.16;
        },
      });
    });
  }

  private buildObstacleMesh3D(
    ob: LevelObstacleSpec,
    trackId: string,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    ironMat: THREE.Material,
    goldMat: THREE.Material,
    accentMat: THREE.Material,
    secondaryMat: THREE.Material,
    toonGrad: THREE.DataTexture,
  ): void {
    const h = Math.max(1.4, Math.min(7.8, ob.heightUnits * 0.86));

    // === BESPOKE LANDMARK OVERRIDES BY OBSTACLE ID / SPRITE KEY ===

    // 1. Tape 02: Octagonal Nurses' Station Desk (`er_nurses_station`)
    if (ob.id === 'er_nurses_station' || ob.spriteKey === 'fateful_desk') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const baseGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.94, r, 2.3, 8));
      const base = new THREE.Mesh(baseGeom, wallMat);
      base.position.set(ob.x, 1.15, ob.y);
      base.castShadow = !this.isSoftwareGl;
      base.receiveShadow = !this.isSoftwareGl;
      this.addInkOutline(base, baseGeom, 20);

      const topGeom = this.trackGeom(new THREE.CylinderGeometry(r * 1.03, r * 0.98, 0.34, 8));
      const top = new THREE.Mesh(topGeom, trimMat);
      top.position.set(ob.x, 2.42, ob.y);
      this.addInkOutline(top, topGeom, 20);
      this.worldGroup.add(base, top);

      // Glowing triage monitors around the octagonal counter
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        const monGeom = this.trackGeom(new THREE.BoxGeometry(1.4, 1.0, 0.65));
        const mon = new THREE.Mesh(monGeom, ironMat);
        mon.position.set(ob.x + Math.cos(a) * (r * 0.55), 3.05, ob.y + Math.sin(a) * (r * 0.55));
        mon.rotation.y = -a + Math.PI * 0.5;
        this.addInkOutline(mon, monGeom, 22);
        const scr = new THREE.Mesh(
          this.trackGeom(new THREE.PlaneGeometry(1.1, 0.72)),
          i === 1 ? secondaryMat : accentMat,
        );
        scr.position.z = 0.35;
        mon.add(scr);
        this.worldGroup.add(mon);
      }
      this.addDynamicLight(ob.x, 4.4, ob.y, 0x38bdf8, 20, 22, 0.5, 8);
      return;
    }

    // 2. Tape 02: Recessed Glowing MRI Pit (`er_mri_pit`)
    if (ob.id === 'er_mri_pit' || ob.spriteKey === 'fateful_mri_pit') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const pitRingGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.94, 0.58, 8, 22));
      const pitRing = new THREE.Mesh(pitRingGeom, wallMat);
      pitRing.rotation.x = Math.PI * 0.5;
      pitRing.position.set(ob.x, 0.24, ob.y);
      this.addInkOutline(pitRing, pitRingGeom, 26);

      const innerCore = new THREE.Mesh(
        this.trackGeom(new THREE.RingGeometry(r * 0.25, r * 0.84, 24)),
        accentMat,
      );
      innerCore.rotation.x = -Math.PI * 0.5;
      innerCore.position.set(ob.x, 0.08, ob.y);

      const mriCoilGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.62, 0.26, 8, 20));
      const mriCoil = new THREE.Mesh(mriCoilGeom, secondaryMat);
      mriCoil.position.set(ob.x, 1.35, ob.y);
      this.addInkOutline(mriCoil, mriCoilGeom, 28);

      this.worldGroup.add(pitRing, innerCore, mriCoil);
      this.addDynamicLight(ob.x, 2.8, ob.y, 0x38bdf8, 22, 24, 1.1, 11);
      this.animatedHooks.push({
        update: (t, beat) => {
          mriCoil.rotation.y = t * 1.4;
          mriCoil.rotation.x = Math.sin(t * 1.2) * 0.35;
          innerCore.scale.setScalar(0.95 + beat * 0.08);
        },
      });
      return;
    }

    // 3. Tape 03: Central Music-Box Crib w/ Giant Rotating Wind-Up Key (`dh_music_box_crib`)
    if (ob.id === 'dh_music_box_crib' || ob.spriteKey === 'dh_music_box_crib') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const baseGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.92, r * 1.02, 2.4, 10));
      const base = new THREE.Mesh(baseGeom, wallMat);
      base.position.set(ob.x, 1.2, ob.y);
      base.castShadow = !this.isSoftwareGl;
      base.receiveShadow = !this.isSoftwareGl;
      this.addInkOutline(base, baseGeom, 20);
      this.worldGroup.add(base);

      // Vertical inked crib bars + top rail ring
      const railRingGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.84, 0.22, 8, 18));
      const railRing = new THREE.Mesh(railRingGeom, trimMat);
      railRing.rotation.x = Math.PI * 0.5;
      railRing.position.set(ob.x, 4.1, ob.y);
      this.addInkOutline(railRing, railRingGeom, 24);
      this.worldGroup.add(railRing);

      const barGeom = this.trackGeom(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 6));
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        const bar = new THREE.Mesh(barGeom, trimMat);
        bar.position.set(ob.x + Math.cos(a) * r * 0.84, 3.2, ob.y + Math.sin(a) * r * 0.84);
        this.addInkOutline(bar, barGeom, 26);
        this.worldGroup.add(bar);
      }

      // Giant spinning golden Wind-Up Key crowning the Music-Box Crib
      const keyGroup = new THREE.Group();
      keyGroup.position.set(ob.x, 4.4, ob.y);
      const stemGeom = this.trackGeom(new THREE.CylinderGeometry(0.3, 0.3, 2.5, 8));
      const stem = new THREE.Mesh(stemGeom, goldMat);
      stem.position.y = 1.25;
      this.addInkOutline(stem, stemGeom, 24);
      const loopGeom = this.trackGeom(new THREE.TorusGeometry(0.98, 0.24, 8, 16));
      const loopL = new THREE.Mesh(loopGeom, goldMat);
      loopL.position.set(-1.02, 2.4, 0);
      this.addInkOutline(loopL, loopGeom, 24);
      const loopR = new THREE.Mesh(loopGeom, goldMat);
      loopR.position.set(1.02, 2.4, 0);
      this.addInkOutline(loopR, loopGeom, 24);
      keyGroup.add(stem, loopL, loopR);
      this.worldGroup.add(keyGroup);
      this.addDynamicLight(ob.x, 6.2, ob.y, 0xa855f7, 26, 28, 0.4, 12);

      this.animatedHooks.push({
        update: (t, beat) => {
          keyGroup.rotation.y = t * 1.15;
          keyGroup.position.y = 4.4 + beat * 0.18;
        },
      });
      return;
    }

    // 4. Tape 03: East Giant Cuckoo Clock Tower w/ Swinging Brass Pendulum (`dh_cuckoo_clock`)
    if (ob.id === 'dh_cuckoo_clock' || ob.spriteKey === 'dh_cuckoo_clock') {
      const w = Math.max(3.6, ob.halfW * 2);
      const d = Math.max(3.6, ob.halfH * 2);
      const towerH = 7.4;
      const towerGeom = this.trackGeom(new THREE.BoxGeometry(w, towerH, d));
      const tower = new THREE.Mesh(towerGeom, wallMat);
      tower.position.set(ob.x, towerH * 0.5, ob.y);
      tower.castShadow = !this.isSoftwareGl;
      this.addInkOutline(tower, towerGeom, 20);

      // Pitched gothic cuckoo roof
      const roofGeom = this.trackGeom(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 3.2, 4));
      const roof = new THREE.Mesh(roofGeom, trimMat);
      roof.position.set(ob.x, towerH + 1.6, ob.y);
      roof.rotation.y = Math.PI * 0.25;
      roof.castShadow = !this.isSoftwareGl;
      this.addInkOutline(roof, roofGeom, 20);

      // Inked Roman-numeral clock dial facing camera (+Z)
      const dialTex = this.trackTex(createClockFaceTexture());
      const dialMat = this.trackMat(new THREE.MeshBasicMaterial({ map: dialTex }));
      const dial = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(1.55, 20)), dialMat);
      dial.position.set(ob.x, towerH - 1.5, ob.y + d * 0.52);

      // Swinging brass pendulum mounted below the dial
      const pendulumPivot = new THREE.Group();
      pendulumPivot.position.set(ob.x, towerH - 3.2, ob.y + d * 0.56);
      const rodGeom = this.trackGeom(new THREE.CylinderGeometry(0.14, 0.14, 3.3, 8));
      const rod = new THREE.Mesh(rodGeom, goldMat);
      rod.position.y = -1.65;
      this.addInkOutline(rod, rodGeom, 24);
      const bobGeom = this.trackGeom(new THREE.CylinderGeometry(0.86, 0.86, 0.3, 14));
      const bob = new THREE.Mesh(bobGeom, goldMat);
      bob.rotation.x = Math.PI * 0.5;
      bob.position.y = -3.3;
      this.addInkOutline(bob, bobGeom, 24);
      pendulumPivot.add(rod, bob);

      this.worldGroup.add(tower, roof, dial, pendulumPivot);
      this.addDynamicLight(ob.x, towerH + 0.5, ob.y + d * 0.8, 0xef4444, 18, 22, 1.3, 10);

      this.animatedHooks.push({
        update: (t, _beat, atmosMix) => {
          const speed = 2.8 + atmosMix * 1.4;
          pendulumPivot.rotation.z = Math.sin(t * speed) * 0.52;
        },
      });
      return;
    }

    // 5. Tape 03: Oversized Painted 3D Alphabet Blocks (`dh_toy_blocks_sw`, `dh_toy_blocks_ne`)
    if (ob.spriteKey === 'dh_toy_blocks') {
      const letters = ob.id.includes('sw') ? ['A', 'B', 'C'] : ['X', 'R', 'Z'];
      const colors = [
        ['#991b1b', '#581c87'],
        ['#166534', '#4c1d95'],
        ['#9a3412', '#1e3a8a'],
      ];
      const baseSize = Math.max(2.1, Math.min(ob.halfW, ob.halfH) * 1.15);
      const offsets: Array<[number, number, number, number]> = [
        [-baseSize * 0.42, baseSize * 0.5, baseSize * 0.12, 0.18],
        [baseSize * 0.44, baseSize * 0.5, -baseSize * 0.18, -0.26],
        [0, baseSize * 1.46, 0, 0.38],
      ];
      offsets.forEach(([ox, oy, oz, rotY], idx) => {
        const tex = this.trackTex(
          createAlphabetBlockTexture(letters[idx], colors[idx][0], colors[idx][1]),
        );
        const blockMat = this.trackMat(
          new THREE.MeshToonMaterial({
            map: tex,
            gradientMap: toonGrad,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
          }),
        );
        const cubeGeom = this.trackGeom(new THREE.BoxGeometry(baseSize, baseSize, baseSize));
        const cube = new THREE.Mesh(cubeGeom, blockMat);
        cube.position.set(ob.x + ox, oy, ob.y + oz);
        cube.rotation.y = rotY;
        cube.castShadow = !this.isSoftwareGl;
        cube.receiveShadow = !this.isSoftwareGl;
        this.addInkOutline(cube, cubeGeom, 20);
        this.worldGroup.add(cube);
      });
      return;
    }

    // 6. Tape 03: Glowing Jack-o-Lantern Toy Cages (`dh_pumpkin_cage_nw`, `dh_pumpkin_cage_se`)
    if (ob.spriteKey === 'dh_pumpkin_cage') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const plinthGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.92, r, 0.7, 8));
      const plinth = new THREE.Mesh(plinthGeom, wallMat);
      plinth.position.set(ob.x, 0.35, ob.y);
      this.addInkOutline(plinth, plinthGeom, 22);

      // Glowing jack-o-lantern orb inside the iron cage
      const pumpkinMat = this.trackMat(
        new THREE.MeshToonMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.95,
          gradientMap: toonGrad,
        }),
      );
      const pumpkinGeom = this.trackGeom(new THREE.SphereGeometry(r * 0.56, 10, 8));
      const pumpkin = new THREE.Mesh(pumpkinGeom, pumpkinMat);
      pumpkin.scale.set(1.08, 0.86, 1.08);
      pumpkin.position.set(ob.x, 1.85, ob.y);
      this.addInkOutline(pumpkin, pumpkinGeom, 30);

      // Iron cage bars + top ring
      const capRingGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.82, 0.16, 6, 14));
      const capRing = new THREE.Mesh(capRingGeom, ironMat);
      capRing.rotation.x = Math.PI * 0.5;
      capRing.position.set(ob.x, 3.6, ob.y);
      this.addInkOutline(capRing, capRingGeom, 24);

      const barGeom = this.trackGeom(new THREE.CylinderGeometry(0.11, 0.11, 3.0, 6));
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const bar = new THREE.Mesh(barGeom, ironMat);
        bar.position.set(ob.x + Math.cos(a) * r * 0.82, 2.1, ob.y + Math.sin(a) * r * 0.82);
        this.addInkOutline(bar, barGeom, 26);
        this.worldGroup.add(bar);
      }

      this.worldGroup.add(plinth, pumpkin, capRing);
      this.addDynamicLight(ob.x, 2.4, ob.y, 0xf97316, 20, 20, ob.x * 0.2, 8);
      this.animatedHooks.push({
        update: (t) => {
          pumpkin.rotation.y = Math.sin(t * 1.6 + ob.x) * 0.35;
        },
      });
      return;
    }

    // 7. Tape 03: Snapping Gear Craters (`dh_gear_crater_west`, `dh_gear_crater_east`)
    if (ob.kind === 'gear_crater' || ob.spriteKey === 'dh_gear_crater') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const rimGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.94, 0.42, 8, 20));
      const rim = new THREE.Mesh(rimGeom, wallMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(ob.x, 0.22, ob.y);
      this.addInkOutline(rim, rimGeom, 24);

      const gearGroup = new THREE.Group();
      gearGroup.position.set(ob.x, 0.25, ob.y);
      const hubGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.28, 12));
      const hub = new THREE.Mesh(hubGeom, goldMat);
      this.addInkOutline(hub, hubGeom, 22);
      gearGroup.add(hub);
      const toothGeom = this.trackGeom(new THREE.BoxGeometry(0.55, 0.3, 0.68));
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(toothGeom, goldMat);
        tooth.position.set(Math.cos(a) * r * 0.72, 0, Math.sin(a) * r * 0.72);
        tooth.rotation.y = -a;
        this.addInkOutline(tooth, toothGeom, 24);
        gearGroup.add(tooth);
      }

      this.worldGroup.add(rim, gearGroup);
      this.addDynamicLight(ob.x, 1.8, ob.y, 0x84cc16, 15, 16, ob.x * 0.3, 7);
      const dir = ob.x < 0 ? 1 : -1;
      this.animatedHooks.push({
        update: (t) => {
          gearGroup.rotation.y = t * 1.45 * dir;
        },
      });
      return;
    }

    // 8. Tape 04: Bent 3D Iron Primate Containment Cages ("No more cages!" — `sf_primate_cage_*`)
    if (ob.spriteKey === 'sf_containment_cage') {
      const w = Math.max(3.4, ob.halfW * 2);
      const d = Math.max(3.4, ob.halfH * 2);
      const baseGeom = this.trackGeom(new THREE.BoxGeometry(w, 0.75, d));
      const base = new THREE.Mesh(baseGeom, wallMat);
      base.position.set(ob.x, 0.375, ob.y);
      this.addInkOutline(base, baseGeom, 20);

      const roofGeom = this.trackGeom(new THREE.BoxGeometry(w * 1.04, 0.55, d * 1.04));
      const roof = new THREE.Mesh(roofGeom, ironMat);
      roof.position.set(ob.x, 4.75, ob.y);
      this.addInkOutline(roof, roofGeom, 20);

      this.worldGroup.add(base, roof);

      // Vertical & dramatically bent/splayed outward iron containment bars!
      const barGeom = this.trackGeom(new THREE.CylinderGeometry(0.14, 0.14, 4.1, 6));
      const perimBars = 12;
      for (let i = 0; i < perimBars; i += 1) {
        const a = (i / perimBars) * Math.PI * 2;
        const bx = Math.cos(a) * (w * 0.44);
        const bz = Math.sin(a) * (d * 0.44);
        const isRipped = i === 1 || i === 2 || i === 3 || i === 11;
        const bar = new THREE.Mesh(barGeom, ironMat);
        bar.position.set(ob.x + bx, 2.75, ob.y + bz);
        if (isRipped) {
          // Bent outward toward the center aisle where the Silverback broke free!
          bar.rotation.z = (bx >= 0 ? -1 : 1) * 0.36;
          bar.rotation.x = (bz >= 0 ? 1 : -1) * 0.24;
          bar.position.x += bx * 0.18;
        }
        this.addInkOutline(bar, barGeom, 26);
        this.worldGroup.add(bar);
      }

      // Crimson containment-breach beacon atop the cage
      const beacon = new THREE.Mesh(
        this.trackGeom(new THREE.CylinderGeometry(0.45, 0.55, 0.65, 8)),
        secondaryMat,
      );
      beacon.position.set(ob.x, 5.3, ob.y);
      this.worldGroup.add(beacon);
      this.addDynamicLight(ob.x, 5.8, ob.y, 0xef4444, 18, 22, ob.y * 0.4, 9, 2.4, ob.y > 0 ? Math.PI : 0);
      return;
    }

    // 9. Tape 04: Da Brig's Hovering Psychonaut Saucer Console (`sf_psychonaut_console`)
    if (ob.id === 'sf_psychonaut_console' || ob.spriteKey === 'sf_psychonaut_console') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const baseGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.85, r, 2.2, 10));
      const base = new THREE.Mesh(baseGeom, wallMat);
      base.position.set(ob.x, 1.1, ob.y);
      base.castShadow = !this.isSoftwareGl;
      this.addInkOutline(base, baseGeom, 20);
      this.worldGroup.add(base);

      const saucerGroup = new THREE.Group();
      saucerGroup.position.set(ob.x, 4.9, ob.y);
      const discGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.72, r * 0.98, 0.92, 16));
      const disc = new THREE.Mesh(discGeom, trimMat);
      this.addInkOutline(disc, discGeom, 22);
      const domeGeom = this.trackGeom(new THREE.SphereGeometry(r * 0.44, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
      const dome = new THREE.Mesh(domeGeom, accentMat);
      dome.position.y = 0.42;
      this.addInkOutline(dome, domeGeom, 26);
      const haloGeom = this.trackGeom(new THREE.TorusGeometry(r * 1.12, 0.2, 8, 28));
      const halo = new THREE.Mesh(haloGeom, accentMat);
      halo.rotation.x = Math.PI * 0.42;
      saucerGroup.add(disc, dome, halo);
      this.worldGroup.add(saucerGroup);
      this.addDynamicLight(ob.x, 6.2, ob.y, 0x22c55e, 26, 26, 2.2, 12);

      this.animatedHooks.push({
        update: (t, beat) => {
          saucerGroup.position.y = 4.9 + Math.sin(t * 2.1) * 0.55 + beat * 0.2;
          disc.rotation.y = t * 1.5;
          halo.rotation.z = t * 2.3;
        },
      });
      return;
    }

    // 10. Tape 04: Central Molten Dragon-Core Broadcast Spire (`sf_dragon_core_pit`)
    if (ob.id === 'sf_dragon_core_pit' || ob.kind === 'dragon_core_pit') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const ringGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.95, 0.58, 8, 22));
      const ring = new THREE.Mesh(ringGeom, wallMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(ob.x, 0.3, ob.y);
      this.addInkOutline(ring, ringGeom, 24);

      const corePillarGeom = this.trackGeom(new THREE.CylinderGeometry(1.15, 1.8, 6.8, 8));
      const corePillar = new THREE.Mesh(corePillarGeom, ironMat);
      corePillar.position.set(ob.x, 3.4, ob.y);
      corePillar.castShadow = !this.isSoftwareGl;
      this.addInkOutline(corePillar, corePillarGeom, 20);

      const magmaCore = new THREE.Mesh(
        this.trackGeom(new THREE.CircleGeometry(r * 0.85, 22)),
        secondaryMat,
      );
      magmaCore.rotation.x = -Math.PI * 0.5;
      magmaCore.position.set(ob.x, 0.1, ob.y);

      const spireRing1 = new THREE.Mesh(
        this.trackGeom(new THREE.TorusGeometry(r * 1.15, 0.24, 8, 28)),
        accentMat,
      );
      spireRing1.rotation.x = Math.PI * 0.5;
      spireRing1.position.set(ob.x, 3.2, ob.y);

      const spireRing2 = new THREE.Mesh(
        this.trackGeom(new THREE.TorusGeometry(r * 0.85, 0.22, 8, 28)),
        secondaryMat,
      );
      spireRing2.rotation.x = Math.PI * 0.5;
      spireRing2.position.set(ob.x, 5.6, ob.y);

      this.worldGroup.add(ring, corePillar, magmaCore, spireRing1, spireRing2);
      this.addDynamicLight(ob.x, 7.2, ob.y, 0x22c55e, 32, 34, 0.0, 14);
      this.addDynamicLight(ob.x, 3.8, ob.y, 0xef4444, 22, 26, 1.5, 12);

      this.animatedHooks.push({
        update: (t, beat, atmosMix) => {
          const spinBoost = 1 + atmosMix * 0.85;
          spireRing1.rotation.z = t * 1.4 * spinBoost;
          spireRing2.rotation.z = -t * 1.9 * spinBoost;
          spireRing1.position.y = 3.0 + Math.sin(t * 2.4) * 0.65 + beat * 0.35;
          spireRing2.position.y = 5.5 + Math.cos(t * 2.8) * 0.65;
          magmaCore.scale.setScalar(0.94 + beat * 0.1);
        },
      });
      return;
    }

    // 11. Generic Circular Obstacles (Wells, Pillars, Marionette Posts, Cable Pylons)
    if (ob.shape === 'circle' || ob.role === 'well' || ob.role === 'ruin_pillar') {
      const r = ob.radius ?? Math.max(ob.halfW, ob.halfH);
      const sides = ob.role === 'well' ? 12 : 8;
      const cylGeom = this.trackGeom(new THREE.CylinderGeometry(r * 0.88, r, h, sides));
      const mesh = new THREE.Mesh(cylGeom, wallMat);
      mesh.position.set(ob.x, h * 0.5, ob.y);
      mesh.castShadow = !this.isSoftwareGl;
      mesh.receiveShadow = !this.isSoftwareGl;
      this.addInkOutline(mesh, cylGeom, 22);
      this.worldGroup.add(mesh);

      const capGeom = this.trackGeom(new THREE.TorusGeometry(r * 0.8, 0.22, 6, sides));
      const cap = new THREE.Mesh(
        capGeom,
        trackId === 'track_03_cursery_rhymez' || trackId === 'track_04_steel_and_flesh'
          ? accentMat
          : secondaryMat,
      );
      cap.rotation.x = Math.PI * 0.5;
      cap.position.set(ob.x, h + 0.08, ob.y);
      this.worldGroup.add(cap);

      if (ob.id === 'fk_ossuary_well') {
        this.addBrazier3D(ob.x, h + 0.1, ob.y, ironMat, toonGrad, 0xb347ff, 0.7, 20);
      }
      return;
    }

    // 12. Continuous Wall Segments (`wallStart` -> `wallEnd`) with Inked Cornice & Storm Sconces!
    if (ob.wallStart && ob.wallEnd) {
      const dx = ob.wallEnd.x - ob.wallStart.x;
      const dy = ob.wallEnd.y - ob.wallStart.y;
      const len = Math.max(1.2, Math.hypot(dx, dy));
      const thickness = Math.max(1.0, ob.wallThickness ?? ob.halfH * 2);
      const ang = Math.atan2(dy, dx);
      const mx = (ob.wallStart.x + ob.wallEnd.x) * 0.5;
      const my = (ob.wallStart.y + ob.wallEnd.y) * 0.5;

      const wallGroup = new THREE.Group();
      wallGroup.position.set(mx, 0, my);
      wallGroup.rotation.y = -ang;

      const bodyGeom = this.trackGeom(new THREE.BoxGeometry(len, h, thickness));
      const body = new THREE.Mesh(bodyGeom, wallMat);
      body.position.y = h * 0.5;
      body.castShadow = !this.isSoftwareGl;
      body.receiveShadow = !this.isSoftwareGl;
      this.addInkOutline(body, bodyGeom, 20);
      wallGroup.add(body);

      // Inked stone/steel top cornice cap for bold comic readability
      const capGeom = this.trackGeom(new THREE.BoxGeometry(len + 0.25, 0.42, thickness + 0.34));
      const cap = new THREE.Mesh(capGeom, trimMat);
      cap.position.y = h + 0.2;
      this.addInkOutline(cap, capGeom, 20);
      wallGroup.add(cap);

      // Organic gothic buttress pilasters + broken weathered battlements (breaks straight-box wall lines!)
      const pilasterCount = Math.max(2, Math.min(6, Math.floor(len / 7.5) + 1));
      const pilGeom = this.trackGeom(
        new THREE.BoxGeometry(thickness * 0.95, h + 0.55, thickness + 0.65),
      );
      for (let i = 0; i < pilasterCount; i += 1) {
        const frac = pilasterCount > 1 ? i / (pilasterCount - 1) : 0.5;
        const ox = -len * 0.44 + frac * len * 0.88;
        const pil = new THREE.Mesh(pilGeom, trimMat);
        pil.position.set(ox, (h + 0.55) * 0.5, 0);
        pil.castShadow = !this.isSoftwareGl;
        this.addInkOutline(pil, pilGeom, 20);
        wallGroup.add(pil);
      }

      // Scattered organic base rubble / masonry stones along the foot of the wall
      const rubbleCount = Math.max(1, Math.min(4, Math.floor(len / 9)));
      const rubbleGeom = this.trackGeom(new THREE.DodecahedronGeometry(0.62, 0));
      for (let i = 0; i < rubbleCount; i += 1) {
        const rx = -len * 0.38 + ((i * 0.31 + 0.14) % 0.78) * len;
        const rz = (i % 2 === 0 ? 1 : -1) * (thickness * 0.55 + 0.35);
        const stone = new THREE.Mesh(rubbleGeom, wallMat);
        stone.scale.set(1.15, 0.65, 0.95);
        stone.position.set(rx, 0.3, rz);
        stone.rotation.set(i * 0.4, i * 1.1, i * 0.3);
        this.addInkOutline(stone, rubbleGeom, 24);
        wallGroup.add(stone);
      }

      // Tape 02: Storm-lit Gothic ER arched wall sconces & glowing transom windows
      if (ob.wallFeature === 'sconces' || ob.wallFeature === 'storm_windows') {
        const count = Math.max(1, Math.min(4, Math.floor(len / 9)));
        const winMat = ob.wallFeature === 'storm_windows' ? accentMat : secondaryMat;
        for (let i = 0; i < count; i += 1) {
          const ox = -len * 0.36 + (count > 1 ? (i / (count - 1)) * len * 0.72 : 0);
          const sconceGeom = this.trackGeom(
            ob.wallFeature === 'storm_windows'
              ? new THREE.BoxGeometry(1.7, 2.2, thickness + 0.24)
              : new THREE.CylinderGeometry(0.32, 0.22, 0.9, 6),
          );
          const sconce = new THREE.Mesh(sconceGeom, winMat);
          sconce.position.set(ox, h * 0.58, ob.wallFeature === 'sconces' ? thickness * 0.56 : 0);
          this.addInkOutline(sconce, sconceGeom, 24);
          wallGroup.add(sconce);
        }
      }

      // Irregular weathered battlements on Tape 01 & Tape 03 walls (non-geometric comic silhouette!)
      if (
        trackId === 'track_01_feed_king' ||
        (trackId === 'track_03_cursery_rhymez' && ob.id.includes('wall_n'))
      ) {
        const brickGeom = this.trackGeom(new THREE.BoxGeometry(1.45, 0.85, thickness + 0.16));
        const merlons = Math.max(2, Math.floor(len / 4.4));
        for (let i = 0; i < merlons; i += 1) {
          // Skip occasional merlon for cracked ruined silhouette
          if ((i + Math.round(mx)) % 4 === 2) continue;
          const ox = -len * 0.4 + (i / Math.max(1, merlons - 1)) * len * 0.8;
          const merlon = new THREE.Mesh(brickGeom, trimMat);
          merlon.position.set(ox, h + 0.72, 0);
          merlon.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
          this.addInkOutline(merlon, brickGeom, 20);
          wallGroup.add(merlon);
        }
      }

      this.worldGroup.add(wallGroup);
      return;
    }

    // 13. Explicit Polygon Obstacle Extrusion
    if (ob.polygon && ob.polygon.length >= 3) {
      const shape = new THREE.Shape();
      shape.moveTo(ob.polygon[0].x, -ob.polygon[0].y);
      for (let i = 1; i < ob.polygon.length; i += 1) {
        shape.lineTo(ob.polygon[i].x, -ob.polygon[i].y);
      }
      shape.closePath();
      const polyGeom = this.trackGeom(
        new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }),
      );
      polyGeom.rotateX(-Math.PI * 0.5);
      const polyMesh = new THREE.Mesh(polyGeom, wallMat);
      polyMesh.castShadow = !this.isSoftwareGl;
      polyMesh.receiveShadow = !this.isSoftwareGl;
      this.addInkOutline(polyMesh, polyGeom, 22);
      this.worldGroup.add(polyMesh);
      return;
    }

    // 14. Standard / Oriented 3D Block (Server Monoliths, Armor Barricades, Stretchers)
    const w = Math.max(1.2, ob.halfW * 2);
    const d = Math.max(1.2, ob.halfH * 2);
    const boxGeom = this.trackGeom(new THREE.BoxGeometry(w, h, d));
    const box = new THREE.Mesh(boxGeom, wallMat);
    box.position.set(ob.x, h * 0.5, ob.y);
    if (ob.angleRad) box.rotation.y = -ob.angleRad;
    box.castShadow = !this.isSoftwareGl;
    box.receiveShadow = !this.isSoftwareGl;
    this.addInkOutline(box, boxGeom, 20);

    // Server monolith glowing emerald LED rack strip
    if (ob.spriteKey === 'sf_server_monolith') {
      const led = new THREE.Mesh(
        this.trackGeom(new THREE.BoxGeometry(w * 0.72, 0.28, d + 0.14)),
        accentMat,
      );
      led.position.y = h * 0.24;
      box.add(led);
    }

    this.worldGroup.add(box);
  }

  private buildExtractionArch3D(
    layout: HandcraftedLevelLayout,
    trackId: string,
    palette: BiomePalette3D,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    accentMat: THREE.Material,
    secondaryMat: THREE.Material,
    toonGrad: THREE.DataTexture,
  ): void {
    const arch = layout.extractionArch;
    const archGroup = new THREE.Group();
    archGroup.position.set(arch.anchorX, 0, arch.anchorY);

    const pillarGeom = this.trackGeom(new THREE.CylinderGeometry(1.0, 1.25, 6.4, 8));
    const leftPillar = new THREE.Mesh(pillarGeom, wallMat);
    leftPillar.position.set(-4.3, 3.2, 0);
    leftPillar.castShadow = !this.isSoftwareGl;
    this.addInkOutline(leftPillar, pillarGeom, 22);

    const rightPillar = new THREE.Mesh(pillarGeom, wallMat);
    rightPillar.position.set(4.3, 3.2, 0);
    rightPillar.castShadow = !this.isSoftwareGl;
    this.addInkOutline(rightPillar, pillarGeom, 22);

    const lintelGeom = this.trackGeom(new THREE.BoxGeometry(10.6, 1.65, 2.3));
    const lintel = new THREE.Mesh(lintelGeom, trimMat);
    lintel.position.set(0, 6.6, 0);
    lintel.castShadow = !this.isSoftwareGl;
    this.addInkOutline(lintel, lintelGeom, 20);

    const portalCore = new THREE.Mesh(
      this.trackGeom(new THREE.TorusGeometry(3.15, 0.26, 10, 28)),
      accentMat,
    );
    portalCore.position.set(0, 3.3, 0.25);

    const innerVortex = new THREE.Mesh(
      this.trackGeom(new THREE.TorusGeometry(2.05, 0.14, 8, 22)),
      secondaryMat,
    );
    innerVortex.position.set(0, 3.3, 0.32);

    archGroup.add(leftPillar, rightPillar, lintel, portalCore, innerVortex);

    // Track-specific crowning arch detail
    if (trackId === 'track_03_cursery_rhymez') {
      // Cracked Humpty keystone atop the Toybox Archway
      const keystoneGeom = this.trackGeom(new THREE.DodecahedronGeometry(1.25, 0));
      const keystone = new THREE.Mesh(keystoneGeom, trimMat);
      keystone.position.set(0, 7.8, 0.35);
      this.addInkOutline(keystone, keystoneGeom, 22);
      archGroup.add(keystone);
    } else if (trackId === 'track_04_steel_and_flesh') {
      // Broadcast Spire Antenna crowning the Steel & Flesh Extraction Gate
      const antGeom = this.trackGeom(new THREE.ConeGeometry(0.55, 3.4, 6));
      const ant = new THREE.Mesh(antGeom, accentMat);
      ant.position.set(0, 9.1, 0);
      this.addInkOutline(ant, antGeom, 24);
      archGroup.add(ant);
    } else if (trackId === 'track_01_feed_king') {
      const ironMat = this.trackMat(
        new THREE.MeshToonMaterial({ color: 0x1e242d, gradientMap: toonGrad }),
      );
      this.addBrazier3D(arch.anchorX - 5.6, 0, arch.anchorY + 1.8, ironMat, toonGrad, 0xff8a2b, 0.3, 18);
      this.addBrazier3D(arch.anchorX + 5.6, 0, arch.anchorY + 1.8, ironMat, toonGrad, 0xff8a2b, 1.9, 18);
    }

    // Live vertical extraction beacon column (ignites smoothly when Halfway Extraction Portal opens!)
    const beamMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: palette.accentHex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const extractionBeam = new THREE.Mesh(
      this.trackGeom(new THREE.CylinderGeometry(2.3, 2.9, 14, 16, 1, true)),
      beamMat,
    );
    extractionBeam.position.set(0, 7.2, 0.25);
    archGroup.add(extractionBeam);

    this.worldGroup.add(archGroup);
    this.addDynamicLight(arch.anchorX, 4.0, arch.anchorY + 1.8, palette.accentHex, 26, 26, 0.2, 12);

    this.animatedHooks.push({
      update: (t, beat, _atmos, _boss, portalActive, portalCharge) => {
        const spinMult = portalActive ? 2.4 + portalCharge * 2.5 : 0.95;
        portalCore.rotation.z = t * spinMult;
        innerVortex.rotation.z = -t * (spinMult * 1.45);
        const s = (portalActive ? 1.04 + portalCharge * 0.14 : 0.94) + beat * 0.09;
        portalCore.scale.set(s, s, 1);
        innerVortex.scale.set(1.04 - beat * 0.06, 1.04 - beat * 0.06, 1);
        beamMat.opacity = portalActive ? 0.22 + portalCharge * 0.42 + beat * 0.12 : 0;
        extractionBeam.visible = portalActive;
        if (portalActive) {
          extractionBeam.rotation.y = t * 1.4;
          const bs = 0.9 + portalCharge * 0.35 + beat * 0.08;
          extractionBeam.scale.set(bs, 1, bs);
        }
      },
    });
  }

  private buildAtmosphereParticles3D(
    trackId: string,
    palette: BiomePalette3D,
    layout: HandcraftedLevelLayout,
  ): void {
    const isRain = trackId === 'track_02_fateful';
    const isMist = trackId === 'track_03_cursery_rhymez';
    const isEmbers = trackId === 'track_04_steel_and_flesh';

    const count = this.isSoftwareGl ? 70 : isRain ? 180 : 140;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      const sx = ((i * 73.13) % 100) / 100;
      const sy = ((i * 41.79) % 100) / 100;
      const sz = ((i * 29.51) % 100) / 100;
      positions[i3] = (sx - 0.5) * 96;
      positions[i3 + 1] = sy * 16 + 0.5;
      positions[i3 + 2] = (sz - 0.5) * 64;
      seeds[i3] = 0.65 + sx * 1.1;
      seeds[i3 + 1] = sy * Math.PI * 2;
      seeds[i3 + 2] = sz;
    }

    const geom = this.trackGeom(new THREE.BufferGeometry());
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pColor = isRain
      ? 0x93c5fd
      : isMist
        ? 0x84cc16
        : isEmbers
          ? 0xf97316
          : palette.accentHex;
    const mat = this.trackMat(
      new THREE.PointsMaterial({
        color: pColor,
        size: isMist ? 1.55 : isRain ? 0.62 : 0.88,
        transparent: true,
        opacity: isMist ? 0.52 : 0.72,
        depthWrite: false,
      }),
    );

    const points = new THREE.Points(geom, mat);
    this.worldGroup.add(points);

    // Secondary swirling purple mist / emerald spark layer for Tape 03 & Tape 04
    let secondaryMat: THREE.PointsMaterial | null = null;
    if (isMist || isEmbers) {
      const count2 = this.isSoftwareGl ? 40 : 80;
      const pos2 = new Float32Array(count2 * 3);
      const vents = layout.mistVents ?? [];
      for (let i = 0; i < count2; i += 1) {
        const i3 = i * 3;
        if (isMist && vents.length > 0 && i % 2 === 0) {
          const v = vents[i % vents.length];
          const a = i * 1.3;
          pos2[i3] = v.x + Math.cos(a) * v.radius * 0.9;
          pos2[i3 + 1] = 0.6 + (i % 7) * 0.7;
          pos2[i3 + 2] = v.y + Math.sin(a) * v.radius * 0.9;
        } else {
          pos2[i3] = (((i * 61.3) % 100) / 100 - 0.5) * 90;
          pos2[i3 + 1] = ((i * 37.1) % 100) / 100 * 14 + 0.5;
          pos2[i3 + 2] = (((i * 19.7) % 100) / 100 - 0.5) * 60;
        }
      }
      const g2 = this.trackGeom(new THREE.BufferGeometry());
      g2.setAttribute('position', new THREE.BufferAttribute(pos2, 3));
      secondaryMat = this.trackMat(
        new THREE.PointsMaterial({
          color: isMist ? 0xa855f7 : 0x22c55e,
          size: isMist ? 1.7 : 0.78,
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        }),
      );
      const pts2 = new THREE.Points(g2, secondaryMat);
      this.worldGroup.add(pts2);

      this.animatedHooks.push({
        update: (t, beat, atmosMix) => {
          const attr = g2.getAttribute('position') as THREE.BufferAttribute;
          const arr = attr.array as Float32Array;
          const speed = (isEmbers ? 2.4 : 0.75) * (1 + atmosMix * 0.9);
          for (let i = 0; i < count2; i += 1) {
            const i3 = i * 3;
            arr[i3 + 1] += speed * 0.016;
            arr[i3] += Math.sin(t * 1.4 + i) * 0.025;
            if (arr[i3 + 1] > 15) arr[i3 + 1] = 0.4;
          }
          attr.needsUpdate = true;
          if (secondaryMat) {
            secondaryMat.opacity = 0.35 + atmosMix * 0.42 + beat * 0.12;
          }
        },
      });
    }

    this.animatedHooks.push({
      update: (t, beat, atmosMix) => {
        const attr = geom.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const intensity = 1 + atmosMix * 0.95;

        for (let i = 0; i < count; i += 1) {
          const i3 = i * 3;
          const spd = seeds[i3];
          const phase = seeds[i3 + 1];

          if (isRain) {
            // Slanted midnight hospital storm rain falling rapidly
            arr[i3 + 1] -= (14.5 * spd * intensity) * 0.016;
            arr[i3] += 2.2 * 0.016;
            if (arr[i3 + 1] < 0.2) {
              arr[i3 + 1] = 17.5;
              arr[i3] = ((seeds[i3 + 2] + t * 0.13) % 1 - 0.5) * 96;
            }
          } else if (isMist) {
            // Slow swirling toxic nursery mist rising & thickening toward climax
            arr[i3 + 1] += (0.85 * spd * intensity) * 0.016;
            arr[i3] += Math.sin(t * 0.9 + phase) * 0.04;
            arr[i3 + 2] += Math.cos(t * 0.8 + phase) * 0.03;
            if (arr[i3 + 1] > 13.5) arr[i3 + 1] = 0.3;
          } else {
            // Rising violet VHS glitch motes (Tape 01) or dragon-fire embers (Tape 04)
            arr[i3 + 1] += (2.3 * spd * intensity) * 0.016;
            arr[i3] += Math.sin(t * 1.8 + phase) * 0.035;
            if (arr[i3 + 1] > 16.5) arr[i3 + 1] = 0.2;
          }
        }
        attr.needsUpdate = true;
        mat.opacity = (isMist ? 0.36 : 0.52) + atmosMix * 0.34 + beat * 0.1;
      },
    });
  }

  private buildBiomeSetpieces3D(
    trackId: string,
    layout: HandcraftedLevelLayout,
    palette: BiomePalette3D,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    ironMat: THREE.Material,
    _goldMat: THREE.Material,
    accentMat: THREE.Material,
    secondaryMat: THREE.Material,
    toonGrad: THREE.DataTexture,
  ): void {
    // Shrine pad glowing floor rings (for all levels)
    for (let i = 0; i < layout.shrinePads.length; i += 1) {
      const pad = layout.shrinePads[i];
      const ring = new THREE.Mesh(
        this.trackGeom(new THREE.TorusGeometry(2.4, 0.16, 8, 24)),
        secondaryMat,
      );
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(pad.x, 0.1, pad.y);
      this.worldGroup.add(ring);
      this.addDynamicLight(pad.x, 2.2, pad.y, palette.secondaryHex, 15, 17, i * 1.9, 6);
    }

    // Hand-inked 3D Abyss Parallax Rock Spires surrounding the floating island for 2.5D depth
    const spireSpots: Array<[number, number, number, number]> = [
      [-64, -30, 5.2, 14],
      [64, -28, 4.8, 13],
      [-68, 2, 6.0, 16],
      [68, 4, 5.6, 15],
      [-58, 34, 4.4, 12],
      [58, 34, 4.6, 13],
      [0, -48, 6.4, 17],
    ];
    for (let i = 0; i < spireSpots.length; i += 1) {
      const [sx, sz, sr, sh] = spireSpots[i];
      const spireGeom = this.trackGeom(new THREE.ConeGeometry(sr, sh, 6));
      const spire = new THREE.Mesh(spireGeom, wallMat);
      spire.position.set(sx, -6.2 + sh * 0.45, sz);
      spire.rotation.y = i * 0.9;
      this.addInkOutline(spire, spireGeom, 24);
      this.worldGroup.add(spire);
    }

    // Biome-specific hand-crafted 3D floor centerpiece decal (polygonOffset so zero z-fighting)
    const floorDecalMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: palette.accentHex,
        transparent: true,
        opacity: 0.24,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const centerRing = new THREE.Mesh(
      this.trackGeom(new THREE.RingGeometry(6.8, 7.6, 32)),
      floorDecalMat,
    );
    centerRing.rotation.x = -Math.PI * 0.5;
    centerRing.position.set(0, 0.04, 0.5);
    this.worldGroup.add(centerRing);

    if (trackId === 'track_01_feed_king') {
      // Feathered Hand-Inked Arcane Courtyard Medallion (Quadrant 3 BR) blended seamlessly into the central flagstones
      const gen = this.worldGeneration;
      const medCanvas = document.createElement('canvas');
      medCanvas.width = 512;
      medCanvas.height = 512;
      const medTex = this.trackTex(new THREE.CanvasTexture(medCanvas));
      medTex.colorSpace = THREE.SRGBColorSpace;
      medTex.anisotropy = Math.min(8, this.maxAnisotropy);

      withT1TerrainSheet((img) => {
        if (this.worldGeneration !== gen) return;
        const mctx = medCanvas.getContext('2d');
        if (!mctx) return;
        mctx.clearRect(0, 0, 512, 512);
        paintTerrainQuad(img, 3, mctx, 512, 0.015);
        mctx.globalCompositeOperation = 'destination-in';
        const rad = mctx.createRadialGradient(256, 256, 128, 256, 256, 254);
        rad.addColorStop(0, 'rgba(255,255,255,0.92)');
        rad.addColorStop(0.68, 'rgba(255,255,255,0.72)');
        rad.addColorStop(1, 'rgba(255,255,255,0)');
        mctx.fillStyle = rad;
        mctx.fillRect(0, 0, 512, 512);
        mctx.globalCompositeOperation = 'source-over';
        medTex.needsUpdate = true;
      });

      const medMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          map: medTex,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      );
      const medMesh = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(10.6, 36)), medMat);
      medMesh.rotation.x = -Math.PI * 0.5;
      medMesh.position.set(0, 0.045, 0.5);
      this.worldGroup.add(medMesh);

      // Towering Inked 3D CRT Monitor Monoliths rising out of the outer chasm!
      const crtSpots: Array<[number, number, number]> = [
        [-45, -23, 0.4],
        [45, -21, -0.45],
        [-49, 11, 0.25],
        [49, 12, -0.3],
      ];
      for (let i = 0; i < crtSpots.length; i += 1) {
        const [x, z, rot] = crtSpots[i];
        const g = new THREE.Group();
        g.position.set(x, -1.5, z);
        g.rotation.y = rot;

        const bodyGeom = this.trackGeom(new THREE.BoxGeometry(7.4, 8.8, 4.8));
        const body = new THREE.Mesh(bodyGeom, wallMat);
        body.position.y = 4.4;
        this.addInkOutline(body, bodyGeom, 20);

        const screen = new THREE.Mesh(
          this.trackGeom(new THREE.PlaneGeometry(5.8, 4.5)),
          i % 2 === 0 ? accentMat : secondaryMat,
        );
        screen.position.set(0, 5.2, 2.46);

        // Broken rabbit-ear antennas atop each CRT monolith
        const antGeom = this.trackGeom(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 6));
        const antL = new THREE.Mesh(antGeom, ironMat);
        antL.position.set(-1.3, 10.1, 0);
        antL.rotation.z = 0.42;
        const antR = new THREE.Mesh(antGeom, ironMat);
        antR.position.set(1.3, 10.1, 0);
        antR.rotation.z = -0.38;

        g.add(body, screen, antL, antR);
        this.worldGroup.add(g);
        this.addDynamicLight(x * 0.88, 5.2, z * 0.88, palette.accentHex, 20, 24, i * 1.4, 9);
      }
    } else if (trackId === 'track_02_fateful') {
      // Twin Red & Cyan Ambulance Emergency Beacons flanking the SW Ambulance Breach & North ER Doors
      const beacons: Array<[number, number, number, number]> = [
        [-36, 22, 0xef4444, 0],
        [-28, 22, 0x38bdf8, Math.PI],
        [layout.extractionArch.anchorX - 5.2, layout.extractionArch.anchorY + 1.5, 0xef4444, 0.6],
        [layout.extractionArch.anchorX + 5.2, layout.extractionArch.anchorY + 1.5, 0x38bdf8, Math.PI + 0.6],
      ];
      for (const [bx, bz, col, offset] of beacons) {
        const postGeom = this.trackGeom(new THREE.CylinderGeometry(0.22, 0.28, 3.8, 6));
        const post = new THREE.Mesh(postGeom, ironMat);
        post.position.set(bx, 1.9, bz);
        this.addInkOutline(post, postGeom, 24);

        const dome = new THREE.Mesh(
          this.trackGeom(new THREE.SphereGeometry(0.45, 8, 6)),
          col === 0xef4444 ? secondaryMat : accentMat,
        );
        dome.position.set(bx, 4.0, bz);
        this.worldGroup.add(post, dome);
        this.addDynamicLight(bx, 4.4, bz, col, 22, 24, offset, 8, 2.6, offset);
      }
    } else if (trackId === 'track_03_cursery_rhymez') {
      // Outer attic gothic candelabra braziers glowing toxic-lime & purple around the dollhouse rim
      const spots: Array<[number, number, number]> = [
        [-42, -18, 0xa855f7],
        [42, -18, 0x84cc16],
        [-42, 18, 0x84cc16],
        [42, 18, 0xa855f7],
      ];
      spots.forEach(([sx, sz, col], idx) => {
        const pedGeom = this.trackGeom(new THREE.CylinderGeometry(0.6, 0.85, 2.2, 7));
        const ped = new THREE.Mesh(pedGeom, trimMat);
        ped.position.set(sx, 1.1, sz);
        this.addInkOutline(ped, pedGeom, 22);
        this.worldGroup.add(ped);
        this.addBrazier3D(sx, 2.2, sz, ironMat, toonGrad, col, idx * 1.6, 20);
      });
    } else if (trackId === 'track_04_steel_and_flesh') {
      // Corner cyber-forge plasma pylons framing the outer catwalks
      const pylons: Array<[number, number]> = [
        [-46, -18],
        [46, -18],
        [-46, 18],
        [46, 18],
      ];
      pylons.forEach(([px, pz], idx) => {
        const pGeom = this.trackGeom(new THREE.CylinderGeometry(0.7, 1.15, 7.6, 6));
        const pylon = new THREE.Mesh(pGeom, ironMat);
        pylon.position.set(px, 3.8, pz);
        this.addInkOutline(pylon, pGeom, 20);

        const coil = new THREE.Mesh(
          this.trackGeom(new THREE.TorusGeometry(1.15, 0.18, 6, 16)),
          idx % 2 === 0 ? accentMat : secondaryMat,
        );
        coil.rotation.x = Math.PI * 0.5;
        coil.position.set(px, 6.2, pz);
        this.worldGroup.add(pylon, coil);
        this.addDynamicLight(px, 6.8, pz, idx % 2 === 0 ? 0x22c55e : 0xef4444, 18, 24, idx * 1.5, 9);
      });
    }

    // Shifting atmospheric particle layer for EVERY tape
    this.buildAtmosphereParticles3D(trackId, palette, layout);
  }

  public renderFrame(
    layout: HandcraftedLevelLayout,
    trackId: string,
    width: number,
    height: number,
    camTargetX: number,
    camTargetY: number,
    worldPx: number,
    shakeX: number,
    shakeY: number,
    simTime: number,
    beatWave: number,
    songProgress = 0,
    bossActive = false,
    playerX = 0,
    playerY = 0,
    portalActive = false,
    portalCharge = 0,
  ): boolean {
    if (!this.isReady() || !this.renderer || width <= 0 || height <= 0) return false;

    this.syncLayout(layout, trackId);

    if (this.lastW !== width || this.lastH !== height) {
      this.renderer.setSize(width, height, false);
      this.lastW = width;
      this.lastH = height;
    }

    // 1:1 EXACT ORTHOGRAPHIC CAMERA SYNC WITH GameSimulation.toScreen(wx, wy)
    const halfW = width / (2 * worldPx);
    const halfH = height / (2 * worldPx);
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();

    const lookX = camTargetX - shakeX / worldPx;
    const lookZ = camTargetY - shakeY / (worldPx * ISO_PITCH);
    const dist = 90;
    const elevY = dist * ISO_PITCH;
    const horizZ = dist * Math.sqrt(Math.max(0.01, 1 - ISO_PITCH * ISO_PITCH));
    this.camera.position.set(lookX, elevY, lookZ + horizZ);
    this.camera.lookAt(lookX, 0, lookZ);

    // Move live dynamic player lantern light smoothly across the 3D world
    if (this.heroLight) {
      this.heroLight.position.set(playerX, 4.4 + beatWave * 0.25, playerY);
      this.heroLight.intensity = 18 + beatWave * 5 + (bossActive ? 5 : 0);
    }

    // DYNAMIC SHIFTING 3D ATMOSPHERE (evolves smoothly with songProgress & Boss Climax!)
    const atmosMix = Math.max(0, Math.min(1, songProgress * 0.72 + (bossActive ? 0.35 : 0)));
    const p = this.activePalette;
    this.tmpColorA.setHex(p.bgHex);
    this.tmpColorB.setHex(p.bgClimaxHex);
    this.bgColorRef.copy(this.tmpColorA).lerp(this.tmpColorB, atmosMix);

    if (this.fogRef) {
      this.tmpColorA.setHex(p.fogHex);
      this.tmpColorB.setHex(p.fogClimaxHex);
      this.fogRef.color.copy(this.tmpColorA).lerp(this.tmpColorB, atmosMix);
      this.fogRef.density = 0.0046 + atmosMix * 0.0026 + beatWave * 0.0005;
    }

    if (this.dirLight) {
      this.tmpColorA.setHex(p.keyLightHex);
      this.tmpColorB.setHex(p.keyClimaxHex);
      this.dirLight.color.copy(this.tmpColorA).lerp(this.tmpColorB, atmosMix);
      let keyIntensity = 1.46 + atmosMix * 0.25 + beatWave * 0.14;

      // Tape 02: Subtle periodic 3D storm lightning flashes!
      if (trackId === 'track_02_fateful') {
        const stormCycle = simTime % 11.4;
        const flash =
          (stormCycle > 9.6 && stormCycle < 9.74) ||
          (stormCycle > 9.84 && stormCycle < 10.02)
            ? 1.0
            : 0;
        if (flash > 0) {
          this.dirLight.color.lerp(this.lightningColor, 0.75);
          keyIntensity += 1.65;
        }
      }

      this.dirLight.intensity = keyIntensity;
      const sweepAng = -0.65 + atmosMix * 1.15 + Math.sin(simTime * 0.18) * 0.12;
      this.dirLight.position.set(
        Math.cos(sweepAng) * 38,
        48 + Math.sin(simTime * 0.25) * 4,
        Math.sin(sweepAng) * 32,
      );
    }

    for (const hook of this.animatedHooks) {
      hook.update(simTime, beatWave, atmosMix, bossActive, portalActive, portalCharge);
    }
    for (const dl of this.dynamicLights) {
      if (dl.strobeHz) {
        const strobe =
          Math.sin(simTime * dl.strobeHz * Math.PI * 2 + (dl.strobeOffset ?? 0)) > 0 ? 1.25 : 0.15;
        dl.light.intensity = (dl.baseIntensity + beatWave * dl.beatBoost) * strobe;
      } else {
        const flick = 0.88 + 0.12 * Math.sin(simTime * 7.5 + dl.phase);
        dl.light.intensity =
          (dl.baseIntensity + beatWave * dl.beatBoost + (bossActive ? 8 : 0)) * flick;
      }
    }

    this.renderer.render(this.scene, this.camera);
    return true;
  }

  public dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored, false);
    this.clearWorld();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.ready = false;
  }
}
