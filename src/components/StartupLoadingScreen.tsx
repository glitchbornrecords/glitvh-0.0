import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { PlayerProfile } from '../data/types';
import { CURRENT_BUILD, RELEASE_NOTES } from '../data/releaseNotes';
import { preloadSanctuaryUnitSprites } from '../engine/GothicUnitSprites';

import startupSplashUrl from '../assets/images/startup_sanctuary_splash_1796180477719.jpg';
import campClifftopUrl from '../assets/images/gl_sanctuary_clifftop_1796234358743.jpg';

interface StartupLoadingScreenProps {
  profile: PlayerProfile;
  onEnter: () => void;
}

/**
 * Synchronously unlocks WebAudio inside the user click gesture before any async fade timeout.
 */
function unlockWebAudioSync(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    source.onended = () => {
      try {
        source.disconnect();
      } catch {
        // ignore
      }
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore restricted WebAudio environments
  }
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    const finish = () => {
      img.onload = null;
      img.onerror = null;
      resolve();
    };
    img.onload = finish;
    img.onerror = finish;
    img.src = src;
  });
}

/**
 * PORTRAIT-FIRST GOTHIC STARTUP & UPDATE STATUS LOADING SCREEN
 * - Seamless painted art continuity with the Clifftop Sanctuary & Track Portal
 * - Preloads ONLY Sanctuary essentials before entry (combat plates stream cleanly on run launch)
 * - Displays live build/update status and expandable What's New release history
 */
export const StartupLoadingScreen: React.FC<StartupLoadingScreenProps> = ({
  profile,
  onEnter,
}) => {
  const [progress, setProgress] = useState(12);
  const [stageLabel, setStageLabel] = useState('Checking local archive');
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [splashLoaded, setSplashLoaded] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();

    // Safety net so slow or restricted mobile browsers never stall on startup
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        setProgress(100);
        setStageLabel('Sanctuary ready');
        setReady(true);
      }
    }, 3600);

    const runBootSequence = async () => {
      if (cancelled) return;
      setProgress(24);
      setStageLabel('Loading Clifftop Sanctuary');

      await Promise.all([
        preloadImage(startupSplashUrl),
        preloadImage(campClifftopUrl),
      ]);
      if (cancelled) return;

      setProgress(62);
      setStageLabel('Awakening Sanctuary cast & relics');

      await Promise.all([
        preloadSanctuaryUnitSprites(),
        typeof document !== 'undefined' && document.fonts?.ready
          ? Promise.race([
              document.fonts.ready.then(() => undefined),
              new Promise<void>((r) => window.setTimeout(r, 700)),
            ])
          : Promise.resolve(),
      ]);
      if (cancelled) return;

      setProgress(92);
      setStageLabel('Syncing update notes');

      // Keep a brief, smooth reveal even on cached desktop reloads
      const elapsed = performance.now() - startedAt;
      const minDisplayMs = 480;
      if (elapsed < minDisplayMs) {
        await new Promise<void>((r) => window.setTimeout(r, minDisplayMs - elapsed));
      }
      if (cancelled) return;

      window.clearTimeout(safetyTimer);
      setProgress(100);
      setStageLabel('Sanctuary ready');
      setReady(true);
    };

    runBootSequence();

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, []);

  const handleEnter = () => {
    if (!ready || exiting) return;
    // Synchronously unlock WebAudio inside the click gesture before the 220ms fade timeout
    unlockWebAudioSync();
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      onEnter();
    }, 220);
  };

  const latestRelease = RELEASE_NOTES[0];
  const saveSummary =
    profile.totalExtractedRuns === 0 && profile.totalKills === 0
      ? `Level ${profile.overallLevel} · Fresh Playthrough`
      : `Level ${profile.overallLevel} · ${profile.totalExtractedRuns} Extracted · ${profile.totalKills} Foes`;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#06050B] select-none transition-opacity duration-200"
      style={{ opacity: exiting ? 0 : 1 }}
    >
      {/* FULL-BLEED BESPOKE PAINTED GOTHIC SPLASH ART + RESILIENT FALLBACK */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 38%, rgba(124, 58, 237, 0.24) 0%, rgba(16, 12, 28, 0.94) 60%, #050409 100%)',
        }}
      >
        <img
          src={startupSplashUrl}
          alt="GlitchBorn Clifftop Sanctuary and Track Portal at midnight"
          referrerPolicy="no-referrer"
          onLoad={() => setSplashLoaded(true)}
          className="h-full w-full object-cover object-center transition-opacity duration-300"
          style={{ opacity: splashLoaded ? 1 : 0 }}
        />
        {/* Measured top & bottom obsidian scrims keep text ultra-legible without dimming the hero or portal */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,4,10,0.82) 0%, rgba(5,4,10,0.22) 26%, rgba(5,4,10,0.08) 50%, rgba(5,4,10,0.68) 74%, rgba(5,4,10,0.96) 100%)',
          }}
        />
      </div>

      {/* TOP TITLE LOCKUP */}
      <header className="pt-safe relative z-10 flex flex-col items-center px-5 pt-7 text-center">
        <h1 className="font-glitch text-spectral text-3xl font-black tracking-[0.14em] sm:text-4xl">
          GLITCHBORN
        </h1>
        <p className="mt-1.5 font-display text-xs tracking-[0.2em] text-[#D8CCF0]">
          Crypt Extractor
        </p>
        <div className="mt-2 flex items-center justify-center gap-2 font-mono-num text-[11px] text-[#A99EC4]">
          <span>Build {CURRENT_BUILD.version}</span>
          <span aria-hidden="true">·</span>
          <span>{CURRENT_BUILD.channel}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#C8F7D6]">{CURRENT_BUILD.statusText}</span>
        </div>
      </header>

      {/* BOTTOM THUMB-ZONE LOADING & UPDATE STATUS PANEL */}
      <section className="pb-safe relative z-10 flex flex-col gap-3 px-4 pb-5">
        <div className="stone-panel flex flex-col gap-3 p-4">
          {/* Update Status Header & Expandable Update Log Toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-xs font-bold tracking-wide text-[#F3ECFF]">
                Update {latestRelease.version} · {latestRelease.title}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#B4A9CF]">
                {latestRelease.highlights[0]}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowNotes((prev) => !prev)}
              aria-expanded={showNotes}
              className="stone-button flex min-h-[40px] shrink-0 items-center gap-1 px-3 text-[11px] font-semibold text-[#E5DCF8] whitespace-nowrap cursor-pointer"
            >
              <span>{showNotes ? 'Hide Notes' : 'Update Log'}</span>
              {showNotes ? (
                <ChevronDown className="h-3.5 w-3.5 text-[#C084FC]" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5 text-[#C084FC]" />
              )}
            </button>
          </div>

          {/* Expandable Release Notes Drawer */}
          {showNotes && (
            <div className="max-h-[34dvh] space-y-3 overflow-y-auto border-t border-white/[0.06] pt-3 pr-1 text-xs">
              {RELEASE_NOTES.map((entry) => (
                <div key={entry.version} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#EFE7FF]">
                      v{entry.version} · {entry.title}
                    </span>
                    <span className="shrink-0 font-mono-num text-[10px] text-[#9E93BA]">
                      {entry.date}
                    </span>
                  </div>
                  <ul className="space-y-1 pl-3 text-[11px] leading-relaxed text-[#CFC6E4]">
                    {entry.highlights.map((line, i) => (
                      <li key={i} className="list-disc marker:text-[#A855F7]">
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Live Startup Loading Progress Bar */}
          <div className="space-y-1.5 border-t border-white/[0.06] pt-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#D6CEEA]">{stageLabel}</span>
              <span className="font-mono-num font-bold text-[#E9D5FF]">{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#07050D]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#C084FC] to-[#38BDF8] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Save Continuity Summary & Primary Enter CTA */}
          <div className="flex flex-col gap-2 pt-0.5">
            <div className="text-center font-mono-num text-[11px] text-[#A99EC4]">
              {saveSummary}
            </div>
            <button
              type="button"
              onClick={handleEnter}
              disabled={!ready}
              className="stone-button-primary min-h-[48px] w-full font-display text-sm font-bold tracking-wider text-white disabled:opacity-55 cursor-pointer"
            >
              {ready ? 'Enter Sanctuary' : 'Loading Sanctuary...'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
