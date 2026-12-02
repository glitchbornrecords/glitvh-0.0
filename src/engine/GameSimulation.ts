import {
  ActiveBoostKind,
  BackpackItemInstance,
  BackpackStatSnapshot,
  BestiaryPassiveBonuses,
  BuildTotalsSnapshot,
  CoreSkillId,
  EnemyArchetype,
  HudSnapshot,
  LevelUpDraftMode,
  MAX_ACTIVE_SKILLS,
  MythicPowerId,
  PickedSynergyRecord,
  PlayerProfile,
  RarityTier,
  RiskShrineOmen,
  RolledSynergyCard,
  StarterRuneType,
  TacticalAbilityId,
  TrackLevelDef,
} from '../data/types';
import {
  ACTIVE_BOOSTS,
  ALL_CORE_SKILL_IDS,
  CORE_SKILLS,
  SKILL_SPEC_NODE_BY_SKILL,
  SKILL_TREE_NODES,
  evaluateKeystoneEligibility,
  isMythicPowerActiveForSkills,
} from '../data/skills';
import { ENEMY_CATALOG } from '../data/enemies';
import { getItemLevel, ITEM_DEF_MAP, MYTHIC_POWERS, rollGlitchRelicDrop } from '../data/items';
import { rollLevelUpDraft } from '../data/synergies';
import { TRACK_CATALOG } from '../data/tracks';
import { computeBestiaryProgress, isTacticalAbilityUnlocked } from '../data/glitchLore';
import {
  computeContractModifiers,
  computeEffectiveCritMultiplier,
  ComputedContractModifiers,
  RISK_SHRINE_RITES,
  RiskShrineRiteDef,
} from '../data/longevity';
import {
  applyObstacleAvoidance,
  doesSegmentCrossPolygonEdge,
  findNearestRoom,
  getLevelLayout,
  getNextRoomWaypoint,
  getPolygonRadiusAtAngle,
  HandcraftedLevelLayout,
  isPointInsidePolygon,
  LevelObstacleSpec,
  pickJaggedEdgeIncursionPoint,
  resolveObstacleCollision,
  resolvePolygonBoundaryCollision,
} from '../data/levelLayouts';
import { AudioConductor } from './AudioConductor';
import { computeBuildTotals } from './BuildTotalsCalculator';
import {
  getGothicUnitSprite,
  GothicUnitKey,
  preloadTrackUnitSprites,
} from './GothicUnitSprites';
import {
  disposePaintedArenaAssets,
  drawArchitecturalExtractionPortal,
  drawPaintedArenaBackdrop,
  drawPaintedArenaDynamicOverlay,
  drawPaintedDepthObstacle,
  preparePaintedArena,
} from './PaintedArenaRenderer';
import {
  AttackVisualTags,
  drawGroundZoneAnimated,
  drawOrbitalSawBlade,
  drawPhantomOrbitBlade,
  drawPickupAnimated,
  drawProjectileAnimated,
  drawVfxAnimated,
  preloadCombatVfx,
  RenderableVfx,
  setVfxWorldScale,
} from './CombatVfxRenderer';

const BASE_ARENA_RADIUS = 38.5;
const VISION_RADIUS = 26;
const FOG_CELL_SIZE = 3.2;

function createEmptyBagSnapshot(): BackpackStatSnapshot {
  return {
    maxHp: 0,
    hpRegen: 0,
    maxMp: 0,
    mpRegen: 0,
    physAtk: 0,
    magicAtk: 0,
    critChance: 0,
    critDamage: 0,
    attackSpeed: 0,
    resistance: 0,
    areaScale: 0,
    cooldownReduction: 0,
    boostPower: 0,
    moveSpeed: 0,
    skillBonuses: {},
    activeMythicPowers: [],
    activeAdjacencyLinks: 0,
    resonanceTier: 0,
    resonanceSynergyPct: 0,
    resonanceCdrPct: 0,
    resonanceComboPct: 0,
  };
}

interface CryptObstacle {
  id: number;
  kind: 'wall' | 'crystal';
  x: number;
  y: number;
  r: number;
  scale: number;
  fixed: boolean;
  color: string;
  flipX: boolean;
}

interface FogCell {
  key: string;
  cx: number;
  cy: number;
  state: 'unexplored' | 'visible' | 'shrouded';
  lastSeenTime: number;
  shiftedCount: number;
}

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  hitRadius: number;
  visualSize: number;
  isBoss: boolean;
  isMainBoss: boolean;
  isMonsterBoss: boolean;
  isEnraged: boolean;
  hitFlash: number;
  armorMeltTimer: number;
  stunTimer: number;
  bleedTimer: number;
  bleedDps: number;
  bleedSkillKey?: string;
  tetherTimer: number;
  slowTimer: number;
  aiTimer: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphX: number;
  telegraphY: number;
  telegraphRadius: number;
  casterAimTimer: number;
  casterAimAngle: number;
  facingRight: boolean;
  resonanceStored: number;
  resonanceTimer: number;
}

interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  isCrit: boolean;
  pierce: number;
  life: number;
  color: string;
  skillKey: string;
  fromEnemy?: boolean;
  armorMelt?: boolean;
  bleed?: boolean;
  knockback?: number;
  isBlightOrb?: boolean;
  blightTick?: number;
  isGlitchBolt?: boolean;
  isSplitShard?: boolean;
  isHomingSpore?: boolean;
  hitIds: Set<number>;
  vfxTags?: AttackVisualTags;
}

interface GroundZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  dps: number;
  tickTimer: number;
  color: string;
  kind: 'acid' | 'magma' | 'pylon' | 'emberDelay';
  skillKey: string;
  detonateDamage?: number;
  armorMelt?: boolean;
  slow?: boolean;
  vfxTags?: AttackVisualTags;
}

type VisualEffect = RenderableVfx;

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}

interface PickupEntity {
  id: number;
  kind: 'xp' | 'mana' | 'hp' | 'chest';
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  value: number;
  xpTier?: 1 | 2 | 3;
  isRngBonus?: boolean;
  magnetized: boolean;
  isBossChest?: boolean;
  life: number;
}

interface ShrineEntity {
  id: number;
  x: number;
  y: number;
  charge: number;
  chargeDuration: number;
  activated: boolean;
  pulsePhase: number;
  rite: RiskShrineRiteDef;
}

interface AfkHazardSigil {
  id: number;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
}

export interface SimulationCallbacks {
  onLevelUp: (
    cards: RolledSynergyCard[],
    freeRerolls: number,
    draftMode: LevelUpDraftMode,
    draftLevel: number,
  ) => void;
  onLootDropped: (item: BackpackItemInstance, isBossChest: boolean) => void;
  onExtractionReady: (wasMonsterBoss: boolean, isHalfwayPortal?: boolean) => void;
  onPlayerDied: (
    kills: number,
    xpEarned: number,
    damageBySkill: Record<string, number>,
    deathContext?: 'early_death' | 'boss_death' | 'encore_death' | 'standard',
  ) => void;
  onEnemyKilled: (archetype: EnemyArchetype, killerSkill?: CoreSkillId) => void;
  onCritLanded?: (count: number) => void;
  onTacticalEvent?: (event: 'shrine_cleared' | 'boost_cast' | 'boss_slain' | 'elite_slain') => void;
  onShrineBonusShards?: (shards: number, riteTitle: string) => void;
}

export class GameSimulation {
  private audio: AudioConductor;
  private callbacks: SimulationCallbacks;
  private currentLayout: HandcraftedLevelLayout = getLevelLayout(TRACK_CATALOG[0].trackId);

  private initialized = false;
  private track: TrackLevelDef = TRACK_CATALOG[0];
  private profile: PlayerProfile = {
    schemaVersion: 1,
    overallLevel: 1,
    overallXp: 0,
    skillPoints: 0,
    totalExtractedRuns: 0,
    totalKills: 0,
    selectedTrackIndex: 0,
    selectedRiskTier: 0,
    selectedActiveBoost: 'OverclockSurge',
    skillTreeRanks: {},
    equippedGrid: [],
    hubStash: [],
    lexiconKills: {},
    masterVolume: 0.85,
    musicVolume: 0.72,
    sfxVolume: 0.78,
    showDamageNumbers: true,
    screenShake: true,
  };
  private bagSnap: BackpackStatSnapshot = createEmptyBagSnapshot();
  private contractMods: ComputedContractModifiers = computeContractModifiers([]);
  private equippedItemCount = 0;
  private pickedSynergies: PickedSynergyRecord[] = [];

  // Player state
  private px = 0;
  private py = 0;
  private aimX = 1;
  private aimY = 0;
  private hp = 140;
  private maxHp = 140;
  private mp = 100;
  private maxMp = 100;
  private level = 1;
  private xp = 0;
  private xpToNext = 38;
  private pendingLevelUpQueue: number[] = [];
  private activeDraftLevel = 2;
  private lifeStealWindow = 0;
  private lifeStealHealed = 0;
  private totalRunXp = 0;
  private metaRunXp = 0;
  private astralHarvestCounter = 0;
  private undyingPulseUsedThisLoop = false;
  private kills = 0;
  private invulnTimer = 0;
  private playerHitFlash = 0;
  private walkPhase = 0;
  private heroFacingRight = true;
  private blueBotAngle = 0;
  private blueBotShotTimer = 0;

  // Input state
  private moveX = 0;
  private moveY = 0;

  // Run & Conductor state
  private loopNumber = 1;
  private songTime = 0;
  private songDuration = 98;
  private bossLockActive = false;
  private milestonesFired = new Set<string>();
  private spawnTimer = 0.8;
  private activeShrineWaveTimer = 0;
  private riskShrineBonusXp = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private fieldChestsDroppedThisLoop = 0;
  private encoreAmbushQueue: Array<{ prog: number; arch: EnemyArchetype; fired: boolean }> = [];
  private stationaryAnchorX = 0;
  private stationaryAnchorY = 0;
  private stationaryTimer = 0;
  private afkBarrageCooldown = 0;
  private afkHazards: AfkHazardSigil[] = [];

  // Combat & Skills state
  private starter: StarterRuneType = 'GlitchBolt';
  private lockedOutStarter: StarterRuneType = 'PhysicalStab';
  private unlockedSkills = new Set<CoreSkillId>();
  private skillSynergyCounts: Record<CoreSkillId, number> = {
    GlitchBolt: 0,
    VoidSpark: 0,
    EmberHex: 0,
    BlightOrb: 0,
    RiftPulse: 0,
    PhantomOrbit: 0,
    PhysicalStab: 0,
    RivetShot: 0,
    CableLash: 0,
  };
  private skillSynergyRarityCounts: Partial<Record<CoreSkillId, Partial<Record<RarityTier, number>>>> = {};
  private dualMythicSkillId: CoreSkillId | null = null;
  private skillMods: Record<
    CoreSkillId,
    {
      cdrPct: number;
      areaPct: number;
      critChance: number;
      critDamage: number;
      extraProj: number;
      pierce: number;
      bounces: number;
      siphonBonus: number;
      armorMelt: boolean;
      stunSec: number;
      slowSec: number;
      bleedDpsPct: number;
      executePct: number;
      explodeOnKill: boolean;
      splitOnHit: boolean;
      lifeSteal: number;
      echoNova: boolean;
      guaranteeCrit: boolean;
      wideArc: boolean;
      whirlwind: boolean;
      pullInward: boolean;
      soloLoop: boolean;
      extraBlades: number;
      spinSpeedPct: number;
      doubleCast: boolean;
      arcChain: number;
    }
  > = this.createInitialSkillMods();
  private skillTimers: Record<CoreSkillId, number> = {
    GlitchBolt: 0.2,
    VoidSpark: 0.8,
    EmberHex: 1.2,
    BlightOrb: 1.5,
    RiftPulse: 2.0,
    PhantomOrbit: 0,
    PhysicalStab: 0.2,
    RivetShot: 0.7,
    CableLash: 1.0,
  };
  private skillDamageBonus: Record<CoreSkillId, number> = {
    GlitchBolt: 1,
    VoidSpark: 1,
    EmberHex: 1,
    BlightOrb: 1,
    RiftPulse: 1,
    PhantomOrbit: 1,
    PhysicalStab: 1,
    RivetShot: 1,
    CableLash: 1,
  };
  private pickedFlags = new Set<string>();
  private extraStatBonuses = {
    maxHp: 0,
    maxMp: 0,
    mpRegen: 0,
    physAtk: 0,
    magicAtk: 0,
    attackSpeed: 0,
    moveSpeed: 0,
    critChance: 0,
    critDamage: 0,
  };
  private rivetShotCount = 0;
  private voidSparkExtraBounces = 0;
  private rivetExtraPierce = 0;
  private cableExtraReach = 0;
  private riftExtraRadius = 0;
  private orbitAngle = 0;
  private spectralNovaTimer = 6;
  private freeRerollsRemaining = 0;
  private unextractedCount = 0;

  // Active Boost state
  private equippedBoost: ActiveBoostKind = 'OverclockSurge';
  private boostCooldown = 0;
  private boostCooldownMax = 14;
  private overclockTimer = 0;
  private mythicOverdriveTimer = 0;
  private orbitalSawTimer = 0;
  private orbitalSawAngle = 0;
  private orbitalSawHitCd = new Map<number, number>();
  private holoCloneTimer = 0;
  private delayedCrimsonTimer = 0;
  private crimsonEchoTimer = 0;
  private crimsonEchoMult = 1;
  private crimsonEchoAng = 0;
  private overclockEchoTrail: Array<{
    x: number;
    y: number;
    facingRight: boolean;
    life: number;
    maxLife: number;
  }> = [];
  private overclockTrailAccum = 0;

  // Constellation Keystone, Tactical Abilities & 50% Halfway Extraction Portal runtime state
  private obsidianWard = 0;
  private momentumStacks = 0;
  private momentumMoveAccum = 0;
  private crimsonOverdriveTimer = 0;
  private orbitalResonanceTimer = 0;
  private spellbladeCharged = false;
  private reflexSurgeTimer = 0;
  private reflexSurgeCd = 0;
  private halfwayPortal = {
    active: false,
    x: 0,
    y: -11.5,
    charge: 0,
    cooldown: 0,
  };

  // Siphon tracker & Beat-Quantized Wave / Edge-Incursion Director
  private siphonSamples: Array<{ t: number; amt: number }> = [];
  private simTime = 0;
  private openingStage = 0;
  private openingTimer = 3.2;
  private firstPackTriggered = false;
  private directorMode: 'stream' | 'incursion' = 'stream';
  private directorModeTimer = 9.5;
  private lastBeatIndex = -1;
  private beatSpawnCounter = 0;
  private beatPulseStrength = 0;
  private triggeredSections = new Set<number>();
  private forceOwnedDraftOnActiveLevel = false;
  private pendingIncursionQueue: Array<{
    delay: number;
    x: number;
    y: number;
    hpBoost: number;
    arch: EnemyArchetype;
  }> = [];

  // Entities & Dynamic Crypt Map
  private nextId = 1;
  private boundaryPoints: Array<{ x: number; y: number }> = [];
  private maxCryptRadius = BASE_ARENA_RADIUS;
  private fogCells = new Map<string, FogCell>();
  private fogUpdateTimer = 0;
  private fogAmbushCooldown = 0;
  private combatLog: Array<{ id: number; text: string; color: string }> = [];
  private nextLogId = 1;

  private obstacles: CryptObstacle[] = [];
  private levelObstacles: LevelObstacleSpec[] = [];
  private bestiaryBonuses: BestiaryPassiveBonuses = {
    level: 1,
    maxLevel: 25,
    totalXp: 0,
    currentLevelXp: 0,
    nextLevelXp: 1,
    maxHpPct: 0,
    critChance: 0,
    bossDamagePct: 0,
    relicLuckPct: 0,
    unclaimedLevels: [],
  };
  private pendingCritCount = 0;
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private zones: GroundZone[] = [];
  private vfx: VisualEffect[] = [];
  private floatingTexts: FloatingText[] = [];
  private pickups: PickupEntity[] = [];
  private shrines: ShrineEntity[] = [];
  private damageBySkill: Record<string, number> = {};

  // Camera & Juice
  private camLookX = 0;
  private camLookY = 0;
  private shakeTimer = 0;
  private shakeMag = 0;
  private hitStopTimer = 0;
  private runActive = false;
  private ended = false;

  constructor(audio: AudioConductor, callbacks: SimulationCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
  }

  private createInitialSkillMods() {
    const empty = () => ({
      cdrPct: 0,
      areaPct: 0,
      critChance: 0,
      critDamage: 0,
      extraProj: 0,
      pierce: 0,
      bounces: 0,
      siphonBonus: 0,
      armorMelt: false,
      stunSec: 0,
      slowSec: 0,
      bleedDpsPct: 0,
      executePct: 0,
      explodeOnKill: false,
      splitOnHit: false,
      lifeSteal: 0,
      echoNova: false,
      guaranteeCrit: false,
      wideArc: false,
      whirlwind: false,
      pullInward: false,
      soloLoop: false,
      extraBlades: 0,
      spinSpeedPct: 0,
      doubleCast: false,
      arcChain: 0,
    });
    return {
      GlitchBolt: empty(),
      VoidSpark: empty(),
      EmberHex: empty(),
      BlightOrb: empty(),
      RiftPulse: empty(),
      PhantomOrbit: empty(),
      PhysicalStab: empty(),
      RivetShot: empty(),
      CableLash: empty(),
    };
  }

  public isReady(): boolean {
    return this.initialized;
  }

  private hasTacticalAbility(id: TacticalAbilityId): boolean {
    return isTacticalAbilityUnlocked(this.profile, id);
  }

  startRun(
    track: TrackLevelDef,
    profile: PlayerProfile,
    bagSnap: BackpackStatSnapshot,
    starter: StarterRuneType,
    equippedItemCount = profile.equippedGrid.length,
  ): void {
    this.initialized = true;
    this.track = track;
    this.profile = profile;
    this.bagSnap = bagSnap;
    this.contractMods = computeContractModifiers(profile.activeRiskContracts);
    this.equippedItemCount = equippedItemCount;
    this.starter = starter;
    this.lockedOutStarter = starter === 'GlitchBolt' ? 'PhysicalStab' : 'GlitchBolt';
    this.equippedBoost = profile.selectedActiveBoost;

    // Stream ONLY the combat sprites, VFX & bespoke painted-ink arena illustration needed for this track
    preloadTrackUnitSprites(track.trackId);
    preloadCombatVfx();
    this.currentLayout = getLevelLayout(track.trackId);
    preparePaintedArena(this.currentLayout);

    this.obsidianWard = 0;
    this.momentumStacks = 0;
    this.momentumMoveAccum = 0;
    this.crimsonOverdriveTimer = 0;
    this.orbitalResonanceTimer = 0;
    this.spellbladeCharged = false;
    this.reflexSurgeTimer = 0;
    this.reflexSurgeCd = 0;
    this.orbitalSawHitCd.clear();
    this.crimsonEchoTimer = 0;
    this.overclockEchoTrail = [];
    this.overclockTrailAccum = 0;
    const spawnPt = this.currentLayout.spawnPoint;
    const arch = this.currentLayout.extractionArch;
    this.halfwayPortal = {
      active: false,
      x: arch.triggerX,
      y: arch.triggerY,
      charge: 0,
      cooldown: 0,
    };

    this.px = spawnPt.x;
    this.py = spawnPt.y;
    this.aimX = 1;
    this.aimY = 0;
    this.level = 1;
    this.xp = 0;
    this.songTime = 0;
    this.songDuration = track.durationSec;
    this.xpToNext = this.xpRequiredForLevel(1);
    this.pendingLevelUpQueue = [];
    this.activeDraftLevel = 2;
    this.forceOwnedDraftOnActiveLevel = false;
    this.lifeStealWindow = 0;
    this.lifeStealHealed = 0;
    this.totalRunXp = 0;
    this.metaRunXp = 0;
    this.astralHarvestCounter = 0;
    this.undyingPulseUsedThisLoop = false;
    this.kills = 0;
    this.loopNumber = 1;
    this.bossLockActive = false;
    this.milestonesFired.clear();
    this.triggeredSections.clear();
    this.lastBeatIndex = -1;
    this.beatSpawnCounter = 0;
    this.beatPulseStrength = 0;
    this.spawnTimer = 1.6;
    this.openingStage = 0;
    this.openingTimer = 3.2;
    this.firstPackTriggered = false;
    this.directorMode = 'stream';
    this.directorModeTimer = 9.5;
    this.pendingIncursionQueue = [];
    this.activeShrineWaveTimer = 0;
    this.riskShrineBonusXp = 0;
    this.invulnTimer = 0.5;
    this.playerHitFlash = 0;
    this.simTime = 0;
    this.unextractedCount = 0;
    this.ended = false;
    this.runActive = true;

    this.unlockedSkills.clear();
    this.unlockedSkills.add(starter);
    this.skillSynergyCounts = {
      GlitchBolt: 0,
      VoidSpark: 0,
      EmberHex: 0,
      BlightOrb: 0,
      RiftPulse: 0,
      PhantomOrbit: 0,
      PhysicalStab: 0,
      RivetShot: 0,
      CableLash: 0,
    };
    this.skillSynergyRarityCounts = {};
    this.dualMythicSkillId = null;
    this.fieldChestsDroppedThisLoop = 0;
    this.encoreAmbushQueue = [];
    this.stationaryAnchorX = 0;
    this.stationaryAnchorY = 0;
    this.stationaryTimer = 0;
    this.afkBarrageCooldown = 0;
    this.afkHazards = [];
    this.skillMods = this.createInitialSkillMods();
    this.pickedFlags.clear();
    this.pickedSynergies = [];
    this.damageBySkill = {};
    this.extraStatBonuses = {
      maxHp: 0,
      maxMp: 0,
      mpRegen: 0,
      physAtk: 0,
      magicAtk: 0,
      attackSpeed: 0,
      moveSpeed: 0,
      critChance: 0,
      critDamage: 0,
    };
    this.skillDamageBonus = {
      GlitchBolt: 1,
      VoidSpark: 1,
      EmberHex: 1,
      BlightOrb: 1,
      RiftPulse: 1,
      PhantomOrbit: 1,
      PhysicalStab: 1,
      RivetShot: 1,
      CableLash: 1,
    };
    this.voidSparkExtraBounces = 0;
    this.rivetExtraPierce = 0;
    this.cableExtraReach = 0;
    this.riftExtraRadius = 0;
    this.rivetShotCount = 0;

    this.freeRerollsRemaining = 1 + (profile.skillTreeRanks['tactical_rerolls'] ?? 0);
    this.boostCooldown = 0;
    this.overclockTimer = 0;
    this.mythicOverdriveTimer = 0;
    this.orbitalSawTimer = 0;
    this.holoCloneTimer = 0;
    this.delayedCrimsonTimer = 0;
    this.siphonSamples = [];

    this.enemies = [];
    this.projectiles = [];
    this.zones = [];
    this.vfx = [];
    this.floatingTexts = [];
    this.heroFacingRight = true;
    this.pickups = [];
    this.shrines = [];
    this.combatLog = [];
    this.fogUpdateTimer = 0;
    this.fogAmbushCooldown = 4;
    this.pendingCritCount = 0;
    this.camLookX = 0;
    this.camLookY = 0;
    this.bestiaryBonuses = computeBestiaryProgress(profile);

    this.loadHandcraftedLevel();
    this.initFogGrid();
    this.updateFogOfWar(0.3);
    this.scatterExplorationChests();
    this.recomputeVitals(true);
    this.showBanner(track.startBanner, 4.2);
    this.pushCombatLog(`Entered ${this.currentLayout.arenaName} — ${track.displayName}`, '#C084FC');

    this.audio.setVolumes(profile.masterVolume, profile.musicVolume, profile.sfxVolume);
    this.audio.startTrack(track);

    // Phased opening ramp: begin gently with 1 lone scout, then 2, 3, 3-4, then first pack at Lv 2
    this.spawnStandardEnemy(7.6);
  }

  updateBackpackSnapshot(
    snap: BackpackStatSnapshot,
    unextractedCount: number,
    equippedItemCount?: number,
  ): void {
    this.bagSnap = snap;
    this.unextractedCount = unextractedCount;
    if (equippedItemCount !== undefined) {
      this.equippedItemCount = equippedItemCount;
    }
    if (this.runActive) {
      this.recomputeVitals(false);
    }
  }

  setUnextractedCount(count: number): void {
    this.unextractedCount = count;
  }

  setMoveVector(x: number, y: number): void {
    const len = Math.hypot(x, y);
    if (len > 1) {
      this.moveX = x / len;
      this.moveY = y / len;
    } else {
      this.moveX = x;
      this.moveY = y;
    }
  }

  startEncoreLoop2(): void {
    const completedLoop = this.loopNumber;
    this.loopNumber += 1;
    this.milestonesFired.clear();
    this.triggeredSections.clear();
    this.lastBeatIndex = -1;
    this.beatSpawnCounter = 0;
    this.bossLockActive = false;
    this.songTime = 0;
    this.firstPackTriggered = true;
    this.undyingPulseUsedThisLoop = false;
    this.fieldChestsDroppedThisLoop = 0;
    this.stationaryTimer = 0;
    this.afkHazards = [];
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.42);
    this.mp = this.maxMp;

    // Award guaranteed Encore Completion Bonus Relic when pushing past Loop 1!
    const luckRank =
      this.getSkillTreeRank('drop_luck') +
      (this.hasKeystone('ks_rift_harvester') ? 2 : 0) +
      this.bestiaryBonuses.relicLuckPct / 8 +
      this.contractMods.dropLuckBonus / 12;
    const encoreBonusRelic = rollGlitchRelicDrop(
      this.profile.selectedRiskTier,
      luckRank + completedLoop * 0.8,
      true,
      this.loopNumber,
      undefined,
      this.profile.unlockedRewardItems ?? [],
      this.profile.overallLevel,
    );
    this.callbacks.onLootDropped(encoreBonusRelic, true);
    this.pushCombatLog(
      `Encore Loop ${completedLoop} Cleared — Bonus iLv ${getItemLevel(encoreBonusRelic)} Boss Relic awarded!`,
      '#FBBF24',
    );

    // On Encore Loop 3+, schedule 1–2 randomized mid-song Mini-Boss / Archive Boss ambushes!
    this.encoreAmbushQueue = [];
    if (this.loopNumber >= 3) {
      const pool: EnemyArchetype[] = [this.track.miniBoss, this.track.mainBoss];
      const firstArch = pool[Math.floor(Math.random() * pool.length)];
      this.encoreAmbushQueue.push({
        prog: 0.32 + Math.random() * 0.08,
        arch: firstArch,
        fired: false,
      });
      if (this.loopNumber >= 4 || Math.random() < 0.55) {
        const secondArch = firstArch === this.track.miniBoss ? this.track.mainBoss : this.track.miniBoss;
        this.encoreAmbushQueue.push({
          prog: 0.64 + Math.random() * 0.08,
          arch: secondArch,
          fired: false,
        });
      }
    }

    this.audio.restartForEncore();
    this.showBanner(
      this.loopNumber >= 3
        ? `ENCORE LOOP ${this.loopNumber} — ROGUE BOSS AMBUSHES ACTIVE!`
        : `ENCORE LOOP ${this.loopNumber} — ESCALATED THREAT!`,
      4.2,
    );
    this.audio.playSfx('boss');
    this.spawnElitePack(false);
  }

  stopRun(): void {
    this.runActive = false;
    this.initialized = false;
    this.audio.stopTrack();
    disposePaintedArenaAssets();
  }

  private pushCombatLog(text: string, color = '#CBD5E1'): void {
    this.combatLog.unshift({ id: this.nextLogId++, text, color });
    if (this.combatLog.length > 8) {
      this.combatLog.length = 8;
    }
  }

  private xpRequiredForLevel(lv: number): number {
    // Level 1 -> Level 2 takes exactly 4 small XP orbs (1 XP each) or 1 large XP pot (5 XP)
    if (lv <= 1) return 4;
    // Song-paced progression anchored to 1 / 3 / 5 XP enemy tiers so the Mini-Boss (~49%) is fair & killable
    const trackPace = Math.max(0.82, Math.min(1.55, this.songDuration / 115));
    return Math.round((8 + (lv - 1) * 10 + Math.pow(lv - 1, 1.48) * 3.6) * trackPace);
  }

  public hasPendingLevelUps(): boolean {
    return this.pendingLevelUpQueue.length > 0;
  }

  public consumeNextLevelUp(): {
    cards: RolledSynergyCard[];
    rerolls: number;
    draftMode: LevelUpDraftMode;
    draftLevel: number;
  } | null {
    if (this.pendingLevelUpQueue.length === 0) return null;
    const draftLevel = this.pendingLevelUpQueue.shift()!;
    this.activeDraftLevel = draftLevel;
    this.forceOwnedDraftOnActiveLevel = false;
    const roll = this.rollSynergyOptions(draftLevel, false);
    return {
      cards: roll.cards,
      rerolls: this.freeRerollsRemaining,
      draftMode: roll.draftMode,
      draftLevel,
    };
  }

  private flushCritCounter(): void {
    if (this.pendingCritCount > 0) {
      const count = this.pendingCritCount;
      this.pendingCritCount = 0;
      this.callbacks.onCritLanded?.(count);
    }
  }

  private loadHandcraftedLevel(): void {
    const layout = this.currentLayout;
    this.boundaryPoints = layout.boundaryPolygon.map((pt) => ({ x: pt.x, y: pt.y }));
    this.maxCryptRadius = layout.maxRadius;
    this.levelObstacles = layout.obstacles ?? [];
    this.obstacles = [];
  }

  private getBoundaryRadiusAtAngle(theta: number): number {
    return getPolygonRadiusAtAngle(theta, this.boundaryPoints);
  }

  private resolveAllSolidGeometry(
    x: number,
    y: number,
    entityRadius: number,
    wallMargin: number,
  ): { x: number; y: number } {
    const northExtra = this.currentLayout.renderMode === 'painted_clifftop' ? 0.0 : 0.28;
    let pos: { x: number; y: number } = resolvePolygonBoundaryCollision(
      x,
      y,
      wallMargin,
      this.boundaryPoints,
      northExtra,
    );
    for (let iter = 0; iter < 3; iter += 1) {
      let pushed = false;
      if (this.levelObstacles.length > 0) {
        const obRes = resolveObstacleCollision(pos.x, pos.y, entityRadius, this.levelObstacles);
        if (obRes.collided) {
          pos = { x: obRes.x, y: obRes.y };
          pushed = true;
        }
      }
      pos = resolvePolygonBoundaryCollision(
        pos.x,
        pos.y,
        wallMargin,
        this.boundaryPoints,
        northExtra,
      );
      if (!pushed) break;
    }
    return pos;
  }

  private clampToCrypt(x: number, y: number, margin = 1.0): { x: number; y: number } {
    return resolvePolygonBoundaryCollision(x, y, margin, this.boundaryPoints);
  }

  private clampInsideArena(x: number, y: number, margin = 1.0): { x: number; y: number } {
    return resolvePolygonBoundaryCollision(x, y, margin, this.boundaryPoints);
  }

  private findClearPosition(x: number, y: number, radius = 0.65, margin = 1.25): { x: number; y: number } {
    let pos = this.resolveAllSolidGeometry(x, y, radius + 0.3, margin);
    if (!isPointInsidePolygon(pos.x, pos.y, this.boundaryPoints)) {
      // Fall back to nearest chamber room center if the target coordinate landed outside a concave wing
      const rooms = this.currentLayout.rooms;
      const nearest = rooms.length > 0 ? findNearestRoom(x, y, rooms) : null;
      if (nearest) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.min(nearest.safeRadius * 0.48, 3.2);
        pos = this.resolveAllSolidGeometry(
          nearest.cx + Math.cos(ang) * r,
          nearest.cy + Math.sin(ang) * r,
          radius + 0.3,
          margin,
        );
      } else {
        pos = { x: 0, y: 0 };
      }
    }
    return pos;
  }

  private isInsideCrypt(x: number, y: number, margin = 1.1): boolean {
    if (!isPointInsidePolygon(x, y, this.boundaryPoints)) return false;
    if (margin <= 0.05) return true;
    return !resolvePolygonBoundaryCollision(x, y, margin, this.boundaryPoints).collided;
  }

  private initFogGrid(): void {
    this.fogCells.clear();
    const limit = Math.ceil(this.maxCryptRadius / FOG_CELL_SIZE);
    for (let gx = -limit; gx <= limit; gx += 1) {
      for (let gy = -limit; gy <= limit; gy += 1) {
        const cx = gx * FOG_CELL_SIZE;
        const cy = gy * FOG_CELL_SIZE;
        if (!this.isInsideCrypt(cx, cy, 0.5)) continue;
        const key = `${gx},${gy}`;
        this.fogCells.set(key, {
          key,
          cx,
          cy,
          state: 'unexplored',
          lastSeenTime: -999,
          shiftedCount: 0,
        });
      }
    }
  }

  private updateFogOfWar(dt: number): void {
    if (this.fogAmbushCooldown > 0) this.fogAmbushCooldown -= dt;
    this.fogUpdateTimer -= dt;
    if (this.fogUpdateTimer > 0) return;
    this.fogUpdateTimer = 0.24;

    for (const cell of this.fogCells.values()) {
      const dist = Math.hypot(cell.cx - this.px, cell.cy - this.py);
      if (dist <= VISION_RADIUS) {
        const wasUnexplored = cell.state === 'unexplored';
        cell.state = 'visible';
        cell.lastSeenTime = this.simTime;

        // Discovering unexplored corners in the unknown can reveal ambush packs or hidden caches
        if (wasUnexplored && Math.hypot(cell.cx, cell.cy) > 10.5 && this.fogAmbushCooldown <= 0) {
          const roll = Math.random();
          if (roll < 0.08 && this.enemies.length < 44) {
            this.fogAmbushCooldown = 9.5;
            const roster = this.track.standardRoster;
            for (let k = 0; k < 3; k += 1) {
              const a = (k / 3) * Math.PI * 2;
              const p = this.clampToCrypt(cell.cx + Math.cos(a) * 1.4, cell.cy + Math.sin(a) * 1.4, 1.6);
              this.createEnemy(roster[k % roster.length], p.x, p.y, false, false, 1.25);
            }
            this.pushCombatLog('Ambush pack emerged from the fog!', '#FB7185');
          } else if (roll > 0.965) {
            this.fogAmbushCooldown = 12;
            this.pickups.push({
              id: this.nextId++,
              kind: 'chest',
              x: cell.cx,
              y: cell.cy,
              value: 1,
              magnetized: false,
              isBossChest: false,
              life: 160,
            });
            this.pushCombatLog('Hidden relic chest revealed in the mist!', '#FBBF24');
          }
        }
      } else if (cell.state === 'visible') {
        // Fog returns behind the survivor as they move away
        cell.state = 'shrouded';
      } else if (
        cell.state === 'shrouded' &&
        dist > VISION_RADIUS + 4.5 &&
        this.simTime - cell.lastSeenTime >= 18 &&
        cell.shiftedCount < 2
      ) {
        // Minor topography shifts softly beneath returning fog (never altering major walls or map perimeter!)
        cell.shiftedCount += 1;
        cell.lastSeenTime = this.simTime;
        this.shiftMinorTopographyNear(cell.cx, cell.cy);
      }
    }
  }

  private shiftMinorTopographyNear(cx: number, cy: number): void {
    // Pillars stay architectural and fixed; only allow occasional fog scouts to slip into shrouded zones
    if (Math.random() < 0.22 && this.enemies.length < 44) {
      const roster = this.track.standardRoster;
      const arch = roster[Math.floor(Math.random() * roster.length)];
      this.createEnemy(arch, cx, cy, false, false, 1.12);
    }
  }

  private scatterExplorationChests(): void {
    // Tightened loot economy: seed at most 1 hidden exploration chest alcove per run
    // so gear progression is anchored to Bosses, Risk Shrines, and Encore pushes.
    const alcoves = this.currentLayout.chestAlcoves;
    if (!alcoves || alcoves.length === 0) return;
    const spot = alcoves[Math.floor(Math.random() * alcoves.length)];
    const pos = this.findClearPosition(spot.x, spot.y, 0.7, 2.2);
    this.pickups.push({
      id: this.nextId++,
      kind: 'chest',
      x: pos.x,
      y: pos.y,
      value: 1,
      magnetized: false,
      isBossChest: false,
      life: 999,
    });
  }

  private getSkillTreeRank(id: string): number {
    return this.profile.skillTreeRanks[id] ?? 0;
  }

  private hasMythic(power: MythicPowerId): boolean {
    if (!this.bagSnap.activeMythicPowers.includes(power)) return false;
    const meta = MYTHIC_POWERS[power];
    return isMythicPowerActiveForSkills(meta.targetSkill, this.unlockedSkills).active;
  }

  private hasAnyBleedSource(): boolean {
    for (const sk of this.unlockedSkills) {
      if (this.skillMods[sk].bleedDpsPct > 0) return true;
    }
    if (
      this.getSkillTreeRank('ks_venom_edge') > 0 &&
      evaluateKeystoneEligibility('ks_venom_edge', this.unlockedSkills).active
    ) {
      return true;
    }
    if (this.hasMythic('ExecutionerRail')) return true;
    return false;
  }

  private recomputeVitals(fillFull: boolean): void {
    const prevMaxHp = this.maxHp;
    const prevMaxMp = this.maxMp;
    const rawMaxHp =
      135 +
      this.getSkillTreeRank('max_hp') * 20 +
      this.getSkillTreeRank('swift_guard') * 12 +
      this.bagSnap.maxHp +
      this.extraStatBonuses.maxHp +
      (this.level - 1) * 7;
    this.maxHp = Math.round(rawMaxHp * (1 + this.bestiaryBonuses.maxHpPct / 100));
    this.maxMp =
      100 +
      this.getSkillTreeRank('max_mp') * 18 +
      this.bagSnap.maxMp +
      this.extraStatBonuses.maxMp +
      (this.level - 1) * 4;

    if (fillFull) {
      this.hp = this.maxHp;
      this.mp = this.maxMp;
    } else {
      if (this.maxHp > prevMaxHp) this.hp += this.maxHp - prevMaxHp;
      if (this.maxMp > prevMaxMp) this.mp += this.maxMp - prevMaxMp;
      this.hp = Math.min(this.hp, this.maxHp);
      this.mp = Math.min(this.mp, this.maxMp);
    }

    this.boostCooldownMax = this.computeBoostCooldown();
  }

  private hasKeystone(id: string): boolean {
    if (this.getSkillTreeRank(id) <= 0) return false;
    return evaluateKeystoneEligibility(
      id,
      this.unlockedSkills,
      id === 'ks_sanguine_pyre' ? this.hasAnyBleedSource() : false,
    ).active;
  }

  private hasTwinEquilibriumActive(): boolean {
    return this.hasKeystone('ks_twin_equilibrium');
  }

  private getKeystoneAtkMult(): number {
    const resMult = this.hasKeystone('ks_relic_resonator')
      ? 1 + this.bagSnap.activeAdjacencyLinks * 0.03
      : 1;
    const twinMult = this.hasTwinEquilibriumActive() ? 1.16 : 1;
    return resMult * twinMult;
  }

  private consumeSpellbladeMult(): number {
    if (!this.spellbladeCharged) return 1;
    this.spellbladeCharged = false;
    return 1.18;
  }

  private buildSkillVfxTags(
    skillId: CoreSkillId,
    extra?: Partial<AttackVisualTags>,
  ): AttackVisualTags {
    const mod = this.skillMods[skillId];
    return {
      cryo: mod.slowSec > 0,
      corrosive: mod.armorMelt,
      bleed: mod.bleedDpsPct > 0,
      molten:
        skillId === 'EmberHex' ||
        (skillId === 'BlightOrb' && this.pickedFlags.has('combo_blight_ignition')),
      wideArc: mod.wideArc,
      whirlwind: mod.whirlwind,
      singularity:
        mod.pullInward ||
        (skillId === 'RiftPulse' && this.hasMythic('EventHorizon')),
      split: mod.splitOnHit,
      echoNova: mod.echoNova,
      mythicCapstone: mod.guaranteeCrit,
      glitchCascade: skillId === 'GlitchBolt' && this.hasKeystone('ks_glitch_cascade'),
      arcRail: skillId === 'RivetShot' && this.hasKeystone('ks_arc_rail'),
      venomEdge:
        (skillId === 'PhysicalStab' || skillId === 'CableLash' || skillId === 'RivetShot') &&
        this.hasKeystone('ks_venom_edge'),
      sanguinePyre: skillId === 'EmberHex' && this.hasKeystone('ks_sanguine_pyre'),
      kineticCleave:
        (skillId === 'PhysicalStab' || skillId === 'CableLash') &&
        this.hasKeystone('ks_kinetic_cleave'),
      orbitalResonance:
        (skillId === 'PhantomOrbit' || skillId === 'RiftPulse') &&
        (this.orbitalResonanceTimer > 0 || this.hasKeystone('ks_orbital_resonance')),
      spellblade: this.spellbladeCharged && this.hasKeystone('ks_spellblade_conduit'),
      crimsonOverdrive: this.crimsonOverdriveTimer > 0,
      ...extra,
    };
  }

  private getPhysAtk(): number {
    const raw =
      12 +
      this.getSkillTreeRank('phys_atk') * 2.2 +
      this.bagSnap.physAtk +
      this.extraStatBonuses.physAtk +
      (this.level - 1) * 1.35;
    return raw * this.getKeystoneAtkMult();
  }

  private getMagicAtk(): number {
    const raw =
      12 +
      this.getSkillTreeRank('magic_atk') * 2.5 +
      this.bagSnap.magicAtk +
      this.extraStatBonuses.magicAtk +
      (this.level - 1) * 1.45;
    return raw * this.getKeystoneAtkMult();
  }

  private getCritChance(skillId?: CoreSkillId): number {
    let base =
      10 +
      this.getSkillTreeRank('phys_crit') * 2.5 +
      this.bagSnap.critChance +
      this.extraStatBonuses.critChance +
      this.bestiaryBonuses.critChance;
    if (skillId) {
      base += this.skillMods[skillId].critChance;
      if (skillId === 'GlitchBolt') base += this.getSkillTreeRank('spec_glitch_bolt') * 3.5;
      if (skillId === 'RivetShot') base += this.getSkillTreeRank('spec_rivet_shot') * 4;
    }
    if (this.crimsonOverdriveTimer > 0) base += 25;
    if (this.overclockTimer > 0) base += this.pickedFlags.has('ab_overclock_common') ? 42 : 28;
    if (this.overclockTimer > 0 && this.pickedFlags.has('ab_overclock_mythic')) base = 100;
    return Math.min(100, base);
  }

  private getCritMult(skillId?: CoreSkillId): number {
    const bonus = skillId ? this.skillMods[skillId].critDamage : 0;
    const bonusCritDmgPct =
      this.getSkillTreeRank('phys_crit') * 5 +
      this.bagSnap.critDamage +
      this.extraStatBonuses.critDamage +
      bonus;
    const hasGuaranteedCritCapstone = Boolean(skillId && this.skillMods[skillId].guaranteeCrit);
    return computeEffectiveCritMultiplier(bonusCritDmgPct, hasGuaranteedCritCapstone);
  }

  private getAttackSpeedMult(): number {
    const ksSpd =
      this.getSkillTreeRank('phys_haste') * 4.5 +
      (this.hasKeystone('ks_relic_resonator') ? this.bagSnap.activeAdjacencyLinks * 2 : 0) +
      (this.hasTwinEquilibriumActive() ? 10 : 0);
    let mult = 1 + (this.bagSnap.attackSpeed + this.extraStatBonuses.attackSpeed + ksSpd) / 100;
    if (this.overclockTimer > 0) {
      mult *= this.pickedFlags.has('ab_overclock_rare') ? 1.82 : 1.45;
    }
    if (this.mythicOverdriveTimer > 0) mult *= 1.32;
    return mult;
  }

  private getAreaScale(skillId?: CoreSkillId): number {
    let bonus = this.getSkillTreeRank('magic_area') * 6 + (skillId ? this.skillMods[skillId].areaPct : 0);
    if (skillId === 'EmberHex') bonus += this.getSkillTreeRank('spec_ember_hex') * 8;
    if (skillId === 'BlightOrb') bonus += this.getSkillTreeRank('spec_blight_orb') * 8;
    if (skillId === 'PhantomOrbit') bonus += this.getSkillTreeRank('spec_phantom_orbit') * 10;
    if (skillId === 'PhysicalStab') bonus += this.getSkillTreeRank('spec_physical_stab') * 8;
    if (skillId === 'CableLash') bonus += this.getSkillTreeRank('spec_cable_lash') * 10;
    return 1 + (this.bagSnap.areaScale + bonus) / 100;
  }

  private getSkillCooldown(skillId: CoreSkillId): number {
    const base = CORE_SKILLS[skillId].baseCooldown;
    let specCdr = 0;
    if (skillId === 'VoidSpark') specCdr = this.getSkillTreeRank('spec_void_spark') * 6;
    if (skillId === 'RiftPulse') specCdr = this.getSkillTreeRank('spec_rift_pulse') * 6;
    const cdr = Math.min(58, this.skillMods[skillId].cdrPct + specCdr);
    return Math.max(0.16, base * (1 - cdr / 100));
  }

  private getSkillLevelMult(skillId: CoreSkillId): number {
    if (!this.unlockedSkills.has(skillId)) return 1;
    const lv = this.bagSnap.skillBonuses[skillId] ?? 0;
    const specId = SKILL_SPEC_NODE_BY_SKILL[skillId];
    const specRank = specId ? this.getSkillTreeRank(specId) : 0;
    const specPerRank = skillId === 'GlitchBolt' || skillId === 'VoidSpark' ? 0.12 : 0.14;
    const resonanceMult = 1 + (this.bagSnap.resonanceSynergyPct ?? 0) / 100;
    return (1 + lv * 0.14) * (1 + specRank * specPerRank) * this.skillDamageBonus[skillId] * resonanceMult;
  }

  private getBoostPowerMult(): number {
    return 1 + this.bagSnap.boostPower / 100;
  }

  private computeBoostMpCost(): number {
    const base = ACTIVE_BOOSTS[this.equippedBoost].mpCost;
    let cost = base;
    if (this.pickedFlags.has(`mastery_${this.getMasterySuffix()}`)) cost *= 0.75;
    if (this.equippedBoost === 'AcidMist' && this.pickedFlags.has('ab_acid_uncommon')) cost -= 5;
    if (this.equippedBoost === 'FeedShard' && this.pickedFlags.has('ab_shard_uncommon')) cost -= 6;
    if (this.equippedBoost === 'OverclockSurge' && this.pickedFlags.has('ab_overclock_uncommon')) cost -= 6;
    return Math.max(12, Math.round(cost));
  }

  private computeBoostCooldown(): number {
    let cd = ACTIVE_BOOSTS[this.equippedBoost].cooldown;
    if (this.pickedFlags.has(`mastery_${this.getMasterySuffix()}`)) cd *= 0.75;
    if (this.equippedBoost === 'CrimsonBolt' && this.pickedFlags.has('ab_crimson_uncommon')) cd -= 1.0;
    if (this.equippedBoost === 'GlitchArc' && this.pickedFlags.has('ab_arc_uncommon')) cd -= 1.2;
    if (this.equippedBoost === 'OrbitalSaw' && this.pickedFlags.has('ab_saw_uncommon')) cd -= 1.2;
    if (this.equippedBoost === 'FeedShard' && this.pickedFlags.has('ab_shard_uncommon')) cd -= 1.5;
    if (this.equippedBoost === 'OverclockSurge' && this.pickedFlags.has('ab_overclock_uncommon')) cd -= 2.0;
    const totalCdr = Math.min(50, this.bagSnap.cooldownReduction + this.getSkillTreeRank('synergy_fortune') * 4);
    cd *= 1 - totalCdr / 100;
    return Math.max(3.5, Number(cd.toFixed(1)));
  }

  private getMasterySuffix(): string {
    switch (this.equippedBoost) {
      case 'CrimsonBolt': return 'crimson_storm';
      case 'GlitchArc': return 'glitch_surge';
      case 'OrbitalSaw': return 'saw_overdrive';
      case 'AcidMist': return 'acid_deluge';
      case 'FeedShard': return 'shard_execution';
      case 'OverclockSurge': return 'overclock_eternal';
    }
  }

  private showBanner(text: string, duration = 3.2): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private triggerShake(mag: number, duration = 0.2): void {
    if (!this.profile.screenShake) return;
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private addSiphon(amount: number): void {
    if (amount <= 0) return;
    const prevMp = this.mp;
    this.mp = Math.min(this.maxMp, this.mp + amount);
    // Keystone: Aegis Siphon converts high-MP siphon overflow into an Obsidian Ward shield
    if (this.hasKeystone('ks_aegis_siphon') && prevMp >= this.maxMp * 0.85) {
      const cap = this.maxHp * 0.25;
      this.obsidianWard = Math.min(cap, this.obsidianWard + amount * 1.4);
    }
    this.siphonSamples.push({ t: this.simTime, amt: amount });
  }

  public deferHalfwayPortal(): void {
    this.halfwayPortal.charge = 0;
    this.halfwayPortal.cooldown = 3.5;
  }

  private getRecentSiphonRate(): number {
    const cutoff = this.simTime - 2.5;
    while (this.siphonSamples.length > 0 && this.siphonSamples[0].t < cutoff) {
      this.siphonSamples.shift();
    }
    const sum = this.siphonSamples.reduce((a, b) => a + b.amt, 0);
    return sum / 2.5;
  }

  // === SYNERGY APPLICATION ===
  applySynergyCard(card: RolledSynergyCard): void {
    this.forceOwnedDraftOnActiveLevel = false;
    const id = card.def.id;
    const s = card.scale;

    // Snapshot currently active Keystones & Mythics to detect newly awakened effects
    const prevActiveKeystones = new Set(
      SKILL_TREE_NODES.filter((n) => n.tier === 'keystone' && this.hasKeystone(n.id)).map((n) => n.id),
    );
    const prevActiveMythics = new Set(
      this.bagSnap.activeMythicPowers.filter((p) => this.hasMythic(p)),
    );

    if (!card.def.repeatable) this.pickedFlags.add(id);

    const targetSkill =
      card.def.requiresSkill ??
      (card.def.isSkillUnlock ? (card.def.skillTag as CoreSkillId) : undefined);

    const existing = this.pickedSynergies.find((p) => p.id === id);
    if (existing) {
      existing.count += 1;
      existing.rarity = card.rarity;
      existing.description = card.displayDescription;
    } else {
      this.pickedSynergies.unshift({
        id,
        title: card.displayTitle,
        description: card.displayDescription,
        rarity: card.rarity,
        category: card.def.category,
        skillId: targetSkill,
        count: 1,
      });
    }

    const emitAwakeningLogs = () => {
      for (const n of SKILL_TREE_NODES) {
        if (n.tier === 'keystone' && !prevActiveKeystones.has(n.id) && this.hasKeystone(n.id)) {
          this.pushCombatLog(`Keystone Awakened: ${n.title}`, '#FBBF24');
        }
      }
      for (const p of this.bagSnap.activeMythicPowers) {
        if (!prevActiveMythics.has(p) && this.hasMythic(p)) {
          this.pushCombatLog(`Mythic Awakened: ${MYTHIC_POWERS[p].name}`, '#FF4D94');
        }
      }
    };

    // Unlock non-starter skills up to MAX_ACTIVE_SKILLS (5), never unlocking lockedOutStarter
    if (card.def.isSkillUnlock && card.def.skillTag) {
      const sk = card.def.skillTag as CoreSkillId;
      if (sk !== this.lockedOutStarter && this.unlockedSkills.size < MAX_ACTIVE_SKILLS) {
        this.unlockedSkills.add(sk);
        this.pushCombatLog(`Unlocked ${CORE_SKILLS[sk].name} (${this.unlockedSkills.size}/${MAX_ACTIVE_SKILLS})`, CORE_SKILLS[sk].color);
      }
      emitAwakeningLogs();
      this.recomputeVitals(false);
      return;
    }

    // Modular per-skill synergy application (strictly gated to owned skills + per-rarity caps)
    if (card.def.requiresSkill && card.def.category !== 'Combo') {
      const sk = card.def.requiresSkill;
      if (this.unlockedSkills.has(sk)) {
        const nextCount = (this.skillSynergyCounts[sk] ?? 0) + 1;
        this.skillSynergyCounts[sk] = nextCount;
        const rarityMap = this.skillSynergyRarityCounts[sk] ?? {};
        const nextRarityCount = (rarityMap[card.rarity] ?? 0) + 1;
        rarityMap[card.rarity] = nextRarityCount;
        this.skillSynergyRarityCounts[sk] = rarityMap;
        if (
          card.rarity === 'Mythic' &&
          nextRarityCount >= 2 &&
          this.hasKeystone('ks_twin_mythic_conduit') &&
          !this.dualMythicSkillId
        ) {
          this.dualMythicSkillId = sk;
          this.pushCombatLog(
            `Twin Mythic Conduit bound to ${CORE_SKILLS[sk].name} (2/2 Mythic)!`,
            '#FF4D94',
          );
        }
        // Gentle diminishing returns past 5 synergies on a single skill so scaling stays engaging, never trivial
        const dr = nextCount <= 5 ? 1.0 : 0.65;
        const eff = card.def.synergyEffect;
        if (eff) {
          const m = this.skillMods[sk];
          if (eff.dmgPct) this.skillDamageBonus[sk] += (eff.dmgPct / 100) * dr;
          if (eff.cdrPct) m.cdrPct = Math.min(55, m.cdrPct + eff.cdrPct * dr);
          if (eff.areaPct) m.areaPct += eff.areaPct * dr;
          if (eff.critChance) m.critChance += eff.critChance;
          if (eff.critDamage) m.critDamage += eff.critDamage;
          if (eff.extraProj) m.extraProj += eff.extraProj;
          if (eff.pierce) m.pierce += eff.pierce;
          if (eff.bounces) m.bounces += eff.bounces;
          if (eff.siphonBonus) m.siphonBonus += eff.siphonBonus;
          if (eff.armorMelt) m.armorMelt = true;
          if (eff.stunSec) m.stunSec = Math.max(m.stunSec, eff.stunSec);
          if (eff.slowSec) m.slowSec = Math.max(m.slowSec, eff.slowSec);
          if (eff.bleedDpsPct) m.bleedDpsPct += eff.bleedDpsPct * dr;
          if (eff.executePct) m.executePct = Math.max(m.executePct, eff.executePct);
          if (eff.explodeOnKill) m.explodeOnKill = true;
          if (eff.splitOnHit) m.splitOnHit = true;
          if (eff.lifeSteal) m.lifeSteal += eff.lifeSteal;
          if (eff.echoNova) m.echoNova = true;
          if (eff.guaranteeCrit) m.guaranteeCrit = true;
          if (eff.wideArc) m.wideArc = true;
          if (eff.whirlwind) m.whirlwind = true;
          if (eff.pullInward) m.pullInward = true;
          if (eff.soloLoop) m.soloLoop = true;
          if (eff.extraBlades) m.extraBlades += eff.extraBlades;
          if (eff.spinSpeedPct) m.spinSpeedPct += eff.spinSpeedPct;
          if (eff.doubleCast) m.doubleCast = true;
          if (eff.arcChain) m.arcChain += eff.arcChain;
        }
        this.pushCombatLog(
          `${CORE_SKILLS[sk].name} Synergy: ${card.displayTitle} (${nextCount}/10)`,
          card.def.isMythicCapstone ? '#FF4D94' : CORE_SKILLS[sk].color,
        );
      }
    }

    switch (id) {
      case 'boost_starter':
        this.skillDamageBonus[this.starter] += 0.14 * s;
        break;
      case 'boost_mana_regen':
        this.extraStatBonuses.mpRegen += 0.4 * s;
        this.extraStatBonuses.maxMp += Math.round(12 * s);
        break;
      case 'boost_atk_power':
        this.extraStatBonuses.physAtk += Math.round(2.5 * s);
        this.extraStatBonuses.magicAtk += Math.round(2.5 * s);
        break;
      case 'boost_vitality':
        this.extraStatBonuses.maxHp += Math.round(18 * s);
        this.recomputeVitals(false);
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.25);
        break;
      case 'boost_haste':
        this.extraStatBonuses.attackSpeed += Math.round(6 * s);
        this.extraStatBonuses.moveSpeed += 5;
        break;
      case 'boost_crit_matrix':
        this.extraStatBonuses.critChance += Math.round(3 * s);
        this.extraStatBonuses.critDamage += Math.round(6 * s);
        break;
      case 'combo_static_orbit':
        if (this.unlockedSkills.has('VoidSpark') && this.unlockedSkills.has('PhantomOrbit')) {
          this.voidSparkExtraBounces += 2;
          this.skillDamageBonus.PhantomOrbit += 0.25;
        }
        break;
      case 'combo_voltaic_rivets':
        if (this.unlockedSkills.has('RivetShot') && this.unlockedSkills.has('VoidSpark')) {
          this.skillDamageBonus.RivetShot += 0.16;
          this.skillDamageBonus.VoidSpark += 0.16;
        }
        break;
      case 'combo_searing_lash':
        if (this.unlockedSkills.has('CableLash') && this.unlockedSkills.has('EmberHex')) {
          this.skillDamageBonus.CableLash += 0.2;
          this.skillMods.CableLash.armorMelt = true;
        }
        break;
      case 'combo_venom_blades':
        if (this.unlockedSkills.has('PhantomOrbit') && this.unlockedSkills.has('BlightOrb')) {
          this.skillMods.PhantomOrbit.armorMelt = true;
          this.skillMods.PhantomOrbit.bleedDpsPct += 26;
          this.skillDamageBonus.BlightOrb += 0.18;
        }
        break;
      case 'combo_gravity_shatter':
        if (this.unlockedSkills.has('RiftPulse') && this.unlockedSkills.has('PhysicalStab')) {
          this.skillMods.RiftPulse.armorMelt = true;
          this.skillDamageBonus.PhysicalStab += 0.22;
        }
        break;
      case 'combo_corrosive_bolts':
        if (this.unlockedSkills.has('GlitchBolt') && this.unlockedSkills.has('BlightOrb')) {
          this.skillMods.GlitchBolt.armorMelt = true;
          this.skillDamageBonus.GlitchBolt += 0.18;
        }
        break;
      case 'combo_arcane_guillotine':
        if (this.unlockedSkills.has('GlitchBolt') && this.unlockedSkills.has('PhysicalStab')) {
          this.skillDamageBonus.GlitchBolt += 0.22;
          this.skillMods.GlitchBolt.pierce += 1;
          this.skillDamageBonus.PhysicalStab += 0.18;
        }
        break;
      case 'combo_plague_rail':
        if (this.unlockedSkills.has('RivetShot') && this.unlockedSkills.has('BlightOrb')) {
          this.skillMods.RivetShot.armorMelt = true;
          this.skillDamageBonus.RivetShot += 0.18;
        }
        break;
      case 'combo_singularity_surge':
        if (this.unlockedSkills.has('RiftPulse') && this.unlockedSkills.has('VoidSpark')) {
          this.skillDamageBonus.RiftPulse += 0.2;
          this.voidSparkExtraBounces += 1;
        }
        break;
      default:
        break;
    }

    emitAwakeningLogs();
    this.recomputeVitals(false);
  }

  rerollSynergies(): { cards: RolledSynergyCard[]; draftMode: LevelUpDraftMode } | null {
    if (this.freeRerollsRemaining <= 0) return null;
    this.freeRerollsRemaining -= 1;
    return this.rollSynergyOptions(this.activeDraftLevel, this.forceOwnedDraftOnActiveLevel);
  }

  skipSkillUnlockToSynergies(): { cards: RolledSynergyCard[]; draftMode: LevelUpDraftMode } {
    this.forceOwnedDraftOnActiveLevel = true;
    return this.rollSynergyOptions(this.activeDraftLevel, true);
  }

  private rollSynergyOptions(
    draftLevel = this.level,
    forceOwnedSynergies = false,
  ): { cards: RolledSynergyCard[]; draftMode: LevelUpDraftMode } {
    return rollLevelUpDraft({
      level: draftLevel,
      riskTier: this.profile.selectedRiskTier,
      fortuneRank: this.getSkillTreeRank('synergy_fortune'),
      unlockedSkills: this.unlockedSkills,
      equippedBoost: this.equippedBoost,
      pickedFlags: this.pickedFlags,
      skillSynergyCounts: this.skillSynergyCounts,
      skillSynergyRarityCounts: this.skillSynergyRarityCounts,
      hasTwinMythicKeystone: this.hasKeystone('ks_twin_mythic_conduit'),
      dualMythicSkillId: this.dualMythicSkillId,
      lockedOutStarter: this.lockedOutStarter,
      forceOwnedSynergies,
    });
  }

  // === ACTIVE BOOST TRIGGER ===
  triggerActiveBoost(): boolean {
    if (!this.runActive || this.ended) return false;
    if (this.boostCooldown > 0.05) return false;
    const cost = this.computeBoostMpCost();
    if (this.mp < cost) return false;

    this.mp -= cost;
    this.boostCooldownMax = this.computeBoostCooldown();
    this.boostCooldown = this.boostCooldownMax;
    this.audio.playSfx('boost');
    this.triggerShake(7, 0.24);
    this.callbacks.onTacticalEvent?.('boost_cast');
    this.pushCombatLog(
      `${ACTIVE_BOOSTS[this.equippedBoost].name} activated (-${cost} MP)`,
      ACTIVE_BOOSTS[this.equippedBoost].color,
    );

    // Keystone: Crimson Overdrive resets Physical cooldowns & grants +25% Crit Chance for 4s
    if (this.hasKeystone('ks_crimson_overdrive')) {
      this.crimsonOverdriveTimer = 4.0;
      this.skillTimers.PhysicalStab = 0;
      this.skillTimers.RivetShot = 0;
      this.skillTimers.CableLash = 0;
      this.pushCombatLog('Crimson Overdrive: Physical CDs reset (+25% Crit 4s)', '#F43F5E');
    }

    // Mythic: Overclock Heart triggers 3s overdrive on any Active Boost
    if (this.hasMythic('OverclockHeart')) {
      this.mythicOverdriveTimer = 3.2;
      this.vfx.push({
        kind: 'ring',
        x: this.px,
        y: this.py,
        radius: 3.4,
        color: '#FF4D94',
        life: 0.4,
        maxLife: 0.4,
        skillKey: 'OverclockSurge',
        vfxTags: { mythicCapstone: true, crimsonOverdrive: this.crimsonOverdriveTimer > 0 },
      });
    }

    // Mythic: Phantom Halo fires a piercing spiral blade volley on any Active Boost
    if (this.hasMythic('PhantomHalo')) {
      const dmg = this.getMagicAtk() * 1.9 * this.getSkillLevelMult('PhantomOrbit');
      const haloTags = this.buildSkillVfxTags('PhantomOrbit', { mythicCapstone: true });
      for (let i = 0; i < 8; i += 1) {
        const ang = this.orbitAngle + (i / 8) * Math.PI * 2;
        this.projectiles.push({
          id: this.nextId++,
          x: this.px + Math.cos(ang) * 1.1,
          y: this.py + Math.sin(ang) * 1.1,
          vx: Math.cos(ang) * 11.5,
          vy: Math.sin(ang) * 11.5,
          radius: 0.36,
          damage: dmg,
          isCrit: true,
          pierce: 4,
          life: 1.5,
          color: '#60A5FA',
          skillKey: 'PhantomOrbit',
          hitIds: new Set(),
          vfxTags: haloTags,
        });
      }
    }

    const boostMult = this.getBoostPowerMult();

    switch (this.equippedBoost) {
      case 'CrimsonBolt':
        this.executeCrimsonBolt(boostMult);
        break;
      case 'GlitchArc':
        this.executeGlitchArc(boostMult);
        break;
      case 'OrbitalSaw':
        this.executeOrbitalSaw();
        break;
      case 'AcidMist':
        this.executeAcidMist(boostMult);
        break;
      case 'FeedShard':
        this.executeFeedShard(boostMult);
        break;
      case 'OverclockSurge':
        this.executeOverclockSurge();
        break;
    }

    return true;
  }

  private fireCrimsonFan(
    boostMult: number,
    count: number,
    baseAng: number,
    spread: number,
    speed: number,
  ): void {
    const dmg =
      (this.getPhysAtk() + this.getMagicAtk() * 0.65) *
      1.78 *
      boostMult *
      (this.pickedFlags.has('ab_crimson_common') ? 1.25 : 1) *
      (this.pickedFlags.has('mastery_crimson_storm') ? 1.35 : 1);
    const boostTags: AttackVisualTags = {
      corrosive: this.pickedFlags.has('ab_crimson_rare'),
      crimsonOverdrive: this.crimsonOverdriveTimer > 0,
      mythicCapstone: this.pickedFlags.has('mastery_crimson_storm'),
    };
    this.vfx.push({
      kind: 'ring',
      x: this.px,
      y: this.py,
      radius: 2.8,
      color: '#E11D48',
      life: 0.3,
      maxLife: 0.3,
      skillKey: 'CrimsonBolt',
      vfxTags: boostTags,
    });
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      const ang = baseAng + t * spread;
      this.projectiles.push({
        id: this.nextId++,
        x: this.px + Math.cos(ang) * 0.45,
        y: this.py + Math.sin(ang) * 0.45,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 0.4,
        damage: dmg,
        isCrit:
          Math.random() * 100 <
          this.getCritChance() + (this.pickedFlags.has('ab_crimson_uncommon') ? 32 : 24),
        pierce: 3,
        life: 1.55,
        color: '#E11D48',
        skillKey: 'CrimsonBolt',
        armorMelt: this.pickedFlags.has('ab_crimson_rare'),
        hitIds: new Set(),
        vfxTags: boostTags,
      });
    }
  }

  private executeCrimsonBolt(boostMult: number, isEcho = false): void {
    const count =
      (isEcho ? 7 : 9) +
      (this.pickedFlags.has('ab_crimson_common') ? 2 : 0) +
      (this.pickedFlags.has('ab_crimson_epic') ? 2 : 0);
    const target = this.findNearestEnemy(this.px, this.py, 17);
    const baseAng =
      isEcho
        ? this.crimsonEchoAng
        : target
          ? Math.atan2(target.y - this.py, target.x - this.px)
          : Math.atan2(this.aimY, this.aimX);

    this.fireCrimsonFan(boostMult, count, baseAng, isEcho ? 0.62 : 0.84, isEcho ? 17.5 : 16.2);

    if (!isEcho) {
      // Built-in twin staggered piercing salvo!
      this.crimsonEchoAng = baseAng;
      this.crimsonEchoMult = boostMult * 0.78;
      this.crimsonEchoTimer = 0.16;
      if (this.pickedFlags.has('ab_crimson_legendary')) {
        this.delayedCrimsonTimer = 0.38;
      }
    }
  }

  private executeGlitchArc(boostMult: number): void {
    const jumps = 10 + (this.pickedFlags.has('ab_arc_common') ? 2 : 0);
    const firstRange = 13.5 * this.getAreaScale();
    const chainRange = (this.pickedFlags.has('ab_arc_rare') ? 10.5 : 8.2) * this.getAreaScale();
    const stunDur = this.pickedFlags.has('ab_arc_uncommon') ? 1.65 : 1.4;
    const baseDmg =
      this.getMagicAtk() *
      2.55 *
      boostMult *
      (this.pickedFlags.has('ab_arc_common') ? 1.25 : 1) *
      (this.pickedFlags.has('mastery_glitch_surge') ? 1.35 : 1);

    const arcBoostTags: AttackVisualTags = {
      arcRail: true,
      mythicCapstone: this.pickedFlags.has('mastery_glitch_surge') || this.pickedFlags.has('ab_arc_mythic'),
      corrosive: this.pickedFlags.has('ab_arc_rare'),
    };
    this.vfx.push({
      kind: 'ring',
      x: this.px,
      y: this.py,
      radius: 4.0 * this.getAreaScale(),
      color: '#38BDF8',
      life: 0.36,
      maxLife: 0.36,
      skillKey: 'GlitchArc',
      vfxTags: arcBoostTags,
    });

    let currX = this.px;
    let currY = this.py;
    const visited = new Set<number>();
    let lastTarget: EnemyEntity | null = null;
    let soloEchoes = 0;

    for (let j = 0; j < jumps; j += 1) {
      const searchR = j === 0 ? firstRange : chainRange;
      let next = this.findNearestEnemy(currX, currY, searchR, visited);
      let isSoloBounce = false;
      // Up to 4 electric rebounds on solo bosses so GlitchArc melts lone bosses cleanly
      if (!next && lastTarget && lastTarget.hp > 0 && (this.pickedFlags.has('ab_arc_mythic') || soloEchoes < 4)) {
        next = lastTarget;
        isSoloBounce = true;
        soloEchoes += 1;
      }
      if (!next) break;
      visited.add(next.id);
      lastTarget = next;

      const mult = this.pickedFlags.has('ab_arc_mythic')
        ? 1 + j * 0.14
        : isSoloBounce
          ? 0.62
          : 1;
      this.damageEnemy(
        next,
        baseDmg * mult,
        true,
        'GlitchArc',
        this.pickedFlags.has('ab_arc_rare'),
      );
      next.stunTimer = Math.max(next.stunTimer, stunDur);

      // Shock-ring AoE burst at every chained node
      const shockR = 2.2 * this.getAreaScale();
      for (const foe of this.enemies) {
        if (foe.id === next.id) continue;
        if (Math.hypot(foe.x - next.x, foe.y - next.y) <= shockR) {
          this.damageEnemy(foe, baseDmg * 0.34, false, 'GlitchArc', false);
          foe.stunTimer = Math.max(foe.stunTimer, stunDur * 0.55);
        }
      }

      this.vfx.push({
        kind: 'line',
        x: currX,
        y: currY,
        x2: next.x,
        y2: next.y,
        color: '#38BDF8',
        life: 0.32,
        maxLife: 0.32,
        width: 4.4,
        skillKey: 'GlitchArc',
        vfxTags: arcBoostTags,
      });
      this.vfx.push({
        kind: 'ring',
        x: next.x,
        y: next.y,
        radius: shockR,
        color: '#38BDF8',
        life: 0.26,
        maxLife: 0.26,
        skillKey: 'GlitchArc',
        vfxTags: arcBoostTags,
      });

      currX = next.x;
      currY = next.y;
    }

    if (this.pickedFlags.has('ab_arc_legendary') && lastTarget) {
      this.zones.push({
        x: lastTarget.x,
        y: lastTarget.y,
        radius: 3.4,
        life: 4.5,
        maxLife: 4.5,
        dps: baseDmg * 0.58,
        tickTimer: 0.1,
        color: '#38BDF8',
        kind: 'pylon',
        skillKey: 'GlitchArc',
        vfxTags: arcBoostTags,
      });
    }
    this.audio.playSfx('lightning');
    this.triggerShake(8, 0.24);
  }

  private executeOrbitalSaw(): void {
    this.orbitalSawTimer =
      6.5 + (this.pickedFlags.has('ab_saw_common') ? 1.2 : 0);
    this.orbitalSawHitCd.clear();
    this.vfx.push({
      kind: 'ring',
      x: this.px,
      y: this.py,
      radius: 3.4 * this.getAreaScale(),
      color: '#E2E8F0',
      life: 0.38,
      maxLife: 0.38,
      skillKey: 'OrbitalSaw',
      vfxTags: { crimsonOverdrive: this.crimsonOverdriveTimer > 0, bleed: true },
    });
  }

  private executeAcidMist(boostMult: number): void {
    const target = this.findNearestEnemy(this.px, this.py, 13.5);
    const rawTx = target ? target.x : this.px + this.aimX * 4.2;
    const rawTy = target ? target.y : this.py + this.aimY * 4.2;
    const clamped = this.clampInsideArena(rawTx, rawTy, 1.8);
    const tx = clamped.x;
    const ty = clamped.y;
    const radius =
      4.1 *
      this.getAreaScale() *
      (this.pickedFlags.has('ab_acid_uncommon') ? 1.25 : 1) *
      (this.pickedFlags.has('mastery_acid_deluge') ? 1.2 : 1);
    const dur =
      7.5 +
      (this.pickedFlags.has('ab_acid_common') ? 1.2 : 0) +
      (this.pickedFlags.has('ab_acid_epic') ? 0.8 : 0);
    const dps =
      this.getMagicAtk() *
      1.55 *
      boostMult *
      (this.pickedFlags.has('ab_acid_common') ? 1.3 : 1) *
      (this.pickedFlags.has('mastery_acid_deluge') ? 1.35 : 1);

    const acidTags: AttackVisualTags = {
      corrosive: true,
      cryo: this.pickedFlags.has('ab_acid_rare'),
      mythicCapstone: this.pickedFlags.has('ab_acid_mythic'),
    };
    const spawns = this.pickedFlags.has('ab_acid_mythic') ? 3 : 1;
    for (let i = 0; i < spawns; i += 1) {
      const ang = (i / spawns) * Math.PI * 2;
      const ox = spawns > 1 ? Math.cos(ang) * 2.8 : 0;
      const oy = spawns > 1 ? Math.sin(ang) * 2.8 : 0;
      const pos = this.clampInsideArena(tx + ox, ty + oy, 1.4);
      this.zones.push({
        x: pos.x,
        y: pos.y,
        radius,
        life: dur,
        maxLife: dur,
        dps,
        tickTimer: 0.02,
        color: '#4ADE80',
        kind: 'acid',
        skillKey: 'AcidMist',
        armorMelt: true,
        slow: true,
        vfxTags: acidTags,
      });
      this.vfx.push({
        kind: 'ring',
        x: pos.x,
        y: pos.y,
        radius: radius * 1.05,
        color: '#4ADE80',
        life: 0.42,
        maxLife: 0.42,
        skillKey: 'BlightOrb',
        vfxTags: acidTags,
      });
    }
  }

  private executeFeedShard(boostMult: number): void {
    const dmg =
      (this.getPhysAtk() + this.getMagicAtk()) *
      2.95 *
      boostMult *
      (this.pickedFlags.has('ab_shard_common') ? 1.25 : 1);
    const sorted = [...this.enemies].sort((a, b) => b.hp - a.hp);
    const targets = sorted.slice(0, this.pickedFlags.has('ab_shard_epic') ? 2 : 1);
    const shardTags: AttackVisualTags = {
      mythicCapstone: this.pickedFlags.has('ab_shard_mythic'),
      crimsonOverdrive: this.crimsonOverdriveTimer > 0,
    };

    const emitRadialShrapnel = (ox: number, oy: number, shardDmg: number) => {
      for (let s = 0; s < 12; s += 1) {
        const ang = (s / 12) * Math.PI * 2 + this.simTime * 0.5;
        this.projectiles.push({
          id: this.nextId++,
          x: ox,
          y: oy,
          vx: Math.cos(ang) * 14.5,
          vy: Math.sin(ang) * 14.5,
          radius: 0.34,
          damage: shardDmg,
          isCrit: s % 2 === 0,
          pierce: 2,
          life: 0.85,
          color: '#F43F5E',
          skillKey: 'FeedShard',
          armorMelt: this.pickedFlags.has('ab_shard_rare'),
          hitIds: new Set(),
          vfxTags: shardTags,
        });
      }
    };

    if (targets.length === 0) {
      const ang = Math.atan2(this.aimY, this.aimX);
      const impact = this.clampInsideArena(this.px + Math.cos(ang) * 5.0, this.py + Math.sin(ang) * 5.0, 1.5);
      this.vfx.push({
        kind: 'spike',
        x: impact.x,
        y: impact.y,
        radius: 2.6,
        color: '#F43F5E',
        life: 0.52,
        maxLife: 0.52,
        skillKey: 'FeedShard',
        vfxTags: shardTags,
      });
      this.vfx.push({
        kind: 'ring',
        x: impact.x,
        y: impact.y,
        radius: 3.8,
        color: '#F43F5E',
        life: 0.42,
        maxLife: 0.42,
        skillKey: 'EmberHex',
        vfxTags: shardTags,
      });
      emitRadialShrapnel(impact.x, impact.y, dmg * 0.42);
      this.audio.playSfx('blast');
      this.triggerShake(9, 0.28);
      return;
    }

    targets.forEach((t, idx) => {
      const mult = idx === 1 ? 0.72 : 1.0;
      const isExecute = t.isBoss || t.hp / Math.max(1, t.maxHp) <= 0.4;
      const executeBonus = isExecute ? 1.5 : 1.0;
      const masteryBonus = t.isBoss && this.pickedFlags.has('mastery_shard_execution') ? 1.35 : 1;
      const dealt = this.damageEnemy(
        t,
        dmg * mult * executeBonus * masteryBonus,
        true,
        'FeedShard',
        true,
      );
      this.vfx.push({
        kind: 'spike',
        x: t.x,
        y: t.y,
        radius: 2.5,
        color: '#F43F5E',
        life: 0.52,
        maxLife: 0.52,
        skillKey: 'FeedShard',
        vfxTags: shardTags,
      });

      const shrapR = (3.4 + (this.pickedFlags.has('ab_shard_common') ? 1.0 : 0)) * this.getAreaScale();
      this.vfx.push({
        kind: 'ring',
        x: t.x,
        y: t.y,
        radius: shrapR,
        color: '#FB7185',
        life: 0.42,
        maxLife: 0.42,
        skillKey: 'EmberHex',
        vfxTags: shardTags,
      });
      emitRadialShrapnel(t.x, t.y, dmg * 0.36);

      if (this.pickedFlags.has('ab_shard_mythic') && t.hp > 0) {
        t.resonanceTimer = 4.0;
        t.resonanceStored = dealt * 0.32;
      }

      for (const e of this.enemies) {
        if (e.id === t.id) continue;
        if (Math.hypot(e.x - t.x, e.y - t.y) <= shrapR) {
          this.damageEnemy(e, dmg * 0.52, false, 'FeedShard', this.pickedFlags.has('ab_shard_rare'));
        }
      }

      if (t.hp <= 0 && this.pickedFlags.has('ab_shard_legendary')) {
        this.boostCooldown *= 0.5;
        this.addSiphon(18);
      }
    });
    this.audio.playSfx('blast');
    this.triggerShake(10, 0.3);
  }

  private executeOverclockSurge(): void {
    const dur =
      7.0 +
      (this.pickedFlags.has('ab_overclock_common') ? 1.5 : 0) +
      (this.pickedFlags.has('mastery_overclock_eternal') ? 2.0 : 0);
    this.overclockTimer = dur;
    // Instant +30% Max MP reality surge on cast
    this.mp = Math.min(this.maxMp, this.mp + this.maxMp * 0.3);
    if (this.pickedFlags.has('ab_overclock_legendary')) {
      this.holoCloneTimer = 5.5;
    }
    this.vfx.push({
      kind: 'ring',
      x: this.px,
      y: this.py,
      radius: 4.8,
      color: '#A855F7',
      life: 0.52,
      maxLife: 0.52,
      skillKey: 'OverclockSurge',
      vfxTags: {
        spellblade: true,
        mythicCapstone: this.pickedFlags.has('ab_overclock_mythic'),
      },
    });
    this.vfx.push({
      kind: 'ring',
      x: this.px,
      y: this.py,
      radius: 2.8,
      color: '#FBBF24',
      life: 0.36,
      maxLife: 0.36,
      skillKey: 'OverclockSurge',
      vfxTags: { spellblade: true },
    });
    this.floatingTexts.push({
      x: this.px,
      y: this.py - 0.9,
      vy: -1.45,
      text: 'OVERDRIVE!',
      color: '#E9D5FF',
      life: 0.9,
      maxLife: 0.9,
      big: true,
    });
  }

  // === MAIN SIMULATION STEP ===
  step(rawDt: number): void {
    if (!this.runActive || this.ended) return;

    const dt = Math.min(0.05, rawDt);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.simTime += dt;
    this.audio.advanceFallback(dt);
    this.lifeStealWindow += dt;
    if (this.lifeStealWindow >= 1.0) {
      this.lifeStealWindow = 0;
      this.lifeStealHealed = 0;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    // Gentle pulled-back cinematic look-ahead following movement direction
    const targetLookX = this.moveX * 2.2;
    const targetLookY = this.moveY * 1.6;
    const lookLerp = Math.min(1, dt * 3.8);
    this.camLookX += (targetLookX - this.camLookX) * lookLerp;
    this.camLookY += (targetLookY - this.camLookY) * lookLerp;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.playerHitFlash > 0) this.playerHitFlash -= dt;
    if (this.boostCooldown > 0) this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    if (this.overclockTimer > 0) this.overclockTimer -= dt;
    if (this.mythicOverdriveTimer > 0) this.mythicOverdriveTimer -= dt;
    if (this.holoCloneTimer > 0) this.holoCloneTimer -= dt;
    if (this.activeShrineWaveTimer > 0) this.activeShrineWaveTimer -= dt;
    if (this.crimsonOverdriveTimer > 0) this.crimsonOverdriveTimer -= dt;
    if (this.orbitalResonanceTimer > 0) this.orbitalResonanceTimer -= dt;
    if (this.reflexSurgeTimer > 0) this.reflexSurgeTimer -= dt;
    if (this.reflexSurgeCd > 0) this.reflexSurgeCd = Math.max(0, this.reflexSurgeCd - dt);

    if (this.crimsonEchoTimer > 0) {
      this.crimsonEchoTimer -= dt;
      if (this.crimsonEchoTimer <= 0) {
        this.executeCrimsonBolt(this.crimsonEchoMult, true);
      }
    }
    if (this.delayedCrimsonTimer > 0) {
      this.delayedCrimsonTimer -= dt;
      if (this.delayedCrimsonTimer <= 0) {
        this.executeCrimsonBolt(this.getBoostPowerMult() * 0.85, true);
      }
    }

    // Track Timeline Conductor
    this.updateConductor(dt);

    // Passive HP & MP Regen (modified by active Gothic Risk Contracts)
    const hpReg =
      (this.getSkillTreeRank('hp_regen') * 0.45 + this.bagSnap.hpRegen) *
      this.contractMods.healingMult;
    const mpReg =
      (2.4 + this.getSkillTreeRank('mp_regen') * 0.45 + this.bagSnap.mpRegen + this.extraStatBonuses.mpRegen) *
      (this.overclockTimer > 0 ? 2.1 : 1) *
      this.contractMods.mpRegenMult;
    this.hp = Math.min(this.maxHp, this.hp + hpReg * dt);
    this.mp = Math.min(this.maxMp, this.mp + mpReg * dt);

    // Player Movement & Arena Obstacle Resolution
    const treeMovePct =
      this.getSkillTreeRank('loot_magnet') * 3 + this.getSkillTreeRank('swift_guard') * 4;
    let spd = 4.7 * (1 + (this.bagSnap.moveSpeed + this.extraStatBonuses.moveSpeed + treeMovePct) / 100);
    if (this.overclockTimer > 0) spd *= this.pickedFlags.has('ab_overclock_epic') ? 1.45 : 1.32;
    if (this.mythicOverdriveTimer > 0) spd *= 1.2;
    if (this.reflexSurgeTimer > 0) spd *= 1.25;

    if (Math.hypot(this.moveX, this.moveY) > 0.05) {
      this.px += this.moveX * spd * dt;
      this.py += this.moveY * spd * dt;
      this.aimX = this.moveX;
      this.aimY = this.moveY;
      this.walkPhase += dt * 11;
      // Emit violet-amber overdrive echo trails behind hero during Overclock Surge
      if (this.overclockTimer > 0) {
        this.overclockTrailAccum += dt;
        if (this.overclockTrailAccum >= 0.075) {
          this.overclockTrailAccum = 0;
          this.overclockEchoTrail.push({
            x: this.px,
            y: this.py,
            facingRight: this.heroFacingRight,
            life: 0.32,
            maxLife: 0.32,
          });
          if (this.overclockEchoTrail.length > 7) this.overclockEchoTrail.shift();
        }
      }
      // Keystone: Kinetic Cleave builds up to 5 Momentum stacks while moving
      if (this.hasKeystone('ks_kinetic_cleave')) {
        this.momentumMoveAccum += dt;
        if (this.momentumMoveAccum >= 0.45) {
          this.momentumMoveAccum = 0;
          this.momentumStacks = Math.min(5, this.momentumStacks + 1);
        }
      }
    }
    for (let ti = this.overclockEchoTrail.length - 1; ti >= 0; ti -= 1) {
      this.overclockEchoTrail[ti].life -= dt;
      if (this.overclockEchoTrail[ti].life <= 0) {
        this.overclockEchoTrail.splice(ti, 1);
      }
    }
    this.resolvePlayerBounds();
    this.updateFogOfWar(dt);

    // Companion Lilbot orbit + helper spark
    this.blueBotAngle += dt * 1.75;
    this.blueBotShotTimer -= dt;
    if (this.blueBotShotTimer <= 0) {
      const botX = this.px + Math.cos(this.blueBotAngle) * 1.45;
      const botY = this.py + Math.sin(this.blueBotAngle) * 1.45;
      const near = this.findNearestEnemy(botX, botY, 7.5);
      if (near) {
        this.blueBotShotTimer = 1.1;
        const ang = Math.atan2(near.y - botY, near.x - botX);
        this.projectiles.push({
          id: this.nextId++,
          x: botX,
          y: botY,
          vx: Math.cos(ang) * 11,
          vy: Math.sin(ang) * 11,
          radius: 0.22,
          damage: this.getMagicAtk() * 0.55,
          isCrit: false,
          pierce: 1,
          life: 0.9,
          color: '#38BDF8',
          skillKey: 'Lilbot',
          hitIds: new Set(),
        });
      }
    }

    // Anti-AFK Positional Threat: standing stationary under fire triggers telegraphed Crimson Ruin Sigils
    this.updateAfkBarrage(dt);

    // Update Auto-Fire Skills, Orbital Saw, Shrines & Halfway Extraction Portal
    this.updateAutoSkills(dt);
    this.updateOrbitalSaw(dt);
    this.updateShrines(dt);
    this.updateHalfwayPortal(dt);
    this.updateZones(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.updateVfxAndText(dt);
  }

  private updateAfkBarrage(dt: number): void {
    if (this.afkBarrageCooldown > 0) this.afkBarrageCooldown -= dt;

    // Update active crimson ruin sigils
    for (let i = this.afkHazards.length - 1; i >= 0; i -= 1) {
      const h = this.afkHazards[i];
      h.timer -= dt;
      if (h.timer <= 0) {
        this.afkHazards.splice(i, 1);
        this.vfx.push({
          kind: 'ring',
          x: h.x,
          y: h.y,
          radius: h.radius,
          color: '#E11D48',
          life: 0.42,
          maxLife: 0.42,
          skillKey: 'EmberHex',
        });
        this.audio.playSfx('blast');
        if (Math.hypot(this.px - h.x, this.py - h.y) <= h.radius) {
          this.damagePlayer(h.damage);
        }
      }
    }

    // Track whether player is camping stationary while combat is active
    const movedFromAnchor = Math.hypot(this.px - this.stationaryAnchorX, this.py - this.stationaryAnchorY);
    if (movedFromAnchor > 1.45 || this.enemies.length === 0 || this.simTime < 7) {
      this.stationaryAnchorX = this.px;
      this.stationaryAnchorY = this.py;
      this.stationaryTimer = 0;
      return;
    }

    // Allow standing still while actively channeling a Risk Shrine or Halfway Extraction Portal
    const channelingObjective =
      this.shrines.some((s) => !s.activated && Math.hypot(this.px - s.x, this.py - s.y) <= 2.5) ||
      (this.halfwayPortal.active &&
        Math.hypot(this.px - this.halfwayPortal.x, this.py - this.halfwayPortal.y) <= 2.55);
    if (channelingObjective) {
      this.stationaryTimer = Math.max(0, this.stationaryTimer - dt * 1.5);
      return;
    }

    this.stationaryTimer += dt;
    if (this.stationaryTimer >= 2.6 && this.afkBarrageCooldown <= 0) {
      this.stationaryTimer = 0.8;
      this.afkBarrageCooldown = 2.15;
      const hazardDmg =
        (18 + this.maxHp * 0.14) *
        (1 + this.profile.selectedRiskTier * 0.18 + Math.max(0, this.loopNumber - 1) * 0.2) *
        this.contractMods.enemyDmgMult;
      this.afkHazards.push({
        id: this.nextId++,
        x: this.px,
        y: this.py,
        radius: 2.1,
        timer: 0.95,
        maxTimer: 0.95,
        damage: hazardDmg,
      });
      this.floatingTexts.push({
        x: this.px,
        y: this.py - 1.0,
        vy: -1.1,
        text: 'DODGE!',
        color: '#FB7185',
        life: 0.75,
        maxLife: 0.75,
        big: true,
      });
    }
  }

  private resolvePlayerBounds(): void {
    // Allow walking flush up to the exact painted stone cliff rim (0.42 margin) and ER baseboards (0.58 margin)
    const edgeMargin = this.currentLayout.renderMode === 'painted_clifftop' ? 0.42 : 0.58;
    const resolved = this.resolveAllSolidGeometry(this.px, this.py, 0.54, edgeMargin);
    this.px = resolved.x;
    this.py = resolved.y;
  }

  private updateConductor(dt: number): void {
    if (!this.bossLockActive) {
      const clock = this.audio.getTrackTime();
      this.songDuration = clock.duration;
      this.songTime = Math.min(this.songDuration, this.songTime + dt);
      // Softly synchronize to real MP3 playhead if playing
      if (Math.abs(clock.time - this.songTime) < 3.5 && clock.time > this.songTime) {
        this.songTime = clock.time;
      }
    }

    const prog = Math.min(1, this.songTime / Math.max(1, this.songDuration));
    const m = this.track.milestones;
    const encoreIdx = Math.max(0, this.loopNumber - 1);

    // Beat-quantized music clock (synced directly to track BPM & playhead)
    this.beatPulseStrength = Math.max(0, this.beatPulseStrength - dt * 3.8);
    const bpm = Math.max(60, this.track.bpm || 120);
    const beatIndex = Math.floor((this.songTime * bpm) / 60);
    let beatAdvanced = false;
    if (beatIndex > this.lastBeatIndex) {
      this.lastBeatIndex = beatIndex;
      this.beatPulseStrength = 1.0;
      beatAdvanced = true;
    }

    // Active Song Section detection + Chorus Surge Drops
    const sections = this.track.sections ?? [];
    let activeSectionIdx = -1;
    for (let i = 0; i < sections.length; i += 1) {
      if (prog >= sections[i].startFrac) activeSectionIdx = i;
    }
    const activeSection = activeSectionIdx >= 0 ? sections[activeSectionIdx] : undefined;
    if (activeSection && !this.triggeredSections.has(activeSectionIdx)) {
      this.triggeredSections.add(activeSectionIdx);
      if (activeSection.surgeOnEntry && (this.firstPackTriggered || prog >= 0.2)) {
        const surgeSize = Math.min(
          12,
          (activeSection.surgePackSize ?? 5) + Math.min(3, encoreIdx) + (this.profile.selectedRiskTier >= 1 ? 1 : 0),
        );
        const surgeHp = 1.06 + prog * 0.22 + encoreIdx * 0.14;
        this.spawnEdgeIncursionPack(
          surgeSize,
          surgeHp,
          `${activeSection.label.toUpperCase()} — BEAT-SYNCED SURGE DROP!`,
        );
        if (activeSection.kind === 'chorus' || activeSection.kind === 'climax') {
          this.showBanner(`${activeSection.label.toUpperCase()} — SURGE DROP`, 2.6);
          if (prog >= 0.52 || encoreIdx >= 1) {
            this.spawnEdgeIncursionPack(
              Math.max(3, Math.floor(surgeSize * 0.55)),
              surgeHp + 0.08,
              `FLANKING RIFT OPENED DURING ${activeSection.label.toUpperCase()}!`,
            );
          }
        }
      }
    }

    if (prog >= m.beat1Elite && !this.milestonesFired.has('beat1')) {
      this.milestonesFired.add('beat1');
      this.spawnElitePack(false);
      this.showBanner('BEAT 1 SURGE — ELITE PACK INCOMING', 2.8);
    }
    if (prog >= m.shrine1 && !this.milestonesFired.has('shrine1')) {
      this.milestonesFired.add('shrine1');
      this.spawnRiskShrine();
    }
    if (prog >= m.miniBoss && !this.milestonesFired.has('miniboss')) {
      this.milestonesFired.add('miniboss');
      this.spawnBoss(this.track.miniBoss, false, false);
      // Ignite the level's REAL architectural extraction doorway (Northern Stone Archway / EMERGENCY Doors!)
      const arch = this.currentLayout.extractionArch;
      this.halfwayPortal = {
        active: true,
        x: arch.triggerX,
        y: arch.triggerY,
        charge: 0,
        cooldown: 0,
      };
      this.vfx.push({
        kind: 'vortex',
        x: arch.triggerX,
        y: arch.triggerY,
        radius: 3.4,
        color: '#FBBF24',
        life: 0.65,
        maxLife: 0.65,
      });
      const portalName = arch.kind === 'er_doors' ? 'EMERGENCY EXIT PORTAL OPEN!' : 'NORTHERN ARCHWAY PORTAL OPEN!';
      this.showBanner(
        `MINI-BOSS: ${ENEMY_CATALOG[this.track.miniBoss].name.toUpperCase()} · ${portalName}`,
        4.2,
      );
      this.pushCombatLog(
        arch.kind === 'er_doors'
          ? 'The Emergency double doors tore open — extract there when ready!'
          : 'The Northern Stone Archway ignited — extract through the arch when ready!',
        '#FBBF24',
      );
      this.audio.playSfx('boss');
    }
    if (prog >= m.shrine2 && !this.milestonesFired.has('shrine2')) {
      this.milestonesFired.add('shrine2');
      this.spawnRiskShrine();
    }
    if (prog >= m.beat2Ambush && !this.milestonesFired.has('beat2')) {
      this.milestonesFired.add('beat2');
      this.spawnElitePack(true);
      this.showBanner('LATE AMBUSH — HOLD THE LINE', 2.8);
    }
    if (prog >= m.mainBoss && !this.milestonesFired.has('mainboss')) {
      this.milestonesFired.add('mainboss');
      const isEncore = this.loopNumber >= 2;
      const arch = isEncore ? this.track.encoreMonsterBoss : this.track.mainBoss;
      this.bossLockActive = true;
      this.spawnBoss(arch, true, isEncore);
      this.showBanner(isEncore ? this.track.encoreBossHeader : this.track.mainBossHeader, 4.2);
      this.audio.playSfx('boss');
    }

    // Encore Loop 3+: randomized mid-song Mini-Boss or Archive Boss ambush drops!
    if (this.loopNumber >= 3 && this.encoreAmbushQueue.length > 0) {
      for (const ambush of this.encoreAmbushQueue) {
        if (!ambush.fired && prog >= ambush.prog) {
          ambush.fired = true;
          this.spawnBoss(ambush.arch, false, false);
          this.showBanner(
            `ENCORE ${this.loopNumber} AMBUSH — ${ENEMY_CATALOG[ambush.arch].name.toUpperCase()} DESCENDS!`,
            4.2,
          );
          this.pushCombatLog(
            `Encore ${this.loopNumber} Rogue Boss Ambush: ${ENEMY_CATALOG[ambush.arch].name}!`,
            '#FF4D94',
          );
          this.audio.playSfx('boss');
        }
      }
    }

    // Drain staggered enemies pouring out of active Perimeter Cliff Rifts
    for (let i = this.pendingIncursionQueue.length - 1; i >= 0; i -= 1) {
      const item = this.pendingIncursionQueue[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        this.pendingIncursionQueue.splice(i, 1);
        if (this.enemies.length < 58) {
          const jitterX = item.x + (Math.random() - 0.5) * 1.4;
          const jitterY = item.y + (Math.random() - 0.5) * 1.4;
          this.createEnemy(item.arch, jitterX, jitterY, false, false, item.hpBoost);
        }
      }
    }

    // Phased Beat-Quantized Pacing Director:
    // Phase 0 (Lv 1): Gentle intro ramp -> 1 scout, then 2, then 3, then 3-4 scouts
    // Phase 1 (First Level-Up -> Lv 2): Trigger first Edge-Incursion Pack
    // Phase 2+ (Rest of song): Beat-quantized spawns driven by active song section + Chorus Surge Drops
    const maxEnemies = this.activeShrineWaveTimer > 0 ? 56 : prog > 0.5 ? 48 : 42;

    if (this.level >= 2 && !this.firstPackTriggered) {
      this.firstPackTriggered = true;
      this.openingStage = 4;
      this.directorMode = 'stream';
      this.directorModeTimer = 8.5 + Math.random() * 4.0;
      this.beatSpawnCounter = 0;
      this.spawnEdgeIncursionPack(4 + Math.floor(Math.random() * 2), 1.0, 'FIRST INCURSION PACK BREACHING THE CLIFF EDGE!');
    }

    if (!this.firstPackTriggered) {
      this.openingTimer -= dt;
      const activeCount = this.enemies.length;
      if (this.openingStage === 0 && (activeCount === 0 || this.openingTimer <= 0)) {
        this.openingStage = 1;
        this.openingTimer = 5.0;
        for (let k = 0; k < 2; k += 1) this.spawnStandardEnemy(8.2 + Math.random() * 2.4);
      } else if (this.openingStage === 1 && (activeCount <= 1 || this.openingTimer <= 0)) {
        this.openingStage = 2;
        this.openingTimer = 5.4;
        for (let k = 0; k < 3; k += 1) this.spawnStandardEnemy(8.4 + Math.random() * 2.8);
      } else if (this.openingStage === 2 && (activeCount <= 1 || this.openingTimer <= 0)) {
        this.openingStage = 3;
        this.openingTimer = 5.6;
        const count = 3 + (Math.random() < 0.5 ? 1 : 0);
        for (let k = 0; k < count; k += 1) this.spawnStandardEnemy(8.6 + Math.random() * 3.0);
      } else if (this.openingStage >= 3 && activeCount < 3 && this.openingTimer <= 0) {
        this.openingTimer = 3.6;
        const need = Math.min(4 - activeCount, 2);
        for (let k = 0; k < need; k += 1) this.spawnStandardEnemy(8.8 + Math.random() * 3.0);
      }
      return;
    }

    // Phase 2+: Alternate steady beat-locked stream vs. edge rift pack incursions
    this.directorModeTimer -= dt;
    if (this.directorModeTimer <= 0) {
      if (this.directorMode === 'stream') {
        this.directorMode = 'incursion';
        this.directorModeTimer = Math.max(3.4, (4.8 + Math.random() * 2.2) / (1 + encoreIdx * 0.14));
        const packSize = Math.min(
          13,
          4 +
            Math.floor(prog * 4) +
            (this.level >= 5 ? 1 : 0) +
            Math.min(3, encoreIdx) +
            this.contractMods.extraSurgeFoes,
        );
        this.spawnEdgeIncursionPack(packSize, 1.04 + prog * 0.18 + encoreIdx * 0.1);
        if ((prog > 0.54 || encoreIdx >= 1) && Math.random() < (encoreIdx >= 1 ? 0.65 : 0.48)) {
          this.spawnEdgeIncursionPack(Math.max(3, packSize - 2), 1.12 + encoreIdx * 0.1);
        }
      } else {
        this.directorMode = 'stream';
        this.directorModeTimer = Math.max(4.6, (7.6 + Math.random() * 5.2) / (1 + encoreIdx * 0.18));
      }
    }

    // Beat-Quantized Standard Spawns: snap enemy arrivals cleanly onto the song's musical beats
    if (beatAdvanced && this.enemies.length < maxEnemies) {
      this.beatSpawnCounter += 1;
      const sectionBeats = activeSection?.beatsPerSpawn ?? (prog > 0.55 ? 2 : 3);
      const modeBeatAdjust = this.directorMode === 'incursion' ? 1.45 : 1.0;
      const shrineAdjust = this.activeShrineWaveTimer > 0 ? 0.55 : 1.0;
      const riskAndEncoreDiv =
        (1 + this.profile.selectedRiskTier * 0.14) * (1 + Math.min(0.65, encoreIdx * 0.22));
      const beatsNeeded = Math.max(
        1,
        Math.round((sectionBeats * modeBeatAdjust * shrineAdjust) / riskAndEncoreDiv),
      );
      if (this.beatSpawnCounter >= beatsNeeded) {
        this.beatSpawnCounter = 0;
        this.spawnStandardEnemy();
        // On high-intensity Chorus/Climax downbeats (or Shrine surge), drop a tight rhythmic pair
        const isHighIntensity =
          activeSection?.kind === 'chorus' ||
          activeSection?.kind === 'climax' ||
          this.activeShrineWaveTimer > 0;
        if (
          isHighIntensity &&
          beatIndex % 4 === 0 &&
          this.enemies.length < maxEnemies - 2 &&
          (prog >= 0.42 || encoreIdx >= 1)
        ) {
          this.spawnStandardEnemy(10.2 + Math.random() * 3.4);
        }
      }
    }
  }

  private getDifficultyScale(): number {
    // Seamless Monotonic Encore Scaling:
    // totalProg = (loopNumber - 1) + songProgress, so Encore Loop N+1 begins at the EXACT peak
    // difficulty where Loop N ended (zero reset dip!) and escalates continuously for long-term pushes.
    const prog = Math.min(1, this.songTime / Math.max(1, this.songDuration));
    const totalProg = Math.max(0, this.loopNumber - 1) + prog;
    const lvFactor = Math.max(0, this.level - 1) * 0.085;
    const monotonicCurve =
      1.04 + totalProg * 1.18 + Math.pow(totalProg, 1.62) * 0.88 + lvFactor;
    return monotonicCurve * (1 + this.profile.selectedRiskTier * 0.34);
  }

  private pickWeightedStandardEnemy(): EnemyArchetype {
    const roster = this.track.standardRoster;
    if (roster.length <= 1) return roster[0];
    const prog = Math.min(1, this.songTime / Math.max(1, this.songDuration));
    const encoreIdx = Math.max(0, this.loopNumber - 1);

    // Tier 1 Cannon Fodder (1 XP) is most common, Tier 2 Specialist (3 XP) moderate, Tier 3 Heavy (5 XP) rarer
    const t1 = roster.filter((a) => ENEMY_CATALOG[a].xpTier === 1);
    const t2 = roster.filter((a) => ENEMY_CATALOG[a].xpTier === 2);
    const t3 = roster.filter((a) => ENEMY_CATALOG[a].xpTier === 3);

    const w1 = encoreIdx > 0 ? 0.44 : prog < 0.32 ? 0.68 : 0.56;
    const w2 = encoreIdx > 0 ? 0.34 : prog < 0.32 ? 0.24 : 0.29;
    const roll = Math.random();

    if (roll < w1 && t1.length > 0) return t1[Math.floor(Math.random() * t1.length)];
    if (roll < w1 + w2 && t2.length > 0) return t2[Math.floor(Math.random() * t2.length)];
    if (t3.length > 0) return t3[Math.floor(Math.random() * t3.length)];
    return roster[Math.floor(Math.random() * roster.length)];
  }

  private spawnStandardEnemy(forcedDist?: number): void {
    const arch = this.pickWeightedStandardEnemy();
    const ang = Math.random() * Math.PI * 2;
    const dist = forcedDist ?? (9.2 + Math.random() * 4.4);
    const pos = this.findClearPosition(this.px + Math.cos(ang) * dist, this.py + Math.sin(ang) * dist, 0.7, 1.8);
    this.createEnemy(arch, pos.x, pos.y, false, false);
  }

  private spawnEdgeIncursionPack(count: number, hpBoost = 1, customLog?: string): void {
    const edgePt = pickJaggedEdgeIncursionPoint(this.boundaryPoints, this.px, this.py);
    const spawnPos = this.findClearPosition(edgePt.spawnX, edgePt.spawnY, 1.0, 1.4);
    this.vfx.push({
      kind: 'edgeRift',
      x: edgePt.edgeX,
      y: edgePt.edgeY,
      radius: 2.35,
      color: '#FB7185',
      life: 2.35,
      maxLife: 2.35,
      skillKey: 'EdgeIncursion',
    });
    this.audio.playSfx('incursion');
    this.pushCombatLog(customLog ?? `Edge Incursion: ${count} foes emerging from the rift!`, '#FB7185');
    for (let i = 0; i < count; i += 1) {
      this.pendingIncursionQueue.push({
        delay: 0.28 + i * 0.2,
        x: spawnPos.x,
        y: spawnPos.y,
        hpBoost,
        arch: this.pickWeightedStandardEnemy(),
      });
    }
  }

  private spawnElitePack(isLate: boolean): void {
    const encoreBonus = Math.min(3, Math.max(0, this.loopNumber - 1));
    const count = (isLate ? 7 : 5) + encoreBonus;
    this.spawnEdgeIncursionPack(
      count,
      1.38 + encoreBonus * 0.12,
      isLate ? 'LATE AMBUSH PACK POURING FROM THE RIFT!' : 'ELITE PACK BREACHING THE JAGGED EDGE!',
    );
  }

  private spawnBoss(arch: EnemyArchetype, isMainBoss: boolean, isMonsterBoss: boolean): void {
    const ang = Math.random() * Math.PI * 2;
    const pos = this.findClearPosition(this.px + Math.cos(ang) * 9.6, this.py + Math.sin(ang) * 9.6, 1.35, 2.4);
    this.createEnemy(arch, pos.x, pos.y, isMainBoss, isMonsterBoss);
    this.pushCombatLog(`BOSS ENTERED: ${ENEMY_CATALOG[arch].name}`, '#FF4D94');
  }

  private createEnemy(
    arch: EnemyArchetype,
    x: number,
    y: number,
    isMainBoss: boolean,
    isMonsterBoss: boolean,
    hpBoost = 1,
  ): void {
    const def = ENEMY_CATALOG[arch];
    const safe = this.findClearPosition(x, y, def.hitRadius, 1.4);
    const scale = this.getDifficultyScale();
    const prog = Math.min(1, this.songTime / Math.max(1, this.songDuration));
    const totalProg = Math.max(0, this.loopNumber - 1) + prog;
    const bossPresenceMult = isMainBoss ? 1.32 : def.isBoss ? 1.15 : 1;
    const maxHp = Math.round(
      def.baseHp * scale * hpBoost * bossPresenceMult * this.contractMods.enemyHpMult,
    );
    // Seamless monotonic damage & speed curves across Encore boundaries (zero reset dips!)
    const monotonicDmgMult = 1.18 + totalProg * 0.62 + Math.pow(totalProg, 1.32) * 0.24;
    const monotonicSpdMult = Math.min(1.85, 1.04 + totalProg * 0.16);
    this.enemies.push({
      id: this.nextId++,
      archetype: arch,
      x: safe.x,
      y: safe.y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      damage:
        def.baseDamage *
        (1 + this.profile.selectedRiskTier * 0.28) *
        monotonicDmgMult *
        this.contractMods.enemyDmgMult,
      speed: def.speed * monotonicSpdMult * this.contractMods.enemySpeedMult,
      hitRadius: def.hitRadius,
      visualSize: def.visualSize,
      isBoss: def.isBoss,
      isMainBoss,
      isMonsterBoss,
      isEnraged: false,
      hitFlash: 0,
      armorMeltTimer: 0,
      stunTimer: 0,
      bleedTimer: 0,
      bleedDps: 0,
      bleedSkillKey: undefined,
      tetherTimer: 0,
      slowTimer: 0,
      aiTimer: Math.random() * 2,
      attackCooldown: 1.6 + Math.random() * 1.2,
      telegraphTimer: 0,
      telegraphDuration: 0.72,
      telegraphX: safe.x,
      telegraphY: safe.y,
      telegraphRadius: 0,
      casterAimTimer: 0,
      casterAimAngle: 0,
      facingRight: safe.x < this.px,
      resonanceStored: 0,
      resonanceTimer: 0,
    });
    // Glitch Rift spawn portal flash
    this.vfx.push({
      kind: 'ring',
      x: safe.x,
      y: safe.y,
      radius: def.isBoss ? 2.4 : 1.05,
      color: def.isBoss ? '#FF4D94' : '#A855F7',
      life: 0.34,
      maxLife: 0.34,
    });
  }

  private spawnRiskShrine(): void {
    const pads = this.currentLayout.shrinePads;
    const pad = pads[this.shrines.length % pads.length];
    const pos = this.findClearPosition(pad.x, pad.y, 1.2, 2.8);
    const usedRites = new Set(this.shrines.map((s) => s.rite.id));
    const availableRites = RISK_SHRINE_RITES.filter((r) => !usedRites.has(r.id));
    const pool = availableRites.length > 0 ? availableRites : RISK_SHRINE_RITES;
    const rite = pool[Math.floor(Math.random() * pool.length)];

    this.shrines.push({
      id: this.nextId++,
      x: pos.x,
      y: pos.y,
      charge: 0,
      chargeDuration: 2.5,
      activated: false,
      pulsePhase: 0,
      rite,
    });
    this.showBanner(`BLOOD ALTAR MANIFESTED: ${rite.title.toUpperCase()} — APPROACH TO INSPECT RITE`, 3.8);
    this.pushCombatLog(`Gothic Risk Shrine (${rite.title}) manifested — approach to read Curse & Reward!`, '#C084FC');
    this.audio.playSfx('shrine');
  }

  private updateShrines(dt: number): void {
    const channelBoost = this.hasKeystone('ks_rift_harvester') ? 1.35 : 1.0;
    for (const s of this.shrines) {
      s.pulsePhase += dt * 3.0;
      if (s.activated) continue;
      const dist = Math.hypot(this.px - s.x, this.py - s.y);
      if (dist <= 2.4) {
        s.charge = Math.min(1, s.charge + (dt * channelBoost) / s.chargeDuration);
        if (s.charge >= 1) {
          s.activated = true;
          const rite = s.rite;
          this.riskShrineBonusXp += rite.bonusXpFrac;
          this.activeShrineWaveTimer = Math.max(this.activeShrineWaveTimer, rite.surgeDurationSec);
          this.audio.playSfx('shrine');
          this.triggerShake(7, 0.28);
          this.callbacks.onTacticalEvent?.('shrine_cleared');

          // Apply explicit Blood Tithe curse if this Rite has an HP tax (never lethal — clamps to >= 15% HP)
          if (rite.hpTaxFrac && rite.hpTaxFrac > 0) {
            const hpCost = Math.round(this.maxHp * rite.hpTaxFrac);
            this.hp = Math.max(Math.round(this.maxHp * 0.15), this.hp - hpCost);
            this.floatingTexts.push({
              x: this.px,
              y: this.py - 0.9,
              vy: -1.3,
              text: `-${hpCost} BLOOD TITHE`,
              color: '#FB7185',
              life: 1.0,
              maxLife: 1.0,
              big: true,
            });
          }

          // Tactical Ability: Sanguine Harvest restores 14% Max HP & 20% Max MP on Shrine activation
          if (this.hasTacticalAbility('sanguine_harvest')) {
            this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.14);
            this.mp = Math.min(this.maxMp, this.mp + this.maxMp * 0.2);
            this.pushCombatLog('Sanguine Harvest: +14% HP & +20% MP!', '#4ADE80');
          }

          if (rite.bonusShards > 0) {
            this.callbacks.onShrineBonusShards?.(rite.bonusShards, rite.title);
          }

          this.showBanner(
            `${rite.title.toUpperCase()} IGNITED! ${rite.rewardSummary.toUpperCase()}`,
            4.2,
          );
          this.pushCombatLog(`${rite.title} ignited: ${rite.rewardSummary}`, '#FDE68A');
          this.vfx.push({
            kind: 'ring',
            x: s.x,
            y: s.y,
            radius: 4.6,
            color: '#E11D48',
            life: 0.6,
            maxLife: 0.6,
          });
          this.pickups.push({
            id: this.nextId++,
            kind: 'chest',
            x: s.x + 0.9,
            y: s.y + 0.6,
            value: 1,
            magnetized: false,
            isBossChest: true,
            life: 90,
          });
          if (rite.extraAmbushCount > 0) {
            this.spawnEdgeIncursionPack(
              rite.extraAmbushCount + Math.min(3, Math.max(0, this.loopNumber - 1)),
              (rite.enemyHpBoost ?? 1.25) + Math.max(0, this.loopNumber - 1) * 0.14,
              `${rite.title.toUpperCase()} CURSE — ${rite.extraAmbushCount} ELITE FOES UNLEASHED!`,
            );
          }
        }
      } else {
        s.charge = Math.max(0, s.charge - dt * 0.55);
      }
    }
  }

  private updateHalfwayPortal(dt: number): void {
    if (!this.halfwayPortal.active || this.ended) return;
    if (this.halfwayPortal.cooldown > 0) {
      this.halfwayPortal.cooldown = Math.max(0, this.halfwayPortal.cooldown - dt);
      return;
    }
    const channelBoost = this.hasKeystone('ks_rift_harvester') ? 1.45 : 1.0;
    const dist = Math.hypot(this.px - this.halfwayPortal.x, this.py - this.halfwayPortal.y);
    if (dist <= 2.45) {
      this.halfwayPortal.charge = Math.min(1, this.halfwayPortal.charge + (dt * channelBoost) / 1.8);
      if (this.halfwayPortal.charge >= 1) {
        this.halfwayPortal.charge = 0;
        this.halfwayPortal.cooldown = 3.5;
        this.audio.playSfx('extract');
        this.callbacks.onExtractionReady(false, true);
      }
    } else {
      this.halfwayPortal.charge = Math.max(0, this.halfwayPortal.charge - dt * 0.5);
    }
  }

  private updateAutoSkills(dt: number): void {
    const haste = this.getAttackSpeedMult();
    const zeroMp = this.overclockTimer > 0 && this.pickedFlags.has('ab_overclock_mythic');
    const echoMult = this.holoCloneTimer > 0 ? 1.55 : 1.0;

    // 1. GlitchBolt
    if (this.unlockedSkills.has('GlitchBolt')) {
      this.skillTimers.GlitchBolt -= dt * haste;
      if (this.skillTimers.GlitchBolt <= 0) {
        const target = this.findNearestEnemy(this.px, this.py, 12.5);
        if (target) {
          this.skillTimers.GlitchBolt = this.getSkillCooldown('GlitchBolt');
          this.fireGlitchBolt(target, echoMult);
        }
      }
    }

    // 2. PhysicalStab (exact trigger-to-hit reach parity!)
    if (this.unlockedSkills.has('PhysicalStab')) {
      this.skillTimers.PhysicalStab -= dt * haste;
      if (this.skillTimers.PhysicalStab <= 0) {
        const reach = this.getPhysicalStabReach(this.momentumStacks);
        const target = this.findNearestEnemy(this.px, this.py, reach);
        if (target) {
          this.skillTimers.PhysicalStab = this.getSkillCooldown('PhysicalStab');
          this.firePhysicalStab(target, echoMult);
        }
      }
    }

    // 3. VoidSpark
    if (this.unlockedSkills.has('VoidSpark')) {
      this.skillTimers.VoidSpark -= dt * haste;
      const cost = zeroMp ? 0 : CORE_SKILLS.VoidSpark.mpCost;
      if (this.skillTimers.VoidSpark <= 0 && this.mp >= cost) {
        const target = this.findNearestEnemy(this.px, this.py, 11);
        if (target) {
          this.mp -= cost;
          this.skillTimers.VoidSpark = this.getSkillCooldown('VoidSpark');
          this.fireVoidSpark(target, echoMult);
        }
      }
    }

    // 4. EmberHex
    if (this.unlockedSkills.has('EmberHex')) {
      this.skillTimers.EmberHex -= dt * haste;
      const cost = zeroMp ? 0 : CORE_SKILLS.EmberHex.mpCost;
      if (this.skillTimers.EmberHex <= 0 && this.mp >= cost) {
        const target = this.findNearestEnemy(this.px, this.py, 10.5);
        if (target) {
          this.mp -= cost;
          this.skillTimers.EmberHex = this.getSkillCooldown('EmberHex');
          this.fireEmberHex(target, echoMult);
        }
      }
    }

    // 5. BlightOrb
    if (this.unlockedSkills.has('BlightOrb')) {
      this.skillTimers.BlightOrb -= dt * haste;
      const cost = zeroMp ? 0 : CORE_SKILLS.BlightOrb.mpCost;
      if (this.skillTimers.BlightOrb <= 0 && this.mp >= cost) {
        const target = this.findNearestEnemy(this.px, this.py, 12);
        if (target) {
          this.mp -= cost;
          this.skillTimers.BlightOrb = this.getSkillCooldown('BlightOrb');
          this.fireBlightOrb(target, echoMult);
        }
      }
    }

    // 6. RiftPulse
    if (this.unlockedSkills.has('RiftPulse')) {
      this.skillTimers.RiftPulse -= dt * haste;
      const cost = zeroMp ? 0 : CORE_SKILLS.RiftPulse.mpCost;
      if (this.skillTimers.RiftPulse <= 0 && this.mp >= cost && this.enemies.length > 0) {
        const near = this.findNearestEnemy(this.px, this.py, 5.2 * this.getAreaScale('RiftPulse'));
        if (near) {
          this.mp -= cost;
          this.skillTimers.RiftPulse = this.getSkillCooldown('RiftPulse');
          this.fireRiftPulse(echoMult);
        }
      }
    }

    // 7. PhantomOrbit (accelerated by Orbital Resonance keystone)
    if (this.unlockedSkills.has('PhantomOrbit')) {
      const poMod = this.skillMods.PhantomOrbit;
      const resonanceBoost = this.orbitalResonanceTimer > 0 ? 1.45 : 1.0;
      const spin = 2.6 * (1 + poMod.spinSpeedPct / 100) * resonanceBoost;
      this.orbitAngle += dt * spin;
      this.skillTimers.PhantomOrbit -= dt;
      if (this.skillTimers.PhantomOrbit <= 0) {
        this.skillTimers.PhantomOrbit = 0.24;
        this.tickPhantomOrbit(echoMult);
      }
      if (poMod.echoNova) {
        this.spectralNovaTimer -= dt;
        if (this.spectralNovaTimer <= 0) {
          this.spectralNovaTimer = 5.5;
          const dmg = this.getMagicAtk() * 1.3 * this.getSkillLevelMult('PhantomOrbit');
          const poTags = this.buildSkillVfxTags('PhantomOrbit', { echoNova: true });
          for (let i = 0; i < 8; i += 1) {
            const ang = (i / 8) * Math.PI * 2;
            this.projectiles.push({
              id: this.nextId++,
              x: this.px,
              y: this.py,
              vx: Math.cos(ang) * 9.5,
              vy: Math.sin(ang) * 9.5,
              radius: 0.3,
              damage: dmg,
              isCrit: poMod.guaranteeCrit || Math.random() * 100 < this.getCritChance('PhantomOrbit'),
              pierce: 3,
              life: 1.2,
              color: '#2DD4BF',
              skillKey: 'PhantomOrbit',
              hitIds: new Set(),
              vfxTags: poTags,
            });
          }
        }
      }
    }

    // 8. RivetShot
    if (this.unlockedSkills.has('RivetShot')) {
      this.skillTimers.RivetShot -= dt * haste;
      if (this.skillTimers.RivetShot <= 0) {
        const target = this.findNearestEnemy(this.px, this.py, 12);
        if (target) {
          this.skillTimers.RivetShot = this.getSkillCooldown('RivetShot');
          this.fireRivetShot(target, echoMult);
        }
      }
    }

    // 9. CableLash
    if (this.unlockedSkills.has('CableLash')) {
      this.skillTimers.CableLash -= dt * haste;
      if (this.skillTimers.CableLash <= 0) {
        const momReach = 1 + (this.hasKeystone('ks_kinetic_cleave') ? this.momentumStacks * 0.1 : 0);
        const reach = (4.0 + this.cableExtraReach) * this.getAreaScale('CableLash') * momReach;
        const target = this.findNearestEnemy(this.px, this.py, reach);
        if (target) {
          this.skillTimers.CableLash = this.getSkillCooldown('CableLash');
          this.fireCableLash(target, reach, echoMult);
        }
      }
    }
  }

  private getPhysicalStabReach(momentum = 0): number {
    const mod = this.skillMods.PhysicalStab;
    const base = mod.whirlwind ? 3.55 : mod.wideArc ? 3.25 : 2.95;
    const momMult = this.hasKeystone('ks_kinetic_cleave') ? 1 + momentum * 0.1 : 1;
    return base * this.getAreaScale('PhysicalStab') * momMult;
  }

  private triggerSpellbladeOnMeleeHit(): void {
    if (!this.hasKeystone('ks_spellblade_conduit')) return;
    this.spellbladeCharged = true;
    const magicSkills: CoreSkillId[] = ['GlitchBolt', 'VoidSpark', 'EmberHex', 'BlightOrb', 'RiftPulse'];
    for (const sk of magicSkills) {
      if (this.unlockedSkills.has(sk)) {
        this.skillTimers[sk] = Math.max(0, this.skillTimers[sk] - 0.25);
      }
    }
  }

  private applyVenomEdge(e: EnemyEntity, baseDmg: number, skillKey: string): void {
    if (!this.hasKeystone('ks_venom_edge')) return;
    e.armorMeltTimer = Math.max(e.armorMeltTimer, 3.5);
    e.bleedTimer = Math.max(e.bleedTimer, 3.2);
    const dps = baseDmg * 0.25;
    if (dps >= e.bleedDps) {
      e.bleedDps = dps;
      e.bleedSkillKey = skillKey;
    }
  }

  private fireGlitchBolt(target: EnemyEntity, echoMult: number): void {
    const mod = this.skillMods.GlitchBolt;
    const ang = Math.atan2(target.y - this.py, target.x - this.px);
    const wasSpellblade = this.spellbladeCharged;
    const dmg =
      this.getMagicAtk() *
      CORE_SKILLS.GlitchBolt.baseDamageScale *
      this.getSkillLevelMult('GlitchBolt') *
      this.consumeSpellbladeMult() *
      echoMult;
    const tags = this.buildSkillVfxTags('GlitchBolt', { spellblade: wasSpellblade });

    const totalBolts = Math.min(5, 1 + mod.extraProj);
    const spreadStep = 0.11;
    for (let i = 0; i < totalBolts; i += 1) {
      const off = (i - (totalBolts - 1) / 2) * spreadStep;
      const a = ang + off;
      this.projectiles.push({
        id: this.nextId++,
        x: this.px,
        y: this.py,
        vx: Math.cos(a) * 13.5,
        vy: Math.sin(a) * 13.5,
        radius: 0.28,
        damage: dmg,
        isCrit: mod.guaranteeCrit || Math.random() * 100 < this.getCritChance('GlitchBolt'),
        pierce: 1 + mod.pierce,
        life: 1.4,
        color: mod.guaranteeCrit ? '#FF4D94' : '#A855F7',
        skillKey: 'GlitchBolt',
        isGlitchBolt: true,
        armorMelt: mod.armorMelt,
        hitIds: new Set(),
        vfxTags: tags,
      });
    }
    this.audio.playSfx('bolt');
  }

  private firePhysicalStab(target: EnemyEntity, echoMult: number): void {
    const mod = this.skillMods.PhysicalStab;
    const consumedStacks = this.hasKeystone('ks_kinetic_cleave') ? this.momentumStacks : 0;
    if (consumedStacks > 0) this.momentumStacks = 0;

    const ang = Math.atan2(target.y - this.py, target.x - this.px);
    const reach = this.getPhysicalStabReach(consumedStacks);
    // Tight 90-degree front cone (±45° = Math.PI * 0.25) unless upgraded to Wide Arc or Whirlwind
    const halfCone = mod.whirlwind ? Math.PI : mod.wideArc ? Math.PI * 0.42 : Math.PI * 0.25;
    const dmg =
      this.getPhysAtk() *
      CORE_SKILLS.PhysicalStab.baseDamageScale *
      this.getSkillLevelMult('PhysicalStab') *
      (1 + consumedStacks * 0.12) *
      echoMult;
    const tags = this.buildSkillVfxTags('PhysicalStab', { momentumStacks: consumedStacks });

    const swings = mod.doubleCast ? 2 : 1;
    let hitAny = false;
    for (let sw = 0; sw < swings; sw += 1) {
      const swingScale = sw === 0 ? 1 : 0.72;
      for (const e of this.enemies) {
        const dx = e.x - this.px;
        const dy = e.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > reach + e.hitRadius) continue;
        if (!mod.whirlwind && d > 0.95) {
          const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - ang), Math.cos(Math.atan2(dy, dx) - ang)));
          if (diff > halfCone) continue;
        }
        const isCrit = mod.guaranteeCrit || Math.random() * 100 < this.getCritChance('PhysicalStab');
        const comboPower = 1 + (this.bagSnap.resonanceComboPct ?? 0) / 100;
        const shatterMult =
          this.pickedFlags.has('combo_gravity_shatter') &&
          this.unlockedSkills.has('RiftPulse') &&
          (e.stunTimer > 0 || e.armorMeltTimer > 0)
            ? 1 + 0.32 * comboPower
            : 1;
        this.damageEnemy(e, dmg * swingScale * shatterMult, isCrit, 'PhysicalStab', mod.armorMelt);
        this.applyVenomEdge(e, dmg * swingScale, 'PhysicalStab');
        if (this.hasMythic('ReaperButcher') && !e.isBoss && e.hp > 0 && e.hp / e.maxHp <= 0.16) {
          this.damageEnemy(e, e.hp + 10, true, 'PhysicalStab', false);
          this.floatingTexts.push({
            x: e.x,
            y: e.y - 0.5,
            vy: -1.5,
            text: 'EXECUTE',
            color: '#FF4D94',
            life: 0.7,
            maxLife: 0.7,
            big: true,
          });
        }
        hitAny = true;
      }
    }

    if (hitAny) {
      const baseSiphon = this.pickedFlags.has('combo_siphon_conduit') ? 4.5 : 3.0;
      this.addSiphon(baseSiphon + mod.siphonBonus);
      this.triggerSpellbladeOnMeleeHit();
      if (this.pickedFlags.has('combo_siphon_conduit')) {
        this.boostCooldown = Math.max(0, this.boostCooldown - 0.25);
      }
    }

    if (this.hasMythic('ReaperButcher')) {
      this.projectiles.push({
        id: this.nextId++,
        x: this.px + Math.cos(ang) * 0.8,
        y: this.py + Math.sin(ang) * 0.8,
        vx: Math.cos(ang) * 11,
        vy: Math.sin(ang) * 11,
        radius: 0.55,
        damage: dmg * 0.8,
        isCrit: true,
        pierce: 4,
        life: 0.7,
        color: '#FF4D94',
        skillKey: 'PhysicalStab',
        hitIds: new Set(),
        vfxTags: { ...tags, mythicCapstone: true },
      });
    }

    this.vfx.push({
      kind: 'cone',
      x: this.px,
      y: this.py,
      angle: ang,
      arc: halfCone * 2,
      radius: reach,
      color: mod.whirlwind ? '#FF4D94' : '#F43F5E',
      life: 0.24,
      maxLife: 0.24,
      skillKey: 'PhysicalStab',
      vfxTags: tags,
    });
    this.audio.playSfx('hit');
  }

  private fireVoidSpark(first: EnemyEntity, echoMult: number, overrideBounces?: number, originX?: number, originY?: number): void {
    const mod = this.skillMods.VoidSpark;
    const chains = overrideBounces ? 1 : mod.doubleCast ? 2 : 1;
    const bounces = overrideBounces ?? 3 + this.voidSparkExtraBounces + mod.bounces;
    const wasSpellblade = this.spellbladeCharged;
    const dmg =
      this.getMagicAtk() *
      CORE_SKILLS.VoidSpark.baseDamageScale *
      this.getSkillLevelMult('VoidSpark') *
      this.consumeSpellbladeMult() *
      echoMult;
    const tags = this.buildSkillVfxTags('VoidSpark', {
      spellblade: wasSpellblade,
      arcRail: Boolean(overrideBounces && this.hasKeystone('ks_arc_rail')),
    });

    for (let c = 0; c < chains; c += 1) {
      let currX = originX ?? this.px;
      let currY = originY ?? this.py;
      const visited = new Set<number>();
      let target: EnemyEntity | null = c === 0 ? first : this.findNearestEnemy(this.px, this.py, 11, new Set([first.id])) ?? first;
      const chainScale = c === 0 ? 1 : 0.72;

      for (let b = 0; b < bounces; b += 1) {
        if (!target) {
          target = this.findNearestEnemy(currX, currY, 6.2 * this.getAreaScale('VoidSpark'), visited);
          if (!target && mod.soloLoop && first.hp > 0) {
            target = first;
          }
        }
        if (!target) break;
        visited.add(target.id);

        const isCrit = mod.guaranteeCrit || Math.random() * 100 < this.getCritChance('VoidSpark');
        const soloMult = mod.soloLoop && target.id === first.id && b > 0 ? 1 + b * 0.22 : 1;
        this.damageEnemy(target, dmg * chainScale * soloMult, isCrit, 'VoidSpark', mod.armorMelt);
        if (mod.siphonBonus > 0) this.addSiphon(mod.siphonBonus);

        this.vfx.push({
          kind: 'line',
          x: currX,
          y: currY,
          x2: target.x,
          y2: target.y,
          color: mod.guaranteeCrit ? '#FF4D94' : '#38BDF8',
          life: 0.22,
          maxLife: 0.22,
          width: 2.6,
          skillKey: 'VoidSpark',
          vfxTags: tags,
        });

        // Synergy Parity: splitOnHit forks a secondary spark to another nearby enemy
        if (mod.splitOnHit && b === 0) {
          const fork = this.findNearestEnemy(target.x, target.y, 5.2, visited);
          if (fork) {
            visited.add(fork.id);
            this.damageEnemy(fork, dmg * 0.55, isCrit, 'VoidSpark', mod.armorMelt);
            this.vfx.push({
              kind: 'line',
              x: target.x,
              y: target.y,
              x2: fork.x,
              y2: fork.y,
              color: '#7DD3FC',
              life: 0.18,
              maxLife: 0.18,
              width: 2.0,
              skillKey: 'VoidSpark',
              vfxTags: tags,
            });
          }
        }

        if (this.hasMythic('TeslaSingularity') && b === 3 && first.hp > 0) {
          this.vfx.push({
            kind: 'line',
            x: target.x,
            y: target.y,
            x2: first.x,
            y2: first.y,
            color: '#FF4D94',
            life: 0.28,
            maxLife: 0.28,
            width: 4,
            skillKey: 'VoidSpark',
            vfxTags: { ...tags, mythicCapstone: true },
          });
          this.vfx.push({
            kind: 'ring',
            x: first.x,
            y: first.y,
            radius: 2.6,
            color: '#FF4D94',
            life: 0.35,
            maxLife: 0.35,
            skillKey: 'VoidSpark',
            vfxTags: { ...tags, mythicCapstone: true },
          });
          for (const e of this.enemies) {
            if (Math.hypot(e.x - first.x, e.y - first.y) <= 2.6) {
              this.damageEnemy(e, dmg * 1.55, true, 'VoidSpark', true);
            }
          }
        }

        currX = target.x;
        currY = target.y;
        target = null;
      }
    }
    this.audio.playSfx('lightning');
  }

  private fireEmberHex(target: EnemyEntity, echoMult: number): void {
    const mod = this.skillMods.EmberHex;
    const radius = 1.95 * this.getAreaScale('EmberHex');
    const wasSpellblade = this.spellbladeCharged;
    const dmg =
      this.getMagicAtk() *
      CORE_SKILLS.EmberHex.baseDamageScale *
      this.getSkillLevelMult('EmberHex') *
      (this.pickedFlags.has('combo_blight_ignition') ? 1.35 : 1) *
      this.consumeSpellbladeMult() *
      echoMult;
    const tags = this.buildSkillVfxTags('EmberHex', { spellblade: wasSpellblade });

    const casts = mod.doubleCast ? 2 : 1;
    for (let c = 0; c < casts; c += 1) {
      const offX = c === 0 ? 0 : (Math.random() - 0.5) * 1.4;
      const offY = c === 0 ? 0 : (Math.random() - 0.5) * 1.4;
      this.zones.push({
        x: target.x + offX,
        y: target.y + offY,
        radius,
        life: 0.42 + c * 0.22,
        maxLife: 0.42 + c * 0.22,
        dps: 0,
        tickTimer: 99,
        color: mod.guaranteeCrit ? '#FF4D94' : '#F59E0B',
        kind: 'emberDelay',
        skillKey: 'EmberHex',
        detonateDamage: dmg * (c === 0 ? 1 : 0.72),
        armorMelt: mod.armorMelt || this.pickedFlags.has('combo_blight_ignition'),
        vfxTags: tags,
      });
    }
  }

  private fireBlightOrb(target: EnemyEntity, echoMult: number): void {
    const mod = this.skillMods.BlightOrb;
    const ang = Math.atan2(target.y - this.py, target.x - this.px);
    const wasSpellblade = this.spellbladeCharged;
    const dmg =
      this.getMagicAtk() *
      CORE_SKILLS.BlightOrb.baseDamageScale *
      this.getSkillLevelMult('BlightOrb') *
      this.consumeSpellbladeMult() *
      echoMult;
    const tags = this.buildSkillVfxTags('BlightOrb', { spellblade: wasSpellblade });

    const totalOrbs = Math.min(3, 1 + mod.extraProj);
    for (let i = 0; i < totalOrbs; i += 1) {
      const off = (i - (totalOrbs - 1) / 2) * 0.35;
      const a = ang + off;
      this.projectiles.push({
        id: this.nextId++,
        x: this.px,
        y: this.py,
        vx: Math.cos(a) * 4.2,
        vy: Math.sin(a) * 4.2,
        radius: 0.98 * this.getAreaScale('BlightOrb'),
        damage: dmg,
        isCrit: mod.guaranteeCrit,
        pierce: 99,
        life: 3.4,
        color: '#22C55E',
        skillKey: 'BlightOrb',
        isBlightOrb: true,
        blightTick: 0.05,
        armorMelt: mod.armorMelt,
        hitIds: new Set(),
        vfxTags: tags,
      });
    }
  }

  private fireRiftPulse(echoMult: number): void {
    const mod = this.skillMods.RiftPulse;
    const radius = (3.8 + this.riftExtraRadius * 2) * this.getAreaScale('RiftPulse');
    const gravity = mod.pullInward || this.hasMythic('EventHorizon');
    const wasSpellblade = this.spellbladeCharged;
    const dmg =
      this.getMagicAtk() *
      CORE_SKILLS.RiftPulse.baseDamageScale *
      this.getSkillLevelMult('RiftPulse') *
      this.consumeSpellbladeMult() *
      echoMult;

    // Keystone: Orbital Resonance boosts Phantom Orbit speed & blade count for 3.5s
    if (this.hasKeystone('ks_orbital_resonance')) {
      this.orbitalResonanceTimer = 3.5;
    }

    const tags = this.buildSkillVfxTags('RiftPulse', {
      singularity: gravity,
      spellblade: wasSpellblade,
      orbitalResonance: this.orbitalResonanceTimer > 0,
    });
    this.executeRiftWave(radius, dmg, gravity, tags);

    if (this.hasMythic('EventHorizon') || mod.doubleCast) {
      this.zones.push({
        x: this.px,
        y: this.py,
        radius: radius * 0.92,
        life: 0.34,
        maxLife: 0.34,
        dps: 0,
        tickTimer: 99,
        color: '#FF4D94',
        kind: 'emberDelay',
        skillKey: 'RiftPulse',
        detonateDamage: dmg * 0.78,
        armorMelt: true,
        vfxTags: tags,
      });
    }
  }

  private executeRiftWave(
    radius: number,
    dmg: number,
    pullIn: boolean,
    tags?: AttackVisualTags,
  ): void {
    const mod = this.skillMods.RiftPulse;
    const resolvedTags = tags ?? this.buildSkillVfxTags('RiftPulse', { singularity: pullIn });
    let hits = 0;
    for (const e of this.enemies) {
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const d = Math.hypot(dx, dy);
      if (d > radius + e.hitRadius) continue;
      const isCrit = mod.guaranteeCrit || pullIn || Math.random() * 100 < this.getCritChance('RiftPulse');
      this.damageEnemy(e, dmg, isCrit, 'RiftPulse', mod.armorMelt);
      hits += 1;
      if (d > 0.1) {
        const push = pullIn ? -0.9 : 1.15;
        const pushed = this.findClearPosition(e.x + (dx / d) * push, e.y + (dy / d) * push, e.hitRadius, 1.1);
        e.x = pushed.x;
        e.y = pushed.y;
      }
      if (pullIn) e.stunTimer = Math.max(e.stunTimer, 0.55);
      // Cross-Skill Combo: Singularity Surge discharges chain lightning across pulled foes
      if (
        hits <= 2 &&
        this.pickedFlags.has('combo_singularity_surge') &&
        this.unlockedSkills.has('VoidSpark')
      ) {
        const comboPower = 1 + (this.bagSnap.resonanceComboPct ?? 0) / 100;
        this.fireVoidSpark(e, 0.58 * comboPower, 2, e.x, e.y);
      }
    }
    if (hits > 0 && mod.siphonBonus > 0) this.addSiphon(mod.siphonBonus * Math.min(4, hits));
    // Synergy Parity: splitOnHit fires 4 radial gravity shards
    if (hits > 0 && mod.splitOnHit) {
      for (let k = 0; k < 4; k += 1) {
        const a = (k / 4) * Math.PI * 2 + this.simTime;
        this.projectiles.push({
          id: this.nextId++,
          x: this.px,
          y: this.py,
          vx: Math.cos(a) * 11,
          vy: Math.sin(a) * 11,
          radius: 0.24,
          damage: dmg * 0.45,
          isCrit: false,
          pierce: 2,
          life: 0.75,
          color: '#818CF8',
          skillKey: 'RiftPulse',
          isSplitShard: true,
          hitIds: new Set(),
          vfxTags: resolvedTags,
        });
      }
    }
    this.vfx.push({
      kind: 'vortex',
      x: this.px,
      y: this.py,
      radius,
      color: pullIn ? '#FF4D94' : '#818CF8',
      life: 0.38,
      maxLife: 0.38,
      skillKey: 'RiftPulse',
      vfxTags: resolvedTags,
    });
    this.audio.playSfx('blast');
  }

  private tickPhantomOrbit(echoMult: number): void {
    const mod = this.skillMods.PhantomOrbit;
    const bonusBlade = this.orbitalResonanceTimer > 0 ? 1 : 0;
    const count = Math.min(9, 3 + mod.extraBlades + bonusBlade);
    const orbitR = 2.15 * this.getAreaScale('PhantomOrbit');
    const dmg =
      this.getMagicAtk() *
      CORE_SKILLS.PhantomOrbit.baseDamageScale *
      this.getSkillLevelMult('PhantomOrbit') *
      echoMult;
    const orbitTags = this.buildSkillVfxTags('PhantomOrbit');

    for (let i = 0; i < count; i += 1) {
      const ang = this.orbitAngle + (i / count) * Math.PI * 2;
      const bx = this.px + Math.cos(ang) * orbitR;
      const by = this.py + Math.sin(ang) * orbitR;
      for (const e of this.enemies) {
        if (Math.hypot(e.x - bx, e.y - by) <= e.hitRadius + 0.55) {
          const isCrit = mod.guaranteeCrit || Math.random() * 100 < this.getCritChance('PhantomOrbit');
          this.damageEnemy(e, dmg, isCrit, 'PhantomOrbit', mod.armorMelt);
          if (mod.siphonBonus > 0) this.addSiphon(mod.siphonBonus * 0.4);
          // Synergy Parity: splitOnHit fires a spectral wraith shard outward on hit
          if (mod.splitOnHit && Math.random() < 0.35 && this.projectiles.length < 48) {
            this.projectiles.push({
              id: this.nextId++,
              x: bx,
              y: by,
              vx: Math.cos(ang) * 11,
              vy: Math.sin(ang) * 11,
              radius: 0.22,
              damage: dmg * 0.5,
              isCrit,
              pierce: 2,
              life: 0.65,
              color: '#2DD4BF',
              skillKey: 'PhantomOrbit',
              isSplitShard: true,
              hitIds: new Set([e.id]),
              vfxTags: orbitTags,
            });
          }
        }
      }
    }
  }

  private fireRivetShot(target: EnemyEntity, echoMult: number): void {
    const mod = this.skillMods.RivetShot;
    this.rivetShotCount += 1;
    const isMythicRail = this.hasMythic('ExecutionerRail') && this.rivetShotCount % 3 === 0;
    const isArcRail = this.hasKeystone('ks_arc_rail') && this.rivetShotCount % 3 === 0;
    const ang = Math.atan2(target.y - this.py, target.x - this.px);
    const dmg =
      this.getPhysAtk() *
      CORE_SKILLS.RivetShot.baseDamageScale *
      this.getSkillLevelMult('RivetShot') *
      (isMythicRail ? 1.65 : 1) *
      echoMult;
    const tags = this.buildSkillVfxTags('RivetShot', {
      arcRail: isArcRail,
      mythicCapstone: isMythicRail || mod.guaranteeCrit,
    });

    const totalShots = Math.min(4, 1 + mod.extraProj);
    for (let i = 0; i < totalShots; i += 1) {
      const off = (i - (totalShots - 1) / 2) * 0.1;
      const a = ang + off;
      this.projectiles.push({
        id: this.nextId++,
        x: this.px,
        y: this.py,
        vx: Math.cos(a) * (isMythicRail ? 20 : 15),
        vy: Math.sin(a) * (isMythicRail ? 20 : 15),
        radius: isMythicRail ? 0.42 : 0.25,
        damage: dmg,
        isCrit: isMythicRail || mod.guaranteeCrit || Math.random() * 100 < this.getCritChance('RivetShot'),
        pierce: 2 + this.rivetExtraPierce + mod.pierce + (isMythicRail ? 5 : 0),
        life: 1.3,
        color: isMythicRail || mod.guaranteeCrit ? '#FF4D94' : isArcRail ? '#38BDF8' : '#FB923C',
        skillKey: 'RivetShot',
        armorMelt: mod.armorMelt || isMythicRail || this.hasKeystone('ks_venom_edge'),
        bleed: isMythicRail || mod.bleedDpsPct > 0 || this.hasKeystone('ks_venom_edge'),
        knockback: isMythicRail ? 1.1 : 0.25,
        hitIds: new Set(),
        vfxTags: tags,
      });
    }
    // Keystone: Arc Railgun discharges a free 2-jump Void Spark on every 3rd Rivet Shot
    if (isArcRail) {
      this.fireVoidSpark(target, 0.72, 2, this.px, this.py);
    }
    if (isMythicRail) {
      this.vfx.push({
        kind: 'line',
        x: this.px,
        y: this.py,
        x2: this.px + Math.cos(ang) * 12,
        y2: this.py + Math.sin(ang) * 12,
        color: '#FF4D94',
        life: 0.2,
        maxLife: 0.2,
        width: 4.5,
        skillKey: 'RivetShot',
        vfxTags: tags,
      });
    }
    this.audio.playSfx('hit');
  }

  private fireCableLash(target: EnemyEntity, reach: number, echoMult: number): void {
    const mod = this.skillMods.CableLash;
    const consumedStacks = this.hasKeystone('ks_kinetic_cleave') ? this.momentumStacks : 0;
    if (consumedStacks > 0) this.momentumStacks = 0;

    const ang = Math.atan2(target.y - this.py, target.x - this.px);
    const halfCone = mod.whirlwind ? Math.PI : (100 * Math.PI) / 180;
    const dmg =
      this.getPhysAtk() *
      CORE_SKILLS.CableLash.baseDamageScale *
      this.getSkillLevelMult('CableLash') *
      (1 + consumedStacks * 0.12) *
      echoMult;
    const tags = this.buildSkillVfxTags('CableLash', {
      momentumStacks: consumedStacks,
      mythicCapstone: this.hasMythic('VoltaicHarness') || mod.guaranteeCrit,
    });

    const casts = mod.doubleCast ? 2 : 1;
    const struck: EnemyEntity[] = [];
    for (let c = 0; c < casts; c += 1) {
      const castScale = c === 0 ? 1 : 0.7;
      for (const e of this.enemies) {
        const dx = e.x - this.px;
        const dy = e.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > reach + e.hitRadius) continue;
        if (!mod.whirlwind && d > 1.2) {
          const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - ang), Math.cos(Math.atan2(dy, dx) - ang)));
          if (diff > halfCone) continue;
        }
        const isCrit = mod.guaranteeCrit || Math.random() * 100 < this.getCritChance('CableLash');
        const comboPower = 1 + (this.bagSnap.resonanceComboPct ?? 0) / 100;
        const searingCombo =
          this.pickedFlags.has('combo_searing_lash') && this.unlockedSkills.has('EmberHex');
        this.damageEnemy(
          e,
          dmg * castScale * (searingCombo ? 1 + 0.24 * comboPower : 1),
          isCrit,
          'CableLash',
          mod.armorMelt || searingCombo,
        );
        if (searingCombo) {
          e.bleedTimer = Math.max(e.bleedTimer, 2.8);
          const burnDps = dmg * 0.24 * comboPower;
          if (burnDps >= e.bleedDps) {
            e.bleedDps = burnDps;
            e.bleedSkillKey = 'EmberHex';
          }
        }
        this.applyVenomEdge(e, dmg * castScale, 'CableLash');
        if (d > 0.1) {
          const pushed = this.findClearPosition(e.x + (dx / d) * 0.85, e.y + (dy / d) * 0.85, e.hitRadius, 1.1);
          e.x = pushed.x;
          e.y = pushed.y;
        }
        if (this.hasMythic('VoltaicHarness')) {
          e.tetherTimer = 4.5;
        }
        struck.push(e);
      }
    }

    if (struck.length > 0) {
      this.addSiphon(2.5 + mod.siphonBonus);
      this.triggerSpellbladeOnMeleeHit();
      const chainCount = mod.arcChain;
      if (chainCount > 0) {
        let src = struck[0];
        const visited = new Set([src.id]);
        for (let k = 0; k < chainCount; k += 1) {
          const near = this.findNearestEnemy(src.x, src.y, 4.8, visited);
          if (!near) break;
          visited.add(near.id);
          this.damageEnemy(near, dmg * 0.65, true, 'CableLash', mod.armorMelt);
          this.vfx.push({
            kind: 'line',
            x: src.x,
            y: src.y,
            x2: near.x,
            y2: near.y,
            color: '#34D399',
            life: 0.22,
            maxLife: 0.22,
            width: 3,
            skillKey: 'CableLash',
            vfxTags: tags,
          });
          src = near;
        }
      }
    }

    // Pass BOTH x2/y2, arc parameters, and vfxTags so CableLash renders its painted sweeping barbed whip reliably!
    this.vfx.push({
      kind: 'whip',
      x: this.px,
      y: this.py,
      x2: this.px + Math.cos(ang) * reach,
      y2: this.py + Math.sin(ang) * reach,
      angle: ang,
      arc: halfCone * 2,
      radius: reach,
      color: this.hasMythic('VoltaicHarness') || mod.whirlwind ? '#FF4D94' : '#34D399',
      life: 0.26,
      maxLife: 0.26,
      skillKey: 'CableLash',
      vfxTags: tags,
    });
    this.audio.playSfx('hit');
  }

  private updateOrbitalSaw(dt: number): void {
    if (this.orbitalSawTimer <= 0) return;
    const prev = this.orbitalSawTimer;
    this.orbitalSawTimer -= dt;
    const rpm = this.pickedFlags.has('ab_saw_uncommon') ? 6.2 : 4.5;
    this.orbitalSawAngle += dt * rpm;

    // Tick down per-enemy saw hit throttle so hits are crisp & chunky rather than 60fps micro-spam
    for (const [id, cd] of this.orbitalSawHitCd.entries()) {
      const rem = cd - dt;
      if (rem <= 0) this.orbitalSawHitCd.delete(id);
      else this.orbitalSawHitCd.set(id, rem);
    }

    const count = 5 + (this.pickedFlags.has('ab_saw_rare') ? 2 : 0);
    const breathe = 1 + Math.sin(this.simTime * 3.8) * 0.24;
    const rad =
      (2.7 +
        (this.pickedFlags.has('ab_saw_rare') ? 0.8 : 0) +
        (this.pickedFlags.has('mastery_saw_overdrive') ? 0.55 : 0)) *
      breathe *
      this.getAreaScale();
    const hitDmg =
      this.getPhysAtk() *
      1.75 *
      this.getBoostPowerMult() *
      (this.pickedFlags.has('ab_saw_common') ? 1.25 : 1) *
      (this.pickedFlags.has('mastery_saw_overdrive') ? 1.35 : 1) *
      0.76;

    for (let i = 0; i < count; i += 1) {
      const ang = this.orbitalSawAngle + (i / count) * Math.PI * 2;
      const sx = this.px + Math.cos(ang) * rad;
      const sy = this.py + Math.sin(ang) * rad;
      for (const e of this.enemies) {
        if (this.orbitalSawHitCd.has(e.id)) continue;
        if (Math.hypot(e.x - sx, e.y - sy) <= e.hitRadius + 0.8) {
          this.orbitalSawHitCd.set(e.id, 0.15);
          const bossDouble = this.pickedFlags.has('ab_saw_mythic') && e.isBoss ? 2 : 1;
          this.damageEnemy(
            e,
            hitDmg * bossDouble,
            Math.random() < 0.34,
            'OrbitalSaw',
            this.pickedFlags.has('ab_saw_epic'),
          );
          // Serrated buzzsaw inflicts Bleed on shred
          e.bleedTimer = Math.max(e.bleedTimer, 2.8);
          e.bleedDps = Math.max(e.bleedDps, this.getPhysAtk() * 0.42);
          if (this.vfx.length < 76) {
            this.vfx.push({
              kind: 'burst',
              x: sx,
              y: sy,
              angle: ang,
              color: '#F8FAFC',
              life: 0.16,
              maxLife: 0.16,
            });
          }
        }
      }
    }

    if (prev > 0 && this.orbitalSawTimer <= 0 && this.pickedFlags.has('ab_saw_legendary')) {
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2;
        this.projectiles.push({
          id: this.nextId++,
          x: this.px,
          y: this.py,
          vx: Math.cos(ang) * 11,
          vy: Math.sin(ang) * 11,
          radius: 0.45,
          damage: this.getPhysAtk() * 3.0 * this.getBoostPowerMult(),
          isCrit: true,
          pierce: 5,
          life: 1.3,
          color: '#E2E8F0',
          skillKey: 'OrbitalSaw',
          hitIds: new Set(),
        });
      }
    }
  }

  private updateZones(dt: number): void {
    for (let i = this.zones.length - 1; i >= 0; i -= 1) {
      const z = this.zones[i];
      z.life -= dt;

      if (z.kind === 'emberDelay') {
        if (z.life <= 0) {
          const dmg = z.detonateDamage ?? 30;
          const isSupernova = z.skillKey === 'EmberHex' && this.skillMods.EmberHex.guaranteeCrit;
          let emberHits = 0;
          for (const e of this.enemies) {
            if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.hitRadius) {
              this.damageEnemy(e, dmg, isSupernova || Math.random() * 100 < this.getCritChance('EmberHex'), z.skillKey, z.armorMelt);
              emberHits += 1;
            }
          }
          if (z.skillKey === 'EmberHex' && emberHits > 0) {
            if (this.skillMods.EmberHex.siphonBonus > 0) {
              this.addSiphon(this.skillMods.EmberHex.siphonBonus * Math.min(3, emberHits));
            }
            if (this.skillMods.EmberHex.splitOnHit) {
              for (let s = 0; s < 3; s += 1) {
                const a = (s / 3) * Math.PI * 2 + this.simTime;
                this.projectiles.push({
                  id: this.nextId++,
                  x: z.x,
                  y: z.y,
                  vx: Math.cos(a) * 10.5,
                  vy: Math.sin(a) * 10.5,
                  radius: 0.22,
                  damage: dmg * 0.45,
                  isCrit: false,
                  pierce: 2,
                  life: 0.65,
                  color: '#F59E0B',
                  skillKey: 'EmberHex',
                  isSplitShard: true,
                  hitIds: new Set(),
                });
              }
            }
          }
          this.vfx.push({
            kind: 'ring',
            x: z.x,
            y: z.y,
            radius: z.radius,
            color: z.color,
            life: 0.35,
            maxLife: 0.35,
            skillKey: z.skillKey,
            vfxTags: z.vfxTags,
          });
          this.audio.playSfx('blast');

          // Combo: Thermal Shock triggers free Void Spark
          if (z.skillKey === 'EmberHex' && this.pickedFlags.has('combo_thermal_shock')) {
            const near = this.findNearestEnemy(z.x, z.y, 7);
            if (near) this.fireVoidSpark(near, 0.75);
          }

          // Mythic: Cinder Crown leaves burning magma fissure for 4s
          if (z.skillKey === 'EmberHex' && this.hasMythic('CinderCrown')) {
            this.zones.push({
              x: z.x,
              y: z.y,
              radius: z.radius * 0.85,
              life: 4.0,
              maxLife: 4.0,
              dps: dmg * 0.45,
              tickTimer: 0.15,
              color: '#F97316',
              kind: 'magma',
              skillKey: 'EmberHex',
              armorMelt: true,
              vfxTags: { ...z.vfxTags, molten: true, mythicCapstone: true },
            });
          }

          this.zones.splice(i, 1);
        }
        continue;
      }

      z.tickTimer -= dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.35;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.hitRadius) {
            this.damageEnemy(
              e,
              z.dps * 0.35,
              z.kind === 'acid' && this.pickedFlags.has('ab_acid_mythic'),
              z.skillKey,
              z.armorMelt,
            );
            if (z.slow) e.slowTimer = Math.max(e.slowTimer, 0.6);
            if (z.kind === 'acid' && this.pickedFlags.has('ab_acid_mythic')) {
              this.hp = Math.min(this.maxHp, this.hp + 1.2);
              this.addSiphon(0.9);
            }
          }
        }
      }

      if (z.life <= 0) {
        this.zones.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.isHomingSpore) {
        const near = this.findNearestEnemy(p.x, p.y, 9);
        if (near) {
          const ang = Math.atan2(near.y - p.y, near.x - p.x);
          p.vx = Math.cos(ang) * 9.5;
          p.vy = Math.sin(ang) * 9.5;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Outer cliff/wall perimeter blocks projectiles; built-in planters & ER hospital beds block ENEMY shots!
      const hitPerimeterWall =
        !isPointInsidePolygon(p.x, p.y, this.boundaryPoints) ||
        resolvePolygonBoundaryCollision(p.x, p.y, 0.22, this.boundaryPoints).collided;
      let hitInteriorCover = false;
      if (!hitPerimeterWall && p.fromEnemy && this.levelObstacles.length > 0) {
        if (resolveObstacleCollision(p.x, p.y, p.radius * 0.72, this.levelObstacles).collided) {
          hitInteriorCover = true;
        }
      }

      if (hitPerimeterWall || hitInteriorCover) {
        if (this.vfx.length < 76) {
          this.vfx.push({
            kind: 'burst',
            x: p.x,
            y: p.y,
            angle: Math.atan2(p.vy, p.vx) + Math.PI,
            color: hitPerimeterWall ? '#CBD5E1' : '#94A3B8',
            life: 0.2,
            maxLife: 0.2,
          });
          this.vfx.push({
            kind: 'ring',
            x: p.x,
            y: p.y,
            radius: hitPerimeterWall ? 0.65 : 0.48,
            color: p.color,
            life: 0.16,
            maxLife: 0.16,
          });
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromEnemy) {
        if (Math.hypot(p.x - this.px, p.y - this.py) <= p.radius + 0.45) {
          this.damagePlayer(p.damage);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      if (p.isBlightOrb) {
        p.blightTick = (p.blightTick ?? 0) - dt;
        if (p.blightTick <= 0) {
          p.blightTick = 0.32;
          const bMod = this.skillMods.BlightOrb;
          let pulseHits = 0;
          for (const e of this.enemies) {
            if (Math.hypot(e.x - p.x, e.y - p.y) <= p.radius + e.hitRadius) {
              const isCrit = bMod.guaranteeCrit || Math.random() * 100 < this.getCritChance('BlightOrb');
              this.damageEnemy(e, p.damage, isCrit, 'BlightOrb', p.armorMelt);
              pulseHits += 1;
            }
          }
          if (pulseHits > 0 && bMod.siphonBonus > 0) {
            this.addSiphon(bMod.siphonBonus * Math.min(3, pulseHits));
          }
          if (pulseHits > 0 && bMod.splitOnHit && this.projectiles.length < 48) {
            const a = Math.random() * Math.PI * 2;
            this.projectiles.push({
              id: this.nextId++,
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * 8.5,
              vy: Math.sin(a) * 8.5,
              radius: 0.24,
              damage: p.damage * 0.65,
              isCrit: false,
              pierce: 1,
              life: 1.1,
              color: '#22C55E',
              skillKey: 'BlightOrb',
              isHomingSpore: true,
              isSplitShard: true,
              hitIds: new Set(),
            });
          }
          if (this.hasMythic('PlagueSovereign')) {
            this.vfx.push({
              kind: 'ring',
              x: p.x,
              y: p.y,
              radius: p.radius * 1.45,
              color: '#4ADE80',
              life: 0.25,
              maxLife: 0.25,
            });
          }
        }
        continue;
      }

      let removed = false;
      for (const e of this.enemies) {
        if (p.hitIds.has(e.id)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= p.radius + e.hitRadius) {
          p.hitIds.add(e.id);
          this.damageEnemy(e, p.damage, p.isCrit, p.skillKey, p.armorMelt);

          if (p.isGlitchBolt) {
            this.addSiphon(1.5 + this.skillMods.GlitchBolt.siphonBonus);
            // Cross-Skill Combo: Corrosive Bolts bursts an acid splash on crit
            if (
              p.isCrit &&
              !p.isSplitShard &&
              this.pickedFlags.has('combo_corrosive_bolts') &&
              this.unlockedSkills.has('BlightOrb') &&
              this.vfx.length < 70
            ) {
              const comboPower = 1 + (this.bagSnap.resonanceComboPct ?? 0) / 100;
              this.vfx.push({
                kind: 'ring',
                x: e.x,
                y: e.y,
                radius: 1.85,
                color: '#4ADE80',
                life: 0.25,
                maxLife: 0.25,
              });
              for (const other of this.enemies) {
                if (other.id !== e.id && Math.hypot(other.x - e.x, other.y - e.y) <= 1.85 + other.hitRadius) {
                  this.damageEnemy(other, p.damage * 0.45 * comboPower, false, 'BlightOrb', true, true);
                }
              }
            }
            // Keystone: Glitch Cascade echoes a miniature splinter bolt on GlitchBolt crits
            if (p.isCrit && !p.isSplitShard && this.hasKeystone('ks_glitch_cascade')) {
              const near = this.findNearestEnemy(e.x, e.y, 7.5, new Set([e.id]));
              const sa = near
                ? Math.atan2(near.y - e.y, near.x - e.x)
                : Math.atan2(p.vy, p.vx) + 0.35;
              this.projectiles.push({
                id: this.nextId++,
                x: e.x,
                y: e.y,
                vx: Math.cos(sa) * 13.5,
                vy: Math.sin(sa) * 13.5,
                radius: 0.22,
                damage: p.damage * 0.6,
                isCrit: false,
                pierce: 1,
                life: 0.7,
                color: '#C084FC',
                skillKey: 'GlitchBolt',
                isGlitchBolt: true,
                isSplitShard: true,
                hitIds: new Set([e.id]),
                vfxTags: { ...p.vfxTags, glitchCascade: true },
              });
            }
            const shouldSplit =
              (this.hasMythic('PrismFracture') || this.skillMods.GlitchBolt.splitOnHit) && !p.isSplitShard;
            if (shouldSplit) {
              const baseA = Math.atan2(p.vy, p.vx);
              const deltas = this.hasMythic('PrismFracture') ? [-0.55, 0, 0.55] : [-0.4, 0.4];
              for (const delta of deltas) {
                const sa = baseA + delta + Math.PI * 0.18;
                this.projectiles.push({
                  id: this.nextId++,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(sa) * 12.5,
                  vy: Math.sin(sa) * 12.5,
                  radius: 0.22,
                  damage: p.damage * 0.5,
                  isCrit: true,
                  pierce: 1,
                  life: 0.65,
                  color: '#FF4D94',
                  skillKey: 'GlitchBolt',
                  isGlitchBolt: true,
                  isSplitShard: true,
                  hitIds: new Set([e.id]),
                  vfxTags: { ...p.vfxTags, split: true, mythicCapstone: this.hasMythic('PrismFracture') },
                });
              }
            }
          }
          if (p.skillKey === 'RivetShot') {
            this.addSiphon(1.4 + this.skillMods.RivetShot.siphonBonus);
            // Cross-Skill Combo: Voltaic Rivets discharges lightning arc on pierce
            if (
              !p.isSplitShard &&
              this.pickedFlags.has('combo_voltaic_rivets') &&
              this.unlockedSkills.has('VoidSpark')
            ) {
              const comboPower = 1 + (this.bagSnap.resonanceComboPct ?? 0) / 100;
              const arcTarget = this.findNearestEnemy(e.x, e.y, 4.8, new Set([e.id]));
              if (arcTarget) {
                this.damageEnemy(arcTarget, p.damage * 0.46 * comboPower, false, 'VoidSpark', false, true);
                this.vfx.push({
                  kind: 'line',
                  x: e.x,
                  y: e.y,
                  x2: arcTarget.x,
                  y2: arcTarget.y,
                  color: '#38BDF8',
                  life: 0.18,
                  maxLife: 0.18,
                  width: 2.2,
                  skillKey: 'VoidSpark',
                });
              }
            }
            // Cross-Skill Combo: Plague Rail bursts toxic shrapnel around pierced enemies
            if (
              !p.isSplitShard &&
              this.pickedFlags.has('combo_plague_rail') &&
              this.unlockedSkills.has('BlightOrb') &&
              this.vfx.length < 70
            ) {
              const comboPower = 1 + (this.bagSnap.resonanceComboPct ?? 0) / 100;
              this.vfx.push({
                kind: 'ring',
                x: e.x,
                y: e.y,
                radius: 1.7,
                color: '#4ADE80',
                life: 0.22,
                maxLife: 0.22,
              });
              for (const other of this.enemies) {
                if (other.id !== e.id && Math.hypot(other.x - e.x, other.y - e.y) <= 1.7 + other.hitRadius) {
                  this.damageEnemy(other, p.damage * 0.36 * comboPower, false, 'BlightOrb', true, true);
                }
              }
            }
            if (this.skillMods.RivetShot.splitOnHit && !p.isSplitShard) {
              const baseA = Math.atan2(p.vy, p.vx);
              for (const delta of [-0.45, 0.45]) {
                const sa = baseA + delta;
                this.projectiles.push({
                  id: this.nextId++,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(sa) * 13,
                  vy: Math.sin(sa) * 13,
                  radius: 0.2,
                  damage: p.damage * 0.45,
                  isCrit: false,
                  pierce: 1,
                  life: 0.55,
                  color: '#FBBF24',
                  skillKey: 'RivetShot',
                  isSplitShard: true,
                  hitIds: new Set([e.id]),
                  vfxTags: { ...p.vfxTags, split: true },
                });
              }
            }
          }
          if (p.bleed) {
            e.bleedTimer = Math.max(e.bleedTimer, 3.5);
            const newDps = p.damage * 0.35;
            if (newDps >= e.bleedDps) {
              e.bleedDps = newDps;
              e.bleedSkillKey = p.skillKey;
            }
          }
          if (p.knockback) {
            const len = Math.hypot(p.vx, p.vy) || 1;
            const pushed = this.findClearPosition(
              e.x + (p.vx / len) * p.knockback,
              e.y + (p.vy / len) * p.knockback,
              e.hitRadius,
              1.1,
            );
            e.x = pushed.x;
            e.y = pushed.y;
          }

          p.pierce -= 1;
          if (p.pierce <= 0) {
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    raw: number,
    isCrit: boolean,
    skillKey: string,
    applyArmorMelt?: boolean,
    fromTether = false,
  ): number {
    if (e.hp <= 0) return 0;
    const isCoreSkill = (ALL_CORE_SKILL_IDS as string[]).includes(skillKey);
    const coreId = isCoreSkill ? (skillKey as CoreSkillId) : undefined;
    const mod = coreId ? this.skillMods[coreId] : undefined;

    if (applyArmorMelt || mod?.armorMelt) e.armorMeltTimer = Math.max(e.armorMeltTimer, 4.5);
    if (mod && !fromTether) {
      if (mod.stunSec > 0) e.stunTimer = Math.max(e.stunTimer, mod.stunSec);
      if (mod.slowSec > 0) e.slowTimer = Math.max(e.slowTimer, mod.slowSec);
      if (mod.bleedDpsPct > 0) {
        e.bleedTimer = Math.max(e.bleedTimer, 3.2);
        const newDps = raw * (mod.bleedDpsPct / 100);
        if (newDps >= e.bleedDps) {
          e.bleedDps = newDps;
          e.bleedSkillKey = skillKey;
        }
      }
      if (mod.lifeSteal > 0) {
        const capPerSec = this.maxHp * 0.08 * this.contractMods.healingMult;
        const room = Math.max(0, capPerSec - this.lifeStealHealed);
        const heal = Math.min(room, mod.lifeSteal * 0.45 * this.contractMods.healingMult);
        if (heal > 0) {
          this.hp = Math.min(this.maxHp, this.hp + heal);
          this.lifeStealHealed += heal;
        }
      }
    }

    const armorMult = e.armorMeltTimer > 0 ? 1.25 : 1.0;
    const critMult = isCrit ? this.getCritMult(coreId) : 1.0;
    // Tactical Ability: Executioner's Mark + Bestiary Boss Mastery damage bonus
    const bossExecMult =
      this.hasTacticalAbility('executioners_mark') && e.isBoss && e.hp / e.maxHp <= 0.25 ? 1.24 : 1.0;
    const bestiaryBossMult = e.isBoss ? 1 + this.bestiaryBonuses.bossDamagePct / 100 : 1.0;
    const finalDmg = Math.max(
      1,
      Math.round(raw * armorMult * critMult * bossExecMult * bestiaryBossMult),
    );
    e.hp -= finalDmg;
    e.hitFlash = 0.11;

    if (isCrit) {
      this.pendingCritCount += 1;
      if (this.pendingCritCount >= 8) {
        this.flushCritCounter();
      }
    }

    if (e.resonanceTimer > 0) {
      e.resonanceStored += finalDmg * 0.25;
    }

    this.damageBySkill[skillKey] = (this.damageBySkill[skillKey] ?? 0) + finalDmg;

    if (this.profile.showDamageNumbers && this.floatingTexts.length < 28) {
      this.floatingTexts.push({
        x: e.x + (Math.random() - 0.5) * 0.5,
        y: e.y - 0.4,
        vy: -1.55,
        text: isCrit ? `${finalDmg}!` : `${finalDmg}`,
        color: isCrit ? '#FDE68A' : '#ECE9F8',
        life: 0.62,
        maxLife: 0.62,
        big: isCrit,
      });
    }

    if (isCrit && this.vfx.length < 52) {
      this.vfx.push({
        kind: 'burst',
        x: e.x,
        y: e.y,
        angle: Math.random() * Math.PI,
        color: '#FBBF24',
        life: 0.2,
        maxLife: 0.2,
      });
    }

    if (isCrit && e.isBoss) {
      this.hitStopTimer = 0.015;
      this.audio.playSfx('crit');
      this.pushCombatLog(`${skillKey} CRIT ${finalDmg} vs ${ENEMY_CATALOG[e.archetype].name}`, '#FBBF24');
    }

    // Modular Synergy Execute OR Tactical Ability Executioner's Mark threshold on non-boss foes
    const executeThreshold = Math.max(
      mod?.executePct ?? 0,
      this.hasTacticalAbility('executioners_mark') ? 10 : 0,
    );
    if (executeThreshold > 0 && !e.isBoss && e.hp > 0 && e.hp / e.maxHp <= executeThreshold / 100) {
      e.hp = 0;
      if (this.floatingTexts.length < 30) {
        this.floatingTexts.push({
          x: e.x,
          y: e.y - 0.55,
          vy: -1.45,
          text: 'Execute',
          color: '#FDA4AF',
          life: 0.65,
          maxLife: 0.65,
          big: true,
        });
      }
    }

    // Modular Echo Nova capstone hook (proc throttled via !fromTether)
    if (mod && mod.echoNova && !fromTether && Math.random() < 0.35 && this.vfx.length < 72) {
      this.vfx.push({
        kind: 'ring',
        x: e.x,
        y: e.y,
        radius: 1.9,
        color: '#FF4D94',
        life: 0.26,
        maxLife: 0.26,
        skillKey,
        vfxTags: coreId ? this.buildSkillVfxTags(coreId, { echoNova: true }) : { echoNova: true },
      });
      for (const other of this.enemies) {
        if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= 1.9) {
          this.damageEnemy(other, finalDmg * 0.42, false, skillKey, false, true);
        }
      }
    }

    // Mythic: Voltaic Harness shares 35% of damage across all tethered enemies
    if (!fromTether && e.tetherTimer > 0) {
      for (const other of this.enemies) {
        if (other.id !== e.id && other.tetherTimer > 0 && other.hp > 0) {
          this.damageEnemy(other, finalDmg * 0.35, false, 'CableLash', false, true);
          this.vfx.push({
            kind: 'line',
            x: e.x,
            y: e.y,
            x2: other.x,
            y2: other.y,
            color: '#34D399',
            life: 0.14,
            maxLife: 0.14,
            width: 2,
            skillKey: 'CableLash',
            vfxTags: this.buildSkillVfxTags('CableLash'),
          });
        }
      }
    }

    if (e.hp <= 0) {
      if (mod && mod.explodeOnKill && !fromTether) {
        this.vfx.push({
          kind: 'ring',
          x: e.x,
          y: e.y,
          radius: 2.2,
          color: CORE_SKILLS[coreId!].color,
          life: 0.3,
          maxLife: 0.3,
          skillKey,
          vfxTags: this.buildSkillVfxTags(coreId!),
        });
        for (const other of this.enemies) {
          if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= 2.2) {
            this.damageEnemy(other, finalDmg * 0.55, false, skillKey, false, true);
          }
        }
      }
      this.handleEnemyDeath(e, skillKey);
    }
    return finalDmg;
  }

  private handleEnemyDeath(e: EnemyEntity, killerSkill: string): void {
    const def = ENEMY_CATALOG[e.archetype];
    this.kills += 1;
    const coreKiller = (ALL_CORE_SKILL_IDS as string[]).includes(killerSkill)
      ? (killerSkill as CoreSkillId)
      : undefined;
    this.callbacks.onEnemyKilled(e.archetype, coreKiller);

    if (e.isBoss) {
      this.callbacks.onTacticalEvent?.('boss_slain');
      // Tactical Ability: Sanguine Harvest heals & siphons MP on Boss kills
      if (this.hasTacticalAbility('sanguine_harvest')) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.14);
        this.mp = Math.min(this.maxMp, this.mp + this.maxMp * 0.2);
        this.pushCombatLog('Sanguine Harvest: Boss slain (+14% HP / +20% MP)', '#4ADE80');
      }
    }

    // Tactical Ability: Void Echo Pulse triggers every 16th kill around the hero
    if (this.hasTacticalAbility('void_echo_pulse') && this.kills % 16 === 0) {
      const novaDmg = this.getMagicAtk() * 0.95;
      const novaR = 3.4 * this.getAreaScale();
      this.vfx.push({
        kind: 'ring',
        x: this.px,
        y: this.py,
        radius: novaR,
        color: '#C084FC',
        life: 0.38,
        maxLife: 0.38,
        skillKey: 'RiftPulse',
        vfxTags: { echoNova: true },
      });
      this.pushCombatLog('Void Echo Pulse detonated!', '#C084FC');
      for (const other of this.enemies) {
        if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - this.px, other.y - this.py) <= novaR) {
          this.damageEnemy(other, novaDmg, false, 'RiftPulse', false, true);
        }
      }
    }

    // Keystone: Sanguine Pyre detonates bleeding slain foes in a scorching Ember blast
    if (this.hasKeystone('ks_sanguine_pyre') && e.bleedTimer > 0) {
      const pyreDmg = this.getMagicAtk() * 0.7;
      this.vfx.push({
        kind: 'ring',
        x: e.x,
        y: e.y,
        radius: 2.2,
        color: '#F59E0B',
        life: 0.34,
        maxLife: 0.34,
        skillKey: 'EmberHex',
        vfxTags: { sanguinePyre: true, molten: true },
      });
      for (const other of this.enemies) {
        if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= 2.2) {
          this.damageEnemy(other, pyreDmg, false, 'EmberHex', false, true);
        }
      }
    }

    // Mythic: Overclock Heart shaves 0.6s off Active Boost CD on kill
    if (this.hasMythic('OverclockHeart')) {
      this.boostCooldown = Math.max(0, this.boostCooldown - 0.6);
    }

    // Mythic: Plague Sovereign bursts slain enemies into homing toxic spores
    if (this.hasMythic('PlagueSovereign') && (killerSkill === 'BlightOrb' || Math.random() < 0.35)) {
      for (let i = 0; i < 2; i += 1) {
        const a = Math.random() * Math.PI * 2;
        this.projectiles.push({
          id: this.nextId++,
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 6,
          vy: Math.sin(a) * 6,
          radius: 0.28,
          damage: this.getMagicAtk() * 1.15,
          isCrit: false,
          pierce: 1,
          life: 1.8,
          color: '#4ADE80',
          skillKey: 'BlightOrb',
          isHomingSpore: true,
          hitIds: new Set(),
        });
      }
    }

    // Effort-Driven Meta Character Progression XP:
    // Baseline Track 1 run yields ~1-2 Character Levels; geared Risk Contracts + Encore 2-5+ pushes scale uncapped to 5+ levels!
    const metaMult =
      (1 + this.getSkillTreeRank('xp_greed') * 0.08 + this.riskShrineBonusXp) *
      (1 + this.profile.selectedRiskTier * 0.26) *
      (1 + Math.max(0, this.loopNumber - 1) * 0.45);
    this.metaRunXp += def.metaXpValue * 0.34 * metaMult;

    // 3-Tier In-Run XP Orbs (1 / 3 / 5 XP) + Boss Plethora Fountains + Skill/Constellation RNG XP Drop Boosting
    const totalActiveSynergies = Object.values(this.skillSynergyCounts).reduce((a, b) => a + b, 0);
    const killerSynCount = coreKiller ? (this.skillSynergyCounts[coreKiller] ?? 0) : 0;
    const tierUpgradeChance =
      this.getSkillTreeRank('xp_ascension') * 0.08 +
      this.getSkillTreeRank('synergy_fortune') * 0.02 +
      killerSynCount * 0.018;
    const bonusOrbChance =
      this.getSkillTreeRank('xp_greed') * 0.1 +
      this.bestiaryBonuses.relicLuckPct * 0.004 +
      totalActiveSynergies * 0.032 +
      this.riskShrineBonusXp +
      this.profile.selectedRiskTier * 0.08 +
      (this.hasKeystone('ks_xp_nova') && killerSynCount >= 3 ? 0.12 : 0);

    const spawnXpOrb = (
      ox: number,
      oy: number,
      tier: 1 | 2 | 3,
      isRngBonus = false,
      scatterSpeed = 0,
    ) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = scatterSpeed * (0.55 + Math.random() * 0.75);
      const val = tier === 3 ? 5 : tier === 2 ? 3 : 1;
      this.pickups.push({
        id: this.nextId++,
        kind: 'xp',
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        value: val,
        xpTier: tier,
        isRngBonus,
        magnetized: false,
        life: 52,
      });
    };

    if (e.isBoss) {
      const baseCount = def.bossOrbCount ?? 14;
      const extraBossOrbs = Math.round(baseCount * Math.min(0.65, bonusOrbChance * 0.45));
      const totalOrbs = baseCount + extraBossOrbs;
      for (let k = 0; k < totalOrbs; k += 1) {
        const tierRoll = Math.random();
        const tier: 1 | 2 | 3 = tierRoll < 0.52 ? 3 : tierRoll < 0.88 ? 2 : 1;
        spawnXpOrb(e.x, e.y, tier, k >= baseCount, 6.4);
      }
    } else {
      let baseTier: 1 | 2 | 3 = def.xpTier;
      let ascended = false;
      if (baseTier < 3 && Math.random() < tierUpgradeChance) {
        baseTier = (baseTier + 1) as 2 | 3;
        ascended = true;
      }
      spawnXpOrb(e.x, e.y, baseTier, ascended, ascended ? 2.4 : 0.9);

      // RNG Bonus XP Orb drops driven by Constellation, Bestiary, Risk Shrines & active Skill Synergies
      const guaranteedExtras = Math.floor(bonusOrbChance);
      const fractionalRoll = bonusOrbChance - guaranteedExtras;
      const extraDrops = guaranteedExtras + (Math.random() < fractionalRoll ? 1 : 0);
      for (let b = 0; b < extraDrops; b += 1) {
        let bonusTier: 1 | 2 | 3 = baseTier > 1 && Math.random() < 0.55 ? 2 : 1;
        if (bonusTier < 3 && Math.random() < tierUpgradeChance * 0.75) {
          bonusTier = (bonusTier + 1) as 2 | 3;
        }
        spawnXpOrb(e.x, e.y, bonusTier, true, 3.6);
      }
    }

    // Utility Keystone: Astral Harvest erupts 3 bonus Starlight XP motes every 6th kill
    if (this.hasKeystone('ks_xp_nova')) {
      this.astralHarvestCounter += 1;
      if (this.astralHarvestCounter >= 6) {
        this.astralHarvestCounter = 0;
        for (let k = 0; k < 3; k += 1) {
          spawnXpOrb(e.x, e.y, Math.random() < 0.45 ? 2 : 1, true, 4.4);
        }
      }
    }

    const vitalRank = this.getSkillTreeRank('vital_orbs');
    const hpDropChance = 0.06 + vitalRank * 0.025;
    if (Math.random() < 0.22) {
      this.pickups.push({
        id: this.nextId++,
        kind: 'mana',
        x: e.x + 0.35,
        y: e.y - 0.25,
        value: 14,
        magnetized: false,
        life: 35,
      });
    } else if (Math.random() < hpDropChance) {
      this.pickups.push({
        id: this.nextId++,
        kind: 'hp',
        x: e.x - 0.3,
        y: e.y + 0.3,
        value: Math.round(22 * (1 + vitalRank * 0.15)),
        magnetized: false,
        life: 38,
      });
    }

    // Tightened Relic Economy: Bosses ALWAYS drop a Boss Vault Chest (+ stacked Contract bonus roll);
    // standard trash foes have a tiny 0.15% stray drop capped to max 1 stray chest per loop.
    if (e.isBoss) {
      this.pickups.push({
        id: this.nextId++,
        kind: 'chest',
        x: e.x,
        y: e.y,
        value: 1,
        magnetized: true,
        isBossChest: true,
        life: 90,
      });
      if (
        this.contractMods.bonusBossDropPct > 0 &&
        Math.random() * 100 < this.contractMods.bonusBossDropPct
      ) {
        this.pickups.push({
          id: this.nextId++,
          kind: 'chest',
          x: e.x + 0.75,
          y: e.y - 0.45,
          value: 1,
          magnetized: true,
          isBossChest: true,
          life: 90,
        });
        this.pushCombatLog('Rift Contract Stack Bonus: Extra Boss Vault Chest dropped!', '#FDE68A');
      }
    } else if (this.fieldChestsDroppedThisLoop < 1 && Math.random() < 0.0015) {
      this.fieldChestsDroppedThisLoop += 1;
      this.pickups.push({
        id: this.nextId++,
        kind: 'chest',
        x: e.x,
        y: e.y,
        value: 1,
        magnetized: false,
        isBossChest: false,
        life: 90,
      });
    }

    if (e.isMainBoss) {
      this.bossLockActive = false;
      // Magnetize all pickups immediately
      for (const pk of this.pickups) pk.magnetized = true;
      // Drop guaranteed bonus boss chest directly into stash tray (boosted by Rift Harvester keystone & Contract stack)
      const luckRank =
        this.getSkillTreeRank('drop_luck') +
        (this.hasKeystone('ks_rift_harvester') ? 2 : 0) +
        this.bestiaryBonuses.relicLuckPct / 8 +
        this.contractMods.dropLuckBonus / 12;
      const guaranteed = rollGlitchRelicDrop(
        this.profile.selectedRiskTier,
        luckRank,
        true,
        this.loopNumber,
        undefined,
        this.profile.unlockedRewardItems ?? [],
        this.profile.overallLevel,
      );
      this.callbacks.onLootDropped(guaranteed, true);
      if (this.contractMods.fullFiveStackActive) {
        const apexBonus = rollGlitchRelicDrop(
          this.profile.selectedRiskTier + 1,
          luckRank + 2,
          true,
          this.loopNumber,
          undefined,
          this.profile.unlockedRewardItems ?? [],
          this.profile.overallLevel,
        );
        this.callbacks.onLootDropped(apexBonus, true);
        this.pushCombatLog('5-Seal Sovereign Stack Bonus: Extra Boss Relic secured!', '#FF4D94');
      }
      this.flushCritCounter();
      this.audio.playSfx('extract');
      this.callbacks.onExtractionReady(e.isMonsterBoss, false);
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.armorMeltTimer > 0) e.armorMeltTimer -= dt;
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }
      if (e.tetherTimer > 0) e.tetherTimer -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;

      if (e.bleedTimer > 0) {
        e.bleedTimer -= dt;
        const bleedDmg = e.bleedDps * dt;
        e.hp -= bleedDmg;
        const bleedKey = e.bleedSkillKey ?? 'RivetShot';
        this.damageBySkill[bleedKey] = (this.damageBySkill[bleedKey] ?? 0) + bleedDmg;
        if (e.hp <= 0) {
          this.handleEnemyDeath(e, bleedKey);
          this.enemies.splice(i, 1);
          continue;
        }
      }

      if (e.resonanceTimer > 0) {
        e.resonanceTimer -= dt;
        if (e.resonanceTimer <= 0 && e.resonanceStored > 0) {
          const blast = e.resonanceStored * 1.5;
          e.resonanceStored = 0;
          this.vfx.push({
            kind: 'ring',
            x: e.x,
            y: e.y,
            radius: 3.2,
            color: '#F43F5E',
            life: 0.4,
            maxLife: 0.4,
          });
          for (const other of this.enemies) {
            if (Math.hypot(other.x - e.x, other.y - e.y) <= 3.2) {
              this.damageEnemy(other, blast, true, 'FeedShard', true);
            }
          }
        }
      }

      // Boss Phase 2 Enrage (50% HP default, 65% HP under Sovereign's Wrath Risk Contract)
      if (e.isMainBoss && !e.isEnraged && e.hp <= e.maxHp * this.contractMods.bossEnrageThreshold) {
        e.isEnraged = true;
        e.speed *= 1.24;
        this.showBanner(`${ENEMY_CATALOG[e.archetype].name.toUpperCase()} — PHASE 2 OVERDRIVE`, 3.0);
        this.triggerShake(9, 0.35);
        this.hitStopTimer = 0.032;
        this.audio.playSfx('boss');
        for (let k = 0; k < 10; k += 1) {
          const a = (k / 10) * Math.PI * 2;
          this.spawnEnemyProjectile(e.x, e.y, a, 6.2, e.damage * 0.8);
        }
        // Summon 2 flanking swarmers from Glitch Rifts
        const minionArch = this.track.standardRoster[0] ?? 'DoomscrollDrone';
        this.createEnemy(minionArch, e.x + 2.4, e.y - 1.2, false, false);
        this.createEnemy(minionArch, e.x - 2.4, e.y + 1.2, false, false);
      }

      const def = ENEMY_CATALOG[e.archetype];
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const slowMult = e.slowTimer > 0 ? 0.62 : 1.0;

      e.aiTimer += dt;
      e.attackCooldown -= dt;

      // Movement by AI archetype (with chamber-graph archway steering when outer walls block direct sight)
      let moveSpd = e.speed * slowMult;
      let targetX = this.px;
      let targetY = this.py;
      const rooms = this.currentLayout.rooms;
      if (
        rooms.length > 1 &&
        dist > 4.2 &&
        doesSegmentCrossPolygonEdge(e.x, e.y, this.px, this.py, this.boundaryPoints)
      ) {
        const fromRoom = findNearestRoom(e.x, e.y, rooms);
        const toRoom = findNearestRoom(this.px, this.py, rooms);
        const wp =
          fromRoom && toRoom ? getNextRoomWaypoint(fromRoom.id, toRoom.id, rooms) : null;
        if (wp) {
          targetX = wp.cx;
          targetY = wp.cy;
        }
      }
      const tdx = targetX - e.x;
      const tdy = targetY - e.y;
      const tDist = Math.hypot(tdx, tdy) || 0.001;
      let dirX = tdx / tDist;
      let dirY = tdy / tDist;

      if (def.aiStyle === 'weave') {
        const perpX = -dirY;
        const perpY = dirX;
        const flankDir = e.id % 2 === 0 ? 1 : -1;
        const weave = Math.sin(e.aiTimer * 4.1) * 0.72 + flankDir * 0.24;
        dirX += perpX * weave;
        dirY += perpY * weave;
      } else if (def.aiStyle === 'chase') {
        const flank = (e.id % 2 === 0 ? 1 : -1) * Math.min(0.42, dist * 0.05);
        dirX += -dirY * flank;
        dirY += dirX * flank;
      } else if (def.aiStyle === 'caster') {
        if (dist < 5.6) {
          const strafe = e.id % 2 === 0 ? 1 : -1;
          dirX = -dirY * strafe;
          dirY = (dx / dist) * strafe;
          moveSpd *= 0.65;
        }
        // Paint glowing crimson-violet laser lane before firing
        if (e.casterAimTimer > 0) {
          e.casterAimTimer -= dt;
          moveSpd *= 0.25;
          if (e.casterAimTimer <= 0) {
            this.spawnEnemyProjectile(e.x, e.y, e.casterAimAngle, 6.9, e.damage * 0.85);
          }
        } else if (e.attackCooldown <= 0 && dist < 11.2) {
          e.attackCooldown = 2.15;
          e.casterAimTimer = 0.52;
          e.casterAimAngle = Math.atan2(dy, dx);
          this.audio.playSfx('telegraph');
        }
      } else if (def.aiStyle === 'brute') {
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          moveSpd *= 0.14;
          if (e.telegraphTimer <= 0) {
            this.vfx.push({
              kind: 'ring',
              x: e.telegraphX,
              y: e.telegraphY,
              radius: e.telegraphRadius,
              color: '#F43F5E',
              life: 0.28,
              maxLife: 0.28,
            });
            e.x += (e.telegraphX - e.x) * 0.58;
            e.y += (e.telegraphY - e.y) * 0.58;
            this.triggerShake(4, 0.14);
            if (Math.hypot(this.px - e.telegraphX, this.py - e.telegraphY) <= e.telegraphRadius) {
              this.damagePlayer(e.damage * 1.25);
            }
          }
        } else if (e.attackCooldown <= 0 && dist < 4.6) {
          e.attackCooldown = 3.4;
          e.telegraphDuration = 0.72;
          e.telegraphTimer = 0.72;
          e.telegraphX = this.px;
          e.telegraphY = this.py;
          e.telegraphRadius = 1.95;
          this.audio.playSfx('telegraph');
        }
      } else if (def.aiStyle === 'miniboss' || def.aiStyle === 'mainboss' || def.aiStyle === 'monsterboss') {
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          moveSpd *= 0.2;
          if (e.telegraphTimer <= 0) {
            this.vfx.push({
              kind: 'ring',
              x: e.telegraphX,
              y: e.telegraphY,
              radius: e.telegraphRadius,
              color: '#E11D48',
              life: 0.32,
              maxLife: 0.32,
            });
            this.triggerShake(6, 0.2);
            if (Math.hypot(this.px - e.telegraphX, this.py - e.telegraphY) <= e.telegraphRadius) {
              this.damagePlayer(e.damage * 1.2);
            }
            if (e.isMainBoss) {
              const burst = e.isEnraged ? 12 : 8;
              for (let k = 0; k < burst; k += 1) {
                const a = (k / burst) * Math.PI * 2 + e.aiTimer;
                this.spawnEnemyProjectile(e.x, e.y, a, 6.4, e.damage * 0.75);
              }
            }
          }
        } else if (e.attackCooldown <= 0 && dist < 11.5) {
          e.attackCooldown = e.isEnraged ? 2.6 : 3.7;
          e.telegraphDuration = 0.82;
          e.telegraphTimer = 0.82;
          e.telegraphX = this.px;
          e.telegraphY = this.py;
          e.telegraphRadius = e.isMainBoss ? 2.8 : 2.2;
          this.audio.playSfx('telegraph');
        }
      }

      if (this.levelObstacles.length > 0) {
        const steered = applyObstacleAvoidance(
          e.x,
          e.y,
          dirX,
          dirY,
          e.hitRadius,
          this.levelObstacles,
        );
        dirX = steered.dirX;
        dirY = steered.dirY;
      }

      const norm = Math.hypot(dirX, dirY) || 1;
      e.vx = (dirX / norm) * moveSpd;
      e.vy = (dirY / norm) * moveSpd;
      if (Math.abs(e.vx) > 0.15) e.facingRight = e.vx > 0;
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Slide cleanly around fixed pillars, archway jamb columns, interior walls & sculpted outer cliff walls
      const resolvedE = this.resolveAllSolidGeometry(e.x, e.y, e.hitRadius, 0.85);
      e.x = resolvedE.x;
      e.y = resolvedE.y;

      // Simple crowd separation
      for (let j = i - 1; j >= Math.max(0, i - 10); j -= 1) {
        const o = this.enemies[j];
        const sdx = e.x - o.x;
        const sdy = e.y - o.y;
        const sd = Math.hypot(sdx, sdy);
        const minSep = e.hitRadius + o.hitRadius;
        if (sd < minSep && sd > 0.001) {
          const push = (minSep - sd) * 0.25;
          e.x += (sdx / sd) * push;
          e.y += (sdy / sd) * push;
        }
      }

      // Contact damage to hero
      if (dist <= e.hitRadius + 0.48) {
        this.damagePlayer(e.damage);
      }
    }
  }

  private spawnEnemyProjectile(x: number, y: number, ang: number, speed: number, dmg: number): void {
    this.projectiles.push({
      id: this.nextId++,
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      radius: 0.24,
      damage: dmg,
      isCrit: false,
      pierce: 1,
      life: 2.8,
      color: '#FB7185',
      skillKey: 'Enemy',
      fromEnemy: true,
      hitIds: new Set(),
    });
  }

  private damagePlayer(raw: number): void {
    if (this.invulnTimer > 0 || this.ended) return;
    let resist =
      this.getSkillTreeRank('resistance') * 3.0 + this.bagSnap.resistance;
    if (this.overclockTimer > 0 && this.pickedFlags.has('ab_overclock_epic')) {
      resist += 30;
    }
    const clampedResist = Math.min(75, resist) / 100;
    let dmg = Math.max(2, Math.round(raw * (1 - clampedResist)));
    // Keystone: Aegis Siphon Obsidian Ward absorbs incoming damage before HP
    if (this.obsidianWard > 0) {
      const absorbed = Math.min(this.obsidianWard, dmg);
      this.obsidianWard = Math.max(0, this.obsidianWard - absorbed);
      dmg -= Math.round(absorbed);
    }
    if (dmg > 0) {
      this.hp = Math.max(0, this.hp - dmg);
    }
    this.invulnTimer = 0.42;
    this.playerHitFlash = 0.2;
    this.triggerShake(6, 0.2);
    this.audio.playSfx('hurt');

    this.floatingTexts.push({
      x: this.px,
      y: this.py - 0.7,
      vy: -1.4,
      text: dmg > 0 ? `-${dmg}` : 'WARD!',
      color: dmg > 0 ? '#E11D48' : '#38BDF8',
      life: 0.7,
      maxLife: 0.7,
      big: true,
    });

    // Tactical Ability: Overclock Reflex triggers speed surge + defensive knockback ring on heavy hits
    if (
      this.hp > 0 &&
      dmg >= this.maxHp * 0.18 &&
      this.hasTacticalAbility('overclock_reflex') &&
      this.reflexSurgeCd <= 0
    ) {
      this.reflexSurgeTimer = 1.5;
      this.reflexSurgeCd = 12.0;
      this.vfx.push({
        kind: 'ring',
        x: this.px,
        y: this.py,
        radius: 3.1,
        color: '#38BDF8',
        life: 0.34,
        maxLife: 0.34,
      });
      this.pushCombatLog('Overclock Reflex: +20% Speed Surge!', '#38BDF8');
      for (const foe of this.enemies) {
        const dx = foe.x - this.px;
        const dy = foe.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > 0.05 && d <= 3.6) {
          const pushed = this.findClearPosition(foe.x + (dx / d) * 1.8, foe.y + (dy / d) * 1.8, foe.hitRadius, 1.2);
          foe.x = pushed.x;
          foe.y = pushed.y;
          foe.stunTimer = Math.max(foe.stunTimer, 0.45);
        }
      }
    }

    // Health Keystone: Undying Pulse prevents fatal blow once per loop with 38% HP & shockwave
    if (this.hp <= 0 && this.hasKeystone('ks_undying_pulse') && !this.undyingPulseUsedThisLoop) {
      this.undyingPulseUsedThisLoop = true;
      this.hp = Math.round(this.maxHp * 0.38);
      this.invulnTimer = 2.5;
      this.triggerShake(8, 0.3);
      this.audio.playSfx('levelup');
      this.showBanner('UNDYING PULSE — SECOND WIND!', 3.0);
      this.pushCombatLog('Undying Pulse restored 38% HP and repelled foes!', '#F59E0B');
      this.vfx.push({
        kind: 'ring',
        x: this.px,
        y: this.py,
        radius: 5.2,
        color: '#F59E0B',
        life: 0.55,
        maxLife: 0.55,
      });
      for (const foe of this.enemies) {
        const dx = foe.x - this.px;
        const dy = foe.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > 0.05 && d <= 5.4) {
          const pushed = this.findClearPosition(foe.x + (dx / d) * 3.0, foe.y + (dy / d) * 3.0, foe.hitRadius, 1.2);
          foe.x = pushed.x;
          foe.y = pushed.y;
          foe.stunTimer = Math.max(foe.stunTimer, 1.1);
        }
      }
    }

    if (this.hp <= 0) {
      this.ended = true;
      this.runActive = false;
      this.flushCritCounter();
      this.audio.pauseTrack();
      const hasActiveBoss = this.bossLockActive || this.enemies.some((e) => e.isBoss);
      const deathContext: 'early_death' | 'boss_death' | 'encore_death' | 'standard' =
        this.loopNumber > 1
          ? 'encore_death'
          : hasActiveBoss
            ? 'boss_death'
            : this.songTime < 22 || this.kills < 5
              ? 'early_death'
              : 'standard';
      this.callbacks.onPlayerDied(
        this.kills,
        this.getRunXpTotal(),
        { ...this.damageBySkill },
        deathContext,
      );
    }
  }

  private updatePickups(dt: number): void {
    const magnetR = 2.7 + this.getSkillTreeRank('loot_magnet') * 1.25;
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      // Smooth scatter decay for Boss orb fountains and RNG bonus XP drops
      if (p.vx || p.vy) {
        p.x += (p.vx ?? 0) * dt;
        p.y += (p.vy ?? 0) * dt;
        const damp = Math.exp(-5.4 * dt);
        p.vx = (p.vx ?? 0) * damp;
        p.vy = (p.vy ?? 0) * damp;
        if (Math.hypot(p.vx, p.vy) < 0.08) {
          p.vx = 0;
          p.vy = 0;
        }
        const clamped = this.clampToCrypt(p.x, p.y, 0.9);
        p.x = clamped.x;
        p.y = clamped.y;
      }

      const dx = this.px - p.x;
      const dy = this.py - p.y;
      const d = Math.hypot(dx, dy);

      if (d <= magnetR) p.magnetized = true;
      if (p.magnetized && d > 0.05) {
        p.x += (dx / d) * 12.2 * dt;
        p.y += (dy / d) * 12.2 * dt;
      }

      if (d <= 0.72) {
        if (p.kind === 'xp') {
          const gained = p.value;
          this.xp += gained;
          this.totalRunXp += gained;
          this.audio.playSfx('xp');
          const hadPending = this.pendingLevelUpQueue.length > 0;
          let gainedAnyLevel = false;
          while (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level += 1;
            this.xpToNext = this.xpRequiredForLevel(this.level);
            this.recomputeVitals(false);
            this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.12);
            this.pendingLevelUpQueue.push(this.level);
            gainedAnyLevel = true;
          }
          if (gainedAnyLevel && !hadPending) {
            this.audio.playSfx('levelup');
            const nextLv = this.consumeNextLevelUp();
            if (nextLv) {
              this.callbacks.onLevelUp(
                nextLv.cards,
                nextLv.rerolls,
                nextLv.draftMode,
                nextLv.draftLevel,
              );
            }
          }
        } else if (p.kind === 'mana') {
          this.addSiphon(p.value);
        } else if (p.kind === 'hp') {
          this.hp = Math.min(this.maxHp, this.hp + p.value * this.contractMods.healingMult);
        } else if (p.kind === 'chest') {
          const luckRank =
            this.getSkillTreeRank('drop_luck') +
            (p.isBossChest && this.hasKeystone('ks_rift_harvester') ? 2 : 0) +
            this.bestiaryBonuses.relicLuckPct / 8 +
            this.contractMods.dropLuckBonus / 12;
          const item = rollGlitchRelicDrop(
            this.profile.selectedRiskTier,
            luckRank,
            Boolean(p.isBossChest),
            this.loopNumber,
            undefined,
            this.profile.unlockedRewardItems ?? [],
            this.profile.overallLevel,
          );
          this.audio.playSfx('chest');
          this.callbacks.onLootDropped(item, Boolean(p.isBossChest));
          const itemName = ITEM_DEF_MAP[item.itemId]?.displayName ?? 'Glitch Relic';
          const itemLv = getItemLevel(item);
          this.pushCombatLog(`Looted ${item.rarity} ${itemName} (iLv ${itemLv})!`, '#FBBF24');
          this.showBanner(
            `${item.rarity.toUpperCase()} iLV ${itemLv} GLITCH RELIC — SECURED IN RUN HAUL`,
            2.6,
          );
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateVfxAndText(dt: number): void {
    for (let i = this.vfx.length - 1; i >= 0; i -= 1) {
      this.vfx[i].life -= dt;
      if (this.vfx[i].life <= 0) this.vfx.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y += f.vy * dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
    if (Math.abs(this.moveX) > 0.08) {
      this.heroFacingRight = this.moveX > 0;
    } else if (Math.abs(this.aimX) > 0.2) {
      this.heroFacingRight = this.aimX > 0;
    }
  }

  private findNearestEnemy(
    x: number,
    y: number,
    maxRange: number,
    exclude?: Set<number>,
  ): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (exclude?.has(e.id)) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d <= bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  // === SNAPSHOT FOR HUD ===
  getHudSnapshot(): HudSnapshot {
    const activeBossEntity = this.enemies.find((e) => e.isBoss && e.hp > 0) ?? null;
    let maxShrineCharge = 0;
    let nearbyShrineOmen: RiskShrineOmen | null = null;
    let closestShrineDist = 4.9;
    for (const s of this.shrines) {
      if (s.activated) continue;
      if (s.charge > maxShrineCharge) maxShrineCharge = s.charge;
      const d = Math.hypot(this.px - s.x, this.py - s.y);
      if (d <= closestShrineDist) {
        closestShrineDist = d;
        nearbyShrineOmen = {
          id: s.id,
          riteId: s.rite.id,
          title: s.rite.title,
          curseSummary: s.rite.curseSummary,
          rewardSummary: s.rite.rewardSummary,
          charge: s.charge,
          chargeDuration: s.chargeDuration,
          inInnerRing: d <= 2.4,
        };
      }
    }

    const activeCombos: string[] = [];
    const comboCheck: Array<[string, string, CoreSkillId[]]> = [
      ['combo_thermal_shock', 'Thermal Shock', ['EmberHex', 'VoidSpark']],
      ['combo_blight_ignition', 'Blight Ignition', ['EmberHex', 'BlightOrb']],
      ['combo_static_orbit', 'Static Orbit', ['VoidSpark', 'PhantomOrbit']],
      ['combo_siphon_conduit', 'Siphon Conduit', ['PhysicalStab']],
      ['combo_voltaic_rivets', 'Voltaic Rivets', ['RivetShot', 'VoidSpark']],
      ['combo_searing_lash', 'Searing Lash', ['CableLash', 'EmberHex']],
      ['combo_venom_blades', 'Venom Blades', ['PhantomOrbit', 'BlightOrb']],
      ['combo_gravity_shatter', 'Gravity Shatter', ['RiftPulse', 'PhysicalStab']],
      ['combo_corrosive_bolts', 'Corrosive Bolts', ['GlitchBolt', 'BlightOrb']],
      ['combo_arcane_guillotine', 'Arcane Guillotine', ['GlitchBolt', 'PhysicalStab']],
      ['combo_plague_rail', 'Plague Rail', ['RivetShot', 'BlightOrb']],
      ['combo_singularity_surge', 'Singularity Surge', ['RiftPulse', 'VoidSpark']],
    ];
    for (const [flagId, label, reqs] of comboCheck) {
      if (this.pickedFlags.has(flagId) && reqs.every((r) => this.unlockedSkills.has(r))) {
        activeCombos.push(label);
      }
    }

    return {
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      mp: Math.round(this.mp),
      maxMp: Math.round(this.maxMp),
      level: this.level,
      xp: Math.round(this.xp),
      xpToNext: this.xpToNext,
      kills: this.kills,
      songTime: this.songTime,
      songDuration: this.songDuration,
      songProgress: Math.min(1, this.songTime / Math.max(1, this.songDuration)),
      loopNumber: this.loopNumber,
      bossLockActive: this.bossLockActive,
      riskShrineBonusXp: this.riskShrineBonusXp,
      activeShrineWaveTimer: Math.max(0, this.activeShrineWaveTimer),
      shrineChargeProgress: maxShrineCharge,
      nearbyShrineOmen,
      boostKind: this.equippedBoost,
      boostCooldown: this.boostCooldown,
      boostCooldownMax: this.boostCooldownMax,
      boostMpCost: this.computeBoostMpCost(),
      overclockTimer: Math.max(0, this.overclockTimer),
      siphonRate: Number(this.getRecentSiphonRate().toFixed(1)),
      unextractedCount: this.unextractedCount,
      activeBoss: activeBossEntity
        ? {
            name: ENEMY_CATALOG[activeBossEntity.archetype].name,
            hp: Math.max(0, Math.round(activeBossEntity.hp)),
            maxHp: activeBossEntity.maxHp,
            isEnraged: activeBossEntity.isEnraged,
          }
        : null,
      bannerText: this.bannerText,
      activeSkills: Array.from(this.unlockedSkills),
      skillSynergyCounts: { ...this.skillSynergyCounts },
      skillSynergyRarityCounts: { ...this.skillSynergyRarityCounts },
      dualMythicSkillId: this.dualMythicSkillId,
      maxSkills: MAX_ACTIVE_SKILLS,
      lockedOutStarter: this.lockedOutStarter,
      activeCombos,
      activeMythics: this.bagSnap.activeMythicPowers.filter((p) => this.hasMythic(p)),
      damageBySkill: { ...this.damageBySkill },
      combatLog: [...this.combatLog],
      obsidianWard: Math.round(this.obsidianWard),
      momentumStacks: this.momentumStacks,
      minimap: {
        playerX: this.px,
        playerY: this.py,
        arenaRadius: this.maxCryptRadius,
        visionRadius: VISION_RADIUS,
        boundaryPoints: this.boundaryPoints,
        exploredCells: Array.from(this.fogCells.values())
          .filter((c) => c.state !== 'unexplored')
          .map((c) => ({ x: c.cx, y: c.cy, visible: c.state === 'visible' })),
        enemies: this.enemies
          .filter((e) => e.isBoss || Math.hypot(e.x - this.px, e.y - this.py) <= VISION_RADIUS + 1.2)
          .slice(0, 60)
          .map((e) => ({
            x: e.x,
            y: e.y,
            isBoss: e.isBoss,
          })),
        shrines: this.shrines.map((s) => ({
          x: s.x,
          y: s.y,
          activated: s.activated,
        })),
        chests: this.pickups
          .filter((p) => p.kind === 'chest')
          .map((p) => ({ x: p.x, y: p.y })),
        extractionPortal: this.halfwayPortal.active
          ? {
              x: this.halfwayPortal.x,
              y: this.halfwayPortal.y,
              active: true,
              charge: this.halfwayPortal.charge,
            }
          : null,
      },
    };
  }

  getRunXpTotal(): number {
    // Calibrated out-of-run Meta XP: ~1-2 levels on clean Loop 1 clear, uncapped 5+ levels on geared Encore/Contract pushes
    const completedLoopProgress = Math.max(0, this.loopNumber - 1) + Math.min(1, this.songTime / Math.max(1, this.songDuration));
    const progressBonus = completedLoopProgress * 155 * (1 + Math.max(0, this.loopNumber - 1) * 0.35);
    return Math.round((this.metaRunXp + progressBonus) * this.contractMods.xpMult);
  }

  getBuildTotalsSnapshot(): BuildTotalsSnapshot {
    return computeBuildTotals(this.profile, this.bagSnap, this.equippedItemCount, {
      level: this.level,
      loopNumber: this.loopNumber,
      unlockedSkills: this.unlockedSkills,
      pickedFlags: this.pickedFlags,
      pickedSynergies: this.pickedSynergies.map((s) => ({ ...s })),
      skillDamageBonus: { ...this.skillDamageBonus },
      skillSynergyCounts: { ...this.skillSynergyCounts },
      extraStatBonuses: { ...this.extraStatBonuses },
      riskShrineBonusXp: this.riskShrineBonusXp,
      boostMpCost: this.computeBoostMpCost(),
      boostCooldown: this.computeBoostCooldown(),
      overclockActive: this.overclockTimer > 0,
      mythicOverdriveActive: this.mythicOverdriveTimer > 0,
      damageBySkill: { ...this.damageBySkill },
    });
  }

  // === DARK-COMIC NOIR OPEN-CIRCLE CANVAS RENDERER ===
  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.save();
    ctx.fillStyle = '#05070A';
    ctx.fillRect(0, 0, width, height);

    const sx = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const sy = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    const isPaintedClifftop = this.currentLayout.renderMode === 'painted_clifftop';
    const biomeTheme = this.currentLayout.biomeTheme;
    const landscapeW = this.currentLayout.landscapeWorldW;
    const landscapeH = this.currentLayout.landscapeWorldH;

    // Unified 2.5D camera framing: guarantees full-bleed landscape coverage with crisp consistent pixel scale
    const isPortraitView = height > width;
    const baseWorldPx = isPortraitView
      ? Math.max(20.5, Math.min(25.5, width / 17.2))
      : Math.max(22.5, Math.min(28.5, Math.min(width, height) / 21.0));
    const worldPx = Math.max(baseWorldPx, width / landscapeW, height / (landscapeH * 0.82));
    const scaleRatio = worldPx / 42;
    setVfxWorldScale(worldPx);

    const halfViewWorldW = width / (2 * worldPx);
    const halfViewWorldH = height / (2 * worldPx * 0.82);
    const maxCamX = Math.max(0, landscapeW * 0.5 - halfViewWorldW);
    const maxCamY = Math.max(0, landscapeH * 0.5 - halfViewWorldH);
    const camTargetX = Math.max(-maxCamX, Math.min(maxCamX, this.px + this.camLookX));
    const camTargetY = Math.max(-maxCamY, Math.min(maxCamY, this.py + this.camLookY));

    const camX = width * 0.5 - camTargetX * worldPx + sx;
    const camY = height * 0.5 - camTargetY * worldPx * 0.82 + sy;

    const toScreen = (wx: number, wy: number) => ({
      x: camX + wx * worldPx,
      y: camY + wy * worldPx * 0.82,
    });

    // Beat-synced musical energy pulse (140 BPM Feed King / 108 BPM Fateful)
    const bpm = this.track?.bpm ?? 140;
    const beatWave = 0.5 + 0.5 * Math.sin((this.simTime * bpm * Math.PI) / 30);
    const isFateful = this.track?.trackId === 'track_02_fateful';

    // 1. FULL-BLEED BESPOKE PAINTED-INK GOTHIC ARENA LANDSCAPE (Feed King & Fateful)
    const lTopLeft = toScreen(-landscapeW * 0.5, -landscapeH * 0.5);
    const lBottomRight = toScreen(landscapeW * 0.5, landscapeH * 0.5);
    const lW = lBottomRight.x - lTopLeft.x;
    const lH = lBottomRight.y - lTopLeft.y;
    const arenaRect = { x: lTopLeft.x, y: lTopLeft.y, w: lW, h: lH };

    drawPaintedArenaBackdrop(ctx, this.currentLayout, arenaRect);
    drawPaintedArenaDynamicOverlay(ctx, this.currentLayout, arenaRect, this.simTime, beatWave);

    if (isPaintedClifftop) {
      // Subtle living twilight chasm mist drifting past the outer cliff edges
      ctx.save();
      const mistDrift = Math.sin(this.simTime * 0.35) * 32;
      const chasmGlow = ctx.createRadialGradient(
        width * 0.5 + mistDrift,
        height * 0.92,
        24,
        width * 0.5 + mistDrift,
        height * 0.92,
        width * 0.52,
      );
      chasmGlow.addColorStop(0, 'rgba(139, 92, 246, 0.08)');
      chasmGlow.addColorStop(1, 'rgba(10, 8, 22, 0)');
      ctx.fillStyle = chasmGlow;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Subtle beat-synced atmospheric wash across the arena
    if (this.beatPulseStrength > 0.02) {
      const pulseR = Math.max(width, height) * 0.58;
      const pulseGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        pulseR * 0.12,
        width * 0.5,
        height * 0.5,
        pulseR,
      );
      const pAlpha = (0.038 * this.beatPulseStrength).toFixed(3);
      pulseGrad.addColorStop(
        0,
        isFateful ? `rgba(56, 189, 248, ${pAlpha})` : `rgba(168, 85, 247, ${pAlpha})`,
      );
      pulseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pulseGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // Fateful Hospital Midnight Rain Streaks & Subtle Flickering ER Fluorescent Tone
    if (isFateful) {
      ctx.save();
      const flicker = Math.sin(this.simTime * 19.3) * Math.sin(this.simTime * 7.1) > 0.86 ? 0.04 : 0;
      if (flicker > 0) {
        ctx.fillStyle = `rgba(186, 230, 253, ${flicker})`;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.13)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      const dropCount = 32;
      for (let r = 0; r < dropCount; r += 1) {
        const seed = r * 137.5;
        const rx = ((seed * 19.3 + this.simTime * 110) % (width + 120)) - 60;
        const ry = ((seed * 27.1 + this.simTime * 460) % (height + 90)) - 45;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 22);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Ground Zones (Animated Acid Mist, Magma Fissures, Lightning Pylon, Ember Delay)
    for (const z of this.zones) {
      drawGroundZoneAnimated(ctx, z, toScreen, this.simTime);
    }

    // 2.25 Real Painted Architectural Extraction Doorway (Northern Stone Archway in Feed King / EXIT Doors in Fateful)
    drawArchitecturalExtractionPortal(
      ctx,
      this.currentLayout.extractionArch,
      arenaRect,
      this.halfwayPortal.active,
      this.halfwayPortal.charge,
      this.simTime,
      beatWave,
      toScreen,
      worldPx,
    );

    // 2.5 First-15-Seconds Zero-Text Signpost Trail toward nearest Shrine or Vault Chest
    if (this.simTime < 18) {
      const targetLandmark =
        this.pickups.find((p) => p.kind === 'chest') ??
        this.shrines.find((s) => !s.activated);
      if (targetLandmark) {
        const hs = toScreen(this.px, this.py);
        const ts = toScreen(targetLandmark.x, targetLandmark.y);
        const tdx = ts.x - hs.x;
        const tdy = ts.y - hs.y;
        const td = Math.hypot(tdx, tdy);
        if (td > 80) {
          ctx.save();
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.25 + beatWave * 0.25})`;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([7, 9]);
          ctx.lineDashOffset = -this.simTime * 32;
          ctx.beginPath();
          ctx.moveTo(hs.x + (tdx / td) * 34, hs.y + (tdy / td) * 34);
          ctx.lineTo(
            hs.x + (tdx / td) * Math.min(td - 28, 220),
            hs.y + (tdy / td) * Math.min(td - 28, 220),
          );
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
    }

    // 3. Gothic Blood-Obsidian Risk Shrines (Approach Preview Ring + 2.5s Charge Arc + Painted Altar)
    for (const s of this.shrines) {
      const sp = toScreen(s.x, s.y);
      const ringRx = 2.4 * worldPx;
      const ringRy = 2.4 * worldPx * 0.82;
      const distToHero = Math.hypot(this.px - s.x, this.py - s.y);

      ctx.save();
      const shrineGrad = ctx.createRadialGradient(sp.x, sp.y, 6, sp.x, sp.y, ringRx * 1.12);
      if (s.activated) {
        shrineGrad.addColorStop(0, 'rgba(74, 222, 128, 0.24)');
        shrineGrad.addColorStop(0.65, 'rgba(74, 222, 128, 0.08)');
        shrineGrad.addColorStop(1, 'rgba(74, 222, 128, 0)');
      } else {
        const a = 0.22 + s.charge * 0.28 + beatWave * 0.07;
        shrineGrad.addColorStop(0, `rgba(225, 29, 72, ${(a * 1.15).toFixed(2)})`);
        shrineGrad.addColorStop(0.55, `rgba(168, 85, 247, ${(a * 0.65).toFixed(2)})`);
        shrineGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      }
      ctx.fillStyle = shrineGrad;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, ringRx * 1.12, ringRy * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rotating Gothic Ritual Circle Perimeter
      if (!s.activated) {
        ctx.save();
        ctx.strokeStyle = distToHero <= 2.4 ? 'rgba(251, 113, 133, 0.85)' : 'rgba(192, 132, 252, 0.52)';
        ctx.lineWidth = distToHero <= 2.4 ? 2.2 : 1.4;
        ctx.setLineDash([10, 7]);
        ctx.lineDashOffset = -this.simTime * 22;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, ringRx * 0.92, ringRy * 0.92, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (!s.activated && s.charge > 0.01) {
        ctx.beginPath();
        ctx.ellipse(
          sp.x,
          sp.y,
          ringRx * 0.86,
          ringRy * 0.86,
          0,
          -Math.PI / 2,
          -Math.PI / 2 + s.charge * Math.PI * 2,
        );
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Painted 2.5D Blood-Obsidian Gothic Altar Sprite
      const bob = Math.sin(s.pulsePhase) * 2.2;
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y + 5, 26 * scaleRatio, 12 * scaleRatio, 0, 0, Math.PI * 2);
      ctx.fill();

      const altarSprite = getGothicUnitSprite('shrine_blood_altar', biomeTheme);
      if (altarSprite) {
        const aspect = altarSprite.width / Math.max(1, altarSprite.height);
        const drawH = Math.round(108 * scaleRatio);
        const drawW = Math.round(drawH * aspect);
        ctx.save();
        ctx.drawImage(
          altarSprite,
          sp.x - drawW * 0.5,
          sp.y - drawH * 0.86 + bob,
          drawW,
          drawH,
        );
        if (s.activated) {
          const doneGlow = ctx.createRadialGradient(
            sp.x,
            sp.y - 30 * scaleRatio + bob,
            4,
            sp.x,
            sp.y - 30 * scaleRatio + bob,
            42 * scaleRatio,
          );
          doneGlow.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
          doneGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = doneGlow;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - 30 * scaleRatio + bob, 42 * scaleRatio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!s.activated) {
        ctx.font = '700 11px "Cinzel", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(4, 3, 10, 0.96)';
        ctx.shadowBlur = 9;
        ctx.shadowOffsetY = 1.5;
        const label =
          s.charge > 0.01
            ? `${s.rite.title} · ${(s.charge * s.chargeDuration).toFixed(1)}s / ${s.chargeDuration.toFixed(1)}s`
            : s.rite.title;
        ctx.fillStyle = s.charge > 0.01 ? '#FDE68A' : '#F5D0FE';
        ctx.fillText(label, sp.x, sp.y + 22);
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    // 4. Distinctive Enemy Telegraphs + Anti-AFK Crimson Ruin Sigils
    for (const h of this.afkHazards) {
      const hp = toScreen(h.x, h.y);
      const hrx = h.radius * worldPx;
      const hry = h.radius * worldPx * 0.82;
      const pct = Math.max(0.08, Math.min(1, 1 - h.timer / Math.max(0.1, h.maxTimer)));
      ctx.save();
      const grad = ctx.createRadialGradient(hp.x, hp.y, 4, hp.x, hp.y, hrx);
      grad.addColorStop(0, `rgba(225, 29, 72, ${(0.22 + pct * 0.34).toFixed(2)})`);
      grad.addColorStop(0.8, 'rgba(190, 18, 60, 0.16)');
      grad.addColorStop(1, 'rgba(190, 18, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(hp.x, hp.y, hrx, hry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(hp.x, hp.y, hrx, hry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(hp.x, hp.y, hrx * pct, hry * pct, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const e of this.enemies) {
      if (e.telegraphTimer > 0 && e.telegraphRadius > 0) {
        const tp = toScreen(e.telegraphX, e.telegraphY);
        const trx = e.telegraphRadius * worldPx;
        const try_ = e.telegraphRadius * worldPx * 0.82;
        const chargePct = Math.max(
          0.08,
          Math.min(1, 1 - e.telegraphTimer / Math.max(0.1, e.telegraphDuration)),
        );
        ctx.save();
        const teleGrad = ctx.createRadialGradient(tp.x, tp.y, 4, tp.x, tp.y, trx);
        teleGrad.addColorStop(0, 'rgba(225, 29, 72, 0.24)');
        teleGrad.addColorStop(0.75, 'rgba(225, 29, 72, 0.12)');
        teleGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y, trx, try_, 0, 0, Math.PI * 2);
        ctx.fillStyle = teleGrad;
        ctx.fill();

        // Inner expanding soft danger fill shows exact split-second of impact
        const innerGrad = ctx.createRadialGradient(tp.x, tp.y, 2, tp.x, tp.y, Math.max(4, trx * chargePct));
        innerGrad.addColorStop(0, `rgba(251, 113, 133, ${(0.28 + chargePct * 0.26).toFixed(2)})`);
        innerGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y, trx * chargePct, try_ * chargePct, 0, 0, Math.PI * 2);
        ctx.fillStyle = innerGrad;
        ctx.fill();
        ctx.restore();
      }

      if (e.casterAimTimer > 0) {
        const ep = toScreen(e.x, e.y);
        const end = toScreen(
          e.x + Math.cos(e.casterAimAngle) * 10.5,
          e.y + Math.sin(e.casterAimAngle) * 10.5,
        );
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(ep.x, ep.y - 20);
        ctx.lineTo(end.x, end.y - 20);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // 5. Pickups + Loot Hunter Vertical Signal Rarity Light Pillars on Vault Chests!
    for (const p of this.pickups) {
      if (Math.hypot(p.x - this.px, p.y - this.py) > VISION_RADIUS + 2.6 && p.kind !== 'chest') {
        continue;
      }
      if (p.kind === 'chest') {
        const cp = toScreen(p.x, p.y);
        const beamColor = p.isBossChest ? '#FF4D94' : '#C084FC';
        const beamSecondary = p.isBossChest ? '#FBBF24' : '#A855F7';
        ctx.save();
        const beamH = p.isBossChest ? 195 : 145;
        const beamW = p.isBossChest ? 38 : 26;
        const grad = ctx.createLinearGradient(cp.x, cp.y, cp.x, cp.y - beamH);
        grad.addColorStop(0, `${beamColor}AA`);
        grad.addColorStop(0.45, `${beamSecondary}48`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cp.x - beamW * 0.5, cp.y - beamH, beamW, beamH);

        // Soft pulsing radial ground loot aura (zero hard outline)
        const auraRx = (28 + beatWave * 6) * (p.isBossChest ? 1.25 : 1);
        const auraRy = auraRx * 0.52;
        const lg = ctx.createRadialGradient(cp.x, cp.y + 4, 2, cp.x, cp.y + 4, auraRx);
        lg.addColorStop(0, `${beamColor}66`);
        lg.addColorStop(0.65, `${beamSecondary}22`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.ellipse(cp.x, cp.y + 4, auraRx, auraRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawPickupAnimated(ctx, p, toScreen, this.simTime, getGothicUnitSprite('vault_chest', biomeTheme));
    }

    // 6. Y-Sorted 2.5D World Renderables (Built-In Procedural Planters, Harmonized ER Beds, Units, Hero & Little Bot)
    interface DrawEntry {
      y: number;
      draw: () => void;
    }
    const drawList: DrawEntry[] = [];

    // Y-Sorted Painted-Ink 2.5D Arena Depth Props (Broken Mossy Stone Planters in Feed King · Weathered Hospital Gurneys in Fateful)
    for (const lob of this.levelObstacles) {
      if (Math.hypot(lob.x - this.px, lob.y - this.py) > VISION_RADIUS + 18) continue;
      drawList.push({
        y: lob.y + lob.halfH * 0.45,
        draw: () => {
          drawPaintedDepthObstacle(ctx, lob, toScreen, worldPx);
        },
      });
    }

    // Overclock Surge Violet-Amber Motion Echo Afterimages
    if (this.overclockEchoTrail.length > 0) {
      const echoHero = getGothicUnitSprite('hero_hooded', biomeTheme);
      if (echoHero) {
        const heroDrawH = Math.round(worldPx * 1.88);
        const drawH = Math.round(heroDrawH * 1.04);
        const drawW = drawH * (echoHero.width / Math.max(1, echoHero.height));
        for (const tr of this.overclockEchoTrail) {
          const frac = Math.max(0, tr.life / tr.maxLife);
          drawList.push({
            y: tr.y - 0.05,
            draw: () => {
              const tsp = toScreen(tr.x, tr.y);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = frac * 0.34;
              ctx.translate(tsp.x, tsp.y + 2);
              if (!tr.facingRight) ctx.scale(-1, 1);
              ctx.drawImage(echoHero, -drawW * 0.5, -drawH * 0.94, drawW, drawH);
              ctx.restore();
            },
          });
        }
      }
    }

    // 2.5D Animated Enemies & Multi-Phase Bosses (harmonized scale with pulled-back camera!)
    for (const e of this.enemies) {
      const distToHero = Math.hypot(e.x - this.px, e.y - this.py);
      if (!e.isBoss && distToHero > VISION_RADIUS + 2.4) continue;

      drawList.push({
        y: e.y,
        draw: () => {
          const sp = toScreen(e.x, e.y);
          const def = ENEMY_CATALOG[e.archetype];
          const speedMag = Math.hypot(e.vx, e.vy);
          const isFloating =
            def.aiStyle === 'weave' ||
            e.archetype === 'FlatlineWisp' ||
            e.archetype === 'IvDripPhantom';
          const phase = this.simTime * (isFloating ? 6.8 : 11.8) + e.id * 1.7;
          const stride = Math.sin(phase);
          const strideHop = Math.abs(stride);
          const moveRatio = Math.min(1, speedMag / 2.2);
          const hitRecoil = e.hitFlash > 0 ? Math.min(1, e.hitFlash * 7.5) : 0;
          const bob = isFloating
            ? stride * 4.4 - 5
            : -strideHop * Math.min(5.6, 1.8 + moveRatio * 3.8);
          const squashAmt = strideHop * 0.068 * Math.max(0.35, moveRatio);
          const scaleX =
            (e.facingRight ? 1 : -1) *
            (1 + squashAmt + hitRecoil * 0.09);
          const scaleY = 1 - squashAmt * 0.92 - hitRecoil * 0.08;
          const lean =
            e.vx * 0.034 +
            (e.facingRight ? -hitRecoil * 0.14 : hitRecoil * 0.14) +
            (e.telegraphTimer > 0 ? Math.sin(this.simTime * 44) * 0.095 : 0);
          const scaledVis = e.visualSize * (worldPx / 38);

          ctx.save();
          // Softened multi-layered ambient contact shadow & subtle courtyard rim bounce
          const shadR = scaledVis * 0.42;
          const shadGrad = ctx.createRadialGradient(sp.x, sp.y + 3, 2, sp.x, sp.y + 3, shadR);
          shadGrad.addColorStop(0, 'rgba(4, 3, 9, 0.72)');
          shadGrad.addColorStop(0.65, 'rgba(6, 5, 14, 0.35)');
          shadGrad.addColorStop(1, 'rgba(6, 5, 14, 0)');
          ctx.fillStyle = shadGrad;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y + 3, shadR, shadR * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();

          if (e.isBoss) {
            const bRad = scaledVis * (0.56 + beatWave * 0.05);
            const bColor = e.isEnraged ? 'rgba(255, 77, 148, 0.32)' : 'rgba(192, 132, 252, 0.24)';
            const bg = ctx.createRadialGradient(sp.x, sp.y + 3, 4, sp.x, sp.y + 3, bRad);
            bg.addColorStop(0, bColor);
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.ellipse(sp.x, sp.y + 3, bRad, bRad * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          const gothicEnemySprite = getGothicUnitSprite(e.archetype as GothicUnitKey, biomeTheme);
          if (gothicEnemySprite) {
            ctx.save();
            ctx.translate(sp.x, sp.y + 2 + bob);
            ctx.rotate(lean);
            ctx.scale(scaleX, scaleY);
            const aspect = gothicEnemySprite.width / Math.max(1, gothicEnemySprite.height);
            const drawH = scaledVis * (e.isBoss ? 1.24 : 1.16);
            const drawW = drawH * aspect;
            ctx.drawImage(gothicEnemySprite, -drawW * 0.5, -drawH * 0.92, drawW, drawH);
            if (e.hitFlash > 0) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = Math.min(0.75, e.hitFlash * 6.5);
              ctx.drawImage(gothicEnemySprite, -drawW * 0.5, -drawH * 0.92, drawW, drawH);
            }
            ctx.restore();
          }

          // Soft feathered status glows (replaces harsh static orange/cyan circles!)
          if (e.armorMeltTimer > 0) {
            const meltR = scaledVis * 0.46;
            const mg = ctx.createRadialGradient(
              sp.x,
              sp.y - scaledVis * 0.42,
              2,
              sp.x,
              sp.y - scaledVis * 0.42,
              meltR,
            );
            mg.addColorStop(0, 'rgba(249, 115, 22, 0.26)');
            mg.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y - scaledVis * 0.42, meltR, 0, Math.PI * 2);
            ctx.fill();
          }
          if (e.stunTimer > 0) {
            const sg = ctx.createRadialGradient(
              sp.x,
              sp.y - scaledVis * 0.88,
              1,
              sp.x,
              sp.y - scaledVis * 0.88,
              14,
            );
            sg.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
            sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.ellipse(sp.x, sp.y - scaledVis * 0.88, 14, 7, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          if (!e.isBoss && e.hp < e.maxHp) {
            const bw = 30;
            const bx = sp.x - bw * 0.5;
            const by = sp.y - scaledVis * 1.02;
            ctx.fillStyle = '#040307';
            ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 5.5);
            ctx.fillStyle = '#E11D48';
            ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 3.2);
          }
          ctx.restore();
        },
      });
    }

    // 2.5D Animated GlitchBorn Hero Survivor (proportionally grounded in pulled-back world)
    drawList.push({
      y: this.py,
      draw: () => {
        const sp = toScreen(this.px, this.py);
        const moveMag = Math.min(1, Math.hypot(this.moveX, this.moveY));
        const stride = Math.sin(this.walkPhase);
        const bob = moveMag > 0.08 ? -Math.abs(stride) * 4.5 : Math.sin(this.simTime * 3.4) * 1.4;
        const scaleX = (this.heroFacingRight ? 1 : -1) * (1 + moveMag * Math.abs(stride) * 0.055);
        const scaleY = 1 - moveMag * Math.abs(stride) * 0.05;
        const lean = this.moveX * 0.09;
        const heroDrawH = Math.round(worldPx * 1.9);

        ctx.save();
        // Softened ambient contact shadow grounding the hero into the sculpted flagstones
        const shadRad = Math.round(23 * scaleRatio);
        const heroShad = ctx.createRadialGradient(sp.x, sp.y + 3, 2, sp.x, sp.y + 3, shadRad);
        heroShad.addColorStop(0, 'rgba(4, 3, 10, 0.78)');
        heroShad.addColorStop(0.62, 'rgba(18, 12, 34, 0.42)');
        heroShad.addColorStop(1, 'rgba(18, 12, 34, 0)');
        ctx.fillStyle = heroShad;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y + 3, shadRad, shadRad * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Soft radial Obsidian Ward glow if Aegis Siphon shield is active (zero static outline!)
        if (this.obsidianWard > 1) {
          const wardR = 30 * scaleRatio;
          const wg = ctx.createRadialGradient(sp.x, sp.y - heroDrawH * 0.36, 4, sp.x, sp.y - heroDrawH * 0.36, wardR);
          wg.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
          wg.addColorStop(0.65, 'rgba(56, 189, 248, 0.08)');
          wg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - heroDrawH * 0.36, wardR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft diffused Overclock Surge / Spectral Reflex Aura around hero when active
        if (this.overclockTimer > 0 || this.mythicOverdriveTimer > 0 || this.reflexSurgeTimer > 0) {
          const auraColor = this.reflexSurgeTimer > 0 ? '#38BDF8' : '#C084FC';
          const auraR = 38 * scaleRatio;
          const auraGrad = ctx.createRadialGradient(sp.x, sp.y - heroDrawH * 0.36, 5, sp.x, sp.y - heroDrawH * 0.36, auraR);
          auraGrad.addColorStop(0, `${auraColor}40`);
          auraGrad.addColorStop(0.6, `${auraColor}16`);
          auraGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - heroDrawH * 0.36, auraR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft beat-synced hero footing luminance (zero harsh static purple ring!)
        const footRad = 22 * scaleRatio * (1 + beatWave * 0.06);
        const footGrad = ctx.createRadialGradient(sp.x, sp.y + 3, 2, sp.x, sp.y + 3, footRad);
        const footRgb =
          this.overclockTimer > 0 || this.mythicOverdriveTimer > 0
            ? '192, 132, 252'
            : this.crimsonOverdriveTimer > 0
              ? '244, 63, 94'
              : '168, 85, 247';
        footGrad.addColorStop(0, `rgba(${footRgb}, 0.24)`);
        footGrad.addColorStop(0.65, `rgba(${footRgb}, 0.08)`);
        footGrad.addColorStop(1, `rgba(${footRgb}, 0)`);
        ctx.fillStyle = footGrad;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y + 3, footRad, footRad * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        const heroSkinKey: GothicUnitKey = 'hero_hooded';
        const gothicHeroSprite = getGothicUnitSprite(heroSkinKey, biomeTheme);
        if (gothicHeroSprite) {
          ctx.save();
          ctx.translate(sp.x, sp.y + 3 + bob);
          ctx.rotate(lean);
          ctx.scale(scaleX, scaleY);
          const aspect = gothicHeroSprite.width / Math.max(1, gothicHeroSprite.height);
          const drawH = Math.round(heroDrawH * 1.04);
          const drawW = drawH * aspect;
          ctx.drawImage(gothicHeroSprite, -drawW * 0.5, -drawH * 0.94, drawW, drawH);
          if (this.playerHitFlash > 0) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.min(0.7, this.playerHitFlash * 3.5);
            ctx.drawImage(gothicHeroSprite, -drawW * 0.5, -drawH * 0.94, drawW, drawH);
          }
          ctx.restore();
        }
        ctx.restore();
      },
    });

    // 2.5D Animated Canon Stylized Little Bot (biome-harmonized & strictly inside cliff/walls!)
    const rawBotX = this.px + Math.cos(this.blueBotAngle) * 1.45;
    const rawBotY = this.py + Math.sin(this.blueBotAngle) * 1.45;
    const botWallMargin = isPaintedClifftop ? 0.45 : 0.65;
    const safeBotPos = this.resolveAllSolidGeometry(rawBotX, rawBotY, 0.42, botWallMargin);
    const botX = safeBotPos.x;
    const botY = safeBotPos.y;
    drawList.push({
      y: botY,
      draw: () => {
        const sp = toScreen(botX, botY);
        const gothicBotSprite = getGothicUnitSprite('lilbot', biomeTheme);
        const bob = -Math.abs(Math.sin(this.simTime * 5.6)) * 3.4;
        ctx.save();
        const bShad = ctx.createRadialGradient(sp.x, sp.y + 3, 1.5, sp.x, sp.y + 3, 13 * scaleRatio);
        bShad.addColorStop(0, isFateful ? 'rgba(4, 10, 16, 0.66)' : 'rgba(4, 3, 10, 0.68)');
        bShad.addColorStop(0.65, isFateful ? 'rgba(4, 10, 16, 0.26)' : 'rgba(4, 3, 10, 0.28)');
        bShad.addColorStop(1, 'rgba(4, 3, 10, 0)');
        ctx.fillStyle = bShad;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y + 3, 13 * scaleRatio, 6 * scaleRatio, 0, 0, Math.PI * 2);
        ctx.fill();
        if (gothicBotSprite) {
          ctx.translate(sp.x, sp.y + 2 + bob);
          if (!this.heroFacingRight) ctx.scale(-1, 1);
          const aspect = gothicBotSprite.width / Math.max(1, gothicBotSprite.height);
          const drawH = Math.round(worldPx * 1.22);
          const drawW = drawH * aspect;
          ctx.drawImage(gothicBotSprite, -drawW * 0.5, -drawH * 0.94, drawW, drawH);
        }
        ctx.restore();
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 7. Painted Phantom Orbit Spectral Scythes & Orbital Saw Blades (100% custom sprites!)
    if (this.unlockedSkills.has('PhantomOrbit')) {
      const bonusBlade = this.orbitalResonanceTimer > 0 ? 1 : 0;
      const count = Math.min(9, 3 + this.skillMods.PhantomOrbit.extraBlades + bonusBlade);
      const orbitR = 2.15 * this.getAreaScale('PhantomOrbit');
      const orbitTags = this.buildSkillVfxTags('PhantomOrbit');
      for (let i = 0; i < count; i += 1) {
        const ang = this.orbitAngle + (i / count) * Math.PI * 2;
        const bp = toScreen(this.px + Math.cos(ang) * orbitR, this.py + Math.sin(ang) * orbitR);
        drawPhantomOrbitBlade(ctx, bp.x, bp.y, ang, this.simTime, orbitTags);
      }
    }

    if (this.orbitalSawTimer > 0) {
      const count = 5 + (this.pickedFlags.has('ab_saw_rare') ? 2 : 0);
      const breathe = 1 + Math.sin(this.simTime * 3.8) * 0.24;
      const rad =
        (2.7 +
          (this.pickedFlags.has('ab_saw_rare') ? 0.8 : 0) +
          (this.pickedFlags.has('mastery_saw_overdrive') ? 0.55 : 0)) *
        breathe *
        this.getAreaScale();
      const isSawOverdrive =
        this.pickedFlags.has('mastery_saw_overdrive') || this.crimsonOverdriveTimer > 0;
      for (let i = 0; i < count; i += 1) {
        const ang = this.orbitalSawAngle + (i / count) * Math.PI * 2;
        const bp = toScreen(this.px + Math.cos(ang) * rad, this.py + Math.sin(ang) * rad);
        drawOrbitalSawBlade(ctx, bp.x, bp.y, this.simTime, isSawOverdrive);
      }
    }

    // 8. Animated Hand-Inked Projectiles (All Skills + Enemy Darts)
    for (const p of this.projectiles) {
      drawProjectileAnimated(ctx, p, toScreen, this.simTime);
    }

    // 9. Animated Hand-Inked Combat VFX (All 15 Attack Animations)
    for (const v of this.vfx) {
      drawVfxAnimated(ctx, v, toScreen, this.simTime);
    }

    // Foreground stone archway lintels & south merlon parapet rectangles removed for pure jagged-edge aesthetic!

    // 10. SANCTUARY-STYLE ATMOSPHERIC VIGNETTE & SIGNAL PINGS (keeps full surrounding landscape visible!)
    const heroScreen = toScreen(this.px, this.py);
    ctx.save();
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.36,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78,
    );
    vig.addColorStop(0, 'rgba(4, 3, 8, 0)');
    vig.addColorStop(0.72, 'rgba(4, 3, 8, 0.16)');
    vig.addColorStop(1, 'rgba(4, 3, 8, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Directional Signal Ping Chevrons for nearby Vault Chests, Shrines, Halfway Portal, and Bosses in the fog
    const pingTargets: Array<{ x: number; y: number; color: string; label: string }> = [];
    if (this.halfwayPortal.active) {
      pingTargets.push({ x: this.halfwayPortal.x, y: this.halfwayPortal.y, color: '#FBBF24', label: 'EXTRACT' });
    }
    for (const p of this.pickups) {
      if (p.kind === 'chest') pingTargets.push({ x: p.x, y: p.y, color: '#FBBF24', label: 'CHEST' });
    }
    for (const s of this.shrines) {
      if (!s.activated) pingTargets.push({ x: s.x, y: s.y, color: '#C084FC', label: 'SHRINE' });
    }
    for (const e of this.enemies) {
      if (e.isBoss) pingTargets.push({ x: e.x, y: e.y, color: '#FF4D94', label: 'BOSS' });
    }
    const pingR = Math.min(width, height) * 0.37;
    for (const pt of pingTargets.slice(0, 5)) {
      const distW = Math.hypot(pt.x - this.px, pt.y - this.py);
      if (distW < 6.2) continue;
      const ang = Math.atan2((pt.y - this.py) * 0.82, pt.x - this.px);
      const px = heroScreen.x + Math.cos(ang) * pingR;
      const py = heroScreen.y + Math.sin(ang) * pingR;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#040307';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 11. Bespoke Soft-Edge Floating Combat Numbers (no harsh black stroke — atmospheric glow melt)
    ctx.save();
    ctx.textAlign = 'center';
    for (const f of this.floatingTexts) {
      const sp = toScreen(f.x, f.y);
      const alpha = Math.max(0, Math.min(1, (f.life / f.maxLife) * 1.15));
      ctx.globalAlpha = alpha;
      const isWord = /[a-zA-Z]/.test(f.text);
      ctx.font = f.big
        ? isWord
          ? '700 15px "Cinzel", Georgia, serif'
          : '800 17px "Cinzel", Georgia, serif'
        : '700 12.5px "Cinzel", Georgia, serif';
      ctx.shadowColor = f.big ? 'rgba(8, 5, 18, 0.95)' : 'rgba(5, 4, 12, 0.9)';
      ctx.shadowBlur = f.big ? 10 : 6;
      ctx.shadowOffsetY = 1.5;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sp.x, sp.y - 28);
    }
    ctx.shadowBlur = 0;
    ctx.restore();

    ctx.restore();
  }
}
