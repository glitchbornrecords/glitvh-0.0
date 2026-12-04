import { RELEASE_FLAGS } from '../config/releaseFlags';
import {
  EquipSlot,
  ITEM_CATALOG,
  ItemInstance,
  createStarterEquipped,
  createStarterSatchel,
} from '../data/items';

export type TutorialPhase = 'cold_open' | 'lilbot_wakeup' | 'complete';
export type StarterRuneChoice = 'GlitchBolt' | 'PhysicalStab';

export interface BountyStats {
  totalKills: number;
  boostsCast: number;
  onBeatBoosts: number;
  shrinesCleared: number;
  bossesSlain: number;
  trackKills: Record<string, number>;
  trackClears: Record<string, number>;
}

export interface SerializedBagItem {
  instanceId: string;
  defId: string;
  quantity: number;
  originX: number;
  originY: number;
  rotation: number;
}

export interface PlayerProgress {
  tutorialPhase: TutorialPhase;
  starterRune: StarterRuneChoice;
  overallLevel: number;
  overallXp: number;
  totalKills: number;
  totalExtracts: number;
  shards: number;
  skillPoints: number;
  activeRiskSeals: string[];
  claimedBountyIds: string[];
  unlockedMythicPowers: string[];
  unlockedTreeNodes: string[];
  equippedBag: Record<EquipSlot, SerializedBagItem | null>;
  satchelBag: SerializedBagItem[];
  bountyStats: BountyStats;
  unlockedRiskTierByTrack: Record<string, number>;
  firstBossClearedByTrack: Record<string, boolean>;
}

const STORAGE_KEY = 'glitchborn_v4_progress';

export function serializeItem(it: ItemInstance | null): SerializedBagItem | null {
  if (!it) return null;
  return {
    instanceId: it.instanceId,
    defId: it.def.defId,
    quantity: it.quantity,
    originX: it.originX,
    originY: it.originY,
    rotation: it.rotation,
  };
}

export function hydrateItem(s: SerializedBagItem | null): ItemInstance | null {
  if (!s) return null;
  const def = ITEM_CATALOG[s.defId];
  if (!def) return null;
  return {
    instanceId: s.instanceId,
    def,
    quantity: Math.max(1, s.quantity),
    originX: s.originX,
    originY: s.originY,
    rotation: s.rotation,
  };
}

export function createInitialProgress(): PlayerProgress {
  const startEq = createStarterEquipped();
  const startSat = createStarterSatchel();
  return {
    tutorialPhase: 'cold_open',
    starterRune: 'GlitchBolt',
    overallLevel: 1,
    overallXp: 0,
    totalKills: 0,
    totalExtracts: 0,
    shards: 10,
    skillPoints: 2,
    activeRiskSeals: [],
    claimedBountyIds: [],
    unlockedMythicPowers: ['PrismFracture', 'ReaperButcher'],
    unlockedTreeNodes: [],
    equippedBag: {
      Weapon: serializeItem(startEq.Weapon),
      Armor: serializeItem(startEq.Armor),
      Relic: serializeItem(startEq.Relic),
    },
    satchelBag: startSat.map((i) => serializeItem(i)!),
    bountyStats: {
      totalKills: 0,
      boostsCast: 0,
      onBeatBoosts: 0,
      shrinesCleared: 0,
      bossesSlain: 0,
      trackKills: {},
      trackClears: {},
    },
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
    const init = createInitialProgress();
    return {
      ...init,
      ...parsed,
      starterRune: parsed.starterRune === 'PhysicalStab' ? 'PhysicalStab' : 'GlitchBolt',
      activeRiskSeals: Array.isArray(parsed.activeRiskSeals) ? parsed.activeRiskSeals : [],
      claimedBountyIds: Array.isArray(parsed.claimedBountyIds) ? parsed.claimedBountyIds : [],
      unlockedMythicPowers: Array.isArray(parsed.unlockedMythicPowers)
        ? parsed.unlockedMythicPowers
        : init.unlockedMythicPowers,
      unlockedTreeNodes: Array.isArray(parsed.unlockedTreeNodes)
        ? parsed.unlockedTreeNodes.filter((x): x is string => typeof x === 'string')
        : [],
      equippedBag: parsed.equippedBag ?? init.equippedBag,
      satchelBag: Array.isArray(parsed.satchelBag) ? parsed.satchelBag : init.satchelBag,
      bountyStats: {
        ...init.bountyStats,
        ...(parsed.bountyStats ?? {}),
        trackKills: { ...(parsed.bountyStats?.trackKills ?? {}) },
        trackClears: { ...(parsed.bountyStats?.trackClears ?? {}) },
      },
      unlockedRiskTierByTrack: {
        ...init.unlockedRiskTierByTrack,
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
  if (RELEASE_FLAGS.UNLOCK_ALL_TAPES_FOR_PLAYTEST) {
    return { unlocked: true, reason: 'Open Playtest Access' };
  }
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
