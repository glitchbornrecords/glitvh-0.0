import { RELEASE_FLAGS } from '../config/releaseFlags';
import {
  BackpackItemDef,
  BackpackItemInstance,
  PlayerProfile,
  RARITY_META,
  RarityTier,
  RiskContractId,
  RolledAffix,
  TrackMasteryRecord,
} from './types';
import { TRACK_CATALOG } from './tracks';
import {
  getAffixHybridMultiplier,
  getItemLevel,
  getItemLevelStatMultiplier,
  getStatAffixDecimals,
  getTierMultiplier,
  rollAffixesForItem,
  STAT_AFFIX_POOL,
} from './items';

// =========================================================================
// 1. PROGRESSIVE 5-STEP STACKED RIFT CONTRACTS & RIFT TIER UNLOCK LADDER
// =========================================================================

export interface RiskContractDef {
  id: RiskContractId;
  order: 1 | 2 | 3 | 4 | 5;
  title: string;
  sigil: string;
  accent: string;
  curseSummary: string;
  rewardSummary: string;
  unlockRequirementLabel: string;
  xpBonusPct: number;
  shardBonusPct: number;
  dropLuckBonus: number;
  bonusBossDropPct: number;
  enemyHpBonusPct?: number;
  enemySpeedBonusPct?: number;
  enemyDmgBonusPct?: number;
  extraSurgeFoes?: number;
  healingPenaltyPct?: number;
  mpRegenPenaltyPct?: number;
  earlyEnrageHpFrac?: number;
}

export const RISK_CONTRACTS: RiskContractDef[] = [
  {
    id: 'ironbound_swarm',
    order: 1,
    title: 'Seal I · Ironbound Swarm',
    sigil: 'I',
    accent: '#94A3B8',
    curseSummary: 'Foes & elites gain +30% Max HP and heavier obsidian plating.',
    rewardSummary: '+25% XP · +30% Shards · +15% Luck · +12% Extra Boss Drop',
    unlockRequirementLabel: 'Available from Run 1 — Clear with Seal I to unlock Seal II.',
    xpBonusPct: 25,
    shardBonusPct: 30,
    dropLuckBonus: 15,
    bonusBossDropPct: 12,
    enemyHpBonusPct: 30,
  },
  {
    id: 'relentless_tempo',
    order: 2,
    title: 'Seal II · Relentless Tempo',
    sigil: 'II',
    accent: '#38BDF8',
    curseSummary: 'Enemies advance +16% faster and song surges spawn +2 extra foes.',
    rewardSummary: '+28% XP · +35% Shards · +16% Luck · +15% Extra Boss Drop',
    unlockRequirementLabel: 'Unlock by extracting with Seal I active. Clear I + II together for Seal III.',
    xpBonusPct: 28,
    shardBonusPct: 35,
    dropLuckBonus: 16,
    bonusBossDropPct: 15,
    enemySpeedBonusPct: 16,
    extraSurgeFoes: 2,
  },
  {
    id: 'blood_tithe',
    order: 3,
    title: 'Seal III · Blood Tithe',
    sigil: 'III',
    accent: '#FB7185',
    curseSummary: 'All healing, leech, and HP regeneration are reduced by 35%.',
    rewardSummary: '+32% XP · +40% Shards · +20% Luck · +18% Extra Boss Drop',
    unlockRequirementLabel: 'Unlock by extracting with Seals I + II stacked. Clear I–III together for Seal IV.',
    xpBonusPct: 32,
    shardBonusPct: 40,
    dropLuckBonus: 20,
    bonusBossDropPct: 18,
    healingPenaltyPct: 35,
  },
  {
    id: 'cursed_surge',
    order: 4,
    title: 'Seal IV · Cursed Surge',
    sigil: 'IV',
    accent: '#F59E0B',
    curseSummary: 'Enemy hits deal +25% damage and bosses enrage earlier at 65% HP.',
    rewardSummary: '+36% XP · +45% Shards · +24% Luck · +22% Extra Boss Drop',
    unlockRequirementLabel: 'Unlock by extracting with Seals I–III stacked. Clear I–IV together for Seal V.',
    xpBonusPct: 36,
    shardBonusPct: 45,
    dropLuckBonus: 24,
    bonusBossDropPct: 22,
    enemyDmgBonusPct: 25,
    earlyEnrageHpFrac: 0.65,
  },
  {
    id: 'blighted_aether',
    order: 5,
    title: 'Seal V · Blighted Aether',
    sigil: 'V',
    accent: '#C084FC',
    curseSummary: 'Passive MP regeneration reduced by 25% — tests Siphon & Physical builds.',
    rewardSummary: '+42% XP · +55% Shards · +30% Luck · +33% Extra Boss Drop',
    unlockRequirementLabel: 'Unlock by extracting with Seals I–IV stacked. Stack all V for Peak Archive Loot.',
    xpBonusPct: 42,
    shardBonusPct: 55,
    dropLuckBonus: 30,
    bonusBossDropPct: 33,
    mpRegenPenaltyPct: 25,
  },
];

export const RISK_CONTRACT_ORDER: RiskContractId[] = RISK_CONTRACTS.map((c) => c.id);

export const RISK_CONTRACT_MAP: Record<RiskContractId, RiskContractDef> = Object.fromEntries(
  RISK_CONTRACTS.map((c) => [c.id, c]),
) as Record<RiskContractId, RiskContractDef>;

export function getUnlockedContractTier(profile: PlayerProfile): number {
  return Math.max(1, Math.min(5, profile.unlockedContractTier ?? 1));
}

export function isContractUnlocked(profile: PlayerProfile, contractId: RiskContractId): boolean {
  const def = RISK_CONTRACT_MAP[contractId];
  if (!def) return false;
  return def.order <= getUnlockedContractTier(profile);
}

export function getUnlockedRiskTier(profile: PlayerProfile, trackId?: string): number {
  const byTrack = profile.unlockedRiskTierByTrack;
  if (trackId) {
    if (byTrack && typeof byTrack[trackId] === 'number' && Number.isFinite(byTrack[trackId])) {
      return Math.max(0, Math.min(3, byTrack[trackId]));
    }
    if (!byTrack && trackId === 'track_01_feed_king') {
      return Math.max(0, Math.min(3, profile.unlockedRiskTier ?? 0));
    }
    return 0;
  }
  if (byTrack) {
    const vals = Object.values(byTrack).filter(
      (v): v is number => typeof v === 'number' && Number.isFinite(v),
    );
    if (vals.length > 0) {
      return Math.max(0, Math.min(3, Math.max(...vals, profile.unlockedRiskTier ?? 0)));
    }
  }
  return Math.max(0, Math.min(3, profile.unlockedRiskTier ?? 0));
}

export interface TrackUnlockStatus {
  unlocked: boolean;
  requirementText: string;
  missingSteps: string[];
}

export function hasClearedTrackMainBoss(profile: PlayerProfile, trackId: string): boolean {
  return (
    Boolean(profile.firstBossClearedByTrack?.[trackId]) ||
    getUnlockedRiskTier(profile, trackId) >= 1 ||
    (profile.trackMastery?.[trackId]?.clears ?? 0) >= 1
  );
}

export function isTrackUnlocked(profile: PlayerProfile, trackId: string): TrackUnlockStatus {
  if (RELEASE_FLAGS.UNLOCK_ALL_TAPES_FOR_PLAYTEST) {
    return { unlocked: true, requirementText: 'Playtest Unlocked', missingSteps: [] };
  }
  if (trackId === 'track_01_feed_king' || trackId === 'track_02_fateful') {
    return { unlocked: true, requirementText: 'Unlocked', missingSteps: [] };
  }
  if (trackId === 'track_03_cursery_rhymez') {
    const missingSteps: string[] = [];
    if (getUnlockedRiskTier(profile, 'track_01_feed_king') < 2) {
      missingSteps.push('Beat Difficulty 1 & 2 on Feed King');
    }
    if (getUnlockedRiskTier(profile, 'track_02_fateful') < 2) {
      missingSteps.push('Beat Difficulty 1 & 2 on Fateful');
    }
    return {
      unlocked: missingSteps.length === 0,
      requirementText: 'Beat Difficulty 1 & 2 on Feed King & Fateful to unlock',
      missingSteps,
    };
  }
  if (trackId === 'track_04_steel_and_flesh') {
    const unlocked = getUnlockedRiskTier(profile, 'track_03_cursery_rhymez') >= 2;
    return {
      unlocked,
      requirementText: 'Beat Difficulty 1 & 2 on Cursery Rhymez to unlock',
      missingSteps: unlocked ? [] : ['Beat Difficulty 1 & 2 on Cursery Rhymez'],
    };
  }
  const idx = TRACK_CATALOG.findIndex((t) => t.trackId === trackId);
  const prev = idx > 0 ? TRACK_CATALOG[idx - 1] : TRACK_CATALOG[TRACK_CATALOG.length - 1];
  if (prev && prev.trackId !== trackId) {
    const unlocked = getUnlockedRiskTier(profile, prev.trackId) >= 2;
    return {
      unlocked,
      requirementText: `Beat Difficulty 1 & 2 on ${prev.displayName} to unlock`,
      missingSteps: unlocked ? [] : [`Beat Difficulty 1 & 2 on ${prev.displayName}`],
    };
  }
  return { unlocked: true, requirementText: 'Unlocked', missingSteps: [] };
}

export interface TapeScalingProfile {
  trackIndex: number;
  riskTier: number;
  hpMult: number;
  dmgMult: number;
  speedMult: number;
  xpMult: number;
  dropLuckBonus: number;
  minRarity: RarityTier;
  recommendedLevel: number;
  recommendedArmorLabel: string;
}

export function getTapeScalingProfile(trackIndex: number, riskTier: number): TapeScalingProfile {
  const t = Math.max(0, Math.floor(trackIndex));
  const r = Math.max(0, Math.min(3, Math.floor(riskTier)));
  const tierScore = t * 2 + r;
  const hpMult = Number((1 + t * 0.42 + r * 0.34 + t * r * 0.14).toFixed(2));
  const dmgMult = Number((1 + t * 0.24 + r * 0.24 + t * r * 0.08).toFixed(2));
  const speedMult = Number((1 + t * 0.04 + r * 0.06).toFixed(2));
  const xpMult = Number((1 + t * 0.35 + r * 0.3).toFixed(2));
  const dropLuckBonus = t * 18 + r * 16;
  const minRarity: RarityTier =
    tierScore >= 7
      ? 'Legendary'
      : tierScore >= 5
        ? 'Epic'
        : tierScore >= 3
          ? 'Rare'
          : tierScore >= 1
            ? 'Uncommon'
            : 'Common';
  const recommendedLevel = Math.max(1, Math.round(1 + tierScore * 3.2));
  const recommendedArmorLabel =
    tierScore >= 7
      ? 'Legendary / Mythic Gear'
      : tierScore >= 5
        ? 'Epic+ Armor & Relics'
        : tierScore >= 3
          ? 'Rare+ Armor & Stars'
          : tierScore >= 1
            ? 'Uncommon+ Gear'
            : 'Starter / Common Gear';
  return {
    trackIndex: t,
    riskTier: r,
    hpMult,
    dmgMult,
    speedMult,
    xpMult,
    dropLuckBonus,
    minRarity,
    recommendedLevel,
    recommendedArmorLabel,
  };
}

export function getRequiredStackIds(tier: number): RiskContractId[] {
  const clamped = Math.max(1, Math.min(5, tier));
  return RISK_CONTRACT_ORDER.slice(0, clamped);
}

export function sanitizeActiveContracts(
  profile: PlayerProfile,
  ids?: RiskContractId[],
): RiskContractId[] {
  const maxTier = getUnlockedContractTier(profile);
  const validSet = new Set(RISK_CONTRACT_ORDER.slice(0, maxTier));
  return Array.from(new Set((ids ?? []).filter((id) => validSet.has(id))));
}

/**
 * Evaluates sequential stacked Rift Contract unlock after a full song extraction:
 * - Clearing with Seal 1 -> unlocks Seal 2
 * - Clearing with Seals 1+2 together -> unlocks Seal 3
 * - Clearing with Seals 1+2+3 together -> unlocks Seal 4
 * - Clearing with Seals 1+2+3+4 together -> unlocks Seal 5
 */
export function evaluateContractLadderUnlock(
  currentUnlockedTier: number,
  activeContracts: RiskContractId[],
  completedFullSong: boolean,
): { nextTier: number; newlyUnlockedSeal: RiskContractDef | null } {
  const cur = Math.max(1, Math.min(5, currentUnlockedTier));
  if (!completedFullSong || cur >= 5) {
    return { nextTier: cur, newlyUnlockedSeal: null };
  }
  const activeSet = new Set(activeContracts);
  const required = getRequiredStackIds(cur);
  const satisfied = required.every((id) => activeSet.has(id));
  if (!satisfied) {
    return { nextTier: cur, newlyUnlockedSeal: null };
  }
  const nextTier = Math.min(5, cur + 1);
  return {
    nextTier,
    newlyUnlockedSeal: RISK_CONTRACTS[nextTier - 1] ?? null,
  };
}

/**
 * Sequential per-track Rift Risk Tier unlock (0 -> 1 -> 2 -> 3) upon completing a full song
 * on the current highest unlocked Rift Tier for that track.
 * Supports both per-track `(profile, trackId, runRiskTier, completedFullSong)` and legacy
 * `(currentUnlockedRisk, runRiskTier, completedFullSong)` signatures.
 */
export function evaluateRiskTierUnlock(
  profile: PlayerProfile,
  trackId: string,
  runRiskTier: number,
  completedFullSong: boolean,
): {
  nextRiskTier: number;
  unlockedNewRisk: boolean;
  unlockedRiskTierByTrack: Record<string, number>;
};
export function evaluateRiskTierUnlock(
  currentUnlockedRisk: number,
  runRiskTier: number,
  completedFullSong: boolean,
): { nextRiskTier: number; unlockedNewRisk: boolean };
export function evaluateRiskTierUnlock(
  profileOrCurrent: PlayerProfile | number,
  trackIdOrRunRisk: string | number,
  runRiskOrCompleted: number | boolean,
  completedFullSongArg?: boolean,
): {
  nextRiskTier: number;
  unlockedNewRisk: boolean;
  unlockedRiskTierByTrack?: Record<string, number>;
} {
  if (typeof profileOrCurrent === 'number') {
    const cur = Math.max(0, Math.min(3, profileOrCurrent));
    const runRiskTier = typeof trackIdOrRunRisk === 'number' ? trackIdOrRunRisk : 0;
    const completedFullSong = Boolean(runRiskOrCompleted);
    if (!completedFullSong || cur >= 3) {
      return { nextRiskTier: cur, unlockedNewRisk: false };
    }
    if (runRiskTier >= cur) {
      return { nextRiskTier: cur + 1, unlockedNewRisk: true };
    }
    return { nextRiskTier: cur, unlockedNewRisk: false };
  }

  const profile = profileOrCurrent;
  const trackId = String(trackIdOrRunRisk);
  const runRiskTier = typeof runRiskOrCompleted === 'number' ? runRiskOrCompleted : 0;
  const completedFullSong = Boolean(completedFullSongArg);
  const cur = getUnlockedRiskTier(profile, trackId);
  const nextMap: Record<string, number> = { ...(profile.unlockedRiskTierByTrack ?? {}) };
  if (typeof nextMap[trackId] !== 'number') {
    nextMap[trackId] = cur;
  }

  if (!completedFullSong || cur >= 3) {
    return {
      nextRiskTier: cur,
      unlockedNewRisk: false,
      unlockedRiskTierByTrack: nextMap,
    };
  }
  if (runRiskTier >= cur) {
    const next = cur + 1;
    nextMap[trackId] = next;
    return {
      nextRiskTier: next,
      unlockedNewRisk: true,
      unlockedRiskTierByTrack: nextMap,
    };
  }
  return {
    nextRiskTier: cur,
    unlockedNewRisk: false,
    unlockedRiskTierByTrack: nextMap,
  };
}

export interface ComputedContractModifiers {
  activeIds: RiskContractId[];
  activeCount: number;
  challengeRating: number;
  xpMult: number;
  shardMult: number;
  dropLuckBonus: number;
  bonusBossDropPct: number; // Chance for an extra relic chest from Mini-Bosses / Bosses / Encore
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyDmgMult: number;
  extraSurgeFoes: number;
  healingMult: number;
  mpRegenMult: number;
  bossEnrageThreshold: number;
  fullFiveStackActive: boolean;
}

export function computeContractModifiers(
  activeContracts?: RiskContractId[],
): ComputedContractModifiers {
  const unique = Array.from(
    new Set((activeContracts ?? []).filter((id): id is RiskContractId => Boolean(RISK_CONTRACT_MAP[id]))),
  );
  let xpBonusPct = 0;
  let shardBonusPct = 0;
  let dropLuckBonus = 0;
  let bonusBossDropPct = 0;
  let enemyHpBonusPct = 0;
  let enemySpeedBonusPct = 0;
  let enemyDmgBonusPct = 0;
  let extraSurgeFoes = 0;
  let healingPenaltyPct = 0;
  let mpRegenPenaltyPct = 0;
  let bossEnrageThreshold = 0.5;

  for (const id of unique) {
    const def = RISK_CONTRACT_MAP[id];
    xpBonusPct += def.xpBonusPct;
    shardBonusPct += def.shardBonusPct;
    dropLuckBonus += def.dropLuckBonus;
    bonusBossDropPct += def.bonusBossDropPct;
    enemyHpBonusPct += def.enemyHpBonusPct ?? 0;
    enemySpeedBonusPct += def.enemySpeedBonusPct ?? 0;
    enemyDmgBonusPct += def.enemyDmgBonusPct ?? 0;
    extraSurgeFoes += def.extraSurgeFoes ?? 0;
    healingPenaltyPct += def.healingPenaltyPct ?? 0;
    mpRegenPenaltyPct += def.mpRegenPenaltyPct ?? 0;
    if (def.earlyEnrageHpFrac && def.earlyEnrageHpFrac > bossEnrageThreshold) {
      bossEnrageThreshold = def.earlyEnrageHpFrac;
    }
  }

  // Stacking synergy bonus when running multiple Seals together (rewards 2/3/4/5 stacked runs)
  const stackSynergyMult = unique.length >= 5 ? 1.25 : unique.length >= 3 ? 1.12 : 1.0;

  return {
    activeIds: unique,
    activeCount: unique.length,
    challengeRating: unique.length,
    xpMult: 1 + (xpBonusPct * stackSynergyMult) / 100,
    shardMult: 1 + (shardBonusPct * stackSynergyMult) / 100,
    dropLuckBonus: Math.round(dropLuckBonus * stackSynergyMult),
    bonusBossDropPct: Math.min(100, Math.round(bonusBossDropPct * stackSynergyMult)),
    enemyHpMult: 1 + enemyHpBonusPct / 100,
    enemySpeedMult: 1 + enemySpeedBonusPct / 100,
    enemyDmgMult: 1 + enemyDmgBonusPct / 100,
    extraSurgeFoes,
    healingMult: Math.max(0.35, 1 - healingPenaltyPct / 100),
    mpRegenMult: Math.max(0.45, 1 - mpRegenPenaltyPct / 100),
    bossEnrageThreshold,
    fullFiveStackActive: unique.length >= 5,
  };
}

// =========================================================================
// 2. GOTHIC RISK SHRINE RITES (CLEAR CURSE & REWARD PREVIEW)
// =========================================================================

export interface RiskShrineRiteDef {
  id: string;
  title: string;
  curseSummary: string;
  rewardSummary: string;
  surgeDurationSec: number;
  extraAmbushCount: number;
  bonusXpFrac: number;
  bonusShards: number;
  enemyHpBoost: number;
  hpTaxFrac?: number;
}

export const RISK_SHRINE_RITES: RiskShrineRiteDef[] = [
  {
    id: 'rite_obsidian_swarm',
    title: 'Rite of the Obsidian Swarm',
    curseSummary: 'Unleashes a 20s Rift Surge & 6 armored ambush foes from the jagged edge.',
    rewardSummary: 'Guaranteed Boss Relic Chest · +25% Run XP · +8 Shards',
    surgeDurationSec: 20,
    extraAmbushCount: 6,
    bonusXpFrac: 0.25,
    bonusShards: 8,
    enemyHpBoost: 1.22,
  },
  {
    id: 'rite_blood_offering',
    title: 'Rite of the Blood Offering',
    curseSummary: 'Drains 18% current HP on ignition & summons 5 enraged shadow hunters.',
    rewardSummary: 'Guaranteed Boss Relic Chest · +30% Run XP · +12 Shards',
    surgeDurationSec: 18,
    extraAmbushCount: 5,
    bonusXpFrac: 0.3,
    bonusShards: 12,
    enemyHpBoost: 1.28,
    hpTaxFrac: 0.18,
  },
  {
    id: 'rite_warden_bell',
    title: 'Rite of the Warden Bell',
    curseSummary: 'Calls a 22s heavy elite siege pack (+35% HP) straight to the altar.',
    rewardSummary: 'Guaranteed Boss Relic Chest · +28% Run XP · +10 Shards',
    surgeDurationSec: 22,
    extraAmbushCount: 5,
    bonusXpFrac: 0.28,
    bonusShards: 10,
    enemyHpBoost: 1.35,
  },
  {
    id: 'rite_crimson_tempo',
    title: 'Rite of Crimson Tempo',
    curseSummary: 'Triggers a 24s frenzied rift storm with rapid edge incursions.',
    rewardSummary: 'Guaranteed Boss Relic Chest · +25% Run XP · +9 Shards',
    surgeDurationSec: 24,
    extraAmbushCount: 7,
    bonusXpFrac: 0.25,
    bonusShards: 9,
    enemyHpBoost: 1.18,
  },
];

// =========================================================================
// 3. FORGE AFFIX REFORGING & SINGLE-AFFIX LOCK (SALVAGE SHARD SINK)
// =========================================================================

export const REFORGE_BASE_COST: Record<RarityTier, number> = {
  Common: 18,
  Uncommon: 24,
  Rare: 36,
  Epic: 55,
  Legendary: 80,
  Mythic: 110,
};

export function getReforgeShardCost(rarity: RarityTier, hasLockedAffix: boolean): number {
  const base = REFORGE_BASE_COST[rarity] ?? 28;
  return hasLockedAffix ? Math.round(base * 2.2) : base;
}

/**
 * Estimates any extra merge amplification already present on an item's stat affixes
 * (e.g. from stacked tier/hybrid merges) relative to a fresh baseline roll at its
 * current rarity, tier, and itemLevel, so reforging never strips merge gains.
 */
function detectMergeAmplification(
  def: BackpackItemDef,
  item: BackpackItemInstance,
): number {
  const itemLv = getItemLevel(item);
  const baselineScale =
    RARITY_META[item.rarity].rollMult *
    getTierMultiplier(item.tier) *
    getItemLevelStatMultiplier(itemLv) *
    getAffixHybridMultiplier(def);
  if (baselineScale <= 0) return 1;

  let maxRatio = 1;
  for (const af of item.affixes) {
    if (!af.statKey || !af.maxRoll || af.maxRoll <= 0) continue;
    const tpl = STAT_AFFIX_POOL.find((t) => t.statKey === af.statKey);
    if (!tpl || tpl.baseMax <= 0) continue;
    const expectedMax = tpl.baseMax * baselineScale;
    if (expectedMax > 0) {
      const ratio = af.maxRoll / expectedMax;
      if (ratio > maxRatio) maxRatio = ratio;
    }
  }
  return maxRatio > 1.03 ? Math.min(1.6, maxRatio) : 1;
}

function scaleStatAffixPreservingDecimals(af: RolledAffix, mult: number): RolledAffix {
  if (af.skillId || !af.statKey || Math.abs(mult - 1) < 0.005) return af;
  const decimals = getStatAffixDecimals(af.statKey, af.value);
  const minFloor = decimals > 0 ? Number((1 / Math.pow(10, decimals)).toFixed(decimals)) : 1;
  const nextMin = Math.max(minFloor, Number((af.minRoll * mult).toFixed(decimals)));
  const nextMax = Math.max(nextMin, Number((af.maxRoll * mult).toFixed(decimals)));
  const nextVal = Math.max(minFloor, Number((af.value * mult).toFixed(decimals)));
  return {
    ...af,
    value: nextVal,
    minRoll: nextMin,
    maxRoll: nextMax,
  };
}

export function rerollAffixesWithLock(
  def: BackpackItemDef,
  item: BackpackItemInstance,
  lockedAffixId?: string | null,
): RolledAffix[] {
  const itemLv = getItemLevel(item);
  const mergeAmp = detectMergeAmplification(def, item);

  let fresh = rollAffixesForItem(def, item.rarity, item.tier, itemLv).map((af) =>
    scaleStatAffixPreservingDecimals(af, mergeAmp),
  );
  if (fresh.length === 0) {
    fresh = rollAffixesForItem(def, 'Uncommon', item.tier, itemLv)
      .slice(0, 1)
      .map((af) => scaleStatAffixPreservingDecimals(af, mergeAmp));
  }
  if (!lockedAffixId || item.affixes.length <= 1) return fresh;
  const locked = item.affixes.find((a) => a.id === lockedAffixId);
  if (!locked) return fresh;

  const targetCount = Math.max(1, item.affixes.length, fresh.length);
  const filtered = fresh.filter((a) => {
    if (locked.statKey && a.statKey === locked.statKey) return false;
    if (locked.skillId && a.skillId === locked.skillId) return false;
    return true;
  });

  let guard = 0;
  while (filtered.length < targetCount - 1 && guard < 4) {
    guard += 1;
    const extra = rollAffixesForItem(def, item.rarity, item.tier, itemLv).map((af) =>
      scaleStatAffixPreservingDecimals(af, mergeAmp),
    );
    for (const candidate of extra) {
      if (filtered.length >= targetCount - 1) break;
      const dupLocked =
        (locked.statKey && candidate.statKey === locked.statKey) ||
        (locked.skillId && candidate.skillId === locked.skillId);
      const dupExisting = filtered.some(
        (e) =>
          (candidate.statKey && e.statKey === candidate.statKey) ||
          (candidate.skillId && e.skillId === candidate.skillId),
      );
      if (!dupLocked && !dupExisting) filtered.push(candidate);
    }
  }

  const usedIds = new Set<string>([locked.id]);
  const deduped = filtered.slice(0, targetCount - 1).map((af, idx) => {
    if (!usedIds.has(af.id)) {
      usedIds.add(af.id);
      return af;
    }
    const nextId = `${af.id}_rf_${idx}`;
    usedIds.add(nextId);
    return { ...af, id: nextId };
  });

  return [locked, ...deduped];
}

// =========================================================================
// 3B. FORGE INFUSE ITEM LEVEL & NON-DESTRUCTIVE RARITY IMBUE (SHARD SINKS)
// =========================================================================

export const INFUSE_BASE_COST_PER_LEVEL: Record<RarityTier, number> = {
  Common: 10,
  Uncommon: 14,
  Rare: 20,
  Epic: 28,
  Legendary: 38,
  Mythic: 50,
};

export const IMBUE_RARITY_SHARD_COST: Record<RarityTier, number> = {
  Common: 45,
  Uncommon: 75,
  Rare: 120,
  Epic: 195,
  Legendary: 320,
  Mythic: 0,
};

export function getInfuseItemLevelCost(
  item: Pick<BackpackItemInstance, 'rarity' | 'itemLevel'>,
  targetLevel: number,
): { levelsGained: number; nextLevel: number; cost: number } {
  const currentLv = getItemLevel(item);
  const clampedTarget = Math.max(currentLv, Math.round(targetLevel || 1));
  const levelsGained = Math.max(0, clampedTarget - currentLv);
  if (levelsGained === 0) {
    return { levelsGained: 0, nextLevel: currentLv, cost: 0 };
  }
  const perLevelBase = INFUSE_BASE_COST_PER_LEVEL[item.rarity] ?? 20;
  const cost = Math.round(
    levelsGained * (perLevelBase + Math.floor(currentLv * 0.6)) * (levelsGained >= 5 ? 0.85 : 1),
  );
  return { levelsGained, nextLevel: clampedTarget, cost };
}

/**
 * Raises a relic's itemLevel toward targetLevel (up to character overallLevel)
 * and proportionally scales all existing stat affixes so early god-roll drops never rot.
 */
export function infuseItemLevel(
  item: BackpackItemInstance,
  targetLevel: number,
): BackpackItemInstance {
  const prevLv = getItemLevel(item);
  const nextLv = Math.max(prevLv, Math.round(targetLevel || 1));
  if (nextLv <= prevLv) return item;

  const ratio =
    getItemLevelStatMultiplier(nextLv) / Math.max(0.01, getItemLevelStatMultiplier(prevLv));
  const nextAffixes = item.affixes.map((af) => scaleStatAffixPreservingDecimals(af, ratio));

  return {
    ...item,
    itemLevel: nextLv,
    affixes: nextAffixes,
  };
}

/**
 * Non-destructive Rarity Imbue: preserves ALL existing & sealed affixes intact
 * and appends fresh non-duplicate affix slots for the higher rarity tier.
 * Also supports Legendary -> Mythic ascension (attaching mythicPowerId when defined).
 */
export function imbueItemRarity(
  def: BackpackItemDef,
  item: BackpackItemInstance,
  nextRarity: RarityTier,
): BackpackItemInstance {
  const itemLv = getItemLevel(item);
  const nextMeta = RARITY_META[nextRarity];
  const mergeAmp = detectMergeAmplification(def, item);

  const kept: RolledAffix[] = item.affixes.map((af) => ({ ...af }));
  const desiredCount = Math.min(
    nextMeta.affixMax,
    Math.max(nextMeta.affixMin, kept.length + 1),
  );
  const usedIds = new Set(kept.map((a) => a.id));

  let guard = 0;
  while (kept.length < desiredCount && guard < 6) {
    guard += 1;
    const candidates = rollAffixesForItem(def, nextRarity, item.tier, itemLv).map((af) =>
      scaleStatAffixPreservingDecimals(af, mergeAmp),
    );
    for (const cand of candidates) {
      if (kept.length >= desiredCount) break;
      const dup = kept.some(
        (existing) =>
          (cand.statKey && existing.statKey === cand.statKey) ||
          (cand.skillId && existing.skillId === cand.skillId),
      );
      if (dup) continue;
      let id = cand.id;
      if (usedIds.has(id)) {
        id = `${cand.id}_imb_${kept.length}`;
      }
      usedIds.add(id);
      kept.push({ ...cand, id });
    }
  }

  return {
    ...item,
    rarity: nextRarity,
    affixes: kept,
    mythicPowerId:
      nextRarity === 'Mythic'
        ? item.mythicPowerId ?? def.mythicPowerId
        : item.mythicPowerId,
  };
}

// =========================================================================
// 4. PER-TRACK MASTERY RANKS & ENDLESS ENCORE MILESTONES
// =========================================================================

export interface TrackMasteryMilestoneDef {
  id: string;
  trackId: string;
  title: string;
  detail: string;
  spReward: number;
  shardReward: number;
  isComplete: (rec: TrackMasteryRecord) => boolean;
  progressText: (rec: TrackMasteryRecord) => string;
}

export const EMPTY_TRACK_MASTERY: TrackMasteryRecord = {
  clears: 0,
  bestRiskTier: 0,
  bestContractCount: 0,
  bestChallengeRating: 0,
  bestEncoreLoop: 0,
  bestKills: 0,
};

export function getTrackMasteryRecord(
  profile: PlayerProfile,
  trackId: string,
): TrackMasteryRecord {
  return profile.trackMastery?.[trackId] ?? EMPTY_TRACK_MASTERY;
}

export function computeTrackMasteryRank(rec: TrackMasteryRecord): {
  rank: number;
  title: string;
  nextHint: string;
} {
  let rank = 0;
  if (rec.clears >= 1) rank += 1;
  if (rec.clears >= 3) rank += 1;
  if (rec.clears >= 8) rank += 1;
  if (rec.bestRiskTier >= 1) rank += 1;
  if (rec.bestRiskTier >= 2) rank += 1;
  if (rec.bestRiskTier >= 3) rank += 1;
  if (rec.bestContractCount >= 1) rank += 1;
  if (rec.bestContractCount >= 3) rank += 1;
  if (rec.bestEncoreLoop >= 2) rank += 1;
  if (rec.bestEncoreLoop >= 3) rank += 1;

  const titles = [
    'Unproven',
    'Initiate',
    'Crypt Seeker',
    'Signal Warden',
    'Rift Stalker',
    'Cursed Extractor',
    'Encore Hunter',
    'Obsidian Regent',
    'Abyssal Lord',
    'Archive Sovereign',
    'Glitchborn Eternal',
  ];

  const nextHint =
    rec.clears < 1
      ? 'Extract a full song clear'
      : rec.bestRiskTier < 1
        ? 'Clear on Risk 1+'
        : rec.bestContractCount < 1
          ? 'Extract with 1+ Rift Seal'
          : rec.bestEncoreLoop < 2
            ? 'Clear Encore Loop 2'
            : rec.bestRiskTier < 3
              ? 'Clear Risk 3 · Glitchborn'
              : rec.bestEncoreLoop < 3
                ? 'Conquer Encore Loop 3+'
                : 'Peak Archive Mastery';

  return {
    rank,
    title: titles[Math.min(titles.length - 1, rank)],
    nextHint,
  };
}

export function getTrackMasteryMilestones(trackId: string, trackLabel: string): TrackMasteryMilestoneDef[] {
  return [
    {
      id: `tm_${trackId}_clear1`,
      trackId,
      title: `${trackLabel}: First Extraction`,
      detail: `Complete and extract a full run on ${trackLabel}.`,
      spReward: 1,
      shardReward: 12,
      isComplete: (r) => r.clears >= 1,
      progressText: (r) => `${Math.min(1, r.clears)}/1 Clears`,
    },
    {
      id: `tm_${trackId}_contract1`,
      trackId,
      title: `${trackLabel}: Sealed Oath`,
      detail: `Extract on ${trackLabel} with at least 1 active Rift Contract Seal.`,
      spReward: 2,
      shardReward: 20,
      isComplete: (r) => r.bestContractCount >= 1,
      progressText: (r) => `${Math.min(1, r.bestContractCount)}/1 Seal`,
    },
    {
      id: `tm_${trackId}_encore2`,
      trackId,
      title: `${trackLabel}: Encore Survivor`,
      detail: `Clear Encore Loop 2+ and defeat the Encore Monster on ${trackLabel}.`,
      spReward: 2,
      shardReward: 28,
      isComplete: (r) => r.bestEncoreLoop >= 2,
      progressText: (r) => `Best Loop ${r.bestEncoreLoop}/2`,
    },
    {
      id: `tm_${trackId}_challenge4`,
      trackId,
      title: `${trackLabel}: High-Curse Mastery`,
      detail: `Extract with Challenge Rating 4+ (Risk Tier + Active Seals ≥ 4).`,
      spReward: 3,
      shardReward: 42,
      isComplete: (r) => r.bestChallengeRating >= 4,
      progressText: (r) => `Rating ${Math.min(4, r.bestChallengeRating)}/4`,
    },
    {
      id: `tm_${trackId}_encore3`,
      trackId,
      title: `${trackLabel}: Endless Sovereign`,
      detail: `Survive and extract at Encore Loop 3 or deeper on ${trackLabel}.`,
      spReward: 4,
      shardReward: 65,
      isComplete: (r) => r.bestEncoreLoop >= 3,
      progressText: (r) => `Best Loop ${r.bestEncoreLoop}/3`,
    },
  ];
}

export function countUnclaimedTrackMastery(
  profile: PlayerProfile,
  trackIds: Array<{ trackId: string; displayName: string }>,
): number {
  const claimed = new Set(profile.claimedTrackMasteryIds ?? []);
  let count = 0;
  for (const tr of trackIds) {
    const rec = getTrackMasteryRecord(profile, tr.trackId);
    for (const m of getTrackMasteryMilestones(tr.trackId, tr.displayName)) {
      if (m.isComplete(rec) && !claimed.has(m.id)) count += 1;
    }
  }
  return count;
}

// =========================================================================
// 5. GUARANTEED-CRIT MYTHIC CAPSTONE BASE-LV1 TRADE-OFF MATH
// =========================================================================

export const BASE_LEVEL_1_CRIT_BONUS_PCT = 60; // +60% base crit damage at Lv1 (1.60x)
export const GUARANTEED_CRIT_BASE_SCALE = 0.7; // 70% of initial Lv1 base crit bonus (+42% -> 1.42x base)

export function computeEffectiveCritMultiplier(
  bonusCritDamagePct: number,
  hasGuaranteedCritCapstone: boolean,
): number {
  const basePct = hasGuaranteedCritCapstone
    ? BASE_LEVEL_1_CRIT_BONUS_PCT * GUARANTEED_CRIT_BASE_SCALE
    : BASE_LEVEL_1_CRIT_BONUS_PCT;
  return 1 + (basePct + bonusCritDamagePct) / 100;
}
