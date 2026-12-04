import React, { useEffect, useRef, useState } from 'react';
import { GameEngine, HudSnapshot, RunResultSummary } from './combat/GameEngine';
import { GLITCH_ECHO_FRAGMENTS } from './data/story';
import { ACT_1_TRACKS, TrackManifest } from './data/tracks';
import {
  createInitialProgress,
  getUnlockedRisk,
  isTrackUnlocked,
  loadProgress,
  PlayerProgress,
  saveProgress,
} from './meta/progression';
import { HudOverlay } from './ui/HudOverlay';
import { LilbotWakeupModal } from './ui/LilbotWakeupModal';

type ScreenMode = 'startup' | 'playing' | 'summary' | 'hub';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenMode>('startup');
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [selectedTrackIdx, setSelectedTrackIdx] = useState(0);
  const [selectedRisk, setSelectedRisk] = useState(0);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [summary, setSummary] = useState<RunResultSummary | null>(null);
  const [lilbotUrl, setLilbotUrl] = useState<string | null>(null);
  const [showEchoes, setShowEchoes] = useState(false);
  const [stickVis, setStickVis] = useState({ active: false, ax: 0, ay: 0, kx: 0, ky: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pendingLaunchRef = useRef<{ track: TrackManifest; risk: number } | null>(null);

  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;
    if (!engineRef.current) {
      engineRef.current = new GameEngine(
        canvasRef.current,
        (h) => {
          setHud(h);
          if (engineRef.current) {
            setStickVis(engineRef.current.input.getStickVisual());
          }
        },
        (res) => {
          setProgress(loadProgress());
          setSummary(res);
          setScreen('summary');
        },
        (lilbot) => setLilbotUrl(lilbot),
      );
    }
    const req = pendingLaunchRef.current;
    if (req) {
      pendingLaunchRef.current = null;
      engineRef.current.startRun(req.track, req.risk);
    }
  }, [screen]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const launchTrack = (track: TrackManifest, risk: number) => {
    pendingLaunchRef.current = { track, risk };
    setSummary(null);
    setScreen('playing');
  };

  const handleStartupEnter = () => {
    const cur = loadProgress();
    setProgress(cur);
    if (cur.tutorialPhase === 'cold_open') {
      // Zero-warning cold-open: skip Sanctuary completely & slam straight into Feed King
      launchTrack(ACT_1_TRACKS[0], 0);
    } else {
      setScreen('hub');
    }
  };

  const completeWakeup = () => {
    const next: PlayerProgress = { ...loadProgress(), tutorialPhase: 'complete' };
    saveProgress(next);
    setProgress(next);
  };

  const replayColdOpen = () => {
    const fresh = createInitialProgress();
    saveProgress(fresh);
    setProgress(fresh);
    launchTrack(ACT_1_TRACKS[0], 0);
  };

  if (screen === 'startup') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#07060E] p-4">
        <div className="ink-panel w-full max-w-md rounded-2xl p-6 text-center">
          <div className="text-[11px] font-black tracking-[0.24em] text-[#22E5FF]">
            GLITCHBORN RECORDS // ACT I BROADCAST
          </div>
          <h1 className="mt-2 font-serif text-3xl font-black tracking-wider text-[#F4ECFF]">
            CRYPT EXTRACTOR
          </h1>
          <div className="mt-1 text-sm font-black tracking-[0.25em] text-[#B347FF]">
            GLITCHBORN
          </div>
          <p className="mt-3 text-xs font-semibold text-[#C4B5FD]">
            3D Toon-Shaded Audio Roguelite · Hades Clarity × Darkest Dungeon Ink
          </p>
          <button
            type="button"
            onClick={handleStartupEnter}
            className="ink-button mt-6 w-full rounded-xl bg-[#B347FF] py-3 text-sm font-black tracking-widest text-white cursor-pointer"
          >
            {progress.tutorialPhase === 'cold_open'
              ? 'ENTER BROADCAST'
              : 'ENTER SANCTUARY'}
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'playing') {
    return (
      <div className="relative h-full w-full select-none overflow-hidden bg-[#07060F]">
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
          onPointerDown={(e) => engineRef.current?.input.onPointerDown(e.pointerId, e.clientX, e.clientY)}
          onPointerMove={(e) => engineRef.current?.input.onPointerMove(e.pointerId, e.clientX, e.clientY)}
          onPointerUp={(e) => engineRef.current?.input.onPointerUp(e.pointerId)}
          onPointerCancel={(e) => engineRef.current?.input.onPointerUp(e.pointerId)}
        />
        {hud && (
          <HudOverlay
            hud={hud}
            stickVisual={stickVis}
            onTriggerBoost={() => engineRef.current?.triggerBeatBoost()}
            onAbortRun={() => {
              engineRef.current?.stop();
              const cur = loadProgress();
              if (cur.tutorialPhase === 'cold_open') {
                const next = { ...cur, tutorialPhase: 'lilbot_wakeup' as const };
                saveProgress(next);
                setProgress(next);
              }
              setScreen('hub');
            }}
          />
        )}
      </div>
    );
  }

  if (screen === 'summary' && summary) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#07060E] p-4">
        <div className="ink-panel w-full max-w-md rounded-2xl p-6 text-center">
          <div
            className={`text-xs font-black tracking-[0.22em] ${
              summary.extracted ? 'text-[#4ADE80]' : 'text-[#FB7185]'
            }`}
          >
            {summary.autoExtractedFirstBoss
              ? 'FIRST BOSS CLEARED // MANDATORY AUTO-EXTRACT'
              : summary.extracted
                ? 'TAPE EXTRACTED CLEANLY'
                : 'SIGNAL LOST IN STATIC'}
          </div>
          <h2 className="mt-2 font-serif text-2xl font-black text-[#F4ECFF]">
            {summary.track.tapeCode}: {summary.track.title}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
            <div className="rounded-xl border-2 border-[#09090D] bg-[#130E22] p-3">
              <div className="text-[#94A3B8]">KILLS</div>
              <div className="mt-1 text-lg font-black text-[#F4ECFF]">{summary.kills}</div>
            </div>
            <div className="rounded-xl border-2 border-[#09090D] bg-[#130E22] p-3">
              <div className="text-[#94A3B8]">ARCHIVE XP</div>
              <div className="mt-1 text-lg font-black text-[#22E5FF]">+{summary.xpEarned}</div>
            </div>
          </div>
          {summary.unlockedNewDifficulty && (
            <div className="mt-3 rounded-xl border-2 border-[#09090D] bg-[#14261D] px-3 py-2 text-xs font-black text-[#4ADE80]">
              DIFFICULTY {summary.riskTier + 2} UNLOCKED ON {summary.track.title.toUpperCase()}!
            </div>
          )}
          <button
            type="button"
            onClick={() => setScreen('hub')}
            className="ink-button mt-5 w-full rounded-xl bg-[#B347FF] py-3 text-sm font-black tracking-wider text-white cursor-pointer"
          >
            CONTINUE TO SANCTUARY
          </button>
        </div>
      </div>
    );
  }

  const activeTrack = ACT_1_TRACKS[selectedTrackIdx] ?? ACT_1_TRACKS[0];
  const unlockedRisk = getUnlockedRisk(progress, activeTrack.trackId);

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#07060E] p-4 text-[#F4ECFF]">
      {progress.tutorialPhase === 'lilbot_wakeup' && (
        <LilbotWakeupModal lilbotPortraitUrl={lilbotUrl} onComplete={completeWakeup} />
      )}

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <div className="ink-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4">
          <div>
            <div className="text-[10px] font-black tracking-[0.2em] text-[#22E5FF]">
              SANCTUARY // CLEAN-SLATE V2 ENGINE
            </div>
            <h1 className="font-serif text-xl font-black text-[#F4ECFF]">
              DEAD SIGNAL LV {progress.overallLevel}
            </h1>
            <div className="text-xs font-semibold text-[#C4B5FD]">
              {progress.totalKills} Kills · {progress.totalExtracts} Extracts
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowEchoes((s) => !s)}
              className="ink-button rounded-xl bg-[#1E1633] px-3 py-2 text-xs font-black text-[#C084FC] cursor-pointer"
            >
              {showEchoes ? 'TAPE DECK' : 'GLITCH-ECHOES'}
            </button>
            <button
              type="button"
              onClick={replayColdOpen}
              className="ink-button rounded-xl bg-[#1E1633] px-3 py-2 text-xs font-black text-[#FDE047] cursor-pointer"
            >
              REPLAY INTRO
            </button>
          </div>
        </div>

        {showEchoes ? (
          <div className="flex flex-col gap-2.5">
            {GLITCH_ECHO_FRAGMENTS.map((echo) => {
              const unlocked = getUnlockedRisk(progress, echo.requiredTrackId) >= echo.requiredRiskTier;
              return (
                <div key={echo.id} className="ink-panel rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-[10px] font-black text-[#C084FC]">
                    <span>{echo.code}</span>
                    <span>{echo.tapeSource}</span>
                  </div>
                  <div className="mt-1 font-serif text-sm font-bold text-[#F4ECFF]">
                    {unlocked ? echo.title : 'ENCRYPTED STATIC FRAGMENT'}
                  </div>
                  <p className="mt-1 text-xs text-[#C4B5FD]">
                    {unlocked ? echo.transcript : `Unlock: ${echo.unlockHint}`}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {ACT_1_TRACKS.map((tr) => {
              const unlock = isTrackUnlocked(progress, tr.trackId);
              const selected = tr.index === selectedTrackIdx;
              const trRisk = getUnlockedRisk(progress, tr.trackId);
              return (
                <div
                  key={tr.trackId}
                  onClick={() => {
                    if (!unlock.unlocked) return;
                    setSelectedTrackIdx(tr.index);
                    setSelectedRisk(Math.min(selectedRisk, trRisk));
                  }}
                  className={`ink-panel flex items-center gap-3 rounded-2xl p-3 transition ${
                    unlock.unlocked ? 'cursor-pointer' : 'opacity-65'
                  } ${selected ? 'ring-2 ring-[#B347FF]' : ''}`}
                >
                  <img
                    src={tr.coverUrl}
                    alt={tr.title}
                    className="h-16 w-16 shrink-0 rounded-xl border-2 border-[#09090D] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-black tracking-wider"
                        style={{ color: tr.accentHex }}
                      >
                        {tr.tapeCode} // {tr.channel}
                      </span>
                      <span className="text-[10px] font-black text-[#94A3B8]">
                        {unlock.unlocked ? `D${trRisk + 1} OPEN` : 'LOCKED'}
                      </span>
                    </div>
                    <div className="font-serif text-base font-black text-[#F4ECFF]">
                      {tr.title}
                    </div>
                    <div className="text-xs text-[#C4B5FD]">
                      {unlock.unlocked ? tr.subtitle : unlock.reason}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="ink-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex gap-2">
                {[0, 1].map((tier) => {
                  const open = tier <= unlockedRisk;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={!open}
                      onClick={() => setSelectedRisk(tier)}
                      className={`ink-button rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer ${
                        selectedRisk === tier
                          ? 'bg-[#22E5FF] text-[#09090D]'
                          : open
                            ? 'bg-[#1F1830] text-[#E9D5FF]'
                            : 'bg-[#110D1B] text-[#64748B]'
                      }`}
                    >
                      DIFFICULTY {tier + 1} {!open ? '(LOCKED)' : ''}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => launchTrack(activeTrack, Math.min(selectedRisk, unlockedRisk))}
                className="ink-button rounded-xl bg-[#B347FF] px-6 py-2.5 text-sm font-black tracking-wider text-white cursor-pointer"
              >
                PLAY {activeTrack.title.toUpperCase()}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
