export type TutorialPhase = 'cold_open' | 'lilbot_wakeup' | 'complete';

export interface PlayerProgress {
  tutorialPhase: TutorialPhase;
  overallLevel: number;
  overallXp: number;
  totalKills: number;
  totalExtracts: number;
  unlockedRiskTierByTrack: Record<string, number>;
  firstBossClearedByTrack: Record<string, boolean>;
}

const STORAGE_KEY = 'glitchborn_v2_progress';

export function createInitialProgress(): PlayerProgress {
  return {
    tutorialPhase: 'cold_open',
    overallLevel: 1,
    overallXp: 0,
    totalKills: 0,
    totalExtracts: 0,
    unlockedRiskTierByTrack: {
      track_01_feed_king: 0,
      track_02_fateful: 0,
      track_03_cursery_rhymez: 0,
      track_04_steel_and_flesh: 0,
    },
    firstBossClearedByTrack: {},
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...createInitialProgress(),
      ...parsed,
      unlockedRiskTierByTrack: {
        ...createInitialProgress().unlockedRiskTierByTrack,
        ...(parsed.unlockedRiskTierByTrack ?? {}),
      },
      firstBossClearedByTrack: {
        ...(parsed.firstBossClearedByTrack ?? {}),
      },
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(p: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage quota errors
  }
}

export function xpNeededForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 65;
}

export function grantOverallXp(p: PlayerProgress, gain: number): PlayerProgress {
  let lv = p.overallLevel;
  let xp = p.overallXp + Math.max(0, Math.round(gain));
  while (xp >= xpNeededForLevel(lv)) {
    xp -= xpNeededForLevel(lv);
    lv += 1;
  }
  return { ...p, overallLevel: lv, overallXp: xp };
}

export function getUnlockedRisk(p: PlayerProgress, trackId: string): number {
  return Math.max(0, Math.min(3, p.unlockedRiskTierByTrack[trackId] ?? 0));
}

export function isTrackUnlocked(
  p: PlayerProgress,
  trackId: string,
): { unlocked: boolean; reason: string } {
  if (trackId === 'track_01_feed_king' || trackId === 'track_02_fateful') {
    return { unlocked: true, reason: 'Unlocked' };
  }
  if (trackId === 'track_03_cursery_rhymez') {
    const fk = getUnlockedRisk(p, 'track_01_feed_king');
    const fa = getUnlockedRisk(p, 'track_02_fateful');
    const ok = fk >= 2 && fa >= 2;
    return {
      unlocked: ok,
      reason: ok
        ? 'Unlocked'
        : `Clear Difficulty 1 & 2 on Feed King (${fk}/2) & Fateful (${fa}/2)`,
    };
  }
  if (trackId === 'track_04_steel_and_flesh') {
    const cr = getUnlockedRisk(p, 'track_03_cursery_rhymez');
    const ok = cr >= 2;
    return {
      unlocked: ok,
      reason: ok
        ? 'Unlocked'
        : `Clear Difficulty 1 & 2 on Cursery Rhymez (${cr}/2)`,
    };
  }
  return { unlocked: false, reason: 'Locked Signal' };
}
