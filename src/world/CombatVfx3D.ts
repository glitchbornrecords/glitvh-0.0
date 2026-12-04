import * as THREE from 'three';
import vfxComicMasterUrl from '../assets/art/vfx_comic_combat_master.jpg';

const COMIC_CELL_MAP: Record<Vfx3DKind, { col: number; row: number }> = {
  bolt: { col: 0, row: 0 },
  rivet: { col: 0, row: 0 },
  slash: { col: 1, row: 0 },
  lash: { col: 1, row: 0 },
  spark: { col: 2, row: 0 },
  ember: { col: 0, row: 1 },
  blight: { col: 1, row: 1 },
  rift: { col: 2, row: 1 },
  boost: { col: 2, row: 1 },
  orbit: { col: 1, row: 0 },
};

let comicSheetImg: HTMLImageElement | null = null;
let comicSheetReady = false;
const comicCellCache = new Map<string, THREE.CanvasTexture>();

function ensureComicMasterLoaded(): void {
  if (typeof Image === 'undefined' || comicSheetImg) return;
  const img = new Image();
  comicSheetImg = img;
  img.onload = () => {
    comicSheetReady = true;
  };
  img.src = vfxComicMasterUrl;
}

function getComicVfxCellTexture(kind: Vfx3DKind): THREE.CanvasTexture | null {
  ensureComicMasterLoaded();
  if (!comicSheetReady || !comicSheetImg || !comicSheetImg.naturalWidth) return null;
  const cell = COMIC_CELL_MAP[kind];
  const key = `${cell.col}_${cell.row}`;
  const cached = comicCellCache.get(key);
  if (cached) return cached;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const cw = comicSheetImg.naturalWidth / 3;
  const ch = comicSheetImg.naturalHeight / 2;
  const padX = cw * 0.06;
  const padY = ch * 0.08;
  ctx.drawImage(
    comicSheetImg,
    cell.col * cw + padX,
    cell.row * ch + padY,
    cw - padX * 2,
    ch - padY * 2,
    0,
    0,
    size,
    size,
  );
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const half = size * 0.5;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const i = (py * size + px) * 4;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;

      // Key out both near-black and white/bright low-saturation paper backgrounds
      let alpha = 255;
      if (maxC < 24) {
        alpha = 0;
      } else if (maxC < 64) {
        alpha = Math.round(((maxC - 24) / 40) * 255);
      } else if (minC > 195 && sat < 45) {
        alpha = 0;
      } else if (minC > 160 && sat < 55) {
        alpha = Math.round(((195 - minC) / 35) * 255);
      }

      // Smooth radial edge fade so billboards never show rectangular edges
      const nx = (px - half) / half;
      const ny = (py - half) / half;
      const dist = Math.hypot(nx, ny);
      if (dist > 0.68) {
        const edgeFade = Math.max(0, 1 - (dist - 0.68) / 0.28);
        alpha = Math.round(alpha * edgeFade);
      }

      d[i + 3] = Math.max(0, Math.min(255, alpha));
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  comicCellCache.set(key, tex);
  return tex;
}

export type Vfx3DKind =
  | 'slash'
  | 'lash'
  | 'bolt'
  | 'rivet'
  | 'blight'
  | 'spark'
  | 'ember'
  | 'rift'
  | 'boost'
  | 'orbit';

export interface VfxRenderDescriptor {
  id: number;
  kind: Vfx3DKind;
  x: number;
  y?: number;
  z: number;
  originX?: number;
  originY?: number;
  originZ?: number;
  angle: number;
  scale: number;
  progress: number; // 0 (start) -> 1 (end)
  colorHex: number;
}

interface ActiveVfxObj {
  group: THREE.Group;
  update: (v: VfxRenderDescriptor, simTime: number) => void;
  dispose: () => void;
}

export class CombatVfx3D {
  private parent: THREE.Group;
  private entries = new Map<number, ActiveVfxObj>();

  constructor(parent: THREE.Group) {
    this.parent = parent;
  }

  private buildVfxObj(v: VfxRenderDescriptor): ActiveVfxObj {
    const group = new THREE.Group();
    const geoms: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    if (v.kind === 'slash' || v.kind === 'lash') {
      const arcLen = v.kind === 'lash' ? Math.PI * 1.15 : Math.PI * 0.72;
      const outerGeom = new THREE.RingGeometry(0.55, 1.0, 40, 1, -arcLen * 0.5, arcLen);
      const innerGeom = new THREE.RingGeometry(0.76, 0.96, 40, 1, -arcLen * 0.45, arcLen * 0.9);
      const shardGeom = new THREE.OctahedronGeometry(0.18, 0);
      outerGeom.rotateX(-Math.PI * 0.5);
      innerGeom.rotateX(-Math.PI * 0.5);

      const outerMat = new THREE.MeshBasicMaterial({
        color: v.colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      geoms.push(outerGeom, innerGeom, shardGeom);
      mats.push(outerMat, innerMat);

      const outer = new THREE.Mesh(outerGeom, outerMat);
      const inner = new THREE.Mesh(innerGeom, innerMat);
      inner.position.y = 0.04;
      group.add(outer, inner);
      for (let s = -1; s <= 1; s += 1) {
        const sp = new THREE.Mesh(shardGeom, innerMat);
        const sa = s * (arcLen * 0.32);
        sp.position.set(Math.cos(sa) * 0.88, 0.08, Math.sin(sa) * 0.88);
        group.add(sp);
      }

      const comicTex = getComicVfxCellTexture(v.kind);
      if (comicTex) {
        const decalGeom = new THREE.PlaneGeometry(2.35, 2.35);
        decalGeom.rotateX(-Math.PI * 0.5);
        const decalMat = new THREE.MeshBasicMaterial({
          map: comicTex,
          color: v.colorHex,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        geoms.push(decalGeom);
        mats.push(decalMat);
        const decal = new THREE.Mesh(decalGeom, decalMat);
        decal.position.y = 0.08;
        group.add(decal);
      }

      return {
        group,
        update: (cur) => {
          group.position.set(cur.x, (cur.y ?? 0) + 1.05, cur.z);
          const sweep = (cur.progress - 0.5) * 1.15;
          group.rotation.y = -cur.angle + Math.PI * 0.5 + sweep;
          const sc = cur.scale * (0.72 + cur.progress * 0.42);
          group.scale.set(sc, 1, sc);
          const alpha = Math.max(0, 1 - Math.pow(cur.progress, 1.6));
          outerMat.opacity = 0.9 * alpha;
          innerMat.opacity = 0.95 * alpha;
        },
        dispose: () => {
          for (const g of geoms) g.dispose();
          for (const m of mats) m.dispose();
        },
      };
    }

    if (v.kind === 'bolt' || v.kind === 'rivet' || v.kind === 'blight') {
      const isOrb = v.kind === 'blight';
      const headGeom = isOrb
        ? new THREE.IcosahedronGeometry(0.45, 1)
        : new THREE.ConeGeometry(0.24, 1.25, 6);
      if (!isOrb) headGeom.rotateX(Math.PI * 0.5);
      const trailGeom = new THREE.ConeGeometry(isOrb ? 0.36 : 0.16, 2.2, 8);
      trailGeom.rotateX(-Math.PI * 0.5);
      trailGeom.translate(0, 0, -1.25);

      const headMat = new THREE.MeshBasicMaterial({
        color: isOrb ? v.colorHex : 0xffffff,
        transparent: true,
        opacity: 0.98,
      });
      const trailMat = new THREE.MeshBasicMaterial({
        color: v.colorHex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloGeom = new THREE.TorusGeometry(0.55, 0.055, 8, 16);
      geoms.push(headGeom, trailGeom, haloGeom);
      mats.push(headMat, trailMat);

      const head = new THREE.Mesh(headGeom, headMat);
      const trail = new THREE.Mesh(trailGeom, trailMat);
      const halo = new THREE.Mesh(haloGeom, trailMat);
      halo.rotation.x = Math.PI * 0.5;
      group.add(head, trail, halo);

      return {
        group,
        update: (cur, simTime) => {
          group.position.set(cur.x, (cur.y ?? 0) + 1.15, cur.z);
          group.rotation.y = -cur.angle + Math.PI * 0.5;
          const sc = cur.scale * 0.5;
          group.scale.setScalar(sc);
          halo.rotation.z = simTime * 7;
          if (isOrb) {
            head.rotation.x = simTime * 6;
            head.rotation.y = simTime * 4;
          }
        },
        dispose: () => {
          for (const g of geoms) g.dispose();
          for (const m of mats) m.dispose();
        },
      };
    }

    if (v.kind === 'spark') {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 7; i += 1) pts.push(new THREE.Vector3());
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: v.colorHex,
        transparent: true,
        opacity: 1,
      });
      const nodeGeom = new THREE.SphereGeometry(0.32, 8, 6);
      const nodeMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloGeom = new THREE.CircleGeometry(1.1, 16);
      haloGeom.rotateX(-Math.PI * 0.5);
      const haloMat = new THREE.MeshBasicMaterial({
        color: v.colorHex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      geoms.push(lineGeom, nodeGeom, haloGeom);
      mats.push(lineMat, nodeMat, haloMat);

      const bolt = new THREE.Line(lineGeom, lineMat);
      const impact = new THREE.Mesh(nodeGeom, nodeMat);
      const halo = new THREE.Mesh(haloGeom, haloMat);
      group.add(bolt, impact, halo);

      return {
        group,
        update: (cur) => {
          group.position.set(0, 0, 0);
          const ox = cur.originX ?? cur.x;
          const oz = cur.originZ ?? cur.z;
          const oy = cur.originY ?? cur.y ?? 0;
          const cy = cur.y ?? 0;
          const attr = lineGeom.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < 7; i += 1) {
            const t = i / 6;
            const jitter = i === 0 || i === 6 ? 0 : 0.45;
            attr.setXYZ(
              i,
              ox + (cur.x - ox) * t + (Math.random() - 0.5) * jitter,
              oy + (cy - oy) * t + 1.15 + Math.sin(t * Math.PI) * 0.45,
              oz + (cur.z - oz) * t + (Math.random() - 0.5) * jitter,
            );
          }
          attr.needsUpdate = true;
          impact.position.set(cur.x, cy + 1.15, cur.z);
          halo.position.set(cur.x, cy + 0.14, cur.z);
          const fade = Math.max(0, 1 - cur.progress);
          lineMat.opacity = fade;
          nodeMat.opacity = fade;
          haloMat.opacity = 0.5 * fade;
        },
        dispose: () => {
          for (const g of geoms) g.dispose();
          for (const m of mats) m.dispose();
        },
      };
    }

    if (v.kind === 'orbit') {
      const bladeGeom = new THREE.RingGeometry(0.38, 0.72, 12, 1, 0, Math.PI * 1.15);
      bladeGeom.rotateX(-Math.PI * 0.5);
      const mat = new THREE.MeshBasicMaterial({
        color: v.colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      geoms.push(bladeGeom);
      mats.push(mat);
      const blade = new THREE.Mesh(bladeGeom, mat);
      group.add(blade);

      return {
        group,
        update: (cur, simTime) => {
          group.position.set(cur.x, (cur.y ?? 0) + 1.0, cur.z);
          group.rotation.y = simTime * 12 + cur.angle;
          group.scale.setScalar(cur.scale * 0.55);
          mat.opacity = 0.9 * (1 - cur.progress * 0.5);
        },
        dispose: () => {
          for (const g of geoms) g.dispose();
          for (const m of mats) m.dispose();
        },
      };
    }

    // Ground Rune Shockwaves ('ember' | 'rift' | 'boost')
    const ringGeom = new THREE.RingGeometry(0.65, 1.0, 28);
    ringGeom.rotateX(-Math.PI * 0.5);
    const domeGeom = new THREE.CylinderGeometry(0.85, 1.0, 0.9, 20, 1, true);
    const ringMat = new THREE.MeshBasicMaterial({
      color: v.colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const domeMat = new THREE.MeshBasicMaterial({
      color: v.colorHex,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowGeom = new THREE.CircleGeometry(1.18, 20);
    glowGeom.rotateX(-Math.PI * 0.5);
    const glowMat = new THREE.MeshBasicMaterial({
      color: v.colorHex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    geoms.push(ringGeom, domeGeom, glowGeom);
    mats.push(ringMat, domeMat, glowMat);

    const ring = new THREE.Mesh(ringGeom, ringMat);
    const dome = new THREE.Mesh(domeGeom, domeMat);
    dome.position.y = 0.45;
    const glow = new THREE.Mesh(glowGeom, glowMat);
    glow.position.y = 0.08;
    group.add(ring, dome, glow);

    const comicTex = getComicVfxCellTexture(v.kind);
    if (comicTex) {
      const burstGeom = new THREE.PlaneGeometry(2.8, 2.8);
      burstGeom.rotateX(-Math.PI * 0.5);
      const burstMat = new THREE.MeshBasicMaterial({
        map: comicTex,
        color: v.colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      geoms.push(burstGeom);
      mats.push(burstMat);
      const burst = new THREE.Mesh(burstGeom, burstMat);
      burst.position.y = 0.22;
      group.add(burst);
    }

    return {
      group,
      update: (cur) => {
        group.position.set(cur.x, (cur.y ?? 0) + 0.14, cur.z);
        const expand = 0.35 + Math.pow(cur.progress, 0.65) * 0.85;
        const sc = cur.scale * 0.52 * expand;
        group.scale.set(sc, 1 + cur.progress * 0.6, sc);
        const fade = Math.max(0, 1 - Math.pow(cur.progress, 1.4));
        ringMat.opacity = 0.95 * fade;
        domeMat.opacity = 0.4 * fade;
        glowMat.opacity = 0.42 * fade;
      },
      dispose: () => {
        for (const g of geoms) g.dispose();
        for (const m of mats) m.dispose();
      },
    };
  }

  public sync(descriptors: VfxRenderDescriptor[], simTime: number): void {
    const alive = new Set<number>();
    for (const v of descriptors) {
      alive.add(v.id);
      let obj = this.entries.get(v.id);
      if (!obj) {
        obj = this.buildVfxObj(v);
        this.parent.add(obj.group);
        this.entries.set(v.id, obj);
      }
      obj.update(v, simTime);
    }

    for (const [id, obj] of this.entries.entries()) {
      if (!alive.has(id)) {
        this.parent.remove(obj.group);
        obj.dispose();
        this.entries.delete(id);
      }
    }
  }

  public dispose(): void {
    for (const obj of this.entries.values()) {
      this.parent.remove(obj.group);
      obj.dispose();
    }
    this.entries.clear();
  }
}
