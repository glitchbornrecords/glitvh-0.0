import React, { useCallback, useEffect, useRef, useState } from 'react';
import titleKeyArtUrl from './assets/images/glitchborn_title_keyart_1796372800573.jpg';
import { GameEngine, HudSnapshot, RunResultSummary } from './combat/GameEngine';
import { SpriteAtlas, SpriteKey } from './core/SpriteAtlas';
import { BOUNTY_CATALOG } from './data/bounties';
import { FORGE_RECIPES, ITEM_CATALOG, ItemInstance } from './data/items';
import {
  SKILL_TREE_NODE_MAP,
  canUnlockSkillTreeNode,
  evaluateSkillTreeBonuses,
} from './data/skillTree';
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
  const [launchError, setLaunchError] = useState<string | null>(null);

  const [launchAttempt, setLaunchAttempt] = useState(0);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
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
    if (screen !== 'playing' || !canvasHostRef.current) return;

    let engine: GameEngine | null = null;
    try {
      setLaunchError(null);
      engine = new GameEngine(
        canvasHostRef.current,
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
        (fatalMsg) => {
          setLaunchError(fatalMsg);
        },
      );
      engineRef.current = engine;
      const req = pendingLaunchRef.current ?? {
        track: ACT_1_TRACKS[selectedTrackIdx] ?? FEED_KING_TRACK,
        risk: selectedRisk,
      };
      setActiveMenu(null);
      engine.startRun(req.track, req.risk);
    } catch (err) {
      setLaunchError(
        err instanceof Error ? err.message : 'Unable to initialize 3D WebGL arena.',
      );
    }

    return () => {
      if (engine) {
        engine.dispose();
      }
      if (engineRef.current === engine) {
        engineRef.current = null;
      }
      setHud(null);
    };
  }, [screen, launchAttempt]);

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

  const handleStartupPlay = () => {
    const cur = loadProgress();
    setProgress(cur);
    if (cur.tutorialPhase === 'cold_open') {
      launchTrack(ACT_1_TRACKS[0], 0);
    } else {
      const track = ACT_1_TRACKS[selectedTrackIdx] ?? FEED_KING_TRACK;
      launchTrack(track, selectedRisk);
    }
  };

  const handleOpenSanctuary = () => {
    const cur = loadProgress();
    setProgress(cur);
    setScreen('hub');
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

  const unlockHubTreeNode = (nodeId: string) => {
    const node = SKILL_TREE_NODE_MAP[nodeId];
    if (!node) return;
    updateSavedProgress((cur) => {
      const check = canUnlockSkillTreeNode(nodeId, cur.unlockedTreeNodes, cur.skillPoints);
      if (!check.ok) return cur;
      return {
        ...cur,
        skillPoints: cur.skillPoints - node.spCost,
        unlockedTreeNodes: [...cur.unlockedTreeNodes, nodeId],
      };
    });
  };

  const resetHubTreeNodes = () => {
    updateSavedProgress((cur) => {
      if (cur.unlockedTreeNodes.length === 0) return cur;
      const summary = evaluateSkillTreeBonuses(cur.unlockedTreeNodes);
      return {
        ...cur,
        skillPoints: cur.skillPoints + summary.spentSp,
        unlockedTreeNodes: [],
      };
    });
  };

  const resolveSpriteUrl = (key: string): string | null =>
    sharedAtlasRef.current?.getDataUrl(key as SpriteKey) ?? null;

  if (screen === 'startup') {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#06040b] bg-cover bg-[position:68%_center] sm:bg-center"
        style={{ backgroundImage: `url(${titleKeyArtUrl})` }}
      >
        {/* Atmospheric Inked Vignette — preserves hero/Lilbot clarity while anchoring typography */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(6,4,11,0.88) 0%, rgba(6,4,11,0.52) 44%, rgba(6,4,11,0.12) 75%, rgba(6,4,11,0.34) 100%), linear-gradient(180deg, rgba(6,4,11,0.45) 0%, transparent 32%, transparent 68%, rgba(6,4,11,0.92) 100%)',
          }}
        />
        <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-35" />

        {/* Title Lockup — Left-anchored in open sky space */}
        <header className="relative z-10 flex flex-col items-start px-6 pt-10 sm:px-12 sm:pt-14">
          <div className="h-[3px] w-14 bg-[#B347FF] shadow-[0_0_12px_rgba(179,71,255,0.9)]" />
          <h1
            className="mt-4 font-display text-4xl font-black uppercase leading-[0.94] tracking-[0.06em] text-[#FAF5FF] sm:text-6xl lg:text-7xl"
            style={{
              textShadow: '0 6px 0 #09090D, 0 14px 32px rgba(0,0,0,0.95)',
            }}
          >
            CRYPT
            <br />
            EXTRACTOR
          </h1>
          <div
            className="mt-2 font-serif text-base font-black uppercase tracking-[0.46em] text-[#D8B4FE] sm:text-xl"
            style={{
              textShadow: '0 3px 0 #09090D, 0 0 20px rgba(179,71,255,0.8)',
            }}
          >
            GLITCHBORN
          </div>
        </header>

        {/* Primary Entry Actions — Clean, immediate, zero clutter */}
        <div className="relative z-10 flex flex-col items-start gap-3 px-6 pb-10 sm:flex-row sm:items-center sm:gap-4 sm:px-12 sm:pb-14">
          <button
            type="button"
            onClick={handleStartupPlay}
            className="gothic-btn w-full cursor-pointer rounded-xl bg-gradient-to-b from-[#A855F7] via-[#9333EA] to-[#6B21A8] px-12 py-4 font-display text-lg font-black tracking-[0.2em] text-white shadow-[4px_4px_0_#09090D,0_0_32px_rgba(168,85,247,0.5)] sm:w-auto"
          >
            PLAY
          </button>
          <button
            type="button"
            onClick={handleOpenSanctuary}
            className="gothic-btn w-full cursor-pointer rounded-xl bg-[#120D1F]/90 px-8 py-4 font-serif text-sm font-black tracking-[0.22em] text-[#E9D5FF] backdrop-blur-sm sm:w-auto"
          >
            SANCTUARY
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'playing') {
    return (
      <div className="relative h-full w-full select-none overflow-hidden bg-[#06040b]">
        <div
          ref={canvasHostRef}
          className="h-full w-full touch-none"
          onPointerDown={(e) => engineRef.current?.input.onPointerDown(e.pointerId, e.clientX, e.clientY)}
          onPointerMove={(e) => engineRef.current?.input.onPointerMove(e.pointerId, e.clientX, e.clientY)}
          onPointerUp={(e) => engineRef.current?.input.onPointerUp(e.pointerId)}
          onPointerCancel={(e) => engineRef.current?.input.onPointerUp(e.pointerId)}
        />
        {launchError && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#06040b]/95 p-6">
            <GlitchFrame accent="crimson" className="w-full max-w-md p-6 text-center">
              <h2 className="font-display text-xl font-black text-[#FDA4AF]">
                ARENA INITIALIZATION FAILED
              </h2>
              <p className="mt-2 font-mono text-xs text-[#E2E8F0]">{launchError}</p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setLaunchAttempt((n) => n + 1)}
                  className="gothic-btn flex-1 cursor-pointer rounded-xl bg-gradient-to-b from-[#B347FF] to-[#7E22CE] py-3 font-serif text-sm font-black tracking-wider text-white"
                >
                  RETRY ARENA
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('hub')}
                  className="gothic-btn flex-1 cursor-pointer rounded-xl bg-[#191428] py-3 font-serif text-sm font-black tracking-wider text-[#E9D5FF]"
                >
                  SANCTUARY
                </button>
              </div>
            </GlitchFrame>
          </div>
        )}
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
        onUnlockTreeNode={unlockHubTreeNode}
        onResetTreeNodes={resetHubTreeNodes}
        onLaunchTrack={launchTrack}
        onReplayColdOpen={replayColdOpen}
        getSpriteDataUrl={resolveSpriteUrl}
      />
    </>
  );
};
