import { PlayerProfile } from './types';

export interface ConnectedQuestStep {
  id: string;
  label: string;
  trackId?: string;
  target: number;
  statKey: string;
}

export interface ConnectedQuestDef {
  id: string;
  title: string;
  subtitle: string;
  involvedTapes: string[];
  steps: ConnectedQuestStep[];
  rewardSp: number;
  rewardShards: number;
  rewardSkinId?: string;
}

export interface ConnectedQuestStepProgress {
  step: ConnectedQuestStep;
  current: number;
  target: number;
  completed: boolean;
  pct: number;
}

export interface ConnectedQuestProgress {
  steps: ConnectedQuestStepProgress[];
  completedSteps: number;
  totalSteps: number;
  overallPct: number;
  isComplete: boolean;
}

export const CONNECTED_QUESTS: ConnectedQuestDef[] = [
  {
    id: 'quest_signal_cross_bleed',
    title: 'Signal Cross-Bleed',
    subtitle: 'Tune both CH-01 Feed King and CH-02 Fateful to stabilize the Sanctuary receiver.',
    involvedTapes: ['track_01_feed_king', 'track_02_fateful'],
    steps: [
      {
        id: 'scb_t1_extract',
        label: 'Extract from TAPE 01 (Feed King)',
        trackId: 'track_01_feed_king',
        target: 1,
        statKey: 'track_01_feed_king_clears',
      },
      {
        id: 'scb_t2_extract',
        label: 'Extract from TAPE 02 (Fateful)',
        trackId: 'track_02_fateful',
        target: 1,
        statKey: 'track_02_fateful_clears',
      },
    ],
    rewardSp: 2,
    rewardShards: 120,
    rewardSkinId: 'bot_crt_skull',
  },
  {
    id: 'quest_causeway_to_trauma_ward',
    title: 'Causeway to Trauma Ward',
    subtitle: 'Purge hostile signals across the Clifftop Courtyard and Midnight ER Ward.',
    involvedTapes: ['track_01_feed_king', 'track_02_fateful'],
    steps: [
      {
        id: 'ctw_t1_kills',
        label: 'Slay 250 foes in Feed King (single or cumulative)',
        trackId: 'track_01_feed_king',
        target: 250,
        statKey: 'track_01_feed_king_kills',
      },
      {
        id: 'ctw_t2_kills',
        label: 'Slay 250 foes in Fateful (single or cumulative)',
        trackId: 'track_02_fateful',
        target: 250,
        statKey: 'track_02_fateful_kills',
      },
      {
        id: 'ctw_shrines',
        label: 'Ignite 3 Blood-Obsidian Risk Shrines across any tape',
        target: 3,
        statKey: 'shrines_cleared',
      },
    ],
    rewardSp: 3,
    rewardShards: 220,
  },
  {
    id: 'quest_the_diaper_manifesto',
    title: 'The Diaper Manifesto',
    subtitle: 'Prove that style is optional by styling on both broadcasts with Active Boosts.',
    involvedTapes: ['track_01_feed_king', 'track_02_fateful'],
    steps: [
      {
        id: 'tdm_boosts',
        label: 'Trigger 15 Active Boosts across CH-01 & CH-02',
        target: 15,
        statKey: 'boosts_cast',
      },
      {
        id: 'tdm_t1_clears',
        label: 'Complete 2 extractions on TAPE 01 (Feed King)',
        trackId: 'track_01_feed_king',
        target: 2,
        statKey: 'track_01_feed_king_clears',
      },
      {
        id: 'tdm_t2_clears',
        label: 'Complete 2 extractions on TAPE 02 (Fateful)',
        trackId: 'track_02_fateful',
        target: 2,
        statKey: 'track_02_fateful_clears',
      },
    ],
    rewardSp: 3,
    rewardShards: 260,
    rewardSkinId: 'hero_diaper_menace',
  },
  {
    id: 'quest_encore_frequency',
    title: 'Encore Frequency',
    subtitle: 'Push past the Main Bosses and conquer Encore broadcasts across both tapes.',
    involvedTapes: ['track_01_feed_king', 'track_02_fateful'],
    steps: [
      {
        id: 'ef_bosses',
        label: 'Slay 3 Main Bosses across CH-01 & CH-02',
        target: 3,
        statKey: 'bosses_slain',
      },
      {
        id: 'ef_encores',
        label: 'Clear 2 Encore Loops (Loop 2+)',
        target: 2,
        statKey: 'encore_clears',
      },
      {
        id: 'ef_high_risk',
        label: 'Extract on Risk Tier I+ across any broadcast',
        target: 2,
        statKey: 'high_risk_extracts',
      },
    ],
    rewardSp: 4,
    rewardShards: 400,
    rewardSkinId: 'hero_reaper_shroud',
  },
];

function resolveStatValue(profile: PlayerProfile, statKey: string): number {
  const direct = profile.questStats?.[statKey] ?? 0;
  const mastery = profile.trackMastery ?? {};
  const tactical = profile.tacticalStats ?? {};

  let derived = 0;
  switch (statKey) {
    case 'track_01_feed_king_clears':
      derived = Math.max(
        mastery['track_01_feed_king']?.clears ?? 0,
        tactical.feedKingClears ?? 0,
      );
      break;
    case 'track_02_fateful_clears':
      derived = Math.max(
        mastery['track_02_fateful']?.clears ?? 0,
        tactical.fatefulClears ?? 0,
      );
      break;
    case 'track_01_feed_king_kills':
      derived = mastery['track_01_feed_king']?.bestKills ?? 0;
      break;
    case 'track_02_fateful_kills':
      derived = mastery['track_02_fateful']?.bestKills ?? 0;
      break;
    case 'shrines_cleared':
      derived = tactical.shrinesCleared ?? 0;
      break;
    case 'boosts_cast':
      derived = tactical.boostsCast ?? 0;
      break;
    case 'bosses_slain':
      derived = tactical.bossesSlain ?? 0;
      break;
    case 'encore_clears':
      derived = tactical.encoreClears ?? 0;
      break;
    case 'high_risk_extracts':
      derived = tactical.highRiskExtracts ?? 0;
      break;
    case 'total_kills':
      derived = profile.totalKills ?? 0;
      break;
    case 'total_extracted_runs':
      derived = profile.totalExtractedRuns ?? 0;
      break;
    default:
      derived = 0;
      break;
  }

  return Math.max(direct, derived);
}

export function getQuestProgress(
  profile: PlayerProfile,
  quest: ConnectedQuestDef,
): ConnectedQuestProgress {
  const steps: ConnectedQuestStepProgress[] = quest.steps.map((step) => {
    const raw = resolveStatValue(profile, step.statKey);
    const current = Math.max(0, Math.min(step.target, raw));
    const completed = raw >= step.target;
    const pct = step.target > 0 ? Math.min(1, current / step.target) : 1;
    return {
      step,
      current,
      target: step.target,
      completed,
      pct,
    };
  });

  const completedSteps = steps.filter((s) => s.completed).length;
  const totalSteps = steps.length;
  const overallPct =
    totalSteps > 0
      ? steps.reduce((acc, s) => acc + s.pct, 0) / totalSteps
      : 1;

  return {
    steps,
    completedSteps,
    totalSteps,
    overallPct,
    isComplete: completedSteps === totalSteps && totalSteps > 0,
  };
}

export function isQuestComplete(
  profile: PlayerProfile,
  quest: ConnectedQuestDef,
): boolean {
  return getQuestProgress(profile, quest).isComplete;
}

export interface SeasonMilestoneDef {
  id: string;
  title: string;
  targetScore: number;
  rewardSp: number;
  rewardShards: number;
  rewardSkinId?: string;
}

export interface SeasonLeaderboardEntry {
  id: string;
  dateIso: string;
  trackId: string;
  score: number;
  kills: number;
  loopNumber: number;
  riskTier: number;
  extracted: boolean;
}

export interface SeasonConfig {
  seasonId: string;
  title: string;
  subtitle: string;
  themeAccentHex: string;
  rules: string[];
  milestones: SeasonMilestoneDef[];
}

export const CURRENT_SEASON: SeasonConfig = {
  seasonId: 'season_01_dead_air',
  title: 'Season 01: Dead Air',
  subtitle: 'Fresh-character broadcast ladder — pure skill, zero legacy satchel carry-over.',
  themeAccentHex: '#F43F5E',
  rules: [
    'Fresh-character competition: runs launch with standardized Level 1 base stats and empty Satchel.',
    'Constellation ranks and Hub Stash relics are suspended while Season Mode is toggled on.',
    'Score scales with Kills, Encore Loop depth, Risk Tier multiplier, Main Boss kills, and clean Extraction.',
    'Top personal scores are logged to your local Season 01 Dead Air leaderboard (cloud sync ready).',
  ],
  milestones: [
    {
      id: 's01_m1_static_survivor',
      title: 'Dead Air Initiate',
      targetScore: 2500,
      rewardSp: 2,
      rewardShards: 150,
    },
    {
      id: 's01_m2_signal_breaker',
      title: 'Signal Breaker',
      targetScore: 7500,
      rewardSp: 3,
      rewardShards: 300,
      rewardSkinId: 'bot_horned_lager',
    },
    {
      id: 's01_m3_dead_air_sovereign',
      title: 'Dead Air Sovereign',
      targetScore: 16000,
      rewardSp: 5,
      rewardShards: 600,
      rewardSkinId: 'hero_reaper_shroud',
    },
  ],
};

export function computeSeasonRunScore(
  kills: number,
  loopNumber: number,
  riskTier: number,
  extracted: boolean,
  bossSlain: boolean,
): number {
  const safeKills = Math.max(0, Math.floor(kills));
  const safeLoop = Math.max(1, Math.floor(loopNumber));
  const safeRisk = Math.max(0, Math.floor(riskTier));

  const killPoints = safeKills * 12;
  const loopBonus = (safeLoop - 1) * 1400;
  const bossBonus = bossSlain ? 1800 : 0;
  const riskMultiplier = 1 + safeRisk * 0.4;
  const extractMultiplier = extracted ? 1.35 : 0.85;

  return Math.max(
    0,
    Math.round((killPoints + loopBonus + bossBonus) * riskMultiplier * extractMultiplier),
  );
}
