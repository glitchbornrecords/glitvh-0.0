import { AudioConductor } from '../core/AudioConductor';
import { InputController } from '../core/InputController';
import { SpriteAtlas, SpriteKey } from '../core/SpriteAtlas';
import { COLD_OPEN_HECKLES } from '../data/story';
import { ACT_1_TRACKS, TrackManifest } from '../data/tracks';
import {
  grantOverallXp,
  loadProgress,
  PlayerProgress,
  saveProgress,
} from '../meta/progression';
import { RenderUnit, RenderVfx, ToonWorld3D } from '../world/ToonWorld3D';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  xp: number;
  xpToNext: number;
  level: number;
  kills: number;
  songTime: number;
  songDuration: number;
  progress: number;
  beatWave: number;
  onBeat: boolean;
  boostCooldown: number;
  boostMaxCooldown: number;
  bossName: string | null;
  bossHpFrac: number;
  isColdOpen: boolean;
  heckleTitle: string | null;
  heckleBody: string | null;
  trackCode: string;
  channel: string;
  trackTitle: string;
  vhsBurstMs: number;
}

export interface RunResultSummary {
  extracted: boolean;
  autoExtractedFirstBoss: boolean;
  track: TrackManifest;
  riskTier: number;
  kills: number;
  xpEarned: number;
  unlockedNewDifficulty: boolean;
  firstBossClear: boolean;
}

interface EnemyEntity {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  spriteKey: SpriteKey;
  scale: number;
  isBoss: boolean;
  bossKind?: 'mini' | 'main';
  name: string;
  hitFlash: number;
  facingLeft: boolean;
}

interface ProjectileEntity {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  dmg: number;
  life: number;
  spriteKey: SpriteKey;
}

interface VfxEntity {
  id: number;
  x: number;
  z: number;
  spriteKey: SpriteKey;
  scale: number;
  angle: number;
  life: number;
  maxLife: number;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private world: ToonWorld3D;
  private atlas = new SpriteAtlas();
  private audio = new AudioConductor();
  public readonly input = new InputController();

  private track: TrackManifest = ACT_1_TRACKS[0];
  private riskTier = 0;
  private running = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private simTime = 0;

  private nextEntityId = 100;
  private heroX = 0;
  private heroZ = 14;
  private heroFacingLeft = false;
  private hp = 120;
  private maxHp = 120;
  private mp = 80;
  private maxMp = 80;
  private runLevel = 1;
  private runXp = 0;
  private runXpToNext = 20;
  private kills = 0;
  private invulnTimer = 0;
  private boltTimer = 0;
  private slashTimer = 0;
  private boostCooldown = 0;
  private readonly boostMaxCooldown = 5.0;
  private shakeMag = 0;
  private vhsBurstMs = 0;

  private spawnTimer = 0;
  private miniBossSpawned = false;
  private mainBossSpawned = false;
  private totalRunXp = 0;

  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private vfxList: VfxEntity[] = [];

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRunFinished: (summary: RunResultSummary) => void;
  private onAtlasReady?: (lilbotDataUrl: string | null) => void;
  private cleanupInput: (() => void) | null = null;
  private hudTick = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onRunFinished: (summary: RunResultSummary) => void,
    onAtlasReady?: (lilbotDataUrl: string | null) => void,
  ) {
    this.canvas = canvas;
    this.world = new ToonWorld3D(canvas);
    this.onHudUpdate = onHudUpdate;
    this.onRunFinished = onRunFinished;
    this.onAtlasReady = onAtlasReady;

    this.atlas.preloadAll(() => {
      this.onAtlasReady?.(this.atlas.getDataUrl('lilbot'));
    });
  }

  public startRun(track: TrackManifest, riskTier: number): void {
    this.stop();
    this.track = track;
    this.riskTier = riskTier;
    this.running = true;
    this.simTime = 0;

    this.heroX = 0;
    this.heroZ = 14;
    this.hp = 120;
    this.maxHp = 120;
    this.mp = 80;
    this.maxMp = 80;
    this.runLevel = 1;
    this.runXp = 0;
    this.runXpToNext = 20;
    this.kills = 0;
    this.totalRunXp = 0;
    this.invulnTimer = 0;
    this.boltTimer = 0.2;
    this.slashTimer = 0.35;
    this.boostCooldown = 0;
    this.shakeMag = 0.35;
    this.vhsBurstMs = 240;
    this.spawnTimer = 0.6;
    this.miniBossSpawned = false;
    this.mainBossSpawned = false;
    this.enemies = [];
    this.projectiles = [];
    this.vfxList = [];

    this.cleanupInput = this.input.attach(() => this.triggerBeatBoost());
    this.audio.startTrack(track.audioUrl, track.bpm, track.durationSec);
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public triggerBeatBoost(): void {
    if (!this.running || this.boostCooldown > 0) return;
    const onBeat = this.audio.isOnBeat();
    const mult = onBeat ? 1.25 : 1.0;
    this.boostCooldown = this.boostMaxCooldown;
    this.mp = Math.min(this.maxMp, this.mp + 24 * mult);
    this.shakeMag = onBeat ? 0.55 : 0.32;
    this.vhsBurstMs = onBeat ? 220 : 120;
    this.audio.playSfx('boost');

    // Comic Starburst Radial Shockwave hitting all nearby foes
    this.spawnVfx(this.heroX, this.heroZ, 'vfx_starburst', 5.8 * mult, Math.random() * Math.PI, 0.36);
    const dmg = Math.round((34 + this.runLevel * 5) * mult);
    for (const e of this.enemies) {
      const dist = Math.hypot(e.x - this.heroX, e.z - this.heroZ);
      if (dist <= 7.5) {
        this.damageEnemy(e, dmg);
        const push = 3.2 / Math.max(0.5, dist);
        e.x += (e.x - this.heroX) * push;
        e.z += (e.z - this.heroZ) * push;
      }
    }
  }

  private loop = (ts: number) => {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    this.step(dt);
    this.render();

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private step(dt: number): void {
    this.simTime += dt;
    this.audio.tick(dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.boostCooldown > 0) this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 1.8);
    if (this.vhsBurstMs > 0) this.vhsBurstMs = Math.max(0, this.vhsBurstMs - dt * 1000);

    // Subtle passive MP regen (halted low enough that PhysicalSlash siphon still matters)
    this.mp = Math.min(this.maxMp, this.mp + 3.0 * dt);

    // 1. Player Movement + Clamping to Sculpted Octagon & Central Altar
    const mv = this.input.getMoveVector();
    const moveSpeed = 10.5;
    if (Math.abs(mv.x) > 0.05) this.heroFacingLeft = mv.x < 0;
    this.heroX += mv.x * moveSpeed * dt;
    this.heroZ += mv.z * moveSpeed * dt;

    // Central altar circle collider (r = 3.9)
    const distCenter = Math.hypot(this.heroX, this.heroZ);
    if (distCenter < 4.35 && distCenter > 0.001) {
      const s = 4.35 / distCenter;
      this.heroX *= s;
      this.heroZ *= s;
    }
    // Outer island clamp
    this.heroX = Math.max(-25.5, Math.min(25.5, this.heroX));
    this.heroZ = Math.max(-21.5, Math.min(22.0, this.heroZ));

    // 2. Spawning synced to song progress
    const progress = this.audio.getProgress();
    if (!this.miniBossSpawned && progress >= 0.44) {
      this.miniBossSpawned = true;
      this.spawnBoss('mini');
    }
    if (!this.mainBossSpawned && progress >= 0.82) {
      this.mainBossSpawned = true;
      this.spawnBoss('main');
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < 36) {
      const interval = Math.max(0.55, 1.55 - progress * 0.8);
      this.spawnTimer = interval;
      const count = progress > 0.55 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        this.spawnStandardEnemy(progress);
      }
    }

    // 3. Auto-Attack: GlitchBolt (spends 6 MP) & PhysicalStab (siphons +7 MP)
    this.boltTimer -= dt;
    if (this.boltTimer <= 0 && this.mp >= 6) {
      const target = this.findNearestEnemy(17);
      if (target) {
        this.boltTimer = Math.max(0.24, 0.44 - this.runLevel * 0.02);
        this.mp -= 6;
        const dx = target.x - this.heroX;
        const dz = target.z - this.heroZ;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        const spd = 24;
        this.projectiles.push({
          id: this.nextEntityId++,
          x: this.heroX,
          z: this.heroZ,
          vx: (dx / d) * spd,
          vz: (dz / d) * spd,
          dmg: 18 + this.runLevel * 3,
          life: 1.15,
          spriteKey: progress > 0.65 ? 'vfx_spark' : 'vfx_bolt',
        });
      }
    }

    this.slashTimer -= dt;
    if (this.slashTimer <= 0) {
      const closeTarget = this.findNearestEnemy(4.8);
      if (closeTarget) {
        this.slashTimer = 0.72;
        const ang = Math.atan2(closeTarget.z - this.heroZ, closeTarget.x - this.heroX);
        this.spawnVfx(
          this.heroX + Math.cos(ang) * 1.9,
          this.heroZ + Math.sin(ang) * 1.9,
          'vfx_slash',
          4.2,
          ang,
          0.22,
        );
        this.audio.playSfx('slash');
        let hitAny = false;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.heroX, e.z - this.heroZ) <= 5.2) {
            this.damageEnemy(e, 22 + this.runLevel * 4);
            hitAny = true;
          }
        }
        if (hitAny) {
          this.mp = Math.min(this.maxMp, this.mp + 11);
        }
      }
    }

    // 4. Projectiles Update
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      let hit = false;
      for (const e of this.enemies) {
        const hitR = e.isBoss ? 2.1 : 1.25;
        if (Math.hypot(e.x - p.x, e.z - p.z) <= hitR) {
          this.damageEnemy(e, p.dmg);
          this.spawnVfx(p.x, p.z, 'vfx_starburst', 2.4, Math.random() * Math.PI, 0.16);
          hit = true;
          break;
        }
      }
      if (hit || p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // 5. Enemies Update & Contact Damage
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.handleEnemyKilled(e);
        this.enemies.splice(i, 1);
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      const dx = this.heroX - e.x;
      const dz = this.heroZ - e.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      e.facingLeft = dx < 0;
      e.x += (dx / d) * e.speed * dt;
      e.z += (dz / d) * e.speed * dt;

      // Keep enemies out of center altar
      const dc = Math.hypot(e.x, e.z);
      if (dc < 4.1 && dc > 0.001) {
        const s = 4.1 / dc;
        e.x *= s;
        e.z *= s;
      }

      if (d < (e.isBoss ? 2.0 : 1.35) && this.invulnTimer <= 0) {
        this.hp = Math.max(0, this.hp - e.dmg);
        this.invulnTimer = 0.55;
        this.shakeMag = 0.48;
        this.vhsBurstMs = 190;
        if (this.hp <= 0) {
          this.finishRun(false, false);
          return;
        }
      }
    }

    // 6. VFX Lifetimes
    for (let i = this.vfxList.length - 1; i >= 0; i -= 1) {
      this.vfxList[i].life -= dt;
      if (this.vfxList[i].life <= 0) this.vfxList.splice(i, 1);
    }

    // 7. Throttled HUD Sync (10 Hz)
    this.hudTick += dt;
    if (this.hudTick >= 0.08) {
      this.hudTick = 0;
      this.emitHud();
    }
  }

  private findNearestEnemy(maxDist: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxDist;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.heroX, e.z - this.heroZ);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private spawnStandardEnemy(progress: number): void {
    const ang = Math.random() * Math.PI * 2;
    const rad = 20 + Math.random() * 6;
    const x = Math.max(-24, Math.min(24, Math.cos(ang) * rad));
    const z = Math.max(-20, Math.min(20, Math.sin(ang) * rad));
    const riskScale = 1 + this.riskTier * 0.45 + progress * 0.55;

    const roll = Math.random();
    let spriteKey: SpriteKey = 'doomscroll_drone';
    let name = 'Doomscroll Drone';
    let baseHp = 28;
    let speed = 3.8;
    let dmg = 10;
    let scale = 2.6;

    if (roll > 0.72) {
      spriteKey = 'moderation_brute';
      name = 'Moderation Brute';
      baseHp = 58;
      speed = 2.7;
      dmg = 16;
      scale = 3.3;
    } else if (roll > 0.46) {
      spriteKey = 'botfarm_caster';
      name = 'Bot-Farm Caster';
      baseHp = 34;
      speed = 3.2;
      dmg = 12;
      scale = 2.8;
    } else if (roll > 0.25) {
      spriteKey = 'glitch_imp';
      name = 'Glitch Imp';
      baseHp = 22;
      speed = 5.1;
      dmg = 9;
      scale = 2.45;
    }

    this.enemies.push({
      id: this.nextEntityId++,
      x,
      z,
      vx: 0,
      vz: 0,
      hp: Math.round(baseHp * riskScale),
      maxHp: Math.round(baseHp * riskScale),
      speed,
      dmg: Math.round(dmg * (1 + this.riskTier * 0.25)),
      spriteKey,
      scale,
      isBoss: false,
      name,
      hitFlash: 0,
      facingLeft: x > this.heroX,
    });
  }

  private spawnBoss(kind: 'mini' | 'main'): void {
    const riskScale = 1 + this.riskTier * 0.55;
    this.audio.playSfx('boss');
    this.shakeMag = 0.72;
    this.vhsBurstMs = 280;

    if (kind === 'mini') {
      const hp = Math.round(240 * riskScale);
      this.enemies.push({
        id: this.nextEntityId++,
        x: 0,
        z: -16,
        vx: 0,
        vz: 0,
        hp,
        maxHp: hp,
        speed: 4.1,
        dmg: 18,
        spriteKey: 'proxy_hound',
        scale: 4.3,
        isBoss: true,
        bossKind: 'mini',
        name: 'PROXY HOUND // MINI-BOSS',
        hitFlash: 0,
        facingLeft: false,
      });
    } else {
      const useEncore = this.riskTier >= 1;
      const hp = Math.round(460 * riskScale);
      this.enemies.push({
        id: this.nextEntityId++,
        x: 0,
        z: -17.5,
        vx: 0,
        vz: 0,
        hp,
        maxHp: hp,
        speed: 3.4,
        dmg: 24,
        spriteKey: useEncore ? 'overclocked_sovereign' : 'feed_king',
        scale: 5.2,
        isBoss: true,
        bossKind: 'main',
        name: useEncore ? 'OVERCLOCKED SOVEREIGN' : 'FEED KING // ENTHRONED OVERLORD',
        hitFlash: 0,
        facingLeft: false,
      });
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    this.audio.playSfx('hit');
  }

  private handleEnemyKilled(e: EnemyEntity): void {
    this.kills += 1;
    const xpGain = e.isBoss ? (e.bossKind === 'main' ? 60 : 30) : 6;
    this.runXp += xpGain;
    this.totalRunXp += xpGain * (1 + this.riskTier * 0.4);
    if (this.runXp >= this.runXpToNext) {
      this.runXp -= this.runXpToNext;
      this.runLevel += 1;
      this.runXpToNext = Math.round(this.runXpToNext * 1.35);
      this.hp = Math.min(this.maxHp, this.hp + 20);
      this.audio.playSfx('pickup');
    }

    this.spawnVfx(e.x, e.z, 'vfx_starburst', e.isBoss ? 5.2 : 2.8, Math.random() * Math.PI, 0.25);

    if (e.isBoss && e.bossKind === 'main') {
      // Mandatory First-Boss Auto-Extract (or normal clear on repeat runs)
      this.finishRun(true, true);
    }
  }

  private spawnVfx(
    x: number,
    z: number,
    spriteKey: SpriteKey,
    scale: number,
    angle: number,
    life: number,
  ): void {
    this.vfxList.push({
      id: this.nextEntityId++,
      x,
      z,
      spriteKey,
      scale,
      angle,
      life,
      maxLife: life,
    });
  }

  private render(): void {
    const units: RenderUnit[] = [];
    // Hero
    units.push({
      id: 1,
      x: this.heroX,
      z: this.heroZ,
      spriteKey: 'hero',
      scale: 3.15,
      flipX: this.heroFacingLeft,
      hitFlash: this.invulnTimer > 0.35 ? 1 : 0,
      bobPhase: 0,
    });
    // Lilbot floating smoothly behind hero's shoulder
    units.push({
      id: 2,
      x: this.heroX + (this.heroFacingLeft ? 1.55 : -1.55),
      z: this.heroZ - 0.85,
      spriteKey: 'lilbot',
      scale: 2.05,
      flipX: this.heroFacingLeft,
      bobPhase: 1.4,
    });
    // Enemies
    for (const e of this.enemies) {
      units.push({
        id: e.id,
        x: e.x,
        z: e.z,
        spriteKey: e.spriteKey,
        scale: e.scale,
        flipX: e.facingLeft,
        hitFlash: e.hitFlash,
      });
    }

    const vfxList: RenderVfx[] = [];
    for (const p of this.projectiles) {
      vfxList.push({
        id: p.id,
        x: p.x,
        z: p.z,
        spriteKey: p.spriteKey,
        scale: 2.2,
        angle: Math.atan2(p.vz, p.vx),
        alpha: 0.96,
      });
    }
    for (const v of this.vfxList) {
      vfxList.push({
        id: v.id,
        x: v.x,
        z: v.z,
        spriteKey: v.spriteKey,
        scale: v.scale,
        angle: v.angle,
        alpha: Math.max(0, Math.min(1, v.life / v.maxLife)),
      });
    }

    this.world.syncEntities(this.atlas, units, vfxList, this.simTime);
    const bossActive = this.enemies.some((e) => e.isBoss);
    this.world.renderFrame(
      this.canvas,
      this.heroX,
      this.heroZ,
      this.shakeMag,
      this.simTime,
      this.audio.getBeatWave(),
      this.audio.getProgress(),
      bossActive,
    );
  }

  private emitHud(): void {
    const progress = this.audio.getProgress();
    const prog = loadProgress();
    const isColdOpen = prog.tutorialPhase === 'cold_open';

    let heckleTitle: string | null = null;
    let heckleBody: string | null = null;
    if (isColdOpen) {
      const idx =
        this.simTime < 9 ? 0 : this.simTime < 19 ? 1 : this.simTime < 30 ? 2 : 3;
      const step = COLD_OPEN_HECKLES[idx];
      if (step) {
        heckleTitle = step.title;
        heckleBody = step.body;
      }
    }

    const activeBoss = this.enemies.find((e) => e.isBoss);

    this.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      mp: Math.floor(this.mp),
      maxMp: this.maxMp,
      xp: this.runXp,
      xpToNext: this.runXpToNext,
      level: this.runLevel,
      kills: this.kills,
      songTime: this.audio.getTime(),
      songDuration: this.track.durationSec,
      progress,
      beatWave: this.audio.getBeatWave(),
      onBeat: this.audio.isOnBeat(),
      boostCooldown: this.boostCooldown,
      boostMaxCooldown: this.boostMaxCooldown,
      bossName: activeBoss ? activeBoss.name : null,
      bossHpFrac: activeBoss ? Math.max(0, activeBoss.hp / activeBoss.maxHp) : 0,
      isColdOpen,
      heckleTitle,
      heckleBody,
      trackCode: this.track.tapeCode,
      channel: this.track.channel,
      trackTitle: this.track.title,
      vhsBurstMs: this.vhsBurstMs,
    });
  }

  private finishRun(extracted: boolean, defeatedMainBoss: boolean): void {
    if (!this.running) return;
    this.stop();
    this.audio.playSfx(extracted ? 'extract' : 'hit');

    const prev = loadProgress();
    const isFirstBossClear =
      defeatedMainBoss && !prev.firstBossClearedByTrack[this.track.trackId];
    const curRisk = prev.unlockedRiskTierByTrack[this.track.trackId] ?? 0;
    const unlockedNewDifficulty =
      defeatedMainBoss && this.riskTier >= curRisk && curRisk < 3;
    const nextRisk = unlockedNewDifficulty ? curRisk + 1 : curRisk;

    const xpEarned = Math.max(40, Math.round(this.totalRunXp + (extracted ? 85 : 25)));
    let updated: PlayerProgress = grantOverallXp(
      {
        ...prev,
        tutorialPhase:
          prev.tutorialPhase === 'cold_open' ? 'lilbot_wakeup' : prev.tutorialPhase,
        totalKills: prev.totalKills + this.kills,
        totalExtracts: prev.totalExtracts + (extracted ? 1 : 0),
        unlockedRiskTierByTrack: {
          ...prev.unlockedRiskTierByTrack,
          [this.track.trackId]: nextRisk,
        },
        firstBossClearedByTrack: defeatedMainBoss
          ? { ...prev.firstBossClearedByTrack, [this.track.trackId]: true }
          : prev.firstBossClearedByTrack,
      },
      xpEarned,
    );
    saveProgress(updated);

    this.onRunFinished({
      extracted,
      autoExtractedFirstBoss: isFirstBossClear,
      track: this.track,
      riskTier: this.riskTier,
      kills: this.kills,
      xpEarned,
      unlockedNewDifficulty,
      firstBossClear: isFirstBossClear,
    });
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cleanupInput?.();
    this.cleanupInput = null;
    this.audio.stop();
  }

  public dispose(): void {
    this.stop();
    this.world.dispose();
    this.atlas.dispose();
  }
}
