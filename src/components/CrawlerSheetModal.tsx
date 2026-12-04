import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Crown,
  ExternalLink,
  Flame,
  Gift,
  Lock,
  Music2,
  Play,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Zap,
} from 'lucide-react';
import { RELEASE_FLAGS } from '../config/releaseFlags';
import {
  CONNECTED_QUESTS,
  ConnectedQuestDef,
  CURRENT_SEASON,
  getQuestProgress,
  isQuestComplete,
} from '../data/questsAndSeasons';
import { STORE_CATALOG, StoreSkuDef } from '../data/storeCatalog';
import { Services } from '../services/ServiceProviders';
import {
  ActiveBoostKind,
  BackpackItemInstance,
  BatchClaimCategory,
  BatchClaimSummary,
  PlayerProfile,
  RARITY_META,
  RARITY_ORDER,
  RarityTier,
  RiskContractId,
  SkillTreeNodeDef,
  TacticalAbilityId,
} from '../data/types';
import { TRACK_CATALOG } from '../data/tracks';
import { EPISODE_TAPES, getEpisodeByTrackId } from '../data/episodes';
import { countUnlockedGlitchEchoes, GLITCH_ECHO_FRAGMENTS } from '../data/tutorialScript';
import { BOT_SKINS, CosmeticSkinDef, HERO_SKINS } from '../data/skins';
import {
  ALL_ACTIVE_BOOSTS,
  CORE_SKILLS,
  getBackpackGridSize,
  getNodeUnlockStatus,
  getSkillNodeCumulativeCost,
  getSkillNodeRankCost,
  getSkillNodeRefundSp,
  SKILL_TREE_NODES,
} from '../data/skills';
import { ALL_ENEMIES } from '../data/enemies';
import { ActiveBoostIcon } from './ActiveBoostIcon';
import {
  ARCHIVE_ACHIEVEMENTS,
  ArchiveAchievementCategory,
  BESTIARY_MAX_LEVEL,
  computeBestiaryProgress,
  countUnclaimedAchievements,
  countUnclaimedBestiary,
  countUnclaimedBounties,
  countUnclaimedFoeRewards,
  countUnclaimedRotatingBounties,
  countUnclaimedTacticalTasks,
  getBestiaryLevelReward,
  getEnemyBestiaryMilestones,
  getRotatingBountyProgress,
  GLITCH_BOUNTIES,
  isTacticalAbilityUnlocked,
  loadRotatingBounties,
  ProgressionReward,
  rollRotatingBounties,
  ROTATING_BOUNTY_REFRESH_COST,
  RotatingBountyInstance,
  saveRotatingBounties,
  TACTICAL_ABILITIES,
  TACTICAL_MASTERY_TASKS,
} from '../data/glitchLore';
import {
  computeSalvageValue,
  getItemLevel,
  HYBRID_RECIPES,
  ITEM_DEF_MAP,
  MYTHIC_POWERS,
  rollGlitchRelicDrop,
  UNLOCKABLE_REWARD_ITEMS,
} from '../data/items';
import {
  computeContractModifiers,
  computeTrackMasteryRank,
  countUnclaimedTrackMastery,
  getInfuseItemLevelCost,
  getReforgeShardCost,
  getRequiredStackIds,
  getTapeScalingProfile,
  getTrackMasteryMilestones,
  getTrackMasteryRecord,
  getUnlockedContractTier,
  getUnlockedRiskTier,
  IMBUE_RARITY_SHARD_COST,
  imbueItemRarity,
  infuseItemLevel,
  isContractUnlocked,
  isTrackUnlocked,
  rerollAffixesWithLock,
  RISK_CONTRACTS,
} from '../data/longevity';
import { GothicUnitKey, useGothicUnitThumb } from '../engine/GothicUnitSprites';
import { computeBackpackSnapshot } from '../engine/BackpackEngine';
import { computeBuildTotals } from '../engine/BuildTotalsCalculator';
import { BackpackModal } from './BackpackModal';
import { BuildTotalsView } from './BuildTotalsView';
import { ConstellationTreeView } from './ConstellationTreeView';
import {
  DiegeticShapeVariant,
  GothicFiligreeFrame,
  GothicPanelId,
  QuickSwitchItem,
} from './GothicFiligreeFrame';
import { GothicItemIcon } from './GothicItemIcon';
import { RecipeBlueprintDetails } from './RecipeBlueprintDetails';
import { SkillSpriteIcon } from './SkillSpriteIcon';

import lexiconBookUrl from '../assets/images/diegetic_grimoire_lexicon_1796348273077.jpg';
import forgeAnvilBgUrl from '../assets/images/diegetic_smithy_house_1796348271628.jpg';

export type CrawlerSheetTab = GothicPanelId;

const BestiaryFoeThumb: React.FC<{
  unitKey: GothicUnitKey;
  name: string;
  className?: string;
}> = ({ unitKey, name, className = 'h-6 w-6 shrink-0 object-contain' }) => {
  const src = useGothicUnitThumb(unitKey);
  if (!src) {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#191224] font-display text-[9px] font-bold text-[#C084FC]">
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      className={className}
      referrerPolicy="no-referrer"
    />
  );
};

const RISK_TIERS = [
  { tier: 0, label: 'Risk 0 · Standard', detail: '1.0x XP · Baseline Odds' },
  { tier: 1, label: 'Risk 1 · Overclocked', detail: '1.25x XP · +14% Luck · +32% HP' },
  { tier: 2, label: 'Risk 2 · Code Black', detail: '1.5x XP · +28% Luck · +64% HP' },
  { tier: 3, label: 'Risk 3 · Glitchborn', detail: '1.75x XP · Peak Mythics · +96% HP' },
];

const UPGRADE_COST: Record<RarityTier, number> = IMBUE_RARITY_SHARD_COST;

const PANEL_META: Record<
  GothicPanelId,
  { title: string; subtitle: string; accent: string; shape: DiegeticShapeVariant }
> = {
  character: {
    title: 'Character Sheet',
    subtitle: 'GlitchBorn Survivor attributes & build totals',
    accent: '#C084FC',
    shape: 'crest',
  },
  pack: {
    title: 'Glitch-Satchel',
    subtitle: 'Unified polyomino satchel, one-tap merge & stash',
    accent: '#F59E0B',
    shape: 'satchel',
  },
  tree: {
    title: 'Constellation Star-Map',
    subtitle: '4-Fork Star-Map · Magical, Physical, Utility & Health into Per-Skill Branches',
    accent: '#A855F7',
    shape: 'starmap',
  },
  effects: {
    title: 'Active Boost & Skills',
    subtitle: 'Pre-run Active Boost attunement, skills & tactical abilities',
    accent: '#4ADE80',
    shape: 'crest',
  },
  forge: {
    title: "Lager Bot's Anvil",
    subtitle: 'Reforge affixes, imbue rarity & bulk salvage stash relics',
    accent: '#F59E0B',
    shape: 'anvil',
  },
  lexicon: {
    title: 'Bestiary & Unlocks',
    subtitle: 'Foe kill milestones, tactical tasks, weapons & extra abilities',
    accent: '#E879F9',
    shape: 'grimoire',
  },
  bounties: {
    title: 'Sanctuary Bounties',
    subtitle: 'Claim Skill Points, Shards, exclusive weapons & abilities',
    accent: '#F59E0B',
    shape: 'scroll',
  },
  portal: {
    title: 'Broadcast Deck · Portal',
    subtitle: 'Insert Cursed VHS Tape, set Risk Tier & seal Risk Contracts',
    accent: '#C084FC',
    shape: 'portal',
  },
};

interface CrawlerSheetModalProps {
  initialTab: CrawlerSheetTab;
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onSalvageGrant: (
    nextGrid: BackpackItemInstance[],
    nextStash: BackpackItemInstance[],
    xpGain?: number,
    shardGain?: number,
  ) => void;
  onClaimReward: (
    kind: 'bounty' | 'bestiary' | 'bestiary_level' | 'achievement',
    id: string,
    reward: ProgressionReward,
  ) => boolean;
  onClaimAllRewards: (category: BatchClaimCategory) => BatchClaimSummary;
  onUnequipAll: () => void;
  onLaunchRun: () => void;
  onClose: () => void;
  onPlayMergeSfx: () => void;
}

/**
 * PORTRAIT-NATIVE DIEGETIC PANEL ROUTER
 * - Forge includes Anvil Smithy (with individual Salvage), Hybrids (with RNG blueprint stats), and Bulk Salvage
 * - Bestiary includes Overall Bestiary Level (1–25), Foe Milestones, Per-Skill Achievements, Tactical Unlocks & Claim All
 * - Bounties include progress bars, clear ability/relic unlock previews, and Claim All
 */
export const CrawlerSheetModal: React.FC<CrawlerSheetModalProps> = ({
  initialTab,
  profile,
  onUpdateProfile,
  onSalvageGrant,
  onClaimReward,
  onClaimAllRewards,
  onUnequipAll,
  onLaunchRun,
  onClose,
  onPlayMergeSfx,
}) => {
  const [activeTab, setActiveTab] = useState<GothicPanelId>(initialTab);
  const [characterSubTab, setCharacterSubTab] = useState<'stats' | 'wardrobe' | 'store'>('stats');
  const [effectsView, setEffectsView] = useState<'boost' | 'ledger'>('boost');
  const [lexiconIdx, setLexiconIdx] = useState<number>(0);
  const [lexiconSubTab, setLexiconSubTab] = useState<'folios' | 'achievements' | 'tactical' | 'echoes'>('folios');
  const [achievementCategory, setAchievementCategory] = useState<'All' | ArchiveAchievementCategory>('All');
  const [forgeMode, setForgeMode] = useState<'smithy' | 'bulk' | 'recipes'>('smithy');
  const [expandedForgeRecipeId, setExpandedForgeRecipeId] = useState<string | null>(
    HYBRID_RECIPES[0]?.resultId ?? null,
  );
  const [bulkSelectedIds, setBulkSelectedIds] = useState<Set<string>>(() => new Set());
  const [bountyCategory, setBountyCategory] = useState<
    'All' | 'Archive 01' | 'Archive 02' | 'Glitchverse'
  >('All');
  const [forgeSelectedId, setForgeSelectedId] = useState<string | null>(
    profile.equippedGrid[0]?.instanceId ?? profile.hubStash[0]?.instanceId ?? null,
  );
  const [lockedAffixId, setLockedAffixId] = useState<string | null>(null);
  const [portalSubTab, setPortalSubTab] = useState<'tracks' | 'contracts' | 'season'>('tracks');
  const [forgeFeedback, setForgeFeedback] = useState<string | null>(null);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);
  const [storeFeedback, setStoreFeedback] = useState<string | null>(null);
  const [purchasingSkuId, setPurchasingSkuId] = useState<string | null>(null);
  const [rotatingBounties, setRotatingBounties] = useState<RotatingBountyInstance[]>(() =>
    loadRotatingBounties(profile),
  );

  const shards = profile.salvageShards ?? 0;
  const claimedBounties = useMemo(
    () => new Set(profile.claimedBountyIds ?? []),
    [profile.claimedBountyIds],
  );
  const claimedBestiary = useMemo(
    () => new Set(profile.claimedBestiaryIds ?? []),
    [profile.claimedBestiaryIds],
  );
  const claimedAchievements = useMemo(
    () => new Set(profile.claimedAchievementIds ?? []),
    [profile.claimedAchievementIds],
  );
  const bestiaryProgress = useMemo(() => computeBestiaryProgress(profile), [profile]);
  const unlockedItemsSet = useMemo(
    () => new Set(profile.unlockedRewardItems ?? []),
    [profile.unlockedRewardItems],
  );
  const unlockedExclusiveWeaponsCount = useMemo(
    () => UNLOCKABLE_REWARD_ITEMS.filter((def) => unlockedItemsSet.has(def.itemId)).length,
    [unlockedItemsSet],
  );
  const activeTacticalAbilitiesCount = useMemo(
    () =>
      (Object.keys(TACTICAL_ABILITIES) as TacticalAbilityId[]).filter((id) =>
        isTacticalAbilityUnlocked(profile, id),
      ).length,
    [profile],
  );

  const gridDim = useMemo(
    () => getBackpackGridSize(profile.skillTreeRanks['backpack_size'] ?? 0),
    [profile.skillTreeRanks],
  );
  const bagSnap = useMemo(
    () => computeBackpackSnapshot(profile.equippedGrid),
    [profile.equippedGrid],
  );
  const hubTotals = useMemo(
    () => computeBuildTotals(profile, bagSnap, profile.equippedGrid.length),
    [profile, bagSnap],
  );
  const candidateTrack = TRACK_CATALOG[profile.selectedTrackIndex] ?? TRACK_CATALOG[0];
  const activeTrack = isTrackUnlocked(profile, candidateTrack.trackId).unlocked
    ? candidateTrack
    : TRACK_CATALOG[0];

  const allItems = useMemo(
    () => [
      ...profile.equippedGrid.map((item) => ({ item, loc: 'Equipped' as const })),
      ...profile.hubStash.map((item) => ({ item, loc: 'Stash' as const })),
    ],
    [profile.equippedGrid, profile.hubStash],
  );

  const forgeTarget = useMemo(
    () => allItems.find((e) => e.item.instanceId === forgeSelectedId) ?? allItems[0] ?? null,
    [allItems, forgeSelectedId],
  );

  // Bulk Salvage selection summary (strictly unequipped Sanctuary Stash!)
  const bulkSelectedItems = useMemo(
    () => profile.hubStash.filter((item) => bulkSelectedIds.has(item.instanceId)),
    [profile.hubStash, bulkSelectedIds],
  );

  const bulkSummary = useMemo(() => {
    let xp = 0;
    let totalShards = 0;
    for (const item of bulkSelectedItems) {
      const val = computeSalvageValue(item);
      xp += val.xp;
      totalShards += val.shards;
    }
    return { count: bulkSelectedItems.length, xp, shards: totalShards };
  }, [bulkSelectedItems]);

  const currentEnemy = ALL_ENEMIES[lexiconIdx] ?? ALL_ENEMIES[0];
  const currentEnemyThumb = useGothicUnitThumb(currentEnemy.archetype);
  const heroSkinThumb = useGothicUnitThumb('hero_hooded');
  const botSkinThumb = useGothicUnitThumb('lilbot');
  const currentEnemyKills = profile.lexiconKills[currentEnemy.archetype] ?? 0;
  const currentEnemyMilestones = useMemo(
    () => getEnemyBestiaryMilestones(currentEnemy.archetype),
    [currentEnemy.archetype],
  );
  const currentThreatLevel = currentEnemy.isMonsterBoss
    ? 5
    : currentEnemy.isBoss
      ? 5
      : currentEnemy.isMiniBoss
        ? 4
        : currentEnemy.baseHp >= 62
          ? 3
          : 2;

  const filteredBounties =
    bountyCategory === 'All'
      ? GLITCH_BOUNTIES
      : GLITCH_BOUNTIES.filter((b) => b.category === bountyCategory);

  const claimedQuests = useMemo(
    () => new Set(profile.claimedQuestIds ?? []),
    [profile.claimedQuestIds],
  );
  const allSkinsById = useMemo(() => {
    const map: Record<string, CosmeticSkinDef> = {};
    for (const s of HERO_SKINS) map[s.id] = s;
    for (const s of BOT_SKINS) map[s.id] = s;
    return map;
  }, []);
  const ownedSkusSet = useMemo(
    () => new Set([...(profile.ownedSkus ?? []), ...Services.iap.getOwnedSkus()]),
    [profile.ownedSkus],
  );
  const unclaimedConnectedQuestsCount = useMemo(
    () =>
      CONNECTED_QUESTS.filter(
        (q) => !claimedQuests.has(q.id) && isQuestComplete(profile, q),
      ).length,
    [claimedQuests, profile],
  );
  const unclaimedBountiesCount = countUnclaimedBounties(profile);
  const unclaimedRotatingCount = countUnclaimedRotatingBounties(profile, rotatingBounties);
  const totalUnclaimedBounties =
    unclaimedBountiesCount + unclaimedRotatingCount + unclaimedConnectedQuestsCount;
  const unclaimedBestiaryCount = countUnclaimedBestiary(profile);
  const unclaimedFoeRewardsCount = countUnclaimedFoeRewards(profile);
  const unclaimedAchievementsCount = countUnclaimedAchievements(profile);
  const unclaimedTacticalCount = countUnclaimedTacticalTasks(profile);
  const filteredAchievements = useMemo(
    () =>
      achievementCategory === 'All'
        ? ARCHIVE_ACHIEVEMENTS
        : ARCHIVE_ACHIEVEMENTS.filter((a) => a.category === achievementCategory),
    [achievementCategory],
  );

  const quickPanels: QuickSwitchItem[] = [
    { id: 'character', label: 'Hero', count: `L${profile.overallLevel}` },
    { id: 'pack', label: 'Satchel', count: `${profile.equippedGrid.length}` },
    { id: 'tree', label: 'Stars', count: `${profile.skillPoints}` },
    { id: 'effects', label: 'Effects' },
    { id: 'forge', label: 'Forge', count: `${shards}` },
    {
      id: 'lexicon',
      label: 'Bestiary',
      count: unclaimedBestiaryCount > 0 ? `+${unclaimedBestiaryCount}` : undefined,
    },
    {
      id: 'bounties',
      label: 'Bounties',
      count: totalUnclaimedBounties > 0 ? `+${totalUnclaimedBounties}` : undefined,
    },
    {
      id: 'portal',
      label: 'Portal',
      count: (() => {
        const n = countUnclaimedTrackMastery(profile, TRACK_CATALOG);
        return n > 0 ? `+${n}` : undefined;
      })(),
    },
  ];

  // Enforces Character Level Tier Gates (Lv 1/5/10/15), maxed prerequisite branch, and linear 1->5 SP cost
  const handleUpgradeNode = (node: SkillTreeNodeDef) => {
    const current = profile.skillTreeRanks[node.id] ?? 0;
    const cost = getSkillNodeRankCost(node, current);
    const unlock = getNodeUnlockStatus(node, profile.overallLevel, profile.skillTreeRanks);
    if (!unlock.unlocked) return;
    if (current >= node.maxRank || profile.skillPoints < cost) return;
    onUpdateProfile({
      ...profile,
      skillPoints: profile.skillPoints - cost,
      skillTreeRanks: {
        ...profile.skillTreeRanks,
        [node.id]: current + 1,
      },
    });
    onPlayMergeSfx();
  };

  // Single-node refund (-1 rank) whenever no dependent child star is currently attuned
  const handleDowngradeNode = (node: SkillTreeNodeDef) => {
    const current = profile.skillTreeRanks[node.id] ?? 0;
    if (current <= 0) return;
    const hasDependent = SKILL_TREE_NODES.some(
      (n) => n.requiresNodeId === node.id && (profile.skillTreeRanks[n.id] ?? 0) > 0,
    );
    if (hasDependent) return;
    const refundSp = getSkillNodeRefundSp(node, current);
    const nextRanks = { ...profile.skillTreeRanks };
    if (current - 1 <= 0) delete nextRanks[node.id];
    else nextRanks[node.id] = current - 1;
    onUpdateProfile({
      ...profile,
      skillPoints: profile.skillPoints + refundSp,
      skillTreeRanks: nextRanks,
    });
    onPlayMergeSfx();
  };

  const handleRespecSkills = () => {
    let refunded = 0;
    for (const node of SKILL_TREE_NODES) {
      const rank = profile.skillTreeRanks[node.id] ?? 0;
      refunded += getSkillNodeCumulativeCost(node, rank);
    }
    if (refunded <= 0) return;
    onUpdateProfile({
      ...profile,
      skillPoints: profile.skillPoints + refunded,
      skillTreeRanks: {},
    });
  };

  const replaceItemInProfile = (
    updatedItem: BackpackItemInstance,
    shardCost: number,
    message: string,
    incrementReforge = false,
  ) => {
    const nextGrid = profile.equippedGrid.map((i) =>
      i.instanceId === updatedItem.instanceId ? updatedItem : i,
    );
    const nextStash = profile.hubStash.map((i) =>
      i.instanceId === updatedItem.instanceId ? updatedItem : i,
    );
    onUpdateProfile({
      ...profile,
      salvageShards: Math.max(0, shards - shardCost),
      totalReforges: (profile.totalReforges ?? 0) + (incrementReforge ? 1 : 0),
      equippedGrid: nextGrid,
      hubStash: nextStash,
    });
    onPlayMergeSfx();
    setForgeFeedback(message);
  };

  const handleRerollAffixes = () => {
    if (!forgeTarget) return;
    const def = ITEM_DEF_MAP[forgeTarget.item.itemId];
    if (!def) return;
    const canSeal = forgeTarget.item.affixes.length > 1;
    const validLockedId =
      canSeal && forgeTarget.item.affixes.some((a) => a.id === lockedAffixId)
        ? lockedAffixId
        : null;
    const cost = getReforgeShardCost(forgeTarget.item.rarity, Boolean(validLockedId));
    if (shards < cost) return;
    const newAffixes = rerollAffixesWithLock(
      def,
      forgeTarget.item,
      validLockedId,
    );
    replaceItemInProfile(
      { ...forgeTarget.item, affixes: newAffixes },
      cost,
      validLockedId
        ? `Reforged ${def.displayName} (1 Affix Sealed · -${cost} Shards)!`
        : `Reforged ${newAffixes.length} affix${newAffixes.length === 1 ? '' : 'es'} on ${def.displayName} (-${cost} Shards)!`,
      true,
    );
  };

  const handleToggleRiskContract = (contractId: RiskContractId) => {
    if (!isContractUnlocked(profile, contractId)) return;
    const cur = profile.activeRiskContracts ?? [];
    const next = cur.includes(contractId)
      ? cur.filter((id) => id !== contractId)
      : [...cur, contractId];
    onUpdateProfile({
      ...profile,
      activeRiskContracts: next,
    });
    onPlayMergeSfx();
  };

  const handleApplyContractStack = (tier: number) => {
    const unlockedTier = getUnlockedContractTier(profile);
    if (tier > unlockedTier) return;
    const next = tier <= 0 ? [] : getRequiredStackIds(tier);
    onUpdateProfile({
      ...profile,
      activeRiskContracts: next,
    });
    onPlayMergeSfx();
  };

  const handleClaimTrackMasteryMilestone = (
    milestoneId: string,
    spReward: number,
    shardReward: number,
    label: string,
  ) => {
    const claimed = profile.claimedTrackMasteryIds ?? [];
    if (claimed.includes(milestoneId)) return;
    onUpdateProfile({
      ...profile,
      skillPoints: profile.skillPoints + spReward,
      salvageShards: (profile.salvageShards ?? 0) + shardReward,
      claimedTrackMasteryIds: [...claimed, milestoneId],
    });
    onPlayMergeSfx();
    setClaimBanner(`Claimed ${label}: +${spReward} SP · +${shardReward} Shards!`);
  };

  const handleUpgradeRarity = () => {
    if (!forgeTarget) return;
    const curIdx = RARITY_ORDER.indexOf(forgeTarget.item.rarity);
    if (curIdx < 0 || curIdx >= RARITY_ORDER.length - 1) return;
    const cost = UPGRADE_COST[forgeTarget.item.rarity];
    if (cost <= 0 || shards < cost) return;
    const nextRarity = RARITY_ORDER[curIdx + 1];
    const def = ITEM_DEF_MAP[forgeTarget.item.itemId];
    if (!def) return;
    const imbued = imbueItemRarity(def, forgeTarget.item, nextRarity);
    replaceItemInProfile(
      imbued,
      cost,
      `Imbued ${def.displayName} → ${nextRarity} (all existing affixes preserved · -${cost} Shards)!`,
    );
  };

  const handleInfuseItemLevel = () => {
    if (!forgeTarget) return;
    const def = ITEM_DEF_MAP[forgeTarget.item.itemId];
    if (!def) return;
    const curLv = getItemLevel(forgeTarget.item);
    const maxTarget = Math.max(1, profile.overallLevel);
    if (curLv >= maxTarget) return;
    const nextLv = Math.min(maxTarget, curLv + 1);
    const { cost } = getInfuseItemLevelCost(forgeTarget.item, nextLv);
    if (cost <= 0 || shards < cost) return;
    const infused = infuseItemLevel(forgeTarget.item, nextLv);
    replaceItemInProfile(
      infused,
      cost,
      `Infused ${def.displayName} → iLv ${nextLv} (-${cost} Shards)!`,
    );
  };

  const handleForgeMysteryRelic = () => {
    const cost = 160;
    if (shards < cost) return;
    const rolled = rollGlitchRelicDrop(
      profile.selectedRiskTier,
      profile.skillTreeRanks['drop_luck'] ?? 0,
      true,
      1,
      undefined,
      profile.unlockedRewardItems ?? [],
      profile.overallLevel,
      [-2, 1],
    );
    onUpdateProfile({
      ...profile,
      salvageShards: shards - cost,
      hubStash: [rolled, ...profile.hubStash],
    });
    setForgeSelectedId(rolled.instanceId);
    onPlayMergeSfx();
    setForgeFeedback(
      `Forged ${rolled.rarity} iLv ${getItemLevel(rolled)} ${ITEM_DEF_MAP[rolled.itemId]?.displayName ?? 'Relic'} → Stash!`,
    );
  };

  const handleClaimRotatingBounty = (bounty: RotatingBountyInstance) => {
    if (bounty.claimed) return;
    const prog = getRotatingBountyProgress(profile, bounty);
    if (!prog.done) return;
    const nextList = rotatingBounties.map((b) =>
      b.uid === bounty.uid ? { ...b, claimed: true } : b,
    );
    setRotatingBounties(nextList);
    saveRotatingBounties(nextList);
    const shardGain = bounty.reward.shards ?? 0;
    const bestiaryXpGain = bounty.reward.bestiaryXp ?? 0;
    onUpdateProfile({
      ...profile,
      salvageShards: (profile.salvageShards ?? 0) + shardGain,
      bestiaryBonusXp: (profile.bestiaryBonusXp ?? 0) + bestiaryXpGain,
    });
    onPlayMergeSfx();
    setClaimBanner(`Claimed Rotating Contract "${bounty.title}" · ${bounty.reward.summary}!`);
  };

  const handleClaimConnectedQuest = (quest: ConnectedQuestDef) => {
    const claimed = profile.claimedQuestIds ?? [];
    if (claimed.includes(quest.id)) return;
    if (!isQuestComplete(profile, quest)) return;
    const nextSkins = quest.rewardSkinId
      ? Array.from(new Set([...(profile.unlockedSkins ?? []), quest.rewardSkinId]))
      : profile.unlockedSkins;
    onUpdateProfile({
      ...profile,
      claimedQuestIds: [...claimed, quest.id],
      skillPoints: profile.skillPoints + quest.rewardSp,
      salvageShards: (profile.salvageShards ?? 0) + quest.rewardShards,
      ...(nextSkins ? { unlockedSkins: nextSkins } : {}),
    });
    onPlayMergeSfx();
    const skinLabel = quest.rewardSkinId
      ? ` · Skin: ${allSkinsById[quest.rewardSkinId]?.name ?? quest.rewardSkinId}`
      : '';
    setClaimBanner(
      `Claimed Quest "${quest.title}": +${quest.rewardSp} SP · +${quest.rewardShards} Shards${skinLabel}!`,
    );
  };

  const handlePurchaseSku = async (sku: StoreSkuDef) => {
    if (purchasingSkuId) return;
    setPurchasingSkuId(sku.skuId);
    setStoreFeedback(null);
    try {
      const result = await Services.iap.purchaseSku(sku.skuId);
      if (result.ok) {
        const nextOwnedSkus = Array.from(
          new Set([...(profile.ownedSkus ?? []), sku.skuId]),
        );
        const nextUnlockedSkins = Array.from(
          new Set([...(profile.unlockedSkins ?? []), ...(sku.grantsSkinIds ?? [])]),
        );
        onUpdateProfile({
          ...profile,
          ownedSkus: nextOwnedSkus,
          unlockedSkins: nextUnlockedSkins,
        });
        onPlayMergeSfx();
        setStoreFeedback(`${sku.title} unlocked! ${result.message}`);
      } else {
        setStoreFeedback(result.message || 'Purchase could not be completed.');
      }
    } finally {
      setPurchasingSkuId(null);
    }
  };

  const handleRestorePurchases = async () => {
    setStoreFeedback(null);
    const res = await Services.iap.restorePurchases();
    if (!res.ok) {
      setStoreFeedback('Unable to restore purchases right now.');
      return;
    }
    const restoredSkins: string[] = [];
    for (const skuId of res.restoredSkus) {
      const def = STORE_CATALOG.find((s) => s.skuId === skuId);
      if (def?.grantsSkinIds) restoredSkins.push(...def.grantsSkinIds);
    }
    if (res.restoredSkus.length > 0) {
      onUpdateProfile({
        ...profile,
        ownedSkus: Array.from(new Set([...(profile.ownedSkus ?? []), ...res.restoredSkus])),
        unlockedSkins: Array.from(new Set([...(profile.unlockedSkins ?? []), ...restoredSkins])),
      });
      onPlayMergeSfx();
      setStoreFeedback(`Restored ${res.restoredSkus.length} entitlement${res.restoredSkus.length === 1 ? '' : 's'}.`);
    } else {
      setStoreFeedback('No previous store entitlements found on this device.');
    }
  };

  const handleToggleSeasonMode = () => {
    onUpdateProfile({
      ...profile,
      seasonModeEnabled: !profile.seasonModeEnabled,
    });
    onPlayMergeSfx();
  };

  const handleRefreshRotatingBounties = () => {
    if (shards < ROTATING_BOUNTY_REFRESH_COST) return;
    const nextList = rollRotatingBounties(
      profile,
      rotatingBounties.map((b) => b.templateId),
    );
    setRotatingBounties(nextList);
    saveRotatingBounties(nextList);
    onUpdateProfile({
      ...profile,
      salvageShards: Math.max(0, shards - ROTATING_BOUNTY_REFRESH_COST),
    });
    onPlayMergeSfx();
    setClaimBanner(
      `Refreshed 3 Rotating Contracts (-${ROTATING_BOUNTY_REFRESH_COST} Shards)!`,
    );
  };

  // Bulk Salvage helpers
  const toggleBulkItem = (instanceId: string) => {
    setBulkSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(instanceId)) next.delete(instanceId);
      else next.add(instanceId);
      return next;
    });
  };

  const selectBulkByMaxRarity = (maxRarity: RarityTier) => {
    const maxIdx = RARITY_ORDER.indexOf(maxRarity);
    const matching = profile.hubStash
      .filter((item) => RARITY_ORDER.indexOf(item.rarity) <= maxIdx)
      .map((item) => item.instanceId);
    setBulkSelectedIds(new Set(matching));
  };

  const handleSalvageSingleForgeItem = () => {
    if (!forgeTarget || forgeTarget.loc !== 'Stash') return;
    const target = forgeTarget.item;
    const existsInStash = profile.hubStash.some((i) => i.instanceId === target.instanceId);
    if (!existsInStash) return;
    const val = computeSalvageValue(target);
    const remainingStash = profile.hubStash.filter((i) => i.instanceId !== target.instanceId);
    const defName = ITEM_DEF_MAP[target.itemId]?.displayName ?? 'Relic';
    // Advance selection immediately so stale instance cannot be clicked twice
    const nextSelected =
      remainingStash[0]?.instanceId ?? profile.equippedGrid[0]?.instanceId ?? null;
    setForgeSelectedId(nextSelected);
    setBulkSelectedIds((prev) => {
      if (!prev.has(target.instanceId)) return prev;
      const next = new Set(prev);
      next.delete(target.instanceId);
      return next;
    });
    onSalvageGrant(profile.equippedGrid, remainingStash, val.xp, val.shards);
    onPlayMergeSfx();
    setForgeFeedback(`Salvaged ${defName} for +${val.xp} XP & +${val.shards} Shards!`);
  };

  const handleExecuteBulkSalvage = () => {
    if (bulkSummary.count === 0) return;
    const salvageSet = new Set(bulkSelectedItems.map((i) => i.instanceId));
    const remainingStash = profile.hubStash.filter((item) => !salvageSet.has(item.instanceId));
    onSalvageGrant(profile.equippedGrid, remainingStash, bulkSummary.xp, bulkSummary.shards);
    setBulkSelectedIds(new Set());
    onPlayMergeSfx();
    setForgeFeedback(
      `Bulk salvaged ${bulkSummary.count} relics for +${bulkSummary.xp} XP & +${bulkSummary.shards} Shards!`,
    );
  };

  const handleClaim = (
    kind: 'bounty' | 'bestiary' | 'bestiary_level' | 'achievement',
    id: string,
    reward: ProgressionReward,
  ) => {
    const ok = onClaimReward(kind, id, reward);
    if (!ok) return;
    const itemName = reward.unlockItemId
      ? ITEM_DEF_MAP[reward.unlockItemId]?.displayName ?? reward.unlockItemId
      : null;
    const abilityName = reward.unlockAbilityId
      ? TACTICAL_ABILITIES[reward.unlockAbilityId]?.title ?? reward.unlockAbilityId
      : null;
    const parts: string[] = [];
    if (itemName) parts.push(`${itemName} added to Stash`);
    if (abilityName) parts.push(`Ability "${abilityName}" active`);
    if (reward.sp) parts.push(`+${reward.sp} SP`);
    if (reward.shards) parts.push(`+${reward.shards} Shards`);
    if (reward.bestiaryXp) parts.push(`+${reward.bestiaryXp} Bestiary XP`);
    setClaimBanner(`Claimed! ${parts.join(' · ')}`);
  };

  const handleClaimAll = (category: BatchClaimCategory) => {
    const summary = onClaimAllRewards(category);
    if (summary.count <= 0) return;
    onPlayMergeSfx();
    const parts: string[] = [];
    if (summary.sp > 0) parts.push(`+${summary.sp} SP`);
    if (summary.shards > 0) parts.push(`+${summary.shards} Shards`);
    if (summary.bestiaryXp > 0) parts.push(`+${summary.bestiaryXp} Bestiary XP`);
    if (summary.abilitiesUnlocked.length > 0) {
      parts.push(`Abilities: ${summary.abilitiesUnlocked.join(', ')}`);
    }
    if (summary.itemsUnlocked.length > 0) {
      parts.push(`Relics: ${summary.itemsUnlocked.join(', ')}`);
    }
    setClaimBanner(
      `Claimed ${summary.count} reward${summary.count === 1 ? '' : 's'}${parts.length > 0 ? ` · ${parts.join(' · ')}` : ''}`,
    );
  };

  const renderRewardUnlockPreview = (reward: ProgressionReward, claimed: boolean) => {
    const ability = reward.unlockAbilityId ? TACTICAL_ABILITIES[reward.unlockAbilityId] : null;
    const itemDef = reward.unlockItemId ? ITEM_DEF_MAP[reward.unlockItemId] : null;
    if (!ability && !itemDef) return null;

    const abilityUnlocked = ability ? isTacticalAbilityUnlocked(profile, ability.id) : false;
    const itemUnlocked = itemDef ? unlockedItemsSet.has(itemDef.itemId) : false;

    return (
      <div className="mt-1.5 space-y-1.5">
        {ability && (
          <div
            className="rounded-xl px-2.5 py-2 text-[11px]"
            style={{
              background: abilityUnlocked
                ? `radial-gradient(ellipse at 0% 50%, ${ability.accent}22, rgba(16,14,28,0.92) 78%)`
                : 'rgba(10, 8, 18, 0.85)',
            }}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="flex items-center gap-1 font-display text-[11px] font-bold" style={{ color: ability.accent }}>
                <Zap className="h-3.5 w-3.5 shrink-0" />
                Unlocks Ability: {ability.title}
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 font-mono-num text-[9px] font-bold ${
                  abilityUnlocked ? 'text-[#4ADE80]' : 'text-[#9B95B0]'
                }`}
              >
                {abilityUnlocked ? (
                  <>
                    <ShieldCheck className="h-3 w-3" /> Active
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" /> Locked
                  </>
                )}
              </span>
            </div>
            <div className="mt-0.5 font-mono-num text-[10px] text-[#D8B4FE]">
              {ability.triggerText}
            </div>
            <p className="mt-0.5 leading-snug text-[#D6CEEA]">{ability.description}</p>
            {!abilityUnlocked && !claimed && (
              <div className="mt-1 text-[10px] text-[#9B95B0]">
                Stays locked until this milestone is completed and claimed.
              </div>
            )}
          </div>
        )}

        {itemDef && (
          <div
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[11px]"
            style={{
              background: itemUnlocked
                ? `radial-gradient(ellipse at 0% 50%, ${itemDef.accentHex}20, rgba(16,14,28,0.92) 78%)`
                : 'rgba(10, 8, 18, 0.85)',
            }}
          >
            <GothicItemIcon def={itemDef} size={28} auraColor={itemDef.accentHex} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate font-display text-[11px] font-bold" style={{ color: itemDef.accentHex }}>
                  Unlocks Relic: {itemDef.displayName}
                </span>
                <span
                  className={`shrink-0 font-mono-num text-[9px] font-bold ${
                    itemUnlocked ? 'text-[#4ADE80]' : 'text-[#9B95B0]'
                  }`}
                >
                  {itemUnlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <p className="text-[10px] leading-snug text-[#B8AED6]">
                {itemUnlocked
                  ? 'Minted to your Sanctuary Stash and added to future run drops.'
                  : 'Cannot drop until unlocked & claimed here.'}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const meta = PANEL_META[activeTab];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/94 p-0">
      <GothicFiligreeFrame
        title={meta.title}
        subtitle={meta.subtitle}
        accentHex={meta.accent}
        shapeVariant={meta.shape}
        activePanel={activeTab}
        onSwitchPanel={(nextTab) => {
          setActiveTab(nextTab);
          setClaimBanner(null);
        }}
        availablePanels={quickPanels}
        onClose={onClose}
        closeLabel="Sanctuary"
        maxWidthClass="max-w-6xl"
        fullViewport
        noPadding={activeTab === 'tree'}
        headerRight={
          <div className="flex items-center gap-2 font-mono-num text-[11px] text-[#9B95B0]">
            <span>
              <strong className="text-[#C084FC]">{profile.skillPoints}</strong> SP
            </span>
            <span>·</span>
            <span>
              <strong className="text-[#F59E0B]">{shards}</strong> Shards
            </span>
          </div>
        }
      >
        {/* CHARACTER SHEET + WARDROBE / SKINS */}
        {activeTab === 'character' && (() => {
          const equippedHeroSkin = profile.equippedHeroSkin ?? 'hero_default';
          const equippedBotSkin = profile.equippedBotSkin ?? 'bot_default';
          const handleEquipSkin = (skin: CosmeticSkinDef) => {
            const nextUnlocked = Array.from(
              new Set([...(profile.unlockedSkins ?? []), skin.id]),
            );
            onUpdateProfile({
              ...profile,
              unlockedSkins: nextUnlocked,
              ...(skin.target === 'hero'
                ? { equippedHeroSkin: skin.id }
                : { equippedBotSkin: skin.id }),
            });
            onPlayMergeSfx();
          };

          const renderSkinCard = (skin: CosmeticSkinDef, equipped: boolean, thumbUrl: string | null) => (
            <button
              key={skin.id}
              type="button"
              onClick={() => handleEquipSkin(skin)}
              className="iron-grid-cell flex items-center gap-3 p-2.5 text-left transition-transform active:scale-[0.99] cursor-pointer"
              style={{
                borderLeft: `3px solid ${skin.accentHex}`,
                background: equipped
                  ? `radial-gradient(ellipse at 0% 50%, ${skin.accentHex}2A, rgba(18, 14, 30, 0.96) 76%)`
                  : `radial-gradient(ellipse at 0% 50%, ${skin.accentHex}10, rgba(13, 11, 22, 0.92) 72%)`,
                boxShadow: equipped
                  ? `0 0 20px ${skin.accentHex}26, inset 0 1px 0 rgba(255,255,255,0.1)`
                  : undefined,
              }}
            >
              <div
                className="relic-medallion relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden bg-[#0B0914] p-1"
                style={{
                  boxShadow: `0 0 14px ${skin.accentHex}34, inset 0 0 10px rgba(7,6,12,0.85)`,
                }}
              >
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={skin.name}
                    className="h-full w-full object-contain"
                    style={{ filter: skin.tintFilter }}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-lg">{skin.badgeGlyph}</span>
                )}
                <span
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#090712] text-[10px]"
                  style={{ color: skin.accentHex }}
                >
                  {skin.badgeGlyph}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="font-display truncate text-xs font-bold sm:text-sm"
                    style={{ color: equipped ? '#FAF5FF' : skin.accentHex }}
                  >
                    {skin.name}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold uppercase ${
                      equipped
                        ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                        : 'bg-white/[0.06] text-[#C4B5E0]'
                    }`}
                  >
                    {equipped ? 'EQUIPPED' : skin.rarity}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#D6CEEA]">
                  {skin.tagline}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2 font-mono-num text-[9px] text-[#9C95B4]">
                  <span className="truncate">{skin.unlockHint}</span>
                  {!equipped && (
                    <span className="shrink-0 font-bold text-[#C084FC]">TAP TO EQUIP</span>
                  )}
                </div>
              </div>
            </button>
          );

          return (
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
              <div className="flex shrink-0 items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCharacterSubTab('stats')}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                      characterSubTab === 'stats'
                        ? 'gothic-ribbon-tab-active text-white'
                        : 'gothic-ribbon-tab text-[#9C95B4]'
                    }`}
                  >
                    Stats &amp; Build
                  </button>
                  <button
                    type="button"
                    onClick={() => setCharacterSubTab('wardrobe')}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                      characterSubTab === 'wardrobe'
                        ? 'gothic-ribbon-tab-active text-white'
                        : 'gothic-ribbon-tab text-[#9C95B4]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#FBBF24]" />
                    Wardrobe &amp; Skins
                  </button>
                  <button
                    type="button"
                    onClick={() => setCharacterSubTab('store')}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                      characterSubTab === 'store'
                        ? 'gothic-ribbon-tab-active text-white'
                        : 'gothic-ribbon-tab text-[#9C95B4]'
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-[#C084FC]" />
                    Broadcast Store
                  </button>
                </div>
              </div>

              {characterSubTab === 'stats' ? (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  <BuildTotalsView totals={hubTotals} section="character" />
                </div>
              ) : characterSubTab === 'wardrobe' ? (
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
                  <div className="stone-card p-2.5 text-[11px] text-[#CFC6E4]">
                    <span className="font-display font-bold text-[#FBBF24]">
                      Playtest Wardrobe Unlocked:
                    </span>{' '}
                    Swap your <strong className="text-white">GlitchBorn Hero</strong> and{' '}
                    <strong className="text-[#38BDF8]">Lilbot Companion</strong> skins anytime
                    before dropping into the broadcast deck.
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-0.5">
                      <h3 className="font-display text-xs font-bold tracking-wider text-spectral">
                        HERO SKINS ({HERO_SKINS.length})
                      </h3>
                      <span className="font-mono-num text-[10px] text-[#C084FC]">
                        Active:{' '}
                        {HERO_SKINS.find((s) => s.id === equippedHeroSkin)?.name ?? 'Canon'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {HERO_SKINS.map((skin) =>
                        renderSkinCard(skin, equippedHeroSkin === skin.id, heroSkinThumb),
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-0.5">
                      <h3 className="font-display text-xs font-bold tracking-wider text-spectral">
                        LILBOT COMPANION SKINS ({BOT_SKINS.length})
                      </h3>
                      <span className="font-mono-num text-[10px] text-[#38BDF8]">
                        Active:{' '}
                        {BOT_SKINS.find((s) => s.id === equippedBotSkin)?.name ?? 'Canon Blue'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {BOT_SKINS.map((skin) =>
                        renderSkinCard(skin, equippedBotSkin === skin.id, botSkinThumb),
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                  <div className="stone-card flex flex-wrap items-center justify-between gap-2 p-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="flex items-center gap-1.5 font-display text-xs font-bold text-[#FAF5FF]">
                          <Crown className="h-3.5 w-3.5 text-[#C084FC]" />
                          Broadcast Store &amp; Supporter Pass
                        </span>
                        {!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED && (
                          <span className="rounded bg-[#0F241A] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#4ADE80] border border-[#4ADE80]/35">
                            [PLAYTEST OPEN]
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#B8AED6]">
                        Zero pay-to-win stats — purely cosmetics &amp; Sanctuary QoL. Test every unlock live below.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRestorePurchases}
                      className="stone-button min-h-[34px] shrink-0 px-2.5 text-[10px] font-bold text-[#D8B4FE] cursor-pointer"
                    >
                      Restore Purchases
                    </button>
                  </div>

                  {storeFeedback && (
                    <div className="rounded-xl bg-[#0F1F18]/92 px-3 py-1.5 text-xs font-bold text-[#4ADE80]">
                      {storeFeedback}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {STORE_CATALOG.map((sku) => {
                      const isOwned = ownedSkusSet.has(sku.skuId);
                      const isBusy = purchasingSkuId === sku.skuId;
                      const isPass = sku.kind === 'supporter_pass';
                      const grantedNames = (sku.grantsSkinIds ?? []).map(
                        (id) => allSkinsById[id]?.name ?? id,
                      );
                      return (
                        <div
                          key={sku.skuId}
                          className={`stone-card flex flex-col justify-between gap-2.5 p-3 ${
                            isPass ? 'sm:col-span-2' : ''
                          }`}
                          style={{
                            borderLeft: `4px solid ${sku.accentHex}`,
                            background: isOwned
                              ? `radial-gradient(ellipse at 0% 0%, rgba(74, 222, 128, 0.14), rgba(14, 12, 24, 0.96) 72%)`
                              : `radial-gradient(ellipse at 0% 0%, ${sku.accentHex}22, rgba(14, 12, 24, 0.96) 72%)`,
                          }}
                        >
                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4
                                    className="font-glitch text-sm font-extrabold"
                                    style={{ color: sku.accentHex }}
                                  >
                                    {sku.title}
                                  </h4>
                                  {!RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED && (
                                    <span className="rounded border border-[#4ADE80]/40 bg-[#0F241A]/90 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#4ADE80]">
                                      [PLAYTEST OPEN]
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] leading-snug text-[#D6CEEA]">
                                  {sku.subtitle}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-lg bg-[#090712]/90 px-2 py-1 font-mono-num text-xs font-extrabold text-[#FAF5FF]">
                                {sku.priceDisplay}
                              </span>
                            </div>

                            <ul className="mt-2 space-y-1 text-[11px] text-[#CFC6E4]">
                              {sku.perks.map((perk) => (
                                <li key={perk} className="flex items-start gap-1.5">
                                  <span style={{ color: sku.accentHex }}>▸</span>
                                  <span>{perk}</span>
                                </li>
                              ))}
                            </ul>

                            {grantedNames.length > 0 && (
                              <div className="mt-2 flex flex-wrap items-center gap-1">
                                {grantedNames.map((name) => (
                                  <span
                                    key={name}
                                    className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-[#FDE68A]"
                                  >
                                    Skin: {name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-end pt-1">
                            {isOwned ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F241A]/90 px-3 py-1.5 font-mono-num text-[11px] font-extrabold text-[#4ADE80]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                OWNED &amp; ACTIVE
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handlePurchaseSku(sku)}
                                className="stone-button-primary flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-extrabold text-white disabled:opacity-55 cursor-pointer"
                              >
                                <ShoppingBag className="h-3.5 w-3.5" />
                                {isBusy
                                  ? 'Unlocking...'
                                  : !RELEASE_FLAGS.PAYWALL_ENFORCEMENT_ENABLED
                                    ? `Unlock Free (${sku.priceDisplay})`
                                    : `Purchase ${sku.priceDisplay}`}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* GLITCH-SATCHEL */}
        {activeTab === 'pack' && (
          <BackpackModal
            mode="hub"
            embedded
            cols={gridDim.cols}
            rows={gridDim.rows}
            equippedGrid={profile.equippedGrid}
            stashOrTray={profile.hubStash}
            characterLevel={profile.overallLevel}
            riskTier={profile.selectedRiskTier}
            dropLuckRank={profile.skillTreeRanks['drop_luck'] ?? 0}
            onUpdateItems={onSalvageGrant}
            onUnequipAll={onUnequipAll}
            onClose={onClose}
            onPlayMergeSfx={onPlayMergeSfx}
          />
        )}

        {/* CONSTELLATION STAR-MAP */}
        {activeTab === 'tree' && (
          <ConstellationTreeView
            profile={profile}
            onUpgradeNode={handleUpgradeNode}
            onDowngradeNode={handleDowngradeNode}
            onRespec={handleRespecSkills}
          />
        )}

        {/* ACTIVE BOOST & SKILLS LEDGER */}
        {activeTab === 'effects' && (
          <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
            <div className="flex shrink-0 items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEffectsView('boost')}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                    effectsView === 'boost'
                      ? 'gothic-ribbon-tab-active text-white'
                      : 'gothic-ribbon-tab text-[#9C95B4]'
                  }`}
                >
                  Active Boost (1 Equipped)
                </button>
                <button
                  type="button"
                  onClick={() => setEffectsView('ledger')}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-display font-bold cursor-pointer ${
                    effectsView === 'ledger'
                      ? 'gothic-ribbon-tab-active text-white'
                      : 'gothic-ribbon-tab text-[#9C95B4]'
                  }`}
                >
                  Skills & Abilities
                </button>
              </div>
            </div>

            {effectsView === 'boost' ? (
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
                <p className="shrink-0 text-[11px] text-[#B8AED6]">
                  Pick your manual <strong className="text-white">Active Boost</strong> (cast with Space or the bottom-right button when MP fills). Switch to{' '}
                  <strong className="text-[#C084FC]">Skills & Abilities</strong> to inspect your Core Skills, Keystones, and the plain-English{' '}
                  <strong className="text-[#4ADE80]">How It Works</strong> guide.
                </p>
                <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-0.5">
                  {ALL_ACTIVE_BOOSTS.map((b) => {
                    const active = profile.selectedActiveBoost === b.kind;
                    return (
                      <button
                        key={b.kind}
                        type="button"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            selectedActiveBoost: b.kind as ActiveBoostKind,
                          })
                        }
                        className="iron-grid-cell flex flex-col gap-1.5 p-2.5 text-left cursor-pointer"
                        style={{
                          background: active
                            ? `radial-gradient(ellipse at 12% 12%, ${b.color}28, rgba(16, 13, 28, 0.96) 72%)`
                            : undefined,
                          boxShadow: active
                            ? `0 0 22px ${b.color}28, inset 0 1px 0 rgba(255,255,255,0.08)`
                            : undefined,
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <ActiveBoostIcon kind={b.kind} size={46} active={active} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="font-display truncate text-xs font-bold sm:text-sm"
                              style={{ color: b.color }}
                            >
                              {b.name}
                            </span>
                            {active && (
                              <span className="font-mono-num text-[10px] font-extrabold text-[#4ADE80]">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <div className="font-mono-num text-[10px] text-[#D6CEEA]">
                            {b.mpCost} MP · {b.cooldown}s CD
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] leading-snug text-[#9B95B0]">{b.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <BuildTotalsView totals={hubTotals} section="effects" />
            )}
          </div>
        )}

        {/* LAGER BOT'S SMITHY HOUSE + OBSIDIAN ANVIL FORGE */}
        {activeTab === 'forge' && (
          <div className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
            {/* Full-Bleed Painted Smithy Workshop Interior Backdrop */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={forgeAnvilBgUrl}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-top opacity-95"
                referrerPolicy="no-referrer"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,7,16,0.12) 0%, rgba(10,7,16,0.22) 28%, rgba(10,7,16,0.82) 48%, rgba(8,6,14,0.94) 100%)',
                }}
              />
            </div>

            {/* Scenic Upper Window: Lager Bot Presiding Behind His Roaring Hearth & Workbench */}
            <div className="relative z-10 flex h-[138px] shrink-0 flex-col justify-end overflow-hidden border-[2.5px] border-[#09090D] p-2.5 shadow-[3px_3px_0_#09090D]">
              <img
                src={forgeAnvilBgUrl}
                alt="Lager Bot's Smithy House"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_18%]"
                referrerPolicy="no-referrer"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,7,15,0.06) 0%, rgba(9,7,15,0.22) 55%, rgba(9,7,15,0.88) 100%)',
                }}
              />
              <div className="relative z-10 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display text-xs font-black uppercase tracking-wider text-[#FDE68A]">
                    Lager Bot&apos;s Smithy
                  </div>
                  <p className="truncate text-[10px] font-medium text-[#EFE6F9]">
                    &ldquo;Toss it on the anvil&mdash;I&apos;ll smash it till it&apos;s cooler.&rdquo;
                  </p>
                </div>
                <div className="shrink-0 border-[2px] border-[#09090D] bg-[#161024]/92 px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-[#F59E0B] shadow-[2px_2px_0_#09090D]">
                  {shards} SHARDS
                </div>
              </div>
            </div>

            <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setForgeMode('smithy')}
                  className={`min-h-[36px] px-2.5 text-xs font-bold cursor-pointer ${
                    forgeMode === 'smithy'
                      ? 'stone-button-primary text-white'
                      : 'stone-button text-[#9B95B0]'
                  }`}
                >
                  Smithy
                </button>
                <button
                  type="button"
                  onClick={() => setForgeMode('bulk')}
                  className={`flex min-h-[36px] items-center gap-1 px-2.5 text-xs font-bold cursor-pointer ${
                    forgeMode === 'bulk'
                      ? 'stone-button-primary text-white'
                      : 'stone-button text-[#FDE68A]'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Bulk Salvage ({profile.hubStash.length})
                </button>
                <button
                  type="button"
                  onClick={() => setForgeMode('recipes')}
                  className={`min-h-[36px] px-2.5 text-xs font-bold cursor-pointer ${
                    forgeMode === 'recipes'
                      ? 'stone-button-primary text-white'
                      : 'stone-button text-[#9B95B0]'
                  }`}
                >
                  Hybrids
                </button>
              </div>
              <button
                type="button"
                disabled={shards < 160}
                onClick={handleForgeMysteryRelic}
                className={`flex min-h-[36px] items-center gap-1.5 px-2.5 text-[11px] font-extrabold cursor-pointer ${
                  shards >= 160
                    ? 'stone-button-primary text-white'
                    : 'stone-button text-[#A39AB8] opacity-50'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FEF08A]" />
                Mystery (160)
              </button>
            </div>

            {forgeFeedback && (
              <div className="relative z-10 shrink-0 rounded-xl bg-[#0F1F18]/92 px-3 py-1.5 text-xs font-bold text-[#4ADE80]">
                {forgeFeedback}
              </div>
            )}

            {forgeMode === 'smithy' && (
              <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
                {/* Active Anvil Target */}
                <div className="flex shrink-0 flex-col gap-2">
                  {forgeTarget &&
                    (() => {
                      const def = ITEM_DEF_MAP[forgeTarget.item.itemId];
                      const rMeta = RARITY_META[forgeTarget.item.rarity];
                      const curIdx = RARITY_ORDER.indexOf(forgeTarget.item.rarity);
                      const canUpgrade = curIdx >= 0 && curIdx < RARITY_ORDER.length - 1;
                      const upgCost = UPGRADE_COST[forgeTarget.item.rarity];
                      const nextRarity = canUpgrade ? RARITY_ORDER[curIdx + 1] : null;
                      const targetLv = getItemLevel(forgeTarget.item);
                      const targetOverLevel = targetLv > profile.overallLevel;
                      const canInfuseLv = targetLv < profile.overallLevel;
                      const infuseNextLv = Math.min(profile.overallLevel, targetLv + 1);
                      const infuseInfo = getInfuseItemLevelCost(forgeTarget.item, infuseNextLv);
                      if (!def) return null;
                      return (
                        <div
                          className="stone-card flex flex-col gap-2.5 p-3"
                          style={{
                            background: `radial-gradient(ellipse at 12% 10%, ${rMeta.color}1C, rgba(14,12,24,0.95) 68%)`,
                          }}
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className="relic-medallion flex h-13 w-13 shrink-0 items-center justify-center"
                              style={{
                                background: `radial-gradient(circle, ${rMeta.color}2E 0%, rgba(11,9,20,0.92) 74%)`,
                              }}
                            >
                              <GothicItemIcon def={def} size={42} auraColor={rMeta.color} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <div
                                  className="font-display truncate text-sm font-bold"
                                  style={{ color: rMeta.color }}
                                >
                                  {def.displayName}
                                </div>
                                {targetOverLevel && (
                                  <span className="shrink-0 rounded bg-[#F59E0B]/20 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#FDE68A]">
                                    Req Lv {targetLv}
                                  </span>
                                )}
                              </div>
                              <div className="font-mono-num text-[10px] text-[#9B95B0]">
                                {forgeTarget.item.rarity} · T{forgeTarget.item.tier} · iLv {targetLv} ·{' '}
                                {forgeTarget.loc}
                              </div>
                            </div>
                          </div>

                          <div className="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-white/10 bg-[#0B0914] p-2 text-[11px]">
                            {forgeTarget.item.affixes.length === 0 ? (
                              <p className="text-[#C4B5E0]">
                                Uninscribed Relic — Tap Reforge to roll a fresh stat affix, or Imbue rarity to unlock additional affix slots.
                              </p>
                            ) : (
                              <>
                                <div className="mb-1 flex items-center justify-between text-[9px] text-[#9C95B4]">
                                  <span>
                                    {forgeTarget.item.affixes.length > 1
                                      ? 'Tap an affix to Seal (Lock 1 during Reforge)'
                                      : 'Single-Affix Relic · Reforge to reroll or Imbue for more slots'}
                                  </span>
                                  <span className="font-mono-num text-[#F59E0B]">
                                    Reforges: {profile.totalReforges ?? 0}
                                  </span>
                                </div>
                                {forgeTarget.item.affixes.map((af) => {
                                  const canSeal = forgeTarget.item.affixes.length > 1;
                                  const isLocked = canSeal && lockedAffixId === af.id;
                                  return (
                                    <button
                                      key={af.id}
                                      type="button"
                                      disabled={!canSeal}
                                      onClick={() => {
                                        if (!canSeal) return;
                                        setLockedAffixId((prev) => (prev === af.id ? null : af.id));
                                      }}
                                      className={`flex w-full items-center justify-between rounded px-1.5 py-0.5 font-mono-num text-left transition-colors ${
                                        canSeal ? 'cursor-pointer' : 'cursor-default'
                                      } ${
                                        isLocked
                                          ? 'bg-[#F59E0B]/18 text-[#FDE68A]'
                                          : canSeal
                                            ? 'hover:bg-white/[0.04]'
                                            : ''
                                      }`}
                                    >
                                      <span className="flex items-center gap-1.5 text-[#D6CEEA]">
                                        {isLocked ? (
                                          <Lock className="h-3 w-3 shrink-0 text-[#F59E0B]" />
                                        ) : (
                                          <Unlock className="h-3 w-3 shrink-0 text-[#6F668A]" />
                                        )}
                                        <span>{af.label}</span>
                                      </span>
                                      <span
                                        className={`font-bold ${isLocked ? 'text-[#FDE68A]' : 'text-[#4ADE80]'}`}
                                      >
                                        +{af.value}
                                        {af.isPercent ? '%' : ''}
                                      </span>
                                    </button>
                                  );
                                })}
                              </>
                            )}
                            {forgeTarget.item.mythicPowerId && (
                              <div className="mt-1 border-t border-white/10 pt-1 text-[10px] text-[#FF4D94]">
                                <strong>{MYTHIC_POWERS[forgeTarget.item.mythicPowerId].name}</strong>
                              </div>
                            )}
                          </div>

                          {(() => {
                            const canSeal = forgeTarget.item.affixes.length > 1;
                            const hasLock =
                              canSeal &&
                              forgeTarget.item.affixes.some((a) => a.id === lockedAffixId);
                            const reforgeCost = getReforgeShardCost(
                              forgeTarget.item.rarity,
                              hasLock,
                            );
                            const canReforge = shards >= reforgeCost;
                            return (
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  disabled={!canReforge}
                                  onClick={handleRerollAffixes}
                                  className={`flex min-h-[42px] items-center justify-center gap-1.5 text-xs font-bold cursor-pointer ${
                                    canReforge
                                      ? 'stone-button-acid text-white'
                                      : 'stone-button text-[#A39AB8] opacity-50'
                                  }`}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  {hasLock
                                    ? `Sealed Reforge (${reforgeCost})`
                                    : `Reforge (${reforgeCost})`}
                                </button>

                                <button
                                  type="button"
                                  disabled={!canUpgrade || upgCost <= 0 || shards < upgCost}
                                  onClick={handleUpgradeRarity}
                                  className={`flex min-h-[42px] items-center justify-center gap-1.5 text-xs font-bold cursor-pointer ${
                                    canUpgrade && upgCost > 0 && shards >= upgCost
                                      ? 'stone-button-primary text-white'
                                      : 'stone-button text-[#A39AB8] opacity-50'
                                  }`}
                                >
                                  <ArrowUpCircle className="h-3.5 w-3.5" />
                                  {nextRarity ? `Imbue → ${nextRarity} (${upgCost})` : 'Peak Mythic'}
                                </button>
                              </div>
                            );
                          })()}

                          {/* Infuse Item Level Shard Sink (Raises iLv toward Character Level & scales affixes) */}
                          <button
                            type="button"
                            disabled={!canInfuseLv || infuseInfo.cost <= 0 || shards < infuseInfo.cost}
                            onClick={handleInfuseItemLevel}
                            className={`flex min-h-[40px] w-full items-center justify-center gap-1.5 text-xs font-bold cursor-pointer ${
                              canInfuseLv && infuseInfo.cost > 0 && shards >= infuseInfo.cost
                                ? 'stone-button-primary text-white'
                                : 'stone-button text-[#A39AB8] opacity-55'
                            }`}
                          >
                            <Zap className="h-3.5 w-3.5 text-[#38BDF8]" />
                            {canInfuseLv
                              ? `Infuse iLv ${targetLv} → ${infuseNextLv} (${infuseInfo.cost} Shards · Cap Lv ${profile.overallLevel})`
                              : `At Character Cap · iLv ${targetLv} / Lv ${profile.overallLevel}`}
                          </button>

                          {/* Individual Relic Salvage (atomic Stash commit, equipped loadout protected) */}
                          {(() => {
                            const sv = computeSalvageValue(forgeTarget.item);
                            const canSalvage = forgeTarget.loc === 'Stash';
                            return (
                              <button
                                type="button"
                                disabled={!canSalvage}
                                onClick={handleSalvageSingleForgeItem}
                                className={`flex min-h-[40px] w-full items-center justify-center gap-1.5 text-xs font-bold cursor-pointer ${
                                  canSalvage
                                    ? 'stone-button text-[#FDA4AF]'
                                    : 'stone-button text-[#8E86A8] opacity-55'
                                }`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {canSalvage
                                  ? `Salvage Relic (+${sv.xp} XP · +${sv.shards} Shards)`
                                  : 'Equipped · Unequip in Satchel to Salvage'}
                              </button>
                            );
                          })()}
                        </div>
                      );
                    })()}
                </div>

                {/* Relic Selector List */}
                <div className="stone-card flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-2.5">
                  <h3 className="shrink-0 font-display text-xs font-bold tracking-wider text-spectral">
                    SELECT RELIC TO REFORGE ({allItems.length})
                  </h3>
                  <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-y-auto pr-0.5">
                    {allItems.map(({ item, loc }) => {
                      const def = ITEM_DEF_MAP[item.itemId];
                      if (!def) return null;
                      const rMeta = RARITY_META[item.rarity];
                      const selected = forgeTarget?.item.instanceId === item.instanceId;
                      return (
                        <button
                          key={item.instanceId}
                          type="button"
                          onClick={() => {
                            setForgeSelectedId(item.instanceId);
                            setLockedAffixId(null);
                            setForgeFeedback(null);
                          }}
                          className="iron-grid-cell flex items-center gap-2.5 p-2 text-left cursor-pointer"
                          style={{
                            background: selected
                              ? `radial-gradient(ellipse at 0% 50%, ${rMeta.color}2A, rgba(22, 18, 36, 0.96) 76%)`
                              : `radial-gradient(ellipse at 0% 50%, ${rMeta.color}10, rgba(15, 13, 24, 0.88) 72%)`,
                          }}
                        >
                          <GothicItemIcon def={def} size={36} auraColor={rMeta.color} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <div
                                className="truncate text-xs font-bold"
                                style={{ color: rMeta.color }}
                              >
                                {def.displayName}
                              </div>
                              {getItemLevel(item) > profile.overallLevel && (
                                <span className="shrink-0 rounded bg-[#F59E0B]/20 px-1 py-0.5 font-mono-num text-[8px] font-extrabold text-[#FDE68A]">
                                  Req Lv {getItemLevel(item)}
                                </span>
                              )}
                            </div>
                            <div className="font-mono-num text-[10px] text-[#9B95B0]">
                              {item.rarity} · T{item.tier} · iLv {getItemLevel(item)} · {loc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {forgeMode === 'bulk' && (
              <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
                {/* Quick Tier Preset Row */}
                <div className="stone-card flex shrink-0 flex-wrap items-center justify-between gap-1.5 p-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => selectBulkByMaxRarity('Common')}
                      className="stone-button min-h-[34px] px-2.5 text-[11px] font-bold text-[#CBD5E1] cursor-pointer"
                    >
                      All Common
                    </button>
                    <button
                      type="button"
                      onClick={() => selectBulkByMaxRarity('Uncommon')}
                      className="stone-button min-h-[34px] px-2.5 text-[11px] font-bold text-[#4ADE80] cursor-pointer"
                    >
                      ≤ Uncommon
                    </button>
                    <button
                      type="button"
                      onClick={() => selectBulkByMaxRarity('Rare')}
                      className="stone-button min-h-[34px] px-2.5 text-[11px] font-bold text-[#38BDF8] cursor-pointer"
                    >
                      ≤ Rare
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkSelectedIds(new Set())}
                      className="stone-button min-h-[34px] px-2.5 text-[11px] font-bold text-[#9B95B0] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <span className="font-mono-num text-[10px] text-[#9B95B0]">
                    Unequipped Stash only · Equipped relics safe
                  </span>
                </div>

                {/* Stash Selection Grid */}
                <div className="stone-card min-h-0 flex-1 overflow-y-auto p-2.5">
                  {profile.hubStash.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[#9B95B0]">
                      Sanctuary Stash is empty. Extract Vault Chests to gather relics for salvaging.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-1.5">
                      {profile.hubStash.map((item) => {
                        const def = ITEM_DEF_MAP[item.itemId];
                        if (!def) return null;
                        const rMeta = RARITY_META[item.rarity];
                        const val = computeSalvageValue(item);
                        const checked = bulkSelectedIds.has(item.instanceId);
                        return (
                          <button
                            key={item.instanceId}
                            type="button"
                            onClick={() => toggleBulkItem(item.instanceId)}
                            className="iron-grid-cell flex items-center gap-2.5 p-2 text-left cursor-pointer"
                            style={{
                              background: checked
                                ? 'rgba(225, 29, 72, 0.22)'
                                : `radial-gradient(ellipse at 0% 50%, ${rMeta.color}10, rgba(15, 13, 24, 0.88) 72%)`,
                            }}
                          >
                            <div
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${
                                checked
                                  ? 'bg-[#E11D48] text-white'
                                  : 'bg-[#090712] text-transparent'
                              }`}
                            >
                              ✓
                            </div>
                            <GothicItemIcon def={def} size={34} auraColor={rMeta.color} />
                            <div className="min-w-0 flex-1">
                              <div
                                className="truncate text-xs font-bold"
                                style={{ color: rMeta.color }}
                              >
                                {def.displayName}
                              </div>
                              <div className="font-mono-num text-[10px] text-[#9B95B0]">
                                {item.rarity} T{item.tier} · +{val.xp} XP · +{val.shards} Shards
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Atomic Bulk Salvage Action Bar */}
                <div className="stone-card flex shrink-0 items-center justify-between gap-2 px-3 py-2">
                  <div className="font-mono-num text-xs">
                    <span className="font-bold text-white">{bulkSummary.count} Selected</span>
                    {bulkSummary.count > 0 && (
                      <span className="ml-2 text-[#4ADE80]">
                        +{bulkSummary.xp} XP ·{' '}
                        <strong className="text-[#F59E0B]">+{bulkSummary.shards} Shards</strong>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={bulkSummary.count === 0}
                    onClick={handleExecuteBulkSalvage}
                    className={`flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs font-extrabold cursor-pointer ${
                      bulkSummary.count > 0
                        ? 'stone-button-crimson text-white'
                        : 'stone-button text-[#7E7494] opacity-50'
                    }`}
                  >
                    <Trash2 className="h-4 w-4" />
                    Salvage {bulkSummary.count > 0 ? bulkSummary.count : 'Selected'}
                  </button>
                </div>
              </div>
            )}

            {forgeMode === 'recipes' && (
              <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-0.5">
                {HYBRID_RECIPES.map((recipe) => {
                  const defA = ITEM_DEF_MAP[recipe.ingredientA];
                  const defB = ITEM_DEF_MAP[recipe.ingredientB];
                  const defRes = ITEM_DEF_MAP[recipe.resultId];
                  if (!defA || !defB || !defRes) return null;
                  const isOpen = expandedForgeRecipeId === recipe.resultId;
                  return (
                    <div
                      key={recipe.resultId}
                      className="stone-card flex flex-col p-3"
                      style={{
                        background: isOpen
                          ? 'radial-gradient(ellipse at 20% 0%, rgba(192, 132, 252, 0.14), rgba(14,12,24,0.95) 70%)'
                          : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedForgeRecipeId((prev) =>
                              prev === recipe.resultId ? null : recipe.resultId,
                            )
                          }
                          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                        >
                          <div className="flex shrink-0 items-center gap-1">
                            <GothicItemIcon def={defA} size={30} auraColor="#94A3B8" />
                            <span className="font-mono-num text-[11px] font-bold text-[#C084FC]">+</span>
                            <GothicItemIcon def={defB} size={30} auraColor="#94A3B8" />
                            <span className="font-mono-num text-[11px] font-bold text-[#F59E0B]">→</span>
                            <GothicItemIcon def={defRes} size={34} auraColor="#C084FC" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-display text-xs font-bold text-[#F3E8FF]">
                              {defRes.displayName}
                            </div>
                            <div className="truncate text-[10px] text-[#9B95B0]">
                              {defA.displayName} + {defB.displayName}
                            </div>
                          </div>
                          <span className="shrink-0 text-[#9B95B0]">
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4 text-[#C084FC]" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('pack')}
                          className="stone-button min-h-[34px] shrink-0 px-2.5 text-[10px] font-bold text-[#E9D5FF] cursor-pointer"
                        >
                          Satchel
                        </button>
                      </div>

                      {isOpen && (
                        <RecipeBlueprintDetails
                          itemId={recipe.resultId}
                          characterLevel={profile.overallLevel}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* BESTIARY GRIMOIRE + OVERALL LEVEL + ARCHIVE ACHIEVEMENTS + TACTICAL UNLOCKS */}
        {activeTab === 'lexicon' && (
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
            {/* Overall Bestiary Level (Lv 1–25) & Permanent Passive Perk Banner */}
            <div className="stone-card flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-[200px] flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-display font-extrabold text-[#E879F9]">
                    BESTIARY LV {bestiaryProgress.level}/{BESTIARY_MAX_LEVEL}
                  </span>
                  <span className="font-mono-num text-[10px] text-[#B8AED6]">
                    {bestiaryProgress.level >= BESTIARY_MAX_LEVEL
                      ? 'MAX MASTERY'
                      : `${bestiaryProgress.currentLevelXp.toLocaleString()} / ${bestiaryProgress.nextLevelXp.toLocaleString()} XP`}
                  </span>
                  <span className="font-mono-num text-[10px] text-[#4ADE80]">
                    +{bestiaryProgress.critChance.toFixed(1)}% Crit · +{bestiaryProgress.maxHpPct}% HP · +{bestiaryProgress.bossDamagePct}% Boss DMG · +{bestiaryProgress.relicLuckPct}% Luck
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/55">
                  <div
                    className="h-full bg-gradient-to-r from-[#A855F7] via-[#E879F9] to-[#FBBF24]"
                    style={{
                      width: `${
                        bestiaryProgress.level >= BESTIARY_MAX_LEVEL
                          ? 100
                          : Math.min(
                              100,
                              Math.round(
                                (bestiaryProgress.currentLevelXp /
                                  Math.max(1, bestiaryProgress.nextLevelXp)) *
                                  100,
                              ),
                            )
                      }%`,
                    }}
                  />
                </div>
              </div>

              {bestiaryProgress.unclaimedLevels.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const nextLv = bestiaryProgress.unclaimedLevels[0];
                    handleClaim('bestiary_level', String(nextLv), getBestiaryLevelReward(nextLv));
                  }}
                  className="stone-button-acid flex min-h-[36px] shrink-0 items-center gap-1.5 px-2.5 text-[11px] font-extrabold text-white cursor-pointer"
                >
                  <Gift className="h-3.5 w-3.5" />
                  Claim Lv {bestiaryProgress.unclaimedLevels[0]}
                </button>
              )}
            </div>

            {/* Sub-Tabs: Foes | Achievements | Tactical Unlocks */}
            <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setLexiconSubTab('folios')}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  lexiconSubTab === 'folios'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                <span>Foes ({ALL_ENEMIES.length})</span>
                {unclaimedFoeRewardsCount > 0 && (
                  <span className="rounded-full bg-[#4ADE80] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#050408]">
                    +{unclaimedFoeRewardsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLexiconSubTab('achievements')}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  lexiconSubTab === 'achievements'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                <Award className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Achievements</span>
                {unclaimedAchievementsCount > 0 && (
                  <span className="rounded-full bg-[#4ADE80] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#050408]">
                    +{unclaimedAchievementsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLexiconSubTab('tactical')}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  lexiconSubTab === 'tactical'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                <Trophy className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span>Tactical</span>
                {unclaimedTacticalCount > 0 && (
                  <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#050408]">
                    +{unclaimedTacticalCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLexiconSubTab('echoes')}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                  lexiconSubTab === 'echoes'
                    ? 'gothic-ribbon-tab-active text-white'
                    : 'gothic-ribbon-tab text-[#9C95B4]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C084FC]" />
                <span>
                  Echoes ({countUnlockedGlitchEchoes(profile)}/{GLITCH_ECHO_FRAGMENTS.length})
                </span>
              </button>
            </div>

            {claimBanner && (
              <div className="shrink-0 rounded-xl bg-[#0F1F18]/92 px-3 py-1.5 text-xs font-bold text-[#4ADE80]">
                {claimBanner}
              </div>
            )}

            {lexiconSubTab === 'folios' ? (
              <>
                {unclaimedFoeRewardsCount > 0 && (
                  <div className="flex shrink-0 items-center justify-between gap-2 rounded-xl bg-[#11221A]/90 px-3 py-1.5">
                    <span className="text-[11px] font-semibold text-[#D6CEEA]">
                      <strong className="text-[#4ADE80]">{unclaimedFoeRewardsCount}</strong> foe milestone & level reward{unclaimedFoeRewardsCount === 1 ? '' : 's'} ready
                    </span>
                    <button
                      type="button"
                      onClick={() => handleClaimAll('foes')}
                      className="stone-button-acid flex min-h-[34px] shrink-0 items-center gap-1.5 px-3 text-[11px] font-extrabold text-white cursor-pointer"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      Claim All ({unclaimedFoeRewardsCount})
                    </button>
                  </div>
                )}

                <div
                  className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden border-[2.5px] border-[#09090D] shadow-[4px_4px_0_#09090D]"
                  style={{
                    backgroundImage: `url(${lexiconBookUrl})`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                  }}
                >
                  <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto px-7 py-6">
                    <div className="flex flex-col items-center justify-between border-b-2 border-[#241911]/25 pb-3">
                      <div className="flex w-full items-start justify-between gap-2">
                        <div>
                          <div className="font-mono-num text-[10px] font-extrabold uppercase tracking-widest parchment-muted">
                            FOLIO {lexiconIdx + 1} / {ALL_ENEMIES.length}
                          </div>
                          <h3 className="font-display text-base font-extrabold leading-tight parchment-ink">
                            {currentEnemy.name}
                          </h3>
                        </div>
                        <div className="crimson-threat-shield flex flex-col items-center justify-center px-2 py-1 text-center text-white shadow-lg">
                          <span className="text-[7px] font-extrabold uppercase tracking-wider text-[#FECDD3]">
                            THREAT
                          </span>
                          <span className="font-display text-xs font-black leading-none">
                            {currentThreatLevel}
                          </span>
                        </div>
                      </div>

                      <div className="my-2 flex h-24 w-24 items-center justify-center rounded-full bg-[#14101F]/92 p-2 shadow-inner sm:h-36 sm:w-36">
                        {currentEnemyThumb ? (
                          <img
                            src={currentEnemyThumb}
                            alt={currentEnemy.name}
                            className="h-full w-full object-contain drop-shadow-lg"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="font-display text-lg font-extrabold text-[#C084FC]">
                            {currentEnemy.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="flex w-full items-center justify-between font-mono-num text-[11px] font-bold parchment-muted">
                        <span>
                          {currentEnemy.isMonsterBoss
                            ? 'ENCORE BOSS'
                            : currentEnemy.isMiniBoss
                              ? 'MINI-BOSS'
                              : currentEnemy.isBoss
                                ? 'MAIN BOSS'
                                : currentEnemy.aiStyle.toUpperCase()}
                        </span>
                        <span>{currentEnemy.track.toUpperCase()}</span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-2 sm:pl-1">
                      <div>
                        <div className="font-display text-[11px] font-extrabold uppercase tracking-widest parchment-muted">
                          ARCHIVE NOTES
                        </div>
                        <p className="mt-0.5 font-serif text-xs leading-relaxed parchment-ink">
                          {currentEnemy.lore}
                        </p>
                      </div>

                      <div className="grid grid-cols-4 gap-1 border-y border-black/15 py-1.5 font-mono-num text-[11px] parchment-ink">
                        <div>
                          <span className="parchment-muted">HP</span> <strong>{currentEnemy.baseHp}</strong>
                        </div>
                        <div>
                          <span className="parchment-muted">DMG</span> <strong>{currentEnemy.baseDamage}</strong>
                        </div>
                        <div>
                          <span className="parchment-muted">XP</span> <strong>+{currentEnemy.xpValue}</strong>
                        </div>
                        <div>
                          <span className="parchment-muted">SLAIN</span>{' '}
                          <strong className="text-[#7C1D1D]">{currentEnemyKills}</strong>
                        </div>
                      </div>

                      {/* Claimable Per-Foe Kill Mastery Milestones */}
                      <div className="space-y-1.5">
                        <div className="font-display text-[10px] font-extrabold uppercase tracking-widest parchment-muted">
                          KILL MASTERY REWARDS
                        </div>
                        {currentEnemyMilestones.map((m) => {
                          const isDone = currentEnemyKills >= m.targetKills;
                          const isClaimed = claimedBestiary.has(m.id);
                          const pct = Math.min(100, Math.round((currentEnemyKills / m.targetKills) * 100));
                          return (
                            <div
                              key={m.id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-[#191224]/90 px-2.5 py-1.5 text-white"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between text-[11px] font-bold">
                                  <span className="truncate">{m.title}</span>
                                  <span className="font-mono-num text-[10px] text-[#FBBF24]">
                                    {Math.min(m.targetKills, currentEnemyKills)}/{m.targetKills}
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#A855F7] to-[#4ADE80]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <div className="mt-0.5 font-mono-num text-[9px] text-[#D6CEEA]">
                                  {m.reward.summary}
                                </div>
                              </div>
                              {isClaimed ? (
                                <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[10px] font-bold text-[#4ADE80]">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Claimed
                                </span>
                              ) : isDone ? (
                                <button
                                  type="button"
                                  onClick={() => handleClaim('bestiary', m.id, m.reward)}
                                  className="stone-button-acid min-h-[34px] shrink-0 px-2.5 text-[10px] font-extrabold text-white cursor-pointer"
                                >
                                  Claim
                                </button>
                              ) : (
                                <span className="shrink-0 font-mono-num text-[10px] text-[#9B95B0]">
                                  Locked
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setLexiconIdx((i) => (i - 1 + ALL_ENEMIES.length) % ALL_ENEMIES.length)
                          }
                          className="stone-button flex min-h-[38px] flex-1 items-center justify-center gap-1 text-xs font-bold text-[#F3EFFF] cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Prev
                        </button>
                        <button
                          type="button"
                          onClick={() => setLexiconIdx((i) => (i + 1) % ALL_ENEMIES.length)}
                          className="stone-button flex min-h-[38px] flex-1 items-center justify-center gap-1 text-xs font-bold text-[#F3EFFF] cursor-pointer"
                        >
                          Next
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compact Single-Row Horizontal Foe Strip */}
                <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5">
                  {ALL_ENEMIES.map((e, idx) => {
                    const selected = idx === lexiconIdx;
                    const kills = profile.lexiconKills[e.archetype] ?? 0;
                    const hasClaimable = getEnemyBestiaryMilestones(e.archetype).some(
                      (m) => kills >= m.targetKills && !claimedBestiary.has(m.id),
                    );
                    return (
                      <button
                        key={e.archetype}
                        type="button"
                        onClick={() => setLexiconIdx(idx)}
                        className="iron-grid-cell relative flex min-h-[40px] shrink-0 items-center gap-1.5 px-2 py-1 text-left text-[11px] cursor-pointer"
                        style={{
                          background: hasClaimable
                            ? 'radial-gradient(ellipse at 0% 50%, rgba(74, 222, 128, 0.2), rgba(16, 20, 26, 0.94) 75%)'
                            : selected
                              ? 'rgba(38, 24, 62, 0.95)'
                              : e.isBoss
                                ? 'radial-gradient(ellipse at 0% 50%, rgba(168, 85, 247, 0.14), rgba(16, 13, 26, 0.92) 75%)'
                                : undefined,
                        }}
                      >
                        <BestiaryFoeThumb
                          unitKey={e.archetype}
                          name={e.name}
                          className="h-6 w-6 shrink-0 object-contain"
                        />
                        <span className="max-w-[92px] truncate font-bold text-[#F3EFFF]">
                          {e.name}
                        </span>
                        {hasClaimable && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#4ADE80]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : lexiconSubTab === 'echoes' ? (
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <div className="mb-2 rounded-xl border border-[#A855F7]/30 bg-[#120A1E]/92 px-3 py-2 text-[11px] text-[#D6CEEA]">
                  <div className="vhs-osd-font text-[10px] font-extrabold tracking-wider text-[#C084FC]">
                    HIDDEN GLITCH-ECHOES // ACT I SECRET STATIC ARCHIVE
                  </div>
                  <p className="mt-0.5 text-[#A9A0C4]">
                    Corrupted VHS bleed-throughs recovered from deep tape clears. Decode them to piece together what broke—and why nobody else can see Lilbot.
                  </p>
                </div>
                <div className="space-y-2">
                  {GLITCH_ECHO_FRAGMENTS.map((echo) => {
                    const unlocked = echo.checkUnlocked(profile);
                    return (
                      <div
                        key={echo.id}
                        className={`stone-card p-3 ${unlocked ? '' : 'opacity-75'}`}
                        style={{
                          borderLeft: `4px solid ${unlocked ? '#C084FC' : '#475569'}`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="vhs-osd-font text-[10px] font-extrabold tracking-wider text-[#C084FC]">
                            {echo.code}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#9C95B4]">
                            {echo.tapeSource}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          {!unlocked && <Lock className="h-3.5 w-3.5 text-[#94A3B8]" />}
                          <h4 className="font-display text-sm font-bold text-[#F5ECFF]">
                            {unlocked ? echo.title : 'ENCRYPTED STATIC FRAGMENT'}
                          </h4>
                        </div>
                        {unlocked ? (
                          <p className="mt-1.5 rounded-lg border border-white/[0.06] bg-black/45 p-2 font-mono text-[11px] leading-relaxed text-[#E2D9F3]">
                            {echo.transcript}
                          </p>
                        ) : (
                          <p className="mt-1 text-[11px] text-[#94A3B8]">
                            Unlock: <strong className="text-[#CBD5E1]">{echo.unlockHint}</strong>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : lexiconSubTab === 'achievements' ? (
              /* ARCHIVE ACHIEVEMENTS VIEW (Per-Skill Kill Ladders + Crits + Bosses + Extractions + Claim All) */
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
                <div className="flex shrink-0 items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {(
                      [
                        'All',
                        'Skill Mastery',
                        'Combat & Crits',
                        'Boss Feats',
                        'Extraction',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAchievementCategory(cat)}
                        className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-[11px] font-display font-bold cursor-pointer ${
                          achievementCategory === cat
                            ? 'gothic-ribbon-tab-active text-white'
                            : 'gothic-ribbon-tab text-[#9C95B4]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  {unclaimedAchievementsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClaimAll('achievements')}
                      className="stone-button-acid flex min-h-[34px] shrink-0 items-center gap-1 px-2.5 text-[11px] font-extrabold text-white cursor-pointer"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      Claim All ({unclaimedAchievementsCount})
                    </button>
                  )}
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-0.5">
                  {filteredAchievements.map((ach) => {
                    const current = ach.getCurrent(profile);
                    const target = ach.target;
                    const done = current >= target;
                    const claimed = claimedAchievements.has(ach.id);
                    const pct = Math.min(
                      100,
                      Math.round((current / Math.max(1, target)) * 100),
                    );
                    const skillMeta = ach.skillId ? CORE_SKILLS[ach.skillId] : null;
                    return (
                      <div
                        key={ach.id}
                        className="stone-card flex flex-col justify-between gap-2 p-3"
                        style={{
                          background: claimed
                            ? 'radial-gradient(ellipse at 0% 0%, rgba(74,222,128,0.12), rgba(14,12,24,0.94) 72%)'
                            : done
                              ? 'radial-gradient(ellipse at 0% 0%, rgba(251,191,36,0.16), rgba(16,14,24,0.95) 72%)'
                              : undefined,
                        }}
                      >
                        <div className="flex items-start gap-2.5">
                          {ach.skillId && skillMeta && (
                            <SkillSpriteIcon
                              spriteKey={ach.skillId}
                              size={36}
                              ringColor={done ? '#4ADE80' : skillMeta.color}
                              active={done}
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-display text-xs font-bold text-[#F3EFFF]">
                                {ach.title}
                              </span>
                              <span className="shrink-0 font-mono-num text-[10px] font-bold text-[#FBBF24]">
                                {Math.min(target, current).toLocaleString()}/
                                {target.toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#B8AED6]">{ach.detail}</p>
                            {renderRewardUnlockPreview(ach.reward, claimed)}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/55">
                            <div
                              className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#38BDF8] to-[#4ADE80]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num text-[10px] font-semibold text-[#C084FC]">
                              {ach.reward.summary}
                            </span>
                            {claimed ? (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[10px] font-bold text-[#4ADE80]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Claimed
                              </span>
                            ) : done ? (
                              <button
                                type="button"
                                onClick={() => handleClaim('achievement', ach.id, ach.reward)}
                                className="stone-button-acid flex min-h-[34px] shrink-0 items-center gap-1 px-2.5 text-[10px] font-extrabold text-white cursor-pointer"
                              >
                                <Gift className="h-3 w-3" />
                                Claim
                              </button>
                            ) : (
                              <span className="shrink-0 font-mono-num text-[10px] text-[#7E7494]">
                                Tier {ach.tier}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* TACTICAL MASTERY UNLOCKS VIEW (Strict Gating + Plain-English Ability Effects + Claim All) */
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
                {unclaimedTacticalCount > 0 && (
                  <div className="flex shrink-0 items-center justify-between gap-2 rounded-xl bg-[#11221A]/90 px-3 py-1.5">
                    <span className="text-[11px] font-semibold text-[#D6CEEA]">
                      <strong className="text-[#4ADE80]">{unclaimedTacticalCount}</strong> tactical unlock{unclaimedTacticalCount === 1 ? '' : 's'} ready to claim
                    </span>
                    <button
                      type="button"
                      onClick={() => handleClaimAll('tactical')}
                      className="stone-button-acid flex min-h-[34px] shrink-0 items-center gap-1.5 px-3 text-[11px] font-extrabold text-white cursor-pointer"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      Claim All ({unclaimedTacticalCount})
                    </button>
                  </div>
                )}

                {/* Unlocked Combat Abilities — Clear Description & Unlock Requirement */}
                <div className="stone-card shrink-0 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 font-display text-[11px] font-bold text-[#38BDF8]">
                      <Zap className="h-3.5 w-3.5" />
                      Combat Abilities ({activeTacticalAbilitiesCount}/{Object.keys(TACTICAL_ABILITIES).length} Active)
                    </span>
                    <span className="text-[10px] text-[#9B95B0]">Inactive until unlocked & claimed</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {Object.values(TACTICAL_ABILITIES).map((ab) => {
                      const unlocked = isTacticalAbilityUnlocked(profile, ab.id);
                      return (
                        <div
                          key={ab.id}
                          className="rounded-xl px-2.5 py-2 text-[11px]"
                          style={{
                            opacity: unlocked ? 1 : 0.78,
                            background: unlocked
                              ? `radial-gradient(ellipse at 0% 50%, ${ab.accent}20, rgba(18,16,32,0.94) 75%)`
                              : 'rgba(9,7,16,0.78)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-display text-xs font-bold"
                              style={{ color: unlocked ? ab.accent : '#C7C1DC' }}
                            >
                              {ab.title}
                            </span>
                            {unlocked ? (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[10px] font-bold text-[#4ADE80]">
                                <ShieldCheck className="h-3.5 w-3.5" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[10px] font-bold text-[#9B95B0]">
                                <Lock className="h-3 w-3" /> Locked
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono-num text-[10px] text-[#D8B4FE]">
                            {ab.triggerText}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-[#D6CEEA]">
                            {ab.description}
                          </p>
                          {!unlocked && (
                            <div className="mt-1 font-mono-num text-[10px] text-[#F59E0B]">
                              Unlock: {ab.unlockCondition}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Exclusive Weapons Ledger */}
                <div className="stone-card shrink-0 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 font-display text-[11px] font-bold text-[#F59E0B]">
                      <Gift className="h-3.5 w-3.5" />
                      Exclusive Weapons ({unlockedExclusiveWeaponsCount}/{UNLOCKABLE_REWARD_ITEMS.length})
                    </span>
                    <span className="text-[10px] text-[#9B95B0]">Locked out of loot until claimed</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {UNLOCKABLE_REWARD_ITEMS.map((def) => {
                      const unlocked = unlockedItemsSet.has(def.itemId);
                      return (
                        <div
                          key={def.itemId}
                          className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[10px]"
                          style={{
                            opacity: unlocked ? 1 : 0.6,
                            background: unlocked
                              ? `radial-gradient(ellipse at 0% 50%, ${def.accentHex}1C, rgba(18,16,32,0.92) 75%)`
                              : 'rgba(9,7,16,0.75)',
                          }}
                        >
                          <GothicItemIcon def={def} size={22} auraColor={def.accentHex} />
                          <span
                            className="truncate font-bold"
                            style={{ color: unlocked ? def.accentHex : '#9B95B0' }}
                          >
                            {def.displayName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tactical Mastery Task Cards */}
                <div className="grid grid-cols-1 gap-2">
                  {TACTICAL_MASTERY_TASKS.map((task) => {
                    const done = task.isComplete(profile);
                    const claimed = claimedBestiary.has(task.id);
                    const prog = task.progress(profile);
                    const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));
                    return (
                      <div
                        key={task.id}
                        className="stone-card flex flex-col justify-between gap-2 p-3"
                        style={{
                          background: claimed
                            ? 'radial-gradient(ellipse at 0% 0%, rgba(74, 222, 128, 0.12), rgba(14,12,24,0.94) 72%)'
                            : done
                              ? 'radial-gradient(ellipse at 0% 0%, rgba(251, 191, 36, 0.16), rgba(16,14,24,0.95) 72%)'
                              : undefined,
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-xs font-bold text-white">
                              {task.title}
                            </h4>
                            <span className="font-mono-num text-[10px] text-[#C084FC]">
                              {task.category}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#9B95B0]">{task.detail}</p>
                          {renderRewardUnlockPreview(task.reward, claimed)}
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between font-mono-num text-[10px]">
                            <span className="font-bold text-[#F59E0B]">{task.reward.summary}</span>
                            <span className="text-[#D6CEEA]">{prog.label}</span>
                          </div>
                          <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-[#07060C]">
                            <div
                              className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#C084FC] to-[#4ADE80]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex justify-end">
                            {claimed ? (
                              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] font-bold text-[#4ADE80]">
                                <CheckCircle2 className="h-4 w-4" />
                                Claimed
                              </span>
                            ) : done ? (
                              <button
                                type="button"
                                onClick={() => handleClaim('bestiary', task.id, task.reward)}
                                className="stone-button-acid flex min-h-[36px] items-center gap-1.5 px-3 text-xs font-extrabold text-white cursor-pointer"
                              >
                                <Gift className="h-3.5 w-3.5" />
                                Claim & Unlock
                              </button>
                            ) : (
                              <span className="font-mono-num text-[10px] text-[#7E7494]">
                                In Progress
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BOUNTIES SCROLL (Claimable Skill Points, Shards, Weapons, Abilities & Claim All) */}
        {activeTab === 'bounties' && (
          <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
            <div className="flex shrink-0 items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(['All', 'Archive 01', 'Archive 02', 'Glitchverse'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBountyCategory(cat)}
                    className={`min-h-[36px] shrink-0 px-2.5 text-[11px] font-bold cursor-pointer ${
                      bountyCategory === cat
                        ? 'stone-button-primary text-white'
                        : 'stone-button text-[#9B95B0]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {unclaimedBountiesCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleClaimAll('bounties')}
                  className="stone-button-acid flex min-h-[36px] shrink-0 items-center gap-1 px-2.5 text-[11px] font-extrabold text-white cursor-pointer"
                >
                  <Gift className="h-3.5 w-3.5" />
                  Claim All ({unclaimedBountiesCount})
                </button>
              )}
            </div>

            {claimBanner && (
              <div className="shrink-0 rounded-xl bg-[#0F1F18]/92 px-3 py-1.5 text-xs font-bold text-[#4ADE80]">
                {claimBanner}
              </div>
            )}

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
              {/* CROSS-TAPE CONNECTED QUESTS */}
              <div className="stone-card space-y-2 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-display text-xs font-bold text-[#38BDF8]">
                      <Compass className="h-3.5 w-3.5" />
                      CROSS-TAPE QUESTS ({CONNECTED_QUESTS.length})
                    </div>
                    <p className="text-[10px] text-[#9B95B0]">
                      Multi-broadcast story directives linking CH-01 &amp; CH-02 — claim SP, Shards &amp; collector skins.
                    </p>
                  </div>
                  {unclaimedConnectedQuestsCount > 0 && (
                    <span className="rounded-full bg-[#4ADE80] px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-[#050408]">
                      {unclaimedConnectedQuestsCount} Ready
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {CONNECTED_QUESTS.map((quest) => {
                    const prog = getQuestProgress(profile, quest);
                    const complete = isQuestComplete(profile, quest);
                    const claimed = claimedQuests.has(quest.id);
                    const overallPct = Math.round(prog.overallPct * 100);
                    const rewardSkinName = quest.rewardSkinId
                      ? allSkinsById[quest.rewardSkinId]?.name ?? quest.rewardSkinId
                      : null;
                    return (
                      <div
                        key={quest.id}
                        className="rounded-xl border border-white/[0.06] p-2.5"
                        style={{
                          background: claimed
                            ? 'radial-gradient(ellipse at 0% 50%, rgba(74, 222, 128, 0.12), rgba(11,9,20,0.92) 72%)'
                            : complete
                              ? 'radial-gradient(ellipse at 0% 50%, rgba(56, 189, 248, 0.18), rgba(14,12,24,0.95) 72%)'
                              : 'rgba(10, 8, 18, 0.85)',
                        }}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="font-display text-xs font-bold text-white">
                                {quest.title}
                              </h4>
                              {quest.involvedTapes.map((tId) => {
                                const tr = TRACK_CATALOG.find((t) => t.trackId === tId);
                                return (
                                  <span
                                    key={tId}
                                    className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-[#C4B5E0]"
                                  >
                                    {tr?.tapeCode ?? tId}
                                  </span>
                                );
                              })}
                            </div>
                            <p className="mt-0.5 text-[10px] text-[#9B95B0]">{quest.subtitle}</p>
                          </div>
                          <span className="shrink-0 font-mono-num text-[10px] font-bold text-[#38BDF8]">
                            {prog.completedSteps}/{prog.totalSteps} · {overallPct}%
                          </span>
                        </div>

                        <div className="mt-2 space-y-1.5">
                          {prog.steps.map((st) => {
                            const stepPct = Math.round(st.pct * 100);
                            return (
                              <div key={st.step.id} className="space-y-0.5">
                                <div className="flex items-center justify-between gap-2 text-[10px]">
                                  <span
                                    className={`truncate ${
                                      st.completed
                                        ? 'font-semibold text-[#4ADE80]'
                                        : 'text-[#D6CEEA]'
                                    }`}
                                  >
                                    {st.completed ? '✓ ' : '○ '}
                                    {st.step.label}
                                  </span>
                                  <span className="shrink-0 font-mono-num text-[9px] text-[#B8AED6]">
                                    {st.current}/{st.target}
                                  </span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-[#07060C]">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#38BDF8] to-[#4ADE80]"
                                    style={{ width: `${stepPct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                          <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10px] font-bold">
                            <span className="text-[#C084FC]">+{quest.rewardSp} SP</span>
                            <span className="text-[#6F668A]">·</span>
                            <span className="text-[#F59E0B]">+{quest.rewardShards} Shards</span>
                            {rewardSkinName && (
                              <>
                                <span className="text-[#6F668A]">·</span>
                                <span className="text-[#FDE68A]">Skin: {rewardSkinName}</span>
                              </>
                            )}
                          </div>
                          {claimed ? (
                            <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-bold text-[#4ADE80]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Claimed
                            </span>
                          ) : complete ? (
                            <button
                              type="button"
                              onClick={() => handleClaimConnectedQuest(quest)}
                              className="stone-button-acid flex min-h-[32px] items-center gap-1 px-2.5 text-[10px] font-extrabold text-white cursor-pointer"
                            >
                              <Gift className="h-3.5 w-3.5" />
                              Claim Quest
                            </button>
                          ) : (
                            <span className="font-mono-num text-[10px] text-[#7E7494]">
                              In Progress
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3 ROTATING / SHARD-REFRESHABLE BROADCAST CONTRACTS */}
              <div className="stone-card space-y-2 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-display text-xs font-bold text-[#F59E0B]">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Rotating Broadcast Contracts (3 Active)
                    </div>
                    <p className="text-[10px] text-[#9B95B0]">
                      Endless shard &amp; Bestiary XP contracts — refresh anytime for {ROTATING_BOUNTY_REFRESH_COST} Shards.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={shards < ROTATING_BOUNTY_REFRESH_COST}
                    onClick={handleRefreshRotatingBounties}
                    className={`flex min-h-[34px] shrink-0 items-center gap-1 px-2.5 text-[11px] font-extrabold cursor-pointer ${
                      shards >= ROTATING_BOUNTY_REFRESH_COST
                        ? 'stone-button-primary text-white'
                        : 'stone-button text-[#8E86A8] opacity-50'
                    }`}
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh ({ROTATING_BOUNTY_REFRESH_COST} Sh)
                  </button>
                </div>

                <div className="space-y-1.5">
                  {rotatingBounties.map((rb) => {
                    const prog = getRotatingBountyProgress(profile, rb);
                    return (
                      <div
                        key={rb.uid}
                        className="rounded-xl px-2.5 py-2"
                        style={{
                          background: rb.claimed
                            ? 'radial-gradient(ellipse at 0% 50%, rgba(74, 222, 128, 0.12), rgba(11,9,20,0.92) 72%)'
                            : prog.done
                              ? 'radial-gradient(ellipse at 0% 50%, rgba(251, 191, 36, 0.18), rgba(14,12,24,0.95) 72%)'
                              : 'rgba(10, 8, 18, 0.85)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-display text-xs font-bold text-white">
                                {rb.title}
                              </span>
                              <span className="shrink-0 font-mono-num text-[10px] text-[#D6CEEA]">
                                {prog.label}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-[#9B95B0]">{rb.detail}</p>
                            <div className="mt-1 flex items-center justify-between gap-2 font-mono-num text-[10px]">
                              <span className="font-bold text-[#F59E0B]">{rb.reward.summary}</span>
                              <span className="text-[#9C95B4]">{prog.pct}%</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#07060C]">
                              <div
                                className="h-full bg-gradient-to-r from-[#F59E0B] via-[#C084FC] to-[#4ADE80]"
                                style={{ width: `${prog.pct}%` }}
                              />
                            </div>
                          </div>
                          <div className="shrink-0">
                            {rb.claimed ? (
                              <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-bold text-[#4ADE80]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Claimed
                              </span>
                            ) : prog.done ? (
                              <button
                                type="button"
                                onClick={() => handleClaimRotatingBounty(rb)}
                                className="stone-button-acid flex min-h-[34px] items-center gap-1 px-2.5 text-[11px] font-extrabold text-white cursor-pointer"
                              >
                                <Gift className="h-3.5 w-3.5" />
                                Claim
                              </button>
                            ) : (
                              <span className="font-mono-num text-[10px] text-[#7E7494]">
                                Active
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {filteredBounties.map((b) => {
                const done = b.isComplete(profile);
                const claimed = claimedBounties.has(b.id);
                const prog = b.progress(profile);
                const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));
                return (
                  <div
                    key={b.id}
                    className="stone-card flex flex-col justify-between gap-2 p-3"
                    style={{
                      background: claimed
                        ? 'radial-gradient(ellipse at 0% 50%, rgba(74, 222, 128, 0.12), rgba(14,12,24,0.94) 72%)'
                        : done
                          ? 'radial-gradient(ellipse at 0% 50%, rgba(251, 191, 36, 0.16), rgba(16,14,24,0.95) 72%)'
                          : undefined,
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-xs font-bold text-white">
                          {b.title}
                        </h3>
                        <span className="font-mono-num text-[10px] text-[#C084FC]">
                          {b.category}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#9B95B0]">{b.detail}</p>
                      {renderRewardUnlockPreview(b.reward, claimed)}
                      <div className="mt-1.5 flex items-center justify-between gap-2 font-mono-num text-[10px]">
                        <span className="font-bold text-[#F59E0B]">{b.reward.summary}</span>
                        <span className="text-[#D6CEEA]">{prog.label}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#07060C]">
                        <div
                          className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#C084FC] to-[#4ADE80]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-end">
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold text-[#4ADE80]">
                          <CheckCircle2 className="h-4 w-4" />
                          Claimed
                        </span>
                      ) : done ? (
                        <button
                          type="button"
                          onClick={() => handleClaim('bounty', b.id, b.reward)}
                          className="stone-button-acid flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-extrabold text-white cursor-pointer"
                        >
                          <Gift className="h-4 w-4" />
                          Claim Reward
                        </button>
                      ) : (
                        <span className="font-mono-num text-[11px] font-semibold text-[#7E7494]">
                          {pct}%
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CRYPT TRACK PORTAL: TRACKS, PER-TRACK MASTERY & GOTHIC RISK CONTRACTS */}
        {activeTab === 'portal' &&
          (() => {
            const activeContracts = profile.activeRiskContracts ?? [];
            const contractMods = computeContractModifiers(activeContracts);
            const claimedMasterySet = new Set(profile.claimedTrackMasteryIds ?? []);
            return (
              <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 overflow-hidden">
                {/* Portal Mode Switcher: Archive Tracks vs Risk Contracts */}
                <div className="flex shrink-0 items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPortalSubTab('tracks')}
                      className={`min-h-[36px] px-3 text-xs font-bold cursor-pointer ${
                        portalSubTab === 'tracks'
                          ? 'stone-button-primary text-white'
                          : 'stone-button text-[#B8AED6]'
                      }`}
                    >
                      Tracks &amp; Mastery
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortalSubTab('contracts')}
                      className={`min-h-[36px] px-3 text-xs font-bold cursor-pointer ${
                        portalSubTab === 'contracts'
                          ? 'stone-button-crimson text-white'
                          : 'stone-button text-[#FDA4AF]'
                      }`}
                    >
                      Risk Contracts ({activeContracts.length}/5)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortalSubTab('season')}
                      className={`flex min-h-[36px] items-center gap-1.5 px-3 text-xs font-bold cursor-pointer ${
                        portalSubTab === 'season'
                          ? 'stone-button-crimson text-white'
                          : 'stone-button text-[#FDE68A]'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5 text-[#F43F5E]" />
                      <span>Season 01</span>
                      {profile.seasonModeEnabled && (
                        <span
                          className="h-2 w-2 rounded-full bg-[#4ADE80] shadow-[0_0_8px_#4ADE80]"
                          aria-label="Season Mode Active"
                        />
                      )}
                    </button>
                  </div>
                  <div className="font-mono-num text-[10px] font-bold text-[#F59E0B]">
                    {Math.round(contractMods.xpMult * 100)}% XP ·{' '}
                    {Math.round(contractMods.shardMult * 100)}% Sh
                  </div>
                </div>

                {claimBanner && (
                  <div className="shrink-0 rounded-xl bg-[#0F1F18]/92 px-3 py-1.5 text-xs font-bold text-[#4ADE80]">
                    {claimBanner}
                  </div>
                )}

                {portalSubTab === 'tracks' ? (
                  <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-0.5">
                    {TRACK_CATALOG.map((tr) => {
                      const trackUnlock = isTrackUnlocked(profile, tr.trackId);
                      const isUnlocked = trackUnlock.unlocked;
                      const active = isUnlocked && activeTrack.trackId === tr.trackId;
                      const trUnlockedRisk = getUnlockedRiskTier(profile, tr.trackId);
                      const previewRisk = active
                        ? Math.min(profile.selectedRiskTier, trUnlockedRisk)
                        : 0;
                      const scaleInfo = getTapeScalingProfile(tr.index, previewRisk);
                      const mRec = getTrackMasteryRecord(profile, tr.trackId);
                      const mRank = computeTrackMasteryRank(mRec);
                      const milestones = getTrackMasteryMilestones(tr.trackId, tr.displayName);
                      const episode = getEpisodeByTrackId(tr.trackId);
                      const vhs = episode.vhsProfile;
                      const tapeCode = tr.tapeCode ?? vhs.tapeCode;
                      const channelLabel = tr.channelLabel ?? vhs.channelLabel;
                      const diffProgressLabel =
                        trUnlockedRisk > 0 ? `Cleared D${trUnlockedRisk}/4` : 'D1 Open';
                      return (
                        <div
                          key={tr.trackId}
                          className={`stone-card flex flex-col overflow-hidden ${
                            isUnlocked ? '' : 'opacity-65'
                          }`}
                          style={{
                            borderLeft: `5px solid ${isUnlocked ? vhs.cassetteAccent : '#475569'}`,
                            boxShadow: active
                              ? `0 0 28px ${vhs.cassetteAccent}44, inset 0 1px 0 rgba(255,255,255,0.14)`
                              : undefined,
                          }}
                        >
                          {/* Cursed VHS Cassette Top Spine Rail */}
                          <div
                            className="vhs-osd-font flex items-center justify-between gap-2 border-b border-white/[0.06] bg-[#090712]/95 px-2.5 py-1.5 font-mono-num text-[10px]"
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              {isUnlocked ? (
                                <span
                                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: vhs.cassetteAccent,
                                    boxShadow: `0 0 8px ${vhs.cassetteAccent}`,
                                  }}
                                />
                              ) : (
                                <Lock className="h-3 w-3 shrink-0 text-[#FB7185]" />
                              )}
                              <span
                                className="shrink-0 font-extrabold tracking-wider"
                                style={{ color: isUnlocked ? vhs.cassetteAccent : '#94A3B8' }}
                              >
                                {tapeCode} / {channelLabel}
                              </span>
                              <span className="truncate rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-[#D6CEEA]">
                                {episode.genreTag}
                              </span>
                            </div>
                            {isUnlocked ? (
                              <span className="shrink-0 text-[9px] tracking-[0.2em] text-[#8E84AA]">
                                ◉ VHS ◉
                              </span>
                            ) : (
                              <span className="shrink-0 rounded border border-[#FB7185]/45 bg-[#2A0B16]/90 px-1.5 py-0.5 text-[8.5px] font-extrabold tracking-wider text-[#FDA4AF]">
                                LOCKED SIGNAL
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!isUnlocked}
                            onClick={() => {
                              if (!isUnlocked) return;
                              const nextMaxRisk = getUnlockedRiskTier(profile, tr.trackId);
                              onUpdateProfile({
                                ...profile,
                                selectedTrackIndex: tr.index,
                                selectedRiskTier: Math.min(profile.selectedRiskTier, nextMaxRisk),
                              });
                            }}
                            className={`group flex flex-col text-left ${
                              isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                            }`}
                          >
                            <div className="relative h-28 w-full shrink-0 overflow-hidden bg-[#060509]">
                              <img
                                src={tr.cutsceneUrl}
                                alt={tr.displayName}
                                className={`h-full w-full object-cover object-center transition-transform duration-300 ${
                                  isUnlocked
                                    ? 'group-hover:scale-105'
                                    : 'grayscale-[65%] brightness-75'
                                }`}
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#110E1B] via-[#110E1B]/25 to-transparent" />
                              <span className="absolute bottom-2 left-3 font-glitch text-xl text-white">
                                {tr.displayName}
                              </span>
                              {isUnlocked ? (
                                <span className="absolute left-2 top-2 rounded-lg bg-[#0D0A17]/88 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#F59E0B]">
                                  Mastery {mRank.rank}/10 · {mRank.title}
                                </span>
                              ) : (
                                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg border border-[#FB7185]/45 bg-[#1B0914]/92 px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-[#FDA4AF]">
                                  <Lock className="h-3 w-3 shrink-0" />
                                  LOCKED TAPE
                                </span>
                              )}
                              {active && (
                                <span
                                  className="absolute right-2 top-2 rounded-lg px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-white shadow"
                                  style={{ backgroundColor: vhs.cassetteAccent }}
                                >
                                  DECK LOADED
                                </span>
                              )}
                              {!isUnlocked && (
                                <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-[#0D0A17]/90 px-2 py-0.5 font-mono-num text-[9.5px] font-bold text-[#94A3B8]">
                                  Rec. Lv {scaleInfo.recommendedLevel}
                                </span>
                              )}
                            </div>
                            <div className="p-2.5 pb-1.5">
                              <div className="truncate text-xs font-semibold text-[#D6CEEA]">
                                {tr.subtitle}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 font-mono-num text-[10px] text-[#C084FC]">
                                <span>Boss: {tr.mainBossHeader.split('—')[0].trim()}</span>
                                <span className="text-[#A89DC4]">
                                  {mRec.clears} Clears · Encore {mRec.bestEncoreLoop} ·{' '}
                                  {mRec.bestKills} Best K
                                </span>
                              </div>
                              {isUnlocked ? (
                                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="inline-flex items-center rounded-md border border-[#38BDF8]/35 bg-[#0C1D2E]/85 px-2 py-0.5 font-mono-num text-[9.5px] font-bold text-[#7DD3FC]">
                                    Rec. Lv {scaleInfo.recommendedLevel} · {scaleInfo.recommendedArmorLabel}
                                  </span>
                                  <span className="inline-flex items-center rounded-md border border-[#F59E0B]/35 bg-[#23170A]/85 px-2 py-0.5 font-mono-num text-[9.5px] font-bold text-[#FDE68A]">
                                    {diffProgressLabel}
                                  </span>
                                </div>
                              ) : (
                                <div className="mt-1.5 rounded-lg border border-[#FB7185]/35 bg-[#240A15]/90 px-2.5 py-1.5">
                                  <div className="flex items-center gap-1.5 font-mono-num text-[9.5px] font-extrabold text-[#FDA4AF]">
                                    <Lock className="h-3 w-3 shrink-0 text-[#FB7185]" />
                                    <span>{trackUnlock.requirementText}</span>
                                  </div>
                                  {trackUnlock.missingSteps.length > 0 && (
                                    <ul className="mt-1 space-y-0.5 pl-4 font-mono-num text-[9px] text-[#E2B4C2] list-disc">
                                      {trackUnlock.missingSteps.map((step, idx) => (
                                        <li key={idx}>{step}</li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              )}
                            </div>
                          </button>

                          {/* YouTube Music DSP Link Action Bar */}
                          {RELEASE_FLAGS.YOUTUBE_MUSIC_LINKS_ENABLED &&
                            (() => {
                              const ytUrl = tr.dspLinks?.youtubeMusicUrl?.trim() ?? '';
                              return (
                                <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] bg-[#0D0A17]/90 px-2.5 py-1.5">
                                  <span className="flex items-center gap-1.5 font-mono-num text-[9px] font-bold uppercase tracking-wider text-[#9C95B4]">
                                    <Music2 className="h-3 w-3 text-[#F43F5E]" />
                                    OFFICIAL TRACK STREAM
                                  </span>
                                  {ytUrl ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        window.open(ytUrl, '_blank', 'noopener,noreferrer');
                                      }}
                                      className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-[#F43F5E]/45 bg-[#2A0B16]/90 px-2 py-0.5 font-mono-num text-[9.5px] font-extrabold text-[#FDA4AF] transition-colors hover:bg-[#3B1020] cursor-pointer"
                                    >
                                      <span>YOUTUBE MUSIC</span>
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono-num text-[9px] font-bold text-[#8E84AA]">
                                      YT MUSIC LINK PENDING
                                    </span>
                                  )}
                                </div>
                              );
                            })()}

                          {/* Per-Track Mastery & Encore Milestones */}
                          <div className="space-y-1 border-t border-white/[0.06] bg-[#0B0914]/80 px-2.5 py-2">
                            {milestones.map((ms) => {
                              const claimed = claimedMasterySet.has(ms.id);
                              const done = ms.isComplete(mRec);
                              const canClaim = done && !claimed;
                              const shortTitle = ms.title.replace(`${tr.displayName}: `, '');
                              return (
                                <div
                                  key={ms.id}
                                  className="flex items-center justify-between gap-2 text-[10px]"
                                >
                                  <div className="min-w-0">
                                    <span
                                      className={`font-semibold ${
                                        claimed
                                          ? 'text-[#7E7494] line-through'
                                          : done
                                            ? 'text-[#4ADE80]'
                                            : 'text-[#D6CEEA]'
                                      }`}
                                    >
                                      {shortTitle}
                                    </span>
                                    <span className="ml-1.5 font-mono-num text-[9px] text-[#9C95B4]">
                                      {ms.progressText(mRec)}
                                    </span>
                                  </div>
                                  {canClaim ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleClaimTrackMasteryMilestone(
                                          ms.id,
                                          ms.spReward,
                                          ms.shardReward,
                                          ms.title,
                                        )
                                      }
                                      className="stone-button-acid min-h-[28px] shrink-0 px-2 font-mono-num text-[9px] font-extrabold text-white cursor-pointer"
                                    >
                                      Claim +{ms.spReward}SP · +{ms.shardReward}Sh
                                    </button>
                                  ) : (
                                    <span className="shrink-0 font-mono-num text-[9px] text-[#9C95B4]">
                                      {claimed
                                        ? 'Claimed'
                                        : `+${ms.spReward}SP · +${ms.shardReward}Sh`}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    {/* LOCKED / ENCRYPTED SEASONAL TEASER CASSETTES (e.g. TAPE 03: CURSERY RHYMEZ) */}
                    {EPISODE_TAPES.filter(
                      (ep) => !TRACK_CATALOG.some((tr) => tr.trackId === ep.trackId),
                    ).map((teaser) => (
                      <div
                        key={teaser.trackId}
                        className="stone-card flex flex-col overflow-hidden opacity-80"
                        style={{
                          borderLeft: `5px solid ${teaser.vhsProfile.cassetteAccent}`,
                          background: `radial-gradient(ellipse at 12% 18%, ${teaser.vhsProfile.cassetteAccent}1C, rgba(11, 8, 18, 0.96) 72%)`,
                        }}
                      >
                        <div className="vhs-osd-font flex items-center justify-between gap-2 border-b border-white/[0.06] bg-[#090712]/95 px-2.5 py-1.5 font-mono-num text-[10px]">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Lock
                              className="h-3 w-3 shrink-0"
                              style={{ color: teaser.vhsProfile.cassetteAccent }}
                            />
                            <span
                              className="shrink-0 font-extrabold tracking-wider"
                              style={{ color: teaser.vhsProfile.cassetteAccent }}
                            >
                              {teaser.tapeCode} / {teaser.channelLabel}
                            </span>
                            <span className="truncate rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-[#D6CEEA]">
                              {teaser.genreTag}
                            </span>
                          </div>
                          <span className="shrink-0 rounded bg-[#F43F5E]/20 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-[#FDA4AF]">
                            ENCRYPTED SIGNAL
                          </span>
                        </div>
                        <div className="p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-glitch text-lg text-[#F3E8FF]">
                              {teaser.title}
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-[#FACC15]">
                              [LOCKED TAPE]
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#D6CEEA]">
                            {teaser.subtitle}
                          </div>
                          <p className="mt-1.5 font-mono-num text-[10px] leading-snug text-[#B4A2CE]">
                            {teaser.storyBeats[0]}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : portalSubTab === 'contracts' ? (
                  <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
                    {(() => {
                      const unlockedContractTier = getUnlockedContractTier(profile);
                      const romanSteps = ['I', 'II', 'III', 'IV', 'V'];
                      const nextStepDesc =
                        unlockedContractTier >= 5
                          ? 'All 5 Rift Seals Unlocked — Stack all V for Apex Archive Drops!'
                          : `Extract a full song with Seal${unlockedContractTier > 1 ? 's' : ''} ${romanSteps.slice(0, unlockedContractTier).join('+')} active to unlock Seal ${romanSteps[unlockedContractTier]}`;
                      return (
                        <>
                          <div className="stone-card flex flex-col gap-2 px-3 py-2 text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-glitch font-bold text-[#FDA4AF]">
                                  Rift Seal Stack · {activeContracts.length}/5 Active (Unlocked I–{romanSteps[unlockedContractTier - 1]})
                                </div>
                                <div className="font-mono-num text-[10px] text-[#F3E7D3]">
                                  XP ×{contractMods.xpMult.toFixed(2)} · Shards ×
                                  {contractMods.shardMult.toFixed(2)} · +{contractMods.dropLuckBonus}% Luck · +
                                  {contractMods.bonusBossDropPct}% Boss Relic
                                </div>
                              </div>
                              {activeContracts.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleApplyContractStack(0)}
                                  className="stone-button min-h-[32px] shrink-0 px-2.5 text-[10px] font-bold text-[#F3E7D3] cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            <div className="font-mono-num text-[10px] text-[#FDE68A]">
                              {nextStepDesc}
                            </div>
                            <div className="flex flex-wrap items-center gap-1">
                              {[1, 2, 3, 4, 5].map((tier) => {
                                const unlocked = tier <= unlockedContractTier;
                                const isExactStack =
                                  activeContracts.length === tier &&
                                  getRequiredStackIds(tier).every((id) => activeContracts.includes(id));
                                return (
                                  <button
                                    key={`stack_${tier}`}
                                    type="button"
                                    disabled={!unlocked}
                                    onClick={() => handleApplyContractStack(tier)}
                                    className={`min-h-[30px] px-2 font-mono-num text-[10px] font-extrabold cursor-pointer ${
                                      isExactStack
                                        ? 'stone-button-crimson text-white'
                                        : unlocked
                                          ? 'stone-button text-[#FDE68A]'
                                          : 'stone-button text-[#7E7494] opacity-45'
                                    }`}
                                  >
                                    {tier === 1 ? 'Seal I' : tier === 5 ? 'All V' : `Stack I–${romanSteps[tier - 1]}`}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {RISK_CONTRACTS.map((c) => {
                            const unlocked = isContractUnlocked(profile, c.id);
                            const active = unlocked && activeContracts.includes(c.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                disabled={!unlocked}
                                onClick={() => handleToggleRiskContract(c.id)}
                                className={`gothic-contract-seal flex flex-col gap-1 p-2.5 text-left ${
                                  active ? 'gothic-contract-seal-active' : ''
                                } ${unlocked ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="flex items-center gap-1.5 font-glitch text-xs font-bold"
                                    style={{ color: !unlocked ? '#9B95B0' : active ? '#FFE4E6' : c.accent }}
                                  >
                                    {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-[#FB7185]" />}
                                    <span>{c.title}</span>
                                  </span>
                                  <span className="font-mono-num text-[10px] font-extrabold text-[#4ADE80]">
                                    {c.rewardSummary}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#F3E7D3]">{c.curseSummary}</div>
                                <div className="flex items-center justify-between gap-2 font-mono-num text-[9px]">
                                  <span className={unlocked ? 'text-[#C4B5E0]' : 'text-[#FB7185] font-bold'}>
                                    {unlocked ? `Cursed Seal ${c.sigil}` : c.unlockRequirementLabel}
                                  </span>
                                  <span
                                    className={
                                      !unlocked
                                        ? 'font-bold text-[#FB7185]'
                                        : active
                                          ? 'font-bold text-[#FDE68A]'
                                          : 'text-[#C4B5E0]'
                                    }
                                  >
                                    {!unlocked ? 'LOCKED' : active ? 'SEAL ACTIVE' : 'TAP TO SEAL'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  /* SEASON 01: DEAD AIR — FRESH-CHAR COMPETITION, MILESTONES & TOP-5 LEADERBOARD */
                  (() => {
                    const seasonActive = Boolean(profile.seasonModeEnabled);
                    const topEntries = [...(profile.seasonLeaderboard ?? [])]
                      .sort((a, b) => b.score - a.score)
                      .slice(0, 5);
                    const bestSeasonScore = topEntries[0]?.score ?? 0;

                    return (
                      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
                        {/* Season 01 Competition Toggle Card */}
                        <div
                          className="stone-card flex flex-col gap-2.5 p-3"
                          style={{
                            borderLeft: `4px solid ${CURRENT_SEASON.themeAccentHex}`,
                            background: seasonActive
                              ? 'radial-gradient(ellipse at 0% 0%, rgba(244, 63, 94, 0.24), rgba(14, 10, 22, 0.96) 72%)'
                              : 'radial-gradient(ellipse at 0% 0%, rgba(244, 63, 94, 0.10), rgba(14, 12, 24, 0.95) 72%)',
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 font-glitch text-xs font-extrabold tracking-wide text-[#FDA4AF] sm:text-sm">
                                <Flame className="h-4 w-4 shrink-0 text-[#F43F5E]" />
                                <span>SEASON 01: DEAD AIR — FRESH-CHAR COMPETITION</span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#D6CEEA]">
                                {CURRENT_SEASON.subtitle}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleToggleSeasonMode}
                              className={`flex min-h-[38px] shrink-0 items-center gap-1.5 px-3 text-xs font-extrabold cursor-pointer ${
                                seasonActive
                                  ? 'stone-button-crimson text-white'
                                  : 'stone-button text-[#FDE68A]'
                              }`}
                            >
                              <span>{seasonActive ? 'SEASON MODE: ON' : 'ENABLE SEASON MODE'}</span>
                            </button>
                          </div>

                          <ul className="space-y-1 border-t border-white/[0.06] pt-2 text-[10.5px] text-[#B8AED6]">
                            {CURRENT_SEASON.rules.map((rule) => (
                              <li key={rule} className="flex items-start gap-1.5">
                                <span className="text-[#F43F5E]">▸</span>
                                <span>{rule}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* 3 Seasonal Milestone Bars */}
                        <div className="stone-card space-y-2 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-display text-xs font-bold text-[#FDE68A]">
                              <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />
                              SEASON 01 MILESTONES
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-[#FDA4AF]">
                              Best Score: {bestSeasonScore.toLocaleString()}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {CURRENT_SEASON.milestones.map((ms) => {
                              const pct = Math.min(
                                100,
                                Math.round((bestSeasonScore / Math.max(1, ms.targetScore)) * 100),
                              );
                              const reached = bestSeasonScore >= ms.targetScore;
                              const skinName = ms.rewardSkinId
                                ? allSkinsById[ms.rewardSkinId]?.name ?? ms.rewardSkinId
                                : null;
                              return (
                                <div
                                  key={ms.id}
                                  className="rounded-xl border border-white/[0.06] bg-[#0A0814]/85 p-2"
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span
                                      className={`font-display font-bold ${
                                        reached ? 'text-[#4ADE80]' : 'text-white'
                                      }`}
                                    >
                                      {reached ? '✓ ' : ''}
                                      {ms.title}
                                    </span>
                                    <span className="font-mono-num text-[10px] font-bold text-[#FDE68A]">
                                      {Math.min(ms.targetScore, bestSeasonScore).toLocaleString()} /{' '}
                                      {ms.targetScore.toLocaleString()}
                                    </span>
                                  </div>
                                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#05040A]">
                                    <div
                                      className="h-full bg-gradient-to-r from-[#F43F5E] via-[#F59E0B] to-[#4ADE80]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 font-mono-num text-[9.5px] text-[#C4B5E0]">
                                    <span>
                                      +{ms.rewardSp} SP · +{ms.rewardShards} Shards
                                      {skinName ? ` · Skin: ${skinName}` : ''}
                                    </span>
                                    <span className={reached ? 'font-bold text-[#4ADE80]' : 'text-[#8E84AA]'}>
                                      {reached ? 'UNLOCKED' : `${pct}%`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Top-5 Local Season Leaderboard */}
                        <div className="stone-card space-y-2 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-display text-xs font-bold text-[#E9D5FF]">
                              <Crown className="h-3.5 w-3.5 text-[#FBBF24]" />
                              TOP-5 LOCAL SEASON LEADERBOARD
                            </span>
                            <span className="font-mono-num text-[9.5px] text-[#9C95B4]">
                              {CURRENT_SEASON.title}
                            </span>
                          </div>

                          {topEntries.length === 0 ? (
                            <p className="rounded-xl bg-[#0A0814]/80 px-3 py-4 text-center text-[11px] text-[#9B95B0]">
                              No Season 01 runs recorded yet. Toggle Season Mode ON and launch any tape to post your first fresh-character score.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {topEntries.map((entry, idx) => {
                                const tr = TRACK_CATALOG.find((t) => t.trackId === entry.trackId);
                                const dateLabel = entry.dateIso ? entry.dateIso.slice(0, 10) : '';
                                return (
                                  <div
                                    key={entry.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0A0814]/88 px-2.5 py-1.5 text-[11px]"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span
                                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-num text-[10px] font-extrabold ${
                                          idx === 0
                                            ? 'bg-[#F59E0B]/25 text-[#FDE68A]'
                                            : idx === 1
                                              ? 'bg-white/15 text-[#E2E8F0]'
                                              : idx === 2
                                                ? 'bg-[#C2410C]/25 text-[#FDBA74]'
                                                : 'bg-white/[0.06] text-[#9C95B4]'
                                        }`}
                                      >
                                        #{idx + 1}
                                      </span>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="truncate font-display text-xs font-bold text-white">
                                            {tr?.displayName ?? entry.trackId}
                                          </span>
                                          <span
                                            className={`shrink-0 rounded px-1 py-0.5 font-mono-num text-[8.5px] font-extrabold ${
                                              entry.extracted
                                                ? 'bg-[#0F241A] text-[#4ADE80]'
                                                : 'bg-[#2A0B16] text-[#FDA4AF]'
                                            }`}
                                          >
                                            {entry.extracted ? 'EXTRACTED' : 'SIGNAL LOST'}
                                          </span>
                                        </div>
                                        <div className="font-mono-num text-[9.5px] text-[#9C95B4]">
                                          {entry.kills} Kills · Loop {entry.loopNumber} · Risk{' '}
                                          {entry.riskTier}
                                          {dateLabel ? ` · ${dateLabel}` : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="shrink-0 text-right font-mono-num">
                                      <div className="text-xs font-extrabold text-[#FDE68A]">
                                        {entry.score.toLocaleString()}
                                      </div>
                                      <div className="text-[8.5px] text-[#8E84AA]">PTS</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}

                <div className="stone-card shrink-0 p-2">
                  {(() => {
                    const maxRisk = getUnlockedRiskTier(profile, activeTrack.trackId);
                    return (
                      <div className="grid grid-cols-2 gap-1.5">
                        {RISK_TIERS.map((r) => {
                          const unlocked = r.tier <= maxRisk;
                          const active = unlocked && profile.selectedRiskTier === r.tier;
                          const tierScale = getTapeScalingProfile(activeTrack.index, r.tier);
                          return (
                            <button
                              key={r.tier}
                              type="button"
                              disabled={!unlocked}
                              onClick={() =>
                                unlocked &&
                                onUpdateProfile({ ...profile, selectedRiskTier: r.tier })
                              }
                              className={`iron-grid-cell min-h-[48px] px-2.5 py-1.5 text-left ${
                                unlocked ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                              }`}
                              style={{
                                background: active
                                  ? 'radial-gradient(ellipse at 0% 50%, rgba(245,158,11,0.28), rgba(24,18,22,0.96) 75%)'
                                  : undefined,
                              }}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate font-display text-[11px] font-bold text-[#FAF5FF]">
                                  {r.label}
                                </span>
                                {!unlocked && (
                                  <Lock className="h-3 w-3 shrink-0 text-[#FB7185]" />
                                )}
                              </div>
                              <div className="truncate font-mono-num text-[9px] font-bold text-[#7DD3FC]">
                                Lv {tierScale.recommendedLevel} · HP {tierScale.hpMult}x
                              </div>
                              <div
                                className={`truncate font-mono-num text-[8.5px] ${
                                  unlocked ? 'text-[#C4B5E0]' : 'text-[#FDA4AF]'
                                }`}
                              >
                                {unlocked
                                  ? r.detail
                                  : `Beat Main Boss on Difficulty ${r.tier} to unlock`}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  onClick={onLaunchRun}
                  className="stone-button-primary flex h-12 shrink-0 w-full items-center justify-center gap-2 font-display text-sm font-extrabold tracking-wide text-white cursor-pointer sm:h-13 sm:text-base"
                >
                  <Play className="h-4 w-4 fill-current" />
                  INSERT {activeTrack.tapeCode ?? getEpisodeByTrackId(activeTrack.trackId).tapeCode} · {activeTrack.displayName.toUpperCase()}
                  {activeContracts.length > 0 ? ` · ${activeContracts.length} SEALS` : ''}
                  {profile.seasonModeEnabled ? ' · SEASON 01' : ''}
                </button>
              </div>
            );
          })()}
      </GothicFiligreeFrame>
    </div>
  );
};
