import React, { useState } from 'react';
import heroPortraitUrl from '../assets/art/hero_portrait_v2.jpg';
import { HudSnapshot } from '../combat/GameEngine';
import { SpriteKey } from '../core/SpriteAtlas';
import { BOUNTY_CATALOG, evaluateBountyProgress } from '../data/bounties';
import {
  EquipSlot,
  FEED_KING_BESTIARY,
  FORGE_RECIPES,
  ItemInstance,
  RARITY_META,
} from '../data/items';
import { MYTHIC_POWERS } from '../data/mythics';
import {
  ALL_CORE_SKILL_IDS,
  ALL_PASSIVE_TRAIT_IDS,
  CORE_SKILLS,
  CoreSkillId,
  MAX_ACTIVE_SKILLS,
  PASSIVE_TRAITS,
} from '../data/skills';
import { GRID_COLS, GRID_ROWS, getOccupiedCells } from '../engine/BackpackGrid';
import { GlitchFrame, SpriteSheetIcon } from './GlitchFrame';
import { ActiveMenuTab } from './HudOverlay';
import { RuneSkillTreeBoard } from './RuneSkillTreeBoard';

interface GameMenusProps {
  activeMenu: ActiveMenuTab;
  hud: HudSnapshot;
  getSpriteUrl: (key: SpriteKey) => string | null;
  onCloseMenu: () => void;
  onSelectMenu: (menu: ActiveMenuTab) => void;
  onChooseLevelUp: (choiceId: string) => void;
  onEquipItem: (instanceId: string) => void;
  onUseConsumable: (instanceId: string) => void;
  onSalvageItem: (instanceId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onSpendSkillPoint: (skillId: CoreSkillId) => void;
  onMoveGridItem: (instanceId: string, x: number, y: number) => void;
  onRotateGridItem: (instanceId: string) => void;
  onClaimBounty: (bountyId: string) => void;
  onAbortRun: () => void;
}

export const GameMenus: React.FC<GameMenusProps> = ({
  activeMenu,
  hud,
  getSpriteUrl,
  onCloseMenu,
  onSelectMenu,
  onChooseLevelUp,
  onEquipItem,
  onUseConsumable,
  onSalvageItem,
  onCraftRecipe,
  onSpendSkillPoint,
  onMoveGridItem,
  onRotateGridItem,
  onClaimBounty,
  onAbortRun,
}) => {
  const [satchelTab, setSatchelTab] = useState<'grid' | 'forge'>('grid');
  const [skillsTab, setSkillsTab] = useState<'arsenal' | 'tree'>('arsenal');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedBestiaryId, setSelectedBestiaryId] = useState<string>(FEED_KING_BESTIARY[0].id);

  // 1. LEVEL-UP SYNERGY DRAFT MODAL
  if (hud.levelUpChoices && hud.levelUpChoices.length > 0) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06040b]/88 p-4">
        <div className="flex w-full max-w-3xl flex-col items-center gap-4">
          <div className="parchment-panel rounded-xl px-8 py-3 text-center">
            <div className="font-mono text-[10px] font-black tracking-[0.25em] text-[#5C3A21]">
              SIGNAL SURGE · LEVEL {hud.level}
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-black tracking-wider text-[#1F140F]">
              LEVEL UP · CHOOSE SYNERGY
            </h2>
          </div>

          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
            {hud.levelUpChoices.map((choice) => {
              const rMeta = RARITY_META[choice.rarity];
              return (
                <button
                  key={choice.choiceId}
                  type="button"
                  onClick={() => onChooseLevelUp(choice.choiceId)}
                  className="gothic-btn flex cursor-pointer flex-col items-center rounded-xl bg-gradient-to-b from-[#1A152B] to-[#0C0915] p-4 text-center transition hover:-translate-y-1"
                  style={{ borderColor: rMeta.border }}
                >
                  <span
                    className="rounded px-2 py-0.5 font-mono text-[9px] font-black tracking-widest"
                    style={{ backgroundColor: rMeta.badgeBg, color: rMeta.text }}
                  >
                    {rMeta.label}
                  </span>

                  <div className="mt-3 flex h-16 w-16 items-center justify-center rounded-xl border-2 border-[#09090D] bg-[#07050B]">
                    {choice.iconCell ? (
                      <SpriteSheetIcon
                        sheet="vfx"
                        col={choice.iconCell.col}
                        row={choice.iconCell.row}
                        sizePx={54}
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-lg font-serif text-xl font-black"
                        style={{
                          backgroundColor: `${choice.accent}22`,
                          color: choice.accent,
                          border: `1px solid ${choice.accent}`,
                        }}
                      >
                        ✦
                      </div>
                    )}
                  </div>

                  <div className="mt-3 font-serif text-base font-bold text-[#FAF5FF]">
                    {choice.title}
                  </div>
                  <div
                    className="mt-0.5 font-mono text-[9.5px] font-bold"
                    style={{ color: choice.accent }}
                  >
                    {choice.subtitle}
                  </div>
                  <div className="mt-2 flex flex-wrap justify-center gap-1">
                    {choice.tags.map((tg) => (
                      <span
                        key={tg}
                        className="rounded border border-[#2D2545] bg-[#140E24] px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#22E5FF]"
                      >
                        {tg}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                    {choice.description}
                  </p>
                  <div className="mt-auto pt-3 font-mono text-[10px] font-black tracking-widest text-[#22E5FF]">
                    BIND MUTATION →
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (!activeMenu) return null;

  const selectedItem: ItemInstance | null =
    hud.satchel.find((it) => it.instanceId === selectedItemId) ?? hud.satchel[0] ?? null;

  const bestiaryEntry =
    FEED_KING_BESTIARY.find((b) => b.id === selectedBestiaryId) ?? FEED_KING_BESTIARY[0];

  const ownedSkillCount = hud.skills.filter((s) => s.rank > 0).length;

  // Precompute Glitch-Grid cell occupancy lookup
  const cellOccupantMap = new Map<string, ItemInstance>();
  for (const item of hud.satchel) {
    for (const c of getOccupiedCells(item)) {
      cellOccupantMap.set(`${c.x},${c.y}`, item);
    }
  }
  const unplacedItems = hud.satchel.filter((it) => it.originX < 0 || it.originY < 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06040b]/88 p-3 sm:p-6">
      {/* 2. CHARACTER SHEET [C] */}
      {activeMenu === 'sheet' && (
        <GlitchFrame accent="violet" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5">
          <MenuHeader
            tag="UNIT TELEMETRY // [C]"
            title="GLITCHBORN CHARACTER SHEET"
            onClose={onCloseMenu}
          />
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="flex flex-col gap-3 md:col-span-5">
              <div className="flex items-center gap-3 rounded-xl border border-[#09090D] bg-[#0B0914] p-3">
                <img
                  src={heroPortraitUrl}
                  alt="Hero Portrait"
                  className="h-24 w-24 rounded-lg border-2 border-[#B347FF] object-cover"
                />
                <div>
                  <div className="font-serif text-lg font-bold text-[#FAF5FF]">GlitchBorn</div>
                  <div className="font-mono text-xs text-[#22E5FF]">
                    LEVEL {hud.level} DEAD SIGNAL
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#C4B5FD]">
                    {hud.kills} Kills · {hud.shards} Glitch Shards
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold tracking-widest text-[#94A3B8]">
                  EQUIPPED GEAR SLOTS
                </div>
                {(['Weapon', 'Armor', 'Relic'] as EquipSlot[]).map((slot) => {
                  const item = hud.equipped[slot];
                  const rMeta = item ? RARITY_META[item.def.rarity] : null;
                  return (
                    <div
                      key={slot}
                      className="flex items-center gap-3 rounded-lg border bg-[#0B0914] p-2.5"
                      style={{ borderColor: rMeta?.border ?? '#262136' }}
                    >
                      {item ? (
                        <SpriteSheetIcon
                          sheet="items"
                          col={item.def.iconCell.col}
                          row={item.def.iconCell.row}
                          sizePx={42}
                        />
                      ) : (
                        <div className="flex h-[42px] w-[42px] items-center justify-center rounded border border-[#262136] bg-[#07050B] font-mono text-[10px] text-[#64748B]">
                          EMPTY
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[9px] font-bold text-[#94A3B8]">
                          {slot.toUpperCase()}
                        </div>
                        <div
                          className="truncate font-serif text-sm font-bold"
                          style={{ color: rMeta?.text ?? '#64748B' }}
                        >
                          {item ? item.def.name : 'Unassigned Slot'}
                        </div>
                        {item && (
                          <div className="truncate font-mono text-[10px] text-[#C4B5FD]">
                            {item.def.effectText}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 md:col-span-7">
              <div className="rounded-xl border border-[#09090D] bg-[#0B0914] p-3.5">
                <div className="font-mono text-[10px] font-bold tracking-widest text-[#22E5FF]">
                  COMPUTED COMBAT ATTRIBUTES
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-xs">
                  <StatRow label="ATTACK POWER" value={`${hud.stats.attackPower}`} color="#F43F5E" />
                  <StatRow label="CRIT CHANCE" value={`${hud.stats.critChance}%`} color="#FBBF24" />
                  <StatRow label="MAX HEALTH" value={`${hud.stats.maxHp}`} color="#FB7185" />
                  <StatRow label="MAX MANA" value={`${hud.stats.maxMp}`} color="#22E5FF" />
                  <StatRow label="MOVE SPEED" value={hud.stats.moveSpeed.toFixed(1)} color="#38BDF8" />
                  <StatRow label="SLASH SIPHON" value={`+${hud.stats.siphonPerHit} MP`} color="#67E8F9" />
                  <StatRow label="ARMOR" value={`${hud.stats.armorPct}%`} color="#C084FC" />
                  <StatRow label="MAGNET RADIUS" value={`${hud.stats.pickupRadius.toFixed(1)}m`} color="#A855F7" />
                </div>
              </div>

              <div className="rounded-xl border border-[#09090D] bg-[#0B0914] p-3.5">
                <div className="font-mono text-[10px] font-bold tracking-widest text-[#C084FC]">
                  PASSIVE TRAITS & GLITCH-GRID RESONANCES
                </div>
                {hud.gridSummary.resonances.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {hud.gridSummary.resonances.map((r, rIdx) => (
                      <span
                        key={`${r}-${rIdx}`}
                        className="rounded border border-[#A855F7]/50 bg-[#23143D] px-2 py-0.5 font-mono text-[10px] font-bold text-[#E9D5FF]"
                      >
                        ✦ {r}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {ALL_PASSIVE_TRAIT_IDS.map((tid) => {
                    const def = PASSIVE_TRAITS[tid];
                    const rk = hud.traitRanks[tid];
                    return (
                      <div
                        key={tid}
                        className={`rounded-lg border border-[#1E1930] bg-[#120E1E] px-2.5 py-1.5 ${
                          rk > 0 ? 'opacity-100' : 'opacity-45'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                          <span style={{ color: def.accent }}>{def.name}</span>
                          <span className="text-[#E2E8F0]">R{rk}</span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#94A3B8]">{def.bonusLabel}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </GlitchFrame>
      )}

      {/* 3. SPATIAL GLITCH-GRID SATCHEL & LAGER BOT FORGE [I] */}
      {activeMenu === 'satchel' && (
        <GlitchFrame accent="amber" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto p-5">
          <MenuHeader
            tag={`6×5 SPATIAL GLITCH-GRID // ${hud.shards} GLITCH SHARDS`}
            title="GLITCH-GRID SATCHEL & LAGER BOT’S FORGE"
            onClose={onCloseMenu}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSatchelTab('grid')}
                className={`gothic-btn cursor-pointer rounded-lg px-4 py-1.5 font-mono text-xs font-bold ${
                  satchelTab === 'grid' ? 'bg-[#B347FF] text-white' : 'bg-[#161124] text-[#CBD5E1]'
                }`}
              >
                SPATIAL GLITCH-GRID (6×5)
              </button>
              <button
                type="button"
                onClick={() => setSatchelTab('forge')}
                className={`gothic-btn cursor-pointer rounded-lg px-4 py-1.5 font-mono text-xs font-bold ${
                  satchelTab === 'forge'
                    ? 'bg-[#F59E0B] text-[#09090D]'
                    : 'bg-[#161124] text-[#CBD5E1]'
                }`}
              >
                LAGER BOT’S RELIC FORGE ({hud.shards} SHARDS)
              </button>
            </div>
            {hud.gridSummary.resonances.length > 0 && (
              <span className="rounded border border-[#22E5FF]/50 bg-[#0F2636] px-2.5 py-1 font-mono text-[10px] font-bold text-[#67E8F9]">
                {hud.gridSummary.resonances.length} ADJACENCY RESONANCE ACTIVE
              </span>
            )}
          </div>

          {satchelTab === 'grid' ? (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* 6x5 Spatial Grid */}
              <div className="flex flex-col gap-3 md:col-span-7">
                <div className="rounded-xl border border-[#09090D] bg-[#0B0914] p-3">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#94A3B8]">
                    <span>CLICK ITEM TO SELECT · CLICK CELL TO PLACE</span>
                    {selectedItem && (
                      <button
                        type="button"
                        onClick={() => onRotateGridItem(selectedItem.instanceId)}
                        className="gothic-btn cursor-pointer rounded bg-[#211A36] px-2 py-0.5 font-bold text-[#22E5FF]"
                      >
                        ROTATE [R]
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {Array.from({ length: GRID_ROWS }).map((_, y) =>
                      Array.from({ length: GRID_COLS }).map((__, x) => {
                        const occ = cellOccupantMap.get(`${x},${y}`);
                        const isOrigin = occ && occ.originX === x && occ.originY === y;
                        const isSel = selectedItem && occ?.instanceId === selectedItem.instanceId;
                        const rMeta = occ ? RARITY_META[occ.def.rarity] : null;
                        return (
                          <button
                            key={`${x}-${y}`}
                            type="button"
                            onClick={() => {
                              if (occ) {
                                setSelectedItemId(occ.instanceId);
                              } else if (selectedItem) {
                                onMoveGridItem(selectedItem.instanceId, x, y);
                              }
                            }}
                            className={`relative flex aspect-square cursor-pointer items-center justify-center rounded border-2 bg-[#07050B] transition hover:brightness-125 ${
                              isSel ? 'ring-2 ring-[#22E5FF]' : ''
                            }`}
                            style={{
                              borderColor: rMeta?.border ?? '#1E1930',
                              backgroundColor: occ ? `${rMeta?.border}18` : '#07050B',
                            }}
                          >
                            {isOrigin && occ && (
                              <>
                                <SpriteSheetIcon
                                  sheet="items"
                                  col={occ.def.iconCell.col}
                                  row={occ.def.iconCell.row}
                                  sizePx={40}
                                  className="!border-0"
                                />
                                {occ.quantity > 1 && (
                                  <span className="absolute bottom-0 right-0.5 rounded bg-[#09090D]/90 px-1 font-mono text-[9px] font-black text-[#FAF5FF]">
                                    x{occ.quantity}
                                  </span>
                                )}
                              </>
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
                </div>

                {/* Unplaced Loot Tray + Active Adjacency Resonances */}
                {unplacedItems.length > 0 && (
                  <div className="rounded-xl border border-[#2D2545] bg-[#0B0914] p-2.5">
                    <div className="font-mono text-[9.5px] font-bold text-[#F59E0B]">
                      UNPLACED LOOT TRAY (NO GRID BONUS UNTIL PLACED):
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {unplacedItems.map((it) => (
                        <button
                          key={it.instanceId}
                          type="button"
                          onClick={() => setSelectedItemId(it.instanceId)}
                          className="gothic-btn flex cursor-pointer items-center gap-2 rounded-lg bg-[#161124] px-2 py-1 text-xs"
                        >
                          <SpriteSheetIcon
                            sheet="items"
                            col={it.def.iconCell.col}
                            row={it.def.iconCell.row}
                            sizePx={28}
                          />
                          <span className="font-mono text-[10px] text-[#E9D5FF]">
                            {it.def.name} ({it.def.shapeLabel})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hud.gridSummary.resonances.length > 0 && (
                  <div className="rounded-xl border border-[#2D2545] bg-[#0B0914] p-2.5">
                    <div className="font-mono text-[9.5px] font-bold text-[#22E5FF]">
                      ADJACENT GRID RESONANCES:
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {hud.gridSummary.resonances.map((r, rIdx) => (
                        <span
                          key={`${r}-${rIdx}`}
                          className="rounded border border-[#22E5FF]/40 bg-[#102636] px-2 py-0.5 font-mono text-[10px] text-[#E0F2FE]"
                        >
                          ✦ {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Item Detail Inspector */}
              <div className="flex flex-col justify-between rounded-xl border border-[#09090D] bg-[#0B0914] p-4 md:col-span-5">
                {selectedItem ? (
                  <>
                    <div>
                      <div className="flex items-center gap-3">
                        <SpriteSheetIcon
                          sheet="items"
                          col={selectedItem.def.iconCell.col}
                          row={selectedItem.def.iconCell.row}
                          sizePx={56}
                        />
                        <div>
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[9px] font-black"
                            style={{
                              backgroundColor: RARITY_META[selectedItem.def.rarity].badgeBg,
                              color: RARITY_META[selectedItem.def.rarity].text,
                            }}
                          >
                            {selectedItem.def.rarity.toUpperCase()} ·{' '}
                            {selectedItem.def.shapeLabel}
                          </span>
                          <div className="mt-1 font-serif text-base font-bold text-[#FAF5FF]">
                            {selectedItem.def.name}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 rounded-lg border border-[#1E1930] bg-[#130E22] p-2.5 font-mono text-xs text-[#22E5FF]">
                        {selectedItem.def.effectText}
                      </div>
                      <p className="mt-3 text-xs italic leading-relaxed text-[#94A3B8]">
                        “{selectedItem.def.lore}”
                      </p>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      {selectedItem.def.slot && (
                        <button
                          type="button"
                          onClick={() => onEquipItem(selectedItem.instanceId)}
                          className="gothic-btn cursor-pointer rounded-lg bg-[#B347FF] py-2 font-mono text-xs font-black tracking-wider text-white"
                        >
                          EQUIP TO {selectedItem.def.slot.toUpperCase()} SLOT
                        </button>
                      )}
                      {(selectedItem.def.kind === 'Phial' ||
                        selectedItem.def.kind === 'Scroll') && (
                        <button
                          type="button"
                          onClick={() => onUseConsumable(selectedItem.instanceId)}
                          className="gothic-btn cursor-pointer rounded-lg bg-[#22E5FF] py-2 font-mono text-xs font-black tracking-wider text-[#09090D]"
                        >
                          CONSUME NOW
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSalvageItem(selectedItem.instanceId)}
                        className="gothic-btn cursor-pointer rounded-lg bg-[#2A1525] py-1.5 font-mono text-[11px] font-bold text-[#FDA4AF]"
                      >
                        SALVAGE FOR GLITCH SHARDS
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="m-auto text-center font-mono text-xs text-[#64748B]">
                    Grid empty. Igniting Risk Shrines or slaying elites drops new Glitch-Grid gear.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#2C2442] bg-[#0B0914] px-4 py-2.5 font-mono text-xs text-[#FDE68A]">
                LAGER BOT: “Yeah, whatever, I’m just gonna smash things to death until they’re cooler.”
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {FORGE_RECIPES.map((rec) => {
                  const canAfford = hud.shards >= rec.shardCost;
                  return (
                    <div
                      key={rec.recipeId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#2C2442] bg-[#0B0914] p-3.5"
                    >
                      <div>
                        <div className="font-serif text-sm font-bold text-[#FAF5FF]">
                          {rec.title}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#C4B5FD]">
                          {rec.subtitle}
                        </div>
                        <div className="mt-1 font-mono text-[10px] font-bold text-[#F59E0B]">
                          COST: {rec.shardCost} GLITCH SHARDS
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onCraftRecipe(rec.recipeId)}
                        className={`gothic-btn shrink-0 cursor-pointer rounded-lg px-3.5 py-2 font-mono text-xs font-black ${
                          canAfford ? 'bg-[#F59E0B] text-[#09090D]' : 'bg-[#181326] text-[#64748B]'
                        }`}
                      >
                        FORGE
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </GlitchFrame>
      )}

      {/* 4. 9-SKILL ARSENAL, MYTHIC POWERS & 53-NODE RUNE TREE [K] */}
      {activeMenu === 'skills' && (
        <GlitchFrame accent="cyan" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto p-5">
          <MenuHeader
            tag={`SP: ${hud.skillPoints} · SLOTS: ${ownedSkillCount}/${MAX_ACTIVE_SKILLS} · SYNERGIES: ${hud.activeSynergies.length} · MYTHICS: ${hud.activeMythics.length}`}
            title="6 MAGIC + 3 PHYSICAL ARSENAL & RUNE TREE"
            onClose={onCloseMenu}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSkillsTab('arsenal')}
              className={`gothic-btn cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 font-mono text-[10.5px] font-black ${
                skillsTab === 'arsenal' ? 'bg-[#22E5FF] text-[#09090D]' : 'bg-[#161124] text-[#CBD5E1]'
              }`}
            >
              ACTIVE ARSENAL ({ownedSkillCount}/{MAX_ACTIVE_SKILLS})
            </button>
            <button
              type="button"
              onClick={() => setSkillsTab('tree')}
              className={`gothic-btn cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 font-mono text-[10.5px] font-black ${
                skillsTab === 'tree' ? 'bg-[#B347FF] text-white' : 'bg-[#161124] text-[#CBD5E1]'
              }`}
            >
              RUNE TREE ({hud.progressData.unlockedTreeNodes.length}/53 ACTIVE)
            </button>
          </div>

          {skillsTab === 'tree' ? (
            <div className="mt-3.5">
              <RuneSkillTreeBoard
                unlockedNodes={hud.progressData.unlockedTreeNodes}
                availableSp={hud.skillPoints}
                starterRune={hud.progressData.starterRune}
                readOnly
              />
            </div>
          ) : (
            <>
              {hud.activeMythics.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {hud.activeMythics.map((mid) => {
                    const m = MYTHIC_POWERS[mid];
                    return (
                      <span
                        key={mid}
                        className="rounded border border-[#F59E0B] bg-[#241438] px-2.5 py-1 font-mono text-[10px] font-bold"
                        style={{ color: m.accent }}
                      >
                        ★ MYTHIC ACTIVE: {m.name} ({m.targetSkill})
                      </span>
                    );
                  })}
                </div>
              )}
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {ALL_CORE_SKILL_IDS.map((sid) => {
                  const def = CORE_SKILLS[sid];
                  const state = hud.skills.find((s) => s.id === sid);
                  const rk = state?.rank ?? 0;
                  const atCapLock = rk === 0 && ownedSkillCount >= MAX_ACTIVE_SKILLS;
                  const canUpgrade = hud.skillPoints > 0 && rk < def.maxRank && !atCapLock;
                  return (
                    <div
                      key={sid}
                      className="flex flex-col justify-between rounded-xl border bg-[#0B0914] p-3"
                      style={{ borderColor: rk > 0 ? def.accent : '#252038' }}
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <SpriteSheetIcon
                            sheet="vfx"
                            col={def.iconCell.col}
                            row={def.iconCell.row}
                            sizePx={42}
                          />
                          <div>
                            <div className="font-serif text-sm font-bold text-[#FAF5FF]">
                              {def.name}
                            </div>
                            <div className="font-mono text-[9.5px]" style={{ color: def.accent }}>
                              {def.school.toUpperCase()} · {def.mpCost} MP · CD {def.baseCooldown}s
                            </div>
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] leading-snug text-[#CBD5E1]">{def.summary}</p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#1E1930] pt-2">
                        <span className="font-mono text-[11px] font-bold text-[#E9D5FF]">
                          RANK {rk} / {def.maxRank}
                        </span>
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onSpendSkillPoint(sid)}
                          className={`gothic-btn cursor-pointer rounded-md px-2.5 py-1 font-mono text-[9.5px] font-black ${
                            canUpgrade
                              ? 'bg-[#22E5FF] text-[#09090D]'
                              : 'bg-[#171224] text-[#64748B]'
                          }`}
                        >
                          {atCapLock
                            ? '5/5 CAP'
                            : rk >= def.maxRank
                              ? 'MAXED'
                              : rk === 0
                                ? 'UNLOCK (1 PT)'
                                : 'UPGRADE (1 PT)'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </GlitchFrame>
      )}

      {/* 5. BOUNTIES & CONNECTED CROSS-TAPE QUESTS [B] */}
      {activeMenu === 'bounties' && (
        <GlitchFrame accent="amber" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5">
          <MenuHeader
            tag={`SANCTUARY CONTRACTS // ${hud.shards} SHARDS · ${hud.skillPoints} SP`}
            title="BOUNTIES & CONNECTED QUESTS"
            onClose={onCloseMenu}
          />
          <div className="mt-4 flex flex-col gap-3">
            {BOUNTY_CATALOG.map((b) => {
              const ev = evaluateBountyProgress(b, hud.progressData);
              return (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#2C2442] bg-[#0B0914] p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-black ${
                          b.category === 'Run Bounty'
                            ? 'bg-[#3D1221] text-[#FDA4AF]'
                            : 'bg-[#172554] text-[#67E8F9]'
                        }`}
                      >
                        {b.category.toUpperCase()}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#F59E0B]">
                        REWARD: +{b.rewardSp} SP · +{b.rewardShards} SHARDS
                      </span>
                    </div>
                    <div className="mt-1 font-serif text-base font-bold text-[#FAF5FF]">
                      {b.title}
                    </div>
                    <div className="text-xs text-[#94A3B8]">{b.subtitle}</div>
                    <div className="mt-2 space-y-1">
                      {ev.stepStates.map((st) => (
                        <div key={st.label} className="font-mono text-[10.5px]">
                          <span className={st.done ? 'text-[#4ADE80]' : 'text-[#CBD5E1]'}>
                            {st.done ? '✓' : '○'} {st.label} ({st.cur}/{st.target})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!ev.isComplete || ev.isClaimed}
                    onClick={() => onClaimBounty(b.id)}
                    className={`gothic-btn shrink-0 cursor-pointer rounded-lg px-4 py-2 font-mono text-xs font-black ${
                      ev.isClaimed
                        ? 'bg-[#14261D] text-[#4ADE80]'
                        : ev.isComplete
                          ? 'bg-[#22C55E] text-[#09090D]'
                          : 'bg-[#181326] text-[#64748B]'
                    }`}
                  >
                    {ev.isClaimed ? 'CLAIMED' : ev.isComplete ? 'CLAIM REWARD' : 'IN PROGRESS'}
                  </button>
                </div>
              );
            })}
          </div>
        </GlitchFrame>
      )}

      {/* 6. TWO-PAGE PARCHMENT GLITCH LEXICON / BESTIARY [L] */}
      {activeMenu === 'lexicon' && (
        <div className="parchment-panel max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-5">
          <div className="flex items-center justify-between border-b-2 border-[#3C281E]/40 pb-3">
            <div>
              <div className="font-mono text-[10px] font-black tracking-[0.2em] text-[#5C3A21]">
                LILBOT’S FIELD CODEX // CHANNEL 01 TOME
              </div>
              <h2 className="font-display text-2xl font-black text-[#1F140F]">
                GLITCH LEXICON & BESTIARY
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseMenu}
              className="gothic-btn cursor-pointer rounded-lg bg-[#2B1D16] px-3 py-1.5 font-mono text-xs font-bold text-[#F5E8D3]"
            >
              CLOSE [ESC]
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="space-y-1.5 border-r-0 border-[#3C281E]/30 pr-0 md:col-span-5 md:border-r-2 md:pr-4">
              {FEED_KING_BESTIARY.map((entry) => {
                const active = entry.id === bestiaryEntry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedBestiaryId(entry.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-[#1F140F] bg-[#2B1D16] text-[#F5E8D3]'
                        : 'border-[#3C281E]/30 bg-[#DFCCA8]/70 text-[#2B1D16] hover:bg-[#D5BD93]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-serif text-sm font-bold">{entry.name}</div>
                      <div className="truncate font-mono text-[9px] opacity-75">{entry.roleTag}</div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-black">
                      THREAT {entry.threat}/5
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between md:col-span-7">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-black text-[#1F140F]">
                    {bestiaryEntry.name}
                  </h3>
                  <span className="rounded border border-[#1F140F] bg-[#7F1D1D] px-2 py-0.5 font-mono text-[10px] font-black text-[#FEF2F2]">
                    THREAT {bestiaryEntry.threat}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] font-bold tracking-wider text-[#5C3A21]">
                  {bestiaryEntry.roleTag}
                </div>

                <div className="my-3 flex h-48 items-center justify-center rounded-xl border-2 border-[#3C281E]/60 bg-[#0D0A14]/90 p-3 shadow-inner">
                  {getSpriteUrl(bestiaryEntry.spriteKey) ? (
                    <img
                      src={getSpriteUrl(bestiaryEntry.spriteKey)!}
                      alt={bestiaryEntry.name}
                      className="h-full max-h-40 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                    />
                  ) : (
                    <span className="font-mono text-xs text-[#C4B5FD]">Rendering Plate...</span>
                  )}
                </div>

                <div className="rounded-lg border border-[#3C281E]/40 bg-[#D7C099]/75 px-3 py-2 font-mono text-xs font-bold text-[#2B1D16]">
                  SIGNATURE: {bestiaryEntry.signatureAttack}
                </div>
                <p className="mt-3 font-serif text-sm leading-relaxed text-[#2B1D16]">
                  {bestiaryEntry.lore}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. PAUSE MENU [ESC] */}
      {activeMenu === 'pause' && (
        <GlitchFrame accent="crimson" className="w-full max-w-sm p-6 text-center">
          <div className="font-mono text-[10px] font-black tracking-[0.22em] text-[#22E5FF]">
            BROADCAST SUSPENDED
          </div>
          <h2 className="mt-1 font-display text-2xl font-black text-[#FAF5FF]">PAUSED</h2>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onCloseMenu}
              className="gothic-btn cursor-pointer rounded-xl bg-[#B347FF] py-2.5 font-mono text-xs font-black tracking-widest text-white"
            >
              RESUME BROADCAST
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu('satchel')}
              className="gothic-btn cursor-pointer rounded-xl bg-[#1A1429] py-2 font-mono text-xs font-bold text-[#E9D5FF]"
            >
              GLITCH-GRID & FORGE [I]
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu('bounties')}
              className="gothic-btn cursor-pointer rounded-xl bg-[#1A1429] py-2 font-mono text-xs font-bold text-[#FDE68A]"
            >
              BOUNTIES & QUESTS [B]
            </button>
            <button
              type="button"
              onClick={() => onSelectMenu('lexicon')}
              className="gothic-btn cursor-pointer rounded-xl bg-[#1A1429] py-2 font-mono text-xs font-bold text-[#E9D5FF]"
            >
              GLITCH LEXICON [L]
            </button>
            <button
              type="button"
              onClick={onAbortRun}
              className="gothic-btn mt-2 cursor-pointer rounded-xl bg-[#3D1221] py-2 font-mono text-xs font-black text-[#FDA4AF]"
            >
              ABORT TO SANCTUARY HUB
            </button>
          </div>
        </GlitchFrame>
      )}
    </div>
  );
};

const MenuHeader: React.FC<{ tag: string; title: string; onClose: () => void }> = ({
  tag,
  title,
  onClose,
}) => (
  <div className="flex items-center justify-between border-b border-[#2E2744] pb-3">
    <div>
      <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#22E5FF]">{tag}</div>
      <h2 className="mt-0.5 font-display text-xl font-black text-[#FAF5FF]">{title}</h2>
    </div>
    <button
      type="button"
      onClick={onClose}
      className="gothic-btn cursor-pointer rounded-lg bg-[#1A1429] px-3 py-1.5 font-mono text-xs font-bold text-[#E9D5FF]"
    >
      CLOSE [ESC]
    </button>
  </div>
);

const StatRow: React.FC<{ label: string; value: string; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="flex items-center justify-between rounded border border-[#1E1930] bg-[#130E22] px-2.5 py-1.5">
    <span className="text-[10px] text-[#94A3B8]">{label}</span>
    <span className="font-black" style={{ color }}>
      {value}
    </span>
  </div>
);
