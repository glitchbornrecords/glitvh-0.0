import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Home, Lock, MessageSquare, X } from 'lucide-react';
import {
  BackpackItemInstance,
  BatchClaimCategory,
  BatchClaimSummary,
  PlayerProfile,
  RARITY_ORDER,
  SanctuaryFeatureKey,
  overallXpForLevel,
} from '../data/types';
import { isFeatureUnlocked } from '../data/tutorialScript';
import { TRACK_CATALOG } from '../data/tracks';
import { getEpisodeByTrackId } from '../data/episodes';
import {
  SKILL_TREE_NODES,
  getBackpackGridSize,
  getNodeUnlockStatus,
  getSkillNodeRankCost,
} from '../data/skills';
import { getItemLevel } from '../data/items';
import {
  CAMP_DIALOGUES,
  countUnclaimedBestiary,
  countUnclaimedBounties,
  GlitchNpcDialogue,
  ProgressionReward,
} from '../data/glitchLore';
import { countUnclaimedTrackMastery, getUnlockedRiskTier, isTrackUnlocked } from '../data/longevity';
import { findAllMergeOpportunities, findFirstFit } from '../engine/BackpackEngine';
import {
  getGothicUnitSprite,
  GothicUnitKey,
  preloadSanctuaryUnitSprites,
  useGothicUnitThumb,
} from '../engine/GothicUnitSprites';
import { TouchStickController } from '../engine/TouchStickController';
import { CrawlerSheetModal, CrawlerSheetTab } from './CrawlerSheetModal';
import { GothicEmblem, GothicEmblemKind } from './GothicEmblem';
import { GothicFiligreeFrame } from './GothicFiligreeFrame';
import { SettingsPanel } from './SettingsPanel';
import { LevelPoint, resolvePolygonBoundaryCollision } from '../data/levelLayouts';

const SANCTUARY_FTUE_KEY = 'crypt_extractor_sanctuary_ftue_v1';

import campClifftopUrl from '../assets/images/gl_sanctuary_clifftop_1796234358743.jpg';

interface Camp25DViewProps {
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onResetProfile: () => void;
  onReplayTutorial?: () => void;
  onApplyInventoryAndGrant: (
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
  onReturnTitle?: () => void;
  onPlayMergeSfx: () => void;
}

function tabToSanctuaryFeature(tab: CrawlerSheetTab): SanctuaryFeatureKey | null {
  switch (tab) {
    case 'pack':
      return 'satchel';
    case 'tree':
      return 'constellation';
    case 'lexicon':
      return 'lexicon';
    case 'bounties':
      return 'bounties';
    case 'forge':
      return 'forge';
    case 'portal':
      return 'portal';
    default:
      return null;
  }
}

interface CampStation {
  id: CrawlerSheetTab;
  title: string;
  actionLabel: string;
  color: string;
  wx: number;
  wy: number;
  interactRadius: number;
  /** Physical stone base collision radius (0 for walkable thresholds like the Archway Rift) */
  colliderRadius?: number;
  /** Optional custom elliptical tap hitbox in world coordinates (e.g. painted Archway Rift aperture) */
  tapHitbox?: { cx: number; cy: number; rx: number; ry: number };
  spriteUnitKey?: GothicUnitKey;
  plinthUnitKey?: GothicUnitKey;
  spriteHeight?: number;
  labelOffsetY: number;
  npcTalkId?: GlitchNpcDialogue['speakerId'];
}

const WORLD_W = 1600;
const WORLD_H = 900;
const CAMP_CENTER_X = 825;
const CAMP_CENTER_Y = 495;

// Exact interior diagonal cobblestone floor boundary strictly inside the stone walls of gl_sanctuary_clifftop_1796234358743.jpg
const CAMP_WALKABLE_POLYGON: LevelPoint[] = [
  { x: 495, y: 515 },
  { x: 650, y: 425 },
  { x: 825, y: 345 },
  { x: 985, y: 345 },
  { x: 1125, y: 405 },
  { x: 1195, y: 458 },
  { x: 1120, y: 522 },
  { x: 950, y: 622 },
  { x: 825, y: 695 },
  { x: 695, y: 665 },
  { x: 565, y: 595 },
];

const CAMP_STATIONS: CampStation[] = [
  {
    id: 'portal',
    title: 'Archway Rift',
    actionLabel: 'Enter Track Portal',
    color: '#C084FC',
    wx: 1048,
    wy: 368,
    interactRadius: 148,
    colliderRadius: 0,
    tapHitbox: { cx: 1095, cy: 242, rx: 92, ry: 142 },
    labelOffsetY: -268,
  },
  {
    id: 'tree',
    title: 'Constellation',
    actionLabel: 'Open Star-Map',
    color: '#A78BFA',
    wx: 755,
    wy: 385,
    interactRadius: 118,
    colliderRadius: 34,
    spriteUnitKey: 'camp_constellation',
    plinthUnitKey: 'prop_runic_plinth',
    spriteHeight: 126,
    labelOffsetY: -140,
  },
  {
    id: 'forge',
    title: "Lager Bot's Forge",
    actionLabel: 'Open Relic Forge',
    color: '#F59E0B',
    wx: 1035,
    wy: 485,
    interactRadius: 128,
    colliderRadius: 46,
    labelOffsetY: -116,
    npcTalkId: 'lager_bot',
  },
  {
    id: 'pack',
    title: 'Glitch-Satchel',
    actionLabel: 'Open Satchel',
    color: '#38BDF8',
    wx: 615,
    wy: 525,
    interactRadius: 116,
    colliderRadius: 34,
    spriteUnitKey: 'camp_satchel',
    plinthUnitKey: 'prop_runic_plinth',
    spriteHeight: 90,
    labelOffsetY: -102,
  },
  {
    id: 'lexicon',
    title: 'Bestiary',
    actionLabel: 'Open Bestiary',
    color: '#E879F9',
    wx: 815,
    wy: 628,
    interactRadius: 116,
    colliderRadius: 34,
    spriteUnitKey: 'camp_bestiary',
    plinthUnitKey: 'prop_runic_plinth',
    spriteHeight: 100,
    labelOffsetY: -112,
    npcTalkId: 'lexicon_keeper',
  },
];

interface CampEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

interface ModalErrorBoundaryProps {
  onClose: () => void;
  children: React.ReactNode;
}

interface ModalErrorBoundaryState {
  hasError: boolean;
}

class ModalErrorBoundary extends React.Component<
  ModalErrorBoundaryProps,
  ModalErrorBoundaryState
> {
  state: ModalErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(err: Error): void {
    console.error('[Sanctuary Modal] Recovered from render error:', err);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/90 p-4">
          <div className="stone-panel flex w-full max-w-sm flex-col items-center gap-3 p-5 text-center">
            <div className="font-display text-sm font-bold text-[#F3E8FF]">
              Sanctuary Archive Interrupted
            </div>
            <p className="text-xs text-[#C6BFE0]">
              The panel encountered an unexpected glitch and closed safely. Your progress is intact.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onClose();
              }}
              className="stone-button-primary min-h-[42px] w-full font-display text-xs font-bold text-white cursor-pointer"
            >
              Return to Sanctuary
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * PORTRAIT-NATIVE PAINTED CLIFFTOP SANCTUARY
 * - Renders bespoke painted gothic landmark stations Y-sorted with 2.5D crew sprites
 * - Soft ambient pools & atmospheric Cinzel typography (zero bordered boxes or harsh strokes)
 * - Resizable floating thumbstick synced to Options menu (Standard / Large / Extra Large)
 */
export const Camp25DView: React.FC<Camp25DViewProps> = ({
  profile,
  onUpdateProfile,
  onResetProfile,
  onReplayTutorial,
  onApplyInventoryAndGrant,
  onClaimReward,
  onClaimAllRewards,
  onUnequipAll,
  onLaunchRun,
  onReturnTitle,
  onPlayMergeSfx,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const campStickRef = useRef<TouchStickController>(new TouchStickController());
  const campStickBaseRef = useRef<HTMLDivElement | null>(null);
  const campStickKnobRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<PlayerProfile>(profile);
  profileRef.current = profile;

  const [openSheetTab, setOpenSheetTab] = useState<CrawlerSheetTab | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<GlitchNpcDialogue | null>(null);
  const [dialogueReply, setDialogueReply] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [nearbyStation, setNearbyStation] = useState<CampStation | null>(null);
  const [lockedWhisper, setLockedWhisper] = useState<string | null>(null);
  const lockedWhisperTimerRef = useRef<number | null>(null);
  const [ftueDismissed, setFtueDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SANCTUARY_FTUE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    return () => {
      if (lockedWhisperTimerRef.current !== null) {
        window.clearTimeout(lockedWhisperTimerRef.current);
        lockedWhisperTimerRef.current = null;
      }
    };
  }, []);

  const showLockedWhisper = () => {
    setLockedWhisper('Complete Tape 01 Training Broadcast first');
    if (lockedWhisperTimerRef.current !== null) {
      window.clearTimeout(lockedWhisperTimerRef.current);
    }
    lockedWhisperTimerRef.current = window.setTimeout(() => {
      lockedWhisperTimerRef.current = null;
      setLockedWhisper(null);
    }, 2400);
  };

  const isTabUnlocked = (tab: CrawlerSheetTab): boolean => {
    const feat = tabToSanctuaryFeature(tab);
    return feat ? isFeatureUnlocked(profile, feat) : true;
  };

  const tryOpenSheetTab = (tab: CrawlerSheetTab) => {
    const feat = tabToSanctuaryFeature(tab);
    if (feat && !isFeatureUnlocked(profileRef.current, feat)) {
      showLockedWhisper();
      return;
    }
    setOpenSheetTab(tab);
  };

  const dismissFtue = () => {
    setFtueDismissed(true);
    try {
      window.localStorage.setItem(SANCTUARY_FTUE_KEY, '1');
    } catch {
      // Ignore private browsing / storage quota errors
    }
  };

  const isColdOpen = profile.tutorialPhase === 'cold_open';
  const isTutorialActive =
    profile.tutorialPhase === 'cold_open' || profile.tutorialPhase === 'lilbot_wakeup';

  const showFtueBanner =
    !ftueDismissed &&
    !isTutorialActive &&
    profile.overallLevel <= 1 &&
    profile.totalExtractedRuns === 0 &&
    !openSheetTab &&
    !activeDialogue &&
    !showSettings;

  const keysRef = useRef<Set<string>>(new Set());
  const modalOpenRef = useRef(false);
  const syncLoopRef = useRef<(() => void) | null>(null);
  modalOpenRef.current = Boolean(openSheetTab || activeDialogue || showSettings);

  useEffect(() => {
    campStickRef.current.bindElements(campStickBaseRef.current, campStickKnobRef.current);
    campStickRef.current.setConfig(
      profile.thumbstickSize,
      profile.thumbstickScale,
      profile.thumbstickMode ?? 'fixed',
    );
    return () => {
      campStickRef.current.reset(true);
      campStickRef.current.bindElements(null, null);
    };
  }, []);

  useEffect(() => {
    campStickRef.current.setConfig(
      profile.thumbstickSize,
      profile.thumbstickScale,
      profile.thumbstickMode ?? 'fixed',
    );
  }, [profile.thumbstickSize, profile.thumbstickScale, profile.thumbstickMode]);

  useEffect(() => {
    if (openSheetTab || activeDialogue || showSettings) {
      campStickRef.current.reset(true);
      keysRef.current.clear();
    }
    syncLoopRef.current?.();
  }, [openSheetTab, activeDialogue, showSettings]);

  const heroRef = useRef({
    x: CAMP_CENTER_X,
    y: CAMP_CENTER_Y + 6,
    facingRight: true,
    walkPhase: 0,
    vx: 0,
    vy: 0,
    botX: CAMP_CENTER_X - 54,
    botY: CAMP_CENTER_Y + 2,
  });

  const camRef = useRef({ x: CAMP_CENTER_X, y: CAMP_CENTER_Y, zoom: 1 });
  const viewportSizeRef = useRef({ w: 420, h: 820 });
  const nearbyRef = useRef<CampStation | null>(null);
  const stationBadgesRef = useRef<Partial<Record<CrawlerSheetTab, number>>>({});

  const candidateTrack = TRACK_CATALOG[profile.selectedTrackIndex] ?? TRACK_CATALOG[0];
  const activeTrack = isTrackUnlocked(profile, candidateTrack.trackId).unlocked
    ? candidateTrack
    : TRACK_CATALOG[0];
  const activeEpisode = getEpisodeByTrackId(activeTrack.trackId);
  const activeTapeCode = activeTrack.tapeCode ?? activeEpisode.tapeCode;
  const vhsFxMode = profile.vhsFxMode ?? 'full';
  const shards = profile.salvageShards ?? 0;
  const xpToNext = overallXpForLevel(profile.overallLevel);
  const overallXpPct = Math.max(0, Math.min(100, (profile.overallXp / Math.max(1, xpToNext)) * 100));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const campImg = new Image();
    campImg.src = campClifftopUrl;

    // Preload ONLY Sanctuary cast & landmark sprites (keeps combat plates out of Sanctuary RAM)
    preloadSanctuaryUnitSprites();

    const embers: CampEmber[] = Array.from({ length: 28 }, () => ({
      x: 360 + Math.random() * 880,
      y: 220 + Math.random() * 500,
      vx: (Math.random() - 0.5) * 10,
      vy: -10 - Math.random() * 18,
      size: 1.3 + Math.random() * 1.9,
      alpha: 0.22 + Math.random() * 0.48,
      color: Math.random() < 0.72 ? '#C084FC' : '#F59E0B',
    }));

    const resize = () => {
      const w = Math.max(280, Math.round(canvas.clientWidth || window.innerWidth));
      const h = Math.max(420, Math.round(canvas.clientHeight || window.innerHeight));
      viewportSizeRef.current = { w, h };
      const isNarrow = window.innerWidth < 768 || navigator.maxTouchPoints > 0;
      const dpr = Math.min(isNarrow ? 1.5 : 1.75, window.devicePixelRatio || 1);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', resize);

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let elapsed = 0;

    const isStationUnlocked = (tab: CrawlerSheetTab): boolean => {
      const feat = tabToSanctuaryFeature(tab);
      return feat ? isFeatureUnlocked(profileRef.current, feat) : true;
    };

    const drawSoftLabel = (
      text: string,
      x: number,
      y: number,
      color: string,
      isNear: boolean,
      badgeCount = 0,
      locked = false,
    ) => {
      ctx.save();
      const displayText = locked ? `🔒 ${text}` : text;
      ctx.font = `${isNear && !locked ? '700' : '600'} ${isNear && !locked ? 14 : 12.5}px "Cinzel", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Soft ambient backdrop aura behind text (no visible box edges!)
      const tw = ctx.measureText(displayText).width;
      const halo = ctx.createRadialGradient(x, y, 4, x, y, tw * 0.68 + 18);
      halo.addColorStop(0, isNear && !locked ? 'rgba(18, 11, 32, 0.72)' : 'rgba(9, 7, 16, 0.52)');
      halo.addColorStop(1, 'rgba(9, 7, 16, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(x, y, tw * 0.68 + 18, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = isNear && !locked ? color : 'rgba(4, 3, 9, 0.92)';
      ctx.shadowBlur = isNear && !locked ? 14 : 8;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = locked ? '#8E86A8' : isNear ? '#FAF5FF' : '#DDD6EE';
      ctx.fillText(displayText, x, y);

      if (!locked && badgeCount > 0) {
        const badgeLabel = badgeCount > 99 ? '99+' : String(badgeCount);
        const bx = x + tw * 0.5 + 14;
        const by = y - 1;
        const br = badgeLabel.length > 2 ? 12 : 9.5;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.font = '800 10px "Cinzel", Georgia, serif';
        ctx.fillStyle = '#07050D';
        ctx.fillText(badgeLabel, bx, by + 0.5);
      }
      ctx.restore();
    };

    const frame = (now: number) => {
      rafId = 0;
      if (disposed || modalOpenRef.current || document.hidden) return;
      rafId = window.requestAnimationFrame(frame);

      try {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const vw = viewportSizeRef.current.w;
      const vh = viewportSizeRef.current.h;
      const hero = heroRef.current;

      if (!modalOpenRef.current) {
        const stickVec = campStickRef.current.sampleSmoothed(dt);
        let mx = stickVec.x;
        let my = stickVec.y;
        const keys = keysRef.current;
        if (keys.has('up')) my -= 1;
        if (keys.has('down')) my += 1;
        if (keys.has('left')) mx -= 1;
        if (keys.has('right')) mx += 1;

        const len = Math.hypot(mx, my);
        if (len > 0.04) {
          const speed = 272;
          const clampedMag = Math.min(1, len);
          const nx = (mx / len) * clampedMag;
          const ny = (my / len) * clampedMag;
          hero.vx = nx * speed;
          hero.vy = ny * speed * 0.78;
          hero.x += hero.vx * dt;
          hero.y += hero.vy * dt;
          hero.walkPhase += dt * 12;
          if (Math.abs(hero.vx) > 8) hero.facingRight = hero.vx > 0;
        } else {
          hero.vx = 0;
          hero.vy = 0;
        }

        let hx = hero.x;
        let hy = hero.y;
        const heroRad = 20;
        const firstBound = resolvePolygonBoundaryCollision(hx, hy, 22, CAMP_WALKABLE_POLYGON);
        hx = firstBound.x;
        hy = firstBound.y;

        // Solid grounded stone base collision for every non-portal Sanctuary station
        for (let pass = 0; pass < 2; pass += 1) {
          for (const st of CAMP_STATIONS) {
            const cr = st.colliderRadius ?? 0;
            if (cr <= 0) continue;
            const dx = hx - st.wx;
            const dy = (hy - st.wy) / 0.72;
            const d = Math.hypot(dx, dy);
            const minD = cr + heroRad;
            if (d < minD) {
              const ang = d > 0.001 ? Math.atan2(dy, dx) : Math.atan2(CAMP_CENTER_Y - st.wy, CAMP_CENTER_X - st.wx);
              hx = st.wx + Math.cos(ang) * minD;
              hy = st.wy + Math.sin(ang) * minD * 0.72;
            }
          }
          const reBound = resolvePolygonBoundaryCollision(hx, hy, 22, CAMP_WALKABLE_POLYGON);
          hx = reBound.x;
          hy = reBound.y;
        }
        hero.x = hx;
        hero.y = hy;

        // Keep Canon Little Bot cleanly grounded inside the courtyard walls & clear of solid stations
        const targetBotX = hero.x + (hero.facingRight ? -54 : 54);
        const targetBotY = hero.y - 10 + Math.sin(elapsed * 2.6) * 6;
        hero.botX += (targetBotX - hero.botX) * Math.min(1, dt * 4.8);
        hero.botY += (targetBotY - hero.botY) * Math.min(1, dt * 4.8);
        for (const st of CAMP_STATIONS) {
          const cr = st.colliderRadius ?? 0;
          if (cr <= 0) continue;
          const dx = hero.botX - st.wx;
          const dy = (hero.botY - st.wy) / 0.72;
          const d = Math.hypot(dx, dy);
          const minD = cr + 16;
          if (d < minD) {
            const ang = d > 0.001 ? Math.atan2(dy, dx) : 0;
            hero.botX = st.wx + Math.cos(ang) * minD;
            hero.botY = st.wy + Math.sin(ang) * minD * 0.72;
          }
        }
        const botBound = resolvePolygonBoundaryCollision(
          hero.botX,
          hero.botY,
          18,
          CAMP_WALKABLE_POLYGON,
        );
        hero.botX = botBound.x;
        hero.botY = botBound.y;

        let best: CampStation | null = null;
        let bestDist = Infinity;
        for (const st of CAMP_STATIONS) {
          const d = Math.hypot(hero.x - st.wx, hero.y - st.wy);
          if (d <= st.interactRadius && d < bestDist) {
            bestDist = d;
            best = st;
          }
        }
        if (best?.id !== nearbyRef.current?.id) {
          nearbyRef.current = best;
          setNearbyStation(best);
        }
      }

      const minScaleToCover = Math.max(vw / WORLD_W, vh / WORLD_H);
      const zoom = Math.max(minScaleToCover, 0.96);
      const halfVisW = vw / (2 * zoom);
      const halfVisH = vh / (2 * zoom);
      const targetCamX = Math.max(halfVisW, Math.min(WORLD_W - halfVisW, hero.x));
      const targetCamY = Math.max(halfVisH, Math.min(WORLD_H - halfVisH, hero.y - 18));
      camRef.current.x += (targetCamX - camRef.current.x) * Math.min(1, dt * 7);
      camRef.current.y += (targetCamY - camRef.current.y) * Math.min(1, dt * 7);
      camRef.current.zoom = zoom;

      const worldToScreen = (wx: number, wy: number) => ({
        x: (wx - camRef.current.x) * zoom + vw * 0.5,
        y: (wy - camRef.current.y) * zoom + vh * 0.5,
      });

      ctx.fillStyle = '#07060B';
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(vw * 0.5, vh * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-camRef.current.x, -camRef.current.y);

      if (campImg.complete && campImg.naturalWidth > 0) {
        ctx.drawImage(campImg, 0, 0, WORLD_W, WORLD_H);
      }

      // Soft sanctuary hearth moonlight pool at camp center
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.2);
      const centerGlow = ctx.createRadialGradient(
        CAMP_CENTER_X,
        CAMP_CENTER_Y - 10,
        14,
        CAMP_CENTER_X,
        CAMP_CENTER_Y - 10,
        175,
      );
      centerGlow.addColorStop(0, `rgba(192, 132, 252, ${0.12 + pulse * 0.09})`);
      centerGlow.addColorStop(0.6, `rgba(124, 58, 237, ${0.05 + pulse * 0.04})`);
      centerGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = centerGlow;
      ctx.beginPath();
      ctx.ellipse(CAMP_CENTER_X, CAMP_CENTER_Y - 10, 175, 102, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ground light pools for all 5 stations (soft blended radiance — zero dashed outlines!)
      for (const st of CAMP_STATIONS) {
        const unlocked = isStationUnlocked(st.id);
        const isNear = nearbyRef.current?.id === st.id;
        const rPulse = 1 + Math.sin(elapsed * 2.6 + st.wx * 0.01) * 0.06;
        const radX = (isNear ? 84 : 58) * rPulse;
        const radY = (isNear ? 44 : 30) * rPulse;

        ctx.save();
        if (!unlocked) ctx.globalAlpha = 0.28;
        const pool = ctx.createRadialGradient(st.wx, st.wy + 4, 6, st.wx, st.wy + 4, radX);
        pool.addColorStop(0, `${st.color}${isNear ? '44' : '22'}`);
        pool.addColorStop(0.55, `${st.color}${isNear ? '1A' : '0B'}`);
        pool.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(st.wx, st.wy + 4, radX, radY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Y-Sorted Painted Gothic Landmarks + 2.5D Animated Sanctuary Crew
      const actors: Array<{ y: number; draw: () => void }> = [];

      for (const st of CAMP_STATIONS) {
        if (!st.spriteUnitKey) continue;
        const station = st;
        actors.push({
          y: station.wy,
          draw: () => {
            const isNear = nearbyRef.current?.id === station.id;
            const sprite = getGothicUnitSprite(station.spriteUnitKey!, 'sanctuary');
            const plinthSprite = station.plinthUnitKey
              ? getGothicUnitSprite(station.plinthUnitKey, 'sanctuary')
              : null;
            const bob =
              station.id === 'tree'
                ? Math.sin(elapsed * 2.1 + station.wx * 0.01) * 1.8
                : 0;

            ctx.save();
            // Grounded ambient contact shadow beneath the carved stone plinth
            const shadGrad = ctx.createRadialGradient(
              station.wx,
              station.wy + 10,
              6,
              station.wx,
              station.wy + 10,
              54,
            );
            shadGrad.addColorStop(0, 'rgba(4, 3, 9, 0.72)');
            shadGrad.addColorStop(0.65, 'rgba(4, 3, 9, 0.34)');
            shadGrad.addColorStop(1, 'rgba(4, 3, 9, 0)');
            ctx.fillStyle = shadGrad;
            ctx.beginPath();
            ctx.ellipse(station.wx, station.wy + 10, 54, 22, 0, 0, Math.PI * 2);
            ctx.fill();

            // Carved obsidian circular runic plinth seating the station onto the cobblestones
            if (plinthSprite) {
              const pW = 104;
              const pH = (pW * plinthSprite.height) / Math.max(1, plinthSprite.width);
              ctx.drawImage(
                plinthSprite,
                station.wx - pW * 0.5,
                station.wy - pH * 0.54 + 6,
                pW,
                pH,
              );
            }

            if (sprite) {
              const unlocked = isStationUnlocked(station.id);
              const targetH = (station.spriteHeight ?? 120) * (isNear && unlocked ? 1.04 : 1);
              const aspect = sprite.width / Math.max(1, sprite.height);
              const targetW = targetH * aspect;
              if (!unlocked) ctx.globalAlpha = 0.48;
              ctx.drawImage(
                sprite,
                station.wx - targetW * 0.5,
                station.wy - targetH + 8 + bob,
                targetW,
                targetH,
              );
            }
            ctx.restore();

            const unlocked = isStationUnlocked(station.id);
            drawSoftLabel(
              station.title,
              station.wx,
              station.wy + station.labelOffsetY,
              station.color,
              isNear,
              unlocked ? (stationBadgesRef.current[station.id] ?? 0) : 0,
              !unlocked,
            );
          },
        });
      }

      // Purely masked Archway Rift clipped 100% strictly inside the existing painted stone archway opening
      // ZERO added fake columns, ZERO fake stone slabs — only the painted archway itself frames the rift!
      const portalSt = CAMP_STATIONS.find((s) => s.id === 'portal')!;
      actors.push({
        y: 332,
        draw: () => {
          const isNear = nearbyRef.current?.id === 'portal';
          const cx = 1095;
          const cy = 242;

          // Exact inner sky opening of the painted gothic stone archway in gl_sanctuary_clifftop_1796234358743.jpg
          const tracePaintedArchAperture = () => {
            const xL = 1056;
            const xR = 1136;
            const baseL = 312;
            const baseR = 358;
            const shL = 204;
            const shR = 234;
            const apexX = 1094;
            const apexY = 128;
            ctx.beginPath();
            ctx.moveTo(xL, baseL);
            ctx.lineTo(xL, shL);
            ctx.quadraticCurveTo(xL + 6, 152, apexX, apexY);
            ctx.quadraticCurveTo(xR - 6, 166, xR, shR);
            ctx.lineTo(xR, baseR);
            ctx.quadraticCurveTo(cx, 336, xL, baseL);
            ctx.closePath();
          };

          ctx.save();
          // Feather-soft violet moonlight spill kissing the painted flagstones right in front of the arch
          const floorSpill = ctx.createRadialGradient(1084, 356, 6, 1072, 372, isNear ? 96 : 68);
          floorSpill.addColorStop(0, `rgba(147, 51, 234, ${isNear ? 0.24 : 0.12})`);
          floorSpill.addColorStop(0.55, `rgba(88, 28, 135, ${isNear ? 0.09 : 0.04})`);
          floorSpill.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = floorSpill;
          ctx.beginPath();
          ctx.ellipse(1072, 372, isNear ? 88 : 62, isNear ? 36 : 24, 0.42, 0, Math.PI * 2);
          ctx.fill();

          // Portal nebula + sparks clipped 100% strictly inside the existing stone archway opening
          ctx.save();
          tracePaintedArchAperture();
          ctx.clip();

          const veilGrad = ctx.createRadialGradient(
            cx + Math.sin(elapsed * 1.4) * 3.5,
            cy + Math.cos(elapsed * 1.1) * 4.5,
            6,
            cx,
            cy,
            108,
          );
          veilGrad.addColorStop(0, isNear ? 'rgba(216, 180, 254, 0.72)' : 'rgba(192, 132, 252, 0.56)');
          veilGrad.addColorStop(0.32, isNear ? 'rgba(126, 34, 206, 0.72)' : 'rgba(107, 33, 168, 0.62)');
          veilGrad.addColorStop(0.7, 'rgba(46, 16, 101, 0.78)');
          veilGrad.addColorStop(1, 'rgba(11, 7, 22, 0.92)');
          ctx.fillStyle = veilGrad;
          ctx.fillRect(1050, 120, 96, 248);

          // Soft painterly nebula swirls inside the stone opening
          ctx.save();
          ctx.translate(cx, cy);
          ctx.transform(1, 0.34, 0, 1, 0, 0);
          ctx.rotate(elapsed * 0.58);
          for (let arm = 0; arm < 3; arm += 1) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.strokeStyle =
              arm === 0
                ? 'rgba(134, 239, 172, 0.24)'
                : arm === 1
                  ? 'rgba(233, 213, 255, 0.32)'
                  : 'rgba(168, 85, 247, 0.36)';
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, 12 + arm * 8.5, 0.25, Math.PI * 1.12);
            ctx.stroke();
          }
          ctx.restore();

          // Rising mist sparks contained inside the painted stone arch
          for (let m = 0; m < 6; m += 1) {
            const phase = (elapsed * 0.44 + m * 0.165) % 1;
            const mx = cx + Math.sin(elapsed * 1.7 + m * 2.4) * 20;
            const my = 334 - phase * 184;
            ctx.fillStyle =
              m % 3 === 0
                ? `rgba(134, 239, 172, ${(1 - phase) * 0.56})`
                : `rgba(233, 213, 255, ${(1 - phase) * 0.60})`;
            ctx.beginPath();
            ctx.arc(mx, my, 1.0 + (1 - phase) * 1.3, 0, Math.PI * 2);
            ctx.fill();
          }

          // Recessed ambient shadow along inner stone edges so the portal recedes cleanly behind the painted masonry
          const jambShadow = ctx.createLinearGradient(1056, 236, 1136, 236);
          jambShadow.addColorStop(0, 'rgba(8, 6, 16, 0.94)');
          jambShadow.addColorStop(0.2, 'rgba(8, 6, 16, 0.32)');
          jambShadow.addColorStop(0.5, 'rgba(8, 6, 16, 0)');
          jambShadow.addColorStop(0.8, 'rgba(8, 6, 16, 0.32)');
          jambShadow.addColorStop(1, 'rgba(8, 6, 16, 0.94)');
          ctx.fillStyle = jambShadow;
          ctx.fillRect(1054, 124, 86, 240);

          const archOverhang = ctx.createLinearGradient(cx, 128, cx, 358);
          archOverhang.addColorStop(0, 'rgba(8, 6, 16, 0.90)');
          archOverhang.addColorStop(0.2, 'rgba(8, 6, 16, 0.22)');
          archOverhang.addColorStop(0.8, 'rgba(8, 6, 16, 0)');
          archOverhang.addColorStop(1, 'rgba(10, 8, 18, 0.84)');
          ctx.fillStyle = archOverhang;
          ctx.fillRect(1054, 124, 86, 240);
          ctx.restore();

          ctx.restore();

          const portalUnlockedNow = isStationUnlocked('portal');
          drawSoftLabel(
            portalSt.title,
            cx,
            102,
            portalSt.color,
            isNear,
            portalUnlockedNow ? (stationBadgesRef.current.portal ?? 0) : 0,
            !portalUnlockedNow,
          );
        },
      });

      // Drunken Lager Bot's Forge (Grounded stone hearth + anvil + keg firmly seated on the cobblestone plaza!)
      const forgeSt = CAMP_STATIONS.find((s) => s.id === 'forge')!;
      actors.push({
        y: forgeSt.wy,
        draw: () => {
          const isNear = nearbyRef.current?.id === 'forge';
          const lbBob = Math.sin(elapsed * 2.7) * 1.8;
          const tipsyTilt = Math.sin(elapsed * 2.15) * 0.062 + Math.cos(elapsed * 4.3) * 0.016;
          ctx.save();

          // Broad grounded shadow under the stone blacksmith hearth & Lager Bot
          const fShad = ctx.createRadialGradient(
            forgeSt.wx,
            forgeSt.wy + 10,
            10,
            forgeSt.wx,
            forgeSt.wy + 10,
            74,
          );
          fShad.addColorStop(0, 'rgba(4, 3, 9, 0.74)');
          fShad.addColorStop(0.68, 'rgba(4, 3, 9, 0.34)');
          fShad.addColorStop(1, 'rgba(4, 3, 9, 0)');
          ctx.fillStyle = fShad;
          ctx.beginPath();
          ctx.ellipse(forgeSt.wx, forgeSt.wy + 10, 74, 28, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm flickering amber forge fire bounce across the cobblestones
          const fireFlicker = 0.88 + Math.sin(elapsed * 9.2) * 0.12;
          const hearthGlow = ctx.createRadialGradient(
            forgeSt.wx - 16,
            forgeSt.wy + 6,
            4,
            forgeSt.wx - 16,
            forgeSt.wy + 6,
            66 * fireFlicker,
          );
          hearthGlow.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
          hearthGlow.addColorStop(0.55, 'rgba(217, 119, 6, 0.10)');
          hearthGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = hearthGlow;
          ctx.beginPath();
          ctx.ellipse(forgeSt.wx - 16, forgeSt.wy + 6, 66 * fireFlicker, 26 * fireFlicker, 0, 0, Math.PI * 2);
          ctx.fill();

          // Grounded Stone Forge Hearth, Anvil & Beer Keg prop (Sanctuary harmonized)
          const hearthSprite = getGothicUnitSprite('prop_forge_hearth', 'sanctuary');
          if (hearthSprite) {
            const hH = 104;
            const hW = hH * (hearthSprite.width / Math.max(1, hearthSprite.height));
            ctx.drawImage(
              hearthSprite,
              forgeSt.wx - hW * 0.56 - 10,
              forgeSt.wy - hH * 0.78 + 10,
              hW,
              hH,
            );
          }

          // Drunken Lager Bot planted cleanly on the cobblestone floor right next to his anvil
          const lagerX = forgeSt.wx + 24;
          const lagerY = forgeSt.wy + 10;
          ctx.fillStyle = 'rgba(4, 3, 9, 0.58)';
          ctx.beginPath();
          ctx.ellipse(lagerX, lagerY + 3, 28, 11, 0, 0, Math.PI * 2);
          ctx.fill();

          const gothicLager = getGothicUnitSprite('lager_bot', 'sanctuary');
          if (gothicLager) {
            ctx.save();
            ctx.translate(lagerX, lagerY + lbBob);
            ctx.rotate(tipsyTilt);
            if (hero.x < lagerX) ctx.scale(-1, 1);
            const aspect = gothicLager.width / Math.max(1, gothicLager.height);
            const h = isNear ? 100 : 94;
            const w = h * aspect;
            ctx.drawImage(gothicLager, -w * 0.5, -h * 0.92, w, h);
            ctx.restore();
          }

          // Comedic rising golden-cream foam bubbles drifting from Lager Bot's overflowing stein
          for (let b = 0; b < 4; b += 1) {
            const bPhase = (elapsed * 0.62 + b * 0.25) % 1;
            const dir = hero.x < lagerX ? -1 : 1;
            const bx = lagerX + dir * 22 + Math.sin(elapsed * 3.1 + b * 1.9) * 6;
            const by = lagerY - 52 - bPhase * 40;
            const br = 2.0 + (1 - bPhase) * 2.1;
            ctx.fillStyle = `rgba(254, 243, 199, ${(1 - bPhase) * 0.72})`;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(24, 18, 12, ${(1 - bPhase) * 0.55})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
          ctx.restore();

          const forgeUnlockedNow = isStationUnlocked('forge');
          drawSoftLabel(
            forgeSt.title,
            forgeSt.wx,
            forgeSt.wy + forgeSt.labelOffsetY,
            forgeSt.color,
            isNear,
            0,
            !forgeUnlockedNow,
          );
        },
      });

      // Canon Stylized Little Bot (grounded contact shadow + subtle lively skip beside Hero!)
      actors.push({
        y: hero.botY,
        draw: () => {
          const moving = Math.hypot(hero.vx, hero.vy) > 10;
          const bBob = moving
            ? -Math.abs(Math.sin(elapsed * 9.5)) * 4.5
            : Math.sin(elapsed * 3.6) * 1.8;
          ctx.save();
          // Grounded contact shadow directly underneath Little Bot's feet
          const bShad = ctx.createRadialGradient(
            hero.botX,
            hero.botY + 5,
            2,
            hero.botX,
            hero.botY + 5,
            18,
          );
          bShad.addColorStop(0, 'rgba(4, 3, 9, 0.66)');
          bShad.addColorStop(0.65, 'rgba(4, 3, 9, 0.28)');
          bShad.addColorStop(1, 'rgba(4, 3, 9, 0)');
          ctx.fillStyle = bShad;
          ctx.beginPath();
          ctx.ellipse(hero.botX, hero.botY + 5, 18, 8, 0, 0, Math.PI * 2);
          ctx.fill();

          const gothicLilbot = getGothicUnitSprite('lilbot', 'sanctuary');
          if (gothicLilbot) {
            ctx.translate(hero.botX, hero.botY + 4 + bBob);
            if (!hero.facingRight) ctx.scale(-1, 1);
            const aspect = gothicLilbot.width / Math.max(1, gothicLilbot.height);
            const h = 58;
            const w = h * aspect;
            ctx.drawImage(gothicLilbot, -w * 0.5, -h * 0.94, w, h);
          }
          ctx.restore();
        },
      });

      actors.push({
        y: hero.y,
        draw: () => {
          const moving = Math.hypot(hero.vx, hero.vy) > 10;
          const stride = Math.sin(hero.walkPhase);
          const bob = moving ? -Math.abs(stride) * 7 : Math.sin(elapsed * 3.1) * 2;
          const sx = (hero.facingRight ? 1 : -1) * (1 + (moving ? Math.abs(stride) * 0.06 : 0));
          const sy = 1 - (moving ? Math.abs(stride) * 0.05 : 0);
          const lean = (hero.vx / 265) * 0.09;

          ctx.save();
          const aura = ctx.createRadialGradient(hero.x, hero.y + 5, 4, hero.x, hero.y + 5, 36);
          aura.addColorStop(0, 'rgba(192, 132, 252, 0.2)');
          aura.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.ellipse(hero.x, hero.y + 5, 36, 16, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(4, 3, 9, 0.62)';
          ctx.beginPath();
          ctx.ellipse(hero.x, hero.y + 5, 25, 11, 0, 0, Math.PI * 2);
          ctx.fill();

          const gothicHero = getGothicUnitSprite('hero_hooded', 'sanctuary');
          if (gothicHero) {
            ctx.translate(hero.x, hero.y + 5 + bob);
            ctx.rotate(lean);
            ctx.scale(sx, sy);
            const aspect = gothicHero.width / Math.max(1, gothicHero.height);
            const h = 98;
            const w = h * aspect;
            ctx.drawImage(gothicHero, -w * 0.5, -h * 0.94, w, h);
          }
          ctx.restore();
        },
      });

      actors.sort((a, b) => a.y - b.y);
      for (const a of actors) a.draw();

      for (const em of embers) {
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        if (em.y < 140) {
          em.y = 740;
          em.x = 360 + Math.random() * 880;
        }
        ctx.save();
        ctx.globalAlpha = em.alpha * (0.65 + 0.35 * Math.sin(elapsed * 4 + em.x));
        ctx.fillStyle = em.color;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      // Soft gothic edge vignette
      const vig = ctx.createRadialGradient(
        vw * 0.5,
        vh * 0.5,
        Math.min(vw, vh) * 0.34,
        vw * 0.5,
        vh * 0.5,
        Math.max(vw, vh) * 0.78,
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(4, 3, 8, 0.62)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);

      // Soft luminous off-screen compass pointers (zero hard black outline)
      const margin = 28;
      for (const st of CAMP_STATIONS) {
        const sp = worldToScreen(st.wx, st.wy);
        if (sp.x >= 20 && sp.x <= vw - 20 && sp.y >= 74 && sp.y <= vh - 120) continue;
        const cx = vw * 0.5;
        const cy = vh * 0.5;
        const ang = Math.atan2(sp.y - cy, sp.x - cx);
        const px = Math.max(margin, Math.min(vw - margin, cx + Math.cos(ang) * (vw * 0.44)));
        const py = Math.max(82, Math.min(vh - 134, cy + Math.sin(ang) * (vh * 0.36)));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.shadowColor = st.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = st.color;
        ctx.globalAlpha = isStationUnlocked(st.id) ? 0.85 : 0.24;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-6, -5.5);
        ctx.lineTo(-2.5, 0);
        ctx.lineTo(-6, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      } catch (err) {
        console.error('[Sanctuary] Frame error:', err);
      }
    };

    const syncLoop = () => {
      if (disposed) return;
      if (modalOpenRef.current || document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };
    syncLoopRef.current = syncLoop;
    document.addEventListener('visibilitychange', syncLoop);
    syncLoop();

    return () => {
      disposed = true;
      syncLoopRef.current = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      document.removeEventListener('visibilitychange', syncLoop);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      campImg.onload = null;
      campImg.onerror = null;
      campImg.src = '';
      canvas.width = 0;
      canvas.height = 0;
    };
  }, []);

  useEffect(() => {
    const mapKey = (e: KeyboardEvent): string | null => {
      const k = e.key.toLowerCase();
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || k === 'w') return 'up';
      if (e.code === 'KeyS' || e.code === 'ArrowDown' || k === 's') return 'down';
      if (e.code === 'KeyA' || e.code === 'ArrowLeft' || k === 'a') return 'left';
      if (e.code === 'KeyD' || e.code === 'ArrowRight' || k === 'd') return 'right';
      return null;
    };

    const onDown = (e: KeyboardEvent) => {
      if (modalOpenRef.current) {
        if (e.code === 'Escape') {
          setOpenSheetTab(null);
          setActiveDialogue(null);
          setShowSettings(false);
        }
        return;
      }
      const dir = mapKey(e);
      if (dir) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        keysRef.current.add(dir);
      }
      if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && nearbyRef.current) {
        e.preventDefault();
        tryOpenSheetTab(nearbyRef.current.id);
      }
    };

    const onUp = (e: KeyboardEvent) => {
      const dir = mapKey(e);
      if (dir) keysRef.current.delete(dir);
    };

    const onBlur = () => {
      keysRef.current.clear();
      campStickRef.current.reset(true);
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalOpenRef.current) return;
    campStickRef.current.handlePointerDown(e, e.currentTarget.getBoundingClientRect());
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalOpenRef.current) return;
    campStickRef.current.handlePointerMove(e, e.currentTarget.getBoundingClientRect());
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalOpenRef.current) {
      campStickRef.current.reset(true);
      return;
    }
    const result = campStickRef.current.handlePointerUp(e, e.currentTarget.getBoundingClientRect());
    if (result.wasTap) {
      const vw = viewportSizeRef.current.w;
      const vh = viewportSizeRef.current.h;
      const { x: cx, y: cy, zoom } = camRef.current;
      const wx = (result.tapX - vw * 0.5) / zoom + cx;
      const wy = (result.tapY - vh * 0.5) / zoom + cy;
      for (const st of CAMP_STATIONS) {
        if (st.tapHitbox) {
          const nx = (wx - st.tapHitbox.cx) / st.tapHitbox.rx;
          const ny = (wy - st.tapHitbox.cy) / st.tapHitbox.ry;
          if (nx * nx + ny * ny <= 1) {
            tryOpenSheetTab(st.id);
            return;
          }
        }
        if (Math.hypot(wx - st.wx, wy - (st.wy - 34)) <= 96) {
          tryOpenSheetTab(st.id);
          return;
        }
      }
    }
  };

  const handlePointerCancel = () => {
    campStickRef.current.reset(true);
  };

  const handleSalvageGrant = (
    nextGrid: BackpackItemInstance[],
    nextStash: BackpackItemInstance[],
    xpGain?: number,
    shardGain?: number,
  ) => {
    onApplyInventoryAndGrant(nextGrid, nextStash, xpGain ?? 0, shardGain ?? 0);
  };

  const openNpcDialogue = (speakerId: GlitchNpcDialogue['speakerId']) => {
    setActiveDialogue(CAMP_DIALOGUES[speakerId]);
    setDialogueReply(null);
  };

  const dialogueUnitKey: GothicUnitKey =
    activeDialogue?.speakerId === 'blue_bot'
      ? 'lilbot'
      : activeDialogue?.speakerId === 'lexicon_keeper'
        ? 'lexicon_keeper'
        : 'lager_bot';
  const dialogueGothicThumb = useGothicUnitThumb(dialogueUnitKey);

  const unclaimedBestiary = countUnclaimedBestiary(profile);
  const unclaimedBounties = countUnclaimedBounties(profile);
  const unclaimedMastery = countUnclaimedTrackMastery(profile, TRACK_CATALOG);
  const activeContractCount = profile.activeRiskContracts?.length ?? 0;

  // Per-track unlocked Risk Tier (falls back safely to legacy profile.unlockedRiskTier)
  const activeTrackUnlockedRisk = useMemo(
    () => getUnlockedRiskTier(profile, activeTrack.trackId),
    [profile, activeTrack.trackId],
  );
  const effectiveRiskTier = Math.min(profile.selectedRiskTier ?? 0, activeTrackUnlockedRisk);

  // Satchel progression badge: ready merges + stash items that fit open grid slots or upgrade equipped relics
  const satchelBadgeCount = useMemo(() => {
    const grid = profile.equippedGrid ?? [];
    const stash = profile.hubStash ?? [];
    if (stash.length === 0 && grid.length < 2) return 0;

    const mergeCount = findAllMergeOpportunities(grid, stash, true).length;
    const { cols, rows } = getBackpackGridSize(profile.skillTreeRanks?.['backpack_size'] ?? 0);

    const bestEquippedById = new Map<string, { rarityIdx: number; tier: number; iLv: number }>();
    for (const eq of grid) {
      const rIdx = RARITY_ORDER.indexOf(eq.rarity);
      const iLv = getItemLevel(eq);
      const prev = bestEquippedById.get(eq.itemId);
      if (
        !prev ||
        rIdx > prev.rarityIdx ||
        (rIdx === prev.rarityIdx && eq.tier > prev.tier) ||
        (rIdx === prev.rarityIdx && eq.tier === prev.tier && iLv > prev.iLv)
      ) {
        bestEquippedById.set(eq.itemId, { rarityIdx: rIdx, tier: eq.tier, iLv });
      }
    }

    let actionableStash = 0;
    for (const item of stash) {
      const iLv = getItemLevel(item);
      if (iLv > profile.overallLevel) continue;
      const fitsOpenSlot = findFirstFit(grid, item.itemId, cols, rows) !== null;
      const eqBest = bestEquippedById.get(item.itemId);
      const rIdx = RARITY_ORDER.indexOf(item.rarity);
      const isUpgrade =
        Boolean(eqBest) &&
        (rIdx > eqBest!.rarityIdx ||
          (rIdx === eqBest!.rarityIdx && item.tier > eqBest!.tier) ||
          (rIdx === eqBest!.rarityIdx && item.tier === eqBest!.tier && iLv > eqBest!.iLv));
      if (fitsOpenSlot || isUpgrade) {
        actionableStash += 1;
      }
    }
    return mergeCount + actionableStash;
  }, [profile.equippedGrid, profile.hubStash, profile.skillTreeRanks, profile.overallLevel]);

  // Constellation (Stars) badge: available unspent SP when at least one unlocked star is affordable
  const starsBadgeCount = useMemo(() => {
    const sp = profile.skillPoints ?? 0;
    if (sp <= 0) return 0;
    const ranks = profile.skillTreeRanks ?? {};
    let affordable = 0;
    for (const node of SKILL_TREE_NODES) {
      const rank = ranks[node.id] ?? 0;
      if (rank >= node.maxRank) continue;
      const unlock = getNodeUnlockStatus(node, profile.overallLevel, ranks);
      if (!unlock.unlocked) continue;
      if (sp >= getSkillNodeRankCost(node, rank)) {
        affordable += 1;
      }
    }
    return affordable > 0 ? sp : 0;
  }, [profile.skillPoints, profile.skillTreeRanks, profile.overallLevel]);

  const satchelUnlocked = isFeatureUnlocked(profile, 'satchel');
  const constellationUnlocked = isFeatureUnlocked(profile, 'constellation');
  const forgeUnlocked = isFeatureUnlocked(profile, 'forge');
  const lexiconUnlocked = isFeatureUnlocked(profile, 'lexicon');
  const bountiesUnlocked = isFeatureUnlocked(profile, 'bounties');
  const portalUnlocked = isFeatureUnlocked(profile, 'portal');

  // Sync canvas station badges (Forge intentionally omitted — no noisy Forge badge; hide badges on locked features)
  stationBadgesRef.current = {
    pack: satchelUnlocked ? satchelBadgeCount : 0,
    tree: constellationUnlocked ? starsBadgeCount : 0,
    lexicon: lexiconUnlocked ? unclaimedBestiary : 0,
    portal: portalUnlocked ? unclaimedMastery : 0,
  };

  const dockButtons: Array<{
    id: CrawlerSheetTab;
    label: string;
    emblem: GothicEmblemKind;
    unlocked: boolean;
    badge?: number;
    badgeBg?: string;
    badgeGlow?: string;
  }> = [
    {
      id: 'pack',
      label: 'Satchel',
      emblem: 'satchel',
      unlocked: satchelUnlocked,
      badge: satchelUnlocked && satchelBadgeCount > 0 ? satchelBadgeCount : undefined,
      badgeBg: '#38BDF8',
      badgeGlow: 'rgba(56,189,248,0.72)',
    },
    {
      id: 'tree',
      label: 'Stars',
      emblem: 'astrolabe',
      unlocked: constellationUnlocked,
      badge: constellationUnlocked && starsBadgeCount > 0 ? starsBadgeCount : undefined,
      badgeBg: '#C084FC',
      badgeGlow: 'rgba(192,132,252,0.72)',
    },
    { id: 'forge', label: 'Forge', emblem: 'forge', unlocked: forgeUnlocked },
    {
      id: 'lexicon',
      label: 'Bestiary',
      emblem: 'grimoire',
      unlocked: lexiconUnlocked,
      badge: lexiconUnlocked && unclaimedBestiary > 0 ? unclaimedBestiary : undefined,
      badgeBg: '#E879F9',
      badgeGlow: 'rgba(232,121,249,0.72)',
    },
    {
      id: 'portal',
      label: 'Portal',
      emblem: 'portal',
      unlocked: portalUnlocked,
      badge: portalUnlocked && unclaimedMastery > 0 ? unclaimedMastery : undefined,
      badgeBg: '#F59E0B',
      badgeGlow: 'rgba(245,158,11,0.72)',
    },
  ];
  const heroHudPortraitUrl = useGothicUnitThumb('hero_hooded');

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07060B] select-none">
      {/* LIVE PAINTED 2D CLIFFTOP SANCTUARY + BESPOKE GOTHIC STATIONS */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="absolute inset-0 h-full w-full touch-none"
      />

      {/* GRAPHIC-NOVEL TOP SANCTUARY CREST BAR (ANDROID PORTRAIT) */}
      <div className="pointer-events-none fixed left-0 right-0 top-0 z-20 flex w-full items-start justify-between gap-2 p-2.5 pt-safe">
        <button
          type="button"
          onClick={() => setOpenSheetTab('character')}
          className="ink-panel pointer-events-auto flex min-w-0 items-center gap-2 px-2.5 py-1.5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <div
            className="hud-octagon flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border-[2px] border-[#09090D] bg-[#0B0A12]"
            style={{ boxShadow: '0 0 14px rgba(168, 85, 247, 0.32)' }}
          >
            {heroHudPortraitUrl ? (
              <img
                src={heroHudPortraitUrl}
                alt="GlitchBorn Survivor"
                className="h-full w-full scale-110 object-cover object-top"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="font-glitch text-xs font-black text-[#C084FC]">GB</span>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-glitch truncate text-sm leading-none text-[#FAF4EA]">
              GLITCHBORN
            </h1>
            <div className="mt-1 flex items-center gap-1.5 font-mono-num text-[10px] text-[#C8BADF]">
              <span className="font-bold text-[#4ADE80]">LV {profile.overallLevel}</span>
              <span className="text-white/25">·</span>
              <span>
                <strong className="text-[#C084FC]">{profile.skillPoints}</strong> SP
              </span>
              <span className="text-white/25">·</span>
              <span>
                <strong className="text-[#F59E0B]">{shards}</strong> Sh
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <div className="h-1.5 w-20 overflow-hidden border border-[#09090D] bg-[#07050C]">
                <div
                  className="h-full bg-gradient-to-r from-[#4ADE80] via-[#A855F7] to-[#38BDF8]"
                  style={{ width: `${overallXpPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[9px] text-[#A99AC2]">
                {profile.overallXp}/{xpToNext}
              </span>
            </div>
          </div>
        </button>

        {/* Right: Title Menu, Camp Crew, Bounties & Sanctuary Options */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1">
          {onReturnTitle && (
            <button
              type="button"
              onClick={onReturnTitle}
              aria-label="Return to Title Screen"
              title="Title Screen"
              className="ink-btn-secondary flex h-10 w-10 items-center justify-center text-[#EFE6F9] cursor-pointer"
            >
              <Home className="h-4 w-4 text-[#E5B869]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openNpcDialogue('lager_bot')}
            aria-label="Talk to Camp Crew"
            className="gothic-medallion-btn flex h-11 w-11 items-center justify-center text-[#ECE9F5] cursor-pointer"
          >
            <GothicEmblem kind="crew" size={22} />
          </button>
          <button
            type="button"
            onClick={() => tryOpenSheetTab('bounties')}
            aria-label="Sanctuary Bounties"
            className={`gothic-medallion-btn relative flex h-11 w-11 items-center justify-center text-[#ECE9F5] cursor-pointer ${
              bountiesUnlocked ? '' : 'opacity-55 saturate-50'
            }`}
          >
            <GothicEmblem kind="bounty" size={22} />
            {bountiesUnlocked ? (
              unclaimedBounties > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#09090D] bg-[#4ADE80] px-1 font-mono-num text-[9px] font-extrabold text-[#050408]">
                  {unclaimedBounties}
                </span>
              )
            ) : (
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#130E22]/95 text-[#A99BC4] ring-1 ring-white/20"
              >
                <Lock className="h-2.5 w-2.5" />
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Sanctuary Options"
            className="gothic-medallion-btn flex h-11 w-11 items-center justify-center text-[#ECE9F5] cursor-pointer"
          >
            <GothicEmblem kind="options" size={22} />
          </button>
        </div>
      </div>

      {/* 1-TIME LEVEL-1 SANCTUARY FTUE WELCOME BANNER (persisted in localStorage) */}
      {showFtueBanner && (
        <div className="pointer-events-none fixed left-2.5 right-2.5 top-[78px] z-20 flex justify-center sm:left-4 sm:right-4">
          <div className="stone-panel pointer-events-auto flex w-full max-w-md flex-col gap-2 p-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-xs font-bold tracking-wide text-[#F3E8FF]">
                  Welcome to the Clifftop Sanctuary
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#CFC6E4]">
                  Drag the thumbstick (or WASD) to roam camp, or tap any dock icon below:
                </p>
              </div>
              <button
                type="button"
                onClick={dismissFtue}
                aria-label="Dismiss welcome guide"
                className="stone-button flex h-7 w-7 shrink-0 items-center justify-center text-[#D6CEEA] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px] leading-tight">
              <div className="iron-grid-cell px-2 py-1.5">
                <div className="font-display font-bold text-[#38BDF8]">Satchel</div>
                <div className="mt-0.5 text-[#B8AED6]">Equip &amp; merge relics on your grid.</div>
              </div>
              <div className="iron-grid-cell px-2 py-1.5">
                <div className="font-display font-bold text-[#C084FC]">Stars</div>
                <div className="mt-0.5 text-[#B8AED6]">Spend Skill Points in the Star-Map.</div>
              </div>
              <div className="iron-grid-cell px-2 py-1.5">
                <div className="font-display font-bold text-[#4ADE80]">Portal</div>
                <div className="mt-0.5 text-[#B8AED6]">Enter the Rift to launch a run.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissFtue}
              className="stone-button-primary min-h-[36px] w-full font-display text-[11px] font-bold tracking-wide text-white cursor-pointer"
            >
              Got It — Explore Sanctuary
            </button>
          </div>
        </div>
      )}

      {/* ZERO-RENDER GPU-COMPOSITING DYNAMIC-FOLLOW SANCTUARY JOYSTICK */}
      <div
        ref={campStickBaseRef}
        className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
        style={{ opacity: 0, transition: 'opacity 110ms ease-out' }}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(168, 85, 247, 0.22) 0%, rgba(30, 18, 52, 0.44) 52%, rgba(16, 12, 28, 0.16) 76%, rgba(16, 12, 28, 0) 100%)',
            boxShadow: 'inset 0 0 26px rgba(192, 132, 252, 0.26)',
          }}
        />
        <div
          ref={campStickKnobRef}
          className="absolute left-0 top-0 rounded-full will-change-transform"
          style={{
            background:
              'radial-gradient(circle at 38% 34%, rgba(250, 245, 255, 0.96) 0%, rgba(196, 152, 255, 0.84) 52%, rgba(139, 92, 246, 0.36) 100%)',
            boxShadow: '0 0 24px rgba(192, 132, 252, 0.62)',
          }}
        />
      </div>

      {/* PROXIMITY INTERACT BANNER & PORTRAIT THUMB-ERGONOMIC BOTTOM DOCK */}
      <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 flex flex-col items-center gap-2 p-2.5 pb-safe">
        {lockedWhisper && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none flex items-center gap-1.5 rounded-full border border-[#C084FC]/35 bg-[#120D22]/92 px-3.5 py-1.5 text-[11px] font-semibold text-[#E9D5FF] shadow-[0_6px_22px_rgba(0,0,0,0.72)]"
          >
            <Lock className="h-3 w-3 shrink-0 text-[#FBBF24]" />
            <span>{lockedWhisper}</span>
          </div>
        )}

        {nearbyStation && !openSheetTab && !activeDialogue && !showSettings && (
          <div className="pointer-events-auto flex items-center gap-2">
            {(() => {
              const nearbyUnlocked = isTabUnlocked(nearbyStation.id);
              return (
                <button
                  type="button"
                  onClick={() => tryOpenSheetTab(nearbyStation.id)}
                  className={`flex h-11 items-center gap-2 px-5 font-display text-xs font-extrabold tracking-wide cursor-pointer ${
                    nearbyUnlocked
                      ? 'stone-button-primary text-white'
                      : 'stone-button opacity-70 text-[#B8AED6]'
                  }`}
                >
                  {!nearbyUnlocked && <Lock className="h-3.5 w-3.5 text-[#A99BC4]" />}
                  <span>{nearbyStation.actionLabel}</span>
                </button>
              );
            })()}
            {nearbyStation.npcTalkId && (
              <button
                type="button"
                onClick={() => openNpcDialogue(nearbyStation.npcTalkId!)}
                className="stone-button flex h-11 items-center gap-1.5 px-3.5 text-xs font-bold text-[#E9D5FF] cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-[#C084FC]" />
                Talk
              </button>
            )}
          </div>
        )}

        <div className="ink-panel pointer-events-auto flex w-full max-w-lg flex-col gap-1.5 p-2">
          <div className="grid grid-cols-5 gap-1.5">
            {dockButtons.map((btn) => {
              const isNear = nearbyStation?.id === btn.id && btn.unlocked;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => tryOpenSheetTab(btn.id)}
                  aria-label={btn.unlocked ? btn.label : `${btn.label} (Locked)`}
                  className={`gothic-dock-crest relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1 text-[10px] font-bold cursor-pointer ${
                    !btn.unlocked
                      ? 'opacity-48 saturate-50 text-[#9B91B6]'
                      : isNear
                        ? 'gothic-dock-crest-active text-white'
                        : 'text-[#DDD6EE]'
                  }`}
                >
                  <GothicEmblem kind={btn.emblem} size={28} active={isNear} />
                  <span className="font-display truncate leading-none tracking-wide">
                    {btn.label}
                  </span>
                  {btn.unlocked && btn.badge && btn.badge > 0 && (
                    <span
                      className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#09090D] px-1 font-mono-num text-[9px] font-extrabold text-[#050408]"
                      style={{
                        backgroundColor: btn.badgeBg ?? '#F59E0B',
                        boxShadow: `0 0 10px ${btn.badgeGlow ?? 'rgba(245,158,11,0.68)'}`,
                      }}
                    >
                      {btn.badge > 99 ? '99+' : btn.badge}
                    </span>
                  )}
                  {!btn.unlocked && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#130E22]/95 text-[#A99BC4] ring-1 ring-white/20"
                    >
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onLaunchRun}
            className="ink-btn-primary relative flex min-h-[46px] w-full items-center justify-center gap-2 px-4 font-display text-xs font-extrabold tracking-wider text-white cursor-pointer"
          >
            <GothicEmblem kind="portal" size={22} active />
            {isColdOpen ? (
              <span className="truncate tracking-wider text-[#FAF4EA]">
                TAPE 01 · FEED KING — TRAINING RUN
              </span>
            ) : (
              <span className="flex min-w-0 items-center gap-2 truncate">
                <span
                  className="shrink-0 border border-[#09090D] bg-[#07050D]/90 px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold tracking-wider"
                  style={{ color: activeEpisode.vhsProfile.cassetteAccent }}
                >
                  {activeTapeCode}
                </span>
                <span className="truncate">
                  {activeTrack.displayName.toUpperCase()}
                  {effectiveRiskTier > 0 ? ` · Risk ${effectiveRiskTier}` : ''}
                  {activeContractCount > 0
                    ? ` · ${activeContractCount} Seal${activeContractCount > 1 ? 's' : ''}`
                    : ''}
                </span>
              </span>
            )}
          </button>
        </div>
      </div>

      {/* DEDICATED GOTHIC PANEL ROUTER (wrapped in local ModalErrorBoundary so faults never reload the app) */}
      {openSheetTab && (
        <ModalErrorBoundary key={openSheetTab} onClose={() => setOpenSheetTab(null)}>
          <CrawlerSheetModal
            initialTab={openSheetTab}
            profile={profile}
            onUpdateProfile={onUpdateProfile}
            onSalvageGrant={handleSalvageGrant}
            onClaimReward={onClaimReward}
            onClaimAllRewards={onClaimAllRewards}
            onUnequipAll={onUnequipAll}
            onLaunchRun={() => {
              setOpenSheetTab(null);
              onLaunchRun();
            }}
            onClose={() => setOpenSheetTab(null)}
            onPlayMergeSfx={onPlayMergeSfx}
          />
        </ModalErrorBoundary>
      )}

      {/* CAMP OPTIONS / SHARED SETTINGS PANEL */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/88 p-3">
          <GothicFiligreeFrame
            title="Sanctuary Options"
            subtitle="Audio mix, VHS broadcast FX, thumbstick feel & reset"
            shapeVariant="crest"
            onClose={() => setShowSettings(false)}
            closeLabel="Done"
            maxWidthClass="max-w-md"
          >
            <SettingsPanel
              profile={profile}
              onChangeSettings={(patch) =>
                onUpdateProfile({
                  ...profile,
                  ...patch,
                  thumbstickMode: patch.thumbstickMode ?? profile.thumbstickMode ?? 'fixed',
                  vhsFxMode: patch.vhsFxMode ?? profile.vhsFxMode ?? 'full',
                })
              }
              onResetProfile={onResetProfile}
              onAfterReset={() => setShowSettings(false)}
              onReplayTutorial={
                onReplayTutorial
                  ? () => {
                      setShowSettings(false);
                      onReplayTutorial();
                    }
                  : undefined
              }
            />
          </GothicFiligreeFrame>
        </div>
      )}

      {/* CREW DIALOGUE MODAL */}
      {activeDialogue && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#040307]/84 p-3 pb-safe">
          <GothicFiligreeFrame
            title={activeDialogue.speakerName}
            subtitle={activeDialogue.role}
            onClose={() => setActiveDialogue(null)}
            maxWidthClass="max-w-md"
            headerRight={
              <div className="flex items-center gap-1">
                {(['lager_bot', 'blue_bot', 'lexicon_keeper'] as const).map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => openNpcDialogue(sid)}
                    className={`h-8 px-2 text-[10px] font-bold cursor-pointer ${
                      activeDialogue.speakerId === sid
                        ? 'stone-button-primary text-white'
                        : 'stone-button text-[#9B95B0]'
                    }`}
                  >
                    {CAMP_DIALOGUES[sid].speakerName.split(' ')[0]}
                  </button>
                ))}
              </div>
            }
          >
            <div className="flex items-start gap-3">
              <div
                className="relic-medallion flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden bg-[#0B0914] p-0.5"
                style={{ boxShadow: '0 0 20px rgba(168,85,247,0.28)' }}
              >
                {dialogueGothicThumb ? (
                  <img
                    src={dialogueGothicThumb}
                    alt={activeDialogue.speakerName}
                    className="h-full w-full rounded-full object-contain bg-[#0B0914]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="font-display text-sm font-bold text-[#C084FC]">
                    {activeDialogue.speakerName.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <p className="min-h-[56px] text-xs leading-relaxed text-[#F3E7D3]">
                “{dialogueReply ?? activeDialogue.openingLine}”
              </p>
            </div>

            <div className="circuit-trim my-3" />

            <div className="space-y-2">
              {activeDialogue.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    if (ch.actionTab) {
                      setActiveDialogue(null);
                      tryOpenSheetTab(ch.actionTab);
                    } else {
                      setDialogueReply(ch.reply);
                    }
                  }}
                  className="stone-button flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-[#ECE9F5] cursor-pointer"
                >
                  <span>› {ch.label}</span>
                  {ch.actionTab && (
                    <span className="font-mono-num text-[10px] text-[#C084FC]">OPEN</span>
                  )}
                </button>
              ))}
            </div>
          </GothicFiligreeFrame>
        </div>
      )}
    </div>
  );
};
