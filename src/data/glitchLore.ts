import {
  BestiaryPassiveBonuses,
  CoreSkillId,
  EnemyArchetype,
  PlayerProfile,
  RarityTier,
  TacticalAbilityId,
} from './types';
import { ENEMY_CATALOG } from './enemies';
import { ALL_CORE_SKILL_IDS, CORE_SKILLS } from './skills';

export interface GlitchDialogueChoice {
  id: string;
  label: string;
  reply: string;
  actionTab?: 'pack' | 'tree' | 'forge' | 'lexicon' | 'portal';
}

export interface GlitchNpcDialogue {
  speakerId: 'lager_bot' | 'blue_bot' | 'lexicon_keeper';
  speakerName: string;
  role: string;
  openingLine: string;
  choices: GlitchDialogueChoice[];
}

export interface ProgressionReward {
  sp?: number;
  shards?: number;
  xp?: number;
  bestiaryXp?: number;
  unlockItemId?: string;
  unlockItemRarity?: RarityTier;
  unlockAbilityId?: TacticalAbilityId;
  summary: string;
}

export interface TacticalAbilityDef {
  id: TacticalAbilityId;
  title: string;
  shortTag: string;
  accent: string;
  triggerText: string;
  unlockCondition: string;
  description: string;
}

export const TACTICAL_ABILITIES: Record<TacticalAbilityId, TacticalAbilityDef> = {
  executioners_mark: {
    id: 'executioners_mark',
    title: "Executioner's Mark",
    shortTag: 'EXECUTE',
    accent: '#FB7185',
    triggerText: 'Passive · Triggers on low-HP foes',
    unlockCondition: 'Purge 25 total foes and claim First Blood Telemetry',
    description:
      'Finishes off regular enemies below 10% HP in a crimson burst, and deals +24% bonus damage to bosses below 25% HP.',
  },
  void_echo_pulse: {
    id: 'void_echo_pulse',
    title: 'Void Echo Pulse',
    shortTag: 'NOVA',
    accent: '#C084FC',
    triggerText: 'Passive · Triggers every 16th kill',
    unlockCondition: 'Purge 100 total foes and claim Echo Resonance Sweep',
    description:
      'Every 16th kill emits a free violet shockwave ring around your hero dealing 95% Magic ATK to nearby enemies.',
  },
  sanguine_harvest: {
    id: 'sanguine_harvest',
    title: 'Sanguine Harvest',
    shortTag: 'SIPHON',
    accent: '#4ADE80',
    triggerText: 'Passive · Triggers on Risk Shrine or Boss kill',
    unlockCondition: 'Clear 2 Risk Shrines (Bounty) or 3 Shrines (Tactical) and claim',
    description:
      'Igniting a Risk Shrine or defeating a Boss immediately restores 14% Max HP and 20% Max MP.',
  },
  overclock_reflex: {
    id: 'overclock_reflex',
    title: 'Overclock Reflex',
    shortTag: 'SURGE',
    accent: '#38BDF8',
    triggerText: 'Passive · Triggers when taking a heavy hit (12s CD)',
    unlockCondition: 'Complete a 50% Halfway Extraction or cast 10 Active Boosts and claim',
    description:
      'Taking a heavy hit (>18% Max HP) grants a 1.5s speed surge (+20% Move Speed) and knocks nearby enemies back.',
  },
};

/**
 * Strict runtime lock gate: a Tactical Ability is ONLY usable once its real
 * prerequisite milestone has been achieved AND claimed by the player.
 */
export function isTacticalAbilityUnlocked(
  profile: PlayerProfile,
  id: TacticalAbilityId,
): boolean {
  if (!(profile.unlockedTacticalAbilities ?? []).includes(id)) return false;
  switch (id) {
    case 'executioners_mark':
      return profile.totalKills >= 25;
    case 'void_echo_pulse':
      return profile.totalKills >= 100;
    case 'sanguine_harvest':
      return (profile.tacticalStats?.shrinesCleared ?? 0) >= 2;
    case 'overclock_reflex':
      return (
        (profile.tacticalStats?.halfwayExtracts ?? 0) >= 1 ||
        (profile.tacticalStats?.boostsCast ?? 0) >= 10
      );
    default:
      return false;
  }
}

export interface GlitchBountyEntry {
  id: string;
  category: 'Archive 01' | 'Archive 02' | 'Glitchverse';
  title: string;
  detail: string;
  reward: ProgressionReward;
  isComplete: (p: PlayerProfile) => boolean;
  progress: (p: PlayerProfile) => { current: number; target: number; label: string };
}

export interface TacticalMasteryTask {
  id: string;
  category: 'Combat' | 'Extraction' | 'Archive Mastery';
  title: string;
  detail: string;
  reward: ProgressionReward;
  isComplete: (p: PlayerProfile) => boolean;
  progress: (p: PlayerProfile) => { current: number; target: number; label: string };
}

export interface EnemyBestiaryMilestone {
  id: string;
  tier: 1 | 2 | 3 | 4;
  tierLabel: string;
  targetKills: number;
  title: string;
  reward: ProgressionReward;
}

export type ArchiveAchievementCategory =
  | 'Skill Mastery'
  | 'Combat & Crits'
  | 'Boss Feats'
  | 'Extraction';

export interface ArchiveAchievementEntry {
  id: string;
  category: ArchiveAchievementCategory;
  tier: 1 | 2 | 3 | 4;
  tierLabel: string;
  skillId?: CoreSkillId;
  title: string;
  detail: string;
  target: number;
  reward: ProgressionReward;
  getCurrent: (p: PlayerProfile) => number;
}

/**
 * STORY-READY GLITCHVERSE TRANSMISSION & DIALOGUE REGISTRY
 */
export const CAMP_DIALOGUES: Record<GlitchNpcDialogue['speakerId'], GlitchNpcDialogue> = {
  lager_bot: {
    speakerId: 'lager_bot',
    speakerName: 'Lager Bot',
    role: 'Tipsy Keg-Forge Keeper · Clifftop Sanctuary',
    openingLine:
      '*Hic!* Whoa there, backwards-hat! Pull up a stool, toss me your scrap relics, and hold my stein while I hammer these glitches into something shiny... mostly straight!',
    choices: [
      {
        id: 'open_forge',
        label: 'Step up to the Relic Forge & Bulk Salvage Bench',
        reply: 'Anvil is warmed up and my coolant is 80-proof. Hand over the shards and watch the sparks fly—duck if I sneeze!',
        actionTab: 'forge',
      },
      {
        id: 'ask_glitchverse',
        label: 'Why is there a whole hospital glitching into Archive 02?',
        reply:
          '*Burp* Reality sprung a leak, pal! Feed King busted the broadcast antenna, and now Fateful keeps pulling an entire midnight ER ward right out of another dimension!',
      },
      {
        id: 'ask_tips',
        label: 'Any tips for surviving past Run 5?',
        reply:
          'Watch your Item Levels—higher iLv relics pack way heavier punch—and hit that 50% Extraction Portal before the bosses turn you into bar tabs!',
      },
    ],
  },
  blue_bot: {
    speakerId: 'blue_bot',
    speakerName: 'Lilbot',
    role: 'Arcane Lantern Familiar · Signal Tether',
    openingLine:
      'Lantern link steady! My arcane sight tracks Cursed Risk Shrines, Halfway Extraction Rifts, and Vault Chests through the returning fog while you purge the crypt.',
    choices: [
      {
        id: 'open_portal',
        label: 'Scan the Track Portal for active archives',
        reply: 'Archive 01 (Feed King) and Archive 02 (Fateful) are pulsing at full signal.',
        actionTab: 'portal',
      },
      {
        id: 'ask_fog',
        label: 'Why does the crypt fog keep creeping back?',
        reply:
          'The Glitchverse shrouds distant wings outside your perception ring, though your handcrafted stone walls and cover alcoves stay permanent.',
      },
      {
        id: 'open_tree',
        label: 'Check Constellation Star-Map & Build Totals',
        reply: 'Routing your permanent stars, Glitch-Satchel stats, and Tactical Abilities now.',
        actionTab: 'tree',
      },
    ],
  },
  lexicon_keeper: {
    speakerId: 'lexicon_keeper',
    speakerName: 'CRT Archivist',
    role: 'Bestiary & Tactical Unlock Keeper',
    openingLine:
      'Every monster you purge and tactical feat you clear unlocks weapons, extra combat abilities, and Skill Points inside the Bestiary Grimoire.',
    choices: [
      {
        id: 'open_lexicon',
        label: 'Open Bestiary & Tactical Mastery Unlocks',
        reply: 'Turning the weathered parchment pages now.',
        actionTab: 'lexicon',
      },
      {
        id: 'ask_story',
        label: 'How do I claim unlocked weapons and abilities?',
        reply:
          'Complete kill milestones on any Bestiary page or clear Tactical Tasks, then tap Claim Reward to mint exclusive weapons straight into your Sanctuary Stash.',
      },
    ],
  },
};

const totalBossKills = (p: PlayerProfile): number =>
  (p.lexiconKills.ProxyHoundMiniBoss ?? 0) +
  (p.lexiconKills.FeedKingMainBoss ?? 0) +
  (p.lexiconKills.OverclockedSovereignBoss ?? 0) +
  (p.lexiconKills.CodeBlackMiniBoss ?? 0) +
  (p.lexiconKills.WaitingRoomReaperBoss ?? 0) +
  (p.lexiconKills.ShatteredHeartMonsterBoss ?? 0);

/**
 * CLAIMABLE GLITCHVERSE BOUNTIES (Real Skill Points, Shards, Exclusive Weapons & Abilities)
 */
export const GLITCH_BOUNTIES: GlitchBountyEntry[] = [
  {
    id: 'bounty_first_extract',
    category: 'Glitchverse',
    title: 'First Clean Extraction',
    detail: 'Survive and bank your haul through any Halfway or Track Extraction Rift.',
    reward: {
      sp: 1,
      shards: 14,
      summary: '+1 SP · +14 Shards',
    },
    isComplete: (p) => p.totalExtractedRuns >= 1,
    progress: (p) => ({
      current: Math.min(1, p.totalExtractedRuns),
      target: 1,
      label: `${Math.min(1, p.totalExtractedRuns)}/1 Extracted`,
    }),
  },
  {
    id: 'bounty_purge_50',
    category: 'Archive 01',
    title: 'Clear the Static Feed',
    detail: 'Purge 50 Glitchverse horrors across any run.',
    reward: {
      sp: 1,
      shards: 12,
      unlockItemId: 'WraithboneScythe',
      unlockItemRarity: 'Rare',
      summary: 'Unlocks Rare Wraithbone Scythe · +1 SP · +12 Shards',
    },
    isComplete: (p) => p.totalKills >= 50,
    progress: (p) => ({
      current: Math.min(50, p.totalKills),
      target: 50,
      label: `${Math.min(50, p.totalKills)}/50 Purged`,
    }),
  },
  {
    id: 'bounty_stash_master',
    category: 'Glitchverse',
    title: 'Glitch-Satchel Architect',
    detail: 'Slot at least 4 Glitch Relics simultaneously inside your Satchel grid.',
    reward: {
      sp: 1,
      shards: 10,
      summary: '+1 SP · +10 Shards',
    },
    isComplete: (p) => p.equippedGrid.length >= 4,
    progress: (p) => ({
      current: Math.min(4, p.equippedGrid.length),
      target: 4,
      label: `${Math.min(4, p.equippedGrid.length)}/4 Slotted`,
    }),
  },
  {
    id: 'bounty_shrine_hunter',
    category: 'Glitchverse',
    title: 'Altar of Static Risk',
    detail: 'Ignite 2 Risk Shrines during runs to trigger Boss Chest waves.',
    reward: {
      sp: 1,
      shards: 16,
      unlockAbilityId: 'sanguine_harvest',
      summary: 'Unlocks Passive Ability: Sanguine Harvest · +1 SP · +16 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.shrinesCleared ?? 0) >= 2,
    progress: (p) => {
      const cur = Math.min(2, p.tacticalStats?.shrinesCleared ?? 0);
      return { current: cur, target: 2, label: `${cur}/2 Shrines` };
    },
  },
  {
    id: 'bounty_feed_king',
    category: 'Archive 01',
    title: 'Dethrone The Feed King',
    detail: 'Defeat The Feed King at 90% of Archive 01.',
    reward: {
      sp: 1,
      shards: 24,
      unlockItemId: 'SovereignCrownLance',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Epic Sovereign Crown-Lance · +1 SP · +24 Shards',
    },
    isComplete: (p) => (p.lexiconKills.FeedKingMainBoss ?? 0) >= 1,
    progress: (p) => {
      const cur = Math.min(1, p.lexiconKills.FeedKingMainBoss ?? 0);
      return { current: cur, target: 1, label: `${cur}/1 Slain` };
    },
  },
  {
    id: 'bounty_reaper',
    category: 'Archive 02',
    title: 'Outlast the Glitched ER',
    detail: 'Defeat the Waiting Room Reaper in Archive 02: Fateful.',
    reward: {
      sp: 1,
      shards: 28,
      unlockItemId: 'TidebreakerHarpoon',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Epic Tidebreaker Harpoon · +1 SP · +28 Shards',
    },
    isComplete: (p) => (p.lexiconKills.WaitingRoomReaperBoss ?? 0) >= 1,
    progress: (p) => {
      const cur = Math.min(1, p.lexiconKills.WaitingRoomReaperBoss ?? 0);
      return { current: cur, target: 1, label: `${cur}/1 Slain` };
    },
  },
  {
    id: 'bounty_boost_adept',
    category: 'Glitchverse',
    title: 'Overclock Operator',
    detail: 'Trigger your equipped Active Boost 10 times in live combat.',
    reward: {
      sp: 1,
      shards: 15,
      unlockAbilityId: 'overclock_reflex',
      summary: 'Unlocks Passive Ability: Overclock Reflex · +1 SP · +15 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.boostsCast ?? 0) >= 10,
    progress: (p) => {
      const cur = Math.min(10, p.tacticalStats?.boostsCast ?? 0);
      return { current: cur, target: 10, label: `${cur}/10 Casts` };
    },
  },
  {
    id: 'bounty_purge_250',
    category: 'Glitchverse',
    title: 'Signal Exterminator',
    detail: 'Purge 250 Glitchverse entities across all archives.',
    reward: {
      sp: 2,
      shards: 30,
      unlockItemId: 'AbyssalResonator',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Epic Abyssal Resonator · +2 SP · +30 Shards',
    },
    isComplete: (p) => p.totalKills >= 250,
    progress: (p) => {
      const cur = Math.min(250, p.totalKills);
      return { current: cur, target: 250, label: `${cur}/250 Purged` };
    },
  },
];

/**
 * TACTICAL BESTIARY MASTERY TASKS (Dedicated unlock track inside Bestiary Grimoire)
 */
export const TACTICAL_MASTERY_TASKS: TacticalMasteryTask[] = [
  {
    id: 'tac_purge_25',
    category: 'Combat',
    title: 'First Blood Telemetry',
    detail: 'Purge 25 total foes to calibrate Executioner targeting.',
    reward: {
      sp: 1,
      shards: 10,
      unlockAbilityId: 'executioners_mark',
      summary: "Unlocks Passive Ability: Executioner's Mark · +1 SP · +10 Shards",
    },
    isComplete: (p) => p.totalKills >= 25,
    progress: (p) => {
      const cur = Math.min(25, p.totalKills);
      return { current: cur, target: 25, label: `${cur}/25 Kills` };
    },
  },
  {
    id: 'tac_purge_100',
    category: 'Combat',
    title: 'Echo Resonance Sweep',
    detail: 'Purge 100 total foes to awaken periodic Void Echo shockwaves.',
    reward: {
      sp: 1,
      shards: 18,
      unlockAbilityId: 'void_echo_pulse',
      summary: 'Unlocks Passive Ability: Void Echo Pulse · +1 SP · +18 Shards',
    },
    isComplete: (p) => p.totalKills >= 100,
    progress: (p) => {
      const cur = Math.min(100, p.totalKills);
      return { current: cur, target: 100, label: `${cur}/100 Kills` };
    },
  },
  {
    id: 'tac_boost_5',
    category: 'Combat',
    title: 'Active Boost Ignition',
    detail: 'Activate any Active Boost 20 times across runs to master arcane surge weaving.',
    reward: {
      sp: 1,
      shards: 16,
      unlockItemId: 'WraithboneScythe',
      unlockItemRarity: 'Rare',
      summary: 'Unlocks Relic: Wraithbone Scythe · +1 SP · +16 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.boostsCast ?? 0) >= 20,
    progress: (p) => {
      const cur = Math.min(20, p.tacticalStats?.boostsCast ?? 0);
      return { current: cur, target: 20, label: `${cur}/20 Boosts` };
    },
  },
  {
    id: 'tac_shrines_3',
    category: 'Extraction',
    title: 'Risk Shrine Consecrator',
    detail: 'Complete 8 Cursed Risk Shrine rites across your runs.',
    reward: {
      sp: 1,
      shards: 24,
      unlockAbilityId: 'sanguine_harvest',
      summary: 'Unlocks Passive Ability: Sanguine Harvest · +1 SP · +24 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.shrinesCleared ?? 0) >= 8,
    progress: (p) => {
      const cur = Math.min(8, p.tacticalStats?.shrinesCleared ?? 0);
      return { current: cur, target: 8, label: `${cur}/8 Shrines` };
    },
  },
  {
    id: 'tac_halfway_extract',
    category: 'Extraction',
    title: 'Tactical Mid-Song Evac',
    detail: 'Extract safely through a 50% Halfway Extraction Portal 3 times.',
    reward: {
      sp: 1,
      shards: 22,
      unlockAbilityId: 'overclock_reflex',
      summary: 'Unlocks Passive Ability: Overclock Reflex · +1 SP · +22 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.halfwayExtracts ?? 0) >= 3,
    progress: (p) => {
      const cur = Math.min(3, p.tacticalStats?.halfwayExtracts ?? 0);
      return { current: cur, target: 3, label: `${cur}/3 Mid-Song Evacs` };
    },
  },
  {
    id: 'tac_boss_slayer',
    category: 'Archive Mastery',
    title: 'Warden Breaker',
    detail: 'Slay 8 Mini-Bosses or Archive Main Bosses across your runs.',
    reward: {
      sp: 1,
      shards: 30,
      unlockItemId: 'SovereignCrownLance',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Relic: Sovereign Crown-Lance · +1 SP · +30 Shards',
    },
    isComplete: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0) >= 8,
    progress: (p) => {
      const cur = Math.min(8, Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0));
      return { current: cur, target: 8, label: `${cur}/8 Bosses` };
    },
  },
  {
    id: 'tac_high_risk',
    category: 'Extraction',
    title: 'High-Risk Courier',
    detail: 'Complete 3 extractions on Risk Tier 1 or higher to claim Abyssal relic resonance.',
    reward: {
      sp: 2,
      shards: 35,
      unlockItemId: 'AbyssalResonator',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Relic: Abyssal Resonator · +2 SP · +35 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.highRiskExtracts ?? 0) >= 3,
    progress: (p) => {
      const cur = Math.min(3, p.tacticalStats?.highRiskExtracts ?? 0);
      return { current: cur, target: 3, label: `${cur}/3 Risk Extracts` };
    },
  },
  {
    id: 'tac_encore_master',
    category: 'Archive Mastery',
    title: 'Encore Survivor',
    detail: 'Complete 2 Encore Loop extractions or defeat 2 Encore Monster Bosses.',
    reward: {
      sp: 2,
      shards: 50,
      unlockItemId: 'TidebreakerHarpoon',
      unlockItemRarity: 'Legendary',
      summary: 'Unlocks Legendary Tidebreaker Harpoon · +2 SP · +50 Shards',
    },
    isComplete: (p) =>
      (p.tacticalStats?.encoreClears ?? 0) >= 2 ||
      (p.lexiconKills.OverclockedSovereignBoss ?? 0) +
        (p.lexiconKills.ShatteredHeartMonsterBoss ?? 0) >=
        2,
    progress: (p) => {
      const count = Math.min(
        2,
        Math.max(
          p.tacticalStats?.encoreClears ?? 0,
          (p.lexiconKills.OverclockedSovereignBoss ?? 0) +
            (p.lexiconKills.ShatteredHeartMonsterBoss ?? 0),
        ),
      );
      return { current: count, target: 2, label: `${count}/2 Encores` };
    },
  },
  // --- EXPANDED TACTICAL MASTERY TASKS (Shards, Bestiary XP & Relics — Balanced SP) ---
  {
    id: 'tac_crit_calibrator',
    category: 'Combat',
    title: 'Critical Fracture Calibration',
    detail: 'Land 300 Critical Hits across runs to refine lethal precision.',
    reward: {
      shards: 26,
      bestiaryXp: 120,
      summary: '+26 Shards · +120 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.totalCrits ?? 0) >= 300,
    progress: (p) => {
      const cur = Math.min(300, p.tacticalStats?.totalCrits ?? 0);
      return { current: cur, target: 300, label: `${cur}/300 Crits` };
    },
  },
  {
    id: 'tac_anvil_reforger',
    category: 'Archive Mastery',
    title: 'Lager Bot Regular',
    detail: 'Reforge relics 10 times at Lager Bot’s Forge to tune corrupt affixes.',
    reward: {
      shards: 32,
      bestiaryXp: 95,
      summary: '+32 Shards · +95 Bestiary XP',
    },
    isComplete: (p) => (p.totalReforges ?? 0) >= 10,
    progress: (p) => {
      const cur = Math.min(10, p.totalReforges ?? 0);
      return { current: cur, target: 10, label: `${cur}/10 Reforges` };
    },
  },
  {
    id: 'tac_satchel_architect_6',
    category: 'Archive Mastery',
    title: 'Obsidian Satchel Gridmaster',
    detail: 'Slot 6 or more relics simultaneously inside your Glitch-Satchel.',
    reward: {
      shards: 36,
      bestiaryXp: 110,
      unlockItemId: 'VoidCrystalCore',
      unlockItemRarity: 'Rare',
      summary: 'Unlocks Rare Void Crystal Core · +36 Shards · +110 Bestiary XP',
    },
    isComplete: (p) => p.equippedGrid.length >= 6,
    progress: (p) => {
      const cur = Math.min(6, p.equippedGrid.length);
      return { current: cur, target: 6, label: `${cur}/6 Relics` };
    },
  },
  {
    id: 'tac_seal_challenger',
    category: 'Extraction',
    title: 'Cursed Seal Bearer',
    detail: 'Unlock Rift Contract Seal III by conquering stacked Seal runs.',
    reward: {
      shards: 48,
      bestiaryXp: 180,
      summary: '+48 Shards · +180 Bestiary XP',
    },
    isComplete: (p) => (p.unlockedContractTier ?? 1) >= 3,
    progress: (p) => {
      const cur = Math.min(3, p.unlockedContractTier ?? 1);
      return { current: cur, target: 3, label: `Seal ${cur}/3` };
    },
  },
  {
    id: 'tac_boost_virtuoso',
    category: 'Combat',
    title: 'Overdrive Virtuoso',
    detail: 'Cast your Active Boost 75 times across live runs.',
    reward: {
      shards: 42,
      bestiaryXp: 160,
      summary: '+42 Shards · +160 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.boostsCast ?? 0) >= 75,
    progress: (p) => {
      const cur = Math.min(75, p.tacticalStats?.boostsCast ?? 0);
      return { current: cur, target: 75, label: `${cur}/75 Casts` };
    },
  },
  {
    id: 'tac_apex_shrine_warden',
    category: 'Extraction',
    title: 'Blood-Altar Zealot',
    detail: 'Survive and complete 25 Cursed Risk Shrine rites across your career.',
    reward: {
      sp: 1,
      shards: 65,
      bestiaryXp: 260,
      summary: '+1 SP · +65 Shards · +260 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.shrinesCleared ?? 0) >= 25,
    progress: (p) => {
      const cur = Math.min(25, p.tacticalStats?.shrinesCleared ?? 0);
      return { current: cur, target: 25, label: `${cur}/25 Shrines` };
    },
  },
];

/**
 * Per-Enemy Bestiary Kill Mastery Milestones (4 Long-Term Claimable Tiers!)
 * - Standard foes: 10 / 50 / 1,000 / 10,000 kills
 * - Bosses & Mini-Bosses: 10 / 50 / 250 / 1,000 kills
 */
export function getEnemyBestiaryMilestones(archetype: EnemyArchetype): EnemyBestiaryMilestone[] {
  const def = ENEMY_CATALOG[archetype];
  if (def.isBoss || def.isMiniBoss || def.isMonsterBoss) {
    return [
      {
        id: `bestiary_${archetype}_t1`,
        tier: 1,
        tierLabel: 'Tier I · Breaker',
        targetKills: 10,
        title: `Slay 10 ${def.name}s`,
        reward: {
          sp: 1,
          shards: 26,
          bestiaryXp: 110,
          summary: '+1 SP · +26 Shards · +110 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t2`,
        tier: 2,
        tierLabel: 'Tier II · Slayer',
        targetKills: 50,
        title: `Slay 50 ${def.name}s`,
        reward: {
          sp: 2,
          shards: 62,
          bestiaryXp: 280,
          summary: '+2 SP · +62 Shards · +280 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t3`,
        tier: 3,
        tierLabel: 'Tier III · Executioner',
        targetKills: 250,
        title: `Slay 250 ${def.name}s`,
        reward: {
          sp: 3,
          shards: 135,
          bestiaryXp: 680,
          summary: '+3 SP · +135 Shards · +680 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t4`,
        tier: 4,
        tierLabel: 'Tier IV · Sovereign',
        targetKills: 1000,
        title: `Slay 1,000 ${def.name}s`,
        reward: {
          sp: 4,
          shards: 280,
          bestiaryXp: 1600,
          summary: '+4 SP · +280 Shards · +1,600 Bestiary XP',
        },
      },
    ];
  }

  return [
    {
      id: `bestiary_${archetype}_t1`,
      tier: 1,
      tierLabel: 'Tier I · Recon',
      targetKills: 10,
      title: `Purge 10 ${def.name}s`,
      reward: {
        shards: 8,
        bestiaryXp: 35,
        summary: '+8 Shards · +35 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t2`,
      tier: 2,
      tierLabel: 'Tier II · Hunter',
      targetKills: 50,
      title: `Purge 50 ${def.name}s`,
      reward: {
        sp: 1,
        shards: 22,
        bestiaryXp: 90,
        summary: '+1 SP · +22 Shards · +90 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t3`,
      tier: 3,
      tierLabel: 'Tier III · Purge',
      targetKills: 1000,
      title: `Exterminate 1,000 ${def.name}s`,
      reward: {
        sp: 2,
        shards: 60,
        bestiaryXp: 320,
        summary: '+2 SP · +60 Shards · +320 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t4`,
      tier: 4,
      tierLabel: 'Tier IV · Apex',
      targetKills: 10000,
      title: `Annihilate 10,000 ${def.name}s`,
      reward: {
        sp: 3,
        shards: 140,
        bestiaryXp: 900,
        summary: '+3 SP · +140 Shards · +900 Bestiary XP',
      },
    },
  ];
}

export const BESTIARY_MAX_LEVEL = 25;

/** Cumulative XP threshold required to reach Bestiary Level `lvl` (lvl 1 = 0 XP). */
export function xpThresholdForBestiaryLevel(lvl: number): number {
  if (lvl <= 1) return 0;
  let total = 0;
  for (let i = 1; i < lvl; i += 1) {
    total += Math.round(70 + (i - 1) * 85 + Math.pow(i - 1, 2) * 18);
  }
  return total;
}

export function getBestiaryLevelReward(level: number): ProgressionReward {
  const isMilestone = level % 5 === 0;
  const sp = isMilestone ? 2 : 1;
  const shards = 10 + level * 4;
  return {
    sp,
    shards,
    summary: `+${sp} SP · +${shards} Shards`,
  };
}

/**
 * Computes Overall Bestiary Mastery Level (1-25), XP bar, unclaimed level rewards,
 * and permanent passive combat perks derived from Bestiary progression.
 */
export function computeBestiaryProgress(profile: PlayerProfile): BestiaryPassiveBonuses {
  let killXp = 0;
  for (const arch of Object.keys(ENEMY_CATALOG) as EnemyArchetype[]) {
    const kills = profile.lexiconKills[arch] ?? 0;
    if (kills <= 0) continue;
    const def = ENEMY_CATALOG[arch];
    const perKill = def.isBoss || def.isMiniBoss || def.isMonsterBoss ? 12 : 1;
    killXp += kills * perKill;
  }

  const totalXp = killXp + (profile.bestiaryBonusXp ?? 0);

  let level = 1;
  while (level < BESTIARY_MAX_LEVEL && totalXp >= xpThresholdForBestiaryLevel(level + 1)) {
    level += 1;
  }

  const floorXp = xpThresholdForBestiaryLevel(level);
  const ceilXp =
    level >= BESTIARY_MAX_LEVEL ? floorXp : xpThresholdForBestiaryLevel(level + 1);
  const currentLevelXp = Math.max(0, totalXp - floorXp);
  const nextLevelXp = Math.max(1, ceilXp - floorXp);

  const claimedLevels = new Set(profile.claimedBestiaryLevelRewards ?? []);
  const unclaimedLevels: number[] = [];
  for (let l = 2; l <= level; l += 1) {
    if (!claimedLevels.has(l)) unclaimedLevels.push(l);
  }

  const ranksAboveBase = Math.max(0, level - 1);
  return {
    level,
    maxLevel: BESTIARY_MAX_LEVEL,
    totalXp,
    currentLevelXp,
    nextLevelXp,
    critChance: Number((ranksAboveBase * 0.5).toFixed(1)),
    maxHpPct: ranksAboveBase * 2,
    bossDamagePct: Number((ranksAboveBase * 2.5).toFixed(1)),
    relicLuckPct: ranksAboveBase * 2,
    unclaimedLevels,
  };
}

/**
 * EXPANDED ARCHIVE ACHIEVEMENTS
 * - Per-Skill Kill Mastery Ladders across all 9 Core Skills (10 / 50 / 1,000 / 10,000 kills)
 * - Critical Mastery, Total Purge, Boss Mastery (10 / 50 / 250 / 1,000), & Extraction Feats
 */
function buildSkillKillAchievements(): ArchiveAchievementEntry[] {
  const tiers: Array<{
    tier: 1 | 2 | 3 | 4;
    label: string;
    target: number;
    sp: number;
    shards: number;
    bestiaryXp: number;
  }> = [
    { tier: 1, label: 'Tier I', target: 25, sp: 0, shards: 8, bestiaryXp: 30 },
    { tier: 2, label: 'Tier II', target: 150, sp: 1, shards: 22, bestiaryXp: 85 },
    { tier: 3, label: 'Tier III', target: 1000, sp: 2, shards: 62, bestiaryXp: 300 },
    { tier: 4, label: 'Tier IV', target: 10000, sp: 3, shards: 150, bestiaryXp: 900 },
  ];

  const entries: ArchiveAchievementEntry[] = [];
  for (const skillId of ALL_CORE_SKILL_IDS) {
    const sk = CORE_SKILLS[skillId];
    for (const t of tiers) {
      const parts: string[] = [];
      if (t.sp > 0) parts.push(`+${t.sp} SP`);
      parts.push(`+${t.shards.toLocaleString()} Shards`);
      parts.push(`+${t.bestiaryXp} Bestiary XP`);
      entries.push({
        id: `ach_skill_${skillId}_t${t.tier}`,
        category: 'Skill Mastery',
        tier: t.tier,
        tierLabel: t.label,
        skillId,
        title: `${sk.name} · ${t.target.toLocaleString()} Kills`,
        detail: `Slay ${t.target.toLocaleString()} Glitchverse foes with ${sk.name} killing blows.`,
        target: t.target,
        reward: {
          sp: t.sp || undefined,
          shards: t.shards,
          bestiaryXp: t.bestiaryXp,
          summary: parts.join(' · '),
        },
        getCurrent: (p) => p.tacticalStats?.skillKills?.[skillId] ?? 0,
      });
    }
  }
  return entries;
}

export const ARCHIVE_ACHIEVEMENTS: ArchiveAchievementEntry[] = [
  ...buildSkillKillAchievements(),

  // Critical Mastery Ladder
  {
    id: 'ach_crits_t1',
    category: 'Combat & Crits',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Precision Fracture (50 Crits)',
    detail: 'Land 50 Critical Hits across any archive runs.',
    target: 50,
    reward: { shards: 12, bestiaryXp: 45, summary: '+12 Shards · +45 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t2',
    category: 'Combat & Crits',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Lethal Cadence (500 Crits)',
    detail: 'Land 500 Critical Hits across any archive runs.',
    target: 500,
    reward: { sp: 1, shards: 32, bestiaryXp: 140, summary: '+1 SP · +32 Shards · +140 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t3',
    category: 'Combat & Crits',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Heartseeker Overload (5,000 Crits)',
    detail: 'Land 5,000 Critical Hits across any archive runs.',
    target: 5000,
    reward: { sp: 2, shards: 95, bestiaryXp: 460, summary: '+2 SP · +95 Shards · +460 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t4',
    category: 'Combat & Crits',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Singularity Edge (25,000 Crits)',
    detail: 'Land 25,000 Critical Hits across your GlitchBorn career.',
    target: 25000,
    reward: {
      sp: 4,
      shards: 220,
      bestiaryXp: 1200,
      summary: '+4 SP · +220 Shards · +1,200 Bestiary XP',
    },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },

  // Total Purge Ladder
  {
    id: 'ach_purge_t1',
    category: 'Combat & Crits',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Static Sweeper (100 Kills)',
    detail: 'Purge 100 total Glitchverse foes across all archives.',
    target: 100,
    reward: { shards: 14, bestiaryXp: 60, summary: '+14 Shards · +60 Bestiary XP' },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t2',
    category: 'Combat & Crits',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Crypt Reclaimer (1,000 Kills)',
    detail: 'Purge 1,000 total Glitchverse foes across all archives.',
    target: 1000,
    reward: { sp: 2, shards: 55, bestiaryXp: 280, summary: '+2 SP · +55 Shards · +280 Bestiary XP' },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t3',
    category: 'Combat & Crits',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Cathedral Scourge (10,000 Kills)',
    detail: 'Purge 10,000 total Glitchverse foes across all archives.',
    target: 10000,
    reward: {
      sp: 3,
      shards: 170,
      bestiaryXp: 900,
      summary: '+3 SP · +170 Shards · +900 Bestiary XP',
    },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t4',
    category: 'Combat & Crits',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Glitchverse Extinction (50,000 Kills)',
    detail: 'Purge 50,000 total Glitchverse foes across your career.',
    target: 50000,
    reward: {
      sp: 5,
      shards: 380,
      bestiaryXp: 2100,
      summary: '+5 SP · +380 Shards · +2,100 Bestiary XP',
    },
    getCurrent: (p) => p.totalKills,
  },

  // Boss Mastery Ladder (10 / 50 / 250 / 1,000)
  {
    id: 'ach_boss_t1',
    category: 'Boss Feats',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Crownbreaker (10 Bosses)',
    detail: 'Defeat 10 Mini-Bosses, Main Bosses, or Encore Bosses.',
    target: 10,
    reward: {
      sp: 1,
      shards: 34,
      bestiaryXp: 140,
      summary: '+1 SP · +34 Shards · +140 Bestiary XP',
    },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t2',
    category: 'Boss Feats',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Warden Nemesis (50 Bosses)',
    detail: 'Defeat 50 Mini-Bosses, Main Bosses, or Encore Bosses.',
    target: 50,
    reward: {
      sp: 2,
      shards: 82,
      bestiaryXp: 350,
      summary: '+2 SP · +82 Shards · +350 Bestiary XP',
    },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t3',
    category: 'Boss Feats',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Regicide Engine (250 Bosses)',
    detail: 'Defeat 250 Mini-Bosses, Main Bosses, or Encore Bosses.',
    target: 250,
    reward: {
      sp: 3,
      shards: 185,
      bestiaryXp: 850,
      summary: '+3 SP · +185 Shards · +850 Bestiary XP',
    },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t4',
    category: 'Boss Feats',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Sovereign Ender (1,000 Bosses)',
    detail: 'Defeat 1,000 Bosses across the Glitchverse.',
    target: 1000,
    reward: {
      sp: 5,
      shards: 420,
      bestiaryXp: 2100,
      summary: '+5 SP · +420 Shards · +2,100 Bestiary XP',
    },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },

  // Extraction & Shrine Feats
  {
    id: 'ach_extract_t1',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Signal Runner (5 Extractions)',
    detail: 'Extract safely from 5 archive runs.',
    target: 5,
    reward: { sp: 1, shards: 24, bestiaryXp: 90, summary: '+1 SP · +24 Shards · +90 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_extract_t2',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Veteran Courier (25 Extractions)',
    detail: 'Extract safely from 25 archive runs.',
    target: 25,
    reward: { sp: 2, shards: 68, bestiaryXp: 290, summary: '+2 SP · +68 Shards · +290 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_shrine_t1',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Altar Defier (10 Shrines)',
    detail: 'Ignite and survive 10 Risk Shrines during runs.',
    target: 10,
    reward: { sp: 1, shards: 28, bestiaryXp: 120, summary: '+1 SP · +28 Shards · +120 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_shrine_t2',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Cataclysm Caller (50 Shrines)',
    detail: 'Ignite and survive 50 Risk Shrines during runs.',
    target: 50,
    reward: { sp: 2, shards: 90, bestiaryXp: 400, summary: '+2 SP · +90 Shards · +400 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_song_feed_king',
    category: 'Boss Feats',
    tier: 1,
    tierLabel: 'Song Clear',
    title: 'Feed King Dethroned',
    detail: 'Survive the full Feed King broadcast and defeat the Feed King Main Boss.',
    target: 1,
    reward: { sp: 2, shards: 45, bestiaryXp: 180, summary: '+2 SP · +45 Shards · +180 Bestiary XP' },
    getCurrent: (p) => Math.max(p.lexiconKills.FeedKingMainBoss ?? 0, p.tacticalStats?.feedKingClears ?? 0),
  },
  {
    id: 'ach_song_fateful',
    category: 'Boss Feats',
    tier: 2,
    tierLabel: 'Song Clear',
    title: 'ER Discharged',
    detail: 'Endure all 3:32 of Fateful in the Glitched ER and defeat the Waiting Room Reaper.',
    target: 1,
    reward: { sp: 2, shards: 60, bestiaryXp: 240, summary: '+2 SP · +60 Shards · +240 Bestiary XP' },
    getCurrent: (p) => Math.max(p.lexiconKills.WaitingRoomReaperBoss ?? 0, p.tacticalStats?.fatefulClears ?? 0),
  },
  {
    id: 'ach_halfway_tactician',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Milestone',
    title: 'Smart Retreat (3 Halfway Extracts)',
    detail: 'Bank your haul safely via the 50% Halfway Extraction Portal 3 times to build strength.',
    target: 3,
    reward: { sp: 1, shards: 26, bestiaryXp: 110, summary: '+1 SP · +26 Shards · +110 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.halfwayExtracts ?? 0,
  },
  {
    id: 'ach_high_risk_clear',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Milestone',
    title: 'Against the Odds (3 High-Risk Extracts)',
    detail: 'Extract safely on Risk Tier +1 or higher 3 times.',
    target: 3,
    reward: { sp: 2, shards: 72, bestiaryXp: 300, summary: '+2 SP · +72 Shards · +300 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.highRiskExtracts ?? 0,
  },

  // --- EXPANDED ARCHIVE ACHIEVEMENTS (Deep Replayability · Tight SP & Shard Economy) ---
  {
    id: 'ach_reforge_t1',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Sparks on the Anvil (5 Reforges)',
    detail: 'Reforge relic affixes 5 times at Lager Bot’s Forge.',
    target: 5,
    reward: { shards: 18, bestiaryXp: 60, summary: '+18 Shards · +60 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t2',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Runesmith Obsession (25 Reforges)',
    detail: 'Reforge relic affixes 25 times in pursuit of peak stat rolls.',
    target: 25,
    reward: { shards: 52, bestiaryXp: 190, summary: '+52 Shards · +190 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t3',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Master of the Static Forge (75 Reforges)',
    detail: 'Reforge relic affixes 75 times at Lager Bot’s anvil.',
    target: 75,
    reward: { sp: 1, shards: 115, bestiaryXp: 460, summary: '+1 SP · +115 Shards · +460 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_boosts_t1',
    category: 'Combat & Crits',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Surge Initiate (25 Boosts)',
    detail: 'Trigger Active Boosts 25 times in live combat.',
    target: 25,
    reward: { shards: 16, bestiaryXp: 70, summary: '+16 Shards · +70 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t2',
    category: 'Combat & Crits',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Tempo Overclocker (150 Boosts)',
    detail: 'Trigger Active Boosts 150 times across your runs.',
    target: 150,
    reward: { shards: 54, bestiaryXp: 230, summary: '+54 Shards · +230 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t3',
    category: 'Combat & Crits',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Perpetual Overdrive (500 Boosts)',
    detail: 'Trigger Active Boosts 500 times across your GlitchBorn career.',
    target: 500,
    reward: { sp: 1, shards: 125, bestiaryXp: 520, summary: '+1 SP · +125 Shards · +520 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_contracts_t1',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Seal Breaker (Unlock Seal III)',
    detail: 'Conquer stacked Rift Contracts to unlock Seal III · Blood Tithe.',
    target: 3,
    reward: { shards: 46, bestiaryXp: 190, summary: '+46 Shards · +190 Bestiary XP' },
    getCurrent: (p) => p.unlockedContractTier ?? 1,
  },
  {
    id: 'ach_contracts_t2',
    category: 'Extraction',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Five-Seal Sovereign (Unlock Seal V)',
    detail: 'Master stacked Rift Contracts all the way to Seal V · Blighted Aether.',
    target: 5,
    reward: { sp: 1, shards: 125, bestiaryXp: 540, summary: '+1 SP · +125 Shards · +540 Bestiary XP' },
    getCurrent: (p) => p.unlockedContractTier ?? 1,
  },
  {
    id: 'ach_encore_ladder_t1',
    category: 'Boss Feats',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Encore Challenger (5 Encore Clears)',
    detail: 'Complete 5 Encore Loop extractions across any archive.',
    target: 5,
    reward: { shards: 68, bestiaryXp: 280, summary: '+68 Shards · +280 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.encoreClears ?? 0,
  },
  {
    id: 'ach_encore_ladder_t2',
    category: 'Boss Feats',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Endless Broadcast Legend (20 Encore Clears)',
    detail: 'Complete 20 Encore Loop extractions across the Glitchverse.',
    target: 20,
    reward: { sp: 1, shards: 185, bestiaryXp: 820, summary: '+1 SP · +185 Shards · +820 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.encoreClears ?? 0,
  },
  {
    id: 'ach_extract_t3',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Phantom Smuggler (75 Extractions)',
    detail: 'Extract safely from 75 archive runs.',
    target: 75,
    reward: { shards: 120, bestiaryXp: 520, summary: '+120 Shards · +520 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_relic_arsenal',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Milestone',
    title: 'Relic Curator (12 Relics Owned)',
    detail: 'Hold 12 or more combined relics across your Glitch-Satchel and Sanctuary Stash.',
    target: 12,
    reward: { shards: 36, bestiaryXp: 150, summary: '+36 Shards · +150 Bestiary XP' },
    getCurrent: (p) => p.equippedGrid.length + p.hubStash.length,
  },
];

export function countUnclaimedBounties(profile: PlayerProfile): number {
  const claimed = new Set(profile.claimedBountyIds ?? []);
  return GLITCH_BOUNTIES.filter((b) => b.isComplete(profile) && !claimed.has(b.id)).length;
}

export function countUnclaimedAchievements(profile: PlayerProfile): number {
  const claimed = new Set(profile.claimedAchievementIds ?? []);
  return ARCHIVE_ACHIEVEMENTS.filter(
    (a) => a.getCurrent(profile) >= a.target && !claimed.has(a.id),
  ).length;
}

export function countUnclaimedTacticalTasks(profile: PlayerProfile): number {
  const claimed = new Set(profile.claimedBestiaryIds ?? []);
  return TACTICAL_MASTERY_TASKS.filter(
    (task) => task.isComplete(profile) && !claimed.has(task.id),
  ).length;
}

export function countUnclaimedFoeRewards(profile: PlayerProfile): number {
  const claimed = new Set(profile.claimedBestiaryIds ?? []);
  let total = 0;
  for (const arch of Object.keys(ENEMY_CATALOG) as EnemyArchetype[]) {
    const kills = profile.lexiconKills[arch] ?? 0;
    for (const m of getEnemyBestiaryMilestones(arch)) {
      if (kills >= m.targetKills && !claimed.has(m.id)) total += 1;
    }
  }
  total += computeBestiaryProgress(profile).unclaimedLevels.length;
  return total;
}

export function countUnclaimedBestiary(profile: PlayerProfile): number {
  return (
    countUnclaimedFoeRewards(profile) +
    countUnclaimedTacticalTasks(profile) +
    countUnclaimedAchievements(profile)
  );
}
