import { AudioConductor } from '../core/AudioConductor';
import { InputController } from '../core/InputController';
import { SpriteKey } from '../core/SpriteAtlas';
import { BOUNTY_CATALOG, RISK_SEALS } from '../data/bounties';
import {
  EquipSlot,
  FORGE_RECIPES,
  ITEM_CATALOG,
  ItemInstance,
  RarityTier,
  createStarterEquipped,
  createStarterSatchel,
} from '../data/items';
import {
  applyObstacleAvoidance,
  doesSegmentCrossAnyBarrier,
  findNearestRoom,
  getElevationAtWorld,
  getLevelLayout,
  getNextRoomWaypoint,
  getTrackCombatMeta,
  pickSafeEnemySpawnForTrack,
  resolveWorldPositionForTrack,
} from '../data/levelLayouts';
import { MYTHIC_POWERS, MythicPowerId } from '../data/mythics';
import {
  ALL_CORE_SKILL_IDS,
  ALL_PASSIVE_TRAIT_IDS,
  CORE_SKILLS,
  CoreSkillId,
  MAX_ACTIVE_SKILLS,
  PASSIVE_TRAITS,
  PassiveTraitId,
} from '../data/skills';
import { COLD_OPEN_HECKLES } from '../data/story';
import { SkillTreeBonusSummary, evaluateSkillTreeBonuses } from '../data/skillTree';
import { SYNERGY_CATALOG, SynergyDef, SynergyEffectSpec } from '../data/synergies';
import { FEED_KING_TRACK, TrackManifest } from '../data/tracks';
import {
  ResonanceBonusSummary,
  canPlaceOnGrid,
  evaluateBackpackGrid,
  findFirstFit,
} from '../engine/BackpackGrid';
import {
  PlayerProgress,
  grantOverallXp,
  hydrateItem,
  loadProgress,
  saveProgress,
  serializeItem,
} from '../meta/progression';
import { Vfx3DKind, VfxRenderDescriptor } from '../world/CombatVfx3D';
import { RenderUnit, ToonWorld3D } from '../world/ToonWorld3D';

export interface LevelUpChoice {
  choiceId: string;
  kind: 'synergy' | 'trait';
  id: string;
  skillId?: CoreSkillId;
  title: string;
  subtitle: string;
  description: string;
  rarity: RarityTier;
  accent: string;
  tags: string[];
  iconCell?: { col: number; row: number };
}

export interface ComputedStats {
  attackPower: number;
  critChance: number;
  maxHp: number;
  maxMp: number;
  moveSpeed: number;
  siphonPerHit: number;
  armorPct: number;
  pickupRadius: number;
  resonances: string[];
}

export interface SkillSlotState {
  id: CoreSkillId;
  rank: number;
  cooldownRemaining: number;
  cooldownTotal: number;
}

export interface ActiveBuffState {
  id: string;
  name: string;
  remainingSec: number;
  accent: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  xp: number;
  xpToNext: number;
  level: number;
  kills: number;
  shards: number;
  skillPoints: number;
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
  trackId: string;
  trackCode: string;
  channel: string;
  trackTitle: string;
  heroX: number;
  heroZ: number;
  heroElevation: number;
  shrinePos: { x: number; z: number };
  extractionPos: { x: number; z: number };
  minimapFoes: Array<{ x: number; z: number; isBoss: boolean }>;
  vhsBurstMs: number;
  isPaused: boolean;
  skills: SkillSlotState[];
  traitRanks: Record<PassiveTraitId, number>;
  activeSynergies: SynergyDef[];
  activeMythics: MythicPowerId[];
  equipped: Record<EquipSlot, ItemInstance | null>;
  satchel: ItemInstance[];
  gridSummary: ResonanceBonusSummary;
  stats: ComputedStats;
  activeBuffs: ActiveBuffState[];
  levelUpChoices: LevelUpChoice[] | null;
  toastText: string | null;
  nearRiskShrine: boolean;
  shrineIgnited: boolean;
  activeRiskSeals: string[];
  progressData: PlayerProgress;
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
  slowTimer: number;
  facingYaw: number;
}

interface ProjectileEntity {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  dmg: number;
  life: number;
  maxLife: number;
  pierce: number;
  hitIds: Set<number>;
  vfxKind: Vfx3DKind;
  colorHex: number;
  scale: number;
  skillId: CoreSkillId;
  guaranteeCrit?: boolean;
  splitOnHit?: boolean;
  splitCount?: number;
  slowSec?: number;
  explodeOnKill?: boolean;
  siphonOnHit?: number;
}

interface PickupEntity {
  id: number;
  kind: 'xp' | 'shard';
  x: number;
  z: number;
  value: number;
  spriteKey: SpriteKey;
  life: number;
}

interface VfxEntity {
  id: number;
  kind: Vfx3DKind;
  x: number;
  z: number;
  originX?: number;
  originZ?: number;
  angle: number;
  scale: number;
  life: number;
  maxLife: number;
  colorHex: number;
}

export class GameEngine {
  private world: ToonWorld3D;
  private audio = new AudioConductor();
  public readonly input = new InputController();

  private track: TrackManifest = FEED_KING_TRACK;
  private riskTier = 0;
  private running = false;
  private menuPaused = false;
  private cancelNextFrame: (() => void) | null = null;
  private consecutiveFrameErrors = 0;
  private lastTs = 0;
  private simTime = 0;

  private nextEntityId = 100;
  private heroX = -16.5;
  private heroZ = 10.5;
  private heroYaw = Math.PI * 0.5;
  private heroSpeedNorm = 0;
  private heroAttackTimer = 0;
  private rivetShotCount = 0;
  private hp = 160;
  private mp = 90;
  private runLevel = 1;
  private runXp = 0;
  private runXpToNext = 18;
  private kills = 0;
  private shards = 10;
  private skillPoints = 2;
  private invulnTimer = 0;
  private boostCooldown = 0;
  private readonly boostMaxCooldown = 5.0;
  private shakeMag = 0;
  private vhsBurstMs = 0;

  private shrineIgnited = false;
  private shrineSurgeRemaining = 0;
  private emberTickTimer = 0;
  private lastPulseBeatIdx = -1;
  private treeBonuses: SkillTreeBonusSummary = evaluateSkillTreeBonuses([]);

  private skillRanks: Record<CoreSkillId, number> = {
    GlitchBolt: 1,
    PhysicalStab: 1,
    VoidSpark: 0,
    EmberHex: 0,
    BlightOrb: 0,
    RiftPulse: 0,
    PhantomOrbit: 0,
    RivetShot: 0,
    CableLash: 0,
  };
  private skillCooldowns: Record<CoreSkillId, number> = {
    GlitchBolt: 0.15,
    PhysicalStab: 0.25,
    VoidSpark: 0.5,
    EmberHex: 0.7,
    BlightOrb: 0.9,
    RiftPulse: 1.0,
    PhantomOrbit: 0.25,
    RivetShot: 0.6,
    CableLash: 0.8,
  };
  private traitRanks: Record<PassiveTraitId, number> = {
    OverclockedCapacitor: 0,
    SiphonEdge: 0,
    ObsidianPlate: 0,
    StaticStride: 0,
    CritCascade: 0,
    BroadcastMagnet: 0,
  };
  private activeSynergies: SynergyDef[] = [];

  private equipped: Record<EquipSlot, ItemInstance | null> = createStarterEquipped();
  private satchel: ItemInstance[] = createStarterSatchel();
  private activeBuffs: ActiveBuffState[] = [];
  private levelUpChoices: LevelUpChoice[] | null = null;
  private toastText: string | null = null;
  private toastTimer = 0;

  private spawnTimer = 0;
  private miniBossSpawned = false;
  private mainBossSpawned = false;
  private totalRunXp = 0;

  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private pickups: PickupEntity[] = [];
  private vfxList: VfxEntity[] = [];

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRunFinished: (summary: RunResultSummary) => void;
  private onFatalError?: (msg: string) => void;
  private cleanupInput: (() => void) | null = null;
  private hudTick = 0;

  constructor(
    mountTarget: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onRunFinished: (summary: RunResultSummary) => void,
    onFatalError?: (msg: string) => void,
  ) {
    this.onHudUpdate = onHudUpdate;
    this.onRunFinished = onRunFinished;
    this.onFatalError = onFatalError;
    this.world = new ToonWorld3D(mountTarget, onFatalError);
  }

  public startRun(track: TrackManifest, riskTier: number): void {
    this.stop();
    this.track = track;
    this.riskTier = riskTier;
    this.running = true;
    this.menuPaused = false;
    this.simTime = 0;

    this.world.loadBiome(track.trackId);
    const meta = getTrackCombatMeta(track.trackId);
    const startResolved = resolveWorldPositionForTrack(
      track.trackId,
      meta.spawnPos.x,
      meta.spawnPos.z,
      meta.spawnPos.x,
      meta.spawnPos.z,
    );
    this.heroX = startResolved.x;
    this.heroZ = startResolved.z;
    this.heroYaw = Math.PI * 0.5;
    this.heroSpeedNorm = 0;
    this.heroAttackTimer = 0;
    this.rivetShotCount = 0;

    const prog = loadProgress();
    this.equipped = {
      Weapon: hydrateItem(prog.equippedBag.Weapon),
      Armor: hydrateItem(prog.equippedBag.Armor),
      Relic: hydrateItem(prog.equippedBag.Relic),
    };
    const hydratedSatchel = prog.satchelBag
      .map((s) => hydrateItem(s))
      .filter((x): x is ItemInstance => x !== null);
    this.satchel = hydratedSatchel.length > 0 ? hydratedSatchel : createStarterSatchel();

    this.activeBuffs = [];
    this.activeSynergies = [];
    this.levelUpChoices = null;
    this.toastText = null;
    this.toastTimer = 0;
    this.shrineIgnited = false;
    this.shrineSurgeRemaining = 0;
    this.treeBonuses = evaluateSkillTreeBonuses(prog.unlockedTreeNodes ?? []);

    // Exclusive Starter Rune emphasis while preserving full Magic Spend + Physical Siphon duality
    const starter = prog.starterRune;
    this.skillRanks = {
      GlitchBolt: starter === 'GlitchBolt' ? 2 : 1,
      PhysicalStab: starter === 'PhysicalStab' ? 2 : 1,
      VoidSpark: 0,
      EmberHex: 0,
      BlightOrb: 0,
      RiftPulse: 0,
      PhantomOrbit: 0,
      RivetShot: 0,
      CableLash: 0,
    };
    this.skillCooldowns = {
      GlitchBolt: 0.15,
      PhysicalStab: 0.25,
      VoidSpark: 0.5,
      EmberHex: 0.7,
      BlightOrb: 0.9,
      RiftPulse: 1.0,
      PhantomOrbit: 0.25,
      RivetShot: 0.6,
      CableLash: 0.8,
    };
    this.traitRanks = {
      OverclockedCapacitor: 0,
      SiphonEdge: 0,
      ObsidianPlate: 0,
      StaticStride: 0,
      CritCascade: 0,
      BroadcastMagnet: 0,
    };

    const st = this.computeStats();
    this.hp = st.maxHp;
    this.mp = st.maxMp;
    this.runLevel = 1;
    this.runXp = 0;
    this.runXpToNext = 18;
    this.kills = 0;
    this.shards = prog.shards;
    this.skillPoints = prog.skillPoints;
    this.totalRunXp = 0;
    this.invulnTimer = 0;
    this.boostCooldown = 0;
    this.shakeMag = 0.35;
    this.vhsBurstMs = 240;
    this.spawnTimer = 0.4;
    this.emberTickTimer = 0.25;
    this.lastPulseBeatIdx = -1;
    this.miniBossSpawned = false;
    this.mainBossSpawned = false;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.vfxList = [];

    this.cleanupInput = this.input.attach(() => this.triggerBeatBoost());
    this.audio.startTrack(track.audioUrl, track.bpm, track.durationSec);
    this.consecutiveFrameErrors = 0;
    this.lastTs = performance.now();
    this.emitHud();
    // Schedule frame 1 after browser finishes painting the arena container
    const firstId = window.requestAnimationFrame(this.loop);
    this.cancelNextFrame = () => window.cancelAnimationFrame(firstId);
  }

  private getActiveMythics(): MythicPowerId[] {
    const out = new Set<MythicPowerId>();
    (['Weapon', 'Armor', 'Relic'] as EquipSlot[]).forEach((slot) => {
      const m = this.equipped[slot]?.def.mythicPowerId;
      if (m) out.add(m);
    });
    for (const s of this.satchel) {
      if (s.originX >= 0 && s.def.mythicPowerId) out.add(s.def.mythicPowerId);
    }
    return Array.from(out);
  }

  private hasMythic(id: MythicPowerId): boolean {
    return this.getActiveMythics().includes(id);
  }

  private persistBagToProfile(): void {
    this.updateProgress((p) => ({
      ...p,
      shards: this.shards,
      skillPoints: this.skillPoints,
      equippedBag: {
        Weapon: serializeItem(this.equipped.Weapon),
        Armor: serializeItem(this.equipped.Armor),
        Relic: serializeItem(this.equipped.Relic),
      },
      satchelBag: this.satchel.map((i) => serializeItem(i)!),
    }));
  }

  private getSkillMod(skillId: CoreSkillId): SynergyEffectSpec {
    const tb = this.treeBonuses;
    const isMagic = CORE_SKILLS[skillId].school === 'Magic';
    const agg: SynergyEffectSpec = {
      dmgPct: tb.allSkillDmgPct + (tb.skillDmgPct[skillId] ?? 0),
      cdrPct:
        tb.allSkillCdrPct +
        (tb.skillCdrPct[skillId] ?? 0) +
        (isMagic ? tb.magicCdrPct : 0),
      extraProj: 0,
      pierce: 0,
      siphonBonus: 0,
      critChance: 0,
      critDamage: 0,
      slowSec: 0,
      lifeSteal: 0,
      extraOrbitalBlades: 0,
    };
    for (const syn of this.activeSynergies) {
      if (syn.skillId !== skillId) continue;
      const e = syn.effect;
      if (e.dmgPct) agg.dmgPct = (agg.dmgPct ?? 0) + e.dmgPct;
      if (e.cdrPct) agg.cdrPct = (agg.cdrPct ?? 0) + e.cdrPct;
      if (e.extraProj) agg.extraProj = (agg.extraProj ?? 0) + e.extraProj;
      if (e.pierce) agg.pierce = (agg.pierce ?? 0) + e.pierce;
      if (e.siphonBonus) agg.siphonBonus = (agg.siphonBonus ?? 0) + e.siphonBonus;
      if (e.critChance) agg.critChance = (agg.critChance ?? 0) + e.critChance;
      if (e.critDamage) agg.critDamage = (agg.critDamage ?? 0) + e.critDamage;
      if (e.slowSec) agg.slowSec = Math.max(agg.slowSec ?? 0, e.slowSec);
      if (e.lifeSteal) agg.lifeSteal = (agg.lifeSteal ?? 0) + e.lifeSteal;
      if (e.extraOrbitalBlades)
        agg.extraOrbitalBlades = (agg.extraOrbitalBlades ?? 0) + e.extraOrbitalBlades;
      if (e.splitOnHit) agg.splitOnHit = true;
      if (e.explodeOnKill) agg.explodeOnKill = true;
      if (e.guaranteeCrit) agg.guaranteeCrit = true;
    }
    return agg;
  }

  public computeStats(): ComputedStats {
    const grid = evaluateBackpackGrid(this.satchel);
    const tb = this.treeBonuses;
    let attackPower = 18 + (this.runLevel - 1) * 3 + grid.bonusAtk + tb.attackPower;
    let critChance = 6 + grid.bonusCritChance + this.traitRanks.CritCascade * 7 + tb.critChance;
    let maxHp =
      120 + (this.runLevel - 1) * 8 + grid.bonusMaxHp + this.traitRanks.ObsidianPlate * 24 + tb.maxHp;
    let maxMp = 80 + grid.bonusMaxMp + this.traitRanks.OverclockedCapacitor * 20 + tb.maxMp;
    let moveSpeed =
      11.0 *
      (1 + (this.traitRanks.StaticStride * 10 + grid.bonusSpeedPct + tb.moveSpeedPct) / 100);
    let siphonPerHit = 11 + grid.bonusSiphon + this.traitRanks.SiphonEdge * 4 + tb.siphonPerHit;
    let armorPct = grid.bonusArmorPct + this.traitRanks.ObsidianPlate * 6 + tb.armorPct;
    const pickupRadius =
      5.2 * (1 + this.traitRanks.BroadcastMagnet * 0.35 + tb.pickupRadiusPct / 100);

    attackPower = Math.round(attackPower * (1 + this.traitRanks.CritCascade * 0.12));

    (['Weapon', 'Armor', 'Relic'] as EquipSlot[]).forEach((slot) => {
      const gear = this.equipped[slot];
      if (!gear?.def.stats) return;
      const s = gear.def.stats;
      if (s.attackPower) attackPower += s.attackPower;
      if (s.critChance) critChance += s.critChance;
      if (s.maxHp) maxHp += s.maxHp;
      if (s.maxMp) maxMp += s.maxMp;
      if (s.moveSpeedPct) moveSpeed *= 1 + s.moveSpeedPct / 100;
      if (s.siphonBonus) siphonPerHit += s.siphonBonus;
      if (s.armorPct) armorPct += s.armorPct;
    });

    if (this.activeBuffs.some((b) => b.id === 'scroll_overdrive')) {
      attackPower = Math.round(attackPower * 1.35);
      moveSpeed *= 1.2;
    }
    if (this.activeBuffs.some((b) => b.id === 'mythic_overclock')) {
      moveSpeed *= 1.25;
      attackPower = Math.round(attackPower * 1.18);
    }

    return {
      attackPower,
      critChance: Math.min(85, critChance),
      maxHp,
      maxMp,
      moveSpeed,
      siphonPerHit,
      armorPct: Math.min(65, armorPct),
      pickupRadius,
      resonances: grid.resonances,
    };
  }

  public setMenuPaused(paused: boolean): void {
    if (!this.running) return;
    this.menuPaused = paused;
    this.audio.setPaused(paused || this.levelUpChoices !== null);
    this.emitHud();
  }

  public chooseLevelUp(choiceId: string): void {
    if (!this.levelUpChoices) return;
    const picked = this.levelUpChoices.find((c) => c.choiceId === choiceId);
    if (!picked) return;

    if (picked.kind === 'synergy') {
      const syn = SYNERGY_CATALOG.find((s) => s.id === picked.id);
      if (syn) {
        if (syn.isSkillUnlock) {
          this.skillRanks[syn.skillId] = 1;
          this.skillCooldowns[syn.skillId] = 0.05;
          this.setToast(`UNLOCKED: ${CORE_SKILLS[syn.skillId].name}`);
        } else {
          this.activeSynergies.push(syn);
          this.skillRanks[syn.skillId] = Math.min(
            CORE_SKILLS[syn.skillId].maxRank,
            this.skillRanks[syn.skillId] + 1,
          );
          this.setToast(`SYNERGY BOUND: ${syn.title}`);
        }
      }
    } else {
      const tid = picked.id as PassiveTraitId;
      this.traitRanks[tid] = Math.min(PASSIVE_TRAITS[tid].maxRank, this.traitRanks[tid] + 1);
      const st = this.computeStats();
      this.hp = Math.min(st.maxHp, this.hp + 20);
      this.mp = Math.min(st.maxMp, this.mp + 20);
      this.setToast(`${PASSIVE_TRAITS[tid].name} -> Rank ${this.traitRanks[tid]}`);
    }

    this.levelUpChoices = null;
    this.audio.playSfx('pickup');
    this.audio.setPaused(this.menuPaused);
    this.emitHud();
  }

  public spendSkillPoint(skillId: CoreSkillId): void {
    if (this.skillPoints <= 0) return;
    const ownedCount = ALL_CORE_SKILL_IDS.filter((id) => this.skillRanks[id] > 0).length;
    const cur = this.skillRanks[skillId];
    if (cur === 0 && ownedCount >= MAX_ACTIVE_SKILLS) {
      this.setToast(`MAX ${MAX_ACTIVE_SKILLS} ACTIVE SKILLS REACHED`);
      this.emitHud();
      return;
    }
    if (cur >= CORE_SKILLS[skillId].maxRank) return;

    this.skillPoints -= 1;
    this.skillRanks[skillId] = cur + 1;
    this.skillCooldowns[skillId] = 0.05;
    this.persistBagToProfile();
    this.audio.playSfx('pickup');
    this.setToast(`${CORE_SKILLS[skillId].name} -> Rank ${cur + 1}`);
    this.emitHud();
  }

  public igniteRiskShrine(): void {
    const meta = getTrackCombatMeta(this.track.trackId);
    if (this.shrineIgnited) return;
    const dist = Math.hypot(this.heroX - meta.shrine.x, this.heroZ - meta.shrine.z);
    if (dist > meta.shrine.interactRadius) return;

    this.shrineIgnited = true;
    this.shrineSurgeRemaining = 14.0;
    this.shards += 8;
    this.shakeMag = 0.8;
    this.vhsBurstMs = 340;
    this.audio.playSfx('boss');
    this.spawnVfx('boost', meta.shrine.x, meta.shrine.z, 0, 9.5, 0.45, 0xd946ef);

    const def = ITEM_CATALOG.overclock_heart_core;
    const inst: ItemInstance = {
      instanceId: `shrine-${Date.now()}`,
      def,
      quantity: 1,
      originX: -1,
      originY: -1,
      rotation: 0,
    };
    const fit = findFirstFit(this.satchel, inst);
    if (fit) {
      inst.originX = fit.originX;
      inst.originY = fit.originY;
      inst.rotation = fit.rotation;
    }
    this.satchel.push(inst);

    for (let i = 0; i < 6; i += 1) {
      this.spawnStandardEnemy(0.8);
    }

    this.persistBagToProfile();
    this.updateProgress((p) => ({
      ...p,
      bountyStats: {
        ...p.bountyStats,
        shrinesCleared: p.bountyStats.shrinesCleared + 1,
      },
    }));

    this.setToast('RISK SHRINE IGNITED! +8 SHARDS & MYTHIC DROP');
    this.emitHud();
  }

  public claimBounty(bountyId: string): void {
    const def = BOUNTY_CATALOG.find((b) => b.id === bountyId);
    if (!def) return;
    const cur = loadProgress();
    if (cur.claimedBountyIds.includes(bountyId)) return;

    this.shards += def.rewardShards;
    this.skillPoints += def.rewardSp;
    saveProgress({
      ...cur,
      shards: this.shards,
      skillPoints: this.skillPoints,
      claimedBountyIds: [...cur.claimedBountyIds, bountyId],
    });
    this.audio.playSfx('extract');
    this.setToast(`CLAIMED: +${def.rewardSp} SP & +${def.rewardShards} SHARDS`);
    this.emitHud();
  }

  public moveGridItem(instanceId: string, gridX: number, gridY: number): void {
    const item = this.satchel.find((i) => i.instanceId === instanceId);
    if (!item) return;
    if (canPlaceOnGrid(this.satchel, item, gridX, gridY, item.rotation)) {
      item.originX = gridX;
      item.originY = gridY;
      this.persistBagToProfile();
      this.audio.playSfx('pickup');
      this.emitHud();
    } else {
      this.setToast('Cells blocked — rotate [R] or clear space');
      this.emitHud();
    }
  }

  public rotateGridItem(instanceId: string): void {
    const item = this.satchel.find((i) => i.instanceId === instanceId);
    if (!item) return;
    const nextRot = (item.rotation + 1) % 4;
    if (item.originX >= 0) {
      if (canPlaceOnGrid(this.satchel, item, item.originX, item.originY, nextRot)) {
        item.rotation = nextRot;
      } else {
        const fit = findFirstFit(this.satchel, { ...item, rotation: nextRot });
        if (fit) {
          item.originX = fit.originX;
          item.originY = fit.originY;
          item.rotation = fit.rotation;
        }
      }
    } else {
      item.rotation = nextRot;
    }
    this.persistBagToProfile();
    this.emitHud();
  }

  public equipItem(instanceId: string): void {
    const idx = this.satchel.findIndex((i) => i.instanceId === instanceId);
    if (idx < 0) return;
    const item = this.satchel[idx];
    const slot = item.def.slot;
    if (!slot) return;

    const prev = this.equipped[slot];
    this.equipped[slot] = { ...item, quantity: 1, originX: -1, originY: -1 };
    if (item.quantity > 1) {
      item.quantity -= 1;
    } else {
      this.satchel.splice(idx, 1);
    }
    if (prev) {
      const fit = findFirstFit(this.satchel, prev);
      this.satchel.push({
        ...prev,
        originX: fit?.originX ?? -1,
        originY: fit?.originY ?? -1,
        rotation: fit?.rotation ?? 0,
      });
    }
    const st = this.computeStats();
    this.hp = Math.min(st.maxHp, this.hp);
    this.mp = Math.min(st.maxMp, this.mp);
    this.persistBagToProfile();
    this.audio.playSfx('pickup');
    this.setToast(`Equipped ${item.def.name}`);
    this.emitHud();
  }

  public useConsumable(instanceId: string): void {
    const idx = this.satchel.findIndex((i) => i.instanceId === instanceId);
    if (idx < 0) return;
    const item = this.satchel[idx];
    if (item.def.kind !== 'Phial' && item.def.kind !== 'Scroll') return;

    const st = this.computeStats();
    if (item.def.defId === 'vitality_tonic') {
      this.hp = Math.min(st.maxHp, this.hp + 55);
      this.invulnTimer = Math.max(this.invulnTimer, 0.8);
      this.setToast('Vitality Tonic: +55 HP');
    } else if (item.def.defId === 'mana_phial') {
      this.mp = Math.min(st.maxMp, this.mp + 65);
      this.upsertBuff('phial_haste', 'Static Haste', 8, '#22e5ff');
      this.setToast('Cyan Phial: +65 MP & Haste');
    } else if (item.def.defId === 'signal_overdrive_scroll') {
      this.upsertBuff('scroll_overdrive', 'Overdrive Scroll', 18, '#c084fc');
      this.setToast('Signal Overdrive Active (+35% ATK)');
    }

    if (item.quantity > 1) {
      item.quantity -= 1;
    } else {
      this.satchel.splice(idx, 1);
    }
    this.persistBagToProfile();
    this.audio.playSfx('boost');
    this.emitHud();
  }

  public salvageItem(instanceId: string): void {
    const idx = this.satchel.findIndex((i) => i.instanceId === instanceId);
    if (idx < 0) return;
    const [removed] = this.satchel.splice(idx, 1);
    const yieldShards = removed.def.rarity === 'Mythic' ? 5 : removed.def.rarity === 'Epic' ? 4 : 2;
    this.shards += yieldShards * removed.quantity;
    this.persistBagToProfile();
    this.audio.playSfx('pickup');
    this.setToast(`Salvaged -> +${yieldShards * removed.quantity} Glitch Shards`);
    this.emitHud();
  }

  public craftRecipe(recipeId: string): void {
    const recipe = FORGE_RECIPES.find((r) => r.recipeId === recipeId);
    if (!recipe || this.shards < recipe.shardCost) return;
    const def = ITEM_CATALOG[recipe.outputDefId];
    if (!def) return;

    this.shards -= recipe.shardCost;
    const inst: ItemInstance = {
      instanceId: `crafted-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      def,
      quantity: 1,
      originX: -1,
      originY: -1,
      rotation: 0,
    };
    const fit = findFirstFit(this.satchel, inst);
    if (fit) {
      inst.originX = fit.originX;
      inst.originY = fit.originY;
      inst.rotation = fit.rotation;
    }
    this.satchel.push(inst);
    this.persistBagToProfile();
    this.audio.playSfx('extract');
    this.setToast(`Lager Bot Forged ${def.name}!`);
    this.emitHud();
  }

  private upsertBuff(id: string, name: string, sec: number, accent: string): void {
    const existing = this.activeBuffs.find((b) => b.id === id);
    if (existing) {
      existing.remainingSec = Math.max(existing.remainingSec, sec);
    } else {
      this.activeBuffs.push({ id, name, remainingSec: sec, accent });
    }
  }

  private setToast(msg: string): void {
    this.toastText = msg;
    this.toastTimer = 2.6;
  }

  private updateProgress(mutator: (p: PlayerProgress) => PlayerProgress): void {
    const cur = loadProgress();
    saveProgress(mutator(cur));
  }

  public triggerBeatBoost(): void {
    if (!this.running || this.menuPaused || this.levelUpChoices || this.boostCooldown > 0) return;
    const st = this.computeStats();
    const onBeat = this.audio.isOnBeat();
    const mult = onBeat ? 1.3 : 1.0;
    const cdMult = Math.max(
      0.45,
      1 - this.traitRanks.StaticStride * 0.08 - this.treeBonuses.boostCdrPct / 100,
    );
    this.boostCooldown = this.boostMaxCooldown * cdMult;
    this.mp = Math.min(st.maxMp, this.mp + 26 * mult);
    this.shakeMag = onBeat ? 0.55 : 0.32;
    this.vhsBurstMs = onBeat ? 220 : 120;
    this.heroAttackTimer = 0.28;
    this.audio.playSfx('boost');

    if (this.hasMythic('OverclockHeart')) {
      this.upsertBuff('mythic_overclock', 'Overclock Heart', 3.5, MYTHIC_POWERS.OverclockHeart.accent);
    }
    if (this.hasMythic('PhantomHalo')) {
      for (let i = 0; i < 6; i += 1) {
        const ang = (i * Math.PI) / 3;
        this.projectiles.push({
          id: this.nextEntityId++,
          x: this.heroX,
          z: this.heroZ,
          vx: Math.cos(ang) * 20,
          vz: Math.sin(ang) * 20,
          dmg: Math.round(st.attackPower * 1.15),
          life: 0.9,
          maxLife: 0.9,
          pierce: 3,
          hitIds: new Set<number>(),
          vfxKind: 'orbit',
          colorHex: 0x60a5fa,
          scale: 2.2,
          skillId: 'PhantomOrbit',
        });
      }
    }

    this.updateProgress((p) => ({
      ...p,
      bountyStats: {
        ...p.bountyStats,
        boostsCast: p.bountyStats.boostsCast + 1,
        onBeatBoosts: p.bountyStats.onBeatBoosts + (onBeat ? 1 : 0),
      },
    }));

    this.spawnVfx('boost', this.heroX, this.heroZ, 0, 12.0 * mult, 0.38, onBeat ? 0x22e5ff : 0xc084fc);
    const dmg = Math.round((st.attackPower * 1.9 + this.runLevel * 5) * mult);
    for (const e of this.enemies) {
      const dist = Math.hypot(e.x - this.heroX, e.z - this.heroZ);
      if (dist <= 8.0) {
        this.damageEnemy(e, dmg);
        const push = 3.2 / Math.max(0.5, dist);
        const pushed = resolveWorldPositionForTrack(
          this.track.trackId,
          e.x + (e.x - this.heroX) * push,
          e.z + (e.z - this.heroZ) * push,
          e.x,
          e.z,
        );
        e.x = pushed.x;
        e.z = pushed.z;
      }
    }
  }

  private loop = (ts: number) => {
    if (!this.running) return;
    const now = typeof ts === 'number' && Number.isFinite(ts) ? ts : performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;

    try {
      if (!this.menuPaused && !this.levelUpChoices) {
        this.step(dt);
      } else {
        this.render();
      }
      this.consecutiveFrameErrors = 0;
    } catch (err) {
      console.error('GameEngine frame error:', err);
      this.consecutiveFrameErrors += 1;
      if (this.consecutiveFrameErrors >= 3) {
        this.stop();
        this.onFatalError?.(
          err instanceof Error ? err.message : 'Arena render loop encountered a fatal error.',
        );
        return;
      }
    }

    if (this.running) {
      this.cancelNextFrame = this.world.scheduleNextFrame(this.loop);
    }
  };

  private step(dt: number): void {
    this.simTime += dt;
    this.audio.tick(dt);
    const st = this.computeStats();
    const layout = getLevelLayout(this.track.trackId);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.heroAttackTimer > 0) this.heroAttackTimer = Math.max(0, this.heroAttackTimer - dt);
    if (this.boostCooldown > 0) this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 1.8);
    if (this.vhsBurstMs > 0) this.vhsBurstMs = Math.max(0, this.vhsBurstMs - dt * 1000);
    if (this.shrineSurgeRemaining > 0) this.shrineSurgeRemaining = Math.max(0, this.shrineSurgeRemaining - dt);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }

    for (let i = this.activeBuffs.length - 1; i >= 0; i -= 1) {
      this.activeBuffs[i].remainingSec -= dt;
      if (this.activeBuffs[i].remainingSec <= 0) this.activeBuffs.splice(i, 1);
    }

    const mpRegen = 3.0 + this.traitRanks.OverclockedCapacitor * 1.4 + this.treeBonuses.mpRegenPerSec;
    this.mp = Math.min(st.maxMp, this.mp + mpRegen * dt);

    // 1. Player Movement across Multi-Tiered Handcrafted Terrain + Biome Hazards
    let hazardSpeedMult = 1.0;
    let pullX = 0;
    let pullZ = 0;
    if (layout.mistVents) {
      for (const vent of layout.mistVents) {
        if (Math.hypot(this.heroX - vent.x, this.heroZ - vent.y) <= vent.radius) {
          hazardSpeedMult = Math.min(hazardSpeedMult, 0.78);
        }
      }
    }
    if (layout.gravityWells) {
      for (const gw of layout.gravityWells) {
        const gdx = gw.x - this.heroX;
        const gdz = gw.y - this.heroZ;
        const gd = Math.hypot(gdx, gdz);
        if (gd > 0.35 && gd < gw.radius) {
          const strength = (1 - gd / gw.radius) * gw.pullStrength * 0.45;
          pullX += (gdx / gd) * strength;
          pullZ += (gdz / gd) * strength;
        }
      }
    }

    const mv = this.input.getMoveVector();
    const mag = Math.hypot(mv.x, mv.z);
    this.heroSpeedNorm = Math.min(1, mag);
    if (mag > 0.05) {
      this.heroYaw = Math.atan2(mv.x, mv.z);
    }
    const resolved = resolveWorldPositionForTrack(
      this.track.trackId,
      this.heroX + (mv.x * st.moveSpeed * hazardSpeedMult + pullX) * dt,
      this.heroZ + (mv.z * st.moveSpeed * hazardSpeedMult + pullZ) * dt,
      this.heroX,
      this.heroZ,
    );
    this.heroX = resolved.x;
    this.heroZ = resolved.z;

    // 1b. Scattered Arena Hazards: Periodic Molten Ember Grates
    if (layout.emberGrates && layout.emberGrates.length > 0) {
      this.emberTickTimer -= dt;
      if (this.emberTickTimer <= 0) {
        this.emberTickTimer = 0.45;
        for (const grate of layout.emberGrates) {
          const cyclePos = (this.simTime + grate.phaseOffset) % grate.cycleSec;
          const isErupting = cyclePos < grate.cycleSec * 0.36;
          if (!isErupting) continue;

          if (Math.hypot(this.heroX - grate.x, this.heroZ - grate.y) <= 44) {
            this.spawnVfx(
              'ember',
              grate.x,
              grate.y,
              0,
              Math.max(grate.halfW, grate.halfH) * 1.35,
              0.32,
              0xf97316,
            );
          }

          for (const e of this.enemies) {
            if (
              Math.abs(e.x - grate.x) <= grate.halfW + 0.55 &&
              Math.abs(e.z - grate.y) <= grate.halfH + 0.55
            ) {
              this.damageEnemy(e, 14);
            }
          }

          if (
            this.invulnTimer <= 0 &&
            Math.abs(this.heroX - grate.x) <= grate.halfW &&
            Math.abs(this.heroZ - grate.y) <= grate.halfH
          ) {
            const scorch = Math.max(2, Math.round(6 * (1 - st.armorPct / 100)));
            this.hp = Math.max(0, this.hp - scorch);
            this.invulnTimer = 0.55;
            this.shakeMag = Math.max(this.shakeMag, 0.28);
            if (this.hp <= 0) {
              this.finishRun(false, false);
              return;
            }
          }
        }
      }
    }

    // 1c. Beat-Synced Arcane Pulse Traps (radial shockwave + knockback on downbeats)
    if (layout.arcanePulseTraps && layout.arcanePulseTraps.length > 0) {
      const beatIdx = Math.floor((this.audio.getTime() * this.track.bpm) / 60);
      if (beatIdx !== this.lastPulseBeatIdx && beatIdx > 0) {
        this.lastPulseBeatIdx = beatIdx;
        for (const trap of layout.arcanePulseTraps) {
          if ((beatIdx + trap.phaseOffset) % trap.periodBeats !== 0) continue;

          if (Math.hypot(this.heroX - trap.x, this.heroZ - trap.y) <= 50) {
            this.spawnVfx('rift', trap.x, trap.y, 0, trap.radius * 1.9, 0.36, 0x22e5ff);
          }

          for (const e of this.enemies) {
            const dx = e.x - trap.x;
            const dz = e.z - trap.y;
            const dist = Math.hypot(dx, dz);
            if (dist <= trap.radius) {
              this.damageEnemy(e, 22, 0.6);
              const invD = 1 / Math.max(0.4, dist);
              const pushed = resolveWorldPositionForTrack(
                this.track.trackId,
                e.x + dx * invD * 2.6,
                e.z + dz * invD * 2.6,
                e.x,
                e.z,
                e.isBoss ? 0.95 : 0.68,
              );
              e.x = pushed.x;
              e.z = pushed.z;
            }
          }

          const hdx = this.heroX - trap.x;
          const hdz = this.heroZ - trap.y;
          const hDist = Math.hypot(hdx, hdz);
          if (this.invulnTimer <= 0 && hDist <= trap.radius * 0.65) {
            const shock = Math.max(2, Math.round(8 * (1 - st.armorPct / 100)));
            this.hp = Math.max(0, this.hp - shock);
            this.invulnTimer = 0.55;
            this.shakeMag = Math.max(this.shakeMag, 0.36);
            this.vhsBurstMs = Math.max(this.vhsBurstMs, 140);
            const invH = 1 / Math.max(0.4, hDist);
            const knocked = resolveWorldPositionForTrack(
              this.track.trackId,
              this.heroX + hdx * invH * 1.8,
              this.heroZ + hdz * invH * 1.8,
              this.heroX,
              this.heroZ,
            );
            this.heroX = knocked.x;
            this.heroZ = knocked.z;
            if (this.hp <= 0) {
              this.finishRun(false, false);
              return;
            }
          }
        }
      }
    }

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
    const maxEnemies = this.shrineSurgeRemaining > 0 ? 46 : 36;
    if (this.spawnTimer <= 0 && this.enemies.length < maxEnemies) {
      const interval = Math.max(
        0.48,
        (this.shrineSurgeRemaining > 0 ? 0.7 : 1.38) - progress * 0.72,
      );
      this.spawnTimer = interval;
      const count = progress > 0.55 || this.shrineSurgeRemaining > 0 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        this.spawnStandardEnemy(progress);
      }
    }

    // 3. Auto-Cast All Unlocked Skills + Synergies + Mythic Powers
    const hasteMult = this.activeBuffs.some((b) => b.id === 'phial_haste') ? 1.35 : 1.0;
    for (const sid of ALL_CORE_SKILL_IDS) {
      const rank = this.skillRanks[sid];
      if (rank <= 0) continue;
      this.skillCooldowns[sid] = Math.max(0, this.skillCooldowns[sid] - dt * hasteMult);
      if (this.skillCooldowns[sid] > 0) continue;

      const def = CORE_SKILLS[sid];
      if (this.mp < def.mpCost) continue;
      const mod = this.getSkillMod(sid);
      const fired = this.tryFireSkill(sid, rank, st, mod);
      if (fired) {
        this.mp = Math.max(0, this.mp - def.mpCost);
        const cdrPct = Math.min(55, (rank - 1) * 7 + (mod.cdrPct ?? 0));
        this.skillCooldowns[sid] = def.baseCooldown * (1 - cdrPct / 100);
      }
    }

    // 4. Projectiles Update (including 3-way PrismFracture split!)
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      for (const e of this.enemies) {
        if (p.hitIds.has(e.id)) continue;
        const hitR = e.isBoss ? 2.2 : 1.35;
        if (Math.hypot(e.x - p.x, e.z - p.z) <= hitR) {
          p.hitIds.add(e.id);
          const dmg = this.rollCrit(p.dmg, st, p.guaranteeCrit);
          this.damageEnemy(e, dmg, p.slowSec);
          if (p.siphonOnHit) {
            this.mp = Math.min(st.maxMp, this.mp + p.siphonOnHit);
          }
          if (p.splitOnHit) {
            const offsets =
              (p.splitCount ?? 2) >= 3 ? [-0.55, 0, 0.55] : [-0.45, 0.45];
            for (const offset of offsets) {
              const baseAng = Math.atan2(p.vz, p.vx) + offset;
              this.projectiles.push({
                id: this.nextEntityId++,
                x: p.x,
                z: p.z,
                vx: Math.cos(baseAng) * 20,
                vz: Math.sin(baseAng) * 20,
                dmg: Math.round(p.dmg * 0.55),
                life: 0.48,
                maxLife: 0.48,
                pierce: 0,
                hitIds: new Set<number>([e.id]),
                vfxKind: 'bolt',
                colorHex: 0x38bdf8,
                scale: 1.4,
                skillId: p.skillId,
              });
            }
            p.splitOnHit = false;
          }
          this.spawnVfx('ember', p.x, p.z, 0, 2.8, 0.18, p.colorHex);
          p.pierce -= 1;
          if (p.pierce < 0) break;
        }
      }
      if (p.pierce < 0 || p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // 5. Magnetized Pickups
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const pk = this.pickups[i];
      pk.life -= dt;
      const dx = this.heroX - pk.x;
      const dz = this.heroZ - pk.z;
      const d = Math.hypot(dx, dz);
      if (d < st.pickupRadius && d > 0.01) {
        const pullSpd = 16.0;
        pk.x += (dx / d) * pullSpd * dt;
        pk.z += (dz / d) * pullSpd * dt;
      }
      if (d < 1.25) {
        if (pk.kind === 'xp') {
          this.grantRunXp(pk.value);
        } else {
          this.shards += pk.value;
          this.persistBagToProfile();
          this.audio.playSfx('pickup');
          this.setToast(`+${pk.value} Glitch Shard`);
        }
        this.pickups.splice(i, 1);
        continue;
      }
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
      }
    }

    // 6. Enemies Update (Navigating Biome Bridges/Doorways + Slow + Contact DMG)
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.handleEnemyKilled(e);
        this.enemies.splice(i, 1);
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (layout.mistVents) {
        for (const vent of layout.mistVents) {
          if (Math.hypot(e.x - vent.x, e.z - vent.y) <= vent.radius) {
            e.slowTimer = Math.max(e.slowTimer, 0.35);
            break;
          }
        }
      }

      // 6. Enemies Update (Handcrafted Room-Graph BFS Routing + Obstacle Avoidance)
      const heroRoom = findNearestRoom(this.heroX, this.heroZ, layout.rooms);
      let goalX = this.heroX;
      let goalZ = this.heroZ;
      const directBlocked = doesSegmentCrossAnyBarrier(e.x, e.z, this.heroX, this.heroZ, layout);
      if (directBlocked && heroRoom) {
        const foeRoom = findNearestRoom(e.x, e.z, layout.rooms);
        if (foeRoom && foeRoom.id !== heroRoom.id) {
          const wp = getNextRoomWaypoint(foeRoom.id, heroRoom.id, layout.rooms);
          if (wp) {
            goalX = wp.cx;
            goalZ = wp.cy;
          }
        }
      }

      const rawDx = goalX - e.x;
      const rawDz = goalZ - e.z;
      const rawD = Math.max(0.01, Math.hypot(rawDx, rawDz));
      const steered = applyObstacleAvoidance(
        e.x,
        e.z,
        rawDx / rawD,
        rawDz / rawD,
        e.isBoss ? 0.95 : 0.72,
        layout.obstacles,
        layout.riverZones,
        layout.bridgeSpans,
      );
      e.facingYaw = Math.atan2(steered.dirX, steered.dirY);
      const spd = e.speed * (e.slowTimer > 0 ? 0.65 : 1.0);
      const nextPos = resolveWorldPositionForTrack(
        this.track.trackId,
        e.x + steered.dirX * spd * dt,
        e.z + steered.dirY * spd * dt,
        e.x,
        e.z,
        e.isBoss ? 0.95 : 0.68,
      );
      e.x = nextPos.x;
      e.z = nextPos.z;

      const heroDist = Math.hypot(this.heroX - e.x, this.heroZ - e.z);
      if (heroDist < (e.isBoss ? 2.0 : 1.35) && this.invulnTimer <= 0) {
        const mitigated = Math.max(2, Math.round(e.dmg * (1 - st.armorPct / 100)));
        this.hp = Math.max(0, this.hp - mitigated);
        this.invulnTimer = 0.55;
        this.shakeMag = 0.48;
        this.vhsBurstMs = 190;
        if (this.hp <= 0) {
          this.finishRun(false, false);
          return;
        }
      }
    }

    // 7. VFX Lifetimes
    for (let i = this.vfxList.length - 1; i >= 0; i -= 1) {
      this.vfxList[i].life -= dt;
      if (this.vfxList[i].life <= 0) this.vfxList.splice(i, 1);
    }

    this.render();

    this.hudTick += dt;
    if (this.hudTick >= 0.08) {
      this.hudTick = 0;
      this.emitHud();
    }
  }

  private rollCrit(baseDmg: number, st: ComputedStats, forceCrit?: boolean, bonusCrit = 0): number {
    if (forceCrit || Math.random() * 100 < st.critChance + bonusCrit) {
      return Math.round(baseDmg * 1.75);
    }
    return Math.round(baseDmg);
  }

  private tryFireSkill(
    sid: CoreSkillId,
    rank: number,
    st: ComputedStats,
    mod: SynergyEffectSpec,
  ): boolean {
    const def = CORE_SKILLS[sid];
    const mythicPrism = this.hasMythic('PrismFracture');
    const baseDmg =
      st.attackPower *
      def.damageScale *
      (1 + (rank - 1) * 0.24 + (mod.dmgPct ?? 0) / 100);

    if (sid === 'GlitchBolt' || sid === 'RivetShot' || sid === 'BlightOrb') {
      const target = this.findNearestEnemy(20);
      if (!target) return false;
      const baseAng = Math.atan2(target.z - this.heroZ, target.x - this.heroX);
      if (this.heroSpeedNorm < 0.1) {
        this.heroYaw = Math.atan2(target.x - this.heroX, target.z - this.heroZ);
      }

      let railMult = 1.0;
      let bonusPierce = 0;
      if (sid === 'RivetShot') {
        this.rivetShotCount += 1;
        if (this.hasMythic('ExecutionerRail') && this.rivetShotCount % 3 === 0) {
          railMult = 1.8;
          bonusPierce = 4;
        }
      }

      const count = 1 + (mod.extraProj ?? 0);
      const spd = sid === 'RivetShot' ? 28 : sid === 'BlightOrb' ? 11.5 : 24;
      const basePierce =
        (sid === 'RivetShot' ? 3 : sid === 'BlightOrb' ? 4 + rank : rank >= 3 ? 1 : 0) + bonusPierce;
      const vfxKind: Vfx3DKind =
        sid === 'RivetShot' ? 'rivet' : sid === 'BlightOrb' ? 'blight' : 'bolt';
      const colorHex =
        railMult > 1
          ? 0xfbbf24
          : sid === 'RivetShot'
            ? 0xfb923c
            : sid === 'BlightOrb'
              ? 0x4ade80
              : 0xc084fc;

      for (let i = 0; i < count; i += 1) {
        const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
        const ang = baseAng + spread;
        const life = sid === 'BlightOrb' ? 2.2 : 1.18;
        this.projectiles.push({
          id: this.nextEntityId++,
          x: this.heroX,
          z: this.heroZ,
          vx: Math.cos(ang) * spd,
          vz: Math.sin(ang) * spd,
          dmg: baseDmg * railMult,
          life,
          maxLife: life,
          pierce: basePierce + (mod.pierce ?? 0),
          hitIds: new Set<number>(),
          vfxKind,
          colorHex,
          scale: sid === 'BlightOrb' ? 2.6 : railMult > 1 ? 2.6 : 1.9,
          skillId: sid,
          guaranteeCrit: mod.guaranteeCrit,
          splitOnHit: mod.splitOnHit || (sid === 'GlitchBolt' && mythicPrism),
          splitCount: sid === 'GlitchBolt' && mythicPrism ? 3 : 2,
          slowSec: mod.slowSec,
          explodeOnKill: mod.explodeOnKill,
          siphonOnHit:
            sid === 'RivetShot' ? 5 + (mod.siphonBonus ?? 0) : mod.siphonBonus ?? 0,
        });
      }
      return true;
    }

    if (sid === 'PhysicalStab' || sid === 'CableLash') {
      const range = sid === 'CableLash' ? 6.8 : 5.6;
      const closeTarget = this.findNearestEnemy(range);
      if (!closeTarget) return false;
      const ang = Math.atan2(closeTarget.z - this.heroZ, closeTarget.x - this.heroX);
      this.heroYaw = Math.atan2(closeTarget.x - this.heroX, closeTarget.z - this.heroZ);
      this.heroAttackTimer = 0.25;
      this.spawnVfx(
        sid === 'CableLash' ? 'lash' : 'slash',
        this.heroX + Math.cos(ang) * 1.4,
        this.heroZ + Math.sin(ang) * 1.4,
        ang,
        (sid === 'CableLash' ? 5.8 : 4.4) + rank * 0.25,
        0.24,
        sid === 'CableLash' ? 0x34d399 : 0xf43f5e,
      );
      this.audio.playSfx('slash');
      const edgeMult = 1 + this.traitRanks.SiphonEdge * 0.14;
      const useButcher = sid === 'PhysicalStab' && this.hasMythic('ReaperButcher');
      const useVoltaic = sid === 'CableLash' && this.hasMythic('VoltaicHarness');
      let hitAny = false;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - this.heroX, e.z - this.heroZ);
        if (d <= range) {
          let dealt = this.rollCrit(baseDmg * edgeMult, st, mod.guaranteeCrit, mod.critChance);
          if (useVoltaic) dealt = Math.round(dealt * 1.35);
          this.damageEnemy(e, dealt, mod.slowSec);
          if (useButcher && !e.isBoss && e.hp > 0 && e.hp / e.maxHp <= 0.16) {
            e.hp = 0;
          }
          if (sid === 'CableLash' && d > 0.1) {
            const p = resolveWorldPositionForTrack(
              this.track.trackId,
              e.x + ((e.x - this.heroX) / d) * 2.4,
              e.z + ((e.z - this.heroZ) / d) * 2.4,
              e.x,
              e.z,
            );
            e.x = p.x;
            e.z = p.z;
          }
          hitAny = true;
        }
      }
      if (hitAny) {
        this.mp = Math.min(st.maxMp, this.mp + st.siphonPerHit + (mod.siphonBonus ?? 0));
        if (mod.lifeSteal) {
          this.hp = Math.min(st.maxHp, this.hp + mod.lifeSteal);
        }
      }
      return true;
    }

    if (sid === 'PhantomOrbit') {
      const bladeCount = 2 + Math.floor(rank / 2) + (mod.extraOrbitalBlades ?? 0);
      const orbitR = 3.8;
      for (let i = 0; i < bladeCount; i += 1) {
        const ang = this.simTime * 3.4 + (i * Math.PI * 2) / bladeCount;
        const bx = this.heroX + Math.cos(ang) * orbitR;
        const bz = this.heroZ + Math.sin(ang) * orbitR;
        this.spawnVfx('orbit', bx, bz, ang, 2.4, 0.25, 0x2dd4bf);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - bx, e.z - bz) <= 2.3) {
            this.damageEnemy(e, this.rollCrit(baseDmg, st, mod.guaranteeCrit), mod.slowSec);
          }
        }
      }
      return true;
    }

    if (sid === 'VoidSpark') {
      const target = this.findNearestEnemy(18);
      if (!target) return false;
      const chained = this.enemies
        .filter((e) => Math.hypot(e.x - target.x, e.z - target.z) <= 7.2)
        .slice(0, 2 + rank);
      let prevX = this.heroX;
      let prevZ = this.heroZ;
      for (const e of chained) {
        this.spawnVfx('spark', e.x, e.z, 0, 2.0, 0.24, 0x22e5ff, prevX, prevZ);
        this.damageEnemy(e, this.rollCrit(baseDmg, st, mod.guaranteeCrit, mod.critChance));
        prevX = e.x;
        prevZ = e.z;
      }
      if (this.hasMythic('TeslaSingularity') && chained[0]) {
        this.spawnVfx('spark', chained[0].x, chained[0].z, 0, 2.6, 0.26, 0xa855f7, prevX, prevZ);
        this.damageEnemy(chained[0], this.rollCrit(baseDmg * 1.55, st, true));
      }
      return true;
    }

    if (sid === 'EmberHex') {
      const target = this.findNearestEnemy(16);
      if (!target) return false;
      const crown = this.hasMythic('CinderCrown');
      this.spawnVfx('ember', target.x, target.z, 0, (crown ? 9.0 : 7.6) + rank * 0.4, 0.36, 0xf59e0b);
      for (const e of this.enemies) {
        if (Math.hypot(e.x - target.x, e.z - target.z) <= 4.8) {
          this.damageEnemy(
            e,
            this.rollCrit(baseDmg * (crown ? 1.45 : 1.0), st, mod.guaranteeCrit),
            crown ? 2.5 : mod.slowSec,
          );
        }
      }
      return true;
    }

    if (sid === 'RiftPulse') {
      const close = this.findNearestEnemy(7.2);
      if (!close) return false;
      const horizon = this.hasMythic('EventHorizon');
      this.spawnVfx('rift', this.heroX, this.heroZ, 0, (horizon ? 12.6 : 11.2) + rank * 0.5, 0.36, 0x818cf8);
      for (const e of this.enemies) {
        const dist = Math.hypot(e.x - this.heroX, e.z - this.heroZ);
        if (dist <= 7.2) {
          this.damageEnemy(
            e,
            this.rollCrit(baseDmg * (horizon ? 1.55 : 1.0), st, mod.guaranteeCrit),
            mod.slowSec,
          );
          const dir = horizon ? -2.2 : 2.8;
          const push = dir / Math.max(0.5, dist);
          const p = resolveWorldPositionForTrack(
            this.track.trackId,
            e.x + (e.x - this.heroX) * push,
            e.z + (e.z - this.heroZ) * push,
            e.x,
            e.z,
          );
          e.x = p.x;
          e.z = p.z;
        }
      }
      return true;
    }

    return false;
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

  private getSealMultipliers(): { hpMult: number; spdMult: number; dmgMult: number; xpMult: number; shardMult: number } {
    const active = loadProgress().activeRiskSeals;
    let hpPct = 0;
    let spdPct = 0;
    let dmgPct = 0;
    let xpPct = 0;
    let shardPct = 0;
    for (const sid of active) {
      const s = RISK_SEALS.find((r) => r.id === sid);
      if (!s) continue;
      hpPct += s.enemyHpBonusPct;
      spdPct += s.enemySpeedBonusPct;
      dmgPct += s.enemyDmgBonusPct;
      xpPct += s.xpBonusPct;
      shardPct += s.shardBonusPct;
    }
    return {
      hpMult: 1 + hpPct / 100,
      spdMult: 1 + spdPct / 100,
      dmgMult: 1 + dmgPct / 100,
      xpMult: 1 + xpPct / 100,
      shardMult: 1 + shardPct / 100,
    };
  }

  private spawnStandardEnemy(progress: number): void {
    const { x, z } = pickSafeEnemySpawnForTrack(this.track.trackId, this.heroX, this.heroZ);
    const meta = getTrackCombatMeta(this.track.trackId);
    const seals = this.getSealMultipliers();
    const riskScale = (1 + this.riskTier * 0.45 + progress * 0.55) * seals.hpMult;

    const roll = Math.random();
    let spriteKey: SpriteKey = meta.foeSprites[0];
    let name = 'Doomscroll Drone';
    let baseHp = 26;
    let speed = 3.9;
    let dmg = 10;

    if (roll > 0.72) {
      spriteKey = meta.foeSprites[2];
      name = 'Moderation Brute';
      baseHp = 56;
      speed = 2.85;
      dmg = 16;
    } else if (roll > 0.46) {
      spriteKey = meta.foeSprites[1];
      name = 'Bot-Farm Cultist';
      baseHp = 33;
      speed = 3.3;
      dmg = 12;
    } else if (roll > 0.25) {
      spriteKey = meta.foeSprites[3];
      name = 'Tavern Barrel-Bot';
      baseHp = 24;
      speed = 4.9;
      dmg = 9;
    }

    this.enemies.push({
      id: this.nextEntityId++,
      x,
      z,
      hp: Math.round(baseHp * riskScale),
      maxHp: Math.round(baseHp * riskScale),
      speed: speed * seals.spdMult,
      dmg: Math.round(dmg * (1 + this.riskTier * 0.25) * seals.dmgMult),
      spriteKey,
      scale: 3.0,
      isBoss: false,
      name,
      hitFlash: 0,
      slowTimer: 0,
      facingYaw: Math.atan2(this.heroX - x, this.heroZ - z),
    });
  }

  private spawnBoss(kind: 'mini' | 'main'): void {
    const meta = getTrackCombatMeta(this.track.trackId);
    const seals = this.getSealMultipliers();
    const riskScale = (1 + this.riskTier * 0.55) * seals.hpMult;
    this.audio.playSfx('boss');
    this.shakeMag = 0.72;
    this.vhsBurstMs = 280;

    if (kind === 'mini') {
      const hp = Math.round(240 * riskScale);
      const pos = resolveWorldPositionForTrack(
        this.track.trackId,
        meta.miniBossSpawn.x,
        meta.miniBossSpawn.z,
        meta.miniBossSpawn.x,
        meta.miniBossSpawn.z,
        1.0,
      );
      this.enemies.push({
        id: this.nextEntityId++,
        x: pos.x,
        z: pos.z,
        hp,
        maxHp: hp,
        speed: 4.1 * seals.spdMult,
        dmg: Math.round(18 * seals.dmgMult),
        spriteKey: 'proxy_hound',
        scale: 4.35,
        isBoss: true,
        bossKind: 'mini',
        name: 'CORRUPTED PROXY HOUND // MINI-BOSS',
        hitFlash: 0,
        slowTimer: 0,
        facingYaw: -Math.PI * 0.5,
      });
      this.setToast('BOSS APPROACHING: PROXY HOUND');
    } else {
      const useEncore = this.riskTier >= 1;
      const hp = Math.round(460 * riskScale);
      const pos = resolveWorldPositionForTrack(
        this.track.trackId,
        meta.mainBossSpawn.x,
        meta.mainBossSpawn.z,
        meta.mainBossSpawn.x,
        meta.mainBossSpawn.z,
        1.1,
      );
      this.enemies.push({
        id: this.nextEntityId++,
        x: pos.x,
        z: pos.z,
        hp,
        maxHp: hp,
        speed: 3.45 * seals.spdMult,
        dmg: Math.round(24 * seals.dmgMult),
        spriteKey: useEncore ? 'overclocked_sovereign' : 'feed_king',
        scale: 5.3,
        isBoss: true,
        bossKind: 'main',
        name: useEncore
          ? 'OVERCLOCKED SOVEREIGN'
          : `${this.track.title.toUpperCase()} // OVERLORD`,
        hitFlash: 0,
        slowTimer: 0,
        facingYaw: -Math.PI * 0.4,
      });
      this.setToast(useEncore ? 'ENCORE: OVERCLOCKED SOVEREIGN' : `FINAL BOSS: ${this.track.title.toUpperCase()}`);
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number, slowSec?: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    if (slowSec && slowSec > 0) e.slowTimer = Math.max(e.slowTimer, slowSec);
    this.audio.playSfx('hit');
  }

  private grantRunXp(amount: number): void {
    const seals = this.getSealMultipliers();
    const mult = (1 + this.traitRanks.BroadcastMagnet * 0.12) * seals.xpMult;
    const gain = amount * mult;
    this.runXp += gain;
    this.totalRunXp += gain * (1 + this.riskTier * 0.4);
    if (this.runXp >= this.runXpToNext) {
      this.runXp -= this.runXpToNext;
      this.runLevel += 1;
      this.skillPoints += 1;
      this.runXpToNext = Math.round(this.runXpToNext * 1.38);
      const st = this.computeStats();
      this.hp = Math.min(st.maxHp, this.hp + 24);
      this.mp = Math.min(st.maxMp, this.mp + 20);
      this.persistBagToProfile();
      this.audio.playSfx('pickup');
      this.rollLevelUpChoices();
    }
  }

  private rollLevelUpChoices(): void {
    const ownedSkills = ALL_CORE_SKILL_IDS.filter((id) => this.skillRanks[id] > 0);
    const belowSkillCap = ownedSkills.length < MAX_ACTIVE_SKILLS;
    const alreadySynIds = new Set(this.activeSynergies.map((s) => s.id));
    const pool: LevelUpChoice[] = [];

    for (const syn of SYNERGY_CATALOG) {
      if (alreadySynIds.has(syn.id)) continue;
      if (syn.minLevel && this.runLevel < syn.minLevel) continue;
      if (syn.isSkillUnlock) {
        if (!belowSkillCap || this.skillRanks[syn.skillId] > 0) continue;
      } else if (this.skillRanks[syn.skillId] <= 0) {
        continue;
      }
      const skDef = CORE_SKILLS[syn.skillId];
      pool.push({
        choiceId: `syn-${syn.id}`,
        kind: 'synergy',
        id: syn.id,
        skillId: syn.skillId,
        title: syn.title,
        subtitle: syn.isSkillUnlock
          ? `NEW SKILL (${skDef.school.toUpperCase()})`
          : `${skDef.name.toUpperCase()} SYNERGY`,
        description: syn.description,
        rarity: syn.rarity,
        accent: skDef.accent,
        tags: syn.tags,
        iconCell: skDef.iconCell,
      });
    }

    for (const tid of ALL_PASSIVE_TRAIT_IDS) {
      const cur = this.traitRanks[tid];
      const def = PASSIVE_TRAITS[tid];
      if (cur < def.maxRank) {
        pool.push({
          choiceId: `trait-${tid}`,
          kind: 'trait',
          id: tid,
          title: def.name,
          subtitle: `PASSIVE TRAIT · RANK ${cur + 1}`,
          description: def.description,
          rarity: cur >= 2 ? 'Rare' : 'Uncommon',
          accent: def.accent,
          tags: [def.bonusLabel],
        });
      }
    }

    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (pool.length > 0) {
      this.levelUpChoices = pool.slice(0, 3);
      this.audio.setPaused(true);
      this.emitHud();
    }
  }

  private handleEnemyKilled(e: EnemyEntity): void {
    this.kills += 1;
    if (this.hasMythic('OverclockHeart') && this.boostCooldown > 0) {
      this.boostCooldown = Math.max(0, this.boostCooldown - 0.55);
    }

    this.updateProgress((p) => ({
      ...p,
      bountyStats: {
        ...p.bountyStats,
        totalKills: p.bountyStats.totalKills + 1,
        bossesSlain: p.bountyStats.bossesSlain + (e.isBoss ? 1 : 0),
        trackKills: {
          ...p.bountyStats.trackKills,
          [this.track.trackId]: (p.bountyStats.trackKills[this.track.trackId] ?? 0) + 1,
        },
      },
    }));

    const psMod = this.getSkillMod('PhysicalStab');
    const vsMod = this.getSkillMod('VoidSpark');
    if (psMod.explodeOnKill || vsMod.explodeOnKill || this.hasMythic('PlagueSovereign')) {
      this.spawnVfx(
        'boost',
        e.x,
        e.z,
        0,
        5.4,
        0.25,
        this.hasMythic('PlagueSovereign') ? 0x4ade80 : 0x22e5ff,
      );
      for (const other of this.enemies) {
        if (other !== e && Math.hypot(other.x - e.x, other.z - e.z) <= 4.2) {
          other.hp -= 20;
          other.hitFlash = 0.14;
        }
      }
    }

    const seals = this.getSealMultipliers();
    const xpGain = e.isBoss ? (e.bossKind === 'main' ? 50 : 28) : 6;
    this.pickups.push({
      id: this.nextEntityId++,
      kind: 'xp',
      x: e.x,
      z: e.z,
      value: xpGain,
      spriteKey: 'pickup_xp',
      life: 24,
    });

    if (e.isBoss || Math.random() < 0.28) {
      const shardVal = Math.max(1, Math.round((e.isBoss ? 5 : 1) * seals.shardMult));
      this.pickups.push({
        id: this.nextEntityId++,
        kind: 'shard',
        x: e.x + 0.6,
        z: e.z + 0.4,
        value: shardVal,
        spriteKey: 'pickup_shard',
        life: 30,
      });
    }

    if (Math.random() < 0.08 && this.satchel.length < 16) {
      const dropPool = ['vitality_tonic', 'mana_phial', 'signal_overdrive_scroll', 'feed_ripper_blade'];
      const pickKey = dropPool[Math.floor(Math.random() * dropPool.length)];
      const def = ITEM_CATALOG[pickKey];
      if (def) {
        const existing = this.satchel.find(
          (it) => it.def.defId === def.defId && (def.kind === 'Phial' || def.kind === 'Scroll'),
        );
        if (existing) {
          existing.quantity += 1;
        } else {
          const inst: ItemInstance = {
            instanceId: `drop-${this.nextEntityId++}`,
            def,
            quantity: 1,
            originX: -1,
            originY: -1,
            rotation: 0,
          };
          const fit = findFirstFit(this.satchel, inst);
          if (fit) {
            inst.originX = fit.originX;
            inst.originY = fit.originY;
            inst.rotation = fit.rotation;
          }
          this.satchel.push(inst);
        }
        this.persistBagToProfile();
        this.setToast(`LOOTED: ${def.name}`);
      }
    }

    this.spawnVfx('ember', e.x, e.z, 0, e.isBoss ? 8.2 : 3.8, 0.28, 0xb347ff);

    if (e.isBoss && e.bossKind === 'main') {
      this.finishRun(true, true);
    }
  }

  private spawnVfx(
    kind: Vfx3DKind,
    x: number,
    z: number,
    angle: number,
    scale: number,
    life: number,
    colorHex: number,
    originX?: number,
    originZ?: number,
  ): void {
    this.vfxList.push({
      id: this.nextEntityId++,
      kind,
      x,
      z,
      originX,
      originZ,
      angle,
      scale,
      life,
      maxLife: life,
      colorHex,
    });
  }

  private render(): void {
    const layout = getLevelLayout(this.track.trackId);
    const units: RenderUnit[] = [];
    const heroElev = getElevationAtWorld(this.heroX, this.heroZ, layout);

    units.push({
      id: 1,
      x: this.heroX,
      y: heroElev,
      z: this.heroZ,
      spriteKey: 'hero',
      facingYaw: this.heroYaw,
      speedNorm: this.heroSpeedNorm,
      attackAnim: this.heroAttackTimer > 0 ? this.heroAttackTimer / 0.28 : 0,
      hitFlash: this.invulnTimer > 0.35 ? 1 : 0,
      slowActive: false,
    });

    const lx = this.heroX - Math.sin(this.heroYaw) * 1.45 - Math.cos(this.heroYaw) * 1.25;
    const lz = this.heroZ - Math.cos(this.heroYaw) * 1.45 + Math.sin(this.heroYaw) * 1.25;
    units.push({
      id: 2,
      x: lx,
      y: Math.max(heroElev, getElevationAtWorld(lx, lz, layout)),
      z: lz,
      spriteKey: 'lilbot',
      facingYaw: this.heroYaw,
      speedNorm: this.heroSpeedNorm,
      attackAnim: 0,
      hitFlash: 0,
      slowActive: false,
    });

    for (const pk of this.pickups) {
      units.push({
        id: pk.id,
        x: pk.x,
        y: getElevationAtWorld(pk.x, pk.z, layout),
        z: pk.z,
        spriteKey: pk.spriteKey,
        facingYaw: 0,
        speedNorm: 0,
        attackAnim: 0,
        hitFlash: 0,
        slowActive: false,
      });
    }

    for (const e of this.enemies) {
      units.push({
        id: e.id,
        x: e.x,
        y: getElevationAtWorld(e.x, e.z, layout),
        z: e.z,
        spriteKey: e.spriteKey,
        facingYaw: e.facingYaw,
        speedNorm: e.slowTimer > 0 ? 0.65 : 1.0,
        attackAnim: 0,
        hitFlash: e.hitFlash,
        slowActive: e.slowTimer > 0,
      });
    }

    const vfxDescriptors: VfxRenderDescriptor[] = [];
    for (const p of this.projectiles) {
      vfxDescriptors.push({
        id: p.id,
        kind: p.vfxKind,
        x: p.x,
        y: getElevationAtWorld(p.x, p.z, layout),
        z: p.z,
        angle: Math.atan2(p.vz, p.vx),
        scale: p.scale,
        progress: 1 - Math.max(0, p.life / p.maxLife),
        colorHex: p.colorHex,
      });
    }
    for (const v of this.vfxList) {
      vfxDescriptors.push({
        id: v.id,
        kind: v.kind,
        x: v.x,
        y: getElevationAtWorld(v.x, v.z, layout),
        z: v.z,
        originX: v.originX,
        originY:
          v.originX !== undefined && v.originZ !== undefined
            ? getElevationAtWorld(v.originX, v.originZ, layout)
            : undefined,
        originZ: v.originZ,
        angle: v.angle,
        scale: v.scale,
        progress: 1 - Math.max(0, v.life / v.maxLife),
        colorHex: v.colorHex,
      });
    }

    this.world.syncEntities(units, vfxDescriptors, this.simTime, this.shrineIgnited);
    const bossActive = this.enemies.some((e) => e.isBoss);
    this.world.renderFrame(
      this.world.getCanvas(),
      this.heroX,
      this.heroZ,
      this.shakeMag,
      this.simTime,
      this.audio.getBeatWave(),
      this.audio.getProgress(),
      bossActive,
      heroElev,
      this.audio.getTime(),
      this.track.bpm,
    );
  }

  private emitHud(): void {
    const layout = getLevelLayout(this.track.trackId);
    const meta = getTrackCombatMeta(this.track.trackId);
    const st = this.computeStats();
    const gridSummary = evaluateBackpackGrid(this.satchel);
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
    const skills: SkillSlotState[] = ALL_CORE_SKILL_IDS.map((id) => ({
      id,
      rank: this.skillRanks[id],
      cooldownRemaining: this.skillCooldowns[id],
      cooldownTotal: CORE_SKILLS[id].baseCooldown,
    }));
    const nearRiskShrine =
      !this.shrineIgnited &&
      Math.hypot(this.heroX - meta.shrine.x, this.heroZ - meta.shrine.z) <=
        meta.shrine.interactRadius;
    const heroElevation = getElevationAtWorld(this.heroX, this.heroZ, layout);

    this.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: st.maxHp,
      mp: Math.floor(this.mp),
      maxMp: st.maxMp,
      xp: Math.floor(this.runXp),
      xpToNext: this.runXpToNext,
      level: this.runLevel,
      kills: this.kills,
      shards: this.shards,
      skillPoints: this.skillPoints,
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
      trackId: this.track.trackId,
      trackCode: this.track.tapeCode,
      channel: this.track.channel,
      trackTitle: this.track.title,
      heroX: this.heroX,
      heroZ: this.heroZ,
      heroElevation,
      shrinePos: { x: meta.shrine.x, z: meta.shrine.z },
      extractionPos: { x: meta.extractionPos.x, z: meta.extractionPos.z },
      minimapFoes: this.enemies.map((e) => ({ x: e.x, z: e.z, isBoss: e.isBoss })),
      vhsBurstMs: this.vhsBurstMs,
      isPaused: this.menuPaused || this.levelUpChoices !== null,
      skills,
      traitRanks: { ...this.traitRanks },
      activeSynergies: [...this.activeSynergies],
      activeMythics: this.getActiveMythics(),
      equipped: { ...this.equipped },
      satchel: this.satchel.map((s) => ({ ...s })),
      gridSummary,
      stats: st,
      activeBuffs: this.activeBuffs.map((b) => ({ ...b })),
      levelUpChoices: this.levelUpChoices,
      toastText: this.toastText,
      nearRiskShrine,
      shrineIgnited: this.shrineIgnited,
      activeRiskSeals: prog.activeRiskSeals,
      progressData: prog,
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
    const updated: PlayerProgress = grantOverallXp(
      {
        ...prev,
        shards: this.shards,
        skillPoints: this.skillPoints,
        equippedBag: {
          Weapon: serializeItem(this.equipped.Weapon),
          Armor: serializeItem(this.equipped.Armor),
          Relic: serializeItem(this.equipped.Relic),
        },
        satchelBag: this.satchel.map((i) => serializeItem(i)!),
        tutorialPhase:
          prev.tutorialPhase === 'cold_open' ? 'lilbot_wakeup' : prev.tutorialPhase,
        totalKills: prev.totalKills + this.kills,
        totalExtracts: prev.totalExtracts + (extracted ? 1 : 0),
        bountyStats: {
          ...prev.bountyStats,
          trackClears: extracted
            ? {
                ...prev.bountyStats.trackClears,
                [this.track.trackId]: (prev.bountyStats.trackClears[this.track.trackId] ?? 0) + 1,
              }
            : prev.bountyStats.trackClears,
        },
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
    if (this.cancelNextFrame) {
      this.cancelNextFrame();
      this.cancelNextFrame = null;
    }
    this.cleanupInput?.();
    this.cleanupInput = null;
    this.audio.stop();
  }

  public dispose(): void {
    this.stop();
    this.world.dispose();
  }
}
