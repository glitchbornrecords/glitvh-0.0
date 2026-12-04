import * as THREE from 'three';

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
  z: number;
  originX?: number;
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
      const outerGeom = new THREE.RingGeometry(0.55, 1.0, 22, 1, -arcLen * 0.5, arcLen);
      const innerGeom = new THREE.RingGeometry(0.76, 0.96, 22, 1, -arcLen * 0.45, arcLen * 0.9);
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
      geoms.push(outerGeom, innerGeom);
      mats.push(outerMat, innerMat);

      const outer = new THREE.Mesh(outerGeom, outerMat);
      const inner = new THREE.Mesh(innerGeom, innerMat);
      inner.position.y = 0.04;
      group.add(outer, inner);

      return {
        group,
        update: (cur) => {
          group.position.set(cur.x, 1.05, cur.z);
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
      geoms.push(headGeom, trailGeom);
      mats.push(headMat, trailMat);

      const head = new THREE.Mesh(headGeom, headMat);
      const trail = new THREE.Mesh(trailGeom, trailMat);
      group.add(head, trail);

      return {
        group,
        update: (cur, simTime) => {
          group.position.set(cur.x, 1.15, cur.z);
          group.rotation.y = -cur.angle + Math.PI * 0.5;
          const sc = cur.scale * 0.5;
          group.scale.setScalar(sc);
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
      const flash = new THREE.PointLight(v.colorHex, 14, 10, 2);
      flash.position.set(0, 1.4, 0);
      geoms.push(lineGeom, nodeGeom);
      mats.push(lineMat, nodeMat);

      const bolt = new THREE.Line(lineGeom, lineMat);
      const impact = new THREE.Mesh(nodeGeom, nodeMat);
      group.add(bolt, impact, flash);

      return {
        group,
        update: (cur) => {
          group.position.set(0, 0, 0);
          const ox = cur.originX ?? cur.x;
          const oz = cur.originZ ?? cur.z;
          const attr = lineGeom.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < 7; i += 1) {
            const t = i / 6;
            const jitter = i === 0 || i === 6 ? 0 : 0.45;
            attr.setXYZ(
              i,
              ox + (cur.x - ox) * t + (Math.random() - 0.5) * jitter,
              1.15 + Math.sin(t * Math.PI) * 0.45,
              oz + (cur.z - oz) * t + (Math.random() - 0.5) * jitter,
            );
          }
          attr.needsUpdate = true;
          impact.position.set(cur.x, 1.15, cur.z);
          flash.position.set(cur.x, 1.6, cur.z);
          const fade = Math.max(0, 1 - cur.progress);
          lineMat.opacity = fade;
          nodeMat.opacity = fade;
          flash.intensity = 16 * fade;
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
          group.position.set(cur.x, 1.0, cur.z);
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
    const flash = new THREE.PointLight(v.colorHex, 20, 14, 1.8);
    flash.position.set(0, 1.8, 0);
    geoms.push(ringGeom, domeGeom);
    mats.push(ringMat, domeMat);

    const ring = new THREE.Mesh(ringGeom, ringMat);
    const dome = new THREE.Mesh(domeGeom, domeMat);
    dome.position.y = 0.45;
    group.add(ring, dome, flash);

    return {
      group,
      update: (cur) => {
        group.position.set(cur.x, 0.14, cur.z);
        const expand = 0.35 + Math.pow(cur.progress, 0.65) * 0.85;
        const sc = cur.scale * 0.52 * expand;
        group.scale.set(sc, 1 + cur.progress * 0.6, sc);
        const fade = Math.max(0, 1 - Math.pow(cur.progress, 1.4));
        ringMat.opacity = 0.95 * fade;
        domeMat.opacity = 0.4 * fade;
        flash.intensity = 22 * fade;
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
