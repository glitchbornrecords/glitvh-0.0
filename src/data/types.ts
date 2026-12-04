export type RunState =
  | 'Hub'
  | 'StarterSelect'
  | 'Running'
  | 'LevelUp'
  | 'BackpackOpen'
  | 'BuildTotals'
  | 'Paused'
  | 'ExtractionPrompt'
  | 'Extracted'
  | 'Dead';

export type StarterRuneType = 'GlitchBolt' | 'PhysicalStab';

export type CoreSkillId =
  | 'GlitchBolt'
  | 'VoidSpark'
  | 'EmberHex'
  | 'BlightOrb'
  | 'RiftPulse'
  | 'PhantomOrbit'
  | 'PhysicalStab'
  | 'RivetShot'
  | 'CableLash';

export type ActiveBoostKind =
  | 'CrimsonBolt'
  | 'GlitchArc'
  | 'OrbitalSaw'
  | 'AcidMist'
  | 'FeedShard'
  | 'OverclockSurge';

export type RarityTier =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic';

export type ItemTag = 'Weapon' | 'Armor' | 'Relic' | 'Scroll' | 'Phial';

export type GothicIconSheet =
  | 'weapons'
  | 'staves'
  | 'armor'
  | 'phials'
  | 'scrolls'
  | 'relics';

export type EnemyArchetype =
  | 'DoomscrollDrone'
  | 'BotFarmCaster'
  | 'ModerationBrute'
  | 'ProxyHoundMiniBoss'
  | 'FeedKingMainBoss'
  | 'OverclockedSovereignBoss'
  | 'FlatlineWisp'
  | 'IvDripPhantom'
  | 'CodeBlueWarden'
  | 'FluorescentShade'
  | 'CodeBlackMiniBoss'
  | 'WaitingRoomReaperBoss'
  | 'ShatteredHeartMonsterBoss'
  | 'PorcelainStalker'
  | 'WindUpSoldier'
  | 'JackInBoxMimic'
  | 'StitchedPlushHorror'
  | 'ClockworkMatronMiniBoss'
  | 'PorcelainMatriarchBoss'
  | 'GrandDollhouseMawEncoreBoss'
  | 'CyberLabMonkey'
  | 'SuitEnforcerApe'
  | 'PsychonautScout'
  | 'EmberCircuitDrake'
  | 'SuitedSilverbackMiniBoss'
  | 'DaBrigPsychonautBoss'
  | 'DragonDeepWithinEncoreBoss';

export type MythicPowerId =
  | 'PrismFracture'      // GlitchBolt: bolts split into 3 ricocheting shards on hit
  | 'TeslaSingularity'   // VoidSpark: chain lightning loops back for overload burst every 4th bounce
  | 'CinderCrown'        // EmberHex: blasts leave burning magma fissures that armor-melt
  | 'PlagueSovereign'    // BlightOrb: orbs pulse toxic shockwaves & burst enemies into spores on kill
  | 'EventHorizon'       // RiftPulse: pulls enemies inward then fires a second inverted nova
  | 'PhantomHalo'        // PhantomOrbit: blades launch in a piercing spiral volley on Active Boost
  | 'ExecutionerRail'    // RivetShot: every 3rd rivet becomes a hyper-piercing bleeding rail slug
  | 'VoltaicHarness'     // CableLash: whip tethers struck enemies so they share 35% damage taken
  | 'ReaperButcher'      // PhysicalStab: cleaves launch crescent shockwaves & execute <18% HP chaff
  | 'OverclockHeart';    // ActiveBoost: triggers 3s overdrive & shaves cooldown per kill

export type TacticalAbilityId =
  | 'executioners_mark'
  | 'void_echo_pulse'
  | 'sanguine_harvest'
  | 'overclock_reflex';

export interface TacticalStats {
  shrinesCleared: number;
  elitesSlain: number;
  bossesSlain: number;
  halfwayExtracts: number;
  highRiskExtracts: number;
  encoreClears: number;
  boostsCast: number;
  skillKills?: Partial<Record<CoreSkillId, number>>;
  totalCrits?: number;
  totalDamageDealt?: number;
  feedKingClears?: number;
  fatefulClears?: number;
}

export interface BestiaryPassiveBonuses {
  level: number;
  maxLevel: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  critChance: number;
  maxHpPct: number;
  bossDamagePct: number;
  relicLuckPct: number;
  unclaimedLevels: number[];
}

export type AffixStatKey =
  | 'maxHp'
  | 'hpRegen'
  | 'maxMp'
  | 'mpRegen'
  | 'physAtk'
  | 'magicAtk'
  | 'critChance'
  | 'critDamage'
  | 'attackSpeed'
  | 'resistance'
  | 'areaScale'
  | 'cooldownReduction'
  | 'boostPower'
  | 'moveSpeed';

export interface RolledAffix {
  id: string;
  label: string;
  statKey?: AffixStatKey;
  skillId?: CoreSkillId;
  value: number;
  isPercent?: boolean;
  minRoll: number;
  maxRoll: number;
}

export interface GridCell {
  x: number;
  y: number;
}

export interface BackpackItemDef {
  itemId: string;
  displayName: string;
  tag: ItemTag;
  iconSheet: GothicIconSheet;
  iconQuadrant: 0 | 1 | 2 | 3;
  accentHex: string;
  cells: GridCell[];
  baseStats: Partial<Record<AffixStatKey, number>>;
  skillBonusId?: CoreSkillId;
  baseSkillLevels?: number;
  allMagicSkillBonus?: boolean;
  adjacencyTargetTag?: ItemTag;
  adjacencyDesc?: string;
  adjacencyStats?: Partial<Record<AffixStatKey, number>>;
  adjacencySkillId?: CoreSkillId;
  adjacencySkillLevels?: number;
  mergePartnerId?: string;
  hybridResultId?: string;
  isHybridOnly?: boolean;
  unlockRequired?: boolean;
  mythicPowerId?: MythicPowerId;
  mythicPowerName?: string;
  mythicPowerDesc?: string;
  mythicTargetSkill?: CoreSkillId | 'ActiveBoost';
  flavor: string;
}

export interface BackpackItemInstance {
  instanceId: string;
  itemId: string;
  rarity: RarityTier;
  tier: number; // 1..5
  itemLevel?: number; // 1+ (drops roll characterLevel -3..+3; defaults to 1 for legacy saves)
  originX: number;
  originY: number;
  rotation: number; // 0..3
  affixes: RolledAffix[];
  mythicPowerId?: MythicPowerId;
}

export interface BackpackStatSnapshot {
  maxHp: number;
  hpRegen: number;
  maxMp: number;
  mpRegen: number;
  physAtk: number;
  magicAtk: number;
  critChance: number;
  critDamage: number;
  attackSpeed: number;
  resistance: number;
  areaScale: number;
  cooldownReduction: number;
  boostPower: number;
  moveSpeed: number;
  skillBonuses: Partial<Record<CoreSkillId, number>>;
  activeMythicPowers: MythicPowerId[];
  activeAdjacencyLinks: number;
  resonanceTier: number;
  resonanceSynergyPct: number;
  resonanceCdrPct: number;
  resonanceComboPct: number;
}

export interface SynergyEffectSpec {
  dmgPct?: number;
  cdrPct?: number;
  areaPct?: number;
  critChance?: number;
  critDamage?: number;
  extraProj?: number;
  pierce?: number;
  bounces?: number;
  siphonBonus?: number;
  armorMelt?: boolean;
  stunSec?: number;
  slowSec?: number;
  bleedDpsPct?: number;
  executePct?: number;
  explodeOnKill?: boolean;
  splitOnHit?: boolean;
  lifeSteal?: number;
  echoNova?: boolean;
  guaranteeCrit?: boolean;
  wideArc?: boolean;
  whirlwind?: boolean;
  pullInward?: boolean;
  soloLoop?: boolean;
  extraBlades?: number;
  spinSpeedPct?: number;
  doubleCast?: boolean;
  arcChain?: number;
}

export interface SynergyDef {
  id: string;
  title: string;
  description: string;
  category: 'Starter' | 'Magic' | 'Physical' | 'Combo' | 'CoreStat' | 'ActiveBoost';
  fixedRarity?: RarityTier;
  minLevel?: number;
  requiresSkill?: CoreSkillId;
  requiresSecondSkill?: CoreSkillId;
  requiresBoost?: ActiveBoostKind;
  requiresFlag?: string;
  forbidsFlag?: string;
  repeatable?: boolean;
  skillTag?: CoreSkillId | ActiveBoostKind;
  isSkillUnlock?: boolean;
  isMythicCapstone?: boolean;
  synergyEffect?: SynergyEffectSpec;
}

export type LevelUpDraftMode =
  | 'skill_unlock'
  | 'synergy'
  | 'fallback_unlock'
  | 'fallback_stat';

export interface RolledSynergyCard {
  def: SynergyDef;
  rarity: RarityTier;
  displayTitle: string;
  displayDescription: string;
  scale: number;
}

export type SongSectionKind = 'intro' | 'verse' | 'build' | 'chorus' | 'bridge' | 'climax';

export interface SongSectionDef {
  startFrac: number;
  endFrac: number;
  kind: SongSectionKind;
  label: string;
  beatsPerSpawn: number;
  surgeOnEntry?: boolean;
  surgePackSize?: number;
}

export interface TrackDspLinks {
  youtubeMusicUrl?: string;
  youtubeVideoUrl?: string;
  spotifyUrl?: string;
  appleMusicUrl?: string;
}

export interface TrackLevelDef {
  trackId: string;
  index: number;
  displayName: string;
  archiveCode: string;
  tapeCode?: string;
  channelLabel?: string;
  cassetteLabel?: string;
  subtitle: string;
  toneMode: 'SatireTechOccult' | 'SolemnHaunting';
  audioUrl: string;
  cutsceneUrl: string;
  dspLinks?: TrackDspLinks;
  durationSec: number;
  bpm: number;
  sections: SongSectionDef[];
  milestones: {
    beat1Elite: number;
    shrine1: number;
    miniBoss: number;
    shrine2: number;
    beat2Ambush: number;
    mainBoss: number;
  };
  standardRoster: EnemyArchetype[];
  miniBoss: EnemyArchetype;
  mainBoss: EnemyArchetype;
  encoreMonsterBoss: EnemyArchetype;
  startBanner: string;
  mainBossHeader: string;
  encoreBossHeader: string;
  deathQuips: string[];
  deathVerdicts: DeathVerdict[];
  extractQuips: string[];
  earlyExtractVerdicts?: ExtractVerdict[];
  firstBossExtractVerdict?: ExtractVerdict;
  postBossExtractVerdicts?: ExtractVerdict[];
  ambientTint: string;
  crystalPrimary: string;
  crystalSecondary: string;
}

export type DeathVerdictContext = 'early_death' | 'boss_death' | 'encore_death' | 'standard';

export interface DeathVerdict {
  header: string;
  quip: string;
  context?: DeathVerdictContext;
}

export type ExtractVerdictTier = 'failed' | 'early' | 'first_boss' | 'post_boss';

export interface ExtractVerdict {
  header: string;
  quip: string;
  tier?: 'early' | 'first_boss' | 'post_boss';
}

export type KeystoneRequirementKind =
  | 'universal'
  | 'all_skills'
  | 'any_skill'
  | 'any_physical'
  | 'melee_and_magic'
  | 'physical_and_magic'
  | 'ember_and_bleed'
  | 'physical_and_blight';

export interface KeystoneRequirement {
  kind: KeystoneRequirementKind;
  skills?: CoreSkillId[];
  label: string;
}

export type ConstellationBranch = 'Magical' | 'Physical' | 'Utility' | 'Health';

export type ConstellationDepthTier = 1 | 2 | 3 | 4;

export interface SkillTreeNodeDef {
  id: string;
  title: string;
  branch: ConstellationBranch;
  tier: 'minor' | 'keystone';
  constellationTier?: ConstellationDepthTier;
  detail: string;
  maxRank: number;
  baseCost: number;
  x: number;
  y: number;
  requiresNodeId?: string;
  targetSkill?: CoreSkillId;
  spriteKey: CoreSkillId | 'Vitals' | 'Offense' | 'Extraction';
  keystoneTag?: string;
  keystoneRequirement?: KeystoneRequirement;
}

export type RiskContractId =
  | 'ironbound_swarm'
  | 'relentless_tempo'
  | 'blood_tithe'
  | 'cursed_surge'
  | 'blighted_aether';

export interface TrackMasteryRecord {
  clears: number;
  bestRiskTier: number;
  bestContractCount: number;
  bestChallengeRating: number;
  bestEncoreLoop: number;
  bestKills: number;
}

export type VhsFxMode = 'full' | 'reduced' | 'off';

export type ThumbstickMode = 'fixed' | 'dynamic';

export type ThumbstickSize = 'standard' | 'large' | 'xlarge';

export const THUMBSTICK_METRICS: Record<
  ThumbstickSize,
  { outerSize: number; knobSize: number; maxRadius: number; label: string }
> = {
  standard: { outerSize: 124, knobSize: 52, maxRadius: 54, label: 'Standard' },
  large: { outerSize: 156, knobSize: 66, maxRadius: 68, label: 'Large' },
  xlarge: { outerSize: 188, knobSize: 78, maxRadius: 82, label: 'Extra Large' },
};

export function getResolvedThumbstickMetrics(
  size: ThumbstickSize = 'large',
  scale = 1.0,
): { outerSize: number; knobSize: number; maxRadius: number; scale: number; label: string } {
  const base = THUMBSTICK_METRICS[size] ?? THUMBSTICK_METRICS.large;
  const clampedScale = Math.max(0.85, Math.min(1.6, Number.isFinite(scale) ? scale : 1.0));
  return {
    outerSize: Math.round(base.outerSize * clampedScale),
    knobSize: Math.round(base.knobSize * clampedScale),
    maxRadius: Math.round(base.maxRadius * clampedScale),
    scale: clampedScale,
    label: base.label,
  };
}

export function overallXpForLevel(lv: number): number {
  // Calibrated for ~1-2 levels on a clean Track 1 run, scaling uncapped to 5+ levels on deep geared Encore pushes
  return Math.round(280 + lv * 175 + Math.pow(lv, 1.58) * 52);
}

export type BatchClaimCategory = 'foes' | 'achievements' | 'tactical' | 'bounties';

export interface BatchClaimSummary {
  count: number;
  sp: number;
  shards: number;
  bestiaryXp: number;
  itemsUnlocked: string[];
  abilitiesUnlocked: string[];
}

export type TutorialPhase = 'cold_open' | 'lilbot_wakeup' | 'complete';

export type SanctuaryFeatureKey =
  | 'satchel'
  | 'constellation'
  | 'lexicon'
  | 'bounties'
  | 'forge'
  | 'portal';

export interface PlayerProfile {
  schemaVersion: number;
  overallLevel: number;
  overallXp: number;
  skillPoints: number;
  salvageShards?: number;
  totalExtractedRuns: number;
  totalKills: number;
  selectedTrackIndex: number;
  selectedRiskTier: number;
  unlockedRiskTier?: number; // Legacy 0..3 progressive Rift level unlock (backward compat)
  unlockedRiskTierByTrack?: Record<string, number>; // Per-track 0..3 Rift level unlock
  firstBossExtractSeen?: boolean; // Triggers one-time highbrow utter disbelief verdict on first Main Boss kill + extract
  firstBossClearedByTrack?: Record<string, boolean>; // True once a track's Main Boss has been defeated at least once (drives mandatory first-boss auto-extract)
  unlockedContractTier?: number; // 1..5 progressive stacked Rift Contract unlock
  activeRiskContracts?: RiskContractId[];
  selectedActiveBoost: ActiveBoostKind;
  skillTreeRanks: Record<string, number>;
  equippedGrid: BackpackItemInstance[];
  hubStash: BackpackItemInstance[];
  lexiconKills: Partial<Record<EnemyArchetype, number>>;
  trackMastery?: Record<string, TrackMasteryRecord>;
  claimedTrackMasteryIds?: string[];
  totalReforges?: number;
  claimedBountyIds?: string[];
  claimedBestiaryIds?: string[];
  claimedAchievementIds?: string[];
  claimedBestiaryLevelRewards?: number[];
  bestiaryBonusXp?: number;
  unlockedRewardItems?: string[];
  unlockedTacticalAbilities?: TacticalAbilityId[];
  tacticalStats?: Partial<TacticalStats>;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  showDamageNumbers: boolean;
  screenShake: boolean;
  thumbstickSize?: ThumbstickSize;
  thumbstickScale?: number;
  vhsFxMode?: VhsFxMode;
  thumbstickMode?: ThumbstickMode;
  equippedHeroSkin?: string;
  equippedBotSkin?: string;
  unlockedSkins?: string[];
  tutorialPhase?: TutorialPhase;
  unlockedSanctuaryFeatures?: SanctuaryFeatureKey[];
  ownedSkus?: string[];
  claimedQuestIds?: string[];
  questStats?: Record<string, number>;
  seasonModeEnabled?: boolean;
  seasonLeaderboard?: Array<{
    id: string;
    dateIso: string;
    trackId: string;
    score: number;
    kills: number;
    loopNumber: number;
    riskTier: number;
    extracted: boolean;
  }>;
  rewardedAdsWatchedToday?: number;
  rewardedAdsDateUtc?: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  xp: number;
  xpToNext: number;
  kills: number;
  songTime: number;
  songDuration: number;
  songProgress: number;
  loopNumber: number;
  bossLockActive: boolean;
  riskShrineBonusXp: number;
  activeShrineWaveTimer: number;
  shrineChargeProgress: number;
  nearbyShrineOmen?: RiskShrineOmen | null;
  boostKind: ActiveBoostKind;
  boostCooldown: number;
  boostCooldownMax: number;
  boostMpCost: number;
  overclockTimer: number;
  siphonRate: number;
  unextractedCount: number;
  activeBoss: {
    name: string;
    hp: number;
    maxHp: number;
    isEnraged: boolean;
  } | null;
  bannerText: string | null;
  activeSkills: CoreSkillId[];
  skillSynergyCounts: Partial<Record<CoreSkillId, number>>;
  skillSynergyRarityCounts?: Partial<Record<CoreSkillId, Partial<Record<RarityTier, number>>>>;
  dualMythicSkillId?: CoreSkillId | null;
  maxSkills: number;
  lockedOutStarter?: StarterRuneType;
  activeCombos: string[];
  activeMythics: MythicPowerId[];
  damageBySkill: Record<string, number>;
  combatLog: Array<{ id: number; text: string; color: string }>;
  obsidianWard?: number;
  momentumStacks?: number;
  beatPulse?: number;
  onBeatWindow?: boolean;
  vhsBurstIntensity?: number;
  tapeCode?: string;
  channelLabel?: string;
  isTrainingRun?: boolean;
  trainingStepId?: 'move' | 'combat_mp' | 'boost_beat' | 'extract';
  trainingPromptTitle?: string;
  trainingPromptBody?: string;
  minimap: {
    playerX: number;
    playerY: number;
    arenaRadius: number;
    visionRadius: number;
    boundaryPoints: Array<{ x: number; y: number }>;
    exploredCells: Array<{ x: number; y: number; visible: boolean }>;
    enemies: Array<{ x: number; y: number; isBoss: boolean }>;
    shrines: Array<{ x: number; y: number; activated: boolean }>;
    chests: Array<{ x: number; y: number }>;
    extractionPortal?: { x: number; y: number; active: boolean; charge: number } | null;
    rivers?: Array<Array<{ x: number; y: number }>>;
    bridges?: Array<Array<{ x: number; y: number }>>;
    obstacles?: Array<{
      x: number;
      y: number;
      halfW: number;
      halfH: number;
      role?: string;
      angleRad?: number;
      radius?: number;
    }>;
  };
}

export interface StatBreakdownRow {
  key: string;
  label: string;
  unit: string;
  base: number;
  skillTree: number;
  backpack: number;
  synergies: number;
  total: number;
  decimals?: number;
}

export interface SkillTotalRow {
  skillId: CoreSkillId;
  name: string;
  school: 'Magic' | 'Physical';
  color: string;
  unlocked: boolean;
  backpackBonusLevels: number;
  synergyCount: number;
  maxSynergies: number;
  synergyDamageMult: number;
  effectiveCooldown: number;
  estimatedHitDamage: number;
  damageDealt: number;
  evolutions: string[];
  activeMythicName?: string;
  activeMythicDesc?: string;
}

export interface PickedSynergyRecord {
  id: string;
  title: string;
  description: string;
  rarity: RarityTier;
  category: SynergyDef['category'];
  skillId?: CoreSkillId;
  count: number;
}

export interface KeystoneStatusEntry {
  id: string;
  title: string;
  detail: string;
  requirementLabel: string;
  active: boolean;
  missingReason?: string;
}

export interface MythicStatusEntry {
  id: MythicPowerId;
  name: string;
  description: string;
  targetSkill: CoreSkillId | 'ActiveBoost';
  active: boolean;
  missingReason?: string;
}

export interface BuildTotalsSnapshot {
  mode: 'hub' | 'run';
  level: number;
  riskTier: number;
  loopNumber: number;
  equippedItemCount: number;
  adjacencyLinks: number;
  stats: StatBreakdownRow[];
  skills: SkillTotalRow[];
  activeBoost: {
    kind: ActiveBoostKind;
    name: string;
    color: string;
    mpCost: number;
    cooldown: number;
    powerMult: number;
    upgrades: string[];
    damageDealt: number;
    mythicPowerName?: string;
  };
  pickedSynergies: PickedSynergyRecord[];
  activeCombos: string[];
  activeMythics: MythicPowerId[];
  activeKeystones?: string[];
  keystoneStatuses?: KeystoneStatusEntry[];
  mythicStatuses?: MythicStatusEntry[];
  activeTacticalAbilities?: TacticalAbilityId[];
}

export const MAX_ACTIVE_SKILLS = 5;
export const MAX_SYNERGIES_PER_SKILL = 10;

/** Per-skill synergy rarity caps (1 Mythic default; Twin Mythic Conduit Keystone allows 2 Mythics on ONE skill per run). */
export const SYNERGY_RARITY_CAPS: Record<RarityTier, number> = {
  Mythic: 1,
  Legendary: 2,
  Epic: 3,
  Rare: 4,
  Uncommon: 5,
  Common: 5,
};

export interface RiskShrineOmen {
  id: number;
  riteId: string;
  title: string;
  curseSummary: string;
  rewardSummary: string;
  charge: number; // 0..1 over 2.5s
  chargeDuration: number;
  inInnerRing: boolean;
}

export const RARITY_ORDER: RarityTier[] = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary',
  'Mythic',
];

export const RARITY_META: Record<
  RarityTier,
  {
    color: string;
    border: string;
    bg: string;
    emblem: string;
    affixMin: number;
    affixMax: number;
    rollMult: number;
  }
> = {
  Common: {
    color: '#CBD5E1',
    border: '#64748B',
    bg: 'rgba(100, 116, 139, 0.16)',
    emblem: 'I',
    affixMin: 1,
    affixMax: 1,
    rollMult: 1.0,
  },
  Uncommon: {
    color: '#4ADE80',
    border: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.16)',
    emblem: 'II',
    affixMin: 1,
    affixMax: 2,
    rollMult: 1.15,
  },
  Rare: {
    color: '#38BDF8',
    border: '#0EA5E9',
    bg: 'rgba(14, 165, 233, 0.18)',
    emblem: 'III',
    affixMin: 2,
    affixMax: 3,
    rollMult: 1.32,
  },
  Epic: {
    color: '#C084FC',
    border: '#A855F7',
    bg: 'rgba(168, 85, 247, 0.2)',
    emblem: 'IV',
    affixMin: 3,
    affixMax: 3,
    rollMult: 1.45,
  },
  Legendary: {
    color: '#FBBF24',
    border: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.22)',
    emblem: 'V',
    affixMin: 3,
    affixMax: 4,
    rollMult: 1.65,
  },
  Mythic: {
    color: '#FF4D94',
    border: '#FF2E7E',
    bg: 'rgba(255, 46, 126, 0.24)',
    emblem: 'M',
    affixMin: 4,
    affixMax: 4,
    rollMult: 1.88,
  },
};
