import React, { useState } from 'react';
import heroPortraitUrl from '../assets/art/hero_portrait_v2.jpg';
import sanctuaryBackdropUrl from '../assets/art/sanctuary_hub_v4.jpg';
import { RELEASE_FLAGS } from '../config/releaseFlags';
import { BOUNTY_CATALOG, RISK_SEALS, evaluateBountyProgress } from '../data/bounties';
import {
  EquipSlot,
  FEED_KING_BESTIARY,
  FORGE_RECIPES,
  ItemInstance,
  RARITY_META,
} from '../data/items';
import { ALL_MYTHIC_POWER_IDS, MYTHIC_POWERS } from '../data/mythics';
import { ALL_CORE_SKILL_IDS, CORE_SKILLS, MAX_ACTIVE_SKILLS } from '../data/skills';
import {
  GLITCH_ECHO_FRAGMENTS,
  GLITCH_NPC_DIALOGUES,
  TACTICAL_ABILITIES,
  VHS_TAPE_MANIFESTS,
} from '../data/story';
import { ACT_1_TRACKS, TrackManifest } from '../data/tracks';
import {
  GRID_COLS,
  GRID_ROWS,
  evaluateBackpackGrid,
  getOccupiedCells,
} from '../engine/BackpackGrid';
import {
  PlayerProgress,
  StarterRuneChoice,
  getUnlockedRisk,
  hydrateItem,
  isTrackUnlocked,
} from '../meta/progression';
import { GlitchFrame, SpriteSheetIcon } from './GlitchFrame';
import { RuneSkillTreeBoard } from './RuneSkillTreeBoard';
import { VcrChannelDef, VcrTvFrame } from './VcrTvFrame';

interface SanctuaryHubProps {
  progress: PlayerProgress;
  selectedTrackIdx: number;
  selectedRisk: number;
  onSelectTrack: (idx: number) => void;
  onSelectRisk: (tier: number) => void;
  onSelectStarterRune: (rune: StarterRuneChoice) => void;
  onToggleRiskSeal: (sealId: string) => void;
  onClaimBounty: (bountyId: string) => void;
  onMoveBagItem: (instanceId: string, gx: number, gy: number) => void;
  onRotateBagItem: (instanceId: string) => void;
  onEquipBagItem: (instanceId: string) => void;
  onSalvageBagItem: (instanceId: string) => void;
  onForgeRecipe: (recipeId: string) => void;
  onUnlockTreeNode: (nodeId: string) => void;
  onResetTreeNodes: () => void;
  onLaunchTrack: (track: TrackManifest, risk: number) => void;
  onReplayColdOpen: () => void;
  getSpriteDataUrl: (key: string) => string | null;
}

export const SanctuaryHub: React.FC<SanctuaryHubProps> = ({
  progress,
  selectedTrackIdx,
  selectedRisk,
  onSelectTrack,
  onSelectRisk,
  onSelectStarterRune,
  onToggleRiskSeal,
  onClaimBounty,
  onMoveBagItem,
  onRotateBagItem,
  onEquipBagItem,
  onSalvageBagItem,
  onForgeRecipe,
  onUnlockTreeNode,
  onResetTreeNodes,
  onLaunchTrack,
  onReplayColdOpen,
  getSpriteDataUrl,
}) => {
  const [channel, setChannel] = useState('deck');
  const [runeBoardView, setRuneBoardView] = useState<'tree' | 'arsenal'>('tree');
  const [selectedBagId, setSelectedBagId] = useState<string | null>(null);
  const [selectedBestiaryId, setSelectedBestiaryId] = useState(FEED_KING_BESTIARY[0].id);

  const activeTrack = ACT_1_TRACKS[selectedTrackIdx] ?? ACT_1_TRACKS[0];
  const unlockedRisk = RELEASE_FLAGS.PLAYTEST_ALL_FEATURES_OPEN
    ? 3
    : getUnlockedRisk(progress, activeTrack.trackId);

  const hydratedSatchel = progress.satchelBag
    .map((s) => hydrateItem(s))
    .filter((x): x is ItemInstance => x !== null);
  const hydratedEquipped: Record<EquipSlot, ItemInstance | null> = {
    Weapon: hydrateItem(progress.equippedBag.Weapon),
    Armor: hydrateItem(progress.equippedBag.Armor),
    Relic: hydrateItem(progress.equippedBag.Relic),
  };
  const gridSummary = evaluateBackpackGrid(hydratedSatchel);
  const cellMap = new Map<string, ItemInstance>();
  for (const it of hydratedSatchel) {
    for (const c of getOccupiedCells(it)) {
      cellMap.set(`${c.x},${c.y}`, it);
    }
  }
  const selectedBagItem =
    hydratedSatchel.find((i) => i.instanceId === selectedBagId) ?? hydratedSatchel[0] ?? null;

  const activeSeals = RISK_SEALS.filter((s) => progress.activeRiskSeals.includes(s.id));
  const totalBonusXp = activeSeals.reduce((acc, s) => acc + s.xpBonusPct, 0);
  const totalBonusShards = activeSeals.reduce((acc, s) => acc + s.shardBonusPct, 0);

  const bestiaryEntry =
    FEED_KING_BESTIARY.find((b) => b.id === selectedBestiaryId) ?? FEED_KING_BESTIARY[0];

  const magicSkills = ALL_CORE_SKILL_IDS.filter((id) => CORE_SKILLS[id].school === 'Magic');
  const physicalSkills = ALL_CORE_SKILL_IDS.filter((id) => CORE_SKILLS[id].school === 'Physical');

  const claimableCount = BOUNTY_CATALOG.filter((b) => {
    const ev = evaluateBountyProgress(b, progress);
    return ev.isComplete && !ev.isClaimed;
  }).length;

  const channels: VcrChannelDef[] = [
    { id: 'deck', code: 'CH-01', label: 'TAPE DECK' },
    { id: 'bag', code: 'CH-02', label: 'GLITCH-GRID BAG', badge: `${hydratedSatchel.length}` },
    {
      id: 'skills',
      code: 'CH-03',
      label: 'RUNE TREE & MYTHICS',
      badge: progress.skillPoints > 0 ? `+${progress.skillPoints}` : undefined,
    },
    {
      id: 'bounties',
      code: 'CH-04',
      label: 'BOUNTIES',
      badge: claimableCount > 0 ? `${claimableCount}!` : undefined,
    },
    { id: 'lexicon', code: 'CH-05', label: 'LEXICON' },
    { id: 'forge', code: 'CH-06', label: 'LAGER FORGE' },
  ];

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-cover bg-center p-2.5 sm:p-5 text-[#F4ECFF]"
      style={{ backgroundImage: `url(${sanctuaryBackdropUrl})` }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(9,7,18,0.45)_0%,rgba(6,4,12,0.92)_78%)]" />

      <div className="relative z-10 h-full w-full">
        <VcrTvFrame
          channels={channels}
          activeChannelId={channel}
          onSelectChannel={setChannel}
          leftOsdSubtitle={`DEAD SIGNAL LV ${progress.overallLevel} · ${activeTrack.tapeCode}`}
          rightOsdText={`${progress.shards} SHARDS · ${progress.skillPoints} SP · ${progress.totalKills} PURGED`}
          rightBezelAction={
            <button
              type="button"
              onClick={onReplayColdOpen}
              className="gothic-btn cursor-pointer rounded-lg bg-[#23192D] px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#FDE047]"
            >
              REWIND COLD OPEN
            </button>
          }
        >
          {/* CH-01: 4-TAPE DECK, STARTER RUNE, DIFFICULTY 1-4 & RISK SEALS */}
          {channel === 'deck' && (
            <div className="artifact-panel artifact-tape-deck grid grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-12">
              <div className="space-y-2.5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-black tracking-widest text-[#22E5FF]">
                    VCR CASSETTE BAY · {VHS_TAPE_MANIFESTS[activeTrack.trackId]?.tapeCode ?? 'SP // ACT I'}
                  </span>
                  <span className="font-mono text-[9.5px] text-[#C4B5FD]">
                    {GLITCH_NPC_DIALOGUES[0].speakerName}: “{GLITCH_NPC_DIALOGUES[0].line}”
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ACT_1_TRACKS.map((tr) => {
                    const unlock = isTrackUnlocked(progress, tr.trackId);
                    const selected = tr.index === selectedTrackIdx;
                    const trRisk = getUnlockedRisk(progress, tr.trackId);
                    return (
                      <button
                        key={tr.trackId}
                        type="button"
                        disabled={!unlock.unlocked}
                        onClick={() => {
                          onSelectTrack(tr.index);
                          onSelectRisk(Math.min(selectedRisk, unlockedRisk));
                        }}
                        className={`gothic-btn flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#0D0A18]/95 p-2.5 text-left transition ${
                          selected
                            ? 'ring-2 ring-[#22E5FF]'
                            : unlock.unlocked
                              ? 'opacity-90'
                              : 'opacity-45'
                        }`}
                      >
                        <img
                          src={tr.coverUrl}
                          alt={tr.title}
                          className="h-14 w-14 shrink-0 rounded-lg border border-[#09090D] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between font-mono text-[9.5px] font-black">
                            <span style={{ color: tr.accentHex }}>
                              {tr.tapeCode} // {tr.bpm} BPM
                            </span>
                            <span className="text-[#94A3B8]">D{trRisk + 1}+</span>
                          </div>
                          <div className="truncate font-serif text-sm font-black text-[#FAF5FF]">
                            {tr.title}
                          </div>
                          <div className="truncate text-[10.5px] text-[#94A3B8]">
                            {tr.biomeTitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Starter Rune Lock & Difficulty 1-4 */}
                <GlitchFrame accent="violet" className="p-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="font-mono text-[9.5px] font-black tracking-widest text-[#C084FC]">
                        EXCLUSIVE STARTER RUNE
                      </div>
                      <div className="mt-1.5 flex gap-1.5">
                        {(
                          [
                            ['GlitchBolt', 'MAGIC: GLITCH BOLT'],
                            ['PhysicalStab', 'PHYSICAL: SIPHON EDGE'],
                          ] as Array<[StarterRuneChoice, string]>
                        ).map(([rk, label]) => (
                          <button
                            key={rk}
                            type="button"
                            onClick={() => onSelectStarterRune(rk)}
                            className={`gothic-btn flex-1 cursor-pointer rounded-lg px-2 py-1.5 font-mono text-[9.5px] font-black ${
                              progress.starterRune === rk
                                ? 'bg-[#B347FF] text-white'
                                : 'bg-[#171226] text-[#94A3B8]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="font-mono text-[9.5px] font-black tracking-widest text-[#22E5FF]">
                        DIFFICULTY BALANCE (1–4)
                      </div>
                      <div className="mt-1.5 grid grid-cols-4 gap-1">
                        {[0, 1, 2, 3].map((tier) => {
                          const open = tier <= unlockedRisk;
                          return (
                            <button
                              key={tier}
                              type="button"
                              disabled={!open}
                              onClick={() => onSelectRisk(tier)}
                              className={`gothic-btn cursor-pointer rounded-lg py-1.5 font-mono text-[10px] font-black ${
                                selectedRisk === tier
                                  ? 'bg-[#22E5FF] text-[#09090D]'
                                  : open
                                    ? 'bg-[#171226] text-[#E9D5FF]'
                                    : 'bg-[#100D18] text-[#475569]'
                              }`}
                            >
                              D{tier + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </GlitchFrame>

                <button
                  type="button"
                  onClick={() => onLaunchTrack(activeTrack, Math.min(selectedRisk, unlockedRisk))}
                  className="gothic-btn w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#9333EA] via-[#B347FF] to-[#7E22CE] py-3 font-display text-sm font-black tracking-widest text-white shadow-[0_0_24px_rgba(179,71,255,0.45)]"
                >
                  ▶ INSERT & PLAY {activeTrack.title.toUpperCase()} ({activeTrack.biomeTitle.toUpperCase()})
                </button>
              </div>

              {/* Stacked Risk Seals (I-V) */}
              <GlitchFrame accent="crimson" className="p-3.5 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-black tracking-widest text-[#FDA4AF]">
                    STACKED RISK SEALS ({activeSeals.length}/5)
                  </span>
                  {(totalBonusXp > 0 || totalBonusShards > 0) && (
                    <span className="font-mono text-[10px] font-black text-[#4ADE80]">
                      +{totalBonusXp}% XP · +{totalBonusShards}% SHARDS
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-1.5">
                  {RISK_SEALS.map((seal) => {
                    const active = progress.activeRiskSeals.includes(seal.id);
                    return (
                      <button
                        key={seal.id}
                        type="button"
                        onClick={() => onToggleRiskSeal(seal.id)}
                        className={`gothic-btn flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg p-2 text-left transition ${
                          active ? 'bg-[#3D1221] ring-2 ring-[#F59E0B]' : 'bg-[#0C0916]/90'
                        }`}
                      >
                        <div>
                          <div className="font-serif text-xs font-bold" style={{ color: seal.accent }}>
                            {seal.title}
                          </div>
                          <div className="text-[10px] text-[#94A3B8]">{seal.curseSummary}</div>
                        </div>
                        <span className="shrink-0 font-mono text-[9.5px] font-bold text-[#FDE68A]">
                          {seal.rewardSummary}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </GlitchFrame>
            </div>
          )}

          {/* CH-02: PERSISTENT 6x5 SPATIAL GLITCH-GRID BAG & EQUIPPED GEAR */}
          {channel === 'bag' && (
            <div className="artifact-panel artifact-satchel grid grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-4">
                <div className="flex items-center gap-3 rounded-xl border border-[#241E38] bg-[#0B0914] p-2.5">
                  <img
                    src={heroPortraitUrl}
                    alt="Hero"
                    className="h-16 w-16 rounded-lg border border-[#B347FF] object-cover"
                  />
                  <div>
                    <div className="font-serif text-sm font-black text-[#FAF5FF]">GlitchBorn</div>
                    <div className="font-mono text-[10px] text-[#22E5FF]">
                      PERSISTENT LOADOUT BAG
                    </div>
                    <div className="font-mono text-[10px] text-[#F59E0B]">
                      {gridSummary.resonances.length} RESONANCE ACTIVE
                    </div>
                  </div>
                </div>

                {(['Weapon', 'Armor', 'Relic'] as EquipSlot[]).map((slot) => {
                  const eq = hydratedEquipped[slot];
                  const rm = eq ? RARITY_META[eq.def.rarity] : null;
                  return (
                    <div
                      key={slot}
                      className="flex items-center gap-2.5 rounded-lg border bg-[#0B0914] p-2"
                      style={{ borderColor: rm?.border ?? '#262136' }}
                    >
                      {eq ? (
                        <SpriteSheetIcon
                          sheet="items"
                          col={eq.def.iconCell.col}
                          row={eq.def.iconCell.row}
                          sizePx={36}
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded border border-[#262136] font-mono text-[8px] text-[#64748B]">
                          EMPTY
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[8.5px] text-[#94A3B8]">
                          {slot.toUpperCase()} SLOT
                        </div>
                        <div
                          className="truncate font-serif text-xs font-bold"
                          style={{ color: rm?.text ?? '#64748B' }}
                        >
                          {eq ? eq.def.name : 'Empty Slot'}
                        </div>
                        {eq?.def.mythicPowerName && (
                          <div className="font-mono text-[9px] text-[#F59E0B]">
                            ★ MYTHIC: {eq.def.mythicPowerName}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 lg:col-span-5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#94A3B8]">
                  <span>6×5 GLITCH-GRID (CARRIED INTO COMBAT)</span>
                  {selectedBagItem && (
                    <button
                      type="button"
                      onClick={() => onRotateBagItem(selectedBagItem.instanceId)}
                      className="gothic-btn cursor-pointer rounded bg-[#1E1730] px-2 py-0.5 font-bold text-[#22E5FF]"
                    >
                      ROTATE [R]
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-1.5 rounded-xl border border-[#26203B] bg-[#090711] p-2.5">
                  {Array.from({ length: GRID_ROWS }).map((_, y) =>
                    Array.from({ length: GRID_COLS }).map((__, x) => {
                      const occ = cellMap.get(`${x},${y}`);
                      const isOrigin = occ && occ.originX === x && occ.originY === y;
                      const isSel = selectedBagItem && occ?.instanceId === selectedBagItem.instanceId;
                      const rMeta = occ ? RARITY_META[occ.def.rarity] : null;
                      return (
                        <button
                          key={`${x}-${y}`}
                          type="button"
                          onClick={() => {
                            if (occ) setSelectedBagId(occ.instanceId);
                            else if (selectedBagItem) onMoveBagItem(selectedBagItem.instanceId, x, y);
                          }}
                          className={`relative flex aspect-square cursor-pointer items-center justify-center rounded border-2 bg-[#06040A] ${
                            isSel ? 'ring-2 ring-[#22E5FF]' : ''
                          }`}
                          style={{
                            borderColor: rMeta?.border ?? '#1E1930',
                            backgroundColor: occ ? `${rMeta?.border}1C` : '#06040A',
                          }}
                        >
                          {isOrigin && occ && (
                            <SpriteSheetIcon
                              sheet="items"
                              col={occ.def.iconCell.col}
                              row={occ.def.iconCell.row}
                              sizePx={34}
                              className="!border-0"
                            />
                          )}
                          {occ && !isOrigin && (
                            <span
                              className="h-2 w-2 rounded-full opacity-75"
                              style={{ backgroundColor: rMeta?.border }}
                            />
                          )}
                        </button>
                      );
                    }),
                  )}
                </div>
                {gridSummary.resonances.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {gridSummary.resonances.map((r, rIdx) => (
                      <span
                        key={`${r}-${rIdx}`}
                        className="rounded border border-[#22E5FF]/40 bg-[#102636] px-2 py-0.5 font-mono text-[9.5px] text-[#E0F2FE]"
                      >
                        ✦ {r}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#26203B] bg-[#0B0914] p-3.5 lg:col-span-3">
                {selectedBagItem ? (
                  <>
                    <div>
                      <div className="font-serif text-sm font-bold text-[#FAF5FF]">
                        {selectedBagItem.def.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[9.5px] text-[#22E5FF]">
                        {selectedBagItem.def.rarity} · {selectedBagItem.def.shapeLabel}
                      </div>
                      <div className="mt-2 rounded bg-[#130E22] p-2 font-mono text-[10.5px] text-[#E9D5FF]">
                        {selectedBagItem.def.effectText}
                      </div>
                      <p className="mt-2 text-[11px] italic text-[#94A3B8]">
                        “{selectedBagItem.def.lore}”
                      </p>
                    </div>
                    <div className="mt-3 flex flex-col gap-1.5">
                      {selectedBagItem.def.slot && (
                        <button
                          type="button"
                          onClick={() => onEquipBagItem(selectedBagItem.instanceId)}
                          className="gothic-btn cursor-pointer rounded-lg bg-[#B347FF] py-1.5 font-mono text-[10.5px] font-black text-white"
                        >
                          EQUIP ({selectedBagItem.def.slot.toUpperCase()})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSalvageBagItem(selectedBagItem.instanceId)}
                        className="gothic-btn cursor-pointer rounded-lg bg-[#2A1525] py-1.5 font-mono text-[10px] font-bold text-[#FDA4AF]"
                      >
                        SALVAGE FOR SHARDS
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="m-auto font-mono text-xs text-[#64748B]">No bag item selected</div>
                )}
              </div>
            </div>
          )}

          {/* CH-03: 53-ENTRY TIER 1-4 RUNE SKILL TREE + 6 MAGIC / 3 SIPHON + 10 MYTHICS + 4 TACTICALS */}
          {channel === 'skills' && (
            <div className="artifact-panel artifact-rune-board space-y-3.5 p-3.5">
              {/* CH-03 Segmented Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRuneBoardView('tree')}
                    className={`gothic-btn cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 font-mono text-[10.5px] font-black ${
                      runeBoardView === 'tree'
                        ? 'bg-[#B347FF] text-white'
                        : 'bg-[#140F24] text-[#CBD5E1]'
                    }`}
                  >
                    TIER 1–4 RUNE TREE (53 NODES)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuneBoardView('arsenal')}
                    className={`gothic-btn cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 font-mono text-[10.5px] font-black ${
                      runeBoardView === 'arsenal'
                        ? 'bg-[#22E5FF] text-[#09090D]'
                        : 'bg-[#140F24] text-[#CBD5E1]'
                    }`}
                  >
                    ARSENAL, 10 MYTHICS & TACTICALS
                  </button>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#C4B5FD]">
                  MP DRAIN & 0-MP SIPHON · {MAX_ACTIVE_SKILLS}-SKILL CAP
                </span>
              </div>

              {runeBoardView === 'tree' ? (
                <RuneSkillTreeBoard
                  unlockedNodes={progress.unlockedTreeNodes}
                  availableSp={progress.skillPoints}
                  starterRune={progress.starterRune}
                  onUnlockNode={onUnlockTreeNode}
                  onResetTree={onResetTreeNodes}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <div className="rounded-xl border border-[#2C2442] bg-[#0B0914] p-3">
                      <div className="font-mono text-[10px] font-black tracking-widest text-[#C084FC]">
                        ARCANE MAGIC POOL (6 SKILLS · SPEND MP · {MAX_ACTIVE_SKILLS}-SKILL CAP)
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {magicSkills.map((sid) => {
                          const sk = CORE_SKILLS[sid];
                          return (
                            <div
                              key={sid}
                              className="flex items-start gap-2 rounded-lg border border-[#1E1930] bg-[#120E1E] p-2"
                            >
                              <SpriteSheetIcon
                                sheet="vfx"
                                col={sk.iconCell.col}
                                row={sk.iconCell.row}
                                sizePx={32}
                              />
                              <div>
                                <div className="font-serif text-xs font-bold text-[#FAF5FF]">
                                  {sk.name}
                                </div>
                                <div className="font-mono text-[9px]" style={{ color: sk.accent }}>
                                  {sk.mpCost} MP · CD {sk.baseCooldown}s
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#2C2442] bg-[#0B0914] p-3">
                      <div className="font-mono text-[10px] font-black tracking-widest text-[#F43F5E]">
                        PHYSICAL 0-MP SIPHON POOL (3 SKILLS · RESTORE MP ON HIT)
                      </div>
                      <div className="mt-2 space-y-2">
                        {physicalSkills.map((sid) => {
                          const sk = CORE_SKILLS[sid];
                          return (
                            <div
                              key={sid}
                              className="flex items-center gap-2.5 rounded-lg border border-[#1E1930] bg-[#120E1E] p-2"
                            >
                              <SpriteSheetIcon
                                sheet="vfx"
                                col={sk.iconCell.col}
                                row={sk.iconCell.row}
                                sizePx={32}
                              />
                              <div>
                                <div className="font-serif text-xs font-bold text-[#FAF5FF]">
                                  {sk.name}
                                </div>
                                <div className="font-mono text-[9.5px] text-[#FDA4AF]">
                                  0 MP COST · SIPHONS MANA · {sk.summary}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#F59E0B]/40 bg-[#0B0914] p-3">
                    <div className="font-mono text-[10px] font-black tracking-widest text-[#F59E0B]">
                      10 MYTHIC SKILL POWERS (FORGE MYTHIC RELICS & CAPSTONES)
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                      {ALL_MYTHIC_POWER_IDS.map((mid) => {
                        const m = MYTHIC_POWERS[mid];
                        const active = progress.unlockedMythicPowers.includes(mid);
                        return (
                          <div
                            key={mid}
                            className={`rounded-lg border p-2 ${
                              active ? 'border-[#F59E0B] bg-[#1D132B]' : 'border-[#241E38] bg-[#100D18]'
                            }`}
                          >
                            <div className="font-serif text-xs font-bold" style={{ color: m.accent }}>
                              {m.name}
                            </div>
                            <div className="font-mono text-[8.5px] text-[#94A3B8]">
                              {m.targetSkill}
                            </div>
                            <p className="mt-1 text-[10px] leading-snug text-[#CBD5E1]">
                              {m.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#22E5FF]/35 bg-[#090C16]/90 p-3">
                    <div className="font-mono text-[10px] font-black tracking-widest text-[#22E5FF]">
                      TACTICAL BROADCAST ABILITIES (4 CORE PASSIVES)
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {TACTICAL_ABILITIES.map((tac) => (
                        <div key={tac.id} className="rounded-lg border border-[#1E293B] bg-[#0F1322] p-2">
                          <div className="font-serif text-xs font-bold" style={{ color: tac.accent }}>
                            {tac.title}
                          </div>
                          <div className="font-mono text-[9px] font-black text-[#E2E8F0]">
                            {tac.effectLabel}
                          </div>
                          <p className="mt-0.5 text-[10px] leading-snug text-[#94A3B8]">
                            {tac.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* CH-04: BOUNTIES & CONNECTED QUESTS */}
          {channel === 'bounties' && (
            <div className="artifact-panel artifact-bounty-board space-y-2.5 p-3.5">
              {BOUNTY_CATALOG.map((b) => {
                const ev = evaluateBountyProgress(b, progress);
                return (
                  <GlitchFrame
                    key={b.id}
                    accent="amber"
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                  >
                    <div>
                      <div className="font-mono text-[10px] font-bold text-[#F59E0B]">
                        {b.category.toUpperCase()} · +{b.rewardSp} SP · +{b.rewardShards} SHARDS
                      </div>
                      <div className="font-serif text-base font-bold text-[#FAF5FF]">{b.title}</div>
                      <div className="text-xs text-[#C4B5FD]">{b.subtitle}</div>
                      <div className="mt-1 space-y-0.5 font-mono text-[10px]">
                        {ev.stepStates.map((st) => (
                          <div key={st.label} className={st.done ? 'text-[#4ADE80]' : 'text-[#94A3B8]'}>
                            {st.done ? '✓' : '○'} {st.label} ({st.cur}/{st.target})
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!ev.isComplete || ev.isClaimed}
                      onClick={() => onClaimBounty(b.id)}
                      className={`gothic-btn cursor-pointer rounded-lg px-4 py-2 font-mono text-xs font-black ${
                        ev.isClaimed
                          ? 'bg-[#14261D] text-[#4ADE80]'
                          : ev.isComplete
                            ? 'bg-[#22C55E] text-[#09090D]'
                            : 'bg-[#181326] text-[#64748B]'
                      }`}
                    >
                      {ev.isClaimed ? 'CLAIMED' : ev.isComplete ? 'CLAIM REWARD' : 'IN PROGRESS'}
                    </button>
                  </GlitchFrame>
                );
              })}
            </div>
          )}

          {/* CH-05: LEXICON & GLITCH-ECHOES */}
          {channel === 'lexicon' && (
            <div className="artifact-panel artifact-grimoire grid grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-12">
              <div className="parchment-panel rounded-2xl p-4 lg:col-span-8">
                <div className="font-mono text-[10px] font-black tracking-[0.2em] text-[#5C3A21]">
                  CH-01 BESTIARY // PARCHMENT TOME
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="space-y-1 sm:col-span-5">
                    {FEED_KING_BESTIARY.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedBestiaryId(entry.id)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left ${
                          entry.id === bestiaryEntry.id
                            ? 'border-[#1F140F] bg-[#2B1D16] text-[#F5E8D3]'
                            : 'border-[#3C281E]/30 bg-[#DFCCA8]/75 text-[#2B1D16]'
                        }`}
                      >
                        <span className="truncate font-serif text-xs font-bold">{entry.name}</span>
                        <span className="font-mono text-[9.5px] font-black">T{entry.threat}</span>
                      </button>
                    ))}
                  </div>
                  <div className="sm:col-span-7">
                    <div className="font-serif text-lg font-black text-[#1F140F]">
                      {bestiaryEntry.name}
                    </div>
                    <div className="my-2 flex h-32 items-center justify-center rounded-xl border border-[#3C281E]/50 bg-[#0D0A14]/90 p-2">
                      {getSpriteDataUrl(bestiaryEntry.spriteKey) ? (
                        <img
                          src={getSpriteDataUrl(bestiaryEntry.spriteKey)!}
                          alt={bestiaryEntry.name}
                          className="h-full max-h-28 object-contain"
                        />
                      ) : (
                        <span className="font-mono text-xs text-[#94A3B8]">
                          {bestiaryEntry.roleTag}
                        </span>
                      )}
                    </div>
                    <p className="font-serif text-xs leading-relaxed text-[#2B1D16]">
                      {bestiaryEntry.lore}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 lg:col-span-4">
                {GLITCH_ECHO_FRAGMENTS.map((echo) => {
                  const unlocked =
                    RELEASE_FLAGS.PLAYTEST_ALL_FEATURES_OPEN ||
                    getUnlockedRisk(progress, echo.requiredTrackId) >= echo.requiredRiskTier;
                  return (
                    <div
                      key={echo.id}
                      className="rounded-lg border border-[#241E38] bg-[#0B0914] p-2.5"
                    >
                      <div className="font-mono text-[9px] text-[#22E5FF]">{echo.code}</div>
                      <div className="font-serif text-xs font-bold text-[#FAF5FF]">
                        {unlocked ? echo.title : 'ENCRYPTED STATIC FRAGMENT'}
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-[#94A3B8]">
                        {unlocked ? echo.transcript : `Unlock: ${echo.unlockHint}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CH-06: LAGER BOT'S PERSISTENT RELIC FORGE */}
          {channel === 'forge' && (
            <div className="artifact-panel artifact-forge-hearth space-y-3 p-3.5">
              <div className="rounded-xl border border-[#F59E0B]/40 bg-[#0B0914]/90 px-4 py-3 font-mono text-xs text-[#FDE68A]">
                {GLITCH_NPC_DIALOGUES[1].speakerName} ({GLITCH_NPC_DIALOGUES[1].channel}): “{GLITCH_NPC_DIALOGUES[1].line}”
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {FORGE_RECIPES.map((rec) => {
                  const canAfford = progress.shards >= rec.shardCost;
                  return (
                    <div
                      key={rec.recipeId}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#2C2442] bg-[#0B0914] p-3.5"
                    >
                      <div>
                        <div className="font-serif text-sm font-bold text-[#FAF5FF]">
                          {rec.title}
                        </div>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[#C4B5FD]">
                          {rec.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#1E1930] pt-2">
                        <span className="font-mono text-[10px] font-bold text-[#F59E0B]">
                          {rec.shardCost} SHARDS
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onForgeRecipe(rec.recipeId)}
                          className={`gothic-btn cursor-pointer rounded-lg px-3 py-1.5 font-mono text-[10.5px] font-black ${
                            canAfford
                              ? 'bg-[#F59E0B] text-[#09090D]'
                              : 'bg-[#181326] text-[#64748B]'
                          }`}
                        >
                          FORGE ITEM
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </VcrTvFrame>
      </div>
    </div>
  );
};
