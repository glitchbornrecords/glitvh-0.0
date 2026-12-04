import React, { useEffect, useState } from 'react';
import { BookOpen, Disc3, Play, Shield, X } from 'lucide-react';
import { PlayerProfile } from '../data/types';
import { TRACK_CATALOG } from '../data/tracks';
import { getEpisodeByTrackId } from '../data/episodes';
import { SERVICE_APP_VERSION } from '../services/ServiceProviders';
import {
  preloadSanctuaryUnitSprites,
  preloadTrackUnitSprites,
} from '../engine/GothicUnitSprites';
import portraitKeyArtUrl from '../assets/images/glitchborn_portrait_keyart_1796344169641.jpg';

const CHRONICLE_NOTES: string[] = [
  'Four playable song-synced VHS crypts: Feed King, Fateful, Cursery Rhymez, and Steel and Flesh.',
  'Three.js 2.5D cel-shaded gothic arenas with heavy #09090D ink outlines, player lantern light, and live 3D extraction beams.',
  'Unified Hades x Darkest Dungeon x GlitchBorn hand-inked character, enemy, and boss sprite plates.',
  'Glitch-Grid relic satchel with 84 synergies, Lager Bot Relic Forge, Risk Contracts, and Encore Loops.',
];

interface StartupLoadingScreenProps {
  profile: PlayerProfile;
  onPlayTrack: (trackIndex: number) => void;
  onEnterSanctuary: (trackIndex: number) => void;
}

const TAPE_ACCENTS = ['#A855F7', '#EF4444', '#84CC16', '#22C55E'];

/**
 * ANDROID 9:16 PORTRAIT HOMEPAGE FRONT MENU
 * - Engineered strictly for 360px–450px vertical Android framing
 * - Unobstructed center hero showcase over our bespoke 9:16 comic key art
 * - Clean top title lockup + bottom 2x2 VHS Tape Deck & thumb-friendly Play / Sanctuary buttons
 */
export const StartupLoadingScreen: React.FC<StartupLoadingScreenProps> = ({
  profile,
  onPlayTrack,
  onEnterSanctuary,
}) => {
  const initialIndex = Math.max(
    0,
    Math.min(TRACK_CATALOG.length - 1, profile.selectedTrackIndex ?? 0),
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(initialIndex);
  const [spritesReady, setSpritesReady] = useState<boolean>(false);
  const [showNotes, setShowNotes] = useState<boolean>(false);

  const selectedTrack = TRACK_CATALOG[selectedIndex] ?? TRACK_CATALOG[0];
  const selectedEpisode = getEpisodeByTrackId(selectedTrack.trackId);
  const activeAccent =
    selectedEpisode.vhsProfile.cassetteAccent ?? TAPE_ACCENTS[selectedIndex] ?? '#A855F7';

  // Silently warm up painted sprite atlases on boot so first-frame entry is instant
  useEffect(() => {
    let alive = true;
    const warmStart = window.setTimeout(() => {
      if (alive) setSpritesReady(true);
    }, 650);
    preloadTrackUnitSprites(selectedTrack.trackId);
    preloadSanctuaryUnitSprites()
      .then(() => {
        if (alive) setSpritesReady(true);
      })
      .catch(() => {
        if (alive) setSpritesReady(true);
      });
    return () => {
      alive = false;
      window.clearTimeout(warmStart);
    };
  }, [selectedTrack.trackId]);

  const hasProgress =
    profile.totalKills > 0 || profile.totalExtractedRuns > 0 || profile.overallLevel > 1;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#06050B] text-[#F5EFE6] select-none">
      {/* BESPOKE 9:16 HAND-INKED PORTRAIT KEY ART */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={portraitKeyArtUrl}
          alt="Crypt Extractor: GlitchBorn Key Art"
          className="h-full w-full object-cover object-top"
          referrerPolicy="no-referrer"
        />
        {/* Clean vertical vignette: keeps Hero, Lilbot & Rift Portal crystal-clear in the center */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,5,11,0.78) 0%, rgba(6,5,11,0.12) 20%, rgba(6,5,11,0.02) 50%, rgba(6,5,11,0.76) 72%, rgba(6,5,11,0.97) 100%)',
          }}
        />
      </div>

      {/* PORTRAIT INNER COMIC HAIRLINE FRAME */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 z-10 border border-[#E5B869]/20"
      />

      {/* FOREGROUND PORTRAIT STACK */}
      <div className="relative z-20 flex h-full w-full flex-col justify-between px-3.5 pb-4 pt-safe">
        {/* TOP TITLE LOCKUP */}
        <header className="flex items-start justify-between gap-2 pt-3">
          <div className="min-w-0">
            <span className="font-display block text-[10px] font-bold uppercase tracking-[0.32em] text-[#E5B869]">
              Crypt Extractor
            </span>
            <h1 className="font-glitch mt-0.5 text-[32px] font-black leading-[0.94] tracking-[0.06em] text-[#FAF4EA]">
              GLITCHBORN
            </h1>
            <div className="mt-1.5 h-[2.5px] w-28 bg-gradient-to-r from-[#A855F7] via-[#E5B869] to-transparent" />
            {hasProgress && (
              <div className="mt-1.5 flex items-center gap-2 font-mono-num text-[10px] font-semibold text-[#D6C9EA]">
                <span>
                  LV <strong className="text-[#4ADE80]">{profile.overallLevel}</strong>
                </span>
                <span className="text-white/25">·</span>
                <span>
                  <strong className="text-[#FAF4EA]">{profile.totalExtractedRuns}</strong> EXT
                </span>
                <span className="text-white/25">·</span>
                <span>
                  <strong className="text-[#F59E0B]">{profile.totalKills.toLocaleString()}</strong> K
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowNotes(true)}
            aria-label="Open GlitchBorn Chronicle"
            className="ink-btn-secondary flex h-10 w-10 shrink-0 items-center justify-center text-[#EFE6F9] cursor-pointer"
          >
            <BookOpen className="h-4 w-4 text-[#E5B869]" />
          </button>
        </header>

        {/* BOTTOM ANDROID THUMB-ERGONOMIC DECK & LAUNCH STACK */}
        <div className="mt-auto flex flex-col gap-2.5">
          {/* 2x2 VHS TAPE SELECTOR */}
          <section aria-label="Select Tape">
            <div className="mb-1.5 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="font-mono-num text-[10px] font-extrabold uppercase tracking-[0.18em]"
                  style={{ color: activeAccent }}
                >
                  {selectedTrack.tapeCode}
                </span>
                <span className="text-white/30">·</span>
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#FAF4EA]">
                  {selectedTrack.displayName}
                </span>
              </div>
              <span className="font-mono-num text-[10px] font-semibold text-[#C6B8DC]">
                {spritesReady ? `${selectedTrack.bpm} BPM` : 'Loading ink…'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TRACK_CATALOG.map((track, idx) => {
                const isSelected = idx === selectedIndex;
                const ep = getEpisodeByTrackId(track.trackId);
                const accent = ep.vhsProfile.cassetteAccent ?? TAPE_ACCENTS[idx] ?? '#A855F7';
                const clears = profile.trackMastery?.[track.trackId]?.clears ?? 0;

                return (
                  <button
                    key={track.trackId}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`group relative flex items-center gap-2 overflow-hidden border-[2.5px] border-[#09090D] bg-[#100C1C]/94 p-1.5 text-left transition-transform cursor-pointer ${
                      isSelected ? 'bg-[#1A122E]/96' : 'opacity-82 active:scale-[0.98]'
                    }`}
                    style={{
                      boxShadow: isSelected
                        ? `3px 3px 0 #09090D, 0 0 18px ${accent}44, inset 0 0 0 1.5px ${accent}`
                        : '3px 3px 0 #09090D, inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 top-0 w-1"
                      style={{ backgroundColor: accent }}
                    />

                    <div className="relative ml-1 h-11 w-11 shrink-0 overflow-hidden border-[2px] border-[#09090D] bg-[#08060F]">
                      {track.cutsceneUrl ? (
                        <img
                          src={track.cutsceneUrl}
                          alt={track.displayName}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Disc3 className="h-4 w-4 text-[#A855F7]" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-mono-num text-[9px] font-extrabold uppercase tracking-wider"
                          style={{ color: accent }}
                        >
                          {track.tapeCode}
                        </span>
                        <span className="font-mono-num text-[9px] text-[#B8AAD0]">{track.bpm}</span>
                      </div>
                      <div className="font-display mt-0.5 truncate text-[11px] font-extrabold text-[#FAF4EA]">
                        {track.displayName}
                      </div>
                      <div className="truncate font-mono-num text-[9px] text-[#A99AC2]">
                        {clears > 0 ? `${clears} Cleared` : ep.genreTag}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PRIMARY PLAY + SECONDARY SANCTUARY ACTIONS */}
          <div className="flex flex-col gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onPlayTrack(selectedIndex)}
              className="ink-btn-primary flex h-12 w-full items-center justify-center gap-2 px-4 font-display text-[13px] font-black uppercase tracking-[0.14em] text-white cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {profile.tutorialPhase === 'cold_open' && selectedIndex === 0
                  ? 'Begin Tape 01 · Feed King'
                  : `Play ${selectedTrack.displayName}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onEnterSanctuary(selectedIndex)}
              className="ink-btn-secondary flex h-11 w-full items-center justify-center gap-2 px-4 font-display text-xs font-extrabold uppercase tracking-[0.14em] text-[#F2E9FA] cursor-pointer whitespace-nowrap"
            >
              <Shield className="h-4 w-4 text-[#E5B869]" />
              <span>Enter Sanctuary</span>
            </button>
          </div>
        </div>
      </div>

      {/* OPTIONAL CHRONICLE DRAWER */}
      {showNotes && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040308]/88 p-4"
          onClick={() => setShowNotes(false)}
        >
          <div
            className="ink-panel relative flex max-h-[78dvh] w-full max-w-[390px] flex-col overflow-hidden p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <div className="font-display text-sm font-black uppercase tracking-wider text-[#FAF4EA]">
                  GlitchBorn Chronicle
                </div>
                <div className="font-mono-num text-[10px] text-[#B8AAD0]">
                  Edition {SERVICE_APP_VERSION} · Android Portrait
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNotes(false)}
                aria-label="Close Chronicle"
                className="ink-btn-secondary flex h-9 w-9 items-center justify-center text-[#EFE6F9] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-3 space-y-2 overflow-y-auto pr-1 text-xs leading-relaxed text-[#E3D8F3]">
              {CHRONICLE_NOTES.map((note, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 border-l-2 border-[#A855F7]/70 pl-2.5"
                >
                  <span className="font-mono-num text-[10px] font-bold text-[#E5B869]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
