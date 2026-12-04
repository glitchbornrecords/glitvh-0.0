import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackpackItemInstance,
  BatchClaimCategory,
  BatchClaimSummary,
  BuildTotalsSnapshot,
  EnemyArchetype,
  ExtractVerdictTier,
  HudSnapshot,
  LevelUpDraftMode,
  PlayerProfile,
  RolledSynergyCard,
  RunState,
  SanctuaryFeatureKey,
  StarterRuneType,
  VhsFxMode,
  overallXpForLevel,
} from './data/types';
import { ALL_SANCTUARY_FEATURES } from './data/tutorialScript';
import { TRACK_CATALOG } from './data/tracks';
import { getEpisodeByTrackId } from './data/episodes';
import { getDefaultUnlockedSkinIds } from './data/skins';
import {
  getBackpackGridSize,
  getNodeUnlockStatus,
  getSkillNodeCumulativeCost,
  getSkillNodeRankCost,
  SKILL_TREE_NODE_MAP,
} from './data/skills';
import {
  computeContractModifiers,
  evaluateContractLadderUnlock,
  evaluateRiskTierUnlock,
  getTrackMasteryRecord,
  getUnlockedContractTier,
  getUnlockedRiskTier,
  sanitizeActiveContracts,
} from './data/longevity';
import { createSpecificItem, createStarterBackpackLoadout, ITEM_DEF_MAP } from './data/items';
import { ENEMY_CATALOG } from './data/enemies';
import {
  ARCHIVE_ACHIEVEMENTS,
  computeBestiaryProgress,
  getBestiaryLevelReward,
  getEnemyBestiaryMilestones,
  GLITCH_BOUNTIES,
  ProgressionReward,
  TACTICAL_ABILITIES,
  TACTICAL_MASTERY_TASKS,
} from './data/glitchLore';
import { Services } from './services/ServiceProviders';
import { computeSeasonRunScore } from './data/questsAndSeasons';
import { computeBackpackSnapshot, sanitizeBackpackGrid } from './engine/BackpackEngine';
import { AudioConductor } from './engine/AudioConductor';
import { disposeCombatVfx } from './engine/CombatVfxRenderer';
import { GameSimulation } from './engine/GameSimulation';
import { ThreeWorldRenderer } from './engine/ThreeWorldRenderer';
import { TouchStickController } from './engine/TouchStickController';
import { Camp25DView } from './components/Camp25DView';
import { LilbotDialogueOverlay } from './components/LilbotDialogueOverlay';
import { StartupLoadingScreen } from './components/StartupLoadingScreen';
import { GameHud } from './components/GameHud';
import { BackpackModal } from './components/BackpackModal';
import { BuildTotalsView } from './components/BuildTotalsView';
import {
  ExtractionPromptModal,
  LevelUpModal,
  PauseModal,
  RunEndModal,
  StarterSelectModal,
} from './components/RunModals';

const PROFILE_SCHEMA_VERSION = 4;
const SESSION_ENTERED_KEY = 'glitchborn_session_entered';

interface PendingCombatStatsDelta {
  lexiconKills: Record<string, number>;
  skillKills: Record<string, number>;
  totalCrits: number;
  shrinesCleared: number;
  boostsCast: number;
  bossesSlain: number;
  elitesSlain: number;
  shrineShards: number;
  dirty: boolean;
}

function createEmptyCombatDelta(): PendingCombatStatsDelta {
  return {
    lexiconKills: {},
    skillKills: {},
    totalCrits: 0,
    shrinesCleared: 0,
    boostsCast: 0,
    bossesSlain: 0,
    elitesSlain: 0,
    shrineShards: 0,
    dirty: false,
  };
}

function createDefaultProfile(): PlayerProfile {
  const starter = createStarterBackpackLoadout();
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    overallLevel: 1,
    overallXp: 0,
    skillPoints: 0,
    salvageShards: 0,
    totalExtractedRuns: 0,
    totalKills: 0,
    selectedTrackIndex: 0,
    selectedRiskTier: 0,
    unlockedRiskTier: 0,
    unlockedRiskTierByTrack: {},
    firstBossExtractSeen: false,
    unlockedContractTier: 1,
    selectedActiveBoost: 'OverclockSurge',
    skillTreeRanks: {},
    equippedGrid: starter.equippedGrid,
    hubStash: starter.hubStash,
    lexiconKills: {},
    bestiaryBonusXp: 0,
    claimedBestiaryLevelRewards: [],
    claimedAchievementIds: [],
    claimedBestiaryIds: [],
    claimedBountyIds: [],
    unlockedRewardItems: [],
    unlockedTacticalAbilities: [],
    tacticalStats: {},
    activeRiskContracts: [],
    trackMastery: {},
    claimedTrackMasteryIds: [],
    totalReforges: 0,
    masterVolume: 0.85,
    musicVolume: 0.78,
    sfxVolume: 0.65,
    showDamageNumbers: true,
    screenShake: true,
    thumbstickSize: 'large',
    thumbstickScale: 1.0,
    vhsFxMode: 'full',
    thumbstickMode: 'fixed',
    equippedHeroSkin: 'hero_default',
    equippedBotSkin: 'bot_default',
    unlockedSkins: getDefaultUnlockedSkinIds(),
    tutorialPhase: 'cold_open',
    unlockedSanctuaryFeatures: [],
    ownedSkus: [],
    claimedQuestIds: [],
    questStats: {},
    seasonModeEnabled: false,
    seasonLeaderboard: [],
  };
}

function hasOnlyValidGothicItems(items: BackpackItemInstance[]): boolean {
  return items.every((item) => Boolean(ITEM_DEF_MAP[item.itemId]));
}

/**
 * Safely reconciles saved Constellation ranks against the 4-Fork Star-Map:
 * refunds any unknown node IDs or prerequisite-orphaned nodes directly back into skillPoints.
 */
function reconcileConstellationRanks(profile: PlayerProfile): {
  profile: PlayerProfile;
  changed: boolean;
} {
  const nextRanks: Record<string, number> = { ...profile.skillTreeRanks };
  let refundedSp = 0;
  let changed = false;

  const refundNode = (id: string) => {
    const rank = nextRanks[id] ?? 0;
    const def = SKILL_TREE_NODE_MAP[id];
    if (def) {
      refundedSp += getSkillNodeCumulativeCost(def, rank);
    } else {
      for (let r = 0; r < rank; r += 1) refundedSp += 1 + r;
    }
    delete nextRanks[id];
    changed = true;
  };

  // Remove unknown IDs or over-capped ranks
  for (const [id, rawRank] of Object.entries(nextRanks)) {
    const def = SKILL_TREE_NODE_MAP[id];
    if (!def) {
      refundNode(id);
    } else if (rawRank > def.maxRank) {
      for (let r = def.maxRank; r < rawRank; r += 1) {
        refundedSp += getSkillNodeRankCost(def, r);
      }
      nextRanks[id] = def.maxRank;
      changed = true;
    }
  }

  // Iteratively refund nodes violating Character Level tier gates or maxed prerequisite branch rules
  let passChanged = true;
  while (passChanged) {
    passChanged = false;
    for (const id of Object.keys(nextRanks)) {
      const def = SKILL_TREE_NODE_MAP[id];
      if (!def) continue;
      const unlock = getNodeUnlockStatus(def, profile.overallLevel, nextRanks);
      if (!unlock.unlocked) {
        refundNode(id);
        passChanged = true;
      }
    }
  }

  if (!changed) return { profile, changed: false };
  return {
    profile: {
      ...profile,
      skillPoints: profile.skillPoints + refundedSp,
      skillTreeRanks: nextRanks,
    },
    changed: true,
  };
}

function loadAndMigrateProfile(): PlayerProfile {
  const loaded = Services.save.load();
  if (!loaded || !Array.isArray(loaded.equippedGrid) || !Array.isArray(loaded.hubStash)) {
    const fresh = createDefaultProfile();
    Services.save.save(fresh);
    return fresh;
  }

  // Schema v4 fresh zero-state playthrough reset: starts cleanly at Level 1, 0 XP, 0 SP, 0 Shards
  // while preserving user audio volumes, visual toggles, and thumbstick preferences.
  if ((loaded.schemaVersion ?? 1) < PROFILE_SCHEMA_VERSION) {
    const fresh = createDefaultProfile();
    const resetProfile: PlayerProfile = {
      ...fresh,
      masterVolume: loaded.masterVolume ?? fresh.masterVolume,
      musicVolume: loaded.musicVolume ?? fresh.musicVolume,
      sfxVolume: loaded.sfxVolume ?? fresh.sfxVolume,
      showDamageNumbers: loaded.showDamageNumbers ?? fresh.showDamageNumbers,
      screenShake: loaded.screenShake ?? fresh.screenShake,
      thumbstickSize: loaded.thumbstickSize ?? fresh.thumbstickSize,
      thumbstickScale: loaded.thumbstickScale ?? fresh.thumbstickScale,
      vhsFxMode: loaded.vhsFxMode ?? fresh.vhsFxMode,
      thumbstickMode: loaded.thumbstickMode ?? fresh.thumbstickMode,
      equippedHeroSkin: loaded.equippedHeroSkin ?? fresh.equippedHeroSkin,
      equippedBotSkin: loaded.equippedBotSkin ?? fresh.equippedBotSkin,
      unlockedSkins: loaded.unlockedSkins ?? fresh.unlockedSkins,
      ownedSkus: Array.isArray(loaded.ownedSkus) ? loaded.ownedSkus : fresh.ownedSkus,
    };
    Services.save.save(resetProfile);
    return resetProfile;
  }

  const isLegacyExperienced =
    (loaded.totalKills ?? 0) > 0 ||
    (loaded.totalExtractedRuns ?? 0) > 0 ||
    (loaded.overallLevel ?? 1) > 1;
  const resolvedTutorialPhase =
    loaded.tutorialPhase ?? (isLegacyExperienced ? 'complete' : 'cold_open');
  const resolvedUnlockedFeatures =
    loaded.tutorialPhase === undefined
      ? isLegacyExperienced
        ? [...ALL_SANCTUARY_FEATURES]
        : []
      : (loaded.unlockedSanctuaryFeatures ??
          (resolvedTutorialPhase === 'complete' ? [...ALL_SANCTUARY_FEATURES] : []));

  let current: PlayerProfile = {
    ...loaded,
    salvageShards: loaded.salvageShards ?? 0,
    unlockedRiskTier: Math.max(
      loaded.unlockedRiskTier ?? 0,
      loaded.selectedRiskTier ?? 0,
    ),
    unlockedRiskTierByTrack: loaded.unlockedRiskTierByTrack
      ? { ...loaded.unlockedRiskTierByTrack }
      : undefined,
    firstBossExtractSeen: Boolean(loaded.firstBossExtractSeen),
    unlockedContractTier: Math.max(1, Math.min(5, loaded.unlockedContractTier ?? 1)),
    activeRiskContracts: loaded.activeRiskContracts ?? [],
    trackMastery: loaded.trackMastery ?? {},
    claimedTrackMasteryIds: loaded.claimedTrackMasteryIds ?? [],
    totalReforges: loaded.totalReforges ?? 0,
    thumbstickSize: loaded.thumbstickSize ?? 'large',
    thumbstickScale: loaded.thumbstickScale ?? 1.0,
    vhsFxMode: loaded.vhsFxMode ?? 'full',
    thumbstickMode: loaded.thumbstickMode ?? 'fixed',
    equippedHeroSkin: loaded.equippedHeroSkin ?? 'hero_default',
    equippedBotSkin: loaded.equippedBotSkin ?? 'bot_default',
    unlockedSkins: loaded.unlockedSkins ?? getDefaultUnlockedSkinIds(),
    tutorialPhase: resolvedTutorialPhase,
    unlockedSanctuaryFeatures: resolvedUnlockedFeatures,
    ownedSkus: Array.isArray(loaded.ownedSkus) ? loaded.ownedSkus : [],
    claimedQuestIds: Array.isArray(loaded.claimedQuestIds) ? loaded.claimedQuestIds : [],
    questStats:
      loaded.questStats && typeof loaded.questStats === 'object' ? { ...loaded.questStats } : {},
    seasonModeEnabled: Boolean(loaded.seasonModeEnabled),
    seasonLeaderboard: Array.isArray(loaded.seasonLeaderboard) ? loaded.seasonLeaderboard : [],
  };
  let needsSave = loaded.tutorialPhase === undefined;

  if (
    !hasOnlyValidGothicItems(current.equippedGrid) ||
    !hasOnlyValidGothicItems(current.hubStash)
  ) {
    const starter = createStarterBackpackLoadout();
    current = {
      ...current,
      salvageShards: Math.max(0, current.salvageShards ?? 0),
      equippedGrid: starter.equippedGrid,
      hubStash: starter.hubStash,
    };
    needsSave = true;
  } else if (
    current.totalExtractedRuns === 0 &&
    current.totalKills === 0 &&
    current.equippedGrid.length + current.hubStash.length > 1
  ) {
    // Trim untouched legacy multi-relic starter saves to the single Common Tier-1 starter relic
    const starter = createStarterBackpackLoadout();
    current = {
      ...current,
      equippedGrid: starter.equippedGrid,
      hubStash: starter.hubStash,
    };
    needsSave = true;
  }

  const reconciled = reconcileConstellationRanks(current);
  if (reconciled.changed) {
    current = reconciled.profile;
    needsSave = true;
  }

  // Enforce strict Satchel non-overlap & grid bounds invariant on load (evicts overlapping/overflow relics safely to stash)
  const dim = getBackpackGridSize(current.skillTreeRanks['backpack_size'] ?? 0);
  const { validGrid: sanitizedGrid, evicted } = sanitizeBackpackGrid(
    current.equippedGrid,
    dim.cols,
    dim.rows,
  );
  if (evicted.length > 0) {
    current = {
      ...current,
      equippedGrid: sanitizedGrid,
      hubStash: [...evicted, ...current.hubStash],
    };
    needsSave = true;
  }

  // Clamp selected Risk Tier (per-track!) & active Contracts to unlocked ladder tiers
  const loadedTrack = TRACK_CATALOG[current.selectedTrackIndex] ?? TRACK_CATALOG[0];
  const maxRisk = getUnlockedRiskTier(current, loadedTrack.trackId);
  const cleanContracts = sanitizeActiveContracts(current, current.activeRiskContracts);
  if (
    current.selectedRiskTier > maxRisk ||
    cleanContracts.length !== (current.activeRiskContracts?.length ?? 0)
  ) {
    current = {
      ...current,
      selectedRiskTier: Math.min(current.selectedRiskTier, maxRisk),
      activeRiskContracts: cleanContracts,
    };
    needsSave = true;
  }

  if (needsSave) {
    Services.save.save(current);
  }
  return current;
}

function grantOverallXp(
  profile: PlayerProfile,
  xpGain: number,
  shardGain = 0,
): PlayerProfile {
  let lv = profile.overallLevel;
  let xp = profile.overallXp + Math.max(0, Math.round(xpGain));
  let sp = profile.skillPoints;
  while (xp >= overallXpForLevel(lv)) {
    xp -= overallXpForLevel(lv);
    lv += 1;
    sp += 2;
  }
  return {
    ...profile,
    overallLevel: lv,
    overallXp: xp,
    skillPoints: sp,
    salvageShards: (profile.salvageShards ?? 0) + Math.max(0, Math.round(shardGain)),
  };
}

function mergeRunQuestStats(
  prevQuestStats: Record<string, number> | undefined,
  params: {
    trackId: string;
    kills: number;
    extracted: boolean;
    completedFullSong: boolean;
    totalKillsAfter: number;
    totalExtractedAfter: number;
    tacticalStats: NonNullable<PlayerProfile['tacticalStats']>;
    trackClearsAfter?: number;
  },
): Record<string, number> {
  const next: Record<string, number> = { ...(prevQuestStats ?? {}) };
  const killsKey = `${params.trackId}_kills`;
  next[killsKey] = (next[killsKey] ?? 0) + Math.max(0, params.kills);
  if (params.extracted && params.completedFullSong) {
    const clearsKey = `${params.trackId}_clears`;
    next[clearsKey] = Math.max((next[clearsKey] ?? 0) + 1, params.trackClearsAfter ?? 0);
  }
  next.shrines_cleared = Math.max(next.shrines_cleared ?? 0, params.tacticalStats.shrinesCleared ?? 0);
  next.boosts_cast = Math.max(next.boosts_cast ?? 0, params.tacticalStats.boostsCast ?? 0);
  next.bosses_slain = Math.max(next.bosses_slain ?? 0, params.tacticalStats.bossesSlain ?? 0);
  next.encore_clears = Math.max(next.encore_clears ?? 0, params.tacticalStats.encoreClears ?? 0);
  next.high_risk_extracts = Math.max(
    next.high_risk_extracts ?? 0,
    params.tacticalStats.highRiskExtracts ?? 0,
  );
  next.total_kills = Math.max(next.total_kills ?? 0, params.totalKillsAfter);
  next.total_extracted_runs = Math.max(next.total_extracted_runs ?? 0, params.totalExtractedAfter);
  return next;
}

function appendSeasonLeaderboardEntry(
  existing: PlayerProfile['seasonLeaderboard'],
  entry: {
    trackId: string;
    kills: number;
    loopNumber: number;
    riskTier: number;
    extracted: boolean;
    bossSlain: boolean;
  },
): NonNullable<PlayerProfile['seasonLeaderboard']> {
  const score = computeSeasonRunScore(
    entry.kills,
    entry.loopNumber,
    entry.riskTier,
    entry.extracted,
    entry.bossSlain,
  );
  const nextEntry = {
    id: `s01_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dateIso: new Date().toISOString(),
    trackId: entry.trackId,
    score,
    kills: entry.kills,
    loopNumber: entry.loopNumber,
    riskTier: entry.riskTier,
    extracted: entry.extracted,
  };
  return [...(existing ?? []), nextEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadAndMigrateProfile());
  const [showStartup, setShowStartup] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SESSION_ENTERED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [runState, setRunState] = useState<RunState>('Hub');

  // Mid-run mutable state
  const [runGrid, setRunGrid] = useState<BackpackItemInstance[]>([]);
  const [runTray, setRunTray] = useState<BackpackItemInstance[]>([]);
  const [levelUpCards, setLevelUpCards] = useState<RolledSynergyCard[]>([]);
  const [levelUpDraftMode, setLevelUpDraftMode] = useState<LevelUpDraftMode>('synergy');
  const [levelUpDraftLevel, setLevelUpDraftLevel] = useState(2);
  const [freeRerolls, setFreeRerolls] = useState(1);
  const [reviveUsedThisRun, setReviveUsedThisRun] = useState(false);
  const [rewardedBoostApplied, setRewardedBoostApplied] = useState(false);
  const [extractionWasMonster, setExtractionWasMonster] = useState(false);
  const [extractionIsHalfway, setExtractionIsHalfway] = useState(false);
  const [runTotalsSnapshot, setRunTotalsSnapshot] = useState<BuildTotalsSnapshot | null>(null);
  const [endSummary, setEndSummary] = useState<{
    extracted: boolean;
    kills: number;
    xpEarned: number;
    salvageShards?: number;
    bankedLoot: BackpackItemInstance[];
    damageBySkill: Record<string, number>;
    deathContext?: 'early_death' | 'boss_death' | 'encore_death' | 'standard';
    extractTier?: ExtractVerdictTier;
    levelBefore: number;
    levelAfter: number;
    overallXp: number;
    overallXpToNext: number;
  } | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [tapeSlamOverlay, setTapeSlamOverlay] = useState<{
    tapeCode: string;
    channelLabel: string;
    title: string;
    accentHex: string;
  } | null>(null);

  const arenaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const arena3dCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const threeRendererRef = useRef<ThreeWorldRenderer | null>(null);
  const arenaStickRef = useRef<TouchStickController>(new TouchStickController());
  const arenaStickBaseRef = useRef<HTMLDivElement | null>(null);
  const arenaStickKnobRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<AudioConductor | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const tapeSlamTimerRef = useRef<number | null>(null);
  const runStateRef = useRef<RunState>('Hub');
  const profileRef = useRef<PlayerProfile>(profile);
  const runGridRef = useRef<BackpackItemInstance[]>(runGrid);
  const runTrayRef = useRef<BackpackItemInstance[]>(runTray);
  const keysRef = useRef<Set<string>>(new Set());
  const pendingCombatDeltaRef = useRef<PendingCombatStatsDelta>(createEmptyCombatDelta());
  const pendingRunSalvageRef = useRef<{ xp: number; shards: number }>({ xp: 0, shards: 0 });
  const activeRunTrackIdRef = useRef<string>(TRACK_CATALOG[0].trackId);
  const runBossSlainRef = useRef<boolean>(false);
  const runSeasonModeRef = useRef<boolean>(false);

  runStateRef.current = runState;
  profileRef.current = profile;
  runGridRef.current = runGrid;
  runTrayRef.current = runTray;

  // Atomically merges buffered combat telemetry into profile & persists once (eliminating per-hit localStorage storms)
  const flushPendingCombatStats = useCallback((persistNow = true): PlayerProfile => {
    const d = pendingCombatDeltaRef.current;
    const cur = profileRef.current;
    if (!d.dirty) return cur;

    const nextLexicon: Record<string, number> = { ...cur.lexiconKills };
    for (const [arch, count] of Object.entries(d.lexiconKills)) {
      nextLexicon[arch] = (nextLexicon[arch] ?? 0) + count;
    }

    const prevStats = cur.tacticalStats ?? {};
    const nextSkillKills: Record<string, number> = { ...(prevStats.skillKills ?? {}) };
    for (const [skill, count] of Object.entries(d.skillKills)) {
      nextSkillKills[skill] = (nextSkillKills[skill] ?? 0) + count;
    }

    const next: PlayerProfile = {
      ...cur,
      salvageShards: (cur.salvageShards ?? 0) + d.shrineShards,
      lexiconKills: nextLexicon as PlayerProfile['lexiconKills'],
      tacticalStats: {
        ...prevStats,
        totalCrits: (prevStats.totalCrits ?? 0) + d.totalCrits,
        shrinesCleared: (prevStats.shrinesCleared ?? 0) + d.shrinesCleared,
        boostsCast: (prevStats.boostsCast ?? 0) + d.boostsCast,
        bossesSlain: (prevStats.bossesSlain ?? 0) + d.bossesSlain,
        elitesSlain: (prevStats.elitesSlain ?? 0) + d.elitesSlain,
        skillKills: nextSkillKills,
      },
    };

    pendingCombatDeltaRef.current = createEmptyCombatDelta();
    profileRef.current = next;
    setProfile(next);
    if (persistNow) {
      Services.save.save(next);
    }
    return next;
  }, []);

  useEffect(() => {
    arenaStickRef.current.setConfig(
      profile.thumbstickSize,
      profile.thumbstickScale,
      profile.thumbstickMode ?? 'fixed',
    );
  }, [profile.thumbstickSize, profile.thumbstickScale, profile.thumbstickMode]);

  useEffect(() => {
    const simWithVhs = simRef.current as
      | (GameSimulation & { setVhsFxMode?: (mode: VhsFxMode) => void })
      | null;
    simWithVhs?.setVhsFxMode?.(profile.vhsFxMode ?? 'full');
  }, [profile.vhsFxMode]);

  useEffect(() => {
    if (runState !== 'Hub') {
      arenaStickRef.current.bindElements(arenaStickBaseRef.current, arenaStickKnobRef.current);
      arenaStickRef.current.setConfig(
        profileRef.current.thumbstickSize,
        profileRef.current.thumbstickScale,
        profileRef.current.thumbstickMode ?? 'fixed',
      );
    } else {
      arenaStickRef.current.reset(true);
      arenaStickRef.current.bindElements(null, null);
    }
  }, [runState]);

  useEffect(() => {
    return () => {
      if (tapeSlamTimerRef.current !== null) {
        window.clearTimeout(tapeSlamTimerRef.current);
        tapeSlamTimerRef.current = null;
      }
    };
  }, []);

  const selectedTrack = TRACK_CATALOG[profile.selectedTrackIndex] ?? TRACK_CATALOG[0];
  const gridDim = useMemo(
    () => getBackpackGridSize(profile.skillTreeRanks['backpack_size'] ?? 0),
    [profile.skillTreeRanks],
  );

  const updateProfile = useCallback((rawNext: PlayerProfile) => {
    // Always enforce Satchel non-overlap & bounds invariant (e.g., if backpack_size was refunded/respecced)
    const dim = getBackpackGridSize(rawNext.skillTreeRanks['backpack_size'] ?? 0);
    const { validGrid, evicted } = sanitizeBackpackGrid(rawNext.equippedGrid, dim.cols, dim.rows);
    const nextTrack = TRACK_CATALOG[rawNext.selectedTrackIndex] ?? TRACK_CATALOG[0];
    const clampedRisk = Math.min(
      Math.max(0, rawNext.selectedRiskTier ?? 0),
      getUnlockedRiskTier(rawNext, nextTrack.trackId),
    );
    const next: PlayerProfile = {
      ...rawNext,
      selectedRiskTier: clampedRisk,
      equippedGrid: evicted.length > 0 ? validGrid : rawNext.equippedGrid,
      hubStash: evicted.length > 0 ? [...evicted, ...rawNext.hubStash] : rawNext.hubStash,
    };
    profileRef.current = next;
    setProfile(next);
    Services.save.save(next);
    audioRef.current?.setVolumes(next.masterVolume, next.musicVolume, next.sfxVolume);
  }, []);

  // Functional profileRef.current patcher eliminates stale-closure races on rapid settings/slider changes
  const patchProfile = useCallback(
    (patch: Partial<PlayerProfile>) => {
      updateProfile({ ...profileRef.current, ...patch });
    },
    [updateProfile],
  );

  const handleResetProfile = useCallback(() => {
    const cur = profileRef.current;
    const fresh = createDefaultProfile();
    const reset: PlayerProfile = {
      ...fresh,
      tutorialPhase: 'cold_open',
      unlockedSanctuaryFeatures: [],
      masterVolume: cur.masterVolume,
      musicVolume: cur.musicVolume,
      sfxVolume: cur.sfxVolume,
      showDamageNumbers: cur.showDamageNumbers,
      screenShake: cur.screenShake,
      thumbstickSize: cur.thumbstickSize,
      thumbstickScale: cur.thumbstickScale,
      vhsFxMode: cur.vhsFxMode ?? 'full',
      thumbstickMode: cur.thumbstickMode ?? 'fixed',
      ownedSkus: cur.ownedSkus ?? [],
      claimedQuestIds: [],
      questStats: {},
      seasonModeEnabled: false,
      seasonLeaderboard: [],
    };
    updateProfile(reset);
    audioRef.current?.playSfx('click');
  }, [updateProfile]);

  const handleUnlockSanctuaryFeatures = useCallback(
    (features: SanctuaryFeatureKey[]) => {
      const cur = profileRef.current;
      const existing = cur.unlockedSanctuaryFeatures ?? [];
      const merged = Array.from(new Set<SanctuaryFeatureKey>([...existing, ...features]));
      if (merged.length !== existing.length) {
        patchProfile({ unlockedSanctuaryFeatures: merged });
      }
    },
    [patchProfile],
  );

  const handleCompleteLilbotWakeup = useCallback(() => {
    patchProfile({
      tutorialPhase: 'complete',
      unlockedSanctuaryFeatures: [...ALL_SANCTUARY_FEATURES],
    });
  }, [patchProfile]);

  const handleReplayTutorial = useCallback(() => {
    patchProfile({ tutorialPhase: 'lilbot_wakeup' });
  }, [patchProfile]);

  // Atomic inventory + salvage XP/Shard commit — eliminates stale-ref overwrite & overlap bugs completely!
  const handleApplyInventoryAndGrant = useCallback(
    (
      nextGrid: BackpackItemInstance[],
      nextStash: BackpackItemInstance[],
      xpAmount = 0,
      shardAmount = 0,
    ) => {
      const cur = profileRef.current;
      const dim = getBackpackGridSize(cur.skillTreeRanks['backpack_size'] ?? 0);
      const { validGrid, evicted } = sanitizeBackpackGrid(nextGrid, dim.cols, dim.rows);
      const base: PlayerProfile = {
        ...cur,
        equippedGrid: validGrid,
        hubStash: evicted.length > 0 ? [...evicted, ...nextStash] : nextStash,
      };
      const next =
        xpAmount > 0 || shardAmount > 0
          ? grantOverallXp(base, xpAmount, shardAmount)
          : base;
      updateProfile(next);
    },
    [updateProfile],
  );

  // Idempotent Bounty, Bestiary, Bestiary Level & Archive Achievement claim handler
  const handleClaimReward = useCallback(
    (
      kind: 'bounty' | 'bestiary' | 'bestiary_level' | 'achievement',
      id: string,
      reward: ProgressionReward,
    ): boolean => {
      const cur = profileRef.current;
      const levelNum = kind === 'bestiary_level' ? Number(id) : 0;
      const alreadyClaimed =
        kind === 'bounty'
          ? (cur.claimedBountyIds ?? []).includes(id)
          : kind === 'bestiary'
            ? (cur.claimedBestiaryIds ?? []).includes(id)
            : kind === 'achievement'
              ? (cur.claimedAchievementIds ?? []).includes(id)
              : (cur.claimedBestiaryLevelRewards ?? []).includes(levelNum);
      if (alreadyClaimed) return false;

      const nextClaimedBounties =
        kind === 'bounty'
          ? [...(cur.claimedBountyIds ?? []), id]
          : (cur.claimedBountyIds ?? []);
      const nextClaimedBestiary =
        kind === 'bestiary'
          ? [...(cur.claimedBestiaryIds ?? []), id]
          : (cur.claimedBestiaryIds ?? []);
      const nextClaimedAchievements =
        kind === 'achievement'
          ? [...(cur.claimedAchievementIds ?? []), id]
          : (cur.claimedAchievementIds ?? []);
      const nextClaimedBestiaryLevels =
        kind === 'bestiary_level'
          ? [...(cur.claimedBestiaryLevelRewards ?? []), levelNum]
          : (cur.claimedBestiaryLevelRewards ?? []);

      const nextUnlockedItems = new Set(cur.unlockedRewardItems ?? []);
      const nextStash = [...cur.hubStash];
      if (reward.unlockItemId) {
        nextUnlockedItems.add(reward.unlockItemId);
        const minted = createSpecificItem(
          reward.unlockItemId,
          reward.unlockItemRarity ?? 'Epic',
          1,
          -1,
          -1,
          0,
          cur.overallLevel,
        );
        nextStash.unshift(minted);
      }

      const nextAbilities = new Set(cur.unlockedTacticalAbilities ?? []);
      if (reward.unlockAbilityId) {
        nextAbilities.add(reward.unlockAbilityId);
      }

      let next: PlayerProfile = {
        ...cur,
        skillPoints: cur.skillPoints + (reward.sp ?? 0),
        bestiaryBonusXp: (cur.bestiaryBonusXp ?? 0) + (reward.bestiaryXp ?? 0),
        hubStash: nextStash,
        claimedBountyIds: nextClaimedBounties,
        claimedBestiaryIds: nextClaimedBestiary,
        claimedAchievementIds: nextClaimedAchievements,
        claimedBestiaryLevelRewards: nextClaimedBestiaryLevels,
        unlockedRewardItems: Array.from(nextUnlockedItems),
        unlockedTacticalAbilities: Array.from(nextAbilities),
      };

      if ((reward.xp ?? 0) > 0 || (reward.shards ?? 0) > 0) {
        next = grantOverallXp(next, reward.xp ?? 0, reward.shards ?? 0);
      }

      updateProfile(next);
      audioRef.current?.playSfx('levelup');
      return true;
    },
    [updateProfile],
  );

  // Atomic one-tap Claim All handler for Foes (Bestiary + Levels), Achievements, Tactical Unlocks, & Bounties
  const handleClaimAllRewards = useCallback(
    (category: BatchClaimCategory): BatchClaimSummary => {
      const cur = profileRef.current;
      const summary: BatchClaimSummary = {
        count: 0,
        sp: 0,
        shards: 0,
        bestiaryXp: 0,
        itemsUnlocked: [],
        abilitiesUnlocked: [],
      };

      const nextClaimedBounties = new Set(cur.claimedBountyIds ?? []);
      const nextClaimedBestiary = new Set(cur.claimedBestiaryIds ?? []);
      const nextClaimedAchievements = new Set(cur.claimedAchievementIds ?? []);
      const nextClaimedLevels = new Set(cur.claimedBestiaryLevelRewards ?? []);
      const nextUnlockedItems = new Set(cur.unlockedRewardItems ?? []);
      const nextAbilities = new Set(cur.unlockedTacticalAbilities ?? []);
      const nextStash = [...cur.hubStash];
      let totalXp = 0;

      const applyReward = (reward: ProgressionReward) => {
        summary.count += 1;
        summary.sp += reward.sp ?? 0;
        summary.shards += reward.shards ?? 0;
        summary.bestiaryXp += reward.bestiaryXp ?? 0;
        totalXp += reward.xp ?? 0;
        if (reward.unlockItemId) {
          nextUnlockedItems.add(reward.unlockItemId);
          const minted = createSpecificItem(
            reward.unlockItemId,
            reward.unlockItemRarity ?? 'Epic',
            1,
            -1,
            -1,
            0,
            cur.overallLevel,
          );
          nextStash.unshift(minted);
          const name = ITEM_DEF_MAP[reward.unlockItemId]?.displayName ?? reward.unlockItemId;
          if (!summary.itemsUnlocked.includes(name)) summary.itemsUnlocked.push(name);
        }
        if (reward.unlockAbilityId) {
          nextAbilities.add(reward.unlockAbilityId);
          const title = TACTICAL_ABILITIES[reward.unlockAbilityId]?.title ?? reward.unlockAbilityId;
          if (!summary.abilitiesUnlocked.includes(title)) summary.abilitiesUnlocked.push(title);
        }
      };

      if (category === 'foes') {
        for (const arch of Object.keys(ENEMY_CATALOG) as EnemyArchetype[]) {
          const kills = cur.lexiconKills[arch] ?? 0;
          for (const m of getEnemyBestiaryMilestones(arch)) {
            if (kills >= m.targetKills && !nextClaimedBestiary.has(m.id)) {
              nextClaimedBestiary.add(m.id);
              applyReward(m.reward);
            }
          }
        }
        // Re-evaluate Bestiary level after adding foe milestone Bestiary XP so newly reached levels claim too
        const progAfterMilestones = computeBestiaryProgress({
          ...cur,
          bestiaryBonusXp: (cur.bestiaryBonusXp ?? 0) + summary.bestiaryXp,
          claimedBestiaryLevelRewards: Array.from(nextClaimedLevels),
        });
        for (const lv of progAfterMilestones.unclaimedLevels) {
          if (!nextClaimedLevels.has(lv)) {
            nextClaimedLevels.add(lv);
            applyReward(getBestiaryLevelReward(lv));
          }
        }
      } else if (category === 'achievements') {
        for (const ach of ARCHIVE_ACHIEVEMENTS) {
          if (ach.getCurrent(cur) >= ach.target && !nextClaimedAchievements.has(ach.id)) {
            nextClaimedAchievements.add(ach.id);
            applyReward(ach.reward);
          }
        }
      } else if (category === 'tactical') {
        for (const task of TACTICAL_MASTERY_TASKS) {
          if (task.isComplete(cur) && !nextClaimedBestiary.has(task.id)) {
            nextClaimedBestiary.add(task.id);
            applyReward(task.reward);
          }
        }
      } else if (category === 'bounties') {
        for (const b of GLITCH_BOUNTIES) {
          if (b.isComplete(cur) && !nextClaimedBounties.has(b.id)) {
            nextClaimedBounties.add(b.id);
            applyReward(b.reward);
          }
        }
      }

      if (summary.count === 0) return summary;

      let next: PlayerProfile = {
        ...cur,
        skillPoints: cur.skillPoints + summary.sp,
        bestiaryBonusXp: (cur.bestiaryBonusXp ?? 0) + summary.bestiaryXp,
        hubStash: nextStash,
        claimedBountyIds: Array.from(nextClaimedBounties),
        claimedBestiaryIds: Array.from(nextClaimedBestiary),
        claimedAchievementIds: Array.from(nextClaimedAchievements),
        claimedBestiaryLevelRewards: Array.from(nextClaimedLevels),
        unlockedRewardItems: Array.from(nextUnlockedItems),
        unlockedTacticalAbilities: Array.from(nextAbilities),
      };

      if (totalXp > 0 || summary.shards > 0) {
        next = grantOverallXp(next, totalXp, summary.shards);
      }

      updateProfile(next);
      audioRef.current?.playSfx('levelup');
      return summary;
    },
    [updateProfile],
  );

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    arenaStickRef.current.reset(true);
  }, []);

  const handleUnequipAll = useCallback(() => {
    const cur = profileRef.current;
    if (cur.equippedGrid.length === 0) return;
    const moved = cur.equippedGrid.map((item) => ({ ...item, originX: -1, originY: -1 }));
    const next: PlayerProfile = {
      ...cur,
      equippedGrid: [],
      hubStash: [...moved, ...cur.hubStash],
    };
    updateProfile(next);
    audioRef.current?.playSfx('merge');
  }, [updateProfile]);

  // Initialize AudioConductor + GameSimulation once
  useEffect(() => {
    const audio = new AudioConductor();
    audio.setVolumes(
      profileRef.current.masterVolume,
      profileRef.current.musicVolume,
      profileRef.current.sfxVolume,
    );
    audioRef.current = audio;

    const sim = new GameSimulation(audio, {
      onLevelUp: (cards, rerolls, draftMode, draftLevel) => {
        audio.pauseTrack();
        keysRef.current.clear();
        arenaStickRef.current.reset(true);
        setLevelUpCards(cards);
        setLevelUpDraftMode(draftMode);
        setLevelUpDraftLevel(draftLevel);
        setFreeRerolls(rerolls);
        setHud(sim.getHudSnapshot());
        setRunState('LevelUp');
      },
      onLootDropped: (item) => {
        setRunTray((prev) => {
          const next = [item, ...prev];
          sim.setUnextractedCount(next.length);
          return next;
        });
      },
      onExtractionReady: (wasMonsterBoss, isHalfwayPortal = false, autoExtractFirstBoss = false) => {
        audio.pauseTrack();
        keysRef.current.clear();
        arenaStickRef.current.reset(true);
        setExtractionWasMonster(wasMonsterBoss);
        setExtractionIsHalfway(isHalfwayPortal);
        if (autoExtractFirstBoss) {
          handleExtractNowRef.current({ forceFullSong: true, wasMonster: wasMonsterBoss });
          return;
        }
        setRunState('ExtractionPrompt');
      },
      onPlayerDied: (kills, xpEarned, damageBySkill, deathContext = 'standard') => {
        keysRef.current.clear();
        arenaStickRef.current.reset(true);
        // Discard unextracted mid-run salvage so equipped hub items cannot be salvaged & kept on death
        pendingRunSalvageRef.current = { xp: 0, shards: 0 };
        const cur = flushPendingCombatStats(false);
        const snap = simRef.current?.getHudSnapshot();
        const activeTrackId =
          activeRunTrackIdRef.current ||
          (TRACK_CATALOG[cur.selectedTrackIndex] ?? TRACK_CATALOG[0]).trackId;
        const levelBefore = cur.overallLevel;
        const salvageMult = 0.5 + (cur.skillTreeRanks['salvage_mastery'] ?? 0) * 0.1;
        const contractMods = computeContractModifiers(cur.activeRiskContracts);
        const finalXp = Math.round(xpEarned * salvageMult);
        const shardSalvage = Math.round((8 + Math.floor(kills * 0.4)) * contractMods.shardMult);
        const totalKillsAfter = cur.totalKills + kills;
        const nextQuestStats = mergeRunQuestStats(cur.questStats, {
          trackId: activeTrackId,
          kills,
          extracted: false,
          completedFullSong: false,
          totalKillsAfter,
          totalExtractedAfter: cur.totalExtractedRuns,
          tacticalStats: cur.tacticalStats ?? {},
        });
        const isSeasonRun = Boolean(runSeasonModeRef.current || cur.seasonModeEnabled);
        const nextSeasonLeaderboard = isSeasonRun
          ? appendSeasonLeaderboardEntry(cur.seasonLeaderboard, {
              trackId: activeTrackId,
              kills,
              loopNumber: snap?.loopNumber ?? 1,
              riskTier: cur.selectedRiskTier,
              extracted: false,
              bossSlain: runBossSlainRef.current,
            })
          : cur.seasonLeaderboard;
        const updated = grantOverallXp(
          {
            ...cur,
            totalKills: totalKillsAfter,
            questStats: nextQuestStats,
            seasonLeaderboard: nextSeasonLeaderboard,
          },
          finalXp,
          shardSalvage,
        );
        profileRef.current = updated;
        setProfile(updated);
        Services.save.save(updated);
        Services.telemetry.trackEvent('run_death', {
          trackId: activeTrackId,
          kills,
          xpEarned: finalXp,
          shardSalvage,
          deathContext,
          riskTier: cur.selectedRiskTier,
          seasonMode: isSeasonRun,
        });
        setEndSummary({
          extracted: false,
          kills,
          xpEarned: finalXp,
          salvageShards: shardSalvage,
          bankedLoot: [],
          damageBySkill,
          deathContext,
          extractTier: 'failed',
          levelBefore,
          levelAfter: updated.overallLevel,
          overallXp: updated.overallXp,
          overallXpToNext: overallXpForLevel(updated.overallLevel),
        });
        setRunState('Dead');
      },
      onEnemyKilled: (archetype: EnemyArchetype, killerSkill) => {
        const d = pendingCombatDeltaRef.current;
        d.lexiconKills[archetype] = (d.lexiconKills[archetype] ?? 0) + 1;
        if (killerSkill) {
          d.skillKills[killerSkill] = (d.skillKills[killerSkill] ?? 0) + 1;
        }
        d.dirty = true;
      },
      onCritLanded: (count: number) => {
        if (count <= 0) return;
        const d = pendingCombatDeltaRef.current;
        d.totalCrits += count;
        d.dirty = true;
      },
      onTacticalEvent: (ev) => {
        const d = pendingCombatDeltaRef.current;
        if (ev === 'shrine_cleared') d.shrinesCleared += 1;
        else if (ev === 'boost_cast') d.boostsCast += 1;
        else if (ev === 'boss_slain') {
          d.bossesSlain += 1;
          runBossSlainRef.current = true;
        } else if (ev === 'elite_slain') d.elitesSlain += 1;
        d.dirty = true;
      },
      onShrineBonusShards: (shardsGain) => {
        if (shardsGain <= 0) return;
        const d = pendingCombatDeltaRef.current;
        d.shrineShards += shardsGain;
        d.dirty = true;
      },
    });
    simRef.current = sim;
    const simWithVhs = sim as GameSimulation & { setVhsFxMode?: (mode: VhsFxMode) => void };
    simWithVhs.setVhsFxMode?.(profileRef.current.vhsFxMode ?? 'full');

    return () => {
      flushPendingCombatStats(true);
      sim.stopRun();
      audio.dispose();
      disposeCombatVfx();
      if (threeRendererRef.current) {
        threeRendererRef.current.dispose();
        threeRendererRef.current = null;
      }
    };
  }, [flushPendingCombatStats]);

  // 60 FPS Painted 2D World + 2.5D Animated Sprite Simulation & Canvas Render Loop (strictly gated on Running!)
  useEffect(() => {
    if (runState !== 'Running') return;

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let hudTick = 0;
    let statsFlushTick = 0;

    const frame = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || runStateRef.current !== 'Running') return;
      rafId = window.requestAnimationFrame(frame);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sim = simRef.current;
      const state = runStateRef.current;

      if (!sim || state !== 'Running' || !sim.isReady()) return;

      try {
        const stickVec = arenaStickRef.current.sampleSmoothed(dt);
        let mx = stickVec.x;
        let my = stickVec.y;
        const keys = keysRef.current;
        if (keys.has('up')) my -= 1;
        if (keys.has('down')) my += 1;
        if (keys.has('left')) mx -= 1;
        if (keys.has('right')) mx += 1;
        sim.setMoveVector(mx, my);
        sim.step(dt);

        const canvas = arenaCanvasRef.current;
        if (canvas) {
          const isMobileScreen = window.innerWidth <= 560;
          const dpr = Math.min(isMobileScreen ? 1.5 : 1.75, window.devicePixelRatio || 1);
          const cssW = Math.max(1, canvas.clientWidth);
          const cssH = Math.max(1, canvas.clientHeight);
          const targetW = Math.round(cssW * dpr);
          const targetH = Math.round(cssH * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const canvas3d = arena3dCanvasRef.current;
            if (canvas3d && !threeRendererRef.current) {
              threeRendererRef.current = new ThreeWorldRenderer(canvas3d);
            }
            ctx.save();
            ctx.scale(dpr, dpr);
            sim.render(ctx, cssW, cssH, threeRendererRef.current);
            ctx.restore();
          }
        }

        hudTick += dt;
        if (hudTick >= 0.1) {
          hudTick = 0;
          setHud(sim.getHudSnapshot());
        }

        statsFlushTick += dt;
        if (statsFlushTick >= 4.0) {
          statsFlushTick = 0;
          flushPendingCombatStats(true);
        }
      } catch (err) {
        console.error('[CryptExtractor] Frame error:', err);
      }
    };

    const syncVisibility = () => {
      if (disposed) return;
      if (document.hidden || runStateRef.current !== 'Running') {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        flushPendingCombatStats(true);
      } else if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };

    document.addEventListener('visibilitychange', syncVisibility);
    syncVisibility();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [runState, flushPendingCombatStats]);

  // Keyboard movement & shortcuts during active runs
  useEffect(() => {
    const mapKeyToDir = (e: KeyboardEvent): string | null => {
      const k = e.key.toLowerCase();
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || k === 'w' || k === 'arrowup') return 'up';
      if (e.code === 'KeyS' || e.code === 'ArrowDown' || k === 's' || k === 'arrowdown') return 'down';
      if (e.code === 'KeyA' || e.code === 'ArrowLeft' || k === 'a' || k === 'arrowleft') return 'left';
      if (e.code === 'KeyD' || e.code === 'ArrowRight' || k === 'd' || k === 'arrowright') return 'right';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const dir = mapKeyToDir(e);
      if (dir) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        keysRef.current.add(dir);
      }

      const state = runStateRef.current;
      if (state === 'Running') {
        if (e.code === 'Space') {
          e.preventDefault();
          simRef.current?.triggerActiveBoost();
        } else if (e.code === 'KeyB' || e.code === 'Tab') {
          e.preventDefault();
          audioRef.current?.pauseTrack();
          clearInputs();
          setRunState('BackpackOpen');
        } else if (e.code === 'KeyC' || e.code === 'KeyI') {
          e.preventDefault();
          audioRef.current?.pauseTrack();
          clearInputs();
          if (simRef.current?.isReady()) {
            setRunTotalsSnapshot(simRef.current.getBuildTotalsSnapshot());
          }
          setRunState('BuildTotals');
        } else if (e.code === 'Escape') {
          e.preventDefault();
          audioRef.current?.pauseTrack();
          clearInputs();
          setRunState('Paused');
        }
      } else if (state === 'Paused' && e.code === 'Escape') {
        audioRef.current?.resumeTrack();
        setRunState('Running');
      } else if (
        state === 'BuildTotals' &&
        (e.code === 'Escape' || e.code === 'KeyC' || e.code === 'KeyI')
      ) {
        audioRef.current?.resumeTrack();
        setRunState('Running');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapKeyToDir(e);
      if (dir) keysRef.current.delete(dir);
    };

    const onBlur = () => {
      keysRef.current.clear();
      arenaStickRef.current.reset(true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handleLaunchRun = () => {
    audioRef.current?.playSfx('click');
    const cur = profileRef.current;
    pendingRunSalvageRef.current = { xp: 0, shards: 0 };
    runBossSlainRef.current = false;
    setReviveUsedThisRun(false);
    setRewardedBoostApplied(false);
    setRunGrid(cur.seasonModeEnabled ? [] : cur.equippedGrid.map((i) => ({ ...i })));
    setRunTray([]);
    setEndSummary(null);
    setHud(null);
    setRunTotalsSnapshot(null);
    keysRef.current.clear();
    arenaStickRef.current.reset(true);
    setRunState('StarterSelect');
  };

  const handleStarterPicked = (starter: StarterRuneType) => {
    audioRef.current?.playSfx('click');
    const cur = profileRef.current;
    const launchTrack = TRACK_CATALOG[cur.selectedTrackIndex] ?? TRACK_CATALOG[0];
    const isSeasonRun = Boolean(cur.seasonModeEnabled);
    activeRunTrackIdRef.current = launchTrack.trackId;
    runSeasonModeRef.current = isSeasonRun;
    runBossSlainRef.current = false;
    setReviveUsedThisRun(false);
    setRewardedBoostApplied(false);

    const dim = getBackpackGridSize(isSeasonRun ? 0 : (cur.skillTreeRanks['backpack_size'] ?? 0));
    const { validGrid: cleanGrid } = sanitizeBackpackGrid(
      isSeasonRun ? [] : cur.equippedGrid,
      dim.cols,
      dim.rows,
    );
    const clonedGrid = cleanGrid.map((i) => ({ ...i }));
    const launchProfile: PlayerProfile = {
      ...cur,
      overallLevel: isSeasonRun ? 1 : cur.overallLevel,
      skillTreeRanks: isSeasonRun ? {} : cur.skillTreeRanks,
      equippedGrid: clonedGrid,
      selectedRiskTier: Math.min(cur.selectedRiskTier, getUnlockedRiskTier(cur, launchTrack.trackId)),
      activeRiskContracts: sanitizeActiveContracts(cur, cur.activeRiskContracts),
    };
    pendingRunSalvageRef.current = { xp: 0, shards: 0 };
    setRunGrid(clonedGrid);
    setRunTray([]);
    const snap = computeBackpackSnapshot(clonedGrid);
    const simWithExtensions = simRef.current as
      | (GameSimulation & {
          setVhsFxMode?: (mode: VhsFxMode) => void;
          setTrainingMode?: (enabled: boolean) => void;
        })
      | null;
    simWithExtensions?.setVhsFxMode?.(launchProfile.vhsFxMode ?? 'full');
    simWithExtensions?.setTrainingMode?.(
      cur.tutorialPhase === 'cold_open' && launchTrack.trackId === 'track_01_feed_king',
    );
    simRef.current?.startRun(launchTrack, launchProfile, snap, starter, clonedGrid.length);
    setHud(simRef.current?.getHudSnapshot() ?? null);
    setRunState('Running');
    Services.telemetry.trackEvent('run_start', {
      trackId: launchTrack.trackId,
      starter,
      riskTier: launchProfile.selectedRiskTier,
      seasonMode: isSeasonRun,
    });

    // Non-blocking 420ms Cursed VHS Tape-Slam transition (skipped if VHS FX is Off)
    if (tapeSlamTimerRef.current !== null) {
      window.clearTimeout(tapeSlamTimerRef.current);
      tapeSlamTimerRef.current = null;
    }
    if ((launchProfile.vhsFxMode ?? 'full') !== 'off') {
      const episode = getEpisodeByTrackId(launchTrack.trackId);
      setTapeSlamOverlay({
        tapeCode: launchTrack.tapeCode ?? episode.tapeCode,
        channelLabel: launchTrack.channelLabel ?? episode.channelLabel,
        title: launchTrack.displayName.toUpperCase(),
        accentHex: episode.vhsProfile.cassetteAccent,
      });
      tapeSlamTimerRef.current = window.setTimeout(() => {
        tapeSlamTimerRef.current = null;
        setTapeSlamOverlay(null);
      }, 420);
    } else {
      setTapeSlamOverlay(null);
    }
  };

  const handleOpenTotalsMidRun = () => {
    audioRef.current?.pauseTrack();
    clearInputs();
    if (simRef.current?.isReady()) {
      setRunTotalsSnapshot(simRef.current.getBuildTotalsSnapshot());
    }
    setRunState('BuildTotals');
  };

  const handleSelectSynergy = (card: RolledSynergyCard) => {
    audioRef.current?.playSfx('click');
    const sim = simRef.current;
    sim?.applySynergyCard(card);
    setHud(sim?.getHudSnapshot() ?? null);
    if (sim && sim.hasPendingLevelUps()) {
      const next = sim.consumeNextLevelUp();
      if (next) {
        setLevelUpCards(next.cards);
        setLevelUpDraftMode(next.draftMode);
        setLevelUpDraftLevel(next.draftLevel);
        setFreeRerolls(next.rerolls);
        return;
      }
    }
    audioRef.current?.resumeTrack();
    setRunState('Running');
  };

  const handleRerollSynergy = () => {
    audioRef.current?.playSfx('click');
    const nextRoll = simRef.current?.rerollSynergies();
    if (nextRoll) {
      setLevelUpCards(nextRoll.cards);
      setLevelUpDraftMode(nextRoll.draftMode);
      setFreeRerolls((r) => Math.max(0, r - 1));
    }
  };

  const handleAdSynergyReroll = async () => {
    const result = await Services.ads.showRewardedAd('synergy_reroll');
    if (!result.rewarded) return;
    audioRef.current?.playSfx('click');
    const sim = simRef.current;
    if (!sim) return;
    const nextRoll = sim.rerollSynergies() ?? sim.skipSkillUnlockToSynergies();
    if (nextRoll) {
      setLevelUpCards(nextRoll.cards);
      setLevelUpDraftMode(nextRoll.draftMode);
      Services.telemetry.trackEvent('rewarded_synergy_reroll', {
        mode: result.mode,
        draftLevel: levelUpDraftLevel,
      });
    }
  };

  const handleRewardedRevive = async () => {
    if (reviveUsedThisRun) return;
    const simWithRevive = simRef.current as
      | (GameSimulation & { reviveHero?: () => boolean })
      | null;
    if (!simWithRevive || typeof simWithRevive.reviveHero !== 'function') return;
    const result = await Services.ads.showRewardedAd('run_revive');
    if (!result.rewarded) return;
    const revived = simWithRevive.reviveHero();
    if (!revived) return;
    setReviveUsedThisRun(true);
    setEndSummary(null);
    setHud(simRef.current?.getHudSnapshot() ?? null);
    audioRef.current?.resumeTrack();
    setRunState('Running');
    Services.telemetry.trackEvent('rewarded_revive', {
      mode: result.mode,
      trackId: activeRunTrackIdRef.current,
    });
  };

  const handleRewardedEndBoost = async () => {
    if (rewardedBoostApplied || !endSummary) return;
    const result = await Services.ads.showRewardedAd('end_run_boost');
    if (!result.rewarded) return;
    const bonusXp = Math.max(1, Math.round(endSummary.xpEarned * 0.35));
    const bonusShards = Math.max(0, Math.round((endSummary.salvageShards ?? 0) * 0.35));
    const updated = grantOverallXp(profileRef.current, bonusXp, bonusShards);
    updateProfile(updated);
    setRewardedBoostApplied(true);
    setEndSummary((prev) =>
      prev
        ? {
            ...prev,
            xpEarned: prev.xpEarned + bonusXp,
            salvageShards: (prev.salvageShards ?? 0) + bonusShards,
            levelAfter: updated.overallLevel,
            overallXp: updated.overallXp,
            overallXpToNext: overallXpForLevel(updated.overallLevel),
          }
        : prev,
    );
    audioRef.current?.playSfx('levelup');
    Services.telemetry.trackEvent('rewarded_end_boost', {
      mode: result.mode,
      bonusXp,
      bonusShards,
      trackId: activeRunTrackIdRef.current,
    });
  };

  const handleSkipSkillUnlockToSynergies = () => {
    audioRef.current?.playSfx('click');
    const nextRoll = simRef.current?.skipSkillUnlockToSynergies();
    if (nextRoll) {
      setLevelUpCards(nextRoll.cards);
      setLevelUpDraftMode(nextRoll.draftMode);
    }
  };

  const handleExtractNowRef = useRef<
    (override?: { forceFullSong?: boolean; wasMonster?: boolean }) => void
  >(() => {});

  const handleExtractNow = (override?: { forceFullSong?: boolean; wasMonster?: boolean }) => {
    const sim = simRef.current;
    if (!sim) return;
    const snap = sim.getHudSnapshot();
    const pendingSalvage = pendingRunSalvageRef.current;
    pendingRunSalvageRef.current = { xp: 0, shards: 0 };
    const xpEarned = Math.max(85, sim.getRunXpTotal()) + Math.max(0, pendingSalvage.xp);
    const cur = flushPendingCombatStats(false);
    const activeTrack =
      TRACK_CATALOG.find((t) => t.trackId === activeRunTrackIdRef.current) ??
      TRACK_CATALOG[cur.selectedTrackIndex] ??
      TRACK_CATALOG[0];
    const contractMods = computeContractModifiers(cur.activeRiskContracts);
    const shardReward =
      Math.round((22 + Math.floor(snap.kills * 0.9)) * contractMods.shardMult) +
      Math.max(0, pendingSalvage.shards);
    const levelBefore = cur.overallLevel;
    const banked = [...runTrayRef.current];
    const prevStats = cur.tacticalStats ?? {};
    const isHalfway = override?.forceFullSong ? false : extractionIsHalfway;
    const wasMonster = override?.wasMonster ?? extractionWasMonster;
    const completedFullSong = !isHalfway;
    const extractTier: ExtractVerdictTier = !completedFullSong
      ? 'early'
      : !cur.firstBossExtractSeen
        ? 'first_boss'
        : 'post_boss';
    const nextStats = {
      ...prevStats,
      halfwayExtracts: (prevStats.halfwayExtracts ?? 0) + (isHalfway ? 1 : 0),
      highRiskExtracts: (prevStats.highRiskExtracts ?? 0) + (cur.selectedRiskTier >= 1 ? 1 : 0),
      encoreClears: (prevStats.encoreClears ?? 0) + (snap.loopNumber >= 2 || wasMonster ? 1 : 0),
      feedKingClears:
        (prevStats.feedKingClears ?? 0) +
        (completedFullSong && activeTrack.trackId === 'track_01_feed_king' ? 1 : 0),
      fatefulClears:
        (prevStats.fatefulClears ?? 0) +
        (completedFullSong && activeTrack.trackId === 'track_02_fateful' ? 1 : 0),
    };
    // Update Per-Track Mastery & Encore record
    const prevMastery = getTrackMasteryRecord(cur, activeTrack.trackId);
    const runChallengeRating = cur.selectedRiskTier + contractMods.challengeRating;
    const nextTrackClears = prevMastery.clears + (completedFullSong ? 1 : 0);
    const nextMastery = {
      ...(cur.trackMastery ?? {}),
      [activeTrack.trackId]: {
        clears: nextTrackClears,
        bestRiskTier: completedFullSong
          ? Math.max(prevMastery.bestRiskTier, cur.selectedRiskTier)
          : prevMastery.bestRiskTier,
        bestContractCount: completedFullSong
          ? Math.max(prevMastery.bestContractCount, cur.activeRiskContracts?.length ?? 0)
          : prevMastery.bestContractCount,
        bestChallengeRating: completedFullSong
          ? Math.max(prevMastery.bestChallengeRating, runChallengeRating)
          : prevMastery.bestChallengeRating,
        bestEncoreLoop: Math.max(
          prevMastery.bestEncoreLoop,
          snap.loopNumber >= 2 || extractionWasMonster ? Math.max(2, snap.loopNumber) : snap.loopNumber,
        ),
        bestKills: Math.max(prevMastery.bestKills, snap.kills),
      },
    };
    const activeRunContracts = sanitizeActiveContracts(cur, cur.activeRiskContracts);
    const contractLadderResult = evaluateContractLadderUnlock(
      getUnlockedContractTier(cur),
      activeRunContracts,
      completedFullSong,
    );
    const riskLadderResult = evaluateRiskTierUnlock(
      cur,
      activeTrack.trackId,
      cur.selectedRiskTier,
      completedFullSong,
    );
    const totalExtractedAfter = cur.totalExtractedRuns + 1;
    const totalKillsAfter = cur.totalKills + snap.kills;
    const nextQuestStats = mergeRunQuestStats(cur.questStats, {
      trackId: activeTrack.trackId,
      kills: snap.kills,
      extracted: true,
      completedFullSong,
      totalKillsAfter,
      totalExtractedAfter,
      tacticalStats: nextStats,
      trackClearsAfter: nextTrackClears,
    });
    const isSeasonRun = Boolean(runSeasonModeRef.current || cur.seasonModeEnabled);
    const nextSeasonLeaderboard = isSeasonRun
      ? appendSeasonLeaderboardEntry(cur.seasonLeaderboard, {
          trackId: activeTrack.trackId,
          kills: snap.kills,
          loopNumber: snap.loopNumber,
          riskTier: cur.selectedRiskTier,
          extracted: true,
          bossSlain: completedFullSong || runBossSlainRef.current,
        })
      : cur.seasonLeaderboard;
    const updated = grantOverallXp(
      {
        ...cur,
        unlockedRiskTier: Math.max(cur.unlockedRiskTier ?? 0, riskLadderResult.nextRiskTier),
        unlockedRiskTierByTrack: riskLadderResult.unlockedRiskTierByTrack,
        firstBossClearedByTrack: completedFullSong
          ? { ...(cur.firstBossClearedByTrack ?? {}), [activeTrack.trackId]: true }
          : cur.firstBossClearedByTrack,
        firstBossExtractSeen: Boolean(cur.firstBossExtractSeen || completedFullSong),
        unlockedContractTier: contractLadderResult.nextTier,
        totalExtractedRuns: totalExtractedAfter,
        totalKills: totalKillsAfter,
        equippedGrid: isSeasonRun ? cur.equippedGrid : runGridRef.current,
        hubStash: [...banked, ...cur.hubStash],
        tacticalStats: nextStats,
        trackMastery: nextMastery,
        questStats: nextQuestStats,
        seasonLeaderboard: nextSeasonLeaderboard,
      },
      xpEarned,
      shardReward,
    );
    updateProfile(updated);
    Services.telemetry.trackEvent('run_extract', {
      trackId: activeTrack.trackId,
      kills: snap.kills,
      xpEarned,
      shardReward,
      loopNumber: snap.loopNumber,
      riskTier: cur.selectedRiskTier,
      halfway: extractionIsHalfway,
      seasonMode: isSeasonRun,
    });
    sim.stopRun();
    setEndSummary({
      extracted: true,
      kills: snap.kills,
      xpEarned,
      salvageShards: shardReward,
      bankedLoot: banked,
      damageBySkill: snap.damageBySkill,
      extractTier,
      levelBefore,
      levelAfter: updated.overallLevel,
      overallXp: updated.overallXp,
      overallXpToNext: overallXpForLevel(updated.overallLevel),
    });
    setRunState('Extracted');
  };
  handleExtractNowRef.current = handleExtractNow;

  const handleChooseEncore = () => {
    setExtractionIsHalfway(false);
    simRef.current?.startEncoreLoop2();
    setRunState('Running');
  };

  const handleContinuePastHalfway = () => {
    setExtractionIsHalfway(false);
    simRef.current?.deferHalfwayPortal();
    audioRef.current?.resumeTrack();
    setRunState('Running');
  };

  const handleReturnHub = () => {
    const finishedRun = runStateRef.current === 'Extracted' || runStateRef.current === 'Dead';
    pendingRunSalvageRef.current = { xp: 0, shards: 0 };
    flushPendingCombatStats(true);
    if (finishedRun && profileRef.current.tutorialPhase === 'cold_open') {
      patchProfile({ tutorialPhase: 'lilbot_wakeup' });
    }
    simRef.current?.stopRun();
    if (threeRendererRef.current) {
      threeRendererRef.current.dispose();
      threeRendererRef.current = null;
    }
    if (arenaCanvasRef.current) {
      arenaCanvasRef.current.width = 0;
      arenaCanvasRef.current.height = 0;
    }
    if (tapeSlamTimerRef.current !== null) {
      window.clearTimeout(tapeSlamTimerRef.current);
      tapeSlamTimerRef.current = null;
    }
    setTapeSlamOverlay(null);
    keysRef.current.clear();
    arenaStickRef.current.reset(true);
    setRunState('Hub');
  };

  const handleArenaPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (runState !== 'Running') return;
    arenaStickRef.current.handlePointerDown(e, e.currentTarget.getBoundingClientRect());
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (runState !== 'Running') return;
    arenaStickRef.current.handlePointerMove(e, e.currentTarget.getBoundingClientRect());
  };

  const handleArenaPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    arenaStickRef.current.handlePointerUp(e, e.currentTarget.getBoundingClientRect());
  };

  const handleArenaPointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    arenaStickRef.current.handlePointerCancel(e);
  };

  return (
    <div className="portrait-stage-backdrop">
      <div className="portrait-theatre-frame">
        {showStartup ? (
          <StartupLoadingScreen
            profile={profile}
            onPlayTrack={(trackIndex) => {
              audioRef.current?.playSfx('click');
              try {
                window.sessionStorage.setItem(SESSION_ENTERED_KEY, '1');
              } catch {
                // ignore private-browsing storage limits
              }
              if (profileRef.current.selectedTrackIndex !== trackIndex) {
                patchProfile({ selectedTrackIndex: trackIndex });
              }
              setShowStartup(false);
              handleLaunchRun();
            }}
            onEnterSanctuary={(trackIndex) => {
              audioRef.current?.playSfx('click');
              try {
                window.sessionStorage.setItem(SESSION_ENTERED_KEY, '1');
              } catch {
                // ignore private-browsing storage limits
              }
              if (profileRef.current.selectedTrackIndex !== trackIndex) {
                patchProfile({ selectedTrackIndex: trackIndex });
              }
              setShowStartup(false);
              setRunState('Hub');
            }}
          />
        ) : runState === 'Hub' ? (
          <Camp25DView
            profile={profile}
            onUpdateProfile={updateProfile}
            onResetProfile={handleResetProfile}
            onReplayTutorial={handleReplayTutorial}
            onApplyInventoryAndGrant={handleApplyInventoryAndGrant}
            onClaimReward={handleClaimReward}
            onClaimAllRewards={handleClaimAllRewards}
            onUnequipAll={handleUnequipAll}
            onLaunchRun={handleLaunchRun}
            onReturnTitle={() => {
              audioRef.current?.playSfx('click');
              setShowStartup(true);
            }}
            onPlayMergeSfx={() => audioRef.current?.playSfx('merge')}
          />
        ) : (
          <div className="relative h-full w-full">
            <canvas
              ref={arena3dCanvasRef}
              className="pointer-events-none absolute inset-0 block h-full w-full"
            />
            <canvas
              ref={arenaCanvasRef}
              onPointerDown={handleArenaPointerDown}
              onPointerMove={handleArenaPointerMove}
              onPointerUp={handleArenaPointerUp}
              onPointerCancel={handleArenaPointerCancel}
              className="absolute inset-0 block h-full w-full touch-none"
            />

            {/* ZERO-RENDER GPU-COMPOSITING DYNAMIC-FOLLOW THUMBSTICK OVERLAY */}
            <div
              ref={arenaStickBaseRef}
              className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
              style={{ opacity: 0, transition: 'opacity 110ms ease-out' }}
            >
              <div
                className="h-full w-full rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(192, 132, 252, 0.24) 0%, rgba(124, 58, 237, 0.16) 46%, rgba(16, 12, 28, 0.44) 70%, rgba(16, 12, 28, 0) 100%)',
                  boxShadow:
                    'inset 0 0 28px rgba(192, 132, 252, 0.3), 0 0 36px rgba(88, 28, 135, 0.28)',
                }}
              />
              <div
                className="absolute rounded-full"
                style={{
                  inset: '16%',
                  background:
                    'radial-gradient(circle, rgba(233, 213, 255, 0.08) 0%, rgba(168, 85, 247, 0.14) 72%, transparent 100%)',
                }}
              />
              <div
                ref={arenaStickKnobRef}
                className="absolute left-0 top-0 rounded-full will-change-transform"
                style={{
                  background:
                    'radial-gradient(circle at 36% 32%, rgba(250, 245, 255, 0.96) 0%, rgba(216, 180, 254, 0.88) 42%, rgba(147, 51, 234, 0.64) 78%, rgba(109, 40, 217, 0.22) 100%)',
                  boxShadow:
                    '0 0 28px rgba(192, 132, 252, 0.72), inset 0 2px 6px rgba(255, 255, 255, 0.55)',
                }}
              />
            </div>

            {hud && (
              <GameHud
                hud={hud}
                track={selectedTrack}
                vhsFxMode={profile.vhsFxMode ?? 'full'}
                onTriggerBoost={() => simRef.current?.triggerActiveBoost()}
                onOpenBackpack={() => {
                  audioRef.current?.pauseTrack();
                  clearInputs();
                  setRunState('BackpackOpen');
                }}
                onOpenTotals={handleOpenTotalsMidRun}
                onOpenPause={() => {
                  audioRef.current?.pauseTrack();
                  clearInputs();
                  setRunState('Paused');
                }}
              />
            )}

            {/* NON-BLOCKING 420ms INKED TAPE-INSERTION STINGER */}
            {tapeSlamOverlay && (
              <div
                aria-hidden="true"
                className="vhs-tracking-overlay pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-4"
              >
                <div
                  className="ink-panel flex w-full max-w-sm flex-col gap-1 px-5 py-3.5 text-left"
                  style={{
                    borderLeft: `5px solid ${tapeSlamOverlay.accentHex}`,
                    boxShadow: `5px 5px 0 #09090D, 0 0 32px ${tapeSlamOverlay.accentHex}44`,
                  }}
                >
                  <div className="flex items-center justify-between font-mono-num text-[10px] font-extrabold uppercase tracking-[0.2em]">
                    <span style={{ color: tapeSlamOverlay.accentHex }}>
                      {tapeSlamOverlay.tapeCode}
                    </span>
                    <span className="text-[#C8BADF]">{tapeSlamOverlay.channelLabel}</span>
                  </div>
                  <div className="font-glitch text-base font-black tracking-wider text-[#FAF4EA] sm:text-lg">
                    {tapeSlamOverlay.title}
                  </div>
                </div>
              </div>
            )}

          {runState === 'StarterSelect' && (
            <StarterSelectModal
              track={selectedTrack}
              onPick={handleStarterPicked}
              onCancel={handleReturnHub}
            />
          )}

          {runState === 'LevelUp' && hud && (
            <LevelUpModal
              level={levelUpDraftLevel}
              draftMode={levelUpDraftMode}
              cards={levelUpCards}
              freeRerolls={freeRerolls}
              activeSkillsCount={hud.activeSkills.length}
              maxSkills={hud.maxSkills}
              skillSynergyCounts={hud.skillSynergyCounts}
              skillSynergyRarityCounts={hud.skillSynergyRarityCounts}
              dualMythicSkillId={hud.dualMythicSkillId}
              hasTwinMythicKeystone={(profile.skillTreeRanks['ks_twin_mythic_conduit'] ?? 0) > 0}
              onSelect={handleSelectSynergy}
              onReroll={handleRerollSynergy}
              onAdReroll={Services.ads.canOffer('synergy_reroll') ? handleAdSynergyReroll : undefined}
              onSkipToSynergies={handleSkipSkillUnlockToSynergies}
            />
          )}

          {runState === 'BuildTotals' && runTotalsSnapshot && (
            <BuildTotalsView
              totals={runTotalsSnapshot}
              isModal
              onClose={() => {
                audioRef.current?.resumeTrack();
                setRunState('Running');
              }}
            />
          )}

          {runState === 'BackpackOpen' && (
            <BackpackModal
              mode="run"
              cols={gridDim.cols}
              rows={gridDim.rows}
              equippedGrid={runGrid}
              stashOrTray={runTray}
              activeSkills={hud?.activeSkills}
              characterLevel={profile.overallLevel}
              riskTier={profile.selectedRiskTier}
              dropLuckRank={profile.skillTreeRanks['drop_luck'] ?? 0}
              onUpdateItems={(nextGrid, nextTray, salvageXp, salvageShards) => {
                setRunGrid(nextGrid);
                setRunTray(nextTray);
                const snap = computeBackpackSnapshot(nextGrid);
                simRef.current?.updateBackpackSnapshot(snap, nextTray.length, nextGrid.length);
                // Buffer mid-run salvage XP/Shards until extraction so hub items cannot be salvaged & kept via Retreat/Death
                if ((salvageXp && salvageXp > 0) || (salvageShards && salvageShards > 0)) {
                  pendingRunSalvageRef.current.xp += Math.max(0, salvageXp ?? 0);
                  pendingRunSalvageRef.current.shards += Math.max(
                    0,
                    salvageShards ?? Math.round((salvageXp ?? 0) * 0.45),
                  );
                }
              }}
              onClose={() => {
                audioRef.current?.resumeTrack();
                setRunState('Running');
              }}
              onPlayMergeSfx={() => audioRef.current?.playSfx('merge')}
            />
          )}

          {runState === 'Paused' && (
            <PauseModal
              profile={profile}
              onChangeSettings={patchProfile}
              onResume={() => {
                audioRef.current?.resumeTrack();
                setRunState('Running');
              }}
              onOpenBackpack={() => setRunState('BackpackOpen')}
              onOpenTotals={handleOpenTotalsMidRun}
              onQuitToHub={handleReturnHub}
            />
          )}

          {runState === 'ExtractionPrompt' && hud && (
            <ExtractionPromptModal
              track={selectedTrack}
              loopNumber={hud.loopNumber}
              wasMonsterBoss={extractionWasMonster}
              isHalfwayPortal={extractionIsHalfway}
              unextractedCount={runTray.length}
              onExtract={() => handleExtractNow()}
              onEncore={handleChooseEncore}
              onContinueRun={handleContinuePastHalfway}
            />
          )}

          {(runState === 'Extracted' || runState === 'Dead') && endSummary && (
            <RunEndModal
              extracted={endSummary.extracted}
              track={selectedTrack}
              kills={endSummary.kills}
              xpEarned={endSummary.xpEarned}
              salvageShards={endSummary.salvageShards}
              bankedLoot={endSummary.bankedLoot}
              damageBySkill={endSummary.damageBySkill}
              deathContext={endSummary.deathContext}
              extractTier={endSummary.extractTier}
              levelBefore={endSummary.levelBefore}
              levelAfter={endSummary.levelAfter}
              overallXp={endSummary.overallXp}
              overallXpToNext={endSummary.overallXpToNext}
              canRewardedRevive={Boolean(
                !endSummary.extracted &&
                  !reviveUsedThisRun &&
                  Services.ads.canOffer('run_revive') &&
                  typeof (simRef.current as unknown as { reviveHero?: () => boolean })?.reviveHero ===
                    'function',
              )}
              onRewardedRevive={handleRewardedRevive}
              canRewardedBoost={Services.ads.canOffer('end_run_boost')}
              rewardedBoostApplied={rewardedBoostApplied}
              onRewardedBoost={handleRewardedEndBoost}
              onReturnHub={handleReturnHub}
              onPlayAgain={handleLaunchRun}
            />
          )}
        </div>
      )}

        <LilbotDialogueOverlay
          open={!showStartup && runState === 'Hub' && profile.tutorialPhase === 'lilbot_wakeup'}
          vhsFxMode={profile.vhsFxMode ?? 'full'}
          onUnlockFeatures={handleUnlockSanctuaryFeatures}
          onComplete={handleCompleteLilbotWakeup}
        />
      </div>
    </div>
  );
}
