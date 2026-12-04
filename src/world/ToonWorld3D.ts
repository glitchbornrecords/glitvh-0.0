import * as THREE from 'three';
import { SpriteAtlas, SpriteKey } from '../core/SpriteAtlas';

export interface RenderUnit {
  id: number;
  x: number;
  z: number;
  spriteKey: SpriteKey;
  scale: number;
  flipX?: boolean;
  hitFlash?: number;
  bobPhase?: number;
}

export interface RenderVfx {
  id: number;
  x: number;
  z: number;
  spriteKey: SpriteKey;
  scale: number;
  angle: number;
  alpha: number;
}

interface BrazierLight {
  light: THREE.PointLight;
  flame: THREE.Mesh;
  baseIntensity: number;
  phase: number;
}

function addInkOutline(
  mesh: THREE.Mesh,
  inkColor = 0x09090d,
  thresholdAngle = 22,
  disposables: { geoms: THREE.BufferGeometry[]; mats: THREE.Material[] },
): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const mat = new THREE.LineBasicMaterial({ color: inkColor });
  disposables.geoms.push(edges);
  disposables.mats.push(mat);
  const line = new THREE.LineSegments(edges, mat);
  line.scale.setScalar(1.003);
  mesh.add(line);
}

function createToonGradientMap(): THREE.DataTexture {
  const bands = new Uint8Array([84, 84, 84, 255, 176, 176, 176, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function createFlagstoneTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const diff = document.createElement('canvas');
  diff.width = size;
  diff.height = size;
  const dctx = diff.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bctx = bump.getContext('2d')!;

  dctx.fillStyle = '#3c4559';
  dctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const rowH = 32;
  for (let row = 0; row < size / rowH; row += 1) {
    const y = row * rowH;
    const offset = (row % 2) * 32;
    for (let x = -32; x < size + 32; x += 64) {
      const bx = x + offset;
      const alt = (row + Math.floor(x / 64)) % 2 === 0;
      dctx.fillStyle = alt ? '#454f66' : '#3a4356';
      dctx.fillRect(bx, y, 64, rowH);
      dctx.strokeStyle = '#09090d';
      dctx.lineWidth = 2.6;
      dctx.strokeRect(bx + 1, y + 1, 62, rowH - 2);

      bctx.fillStyle = alt ? '#9e9e9e' : '#7a7a7a';
      bctx.fillRect(bx + 2, y + 2, 60, rowH - 4);
      bctx.strokeStyle = '#141414';
      bctx.lineWidth = 2.6;
      bctx.strokeRect(bx + 1, y + 1, 62, rowH - 2);
    }
  }

  const map = new THREE.CanvasTexture(diff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.11, 0.11);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpTex = new THREE.CanvasTexture(bump);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(0.11, 0.11);

  return { map, bump: bumpTex };
}

/**
 * Cartoony Hades x Darkest Dungeon x GlitchBorn 3D WebGL World Engine
 * Renders sculpted beveled 3D islands, #09090D comic ink outlines, real cast shadows,
 * flickering PointLights, and billboarded painted character/enemy/VFX sprites in one scene.
 */
export class ToonWorld3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.5, 280);
  private worldGroup = new THREE.Group();
  private spriteGroup = new THREE.Group();

  private bgColor = new THREE.Color(0x07060f);
  private bgClimax = new THREE.Color(0x1f0826);
  private fog = new THREE.FogExp2(0x090716, 0.0055);
  private fogClimax = new THREE.Color(0x280c30);
  private keyLightColor = new THREE.Color(0xcbd5ff);
  private keyClimaxColor = new THREE.Color(0xf472b6);
  private tmpColor = new THREE.Color();

  private dirLight!: THREE.DirectionalLight;
  private braziers: BrazierLight[] = [];
  private portalRing!: THREE.Mesh;
  private crtScreens: THREE.Mesh[] = [];
  private emberPoints!: THREE.Points;

  private unitSprites = new Map<number, { sprite: THREE.Sprite; shadow: THREE.Mesh }>();
  private vfxSprites = new Map<number, THREE.Sprite>();
  private shadowGeom = new THREE.CircleGeometry(0.65, 16);
  private shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050409,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  private disposables = {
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene.background = this.bgColor;
    this.scene.fog = this.fog;
    this.scene.add(this.worldGroup);
    this.scene.add(this.spriteGroup);

    this.buildFeedKingAmphitheater();
  }

  private buildFeedKingAmphitheater(): void {
    const toonGrad = createToonGradientMap();
    const { map, bump } = createFlagstoneTextures();
    this.disposables.texs.push(toonGrad, map, bump);

    // 1. Real-Time 3D Lighting Rig
    const hemi = new THREE.HemisphereLight(0x8ea0cc, 0x161124, 0.92);
    this.worldGroup.add(hemi);

    this.dirLight = new THREE.DirectionalLight(0xcbd5ff, 1.45);
    this.dirLight.position.set(-28, 52, -24);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 140;
    this.dirLight.shadow.camera.left = -45;
    this.dirLight.shadow.camera.right = 45;
    this.dirLight.shadow.camera.top = 38;
    this.dirLight.shadow.camera.bottom = -38;
    this.dirLight.shadow.bias = -0.0008;
    this.worldGroup.add(this.dirLight);

    // 2. Abyss Void Plane Below Cliff
    const abyssMat = new THREE.MeshToonMaterial({
      color: 0x090714,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.16,
      gradientMap: toonGrad,
    });
    const abyssGeom = new THREE.PlaneGeometry(220, 220);
    this.disposables.geoms.push(abyssGeom);
    this.disposables.mats.push(abyssMat);
    const abyss = new THREE.Mesh(abyssGeom, abyssMat);
    abyss.rotation.x = -Math.PI * 0.5;
    abyss.position.y = -5.5;
    this.worldGroup.add(abyss);

    // 3. Sculpted Octagonal Clifftop Island with Smooth 3D Bevel
    const floorMat = new THREE.MeshToonMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.25,
      gradientMap: toonGrad,
    });
    const cliffMat = new THREE.MeshToonMaterial({
      color: 0x222738,
      gradientMap: toonGrad,
    });
    this.disposables.mats.push(floorMat, cliffMat);

    const pts: Array<[number, number]> = [
      [-14, -24],
      [14, -24],
      [28, -14],
      [30, 0],
      [28, 15],
      [15, 25],
      [-15, 25],
      [-28, 15],
      [-30, 0],
      [-28, -14],
    ];
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();

    const islandGeom = new THREE.ExtrudeGeometry(shape, {
      depth: 4.5,
      bevelEnabled: true,
      bevelThickness: 0.85,
      bevelSize: 0.85,
      bevelSegments: 2,
    });
    islandGeom.rotateX(Math.PI * 0.5);
    this.disposables.geoms.push(islandGeom);

    const island = new THREE.Mesh(islandGeom, [floorMat, cliffMat]);
    island.receiveShadow = true;
    this.worldGroup.add(island);

    // Bold #09090D comic ink outline around cliff edge
    const rimPts = pts.map(([x, z]) => new THREE.Vector3(x, 0.08, z));
    rimPts.push(new THREE.Vector3(pts[0][0], 0.08, pts[0][1]));
    const rimGeom = new THREE.BufferGeometry().setFromPoints(rimPts);
    const rimMat = new THREE.LineBasicMaterial({ color: 0xb347ff, transparent: true, opacity: 0.55 });
    this.disposables.geoms.push(rimGeom);
    this.disposables.mats.push(rimMat);
    this.worldGroup.add(new THREE.Line(rimGeom, rimMat));

    // 4. Central Sunken Ossuary Altar Hub (360-degree kiting obstacle)
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x3f475e, gradientMap: toonGrad });
    const runeVioletMat = new THREE.MeshToonMaterial({
      color: 0xb347ff,
      emissive: 0x9333ea,
      emissiveIntensity: 0.9,
      gradientMap: toonGrad,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9f2b });
    this.disposables.mats.push(stoneMat, runeVioletMat, flameMat);

    const wellGeom = new THREE.CylinderGeometry(3.4, 3.8, 1.8, 10);
    this.disposables.geoms.push(wellGeom);
    const well = new THREE.Mesh(wellGeom, stoneMat);
    well.position.set(0, 0.9, 0);
    well.castShadow = true;
    well.receiveShadow = true;
    addInkOutline(well, 0x09090d, 22, this.disposables);
    this.worldGroup.add(well);

    const ringGeom = new THREE.TorusGeometry(4.6, 0.16, 8, 28);
    this.disposables.geoms.push(ringGeom);
    const centerRing = new THREE.Mesh(ringGeom, runeVioletMat);
    centerRing.rotation.x = Math.PI * 0.5;
    centerRing.position.set(0, 0.08, 0);
    this.worldGroup.add(centerRing);

    // 5. Four Corner Ritual Braziers with Real-Time Flickering PointLights
    const brazierSpots: Array<[number, number]> = [
      [-12, -10],
      [12, -10],
      [-12, 11],
      [12, 11],
    ];
    const bowlGeom = new THREE.CylinderGeometry(0.85, 0.55, 1.5, 8);
    const flameGeom = new THREE.OctahedronGeometry(0.58, 0);
    this.disposables.geoms.push(bowlGeom, flameGeom);

    brazierSpots.forEach(([bx, bz], i) => {
      const bowl = new THREE.Mesh(bowlGeom, stoneMat);
      bowl.position.set(bx, 0.75, bz);
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      addInkOutline(bowl, 0x09090d, 22, this.disposables);
      this.worldGroup.add(bowl);

      const flame = new THREE.Mesh(flameGeom, flameMat);
      flame.position.set(bx, 1.85, bz);
      this.worldGroup.add(flame);

      const light = new THREE.PointLight(0xff8a2b, 20, 22, 1.6);
      light.position.set(bx, 2.5, bz);
      this.worldGroup.add(light);
      this.braziers.push({ light, flame, baseIntensity: 20, phase: i * 1.7 });
    });

    // 6. Northern Gothic Extraction Portal Archway
    const pillarGeom = new THREE.CylinderGeometry(0.85, 1.05, 5.2, 8);
    const lintelGeom = new THREE.BoxGeometry(8.8, 1.25, 2.0);
    const portalGeom = new THREE.TorusGeometry(2.7, 0.22, 8, 24);
    this.disposables.geoms.push(pillarGeom, lintelGeom, portalGeom);

    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, -21.5);
    const pL = new THREE.Mesh(pillarGeom, stoneMat);
    pL.position.set(-3.4, 2.6, 0);
    pL.castShadow = true;
    addInkOutline(pL, 0x09090d, 22, this.disposables);
    const pR = new THREE.Mesh(pillarGeom, stoneMat);
    pR.position.set(3.4, 2.6, 0);
    pR.castShadow = true;
    addInkOutline(pR, 0x09090d, 22, this.disposables);
    const lintel = new THREE.Mesh(lintelGeom, stoneMat);
    lintel.position.set(0, 5.4, 0);
    lintel.castShadow = true;
    addInkOutline(lintel, 0x09090d, 22, this.disposables);
    this.portalRing = new THREE.Mesh(portalGeom, runeVioletMat);
    this.portalRing.position.set(0, 2.75, 0.2);
    archGroup.add(pL, pR, lintel, this.portalRing);
    this.worldGroup.add(archGroup);

    const portalLight = new THREE.PointLight(0xb347ff, 26, 26, 1.6);
    portalLight.position.set(0, 3.5, -20);
    this.worldGroup.add(portalLight);
    this.braziers.push({ light: portalLight, flame: this.portalRing, baseIntensity: 26, phase: 0 });

    // 7. Towering 3D CRT Monitor Monoliths around Chasm Rim (Feed King Theme!)
    const crtBoxGeom = new THREE.BoxGeometry(6.0, 6.8, 4.0);
    const crtScreenGeom = new THREE.PlaneGeometry(4.6, 3.6);
    const crtScreenMat = new THREE.MeshBasicMaterial({ color: 0x22e5ff });
    this.disposables.geoms.push(crtBoxGeom, crtScreenGeom);
    this.disposables.mats.push(crtScreenMat);

    const crtSpots: Array<[number, number, number]> = [
      [-35, -14, 0.45],
      [35, -14, -0.45],
      [-37, 10, 0.28],
      [37, 10, -0.28],
    ];
    for (const [cx, cz, rot] of crtSpots) {
      const grp = new THREE.Group();
      grp.position.set(cx, -1.0, cz);
      grp.rotation.y = rot;
      const body = new THREE.Mesh(crtBoxGeom, cliffMat);
      body.position.y = 3.4;
      addInkOutline(body, 0x09090d, 22, this.disposables);
      const screen = new THREE.Mesh(crtScreenGeom, crtScreenMat);
      screen.position.set(0, 4.2, 2.05);
      grp.add(body, screen);
      this.worldGroup.add(grp);
      this.crtScreens.push(screen);
    }

    // 8. Rising Glitch Embers Particle Curtain
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 68;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 62;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xc084fc, size: 0.38, transparent: true, opacity: 0.72 });
    this.disposables.geoms.push(pGeom);
    this.disposables.mats.push(pMat);
    this.emberPoints = new THREE.Points(pGeom, pMat);
    this.worldGroup.add(this.emberPoints);
  }

  public syncEntities(
    atlas: SpriteAtlas,
    units: RenderUnit[],
    vfxList: RenderVfx[],
    simTime: number,
  ): void {
    const aliveUnitIds = new Set<number>();
    for (const u of units) {
      aliveUnitIds.add(u.id);
      let entry = this.unitSprites.get(u.id);
      const tex = atlas.getTexture(u.spriteKey);
      if (!entry) {
        const mat = new THREE.SpriteMaterial({
          map: tex ?? undefined,
          transparent: true,
          alphaTest: 0.08,
        });
        const sprite = new THREE.Sprite(mat);
        const shadow = new THREE.Mesh(this.shadowGeom, this.shadowMat);
        shadow.rotation.x = -Math.PI * 0.5;
        shadow.position.y = 0.04;
        this.spriteGroup.add(shadow, sprite);
        entry = { sprite, shadow };
        this.unitSprites.set(u.id, entry);
      } else if (tex && entry.sprite.material.map !== tex) {
        entry.sprite.material.map = tex;
        entry.sprite.material.needsUpdate = true;
      }

      const bob = Math.sin(simTime * 5.2 + (u.bobPhase ?? u.id)) * 0.08;
      entry.sprite.position.set(u.x, u.scale * 0.48 + bob, u.z);
      const flip = u.flipX ? -1 : 1;
      entry.sprite.scale.set(u.scale * flip, u.scale, 1);
      if ((u.hitFlash ?? 0) > 0) {
        entry.sprite.material.color.setHex(0xff94b8);
      } else {
        entry.sprite.material.color.setHex(0xffffff);
      }
      entry.shadow.position.set(u.x, 0.05, u.z);
      entry.shadow.scale.setScalar(u.scale * 0.42);
    }

    for (const [id, entry] of this.unitSprites.entries()) {
      if (!aliveUnitIds.has(id)) {
        this.spriteGroup.remove(entry.sprite, entry.shadow);
        entry.sprite.material.dispose();
        this.unitSprites.delete(id);
      }
    }

    const aliveVfxIds = new Set<number>();
    for (const v of vfxList) {
      aliveVfxIds.add(v.id);
      let sprite = this.vfxSprites.get(v.id);
      const tex = atlas.getTexture(v.spriteKey);
      if (!sprite) {
        const mat = new THREE.SpriteMaterial({
          map: tex ?? undefined,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        sprite = new THREE.Sprite(mat);
        this.spriteGroup.add(sprite);
        this.vfxSprites.set(v.id, sprite);
      } else if (tex && sprite.material.map !== tex) {
        sprite.material.map = tex;
        sprite.material.needsUpdate = true;
      }
      sprite.position.set(v.x, 1.15, v.z);
      sprite.scale.set(v.scale, v.scale, 1);
      sprite.material.rotation = -v.angle;
      sprite.material.opacity = v.alpha;
    }

    for (const [id, sprite] of this.vfxSprites.entries()) {
      if (!aliveVfxIds.has(id)) {
        this.spriteGroup.remove(sprite);
        sprite.material.dispose();
        this.vfxSprites.delete(id);
      }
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
    const zoomUnits = (isPortrait ? 13.5 : 19.0) * (bossActive ? 1.12 : 1.0);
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

    const pitch = 0.76;
    const dist = 80;
    this.camera.position.set(lookX, dist * pitch, lookZ + dist * Math.sqrt(1 - pitch * pitch));
    this.camera.lookAt(lookX, 0, lookZ);

    // Shifting Atmosphere (progress + Boss Climax)
    const mix = Math.max(0, Math.min(1, songProgress * 0.65 + (bossActive ? 0.35 : 0)));
    this.tmpColor.setHex(0x07060f).lerp(this.bgClimax, mix);
    this.bgColor.copy(this.tmpColor);
    this.tmpColor.setHex(0x090716).lerp(this.fogClimax, mix);
    this.fog.color.copy(this.tmpColor);
    this.fog.density = 0.0052 + mix * 0.0028 + beatWave * 0.0005;

    this.tmpColor.setHex(0xcbd5ff).lerp(this.keyClimaxColor, mix);
    this.dirLight.color.copy(this.tmpColor);
    const lightAng = -0.65 + mix * 1.1 + Math.sin(simTime * 0.2) * 0.1;
    this.dirLight.position.set(Math.cos(lightAng) * 38, 50, Math.sin(lightAng) * 32);

    this.portalRing.rotation.z = simTime * 1.2;
    this.portalRing.scale.setScalar(0.95 + beatWave * 0.1);

    for (const b of this.braziers) {
      const flick = 0.85 + 0.15 * Math.sin(simTime * 8.2 + b.phase);
      b.light.intensity = (b.baseIntensity + beatWave * 10 + (bossActive ? 10 : 0)) * flick;
      if (b.flame !== this.portalRing) {
        b.flame.rotation.y = simTime * 2.5 + b.phase;
        b.flame.scale.setScalar(0.9 + beatWave * 0.25);
      }
    }

    const posAttr = this.emberPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i += 1) {
      let y = posAttr.getY(i) + 0.035;
      if (y > 14) y = 0.2;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.shadowGeom.dispose();
    this.shadowMat.dispose();
    for (const g of this.disposables.geoms) g.dispose();
    for (const m of this.disposables.mats) m.dispose();
    for (const t of this.disposables.texs) t.dispose();
    for (const u of this.unitSprites.values()) u.sprite.material.dispose();
    for (const v of this.vfxSprites.values()) v.material.dispose();
    this.renderer.dispose();
  }
}
