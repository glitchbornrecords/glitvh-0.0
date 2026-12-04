import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, FastForward, Unlock } from 'lucide-react';
import comicTutWakeupUrl from '../assets/images/comic_tut_wakeup_1796334965634.jpg';
import comicTutMoveUrl from '../assets/images/comic_tut_move_1796334958467.jpg';
import comicTutCombatUrl from '../assets/images/comic_tut_combat_1796334959807.jpg';
import comicTutBoostUrl from '../assets/images/comic_tut_boost_1796334962546.jpg';
import satchelArtUrl from '../assets/images/diegetic_leather_satchel_1796033330087.jpg';
import lexiconArtUrl from '../assets/images/glitch_lexicon_book_1795995515722.jpg';
import forgeArtUrl from '../assets/images/diegetic_forge_anvil_1796033332622.jpg';
import lilbotPortraitUrl from '../assets/images/gl_little_bot_canon_1796237940373.jpg';
import {
  ALL_SANCTUARY_FEATURES,
  LILBOT_WAKEUP_BEATS,
} from '../data/tutorialScript';
import { SanctuaryFeatureKey, VhsFxMode } from '../data/types';

export interface LilbotDialogueOverlayProps {
  open: boolean;
  onUnlockFeatures: (features: SanctuaryFeatureKey[]) => void;
  onComplete: () => void;
  vhsFxMode?: VhsFxMode;
}

const BEAT_COMIC_ART: Record<string, string> = {
  wakeup_intro: comicTutWakeupUrl,
  dead_signal_husk: comicTutMoveUrl,
  memory_tape_01: comicTutCombatUrl,
  memory_tape_02: comicTutBoostUrl,
  unlock_satchel_stars: satchelArtUrl,
  unlock_lexicon_bounties: lexiconArtUrl,
  unlock_forge_portal: forgeArtUrl,
};

export const LilbotDialogueOverlay: React.FC<LilbotDialogueOverlayProps> = ({
  open,
  onUnlockFeatures,
  onComplete,
  vhsFxMode = 'full',
}) => {
  const [beatIndex, setBeatIndex] = useState(0);
  const [panelFailed, setPanelFailed] = useState(false);
  const unlockedBeatIdsRef = useRef<Set<string>>(new Set());

  const totalBeats = LILBOT_WAKEUP_BEATS.length;
  const clampedIndex = Math.max(0, Math.min(beatIndex, totalBeats - 1));
  const currentBeat = LILBOT_WAKEUP_BEATS[clampedIndex];
  const isFinalBeat = clampedIndex >= totalBeats - 1;

  useEffect(() => {
    if (open) {
      setBeatIndex(0);
      setPanelFailed(false);
      unlockedBeatIdsRef.current.clear();
    }
  }, [open]);

  useEffect(() => {
    setPanelFailed(false);
  }, [clampedIndex]);

  useEffect(() => {
    if (!open || !currentBeat) return;
    if (
      currentBeat.unlocks &&
      currentBeat.unlocks.length > 0 &&
      !unlockedBeatIdsRef.current.has(currentBeat.id)
    ) {
      unlockedBeatIdsRef.current.add(currentBeat.id);
      onUnlockFeatures(currentBeat.unlocks);
    }
  }, [open, currentBeat, onUnlockFeatures]);

  if (!open || !currentBeat) return null;

  const handleNext = () => {
    if (isFinalBeat) {
      onComplete();
      return;
    }
    setBeatIndex((prev) => Math.min(prev + 1, totalBeats - 1));
  };

  const handleSkip = () => {
    onUnlockFeatures(ALL_SANCTUARY_FEATURES);
    onComplete();
  };

  const showScanlines = vhsFxMode !== 'off';
  const panelArtUrl = BEAT_COMIC_ART[currentBeat.id] ?? comicTutWakeupUrl;
  const captionLabel = currentBeat.channelTag.replace(/^[A-Z0-9-]+\s*\/\/\s*/i, '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#040308]/88 p-3 pb-4 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Lilbot Wake-Up Comic"
    >
      {showScanlines && (
        <div
          className="vhs-scanlines fixed inset-0 z-0"
          style={{ opacity: vhsFxMode === 'reduced' ? 0.38 : 0.78 }}
          aria-hidden="true"
        />
      )}

      <div
        className="relative z-10 w-full max-w-[460px] border-[3.5px] border-[#09090D] bg-[#161124] p-2.5 sm:p-3"
        style={{
          boxShadow: '8px 8px 0 #09090D, 0 0 42px rgba(179, 71, 255, 0.28)',
          backgroundImage:
            'radial-gradient(rgba(245, 238, 219, 0.08) 1px, transparent 1px)',
          backgroundSize: '7px 7px',
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
          <div className="inline-flex min-w-0 -rotate-[0.6deg] items-center border-[2px] border-[#09090D] bg-[#FDE047] px-2 py-0.5 shadow-[2.5px_2.5px_0_#09090D]">
            <span className="truncate font-display text-[10px] font-black uppercase tracking-wider text-[#09090D]">
              {captionLabel}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="font-mono-num text-[11px] font-extrabold text-[#E9D5FF]">
              Panel {clampedIndex + 1} / {totalBeats}
            </span>
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex cursor-pointer items-center gap-1 border-[2px] border-[#09090D] bg-[#251D3A] px-2 py-0.5 text-[11px] font-bold text-[#E9D5FF] shadow-[2px_2px_0_#09090D] transition-colors hover:bg-[#352A54] whitespace-nowrap shrink-0"
            >
              <FastForward className="h-3 w-3" />
              <span>Skip</span>
            </button>
          </div>
        </div>

        <div className="relative aspect-[16/9] w-full overflow-hidden border-[3px] border-[#09090D] bg-[#0B0814] shadow-[inset_0_0_0_1px_rgba(245,238,219,0.12)]">
          {!panelFailed ? (
            <img
              src={panelArtUrl}
              alt={captionLabel}
              referrerPolicy="no-referrer"
              onError={() => setPanelFailed(true)}
              className="h-full w-full object-cover object-center contrast-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#120D20] text-[#D8B4FE]">
              <img
                src={lilbotPortraitUrl}
                alt="Lilbot"
                referrerPolicy="no-referrer"
                className="h-32 w-32 object-contain"
              />
            </div>
          )}

          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(9,9,13,0.12) 0%, transparent 38%, rgba(9,9,13,0.52) 100%)',
            }}
            aria-hidden="true"
          />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 border-[2px] border-[#09090D] bg-[#22E5FF] px-2 py-0.5 shadow-[3px_3px_0_#09090D]">
            <span className="font-display text-[10px] font-black uppercase tracking-wider text-[#09090D]">
              {currentBeat.speaker}
            </span>
          </div>
        </div>

        <div className="relative mt-3 border-[2.5px] border-[#09090D] bg-[#F5EEDB] px-3.5 py-3 shadow-[4px_4px_0_#09090D]">
          <svg
            viewBox="0 0 28 18"
            className="pointer-events-none absolute -top-[16px] left-12 h-[18px] w-[28px]"
            aria-hidden="true"
          >
            <path
              d="M4 18 C8 10 11 5 10 1 C15 6 20 11 24 18 Z"
              fill="#F5EEDB"
              stroke="#09090D"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="4" y="15" width="20" height="4" fill="#F5EEDB" />
          </svg>

          <p className="text-[14px] font-extrabold leading-snug text-[#110D1B] sm:text-[15px]">
            “{currentBeat.text}”
          </p>
        </div>

        {currentBeat.unlockBanner && (
          <div className="mt-2.5 flex items-center gap-2.5 border-[2.5px] border-[#09090D] bg-[#B347FF] px-3 py-2 text-[#09090D] shadow-[4px_4px_0_#09090D]">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center border-[2px] border-[#09090D] bg-[#FDE047] text-[#09090D]">
              <Unlock className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[9px] font-black uppercase tracking-widest text-[#FDE047]">
                Sanctuary Unlocked
              </div>
              <div className="truncate font-display text-xs font-black tracking-wide text-white sm:text-[13px]">
                {currentBeat.unlockBanner.replace(/^UNLOCKED:\s*/i, '')}
              </div>
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {LILBOT_WAKEUP_BEATS.map((beat, idx) => (
              <span
                key={beat.id}
                className={`h-2 border border-[#09090D] transition-all ${
                  idx === clampedIndex
                    ? 'w-5 bg-[#FDE047]'
                    : idx < clampedIndex
                      ? 'w-2.5 bg-[#B347FF]'
                      : 'w-2.5 bg-[#2A2240]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex cursor-pointer items-center gap-1.5 border-[2.5px] border-[#09090D] bg-[#FDE047] px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-[#09090D] shadow-[3.5px_3.5px_0_#09090D] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1.5px_1.5px_0_#09090D] sm:text-sm whitespace-nowrap shrink-0"
          >
            <span>{isFinalBeat ? 'Enter Sanctuary' : 'Next Panel'}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
