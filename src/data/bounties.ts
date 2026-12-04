import { PlayerProgress } from '../meta/progression';

export interface RiskSealDef {
  id: string;
  order: 1 | 2 | 3 | 4 | 5;
  title: string;
  sigil: string;
  accent: string;
  curseSummary: string;
  rewardSummary: string;
  xpBonusPct: number;
  shardBonusPct: number;
  enemyHpBonusPct: number;
  enemySpeedBonusPct: number;
  enemyDmgBonusPct: number;
}

export const RISK_SEALS: RiskSealDef[] = [
  {
    id: 'seal_ironbound',
    order: 1,
    title: 'Seal I · Ironbound Swarm',
    sigil: 'I',
    accent: '#94A3B8',
    curseSummary: 'Enemies & elites gain +30% Max HP.',
    rewardSummary: '+25% XP · +30% Shards',
    xpBonusPct: 25,
    shardBonusPct: 30,
    enemyHpBonusPct: 30,
    enemySpeedBonusPct: 0,
    enemyDmgBonusPct: 0,
  },
  {
    id: 'seal_tempo',
    order: 2,
    title: 'Seal II · Relentless Tempo',
    sigil: 'II',
    accent: '#38BDF8',
    curseSummary: 'Enemies advance +16% faster across bridges.',
    rewardSummary: '+28% XP · +35% Shards',
    xpBonusPct: 28,
    shardBonusPct: 35,
    enemyHpBonusPct: 0,
    enemySpeedBonusPct: 16,
    enemyDmgBonusPct: 0,
  },
  {
    id: 'seal_blood_tithe',
    order: 3,
    title: 'Seal III · Blood Tithe',
    sigil: 'III',
    accent: '#FB7185',
    curseSummary: 'Enemy contact damage +25%.',
    rewardSummary: '+32% XP · +40% Shards',
    xpBonusPct: 32,
    shardBonusPct: 40,
    enemyHpBonusPct: 0,
    enemySpeedBonusPct: 0,
    enemyDmgBonusPct: 25,
  },
  {
    id: 'seal_cursed_surge',
    order: 4,
    title: 'Seal IV · Cursed Surge',
    sigil: 'IV',
    accent: '#C084FC',
    curseSummary: 'Enemies +35% Max HP & +12% Speed.',
    rewardSummary: '+40% XP · +50% Shards',
    xpBonusPct: 40,
    shardBonusPct: 50,
    enemyHpBonusPct: 35,
    enemySpeedBonusPct: 12,
    enemyDmgBonusPct: 0,
  },
  {
    id: 'seal_sovereign',
    order: 5,
    title: 'Seal V · Sovereign Overclock',
    sigil: 'V',
    accent: '#F59E0B',
    curseSummary: 'Bosses & minions deal +30% DMG and surge relentlessly.',
    rewardSummary: '+55% XP · +65% Shards',
    xpBonusPct: 55,
    shardBonusPct: 65,
    enemyHpBonusPct: 25,
    enemySpeedBonusPct: 10,
    enemyDmgBonusPct: 30,
  },
];

export interface BountyStepDef {
  id: string;
  label: string;
  target: number;
  getValue: (p: PlayerProgress) => number;
}

export interface BountyContractDef {
  id: string;
  category: 'Run Bounty' | 'Connected Quest';
  title: string;
  subtitle: string;
  rewardSp: number;
  rewardShards: number;
  steps: BountyStepDef[];
}

export const BOUNTY_CATALOG: BountyContractDef[] = [
  {
    id: 'bounty_purge_broadcast',
    category: 'Run Bounty',
    title: 'Purge the Broadcast',
    subtitle: 'Clear the Sunken Ossuary causeway of corrupted Channel 01 vessels.',
    rewardSp: 1,
    rewardShards: 12,
    steps: [
      {
        id: 'pb_kills',
        label: 'Slay 35 Hostiles across Broadcast Runs',
        target: 35,
        getValue: (p) => p.bountyStats.totalKills,
      },
    ],
  },
  {
    id: 'bounty_beat_cadence',
    category: 'Run Bounty',
    title: 'Dead Signal Cadence',
    subtitle: 'Sync your Beat Boost detonations cleanly onto musical downbeats.',
    rewardSp: 1,
    rewardShards: 10,
    steps: [
      {
        id: 'bc_boosts',
        label: 'Trigger 4 Beat Boost Shockwaves',
        target: 4,
        getValue: (p) => p.bountyStats.boostsCast,
      },
    ],
  },
  {
    id: 'bounty_blood_obsidian_pact',
    category: 'Run Bounty',
    title: 'Blood-Obsidian Pact',
    subtitle: 'Cross the Black-Water Causeway to East Nave and ignite the Risk Shrine.',
    rewardSp: 2,
    rewardShards: 18,
    steps: [
      {
        id: 'bop_shrine',
        label: 'Ignite 1 Blood-Obsidian Risk Shrine',
        target: 1,
        getValue: (p) => p.bountyStats.shrinesCleared,
      },
    ],
  },
  {
    id: 'quest_causeway_overlord',
    category: 'Connected Quest',
    title: 'Causeway Dominance',
    subtitle: 'Clear Channel 01 Broadcast waves and break the Proxy Hound & Feed King.',
    rewardSp: 2,
    rewardShards: 28,
    steps: [
      {
        id: 'co_t1_extract',
        label: 'Extract Tape 01 (Feed King)',
        target: 1,
        getValue: (p) => p.bountyStats.trackClears.track_01_feed_king ?? 0,
      },
      {
        id: 'co_bosses',
        label: 'Slay 2 Bosses or Mini-Bosses on the Causeway',
        target: 2,
        getValue: (p) => p.bountyStats.bossesSlain,
      },
    ],
  },
  {
    id: 'quest_ossuary_purge',
    category: 'Connected Quest',
    title: 'Ossuary Reckoning',
    subtitle: 'Wipe out 120 static vessels haunting the Black-Water Causeway.',
    rewardSp: 3,
    rewardShards: 35,
    steps: [
      {
        id: 'op_t1_kills',
        label: 'Slay 120 Foes in Feed King',
        target: 120,
        getValue: (p) => p.bountyStats.trackKills.track_01_feed_king ?? 0,
      },
    ],
  },
];

export function evaluateBountyProgress(bounty: BountyContractDef, p: PlayerProgress): {
  isComplete: boolean;
  isClaimed: boolean;
  stepStates: Array<{ label: string; cur: number; target: number; done: boolean }>;
} {
  const stepStates = bounty.steps.map((st) => {
    const cur = Math.min(st.target, st.getValue(p));
    return {
      label: st.label,
      cur,
      target: st.target,
      done: cur >= st.target,
    };
  });
  const isComplete = stepStates.every((s) => s.done);
  const isClaimed = p.claimedBountyIds.includes(bounty.id);
  return { isComplete, isClaimed, stepStates };
}
