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
    unlockCondition: 'Complete 3 Cursed Risk Shrine rites and claim Risk Shrine Consecrator',
    description:
      'Igniting a Risk Shrine or defeating a Boss immediately restores 14% Max HP and 20% Max MP.',
  },
  overclock_reflex: {
    id: 'overclock_reflex',
    title: 'Overclock Reflex',
    shortTag: 'SURGE',
    accent: '#38BDF8',
    triggerText: 'Passive · Triggers when taking a heavy hit (12s CD)',
    unlockCondition: 'Complete 1 Halfway Extraction and claim Tactical Mid-Song Evac',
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
      return (profile.tacticalStats?.shrinesCleared ?? 0) >= 3;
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
  tier: 1 | 2 | 3 | 4 | 5 | 6;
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
  tier: 1 | 2 | 3 | 4 | 5 | 6;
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
 * CLAIMABLE GLITCHVERSE BOUNTIES (Exclusive Weapon Unlocks, Modest SP & Shards — Deduplicated from Tactical Tasks)
 */
export const GLITCH_BOUNTIES: GlitchBountyEntry[] = [
  {
    id: 'bounty_first_extract',
    category: 'Glitchverse',
    title: 'First Clean Extraction',
    detail: 'Survive and bank your haul through any Halfway or Track Extraction Rift.',
    reward: {
      sp: 1,
      shards: 8,
      summary: '+1 SP · +8 Shards',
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
      shards: 8,
      unlockItemId: 'WraithboneScythe',
      unlockItemRarity: 'Rare',
      summary: 'Unlocks Rare Wraithbone Scythe · +8 Shards',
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
      shards: 8,
      bestiaryXp: 35,
      summary: '+8 Shards · +35 Bestiary XP',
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
      shards: 10,
      bestiaryXp: 45,
      summary: '+10 Shards · +45 Bestiary XP',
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
      shards: 14,
      unlockItemId: 'SovereignCrownLance',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Epic Sovereign Crown-Lance · +1 SP · +14 Shards',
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
      shards: 18,
      unlockItemId: 'TidebreakerHarpoon',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Epic Tidebreaker Harpoon · +1 SP · +18 Shards',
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
      shards: 10,
      bestiaryXp: 40,
      summary: '+10 Shards · +40 Bestiary XP',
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
      sp: 1,
      shards: 16,
      unlockItemId: 'AbyssalResonator',
      unlockItemRarity: 'Epic',
      summary: 'Unlocks Epic Abyssal Resonator · +1 SP · +16 Shards',
    },
    isComplete: (p) => p.totalKills >= 250,
    progress: (p) => {
      const cur = Math.min(250, p.totalKills);
      return { current: cur, target: 250, label: `${cur}/250 Purged` };
    },
  },
];

/**
 * TACTICAL BESTIARY MASTERY TASKS (Exclusive Home of all 4 Passive Combat Abilities + Scaled Milestones)
 */
export const TACTICAL_MASTERY_TASKS: TacticalMasteryTask[] = [
  {
    id: 'tac_purge_25',
    category: 'Combat',
    title: 'First Blood Telemetry',
    detail: 'Purge 25 total foes to calibrate Executioner targeting.',
    reward: {
      shards: 6,
      unlockAbilityId: 'executioners_mark',
      summary: "Unlocks Passive Ability: Executioner's Mark · +6 Shards",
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
      shards: 10,
      unlockAbilityId: 'void_echo_pulse',
      summary: 'Unlocks Passive Ability: Void Echo Pulse · +10 Shards',
    },
    isComplete: (p) => p.totalKills >= 100,
    progress: (p) => {
      const cur = Math.min(100, p.totalKills);
      return { current: cur, target: 100, label: `${cur}/100 Kills` };
    },
  },
  {
    id: 'tac_shrines_3',
    category: 'Extraction',
    title: 'Risk Shrine Consecrator',
    detail: 'Complete 3 Cursed Risk Shrine rites across your runs.',
    reward: {
      shards: 12,
      unlockAbilityId: 'sanguine_harvest',
      summary: 'Unlocks Passive Ability: Sanguine Harvest · +12 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.shrinesCleared ?? 0) >= 3,
    progress: (p) => {
      const cur = Math.min(3, p.tacticalStats?.shrinesCleared ?? 0);
      return { current: cur, target: 3, label: `${cur}/3 Shrines` };
    },
  },
  {
    id: 'tac_halfway_extract',
    category: 'Extraction',
    title: 'Tactical Mid-Song Evac',
    detail: 'Extract safely through a 50% Halfway Extraction Portal 1 time.',
    reward: {
      shards: 12,
      unlockAbilityId: 'overclock_reflex',
      summary: 'Unlocks Passive Ability: Overclock Reflex · +12 Shards',
    },
    isComplete: (p) => (p.tacticalStats?.halfwayExtracts ?? 0) >= 1,
    progress: (p) => {
      const cur = Math.min(1, p.tacticalStats?.halfwayExtracts ?? 0);
      return { current: cur, target: 1, label: `${cur}/1 Mid-Song Evac` };
    },
  },
  {
    id: 'tac_boost_5',
    category: 'Combat',
    title: 'Active Boost Ignition',
    detail: 'Activate any Active Boost 20 times across runs to master arcane surge weaving.',
    reward: {
      shards: 10,
      bestiaryXp: 55,
      summary: '+10 Shards · +55 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.boostsCast ?? 0) >= 20,
    progress: (p) => {
      const cur = Math.min(20, p.tacticalStats?.boostsCast ?? 0);
      return { current: cur, target: 20, label: `${cur}/20 Boosts` };
    },
  },
  {
    id: 'tac_boss_slayer',
    category: 'Archive Mastery',
    title: 'Warden Breaker',
    detail: 'Slay 10 Mini-Bosses or Archive Main Bosses across your runs.',
    reward: {
      sp: 1,
      shards: 18,
      bestiaryXp: 90,
      summary: '+1 SP · +18 Shards · +90 Bestiary XP',
    },
    isComplete: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0) >= 10,
    progress: (p) => {
      const cur = Math.min(10, Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0));
      return { current: cur, target: 10, label: `${cur}/10 Bosses` };
    },
  },
  {
    id: 'tac_high_risk',
    category: 'Extraction',
    title: 'High-Risk Courier',
    detail: 'Complete 5 extractions on Risk Tier 1 or higher.',
    reward: {
      sp: 1,
      shards: 22,
      bestiaryXp: 110,
      summary: '+1 SP · +22 Shards · +110 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.highRiskExtracts ?? 0) >= 5,
    progress: (p) => {
      const cur = Math.min(5, p.tacticalStats?.highRiskExtracts ?? 0);
      return { current: cur, target: 5, label: `${cur}/5 Risk Extracts` };
    },
  },
  {
    id: 'tac_encore_master',
    category: 'Archive Mastery',
    title: 'Encore Survivor',
    detail: 'Complete 3 Encore Loop extractions or defeat 3 Encore Monster Bosses.',
    reward: {
      sp: 1,
      shards: 28,
      bestiaryXp: 140,
      summary: '+1 SP · +28 Shards · +140 Bestiary XP',
    },
    isComplete: (p) =>
      (p.tacticalStats?.encoreClears ?? 0) >= 3 ||
      (p.lexiconKills.OverclockedSovereignBoss ?? 0) +
        (p.lexiconKills.ShatteredHeartMonsterBoss ?? 0) >=
        3,
    progress: (p) => {
      const count = Math.min(
        3,
        Math.max(
          p.tacticalStats?.encoreClears ?? 0,
          (p.lexiconKills.OverclockedSovereignBoss ?? 0) +
            (p.lexiconKills.ShatteredHeartMonsterBoss ?? 0),
        ),
      );
      return { current: count, target: 3, label: `${count}/3 Encores` };
    },
  },
  // --- EXPANDED TACTICAL MASTERY TASKS (Modest Shards & Bestiary XP) ---
  {
    id: 'tac_crit_calibrator',
    category: 'Combat',
    title: 'Critical Fracture Calibration',
    detail: 'Land 500 Critical Hits across runs to refine lethal precision.',
    reward: {
      shards: 16,
      bestiaryXp: 70,
      summary: '+16 Shards · +70 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.totalCrits ?? 0) >= 500,
    progress: (p) => {
      const cur = Math.min(500, p.tacticalStats?.totalCrits ?? 0);
      return { current: cur, target: 500, label: `${cur}/500 Crits` };
    },
  },
  {
    id: 'tac_anvil_reforger',
    category: 'Archive Mastery',
    title: 'Lager Bot Regular',
    detail: 'Reforge relics 15 times at Lager Bot’s Forge to tune corrupt affixes.',
    reward: {
      shards: 18,
      bestiaryXp: 65,
      summary: '+18 Shards · +65 Bestiary XP',
    },
    isComplete: (p) => (p.totalReforges ?? 0) >= 15,
    progress: (p) => {
      const cur = Math.min(15, p.totalReforges ?? 0);
      return { current: cur, target: 15, label: `${cur}/15 Reforges` };
    },
  },
  {
    id: 'tac_satchel_architect_6',
    category: 'Archive Mastery',
    title: 'Obsidian Satchel Gridmaster',
    detail: 'Slot 6 or more relics simultaneously inside your Glitch-Satchel.',
    reward: {
      shards: 20,
      bestiaryXp: 75,
      summary: '+20 Shards · +75 Bestiary XP',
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
      shards: 26,
      bestiaryXp: 110,
      summary: '+26 Shards · +110 Bestiary XP',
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
    detail: 'Cast your Active Boost 150 times across live runs.',
    reward: {
      shards: 24,
      bestiaryXp: 100,
      summary: '+24 Shards · +100 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.boostsCast ?? 0) >= 150,
    progress: (p) => {
      const cur = Math.min(150, p.tacticalStats?.boostsCast ?? 0);
      return { current: cur, target: 150, label: `${cur}/150 Casts` };
    },
  },
  {
    id: 'tac_apex_shrine_warden',
    category: 'Extraction',
    title: 'Blood-Altar Zealot',
    detail: 'Survive and complete 30 Cursed Risk Shrine rites across your career.',
    reward: {
      sp: 1,
      shards: 34,
      bestiaryXp: 150,
      summary: '+1 SP · +34 Shards · +150 Bestiary XP',
    },
    isComplete: (p) => (p.tacticalStats?.shrinesCleared ?? 0) >= 30,
    progress: (p) => {
      const cur = Math.min(30, p.tacticalStats?.shrinesCleared ?? 0);
      return { current: cur, target: 30, label: `${cur}/30 Shrines` };
    },
  },
];

/**
 * Per-Enemy Bestiary Kill Mastery Milestones (6 Long-Term Claimable Tiers!)
 * - Standard foes: 50 / 250 / 2,500 / 10,000 / 35,000 / 100,000 kills
 * - Bosses & Mini-Bosses: 10 / 25 / 75 / 200 / 400 / 750 kills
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
          shards: 12,
          bestiaryXp: 45,
          summary: '+12 Shards · +45 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t2`,
        tier: 2,
        tierLabel: 'Tier II · Slayer',
        targetKills: 25,
        title: `Slay 25 ${def.name}s`,
        reward: {
          sp: 1,
          shards: 24,
          bestiaryXp: 100,
          summary: '+1 SP · +24 Shards · +100 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t3`,
        tier: 3,
        tierLabel: 'Tier III · Executioner',
        targetKills: 75,
        title: `Slay 75 ${def.name}s`,
        reward: {
          sp: 1,
          shards: 48,
          bestiaryXp: 220,
          summary: '+1 SP · +48 Shards · +220 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t4`,
        tier: 4,
        tierLabel: 'Tier IV · Regicide',
        targetKills: 200,
        title: `Slay 200 ${def.name}s`,
        reward: {
          sp: 2,
          shards: 90,
          bestiaryXp: 460,
          summary: '+2 SP · +90 Shards · +460 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t5`,
        tier: 5,
        tierLabel: 'Tier V · Sovereign',
        targetKills: 400,
        title: `Slay 400 ${def.name}s`,
        reward: {
          sp: 2,
          shards: 150,
          bestiaryXp: 820,
          summary: '+2 SP · +150 Shards · +820 Bestiary XP',
        },
      },
      {
        id: `bestiary_${archetype}_t6`,
        tier: 6,
        tierLabel: 'Tier VI · Mythic Bane',
        targetKills: 750,
        title: `Slay 750 ${def.name}s`,
        reward: {
          sp: 3,
          shards: 240,
          bestiaryXp: 1400,
          summary: '+3 SP · +240 Shards · +1,400 Bestiary XP',
        },
      },
    ];
  }

  return [
    {
      id: `bestiary_${archetype}_t1`,
      tier: 1,
      tierLabel: 'Tier I · Recon',
      targetKills: 50,
      title: `Purge 50 ${def.name}s`,
      reward: {
        shards: 4,
        bestiaryXp: 15,
        summary: '+4 Shards · +15 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t2`,
      tier: 2,
      tierLabel: 'Tier II · Hunter',
      targetKills: 250,
      title: `Purge 250 ${def.name}s`,
      reward: {
        shards: 10,
        bestiaryXp: 40,
        summary: '+10 Shards · +40 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t3`,
      tier: 3,
      tierLabel: 'Tier III · Purge',
      targetKills: 2500,
      title: `Exterminate 2,500 ${def.name}s`,
      reward: {
        sp: 1,
        shards: 22,
        bestiaryXp: 105,
        summary: '+1 SP · +22 Shards · +105 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t4`,
      tier: 4,
      tierLabel: 'Tier IV · Scourge',
      targetKills: 10000,
      title: `Annihilate 10,000 ${def.name}s`,
      reward: {
        sp: 1,
        shards: 45,
        bestiaryXp: 240,
        summary: '+1 SP · +45 Shards · +240 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t5`,
      tier: 5,
      tierLabel: 'Tier V · Reclaimer',
      targetKills: 35000,
      title: `Eradicate 35,000 ${def.name}s`,
      reward: {
        sp: 2,
        shards: 85,
        bestiaryXp: 500,
        summary: '+2 SP · +85 Shards · +500 Bestiary XP',
      },
    },
    {
      id: `bestiary_${archetype}_t6`,
      tier: 6,
      tierLabel: 'Tier VI · Extinction',
      targetKills: 100000,
      title: `Obliterate 100,000 ${def.name}s`,
      reward: {
        sp: 2,
        shards: 150,
        bestiaryXp: 950,
        summary: '+2 SP · +150 Shards · +950 Bestiary XP',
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
  const sp = 1;
  const shards = 6 + level * 2;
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
 * EXPANDED 6-TIER ARCHIVE ACHIEVEMENTS (Tight Early Economy · Long-Term Progression)
 * - Per-Skill Kill Mastery Ladders across all 9 Core Skills (50 / 250 / 2,500 / 10,000 / 35,000 / 100,000 kills)
 * - Total Purge (50 / 250 / 2,500 / 10,000 / 35,000 / 100,000), Crits, Bosses, Extractions, Shrines, Reforges & Boosts
 */
function buildSkillKillAchievements(): ArchiveAchievementEntry[] {
  const tiers: Array<{
    tier: 1 | 2 | 3 | 4 | 5 | 6;
    label: string;
    target: number;
    sp: number;
    shards: number;
    bestiaryXp: number;
  }> = [
    { tier: 1, label: 'Tier I', target: 50, sp: 0, shards: 4, bestiaryXp: 15 },
    { tier: 2, label: 'Tier II', target: 250, sp: 0, shards: 8, bestiaryXp: 35 },
    { tier: 3, label: 'Tier III', target: 2500, sp: 1, shards: 18, bestiaryXp: 90 },
    { tier: 4, label: 'Tier IV', target: 10000, sp: 1, shards: 36, bestiaryXp: 210 },
    { tier: 5, label: 'Tier V', target: 35000, sp: 2, shards: 70, bestiaryXp: 450 },
    { tier: 6, label: 'Tier VI', target: 100000, sp: 2, shards: 130, bestiaryXp: 900 },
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

  // Critical Mastery Ladder (6 Tiers: 100 -> 500 -> 2,500 -> 10,000 -> 35,000 -> 100,000)
  {
    id: 'ach_crits_t1',
    category: 'Combat & Crits',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Precision Fracture (100 Crits)',
    detail: 'Land 100 Critical Hits across any archive runs.',
    target: 100,
    reward: { shards: 6, bestiaryXp: 20, summary: '+6 Shards · +20 Bestiary XP' },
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
    reward: { shards: 14, bestiaryXp: 55, summary: '+14 Shards · +55 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t3',
    category: 'Combat & Crits',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Heartseeker Overload (2,500 Crits)',
    detail: 'Land 2,500 Critical Hits across any archive runs.',
    target: 2500,
    reward: { sp: 1, shards: 28, bestiaryXp: 140, summary: '+1 SP · +28 Shards · +140 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t4',
    category: 'Combat & Crits',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Singularity Edge (10,000 Crits)',
    detail: 'Land 10,000 Critical Hits across your GlitchBorn career.',
    target: 10000,
    reward: { sp: 1, shards: 55, bestiaryXp: 320, summary: '+1 SP · +55 Shards · +320 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t5',
    category: 'Combat & Crits',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Fatal Resonance (35,000 Crits)',
    detail: 'Land 35,000 Critical Hits across your GlitchBorn career.',
    target: 35000,
    reward: { sp: 2, shards: 110, bestiaryXp: 650, summary: '+2 SP · +110 Shards · +650 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },
  {
    id: 'ach_crits_t6',
    category: 'Combat & Crits',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Absolute Surgical Apex (100,000 Crits)',
    detail: 'Land 100,000 Critical Hits across your GlitchBorn career.',
    target: 100000,
    reward: {
      sp: 3,
      shards: 200,
      bestiaryXp: 1200,
      summary: '+3 SP · +200 Shards · +1,200 Bestiary XP',
    },
    getCurrent: (p) => p.tacticalStats?.totalCrits ?? 0,
  },

  // Total Purge Ladder (6 Tiers: 50 -> 250 -> 2,500 -> 10,000 -> 35,000 -> 100,000)
  {
    id: 'ach_purge_t1',
    category: 'Combat & Crits',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Static Sweeper (50 Kills)',
    detail: 'Purge 50 total Glitchverse foes across all archives.',
    target: 50,
    reward: { shards: 5, bestiaryXp: 20, summary: '+5 Shards · +20 Bestiary XP' },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t2',
    category: 'Combat & Crits',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Crypt Reclaimer (250 Kills)',
    detail: 'Purge 250 total Glitchverse foes across all archives.',
    target: 250,
    reward: { shards: 12, bestiaryXp: 50, summary: '+12 Shards · +50 Bestiary XP' },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t3',
    category: 'Combat & Crits',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Signal Cleanser (2,500 Kills)',
    detail: 'Purge 2,500 total Glitchverse foes across all archives.',
    target: 2500,
    reward: { sp: 1, shards: 28, bestiaryXp: 145, summary: '+1 SP · +28 Shards · +145 Bestiary XP' },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t4',
    category: 'Combat & Crits',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Cathedral Scourge (10,000 Kills)',
    detail: 'Purge 10,000 total Glitchverse foes across all archives.',
    target: 10000,
    reward: {
      sp: 1,
      shards: 60,
      bestiaryXp: 340,
      summary: '+1 SP · +60 Shards · +340 Bestiary XP',
    },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t5',
    category: 'Combat & Crits',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Archive Annihilator (35,000 Kills)',
    detail: 'Purge 35,000 total Glitchverse foes across your career.',
    target: 35000,
    reward: {
      sp: 2,
      shards: 120,
      bestiaryXp: 700,
      summary: '+2 SP · +120 Shards · +700 Bestiary XP',
    },
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'ach_purge_t6',
    category: 'Combat & Crits',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Glitchverse Extinction (100,000 Kills)',
    detail: 'Purge 100,000 total Glitchverse foes across your career.',
    target: 100000,
    reward: {
      sp: 3,
      shards: 220,
      bestiaryXp: 1350,
      summary: '+3 SP · +220 Shards · +1,350 Bestiary XP',
    },
    getCurrent: (p) => p.totalKills,
  },

  // Boss Mastery Ladder (6 Tiers: 10 -> 25 -> 75 -> 200 -> 400 -> 750)
  {
    id: 'ach_boss_t1',
    category: 'Boss Feats',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Crownbreaker (10 Bosses)',
    detail: 'Defeat 10 Mini-Bosses, Main Bosses, or Encore Bosses.',
    target: 10,
    reward: { shards: 14, bestiaryXp: 50, summary: '+14 Shards · +50 Bestiary XP' },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t2',
    category: 'Boss Feats',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Warden Nemesis (25 Bosses)',
    detail: 'Defeat 25 Mini-Bosses, Main Bosses, or Encore Bosses.',
    target: 25,
    reward: { sp: 1, shards: 26, bestiaryXp: 110, summary: '+1 SP · +26 Shards · +110 Bestiary XP' },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t3',
    category: 'Boss Feats',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Regicide Engine (75 Bosses)',
    detail: 'Defeat 75 Mini-Bosses, Main Bosses, or Encore Bosses.',
    target: 75,
    reward: { sp: 1, shards: 54, bestiaryXp: 260, summary: '+1 SP · +54 Shards · +260 Bestiary XP' },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t4',
    category: 'Boss Feats',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Throne Shatterer (200 Bosses)',
    detail: 'Defeat 200 Bosses across the Glitchverse.',
    target: 200,
    reward: { sp: 2, shards: 100, bestiaryXp: 520, summary: '+2 SP · +100 Shards · +520 Bestiary XP' },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t5',
    category: 'Boss Feats',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Sovereign Ender (400 Bosses)',
    detail: 'Defeat 400 Bosses across the Glitchverse.',
    target: 400,
    reward: { sp: 2, shards: 165, bestiaryXp: 900, summary: '+2 SP · +165 Shards · +900 Bestiary XP' },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },
  {
    id: 'ach_boss_t6',
    category: 'Boss Feats',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Eternal Deicide (750 Bosses)',
    detail: 'Defeat 750 Bosses across the Glitchverse.',
    target: 750,
    reward: {
      sp: 3,
      shards: 260,
      bestiaryXp: 1500,
      summary: '+3 SP · +260 Shards · +1,500 Bestiary XP',
    },
    getCurrent: (p) => Math.max(totalBossKills(p), p.tacticalStats?.bossesSlain ?? 0),
  },

  // Extraction Ladder (6 Tiers: 5 -> 15 -> 40 -> 100 -> 250 -> 500)
  {
    id: 'ach_extract_t1',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Signal Runner (5 Extractions)',
    detail: 'Extract safely from 5 archive runs.',
    target: 5,
    reward: { shards: 10, bestiaryXp: 40, summary: '+10 Shards · +40 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_extract_t2',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Veteran Courier (15 Extractions)',
    detail: 'Extract safely from 15 archive runs.',
    target: 15,
    reward: { sp: 1, shards: 22, bestiaryXp: 95, summary: '+1 SP · +22 Shards · +95 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_extract_t3',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Phantom Smuggler (40 Extractions)',
    detail: 'Extract safely from 40 archive runs.',
    target: 40,
    reward: { sp: 1, shards: 45, bestiaryXp: 210, summary: '+1 SP · +45 Shards · +210 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_extract_t4',
    category: 'Extraction',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Archive Ghost (100 Extractions)',
    detail: 'Extract safely from 100 archive runs.',
    target: 100,
    reward: { sp: 1, shards: 85, bestiaryXp: 420, summary: '+1 SP · +85 Shards · +420 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_extract_t5',
    category: 'Extraction',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Rift Sovereign (250 Extractions)',
    detail: 'Extract safely from 250 archive runs.',
    target: 250,
    reward: { sp: 2, shards: 140, bestiaryXp: 750, summary: '+2 SP · +140 Shards · +750 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },
  {
    id: 'ach_extract_t6',
    category: 'Extraction',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Immortal Courier (500 Extractions)',
    detail: 'Extract safely from 500 archive runs.',
    target: 500,
    reward: { sp: 2, shards: 220, bestiaryXp: 1200, summary: '+2 SP · +220 Shards · +1,200 Bestiary XP' },
    getCurrent: (p) => p.totalExtractedRuns,
  },

  // Shrine Ladder (6 Tiers: 10 -> 30 -> 75 -> 200 -> 500 -> 1,000)
  {
    id: 'ach_shrine_t1',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Altar Defier (10 Shrines)',
    detail: 'Ignite and survive 10 Risk Shrines during runs.',
    target: 10,
    reward: { shards: 12, bestiaryXp: 50, summary: '+12 Shards · +50 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_shrine_t2',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Omen Keeper (30 Shrines)',
    detail: 'Ignite and survive 30 Risk Shrines during runs.',
    target: 30,
    reward: { sp: 1, shards: 26, bestiaryXp: 115, summary: '+1 SP · +26 Shards · +115 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_shrine_t3',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Cataclysm Caller (75 Shrines)',
    detail: 'Ignite and survive 75 Risk Shrines during runs.',
    target: 75,
    reward: { sp: 1, shards: 50, bestiaryXp: 240, summary: '+1 SP · +50 Shards · +240 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_shrine_t4',
    category: 'Extraction',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Rite Profaner (200 Shrines)',
    detail: 'Ignite and survive 200 Risk Shrines during runs.',
    target: 200,
    reward: { sp: 1, shards: 90, bestiaryXp: 460, summary: '+1 SP · +90 Shards · +460 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_shrine_t5',
    category: 'Extraction',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Cursed Hierophant (500 Shrines)',
    detail: 'Ignite and survive 500 Risk Shrines during runs.',
    target: 500,
    reward: { sp: 2, shards: 150, bestiaryXp: 820, summary: '+2 SP · +150 Shards · +820 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },
  {
    id: 'ach_shrine_t6',
    category: 'Extraction',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Altar Sovereign (1,000 Shrines)',
    detail: 'Ignite and survive 1,000 Risk Shrines during runs.',
    target: 1000,
    reward: { sp: 2, shards: 240, bestiaryXp: 1300, summary: '+2 SP · +240 Shards · +1,300 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.shrinesCleared ?? 0,
  },

  // Song Clears & Key Milestones
  {
    id: 'ach_song_feed_king',
    category: 'Boss Feats',
    tier: 1,
    tierLabel: 'Song Clear',
    title: 'Feed King Dethroned',
    detail: 'Survive the full Feed King broadcast and defeat the Feed King Main Boss.',
    target: 1,
    reward: { sp: 1, shards: 20, bestiaryXp: 90, summary: '+1 SP · +20 Shards · +90 Bestiary XP' },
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
    reward: { sp: 1, shards: 26, bestiaryXp: 120, summary: '+1 SP · +26 Shards · +120 Bestiary XP' },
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
    reward: { shards: 14, bestiaryXp: 60, summary: '+14 Shards · +60 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.halfwayExtracts ?? 0,
  },
  {
    id: 'ach_high_risk_clear',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Milestone',
    title: 'Against the Odds (5 High-Risk Extracts)',
    detail: 'Extract safely on Risk Tier +1 or higher 5 times.',
    target: 5,
    reward: { sp: 1, shards: 36, bestiaryXp: 150, summary: '+1 SP · +36 Shards · +150 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.highRiskExtracts ?? 0,
  },

  // Reforge Ladder (6 Tiers: 5 -> 20 -> 60 -> 150 -> 350 -> 750)
  {
    id: 'ach_reforge_t1',
    category: 'Extraction',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Sparks on the Anvil (5 Reforges)',
    detail: 'Reforge relic affixes 5 times at Lager Bot’s Forge.',
    target: 5,
    reward: { shards: 8, bestiaryXp: 25, summary: '+8 Shards · +25 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t2',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Runesmith Obsession (20 Reforges)',
    detail: 'Reforge relic affixes 20 times in pursuit of peak stat rolls.',
    target: 20,
    reward: { shards: 20, bestiaryXp: 75, summary: '+20 Shards · +75 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t3',
    category: 'Extraction',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Master of the Static Forge (60 Reforges)',
    detail: 'Reforge relic affixes 60 times at Lager Bot’s anvil.',
    target: 60,
    reward: { sp: 1, shards: 42, bestiaryXp: 180, summary: '+1 SP · +42 Shards · +180 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t4',
    category: 'Extraction',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Obsidian Artificer (150 Reforges)',
    detail: 'Reforge relic affixes 150 times at Lager Bot’s anvil.',
    target: 150,
    reward: { sp: 1, shards: 75, bestiaryXp: 360, summary: '+1 SP · +75 Shards · +360 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t5',
    category: 'Extraction',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Grand Relic Alchemist (350 Reforges)',
    detail: 'Reforge relic affixes 350 times at Lager Bot’s anvil.',
    target: 350,
    reward: { sp: 2, shards: 125, bestiaryXp: 680, summary: '+2 SP · +125 Shards · +680 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },
  {
    id: 'ach_reforge_t6',
    category: 'Extraction',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Eternal Anvil Sovereign (750 Reforges)',
    detail: 'Reforge relic affixes 750 times at Lager Bot’s anvil.',
    target: 750,
    reward: { sp: 2, shards: 200, bestiaryXp: 1100, summary: '+2 SP · +200 Shards · +1,100 Bestiary XP' },
    getCurrent: (p) => p.totalReforges ?? 0,
  },

  // Active Boosts Ladder (6 Tiers: 25 -> 100 -> 350 -> 1,000 -> 2,500 -> 6,000)
  {
    id: 'ach_boosts_t1',
    category: 'Combat & Crits',
    tier: 1,
    tierLabel: 'Tier I',
    title: 'Surge Initiate (25 Boosts)',
    detail: 'Trigger Active Boosts 25 times in live combat.',
    target: 25,
    reward: { shards: 8, bestiaryXp: 30, summary: '+8 Shards · +30 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t2',
    category: 'Combat & Crits',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Tempo Overclocker (100 Boosts)',
    detail: 'Trigger Active Boosts 100 times across your runs.',
    target: 100,
    reward: { shards: 18, bestiaryXp: 80, summary: '+18 Shards · +80 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t3',
    category: 'Combat & Crits',
    tier: 3,
    tierLabel: 'Tier III',
    title: 'Perpetual Overdrive (350 Boosts)',
    detail: 'Trigger Active Boosts 350 times across your GlitchBorn career.',
    target: 350,
    reward: { sp: 1, shards: 40, bestiaryXp: 190, summary: '+1 SP · +40 Shards · +190 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t4',
    category: 'Combat & Crits',
    tier: 4,
    tierLabel: 'Tier IV',
    title: 'Static Conduit (1,000 Boosts)',
    detail: 'Trigger Active Boosts 1,000 times across your GlitchBorn career.',
    target: 1000,
    reward: { sp: 1, shards: 75, bestiaryXp: 380, summary: '+1 SP · +75 Shards · +380 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t5',
    category: 'Combat & Crits',
    tier: 5,
    tierLabel: 'Tier V',
    title: 'Overclock Archon (2,500 Boosts)',
    detail: 'Trigger Active Boosts 2,500 times across your GlitchBorn career.',
    target: 2500,
    reward: { sp: 2, shards: 130, bestiaryXp: 700, summary: '+2 SP · +130 Shards · +700 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },
  {
    id: 'ach_boosts_t6',
    category: 'Combat & Crits',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Infinite Voltage (6,000 Boosts)',
    detail: 'Trigger Active Boosts 6,000 times across your GlitchBorn career.',
    target: 6000,
    reward: { sp: 2, shards: 210, bestiaryXp: 1150, summary: '+2 SP · +210 Shards · +1,150 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.boostsCast ?? 0,
  },

  // Rift Contracts, Encore & Arsenal Milestones
  {
    id: 'ach_contracts_t1',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Tier II',
    title: 'Seal Breaker (Unlock Seal III)',
    detail: 'Conquer stacked Rift Contracts to unlock Seal III · Blood Tithe.',
    target: 3,
    reward: { shards: 24, bestiaryXp: 100, summary: '+24 Shards · +100 Bestiary XP' },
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
    reward: { sp: 1, shards: 65, bestiaryXp: 280, summary: '+1 SP · +65 Shards · +280 Bestiary XP' },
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
    reward: { shards: 34, bestiaryXp: 140, summary: '+34 Shards · +140 Bestiary XP' },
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
    reward: { sp: 1, shards: 95, bestiaryXp: 420, summary: '+1 SP · +95 Shards · +420 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.encoreClears ?? 0,
  },
  {
    id: 'ach_encore_ladder_t3',
    category: 'Boss Feats',
    tier: 6,
    tierLabel: 'Tier VI',
    title: 'Eternal Encore Regent (75 Encore Clears)',
    detail: 'Complete 75 Encore Loop extractions across the Glitchverse.',
    target: 75,
    reward: { sp: 2, shards: 190, bestiaryXp: 950, summary: '+2 SP · +190 Shards · +950 Bestiary XP' },
    getCurrent: (p) => p.tacticalStats?.encoreClears ?? 0,
  },
  {
    id: 'ach_relic_arsenal',
    category: 'Extraction',
    tier: 2,
    tierLabel: 'Milestone',
    title: 'Relic Curator (12 Relics Owned)',
    detail: 'Hold 12 or more combined relics across your Glitch-Satchel and Sanctuary Stash.',
    target: 12,
    reward: { shards: 18, bestiaryXp: 75, summary: '+18 Shards · +75 Bestiary XP' },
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

// =========================================================================
// ROTATING / SHARD-REFRESHABLE ENDGAME BOUNTIES (3 ACTIVE CONTRACTS)
// =========================================================================

export type RotatingBountyMetricId =
  | 'kills'
  | 'crits'
  | 'bosses'
  | 'extracts'
  | 'shrines'
  | 'boosts'
  | 'reforges'
  | 'encore';

export interface RotatingBountyTemplate {
  templateId: string;
  title: string;
  detail: string;
  metric: RotatingBountyMetricId;
  targetDelta: number;
  unitLabel: string;
  reward: ProgressionReward;
}

export interface RotatingBountyInstance {
  uid: string;
  templateId: string;
  title: string;
  detail: string;
  metric: RotatingBountyMetricId;
  baseline: number;
  targetDelta: number;
  unitLabel: string;
  reward: ProgressionReward;
  claimed: boolean;
}

export const ROTATING_BOUNTY_REFRESH_COST = 20;
const ROTATING_BOUNTIES_STORAGE_KEY = 'glitchborn_rotating_bounties_v1';

export const ROTATING_BOUNTY_POOL: RotatingBountyTemplate[] = [
  {
    templateId: 'rot_purge_80',
    title: 'Dead-Channel Sweep',
    detail: 'Purge 80 Glitchverse foes across any archive broadcast.',
    metric: 'kills',
    targetDelta: 80,
    unitLabel: 'Purged',
    reward: { shards: 22, bestiaryXp: 40, summary: '+22 Shards · +40 Bestiary XP' },
  },
  {
    templateId: 'rot_purge_180',
    title: 'Static Saturation',
    detail: 'Purge 180 Glitchverse foes across any archive broadcast.',
    metric: 'kills',
    targetDelta: 180,
    unitLabel: 'Purged',
    reward: { shards: 34, bestiaryXp: 70, summary: '+34 Shards · +70 Bestiary XP' },
  },
  {
    templateId: 'rot_crits_120',
    title: 'Scanline Precision',
    detail: 'Land 120 Critical Hits during live transmissions.',
    metric: 'crits',
    targetDelta: 120,
    unitLabel: 'Crits',
    reward: { shards: 24, bestiaryXp: 45, summary: '+24 Shards · +45 Bestiary XP' },
  },
  {
    templateId: 'rot_bosses_2',
    title: 'Spire Decapitation',
    detail: 'Slay 2 Mini-Bosses, Main Bosses, or Encore Bosses.',
    metric: 'bosses',
    targetDelta: 2,
    unitLabel: 'Bosses',
    reward: { shards: 32, bestiaryXp: 65, summary: '+32 Shards · +65 Bestiary XP' },
  },
  {
    templateId: 'rot_extract_1',
    title: 'Clean Signal Extraction',
    detail: 'Bank your haul safely through any Extraction Rift.',
    metric: 'extracts',
    targetDelta: 1,
    unitLabel: 'Extract',
    reward: { shards: 24, bestiaryXp: 45, summary: '+24 Shards · +45 Bestiary XP' },
  },
  {
    templateId: 'rot_shrines_2',
    title: 'Occult Altar Overdrive',
    detail: 'Ignite and survive 2 Cursed Risk Shrines in live runs.',
    metric: 'shrines',
    targetDelta: 2,
    unitLabel: 'Shrines',
    reward: { shards: 28, bestiaryXp: 55, summary: '+28 Shards · +55 Bestiary XP' },
  },
  {
    templateId: 'rot_boosts_12',
    title: 'Carrier Wave Surge',
    detail: 'Trigger your equipped Active Boost 12 times in combat.',
    metric: 'boosts',
    targetDelta: 12,
    unitLabel: 'Boosts',
    reward: { shards: 20, bestiaryXp: 35, summary: '+20 Shards · +35 Bestiary XP' },
  },
  {
    templateId: 'rot_reforge_2',
    title: 'Anvil Recalibration',
    detail: "Reforge any relic 2 times at Lager Bot's Anvil.",
    metric: 'reforges',
    targetDelta: 2,
    unitLabel: 'Reforges',
    reward: { shards: 26, bestiaryXp: 40, summary: '+26 Shards · +40 Bestiary XP' },
  },
  {
    templateId: 'rot_encore_1',
    title: 'Midnight Encore Broadcast',
    detail: 'Complete 1 Encore Loop extraction on any archive track.',
    metric: 'encore',
    targetDelta: 1,
    unitLabel: 'Encore',
    reward: { shards: 38, bestiaryXp: 85, summary: '+38 Shards · +85 Bestiary XP' },
  },
];

export function getRotatingBountyMetricValue(
  profile: PlayerProfile,
  metric: RotatingBountyMetricId,
): number {
  switch (metric) {
    case 'kills':
      return profile.totalKills ?? 0;
    case 'crits':
      return profile.tacticalStats?.totalCrits ?? 0;
    case 'bosses':
      return Math.max(totalBossKills(profile), profile.tacticalStats?.bossesSlain ?? 0);
    case 'extracts':
      return profile.totalExtractedRuns ?? 0;
    case 'shrines':
      return profile.tacticalStats?.shrinesCleared ?? 0;
    case 'boosts':
      return profile.tacticalStats?.boostsCast ?? 0;
    case 'reforges':
      return profile.totalReforges ?? 0;
    case 'encore':
      return (
        (profile.tacticalStats?.encoreClears ?? 0) +
        (profile.lexiconKills.OverclockedSovereignBoss ?? 0) +
        (profile.lexiconKills.ShatteredHeartMonsterBoss ?? 0)
      );
    default:
      return 0;
  }
}

export function getRotatingBountyProgress(
  profile: PlayerProfile,
  bounty: RotatingBountyInstance,
): { current: number; target: number; done: boolean; pct: number; label: string } {
  const raw = getRotatingBountyMetricValue(profile, bounty.metric);
  const delta = Math.max(0, raw - bounty.baseline);
  const current = Math.min(bounty.targetDelta, delta);
  const done = delta >= bounty.targetDelta;
  const pct = Math.min(100, Math.round((current / Math.max(1, bounty.targetDelta)) * 100));
  return {
    current,
    target: bounty.targetDelta,
    done,
    pct,
    label: `${current}/${bounty.targetDelta} ${bounty.unitLabel}`,
  };
}

export function rollRotatingBounties(
  profile: PlayerProfile,
  previousTemplateIds: string[] = [],
): RotatingBountyInstance[] {
  const prevSet = new Set(previousTemplateIds);
  const preferred = ROTATING_BOUNTY_POOL.filter((t) => !prevSet.has(t.templateId));
  const pool = preferred.length >= 3 ? [...preferred] : [...ROTATING_BOUNTY_POOL];
  const chosen: RotatingBountyTemplate[] = [];
  const usedMetrics = new Set<RotatingBountyMetricId>();

  // Shuffle copy
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  for (const tpl of pool) {
    if (chosen.length >= 3) break;
    if (usedMetrics.has(tpl.metric)) continue;
    usedMetrics.add(tpl.metric);
    chosen.push(tpl);
  }
  for (const tpl of ROTATING_BOUNTY_POOL) {
    if (chosen.length >= 3) break;
    if (!chosen.some((c) => c.templateId === tpl.templateId)) {
      chosen.push(tpl);
    }
  }

  const stamp = Date.now().toString(36);
  return chosen.slice(0, 3).map((tpl, idx) => ({
    uid: `rb_${stamp}_${idx}_${tpl.templateId}`,
    templateId: tpl.templateId,
    title: tpl.title,
    detail: tpl.detail,
    metric: tpl.metric,
    baseline: getRotatingBountyMetricValue(profile, tpl.metric),
    targetDelta: tpl.targetDelta,
    unitLabel: tpl.unitLabel,
    reward: tpl.reward,
    claimed: false,
  }));
}

export function saveRotatingBounties(bounties: RotatingBountyInstance[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ROTATING_BOUNTIES_STORAGE_KEY, JSON.stringify(bounties));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadRotatingBounties(profile: PlayerProfile): RotatingBountyInstance[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(ROTATING_BOUNTIES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed) &&
          parsed.length === 3 &&
          parsed.every(
            (b) =>
              b &&
              typeof b.uid === 'string' &&
              typeof b.templateId === 'string' &&
              typeof b.baseline === 'number' &&
              typeof b.targetDelta === 'number' &&
              b.reward,
          )
        ) {
          return parsed as RotatingBountyInstance[];
        }
      }
    }
  } catch {
    // Fall through to fresh roll
  }
  const fresh = rollRotatingBounties(profile);
  saveRotatingBounties(fresh);
  return fresh;
}

export function countUnclaimedRotatingBounties(
  profile: PlayerProfile,
  bounties: RotatingBountyInstance[],
): number {
  return bounties.filter((b) => !b.claimed && getRotatingBountyProgress(profile, b).done).length;
}
