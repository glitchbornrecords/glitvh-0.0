import * as THREE from 'three';
import floorStoneUrl from '../assets/art/arena_feed_king_floor_v2.jpg';
import t1TerrainSheetUrl from '../assets/art/t1_feed_king_terrain_v2.jpg';
import { SpriteKey } from '../core/SpriteAtlas';
import { FEED_KING_SHRINE, getBiomeLayout } from '../data/levelLayouts';
import { CharacterRig, createCharacterRig } from './CharacterRigs3D';
import { CombatVfx3D, VfxRenderDescriptor } from './CombatVfx3D';

export interface RenderUnit {
  id: number;
  x: number;
  z: number;
  spriteKey: SpriteKey;
  facingYaw: number;
  speedNorm: number;
  attackAnim: number;
  hitFlash: number;
  slowActive: boolean;
}

interface BrazierGlow {
  light: THREE.PointLight;
  flame: THREE.Mesh;
  baseIntensity: number;
  phase: number;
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

function createToonGradientMap(): THREE.DataTexture {
  const bands = new Uint8Array([95, 95, 95, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function createPaintedQuadTexture(
  img: HTMLImageElement,
  quad: 0 | 1 | 2 | 3,
  repeatX = 1,
  repeatY = 1,
  withBump = false,
): { diffuse: THREE.CanvasTexture; bump?: THREE.CanvasTexture } {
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

  const diffuse = new THREE.CanvasTexture(c);
  diffuse.wrapS = THREE.RepeatWrapping;
  diffuse.wrapT = THREE.RepeatWrapping;
  diffuse.repeat.set(repeatX, repeatY);
  diffuse.anisotropy = 8;
  diffuse.colorSpace = THREE.SRGBColorSpace;

  if (!withBump) return { diffuse };

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
  }
  bctx.putImageData(imgData, 0, 0);
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(repeatX, repeatY);
  bump.anisotropy = 8;
  return { diffuse, bump };
}

function createZoneDecalTexture(primaryHex: number, ringHex: number, spokeCount = 8): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const pStr = `#${primaryHex.toString(16).padStart(6, '0')}`;
  const rStr = `#${ringHex.toString(16).padStart(6, '0')}`;

  const grad = ctx.createRadialGradient(cx, cy, 48, cx, cy, 496);
  grad.addColorStop(0, `${pStr}58`);
  grad.addColorStop(0.55, `${rStr}26`);
  grad.addColorStop(1, '#00000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = `${rStr}88`;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 412, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${pStr}66`;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 304, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < spokeCount; i += 1) {
    const a = (i / spokeCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 290, cy + Math.sin(a) * 290);
    ctx.lineTo(cx + Math.cos(a) * 448, cy + Math.sin(a) * 448);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLiquidTexture(accentHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1222';
  ctx.fillRect(0, 0, 512, 512);
  const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;
  for (let i = 0; i < 64; i += 1) {
    const x = ((i * 73) % 472) + 20;
    const y = (i * 109) % 480;
    ctx.strokeStyle = i % 2 === 0 ? `${hexStr}66` : '#b347ff52';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 24, y + 18, x - 24, y + 40, x + 6, y + 62);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 8);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ToonWorld3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.5, 320);
  private worldGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();

  private bgColor = new THREE.Color(0x130e24);
  private fog = new THREE.FogExp2(0x17102c, 0.0028);
  private tmpColor = new THREE.Color();
  private activePalette: BiomeThemePalette = BIOME_PALETTES.track_01_feed_king;
  private activeTrackId = 'track_01_feed_king';

  private toonGrad!: THREE.DataTexture;
  private dirLight!: THREE.DirectionalLight;
  private riverTex: THREE.CanvasTexture | null = null;
  private portalSwirl: THREE.Mesh | null = null;
  private shrineCrystal: THREE.Mesh | null = null;
  private shrineLight: THREE.PointLight | null = null;
  private animatedSpinners: THREE.Mesh[] = [];
  private braziers: BrazierGlow[] = [];
  private emberPoints: THREE.Points | null = null;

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

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene.background = this.bgColor;
    this.scene.fog = this.fog;
    this.scene.add(this.worldGroup, this.entityGroup, this.vfxGroup);

    this.toonGrad = createToonGradientMap();
    this.vfx3d = new CombatVfx3D(this.vfxGroup);
    this.loadBiome('track_01_feed_king');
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
    this.portalSwirl = null;
    this.shrineCrystal = null;
    this.shrineLight = null;
    this.emberPoints = null;
    this.riverTex = null;
  }

  private addInkWireframe(mesh: THREE.Mesh, accentHex?: number, threshold = 14): void {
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
        opacity: 0.56,
      });
      this.worldDisposables.mats.push(aMat);
      const aLines = new THREE.LineSegments(edges, aMat);
      aLines.scale.setScalar(1.006);
      mesh.add(aLines);
    }
  }

  private addIslandPolygon(
    pts: Array<[number, number]>,
    topMat: THREE.Material,
    cliffMat: THREE.Material,
    wireAccent: number,
  ): void {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();

    const bevel = 0.72;
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 5.8,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.95,
      bevelSegments: 5,
      curveSegments: 16,
    });
    geom.rotateX(Math.PI * 0.5);
    this.worldDisposables.geoms.push(geom);

    const mesh = new THREE.Mesh(geom, [topMat, cliffMat]);
    mesh.position.y = -bevel;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.addInkWireframe(mesh, wireAccent, 18);
    this.worldGroup.add(mesh);

    // Crisp elevated perimeter ink + accent trim loop along the walkable plateau edge
    const rimPts = pts.map(([px, pz]) => new THREE.Vector3(px, 0.05, pz));
    const rimGeom = new THREE.BufferGeometry().setFromPoints(rimPts);
    const rimMat = new THREE.LineBasicMaterial({ color: wireAccent, transparent: true, opacity: 0.85 });
    this.worldDisposables.geoms.push(rimGeom);
    this.worldDisposables.mats.push(rimMat);
    const rimLoop = new THREE.LineLoop(rimGeom, rimMat);
    this.worldGroup.add(rimLoop);
  }

  private buildBridge(
    centerZ: number,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
    wireAccent: number,
  ): void {
    const g = new THREE.Group();
    g.position.set(0, 0, centerZ);

    // Wide Beveled Stone Deck
    const deckGeom = new THREE.BoxGeometry(16.2, 0.85, 5.6);
    const deck = new THREE.Mesh(deckGeom, deckMat);
    deck.position.y = 0.05;
    deck.receiveShadow = true;
    deck.castShadow = true;
    this.addInkWireframe(deck, wireAccent);
    this.worldDisposables.geoms.push(deckGeom);
    g.add(deck);

    // Arched Stone Ribs Underneath Deck (higher facet count)
    const archRibGeom = new THREE.TorusGeometry(4.2, 0.45, 10, 28, Math.PI);
    this.worldDisposables.geoms.push(archRibGeom);
    for (const rz of [-2.4, 2.4]) {
      const rib = new THREE.Mesh(archRibGeom, trimMat);
      rib.position.set(0, -3.2, rz);
      this.addInkWireframe(rib, undefined, 20);
      g.add(rib);
    }

    // Solid North & South Parapet Walls + Keystone Buttresses + 4 Gate Posts
    const paraGeom = new THREE.BoxGeometry(15.6, 0.9, 0.65);
    const keystoneGeom = new THREE.CylinderGeometry(0.65, 0.85, 1.35, 6);
    const postGeom = new THREE.CylinderGeometry(0.75, 0.92, 1.65, 8);
    this.worldDisposables.geoms.push(paraGeom, keystoneGeom, postGeom);
    for (const sz of [-2.55, 2.55]) {
      const para = new THREE.Mesh(paraGeom, trimMat);
      para.position.set(0, 0.58, sz);
      para.castShadow = true;
      this.addInkWireframe(para, wireAccent);
      const keystone = new THREE.Mesh(keystoneGeom, trimMat);
      keystone.position.set(0, 0.75, sz);
      this.addInkWireframe(keystone, wireAccent);
      g.add(para, keystone);
    }
    const lanternGeom = new THREE.OctahedronGeometry(0.42, 0);
    const lanternMat = new THREE.MeshBasicMaterial({ color: wireAccent });
    this.worldDisposables.geoms.push(lanternGeom);
    this.worldDisposables.mats.push(lanternMat);
    for (const px of [-7.4, 7.4]) {
      for (const pz of [-2.55, 2.55]) {
        const post = new THREE.Mesh(postGeom, trimMat);
        post.position.set(px, 0.82, pz);
        post.castShadow = true;
        this.addInkWireframe(post, wireAccent);
        const lantern = new THREE.Mesh(lanternGeom, lanternMat);
        lantern.position.set(px, 1.95, pz);
        this.addInkWireframe(lantern);
        g.add(post, lantern);
      }
    }

    this.worldGroup.add(g);
  }

  private buildBackgroundHorizon(pal: BiomeThemePalette, biomeId: string): void {
    // Backlit atmospheric chasm & perimeter horizon silhouettes; keep south/camera side recessed so nothing blocks combat view
    const horizonMat = new THREE.MeshToonMaterial({
      color: pal.cliffHex,
      emissive: pal.wireAccent,
      emissiveIntensity: 0.16,
      gradientMap: this.toonGrad,
    });
    this.worldDisposables.mats.push(horizonMat);

    const mesaGeom = new THREE.CylinderGeometry(5.2, 7.4, 18, 7);
    const plinthGeom = new THREE.CylinderGeometry(3.8, 5.2, 6, 7);
    const spireGeom = new THREE.ConeGeometry(2.6, 12.5, 6);
    this.worldDisposables.geoms.push(mesaGeom, plinthGeom, spireGeom);

    for (let i = 0; i < 16; i += 1) {
      const ang = (i / 16) * Math.PI * 2;
      const isSouthCameraSide = Math.sin(ang) > 0.32;
      const rad = isSouthCameraSide ? 76 : i % 2 === 0 ? 64 : 72;
      const hx = Math.cos(ang) * rad;
      const hz = Math.sin(ang) * (rad * 0.72);

      const mesa = new THREE.Mesh(mesaGeom, horizonMat);
      mesa.position.set(hx, isSouthCameraSide ? -14.5 : -6.0 + (i % 3) * 1.4, hz);
      mesa.rotation.y = ang;
      this.addInkWireframe(mesa, pal.secondaryAccent, 16);
      this.worldGroup.add(mesa);

      if (!isSouthCameraSide && biomeId !== 'track_02_fateful' && i % 2 === 0) {
        const plinth = new THREE.Mesh(plinthGeom, horizonMat);
        plinth.position.set(hx, 3.2 + (i % 3) * 1.2, hz);
        plinth.rotation.y = ang + 0.35;
        this.addInkWireframe(plinth, pal.secondaryAccent, 16);

        const spire = new THREE.Mesh(spireGeom, horizonMat);
        spire.position.set(hx, 9.8 + (i % 3) * 1.6, hz);
        this.addInkWireframe(spire, pal.wireAccent, 15);
        this.worldGroup.add(plinth, spire);
      }
    }

    // Backlit glowing chasm depth floor (not pure pitch black!)
    const abyssGeom = new THREE.PlaneGeometry(320, 320);
    const abyssMat = new THREE.MeshBasicMaterial({ color: pal.bgHex });
    this.worldDisposables.geoms.push(abyssGeom);
    this.worldDisposables.mats.push(abyssMat);
    const abyss = new THREE.Mesh(abyssGeom, abyssMat);
    abyss.rotation.x = -Math.PI * 0.5;
    abyss.position.y = -7.5;
    this.worldGroup.add(abyss);
  }

  private placeRiskShrineAndArch(
    shrineX: number,
    shrineZ: number,
    archX: number,
    archZ: number,
    trimMat: THREE.Material,
    darkIronMat: THREE.Material,
    pal: BiomeThemePalette,
  ): void {
    // 1. Blood-Obsidian Risk Shrine
    const pedGeom = new THREE.CylinderGeometry(1.55, 2.0, 1.45, 6);
    const crystalGeom = new THREE.OctahedronGeometry(0.85, 0);
    const ringGeom = new THREE.TorusGeometry(3.8, 0.12, 8, 28);
    const shrineMat = new THREE.MeshToonMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.95,
      gradientMap: this.toonGrad,
    });
    const ringMat = new THREE.MeshBasicMaterial({ color: pal.wireAccent });
    this.worldDisposables.geoms.push(pedGeom, crystalGeom, ringGeom);
    this.worldDisposables.mats.push(shrineMat, ringMat);

    const ped = new THREE.Mesh(pedGeom, darkIronMat);
    ped.position.set(shrineX, 0.72, shrineZ);
    ped.castShadow = true;
    this.addInkWireframe(ped, pal.secondaryAccent);
    this.shrineCrystal = new THREE.Mesh(crystalGeom, shrineMat);
    this.shrineCrystal.position.set(shrineX, 2.65, shrineZ);
    this.addInkWireframe(this.shrineCrystal);
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(shrineX, 0.08, shrineZ);
    this.shrineLight = new THREE.PointLight(0xf43f5e, 24, 24, 1.45);
    this.shrineLight.position.set(shrineX, 3.0, shrineZ);
    this.worldGroup.add(ped, this.shrineCrystal, ring, this.shrineLight);

    // 2. Extraction Rift Archway
    const archGroup = new THREE.Group();
    archGroup.position.set(archX, 0, archZ);
    const pGeom = new THREE.BoxGeometry(1.2, 5.4, 1.3);
    const topGeom = new THREE.BoxGeometry(7.0, 1.2, 1.5);
    const swirlGeom = new THREE.TorusGeometry(2.35, 0.2, 8, 24);
    const discGeom = new THREE.CircleGeometry(2.25, 20);
    const portalMat = new THREE.MeshBasicMaterial({
      color: pal.wireAccent,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    this.worldDisposables.geoms.push(pGeom, topGeom, swirlGeom, discGeom);
    this.worldDisposables.mats.push(portalMat);

    const pL = new THREE.Mesh(pGeom, trimMat);
    pL.position.set(-2.7, 2.7, 0);
    this.addInkWireframe(pL, pal.secondaryAccent);
    const pR = new THREE.Mesh(pGeom, trimMat);
    pR.position.set(2.7, 2.7, 0);
    this.addInkWireframe(pR, pal.secondaryAccent);
    const top = new THREE.Mesh(topGeom, darkIronMat);
    top.position.set(0, 5.6, 0);
    this.addInkWireframe(top, pal.wireAccent);
    const disc = new THREE.Mesh(discGeom, portalMat);
    disc.position.set(0, 2.7, 0);
    this.portalSwirl = new THREE.Mesh(swirlGeom, portalMat);
    this.portalSwirl.position.set(0, 2.7, 0.12);
    const portalLight = new THREE.PointLight(pal.wireAccent, 28, 28, 1.45);
    portalLight.position.set(0, 3.4, 1.2);
    archGroup.add(pL, pR, top, disc, this.portalSwirl, portalLight);
    this.worldGroup.add(archGroup);
  }

  private addBrazier(bx: number, bz: number, darkIronMat: THREE.Material, colorHex = 0xff922e, i = 0): void {
    const bowlGeom = new THREE.CylinderGeometry(0.85, 0.55, 1.5, 8);
    const flameGeom = new THREE.ConeGeometry(0.5, 1.25, 6);
    const flameMat = new THREE.MeshBasicMaterial({ color: colorHex });
    this.worldDisposables.geoms.push(bowlGeom, flameGeom);
    this.worldDisposables.mats.push(flameMat);

    const bowl = new THREE.Mesh(bowlGeom, darkIronMat);
    bowl.position.set(bx, 0.75, bz);
    bowl.castShadow = true;
    this.addInkWireframe(bowl);
    const flame = new THREE.Mesh(flameGeom, flameMat);
    flame.position.set(bx, 1.95, bz);
    const light = new THREE.PointLight(colorHex, 24, 26, 1.45);
    light.position.set(bx, 2.7, bz);
    this.worldGroup.add(bowl, flame, light);
    this.braziers.push({ light, flame, baseIntensity: 24, phase: i * 1.4 });
  }

  public loadBiome(trackId: string): void {
    this.clearWorld();
    this.activeTrackId = trackId;
    const pal = BIOME_PALETTES[trackId] ?? BIOME_PALETTES.track_01_feed_king;
    this.activePalette = pal;
    this.bgColor.setHex(pal.bgHex);
    this.fog.color.setHex(pal.fogHex);

    const layout = getBiomeLayout(trackId);
    const loader = new THREE.TextureLoader();
    const blendedStoneTex = loader.load(floorStoneUrl);
    blendedStoneTex.wrapS = THREE.RepeatWrapping;
    blendedStoneTex.wrapT = THREE.RepeatWrapping;
    blendedStoneTex.repeat.set(0.08, 0.08);
    blendedStoneTex.colorSpace = THREE.SRGBColorSpace;

    this.riverTex = createLiquidTexture(pal.secondaryAccent);
    this.worldDisposables.texs.push(blendedStoneTex, this.riverTex);

    // Stronger, Crisp 3D Scene Illumination
    const hemi = new THREE.HemisphereLight(0xd4e2ff, 0x2c2246, 1.65);
    this.worldGroup.add(hemi);
    this.dirLight = new THREE.DirectionalLight(0xf0f4ff, 1.85);
    this.dirLight.position.set(-34, 62, -26);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 160;
    this.dirLight.shadow.camera.left = -52;
    this.dirLight.shadow.camera.right = 52;
    this.dirLight.shadow.camera.top = 42;
    this.dirLight.shadow.camera.bottom = -42;
    this.dirLight.shadow.bias = -0.0008;
    this.worldGroup.add(this.dirLight);

    const groundMat = new THREE.MeshStandardMaterial({
      map: blendedStoneTex,
      bumpMap: blendedStoneTex,
      bumpScale: 0.34,
      color: pal.floorTint,
      roughness: 0.8,
      metalness: 0.12,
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

    // Option A: Async multi-quad painted terrain + baked bump overlay from t1_feed_king_terrain_v2.jpg
    const terrainImg = new Image();
    terrainImg.onload = () => {
      if (this.activeTrackId !== trackId) return;
      const floorQuad = createPaintedQuadTexture(terrainImg, 0, 0.08, 0.08, true);
      const bridgeQuad = createPaintedQuadTexture(terrainImg, 2, 2.2, 1.0, true);
      const trimQuad = createPaintedQuadTexture(terrainImg, 1, 1.8, 1.8, false);
      this.worldDisposables.texs.push(floorQuad.diffuse, bridgeQuad.diffuse, trimQuad.diffuse);
      if (floorQuad.bump) this.worldDisposables.texs.push(floorQuad.bump);
      if (bridgeQuad.bump) this.worldDisposables.texs.push(bridgeQuad.bump);
      if (trackId === 'track_01_feed_king') {
        groundMat.map = floorQuad.diffuse;
        if (floorQuad.bump) groundMat.bumpMap = floorQuad.bump;
        groundMat.bumpScale = 0.42;
        groundMat.needsUpdate = true;
      }
      bridgeMat.map = bridgeQuad.diffuse;
      if (bridgeQuad.bump) bridgeMat.bumpMap = bridgeQuad.bump;
      bridgeMat.needsUpdate = true;
      trimMat.map = trimQuad.diffuse;
      trimMat.needsUpdate = true;
    };
    terrainImg.src = t1TerrainSheetUrl;
    this.worldDisposables.mats.push(groundMat, cliffMat, bridgeMat, trimMat, darkIronMat);

    this.buildBackgroundHorizon(pal, trackId);

    if (trackId === 'track_02_fateful') {
      // BIOME 2: FRACTURED MIDNIGHT TRAUMA WARD
      const wardPts: Array<[number, number]> = [
        [-35, -20],
        [35, -20],
        [36.5, -8],
        [35, 19.8],
        [14, 21],
        [-14, 21],
        [-35, 19.8],
        [-36.5, -6],
      ];
      this.addIslandPolygon(wardPts, groundMat, cliffMat, pal.wireAccent);

      // Partition Walls from layout
      for (const r of layout.rectColliders) {
        const w = r.xMax - r.xMin;
        const d = r.zMax - r.zMin;
        const wallGeom = new THREE.BoxGeometry(w, 4.2, d);
        this.worldDisposables.geoms.push(wallGeom);
        const wall = new THREE.Mesh(wallGeom, trimMat);
        wall.position.set((r.xMin + r.xMax) * 0.5, 2.1, (r.zMin + r.zMax) * 0.5);
        wall.castShadow = true;
        this.addInkWireframe(wall, pal.wireAccent);
        this.worldGroup.add(wall);
      }
      // Octagonal Nurses Station Desk (0, 0)
      const deskGeom = new THREE.CylinderGeometry(4.0, 4.2, 1.6, 8);
      this.worldDisposables.geoms.push(deskGeom);
      const desk = new THREE.Mesh(deskGeom, trimMat);
      desk.position.set(0, 0.8, 0);
      this.addInkWireframe(desk, pal.wireAccent);
      this.worldGroup.add(desk);
      // Glowing Cyan Sunken MRI Crater (-18.5, -9.5)
      const mriGeom = new THREE.TorusGeometry(3.4, 0.35, 8, 24);
      const mriMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      this.worldDisposables.geoms.push(mriGeom);
      this.worldDisposables.mats.push(mriMat);
      const mri = new THREE.Mesh(mriGeom, mriMat);
      mri.rotation.x = Math.PI * 0.5;
      mri.position.set(-18.5, 0.1, -9.5);
      this.worldGroup.add(mri);

      this.placeRiskShrineAndArch(layout.shrine.x, layout.shrine.z, 0, -19.2, trimMat, darkIronMat, pal);
      [[-10, -6.5], [-10, 6.5], [10, -6.5], [10, 6.5]].forEach(([bx, bz], i) =>
        this.addBrazier(bx, bz, darkIronMat, 0x38bdf8, i),
      );
    } else if (trackId === 'track_03_cursery_rhymez') {
      // BIOME 3: POSSESSED DOLLHOUSE & NURSERY
      const dhPts: Array<[number, number]> = [
        [-36, -19],
        [-5, -19],
        [-4, -10.5],
        [4, -10.5],
        [5, -19],
        [36, -19],
        [36, 19],
        [5, 19],
        [4, 10.5],
        [-4, 10.5],
        [-5, 19],
        [-36, 19],
      ];
      this.addIslandPolygon(dhPts, groundMat, cliffMat, pal.wireAccent);

      // Music-Box Crib Dais (-16, -6) + Spinning Clockwork Gear Crater (16, -4)
      const cribGeom = new THREE.CylinderGeometry(3.2, 3.6, 1.5, 10);
      const gearGeom = new THREE.TorusGeometry(3.6, 0.45, 6, 12);
      const gearMat = new THREE.MeshToonMaterial({ color: 0x84cc16, gradientMap: this.toonGrad });
      this.worldDisposables.geoms.push(cribGeom, gearGeom);
      this.worldDisposables.mats.push(gearMat);
      const crib = new THREE.Mesh(cribGeom, trimMat);
      crib.position.set(-16, 0.75, -6);
      this.addInkWireframe(crib, pal.wireAccent);
      const gear = new THREE.Mesh(gearGeom, gearMat);
      gear.rotation.x = Math.PI * 0.5;
      gear.position.set(16, 0.25, -4);
      this.animatedSpinners.push(gear);
      this.worldGroup.add(crib, gear);

      for (const r of layout.rectColliders) {
        const blkGeom = new THREE.BoxGeometry(r.xMax - r.xMin, 3.4, r.zMax - r.zMin);
        this.worldDisposables.geoms.push(blkGeom);
        const blk = new THREE.Mesh(blkGeom, trimMat);
        blk.position.set((r.xMin + r.xMax) * 0.5, 1.7, (r.zMin + r.zMax) * 0.5);
        this.addInkWireframe(blk, pal.secondaryAccent);
        this.worldGroup.add(blk);
      }

      this.placeRiskShrineAndArch(layout.shrine.x, layout.shrine.z, 0, -10.0, trimMat, darkIronMat, pal);
      [[-7.5, -10], [7.5, -10], [-7.5, 10], [7.5, 10]].forEach(([bx, bz], i) =>
        this.addBrazier(bx, bz, darkIronMat, 0xa855f7, i),
      );
    } else if (trackId === 'track_04_steel_and_flesh') {
      // BIOME 4: CYBER-FORGE & BROADCAST VOICE SPIRE
      const westPts: Array<[number, number]> = [
        [-38, -20],
        [-7.2, -20],
        [-7.2, 20],
        [-38, 20],
      ];
      const eastPts: Array<[number, number]> = [
        [7.2, -20],
        [38, -20],
        [38, 20],
        [7.2, 20],
      ];
      this.addIslandPolygon(westPts, groundMat, cliffMat, pal.wireAccent);
      this.addIslandPolygon(eastPts, groundMat, cliffMat, pal.secondaryAccent);

      // Glowing Dragon-Core Reactor Chasm & Twin Steel Catwalks
      const coreRiverGeom = new THREE.PlaneGeometry(18, 92);
      const coreRiverMat = new THREE.MeshBasicMaterial({ map: this.riverTex, color: 0xf59e0b });
      const ringGeom = new THREE.TorusGeometry(5.2, 0.35, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      this.worldDisposables.geoms.push(coreRiverGeom, ringGeom);
      this.worldDisposables.mats.push(coreRiverMat, ringMat);
      const pit = new THREE.Mesh(coreRiverGeom, coreRiverMat);
      pit.rotation.x = -Math.PI * 0.5;
      pit.position.y = -1.2;
      const coreRing = new THREE.Mesh(ringGeom, ringMat);
      coreRing.rotation.x = Math.PI * 0.5;
      coreRing.position.set(0, 0.1, 0);
      this.worldGroup.add(pit, coreRing);

      this.buildBridge(-11.5, bridgeMat, trimMat, pal.wireAccent);
      this.buildBridge(11.5, bridgeMat, trimMat, pal.wireAccent);
      for (const r of layout.rectColliders) {
        const srvGeom = new THREE.BoxGeometry(r.xMax - r.xMin, 4.8, r.zMax - r.zMin);
        this.worldDisposables.geoms.push(srvGeom);
        const srv = new THREE.Mesh(srvGeom, darkIronMat);
        srv.position.set((r.xMin + r.xMax) * 0.5, 2.4, (r.zMin + r.zMax) * 0.5);
        this.addInkWireframe(srv, pal.wireAccent);
        this.worldGroup.add(srv);
      }

      this.placeRiskShrineAndArch(layout.shrine.x, layout.shrine.z, 26, -18.5, trimMat, darkIronMat, pal);
      [[-9.5, -14], [9.5, -14], [-9.5, 14], [9.5, 14]].forEach(([bx, bz], i) =>
        this.addBrazier(bx, bz, darkIronMat, 0x22c55e, i),
      );
    } else {
      // BIOME 1: EXPANDED FEED KING SUNKEN OSSUARY & BLACK-WATER CAUSEWAY (~82 x 48)
      const westPts: Array<[number, number]> = [
        [-36.5, -18.5],
        [-6.6, -18.5],
        [-5.4, -10.5],
        [-4.2, 0.0],
        [-5.4, 10.5],
        [-6.6, 18.5],
        [-35.0, 18.5],
        [-38.5, 8.0],
        [-38.2, -7.5],
      ];
      this.addIslandPolygon(westPts, groundMat, cliffMat, pal.secondaryAccent);

      const eastPts: Array<[number, number]> = [
        [5.2, -20.5],
        [34.5, -20.5],
        [37.2, -9.0],
        [36.8, 7.5],
        [33.5, 18.0],
        [5.2, 18.0],
        [4.8, 10.5],
        [6.2, 0.0],
        [4.8, -10.5],
      ];
      this.addIslandPolygon(eastPts, groundMat, cliffMat, pal.wireAccent);

      // Flowing Black-Water River
      const riverGeom = new THREE.PlaneGeometry(17.5, 160);
      const riverMat = new THREE.MeshBasicMaterial({ map: this.riverTex });
      this.worldDisposables.geoms.push(riverGeom);
      this.worldDisposables.mats.push(riverMat);
      const river = new THREE.Mesh(riverGeom, riverMat);
      river.rotation.x = -Math.PI * 0.5;
      river.position.set(0, -1.05, 0);
      this.worldGroup.add(river);

      // Twin Arched 3D Stone Bridges with Inked Parapets & Ribs
      this.buildBridge(-10.5, bridgeMat, trimMat, pal.secondaryAccent);
      this.buildBridge(10.5, bridgeMat, trimMat, pal.secondaryAccent);

      // Carved Stepped West Ossuary Terrace & Illuminated Stone Well (-21.5, 0.5)
      const daisMat = new THREE.MeshToonMaterial({
        color: 0x4c4678,
        emissive: pal.wireAccent,
        emissiveIntensity: 0.08,
        gradientMap: this.toonGrad,
      });
      const daisGeom = new THREE.CylinderGeometry(6.8, 7.6, 0.48, 24);
      const wellGeom = new THREE.CylinderGeometry(2.2, 2.55, 1.55, 16);
      const wellRimGeom = new THREE.TorusGeometry(2.25, 0.24, 10, 24);
      const wellWaterGeom = new THREE.CircleGeometry(1.9, 24);
      const wellGlowRingGeom = new THREE.TorusGeometry(4.6, 0.12, 8, 36);
      const wellWaterMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      this.worldDisposables.geoms.push(daisGeom, wellGeom, wellRimGeom, wellWaterGeom, wellGlowRingGeom);
      this.worldDisposables.mats.push(daisMat, wellWaterMat);

      const dais = new THREE.Mesh(daisGeom, daisMat);
      dais.position.set(-21.5, 0.22, 0.5);
      dais.receiveShadow = true;
      this.addInkWireframe(dais, pal.secondaryAccent, 14);

      // Stepped Ossuary Stone Staircases flanking North & South of the Dais (Choice 1 landmark)
      const stepGeom = new THREE.BoxGeometry(3.6, 0.26, 0.9);
      this.worldDisposables.geoms.push(stepGeom);
      for (const dirZ of [-1, 1]) {
        for (let s = 0; s < 3; s += 1) {
          const step = new THREE.Mesh(stepGeom, trimMat);
          step.position.set(-21.5, 0.14 + s * 0.16, 0.5 + dirZ * (7.9 - s * 0.72));
          this.addInkWireframe(step, pal.secondaryAccent, 14);
          this.worldGroup.add(step);
        }
      }

      const well = new THREE.Mesh(wellGeom, daisMat);
      well.position.set(-21.5, 0.98, 0.5);
      well.castShadow = true;
      this.addInkWireframe(well, pal.wireAccent, 14);

      const wellRim = new THREE.Mesh(wellRimGeom, trimMat);
      wellRim.rotation.x = Math.PI * 0.5;
      wellRim.position.set(-21.5, 1.74, 0.5);
      this.addInkWireframe(wellRim, pal.secondaryAccent, 14);

      const wellWater = new THREE.Mesh(wellWaterGeom, wellWaterMat);
      wellWater.rotation.x = -Math.PI * 0.5;
      wellWater.position.set(-21.5, 1.78, 0.5);

      const wellGlowRing = new THREE.Mesh(wellGlowRingGeom, wellWaterMat);
      wellGlowRing.rotation.x = Math.PI * 0.5;
      wellGlowRing.position.set(-21.5, 0.48, 0.5);

      const wellLight = new THREE.PointLight(0x22d3ee, 16, 18, 1.45);
      wellLight.position.set(-21.5, 2.8, 0.5);
      this.worldGroup.add(dais, well, wellRim, wellWater, wellGlowRing, wellLight);

      // Lager Bot Forge Hearth (-31, 12.5)
      const forgeGeom = new THREE.BoxGeometry(2.8, 1.25, 2.0);
      const coalGeom = new THREE.BoxGeometry(1.9, 0.3, 1.3);
      const coalMat = new THREE.MeshBasicMaterial({ color: 0xff8a2b });
      this.worldDisposables.geoms.push(forgeGeom, coalGeom);
      this.worldDisposables.mats.push(coalMat);
      const forge = new THREE.Mesh(forgeGeom, trimMat);
      forge.position.set(-31.0, 0.62, 12.5);
      this.addInkWireframe(forge);
      const coals = new THREE.Mesh(coalGeom, coalMat);
      coals.position.set(-31.0, 1.32, 12.5);
      this.worldGroup.add(forge, coals);

      this.placeRiskShrineAndArch(FEED_KING_SHRINE.x, FEED_KING_SHRINE.z, 21.0, -19.5, trimMat, darkIronMat, pal);
      [[-8.8, -13.2], [8.8, -13.2], [-8.8, 13.2], [8.8, 13.2]].forEach(([bx, bz], i) =>
        this.addBrazier(bx, bz, darkIronMat, 0xff922e, i),
      );

      // East Belfry Ruined Stone Columns (30.5, -5.5) & (31.0, 10.5)
      const colGeom = new THREE.CylinderGeometry(1.15, 1.38, 4.4, 12);
      this.worldDisposables.geoms.push(colGeom);
      for (const [cx, cz] of [[30.5, -5.5], [31.0, 10.5]]) {
        const col = new THREE.Mesh(colGeom, trimMat);
        col.position.set(cx, 2.2, cz);
        col.castShadow = true;
        this.addInkWireframe(col, pal.secondaryAccent, 14);
        this.worldGroup.add(col);
      }

      // East Platform Iron Grates & Glowing Rune Conduits (Choice 1 East Wing)
      const grateFrameGeom = new THREE.BoxGeometry(2.8, 0.16, 2.8);
      const grateBarGeom = new THREE.BoxGeometry(2.4, 0.2, 0.16);
      const grateMat = new THREE.MeshBasicMaterial({ color: 0x09090d });
      this.worldDisposables.geoms.push(grateFrameGeom, grateBarGeom);
      this.worldDisposables.mats.push(grateMat);
      for (const [gx, gz] of [[18.5, -4.5], [22.5, 4.5], [17.0, 6.2]]) {
        const gf = new THREE.Mesh(grateFrameGeom, grateMat);
        gf.position.set(gx, 0.04, gz);
        this.addInkWireframe(gf, pal.wireAccent, 12);
        this.worldGroup.add(gf);
        for (let b = -0.8; b <= 0.8; b += 0.4) {
          const bar = new THREE.Mesh(grateBarGeom, darkIronMat);
          bar.position.set(gx, 0.08, gz + b);
          this.worldGroup.add(bar);
        }
      }

      // Option B: Layered Zone Decals around Well, Forge Hearth, Risk Shrine & Extraction Arch
      const decals: Array<{ x: number; z: number; r: number; c1: number; c2: number; spokes: number }> = [
        { x: -21.5, z: 0.5, r: 9.2, c1: 0x22d3ee, c2: 0x7c3aed, spokes: 12 },
        { x: -31.0, z: 12.5, r: 5.2, c1: 0xf97316, c2: 0xfacc15, spokes: 8 },
        { x: FEED_KING_SHRINE.x, z: FEED_KING_SHRINE.z, r: 6.0, c1: 0xf43f5e, c2: 0xbe123c, spokes: 6 },
        { x: 21.0, z: -17.5, r: 6.4, c1: 0xa855f7, c2: 0x22e5ff, spokes: 10 },
      ];
      for (const dc of decals) {
        const dTex = createZoneDecalTexture(dc.c1, dc.c2, dc.spokes);
        const dGeom = new THREE.CircleGeometry(dc.r, 24);
        const dMat = new THREE.MeshBasicMaterial({
          map: dTex,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        this.worldDisposables.texs.push(dTex);
        this.worldDisposables.geoms.push(dGeom);
        this.worldDisposables.mats.push(dMat);
        const dMesh = new THREE.Mesh(dGeom, dMat);
        dMesh.rotation.x = -Math.PI * 0.5;
        dMesh.position.set(dc.x, 0.03, dc.z);
        this.worldGroup.add(dMesh);
      }
    }

    // Floating Embers & Static Spores
    const count = 110;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 76;
      positions[i * 3 + 1] = Math.random() * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: pal.wireAccent,
      size: 0.38,
      transparent: true,
      opacity: 0.72,
    });
    this.worldDisposables.geoms.push(pGeom);
    this.worldDisposables.mats.push(pMat);
    this.emberPoints = new THREE.Points(pGeom, pMat);
    this.worldGroup.add(this.emberPoints);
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

      entry.rig.group.position.set(u.x, 0, u.z);
      entry.rig.group.rotation.y = u.facingYaw;
      entry.rig.group.scale.setScalar(entry.scale);
      entry.rig.update(simTime, u.speedNorm, u.attackAnim, u.hitFlash, u.slowActive);

      entry.shadow.position.set(u.x, 0.05, u.z);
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
  ): void {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    if (this.lastW !== w || this.lastH !== h) {
      this.renderer.setSize(w, h, false);
      this.lastW = w;
      this.lastH = h;
    }

    const isPortrait = h > w;
    const zoomUnits = (isPortrait ? 13.5 : 16.5) * (bossActive ? 1.08 : 1.0);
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
    const dist = 82;
    this.camera.position.set(lookX, dist * pitch, lookZ + dist * Math.sqrt(1 - pitch * pitch));
    this.camera.lookAt(lookX, 0, lookZ);

    const mix = Math.max(0, Math.min(1, songProgress * 0.65 + (bossActive ? 0.35 : 0)));
    this.tmpColor.setHex(this.activePalette.bgHex).lerp(new THREE.Color(this.activePalette.bgClimaxHex), mix);
    this.bgColor.copy(this.tmpColor);
    this.tmpColor.setHex(this.activePalette.fogHex).lerp(new THREE.Color(this.activePalette.bgClimaxHex), mix);
    this.fog.color.copy(this.tmpColor);
    this.fog.density = 0.0028 + mix * 0.0018 + beatWave * 0.0004;

    if (this.riverTex) this.riverTex.offset.y = (simTime * 0.16) % 1;
    if (this.portalSwirl) {
      this.portalSwirl.rotation.z = simTime * 1.6;
      this.portalSwirl.scale.setScalar(0.94 + beatWave * 0.12);
    }
    if (this.shrineCrystal) {
      this.shrineCrystal.rotation.y = simTime * 2.1;
      this.shrineCrystal.position.y = 2.65 + Math.sin(simTime * 3.2) * 0.18;
    }
    for (const sp of this.animatedSpinners) {
      sp.rotation.z = simTime * 0.9;
    }

    for (const b of this.braziers) {
      const flick = 0.85 + 0.15 * Math.sin(simTime * 8.2 + b.phase);
      b.light.intensity = (b.baseIntensity + beatWave * 9 + (bossActive ? 10 : 0)) * flick;
      b.flame.rotation.y = simTime * 3.0 + b.phase;
      b.flame.scale.set(0.92 + beatWave * 0.2, 0.88 + flick * 0.25, 0.92 + beatWave * 0.2);
    }

    if (this.emberPoints) {
      const posAttr = this.emberPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i += 1) {
        let y = posAttr.getY(i) + 0.032;
        if (y > 12) y = 0.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.vfx3d.dispose();
    this.toonGrad.dispose();
    this.shadowGeom.dispose();
    this.shadowMat.dispose();
    this.clearWorld();
    for (const entry of this.rigs.values()) entry.rig.dispose();
    this.rigs.clear();
    this.renderer.dispose();
  }

  public getLoadedTrackId(): string {
    return this.activeTrackId;
  }
}
