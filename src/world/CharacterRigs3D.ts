import * as THREE from 'three';
import { SpriteKey } from '../core/SpriteAtlas';

export interface CharacterRig {
  group: THREE.Group;
  update: (
    simTime: number,
    speedNorm: number,
    attackAnim: number,
    hitFlash: number,
    slowActive: boolean,
  ) => void;
  dispose: () => void;
}

interface RigResources {
  geoms: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
  bodyMats: Array<{ mat: THREE.MeshToonMaterial; baseHex: number }>;
}

const INK_HEX = 0x09090d;

function createCrtScreenTexture(kind: 'skull' | 'eye' | 'static_purple' | 'static_cyan'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = kind === 'static_purple' ? '#1c0b2e' : '#081b26';
  ctx.fillRect(0, 0, 128, 96);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 96; y += 6) ctx.fillRect(0, y, 128, 2);

  if (kind === 'skull') {
    ctx.fillStyle = '#22e5ff';
    ctx.beginPath();
    ctx.arc(64, 42, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(50, 56, 28, 18);
    ctx.fillStyle = '#081b26';
    ctx.beginPath();
    ctx.arc(54, 40, 6, 0, Math.PI * 2);
    ctx.arc(74, 40, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(54, 64, 4, 10);
    ctx.fillRect(62, 64, 4, 10);
    ctx.fillRect(70, 64, 4, 10);
  } else if (kind === 'eye') {
    ctx.strokeStyle = '#22e5ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, 48);
    ctx.quadraticCurveTo(64, 14, 106, 48);
    ctx.quadraticCurveTo(64, 82, 22, 48);
    ctx.stroke();
    ctx.fillStyle = '#22e5ff';
    ctx.beginPath();
    ctx.arc(64, 48, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#081b26';
    ctx.beginPath();
    ctx.arc(64, 48, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = kind === 'static_purple' ? '#e879f9' : '#22e5ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, 16);
    ctx.lineTo(54, 52);
    ctx.lineTo(42, 74);
    ctx.moveTo(74, 20);
    ctx.lineTo(110, 62);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeToonMat(
  res: RigResources,
  colorHex: number,
  toonGrad: THREE.DataTexture,
  opts?: { emissive?: number; emissiveIntensity?: number; map?: THREE.Texture; tintable?: boolean },
): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: colorHex,
    gradientMap: toonGrad,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    map: opts?.map ?? null,
  });
  res.mats.push(mat);
  if (opts?.tintable !== false && !opts?.emissive) {
    res.bodyMats.push({ mat, baseHex: colorHex });
  }
  return mat;
}

function addInkMesh(
  res: RigResources,
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  threshold = 24,
): THREE.Mesh {
  res.geoms.push(geom);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  if (threshold < 180) {
    const edges = new THREE.EdgesGeometry(geom, threshold);
    const lineMat = new THREE.LineBasicMaterial({ color: INK_HEX });
    res.geoms.push(edges);
    res.mats.push(lineMat);
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.scale.setScalar(1.008);
    mesh.add(lines);
  }

  parent.add(mesh);
  return mesh;
}

function applyStatusTint(
  res: RigResources,
  hitFlash: number,
  slowActive: boolean,
): void {
  for (const b of res.bodyMats) {
    if (hitFlash > 0) {
      b.mat.color.setHex(0xff8cb8);
      b.mat.emissive.setHex(0x881337);
      b.mat.emissiveIntensity = 0.6;
    } else if (slowActive) {
      b.mat.color.setHex(b.baseHex).lerp(new THREE.Color(0x22e5ff), 0.45);
      b.mat.emissive.setHex(0x000000);
      b.mat.emissiveIntensity = 0;
    } else {
      b.mat.color.setHex(b.baseHex);
      b.mat.emissive.setHex(0x000000);
      b.mat.emissiveIntensity = 0;
    }
  }
}

export function createCharacterRig(
  kind: SpriteKey,
  toonGrad: THREE.DataTexture,
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const res: RigResources = { geoms: [], mats: [], texs: [], bodyMats: [] };
  let updater: (t: number, spd: number, atk: number) => void = () => {};

  if (kind === 'hero') {
    const coatMat = makeToonMat(res, 0x453b5e, toonGrad, {
      emissive: 0x2e1065,
      emissiveIntensity: 0.22,
    });
    const hoodieMat = makeToonMat(res, 0x282338, toonGrad);
    const skinMat = makeToonMat(res, 0xd9ab87, toonGrad);
    const beardMat = makeToonMat(res, 0x3b2822, toonGrad);
    const capMat = makeToonMat(res, 0x1e1d26, toonGrad);
    const bootMat = makeToonMat(res, 0x181720, toonGrad);
    const bladeMat = makeToonMat(res, 0xf0abfc, toonGrad, {
      emissive: 0xc026d3,
      emissiveIntensity: 1.1,
      tintable: false,
    });

    // Articulated Legs & Boots
    const legL = new THREE.Group();
    legL.position.set(-0.22, 0.72, 0);
    addInkMesh(res, legL, new THREE.CylinderGeometry(0.14, 0.13, 0.72, 8), hoodieMat, [0, -0.34, 0]);
    addInkMesh(res, legL, new THREE.BoxGeometry(0.24, 0.22, 0.36), bootMat, [0, -0.62, 0.06]);
    const legR = new THREE.Group();
    legR.position.set(0.22, 0.72, 0);
    addInkMesh(res, legR, new THREE.CylinderGeometry(0.14, 0.13, 0.72, 8), hoodieMat, [0, -0.34, 0]);
    addInkMesh(res, legR, new THREE.BoxGeometry(0.24, 0.22, 0.36), bootMat, [0, -0.62, 0.06]);
    bodyPivot.add(legL, legR);

    // Torso & Tattered Obsidian Trenchcoat Flaps
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.68, 0.85, 0.42), hoodieMat, [0, 1.18, 0]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.78, 0.88, 0.48), coatMat, [0, 1.16, -0.04]);
    const coatTail = new THREE.Group();
    coatTail.position.set(0, 0.86, -0.22);
    addInkMesh(res, coatTail, new THREE.BoxGeometry(0.84, 0.74, 0.09), coatMat, [0, -0.34, -0.05], [0.22, 0, 0]);
    bodyPivot.add(coatTail);

    // Head, Dark Beard & Backwards Black Baseball Cap
    const head = new THREE.Group();
    head.position.set(0, 1.84, 0.02);
    addInkMesh(res, head, new THREE.BoxGeometry(0.46, 0.48, 0.44), skinMat);
    addInkMesh(res, head, new THREE.BoxGeometry(0.42, 0.24, 0.36), beardMat, [0, -0.16, 0.08]);
    // Backwards cap dome + visor facing -Z (backward!)
    addInkMesh(res, head, new THREE.CylinderGeometry(0.27, 0.28, 0.24, 10), capMat, [0, 0.22, -0.02]);
    addInkMesh(res, head, new THREE.BoxGeometry(0.42, 0.06, 0.34), capMat, [0, 0.14, -0.32], [0.12, 0, 0]);
    bodyPivot.add(head);

    // Articulated Arms + Dual Violet-Magenta Glitch Blades
    const armL = new THREE.Group();
    armL.position.set(-0.48, 1.48, 0);
    addInkMesh(res, armL, new THREE.BoxGeometry(0.22, 0.62, 0.22), coatMat, [0, -0.26, 0]);
    addInkMesh(res, armL, new THREE.ConeGeometry(0.11, 1.05, 4), bladeMat, [-0.04, -0.58, 0.44], [Math.PI * 0.44, 0, 0.15]);

    const armR = new THREE.Group();
    armR.position.set(0.48, 1.48, 0);
    addInkMesh(res, armR, new THREE.BoxGeometry(0.22, 0.62, 0.22), coatMat, [0, -0.26, 0]);
    addInkMesh(res, armR, new THREE.ConeGeometry(0.11, 1.05, 4), bladeMat, [0.04, -0.58, 0.44], [Math.PI * 0.44, 0, -0.15]);
    bodyPivot.add(armL, armR);

    bodyPivot.scale.setScalar(1.12);

    updater = (t, spd, atk) => {
      const stride = Math.sin(t * 11) * 0.58 * spd;
      legL.rotation.x = stride;
      legR.rotation.x = -stride;
      coatTail.rotation.x = 0.18 + spd * 0.34 + Math.sin(t * 7) * 0.08;
      bodyPivot.position.y = Math.abs(Math.sin(t * 11)) * 0.09 * spd;

      const swing = atk > 0 ? Math.sin(atk * Math.PI) * 1.35 : 0;
      armL.rotation.x = -0.35 - stride * 0.45 - swing;
      armR.rotation.x = -0.35 + stride * 0.45 - swing;
      armL.rotation.z = atk > 0 ? -0.45 * atk : 0.08;
      armR.rotation.z = atk > 0 ? 0.45 * atk : -0.08;
      head.rotation.y = Math.sin(t * 2.2) * 0.06;
    };
  } else if (kind === 'lilbot') {
    const tealMat = makeToonMat(res, 0x3b8c88, toonGrad);
    const copperMat = makeToonMat(res, 0xa8643a, toonGrad);
    const metalMat = makeToonMat(res, 0x7e8a98, toonGrad);
    const amberGlow = makeToonMat(res, 0xffb020, toonGrad, {
      emissive: 0xff8a00,
      emissiveIntensity: 1.15,
      tintable: false,
    });
    const tealGlyph = makeToonMat(res, 0x22e5ff, toonGrad, {
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
      tintable: false,
    });

    // Copper chest with glowing teal triangle plate
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.58, 0.56, 0.44), copperMat, [0, 0.96, 0]);
    addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.18, 0.26, 3), tealGlyph, [0, 0.98, 0.24], [0, Math.PI, 0], 180);

    // Big Domed Verdigris Teal Head
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.84, 0.66, 0.68), tealMat, [0, 1.62, 0]);
    // Left glowing amber eye
    addInkMesh(res, bodyPivot, new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14), amberGlow, [-0.2, 1.62, 0.34], [Math.PI * 0.5, 0, 0], 180);
    // Right bolted silver X-patch eye
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.28, 0.08, 0.08), metalMat, [0.2, 1.62, 0.35], [0, 0, Math.PI * 0.25]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.28, 0.08, 0.08), metalMat, [0.2, 1.62, 0.35], [0, 0, -Math.PI * 0.25]);
    // Tilted antenna + glowing bulb
    addInkMesh(res, bodyPivot, new THREE.CylinderGeometry(0.03, 0.04, 0.38, 6), metalMat, [-0.14, 2.08, 0], [0, 0, 0.28]);
    addInkMesh(res, bodyPivot, new THREE.SphereGeometry(0.1, 10, 8), amberGlow, [-0.21, 2.28, 0], [0, 0, 0], 180);

    // Small hovering limbs
    const armL = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.18, 0.44, 0.18), tealMat, [-0.42, 0.96, 0.06], [0.2, 0, 0.22]);
    const armR = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.18, 0.44, 0.18), tealMat, [0.42, 0.96, 0.06], [0.2, 0, -0.22]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.18, 0.34, 0.2), tealMat, [-0.17, 0.52, 0]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.18, 0.34, 0.2), tealMat, [0.17, 0.52, 0]);

    bodyPivot.scale.setScalar(0.9);
    updater = (t) => {
      bodyPivot.position.y = 0.28 + Math.sin(t * 3.8) * 0.16;
      bodyPivot.rotation.z = Math.sin(t * 2.4) * 0.07;
      armL.rotation.x = 0.2 + Math.sin(t * 4.5) * 0.22;
      armR.rotation.x = 0.2 - Math.sin(t * 4.5) * 0.22;
    };
  } else if (kind === 'doomscroll_drone') {
    const tvMat = makeToonMat(res, 0x455863, toonGrad);
    const cableMat = makeToonMat(res, 0x16161d, toonGrad);
    const flameMat = makeToonMat(res, 0xff9224, toonGrad, {
      emissive: 0xff6b00,
      emissiveIntensity: 1.0,
      tintable: false,
    });
    const scrTex = createCrtScreenTexture('skull');
    res.texs.push(scrTex);
    const scrMat = makeToonMat(res, 0xffffff, toonGrad, {
      emissive: 0x22e5ff,
      emissiveIntensity: 0.72,
      map: scrTex,
      tintable: false,
    });

    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(1.15, 0.9, 0.85), tvMat, [0, 1.35, 0]);
    addInkMesh(res, bodyPivot, new THREE.PlaneGeometry(0.92, 0.68), scrMat, [0, 1.36, 0.44], [0, 0, 0], 180);
    const jetL = addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.18, 0.55, 6), flameMat, [-0.32, 0.64, 0], [Math.PI, 0, 0], 180);
    const jetR = addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.18, 0.55, 6), flameMat, [0.32, 0.64, 0], [Math.PI, 0, 0], 180);
    addInkMesh(res, bodyPivot, new THREE.CylinderGeometry(0.04, 0.04, 0.52, 6), cableMat, [-0.12, 0.68, -0.2], [0.2, 0, 0.15]);
    addInkMesh(res, bodyPivot, new THREE.CylinderGeometry(0.04, 0.04, 0.48, 6), cableMat, [0.14, 0.72, -0.24], [-0.2, 0, -0.1]);

    updater = (t) => {
      bodyPivot.position.y = Math.sin(t * 5.2) * 0.16;
      const pulse = 0.85 + Math.sin(t * 18) * 0.25;
      jetL.scale.set(1, pulse, 1);
      jetR.scale.set(1, 1.8 - pulse, 1);
    };
  } else if (kind === 'botfarm_caster') {
    const robeMat = makeToonMat(res, 0x4c1d95, toonGrad);
    const hoodMat = makeToonMat(res, 0x2e1065, toonGrad);
    const tvMat = makeToonMat(res, 0x7c7468, toonGrad);
    const tomeMat = makeToonMat(res, 0x5c3a21, toonGrad);
    const eyeTex = createCrtScreenTexture('eye');
    res.texs.push(eyeTex);
    const scrMat = makeToonMat(res, 0xffffff, toonGrad, {
      emissive: 0x22e5ff,
      emissiveIntensity: 0.78,
      map: eyeTex,
      tintable: false,
    });

    const robe = addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.54, 1.35, 8), robeMat, [0, 0.68, 0]);
    const head = new THREE.Group();
    head.position.set(0, 1.56, 0);
    addInkMesh(res, head, new THREE.BoxGeometry(0.76, 0.64, 0.64), tvMat);
    addInkMesh(res, head, new THREE.BoxGeometry(0.84, 0.36, 0.72), hoodMat, [0, 0.28, -0.05]);
    addInkMesh(res, head, new THREE.PlaneGeometry(0.58, 0.46), scrMat, [0, -0.02, 0.33], [0, 0, 0], 180);
    bodyPivot.add(head);

    const tome = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.38, 0.48, 0.12), tomeMat, [0.58, 1.05, 0.32], [0.3, -0.4, 0.2]);
    bodyPivot.scale.setScalar(1.06);

    updater = (t, spd) => {
      robe.rotation.z = Math.sin(t * 7) * 0.06 * spd;
      tome.position.y = 1.05 + Math.sin(t * 4) * 0.1;
      head.rotation.y = Math.sin(t * 2.8) * 0.15;
    };
  } else if (kind === 'moderation_brute') {
    const vestMat = makeToonMat(res, 0xd9f938, toonGrad);
    const skinMat = makeToonMat(res, 0x3b3342, toonGrad);
    const armorMat = makeToonMat(res, 0x525866, toonGrad);
    const hammerMat = makeToonMat(res, 0x8f2828, toonGrad);
    const handleMat = makeToonMat(res, 0x4b3222, toonGrad);
    const visorMat = makeToonMat(res, 0x22e5ff, toonGrad, {
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
      tintable: false,
    });

    const legL = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.32, 0.72, 0.34), armorMat, [-0.28, 0.36, 0]);
    const legR = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.32, 0.72, 0.34), armorMat, [0.28, 0.36, 0]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.98, 0.92, 0.62), vestMat, [0, 1.18, 0]);
    addInkMesh(res, bodyPivot, new THREE.SphereGeometry(0.28, 8, 6), armorMat, [-0.56, 1.56, 0]);
    addInkMesh(res, bodyPivot, new THREE.SphereGeometry(0.28, 8, 6), armorMat, [0.56, 1.56, 0]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.52, 0.5, 0.48), skinMat, [0, 1.88, 0.04]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.54, 0.18, 0.14), visorMat, [0, 1.94, 0.28], [0, 0, 0], 180);

    const hammerArm = new THREE.Group();
    hammerArm.position.set(0.62, 1.48, 0);
    addInkMesh(res, hammerArm, new THREE.CylinderGeometry(0.06, 0.06, 1.55, 6), handleMat, [0, -0.35, 0.55], [Math.PI * 0.42, 0, 0]);
    addInkMesh(res, hammerArm, new THREE.CylinderGeometry(0.3, 0.3, 0.72, 8), hammerMat, [0, -0.62, 1.15], [0, 0, Math.PI * 0.5]);
    bodyPivot.add(hammerArm);

    bodyPivot.scale.setScalar(1.18);
    updater = (t, spd) => {
      const s = Math.sin(t * 8) * 0.4 * spd;
      legL.rotation.x = s;
      legR.rotation.x = -s;
      hammerArm.rotation.x = -0.35 + Math.sin(t * 6) * 0.45;
    };
  } else if (kind === 'glitch_imp') {
    // Canon Horned Tavern Barrel-Bot
    const woodMat = makeToonMat(res, 0x855231, toonGrad);
    const ironMat = makeToonMat(res, 0x525a68, toonGrad);
    const hornMat = makeToonMat(res, 0xcbd5e1, toonGrad);
    const eyeGlow = makeToonMat(res, 0xffaa22, toonGrad, {
      emissive: 0xff8800,
      emissiveIntensity: 1.0,
      tintable: false,
    });
    const foamMat = makeToonMat(res, 0xfef3c7, toonGrad);

    const legL = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.24, 0.48, 0.26), ironMat, [-0.26, 0.24, 0]);
    const legR = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.24, 0.48, 0.26), ironMat, [0.26, 0.24, 0]);
    addInkMesh(res, bodyPivot, new THREE.CylinderGeometry(0.46, 0.46, 0.92, 10), woodMat, [0, 0.92, 0]);
    addInkMesh(res, bodyPivot, new THREE.TorusGeometry(0.47, 0.05, 6, 14), ironMat, [0, 0.62, 0], [Math.PI * 0.5, 0, 0]);
    addInkMesh(res, bodyPivot, new THREE.TorusGeometry(0.47, 0.05, 6, 14), ironMat, [0, 1.2, 0], [Math.PI * 0.5, 0, 0]);
    // Helm & glowing eyes
    addInkMesh(res, bodyPivot, new THREE.SphereGeometry(0.36, 10, 8), ironMat, [0, 1.54, 0]);
    addInkMesh(res, bodyPivot, new THREE.SphereGeometry(0.07, 6, 6), eyeGlow, [-0.14, 1.5, 0.34], [0, 0, 0], 180);
    addInkMesh(res, bodyPivot, new THREE.SphereGeometry(0.07, 6, 6), eyeGlow, [0.14, 1.5, 0.34], [0, 0, 0], 180);
    addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.11, 0.45, 6), hornMat, [-0.36, 1.76, 0], [0, 0, 0.6]);
    addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.11, 0.45, 6), hornMat, [0.36, 1.76, 0], [0, 0, -0.6]);
    // Foaming iron tankard
    const mugArm = new THREE.Group();
    mugArm.position.set(0.58, 1.15, 0.15);
    addInkMesh(res, mugArm, new THREE.CylinderGeometry(0.18, 0.18, 0.36, 8), ironMat, [0, 0.1, 0.1]);
    addInkMesh(res, mugArm, new THREE.SphereGeometry(0.17, 8, 6), foamMat, [0, 0.3, 0.1]);
    bodyPivot.add(mugArm);

    updater = (t, spd) => {
      const s = Math.sin(t * 13) * 0.55 * spd;
      legL.rotation.x = s;
      legR.rotation.x = -s;
      mugArm.rotation.x = Math.sin(t * 6.5) * 0.25;
      bodyPivot.position.y = Math.abs(Math.sin(t * 13)) * 0.08 * spd;
    };
  } else if (kind === 'proxy_hound') {
    const ironMat = makeToonMat(res, 0x3b384a, toonGrad);
    const coreGlow = makeToonMat(res, 0xd946ef, toonGrad, {
      emissive: 0xa855f7,
      emissiveIntensity: 1.0,
      tintable: false,
    });
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.82, 0.68, 1.55), ironMat, [0, 0.96, 0]);
    addInkMesh(res, bodyPivot, new THREE.OctahedronGeometry(0.36, 0), coreGlow, [0, 0.98, 0.12], [0, 0, 0], 180);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.56, 0.52, 0.72), ironMat, [0, 1.38, 0.88]);
    addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.12, 0.38, 4), ironMat, [-0.22, 1.74, 0.74]);
    addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.12, 0.38, 4), ironMat, [0.22, 1.74, 0.74]);
    const legFL = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.22, 0.72, 0.22), ironMat, [-0.36, 0.36, 0.54]);
    const legFR = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.22, 0.72, 0.22), ironMat, [0.36, 0.36, 0.54]);
    const legBL = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.22, 0.72, 0.22), ironMat, [-0.36, 0.36, -0.54]);
    const legBR = addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.22, 0.72, 0.22), ironMat, [0.36, 0.36, -0.54]);
    bodyPivot.scale.setScalar(1.32);

    updater = (t, spd) => {
      const s = Math.sin(t * 11) * 0.55 * spd;
      legFL.rotation.x = s;
      legBR.rotation.x = s;
      legFR.rotation.x = -s;
      legBL.rotation.x = -s;
    };
  } else if (kind === 'feed_king' || kind === 'overclocked_sovereign') {
    const isEncore = kind === 'overclocked_sovereign';
    const armorMat = makeToonMat(res, isEncore ? 0x1e1336 : 0x2a1f3d, toonGrad);
    const violetGlow = makeToonMat(res, 0xd946ef, toonGrad, {
      emissive: 0xa855f7,
      emissiveIntensity: 1.05,
      tintable: false,
    });
    const cyanGlow = makeToonMat(res, 0x22e5ff, toonGrad, {
      emissive: 0x06b6d4,
      emissiveIntensity: 1.05,
      tintable: false,
    });
    const robe = addInkMesh(res, bodyPivot, new THREE.ConeGeometry(0.95, 2.3, 8), armorMat, [0, 1.15, 0]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(1.15, 0.95, 0.78), armorMat, [0, 2.05, 0]);
    addInkMesh(res, bodyPivot, new THREE.BoxGeometry(0.54, 0.58, 0.54), armorMat, [0, 2.75, 0]);

    // Halo of Stacked CRT Monitors / Shattered Wings
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 2.95, -0.18);
    for (let i = -2; i <= 2; i += 1) {
      const m = i % 2 === 0 ? violetGlow : cyanGlow;
      addInkMesh(res, crownGroup, new THREE.BoxGeometry(0.46, 0.38, 0.26), armorMat, [i * 0.44, Math.abs(i) * -0.1 + 0.38, 0], [0, i * -0.12, 0]);
      addInkMesh(res, crownGroup, new THREE.PlaneGeometry(0.36, 0.28), m, [i * 0.44, Math.abs(i) * -0.1 + 0.38, 0.14], [0, i * -0.12, 0], 180);
    }
    bodyPivot.add(crownGroup);
    // Broadcast Scepter
    addInkMesh(res, bodyPivot, new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), armorMat, [0.85, 1.5, 0.35]);
    addInkMesh(res, bodyPivot, new THREE.OctahedronGeometry(0.28, 0), violetGlow, [0.85, 2.95, 0.35], [0, 0, 0], 180);
    bodyPivot.scale.setScalar(1.36);

    updater = (t) => {
      crownGroup.position.y = 2.95 + Math.sin(t * 3.5) * 0.1;
      robe.rotation.y = Math.sin(t * 1.8) * 0.08;
    };
  } else if (kind === 'pickup_xp' || kind === 'pickup_shard') {
    const isShard = kind === 'pickup_shard';
    const mat = makeToonMat(res, isShard ? 0x22e5ff : 0xc084fc, toonGrad, {
      emissive: isShard ? 0xa855f7 : 0x9333ea,
      emissiveIntensity: 0.95,
      tintable: false,
    });
    const gem = addInkMesh(
      res,
      bodyPivot,
      isShard ? new THREE.OctahedronGeometry(0.42, 0) : new THREE.IcosahedronGeometry(0.34, 0),
      mat,
      [0, 0.55, 0],
    );
    updater = (t) => {
      gem.rotation.y = t * 2.8;
      gem.position.y = 0.52 + Math.sin(t * 4.5) * 0.14;
    };
  }

  return {
    group: root,
    update: (simTime, speedNorm, attackAnim, hitFlash, slowActive) => {
      updater(simTime, speedNorm, attackAnim);
      applyStatusTint(res, hitFlash, slowActive);
    },
    dispose: () => {
      for (const g of res.geoms) g.dispose();
      for (const m of res.mats) m.dispose();
      for (const t of res.texs) t.dispose();
    },
  };
}
