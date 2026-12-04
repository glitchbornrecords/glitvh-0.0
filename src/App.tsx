import React, { useCallback, useEffect, useRef, useState } from 'react';
import startupKeyArtUrl from './assets/art/startup_keyart_v4.jpg';
import { GameEngine, HudSnapshot, RunResultSummary } from './combat/GameEngine';
import { SpriteAtlas, SpriteKey } from './core/SpriteAtlas';
import { BOUNTY_CATALOG } from './data/bounties';
import { FORGE_RECIPES, ITEM_CATALOG, ItemInstance } from './data/items';
import { ACT_1_TRACKS, FEED_KING_TRACK, TrackManifest } from './data/tracks';
import { canPlaceOnGrid, findFirstFit } from './engine/BackpackGrid';
import {
  PlayerProgress,
  StarterRuneChoice,
  createInitialProgress,
  hydrateItem,
  loadProgress,
  saveProgress,
  serializeItem,
} from './meta/progression';
import { GameMenus } from './ui/GameMenus';
import { GlitchFrame } from './ui/GlitchFrame';
import { ActiveMenuTab, HudOverlay } from './ui/HudOverlay';
import { LilbotWakeupModal } from './ui/LilbotWakeupModal';
import { SanctuaryHub } from './ui/SanctuaryHub';

type ScreenMode = 'startup' | 'playing' | 'summary' | 'hub';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenMode>('startup');
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [selectedTrackIdx, setSelectedTrackIdx] = useState(0);
  const [selectedRisk, setSelectedRisk] = useState(0);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [summary, setSummary] = useState<RunResultSummary | null>(null);
  const [lilbotUrl, setLilbotUrl] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<ActiveMenuTab>(null);
  const [stickVis, setStickVis] = useState({ active: false, ax: 0, ay: 0, kx: 0, ky: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const sharedAtlasRef = useRef<SpriteAtlas | null>(null);
  const pendingLaunchRef = useRef<{ track: TrackManifest; risk: number } | null>(null);

  const selectMenu = useCallback((nextMenu: ActiveMenuTab) => {
    setActiveMenu(nextMenu);
    engineRef.current?.setMenuPaused(nextMenu !== null);
  }, []);

  useEffect(() => {
    const atlas = new SpriteAtlas();
    sharedAtlasRef.current = atlas;
    atlas.preloadAll(() => {
      setLilbotUrl((prev) => prev ?? atlas.getDataUrl('lilbot'));
    });
    return () => {
      atlas.dispose();
      sharedAtlasRef.current = null;
    };
  }, []);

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
          setActiveMenu(null);
          setSummary(res);
          setScreen('summary');
        },
        (lilbot) => {
          if (lilbot) setLilbotUrl(lilbot);
        },
      );
    }
    const req = pendingLaunchRef.current;
    if (req) {
      pendingLaunchRef.current = null;
      setActiveMenu(null);
      engineRef.current.startRun(req.track, req.risk);
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud?.levelUpChoices) return;
      const k = e.key.toLowerCase();
      if (k === 'c') {
        selectMenu(activeMenu === 'sheet' ? null : 'sheet');
      } else if (k === 'i') {
        selectMenu(activeMenu === 'satchel' ? null : 'satchel');
      } else if (k === 'k') {
        selectMenu(activeMenu === 'skills' ? null : 'skills');
      } else if (k === 'b') {
        selectMenu(activeMenu === 'bounties' ? null : 'bounties');
      } else if (k === 'l') {
        selectMenu(activeMenu === 'lexicon' ? null : 'lexicon');
      } else if (k === 'e' && !activeMenu) {
        engineRef.current?.igniteRiskShrine();
      } else if (e.key === 'Escape') {
        if (activeMenu) {
          selectMenu(null);
        } else {
          selectMenu('pause');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeMenu, hud?.levelUpChoices, selectMenu]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const launchTrack = (track: TrackManifest, risk: number) => {
    pendingLaunchRef.current = { track, risk };
    setSummary(null);
    setActiveMenu(null);
    setScreen('playing');
  };

  const handleStartupEnter = () => {
    const cur = loadProgress();
    setProgress(cur);
    if (cur.tutorialPhase === 'cold_open') {
      launchTrack(ACT_1_TRACKS[0], 0);
    } else {
      setScreen('hub');
    }
  };

  const handleAbortToHub = () => {
    engineRef.current?.stop();
    setActiveMenu(null);
    const cur = loadProgress();
    if (cur.tutorialPhase === 'cold_open') {
      const next = { ...cur, tutorialPhase: 'lilbot_wakeup' as const };
      saveProgress(next);
      setProgress(next);
    } else {
      setProgress(cur);
    }
    setScreen('hub');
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
    launchTrack(FEED_KING_TRACK, 0);
  };

  const updateSavedProgress = (mutator: (p: PlayerProgress) => PlayerProgress) => {
    const next = mutator(loadProgress());
    saveProgress(next);
    setProgress(next);
  };

  const selectStarterRune = (rune: StarterRuneChoice) => {
    updateSavedProgress((p) => ({ ...p, starterRune: rune }));
  };

  const toggleRiskSeal = (sealId: string) => {
    updateSavedProgress((cur) => {
      const exists = cur.activeRiskSeals.includes(sealId);
      return {
        ...cur,
        activeRiskSeals: exists
          ? cur.activeRiskSeals.filter((id) => id !== sealId)
          : [...cur.activeRiskSeals, sealId],
      };
    });
  };

  const claimHubBounty = (bountyId: string) => {
    const def = BOUNTY_CATALOG.find((b) => b.id === bountyId);
    if (!def) return;
    updateSavedProgress((cur) => {
      if (cur.claimedBountyIds.includes(bountyId)) return cur;
      return {
        ...cur,
        shards: cur.shards + def.rewardShards,
        skillPoints: cur.skillPoints + def.rewardSp,
        claimedBountyIds: [...cur.claimedBountyIds, bountyId],
      };
    });
  };

  const moveHubBagItem = (instanceId: string, gx: number, gy: number) => {
    updateSavedProgress((cur) => {
      const sat = cur.satchelBag.map((s) => hydrateItem(s)).filter((x): x is ItemInstance => x !== null);
      const item = sat.find((i) => i.instanceId === instanceId);
      if (!item || !canPlaceOnGrid(sat, item, gx, gy, item.rotation)) return cur;
      item.originX = gx;
      item.originY = gy;
      return { ...cur, satchelBag: sat.map((i) => serializeItem(i)!) };
    });
  };

  const rotateHubBagItem = (instanceId: string) => {
    updateSavedProgress((cur) => {
      const sat = cur.satchelBag.map((s) => hydrateItem(s)).filter((x): x is ItemInstance => x !== null);
      const item = sat.find((i) => i.instanceId === instanceId);
      if (!item) return cur;
      const nextRot = (item.rotation + 1) % 4;
      if (item.originX >= 0) {
        if (canPlaceOnGrid(sat, item, item.originX, item.originY, nextRot)) {
          item.rotation = nextRot;
        } else {
          const fit = findFirstFit(sat, { ...item, rotation: nextRot });
          if (fit) {
            item.originX = fit.originX;
            item.originY = fit.originY;
            item.rotation = fit.rotation;
          }
        }
      } else {
        item.rotation = nextRot;
      }
      return { ...cur, satchelBag: sat.map((i) => serializeItem(i)!) };
    });
  };

  const equipHubBagItem = (instanceId: string) => {
    updateSavedProgress((cur) => {
      const sat = cur.satchelBag.map((s) => hydrateItem(s)).filter((x): x is ItemInstance => x !== null);
      const idx = sat.findIndex((i) => i.instanceId === instanceId);
      if (idx < 0) return cur;
      const item = sat[idx];
      const slot = item.def.slot;
      if (!slot) return cur;
      const prev = hydrateItem(cur.equippedBag[slot]);
      const nextEquipped = {
        ...cur.equippedBag,
        [slot]: serializeItem({ ...item, quantity: 1, originX: -1, originY: -1 }),
      };
      if (item.quantity > 1) item.quantity -= 1;
      else sat.splice(idx, 1);
      if (prev) {
        const fit = findFirstFit(sat, prev);
        sat.push({
          ...prev,
          originX: fit?.originX ?? -1,
          originY: fit?.originY ?? -1,
          rotation: fit?.rotation ?? 0,
        });
      }
      return {
        ...cur,
        equippedBag: nextEquipped,
        satchelBag: sat.map((i) => serializeItem(i)!),
      };
    });
  };

  const salvageHubBagItem = (instanceId: string) => {
    updateSavedProgress((cur) => {
      const sat = cur.satchelBag.map((s) => hydrateItem(s)).filter((x): x is ItemInstance => x !== null);
      const idx = sat.findIndex((i) => i.instanceId === instanceId);
      if (idx < 0) return cur;
      const [removed] = sat.splice(idx, 1);
      const y = removed.def.rarity === 'Mythic' ? 5 : removed.def.rarity === 'Epic' ? 4 : 2;
      return {
        ...cur,
        shards: cur.shards + y * removed.quantity,
        satchelBag: sat.map((i) => serializeItem(i)!),
      };
    });
  };

  const forgeHubRecipe = (recipeId: string) => {
    const rec = FORGE_RECIPES.find((r) => r.recipeId === recipeId);
    if (!rec) return;
    const def = ITEM_CATALOG[rec.outputDefId];
    if (!def) return;
    updateSavedProgress((cur) => {
      if (cur.shards < rec.shardCost) return cur;
      const sat = cur.satchelBag.map((s) => hydrateItem(s)).filter((x): x is ItemInstance => x !== null);
      const inst: ItemInstance = {
        instanceId: `forged-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        def,
        quantity: 1,
        originX: -1,
        originY: -1,
        rotation: 0,
      };
      const fit = findFirstFit(sat, inst);
      if (fit) {
        inst.originX = fit.originX;
        inst.originY = fit.originY;
        inst.rotation = fit.rotation;
      }
      sat.push(inst);
      return {
        ...cur,
        shards: cur.shards - rec.shardCost,
        unlockedMythicPowers: def.mythicPowerId
          ? Array.from(new Set([...cur.unlockedMythicPowers, def.mythicPowerId]))
          : cur.unlockedMythicPowers,
        satchelBag: sat.map((i) => serializeItem(i)!),
      };
    });
  };

  const resolveSpriteUrl = (key: string): string | null =>
    engineRef.current?.getSpriteDataUrl(key as SpriteKey) ??
    sharedAtlasRef.current?.getDataUrl(key as SpriteKey) ??
    null;

  if (screen === 'startup') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#06040b] p-3 sm:p-5">
        <div className="vcr-tv-chassis flex h-full w-full max-w-6xl flex-col rounded-3xl p-2.5 sm:p-4">
          <div className="mb-2 flex items-center justify-between px-2 font-mono text-[10px] font-bold text-[#94A3B8]">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#22E5FF] shadow-[0_0_8px_#22E5FF]" />
              <span className="tracking-widest text-[#E2E8F0]">GLITCHBORN TELEVISION // VCR-900</span>
            </div>
            <span>VIDEO INPUT: CH-01 STATIC FEED</span>
          </div>

          <div
            className="vcr-crt-glass crt-scanlines relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl bg-cover bg-center p-5 sm:p-8"
            style={{ backgroundImage: `url(${startupKeyArtUrl})` }}
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05030a] via-[#070410]/45 to-[#05030a]/65" />

            {/* Top VCR OSD Strip */}
            <div className="relative z-10 flex items-center justify-between font-mono text-xs font-black text-[#4ADE80]">
              <span>▶ PLAY · SP · CH-01</span>
              <span className="text-[#22E5FF]">TAPE LOCKED: FEED KING</span>
            </div>

            {/* Bottom Title Lockup & VCR Eject/Play Button */}
            <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
              <h1 className="font-display text-4xl font-black tracking-wider text-[#FAF5FF] drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] sm:text-6xl">
                CRYPT EXTRACTOR
              </h1>
              <div className="mt-1 font-serif text-lg font-black tracking-[0.38em] text-[#D8B4FE] drop-shadow-[0_4px_12px_rgba(179,71,255,0.85)] sm:text-xl">
                GLITCHBORN
              </div>
              <p className="mt-2 max-w-xl text-xs font-medium text-[#E2E8F0] drop-shadow sm:text-sm">
                4-Biome 3D Cel-Shaded Audio Roguelite · 6 Magic + 3 Siphon Skills · 10 Mythic Powers · Spatial Glitch-Grid
              </p>

              <button
                type="button"
                onClick={handleStartupEnter}
                className="gothic-btn mt-5 cursor-pointer rounded-xl bg-gradient-to-r from-[#9333EA] via-[#B347FF] to-[#7E22CE] px-10 py-3.5 font-display text-base font-black tracking-widest text-white shadow-[0_0_28px_rgba(179,71,255,0.65)]"
              >
                {progress.tutorialPhase === 'cold_open'
                  ? '▶ PLAY COLD OPEN'
                  : '▶ TUNE TO VCR SANCTUARY'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'playing') {
    return (
      <div className="relative h-full w-full select-none overflow-hidden bg-[#06040b]">
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
          onPointerDown={(e) => engineRef.current?.input.onPointerDown(e.pointerId, e.clientX, e.clientY)}
          onPointerMove={(e) => engineRef.current?.input.onPointerMove(e.pointerId, e.clientX, e.clientY)}
          onPointerUp={(e) => engineRef.current?.input.onPointerUp(e.pointerId)}
          onPointerCancel={(e) => engineRef.current?.input.onPointerUp(e.pointerId)}
        />
        {hud && (
          <>
            <HudOverlay
              hud={hud}
              lilbotUrl={lilbotUrl}
              activeMenu={activeMenu}
              stickVisual={stickVis}
              onTriggerBoost={() => engineRef.current?.triggerBeatBoost()}
              onIgniteShrine={() => engineRef.current?.igniteRiskShrine()}
              onSelectMenu={selectMenu}
            />
            <GameMenus
              activeMenu={activeMenu}
              hud={hud}
              getSpriteUrl={resolveSpriteUrl}
              onCloseMenu={() => selectMenu(null)}
              onSelectMenu={selectMenu}
              onChooseLevelUp={(cid) => engineRef.current?.chooseLevelUp(cid)}
              onEquipItem={(id) => engineRef.current?.equipItem(id)}
              onUseConsumable={(id) => engineRef.current?.useConsumable(id)}
              onSalvageItem={(id) => engineRef.current?.salvageItem(id)}
              onCraftRecipe={(rid) => engineRef.current?.craftRecipe(rid)}
              onSpendSkillPoint={(sid) => engineRef.current?.spendSkillPoint(sid)}
              onMoveGridItem={(id, x, y) => engineRef.current?.moveGridItem(id, x, y)}
              onRotateGridItem={(id) => engineRef.current?.rotateGridItem(id)}
              onClaimBounty={(bid) => {
                engineRef.current?.claimBounty(bid);
                setProgress(loadProgress());
              }}
              onAbortRun={handleAbortToHub}
            />
          </>
        )}
      </div>
    );
  }

  if (screen === 'summary' && summary) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,#1f1038_0%,#07050c_72%)] p-4">
        <GlitchFrame
          accent={summary.extracted ? 'cyan' : 'crimson'}
          className="w-full max-w-md p-6 text-center"
        >
          <div
            className={`font-mono text-xs font-black tracking-[0.22em] ${
              summary.extracted ? 'text-[#4ADE80]' : 'text-[#FB7185]'
            }`}
          >
            {summary.autoExtractedFirstBoss
              ? 'FIRST BOSS CLEARED // MANDATORY AUTO-EXTRACT'
              : summary.extracted
                ? 'TAPE EXTRACTED CLEANLY'
                : 'SIGNAL LOST IN STATIC'}
          </div>
          <h2 className="mt-2 font-display text-2xl font-black text-[#F4ECFF]">
            {summary.track.tapeCode}: {summary.track.title}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5 font-mono text-xs font-bold">
            <div className="rounded-xl border-2 border-[#09090D] bg-[#0B0914] p-3">
              <div className="text-[10px] text-[#94A3B8]">HOSTILES PURGED</div>
              <div className="mt-1 text-lg font-black text-[#F4ECFF]">{summary.kills}</div>
            </div>
            <div className="rounded-xl border-2 border-[#09090D] bg-[#0B0914] p-3">
              <div className="text-[10px] text-[#94A3B8]">ARCHIVE XP</div>
              <div className="mt-1 text-lg font-black text-[#22E5FF]">+{summary.xpEarned}</div>
            </div>
          </div>
          {summary.unlockedNewDifficulty && (
            <div className="mt-3 rounded-xl border-2 border-[#09090D] bg-[#14261D] px-3 py-2 font-mono text-xs font-black text-[#4ADE80]">
              DIFFICULTY {summary.riskTier + 2} UNLOCKED ON {summary.track.title.toUpperCase()}!
            </div>
          )}
          <button
            type="button"
            onClick={() => setScreen('hub')}
            className="gothic-btn mt-5 w-full cursor-pointer rounded-xl bg-gradient-to-b from-[#B347FF] to-[#7E22CE] py-3 font-serif text-sm font-black tracking-wider text-white"
          >
            RETURN TO VCR SANCTUARY
          </button>
        </GlitchFrame>
      </div>
    );
  }

  return (
    <>
      {progress.tutorialPhase === 'lilbot_wakeup' && (
        <LilbotWakeupModal lilbotPortraitUrl={lilbotUrl} onComplete={completeWakeup} />
      )}
      <SanctuaryHub
        progress={progress}
        selectedTrackIdx={selectedTrackIdx}
        selectedRisk={selectedRisk}
        onSelectTrack={setSelectedTrackIdx}
        onSelectRisk={setSelectedRisk}
        onSelectStarterRune={selectStarterRune}
        onToggleRiskSeal={toggleRiskSeal}
        onClaimBounty={claimHubBounty}
        onMoveBagItem={moveHubBagItem}
        onRotateBagItem={rotateHubBagItem}
        onEquipBagItem={equipHubBagItem}
        onSalvageBagItem={salvageHubBagItem}
        onForgeRecipe={forgeHubRecipe}
        onLaunchTrack={launchTrack}
        onReplayColdOpen={replayColdOpen}
        getSpriteDataUrl={resolveSpriteUrl}
      />
    </>
  );
};
